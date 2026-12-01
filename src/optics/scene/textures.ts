import * as THREE from 'three';
import type { LightObjectType, OpticsResult } from '../types';

/**
 * Generates a high-resolution procedural metric ruler texture (0 cm to 100 cm,
 * with optical center marked at 50 cm and symmetric distance labels).
 */
export function createRulerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  // Brushed satin aluminum base
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#cfd6df');
  grad.addColorStop(0.5, '#e2e8f0');
  grad.addColorStop(1, '#b8c3d1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle brushed metal horizontal grain
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < 60; i++) {
    ctx.fillRect(0, (i * 3.2) % canvas.height, canvas.width, 1);
  }

  // Border lines
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, canvas.width, 6);
  ctx.fillRect(0, canvas.height - 6, canvas.width, 6);

  const marginX = 48;
  const usableW = canvas.width - marginX * 2;

  for (let cm = 0; cm <= 100; cm++) {
    const x = marginX + (cm / 100) * usableW;
    const isMajor = cm % 10 === 0;
    const isMid = cm % 5 === 0 && !isMajor;
    const isCenter = cm === 50;

    ctx.strokeStyle = isCenter ? '#b45309' : '#0f172a';
    ctx.lineWidth = isCenter ? 5 : isMajor ? 3.5 : isMid ? 2.5 : 1.5;

    const tickH = isMajor ? 62 : isMid ? 44 : 26;
    ctx.beginPath();
    ctx.moveTo(x, 6);
    ctx.lineTo(x, 6 + tickH);
    ctx.stroke();

    if (isMajor) {
      const relDist = Math.abs(cm - 50);
      ctx.fillStyle = isCenter ? '#b45309' : '#0f172a';
      ctx.font = isCenter ? '700 38px "JetBrains Mono", monospace' : '600 32px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(isCenter ? 'O (0)' : `${relDist}`, x, 78);

      ctx.fillStyle = '#475569';
      ctx.font = '500 22px "JetBrains Mono", monospace';
      ctx.fillText(`${cm}cm`, x, 134);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a dark slate lab benchtop albedo + subtle grid/grain texture and matching bump map.
 */
export function createLabTableTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  ctx.fillStyle = '#243046';
  ctx.fillRect(0, 0, size, size);

  // Subtle mineral/matte lab stone speckles
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.8;
    const bright = rand() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.08)';
    ctx.fillStyle = bright;
    ctx.fillRect(x, y, r, r);
  }

  // Faint laboratory grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  const step = size / 8;
  for (let p = 0; p <= size; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 3600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const g = Math.floor(110 + rand() * 36);
    bctx.fillStyle = `rgb(${g},${g},${g})`;
    bctx.fillRect(x, y, 2, 2);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 3.5);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(6, 3.5);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Generates a soft radial contact shadow texture for grounding optical bench feet and mirror stands.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 120);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
  grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.32)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a graduated grid paper texture used beneath the plane mirror experiment.
 */
export function createMirrorGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e2c42';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Minor grid lines (every 2 cm)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 50; i++) {
    const x = (i / 50) * canvas.width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let j = 0; j <= 25; j++) {
    const y = (j / 25) * canvas.height;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Major grid lines (every 10 cm)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.36)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const x = (i / 10) * canvas.width;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  // Center mirror line
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(canvas.width / 2, 0);
  ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.stroke();

  // Horizontal optical axis
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(0, canvas.height / 2);
  ctx.lineTo(canvas.width, canvas.height / 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Distance labels
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  for (let dist = -40; dist <= 40; dist += 10) {
    if (dist === 0) continue;
    const x = canvas.width / 2 + (dist / 50) * (canvas.width / 2);
    ctx.fillText(`${Math.abs(dist)}cm`, x, canvas.height - 26);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp circular label sprite for focal markers (F, 2F, F', 2F').
 */
export function createMarkerLabelTexture(text: string, accentHex = '#f59e0b'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Rounded dark plate
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(14, 14, 132, 68, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef3c7';
  ctx.font = '700 40px "Outfit", "JetBrains Mono", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 80, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Dynamic canvas updater for the frosted projection screen.
 * Draws the inverted candle flame or inverted "F" letter at exact physical scale,
 * with real defocus blur and half-lens / aperture brightness dimming.
 */
export class ScreenProjectionRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly texture: THREE.CanvasTexture;
  private ctx: CanvasRenderingContext2D;

  constructor(maxAnisotropy: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 512;
    this.ctx = this.canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = maxAnisotropy;
  }

  update(
    result: OpticsResult,
    objectType: LightObjectType,
    objectHeightCm: number,
  ): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;
    const cy = h / 2;

    // Frosted matte projection screen surface tuned so glowing orange flame / LED F reads clearly
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, w, h);

    // Subtle darkroom projection backdrop gradient
    const bgGrad = ctx.createRadialGradient(cx, cy, 24, cx, cy, w * 0.72);
    bgGrad.addColorStop(0, '#dde5f0');
    bgGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Optical center crosshair on frosted glass
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(24, cy);
    ctx.lineTo(w - 24, cy);
    ctx.moveTo(cx, 24);
    ctx.lineTo(cx, h - 24);
    ctx.stroke();

    // Scale: screen physical height is 18 cm => 512 px => ~28.4 px per cm
    const pxPerCm = w / 18;

    if (
      (result.mode === 'convex' || result.mode === 'pinhole') &&
      result.imageKind === 'real' &&
      result.screenProjectedHeight !== null
    ) {
      const projH = result.screenProjectedHeight; // negative because inverted
      const imgPxH = Math.min(230, Math.max(18, Math.abs(projH) * pxPerCm));
      const blurPx = result.screenBlur * 26;
      const brightness = Math.max(0.18, Math.min(1, result.screenBrightness));

      ctx.save();
      ctx.globalAlpha = 0.25 + brightness * 0.75;
      if (blurPx > 0.6) {
        ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
      }

      // Soft warm glow halo behind projected image
      const haloY = cy + imgPxH * 0.45;
      const haloGrad = ctx.createRadialGradient(cx, haloY, 4, cx, haloY, imgPxH * 0.95);
      haloGrad.addColorStop(0, `rgba(251, 146, 60, ${0.55 * brightness})`);
      haloGrad.addColorStop(0.5, `rgba(245, 158, 11, ${0.22 * brightness})`);
      haloGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, haloY, imgPxH * 0.95, 0, Math.PI * 2);
      ctx.fill();

      if (objectType === 'candle') {
        // Draw inverted flame extending downward from optical axis cy to cy + imgPxH
        const flameW = imgPxH * 0.36;

        // Outer warm orange flame (inverted teardrop: wide near cy, pointed at cy + imgPxH)
        ctx.beginPath();
        ctx.moveTo(cx, cy + imgPxH);
        ctx.bezierCurveTo(
          cx + flameW * 1.15,
          cy + imgPxH * 0.48,
          cx + flameW * 0.95,
          cy + imgPxH * 0.08,
          cx,
          cy + 2,
        );
        ctx.bezierCurveTo(
          cx - flameW * 0.95,
          cy + imgPxH * 0.08,
          cx - flameW * 1.15,
          cy + imgPxH * 0.48,
          cx,
          cy + imgPxH,
        );
        ctx.closePath();

        const outerGrad = ctx.createLinearGradient(cx, cy, cx, cy + imgPxH);
        outerGrad.addColorStop(0, '#fb923c');
        outerGrad.addColorStop(0.55, '#f59e0b');
        outerGrad.addColorStop(1, '#dc2626');
        ctx.fillStyle = outerGrad;
        ctx.fill();

        // Bright golden-white core
        const coreH = imgPxH * 0.62;
        const coreW = flameW * 0.52;
        ctx.beginPath();
        ctx.moveTo(cx, cy + coreH + imgPxH * 0.08);
        ctx.bezierCurveTo(
          cx + coreW,
          cy + coreH * 0.5,
          cx + coreW * 0.7,
          cy + imgPxH * 0.08,
          cx,
          cy + imgPxH * 0.06,
        );
        ctx.bezierCurveTo(
          cx - coreW * 0.7,
          cy + imgPxH * 0.08,
          cx - coreW,
          cy + coreH * 0.5,
          cx,
          cy + coreH + imgPxH * 0.08,
        );
        ctx.closePath();
        ctx.fillStyle = '#fef9c3';
        ctx.fill();

        // Subtle dark candle stick stub right above optical axis
        ctx.fillStyle = `rgba(100, 116, 139, ${0.35 * brightness})`;
        ctx.fillRect(cx - flameW * 0.35, cy - imgPxH * 0.25, flameW * 0.7, imgPxH * 0.26);
      } else {
        // Draw inverted AND left-right flipped glowing "F" (true point-inversion through optical center!)
        ctx.save();
        ctx.translate(cx, cy + imgPxH * 0.05);
        // Flip vertically and horizontally so "F" is point-inverted
        ctx.scale(-1, -1);
        ctx.translate(0, -imgPxH);

        const strokeW = Math.max(8, imgPxH * 0.16);
        const letterW = imgPxH * 0.58;
        ctx.fillStyle = '#f59e0b';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 12;

        // Vertical spine
        ctx.fillRect(-letterW / 2, 0, strokeW, imgPxH);
        // Top bar
        ctx.fillRect(-letterW / 2, 0, letterW, strokeW);
        // Middle bar
        ctx.fillRect(-letterW / 2, imgPxH * 0.44, letterW * 0.76, strokeW);

        // Bright LED dots along the F
        ctx.fillStyle = '#fef9c3';
        const dotR = Math.max(2.5, strokeW * 0.26);
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.arc(-letterW / 2 + strokeW / 2, (i / 5) * (imgPxH - strokeW) + strokeW / 2, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore();
    } else if (result.mode === 'convex' && (result.imageKind === 'virtual' || result.imageKind === 'none')) {
      // Diffuse warm light wash when no real image forms on screen
      const wash = ctx.createRadialGradient(cx, cy, 10, cx, cy, 200);
      wash.addColorStop(0, `rgba(251, 191, 36, ${0.28 * result.screenBrightness})`);
      wash.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = 'rgba(71, 85, 105, 0.75)';
      ctx.font = '600 22px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        result.imageKind === 'virtual' ? '虚像无法成在光屏上' : '平行光，无清晰像',
        cx,
        h - 46,
      );
    }

    // Subtle scale indicator bottom-left
    ctx.fillStyle = 'rgba(71, 85, 105, 0.55)';
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    const focusText =
      result.imageKind === 'real'
        ? result.isScreenFocused
          ? '清晰对焦'
          : '离焦模糊'
        : objectHeightCm > 0
          ? '光屏'
          : '';
    ctx.fillText(focusText, 22, 34);

    this.texture.needsUpdate = true;
  }

  dispose(): void {
    this.texture.dispose();
  }
}
