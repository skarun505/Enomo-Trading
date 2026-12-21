import React, { useState } from 'react';
import { Download, Edit3, X, Check } from 'lucide-react';
import { ClosedTrade, PendingOrder, Position } from '../types';
import { apiFetch } from '../utils/api';

interface PositionsPanelProps {
  positions: Position[];
  pendingOrders: PendingOrder[];
  closedTrades: ClosedTrade[];
  onRefresh: () => void;
}

export const PositionsPanel: React.FC<PositionsPanelProps> = ({
  positions,
  pendingOrders,
  closedTrades,
  onRefresh,
}) => {
  const [tab, setTab] = useState<'POSITIONS' | 'PENDING' | 'HISTORY'>('POSITIONS');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSl, setEditSl] = useState('');
  const [editTp, setEditTp] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleClose = async (pos: Position, partialLots?: number) => {
    setBusyId(pos.id);
    try {
      await apiFetch(`/api/positions/${pos.id}/close`, {
        method: 'POST',
        body: JSON.stringify(partialLots ? { lots: partialLots } : {}),
      });
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSlTp = async (posId: string) => {
    setBusyId(posId);
    try {
      await apiFetch(`/api/positions/${posId}/sltp`, {
        method: 'PATCH',
        body: JSON.stringify({
          sl: editSl ? Number(editSl) : null,
          tp: editTp ? Number(editTp) : null,
        }),
      });
      setEditingId(null);
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelOrder = async (ordId: string) => {
    setBusyId(ordId);
    try {
      await apiFetch(`/api/pending-orders/${ordId}`, { method: 'DELETE' });
      onRefresh();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const exportHistoryCsv = () => {
    const header = 'ID,Symbol,Side,Lots,Entry,Exit,Pips,RealizedPnL,Reason,ClosedAt\n';
    const rows = closedTrades
      .map(
        (t) =>
          `${t.id},${t.symbol},${t.side},${t.lots},${t.entryPrice},${t.exitPrice},${t.realizedPips},${t.realizedPnl},${t.closeReason},${new Date(
            t.closedAt
          ).toISOString()}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `enomo-forex-history-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-[#111622] border border-[#1f293d] rounded-xl flex flex-col h-full overflow-hidden">
      <div className="px-3 py-2 border-b border-[#1f293d] flex items-center justify-between gap-2 bg-[#141a28] overflow-x-auto">
        <div className="flex gap-1.5 shrink-0">
          <button
            onClick={() => setTab('POSITIONS')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition ${
              tab === 'POSITIONS'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Open ({positions.length})
          </button>
          <button
            onClick={() => setTab('PENDING')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition ${
              tab === 'PENDING'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Pending ({pendingOrders.length})
          </button>
          <button
            onClick={() => setTab('HISTORY')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition ${
              tab === 'HISTORY'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            History ({closedTrades.length})
          </button>
        </div>

        {tab === 'HISTORY' && closedTrades.length > 0 && (
          <button
            onClick={exportHistoryCsv}
            className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg bg-[#1b2436] hover:bg-[#243047] text-slate-300"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto">
        {tab === 'POSITIONS' && (
          <>
          {/* Mobile Open Positions Cards */}
          <div className="md:hidden p-2.5 space-y-2.5 pb-6">
            {positions.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                No open positions. Tap Buy / Sell to place a trade.
              </div>
            ) : (
              positions.map((pos) => (
                <div key={pos.id} className="p-3 rounded-xl bg-[#0e131d] border border-[#1f293d] space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sm text-white">{pos.symbol}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            pos.side === 'BUY' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                          }`}
                        >
                          {pos.side} {pos.lots.toFixed(2)}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                        {pos.entryPrice} → <span className="text-white">{pos.currentPrice}</span>
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className={`text-sm font-black ${pos.floatingPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {pos.floatingPnl >= 0 ? '+' : ''}${pos.floatingPnl.toFixed(2)}
                      </div>
                      <div className={`text-[10px] ${pos.floatingPips >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {pos.floatingPips >= 0 ? '+' : ''}{pos.floatingPips.toFixed(1)} pips
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-1 border-t border-[#1a2234]">
                    <span>Margin: <strong className="text-slate-200">${pos.marginUsed.toFixed(2)}</strong></span>
                    <span>SL/TP: <span className="text-rose-400">{pos.sl ?? '—'}</span> / <span className="text-emerald-400">{pos.tp ?? '—'}</span></span>
                  </div>

                  {editingId === pos.id ? (
                    <div className="flex items-center gap-1.5">
                      <input type="number" step="any" placeholder="SL" value={editSl} onChange={(e) => setEditSl(e.target.value)} className="flex-1 min-w-0 px-2 py-2 bg-[#0b0e14] border border-[#2a3854] rounded-lg text-xs text-white" />
                      <input type="number" step="any" placeholder="TP" value={editTp} onChange={(e) => setEditTp(e.target.value)} className="flex-1 min-w-0 px-2 py-2 bg-[#0b0e14] border border-[#2a3854] rounded-lg text-xs text-white" />
                      <button onClick={() => handleSaveSlTp(pos.id)} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold">Save</button>
                      <button onClick={() => setEditingId(null)} className="px-2.5 py-2 rounded-lg bg-slate-700/40 text-slate-300 text-xs">✕</button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        onClick={() => { setEditingId(pos.id); setEditSl(pos.sl ? String(pos.sl) : ''); setEditTp(pos.tp ? String(pos.tp) : ''); }}
                        className="min-h-[38px] rounded-lg bg-[#1b2436] text-slate-200 text-xs font-semibold"
                      >
                        Edit SL/TP
                      </button>
                      {pos.lots >= 0.02 ? (
                        <button
                          disabled={busyId === pos.id}
                          onClick={() => handleClose(pos, Number((pos.lots / 2).toFixed(2)))}
                          className="min-h-[38px] rounded-lg bg-[#1b2436] text-blue-300 text-xs font-semibold"
                        >
                          50% Close
                        </button>
                      ) : <div />}
                      <button
                        disabled={busyId === pos.id}
                        onClick={() => handleClose(pos)}
                        className="min-h-[38px] rounded-lg bg-rose-600/25 border border-rose-500/40 text-rose-300 text-xs font-bold"
                      >
                        Close Full
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <table className="hidden md:table w-full text-left text-xs">
            <thead className="text-[11px] text-slate-400 bg-[#0e131d] sticky top-0">
              <tr>
                <th className="px-3 py-2">Symbol</th>
                <th className="px-3 py-2">Side</th>
                <th className="px-3 py-2">Lots</th>
                <th className="px-3 py-2">Entry</th>
                <th className="px-3 py-2">Current</th>
                <th className="px-3 py-2">SL / TP</th>
                <th className="px-3 py-2">Margin</th>
                <th className="px-3 py-2">Pips</th>
                <th className="px-3 py-2">Floating P&amp;L</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a2234]">
              {positions.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-500">
                    No open positions. Use the Order Ticket on the right to place a trade.
                  </td>
                </tr>
              ) : (
                positions.map((pos) => (
                  <tr key={pos.id} className="hover:bg-[#161d2b]">
                    <td className="px-3 py-2 font-semibold text-white">{pos.symbol}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          pos.side === 'BUY'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {pos.side}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono">{pos.lots.toFixed(2)}</td>
                    <td className="px-3 py-2 font-mono">{pos.entryPrice}</td>
                    <td className="px-3 py-2 font-mono">{pos.currentPrice}</td>
                    <td className="px-3 py-2 font-mono text-[11px]">
                      {editingId === pos.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step="any"
                            placeholder="SL"
                            value={editSl}
                            onChange={(e) => setEditSl(e.target.value)}
                            className="w-20 px-1.5 py-0.5 bg-[#0b0e14] border border-[#2a3854] rounded text-white"
                          />
                          <input
                            type="number"
                            step="any"
                            placeholder="TP"
                            value={editTp}
                            onChange={(e) => setEditTp(e.target.value)}
                            className="w-20 px-1.5 py-0.5 bg-[#0b0e14] border border-[#2a3854] rounded text-white"
                          />
                          <button
                            onClick={() => handleSaveSlTp(pos.id)}
                            className="p-1 text-emerald-400 hover:bg-emerald-500/10 rounded"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="p-1 text-slate-400 hover:bg-slate-700/30 rounded"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <span className="text-rose-400">{pos.sl ?? '—'}</span>
                          <span className="text-slate-600">/</span>
                          <span className="text-emerald-400">{pos.tp ?? '—'}</span>
                          <button
                            onClick={() => {
                              setEditingId(pos.id);
                              setEditSl(pos.sl ? String(pos.sl) : '');
                              setEditTp(pos.tp ? String(pos.tp) : '');
                            }}
                            className="text-slate-400 hover:text-white"
                            title="Edit SL / TP"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-300">${pos.marginUsed.toFixed(2)}</td>
                    <td
                      className={`px-3 py-2 font-mono ${
                        pos.floatingPips >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {pos.floatingPips >= 0 ? '+' : ''}
                      {pos.floatingPips.toFixed(1)}
                    </td>
                    <td
                      className={`px-3 py-2 font-mono font-bold ${
                        pos.floatingPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {pos.floatingPnl >= 0 ? '+' : ''}${pos.floatingPnl.toFixed(2)}
                    </td>
                    <td className="px-3 py-2 text-right space-x-1">
                      {pos.lots >= 0.02 && (
                        <button
                          disabled={busyId === pos.id}
                          onClick={() => handleClose(pos, Number((pos.lots / 2).toFixed(2)))}
                          className="px-2 py-1 rounded bg-[#1b2436] hover:bg-[#27334d] text-[10px] text-slate-200"
                          title="Close 50% of this position"
                        >
                          50%
                        </button>
                      )}
                      <button
                        disabled={busyId === pos.id}
                        onClick={() => handleClose(pos)}
                        className="px-2.5 py-1 rounded bg-rose-600/20 hover:bg-rose-600/40 border border-rose-500/30 text-[11px] font-semibold text-rose-300"
                      >
                        Close
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </>
        )}

        {tab === 'PENDING' && (
          <>
          <div className="md:hidden p-2.5 space-y-2.5 pb-6">
            {pendingOrders.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">No active pending Limit/Stop orders.</div>
            ) : (
              pendingOrders.map((ord) => (
                <div key={ord.id} className="p-3 rounded-xl bg-[#0e131d] border border-[#1f293d] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-white">{ord.symbol}</span>
                    <span className="text-[11px] font-bold text-blue-400">{ord.orderType.replace('_', ' ')}</span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-300 flex justify-between">
                    <span>Lots: {ord.lots.toFixed(2)}</span>
                    <span>Trigger: {ord.targetPrice}</span>
                  </div>
                  <button
                    disabled={busyId === ord.id}
                    onClick={() => handleCancelOrder(ord.id)}
                    className="w-full min-h-[38px] rounded-lg bg-rose-600/20 border border-rose-500/30 text-rose-300 text-xs font-bold"
                  >
                    Cancel Order
                  </button>
                </div>
              ))
            )}
          </div>
          <table className="hidden md:table w-full text-left text-xs">
            <thead className="text-[11px] text-slate-400 bg-[#0e131d] sticky top-0">
              <tr>
                <th className="px-3 py-2">Order ID</th>
                <th className="px-3 py-2">Symbol</th>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Lots</th>
                <th className="px-3 py-2">Trigger Price</th>
                <th className="px-3 py-2">SL / TP</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a2234]">
              {pendingOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No active pending Limit/Stop orders.
                  </td>
                </tr>
              ) : (
                pendingOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#161d2b]">
                    <td className="px-3 py-2 font-mono text-slate-400">{ord.id}</td>
                    <td className="px-3 py-2 font-semibold text-white">{ord.symbol}</td>
                    <td className="px-3 py-2 text-blue-300 font-semibold">
                      {ord.orderType.replace('_', ' ')}
                    </td>
                    <td className="px-3 py-2 font-mono">{ord.lots.toFixed(2)}</td>
                    <td className="px-3 py-2 font-mono">{ord.targetPrice}</td>
                    <td className="px-3 py-2 font-mono text-[11px]">
                      {ord.sl ?? '—'} / {ord.tp ?? '—'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        disabled={busyId === ord.id}
                        onClick={() => handleCancelOrder(ord.id)}
                        className="px-2.5 py-1 rounded bg-slate-700/40 hover:bg-rose-600/30 text-[11px] text-slate-200"
                      >
                        Cancel
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </>
        )}

        {tab === 'HISTORY' && (
          <>
          <div className="md:hidden p-2.5 space-y-2.5 pb-6">
            {closedTrades.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">No closed trades yet.</div>
            ) : (
              closedTrades.map((t) => (
                <div key={t.id} className="p-3 rounded-xl bg-[#0e131d] border border-[#1f293d] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-sm text-white">{t.symbol}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${t.side === 'BUY' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'}`}>
                        {t.side} {t.lots.toFixed(2)}
                      </span>
                    </div>
                    <span className={`text-sm font-mono font-black ${t.realizedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {t.realizedPnl >= 0 ? '+' : ''}${t.realizedPnl.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>{t.entryPrice} → {t.exitPrice}</span>
                    <span>{t.realizedPips >= 0 ? '+' : ''}{t.realizedPips.toFixed(1)} pips</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500">
                    <span className="px-1.5 py-0.5 rounded bg-[#1b2436] text-slate-300">{t.closeReason}</span>
                    <span>{new Date(t.closedAt).toLocaleString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
          <table className="hidden md:table w-full text-left text-xs">
            <thead className="text-[11px] text-slate-400 bg-[#0e131d] sticky top-0">
              <tr>
                <th className="px-3 py-2">Symbol</th>
                <th className="px-3 py-2">Side</th>
                <th className="px-3 py-2">Lots</th>
                <th className="px-3 py-2">Entry → Exit</th>
                <th className="px-3 py-2">Pips</th>
                <th className="px-3 py-2">Realized P&amp;L</th>
                <th className="px-3 py-2">Reason</th>
                <th className="px-3 py-2 text-right">Closed At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1a2234]">
              {closedTrades.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    No closed trades yet.
                  </td>
                </tr>
              ) : (
                closedTrades.map((t) => (
                  <tr key={t.id} className="hover:bg-[#161d2b]">
                    <td className="px-3 py-2 font-semibold text-white">{t.symbol}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          t.side === 'BUY'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {t.side}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono">{t.lots.toFixed(2)}</td>
                    <td className="px-3 py-2 font-mono text-slate-300">
                      {t.entryPrice} → {t.exitPrice}
                    </td>
                    <td
                      className={`px-3 py-2 font-mono ${
                        t.realizedPips >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {t.realizedPips >= 0 ? '+' : ''}
                      {t.realizedPips.toFixed(1)}
                    </td>
                    <td
                      className={`px-3 py-2 font-mono font-bold ${
                        t.realizedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {t.realizedPnl >= 0 ? '+' : ''}${t.realizedPnl.toFixed(2)}
                    </td>
                    <td className="px-3 py-2">
                      <span className="px-1.5 py-0.5 rounded bg-[#1b2436] text-[10px] text-slate-300">
                        {t.closeReason}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right text-[11px] text-slate-400">
                      {new Date(t.closedAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </>
        )}
      </div>
    </div>
  );
};
