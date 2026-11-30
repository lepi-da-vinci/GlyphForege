import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Plus,
  Trash2,
} from 'lucide-react';
import { BLEND_MODE_OPTIONS } from '../../constants/presets';
import { resolveLayerAsset } from '../../engine/compositor';
import {
  BlendMode,
  EffectLayer,
  EffectType,
  ProjectImageAsset,
} from '../../types/studio';
import { CollapsibleSection } from '../ui/StudioControls';

interface LayerStackProps {
  layers: EffectLayer[];
  assets: ProjectImageAsset[];
  primaryAssetId: string;
  activeLayerId: string;
  onSelectLayer: (id: string) => void;
  onAddLayer: (type?: EffectType, blend?: BlendMode) => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onMoveLayer: (id: string, delta: -1 | 1) => void;
  onToggleVisibility: (id: string) => void;
  onChangeOpacity: (id: string, opacity: number, transactional?: boolean) => void;
  onChangeBlendMode: (id: string, mode: BlendMode) => void;
  onChangeLayerAsset: (id: string, assetId?: string) => void;
  onBeginTransaction: () => void;
  onEndTransaction: () => void;
}

export const LayerStack: React.FC<LayerStackProps> = ({
  layers,
  assets,
  primaryAssetId,
  activeLayerId,
  onSelectLayer,
  onAddLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onMoveLayer,
  onToggleVisibility,
  onChangeOpacity,
  onChangeBlendMode,
  onChangeLayerAsset,
  onBeginTransaction,
  onEndTransaction,
}) => {
  const reversed = [...layers].reverse();

  return (
    <CollapsibleSection
      title="Layer Stack"
      badge={`${layers.length}`}
      defaultOpen
      rightSlot={
        <button
          type="button"
          onClick={() => onAddLayer('ascii', 'screen')}
          title="Add new effect layer on top"
          className="flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold bg-[var(--accent)] text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] rounded-[var(--radius-ui)] transition-colors"
        >
          <Plus className="w-3 h-3" />
          Add
        </button>
      }
    >
      <div className="space-y-1.5">
        {reversed.map((layer) => {
          const isActive = layer.id === activeLayerId;
          const actualIndex = layers.findIndex((l) => l.id === layer.id);
          const canMoveUp = actualIndex < layers.length - 1;
          const canMoveDown = actualIndex > 0;
          const layerAsset = resolveLayerAsset(layer, assets, primaryAssetId);

          return (
            <div
              key={layer.id}
              onClick={() => onSelectLayer(layer.id)}
              className={`rounded-[var(--radius-ui)] border p-2 space-y-1.5 cursor-pointer transition-colors ${
                isActive
                  ? 'bg-[var(--bg-card)] border-[var(--accent)]'
                  : 'bg-[var(--bg-recessed)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              } ${!layer.visible ? 'opacity-55' : ''}`}
            >
              {/* Layer Header Row with Photoshop Image Thumbnail */}
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleVisibility(layer.id);
                    }}
                    title={layer.visible ? 'Hide layer' : 'Show layer'}
                    className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 shrink-0"
                  >
                    {layer.visible ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <img
                    src={layerAsset.thumbnailUrl}
                    alt=""
                    title={`Image: ${layerAsset.name}`}
                    className="w-6 h-6 rounded-[2px] object-cover border border-white/15 bg-black shrink-0"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-[var(--text-primary)] truncate leading-tight">
                      {layer.name}
                    </p>
                    <p className="text-[9px] font-mono text-[var(--text-muted)] truncate leading-tight">
                      {layer.effectType}
                    </p>
                  </div>
                </div>

                {/* Quick Actions */}
                <div
                  className="flex items-center gap-0.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    disabled={!canMoveUp}
                    onClick={() => onMoveLayer(layer.id, 1)}
                    title="Move layer up"
                    className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-25"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={!canMoveDown}
                    onClick={() => onMoveLayer(layer.id, -1)}
                    title="Move layer down"
                    className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-25"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateLayer(layer.id)}
                    title="Duplicate layer"
                    className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={layers.length <= 1}
                    onClick={() => onDeleteLayer(layer.id)}
                    title="Delete layer"
                    className="p-0.5 text-[var(--text-muted)] hover:text-red-400 disabled:opacity-25"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Per-Layer Image Selector (shown when project has 2+ images) */}
              {assets.length > 1 && (
                <div
                  className="flex items-center gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-[9.5px] font-mono text-[var(--text-muted)] shrink-0">
                    Img:
                  </span>
                  <select
                    value={layer.sourceAssetId ?? '__base__'}
                    onChange={(e) =>
                      onChangeLayerAsset(
                        layer.id,
                        e.target.value === '__base__' ? undefined : e.target.value
                      )
                    }
                    aria-label="Layer source image"
                    className="flex-1 min-w-0 h-[21px] px-1.5 text-[9.5px] bg-[var(--bg-panel)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)] focus:outline-none focus:border-[var(--accent)]"
                  >
                    <option value="__base__">Follow Project Base</option>
                    {assets.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.width}×{a.height})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Blend Mode & Opacity Row */}
              <div
                className="flex items-center gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                <select
                  value={layer.blendMode}
                  onChange={(e) =>
                    onChangeBlendMode(layer.id, e.target.value as BlendMode)
                  }
                  aria-label="Blend mode"
                  className="h-[22px] px-1.5 text-[10px] font-medium bg-[var(--bg-panel)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)] focus:outline-none focus:border-[var(--accent)]"
                >
                  {BLEND_MODE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <div className="flex-1 flex items-center gap-1.5">
                  <div className="relative flex-1 h-4 flex items-center">
                    <div className="absolute inset-x-0 h-[3px] bg-[var(--bg-panel)] rounded-[2px] overflow-hidden pointer-events-none">
                      <div
                        className="h-full bg-[var(--accent)]"
                        style={{ width: `${Math.round(layer.opacity * 100)}%` }}
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(layer.opacity * 100)}
                      onPointerDown={onBeginTransaction}
                      onPointerUp={onEndTransaction}
                      onChange={(e) =>
                        onChangeOpacity(layer.id, Number(e.target.value) / 100, true)
                      }
                      className="studio-range relative z-10 w-full h-4 m-0"
                      aria-label="Layer opacity"
                    />
                  </div>
                  <span className="font-mono text-[9.5px] text-[var(--text-muted)] w-7 text-right">
                    {Math.round(layer.opacity * 100)}%
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </CollapsibleSection>
  );
};
