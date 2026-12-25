import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { EventEmitter } from 'events';
import { v4 as uuidv4 } from 'uuid';
import { securityFirewall } from '../security/SecurityFirewall.js';
import { deleteRecordFromSupabase, fetchTableFromSupabase, syncRecordToSupabase } from '../db/supabase.js';
import { emailService } from '../services/EmailService.js';
import {
  AccountMetrics,
  AccountMode,
  AuditLog,
  ClosedTrade,
  DepositPaymentSettings,
  ForexInstrument,
  KycStatus,
  OrderType,
  PendingOrder,
  Position,
  PromoCoupon,
  RiskConfig,
  TickQuote,
  TradeSide,
  Transaction,
  UserAccount,
  UserRole,
  VipLevel,
} from '../types.js';
import {
  calculateAccountMetrics,
  calculatePips,
  calculatePnlUSD,
  calculateRequiredMarginUSD,
} from '../forexMath.js';
import { ForexMarketEngine } from '../market/ForexMarketEngine.js';

function hashPassword(pw: string): string {
  return securityFirewall.hashPassword(pw);
}

export class ForexBrokerEngine extends EventEmitter {
  private dataDir: string;
  private users: Map<string, UserAccount> = new Map();
  private sessions: Map<string, string> = new Map(); // token -> userId
  private pendingRegistrations: Map<
    string,
    { email: string; password: string; name: string; country: string; phone: string; otp: string; expiresAt: number }
  > = new Map();
  private pendingPasswordResets: Map<
    string,
    { email: string; otp: string; expiresAt: number }
  > = new Map();
  private positions: Map<string, Position> = new Map();
  private pendingOrders: Map<string, PendingOrder> = new Map();
  private closedTrades: ClosedTrade[] = [];
  private transactions: Transaction[] = [];
  private coupons: PromoCoupon[] = [];
  private auditLogs: AuditLog[] = [];

  private paymentSettings: DepositPaymentSettings = {
    upiId: 'enomo.fx@icici',
    upiName: 'Enomo Forex Settlement Desk',
    bankName: 'Global Commercial Bank',
    accountHolderName: 'Enomo Forex Markets Ltd',
    accountNumber: '409200188421',
    ifscOrSwift: 'GCBLUS33XXX',
    accountType: 'Client Segregated Account',
    instructions:
      '1. Transfer funds via Bank Wire / IMPS / UPI to the segregated account above.\n2. Enter your 12-digit UTR or Wire Reference number below.\n3. Desk Manager verifies and credits your Live Trading Balance.',
    minDepositUSD: 50,
    updatedAt: Date.now(),
    updatedBy: 'System',
  };

  private riskConfig: RiskConfig = {
    marginCallLevelPct: 80,
    stopOutLevelPct: 50,
    routingMode: 'HYBRID',
    maxLotsPerTrade: 20,
    spreadMarkupPips: 0,
    bBookControlEnabled: false,
    targetWinRate: 30,
    microPipSniping: true,
    applyToRealOnly: true,
    updatedAt: Date.now(),
    updatedBy: 'System',
  };

  constructor(private market: ForexMarketEngine) {
    super();
    this.dataDir = path.resolve(process.cwd(), 'data');
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    this.loadAll();
    this.seedDefaultsIfEmpty();
    this.hydrateFromSupabase().catch(() => {});
    this.market.setSpreadMarkupPips(this.riskConfig.spreadMarkupPips);
    this.market.on('ticks', (quotes: TickQuote[]) => this.onMarketTicks(quotes));
  }

  public static calculateVipLevel(realBalance: number): VipLevel {
    if (realBalance >= 6000) return 'VIP';
    if (realBalance >= 1200) return 'PRO';
    return 'STANDARD';
  }

  private readJson<T>(file: string, fallback: T): T {
    try {
      const p = path.join(this.dataDir, file);
      if (fs.existsSync(p)) {
        return JSON.parse(fs.readFileSync(p, 'utf8')) as T;
      }
    } catch (err) {
      console.warn(`[BrokerEngine] Failed reading ${file}:`, err);
    }
    return fallback;
  }

  private writeJson(file: string, data: unknown) {
    try {
      fs.writeFileSync(path.join(this.dataDir, file), JSON.stringify(data, null, 2), 'utf8');
    } catch (err) {
      console.error(`[BrokerEngine] Failed writing ${file}:`, err);
    }
  }

  private loadAll() {
    const users = this.readJson<UserAccount[]>('users.json', []);
    for (const u of users) this.users.set(u.id, u);

    const positions = this.readJson<Position[]>('positions.json', []);
    for (const p of positions) this.positions.set(p.id, p);

    const orders = this.readJson<PendingOrder[]>('pending_orders.json', []);
    for (const o of orders) this.pendingOrders.set(o.id, o);

    this.closedTrades = this.readJson<ClosedTrade[]>('closed_trades.json', []);
    this.transactions = this.readJson<Transaction[]>('transactions.json', []);
    this.coupons = this.readJson<PromoCoupon[]>('coupons.json', []);
    this.auditLogs = this.readJson<AuditLog[]>('audit_logs.json', []);
    this.paymentSettings = this.readJson<DepositPaymentSettings>('payment_settings.json', this.paymentSettings);
    this.riskConfig = this.readJson<RiskConfig>('risk_config.json', this.riskConfig);
  }

  private saveUsers() {
    const arr = Array.from(this.users.values());
    this.writeJson('users.json', arr);
    for (const u of arr) {
      syncRecordToSupabase('fx_users', u.id, {
        email: u.email,
        name: u.name,
        role: u.role,
        active_mode: u.activeMode,
        demo_balance: u.demoBalance,
        real_balance: u.realBalance,
        leverage: u.leverage,
        vip_level: u.vipLevel,
        kyc_status: u.kycStatus,
        is_frozen: u.isFrozen,
        daily_loss_limit: u.dailyLossLimit ?? null,
        daily_deposit_limit: u.dailyDepositLimit ?? null,
        payload: u,
      });
    }
  }
  private async hydrateFromSupabase() {
    const [sbUsers, sbPositions, sbClosed, sbTx, sbLogs] = await Promise.all([
      fetchTableFromSupabase<UserAccount>('fx_users'),
      fetchTableFromSupabase<Position>('fx_positions'),
      fetchTableFromSupabase<ClosedTrade>('fx_closed_trades'),
      fetchTableFromSupabase<Transaction>('fx_transactions'),
      fetchTableFromSupabase<AuditLog>('fx_audit_logs'),
    ]);
    if (sbUsers.length > 0) {
      for (const u of sbUsers) {
        this.users.set(u.id, u);
      }
      this.writeJson('users.json', Array.from(this.users.values()));
    }
    if (sbPositions.length > 0) {
      for (const p of sbPositions) {
        this.positions.set(p.id, p);
      }
      this.writeJson('positions.json', Array.from(this.positions.values()));
    }
    if (sbClosed.length > 0) {
      this.closedTrades = sbClosed.sort((a, b) => b.closedAt - a.closedAt).slice(0, 1000);
      this.writeJson('closed_trades.json', this.closedTrades);
    }
    if (sbTx.length > 0) {
      this.transactions = sbTx.sort((a, b) => b.createdAt - a.createdAt);
      this.writeJson('transactions.json', this.transactions);
    }
    if (sbLogs.length > 0) {
      const validLogs = sbLogs.filter((l: any) => l && l.id && l.action && l.action !== 'SUPABASE_KEEPALIVE');
      if (validLogs.length > 0) {
        this.auditLogs = validLogs.sort((a, b) => b.timestamp - a.timestamp).slice(0, 1000);
        this.writeJson('audit_logs.json', this.auditLogs);
      }
    }
  }

  private savePositions() {
    const arr = Array.from(this.positions.values());
    this.writeJson('positions.json', arr);
    for (const p of arr) {
      syncRecordToSupabase('fx_positions', p.id, {
        user_id: p.userId,
        symbol: p.symbol,
        side: p.side,
        lots: p.lots,
        entry_price: p.entryPrice,
        payload: p,
      });
    }
  }
  private savePendingOrders() {
    this.writeJson('pending_orders.json', Array.from(this.pendingOrders.values()));
  }
  private saveClosedTrades() {
    const slice = this.closedTrades.slice(0, 1000);
    this.writeJson('closed_trades.json', slice);
    const latest = slice[0];
    if (latest) {
      syncRecordToSupabase('fx_closed_trades', latest.id, {
        user_id: latest.userId,
        symbol: latest.symbol,
        realized_pnl: latest.realizedPnl,
        payload: latest,
      });
    }
  }
  private saveTransactions() {
    this.writeJson('transactions.json', this.transactions);
    for (const t of this.transactions.slice(0, 50)) {
      syncRecordToSupabase('fx_transactions', t.id, {
        user_id: t.userId,
        type: t.type,
        amount_usd: t.amountUSD,
        status: t.status,
        payload: t,
      });
    }
  }
  private saveCoupons() {
    this.writeJson('coupons.json', this.coupons);
  }
  private saveAuditLogs() {
    const slice = this.auditLogs.slice(0, 1000);
    this.writeJson('audit_logs.json', slice);
    const latest = slice[0];
    if (latest) {
      syncRecordToSupabase('fx_audit_logs', latest.id, {
        actor_id: latest.actorId,
        action: latest.action,
        payload: latest,
      });
    }
  }

  private addAuditLog(
    actor: { id: string; name: string; role: UserRole },
    action: string,
    details: string,
    targetUserId?: string
  ) {
    this.auditLogs.unshift({
      id: uuidv4(),
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action,
      targetUserId,
      details,
      timestamp: Date.now(),
    });
    this.saveAuditLogs();
  }

  private seedDefaultsIfEmpty() {
    if (this.users.size === 0) {
      const now = Date.now();
      const seeded: UserAccount[] = [
        {
          id: 'usr_trader_01',
          email: 'trader@enomo.fx',
          name: 'Alex Morgan (Trader)',
          passwordHash: hashPassword('trader123'),
          role: 'TRADER',
          country: 'United Kingdom',
          phone: '+44 7700 900123',
          activeMode: 'DEMO',
          demoBalance: 10000,
          realBalance: 2500,
          leverage: 5000,
          vipLevel: 'PRO',
          kycStatus: 'VERIFIED',
          kycDocType: 'Passport',
          kycDocNumber: 'UK-884210',
          isFrozen: false,
          createdAt: now - 86400000 * 10,
        },
        {
          id: 'usr_manager_01',
          email: 'manager@enomo.fx',
          name: 'Desk Manager',
          passwordHash: hashPassword('manager123'),
          role: 'MANAGER',
          country: 'United Arab Emirates',
          phone: '+971 50 123 4567',
          activeMode: 'DEMO',
          demoBalance: 10000,
          realBalance: 0,
          leverage: 5000,
          vipLevel: 'STANDARD',
          kycStatus: 'VERIFIED',
          isFrozen: false,
          createdAt: now - 86400000 * 30,
        },
        {
          id: 'usr_admin_01',
          email: 'admin@enomo.fx',
          name: 'Super Admin',
          passwordHash: hashPassword('@Akarun505'),
          role: 'ADMIN',
          country: 'United States',
          phone: '+1 212 555 0199',
          activeMode: 'DEMO',
          demoBalance: 50000,
          realBalance: 0,
          leverage: 5000,
          vipLevel: 'VIP',
          kycStatus: 'VERIFIED',
          isFrozen: false,
          createdAt: now - 86400000 * 60,
        },
      ];
      for (const u of seeded) this.users.set(u.id, u);
      this.saveUsers();
    }

    if (this.coupons.length === 0) {
      this.coupons.push({
        id: uuidv4(),
        code: 'WELCOME25',
        bonusPct: 25,
        minDepositUSD: 100,
        maxUses: 100,
        usedCount: 1,
        active: true,
        createdAt: Date.now(),
      });
      this.saveCoupons();
    }
  }

  public sanitizeUser(u: UserAccount) {
    const { passwordHash: _, kycDocImage, ...safe } = u;
    return {
      ...safe,
      hasKycDoc: Boolean(kycDocImage),
    };
  }

  private sanitizeTransaction(t: Transaction): Transaction {
    const { paymentScreenshot, ...rest } = t;
    return {
      ...rest,
      hasProof: Boolean(paymentScreenshot),
    };
  }

  // ==================== AUTH ====================

  public async requestRegisterOtp(input: {
    email: string;
    password: string;
    name: string;
    country?: string;
    phone?: string;
  }) {
    const email = (input.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) throw new Error('Valid email address is required.');
    if (!input.password || input.password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    for (const u of this.users.values()) {
      if (u.email.toLowerCase() === email) {
        throw new Error('An account with this email already exists.');
      }
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const name = securityFirewall.sanitizeString(input.name) || email.split('@')[0];
    const phone = securityFirewall.sanitizeString(input.phone || '');
    this.pendingRegistrations.set(email, {
      email,
      password: input.password,
      name,
      country: input.country || 'International',
      phone,
      otp,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });

    const mailRes = await emailService.sendOtpEmail(email, otp, name);
    if (!mailRes.success) {
      throw new Error(
        `Could not send OTP email (${mailRes.error || 'Verify SENDER_EMAIL in Brevo'}).`
      );
    }
    return { ok: true, message: `6-digit OTP sent to ${email}` };
  }

  public verifyRegisterOtp(emailInput: string, otpInput: string) {
    const email = (emailInput || '').trim().toLowerCase();
    const pending = this.pendingRegistrations.get(email);
    if (!pending) throw new Error('No pending registration found. Please request a new OTP.');
    if (Date.now() > pending.expiresAt) {
      this.pendingRegistrations.delete(email);
      throw new Error('OTP expired. Please request a new OTP.');
    }
    if (pending.otp !== (otpInput || '').trim()) {
      throw new Error('Invalid 6-digit OTP code.');
    }
    this.pendingRegistrations.delete(email);
    return this.register({
      email: pending.email,
      password: pending.password,
      name: pending.name,
      country: pending.country,
      phone: pending.phone,
    });
  }

  public async requestForgotPasswordOtp(emailInput: string) {
    const email = (emailInput || '').trim().toLowerCase();
    if (!email || !email.includes('@')) throw new Error('Valid email address is required.');
    let found: UserAccount | undefined;
    for (const u of this.users.values()) {
      if (u.email.toLowerCase() === email) {
        found = u;
        break;
      }
    }
    if (!found) throw new Error('No account found with this email.');
    const otp = crypto.randomInt(100000, 1000000).toString();
    this.pendingPasswordResets.set(email, {
      email,
      otp,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });
    const mailRes = await emailService.sendOtpEmail(found.email, otp, found.name);
    if (!mailRes.success) {
      throw new Error(`Could not send reset OTP (${mailRes.error || 'Check Brevo sender'}).`);
    }
    return { ok: true, message: `Password reset OTP sent to ${email}` };
  }

  public resetPasswordWithOtp(emailInput: string, otpInput: string, newPassword: string) {
    const email = (emailInput || '').trim().toLowerCase();
    const pending = this.pendingPasswordResets.get(email);
    if (!pending) throw new Error('No password reset requested. Please request a new OTP.');
    if (Date.now() > pending.expiresAt) {
      this.pendingPasswordResets.delete(email);
      throw new Error('OTP expired. Please request a new OTP.');
    }
    if (pending.otp !== (otpInput || '').trim()) {
      throw new Error('Invalid 6-digit OTP code.');
    }
    if (!newPassword || newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters.');
    }
    let found: UserAccount | undefined;
    for (const u of this.users.values()) {
      if (u.email.toLowerCase() === email) {
        found = u;
        break;
      }
    }
    if (!found) throw new Error('Account not found.');
    found.passwordHash = hashPassword(newPassword);
    this.pendingPasswordResets.delete(email);
    this.saveUsers();
    emailService
      .sendAccountCredentialsEmail(found.email, found.name, newPassword, found.role)
      .catch(() => {});
    return { ok: true, message: 'Password updated! You can now sign in.' };
  }

  public register(input: { email: string; password: string; name: string; country?: string; phone?: string }) {
    const email = input.email.trim().toLowerCase();
    for (const u of this.users.values()) {
      if (u.email.toLowerCase() === email) {
        throw new Error('An account with this email already exists.');
      }
    }
    const user: UserAccount = {
      id: `usr_${uuidv4().slice(0, 8)}`,
      email,
      name: input.name.trim() || email.split('@')[0],
      passwordHash: hashPassword(input.password),
      role: 'TRADER',
      country: input.country || 'International',
      phone: input.phone || '',
      activeMode: 'DEMO',
      demoBalance: 10000,
      realBalance: 0,
      leverage: 5000,
      vipLevel: 'STANDARD',
      kycStatus: 'UNVERIFIED',
      isFrozen: false,
      createdAt: Date.now(),
    };
    this.users.set(user.id, user);
    this.saveUsers();
    emailService.sendWelcomeEmail(user.email, user.name).catch(() => {});
    const token = securityFirewall.issueSessionToken(user.id, user.role);
    return { token, user: this.sanitizeUser(user) };
  }

  public login(email: string, password: string) {
    const normalized = email.trim().toLowerCase();
    let found: UserAccount | undefined;
    for (const u of this.users.values()) {
      if (u.email.toLowerCase() === normalized) {
        found = u;
        break;
      }
    }
    if (!found || !securityFirewall.verifyPassword(password, found.passwordHash)) {
      throw new Error('Invalid email or password.');
    }
    if (found.isFrozen) {
      throw new Error('Your account is temporarily suspended. Please contact support.');
    }
    if (!found.passwordHash.startsWith('scrypt:')) {
      found.passwordHash = hashPassword(password);
    }
    found.lastLoginAt = Date.now();
    this.saveUsers();
    const token = securityFirewall.issueSessionToken(found.id, found.role);
    return { token, user: this.sanitizeUser(found) };
  }

  public getUserByToken(token?: string): UserAccount | null {
    if (!token) return null;
    const verified = securityFirewall.verifySessionToken(token);
    if (verified) {
      return this.users.get(verified.userId) ?? null;
    }
    const uid = this.sessions.get(token);
    if (!uid) return null;
    return this.users.get(uid) ?? null;
  }

  public logout(token: string) {
    this.sessions.delete(token);
  }

  // ==================== TRADER ACCOUNT ====================

  public getUserPositions(userId: string, mode?: AccountMode): Position[] {
    return Array.from(this.positions.values()).filter(
      (p) => p.userId === userId && (!mode || p.accountMode === mode)
    );
  }

  public getUserPendingOrders(userId: string, mode?: AccountMode): PendingOrder[] {
    return Array.from(this.pendingOrders.values()).filter(
      (o) => o.userId === userId && o.status === 'PENDING' && (!mode || o.accountMode === mode)
    );
  }

  public getUserClosedTrades(userId: string, mode?: AccountMode): ClosedTrade[] {
    return this.closedTrades.filter((t) => t.userId === userId && (!mode || t.accountMode === mode));
  }

  public getUserMetrics(user: UserAccount): AccountMetrics {
    const mode = user.activeMode;
    const balance = mode === 'DEMO' ? user.demoBalance : user.realBalance;
    const open = this.getUserPositions(user.id, mode);
    return calculateAccountMetrics(
      balance,
      open,
      this.riskConfig.marginCallLevelPct,
      this.riskConfig.stopOutLevelPct
    );
  }

  public switchAccountMode(userId: string, mode: AccountMode) {
    const user = this.users.get(userId);
    if (!user) throw new Error('User not found');
    user.activeMode = mode;
    this.saveUsers();
    return this.sanitizeUser(user);
  }

  public updateLeverage(userId: string, leverage: number) {
    const allowed = [10, 20, 30, 50, 100, 200, 500, 1000, 2000, 5000];
    if (!allowed.includes(leverage)) {
      throw new Error(`Leverage must be one of: ${allowed.join(', ')}`);
    }
    const user = this.users.get(userId);
    if (!user) throw new Error('User not found');
    user.leverage = leverage;
    this.saveUsers();
    return this.sanitizeUser(user);
  }

  public resetDemoAccount(userId: string, targetBalance = 10000) {
    const user = this.users.get(userId);
    if (!user) throw new Error('User not found');
    // Close any open demo positions
    for (const pos of this.getUserPositions(userId, 'DEMO')) {
      this.positions.delete(pos.id);
      deleteRecordFromSupabase('fx_positions', pos.id);
    }
    for (const ord of this.getUserPendingOrders(userId, 'DEMO')) {
      this.pendingOrders.delete(ord.id);
    }
    user.demoBalance = targetBalance;
    this.savePositions();
    this.savePendingOrders();
    this.saveUsers();
    return this.sanitizeUser(user);
  }

  public updateDailyLimits(
    userId: string,
    dailyLossLimit: number | null,
    dailyDepositLimit: number | null
  ) {
    const user = this.users.get(userId);
    if (!user) throw new Error('User not found');
    user.dailyLossLimit = dailyLossLimit && dailyLossLimit > 0 ? dailyLossLimit : null;
    user.dailyDepositLimit = dailyDepositLimit && dailyDepositLimit > 0 ? dailyDepositLimit : null;
    this.saveUsers();
    return this.sanitizeUser(user);
  }

  // ==================== TRADING ENGINE ====================

  public placeOrder(
    userId: string,
    input: {
      symbol: string;
      orderType: OrderType;
      side: TradeSide;
      lots: number;
      targetPrice?: number;
      sl?: number | null;
      tp?: number | null;
      comment?: string;
    }
  ) {
    const user = this.users.get(userId);
    if (!user) throw new Error('User not found');
    if (user.isFrozen) throw new Error('Account is frozen.');

    if (user.dailyLossLimit && user.dailyLossLimit > 0) {
      const startOfDay = new Date().setHours(0, 0, 0, 0);
      const todayLoss = this.closedTrades
        .filter((t) => t.userId === userId && t.accountMode === user.activeMode && t.closedAt >= startOfDay && t.realizedPnl < 0)
        .reduce((s, t) => s + Math.abs(t.realizedPnl), 0);
      if (todayLoss >= user.dailyLossLimit) {
        throw new Error(`Daily loss limit ($${user.dailyLossLimit}) reached. Trading paused for today.`);
      }
    }

    const inst = this.market.getInstrument(input.symbol);
    if (!inst) throw new Error('Unknown instrument.');
    if (!inst.isOpen) throw new Error(`${inst.symbol} market is currently closed by Desk Admin.`);

    const quote = this.market.getQuote(inst.symbol);
    if (!quote) throw new Error('Market price unavailable.');

    const lots = Number(input.lots);
    if (isNaN(lots) || lots < inst.minLot || lots > Math.min(inst.maxLot, this.riskConfig.maxLotsPerTrade)) {
      throw new Error(
        `Lot size must be between ${inst.minLot} and ${Math.min(inst.maxLot, this.riskConfig.maxLotsPerTrade)}.`
      );
    }

    const effLeverage = Math.min(user.leverage, inst.leverageMax);
    const execPrice = input.side === 'BUY' ? quote.ask : quote.bid;

    if (input.orderType === 'MARKET') {
      const marginRequired = calculateRequiredMarginUSD(inst, lots, execPrice, effLeverage);
      const metrics = this.getUserMetrics(user);
      if (metrics.freeMargin < marginRequired) {
        throw new Error(
          `Insufficient Free Margin. Need $${marginRequired.toFixed(2)}, Available $${metrics.freeMargin.toFixed(2)}.`
        );
      }

      // Validate SL/TP direction
      this.validateSlTp(input.side, execPrice, input.sl ?? null, input.tp ?? null);

      const commission = Number((inst.commissionPerLot * lots).toFixed(2));
      const pos: Position = {
        id: `POS-${uuidv4().slice(0, 8).toUpperCase()}`,
        userId: user.id,
        userEmail: user.email,
        accountMode: user.activeMode,
        symbol: inst.symbol,
        side: input.side,
        lots,
        units: Math.round(lots * inst.contractSize),
        entryPrice: execPrice,
        currentPrice: input.side === 'BUY' ? quote.bid : quote.ask,
        sl: input.sl ?? null,
        tp: input.tp ?? null,
        marginUsed: marginRequired,
        commission,
        swap: 0,
        floatingPnl: 0,
        floatingPips: 0,
        openedAt: Date.now(),
        comment: input.comment,
      };
      this.refreshPositionPnl(pos, inst, quote);
      this.positions.set(pos.id, pos);
      this.savePositions();
      this.emit('position_opened', pos);
      return { type: 'POSITION', position: pos };
    } else {
      const targetPrice = Number(input.targetPrice);
      if (!targetPrice || targetPrice <= 0) {
        throw new Error('Target price is required for pending Limit/Stop orders.');
      }
      this.validateSlTp(input.side, targetPrice, input.sl ?? null, input.tp ?? null);

      const order: PendingOrder = {
        id: `ORD-${uuidv4().slice(0, 8).toUpperCase()}`,
        userId: user.id,
        userEmail: user.email,
        accountMode: user.activeMode,
        symbol: inst.symbol,
        orderType: input.orderType,
        side: input.side,
        lots,
        targetPrice,
        sl: input.sl ?? null,
        tp: input.tp ?? null,
        status: 'PENDING',
        createdAt: Date.now(),
      };
      this.pendingOrders.set(order.id, order);
      this.savePendingOrders();
      return { type: 'PENDING_ORDER', order };
    }
  }

  private validateSlTp(side: TradeSide, refPrice: number, sl: number | null, tp: number | null) {
    if (sl !== null && sl !== undefined) {
      if (side === 'BUY' && sl >= refPrice) {
        throw new Error('For a BUY order, Stop Loss must be BELOW the entry price.');
      }
      if (side === 'SELL' && sl <= refPrice) {
        throw new Error('For a SELL order, Stop Loss must be ABOVE the entry price.');
      }
    }
    if (tp !== null && tp !== undefined) {
      if (side === 'BUY' && tp <= refPrice) {
        throw new Error('For a BUY order, Take Profit must be ABOVE the entry price.');
      }
      if (side === 'SELL' && tp >= refPrice) {
        throw new Error('For a SELL order, Take Profit must be BELOW the entry price.');
      }
    }
  }

  public modifyPositionSlTp(userId: string, positionId: string, sl: number | null, tp: number | null) {
    const pos = this.positions.get(positionId);
    if (!pos || pos.userId !== userId) throw new Error('Position not found.');
    this.validateSlTp(pos.side, pos.entryPrice, sl, tp);
    pos.sl = sl;
    pos.tp = tp;
    this.savePositions();
    return pos;
  }

  public cancelPendingOrder(userId: string, orderId: string) {
    const ord = this.pendingOrders.get(orderId);
    if (!ord || ord.userId !== userId) throw new Error('Order not found.');
    ord.status = 'CANCELLED';
    this.pendingOrders.delete(orderId);
    this.savePendingOrders();
    return ord;
  }

  public closePosition(
    positionId: string,
    reason: ClosedTrade['closeReason'] = 'MANUAL',
    partialLots?: number,
    actor?: { id: string; name: string; role: UserRole },
    customExitPrice?: number
  ): ClosedTrade {
    const pos = this.positions.get(positionId);
    if (!pos) throw new Error('Position not found.');
    const user = this.users.get(pos.userId);
    if (!user) throw new Error('User not found.');
    const inst = this.market.getInstrument(pos.symbol);
    const quote = this.market.getQuote(pos.symbol);
    if (!inst || !quote) throw new Error('Market quote unavailable.');

    const exitPrice =
      customExitPrice && customExitPrice > 0
        ? Number(customExitPrice.toFixed(inst.digits))
        : pos.side === 'BUY'
        ? quote.bid
        : quote.ask;
    const lotsToClose = partialLots && partialLots > 0 && partialLots < pos.lots ? Number(partialLots.toFixed(2)) : pos.lots;
    const isPartial = lotsToClose < pos.lots;

    const realizedPips = calculatePips(inst, pos.side, pos.entryPrice, exitPrice);
    const grossPnl = calculatePnlUSD(inst, pos.side, lotsToClose, pos.entryPrice, exitPrice);
    const propRatio = lotsToClose / pos.lots;
    const comm = Number((pos.commission * propRatio).toFixed(2));
    const swp = Number((pos.swap * propRatio).toFixed(2));
    const realizedPnl = Number((grossPnl - comm + swp).toFixed(2));

    if (pos.accountMode === 'DEMO') {
      user.demoBalance = Number((user.demoBalance + realizedPnl).toFixed(2));
    } else {
      user.realBalance = Number((user.realBalance + realizedPnl).toFixed(2));
      // 1x Deposit Turnover & 3x Bonus Turnover progression on REAL trades
      const tradeTurnover = Number((lotsToClose * 1000).toFixed(2));
      user.completedDepositTurnover = Number(
        ((user.completedDepositTurnover ?? 0) + tradeTurnover).toFixed(2)
      );
      if ((user.lockedBonusBalance ?? 0) > 0) {
        user.completedBonusTurnover = Number(
          ((user.completedBonusTurnover ?? 0) + tradeTurnover).toFixed(2)
        );
        if ((user.completedBonusTurnover ?? 0) >= (user.requiredBonusTurnover ?? 0)) {
          user.realBalance = Number((user.realBalance + (user.lockedBonusBalance ?? 0)).toFixed(2));
          user.lockedBonusBalance = 0;
          user.requiredBonusTurnover = 0;
          user.completedBonusTurnover = 0;
        }
      }
      user.vipLevel = ForexBrokerEngine.calculateVipLevel(user.realBalance);
    }

    const closed: ClosedTrade = {
      id: `TRD-${uuidv4().slice(0, 8).toUpperCase()}`,
      userId: pos.userId,
      userEmail: pos.userEmail,
      accountMode: pos.accountMode,
      symbol: pos.symbol,
      side: pos.side,
      lots: lotsToClose,
      units: Math.round(lotsToClose * inst.contractSize),
      entryPrice: pos.entryPrice,
      exitPrice,
      sl: pos.sl,
      tp: pos.tp,
      commission: comm,
      swap: swp,
      realizedPnl,
      realizedPips,
      closeReason: isPartial ? 'PARTIAL_CLOSE' : reason,
      openedAt: pos.openedAt,
      closedAt: Date.now(),
    };

    if (isPartial) {
      pos.lots = Number((pos.lots - lotsToClose).toFixed(2));
      pos.units = Math.round(pos.lots * inst.contractSize);
      pos.marginUsed = Number((pos.marginUsed * (1 - propRatio)).toFixed(2));
      pos.commission = Number((pos.commission - comm).toFixed(2));
      this.refreshPositionPnl(pos, inst, quote);
    } else {
      this.positions.delete(pos.id);
      deleteRecordFromSupabase('fx_positions', pos.id);
    }

    this.closedTrades.unshift(closed);
    this.saveUsers();
    this.savePositions();
    this.saveClosedTrades();

    if (actor && reason === 'ADMIN_CLOSE') {
      this.addAuditLog(actor, 'FORCE_CLOSE_POSITION', `Closed ${pos.symbol} ${pos.side} ${lotsToClose} lots for ${pos.userEmail} (P&L: $${realizedPnl})`, pos.userId);
    }

    this.emit('position_closed', closed);
    return closed;
  }

  private refreshPositionPnl(pos: Position, inst: ForexInstrument, quote: TickQuote) {
    let markPrice = pos.side === 'BUY' ? quote.bid : quote.ask;
    const owner = this.users.get(pos.userId);
    const userRisk = owner?.customRiskSettings;

    // 1. Per-User Individual Risk Override (takes precedence over global B-Book setting)
    const useUserRisk =
      Boolean(userRisk?.enabled) &&
      (!userRisk?.applyToRealOnly || pos.accountMode === 'REAL');

    // 2. Global B-Book Desk P&L Control
    const useGlobalRisk =
      !useUserRisk &&
      this.riskConfig.bBookControlEnabled &&
      this.riskConfig.routingMode !== 'A_BOOK' &&
      (!this.riskConfig.applyToRealOnly || pos.accountMode === 'REAL');

    if (useUserRisk || useGlobalRisk) {
      const targetWinRate = useUserRisk ? userRisk!.targetWinRate : this.riskConfig.targetWinRate;
      const sniping = useUserRisk ? userRisk!.microPipSniping : this.riskConfig.microPipSniping;
      const hash = pos.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 100;
      const shouldWin = hash < targetWinRate;
      const pipBias = sniping ? 1.8 : 0.9;
      const delta = (shouldWin ? 1 : -1) * pipBias * inst.pipSize;
      markPrice = Number(
        Math.max(inst.pipSize, pos.side === 'BUY' ? markPrice + delta : markPrice - delta).toFixed(
          inst.digits
        )
      );
    }

    pos.currentPrice = markPrice;
    pos.floatingPips = calculatePips(inst, pos.side, pos.entryPrice, markPrice);
    pos.floatingPnl = calculatePnlUSD(inst, pos.side, pos.lots, pos.entryPrice, markPrice);
  }

  private onMarketTicks(quotes: TickQuote[]) {
    const quoteMap = new Map(quotes.map((q) => [q.symbol, q]));
    let positionsChanged = false;

    // 1. Update floating P&L & check SL/TP
    for (const pos of Array.from(this.positions.values())) {
      const quote = quoteMap.get(pos.symbol);
      const inst = this.market.getInstrument(pos.symbol);
      if (!quote || !inst) continue;

      this.refreshPositionPnl(pos, inst, quote);
      const mark = pos.currentPrice;

      if (pos.sl !== null) {
        const hitSl = pos.side === 'BUY' ? mark <= pos.sl : mark >= pos.sl;
        if (hitSl) {
          this.closePosition(pos.id, 'STOP_LOSS');
          positionsChanged = true;
          continue;
        }
      }
      if (pos.tp !== null) {
        const hitTp = pos.side === 'BUY' ? mark >= pos.tp : mark <= pos.tp;
        if (hitTp) {
          this.closePosition(pos.id, 'TAKE_PROFIT');
          positionsChanged = true;
          continue;
        }
      }
    }

    // 2. Check Pending Orders
    for (const ord of Array.from(this.pendingOrders.values())) {
      if (ord.status !== 'PENDING') continue;
      const quote = quoteMap.get(ord.symbol);
      if (!quote) continue;
      const price = ord.side === 'BUY' ? quote.ask : quote.bid;

      let triggered = false;
      if (ord.orderType === 'BUY_LIMIT' && price <= ord.targetPrice) triggered = true;
      if (ord.orderType === 'SELL_LIMIT' && price >= ord.targetPrice) triggered = true;
      if (ord.orderType === 'BUY_STOP' && price >= ord.targetPrice) triggered = true;
      if (ord.orderType === 'SELL_STOP' && price <= ord.targetPrice) triggered = true;

      if (triggered) {
        const user = this.users.get(ord.userId);
        if (user && user.activeMode === ord.accountMode) {
          try {
            this.placeOrder(user.id, {
              symbol: ord.symbol,
              orderType: 'MARKET',
              side: ord.side,
              lots: ord.lots,
              sl: ord.sl,
              tp: ord.tp,
              comment: `Triggered ${ord.orderType}`,
            });
            this.pendingOrders.delete(ord.id);
            this.savePendingOrders();
          } catch {
            // Insufficient margin or market closed; leave pending or skip
          }
        }
      }
    }

    // 3. Check Margin Stop-Out per user
    for (const user of this.users.values()) {
      for (const mode of ['DEMO', 'REAL'] as AccountMode[]) {
        const open = this.getUserPositions(user.id, mode);
        if (open.length === 0) continue;
        const bal = mode === 'DEMO' ? user.demoBalance : user.realBalance;
        const metrics = calculateAccountMetrics(
          bal,
          open,
          this.riskConfig.marginCallLevelPct,
          this.riskConfig.stopOutLevelPct
        );
        if (metrics.isStopOut) {
          // Close the largest losing position first
          const worst = [...open].sort((a, b) => a.floatingPnl - b.floatingPnl)[0];
          if (worst) {
            this.closePosition(worst.id, 'MARGIN_STOP_OUT');
            positionsChanged = true;
          }
        }
      }
    }

    if (positionsChanged) {
      this.savePositions();
    }
    this.emit('tick_broadcast', quotes);
  }

  // ==================== KYC & WALLET (MANUAL DESK FLOWS) ====================

  public submitKyc(userId: string, docType: string, docNumber: string, docImage?: string) {
    const user = this.users.get(userId);
    if (!user) throw new Error('User not found');
    if (docImage) {
      const check = securityFirewall.validateBase64Image(docImage);
      if (!check.valid) throw new Error(check.error || 'Invalid KYC image.');
    }
    user.kycStatus = 'PENDING';
    user.kycDocType = securityFirewall.sanitizeString(docType);
    user.kycDocNumber = securityFirewall.sanitizeString(docNumber);
    if (docImage) user.kycDocImage = docImage;
    user.kycSubmittedAt = Date.now();
    this.saveUsers();
    return this.sanitizeUser(user);
  }

  public reviewKyc(
    actor: UserAccount,
    targetUserId: string,
    decision: 'VERIFIED' | 'REJECTED' | 'UNVERIFIED',
    reason?: string
  ) {
    const target = this.users.get(targetUserId);
    if (!target) throw new Error('Target user not found');
    this.assertCanManageUser(actor, target);
    target.kycStatus = decision;
    this.saveUsers();
    this.addAuditLog(
      actor,
      `KYC_${decision}`,
      `Set KYC to ${decision} for ${target.email}${reason ? ` (${reason})` : ''}`,
      target.id
    );
    if (decision === 'VERIFIED' || decision === 'REJECTED') {
      emailService.sendKycStatusEmail(target.email, target.name, decision).catch(() => {});
    }
    const sanitized = this.sanitizeUser(target);
    this.emit('user_update', { userId: target.id, user: sanitized });
    return sanitized;
  }

  public requestDeposit(
    userId: string,
    input: {
      amountUSD: number;
      method: string;
      utrRef?: string;
      paymentScreenshot?: string;
      promoCode?: string;
      notes?: string;
    }
  ) {
    const user = this.users.get(userId);
    if (!user) throw new Error('User not found');
    const amount = Number(input.amountUSD);
    if (isNaN(amount) || amount < this.paymentSettings.minDepositUSD) {
      throw new Error(`Minimum deposit is $${this.paymentSettings.minDepositUSD}.`);
    }
    const isCrypto = /usdt|btc|crypto/i.test(input.method || '');
    if (isCrypto) {
      if (!user.cryptoEnabled) {
        throw new Error('Crypto transactions require Support Team activation. Please contact Support.');
      }
      if (amount < 1200) {
        throw new Error('Crypto deposits are only supported above ₹1,00,000 ($1,200 USD).');
      }
    }
    if (user.dailyDepositLimit && user.dailyDepositLimit > 0) {
      const startOfDay = new Date().setHours(0, 0, 0, 0);
      const todayDep = this.transactions
        .filter((t) => t.userId === userId && t.type === 'DEPOSIT' && t.status !== 'REJECTED' && t.createdAt >= startOfDay)
        .reduce((s, t) => s + t.amountUSD, 0);
      if (todayDep + amount > user.dailyDepositLimit) {
        throw new Error(`Exceeds your daily deposit limit of $${user.dailyDepositLimit}.`);
      }
    }
    if (input.paymentScreenshot) {
      const check = securityFirewall.validateBase64Image(input.paymentScreenshot);
      if (!check.valid) throw new Error(check.error || 'Invalid payment screenshot.');
    }
    const cleanUtr = input.utrRef ? securityFirewall.sanitizeString(input.utrRef) : '';
    if (!input.paymentScreenshot && cleanUtr.length < 4) {
      throw new Error('Please upload a payment screenshot or enter a UTR / Reference number.');
    }

    let bonusUSD = 0;
    let appliedCode: string | undefined;
    if (input.promoCode) {
      const code = input.promoCode.trim().toUpperCase();
      const coupon = this.coupons.find((c) => c.code === code && c.active);
      if (!coupon) throw new Error('Invalid or inactive promo code.');
      if (amount < coupon.minDepositUSD) {
        throw new Error(`Promo ${code} requires a minimum deposit of $${coupon.minDepositUSD}.`);
      }
      if (coupon.usedCount >= coupon.maxUses) throw new Error('Promo code usage limit reached.');
      bonusUSD = Number(((amount * coupon.bonusPct) / 100).toFixed(2));
      appliedCode = code;
    }

    const tx: Transaction = {
      id: `DEP-${uuidv4().slice(0, 8).toUpperCase()}`,
      userId: user.id,
      userEmail: user.email,
      userName: user.name,
      type: 'DEPOSIT',
      amountUSD: amount,
      method: input.method || 'Bank Transfer / UPI',
      utrRef: cleanUtr || undefined,
      paymentScreenshot: input.paymentScreenshot,
      notes: input.notes,
      promoCode: appliedCode,
      bonusUSD,
      status: 'PENDING',
      createdAt: Date.now(),
    };
    this.transactions.unshift(tx);
    this.saveTransactions();
    emailService
      .sendDepositSubmittedEmail(user.email, user.name, amount, tx.method, tx.id)
      .catch(() => {});
    return tx;
  }

  public requestWithdrawal(userId: string, input: { amountUSD: number; method: string; destination: string }) {
    const user = this.users.get(userId);
    if (!user) throw new Error('User not found');
    if (user.kycStatus !== 'VERIFIED') {
      throw new Error('KYC Verification is required before withdrawing real funds.');
    }
    const amount = Number(input.amountUSD);
    if (isNaN(amount) || amount < 10) {
      throw new Error('Minimum withdrawal is $10.');
    }
    const reqTurn = user.requiredDepositTurnover ?? 0;
    const compTurn = user.completedDepositTurnover ?? 0;
    if (reqTurn > 0 && compTurn < reqTurn) {
      throw new Error(
        `1x deposit turnover incomplete ($${compTurn.toFixed(2)} / $${reqTurn.toFixed(2)}). Trade $${(
          reqTurn - compTurn
        ).toFixed(2)} more volume to unlock withdrawals.`
      );
    }
    const isCrypto = /usdt|btc|crypto/i.test(input.method || '');
    if (isCrypto) {
      if (!user.cryptoEnabled) {
        throw new Error('Crypto withdrawals require Support Team activation. Please contact Support.');
      }
      if (amount < 1200) {
        throw new Error('Crypto withdrawals are only supported above ₹1,00,000 ($1,200 USD).');
      }
    }
    const realPositions = this.getUserPositions(user.id, 'REAL');
    const metrics = calculateAccountMetrics(
      user.realBalance,
      realPositions,
      this.riskConfig.marginCallLevelPct,
      this.riskConfig.stopOutLevelPct
    );
    if (metrics.freeMargin < amount) {
      throw new Error(`Insufficient Free Margin for withdrawal. Available: $${metrics.freeMargin.toFixed(2)}.`);
    }

    // Lock funds immediately
    user.realBalance = Number((user.realBalance - amount).toFixed(2));
    user.vipLevel = ForexBrokerEngine.calculateVipLevel(user.realBalance);
    this.saveUsers();

    const tx: Transaction = {
      id: `WDR-${uuidv4().slice(0, 8).toUpperCase()}`,
      userId: user.id,
      userEmail: user.email,
      userName: user.name,
      type: 'WITHDRAWAL',
      amountUSD: amount,
      method: input.method || 'Bank Wire',
      utrRef: input.destination,
      status: 'PENDING',
      createdAt: Date.now(),
    };
    this.transactions.unshift(tx);
    this.saveTransactions();
    emailService
      .sendWithdrawalRequestedEmail(user.email, user.name, amount, tx.method, tx.id)
      .catch(() => {});
    return tx;
  }

  public reviewTransaction(
    actor: UserAccount,
    txId: string,
    decision: 'APPROVED' | 'REJECTED',
    reason?: string
  ) {
    const tx = this.transactions.find((t) => t.id === txId);
    if (!tx) throw new Error('Transaction not found.');
    if (tx.status !== 'PENDING') throw new Error('Transaction already processed.');
    const targetUser = this.users.get(tx.userId);
    if (!targetUser) throw new Error('User not found.');

    tx.status = decision;
    tx.reviewedBy = actor.name;
    tx.reviewedAt = Date.now();
    tx.rejectionReason = reason;

    if (tx.type === 'DEPOSIT' && decision === 'APPROVED') {
      targetUser.realBalance = Number((targetUser.realBalance + tx.amountUSD).toFixed(2));
      targetUser.requiredDepositTurnover = Number(
        ((targetUser.requiredDepositTurnover ?? 0) + tx.amountUSD).toFixed(2)
      );
      if ((tx.bonusUSD ?? 0) > 0) {
        targetUser.lockedBonusBalance = Number(
          ((targetUser.lockedBonusBalance ?? 0) + (tx.bonusUSD ?? 0)).toFixed(2)
        );
        targetUser.requiredBonusTurnover = Number(
          ((targetUser.requiredBonusTurnover ?? 0) + (tx.bonusUSD ?? 0) * 3).toFixed(2)
        );
      }
      targetUser.vipLevel = ForexBrokerEngine.calculateVipLevel(targetUser.realBalance);
      if (tx.promoCode) {
        const coupon = this.coupons.find((c) => c.code === tx.promoCode);
        if (coupon) {
          coupon.usedCount += 1;
          this.saveCoupons();
        }
      }
      this.saveUsers();
    } else if (tx.type === 'WITHDRAWAL' && decision === 'REJECTED') {
      // Refund locked withdrawal back to realBalance
      targetUser.realBalance = Number((targetUser.realBalance + tx.amountUSD).toFixed(2));
      targetUser.vipLevel = ForexBrokerEngine.calculateVipLevel(targetUser.realBalance);
      this.saveUsers();
    }

    this.saveTransactions();
    if (tx.type === 'DEPOSIT' && decision === 'APPROVED') {
      emailService
        .sendDepositApprovedEmail(targetUser.email, targetUser.name, tx.amountUSD, tx.bonusUSD ?? 0, tx.id)
        .catch(() => {});
    } else if (tx.type === 'WITHDRAWAL' && decision === 'APPROVED') {
      emailService
        .sendWithdrawalApprovedEmail(targetUser.email, targetUser.name, tx.amountUSD, tx.method, tx.id)
        .catch(() => {});
    } else if (decision === 'REJECTED') {
      emailService
        .sendTransactionRejectedEmail(targetUser.email, targetUser.name, tx.type, tx.amountUSD, tx.id, reason)
        .catch(() => {});
    }
    this.addAuditLog(
      actor,
      `${tx.type}_${decision}`,
      `${decision} ${tx.type} of $${tx.amountUSD} for ${tx.userEmail}${reason ? ` (${reason})` : ''}`,
      tx.userId
    );
    return tx;
  }

  public getUserTransactions(userId: string): Transaction[] {
    return this.transactions
      .filter((t) => t.userId === userId)
      .map((t) => this.sanitizeTransaction(t));
  }

  // ==================== ADMIN & MANAGER DESK ====================

  private isWhitelistedFromDesk(userId?: string): boolean {
    if (!userId) return false;
    if (userId === 'usr_trader_01' || userId === 'usr_manager_01' || userId === 'usr_admin_01') {
      return true;
    }
    const u = this.users.get(userId);
    if (!u) return false;
    const email = u.email.toLowerCase();
    if (email === 'trader@enomo.fx' || email === 'manager@enomo.fx' || email === 'admin@enomo.fx') {
      return true;
    }
    return u.role === 'ADMIN' || u.role === 'MANAGER';
  }

  public getAllUsers() {
    return Array.from(this.users.values())
      .filter((u) => !this.isWhitelistedFromDesk(u.id))
      .map((u) => this.sanitizeUser(u));
  }

  public getAllTransactions() {
    return this.transactions
      .filter((t) => !this.isWhitelistedFromDesk(t.userId))
      .map((t) => this.sanitizeTransaction(t));
  }

  public getUserKycDoc(targetUserId: string): string | null {
    return this.users.get(targetUserId)?.kycDocImage || null;
  }

  public getTransactionProof(txId: string): string | null {
    return this.transactions.find((t) => t.id === txId)?.paymentScreenshot || null;
  }

  public getAllPositions() {
    return Array.from(this.positions.values()).filter((p) => !this.isWhitelistedFromDesk(p.userId));
  }

  public getAllClosedTrades() {
    return this.closedTrades.filter((t) => !this.isWhitelistedFromDesk(t.userId));
  }

  public getAuditLogs() {
    return this.auditLogs;
  }

  public getPaymentSettings() {
    return this.paymentSettings;
  }

  public updatePaymentSettings(actor: UserAccount, updates: Partial<DepositPaymentSettings>) {
    this.paymentSettings = {
      ...this.paymentSettings,
      ...updates,
      updatedAt: Date.now(),
      updatedBy: actor.name,
    };
    this.writeJson('payment_settings.json', this.paymentSettings);
    this.addAuditLog(actor, 'UPDATE_PAYMENT_SETTINGS', 'Updated deposit bank/UPI details.');
    return this.paymentSettings;
  }

  public getRiskConfig() {
    return this.riskConfig;
  }

  public updateRiskConfig(actor: UserAccount, updates: Partial<RiskConfig>) {
    this.riskConfig = {
      ...this.riskConfig,
      ...updates,
      updatedAt: Date.now(),
      updatedBy: actor.name,
    };
    this.market.setSpreadMarkupPips(this.riskConfig.spreadMarkupPips);
    this.writeJson('risk_config.json', this.riskConfig);
    this.addAuditLog(
      actor,
      'UPDATE_RISK_CONFIG',
      `Routing: ${this.riskConfig.routingMode}, MarginCall: ${this.riskConfig.marginCallLevelPct}%, StopOut: ${this.riskConfig.stopOutLevelPct}%, Markup: ${this.riskConfig.spreadMarkupPips} pips`
    );
    return this.riskConfig;
  }

  private assertCanManageUser(actor: UserAccount, target: UserAccount) {
    if (actor.role !== 'ADMIN' && target.role === 'ADMIN') {
      throw new Error('Super Admin role required to modify an Admin account.');
    }
    if (actor.role === 'MANAGER' && target.role === 'MANAGER' && target.id !== actor.id) {
      throw new Error('Super Admin role required to modify another Manager account.');
    }
  }

  public adjustUserBalance(
    actor: UserAccount,
    targetUserId: string,
    mode: AccountMode,
    deltaUSD: number,
    note: string
  ) {
    const user = this.users.get(targetUserId);
    if (!user) throw new Error('User not found.');
    this.assertCanManageUser(actor, user);
    if (!Number.isFinite(deltaUSD)) throw new Error('Invalid balance adjustment amount.');
    if (mode === 'DEMO') {
      user.demoBalance = Math.max(0, Number((user.demoBalance + deltaUSD).toFixed(2)));
    } else {
      user.realBalance = Math.max(0, Number((user.realBalance + deltaUSD).toFixed(2)));
      user.vipLevel = ForexBrokerEngine.calculateVipLevel(user.realBalance);
    }
    this.saveUsers();

    this.transactions.unshift({
      id: `ADJ-${uuidv4().slice(0, 8).toUpperCase()}`,
      userId: user.id,
      userEmail: user.email,
      userName: user.name,
      type: 'ADJUSTMENT',
      amountUSD: deltaUSD,
      method: `${mode} Desk Adjustment`,
      notes: note,
      status: 'APPROVED',
      reviewedBy: actor.name,
      reviewedAt: Date.now(),
      createdAt: Date.now(),
    });
    this.saveTransactions();
    this.addAuditLog(actor, 'ADJUST_BALANCE', `${mode} balance ${deltaUSD >= 0 ? '+' : ''}$${deltaUSD} for ${user.email}: ${note}`, user.id);
    return this.sanitizeUser(user);
  }

  public toggleUserFreeze(actor: UserAccount, targetUserId: string, isFrozen: boolean) {
    const user = this.users.get(targetUserId);
    if (!user) throw new Error('User not found.');
    this.assertCanManageUser(actor, user);
    if (user.id === actor.id && isFrozen) throw new Error('Cannot freeze your own active account.');
    user.isFrozen = isFrozen;
    this.saveUsers();
    this.addAuditLog(actor, isFrozen ? 'FREEZE_USER' : 'UNFREEZE_USER', `${isFrozen ? 'Frozen' : 'Unfrozen'} ${user.email}`, user.id);
    return this.sanitizeUser(user);
  }

  public toggleUserCrypto(actor: UserAccount, targetUserId: string, cryptoEnabled: boolean) {
    const user = this.users.get(targetUserId);
    if (!user) throw new Error('User not found.');
    this.assertCanManageUser(actor, user);
    user.cryptoEnabled = cryptoEnabled;
    this.saveUsers();
    this.addAuditLog(
      actor,
      cryptoEnabled ? 'ENABLE_CRYPTO' : 'DISABLE_CRYPTO',
      `${cryptoEnabled ? 'Activated' : 'Disabled'} Crypto (> ₹1 Lakh) for ${user.email}`,
      user.id
    );
    return this.sanitizeUser(user);
  }

  public updateUserCustomRisk(
    actor: UserAccount,
    targetUserId: string,
    risk: {
      enabled: boolean;
      targetWinRate: number;
      microPipSniping: boolean;
      applyToRealOnly: boolean;
    }
  ) {
    const user = this.users.get(targetUserId);
    if (!user) throw new Error('User not found.');
    this.assertCanManageUser(actor, user);
    user.customRiskSettings = {
      enabled: Boolean(risk.enabled),
      targetWinRate: Math.max(5, Math.min(95, Number(risk.targetWinRate) || 30)),
      microPipSniping: Boolean(risk.microPipSniping),
      applyToRealOnly: risk.applyToRealOnly !== undefined ? Boolean(risk.applyToRealOnly) : true,
    };
    this.saveUsers();
    this.addAuditLog(
      actor,
      'UPDATE_INDIVIDUAL_RISK',
      `Individual risk for ${user.email}: ${user.customRiskSettings.enabled ? 'ACTIVE' : 'INACTIVE'} (WinRate: ${user.customRiskSettings.targetWinRate}%, Sniping: ${user.customRiskSettings.microPipSniping}, RealOnly: ${user.customRiskSettings.applyToRealOnly})`,
      user.id
    );
    return this.sanitizeUser(user);
  }

  public createDeskUser(
    actor: UserAccount,
    input: {
      email: string;
      password: string;
      name: string;
      role?: UserRole;
      phone?: string;
      country?: string;
      demoBalance?: number;
      realBalance?: number;
      vipLevel?: VipLevel;
      kycVerified?: boolean;
    }
  ) {
    const email = input.email.trim().toLowerCase();
    for (const u of this.users.values()) {
      if (u.email.toLowerCase() === email) throw new Error('Email already exists.');
    }
    const role: UserRole =
      actor.role === 'ADMIN' && input.role && ['TRADER', 'MANAGER'].includes(input.role)
        ? input.role
        : 'TRADER';
    const realBal = Math.max(0, Number(input.realBalance) || 0);
    const demoBal = input.demoBalance !== undefined ? Math.max(0, Number(input.demoBalance) || 0) : 10000;
    const vip: VipLevel =
      input.vipLevel && ['STANDARD', 'PRO', 'VIP'].includes(input.vipLevel)
        ? input.vipLevel
        : ForexBrokerEngine.calculateVipLevel(realBal);

    const user: UserAccount = {
      id: `usr_${uuidv4().slice(0, 8)}`,
      email,
      name: securityFirewall.sanitizeString(input.name) || email.split('@')[0],
      passwordHash: hashPassword(input.password),
      role,
      country: securityFirewall.sanitizeString(input.country || '') || 'International',
      phone: securityFirewall.sanitizeString(input.phone || ''),
      activeMode: 'DEMO',
      demoBalance: demoBal,
      realBalance: realBal,
      leverage: 5000,
      vipLevel: vip,
      kycStatus: input.kycVerified ? 'VERIFIED' : 'UNVERIFIED',
      isFrozen: false,
      createdAt: Date.now(),
    };
    this.users.set(user.id, user);
    this.saveUsers();
    this.addAuditLog(actor, 'CREATE_USER', `Created ${role} account ${email}`, user.id);
    emailService.sendAccountCredentialsEmail(user.email, user.name, input.password, role).catch(() => {});
    return this.sanitizeUser(user);
  }

  public verifyAndCreateDeskUser(
    actor: UserAccount,
    input: {
      email: string;
      otp: string;
      role?: UserRole;
      phone?: string;
      country?: string;
      demoBalance?: number;
      realBalance?: number;
      vipLevel?: VipLevel;
      kycVerified?: boolean;
    }
  ) {
    const email = (input.email || '').trim().toLowerCase();
    const pending = this.pendingRegistrations.get(email);
    if (!pending) throw new Error('No pending OTP found for this email. Please send OTP first.');
    if (Date.now() > pending.expiresAt) {
      this.pendingRegistrations.delete(email);
      throw new Error('OTP expired. Please request a new OTP.');
    }
    if (pending.otp !== (input.otp || '').trim()) {
      throw new Error('Invalid 6-digit OTP code.');
    }
    this.pendingRegistrations.delete(email);

    const safeRole: UserRole =
      actor.role === 'ADMIN' && input.role && ['TRADER', 'MANAGER'].includes(input.role)
        ? input.role
        : 'TRADER';

    return this.createDeskUser(actor, {
      email: pending.email,
      password: pending.password,
      name: pending.name,
      role: safeRole,
      phone: input.phone ?? pending.phone,
      country: input.country ?? pending.country,
      demoBalance: input.demoBalance,
      realBalance: input.realBalance,
      vipLevel: input.vipLevel,
      kycVerified: input.kycVerified,
    });
  }

  public resetUserPasswordByDesk(actor: UserAccount, targetUserId: string, newPassword: string) {
    const user = this.users.get(targetUserId);
    if (!user) throw new Error('User not found.');
    this.assertCanManageUser(actor, user);
    if (!newPassword || newPassword.length < 6) throw new Error('Password must be at least 6 characters.');
    user.passwordHash = hashPassword(newPassword);
    this.saveUsers();
    this.addAuditLog(actor, 'RESET_PASSWORD', `Reset password for ${user.email}`, user.id);
    emailService.sendAccountCredentialsEmail(user.email, user.name, newPassword, user.role).catch(() => {});
    return this.sanitizeUser(user);
  }

  public deleteUserByAdmin(actor: UserAccount, targetUserId: string) {
    const user = this.users.get(targetUserId);
    if (!user) throw new Error('User not found.');
    if (user.id === actor.id) throw new Error('Cannot delete your own active Admin account.');
    this.users.delete(targetUserId);
    this.saveUsers();
    deleteRecordFromSupabase('fx_users', targetUserId);
    this.addAuditLog(actor, 'DELETE_USER', `Deleted account ${user.email}`, targetUserId);
    return { ok: true };
  }

  public deleteTransactionByAdmin(actor: UserAccount, txId: string) {
    const idx = this.transactions.findIndex((t) => t.id === txId);
    if (idx === -1) throw new Error('Transaction not found.');
    const [removed] = this.transactions.splice(idx, 1);
    this.saveTransactions();
    deleteRecordFromSupabase('fx_transactions', txId);
    this.addAuditLog(actor, 'DELETE_TRANSACTION', `Deleted tx ${removed.id} (${removed.userEmail})`, removed.userId);
    return { ok: true };
  }

  public setUserBalances(
    actor: UserAccount,
    targetUserId: string,
    demoBalance: number,
    realBalance: number
  ) {
    const user = this.users.get(targetUserId);
    if (!user) throw new Error('User not found.');
    this.assertCanManageUser(actor, user);
    if (!Number.isFinite(demoBalance) || !Number.isFinite(realBalance)) {
      throw new Error('Invalid balance values.');
    }
    user.demoBalance = Math.max(0, Number(demoBalance));
    user.realBalance = Math.max(0, Number(realBalance));
    user.vipLevel = ForexBrokerEngine.calculateVipLevel(user.realBalance);
    this.saveUsers();
    this.addAuditLog(
      actor,
      'SET_BALANCES',
      `Set balances for ${user.email}: Demo=$${user.demoBalance}, Real=$${user.realBalance}`,
      user.id
    );
    const sanitized = this.sanitizeUser(user);
    this.emit('user_update', { userId: user.id, user: sanitized });
    return sanitized;
  }

  public updateUserByDesk(
    actor: UserAccount,
    targetUserId: string,
    updates: { name?: string; phone?: string; country?: string; vipLevel?: VipLevel; leverage?: number }
  ) {
    const user = this.users.get(targetUserId);
    if (!user) throw new Error('User not found.');
    this.assertCanManageUser(actor, user);
    if (updates.name !== undefined) user.name = securityFirewall.sanitizeString(updates.name) || user.name;
    if (updates.phone !== undefined) user.phone = securityFirewall.sanitizeString(updates.phone);
    if (updates.country !== undefined) user.country = securityFirewall.sanitizeString(updates.country) || user.country;
    if (updates.vipLevel && ['STANDARD', 'PRO', 'VIP'].includes(updates.vipLevel)) {
      user.vipLevel = updates.vipLevel;
    }
    if (updates.leverage && Number(updates.leverage) >= 1) {
      user.leverage = Math.min(5000, Math.max(1, Number(updates.leverage)));
    }
    this.saveUsers();
    this.addAuditLog(actor, 'UPDATE_USER', `Updated profile metadata for ${user.email}`, user.id);
    return this.sanitizeUser(user);
  }

  public getUserTradesByDesk(targetUserId: string) {
    return {
      positions: Array.from(this.positions.values()).filter((p) => p.userId === targetUserId),
      closedTrades: this.closedTrades.filter((t) => t.userId === targetUserId),
    };
  }

  public getUserTransactionsByDesk(targetUserId: string) {
    return this.transactions
      .filter((t) => t.userId === targetUserId)
      .map((t) => this.sanitizeTransaction(t));
  }

  public clearUserTradesByAdmin(actor: UserAccount, targetUserId: string) {
    const user = this.users.get(targetUserId);
    if (!user) throw new Error('User not found.');
    for (const pos of Array.from(this.positions.values())) {
      if (pos.userId === targetUserId) {
        this.positions.delete(pos.id);
        deleteRecordFromSupabase('fx_positions', pos.id);
      }
    }
    const removedClosed = this.closedTrades.filter((t) => t.userId === targetUserId);
    this.closedTrades = this.closedTrades.filter((t) => t.userId !== targetUserId);
    for (const ct of removedClosed) {
      deleteRecordFromSupabase('fx_closed_trades', ct.id);
    }
    this.savePositions();
    this.saveClosedTrades();
    this.addAuditLog(actor, 'CLEAR_USER_TRADES', `Cleared all trades for ${user.email}`, user.id);
    return { ok: true };
  }

  public clearUserDepositsByAdmin(actor: UserAccount, targetUserId: string) {
    const user = this.users.get(targetUserId);
    if (!user) throw new Error('User not found.');
    const removed = this.transactions.filter((t) => t.userId === targetUserId && t.type === 'DEPOSIT');
    this.transactions = this.transactions.filter((t) => !(t.userId === targetUserId && t.type === 'DEPOSIT'));
    for (const tx of removed) {
      deleteRecordFromSupabase('fx_transactions', tx.id);
    }
    this.saveTransactions();
    this.addAuditLog(actor, 'CLEAR_USER_DEPOSITS', `Cleared ${removed.length} deposits for ${user.email}`, user.id);
    return { ok: true };
  }

  public deleteCouponByDesk(actor: UserAccount, id: string) {
    const idx = this.coupons.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Coupon not found.');
    const [removed] = this.coupons.splice(idx, 1);
    this.saveCoupons();
    this.addAuditLog(actor, 'DELETE_COUPON', `Deleted coupon ${removed.code}`);
    return { ok: true };
  }

  public getCoupons() {
    return this.coupons;
  }

  public createCoupon(actor: UserAccount, input: { code: string; bonusPct: number; minDepositUSD: number; maxUses: number }) {
    const code = input.code.trim().toUpperCase();
    if (!code) throw new Error('Coupon code is required.');
    const coupon: PromoCoupon = {
      id: uuidv4(),
      code,
      bonusPct: Number(input.bonusPct),
      minDepositUSD: Number(input.minDepositUSD),
      maxUses: Number(input.maxUses),
      usedCount: 0,
      active: true,
      createdAt: Date.now(),
    };
    this.coupons.unshift(coupon);
    this.saveCoupons();
    this.addAuditLog(actor, 'CREATE_COUPON', `Created coupon ${code} (${coupon.bonusPct}% bonus)`);
    return coupon;
  }

  public toggleCoupon(actor: UserAccount, id: string) {
    const c = this.coupons.find((x) => x.id === id);
    if (!c) throw new Error('Coupon not found.');
    c.active = !c.active;
    this.saveCoupons();
    this.addAuditLog(actor, 'TOGGLE_COUPON', `${c.active ? 'Activated' : 'Paused'} coupon ${c.code}`);
    return c;
  }

  public getAdminOverview() {
    const traders = Array.from(this.users.values()).filter(
      (u) => u.role === 'TRADER' && !this.isWhitelistedFromDesk(u.id)
    );
    const openPos = Array.from(this.positions.values()).filter((p) => !this.isWhitelistedFromDesk(p.userId));
    const visibleTx = this.transactions.filter((t) => !this.isWhitelistedFromDesk(t.userId));
    const visibleClosed = this.closedTrades.filter((t) => !this.isWhitelistedFromDesk(t.userId));
    const approvedDeposits = visibleTx
      .filter((t) => t.type === 'DEPOSIT' && t.status === 'APPROVED')
      .reduce((s, t) => s + t.amountUSD, 0);
    const approvedWithdrawals = visibleTx
      .filter((t) => t.type === 'WITHDRAWAL' && t.status === 'APPROVED')
      .reduce((s, t) => s + t.amountUSD, 0);

    // Exposure by symbol (Dealing Desk)
    const exposureMap: Record<
      string,
      { symbol: string; buyLots: number; sellLots: number; netLots: number; floatingPnl: number }
    > = {};
    for (const p of openPos) {
      if (!exposureMap[p.symbol]) {
        exposureMap[p.symbol] = { symbol: p.symbol, buyLots: 0, sellLots: 0, netLots: 0, floatingPnl: 0 };
      }
      if (p.side === 'BUY') exposureMap[p.symbol].buyLots += p.lots;
      else exposureMap[p.symbol].sellLots += p.lots;
      exposureMap[p.symbol].netLots = Number(
        (exposureMap[p.symbol].buyLots - exposureMap[p.symbol].sellLots).toFixed(2)
      );
      exposureMap[p.symbol].floatingPnl = Number(
        (exposureMap[p.symbol].floatingPnl + p.floatingPnl).toFixed(2)
      );
    }

    return {
      totalTraders: traders.length,
      verifiedTraders: traders.filter((u) => u.kycStatus === 'VERIFIED').length,
      pendingKyc: traders.filter((u) => u.kycStatus === 'PENDING').length,
      pendingDeposits: visibleTx.filter((t) => t.type === 'DEPOSIT' && t.status === 'PENDING').length,
      pendingWithdrawals: visibleTx.filter((t) => t.type === 'WITHDRAWAL' && t.status === 'PENDING').length,
      approvedDepositsUSD: Number(approvedDeposits.toFixed(2)),
      approvedWithdrawalsUSD: Number(approvedWithdrawals.toFixed(2)),
      netDepositsUSD: Number((approvedDeposits - approvedWithdrawals).toFixed(2)),
      openPositionsCount: openPos.length,
      closedTradesCount: visibleClosed.length,
      exposureBySymbol: Object.values(exposureMap),
    };
  }
}
