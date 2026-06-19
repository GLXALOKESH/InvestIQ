'use client';

import { useMemo } from 'react';
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip
} from 'recharts';
import type { PricePoint } from '@/types';

interface PriceChartProps {
  data: PricePoint[];
  momentum: number | null;
}

export default function PriceChart({ data, momentum }: PriceChartProps) {
  const chartData = useMemo(() => {
    return data.map(d => ({
      ...d,
      date: new Date(d.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    }));
  }, [data]);

  if (!data || data.length === 0) return null;

  const isPositive = momentum === null || momentum >= 0;
  const gradientColors = isPositive 
    ? ['rgba(16, 185, 129, 0.5)', 'rgba(16, 185, 129, 0)'] 
    : ['rgba(239, 68, 68, 0.5)', 'rgba(239, 68, 68, 0)'];
  const strokeColor = isPositive ? '#10b981' : '#ef4444';

  const minPrice = Math.min(...data.map(d => d.close));
  const maxPrice = Math.max(...data.map(d => d.close));
  const padding = (maxPrice - minPrice) * 0.1;

  return (
    <div id="price-chart" className="glass-card p-6 mt-6 animate-fade-in-up" style={{ animationDelay: '0.7s' }}>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
          <span>📉</span> 6-Month Price History
        </h3>
        {momentum !== null && (
          <span className={`text-sm font-semibold font-mono ${isPositive ? 'text-emerald-400' : 'text-red-400'}`}>
            {isPositive ? '+' : ''}{(momentum * 100).toFixed(2)}%
          </span>
        )}
      </div>

      <div className="h-[200px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={gradientColors[0]} stopOpacity={0.8}/>
                <stop offset="95%" stopColor={gradientColors[1]} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <XAxis 
              dataKey="date" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: 'var(--text-muted)', fontSize: 12 }}
              minTickGap={30}
            />
            <YAxis 
              domain={[minPrice - padding, maxPrice + padding]} 
              hide={true} 
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'var(--bg-secondary)', 
                border: '1px solid var(--border-glass)',
                borderRadius: '8px',
                color: 'var(--text-primary)',
                fontFamily: 'var(--font-sans)'
              }}
              itemStyle={{ color: 'var(--text-primary)', fontWeight: 600 }}
              labelStyle={{ color: 'var(--text-muted)', marginBottom: '4px' }}
              formatter={(value: any) => [Number(value).toFixed(2), 'Close']}
            />
            <Area 
              type="monotone" 
              dataKey="close" 
              stroke={strokeColor} 
              strokeWidth={2}
              fillOpacity={1} 
              fill="url(#colorPrice)" 
              animationDuration={1500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
