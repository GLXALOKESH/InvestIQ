'use client';

import { useEffect, useRef } from 'react';
import type { SSEEvent } from '@/types';

interface AgentProgressProps {
  events: SSEEvent[];
  isComplete: boolean;
}

const STEP_ICONS: Record<string, string> = {
  status: '⚙️',
  fundamentals: '📊',
  metrics: '🧮',
  bull: '🐂',
  bear: '🐻',
  judge: '⚖️',
  verifier: '🔎',
  priceHistory: '📈',
  news: '📰',
  error: '❌',
  complete: '🎉',
};

export default function AgentProgress({ events, isComplete }: AgentProgressProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events]);

  if (events.length === 0) return null;

  return (
    <div
      id="agent-progress"
      className={`glass-card p-5 mb-6 transition-all duration-500 ${
        isComplete ? 'max-h-48 overflow-hidden' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider flex items-center gap-2">
          <span className={`inline-block w-2 h-2 rounded-full ${isComplete ? 'bg-[var(--accent-green)]' : 'bg-[var(--accent-cyan)] animate-pulse'}`} />
          Pipeline Trace
        </h3>
        {isComplete && (
          <span className="text-xs text-[var(--text-muted)]">
            {events.length} steps completed
          </span>
        )}
      </div>

      <div
        ref={scrollRef}
        className={`space-y-1.5 overflow-y-auto pr-2 ${
          isComplete ? 'max-h-32' : 'max-h-64'
        }`}
      >
        {events.map((event, idx) => {
          const isLast = idx === events.length - 1 && !isComplete;
          return (
            <div
              key={idx}
              className="agent-step flex items-start gap-3 py-1.5"
              style={{ animationDelay: `${idx * 50}ms` }}
            >
              <span
                className={`agent-step-dot mt-1.5 ${
                  isLast ? 'active' : 'done'
                }`}
              />
              <div className="flex-1 min-w-0">
                <p className={`text-sm leading-relaxed ${
                  isLast ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
                }`}>
                  <span className="mr-1.5">
                    {STEP_ICONS[event.type] || '▸'}
                  </span>
                  {event.message}
                </p>
                <span className="text-[10px] text-[var(--text-muted)] font-mono">
                  {formatTimestamp(event.timestamp)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function formatTimestamp(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}
