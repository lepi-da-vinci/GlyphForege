import {
  AdjustmentConfig,
  BlendMode,
  CanvasConfig,
  ColorConfig,
  EffectLayer,
  EffectSettingsMap,
  EffectType,
  LayerTransform,
  PaletteCategoryId,
  PaletteColorItem,
  PalettePreset,
  PostProcessConfig,
  StudioDocument,
  StudioPresetDefinition,
} from '../types/studio';

export const DEFAULT_LAYER_TRANSFORM: LayerTransform = {
  offsetX: 0,
  offsetY: 0,
  scale: 100,
  rotation: 0,
  fit: 'contain',
};

export const BLEND_MODE_OPTIONS: { value: BlendMode; label: string }[] = [
  { value: 'source-over', label: 'Normal' },
  { value: 'lighten', label: 'Lighten' },
  { value: 'screen', label: 'Screen' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'color-dodge', label: 'Color Dodge' },
  { value: 'hard-light', label: 'Hard Light' },
  { value: 'difference', label: 'Difference' },
];

export const PALETTE_CATEGORIES: PaletteCategoryId[] = [
  'Gothic',
  'Cyber',
  'Pastel',
  'Monochrome',
  'Editorial',
];

export const COLOR_PALETTES: PalettePreset[] = [
  {
    category: 'Gothic',
    name: 'Bone & Reliquary',
    colors: ['#26181A', '#5E2E30', '#8C3B3B', '#B87C68', '#E2C9AE', '#FAF2E6'],
  },
  {
    category: 'Gothic',
    name: 'Crimson Catacomb',
    colors: ['#1E0F14', '#4B1622', '#8C2332', '#C9444B', '#E88A7C', '#F7DFCE'],
  },
  {
    category: 'Gothic',
    name: 'Violet Knight',
    colors: ['#181026', '#3A1E4D', '#6E2E5C', '#A64D6D', '#D995A3', '#F5E4EC'],
  },
  {
    category: 'Cyber',
    name: 'Phosphor Assassin',
    colors: ['#1D1252', '#302382', '#196B4B', '#28B866', '#72FF8B', '#E8FFE6'],
  },
  {
    category: 'Cyber',
    name: 'Neon Acid Grid',
    colors: ['#0C142B', '#1B365C', '#00A896', '#00F5D4', '#FEE440', '#FFF9C4'],
  },
  {
    category: 'Cyber',
    name: 'Crimson Matrix',
    colors: ['#160B1E', '#3D1538', '#8F1D47', '#E63964', '#38D9D6', '#F4F7FA'],
  },
  {
    category: 'Pastel',
    name: 'Rose Parchment',
    colors: ['#31222C', '#694758', '#A66D78', '#D99B9B', '#F0C7B8', '#FAF0E6'],
  },
  {
    category: 'Pastel',
    name: 'Vapor Dusk',
    colors: ['#241C3B', '#543C78', '#9863A8', '#E68A9E', '#F7C2A6', '#F5F0E6'],
  },
  {
    category: 'Monochrome',
    name: 'Silver Engraving',
    colors: ['#1C1C1E', '#48484D', '#7C7C82', '#B4B4BC', '#E2E2E8', '#FFFFFF'],
  },
  {
    category: 'Monochrome',
    name: 'Terminal Amber',
    colors: ['#1F1206', '#59330A', '#9E5C0F', '#E08F14', '#FFC44D', '#FFF1C2'],
  },
  {
    category: 'Editorial',
    name: 'Studio AAA Gold',
    colors: ['#1F1814', '#4A3928', '#856B45', '#C2A870', '#E8D9AD', '#FFFCEB'],
  },
  {
    category: 'Editorial',
    name: 'Brutalist Red',
    colors: ['#141414', '#3D1818', '#8C2222', '#D93636', '#EAE2D6', '#FFFFFF'],
  },
];

let colorIdSeq = 1;
export function createPaletteItems(hexes: string[]): PaletteColorItem[] {
  return hexes.map((hex) => ({
    id: `c-${colorIdSeq++}-${hex.replace('#', '')}`,
    hex: hex.toUpperCase(),
    locked: false,
  }));
}

export function findPaletteByName(name: string): PalettePreset {
  return COLOR_PALETTES.find((p) => p.name === name) ?? COLOR_PALETTES[0];
}

export const DEFAULT_ADJUSTMENTS: AdjustmentConfig = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  hueRotation: 0,
  gamma: 1.0,
  sharpness: 0,
  highlights: 0,
  shadows: 0,
  blur: 0,
  noise: 0,
  noiseSeed: 1337,
};

export function createDefaultColorConfig(
  overrides?: Partial<ColorConfig>
): ColorConfig {
  const pal = findPaletteByName(overrides?.paletteName ?? 'Studio AAA Gold');
  const items = overrides?.colors ?? createPaletteItems(pal.colors);
  return {
    mode: 'original',
    intensity: 1.1,
    bgCellFill: false,
    tintColor: '#00FF66',
    duotoneShadow: '#1A1125',
    duotoneHighlight: '#F7DFCE',
    paletteCategory: pal.category,
    paletteName: pal.name,
    colors: items,
    colorDepth: items.length,
    quantizeMode: 'luminance',
    ...overrides,
  };
}

export const DEFAULT_POST_PROCESS: PostProcessConfig = {
  bloom: 0,
  scanlines: 0,
  chromaticAberration: 0,
  vignette: 0,
  filmGrain: 0,
};

export const DEFAULT_CANVAS_CONFIG: CanvasConfig = {
  outputWidth: 0, // Auto match source resolution (scaled up cleanly to >= 768px if small)
  backgroundColor: '#050507',
  transparentBackground: false,
};

export function getDefaultEffectSettings<T extends EffectType>(
  type: T
): EffectSettingsMap[T] {
  const defaults: EffectSettingsMap = {
    ascii: {
      scale: 2,
      spacing: 0,
      charSetId: 'DETAILED',
      customChars: ' .:-=+*#%@',
      injectText: '',
      charOffset: 0,
      fontStyle: 'Regular',
      invertLuminance: false,
    },
    dithering: {
      algorithm: 'bayer8',
      levels: 4,
      scale: 2,
    },
    halftone: {
      dotSize: 10,
      angle: 45,
      shape: 'circle',
      cmykMode: false,
    },
    'matrix-rain': {
      cellSize: 14,
      speed: 1.0,
      trailLength: 14,
      density: 0.78,
    },
    dots: {
      dotScale: 10,
      spacing: 2,
      minRadius: 0.08,
      opacityScaling: false,
    },
    contour: {
      levels: 10,
      lineWidth: 1.5,
      fillBands: false,
    },
    'pixel-sort': {
      direction: 'horizontal',
      lowThreshold: 0.22,
      highThreshold: 0.85,
      sortBy: 'luminance',
      reverse: false,
    },
    blockify: {
      blockWidth: 14,
      blockHeight: 14,
      gap: 2,
      cornerRadius: 2,
    },
    threshold: {
      cutoff: 128,
      softness: 12,
      levels: 2,
    },
    'edge-detection': {
      threshold: 32,
      strength: 1.5,
      invertBg: false,
    },
    crosshatch: {
      cellSize: 10,
      lineWidth: 1.2,
      density: 1.0,
    },
    'wave-lines': {
      lineSpacing: 10,
      amplitude: 10,
      frequency: 0.12,
      lineWidth: 1.6,
      animate: false,
    },
    'noise-field': {
      frequency: 0.02,
      strength: 28,
      octaves: 3,
      animate: false,
      speed: 1.0,
    },
    voronoi: {
      cellCount: 220,
      jitter: 0.85,
      showEdges: true,
      edgeColor: '#0A0A0D',
    },
    vhs: {
      chromaticShift: 6,
      jitter: 10,
      scanlineIntensity: 45,
      tapeNoise: 28,
    },
    braille: {
      cellSize: 10,
      threshold: 0.32,
      invert: false,
    },
    thermal: {
      palette: 'ironbow',
      sensitivity: 1.15,
      contourLines: true,
      invertHeat: false,
    },
    'glitch-slice': {
      sliceCount: 18,
      maxShift: 42,
      rgbSplit: 8,
      animate: true,
    },
    stipple: {
      dotSize: 2.0,
      density: 1.15,
      jitter: 0.9,
      invert: false,
    },
    'crt-phosphor': {
      triadSize: 9,
      maskStyle: 'aperture',
      phosphorBoost: 1.25,
    },
  };
  return { ...defaults[type] };
}

let layerSeq = 1;
export function createEffectLayer(
  effectType: EffectType,
  overrides?: Partial<EffectLayer>
): EffectLayer {
  const id = `layer-${layerSeq++}-${Date.now().toString(36)}`;
  const defaultNameMap: Record<EffectType, string> = {
    ascii: 'ASCII Layer',
    dithering: 'Dithering',
    halftone: 'Halftone',
    'matrix-rain': 'Matrix Rain',
    dots: 'LED Dots',
    contour: 'Contour Lines',
    'pixel-sort': 'Pixel Sort',
    blockify: 'Blockify',
    threshold: 'Threshold',
    'edge-detection': 'Edge Sobel',
    crosshatch: 'Crosshatch',
    'wave-lines': 'Wave Lines',
    'noise-field': 'Noise Field',
    voronoi: 'Voronoi Cells',
    vhs: 'VHS Analog',
    braille: 'Braille Matrix',
    thermal: 'Thermal FLIR',
    'glitch-slice': 'Glitch Slice',
    stipple: 'Ink Stipple',
    'crt-phosphor': 'CRT Phosphor',
  };

  return {
    id,
    name: overrides?.name ?? defaultNameMap[effectType],
    visible: overrides?.visible ?? true,
    opacity: overrides?.opacity ?? 1,
    blendMode: overrides?.blendMode ?? 'source-over',
    sourceAssetId: overrides?.sourceAssetId,
    transform: {
      ...DEFAULT_LAYER_TRANSFORM,
      ...(overrides?.transform ?? {}),
    },
    effectType,
    effectSettings: {
      ...getDefaultEffectSettings(effectType),
      ...(overrides?.effectSettings ?? {}),
    },
    adjustments: {
      ...DEFAULT_ADJUSTMENTS,
      ...(overrides?.adjustments ?? {}),
    },
    colorConfig: createDefaultColorConfig(overrides?.colorConfig),
  };
}

export const STUDIO_PRESETS: StudioPresetDefinition[] = [
  {
    id: 'viral-ascii-block-blend',
    name: 'Viral ASCII Block Blend',
    description: '2-Layer ASCII Detailed + Blocks Screen Glow (True Original Color)',
    isFeatured: true,
    build: () => {
      const base = createEffectLayer('ascii', {
        name: 'ASCII — Detailed',
        opacity: 1.0,
        blendMode: 'source-over',
        effectSettings: {
          scale: 2,
          spacing: 0,
          charSetId: 'DETAILED',
          fontStyle: 'Regular',
        },
        adjustments: { ...DEFAULT_ADJUSTMENTS, contrast: 14, sharpness: 15 },
        colorConfig: createDefaultColorConfig({
          mode: 'original',
          intensity: 1.15,
        }),
      });
      const top = createEffectLayer('ascii', {
        name: 'ASCII — Block Glow',
        opacity: 0.85,
        blendMode: 'screen',
        effectSettings: {
          scale: 2,
          spacing: 0.5,
          charSetId: 'BLOCKS',
          fontStyle: 'Regular',
        },
        adjustments: { ...DEFAULT_ADJUSTMENTS, contrast: 20, highlights: 12 },
        colorConfig: createDefaultColorConfig({
          mode: 'original',
          intensity: 1.1,
        }),
      });
      return {
        layers: [base, top],
        activeLayerId: top.id,
        canvas: { ...DEFAULT_CANVAS_CONFIG, backgroundColor: '#050507' },
        postProcess: {
          ...DEFAULT_POST_PROCESS,
          bloom: 25,
          vignette: 15,
        },
      };
    },
  },
  {
    id: 'classic-terminal',
    name: 'Classic Terminal',
    description: 'Crisp phosphor green ASCII on CRT scanlines',
    build: () => {
      const layer = createEffectLayer('ascii', {
        name: 'Terminal ASCII',
        effectSettings: {
          scale: 2.5,
          spacing: 0.5,
          charSetId: 'STANDARD',
          fontStyle: 'Bold',
        },
        adjustments: { ...DEFAULT_ADJUSTMENTS, contrast: 22, sharpness: 18 },
        colorConfig: createDefaultColorConfig({
          mode: 'monochrome',
          tintColor: '#00FF66',
          intensity: 1.25,
        }),
      });
      return {
        layers: [layer],
        activeLayerId: layer.id,
        canvas: { ...DEFAULT_CANVAS_CONFIG, backgroundColor: '#030A05' },
        postProcess: {
          ...DEFAULT_POST_PROCESS,
          bloom: 30,
          scanlines: 28,
          vignette: 22,
        },
      };
    },
  },
  {
    id: 'matrix',
    name: 'Matrix',
    description: 'Animated katakana digital rain revealing the portrait',
    build: () => {
      const layer = createEffectLayer('matrix-rain', {
        name: 'Matrix Digital Rain',
        effectSettings: {
          cellSize: 13,
          speed: 1.15,
          trailLength: 16,
          density: 0.85,
        },
        adjustments: { ...DEFAULT_ADJUSTMENTS, contrast: 20 },
        colorConfig: createDefaultColorConfig({
          mode: 'monochrome',
          tintColor: '#00FF66',
          intensity: 1.35,
        }),
      });
      return {
        layers: [layer],
        activeLayerId: layer.id,
        canvas: { ...DEFAULT_CANVAS_CONFIG, backgroundColor: '#020804' },
        postProcess: {
          ...DEFAULT_POST_PROCESS,
          bloom: 36,
          scanlines: 20,
          vignette: 25,
        },
      };
    },
  },
  {
    id: 'retro-crt',
    name: 'Retro CRT',
    description: 'Animated VHS tracking distortion with Bayer dithering',
    build: () => {
      const dither = createEffectLayer('dithering', {
        name: 'Bayer 8×8 Base',
        effectSettings: { algorithm: 'bayer8', levels: 5, scale: 2 },
        colorConfig: createDefaultColorConfig({ mode: 'original', intensity: 1.05 }),
      });
      const vhs = createEffectLayer('vhs', {
        name: 'VHS Tracking Pass',
        opacity: 0.65,
        blendMode: 'screen',
        effectSettings: {
          chromaticShift: 7,
          jitter: 12,
          scanlineIntensity: 48,
          tapeNoise: 30,
        },
        colorConfig: createDefaultColorConfig({ mode: 'original', intensity: 1.0 }),
      });
      return {
        layers: [dither, vhs],
        activeLayerId: vhs.id,
        canvas: { ...DEFAULT_CANVAS_CONFIG, backgroundColor: '#08060D' },
        postProcess: {
          ...DEFAULT_POST_PROCESS,
          bloom: 18,
          scanlines: 40,
          chromaticAberration: 3,
          vignette: 32,
          filmGrain: 20,
        },
      };
    },
  },
  {
    id: 'high-detail',
    name: 'High Detail',
    description: 'Ultra-fine scale 1.5 true-color ASCII portrait',
    build: () => {
      const layer = createEffectLayer('ascii', {
        name: 'Ultra-Fine ASCII',
        effectSettings: {
          scale: 1.5,
          spacing: 0,
          charSetId: 'DETAILED',
          fontStyle: 'Regular',
        },
        adjustments: { ...DEFAULT_ADJUSTMENTS, contrast: 15, sharpness: 24 },
        colorConfig: createDefaultColorConfig({ mode: 'original', intensity: 1.18 }),
      });
      return {
        layers: [layer],
        activeLayerId: layer.id,
        canvas: { ...DEFAULT_CANVAS_CONFIG, backgroundColor: '#050506' },
        postProcess: { ...DEFAULT_POST_PROCESS, bloom: 10 },
      };
    },
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Clean airy geometric ASCII in warm duotone',
    build: () => {
      const layer = createEffectLayer('ascii', {
        name: 'Minimal Glyphs',
        effectSettings: {
          scale: 3,
          spacing: 2,
          charSetId: 'MINIMAL',
          fontStyle: 'Regular',
        },
        adjustments: { ...DEFAULT_ADJUSTMENTS, contrast: 25 },
        colorConfig: createDefaultColorConfig({
          mode: 'duotone',
          duotoneShadow: '#261C24',
          duotoneHighlight: '#FAF0E6',
          intensity: 1.1,
        }),
      });
      return {
        layers: [layer],
        activeLayerId: layer.id,
        canvas: { ...DEFAULT_CANVAS_CONFIG, backgroundColor: '#0E0A0D' },
        postProcess: { ...DEFAULT_POST_PROCESS, vignette: 18 },
      };
    },
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    description: 'Neon Sobel edges blended over Halftone matrix',
    build: () => {
      const halftone = createEffectLayer('halftone', {
        name: 'Halftone Base',
        effectSettings: { dotSize: 9, angle: 35, shape: 'diamond', cmykMode: false },
        colorConfig: createDefaultColorConfig({
          mode: 'palette',
          paletteCategory: 'Cyber',
          paletteName: 'Crimson Matrix',
          intensity: 1.1,
        }),
      });
      const edges = createEffectLayer('edge-detection', {
        name: 'Neon Sobel Edges',
        opacity: 0.85,
        blendMode: 'screen',
        effectSettings: { threshold: 26, strength: 1.8, invertBg: false },
        colorConfig: createDefaultColorConfig({
          mode: 'monochrome',
          tintColor: '#00F5D4',
          intensity: 1.4,
        }),
      });
      return {
        layers: [halftone, edges],
        activeLayerId: edges.id,
        canvas: { ...DEFAULT_CANVAS_CONFIG, backgroundColor: '#0A0514' },
        postProcess: {
          ...DEFAULT_POST_PROCESS,
          bloom: 32,
          chromaticAberration: 4,
          scanlines: 18,
          vignette: 22,
        },
      };
    },
  },
  {
    id: 'gothic-engraving',
    name: 'Gothic Engraving',
    description: 'Script Slayer bone & gold ASCII layered with ink crosshatch',
    build: () => {
      const hatch = createEffectLayer('crosshatch', {
        name: 'Ink Crosshatch',
        opacity: 0.72,
        blendMode: 'source-over',
        effectSettings: { cellSize: 9, lineWidth: 1.1, density: 1.05 },
        colorConfig: createDefaultColorConfig({
          mode: 'palette',
          paletteCategory: 'Editorial',
          paletteName: 'Studio AAA Gold',
          intensity: 1.0,
        }),
      });
      const ascii = createEffectLayer('ascii', {
        name: 'Reliquary ASCII',
        opacity: 0.9,
        blendMode: 'lighten',
        effectSettings: {
          scale: 2.5,
          spacing: 0,
          charSetId: 'STANDARD',
          fontStyle: 'Regular',
        },
        adjustments: { ...DEFAULT_ADJUSTMENTS, contrast: 24, highlights: 14 },
        colorConfig: createDefaultColorConfig({
          mode: 'palette',
          paletteCategory: 'Editorial',
          paletteName: 'Studio AAA Gold',
          intensity: 1.15,
        }),
      });
      return {
        layers: [hatch, ascii],
        activeLayerId: ascii.id,
        canvas: { ...DEFAULT_CANVAS_CONFIG, backgroundColor: '#070505' },
        postProcess: { ...DEFAULT_POST_PROCESS, bloom: 20, vignette: 24 },
      };
    },
  },
  {
    id: 'braille-micro-portrait',
    name: 'Braille Micro-Portrait',
    description: '8× sharp Unicode Braille dot matrix layered with subtle CRT Phosphor',
    build: () => {
      const crt = createEffectLayer('crt-phosphor', {
        name: 'CRT Sub-Pixel Base',
        opacity: 0.4,
        blendMode: 'source-over',
        effectSettings: { triadSize: 8, maskStyle: 'aperture', phosphorBoost: 1.2 },
        colorConfig: createDefaultColorConfig({ mode: 'original', intensity: 1.0 }),
      });
      const braille = createEffectLayer('braille', {
        name: 'Braille Detail',
        opacity: 1.0,
        blendMode: 'screen',
        effectSettings: { cellSize: 10, threshold: 0.28, invert: false },
        adjustments: { ...DEFAULT_ADJUSTMENTS, contrast: 18, sharpness: 16 },
        colorConfig: createDefaultColorConfig({ mode: 'original', intensity: 1.2 }),
      });
      return {
        layers: [crt, braille],
        activeLayerId: braille.id,
        canvas: { ...DEFAULT_CANVAS_CONFIG, backgroundColor: '#050608' },
        postProcess: { ...DEFAULT_POST_PROCESS, bloom: 22, vignette: 18 },
      };
    },
  },
  {
    id: 'flir-thermal-glitch',
    name: 'FLIR Thermal Glitch',
    description: 'Infrared heat-map vision sliced with animated RGB Glitch',
    build: () => {
      const thermal = createEffectLayer('thermal', {
        name: 'FLIR Ironbow',
        opacity: 1.0,
        blendMode: 'source-over',
        effectSettings: {
          palette: 'ironbow',
          sensitivity: 1.2,
          contourLines: true,
          invertHeat: false,
        },
        colorConfig: createDefaultColorConfig({ mode: 'original', intensity: 1.1 }),
      });
      const glitch = createEffectLayer('glitch-slice', {
        name: 'RGB Glitch Tear',
        opacity: 0.45,
        blendMode: 'lighten',
        effectSettings: { sliceCount: 16, maxShift: 36, rgbSplit: 10, animate: true },
        colorConfig: createDefaultColorConfig({ mode: 'original', intensity: 1.15 }),
      });
      return {
        layers: [thermal, glitch],
        activeLayerId: thermal.id,
        canvas: { ...DEFAULT_CANVAS_CONFIG, backgroundColor: '#06030D' },
        postProcess: { ...DEFAULT_POST_PROCESS, bloom: 24, scanlines: 22, vignette: 20 },
      };
    },
  },
];

export function buildDocumentFromPreset(preset: StudioPresetDefinition): StudioDocument {
  return {
    activePresetName: preset.name,
    ...preset.build(),
  };
}

export function getInitialStudioDocument(): StudioDocument {
  return buildDocumentFromPreset(STUDIO_PRESETS[0]);
}
