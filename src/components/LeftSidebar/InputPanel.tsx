import React, { useState } from 'react';
import { FolderPlus, ImagePlus, Layers, Upload, X } from 'lucide-react';
import { SAMPLE_ART_OPTIONS } from '../../engine/sampleGenerator';
import { ProjectImageAsset, SampleArtId } from '../../types/studio';
import { CollapsibleSection } from '../ui/StudioControls';

interface InputPanelProps {
  assets: ProjectImageAsset[];
  primaryAssetId: string;
  onAddImagesDialog: () => void;
  onOpenInNewTabDialog: () => void;
  onDropFiles: (files: File[]) => void;
  onSetPrimaryAsset: (assetId: string) => void;
  onAddAssetAsLayer: (assetId: string) => void;
  onRemoveAsset: (assetId: string) => void;
  onSelectSample: (id: SampleArtId, mode: 'base' | 'layer') => void;
}

export const InputPanel: React.FC<InputPanelProps> = ({
  assets,
  primaryAssetId,
  onAddImagesDialog,
  onOpenInNewTabDialog,
  onDropFiles,
  onSetPrimaryAsset,
  onAddAssetAsLayer,
  onRemoveAsset,
  onSelectSample,
}) => {
  const [dragOver, setDragOver] = useState(false);

  return (
    <CollapsibleSection
      title="Project Media"
      badge={`${assets.length} ${assets.length === 1 ? 'IMG' : 'IMGS'}`}
      defaultOpen
      rightSlot={
        <button
          type="button"
          onClick={onAddImagesDialog}
          title="Add one or more images into this project (never deletes existing images)"
          className="flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold bg-[var(--accent)] text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] rounded-[var(--radius-ui)] transition-colors"
        >
          <ImagePlus className="w-3 h-3" />
          Add
        </button>
      }
    >
      {/* Multi-File Drop Zone */}
      <div
        onClick={onAddImagesDialog}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const files = Array.from(e.dataTransfer.files ?? []).filter(
            (f) =>
              /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name) || f.type.startsWith('image/')
          );
          if (files.length > 0) onDropFiles(files);
        }}
        className={`cursor-pointer border border-dashed rounded-[var(--radius-ui)] px-2.5 py-2 transition-colors flex items-center gap-2 ${
          dragOver
            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
            : 'border-[var(--border-strong)] bg-[var(--bg-card)] hover:border-[var(--accent)]'
        }`}
      >
        <div className="w-7 h-7 rounded-[var(--radius-ui)] bg-[var(--bg-recessed)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
          {dragOver ? (
            <Upload className="w-3.5 h-3.5 text-[var(--accent)]" />
          ) : (
            <ImagePlus className="w-3.5 h-3.5 text-[var(--accent)]" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] font-semibold text-[var(--text-primary)] truncate">
            Add Images to Project
          </p>
          <p className="text-[9px] font-mono text-[var(--text-muted)]">
            Multi-select / drop · stacks as layers
          </p>
        </div>
      </div>

      {/* Project Asset Bin (All images safely kept inside project) */}
      <div className="space-y-1 max-h-[168px] overflow-y-auto studio-scroll pr-0.5">
        {assets.map((asset) => {
          const isPrimary = asset.id === primaryAssetId;
          return (
            <div
              key={asset.id}
              className={`flex items-center gap-2 p-1.5 rounded-[var(--radius-ui)] border transition-colors ${
                isPrimary
                  ? 'bg-[var(--bg-card)] border-[var(--accent)]'
                  : 'bg-[var(--bg-recessed)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <img
                src={asset.thumbnailUrl}
                alt={asset.name}
                className="w-8 h-8 rounded-[2px] object-cover border border-white/15 bg-black shrink-0"
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span
                    className="text-[10.5px] font-semibold text-[var(--text-primary)] truncate"
                    title={asset.name}
                  >
                    {asset.name}
                  </span>
                  {isPrimary && (
                    <span className="font-mono text-[8.5px] px-1 bg-[var(--accent)] text-[var(--text-on-accent)] rounded-[2px] font-bold shrink-0">
                      BASE
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="font-mono text-[9px] text-[var(--text-muted)]">
                    {asset.width}×{asset.height}
                  </span>
                </div>
              </div>

              {/* Per-Image Quick Actions: Set Base, +Layer, Remove */}
              <div className="flex items-center gap-0.5 shrink-0">
                {!isPrimary && (
                  <button
                    type="button"
                    onClick={() => onSetPrimaryAsset(asset.id)}
                    title="Set as canvas base image (keeps other images)"
                    className="px-1.5 py-0.5 text-[9px] font-semibold bg-[var(--bg-panel)] hover:bg-[var(--accent)] hover:text-[var(--text-on-accent)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[2px]"
                  >
                    Base
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onAddAssetAsLayer(asset.id)}
                  title="Stack this image as a new blended Layer on top"
                  className="p-1 bg-[var(--bg-panel)] hover:bg-[var(--accent)] hover:text-[var(--text-on-accent)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[2px]"
                >
                  <Layers className="w-3 h-3" />
                </button>
                {assets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveAsset(asset.id)}
                    title="Remove image from project bin"
                    className="p-0.5 text-[var(--text-muted)] hover:text-red-400"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Sample Artworks & Open in New Tab */}
      <div className="space-y-1 pt-1 border-t border-[var(--border-subtle)]">
        <div className="flex items-center justify-between">
          <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Samples (Shift+Click = Add Layer)
          </span>
          <button
            type="button"
            onClick={onOpenInNewTabDialog}
            title="Open image in a separate Project Tab"
            className="text-[9.5px] font-semibold text-[var(--accent)] hover:underline flex items-center gap-0.5"
          >
            <FolderPlus className="w-2.5 h-2.5" />
            New Tab
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {SAMPLE_ART_OPTIONS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={(e) => onSelectSample(sample.id, e.shiftKey ? 'layer' : 'base')}
              title={`${sample.subtitle} (Click: Base · Shift+Click: +Layer)`}
              className="px-1.5 py-1 text-[9.5px] font-semibold rounded-[var(--radius-ui)] border bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors truncate"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </div>
    </CollapsibleSection>
  );
};
