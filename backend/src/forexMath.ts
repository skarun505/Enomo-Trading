import { AccountMetrics, ForexInstrument, Position, TradeSide } from './types.js';

/**
 * Computes signed pips between entryPrice and exitPrice for a given side.
 */
export function calculatePips(
  instrument: ForexInstrument,
  side: TradeSide,
  entryPrice: number,
  exitPrice: number
): number {
  const diff = side === 'BUY' ? exitPrice - entryPrice : entryPrice - exitPrice;
  return Number((diff / instrument.pipSize).toFixed(2));
}

/**
 * Computes approximate USD value per 1 pip for 1.00 standard lot.
 * - XXX/USD pairs (EUR/USD, GBP/USD, AUD/USD, XAU/USD): 1 pip * contractSize
 * - USD/XXX pairs (USD/JPY, USD/CHF, USD/CAD): (pipSize * contractSize) / currentPrice
 * - Crosses (EUR/GBP): pipSize * contractSize * ~1.27 (GBP->USD approx)
 */
export function getPipValuePerLotUSD(
  instrument: ForexInstrument,
  currentPrice: number
): number {
  if (instrument.quote === 'USD') {
    return instrument.pipSize * instrument.contractSize;
  }
  if (instrument.base === 'USD') {
    return (instrument.pipSize * instrument.contractSize) / Math.max(currentPrice, 0.0001);
  }
  // Cross pair fallback (e.g. EUR/GBP -> convert GBP pip to USD)
  const gbpUsdApprox = 1.27;
  return instrument.pipSize * instrument.contractSize * gbpUsdApprox;
}

/**
 * Computes P&L in USD for a position at a given exit/current price.
 */
export function calculatePnlUSD(
  instrument: ForexInstrument,
  side: TradeSide,
  lots: number,
  entryPrice: number,
  exitPrice: number
): number {
  const pips = calculatePips(instrument, side, entryPrice, exitPrice);
  const pipValuePerLot = getPipValuePerLotUSD(instrument, exitPrice);
  return Number((pips * pipValuePerLot * lots).toFixed(2));
}

/**
 * Computes required margin in USD for opening a position.
 * Notional in USD / leverage.
 */
export function calculateRequiredMarginUSD(
  instrument: ForexInstrument,
  lots: number,
  price: number,
  leverage: number
): number {
  const units = lots * instrument.contractSize;
  let notionalUSD: number;
  if (instrument.base === 'USD') {
    notionalUSD = units;
  } else if (instrument.quote === 'USD') {
    notionalUSD = units * price;
  } else {
    // Cross pair (e.g. EUR/GBP): approximate EUR->USD
    notionalUSD = units * 1.08;
  }
  return Number((notionalUSD / Math.max(leverage, 1)).toFixed(2));
}

/**
 * Computes live account equity, used margin, free margin, and margin level %.
 */
export function calculateAccountMetrics(
  balance: number,
  openPositions: Position[],
  marginCallLevelPct: number,
  stopOutLevelPct: number
): AccountMetrics {
  const floatingPnl = Number(
    openPositions.reduce((sum, p) => sum + p.floatingPnl, 0).toFixed(2)
  );
  const usedMargin = Number(
    openPositions.reduce((sum, p) => sum + p.marginUsed, 0).toFixed(2)
  );
  const equity = Number((balance + floatingPnl).toFixed(2));
  const freeMargin = Number((equity - usedMargin).toFixed(2));
  const marginLevelPct =
    usedMargin > 0 ? Number(((equity / usedMargin) * 100).toFixed(2)) : 0;

  return {
    balance: Number(balance.toFixed(2)),
    equity,
    usedMargin,
    freeMargin,
    marginLevelPct,
    floatingPnl,
    isMarginCall: usedMargin > 0 && marginLevelPct <= marginCallLevelPct,
    isStopOut: usedMargin > 0 && marginLevelPct <= stopOutLevelPct,
  };
}
