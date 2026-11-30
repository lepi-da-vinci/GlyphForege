export type ExportFormat = 'png' | 'txt' | 'svg';

export type PresetCategoryId =
  | 'Gothic Dark'
  | 'Cyber Terminal'
  | 'Retro Pastel'
  | 'Monochrome';

export type CharacterCategoryId =
  | 'All'
  | 'Symbols'
  | 'Numbers'
  | 'Blocks'
  | 'Slashes & Dashes'
  | 'Alphabetic';

export type FontStyleId = 'Regular' | 'Bold' | 'Italic' | 'Pixel Mono';

export type PaletteCategoryId =
  | 'Gothic'
  | 'Cyber'
  | 'Pastel'
  | 'Monochrome'
  | 'Editorial';

export type QuantizeMode = 'luminance' | 'euclidean';

export type ViewportTool = 'pan' | 'zoom' | 'compare';

export type SampleArtId = 'crowned-skull' | 'cyber-hooded' | 'dark-knight';

export interface PaletteColorItem {
  id: string;
  hex: string;
  locked: boolean;
}

export interface AsciiSettings {
  depth: number; // 1..64
  characterCategory: CharacterCategoryId;
  characterSetName: string;
  characterSet: string;
  injectCharacters: string;
  characterOffset: number; // 0..10
  fontStyle: FontStyleId;
  usePalette: boolean;
  transparentBackground: boolean;
  backgroundColor: string;
  glow: number; // 0..100 (optional phosphor bloom from reference video)
}

export interface ColorSettings {
  paletteCategory: PaletteCategoryId;
  paletteName: string;
  colors: PaletteColorItem[];
  colorDepth: number; // 1..colors.length
  quantizeMode: QuantizeMode;
}

export interface FilterConfig {
  brightness: number; // -100..+100
  contrast: number; // -100..+100
  saturation: number; // -100..+100
  vibrance: number; // -100..+100
  highlights: number; // -100..+100
  shadows: number; // -100..+100
  blur: number; // 0..20
  sharpen: number; // 0..100
  noise: number; // 0..100
  noiseSeed: number;
}

export interface StudioConfig {
  presetCategory: PresetCategoryId;
  presetName: string;
  ascii: AsciiSettings;
  color: ColorSettings;
  filters: FilterConfig;
}

export interface CharacterSetPreset {
  name: string;
  category: CharacterCategoryId;
  chars: string;
}

export interface PalettePreset {
  name: string;
  category: PaletteCategoryId;
  colors: string[];
}

export interface StudioPreset {
  name: string;
  category: PresetCategoryId;
  ascii: Partial<AsciiSettings>;
  color: {
    paletteCategory: PaletteCategoryId;
    paletteName: string;
    colorDepth?: number;
    quantizeMode?: QuantizeMode;
  };
  filters: Partial<FilterConfig>;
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
  cols: number;
  rows: number;
  canvasWidth: number;
  canvasHeight: number;
  renderMs: number;
}

export interface ViewportState {
  zoom: number; // 0.1..8.0
  panX: number;
  panY: number;
  tool: ViewportTool;
  compareSplit: number; // 0..1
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
    openImage: () => Promise<{ canceled: boolean; fileName?: string; dataUrl?: string }>;
    savePng: (payload: {
      defaultName: string;
      dataUrl: string;
    }) => Promise<{ canceled: boolean; filePath?: string }>;
    saveText: (payload: {
      defaultName: string;
      content: string;
      extension: string;
      filterName: string;
    }) => Promise<{ canceled: boolean; filePath?: string }>;
    loadJson: () => Promise<{ canceled: boolean; fileName?: string; content?: string }>;
  };
  clipboard: {
    copyPng: (dataUrl: string) => Promise<{ ok: boolean }>;
    copyText: (text: string) => Promise<{ ok: boolean }>;
  };
}

declare global {
  interface Window {
    glyphForgeAPI?: GlyphForgeDesktopAPI;
  }
}
