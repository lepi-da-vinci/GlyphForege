import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw, Upload } from 'lucide-react';
import { ProjectImageAsset, RenderMetrics } from '../types/studio';

interface CanvasViewportProps {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  projectId: string;
  primaryAsset: ProjectImageAsset;
  metrics: RenderMetrics;
  transparentBackground: boolean;
  isCompareActive: boolean;
  zoom: number;
  panX: number;
  panY: number;
  hasFitted: boolean;
  compareSplit: number;
  onChangeZoomPan: (zoom: number, panX: number, panY: number, hasFitted?: boolean) => void;
  onChangeCompareSplit: (split: number) => void;
  onFitRequestRef: React.MutableRefObject<(() => void) | null>;
  onZoomStepRef: React.MutableRefObject<((factor: number) => void) | null>;
  onZoomActualRef: React.MutableRefObject<(() => void) | null>;
  onDropImageFiles: (files: File[], openInNewTab: boolean) => void;
  topSlot?: React.ReactNode;
}

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 10.0;

export const CanvasViewport: React.FC<CanvasViewportProps> = ({
  canvasRef,
  projectId,
  primaryAsset,
  metrics,
  transparentBackground,
  isCompareActive,
  zoom,
  panX,
  panY,
  hasFitted,
  compareSplit,
  onChangeZoomPan,
  onChangeCompareSplit,
  onFitRequestRef,
  onZoomStepRef,
  onZoomActualRef,
  onDropImageFiles,
  topSlot,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement>(null);

  const [isPanning, setIsPanning] = useState(false);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const panStartRef = useRef({ mouseX: 0, mouseY: 0, panX: 0, panY: 0 });
  const prevCanvasDimsRef = useRef<{ projectId: string; w: number; h: number }>({
    projectId: '',
    w: 0,
    h: 0,
  });
  const zoomPanRef = useRef({ zoom, panX, panY });
  zoomPanRef.current = { zoom, panX, panY };

  // Draw original primary image for split compare
  useEffect(() => {
    if (!isCompareActive) return;
    const orig = originalCanvasRef.current;
    if (!orig) return;
    orig.width = metrics.canvasWidth;
    orig.height = metrics.canvasHeight;
    const ctx = orig.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, orig.width, orig.height);
    ctx.drawImage(primaryAsset.image, 0, 0, orig.width, orig.height);
  }, [isCompareActive, primaryAsset, metrics.canvasWidth, metrics.canvasHeight]);

  const fitToScreen = useCallback(() => {
    const stage = stageRef.current;
    if (!stage || metrics.canvasWidth <= 0 || metrics.canvasHeight <= 0) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width < 50 || rect.height < 50) return;
    const pad = 34;
    const availW = Math.max(100, rect.width - pad * 2);
    const availH = Math.max(100, rect.height - pad * 2);
    const nextZoom = Math.min(
      MAX_ZOOM,
      Math.max(MIN_ZOOM, Math.min(availW / metrics.canvasWidth, availH / metrics.canvasHeight))
    );
    const nextPanX = (rect.width - metrics.canvasWidth * nextZoom) * 0.5;
    const nextPanY = (rect.height - metrics.canvasHeight * nextZoom) * 0.5;
    onChangeZoomPan(nextZoom, nextPanX, nextPanY, true);
  }, [metrics.canvasWidth, metrics.canvasHeight, onChangeZoomPan]);

  const zoomCenteredAt = useCallback(
    (nextZoomRaw: number, clientX?: number, clientY?: number) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoomRaw));
      const mx = clientX !== undefined ? clientX - rect.left : rect.width * 0.5;
      const my = clientY !== undefined ? clientY - rect.top : rect.height * 0.5;
      const ratio = nextZoom / zoom;
      const nextPanX = mx - (mx - panX) * ratio;
      const nextPanY = my - (my - panY) * ratio;
      onChangeZoomPan(nextZoom, nextPanX, nextPanY, true);
    },
    [zoom, panX, panY, onChangeZoomPan]
  );

  useEffect(() => {
    onFitRequestRef.current = fitToScreen;
    onZoomStepRef.current = (factor: number) => zoomCenteredAt(zoom * factor);
    onZoomActualRef.current = () => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      onChangeZoomPan(
        1,
        (rect.width - metrics.canvasWidth) * 0.5,
        (rect.height - metrics.canvasHeight) * 0.5,
        true
      );
    };
  }, [
    fitToScreen,
    zoomCenteredAt,
    zoom,
    metrics.canvasWidth,
    metrics.canvasHeight,
    onChangeZoomPan,
    onFitRequestRef,
    onZoomStepRef,
    onZoomActualRef,
  ]);

  // Fit on initial mount for any tab that hasn't fitted yet (preserves zoom/pan when returning to an existing tab!)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (!hasFitted && metrics.canvasWidth > 0) {
      fitToScreen();
    }
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 50 && rect.height > 50 && !hasFitted) {
        fitToScreen();
      }
    });
    ro.observe(stage);
    return () => ro.disconnect();
  }, [hasFitted, projectId, metrics.canvasWidth, fitToScreen]);

  // Preserve visual size when Output Width changes within the same project
  useEffect(() => {
    const cw = metrics.canvasWidth;
    const ch = metrics.canvasHeight;
    if (cw <= 0 || ch <= 0) return;

    const prev = prevCanvasDimsRef.current;
    if (prev.projectId !== projectId) {
      prevCanvasDimsRef.current = { projectId, w: cw, h: ch };
      return;
    }

    if (hasFitted && prev.w > 0 && prev.h > 0 && (prev.w !== cw || prev.h !== ch)) {
      const { zoom: curZ, panX: curPX, panY: curPY } = zoomPanRef.current;
      const cx = curPX + prev.w * curZ * 0.5;
      const cy = curPY + prev.h * curZ * 0.5;
      const nextZ = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, curZ * (prev.w / cw)));
      prevCanvasDimsRef.current = { projectId, w: cw, h: ch };
      onChangeZoomPan(nextZ, cx - cw * nextZ * 0.5, cy - ch * nextZ * 0.5, true);
    }
  }, [projectId, hasFitted, metrics.canvasWidth, metrics.canvasHeight, onChangeZoomPan]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
    zoomCenteredAt(zoom * factor, e.clientX, e.clientY);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingSplit) return;
    if (e.button === 0 || e.button === 1) {
      setIsPanning(true);
      panStartRef.current = { mouseX: e.clientX, mouseY: e.clientY, panX, panY };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingSplit && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const canvasLeft = rect.left + panX;
      const canvasW = metrics.canvasWidth * zoom;
      if (canvasW > 0) {
        onChangeCompareSplit(Math.min(1, Math.max(0, (e.clientX - canvasLeft) / canvasW)));
      }
      return;
    }
    if (!isPanning) return;
    const dx = e.clientX - panStartRef.current.mouseX;
    const dy = e.clientY - panStartRef.current.mouseY;
    onChangeZoomPan(zoom, panStartRef.current.panX + dx, panStartRef.current.panY + dy, true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPanning) {
      setIsPanning(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
    if (isDraggingSplit) setIsDraggingSplit(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files ?? []).filter(
      (f) => /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name) || f.type.startsWith('image/')
    );
    if (files.length > 0) {
      onDropImageFiles(files, e.shiftKey);
    }
  };

  return (
    <main className="flex-1 min-w-0 h-full flex flex-col bg-[var(--canvas-bg)]">
      {/* Photoshop Document Tab Bar */}
      {topSlot}

      {/* Interactive Stage */}
      <div
        ref={stageRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDragOver={(e) => {
          e.preventDefault();
          if (!isDragOver) setIsDragOver(true);
        }}
        onDragLeave={(e) => {
          if (e.currentTarget === e.target) setIsDragOver(false);
        }}
        onDrop={handleDrop}
        className={`relative flex-1 overflow-hidden bg-[var(--canvas-bg)] ${
          isPanning ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          style={{
            transform: `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`,
            transformOrigin: '0 0',
            width: metrics.canvasWidth,
            height: metrics.canvasHeight,
          }}
          className={`absolute top-0 left-0 shadow-[0_0_60px_rgba(0,0,0,0.75)] ring-1 ring-white/10 ${
            transparentBackground ? 'checkerboard-void' : ''
          }`}
        >
          <canvas
            ref={canvasRef}
            className="block w-full h-full"
            style={{ imageRendering: zoom > 2.5 ? 'pixelated' : 'auto' }}
          />

          {isCompareActive && (
            <>
              <canvas
                ref={originalCanvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
                style={{
                  clipPath: `inset(0 ${((1 - compareSplit) * 100).toFixed(2)}% 0 0)`,
                }}
              />
              <div
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setIsDraggingSplit(true);
                }}
                style={{ left: `${compareSplit * 100}%` }}
                className="absolute top-0 bottom-0 -ml-[1.5px] w-[3px] bg-[var(--accent)] cursor-ew-resize z-20"
              >
                <div
                  style={{ transform: `translate(-50%, -50%) scale(${1 / zoom})` }}
                  className="absolute top-1/2 left-1/2 px-2 py-1 bg-[var(--accent)] text-[var(--text-on-accent)] font-mono text-[10px] font-bold tracking-wider whitespace-nowrap rounded-[var(--radius-ui)] shadow-xl"
                >
                  ORIGINAL ◂▸ STUDIO
                </div>
              </div>
            </>
          )}
        </div>

        {/* Multi-Image Drag-Drop Overlay */}
        {isDragOver && (
          <div className="absolute inset-3 z-30 border-2 border-dashed border-[var(--accent)] bg-black/80 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 pointer-events-none rounded-[var(--radius-ui)]">
            <div className="w-12 h-12 rounded-full bg-[var(--accent)] text-[var(--text-on-accent)] flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <p className="font-theme-display text-[14px] font-bold uppercase tracking-[0.12em] text-white">
              Drop Images to Stack as New Layers
            </p>
            <p className="font-mono text-[10.5px] text-zinc-300">
              Current artwork stays safe · Hold SHIFT to open in a New Project Tab
            </p>
          </div>
        )}
      </div>

      {/* Bottom Status Bar */}
      <footer className="h-[32px] shrink-0 bg-[var(--bg-panel)] border-t border-[var(--border-subtle)] px-3 flex items-center justify-between gap-4 text-[10.5px] select-none">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => zoomCenteredAt(zoom / 1.2)}
            className="w-5 h-5 flex items-center justify-center bg-[var(--bg-card)] hover:border-[var(--accent)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-[var(--radius-ui)]"
            title="Zoom Out (-)"
            aria-label="Zoom Out"
          >
            <Minus className="w-3 h-3" />
          </button>

          <div className="relative w-24 h-4 flex items-center">
            <div className="absolute inset-x-0 h-[3px] bg-[var(--bg-recessed)] border border-[var(--border-subtle)] pointer-events-none">
              <div
                className="h-full bg-[var(--accent)]"
                style={{
                  width: `${Math.min(100, Math.max(0, ((zoom - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM)) * 100))}%`,
                }}
              />
            </div>
            <input
              type="range"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.05}
              value={zoom}
              onChange={(e) => zoomCenteredAt(Number(e.target.value))}
              className="studio-range relative z-10 w-full h-4 m-0"
              aria-label="Zoom level"
            />
          </div>

          <button
            type="button"
            onClick={() => zoomCenteredAt(zoom * 1.2)}
            className="w-5 h-5 flex items-center justify-center bg-[var(--bg-card)] hover:border-[var(--accent)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-[var(--radius-ui)]"
            title="Zoom In (+)"
            aria-label="Zoom In"
          >
            <Plus className="w-3 h-3" />
          </button>

          <span className="font-mono font-semibold text-[var(--text-primary)] w-11 text-right">
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            onClick={fitToScreen}
            className="px-2 py-0.5 bg-[var(--bg-card)] hover:border-[var(--accent)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)] text-[10px] font-semibold text-[var(--text-primary)] flex items-center gap-1"
            title="Reset View / Fit to Screen (F)"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            Reset View
          </button>
        </div>

        <div className="flex items-center gap-3 font-mono text-[10.5px] text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            {metrics.isAnimated && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            )}
            <strong className="text-[var(--text-primary)]">{metrics.fps}</strong> FPS
          </span>
          <span className="opacity-40">|</span>
          <span>
            <strong className="text-[var(--text-primary)]">
              {metrics.canvasWidth} × {metrics.canvasHeight}
            </strong>{' '}
            px
          </span>
          <span className="opacity-40 hidden sm:inline">|</span>
          <span className="hidden sm:inline">
            <strong className="text-[var(--text-primary)]">{metrics.activeLayers}</strong>{' '}
            {metrics.activeLayers === 1 ? 'layer' : 'layers'}
          </span>
          <span className="opacity-40 hidden md:inline">|</span>
          <span className="hidden md:inline">
            <strong className="text-[var(--accent)]">{metrics.renderMs.toFixed(1)}</strong> ms
          </span>
        </div>
      </footer>
    </main>
  );
};
