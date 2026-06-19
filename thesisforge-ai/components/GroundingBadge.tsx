'use client';

import { useState } from 'react';
import type { VerifierResult } from '@/types';

interface GroundingBadgeProps {
  verifier: VerifierResult;
}

export default function GroundingBadge({ verifier }: GroundingBadgeProps) {
  const [expanded, setExpanded] = useState(false);

  const { isGrounded, unverifiedCount, totalChecked, flaggedClaims } = verifier;

  return (
    <div id="grounding-badge" className="mt-6 animate-fade-in-up" style={{ animationDelay: '0.6s' }}>
      <button 
        onClick={() => setExpanded(!expanded)}
        className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all duration-300 ${
          isGrounded 
            ? 'bg-emerald-950/30 border-emerald-500/30 hover:bg-emerald-900/40 text-emerald-100' 
            : 'bg-amber-950/30 border-amber-500/30 hover:bg-amber-900/40 text-amber-100'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="text-xl">{isGrounded ? '✅' : '⚠️'}</span>
          <div className="text-left">
            <h4 className="font-semibold text-sm">
              {isGrounded 
                ? 'AI Grounding Check Passed' 
                : `${unverifiedCount} Unverified Claims Detected`}
            </h4>
            <p className={`text-xs ${isGrounded ? 'text-emerald-400/80' : 'text-amber-400/80'} mt-0.5`}>
              {isGrounded 
                ? `All ${totalChecked} numeric claims verified against source metrics.` 
                : `${unverifiedCount} out of ${totalChecked} numeric claims need manual review.`}
            </p>
          </div>
        </div>
        <div className={`transform transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`}>
          ▼
        </div>
      </button>

      {expanded && flaggedClaims.length > 0 && (
        <div className="mt-2 p-4 bg-black/20 rounded-xl border border-white/5 animate-fade-in">
          <ul className="space-y-2">
            {flaggedClaims.map((claim, idx) => (
              <li key={idx} className="text-xs text-amber-200/80 flex items-start gap-2">
                <span className="text-amber-500 mt-0.5">•</span>
                <span>{claim}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
