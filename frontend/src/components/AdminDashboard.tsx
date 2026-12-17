import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  CreditCard,
  FileText,
  LogOut,
  MessageSquare,
  Moon,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sun,
  Tag,
  TrendingUp,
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
import { EnomoLogo } from './EnomoLogo';
import { TradersKycSection } from './TradersKycSection';

interface AdminDashboardProps {
  currentUser: UserAccount;
  instruments: ForexInstrument[];
  onInstrumentsUpdated: () => void;
  onLogout: () => void;
}

type AdminTab =
  | 'OVERVIEW'
  | 'USERS'
  | 'CASHFLOW'
  | 'PAYMENTS'
  | 'TRADES'
  | 'RISK'
  | 'COUPONS'
  | 'MARKETS'
  | 'SUPPORT'
  | 'AUDIT';

const INR_PER_USD = 85;

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  currentUser,
  instruments,
  onInstrumentsUpdated,
  onLogout,
}) => {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('enomo_admin_theme') as 'dark' | 'light') || 'dark';
  });
  const isLight = theme === 'light';
  const [displayCurrency, setDisplayCurrency] = useState<'INR' | 'USD'>('INR');
  const [activeTab, setActiveTab] = useState<AdminTab>('OVERVIEW');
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
  const [ticketReply, setTicketReply] = useState<Record<string, string>>({});
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [securityLogs, setSecurityLogs] = useState<any[]>([]);

  // Filters & forms
  const [overviewPreset, setOverviewPreset] = useState<'ALL' | 'THIS_MONTH' | 'LAST_MONTH'>('ALL');
  const [txStatusFilter, setTxStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [txTypeFilter, setTxTypeFilter] = useState<'ALL' | 'DEPOSIT' | 'WITHDRAWAL'>('ALL');
  const [txSearch, setTxSearch] = useState('');
  const [tradeSearch, setTradeSearch] = useState('');
  const [cfType, setCfType] = useState<'ALL' | 'DEPOSIT' | 'WITHDRAWAL'>('ALL');
  const [cfStatus, setCfStatus] = useState<'ALL' | 'APPROVED' | 'PENDING' | 'REJECTED'>('ALL');
  const [cfTrader, setCfTrader] = useState('ALL');
  const [cfStart, setCfStart] = useState('');
  const [cfEnd, setCfEnd] = useState('');

  // Modals & action states
  const [msg, setMsg] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);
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
  const [selectedUserForDetails, setSelectedUserForDetails] = useState<UserAccount | null>(null);
  const [selectedUserForEdit, setSelectedUserForEdit] = useState<UserAccount | null>(null);
  const [editUserForm, setEditUserForm] = useState({ name: '', phone: '', country: '', vipLevel: 'STANDARD', leverage: '5000' });
  const [selectedUserForTrades, setSelectedUserForTrades] = useState<UserAccount | null>(null);
  const [userTradesData, setUserTradesData] = useState<{ positions: Position[]; closedTrades: any[] }>({ positions: [], closedTrades: [] });
  const [selectedUserForTransactions, setSelectedUserForTransactions] = useState<UserAccount | null>(null);
  const [userTxData, setUserTxData] = useState<Transaction[]>([]);

  // Create user form
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserPw, setNewUserPw] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserDemo, setNewUserDemo] = useState('10000');
  const [newUserReal, setNewUserReal] = useState('0');
  const [newUserVip, setNewUserVip] = useState<'STANDARD' | 'PRO' | 'VIP'>('STANDARD');
  const [newUserKyc, setNewUserKyc] = useState(false);
  const [newUserRole, setNewUserRole] = useState<'TRADER' | 'MANAGER'>('TRADER');
  const [kycRejectReason, setKycRejectReason] = useState('');

  // Create coupon form
  const [newCode, setNewCode] = useState('');
  const [newBonusPct, setNewBonusPct] = useState('20');
  const [newMinDep, setNewMinDep] = useState('100');

  // Create instrument form
  const [newSym, setNewSym] = useState('');
  const [newSymName, setNewSymName] = useState('');
  const [newSymPrice, setNewSymPrice] = useState('1.4850');
  const [newSymSpread, setNewSymSpread] = useState('1.8');
  const [newSymCat, setNewSymCat] = useState<'MAJOR' | 'MINOR' | 'METALS'>('MINOR');

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('enomo_admin_theme', next);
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

  const fetchAdminData = async () => {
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
      apiFetch('/api/desk/security-logs'),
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
    if (results[9].status === 'fulfilled') setSecurityLogs(results[9].value.securityLogs || []);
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
    fetchAdminData();
    const id = setInterval(() => {
      if (!document.hidden) fetchAdminData();
    }, 25000);
    const onVis = () => {
      if (!document.hidden) fetchAdminData();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const tradersOnly = users.filter((u) => u.role === 'TRADER');
  const pendingCount = transactions.filter((t) => t.status === 'PENDING').length;

  const cardBg = isLight ? 'bg-white border-slate-200 text-slate-800' : 'bg-[#161a26] border-[#262c3e] text-white';
  const subText = isLight ? 'text-slate-500' : 'text-gray-400';
  const inputCls = isLight
    ? 'bg-slate-50 border border-slate-300 text-slate-900 rounded-xl px-3 py-2 text-xs outline-none focus:border-emerald-500'
    : 'bg-[#0e121b] border border-[#262c3e] text-white rounded-xl px-3 py-2 text-xs outline-none focus:border-emerald-500';

  const handleReviewTx = async (txId: string, decision: 'APPROVED' | 'REJECTED') => {
    const reason = decision === 'REJECTED' ? window.prompt('Rejection reason (optional):') || 'Rejected by Admin' : undefined;
    try {
      await apiFetch(`/api/desk/transactions/${txId}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision, reason }),
      });
      notify(`Transaction ${decision.toLowerCase()} successfully.`);
      fetchAdminData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleDeleteTx = async (txId: string) => {
    if (!window.confirm('Permanently delete this transaction record?')) return;
    try {
      await apiFetch(`/api/desk/transactions/${txId}`, { method: 'DELETE' });
      notify('Transaction deleted.');
      fetchAdminData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/desk/users', {
        method: 'POST',
        body: JSON.stringify({
          email: newUserEmail,
          name: newUserName,
          password: newUserPw,
          phone: newUserPhone,
          demoBalance: Number(newUserDemo) || 10000,
          realBalance: Number(newUserReal) || 0,
          vipLevel: newUserVip,
          kycVerified: newUserKyc,
          role: newUserRole,
        }),
      });
      notify(`Created ${newUserRole} account for ${newUserEmail} & emailed credentials.`);
      setNewUserEmail('');
      setNewUserName('');
      setNewUserPw('');
      setNewUserPhone('');
      setNewUserDemo('10000');
      setNewUserReal('0');
      setNewUserKyc(false);
      setShowCreateUser(false);
      fetchAdminData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleAdjustBalance = async (userId: string, mode: 'DEMO' | 'REAL') => {
    const val = window.prompt(`Enter USD delta for ${mode} balance (e.g. 500 or -200):`);
    if (!val || isNaN(Number(val))) return;
    try {
      await apiFetch(`/api/desk/users/${userId}/adjust`, {
        method: 'POST',
        body: JSON.stringify({ mode, deltaUSD: Number(val), note: 'Admin Balance Adjustment' }),
      });
      notify(`Adjusted ${mode} balance by $${val}`);
      fetchAdminData();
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
      fetchAdminData();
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
      notify(`Password updated for ${resetPwUser.email}`);
      setResetPwUser(null);
      setResetPwInput('');
      fetchAdminData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleReviewKyc = async (userId: string, decision: 'VERIFIED' | 'REJECTED' | 'UNVERIFIED', reason?: string) => {
    try {
      await apiFetch(`/api/desk/users/${userId}/kyc`, {
        method: 'POST',
        body: JSON.stringify({ decision, reason }),
      });
      notify(`KYC marked ${decision}`);
      setKycPreviewUser(null);
      setKycRejectReason('');
      fetchAdminData();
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
      fetchAdminData();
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
      notify(`Saved per-user risk override for ${riskModalUser.name}`);
      setRiskModalUser(null);
      fetchAdminData();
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
      notify('Payment Gateway & Bank/UPI/Crypto settings saved.');
      fetchAdminData();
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
      notify(`Created promo coupon ${newCode.toUpperCase()}`);
      setNewCode('');
      fetchAdminData();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  const handleAddInstrument = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/desk/instruments', {
        method: 'POST',
        body: JSON.stringify({
          symbol: newSym.toUpperCase(),
          name: newSymName,
          basePrice: Number(newSymPrice),
          spreadPips: Number(newSymSpread),
          category: newSymCat,
        }),
      });
      notify(`Added instrument ${newSym.toUpperCase()}`);
      setNewSym('');
      setNewSymName('');
      onInstrumentsUpdated();
    } catch (err: any) {
      notify(err.message, 'err');
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col overflow-hidden select-none font-sans transition-colors duration-200 ${
        isLight ? 'bg-[#f4f6f9] text-slate-800' : 'bg-[#0e121b] text-gray-100'
      }`}
    >
      {/* Top Admin Navigation Bar */}
      <header
        className={`border-b transition-colors px-3 sm:px-6 py-2.5 sm:py-0 min-h-[56px] sm:h-16 flex flex-col sm:flex-row justify-between sm:items-center gap-2 shrink-0 ${
          isLight ? 'bg-white border-slate-200 text-slate-800' : 'bg-[#161a26] border-[#262c3e] text-white'
        }`}
      >
        <div className="flex items-center justify-between w-full sm:w-auto gap-3">
          <div className="flex items-center gap-2.5">
            <EnomoLogo variant="admin" size={34} subtitle="Master Backoffice, User Management & Payout Controller" />
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              ROOT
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
                  displayCurrency === 'INR' ? 'bg-emerald-500 text-black font-black shadow-sm' : 'text-gray-400'
                }`}
              >
                ₹ INR
              </button>
              <button
                onClick={() => setDisplayCurrency('USD')}
                className={`px-1.5 py-0.5 rounded transition ${
                  displayCurrency === 'USD' ? 'bg-emerald-500 text-black font-black shadow-sm' : 'text-gray-400'
                }`}
              >
                $ USD
              </button>
            </div>
            <button onClick={toggleTheme} className="p-1.5 rounded-lg text-gray-400 hover:bg-white/5">
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-sky-500" />}
            </button>
            <button onClick={fetchAdminData} className="p-1.5 rounded-lg text-gray-400 hover:bg-white/5">
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-emerald-500' : ''}`} />
            </button>
            <button onClick={onLogout} className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10" title="Logout">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end space-x-2 sm:space-x-3 w-full sm:w-auto pt-1 sm:pt-0 border-t sm:border-t-0 border-[#262c3e]/30">
          <div
            className={`hidden sm:flex items-center p-1 rounded-xl border text-xs font-black ${
              isLight ? 'bg-slate-100 border-slate-300' : 'bg-[#121622] border-[#283248]'
            }`}
          >
            <span className="text-[10px] text-gray-400 px-2 uppercase font-bold">Currency:</span>
            <button
              onClick={() => setDisplayCurrency('INR')}
              className={`px-2.5 py-1 rounded-lg transition font-mono ${
                displayCurrency === 'INR' ? 'bg-emerald-500 text-black shadow-sm font-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              ₹ INR (Primary)
            </button>
            <button
              onClick={() => setDisplayCurrency('USD')}
              className={`px-2.5 py-1 rounded-lg transition font-mono ${
                displayCurrency === 'USD' ? 'bg-emerald-500 text-black shadow-sm font-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              $ USD
            </button>
          </div>

          <button
            onClick={() => window.open('/', '_blank')}
            className="flex-1 sm:flex-none flex items-center justify-center space-x-1.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 border border-emerald-500/30 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition shadow-sm"
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Live Floor</span>
          </button>

          <div className="hidden sm:flex bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-xs font-bold px-3 py-1.5 rounded-xl items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>System Active</span>
          </div>

          <div className="hidden sm:flex items-center space-x-2">
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className={`p-2 rounded-xl transition ${
                isLight ? 'text-slate-500 hover:text-slate-900 hover:bg-slate-100' : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-sky-500" />}
            </button>
            <button
              onClick={fetchAdminData}
              title="Refresh Data"
              className={`p-2 rounded-xl transition ${
                isLight ? 'text-slate-500 hover:text-slate-900 hover:bg-slate-100' : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-emerald-500' : ''}`} />
            </button>
            <button
              onClick={onLogout}
              className="flex items-center space-x-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded-xl text-xs font-bold transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Workspace */}
      <div className="flex-1 overflow-y-auto min-h-0 flex flex-col">
        {/* 6 Admin KPI Top Highlights */}
        {overview && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3 p-3 sm:p-6 pb-2 shrink-0">
            <div className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 shadow-sm ${cardBg}`}>
              <div className={`text-[10px] sm:text-[11px] font-semibold uppercase ${subText}`}>Total Traders</div>
              <div className="text-lg sm:text-2xl font-black font-mono mt-1">{overview.totalTraders}</div>
              <div className="text-[9px] sm:text-[10px] text-emerald-500 font-bold mt-0.5 truncate">
                {overview.verifiedTraders} KYC Verified • {overview.pendingKyc} Pending
              </div>
            </div>

            <div className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 shadow-sm ${cardBg}`}>
              <div className={`text-[10px] sm:text-[11px] font-semibold uppercase ${subText}`}>Live Positions</div>
              <div className="text-lg sm:text-2xl font-black font-mono mt-1">{overview.openPositionsCount}</div>
              <div className={`text-[9px] sm:text-[10px] mt-0.5 truncate ${subText}`}>
                {overview.closedTradesCount} Closed Trades
              </div>
            </div>

            <div className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 shadow-sm ${cardBg}`}>
              <div className={`text-[10px] sm:text-[11px] font-semibold uppercase ${subText}`}>Total Deposits</div>
              <div className="text-base sm:text-2xl font-black text-emerald-500 font-mono mt-1 truncate">
                {formatMoney(overview.approvedDepositsUSD).primary}
              </div>
              <div className={`text-[9px] sm:text-[10px] mt-0.5 truncate ${subText}`}>
                {formatMoney(overview.approvedDepositsUSD).secondary}
              </div>
            </div>

            <div className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 shadow-sm ${cardBg}`}>
              <div className={`text-[10px] sm:text-[11px] font-semibold uppercase ${subText}`}>Total Withdrawals</div>
              <div className="text-base sm:text-2xl font-black text-rose-500 font-mono mt-1 truncate">
                {formatMoney(overview.approvedWithdrawalsUSD).primary}
              </div>
              <div className={`text-[9px] sm:text-[10px] mt-0.5 truncate ${subText}`}>
                {formatMoney(overview.approvedWithdrawalsUSD).secondary}
              </div>
            </div>

            <div className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 shadow-sm ${cardBg}`}>
              <div className={`text-[10px] sm:text-[11px] font-semibold uppercase ${subText}`}>Net House Flow</div>
              <div className="text-base sm:text-2xl font-black text-amber-500 font-mono mt-1 truncate">
                {overview.netDepositsUSD >= 0 ? '+' : ''}{formatMoney(overview.netDepositsUSD).primary}
              </div>
              <div className="text-[9px] sm:text-[10px] text-emerald-500 font-bold mt-0.5 truncate">
                {formatMoney(overview.netDepositsUSD).secondary}
              </div>
            </div>

            <div className={`border rounded-xl sm:rounded-2xl p-3 sm:p-4 shadow-sm ${cardBg}`}>
              <div className={`text-[10px] sm:text-[11px] font-semibold uppercase ${subText}`}>Pending Cashier</div>
              <div className="text-lg sm:text-2xl font-black font-mono mt-1">{pendingCount}</div>
              <div className="text-[9px] sm:text-[10px] text-amber-500 font-bold mt-0.5 truncate">Requires Approval</div>
            </div>
          </div>
        )}

        {/* Sticky Admin Tabs */}
        <div
          className={`sticky top-0 z-20 flex space-x-1.5 sm:space-x-2 px-3 sm:px-6 pt-2 sm:pt-3 border-b overflow-x-auto flex-nowrap backdrop-blur-md shrink-0 ${
            isLight ? 'bg-white/95 border-slate-200' : 'bg-[#121620]/95 border-[#262c3e]'
          }`}
        >
          {[
            { id: 'OVERVIEW', shortLabel: 'Summary', label: 'Platform Summary', icon: TrendingUp },
            { id: 'USERS', shortLabel: `Traders (${tradersOnly.length})`, label: 'Traders & Balances', icon: Users, badge: tradersOnly.length },
            { id: 'CASHFLOW', shortLabel: 'Cashflow', label: 'Cashflow & Date Analytics', icon: BarChart3 },
            { id: 'PAYMENTS', shortLabel: `Cashier (${pendingCount})`, label: 'Payout Requests & Deposits', icon: CreditCard, badge: pendingCount },
            { id: 'TRADES', shortLabel: `Live Trades (${positions.length})`, label: 'Live Trades Desk', icon: Activity, badge: positions.length },
            { id: 'RISK', shortLabel: 'Risk Engine', label: 'Risk & P&L Engine', icon: ShieldCheck, badge: riskConfig?.bBookControlEnabled ? `${riskConfig.targetWinRate}%` : 'OFF' },
            { id: 'COUPONS', shortLabel: 'Coupons', label: 'Special Promo Coupons', icon: Tag, badge: coupons.length },
            { id: 'MARKETS', shortLabel: 'Markets', label: 'Instruments & Spreads', icon: Sliders, badge: instruments.length },
            { id: 'SUPPORT', shortLabel: 'Support', label: 'Support Tickets', icon: MessageSquare, badge: tickets.filter((t) => t.status === 'OPEN').length },
            { id: 'AUDIT', shortLabel: 'Audit', label: 'Audit & Security Logs', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`flex items-center space-x-1.5 px-3 sm:px-4 py-2 sm:py-2.5 rounded-t-xl text-[11px] sm:text-xs font-bold transition border-b-2 whitespace-nowrap flex-shrink-0 ${
                  isActive
                    ? `border-emerald-500 text-emerald-500 ${isLight ? 'bg-white' : 'bg-[#161a26]'}`
                    : isLight
                    ? 'border-transparent text-slate-500 hover:text-slate-900'
                    : 'border-transparent text-gray-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
                {tab.badge !== undefined && tab.badge !== '' && tab.badge !== 0 && (
                  <span
                    className={`hidden sm:inline-block text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                      isActive
                        ? 'bg-emerald-500 text-black'
                        : isLight
                        ? 'bg-slate-200 text-slate-700'
                        : 'bg-[#222838] text-gray-300'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Floating Toast Notification */}
        {msg && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] px-4">
            <div
              className={`px-4 py-2.5 rounded-full text-xs font-bold border shadow-2xl backdrop-blur-md ${
                msg.type === 'ok'
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-rose-500/20 border-rose-500/40 text-rose-300'
              }`}
            >
              {msg.text}
            </div>
          </div>
        )}

        {/* Tab Panels */}
        <div className="p-4 sm:p-6 pb-24 space-y-6">
          {/* OVERVIEW */}
          {activeTab === 'OVERVIEW' && overview && (() => {
            const now = new Date();
            const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
            const lastDt = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const lastMonth = `${lastDt.getFullYear()}-${String(lastDt.getMonth() + 1).padStart(2, '0')}`;
            const inPeriod = (ts: number) => {
              if (overviewPreset === 'ALL') return true;
              const dt = new Date(ts);
              const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
              return overviewPreset === 'THIS_MONTH' ? ym === thisMonth : ym === lastMonth;
            };
            const pUsers = tradersOnly.filter((u) => inPeriod(u.createdAt)).length;
            const pDep = transactions.filter((t) => t.type === 'DEPOSIT' && t.status === 'APPROVED' && inPeriod(t.createdAt)).reduce((s, t) => s + t.amountUSD, 0);
            const pWd = transactions.filter((t) => t.type === 'WITHDRAWAL' && t.status === 'APPROVED' && inPeriod(t.createdAt)).reduce((s, t) => s + t.amountUSD, 0);
            const pHousePnl = closedTrades.filter((ct) => inPeriod(ct.closedAt)).reduce((s, ct) => s - (ct.realizedPnl || 0), 0);
            const topPending = transactions.filter((t) => t.status === 'PENDING').slice(0, 3);
            return (
              <div className="space-y-6">
                {/* Period Selector & Summary Cards */}
                <div className={`border rounded-2xl p-4 space-y-3 ${cardBg}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-black">Period Performance Summary</h3>
                    <div className="flex gap-1.5 text-[11px] font-bold">
                      {[
                        { id: 'THIS_MONTH', label: 'This Month' },
                        { id: 'LAST_MONTH', label: 'Last Month' },
                        { id: 'ALL', label: 'All Time' },
                      ].map((p) => (
                        <button
                          key={p.id}
                          onClick={() => setOverviewPreset(p.id as any)}
                          className={`px-3 py-1 rounded-lg transition ${
                            overviewPreset === p.id ? 'bg-emerald-500 text-black' : 'bg-black/20 text-gray-400 hover:text-white'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-black/20">
                      <div className={subText}>New Traders</div>
                      <div className="text-lg font-black font-mono mt-0.5">{pUsers}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-black/20">
                      <div className={subText}>Period Deposits</div>
                      <div className="text-lg font-black font-mono text-emerald-400 mt-0.5">{formatMoney(pDep).primary}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-black/20">
                      <div className={subText}>Period Withdrawals</div>
                      <div className="text-lg font-black font-mono text-rose-400 mt-0.5">{formatMoney(pWd).primary}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-black/20">
                      <div className={subText}>Period House P&amp;L</div>
                      <div className={`text-lg font-black font-mono mt-0.5 ${pHousePnl >= 0 ? 'text-amber-400' : 'text-rose-400'}`}>
                        {pHousePnl >= 0 ? '+' : ''}{formatMoney(pHousePnl).primary}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className={`border rounded-2xl p-5 ${cardBg}`}>
                    <h3 className="text-sm font-black mb-3 flex items-center gap-2">
                      <Activity className="w-4 h-4 text-emerald-500" />
                      Dealing Desk — Live Net Exposure by Symbol
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className={`text-[11px] border-b ${isLight ? 'border-slate-200 text-slate-500' : 'border-[#262c3e] text-gray-400'}`}>
                          <tr>
                            <th className="py-2">Symbol</th>
                            <th className="py-2">Buy Lots</th>
                            <th className="py-2">Sell Lots</th>
                            <th className="py-2">Net Lots</th>
                            <th className="py-2 text-right">Client Floating P&amp;L</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#262c3e]/40">
                          {overview.exposureBySymbol.length === 0 ? (
                            <tr>
                              <td colSpan={5} className={`py-8 text-center ${subText}`}>
                                No open positions across any symbol.
                              </td>
                            </tr>
                          ) : (
                            overview.exposureBySymbol.map((ex: any) => (
                              <tr key={ex.symbol}>
                                <td className="py-2.5 font-bold">{ex.symbol}</td>
                                <td className="py-2.5 font-mono text-emerald-400">{ex.buyLots.toFixed(2)}</td>
                                <td className="py-2.5 font-mono text-rose-400">{ex.sellLots.toFixed(2)}</td>
                                <td className="py-2.5 font-mono">{ex.netLots.toFixed(2)}</td>
                                <td className={`py-2.5 font-mono font-bold text-right ${ex.floatingPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                  {ex.floatingPnl >= 0 ? '+' : ''}{formatMoney(ex.floatingPnl).primary}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className={`border rounded-2xl p-5 space-y-4 ${cardBg}`}>
                      <h3 className="text-sm font-black">Quick Jump Controls</h3>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { label: 'Manage Traders & KYC', tab: 'USERS', desc: `${tradersOnly.length} accounts` },
                          { label: 'Cashier & Bank Settings', tab: 'PAYMENTS', desc: `${pendingCount} pending` },
                          { label: 'Risk & Win-Rate Engine', tab: 'RISK', desc: riskConfig?.bBookControlEnabled ? `${riskConfig.targetWinRate}% target` : 'OFF' },
                          { label: 'Promo Coupons & Markets', tab: 'COUPONS', desc: `${coupons.length} promos` },
                        ].map((item) => (
                          <button
                            key={item.tab}
                            onClick={() => setActiveTab(item.tab as AdminTab)}
                            className={`p-4 rounded-xl border text-left transition hover:border-emerald-500/50 ${
                              isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0e121b] border-[#262c3e]'
                            }`}
                          >
                            <div className="text-xs font-black">{item.label}</div>
                            <div className={`text-[11px] mt-1 ${subText}`}>{item.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {topPending.length > 0 && (
                      <div className={`border rounded-2xl p-5 space-y-2.5 ${cardBg}`}>
                        <h3 className="text-sm font-black text-amber-400">Pending Cashier Preview ({pendingCount})</h3>
                        {topPending.map((t) => (
                          <div key={t.id} className="p-2.5 rounded-xl bg-black/20 flex items-center justify-between gap-2 text-xs">
                            <div>
                              <div className="font-bold">{t.type} • {formatMoney(t.amountUSD).primary}</div>
                              <div className={`text-[10px] ${subText}`}>{t.userEmail}</div>
                            </div>
                            <div className="flex gap-1.5">
                              <button onClick={() => handleReviewTx(t.id, 'APPROVED')} className="px-2.5 py-1 rounded-lg bg-emerald-500 text-black text-[10px] font-black">Approve</button>
                              <button onClick={() => handleReviewTx(t.id, 'REJECTED')} className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-400 text-[10px] font-bold">Reject</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* USERS */}
          {activeTab === 'USERS' && (
            <TradersKycSection
              role="ADMIN"
              users={users}
              isLight={isLight}
              cardBg={cardBg}
              subText={subText}
              inputCls={inputCls}
              formatMoney={formatMoney}
              showCreateUser={showCreateUser}
              onToggleCreateUser={() => setShowCreateUser(!showCreateUser)}
              createUserForm={
                showCreateUser ? (
                  <form onSubmit={handleCreateUser} className={`border rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 lg:grid-cols-5 gap-3 ${cardBg}`}>
                    <input required placeholder="Full Name" value={newUserName} onChange={(e) => setNewUserName(e.target.value)} className={inputCls} />
                    <input required type="email" placeholder="Email Address" value={newUserEmail} onChange={(e) => setNewUserEmail(e.target.value)} className={inputCls} />
                    <input required placeholder="Password" value={newUserPw} onChange={(e) => setNewUserPw(e.target.value)} className={inputCls} />
                    <input placeholder="Phone (optional)" value={newUserPhone} onChange={(e) => setNewUserPhone(e.target.value)} className={inputCls} />
                    <select value={newUserRole} onChange={(e) => setNewUserRole(e.target.value as any)} className={inputCls}>
                      <option value="TRADER">TRADER</option>
                      <option value="MANAGER">MANAGER</option>
                    </select>
                    <input type="number" placeholder="Demo USD" value={newUserDemo} onChange={(e) => setNewUserDemo(e.target.value)} className={inputCls} />
                    <input type="number" placeholder="Real USD" value={newUserReal} onChange={(e) => setNewUserReal(e.target.value)} className={inputCls} />
                    <select value={newUserVip} onChange={(e) => setNewUserVip(e.target.value as any)} className={inputCls}>
                      <option value="STANDARD">STANDARD</option>
                      <option value="PRO">PRO</option>
                      <option value="VIP">VIP</option>
                    </select>
                    <label className="flex items-center gap-2 text-xs font-bold px-2">
                      <input type="checkbox" checked={newUserKyc} onChange={(e) => setNewUserKyc(e.target.checked)} />
                      Pre-Verify KYC
                    </label>
                    <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-black">
                      Create Account
                    </button>
                  </form>
                ) : null
              }
              onOpenKyc={openKycPreview}
              onToggleKyc={(u) => handleReviewKyc(u.id, u.kycStatus === 'VERIFIED' ? 'UNVERIFIED' : 'VERIFIED', 'Manual toggle by Admin')}
              onToggleFreeze={async (u) => {
                await apiFetch(`/api/desk/users/${u.id}/freeze`, {
                  method: 'POST',
                  body: JSON.stringify({ isFrozen: !u.isFrozen }),
                });
                fetchAdminData();
              }}
              onToggleCrypto={async (u) => {
                await apiFetch(`/api/desk/users/${u.id}/crypto`, {
                  method: 'POST',
                  body: JSON.stringify({ cryptoEnabled: !u.cryptoEnabled }),
                });
                fetchAdminData();
              }}
              onOpenDetails={setSelectedUserForDetails}
              onOpenEdit={(u) => {
                setSelectedUserForEdit(u);
                setEditUserForm({
                  name: u.name,
                  phone: u.phone || '',
                  country: u.country || '',
                  vipLevel: u.vipLevel,
                  leverage: String(u.leverage || 5000),
                });
              }}
              onOpenSetBalances={(u) => {
                setSetBalanceUser(u);
                setSetDemoInput(String(u.demoBalance));
                setSetRealInput(String(u.realBalance));
              }}
              onAdjustReal={(u) => handleAdjustBalance(u.id, 'REAL')}
              onOpenTrades={async (u) => {
                const res = await apiFetch(`/api/desk/users/${u.id}/trades`);
                setUserTradesData(res);
                setSelectedUserForTrades(u);
              }}
              onOpenTxns={async (u) => {
                const res = await apiFetch(`/api/desk/users/${u.id}/transactions`);
                setUserTxData(res.transactions || []);
                setSelectedUserForTransactions(u);
              }}
              onOpenRisk={(u) => {
                setRiskModalUser(u);
                setUserRiskForm({
                  enabled: u.customRiskSettings?.enabled ?? false,
                  targetWinRate: u.customRiskSettings?.targetWinRate ?? 30,
                  microPipSniping: u.customRiskSettings?.microPipSniping ?? true,
                  applyToRealOnly: u.customRiskSettings?.applyToRealOnly ?? true,
                });
              }}
              onOpenResetPw={(u) => {
                setResetPwUser(u);
                setResetPwInput('');
              }}
              onDeleteUser={async (u) => {
                if (!window.confirm(`Delete ${u.email}?`)) return;
                await apiFetch(`/api/desk/users/${u.id}`, { method: 'DELETE' });
                fetchAdminData();
              }}
            />
          )}

          {/* CASHFLOW */}
          {activeTab === 'CASHFLOW' && (() => {
            const monthMap: Record<
              string,
              { month: string; depUSD: number; wdUSD: number; depCount: number; wdCount: number; pending: number }
            > = {};
            for (const t of transactions) {
              const dt = new Date(t.createdAt);
              const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
              if (!monthMap[key]) {
                monthMap[key] = { month: key, depUSD: 0, wdUSD: 0, depCount: 0, wdCount: 0, pending: 0 };
              }
              if (t.status === 'APPROVED') {
                if (t.type === 'DEPOSIT') {
                  monthMap[key].depUSD += t.amountUSD;
                  monthMap[key].depCount += 1;
                } else if (t.type === 'WITHDRAWAL') {
                  monthMap[key].wdUSD += t.amountUSD;
                  monthMap[key].wdCount += 1;
                }
              } else if (t.status === 'PENDING') {
                monthMap[key].pending += 1;
              }
            }
            const monthlyRows = Object.values(monthMap).sort((a, b) => b.month.localeCompare(a.month));

            const filtered = transactions.filter((t) => {
              if (cfType !== 'ALL' && t.type !== cfType) return false;
              if (cfStatus !== 'ALL' && t.status !== cfStatus) return false;
              if (cfTrader !== 'ALL' && t.userId !== cfTrader) return false;
              const d = new Date(t.createdAt).toISOString().slice(0, 10);
              if (cfStart && d < cfStart) return false;
              if (cfEnd && d > cfEnd) return false;
              return true;
            });
            const exportCashflowCsv = () => {
              const header = ['Date', 'Trader', 'Type', 'Method', 'Amount USD', 'Status', 'UTR/Ref'];
              const rows = filtered.map((t) => [
                new Date(t.createdAt).toISOString(),
                t.userEmail,
                t.type,
                `"${t.method}"`,
                t.amountUSD.toFixed(2),
                t.status,
                t.utrRef || '',
              ]);
              const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
              const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `enomo_cashflow_${new Date().toISOString().slice(0, 10)}.csv`;
              a.click();
              URL.revokeObjectURL(url);
            };
            const applyPreset = (preset: 'TODAY' | '7D' | 'THIS_MONTH' | 'ALL') => {
              const now = new Date();
              const today = now.toISOString().slice(0, 10);
              if (preset === 'ALL') { setCfStart(''); setCfEnd(''); return; }
              if (preset === 'TODAY') { setCfStart(today); setCfEnd(today); return; }
              if (preset === '7D') {
                const d = new Date(now.getTime() - 6 * 86400000).toISOString().slice(0, 10);
                setCfStart(d); setCfEnd(today); return;
              }
              const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
              setCfStart(`${ym}-01`); setCfEnd(`${ym}-31`);
            };
            const userAgg: Record<string, { email: string; dep: number; wd: number }> = {};
            for (const t of filtered) {
              if (t.status !== 'APPROVED') continue;
              if (!userAgg[t.userId]) userAgg[t.userId] = { email: t.userEmail, dep: 0, wd: 0 };
              if (t.type === 'DEPOSIT') userAgg[t.userId].dep += t.amountUSD;
              else if (t.type === 'WITHDRAWAL') userAgg[t.userId].wd += t.amountUSD;
            }
            const userWiseRows = Object.values(userAgg);
            const depTotal = filtered.filter((t) => t.type === 'DEPOSIT' && t.status === 'APPROVED').reduce((s, t) => s + t.amountUSD, 0);
            const wdTotal = filtered.filter((t) => t.type === 'WITHDRAWAL' && t.status === 'APPROVED').reduce((s, t) => s + t.amountUSD, 0);
            return (
              <div className="space-y-4">
                {/* Month-wise Transaction Tracking Table */}
                <div className={`border rounded-2xl overflow-hidden ${cardBg}`}>
                  <div className={`px-4 py-3 border-b flex items-center justify-between ${isLight ? 'border-slate-200' : 'border-[#262c3e]'}`}>
                    <h3 className="text-sm font-black">Month-Wise Transaction Tracking</h3>
                    {cfStart && (
                      <button
                        onClick={() => {
                          setCfStart('');
                          setCfEnd('');
                        }}
                        className="text-[11px] font-bold text-emerald-400 hover:underline"
                      >
                        Clear Month Filter
                      </button>
                    )}
                  </div>
                  <div className="overflow-x-auto">
                    <table className={`w-full text-left text-xs border-collapse [&_th]:border [&_td]:border ${isLight ? '[&_th]:border-slate-200 [&_td]:border-slate-200' : '[&_th]:border-[#262c3e] [&_td]:border-[#262c3e]'}`}>
                      <thead className={`text-[11px] uppercase ${isLight ? 'bg-slate-100 text-slate-600' : 'bg-[#121622] text-gray-300'}`}>
                        <tr>
                          <th className="p-3">Month</th>
                          <th className="p-3">Approved Deposits</th>
                          <th className="p-3">Approved Withdrawals</th>
                          <th className="p-3">Net Monthly Cashflow</th>
                          <th className="p-3">Pending</th>
                          <th className="p-3 text-right">Filter</th>
                        </tr>
                      </thead>
                      <tbody>
                        {monthlyRows.length === 0 ? (
                          <tr>
                            <td colSpan={6} className={`p-6 text-center ${subText}`}>
                              No monthly transactions recorded yet.
                            </td>
                          </tr>
                        ) : (
                          monthlyRows.map((m) => (
                            <tr key={m.month} className={isLight ? 'even:bg-slate-50/70' : 'even:bg-white/[0.02]'}>
                              <td className="p-3 font-bold font-mono">{m.month}</td>
                              <td className="p-3 font-mono text-emerald-400">
                                {formatMoney(m.depUSD).primary} <span className={`text-[10px] ${subText}`}>({m.depCount})</span>
                              </td>
                              <td className="p-3 font-mono text-rose-400">
                                {formatMoney(m.wdUSD).primary} <span className={`text-[10px] ${subText}`}>({m.wdCount})</span>
                              </td>
                              <td className={`p-3 font-mono font-bold ${m.depUSD - m.wdUSD >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {m.depUSD - m.wdUSD >= 0 ? '+' : ''}{formatMoney(m.depUSD - m.wdUSD).primary}
                              </td>
                              <td className="p-3 font-mono text-amber-400">{m.pending}</td>
                              <td className="p-3 text-right">
                                <button
                                  onClick={() => {
                                    setCfStart(`${m.month}-01`);
                                    setCfEnd(`${m.month}-31`);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 text-[10px] font-bold"
                                >
                                  Filter Month
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className={`border rounded-2xl p-4 space-y-3 ${cardBg}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { id: 'TODAY', label: 'Today' },
                      { id: '7D', label: 'Last 7 Days' },
                      { id: 'THIS_MONTH', label: 'This Month' },
                      { id: 'ALL', label: 'All Time' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        onClick={() => applyPreset(p.id as any)}
                        className="px-2.5 py-1 rounded-lg bg-black/20 hover:bg-emerald-500/20 text-[11px] font-bold"
                      >
                        {p.label}
                      </button>
                    ))}
                    <button
                      onClick={exportCashflowCsv}
                      className="ml-auto px-3 py-1 rounded-lg bg-emerald-500 text-black text-[11px] font-black"
                    >
                      Export CSV
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <select value={cfTrader} onChange={(e) => setCfTrader(e.target.value)} className={inputCls}>
                      <option value="ALL">All Traders</option>
                      {tradersOnly.map((u) => (
                        <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                      ))}
                    </select>
                    <select value={cfType} onChange={(e) => setCfType(e.target.value as any)} className={inputCls}>
                      <option value="ALL">All Types</option>
                      <option value="DEPOSIT">Deposits Only</option>
                      <option value="WITHDRAWAL">Withdrawals Only</option>
                    </select>
                    <select value={cfStatus} onChange={(e) => setCfStatus(e.target.value as any)} className={inputCls}>
                      <option value="ALL">All Statuses</option>
                      <option value="APPROVED">Approved</option>
                      <option value="PENDING">Pending</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                    <input type="date" value={cfStart} onChange={(e) => setCfStart(e.target.value)} className={inputCls} />
                    <input type="date" value={cfEnd} onChange={(e) => setCfEnd(e.target.value)} className={inputCls} />
                    <div className="ml-auto flex gap-4 text-xs font-mono font-bold">
                      <span className="text-emerald-400">In: {formatMoney(depTotal).primary}</span>
                      <span className="text-rose-400">Out: {formatMoney(wdTotal).primary}</span>
                      <span className="text-amber-400">Net: {formatMoney(depTotal - wdTotal).primary}</span>
                    </div>
                  </div>
                </div>

                {userWiseRows.length > 0 && (
                  <div className={`border rounded-2xl overflow-hidden ${cardBg}`}>
                    <div className={`px-4 py-2.5 border-b text-xs font-black ${isLight ? 'border-slate-200' : 'border-[#262c3e]'}`}>
                      User-Wise Cashflow Summary ({userWiseRows.length})
                    </div>
                    <table className={`w-full text-left text-xs border-collapse [&_th]:border [&_td]:border ${isLight ? '[&_th]:border-slate-200 [&_td]:border-slate-200' : '[&_th]:border-[#262c3e] [&_td]:border-[#262c3e]'}`}>
                      <thead className={`text-[11px] uppercase ${isLight ? 'bg-slate-100 text-slate-600' : 'bg-[#121622] text-gray-300'}`}>
                        <tr>
                          <th className="p-2.5">Trader</th>
                          <th className="p-2.5">Deposits</th>
                          <th className="p-2.5">Withdrawals</th>
                          <th className="p-2.5 text-right">Net Retained</th>
                        </tr>
                      </thead>
                      <tbody>
                        {userWiseRows.map((ur) => (
                          <tr key={ur.email}>
                            <td className="p-2.5 font-bold">{ur.email}</td>
                            <td className="p-2.5 font-mono text-emerald-400">{formatMoney(ur.dep).primary}</td>
                            <td className="p-2.5 font-mono text-rose-400">{formatMoney(ur.wd).primary}</td>
                            <td className="p-2.5 font-mono font-bold text-right">{formatMoney(ur.dep - ur.wd).primary}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className={`border rounded-2xl overflow-hidden ${cardBg}`}>
                  <table className={`w-full text-left text-xs border-collapse [&_th]:border [&_td]:border ${isLight ? '[&_th]:border-slate-200 [&_td]:border-slate-200' : '[&_th]:border-[#262c3e] [&_td]:border-[#262c3e]'}`}>
                    <thead className={`text-[11px] uppercase ${isLight ? 'bg-slate-100 text-slate-600' : 'bg-[#121622] text-gray-300'}`}>
                      <tr>
                        <th className="p-3">Month</th>
                        <th className="p-3">Date</th>
                        <th className="p-3">Trader</th>
                        <th className="p-3">Type / Method</th>
                        <th className="p-3">Amount</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((t) => {
                        const dt = new Date(t.createdAt);
                        const monthLabel = dt.toLocaleString('en-US', { month: 'short', year: 'numeric' });
                        return (
                        <tr key={t.id} className={isLight ? 'even:bg-slate-50/70' : 'even:bg-white/[0.02]'}>
                          <td className="p-3 font-mono font-bold text-emerald-400">{monthLabel}</td>
                          <td className="p-3 font-mono text-[11px]">{dt.toLocaleString()}</td>
                          <td className="p-3">{t.userEmail}</td>
                          <td className="p-3 font-bold">{t.type} ({t.method})</td>
                          <td className="p-3 font-mono font-bold">{formatMoney(t.amountUSD).primary}</td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                t.status === 'APPROVED'
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : t.status === 'PENDING'
                                  ? 'bg-amber-500/20 text-amber-400'
                                  : 'bg-rose-500/20 text-rose-400'
                              }`}
                            >
                              {t.status}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => handleDeleteTx(t.id)}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 text-[10px] font-bold hover:bg-rose-500/25"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}

          {/* PAYMENTS */}
          {activeTab === 'PAYMENTS' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="flex flex-wrap gap-2">
                  <input
                    value={txSearch}
                    onChange={(e) => setTxSearch(e.target.value)}
                    placeholder="Search trader, UTR or method..."
                    className={`${inputCls} w-full sm:w-64`}
                  />
                  <select value={txStatusFilter} onChange={(e) => setTxStatusFilter(e.target.value as any)} className={inputCls}>
                    <option value="ALL">All Status</option>
                    <option value="PENDING">Pending Only</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                  <select value={txTypeFilter} onChange={(e) => setTxTypeFilter(e.target.value as any)} className={inputCls}>
                    <option value="ALL">All Types</option>
                    <option value="DEPOSIT">Deposits</option>
                    <option value="WITHDRAWAL">Withdrawals</option>
                  </select>
                </div>

                <div className="space-y-3">
                  {transactions
                    .filter((t) => (txStatusFilter === 'ALL' ? true : t.status === txStatusFilter))
                    .filter((t) => (txTypeFilter === 'ALL' ? true : t.type === txTypeFilter))
                    .filter((t) => {
                      const q = txSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        t.userEmail.toLowerCase().includes(q) ||
                        (t.utrRef || '').toLowerCase().includes(q) ||
                        t.method.toLowerCase().includes(q)
                      );
                    })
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
                            {t.userEmail} • Ref/UTR: <span className="font-mono">{t.utrRef || 'N/A'}</span>
                          </div>
                          {t.notes && (
                            <div className="text-[11px] text-amber-400 mt-0.5">
                              {t.notes}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {(t.hasProof || t.paymentScreenshot) && (
                            <button
                              onClick={() => openTxProof(t)}
                              className="px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-400 text-xs font-bold"
                            >
                              View Proof
                            </button>
                          )}
                          {t.status === 'PENDING' ? (
                            <>
                              <button
                                onClick={() => handleReviewTx(t.id, 'APPROVED')}
                                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 text-black text-xs font-black"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                              </button>
                              <button
                                onClick={() => handleReviewTx(t.id, 'REJECTED')}
                                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-400 text-xs font-bold"
                              >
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
                  <h3 className="text-sm font-black">Payment Gateway &amp; Bank/UPI Settings</h3>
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
                    <div>
                      <label className={`block text-[11px] ${subText}`}>Min Deposit ($)</label>
                      <input type="number" value={paymentSettings.minDepositUSD} onChange={(e) => setPaymentSettings({ ...paymentSettings, minDepositUSD: Number(e.target.value) })} className={`${inputCls} w-full`} />
                    </div>
                  </div>
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-black">
                    Save Payment Settings
                  </button>
                </form>
              )}
            </div>
          )}

          {/* TRADES */}
          {activeTab === 'TRADES' && (
            <div className="space-y-4">
              <input
                value={tradeSearch}
                onChange={(e) => setTradeSearch(e.target.value)}
                placeholder="Filter trades by symbol, side or trader ID..."
                className={`${inputCls} w-full sm:w-80`}
              />
              <div className={`border rounded-2xl p-4 ${cardBg}`}>
                <h3 className="text-sm font-black mb-3">Open Positions ({positions.length})</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className={`text-[11px] uppercase border-b ${isLight ? 'border-slate-200 text-slate-500' : 'border-[#262c3e] text-gray-400'}`}>
                      <tr>
                        <th className="p-2">Trader</th>
                        <th className="p-2">Symbol</th>
                        <th className="p-2">Side / Lots</th>
                        <th className="p-2">Entry</th>
                        <th className="p-2">Floating P&amp;L</th>
                        <th className="p-2 text-right">Force Close</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#262c3e]/40">
                      {positions
                        .filter((p) => {
                          const q = tradeSearch.trim().toLowerCase();
                          return !q || p.symbol.toLowerCase().includes(q) || p.side.toLowerCase().includes(q) || p.userId.toLowerCase().includes(q);
                        })
                        .map((p) => (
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
                                fetchAdminData();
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
                <h3 className="text-sm font-black mb-3">Recent Closed Trades ({closedTrades.length})</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className={`text-[11px] uppercase border-b ${isLight ? 'border-slate-200 text-slate-500' : 'border-[#262c3e] text-gray-400'}`}>
                      <tr>
                        <th className="p-2">Symbol</th>
                        <th className="p-2">Side / Lots</th>
                        <th className="p-2">Entry → Exit</th>
                        <th className="p-2">Reason</th>
                        <th className="p-2 text-right">Net P&amp;L</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#262c3e]/40">
                      {closedTrades.slice(0, 30).map((ct) => (
                        <tr key={ct.id}>
                          <td className="p-2 font-bold">{ct.symbol}</td>
                          <td className="p-2 font-mono">{ct.side} {ct.lots}</td>
                          <td className="p-2 font-mono">{ct.entryPrice} → {ct.exitPrice}</td>
                          <td className="p-2 text-[11px]">{ct.closeReason}</td>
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
              <h3 className="text-base font-black flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-500" />
                Global Risk &amp; Win-Rate Engine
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
                  <span className="text-emerald-400 font-mono">{riskConfig.targetWinRate}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={90}
                  value={riskConfig.targetWinRate}
                  onChange={(e) => setRiskConfig({ ...riskConfig, targetWinRate: Number(e.target.value) })}
                  className="w-full accent-emerald-500"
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
                Apply to REAL Accounts Only (Keep DEMO organic)
              </label>
              <button type="submit" className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-black">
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
                <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-black">
                  Create Coupon
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {coupons.map((c) => (
                  <div key={c.id} className={`border rounded-2xl p-4 flex items-center justify-between ${cardBg}`}>
                    <div>
                      <div className="font-black text-sm text-emerald-400">{c.code}</div>
                      <div className={`text-xs ${subText}`}>{c.bonusPct}% Bonus • Min ${c.minDepositUSD}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={async () => {
                          await apiFetch(`/api/desk/coupons/${c.id}/toggle`, { method: 'POST' });
                          fetchAdminData();
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${c.active ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-500/20 text-slate-400'}`}
                      >
                        {c.active ? 'Active' : 'Disabled'}
                      </button>
                      <button
                        onClick={async () => {
                          await apiFetch(`/api/desk/coupons/${c.id}`, { method: 'DELETE' });
                          fetchAdminData();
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

          {/* MARKETS */}
          {activeTab === 'MARKETS' && (
            <div className="space-y-4">
              <form onSubmit={handleAddInstrument} className={`border rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-6 gap-2 ${cardBg}`}>
                <input required placeholder="Symbol (e.g. EUR/AUD)" value={newSym} onChange={(e) => setNewSym(e.target.value)} className={inputCls} />
                <input required placeholder="Name" value={newSymName} onChange={(e) => setNewSymName(e.target.value)} className={inputCls} />
                <input required placeholder="Base Price" value={newSymPrice} onChange={(e) => setNewSymPrice(e.target.value)} className={inputCls} />
                <input required placeholder="Spread Pips" value={newSymSpread} onChange={(e) => setNewSymSpread(e.target.value)} className={inputCls} />
                <select value={newSymCat} onChange={(e) => setNewSymCat(e.target.value as any)} className={inputCls}>
                  <option value="MAJOR">MAJOR</option>
                  <option value="MINOR">MINOR</option>
                  <option value="METALS">METALS</option>
                </select>
                <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-black">
                  Add Pair
                </button>
              </form>

              <div className={`border rounded-2xl overflow-hidden ${cardBg}`}>
                <table className="w-full text-left text-xs">
                  <thead className={`text-[11px] uppercase border-b ${isLight ? 'bg-slate-50 border-slate-200 text-slate-500' : 'bg-[#121622] border-[#262c3e] text-gray-400'}`}>
                    <tr>
                      <th className="p-3">Symbol</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Spread (Pips)</th>
                      <th className="p-3">Max Leverage</th>
                      <th className="p-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#262c3e]/40">
                    {instruments.map((inst) => (
                      <tr key={inst.symbol}>
                        <td className="p-3 font-bold">{inst.symbol} <span className={`font-normal ${subText}`}>({inst.name})</span></td>
                        <td className="p-3">{inst.category}</td>
                        <td className="p-3 font-mono">{inst.baseSpreadPips}</td>
                        <td className="p-3 font-mono">1:{inst.leverageMax}</td>
                        <td className="p-3 text-right">
                          <button
                            onClick={async () => {
                              await apiFetch(`/api/desk/instruments/${encodeURIComponent(inst.symbol)}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ isOpen: !inst.isOpen }),
                              });
                              onInstrumentsUpdated();
                            }}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${inst.isOpen ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}
                          >
                            {inst.isOpen ? 'Active' : 'Disabled'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
                        fetchAdminData();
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
                      <div key={m.id} className={`text-xs p-2 rounded-lg ${isLight ? 'bg-slate-50' : 'bg-[#0e121b]'}`}>
                        <span className="font-bold text-emerald-400">{m.senderName} ({m.senderRole}): </span>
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
                        fetchAdminData();
                      }}
                      className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-black"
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className={`border rounded-2xl p-4 ${cardBg}`}>
                <h3 className="text-sm font-black mb-3">Operations Audit Log ({auditLogs.length})</h3>
                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                  {auditLogs.map((l) => (
                    <div key={l.id} className={`p-3 rounded-xl border text-xs ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0e121b] border-[#262c3e]'}`}>
                      <div className="flex justify-between font-bold">
                        <span className="text-emerald-400">{l.action}</span>
                        <span className={subText}>{new Date(l.timestamp).toLocaleString()}</span>
                      </div>
                      <div className="mt-1">{l.details}</div>
                      <div className={`text-[10px] mt-0.5 ${subText}`}>By {l.actorName} ({l.actorRole})</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`border rounded-2xl p-4 ${cardBg}`}>
                <h3 className="text-sm font-black mb-3 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-400" />
                  SecurityFirewall Logs ({securityLogs.length})
                </h3>
                <div className="space-y-2 max-h-[500px] overflow-y-auto">
                  {securityLogs.map((s, idx) => (
                    <div key={idx} className={`p-3 rounded-xl border text-xs ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0e121b] border-[#262c3e]'}`}>
                      <div className="flex justify-between font-bold">
                        <span className="text-rose-400">{s.event || s.type}</span>
                        <span className={subText}>{s.timestamp ? new Date(s.timestamp).toLocaleString() : ''}</span>
                      </div>
                      <div className="mt-1 font-mono text-[11px]">{s.detail || s.ip || JSON.stringify(s)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* KYC Modal */}
      {kycPreviewUser && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className={`border rounded-2xl p-6 max-w-lg w-full space-y-4 ${cardBg}`}>
            <h3 className="text-base font-black">KYC Review — {kycPreviewUser.name}</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>Email: <strong>{kycPreviewUser.email}</strong></div>
              <div>Phone: <strong>{kycPreviewUser.phone || 'N/A'}</strong></div>
              <div>Country: <strong>{kycPreviewUser.country}</strong></div>
              <div>Document Type: <strong>{kycPreviewUser.kycDocType || 'N/A'}</strong></div>
              <div className="col-span-2">Document Number: <strong className="font-mono">{kycPreviewUser.kycDocNumber || 'N/A'}</strong></div>
            </div>
            {kycPreviewUser.kycDocImage ? (
              <img src={kycPreviewUser.kycDocImage} alt="KYC Document" className="max-h-64 rounded-xl border border-[#262c3e] mx-auto" />
            ) : (
              <div className={`text-xs p-4 rounded-xl bg-black/20 text-center ${subText}`}>
                {kycPreviewUser.hasKycDoc ? 'Loading document image...' : 'No KYC document image uploaded yet.'}
              </div>
            )}
            <input
              value={kycRejectReason}
              onChange={(e) => setKycRejectReason(e.target.value)}
              placeholder="Rejection reason (optional, e.g. Blurry ID)"
              className={`${inputCls} w-full`}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setKycPreviewUser(null)} className="px-4 py-2 rounded-xl bg-slate-600/20 text-xs font-bold">
                Close
              </button>
              <button onClick={() => handleReviewKyc(kycPreviewUser.id, 'REJECTED', kycRejectReason)} className="px-4 py-2 rounded-xl bg-rose-500/20 text-rose-400 text-xs font-bold">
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
            <h3 className="text-base font-black">Payment Screenshot — {txProofPreview.utrRef || txProofPreview.id}</h3>
            <img src={txProofPreview.paymentScreenshot} alt="Payment Proof" className="max-h-80 rounded-xl border border-[#262c3e] mx-auto" />
            <div className="flex justify-end">
              <button onClick={() => setTxProofPreview(null)} className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-black">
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
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-black">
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
            <input
              required
              placeholder="New password"
              value={resetPwInput}
              onChange={(e) => setResetPwInput(e.target.value)}
              className={`${inputCls} w-full`}
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setResetPwUser(null)} className="px-4 py-2 rounded-xl bg-slate-600/20 text-xs font-bold">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-black">
                Update Password
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Per-Trader Risk Modal */}
      {riskModalUser && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handleSaveUserRisk} className={`border rounded-2xl p-6 max-w-md w-full space-y-4 ${cardBg}`}>
            <h3 className="text-base font-black">User Risk Override — {riskModalUser.name}</h3>
            <label className="flex items-center gap-2 text-xs font-bold">
              <input
                type="checkbox"
                checked={userRiskForm.enabled}
                onChange={(e) => setUserRiskForm({ ...userRiskForm, enabled: e.target.checked })}
              />
              Enable Custom Risk Override for this Trader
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
              <input
                type="checkbox"
                checked={userRiskForm.microPipSniping}
                onChange={(e) => setUserRiskForm({ ...userRiskForm, microPipSniping: e.target.checked })}
              />
              Micro-Pip Sniping
            </label>
            <label className="flex items-center gap-2 text-xs font-bold">
              <input
                type="checkbox"
                checked={userRiskForm.applyToRealOnly}
                onChange={(e) => setUserRiskForm({ ...userRiskForm, applyToRealOnly: e.target.checked })}
              />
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

      {/* Complete User Details Modal */}
      {selectedUserForDetails && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`border rounded-3xl p-6 max-w-lg w-full space-y-4 max-h-[85dvh] overflow-y-auto ${cardBg}`}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black">Trader Profile — {selectedUserForDetails.name}</h3>
              <button onClick={() => setSelectedUserForDetails(null)} className="text-xs font-bold text-slate-400 hover:text-white">✕</button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><span className={subText}>ID:</span> <div className="font-mono">{selectedUserForDetails.id}</div></div>
              <div><span className={subText}>Email:</span> <div>{selectedUserForDetails.email}</div></div>
              <div><span className={subText}>Phone:</span> <div>{selectedUserForDetails.phone || 'N/A'}</div></div>
              <div><span className={subText}>Country:</span> <div>{selectedUserForDetails.country}</div></div>
              <div><span className={subText}>VIP / Leverage:</span> <div>{selectedUserForDetails.vipLevel} • 1:{selectedUserForDetails.leverage}</div></div>
              <div><span className={subText}>KYC Status:</span> <div className="font-bold">{selectedUserForDetails.kycStatus}</div></div>
              <div><span className={subText}>Demo Balance:</span> <div className="font-mono text-sky-400">{formatMoney(selectedUserForDetails.demoBalance).primary}</div></div>
              <div><span className={subText}>Real Balance:</span> <div className="font-mono text-emerald-400 font-bold">{formatMoney(selectedUserForDetails.realBalance).primary}</div></div>
            </div>
            <div className="flex justify-end">
              <button onClick={() => setSelectedUserForDetails(null)} className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-black">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {selectedUserForEdit && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch(`/api/desk/users/${selectedUserForEdit.id}`, {
                method: 'PATCH',
                body: JSON.stringify({
                  name: editUserForm.name,
                  phone: editUserForm.phone,
                  country: editUserForm.country,
                  vipLevel: editUserForm.vipLevel,
                  leverage: Number(editUserForm.leverage),
                }),
              });
              notify(`Updated profile for ${editUserForm.name}`);
              setSelectedUserForEdit(null);
              fetchAdminData();
            }}
            className={`border rounded-3xl p-6 max-w-md w-full space-y-3 ${cardBg}`}
          >
            <h3 className="text-base font-black">Edit Trader — {selectedUserForEdit.email}</h3>
            <input required placeholder="Full Name" value={editUserForm.name} onChange={(e) => setEditUserForm({ ...editUserForm, name: e.target.value })} className={`${inputCls} w-full`} />
            <input placeholder="Phone" value={editUserForm.phone} onChange={(e) => setEditUserForm({ ...editUserForm, phone: e.target.value })} className={`${inputCls} w-full`} />
            <input placeholder="Country" value={editUserForm.country} onChange={(e) => setEditUserForm({ ...editUserForm, country: e.target.value })} className={`${inputCls} w-full`} />
            <div className="grid grid-cols-2 gap-2">
              <select value={editUserForm.vipLevel} onChange={(e) => setEditUserForm({ ...editUserForm, vipLevel: e.target.value })} className={inputCls}>
                <option value="STANDARD">STANDARD</option>
                <option value="PRO">PRO</option>
                <option value="VIP">VIP</option>
              </select>
              <input type="number" min={1} max={5000} value={editUserForm.leverage} onChange={(e) => setEditUserForm({ ...editUserForm, leverage: e.target.value })} className={inputCls} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSelectedUserForEdit(null)} className="px-4 py-2 rounded-xl bg-slate-600/20 text-xs font-bold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-black">Save Changes</button>
            </div>
          </form>
        </div>
      )}

      {/* Trader Trades Drawer Modal */}
      {selectedUserForTrades && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className={`border rounded-3xl p-6 max-w-2xl w-full space-y-4 max-h-[85dvh] overflow-y-auto ${cardBg}`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-black">Trades — {selectedUserForTrades.name}</h3>
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    if (!window.confirm(`Clear ALL trades for ${selectedUserForTrades.email}?`)) return;
                    await apiFetch(`/api/desk/users/${selectedUserForTrades.id}/trades`, { method: 'DELETE' });
                    setUserTradesData({ positions: [], closedTrades: [] });
                    notify('Cleared trader trades.');
                    fetchAdminData();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-400 text-xs font-bold"
                >
                  Clear All Trades
                </button>
                <button onClick={() => setSelectedUserForTrades(null)} className="px-3 py-1.5 rounded-xl bg-slate-600/20 text-xs font-bold">Close</button>
              </div>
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
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    if (!window.confirm(`Clear ALL deposits for ${selectedUserForTransactions.email}?`)) return;
                    await apiFetch(`/api/desk/users/${selectedUserForTransactions.id}/deposits`, { method: 'DELETE' });
                    setUserTxData((prev) => prev.filter((t) => t.type !== 'DEPOSIT'));
                    notify('Cleared trader deposits.');
                    fetchAdminData();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-400 text-xs font-bold"
                >
                  Clear Deposits
                </button>
                <button onClick={() => setSelectedUserForTransactions(null)} className="px-3 py-1.5 rounded-xl bg-slate-600/20 text-xs font-bold">Close</button>
              </div>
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
