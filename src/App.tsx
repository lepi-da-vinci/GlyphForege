import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CanvasViewport } from './components/CanvasViewport';
import { DocumentTabs } from './components/DocumentTabs';
import { LeftSidebar } from './components/LeftSidebar/LeftSidebar';
import { RightSidebar } from './components/RightSidebar/RightSidebar';
import { TopMenuBar } from './components/TopMenuBar';
import { UpdateModal } from './components/UpdateModal';
import { parseImportedPaletteJson } from './engine/colorEngine';
import { hasAnyAnimatedVisibleLayer, LayerCompositor } from './engine/compositor';
import {
  exportCompositedJpeg,
  exportCompositedPng,
  exportRawAsciiText,
  exportVectorSvg,
  recordCanvasWebm,
} from './engine/exporter';
import {
  checkForAppUpdates,
  copyPngToClipboard,
  copyTextToClipboard,
  downloadAndInstallUpdate,
  loadJsonFile,
  openImageDialog,
  openReleasePage,
  saveBinaryFile,
  savePngFile,
  saveTextFile,
  subscribeUpdateProgress,
} from './services/desktopBridge';
import { decodeDataUrlToAsset, useStudioStore } from './store/useStudioStore';
import {
  ExportFormat,
  RenderMetrics,
  UpdateCheckResult,
  UpdateDownloadProgress,
} from './types/studio';

function makeTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

function sanitizeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'GlyphForge';
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export const App: React.FC = () => {
  const store = useStudioStore();
  const compositorRef = useRef<LayerCompositor | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timeRef = useRef(0);

  const [metrics, setMetrics] = useState<RenderMetrics>({
    canvasWidth: 768,
    canvasHeight: 1014,
    renderMs: 0,
    fps: 60,
    activeLayers: 2,
    isAnimated: false,
  });

  // Layout & Compare State
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [isCompareActive, setIsCompareActive] = useState(false);
  const [compareSplit, setCompareSplit] = useState(0.5);

  // Export Settings
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png');
  const [jpegQuality, setJpegQuality] = useState(92);
  const [exportScale, setExportScale] = useState(1.5);
  const [webmDuration, setWebmDuration] = useState(5);
  const [recordingProgress, setRecordingProgress] = useState<number | null>(null);

  // Toast Notification
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Auto-Update Notifier State
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [isDownloadingUpdate, setIsDownloadingUpdate] = useState(false);
  const [updateProgress, setUpdateProgress] = useState<UpdateDownloadProgress | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const fitRequestRef = useRef<(() => void) | null>(null);
  const zoomStepRef = useRef<((factor: number) => void) | null>(null);
  const zoomActualRef = useRef<(() => void) | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  // --- Auto-Update Checker (Silent on startup + Manual check from menu) ---
  const runUpdateCheck = useCallback(
    async (silent: boolean) => {
      setIsCheckingUpdate(true);
      setUpdateError(null);
      try {
        const result = await checkForAppUpdates();
        if (result.status === 'available') {
          setUpdateInfo(result);
          setUpdateModalOpen(true);
        } else if (!silent) {
          if (result.status === 'up-to-date') {
            showToast(`GlyphForge v${result.currentVersion} is already up to date!`);
          } else {
            showToast(result.error || 'Unable to check for updates right now.');
          }
        }
      } finally {
        setIsCheckingUpdate(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      runUpdateCheck(true);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [runUpdateCheck]);

  useEffect(() => {
    return subscribeUpdateProgress((prog) => setUpdateProgress(prog));
  }, []);

  const handleDownloadAndInstallUpdate = useCallback(async () => {
    if (!updateInfo?.installerUrl) return;
    setIsDownloadingUpdate(true);
    setUpdateError(null);
    setUpdateProgress({ percent: 0, downloadedBytes: 0, totalBytes: updateInfo.installerSize ?? 0 });
    const res = await downloadAndInstallUpdate(
      updateInfo.installerUrl,
      updateInfo.installerName || `GlyphForge-Setup-${updateInfo.latestVersion}.exe`
    );
    if (!res.ok) {
      setIsDownloadingUpdate(false);
      setUpdateError(res.error || 'Failed to download installer.');
    }
  }, [updateInfo]);

  const getCompositor = useCallback(() => {
    if (!compositorRef.current) {
      compositorRef.current = new LayerCompositor();
    }
    return compositorRef.current;
  }, []);

  // Live Render Loop for Active Project Tab
  useEffect(() => {
    const animated = hasAnyAnimatedVisibleLayer(store.doc);
    let rafId = 0;
    let debounceTimer: number | null = null;
    let cancelled = false;

    const renderFrame = (ts: number) => {
      if (cancelled) return;
      timeRef.current = ts;
      const canvas = canvasRef.current;
      if (canvas) {
        const res = getCompositor().renderToCanvas(
          canvas,
          store.activeProject.assets,
          store.activeProject.primaryAssetId,
          store.doc,
          ts
        );
        setMetrics(res);
      }
      if (animated) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const isHeavyActive =
      !animated &&
      (store.activeLayer.effectType === 'voronoi' ||
        store.activeLayer.effectType === 'pixel-sort');

    if (animated) {
      rafId = requestAnimationFrame(renderFrame);
    } else if (isHeavyActive) {
      debounceTimer = window.setTimeout(() => {
        rafId = requestAnimationFrame(renderFrame);
      }, 35);
    } else {
      rafId = requestAnimationFrame(renderFrame);
    }

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (debounceTimer) window.clearTimeout(debounceTimer);
    };
  }, [
    store.activeProject.assets,
    store.activeProject.primaryAssetId,
    store.doc,
    store.activeLayer.effectType,
    getCompositor,
  ]);

  // Re-render once bundled fonts finish loading
  useEffect(() => {
    let active = true;
    document.fonts?.ready.then(() => {
      if (!active || !canvasRef.current) return;
      const res = getCompositor().renderToCanvas(
        canvasRef.current,
        store.activeProject.assets,
        store.activeProject.primaryAssetId,
        store.doc,
        timeRef.current
      );
      setMetrics(res);
    });
    return () => {
      active = false;
    };
  }, [
    getCompositor,
    store.activeProject.assets,
    store.activeProject.primaryAssetId,
    store.doc,
  ]);

  // --- Multi-Image & Multi-Tab Import ---
  const handleAddImagesToProject = useCallback(async () => {
    const res = await openImageDialog(true);
    if (res.canceled) return;
    const rawFiles =
      res.files && res.files.length > 0
        ? res.files
        : res.dataUrl && res.fileName
          ? [{ fileName: res.fileName, dataUrl: res.dataUrl }]
          : [];
    if (rawFiles.length === 0) return;

    try {
      const assets = await Promise.all(
        rawFiles.map((f) => decodeDataUrlToAsset(f.dataUrl, f.fileName))
      );
      store.addAssetsToActiveProject(assets, 'layer');
      showToast(
        assets.length === 1
          ? `Added "${assets[0].name}" as a new layer`
          : `Added ${assets.length} images as new blended layers`
      );
    } catch {
      showToast('Failed to decode one or more image files.');
    }
  }, [store, showToast]);

  const handleOpenImageInNewTab = useCallback(async () => {
    const res = await openImageDialog(true);
    if (res.canceled) return;
    const rawFiles =
      res.files && res.files.length > 0
        ? res.files
        : res.dataUrl && res.fileName
          ? [{ fileName: res.fileName, dataUrl: res.dataUrl }]
          : [];
    if (rawFiles.length === 0) return;

    try {
      for (const f of rawFiles) {
        const asset = await decodeDataUrlToAsset(f.dataUrl, f.fileName);
        store.createNewProject(asset);
      }
      showToast(
        rawFiles.length === 1
          ? `Opened "${rawFiles[0].fileName}" in a new project tab`
          : `Opened ${rawFiles.length} new project tabs`
      );
    } catch {
      showToast('Failed to open image in new tab.');
    }
  }, [store, showToast]);

  const handleDropImageFiles = useCallback(
    async (files: File[], openInNewTab = false) => {
      if (files.length === 0) return;
      try {
        const assets = await Promise.all(
          files.map(async (f) => {
            const url = await readFileAsDataUrl(f);
            return decodeDataUrlToAsset(url, f.name);
          })
        );
        if (openInNewTab) {
          for (const a of assets) {
            store.createNewProject(a);
          }
          showToast(`Opened ${assets.length} image(s) in new project tab(s)`);
        } else {
          store.addAssetsToActiveProject(assets, 'layer');
          showToast(
            assets.length === 1
              ? `Stacked "${assets[0].name}" as a new layer`
              : `Stacked ${assets.length} images as new layers`
          );
        }
      } catch {
        showToast('Failed to import dropped image(s).');
      }
    },
    [store, showToast]
  );

  // --- Save & Open Full .gforge Multi-Image Project ---
  const handleSaveProject = useCallback(async () => {
    try {
      const content = store.serializeActiveProject();
      const name = `${sanitizeName(store.activeProject.title)}.gforge`;
      const res = await saveTextFile(name, content, 'gforge', 'GlyphForge Project');
      if (!res.canceled) showToast(`Saved project ${name}`);
    } catch {
      showToast('Failed to save project.');
    }
  }, [store, showToast]);

  const handleOpenProject = useCallback(async () => {
    const res = await loadJsonFile('project');
    if (res.canceled || !res.content) return;
    try {
      const title = await store.loadSerializedProject(res.content);
      showToast(`Opened project "${title}" in new tab`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid .gforge project file.');
    }
  }, [store, showToast]);

  // --- Multi-Format Exports ---
  const handleExportPng = useCallback(async () => {
    try {
      const dataUrl = exportCompositedPng(
        store.activeProject.assets,
        store.activeProject.primaryAssetId,
        store.doc,
        timeRef.current,
        exportScale
      );
      const name = `${sanitizeName(store.activeProject.title)}_${makeTimestamp()}.png`;
      const res = await savePngFile(name, dataUrl);
      if (!res.canceled) showToast(`Exported ${name}`);
    } catch {
      showToast('Failed to export PNG.');
    }
  }, [store.activeProject, store.doc, exportScale, showToast]);

  const handleExportJpeg = useCallback(async () => {
    try {
      const dataUrl = exportCompositedJpeg(
        store.activeProject.assets,
        store.activeProject.primaryAssetId,
        store.doc,
        timeRef.current,
        jpegQuality / 100,
        exportScale
      );
      const name = `${sanitizeName(store.activeProject.title)}_${makeTimestamp()}.jpg`;
      const res = await saveBinaryFile(name, dataUrl, 'jpg', 'JPEG Image', 'image/jpeg');
      if (!res.canceled) showToast(`Exported ${name}`);
    } catch {
      showToast('Failed to export JPEG.');
    }
  }, [store.activeProject, store.doc, jpegQuality, exportScale, showToast]);

  const handleExportSvg = useCallback(async () => {
    try {
      const svg = exportVectorSvg(
        store.activeProject.assets,
        store.activeProject.primaryAssetId,
        store.doc,
        timeRef.current
      );
      const name = `${sanitizeName(store.activeProject.title)}_${makeTimestamp()}.svg`;
      const res = await saveTextFile(name, svg, 'svg', 'SVG Vector');
      if (!res.canceled) showToast(`Exported Vector SVG: ${name}`);
    } catch {
      showToast('Failed to export SVG.');
    }
  }, [store.activeProject, store.doc, showToast]);

  const handleExportTxt = useCallback(async () => {
    try {
      const txt = exportRawAsciiText(
        store.activeProject.assets,
        store.activeProject.primaryAssetId,
        store.doc
      );
      const name = `${sanitizeName(store.activeProject.title)}_${makeTimestamp()}.txt`;
      const res = await saveTextFile(name, txt, 'txt', 'ASCII Text');
      if (!res.canceled) showToast(`Exported ${name}`);
    } catch {
      showToast('Failed to export TXT.');
    }
  }, [store.activeProject, store.doc, showToast]);

  const handleExportWebm = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      setRecordingProgress(0);
      const dataUrl = await recordCanvasWebm(canvas, webmDuration, 30, (pct) =>
        setRecordingProgress(pct)
      );
      setRecordingProgress(null);
      const name = `${sanitizeName(store.activeProject.title)}_${makeTimestamp()}.webm`;
      const res = await saveBinaryFile(name, dataUrl, 'webm', 'WebM Video Loop', 'video/webm');
      if (!res.canceled) showToast(`Exported ${webmDuration}s loop: ${name}`);
    } catch (err) {
      setRecordingProgress(null);
      showToast(err instanceof Error ? err.message : 'Failed to record WebM.');
    }
  }, [store.activeProject.title, webmDuration, showToast]);

  const handlePrimaryExport = useCallback(() => {
    if (exportFormat === 'png') handleExportPng();
    else if (exportFormat === 'jpg') handleExportJpeg();
    else if (exportFormat === 'svg') handleExportSvg();
    else if (exportFormat === 'txt') handleExportTxt();
    else handleExportWebm();
  }, [
    exportFormat,
    handleExportPng,
    handleExportJpeg,
    handleExportSvg,
    handleExportTxt,
    handleExportWebm,
  ]);

  const handleCopyImage = useCallback(async () => {
    const dataUrl = exportCompositedPng(
      store.activeProject.assets,
      store.activeProject.primaryAssetId,
      store.doc,
      timeRef.current,
      1
    );
    const ok = await copyPngToClipboard(dataUrl);
    showToast(ok ? 'Copied PNG image to clipboard!' : 'Clipboard copy unavailable.');
  }, [store.activeProject, store.doc, showToast]);

  const handleCopyText = useCallback(async () => {
    const txt = exportRawAsciiText(
      store.activeProject.assets,
      store.activeProject.primaryAssetId,
      store.doc
    );
    const ok = await copyTextToClipboard(txt);
    showToast(ok ? 'Copied raw ASCII text to clipboard!' : 'Clipboard text copy unavailable.');
  }, [store.activeProject, store.doc, showToast]);

  // --- Palette & Custom Preset JSON ---
  const handleExportPalette = useCallback(async () => {
    const col = store.activeLayer.colorConfig;
    const payload = {
      name: col.paletteName,
      category: col.paletteCategory,
      colors: col.colors.map((c) => c.hex),
    };
    const name = `${sanitizeName(col.paletteName)}_palette.json`;
    const res = await saveTextFile(name, JSON.stringify(payload, null, 2), 'json', 'Palette JSON');
    if (!res.canceled) showToast(`Saved palette ${name}`);
  }, [store.activeLayer.colorConfig, showToast]);

  const handleImportPalette = useCallback(async () => {
    const res = await loadJsonFile('json');
    if (res.canceled || !res.content) return;
    try {
      const parsed = parseImportedPaletteJson(res.content);
      store.importPaletteColors(parsed.colors, parsed.name);
      showToast(`Imported palette "${parsed.name ?? 'Custom'}" (${parsed.colors.length} colors)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid palette JSON.');
    }
  }, [store, showToast]);

  const handleExportPresetJson = useCallback(async () => {
    const name = `${sanitizeName(store.doc.activePresetName)}_preset.json`;
    const res = await saveTextFile(
      name,
      JSON.stringify(store.doc, null, 2),
      'json',
      'GlyphForge Preset JSON'
    );
    if (!res.canceled) showToast(`Exported preset ${name}`);
  }, [store.doc, showToast]);

  const handleImportPresetJson = useCallback(async () => {
    const res = await loadJsonFile('json');
    if (res.canceled || !res.content) return;
    try {
      const presetName = store.importPresetDocumentJson(res.content);
      showToast(`Loaded preset "${presetName}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid preset JSON.');
    }
  }, [store, showToast]);

  // --- Global Keyboard Shortcuts ---
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isEditing =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement;

      if (e.ctrlKey || e.metaKey) {
        const k = e.key.toLowerCase();
        if (k === 'z' && !e.shiftKey) {
          e.preventDefault();
          store.undo();
        } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
          e.preventDefault();
          store.redo();
        } else if (k === 'o' && e.shiftKey) {
          e.preventDefault();
          handleOpenImageInNewTab();
        } else if (k === 'o') {
          e.preventDefault();
          handleAddImagesToProject();
        } else if (k === 's') {
          e.preventDefault();
          handleExportPng();
        } else if (k === 'e' && e.shiftKey) {
          e.preventDefault();
          handleExportTxt();
        } else if (k === 'c' && !isEditing) {
          e.preventDefault();
          handleCopyImage();
        } else if (k === '0') {
          e.preventDefault();
          fitRequestRef.current?.();
        } else if (k === '1') {
          e.preventDefault();
          zoomActualRef.current?.();
        }
        return;
      }

      if (isEditing) return;

      if (e.key === 'f' || e.key === 'F') fitRequestRef.current?.();
      else if (e.key === '1') zoomActualRef.current?.();
      else if (e.key === '\\') setIsCompareActive((v) => !v);
      else if (e.key === '+' || e.key === '=') zoomStepRef.current?.(1.2);
      else if (e.key === '-') zoomStepRef.current?.(1 / 1.2);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    store,
    handleAddImagesToProject,
    handleOpenImageInNewTab,
    handleExportPng,
    handleExportTxt,
    handleCopyImage,
  ]);

  return (
    <div className="w-screen h-screen flex flex-col overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      <TopMenuBar
        canUndo={store.canUndo}
        canRedo={store.canRedo}
        isCompareActive={isCompareActive}
        leftOpen={leftOpen}
        rightOpen={rightOpen}
        availableUpdateVersion={
          updateInfo?.status === 'available' ? updateInfo.latestVersion : undefined
        }
        isCheckingUpdate={isCheckingUpdate}
        onCheckForUpdates={() => runUpdateCheck(false)}
        onOpenUpdateModal={() => setUpdateModalOpen(true)}
        onToggleLeft={() => setLeftOpen((v) => !v)}
        onToggleRight={() => setRightOpen((v) => !v)}
        onApplyViralBlend={() => {
          store.applyViralBlendPreset();
          showToast('Applied 2-Layer Viral ASCII Block Blend!');
        }}
        onAddImagesToProject={handleAddImagesToProject}
        onOpenImageInNewTab={handleOpenImageInNewTab}
        onSaveProject={handleSaveProject}
        onOpenProject={handleOpenProject}
        onExportPng={handleExportPng}
        onExportJpeg={handleExportJpeg}
        onExportSvg={handleExportSvg}
        onExportTxt={handleExportTxt}
        onExportWebm={handleExportWebm}
        onResetAll={() => {
          store.resetAll();
          showToast('Reset active project to default.');
        }}
        onUndo={store.undo}
        onRedo={store.redo}
        onCopyImage={handleCopyImage}
        onCopyText={handleCopyText}
        onZoomIn={() => zoomStepRef.current?.(1.25)}
        onZoomOut={() => zoomStepRef.current?.(1 / 1.25)}
        onFitScreen={() => fitRequestRef.current?.()}
        onZoomActual={() => zoomActualRef.current?.()}
        onToggleCompare={() => setIsCompareActive((v) => !v)}
      />

      {/* 3-Column Pro Studio Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {leftOpen && (
          <LeftSidebar
            assets={store.activeProject.assets}
            primaryAssetId={store.activeProject.primaryAssetId}
            layers={store.doc.layers}
            activeLayer={store.activeLayer}
            activePresetName={store.doc.activePresetName}
            customPresets={store.customPresets}
            onAddImagesDialog={handleAddImagesToProject}
            onOpenInNewTabDialog={handleOpenImageInNewTab}
            onDropFiles={(files) => handleDropImageFiles(files, false)}
            onSetPrimaryAsset={(id) => {
              store.setPrimaryAsset(id);
              showToast('Updated canvas base image (other images kept in Project Media)');
            }}
            onAddAssetAsLayer={(id) => {
              store.addAssetAsLayer(id);
              showToast('Added image as a new blended layer');
            }}
            onRemoveAsset={store.removeAssetFromProject}
            onSelectSample={(id, mode) => {
              store.addSampleToActiveProject(id, mode);
              showToast(
                mode === 'layer'
                  ? `Stacked sample as new layer`
                  : `Activated sample (previous images kept in Project Media)`
              );
            }}
            onSelectEffect={store.setActiveEffectType}
            onSelectLayer={store.selectLayer}
            onAddLayer={store.addLayer}
            onDuplicateLayer={store.duplicateLayer}
            onDeleteLayer={store.deleteLayer}
            onMoveLayer={store.moveLayer}
            onToggleVisibility={store.toggleLayerVisibility}
            onChangeOpacity={store.setLayerOpacity}
            onChangeBlendMode={store.setLayerBlendMode}
            onChangeLayerAsset={store.setLayerSourceAsset}
            onApplyPreset={(preset) => {
              store.applyPreset(preset);
              showToast(`Preset: ${preset.name}`);
            }}
            onSaveCustomPreset={(name) => {
              const saved = store.saveCustomPreset(name);
              showToast(`Saved custom preset "${saved.name}"`);
            }}
            onLoadCustomPreset={(cp) => {
              store.loadCustomPreset(cp);
              showToast(`Loaded "${cp.name}"`);
            }}
            onDeleteCustomPreset={store.deleteCustomPreset}
            onExportPresetJson={handleExportPresetJson}
            onImportPresetJson={handleImportPresetJson}
            onBeginTransaction={store.beginTransaction}
            onEndTransaction={store.endTransaction}
          />
        )}

        <CanvasViewport
          canvasRef={canvasRef}
          projectId={store.activeProject.id}
          primaryAsset={store.primaryAsset}
          metrics={metrics}
          transparentBackground={store.doc.canvas.transparentBackground}
          isCompareActive={isCompareActive}
          zoom={store.activeProject.viewport.zoom}
          panX={store.activeProject.viewport.panX}
          panY={store.activeProject.viewport.panY}
          hasFitted={store.activeProject.viewport.hasFitted}
          compareSplit={compareSplit}
          onChangeZoomPan={store.updateActiveViewport}
          onChangeCompareSplit={setCompareSplit}
          onFitRequestRef={fitRequestRef}
          onZoomStepRef={zoomStepRef}
          onZoomActualRef={zoomActualRef}
          onDropImageFiles={handleDropImageFiles}
          topSlot={
            <DocumentTabs
              projects={store.projects}
              activeProjectId={store.activeProject.id}
              onSelectProject={store.selectProject}
              onCreateNewTab={() => {
                store.createNewProject();
                showToast('Created new Project Tab');
              }}
              onOpenImageInNewTab={handleOpenImageInNewTab}
              onDuplicateProject={(id) => {
                store.duplicateProject(id);
                showToast('Duplicated Project Tab');
              }}
              onCloseProject={store.closeProject}
              onRenameProject={store.renameProject}
            />
          }
        />

        {rightOpen && (
          <RightSidebar
            activeLayer={store.activeLayer}
            canvasConfig={store.doc.canvas}
            postProcess={store.doc.postProcess}
            exportFormat={exportFormat}
            jpegQuality={jpegQuality}
            exportScale={exportScale}
            webmDuration={webmDuration}
            recordingProgress={recordingProgress}
            onPatchEffectSettings={store.patchActiveEffectSettings}
            onPatchTransform={store.patchActiveLayerTransform}
            onResetTransform={store.resetActiveLayerTransform}
            onPatchAdjustments={store.patchActiveAdjustments}
            onResetAdjustments={store.resetActiveAdjustments}
            onPatchColor={store.patchActiveColor}
            onPatchCanvas={store.patchCanvas}
            onSetPaletteCategory={store.setPaletteCategory}
            onSetPaletteName={store.setPaletteByName}
            onRandomizePalette={store.randomizePalette}
            onUpdatePaletteColor={store.updatePaletteColor}
            onTogglePaletteLock={store.togglePaletteLock}
            onRemovePaletteColor={store.removePaletteColor}
            onAddPaletteColor={store.addPaletteColor}
            onExportPalette={handleExportPalette}
            onImportPalette={handleImportPalette}
            onPatchPostProcess={store.patchPostProcess}
            onResetPostProcess={store.resetPostProcess}
            onChangeExportFormat={setExportFormat}
            onChangeJpegQuality={setJpegQuality}
            onChangeExportScale={setExportScale}
            onChangeWebmDuration={setWebmDuration}
            onExport={handlePrimaryExport}
            onCopyImage={handleCopyImage}
            onCopyText={handleCopyText}
            onBeginTransaction={store.beginTransaction}
            onEndTransaction={store.endTransaction}
          />
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-11 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-[var(--bg-panel)] text-[var(--text-primary)] border border-[var(--accent)] rounded-[var(--radius-ui)] shadow-2xl font-mono text-[11px] pointer-events-none">
            {toast}
          </div>
        )}

        {/* Auto-Update Notification Modal */}
        {updateModalOpen && updateInfo?.status === 'available' && (
          <UpdateModal
            updateInfo={updateInfo}
            isDownloading={isDownloadingUpdate}
            progress={updateProgress}
            errorMsg={updateError}
            onDownloadAndInstall={handleDownloadAndInstallUpdate}
            onOpenReleasePage={() => openReleasePage(updateInfo.releaseUrl)}
            onClose={() => setUpdateModalOpen(false)}
          />
        )}
      </div>
    </div>
  );
};

export default App;
