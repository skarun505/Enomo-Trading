import React, { useEffect, useState } from 'react';
import { Calendar, Clock, RefreshCw } from 'lucide-react';
import { apiFetch } from '../utils/api';

interface CalendarEvent {
  id: string;
  title: string;
  currency: string;
  impact: 'HIGH' | 'MEDIUM' | 'LOW';
  time: number;
  forecast: string;
  previous: string;
  pairs: string[];
}

interface EconomicCalendarCardProps {
  onTradeSymbol?: (symbol: string) => void;
}

function formatCountdown(targetMs: number): string {
  const diffMin = Math.max(0, Math.floor((targetMs - Date.now()) / 60000));
  const h = Math.floor(diffMin / 60);
  const m = diffMin % 60;
  if (h >= 24) {
    const d = Math.floor(h / 24);
    return `${d}d ${h % 24}h`;
  }
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export const EconomicCalendarCard: React.FC<EconomicCalendarCardProps> = ({ onTradeSymbol }) => {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [impactFilter, setImpactFilter] = useState<'ALL' | 'HIGH' | 'MEDIUM' | 'LOW'>('ALL');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ events: CalendarEvent[] }>('/api/market/economic-calendar');
      setEvents(res.events || []);
    } catch {
      // Leave empty state on failure
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const visible = events.filter((e) => impactFilter === 'ALL' || e.impact === impactFilter);

  const impactCls = (impact: CalendarEvent['impact']) =>
    impact === 'HIGH'
      ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
      : impact === 'MEDIUM'
      ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
      : 'bg-sky-500/15 text-sky-400 border-sky-500/30';

  return (
    <div className="bg-[#121824] border border-[#1f293a] rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-blue-400" />
          <div>
            <h2 className="text-sm font-bold text-white">Economic Calendar</h2>
            <p className="text-[11px] text-slate-400">
              Upcoming macro releases affecting major FX pairs &amp; metals
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {(['ALL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => setImpactFilter(lvl)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                impactFilter === lvl
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#0b0f17] text-slate-400 border border-[#1f293a] hover:text-white'
              }`}
            >
              {lvl}
            </button>
          ))}
          <button
            onClick={load}
            disabled={loading}
            className="p-1.5 rounded-lg bg-[#0b0f17] border border-[#1f293a] text-slate-300 hover:text-white disabled:opacity-50"
            title="Refresh calendar"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-[11px] uppercase text-slate-400 border-b border-[#1f293a]">
            <tr>
              <th className="py-2 pr-3">In</th>
              <th className="py-2 pr-3">Currency</th>
              <th className="py-2 pr-3">Impact</th>
              <th className="py-2 pr-3">Event</th>
              <th className="py-2 pr-3">Forecast</th>
              <th className="py-2 pr-3">Previous</th>
              <th className="py-2">Pairs</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1a2233]">
            {visible.map((ev) => (
              <tr key={ev.id} className="hover:bg-[#171f2e]/60">
                <td className="py-2.5 pr-3 font-mono text-slate-300 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-500" />
                    {formatCountdown(ev.time)}
                  </span>
                </td>
                <td className="py-2.5 pr-3 font-bold text-white">{ev.currency}</td>
                <td className="py-2.5 pr-3">
                  <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${impactCls(ev.impact)}`}>
                    {ev.impact}
                  </span>
                </td>
                <td className="py-2.5 pr-3 text-slate-200 font-medium">{ev.title}</td>
                <td className="py-2.5 pr-3 font-mono text-[#0ecb81]">{ev.forecast}</td>
                <td className="py-2.5 pr-3 font-mono text-slate-400">{ev.previous}</td>
                <td className="py-2.5">
                  <div className="flex flex-wrap gap-1">
                    {ev.pairs.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => onTradeSymbol?.(p)}
                        className="px-1.5 py-0.5 rounded bg-blue-500/10 border border-blue-500/25 text-blue-300 text-[10px] hover:bg-blue-500/20"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={7} className="py-6 text-center text-slate-500">
                  {loading ? 'Loading economic events...' : 'No events match this impact filter.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
