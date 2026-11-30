import React from 'react';
import {
  BlendMode,
  EffectLayer,
  EffectType,
  ProjectImageAsset,
  SampleArtId,
  SavedCustomPreset,
  StudioPresetDefinition,
} from '../../types/studio';
import { EffectsList } from './EffectsList';
import { InputPanel } from './InputPanel';
import { LayerStack } from './LayerStack';
import { PresetList } from './PresetList';

interface LeftSidebarProps {
  assets: ProjectImageAsset[];
  primaryAssetId: string;
  layers: EffectLayer[];
  activeLayer: EffectLayer;
  activePresetName: string;
  customPresets: SavedCustomPreset[];
  onAddImagesDialog: () => void;
  onOpenInNewTabDialog: () => void;
  onDropFiles: (files: File[]) => void;
  onSetPrimaryAsset: (assetId: string) => void;
  onAddAssetAsLayer: (assetId: string) => void;
  onRemoveAsset: (assetId: string) => void;
  onSelectSample: (id: SampleArtId, mode: 'base' | 'layer') => void;
  onSelectEffect: (type: EffectType) => void;
  onSelectLayer: (id: string) => void;
  onAddLayer: (type?: EffectType, blend?: BlendMode) => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onMoveLayer: (id: string, delta: -1 | 1) => void;
  onToggleVisibility: (id: string) => void;
  onChangeOpacity: (id: string, opacity: number, transactional?: boolean) => void;
  onChangeBlendMode: (id: string, mode: BlendMode) => void;
  onChangeLayerAsset: (id: string, assetId?: string) => void;
  onApplyPreset: (preset: StudioPresetDefinition) => void;
  onSaveCustomPreset: (name: string) => void;
  onLoadCustomPreset: (preset: SavedCustomPreset) => void;
  onDeleteCustomPreset: (id: string) => void;
  onExportPresetJson: () => void;
  onImportPresetJson: () => void;
  onBeginTransaction: () => void;
  onEndTransaction: () => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = (props) => {
  return (
    <aside className="w-[276px] shrink-0 h-full bg-[var(--bg-panel)] border-r border-[var(--border-subtle)] flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto studio-scroll">
        <InputPanel
          assets={props.assets}
          primaryAssetId={props.primaryAssetId}
          onAddImagesDialog={props.onAddImagesDialog}
          onOpenInNewTabDialog={props.onOpenInNewTabDialog}
          onDropFiles={props.onDropFiles}
          onSetPrimaryAsset={props.onSetPrimaryAsset}
          onAddAssetAsLayer={props.onAddAssetAsLayer}
          onRemoveAsset={props.onRemoveAsset}
          onSelectSample={props.onSelectSample}
        />

        <LayerStack
          layers={props.layers}
          assets={props.assets}
          primaryAssetId={props.primaryAssetId}
          activeLayerId={props.activeLayer.id}
          onSelectLayer={props.onSelectLayer}
          onAddLayer={props.onAddLayer}
          onDuplicateLayer={props.onDuplicateLayer}
          onDeleteLayer={props.onDeleteLayer}
          onMoveLayer={props.onMoveLayer}
          onToggleVisibility={props.onToggleVisibility}
          onChangeOpacity={props.onChangeOpacity}
          onChangeBlendMode={props.onChangeBlendMode}
          onChangeLayerAsset={props.onChangeLayerAsset}
          onBeginTransaction={props.onBeginTransaction}
          onEndTransaction={props.onEndTransaction}
        />

        <EffectsList
          activeEffect={props.activeLayer.effectType}
          onSelectEffect={props.onSelectEffect}
        />

        <PresetList
          activePresetName={props.activePresetName}
          customPresets={props.customPresets}
          onApplyPreset={props.onApplyPreset}
          onSaveCustomPreset={props.onSaveCustomPreset}
          onLoadCustomPreset={props.onLoadCustomPreset}
          onDeleteCustomPreset={props.onDeleteCustomPreset}
          onExportPresetJson={props.onExportPresetJson}
          onImportPresetJson={props.onImportPresetJson}
        />
      </div>
    </aside>
  );
};
