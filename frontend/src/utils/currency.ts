import { apiFetch } from './api';

export let INR_PER_USD = 85;
export let EUR_PER_USD = 0.92;
export let fxRateSource: 'live' | 'fallback' = 'fallback';

let lastFetchedAt = 0;

export async function fetchLiveFxRates(): Promise<{ USD: number; EUR: number; INR: number; source: 'live' | 'fallback' }> {
  if (Date.now() - lastFetchedAt < 30 * 60 * 1000 && lastFetchedAt > 0) {
    return { USD: 1, EUR: EUR_PER_USD, INR: INR_PER_USD, source: fxRateSource };
  }
  try {
    const data = await apiFetch<{
      rates?: { USD: number; EUR: number; INR: number };
      source?: 'live' | 'fallback';
    }>('/api/market/fx-rates');
    if (data?.rates?.INR && Number.isFinite(data.rates.INR)) {
      INR_PER_USD = data.rates.INR;
    }
    if (data?.rates?.EUR && Number.isFinite(data.rates.EUR)) {
      EUR_PER_USD = data.rates.EUR;
    }
    fxRateSource = data?.source || 'fallback';
    lastFetchedAt = Date.now();
  } catch {
    // Keep existing fallback rates
  }
  return { USD: 1, EUR: EUR_PER_USD, INR: INR_PER_USD, source: fxRateSource };
}

export function formatDeskMoney(usd: number, displayCurrency: 'INR' | 'USD') {
  const safe = Number(usd) || 0;
  const inr = safe * INR_PER_USD;
  if (displayCurrency === 'INR') {
    return {
      primary: `₹${inr.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
      secondary: `$${safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`,
    };
  }
  return {
    primary: `$${safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    secondary: `₹${inr.toLocaleString('en-IN', { maximumFractionDigits: 0 })} INR`,
  };
}
