import { AdjustmentConfig, LayerTransform } from '../types/studio';
import { clamp } from './colorEngine';

/**
 * Deterministic spatial noise hash returning [-0.5, 0.5] so grain doesn't flicker.
 */
export function deterministicNoise(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295 - 0.5;
}

/**
 * Exact RGB -> HSL -> Hue Shift -> RGB rotation in [0, 1].
 */
export function rotateHueRgb(
  r: number,
  g: number,
  b: number,
  deg: number,
  out: [number, number, number]
): void {
  const max = r > g ? (r > b ? r : b) : g > b ? g : b;
  const min = r < g ? (r < b ? r : b) : g < b ? g : b;
  const l = (max + min) * 0.5;

  if (max === min) {
    out[0] = r;
    out[1] = g;
    out[2] = b;
    return;
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

  let h = 0;
  if (max === r) {
    h = (g - b) / d + (g < b ? 6 : 0);
  } else if (max === g) {
    h = (b - r) / d + 2;
  } else {
    h = (r - g) / d + 4;
  }
  h = (h / 6 + deg / 360) % 1;
  if (h < 0) h += 1;

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;

  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 0.5) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  out[0] = hue2rgb(h + 1 / 3);
  out[1] = hue2rgb(h);
  out[2] = hue2rgb(h - 1 / 3);
}

export function isNeutralAdjustments(adj: AdjustmentConfig): boolean {
  return (
    adj.brightness === 0 &&
    adj.contrast === 0 &&
    adj.saturation === 0 &&
    adj.hueRotation === 0 &&
    Math.abs(adj.gamma - 1) < 0.001 &&
    adj.sharpness === 0 &&
    adj.highlights === 0 &&
    adj.shadows === 0 &&
    adj.blur === 0 &&
    adj.noise === 0
  );
}

/**
 * Pure per-pixel adjustment pipeline operating on RGBA buffer.
 * Supports Sharpness (3x3 Laplacian), Brightness, Contrast, Gamma, Shadows/Highlights,
 * Hue Rotation, Saturation, and Deterministic Seeded Noise.
 */
export function applyAdjustmentsToRgba(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  adj: AdjustmentConfig,
  dst?: Uint8ClampedArray
): Uint8ClampedArray {
  const total = width * height;
  const out = dst && dst.length === src.length ? dst : new Uint8ClampedArray(src.length);

  if (isNeutralAdjustments(adj)) {
    out.set(src);
    return out;
  }

  // Step 1: Optional 3x3 Laplacian Sharpness (reads src, writes working float buffer)
  const sharpness = clamp(adj.sharpness, 0, 100) / 100;
  const workRgb = new Float32Array(total * 3);

  if (sharpness > 0) {
    for (let y = 0; y < height; y++) {
      const yU = y > 0 ? y - 1 : 0;
      const yD = y < height - 1 ? y + 1 : height - 1;
      for (let x = 0; x < width; x++) {
        const xL = x > 0 ? x - 1 : 0;
        const xR = x < width - 1 ? x + 1 : width - 1;
        const i = y * width + x;
        const p4 = i * 4;
        const pL = (y * width + xL) * 4;
        const pR = (y * width + xR) * 4;
        const pU = (yU * width + x) * 4;
        const pD = (yD * width + x) * 4;
        const p3 = i * 3;
        for (let ch = 0; ch < 3; ch++) {
          const c = src[p4 + ch] / 255;
          const lap =
            4 * c -
            src[pL + ch] / 255 -
            src[pR + ch] / 255 -
            src[pU + ch] / 255 -
            src[pD + ch] / 255;
          workRgb[p3 + ch] = clamp(c + sharpness * lap, 0, 1);
        }
      }
    }
  } else {
    for (let i = 0; i < total; i++) {
      const p4 = i * 4;
      const p3 = i * 3;
      workRgb[p3] = src[p4] / 255;
      workRgb[p3 + 1] = src[p4 + 1] / 255;
      workRgb[p3 + 2] = src[p4 + 2] / 255;
    }
  }

  const bOff = clamp(adj.brightness, -100, 100) / 100;
  const cVal = clamp(adj.contrast, -100, 100);
  const cFac = (259 * (cVal + 255)) / (255 * (259 - cVal));
  const invGamma = 1 / clamp(adj.gamma, 0.2, 3.0);
  const hasGamma = Math.abs(invGamma - 1) > 0.001;
  const shadowsAmt = (clamp(adj.shadows, -100, 100) / 100) * 0.5;
  const highlightsAmt = (clamp(adj.highlights, -100, 100) / 100) * 0.5;
  const hasSH = shadowsAmt !== 0 || highlightsAmt !== 0;
  const hueDeg = clamp(adj.hueRotation, -180, 180);
  const hasHue = Math.abs(hueDeg) > 0.1;
  const satScale = Math.max(0, 1 + clamp(adj.saturation, -100, 100) / 100);
  const hasSat = Math.abs(satScale - 1) > 0.001;
  const noiseScale = (clamp(adj.noise, 0, 100) / 100) * 0.4;
  const hasNoise = noiseScale > 0;
  const hasBC = bOff !== 0 || cVal !== 0;

  const hslTmp: [number, number, number] = [0, 0, 0];

  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const i = rowOff + x;
      const p3 = i * 3;
      const p4 = i * 4;

      let r = workRgb[p3];
      let g = workRgb[p3 + 1];
      let b = workRgb[p3 + 2];

      if (hasBC) {
        r = clamp(cFac * (r + bOff - 0.5) + 0.5, 0, 1);
        g = clamp(cFac * (g + bOff - 0.5) + 0.5, 0, 1);
        b = clamp(cFac * (b + bOff - 0.5) + 0.5, 0, 1);
      }

      if (hasGamma) {
        r = Math.pow(r, invGamma);
        g = Math.pow(g, invGamma);
        b = Math.pow(b, invGamma);
      }

      if (hasSH) {
        const y0 = 0.299 * r + 0.587 * g + 0.114 * b;
        const ws = (1 - y0) * (1 - y0);
        const wh = y0 * y0;
        const dSH = shadowsAmt * ws + highlightsAmt * wh;
        r = clamp(r + dSH, 0, 1);
        g = clamp(g + dSH, 0, 1);
        b = clamp(b + dSH, 0, 1);
      }

      if (hasHue) {
        rotateHueRgb(r, g, b, hueDeg, hslTmp);
        r = hslTmp[0];
        g = hslTmp[1];
        b = hslTmp[2];
      }

      if (hasSat) {
        const y1 = 0.299 * r + 0.587 * g + 0.114 * b;
        r = clamp(y1 + (r - y1) * satScale, 0, 1);
        g = clamp(y1 + (g - y1) * satScale, 0, 1);
        b = clamp(y1 + (b - y1) * satScale, 0, 1);
      }

      if (hasNoise) {
        const grain = deterministicNoise(x, y, adj.noiseSeed) * noiseScale;
        r = clamp(r + grain, 0, 1);
        g = clamp(g + grain, 0, 1);
        b = clamp(b + grain, 0, 1);
      }

      out[p4] = Math.round(r * 255);
      out[p4 + 1] = Math.round(g * 255);
      out[p4 + 2] = Math.round(b * 255);
      out[p4 + 3] = src[p4 + 3];
    }
  }

  return out;
}

/**
 * Renders the source image to target dimensions with edge-safe blur and pixel adjustments.
 */
export class SourceAdjustmentCache {
  private baseCanvas: HTMLCanvasElement;
  private baseCtx: CanvasRenderingContext2D;
  private blurCanvas: HTMLCanvasElement;
  private blurCtx: CanvasRenderingContext2D;

  constructor() {
    this.baseCanvas = document.createElement('canvas');
    this.blurCanvas = document.createElement('canvas');
    const bc = this.baseCanvas.getContext('2d', { willReadFrequently: true });
    const bl = this.blurCanvas.getContext('2d');
    if (!bc || !bl) throw new Error('Failed to create SourceAdjustmentCache contexts');
    this.baseCtx = bc;
    this.blurCtx = bl;
  }

  private drawWithTransform(
    ctx: CanvasRenderingContext2D,
    image: HTMLImageElement | HTMLCanvasElement,
    canvasW: number,
    canvasH: number,
    transform?: LayerTransform
  ): void {
    const srcW =
      image instanceof HTMLImageElement ? image.naturalWidth || image.width : image.width;
    const srcH =
      image instanceof HTMLImageElement ? image.naturalHeight || image.height : image.height;

    const fit = transform?.fit ?? 'contain';
    const scalePct = clamp(transform?.scale ?? 100, 10, 300) / 100;
    const offX = ((transform?.offsetX ?? 0) / 100) * canvasW;
    const offY = ((transform?.offsetY ?? 0) / 100) * canvasH;
    const rotRad = ((transform?.rotation ?? 0) * Math.PI) / 180;

    let drawW = canvasW;
    let drawH = canvasH;
    if (fit === 'contain') {
      const s = Math.min(canvasW / Math.max(1, srcW), canvasH / Math.max(1, srcH));
      drawW = srcW * s;
      drawH = srcH * s;
    } else if (fit === 'cover') {
      const s = Math.max(canvasW / Math.max(1, srcW), canvasH / Math.max(1, srcH));
      drawW = srcW * s;
      drawH = srcH * s;
    }

    drawW *= scalePct;
    drawH *= scalePct;

    ctx.save();
    ctx.translate(canvasW * 0.5 + offX, canvasH * 0.5 + offY);
    if (Math.abs(rotRad) > 0.0001) {
      ctx.rotate(rotRad);
    }
    ctx.drawImage(image, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
    ctx.restore();
  }

  public sampleAdjusted(
    image: HTMLImageElement | HTMLCanvasElement,
    width: number,
    height: number,
    adj: AdjustmentConfig,
    transform?: LayerTransform
  ): ImageData {
    this.baseCanvas.width = width;
    this.baseCanvas.height = height;
    const ctx = this.baseCtx;
    ctx.clearRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (adj.blur > 0) {
      const pad = Math.ceil(adj.blur * 2);
      this.blurCanvas.width = width + pad * 2;
      this.blurCanvas.height = height + pad * 2;
      const bCtx = this.blurCtx;
      bCtx.save();
      bCtx.clearRect(0, 0, this.blurCanvas.width, this.blurCanvas.height);
      bCtx.filter = `blur(${(adj.blur * 0.85).toFixed(2)}px)`;
      bCtx.translate(pad, pad);
      this.drawWithTransform(bCtx, image, width, height, transform);
      bCtx.restore();
      ctx.drawImage(this.blurCanvas, pad, pad, width, height, 0, 0, width, height);
    } else {
      this.drawWithTransform(ctx, image, width, height, transform);
    }

    const raw = ctx.getImageData(0, 0, width, height);
    if (!isNeutralAdjustments(adj)) {
      const adjusted = applyAdjustmentsToRgba(raw.data, width, height, adj);
      return new ImageData(new Uint8ClampedArray(adjusted), width, height);
    }
    return raw;
  }
}
