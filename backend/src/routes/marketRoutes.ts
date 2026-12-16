import { Router } from 'express';
import { ForexMarketEngine } from '../market/ForexMarketEngine.js';
import { Timeframe } from '../types.js';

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

  return router;
}
