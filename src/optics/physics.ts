import type {
  OpticsResult,
  OpticsState,
  RayLegendItem,
  RaySegment,
  SizeComparison,
} from './types';

export const BENCH_HALF_LENGTH_CM = 50;
export const DEFAULT_OBJECT_HEIGHT_CM = 6;
export const LENS_HALF_APERTURE_CM = 8.5;

export const DEFAULT_OPTICS_STATE: OpticsState = {
  mode: 'convex',
  objectType: 'candle',
  objectDistance: 30,
  focalLength: 12,
  screenDistance: 20,
  pinholeDiameter: 3,
  objectHeight: DEFAULT_OBJECT_HEIGHT_CM,
  halfLensCovered: false,
  showRays: true,
  dualPointRays: true,
  animatePhotons: true,
};

function classifySize(absMag: number): SizeComparison {
  if (Math.abs(absMag - 1) <= 0.06) return 'equal';
  return absMag > 1 ? 'magnified' : 'diminished';
}

function sizeToChinese(size: SizeComparison): string {
  switch (size) {
    case 'magnified':
      return '放大';
    case 'equal':
      return '等大';
    case 'diminished':
      return '缩小';
    default:
      return '';
  }
}

/**
 * Clamp a ray line segment to stay within the visual optical bench x-bounds [-52, 52] cm.
 */
function rayEndAtX(
  x0: number,
  y0: number,
  dx: number,
  dy: number,
  targetX: number,
): { x: number; y: number } {
  if (Math.abs(dx) < 1e-6) {
    return { x: x0, y: y0 };
  }
  const t = (targetX - x0) / dx;
  return { x: targetX, y: y0 + dy * t };
}

export function calculateConvexLens(state: OpticsState): OpticsResult {
  const u = Math.max(2, state.objectDistance);
  const f = Math.max(5, state.focalLength);
  const h = state.objectHeight;
  const dScreen = state.screenDistance;
  const xObj = -u;
  const rays: RaySegment[] = [];

  // Focal singularity: u ≈ f (no image, parallel emergent rays)
  if (Math.abs(u - f) < 0.35) {
    // Ray 1 (parallel to axis -> through F') unless upper lens is covered
    if (!state.halfLensCovered) {
      rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: h }, kind: 'real', colorIndex: 0 });
      const end1 = rayEndAtX(0, h, f, -h, BENCH_HALF_LENGTH_CM);
      rays.push({ from: { x: 0, y: h }, to: end1, kind: 'real', colorIndex: 0 });
    }

    // Ray 2 (through optical center O -> undeviated)
    rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: 0 }, kind: 'real', colorIndex: 1 });
    const end2 = rayEndAtX(0, 0, u, -h, BENCH_HALF_LENGTH_CM);
    rays.push({ from: { x: 0, y: 0 }, to: end2, kind: 'real', colorIndex: 1 });

    // Lower-half helper ray (parallel-emerging from lower lens edge to prove brightness / parallelism)
    const yLower = -Math.min(h * 0.65, 4.2);
    rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: yLower }, kind: 'real', colorIndex: 2 });
    const end3 = rayEndAtX(0, yLower, u, -h, BENCH_HALF_LENGTH_CM);
    rays.push({ from: { x: 0, y: yLower }, to: end3, kind: 'real', colorIndex: 2 });

    // Optional second point B (object base at y = 0) -> exits parallel to optical axis when u = f
    if (state.dualPointRays) {
      const yB = 2.6;
      if (!state.halfLensCovered) {
        rays.push({ from: { x: xObj, y: 0 }, to: { x: 0, y: yB }, kind: 'real', colorIndex: 3 });
        rays.push({ from: { x: 0, y: yB }, to: { x: BENCH_HALF_LENGTH_CM, y: yB }, kind: 'real', colorIndex: 3 });
      }
      rays.push({ from: { x: xObj, y: 0 }, to: { x: 0, y: -yB }, kind: 'real', colorIndex: 3 });
      rays.push({ from: { x: 0, y: -yB }, to: { x: BENCH_HALF_LENGTH_CM, y: -yB }, kind: 'real', colorIndex: 3 });
    }

    return {
      mode: 'convex',
      imageX: null,
      imageDistance: null,
      magnification: null,
      imageHeight: null,
      imageKind: 'none',
      orientation: 'none',
      sizeComparison: 'none',
      isScreenFocused: false,
      screenBlur: 1,
      screenBrightness: state.halfLensCovered ? 0.3 : 0.6,
      screenProjectedHeight: null,
      natureLabel: '不成像（出射平行光）',
      zoneFormula: 'u = f',
      application: '手电筒 / 探照灯',
      tip: '物距等于焦距时，折射光线互相平行，无法会聚成实像，也不相交成虚像。',
      rays,
    };
  }

  // Thin lens equation: 1/u + 1/v = 1/f => v = (u * f) / (u - f)
  const v = (u * f) / (u - f);
  const m = -v / u; // negative = inverted real, positive = upright virtual
  const hImg = m * h;
  const absMag = Math.abs(m);
  const sizeComparison = classifySize(absMag);

  if (v > 0) {
    // Real image on right side (x = +v)
    const rayLimitX = Math.max(BENCH_HALF_LENGTH_CM, Math.min(v + 8, 54));

    // Ray 1: parallel to axis (hits lens at y = h, upper half)
    if (!state.halfLensCovered) {
      rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: h }, kind: 'real', colorIndex: 0 });
      const end1 = rayEndAtX(0, h, v, hImg - h, Math.min(rayLimitX, Math.max(v, dScreen) + 4));
      rays.push({ from: { x: 0, y: h }, to: end1, kind: 'real', colorIndex: 0 });
    }

    // Ray 2: through optical center O (0, 0)
    rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: 0 }, kind: 'real', colorIndex: 1 });
    const end2 = rayEndAtX(0, 0, v, hImg, Math.min(rayLimitX, Math.max(v, dScreen) + 4));
    rays.push({ from: { x: 0, y: 0 }, to: end2, kind: 'real', colorIndex: 1 });

    // Ray 3: through left focal point F (-f, 0) -> hits lower lens at yLens3, exits parallel at y = hImg
    const yLens3 = hImg;
    if (Math.abs(yLens3) <= LENS_HALF_APERTURE_CM) {
      rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: yLens3 }, kind: 'real', colorIndex: 2 });
      const endX3 = Math.min(rayLimitX, Math.max(v, dScreen) + 4);
      rays.push({ from: { x: 0, y: yLens3 }, to: { x: endX3, y: yLens3 }, kind: 'real', colorIndex: 2 });
    } else {
      // Fallback lower-half ray so students always see lower lens rays forming the full image even when upper half is covered
      const yLower = -4.2;
      rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: yLower }, kind: 'real', colorIndex: 2 });
      const end3 = rayEndAtX(0, yLower, v, hImg - yLower, Math.min(rayLimitX, Math.max(v, dScreen) + 4));
      rays.push({ from: { x: 0, y: yLower }, to: end3, kind: 'real', colorIndex: 2 });
    }

    // Optional second point B (object base at y = 0) -> converges right onto optical axis at B'(v, 0)
    if (state.dualPointRays) {
      const yB = 2.6;
      const endXB = Math.min(rayLimitX, Math.max(v, dScreen) + 4);
      if (!state.halfLensCovered) {
        rays.push({ from: { x: xObj, y: 0 }, to: { x: 0, y: yB }, kind: 'real', colorIndex: 3 });
        const outTopB = rayEndAtX(0, yB, v, -yB, endXB);
        rays.push({ from: { x: 0, y: yB }, to: outTopB, kind: 'real', colorIndex: 3 });
      }
      rays.push({ from: { x: xObj, y: 0 }, to: { x: 0, y: -yB }, kind: 'real', colorIndex: 3 });
      const outBotB = rayEndAtX(0, -yB, v, yB, endXB);
      rays.push({ from: { x: 0, y: -yB }, to: outBotB, kind: 'real', colorIndex: 3 });
    }

    const focusError = Math.abs(dScreen - v);
    const focusTolerance = Math.max(1.2, v * 0.055);
    const isScreenFocused = focusError <= focusTolerance;
    const screenBlur = Math.min(1, focusError / Math.max(10, v * 0.45));
    const baseBrightness = state.halfLensCovered ? 0.5 : 1.0;

    let zoneFormula = 'u > 2f';
    let application = '照相机';
    let tip = '物距大于二倍焦距，像距在一倍到二倍焦距之间，成倒立、缩小的实像。';

    if (sizeComparison === 'equal') {
      zoneFormula = 'u = 2f';
      application = '测焦距临界点';
      tip = '物距等于二倍焦距时，像距也等于二倍焦距，成倒立、等大的实像，是放大与缩小的分界点。';
    } else if (sizeComparison === 'magnified') {
      zoneFormula = 'f < u < 2f';
      application = '投影仪 / 幻灯机';
      tip = '物距在一倍和二倍焦距之间，像距大于二倍焦距，成倒立、放大的实像。';
    }

    if (state.halfLensCovered) {
      tip = '挡住凸透镜上半部分后，下半部分仍能会聚来自物体各点的光线，像依然完整，只是亮度减半！';
    }

    return {
      mode: 'convex',
      imageX: v,
      imageDistance: v,
      magnification: m,
      imageHeight: hImg,
      imageKind: 'real',
      orientation: 'inverted',
      sizeComparison,
      isScreenFocused,
      screenBlur,
      screenBrightness: baseBrightness,
      screenProjectedHeight: hImg * (dScreen / v),
      natureLabel: `倒立 · ${sizeToChinese(sizeComparison)} · 实像`,
      zoneFormula,
      application,
      tip,
      rays,
    };
  }

  // Virtual image on left side (v < 0, u < f)
  const clampedVirtualX = Math.max(-BENCH_HALF_LENGTH_CM - 6, v);
  const virtualScale = Math.abs(v) > 0.01 ? (clampedVirtualX - 0) / v : 1;

  // Ray 1: parallel to axis -> through F'(+f, 0), virtual backward extension to (v, hImg)
  if (!state.halfLensCovered) {
    rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: h }, kind: 'real', colorIndex: 0 });
    const end1 = rayEndAtX(0, h, f, -h, Math.min(BENCH_HALF_LENGTH_CM, 38));
    rays.push({ from: { x: 0, y: h }, to: end1, kind: 'real', colorIndex: 0 });
    rays.push({
      from: { x: 0, y: h },
      to: { x: clampedVirtualX, y: h + (hImg - h) * virtualScale },
      kind: 'virtual',
      colorIndex: 0,
    });
  }

  // Ray 2: through optical center O -> undeviated, virtual backward extension to (v, hImg)
  rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: 0 }, kind: 'real', colorIndex: 1 });
  const end2 = rayEndAtX(0, 0, u, -h, Math.min(BENCH_HALF_LENGTH_CM, 38));
  rays.push({ from: { x: 0, y: 0 }, to: end2, kind: 'real', colorIndex: 1 });
  rays.push({
    from: { x: 0, y: 0 },
    to: { x: clampedVirtualX, y: hImg * virtualScale },
    kind: 'virtual',
    colorIndex: 1,
  });

  // Ray 3: lower lens ray pointing away from virtual image so lower half is also visible
  const yLower = -3.2;
  rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: yLower }, kind: 'real', colorIndex: 2 });
  const outDx = 0 - v;
  const outDy = yLower - hImg;
  const end3 = rayEndAtX(0, yLower, outDx, outDy, Math.min(BENCH_HALF_LENGTH_CM, 38));
  rays.push({ from: { x: 0, y: yLower }, to: end3, kind: 'real', colorIndex: 2 });
  rays.push({
    from: { x: 0, y: yLower },
    to: { x: clampedVirtualX, y: yLower + (hImg - yLower) * virtualScale },
    kind: 'virtual',
    colorIndex: 2,
  });

  // Optional second point B (object base at y = 0) -> virtual extensions meet at B'(v, 0) on axis
  if (state.dualPointRays) {
    const yB = 2.6;
    const outXLimit = Math.min(BENCH_HALF_LENGTH_CM, 38);
    if (!state.halfLensCovered) {
      rays.push({ from: { x: xObj, y: 0 }, to: { x: 0, y: yB }, kind: 'real', colorIndex: 3 });
      const outTopB = rayEndAtX(0, yB, -v, yB, outXLimit);
      rays.push({ from: { x: 0, y: yB }, to: outTopB, kind: 'real', colorIndex: 3 });
      rays.push({
        from: { x: 0, y: yB },
        to: { x: clampedVirtualX, y: yB * (1 - virtualScale) },
        kind: 'virtual',
        colorIndex: 3,
      });
    }
    rays.push({ from: { x: xObj, y: 0 }, to: { x: 0, y: -yB }, kind: 'real', colorIndex: 3 });
    const outBotB = rayEndAtX(0, -yB, -v, -yB, outXLimit);
    rays.push({ from: { x: 0, y: -yB }, to: outBotB, kind: 'real', colorIndex: 3 });
    rays.push({
      from: { x: 0, y: -yB },
      to: { x: clampedVirtualX, y: -yB * (1 - virtualScale) },
      kind: 'virtual',
      colorIndex: 3,
    });
  }

  return {
    mode: 'convex',
    imageX: v,
    imageDistance: Math.abs(v),
    magnification: m,
    imageHeight: hImg,
    imageKind: 'virtual',
    orientation: 'upright',
    sizeComparison: 'magnified',
    isScreenFocused: false,
    screenBlur: 1,
    screenBrightness: state.halfLensCovered ? 0.25 : 0.45,
    screenProjectedHeight: null,
    natureLabel: '正立 · 放大 · 虚像',
    zoneFormula: 'u < f',
    application: '放大镜',
    tip: state.halfLensCovered
      ? '挡住上半部分透镜，放大镜仍能看到完整的正立放大虚像，只是观察起来稍暗一些。'
      : '物距小于焦距时，折射光线发散，反向延长线在同侧相交成正立、放大的虚像，光屏无法承接！',
    rays,
  };
}

export function calculateConcaveLens(state: OpticsState): OpticsResult {
  const u = Math.max(4, state.objectDistance);
  const f = Math.max(5, state.focalLength);
  const h = state.objectHeight;
  const xObj = -u;

  // Diverging lens: f_signed = -f -> 1/v = -1/f - 1/u => v = -(u * f) / (u + f)
  const v = -(u * f) / (u + f);
  const m = -v / u; // positive, always < 1
  const hImg = m * h;
  const rays: RaySegment[] = [];

  // Ray 1: parallel to axis -> diverges as if coming from left virtual focus F(-f, 0)
  rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: h }, kind: 'real', colorIndex: 0 });
  const end1 = rayEndAtX(0, h, f, h, 36);
  rays.push({ from: { x: 0, y: h }, to: end1, kind: 'real', colorIndex: 0 });
  rays.push({ from: { x: 0, y: h }, to: { x: -f, y: 0 }, kind: 'virtual', colorIndex: 0 });

  // Ray 2: through optical center O -> undeviated
  rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: 0 }, kind: 'real', colorIndex: 1 });
  const end2 = rayEndAtX(0, 0, u, -h, 36);
  rays.push({ from: { x: 0, y: 0 }, to: end2, kind: 'real', colorIndex: 1 });

  // Ray 3: aimed toward right focal point F'(+f, 0) -> emerges parallel to axis at y = hImg
  const yLens3 = (h * f) / (u + f);
  rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: yLens3 }, kind: 'real', colorIndex: 2 });
  rays.push({ from: { x: 0, y: yLens3 }, to: { x: 36, y: yLens3 }, kind: 'real', colorIndex: 2 });
  rays.push({ from: { x: 0, y: yLens3 }, to: { x: v, y: hImg }, kind: 'virtual', colorIndex: 2 });

  // Optional second point B (object base at y = 0) -> diverges as if from B'(v, 0) on axis
  if (state.dualPointRays) {
    const yB = 2.6;
    rays.push({ from: { x: xObj, y: 0 }, to: { x: 0, y: yB }, kind: 'real', colorIndex: 3 });
    rays.push({ from: { x: 0, y: yB }, to: rayEndAtX(0, yB, -v, yB, 36), kind: 'real', colorIndex: 3 });
    rays.push({ from: { x: 0, y: yB }, to: { x: v, y: 0 }, kind: 'virtual', colorIndex: 3 });

    rays.push({ from: { x: xObj, y: 0 }, to: { x: 0, y: -yB }, kind: 'real', colorIndex: 3 });
    rays.push({ from: { x: 0, y: -yB }, to: rayEndAtX(0, -yB, -v, -yB, 36), kind: 'real', colorIndex: 3 });
    rays.push({ from: { x: 0, y: -yB }, to: { x: v, y: 0 }, kind: 'virtual', colorIndex: 3 });
  }

  return {
    mode: 'concave',
    imageX: v,
    imageDistance: Math.abs(v),
    magnification: m,
    imageHeight: hImg,
    imageKind: 'virtual',
    orientation: 'upright',
    sizeComparison: 'diminished',
    isScreenFocused: false,
    screenBlur: 1,
    screenBrightness: 0,
    screenProjectedHeight: null,
    natureLabel: '正立 · 缩小 · 虚像',
    zoneFormula: '任意物距 u > 0',
    application: '近视眼镜 / 防盗门猫眼',
    tip: '凹透镜对光线有发散作用，无论物体放在哪里，都只能成正立、缩小的虚像，且像距总小于焦距。',
    rays,
  };
}

export function calculatePlaneMirror(state: OpticsState): OpticsResult {
  const u = Math.max(4, state.objectDistance);
  const h = state.objectHeight;
  const xObj = -u;
  const xImg = u; // virtual image behind the mirror at +u
  const rays: RaySegment[] = [];

  // Two incident rays from object tip (xObj, h) to mirror plane (x = 0) reflecting back toward observer eye on left
  const hitY1 = h; // horizontal ray -> reflects straight back (normal incidence)
  rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: hitY1 }, kind: 'real', colorIndex: 0 });
  rays.push({ from: { x: 0, y: hitY1 }, to: { x: -Math.min(44, u + 12), y: hitY1 }, kind: 'real', colorIndex: 0 });
  rays.push({ from: { x: 0, y: hitY1 }, to: { x: xImg, y: h }, kind: 'virtual', colorIndex: 0 });

  // Oblique ray hitting mirror at y = h * 0.45 -> reflects downward/leftward to observer eye
  const hitY2 = h * 0.38;
  const eyeX = -Math.max(22, Math.min(42, u + 10));
  const refEnd2 = rayEndAtX(0, hitY2, -u, hitY2 - h, eyeX);
  rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: hitY2 }, kind: 'real', colorIndex: 1 });
  rays.push({ from: { x: 0, y: hitY2 }, to: refEnd2, kind: 'real', colorIndex: 1 });
  rays.push({ from: { x: 0, y: hitY2 }, to: { x: xImg, y: h }, kind: 'virtual', colorIndex: 1 });

  // Second oblique ray hitting mirror at y = -1.0 -> reflects to eye
  const hitY3 = -1.0;
  const refEnd3 = rayEndAtX(0, hitY3, -u, hitY3 - h, eyeX);
  rays.push({ from: { x: xObj, y: h }, to: { x: 0, y: hitY3 }, kind: 'real', colorIndex: 2 });
  rays.push({ from: { x: 0, y: hitY3 }, to: refEnd3, kind: 'real', colorIndex: 2 });
  rays.push({ from: { x: 0, y: hitY3 }, to: { x: xImg, y: h }, kind: 'virtual', colorIndex: 2 });

  // Optional second point B (object base at y = 0) -> mirror symmetric virtual base B'(+u, 0)
  if (state.dualPointRays) {
    rays.push({ from: { x: xObj, y: 0 }, to: { x: 0, y: 0 }, kind: 'real', colorIndex: 3 });
    rays.push({ from: { x: 0, y: 0 }, to: { x: -Math.min(44, u + 12), y: 0 }, kind: 'real', colorIndex: 3 });
    rays.push({ from: { x: 0, y: 0 }, to: { x: xImg, y: 0 }, kind: 'virtual', colorIndex: 3 });

    const hitYB = -2.2;
    const refEndB = rayEndAtX(0, hitYB, -u, hitYB, eyeX);
    rays.push({ from: { x: xObj, y: 0 }, to: { x: 0, y: hitYB }, kind: 'real', colorIndex: 3 });
    rays.push({ from: { x: 0, y: hitYB }, to: refEndB, kind: 'real', colorIndex: 3 });
    rays.push({ from: { x: 0, y: hitYB }, to: { x: xImg, y: 0 }, kind: 'virtual', colorIndex: 3 });
  }

  return {
    mode: 'mirror',
    imageX: xImg,
    imageDistance: u,
    magnification: 1,
    imageHeight: h,
    imageKind: 'virtual',
    orientation: 'upright',
    sizeComparison: 'equal',
    isScreenFocused: false,
    screenBlur: 0,
    screenBrightness: 0,
    screenProjectedHeight: null,
    natureLabel: '正立 · 等大 · 虚像（镜面对称）',
    zoneFormula: 'v = u（物像等距）',
    application: '穿衣镜 / 潜望镜',
    tip: '平面镜所成的像与物体大小相等、到镜面距离相等，连线与镜面垂直；人眼逆着反射光线看去，像就在镜后。',
    rays,
  };
}

export function calculatePinhole(state: OpticsState): OpticsResult {
  const u = Math.max(5, state.objectDistance);
  const v = Math.max(5, state.screenDistance);
  const h = state.objectHeight;
  const apertureMm = Math.max(1, state.pinholeDiameter);
  const xObj = -u;

  // Similar triangles: h' / h = -v / u
  const m = -v / u;
  const hImg = m * h;
  const sizeComparison = classifySize(Math.abs(m));

  // Larger pinhole => brighter image, more geometric blur (circle of confusion = D * (1 + v/u))
  const blurSpotMm = apertureMm * (1 + v / u);
  const screenBlur = Math.min(1, Math.max(0, (blurSpotMm - 2.2) / 14));
  const screenBrightness = Math.min(1, 0.25 + (apertureMm / 10) * 0.75);

  const rays: RaySegment[] = [
    // Top of object through pinhole (0, 0) to bottom of image (v, hImg)
    { from: { x: xObj, y: h }, to: { x: 0, y: 0 }, kind: 'real', colorIndex: 0 },
    { from: { x: 0, y: 0 }, to: { x: v, y: hImg }, kind: 'real', colorIndex: 0 },
    // Center of object (xObj, h/2) through pinhole to (v, hImg/2)
    { from: { x: xObj, y: h * 0.5 }, to: { x: 0, y: 0 }, kind: 'real', colorIndex: 1 },
    { from: { x: 0, y: 0 }, to: { x: v, y: hImg * 0.5 }, kind: 'real', colorIndex: 1 },
    // Base of flame (xObj, 0) straight along axis to (v, 0)
    { from: { x: xObj, y: 0 }, to: { x: 0, y: 0 }, kind: 'real', colorIndex: 2 },
    { from: { x: 0, y: 0 }, to: { x: v, y: 0 }, kind: 'real', colorIndex: 2 },
  ];

  const isSharp = screenBlur <= 0.35;

  return {
    mode: 'pinhole',
    imageX: v,
    imageDistance: v,
    magnification: m,
    imageHeight: hImg,
    imageKind: 'real',
    orientation: 'inverted',
    sizeComparison,
    isScreenFocused: isSharp,
    screenBlur,
    screenBrightness,
    screenProjectedHeight: hImg,
    natureLabel: `倒立 · ${sizeToChinese(sizeComparison)} · 实像`,
    zoneFormula: `像高 / 物高 = v / u = ${Math.abs(m).toFixed(2)}`,
    application: '树荫下的圆形光斑 / 针孔相机',
    tip: isSharp
      ? '光线沿直线穿过小孔在光屏上成倒立实像；像的形状只与物体有关，与小孔形状无关。'
      : '小孔直径太大了！孔径越大光斑越亮但重影越模糊，试着调小孔径让成像重新变清晰。',
    rays,
  };
}

export function calculateOptics(state: OpticsState): OpticsResult {
  switch (state.mode) {
    case 'convex':
      return calculateConvexLens(state);
    case 'concave':
      return calculateConcaveLens(state);
    case 'mirror':
      return calculatePlaneMirror(state);
    case 'pinhole':
      return calculatePinhole(state);
  }
}

/**
 * Helper to compute the ideal screen distance for auto-focusing in convex lens mode.
 */
export function getAutoFocusScreenDistance(state: OpticsState): number | null {
  if (state.mode !== 'convex') return null;
  const result = calculateConvexLens(state);
  if (result.imageKind !== 'real' || result.imageDistance === null) return null;
  return Math.max(8, Math.min(48, Number(result.imageDistance.toFixed(1))));
}

/**
 * Returns human-readable Chinese explanations for each colored ray (and dashed virtual extensions)
 * matching the exact rays rendered in the 3D scene for the active experiment mode.
 */
export function getRayLegend(state: OpticsState, result: OpticsResult): RayLegendItem[] {
  const hasVirtual = result.rays.some((r) => r.kind === 'virtual');

  if (state.mode === 'convex') {
    const items: RayLegendItem[] = [
      {
        id: 'amber',
        colorHex: '#f59e0b',
        muted: state.halfLensCovered,
        label: state.halfLensCovered
          ? '黄线：平行主光轴（被上半遮挡卡挡住）'
          : "黄线：平行主光轴 → 折射过右焦点 F'",
      },
      {
        id: 'sky',
        colorHex: '#38bdf8',
        label: '蓝线：过光心 O → 传播方向不变',
      },
      {
        id: 'emerald',
        colorHex: '#10b981',
        label:
          result.imageKind === 'real'
            ? '绿线：过左焦点 F / 下半镜 → 会聚于像顶 A\''
            : '绿线：经下半透镜折射',
      },
    ];
    if (state.dualPointRays) {
      items.push({
        id: 'rose',
        colorHex: '#f472b6',
        label:
          result.imageKind === 'real'
            ? '粉线：物底 B 光线 → 像底 B\'（A\' 在下方＝倒立）'
            : result.imageKind === 'virtual'
              ? '粉线：物底 B 光线 → 像底 B\'（A\' 在上方＝正立）'
              : '粉线：物底 B 光线 → 折射出射平行光',
      });
    }
    if (hasVirtual) {
      items.push({
        id: 'virtual',
        colorHex: '#94a3b8',
        dashed: true,
        label: '虚线：反向延长线（相交成虚像）',
      });
    }
    return items;
  }

  if (state.mode === 'concave') {
    const items: RayLegendItem[] = [
      {
        id: 'amber',
        colorHex: '#f59e0b',
        label: '黄线：平行主光轴 → 发散（反向过 F）',
      },
      {
        id: 'sky',
        colorHex: '#38bdf8',
        label: '蓝线：过光心 O → 传播方向不变',
      },
      {
        id: 'emerald',
        colorHex: '#10b981',
        label: "绿线：射向 F' → 折射后平行主光轴",
      },
    ];
    if (state.dualPointRays) {
      items.push({
        id: 'rose',
        colorHex: '#f472b6',
        label: '粉线：物底 B 光线 → 像底 B\'（A\' 在上方＝正立）',
      });
    }
    items.push({
      id: 'virtual',
      colorHex: '#94a3b8',
      dashed: true,
      label: '虚线：反向延长线（相交成虚像）',
    });
    return items;
  }

  if (state.mode === 'mirror') {
    const items: RayLegendItem[] = [
      {
        id: 'amber',
        colorHex: '#f59e0b',
        label: '黄线：物顶垂直入射 → 原路反射',
      },
      {
        id: 'sky',
        colorHex: '#38bdf8',
        label: '蓝线：物顶斜射镜面中段 → 反射入眼',
      },
      {
        id: 'emerald',
        colorHex: '#10b981',
        label: '绿线：物顶斜射镜面下段 → 反射入眼',
      },
    ];
    if (state.dualPointRays) {
      items.push({
        id: 'rose',
        colorHex: '#f472b6',
        label: '粉线：物底 B 光线 → 镜后像底 B\'（上下同向＝正立）',
      });
    }
    items.push({
      id: 'virtual',
      colorHex: '#94a3b8',
      dashed: true,
      label: '虚线：镜后反向延长线（交于对称虚像）',
    });
    return items;
  }

  // Pinhole mode
  return [
    {
      id: 'amber',
      colorHex: '#f59e0b',
      label: '黄线：物顶光线 → 直线穿孔到像底',
    },
    {
      id: 'sky',
      colorHex: '#38bdf8',
      label: '蓝线：物中光线 → 直线穿孔到像中',
    },
    {
      id: 'emerald',
      colorHex: '#10b981',
      label: '绿线：物底光线 → 沿主光轴直行',
    },
  ];
}

