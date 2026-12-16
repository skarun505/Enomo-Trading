import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { UserAccount } from '../types';
import { apiFetch } from '../utils/api';

interface DailyLimitModalProps {
  user: UserAccount;
  onClose: () => void;
  onUpdated: () => void;
}

export const DailyLimitModal: React.FC<DailyLimitModalProps> = ({ user, onClose, onUpdated }) => {
  const [lossLimit, setLossLimit] = useState(
    user.dailyLossLimit ? String(user.dailyLossLimit) : ''
  );
  const [depositLimit, setDepositLimit] = useState(
    user.dailyDepositLimit ? String(user.dailyDepositLimit) : ''
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/account/limits', {
        method: 'POST',
        body: JSON.stringify({
          dailyLossLimit: lossLimit ? Number(lossLimit) : null,
          dailyDepositLimit: depositLimit ? Number(depositLimit) : null,
        }),
      });
      onUpdated();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#111622] border border-[#1f293d] rounded-2xl p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="text-sm font-bold text-white">Responsible Trading Limits</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-slate-400">
          Protect your account with optional daily caps. Leave blank to disable a limit.
        </p>
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div>
            <label className="block text-slate-300 mb-1">Daily Max Loss Limit (USD)</label>
            <input
              type="number"
              min={0}
              placeholder="e.g. 200"
              value={lossLimit}
              onChange={(e) => setLossLimit(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
            />
          </div>
          <div>
            <label className="block text-slate-300 mb-1">Daily Max Deposit Limit (USD)</label>
            <input
              type="number"
              min={0}
              placeholder="e.g. 1000"
              value={depositLimit}
              onChange={(e) => setDepositLimit(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-white"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-bold text-white"
          >
            {saving ? 'Saving...' : 'Save Limits'}
          </button>
        </form>
      </div>
    </div>
  );
};
