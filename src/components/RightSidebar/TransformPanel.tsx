import React from 'react';
import { RotateCcw } from 'lucide-react';
import { DEFAULT_LAYER_TRANSFORM } from '../../constants/presets';
import { LayerTransform } from '../../types/studio';
import { CollapsibleSection, StudioSlider } from '../ui/StudioControls';

interface TransformPanelProps {
  transform: LayerTransform;
  layerName: string;
  onPatch: (patch: Partial<LayerTransform>, transactional?: boolean) => void;
  onReset: () => void;
  onBeginTransaction: () => void;
  onEndTransaction: () => void;
}

export const TransformPanel: React.FC<TransformPanelProps> = ({
  transform,
  layerName,
  onPatch,
  onReset,
  onBeginTransaction,
  onEndTransaction,
}) => {
  const isModified =
    transform.offsetX !== 0 ||
    transform.offsetY !== 0 ||
    transform.scale !== 100 ||
    transform.rotation !== 0 ||
    transform.fit !== 'contain';

  return (
    <CollapsibleSection
      title="Layer Transform"
      badge={isModified ? `${transform.scale}%` : undefined}
      defaultOpen={isModified}
      rightSlot={
        isModified ? (
          <button
            type="button"
            onClick={onReset}
            title={`Reset transform for ${layerName}`}
            className="flex items-center gap-1 text-[10px] font-semibold text-[var(--accent)] hover:underline"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        ) : undefined
      }
    >
      <div className="grid grid-cols-3 gap-1">
        {(['contain', 'cover', 'stretch'] as const).map((fit) => (
          <button
            key={fit}
            type="button"
            onClick={() => onPatch({ fit }, false)}
            className={`py-1 text-[10px] font-semibold capitalize rounded-[var(--radius-ui)] border transition-colors ${
              transform.fit === fit
                ? 'bg-[var(--accent)] text-[var(--text-on-accent)] border-[var(--accent)]'
                : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
            }`}
          >
            {fit}
          </button>
        ))}
      </div>

      <StudioSlider
        label="Image Scale"
        value={transform.scale}
        min={10}
        max={300}
        suffix="%"
        defaultValue={DEFAULT_LAYER_TRANSFORM.scale}
        onChange={(v) => onPatch({ scale: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />

      <StudioSlider
        label="Position X"
        value={transform.offsetX}
        min={-100}
        max={100}
        suffix="%"
        showSigned
        defaultValue={DEFAULT_LAYER_TRANSFORM.offsetX}
        onChange={(v) => onPatch({ offsetX: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />

      <StudioSlider
        label="Position Y"
        value={transform.offsetY}
        min={-100}
        max={100}
        suffix="%"
        showSigned
        defaultValue={DEFAULT_LAYER_TRANSFORM.offsetY}
        onChange={(v) => onPatch({ offsetY: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />

      <StudioSlider
        label="Rotation"
        value={transform.rotation}
        min={-180}
        max={180}
        suffix="°"
        showSigned
        defaultValue={DEFAULT_LAYER_TRANSFORM.rotation}
        onChange={(v) => onPatch({ rotation: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
    </CollapsibleSection>
  );
};
