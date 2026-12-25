import React, { useState } from 'react';
import { ArrowRight, Calculator, Coins, Search } from 'lucide-react';
import { ForexInstrument, TickQuote } from '../types';
import { CURRENCY_RATES, DisplayCurrency } from './CurrencySwitcherModal';
import { EconomicCalendarCard } from './EconomicCalendarCard';

interface MarketsPageProps {
  instruments: ForexInstrument[];
  quotes: Record<string, TickQuote>;
  onTradeSymbol: (symbol: string) => void;
}

export const MarketsPage: React.FC<MarketsPageProps> = ({
  instruments,
  quotes,
  onTradeSymbol,
}) => {
  const [subTab, setSubTab] = useState<'PAIRS' | 'CURRENCIES' | 'CALENDAR'>('PAIRS');
  const [category, setCategory] = useState<'ALL' | 'MAJOR' | 'MINOR' | 'METALS'>('ALL');
  const [search, setSearch] = useState('');

  // Currency & Pip Calculator state
  const [calcAmount, setCalcAmount] = useState('1000');
  const [fromCurr, setFromCurr] = useState<DisplayCurrency>('USD');
  const [toCurr, setToCurr] = useState<DisplayCurrency>('INR');

  const filtered = instruments.filter((i) => {
    const matchCat = category === 'ALL' || i.category === category;
    const matchSearch =
      i.symbol.toLowerCase().includes(search.toLowerCase()) ||
      i.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const usdVal = (Number(calcAmount) || 0) / CURRENCY_RATES[fromCurr].rate;
  const convertedVal = usdVal * CURRENCY_RATES[toCurr].rate;

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f17] p-4 sm:p-6 pb-24 lg:pb-8">
      <div className="max-w-7xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-white">Markets &amp; Currencies</h1>
            <p className="text-xs text-slate-400">
              Live Spot FX quotes, spreads, contract specs, and currency converter
            </p>
          </div>
          <div className="flex gap-1.5 bg-[#121824] p-1 rounded-xl border border-[#1f293a]">
            <button
              onClick={() => setSubTab('PAIRS')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                subTab === 'PAIRS' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Currency Pairs
            </button>
            <button
              onClick={() => setSubTab('CURRENCIES')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                subTab === 'CURRENCIES'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Currencies &amp; Converter
            </button>
            <button
              onClick={() => setSubTab('CALENDAR')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                subTab === 'CALENDAR'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Economic Calendar
            </button>
          </div>
        </div>

        {subTab === 'PAIRS' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-1.5">
                {(['ALL', 'MAJOR', 'MINOR', 'METALS'] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                      category === cat
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                        : 'bg-[#121824] border-[#1f293a] text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search pair..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#121824] border border-[#1f293a] text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="bg-[#121824] border border-[#1f293a] rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0e131d] text-[11px] text-slate-400 border-b border-[#1f293a]">
                  <tr>
                    <th className="px-4 py-3">Pair</th>
                    <th className="px-4 py-3">Bid (Sell)</th>
                    <th className="px-4 py-3">Ask (Buy)</th>
                    <th className="px-4 py-3">Spread</th>
                    <th className="px-4 py-3">24h Change</th>
                    <th className="px-4 py-3 hidden md:table-cell">Max Leverage</th>
                    <th className="px-4 py-3 text-right">Trade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a2233]">
                  {filtered.map((inst) => {
                    const q = quotes[inst.symbol];
                    return (
                      <tr key={inst.symbol} className="hover:bg-[#171f2e]">
                        <td className="px-4 py-3">
                          <div className="font-bold text-white">{inst.symbol}</div>
                          <div className="text-[11px] text-slate-400">{inst.name}</div>
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-[#f6465d] font-semibold">
                          {q ? q.bid.toFixed(inst.digits) : '—'}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-[#0ecb81] font-semibold">
                          {q ? q.ask.toFixed(inst.digits) : '—'}
                        </td>
                        <td className="px-4 py-3 font-mono">{q ? `${q.spreadPips}p` : '—'}</td>
                        <td
                          className={`px-4 py-3 font-mono tabular-nums font-semibold ${
                            (q?.changePct24h ?? 0) >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'
                          }`}
                        >
                          {q ? `${q.changePct24h >= 0 ? '+' : ''}${q.changePct24h.toFixed(2)}%` : '—'}
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell text-slate-300">
                          1:{inst.leverageMax}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => onTradeSymbol(inst.symbol)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-[11px] font-semibold text-white"
                          >
                            Trade <ArrowRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : subTab === 'CALENDAR' ? (
          <EconomicCalendarCard onTradeSymbol={onTradeSymbol} />
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            <div className="bg-[#121824] border border-[#1f293a] rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-blue-400" />
                <h2 className="text-sm font-bold text-white">Currency Converter</h2>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Amount</label>
                  <input
                    type="number"
                    value={calcAmount}
                    onChange={(e) => setCalcAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0b0f17] border border-[#243047] text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">From</label>
                  <select
                    value={fromCurr}
                    onChange={(e) => setFromCurr(e.target.value as DisplayCurrency)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0b0f17] border border-[#243047] text-white"
                  >
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="INR">INR</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">To</label>
                  <select
                    value={toCurr}
                    onChange={(e) => setToCurr(e.target.value as DisplayCurrency)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0b0f17] border border-[#243047] text-white"
                  >
                    <option value="INR">INR</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#0b0f17] border border-[#1f293a]">
                <div className="text-xs text-slate-400">Converted Value</div>
                <div className="text-2xl font-mono font-bold text-[#0ecb81] mt-1">
                  {CURRENCY_RATES[toCurr].symbol}{' '}
                  {convertedVal.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
              </div>
            </div>

            <div className="bg-[#121824] border border-[#1f293a] rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Coins className="w-5 h-5 text-[#0ecb81]" />
                <h2 className="text-sm font-bold text-white">Pip Value Quick Reference (0.01 Micro Lot)</h2>
              </div>
              <div className="space-y-2 text-xs">
                {instruments.slice(0, 6).map((inst) => (
                  <div
                    key={inst.symbol}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#0b0f17] border border-[#1f293a]"
                  >
                    <span className="font-semibold text-white">{inst.symbol}</span>
                    <span className="text-slate-400">
                      1,000 units • Pip Size <span className="font-mono text-white">{inst.pipSize}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
