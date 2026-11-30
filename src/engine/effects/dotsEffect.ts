import { DotsEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor, rgbToHex } from '../colorEngine';
import { EffectProcessor, sampleCellAverage } from './types';

export const dotsEffect: EffectProcessor = {
  id: 'dots',
  name: 'Dots',
  shortLabel: 'Dots',
  category: 'Halftone & Dither',
  supportsVectorSvg: true,

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx }) {
    const settings = rawSettings as unknown as DotsEffectSettings;
    const dotScale = clamp(Math.round(Number(settings.dotScale ?? 10)), 4, 28);
    const spacing = clamp(Number(settings.spacing ?? 2), 0, 12);
    const minRadius = clamp(Number(settings.minRadius ?? 0.08), 0, 0.5);
    const opacityScaling = Boolean(settings.opacityScaling);

    const step = dotScale + spacing;
    const cols = Math.max(1, Math.floor(width / step));
    const rows = Math.max(1, Math.floor(height / step));
    const offX = (width - cols * step) * 0.5;
    const offY = (height - rows * step) * 0.5;
    const maxR = dotScale * 0.48;

    const avg: [number, number, number, number] = [0, 0, 0, 0];
    const rgb: [number, number, number] = [0, 0, 0];

    for (let r = 0; r < rows; r++) {
      const y0 = offY + r * step;
      const cy = y0 + step * 0.5;
      for (let c = 0; c < cols; c++) {
        const x0 = offX + c * step;
        sampleCellAverage(sourceData.data, width, height, x0, y0, x0 + step, y0 + step, avg);
        if (avg[3] < 16) continue;
        const lum = (0.299 * avg[0] + 0.587 * avg[1] + 0.114 * avg[2]) / 255;
        if (lum < 0.03) continue;

        resolvePixelColor(avg[0], avg[1], avg[2], lum, colorCtx, rgb);
        const radius = maxR * (minRadius + (1 - minRadius) * lum);
        if (radius < 0.5) continue;

        ctx.fillStyle = opacityScaling
          ? `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamp(lum, 0.15, 1).toFixed(2)})`
          : `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        ctx.beginPath();
        ctx.arc(x0 + step * 0.5, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },

  renderSvg(sourceData, width, height, rawSettings, _colorConfig, colorCtx) {
    const settings = rawSettings as unknown as DotsEffectSettings;
    const dotScale = clamp(Math.round(Number(settings.dotScale ?? 10)), 4, 28);
    const spacing = clamp(Number(settings.spacing ?? 2), 0, 12);
    const minRadius = clamp(Number(settings.minRadius ?? 0.08), 0, 0.5);
    const opacityScaling = Boolean(settings.opacityScaling);

    const step = dotScale + spacing;
    const cols = Math.max(1, Math.floor(width / step));
    const rows = Math.max(1, Math.floor(height / step));
    const offX = (width - cols * step) * 0.5;
    const offY = (height - rows * step) * 0.5;
    const maxR = dotScale * 0.48;

    const avg: [number, number, number, number] = [0, 0, 0, 0];
    const rgb: [number, number, number] = [0, 0, 0];
    const els: string[] = ['<g>'];

    for (let r = 0; r < rows; r++) {
      const y0 = offY + r * step;
      const cy = (y0 + step * 0.5).toFixed(1);
      for (let c = 0; c < cols; c++) {
        const x0 = offX + c * step;
        sampleCellAverage(sourceData.data, width, height, x0, y0, x0 + step, y0 + step, avg);
        if (avg[3] < 16) continue;
        const lum = (0.299 * avg[0] + 0.587 * avg[1] + 0.114 * avg[2]) / 255;
        if (lum < 0.03) continue;
        const radius = maxR * (minRadius + (1 - minRadius) * lum);
        if (radius < 0.5) continue;
        resolvePixelColor(avg[0], avg[1], avg[2], lum, colorCtx, rgb);
        const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
        const op = opacityScaling ? ` fill-opacity="${clamp(lum, 0.15, 1).toFixed(2)}"` : '';
        els.push(`<circle cx="${(x0 + step * 0.5).toFixed(1)}" cy="${cy}" r="${radius.toFixed(1)}" fill="${hex}"${op}/>`);
      }
    }

    els.push('</g>');
    return els.join('\n');
  },
};
