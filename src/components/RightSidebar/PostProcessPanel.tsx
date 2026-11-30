import React from 'react';
import { RotateCcw } from 'lucide-react';
import { DEFAULT_POST_PROCESS } from '../../constants/presets';
import { PostProcessConfig } from '../../types/studio';
import { CollapsibleSection, StudioSlider } from '../ui/StudioControls';

interface PostProcessPanelProps {
  postProcess: PostProcessConfig;
  onPatch: (patch: Partial<PostProcessConfig>, transactional?: boolean) => void;
  onReset: () => void;
  onBeginTransaction: () => void;
  onEndTransaction: () => void;
}

export const PostProcessPanel: React.FC<PostProcessPanelProps> = ({
  postProcess,
  onPatch,
  onReset,
  onBeginTransaction,
  onEndTransaction,
}) => {
  const activeCount = [
    postProcess.bloom,
    postProcess.scanlines,
    postProcess.chromaticAberration,
    postProcess.vignette,
    postProcess.filmGrain,
  ].filter((v) => v > 0).length;

  return (
    <CollapsibleSection
      title="Post-Processing"
      badge={activeCount > 0 ? `${activeCount} ON` : undefined}
      defaultOpen
      rightSlot={
        activeCount > 0 ? (
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-1 text-[10px] font-semibold text-[var(--accent)] hover:underline"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        ) : undefined
      }
    >
      <StudioSlider
        label="Bloom / Glow"
        value={postProcess.bloom}
        min={0}
        max={100}
        suffix="%"
        defaultValue={DEFAULT_POST_PROCESS.bloom}
        onChange={(v) => onPatch({ bloom: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
      <StudioSlider
        label="CRT Scanlines"
        value={postProcess.scanlines}
        min={0}
        max={100}
        suffix="%"
        defaultValue={DEFAULT_POST_PROCESS.scanlines}
        onChange={(v) => onPatch({ scanlines: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
      <StudioSlider
        label="Chromatic Aberration"
        value={postProcess.chromaticAberration}
        min={0}
        max={20}
        suffix="px"
        defaultValue={DEFAULT_POST_PROCESS.chromaticAberration}
        onChange={(v) => onPatch({ chromaticAberration: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
      <StudioSlider
        label="Vignette"
        value={postProcess.vignette}
        min={0}
        max={100}
        suffix="%"
        defaultValue={DEFAULT_POST_PROCESS.vignette}
        onChange={(v) => onPatch({ vignette: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
      <StudioSlider
        label="Film Grain"
        value={postProcess.filmGrain}
        min={0}
        max={100}
        suffix="%"
        defaultValue={DEFAULT_POST_PROCESS.filmGrain}
        onChange={(v) => onPatch({ filmGrain: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />
    </CollapsibleSection>
  );
};
