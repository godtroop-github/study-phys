import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOptics,
  DEFAULT_OPTICS_STATE,
  getAutoFocusScreenDistance,
  getRayLegend,
} from './physics';
import { CHALLENGE_MISSIONS, evaluateChallenge } from './challenges';
import {
  CORE_CONCEPTS,
  IMAGE_TYPE_COMPARISON,
  OPTICAL_DEVICE_GUIDES,
} from './knowledge';
import type { OpticsState } from './types';

function makeState(patch: Partial<OpticsState>): OpticsState {
  return { ...DEFAULT_OPTICS_STATE, ...patch };
}

test('convex lens u > 2f produces inverted diminished real image (camera)', () => {
  const state = makeState({
    mode: 'convex',
    focalLength: 10,
    objectDistance: 30,
    screenDistance: 15,
  });
  const res = calculateOptics(state);
  assert.equal(res.imageKind, 'real');
  assert.equal(res.orientation, 'inverted');
  assert.equal(res.sizeComparison, 'diminished');
  assert.ok(res.imageDistance !== null && Math.abs(res.imageDistance - 15) < 1e-6);
  assert.ok(res.magnification !== null && Math.abs(res.magnification - -0.5) < 1e-6);
  assert.equal(res.isScreenFocused, true);
  assert.equal(res.application, '照相机');
});

test('convex lens u = 2f produces inverted equal real image at v = 2f', () => {
  const state = makeState({
    mode: 'convex',
    focalLength: 12,
    objectDistance: 24,
    screenDistance: 24,
  });
  const res = calculateOptics(state);
  assert.equal(res.imageKind, 'real');
  assert.equal(res.sizeComparison, 'equal');
  assert.ok(res.imageDistance !== null && Math.abs(res.imageDistance - 24) < 1e-6);
  assert.equal(res.isScreenFocused, true);
});

test('convex lens f < u < 2f produces inverted magnified real image (projector)', () => {
  const state = makeState({
    mode: 'convex',
    focalLength: 10,
    objectDistance: 15,
    screenDistance: 30,
  });
  const res = calculateOptics(state);
  assert.equal(res.imageKind, 'real');
  assert.equal(res.sizeComparison, 'magnified');
  assert.ok(res.imageDistance !== null && Math.abs(res.imageDistance - 30) < 1e-6);
  assert.ok(res.magnification !== null && Math.abs(res.magnification - -2) < 1e-6);
  assert.equal(res.isScreenFocused, true);
});

test('convex lens u = f produces no image (parallel rays)', () => {
  const state = makeState({
    mode: 'convex',
    focalLength: 12,
    objectDistance: 12,
  });
  const res = calculateOptics(state);
  assert.equal(res.imageKind, 'none');
  assert.equal(res.imageDistance, null);
  assert.equal(res.isScreenFocused, false);
});

test('convex lens u < f produces upright magnified virtual image (magnifier)', () => {
  const state = makeState({
    mode: 'convex',
    focalLength: 12,
    objectDistance: 8,
  });
  const res = calculateOptics(state);
  assert.equal(res.imageKind, 'virtual');
  assert.equal(res.orientation, 'upright');
  assert.equal(res.sizeComparison, 'magnified');
  assert.ok(res.imageX !== null && Math.abs(res.imageX - -24) < 1e-6);
  assert.ok(res.magnification !== null && Math.abs(res.magnification - 3) < 1e-6);
  assert.ok(res.rays.some((r) => r.kind === 'virtual'));
});

test('covering upper half of convex lens keeps image complete but halves brightness', () => {
  const openRes = calculateOptics(
    makeState({ mode: 'convex', focalLength: 12, objectDistance: 30, screenDistance: 20, halfLensCovered: false }),
  );
  const coveredRes = calculateOptics(
    makeState({ mode: 'convex', focalLength: 12, objectDistance: 30, screenDistance: 20, halfLensCovered: true }),
  );
  assert.equal(coveredRes.imageKind, 'real');
  assert.equal(coveredRes.imageDistance, openRes.imageDistance);
  assert.equal(coveredRes.magnification, openRes.magnification);
  assert.equal(coveredRes.screenBrightness, openRes.screenBrightness * 0.5);
  assert.ok(coveredRes.rays.length < openRes.rays.length);
});

test('concave lens always produces upright diminished virtual image within focal length', () => {
  for (const u of [8, 20, 40]) {
    const state = makeState({ mode: 'concave', focalLength: 12, objectDistance: u });
    const res = calculateOptics(state);
    assert.equal(res.imageKind, 'virtual');
    assert.equal(res.orientation, 'upright');
    assert.equal(res.sizeComparison, 'diminished');
    assert.ok(res.imageDistance !== null && res.imageDistance < 12);
    assert.ok(res.magnification !== null && res.magnification > 0 && res.magnification < 1);
  }
});

test('plane mirror produces symmetric upright equal virtual image', () => {
  const state = makeState({ mode: 'mirror', objectDistance: 22 });
  const res = calculateOptics(state);
  assert.equal(res.imageKind, 'virtual');
  assert.equal(res.orientation, 'upright');
  assert.equal(res.sizeComparison, 'equal');
  assert.equal(res.imageX, 22);
  assert.equal(res.imageDistance, 22);
  assert.equal(res.magnification, 1);
});

test('pinhole imaging scales linearly with v/u and blurs as aperture grows', () => {
  const smallHole = calculateOptics(
    makeState({ mode: 'pinhole', objectDistance: 20, screenDistance: 30, pinholeDiameter: 2 }),
  );
  const largeHole = calculateOptics(
    makeState({ mode: 'pinhole', objectDistance: 20, screenDistance: 30, pinholeDiameter: 10 }),
  );
  assert.equal(smallHole.imageKind, 'real');
  assert.equal(smallHole.orientation, 'inverted');
  assert.ok(smallHole.magnification !== null && Math.abs(smallHole.magnification - -1.5) < 1e-6);
  assert.ok(largeHole.screenBlur > smallHole.screenBlur);
  assert.ok(largeHole.screenBrightness > smallHole.screenBrightness);
});

test('auto-focus helper returns exact screen position for real convex images', () => {
  assert.equal(
    getAutoFocusScreenDistance(makeState({ mode: 'convex', focalLength: 12, objectDistance: 30 })),
    20,
  );
  assert.equal(
    getAutoFocusScreenDistance(makeState({ mode: 'convex', focalLength: 12, objectDistance: 8 })),
    null,
  );
});

test('all 6 Grade 8 challenge missions fail on initial patch and pass when solved', () => {
  assert.equal(CHALLENGE_MISSIONS.length, 6);

  // Check initial states fail
  for (const mission of CHALLENGE_MISSIONS) {
    const initial = makeState(mission.initialPatch);
    const res = calculateOptics(initial);
    assert.equal(
      evaluateChallenge(mission.id, initial, res),
      false,
      `Mission ${mission.id} should not already be completed in its initial state`,
    );
  }

  // Solved cases
  const solvedCases: Record<string, Partial<OpticsState>> = {
    'camera-principle': { mode: 'convex', focalLength: 12, objectDistance: 36, screenDistance: 18 },
    'projector-principle': { mode: 'convex', focalLength: 10, objectDistance: 15, screenDistance: 30 },
    'magnifier-principle': { mode: 'convex', focalLength: 14, objectDistance: 9 },
    'measure-focal-length': { mode: 'convex', focalLength: 12, objectDistance: 24, screenDistance: 24 },
    'mirror-symmetry': { mode: 'mirror', objectDistance: 20 },
    'pinhole-zoom': { mode: 'pinhole', objectDistance: 16, screenDistance: 28, pinholeDiameter: 3.0 },
  };

  for (const [id, patch] of Object.entries(solvedCases)) {
    const solved = makeState(patch);
    const res = calculateOptics(solved);
    assert.equal(
      evaluateChallenge(id, solved, res),
      true,
      `Mission ${id} should pass with solved parameters`,
    );
  }
});

test('getRayLegend explains ray colors for single-point and dual-point modes', () => {
  const convexSingle = makeState({ mode: 'convex', objectDistance: 30, focalLength: 12, dualPointRays: false });
  const legendSingle = getRayLegend(convexSingle, calculateOptics(convexSingle));
  assert.equal(legendSingle.length, 3);
  assert.equal(legendSingle[0].muted, false);

  const convexDual = makeState({ mode: 'convex', objectDistance: 30, focalLength: 12, dualPointRays: true });
  const legendDual = getRayLegend(convexDual, calculateOptics(convexDual));
  assert.equal(legendDual.length, 4);
  assert.equal(legendDual[3].id, 'rose');

  const convexCovered = makeState({ mode: 'convex', objectDistance: 30, focalLength: 12, halfLensCovered: true });
  const legendCovered = getRayLegend(convexCovered, calculateOptics(convexCovered));
  assert.equal(legendCovered[0].muted, true);

  const convexVirtual = makeState({ mode: 'convex', objectDistance: 8, focalLength: 12, dualPointRays: true });
  const legendVirtual = getRayLegend(convexVirtual, calculateOptics(convexVirtual));
  assert.equal(legendVirtual.length, 5);
  assert.equal(legendVirtual[4].dashed, true);

  const mirror = makeState({ mode: 'mirror', objectDistance: 18, dualPointRays: true });
  assert.equal(getRayLegend(mirror, calculateOptics(mirror)).length, 5);

  const pinhole = makeState({ mode: 'pinhole', objectDistance: 20, screenDistance: 20 });
  assert.equal(getRayLegend(pinhole, calculateOptics(pinhole)).length, 3);
});

test('dualPointRays traces object base B (y=0) accurately to image base B\' (v, 0) in convex, concave, and mirror modes', () => {
  // Convex real image: u=30, f=12 -> v=20; pink rays emerge from (-30, 0) and pass through (20, 0)
  const convexReal = calculateOptics(
    makeState({ mode: 'convex', objectDistance: 30, focalLength: 12, screenDistance: 20, dualPointRays: true }),
  );
  const bottomRaysConvex = convexReal.rays.filter((r) => r.colorIndex === 3);
  assert.equal(bottomRaysConvex.length, 4); // upper & lower incident + emergent
  // Check emergent upper ray passes through (20, 0)
  const outUpper = bottomRaysConvex[1];
  const t = (20 - outUpper.from.x) / (outUpper.to.x - outUpper.from.x);
  const yAtImage = outUpper.from.y + t * (outUpper.to.y - outUpper.from.y);
  assert.ok(Math.abs(yAtImage) < 1e-6, `Expected bottom ray to cross axis at v=20, got y=${yAtImage}`);

  // Half-lens cover blocks upper bottom ray, keeps lower bottom ray
  const convexCovered = calculateOptics(
    makeState({ mode: 'convex', objectDistance: 30, focalLength: 12, halfLensCovered: true, dualPointRays: true }),
  );
  assert.equal(convexCovered.rays.filter((r) => r.colorIndex === 3).length, 2);

  // Concave lens: virtual extensions of bottom rays terminate exactly at (v, 0)
  const concave = calculateOptics(makeState({ mode: 'concave', objectDistance: 20, focalLength: 10, dualPointRays: true }));
  const concaveVirtualBottom = concave.rays.filter((r) => r.colorIndex === 3 && r.kind === 'virtual');
  assert.equal(concaveVirtualBottom.length, 2);
  for (const seg of concaveVirtualBottom) {
    assert.ok(concave.imageX !== null && Math.abs(seg.to.x - concave.imageX) < 1e-6);
    assert.equal(seg.to.y, 0);
  }

  // Plane mirror: virtual extensions of bottom rays meet at (+u, 0)
  const mirror = calculateOptics(makeState({ mode: 'mirror', objectDistance: 18, dualPointRays: true }));
  const mirrorVirtualBottom = mirror.rays.filter((r) => r.colorIndex === 3 && r.kind === 'virtual');
  assert.equal(mirrorVirtualBottom.length, 2);
  for (const seg of mirrorVirtualBottom) {
    assert.equal(seg.to.x, 18);
    assert.equal(seg.to.y, 0);
  }
});

test('knowledge glossary covers u/v/f/O, real vs virtual demos, and all 4 optical devices', () => {
  assert.deepEqual(
    CORE_CONCEPTS.map((c) => c.symbol),
    ['u', 'v', 'f', 'O'],
  );

  // Real and virtual comparison demos actually produce real & virtual images
  const realDemo = IMAGE_TYPE_COMPARISON.find((item) => item.id === 'real');
  const virtualDemo = IMAGE_TYPE_COMPARISON.find((item) => item.id === 'virtual');
  assert.ok(realDemo && virtualDemo);
  assert.equal(calculateOptics(makeState(realDemo.demoPatch)).imageKind, 'real');
  assert.equal(calculateOptics(makeState(virtualDemo.demoPatch)).imageKind, 'virtual');

  // All 4 experiment modes have explanations and valid presets
  assert.deepEqual(
    OPTICAL_DEVICE_GUIDES.map((d) => d.mode),
    ['convex', 'concave', 'mirror', 'pinhole'],
  );
  for (const device of OPTICAL_DEVICE_GUIDES) {
    const res = calculateOptics(makeState(device.demoPatch));
    assert.equal(res.mode, device.mode);
    assert.ok(res.rays.length >= 6);
  }
});

