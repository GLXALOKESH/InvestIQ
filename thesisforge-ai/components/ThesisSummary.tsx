'use client';

import type { JudgeVerdict } from '@/types';

interface ThesisSummaryProps {
  judge: JudgeVerdict;
}

export default function ThesisSummary({ judge }: ThesisSummaryProps) {
  const getVerdictClass = (verdict: string) => {
    switch (verdict) {
      case 'Strong Growth Candidate': return 'verdict-strong';
      case 'Promising Growth': return 'verdict-promising';
      case 'Moderate/Mixed': return 'verdict-moderate';
      case 'Weak Growth Signal': return 'verdict-weak';
      case 'High Risk/Avoid': return 'verdict-avoid';
      default: return 'verdict-moderate';
    }
  };

  return (
    <div id="thesis-summary" className="glass-card-strong p-8 mt-6 animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <h2 className="text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
          <span className="text-2xl">📝</span>
          Final Investment Thesis
        </h2>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-muted)] uppercase tracking-wider">Confidence</span>
            <div className="w-24 h-2 bg-white/5 rounded-full overflow-hidden">
              <div 
                className="h-full bg-[var(--accent-blue)] rounded-full transition-all duration-1000"
                style={{ width: `${judge.confidence}%` }}
              />
            </div>
            <span className="text-sm font-mono font-medium">{Math.round(judge.confidence)}%</span>
          </div>
          <span className={`badge ${getVerdictClass(judge.verdict)}`}>
            {judge.verdict}
          </span>
        </div>
      </div>

      <div className="prose prose-invert max-w-none">
        <p className="text-[var(--text-primary)] text-lg leading-relaxed mb-6 font-serif">
          {judge.thesisSummary}
        </p>
      </div>
      
      <div className="border-t border-white/10 pt-5 mt-2">
        <h4 className="text-sm font-semibold text-[var(--text-secondary)] mb-3 flex items-center gap-2">
          <span>🚀</span> Key Drivers
        </h4>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {judge.keyDrivers.map((driver, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-[var(--text-secondary)] bg-white/5 p-3 rounded-lg">
              <span className="text-emerald-400 mt-0.5">✓</span>
              <span>{driver}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
