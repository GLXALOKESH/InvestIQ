import { z } from 'zod';

// ─── Market Types ───────────────────────────────────────────
export type Market = 'US' | 'India';

// ─── Data Layer Types ───────────────────────────────────────
export interface Fundamentals {
  ticker: string;
  resolvedSymbol: string;
  market: Market;
  companyName: string;
  currentPrice: number;
  marketCap: number;
  trailingPE: number | null;
  forwardPE: number | null;
  pegRatio: number | null;
  returnOnEquity: number | null;
  debtToEquity: number | null;
  revenueGrowth: number | null;
  earningsGrowth: number | null;
  profitMargins: number | null;
  operatingMargins: number | null;
  targetMeanPrice: number | null;
  recommendationKey: string | null;
  freeCashflow: number | null;
  revenueHistory: { date: string; revenue: number }[];
  currency: string;
}

export interface PricePoint {
  date: string;
  close: number;
}

export interface NewsHeadline {
  title: string;
  pubDate: string;
}

// ─── Metrics & Scoring Types ────────────────────────────────
export interface SubScores {
  revenueGrowth: number;       // 0–100
  earningsGrowth: number;      // 0–100
  profitability: number;       // 0–100
  valuation: number;           // 0–100
  financialHealth: number;     // 0–100
  priceMomentum: number;       // 0–100
}

export interface ComputedMetrics {
  fundamentals: Fundamentals;
  subScores: SubScores;
  growthPotentialScore: number; // 0–100
  verdictBand: string;
  verdictEmoji: string;
  sixMonthMomentum: number | null;
  revenueCAGR: number | null;
}

// ─── Agent Output Types ─────────────────────────────────────
export const BullAnalysisSchema = z.object({
  bullPoints: z.array(z.string()).length(4),
  topCatalyst: z.string(),
  conviction: z.enum(['high', 'medium', 'low']),
});
export type BullAnalysis = z.infer<typeof BullAnalysisSchema>;

export const BearAnalysisSchema = z.object({
  bearPoints: z.array(z.string()).length(4),
  topRisk: z.string(),
  conviction: z.enum(['high', 'medium', 'low']),
});
export type BearAnalysis = z.infer<typeof BearAnalysisSchema>;

export const JudgeVerdictSchema = z.object({
  verdict: z.enum([
    'Strong Growth Candidate',
    'Promising Growth',
    'Moderate/Mixed',
    'Weak Growth Signal',
    'High Risk/Avoid',
  ]),
  thesisSummary: z.string(),
  keyDrivers: z.array(z.string()),
  keyRisks: z.array(z.string()),
  confidence: z.number().min(0).max(100),
});
export type JudgeVerdict = z.infer<typeof JudgeVerdictSchema>;

// ─── Verifier Types ─────────────────────────────────────────
export interface VerifierResult {
  unverifiedCount: number;
  totalChecked: number;
  flaggedClaims: string[];
  isGrounded: boolean;
}

// ─── SSE Event Types ────────────────────────────────────────
export type SSEEventType =
  | 'status'
  | 'fundamentals'
  | 'metrics'
  | 'bull'
  | 'bear'
  | 'judge'
  | 'verifier'
  | 'priceHistory'
  | 'news'
  | 'error'
  | 'complete';

export interface SSEEvent {
  type: SSEEventType;
  message: string;
  data?: unknown;
  timestamp: number;
}

// ─── Full Analysis Result ───────────────────────────────────
export interface AnalysisResult {
  ticker: string;
  resolvedSymbol: string;
  market: Market;
  companyName: string;
  fundamentals: Fundamentals;
  metrics: ComputedMetrics;
  bull: BullAnalysis;
  bear: BearAnalysis;
  judge: JudgeVerdict;
  verifier: VerifierResult;
  priceHistory: PricePoint[];
  news: NewsHeadline[];
}
