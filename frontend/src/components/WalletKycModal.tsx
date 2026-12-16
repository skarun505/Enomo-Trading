import React, { useEffect, useState } from 'react';
import { X, Wallet, ShieldCheck, RefreshCw, ArrowDownLeft, ArrowUpRight, Sliders } from 'lucide-react';
import { DepositPaymentSettings, Transaction, UserAccount } from '../types';
import { apiFetch } from '../utils/api';

interface WalletKycModalProps {
  user: UserAccount;
  onClose: () => void;
  onUpdated: () => void;
}

export const WalletKycModal: React.FC<WalletKycModalProps> = ({ user, onClose, onUpdated }) => {
  const [tab, setTab] = useState<'ACCOUNTS' | 'DEPOSIT' | 'WITHDRAW' | 'KYC' | 'HISTORY'>('ACCOUNTS');
  const [paymentSettings, setPaymentSettings] = useState<DepositPaymentSettings | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Deposit form
  const [depAmount, setDepAmount] = useState('250');
  const [depMethod, setDepMethod] = useState('Bank Wire / IMPS');
  const [utrRef, setUtrRef] = useState('');
  const [promoCode, setPromoCode] = useState('');

  // Withdraw form
  const [wdAmount, setWdAmount] = useState('100');
  const [wdMethod, setWdMethod] = useState('Bank Wire');
  const [wdDest, setWdDest] = useState('');

  // KYC form
  const [docType, setDocType] = useState(user.kycDocType || 'Passport');
  const [docNumber, setDocNumber] = useState(user.kycDocNumber || '');

  const loadWalletData = async () => {
    try {
      const [ps, tx] = await Promise.all([
        apiFetch<{ paymentSettings: DepositPaymentSettings }>('/api/wallet/payment-settings'),
        apiFetch<{ transactions: Transaction[] }>('/api/wallet/transactions'),
      ]);
      setPaymentSettings(ps.paymentSettings);
      setTransactions(tx.transactions);
    } catch {}
  };

  useEffect(() => {
    loadWalletData();
  }, []);

  const handleModeSwitch = async (mode: 'DEMO' | 'REAL') => {
    setMsg(null);
    try {
      await apiFetch('/api/account/mode', {
        method: 'POST',
        body: JSON.stringify({ mode }),
      });
      setMsg({ type: 'ok', text: `Switched active account to ${mode}.` });
      onUpdated();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message });
    }
  };

  const handleLeverageChange = async (lev: number) => {
    setMsg(null);
    try {
      await apiFetch('/api/account/leverage', {
        method: 'POST',
        body: JSON.stringify({ leverage: lev }),
      });
      setMsg({ type: 'ok', text: `Account leverage updated to 1:${lev}.` });
      onUpdated();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message });
    }
  };

  const handleDemoReset = async () => {
    setMsg(null);
    try {
      await apiFetch('/api/account/demo-reset', {
        method: 'POST',
        body: JSON.stringify({ amount: 10000 }),
      });
      setMsg({ type: 'ok', text: 'Demo balance reset to $10,000.00.' });
      onUpdated();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message });
    }
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch('/api/wallet/deposit', {
        method: 'POST',
        body: JSON.stringify({
          amountUSD: Number(depAmount),
          method: depMethod,
          utrRef,
          promoCode: promoCode || undefined,
        }),
      });
      setUtrRef('');
      setPromoCode('');
      setMsg({ type: 'ok', text: 'Deposit request submitted! Desk Manager will review & credit your Live account.' });
      loadWalletData();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message });
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch('/api/wallet/withdraw', {
        method: 'POST',
        body: JSON.stringify({
          amountUSD: Number(wdAmount),
          method: wdMethod,
          destination: wdDest,
        }),
      });
      setWdDest('');
      setMsg({ type: 'ok', text: 'Withdrawal request submitted for Desk approval.' });
      loadWalletData();
      onUpdated();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message });
    }
  };

  const handleKycSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch('/api/kyc/submit', {
        method: 'POST',
        body: JSON.stringify({ docType, docNumber }),
      });
      setMsg({ type: 'ok', text: 'KYC submitted! Desk Manager can now review and approve it.' });
      onUpdated();
    } catch (e: any) {
      setMsg({ type: 'err', text: e.message });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-3xl w-full max-h-[90vh] bg-[#111622] border border-[#1f293d] rounded-2xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#1f293d] flex items-center justify-between bg-[#151b29]">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-5 h-5 text-blue-400" />
            <div>
              <h2 className="text-base font-bold text-white">Trader&apos;s Room &amp; Cashier</h2>
              <p className="text-xs text-slate-400">
                {user.name} • VIP Tier: <span className="text-amber-400 font-semibold">{user.vipLevel}</span> • KYC:{' '}
                <span
                  className={`font-semibold ${
                    user.kycStatus === 'VERIFIED'
                      ? 'text-emerald-400'
                      : user.kycStatus === 'PENDING'
                      ? 'text-amber-400'
                      : 'text-rose-400'
                  }`}
                >
                  {user.kycStatus}
                </span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#1f293d]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 border-b border-[#1f293d] flex gap-2 overflow-x-auto bg-[#0e131d]">
          {[
            { id: 'ACCOUNTS', label: 'Trading Accounts', icon: Sliders },
            { id: 'DEPOSIT', label: 'Deposit Funds', icon: ArrowDownLeft },
            { id: 'WITHDRAW', label: 'Withdraw Funds', icon: ArrowUpRight },
            { id: 'KYC', label: 'KYC Verification', icon: ShieldCheck },
            { id: 'HISTORY', label: 'Transactions', icon: Wallet },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id as any);
                setMsg(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition whitespace-nowrap ${
                tab === t.id
                  ? 'border-blue-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {msg && (
            <div
              className={`p-3 rounded-xl text-xs border ${
                msg.type === 'ok'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              {msg.text}
            </div>
          )}

          {tab === 'ACCOUNTS' && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div
                  className={`p-4 rounded-xl border ${
                    user.activeMode === 'DEMO'
                      ? 'bg-blue-500/10 border-blue-500'
                      : 'bg-[#161d2b] border-[#222d44]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-blue-400">DEMO ACCOUNT (Virtual)</span>
                    {user.activeMode === 'DEMO' && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-blue-600 text-white font-semibold">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <div className="text-2xl font-mono font-bold text-white mb-3">
                    ${user.demoBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </div>
                  <div className="flex gap-2">
                    {user.activeMode !== 'DEMO' && (
                      <button
                        onClick={() => handleModeSwitch('DEMO')}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
                      >
                        Switch to Demo
                      </button>
                    )}
                    <button
                      onClick={handleDemoReset}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1f293d] hover:bg-[#2a3854] text-xs font-medium text-slate-200"
                    >
                      <RefreshCw className="w-3 h-3" /> Reset to $10,000
                    </button>
                  </div>
                </div>

                <div
                  className={`p-4 rounded-xl border ${
                    user.activeMode === 'REAL'
                      ? 'bg-emerald-500/10 border-emerald-500'
                      : 'bg-[#161d2b] border-[#222d44]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-emerald-400">LIVE ACCOUNT (Real)</span>
                    {user.activeMode === 'REAL' && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-600 text-white font-semibold">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <div className="text-2xl font-mono font-bold text-white mb-3">
                    ${user.realBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </div>
                  {user.activeMode !== 'REAL' && (
                    <button
                      onClick={() => handleModeSwitch('REAL')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                    >
                      Switch to Live
                    </button>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#161d2b] border border-[#222d44]">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h4 className="text-xs font-bold text-white">Account Leverage Setting</h4>
                    <p className="text-[11px] text-slate-400">
                      Higher leverage lowers required margin per trade, but increases risk.
                    </p>
                  </div>
                  <span className="text-sm font-bold text-blue-400">1:{user.leverage}</span>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {[10, 20, 30, 50, 100, 200].map((lev) => (
                    <button
                      key={lev}
                      onClick={() => handleLeverageChange(lev)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                        user.leverage === lev
                          ? 'bg-blue-600 border-blue-500 text-white'
                          : 'bg-[#0b0e14] border-[#243047] text-slate-300 hover:text-white'
                      }`}
                    >
                      1:{lev}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'DEPOSIT' && (
            <div className="grid md:grid-cols-2 gap-4">
              {paymentSettings && (
                <div className="p-4 rounded-xl bg-[#161d2b] border border-[#222d44] space-y-2 text-xs">
                  <h4 className="font-bold text-white text-sm">Official Settlement Details</h4>
                  <div className="space-y-1 text-slate-300">
                    <div>
                      <span className="text-slate-500">Bank:</span> {paymentSettings.bankName}
                    </div>
                    <div>
                      <span className="text-slate-500">Holder:</span> {paymentSettings.accountHolderName}
                    </div>
                    <div>
                      <span className="text-slate-500">Account #:</span>{' '}
                      <span className="font-mono text-white">{paymentSettings.accountNumber}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">SWIFT / IFSC:</span>{' '}
                      <span className="font-mono text-white">{paymentSettings.ifscOrSwift}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">UPI ID:</span>{' '}
                      <span className="font-mono text-blue-300">{paymentSettings.upiId}</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400 whitespace-pre-line pt-2 border-t border-[#222d44]">
                    {paymentSettings.instructions}
                  </p>
                </div>
              )}

              <form onSubmit={handleDeposit} className="space-y-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Amount (USD)</label>
                  <input
                    type="number"
                    min={paymentSettings?.minDepositUSD ?? 50}
                    required
                    value={depAmount}
                    onChange={(e) => setDepAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Payment Method</label>
                  <select
                    value={depMethod}
                    onChange={(e) => setDepMethod(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-sm text-white"
                  >
                    <option>Bank Wire / IMPS</option>
                    <option>UPI Instant Transfer</option>
                    <option>USDT (TRC20)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">UTR / Reference Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 429100882311"
                    value={utrRef}
                    onChange={(e) => setUtrRef(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Promo Code (Optional — try WELCOME25)</label>
                  <input
                    type="text"
                    placeholder="WELCOME25"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-sm text-white uppercase"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-bold text-white"
                >
                  Submit Deposit Request
                </button>
              </form>
            </div>
          )}

          {tab === 'WITHDRAW' && (
            <form onSubmit={handleWithdraw} className="max-w-md space-y-3">
              <div className="text-xs text-slate-400">
                Available Live Balance:{' '}
                <strong className="text-white">${user.realBalance.toFixed(2)}</strong>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Amount (USD)</label>
                <input
                  type="number"
                  min={10}
                  required
                  value={wdAmount}
                  onChange={(e) => setWdAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Method</label>
                <select
                  value={wdMethod}
                  onChange={(e) => setWdMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-sm text-white"
                >
                  <option>Bank Wire</option>
                  <option>UPI</option>
                  <option>USDT (TRC20)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Beneficiary Account / Wallet</label>
                <input
                  type="text"
                  required
                  placeholder="Account number / UPI / Wallet address"
                  value={wdDest}
                  onChange={(e) => setWdDest(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-sm text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-bold text-white"
              >
                Request Withdrawal
              </button>
            </form>
          )}

          {tab === 'KYC' && (
            <form onSubmit={handleKycSubmit} className="max-w-md space-y-3">
              <div className="p-3 rounded-xl bg-[#161d2b] border border-[#222d44] text-xs text-slate-300">
                Current KYC Status:{' '}
                <strong className="text-white">{user.kycStatus}</strong>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Document Type</label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-sm text-white"
                >
                  <option>Passport</option>
                  <option>National ID</option>
                  <option>Driving License</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Document Number</label>
                <input
                  type="text"
                  required
                  placeholder="Enter ID / Passport number"
                  value={docNumber}
                  onChange={(e) => setDocNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-sm text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-bold text-white"
              >
                Submit KYC for Desk Approval
              </button>
            </form>
          )}

          {tab === 'HISTORY' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] text-slate-400 border-b border-[#1f293d]">
                  <tr>
                    <th className="py-2">ID</th>
                    <th className="py-2">Type</th>
                    <th className="py-2">Amount</th>
                    <th className="py-2">Method / Ref</th>
                    <th className="py-2">Status</th>
                    <th className="py-2 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a2234]">
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-500">
                        No transactions yet.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-2 font-mono text-slate-400">{tx.id}</td>
                        <td className="py-2 font-semibold text-white">{tx.type}</td>
                        <td className="py-2 font-mono">
                          ${tx.amountUSD.toFixed(2)}
                          {tx.bonusUSD ? (
                            <span className="text-[10px] text-emerald-400 ml-1">
                              (+${tx.bonusUSD} bonus)
                            </span>
                          ) : null}
                        </td>
                        <td className="py-2 text-slate-300">
                          {tx.method} {tx.utrRef ? `• ${tx.utrRef}` : ''}
                        </td>
                        <td className="py-2">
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
                        <td className="py-2 text-right text-slate-400">
                          {new Date(tx.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
