import { EdgeDetectionEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor } from '../colorEngine';
import { EffectProcessor } from './types';

export const edgeDetectionEffect: EffectProcessor = {
  id: 'edge-detection',
  name: 'Edge Detection',
  shortLabel: 'Sobel Edge',
  category: 'Geometric & Ink',

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx }) {
    const settings = rawSettings as unknown as EdgeDetectionEffectSettings;
    const threshold = clamp(Number(settings.threshold ?? 32), 5, 180);
    const strength = clamp(Number(settings.strength ?? 1.5), 0.5, 3.0);
    const invertBg = Boolean(settings.invertBg);

    const src = sourceData.data;
    const lumBuf = new Float32Array(width * height);
    for (let i = 0; i < width * height; i++) {
      const p4 = i * 4;
      lumBuf[i] = 0.299 * src[p4] + 0.587 * src[p4 + 1] + 0.114 * src[p4 + 2];
    }

    const outImg = ctx.createImageData(width, height);
    const out = outImg.data;
    const rgb: [number, number, number] = [0, 0, 0];

    for (let y = 1; y < height - 1; y++) {
      const rowU = (y - 1) * width;
      const rowC = y * width;
      const rowD = (y + 1) * width;
      for (let x = 1; x < width - 1; x++) {
        const tl = lumBuf[rowU + x - 1];
        const tc = lumBuf[rowU + x];
        const tr = lumBuf[rowU + x + 1];
        const ml = lumBuf[rowC + x - 1];
        const mr = lumBuf[rowC + x + 1];
        const bl = lumBuf[rowD + x - 1];
        const bc = lumBuf[rowD + x];
        const br = lumBuf[rowD + x + 1];

        const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
        const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
        const mag = Math.sqrt(gx * gx + gy * gy) * strength;

        const p4 = (rowC + x) * 4;
        if (src[p4 + 3] < 16) continue;

        if (mag > threshold) {
          const edgeLum = clamp((mag - threshold) / (255 - threshold * 0.5), 0.15, 1);
          resolvePixelColor(src[p4], src[p4 + 1], src[p4 + 2], edgeLum, colorCtx, rgb);
          out[p4] = invertBg ? 255 - rgb[0] : rgb[0];
          out[p4 + 1] = invertBg ? 255 - rgb[1] : rgb[1];
          out[p4 + 2] = invertBg ? 255 - rgb[2] : rgb[2];
          out[p4 + 3] = Math.round(clamp(edgeLum * 255, 60, 255));
        } else if (invertBg) {
          out[p4] = 245;
          out[p4 + 1] = 242;
          out[p4 + 2] = 236;
          out[p4 + 3] = 255;
        }
      }
    }

    ctx.putImageData(outImg, 0, 0);
  },
};
