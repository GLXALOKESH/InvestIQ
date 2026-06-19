'use client';

import type { SubScores, Fundamentals } from '@/types';
import { extractDisplayMetrics } from '@/lib/analysis/metrics';

interface MetricsTableProps {
  subScores: SubScores;
  fundamentals: Fundamentals;
  revenueCAGR: number | null;
  sixMonthMomentum: number | null;
}

const SCORE_LABELS: { key: keyof SubScores; label: string; weight: string }[] = [
  { key: 'revenueGrowth', label: 'Revenue Growth', weight: '25%' },
  { key: 'earningsGrowth', label: 'Earnings Growth', weight: '20%' },
  { key: 'profitability', label: 'Profitability', weight: '15%' },
  { key: 'valuation', label: 'Valuation (PEG)', weight: '15%' },
  { key: 'financialHealth', label: 'Financial Health', weight: '15%' },
  { key: 'priceMomentum', label: 'Price Momentum', weight: '10%' },
];

function getBarColor(value: number): string {
  if (value >= 75) return '#10b981';
  if (value >= 50) return '#3b82f6';
  if (value >= 30) return '#f59e0b';
  return '#ef4444';
}

export default function MetricsTable({
  subScores,
  fundamentals,
  revenueCAGR,
  sixMonthMomentum,
}: MetricsTableProps) {
  const displayMetrics = extractDisplayMetrics(fundamentals);

  return (
    <div id="metrics-table" className="glass-card p-6 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
      <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-5 flex items-center gap-2">
        <span className="text-xl">📊</span>
        Score Breakdown
        <span className="text-xs font-normal text-[var(--text-muted)] ml-auto">
          Each computed in code, not by AI
        </span>
      </h2>

      {/* Sub-score bars */}
      <div className="space-y-4 mb-6">
        {SCORE_LABELS.map(({ key, label, weight }, idx) => {
          const value = Math.round(subScores[key]);
          return (
            <div key={key} className="group">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
                  {label}
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-[var(--text-muted)]">{weight}</span>
                  <span className="text-sm font-semibold font-mono" style={{ color: getBarColor(value) }}>
                    {value}
                  </span>
                </div>
              </div>
              <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full progress-bar-fill transition-all duration-300"
                  style={{
                    width: `${value}%`,
                    background: `linear-gradient(90deg, ${getBarColor(value)}, ${getBarColor(value)}dd)`,
                    animationDelay: `${idx * 150}ms`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Divider */}
      <div className="border-t border-white/5 my-5" />

      {/* Raw metrics grid */}
      <h3 className="text-sm font-semibold text-[var(--text-secondary)] mb-3 uppercase tracking-wider">
        Raw Fundamentals
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {Object.entries(displayMetrics).map(([key, value]) => (
          <div
            key={key}
            className="bg-white/[0.02] rounded-lg p-3 hover:bg-white/[0.05] transition-colors"
          >
            <p className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider mb-1">
              {key}
            </p>
            <p className="text-sm font-semibold text-[var(--text-primary)] font-mono">
              {value}
            </p>
          </div>
        ))}

        {/* Additional computed metrics */}
        {revenueCAGR !== null && (
          <div className="bg-white/[0.02] rounded-lg p-3 hover:bg-white/[0.05] transition-colors">
            <p className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider mb-1">
              Revenue CAGR
            </p>
            <p className="text-sm font-semibold text-[var(--text-primary)] font-mono">
              {(revenueCAGR * 100).toFixed(1)}%
            </p>
          </div>
        )}
        {sixMonthMomentum !== null && (
          <div className="bg-white/[0.02] rounded-lg p-3 hover:bg-white/[0.05] transition-colors">
            <p className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider mb-1">
              6M Momentum
            </p>
            <p className="text-sm font-semibold font-mono" style={{
              color: sixMonthMomentum >= 0 ? '#10b981' : '#ef4444'
            }}>
              {sixMonthMomentum >= 0 ? '+' : ''}{(sixMonthMomentum * 100).toFixed(1)}%
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
