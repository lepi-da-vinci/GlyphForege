import { ContourEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor } from '../colorEngine';
import { EffectProcessor } from './types';

export const contourEffect: EffectProcessor = {
  id: 'contour',
  name: 'Contour',
  shortLabel: 'Contour',
  category: 'Geometric & Ink',

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx }) {
    const settings = rawSettings as unknown as ContourEffectSettings;
    const levels = clamp(Math.round(Number(settings.levels ?? 10)), 2, 20);
    const lineWidth = clamp(Math.round(Number(settings.lineWidth ?? 1)), 1, 4);
    const fillBands = Boolean(settings.fillBands);

    const src = sourceData.data;
    const bands = new Uint8Array(width * height);

    for (let i = 0; i < width * height; i++) {
      const p4 = i * 4;
      const lum = (0.299 * src[p4] + 0.587 * src[p4 + 1] + 0.114 * src[p4 + 2]) / 255;
      bands[i] = Math.min(levels - 1, Math.floor(lum * levels));
    }

    const outImg = ctx.createImageData(width, height);
    const out = outImg.data;
    const rgb: [number, number, number] = [0, 0, 0];
    const step = lineWidth;

    for (let y = 0; y < height - step; y++) {
      const rowOff = y * width;
      for (let x = 0; x < width - step; x++) {
        const idx = rowOff + x;
        const p4 = idx * 4;
        if (src[p4 + 3] < 16) continue;

        const b = bands[idx];
        const isEdge = b !== bands[idx + step] || b !== bands[idx + step * width];

        if (isEdge) {
          const lum = (b + 0.5) / levels;
          resolvePixelColor(src[p4], src[p4 + 1], src[p4 + 2], Math.max(0.2, lum), colorCtx, rgb);
          out[p4] = rgb[0];
          out[p4 + 1] = rgb[1];
          out[p4 + 2] = rgb[2];
          out[p4 + 3] = 255;
        } else if (fillBands && b > 0) {
          const lum = b / levels;
          resolvePixelColor(src[p4], src[p4 + 1], src[p4 + 2], lum * 0.45, colorCtx, rgb);
          out[p4] = Math.round(rgb[0] * 0.45);
          out[p4 + 1] = Math.round(rgb[1] * 0.45);
          out[p4 + 2] = Math.round(rgb[2] * 0.45);
          out[p4 + 3] = 190;
        }
      }
    }

    ctx.putImageData(outImg, 0, 0);
  },
};
