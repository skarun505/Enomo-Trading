import React, { useEffect, useState } from 'react';
import { Globe, X } from 'lucide-react';
import { fetchLiveFxRates, INR_PER_USD, EUR_PER_USD } from '../utils/currency';

export type DisplayCurrency = 'USD' | 'EUR' | 'INR';

export const CURRENCY_RATES: Record<DisplayCurrency, { symbol: string; rate: number; label: string }> = {
  USD: { symbol: '$', rate: 1, label: 'US Dollar (USD)' },
  EUR: { symbol: '€', rate: EUR_PER_USD, label: 'Euro (EUR)' },
  INR: { symbol: '₹', rate: INR_PER_USD, label: 'Indian Rupee (INR)' },
};

export function syncCurrencyRates(eur: number, inr: number) {
  CURRENCY_RATES.EUR.rate = eur;
  CURRENCY_RATES.INR.rate = inr;
}

export function formatDisplayAmount(usd: number, currency: DisplayCurrency): string {
  const cfg = CURRENCY_RATES[currency];
  const val = usd * cfg.rate;
  return `${cfg.symbol}${val.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

interface CurrencySwitcherModalProps {
  current: DisplayCurrency;
  onSelect: (c: DisplayCurrency) => void;
  onClose: () => void;
}

export const CurrencySwitcherModal: React.FC<CurrencySwitcherModalProps> = ({
  current,
  onSelect,
  onClose,
}) => {
  const [rateSource, setRateSource] = useState<'live' | 'fallback'>('fallback');
  const [, setTick] = useState(0);

  useEffect(() => {
    fetchLiveFxRates().then((res) => {
      syncCurrencyRates(res.EUR, res.INR);
      setRateSource(res.source);
      setTick((t) => t + 1);
    });
  }, []);
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-sm w-full bg-[#111622] border border-[#1f293d] rounded-2xl p-5 space-y-3 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-blue-400" />
            <h2 className="text-sm font-bold text-white">Display Currency</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs text-slate-400">
          Choose how balances and P&amp;L are displayed. Internal ledger remains in USD.{' '}
          <span className={rateSource === 'live' ? 'text-[#0ecb81]' : 'text-amber-300'}>
            ({rateSource === 'live' ? 'Live FX feed' : 'Standard fallback rate'})
          </span>
        </p>
        <div className="space-y-2">
          {(['USD', 'EUR', 'INR'] as DisplayCurrency[]).map((code) => {
            const cfg = CURRENCY_RATES[code];
            return (
              <button
                key={code}
                onClick={() => {
                  onSelect(code);
                  onClose();
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between text-xs transition ${
                  current === code
                    ? 'bg-blue-600/20 border-blue-500 text-white font-semibold'
                    : 'bg-[#161d2b] border-[#222d44] text-slate-300 hover:border-slate-500'
                }`}
              >
                <span>{cfg.label}</span>
                <span className="font-mono text-slate-400">
                  {cfg.symbol} (1 USD = {cfg.rate})
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
