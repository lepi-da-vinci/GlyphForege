import React from 'react';
import {
  AdjustmentConfig,
  CanvasConfig,
  ColorConfig,
  EffectLayer,
  ExportFormat,
  LayerTransform,
  PaletteCategoryId,
  PostProcessConfig,
} from '../../types/studio';
import { AdjustmentsPanel } from './AdjustmentsPanel';
import { ColorPanel } from './ColorPanel';
import { EffectSettings } from './EffectSettings';
import { ExportPanel } from './ExportPanel';
import { PostProcessPanel } from './PostProcessPanel';
import { TransformPanel } from './TransformPanel';

interface RightSidebarProps {
  activeLayer: EffectLayer;
  canvasConfig: CanvasConfig;
  postProcess: PostProcessConfig;
  exportFormat: ExportFormat;
  jpegQuality: number;
  exportScale: number;
  webmDuration: number;
  recordingProgress: number | null;
  onPatchEffectSettings: (patch: Record<string, unknown>, transactional?: boolean) => void;
  onPatchTransform: (patch: Partial<LayerTransform>, transactional?: boolean) => void;
  onResetTransform: () => void;
  onPatchAdjustments: (patch: Partial<AdjustmentConfig>, transactional?: boolean) => void;
  onResetAdjustments: () => void;
  onPatchColor: (patch: Partial<ColorConfig>, transactional?: boolean) => void;
  onPatchCanvas: (patch: Partial<CanvasConfig>, transactional?: boolean) => void;
  onSetPaletteCategory: (cat: PaletteCategoryId) => void;
  onSetPaletteName: (name: string) => void;
  onRandomizePalette: () => void;
  onUpdatePaletteColor: (id: string, hex: string, transactional?: boolean) => void;
  onTogglePaletteLock: (id: string) => void;
  onRemovePaletteColor: (id: string) => void;
  onAddPaletteColor: () => void;
  onExportPalette: () => void;
  onImportPalette: () => void;
  onPatchPostProcess: (patch: Partial<PostProcessConfig>, transactional?: boolean) => void;
  onResetPostProcess: () => void;
  onChangeExportFormat: (fmt: ExportFormat) => void;
  onChangeJpegQuality: (q: number) => void;
  onChangeExportScale: (scale: number) => void;
  onChangeWebmDuration: (sec: number) => void;
  onExport: () => void;
  onCopyImage: () => void;
  onCopyText: () => void;
  onBeginTransaction: () => void;
  onEndTransaction: () => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = (props) => {
  return (
    <aside className="w-[340px] shrink-0 h-full bg-[var(--bg-panel)] border-l border-[var(--border-subtle)] flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto studio-scroll">
        <EffectSettings
          layer={props.activeLayer}
          canvasConfig={props.canvasConfig}
          onPatchSettings={props.onPatchEffectSettings}
          onPatchCanvas={props.onPatchCanvas}
          onBeginTransaction={props.onBeginTransaction}
          onEndTransaction={props.onEndTransaction}
        />

        <TransformPanel
          transform={props.activeLayer.transform}
          layerName={props.activeLayer.name}
          onPatch={props.onPatchTransform}
          onReset={props.onResetTransform}
          onBeginTransaction={props.onBeginTransaction}
          onEndTransaction={props.onEndTransaction}
        />

        <AdjustmentsPanel
          adjustments={props.activeLayer.adjustments}
          onPatch={props.onPatchAdjustments}
          onResetAll={props.onResetAdjustments}
          onBeginTransaction={props.onBeginTransaction}
          onEndTransaction={props.onEndTransaction}
        />

        <ColorPanel
          colorConfig={props.activeLayer.colorConfig}
          canvasConfig={props.canvasConfig}
          onPatchColor={props.onPatchColor}
          onPatchCanvas={props.onPatchCanvas}
          onSetPaletteCategory={props.onSetPaletteCategory}
          onSetPaletteName={props.onSetPaletteName}
          onRandomizePalette={props.onRandomizePalette}
          onUpdatePaletteColor={props.onUpdatePaletteColor}
          onTogglePaletteLock={props.onTogglePaletteLock}
          onRemovePaletteColor={props.onRemovePaletteColor}
          onAddPaletteColor={props.onAddPaletteColor}
          onExportPalette={props.onExportPalette}
          onImportPalette={props.onImportPalette}
          onBeginTransaction={props.onBeginTransaction}
          onEndTransaction={props.onEndTransaction}
        />

        <PostProcessPanel
          postProcess={props.postProcess}
          onPatch={props.onPatchPostProcess}
          onReset={props.onResetPostProcess}
          onBeginTransaction={props.onBeginTransaction}
          onEndTransaction={props.onEndTransaction}
        />

        <ExportPanel
          format={props.exportFormat}
          jpegQuality={props.jpegQuality}
          exportScale={props.exportScale}
          webmDuration={props.webmDuration}
          recordingProgress={props.recordingProgress}
          onChangeFormat={props.onChangeExportFormat}
          onChangeJpegQuality={props.onChangeJpegQuality}
          onChangeExportScale={props.onChangeExportScale}
          onChangeWebmDuration={props.onChangeWebmDuration}
          onExport={props.onExport}
          onCopyImage={props.onCopyImage}
          onCopyText={props.onCopyText}
        />
      </div>
    </aside>
  );
};
