import { EventEmitter } from 'events';
import { Candle, ForexInstrument, TickQuote, Timeframe } from '../types.js';

const TIMEFRAME_SECONDS: Record<Timeframe, number> = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '1H': 3600,
  '4H': 14400,
  '1D': 86400,
  '1W': 604800,
  '1M': 2592000,
};

const DEFAULT_INSTRUMENTS: ForexInstrument[] = [
  {
    symbol: 'EUR/USD',
    name: 'Euro vs US Dollar',
    base: 'EUR',
    quote: 'USD',
    category: 'MAJOR',
    digits: 5,
    pipSize: 0.0001,
    contractSize: 100000,
    baseSpreadPips: 1.0,
    minLot: 0.01,
    maxLot: 50,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: -4.2,
    swapShort: 1.1,
    isOpen: true,
    description: 'Most liquid currency pair in the world. Low spread, ideal for beginners.',
  },
  {
    symbol: 'GBP/USD',
    name: 'British Pound vs US Dollar',
    base: 'GBP',
    quote: 'USD',
    category: 'MAJOR',
    digits: 5,
    pipSize: 0.0001,
    contractSize: 100000,
    baseSpreadPips: 1.4,
    minLot: 0.01,
    maxLot: 50,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: -3.5,
    swapShort: 0.8,
    isOpen: true,
    description: 'Known as "Cable". Moderate-to-high volatility during London & NY sessions.',
  },
  {
    symbol: 'USD/JPY',
    name: 'US Dollar vs Japanese Yen',
    base: 'USD',
    quote: 'JPY',
    category: 'MAJOR',
    digits: 3,
    pipSize: 0.01,
    contractSize: 100000,
    baseSpreadPips: 1.1,
    minLot: 0.01,
    maxLot: 50,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: 4.5,
    swapShort: -8.2,
    isOpen: true,
    description: 'Second most traded pair. Sensitive to US Treasury yields & BoJ policy.',
  },
  {
    symbol: 'USD/CHF',
    name: 'US Dollar vs Swiss Franc',
    base: 'USD',
    quote: 'CHF',
    category: 'MAJOR',
    digits: 5,
    pipSize: 0.0001,
    contractSize: 100000,
    baseSpreadPips: 1.5,
    minLot: 0.01,
    maxLot: 50,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: 2.1,
    swapShort: -5.4,
    isOpen: true,
    description: 'Safe-haven currency pair, often moves inversely to EUR/USD.',
  },
  {
    symbol: 'AUD/USD',
    name: 'Australian Dollar vs US Dollar',
    base: 'AUD',
    quote: 'USD',
    category: 'MAJOR',
    digits: 5,
    pipSize: 0.0001,
    contractSize: 100000,
    baseSpreadPips: 1.3,
    minLot: 0.01,
    maxLot: 50,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: -1.8,
    swapShort: -0.9,
    isOpen: true,
    description: 'Commodity-linked major pair active during Sydney & Tokyo sessions.',
  },
  {
    symbol: 'USD/CAD',
    name: 'US Dollar vs Canadian Dollar',
    base: 'USD',
    quote: 'CAD',
    category: 'MAJOR',
    digits: 5,
    pipSize: 0.0001,
    contractSize: 100000,
    baseSpreadPips: 1.6,
    minLot: 0.01,
    maxLot: 50,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: 1.4,
    swapShort: -4.1,
    isOpen: true,
    description: 'Influenced by crude oil prices and North American economic data.',
  },
  {
    symbol: 'EUR/GBP',
    name: 'Euro vs British Pound',
    base: 'EUR',
    quote: 'GBP',
    category: 'MINOR',
    digits: 5,
    pipSize: 0.0001,
    contractSize: 100000,
    baseSpreadPips: 1.7,
    minLot: 0.01,
    maxLot: 30,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: -2.9,
    swapShort: 0.5,
    isOpen: true,
    description: 'Popular European cross pair with tighter ranges.',
  },
  {
    symbol: 'XAU/USD',
    name: 'Gold Spot vs US Dollar',
    base: 'XAU',
    quote: 'USD',
    category: 'METALS',
    digits: 2,
    pipSize: 0.1,
    contractSize: 100,
    baseSpreadPips: 3.0,
    minLot: 0.01,
    maxLot: 20,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: -12.5,
    swapShort: 4.0,
    isOpen: true,
    description: 'Spot Gold (100 oz per 1.00 lot). High volatility safe-haven metal.',
  },
  {
    symbol: 'NZD/USD',
    name: 'New Zealand Dollar vs US Dollar',
    base: 'NZD',
    quote: 'USD',
    category: 'MAJOR',
    digits: 5,
    pipSize: 0.0001,
    contractSize: 100000,
    baseSpreadPips: 1.5,
    minLot: 0.01,
    maxLot: 50,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: -1.4,
    swapShort: -1.2,
    isOpen: true,
    description: 'Commodity-linked Pacific major pair.',
  },
  {
    symbol: 'EUR/JPY',
    name: 'Euro vs Japanese Yen',
    base: 'EUR',
    quote: 'JPY',
    category: 'MINOR',
    digits: 3,
    pipSize: 0.01,
    contractSize: 100000,
    baseSpreadPips: 1.6,
    minLot: 0.01,
    maxLot: 40,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: 2.8,
    swapShort: -6.1,
    isOpen: true,
    description: 'Active European-Asian cross pair.',
  },
  {
    symbol: 'GBP/JPY',
    name: 'British Pound vs Japanese Yen',
    base: 'GBP',
    quote: 'JPY',
    category: 'MINOR',
    digits: 3,
    pipSize: 0.01,
    contractSize: 100000,
    baseSpreadPips: 2.1,
    minLot: 0.01,
    maxLot: 30,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: 3.4,
    swapShort: -7.5,
    isOpen: true,
    description: 'High-volatility carry cross pair.',
  },
  {
    symbol: 'EUR/AUD',
    name: 'Euro vs Australian Dollar',
    base: 'EUR',
    quote: 'AUD',
    category: 'MINOR',
    digits: 5,
    pipSize: 0.0001,
    contractSize: 100000,
    baseSpreadPips: 2.0,
    minLot: 0.01,
    maxLot: 30,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: -3.1,
    swapShort: 0.9,
    isOpen: true,
    description: 'Popular European-Commodity cross.',
  },
  {
    symbol: 'EUR/CHF',
    name: 'Euro vs Swiss Franc',
    base: 'EUR',
    quote: 'CHF',
    category: 'MINOR',
    digits: 5,
    pipSize: 0.0001,
    contractSize: 100000,
    baseSpreadPips: 1.6,
    minLot: 0.01,
    maxLot: 40,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: 1.2,
    swapShort: -3.8,
    isOpen: true,
    description: 'Low-volatility European cross.',
  },
  {
    symbol: 'AUD/JPY',
    name: 'Australian Dollar vs Japanese Yen',
    base: 'AUD',
    quote: 'JPY',
    category: 'MINOR',
    digits: 3,
    pipSize: 0.01,
    contractSize: 100000,
    baseSpreadPips: 1.8,
    minLot: 0.01,
    maxLot: 30,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: 2.5,
    swapShort: -5.2,
    isOpen: true,
    description: 'Risk-sentiment barometer cross.',
  },
  {
    symbol: 'CAD/JPY',
    name: 'Canadian Dollar vs Japanese Yen',
    base: 'CAD',
    quote: 'JPY',
    category: 'MINOR',
    digits: 3,
    pipSize: 0.01,
    contractSize: 100000,
    baseSpreadPips: 1.9,
    minLot: 0.01,
    maxLot: 30,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: 2.1,
    swapShort: -4.9,
    isOpen: true,
    description: 'Oil-sensitive JPY cross.',
  },
  {
    symbol: 'GBP/AUD',
    name: 'British Pound vs Australian Dollar',
    base: 'GBP',
    quote: 'AUD',
    category: 'MINOR',
    digits: 5,
    pipSize: 0.0001,
    contractSize: 100000,
    baseSpreadPips: 2.4,
    minLot: 0.01,
    maxLot: 25,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: -2.7,
    swapShort: 0.6,
    isOpen: true,
    description: 'Wide-range major cross.',
  },
  {
    symbol: 'USD/SGD',
    name: 'US Dollar vs Singapore Dollar',
    base: 'USD',
    quote: 'SGD',
    category: 'MINOR',
    digits: 5,
    pipSize: 0.0001,
    contractSize: 100000,
    baseSpreadPips: 2.2,
    minLot: 0.01,
    maxLot: 30,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: 1.8,
    swapShort: -4.4,
    isOpen: true,
    description: 'Asian financial hub currency pair.',
  },
  {
    symbol: 'USD/INR',
    name: 'US Dollar vs Indian Rupee',
    base: 'USD',
    quote: 'INR',
    category: 'MINOR',
    digits: 4,
    pipSize: 0.001,
    contractSize: 100000,
    baseSpreadPips: 3.5,
    minLot: 0.01,
    maxLot: 20,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: 3.2,
    swapShort: -6.8,
    isOpen: true,
    description: 'Emerging Asian FX pair.',
  },
  {
    symbol: 'XAG/USD',
    name: 'Silver Spot vs US Dollar',
    base: 'XAG',
    quote: 'USD',
    category: 'METALS',
    digits: 3,
    pipSize: 0.01,
    contractSize: 5000,
    baseSpreadPips: 2.5,
    minLot: 0.01,
    maxLot: 20,
    lotStep: 0.01,
    leverageMax: 5000,
    commissionPerLot: 0,
    swapLong: -6.4,
    swapShort: 1.5,
    isOpen: true,
    description: 'Spot Silver (5,000 oz per 1.00 lot).',
  },
];

const BASE_PRICES: Record<string, number> = {
  'EUR/USD': 1.0845,
  'GBP/USD': 1.2682,
  'USD/JPY': 152.45,
  'USD/CHF': 0.8842,
  'AUD/USD': 0.6548,
  'USD/CAD': 1.3895,
  'NZD/USD': 0.5945,
  'EUR/GBP': 0.8551,
  'EUR/JPY': 165.32,
  'GBP/JPY': 193.35,
  'EUR/AUD': 1.6562,
  'EUR/CHF': 0.9589,
  'AUD/JPY': 99.82,
  'CAD/JPY': 109.71,
  'GBP/AUD': 1.9367,
  'USD/SGD': 1.3415,
  'USD/INR': 84.65,
  'XAU/USD': 2642.5,
  'XAG/USD': 30.85,
};

export class ForexMarketEngine extends EventEmitter {
  private instruments: Map<string, ForexInstrument> = new Map();
  private quotes: Map<string, TickQuote> = new Map();
  private candles: Map<string, Map<Timeframe, Candle[]>> = new Map();
  private spreadMarkupPips = 0;
  private timer: NodeJS.Timeout | null = null;
  private rateRefreshTimer: NodeJS.Timeout | null = null;
  private isActiveFn: () => boolean = () => true;
  private idleTickCounter = 0;

  public setActiveCheck(fn: () => boolean) {
    this.isActiveFn = fn;
  }

  constructor(customInstruments?: ForexInstrument[]) {
    super();
    const list = customInstruments && customInstruments.length > 0 ? customInstruments : DEFAULT_INSTRUMENTS;
    for (const inst of list) {
      this.instruments.set(inst.symbol, { ...inst });
    }
    this.seedInitialHistory();
  }

  public setSpreadMarkupPips(markup: number) {
    this.spreadMarkupPips = Math.max(0, markup);
  }

  public getInstruments(): ForexInstrument[] {
    return Array.from(this.instruments.values());
  }

  public getInstrument(symbol: string): ForexInstrument | undefined {
    return this.instruments.get(symbol);
  }

  public updateInstrument(symbol: string, updates: Partial<ForexInstrument>): ForexInstrument | null {
    const existing = this.instruments.get(symbol);
    if (!existing) return null;
    const updated = { ...existing, ...updates, symbol: existing.symbol };
    this.instruments.set(symbol, updated);
    return updated;
  }

  public addInstrument(input: {
    symbol: string;
    name: string;
    category?: 'MAJOR' | 'MINOR' | 'METALS';
    initialPrice: number;
    baseSpreadPips?: number;
    digits?: number;
  }): ForexInstrument {
    const symbol = input.symbol.trim().toUpperCase();
    if (!symbol.includes('/')) {
      throw new Error('Symbol must be in BASE/QUOTE format (e.g. EUR/CAD).');
    }
    if (this.instruments.has(symbol)) {
      throw new Error(`${symbol} already exists.`);
    }
    const [base, quote] = symbol.split('/');
    const isJpy = quote === 'JPY';
    const digits = input.digits ?? (isJpy ? 3 : 5);
    const pipSize = isJpy ? 0.01 : Math.pow(10, -(digits - 1));
    const inst: ForexInstrument = {
      symbol,
      name: input.name.trim() || `${base} vs ${quote}`,
      base,
      quote,
      category: input.category || 'MINOR',
      digits,
      pipSize,
      contractSize: 100000,
      baseSpreadPips: Number(input.baseSpreadPips ?? 1.8),
      minLot: 0.01,
      maxLot: 50,
      lotStep: 0.01,
      leverageMax: 5000,
      commissionPerLot: 0,
      swapLong: -2.0,
      swapShort: 0.5,
      isOpen: true,
      description: `Custom Desk pair ${symbol}`,
    };
    this.instruments.set(symbol, inst);
    BASE_PRICES[symbol] = Number(input.initialPrice) || 1.0;

    // Seed candles & quote for the new instrument immediately
    const nowSec = Math.floor(Date.now() / 1000);
    const tfMap = new Map<Timeframe, Candle[]>();
    const stepMap: Record<Timeframe, number> = {
      '1m': 60, '5m': 300, '15m': 900, '1H': 3600, '4H': 14400, '1D': 86400, '1W': 604800, '1M': 2592000,
    };
    for (const tf of ['1m', '5m', '15m', '1H', '4H', '1D', '1W', '1M'] as Timeframe[]) {
      const step = stepMap[tf];
      const aligned = Math.floor(nowSec / step) * step;
      const arr: Candle[] = [];
      let p = BASE_PRICES[symbol];
      for (let i = 150; i >= 0; i--) {
        const open = this.roundPrice(p, digits);
        const close = this.roundPrice(open + (Math.random() - 0.5) * pipSize * 10, digits);
        arr.push({
          time: aligned - i * step,
          open,
          high: this.roundPrice(Math.max(open, close) + pipSize * 3, digits),
          low: this.roundPrice(Math.min(open, close) - pipSize * 3, digits),
          close,
        });
        p = close;
      }
      tfMap.set(tf, arr);
    }
    this.candles.set(symbol, tfMap);
    this.updateQuoteFromMid(inst, BASE_PRICES[symbol], BASE_PRICES[symbol], BASE_PRICES[symbol], BASE_PRICES[symbol]);
    return inst;
  }

  public getQuotes(): TickQuote[] {
    return Array.from(this.quotes.values());
  }

  public getQuote(symbol: string): TickQuote | undefined {
    return this.quotes.get(symbol);
  }

  public getCandles(symbol: string, timeframe: Timeframe = '15m'): Candle[] {
    return this.candles.get(symbol)?.get(timeframe) ?? [];
  }

  private roundPrice(price: number, digits: number): number {
    return Number(price.toFixed(digits));
  }

  private seedInitialHistory() {
    const nowSec = Math.floor(Date.now() / 1000);
    const timeframes: Timeframe[] = ['1m', '5m', '15m', '1H', '4H', '1D', '1W', '1M'];

    for (const inst of this.instruments.values()) {
      const baseMid = BASE_PRICES[inst.symbol] ?? 1.0;
      const tfMap = new Map<Timeframe, Candle[]>();

      for (const tf of timeframes) {
        const step = TIMEFRAME_SECONDS[tf];
        const alignedNow = Math.floor(nowSec / step) * step;
        const count =
          tf === '1M' ? 36 : tf === '1W' ? 104 : tf === '1D' ? 220 : tf === '4H' || tf === '1H' ? 600 : 400;
        const arr: Candle[] = new Array(count);
        let nextOpen = baseMid;
        const volScale = inst.symbol === 'XAU/USD' ? 2.2 : inst.pipSize * 7;
        const tfMult = Math.min(Math.sqrt(step / 60), 5);

        // Walk backward from baseMid so the latest candle connects seamlessly with zero cliff
        for (let idx = count - 1; idx >= 0; idx--) {
          const i = count - 1 - idx;
          const t = alignedNow - i * step;
          const close = this.roundPrice(nextOpen, inst.digits);
          const delta = (Math.random() - 0.5) * volScale * tfMult;
          const open = this.roundPrice(Math.max(inst.pipSize * 10, close - delta), inst.digits);
          const wickUp = Math.random() * volScale * 0.75 * tfMult;
          const wickDown = Math.random() * volScale * 0.75 * tfMult;
          const high = this.roundPrice(Math.max(open, close) + wickUp, inst.digits);
          const low = this.roundPrice(Math.min(open, close) - wickDown, inst.digits);
          arr[idx] = { time: t, open, high, low, close };
          nextOpen = open;
        }
        tfMap.set(tf, arr);
      }

      this.candles.set(inst.symbol, tfMap);
      const latestClose = tfMap.get('1m')!.slice(-1)[0].close;
      const open24h = tfMap.get('1D')!.slice(-2)[0]?.open ?? latestClose;
      this.updateQuoteFromMid(inst, latestClose, open24h, latestClose * 1.003, latestClose * 0.997);
    }
  }

  private updateQuoteFromMid(
    inst: ForexInstrument,
    mid: number,
    open24h: number,
    high24h: number,
    low24h: number
  ): TickQuote {
    const jitter = (Math.random() - 0.5) * 0.2;
    const totalSpreadPips = Math.max(0.2, Number((inst.baseSpreadPips + this.spreadMarkupPips + jitter).toFixed(1)));
    const halfSpread = (totalSpreadPips * inst.pipSize) / 2;
    const bid = this.roundPrice(mid - halfSpread, inst.digits);
    const ask = this.roundPrice(mid + halfSpread, inst.digits);
    const change24h = this.roundPrice(mid - open24h, inst.digits);
    const changePct24h = Number(((change24h / open24h) * 100).toFixed(2));

    const quote: TickQuote = {
      symbol: inst.symbol,
      bid,
      ask,
      mid: this.roundPrice(mid, inst.digits),
      spreadPips: totalSpreadPips,
      high24h: this.roundPrice(Math.max(high24h, ask), inst.digits),
      low24h: this.roundPrice(Math.min(low24h, bid), inst.digits),
      open24h: this.roundPrice(open24h, inst.digits),
      change24h,
      changePct24h,
      timestamp: Date.now(),
    };
    this.quotes.set(inst.symbol, quote);
    return quote;
  }

  public async seedLiveRatesIfAvailable(reseedHistory = true) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      const [fxRes, xauRes, xagRes] = await Promise.allSettled([
        fetch('https://open.er-api.com/v6/latest/USD', { signal: controller.signal }),
        fetch('https://api.gold-api.com/price/XAU', { signal: controller.signal }),
        fetch('https://api.gold-api.com/price/XAG', { signal: controller.signal }),
      ]);
      clearTimeout(timeout);

      let updatedCount = 0;

      if (fxRes.status === 'fulfilled' && fxRes.value.ok) {
        const data = (await fxRes.value.json()) as { rates?: Record<string, number> };
        const rates = data?.rates;
        if (rates) {
          const allRates: Record<string, number> = { ...rates, USD: 1 };
          for (const inst of this.instruments.values()) {
            if (inst.category === 'METALS') continue;
            const rBase = allRates[inst.base];
            const rQuote = allRates[inst.quote];
            if (rBase && rQuote) {
              BASE_PRICES[inst.symbol] = rQuote / rBase;
              updatedCount++;
            }
          }
        }
      }

      if (xauRes.status === 'fulfilled' && xauRes.value.ok) {
        const xau = (await xauRes.value.json()) as { price?: number };
        if (xau?.price && xau.price > 0) {
          BASE_PRICES['XAU/USD'] = xau.price;
          updatedCount++;
        }
      }

      if (xagRes.status === 'fulfilled' && xagRes.value.ok) {
        const xag = (await xagRes.value.json()) as { price?: number };
        if (xag?.price && xag.price > 0) {
          BASE_PRICES['XAG/USD'] = xag.price;
          updatedCount++;
        }
      }

      if (updatedCount > 0) {
        if (reseedHistory) {
          this.seedInitialHistory();
        }
        console.log(`[ForexMarketEngine] Synced ${updatedCount} live FX & Metals spot rates`);
      }
    } catch {
      console.log('[ForexMarketEngine] Using offline baseline FX rates');
    }
  }

  public start() {
    if (this.timer) return;
    this.seedLiveRatesIfAvailable(true).catch(() => {});
    this.timer = setInterval(() => this.stepTick(), 700);
    this.rateRefreshTimer = setInterval(() => {
      if (this.isActiveFn()) {
        this.seedLiveRatesIfAvailable(false).catch(() => {});
      }
    }, 5 * 60 * 1000);
  }

  public stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.rateRefreshTimer) {
      clearInterval(this.rateRefreshTimer);
      this.rateRefreshTimer = null;
    }
  }

  private stepTick() {
    if (!this.isActiveFn()) {
      this.idleTickCounter = (this.idleTickCounter + 1) % 14;
      if (this.idleTickCounter !== 0) return;
    }
    const nowSec = Math.floor(Date.now() / 1000);
    const updatedQuotes: TickQuote[] = [];
    const timeframes: Timeframe[] = ['1m', '5m', '15m', '1H', '4H', '1D', '1W', '1M'];

    for (const inst of this.instruments.values()) {
      const prev = this.quotes.get(inst.symbol);
      if (!prev) continue;
      if (!inst.isOpen) {
        updatedQuotes.push(prev);
        continue;
      }

      // Realistic mean-reverting micro-tick
      const anchor = BASE_PRICES[inst.symbol] ?? prev.mid;
      const pull = (anchor - prev.mid) * 0.002;
      const stepScale = inst.symbol === 'XAU/USD' ? 0.45 : inst.pipSize * 1.4;
      const noise = (Math.random() - 0.5) * stepScale;
      const nextMid = this.roundPrice(Math.max(inst.pipSize * 10, prev.mid + pull + noise), inst.digits);

      const quote = this.updateQuoteFromMid(inst, nextMid, prev.open24h, prev.high24h, prev.low24h);
      updatedQuotes.push(quote);

      // Update candles across all timeframes
      const tfMap = this.candles.get(inst.symbol);
      if (tfMap) {
        for (const tf of timeframes) {
          const arr = tfMap.get(tf);
          if (!arr || arr.length === 0) continue;
          const period = TIMEFRAME_SECONDS[tf];
          const bucket = Math.floor(nowSec / period) * period;
          const last = arr[arr.length - 1];
          if (last.time === bucket) {
            last.close = nextMid;
            if (nextMid > last.high) last.high = nextMid;
            if (nextMid < last.low) last.low = nextMid;
          } else if (bucket > last.time) {
            arr.push({
              time: bucket,
              open: last.close,
              high: Math.max(last.close, nextMid),
              low: Math.min(last.close, nextMid),
              close: nextMid,
            });
            if (arr.length > 300) arr.shift();
          }
        }
      }
    }

    this.emit('ticks', updatedQuotes);
  }
}
