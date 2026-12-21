import React, { useState } from 'react';
import { X } from 'lucide-react';
import { UserAccount } from '../types';

interface SetBalanceModalProps {
  role: 'ADMIN' | 'MANAGER';
  user: UserAccount;
  isLight: boolean;
  cardBg: string;
  subText: string;
  inputCls: string;
  formatMoney: (usd: number) => { primary: string; secondary: string };
  onClose: () => void;
  onSave: (demoBalance: number, realBalance: number) => Promise<void>;
}

export const SetBalanceModal: React.FC<SetBalanceModalProps> = ({
  role,
  user,
  isLight,
  cardBg,
  subText,
  inputCls,
  formatMoney,
  onClose,
  onSave,
}) => {
  const isAdmin = role === 'ADMIN';
  const [demo, setDemo] = useState(String(user.demoBalance));
  const [real, setReal] = useState(String(user.realBalance));
  const [saving, setSaving] = useState(false);

  const nudge = (target: 'DEMO' | 'REAL', delta: number | 'ZERO') => {
    if (target === 'REAL') {
      setReal(delta === 'ZERO' ? '0' : String(Math.max(0, Number(((Number(real) || 0) + delta).toFixed(2)))));
    } else {
      setDemo(delta === 'ZERO' ? '0' : String(Math.max(0, Number(((Number(demo) || 0) + delta).toFixed(2)))));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(Math.max(0, Number(demo) || 0), Math.max(0, Number(real) || 0));
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <form onSubmit={handleSubmit} className={`border rounded-3xl max-w-md w-full max-h-[90dvh] overflow-y-auto shadow-2xl ${cardBg}`}>
        <div
          className={`px-5 py-4 border-b flex items-center justify-between sticky top-0 ${
            isLight ? 'bg-white border-slate-200' : 'bg-[#161a26] border-[#262c3e]'
          }`}
        >
          <div>
            <h3 className="text-sm font-black">Set Balances — {user.name}</h3>
            <p className={`text-[11px] font-mono ${subText}`}>{user.email}</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl hover:bg-white/10 text-gray-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Real Balance */}
          <div className="p-3.5 rounded-2xl bg-black/20 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-bold text-emerald-400">Real Balance (USD)</span>
              <span className="font-mono text-[11px] text-gray-300">{formatMoney(Number(real) || 0).primary}</span>
            </div>
            <input
              type="number"
              step="0.01"
              min={0}
              value={real}
              onChange={(e) => setReal(e.target.value)}
              className={`${inputCls} w-full font-mono text-sm font-bold`}
            />
            <div className="flex flex-wrap gap-1.5">
              {[100, 500, 1000, -100].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => nudge('REAL', d)}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-emerald-500/20 text-[10px] font-mono font-bold"
                >
                  {d > 0 ? `+$${d}` : `-$${Math.abs(d)}`}
                </button>
              ))}
              <button
                type="button"
                onClick={() => nudge('REAL', 'ZERO')}
                className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 text-[10px] font-bold"
              >
                Zero
              </button>
            </div>
          </div>

          {/* Demo Balance */}
          <div className="p-3.5 rounded-2xl bg-black/20 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-bold text-sky-400">Demo Balance (USD)</span>
              <span className="font-mono text-[11px] text-gray-300">{formatMoney(Number(demo) || 0).primary}</span>
            </div>
            <input
              type="number"
              step="0.01"
              min={0}
              value={demo}
              onChange={(e) => setDemo(e.target.value)}
              className={`${inputCls} w-full font-mono text-sm font-bold`}
            />
            <div className="flex flex-wrap gap-1.5">
              {[1000, 5000, 10000, -1000].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => nudge('DEMO', d)}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-sky-500/20 text-[10px] font-mono font-bold"
                >
                  {d > 0 ? `+$${d}` : `-$${Math.abs(d)}`}
                </button>
              ))}
              <button
                type="button"
                onClick={() => nudge('DEMO', 'ZERO')}
                className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 text-[10px] font-bold"
              >
                Zero
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl bg-slate-600/20 text-xs font-bold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`px-5 py-2.5 rounded-xl text-black text-xs font-black disabled:opacity-50 ${
                isAdmin ? 'bg-emerald-500 hover:bg-emerald-400' : 'bg-sky-500 hover:bg-sky-400'
              }`}
            >
              {saving ? 'Saving...' : 'Save Balances'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
