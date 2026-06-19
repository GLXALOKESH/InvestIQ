import type { Fundamentals, PricePoint, Market } from '@/types';
import fs from 'fs';
import path from 'path';

import YahooFinance from 'yahoo-finance2';
const yahooFinance = new (YahooFinance as any)();

/**
 * Fetch stock fundamentals from Yahoo Finance.
 * Falls back to demo cache for pre-cached tickers on failure.
 */
export async function fetchFundamentals(
  resolvedSymbol: string,
  market: Market,
  originalTicker: string
): Promise<Fundamentals> {
  try {
    const result: any = await (yahooFinance as any).quoteSummary(resolvedSymbol, {
      modules: [
        'price',
        'summaryDetail',
        'financialData',
        'defaultKeyStatistics',
        'incomeStatementHistory',
        'earningsTrend',
      ],
    });

    const price = result.price;
    const summary = result.summaryDetail;
    const financial = result.financialData;
    const keyStats = result.defaultKeyStatistics;
    const incomeHistory = result.incomeStatementHistory;

    // Extract 3-year revenue series for CAGR
    const revenueHistory: { date: string; revenue: number }[] = [];
    if (incomeHistory?.incomeStatementHistory) {
      for (const stmt of incomeHistory.incomeStatementHistory) {
        if (stmt.totalRevenue) {
          revenueHistory.push({
            date: stmt.endDate instanceof Date
              ? stmt.endDate.toISOString().split('T')[0]
              : String(stmt.endDate),
            revenue: typeof stmt.totalRevenue === 'number' ? stmt.totalRevenue : 0,
          });
        }
      }
    }

    const fundamentals: Fundamentals = {
      ticker: originalTicker,
      resolvedSymbol,
      market,
      companyName: price?.shortName || price?.longName || resolvedSymbol,
      currentPrice: price?.regularMarketPrice || 0,
      marketCap: price?.marketCap || 0,
      trailingPE: summary?.trailingPE ?? keyStats?.trailingEps ?? null,
      forwardPE: summary?.forwardPE ?? keyStats?.forwardPE ?? null,
      pegRatio: keyStats?.pegRatio ?? null,
      returnOnEquity: financial?.returnOnEquity ?? null,
      debtToEquity: financial?.debtToEquity ?? null,
      revenueGrowth: financial?.revenueGrowth ?? null,
      earningsGrowth: financial?.earningsGrowth ?? null,
      profitMargins: financial?.profitMargins ?? null,
      operatingMargins: financial?.operatingMargins ?? null,
      targetMeanPrice: financial?.targetMeanPrice ?? null,
      recommendationKey: financial?.recommendationKey ?? null,
      freeCashflow: financial?.freeCashflow ?? null,
      revenueHistory: revenueHistory.reverse(), // oldest first
      currency: price?.currency || 'USD',
    };

    return fundamentals;
  } catch (error) {
    console.warn(`Live fetch failed for ${resolvedSymbol}, trying demo cache...`, error);
    return loadDemoCache(resolvedSymbol, market, originalTicker);
  }
}

/**
 * Fetch 6-month price history for sparkline chart and momentum calc.
 */
export async function fetchPriceHistory(
  resolvedSymbol: string
): Promise<PricePoint[]> {
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const result: any[] = await (yahooFinance as any).historical(resolvedSymbol, {
      period1: sixMonthsAgo,
      interval: '1d',
    });

    return result.map((item) => ({
      date:
        item.date instanceof Date
          ? item.date.toISOString().split('T')[0]
          : String(item.date),
      close: item.close ?? item.adjClose ?? 0,
    }));
  } catch (error) {
    console.warn(`Price history fetch failed for ${resolvedSymbol}`, error);
    return [];
  }
}

/**
 * Load pre-cached demo data as fallback.
 */
function loadDemoCache(
  resolvedSymbol: string,
  market: Market,
  originalTicker: string
): Fundamentals {
  const cacheFileName = resolvedSymbol.replace('.', '_') + '.json';
  const cachePath = path.join(process.cwd(), 'data', 'demoCache', cacheFileName);

  if (fs.existsSync(cachePath)) {
    const cached = JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
    return cached as Fundamentals;
  }

  // Return a minimal structure if no cache exists
  throw new Error(
    `Failed to fetch data for ${resolvedSymbol} and no demo cache found. ` +
    `Please check the ticker symbol and try again.`
  );
}
