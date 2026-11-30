import { StippleEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor, rgbToHex } from '../colorEngine';
import { EffectProcessor } from './types';

function hash2d(x: number, y: number, salt: number): number {
  let h = (x * 374761393 + y * 668265263 + salt * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/**
 * Organic pen-and-ink stippling / pointillism using deterministic stratified jittered sampling.
 */
export const stippleEffect: EffectProcessor = {
  id: 'stipple',
  name: 'Stipple',
  shortLabel: 'Stipple',
  category: 'Geometric & Ink',
  supportsVectorSvg: true,

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx }) {
    const settings = rawSettings as unknown as StippleEffectSettings;
    const dotSize = clamp(Number(settings.dotSize ?? 2.2), 0.8, 6.0);
    const density = clamp(Number(settings.density ?? 1.0), 0.3, 2.2);
    const jitter = clamp(Number(settings.jitter ?? 0.9), 0, 1);
    const invert = Boolean(settings.invert);

    const step = Math.max(3, Math.round(7 / density));
    const src = sourceData.data;
    const rgb: [number, number, number] = [0, 0, 0];

    for (let gy = 0; gy < height; gy += step) {
      for (let gx = 0; gx < width; gx += step) {
        const px = clamp(
          Math.floor(gx + step * 0.5 + (hash2d(gx, gy, 1) - 0.5) * step * jitter),
          0,
          width - 1
        );
        const py = clamp(
          Math.floor(gy + step * 0.5 + (hash2d(gx, gy, 2) - 0.5) * step * jitter),
          0,
          height - 1
        );

        const idx = (py * width + px) * 4;
        if (src[idx + 3] < 16) continue;
        const lumRaw = (0.299 * src[idx] + 0.587 * src[idx + 1] + 0.114 * src[idx + 2]) / 255;
        const prob = invert ? 1 - lumRaw : lumRaw;
        if (prob < 0.04) continue;

        // Place 1..3 micro-stipples depending on brightness probability
        const roll = hash2d(gx, gy, 3);
        if (roll > prob * 1.15) continue;

        resolvePixelColor(src[idx], src[idx + 1], src[idx + 2], prob, colorCtx, rgb);
        const r = dotSize * (0.55 + prob * 0.65);

        ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },

  renderSvg(sourceData, width, height, rawSettings, _colorConfig, colorCtx) {
    const settings = rawSettings as unknown as StippleEffectSettings;
    const dotSize = clamp(Number(settings.dotSize ?? 2.2), 0.8, 6.0);
    const density = clamp(Number(settings.density ?? 1.0), 0.3, 2.2);
    const jitter = clamp(Number(settings.jitter ?? 0.9), 0, 1);
    const invert = Boolean(settings.invert);

    const step = Math.max(3, Math.round(7 / density));
    const src = sourceData.data;
    const rgb: [number, number, number] = [0, 0, 0];
    const els: string[] = ['<g>'];

    for (let gy = 0; gy < height; gy += step) {
      for (let gx = 0; gx < width; gx += step) {
        const px = clamp(
          Math.floor(gx + step * 0.5 + (hash2d(gx, gy, 1) - 0.5) * step * jitter),
          0,
          width - 1
        );
        const py = clamp(
          Math.floor(gy + step * 0.5 + (hash2d(gx, gy, 2) - 0.5) * step * jitter),
          0,
          height - 1
        );
        const idx = (py * width + px) * 4;
        if (src[idx + 3] < 16) continue;
        const lumRaw = (0.299 * src[idx] + 0.587 * src[idx + 1] + 0.114 * src[idx + 2]) / 255;
        const prob = invert ? 1 - lumRaw : lumRaw;
        if (prob < 0.04 || hash2d(gx, gy, 3) > prob * 1.15) continue;

        resolvePixelColor(src[idx], src[idx + 1], src[idx + 2], prob, colorCtx, rgb);
        const r = dotSize * (0.55 + prob * 0.65);
        els.push(
          `<circle cx="${px}" cy="${py}" r="${r.toFixed(1)}" fill="${rgbToHex(rgb[0], rgb[1], rgb[2])}"/>`
        );
      }
    }

    els.push('</g>');
    return els.join('\n');
  },
};
