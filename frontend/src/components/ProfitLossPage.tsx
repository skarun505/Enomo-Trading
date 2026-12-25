import React, { useMemo, useState } from 'react';
import { BarChart3, Download, FileSpreadsheet, TrendingDown, TrendingUp } from 'lucide-react';
import { AccountMetrics, ClosedTrade, Position } from '../types';
import { CURRENCY_RATES, DisplayCurrency, formatDisplayAmount } from './CurrencySwitcherModal';

interface ProfitLossPageProps {
  metrics: AccountMetrics;
  positions: Position[];
  closedTrades: ClosedTrade[];
  currency: DisplayCurrency;
}

export const ProfitLossPage: React.FC<ProfitLossPageProps> = ({
  metrics,
  positions,
  closedTrades,
  currency,
}) => {
  const [subTab, setSubTab] = useState<'PNL' | 'REPORT'>('PNL');
  const [symbolFilter, setSymbolFilter] = useState('ALL');
  const [sideFilter, setSideFilter] = useState<'ALL' | 'BUY' | 'SELL'>('ALL');
  const [reasonFilter, setReasonFilter] = useState('ALL');

  const stats = useMemo(() => {
    const total = closedTrades.length;
    const wins = closedTrades.filter((t) => t.realizedPnl > 0);
    const losses = closedTrades.filter((t) => t.realizedPnl < 0);
    const realizedNet = closedTrades.reduce((s, t) => s + t.realizedPnl, 0);
    const grossProfit = wins.reduce((s, t) => s + t.realizedPnl, 0);
    const grossLoss = Math.abs(losses.reduce((s, t) => s + t.realizedPnl, 0));
    const winRate = total > 0 ? (wins.length / total) * 100 : 0;
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 99 : 0;
    const best = total > 0 ? Math.max(...closedTrades.map((t) => t.realizedPnl)) : 0;
    const worst = total > 0 ? Math.min(...closedTrades.map((t) => t.realizedPnl)) : 0;

    // Group by symbol
    const bySymbol: Record<string, { symbol: string; trades: number; lots: number; pnl: number }> = {};
    for (const t of closedTrades) {
      if (!bySymbol[t.symbol]) {
        bySymbol[t.symbol] = { symbol: t.symbol, trades: 0, lots: 0, pnl: 0 };
      }
      bySymbol[t.symbol].trades += 1;
      bySymbol[t.symbol].lots += t.lots;
      bySymbol[t.symbol].pnl += t.realizedPnl;
    }

    return {
      total,
      winsCount: wins.length,
      lossesCount: losses.length,
      realizedNet,
      winRate,
      profitFactor,
      best,
      worst,
      bySymbol: Object.values(bySymbol),
    };
  }, [closedTrades]);

  const filteredReport = useMemo(() => {
    return closedTrades.filter((t) => {
      if (symbolFilter !== 'ALL' && t.symbol !== symbolFilter) return false;
      if (sideFilter !== 'ALL' && t.side !== sideFilter) return false;
      if (reasonFilter !== 'ALL' && t.closeReason !== reasonFilter) return false;
      return true;
    });
  }, [closedTrades, symbolFilter, sideFilter, reasonFilter]);

  const reportTotalPnl = filteredReport.reduce((s, t) => s + t.realizedPnl, 0);
  const reportTotalLots = filteredReport.reduce((s, t) => s + t.lots, 0);

  const exportCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const inrRate = CURRENCY_RATES.INR.rate;
    const header =
      'TradeID,Symbol,Side,Lots,Entry,Exit,Pips,RealizedPnL_USD,RealizedPnL_INR,Reason,OpenedAt,ClosedAt\n';
    const rows = filteredReport
      .map((t) =>
        [
          t.id,
          t.symbol,
          t.side,
          t.lots,
          t.entryPrice,
          t.exitPrice,
          t.realizedPips,
          t.realizedPnl,
          (t.realizedPnl * inrRate).toFixed(2),
          t.closeReason,
          new Date(t.openedAt).toISOString(),
          new Date(t.closedAt).toISOString(),
        ]
          .map(esc)
          .join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `enomo-trade-report-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printStatement = () => {
    window.print();
  };

  const uniqueSymbols = Array.from(new Set(closedTrades.map((t) => t.symbol)));

  return (
    <div className="flex-1 overflow-y-auto bg-[#0b0f17] p-4 sm:p-6 pb-24 lg:pb-8">
      <div className="max-w-7xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-white">Profit &amp; Loss and Trade Reports</h1>
            <p className="text-xs text-slate-400">
              Groww-style portfolio P&amp;L summary and filterable trade statement export
            </p>
          </div>
          <div className="flex gap-1.5 bg-[#121824] p-1 rounded-xl border border-[#1f293a]">
            <button
              onClick={() => setSubTab('PNL')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                subTab === 'PNL' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" /> Profit &amp; Loss
            </button>
            <button
              onClick={() => setSubTab('REPORT')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                subTab === 'REPORT' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Trade Report
            </button>
          </div>
        </div>

        {subTab === 'PNL' ? (
          <div className="space-y-5">
            {/* Groww-Style Top Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-2xl bg-[#121824] border border-[#1f293a]">
                <div className="text-xs text-slate-400">Net Realized P&amp;L</div>
                <div
                  className={`text-2xl font-mono font-bold mt-1 ${
                    stats.realizedNet >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'
                  }`}
                >
                  {stats.realizedNet >= 0 ? '+' : ''}
                  {formatDisplayAmount(stats.realizedNet, currency)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Across {stats.total} closed trades
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#121824] border border-[#1f293a]">
                <div className="text-xs text-slate-400">Live Floating P&amp;L</div>
                <div
                  className={`text-2xl font-mono font-bold mt-1 ${
                    metrics.floatingPnl >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'
                  }`}
                >
                  {metrics.floatingPnl >= 0 ? '+' : ''}
                  {formatDisplayAmount(metrics.floatingPnl, currency)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {positions.length} open positions
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#121824] border border-[#1f293a]">
                <div className="text-xs text-slate-400">Win Rate</div>
                <div className="text-2xl font-mono font-bold text-white mt-1">
                  {stats.winRate.toFixed(1)}%
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {stats.winsCount}W / {stats.lossesCount}L • PF {stats.profitFactor.toFixed(2)}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#121824] border border-[#1f293a]">
                <div className="text-xs text-slate-400">Best / Worst Trade</div>
                <div className="text-sm font-mono font-bold mt-1.5 flex items-center gap-2">
                  <span className="text-[#0ecb81] flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" />+{formatDisplayAmount(stats.best, currency)}
                  </span>
                </div>
                <div className="text-sm font-mono font-bold flex items-center gap-1 text-[#f6465d]">
                  <TrendingDown className="w-3.5 h-3.5" />
                  {formatDisplayAmount(stats.worst, currency)}
                </div>
              </div>
            </div>

            {/* P&L by Currency Pair */}
            <div className="bg-[#121824] border border-[#1f293a] rounded-2xl p-5">
              <h2 className="text-sm font-bold text-white mb-3">P&amp;L Breakdown by Currency Pair</h2>
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] text-slate-400 border-b border-[#1f293a]">
                  <tr>
                    <th className="py-2">Symbol</th>
                    <th className="py-2">Trades</th>
                    <th className="py-2">Total Lots</th>
                    <th className="py-2 text-right">Net P&amp;L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a2233]">
                  {stats.bySymbol.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-500">
                        Close a trade to see your pair-by-pair P&amp;L analytics.
                      </td>
                    </tr>
                  ) : (
                    stats.bySymbol.map((row) => (
                      <tr key={row.symbol}>
                        <td className="py-2.5 font-bold text-white">{row.symbol}</td>
                        <td className="py-2.5">{row.trades}</td>
                        <td className="py-2.5 font-mono">{row.lots.toFixed(2)}</td>
                        <td
                          className={`py-2.5 font-mono font-bold text-right ${
                            row.pnl >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'
                          }`}
                        >
                          {row.pnl >= 0 ? '+' : ''}
                          {formatDisplayAmount(row.pnl, currency)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Filters + Export */}
            <div className="bg-[#121824] border border-[#1f293a] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={symbolFilter}
                  onChange={(e) => setSymbolFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#0b0f17] border border-[#243047] text-white"
                >
                  <option value="ALL">All Pairs</option>
                  {uniqueSymbols.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <select
                  value={sideFilter}
                  onChange={(e) => setSideFilter(e.target.value as any)}
                  className="px-3 py-2 rounded-lg bg-[#0b0f17] border border-[#243047] text-white"
                >
                  <option value="ALL">Buy &amp; Sell</option>
                  <option value="BUY">BUY Only</option>
                  <option value="SELL">SELL Only</option>
                </select>
                <select
                  value={reasonFilter}
                  onChange={(e) => setReasonFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#0b0f17] border border-[#243047] text-white"
                >
                  <option value="ALL">All Exit Reasons</option>
                  <option value="MANUAL">Manual Close</option>
                  <option value="TAKE_PROFIT">Take Profit</option>
                  <option value="STOP_LOSS">Stop Loss</option>
                  <option value="MARGIN_STOP_OUT">Margin Stop-Out</option>
                </select>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-slate-400">
                  Filtered Lots: <strong className="text-white">{reportTotalLots.toFixed(2)}</strong> •
                  Total P&amp;L:{' '}
                  <strong className={reportTotalPnl >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'}>
                    {reportTotalPnl >= 0 ? '+' : ''}
                    {formatDisplayAmount(reportTotalPnl, currency)}
                  </strong>
                </div>
                <button
                  onClick={exportCsv}
                  disabled={filteredReport.length === 0}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
                <button
                  onClick={printStatement}
                  disabled={filteredReport.length === 0}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0b0f17] border border-[#243047] hover:border-blue-500/50 disabled:opacity-40 text-slate-200 font-semibold"
                >
                  Print / PDF
                </button>
              </div>
            </div>

            <div className="bg-[#121824] border border-[#1f293a] rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0e131d] text-[11px] text-slate-400 border-b border-[#1f293a]">
                  <tr>
                    <th className="px-4 py-3">Trade ID</th>
                    <th className="px-4 py-3">Symbol</th>
                    <th className="px-4 py-3">Side</th>
                    <th className="px-4 py-3">Lots</th>
                    <th className="px-4 py-3">Entry → Exit</th>
                    <th className="px-4 py-3">Pips</th>
                    <th className="px-4 py-3">Realized P&amp;L</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3 text-right">Closed At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1a2233]">
                  {filteredReport.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                        No trades match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filteredReport.map((t) => (
                      <tr key={t.id} className="hover:bg-[#171f2e]">
                        <td className="px-4 py-2.5 font-mono text-slate-400">{t.id}</td>
                        <td className="px-4 py-2.5 font-bold text-white">{t.symbol}</td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              t.side === 'BUY'
                                ? 'bg-[#0ecb81]/15 text-[#0ecb81]'
                                : 'bg-[#f6465d]/15 text-[#f6465d]'
                            }`}
                          >
                            {t.side}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-mono">{t.lots.toFixed(2)}</td>
                        <td className="px-4 py-2.5 font-mono">
                          {t.entryPrice} → {t.exitPrice}
                        </td>
                        <td
                          className={`px-4 py-2.5 font-mono ${
                            t.realizedPips >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'
                          }`}
                        >
                          {t.realizedPips >= 0 ? '+' : ''}
                          {t.realizedPips.toFixed(1)}
                        </td>
                        <td
                          className={`px-4 py-2.5 font-mono font-bold ${
                            t.realizedPnl >= 0 ? 'text-[#0ecb81]' : 'text-[#f6465d]'
                          }`}
                        >
                          {t.realizedPnl >= 0 ? '+' : ''}
                          {formatDisplayAmount(t.realizedPnl, currency)}
                        </td>
                        <td className="px-4 py-2.5 text-slate-300">{t.closeReason}</td>
                        <td className="px-4 py-2.5 text-right text-slate-400">
                          {new Date(t.closedAt).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
