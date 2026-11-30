import { ThresholdEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor } from '../colorEngine';
import { EffectProcessor } from './types';

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 <= edge0) return x >= edge0 ? 1 : 0;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export const thresholdEffect: EffectProcessor = {
  id: 'threshold',
  name: 'Threshold',
  shortLabel: 'Threshold',
  category: 'Halftone & Dither',

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx }) {
    const settings = rawSettings as unknown as ThresholdEffectSettings;
    const cutoff = clamp(Number(settings.cutoff ?? 128), 0, 255);
    const softness = clamp(Number(settings.softness ?? 12), 0, 64);
    const levels = clamp(Math.round(Number(settings.levels ?? 2)), 2, 8);

    const src = sourceData.data;
    const outImg = ctx.createImageData(width, height);
    const out = outImg.data;
    const rgb: [number, number, number] = [0, 0, 0];

    for (let i = 0; i < width * height; i++) {
      const p4 = i * 4;
      if (src[p4 + 3] < 16) continue;

      const r = src[p4];
      const g = src[p4 + 1];
      const b = src[p4 + 2];
      const lum255 = 0.299 * r + 0.587 * g + 0.114 * b;

      let outLum: number;
      if (levels === 2) {
        outLum = smoothstep(cutoff - softness, cutoff + softness, lum255);
      } else {
        // Multi-level posterization shifted by cutoff
        const shifted = clamp((lum255 + (128 - cutoff)) / 255, 0, 1);
        const band = shifted * (levels - 1);
        const low = Math.floor(band);
        const frac = band - low;
        const feather = softness / 128;
        const smoothed =
          feather > 0.01 ? low + smoothstep(0.5 - feather, 0.5 + feather, frac) : Math.round(band);
        outLum = clamp(smoothed / (levels - 1), 0, 1);
      }

      if (colorCtx.mode === 'original' || colorCtx.mode === 'inverted') {
        const scale = lum255 > 1 ? (outLum * 255) / lum255 : outLum;
        resolvePixelColor(
          clamp(r * scale, 0, 255),
          clamp(g * scale, 0, 255),
          clamp(b * scale, 0, 255),
          outLum,
          colorCtx,
          rgb
        );
      } else {
        resolvePixelColor(r, g, b, outLum, colorCtx, rgb);
      }

      out[p4] = rgb[0];
      out[p4 + 1] = rgb[1];
      out[p4 + 2] = rgb[2];
      out[p4 + 3] = src[p4 + 3];
    }

    ctx.putImageData(outImg, 0, 0);
  },
};
