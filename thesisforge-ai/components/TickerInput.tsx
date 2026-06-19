'use client';

import { useState } from 'react';
import type { Market } from '@/types';

interface TickerInputProps {
  onSubmit: (ticker: string, market: Market) => void;
  isLoading: boolean;
}

export default function TickerInput({ onSubmit, isLoading }: TickerInputProps) {
  const [ticker, setTicker] = useState('');
  const [market, setMarket] = useState<Market>('US');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (ticker.trim() && !isLoading) {
      onSubmit(ticker.trim().toUpperCase(), market);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-lg mx-auto" id="ticker-form">
      {/* Ticker Input */}
      <div className="relative mb-5">
        <label htmlFor="ticker-input" className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
          Stock Ticker
        </label>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] text-lg">
            🔎
          </span>
          <input
            id="ticker-input"
            type="text"
            value={ticker}
            onChange={(e) => setTicker(e.target.value.toUpperCase())}
            placeholder={market === 'US' ? 'e.g. NVDA, TSLA, AAPL' : 'e.g. RELIANCE, TCS, INFY'}
            className="w-full pl-12 pr-4 py-4 bg-[var(--bg-glass)] border border-[var(--border-glass)] rounded-2xl text-[var(--text-primary)] text-lg font-medium placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-blue)] focus:ring-2 focus:ring-[var(--accent-blue)]/20 transition-all duration-300"
            disabled={isLoading}
            autoComplete="off"
            autoFocus
          />
        </div>
      </div>

      {/* Market Toggle */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
          Market
        </label>
        <div className="market-toggle">
          <button
            type="button"
            id="market-us"
            className={`market-toggle-btn flex-1 ${market === 'US' ? 'active' : ''}`}
            onClick={() => setMarket('US')}
            disabled={isLoading}
          >
            🇺🇸 US Market
          </button>
          <button
            type="button"
            id="market-india"
            className={`market-toggle-btn flex-1 ${market === 'India' ? 'active' : ''}`}
            onClick={() => setMarket('India')}
            disabled={isLoading}
          >
            🇮🇳 India (NSE)
          </button>
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        id="generate-btn"
        className="btn-primary w-full flex items-center justify-center gap-3 text-lg"
        disabled={!ticker.trim() || isLoading}
      >
        {isLoading ? (
          <>
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Analyzing...
          </>
        ) : (
          <>
            ⚡ Generate Thesis
          </>
        )}
      </button>

      {/* Resolved symbol hint */}
      {ticker.trim() && (
        <p className="mt-3 text-center text-sm text-[var(--text-muted)] animate-fade-in">
          Will resolve to: <span className="font-mono text-[var(--accent-cyan)]">
            {market === 'India' && !ticker.includes('.') ? `${ticker.toUpperCase()}.NS` : ticker.toUpperCase()}
          </span>
        </p>
      )}
    </form>
  );
}
