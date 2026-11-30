import { BrailleEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor, rgbToHex } from '../colorEngine';
import { EffectProcessor, escapeXml } from './types';

// Unicode Braille 2x4 dot bit positions:
// (0,0)=0x01  (1,0)=0x08
// (0,1)=0x02  (1,1)=0x10
// (0,2)=0x04  (1,2)=0x20
// (0,3)=0x40  (1,3)=0x80
const BRAILLE_BITS = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
];

export const brailleEffect: EffectProcessor = {
  id: 'braille',
  name: 'Braille',
  shortLabel: 'Braille',
  category: 'Typography',
  supportsVectorSvg: true,

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx }) {
    const settings = rawSettings as unknown as BrailleEffectSettings;
    const cellSize = clamp(Math.round(Number(settings.cellSize ?? 10)), 6, 24);
    const threshold = clamp(Number(settings.threshold ?? 0.35), 0.05, 0.95);
    const invert = Boolean(settings.invert);

    const cellW = Math.max(4, Math.round(cellSize * 0.62));
    const cellH = cellSize;
    const cols = Math.max(1, Math.floor(width / cellW));
    const rows = Math.max(1, Math.floor(height / cellH));
    const offX = (width - cols * cellW) * 0.5;
    const offY = (height - rows * cellH) * 0.5;

    const src = sourceData.data;
    const rgb: [number, number, number] = [0, 0, 0];

    ctx.font = `500 ${cellH}px "JetBrains Mono", "Segoe UI Symbol", monospace`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';

    for (let r = 0; r < rows; r++) {
      const y0 = offY + r * cellH;
      for (let c = 0; c < cols; c++) {
        const x0 = offX + c * cellW;
        let mask = 0;
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let lumSum = 0;
        let lit = 0;

        for (let dy = 0; dy < 4; dy++) {
          const py = clamp(Math.floor(y0 + ((dy + 0.5) / 4) * cellH), 0, height - 1);
          for (let dx = 0; dx < 2; dx++) {
            const px = clamp(Math.floor(x0 + ((dx + 0.5) / 2) * cellW), 0, width - 1);
            const idx = (py * width + px) * 4;
            if (src[idx + 3] < 16) continue;
            const lum = (0.299 * src[idx] + 0.587 * src[idx + 1] + 0.114 * src[idx + 2]) / 255;
            const active = invert ? lum < threshold : lum >= threshold;
            if (active) {
              mask |= BRAILLE_BITS[dy][dx];
              rSum += src[idx];
              gSum += src[idx + 1];
              bSum += src[idx + 2];
              lumSum += lum;
              lit++;
            }
          }
        }

        if (mask === 0 || lit === 0) continue;
        const ch = String.fromCharCode(0x2800 + mask);
        resolvePixelColor(rSum / lit, gSum / lit, bSum / lit, lumSum / lit, colorCtx, rgb);
        ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        ctx.fillText(ch, x0 + cellW * 0.5, y0 + cellH * 0.52, cellW * 1.1);
      }
    }
  },

  renderSvg(sourceData, width, height, rawSettings, _colorConfig, colorCtx) {
    const settings = rawSettings as unknown as BrailleEffectSettings;
    const cellSize = clamp(Math.round(Number(settings.cellSize ?? 10)), 6, 24);
    const threshold = clamp(Number(settings.threshold ?? 0.35), 0.05, 0.95);
    const invert = Boolean(settings.invert);

    const cellW = Math.max(4, Math.round(cellSize * 0.62));
    const cellH = cellSize;
    const cols = Math.max(1, Math.floor(width / cellW));
    const rows = Math.max(1, Math.floor(height / cellH));
    const offX = (width - cols * cellW) * 0.5;
    const offY = (height - rows * cellH) * 0.5;

    const src = sourceData.data;
    const rgb: [number, number, number] = [0, 0, 0];
    const els: string[] = [
      `<g font-family="JetBrains Mono, Segoe UI Symbol, monospace" font-size="${cellH}" text-anchor="middle">`,
    ];

    for (let r = 0; r < rows; r++) {
      const y0 = offY + r * cellH;
      const ty = (y0 + cellH * 0.82).toFixed(1);
      for (let c = 0; c < cols; c++) {
        const x0 = offX + c * cellW;
        let mask = 0;
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let lumSum = 0;
        let lit = 0;

        for (let dy = 0; dy < 4; dy++) {
          const py = clamp(Math.floor(y0 + ((dy + 0.5) / 4) * cellH), 0, height - 1);
          for (let dx = 0; dx < 2; dx++) {
            const px = clamp(Math.floor(x0 + ((dx + 0.5) / 2) * cellW), 0, width - 1);
            const idx = (py * width + px) * 4;
            if (src[idx + 3] < 16) continue;
            const lum = (0.299 * src[idx] + 0.587 * src[idx + 1] + 0.114 * src[idx + 2]) / 255;
            const active = invert ? lum < threshold : lum >= threshold;
            if (active) {
              mask |= BRAILLE_BITS[dy][dx];
              rSum += src[idx];
              gSum += src[idx + 1];
              bSum += src[idx + 2];
              lumSum += lum;
              lit++;
            }
          }
        }

        if (mask === 0 || lit === 0) continue;
        const ch = String.fromCharCode(0x2800 + mask);
        resolvePixelColor(rSum / lit, gSum / lit, bSum / lit, lumSum / lit, colorCtx, rgb);
        els.push(
          `<text x="${(x0 + cellW * 0.5).toFixed(1)}" y="${ty}" fill="${rgbToHex(rgb[0], rgb[1], rgb[2])}">${escapeXml(ch)}</text>`
        );
      }
    }

    els.push('</g>');
    return els.join('\n');
  },
};
