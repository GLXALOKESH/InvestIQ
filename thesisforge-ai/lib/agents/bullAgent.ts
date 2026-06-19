import type { BullAnalysis, ComputedMetrics, NewsHeadline } from '@/types';
import { BullAnalysisSchema } from '@/types';
import { getGroqClient, MODELS } from './llmClients';
import { getBullSystemPrompt, getBullUserPrompt } from '@/lib/prompts/bullPrompt';

/**
 * Bull Agent — argues the growth/optimistic case using Groq llama-3.1-8b-instant.
 * Validates output with Zod. Retries once on validation failure.
 */
export async function runBullAgent(
  ticker: string,
  metrics: ComputedMetrics,
  headlines: NewsHeadline[]
): Promise<BullAnalysis> {
  const client = getGroqClient();
  const metricsJson = JSON.stringify(metricsForPrompt(metrics), null, 2);
  const headlineText = headlines.map((h) => h.title).join('; ') || 'No recent headlines available';

  const systemPrompt = getBullSystemPrompt();
  const userPrompt = getBullUserPrompt(ticker, metricsJson, headlineText);

  let lastError: Error | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await client.chat.completions.create({
        model: MODELS.BULL,
        messages: [
          { role: 'system', content: systemPrompt + (attempt > 0 ? '\nReturn ONLY valid JSON, no markdown fences.' : '') },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.3,
        max_tokens: 512,
      });

      const content = response.choices[0]?.message?.content?.trim() || '';
      const parsed = extractJSON(content);
      const validated = BullAnalysisSchema.parse(parsed);
      return validated;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.warn(`Bull agent attempt ${attempt + 1} failed:`, lastError.message);
    }
  }

  // Fallback if both attempts fail
  console.error('Bull agent failed after retries, using fallback');
  return {
    bullPoints: [
      `${ticker} shows potential based on available market data.`,
      'Revenue metrics indicate continued business operations.',
      'The company maintains market presence in its sector.',
      'Forward-looking estimates suggest ongoing relevance.',
    ],
    topCatalyst: 'Market position and operational continuity',
    conviction: 'low',
  };
}

/**
 * Extract JSON from a string that might be wrapped in markdown fences.
 */
function extractJSON(content: string): unknown {
  // Remove markdown code fences if present
  let cleaned = content
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  // Try to find JSON object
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
