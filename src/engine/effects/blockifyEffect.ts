import { BlockifyEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor, rgbToHex } from '../colorEngine';
import { EffectProcessor, sampleCellAverage } from './types';

export const blockifyEffect: EffectProcessor = {
  id: 'blockify',
  name: 'Blockify',
  shortLabel: 'Blockify',
  category: 'Geometric & Ink',
  supportsVectorSvg: true,

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx }) {
    const settings = rawSettings as unknown as BlockifyEffectSettings;
    const bw = clamp(Math.round(Number(settings.blockWidth ?? 14)), 4, 64);
    const bh = clamp(Math.round(Number(settings.blockHeight ?? 14)), 4, 64);
    const gap = clamp(Number(settings.gap ?? 2), 0, 12);
    const radius = clamp(Number(settings.cornerRadius ?? 2), 0, Math.min(bw, bh) * 0.5);

    const stepX = bw + gap;
    const stepY = bh + gap;
    const cols = Math.max(1, Math.floor(width / stepX));
    const rows = Math.max(1, Math.floor(height / stepY));
    const offX = (width - cols * stepX + gap) * 0.5;
    const offY = (height - rows * stepY + gap) * 0.5;

    const avg: [number, number, number, number] = [0, 0, 0, 0];
    const rgb: [number, number, number] = [0, 0, 0];

    for (let r = 0; r < rows; r++) {
      const y0 = offY + r * stepY;
      for (let c = 0; c < cols; c++) {
        const x0 = offX + c * stepX;
        sampleCellAverage(sourceData.data, width, height, x0, y0, x0 + bw, y0 + bh, avg);
        if (avg[3] < 16) continue;
        const lum = (0.299 * avg[0] + 0.587 * avg[1] + 0.114 * avg[2]) / 255;
        resolvePixelColor(avg[0], avg[1], avg[2], lum, colorCtx, rgb);

        ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        if (radius > 0.2) {
          ctx.beginPath();
          ctx.roundRect(x0, y0, bw, bh, radius);
          ctx.fill();
        } else {
          ctx.fillRect(x0, y0, bw, bh);
        }
      }
    }
  },

  renderSvg(sourceData, width, height, rawSettings, _colorConfig, colorCtx) {
    const settings = rawSettings as unknown as BlockifyEffectSettings;
    const bw = clamp(Math.round(Number(settings.blockWidth ?? 14)), 4, 64);
    const bh = clamp(Math.round(Number(settings.blockHeight ?? 14)), 4, 64);
    const gap = clamp(Number(settings.gap ?? 2), 0, 12);
    const radius = clamp(Number(settings.cornerRadius ?? 2), 0, Math.min(bw, bh) * 0.5);

    const stepX = bw + gap;
    const stepY = bh + gap;
    const cols = Math.max(1, Math.floor(width / stepX));
    const rows = Math.max(1, Math.floor(height / stepY));
    const offX = (width - cols * stepX + gap) * 0.5;
    const offY = (height - rows * stepY + gap) * 0.5;

    const avg: [number, number, number, number] = [0, 0, 0, 0];
    const rgb: [number, number, number] = [0, 0, 0];
    const els: string[] = ['<g>'];

    for (let r = 0; r < rows; r++) {
      const y0 = offY + r * stepY;
      for (let c = 0; c < cols; c++) {
        const x0 = offX + c * stepX;
        sampleCellAverage(sourceData.data, width, height, x0, y0, x0 + bw, y0 + bh, avg);
        if (avg[3] < 16) continue;
        const lum = (0.299 * avg[0] + 0.587 * avg[1] + 0.114 * avg[2]) / 255;
        resolvePixelColor(avg[0], avg[1], avg[2], lum, colorCtx, rgb);
        const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
        const rx = radius > 0.2 ? ` rx="${radius.toFixed(1)}"` : '';
        els.push(`<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${bw}" height="${bh}"${rx} fill="${hex}"/>`);
      }
    }

    els.push('</g>');
    return els.join('\n');
  },
};
