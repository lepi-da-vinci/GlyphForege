import { resolveCharSetString } from '../../constants/charSets';
import { AsciiEffectSettings, ColorConfig, FontStyleId } from '../../types/studio';
import { clamp, PreparedColorContext, resolvePixelColor, rgbToHex } from '../colorEngine';
import { EffectProcessor, escapeXml, sampleCellAverage } from './types';

function buildAsciiFont(fontStyle: FontStyleId, cellH: number): string {
  const px = Math.max(6, Math.round(cellH * 0.86));
  switch (fontStyle) {
    case 'Bold':
      return `700 ${px}px "JetBrains Mono", Consolas, "Courier New", monospace`;
    case 'Italic':
      return `italic 500 ${px}px "JetBrains Mono", Consolas, "Courier New", monospace`;
    case 'Pixel Mono':
      return `400 ${Math.round(px * 1.08)}px "VT323", "JetBrains Mono", monospace`;
    case 'Regular':
    default:
      return `500 ${px}px "JetBrains Mono", Consolas, "Courier New", monospace`;
  }
}

/**
 * Smooth, artist-calibrated cell sizing across Scale 1.0..10.0:
 * - Scale 1.0 -> 5 x 7 px (ultra-crisp micro portrait)
 * - Scale 2.0 -> 7 x 10 px (high-detail studio default)
 * - Scale 5.0 -> 14 x 20 px (bold retro terminal)
 * - Scale 10.0 -> 24 x 34 px (chunky stylized without huge stretched 65px pillars)
 */
export function computeAsciiCellMetrics(settings: AsciiEffectSettings) {
  const scale = clamp(Number(settings.scale ?? 2), 1, 10);
  const spacing = clamp(Number(settings.spacing ?? 0), -2, 10);
  const cellW = Math.max(5, Math.round(3 + scale * 2.1));
  const cellH = Math.max(7, Math.round(cellW * 1.42));
  const stepX = Math.max(4, cellW + spacing);
  const stepY = Math.max(5, cellH + spacing);
  return { cellW, cellH, stepX, stepY };
}

export function extractAsciiPlainText(
  sourceData: ImageData,
  width: number,
  height: number,
  rawSettings: Record<string, unknown>
): string {
  const settings = rawSettings as unknown as AsciiEffectSettings;
  const { stepX, stepY } = computeAsciiCellMetrics(settings);
  const cols = Math.max(1, Math.floor(width / stepX));
  const rows = Math.max(1, Math.floor(height / stepY));
  const chars = Array.from(resolveCharSetString(settings.charSetId, settings.customChars));
  const inject = Array.from(settings.injectText ?? '');
  const charOffset = clamp(Number(settings.charOffset ?? 0), 0, 10);
  const invert = Boolean(settings.invertLuminance);

  const avg: [number, number, number, number] = [0, 0, 0, 0];
  const lines: string[] = [];

  for (let r = 0; r < rows; r++) {
    let line = '';
    const y0 = r * stepY;
    for (let c = 0; c < cols; c++) {
      const x0 = c * stepX;
      sampleCellAverage(sourceData.data, width, height, x0, y0, x0 + stepX, y0 + stepY, avg);
      if (avg[3] < 16) {
        line += ' ';
        continue;
      }
      let lum = (0.299 * avg[0] + 0.587 * avg[1] + 0.114 * avg[2]) / 255;
      if (invert) lum = 1 - lum;
      if (lum < 0.03) {
        line += ' ';
        continue;
      }
      if (inject.length > 0 && lum >= 0.25) {
        line += inject[(c + r * cols) % inject.length];
      } else {
        const len = chars.length;
        const idxBase = Math.min(len - 1, Math.floor(lum * (len - 1)));
        const shift = Math.round((charOffset / 10) * len);
        line += chars[(idxBase + shift) % len];
      }
    }
    lines.push(line);
  }
  return lines.join('\n');
}

export const asciiEffect: EffectProcessor = {
  id: 'ascii',
  name: 'ASCII',
  shortLabel: 'ASCII',
  category: 'Typography',
  supportsVectorSvg: true,

  render({ ctx, sourceData, width, height, settings: rawSettings, colorConfig, colorCtx }) {
    const settings = rawSettings as unknown as AsciiEffectSettings;
    const { cellW, cellH, stepX, stepY } = computeAsciiCellMetrics(settings);
    const cols = Math.max(1, Math.floor(width / stepX));
    const rows = Math.max(1, Math.floor(height / stepY));
    const offsetX = (width - cols * stepX) * 0.5;
    const offsetY = (height - rows * stepY) * 0.5;

    const chars = Array.from(resolveCharSetString(settings.charSetId, settings.customChars));
    const inject = Array.from(settings.injectText ?? '');
    const charOffset = clamp(Number(settings.charOffset ?? 0), 0, 10);
    const invert = Boolean(settings.invertLuminance);
    const bgCellFill = Boolean(colorConfig.bgCellFill);

    const avg: [number, number, number, number] = [0, 0, 0, 0];
    const rgb: [number, number, number] = [0, 0, 0];

    // Bucket draw commands by quantized color string to minimize fillStyle state changes
    const buckets = new Map<string, Array<{ ch: string; x: number; y: number }>>();

    const shift = Math.round((charOffset / 10) * chars.length);

    for (let r = 0; r < rows; r++) {
      const y0 = offsetY + r * stepY;
      const cy = y0 + cellH * 0.52;
      for (let c = 0; c < cols; c++) {
        const x0 = offsetX + c * stepX;
        sampleCellAverage(sourceData.data, width, height, x0, y0, x0 + stepX, y0 + stepY, avg);
        if (avg[3] < 16) continue;

        const lumRaw = (0.299 * avg[0] + 0.587 * avg[1] + 0.114 * avg[2]) / 255;
        const lum = invert ? 1 - lumRaw : lumRaw;
        if (lum < 0.03) continue;

        resolvePixelColor(avg[0], avg[1], avg[2], lum, colorCtx, rgb);

        if (bgCellFill) {
          ctx.fillStyle = `rgba(${Math.round(rgb[0] * 0.3)},${Math.round(rgb[1] * 0.3)},${Math.round(rgb[2] * 0.3)},0.85)`;
          ctx.fillRect(x0, y0, cellW, cellH);
        }

        let ch: string;
        if (inject.length > 0 && lum >= 0.25) {
          ch = inject[(c + r * cols) % inject.length];
        } else {
          const idxBase = Math.min(chars.length - 1, Math.floor(lum * (chars.length - 1)));
          ch = chars[(idxBase + shift) % chars.length];
        }
        if (ch === ' ') continue;

        // Quantize to 5-bit buckets for fast fillStyle batching while visually lossless
        const rq = Math.min(255, (rgb[0] >> 3) << 3);
        const gq = Math.min(255, (rgb[1] >> 3) << 3);
        const bq = Math.min(255, (rgb[2] >> 3) << 3);
        const key = `rgb(${rq},${gq},${bq})`;

        let list = buckets.get(key);
        if (!list) {
          list = [];
          buckets.set(key, list);
        }
        list.push({ ch, x: x0 + cellW * 0.5, y: cy });
      }
    }

    ctx.font = buildAsciiFont(settings.fontStyle ?? 'Regular', cellH);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';

    const maxGlyphW = Math.max(3, cellW * 0.94);

    for (const [color, items] of buckets) {
      ctx.fillStyle = color;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        // Render shade blocks cleanly inside exact cell bounds so Scale 1..10 never overflows or stretches awkwardly
        if (it.ch === '█') {
          const bw = cellW * 0.88;
          const bh = cellH * 0.84;
          ctx.fillRect(it.x - bw * 0.5, it.y - bh * 0.5, bw, bh);
        } else if (it.ch === '▓' || it.ch === '▒' || it.ch === '░') {
          const bw = cellW * 0.88;
          const bh = cellH * 0.84;
          const prevAlpha = ctx.globalAlpha;
          ctx.globalAlpha = prevAlpha * (it.ch === '▓' ? 0.72 : it.ch === '▒' ? 0.46 : 0.24);
          ctx.fillRect(it.x - bw * 0.5, it.y - bh * 0.5, bw, bh);
          ctx.globalAlpha = prevAlpha;
        } else {
          ctx.fillText(it.ch, it.x, it.y, maxGlyphW);
        }
      }
    }
  },

  renderSvg(
    sourceData: ImageData,
    width: number,
    height: number,
    rawSettings: Record<string, unknown>,
    colorConfig: ColorConfig,
    colorCtx: PreparedColorContext
  ): string {
    const settings = rawSettings as unknown as AsciiEffectSettings;
    const { cellW, cellH, stepX, stepY } = computeAsciiCellMetrics(settings);
    const cols = Math.max(1, Math.floor(width / stepX));
    const rows = Math.max(1, Math.floor(height / stepY));
    const offsetX = (width - cols * stepX) * 0.5;
    const offsetY = (height - rows * stepY) * 0.5;

    const chars = Array.from(resolveCharSetString(settings.charSetId, settings.customChars));
    const inject = Array.from(settings.injectText ?? '');
    const charOffset = clamp(Number(settings.charOffset ?? 0), 0, 10);
    const invert = Boolean(settings.invertLuminance);
    const shift = Math.round((charOffset / 10) * chars.length);

    const avg: [number, number, number, number] = [0, 0, 0, 0];
    const rgb: [number, number, number] = [0, 0, 0];

    const fontFamily =
      settings.fontStyle === 'Pixel Mono'
        ? 'VT323, JetBrains Mono, monospace'
        : 'JetBrains Mono, Consolas, monospace';
    const fontWeight = settings.fontStyle === 'Bold' ? '700' : '500';
    const fontStyle = settings.fontStyle === 'Italic' ? 'italic' : 'normal';
    const fontSize = Math.max(6, Math.round(cellH * 0.92));

    const parts: string[] = [
      `<g font-family="${fontFamily}" font-size="${fontSize}" font-weight="${fontWeight}" font-style="${fontStyle}" text-anchor="middle">`,
    ];

    for (let r = 0; r < rows; r++) {
      const y0 = offsetY + r * stepY;
      const ty = (y0 + cellH * 0.78).toFixed(1);
      for (let c = 0; c < cols; c++) {
        const x0 = offsetX + c * stepX;
        sampleCellAverage(sourceData.data, width, height, x0, y0, x0 + stepX, y0 + stepY, avg);
        if (avg[3] < 16) continue;
        const lumRaw = (0.299 * avg[0] + 0.587 * avg[1] + 0.114 * avg[2]) / 255;
        const lum = invert ? 1 - lumRaw : lumRaw;
        if (lum < 0.03) continue;

        resolvePixelColor(avg[0], avg[1], avg[2], lum, colorCtx, rgb);
        const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);

        if (colorConfig.bgCellFill) {
          const bgHex = rgbToHex(rgb[0] * 0.3, rgb[1] * 0.3, rgb[2] * 0.3);
          parts.push(
            `<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${cellW}" height="${cellH}" fill="${bgHex}"/>`
          );
        }

        const ch =
          inject.length > 0 && lum >= 0.25
            ? inject[(c + r * cols) % inject.length]
            : chars[(Math.min(chars.length - 1, Math.floor(lum * (chars.length - 1))) + shift) % chars.length];

        if (ch === ' ') continue;
        parts.push(
          `<text x="${(x0 + cellW * 0.5).toFixed(1)}" y="${ty}" fill="${hex}">${escapeXml(ch)}</text>`
        );
      }
    }

    parts.push('</g>');
    return parts.join('\n');
  },
};
