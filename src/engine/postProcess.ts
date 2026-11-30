import { PostProcessConfig } from '../types/studio';
import { deterministicNoise } from './imageAdjustments';

/**
 * Global Post-Processing Pass:
 * Bloom / Glow, Chromatic Aberration, CRT Scanlines, Vignette, and Film Grain.
 */
export class PostProcessor {
  private bloomCanvas: HTMLCanvasElement;
  private bloomCtx: CanvasRenderingContext2D;
  private grainTile: HTMLCanvasElement;
  private scanlineTile: HTMLCanvasElement;

  constructor() {
    this.bloomCanvas = document.createElement('canvas');
    const bCtx = this.bloomCanvas.getContext('2d');
    if (!bCtx) throw new Error('Failed to create PostProcessor bloom context');
    this.bloomCtx = bCtx;

    // Pre-generate lightweight 128x128 monochrome film grain tile
    this.grainTile = document.createElement('canvas');
    this.grainTile.width = 128;
    this.grainTile.height = 128;
    const gCtx = this.grainTile.getContext('2d');
    if (gCtx) {
      const img = gCtx.createImageData(128, 128);
      for (let y = 0; y < 128; y++) {
        for (let x = 0; x < 128; x++) {
          const v = Math.round((deterministicNoise(x, y, 777) + 0.5) * 255);
          const idx = (y * 128 + x) * 4;
          img.data[idx] = v;
          img.data[idx + 1] = v;
          img.data[idx + 2] = v;
          img.data[idx + 3] = 255;
        }
      }
      gCtx.putImageData(img, 0, 0);
    }

    // Pre-generate crisp 1x3 CRT scanline tile
    this.scanlineTile = document.createElement('canvas');
    this.scanlineTile.width = 2;
    this.scanlineTile.height = 3;
    const sCtx = this.scanlineTile.getContext('2d');
    if (sCtx) {
      sCtx.clearRect(0, 0, 2, 3);
      sCtx.fillStyle = 'rgba(0, 0, 0, 0.72)';
      sCtx.fillRect(0, 2, 2, 1);
    }
  }

  public apply(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    cfg: PostProcessConfig,
    timeMs = 0
  ): void {
    const w = canvas.width;
    const h = canvas.height;
    if (w <= 0 || h <= 0) return;

    // 1. Chromatic Aberration (R left, B right)
    if (cfg.chromaticAberration > 0) {
      const shift = Math.round(cfg.chromaticAberration);
      if (shift > 0) {
        const img = ctx.getImageData(0, 0, w, h);
        const src = new Uint8ClampedArray(img.data);
        const dst = img.data;
        for (let y = 0; y < h; y++) {
          const rowOff = y * w;
          for (let x = 0; x < w; x++) {
            const xR = x + shift < w ? x + shift : w - 1;
            const xB = x - shift >= 0 ? x - shift : 0;
            const i = (rowOff + x) * 4;
            dst[i] = src[(rowOff + xR) * 4];
            dst[i + 2] = src[(rowOff + xB) * 4 + 2];
          }
        }
        ctx.putImageData(img, 0, 0);
      }
    }

    // 2. Bloom / Glow (1/4-res blur composited via 'screen')
    if (cfg.bloom > 0) {
      const gw = Math.max(1, Math.round(w * 0.25));
      const gh = Math.max(1, Math.round(h * 0.25));
      this.bloomCanvas.width = gw;
      this.bloomCanvas.height = gh;
      const bCtx = this.bloomCtx;
      bCtx.save();
      bCtx.clearRect(0, 0, gw, gh);
      const radius = 2 + (cfg.bloom / 100) * 12;
      bCtx.filter = `blur(${radius.toFixed(1)}px)`;
      bCtx.drawImage(canvas, 0, 0, gw, gh);
      bCtx.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = Math.min(0.9, (cfg.bloom / 100) * 0.9);
      ctx.drawImage(this.bloomCanvas, 0, 0, w, h);
      ctx.restore();
    }

    // 3. CRT Scanlines
    if (cfg.scanlines > 0) {
      const pat = ctx.createPattern(this.scanlineTile, 'repeat');
      if (pat) {
        ctx.save();
        ctx.globalAlpha = (cfg.scanlines / 100) * 0.85;
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }

    // 4. Vignette
    if (cfg.vignette > 0) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const outerR = Math.hypot(cx, cy);
      const innerR = outerR * (0.55 - (cfg.vignette / 100) * 0.25);
      const grad = ctx.createRadialGradient(cx, cy, Math.max(1, innerR), cx, cy, outerR);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${((cfg.vignette / 100) * 0.88).toFixed(3)})`);
      ctx.save();
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // 5. Film Grain
    if (cfg.filmGrain > 0) {
      const pat = ctx.createPattern(this.grainTile, 'repeat');
      if (pat) {
        const jx = Math.floor((timeMs * 0.17) % 128);
        const jy = Math.floor((timeMs * 0.23) % 128);
        ctx.save();
        ctx.globalCompositeOperation = 'overlay';
        ctx.globalAlpha = (cfg.filmGrain / 100) * 0.35;
        ctx.translate(jx, jy);
        ctx.fillStyle = pat;
        ctx.fillRect(-jx, -jy, w + 128, h + 128);
        ctx.restore();
      }
    }
  }
}
