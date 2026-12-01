import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { calculateOptics } from '../physics';
import type { CameraPreset, OpticsResult, OpticsState } from '../types';
import {
  CM_TO_WORLD,
  OPTICAL_AXIS_Y,
  createCandleObject,
  createConcaveLens,
  createConvexLens,
  createEyeModel,
  createFocalMarker,
  createLetterFObject,
  createOpticalBench,
  createPinholePlate,
  createPlaneMirror,
  createProjectionScreen,
  createSharedMaterials,
  type CandleAssembly,
  type ConvexLensAssembly,
  type PinholeAssembly,
  type SharedMaterials,
} from './models';
import { ScreenProjectionRenderer } from './textures';

const RAY_COLORS = [0xf59e0b, 0x38bdf8, 0x10b981, 0xf472b6] as const;

// Pre-allocated scratch math helpers (zero GC inside render loop)
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class OpticsSceneManager {
  private container: HTMLElement;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private envRT: THREE.WebGLRenderTarget;
  private mats: SharedMaterials;
  private screenRenderer: ScreenProjectionRenderer;

  // Scene assemblies
  private objectPivot: THREE.Group;
  private candleObj: CandleAssembly;
  private letterFObj: THREE.Group;

  private ghostPivot: THREE.Group;
  private ghostCandle: CandleAssembly;
  private ghostLetterF: THREE.Group;

  private convexLens: ConvexLensAssembly;
  private concaveLens: THREE.Group;
  private planeMirror: THREE.Group;
  private pinholePlate: PinholeAssembly;
  private projectionScreen: THREE.Group;
  private eyeModel: THREE.Group;

  // Focal markers
  private markerFLeft: THREE.Group;
  private marker2FLeft: THREE.Group;
  private markerFRight: THREE.Group;
  private marker2FRight: THREE.Group;

  // Optical axis & rays
  private rayGroup: THREE.Group;
  private realRayMeshes: THREE.Mesh[] = [];
  private realRayMats: THREE.MeshBasicMaterial[] = [];
  private dashInstanced: THREE.InstancedMesh;
  private photonInstanced: THREE.InstancedMesh;
  private dotObjTop: THREE.Mesh;
  private dotObjBottom: THREE.Mesh;
  private dotImgTop: THREE.Mesh;
  private dotImgBottom: THREE.Mesh;

  // State & kinematics
  private state: OpticsState;
  private result: OpticsResult;
  private currentObjX: number;
  private currentScreenX: number;
  private currentShutterY: number;
  private targetCamPos: THREE.Vector3 | null = null;
  private targetCamLook: THREE.Vector3 | null = null;

  // Loop & lifecycle
  private frameId = 0;
  private disposed = false;
  private contextLost = false;
  private lastTimeMs = performance.now();
  private photonPhase = 0;
  private clockElapsed = 0;
  private onContextLostCb?: (lost: boolean) => void;

  constructor(
    container: HTMLElement,
    initialState: OpticsState,
    onContextLost?: (lost: boolean) => void,
  ) {
    this.container = container;
    this.onContextLostCb = onContextLost;
    this.state = { ...initialState };
    this.result = calculateOptics(this.state);
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    // 1. Modern PBR Renderer with Software-WebGL Guard
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // 2. Scene & Horizon-Matched Atmospheric Fog
    this.scene = new THREE.Scene();
    const bgColor = new THREE.Color(0x0d1321);
    this.scene.background = bgColor;
    this.scene.fog = new THREE.FogExp2(0x0d1321, 0.017);

    // Studio Environment Reflection (RoomEnvironment on every device)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    // 3. Camera & OrbitControls (left-front 3/4 framing; auto-adapts FOV & distance on portrait mobile screens)
    const initialAspect = width / height;
    const initialFov = this.computeResponsiveFov(initialAspect);
    const distScale = this.computePortraitDistanceScale(initialAspect);
    this.camera = new THREE.PerspectiveCamera(initialFov, initialAspect, 0.1, 180);
    this.camera.position.set(-3.4 * distScale, 5.7 + (distScale - 1) * 3.8, 15.6 * distScale);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(distScale > 1.05 ? -0.75 : 0.25, 2.55, 0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 6.5;
    this.controls.maxDistance = 42;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minPolarAngle = 0.15;
    this.controls.update();

    // Prevent browser scroll/bounce when dragging or pinching the 3D scene on touch devices
    this.renderer.domElement.style.touchAction = 'none';

    // Cancel scripted camera transition immediately when user grabs the viewport
    this.controls.addEventListener('start', () => {
      this.targetCamPos = null;
      this.targetCamLook = null;
    });

    // 4. Warm/Cool 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.72);
    hemiLight.position.set(0, 18, 0);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.55);
    keyLight.position.set(9, 14, 11);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 36;
    keyLight.shadow.camera.left = -13;
    keyLight.shadow.camera.right = 13;
    keyLight.shadow.camera.top = 9;
    keyLight.shadow.camera.bottom = -9;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.75);
    rimLight.position.set(-10, 8, -11);
    this.scene.add(rimLight);

    // 5. Shared Materials & Procedural Models
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.mats = createSharedMaterials(this.isSoftwareGl);
    this.screenRenderer = new ScreenProjectionRenderer(maxAniso);

    // Optical bench + tabletop
    const bench = createOpticalBench(this.mats, maxAniso);
    this.scene.add(bench);

    // Principal optical axis guide line
    const axisGeo = new THREE.CylinderGeometry(0.012, 0.012, 20.6, 8);
    axisGeo.rotateZ(Math.PI / 2);
    const axisMesh = new THREE.Mesh(
      axisGeo,
      new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.45 }),
    );
    axisMesh.position.set(0, OPTICAL_AXIS_Y, 0);
    this.scene.add(axisMesh);

    // Light object carrier (Candle or LED F)
    this.objectPivot = new THREE.Group();
    this.candleObj = createCandleObject(this.mats, this.state.objectHeight, { withLight: true });
    this.letterFObj = createLetterFObject(this.mats, this.state.objectHeight, false);
    this.objectPivot.add(this.candleObj.group);
    this.objectPivot.add(this.letterFObj);
    this.scene.add(this.objectPivot);

    // Virtual image ghost carrier (shifted vertically so scaling anchors strictly to OPTICAL_AXIS_Y)
    this.ghostPivot = new THREE.Group();
    this.ghostPivot.position.y = OPTICAL_AXIS_Y;
    this.ghostCandle = createCandleObject(this.mats, this.state.objectHeight, { isGhost: true });
    this.ghostCandle.group.position.y = -OPTICAL_AXIS_Y;
    this.ghostLetterF = createLetterFObject(this.mats, this.state.objectHeight, true);
    this.ghostLetterF.position.y = -OPTICAL_AXIS_Y;
    this.ghostPivot.add(this.ghostCandle.group);
    this.ghostPivot.add(this.ghostLetterF);
    this.scene.add(this.ghostPivot);

    // Optical elements at x = 0
    this.convexLens = createConvexLens(this.mats);
    this.concaveLens = createConcaveLens(this.mats);
    this.planeMirror = createPlaneMirror(this.mats, maxAniso);
    this.pinholePlate = createPinholePlate(this.mats);
    this.scene.add(this.convexLens.group);
    this.scene.add(this.concaveLens);
    this.scene.add(this.planeMirror);
    this.scene.add(this.pinholePlate.group);

    // Projection screen
    this.projectionScreen = createProjectionScreen(this.mats, this.screenRenderer.texture);
    this.scene.add(this.projectionScreen);

    // Observer eye model (for mirror / virtual images)
    this.eyeModel = createEyeModel(this.mats);
    this.scene.add(this.eyeModel);

    // Focal point markers
    this.markerFLeft = createFocalMarker('F', '#f59e0b');
    this.marker2FLeft = createFocalMarker('2F', '#fb923c');
    this.markerFRight = createFocalMarker("F'", '#f59e0b');
    this.marker2FRight = createFocalMarker("2F'", '#fb923c');
    this.scene.add(this.markerFLeft, this.marker2FLeft, this.markerFRight, this.marker2FRight);

    // 6. Reusable Ray & Photon Pools (Zero allocation during drags)
    this.rayGroup = new THREE.Group();
    const rayCylGeo = new THREE.CylinderGeometry(0.036, 0.036, 1, 8);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: RAY_COLORS[0],
        transparent: true,
        opacity: 0.95,
      });
      const mesh = new THREE.Mesh(rayCylGeo, mat);
      mesh.visible = false;
      this.realRayMats.push(mat);
      this.realRayMeshes.push(mesh);
      this.rayGroup.add(mesh);
    }

    // Dashed virtual ray extensions (InstancedMesh)
    const dashGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.26, 6);
    const dashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
    });
    this.dashInstanced = new THREE.InstancedMesh(dashGeo, dashMat, 260);
    this.dashInstanced.frustumCulled = false;
    this.dashInstanced.setColorAt(0, _color.setHex(0xffffff));
    this.dashInstanced.count = 0;
    this.rayGroup.add(this.dashInstanced);

    // Animated photon beads along real rays (InstancedMesh)
    const photonGeo = new THREE.SphereGeometry(0.082, 10, 10);
    const photonMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.photonInstanced = new THREE.InstancedMesh(photonGeo, photonMat, 120);
    this.photonInstanced.frustumCulled = false;
    this.photonInstanced.setColorAt(0, _color.setHex(0xffffff));
    this.photonInstanced.count = 0;
    this.rayGroup.add(this.photonInstanced);

    // Top (A / A', amber) & Bottom (B / B', rose-pink) reference dots so upright vs inverted flips are unmistakable
    const dotGeo = new THREE.SphereGeometry(0.115, 14, 14);
    const topDotMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const botDotMat = new THREE.MeshBasicMaterial({ color: 0xf472b6 });
    this.dotObjTop = new THREE.Mesh(dotGeo, topDotMat);
    this.dotImgTop = new THREE.Mesh(dotGeo, topDotMat);
    this.dotObjBottom = new THREE.Mesh(dotGeo, botDotMat);
    this.dotImgBottom = new THREE.Mesh(dotGeo, botDotMat);
    this.rayGroup.add(this.dotObjTop, this.dotObjBottom, this.dotImgTop, this.dotImgBottom);

    this.scene.add(this.rayGroup);

    // Initialize kinematic positions directly (no jarring snap on first paint)
    this.currentObjX = -this.state.objectDistance * CM_TO_WORLD;
    this.currentScreenX = this.state.screenDistance * CM_TO_WORLD;
    this.currentShutterY = this.state.halfLensCovered ? OPTICAL_AXIS_Y : OPTICAL_AXIS_Y + 2.4;

    this.applySceneState(true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind resize & context events
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored,
      false,
    );

    // Start paced render loop synced to requestAnimationFrame
    this.lastTimeMs = performance.now();
    this.frameId = window.requestAnimationFrame(this.tick);
  }

  public updateState(nextState: OpticsState): void {
    this.state = { ...nextState };
    this.result = calculateOptics(this.state);
    this.applySceneState(false);
  }

  private computeResponsiveFov(aspect: number): number {
    if (aspect >= 1.1) return 40;
    const t = THREE.MathUtils.clamp((1.1 - aspect) / 0.65, 0, 1);
    return 40 + t * 18; // Up to 58 deg on narrow portrait phones
  }

  private computePortraitDistanceScale(aspect: number): number {
    if (aspect >= 1.1) return 1.0;
    const t = THREE.MathUtils.clamp((1.1 - aspect) / 0.65, 0, 1);
    return 1.0 + t * 0.72; // Pull back cleanly on portrait phones so candle + lens + screen have margins
  }

  public setCameraPreset(preset: CameraPreset): void {
    const screenX = this.state.screenDistance * CM_TO_WORLD;
    const distScale = this.computePortraitDistanceScale(this.camera.aspect);
    switch (preset) {
      case 'standard':
        this.targetCamPos = new THREE.Vector3(
          -3.4 * distScale,
          5.7 + (distScale - 1) * 3.8,
          15.6 * distScale,
        );
        this.targetCamLook = new THREE.Vector3(distScale > 1.05 ? -0.75 : 0.25, 2.55, 0);
        break;
      case 'side':
        this.targetCamPos = new THREE.Vector3(0.0, 3.2, 17.2 * distScale);
        this.targetCamLook = new THREE.Vector3(0.0, 3.05, 0);
        break;
      case 'top':
        this.targetCamPos = new THREE.Vector3(-1.2, 13.8 * distScale, 7.6 * distScale);
        this.targetCamLook = new THREE.Vector3(0.0, 2.2, 0);
        break;
      case 'screen':
        this.targetCamPos = new THREE.Vector3(
          screenX - 4.4 * Math.min(distScale, 1.3),
          3.85,
          3.9 * Math.min(distScale, 1.35),
        );
        this.targetCamLook = new THREE.Vector3(screenX, 2.95, 0);
        break;
    }
  }

  private applySceneState(snapImmediately: boolean): void {
    const { mode, objectType, focalLength, pinholeDiameter } = this.state;

    // Toggle optical element visibility
    this.convexLens.group.visible = mode === 'convex';
    this.concaveLens.visible = mode === 'concave';
    this.planeMirror.visible = mode === 'mirror';
    this.pinholePlate.group.visible = mode === 'pinhole';

    // Toggle light source shape (candle vs LED F)
    this.candleObj.group.visible = objectType === 'candle';
    this.letterFObj.visible = objectType === 'letterF';
    this.ghostCandle.group.visible = objectType === 'candle';
    this.ghostLetterF.visible = objectType === 'letterF';

    // Show projection screen in convex and pinhole modes
    this.projectionScreen.visible = mode === 'convex' || mode === 'pinhole';

    // Show focal markers in lens modes
    const showFocal = mode === 'convex' || mode === 'concave';
    this.markerFLeft.visible = showFocal;
    this.marker2FLeft.visible = showFocal;
    this.markerFRight.visible = showFocal;
    this.marker2FRight.visible = showFocal;

    const fWorld = focalLength * CM_TO_WORLD;
    this.markerFLeft.position.x = -fWorld;
    this.marker2FLeft.position.x = -2 * fWorld;
    this.markerFRight.position.x = fWorld;
    this.marker2FRight.position.x = 2 * fWorld;

    // Update pinhole iris aperture visual radius
    if (mode === 'pinhole') {
      const holeScale = THREE.MathUtils.clamp(pinholeDiameter / 10, 0.12, 1.0);
      // Scale inner dark ring mask: smaller hole -> smaller inner opening (simulated via iris ring scale)
      const innerR = 0.04 + holeScale * 0.2;
      this.pinholePlate.holeMask.geometry.dispose();
      this.pinholePlate.holeMask.geometry = new THREE.RingGeometry(innerR, 0.27, 32);
    }

    // Update virtual ghost image placement & magnification
    if (
      this.result.imageKind === 'virtual' &&
      this.result.imageX !== null &&
      this.result.magnification !== null
    ) {
      this.ghostPivot.visible = true;
      const clampedX = THREE.MathUtils.clamp(this.result.imageX, -48, 48) * CM_TO_WORLD;
      this.ghostPivot.position.set(clampedX, OPTICAL_AXIS_Y, 0);
      const safeMag = THREE.MathUtils.clamp(Math.abs(this.result.magnification), 0.25, 3.2);
      this.ghostPivot.scale.setScalar(safeMag);
    } else {
      this.ghostPivot.visible = false;
    }

    // Observer eye indicator grounded cleanly on mirror mat or lab table
    if (mode === 'mirror') {
      this.eyeModel.visible = true;
      const eyeX = -Math.max(24, Math.min(42, this.state.objectDistance + 10)) * CM_TO_WORLD;
      this.eyeModel.position.set(eyeX, 0.89, 1.35);
      this.eyeModel.rotation.set(0, -0.22, 0);
    } else if (this.result.imageKind === 'virtual') {
      this.eyeModel.visible = true;
      this.eyeModel.position.set(34 * CM_TO_WORLD, 0.0, 1.45);
      this.eyeModel.rotation.set(0, Math.PI + 0.16, 0);
    } else {
      this.eyeModel.visible = false;
    }

    // Hide half-lens shutter card completely when not covering lens
    if (this.state.halfLensCovered) {
      this.convexLens.shutterGroup.visible = true;
    }

    // Update dynamic frosted screen texture
    if (this.projectionScreen.visible) {
      this.screenRenderer.update(this.result, this.state.objectType, this.state.objectHeight);
    }

    if (snapImmediately) {
      this.currentObjX = -this.state.objectDistance * CM_TO_WORLD;
      this.currentScreenX = this.state.screenDistance * CM_TO_WORLD;
      this.currentShutterY = this.state.halfLensCovered ? OPTICAL_AXIS_Y : OPTICAL_AXIS_Y + 2.4;
      this.objectPivot.position.x = this.currentObjX;
      this.projectionScreen.position.x = this.currentScreenX;
      this.convexLens.shutterGroup.position.y = this.currentShutterY;
      this.convexLens.shutterGroup.visible = this.state.halfLensCovered;
    }

    this.rebuildRaysGeometry();
  }

  private rebuildRaysGeometry(): void {
    const visible = this.state.showRays;
    this.rayGroup.visible = visible;
    if (!visible) return;

    const realSegs = this.result.rays.filter((r) => r.kind === 'real');
    const virtualSegs = this.result.rays.filter((r) => r.kind === 'virtual');

    // Update pooled real ray cylinders
    for (let i = 0; i < this.realRayMeshes.length; i++) {
      const mesh = this.realRayMeshes[i];
      if (i < realSegs.length) {
        const seg = realSegs[i];
        _vecA.set(seg.from.x * CM_TO_WORLD, OPTICAL_AXIS_Y + seg.from.y * CM_TO_WORLD, 0);
        _vecB.set(seg.to.x * CM_TO_WORLD, OPTICAL_AXIS_Y + seg.to.y * CM_TO_WORLD, 0);
        _dir.subVectors(_vecB, _vecA);
        const len = _dir.length();
        if (len < 0.001) {
          mesh.visible = false;
          continue;
        }
        _mid.addVectors(_vecA, _vecB).multiplyScalar(0.5);
        _dir.divideScalar(len);
        _quat.setFromUnitVectors(_up, _dir);

        mesh.position.copy(_mid);
        mesh.quaternion.copy(_quat);
        mesh.scale.set(1, len, 1);
        this.realRayMats[i].color.setHex(RAY_COLORS[seg.colorIndex]);
        mesh.visible = true;
      } else {
        mesh.visible = false;
      }
    }

    // Update instanced dashed virtual rays
    let dashIdx = 0;
    const dashStep = 0.44;
    for (const seg of virtualSegs) {
      _vecA.set(seg.from.x * CM_TO_WORLD, OPTICAL_AXIS_Y + seg.from.y * CM_TO_WORLD, 0);
      _vecB.set(seg.to.x * CM_TO_WORLD, OPTICAL_AXIS_Y + seg.to.y * CM_TO_WORLD, 0);
      _dir.subVectors(_vecB, _vecA);
      const len = _dir.length();
      if (len < 0.05) continue;
      _dir.divideScalar(len);
      _quat.setFromUnitVectors(_up, _dir);
      _scale.set(1, 1, 1);
      _color.setHex(RAY_COLORS[seg.colorIndex]);

      for (let d = 0.22; d < len - 0.1 && dashIdx < 260; d += dashStep) {
        _mid.copy(_vecA).addScaledVector(_dir, d);
        _mat4.compose(_mid, _quat, _scale);
        this.dashInstanced.setMatrixAt(dashIdx, _mat4);
        this.dashInstanced.setColorAt(dashIdx, _color);
        dashIdx++;
      }
    }
    this.dashInstanced.count = dashIdx;
    this.dashInstanced.instanceMatrix.needsUpdate = true;
    if (this.dashInstanced.instanceColor) {
      this.dashInstanced.instanceColor.needsUpdate = true;
    }

    // Position A (obj top), B (obj base), A' (img top), B' (img base) reference spheres
    const showBottomDot = this.state.mode === 'pinhole' || this.state.dualPointRays;
    const objWorldX = -this.state.objectDistance * CM_TO_WORLD;
    const objTopY = OPTICAL_AXIS_Y + this.state.objectHeight * CM_TO_WORLD;
    this.dotObjTop.position.set(objWorldX, objTopY, 0.04);
    this.dotObjTop.visible = true;

    this.dotObjBottom.position.set(objWorldX, OPTICAL_AXIS_Y, 0.04);
    this.dotObjBottom.visible = showBottomDot;

    if (
      this.result.imageKind !== 'none' &&
      this.result.imageX !== null &&
      this.result.imageHeight !== null &&
      Math.abs(this.result.imageX) <= 52
    ) {
      const imgWorldX = this.result.imageX * CM_TO_WORLD;
      const imgTopY = OPTICAL_AXIS_Y + this.result.imageHeight * CM_TO_WORLD;
      this.dotImgTop.position.set(imgWorldX, imgTopY, 0.04);
      this.dotImgTop.visible = true;

      this.dotImgBottom.position.set(imgWorldX, OPTICAL_AXIS_Y, 0.04);
      this.dotImgBottom.visible = showBottomDot;
    } else {
      this.dotImgTop.visible = false;
      this.dotImgBottom.visible = false;
    }
  }

  private updatePhotons(): void {
    if (!this.state.showRays) {
      this.photonInstanced.count = 0;
      return;
    }

    const realSegs = this.result.rays.filter((r) => r.kind === 'real');
    let pIdx = 0;
    const spacing = 1.9;
    _quat.identity();
    _scale.set(1, 1, 1);

    for (let s = 0; s < realSegs.length; s++) {
      const seg = realSegs[s];
      _vecA.set(seg.from.x * CM_TO_WORLD, OPTICAL_AXIS_Y + seg.from.y * CM_TO_WORLD, 0);
      _vecB.set(seg.to.x * CM_TO_WORLD, OPTICAL_AXIS_Y + seg.to.y * CM_TO_WORLD, 0);
      _dir.subVectors(_vecB, _vecA);
      const len = _dir.length();
      if (len < 0.1) continue;
      _dir.divideScalar(len);
      _color.setHex(RAY_COLORS[seg.colorIndex]).lerp(new THREE.Color(0xffffff), 0.45);

      const offset = (this.photonPhase + s * 0.45) % spacing;
      for (let d = offset; d < len && pIdx < 120; d += spacing) {
        _mid.copy(_vecA).addScaledVector(_dir, d);
        _mat4.compose(_mid, _quat, _scale);
        this.photonInstanced.setMatrixAt(pIdx, _mat4);
        this.photonInstanced.setColorAt(pIdx, _color);
        pIdx++;
      }
    }

    this.photonInstanced.count = pIdx;
    this.photonInstanced.instanceMatrix.needsUpdate = true;
    if (this.photonInstanced.instanceColor) {
      this.photonInstanced.instanceColor.needsUpdate = true;
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTimeMs) / 1000, 0.1);
    this.lastTimeMs = now;
    this.clockElapsed += dt;

    if (!this.contextLost) {
      // Smooth exponential damping for optical carriages & shutter card
      const dampAlpha = 1 - Math.exp(-12 * dt);
      const targetObjX = -this.state.objectDistance * CM_TO_WORLD;
      const targetScreenX = this.state.screenDistance * CM_TO_WORLD;
      const targetShutterY = this.state.halfLensCovered ? OPTICAL_AXIS_Y : OPTICAL_AXIS_Y + 2.4;

      this.currentObjX = THREE.MathUtils.lerp(this.currentObjX, targetObjX, dampAlpha);
      this.currentScreenX = THREE.MathUtils.lerp(this.currentScreenX, targetScreenX, dampAlpha);
      this.currentShutterY = THREE.MathUtils.lerp(this.currentShutterY, targetShutterY, dampAlpha);

      this.objectPivot.position.x = this.currentObjX;
      this.projectionScreen.position.x = this.currentScreenX;
      this.convexLens.shutterGroup.position.y = this.currentShutterY;
      if (!this.state.halfLensCovered && this.currentShutterY > OPTICAL_AXIS_Y + 2.1) {
        this.convexLens.shutterGroup.visible = false;
      }

      // Subtle living candle flame flicker
      const sway = Math.sin(this.clockElapsed * 6.5) * 0.04 + Math.cos(this.clockElapsed * 11.2) * 0.025;
      const stretch = 1 + Math.sin(this.clockElapsed * 8.4) * 0.035;
      this.candleObj.flameOuter.rotation.z = sway;
      this.candleObj.flameOuter.scale.set(1, stretch, 1);
      this.candleObj.flameInner.rotation.z = sway * 0.7;
      if (this.candleObj.flameLight) {
        this.candleObj.flameLight.intensity = 2.1 + Math.sin(this.clockElapsed * 9.3) * 0.18;
      }
      this.ghostCandle.flameOuter.rotation.z = sway;

      // Animate photon beads along real rays
      if (this.state.animatePhotons) {
        this.photonPhase += dt * 3.1;
      }
      this.updatePhotons();

      // Smooth damped camera preset transitions
      if (this.targetCamPos && this.targetCamLook) {
        const camAlpha = this.isSoftwareGl ? 0.55 : 1 - Math.exp(-7 * dt);
        this.camera.position.lerp(this.targetCamPos, camAlpha);
        this.controls.target.lerp(this.targetCamLook, camAlpha);
        if (
          this.camera.position.distanceTo(this.targetCamPos) < 0.04 &&
          this.controls.target.distanceTo(this.targetCamLook) < 0.04
        ) {
          this.camera.position.copy(this.targetCamPos);
          this.controls.target.copy(this.targetCamLook);
          this.targetCamPos = null;
          this.targetCamLook = null;
        }
      }

      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) {
          this.frameId = window.requestAnimationFrame(this.tick);
        }
      });
    } else {
      this.frameId = window.requestAnimationFrame(this.tick);
    }
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = Math.max(this.container.clientWidth, 320);
    const h = Math.max(this.container.clientHeight, 240);
    const nextAspect = w / h;
    const prevWasPortrait = this.camera.aspect < 1.1;
    const nextIsPortrait = nextAspect < 1.1;
    this.camera.aspect = nextAspect;
    this.camera.fov = this.computeResponsiveFov(nextAspect);
    this.camera.updateProjectionMatrix();
    if (prevWasPortrait !== nextIsPortrait) {
      this.setCameraPreset(this.state.mode === 'mirror' ? 'top' : 'standard');
    }
    this.renderer.setSize(w, h);
    if (!this.contextLost) {
      this.renderer.render(this.scene, this.camera);
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.onContextLostCb?.(true);
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
    this.onContextLostCb?.(false);
  };

  public dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.controls.dispose();
    this.screenRenderer.dispose();
    this.envRT.dispose();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
