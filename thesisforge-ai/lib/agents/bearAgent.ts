import type { BearAnalysis, ComputedMetrics, NewsHeadline } from '@/types';
import { BearAnalysisSchema } from '@/types';
import { getOpenRouterClient, MODELS } from './llmClients';
import { getBearSystemPrompt, getBearUserPrompt } from '@/lib/prompts/bearPrompt';

/**
 * Bear Agent — argues the skeptical/risk case using OpenRouter free model.
 * Different LLM provider than Bull = genuine model diversity.
 * Validates output with Zod. Retries once on validation failure.
 */
export async function runBearAgent(
  ticker: string,
  metrics: ComputedMetrics,
  headlines: NewsHeadline[]
): Promise<BearAnalysis> {
  const client = getOpenRouterClient();
  const metricsJson = JSON.stringify(metricsForPrompt(metrics), null, 2);
  const headlineText = headlines.map((h) => h.title).join('; ') || 'No recent headlines available';

  const systemPrompt = getBearSystemPrompt();
  const userPrompt = getBearUserPrompt(ticker, metricsJson, headlineText);

  let lastError: Error | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await client.chat.completions.create({
        model: MODELS.BEAR,
        messages: [
          { role: 'system', content: systemPrompt + (attempt > 0 ? '\nReturn ONLY valid JSON, no markdown fences.' : '') },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.3,
        max_tokens: 512,
      });

      const content = response.choices[0]?.message?.content?.trim() || '';
      const parsed = extractJSON(content);
      const validated = BearAnalysisSchema.parse(parsed);
      return validated;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.warn(`Bear agent attempt ${attempt + 1} failed:`, lastError.message);
    }
  }

  // Fallback if both attempts fail
  console.error('Bear agent failed after retries, using fallback');
  return {
    bearPoints: [
      `${ticker} faces typical market and competitive risks.`,
      'Valuation metrics warrant careful consideration.',
      'Macro-economic headwinds could impact performance.',
      'Investors should monitor upcoming earnings closely.',
    ],
    topRisk: 'General market and valuation concerns',
    conviction: 'low',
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
