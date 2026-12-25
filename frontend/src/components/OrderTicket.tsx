import React, { useEffect, useMemo, useState } from 'react';
import { Bell, HelpCircle, ShieldAlert, TrendingDown, TrendingUp, X } from 'lucide-react';
import { AccountMetrics, ForexInstrument, OrderType, TickQuote, TradeSide } from '../types';
import { apiFetch } from '../utils/api';

interface OrderTicketProps {
  instrument: ForexInstrument;
  quote?: TickQuote;
  leverage: number;
  metrics: AccountMetrics;
  onOrderPlaced: () => void;
}

export const OrderTicket: React.FC<OrderTicketProps> = ({
  instrument,
  quote,
  leverage,
  metrics,
  onOrderPlaced,
}) => {
  const [side, setSide] = useState<TradeSide>('BUY');
  const [orderMode, setOrderMode] = useState<'MARKET' | 'PENDING'>('MARKET');
  const [pendingType, setPendingType] = useState<Exclude<OrderType, 'MARKET'>>('BUY_LIMIT');
  const [lots, setLots] = useState<string>('0.10');
  const [targetPrice, setTargetPrice] = useState<string>('');
  const [sl, setSl] = useState<string>('');
  const [tp, setTp] = useState<string>('');
  const [slPipsPreset, setSlPipsPreset] = useState<[number, number] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [alertPriceInput, setAlertPriceInput] = useState('');
  const [alertBanner, setAlertBanner] = useState<string | null>(null);
  const [priceAlerts, setPriceAlerts] = useState<
    Array<{ id: string; symbol: string; price: number; direction: 'ABOVE' | 'BELOW' }>
  >(() => {
    try {
      const raw = localStorage.getItem('enomo_price_alerts');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('enomo_price_alerts', JSON.stringify(priceAlerts));
    } catch {
      // ignore storage errors
    }
  }, [priceAlerts]);

  useEffect(() => {
    if (!quote) return;
    const hit = priceAlerts.find(
      (a) =>
        a.symbol === quote.symbol &&
        ((a.direction === 'ABOVE' && quote.bid >= a.price) ||
          (a.direction === 'BELOW' && quote.bid <= a.price))
    );
    if (hit) {
      const msg = `Price Alert: ${hit.symbol} hit ${hit.direction === 'ABOVE' ? '≥' : '≤'} ${hit.price.toFixed(instrument.digits)}`;
      setAlertBanner(msg);
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification('Enomo Forex Price Alert', { body: msg });
      }
      setPriceAlerts((prev) => prev.filter((a) => a.id !== hit.id));
    }
  }, [quote, priceAlerts, instrument.digits]);

  const addPriceAlert = () => {
    const target = Number(alertPriceInput);
    if (!Number.isFinite(target) || target <= 0 || !quote) return;
    const direction: 'ABOVE' | 'BELOW' = target >= quote.bid ? 'ABOVE' : 'BELOW';
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    setPriceAlerts((prev) => [
      { id: `al_${Date.now()}`, symbol: instrument.symbol, price: target, direction },
      ...prev.slice(0, 9),
    ]);
    setAlertPriceInput('');
  };

  const applyRiskPercent = (riskPct: number) => {
    const slPipsDist =
      preview.slPips && Math.abs(preview.slPips) > 0
        ? Math.abs(preview.slPips)
        : slPipsPreset?.[0] || 20;
    const pipValuePerLot =
      instrument.base === 'USD'
        ? (instrument.pipSize * instrument.contractSize) / Math.max(refPrice || 1, 0.0001)
        : instrument.quote !== 'USD'
        ? instrument.pipSize * instrument.contractSize * 1.27
        : instrument.pipSize * instrument.contractSize;
    const riskUSD = Math.max(0, metrics.equity * (riskPct / 100));
    const calcLots = riskUSD / Math.max(slPipsDist * pipValuePerLot, 0.01);
    const clamped = Math.min(instrument.maxLot, Math.max(instrument.minLot, Number(calcLots.toFixed(2))));
    setLots(clamped.toFixed(2));
    if (!sl) {
      applyQuickSlTp(slPipsDist, slPipsDist * 2);
    }
  };

  const numericLots = Math.max(0, Number(lots) || 0);
  const effLeverage = Math.min(leverage, instrument.leverageMax);
  const execPrice = quote ? (side === 'BUY' ? quote.ask : quote.bid) : 0;
  const refPrice = orderMode === 'MARKET' ? execPrice : Number(targetPrice) || execPrice;

  const preview = useMemo(() => {
    const units = Math.round(numericLots * instrument.contractSize);
    let pipValuePerLot = instrument.pipSize * instrument.contractSize;
    if (instrument.base === 'USD') {
      pipValuePerLot = (instrument.pipSize * instrument.contractSize) / Math.max(refPrice || 1, 0.0001);
    } else if (instrument.quote !== 'USD') {
      pipValuePerLot = instrument.pipSize * instrument.contractSize * 1.27;
    }
    const pipValueUSD = pipValuePerLot * numericLots;

    let notionalUSD = units * refPrice;
    if (instrument.base === 'USD') notionalUSD = units;
    else if (instrument.quote !== 'USD') notionalUSD = units * 1.08;
    const requiredMargin = notionalUSD / Math.max(effLeverage, 1);

    const slNum = sl ? Number(sl) : null;
    const tpNum = tp ? Number(tp) : null;

    let slPips: number | null = null;
    let slUSD: number | null = null;
    if (slNum && refPrice) {
      const diff = side === 'BUY' ? refPrice - slNum : slNum - refPrice;
      slPips = diff / instrument.pipSize;
      slUSD = slPips * pipValueUSD;
    }

    let tpPips: number | null = null;
    let tpUSD: number | null = null;
    if (tpNum && refPrice) {
      const diff = side === 'BUY' ? tpNum - refPrice : refPrice - tpNum;
      tpPips = diff / instrument.pipSize;
      tpUSD = tpPips * pipValueUSD;
    }

    const rr =
      slUSD && slUSD > 0 && tpUSD && tpUSD > 0 ? (tpUSD / slUSD).toFixed(2) : null;

    return { units, pipValueUSD, requiredMargin, slPips, slUSD, tpPips, tpUSD, rr };
  }, [numericLots, instrument, refPrice, effLeverage, sl, tp, side]);

  const applyQuickSlTp = (slPipsDist: number, tpPipsDist: number) => {
    setSlPipsPreset([slPipsDist, tpPipsDist]);
    if (!refPrice) return;
    const slPrice =
      side === 'BUY'
        ? refPrice - slPipsDist * instrument.pipSize
        : refPrice + slPipsDist * instrument.pipSize;
    const tpPrice =
      side === 'BUY'
        ? refPrice + tpPipsDist * instrument.pipSize
        : refPrice - tpPipsDist * instrument.pipSize;
    setSl(slPrice.toFixed(instrument.digits));
    setTp(tpPrice.toFixed(instrument.digits));
  };

  const handleSideSwitch = (newSide: TradeSide) => {
    setSide(newSide);
    setPendingType(newSide === 'BUY' ? 'BUY_LIMIT' : 'SELL_LIMIT');
    if (slPipsPreset && quote) {
      const p = newSide === 'BUY' ? quote.ask : quote.bid;
      const [slD, tpD] = slPipsPreset;
      setSl((newSide === 'BUY' ? p - slD * instrument.pipSize : p + slD * instrument.pipSize).toFixed(instrument.digits));
      setTp((newSide === 'BUY' ? p + tpD * instrument.pipSize : p - tpD * instrument.pipSize).toFixed(instrument.digits));
    } else {
      setSl('');
      setTp('');
    }
  };

  const executeOrder = async (chosenSide: TradeSide) => {
    setSide(chosenSide);
    setFeedback(null);
    setSubmitting(true);
    try {
      const orderType: OrderType = orderMode === 'MARKET' ? 'MARKET' : pendingType;
      const derivedSide: TradeSide =
        orderMode === 'MARKET'
          ? chosenSide
          : pendingType.startsWith('BUY')
          ? 'BUY'
          : 'SELL';

      let finalSl = sl ? Number(sl) : null;
      let finalTp = tp ? Number(tp) : null;
      if (orderMode === 'MARKET' && slPipsPreset && quote) {
        const p = derivedSide === 'BUY' ? quote.ask : quote.bid;
        const [slD, tpD] = slPipsPreset;
        finalSl = Number((derivedSide === 'BUY' ? p - slD * instrument.pipSize : p + slD * instrument.pipSize).toFixed(instrument.digits));
        finalTp = Number((derivedSide === 'BUY' ? p + tpD * instrument.pipSize : p - tpD * instrument.pipSize).toFixed(instrument.digits));
      }

      await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          symbol: instrument.symbol,
          orderType,
          side: derivedSide,
          lots: numericLots,
          targetPrice: orderMode === 'PENDING' ? Number(targetPrice) : undefined,
          sl: finalSl,
          tp: finalTp,
        }),
      });
      setFeedback({
        type: 'ok',
        msg:
          orderMode === 'MARKET'
            ? `${derivedSide} ${numericLots.toFixed(2)} lots ${instrument.symbol} executed!`
            : `Pending ${orderType.replace('_', ' ')} placed!`,
      });
      onOrderPlaced();
    } catch (err: any) {
      setFeedback({ type: 'err', msg: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeOrder(side);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col h-full bg-[#111622] border border-[#1f293d] rounded-xl p-3.5 space-y-3 overflow-y-auto"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Order Ticket
        </h3>
        <span className="text-[11px] text-slate-400">
          Leverage <strong className="text-white">1:{effLeverage}</strong>
        </span>
      </div>

      {/* Market vs Pending */}
      <div className="grid grid-cols-2 gap-1 bg-[#0b0e14] p-1 rounded-lg border border-[#1f293d]">
        <button
          type="button"
          onClick={() => setOrderMode('MARKET')}
          className={`py-1.5 text-xs font-semibold rounded-md transition ${
            orderMode === 'MARKET' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          Market (Instant)
        </button>
        <button
          type="button"
          onClick={() => {
            setOrderMode('PENDING');
            if (!targetPrice && execPrice) setTargetPrice(execPrice.toFixed(instrument.digits));
          }}
          className={`py-1.5 text-xs font-semibold rounded-md transition ${
            orderMode === 'PENDING' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          Pending (Limit/Stop)
        </button>
      </div>

      {/* Buy vs Sell */}
      {orderMode === 'MARKET' ? (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleSideSwitch('SELL')}
            className={`p-2.5 rounded-xl border text-left transition ${
              side === 'SELL'
                ? 'bg-rose-500/20 border-rose-500 text-white'
                : 'bg-[#161d2b] border-[#222d44] text-slate-400 hover:border-rose-500/40'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-rose-400">SELL</span>
              <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
            </div>
            <div className="text-sm font-mono font-bold mt-0.5 text-white">
              {quote ? quote.bid.toFixed(instrument.digits) : '---'}
            </div>
            <div className="text-[10px] text-slate-400">Expect price to fall</div>
          </button>

          <button
            type="button"
            onClick={() => handleSideSwitch('BUY')}
            className={`p-2.5 rounded-xl border text-left transition ${
              side === 'BUY'
                ? 'bg-emerald-500/20 border-emerald-500 text-white'
                : 'bg-[#161d2b] border-[#222d44] text-slate-400 hover:border-emerald-500/40'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-semibold">
              <span className="text-emerald-400">BUY</span>
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-sm font-mono font-bold mt-0.5 text-white">
              {quote ? quote.ask.toFixed(instrument.digits) : '---'}
            </div>
            <div className="text-[10px] text-slate-400">Expect price to rise</div>
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Pending Order Type</label>
            <select
              value={pendingType}
              onChange={(e) => {
                const v = e.target.value as Exclude<OrderType, 'MARKET'>;
                setPendingType(v);
                setSide(v.startsWith('BUY') ? 'BUY' : 'SELL');
              }}
              className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-xs text-white"
            >
              <option value="BUY_LIMIT">Buy Limit (Buy below current price)</option>
              <option value="SELL_LIMIT">Sell Limit (Sell above current price)</option>
              <option value="BUY_STOP">Buy Stop (Buy breakout above price)</option>
              <option value="SELL_STOP">Sell Stop (Sell breakdown below price)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Target Trigger Price</label>
            <input
              type="number"
              step="any"
              required
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-xs font-mono text-white"
            />
          </div>
        </div>
      )}

      {/* Lot Size */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-[11px] text-slate-400 flex items-center gap-1">
            Position Size (Lots)
            <span title="0.01 Micro = 1,000 units (~$0.10/pip), 0.10 Mini = 10,000 units (~$1/pip), 1.00 Standard = 100,000 units (~$10/pip)">
              <HelpCircle className="w-3 h-3 text-slate-500 cursor-help" />
            </span>
          </label>
          <span className="text-[11px] text-blue-400 font-medium">
            {preview.units.toLocaleString()} units (~${preview.pipValueUSD.toFixed(2)}/pip)
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5 mb-1.5">
          {[
            { v: '0.01', tag: 'Micro' },
            { v: '0.05', tag: 'Small' },
            { v: '0.10', tag: 'Mini' },
            { v: '1.00', tag: 'Std' },
          ].map((preset) => (
            <button
              key={preset.v}
              type="button"
              onClick={() => setLots(preset.v)}
              className={`py-1.5 rounded-lg border transition flex flex-col items-center leading-tight ${
                lots === preset.v
                  ? 'bg-blue-600/25 border-blue-500 text-blue-300'
                  : 'bg-[#0b0e14] border-[#1f293d] text-slate-400 hover:text-white'
              }`}
            >
              <span className="text-[11px] font-bold font-mono">{preset.v}</span>
              <span className="text-[9px] opacity-75">{preset.tag}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLots(Math.max(instrument.minLot, Number((numericLots - 0.01).toFixed(2))).toFixed(2))}
            className="px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-sm font-bold text-slate-300 hover:text-white"
          >
            −
          </button>
          <input
            type="number"
            step={instrument.lotStep}
            min={instrument.minLot}
            max={instrument.maxLot}
            value={lots}
            onChange={(e) => setLots(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-xs font-mono text-center text-white"
          />
          <button
            type="button"
            onClick={() => setLots(Math.min(instrument.maxLot, Number((numericLots + 0.01).toFixed(2))).toFixed(2))}
            className="px-3 py-2 rounded-lg bg-[#0b0e14] border border-[#243047] text-sm font-bold text-slate-300 hover:text-white"
          >
            +
          </button>
        </div>
        <div className="flex items-center justify-between gap-1 pt-1.5">
          <span className="text-[10px] text-slate-400">Size by Risk %:</span>
          <div className="flex gap-1">
            {[0.5, 1, 2].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => applyRiskPercent(pct)}
                className="px-2 py-0.5 rounded bg-[#182136] hover:bg-blue-600/30 border border-[#243047] text-[10px] text-blue-300 font-semibold"
                title={`Auto-calculate lot size risking ${pct}% of equity`}
              >
                {pct}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SL / TP */}
      <div className="space-y-2 pt-1 border-t border-[#1f293d]">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <span className="text-[11px] font-semibold text-slate-300">
            Risk Protection (SL &amp; TP)
          </span>
          <div className="flex gap-1">
            {[
              { s: 10, t: 20, label: '10/20' },
              { s: 20, t: 40, label: '20/40' },
              { s: 30, t: 60, label: '30/60' },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyQuickSlTp(p.s, p.t)}
                className={`px-2 py-0.5 text-[10px] rounded transition ${
                  slPipsPreset?.[0] === p.s && slPipsPreset?.[1] === p.t
                    ? 'bg-blue-600 text-white font-bold'
                    : 'bg-[#182136] hover:bg-[#23304d] text-blue-300'
                }`}
              >
                {p.label}
              </button>
            ))}
            {(sl || tp || slPipsPreset) && (
              <button
                type="button"
                onClick={() => {
                  setSlPipsPreset(null);
                  setSl('');
                  setTp('');
                }}
                className="px-2 py-0.5 text-[10px] rounded bg-rose-500/15 text-rose-300"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] text-rose-400 mb-1">Stop Loss (Max Loss)</label>
            <input
              type="number"
              step="any"
              placeholder="Optional"
              value={sl}
              onChange={(e) => {
                setSlPipsPreset(null);
                setSl(e.target.value);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#0b0e14] border border-[#243047] text-xs font-mono text-white"
            />
          </div>
          <div>
            <label className="block text-[10px] text-emerald-400 mb-1">Take Profit (Target)</label>
            <input
              type="number"
              step="any"
              placeholder="Optional"
              value={tp}
              onChange={(e) => {
                setSlPipsPreset(null);
                setTp(e.target.value);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#0b0e14] border border-[#243047] text-xs font-mono text-white"
            />
          </div>
        </div>
      </div>

      {/* Plain-English Risk Preview */}
      <div className="p-2.5 rounded-xl bg-[#0b0e14] border border-[#1f293d] space-y-1.5 text-[11px]">
        <div className="flex justify-between">
          <span className="text-slate-400">Required Margin:</span>
          <span
            className={`font-semibold font-mono ${
              preview.requiredMargin > metrics.freeMargin ? 'text-rose-400' : 'text-white'
            }`}
          >
            ${preview.requiredMargin.toFixed(2)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Free Margin Available:</span>
          <span className="font-semibold font-mono text-slate-300">
            ${metrics.freeMargin.toFixed(2)}
          </span>
        </div>
        {preview.slUSD !== null && preview.slPips !== null && (
          <div className="flex justify-between">
            <span className="text-slate-400">If Stop Loss hits:</span>
            <span className="font-semibold text-rose-400">
              -${Math.abs(preview.slUSD).toFixed(2)} ({preview.slPips.toFixed(1)} pips)
            </span>
          </div>
        )}
        {preview.tpUSD !== null && preview.tpPips !== null && (
          <div className="flex justify-between">
            <span className="text-slate-400">If Take Profit hits:</span>
            <span className="font-semibold text-emerald-400">
              +${Math.abs(preview.tpUSD).toFixed(2)} ({preview.tpPips.toFixed(1)} pips)
            </span>
          </div>
        )}
        {preview.rr && (
          <div className="flex justify-between pt-1 border-t border-[#182032]">
            <span className="text-slate-400">Risk : Reward Ratio:</span>
            <span className="font-semibold text-blue-400">1 : {preview.rr}</span>
          </div>
        )}
      </div>

      {feedback && (
        <div
          className={`p-2 rounded-lg text-xs border ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {!instrument.isOpen && (
        <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          Instrument paused by Desk Admin.
        </div>
      )}

      {orderMode === 'MARKET' ? (
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            disabled={submitting || !instrument.isOpen}
            onClick={() => executeOrder('SELL')}
            className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white transition disabled:opacity-40 flex flex-col items-center shadow-lg shadow-rose-900/20"
          >
            <span className="text-xs font-black">
              {submitting && side === 'SELL' ? 'Sending...' : `SELL ${numericLots.toFixed(2)}`}
            </span>
            <span className="text-[11px] font-mono opacity-90">
              @ {quote ? quote.bid.toFixed(instrument.digits) : '---'}
            </span>
          </button>
          <button
            type="button"
            disabled={submitting || !instrument.isOpen}
            onClick={() => executeOrder('BUY')}
            className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition disabled:opacity-40 flex flex-col items-center shadow-lg shadow-emerald-900/20"
          >
            <span className="text-xs font-black">
              {submitting && side === 'BUY' ? 'Sending...' : `BUY ${numericLots.toFixed(2)}`}
            </span>
            <span className="text-[11px] font-mono opacity-90">
              @ {quote ? quote.ask.toFixed(instrument.digits) : '---'}
            </span>
          </button>
        </div>
      ) : (
        <button
          type="submit"
          disabled={submitting || !instrument.isOpen}
          className={`w-full py-2.5 rounded-xl text-sm font-bold text-white transition disabled:opacity-40 ${
            side === 'BUY'
              ? 'bg-emerald-600 hover:bg-emerald-500'
              : 'bg-rose-600 hover:bg-rose-500'
          }`}
        >
          {submitting ? 'Sending Order...' : `Place ${pendingType.replace('_', ' ')}`}
        </button>
      )}

      {/* Price Alerts */}
      <div className="pt-2 border-t border-[#1f293d] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
            <Bell className="w-3.5 h-3.5 text-amber-400" /> Price Alert ({instrument.symbol})
          </span>
        </div>
        {alertBanner && (
          <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-500/30 text-[11px] text-amber-300 flex items-center justify-between gap-2">
            <span>{alertBanner}</span>
            <button type="button" onClick={() => setAlertBanner(null)} className="hover:text-white">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
        <div className="flex gap-1.5">
          <input
            type="number"
            step={instrument.pipSize}
            value={alertPriceInput}
            onChange={(e) => setAlertPriceInput(e.target.value)}
            placeholder={quote ? quote.bid.toFixed(instrument.digits) : 'Target price'}
            className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0b0e14] border border-[#243047] text-xs font-mono text-white"
          />
          <button
            type="button"
            onClick={addPriceAlert}
            className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/30 hover:bg-amber-500/30 text-amber-300 text-[11px] font-semibold"
          >
            Set Alert
          </button>
        </div>
        {priceAlerts.filter((a) => a.symbol === instrument.symbol).length > 0 && (
          <div className="space-y-1">
            {priceAlerts
              .filter((a) => a.symbol === instrument.symbol)
              .map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between px-2 py-1 rounded bg-[#0b0e14] border border-[#1f293d] text-[10px] text-slate-300"
                >
                  <span className="font-mono">
                    {a.direction === 'ABOVE' ? '≥' : '≤'} {a.price.toFixed(instrument.digits)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPriceAlerts((prev) => prev.filter((x) => x.id !== a.id))}
                    className="text-slate-500 hover:text-rose-400"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
          </div>
        )}
      </div>
    </form>
  );
};
