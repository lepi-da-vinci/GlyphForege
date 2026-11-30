import { DitheringEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor } from '../colorEngine';
import { EffectProcessor } from './types';

const BAYER_4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const BAYER_8 = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];

export const ditheringEffect: EffectProcessor = {
  id: 'dithering',
  name: 'Dithering',
  shortLabel: 'Dither',
  category: 'Halftone & Dither',

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx }) {
    const settings = rawSettings as unknown as DitheringEffectSettings;
    const algorithm = settings.algorithm ?? 'bayer8';
    const levels = clamp(Math.round(Number(settings.levels ?? 4)), 2, 8);
    const scale = clamp(Math.round(Number(settings.scale ?? 2)), 1, 8);

    const sw = Math.max(1, Math.floor(width / scale));
    const sh = Math.max(1, Math.floor(height / scale));
    const src = sourceData.data;

    // Sample down to sw x sh working float buffer
    const buf = new Float32Array(sw * sh * 4);
    for (let y = 0; y < sh; y++) {
      const sy = Math.min(height - 1, Math.floor((y + 0.5) * scale));
      for (let x = 0; x < sw; x++) {
        const sx = Math.min(width - 1, Math.floor((x + 0.5) * scale));
        const si = (sy * width + sx) * 4;
        const di = (y * sw + x) * 4;
        buf[di] = src[si];
        buf[di + 1] = src[si + 1];
        buf[di + 2] = src[si + 2];
        buf[di + 3] = src[si + 3];
      }
    }

    const outImg = new ImageData(sw, sh);
    const out = outImg.data;
    const step = 255 / (levels - 1);
    const rgb: [number, number, number] = [0, 0, 0];

    if (algorithm === 'floyd-steinberg') {
      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          const i = (y * sw + x) * 4;
          const a = buf[i + 3];
          if (a < 16) continue;

          const oldR = clamp(buf[i], 0, 255);
          const oldG = clamp(buf[i + 1], 0, 255);
          const oldB = clamp(buf[i + 2], 0, 255);

          const newR = Math.round(oldR / step) * step;
          const newG = Math.round(oldG / step) * step;
          const newB = Math.round(oldB / step) * step;

          const errR = oldR - newR;
          const errG = oldG - newG;
          const errB = oldB - newB;

          const lum = (0.299 * newR + 0.587 * newG + 0.114 * newB) / 255;
          resolvePixelColor(newR, newG, newB, lum, colorCtx, rgb);
          out[i] = rgb[0];
          out[i + 1] = rgb[1];
          out[i + 2] = rgb[2];
          out[i + 3] = Math.round(a);

          const spread = (nx: number, ny: number, weight: number) => {
            if (nx < 0 || nx >= sw || ny >= sh) return;
            const ni = (ny * sw + nx) * 4;
            buf[ni] += errR * weight;
            buf[ni + 1] += errG * weight;
            buf[ni + 2] += errB * weight;
          };

          spread(x + 1, y, 7 / 16);
          spread(x - 1, y + 1, 3 / 16);
          spread(x, y + 1, 5 / 16);
          spread(x + 1, y + 1, 1 / 16);
        }
      }
    } else {
      const mat = algorithm === 'bayer4' ? BAYER_4 : BAYER_8;
      const matSize = algorithm === 'bayer4' ? 4 : 8;
      const denom = matSize * matSize;
      const spreadAmp = step * 0.9;

      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          const i = (y * sw + x) * 4;
          const a = buf[i + 3];
          if (a < 16) continue;

          const threshold = mat[y % matSize][x % matSize] / denom - 0.5;
          const qR = clamp(Math.round((buf[i] + threshold * spreadAmp) / step) * step, 0, 255);
          const qG = clamp(Math.round((buf[i + 1] + threshold * spreadAmp) / step) * step, 0, 255);
          const qB = clamp(Math.round((buf[i + 2] + threshold * spreadAmp) / step) * step, 0, 255);

          const lum = (0.299 * qR + 0.587 * qG + 0.114 * qB) / 255;
          resolvePixelColor(qR, qG, qB, lum, colorCtx, rgb);
          out[i] = rgb[0];
          out[i + 1] = rgb[1];
          out[i + 2] = rgb[2];
          out[i + 3] = Math.round(a);
        }
      }
    }

    const tmp = document.createElement('canvas');
    tmp.width = sw;
    tmp.height = sh;
    const tCtx = tmp.getContext('2d');
    if (!tCtx) return;
    tCtx.putImageData(outImg, 0, 0);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tmp, 0, 0, width, height);
    ctx.restore();
  },
};
