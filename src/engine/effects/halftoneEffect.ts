import { HalftoneEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor, rgbToHex } from '../colorEngine';
import { EffectProcessor } from './types';

function drawHalftoneGrid(
  ctx: CanvasRenderingContext2D,
  data: Uint8ClampedArray,
  width: number,
  height: number,
  step: number,
  angleDeg: number,
  shape: 'circle' | 'diamond',
  channelMode: 'composite' | 'c' | 'm' | 'y' | 'k',
  colorCtx: Parameters<typeof resolvePixelColor>[4]
) {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const diag = Math.ceil(Math.hypot(width, height) * 0.55);
  const maxR = step * 0.52;
  const rgb: [number, number, number] = [0, 0, 0];

  for (let gy = -diag; gy <= diag; gy += step) {
    for (let gx = -diag; gx <= diag; gx += step) {
      const px = Math.round(cx + gx * cos - gy * sin);
      const py = Math.round(cy + gx * sin + gy * cos);
      if (px < 0 || px >= width || py < 0 || py >= height) continue;

      const idx = (py * width + px) * 4;
      if (data[idx + 3] < 16) continue;

      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      let radiusFactor = Math.sqrt(clamp(lum, 0, 1));
      let fill = '';

      if (channelMode === 'composite') {
        if (lum < 0.03) continue;
        resolvePixelColor(r, g, b, lum, colorCtx, rgb);
        fill = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
      } else {
        const rn = r / 255;
        const gn = g / 255;
        const bn = b / 255;
        const k = 1 - Math.max(rn, gn, bn);
        const invK = k < 0.999 ? 1 - k : 1;
        if (channelMode === 'c') {
          radiusFactor = Math.sqrt(clamp((1 - rn - k) / invK, 0, 1));
          fill = 'rgba(0, 229, 255, 0.78)';
        } else if (channelMode === 'm') {
          radiusFactor = Math.sqrt(clamp((1 - gn - k) / invK, 0, 1));
          fill = 'rgba(255, 42, 164, 0.78)';
        } else if (channelMode === 'y') {
          radiusFactor = Math.sqrt(clamp((1 - bn - k) / invK, 0, 1));
          fill = 'rgba(255, 232, 36, 0.78)';
        } else {
          radiusFactor = Math.sqrt(clamp(k * 0.7, 0, 1));
          fill = 'rgba(20, 20, 26, 0.7)';
        }
      }

      const radPx = maxR * radiusFactor;
      if (radPx < 0.6) continue;

      ctx.fillStyle = fill;
      ctx.beginPath();
      if (shape === 'diamond') {
        ctx.moveTo(px, py - radPx * 1.15);
        ctx.lineTo(px + radPx * 1.15, py);
        ctx.lineTo(px, py + radPx * 1.15);
        ctx.lineTo(px - radPx * 1.15, py);
        ctx.closePath();
      } else {
        ctx.arc(px, py, radPx, 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }
}

export const halftoneEffect: EffectProcessor = {
  id: 'halftone',
  name: 'Halftone',
  shortLabel: 'Halftone',
  category: 'Halftone & Dither',
  supportsVectorSvg: true,

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx }) {
    const settings = rawSettings as unknown as HalftoneEffectSettings;
    const step = clamp(Math.round(Number(settings.dotSize ?? 10)), 4, 24);
    const angle = Number(settings.angle ?? 45);
    const shape = settings.shape ?? 'circle';
    const cmykMode = Boolean(settings.cmykMode);

    if (cmykMode) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      drawHalftoneGrid(ctx, sourceData.data, width, height, step, 15, shape, 'c', colorCtx);
      drawHalftoneGrid(ctx, sourceData.data, width, height, step, 75, shape, 'm', colorCtx);
      drawHalftoneGrid(ctx, sourceData.data, width, height, step, 0, shape, 'y', colorCtx);
      ctx.globalCompositeOperation = 'source-over';
      drawHalftoneGrid(ctx, sourceData.data, width, height, step, 45, shape, 'k', colorCtx);
      ctx.restore();
    } else {
      drawHalftoneGrid(ctx, sourceData.data, width, height, step, angle, shape, 'composite', colorCtx);
    }
  },

  renderSvg(sourceData, width, height, rawSettings, _colorConfig, colorCtx) {
    const settings = rawSettings as unknown as HalftoneEffectSettings;
    const step = clamp(Math.round(Number(settings.dotSize ?? 10)), 4, 24);
    const rad = ((Number(settings.angle ?? 45)) * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const cx = width * 0.5;
    const cy = height * 0.5;
    const diag = Math.ceil(Math.hypot(width, height) * 0.55);
    const maxR = step * 0.52;
    const shape = settings.shape ?? 'circle';
    const rgb: [number, number, number] = [0, 0, 0];
    const els: string[] = ['<g>'];

    for (let gy = -diag; gy <= diag; gy += step) {
      for (let gx = -diag; gx <= diag; gx += step) {
        const px = Math.round(cx + gx * cos - gy * sin);
        const py = Math.round(cy + gx * sin + gy * cos);
        if (px < 0 || px >= width || py < 0 || py >= height) continue;
        const idx = (py * width + px) * 4;
        if (sourceData.data[idx + 3] < 16) continue;
        const lum = (0.299 * sourceData.data[idx] + 0.587 * sourceData.data[idx + 1] + 0.114 * sourceData.data[idx + 2]) / 255;
        if (lum < 0.03) continue;
        const r = maxR * Math.sqrt(lum);
        if (r < 0.6) continue;
        resolvePixelColor(sourceData.data[idx], sourceData.data[idx + 1], sourceData.data[idx + 2], lum, colorCtx, rgb);
        const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
        if (shape === 'diamond') {
          const d = (r * 1.15).toFixed(1);
          els.push(`<polygon points="${px},${py - Number(d)} ${px + Number(d)},${py} ${px},${py + Number(d)} ${px - Number(d)},${py}" fill="${hex}"/>`);
        } else {
          els.push(`<circle cx="${px}" cy="${py}" r="${r.toFixed(1)}" fill="${hex}"/>`);
        }
      }
    }
    els.push('</g>');
    return els.join('\n');
  },
};
