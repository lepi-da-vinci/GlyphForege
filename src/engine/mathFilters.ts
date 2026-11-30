import { FilterConfig, PaletteColorItem, QuantizeMode } from '../types/studio';

export const CELL_WIDTH = 12;
export const CELL_HEIGHT = 20;
export const CHAR_ASPECT = CELL_WIDTH / CELL_HEIGHT; // 0.6

export interface RgbColor {
  r: number;
  g: number;
  b: number;
  hex: string;
  lum: number; // 0..255
}

export interface GridDimensions {
  cols: number;
  rows: number;
  canvasWidth: number;
  canvasHeight: number;
}

export function clamp(val: number, min: number, max: number): number {
  return val < min ? min : val > max ? max : val;
}

export function computeGridDimensions(
  imgWidth: number,
  imgHeight: number,
  depth: number
): GridDimensions {
  const safeW = Math.max(1, imgWidth);
  const safeH = Math.max(1, imgHeight);
  const d = clamp(Math.round(depth), 1, 64);
  const cols = Math.round(24 + ((d - 1) / 63) * 176);
  const rows = Math.max(1, Math.round(cols * (safeH / safeW) * CHAR_ASPECT));
  return {
    cols,
    rows,
    canvasWidth: cols * CELL_WIDTH,
    canvasHeight: rows * CELL_HEIGHT,
  };
}

export function isValidHex(input: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(input.trim());
}

export function normalizeHex(input: string, fallback = '#FFFFFF'): string {
  const cleaned = input.trim().toUpperCase();
  const withHash = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
  if (/^#[0-9A-F]{6}$/.test(withHash)) {
    return withHash;
  }
  if (/^#[0-9A-F]{3}$/.test(withHash)) {
    const r = withHash[1];
    const g = withHash[2];
    const b = withHash[3];
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return fallback;
}

export function parseHexColor(hex: string): RgbColor {
  const normalized = normalizeHex(hex, '#FFFFFF');
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return { r, g, b, hex: normalized, lum };
}

/**
 * Takes the first K colors from the palette (per specification) and sorts them
 * from darkest perceptual luminance to brightest luminance.
 */
export function prepareSortedPalette(
  colors: PaletteColorItem[],
  colorDepth: number
): RgbColor[] {
  if (colors.length === 0) {
    return [parseHexColor('#FFFFFF')];
  }
  const k = clamp(Math.round(colorDepth), 1, colors.length);
  const slice = colors.slice(0, k).map((c) => parseHexColor(c.hex));
  slice.sort((a, b) => a.lum - b.lum);
  return slice;
}

/**
 * Deterministic spatial hash returning value in [-0.5, 0.5] so noise grain
 * remains stable across palette/font/character edits without flickering.
 */
export function deterministicNoise(col: number, row: number, seed: number): number {
  let h = (col * 374761393 + row * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295 - 0.5;
}

/**
 * Stage 2: Per-Pixel Pre-Processing Filters
 * Runs completely on pre-allocated Float32Arrays (zero heap allocations).
 */
export function applyPreProcessingFilters(
  rawRgba: Uint8ClampedArray,
  cols: number,
  rows: number,
  filters: FilterConfig,
  tempRgb: Float32Array,
  outRgb: Float32Array,
  outLum: Float32Array
): void {
  const totalPixels = cols * rows;

  // Step 0: Normalize RGB [0..255] -> [0..1]
  for (let i = 0; i < totalPixels; i++) {
    const p4 = i * 4;
    const p3 = i * 3;
    tempRgb[p3] = rawRgba[p4] / 255;
    tempRgb[p3 + 1] = rawRgba[p4 + 1] / 255;
    tempRgb[p3 + 2] = rawRgba[p4 + 2] / 255;
  }

  // Step 1: 3x3 Laplacian Sharpen (double-buffered, clamped edges)
  const sharpenStrength = clamp(filters.sharpen, 0, 100) / 100;
  if (sharpenStrength > 0) {
    for (let r = 0; r < rows; r++) {
      const rUp = r > 0 ? r - 1 : 0;
      const rDn = r < rows - 1 ? r + 1 : rows - 1;
      for (let c = 0; c < cols; c++) {
        const cLt = c > 0 ? c - 1 : 0;
        const cRt = c < cols - 1 ? c + 1 : cols - 1;

        const idx = (r * cols + c) * 3;
        const idxL = (r * cols + cLt) * 3;
        const idxR = (r * cols + cRt) * 3;
        const idxU = (rUp * cols + c) * 3;
        const idxD = (rDn * cols + c) * 3;

        for (let ch = 0; ch < 3; ch++) {
          const center = tempRgb[idx + ch];
          const laplacian =
            4 * center -
            tempRgb[idxL + ch] -
            tempRgb[idxR + ch] -
            tempRgb[idxU + ch] -
            tempRgb[idxD + ch];
          outRgb[idx + ch] = clamp(center + sharpenStrength * laplacian, 0, 1);
        }
      }
    }
  } else {
    outRgb.set(tempRgb.subarray(0, totalPixels * 3));
  }

  // Precompute filter scalars outside pixel loop
  const brightnessOffset = clamp(filters.brightness, -100, 100) / 100;
  const contrastVal = clamp(filters.contrast, -100, 100);
  const contrastFactor = (259 * (contrastVal + 255)) / (255 * (259 - contrastVal));
  const shadowsAmt = (clamp(filters.shadows, -100, 100) / 100) * 0.5;
  const highlightsAmt = (clamp(filters.highlights, -100, 100) / 100) * 0.5;
  const satAmt = clamp(filters.saturation, -100, 100) / 100;
  const vibAmt = clamp(filters.vibrance, -100, 100) / 100;
  const noiseScale = (clamp(filters.noise, 0, 100) / 100) * 0.4;
  const noiseSeed = filters.noiseSeed;

  const hasBrightContrast = brightnessOffset !== 0 || contrastVal !== 0;
  const hasShadowHighlight = shadowsAmt !== 0 || highlightsAmt !== 0;
  const hasSatVib = satAmt !== 0 || vibAmt !== 0;
  const hasNoise = noiseScale > 0;

  for (let row = 0; row < rows; row++) {
    const rowOffset = row * cols;
    for (let col = 0; col < cols; col++) {
      const i = rowOffset + col;
      const p3 = i * 3;

      let r = outRgb[p3];
      let g = outRgb[p3 + 1];
      let b = outRgb[p3 + 2];

      // Step 2: Brightness & Contrast
      if (hasBrightContrast) {
        r = clamp(contrastFactor * (r + brightnessOffset - 0.5) + 0.5, 0, 1);
        g = clamp(contrastFactor * (g + brightnessOffset - 0.5) + 0.5, 0, 1);
        b = clamp(contrastFactor * (b + brightnessOffset - 0.5) + 0.5, 0, 1);
      }

      // Step 3: Shadows & Highlights
      if (hasShadowHighlight) {
        const y0 = 0.299 * r + 0.587 * g + 0.114 * b;
        const ws = (1 - y0) * (1 - y0);
        const wh = y0 * y0;
        const deltaSH = shadowsAmt * ws + highlightsAmt * wh;
        r = clamp(r + deltaSH, 0, 1);
        g = clamp(g + deltaSH, 0, 1);
        b = clamp(b + deltaSH, 0, 1);
      }

      // Step 4: Saturation & Vibrance
      if (hasSatVib) {
        const y1 = 0.299 * r + 0.587 * g + 0.114 * b;
        const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
        const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
        const delta = maxC - minC;
        const sTotal = Math.max(0, 1 + satAmt + vibAmt * (1 - delta));
        r = clamp(y1 + (r - y1) * sTotal, 0, 1);
        g = clamp(y1 + (g - y1) * sTotal, 0, 1);
        b = clamp(y1 + (b - y1) * sTotal, 0, 1);
      }

      // Step 5: Deterministic Noise Injection
      if (hasNoise) {
        const grain = deterministicNoise(col, row, noiseSeed) * noiseScale;
        r = clamp(r + grain, 0, 1);
        g = clamp(g + grain, 0, 1);
        b = clamp(b + grain, 0, 1);
      }

      outRgb[p3] = r;
      outRgb[p3 + 1] = g;
      outRgb[p3 + 2] = b;
      outLum[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    }
  }
}

/**
 * Stage 3: Character Mapping with Cyclic Offset & Inject Characters Override
 */
export function mapCellCharacter(
  lum: number,
  alpha: number,
  col: number,
  row: number,
  cols: number,
  charArray: string[],
  charOffset: number,
  injectArray: string[]
): string {
  if (alpha < 16 || lum < 0.04) {
    return ' ';
  }

  if (injectArray.length > 0 && lum >= 0.25) {
    return injectArray[(col + row * cols) % injectArray.length];
  }

  const len = charArray.length;
  if (len === 0) {
    return ' ';
  }

  const idxBase = Math.min(len - 1, Math.floor(lum * (len - 1)));
  const shift = Math.round((clamp(charOffset, 0, 10) / 10) * len);
  const idx = (idxBase + shift) % len;
  return charArray[idx];
}

/**
 * Stage 4: Color Quantization (Luminance-Mapped or Nearest-RGB Euclidean)
 */
export function quantizeCellColorIndex(
  lum: number,
  r255: number,
  g255: number,
  b255: number,
  sortedPalette: RgbColor[],
  mode: QuantizeMode
): number {
  const k = sortedPalette.length;
  if (k <= 1) return 0;

  if (mode === 'luminance') {
    return Math.min(k - 1, Math.floor(clamp(lum, 0, 1) * k));
  }

  let bestIdx = 0;
  let bestDistSq = Infinity;
  for (let i = 0; i < k; i++) {
    const p = sortedPalette[i];
    const dr = r255 - p.r;
    const dg = g255 - p.g;
    const db = b255 - p.b;
    const distSq = dr * dr + dg * dg + db * db;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Validates and sanitizes an imported palette JSON file.
 */
export function parseImportedPaletteJson(rawJson: string): {
  name?: string;
  colors: string[];
} {
  const parsed: unknown = JSON.parse(rawJson);

  let rawColors: unknown[] = [];
  let name: string | undefined;

  if (Array.isArray(parsed)) {
    rawColors = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (typeof obj.name === 'string' && obj.name.trim()) {
      name = obj.name.trim().slice(0, 48);
    }
    if (Array.isArray(obj.colors)) {
      rawColors = obj.colors;
    }
  }

  const validHexes: string[] = [];
  for (const entry of rawColors) {
    if (validHexes.length >= 16) break;
    let candidate = '';
    if (typeof entry === 'string') {
      candidate = entry;
    } else if (entry && typeof entry === 'object' && typeof (entry as { hex?: unknown }).hex === 'string') {
      candidate = (entry as { hex: string }).hex;
    }
    if (isValidHex(candidate)) {
      validHexes.push(normalizeHex(candidate));
    }
  }

  if (validHexes.length === 0) {
    throw new Error('No valid hex colors found in palette JSON.');
  }

  return { name, colors: validHexes };
}
