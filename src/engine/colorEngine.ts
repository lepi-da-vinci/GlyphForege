import { ColorConfig, PaletteColorItem, QuantizeMode } from '../types/studio';

export interface RgbColor {
  r: number; // 0..255
  g: number; // 0..255
  b: number; // 0..255
  hex: string;
  lum: number; // 0..255
}

export interface PreparedColorContext {
  mode: ColorConfig['mode'];
  intensity: number;
  tint: RgbColor;
  duotoneShadow: RgbColor;
  duotoneHighlight: RgbColor;
  sortedPalette: RgbColor[];
  quantizeMode: QuantizeMode;
}

export function clamp(val: number, min: number, max: number): number {
  return val < min ? min : val > max ? max : val;
}

export function isValidHex(input: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(input.trim());
}

export function normalizeHex(input: string, fallback = '#FFFFFF'): string {
  const cleaned = input.trim().toUpperCase();
  const withHash = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
  if (/^#[0-9A-F]{6}$/.test(withHash)) return withHash;
  if (/^#[0-9A-F]{3}$/.test(withHash)) {
    return `#${withHash[1]}${withHash[1]}${withHash[2]}${withHash[2]}${withHash[3]}${withHash[3]}`;
  }
  return fallback;
}

export function parseHexColor(hex: string): RgbColor {
  const norm = normalizeHex(hex, '#FFFFFF');
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  return { r, g, b, hex: norm, lum: 0.299 * r + 0.587 * g + 0.114 * b };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const rr = clamp(Math.round(r), 0, 255).toString(16).padStart(2, '0');
  const gg = clamp(Math.round(g), 0, 255).toString(16).padStart(2, '0');
  const bb = clamp(Math.round(b), 0, 255).toString(16).padStart(2, '0');
  return `#${rr}${gg}${bb}`.toUpperCase();
}

export function prepareSortedPalette(
  colors: PaletteColorItem[],
  colorDepth: number
): RgbColor[] {
  if (colors.length === 0) return [parseHexColor('#FFFFFF')];
  const k = clamp(Math.round(colorDepth), 1, colors.length);
  const slice = colors.slice(0, k).map((c) => parseHexColor(c.hex));
  slice.sort((a, b) => a.lum - b.lum);
  return slice;
}

export function prepareColorContext(cfg: ColorConfig): PreparedColorContext {
  return {
    mode: cfg.mode,
    intensity: clamp(cfg.intensity, 0, 2.5),
    tint: parseHexColor(cfg.tintColor),
    duotoneShadow: parseHexColor(cfg.duotoneShadow),
    duotoneHighlight: parseHexColor(cfg.duotoneHighlight),
    sortedPalette: prepareSortedPalette(cfg.colors, cfg.colorDepth),
    quantizeMode: cfg.quantizeMode,
  };
}

/**
 * Evaluates all 5 v2.0 Color Modes and writes RGB [0..255] into outTuple.
 */
export function resolvePixelColor(
  r255: number,
  g255: number,
  b255: number,
  lum01: number,
  ctx: PreparedColorContext,
  out: [number, number, number]
): void {
  const I = ctx.intensity;
  const lum = clamp(lum01, 0, 1);

  switch (ctx.mode) {
    case 'original': {
      out[0] = clamp(Math.round(r255 * I), 0, 255);
      out[1] = clamp(Math.round(g255 * I), 0, 255);
      out[2] = clamp(Math.round(b255 * I), 0, 255);
      return;
    }

    case 'inverted': {
      out[0] = clamp(Math.round((255 - r255) * I), 0, 255);
      out[1] = clamp(Math.round((255 - g255) * I), 0, 255);
      out[2] = clamp(Math.round((255 - b255) * I), 0, 255);
      return;
    }

    case 'monochrome': {
      const mod = clamp(lum * I, 0, 1);
      out[0] = Math.round(ctx.tint.r * mod);
      out[1] = Math.round(ctx.tint.g * mod);
      out[2] = Math.round(ctx.tint.b * mod);
      return;
    }

    case 'duotone': {
      const t = clamp(lum * I, 0, 1);
      const invT = 1 - t;
      out[0] = clamp(Math.round(invT * ctx.duotoneShadow.r + t * ctx.duotoneHighlight.r), 0, 255);
      out[1] = clamp(Math.round(invT * ctx.duotoneShadow.g + t * ctx.duotoneHighlight.g), 0, 255);
      out[2] = clamp(Math.round(invT * ctx.duotoneShadow.b + t * ctx.duotoneHighlight.b), 0, 255);
      return;
    }

    case 'palette': {
      const pal = ctx.sortedPalette;
      const k = pal.length;
      let idx = 0;
      if (k > 1) {
        if (ctx.quantizeMode === 'luminance') {
          idx = Math.min(k - 1, Math.floor(lum * k));
        } else {
          let bestDist = Infinity;
          for (let i = 0; i < k; i++) {
            const p = pal[i];
            const dr = r255 - p.r;
            const dg = g255 - p.g;
            const db = b255 - p.b;
            const d2 = dr * dr + dg * dg + db * db;
            if (d2 < bestDist) {
              bestDist = d2;
              idx = i;
            }
          }
        }
      }
      const chosen = pal[idx];
      out[0] = clamp(Math.round(chosen.r * I), 0, 255);
      out[1] = clamp(Math.round(chosen.g * I), 0, 255);
      out[2] = clamp(Math.round(chosen.b * I), 0, 255);
      return;
    }
  }
}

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
    } else if (
      entry &&
      typeof entry === 'object' &&
      typeof (entry as { hex?: unknown }).hex === 'string'
    ) {
      candidate = (entry as { hex: string }).hex;
    }
    if (isValidHex(candidate)) {
      validHexes.push(normalizeHex(candidate));
    }
  }

  if (validHexes.length === 0) {
    throw new Error('No valid hex colors found in JSON.');
  }

  return { name, colors: validHexes };
}
