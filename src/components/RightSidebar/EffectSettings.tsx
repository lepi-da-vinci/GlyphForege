import React from 'react';
import { CHAR_SET_OPTIONS } from '../../constants/charSets';
import { getEffectProcessor } from '../../engine/effects';
import {
  CanvasConfig,
  CharSetPresetId,
  EffectLayer,
  FontStyleId,
} from '../../types/studio';
import { CollapsibleSection, StudioSlider, StudioToggle } from '../ui/StudioControls';

const FONT_STYLES: FontStyleId[] = ['Regular', 'Bold', 'Italic', 'Pixel Mono'];

interface EffectSettingsProps {
  layer: EffectLayer;
  canvasConfig: CanvasConfig;
  onPatchSettings: (patch: Record<string, unknown>, transactional?: boolean) => void;
  onPatchCanvas: (patch: Partial<CanvasConfig>, transactional?: boolean) => void;
  onBeginTransaction: () => void;
  onEndTransaction: () => void;
}

export const EffectSettings: React.FC<EffectSettingsProps> = ({
  layer,
  canvasConfig,
  onPatchSettings,
  onPatchCanvas,
  onBeginTransaction,
  onEndTransaction,
}) => {
  const proc = getEffectProcessor(layer.effectType);
  const s = layer.effectSettings;

  const num = (key: string, fallback: number) =>
    typeof s[key] === 'number' ? (s[key] as number) : fallback;
  const bool = (key: string, fallback = false) =>
    typeof s[key] === 'boolean' ? (s[key] as boolean) : fallback;
  const str = (key: string, fallback = '') =>
    typeof s[key] === 'string' ? (s[key] as string) : fallback;

  return (
    <CollapsibleSection title={`${proc.name} Settings`} badge={layer.name} defaultOpen>
      {/* Dynamic Per-Effect Parameter Controls */}
      {layer.effectType === 'ascii' && (
        <>
          <StudioSlider
            label="Scale"
            value={num('scale', 2)}
            min={1}
            max={10}
            step={0.5}
            decimals={1}
            defaultValue={2}
            onChange={(v) => onPatchSettings({ scale: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Spacing"
            value={num('spacing', 0)}
            min={-2}
            max={10}
            step={0.5}
            decimals={1}
            suffix="px"
            defaultValue={0}
            onChange={(v) => onPatchSettings({ spacing: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />

          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[var(--text-muted)]">
              Character Set
            </label>
            <select
              value={str('charSetId', 'DETAILED')}
              onChange={(e) =>
                onPatchSettings({ charSetId: e.target.value as CharSetPresetId }, false)
              }
              className="w-full h-[28px] px-2 text-[11px] font-mono bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)] focus:outline-none focus:border-[var(--accent)]"
            >
              {CHAR_SET_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {str('charSetId', 'DETAILED') === 'CUSTOM' && (
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-[var(--text-muted)]">
                Custom Characters (Dark → Light)
              </label>
              <input
                type="text"
                value={str('customChars', ' .:-=+*#%@')}
                onFocus={onBeginTransaction}
                onBlur={onEndTransaction}
                onChange={(e) => onPatchSettings({ customChars: e.target.value }, true)}
                spellCheck={false}
                className="w-full h-[28px] px-2 text-[11px] font-mono bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          )}

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-medium text-[var(--text-muted)]">
                Inject Characters
              </label>
              {str('injectText') && (
                <button
                  type="button"
                  onClick={() => onPatchSettings({ injectText: '' }, false)}
                  className="text-[10px] text-[var(--accent)] hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            <input
              type="text"
              value={str('injectText')}
              onFocus={onBeginTransaction}
              onBlur={onEndTransaction}
              onChange={(e) => onPatchSettings({ injectText: e.target.value }, true)}
              placeholder="Watermark / text... (e.g. @GLYPHFORGE)"
              spellCheck={false}
              className="w-full h-[28px] px-2 text-[11px] font-mono bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <StudioSlider
            label="Character Offset"
            value={num('charOffset', 0)}
            min={0}
            max={10}
            defaultValue={0}
            onChange={(v) => onPatchSettings({ charOffset: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />

          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[var(--text-muted)]">
              Font Style
            </label>
            <div className="grid grid-cols-4 gap-1">
              {FONT_STYLES.map((fs) => {
                const active = str('fontStyle', 'Regular') === fs;
                return (
                  <button
                    key={fs}
                    type="button"
                    onClick={() => onPatchSettings({ fontStyle: fs }, false)}
                    className={`py-1 text-[10px] font-semibold rounded-[var(--radius-ui)] border transition-colors ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--text-on-accent)] border-[var(--accent)]'
                        : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {fs === 'Pixel Mono' ? 'Pixel' : fs}
                  </button>
                );
              })}
            </div>
          </div>

          <StudioToggle
            label="Invert Luminance"
            checked={bool('invertLuminance', false)}
            onChange={(v) => onPatchSettings({ invertLuminance: v }, false)}
          />
        </>
      )}

      {layer.effectType === 'dithering' && (
        <>
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[var(--text-muted)]">
              Algorithm
            </label>
            <select
              value={str('algorithm', 'bayer8')}
              onChange={(e) => onPatchSettings({ algorithm: e.target.value }, false)}
              className="w-full h-[28px] px-2 text-[11px] bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)]"
            >
              <option value="bayer4">Ordered Bayer 4×4</option>
              <option value="bayer8">Ordered Bayer 8×8</option>
              <option value="floyd-steinberg">Floyd-Steinberg Error Diffusion</option>
            </select>
          </div>
          <StudioSlider
            label="Color Levels"
            value={num('levels', 4)}
            min={2}
            max={8}
            defaultValue={4}
            onChange={(v) => onPatchSettings({ levels: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Pixel Scale"
            value={num('scale', 2)}
            min={1}
            max={8}
            suffix="x"
            defaultValue={2}
            onChange={(v) => onPatchSettings({ scale: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
        </>
      )}

      {layer.effectType === 'halftone' && (
        <>
          <StudioSlider
            label="Dot Grid Size"
            value={num('dotSize', 10)}
            min={4}
            max={24}
            suffix="px"
            defaultValue={10}
            onChange={(v) => onPatchSettings({ dotSize: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Grid Angle"
            value={num('angle', 45)}
            min={0}
            max={90}
            suffix="°"
            defaultValue={45}
            onChange={(v) => onPatchSettings({ angle: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <div className="grid grid-cols-2 gap-1">
            {(['circle', 'diamond'] as const).map((shape) => (
              <button
                key={shape}
                type="button"
                onClick={() => onPatchSettings({ shape }, false)}
                className={`py-1 text-[10.5px] font-semibold capitalize rounded-[var(--radius-ui)] border ${
                  str('shape', 'circle') === shape
                    ? 'bg-[var(--accent)] text-[var(--text-on-accent)] border-[var(--accent)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                }`}
              >
                {shape}
              </button>
            ))}
          </div>
          <StudioToggle
            label="CMYK 4-Plate Angles"
            checked={bool('cmykMode', false)}
            onChange={(v) => onPatchSettings({ cmykMode: v }, false)}
          />
        </>
      )}

      {layer.effectType === 'matrix-rain' && (
        <>
          <StudioSlider
            label="Glyph Cell Size"
            value={num('cellSize', 14)}
            min={8}
            max={28}
            suffix="px"
            defaultValue={14}
            onChange={(v) => onPatchSettings({ cellSize: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Fall Speed"
            value={num('speed', 1.0)}
            min={0.2}
            max={3.0}
            step={0.1}
            decimals={1}
            suffix="x"
            defaultValue={1.0}
            onChange={(v) => onPatchSettings({ speed: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Trail Length"
            value={num('trailLength', 14)}
            min={4}
            max={30}
            defaultValue={14}
            onChange={(v) => onPatchSettings({ trailLength: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Stream Density"
            value={num('density', 0.78)}
            min={0.2}
            max={1.0}
            step={0.05}
            decimals={2}
            defaultValue={0.78}
            onChange={(v) => onPatchSettings({ density: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
        </>
      )}

      {layer.effectType === 'dots' && (
        <>
          <StudioSlider
            label="Dot Scale"
            value={num('dotScale', 10)}
            min={4}
            max={28}
            suffix="px"
            defaultValue={10}
            onChange={(v) => onPatchSettings({ dotScale: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Spacing"
            value={num('spacing', 2)}
            min={0}
            max={12}
            suffix="px"
            defaultValue={2}
            onChange={(v) => onPatchSettings({ spacing: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Min Radius"
            value={num('minRadius', 0.08)}
            min={0}
            max={0.5}
            step={0.02}
            decimals={2}
            defaultValue={0.08}
            onChange={(v) => onPatchSettings({ minRadius: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioToggle
            label="Scale Opacity by Luminance"
            checked={bool('opacityScaling', false)}
            onChange={(v) => onPatchSettings({ opacityScaling: v }, false)}
          />
        </>
      )}

      {layer.effectType === 'contour' && (
        <>
          <StudioSlider
            label="Iso-Luminance Bands"
            value={num('levels', 10)}
            min={2}
            max={20}
            defaultValue={10}
            onChange={(v) => onPatchSettings({ levels: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Line Thickness"
            value={num('lineWidth', 1)}
            min={1}
            max={4}
            suffix="px"
            defaultValue={1}
            onChange={(v) => onPatchSettings({ lineWidth: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioToggle
            label="Fill Elevation Bands"
            checked={bool('fillBands', false)}
            onChange={(v) => onPatchSettings({ fillBands: v }, false)}
          />
        </>
      )}

      {layer.effectType === 'pixel-sort' && (
        <>
          <div className="grid grid-cols-2 gap-1">
            {(['horizontal', 'vertical'] as const).map((dir) => (
              <button
                key={dir}
                type="button"
                onClick={() => onPatchSettings({ direction: dir }, false)}
                className={`py-1 text-[10.5px] font-semibold capitalize rounded-[var(--radius-ui)] border ${
                  str('direction', 'horizontal') === dir
                    ? 'bg-[var(--accent)] text-[var(--text-on-accent)] border-[var(--accent)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                }`}
              >
                {dir}
              </button>
            ))}
          </div>
          <StudioSlider
            label="Low Threshold"
            value={num('lowThreshold', 0.22)}
            min={0}
            max={1}
            step={0.02}
            decimals={2}
            defaultValue={0.22}
            onChange={(v) => onPatchSettings({ lowThreshold: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="High Threshold"
            value={num('highThreshold', 0.85)}
            min={0}
            max={1}
            step={0.02}
            decimals={2}
            defaultValue={0.85}
            onChange={(v) => onPatchSettings({ highThreshold: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <div className="grid grid-cols-2 gap-1">
            {(['luminance', 'hue'] as const).map((sb) => (
              <button
                key={sb}
                type="button"
                onClick={() => onPatchSettings({ sortBy: sb }, false)}
                className={`py-1 text-[10.5px] font-semibold capitalize rounded-[var(--radius-ui)] border ${
                  str('sortBy', 'luminance') === sb
                    ? 'bg-[var(--accent)] text-[var(--text-on-accent)] border-[var(--accent)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                }`}
              >
                Sort: {sb}
              </button>
            ))}
          </div>
          <StudioToggle
            label="Reverse Sort Order"
            checked={bool('reverse', false)}
            onChange={(v) => onPatchSettings({ reverse: v }, false)}
          />
        </>
      )}

      {layer.effectType === 'blockify' && (
        <>
          <StudioSlider
            label="Block Width"
            value={num('blockWidth', 14)}
            min={4}
            max={64}
            suffix="px"
            defaultValue={14}
            onChange={(v) => onPatchSettings({ blockWidth: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Block Height"
            value={num('blockHeight', 14)}
            min={4}
            max={64}
            suffix="px"
            defaultValue={14}
            onChange={(v) => onPatchSettings({ blockHeight: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Gap / Spacing"
            value={num('gap', 2)}
            min={0}
            max={12}
            suffix="px"
            defaultValue={2}
            onChange={(v) => onPatchSettings({ gap: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Corner Radius"
            value={num('cornerRadius', 2)}
            min={0}
            max={20}
            suffix="px"
            defaultValue={2}
            onChange={(v) => onPatchSettings({ cornerRadius: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
        </>
      )}

      {layer.effectType === 'threshold' && (
        <>
          <StudioSlider
            label="Cutoff"
            value={num('cutoff', 128)}
            min={0}
            max={255}
            defaultValue={128}
            onChange={(v) => onPatchSettings({ cutoff: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Softness"
            value={num('softness', 12)}
            min={0}
            max={64}
            defaultValue={12}
            onChange={(v) => onPatchSettings({ softness: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Banding Steps"
            value={num('levels', 2)}
            min={2}
            max={8}
            defaultValue={2}
            onChange={(v) => onPatchSettings({ levels: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
        </>
      )}

      {layer.effectType === 'edge-detection' && (
        <>
          <StudioSlider
            label="Edge Threshold"
            value={num('threshold', 32)}
            min={5}
            max={180}
            defaultValue={32}
            onChange={(v) => onPatchSettings({ threshold: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Sobel Strength"
            value={num('strength', 1.5)}
            min={0.5}
            max={3.0}
            step={0.1}
            decimals={1}
            defaultValue={1.5}
            onChange={(v) => onPatchSettings({ strength: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioToggle
            label="Invert Paper Background"
            checked={bool('invertBg', false)}
            onChange={(v) => onPatchSettings({ invertBg: v }, false)}
          />
        </>
      )}

      {layer.effectType === 'crosshatch' && (
        <>
          <StudioSlider
            label="Cell Size"
            value={num('cellSize', 10)}
            min={6}
            max={24}
            suffix="px"
            defaultValue={10}
            onChange={(v) => onPatchSettings({ cellSize: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Stroke Width"
            value={num('lineWidth', 1.2)}
            min={0.5}
            max={3.0}
            step={0.1}
            decimals={1}
            suffix="px"
            defaultValue={1.2}
            onChange={(v) => onPatchSettings({ lineWidth: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Ink Density"
            value={num('density', 1.0)}
            min={0.4}
            max={1.8}
            step={0.05}
            decimals={2}
            defaultValue={1.0}
            onChange={(v) => onPatchSettings({ density: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
        </>
      )}

      {layer.effectType === 'wave-lines' && (
        <>
          <StudioSlider
            label="Line Spacing"
            value={num('lineSpacing', 10)}
            min={4}
            max={24}
            suffix="px"
            defaultValue={10}
            onChange={(v) => onPatchSettings({ lineSpacing: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Amplitude"
            value={num('amplitude', 10)}
            min={1}
            max={24}
            suffix="px"
            defaultValue={10}
            onChange={(v) => onPatchSettings({ amplitude: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Frequency"
            value={num('frequency', 0.12)}
            min={0.02}
            max={0.35}
            step={0.01}
            decimals={2}
            defaultValue={0.12}
            onChange={(v) => onPatchSettings({ frequency: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Line Width"
            value={num('lineWidth', 1.6)}
            min={0.5}
            max={4.0}
            step={0.1}
            decimals={1}
            suffix="px"
            defaultValue={1.6}
            onChange={(v) => onPatchSettings({ lineWidth: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioToggle
            label="Animate Wave Phase"
            checked={bool('animate', false)}
            onChange={(v) => onPatchSettings({ animate: v }, false)}
          />
        </>
      )}

      {layer.effectType === 'noise-field' && (
        <>
          <StudioSlider
            label="Frequency"
            value={num('frequency', 0.02)}
            min={0.005}
            max={0.08}
            step={0.005}
            decimals={3}
            defaultValue={0.02}
            onChange={(v) => onPatchSettings({ frequency: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Warp Strength"
            value={num('strength', 28)}
            min={2}
            max={80}
            suffix="px"
            defaultValue={28}
            onChange={(v) => onPatchSettings({ strength: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Octaves"
            value={num('octaves', 3)}
            min={1}
            max={4}
            defaultValue={3}
            onChange={(v) => onPatchSettings({ octaves: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioToggle
            label="Animate Flow Field"
            checked={bool('animate', false)}
            onChange={(v) => onPatchSettings({ animate: v }, false)}
          />
          {bool('animate', false) && (
            <StudioSlider
              label="Flow Speed"
              value={num('speed', 1.0)}
              min={0.2}
              max={3.0}
              step={0.1}
              decimals={1}
              suffix="x"
              defaultValue={1.0}
              onChange={(v) => onPatchSettings({ speed: v }, true)}
              onDragStart={onBeginTransaction}
              onDragEnd={onEndTransaction}
            />
          )}
        </>
      )}

      {layer.effectType === 'voronoi' && (
        <>
          <StudioSlider
            label="Cell Count"
            value={num('cellCount', 220)}
            min={25}
            max={900}
            step={15}
            defaultValue={220}
            onChange={(v) => onPatchSettings({ cellCount: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Seed Jitter"
            value={num('jitter', 0.85)}
            min={0}
            max={1}
            step={0.05}
            decimals={2}
            defaultValue={0.85}
            onChange={(v) => onPatchSettings({ jitter: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioToggle
            label="Stroke Cell Edges"
            checked={bool('showEdges', true)}
            onChange={(v) => onPatchSettings({ showEdges: v }, false)}
          />
        </>
      )}

      {layer.effectType === 'vhs' && (
        <>
          <StudioSlider
            label="Chromatic Shift"
            value={num('chromaticShift', 6)}
            min={0}
            max={24}
            suffix="px"
            defaultValue={6}
            onChange={(v) => onPatchSettings({ chromaticShift: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Tracking Jitter"
            value={num('jitter', 10)}
            min={0}
            max={30}
            defaultValue={10}
            onChange={(v) => onPatchSettings({ jitter: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Scanline Darkness"
            value={num('scanlineIntensity', 45)}
            min={0}
            max={100}
            suffix="%"
            defaultValue={45}
            onChange={(v) => onPatchSettings({ scanlineIntensity: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Analog Tape Noise"
            value={num('tapeNoise', 28)}
            min={0}
            max={100}
            suffix="%"
            defaultValue={28}
            onChange={(v) => onPatchSettings({ tapeNoise: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
        </>
      )}

      {layer.effectType === 'braille' && (
        <>
          <StudioSlider
            label="Braille Cell Size"
            value={num('cellSize', 10)}
            min={6}
            max={24}
            suffix="px"
            defaultValue={10}
            onChange={(v) => onPatchSettings({ cellSize: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Dot Threshold"
            value={num('threshold', 0.32)}
            min={0.05}
            max={0.95}
            step={0.03}
            decimals={2}
            defaultValue={0.32}
            onChange={(v) => onPatchSettings({ threshold: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioToggle
            label="Invert Braille Dots"
            checked={bool('invert', false)}
            onChange={(v) => onPatchSettings({ invert: v }, false)}
          />
        </>
      )}

      {layer.effectType === 'thermal' && (
        <>
          <div className="grid grid-cols-2 gap-1">
            {(['ironbow', 'predator', 'arctic', 'toxic'] as const).map((pal) => (
              <button
                key={pal}
                type="button"
                onClick={() => onPatchSettings({ palette: pal }, false)}
                className={`py-1 text-[10px] font-semibold capitalize rounded-[var(--radius-ui)] border ${
                  str('palette', 'ironbow') === pal
                    ? 'bg-[var(--accent)] text-[var(--text-on-accent)] border-[var(--accent)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                }`}
              >
                {pal}
              </button>
            ))}
          </div>
          <StudioSlider
            label="Heat Sensitivity"
            value={num('sensitivity', 1.15)}
            min={0.4}
            max={2.5}
            step={0.05}
            decimals={2}
            defaultValue={1.15}
            onChange={(v) => onPatchSettings({ sensitivity: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioToggle
            label="Isotherm Contour Lines"
            checked={bool('contourLines', true)}
            onChange={(v) => onPatchSettings({ contourLines: v }, false)}
          />
          <StudioToggle
            label="Invert Heat Polarity"
            checked={bool('invertHeat', false)}
            onChange={(v) => onPatchSettings({ invertHeat: v }, false)}
          />
        </>
      )}

      {layer.effectType === 'glitch-slice' && (
        <>
          <StudioSlider
            label="Slice Bands"
            value={num('sliceCount', 18)}
            min={3}
            max={60}
            defaultValue={18}
            onChange={(v) => onPatchSettings({ sliceCount: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Max Tear Shift"
            value={num('maxShift', 42)}
            min={2}
            max={160}
            suffix="px"
            defaultValue={42}
            onChange={(v) => onPatchSettings({ maxShift: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="RGB Split"
            value={num('rgbSplit', 8)}
            min={0}
            max={30}
            suffix="px"
            defaultValue={8}
            onChange={(v) => onPatchSettings({ rgbSplit: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioToggle
            label="Animate Glitch Bursts"
            checked={bool('animate', true)}
            onChange={(v) => onPatchSettings({ animate: v }, false)}
          />
        </>
      )}

      {layer.effectType === 'stipple' && (
        <>
          <StudioSlider
            label="Dot Size"
            value={num('dotSize', 2.0)}
            min={0.8}
            max={6.0}
            step={0.2}
            decimals={1}
            suffix="px"
            defaultValue={2.0}
            onChange={(v) => onPatchSettings({ dotSize: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Ink Density"
            value={num('density', 1.15)}
            min={0.3}
            max={2.2}
            step={0.05}
            decimals={2}
            defaultValue={1.15}
            onChange={(v) => onPatchSettings({ density: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Organic Jitter"
            value={num('jitter', 0.9)}
            min={0}
            max={1}
            step={0.05}
            decimals={2}
            defaultValue={0.9}
            onChange={(v) => onPatchSettings({ jitter: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioToggle
            label="Invert Stipple Tone"
            checked={bool('invert', false)}
            onChange={(v) => onPatchSettings({ invert: v }, false)}
          />
        </>
      )}

      {layer.effectType === 'crt-phosphor' && (
        <>
          <div className="grid grid-cols-3 gap-1">
            {(['aperture', 'slot', 'shadow'] as const).map((ms) => (
              <button
                key={ms}
                type="button"
                onClick={() => onPatchSettings({ maskStyle: ms }, false)}
                className={`py-1 text-[10px] font-semibold capitalize rounded-[var(--radius-ui)] border ${
                  str('maskStyle', 'aperture') === ms
                    ? 'bg-[var(--accent)] text-[var(--text-on-accent)] border-[var(--accent)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                }`}
              >
                {ms}
              </button>
            ))}
          </div>
          <StudioSlider
            label="Triad Pitch"
            value={num('triadSize', 9)}
            min={6}
            max={24}
            suffix="px"
            defaultValue={9}
            onChange={(v) => onPatchSettings({ triadSize: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
          <StudioSlider
            label="Phosphor Boost"
            value={num('phosphorBoost', 1.25)}
            min={0.6}
            max={2.2}
            step={0.05}
            decimals={2}
            defaultValue={1.25}
            onChange={(v) => onPatchSettings({ phosphorBoost: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
        </>
      )}

      {/* Output Width Control */}
      <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-[var(--text-muted)]">
            Output Width
          </span>
          <span className="font-mono text-[10px] text-[var(--text-primary)]">
            {canvasConfig.outputWidth === 0 ? 'Auto' : `${canvasConfig.outputWidth}px`}
          </span>
        </div>
        <select
          value={canvasConfig.outputWidth}
          onChange={(e) => onPatchCanvas({ outputWidth: Number(e.target.value) }, false)}
          className="w-full h-[26px] px-2 text-[10.5px] font-mono bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)]"
        >
          <option value={0}>Auto (Match Source)</option>
          <option value={512}>512 px (Fast)</option>
          <option value={768}>768 px (Balanced)</option>
          <option value={1024}>1024 px (HD)</option>
          <option value={1440}>1440 px (High-Res)</option>
          <option value={2048}>2048 px (2K Print)</option>
          <option value={3072}>3072 px (3K Ultra)</option>
        </select>
      </div>
    </CollapsibleSection>
  );
};
