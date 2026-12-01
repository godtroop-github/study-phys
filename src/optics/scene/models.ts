import * as THREE from 'three';
import {
  createContactShadowTexture,
  createLabTableTextures,
  createMarkerLabelTexture,
  createMirrorGridTexture,
  createRulerTexture,
} from './textures';

export const CM_TO_WORLD = 0.2;
export const RAIL_TOP_Y = 0.88;
export const OPTICAL_AXIS_Y = 3.2;

export interface SharedMaterials {
  aluminum: THREE.MeshStandardMaterial;
  darkAnodized: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  glassConvex: THREE.MeshStandardMaterial;
  glassConcave: THREE.MeshStandardMaterial;
  mirrorGlass: THREE.MeshStandardMaterial;
  shutterCard: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
}

export function createSharedMaterials(isSoftwareGl: boolean): SharedMaterials {
  const shadowTex = createContactShadowTexture();

  const brass: THREE.MeshStandardMaterial = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: 0xe3ac48,
        metalness: 0.88,
        roughness: 0.24,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xe3ac48,
        metalness: 0.92,
        roughness: 0.22,
        clearcoat: 0.25,
      });

  const glassConvex: THREE.MeshStandardMaterial = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: 0xbbeeff,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.14,
        metalness: 0.1,
        roughness: 0.08,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xdff6ff,
        metalness: 0.0,
        roughness: 0.06,
        transmission: 0.92,
        transparent: true,
        opacity: 1.0,
        ior: 1.52,
        thickness: 0.9,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        attenuationColor: new THREE.Color(0xbae6fd),
        attenuationDistance: 4.0,
        depthWrite: false,
      });

  const glassConcave: THREE.MeshStandardMaterial = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: 0xc2e2ff,
        emissive: 0x60a5fa,
        emissiveIntensity: 0.14,
        metalness: 0.1,
        roughness: 0.08,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        metalness: 0.0,
        roughness: 0.06,
        transmission: 0.92,
        transparent: true,
        opacity: 1.0,
        ior: 1.52,
        thickness: 0.85,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        attenuationColor: new THREE.Color(0x93c5fd),
        attenuationDistance: 3.6,
        depthWrite: false,
      });

  const mirrorGlass: THREE.MeshStandardMaterial = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: 0xcbe7f6,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.1,
        metalness: 0.42,
        roughness: 0.08,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xcbe7f6,
        metalness: 0.32,
        roughness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

  return {
    aluminum: new THREE.MeshStandardMaterial({
      color: 0xdbe4ef,
      metalness: 0.82,
      roughness: 0.28,
    }),
    darkAnodized: new THREE.MeshStandardMaterial({
      color: 0x263449,
      metalness: 0.58,
      roughness: 0.44,
    }),
    brass,
    chrome: new THREE.MeshStandardMaterial({
      color: 0xe8eff7,
      metalness: 0.92,
      roughness: 0.15,
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x131b2b,
      metalness: 0.05,
      roughness: 0.9,
    }),
    glassConvex,
    glassConcave,
    mirrorGlass,
    shutterCard: new THREE.MeshStandardMaterial({
      color: 0x181c24,
      metalness: 0.08,
      roughness: 0.88,
    }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  };
}

/**
 * Creates the lab tabletop surface + composite optical bench (twin beveled rails,
 * 3 heavy cast-iron feet, end-caps, and high-res procedural metric ruler).
 */
export function createOpticalBench(
  mats: SharedMaterials,
  maxAnisotropy: number,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'OpticalBench';

  // 1. Lab Tabletop (top face at y = 0)
  const { map: tableMap, bumpMap: tableBump } = createLabTableTextures(maxAnisotropy);
  const tableMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tableMap,
    bumpMap: tableBump,
    bumpScale: 0.02,
    roughness: 0.78,
    metalness: 0.08,
  });
  const tableGeo = new THREE.BoxGeometry(36, 0.8, 18);
  const table = new THREE.Mesh(tableGeo, tableMat);
  table.position.set(0, -0.4, 0);
  table.receiveShadow = true;
  group.add(table);

  // Subtle brass table edge trim
  const trimGeo = new THREE.BoxGeometry(36.08, 0.12, 18.08);
  const trim = new THREE.Mesh(trimGeo, mats.darkAnodized);
  trim.position.set(0, -0.1, 0);
  group.add(trim);

  // 2. Three heavy support feet resting flush at y = 0 with radial contact shadows
  const footPositions = [-9.6, 0, 9.6];
  const footBaseGeo = new THREE.BoxGeometry(1.1, 0.16, 2.7);
  const footColumnGeo = new THREE.BoxGeometry(0.65, 0.46, 1.55);
  const padGeo = new THREE.CylinderGeometry(0.22, 0.24, 0.06, 16);
  const shadowGeo = new THREE.CircleGeometry(1.75, 24);

  for (const fx of footPositions) {
    const footGroup = new THREE.Group();
    footGroup.position.set(fx, 0, 0);

    // Contact shadow slightly above table
    const shadow = new THREE.Mesh(shadowGeo, mats.contactShadow);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    footGroup.add(shadow);

    // Rubber leveling pads
    for (const pz of [-1.1, 1.1]) {
      const pad = new THREE.Mesh(padGeo, mats.rubber);
      pad.position.set(0, 0.03, pz);
      footGroup.add(pad);
    }

    const base = new THREE.Mesh(footBaseGeo, mats.darkAnodized);
    base.position.y = 0.14;
    base.castShadow = true;
    base.receiveShadow = true;
    footGroup.add(base);

    const col = new THREE.Mesh(footColumnGeo, mats.darkAnodized);
    col.position.y = 0.45;
    col.castShadow = true;
    col.receiveShadow = true;
    footGroup.add(col);

    group.add(footGroup);
  }

  // 3. Twin extruded aluminum rails (length = 20.6 world units for 100cm + end caps)
  const railLength = 20.8;
  const railProfile = new THREE.Shape();
  railProfile.moveTo(-0.2, -0.14);
  railProfile.lineTo(0.2, -0.14);
  railProfile.lineTo(0.2, 0.14);
  railProfile.lineTo(-0.2, 0.14);
  railProfile.closePath();

  const railGeo = new THREE.ExtrudeGeometry(railProfile, {
    depth: railLength,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  railGeo.rotateY(Math.PI / 2);
  railGeo.translate(-railLength / 2, 0, 0);

  for (const rz of [-0.55, 0.55]) {
    const rail = new THREE.Mesh(railGeo, mats.aluminum);
    rail.position.set(0, 0.74, rz);
    rail.castShadow = true;
    rail.receiveShadow = true;
    group.add(rail);
  }

  // Central anodized bridge deck between rails
  const deckGeo = new THREE.BoxGeometry(railLength, 0.18, 0.78);
  const deck = new THREE.Mesh(deckGeo, mats.darkAnodized);
  deck.position.set(0, 0.68, 0);
  deck.receiveShadow = true;
  group.add(deck);

  // End caps with brass bolts
  const capGeo = new THREE.BoxGeometry(0.24, 0.38, 1.66);
  const boltGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.1, 12);
  boltGeo.rotateZ(Math.PI / 2);
  for (const side of [-1, 1]) {
    const cap = new THREE.Mesh(capGeo, mats.darkAnodized);
    cap.position.set(side * (railLength / 2 + 0.12), 0.74, 0);
    cap.castShadow = true;
    group.add(cap);

    for (const bz of [-0.55, 0.55]) {
      const bolt = new THREE.Mesh(boltGeo, mats.brass);
      bolt.position.set(side * (railLength / 2 + 0.24), 0.74, bz);
      group.add(bolt);
    }
  }

  // 4. Precision Metric Ruler Strip mounted on angled front bevel
  const rulerTex = createRulerTexture(maxAnisotropy);
  const rulerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: rulerTex,
    roughness: 0.38,
    metalness: 0.35,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const rulerBackGeo = new THREE.BoxGeometry(20.6, 0.08, 0.58);
  const rulerBack = new THREE.Mesh(rulerBackGeo, mats.darkAnodized);
  rulerBack.position.set(0, 0.56, 0.96);
  rulerBack.rotation.x = 0.52;
  group.add(rulerBack);

  const rulerPlane = new THREE.Mesh(new THREE.PlaneGeometry(20.4, 0.52), rulerMat);
  rulerPlane.position.set(0, 0.6, 0.99);
  rulerPlane.rotation.x = -Math.PI / 2 + 0.52;
  group.add(rulerPlane);

  return group;
}

/**
 * Shared 5-part sliding rail carriage (bottom-center aligned to rail top).
 */
export function createCarriage(mats: SharedMaterials, accentColor = 0xd9a03b): THREE.Group {
  const carriage = new THREE.Group();

  // 1. Machined saddle base straddling the twin rails
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.3, 1.62), mats.darkAnodized);
  saddle.position.y = RAIL_TOP_Y + 0.08;
  saddle.castShadow = true;
  saddle.receiveShadow = true;
  carriage.add(saddle);

  // 2. Top beveled aluminum clamping plate
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 1.24), mats.aluminum);
  plate.position.y = RAIL_TOP_Y + 0.28;
  plate.castShadow = true;
  carriage.add(plate);

  // 3. Knurled brass locking thumbscrew on front
  const knobPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.08, 0.0),
    new THREE.Vector2(0.08, 0.22),
    new THREE.Vector2(0.18, 0.24),
    new THREE.Vector2(0.18, 0.38),
    new THREE.Vector2(0.0, 0.38),
  ];
  const knobGeo = new THREE.LatheGeometry(knobPts, 18);
  knobGeo.rotateX(Math.PI / 2);
  const knob = new THREE.Mesh(knobGeo, mats.brass);
  knob.position.set(0.32, RAIL_TOP_Y + 0.08, 0.78);
  carriage.add(knob);

  // 4. Vertical chrome support post
  const postHeight = 1.05;
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, postHeight, 16),
    mats.chrome,
  );
  post.position.y = RAIL_TOP_Y + 0.32 + postHeight / 2;
  post.castShadow = true;
  carriage.add(post);

  // 5. Brass height collar + red/amber ruler index needle
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.22, 18), mats.brass);
  collar.position.y = RAIL_TOP_Y + 0.45;
  carriage.add(collar);

  const needleMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.4,
  });
  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.36, 12), needleMat);
  needle.rotation.x = Math.PI * 0.72;
  needle.position.set(0, RAIL_TOP_Y - 0.04, 0.92);
  carriage.add(needle);

  return carriage;
}

export interface CandleAssembly {
  group: THREE.Group;
  flameOuter: THREE.Mesh;
  flameInner: THREE.Mesh;
  flameLight: THREE.PointLight | null;
}

/**
 * Creates a composite 8-part laboratory candle assembly.
 * Flame base starts at y = OPTICAL_AXIS_Y, flame tip reaches y = OPTICAL_AXIS_Y + objectHeight * CM_TO_WORLD.
 */
export function createCandleObject(
  mats: SharedMaterials,
  objectHeightCm: number,
  options: { isGhost?: boolean; withLight?: boolean } = {},
): CandleAssembly {
  const { isGhost = false, withLight = false } = options;
  const group = new THREE.Group();

  if (!isGhost) {
    group.add(createCarriage(mats, 0xf59e0b));
  }

  const flameHeight = objectHeightCm * CM_TO_WORLD; // 6 cm => 1.2 world units
  const saucerY = RAIL_TOP_Y + 1.32;
  const waxHeight = OPTICAL_AXIS_Y - saucerY - 0.04;

  // Brass candle saucer dish (LatheGeometry)
  const saucerPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.56, 0.1),
    new THREE.Vector2(0.52, 0.14),
    new THREE.Vector2(0.4, 0.06),
    new THREE.Vector2(0.0, 0.06),
  ];
  const saucerMat = isGhost
    ? new THREE.MeshStandardMaterial({
        color: 0xfcd34d,
        transparent: true,
        opacity: 0.25,
        roughness: 0.4,
        depthWrite: false,
      })
    : mats.brass;
  const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 24), saucerMat);
  saucer.position.y = saucerY;
  group.add(saucer);

  // Tapered wax body with subtle rim
  const waxPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.22, 0.0),
    new THREE.Vector2(0.21, waxHeight * 0.82),
    new THREE.Vector2(0.23, waxHeight * 0.94),
    new THREE.Vector2(0.19, waxHeight),
    new THREE.Vector2(0.0, waxHeight - 0.03),
  ];
  const waxMat = isGhost
    ? new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.32,
        transparent: true,
        opacity: 0.48,
        roughness: 0.55,
        depthWrite: false,
      })
    : new THREE.MeshStandardMaterial({
        color: 0xf5efe0,
        roughness: 0.78,
        metalness: 0.02,
      });
  if (!isGhost) {
    const wax = new THREE.Mesh(new THREE.LatheGeometry(waxPts, 24), waxMat);
    wax.position.y = saucerY + 0.05;
    wax.castShadow = true;
    group.add(wax);
  } else {
    // Compact translucent upper wax collar directly beneath virtual flame so scaled virtual images never sink through the optical bench
    const stubH = 0.62;
    const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, stubH, 20), waxMat);
    stub.position.y = OPTICAL_AXIS_Y - stubH / 2 - 0.03;
    group.add(stub);
  }

  // Charred wick
  const wick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.022, 0.16, 8),
    isGhost
      ? new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.3 })
      : mats.rubber,
  );
  wick.position.y = OPTICAL_AXIS_Y - 0.02;
  group.add(wick);

  // Layered teardrop flame (LatheGeometry: y=0 at wick, y=flameHeight at pointed tip)
  const makeTeardrop = (radius: number, height: number) => {
    const pts: THREE.Vector2[] = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const r = radius * Math.sin(Math.pow(t, 0.62) * Math.PI) * (1 - t * 0.25);
      pts.push(new THREE.Vector2(Math.max(0.001, r), t * height));
    }
    return new THREE.LatheGeometry(pts, 20);
  };

  const outerMat = new THREE.MeshBasicMaterial({
    color: isGhost ? 0xfbbf24 : 0xf97316,
    transparent: true,
    opacity: isGhost ? 0.58 : 0.9,
    depthWrite: false,
  });
  const flameOuter = new THREE.Mesh(makeTeardrop(0.24, flameHeight), outerMat);
  flameOuter.position.y = OPTICAL_AXIS_Y;
  group.add(flameOuter);

  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: isGhost ? 0.72 : 0.96,
    depthWrite: false,
  });
  const flameInner = new THREE.Mesh(makeTeardrop(0.13, flameHeight * 0.68), innerMat);
  flameInner.position.y = OPTICAL_AXIS_Y + 0.06;
  group.add(flameInner);

  // Subtle blue flame base
  if (!isGhost) {
    const blueCore = new THREE.Mesh(
      makeTeardrop(0.1, flameHeight * 0.24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, depthWrite: false }),
    );
    blueCore.position.y = OPTICAL_AXIS_Y - 0.01;
    group.add(blueCore);
  }

  let flameLight: THREE.PointLight | null = null;
  if (withLight) {
    flameLight = new THREE.PointLight(0xffaa44, 2.2, 11, 1.8);
    flameLight.position.set(0, OPTICAL_AXIS_Y + flameHeight * 0.55, 0);
    group.add(flameLight);
  }

  return { group, flameOuter, flameInner, flameLight };
}

/**
 * Creates an illuminated LED "F" letter source (standard Chinese Grade 8 physics lab LED F-board)
 * spanning from y = OPTICAL_AXIS_Y to y = OPTICAL_AXIS_Y + objectHeight * CM_TO_WORLD.
 */
export function createLetterFObject(
  mats: SharedMaterials,
  objectHeightCm: number,
  isGhost = false,
): THREE.Group {
  const group = new THREE.Group();
  if (!isGhost) {
    group.add(createCarriage(mats, 0xf59e0b));
  }

  const h = objectHeightCm * CM_TO_WORLD; // 1.2 world units
  const w = h * 0.62;
  const bar = h * 0.16;

  // Back housing plate (oriented perpendicular to optical axis X)
  if (!isGhost) {
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, h + 0.46, w + 0.46),
      mats.darkAnodized,
    );
    housing.position.set(-0.08, OPTICAL_AXIS_Y + h * 0.5, 0);
    housing.castShadow = true;
    group.add(housing);

    // Connecting stem to carriage
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, OPTICAL_AXIS_Y - (RAIL_TOP_Y + 1.2), 14),
      mats.chrome,
    );
    stem.position.set(-0.08, RAIL_TOP_Y + 1.2 + (OPTICAL_AXIS_Y - (RAIL_TOP_Y + 1.2)) / 2, 0);
    group.add(stem);
  }

  const ledMat = new THREE.MeshBasicMaterial({
    color: isGhost ? 0xfcd34d : 0xfbbf24,
    transparent: isGhost,
    opacity: isGhost ? 0.55 : 1,
    depthWrite: !isGhost,
  });

  // Glowing F bars in YZ plane facing +X (top bar extends toward +Z)
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, h, bar), ledMat);
  spine.position.set(0, OPTICAL_AXIS_Y + h * 0.5, -w * 0.35);
  group.add(spine);

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, bar, w), ledMat);
  topBar.position.set(0, OPTICAL_AXIS_Y + h - bar * 0.5, w * 0.15 - bar * 0.5);
  group.add(topBar);

  const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, bar, w * 0.72), ledMat);
  midBar.position.set(0, OPTICAL_AXIS_Y + h * 0.52, w * 0.01 - bar * 0.5);
  group.add(midBar);

  return group;
}

export interface ConvexLensAssembly {
  group: THREE.Group;
  shutterGroup: THREE.Group;
}

/**
 * Creates a composite 7-part bi-convex lens in a precision aluminum & brass mount,
 * plus an animated matte-black half-lens shutter baffle ("遮挡上半镜").
 */
export function createConvexLens(mats: SharedMaterials): ConvexLensAssembly {
  const group = new THREE.Group();
  group.add(createCarriage(mats, 0x38bdf8));

  const lensRadius = 1.72;
  const ringInner = lensRadius - 0.04;
  const ringOuter = lensRadius + 0.16;

  // Support neck from carriage to lens bottom
  const neckHeight = OPTICAL_AXIS_Y - ringOuter - (RAIL_TOP_Y + 1.1) + 0.12;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, neckHeight, 16), mats.chrome);
  neck.position.y = RAIL_TOP_Y + 1.1 + neckHeight / 2;
  group.add(neck);

  // Bi-convex mathematical LatheGeometry (revolved around Y, then rotated Z by 90 deg so optical axis = X)
  const convexPts: THREE.Vector2[] = [];
  const halfThick = 0.28;
  const segs = 20;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; // 0 (center) -> 1 (rim)
    const r = t * lensRadius;
    const bulge = halfThick * (1 - t * t);
    convexPts.push(new THREE.Vector2(r, bulge));
  }
  for (let i = segs; i >= 0; i--) {
    const t = i / segs;
    const r = t * lensRadius;
    const bulge = -halfThick * (1 - t * t);
    convexPts.push(new THREE.Vector2(r, bulge));
  }
  const glassGeo = new THREE.LatheGeometry(convexPts, 36);
  glassGeo.rotateZ(Math.PI / 2);
  const glassMesh = new THREE.Mesh(glassGeo, mats.glassConvex);
  glassMesh.position.y = OPTICAL_AXIS_Y;
  glassMesh.renderOrder = 2;
  group.add(glassMesh);

  // Outer anodized bezel ring
  const bezelGeo = new THREE.TorusGeometry((ringInner + ringOuter) / 2, 0.11, 16, 48);
  bezelGeo.rotateY(Math.PI / 2);
  const bezel = new THREE.Mesh(bezelGeo, mats.darkAnodized);
  bezel.position.y = OPTICAL_AXIS_Y;
  bezel.castShadow = true;
  group.add(bezel);

  // Brass decorative retaining rings on both sides
  for (const side of [-1, 1]) {
    const trimRing = new THREE.Mesh(
      new THREE.TorusGeometry(lensRadius + 0.02, 0.035, 10, 44),
      mats.brass,
    );
    trimRing.rotation.y = Math.PI / 2;
    trimRing.position.set(side * 0.08, OPTICAL_AXIS_Y, 0);
    group.add(trimRing);
  }

  // Top knurled clamp nut
  const topNut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 16), mats.brass);
  topNut.position.set(0, OPTICAL_AXIS_Y + ringOuter + 0.08, 0);
  group.add(topNut);

  // Half-lens occlusion shutter card (slides smoothly in front of upper half of convex lens)
  const shutterGroup = new THREE.Group();
  shutterGroup.position.set(-0.34, OPTICAL_AXIS_Y + 2.4, 0);

  const cardShape = new THREE.Shape();
  cardShape.moveTo(-lensRadius - 0.14, 0);
  cardShape.lineTo(lensRadius + 0.14, 0);
  cardShape.absarc(0, 0, lensRadius + 0.14, 0, Math.PI, false);
  cardShape.closePath();

  const cardGeo = new THREE.ExtrudeGeometry(cardShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  cardGeo.rotateY(Math.PI / 2);
  cardGeo.translate(-0.025, 0, 0);
  const cardMesh = new THREE.Mesh(cardGeo, mats.shutterCard);
  shutterGroup.add(cardMesh);

  // Brass handle clip on top of shutter card
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.56), mats.brass);
  clip.position.set(0, lensRadius + 0.2, 0);
  shutterGroup.add(clip);

  group.add(shutterGroup);

  return { group, shutterGroup };
}

/**
 * Creates a composite 6-part bi-concave lens (thin center, thick rim).
 */
export function createConcaveLens(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  group.add(createCarriage(mats, 0x38bdf8));

  const lensRadius = 1.72;
  const ringOuter = lensRadius + 0.18;

  const neckHeight = OPTICAL_AXIS_Y - ringOuter - (RAIL_TOP_Y + 1.1) + 0.12;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, neckHeight, 16), mats.chrome);
  neck.position.y = RAIL_TOP_Y + 1.1 + neckHeight / 2;
  group.add(neck);

  // Bi-concave profile: center half-thickness 0.06, edge half-thickness 0.34
  const concavePts: THREE.Vector2[] = [];
  const segs = 20;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const r = t * lensRadius;
    const y = 0.06 + 0.28 * t * t;
    concavePts.push(new THREE.Vector2(r, y));
  }
  for (let i = segs; i >= 0; i--) {
    const t = i / segs;
    const r = t * lensRadius;
    const y = -(0.06 + 0.28 * t * t);
    concavePts.push(new THREE.Vector2(r, y));
  }
  const glassGeo = new THREE.LatheGeometry(concavePts, 36);
  glassGeo.rotateZ(Math.PI / 2);
  const glassMesh = new THREE.Mesh(glassGeo, mats.glassConcave);
  glassMesh.position.y = OPTICAL_AXIS_Y;
  glassMesh.renderOrder = 2;
  group.add(glassMesh);

  // Wider anodized cylindrical rim housing to showcase concave edge thickness
  const rimGeo = new THREE.CylinderGeometry(ringOuter, ringOuter, 0.68, 44, 1, true);
  rimGeo.rotateZ(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, mats.darkAnodized);
  rim.position.y = OPTICAL_AXIS_Y;
  group.add(rim);

  for (const side of [-1, 1]) {
    const edgeRing = new THREE.Mesh(
      new THREE.TorusGeometry(ringOuter - 0.08, 0.085, 12, 44),
      mats.aluminum,
    );
    edgeRing.rotation.y = Math.PI / 2;
    edgeRing.position.set(side * 0.32, OPTICAL_AXIS_Y, 0);
    group.add(edgeRing);
  }

  return group;
}

/**
 * Creates the composite plane mirror experiment assembly:
 * semi-transparent glass plate + twin weighted aluminum clamp brackets + graduated grid mat.
 */
export function createPlaneMirror(
  mats: SharedMaterials,
  maxAnisotropy: number,
): THREE.Group {
  const group = new THREE.Group();

  // Graduated grid mat resting cleanly right under carriage level so nothing clips through the mat
  const gridTex = createMirrorGridTexture(maxAnisotropy);
  const matBoard = new THREE.Mesh(
    new THREE.BoxGeometry(19.6, 0.08, 7.6),
    mats.darkAnodized,
  );
  matBoard.position.set(0, RAIL_TOP_Y - 0.04, 0);
  matBoard.receiveShadow = true;
  group.add(matBoard);

  const gridPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(19.2, 7.2),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: gridTex,
      roughness: 0.72,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  gridPlane.rotation.x = -Math.PI / 2;
  gridPlane.position.set(0, RAIL_TOP_Y + 0.01, 0);
  gridPlane.receiveShadow = true;
  group.add(gridPlane);

  // Semi-transparent optical glass plate (perpendicular to X at x = 0)
  const plateH = 4.2;
  const plateW = 5.4;
  const glassPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, plateH, plateW),
    mats.mirrorGlass,
  );
  glassPlate.position.set(0, RAIL_TOP_Y + 0.01 + plateH / 2, 0);
  glassPlate.renderOrder = 3;
  group.add(glassPlate);

  // Metallic side edge trims on glass plate
  const sideFrameGeo = new THREE.BoxGeometry(0.18, plateH + 0.08, 0.14);
  for (const sz of [-plateW / 2, plateW / 2]) {
    const sideFrame = new THREE.Mesh(sideFrameGeo, mats.aluminum);
    sideFrame.position.set(0, RAIL_TOP_Y + 0.01 + plateH / 2, sz);
    group.add(sideFrame);

    // Weighted clamp feet on both ends
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.42), mats.darkAnodized);
    foot.position.set(0, RAIL_TOP_Y + 0.13, sz);
    foot.castShadow = true;
    group.add(foot);

    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 12), mats.brass);
    screw.rotation.z = Math.PI / 2;
    screw.position.set(0.32, RAIL_TOP_Y + 0.15, sz);
    group.add(screw);
  }

  // Top brushed aluminum bar
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, plateW + 0.14), mats.aluminum);
  topFrame.position.set(0, RAIL_TOP_Y + 0.01 + plateH + 0.04, 0);
  group.add(topFrame);

  return group;
}

export interface PinholeAssembly {
  group: THREE.Group;
  irisRing: THREE.Mesh;
  holeMask: THREE.Mesh;
}

/**
 * Creates a composite 6-part pinhole baffle plate with an adjustable brass iris aperture.
 */
export function createPinholePlate(mats: SharedMaterials): PinholeAssembly {
  const group = new THREE.Group();
  group.add(createCarriage(mats, 0x10b981));

  const plateSize = 3.6;
  const neckHeight = OPTICAL_AXIS_Y - plateSize / 2 - (RAIL_TOP_Y + 1.1) + 0.12;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, neckHeight, 16), mats.chrome);
  neck.position.y = RAIL_TOP_Y + 1.1 + neckHeight / 2;
  group.add(neck);

  // Outer brushed aluminum frame
  const frameBars = [
    [0.14, 0.16, plateSize + 0.2, 0, plateSize / 2 + 0.05, 0],
    [0.14, 0.16, plateSize + 0.2, 0, -plateSize / 2 - 0.05, 0],
    [0.14, plateSize, 0.16, 0, 0, plateSize / 2 + 0.05],
    [0.14, plateSize, 0.16, 0, 0, -plateSize / 2 - 0.05],
  ] as const;

  for (const [w, h, d, x, y, z] of frameBars) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.aluminum);
    bar.position.set(x, OPTICAL_AXIS_Y + y, z);
    bar.castShadow = true;
    group.add(bar);
  }

  // Matte light-blocking plate with real circular aperture hole using ExtrudeGeometry
  const baffleShape = new THREE.Shape();
  const half = plateSize / 2;
  baffleShape.moveTo(-half, -half);
  baffleShape.lineTo(half, -half);
  baffleShape.lineTo(half, half);
  baffleShape.lineTo(-half, half);
  baffleShape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.26, 0, Math.PI * 2, true);
  baffleShape.holes.push(hole);

  const baffleGeo = new THREE.ExtrudeGeometry(baffleShape, {
    depth: 0.08,
    bevelEnabled: false,
  });
  baffleGeo.rotateY(Math.PI / 2);
  baffleGeo.translate(-0.04, 0, 0);
  const baffle = new THREE.Mesh(baffleGeo, mats.shutterCard);
  baffle.position.y = OPTICAL_AXIS_Y;
  baffle.castShadow = true;
  group.add(baffle);

  // Brass iris collar around pinhole
  const irisRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.055, 14, 32),
    mats.brass,
  );
  irisRing.rotation.y = Math.PI / 2;
  irisRing.position.y = OPTICAL_AXIS_Y;
  group.add(irisRing);

  // Adjustable inner aperture mask (annulus whose inner opening visually reflects pinholeDiameter)
  const holeMask = new THREE.Mesh(
    new THREE.RingGeometry(0.06, 0.265, 32),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.85,
      side: THREE.DoubleSide,
    }),
  );
  holeMask.rotation.y = Math.PI / 2;
  holeMask.position.set(-0.045, OPTICAL_AXIS_Y, 0);
  group.add(holeMask);

  return { group, irisRing, holeMask };
}

/**
 * Creates a composite 6-part frosted projection screen on a sliding carriage.
 */
export function createProjectionScreen(
  mats: SharedMaterials,
  screenTexture: THREE.CanvasTexture,
): THREE.Group {
  const group = new THREE.Group();
  group.add(createCarriage(mats, 0x10b981));

  const size = 3.6; // 18 cm x 18 cm physical screen
  const neckHeight = OPTICAL_AXIS_Y - size / 2 - (RAIL_TOP_Y + 1.1) + 0.12;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, neckHeight, 16), mats.chrome);
  neck.position.y = RAIL_TOP_Y + 1.1 + neckHeight / 2;
  group.add(neck);

  // Anodized perimeter frame
  const frameBars = [
    [0.16, 0.16, size + 0.24, 0, size / 2 + 0.06, 0],
    [0.16, 0.16, size + 0.24, 0, -size / 2 - 0.06, 0],
    [0.16, size + 0.04, 0.16, 0, 0, size / 2 + 0.06],
    [0.16, size + 0.04, 0.16, 0, 0, -size / 2 - 0.06],
  ] as const;

  for (const [w, h, d, x, y, z] of frameBars) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.darkAnodized);
    bar.position.set(x, OPTICAL_AXIS_Y + y, z);
    bar.castShadow = true;
    group.add(bar);
  }

  // Brass corner brackets
  const cornerGeo = new THREE.BoxGeometry(0.2, 0.24, 0.24);
  for (const cy of [-1, 1]) {
    for (const cz of [-1, 1]) {
      const corner = new THREE.Mesh(cornerGeo, mats.brass);
      corner.position.set(0, OPTICAL_AXIS_Y + cy * (size / 2 + 0.06), cz * (size / 2 + 0.06));
      group.add(corner);
    }
  }

  // Front & back translucent frosted display plane (so user sees image from both front and rear camera angles!)
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: screenTexture,
    emissive: 0xffffff,
    emissiveMap: screenTexture,
    emissiveIntensity: 0.42,
    roughness: 0.65,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(size, size), screenMat);
  screenPlane.rotation.y = -Math.PI / 2; // faces -X (toward lens)
  screenPlane.position.set(-0.02, OPTICAL_AXIS_Y, 0);
  group.add(screenPlane);

  return group;
}

/**
 * Stylized 3D Observer Eye model grounded on a weighted laboratory stand (bottom-center pivot at y = 0).
 */
export function createEyeModel(mats: SharedMaterials): THREE.Group {
  const group = new THREE.Group();
  const eyeCenterY = 2.35;

  // Grounded circular weighted base + brass collar
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.12, 24), mats.darkAnodized);
  base.position.y = 0.06;
  group.add(base);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.16, 16), mats.brass);
  collar.position.y = 0.18;
  group.add(collar);

  // Support rod reaching up to the eye
  const rodH = eyeCenterY - 0.34;
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, rodH, 12), mats.chrome);
  pin.position.y = 0.2 + rodH / 2;
  group.add(pin);

  const eyeHead = new THREE.Group();
  eyeHead.position.y = eyeCenterY;

  const sclera = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.05 }),
  );
  sclera.scale.set(1.05, 0.85, 0.85);
  eyeHead.add(sclera);

  const iris = new THREE.Mesh(
    new THREE.CircleGeometry(0.17, 24),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.1 }),
  );
  iris.rotation.y = Math.PI / 2;
  iris.position.set(0.325, 0, 0);
  eyeHead.add(iris);

  const pupil = new THREE.Mesh(
    new THREE.CircleGeometry(0.085, 20),
    new THREE.MeshBasicMaterial({ color: 0x020617 }),
  );
  pupil.rotation.y = Math.PI / 2;
  pupil.position.set(0.332, 0, 0);
  eyeHead.add(pupil);

  group.add(eyeHead);

  return group;
}

/**
 * Focal point marker pin (F, 2F, F', 2F') resting on the rail.
 */
export function createFocalMarker(label: string, accentHex = '#f59e0b'): THREE.Group {
  const group = new THREE.Group();

  const pin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.52, 10),
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.35,
      metalness: 0.5,
      roughness: 0.3,
    }),
  );
  pin.position.set(0, RAIL_TOP_Y + 0.26, 0.72);
  group.add(pin);

  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 12, 12),
    new THREE.MeshBasicMaterial({ color: accentHex }),
  );
  tip.position.set(0, RAIL_TOP_Y + 0.54, 0.72);
  group.add(tip);

  const spriteTex = createMarkerLabelTexture(label, accentHex);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: spriteTex, transparent: true, depthTest: false }),
  );
  sprite.scale.set(0.72, 0.43, 1);
  sprite.position.set(0, RAIL_TOP_Y + 0.88, 0.72);
  sprite.renderOrder = 10;
  group.add(sprite);

  return group;
}
