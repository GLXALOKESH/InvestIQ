'use client';

import { useState, useRef } from 'react';
import type { Market, SSEEvent, AnalysisResult } from '@/types';
import TickerInput from '@/components/TickerInput';
import AgentProgress from '@/components/AgentProgress';
import ScoreGauge from '@/components/ScoreGauge';
import MetricsTable from '@/components/MetricsTable';
import BullBearPanel from '@/components/BullBearPanel';
import ThesisSummary from '@/components/ThesisSummary';
import RiskFlags from '@/components/RiskFlags';
import GroundingBadge from '@/components/GroundingBadge';
import PriceChart from '@/components/PriceChart';

export default function Home() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [events, setEvents] = useState<SSEEvent[]>([]);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const eventSourceRef = useRef<EventSource | null>(null);

  const startAnalysis = async (ticker: string, market: Market) => {
    // Reset state
    setIsAnalyzing(true);
    setEvents([]);
    setResult(null);
    setError(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticker, market }),
      });

      if (!response.ok) {
        throw new Error('Failed to start analysis');
      }

      if (!response.body) {
        throw new Error('No response body');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.substring(6);
            try {
              const event = JSON.parse(dataStr) as SSEEvent;
              setEvents((prev) => [...prev, event]);

              if (event.type === 'complete' && event.data) {
                setResult(event.data as AnalysisResult);
                setIsAnalyzing(false);
              } else if (event.type === 'error') {
                setError(event.message);
                setIsAnalyzing(false);
              }
            } catch (err) {
              console.error('Failed to parse SSE data:', err);
            }
          }
        }
      }
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An error occurred');
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      {/* Header */}
      <header className="text-center mb-12 animate-fade-in-up">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
          <span className="bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
            ThesisForge
          </span>{' '}
          <span className="text-white">AI</span>
        </h1>
        <p className="text-lg text-[var(--text-secondary)] max-w-2xl mx-auto">
          Autonomous Multi-Agent Equity Research. Enter a ticker to deploy a panel of AI agents that debate, verify, and score the investment thesis.
        </p>
      </header>

      {/* Input Section */}
      <div className={`transition-all duration-700 ease-in-out ${result || events.length > 0 ? 'mb-8' : 'mt-20'}`}>
        <TickerInput onSubmit={startAnalysis} isLoading={isAnalyzing} />
      </div>

      {error && (
        <div className="glass-card border-red-500/50 bg-red-500/10 p-4 text-red-200 text-center mb-8 animate-fade-in">
          ❌ {error}
        </div>
      )}

      {/* Progress Section */}
      {events.length > 0 && (
        <AgentProgress events={events} isComplete={!!result || !!error} />
      )}

      {/* Results Section */}
      {result && (
        <div className="space-y-6 animate-fade-in">
          {/* Header */}
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold">{result.companyName}</h2>
            <p className="text-[var(--text-muted)] font-mono mt-1">{result.resolvedSymbol} • {result.market} Market</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Score */}
            <div className="lg:col-span-1">
              <ScoreGauge 
                score={result.metrics.growthPotentialScore} 
                verdict={result.metrics.verdictBand} 
                emoji={result.metrics.verdictEmoji} 
              />
            </div>

            {/* Right Column: Metrics */}
            <div className="lg:col-span-2">
              <MetricsTable 
                subScores={result.metrics.subScores} 
                fundamentals={result.fundamentals} 
                revenueCAGR={result.metrics.revenueCAGR}
                sixMonthMomentum={result.metrics.sixMonthMomentum}
              />
            </div>
          </div>

          {/* Debate Panel */}
          <BullBearPanel bull={result.bull} bear={result.bear} />

          {/* Thesis & Verification */}
          <ThesisSummary judge={result.judge} />
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <GroundingBadge verifier={result.verifier} />
            <RiskFlags risks={result.judge.keyRisks} />
          </div>

          {/* Price Chart */}
          <PriceChart data={result.priceHistory} momentum={result.metrics.sixMonthMomentum} />
        </div>
      )}
    </div>
  );
}
