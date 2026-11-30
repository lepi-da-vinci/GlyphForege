import { VoronoiEffectSettings } from '../../types/studio';
import { clamp, parseHexColor, resolvePixelColor } from '../colorEngine';
import { EffectProcessor } from './types';

function seedHash(x: number, y: number, salt: number): number {
  let h = (x * 374761393 + y * 668265263 + salt * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/**
 * Spatial-grid accelerated Voronoi tessellation (O(1) 3x3 neighbor lookup per pixel).
 */
export const voronoiEffect: EffectProcessor = {
  id: 'voronoi',
  name: 'Voronoi',
  shortLabel: 'Voronoi',
  category: 'Geometric & Ink',

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx }) {
    const settings = rawSettings as unknown as VoronoiEffectSettings;
    const cellCount = clamp(Math.round(Number(settings.cellCount ?? 220)), 25, 900);
    const jitter = clamp(Number(settings.jitter ?? 0.85), 0, 1);
    const showEdges = Boolean(settings.showEdges);
    const edgeRgb = parseHexColor(settings.edgeColor ?? '#0A0A0D');

    const aspect = width / Math.max(1, height);
    const gridCols = Math.max(3, Math.round(Math.sqrt(cellCount * aspect)));
    const gridRows = Math.max(3, Math.round(cellCount / gridCols));
    const cellW = width / gridCols;
    const cellH = height / gridRows;

    const totalSeeds = gridCols * gridRows;
    const seedX = new Float32Array(totalSeeds);
    const seedY = new Float32Array(totalSeeds);
    const seedR = new Uint8Array(totalSeeds);
    const seedG = new Uint8Array(totalSeeds);
    const seedB = new Uint8Array(totalSeeds);
    const seedA = new Uint8Array(totalSeeds);

    const src = sourceData.data;
    const rgb: [number, number, number] = [0, 0, 0];

    for (let gy = 0; gy < gridRows; gy++) {
      for (let gx = 0; gx < gridCols; gx++) {
        const idx = gy * gridCols + gx;
        const jx = (seedHash(gx, gy, 1) - 0.5) * jitter;
        const jy = (seedHash(gx, gy, 2) - 0.5) * jitter;
        const px = clamp((gx + 0.5 + jx) * cellW, 0, width - 1);
        const py = clamp((gy + 0.5 + jy) * cellH, 0, height - 1);
        seedX[idx] = px;
        seedY[idx] = py;

        const si = (Math.floor(py) * width + Math.floor(px)) * 4;
        const a = src[si + 3];
        seedA[idx] = a;
        if (a >= 16) {
          const lum = (0.299 * src[si] + 0.587 * src[si + 1] + 0.114 * src[si + 2]) / 255;
          resolvePixelColor(src[si], src[si + 1], src[si + 2], lum, colorCtx, rgb);
          seedR[idx] = rgb[0];
          seedG[idx] = rgb[1];
          seedB[idx] = rgb[2];
        }
      }
    }

    const outImg = ctx.createImageData(width, height);
    const out = outImg.data;
    const edgeThreshold = Math.max(1.2, Math.min(cellW, cellH) * 0.045);

    for (let y = 0; y < height; y++) {
      const gy = Math.min(gridRows - 1, Math.floor(y / cellH));
      for (let x = 0; x < width; x++) {
        const gx = Math.min(gridCols - 1, Math.floor(x / cellW));

        let best1 = Infinity;
        let best2 = Infinity;
        let bestIdx = 0;

        for (let oy = -1; oy <= 1; oy++) {
          const ny = gy + oy;
          if (ny < 0 || ny >= gridRows) continue;
          const rowOff = ny * gridCols;
          for (let ox = -1; ox <= 1; ox++) {
            const nx = gx + ox;
            if (nx < 0 || nx >= gridCols) continue;
            const sIdx = rowOff + nx;
            const dx = x - seedX[sIdx];
            const dy = y - seedY[sIdx];
            const d2 = dx * dx + dy * dy;
            if (d2 < best1) {
              best2 = best1;
              best1 = d2;
              bestIdx = sIdx;
            } else if (d2 < best2) {
              best2 = d2;
            }
          }
        }

        const di = (y * width + x) * 4;
        if (seedA[bestIdx] < 16) continue;

        if (showEdges && Math.sqrt(best2) - Math.sqrt(best1) < edgeThreshold) {
          out[di] = edgeRgb.r;
          out[di + 1] = edgeRgb.g;
          out[di + 2] = edgeRgb.b;
          out[di + 3] = 255;
        } else {
          out[di] = seedR[bestIdx];
          out[di + 1] = seedG[bestIdx];
          out[di + 2] = seedB[bestIdx];
          out[di + 3] = seedA[bestIdx];
        }
      }
    }

    ctx.putImageData(outImg, 0, 0);
  },
};
