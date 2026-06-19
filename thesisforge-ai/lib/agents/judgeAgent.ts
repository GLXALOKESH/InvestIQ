import type { JudgeVerdict, ComputedMetrics, BullAnalysis, BearAnalysis } from '@/types';
import { JudgeVerdictSchema } from '@/types';
import { getGroqClient, MODELS } from './llmClients';
import { getJudgeSystemPrompt, getJudgeUserPrompt } from '@/lib/prompts/judgePrompt';

/**
 * Judge Agent — synthesizes bull + bear + metrics into final verdict.
 * Uses Groq llama-3.3-70b-versatile (best reasoning available free).
 * Validates output with Zod. Retries once on validation failure.
 */
export async function runJudgeAgent(
  ticker: string,
  metrics: ComputedMetrics,
  bull: BullAnalysis,
  bear: BearAnalysis
): Promise<JudgeVerdict> {
  const client = getGroqClient();
  const metricsJson = JSON.stringify(metricsForPrompt(metrics), null, 2);
  const bullJson = JSON.stringify(bull, null, 2);
  const bearJson = JSON.stringify(bear, null, 2);

  const systemPrompt = getJudgeSystemPrompt();
  const userPrompt = getJudgeUserPrompt(
    ticker,
    metrics.growthPotentialScore,
    metrics.verdictBand,
    metricsJson,
    bullJson,
    bearJson
  );

  let lastError: Error | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await client.chat.completions.create({
        model: MODELS.JUDGE,
        messages: [
          { role: 'system', content: systemPrompt + (attempt > 0 ? '\nReturn ONLY valid JSON, no markdown fences.' : '') },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.2,
        max_tokens: 768,
      });

      const content = response.choices[0]?.message?.content?.trim() || '';
      const parsed = extractJSON(content);
      const validated = JudgeVerdictSchema.parse(parsed);
      return validated;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.warn(`Judge agent attempt ${attempt + 1} failed:`, lastError.message);
    }
  }

  // Fallback — anchor verdict to the pre-computed score
  console.error('Judge agent failed after retries, using fallback');
  const score = metrics.growthPotentialScore;
  let verdict: JudgeVerdict['verdict'] = 'Moderate/Mixed';
  if (score >= 80) verdict = 'Strong Growth Candidate';
  else if (score >= 60) verdict = 'Promising Growth';
  else if (score >= 40) verdict = 'Moderate/Mixed';
  else if (score >= 20) verdict = 'Weak Growth Signal';
  else verdict = 'High Risk/Avoid';

  return {
    verdict,
    thesisSummary: `Based on the computed metrics, ${ticker} receives a Growth Potential Score of ${score}/100 (${metrics.verdictBand}). The analysis incorporates fundamental data including revenue growth, profitability, valuation, and momentum indicators. Investors should conduct further due diligence before making investment decisions.`,
    keyDrivers: bull.bullPoints.slice(0, 2),
    keyRisks: bear.bearPoints.slice(0, 2),
    confidence: Math.max(20, Math.min(80, score)),
  };
}

/**
 * Extract JSON from a string that might be wrapped in markdown fences.
 */
function extractJSON(content: string): unknown {
  let cleaned = content
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0]);
  }

  return JSON.parse(cleaned);
}

/**
 * Flatten metrics into a clean object for the prompt.
 */
function metricsForPrompt(metrics: ComputedMetrics) {
  const f = metrics.fundamentals;
  return {
    ticker: f.ticker,
    resolvedSymbol: f.resolvedSymbol,
    companyName: f.companyName,
    currentPrice: f.currentPrice,
    currency: f.currency,
    marketCap: f.marketCap,
    trailingPE: f.trailingPE,
    forwardPE: f.forwardPE,
    pegRatio: f.pegRatio,
    returnOnEquity: f.returnOnEquity,
    debtToEquity: f.debtToEquity,
    revenueGrowth: f.revenueGrowth,
    earningsGrowth: f.earningsGrowth,
    profitMargins: f.profitMargins,
    operatingMargins: f.operatingMargins,
    freeCashflow: f.freeCashflow,
    targetMeanPrice: f.targetMeanPrice,
    recommendationKey: f.recommendationKey,
    growthPotentialScore: metrics.growthPotentialScore,
    verdictBand: metrics.verdictBand,
    sixMonthMomentum: metrics.sixMonthMomentum,
    revenueCAGR: metrics.revenueCAGR,
  };
}
