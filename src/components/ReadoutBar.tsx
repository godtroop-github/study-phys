import { CheckCircle2, ChevronDown, ChevronUp, Circle, HelpCircle, PartyPopper, X } from 'lucide-react';
import { getChallengeSteps } from '../optics/challenges';
import type { GuideTabId } from '../optics/knowledge';
import { getRayLegend } from '../optics/physics';
import type { ChallengeMission, OpticsResult, OpticsState } from '../optics/types';

interface ReadoutBarProps {
  state: OpticsState;
  result: OpticsResult;
  collapsed: boolean;
  headerCollapsed: boolean;
  onToggleCollapsed: () => void;
  activeChallenge: ChallengeMission | null;
  isCurrentChallengeSolved: boolean;
  onExitChallenge: () => void;
  onNextChallenge: () => void;
  onOpenChallengeList: () => void;
  hasNextChallenge: boolean;
  onOpenGuideTab: (tab: GuideTabId) => void;
}

export function ReadoutBar({
  state,
  result,
  collapsed,
  headerCollapsed,
  onToggleCollapsed,
  activeChallenge,
  isCurrentChallengeSolved,
  onExitChallenge,
  onNextChallenge,
  onOpenChallengeList,
  hasNextChallenge,
  onOpenGuideTab,
}: ReadoutBarProps) {
  const showFocal = state.mode === 'convex' || state.mode === 'concave';
  const showScreen = state.mode === 'convex' || state.mode === 'pinhole';
  const rayLegend = state.showRays ? getRayLegend(state, result) : [];
  const challengeSteps = activeChallenge
    ? getChallengeSteps(activeChallenge.id, state, result)
    : [];

  const topOffsetClass = headerCollapsed
    ? 'top-11 md:top-12'
    : 'top-[96px] md:top-16';

  return (
    <div
      className={`pointer-events-none fixed ${topOffsetClass} left-2.5 right-2.5 md:left-4 md:right-4 z-10 flex flex-col gap-2 transition-[top] duration-200`}
    >
      {/* Collapsible Optical Physics Telemetry & Ray Color Legend */}
      <div
        data-testid="optics-readout"
        className="pointer-events-auto self-start rounded-lg border border-slate-700/60 bg-[#0f172a]/92 px-3 py-1.5 md:px-3.5 md:py-2 text-xs md:text-sm text-slate-200 shadow-sm max-w-[min(860px,100%)]"
      >
        {/* Row 1: Always-visible compact telemetry + Collapse/Expand button */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
            <span className="font-mono-num text-amber-300 font-semibold">
              u={state.objectDistance.toFixed(1)}
            </span>

            {showFocal && (
              <>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="font-mono-num text-sky-300">
                  f={state.focalLength.toFixed(1)}
                </span>
              </>
            )}

            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="font-mono-num text-emerald-300">
              {result.imageDistance !== null
                ? `v=${result.imageDistance.toFixed(1)}`
                : 'v=∞'}
            </span>
            <span className="hidden sm:inline font-mono-num text-[11px] text-slate-500">cm</span>

            {result.magnification !== null && !collapsed && (
              <>
                <span className="hidden sm:inline text-slate-600" aria-hidden="true">·</span>
                <span className="hidden sm:inline font-mono-num text-slate-300">
                  倍率 {Math.abs(result.magnification).toFixed(2)}×
                </span>
              </>
            )}

            <span className="text-slate-600" aria-hidden="true">/</span>
            <span className="font-semibold text-white">{result.natureLabel}</span>

            {!collapsed && (
              <>
                <span className="hidden sm:inline text-slate-600" aria-hidden="true">·</span>
                <span className="hidden sm:inline text-slate-300">
                  {result.zoneFormula} · 应用：{result.application}
                </span>
              </>
            )}

            {showScreen && result.imageKind === 'real' && (
              <>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span
                  className={
                    result.isScreenFocused
                      ? 'font-medium text-emerald-400'
                      : 'font-medium text-amber-400'
                  }
                >
                  {result.isScreenFocused ? '✓ 已对焦' : '△ 未对焦'}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-expanded={!collapsed}
            aria-label={collapsed ? '展开实验说明与光线图例' : '收起实验说明与光线图例'}
            className="flex items-center gap-1 rounded border border-slate-700/70 bg-slate-800/80 px-2 py-0.5 text-[11px] font-medium text-slate-300 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {collapsed ? (
              <>
                <ChevronDown className="h-3 w-3 text-amber-400" aria-hidden="true" />
                <span>展开说明</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3 w-3 text-amber-400" aria-hidden="true" />
                <span>收起</span>
              </>
            )}
          </button>
        </div>

        {/* Collapsible Details: Tip, Concept Links & Colored Ray Legend */}
        {!collapsed && (
          <>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs leading-relaxed">
              <p className="text-slate-400">{result.tip}</p>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenGuideTab('concepts')}
                  className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 underline-offset-2 hover:underline cursor-pointer"
                >
                  <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>u·v·f / 实虚像概念</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenGuideTab('optics')}
                  className="text-amber-300 hover:text-amber-200 underline-offset-2 hover:underline cursor-pointer"
                >
                  为什么这样成像？
                </button>
              </div>
            </div>

            {rayLegend.length > 0 && (
              <div
                data-testid="ray-legend"
                aria-label="光线颜色说明"
                className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-800/90 pt-1.5 text-[11px] md:text-xs"
              >
                {rayLegend.map((item) => (
                  <span
                    key={item.id}
                    className={`inline-flex items-center gap-1.5 ${
                      item.muted ? 'text-slate-500 line-through' : 'text-slate-300'
                    }`}
                  >
                    {item.dashed ? (
                      <span
                        aria-hidden="true"
                        className="inline-block w-4 border-t-2 border-dashed shrink-0"
                        style={{ borderColor: item.colorHex }}
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="inline-block h-[2.5px] w-4 rounded-full shrink-0"
                        style={{
                          backgroundColor: item.colorHex,
                          opacity: item.muted ? 0.4 : 1,
                        }}
                      />
                    )}
                    <span>{item.label}</span>
                  </span>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Active Challenge Banner with live condition checklist & unmissable celebration */}
      {activeChallenge && (
        <div
          data-testid="challenge-banner"
          data-solved={String(isCurrentChallengeSolved)}
          className={`pointer-events-auto self-start rounded-lg border-2 px-3.5 py-2.5 text-xs md:text-sm max-w-2xl shadow-lg transition-colors ${
            isCurrentChallengeSolved
              ? 'border-emerald-400 bg-emerald-950/95 text-emerald-50'
              : 'border-amber-400/70 bg-[#151e32]/95 text-slate-100'
          }`}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 font-semibold">
                {isCurrentChallengeSolved ? (
                  <PartyPopper className="h-4 w-4 text-emerald-300 shrink-0" aria-hidden="true" />
                ) : null}
                <span>
                  关卡 {activeChallenge.order}：{activeChallenge.title}
                </span>
                {isCurrentChallengeSolved && (
                  <span className="rounded bg-emerald-400 px-1.5 py-0.5 text-[11px] font-bold text-slate-950">
                    挑战成功！
                  </span>
                )}
              </div>

              {isCurrentChallengeSolved ? (
                <p className="mt-1 text-xs text-emerald-100 leading-relaxed">
                  {activeChallenge.takeaway}
                </p>
              ) : (
                <>
                  <p className="mt-1 text-xs text-slate-300">{activeChallenge.goalSummary}</p>
                  {challengeSteps.length > 0 && (
                    <ul
                      data-testid="challenge-checklist"
                      className="mt-1.5 space-y-1 text-xs"
                    >
                      {challengeSteps.map((step) => (
                        <li
                          key={step.label}
                          className={`flex items-center gap-1.5 ${
                            step.met ? 'text-emerald-300 font-medium' : 'text-amber-200'
                          }`}
                        >
                          {step.met ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                          ) : (
                            <Circle className="h-3.5 w-3.5 text-amber-400/80 shrink-0" aria-hidden="true" />
                          )}
                          <span>{step.label}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isCurrentChallengeSolved && hasNextChallenge && (
                <button
                  type="button"
                  onClick={onNextChallenge}
                  className="rounded-md bg-emerald-400 px-2.5 py-1 text-xs font-bold text-slate-950 hover:bg-emerald-300 transition-colors whitespace-nowrap cursor-pointer"
                >
                  下一关 →
                </button>
              )}
              {isCurrentChallengeSolved && !hasNextChallenge && (
                <button
                  type="button"
                  onClick={onOpenChallengeList}
                  className="rounded-md bg-emerald-400 px-2.5 py-1 text-xs font-bold text-slate-950 hover:bg-emerald-300 transition-colors whitespace-nowrap cursor-pointer"
                >
                  全部通关！
                </button>
              )}
              <button
                type="button"
                onClick={onExitChallenge}
                aria-label="退出当前闯关"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
