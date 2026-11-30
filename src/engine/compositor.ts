import {
  CanvasConfig,
  EffectLayer,
  ProjectImageAsset,
  RenderMetrics,
  StudioDocument,
} from '../types/studio';
import { clamp, prepareColorContext } from './colorEngine';
import { getEffectProcessor, isLayerAnimated } from './effects';
import { SourceAdjustmentCache } from './imageAdjustments';
import { PostProcessor } from './postProcess';

interface CachedLayerCanvas {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  signature: string;
}

interface CachedAdjustedData {
  signature: string;
  imageData: ImageData;
}

export function resolvePrimaryAsset(
  assets: ProjectImageAsset[],
  primaryAssetId: string
): ProjectImageAsset {
  return assets.find((a) => a.id === primaryAssetId) ?? assets[0];
}

export function resolveLayerAsset(
  layer: EffectLayer,
  assets: ProjectImageAsset[],
  primaryAssetId: string
): ProjectImageAsset {
  if (layer.sourceAssetId) {
    const specific = assets.find((a) => a.id === layer.sourceAssetId);
    if (specific) return specific;
  }
  return resolvePrimaryAsset(assets, primaryAssetId);
}

export function resolveOutputDimensions(
  primaryAsset: ProjectImageAsset,
  canvasCfg: CanvasConfig,
  maxAutoWidth = 1200
): { width: number; height: number } {
  const aspect = primaryAsset.height / Math.max(1, primaryAsset.width);
  let width: number;
  if (canvasCfg.outputWidth > 0) {
    width = clamp(Math.round(canvasCfg.outputWidth), 256, 4096);
  } else {
    width = clamp(primaryAsset.width < 768 ? 768 : primaryAsset.width, 320, maxAutoWidth);
  }
  const height = Math.max(64, Math.round(width * aspect));
  return { width, height };
}

export function hasAnyAnimatedVisibleLayer(doc: StudioDocument): boolean {
  return doc.layers.some(
    (l) => l.visible && isLayerAnimated(l.effectType, l.effectSettings)
  );
}

/**
 * Multi-Layer, Multi-Image Blend Compositor with per-layer offscreen canvas caching
 * and per-layer adjusted ImageData caching.
 */
export class LayerCompositor {
  private layerCache = new Map<string, CachedLayerCanvas>();
  private adjustedCache = new Map<string, CachedAdjustedData>();
  private adjuster = new SourceAdjustmentCache();
  private postProcessor = new PostProcessor();
  private lastFrameTs = 0;
  private smoothedFps = 60;

  private getOrCreateLayerCanvas(layerId: string): CachedLayerCanvas {
    let entry = this.layerCache.get(layerId);
    if (!entry) {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Failed to create layer canvas 2D context');
      entry = { canvas, ctx, signature: '' };
      this.layerCache.set(layerId, entry);
    }
    return entry;
  }

  private getAdjustedSourceData(
    layer: EffectLayer,
    asset: ProjectImageAsset,
    width: number,
    height: number
  ): ImageData {
    const sig = `${asset.id}|${asset.width}x${asset.height}|${width}x${height}|${JSON.stringify(layer.transform)}|${JSON.stringify(layer.adjustments)}`;
    const existing = this.adjustedCache.get(layer.id);
    if (existing && existing.signature === sig) {
      return existing.imageData;
    }
    const imageData = this.adjuster.sampleAdjusted(
      asset.image,
      width,
      height,
      layer.adjustments,
      layer.transform
    );
    this.adjustedCache.set(layer.id, { signature: sig, imageData });
    return imageData;
  }

  public pruneUnusedCaches(activeIds: Set<string>): void {
    for (const id of this.layerCache.keys()) {
      if (!activeIds.has(id)) {
        this.layerCache.delete(id);
        this.adjustedCache.delete(id);
      }
    }
  }

  public renderToCanvas(
    targetCanvas: HTMLCanvasElement,
    assets: ProjectImageAsset[],
    primaryAssetId: string,
    doc: StudioDocument,
    timeMs: number,
    overrideMaxAutoWidth?: number
  ): RenderMetrics {
    const t0 = performance.now();
    const primaryAsset = resolvePrimaryAsset(assets, primaryAssetId);
    const { width, height } = resolveOutputDimensions(
      primaryAsset,
      doc.canvas,
      overrideMaxAutoWidth ?? 1120
    );

    if (targetCanvas.width !== width || targetCanvas.height !== height) {
      targetCanvas.width = width;
      targetCanvas.height = height;
    }

    const masterCtx = targetCanvas.getContext('2d', { willReadFrequently: true });
    if (!masterCtx) {
      throw new Error('Could not obtain master canvas 2D context');
    }

    const activeIds = new Set(doc.layers.map((l) => l.id));
    this.pruneUnusedCaches(activeIds);

    masterCtx.save();
    masterCtx.globalAlpha = 1;
    masterCtx.globalCompositeOperation = 'source-over';
    masterCtx.clearRect(0, 0, width, height);
    if (!doc.canvas.transparentBackground) {
      masterCtx.fillStyle = doc.canvas.backgroundColor;
      masterCtx.fillRect(0, 0, width, height);
    }

    let visibleCount = 0;
    let animatedAny = false;

    for (let i = 0; i < doc.layers.length; i++) {
      const layer = doc.layers[i];
      if (!layer.visible || layer.opacity <= 0) continue;
      visibleCount++;

      const animated = isLayerAnimated(layer.effectType, layer.effectSettings);
      if (animated) animatedAny = true;

      const asset = resolveLayerAsset(layer, assets, primaryAssetId);
      const entry = this.getOrCreateLayerCanvas(layer.id);
      const layerSig = animated
        ? ''
        : `${asset.id}|${width}x${height}|${layer.effectType}|${JSON.stringify(layer.transform)}|${JSON.stringify(layer.effectSettings)}|${JSON.stringify(layer.adjustments)}|${JSON.stringify(layer.colorConfig)}`;

      if (
        animated ||
        entry.signature !== layerSig ||
        entry.canvas.width !== width ||
        entry.canvas.height !== height
      ) {
        if (entry.canvas.width !== width || entry.canvas.height !== height) {
          entry.canvas.width = width;
          entry.canvas.height = height;
        }
        entry.ctx.clearRect(0, 0, width, height);

        const sourceData = this.getAdjustedSourceData(layer, asset, width, height);
        const colorCtx = prepareColorContext(layer.colorConfig);
        const processor = getEffectProcessor(layer.effectType);

        processor.render({
          ctx: entry.ctx,
          sourceData,
          width,
          height,
          settings: layer.effectSettings,
          colorConfig: layer.colorConfig,
          colorCtx,
          timeMs,
        });

        entry.signature = layerSig;
      }

      masterCtx.globalAlpha = clamp(layer.opacity, 0, 1);
      masterCtx.globalCompositeOperation = layer.blendMode;
      masterCtx.drawImage(entry.canvas, 0, 0);
    }

    masterCtx.restore();

    this.postProcessor.apply(targetCanvas, masterCtx, doc.postProcess, timeMs);

    const now = performance.now();
    const renderMs = now - t0;

    if (this.lastFrameTs > 0 && animatedAny) {
      const dt = Math.max(1, now - this.lastFrameTs);
      const instFps = Math.min(120, 1000 / dt);
      this.smoothedFps = this.smoothedFps * 0.8 + instFps * 0.2;
    } else {
      this.smoothedFps = Math.min(60, Math.round(1000 / Math.max(16.6, renderMs)));
    }
    this.lastFrameTs = now;

    return {
      canvasWidth: width,
      canvasHeight: height,
      renderMs,
      fps: Math.round(this.smoothedFps),
      activeLayers: visibleCount,
      isAnimated: animatedAny,
    };
  }
}
