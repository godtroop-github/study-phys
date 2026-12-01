import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChallengeModal } from './components/ChallengeModal';
import { ControlDock } from './components/ControlDock';
import { ReadoutBar } from './components/ReadoutBar';
import { StudyGuideModal } from './components/StudyGuideModal';
import { TopBar } from './components/TopBar';
import { CHALLENGE_MISSIONS } from './optics/challenges';
import type { GuideTabId } from './optics/knowledge';
import { calculateOptics, DEFAULT_OPTICS_STATE } from './optics/physics';
import { OpticsSceneManager } from './optics/scene/OpticsSceneManager';
import type {
  CameraPreset,
  ChallengeMission,
  ExperimentMode,
  OpticsState,
} from './optics/types';

const STORAGE_KEY = 'optics-lab-completed-v1';

const MODE_DEFAULTS: Record<ExperimentMode, Partial<OpticsState>> = {
  convex: {
    mode: 'convex',
    objectDistance: 30,
    focalLength: 12,
    screenDistance: 20,
    halfLensCovered: false,
  },
  concave: {
    mode: 'concave',
    objectDistance: 26,
    focalLength: 14,
    halfLensCovered: false,
  },
  mirror: {
    mode: 'mirror',
    objectDistance: 18,
    halfLensCovered: false,
  },
  pinhole: {
    mode: 'pinhole',
    objectDistance: 22,
    screenDistance: 22,
    pinholeDiameter: 2.5,
    halfLensCovered: false,
  },
};

function loadCompletedChallenges(): Set<string> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item): item is string => typeof item === 'string'));
    }
  } catch {
    // Ignore storage access errors in sandboxed iframes
  }
  return new Set();
}

export default function App() {
  const [opticsState, setOpticsState] = useState<OpticsState>(DEFAULT_OPTICS_STATE);
  const [headerCollapsed, setHeaderCollapsed] = useState(false);
  const [readoutCollapsed, setReadoutCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [challengeModalOpen, setChallengeModalOpen] = useState(false);
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [guideTab, setGuideTab] = useState<GuideTabId>('concepts');
  const [activeMissionId, setActiveMissionId] = useState<string | null>(null);
  const [solvedAttemptId, setSolvedAttemptId] = useState<string | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<string>>(() => loadCompletedChallenges());
  const [webglError, setWebglError] = useState<string | null>(null);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<OpticsSceneManager | null>(null);
  const initialStateRef = useRef(opticsState);

  const opticsResult = useMemo(() => calculateOptics(opticsState), [opticsState]);

  const activeMission = useMemo(
    () => CHALLENGE_MISSIONS.find((m) => m.id === activeMissionId) ?? null,
    [activeMissionId],
  );

  const meetsChallengeNow = useMemo(() => {
    if (!activeMission) return false;
    return activeMission.check(opticsState, opticsResult);
  }, [activeMission, opticsState, opticsResult]);

  // Keep celebration visible once solved during this mission attempt even if finger nudges slider slightly on release
  const isCurrentChallengeSolved =
    Boolean(activeMission) &&
    (meetsChallengeNow || solvedAttemptId === activeMission?.id);

  // Mark challenge as completed as soon as its optical condition is achieved
  useEffect(() => {
    if (!activeMission || !meetsChallengeNow) return;
    setSolvedAttemptId(activeMission.id);
    setCompletedIds((prev) => {
      if (prev.has(activeMission.id)) return prev;
      const next = new Set(prev);
      next.add(activeMission.id);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, [activeMission, meetsChallengeNow]);

  // Mount Three.js WebGL scene once outside React HUD re-renders
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    try {
      const manager = new OpticsSceneManager(container, initialStateRef.current, (lost) => {
        setWebglError(lost ? 'WebGL 渲染上下文暂时中断，正在尝试恢复…' : null);
      });
      managerRef.current = manager;
    } catch {
      setWebglError('当前浏览器环境暂不支持 WebGL 3D 渲染，请尝试开启硬件加速后刷新页面。');
    }

    return () => {
      managerRef.current?.dispose();
      managerRef.current = null;
    };
  }, []);

  // Push React parameter changes into the Three.js scene without remounting
  useEffect(() => {
    managerRef.current?.updateState(opticsState);
  }, [opticsState]);

  // Keyboard shortcuts (H to toggle dock, Escape to close modals)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setChallengeModalOpen(false);
        setGuideModalOpen(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if ((e.key === 'h' || e.key === 'H') && !challengeModalOpen && !guideModalOpen) {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [challengeModalOpen, guideModalOpen]);

  const handleUpdateState = useCallback((patch: Partial<OpticsState>) => {
    setOpticsState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleModeChange = useCallback((mode: ExperimentMode) => {
    setOpticsState((prev) => ({
      ...prev,
      ...MODE_DEFAULTS[mode],
    }));
    if (mode === 'mirror') {
      managerRef.current?.setCameraPreset('top');
    } else {
      managerRef.current?.setCameraPreset('standard');
    }
  }, []);

  const handleCameraPreset = useCallback((preset: CameraPreset) => {
    managerRef.current?.setCameraPreset(preset);
  }, []);

  const handleReset = useCallback(() => {
    setOpticsState((prev) => ({
      ...prev,
      ...MODE_DEFAULTS[prev.mode],
      showRays: true,
      animatePhotons: true,
    }));
    managerRef.current?.setCameraPreset('standard');
  }, []);

  const handleSelectMission = useCallback((mission: ChallengeMission) => {
    setActiveMissionId(mission.id);
    setSolvedAttemptId(null);
    setOpticsState((prev) => ({
      ...prev,
      ...MODE_DEFAULTS[mission.mode],
      ...mission.initialPatch,
      showRays: true,
      animatePhotons: true,
    }));
    setChallengeModalOpen(false);
    setDockCollapsed(false);
    managerRef.current?.setCameraPreset(mission.mode === 'mirror' ? 'top' : 'standard');
  }, []);

  const handleNextChallenge = useCallback(() => {
    if (!activeMission) return;
    const idx = CHALLENGE_MISSIONS.findIndex((m) => m.id === activeMission.id);
    const next = CHALLENGE_MISSIONS[idx + 1];
    if (next) {
      handleSelectMission(next);
    }
  }, [activeMission, handleSelectMission]);

  const hasNextChallenge = useMemo(() => {
    if (!activeMission) return false;
    const idx = CHALLENGE_MISSIONS.findIndex((m) => m.id === activeMission.id);
    return idx >= 0 && idx < CHALLENGE_MISSIONS.length - 1;
  }, [activeMission]);

  return (
    <main
      className="relative h-[100dvh] w-screen overflow-hidden bg-[#0d1321] select-none"
      data-mode={opticsState.mode}
      data-image-kind={opticsResult.imageKind}
      data-focused={String(opticsResult.isScreenFocused)}
    >
      {/* Dedicated Isolated Full-Bleed WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        data-testid="optics-canvas-mount"
        className="absolute inset-0 h-full w-full"
        aria-label="3D 物理光学实验光具座画布，可拖拽旋转与滚轮缩放视角"
      />

      {/* Graceful WebGL Fallback */}
      {webglError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0d1321]/95 p-6">
          <div className="max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6 text-center">
            <h1 className="font-display text-lg font-semibold text-white">3D 视图暂不可用</h1>
            <p className="mt-2 text-sm text-slate-300">{webglError}</p>
          </div>
        </div>
      )}

      {/* Collapsible Top Navigation Bar */}
      <TopBar
        mode={opticsState.mode}
        collapsed={headerCollapsed}
        onToggleCollapsed={() => setHeaderCollapsed((prev) => !prev)}
        onModeChange={handleModeChange}
        completedCount={completedIds.size}
        totalChallenges={CHALLENGE_MISSIONS.length}
        activeChallengeTitle={activeMission?.title ?? null}
        onOpenChallenges={() => {
          setGuideModalOpen(false);
          setChallengeModalOpen(true);
        }}
        onOpenGuide={() => {
          setChallengeModalOpen(false);
          setGuideTab('concepts');
          setGuideModalOpen(true);
        }}
      />

      {/* Collapsible Top-Left Optical Readout + Active Challenge Banner */}
      <ReadoutBar
        state={opticsState}
        result={opticsResult}
        collapsed={readoutCollapsed}
        headerCollapsed={headerCollapsed}
        onToggleCollapsed={() => setReadoutCollapsed((prev) => !prev)}
        activeChallenge={activeMission}
        isCurrentChallengeSolved={isCurrentChallengeSolved}
        onExitChallenge={() => {
          setActiveMissionId(null);
          setSolvedAttemptId(null);
        }}
        onNextChallenge={handleNextChallenge}
        onOpenChallengeList={() => {
          setGuideModalOpen(false);
          setChallengeModalOpen(true);
        }}
        hasNextChallenge={hasNextChallenge}
        onOpenGuideTab={(tab) => {
          setChallengeModalOpen(false);
          setGuideTab(tab);
          setGuideModalOpen(true);
        }}
      />

      {/* Collapsible Unified Bottom Control Dock */}
      <ControlDock
        state={opticsState}
        result={opticsResult}
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((prev) => !prev)}
        onUpdateState={handleUpdateState}
        onCameraPreset={handleCameraPreset}
        onReset={handleReset}
      />

      {/* Challenge Selection Dialog */}
      <ChallengeModal
        open={challengeModalOpen}
        completedIds={completedIds}
        activeMissionId={activeMissionId}
        onSelectMission={handleSelectMission}
        onClose={() => setChallengeModalOpen(false)}
      />

      {/* Grade 8 Concepts, Device Principles & Convex Law Reference Dialog */}
      <StudyGuideModal
        open={guideModalOpen}
        initialTab={guideTab}
        activeMode={opticsState.mode}
        onClose={() => setGuideModalOpen(false)}
        onApplyPreset={(patch) => {
          setActiveMissionId(null);
          handleUpdateState(patch);
          managerRef.current?.setCameraPreset(patch.mode === 'mirror' ? 'top' : 'standard');
        }}
      />
    </main>
  );
}
