import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  Pause,
  Play,
  RotateCcw,
  ShieldHalf,
} from 'lucide-react';
import { getAutoFocusScreenDistance } from '../optics/physics';
import type { CameraPreset, LightObjectType, OpticsResult, OpticsState } from '../optics/types';

interface ControlDockProps {
  state: OpticsState;
  result: OpticsResult;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onUpdateState: (patch: Partial<OpticsState>) => void;
  onCameraPreset: (preset: CameraPreset) => void;
  onReset: () => void;
}

const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'standard', label: '标准' },
  { id: 'side', label: '正侧光路' },
  { id: 'top', label: '俯视' },
  { id: 'screen', label: '看光屏' },
];

export function ControlDock({
  state,
  result,
  collapsed,
  onToggleCollapsed,
  onUpdateState,
  onCameraPreset,
  onReset,
}: ControlDockProps) {
  const showFocal = state.mode === 'convex' || state.mode === 'concave';
  const showScreen = state.mode === 'convex' || state.mode === 'pinhole';
  const showPinhole = state.mode === 'pinhole';
  const autoFocusTarget = getAutoFocusScreenDistance(state);

  return (
    <div
      className="pointer-events-none fixed bottom-2 md:bottom-3 left-1/2 z-20 flex w-[min(940px,96vw)] -translate-x-1/2 flex-col items-center"
      data-testid="control-dock-wrapper"
    >
      {/* Collapse / Expand Handle attached cleanly to top of dock */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        aria-label={collapsed ? '展开实验控制栏' : '收起实验控制栏'}
        className="pointer-events-auto mb-1 flex items-center gap-1.5 rounded-t-md border border-slate-700/70 bg-[#0f172a]/92 px-3 py-1 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white transition-colors cursor-pointer"
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span>展开控制栏</span>
            <span className="hidden md:inline text-slate-500">(H)</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span>收起控制栏</span>
            <span className="hidden md:inline text-slate-500">(H)</span>
          </>
        )}
      </button>

      {/* Main Collapsible Bottom Control Surface (No backdrop-filter over WebGL!) */}
      <div
        className={`pointer-events-auto w-full rounded-xl border border-slate-700/70 bg-[#0f172a]/94 px-3 py-2.5 md:px-4 md:py-3 shadow-lg transition-all duration-200 ${
          collapsed
            ? 'pointer-events-none translate-y-[120%] opacity-0 h-0 overflow-hidden py-0 border-0'
            : 'translate-y-0 opacity-100'
        }`}
      >
        {/* Row 1: Parameter Sliders */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
          {/* Object Distance u */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-object-distance" className="font-medium text-slate-300">
                物距 u（光源位置）
              </label>
              <span className="font-mono-num font-semibold text-amber-300">
                {state.objectDistance.toFixed(1)} cm
              </span>
            </div>
            <input
              id="slider-object-distance"
              type="range"
              min={state.mode === 'pinhole' ? 8 : 5}
              max={46}
              step={0.5}
              value={state.objectDistance}
              onChange={(e) => onUpdateState({ objectDistance: Number(e.target.value) })}
              className="optics-slider"
            />
          </div>

          {/* Focal Length f OR Pinhole Diameter */}
          {showFocal && (
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="slider-focal-length" className="font-medium text-slate-300">
                  焦距 f（透镜弯曲度）
                </label>
                <span className="font-mono-num font-semibold text-sky-300">
                  {state.focalLength.toFixed(1)} cm
                </span>
              </div>
              <input
                id="slider-focal-length"
                type="range"
                min={6}
                max={20}
                step={0.5}
                value={state.focalLength}
                onChange={(e) => onUpdateState({ focalLength: Number(e.target.value) })}
                className="optics-slider"
              />
            </div>
          )}

          {showPinhole && (
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="slider-pinhole-diameter" className="font-medium text-slate-300">
                  小孔直径 D
                </label>
                <span className="font-mono-num font-semibold text-sky-300">
                  {state.pinholeDiameter.toFixed(1)} mm
                </span>
              </div>
              <input
                id="slider-pinhole-diameter"
                type="range"
                min={1}
                max={10}
                step={0.5}
                value={state.pinholeDiameter}
                onChange={(e) => onUpdateState({ pinholeDiameter: Number(e.target.value) })}
                className="optics-slider"
              />
            </div>
          )}

          {/* Screen Distance d */}
          {showScreen && (
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="slider-screen-distance" className="font-medium text-slate-300">
                  光屏位置 d
                </label>
                <span className="font-mono-num font-semibold text-emerald-300">
                  {state.screenDistance.toFixed(1)} cm
                </span>
              </div>
              <input
                id="slider-screen-distance"
                type="range"
                min={8}
                max={48}
                step={0.5}
                value={state.screenDistance}
                onChange={(e) => onUpdateState({ screenDistance: Number(e.target.value) })}
                className="optics-slider"
              />
            </div>
          )}

          {state.mode === 'mirror' && (
            <div className="sm:col-span-2 flex items-center text-xs text-slate-400">
              拖动「物距 u」可观察镜后虚像如何严格保持等距（v = u）与等大对称；可自由旋转视角从镜后验证虚像。
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="my-2 md:my-2.5 h-px bg-slate-800" />

        {/* Row 2: Functional Toggles, Quick Actions & Camera Views (horizontally scrollable on narrow mobile) */}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {/* Object Type Toggle (Candle vs LED F) */}
            <button
              type="button"
              onClick={() =>
                onUpdateState({
                  objectType: (state.objectType === 'candle' ? 'letterF' : 'candle') as LightObjectType,
                })
              }
              className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span>光源：{state.objectType === 'candle' ? '蜡烛' : '发光 F'}</span>
            </button>

            {/* Show/Hide Principal Rays */}
            <button
              type="button"
              onClick={() => onUpdateState({ showRays: !state.showRays })}
              aria-pressed={state.showRays}
              className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                state.showRays
                  ? 'border-sky-500/60 bg-sky-500/15 text-sky-200'
                  : 'border-slate-700 bg-slate-800/80 text-slate-400'
              }`}
            >
              {state.showRays ? (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>特殊光线</span>
            </button>

            {/* Dual-point comparison toggle (Top A + Bottom B) for lens & mirror modes */}
            {state.mode !== 'pinhole' && (
              <button
                type="button"
                onClick={() =>
                  onUpdateState({
                    dualPointRays: !state.dualPointRays,
                    showRays: true,
                  })
                }
                aria-pressed={state.dualPointRays}
                title="同时画出物顶与物底两条参照光路，直观对比正立与倒立"
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  state.dualPointRays && state.showRays
                    ? 'border-pink-400/70 bg-pink-500/15 text-pink-200'
                    : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:border-slate-500 hover:text-white'
                }`}
              >
                <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{state.dualPointRays ? '双点光路（顶+底）' : '单点光路（仅物顶）'}</span>
              </button>
            )}

            {/* Play/Pause Photon Flow */}
            <button
              type="button"
              onClick={() => onUpdateState({ animatePhotons: !state.animatePhotons })}
              aria-pressed={state.animatePhotons}
              className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {state.animatePhotons ? (
                <Pause className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              )}
              <span>{state.animatePhotons ? '暂停光子' : '播放光子'}</span>
            </button>

            {/* Convex-only exam special: Half-Lens Cover ("遮挡上半镜") */}
            {state.mode === 'convex' && (
              <button
                type="button"
                onClick={() => onUpdateState({ halfLensCovered: !state.halfLensCovered })}
                aria-pressed={state.halfLensCovered}
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  state.halfLensCovered
                    ? 'border-amber-400/80 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:border-slate-500'
                }`}
              >
                <ShieldHalf className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{state.halfLensCovered ? '已遮挡上半镜' : '遮挡上半镜'}</span>
              </button>
            )}

            {/* Auto-Focus Screen button in convex mode when real image exists */}
            {state.mode === 'convex' && (
              <button
                type="button"
                disabled={autoFocusTarget === null}
                onClick={() => {
                  if (autoFocusTarget !== null) {
                    onUpdateState({ screenDistance: autoFocusTarget });
                  }
                }}
                className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  autoFocusTarget !== null
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 cursor-pointer'
                    : 'border-slate-800 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
                <span>自动对焦</span>
              </button>
            )}
          </div>

          {/* Right group: Camera Viewpoints + Reset */}
          <div className="flex items-center justify-between sm:justify-end gap-1.5">
            <div className="flex items-center rounded-md border border-slate-700/80 bg-slate-900/80 p-0.5">
              {CAMERA_PRESETS.map((preset) => {
                if (preset.id === 'screen' && !showScreen) return null;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onCameraPreset(preset.id)}
                    className="rounded px-2 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onReset}
              aria-label="重置当前实验参数"
              title="重置实验"
              className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">重置</span>
            </button>
          </div>
        </div>

        {/* Hidden accessibility status summary for screen readers / tests */}
        <span className="sr-only">
          当前模式 {state.mode}，成像结果 {result.natureLabel}
        </span>
      </div>
    </div>
  );
}
