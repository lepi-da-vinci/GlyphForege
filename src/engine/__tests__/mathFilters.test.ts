import { describe, expect, it } from 'vitest';
import { FilterConfig, PaletteColorItem } from '../../types/studio';
import {
  applyPreProcessingFilters,
  computeGridDimensions,
  deterministicNoise,
  mapCellCharacter,
  parseImportedPaletteJson,
  prepareSortedPalette,
  quantizeCellColorIndex,
} from '../mathFilters';

const NEUTRAL_FILTERS: FilterConfig = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  vibrance: 0,
  highlights: 0,
  shadows: 0,
  blur: 0,
  sharpen: 0,
  noise: 0,
  noiseSeed: 42,
};

describe('Stage 1: Grid Dimensions', () => {
  it('maps depth 1 -> 24 cols and depth 64 -> 200 cols', () => {
    const min = computeGridDimensions(512, 676, 1);
    const max = computeGridDimensions(512, 676, 64);
    expect(min.cols).toBe(24);
    expect(max.cols).toBe(200);
    expect(min.rows).toBe(Math.round(24 * (676 / 512) * 0.6));
    expect(max.rows).toBe(Math.round(200 * (676 / 512) * 0.6));
  });

  it('clamps extreme depth values safely', () => {
    expect(computeGridDimensions(100, 100, -10).cols).toBe(24);
    expect(computeGridDimensions(100, 100, 999).cols).toBe(200);
  });
});

describe('Stage 2: Pre-Processing Filters', () => {
  it('preserves RGB and computes exact perceptual luminance with neutral filters', () => {
    const raw = new Uint8ClampedArray([255, 128, 0, 255]);
    const temp = new Float32Array(3);
    const out = new Float32Array(3);
    const lum = new Float32Array(1);

    applyPreProcessingFilters(raw, 1, 1, NEUTRAL_FILTERS, temp, out, lum);

    expect(out[0]).toBeCloseTo(1.0, 5);
    expect(out[1]).toBeCloseTo(128 / 255, 5);
    expect(out[2]).toBeCloseTo(0, 5);
    expect(lum[0]).toBeCloseTo(0.299 * 1 + 0.587 * (128 / 255), 5);
  });

  it('applies double-buffered Laplacian sharpen without edge crash', () => {
    // 3x3 image with bright center pixel
    const raw = new Uint8ClampedArray(9 * 4);
    raw.fill(255); // alpha
    for (let i = 0; i < 9; i++) {
      const val = i === 4 ? 180 : 80;
      raw[i * 4] = val;
      raw[i * 4 + 1] = val;
      raw[i * 4 + 2] = val;
    }
    const temp = new Float32Array(27);
    const out = new Float32Array(27);
    const lum = new Float32Array(9);

    applyPreProcessingFilters(
      raw,
      3,
      3,
      { ...NEUTRAL_FILTERS, sharpen: 50 },
      temp,
      out,
      lum
    );

    // Center pixel should be brighter than 180/255 due to positive Laplacian
    expect(out[4 * 3]).toBeGreaterThan(180 / 255);
    // Neighbor pixels should be darkened slightly
    expect(out[1 * 3]).toBeLessThan(80 / 255);
  });

  it('prevents negative saturation inversion when both saturation and vibrance are -100', () => {
    const raw = new Uint8ClampedArray([240, 40, 40, 255]);
    const temp = new Float32Array(3);
    const out = new Float32Array(3);
    const lum = new Float32Array(1);

    applyPreProcessingFilters(
      raw,
      1,
      1,
      { ...NEUTRAL_FILTERS, saturation: -100, vibrance: -100 },
      temp,
      out,
      lum
    );

    // Fully desaturated grayscale: R == G == B
    expect(out[0]).toBeCloseTo(out[1], 4);
    expect(out[1]).toBeCloseTo(out[2], 4);
  });

  it('generates deterministic spatial noise in [-0.5, 0.5]', () => {
    const a = deterministicNoise(12, 34, 7);
    const b = deterministicNoise(12, 34, 7);
    const c = deterministicNoise(13, 34, 7);
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toBeGreaterThanOrEqual(-0.5);
    expect(a).toBeLessThanOrEqual(0.5);
  });
});

describe('Stage 3: Character Mapping & Injection', () => {
  const chars = Array.from(' .:-=+*#%@');

  it('returns empty space for transparent or very dark pixels (Y < 0.04)', () => {
    expect(mapCellCharacter(0.03, 255, 0, 0, 10, chars, 0, [])).toBe(' ');
    expect(mapCellCharacter(0.8, 0, 0, 0, 10, chars, 0, [])).toBe(' ');
  });

  it('maps luminance with cyclic character offset', () => {
    expect(mapCellCharacter(1.0, 255, 0, 0, 10, chars, 0, [])).toBe('@');
    // Offset 5/10 shifts by half length (5) cyclically: (9 + 5) % 10 = 4 -> '='
    expect(mapCellCharacter(1.0, 255, 0, 0, 10, chars, 5, [])).toBe('=');
  });

  it('overrides foreground cells (Y >= 0.25) with injected string sequentially', () => {
    const inject = Array.from('@FORGE');
    expect(mapCellCharacter(0.15, 255, 0, 0, 10, chars, 0, inject)).not.toBe('@');
    expect(mapCellCharacter(0.5, 255, 0, 0, 10, chars, 0, inject)).toBe('@');
    expect(mapCellCharacter(0.5, 255, 1, 0, 10, chars, 0, inject)).toBe('F');
    expect(mapCellCharacter(0.5, 255, 2, 0, 10, chars, 0, inject)).toBe('O');
  });
});

describe('Stage 4: Palette Sorting & Quantization', () => {
  const rawPalette: PaletteColorItem[] = [
    { id: '1', hex: '#FFFFFF', locked: false },
    { id: '2', hex: '#101010', locked: false },
    { id: '3', hex: '#8C3B3B', locked: false },
    { id: '4', hex: '#00FF00', locked: false },
  ];

  it('takes first K colors and sorts ascending by luminance', () => {
    const sorted = prepareSortedPalette(rawPalette, 3);
    expect(sorted).toHaveLength(3);
    expect(sorted[0].hex).toBe('#101010');
    expect(sorted[1].hex).toBe('#8C3B3B');
    expect(sorted[2].hex).toBe('#FFFFFF');
  });

  it('quantizes accurately in both luminance and nearest-RGB modes', () => {
    const sorted = prepareSortedPalette(rawPalette, 4);
    expect(quantizeCellColorIndex(0.05, 10, 10, 10, sorted, 'luminance')).toBe(0);
    expect(quantizeCellColorIndex(0.99, 250, 250, 250, sorted, 'luminance')).toBe(3);

    const greenIdx = sorted.findIndex((c) => c.hex === '#00FF00');
    expect(quantizeCellColorIndex(0.5, 10, 240, 20, sorted, 'euclidean')).toBe(greenIdx);
  });

  it('validates imported palette JSON safely', () => {
    const valid = parseImportedPaletteJson('{"name":"Test","colors":["#fff","#8c3b3b","bad"]}');
    expect(valid.name).toBe('Test');
    expect(valid.colors).toEqual(['#FFFFFF', '#8C3B3B']);
    expect(() => parseImportedPaletteJson('{"colors":["invalid"]}')).toThrow();
  });
});
