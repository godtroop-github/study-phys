import { CheckCircle2, HelpCircle, X } from 'lucide-react';
import type { GuideTabId } from '../optics/knowledge';
import { getRayLegend } from '../optics/physics';
import type { ChallengeMission, OpticsResult, OpticsState } from '../optics/types';

interface ReadoutBarProps {
  state: OpticsState;
  result: OpticsResult;
  activeChallenge: ChallengeMission | null;
  isCurrentChallengeSolved: boolean;
  onExitChallenge: () => void;
  onNextChallenge: () => void;
  hasNextChallenge: boolean;
  onOpenGuideTab: (tab: GuideTabId) => void;
}

export function ReadoutBar({
  state,
  result,
  activeChallenge,
  isCurrentChallengeSolved,
  onExitChallenge,
  onNextChallenge,
  hasNextChallenge,
  onOpenGuideTab,
}: ReadoutBarProps) {
  const showFocal = state.mode === 'convex' || state.mode === 'concave';
  const showScreen = state.mode === 'convex' || state.mode === 'pinhole';
  const rayLegend = state.showRays ? getRayLegend(state, result) : [];

  return (
    <div className="pointer-events-none fixed top-[92px] md:top-16 left-3 right-3 md:left-4 md:right-4 z-10 flex flex-col gap-2">
      {/* Compact Optical Physics Telemetry & Ray Color Legend */}
      <div
        data-testid="optics-readout"
        className="pointer-events-auto self-start rounded-lg border border-slate-700/60 bg-[#0f172a]/90 px-3.5 py-2 text-xs md:text-sm text-slate-200 shadow-sm max-w-[min(860px,94vw)]"
      >
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="font-mono-num text-amber-300 font-semibold">
            u = {state.objectDistance.toFixed(1)} cm
          </span>

          {showFocal && (
            <>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="font-mono-num text-sky-300">
                f = {state.focalLength.toFixed(1)} cm
              </span>
            </>
          )}

          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="font-mono-num text-emerald-300">
            {result.imageDistance !== null
              ? `v = ${result.imageDistance.toFixed(1)} cm`
              : 'v = ∞'}
          </span>

          {result.magnification !== null && (
            <>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="font-mono-num text-slate-300">
                倍率 {Math.abs(result.magnification).toFixed(2)}×
              </span>
            </>
          )}

          <span className="text-slate-600" aria-hidden="true">/</span>
          <span className="font-semibold text-white">{result.natureLabel}</span>

          <span className="hidden sm:inline text-slate-600" aria-hidden="true">·</span>
          <span className="hidden sm:inline text-slate-300">
            {result.zoneFormula} · 应用：{result.application}
          </span>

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
                {result.isScreenFocused ? '✓ 光屏已对焦' : '△ 光屏未对焦'}
              </span>
            </>
          )}
        </div>

        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs leading-relaxed">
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

        {/* Three Colored Rays Legend (rendered inline with crisp line swatches when rays are visible) */}
        {rayLegend.length > 0 && (
          <div
            data-testid="ray-legend"
            aria-label="三条光线颜色说明"
            className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 border-t border-slate-800/90 pt-1.5 text-[11px] md:text-xs"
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
                    className="inline-block w-4 border-t-2 border-dashed"
                    style={{ borderColor: item.colorHex }}
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="inline-block h-[2.5px] w-4 rounded-full"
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
      </div>

      {/* Active Challenge Banner (Only shown when student explicitly enters a challenge) */}
      {activeChallenge && (
        <div
          data-testid="challenge-banner"
          className={`pointer-events-auto self-start rounded-lg border px-3.5 py-2.5 text-xs md:text-sm max-w-2xl transition-colors ${
            isCurrentChallengeSolved
              ? 'border-emerald-500/60 bg-emerald-950/92 text-emerald-100'
              : 'border-amber-500/50 bg-[#151e32]/94 text-slate-100'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-semibold">
                {isCurrentChallengeSolved ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                ) : null}
                <span>
                  关卡 {activeChallenge.order}：{activeChallenge.title}
                </span>
                {isCurrentChallengeSolved && (
                  <span className="text-emerald-300 font-medium">· 挑战成功！</span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-300">
                {isCurrentChallengeSolved ? activeChallenge.takeaway : activeChallenge.goalSummary}
              </p>
              {!isCurrentChallengeSolved && (
                <p className="mt-0.5 text-xs text-amber-300/90">提示：{activeChallenge.hint}</p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isCurrentChallengeSolved && hasNextChallenge && (
                <button
                  type="button"
                  onClick={onNextChallenge}
                  className="rounded-md bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap cursor-pointer"
                >
                  下一关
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
