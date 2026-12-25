import React, { useEffect, useRef, useState } from 'react';
import { createChart, IChartApi, ISeriesApi, LineStyle, IPriceLine } from 'lightweight-charts';
import { Candle, ForexInstrument, Position, TickQuote, Timeframe } from '../types';
import { apiFetch } from '../utils/api';

interface ForexChartProps {
  instrument: ForexInstrument;
  quote?: TickQuote;
  timeframe: Timeframe;
  onTimeframeChange: (tf: Timeframe) => void;
  openPositions: Position[];
}

const TIMEFRAMES: Timeframe[] = ['1m', '5m', '15m', '1H', '4H', '1D', '1W', '1M'];
const RANGE_PRESETS: { label: string; days: number }[] = [
  { label: '1M', days: 30 },
  { label: '3M', days: 90 },
  { label: '6M', days: 180 },
];

function computeRsi(candles: Candle[], period = 14): number | null {
  if (candles.length < period + 1) return null;
  let gains = 0;
  let losses = 0;
  for (let i = candles.length - period; i < candles.length; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  if (losses === 0) return 100;
  const rs = gains / period / (losses / period);
  return Number((100 - 100 / (1 + rs)).toFixed(1));
}

function computeSignal(candles: Candle[]): { label: string; color: string; rsi: number | null } {
  if (candles.length < 50) return { label: 'NEUTRAL', color: 'text-slate-300 bg-slate-700/40', rsi: null };
  const last = candles[candles.length - 1].close;
  const sma20 = candles.slice(-20).reduce((s, c) => s + c.close, 0) / 20;
  const k = 2 / 51;
  let ema50 = candles[candles.length - 50].close;
  for (let i = candles.length - 49; i < candles.length; i++) {
    ema50 = candles[i].close * k + ema50 * (1 - k);
  }
  const rsi = computeRsi(candles, 14) ?? 50;

  let score = 0;
  if (last > sma20) score += 1;
  else score -= 1;
  if (last > ema50) score += 1;
  else score -= 1;
  if (rsi > 55 && rsi < 75) score += 1;
  else if (rsi < 45 && rsi > 25) score -= 1;

  if (score >= 2) return { label: 'STRONG BUY', color: 'text-[#0ecb81] bg-[#0ecb81]/15 border border-[#0ecb81]/30', rsi };
  if (score === 1) return { label: 'BUY', color: 'text-[#0ecb81] bg-[#0ecb81]/10 border border-[#0ecb81]/25', rsi };
  if (score <= -2) return { label: 'STRONG SELL', color: 'text-[#f6465d] bg-[#f6465d]/15 border border-[#f6465d]/30', rsi };
  if (score === -1) return { label: 'SELL', color: 'text-[#f6465d] bg-[#f6465d]/10 border border-[#f6465d]/25', rsi };
  return { label: 'NEUTRAL', color: 'text-slate-300 bg-slate-700/40 border border-slate-600/40', rsi };
}

export const ForexChart: React.FC<ForexChartProps> = ({
  instrument,
  quote,
  timeframe,
  onTimeframeChange,
  openPositions,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const lineSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const smaSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const emaSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const bbUpperRef = useRef<ISeriesApi<'Line'> | null>(null);
  const bbLowerRef = useRef<ISeriesApi<'Line'> | null>(null);
  const priceLinesRef = useRef<IPriceLine[]>([]);
  const candlesRef = useRef<Candle[]>([]);

  const [chartType, setChartType] = useState<'CANDLE' | 'LINE'>(() => {
    try {
      return localStorage.getItem('enomo_chart_type') === 'LINE' ? 'LINE' : 'CANDLE';
    } catch {
      return 'CANDLE';
    }
  });
  const [showSma, setShowSma] = useState(() => {
    try {
      const v = localStorage.getItem('enomo_chart_sma');
      return v === null ? true : v === '1';
    } catch {
      return true;
    }
  });
  const [showEma, setShowEma] = useState(() => {
    try {
      return localStorage.getItem('enomo_chart_ema') === '1';
    } catch {
      return false;
    }
  });
  const [showBb, setShowBb] = useState(() => {
    try {
      return localStorage.getItem('enomo_chart_bb') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('enomo_chart_type', chartType);
      localStorage.setItem('enomo_chart_sma', showSma ? '1' : '0');
      localStorage.setItem('enomo_chart_ema', showEma ? '1' : '0');
      localStorage.setItem('enomo_chart_bb', showBb ? '1' : '0');
    } catch {
      // Ignore storage quota errors
    }
  }, [chartType, showSma, showEma, showBb]);
  const [signal, setSignal] = useState<{ label: string; color: string; rsi: number | null }>({
    label: 'NEUTRAL',
    color: 'text-slate-300 bg-slate-700/40',
    rsi: null,
  });

  useEffect(() => {
    if (!containerRef.current) return;
    const chart = createChart(containerRef.current, {
      layout: {
        background: { color: '#0b0f17' },
        textColor: '#94a3b8',
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: '#182032' },
        horzLines: { color: '#182032' },
      },
      crosshair: { mode: 0 },
      rightPriceScale: { borderColor: '#1f293d' },
      timeScale: { borderColor: '#1f293d', timeVisible: true, secondsVisible: false },
      autoSize: true,
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: '#0ecb81',
      downColor: '#f6465d',
      borderVisible: false,
      wickUpColor: '#0ecb81',
      wickDownColor: '#f6465d',
      priceFormat: {
        type: 'price',
        precision: instrument.digits,
        minMove: 1 / Math.pow(10, instrument.digits),
      },
    });

    const lineSeries = chart.addLineSeries({
      color: '#38bdf8',
      lineWidth: 2,
      visible: false,
      priceFormat: {
        type: 'price',
        precision: instrument.digits,
        minMove: 1 / Math.pow(10, instrument.digits),
      },
    });

    const smaSeries = chart.addLineSeries({
      color: '#3b82f6',
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    const emaSeries = chart.addLineSeries({
      color: '#f59e0b',
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    const bbUpper = chart.addLineSeries({
      color: '#a855f7',
      lineWidth: 1,
      lineStyle: LineStyle.Dotted,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    const bbLower = chart.addLineSeries({
      color: '#a855f7',
      lineWidth: 1,
      lineStyle: LineStyle.Dotted,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    lineSeriesRef.current = lineSeries;
    smaSeriesRef.current = smaSeries;
    emaSeriesRef.current = emaSeries;
    bbUpperRef.current = bbUpper;
    bbLowerRef.current = bbLower;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          chart.resize(width, height);
        }
      }
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const pf = {
      type: 'price' as const,
      precision: instrument.digits,
      minMove: 1 / Math.pow(10, instrument.digits),
    };
    candleSeriesRef.current?.applyOptions({ priceFormat: pf });
    lineSeriesRef.current?.applyOptions({ priceFormat: pf });
  }, [instrument.symbol, instrument.digits]);

  useEffect(() => {
    candleSeriesRef.current?.applyOptions({ visible: chartType === 'CANDLE' });
    lineSeriesRef.current?.applyOptions({ visible: chartType === 'LINE' });
  }, [chartType]);

  const refreshIndicators = (candles: Candle[]) => {
    // SMA(20)
    if (smaSeriesRef.current) {
      if (!showSma || candles.length < 20) {
        smaSeriesRef.current.setData([]);
      } else {
        const sma = [];
        for (let i = 19; i < candles.length; i++) {
          let sum = 0;
          for (let j = i - 19; j <= i; j++) sum += candles[j].close;
          sma.push({ time: candles[i].time, value: Number((sum / 20).toFixed(instrument.digits)) });
        }
        smaSeriesRef.current.setData(sma as any);
      }
    }

    // EMA(50)
    if (emaSeriesRef.current) {
      if (!showEma || candles.length < 50) {
        emaSeriesRef.current.setData([]);
      } else {
        const k = 2 / 51;
        let prev = candles[0].close;
        const ema = [{ time: candles[0].time, value: prev }];
        for (let i = 1; i < candles.length; i++) {
          prev = candles[i].close * k + prev * (1 - k);
          ema.push({ time: candles[i].time, value: Number(prev.toFixed(instrument.digits)) });
        }
        emaSeriesRef.current.setData(ema as any);
      }
    }

    // Bollinger Bands (20, 2)
    if (bbUpperRef.current && bbLowerRef.current) {
      if (!showBb || candles.length < 20) {
        bbUpperRef.current.setData([]);
        bbLowerRef.current.setData([]);
      } else {
        const up = [];
        const low = [];
        for (let i = 19; i < candles.length; i++) {
          const slice = candles.slice(i - 19, i + 1);
          const mean = slice.reduce((s, c) => s + c.close, 0) / 20;
          const variance = slice.reduce((s, c) => s + Math.pow(c.close - mean, 2), 0) / 20;
          const std = Math.sqrt(variance);
          up.push({ time: candles[i].time, value: Number((mean + 2 * std).toFixed(instrument.digits)) });
          low.push({ time: candles[i].time, value: Number((mean - 2 * std).toFixed(instrument.digits)) });
        }
        bbUpperRef.current.setData(up as any);
        bbLowerRef.current.setData(low as any);
      }
    }

    setSignal(computeSignal(candles));
  };

  useEffect(() => {
    let active = true;
    apiFetch<{ candles: Candle[] }>(
      `/api/market/candles?symbol=${encodeURIComponent(instrument.symbol)}&timeframe=${timeframe}`
    )
      .then((res) => {
        if (!active || !candleSeriesRef.current || !lineSeriesRef.current) return;
        candlesRef.current = res.candles;
        candleSeriesRef.current.setData(res.candles as any);
        lineSeriesRef.current.setData(res.candles.map((c) => ({ time: c.time, value: c.close })) as any);
        refreshIndicators(res.candles);
        const total = res.candles.length;
        if (total > 75) {
          chartRef.current?.timeScale().setVisibleLogicalRange({
            from: total - 75,
            to: total + 3,
          });
        } else {
          chartRef.current?.timeScale().fitContent();
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [instrument.symbol, timeframe]);

  useEffect(() => {
    refreshIndicators(candlesRef.current);
  }, [showSma, showEma, showBb]);

  useEffect(() => {
    if (!quote || !candleSeriesRef.current || !lineSeriesRef.current || candlesRef.current.length === 0) return;
    const arr = candlesRef.current;
    const last = arr[arr.length - 1];
    const updated: Candle = {
      ...last,
      close: quote.mid,
      high: Math.max(last.high, quote.mid),
      low: Math.min(last.low, quote.mid),
    };
    arr[arr.length - 1] = updated;
    candleSeriesRef.current.update(updated as any);
    lineSeriesRef.current.update({ time: updated.time, value: updated.close } as any);
  }, [quote?.mid, quote?.timestamp]);

  useEffect(() => {
    const activeSeries = chartType === 'CANDLE' ? candleSeriesRef.current : lineSeriesRef.current;
    if (!activeSeries) return;
    for (const line of priceLinesRef.current) {
      try {
        candleSeriesRef.current?.removePriceLine(line);
        lineSeriesRef.current?.removePriceLine(line);
      } catch {}
    }
    priceLinesRef.current = [];

    const matching = openPositions.filter((p) => p.symbol === instrument.symbol);
    for (const pos of matching) {
      priceLinesRef.current.push(
        activeSeries.createPriceLine({
          price: pos.entryPrice,
          color: '#3b82f6',
          lineWidth: 1,
          lineStyle: LineStyle.Solid,
          axisLabelVisible: true,
          title: `${pos.side} ${pos.lots} (${pos.floatingPnl >= 0 ? '+' : ''}$${pos.floatingPnl.toFixed(2)})`,
        })
      );
      if (pos.sl) {
        priceLinesRef.current.push(
          activeSeries.createPriceLine({
            price: pos.sl,
            color: '#f43f5e',
            lineWidth: 1,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: true,
            title: 'SL',
          })
        );
      }
      if (pos.tp) {
        priceLinesRef.current.push(
          activeSeries.createPriceLine({
            price: pos.tp,
            color: '#10b981',
            lineWidth: 1,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: true,
            title: 'TP',
          })
        );
      }
    }
  }, [openPositions, instrument.symbol, chartType]);

  return (
    <div className="flex flex-col h-full bg-[#0b0f17] border border-[#1f293d] rounded-xl overflow-hidden">
      {/* Chart Toolbar */}
      <div className="px-3 py-2 border-b border-[#1f293d] bg-[#111622] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">{instrument.symbol}</span>
              <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${signal.color}`}>
                {signal.label}
                {signal.rsi !== null ? ` • RSI ${signal.rsi}` : ''}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">{instrument.name}</p>
          </div>

          {quote && (
            <div className="hidden sm:flex items-center gap-2.5 pl-2.5 border-l border-[#1f293d] text-xs font-mono">
              <span className="text-[#f6465d] font-semibold">{quote.bid.toFixed(instrument.digits)}</span>
              <span className="text-[#0ecb81] font-semibold">{quote.ask.toFixed(instrument.digits)}</span>
              <span className="px-1.5 py-0.5 rounded bg-[#161d2b] text-[10px] text-slate-300">
                {quote.spreadPips}p
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Chart Type */}
          <div className="flex bg-[#0b0e14] p-0.5 rounded-lg border border-[#1f293d]">
            <button
              onClick={() => setChartType('CANDLE')}
              className={`px-2 py-1 text-[10px] font-semibold rounded ${
                chartType === 'CANDLE' ? 'bg-blue-600 text-white' : 'text-slate-400'
              }`}
            >
              Candles
            </button>
            <button
              onClick={() => setChartType('LINE')}
              className={`px-2 py-1 text-[10px] font-semibold rounded ${
                chartType === 'LINE' ? 'bg-blue-600 text-white' : 'text-slate-400'
              }`}
            >
              Line
            </button>
          </div>

          {/* Timeframes */}
          <div className="flex bg-[#0b0e14] p-0.5 rounded-lg border border-[#1f293d]">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                onClick={() => onTimeframeChange(tf)}
                className={`px-1.5 py-1 text-[10px] font-semibold rounded transition ${
                  timeframe === tf ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* Range Presets */}
          <div className="flex bg-[#0b0e14] p-0.5 rounded-lg border border-[#1f293d]">
            {RANGE_PRESETS.map((r) => (
              <button
                key={r.label}
                onClick={() => {
                  if (timeframe !== '1D') onTimeframeChange('1D');
                  const total = candlesRef.current.length;
                  if (total > 0) {
                    chartRef.current?.timeScale().setVisibleLogicalRange({
                      from: Math.max(0, total - r.days),
                      to: total + 2,
                    });
                  }
                }}
                className="px-1.5 py-1 text-[10px] font-semibold rounded text-[#0ecb81] hover:bg-[#0ecb81]/15"
              >
                {r.label}
              </button>
            ))}
          </div>

          {/* Indicators */}
          <div className="flex gap-1">
            <button
              onClick={() => setShowSma((s) => !s)}
              className={`px-2 py-1 text-[10px] font-semibold rounded border ${
                showSma ? 'bg-blue-500/15 border-blue-500/40 text-blue-300' : 'bg-[#0b0e14] border-[#1f293d] text-slate-400'
              }`}
            >
              SMA20
            </button>
            <button
              onClick={() => setShowEma((s) => !s)}
              className={`px-2 py-1 text-[10px] font-semibold rounded border ${
                showEma ? 'bg-amber-500/15 border-amber-500/40 text-amber-300' : 'bg-[#0b0e14] border-[#1f293d] text-slate-400'
              }`}
            >
              EMA50
            </button>
            <button
              onClick={() => setShowBb((s) => !s)}
              className={`px-2 py-1 text-[10px] font-semibold rounded border ${
                showBb ? 'bg-purple-500/15 border-purple-500/40 text-purple-300' : 'bg-[#0b0e14] border-[#1f293d] text-slate-400'
              }`}
            >
              BB20
            </button>
          </div>
        </div>
      </div>

      {/* Chart Canvas */}
      <div ref={containerRef} className="flex-1 min-h-[200px] w-full" />
    </div>
  );
};
