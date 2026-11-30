import { ColorConfig, EffectType } from '../../types/studio';
import { PreparedColorContext } from '../colorEngine';

export interface EffectRenderContext {
  ctx: CanvasRenderingContext2D;
  sourceData: ImageData;
  width: number;
  height: number;
  settings: Record<string, unknown>;
  colorConfig: ColorConfig;
  colorCtx: PreparedColorContext;
  timeMs: number;
}

export interface EffectProcessor {
  id: EffectType;
  name: string;
  shortLabel: string;
  category: 'Typography' | 'Halftone & Dither' | 'Glitch & Motion' | 'Geometric & Ink';
  supportsVectorSvg?: boolean;
  isAnimated?: (settings: Record<string, unknown>) => boolean;
  render(params: EffectRenderContext): void;
  renderSvg?(
    sourceData: ImageData,
    width: number,
    height: number,
    settings: Record<string, unknown>,
    colorConfig: ColorConfig,
    colorCtx: PreparedColorContext
  ): string;
}

export function sampleCellAverage(
  data: Uint8ClampedArray,
  imgW: number,
  imgH: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  out: [number, number, number, number]
): void {
  const sx = Math.max(0, Math.floor(x0));
  const sy = Math.max(0, Math.floor(y0));
  const ex = Math.min(imgW, Math.max(sx + 1, Math.ceil(x1)));
  const ey = Math.min(imgH, Math.max(sy + 1, Math.ceil(y1)));

  let r = 0;
  let g = 0;
  let b = 0;
  let a = 0;
  let count = 0;

  // Stride step for large cells to stay 60 FPS
  const stepX = Math.max(1, Math.floor((ex - sx) / 4));
  const stepY = Math.max(1, Math.floor((ey - sy) / 4));

  for (let y = sy; y < ey; y += stepY) {
    const rowOff = y * imgW;
    for (let x = sx; x < ex; x += stepX) {
      const i = (rowOff + x) * 4;
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      a += data[i + 3];
      count++;
    }
  }

  if (count === 0) {
    out[0] = 0;
    out[1] = 0;
    out[2] = 0;
    out[3] = 0;
    return;
  }

  out[0] = r / count;
  out[1] = g / count;
  out[2] = b / count;
  out[3] = a / count;
}

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
