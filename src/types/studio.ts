export type ThemeId = 'obsidian' | 'gothic' | 'terminal' | 'cyber-amber' | 'daylight';

export type ExportFormat = 'png' | 'jpg' | 'svg' | 'txt' | 'webm';

export type EffectType =
  | 'ascii'
  | 'dithering'
  | 'halftone'
  | 'matrix-rain'
  | 'dots'
  | 'contour'
  | 'pixel-sort'
  | 'blockify'
  | 'threshold'
  | 'edge-detection'
  | 'crosshatch'
  | 'wave-lines'
  | 'noise-field'
  | 'voronoi'
  | 'vhs'
  | 'braille'
  | 'thermal'
  | 'glitch-slice'
  | 'stipple'
  | 'crt-phosphor';

export type BlendMode =
  | 'source-over'
  | 'lighten'
  | 'screen'
  | 'multiply'
  | 'overlay'
  | 'color-dodge'
  | 'hard-light'
  | 'difference';

export type ColorMode =
  | 'original'
  | 'palette'
  | 'duotone'
  | 'monochrome'
  | 'inverted';

export type QuantizeMode = 'luminance' | 'euclidean';

export type FontStyleId = 'Regular' | 'Bold' | 'Italic' | 'Pixel Mono';

export type CharSetPresetId =
  | 'STANDARD'
  | 'DETAILED'
  | 'BLOCKS'
  | 'BINARY'
  | 'MINIMAL'
  | 'ALPHABETIC'
  | 'NUMERIC'
  | 'MATH'
  | 'SYMBOLS'
  | 'CUSTOM';

export type PaletteCategoryId =
  | 'Gothic'
  | 'Cyber'
  | 'Pastel'
  | 'Monochrome'
  | 'Editorial';

export type ViewportTool = 'pan' | 'zoom' | 'compare';

export type SampleArtId = 'crowned-skull' | 'cyber-hooded' | 'dark-knight';

export interface PaletteColorItem {
  id: string;
  hex: string;
  locked: boolean;
}

export interface AdjustmentConfig {
  brightness: number; // -100..+100
  contrast: number; // -100..+100
  saturation: number; // -100..+100
  hueRotation: number; // -180..+180
  gamma: number; // 0.2..3.0
  sharpness: number; // 0..100
  highlights: number; // -100..+100
  shadows: number; // -100..+100
  blur: number; // 0..20
  noise: number; // 0..100
  noiseSeed: number;
}

export interface ColorConfig {
  mode: ColorMode;
  intensity: number; // 0.0..2.5
  bgCellFill: boolean;
  tintColor: string;
  duotoneShadow: string;
  duotoneHighlight: string;
  paletteCategory: PaletteCategoryId;
  paletteName: string;
  colors: PaletteColorItem[];
  colorDepth: number;
  quantizeMode: QuantizeMode;
}

export interface PostProcessConfig {
  bloom: number; // 0..100
  scanlines: number; // 0..100
  chromaticAberration: number; // 0..20
  vignette: number; // 0..100
  filmGrain: number; // 0..100
}

export interface CanvasConfig {
  outputWidth: number; // 0 = auto match source width, or 512..4096
  backgroundColor: string;
  transparentBackground: boolean;
}

export interface AsciiEffectSettings {
  scale: number; // 1..10 (step 0.5)
  spacing: number; // -2..10 px
  charSetId: CharSetPresetId;
  customChars: string;
  injectText: string;
  charOffset: number; // 0..10
  fontStyle: FontStyleId;
  invertLuminance: boolean;
}

export interface DitheringEffectSettings {
  algorithm: 'bayer4' | 'bayer8' | 'floyd-steinberg';
  levels: number; // 2..8
  scale: number; // 1..8
}

export interface HalftoneEffectSettings {
  dotSize: number; // 4..24
  angle: number; // 0..90
  shape: 'circle' | 'diamond';
  cmykMode: boolean;
}

export interface MatrixRainEffectSettings {
  cellSize: number; // 8..28
  speed: number; // 0.2..3.0
  trailLength: number; // 4..30
  density: number; // 0.2..1.0
}

export interface DotsEffectSettings {
  dotScale: number; // 4..28
  spacing: number; // 0..12
  minRadius: number; // 0..0.5
  opacityScaling: boolean;
}

export interface ContourEffectSettings {
  levels: number; // 2..20
  lineWidth: number; // 1..4
  fillBands: boolean;
}

export interface PixelSortEffectSettings {
  direction: 'horizontal' | 'vertical';
  lowThreshold: number; // 0..1
  highThreshold: number; // 0..1
  sortBy: 'luminance' | 'hue';
  reverse: boolean;
}

export interface BlockifyEffectSettings {
  blockWidth: number; // 4..64
  blockHeight: number; // 4..64
  gap: number; // 0..12
  cornerRadius: number; // 0..20
}

export interface ThresholdEffectSettings {
  cutoff: number; // 0..255
  softness: number; // 0..64
  levels: number; // 2..8
}

export interface EdgeDetectionEffectSettings {
  threshold: number; // 5..180
  strength: number; // 0.5..3.0
  invertBg: boolean;
}

export interface CrosshatchEffectSettings {
  cellSize: number; // 6..24
  lineWidth: number; // 0.5..3.0
  density: number; // 0.4..1.8
}

export interface WaveLinesEffectSettings {
  lineSpacing: number; // 4..24
  amplitude: number; // 1..24
  frequency: number; // 0.02..0.35
  lineWidth: number; // 0.5..4.0
  animate: boolean;
}

export interface NoiseFieldEffectSettings {
  frequency: number; // 0.005..0.08
  strength: number; // 2..80
  octaves: number; // 1..4
  animate: boolean;
  speed: number; // 0.2..3.0
}

export interface VoronoiEffectSettings {
  cellCount: number; // 25..900
  jitter: number; // 0..1
  showEdges: boolean;
  edgeColor: string;
}

export interface VhsEffectSettings {
  chromaticShift: number; // 0..24
  jitter: number; // 0..30
  scanlineIntensity: number; // 0..100
  tapeNoise: number; // 0..100
}

export interface BrailleEffectSettings {
  cellSize: number; // 6..24
  threshold: number; // 0.05..0.95
  invert: boolean;
}

export interface ThermalEffectSettings {
  palette: 'ironbow' | 'predator' | 'arctic' | 'toxic';
  sensitivity: number; // 0.4..2.5
  contourLines: boolean;
  invertHeat: boolean;
}

export interface GlitchSliceEffectSettings {
  sliceCount: number; // 3..60
  maxShift: number; // 2..160
  rgbSplit: number; // 0..30
  animate: boolean;
}

export interface StippleEffectSettings {
  dotSize: number; // 0.8..6.0
  density: number; // 0.3..2.2
  jitter: number; // 0..1
  invert: boolean;
}

export interface CrtPhosphorEffectSettings {
  triadSize: number; // 6..24
  maskStyle: 'aperture' | 'slot' | 'shadow';
  phosphorBoost: number; // 0.6..2.2
}

export type EffectSettingsMap = {
  ascii: AsciiEffectSettings;
  dithering: DitheringEffectSettings;
  halftone: HalftoneEffectSettings;
  'matrix-rain': MatrixRainEffectSettings;
  dots: DotsEffectSettings;
  contour: ContourEffectSettings;
  'pixel-sort': PixelSortEffectSettings;
  blockify: BlockifyEffectSettings;
  threshold: ThresholdEffectSettings;
  'edge-detection': EdgeDetectionEffectSettings;
  crosshatch: CrosshatchEffectSettings;
  'wave-lines': WaveLinesEffectSettings;
  'noise-field': NoiseFieldEffectSettings;
  voronoi: VoronoiEffectSettings;
  vhs: VhsEffectSettings;
  braille: BrailleEffectSettings;
  thermal: ThermalEffectSettings;
  'glitch-slice': GlitchSliceEffectSettings;
  stipple: StippleEffectSettings;
  'crt-phosphor': CrtPhosphorEffectSettings;
};

export type AnyEffectSettings = EffectSettingsMap[EffectType];

export interface LayerTransform {
  offsetX: number; // -100..+100 (% of canvas width)
  offsetY: number; // -100..+100 (% of canvas height)
  scale: number; // 10..300 (%)
  rotation: number; // -180..+180 (deg)
  fit: 'cover' | 'contain' | 'stretch';
}

export interface ProjectImageAsset {
  id: string;
  kind: 'sample' | 'file';
  sampleId?: SampleArtId;
  name: string;
  width: number;
  height: number;
  dataUrl?: string;
  thumbnailUrl: string;
  image: HTMLImageElement | HTMLCanvasElement;
}

export interface EffectLayer {
  id: string;
  name: string;
  visible: boolean;
  opacity: number; // 0..1
  blendMode: BlendMode;
  sourceAssetId?: string; // undefined => uses project's primaryAssetId
  transform: LayerTransform;
  effectType: EffectType;
  effectSettings: Record<string, unknown>;
  adjustments: AdjustmentConfig;
  colorConfig: ColorConfig;
}

export interface StudioDocument {
  activePresetName: string;
  layers: EffectLayer[];
  activeLayerId: string;
  canvas: CanvasConfig;
  postProcess: PostProcessConfig;
}

export interface ProjectViewportCamera {
  zoom: number;
  panX: number;
  panY: number;
  hasFitted: boolean;
}

export interface ProjectTab {
  id: string;
  title: string;
  primaryAssetId: string;
  assets: ProjectImageAsset[];
  document: StudioDocument;
  past: StudioDocument[];
  future: StudioDocument[];
  viewport: ProjectViewportCamera;
}

export interface SerializedProjectAsset {
  id: string;
  kind: 'sample' | 'file';
  sampleId?: SampleArtId;
  name: string;
  width: number;
  height: number;
  dataUrl?: string;
}

export interface SerializedGlyphForgeProject {
  format: 'glyphforge-project';
  version: 2;
  title: string;
  primaryAssetId: string;
  assets: SerializedProjectAsset[];
  document: StudioDocument;
}

export interface PalettePreset {
  name: string;
  category: PaletteCategoryId;
  colors: string[];
}

export interface StudioPresetDefinition {
  id: string;
  name: string;
  description: string;
  isFeatured?: boolean;
  build: () => Omit<StudioDocument, 'activePresetName'>;
}

export interface SavedCustomPreset {
  id: string;
  name: string;
  createdAt: string;
  document: StudioDocument;
}

export interface SourceImageInfo {
  kind: 'sample' | 'file';
  sampleId?: SampleArtId;
  name: string;
  width: number;
  height: number;
  image: HTMLImageElement | HTMLCanvasElement;
}

export interface RenderMetrics {
  canvasWidth: number;
  canvasHeight: number;
  renderMs: number;
  fps: number;
  activeLayers: number;
  isAnimated: boolean;
}

export interface UpdateCheckResult {
  status: 'available' | 'up-to-date' | 'error';
  currentVersion: string;
  latestVersion: string;
  releaseName?: string;
  releaseNotes?: string;
  releaseUrl?: string;
  installerUrl?: string;
  installerName?: string;
  installerSize?: number;
  error?: string;
}

export interface UpdateDownloadProgress {
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
}

export interface GlyphForgeDesktopAPI {
  isElectron: boolean;
  window: {
    minimize: () => Promise<void>;
    toggleMaximize: () => Promise<boolean>;
    close: () => Promise<void>;
    isMaximized: () => Promise<boolean>;
    onMaximizedChanged: (callback: (isMax: boolean) => void) => () => void;
  };
  dialog: {
    openImage: (options?: {
      multiple?: boolean;
    }) => Promise<{
      canceled: boolean;
      fileName?: string;
      dataUrl?: string;
      files?: Array<{ fileName: string; dataUrl: string }>;
    }>;
    savePng: (payload: {
      defaultName: string;
      dataUrl: string;
    }) => Promise<{ canceled: boolean; filePath?: string }>;
    saveBinary: (payload: {
      defaultName: string;
      base64Data: string;
      extension: string;
      filterName: string;
    }) => Promise<{ canceled: boolean; filePath?: string }>;
    saveText: (payload: {
      defaultName: string;
      content: string;
      extension: string;
      filterName: string;
    }) => Promise<{ canceled: boolean; filePath?: string }>;
    loadJson: (options?: {
      kind?: 'json' | 'project';
    }) => Promise<{ canceled: boolean; fileName?: string; content?: string }>;
  };
  clipboard: {
    copyPng: (dataUrl: string) => Promise<{ ok: boolean }>;
    copyText: (text: string) => Promise<{ ok: boolean }>;
  };
  updater: {
    getVersion: () => Promise<string>;
    check: () => Promise<UpdateCheckResult>;
    downloadAndInstall: (payload: {
      installerUrl: string;
      installerName: string;
    }) => Promise<{ ok: boolean; filePath?: string; error?: string }>;
    openReleasePage: (url?: string) => Promise<{ ok: boolean }>;
    onProgress: (callback: (progress: UpdateDownloadProgress) => void) => () => void;
  };
}

declare global {
  interface Window {
    glyphForgeAPI?: GlyphForgeDesktopAPI;
  }
}
