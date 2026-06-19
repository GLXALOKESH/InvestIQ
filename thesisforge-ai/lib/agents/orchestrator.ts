import type { Market, SSEEvent, AnalysisResult } from '@/types';
import { resolveTicker } from '@/lib/data/resolveTicker';
import { fetchFundamentals, fetchPriceHistory } from '@/lib/data/fetchFundamentals';
import { fetchNews } from '@/lib/data/fetchNews';
import { computeGrowthScore } from '@/lib/analysis/scoring';
import { runBullAgent } from './bullAgent';
import { runBearAgent } from './bearAgent';
import { runJudgeAgent } from './judgeAgent';
import { verifyJudgeOutput } from './verifier';

/**
 * Main orchestrator — runs the full analysis pipeline and yields SSE events.
 *
 * Pipeline:
 * 1. Resolve ticker
 * 2. Fetch fundamentals + news + price history (parallel)
 * 3. Compute deterministic metrics & Growth Potential Score
 * 4. Run Bull + Bear agents (parallel, different providers)
 * 5. Run Judge agent (synthesizes both sides)
 * 6. Run Verifier (pure function, no LLM)
 * 7. Return complete result
 */
export async function* runAnalysisPipeline(
  ticker: string,
  market: Market
): AsyncGenerator<SSEEvent> {
  const startTime = Date.now();

  // ── Step 1: Resolve ticker ────────────────────────────────
  yield createEvent('status', '🔍 Resolving ticker symbol...');

  const resolvedSymbol = resolveTicker(ticker, market);
  yield createEvent('status', `✅ Resolved to ${resolvedSymbol}`);

  // ── Step 2: Fetch data (parallel) ─────────────────────────
  yield createEvent('status', `📊 Fetching fundamentals for ${resolvedSymbol}...`);

  const [fundamentals, priceHistory, news] = await Promise.all([
    fetchFundamentals(resolvedSymbol, market, ticker),
    fetchPriceHistory(resolvedSymbol),
    fetchNews(ticker),
  ]);

  yield createEvent('fundamentals', `✅ Fetched data for ${fundamentals.companyName}`, {
    companyName: fundamentals.companyName,
    currentPrice: fundamentals.currentPrice,
    currency: fundamentals.currency,
    marketCap: fundamentals.marketCap,
  });

  yield createEvent('news', `📰 Found ${news.length} recent headlines`, news);
  yield createEvent('priceHistory', `📈 Loaded ${priceHistory.length} days of price data`, priceHistory);

  // ── Step 3: Compute deterministic metrics ─────────────────
  yield createEvent('status', '🧮 Computing Growth Potential Score...');

  const metrics = computeGrowthScore(fundamentals, priceHistory);

  yield createEvent('metrics', `✅ Growth Potential Score: ${metrics.growthPotentialScore}/100 (${metrics.verdictEmoji} ${metrics.verdictBand})`, metrics);

  // ── Step 4: Bull + Bear agents (parallel) ─────────────────
  yield createEvent('status', '🤖 Bull and Bear agents debating (parallel, two providers)...');

  const [bull, bear] = await Promise.all([
    runBullAgent(ticker, metrics, news),
    runBearAgent(ticker, metrics, news),
  ]);

  yield createEvent('bull', `🐂 Bull agent: conviction ${bull.conviction}`, bull);
  yield createEvent('bear', `🐻 Bear agent: conviction ${bear.conviction}`, bear);

  // ── Step 5: Judge agent ───────────────────────────────────
  yield createEvent('status', '⚖️ Judge synthesizing verdict...');

  const judge = await runJudgeAgent(ticker, metrics, bull, bear);

  yield createEvent('judge', `⚖️ Verdict: ${judge.verdict} (confidence: ${judge.confidence}%)`, judge);

  // ── Step 6: Verifier ──────────────────────────────────────
  yield createEvent('status', '🔎 Verifying claims against source data...');

  const verifier = verifyJudgeOutput(judge, metrics);

  yield createEvent('verifier',
    verifier.isGrounded
      ? `✅ All ${verifier.totalChecked} numeric claims verified against source data`
      : `⚠️ ${verifier.unverifiedCount} of ${verifier.totalChecked} figures need review`,
    verifier
  );

  // ── Step 7: Complete ──────────────────────────────────────
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

  const result: AnalysisResult = {
    ticker,
    resolvedSymbol,
    market,
    companyName: fundamentals.companyName,
    fundamentals,
    metrics,
    bull,
    bear,
    judge,
    verifier,
    priceHistory,
    news,
  };

  yield createEvent('complete', `🎉 Analysis complete in ${elapsed}s`, result);
}

/**
 * Create a typed SSE event.
 */
function createEvent(
  type: SSEEvent['type'],
  message: string,
  data?: unknown
): SSEEvent {
  return {
    type,
    message,
    data,
    timestamp: Date.now(),
  };
}
