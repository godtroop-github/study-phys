import { CheckCircle2, Play, X } from 'lucide-react';
import { CHALLENGE_MISSIONS } from '../optics/challenges';
import type { ChallengeMission } from '../optics/types';

interface ChallengeModalProps {
  open: boolean;
  completedIds: Set<string>;
  activeMissionId: string | null;
  onSelectMission: (mission: ChallengeMission) => void;
  onClose: () => void;
}

const MODE_LABELS: Record<ChallengeMission['mode'], string> = {
  convex: '凸透镜成像',
  concave: '凹透镜成像',
  mirror: '平面镜成像',
  pinhole: '小孔成像',
};

export function ChallengeModal({
  open,
  completedIds,
  activeMissionId,
  onSelectMission,
  onClose,
}: ChallengeModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="challenge-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2.5 sm:p-4"
    >
      <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-700/80 bg-[#0f172a] text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 sm:px-5 py-3.5 sm:py-4">
          <div>
            <h2 id="challenge-modal-title" className="font-display text-base sm:text-lg font-semibold text-white">
              玩中学 · 初二光学闯关挑战
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              已完成 <span className="font-mono-num text-amber-300 font-semibold">{completedIds.size}</span> / {CHALLENGE_MISSIONS.length} 关 · 点击「开始挑战」后，按上方实时清单调对参数即自动判定通关
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭闯关列表"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto divide-y divide-slate-800/80 px-5 py-2">
          {CHALLENGE_MISSIONS.map((mission) => {
            const done = completedIds.has(mission.id);
            const active = activeMissionId === mission.id;
            return (
              <div
                key={mission.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-white">
                    <span className="font-mono-num text-amber-400">0{mission.order}.</span>
                    <span>{mission.title}</span>
                    <span className="text-xs font-normal text-slate-400">
                      · {MODE_LABELS[mission.mode]}
                    </span>
                    {done && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        已通关
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {mission.goalSummary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectMission(mission)}
                  className={`flex items-center justify-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-slate-950'
                      : done
                        ? 'border border-slate-700 bg-slate-800 text-slate-200 hover:border-slate-500'
                        : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  }`}
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{active ? '继续挑战' : done ? '再玩一次' : '开始挑战'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
