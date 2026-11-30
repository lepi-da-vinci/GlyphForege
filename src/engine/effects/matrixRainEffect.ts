import { MatrixRainEffectSettings } from '../../types/studio';
import { clamp, resolvePixelColor } from '../colorEngine';
import { EffectProcessor, sampleCellAverage } from './types';

const MATRIX_GLYPHS = Array.from(
  'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789#$%&*+=-<>'
);

function colHash(n: number): number {
  let h = (n * 374761393 + 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export const matrixRainEffect: EffectProcessor = {
  id: 'matrix-rain',
  name: 'Matrix Rain',
  shortLabel: 'Matrix',
  category: 'Glitch & Motion',
  isAnimated: () => true,

  render({ ctx, sourceData, width, height, settings: rawSettings, colorCtx, timeMs }) {
    const settings = rawSettings as unknown as MatrixRainEffectSettings;
    const cellSize = clamp(Math.round(Number(settings.cellSize ?? 14)), 8, 28);
    const speed = clamp(Number(settings.speed ?? 1.0), 0.2, 3.0);
    const trailLength = clamp(Math.round(Number(settings.trailLength ?? 14)), 4, 30);
    const density = clamp(Number(settings.density ?? 0.78), 0.2, 1.0);

    const cols = Math.max(1, Math.floor(width / cellSize));
    const rows = Math.max(1, Math.floor(height / cellSize));
    const tSec = timeMs * 0.001 * speed;

    ctx.font = `700 ${Math.round(cellSize * 0.92)}px "JetBrains Mono", Consolas, monospace`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';

    const avg: [number, number, number, number] = [0, 0, 0, 0];
    const rgb: [number, number, number] = [0, 0, 0];

    for (let c = 0; c < cols; c++) {
      if (colHash(c + 11) > density) continue;

      const colSpeed = 6 + colHash(c + 37) * 14;
      const phase = colHash(c + 97) * (rows + trailLength);
      const cycleLen = rows + trailLength + 6;
      const headRow = (phase + tSec * colSpeed) % cycleLen;

      for (let r = 0; r < rows; r++) {
        let dist = headRow - r;
        if (dist < 0) dist += cycleLen;
        if (dist > trailLength) continue;

        const x0 = c * cellSize;
        const y0 = r * cellSize;
        sampleCellAverage(sourceData.data, width, height, x0, y0, x0 + cellSize, y0 + cellSize, avg);
        const lum = (0.299 * avg[0] + 0.587 * avg[1] + 0.114 * avg[2]) / 255;

        const trailFade = 1 - dist / trailLength;
        const portraitBoost = avg[3] < 16 ? 0.08 : 0.18 + lum * 1.15;
        const finalBrightness = clamp(trailFade * portraitBoost, 0, 1);
        if (finalBrightness < 0.05) continue;

        const glyphTick = Math.floor(tSec * 6 + c * 7 + r * 13);
        const glyph = MATRIX_GLYPHS[Math.abs(glyphTick) % MATRIX_GLYPHS.length];

        if (dist < 1.1 && lum > 0.12) {
          // Bright leading drop head
          resolvePixelColor(avg[0], avg[1], avg[2], Math.min(1, lum + 0.35), colorCtx, rgb);
          ctx.fillStyle = `rgba(${Math.min(255, rgb[0] + 110)},${Math.min(255, rgb[1] + 110)},${Math.min(255, rgb[2] + 110)},${clamp(finalBrightness * 1.2, 0, 1).toFixed(2)})`;
        } else {
          resolvePixelColor(avg[0], avg[1], avg[2], finalBrightness, colorCtx, rgb);
          ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${clamp(finalBrightness, 0, 1).toFixed(2)})`;
        }

        ctx.fillText(glyph, x0 + cellSize * 0.5, y0 + cellSize * 0.52);
      }
    }
  },
};
