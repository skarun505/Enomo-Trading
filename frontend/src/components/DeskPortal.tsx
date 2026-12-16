import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  CreditCard,
  FileText,
  Lock,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Tag,
  Unlock,
  Users,
  XCircle,
} from 'lucide-react';
import {
  AuditLog,
  DepositPaymentSettings,
  ForexInstrument,
  Position,
  PromoCoupon,
  RiskConfig,
  SupportTicket,
  Transaction,
  UserAccount,
} from '../types';
import { apiFetch } from '../utils/api';

interface DeskPortalProps {
  currentUser: UserAccount;
  instruments: ForexInstrument[];
  onInstrumentsUpdated: () => void;
}

type DeskTab = 'OVERVIEW' | 'CASHIER' | 'CASHFLOW' | 'TRADERS' | 'TRADES' | 'RISK' | 'MARKETS' | 'PAYMENTS' | 'SUPPORT' | 'AUDIT';

export const DeskPortal: React.FC<DeskPortalProps> = ({
  currentUser,
  instruments,
  onInstrumentsUpdated,
}) => {
  const isAdmin = currentUser.role === 'ADMIN';
  const [tab, setTab] = useState<DeskTab>('OVERVIEW');
  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [riskConfig, setRiskConfig] = useState<RiskConfig | null>(null);
  const [paymentSettings, setPaymentSettings] = useState<DepositPaymentSettings | null>(null);
  const [coupons, setCoupons] = useState<PromoCoupon[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [ticketReply, setTicketReply] = useState<Record<string, string>>({});
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [securityLogs, setSecurityLogs] = useState<any[]>([]);
  const [cfType, setCfType] = useState<'ALL' | 'DEPOSIT' | 'WITHDRAWAL'>('ALL');
  const [cfStatus, setCfStatus] = useState<'ALL' | 'APPROVED' | 'PENDING' | 'REJECTED'>('ALL');
  const [cfStart, setCfStart] = useState('');
  const [cfEnd, setCfEnd] = useState('');
  const [search, setSearch] = useState('');
  const [kycPreviewUser, setKycPreviewUser] = useState<UserAccount | null>(null);
  const [txProofPreview, setTxProofPreview] = useState<Transaction | null>(null);
  const [riskModalUser, setRiskModalUser] = useState<UserAccount | null>(null);
  const [userRiskForm, setUserRiskForm] = useState({
    enabled: false,
    targetWinRate: 30,
    microPipSniping: true,
    applyToRealOnly: true,
  });
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserPw, setNewUserPw] = useState('');
  const [newUserRole, setNewUserRole] = useState<'TRADER' | 'MANAGER'>('TRADER');
  const [msg, setMsg] = useState<string | null>(null);

  // New coupon form
  const [newCode, setNewCode] = useState('');
  const [newBonusPct, setNewBonusPct] = useState('20');
  const [newMinDep, setNewMinDep] = useState('100');

  // New currency pair form
  const [newSym, setNewSym] = useState('');
  const [newSymName, setNewSymName] = useState('');
  const [newSymPrice, setNewSymPrice] = useState('1.4850');
  const [newSymSpread, setNewSymSpread] = useState('1.8');
  const [newSymCat, setNewSymCat] = useState<'MAJOR' | 'MINOR' | 'METALS'>('MINOR');

  const loadAll = async () => {
    const results = await Promise.allSettled([
      apiFetch('/api/desk/overview'),
      apiFetch('/api/desk/users'),
      apiFetch('/api/desk/transactions'),
      apiFetch('/api/desk/positions'),
      apiFetch('/api/desk/risk'),
      apiFetch('/api/wallet/payment-settings'),
      apiFetch('/api/desk/coupons'),
      apiFetch('/api/desk/audit-logs'),
      apiFetch('/api/desk/support/tickets'),
    ]);
    if (results[0].status === 'fulfilled') setOverview(results[0].value.overview);
    if (results[1].status === 'fulfilled') setUsers(results[1].value.users);
    if (results[2].status === 'fulfilled') setTransactions(results[2].value.transactions);
    if (results[3].status === 'fulfilled') setPositions(results[3].value.positions);
    if (results[4].status === 'fulfilled') setRiskConfig(results[4].value.riskConfig);
    if (results[5].status === 'fulfilled') setPaymentSettings(results[5].value.paymentSettings);
    if (results[6].status === 'fulfilled') setCoupons(results[6].value.coupons);
    if (results[7].status === 'fulfilled') setAuditLogs(results[7].value.logs);
    if (results[8].status === 'fulfilled') setTickets(results[8].value.tickets);
    if (isAdmin) {
      apiFetch('/api/desk/security-logs')
        .then((r) => setSecurityLogs(r.securityLogs || []))
        .catch(() => {});
    }
  };

  useEffect(() => {
    loadAll();
    const id = setInterval(() => {
      if (!document.hidden) loadAll();
    }, 25000);
    const onVis = () => {
      if (!document.hidden) loadAll();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const flash = (text: string) => {
    setMsg(text);
    setTimeout(() => setMsg(null), 3500);
  };

  const reviewTx = async (txId: string, decision: 'APPROVED' | 'REJECTED') => {
    let reason: string | undefined;
    if (decision === 'REJECTED') {
      const r = prompt('Enter rejection reason (optional):', 'Invalid payment proof / UTR');
      if (r === null) return;
      reason = r;
    }
    await apiFetch(`/api/desk/transactions/${txId}/review`, {
      method: 'POST',
      body: JSON.stringify({ decision, reason }),
    });
    flash(`Transaction ${txId} ${decision}.`);
    loadAll();
  };

  const resetUserPw = async (u: UserAccount) => {
    const pw = prompt(`Enter new password (min 6 chars) for ${u.email}:`, 'trader123');
    if (!pw) return;
    await apiFetch(`/api/desk/users/${u.id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword: pw }),
    });
    flash(`Password reset for ${u.email}.`);
  };

  const resetUserDemo = async (u: UserAccount) => {
    await apiFetch(`/api/desk/users/${u.id}/reset-demo`, { method: 'POST' });
    flash(`Demo balance reset to $10,000 for ${u.email}.`);
    loadAll();
  };

  const deleteUser = async (u: UserAccount) => {
    if (!confirm(`Permanently delete ${u.email}?`)) return;
    await apiFetch(`/api/desk/users/${u.id}`, { method: 'DELETE' });
    flash(`Deleted ${u.email}.`);
    loadAll();
  };

  const reviewKyc = async (userId: string, decision: 'VERIFIED' | 'REJECTED') => {
    await apiFetch(`/api/desk/users/${userId}/kyc`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    flash(`KYC updated to ${decision}.`);
    loadAll();
  };

  const deleteTx = async (txId: string) => {
    if (!confirm(`Delete transaction ${txId}?`)) return;
    await apiFetch(`/api/desk/transactions/${txId}`, { method: 'DELETE' });
    flash(`Deleted transaction ${txId}.`);
    loadAll();
  };

  const setBalances = async (u: UserAccount) => {
    const demoRaw = prompt(`Set DEMO balance for ${u.email}:`, String(u.demoBalance));
    if (demoRaw === null) return;
    const realRaw = prompt(`Set REAL balance for ${u.email}:`, String(u.realBalance));
    if (realRaw === null) return;
    await apiFetch(`/api/desk/users/${u.id}/set-balances`, {
      method: 'POST',
      body: JSON.stringify({ demoBalance: Number(demoRaw), realBalance: Number(realRaw) }),
    });
    flash(`Updated Demo & Real balances for ${u.email}.`);
    loadAll();
  };

  const deleteCoupon = async (id: string) => {
    await apiFetch(`/api/desk/coupons/${id}`, { method: 'DELETE' });
    flash('Coupon deleted.');
    loadAll();
  };

  const adjustBalance = async (user: UserAccount) => {
    const raw = prompt(
      `Enter USD adjustment for ${user.email} (e.g. 500 or -100) on REAL balance:`,
      '500'
    );
    if (!raw) return;
    const deltaUSD = Number(raw);
    if (isNaN(deltaUSD)) return;
    await apiFetch(`/api/desk/users/${user.id}/adjust`, {
      method: 'POST',
      body: JSON.stringify({ mode: 'REAL', deltaUSD, note: 'Manual Desk Adjustment' }),
    });
    flash(`Adjusted ${user.email} by $${deltaUSD}.`);
    loadAll();
  };

  const toggleFreeze = async (user: UserAccount) => {
    await apiFetch(`/api/desk/users/${user.id}/freeze`, {
      method: 'POST',
      body: JSON.stringify({ isFrozen: !user.isFrozen }),
    });
    flash(`${user.email} ${!user.isFrozen ? 'frozen' : 'unfrozen'}.`);
    loadAll();
  };

  const toggleCrypto = async (user: UserAccount) => {
    await apiFetch(`/api/desk/users/${user.id}/crypto`, {
      method: 'POST',
      body: JSON.stringify({ cryptoEnabled: !user.cryptoEnabled }),
    });
    flash(`Crypto ${!user.cryptoEnabled ? 'activated' : 'disabled'} for ${user.email}.`);
    loadAll();
  };

  const forceClose = async (posId: string, customExitPrice?: number) => {
    await apiFetch(`/api/desk/positions/${posId}/force-close`, {
      method: 'POST',
      body: JSON.stringify(customExitPrice ? { customExitPrice } : {}),
    });
    flash(`Position ${posId} closed${customExitPrice ? ` @ ${customExitPrice}` : ''}.`);
    loadAll();
  };

  const saveRisk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!riskConfig) return;
    await apiFetch('/api/desk/risk', {
      method: 'PUT',
      body: JSON.stringify(riskConfig),
    });
    flash('Risk & Dealing configuration saved.');
    loadAll();
  };

  const savePayments = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentSettings) return;
    await apiFetch('/api/desk/payment-settings', {
      method: 'PUT',
      body: JSON.stringify(paymentSettings),
    });
    flash('Deposit payment settings updated.');
    loadAll();
  };

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/desk/coupons', {
      method: 'POST',
      body: JSON.stringify({
        code: newCode,
        bonusPct: Number(newBonusPct),
        minDepositUSD: Number(newMinDep),
        maxUses: 100,
      }),
    });
    setNewCode('');
    flash('Promo coupon created.');
    loadAll();
  };

  const toggleCoupon = async (id: string) => {
    await apiFetch(`/api/desk/coupons/${id}/toggle`, { method: 'POST' });
    loadAll();
  };

  const updateInstrument = async (symbol: string, patch: Partial<ForexInstrument>) => {
    await apiFetch(`/api/desk/instruments/${encodeURIComponent(symbol)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    onInstrumentsUpdated();
    flash(`Updated ${symbol}.`);
  };

  const filteredUsers = users.filter(
    (u) =>
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 bg-[#0b0e14] p-4 overflow-y-auto">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111622] border border-[#1f293d] rounded-xl px-4 py-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              {isAdmin ? 'Super Admin & Dealing Desk' : 'Desk Manager Portal'}
              <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                {currentUser.role}
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Manual cashier approvals, KYC review, trader accounts, dealing exposure &amp; risk controls
            </p>
          </div>
          <button
            onClick={loadAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#182136] hover:bg-[#222f4d] text-xs font-semibold text-slate-200"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        {msg && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300">
            {msg}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'OVERVIEW', label: 'Overview & Exposure', icon: Activity },
            { id: 'CASHIER', label: `Cashier (${transactions.filter((t) => t.status === 'PENDING').length})`, icon: CreditCard },
            ...(isAdmin ? [{ id: 'CASHFLOW', label: 'Cashflow & Analytics', icon: Activity }] : []),
            { id: 'TRADERS', label: 'Traders & KYC', icon: Users },
            { id: 'TRADES', label: `Live Trades (${positions.length})`, icon: ShieldAlert },
            { id: 'RISK', label: 'Risk & Routing', icon: Sliders },
            { id: 'MARKETS', label: `Markets (${instruments.length})`, icon: Tag },
            { id: 'PAYMENTS', label: 'Payments & Promos', icon: CreditCard },
            { id: 'SUPPORT', label: `Support (${tickets.filter((t) => t.status === 'OPEN').length})`, icon: MessageSquare },
            { id: 'AUDIT', label: 'Audit Logs', icon: FileText },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as DeskTab)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                tab === t.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#111622] border border-[#1f293d] text-slate-400 hover:text-white'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {tab === 'OVERVIEW' && overview && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'Total Traders', value: overview.totalTraders, sub: `${overview.verifiedTraders} KYC Verified` },
                { label: 'Pending Approvals', value: overview.pendingDeposits + overview.pendingWithdrawals, sub: `${overview.pendingKyc} Pending KYC` },
                { label: 'Net Deposits', value: `$${overview.netDepositsUSD.toLocaleString()}`, sub: `In: $${overview.approvedDepositsUSD} / Out: $${overview.approvedWithdrawalsUSD}` },
                { label: 'Open Positions', value: overview.openPositionsCount, sub: `${overview.closedTradesCount} Closed Trades` },
              ].map((card) => (
                <div key={card.label} className="p-4 rounded-xl bg-[#111622] border border-[#1f293d]">
                  <div className="text-xs text-slate-400">{card.label}</div>
                  <div className="text-2xl font-bold text-white mt-1">{card.value}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{card.sub}</div>
                </div>
              ))}
            </div>

            <div className="bg-[#111622] border border-[#1f293d] rounded-xl p-4">
              <h3 className="text-sm font-bold text-white mb-3">Dealing Desk — Live Net Exposure by Symbol</h3>
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] text-slate-400 border-b border-[#1f293d]">
                  <tr>
                    <th className="py-2">Symbol</th>
                    <th className="py-2">Buy Lots</th>
                    <th className="py-2">Sell Lots</th>
                    <th className="py-2">Net Lots</th>
                    <th className="py-2 text-right">Client Floating P&amp;L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a2234]">
                  {overview.exposureBySymbol.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-500">
                        No open positions across any symbol.
                      </td>
                    </tr>
                  ) : (
                    overview.exposureBySymbol.map((ex: any) => (
                      <tr key={ex.symbol}>
                        <td className="py-2 font-bold text-white">{ex.symbol}</td>
                        <td className="py-2 font-mono text-emerald-400">{ex.buyLots.toFixed(2)}</td>
                        <td className="py-2 font-mono text-rose-400">{ex.sellLots.toFixed(2)}</td>
                        <td className="py-2 font-mono text-white">{ex.netLots.toFixed(2)}</td>
                        <td
                          className={`py-2 font-mono font-bold text-right ${
                            ex.floatingPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {ex.floatingPnl >= 0 ? '+' : ''}${ex.floatingPnl.toFixed(2)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CASHIER */}
        {tab === 'CASHIER' && (
          <div className="bg-[#111622] border border-[#1f293d] rounded-xl p-4 overflow-x-auto">
            <h3 className="text-sm font-bold text-white mb-3">Manual Deposit &amp; Withdrawal Queue</h3>
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] text-slate-400 border-b border-[#1f293d]">
                <tr>
                  <th className="py-2">ID</th>
                  <th className="py-2">Trader</th>
                  <th className="py-2">Type</th>
                  <th className="py-2">Amount</th>
                  <th className="py-2">Method / UTR</th>
                  <th className="py-2">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a2234]">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2.5 font-mono text-slate-400">{tx.id}</td>
                    <td className="py-2.5">
                      <div className="font-semibold text-white">{tx.userName}</div>
                      <div className="text-[11px] text-slate-400">{tx.userEmail}</div>
                    </td>
                    <td className="py-2.5 font-semibold text-white">{tx.type}</td>
                    <td className="py-2.5 font-mono">
                      ${tx.amountUSD.toFixed(2)}
                      {tx.bonusUSD ? <span className="text-emerald-400 ml-1">(+${tx.bonusUSD})</span> : null}
                    </td>
                    <td className="py-2.5 text-slate-300">
                      <div>{tx.method} {tx.utrRef ? `• ${tx.utrRef}` : ''}</div>
                      {tx.paymentScreenshot && (
                        <button
                          onClick={() => setTxProofPreview(tx)}
                          className="text-[10px] text-blue-400 hover:underline font-semibold mt-0.5"
                        >
                          View Screenshot
                        </button>
                      )}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          tx.status === 'APPROVED'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : tx.status === 'REJECTED'
                            ? 'bg-rose-500/15 text-rose-400'
                            : 'bg-amber-500/15 text-amber-400'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-right space-x-1.5">
                      {tx.status === 'PENDING' && (
                        <>
                          <button
                            onClick={() => reviewTx(tx.id, 'APPROVED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Approve
                          </button>
                          <button
                            onClick={() => reviewTx(tx.id, 'REJECTED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 text-[11px] font-semibold"
                          >
                            <XCircle className="w-3 h-3" /> Reject
                          </button>
                        </>
                      )}
                      {isAdmin && (
                        <button
                          onClick={() => deleteTx(tx.id)}
                          className="px-2 py-1 rounded bg-[#1b2436] hover:bg-rose-600/30 text-slate-300 text-[10px]"
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* CASHFLOW & DATE ANALYTICS (ADMIN ONLY) */}
        {tab === 'CASHFLOW' && isAdmin && (
          <div className="bg-[#111622] border border-[#1f293d] rounded-xl p-4 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-white">Cashflow &amp; Date Range Analytics</h3>
              <div className="flex flex-wrap gap-2">
                <select
                  value={cfType}
                  onChange={(e) => setCfType(e.target.value as any)}
                  className="px-2.5 py-1.5 rounded bg-[#0b0e14] border border-[#243047] text-white"
                >
                  <option value="ALL">All Types</option>
                  <option value="DEPOSIT">Deposits</option>
                  <option value="WITHDRAWAL">Withdrawals</option>
                </select>
                <select
                  value={cfStatus}
                  onChange={(e) => setCfStatus(e.target.value as any)}
                  className="px-2.5 py-1.5 rounded bg-[#0b0e14] border border-[#243047] text-white"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="APPROVED">Approved</option>
                  <option value="PENDING">Pending</option>
                  <option value="REJECTED">Rejected</option>
                </select>
                <input
                  type="date"
                  value={cfStart}
                  onChange={(e) => setCfStart(e.target.value)}
                  className="px-2.5 py-1.5 rounded bg-[#0b0e14] border border-[#243047] text-white"
                />
                <input
                  type="date"
                  value={cfEnd}
                  onChange={(e) => setCfEnd(e.target.value)}
                  className="px-2.5 py-1.5 rounded bg-[#0b0e14] border border-[#243047] text-white"
                />
              </div>
            </div>

            {(() => {
              const startMs = cfStart ? new Date(cfStart).getTime() : 0;
              const endMs = cfEnd ? new Date(cfEnd).getTime() + 86400000 : Infinity;
              const list = transactions.filter((t) => {
                if (cfType !== 'ALL' && t.type !== cfType) return false;
                if (cfStatus !== 'ALL' && t.status !== cfStatus) return false;
                if (t.createdAt < startMs || t.createdAt > endMs) return false;
                return true;
              });
              const depTotal = list.filter((t) => t.type === 'DEPOSIT').reduce((s, t) => s + t.amountUSD, 0);
              const wdTotal = list.filter((t) => t.type === 'WITHDRAWAL').reduce((s, t) => s + t.amountUSD, 0);
              return (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-lg bg-[#0b0e14] border border-[#1f293d]">
                      <div className="text-slate-400">Filtered Deposits</div>
                      <div className="text-lg font-mono font-bold text-emerald-400">${depTotal.toFixed(2)}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-[#0b0e14] border border-[#1f293d]">
                      <div className="text-slate-400">Filtered Withdrawals</div>
                      <div className="text-lg font-mono font-bold text-rose-400">${wdTotal.toFixed(2)}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-[#0b0e14] border border-[#1f293d]">
                      <div className="text-slate-400">Net Cashflow ({list.length} tx)</div>
                      <div className="text-lg font-mono font-bold text-white">${(depTotal - wdTotal).toFixed(2)}</div>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="text-[11px] text-slate-400 border-b border-[#1f293d]">
                        <tr>
                          <th className="py-2">ID</th>
                          <th className="py-2">Trader</th>
                          <th className="py-2">Type</th>
                          <th className="py-2">Amount</th>
                          <th className="py-2">Status</th>
                          <th className="py-2 text-right">Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1a2234]">
                        {list.map((tx) => (
                          <tr key={tx.id}>
                            <td className="py-2 font-mono text-slate-400">{tx.id}</td>
                            <td className="py-2 text-white">{tx.userEmail}</td>
                            <td className="py-2 font-semibold">{tx.type}</td>
                            <td className="py-2 font-mono">${tx.amountUSD.toFixed(2)}</td>
                            <td className="py-2">{tx.status}</td>
                            <td className="py-2 text-right text-slate-400">
                              {new Date(tx.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* TRADERS & KYC */}
        {tab === 'TRADERS' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await apiFetch('/api/desk/users', {
                    method: 'POST',
                    body: JSON.stringify({
                      email: newUserEmail,
                      name: newUserName,
                      password: newUserPw,
                      role: newUserRole,
                    }),
                  });
                  setNewUserEmail('');
                  setNewUserName('');
                  setNewUserPw('');
                  flash('New user account created.');
                  loadAll();
                } catch (err: any) {
                  flash(err.message);
                }
              }}
              className="bg-[#111622] border border-[#1f293d] rounded-xl p-4 grid sm:grid-cols-5 gap-2 text-xs"
            >
              <input
                type="text"
                required
                placeholder="Full Name"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
              />
              <input
                type="password"
                required
                placeholder="Password"
                value={newUserPw}
                onChange={(e) => setNewUserPw(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
              />
              <select
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value as any)}
                className="px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
              >
                <option value="TRADER">TRADER</option>
                <option value="MANAGER">MANAGER</option>
              </select>
              <button type="submit" className="px-3 py-2 rounded-lg bg-blue-600 text-white font-bold">
                + Create User
              </button>
            </form>

            <div className="bg-[#111622] border border-[#1f293d] rounded-xl p-4 space-y-3 overflow-x-auto">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-white">Traders, KYC &amp; Balance Control</h3>
              <input
                type="text"
                placeholder="Search by email or name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[#0b0e14] border border-[#243047] text-xs text-white w-64"
              />
            </div>
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] text-slate-400 border-b border-[#1f293d]">
                <tr>
                  <th className="py-2">Trader</th>
                  <th className="py-2">Role / VIP</th>
                  <th className="py-2">Demo / Live</th>
                  <th className="py-2">KYC</th>
                  <th className="py-2">Status</th>
                  <th className="py-2 text-right">Desk Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a2234]">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5">
                      <div className="font-semibold text-white">{u.name}</div>
                      <div className="text-[11px] text-slate-400">{u.email}</div>
                    </td>
                    <td className="py-2.5">
                      <span className="text-slate-200 font-semibold">{u.role}</span> •{' '}
                      <span className="text-amber-400">{u.vipLevel}</span>
                    </td>
                    <td className="py-2.5 font-mono">
                      <span className="text-blue-300">${u.demoBalance.toFixed(0)}</span> /{' '}
                      <span className="text-emerald-400">${u.realBalance.toFixed(2)}</span>
                    </td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            u.kycStatus === 'VERIFIED'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : u.kycStatus === 'PENDING'
                              ? 'bg-amber-500/15 text-amber-400'
                              : 'bg-slate-700/40 text-slate-300'
                          }`}
                        >
                          {u.kycStatus}
                        </span>
                        {u.kycDocImage && (
                          <button
                            onClick={() => setKycPreviewUser(u)}
                            className="px-2 py-0.5 rounded bg-blue-600/20 text-blue-300 text-[10px] font-semibold"
                          >
                            View ID
                          </button>
                        )}
                        {u.kycStatus === 'PENDING' && (
                          <>
                            <button
                              onClick={() => reviewKyc(u.id, 'VERIFIED')}
                              className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px]"
                            >
                              Verify
                            </button>
                            <button
                              onClick={() => reviewKyc(u.id, 'REJECTED')}
                              className="px-2 py-0.5 rounded bg-rose-600/30 text-rose-300 text-[10px]"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5">
                      {u.isFrozen ? (
                        <span className="text-rose-400 font-semibold">FROZEN</span>
                      ) : (
                        <span className="text-emerald-400">Active</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right space-x-1 whitespace-nowrap">
                      <button
                        onClick={() => toggleCrypto(u)}
                        className={`px-2 py-1 rounded text-[10px] font-semibold ${
                          u.cryptoEnabled
                            ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-[#1b2436] text-slate-300 hover:bg-amber-500/20 hover:text-amber-300'
                        }`}
                        title="Activate/Disable Crypto (> 1 Lakh) for this trader"
                      >
                        {u.cryptoEnabled ? 'Crypto: ON' : 'Enable Crypto'}
                      </button>
                      <button
                        onClick={() => {
                          setRiskModalUser(u);
                          setUserRiskForm({
                            enabled: u.customRiskSettings?.enabled ?? false,
                            targetWinRate: u.customRiskSettings?.targetWinRate ?? 30,
                            microPipSniping: u.customRiskSettings?.microPipSniping ?? true,
                            applyToRealOnly: u.customRiskSettings?.applyToRealOnly ?? true,
                          });
                        }}
                        className={`px-2 py-1 rounded text-[10px] font-semibold ${
                          u.customRiskSettings?.enabled
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/35'
                            : 'bg-[#1b2436] text-slate-300 hover:text-amber-300'
                        }`}
                        title="Individual User Risk Management"
                      >
                        {u.customRiskSettings?.enabled
                          ? `Risk: ${u.customRiskSettings.targetWinRate}%`
                          : 'User Risk'}
                      </button>
                      <button
                        onClick={() => adjustBalance(u)}
                        className="px-2 py-1 rounded bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 text-[10px] font-semibold"
                      >
                        Adjust $
                      </button>
                      <button
                        onClick={() => setBalances(u)}
                        className="px-2 py-1 rounded bg-blue-600/15 text-blue-200 text-[10px]"
                      >
                        Set $
                      </button>
                      <button
                        onClick={() => resetUserDemo(u)}
                        className="px-2 py-1 rounded bg-[#1b2436] text-slate-300 text-[10px]"
                      >
                        Reset Demo
                      </button>
                      <button
                        onClick={() => resetUserPw(u)}
                        className="px-2 py-1 rounded bg-[#1b2436] text-slate-300 text-[10px]"
                      >
                        Reset PW
                      </button>
                      <button
                        onClick={() => toggleFreeze(u)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1b2436] hover:bg-[#27334d] text-slate-200 text-[10px]"
                      >
                        {u.isFrozen ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        {u.isFrozen ? 'Unfreeze' : 'Freeze'}
                      </button>
                      {isAdmin && u.id !== currentUser.id && (
                        <button
                          onClick={() => deleteUser(u)}
                          className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 text-[10px] font-semibold"
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        )}

        {/* LIVE TRADES */}
        {tab === 'TRADES' && (
          <div className="bg-[#111622] border border-[#1f293d] rounded-xl p-4 overflow-x-auto">
            <h3 className="text-sm font-bold text-white mb-3">All Open Customer Positions</h3>
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] text-slate-400 border-b border-[#1f293d]">
                <tr>
                  <th className="py-2">Trader</th>
                  <th className="py-2">Mode</th>
                  <th className="py-2">Symbol</th>
                  <th className="py-2">Side / Lots</th>
                  <th className="py-2">Entry → Current</th>
                  <th className="py-2">Floating P&amp;L</th>
                  <th className="py-2 text-right">Desk Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a2234]">
                {positions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-500">
                      No open positions.
                    </td>
                  </tr>
                ) : (
                  positions.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2 text-slate-300">{p.userEmail}</td>
                      <td className="py-2 font-semibold">{p.accountMode}</td>
                      <td className="py-2 font-bold text-white">{p.symbol}</td>
                      <td className="py-2">
                        <span className={p.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}>
                          {p.side}
                        </span>{' '}
                        {p.lots.toFixed(2)}
                      </td>
                      <td className="py-2 font-mono">
                        {p.entryPrice} → {p.currentPrice}
                      </td>
                      <td
                        className={`py-2 font-mono font-bold ${
                          p.floatingPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {p.floatingPnl >= 0 ? '+' : ''}${p.floatingPnl.toFixed(2)}
                      </td>
                      <td className="py-2 text-right space-x-1.5">
                        <button
                          onClick={() => {
                            const raw = prompt(`Enter custom Desk Exit Price for ${p.symbol} (current ${p.currentPrice}):`, String(p.currentPrice));
                            if (raw && !isNaN(Number(raw))) forceClose(p.id, Number(raw));
                          }}
                          className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 text-[11px] font-semibold"
                        >
                          Settle @ Price
                        </button>
                        <button
                          onClick={() => forceClose(p.id)}
                          className="px-2.5 py-1 rounded bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 text-[11px] font-semibold"
                        >
                          Force Close
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* RISK & ROUTING */}
        {tab === 'RISK' && riskConfig && (
          <form onSubmit={saveRisk} className="bg-[#111622] border border-[#1f293d] rounded-xl p-5 max-w-2xl space-y-4">
            <h3 className="text-sm font-bold text-white">Risk &amp; Dealing Desk Configuration</h3>
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Execution Routing Mode</label>
                <select
                  value={riskConfig.routingMode}
                  onChange={(e) => setRiskConfig({ ...riskConfig, routingMode: e.target.value as any })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
                >
                  <option value="HYBRID">Hybrid (A-Book + B-Book)</option>
                  <option value="A_BOOK">A-Book (STP / Hedged)</option>
                  <option value="B_BOOK">B-Book (Internal Dealing)</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Global Spread Markup (Pips)</label>
                <input
                  type="number"
                  step="0.1"
                  value={riskConfig.spreadMarkupPips}
                  onChange={(e) => setRiskConfig({ ...riskConfig, spreadMarkupPips: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Margin Call Level (%)</label>
                <input
                  type="number"
                  value={riskConfig.marginCallLevelPct}
                  onChange={(e) => setRiskConfig({ ...riskConfig, marginCallLevelPct: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Margin Stop-Out Level (%)</label>
                <input
                  type="number"
                  value={riskConfig.stopOutLevelPct}
                  onChange={(e) => setRiskConfig({ ...riskConfig, stopOutLevelPct: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Max Lots Per Trade</label>
                <input
                  type="number"
                  value={riskConfig.maxLotsPerTrade}
                  onChange={(e) => setRiskConfig({ ...riskConfig, maxLotsPerTrade: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
                />
              </div>
            </div>

            {/* B-Book Desk P&L & Win Rate Control (like FX Trade / Binary Manager) */}
            <div className="pt-4 border-t border-[#1f293d] space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-amber-300">B-Book Desk P&amp;L &amp; Win-Rate Control</h4>
                  <p className="text-[11px] text-slate-400">
                    Controls B-Book execution bias &amp; micro-pip sniping (active when Routing is B-Book or Hybrid).
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(riskConfig.bBookControlEnabled)}
                    onChange={(e) =>
                      setRiskConfig({ ...riskConfig, bBookControlEnabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-amber-500"
                  />
                  Enable
                </label>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">
                    Target Trader Win Rate: <strong className="text-white">{riskConfig.targetWinRate}%</strong>
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={90}
                    step={5}
                    value={riskConfig.targetWinRate ?? 30}
                    onChange={(e) =>
                      setRiskConfig({ ...riskConfig, targetWinRate: Number(e.target.value) })
                    }
                    className="w-full accent-blue-500"
                  />
                </div>
                <div className="space-y-2 pt-1">
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(riskConfig.microPipSniping)}
                      onChange={(e) =>
                        setRiskConfig({ ...riskConfig, microPipSniping: e.target.checked })
                      }
                      className="accent-blue-500"
                    />
                    Micro-Pip Sniping Bias
                  </label>
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(riskConfig.applyToRealOnly)}
                      onChange={(e) =>
                        setRiskConfig({ ...riskConfig, applyToRealOnly: e.target.checked })
                      }
                      className="accent-blue-500"
                    />
                    Apply to Live (REAL) Accounts Only
                  </label>
                </div>
              </div>
            </div>

            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white">
              Save Risk Settings
            </button>
          </form>
        )}

        {/* MARKETS (ADMIN & MANAGER) */}
        {tab === 'MARKETS' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await apiFetch('/api/desk/instruments', {
                    method: 'POST',
                    body: JSON.stringify({
                      symbol: newSym,
                      name: newSymName,
                      category: newSymCat,
                      initialPrice: Number(newSymPrice),
                      baseSpreadPips: Number(newSymSpread),
                    }),
                  });
                  setNewSym('');
                  setNewSymName('');
                  onInstrumentsUpdated();
                  flash('New currency pair added and streaming live!');
                } catch (err: any) {
                  flash(err.message);
                }
              }}
              className="bg-[#111622] border border-[#1f293d] rounded-xl p-4 space-y-3 text-xs"
            >
              <h3 className="text-sm font-bold text-white">Add New Currency Pair / Instrument</h3>
              <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Symbol (e.g. EUR/CAD)"
                  value={newSym}
                  onChange={(e) => setNewSym(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white uppercase"
                />
                <input
                  type="text"
                  placeholder="Name (e.g. Euro vs CAD)"
                  value={newSymName}
                  onChange={(e) => setNewSymName(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white md:col-span-2"
                />
                <select
                  value={newSymCat}
                  onChange={(e) => setNewSymCat(e.target.value as any)}
                  className="px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
                >
                  <option value="MAJOR">MAJOR</option>
                  <option value="MINOR">MINOR</option>
                  <option value="METALS">METALS</option>
                </select>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="Initial Price"
                  value={newSymPrice}
                  onChange={(e) => setNewSymPrice(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white font-mono"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Pair
                </button>
              </div>
            </form>

            <div className="bg-[#111622] border border-[#1f293d] rounded-xl p-4 overflow-x-auto">
              <h3 className="text-sm font-bold text-white mb-3">Instrument &amp; Spread Management</h3>
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] text-slate-400 border-b border-[#1f293d]">
                <tr>
                  <th className="py-2">Symbol</th>
                  <th className="py-2">Category</th>
                  <th className="py-2">Base Spread (Pips)</th>
                  <th className="py-2">Commission / Lot</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a2234]">
                {instruments.map((inst) => (
                  <tr key={inst.symbol}>
                    <td className="py-2.5 font-bold text-white">{inst.symbol}</td>
                    <td className="py-2.5 text-slate-400">{inst.category}</td>
                    <td className="py-2.5">
                      <input
                        type="number"
                        step="0.1"
                        defaultValue={inst.baseSpreadPips}
                        onBlur={(e) =>
                          updateInstrument(inst.symbol, { baseSpreadPips: Number(e.target.value) })
                        }
                        className="w-20 px-2 py-1 rounded bg-[#0b0e14] border border-[#243047] text-white font-mono"
                      />
                    </td>
                    <td className="py-2.5">
                      <input
                        type="number"
                        step="0.5"
                        defaultValue={inst.commissionPerLot}
                        onBlur={(e) =>
                          updateInstrument(inst.symbol, { commissionPerLot: Number(e.target.value) })
                        }
                        className="w-20 px-2 py-1 rounded bg-[#0b0e14] border border-[#243047] text-white font-mono"
                      />
                    </td>
                    <td className="py-2.5">
                      <button
                        onClick={() => updateInstrument(inst.symbol, { isOpen: !inst.isOpen })}
                        className={`px-3 py-1 rounded text-[11px] font-bold ${
                          inst.isOpen
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-rose-500/20 text-rose-400'
                        }`}
                      >
                        {inst.isOpen ? 'OPEN' : 'CLOSED'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        )}

        {/* PAYMENTS & COUPONS */}
        {tab === 'PAYMENTS' && (
          <div className="grid md:grid-cols-2 gap-4">
            {paymentSettings && (
              <form onSubmit={savePayments} className="bg-[#111622] border border-[#1f293d] rounded-xl p-4 space-y-3 text-xs">
                <h3 className="text-sm font-bold text-white">Deposit Bank &amp; UPI Settings (Manager &amp; Admin)</h3>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-slate-400 mb-1">Bank Name</label>
                    <input
                      type="text"
                      value={paymentSettings.bankName}
                      onChange={(e) => setPaymentSettings({ ...paymentSettings, bankName: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Account Holder Name</label>
                    <input
                      type="text"
                      value={paymentSettings.accountHolderName}
                      onChange={(e) => setPaymentSettings({ ...paymentSettings, accountHolderName: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Account Number</label>
                    <input
                      type="text"
                      value={paymentSettings.accountNumber}
                      onChange={(e) => setPaymentSettings({ ...paymentSettings, accountNumber: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">IFSC / SWIFT Code</label>
                    <input
                      type="text"
                      value={paymentSettings.ifscOrSwift}
                      onChange={(e) => setPaymentSettings({ ...paymentSettings, ifscOrSwift: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">UPI ID</label>
                    <input
                      type="text"
                      value={paymentSettings.upiId}
                      onChange={(e) => setPaymentSettings({ ...paymentSettings, upiId: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">UPI Display Name</label>
                    <input
                      type="text"
                      value={paymentSettings.upiName}
                      onChange={(e) => setPaymentSettings({ ...paymentSettings, upiName: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Account Type</label>
                    <input
                      type="text"
                      value={paymentSettings.accountType}
                      onChange={(e) => setPaymentSettings({ ...paymentSettings, accountType: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Min Deposit (USD)</label>
                    <input
                      type="number"
                      min={1}
                      value={paymentSettings.minDepositUSD}
                      onChange={(e) => setPaymentSettings({ ...paymentSettings, minDepositUSD: Number(e.target.value) })}
                      className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Deposit Instructions</label>
                  <textarea
                    rows={3}
                    value={paymentSettings.instructions}
                    onChange={(e) => setPaymentSettings({ ...paymentSettings, instructions: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
                  />
                </div>
                <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold">
                  Save Payment Details
                </button>
              </form>
            )}

            <div className="bg-[#111622] border border-[#1f293d] rounded-xl p-4 space-y-3 text-xs">
              <h3 className="text-sm font-bold text-white">Promo Coupons</h3>
              <form onSubmit={createCoupon} className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="CODE"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded bg-[#0b0e14] border border-[#243047] text-white uppercase"
                />
                <input
                  type="number"
                  placeholder="%"
                  value={newBonusPct}
                  onChange={(e) => setNewBonusPct(e.target.value)}
                  className="w-16 px-2.5 py-1.5 rounded bg-[#0b0e14] border border-[#243047] text-white"
                />
                <input
                  type="number"
                  placeholder="Min $"
                  value={newMinDep}
                  onChange={(e) => setNewMinDep(e.target.value)}
                  className="w-20 px-2.5 py-1.5 rounded bg-[#0b0e14] border border-[#243047] text-white"
                />
                <button type="submit" className="px-3 py-1.5 rounded bg-emerald-600 text-white font-bold flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </form>
              <div className="space-y-1.5">
                {coupons.map((c) => (
                  <div key={c.id} className="flex items-center justify-between p-2 rounded bg-[#0b0e14] border border-[#1f293d]">
                    <div>
                      <span className="font-bold text-white">{c.code}</span>{' '}
                      <span className="text-emerald-400">+{c.bonusPct}%</span>{' '}
                      <span className="text-slate-400">(Min ${c.minDepositUSD} • Used {c.usedCount}/{c.maxUses})</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => toggleCoupon(c.id)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          c.active ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {c.active ? 'ACTIVE' : 'PAUSED'}
                      </button>
                      <button
                        onClick={() => deleteCoupon(c.id)}
                        className="px-2 py-0.5 rounded bg-rose-600/20 text-rose-300 text-[10px] font-bold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SUPPORT TICKETS */}
        {tab === 'SUPPORT' && (
          <div className="space-y-3">
            {tickets.length === 0 ? (
              <div className="bg-[#111622] border border-[#1f293d] rounded-xl p-6 text-center text-xs text-slate-500">
                No trader support tickets yet.
              </div>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="bg-[#111622] border border-[#1f293d] rounded-xl p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-white">{t.subject}</span>{' '}
                      <span className="text-slate-400">
                        ({t.id} • {t.userEmail} • {t.category})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-semibold">
                        {t.status}
                      </span>
                      {t.status !== 'RESOLVED' && (
                        <button
                          onClick={async () => {
                            await apiFetch(`/api/desk/support/tickets/${t.id}/status`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'RESOLVED' }),
                            });
                            loadAll();
                          }}
                          className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[11px] font-semibold"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {t.messages.map((m) => (
                      <div key={m.id} className="p-2 rounded bg-[#0b0e14] border border-[#1a2234]">
                        <span className="font-semibold text-blue-300">{m.senderName}: </span>
                        <span className="text-slate-200">{m.text}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Reply to trader..."
                      value={ticketReply[t.id] || ''}
                      onChange={(e) => setTicketReply({ ...ticketReply, [t.id]: e.target.value })}
                      className="flex-1 px-3 py-1.5 rounded bg-[#0b0e14] border border-[#243047] text-white"
                    />
                    <button
                      onClick={async () => {
                        const text = ticketReply[t.id];
                        if (!text?.trim()) return;
                        await apiFetch(`/api/support/tickets/${t.id}/reply`, {
                          method: 'POST',
                          body: JSON.stringify({ text }),
                        });
                        setTicketReply({ ...ticketReply, [t.id]: '' });
                        loadAll();
                      }}
                      className="px-3 py-1.5 rounded bg-blue-600 text-white font-semibold"
                    >
                      Reply
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* AUDIT LOGS + ADMIN SECURITY FIREWALL LOGS */}
        {tab === 'AUDIT' && (
          <div className="space-y-4">
            {isAdmin && securityLogs.length > 0 && (
              <div className="bg-[#111622] border border-rose-500/30 rounded-xl p-4 overflow-x-auto">
                <h3 className="text-sm font-bold text-rose-300 mb-3">SecurityFirewall Audit Logs</h3>
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] text-slate-400 border-b border-[#1f293d]">
                    <tr>
                      <th className="py-2">Time</th>
                      <th className="py-2">Type</th>
                      <th className="py-2">Endpoint</th>
                      <th className="py-2">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1a2234]">
                    {securityLogs.map((s, idx) => (
                      <tr key={idx}>
                        <td className="py-2 text-slate-400">{new Date(s.timestamp).toLocaleString()}</td>
                        <td className="py-2 font-mono text-rose-400">{s.type}</td>
                        <td className="py-2 text-slate-300">{s.endpoint}</td>
                        <td className="py-2 text-slate-300">{s.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="bg-[#111622] border border-[#1f293d] rounded-xl p-4 overflow-x-auto">
              <h3 className="text-sm font-bold text-white mb-3">Desk Audit Trail</h3>
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] text-slate-400 border-b border-[#1f293d]">
                <tr>
                  <th className="py-2">Time</th>
                  <th className="py-2">Actor</th>
                  <th className="py-2">Action</th>
                  <th className="py-2">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a2234]">
                {auditLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 text-slate-400 whitespace-nowrap">
                      {new Date(l.timestamp).toLocaleString()}
                    </td>
                    <td className="py-2 text-white font-semibold">
                      {l.actorName} ({l.actorRole})
                    </td>
                    <td className="py-2 font-mono text-blue-300">{l.action}</td>
                    <td className="py-2 text-slate-300">{l.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        )}
      </div>

      {kycPreviewUser && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#111622] border border-[#1f293d] rounded-2xl p-4 space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <div className="font-bold text-white">
                {kycPreviewUser.name} — {kycPreviewUser.kycDocType} ({kycPreviewUser.kycDocNumber})
              </div>
              <button onClick={() => setKycPreviewUser(null)} className="text-slate-400 hover:text-white">
                Close
              </button>
            </div>
            <img src={kycPreviewUser.kycDocImage} alt="KYC ID" className="w-full rounded-xl max-h-80 object-contain bg-black" />
          </div>
        </div>
      )}
      {riskModalUser && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch(`/api/desk/users/${riskModalUser.id}/risk`, {
                method: 'PUT',
                body: JSON.stringify(userRiskForm),
              });
              flash(`Updated individual risk for ${riskModalUser.email}.`);
              setRiskModalUser(null);
              loadAll();
            }}
            className="max-w-md w-full bg-[#111622] border border-[#1f293d] rounded-2xl p-5 space-y-4 text-xs"
          >
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-white">Individual Trader Risk Override</h3>
                <p className="text-[11px] text-slate-400">{riskModalUser.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setRiskModalUser(null)}
                className="text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-[#0b0e14] border border-[#243047] cursor-pointer">
              <span className="font-semibold text-white">Enable Individual Risk Override</span>
              <input
                type="checkbox"
                checked={userRiskForm.enabled}
                onChange={(e) => setUserRiskForm({ ...userRiskForm, enabled: e.target.checked })}
                className="w-4 h-4 accent-amber-500"
              />
            </label>

            <div>
              <label className="block text-slate-300 mb-1">
                Target Win Rate: <strong className="text-amber-300">{userRiskForm.targetWinRate}%</strong>
              </label>
              <input
                type="range"
                min={5}
                max={95}
                step={5}
                value={userRiskForm.targetWinRate}
                onChange={(e) =>
                  setUserRiskForm({ ...userRiskForm, targetWinRate: Number(e.target.value) })
                }
                className="w-full accent-amber-500"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={userRiskForm.microPipSniping}
                  onChange={(e) =>
                    setUserRiskForm({ ...userRiskForm, microPipSniping: e.target.checked })
                  }
                  className="accent-blue-500"
                />
                Micro-Pip Sniping Bias
              </label>
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={userRiskForm.applyToRealOnly}
                  onChange={(e) =>
                    setUserRiskForm({ ...userRiskForm, applyToRealOnly: e.target.checked })
                  }
                  className="accent-blue-500"
                />
                Apply to Live (REAL) Account Only
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
            >
              Save User Risk Settings
            </button>
          </form>
        </div>
      )}

      {txProofPreview && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#111622] border border-[#1f293d] rounded-2xl p-4 space-y-3 text-xs">
            <div className="flex justify-between items-center">
              <div className="font-bold text-white">
                {txProofPreview.id} — ${txProofPreview.amountUSD.toFixed(2)} ({txProofPreview.method})
              </div>
              <button onClick={() => setTxProofPreview(null)} className="text-slate-400 hover:text-white">
                Close
              </button>
            </div>
            <img
              src={txProofPreview.paymentScreenshot}
              alt="Payment Screenshot"
              className="w-full rounded-xl max-h-80 object-contain bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
};
