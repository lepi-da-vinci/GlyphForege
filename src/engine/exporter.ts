import { BlendMode, ProjectImageAsset, StudioDocument } from '../types/studio';
import { prepareColorContext } from './colorEngine';
import {
  LayerCompositor,
  resolveLayerAsset,
  resolveOutputDimensions,
  resolvePrimaryAsset,
} from './compositor';
import { getEffectProcessor } from './effects';
import { extractAsciiPlainText } from './effects/asciiEffect';
import { SourceAdjustmentCache } from './imageAdjustments';

function blendModeToCss(mode: BlendMode): string {
  switch (mode) {
    case 'lighten':
      return 'lighten';
    case 'screen':
      return 'screen';
    case 'multiply':
      return 'multiply';
    case 'overlay':
      return 'overlay';
    case 'color-dodge':
      return 'color-dodge';
    case 'hard-light':
      return 'hard-light';
    case 'difference':
      return 'difference';
    case 'source-over':
    default:
      return 'normal';
  }
}

export function exportCompositedPng(
  assets: ProjectImageAsset[],
  primaryAssetId: string,
  doc: StudioDocument,
  timeMs: number,
  scale = 1
): string {
  const off = document.createElement('canvas');
  const primary = resolvePrimaryAsset(assets, primaryAssetId);
  const exportDoc: StudioDocument =
    scale !== 1
      ? {
          ...doc,
          canvas: {
            ...doc.canvas,
            outputWidth: Math.min(
              4096,
              Math.round(resolveOutputDimensions(primary, doc.canvas, 1600).width * scale)
            ),
          },
        }
      : doc;

  const comp = new LayerCompositor();
  comp.renderToCanvas(off, assets, primaryAssetId, exportDoc, timeMs, 2048);
  return off.toDataURL('image/png');
}

export function exportCompositedJpeg(
  assets: ProjectImageAsset[],
  primaryAssetId: string,
  doc: StudioDocument,
  timeMs: number,
  quality = 0.92,
  scale = 1
): string {
  const off = document.createElement('canvas');
  const primary = resolvePrimaryAsset(assets, primaryAssetId);
  const exportDoc: StudioDocument = {
    ...doc,
    canvas: {
      ...doc.canvas,
      transparentBackground: false,
      outputWidth:
        scale !== 1
          ? Math.min(
              4096,
              Math.round(resolveOutputDimensions(primary, doc.canvas, 1600).width * scale)
            )
          : doc.canvas.outputWidth,
    },
  };

  const comp = new LayerCompositor();
  comp.renderToCanvas(off, assets, primaryAssetId, exportDoc, timeMs, 2048);
  return off.toDataURL('image/jpeg', Math.min(1, Math.max(0.1, quality)));
}

export function exportVectorSvg(
  assets: ProjectImageAsset[],
  primaryAssetId: string,
  doc: StudioDocument,
  timeMs: number
): string {
  const primary = resolvePrimaryAsset(assets, primaryAssetId);
  const { width, height } = resolveOutputDimensions(primary, doc.canvas, 1200);
  const adjuster = new SourceAdjustmentCache();

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
  ];

  if (!doc.canvas.transparentBackground) {
    parts.push(`  <rect width="${width}" height="${height}" fill="${doc.canvas.backgroundColor}"/>`);
  }

  for (const layer of doc.layers) {
    if (!layer.visible || layer.opacity <= 0) continue;

    const proc = getEffectProcessor(layer.effectType);
    const asset = resolveLayerAsset(layer, assets, primaryAssetId);
    const sourceData = adjuster.sampleAdjusted(
      asset.image,
      width,
      height,
      layer.adjustments,
      layer.transform
    );
    const colorCtx = prepareColorContext(layer.colorConfig);
    const cssBlend = blendModeToCss(layer.blendMode);
    const styleAttr = cssBlend !== 'normal' ? ` style="mix-blend-mode:${cssBlend}"` : '';
    const opacityAttr =
      layer.opacity < 0.999 ? ` opacity="${layer.opacity.toFixed(3)}"` : '';

    if (proc.renderSvg) {
      const innerSvg = proc.renderSvg(
        sourceData,
        width,
        height,
        layer.effectSettings,
        layer.colorConfig,
        colorCtx
      );
      parts.push(`  <g id="${layer.id}"${opacityAttr}${styleAttr}>`);
      parts.push(innerSvg);
      parts.push(`  </g>`);
    } else {
      const layerCanvas = document.createElement('canvas');
      layerCanvas.width = width;
      layerCanvas.height = height;
      const lCtx = layerCanvas.getContext('2d');
      if (lCtx) {
        proc.render({
          ctx: lCtx,
          sourceData,
          width,
          height,
          settings: layer.effectSettings,
          colorConfig: layer.colorConfig,
          colorCtx,
          timeMs,
        });
        const pngData = layerCanvas.toDataURL('image/png');
        parts.push(
          `  <g id="${layer.id}"${opacityAttr}${styleAttr}><image href="${pngData}" width="${width}" height="${height}"/></g>`
        );
      }
    }
  }

  parts.push('</svg>');
  return parts.join('\n');
}

export function exportRawAsciiText(
  assets: ProjectImageAsset[],
  primaryAssetId: string,
  doc: StudioDocument
): string {
  const primary = resolvePrimaryAsset(assets, primaryAssetId);
  const { width, height } = resolveOutputDimensions(primary, doc.canvas, 1120);
  const adjuster = new SourceAdjustmentCache();

  const activeLayer = doc.layers.find((l) => l.id === doc.activeLayerId);
  const targetLayer =
    (activeLayer?.effectType === 'ascii' ? activeLayer : null) ??
    doc.layers.find((l) => l.visible && l.effectType === 'ascii') ??
    activeLayer ??
    doc.layers[0];

  if (!targetLayer) return '';

  const asset = resolveLayerAsset(targetLayer, assets, primaryAssetId);
  const sourceData = adjuster.sampleAdjusted(
    asset.image,
    width,
    height,
    targetLayer.adjustments,
    targetLayer.transform
  );

  const settings =
    targetLayer.effectType === 'ascii'
      ? targetLayer.effectSettings
      : {
          scale: 2,
          spacing: 0,
          charSetId: 'STANDARD',
          customChars: ' .:-=+*#%@',
          injectText: '',
          charOffset: 0,
          fontStyle: 'Regular',
          invertLuminance: false,
        };

  return extractAsciiPlainText(sourceData, width, height, settings);
}

export function recordCanvasWebm(
  canvas: HTMLCanvasElement,
  durationSec: number,
  fps = 30,
  onProgress?: (pct: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      reject(new Error('MediaRecorder / captureStream not supported in this runtime.'));
      return;
    }

    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';

    const stream = canvas.captureStream(fps);
    const recorder = new MediaRecorder(stream, {
      mimeType: mime,
      videoBitsPerSecond: 6_000_000,
    });

    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    recorder.onerror = () => reject(new Error('Failed during WebM recording.'));
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: mime });
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to encode WebM blob.'));
      reader.readAsDataURL(blob);
    };

    const totalMs = Math.max(1000, durationSec * 1000);
    const startTs = performance.now();
    const interval = window.setInterval(() => {
      const pct = Math.min(100, Math.round(((performance.now() - startTs) / totalMs) * 100));
      onProgress?.(pct);
    }, 100);

    recorder.start(250);
    window.setTimeout(() => {
      window.clearInterval(interval);
      onProgress?.(100);
      if (recorder.state !== 'inactive') recorder.stop();
    }, totalMs);
  });
}
