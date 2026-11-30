import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CanvasViewport } from './components/CanvasViewport';
import { ControlSidebar } from './components/Sidebar/ControlSidebar';
import { ToolRail } from './components/ToolRail';
import { TopMenuBar } from './components/TopMenuBar';
import { AsciiRenderEngine } from './engine/asciiRenderer';
import { parseImportedPaletteJson } from './engine/mathFilters';
import { getSampleArtwork } from './engine/sampleGenerator';
import {
  copyPngToClipboard,
  copyTextToClipboard,
  loadJsonFile,
  openImageDialog,
  savePngFile,
  saveTextFile,
} from './services/desktopBridge';
import { useStudioStore } from './store/useStudioStore';
import {
  ExportFormat,
  RenderMetrics,
  SampleArtId,
  SourceImageInfo,
  ViewportTool,
} from './types/studio';

function makeTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'GlyphForge';
}

export const App: React.FC = () => {
  const store = useStudioStore();
  const engineRef = useRef<AsciiRenderEngine | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);

  const [source, setSource] = useState<SourceImageInfo>(() =>
    getSampleArtwork('crowned-skull')
  );
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png');
  const [metrics, setMetrics] = useState<RenderMetrics>({
    cols: 100,
    rows: 79,
    canvasWidth: 1200,
    canvasHeight: 1580,
    renderMs: 0,
  });

  // Viewport State
  const [activeTool, setActiveTool] = useState<ViewportTool>('pan');
  const [zoom, setZoom] = useState(0.5);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [compareSplit, setCompareSplit] = useState(0.5);

  // Toast Notification
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const fitRequestRef = useRef<(() => void) | null>(null);
  const zoomStepRef = useRef<((factor: number) => void) | null>(null);
  const zoomActualRef = useRef<(() => void) | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Ensure engine singleton
  const getEngine = useCallback(() => {
    if (!engineRef.current) {
      engineRef.current = new AsciiRenderEngine();
    }
    return engineRef.current;
  }, []);

  // Coalesced 60 FPS Render Effect
  useEffect(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const result = getEngine().renderToCanvas(canvas, source, store.config);
      setMetrics(result);
    });

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [source, store.config, getEngine]);

  // Re-render once bundled web fonts finish loading so glyph atlas uses exact typography
  useEffect(() => {
    let active = true;
    document.fonts?.ready.then(() => {
      if (!active || !canvasRef.current) return;
      const result = getEngine().renderToCanvas(canvasRef.current, source, store.config);
      setMetrics(result);
    });
    return () => {
      active = false;
    };
  }, [getEngine, source, store.config]);

  const loadImageFromDataUrl = useCallback(
    (dataUrl: string, fileName: string) => {
      const img = new Image();
      img.onload = () => {
        setSource({
          kind: 'file',
          name: fileName,
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height,
          image: img,
        });
        showToast(`Loaded ${fileName} (${img.naturalWidth}×${img.naturalHeight})`);
      };
      img.onerror = () => {
        showToast('Failed to decode image file.');
      };
      img.src = dataUrl;
    },
    [showToast]
  );

  const handleOpenImage = useCallback(async () => {
    const res = await openImageDialog();
    if (!res.canceled && res.dataUrl && res.fileName) {
      loadImageFromDataUrl(res.dataUrl, res.fileName);
    }
  }, [loadImageFromDataUrl]);

  const handleDropImageFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          loadImageFromDataUrl(reader.result, file.name);
        }
      };
      reader.readAsDataURL(file);
    },
    [loadImageFromDataUrl]
  );

  const handleSelectSample = useCallback(
    (id: SampleArtId) => {
      const sample = getSampleArtwork(id);
      setSource(sample);
    },
    []
  );

  // --- Exports & Clipboard ---
  const handleExportPng = useCallback(async () => {
    try {
      const dataUrl = getEngine().exportPngDataUrl(source, store.config, 2);
      const base = sanitizeFileName(store.config.presetName);
      const defaultName = `${base}_ASCII_${makeTimestamp()}.png`;
      const res = await savePngFile(defaultName, dataUrl);
      if (!res.canceled) {
        showToast(`Exported ${defaultName}`);
      }
    } catch {
      showToast('Failed to export PNG image.');
    }
  }, [getEngine, source, store.config, showToast]);

  const handleExportTxt = useCallback(async () => {
    try {
      const text = getEngine().exportPlainText();
      const base = sanitizeFileName(store.config.presetName);
      const defaultName = `${base}_ASCII_${makeTimestamp()}.txt`;
      const res = await saveTextFile(defaultName, text, 'txt', 'ASCII Text');
      if (!res.canceled) {
        showToast(`Exported ${defaultName}`);
      }
    } catch {
      showToast('Failed to export TXT file.');
    }
  }, [getEngine, store.config.presetName, showToast]);

  const handleExportSvg = useCallback(async () => {
    try {
      const svg = getEngine().exportSvg(store.config);
      const base = sanitizeFileName(store.config.presetName);
      const defaultName = `${base}_ASCII_${makeTimestamp()}.svg`;
      const res = await saveTextFile(defaultName, svg, 'svg', 'SVG Vector');
      if (!res.canceled) {
        showToast(`Exported ${defaultName}`);
      }
    } catch {
      showToast('Failed to export SVG file.');
    }
  }, [getEngine, store.config, showToast]);

  const handlePrimaryExport = useCallback(() => {
    if (exportFormat === 'png') {
      handleExportPng();
    } else if (exportFormat === 'txt') {
      handleExportTxt();
    } else {
      handleExportSvg();
    }
  }, [exportFormat, handleExportPng, handleExportTxt, handleExportSvg]);

  const handleCopyImage = useCallback(async () => {
    const dataUrl = getEngine().exportPngDataUrl(source, store.config, 1.5);
    const ok = await copyPngToClipboard(dataUrl);
    showToast(ok ? 'Copied PNG image to clipboard!' : 'Clipboard image copy unavailable.');
  }, [getEngine, source, store.config, showToast]);

  const handleCopyText = useCallback(async () => {
    const text = getEngine().exportPlainText();
    const ok = await copyTextToClipboard(text);
    showToast(ok ? 'Copied raw ASCII text to clipboard!' : 'Clipboard text copy unavailable.');
  }, [getEngine, showToast]);

  // --- Palette JSON Import / Export ---
  const handleExportPalette = useCallback(async () => {
    const payload = {
      name: store.config.color.paletteName,
      category: store.config.color.paletteCategory,
      colors: store.config.color.colors.map((c) => c.hex),
    };
    const defaultName = `${sanitizeFileName(store.config.color.paletteName)}_palette.json`;
    const res = await saveTextFile(
      defaultName,
      JSON.stringify(payload, null, 2),
      'json',
      'Palette JSON'
    );
    if (!res.canceled) {
      showToast(`Saved palette ${defaultName}`);
    }
  }, [store.config.color, showToast]);

  const handleImportPalette = useCallback(async () => {
    const res = await loadJsonFile();
    if (res.canceled || !res.content) return;
    try {
      const parsed = parseImportedPaletteJson(res.content);
      store.importPaletteColors(parsed.colors, parsed.name);
      showToast(
        `Imported "${parsed.name ?? 'Custom Palette'}" (${parsed.colors.length} colors)`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Invalid palette JSON file.'
      );
    }
  }, [store, showToast]);

  // --- Global Keyboard Shortcuts ---
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isEditingText =
        e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;

      if (e.ctrlKey || e.metaKey) {
        const key = e.key.toLowerCase();
        if (key === 'z' && !e.shiftKey) {
          e.preventDefault();
          store.undo();
        } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
          e.preventDefault();
          store.redo();
        } else if (key === 'o') {
          e.preventDefault();
          handleOpenImage();
        } else if (key === 's') {
          e.preventDefault();
          handleExportPng();
        } else if (key === 'e' && e.shiftKey) {
          e.preventDefault();
          handleExportTxt();
        } else if (key === 'c' && !isEditingText) {
          e.preventDefault();
          handleCopyImage();
        } else if (key === '0') {
          e.preventDefault();
          fitRequestRef.current?.();
        } else if (key === '1') {
          e.preventDefault();
          zoomActualRef.current?.();
        }
        return;
      }

      if (isEditingText) return;

      if (e.key === 'f' || e.key === 'F') {
        fitRequestRef.current?.();
      } else if (e.key === '1') {
        zoomActualRef.current?.();
      } else if (e.key === 'h' || e.key === 'H') {
        setActiveTool('pan');
      } else if (e.key === 'z' || e.key === 'Z') {
        setActiveTool('zoom');
      } else if (e.key === '\\') {
        setActiveTool((prev) => (prev === 'compare' ? 'pan' : 'compare'));
      } else if (e.key === 'r' || e.key === 'R') {
        store.randomizePreset();
      } else if (e.key === '+' || e.key === '=') {
        zoomStepRef.current?.(1.2);
      } else if (e.key === '-') {
        zoomStepRef.current?.(1 / 1.2);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store, handleOpenImage, handleExportPng, handleExportTxt, handleCopyImage]);

  const handleZoomPanChange = useCallback((z: number, px: number, py: number) => {
    setZoom(z);
    setPanX(px);
    setPanY(py);
  }, []);

  return (
    <div className="w-screen h-screen flex flex-col overflow-hidden bg-[#EFE6DD] border border-[#231919]/20">
      {/* Top Utility & Custom Window Bar */}
      <TopMenuBar
        source={source}
        canUndo={store.canUndo}
        canRedo={store.canRedo}
        isCompareActive={activeTool === 'compare'}
        onSelectSample={handleSelectSample}
        onOpenImage={handleOpenImage}
        onExportPng={handleExportPng}
        onExportTxt={handleExportTxt}
        onExportSvg={handleExportSvg}
        onResetAll={() => {
          store.resetAll();
          showToast('Reset all studio parameters to default.');
        }}
        onUndo={store.undo}
        onRedo={store.redo}
        onCopyImage={handleCopyImage}
        onCopyText={handleCopyText}
        onZoomIn={() => zoomStepRef.current?.(1.25)}
        onZoomOut={() => zoomStepRef.current?.(1 / 1.25)}
        onFitScreen={() => fitRequestRef.current?.()}
        onZoomActual={() => zoomActualRef.current?.()}
        onToggleCompare={() =>
          setActiveTool((prev) => (prev === 'compare' ? 'pan' : 'compare'))
        }
      />

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        <ToolRail
          activeTool={activeTool}
          onChangeTool={setActiveTool}
          onFitScreen={() => fitRequestRef.current?.()}
          onOpenImage={handleOpenImage}
          onCopyImage={handleCopyImage}
        />

        <CanvasViewport
          canvasRef={canvasRef}
          source={source}
          metrics={metrics}
          transparentBackground={store.config.ascii.transparentBackground}
          activeTool={activeTool}
          zoom={zoom}
          panX={panX}
          panY={panY}
          compareSplit={compareSplit}
          onChangeZoomPan={handleZoomPanChange}
          onChangeCompareSplit={setCompareSplit}
          onFitRequestRef={fitRequestRef}
          onZoomStepRef={zoomStepRef}
          onZoomActualRef={zoomActualRef}
          onDropImageFile={handleDropImageFile}
        />

        <ControlSidebar
          config={store.config}
          exportFormat={exportFormat}
          onChangeExportFormat={setExportFormat}
          onExport={handlePrimaryExport}
          onBeginTransaction={store.beginTransaction}
          onEndTransaction={store.endTransaction}
          onSetPresetCategory={store.setPresetCategory}
          onSetPresetName={store.setPresetByName}
          onRandomizePreset={store.randomizePreset}
          onPatchAscii={store.patchAscii}
          onSetCharacterCategory={store.setCharacterCategory}
          onSetCharacterSetName={store.setCharacterSetByName}
          onRandomizeCharacterSet={store.randomizeCharacterSet}
          onPatchColor={store.patchColor}
          onSetPaletteCategory={store.setPaletteCategory}
          onSetPaletteName={store.setPaletteByName}
          onRandomizePalette={store.randomizePalette}
          onUpdatePaletteColor={store.updatePaletteColor}
          onTogglePaletteLock={store.togglePaletteLock}
          onRemovePaletteColor={store.removePaletteColor}
          onAddPaletteColor={store.addPaletteColor}
          onExportPalette={handleExportPalette}
          onImportPalette={handleImportPalette}
          onPatchFilters={store.patchFilters}
          onResetAllFilters={store.resetAllFilters}
        />

        {/* Crisp Toast Notification */}
        {toast && (
          <div className="fixed bottom-12 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-[#231919] text-[#FAF5F0] border border-[#8C3B3B] shadow-2xl font-mono text-[11.5px] tracking-wide pointer-events-none">
            {toast}
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
