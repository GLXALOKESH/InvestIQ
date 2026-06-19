'use client';

import type { BullAnalysis, BearAnalysis } from '@/types';

interface BullBearPanelProps {
  bull: BullAnalysis;
  bear: BearAnalysis;
}

export default function BullBearPanel({ bull, bear }: BullBearPanelProps) {
  return (
    <div
      id="bull-bear-panel"
      className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-fade-in-up"
      style={{ animationDelay: '0.3s' }}
    >
      {/* Bull Card */}
      <div className="glass-card overflow-hidden group">
        {/* Gradient header */}
        <div className="h-1 bg-gradient-to-r from-emerald-500 to-green-400" />
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <span className="text-2xl">🐂</span>
              <span className="bg-gradient-to-r from-emerald-400 to-green-300 bg-clip-text text-transparent">
                Bull Case
              </span>
            </h3>
            <span className={`badge badge-${bull.conviction}`}>
              {bull.conviction}
            </span>
          </div>

          <ul className="space-y-3 mb-5">
            {bull.bullPoints.map((point, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 text-sm text-[var(--text-secondary)] leading-relaxed"
              >
                <span className="text-emerald-400 mt-0.5 flex-shrink-0">▸</span>
                <span className="group-hover:text-[var(--text-primary)] transition-colors duration-300">
                  {point}
                </span>
              </li>
            ))}
          </ul>

          <div className="border-t border-white/5 pt-4">
            <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider mb-1">
              Top Catalyst
            </p>
            <p className="text-sm text-emerald-300 font-medium">
              ⚡ {bull.topCatalyst}
            </p>
          </div>
        </div>
      </div>

      {/* Bear Card */}
      <div className="glass-card overflow-hidden group">
        {/* Gradient header */}
        <div className="h-1 bg-gradient-to-r from-red-500 to-rose-400" />
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <span className="text-2xl">🐻</span>
              <span className="bg-gradient-to-r from-red-400 to-rose-300 bg-clip-text text-transparent">
                Bear Case
              </span>
            </h3>
            <span className={`badge badge-${bear.conviction}`}>
              {bear.conviction}
            </span>
          </div>

          <ul className="space-y-3 mb-5">
            {bear.bearPoints.map((point, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 text-sm text-[var(--text-secondary)] leading-relaxed"
              >
                <span className="text-red-400 mt-0.5 flex-shrink-0">▸</span>
                <span className="group-hover:text-[var(--text-primary)] transition-colors duration-300">
                  {point}
                </span>
              </li>
            ))}
          </ul>

          <div className="border-t border-white/5 pt-4">
            <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider mb-1">
              Top Risk
            </p>
            <p className="text-sm text-red-300 font-medium">
              ⚠️ {bear.topRisk}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
