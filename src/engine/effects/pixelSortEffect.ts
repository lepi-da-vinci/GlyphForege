import { PixelSortEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor } from '../colorEngine';
import { EffectProcessor } from './types';

function computeHue(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const d = max - min;
  if (max === r) return ((g - b) / d + (g < b ? 6 : 0)) / 6;
  if (max === g) return ((b - r) / d + 2) / 6;
  return ((r - g) / d + 4) / 6;
}

export const pixelSortEffect: EffectProcessor = {
  id: 'pixel-sort',
  name: 'Pixel Sort',
  shortLabel: 'Pixel Sort',
  category: 'Glitch & Motion',

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx }) {
    const settings = rawSettings as unknown as PixelSortEffectSettings;
    const direction = settings.direction ?? 'horizontal';
    const lowT = clamp(Number(settings.lowThreshold ?? 0.22), 0, 1);
    const highT = clamp(Number(settings.highThreshold ?? 0.85), 0, 1);
    const minT = Math.min(lowT, highT);
    const maxT = Math.max(lowT, highT);
    const sortBy = settings.sortBy ?? 'luminance';
    const reverse = Boolean(settings.reverse);

    const outImg = ctx.createImageData(width, height);
    outImg.data.set(sourceData.data);
    const data = outImg.data;
    const rgb: [number, number, number] = [0, 0, 0];

    // Pre-apply color mode across pixels before sorting spans
    for (let i = 0; i < width * height; i++) {
      const p4 = i * 4;
      if (data[p4 + 3] < 16) continue;
      const lum = (0.299 * data[p4] + 0.587 * data[p4 + 1] + 0.114 * data[p4 + 2]) / 255;
      resolvePixelColor(data[p4], data[p4 + 1], data[p4 + 2], lum, colorCtx, rgb);
      data[p4] = rgb[0];
      data[p4 + 1] = rgb[1];
      data[p4 + 2] = rgb[2];
    }

    const outerLen = direction === 'horizontal' ? height : width;
    const innerLen = direction === 'horizontal' ? width : height;

    interface PixelEntry {
      r: number;
      g: number;
      b: number;
      a: number;
      key: number;
    }

    const span: PixelEntry[] = [];

    for (let outer = 0; outer < outerLen; outer++) {
      let inner = 0;
      while (inner < innerLen) {
        const getIdx = (pos: number) =>
          direction === 'horizontal' ? (outer * width + pos) * 4 : (pos * width + outer) * 4;

        // Find start of sortable span
        while (inner < innerLen) {
          const p4 = getIdx(inner);
          const lum = (0.299 * data[p4] + 0.587 * data[p4 + 1] + 0.114 * data[p4 + 2]) / 255;
          if (data[p4 + 3] >= 16 && lum >= minT && lum <= maxT) break;
          inner++;
        }

        const start = inner;
        span.length = 0;

        while (inner < innerLen) {
          const p4 = getIdx(inner);
          const r = data[p4];
          const g = data[p4 + 1];
          const b = data[p4 + 2];
          const a = data[p4 + 3];
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          if (a < 16 || lum < minT || lum > maxT) break;
          span.push({
            r,
            g,
            b,
            a,
            key: sortBy === 'hue' ? computeHue(r, g, b) : lum,
          });
          inner++;
        }

        if (span.length > 1) {
          span.sort((a, b) => (reverse ? b.key - a.key : a.key - b.key));
          for (let k = 0; k < span.length; k++) {
            const p4 = getIdx(start + k);
            const px = span[k];
            data[p4] = px.r;
            data[p4 + 1] = px.g;
            data[p4 + 2] = px.b;
            data[p4 + 3] = px.a;
          }
        }
      }
    }

    ctx.putImageData(outImg, 0, 0);
  },
};
