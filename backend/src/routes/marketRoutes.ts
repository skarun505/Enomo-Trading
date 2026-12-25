import { Router } from 'express';
import { ForexMarketEngine } from '../market/ForexMarketEngine.js';
import { Timeframe } from '../types.js';

interface CachedFxRates {
  rates: { USD: number; EUR: number; INR: number; GBP: number };
  source: 'live' | 'fallback';
  updatedAt: number;
}

const DEFAULT_FX_RATES = {
  USD: 1,
  EUR: Number(process.env.FX_USD_EUR || 0.92),
  INR: Number(process.env.FX_USD_INR || 85),
  GBP: Number(process.env.FX_USD_GBP || 0.79),
};

const FX_CACHE_TTL_MS = 60 * 60 * 1000;
let fxCache: CachedFxRates | null = null;

async function getLiveFxRates(): Promise<CachedFxRates> {
  if (fxCache && Date.now() - fxCache.updatedAt < FX_CACHE_TTL_MS) {
    return fxCache;
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const resp = await fetch('https://open.er-api.com/v6/latest/USD', { signal: controller.signal });
    clearTimeout(timer);
    if (resp.ok) {
      const json: any = await resp.json();
      const r = json?.rates;
      if (r && Number.isFinite(r.INR) && Number.isFinite(r.EUR) && Number.isFinite(r.GBP)) {
        fxCache = {
          rates: {
            USD: 1,
            EUR: Number(r.EUR.toFixed(4)),
            INR: Number(r.INR.toFixed(2)),
            GBP: Number(r.GBP.toFixed(4)),
          },
          source: 'live',
          updatedAt: Date.now(),
        };
        return fxCache;
      }
    }
  } catch {
    // Graceful fallback when outbound network is unavailable
  }
  fxCache = { rates: { ...DEFAULT_FX_RATES }, source: 'fallback', updatedAt: Date.now() };
  return fxCache;
}

function buildEconomicCalendar() {
  const now = Date.now();
  const h = 60 * 60 * 1000;
  return [
    {
      id: 'ev-nfp',
      title: 'US Non-Farm Payrolls (NFP)',
      currency: 'USD',
      impact: 'HIGH',
      time: now + 3 * h,
      forecast: '185K',
      previous: '172K',
      pairs: ['EUR/USD', 'GBP/USD', 'USD/JPY', 'XAU/USD'],
    },
    {
      id: 'ev-cpi-us',
      title: 'US Core CPI (YoY)',
      currency: 'USD',
      impact: 'HIGH',
      time: now + 18 * h,
      forecast: '3.1%',
      previous: '3.2%',
      pairs: ['EUR/USD', 'XAU/USD', 'USD/CHF'],
    },
    {
      id: 'ev-ecb-rate',
      title: 'ECB Interest Rate Decision',
      currency: 'EUR',
      impact: 'HIGH',
      time: now + 26 * h,
      forecast: '3.25%',
      previous: '3.25%',
      pairs: ['EUR/USD', 'EUR/GBP', 'EUR/JPY'],
    },
    {
      id: 'ev-boe-pmi',
      title: 'UK Services PMI',
      currency: 'GBP',
      impact: 'MEDIUM',
      time: now + 9 * h,
      forecast: '51.8',
      previous: '51.2',
      pairs: ['GBP/USD', 'EUR/GBP'],
    },
    {
      id: 'ev-rbi-policy',
      title: 'RBI Policy Rate & Liquidity Brief',
      currency: 'INR',
      impact: 'MEDIUM',
      time: now + 42 * h,
      forecast: '6.50%',
      previous: '6.50%',
      pairs: ['USD/INR'],
    },
    {
      id: 'ev-boj-minutes',
      title: 'BoJ Monetary Policy Summary',
      currency: 'JPY',
      impact: 'MEDIUM',
      time: now + 31 * h,
      forecast: '0.25%',
      previous: '0.25%',
      pairs: ['USD/JPY', 'EUR/JPY'],
    },
    {
      id: 'ev-us-claims',
      title: 'US Initial Jobless Claims',
      currency: 'USD',
      impact: 'LOW',
      time: now + 6 * h,
      forecast: '218K',
      previous: '221K',
      pairs: ['EUR/USD', 'USD/JPY'],
    },
    {
      id: 'ev-eu-sent',
      title: 'Eurozone ZEW Economic Sentiment',
      currency: 'EUR',
      impact: 'LOW',
      time: now + 50 * h,
      forecast: '14.2',
      previous: '12.6',
      pairs: ['EUR/USD', 'EUR/GBP'],
    },
  ].sort((a, b) => a.time - b.time);
}

export function createMarketRoutes(market: ForexMarketEngine): Router {
  const router = Router();

  router.get('/instruments', (_req, res) => {
    res.json({ instruments: market.getInstruments() });
  });

  router.get('/quotes', (_req, res) => {
    res.json({ quotes: market.getQuotes() });
  });

  router.get('/candles', (req, res) => {
    const symbol = String(req.query.symbol || 'EUR/USD');
    const timeframe = (String(req.query.timeframe || '15m') as Timeframe) || '15m';
    res.json({ symbol, timeframe, candles: market.getCandles(symbol, timeframe) });
  });

  router.get('/fx-rates', async (_req, res) => {
    res.json(await getLiveFxRates());
  });

  router.get('/economic-calendar', (_req, res) => {
    res.json({ events: buildEconomicCalendar(), updatedAt: Date.now() });
  });

  return router;
}
