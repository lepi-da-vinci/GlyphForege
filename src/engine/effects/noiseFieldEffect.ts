import { NoiseFieldEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor } from '../colorEngine';
import { EffectProcessor } from './types';

function hash2(ix: number, iy: number): number {
  let h = (ix * 374761393 + iy * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function valueNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);

  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);

  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, octaves: number): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    val += valueNoise2D(x * freq, y * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return val / norm;
}

export const noiseFieldEffect: EffectProcessor = {
  id: 'noise-field',
  name: 'Noise Field',
  shortLabel: 'Noise Warp',
  category: 'Glitch & Motion',
  isAnimated: (s) => Boolean(s.animate),

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx, timeMs }) {
    const settings = rawSettings as unknown as NoiseFieldEffectSettings;
    const freq = clamp(Number(settings.frequency ?? 0.02), 0.005, 0.08);
    const strength = clamp(Number(settings.strength ?? 28), 2, 80);
    const octaves = clamp(Math.round(Number(settings.octaves ?? 3)), 1, 4);
    const speed = clamp(Number(settings.speed ?? 1.0), 0.2, 3.0);
    const t = settings.animate ? timeMs * 0.0008 * speed : 0;

    const src = sourceData.data;
    const outImg = ctx.createImageData(width, height);
    const out = outImg.data;
    const rgb: [number, number, number] = [0, 0, 0];

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        // Curl-like dual offset vector field
        const nx = fbm(x * freq + t, y * freq + 17.3, octaves) * 2 - 1;
        const ny = fbm(x * freq + 53.7, y * freq - t, octaves) * 2 - 1;

        const sx = clamp(Math.round(x + nx * strength), 0, width - 1);
        const sy = clamp(Math.round(y + ny * strength), 0, height - 1);

        const si = (sy * width + sx) * 4;
        const di = (y * width + x) * 4;
        if (src[si + 3] < 16) continue;

        const lum = (0.299 * src[si] + 0.587 * src[si + 1] + 0.114 * src[si + 2]) / 255;
        resolvePixelColor(src[si], src[si + 1], src[si + 2], lum, colorCtx, rgb);
        out[di] = rgb[0];
        out[di + 1] = rgb[1];
        out[di + 2] = rgb[2];
        out[di + 3] = src[si + 3];
      }
    }

    ctx.putImageData(outImg, 0, 0);
  },
};
