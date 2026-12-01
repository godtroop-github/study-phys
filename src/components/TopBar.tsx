import { BookOpen, Trophy } from 'lucide-react';
import type { ExperimentMode } from '../optics/types';

interface TopBarProps {
  mode: ExperimentMode;
  onModeChange: (mode: ExperimentMode) => void;
  completedCount: number;
  totalChallenges: number;
  activeChallengeTitle: string | null;
  onOpenChallenges: () => void;
  onOpenGuide: () => void;
}

const MODE_TABS: { id: ExperimentMode; label: string; shortLabel: string }[] = [
  { id: 'convex', label: '凸透镜成像', shortLabel: '凸透镜' },
  { id: 'concave', label: '凹透镜成像', shortLabel: '凹透镜' },
  { id: 'mirror', label: '平面镜成像', shortLabel: '平面镜' },
  { id: 'pinhole', label: '小孔成像', shortLabel: '小孔' },
];

export function TopBar({
  mode,
  onModeChange,
  completedCount,
  totalChallenges,
  activeChallengeTitle,
  onOpenChallenges,
  onOpenGuide,
}: TopBarProps) {
  return (
    <header className="pointer-events-auto fixed top-0 left-0 right-0 z-30 border-b border-slate-700/50 bg-[#0d1321]/95 px-3 md:px-6">
      {/* Row 1 (always visible on every screen size): Brand + Desktop Tabs + Challenge & Guide */}
      <div className="flex h-12 md:h-14 items-center justify-between gap-2 md:gap-4">
        {/* Zone 1: Brand Wordmark */}
        <span className="font-display text-base md:text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
          光影实验室
        </span>

        {/* Zone 2 (md+ desktop/tablet): 4 Core Experiment Mode Tabs */}
        <nav
          aria-label="光学实验切换"
          className="hidden md:flex min-w-0 items-center justify-center gap-1"
        >
          {MODE_TABS.map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onModeChange(tab.id)}
                aria-pressed={active}
                className={`rounded-md px-2.5 lg:px-3 py-1.5 text-xs lg:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Challenge & Study Guide Actions (always pinned right, never clipped) */}
        <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenChallenges}
            className={`flex items-center gap-1.5 rounded-md border px-2.5 md:px-3 py-1.5 text-xs md:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
              activeChallengeTitle
                ? 'border-amber-400/70 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                : 'border-slate-700 bg-slate-900/95 text-slate-200 hover:border-slate-500 hover:text-white'
            }`}
          >
            <Trophy className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span>闯关</span>
            <span className="font-mono-num text-xs text-amber-300">
              {completedCount}/{totalChallenges}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenGuide}
            className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900/95 px-2.5 md:px-3 py-1.5 text-xs md:text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <BookOpen className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            <span>学习指南</span>
          </button>
        </div>
      </div>

      {/* Compact Secondary Mode Strip for Narrow Screens (< 768px) so Challenge & Guide are never pushed off-screen */}
      <nav
        aria-label="光学实验切换（移动端）"
        className="flex md:hidden items-center justify-between gap-1 border-t border-slate-800/80 py-1.5"
      >
        {MODE_TABS.map((tab) => {
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onModeChange(tab.id)}
              aria-pressed={active}
              className={`flex-1 rounded-md px-2 py-1 text-center text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              {tab.shortLabel}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
