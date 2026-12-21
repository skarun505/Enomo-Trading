import React, { useState } from 'react';
import { Building2, Check, Copy, Edit3, X } from 'lucide-react';
import { DepositPaymentSettings } from '../types';

interface ReceivingAccountsCardProps {
  role: 'ADMIN' | 'MANAGER';
  settings: DepositPaymentSettings;
  isLight: boolean;
  cardBg: string;
  subText: string;
  inputCls: string;
  onSave: (updated: DepositPaymentSettings) => Promise<void>;
}

export const ReceivingAccountsCard: React.FC<ReceivingAccountsCardProps> = ({
  role,
  settings,
  isLight,
  cardBg,
  subText,
  inputCls,
  onSave,
}) => {
  const isAdmin = role === 'ADMIN';
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DepositPaymentSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const openModal = () => {
    setDraft({ ...settings });
    setOpen(true);
  };

  const copyField = (val: string, key: string) => {
    navigator.clipboard.writeText(val);
    setCopied(key);
    setTimeout(() => setCopied(null), 1600);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(draft);
      setOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className={`p-4 sm:p-5 rounded-2xl border shadow-sm ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center text-slate-950 font-black shadow-lg ${
                isAdmin
                  ? 'bg-gradient-to-tr from-emerald-400 to-teal-300'
                  : 'bg-gradient-to-tr from-sky-400 to-emerald-400'
              }`}
            >
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-black">Active Client Deposit Receiving Accounts</h3>
                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${
                    isAdmin
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                      : 'bg-sky-500/15 text-sky-400 border-sky-500/30'
                  }`}
                >
                  ● LIVE ON CASHIER
                </span>
              </div>
              <p className={`text-xs ${subText}`}>
                Dynamic Bank Account, UPI ID &amp; Crypto address displayed to traders on deposit.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openModal}
            className={`px-4 py-2 font-black text-xs rounded-xl shadow-md transition flex items-center gap-1.5 self-start sm:self-auto text-slate-950 ${
              isAdmin
                ? 'bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300'
                : 'bg-gradient-to-r from-sky-400 to-emerald-400 hover:from-sky-300 hover:to-emerald-300'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Bank &amp; UPI Details</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-3 text-xs">
          {[
            { label: 'Bank Name', value: settings.bankName, key: 'bank', cls: '' },
            { label: 'Account Number', value: settings.accountNumber, key: 'acc', cls: 'font-mono text-emerald-400' },
            { label: 'IFSC / SWIFT Code', value: settings.ifscOrSwift, key: 'ifsc', cls: 'font-mono text-sky-400' },
            { label: 'Official UPI ID', value: settings.upiId, key: 'upi', cls: 'font-mono text-amber-400' },
          ].map((item) => (
            <div
              key={item.key}
              className={`p-2.5 rounded-xl border ${
                isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#0e121b] border-[#262c3e]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase">{item.label}</span>
                <button
                  type="button"
                  onClick={() => copyField(item.value || '', item.key)}
                  className="text-gray-400 hover:text-white"
                  title="Copy"
                >
                  {copied === item.key ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
              <span className={`font-black mt-0.5 block truncate ${item.cls}`}>{item.value || '—'}</span>
            </div>
          ))}
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
          <form
            onSubmit={handleSubmit}
            className={`border rounded-3xl max-w-2xl w-full max-h-[90dvh] overflow-y-auto shadow-2xl ${cardBg}`}
          >
            <div
              className={`px-5 py-4 border-b flex items-center justify-between sticky top-0 z-10 ${
                isLight ? 'bg-white border-slate-200' : 'bg-[#161a26] border-[#262c3e]'
              }`}
            >
              <div>
                <h3 className="text-sm font-black">Edit Receiving Bank, UPI &amp; Crypto Settings</h3>
                <p className={`text-[11px] ${subText}`}>Changes go live on the Trader Cashier immediately.</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="p-1.5 rounded-xl hover:bg-white/10 text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className={`block text-[11px] mb-1 ${subText}`}>Official UPI ID</label>
                <input value={draft.upiId} onChange={(e) => setDraft({ ...draft, upiId: e.target.value })} className={`${inputCls} w-full`} />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${subText}`}>UPI Display Name</label>
                <input value={draft.upiName} onChange={(e) => setDraft({ ...draft, upiName: e.target.value })} className={`${inputCls} w-full`} />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${subText}`}>Bank Name</label>
                <input value={draft.bankName} onChange={(e) => setDraft({ ...draft, bankName: e.target.value })} className={`${inputCls} w-full`} />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${subText}`}>Account Holder Name</label>
                <input value={draft.accountHolderName} onChange={(e) => setDraft({ ...draft, accountHolderName: e.target.value })} className={`${inputCls} w-full`} />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${subText}`}>Account Number</label>
                <input value={draft.accountNumber} onChange={(e) => setDraft({ ...draft, accountNumber: e.target.value })} className={`${inputCls} w-full font-mono`} />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${subText}`}>IFSC / SWIFT Code</label>
                <input value={draft.ifscOrSwift} onChange={(e) => setDraft({ ...draft, ifscOrSwift: e.target.value })} className={`${inputCls} w-full font-mono`} />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${subText}`}>Account Type</label>
                <input value={draft.accountType} onChange={(e) => setDraft({ ...draft, accountType: e.target.value })} className={`${inputCls} w-full`} />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${subText}`}>USDT TRC20 Address (&gt;₹1L)</label>
                <input value={draft.cryptoTrc20Address || ''} onChange={(e) => setDraft({ ...draft, cryptoTrc20Address: e.target.value })} className={`${inputCls} w-full font-mono`} />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${subText}`}>Min Deposit (USD)</label>
                <input type="number" value={draft.minDepositUSD} onChange={(e) => setDraft({ ...draft, minDepositUSD: Number(e.target.value) })} className={`${inputCls} w-full`} />
              </div>
              <div>
                <label className={`block text-[11px] mb-1 ${subText}`}>Min Withdrawal (USD)</label>
                <input type="number" value={draft.minWithdrawalUSD ?? 10} onChange={(e) => setDraft({ ...draft, minWithdrawalUSD: Number(e.target.value) })} className={`${inputCls} w-full`} />
              </div>
              <div className="sm:col-span-2">
                <label className={`block text-[11px] mb-1 ${subText}`}>Transfer Instructions</label>
                <input value={draft.instructions} onChange={(e) => setDraft({ ...draft, instructions: e.target.value })} className={`${inputCls} w-full`} />
              </div>
            </div>

            <div className="px-5 pb-5 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="px-4 py-2.5 rounded-xl bg-slate-600/20 text-xs font-bold">
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className={`px-5 py-2.5 rounded-xl text-black text-xs font-black disabled:opacity-50 ${
                  isAdmin ? 'bg-emerald-500 hover:bg-emerald-400' : 'bg-sky-500 hover:bg-sky-400'
                }`}
              >
                {saving ? 'Saving...' : 'Save Payment Settings'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
