import { RenderMetrics, SourceImageInfo, StudioConfig } from '../types/studio';
import { buildFontString, GlyphAtlasCache } from './glyphAtlas';
import {
  applyPreProcessingFilters,
  CELL_HEIGHT,
  CELL_WIDTH,
  computeGridDimensions,
  mapCellCharacter,
  prepareSortedPalette,
  quantizeCellColorIndex,
  RgbColor,
} from './mathFilters';

export class AsciiRenderEngine {
  private sampleCanvas: HTMLCanvasElement;
  private sampleCtx: CanvasRenderingContext2D;
  private blurCanvas: HTMLCanvasElement;
  private blurCtx: CanvasRenderingContext2D;
  private glowCanvas: HTMLCanvasElement;
  private glowCtx: CanvasRenderingContext2D;
  private atlas = new GlyphAtlasCache();

  // Reusable zero-allocation typed buffers
  private allocatedPixels = 0;
  private rawRgba = new Uint8ClampedArray(0);
  private tempRgb = new Float32Array(0);
  private filteredRgb = new Float32Array(0);
  private luminance = new Float32Array(0);

  // Cached grid state for instant TXT/SVG export and incremental updates
  private lastCols = 0;
  private lastRows = 0;
  private lastChars: string[] = [];
  private lastColorHexes: string[] = [];
  private lastPaletteIndices = new Uint16Array(0);

  // Dirty-stage cache keys
  private stage1Key = '';
  private stage2Key = '';

  constructor() {
    this.sampleCanvas = document.createElement('canvas');
    this.blurCanvas = document.createElement('canvas');
    this.glowCanvas = document.createElement('canvas');

    const sCtx = this.sampleCanvas.getContext('2d', { willReadFrequently: true });
    const bCtx = this.blurCanvas.getContext('2d');
    const gCtx = this.glowCanvas.getContext('2d');

    if (!sCtx || !bCtx || !gCtx) {
      throw new Error('Failed to initialize offscreen 2D contexts for AsciiRenderEngine');
    }

    this.sampleCtx = sCtx;
    this.blurCtx = bCtx;
    this.glowCtx = gCtx;
  }

  private ensureBuffers(totalPixels: number): void {
    if (totalPixels === this.allocatedPixels) return;
    this.allocatedPixels = totalPixels;
    this.tempRgb = new Float32Array(totalPixels * 3);
    this.filteredRgb = new Float32Array(totalPixels * 3);
    this.luminance = new Float32Array(totalPixels);
    this.lastChars = new Array<string>(totalPixels);
    this.lastColorHexes = new Array<string>(totalPixels);
    this.lastPaletteIndices = new Uint16Array(totalPixels);
  }

  private runStage1(
    source: SourceImageInfo,
    cols: number,
    rows: number,
    blur: number
  ): void {
    const nextKey = `${source.name}|${source.width}x${source.height}|${cols}x${rows}|${blur}`;
    if (nextKey === this.stage1Key && this.rawRgba.length === cols * rows * 4) {
      return;
    }

    this.stage1Key = nextKey;
    this.stage2Key = ''; // Invalidate downstream stages

    this.sampleCanvas.width = cols;
    this.sampleCanvas.height = rows;
    const sCtx = this.sampleCtx;
    sCtx.clearRect(0, 0, cols, rows);
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = 'high';

    if (blur > 0) {
      // Edge-safe blur on proportional intermediate canvas prevents dark border halos
      const scale = Math.min(1, 320 / Math.max(source.width, source.height));
      const bw = Math.max(cols, Math.round(source.width * scale));
      const bh = Math.max(rows, Math.round(source.height * scale));
      const pad = Math.ceil(blur * 2);

      this.blurCanvas.width = bw + pad * 2;
      this.blurCanvas.height = bh + pad * 2;
      const bCtx = this.blurCtx;
      bCtx.save();
      bCtx.clearRect(0, 0, this.blurCanvas.width, this.blurCanvas.height);
      bCtx.filter = `blur(${(blur * 0.75).toFixed(2)}px)`;
      // Draw stretched edge backdrop then crisp interior so edge pixels clamp cleanly
      bCtx.drawImage(source.image, 0, 0, this.blurCanvas.width, this.blurCanvas.height);
      bCtx.drawImage(source.image, pad, pad, bw, bh);
      bCtx.restore();

      sCtx.drawImage(this.blurCanvas, pad, pad, bw, bh, 0, 0, cols, rows);
    } else {
      sCtx.filter = 'none';
      sCtx.drawImage(source.image, 0, 0, cols, rows);
    }

    const imageData = sCtx.getImageData(0, 0, cols, rows);
    this.rawRgba = imageData.data;
  }

  private runStage2(cols: number, rows: number, config: StudioConfig): void {
    const f = config.filters;
    const nextKey = `${this.stage1Key}|${f.brightness}|${f.contrast}|${f.saturation}|${f.vibrance}|${f.highlights}|${f.shadows}|${f.sharpen}|${f.noise}|${f.noiseSeed}`;
    if (nextKey === this.stage2Key) {
      return;
    }

    this.stage2Key = nextKey;
    applyPreProcessingFilters(
      this.rawRgba,
      cols,
      rows,
      f,
      this.tempRgb,
      this.filteredRgb,
      this.luminance
    );
  }

  private runStage3And4(
    cols: number,
    rows: number,
    config: StudioConfig,
    sortedPalette: RgbColor[]
  ): { uniqueChars: string[] } {
    const charArray = Array.from(config.ascii.characterSet);
    const injectArray = Array.from(config.ascii.injectCharacters);
    const charOffset = config.ascii.characterOffset;
    const usePalette = config.ascii.usePalette;
    const quantizeMode = config.color.quantizeMode;

    const uniqueSet = new Set<string>([' ']);
    for (const ch of charArray) uniqueSet.add(ch);
    for (const ch of injectArray) uniqueSet.add(ch);

    const totalPixels = cols * rows;
    const rawRgba = this.rawRgba;
    const filteredRgb = this.filteredRgb;
    const luminance = this.luminance;
    const lastChars = this.lastChars;
    const lastColorHexes = this.lastColorHexes;
    const lastPaletteIndices = this.lastPaletteIndices;

    for (let row = 0; row < rows; row++) {
      const rowOffset = row * cols;
      for (let col = 0; col < cols; col++) {
        const i = rowOffset + col;
        const alpha = rawRgba[i * 4 + 3];
        const lum = luminance[i];

        const ch = mapCellCharacter(
          lum,
          alpha,
          col,
          row,
          cols,
          charArray,
          charOffset,
          injectArray
        );
        lastChars[i] = ch;

        if (ch === ' ') {
          lastPaletteIndices[i] = 0;
          lastColorHexes[i] = '';
          continue;
        }

        const p3 = i * 3;
        const r255 = Math.round(filteredRgb[p3] * 255);
        const g255 = Math.round(filteredRgb[p3 + 1] * 255);
        const b255 = Math.round(filteredRgb[p3 + 2] * 255);

        if (usePalette) {
          const pIdx = quantizeCellColorIndex(
            lum,
            r255,
            g255,
            b255,
            sortedPalette,
            quantizeMode
          );
          lastPaletteIndices[i] = pIdx;
          lastColorHexes[i] = sortedPalette[pIdx].hex;
        } else {
          // Quantize RGB to 5-bit buckets (step 8) for ultra-fast color batching while visually seamless
          const rq = Math.min(255, (r255 >> 3) << 3);
          const gq = Math.min(255, (g255 >> 3) << 3);
          const bq = Math.min(255, (b255 >> 3) << 3);
          lastPaletteIndices[i] = 0;
          lastColorHexes[i] = `rgb(${rq},${gq},${bq})`;
        }
      }
    }

    this.lastCols = cols;
    this.lastRows = rows;
    if (totalPixels === 0) {
      return { uniqueChars: [' '] };
    }
    return { uniqueChars: Array.from(uniqueSet) };
  }

  private applyPhosphorGlow(
    targetCanvas: HTMLCanvasElement,
    targetCtx: CanvasRenderingContext2D,
    glowAmount: number
  ): void {
    if (glowAmount <= 0) return;

    const gw = Math.max(1, Math.round(targetCanvas.width * 0.25));
    const gh = Math.max(1, Math.round(targetCanvas.height * 0.25));
    this.glowCanvas.width = gw;
    this.glowCanvas.height = gh;

    const gCtx = this.glowCtx;
    gCtx.save();
    gCtx.clearRect(0, 0, gw, gh);
    const radius = 2 + (glowAmount / 100) * 10;
    gCtx.filter = `blur(${radius.toFixed(1)}px)`;
    gCtx.drawImage(targetCanvas, 0, 0, gw, gh);
    gCtx.restore();

    targetCtx.save();
    targetCtx.globalCompositeOperation = 'screen';
    targetCtx.globalAlpha = Math.min(0.85, (glowAmount / 100) * 0.85);
    targetCtx.drawImage(this.glowCanvas, 0, 0, targetCanvas.width, targetCanvas.height);
    targetCtx.restore();
  }

  /**
   * Executes the full 5-stage pipeline onto the live preview canvas at 60 FPS.
   */
  public renderToCanvas(
    targetCanvas: HTMLCanvasElement,
    source: SourceImageInfo,
    config: StudioConfig
  ): RenderMetrics {
    const startTime = performance.now();
    const dims = computeGridDimensions(source.width, source.height, config.ascii.depth);
    const { cols, rows, canvasWidth, canvasHeight } = dims;
    const totalPixels = cols * rows;

    this.ensureBuffers(totalPixels);
    this.runStage1(source, cols, rows, config.filters.blur);
    this.runStage2(cols, rows, config);

    const sortedPalette = prepareSortedPalette(
      config.color.colors,
      config.color.colorDepth
    );
    const { uniqueChars } = this.runStage3And4(cols, rows, config, sortedPalette);

    // Stage 5: Render to Target Canvas
    if (targetCanvas.width !== canvasWidth || targetCanvas.height !== canvasHeight) {
      targetCanvas.width = canvasWidth;
      targetCanvas.height = canvasHeight;
    }

    const ctx = targetCanvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not obtain target 2D canvas context');
    }

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    if (!config.ascii.transparentBackground) {
      ctx.fillStyle = config.ascii.backgroundColor;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }

    if (config.ascii.usePalette) {
      const { canvas: atlasCanvas, charToCol } = this.atlas.ensureAtlas(
        config.ascii.fontStyle,
        uniqueChars,
        sortedPalette
      );

      const chars = this.lastChars;
      const pIndices = this.lastPaletteIndices;

      for (let row = 0; row < rows; row++) {
        const dy = row * CELL_HEIGHT;
        const rowOffset = row * cols;
        for (let col = 0; col < cols; col++) {
          const i = rowOffset + col;
          const ch = chars[i];
          if (ch === ' ') continue;
          const charCol = charToCol.get(ch);
          if (charCol === undefined) continue;

          const sx = charCol * CELL_WIDTH;
          const sy = pIndices[i] * CELL_HEIGHT;
          ctx.drawImage(
            atlasCanvas,
            sx,
            sy,
            CELL_WIDTH,
            CELL_HEIGHT,
            col * CELL_WIDTH,
            dy,
            CELL_WIDTH,
            CELL_HEIGHT
          );
        }
      }
    } else {
      // Original RGB Mode: batch draw calls by color bucket
      const buckets = new Map<string, number[]>();
      const chars = this.lastChars;
      const hexes = this.lastColorHexes;

      for (let i = 0; i < totalPixels; i++) {
        const ch = chars[i];
        if (ch === ' ') continue;
        const color = hexes[i];
        let list = buckets.get(color);
        if (!list) {
          list = [];
          buckets.set(color, list);
        }
        list.push(i);
      }

      ctx.font = buildFontString(config.ascii.fontStyle, 1);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      const halfW = CELL_WIDTH * 0.5;
      const halfH = CELL_HEIGHT * 0.52;

      for (const [color, indices] of buckets) {
        ctx.fillStyle = color;
        for (let k = 0; k < indices.length; k++) {
          const idx = indices[k];
          const row = Math.floor(idx / cols);
          const col = idx - row * cols;
          ctx.fillText(chars[idx], col * CELL_WIDTH + halfW, row * CELL_HEIGHT + halfH);
        }
      }
    }

    if (config.ascii.glow > 0) {
      this.applyPhosphorGlow(targetCanvas, ctx, config.ascii.glow);
    }

    const renderMs = performance.now() - startTime;
    return {
      cols,
      rows,
      canvasWidth,
      canvasHeight,
      renderMs,
    };
  }

  /**
   * Generates crisp, full-resolution vector-rendered PNG Data URL (default 1.5x or 2x scale).
   */
  public exportPngDataUrl(
    source: SourceImageInfo,
    config: StudioConfig,
    scale = 2
  ): string {
    const dims = computeGridDimensions(source.width, source.height, config.ascii.depth);
    const { cols, rows, canvasWidth, canvasHeight } = dims;
    const totalPixels = cols * rows;

    this.ensureBuffers(totalPixels);
    this.runStage1(source, cols, rows, config.filters.blur);
    this.runStage2(cols, rows, config);
    const sortedPalette = prepareSortedPalette(
      config.color.colors,
      config.color.colorDepth
    );
    this.runStage3And4(cols, rows, config, sortedPalette);

    // Cap max dimension at 6000px so ultra-high depth doesn't exceed browser canvas limits
    const maxDim = Math.max(canvasWidth * scale, canvasHeight * scale);
    const safeScale = maxDim > 6000 ? 6000 / Math.max(canvasWidth, canvasHeight) : scale;

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = Math.round(canvasWidth * safeScale);
    exportCanvas.height = Math.round(canvasHeight * safeScale);
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize PNG export canvas');
    }

    if (!config.ascii.transparentBackground) {
      ctx.fillStyle = config.ascii.backgroundColor;
      ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    }

    const buckets = new Map<string, number[]>();
    const chars = this.lastChars;
    const hexes = this.lastColorHexes;

    for (let i = 0; i < totalPixels; i++) {
      const ch = chars[i];
      if (ch === ' ') continue;
      const color = hexes[i];
      let list = buckets.get(color);
      if (!list) {
        list = [];
        buckets.set(color, list);
      }
      list.push(i);
    }

    const cw = CELL_WIDTH * safeScale;
    const chH = CELL_HEIGHT * safeScale;
    ctx.font = buildFontString(config.ascii.fontStyle, safeScale);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';

    for (const [color, indices] of buckets) {
      ctx.fillStyle = color;
      for (let k = 0; k < indices.length; k++) {
        const idx = indices[k];
        const row = Math.floor(idx / cols);
        const col = idx - row * cols;
        ctx.fillText(chars[idx], col * cw + cw * 0.5, row * chH + chH * 0.52);
      }
    }

    if (config.ascii.glow > 0) {
      this.applyPhosphorGlow(exportCanvas, ctx, config.ascii.glow);
    }

    return exportCanvas.toDataURL('image/png');
  }

  /**
   * Exports the exact character grid as raw UTF-8 plain text.
   */
  public exportPlainText(): string {
    const lines: string[] = [];
    for (let r = 0; r < this.lastRows; r++) {
      const start = r * this.lastCols;
      lines.push(this.lastChars.slice(start, start + this.lastCols).join(''));
    }
    return lines.join('\n');
  }

  /**
   * Exports scalable vector SVG grouping contiguous runs of identical colors.
   */
  public exportSvg(config: StudioConfig): string {
    const width = this.lastCols * CELL_WIDTH;
    const height = this.lastRows * CELL_HEIGHT;
    const fontFamily =
      config.ascii.fontStyle === 'Pixel Mono'
        ? 'VT323, JetBrains Mono, Consolas, monospace'
        : 'JetBrains Mono, Consolas, Courier New, monospace';
    const fontWeight = config.ascii.fontStyle === 'Bold' ? '700' : '500';
    const fontStyle = config.ascii.fontStyle === 'Italic' ? 'italic' : 'normal';
    const fontSize = config.ascii.fontStyle === 'Pixel Mono' ? 20 : 17;

    const escapeXml = (s: string) =>
      s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const rowsSvg: string[] = [];
    for (let r = 0; r < this.lastRows; r++) {
      const y = (r * CELL_HEIGHT + CELL_HEIGHT * 0.78).toFixed(1);
      const rowOffset = r * this.lastCols;
      let c = 0;
      while (c < this.lastCols) {
        const ch = this.lastChars[rowOffset + c];
        if (ch === ' ') {
          c++;
          continue;
        }
        const color = this.lastColorHexes[rowOffset + c];
        const startCol = c;
        let run = ch;
        c++;
        while (
          c < this.lastCols &&
          this.lastChars[rowOffset + c] !== ' ' &&
          this.lastColorHexes[rowOffset + c] === color
        ) {
          run += this.lastChars[rowOffset + c];
          c++;
        }
        const x = (startCol * CELL_WIDTH).toFixed(1);
        rowsSvg.push(
          `  <text x="${x}" y="${y}" fill="${color}" xml:space="preserve">${escapeXml(run)}</text>`
        );
      }
    }

    const bgRect = config.ascii.transparentBackground
      ? ''
      : `  <rect width="${width}" height="${height}" fill="${config.ascii.backgroundColor}"/>\n`;

    return [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
      bgRect +
        `  <g font-family="${fontFamily}" font-size="${fontSize}" font-weight="${fontWeight}" font-style="${fontStyle}" letter-spacing="0">`,
      ...rowsSvg,
      '  </g>',
      '</svg>',
    ].join('\n');
  }
}
