import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  LayoutGrid,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Table2,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react';
import { UserAccount } from '../types';

export type TraderFilter = 'ALL' | 'VERIFIED' | 'PENDING' | 'UNVERIFIED' | 'FROZEN' | 'CRYPTO';

interface TradersKycSectionProps {
  role: 'ADMIN' | 'MANAGER';
  users: UserAccount[];
  isLight: boolean;
  cardBg: string;
  subText: string;
  inputCls: string;
  formatMoney: (usd: number) => { primary: string; secondary: string };
  showCreateUser: boolean;
  onToggleCreateUser: () => void;
  createUserForm?: React.ReactNode;
  onOpenKyc: (u: UserAccount) => void;
  onToggleKyc?: (u: UserAccount) => void;
  onToggleFreeze: (u: UserAccount) => void;
  onToggleCrypto: (u: UserAccount) => void;
  onOpenDetails: (u: UserAccount) => void;
  onOpenEdit: (u: UserAccount) => void;
  onOpenSetBalances: (u: UserAccount) => void;
  onAdjustReal?: (u: UserAccount) => void;
  onResetDemo?: (u: UserAccount) => void;
  onOpenTrades: (u: UserAccount) => void;
  onOpenTxns: (u: UserAccount) => void;
  onOpenRisk: (u: UserAccount) => void;
  onOpenResetPw: (u: UserAccount) => void;
  onDeleteUser?: (u: UserAccount) => void;
}

export const TradersKycSection: React.FC<TradersKycSectionProps> = ({
  role,
  users,
  isLight,
  cardBg,
  subText,
  inputCls,
  formatMoney,
  onToggleCreateUser,
  createUserForm,
  onOpenKyc,
  onToggleKyc,
  onToggleFreeze,
  onToggleCrypto,
  onOpenDetails,
  onOpenEdit,
  onOpenSetBalances,
  onAdjustReal,
  onResetDemo,
  onOpenTrades,
  onOpenTxns,
  onOpenRisk,
  onOpenResetPw,
  onDeleteUser,
}) => {
  const isAdmin = role === 'ADMIN';
  const accentBtn = isAdmin
    ? 'bg-emerald-500 hover:bg-emerald-400 text-black'
    : 'bg-sky-500 hover:bg-sky-400 text-black';
  const hoverRow = isLight
    ? 'even:bg-slate-50/70 hover:bg-emerald-50/60'
    : isAdmin
    ? 'even:bg-white/[0.02] hover:bg-emerald-500/[0.05]'
    : 'even:bg-white/[0.02] hover:bg-sky-500/[0.05]';

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<TraderFilter>('ALL');
  const [viewMode, setViewMode] = useState<'TABLE' | 'CARDS'>('CARDS');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyVal = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const counts = {
    ALL: users.length,
    VERIFIED: users.filter((u) => u.kycStatus === 'VERIFIED').length,
    PENDING: users.filter((u) => u.kycStatus === 'PENDING').length,
    UNVERIFIED: users.filter((u) => u.kycStatus === 'UNVERIFIED' || u.kycStatus === 'REJECTED').length,
    FROZEN: users.filter((u) => u.isFrozen).length,
    CRYPTO: users.filter((u) => u.cryptoEnabled).length,
  };

  const filtered = users.filter((u) => {
    if (filter === 'VERIFIED' && u.kycStatus !== 'VERIFIED') return false;
    if (filter === 'PENDING' && u.kycStatus !== 'PENDING') return false;
    if (filter === 'UNVERIFIED' && u.kycStatus !== 'UNVERIFIED' && u.kycStatus !== 'REJECTED') return false;
    if (filter === 'FROZEN' && !u.isFrozen) return false;
    if (filter === 'CRYPTO' && !u.cryptoEnabled) return false;

    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.id.toLowerCase().includes(q) ||
      (u.country || '').toLowerCase().includes(q) ||
      (u.phone || '').toLowerCase().includes(q) ||
      (u.kycDocNumber || '').toLowerCase().includes(q)
    );
  });

  const exportCsv = () => {
    const header = [
      'ID',
      'Name',
      'Email',
      'Country',
      'Phone',
      'VIP',
      'Leverage',
      'KYC Status',
      'Doc Type',
      'Doc Number',
      'Demo USD',
      'Real USD',
      'Locked Bonus USD',
      'Status',
      'Crypto >1L',
    ];
    const rows = filtered.map((u) => [
      u.id,
      `"${(u.name || '').replace(/"/g, '""')}"`,
      u.email,
      `"${(u.country || '').replace(/"/g, '""')}"`,
      u.phone || '',
      u.vipLevel,
      `1:${u.leverage}`,
      u.kycStatus,
      u.kycDocType || '',
      u.kycDocNumber || '',
      u.demoBalance.toFixed(2),
      u.realBalance.toFixed(2),
      (u.lockedBonusBalance || 0).toFixed(2),
      u.isFrozen ? 'FROZEN' : 'ACTIVE',
      u.cryptoEnabled ? 'ON' : 'OFF',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `enomo_traders_kyc_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const progressBar = (done = 0, req = 0, barColor: string) => {
    const pct = req > 0 ? Math.min(100, Math.round((done / req) * 100)) : 100;
    return (
      <div className="w-full h-1.5 rounded-full bg-black/30 overflow-hidden mt-0.5">
        <div className={`h-full ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Compliance & Account Filter Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {[
          { id: 'ALL', label: 'All Traders', count: counts.ALL, icon: Users, tone: 'slate' },
          { id: 'PENDING', label: 'Pending KYC', count: counts.PENDING, icon: ShieldAlert, tone: 'amber' },
          { id: 'VERIFIED', label: 'KYC Verified', count: counts.VERIFIED, icon: CheckCircle2, tone: 'emerald' },
          { id: 'UNVERIFIED', label: 'Unverified / Rej', count: counts.UNVERIFIED, icon: ShieldCheck, tone: 'slate' },
          { id: 'FROZEN', label: 'Frozen Accounts', count: counts.FROZEN, icon: Lock, tone: 'rose' },
          { id: 'CRYPTO', label: 'Crypto >₹1L ON', count: counts.CRYPTO, icon: Unlock, tone: 'sky' },
        ].map((pill) => {
          const Icon = pill.icon;
          const active = filter === pill.id;
          const alertHighlight = pill.id === 'PENDING' && pill.count > 0 && !active;
          return (
            <button
              key={pill.id}
              onClick={() => setFilter(pill.id as TraderFilter)}
              className={`p-3 rounded-xl border text-left transition ${
                active
                  ? isAdmin
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                    : 'border-sky-500 bg-sky-500/15 text-sky-400'
                  : alertHighlight
                  ? 'border-amber-500/50 bg-amber-500/10 text-amber-400'
                  : cardBg
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-bold uppercase opacity-80">
                <span>{pill.label}</span>
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div className="text-lg font-black font-mono mt-1">{pill.count}</div>
            </button>
          );
        })}
      </div>

      {/* Professional Header & Toolbar */}
      <div className={`border rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 ${cardBg}`}>
        <div>
          <h3 className="text-sm font-black">Trader Accounts, Balance Controls &amp; KYC Compliance Desk</h3>
          <p className={`text-[11px] mt-0.5 ${subText}`}>
            Verify identity documents, inspect 1x/3x turnover progress, configure leverage &amp; risk, and manage account access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone, country, ID..."
              className={`${inputCls} pl-8 w-full sm:w-72`}
            />
          </div>
          <div className="hidden lg:inline-flex rounded-xl border border-slate-500/30 p-0.5 text-[11px] font-bold">
            <button
              onClick={() => setViewMode('TABLE')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition ${
                viewMode === 'TABLE' ? accentBtn : 'text-gray-400 hover:text-white'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" /> Table
            </button>
            <button
              onClick={() => setViewMode('CARDS')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition ${
                viewMode === 'CARDS' ? accentBtn : 'text-gray-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Cards
            </button>
          </div>
          <button
            onClick={exportCsv}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-500/30 text-xs font-bold hover:bg-white/5 transition"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            onClick={onToggleCreateUser}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black transition ${accentBtn}`}
          >
            <Plus className="w-4 h-4" /> {isAdmin ? 'Create Account' : 'Create Trader'}
          </button>
        </div>
      </div>

      {createUserForm}

      {filtered.length === 0 ? (
        <div className={`border rounded-2xl p-10 text-center space-y-3 ${cardBg}`}>
          <div className="text-sm font-bold">No traders match your current filter</div>
          <p className={`text-xs ${subText}`}>
            Try clearing your search query or switching back to All Traders.
          </p>
          <button
            onClick={() => {
              setSearch('');
              setFilter('ALL');
            }}
            className={`px-4 py-2 rounded-xl text-xs font-black ${accentBtn}`}
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          {/* Card View (always on mobile <lg, or when viewMode === 'CARDS' on desktop) */}
          <div className={viewMode === 'CARDS' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3' : 'lg:hidden space-y-3'}>
            {filtered.map((u) => (
              <div key={u.id} className={`border rounded-2xl p-4 space-y-3 ${cardBg}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm">{u.name}</div>
                    <div className={`text-[11px] flex items-center gap-1 ${subText}`}>
                      <span>{u.email}</span>
                      <button type="button" onClick={() => copyVal(u.email, `em_${u.id}`)} title="Copy Email" className="opacity-70 hover:opacity-100">
                        {copiedKey === `em_${u.id}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                    <div className="text-[10px] font-mono text-gray-500 flex items-center gap-1 flex-wrap">
                      <span>{u.country || 'International'} {u.phone ? `• ${u.phone}` : ''} • {u.id}</span>
                      <button type="button" onClick={() => copyVal(u.id, `id_${u.id}`)} title="Copy ID" className="opacity-70 hover:opacity-100">
                        {copiedKey === `id_${u.id}` ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : <Copy className="w-2.5 h-2.5" />}
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-400">
                      {u.vipLevel} • 1:{u.leverage}
                    </span>
                    <button
                      onClick={() => onOpenKyc(u)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        u.kycStatus === 'VERIFIED'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : u.kycStatus === 'PENDING'
                          ? 'bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/40'
                          : 'bg-slate-500/20 text-slate-400'
                      }`}
                    >
                      KYC: {u.kycStatus}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="p-2 rounded-xl bg-black/20">
                    <div className="text-[10px] text-sky-400">Demo Balance</div>
                    <div className="font-bold">{formatMoney(u.demoBalance).primary}</div>
                  </div>
                  <div className="p-2 rounded-xl bg-black/20">
                    <div className="text-[10px] text-emerald-400">Real Balance</div>
                    <div className="font-bold">{formatMoney(u.realBalance).primary}</div>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  <button onClick={() => onOpenDetails(u)} className="py-1.5 rounded-lg bg-slate-500/15 text-slate-300 text-[10px] font-bold">Details</button>
                  <button onClick={() => onOpenEdit(u)} className="py-1.5 rounded-lg bg-indigo-500/15 text-indigo-400 text-[10px] font-bold">Edit</button>
                  <button onClick={() => onOpenSetBalances(u)} className="py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">Set $</button>
                  <button onClick={() => onOpenTrades(u)} className="py-1.5 rounded-lg bg-cyan-500/15 text-cyan-400 text-[10px] font-bold">Trades</button>
                  <button onClick={() => onOpenTxns(u)} className="py-1.5 rounded-lg bg-teal-500/15 text-teal-400 text-[10px] font-bold">Txns</button>
                  <button onClick={() => onOpenRisk(u)} className="py-1.5 rounded-lg bg-amber-500/15 text-amber-400 text-[10px] font-bold">Risk</button>
                  <button onClick={() => onOpenResetPw(u)} className="py-1.5 rounded-lg bg-purple-500/15 text-purple-400 text-[10px] font-bold">Reset PW</button>
                  {onDeleteUser && u.role !== 'ADMIN' && (
                    <button onClick={() => onDeleteUser(u)} className="py-1.5 rounded-lg bg-rose-500/15 text-rose-400 text-[10px] font-bold">Delete</button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Bordered Table (hidden lg:block when viewMode === 'TABLE') */}
          {viewMode === 'TABLE' && (
          <div className={`hidden lg:block border rounded-2xl overflow-hidden ${cardBg}`}>
            <div className="overflow-x-auto">
              <table
                className={`w-full text-left text-xs border-collapse [&_th]:border [&_td]:border ${
                  isLight ? '[&_th]:border-slate-200 [&_td]:border-slate-200' : '[&_th]:border-[#262c3e] [&_td]:border-[#262c3e]'
                }`}
              >
                <thead className={`text-[11px] uppercase ${isLight ? 'bg-slate-100 text-slate-600' : 'bg-[#121622] text-gray-300'}`}>
                  <tr>
                    <th className="p-3">Trader Identity</th>
                    <th className="p-3">KYC &amp; Documents</th>
                    <th className="p-3">Demo / Real Balances</th>
                    <th className="p-3">Turnover (1x / 3x)</th>
                    <th className="p-3">Account Controls</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => (
                    <tr key={u.id} className={hoverRow}>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <span className="font-bold">{u.name}</span>
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[9px] font-black">
                            {u.vipLevel}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-400 text-[9px] font-mono font-bold">
                            1:{u.leverage}
                          </span>
                        </div>
                        <div className={`text-[11px] flex items-center gap-1 ${subText}`}>
                          <span>{u.email}</span>
                          <button type="button" onClick={() => copyVal(u.email, `tem_${u.id}`)} title="Copy Email" className="opacity-70 hover:opacity-100">
                            {copiedKey === `tem_${u.id}` ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </div>
                        <div className="text-[10px] font-mono text-gray-500 mt-0.5">
                          {u.country || 'International'} {u.phone ? `• ${u.phone}` : ''} • Joined {new Date(u.createdAt).toLocaleDateString()}
                        </div>
                      </td>

                      <td className="p-3 space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => onOpenKyc(u)}
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black transition ${
                              u.kycStatus === 'VERIFIED'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : u.kycStatus === 'PENDING'
                                ? 'bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/40 animate-pulse'
                                : 'bg-slate-500/20 text-slate-400'
                            }`}
                          >
                            {u.kycStatus}
                          </button>
                          <button
                            onClick={() => onOpenKyc(u)}
                            className="text-[10px] font-bold text-sky-400 hover:underline"
                          >
                            Review
                          </button>
                          {onToggleKyc && (
                            <button
                              onClick={() => onToggleKyc(u)}
                              className="text-[10px] font-bold text-emerald-400 hover:underline"
                              title="Instant Manual KYC Toggle"
                            >
                              • {u.kycStatus === 'VERIFIED' ? 'Unverify' : 'Verify'}
                            </button>
                          )}
                        </div>
                        <div className={`text-[10px] font-mono ${subText}`}>
                          {u.kycDocType ? `${u.kycDocType}: ${u.kycDocNumber || '—'}` : 'No document submitted'}
                        </div>
                      </td>

                      <td className="p-3 font-mono">
                        <div className="text-sky-400">Demo: {formatMoney(u.demoBalance).primary}</div>
                        <div className="text-emerald-400 font-bold">Real: {formatMoney(u.realBalance).primary}</div>
                        <div className={`text-[10px] ${subText}`}>{formatMoney(u.realBalance).secondary}</div>
                        {(u.lockedBonusBalance || 0) > 0 && (
                          <div className="text-[10px] text-amber-400">
                            Locked Bonus: {formatMoney(u.lockedBonusBalance || 0).primary}
                          </div>
                        )}
                      </td>

                      <td className="p-3 font-mono text-[10px] min-w-[160px]">
                        <div>
                          <div className="flex justify-between">
                            <span>1x Dep:</span>
                            <span>${(u.completedDepositTurnover || 0).toFixed(0)} / ${(u.requiredDepositTurnover || 0).toFixed(0)}</span>
                          </div>
                          {progressBar(u.completedDepositTurnover, u.requiredDepositTurnover, 'bg-emerald-500')}
                        </div>
                        <div className="mt-1.5 text-amber-400">
                          <div className="flex justify-between">
                            <span>3x Bon:</span>
                            <span>${(u.completedBonusTurnover || 0).toFixed(0)} / ${(u.requiredBonusTurnover || 0).toFixed(0)}</span>
                          </div>
                          {progressBar(u.completedBonusTurnover, u.requiredBonusTurnover, 'bg-amber-500')}
                        </div>
                      </td>

                      <td className="p-3 space-y-1">
                        <button
                          onClick={() => onToggleFreeze(u)}
                          className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                            u.isFrozen ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/15 text-emerald-400'
                          }`}
                        >
                          {u.isFrozen ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                          {u.isFrozen ? 'Frozen' : 'Active'}
                        </button>
                        <button
                          onClick={() => onToggleCrypto(u)}
                          className={`block px-2 py-0.5 rounded text-[10px] font-bold ${
                            u.cryptoEnabled ? 'bg-sky-500/20 text-sky-400' : 'bg-slate-600/20 text-slate-400'
                          }`}
                        >
                          Crypto &gt;₹1L: {u.cryptoEnabled ? 'ON' : 'OFF'}
                        </button>
                      </td>

                      <td className="p-3 text-right">
                        <div className="flex flex-wrap justify-end gap-1">
                          <button onClick={() => onOpenDetails(u)} className="px-2 py-1 rounded-lg bg-slate-500/15 text-slate-300 text-[10px] font-bold hover:bg-slate-500/25">Details</button>
                          <button onClick={() => onOpenEdit(u)} className="px-2 py-1 rounded-lg bg-indigo-500/15 text-indigo-400 text-[10px] font-bold hover:bg-indigo-500/25">Edit</button>
                          <button onClick={() => onOpenTrades(u)} className="px-2 py-1 rounded-lg bg-cyan-500/15 text-cyan-400 text-[10px] font-bold hover:bg-cyan-500/25">Trades</button>
                          <button onClick={() => onOpenTxns(u)} className="px-2 py-1 rounded-lg bg-teal-500/15 text-teal-400 text-[10px] font-bold hover:bg-teal-500/25">Txns</button>
                          <button onClick={() => onOpenSetBalances(u)} className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 text-[10px] font-bold hover:bg-emerald-500/25">Set $</button>
                          {onAdjustReal && (
                            <button onClick={() => onAdjustReal(u)} className="px-2 py-1 rounded-lg bg-sky-500/15 text-sky-400 text-[10px] font-bold hover:bg-sky-500/25">Adj Real</button>
                          )}
                          {onResetDemo && (
                            <button onClick={() => onResetDemo(u)} className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 text-[10px] font-bold hover:bg-emerald-500/25">Reset Demo</button>
                          )}
                          <button onClick={() => onOpenRisk(u)} className="px-2 py-1 rounded-lg bg-amber-500/15 text-amber-400 text-[10px] font-bold hover:bg-amber-500/25">Risk</button>
                          <button onClick={() => onOpenResetPw(u)} className="px-2 py-1 rounded-lg bg-purple-500/15 text-purple-400 text-[10px] font-bold hover:bg-purple-500/25">
                            <KeyRound className="w-3 h-3 inline mr-0.5" />Reset
                          </button>
                          {onDeleteUser && u.role !== 'ADMIN' && (
                            <button onClick={() => onDeleteUser(u)} className="px-2 py-1 rounded-lg bg-rose-500/15 text-rose-400 text-[10px] font-bold hover:bg-rose-500/25">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          )}
        </>
      )}
    </div>
  );
};
