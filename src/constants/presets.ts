import {
  CharacterCategoryId,
  CharacterSetPreset,
  FilterConfig,
  PaletteCategoryId,
  PaletteColorItem,
  PalettePreset,
  PresetCategoryId,
  StudioConfig,
  StudioPreset,
} from '../types/studio';

export const DEFAULT_FILTERS: FilterConfig = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  vibrance: 0,
  highlights: 0,
  shadows: 0,
  blur: 0,
  sharpen: 0,
  noise: 0,
  noiseSeed: 1337,
};

export const PRESET_CATEGORIES: PresetCategoryId[] = [
  'Gothic Dark',
  'Cyber Terminal',
  'Retro Pastel',
  'Monochrome',
];

export const CHARACTER_CATEGORIES: CharacterCategoryId[] = [
  'All',
  'Symbols',
  'Numbers',
  'Blocks',
  'Slashes & Dashes',
  'Alphabetic',
];

export const PALETTE_CATEGORIES: PaletteCategoryId[] = [
  'Gothic',
  'Cyber',
  'Pastel',
  'Monochrome',
  'Editorial',
];

export const CHARACTER_SETS: CharacterSetPreset[] = [
  // All
  { category: 'All', name: 'Script Dense', chars: ' .:-=+*#%@$&8BMW' },
  { category: 'All', name: 'Classic Extended', chars: ' .\'`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$' },
  { category: 'All', name: 'Minimal', chars: ' .oO@' },
  // Symbols
  { category: 'Symbols', name: 'Arcane Sigils', chars: ' .:+*#%@&$' },
  { category: 'Symbols', name: 'Minimal Dots', chars: ' .oO@' },
  { category: 'Symbols', name: 'Starlight', chars: ' .·:*+xX✦#' },
  // Numbers
  { category: 'Numbers', name: 'Decimal 0-9', chars: ' 0123456789' },
  { category: 'Numbers', name: 'Binary Matrix', chars: ' 01' },
  { category: 'Numbers', name: 'Hex Code', chars: ' 0123456789ABCDEF' },
  // Blocks
  { category: 'Blocks', name: 'Shade Ramp', chars: ' ░▒▓█' },
  { category: 'Blocks', name: 'Geometric', chars: ' ·▪▫■█' },
  { category: 'Blocks', name: 'Half Blocks', chars: ' ░▄▀▓█' },
  // Slashes & Dashes
  { category: 'Slashes & Dashes', name: 'Slashes & Cross', chars: ' .-_/\\|+xX#' },
  { category: 'Slashes & Dashes', name: 'Scanlines', chars: ' -_=+/' },
  { category: 'Slashes & Dashes', name: 'Hatching', chars: ' .-~:/\\|#' },
  // Alphabetic
  { category: 'Alphabetic', name: 'Gothic Mix', chars: ' .ilrtvxzhHM' },
  { category: 'Alphabetic', name: 'Upper Weight', chars: ' .ILTVXZHMNW' },
  { category: 'Alphabetic', name: 'Whisper', chars: ' .acemorsvwx#' },
];

export const COLOR_PALETTES: PalettePreset[] = [
  // Gothic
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
  // Cyber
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
  // Pastel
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
    category: 'Pastel',
    name: 'Sunbleached Arcade',
    colors: ['#2A2B3D', '#52658C', '#70B2A8', '#D4C28E', '#F0A88C', '#FAF3E8'],
  },
  // Monochrome
  {
    category: 'Monochrome',
    name: 'Silver Engraving',
    colors: ['#1C1C1E', '#48484D', '#7C7C82', '#B4B4BC', '#E2E2E8', '#FFFFFF'],
  },
  {
    category: 'Monochrome',
    name: 'Warm Sepia Ink',
    colors: ['#1F1712', '#4C392C', '#7F624D', '#B5967B', '#DEC9B2', '#FAF3E8'],
  },
  {
    category: 'Monochrome',
    name: 'Terminal Amber',
    colors: ['#1F1206', '#59330A', '#9E5C0F', '#E08F14', '#FFC44D', '#FFF1C2'],
  },
  // Editorial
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

export const STUDIO_PRESETS: StudioPreset[] = [
  // Gothic Dark
  {
    name: 'Script Slayer',
    category: 'Gothic Dark',
    ascii: {
      depth: 28,
      characterCategory: 'All',
      characterSetName: 'Script Dense',
      characterSet: ' .:-=+*#%@$&8BMW',
      characterOffset: 0,
      fontStyle: 'Regular',
      usePalette: true,
      transparentBackground: false,
      backgroundColor: '#050405',
      glow: 24,
    },
    color: {
      paletteCategory: 'Editorial',
      paletteName: 'Studio AAA Gold',
      colorDepth: 6,
      quantizeMode: 'luminance',
    },
    filters: {
      brightness: 6,
      contrast: 22,
      highlights: 14,
      shadows: -8,
      sharpen: 18,
    },
  },
  {
    name: 'Crimson Catacomb',
    category: 'Gothic Dark',
    ascii: {
      depth: 36,
      characterCategory: 'Slashes & Dashes',
      characterSetName: 'Slashes & Cross',
      characterSet: ' .-_/\\|+xX#',
      characterOffset: 0,
      fontStyle: 'Bold',
      usePalette: true,
      transparentBackground: false,
      backgroundColor: '#090406',
      glow: 16,
    },
    color: {
      paletteCategory: 'Gothic',
      paletteName: 'Crimson Catacomb',
      colorDepth: 6,
      quantizeMode: 'luminance',
    },
    filters: {
      brightness: 4,
      contrast: 30,
      sharpen: 24,
      shadows: -12,
    },
  },
  {
    name: 'Obsidian Reliquary',
    category: 'Gothic Dark',
    ascii: {
      depth: 44,
      characterCategory: 'Symbols',
      characterSetName: 'Arcane Sigils',
      characterSet: ' .:+*#%@&$',
      characterOffset: 1,
      fontStyle: 'Regular',
      usePalette: true,
      transparentBackground: false,
      backgroundColor: '#07050B',
      glow: 12,
    },
    color: {
      paletteCategory: 'Gothic',
      paletteName: 'Violet Knight',
      colorDepth: 6,
      quantizeMode: 'luminance',
    },
    filters: {
      brightness: 8,
      contrast: 26,
      highlights: 18,
      sharpen: 14,
    },
  },

  // Cyber Terminal
  {
    name: 'Phosphor Assassin',
    category: 'Cyber Terminal',
    ascii: {
      depth: 30,
      characterCategory: 'Slashes & Dashes',
      characterSetName: 'Scanlines',
      characterSet: ' -_=+/',
      characterOffset: 0,
      fontStyle: 'Bold',
      usePalette: true,
      transparentBackground: false,
      backgroundColor: '#130A3B',
      glow: 32,
    },
    color: {
      paletteCategory: 'Cyber',
      paletteName: 'Phosphor Assassin',
      colorDepth: 6,
      quantizeMode: 'euclidean',
    },
    filters: {
      brightness: 10,
      contrast: 34,
      saturation: 25,
      sharpen: 28,
    },
  },
  {
    name: 'Neon Acid Grid',
    category: 'Cyber Terminal',
    ascii: {
      depth: 26,
      characterCategory: 'Numbers',
      characterSetName: 'Decimal 0-9',
      characterSet: ' 0123456789',
      characterOffset: 0,
      fontStyle: 'Pixel Mono',
      usePalette: true,
      transparentBackground: false,
      backgroundColor: '#060A17',
      glow: 36,
    },
    color: {
      paletteCategory: 'Cyber',
      paletteName: 'Neon Acid Grid',
      colorDepth: 6,
      quantizeMode: 'luminance',
    },
    filters: {
      brightness: 8,
      contrast: 28,
      vibrance: 30,
      sharpen: 20,
    },
  },
  {
    name: 'CRT Overdrive',
    category: 'Cyber Terminal',
    ascii: {
      depth: 38,
      characterCategory: 'Blocks',
      characterSetName: 'Shade Ramp',
      characterSet: ' ░▒▓█',
      characterOffset: 0,
      fontStyle: 'Regular',
      usePalette: true,
      transparentBackground: false,
      backgroundColor: '#0B0612',
      glow: 26,
    },
    color: {
      paletteCategory: 'Cyber',
      paletteName: 'Crimson Matrix',
      colorDepth: 6,
      quantizeMode: 'luminance',
    },
    filters: {
      brightness: 5,
      contrast: 36,
      noise: 12,
      sharpen: 15,
    },
  },

  // Retro Pastel
  {
    name: 'Rose Parchment',
    category: 'Retro Pastel',
    ascii: {
      depth: 24,
      characterCategory: 'Alphabetic',
      characterSetName: 'Gothic Mix',
      characterSet: ' .ilrtvxzhHM',
      characterOffset: 0,
      fontStyle: 'Italic',
      usePalette: true,
      transparentBackground: false,
      backgroundColor: '#191117',
      glow: 10,
    },
    color: {
      paletteCategory: 'Pastel',
      paletteName: 'Rose Parchment',
      colorDepth: 6,
      quantizeMode: 'luminance',
    },
    filters: {
      brightness: 10,
      contrast: 12,
      highlights: 12,
      shadows: 8,
    },
  },
  {
    name: 'Vapor Dusk',
    category: 'Retro Pastel',
    ascii: {
      depth: 32,
      characterCategory: 'Symbols',
      characterSetName: 'Minimal Dots',
      characterSet: ' .oO@',
      characterOffset: 0,
      fontStyle: 'Regular',
      usePalette: true,
      transparentBackground: false,
      backgroundColor: '#140F24',
      glow: 28,
    },
    color: {
      paletteCategory: 'Pastel',
      paletteName: 'Vapor Dusk',
      colorDepth: 6,
      quantizeMode: 'luminance',
    },
    filters: {
      brightness: 8,
      contrast: 18,
      vibrance: 24,
    },
  },
  {
    name: 'Sunbleached Arcade',
    category: 'Retro Pastel',
    ascii: {
      depth: 22,
      characterCategory: 'Blocks',
      characterSetName: 'Geometric',
      characterSet: ' ·▪▫■█',
      characterOffset: 0,
      fontStyle: 'Bold',
      usePalette: true,
      transparentBackground: false,
      backgroundColor: '#161822',
      glow: 8,
    },
    color: {
      paletteCategory: 'Pastel',
      paletteName: 'Sunbleached Arcade',
      colorDepth: 6,
      quantizeMode: 'luminance',
    },
    filters: {
      brightness: 6,
      contrast: 16,
      noise: 10,
    },
  },

  // Monochrome
  {
    name: 'Silver Engraving',
    category: 'Monochrome',
    ascii: {
      depth: 48,
      characterCategory: 'All',
      characterSetName: 'Classic Extended',
      characterSet: ' .\'`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$',
      characterOffset: 0,
      fontStyle: 'Regular',
      usePalette: true,
      transparentBackground: false,
      backgroundColor: '#050506',
      glow: 8,
    },
    color: {
      paletteCategory: 'Monochrome',
      paletteName: 'Silver Engraving',
      colorDepth: 6,
      quantizeMode: 'luminance',
    },
    filters: {
      brightness: 4,
      contrast: 32,
      sharpen: 30,
      highlights: 16,
    },
  },
  {
    name: 'Brutalist Ink',
    category: 'Monochrome',
    ascii: {
      depth: 26,
      characterCategory: 'All',
      characterSetName: 'Script Dense',
      characterSet: ' .:-=+*#%@$&8BMW',
      characterOffset: 0,
      fontStyle: 'Bold',
      usePalette: true,
      transparentBackground: false,
      backgroundColor: '#080605',
      glow: 0,
    },
    color: {
      paletteCategory: 'Monochrome',
      paletteName: 'Warm Sepia Ink',
      colorDepth: 5,
      quantizeMode: 'luminance',
    },
    filters: {
      brightness: 2,
      contrast: 45,
      sharpen: 35,
    },
  },
  {
    name: 'Terminal Amber',
    category: 'Monochrome',
    ascii: {
      depth: 34,
      characterCategory: 'Numbers',
      characterSetName: 'Hex Code',
      characterSet: ' 0123456789ABCDEF',
      characterOffset: 0,
      fontStyle: 'Pixel Mono',
      usePalette: true,
      transparentBackground: false,
      backgroundColor: '#0C0702',
      glow: 40,
    },
    color: {
      paletteCategory: 'Monochrome',
      paletteName: 'Terminal Amber',
      colorDepth: 6,
      quantizeMode: 'luminance',
    },
    filters: {
      brightness: 6,
      contrast: 26,
      sharpen: 16,
    },
  },
];

let colorIdCounter = 1;
export function createPaletteItems(hexes: string[]): PaletteColorItem[] {
  return hexes.map((hex) => ({
    id: `clr-${colorIdCounter++}-${hex.slice(1)}`,
    hex: hex.toUpperCase(),
    locked: false,
  }));
}

export function findPaletteByName(name: string): PalettePreset {
  return COLOR_PALETTES.find((p) => p.name === name) ?? COLOR_PALETTES[0];
}

export function buildConfigFromPreset(
  preset: StudioPreset,
  preserveInject = false,
  currentInject = ''
): StudioConfig {
  const palette = findPaletteByName(preset.color.paletteName);
  const items = createPaletteItems(palette.colors);
  return {
    presetCategory: preset.category,
    presetName: preset.name,
    ascii: {
      depth: preset.ascii.depth ?? 28,
      characterCategory: preset.ascii.characterCategory ?? 'All',
      characterSetName: preset.ascii.characterSetName ?? 'Script Dense',
      characterSet: preset.ascii.characterSet ?? ' .:-=+*#%@$&8BMW',
      injectCharacters: preserveInject ? currentInject : (preset.ascii.injectCharacters ?? ''),
      characterOffset: preset.ascii.characterOffset ?? 0,
      fontStyle: preset.ascii.fontStyle ?? 'Regular',
      usePalette: preset.ascii.usePalette ?? true,
      transparentBackground: preset.ascii.transparentBackground ?? false,
      backgroundColor: preset.ascii.backgroundColor ?? '#050405',
      glow: preset.ascii.glow ?? 16,
    },
    color: {
      paletteCategory: palette.category,
      paletteName: palette.name,
      colors: items,
      colorDepth: Math.min(items.length, preset.color.colorDepth ?? items.length),
      quantizeMode: preset.color.quantizeMode ?? 'luminance',
    },
    filters: {
      ...DEFAULT_FILTERS,
      ...preset.filters,
    },
  };
}

export function getInitialStudioConfig(): StudioConfig {
  return buildConfigFromPreset(STUDIO_PRESETS[0]);
}
