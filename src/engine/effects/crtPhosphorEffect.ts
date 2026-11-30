import { CrtPhosphorEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor } from '../colorEngine';
import { EffectProcessor, sampleCellAverage } from './types';

/**
 * Simulates physical Sony Trinitron / CRT RGB phosphor sub-pixel triads
 * (Aperture Grille, Slot Mask, or Shadow Dots).
 */
export const crtPhosphorEffect: EffectProcessor = {
  id: 'crt-phosphor',
  name: 'CRT Phosphor',
  shortLabel: 'CRT RGB',
  category: 'Halftone & Dither',

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx }) {
    const settings = rawSettings as unknown as CrtPhosphorEffectSettings;
    const triadSize = clamp(Math.round(Number(settings.triadSize ?? 9)), 6, 24);
    const maskStyle = settings.maskStyle ?? 'aperture';
    const boost = clamp(Number(settings.phosphorBoost ?? 1.25), 0.6, 2.2);

    const cellW = triadSize;
    const cellH = maskStyle === 'aperture' ? Math.max(4, Math.round(triadSize * 0.7)) : triadSize;
    const cols = Math.max(1, Math.floor(width / cellW));
    const rows = Math.max(1, Math.floor(height / cellH));

    const avg: [number, number, number, number] = [0, 0, 0, 0];
    const rgb: [number, number, number] = [0, 0, 0];

    const subW = Math.max(1, (cellW - 1.5) / 3);
    const subH = Math.max(2, cellH - 1.5);

    for (let r = 0; r < rows; r++) {
      const y0 = r * cellH;
      for (let c = 0; c < cols; c++) {
        const staggerY = maskStyle === 'slot' && c % 2 === 1 ? cellH * 0.5 : 0;
        const x0 = c * cellW;
        const sy = Math.min(height - 1, y0 + staggerY);

        sampleCellAverage(sourceData.data, width, height, x0, sy, x0 + cellW, sy + cellH, avg);
        if (avg[3] < 16) continue;

        const lum = (0.299 * avg[0] + 0.587 * avg[1] + 0.114 * avg[2]) / 255;
        if (lum < 0.02) continue;

        resolvePixelColor(avg[0], avg[1], avg[2], lum, colorCtx, rgb);
        const rr = clamp(Math.round(rgb[0] * boost), 0, 255);
        const gg = clamp(Math.round(rgb[1] * boost), 0, 255);
        const bb = clamp(Math.round(rgb[2] * boost), 0, 255);

        if (maskStyle === 'shadow') {
          const rad = Math.max(1, subW * 0.48);
          const cy = y0 + cellH * 0.5;
          ctx.fillStyle = `rgb(${rr},0,0)`;
          ctx.beginPath();
          ctx.arc(x0 + subW * 0.5, cy, rad, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgb(0,${gg},0)`;
          ctx.beginPath();
          ctx.arc(x0 + subW * 1.5 + 0.5, cy, rad, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgb(0,0,${bb})`;
          ctx.beginPath();
          ctx.arc(x0 + subW * 2.5 + 1, cy, rad, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const py = y0 + staggerY;
          ctx.fillStyle = `rgb(${rr},0,0)`;
          ctx.fillRect(x0, py, subW, subH);

          ctx.fillStyle = `rgb(0,${gg},0)`;
          ctx.fillRect(x0 + subW + 0.5, py, subW, subH);

          ctx.fillStyle = `rgb(0,0,${bb})`;
          ctx.fillRect(x0 + subW * 2 + 1, py, subW, subH);
        }
      }
    }
  },
};
