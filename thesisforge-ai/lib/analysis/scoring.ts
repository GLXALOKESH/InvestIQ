import type { Fundamentals, SubScores, ComputedMetrics, PricePoint } from '@/types';
import {
  revenueGrowthScore,
  earningsGrowthScore,
  profitabilityScore,
  valuationScore,
  financialHealthScore,
  momentumScore,
  calculateMomentum,
  calculateCAGR,
} from './metrics';

/**
 * Weights for each sub-score factor.
 */
const WEIGHTS = {
  revenueGrowth: 0.25,
  earningsGrowth: 0.20,
  profitability: 0.15,
  valuation: 0.15,
  financialHealth: 0.15,
  priceMomentum: 0.10,
} as const;

/**
 * Verdict bands based on Growth Potential Score.
 */
function getVerdictBand(score: number): { verdict: string; emoji: string } {
  if (score >= 80) return { verdict: 'Strong Growth Candidate', emoji: '🚀' };
  if (score >= 60) return { verdict: 'Promising Growth', emoji: '📈' };
  if (score >= 40) return { verdict: 'Moderate / Mixed', emoji: '⚖️' };
  if (score >= 20) return { verdict: 'Weak Growth Signal', emoji: '📉' };
  return { verdict: 'High Risk / Avoid', emoji: '⚠️' };
}

/**
 * Compute the full Growth Potential Score and all sub-scores.
 * This is the deterministic engine — no LLM involvement.
 */
export function computeGrowthScore(
  fundamentals: Fundamentals,
  priceHistory: PricePoint[]
): ComputedMetrics {
  const sixMonthMomentum = calculateMomentum(priceHistory);
  const revenueCAGR = calculateCAGR(fundamentals.revenueHistory);

  const subScores: SubScores = {
    revenueGrowth: revenueGrowthScore(fundamentals.revenueGrowth),
    earningsGrowth: earningsGrowthScore(fundamentals.earningsGrowth),
    profitability: profitabilityScore(fundamentals.operatingMargins),
    valuation: valuationScore(fundamentals.pegRatio, fundamentals.forwardPE),
    financialHealth: financialHealthScore(
      fundamentals.debtToEquity,
      fundamentals.freeCashflow
    ),
    priceMomentum: momentumScore(sixMonthMomentum),
  };

  // Weighted sum
  const rawScore =
    WEIGHTS.revenueGrowth * subScores.revenueGrowth +
    WEIGHTS.earningsGrowth * subScores.earningsGrowth +
    WEIGHTS.profitability * subScores.profitability +
    WEIGHTS.valuation * subScores.valuation +
    WEIGHTS.financialHealth * subScores.financialHealth +
    WEIGHTS.priceMomentum * subScores.priceMomentum;

  const growthPotentialScore = Math.round(
    Math.max(0, Math.min(100, rawScore))
  );

  const { verdict, emoji } = getVerdictBand(growthPotentialScore);

  return {
    fundamentals,
    subScores,
    growthPotentialScore,
    verdictBand: verdict,
    verdictEmoji: emoji,
    sixMonthMomentum,
    revenueCAGR,
  };
}
