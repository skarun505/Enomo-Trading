export type UserRole = 'TRADER' | 'MANAGER' | 'ADMIN';
export type VipLevel = 'STANDARD' | 'PRO' | 'VIP';
export type KycStatus = 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
export type AccountMode = 'DEMO' | 'REAL';
export type TradeSide = 'BUY' | 'SELL';
export type OrderType = 'MARKET' | 'BUY_LIMIT' | 'SELL_LIMIT' | 'BUY_STOP' | 'SELL_STOP';
export type Timeframe = '1m' | '5m' | '15m' | '1H' | '4H' | '1D' | '1W' | '1M';

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: UserRole;
  country: string;
  phone: string;
  activeMode: AccountMode;
  demoBalance: number;
  realBalance: number;
  leverage: number;
  vipLevel: VipLevel;
  kycStatus: KycStatus;
  kycDocType?: string;
  kycDocNumber?: string;
  kycDocImage?: string;
  hasKycDoc?: boolean;
  kycSubmittedAt?: number;
  isFrozen: boolean;
  cryptoEnabled?: boolean;
  customRiskSettings?: {
    enabled: boolean;
    targetWinRate: number;
    microPipSniping: boolean;
    applyToRealOnly: boolean;
  };
  dailyLossLimit?: number | null;
  dailyDepositLimit?: number | null;
  requiredDepositTurnover?: number;
  completedDepositTurnover?: number;
  lockedBonusBalance?: number;
  requiredBonusTurnover?: number;
  completedBonusTurnover?: number;
  createdAt: number;
  lastLoginAt?: number;
}

export interface ForexInstrument {
  symbol: string;
  name: string;
  base: string;
  quote: string;
  category: 'MAJOR' | 'MINOR' | 'METALS';
  digits: number;
  pipSize: number;
  contractSize: number;
  baseSpreadPips: number;
  minLot: number;
  maxLot: number;
  lotStep: number;
  leverageMax: number;
  commissionPerLot: number;
  swapLong: number;
  swapShort: number;
  isOpen: boolean;
  description: string;
}

export interface TickQuote {
  symbol: string;
  bid: number;
  ask: number;
  mid: number;
  spreadPips: number;
  high24h: number;
  low24h: number;
  open24h: number;
  change24h: number;
  changePct24h: number;
  timestamp: number;
}

export interface Candle {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface Position {
  id: string;
  userId: string;
  userEmail: string;
  accountMode: AccountMode;
  symbol: string;
  side: TradeSide;
  lots: number;
  units: number;
  entryPrice: number;
  currentPrice: number;
  sl: number | null;
  tp: number | null;
  marginUsed: number;
  commission: number;
  swap: number;
  floatingPnl: number;
  floatingPips: number;
  openedAt: number;
  comment?: string;
}

export interface PendingOrder {
  id: string;
  userId: string;
  userEmail: string;
  accountMode: AccountMode;
  symbol: string;
  orderType: Exclude<OrderType, 'MARKET'>;
  side: TradeSide;
  lots: number;
  targetPrice: number;
  sl: number | null;
  tp: number | null;
  status: 'PENDING' | 'FILLED' | 'CANCELLED';
  createdAt: number;
}

export interface ClosedTrade {
  id: string;
  userId: string;
  userEmail: string;
  accountMode: AccountMode;
  symbol: string;
  side: TradeSide;
  lots: number;
  units: number;
  entryPrice: number;
  exitPrice: number;
  sl: number | null;
  tp: number | null;
  commission: number;
  swap: number;
  realizedPnl: number;
  realizedPips: number;
  closeReason: 'MANUAL' | 'PARTIAL_CLOSE' | 'TAKE_PROFIT' | 'STOP_LOSS' | 'MARGIN_STOP_OUT' | 'ADMIN_CLOSE';
  openedAt: number;
  closedAt: number;
}

export interface Transaction {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  type: 'DEPOSIT' | 'WITHDRAWAL' | 'ADJUSTMENT';
  amountUSD: number;
  method: string;
  utrRef?: string;
  paymentScreenshot?: string;
  hasProof?: boolean;
  notes?: string;
  promoCode?: string;
  bonusUSD?: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
  reviewedAt?: number;
  rejectionReason?: string;
  createdAt: number;
}

export interface PromoCoupon {
  id: string;
  code: string;
  bonusPct: number;
  minDepositUSD: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  createdAt: number;
}

export interface DepositPaymentSettings {
  upiId: string;
  upiName: string;
  bankName: string;
  accountHolderName: string;
  accountNumber: string;
  ifscOrSwift: string;
  accountType: string;
  instructions: string;
  minDepositUSD: number;
  minWithdrawalUSD?: number;
  cryptoTrc20Address?: string;
  updatedAt: number;
  updatedBy: string;
}

export interface RiskConfig {
  marginCallLevelPct: number;
  stopOutLevelPct: number;
  routingMode: 'B_BOOK' | 'A_BOOK' | 'HYBRID';
  maxLotsPerTrade: number;
  spreadMarkupPips: number;
  bBookControlEnabled: boolean;
  targetWinRate: number;
  microPipSniping: boolean;
  applyToRealOnly: boolean;
  updatedAt: number;
  updatedBy: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetUserId?: string;
  details: string;
  timestamp: number;
}

export interface AccountMetrics {
  balance: number;
  equity: number;
  usedMargin: number;
  freeMargin: number;
  marginLevelPct: number;
  floatingPnl: number;
  isMarginCall: boolean;
  isStopOut: boolean;
}

export type SupportTicketCategory = 'DEPOSIT' | 'WITHDRAWAL' | 'TRADING' | 'KYC' | 'GENERAL';
export type SupportTicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export interface SupportMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  timestamp: number;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  category: SupportTicketCategory;
  subject: string;
  status: SupportTicketStatus;
  messages: SupportMessage[];
  createdAt: number;
  updatedAt: number;
}
