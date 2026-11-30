import { describe, expect, it } from 'vitest';
import {
  buildDocumentFromPreset,
  createDefaultColorConfig,
  DEFAULT_ADJUSTMENTS,
  getDefaultEffectSettings,
  STUDIO_PRESETS,
} from '../../constants/presets';
import {
  parseImportedPaletteJson,
  prepareColorContext,
  resolvePixelColor,
} from '../colorEngine';
import { EFFECT_LIST, EFFECT_REGISTRY, isLayerAnimated } from '../effects';
import {
  applyAdjustmentsToRgba,
  deterministicNoise,
  rotateHueRgb,
} from '../imageAdjustments';

describe('GlyphForge v2.0 Color Engine (5 Color Modes)', () => {
  it('supports Original Color mode with Intensity boost', () => {
    const cfg = createDefaultColorConfig({ mode: 'original', intensity: 1.5 });
    const ctx = prepareColorContext(cfg);
    const out: [number, number, number] = [0, 0, 0];

    resolvePixelColor(100, 120, 200, 0.5, ctx, out);
    expect(out).toEqual([150, 180, 255]);
  });

  it('supports Inverted Original mode', () => {
    const cfg = createDefaultColorConfig({ mode: 'inverted', intensity: 1.0 });
    const ctx = prepareColorContext(cfg);
    const out: [number, number, number] = [0, 0, 0];

    resolvePixelColor(200, 55, 0, 0.4, ctx, out);
    expect(out).toEqual([55, 200, 255]);
  });

  it('supports Monochrome custom tint modulated by luminance * intensity', () => {
    const cfg = createDefaultColorConfig({
      mode: 'monochrome',
      tintColor: '#00FF66',
      intensity: 1.0,
    });
    const ctx = prepareColorContext(cfg);
    const out: [number, number, number] = [0, 0, 0];

    resolvePixelColor(128, 128, 128, 0.5, ctx, out);
    expect(out[0]).toBe(0);
    expect(out[1]).toBe(128);
    expect(out[2]).toBe(51);
  });

  it('supports Duotone linear interpolation between shadow and highlight', () => {
    const cfg = createDefaultColorConfig({
      mode: 'duotone',
      duotoneShadow: '#000000',
      duotoneHighlight: '#FF8000',
      intensity: 1.0,
    });
    const ctx = prepareColorContext(cfg);
    const out: [number, number, number] = [0, 0, 0];

    resolvePixelColor(128, 128, 128, 0.5, ctx, out);
    expect(out).toEqual([128, 64, 0]);
  });

  it('supports Palette luminance and Euclidean matching', () => {
    const cfg = createDefaultColorConfig({
      mode: 'palette',
      intensity: 1.0,
      quantizeMode: 'euclidean',
      colors: [
        { id: '1', hex: '#FF0000', locked: false },
        { id: '2', hex: '#00FF00', locked: false },
        { id: '3', hex: '#0000FF', locked: false },
      ],
      colorDepth: 3,
    });
    const ctx = prepareColorContext(cfg);
    const out: [number, number, number] = [0, 0, 0];

    resolvePixelColor(10, 245, 20, 0.5, ctx, out);
    expect(out).toEqual([0, 255, 0]);
  });

  it('validates imported palette JSON safely', () => {
    const valid = parseImportedPaletteJson('{"name":"Cyber","colors":["#0f0","#FF00AA"]}');
    expect(valid.colors).toEqual(['#00FF00', '#FF00AA']);
    expect(() => parseImportedPaletteJson('{"colors":["nope"]}')).toThrow();
  });
});

describe('GlyphForge v2.0 Image Adjustments', () => {
  it('rotates pure red by +120 degrees into pure green', () => {
    const out: [number, number, number] = [0, 0, 0];
    rotateHueRgb(1, 0, 0, 120, out);
    expect(out[0]).toBeCloseTo(0, 4);
    expect(out[1]).toBeCloseTo(1, 4);
    expect(out[2]).toBeCloseTo(0, 4);
  });

  it('applies Gamma correction C^(1/gamma) accurately', () => {
    const src = new Uint8ClampedArray([128, 128, 128, 255]);
    const out = applyAdjustmentsToRgba(src, 1, 1, {
      ...DEFAULT_ADJUSTMENTS,
      gamma: 2.0,
    });
    // (128/255)^0.5 * 255 ≈ 180.6
    expect(out[0]).toBeGreaterThan(175);
    expect(out[0]).toBeLessThan(185);
  });

  it('produces deterministic spatial noise', () => {
    expect(deterministicNoise(5, 9, 42)).toBe(deterministicNoise(5, 9, 42));
    expect(deterministicNoise(5, 9, 42)).not.toBe(deterministicNoise(6, 9, 42));
  });
});

describe('GlyphForge v2.0 Effects Registry & Multi-Layer Presets', () => {
  it('registers all 20 effects with valid default settings', () => {
    expect(EFFECT_LIST).toHaveLength(20);
    for (const fx of EFFECT_LIST) {
      expect(EFFECT_REGISTRY[fx.id]).toBe(fx);
      const defaults = getDefaultEffectSettings(fx.id);
      expect(defaults).toBeTruthy();
    }
  });

  it('detects animated vs static effects accurately', () => {
    expect(isLayerAnimated('matrix-rain', {})).toBe(true);
    expect(isLayerAnimated('vhs', {})).toBe(true);
    expect(isLayerAnimated('ascii', {})).toBe(false);
    expect(isLayerAnimated('noise-field', { animate: false })).toBe(false);
    expect(isLayerAnimated('noise-field', { animate: true })).toBe(true);
  });

  it('builds the 2-layer Viral ASCII Block Blend preset with Screen blending', () => {
    const viral = STUDIO_PRESETS.find((p) => p.id === 'viral-ascii-block-blend');
    expect(viral).toBeDefined();
    const doc = buildDocumentFromPreset(viral!);
    expect(doc.layers).toHaveLength(2);
    expect(doc.layers[0].effectType).toBe('ascii');
    expect(doc.layers[0].effectSettings.charSetId).toBe('DETAILED');
    expect(doc.layers[0].colorConfig.mode).toBe('original');
    expect(doc.layers[1].effectType).toBe('ascii');
    expect(doc.layers[1].effectSettings.charSetId).toBe('BLOCKS');
    expect(doc.layers[1].blendMode).toBe('screen');
    expect(doc.postProcess.bloom).toBe(25);
  });
});
