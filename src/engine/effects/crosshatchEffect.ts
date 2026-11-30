import { CrosshatchEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor, rgbToHex } from '../colorEngine';
import { EffectProcessor, sampleCellAverage } from './types';

export const crosshatchEffect: EffectProcessor = {
  id: 'crosshatch',
  name: 'Crosshatch',
  shortLabel: 'Crosshatch',
  category: 'Geometric & Ink',
  supportsVectorSvg: true,

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx }) {
    const settings = rawSettings as unknown as CrosshatchEffectSettings;
    const cell = clamp(Math.round(Number(settings.cellSize ?? 10)), 6, 24);
    const lineWidth = clamp(Number(settings.lineWidth ?? 1.2), 0.5, 3.0);
    const density = clamp(Number(settings.density ?? 1.0), 0.4, 1.8);

    const cols = Math.max(1, Math.floor(width / cell));
    const rows = Math.max(1, Math.floor(height / cell));
    const avg: [number, number, number, number] = [0, 0, 0, 0];
    const rgb: [number, number, number] = [0, 0, 0];

    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';

    const t1 = 0.14 / density;
    const t2 = 0.34 / density;
    const t3 = 0.56 / density;
    const t4 = 0.76 / density;

    for (let r = 0; r < rows; r++) {
      const y0 = r * cell;
      for (let c = 0; c < cols; c++) {
        const x0 = c * cell;
        sampleCellAverage(sourceData.data, width, height, x0, y0, x0 + cell, y0 + cell, avg);
        if (avg[3] < 16) continue;
        const lum = (0.299 * avg[0] + 0.587 * avg[1] + 0.114 * avg[2]) / 255;
        if (lum < 0.04) continue;

        resolvePixelColor(avg[0], avg[1], avg[2], lum, colorCtx, rgb);
        ctx.strokeStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        ctx.beginPath();

        // Layer progressive hatch strokes across 4 tiers: 45°, -45°, 0°, 90°
        if (lum >= t1) {
          ctx.moveTo(x0, y0 + cell);
          ctx.lineTo(x0 + cell, y0);
        }
        if (lum >= t2) {
          ctx.moveTo(x0, y0);
          ctx.lineTo(x0 + cell, y0 + cell);
        }
        if (lum >= t3) {
          ctx.moveTo(x0, y0 + cell * 0.5);
          ctx.lineTo(x0 + cell, y0 + cell * 0.5);
        }
        if (lum >= t4) {
          ctx.moveTo(x0 + cell * 0.5, y0);
          ctx.lineTo(x0 + cell * 0.5, y0 + cell);
        }
        ctx.stroke();
      }
    }
  },

  renderSvg(sourceData, width, height, rawSettings, _colorConfig, colorCtx) {
    const settings = rawSettings as unknown as CrosshatchEffectSettings;
    const cell = clamp(Math.round(Number(settings.cellSize ?? 10)), 6, 24);
    const lineWidth = clamp(Number(settings.lineWidth ?? 1.2), 0.5, 3.0);
    const density = clamp(Number(settings.density ?? 1.0), 0.4, 1.8);

    const cols = Math.max(1, Math.floor(width / cell));
    const rows = Math.max(1, Math.floor(height / cell));
    const avg: [number, number, number, number] = [0, 0, 0, 0];
    const rgb: [number, number, number] = [0, 0, 0];

    const t1 = 0.14 / density;
    const t2 = 0.34 / density;
    const t3 = 0.56 / density;
    const t4 = 0.76 / density;

    const els: string[] = [`<g stroke-width="${lineWidth}" stroke-linecap="round" fill="none">`];

    for (let r = 0; r < rows; r++) {
      const y0 = r * cell;
      for (let c = 0; c < cols; c++) {
        const x0 = c * cell;
        sampleCellAverage(sourceData.data, width, height, x0, y0, x0 + cell, y0 + cell, avg);
        if (avg[3] < 16) continue;
        const lum = (0.299 * avg[0] + 0.587 * avg[1] + 0.114 * avg[2]) / 255;
        if (lum < 0.04) continue;
        resolvePixelColor(avg[0], avg[1], avg[2], lum, colorCtx, rgb);
        const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);

        let d = '';
        if (lum >= t1) d += `M${x0} ${y0 + cell}L${x0 + cell} ${y0}`;
        if (lum >= t2) d += `M${x0} ${y0}L${x0 + cell} ${y0 + cell}`;
        if (lum >= t3) d += `M${x0} ${y0 + cell * 0.5}L${x0 + cell} ${y0 + cell * 0.5}`;
        if (lum >= t4) d += `M${x0 + cell * 0.5} ${y0}L${x0 + cell * 0.5} ${y0 + cell}`;
        if (d) {
          els.push(`<path d="${d}" stroke="${hex}"/>`);
        }
      }
    }

    els.push('</g>');
    return els.join('\n');
  },
};
