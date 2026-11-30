import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Minus, Plus, Upload } from 'lucide-react';
import { RenderMetrics, SourceImageInfo, ViewportTool } from '../types/studio';

interface CanvasViewportProps {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  source: SourceImageInfo;
  metrics: RenderMetrics;
  transparentBackground: boolean;
  activeTool: ViewportTool;
  zoom: number;
  panX: number;
  panY: number;
  compareSplit: number;
  onChangeZoomPan: (zoom: number, panX: number, panY: number) => void;
  onChangeCompareSplit: (split: number) => void;
  onFitRequestRef: React.MutableRefObject<(() => void) | null>;
  onZoomStepRef: React.MutableRefObject<((factor: number) => void) | null>;
  onZoomActualRef: React.MutableRefObject<(() => void) | null>;
  onDropImageFile: (file: File) => void;
}

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 8.0;

export const CanvasViewport: React.FC<CanvasViewportProps> = ({
  canvasRef,
  source,
  metrics,
  transparentBackground,
  activeTool,
  zoom,
  panX,
  panY,
  compareSplit,
  onChangeZoomPan,
  onChangeCompareSplit,
  onFitRequestRef,
  onZoomStepRef,
  onZoomActualRef,
  onDropImageFile,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const originalCanvasRef = useRef<HTMLCanvasElement>(null);

  const [isPanning, setIsPanning] = useState(false);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [spacePressed, setSpacePressed] = useState(false);

  const panStartRef = useRef({ mouseX: 0, mouseY: 0, panX: 0, panY: 0 });

  // Draw original source image onto compare overlay canvas when compare mode is active
  useEffect(() => {
    if (activeTool !== 'compare') return;
    const orig = originalCanvasRef.current;
    if (!orig) return;
    orig.width = metrics.canvasWidth;
    orig.height = metrics.canvasHeight;
    const ctx = orig.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, orig.width, orig.height);
    ctx.drawImage(source.image, 0, 0, orig.width, orig.height);
  }, [activeTool, source, metrics.canvasWidth, metrics.canvasHeight]);

  // Fit-to-screen calculation
  const fitToScreen = useCallback(() => {
    const stage = stageRef.current;
    if (!stage || metrics.canvasWidth <= 0 || metrics.canvasHeight <= 0) return;
    const rect = stage.getBoundingClientRect();
    const pad = 44;
    const availW = Math.max(100, rect.width - pad * 2);
    const availH = Math.max(100, rect.height - pad * 2);
    const nextZoom = Math.min(
      MAX_ZOOM,
      Math.max(MIN_ZOOM, Math.min(availW / metrics.canvasWidth, availH / metrics.canvasHeight))
    );
    const nextPanX = (rect.width - metrics.canvasWidth * nextZoom) * 0.5;
    const nextPanY = (rect.height - metrics.canvasHeight * nextZoom) * 0.5;
    onChangeZoomPan(nextZoom, nextPanX, nextPanY);
  }, [metrics.canvasWidth, metrics.canvasHeight, onChangeZoomPan]);

  const zoomCenteredAt = useCallback(
    (nextZoomRaw: number, clientX?: number, clientY?: number) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoomRaw));
      const mx = clientX !== undefined ? clientX - rect.left : rect.width * 0.5;
      const my = clientY !== undefined ? clientY - rect.top : rect.height * 0.5;

      const scaleRatio = nextZoom / zoom;
      const nextPanX = mx - (mx - panX) * scaleRatio;
      const nextPanY = my - (my - panY) * scaleRatio;
      onChangeZoomPan(nextZoom, nextPanX, nextPanY);
    },
    [zoom, panX, panY, onChangeZoomPan]
  );

  // Wire imperative actions for TopMenuBar & shortcuts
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
        (rect.height - metrics.canvasHeight) * 0.5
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

  // Auto-fit on initial mount or source change; preserve visual framing when Depth changes canvas size
  const prevSourceNameRef = useRef<string>('');
  const prevCanvasDimsRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const initialFitDoneRef = useRef(false);
  const zoomPanRef = useRef({ zoom, panX, panY });
  zoomPanRef.current = { zoom, panX, panY };

  // Ensure initial fit runs once stageRef has real layout dimensions
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 50 && rect.height > 50 && !initialFitDoneRef.current) {
        initialFitDoneRef.current = true;
        fitToScreen();
      }
    });
    ro.observe(stage);
    return () => ro.disconnect();
  }, [fitToScreen]);

  useEffect(() => {
    const cw = metrics.canvasWidth;
    const ch = metrics.canvasHeight;
    if (cw <= 0 || ch <= 0) return;

    if (prevSourceNameRef.current !== source.name) {
      prevSourceNameRef.current = source.name;
      prevCanvasDimsRef.current = { w: cw, h: ch };
      const rect = stageRef.current?.getBoundingClientRect();
      if (rect && rect.width > 50 && rect.height > 50) {
        initialFitDoneRef.current = true;
        fitToScreen();
      }
      return;
    }

    const prev = prevCanvasDimsRef.current;
    if (prev.w > 0 && prev.h > 0 && (prev.w !== cw || prev.h !== ch)) {
      const { zoom: curZoom, panX: curPanX, panY: curPanY } = zoomPanRef.current;
      const centerX = curPanX + prev.w * curZoom * 0.5;
      const centerY = curPanY + prev.h * curZoom * 0.5;
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, curZoom * (prev.w / cw)));
      const nextPanX = centerX - cw * nextZoom * 0.5;
      const nextPanY = centerY - ch * nextZoom * 0.5;
      prevCanvasDimsRef.current = { w: cw, h: ch };
      onChangeZoomPan(nextZoom, nextPanX, nextPanY);
    }
  }, [source.name, metrics.canvasWidth, metrics.canvasHeight, fitToScreen, onChangeZoomPan]);

  // Spacebar temporary pan
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLInputElement)) {
        setSpacePressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
    zoomCenteredAt(zoom * factor, e.clientX, e.clientY);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingSplit) return;

    // Zoom tool click behavior (unless Space or middle mouse)
    if (activeTool === 'zoom' && !spacePressed && e.button === 0) {
      const factor = e.altKey ? 1 / 1.35 : 1.35;
      zoomCenteredAt(zoom * factor, e.clientX, e.clientY);
      return;
    }

    if (e.button === 0 || e.button === 1) {
      setIsPanning(true);
      panStartRef.current = {
        mouseX: e.clientX,
        mouseY: e.clientY,
        panX,
        panY,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDraggingSplit && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const canvasLeft = rect.left + panX;
      const canvasRenderW = metrics.canvasWidth * zoom;
      if (canvasRenderW > 0) {
        const nextSplit = Math.min(1, Math.max(0, (e.clientX - canvasLeft) / canvasRenderW));
        onChangeCompareSplit(nextSplit);
      }
      return;
    }

    if (!isPanning) return;
    const dx = e.clientX - panStartRef.current.mouseX;
    const dy = e.clientY - panStartRef.current.mouseY;
    onChangeZoomPan(zoom, panStartRef.current.panX + dx, panStartRef.current.panY + dy);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPanning) {
      setIsPanning(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
    if (isDraggingSplit) {
      setIsDraggingSplit(false);
    }
  };

  // Drag-and-Drop Image Files
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget === e.target) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && /^image\/(png|jpeg|jpg|webp|bmp)$/i.test(file.type)) {
      onDropImageFile(file);
    } else if (file && /\.(png|jpe?g|webp|bmp)$/i.test(file.name)) {
      onDropImageFile(file);
    }
  };

  const cursorClass = isPanning
    ? 'cursor-grabbing'
    : activeTool === 'zoom' && !spacePressed
      ? 'cursor-zoom-in'
      : 'cursor-grab';

  const zoomPercent = Math.round(zoom * 100);

  return (
    <div className="flex-1 min-w-0 h-full flex flex-col bg-[#0A0A0A]">
      {/* Interactive Canvas Stage */}
      <div
        ref={stageRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative flex-1 overflow-hidden bg-[#0A0A0A] ${cursorClass}`}
      >
        {/* Transformed Artwork Wrapper */}
        <div
          style={{
            transform: `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`,
            transformOrigin: '0 0',
            width: metrics.canvasWidth,
            height: metrics.canvasHeight,
          }}
          className={`absolute top-0 left-0 shadow-[0_0_50px_rgba(0,0,0,0.85)] ring-1 ring-white/10 ${
            transparentBackground ? 'checkerboard-void' : ''
          }`}
        >
          {/* Live Rendered ASCII Canvas */}
          <canvas
            ref={canvasRef}
            className="block w-full h-full"
            style={{ imageRendering: zoom > 2.5 ? 'pixelated' : 'auto' }}
          />

          {/* Original Image Overlay for Split Compare */}
          {activeTool === 'compare' && (
            <>
              <canvas
                ref={originalCanvasRef}
                className="absolute inset-0 w-full h-full pointer-events-none"
                style={{
                  clipPath: `inset(0 ${((1 - compareSplit) * 100).toFixed(2)}% 0 0)`,
                }}
              />
              {/* Draggable Divider Handle */}
              <div
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setIsDraggingSplit(true);
                }}
                style={{ left: `${compareSplit * 100}%` }}
                className="absolute top-0 bottom-0 -ml-[1.5px] w-[3px] bg-[#8C3B3B] cursor-ew-resize z-20"
              >
                <div
                  style={{ transform: `translate(-50%, -50%) scale(${1 / zoom})` }}
                  className="absolute top-1/2 left-1/2 px-2 py-1 bg-[#8C3B3B] text-[#FAF5F0] border border-[#FAF5F0]/70 font-mono text-[10px] font-bold tracking-wider whitespace-nowrap shadow-lg"
                >
                  ORIG ◂▸ ASCII
                </div>
              </div>
            </>
          )}
        </div>

        {/* Drag-and-Drop Overlay */}
        {isDragOver && (
          <div className="absolute inset-3 z-30 border-2 border-dashed border-[#8C3B3B] bg-[#0A0A0A]/85 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 pointer-events-none">
            <div className="w-12 h-12 clip-hex bg-[#8C3B3B] text-[#FAF5F0] flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <p className="font-gothic text-[15px] font-bold tracking-[0.12em] uppercase text-[#FAF5F0]">
              Drop Image into the Forge
            </p>
            <p className="font-mono text-[11px] text-[#C5B4A7]">
              Supports PNG · JPG · WEBP · BMP
            </p>
          </div>
        )}
      </div>

      {/* Bottom Status Bar */}
      <footer className="h-[32px] shrink-0 bg-[#EFE6DD] border-t border-[#D5C7BC] px-3 flex items-center justify-between gap-4 text-[11px] select-none">
        {/* Left: Zoom Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => zoomCenteredAt(zoom / 1.2)}
            className="w-5 h-5 flex items-center justify-center bg-[#E3D7CC] hover:bg-[#8C3B3B] hover:text-[#FAF5F0] border border-[#D5C7BC] text-[#231919] transition-colors"
            title="Zoom Out (-)"
            aria-label="Zoom Out"
          >
            <Minus className="w-3 h-3" />
          </button>

          <div className="relative w-28 h-4 flex items-center">
            <div className="absolute inset-x-0 h-[3px] bg-[#D5C7BC] pointer-events-none">
              <div
                className="h-full bg-[#8C3B3B]"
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
              className="retro-range relative z-10 w-full h-4 m-0"
              aria-label="Zoom level"
            />
          </div>

          <button
            type="button"
            onClick={() => zoomCenteredAt(zoom * 1.2)}
            className="w-5 h-5 flex items-center justify-center bg-[#E3D7CC] hover:bg-[#8C3B3B] hover:text-[#FAF5F0] border border-[#D5C7BC] text-[#231919] transition-colors"
            title="Zoom In (+)"
            aria-label="Zoom In"
          >
            <Plus className="w-3 h-3" />
          </button>

          <span className="font-mono text-[11px] font-semibold text-[#231919] w-11 text-right">
            {zoomPercent}%
          </span>

          <button
            type="button"
            onClick={fitToScreen}
            className="px-2 py-0.5 bg-[#F7F1EB] hover:bg-[#8C3B3B] hover:text-[#FAF5F0] border border-[#D5C7BC] hover:border-[#8C3B3B] text-[10.5px] font-semibold text-[#231919] transition-colors"
            title="Fit to Screen (F)"
          >
            Fit
          </button>
        </div>

        {/* Right: Source Resolution, Active Grid Dimensions & Frame Time */}
        <div className="flex items-center gap-3 font-mono text-[10.5px] text-[#6E5A53]">
          <span title="Source image resolution">
            <strong className="text-[#231919]">{source.width} × {source.height}</strong> px
          </span>
          <span className="text-[#C5B4A7]">|</span>
          <span title="Active ASCII grid dimensions">
            <strong className="text-[#231919]">{metrics.cols} × {metrics.rows}</strong> chars
          </span>
          <span className="text-[#C5B4A7] hidden sm:inline">|</span>
          <span
            className="hidden sm:inline"
            title="Last render pipeline frame time"
          >
            <strong className="text-[#8C3B3B]">{metrics.renderMs.toFixed(1)}</strong> ms
          </span>
        </div>
      </footer>
    </div>
  );
};
