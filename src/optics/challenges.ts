import type { ChallengeMission, OpticsResult, OpticsState } from './types';

export const CHALLENGE_MISSIONS: ChallengeMission[] = [
  {
    id: 'camera-principle',
    order: 1,
    title: '小小摄影师（照相机原理）',
    mode: 'convex',
    goalSummary: '在凸透镜实验中，调出「倒立、缩小的清晰实像」并让光屏准确对焦。',
    hint: '试试让物距 u 大于 2 倍焦距（u > 2f），再移动光屏或点击「自动对焦」找到清晰像。',
    takeaway: 'u > 2f 时，f < v < 2f，成倒立、缩小的实像——这就是照相机的工作原理！',
    initialPatch: {
      mode: 'convex',
      focalLength: 12,
      objectDistance: 18,
      screenDistance: 12,
      halfLensCovered: false,
    },
    check: (state: OpticsState, result: OpticsResult) =>
      state.mode === 'convex' &&
      result.imageKind === 'real' &&
      result.sizeComparison === 'diminished' &&
      result.isScreenFocused,
  },
  {
    id: 'projector-principle',
    order: 2,
    title: '自制投影仪（幻灯机原理）',
    mode: 'convex',
    goalSummary: '将蜡烛移至合适的物距，在光屏上投射出「倒立、放大的清晰实像」。',
    hint: '将蜡烛放在 1 倍焦距与 2 倍焦距之间（f < u < 2f），光屏移到 2f 以外接像。',
    takeaway: 'f < u < 2f 时，v > 2f，成倒立、放大的实像——投影仪放幻灯片时胶片必须倒插！',
    initialPatch: {
      mode: 'convex',
      focalLength: 10,
      objectDistance: 34,
      screenDistance: 15,
      halfLensCovered: false,
    },
    check: (state: OpticsState, result: OpticsResult) =>
      state.mode === 'convex' &&
      result.imageKind === 'real' &&
      result.sizeComparison === 'magnified' &&
      result.isScreenFocused,
  },
  {
    id: 'magnifier-principle',
    order: 3,
    title: '福尔摩斯放大镜',
    mode: 'convex',
    goalSummary: '调节蜡烛位置，让凸透镜成「正立、放大的虚像」。',
    hint: '把蜡烛往凸透镜靠近，直到物距小于焦距（u < f），观察同侧出现的放大虚像。',
    takeaway: 'u < f 时成正立、放大的虚像；一倍焦距（f）就是实像与虚像的分界点！',
    initialPatch: {
      mode: 'convex',
      focalLength: 14,
      objectDistance: 28,
      screenDistance: 28,
      halfLensCovered: false,
    },
    check: (state: OpticsState, result: OpticsResult) =>
      state.mode === 'convex' &&
      result.imageKind === 'virtual' &&
      result.orientation === 'upright' &&
      result.sizeComparison === 'magnified',
  },
  {
    id: 'measure-focal-length',
    order: 4,
    title: '黄金临界点（测焦距）',
    mode: 'convex',
    goalSummary: '找到「倒立、等大的清晰实像」，验证 u = v = 2f。',
    hint: '把物距 u 精准调到当前焦距 f 的 2 倍，并将光屏对准 2f 处。',
    takeaway: 'u = 2f 时 v = 2f，成倒立、等大实像；二倍焦距是实像放大与缩小的分界点！',
    initialPatch: {
      mode: 'convex',
      focalLength: 12,
      objectDistance: 36,
      screenDistance: 18,
      halfLensCovered: false,
    },
    check: (state: OpticsState, result: OpticsResult) =>
      state.mode === 'convex' &&
      result.imageKind === 'real' &&
      result.sizeComparison === 'equal' &&
      result.isScreenFocused,
  },
  {
    id: 'mirror-symmetry',
    order: 5,
    title: '平面镜对称之谜',
    mode: 'mirror',
    goalSummary: '在平面镜实验中，将蜡烛放在距镜面 20 cm 处，验证物像等距对称。',
    hint: '拖动「物距 u」滑块至 20.0 cm，观察镜后虚像与原蜡烛的对称关系。',
    takeaway: '平面镜成像满足「等大、等距、垂直、虚像」，像与物体关于镜面完全对称。',
    initialPatch: {
      mode: 'mirror',
      objectDistance: 12,
    },
    check: (state: OpticsState, result: OpticsResult) =>
      state.mode === 'mirror' &&
      Math.abs(state.objectDistance - 20) <= 0.5 &&
      result.imageDistance !== null &&
      Math.abs(result.imageDistance - 20) <= 0.5,
  },
  {
    id: 'pinhole-zoom',
    order: 6,
    title: '小孔放大魔法',
    mode: 'pinhole',
    goalSummary: '在小孔成像中，调出清晰且放大倍数 ≥ 1.5 倍的倒立实像。',
    hint: '让光屏距 v 大于物距 u 的 1.5 倍，同时保持小孔直径足够小（≤ 3 mm）以保证清晰。',
    takeaway: '小孔成像原理是「光的直线传播」，像与物高之比等于 v / u，孔越小像越清晰但越暗。',
    initialPatch: {
      mode: 'pinhole',
      objectDistance: 24,
      screenDistance: 18,
      pinholeDiameter: 6,
    },
    check: (state: OpticsState, result: OpticsResult) =>
      state.mode === 'pinhole' &&
      result.isScreenFocused &&
      result.magnification !== null &&
      Math.abs(result.magnification) >= 1.5,
  },
];

export interface ChallengeCheckStep {
  label: string;
  met: boolean;
}

export function evaluateChallenge(
  missionId: string,
  state: OpticsState,
  result: OpticsResult,
): boolean {
  const mission = CHALLENGE_MISSIONS.find((m) => m.id === missionId);
  if (!mission) return false;
  return mission.check(state, result);
}

/**
 * Returns live per-condition progress steps so students immediately see which
 * requirement is satisfied and which one still needs adjustment.
 */
export function getChallengeSteps(
  missionId: string,
  state: OpticsState,
  result: OpticsResult,
): ChallengeCheckStep[] {
  const f = state.focalLength;
  const u = state.objectDistance;
  const vOutOfBench =
    result.mode === 'convex' &&
    result.imageKind === 'real' &&
    result.imageDistance !== null &&
    result.imageDistance > 48;

  switch (missionId) {
    case 'camera-principle':
      return [
        { label: `物距 u > 2f（当前 ${u.toFixed(1)} / ${(2 * f).toFixed(1)} cm）`, met: state.mode === 'convex' && result.imageKind === 'real' && result.sizeComparison === 'diminished' },
        {
          label: result.isScreenFocused
            ? '光屏已对焦'
            : result.imageDistance !== null
              ? `移动光屏到 ${result.imageDistance.toFixed(1)} cm（或点「自动对焦」）`
              : '先调出实像再对焦光屏',
          met: state.mode === 'convex' && result.imageKind === 'real' && result.isScreenFocused,
        },
      ];

    case 'projector-principle':
      return [
        {
          label: `物距 f < u < 2f（当前 ${u.toFixed(1)} cm，范围 ${f.toFixed(0)}~${(2 * f).toFixed(0)} cm）`,
          met: state.mode === 'convex' && result.imageKind === 'real' && result.sizeComparison === 'magnified',
        },
        {
          label: vOutOfBench
            ? `像距 v=${result.imageDistance?.toFixed(1)} cm 超出光具座(48cm)，把物距 u 稍微调大一点`
            : result.isScreenFocused
              ? '光屏已对焦'
              : result.imageDistance !== null
                ? `移动光屏到 ${result.imageDistance.toFixed(1)} cm（或点「自动对焦」）`
                : '先调出放大实像再对焦光屏',
          met: state.mode === 'convex' && result.imageKind === 'real' && result.isScreenFocused,
        },
      ];

    case 'magnifier-principle':
      return [
        {
          label: `把物距 u 调小到小于焦距 f（当前 ${u.toFixed(1)} / ${f.toFixed(1)} cm）`,
          met: state.mode === 'convex' && result.imageKind === 'virtual' && result.orientation === 'upright' && result.sizeComparison === 'magnified',
        },
      ];

    case 'measure-focal-length':
      return [
        {
          label: `物距 u = 2f（当前 ${u.toFixed(1)} cm，目标 ${(2 * f).toFixed(1)} cm）`,
          met: state.mode === 'convex' && result.imageKind === 'real' && result.sizeComparison === 'equal',
        },
        {
          label: result.isScreenFocused
            ? '光屏已对焦（v = 2f）'
            : result.imageDistance !== null
              ? `把光屏移到 ${result.imageDistance.toFixed(1)} cm（或点「自动对焦」）`
              : '先调出等大实像再对焦光屏',
          met: state.mode === 'convex' && result.imageKind === 'real' && result.isScreenFocused,
        },
      ];

    case 'mirror-symmetry':
      return [
        {
          label: `拖动「物距 u」到 20.0 cm（当前 ${u.toFixed(1)} cm）`,
          met: state.mode === 'mirror' && Math.abs(u - 20) <= 0.5,
        },
      ];

    case 'pinhole-zoom': {
      const mag = result.magnification !== null ? Math.abs(result.magnification) : 0;
      return [
        {
          label: `放大倍数 v/u ≥ 1.50×（当前 ${mag.toFixed(2)}×）`,
          met: state.mode === 'pinhole' && mag >= 1.5,
        },
        {
          label: result.isScreenFocused
            ? `成像清晰（孔径 ${state.pinholeDiameter.toFixed(1)} mm）`
            : `调小小孔直径 D ≤ 3.0 mm 让成像变清晰（当前 ${state.pinholeDiameter.toFixed(1)} mm）`,
          met: state.mode === 'pinhole' && result.isScreenFocused,
        },
      ];
    }

    default:
      return [];
  }
}

export interface StudyTipItem {
  step: string;
  title: string;
  detail: string;
}

export const STUDY_SUGGESTIONS: StudyTipItem[] = [
  {
    step: '01',
    title: '先盯住「三条特殊光线」，别死背结论',
    detail:
      '打开光路动画，只看「平行过焦」和「过光心不变」两条光线：它们真实相交的地方就是实像，反向延长线相交的地方就是虚像。看懂光路，规律自然记牢。',
  },
  {
    step: '02',
    title: '抓住两个关键分界点：f 与 2f',
    detail:
      '慢慢拖动蜡烛从 45 cm 移向透镜：跨过 2f 时像由缩小变放大，跨过 f 时实像突然消失并翻转成同侧正立虚像。动手感受临界点的突变比刷十道题都管用。',
  },
  {
    step: '03',
    title: '试试期中必考陷阱「遮挡上半透镜」',
    detail:
      '很多同学以为挡住一半透镜，光屏上的火焰就只剩一半。点开下方「遮挡上半镜」亲自验证：下半部分透镜依然能让物体各点发出的光线会聚，所以像依然完整，只是变暗！',
  },
];

export interface ConvexRuleRow {
  zone: string;
  imageRange: string;
  nature: string;
  app: string;
  presetU: number;
  presetF: number;
}

export const CONVEX_RULE_TABLE: ConvexRuleRow[] = [
  {
    zone: 'u > 2f',
    imageRange: 'f < v < 2f',
    nature: '倒立 · 缩小 · 实像',
    app: '照相机',
    presetU: 32,
    presetF: 12,
  },
  {
    zone: 'u = 2f',
    imageRange: 'v = 2f',
    nature: '倒立 · 等大 · 实像',
    app: '测焦距',
    presetU: 24,
    presetF: 12,
  },
  {
    zone: 'f < u < 2f',
    imageRange: 'v > 2f',
    nature: '倒立 · 放大 · 实像',
    app: '投影仪 / 幻灯机',
    presetU: 18,
    presetF: 12,
  },
  {
    zone: 'u = f',
    imageRange: '平行光不成像',
    nature: '不成像',
    app: '探照灯 / 手电筒',
    presetU: 12,
    presetF: 12,
  },
  {
    zone: 'u < f',
    imageRange: '物像同侧',
    nature: '正立 · 放大 · 虚像',
    app: '放大镜',
    presetU: 8,
    presetF: 12,
  },
];

export const MEMORY_MNEMONICS: { title: string; body: string }[] = [
  {
    title: '分界点口诀',
    body: '一倍焦距分虚实，二倍焦距分大小。',
  },
  {
    title: '动态变化口诀',
    body: '成实像时：物近像远像变大；成虚像时：物近像近像变小。',
  },
  {
    title: '实像与虚像区别',
    body: '实像都是倒立的，能用光屏承接；虚像都是正立的，只能用眼睛逆着光线看。',
  },
];
