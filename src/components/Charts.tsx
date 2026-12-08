'use client';

import React, { useState } from 'react';

interface OccupancyBreakdownProps {
  available: number;
  occupied: number;
  allocated?: number;
  unavailable?: number;
  total: number;
}

/**
 * Interactive Colorful SVG Donut Chart showing real-time hostel bed distribution
 */
export function OccupancyDonutChart({
  available,
  occupied,
  allocated = 0,
  unavailable = 0,
  total,
}: OccupancyBreakdownProps) {
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);

  const safeTotal = total > 0 ? total : 1;
  const checkedInOnly = Math.max(0, occupied - allocated);
  const actualAvailable = available;

  const segments = [
    { key: 'CHECKED_IN', label: 'Checked In', count: checkedInOnly, color: '#3b82f6', glow: 'rgba(59,130,246,0.5)' },
    { key: 'ALLOCATED', label: 'Allocated', count: allocated, color: '#f59e0b', glow: 'rgba(245,158,11,0.5)' },
    { key: 'AVAILABLE', label: 'Available', count: actualAvailable, color: '#10b981', glow: 'rgba(16,185,129,0.5)' },
    { key: 'UNAVAILABLE', label: 'Unavailable', count: unavailable, color: '#f43f5e', glow: 'rgba(244,63,94,0.5)' },
  ].filter((s) => s.count > 0 || total === 0);

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulativePercent = 0;

  const occupancyPct = total > 0 ? Math.round((occupied / total) * 100) : 0;
  const activeSeg = segments.find((s) => s.key === hoveredSegment);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      {/* SVG Ring */}
      <div className="relative w-40 h-40 flex-shrink-0">
        <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90">
          {/* Background Track */}
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.14)"
            strokeWidth="16"
          />

          {total > 0 &&
            segments.map((seg) => {
              const fraction = seg.count / safeTotal;
              const strokeLength = fraction * circumference;
              const strokeOffset = -cumulativePercent * circumference;
              cumulativePercent += fraction;
              const isHovered = hoveredSegment === seg.key;

              return (
                <circle
                  key={seg.key}
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isHovered ? 20 : 16}
                  strokeDasharray={`${strokeLength} ${circumference}`}
                  strokeDashoffset={strokeOffset}
                  strokeLinecap="butt"
                  className="transition-all duration-300 cursor-pointer"
                  style={{
                    filter: isHovered ? `drop-shadow(0 0 8px ${seg.glow})` : 'none',
                  }}
                  onMouseEnter={() => setHoveredSegment(seg.key)}
                  onMouseLeave={() => setHoveredSegment(null)}
                />
              );
            })}
        </svg>

        {/* Center Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
            {activeSeg ? activeSeg.count : `${occupancyPct}%`}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 mt-0.5">
            {activeSeg ? activeSeg.label : 'Occupied'}
          </span>
        </div>
      </div>

      {/* Interactive Legend */}
      <div className="flex-1 w-full space-y-2.5">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.count / total) * 100) : 0;
          return (
            <div
              key={seg.key}
              onMouseEnter={() => setHoveredSegment(seg.key)}
              onMouseLeave={() => setHoveredSegment(null)}
              className={`flex items-center justify-between px-3 py-2 rounded-lg border transition cursor-pointer ${
                hoveredSegment === seg.key
                  ? 'border-cyan-500/50 bg-slate-800/50 dark:bg-slate-800/70'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: seg.color, boxShadow: `0 0 8px ${seg.glow}` }}
                />
                <span className="text-xs font-semibold text-slate-800">{seg.label}</span>
              </div>
              <div className="text-right tabular-nums">
                <span className="text-xs font-bold text-slate-900">{seg.count}</span>
                <span className="text-[11px] text-slate-500 ml-1.5">({pct}%)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface BlockStat {
  blockName: string;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  occupancyPercentage: number;
}

/**
 * Colorful Grouped Bar Chart comparing Block Capacity & Occupancy
 */
export function BlockCapacityBarChart({ blocks }: { blocks: BlockStat[] }) {
  if (!blocks || blocks.length === 0) {
    return (
      <div className="py-10 text-center text-xs text-slate-500">
        No hostel block data available to chart yet.
      </div>
    );
  }

  const maxBeds = Math.max(...blocks.map((b) => b.totalBeds), 1);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-4 text-[11px]">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-gradient-to-r from-[#FF003C] to-rose-400" />
          <span className="text-slate-600 font-medium">Occupied</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-gradient-to-r from-slate-200 to-slate-400" />
          <span className="text-slate-600 font-medium">Available</span>
        </div>
      </div>

      <div className="space-y-3.5">
        {blocks.map((b, idx) => {
          const occWidth = Math.round((b.occupiedBeds / maxBeds) * 100);
          const availWidth = Math.round((b.availableBeds / maxBeds) * 100);

          return (
            <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900">{b.blockName}</span>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="text-[11px] text-slate-500">{b.totalBeds} total beds</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                    {b.occupancyPercentage}% full
                  </span>
                </div>
              </div>

              {/* Dual Laser Crimson & Chrome Silver Bars */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2.5 bg-slate-200/40 dark:bg-zinc-900 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FF003C] to-rose-500 transition-all duration-500"
                      style={{ width: `${occWidth}%` }}
                    />
                  </div>
                  <span className="w-14 text-right text-[11px] font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                    {b.occupiedBeds} occ
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2.5 bg-slate-200/40 dark:bg-zinc-900 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-slate-200 to-slate-400 transition-all duration-500"
                      style={{ width: `${availWidth}%` }}
                    />
                  </div>
                  <span className="w-14 text-right text-[11px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                    {b.availableBeds} free
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Compact Glowing Fee Collection Progress Ring
 */
export function FeeCollectionRing({ paid, total }: { paid: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 100;
  const r = 28;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;

  return (
    <div className="relative w-16 h-16 flex-shrink-0">
      <svg viewBox="0 0 70 70" className="w-full h-full -rotate-90">
        <defs>
          <linearGradient id="feeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
        <circle cx="35" cy="35" r={r} fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="7" />
        <circle
          cx="35"
          cy="35"
          r={r}
          fill="none"
          stroke="url(#feeGrad)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xs font-extrabold text-emerald-600 tabular-nums">{pct}%</span>
      </div>
    </div>
  );
}
