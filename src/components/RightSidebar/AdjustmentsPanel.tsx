import React from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { DEFAULT_ADJUSTMENTS } from '../../constants/presets';
import { AdjustmentConfig } from '../../types/studio';
import { CollapsibleSection, StudioSlider } from '../ui/StudioControls';

interface AdjustmentsPanelProps {
  adjustments: AdjustmentConfig;
  onPatch: (patch: Partial<AdjustmentConfig>, transactional?: boolean) => void;
  onResetAll: () => void;
  onBeginTransaction: () => void;
  onEndTransaction: () => void;
}

export const AdjustmentsPanel: React.FC<AdjustmentsPanelProps> = ({
  adjustments,
  onPatch,
  onResetAll,
  onBeginTransaction,
  onEndTransaction,
}) => {
  const isDirty =
    adjustments.brightness !== 0 ||
    adjustments.contrast !== 0 ||
    adjustments.saturation !== 0 ||
    adjustments.hueRotation !== 0 ||
    Math.abs(adjustments.gamma - 1) > 0.01 ||
    adjustments.sharpness !== 0 ||
    adjustments.highlights !== 0 ||
    adjustments.shadows !== 0 ||
    adjustments.blur !== 0 ||
    adjustments.noise !== 0;

  return (
    <CollapsibleSection
      title="Adjustments"
      defaultOpen
      rightSlot={
        isDirty ? (
          <button
            type="button"
            onClick={onResetAll}
            className="flex items-center gap-1 text-[10px] font-semibold text-[var(--accent)] hover:underline"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        ) : undefined
      }
    >
      <StudioSlider
        label="Brightness"
        value={adjustments.brightness}
        min={-100}
        max={100}
        defaultValue={DEFAULT_ADJUSTMENTS.brightness}
        showSigned
        onChange={(v) => onPatch({ brightness: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
      <StudioSlider
        label="Contrast"
        value={adjustments.contrast}
        min={-100}
        max={100}
        defaultValue={DEFAULT_ADJUSTMENTS.contrast}
        showSigned
        onChange={(v) => onPatch({ contrast: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
      <StudioSlider
        label="Saturation"
        value={adjustments.saturation}
        min={-100}
        max={100}
        defaultValue={DEFAULT_ADJUSTMENTS.saturation}
        showSigned
        onChange={(v) => onPatch({ saturation: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
      <StudioSlider
        label="Hue Rotation"
        value={adjustments.hueRotation}
        min={-180}
        max={180}
        suffix="°"
        defaultValue={DEFAULT_ADJUSTMENTS.hueRotation}
        showSigned
        onChange={(v) => onPatch({ hueRotation: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
      <StudioSlider
        label="Gamma"
        value={adjustments.gamma}
        min={0.2}
        max={3.0}
        step={0.05}
        decimals={2}
        defaultValue={DEFAULT_ADJUSTMENTS.gamma}
        onChange={(v) => onPatch({ gamma: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
      <StudioSlider
        label="Sharpness"
        value={adjustments.sharpness}
        min={0}
        max={100}
        defaultValue={DEFAULT_ADJUSTMENTS.sharpness}
        onChange={(v) => onPatch({ sharpness: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
      <StudioSlider
        label="Highlights"
        value={adjustments.highlights}
        min={-100}
        max={100}
        defaultValue={DEFAULT_ADJUSTMENTS.highlights}
        showSigned
        onChange={(v) => onPatch({ highlights: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
      <StudioSlider
        label="Shadows"
        value={adjustments.shadows}
        min={-100}
        max={100}
        defaultValue={DEFAULT_ADJUSTMENTS.shadows}
        showSigned
        onChange={(v) => onPatch({ shadows: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
      <StudioSlider
        label="Blur"
        value={adjustments.blur}
        min={0}
        max={20}
        suffix="px"
        defaultValue={DEFAULT_ADJUSTMENTS.blur}
        onChange={(v) => onPatch({ blur: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
      <StudioSlider
        label="Noise"
        value={adjustments.noise}
        min={0}
        max={100}
        defaultValue={DEFAULT_ADJUSTMENTS.noise}
        extraAction={
          adjustments.noise > 0 ? (
            <button
              type="button"
              onClick={() =>
                onPatch({ noiseSeed: Math.floor(Math.random() * 99999) }, false)
              }
              title="Reseed noise grain"
              className="text-[var(--text-muted)] hover:text-[var(--accent)] p-0.5"
            >
              <RefreshCw className="w-3 h-3" />
            </button>
          ) : undefined
        }
        onChange={(v) => onPatch({ noise: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
    </CollapsibleSection>
  );
};
