import type { VerifierResult, JudgeVerdict, ComputedMetrics } from '@/types';

/**
 * Non-LLM Verifier — pure function that checks every numeric claim
 * in the Judge's output against source metrics.
 *
 * Extracts numeric tokens from thesisSummary + keyDrivers + keyRisks,
 * checks each against the source data (5% tolerance).
 *
 * This is a zero-LLM-token operation and a key architectural differentiator.
 */
export function verifyJudgeOutput(
  judge: JudgeVerdict,
  metrics: ComputedMetrics
): VerifierResult {
  // Collect all text from the judge's output
  const allText = [
    judge.thesisSummary,
    ...judge.keyDrivers,
    ...judge.keyRisks,
  ].join(' ');

  // Extract all numbers from the text
  const numberPattern = /(?<!\w)(-?\d+\.?\d*%?)\b/g;
  const matches = [...allText.matchAll(numberPattern)];

  // Build the set of "known" numbers from source data
  const knownNumbers = buildKnownNumbers(metrics);

  const flaggedClaims: string[] = [];
  let totalChecked = 0;

  for (const match of matches) {
    const raw = match[1];
    const num = parseNumber(raw);
    if (num === null) continue;

    // Skip trivially small numbers (0, 1, 2) or the score itself
    if (Math.abs(num) <= 2 || num === metrics.growthPotentialScore) continue;

    // Skip confidence value
    if (num === judge.confidence) continue;

    totalChecked++;

    if (!isNumberGrounded(num, knownNumbers)) {
      // Find the sentence containing this number
      const sentence = findSentenceContaining(allText, raw);
      flaggedClaims.push(
        `Unverified figure "${raw}" in: "${sentence}"`
      );
    }
  }

  return {
    unverifiedCount: flaggedClaims.length,
    totalChecked,
    flaggedClaims,
    isGrounded: flaggedClaims.length === 0,
  };
}

/**
 * Build a set of known numeric values from the source metrics.
 * Includes raw values and common transformations (percentages, etc).
 */
function buildKnownNumbers(metrics: ComputedMetrics): number[] {
  const f = metrics.fundamentals;
  const nums: number[] = [];

  // Add all numeric fundamentals
  const values = [
    f.currentPrice,
    f.marketCap,
    f.trailingPE,
    f.forwardPE,
    f.pegRatio,
    f.returnOnEquity,
    f.debtToEquity,
    f.revenueGrowth,
    f.earningsGrowth,
    f.profitMargins,
    f.operatingMargins,
    f.targetMeanPrice,
    f.freeCashflow,
    metrics.growthPotentialScore,
    metrics.sixMonthMomentum,
    metrics.revenueCAGR,
  ];

  for (const v of values) {
    if (v !== null && v !== undefined) {
      nums.push(v);
      // Also store percentage representation (e.g., 0.15 → 15)
      if (Math.abs(v) < 1 && v !== 0) {
        nums.push(v * 100);
      }
    }
  }

  // Add sub-scores
  const ss = metrics.subScores;
  nums.push(
    ss.revenueGrowth,
    ss.earningsGrowth,
    ss.profitability,
    ss.valuation,
    ss.financialHealth,
    ss.priceMomentum
  );

  // Add revenue history values
  for (const rh of f.revenueHistory) {
    nums.push(rh.revenue);
    // Common shorthand: billions
    if (rh.revenue > 1e9) {
      nums.push(rh.revenue / 1e9);
    }
    if (rh.revenue > 1e6) {
      nums.push(rh.revenue / 1e6);
    }
  }

  // Market cap in various units
  if (f.marketCap > 1e12) nums.push(f.marketCap / 1e12);
  if (f.marketCap > 1e9) nums.push(f.marketCap / 1e9);

  // Free cashflow in various units
  if (f.freeCashflow !== null) {
    if (Math.abs(f.freeCashflow) > 1e9) nums.push(f.freeCashflow / 1e9);
    if (Math.abs(f.freeCashflow) > 1e6) nums.push(f.freeCashflow / 1e6);
  }

  return nums;
}

/**
 * Check if a number is "grounded" — matches any known number within 5% tolerance.
 */
function isNumberGrounded(num: number, knownNumbers: number[]): boolean {
  for (const known of knownNumbers) {
    if (known === 0) {
      if (num === 0) return true;
      continue;
    }

    const diff = Math.abs(num - known) / Math.abs(known);
    if (diff <= 0.05) return true;
  }

  return false;
}

/**
 * Parse a number string, handling percentage signs.
 */
function parseNumber(raw: string): number | null {
  const isPercent = raw.endsWith('%');
  const cleaned = raw.replace('%', '');
  const num = parseFloat(cleaned);
  if (isNaN(num)) return null;
  return isPercent ? num : num;
}

/**
 * Find the sentence containing a given substring.
 */
function findSentenceContaining(text: string, substring: string): string {
  const idx = text.indexOf(substring);
  if (idx === -1) return substring;

  // Find sentence boundaries
  let start = idx;
  while (start > 0 && text[start - 1] !== '.' && text[start - 1] !== '\n') {
    start--;
  }

  let end = idx + substring.length;
  while (end < text.length && text[end] !== '.' && text[end] !== '\n') {
    end++;
  }

  return text.slice(start, end + 1).trim().slice(0, 120);
}
