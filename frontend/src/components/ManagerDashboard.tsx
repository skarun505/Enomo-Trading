import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowDownCircle,
  ArrowDownLeft,
  ArrowUpCircle,
  CheckCircle2,
  CreditCard,
  FileText,
  KeyRound,
  Lock,
  LogOut,
  MessageSquare,
  Moon,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sun,
  Tag,
  TrendingUp,
  Unlock,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  AuditLog,
  DepositPaymentSettings,
  Position,
  PromoCoupon,
  RiskConfig,
  SupportTicket,
  Transaction,
  UserAccount,
} from '../types';
import { apiFetch } from '../utils/api';
import { EnomoLogo } from './EnomoLogo';

interface ManagerDashboardProps {
  currentUser: UserAccount;
  onLogout: () => void;
}

type ManagerTab = 'CASHIER' | 'TRADERS' | 'TRADES' | 'RISK' | 'COUPONS' | 'SUPPORT' | 'AUDIT';

const INR_PER_USD = 85;

export const ManagerDashboard: React.FC<ManagerDashboardProps> = ({ currentUser, onLogout }) => {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('enomo_manager_theme') as 'dark' | 'light') || 'dark';
  });
  const isLight = theme === 'light';
  const [displayCurrency, setDisplayCurrency] = useState<'INR' | 'USD'>('INR');
  const [activeTab, setActiveTab] = useState<ManagerTab>('CASHIER');
  const [isLoading, setIsLoading] = useState(false);

  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [closedTrades, setClosedTrades] = useState<any[]>([]);
  const [riskConfig, setRiskConfig] = useState<RiskConfig | null>(null);
  const [paymentSettings, setPaymentSettings] = useState<DepositPaymentSettings | null>(null);
  const [coupons, setCoupons] = useState<PromoCoupon[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const [search, setSearch] = useState('');
  const [txStatusFilter, setTxStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [msg, setMsg] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);

  // Modals
  const [kycPreviewUser, setKycPreviewUser] = useState<UserAccount | null>(null);
  const [txProofPreview, setTxProofPreview] = useState<Transaction | null>(null);
  const [riskModalUser, setRiskModalUser] = useState<UserAccount | null>(null);
  const [userRiskForm, setUserRiskForm] = useState({
    enabled: false,
    targetWinRate: 30,
    microPipSniping: true,
    applyToRealOnly: true,
  });
  const [setBalanceUser, setSetBalanceUser] = useState<UserAccount | null>(null);
  const [setDemoInput, setSetDemoInput] = useState('');
  const [setRealInput, setSetRealInput] = useState('');
  const [resetPwUser, setResetPwUser] = useState<UserAccount | null>(null);
  const [resetPwInput, setResetPwInput] = useState('');
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [ticketReply, setTicketReply] = useState<Record<string, string>>({});
  const [selectedUserForTrades, setSelectedUserForTrades] = useState<UserAccount | null>(null);
  const [userTradesData, setUserTradesData] = useState<{ positions: Position[]; closedTrades: any[] }>({ positions: [], closedTrades: [] });
  const [selectedUserForTransactions, setSelectedUserForTransactions] = useState<UserAccount | null>(null);
  const [userTxData, setUserTxData] = useState<Transaction[]>([]);

  // Create trader form
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserPw, setNewUserPw] = useState('');

  // Create coupon form
  const [newCode, setNewCode] = useState('');
  const [newBonusPct, setNewBonusPct] = useState('20');
  const [newMinDep, setNewMinDep] = useState('100');

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('enomo_manager_theme', next);
  };

  const formatMoney = (usd: number) => {
    const safe = Number(usd) || 0;
    const inr = safe * INR_PER_USD;
    if (displayCurrency === 'INR') {
      return {
        primary: `₹${inr.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
        secondary: `$${safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`,
      };
    }
    return {
      primary: `$${safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      secondary: `₹${inr.toLocaleString('en-IN', { maximumFractionDigits: 0 })} INR`,
    };
  };

  const notify = (text: string, type: 'ok' | 'err' = 'ok') => {
    setMsg({ text, type });
    setTimeout(() => setMsg(null), 4000);
  };

  const fetchManagerData = async () => {
    setIsLoading(true);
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
    if (results[0].status === 'rejected' || results[1].status === 'rejected') {
      const errMsg = String(
        (results[0].status === 'rejected' && results[0].reason?.message) ||
          (results[1].status === 'rejected' && results[1].reason?.message) ||
          ''
      );
      if (errMsg.includes('Unauthorized') || errMsg.includes('required')) {
        onLogout();
        return;
      }
    }
    if (results[0].status === 'fulfilled') setOverview(results[0].value.overview);
    if (results[1].status === 'fulfilled') setUsers(results[1].value.users || []);
    if (results[2].status === 'fulfilled') setTransactions(results[2].value.transactions || []);
    if (results[3].status === 'fulfilled') {
      setPositions(results[3].value.positions || []);
      setClosedTrades(results[3].value.closedTrades || []);
    }
    if (results[4].status === 'fulfilled') setRiskConfig(results[4].value.riskConfig);
    if (results[5].status === 'fulfilled') setPaymentSettings(results[5].value.paymentSettings);
    if (results[6].status === 'fulfilled') setCoupons(results[6].value.coupons || []);
    if (results[7].status === 'fulfilled') setAuditLogs(results[7].value.logs || []);
    if (results[8].status === 'fulfilled') setTickets(results[8].value.tickets || []);
    setIsLoading(false);
  };

  const openKycPreview = async (u: UserAccount) => {
    setKycPreviewUser(u);
    if (u.hasKycDoc && !u.kycDocImage) {
      try {
        const res = await apiFetch<{ kycDocImage: string | null }>(`/api/desk/users/${u.id}/kyc-doc`);
        if (res.kycDocImage) {
          setKycPreviewUser((prev) => (prev && prev.id === u.id ? { ...prev, kycDocImage: res.kycDocImage! } : prev));
        }
      } catch {}
    }
  };

  const openTxProof = async (t: Transaction) => {
    setTxProofPreview(t);
    if (t.hasProof && !t.paymentScreenshot) {
      try {
        const res = await apiFetch<{ paymentScreenshot: string | null }>(`/api/desk/transactions/${t.id}/proof`);
        if (res.paymentScreenshot) {
          setTxProofPreview((prev) => (prev && prev.id === t.id ? { ...prev, paymentScreenshot: res.paymentScreenshot! } : prev));
        }
      } catch {}
    }
  };

  useEffect(() => {
    fetchManagerData();
    const id = setInterval(() => {
      if (!document.hidden) fetchManagerData();
    }, 25000);
    const onVis = () => {
      if (!document.hidden) fetchManagerData();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const tradersOnly = users.filter((u) => !u.role || u.role === 'TRADER');
  const pendingCount = transactions.filter((t) => t.status === 'PENDING').length;
  const pendingVolumeUSD = transactions
    .filter((t) => t.status === 'PENDING')
    .reduce((s, t) => s + t.amountUSD, 0);

  const cardBg = isLight ? 'bg-white border-slate-200 text-slate-800' : 'bg-[#181c2b] border-[#252c40] text-gray-200';
  const subText = isLight ? 'text-slate-500' : 'text-gray-400';
  const inputCls = isLight
    ? 'bg-slate-50 border border-slate-300 text-slate-900 rounded-xl px-3 py-2 text-xs outline-none focus:border-sky-500'
    : 'bg-[#0f121d] border border-[#252c40] text-white rounded-xl px-3 py-2 text-xs outline-none focus:border-sky-500';

  const handleReviewTx = async (txId: string, decision: 'APPROVED' | 'REJECTED') => {
    const reason = decision === 'REJECTED' ? window.prompt('Rejection reason (optional):') || 'Rejected by Manager' : undefined;
    try {
      await apiFetch(`/api/desk/transactions/${txId}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision, reason }),
      });
      notify(`Transaction ${decision.toLowerCase()}.`);
      fetchManagerData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleSavePaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentSettings) return;
    try {
      await apiFetch('/api/desk/payment-settings', {
        method: 'PUT',
        body: JSON.stringify(paymentSettings),
      });
      notify('Receiving Bank, UPI & Crypto settings updated.');
      fetchManagerData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreateTrader = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/desk/users', {
        method: 'POST',
        body: JSON.stringify({
          email: newUserEmail,
          name: newUserName,
          password: newUserPw,
          role: 'TRADER',
        }),
      });
      notify(`Created trader account for ${newUserEmail}`);
      setNewUserEmail('');
      setNewUserName('');
      setNewUserPw('');
      setShowCreateUser(false);
      fetchManagerData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleSaveSetBalances = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setBalanceUser) return;
    try {
      await apiFetch(`/api/desk/users/${setBalanceUser.id}/set-balances`, {
        method: 'POST',
        body: JSON.stringify({
          demoBalance: Number(setDemoInput),
          realBalance: Number(setRealInput),
        }),
      });
      notify(`Updated balances for ${setBalanceUser.name}`);
      setSetBalanceUser(null);
      fetchManagerData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleSaveResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPwUser || !resetPwInput.trim()) return;
    try {
      await apiFetch(`/api/desk/users/${resetPwUser.id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ newPassword: resetPwInput.trim() }),
      });
      notify(`Password reset for ${resetPwUser.email}`);
      setResetPwUser(null);
      setResetPwInput('');
      fetchManagerData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleReviewKyc = async (userId: string, decision: 'VERIFIED' | 'REJECTED') => {
    try {
      await apiFetch(`/api/desk/users/${userId}/kyc`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      notify(`KYC marked ${decision}`);
      setKycPreviewUser(null);
      fetchManagerData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleSaveRisk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!riskConfig) return;
    try {
      await apiFetch('/api/desk/risk', {
        method: 'PUT',
        body: JSON.stringify(riskConfig),
      });
      notify('Global Risk Engine updated.');
      fetchManagerData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleSaveUserRisk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!riskModalUser) return;
    try {
      await apiFetch(`/api/desk/users/${riskModalUser.id}/risk`, {
        method: 'PUT',
        body: JSON.stringify(userRiskForm),
      });
      notify(`Updated custom risk for ${riskModalUser.name}`);
      setRiskModalUser(null);
      fetchManagerData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/desk/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code: newCode,
          bonusPercent: Number(newBonusPct),
          minDepositUSD: Number(newMinDep),
        }),
      });
      notify(`Created promo code ${newCode.toUpperCase()}`);
      setNewCode('');
      fetchManagerData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  return (
    <div
      className={`fixed inset-0 z-40 flex flex-col overflow-hidden font-sans select-none transition-colors duration-200 ${
        isLight ? 'bg-slate-50 text-slate-800' : 'bg-[#0f121d] text-gray-100'
      }`}
    >
      {/* Top Header */}
      <header
        className={`border-b transition-colors px-3 sm:px-6 py-2.5 sm:py-0 min-h-[56px] sm:h-16 flex flex-col sm:flex-row justify-between sm:items-center gap-2 z-30 shrink-0 ${
          isLight ? 'bg-white border-slate-200 shadow-sm' : 'bg-[#151926] border-[#252c40]'
        }`}
      >
        <div className="flex items-center justify-between w-full sm:w-auto gap-3">
          <div className="flex items-center gap-2.5">
            <EnomoLogo variant="manager" size={34} subtitle="Cashier settlements, KYC verification & live trading desk" />
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-sky-500/15 text-sky-400 border border-sky-500/30">
              OPERATIONS
            </span>
          </div>

          <div className="flex items-center space-x-1 sm:hidden">
            <div
              className={`flex items-center p-0.5 rounded-lg border text-[10px] font-black ${
                isLight ? 'bg-slate-100 border-slate-300' : 'bg-[#121622] border-[#283248]'
              }`}
            >
              <button
                onClick={() => setDisplayCurrency('INR')}
                className={`px-1.5 py-0.5 rounded transition ${
                  displayCurrency === 'INR' ? 'bg-sky-500 text-black font-black shadow-sm' : 'text-gray-400'
                }`}
              >
                ₹ INR
              </button>
              <button
                onClick={() => setDisplayCurrency('USD')}
                className={`px-1.5 py-0.5 rounded transition ${
                  displayCurrency === 'USD' ? 'bg-sky-500 text-black font-black shadow-sm' : 'text-gray-400'
                }`}
              >
                $ USD
              </button>
            </div>
            <button onClick={toggleTheme} className="p-1.5 rounded-lg text-gray-400">
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-sky-500" />}
            </button>
            <button onClick={fetchManagerData} className="p-1.5 rounded-lg text-gray-400">
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-sky-400' : ''}`} />
            </button>
            <button onClick={onLogout} className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end space-x-2 sm:space-x-3 w-full sm:w-auto pt-1 sm:pt-0 border-t sm:border-t-0 border-[#252c40]/30">
          <div
            className={`hidden sm:flex items-center p-1 rounded-xl border text-xs font-black ${
              isLight ? 'bg-slate-100 border-slate-300' : 'bg-[#121622] border-[#283248]'
            }`}
          >
            <span className="text-[10px] text-gray-400 px-2 uppercase font-bold">Currency:</span>
            <button
              onClick={() => setDisplayCurrency('INR')}
              className={`px-2.5 py-1 rounded-lg transition font-mono ${
                displayCurrency === 'INR' ? 'bg-sky-500 text-black shadow-sm font-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              ₹ INR (Primary)
            </button>
            <button
              onClick={() => setDisplayCurrency('USD')}
              className={`px-2.5 py-1 rounded-lg transition font-mono ${
                displayCurrency === 'USD' ? 'bg-sky-500 text-black shadow-sm font-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              $ USD
            </button>
          </div>

          <div
            className={`hidden md:flex items-center space-x-2 border px-3 py-1.5 rounded-xl text-xs font-semibold ${
              isLight ? 'bg-slate-100 border-slate-200 text-slate-700' : 'bg-[#1b2132] border-[#29324a] text-gray-300'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{currentUser.name}</span>
            <span className="text-[10px] font-bold text-sky-400">({currentUser.role})</span>
          </div>

          <button
            onClick={() => window.open('/', '_blank')}
            className="flex-1 sm:flex-none flex items-center justify-center space-x-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 border border-emerald-500/30 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition shadow-sm"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Live Floor</span>
          </button>

          <button
            onClick={toggleTheme}
            className={`hidden sm:block p-2 rounded-xl border transition ${
              isLight ? 'hover:bg-slate-100 border-slate-200 text-slate-600' : 'hover:bg-[#20273c] border-[#29324a] text-gray-300'
            }`}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-sky-500" />}
          </button>

          <button
            onClick={fetchManagerData}
            className={`hidden sm:block p-2 rounded-xl border transition ${
              isLight ? 'hover:bg-slate-100 border-slate-200 text-slate-600' : 'hover:bg-[#20273c] border-[#29324a] text-gray-300'
            }`}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-sky-400' : ''}`} />
          </button>

          <button
            onClick={onLogout}
            className="hidden sm:flex items-center space-x-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded-xl text-xs font-bold transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* Scrollable Container */}
      <div className="flex-1 overflow-y-auto min-h-0 flex flex-col">
        {/* 6 Manager KPI Cards */}
        <div
          className={`border-b p-3 sm:px-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3 shrink-0 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#131622] border-[#222838]'
          }`}
        >
          <div
            className={`p-3 sm:p-3.5 rounded-xl sm:rounded-2xl border ${
              overview?.pendingDeposits > 0
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                : cardBg
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[10px] sm:text-xs">Pending Deposits</span>
              <ArrowDownCircle className="w-4 h-4 shrink-0" />
            </div>
            <div className="text-lg sm:text-2xl font-black mt-1 font-mono">{overview?.pendingDeposits || 0}</div>
            <div className="text-[9px] sm:text-[10px] opacity-80 mt-0.5 truncate">Need verification</div>
          </div>

          <div
            className={`p-3 sm:p-3.5 rounded-xl sm:rounded-2xl border ${
              overview?.pendingWithdrawals > 0
                ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                : cardBg
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-[10px] sm:text-xs">Pending Payouts</span>
              <ArrowUpCircle className="w-4 h-4 shrink-0" />
            </div>
            <div className="text-lg sm:text-2xl font-black mt-1 font-mono">{overview?.pendingWithdrawals || 0}</div>
            <div className="text-[9px] sm:text-[10px] opacity-80 mt-0.5 truncate">Awaiting clearance</div>
          </div>

          <div className={`p-3 sm:p-3.5 rounded-xl sm:rounded-2xl border ${cardBg}`}>
            <div className={`flex items-center justify-between text-xs font-bold ${subText}`}>
              <span className="text-[10px] sm:text-xs">Approved Deposits</span>
              <ArrowDownLeft className="w-4 h-4 text-emerald-400 shrink-0" />
            </div>
            <div className="text-base sm:text-2xl font-black mt-1 font-mono text-emerald-400 truncate">
              {formatMoney(overview?.approvedDepositsUSD || 0).primary}
            </div>
            <div className={`text-[9px] sm:text-[10px] mt-0.5 truncate ${subText}`}>
              {formatMoney(overview?.approvedDepositsUSD || 0).secondary}
            </div>
          </div>

          <div className={`p-3 sm:p-3.5 rounded-xl sm:rounded-2xl border ${cardBg}`}>
            <div className={`flex items-center justify-between text-xs font-bold ${subText}`}>
              <span className="text-[10px] sm:text-xs">Pending Volume</span>
              <Wallet className="w-4 h-4 text-amber-400 shrink-0" />
            </div>
            <div className="text-base sm:text-2xl font-black mt-1 font-mono text-amber-400 truncate">
              {formatMoney(pendingVolumeUSD).primary}
            </div>
            <div className={`text-[9px] sm:text-[10px] mt-0.5 truncate ${subText}`}>
              {formatMoney(pendingVolumeUSD).secondary}
            </div>
          </div>

          <div className={`p-3 sm:p-3.5 rounded-xl sm:rounded-2xl border ${cardBg}`}>
            <div className={`flex items-center justify-between text-xs font-bold ${subText}`}>
              <span className="text-[10px] sm:text-xs">Active Traders</span>
              <Users className="w-4 h-4 text-sky-400 shrink-0" />
            </div>
            <div className="text-lg sm:text-2xl font-black mt-1 font-mono text-sky-400">{overview?.totalTraders || 0}</div>
            <div className={`text-[9px] sm:text-[10px] mt-0.5 truncate ${subText}`}>Platform accounts</div>
          </div>

          <div className={`p-3 sm:p-3.5 rounded-xl sm:rounded-2xl border ${cardBg}`}>
            <div className={`flex items-center justify-between text-xs font-bold ${subText}`}>
              <span className="text-[10px] sm:text-xs">KYC Verified</span>
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            </div>
            <div className="text-lg sm:text-2xl font-black mt-1 font-mono text-emerald-400">{overview?.verifiedTraders || 0}</div>
            <div className={`text-[9px] sm:text-[10px] mt-0.5 truncate ${subText}`}>Identity approved</div>
          </div>
        </div>

        {/* Tabs Navigation */}
        <div
          className={`border-b px-3 sm:px-6 flex space-x-1.5 sm:space-x-4 overflow-x-auto flex-nowrap shrink-0 ${
            isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#131724] border-[#222838]'
          }`}
        >
          {[
            { id: 'CASHIER', shortLabel: `Cashier (${pendingCount})`, label: 'Cashier Queue', icon: CreditCard, badge: pendingCount },
            { id: 'TRADERS', shortLabel: `Traders (${tradersOnly.length})`, label: 'Traders & KYC', icon: Users, badge: tradersOnly.length },
            { id: 'TRADES', shortLabel: 'Trades', label: 'Live Trades Desk', icon: Activity, badge: positions.length },
            { id: 'RISK', shortLabel: 'Risk', label: 'Risk & P&L Engine', icon: ShieldCheck, badge: riskConfig?.bBookControlEnabled ? `${riskConfig.targetWinRate}%` : 'OFF' },
            { id: 'COUPONS', shortLabel: `Promos (${coupons.length})`, label: 'Special Promo Codes', icon: Tag, badge: coupons.length },
            { id: 'SUPPORT', shortLabel: 'Support', label: 'Support Tickets', icon: MessageSquare, badge: tickets.filter((t) => t.status === 'OPEN').length },
            { id: 'AUDIT', shortLabel: 'Audit', label: 'Audit Log', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as ManagerTab)}
                className={`py-2.5 sm:py-3 px-2 sm:px-3 text-[11px] sm:text-xs font-black uppercase tracking-wider flex items-center space-x-1.5 border-b-2 whitespace-nowrap flex-shrink-0 transition ${
                  isActive
                    ? 'border-sky-500 text-sky-400'
                    : isLight
                    ? 'border-transparent text-slate-500 hover:text-slate-800'
                    : 'border-transparent text-gray-400 hover:text-gray-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
                {tab.badge !== undefined && tab.badge !== '' && tab.badge !== 0 && (
                  <span className="hidden sm:inline-block bg-sky-500/20 text-sky-400 text-[10px] font-black px-1.5 py-0.2 rounded-full">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {msg && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] px-4">
            <div
              className={`px-4 py-2.5 rounded-full text-xs font-bold border shadow-2xl backdrop-blur-md ${
                msg.type === 'ok'
                  ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                  : 'bg-rose-500/20 border-rose-500/40 text-rose-300'
              }`}
            >
              {msg.text}
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 pb-24 space-y-6">
          {/* CASHIER */}
          {activeTab === 'CASHIER' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black">Deposit &amp; Withdrawal Queue</h3>
                  <select value={txStatusFilter} onChange={(e) => setTxStatusFilter(e.target.value as any)} className={inputCls}>
                    <option value="PENDING">Pending Only</option>
                    <option value="ALL">All Transactions</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                </div>

                <div className="space-y-3">
                  {transactions
                    .filter((t) => (txStatusFilter === 'ALL' ? true : t.status === txStatusFilter))
                    .map((t) => (
                      <div key={t.id} className={`border rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 ${cardBg}`}>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`text-xs font-black px-2 py-0.5 rounded ${t.type === 'DEPOSIT' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                              {t.type}
                            </span>
                            <span className="font-bold text-sm font-mono">{formatMoney(t.amountUSD).primary}</span>
                            <span className={`text-[11px] ${subText}`}>({t.method})</span>
                          </div>
                          <div className={`text-xs mt-1 ${subText}`}>
                            {t.userEmail} • UTR: <span className="font-mono">{t.utrRef || 'N/A'}</span>
                          </div>
                          {t.notes && (
                            <div className="text-[11px] text-amber-400 mt-0.5">
                              {t.notes}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {(t.hasProof || t.paymentScreenshot) && (
                            <button onClick={() => openTxProof(t)} className="px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-400 text-xs font-bold">
                              View Proof
                            </button>
                          )}
                          {t.status === 'PENDING' ? (
                            <>
                              <button onClick={() => handleReviewTx(t.id, 'APPROVED')} className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 text-black text-xs font-black">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                              </button>
                              <button onClick={() => handleReviewTx(t.id, 'REJECTED')} className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-400 text-xs font-bold">
                                <XCircle className="w-3.5 h-3.5" /> Reject
                              </button>
                            </>
                          ) : (
                            <span className="text-xs font-bold opacity-70">{t.status}</span>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {paymentSettings && (
                <form onSubmit={handleSavePaymentSettings} className={`border rounded-2xl p-5 space-y-3 h-fit ${cardBg}`}>
                  <h3 className="text-sm font-black text-sky-400">Active Receiving Bank, UPI &amp; Crypto Details</h3>
                  <div className="space-y-2 text-xs">
                    <label className={`block text-[11px] ${subText}`}>UPI ID</label>
                    <input value={paymentSettings.upiId} onChange={(e) => setPaymentSettings({ ...paymentSettings, upiId: e.target.value })} className={`${inputCls} w-full`} />
                    <label className={`block text-[11px] ${subText}`}>UPI Display Name</label>
                    <input value={paymentSettings.upiName} onChange={(e) => setPaymentSettings({ ...paymentSettings, upiName: e.target.value })} className={`${inputCls} w-full`} />
                    <label className={`block text-[11px] ${subText}`}>Bank Name</label>
                    <input value={paymentSettings.bankName} onChange={(e) => setPaymentSettings({ ...paymentSettings, bankName: e.target.value })} className={`${inputCls} w-full`} />
                    <label className={`block text-[11px] ${subText}`}>Account Holder</label>
                    <input value={paymentSettings.accountHolderName} onChange={(e) => setPaymentSettings({ ...paymentSettings, accountHolderName: e.target.value })} className={`${inputCls} w-full`} />
                    <label className={`block text-[11px] ${subText}`}>Account Number</label>
                    <input value={paymentSettings.accountNumber} onChange={(e) => setPaymentSettings({ ...paymentSettings, accountNumber: e.target.value })} className={`${inputCls} w-full`} />
                    <label className={`block text-[11px] ${subText}`}>IFSC / SWIFT Code</label>
                    <input value={paymentSettings.ifscOrSwift} onChange={(e) => setPaymentSettings({ ...paymentSettings, ifscOrSwift: e.target.value })} className={`${inputCls} w-full`} />
                    <label className={`block text-[11px] ${subText}`}>Account Type</label>
                    <input value={paymentSettings.accountType} onChange={(e) => setPaymentSettings({ ...paymentSettings, accountType: e.target.value })} className={`${inputCls} w-full`} />
                    <label className={`block text-[11px] ${subText}`}>Transfer Instructions</label>
                    <input value={paymentSettings.instructions} onChange={(e) => setPaymentSettings({ ...paymentSettings, instructions: e.target.value })} className={`${inputCls} w-full`} />
                  </div>
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-black text-xs font-black">
                    Update Payment Details
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TRADERS */}
          {activeTab === 'TRADERS' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search traders by name, email or ID..."
                  className={`${inputCls} w-full sm:w-80`}
                />
                <button
                  onClick={() => setShowCreateUser(!showCreateUser)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-black text-xs font-black transition"
                >
                  <Plus className="w-4 h-4" /> Create Trader
                </button>
              </div>

              {showCreateUser && (
                <form onSubmit={handleCreateTrader} className={`border rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 ${cardBg}`}>
                  <input required placeholder="Full Name" value={newUserName} onChange={(e) => setNewUserName(e.target.value)} className={inputCls} />
                  <input required type="email" placeholder="Email Address" value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} className={inputCls} />
                  <input required placeholder="Password" value={newUserPw} onChange={(e) => setNewUserPw(e.target.value)} className={inputCls} />
                  <button type="submit" className="px-4 py-2 rounded-xl bg-sky-500 text-black text-xs font-black">
                    Create Trader
                  </button>
                </form>
              )}

              {/* Mobile Stacked Cards (lg:hidden) */}
              <div className="lg:hidden space-y-3">
                {tradersOnly
                  .filter(
                    (u) =>
                      !search ||
                      u.email.toLowerCase().includes(search.toLowerCase()) ||
                      u.name.toLowerCase().includes(search.toLowerCase()) ||
                      u.id.toLowerCase().includes(search.toLowerCase())
                  )
                  .map((u) => (
                    <div key={u.id} className={`border rounded-2xl p-4 space-y-3 ${cardBg}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm">{u.name}</div>
                          <div className={`text-[11px] ${subText}`}>{u.email}</div>
                        </div>
                        <button
                          onClick={() => openKycPreview(u)}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            u.kycStatus === 'VERIFIED' ? 'bg-emerald-500/20 text-emerald-400' : u.kycStatus === 'PENDING' ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-500/20 text-slate-400'
                          }`}
                        >
                          {u.kycStatus}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                        <div className="p-2 rounded-xl bg-black/20">
                          <div className="text-[10px] text-sky-400">Demo</div>
                          <div className="font-bold">{formatMoney(u.demoBalance).primary}</div>
                        </div>
                        <div className="p-2 rounded-xl bg-black/20">
                          <div className="text-[10px] text-emerald-400">Real</div>
                          <div className="font-bold">{formatMoney(u.realBalance).primary}</div>
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button onClick={() => { setSetBalanceUser(u); setSetDemoInput(String(u.demoBalance)); setSetRealInput(String(u.realBalance)); }} className="py-1.5 rounded-lg bg-sky-500/15 text-sky-400 text-[10px] font-bold">Set $</button>
                        <button onClick={async () => { const res = await apiFetch(`/api/desk/users/${u.id}/trades`); setUserTradesData(res); setSelectedUserForTrades(u); }} className="py-1.5 rounded-lg bg-cyan-500/15 text-cyan-400 text-[10px] font-bold">Trades</button>
                        <button onClick={async () => { const res = await apiFetch(`/api/desk/users/${u.id}/transactions`); setUserTxData(res.transactions || []); setSelectedUserForTransactions(u); }} className="py-1.5 rounded-lg bg-teal-500/15 text-teal-400 text-[10px] font-bold">Txns</button>
                        <button onClick={async () => { await apiFetch(`/api/desk/users/${u.id}/reset-demo`, { method: 'POST' }); notify(`Reset demo for ${u.name}`); fetchManagerData(); }} className="py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">Reset Demo</button>
                        <button onClick={() => { setRiskModalUser(u); setUserRiskForm({ enabled: u.customRiskSettings?.enabled ?? false, targetWinRate: u.customRiskSettings?.targetWinRate ?? 30, microPipSniping: u.customRiskSettings?.microPipSniping ?? true, applyToRealOnly: u.customRiskSettings?.applyToRealOnly ?? true }); }} className="py-1.5 rounded-lg bg-amber-500/15 text-amber-400 text-[10px] font-bold">Risk</button>
                        <button onClick={() => { setResetPwUser(u); setResetPwInput(''); }} className="py-1.5 rounded-lg bg-purple-500/15 text-purple-400 text-[10px] font-bold">Reset</button>
                      </div>
                    </div>
                  ))}
              </div>

              {/* Desktop Bordered Table (hidden lg:block) */}
              <div className={`hidden lg:block border rounded-2xl overflow-hidden ${cardBg}`}>
                <div className="overflow-x-auto">
                  <table className={`w-full text-left text-xs border-collapse [&_th]:border [&_td]:border ${isLight ? '[&_th]:border-slate-200 [&_td]:border-slate-200' : '[&_th]:border-[#252c40] [&_td]:border-[#252c40]'}`}>
                    <thead className={`text-[11px] uppercase ${isLight ? 'bg-slate-100 text-slate-600' : 'bg-[#121622] text-gray-300'}`}>
                      <tr>
                        <th className="p-3">Trader</th>
                        <th className="p-3">KYC Status</th>
                        <th className="p-3">Demo / Real Balances</th>
                        <th className="p-3">Turnover (1x / 3x)</th>
                        <th className="p-3">Controls</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tradersOnly
                        .filter(
                          (u) =>
                            !search ||
                            u.email.toLowerCase().includes(search.toLowerCase()) ||
                            u.name.toLowerCase().includes(search.toLowerCase()) ||
                            u.id.toLowerCase().includes(search.toLowerCase())
                        )
                        .map((u) => (
                          <tr key={u.id} className={isLight ? 'even:bg-slate-50/70 hover:bg-sky-50/60' : 'even:bg-white/[0.02] hover:bg-sky-500/[0.05]'}>
                            <td className="p-3">
                              <div className="font-bold">{u.name}</div>
                              <div className={`text-[11px] ${subText}`}>{u.email}</div>
                            </td>
                            <td className="p-3">
                              <button
                                onClick={() => openKycPreview(u)}
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  u.kycStatus === 'VERIFIED'
                                    ? 'bg-emerald-500/20 text-emerald-400'
                                    : u.kycStatus === 'PENDING'
                                    ? 'bg-amber-500/20 text-amber-400'
                                    : 'bg-slate-500/20 text-slate-400'
                                }`}
                              >
                                {u.kycStatus}
                              </button>
                            </td>
                            <td className="p-3 font-mono">
                              <div className="text-sky-400">Demo: {formatMoney(u.demoBalance).primary}</div>
                              <div className="text-emerald-400 font-bold">Real: {formatMoney(u.realBalance).primary}</div>
                            </td>
                            <td className="p-3 font-mono text-[11px]">
                              <div>1x: ${(u.completedDepositTurnover || 0).toFixed(0)} / ${(u.requiredDepositTurnover || 0).toFixed(0)}</div>
                              <div className="text-amber-400">3x: ${(u.completedBonusTurnover || 0).toFixed(0)} / ${(u.requiredBonusTurnover || 0).toFixed(0)}</div>
                            </td>
                            <td className="p-3 space-y-1">
                              <button
                                onClick={async () => {
                                  await apiFetch(`/api/desk/users/${u.id}/freeze`, {
                                    method: 'POST',
                                    body: JSON.stringify({ isFrozen: !u.isFrozen }),
                                  });
                                  fetchManagerData();
                                }}
                                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                                  u.isFrozen ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/15 text-emerald-400'
                                }`}
                              >
                                {u.isFrozen ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                                {u.isFrozen ? 'Frozen' : 'Active'}
                              </button>
                              <button
                                onClick={async () => {
                                  await apiFetch(`/api/desk/users/${u.id}/crypto`, {
                                    method: 'POST',
                                    body: JSON.stringify({ cryptoEnabled: !u.cryptoEnabled }),
                                  });
                                  fetchManagerData();
                                }}
                                className={`block px-2 py-0.5 rounded text-[10px] font-bold ${
                                  u.cryptoEnabled ? 'bg-sky-500/20 text-sky-400' : 'bg-slate-600/20 text-slate-400'
                                }`}
                              >
                                Crypto &gt;₹1L: {u.cryptoEnabled ? 'ON' : 'OFF'}
                              </button>
                            </td>
                            <td className="p-3 text-right">
                              <div className="flex flex-wrap justify-end gap-1">
                                <button
                                  onClick={async () => {
                                    const res = await apiFetch(`/api/desk/users/${u.id}/trades`);
                                    setUserTradesData(res);
                                    setSelectedUserForTrades(u);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-cyan-500/15 text-cyan-400 text-[10px] font-bold"
                                >
                                  Trades
                                </button>
                                <button
                                  onClick={async () => {
                                    const res = await apiFetch(`/api/desk/users/${u.id}/transactions`);
                                    setUserTxData(res.transactions || []);
                                    setSelectedUserForTransactions(u);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-teal-500/15 text-teal-400 text-[10px] font-bold"
                                >
                                  Txns
                                </button>
                                <button
                                  onClick={() => {
                                    setSetBalanceUser(u);
                                    setSetDemoInput(String(u.demoBalance));
                                    setSetRealInput(String(u.realBalance));
                                  }}
                                  className="px-2 py-1 rounded-lg bg-sky-500/15 text-sky-400 text-[10px] font-bold"
                                >
                                  Set $
                                </button>
                                <button
                                  onClick={async () => {
                                    await apiFetch(`/api/desk/users/${u.id}/reset-demo`, { method: 'POST' });
                                    notify(`Reset demo balance for ${u.name}`);
                                    fetchManagerData();
                                  }}
                                  className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 text-[10px] font-bold"
                                >
                                  Reset Demo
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
                                  className="px-2 py-1 rounded-lg bg-amber-500/15 text-amber-400 text-[10px] font-bold"
                                >
                                  Risk
                                </button>
                                <button
                                  onClick={() => {
                                    setResetPwUser(u);
                                    setResetPwInput('');
                                  }}
                                  className="px-2 py-1 rounded-lg bg-purple-500/15 text-purple-400 text-[10px] font-bold"
                                >
                                  <KeyRound className="w-3 h-3 inline mr-0.5" />
                                  Reset
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TRADES */}
          {activeTab === 'TRADES' && (
            <div className="space-y-4">
              <div className={`border rounded-2xl p-4 ${cardBg}`}>
                <h3 className="text-sm font-black mb-3">Live Open Positions ({positions.length})</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className={`text-[11px] uppercase border-b ${isLight ? 'border-slate-200 text-slate-500' : 'border-[#252c40] text-gray-400'}`}>
                      <tr>
                        <th className="p-2">Trader</th>
                        <th className="p-2">Symbol</th>
                        <th className="p-2">Side / Lots</th>
                        <th className="p-2">Entry</th>
                        <th className="p-2">Floating P&amp;L</th>
                        <th className="p-2 text-right">Force Close</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#252c40]/50">
                      {positions.map((p) => (
                        <tr key={p.id}>
                          <td className="p-2">{p.userId}</td>
                          <td className="p-2 font-bold">{p.symbol}</td>
                          <td className="p-2 font-mono">{p.side} {p.lots}</td>
                          <td className="p-2 font-mono">{p.entryPrice}</td>
                          <td className={`p-2 font-mono font-bold ${p.floatingPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {p.floatingPnl >= 0 ? '+' : ''}${p.floatingPnl.toFixed(2)}
                          </td>
                          <td className="p-2 text-right">
                            <button
                              onClick={async () => {
                                await apiFetch(`/api/desk/positions/${p.id}/force-close`, { method: 'POST', body: JSON.stringify({}) });
                                notify(`Force closed position ${p.id}`);
                                fetchManagerData();
                              }}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-400 text-[10px] font-bold"
                            >
                              Force Close
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className={`border rounded-2xl p-4 ${cardBg}`}>
                <h3 className="text-sm font-black mb-3">Closed Trades ({closedTrades.length})</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className={`text-[11px] uppercase border-b ${isLight ? 'border-slate-200 text-slate-500' : 'border-[#252c40] text-gray-400'}`}>
                      <tr>
                        <th className="p-2">Symbol</th>
                        <th className="p-2">Side / Lots</th>
                        <th className="p-2">Entry → Exit</th>
                        <th className="p-2 text-right">Net P&amp;L</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#252c40]/50">
                      {closedTrades.slice(0, 25).map((ct) => (
                        <tr key={ct.id}>
                          <td className="p-2 font-bold">{ct.symbol}</td>
                          <td className="p-2 font-mono">{ct.side} {ct.lots}</td>
                          <td className="p-2 font-mono">{ct.entryPrice} → {ct.exitPrice}</td>
                          <td className={`p-2 font-mono font-bold text-right ${ct.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {ct.netPnl >= 0 ? '+' : ''}${ct.netPnl.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* RISK */}
          {activeTab === 'RISK' && riskConfig && (
            <form onSubmit={handleSaveRisk} className={`border rounded-2xl p-6 max-w-2xl space-y-4 ${cardBg}`}>
              <h3 className="text-base font-black flex items-center gap-2 text-sky-400">
                <ShieldCheck className="w-5 h-5" />
                Risk &amp; Win-Rate Engine
              </h3>
              <label className="flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={riskConfig.bBookControlEnabled}
                  onChange={(e) => setRiskConfig({ ...riskConfig, bBookControlEnabled: e.target.checked })}
                />
                Enable Automated Dealing Risk Engine
              </label>
              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>Target Trader Win Rate</span>
                  <span className="text-sky-400 font-mono">{riskConfig.targetWinRate}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={90}
                  value={riskConfig.targetWinRate}
                  onChange={(e) => setRiskConfig({ ...riskConfig, targetWinRate: Number(e.target.value) })}
                  className="w-full accent-sky-500"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={riskConfig.microPipSniping}
                  onChange={(e) => setRiskConfig({ ...riskConfig, microPipSniping: e.target.checked })}
                />
                Enable Micro-Pip Execution Control
              </label>
              <label className="flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={riskConfig.applyToRealOnly}
                  onChange={(e) => setRiskConfig({ ...riskConfig, applyToRealOnly: e.target.checked })}
                />
                Apply to REAL Accounts Only
              </label>
              <button type="submit" className="px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-black text-xs font-black">
                Save Risk Settings
              </button>
            </form>
          )}

          {/* COUPONS */}
          {activeTab === 'COUPONS' && (
            <div className="space-y-4">
              <form onSubmit={handleCreateCoupon} className={`border rounded-2xl p-4 flex flex-wrap gap-3 items-end ${cardBg}`}>
                <div>
                  <label className={`block text-[11px] mb-1 ${subText}`}>Promo Code</label>
                  <input required value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="FX50" className={inputCls} />
                </div>
                <div>
                  <label className={`block text-[11px] mb-1 ${subText}`}>Bonus %</label>
                  <input required type="number" value={newBonusPct} onChange={(e) => setNewBonusPct(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={`block text-[11px] mb-1 ${subText}`}>Min Deposit ($)</label>
                  <input required type="number" value={newMinDep} onChange={(e) => setNewMinDep(e.target.value)} className={inputCls} />
                </div>
                <button type="submit" className="px-4 py-2 rounded-xl bg-sky-500 text-black text-xs font-black">
                  Create Promo
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {coupons.map((c) => (
                  <div key={c.id} className={`border rounded-2xl p-4 flex items-center justify-between ${cardBg}`}>
                    <div>
                      <div className="font-black text-sm text-sky-400">{c.code}</div>
                      <div className={`text-xs ${subText}`}>{c.bonusPct}% Bonus • Min ${c.minDepositUSD}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={async () => {
                          await apiFetch(`/api/desk/coupons/${c.id}/toggle`, { method: 'POST' });
                          fetchManagerData();
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${c.active ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-500/20 text-slate-400'}`}
                      >
                        {c.active ? 'Active' : 'Disabled'}
                      </button>
                      <button
                        onClick={async () => {
                          await apiFetch(`/api/desk/coupons/${c.id}`, { method: 'DELETE' });
                          fetchManagerData();
                        }}
                        className="px-2 py-1 rounded-lg bg-rose-500/15 text-rose-400 text-[10px] font-bold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUPPORT */}
          {activeTab === 'SUPPORT' && (
            <div className="space-y-3">
              {tickets.map((t) => (
                <div key={t.id} className={`border rounded-2xl p-4 space-y-3 ${cardBg}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-sm">{t.subject}</div>
                      <div className={`text-xs ${subText}`}>{t.userEmail} • {t.category} • {new Date(t.createdAt).toLocaleString()}</div>
                    </div>
                    <select
                      value={t.status}
                      onChange={async (e) => {
                        await apiFetch(`/api/desk/support/tickets/${t.id}/status`, {
                          method: 'PATCH',
                          body: JSON.stringify({ status: e.target.value }),
                        });
                        fetchManagerData();
                      }}
                      className={inputCls}
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="RESOLVED">RESOLVED</option>
                      <option value="CLOSED">CLOSED</option>
                    </select>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {t.messages?.map((m) => (
                      <div key={m.id} className={`text-xs p-2 rounded-lg ${isLight ? 'bg-slate-50' : 'bg-[#0f121d]'}`}>
                        <span className="font-bold text-sky-400">{m.senderName} ({m.senderRole}): </span>
                        <span>{m.text}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={ticketReply[t.id] || ''}
                      onChange={(e) => setTicketReply({ ...ticketReply, [t.id]: e.target.value })}
                      placeholder="Reply to trader..."
                      className={`${inputCls} flex-1`}
                    />
                    <button
                      onClick={async () => {
                        const text = (ticketReply[t.id] || '').trim();
                        if (!text) return;
                        await apiFetch(`/api/desk/support/tickets/${t.id}/reply`, {
                          method: 'POST',
                          body: JSON.stringify({ text }),
                        });
                        setTicketReply({ ...ticketReply, [t.id]: '' });
                        notify('Support reply sent.');
                        fetchManagerData();
                      }}
                      className="px-4 py-2 rounded-xl bg-sky-500 text-black text-xs font-black"
                    >
                      Reply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* AUDIT */}
          {activeTab === 'AUDIT' && (
            <div className={`border rounded-2xl p-4 ${cardBg}`}>
              <h3 className="text-sm font-black mb-3">Operations Audit Log ({auditLogs.length})</h3>
              <div className="space-y-2 max-h-[520px] overflow-y-auto">
                {auditLogs.map((l) => (
                  <div key={l.id} className={`p-3 rounded-xl border text-xs ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0f121d] border-[#252c40]'}`}>
                    <div className="flex justify-between font-bold">
                      <span className="text-sky-400">{l.action}</span>
                      <span className={subText}>{new Date(l.timestamp).toLocaleString()}</span>
                    </div>
                    <div className="mt-1">{l.details}</div>
                    <div className={`text-[10px] mt-0.5 ${subText}`}>By {l.actorName} ({l.actorRole})</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* KYC Modal */}
      {kycPreviewUser && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className={`border rounded-2xl p-6 max-w-lg w-full space-y-4 ${cardBg}`}>
            <h3 className="text-base font-black">KYC Verification — {kycPreviewUser.name}</h3>
            <div className="text-xs space-y-1">
              <div>Document Type: <strong>{kycPreviewUser.kycDocType || 'N/A'}</strong></div>
              <div>Document Number: <strong className="font-mono">{kycPreviewUser.kycDocNumber || 'N/A'}</strong></div>
            </div>
            {kycPreviewUser.kycDocImage && (
              <img src={kycPreviewUser.kycDocImage} alt="KYC" className="max-h-64 rounded-xl border border-[#252c40] mx-auto" />
            )}
            <div className="flex justify-end gap-2">
              <button onClick={() => setKycPreviewUser(null)} className="px-4 py-2 rounded-xl bg-slate-600/20 text-xs font-bold">
                Close
              </button>
              <button onClick={() => handleReviewKyc(kycPreviewUser.id, 'REJECTED')} className="px-4 py-2 rounded-xl bg-rose-500/20 text-rose-400 text-xs font-bold">
                Reject
              </button>
              <button onClick={() => handleReviewKyc(kycPreviewUser.id, 'VERIFIED')} className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-black">
                Approve KYC
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Proof Modal */}
      {txProofPreview && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className={`border rounded-2xl p-6 max-w-lg w-full space-y-4 ${cardBg}`}>
            <h3 className="text-base font-black">Payment Proof — {txProofPreview.utrRef || txProofPreview.id}</h3>
            <img src={txProofPreview.paymentScreenshot} alt="Proof" className="max-h-80 rounded-xl border border-[#252c40] mx-auto" />
            <div className="flex justify-end">
              <button onClick={() => setTxProofPreview(null)} className="px-4 py-2 rounded-xl bg-sky-500 text-black text-xs font-black">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Set Balances Modal */}
      {setBalanceUser && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleSaveSetBalances} className={`border rounded-2xl p-6 max-w-sm w-full space-y-4 ${cardBg}`}>
            <h3 className="text-base font-black">Set Balances — {setBalanceUser.name}</h3>
            <div>
              <label className={`block text-[11px] mb-1 ${subText}`}>Demo Balance (USD)</label>
              <input type="number" step="0.01" value={setDemoInput} onChange={(e) => setSetDemoInput(e.target.value)} className={`${inputCls} w-full`} />
            </div>
            <div>
              <label className={`block text-[11px] mb-1 ${subText}`}>Real Balance (USD)</label>
              <input type="number" step="0.01" value={setRealInput} onChange={(e) => setSetRealInput(e.target.value)} className={`${inputCls} w-full`} />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setSetBalanceUser(null)} className="px-4 py-2 rounded-xl bg-slate-600/20 text-xs font-bold">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-sky-500 text-black text-xs font-black">
                Save Balances
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetPwUser && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleSaveResetPassword} className={`border rounded-2xl p-6 max-w-sm w-full space-y-4 ${cardBg}`}>
            <h3 className="text-base font-black">Reset Password — {resetPwUser.email}</h3>
            <input required placeholder="New password" value={resetPwInput} onChange={(e) => setResetPwInput(e.target.value)} className={`${inputCls} w-full`} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setResetPwUser(null)} className="px-4 py-2 rounded-xl bg-slate-600/20 text-xs font-bold">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-sky-500 text-black text-xs font-black">
                Update Password
              </button>
            </div>
          </form>
        </div>
      )}

      {/* User Risk Modal */}
      {riskModalUser && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleSaveUserRisk} className={`border rounded-2xl p-6 max-w-md w-full space-y-4 ${cardBg}`}>
            <h3 className="text-base font-black">User Risk Override — {riskModalUser.name}</h3>
            <label className="flex items-center gap-2 text-xs font-bold">
              <input type="checkbox" checked={userRiskForm.enabled} onChange={(e) => setUserRiskForm({ ...userRiskForm, enabled: e.target.checked })} />
              Enable Custom Risk Override
            </label>
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Custom Target Win Rate</span>
                <span className="text-amber-400 font-mono">{userRiskForm.targetWinRate}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={90}
                value={userRiskForm.targetWinRate}
                onChange={(e) => setUserRiskForm({ ...userRiskForm, targetWinRate: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-bold">
              <input type="checkbox" checked={userRiskForm.microPipSniping} onChange={(e) => setUserRiskForm({ ...userRiskForm, microPipSniping: e.target.checked })} />
              Micro-Pip Sniping
            </label>
            <label className="flex items-center gap-2 text-xs font-bold">
              <input type="checkbox" checked={userRiskForm.applyToRealOnly} onChange={(e) => setUserRiskForm({ ...userRiskForm, applyToRealOnly: e.target.checked })} />
              Apply to REAL Account Only
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRiskModalUser(null)} className="px-4 py-2 rounded-xl bg-slate-600/20 text-xs font-bold">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-amber-500 text-black text-xs font-black">
                Save Override
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Trader Trades Modal */}
      {selectedUserForTrades && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`border rounded-3xl p-6 max-w-2xl w-full space-y-4 max-h-[85dvh] overflow-y-auto ${cardBg}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-black">Trades — {selectedUserForTrades.name}</h3>
              <button onClick={() => setSelectedUserForTrades(null)} className="px-3 py-1.5 rounded-xl bg-slate-600/20 text-xs font-bold">Close</button>
            </div>
            <div className="text-xs font-bold text-sky-400">Open Positions ({userTradesData.positions.length})</div>
            {userTradesData.positions.map((p) => (
              <div key={p.id} className="p-2.5 rounded-xl bg-black/20 flex justify-between text-xs font-mono">
                <span>{p.symbol} {p.side} {p.lots} @ {p.entryPrice}</span>
                <span className={p.floatingPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}>${p.floatingPnl.toFixed(2)}</span>
              </div>
            ))}
            <div className="text-xs font-bold text-emerald-400">Closed Trades ({userTradesData.closedTrades.length})</div>
            {userTradesData.closedTrades.slice(0, 20).map((ct) => (
              <div key={ct.id} className="p-2.5 rounded-xl bg-black/20 flex justify-between text-xs font-mono">
                <span>{ct.symbol} {ct.side} {ct.lots} ({ct.entryPrice} → {ct.exitPrice})</span>
                <span className={ct.realizedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}>${ct.realizedPnl.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Trader Transactions Modal */}
      {selectedUserForTransactions && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`border rounded-3xl p-6 max-w-2xl w-full space-y-4 max-h-[85dvh] overflow-y-auto ${cardBg}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-black">Transactions — {selectedUserForTransactions.name}</h3>
              <button onClick={() => setSelectedUserForTransactions(null)} className="px-3 py-1.5 rounded-xl bg-slate-600/20 text-xs font-bold">Close</button>
            </div>
            <div className="space-y-2">
              {userTxData.length === 0 ? (
                <div className={`text-xs ${subText}`}>No transactions found.</div>
              ) : (
                userTxData.map((t) => (
                  <div key={t.id} className="p-3 rounded-xl bg-black/20 flex justify-between items-center text-xs">
                    <div>
                      <div className="font-bold">{t.type} ({t.method}) — {t.status}</div>
                      <div className={`text-[11px] ${subText}`}>{new Date(t.createdAt).toLocaleString()}</div>
                    </div>
                    <div className="font-mono font-bold">{formatMoney(t.amountUSD).primary}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
