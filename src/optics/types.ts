export type ExperimentMode = 'convex' | 'concave' | 'mirror' | 'pinhole';

export type LightObjectType = 'candle' | 'letterF';

export type CameraPreset = 'standard' | 'side' | 'top' | 'screen';

export interface OpticsState {
  mode: ExperimentMode;
  objectType: LightObjectType;
  /** Object distance u in cm (positive, measured left of optical center/mirror/pinhole) */
  objectDistance: number;
  /** Focal length f in cm (positive magnitude; used in convex/concave modes) */
  focalLength: number;
  /** Screen distance d in cm (positive, measured right of optical center/pinhole) */
  screenDistance: number;
  /** Pinhole aperture diameter in mm (used in pinhole mode) */
  pinholeDiameter: number;
  /** Object height in cm (fixed physical height of flame/F above optical axis) */
  objectHeight: number;
  /** Whether the upper half of the convex lens is covered by an opaque card */
  halfLensCovered: boolean;
  /** Whether to show principal rays */
  showRays: boolean;
  /** Whether to trace a second point at the object base (B) alongside top tip (A) to visualize upright vs inverted */
  dualPointRays: boolean;
  /** Whether light photons animate along the rays */
  animatePhotons: boolean;
}

export interface Point2D {
  /** x in cm along optical axis (0 = lens/mirror/pinhole center, negative = left, positive = right) */
  x: number;
  /** y in cm relative to optical axis (positive = up, negative = down) */
  y: number;
}

export interface RaySegment {
  from: Point2D;
  to: Point2D;
  kind: 'real' | 'virtual';
  /** 0 = parallel/amber, 1 = optical-center/sky, 2 = focal/emerald, 3 = bottom-point/rose */
  colorIndex: 0 | 1 | 2 | 3;
}

export type ImageKind = 'real' | 'virtual' | 'none';
export type OrientationKind = 'inverted' | 'upright' | 'none';
export type SizeComparison = 'magnified' | 'equal' | 'diminished' | 'none';

export interface OpticsResult {
  mode: ExperimentMode;
  /** Image position along optical axis in cm (positive = right of center, negative = left; null if no image) */
  imageX: number | null;
  /** Absolute image distance |v| in cm (null if no image at infinity) */
  imageDistance: number | null;
  /** Signed magnification m = h' / h (negative = inverted, positive = upright; null if no image) */
  magnification: number | null;
  /** Image height h' in cm (signed) */
  imageHeight: number | null;
  imageKind: ImageKind;
  orientation: OrientationKind;
  sizeComparison: SizeComparison;
  /** True when the screen catches a sharp real image */
  isScreenFocused: boolean;
  /** 0 = razor sharp, 1 = completely blurry (for screen projection) */
  screenBlur: number;
  /** Relative brightness on screen (0..1), drops by 50% when half-lens covered or small pinhole */
  screenBrightness: number;
  /** Signed projected size scale on the screen (accounts for screen distance even when defocused) */
  screenProjectedHeight: number | null;
  /** Short Chinese label for image properties, e.g. "倒立 · 缩小 · 实像" */
  natureLabel: string;
  /** Zone / rule summary, e.g. "u > 2f" */
  zoneFormula: string;
  /** Real-world application, e.g. "照相机" */
  application: string;
  /** Bite-sized contextual tip for Grade 8 students */
  tip: string;
  /** 2D ray paths in the optical axis plane (x, y in cm) */
  rays: RaySegment[];
}

export interface ChallengeMission {
  id: string;
  order: number;
  title: string;
  mode: ExperimentMode;
  goalSummary: string;
  hint: string;
  takeaway: string;
  initialPatch: Partial<OpticsState>;
  check: (state: OpticsState, result: OpticsResult) => boolean;
}

export interface RayLegendItem {
  id: string;
  colorHex: string;
  dashed?: boolean;
  muted?: boolean;
  label: string;
}

