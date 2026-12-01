import { BookOpen, ChevronDown, ChevronUp, Trophy } from 'lucide-react';
import type { ExperimentMode } from '../optics/types';

interface TopBarProps {
  mode: ExperimentMode;
  collapsed: boolean;
  onToggleCollapsed: () => void;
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
  collapsed,
  onToggleCollapsed,
  onModeChange,
  completedCount,
  totalChallenges,
  activeChallengeTitle,
  onOpenChallenges,
  onOpenGuide,
}: TopBarProps) {
  const activeTab = MODE_TABS.find((t) => t.id === mode) ?? MODE_TABS[0];

  if (collapsed) {
    return (
      <div className="pointer-events-none fixed top-2 left-1/2 z-30 -translate-x-1/2">
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-expanded={false}
          aria-label="展开顶部导航与实验切换栏"
          className="pointer-events-auto flex items-center gap-1.5 rounded-b-md rounded-t-sm border border-slate-700/80 bg-[#0d1321]/95 px-3 py-1 text-xs font-medium text-slate-200 shadow-md hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
        >
          <ChevronDown className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          <span>展开顶栏</span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span className="text-amber-300 font-semibold">{activeTab.shortLabel}</span>
        </button>
      </div>
    );
  }

  return (
    <header className="pointer-events-auto fixed top-0 left-0 right-0 z-30 border-b border-slate-700/50 bg-[#0d1321]/95 px-2.5 md:px-6">
      {/* Row 1 (always visible on every screen size): Brand + Desktop Tabs + Challenge & Guide + Collapse */}
      <div className="flex h-12 md:h-14 items-center justify-between gap-1.5 md:gap-4">
        {/* Zone 1: Brand Wordmark */}
        <span className="font-display text-sm sm:text-base md:text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0">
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

        {/* Zone 3: Challenge, Study Guide & Collapse Button (always pinned right, never clipped) */}
        <div className="flex items-center gap-1 sm:gap-1.5 md:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenChallenges}
            className={`flex items-center gap-1 sm:gap-1.5 rounded-md border px-2 sm:px-2.5 md:px-3 py-1.5 text-xs md:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
              activeChallengeTitle
                ? 'border-amber-400/70 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                : 'border-slate-700 bg-slate-900/95 text-slate-200 hover:border-slate-500 hover:text-white'
            }`}
          >
            <Trophy className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span>闯关</span>
            <span className="font-mono-num text-[11px] sm:text-xs text-amber-300">
              {completedCount}/{totalChallenges}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenGuide}
            className="flex items-center gap-1 sm:gap-1.5 rounded-md border border-slate-700 bg-slate-900/95 px-2 sm:px-2.5 md:px-3 py-1.5 text-xs md:text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <BookOpen className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
            <span>指南</span>
            <span className="hidden sm:inline -ml-1">与概念</span>
          </button>

          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-expanded={true}
            aria-label="收起顶部导航栏"
            title="收起顶部栏以专注观察实验"
            className="flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-900/90 px-2 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ChevronUp className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span className="hidden lg:inline">收起顶栏</span>
          </button>
        </div>
      </div>

      {/* Compact Secondary Mode Strip for Narrow Screens (< 768px) */}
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
              className={`flex-1 rounded-md px-2 py-1.5 text-center text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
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
