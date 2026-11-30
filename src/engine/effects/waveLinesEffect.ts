import { WaveLinesEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor, rgbToHex } from '../colorEngine';
import { EffectProcessor } from './types';

export const waveLinesEffect: EffectProcessor = {
  id: 'wave-lines',
  name: 'Wave Lines',
  shortLabel: 'Waves',
  category: 'Geometric & Ink',
  supportsVectorSvg: true,
  isAnimated: (s) => Boolean(s.animate),

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx, timeMs }) {
    const settings = rawSettings as unknown as WaveLinesEffectSettings;
    const lineSpacing = clamp(Math.round(Number(settings.lineSpacing ?? 10)), 4, 24);
    const amplitude = clamp(Number(settings.amplitude ?? 10), 1, 24);
    const frequency = clamp(Number(settings.frequency ?? 0.12), 0.02, 0.35);
    const baseWidth = clamp(Number(settings.lineWidth ?? 1.6), 0.5, 4.0);
    const phase = settings.animate ? timeMs * 0.005 : 0;

    const src = sourceData.data;
    const rgb: [number, number, number] = [0, 0, 0];
    const stepX = 3;

    ctx.lineCap = 'round';

    for (let y0 = lineSpacing * 0.5; y0 < height; y0 += lineSpacing) {
      const py = Math.min(height - 1, Math.floor(y0));
      let prevX = 0;
      let prevY = y0;

      for (let x = 0; x < width; x += stepX) {
        const idx = (py * width + x) * 4;
        const a = src[idx + 3];
        const r = src[idx];
        const g = src[idx + 1];
        const b = src[idx + 2];
        const lum = a < 16 ? 0 : (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        const yOff = amplitude * lum * Math.sin(frequency * x + phase + py * 0.02);
        const curY = y0 + yOff;

        if (x > 0 && lum >= 0.03) {
          resolvePixelColor(r, g, b, lum, colorCtx, rgb);
          ctx.strokeStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
          ctx.lineWidth = Math.max(0.4, baseWidth * (0.35 + lum * 0.95));
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(x, curY);
          ctx.stroke();
        }
        prevX = x;
        prevY = curY;
      }
    }
  },

  renderSvg(sourceData, width, height, rawSettings, _colorConfig, colorCtx) {
    const settings = rawSettings as unknown as WaveLinesEffectSettings;
    const lineSpacing = clamp(Math.round(Number(settings.lineSpacing ?? 10)), 4, 24);
    const amplitude = clamp(Number(settings.amplitude ?? 10), 1, 24);
    const frequency = clamp(Number(settings.frequency ?? 0.12), 0.02, 0.35);
    const baseWidth = clamp(Number(settings.lineWidth ?? 1.6), 0.5, 4.0);
    const src = sourceData.data;
    const rgb: [number, number, number] = [0, 0, 0];
    const stepX = 4;

    const els: string[] = [`<g fill="none" stroke-linecap="round" stroke-width="${baseWidth.toFixed(1)}">`];

    for (let y0 = lineSpacing * 0.5; y0 < height; y0 += lineSpacing) {
      const py = Math.min(height - 1, Math.floor(y0));
      let d = '';
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let lumSum = 0;
      let cnt = 0;

      for (let x = 0; x < width; x += stepX) {
        const idx = (py * width + x) * 4;
        const a = src[idx + 3];
        const lum = a < 16 ? 0 : (0.299 * src[idx] + 0.587 * src[idx + 1] + 0.114 * src[idx + 2]) / 255;
        const curY = y0 + amplitude * lum * Math.sin(frequency * x + py * 0.02);
        d += x === 0 ? `M0 ${curY.toFixed(1)}` : ` L${x} ${curY.toFixed(1)}`;
        if (lum > 0.05) {
          rSum += src[idx];
          gSum += src[idx + 1];
          bSum += src[idx + 2];
          lumSum += lum;
          cnt++;
        }
      }

      if (cnt > 0) {
        resolvePixelColor(rSum / cnt, gSum / cnt, bSum / cnt, lumSum / cnt, colorCtx, rgb);
        els.push(`<path d="${d}" stroke="${rgbToHex(rgb[0], rgb[1], rgb[2])}"/>`);
      }
    }

    els.push('</g>');
    return els.join('\n');
  },
};
