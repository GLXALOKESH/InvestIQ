'use client';

interface RiskFlagsProps {
  risks: string[];
}

export default function RiskFlags({ risks }: RiskFlagsProps) {
  if (!risks || risks.length === 0) return null;

  return (
    <div id="risk-flags" className="glass-card p-6 mt-6 animate-fade-in-up border-l-4 border-l-[var(--accent-amber)]" style={{ animationDelay: '0.5s' }}>
      <h3 className="text-base font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
        <span>⚠️</span> Key Risk Factors
      </h3>
      <ul className="space-y-3">
        {risks.map((risk, i) => (
          <li key={i} className="flex items-start gap-3 text-sm text-[var(--text-secondary)]">
            <span className="text-[var(--accent-amber)] mt-0.5">•</span>
            <span>{risk}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
