import { GlitchSliceEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor } from '../colorEngine';
import { EffectProcessor } from './types';

function hash1(n: number): number {
  let h = (n * 374761393 + 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export const glitchSliceEffect: EffectProcessor = {
  id: 'glitch-slice',
  name: 'Glitch Slice',
  shortLabel: 'Glitch',
  category: 'Glitch & Motion',
  isAnimated: (s) => Boolean(s.animate),

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx, timeMs }) {
    const settings = rawSettings as unknown as GlitchSliceEffectSettings;
    const sliceCount = clamp(Math.round(Number(settings.sliceCount ?? 18)), 3, 60);
    const maxShift = clamp(Number(settings.maxShift ?? 45), 2, 160);
    const rgbSplit = clamp(Math.round(Number(settings.rgbSplit ?? 8)), 0, 30);
    const animate = Boolean(settings.animate);
    const seed = animate ? Math.floor(timeMs / 95) : 42;

    // Precompute per-row horizontal shift map from random slice bands
    const rowShift = new Int16Array(height);
    for (let s = 0; s < sliceCount; s++) {
      const yStart = Math.floor(hash1(seed * 73 + s * 17) * height);
      const bandH = Math.max(2, Math.floor(hash1(seed * 31 + s * 29) * (height / sliceCount) * 1.4));
      const dir = hash1(seed * 97 + s * 43) * 2 - 1;
      const mag = Math.round(dir * maxShift * (0.35 + hash1(seed * 13 + s * 59) * 0.65));
      const yEnd = Math.min(height, yStart + bandH);
      for (let y = yStart; y < yEnd; y++) {
        rowShift[y] = mag;
      }
    }

    const src = sourceData.data;
    const outImg = ctx.createImageData(width, height);
    const out = outImg.data;
    const rgb: [number, number, number] = [0, 0, 0];

    for (let y = 0; y < height; y++) {
      const shift = rowShift[y];
      const rowOff = y * width;
      const split = shift !== 0 ? rgbSplit : Math.round(rgbSplit * 0.25);

      for (let x = 0; x < width; x++) {
        const bx = ((x + shift) % width + width) % width;
        const xR = clamp(bx + split, 0, width - 1);
        const xB = clamp(bx - split, 0, width - 1);

        const iR = (rowOff + xR) * 4;
        const iG = (rowOff + bx) * 4;
        const iB = (rowOff + xB) * 4;
        const a = src[iG + 3];
        if (a < 16) continue;

        const r = src[iR];
        const g = src[iG + 1];
        const b = src[iB + 2];
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        resolvePixelColor(r, g, b, lum, colorCtx, rgb);
        const di = (rowOff + x) * 4;
        out[di] = rgb[0];
        out[di + 1] = rgb[1];
        out[di + 2] = rgb[2];
        out[di + 3] = a;
      }
    }

    ctx.putImageData(outImg, 0, 0);
  },
};
