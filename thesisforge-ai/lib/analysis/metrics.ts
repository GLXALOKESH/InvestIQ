import type { Fundamentals, PricePoint } from '@/types';

/**
 * Clamp a value between 0 and 100.
 */
function clamp(value: number): number {
  return Math.max(0, Math.min(100, value));
}

/**
 * Calculate revenue CAGR from historical revenue data.
 * Uses the oldest and newest data points.
 */
export function calculateCAGR(
  revenueHistory: { date: string; revenue: number }[]
): number | null {
  if (revenueHistory.length < 2) return null;

  const oldest = revenueHistory[0];
  const newest = revenueHistory[revenueHistory.length - 1];

  if (oldest.revenue <= 0 || newest.revenue <= 0) return null;

  const years =
    (new Date(newest.date).getTime() - new Date(oldest.date).getTime()) /
    (365.25 * 24 * 60 * 60 * 1000);

  if (years <= 0) return null;

  return Math.pow(newest.revenue / oldest.revenue, 1 / years) - 1;
}

/**
 * Calculate 6-month price momentum as percentage change.
 */
export function calculateMomentum(priceHistory: PricePoint[]): number | null {
  if (priceHistory.length < 2) return null;

  const startPrice = priceHistory[0].close;
  const endPrice = priceHistory[priceHistory.length - 1].close;

  if (startPrice <= 0) return null;

  return (endPrice - startPrice) / startPrice;
}

/**
 * Revenue Growth sub-score (weight: 25%)
 * Formula: revenueGrowth / 0.30 * 100, clamped 0–100
 */
export function revenueGrowthScore(revenueGrowth: number | null): number {
  if (revenueGrowth === null) return 50; // neutral if missing
  return clamp((revenueGrowth / 0.30) * 100);
}

/**
 * Earnings Growth sub-score (weight: 20%)
 * Formula: earningsGrowth / 0.25 * 100, clamped 0–100
 */
export function earningsGrowthScore(earningsGrowth: number | null): number {
  if (earningsGrowth === null) return 50;
  return clamp((earningsGrowth / 0.25) * 100);
}

/**
 * Profitability sub-score (weight: 15%)
 * Formula: operatingMargins / 0.25 * 100, clamped 0–100
 */
export function profitabilityScore(operatingMargins: number | null): number {
  if (operatingMargins === null) return 50;
  return clamp((operatingMargins / 0.25) * 100);
}

/**
 * Valuation sub-score (weight: 15%)
 * Formula: (3 - pegRatio) / 3 * 100, clamped 0–100
 * Fallback to forwardPE band if PEG missing
 */
export function valuationScore(
  pegRatio: number | null,
  forwardPE: number | null
): number {
  if (pegRatio !== null && pegRatio > 0) {
    return clamp(((3 - pegRatio) / 3) * 100);
  }

  // Fallback: forwardPE band scoring
  if (forwardPE !== null && forwardPE > 0) {
    if (forwardPE < 15) return 85;
    if (forwardPE < 25) return 65;
    if (forwardPE < 40) return 45;
    if (forwardPE < 60) return 25;
    return 10;
  }

  return 50; // neutral
}

/**
 * Financial Health sub-score (weight: 15%)
 * Formula: (150 - debtToEquity) / 150 * 100, +10 bonus if freeCashflow > 0
 */
export function financialHealthScore(
  debtToEquity: number | null,
  freeCashflow: number | null
): number {
  let score = 50; // neutral if D/E missing

  if (debtToEquity !== null) {
    score = clamp(((150 - debtToEquity) / 150) * 100);
  }

  if (freeCashflow !== null && freeCashflow > 0) {
    score = clamp(score + 10);
  }

  return score;
}

/**
 * Price Momentum sub-score (weight: 10%)
 * Formula: (6moMomentum) / 0.20 * 100, clamped 0–100
 */
export function momentumScore(sixMonthMomentum: number | null): number {
  if (sixMonthMomentum === null) return 50;
  return clamp((sixMonthMomentum / 0.20) * 100);
}

/**
 * Compute all raw metric values for display purposes.
 */
export function extractDisplayMetrics(f: Fundamentals) {
  return {
    'P/E (Trailing)': f.trailingPE !== null ? f.trailingPE.toFixed(1) : 'N/A',
    'P/E (Forward)': f.forwardPE !== null ? f.forwardPE.toFixed(1) : 'N/A',
    'PEG Ratio': f.pegRatio !== null ? f.pegRatio.toFixed(2) : 'N/A',
    'ROE': f.returnOnEquity !== null ? (f.returnOnEquity * 100).toFixed(1) + '%' : 'N/A',
    'D/E Ratio': f.debtToEquity !== null ? f.debtToEquity.toFixed(1) : 'N/A',
    'Revenue Growth': f.revenueGrowth !== null ? (f.revenueGrowth * 100).toFixed(1) + '%' : 'N/A',
    'Earnings Growth': f.earningsGrowth !== null ? (f.earningsGrowth * 100).toFixed(1) + '%' : 'N/A',
    'Operating Margin': f.operatingMargins !== null ? (f.operatingMargins * 100).toFixed(1) + '%' : 'N/A',
    'Profit Margin': f.profitMargins !== null ? (f.profitMargins * 100).toFixed(1) + '%' : 'N/A',
    'Free Cash Flow': f.freeCashflow !== null ? formatCurrency(f.freeCashflow, f.currency) : 'N/A',
    'Market Cap': formatCurrency(f.marketCap, f.currency),
    'Current Price': f.currency + ' ' + f.currentPrice.toFixed(2),
    'Target Price': f.targetMeanPrice !== null ? f.currency + ' ' + f.targetMeanPrice.toFixed(2) : 'N/A',
    'Recommendation': f.recommendationKey || 'N/A',
  };
}

function formatCurrency(value: number, currency: string): string {
  const absValue = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (absValue >= 1e12) return `${sign}${currency} ${(absValue / 1e12).toFixed(2)}T`;
  if (absValue >= 1e9) return `${sign}${currency} ${(absValue / 1e9).toFixed(2)}B`;
  if (absValue >= 1e6) return `${sign}${currency} ${(absValue / 1e6).toFixed(2)}M`;
  return `${sign}${currency} ${absValue.toFixed(0)}`;
}
