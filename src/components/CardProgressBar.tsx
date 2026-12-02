import React from 'react';
import { ActivityCardProgress } from '../utils/sessionStorage';

interface CardProgressBarProps {
  progress: ActivityCardProgress;
  theme?: 'light' | 'dark';
}

/**
 * Chunky gamified progress bar placed directly beneath every game card across Levels 1, 2, and 3.
 * Uses a readable text label alongside the beveled progress bar so progress is clear without relying on color.
 */
export const CardProgressBar: React.FC<CardProgressBarProps> = ({
  progress,
  theme = 'light',
}) => {
  const isDark = theme === 'dark';

  const containerCls = isDark
    ? 'px-4 py-2.5 sm:px-5 bg-black/25 border-t-2 border-white/15 space-y-1.5'
    : 'px-4 py-2.5 sm:px-5 bg-[#FCEFD0] border-t-2 border-[#DEC08A] space-y-1.5';

  const labelCls = isDark
    ? progress.hasSession
      ? 'text-xs font-extrabold text-[#FFF7D6]'
      : 'text-xs font-bold text-[#CBD5E1]'
    : progress.hasSession
    ? 'text-xs font-extrabold text-[#4A270D]'
    : 'text-xs font-bold text-[#7A522C]';

  const pctCls = isDark
    ? 'text-xs font-mono font-bold text-[#FDE047] tabular-nums shrink-0'
    : 'text-xs font-mono font-bold text-[#1D7824] tabular-nums shrink-0';

  const trackCls = isDark
    ? 'h-3 w-full rounded-full bg-black/35 border border-white/20 overflow-hidden p-[2px]'
    : 'h-3.5 w-full rounded-full bg-[#E6CBA0] border-2 border-[#8B5626] overflow-hidden shadow-[inset_0_2px_3px_rgba(74,40,12,0.28)]';

  const fillCls =
    progress.pct >= 100
      ? 'h-full rounded-full bg-gradient-to-b from-[#7DF056] via-[#34C132] to-[#1F9321] shadow-[inset_0_2px_0_rgba(255,255,255,0.45)] transition-all duration-300'
      : 'h-full rounded-full bg-gradient-to-b from-[#FFE65B] via-[#FBBF24] to-[#E58D0B] shadow-[inset_0_2px_0_rgba(255,255,255,0.5)] transition-all duration-300';

  return (
    <div className={containerCls} data-testid="card-progress">
      <div className="flex items-center justify-between gap-2">
        <span className={`${labelCls} truncate`}>{progress.label}</span>
        {progress.hasSession && <span className={pctCls}>{progress.pct}%</span>}
      </div>
      <div
        role="progressbar"
        aria-label={progress.label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.pct}
        className={trackCls}
      >
        <div className={fillCls} style={{ width: `${progress.pct}%` }} />
      </div>
    </div>
  );
};
