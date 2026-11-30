import { EffectType } from '../../types/studio';
import { asciiEffect } from './asciiEffect';
import { blockifyEffect } from './blockifyEffect';
import { brailleEffect } from './brailleEffect';
import { contourEffect } from './contourEffect';
import { crosshatchEffect } from './crosshatchEffect';
import { crtPhosphorEffect } from './crtPhosphorEffect';
import { ditheringEffect } from './ditheringEffect';
import { dotsEffect } from './dotsEffect';
import { edgeDetectionEffect } from './edgeDetectionEffect';
import { glitchSliceEffect } from './glitchSliceEffect';
import { halftoneEffect } from './halftoneEffect';
import { matrixRainEffect } from './matrixRainEffect';
import { noiseFieldEffect } from './noiseFieldEffect';
import { pixelSortEffect } from './pixelSortEffect';
import { stippleEffect } from './stippleEffect';
import { thermalEffect } from './thermalEffect';
import { thresholdEffect } from './thresholdEffect';
import { EffectProcessor } from './types';
import { vhsEffect } from './vhsEffect';
import { voronoiEffect } from './voronoiEffect';
import { waveLinesEffect } from './waveLinesEffect';

export const EFFECT_LIST: EffectProcessor[] = [
  asciiEffect,
  brailleEffect,
  ditheringEffect,
  halftoneEffect,
  crtPhosphorEffect,
  matrixRainEffect,
  dotsEffect,
  stippleEffect,
  contourEffect,
  pixelSortEffect,
  glitchSliceEffect,
  thermalEffect,
  blockifyEffect,
  thresholdEffect,
  edgeDetectionEffect,
  crosshatchEffect,
  waveLinesEffect,
  noiseFieldEffect,
  voronoiEffect,
  vhsEffect,
];

export const EFFECT_REGISTRY: Record<EffectType, EffectProcessor> = {
  ascii: asciiEffect,
  braille: brailleEffect,
  dithering: ditheringEffect,
  halftone: halftoneEffect,
  'crt-phosphor': crtPhosphorEffect,
  'matrix-rain': matrixRainEffect,
  dots: dotsEffect,
  stipple: stippleEffect,
  contour: contourEffect,
  'pixel-sort': pixelSortEffect,
  'glitch-slice': glitchSliceEffect,
  thermal: thermalEffect,
  blockify: blockifyEffect,
  threshold: thresholdEffect,
  'edge-detection': edgeDetectionEffect,
  crosshatch: crosshatchEffect,
  'wave-lines': waveLinesEffect,
  'noise-field': noiseFieldEffect,
  voronoi: voronoiEffect,
  vhs: vhsEffect,
};

export function getEffectProcessor(type: EffectType): EffectProcessor {
  return EFFECT_REGISTRY[type];
}

export function isLayerAnimated(
  type: EffectType,
  settings: Record<string, unknown>
): boolean {
  const proc = EFFECT_REGISTRY[type];
  return Boolean(proc.isAnimated?.(settings));
}
