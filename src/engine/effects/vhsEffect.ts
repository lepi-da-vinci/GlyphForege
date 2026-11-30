import { VhsEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor } from '../colorEngine';
import { deterministicNoise } from '../imageAdjustments';
import { EffectProcessor } from './types';

export const vhsEffect: EffectProcessor = {
  id: 'vhs',
  name: 'VHS',
  shortLabel: 'VHS',
  category: 'Glitch & Motion',
  isAnimated: () => true,

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx, timeMs }) {
    const settings = rawSettings as unknown as VhsEffectSettings;
    const chromaShift = clamp(Math.round(Number(settings.chromaticShift ?? 6)), 0, 24);
    const jitter = clamp(Number(settings.jitter ?? 10), 0, 30);
    const scanlineInt = clamp(Number(settings.scanlineIntensity ?? 45), 0, 100) / 100;
    const tapeNoise = clamp(Number(settings.tapeNoise ?? 28), 0, 100) / 100;

    const src = sourceData.data;
    const outImg = ctx.createImageData(width, height);
    const out = outImg.data;
    const rgb: [number, number, number] = [0, 0, 0];

    const frameSeed = Math.floor(timeMs / 45);
    const tearCenter = ((timeMs * 0.11) % (height + 120)) - 60;
    const tearHeight = 22 + jitter * 1.1;

    for (let y = 0; y < height; y++) {
      // Animated tracking tear band + subtle per-line horizontal sync jitter
      const distTear = Math.abs(y - tearCenter);
      let lineShift = Math.round(
        Math.sin(y * 0.08 + timeMs * 0.012) * (jitter * 0.25)
      );
      if (distTear < tearHeight) {
        const factor = 1 - distTear / tearHeight;
        lineShift += Math.round(
          Math.sin(y * 0.45 + timeMs * 0.05) * jitter * 1.45 * factor
        );
      }

      const scanDim = y % 3 === 0 ? 1 - scanlineInt * 0.45 : 1;
      const rowOff = y * width;

      for (let x = 0; x < width; x++) {
        const baseX = x + lineShift;
        const xR = clamp(baseX + chromaShift, 0, width - 1);
        const xG = clamp(baseX, 0, width - 1);
        const xB = clamp(baseX - chromaShift, 0, width - 1);

        const iR = (rowOff + xR) * 4;
        const iG = (rowOff + xG) * 4;
        const iB = (rowOff + xB) * 4;
        const a = src[iG + 3];
        if (a < 16) continue;

        let r = src[iR] * scanDim;
        let g = src[iG + 1] * scanDim;
        let b = src[iB + 2] * scanDim;

        if (tapeNoise > 0) {
          const grain = deterministicNoise(x, y, frameSeed) * tapeNoise * 95;
          // Occasional white horizontal analog snow specks inside tear band
          const snow =
            distTear < tearHeight * 0.45 && deterministicNoise(x >> 2, y, frameSeed + 9) > 0.44
              ? 140 * tapeNoise
              : 0;
          r = clamp(r + grain + snow, 0, 255);
          g = clamp(g + grain + snow, 0, 255);
          b = clamp(b + grain + snow, 0, 255);
        }

        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        resolvePixelColor(r, g, b, lum, colorCtx, rgb);

        const di = (rowOff + x) * 4;
        out[di] = rgb[0];
        out[di + 1] = rgb[1];
        out[di + 2] = rgb[2];
        out[di + 3] = a;
      }
    }

    ctx.putImageData(outImg, 0, 0);
  },
};
