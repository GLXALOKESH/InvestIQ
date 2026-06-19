import type { Market } from '@/types';

/**
 * Resolves a user-entered ticker to the correct Yahoo Finance symbol.
 * - US: use ticker as-is (e.g., "NVDA", "TSLA")
 * - India: append ".NS" for NSE (e.g., "RELIANCE" → "RELIANCE.NS")
 */
export function resolveTicker(ticker: string, market: Market): string {
  const cleaned = ticker.trim().toUpperCase();

  if (market === 'India') {
    // If user already typed .NS or .BO, respect that
    if (cleaned.endsWith('.NS') || cleaned.endsWith('.BO')) {
      return cleaned;
    }
    return `${cleaned}.NS`;
  }

  return cleaned;
}
