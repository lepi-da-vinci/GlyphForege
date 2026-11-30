import { ThermalEffectSettings } from '../../types/studio';
import { clamp } from '../colorEngine';
import { EffectProcessor } from './types';

type ColorStop = [number, number, number, number]; // [t, r, g, b]

const THERMAL_MAPS: Record<ThermalEffectSettings['palette'], ColorStop[]> = {
  ironbow: [
    [0.0, 4, 2, 18],
    [0.2, 48, 12, 110],
    [0.45, 168, 28, 116],
    [0.68, 240, 102, 34],
    [0.86, 255, 212, 58],
    [1.0, 255, 255, 244],
  ],
  predator: [
    [0.0, 4, 6, 40],
    [0.22, 0, 56, 196],
    [0.45, 0, 218, 165],
    [0.66, 248, 240, 28],
    [0.84, 255, 62, 18],
    [1.0, 255, 252, 245],
  ],
  arctic: [
    [0.0, 5, 12, 24],
    [0.25, 16, 62, 128],
    [0.52, 58, 178, 224],
    [0.78, 185, 242, 255],
    [1.0, 255, 255, 255],
  ],
  toxic: [
    [0.0, 4, 10, 6],
    [0.25, 14, 72, 34],
    [0.55, 68, 214, 58],
    [0.8, 212, 255, 42],
    [1.0, 255, 255, 232],
  ],
};

function sampleThermalGradient(
  stops: ColorStop[],
  t: number,
  out: [number, number, number]
): void {
  const x = clamp(t, 0, 1);
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (x >= a[0] && x <= b[0]) {
      const f = (x - a[0]) / Math.max(0.0001, b[0] - a[0]);
      out[0] = Math.round(a[1] + (b[1] - a[1]) * f);
      out[1] = Math.round(a[2] + (b[2] - a[2]) * f);
      out[2] = Math.round(a[3] + (b[3] - a[3]) * f);
      return;
    }
  }
  const last = stops[stops.length - 1];
  out[0] = last[1];
  out[1] = last[2];
  out[2] = last[3];
}

export const thermalEffect: EffectProcessor = {
  id: 'thermal',
  name: 'Thermal',
  shortLabel: 'Thermal',
  category: 'Glitch & Motion',

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx }) {
    const settings = rawSettings as unknown as ThermalEffectSettings;
    const paletteKey = settings.palette ?? 'ironbow';
    const sensitivity = clamp(Number(settings.sensitivity ?? 1.15), 0.4, 2.5);
    const contourLines = Boolean(settings.contourLines);
    const invertHeat = Boolean(settings.invertHeat);

    const stops = THERMAL_MAPS[paletteKey] ?? THERMAL_MAPS.ironbow;
    const src = sourceData.data;
    const outImg = ctx.createImageData(width, height);
    const out = outImg.data;
    const rgb: [number, number, number] = [0, 0, 0];
    const bands = contourLines ? new Uint8Array(width * height) : null;

    for (let i = 0; i < width * height; i++) {
      const p4 = i * 4;
      if (src[p4 + 3] < 16) continue;
      let lum = (0.299 * src[p4] + 0.587 * src[p4 + 1] + 0.114 * src[p4 + 2]) / 255;
      if (invertHeat) lum = 1 - lum;
      const heat = clamp(lum * sensitivity * colorCtx.intensity, 0, 1);

      if (bands) bands[i] = Math.min(9, Math.floor(heat * 10));

      sampleThermalGradient(stops, heat, rgb);
      out[p4] = rgb[0];
      out[p4 + 1] = rgb[1];
      out[p4 + 2] = rgb[2];
      out[p4 + 3] = src[p4 + 3];
    }

    if (bands) {
      for (let y = 0; y < height - 1; y++) {
        const rowOff = y * width;
        for (let x = 0; x < width - 1; x++) {
          const idx = rowOff + x;
          if (bands[idx] !== bands[idx + 1] || bands[idx] !== bands[idx + width]) {
            const p4 = idx * 4;
            if (out[p4 + 3] < 16) continue;
            out[p4] = Math.min(255, out[p4] + 55);
            out[p4 + 1] = Math.min(255, out[p4 + 1] + 55);
            out[p4 + 2] = Math.min(255, out[p4 + 2] + 55);
          }
        }
      }
    }

    ctx.putImageData(outImg, 0, 0);
  },
};
