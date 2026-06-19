'use client';

import { useEffect, useState } from 'react';

interface ScoreGaugeProps {
  score: number;
  verdict: string;
  emoji: string;
}

export default function ScoreGauge({ score, verdict, emoji }: ScoreGaugeProps) {
  const [animatedScore, setAnimatedScore] = useState(0);

  useEffect(() => {
    // Animate the score counting up
    const duration = 1500;
    const steps = 60;
    const increment = score / steps;
    let current = 0;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      current = Math.min(score, Math.round(increment * step));
      setAnimatedScore(current);
      if (step >= steps) clearInterval(timer);
    }, duration / steps);

    return () => clearInterval(timer);
  }, [score]);

  // SVG gauge calculations
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (animatedScore / 100) * circumference;

  // Color based on score
  const getColor = () => {
    if (score >= 80) return '#10b981';
    if (score >= 60) return '#3b82f6';
    if (score >= 40) return '#f59e0b';
    if (score >= 20) return '#ef4444';
    return '#ef4444';
  };

  const getGlowColor = () => {
    if (score >= 80) return 'rgba(16, 185, 129, 0.3)';
    if (score >= 60) return 'rgba(59, 130, 246, 0.3)';
    if (score >= 40) return 'rgba(245, 158, 11, 0.3)';
    return 'rgba(239, 68, 68, 0.3)';
  };

  return (
    <div
      id="score-gauge"
      className="glass-card-strong p-8 flex flex-col items-center justify-center animate-fade-in-up"
    >
      <div
        className="relative"
        style={{ filter: `drop-shadow(0 0 30px ${getGlowColor()})` }}
      >
        <svg width="220" height="220" viewBox="0 0 220 220">
          {/* Background circle */}
          <circle
            cx="110"
            cy="110"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="12"
          />
          {/* Score arc */}
          <circle
            cx="110"
            cy="110"
            r={radius}
            fill="none"
            stroke={getColor()}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 110 110)"
            className="gauge-circle transition-all duration-1000"
          />
          {/* Score gradient overlay */}
          <circle
            cx="110"
            cy="110"
            r={radius}
            fill="none"
            stroke="url(#scoreGradient)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform="rotate(-90 110 110)"
            className="gauge-circle transition-all duration-1000"
            opacity="0.3"
          />
          <defs>
            <linearGradient id="scoreGradient" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="white" stopOpacity="0.5" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>

        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-5xl font-bold tracking-tight score-number" style={{ color: getColor() }}>
            {animatedScore}
          </span>
          <span className="text-sm text-[var(--text-muted)] font-medium mt-1">
            / 100
          </span>
        </div>
      </div>

      {/* Verdict */}
      <div className="mt-5 text-center">
        <span className="text-2xl mr-2">{emoji}</span>
        <span className="text-lg font-semibold" style={{ color: getColor() }}>
          {verdict}
        </span>
      </div>

      <p className="text-xs text-[var(--text-muted)] mt-2 text-center">
        Growth Potential Score
      </p>
    </div>
  );
}
