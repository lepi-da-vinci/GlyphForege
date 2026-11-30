import React from 'react';
import { Dices, Download, Lock, Plus, Unlock, Upload, X } from 'lucide-react';
import { COLOR_PALETTES, PALETTE_CATEGORIES } from '../../constants/presets';
import {
  CanvasConfig,
  ColorConfig,
  ColorMode,
  PaletteCategoryId,
} from '../../types/studio';
import { CollapsibleSection, StudioSlider, StudioToggle } from '../ui/StudioControls';

const COLOR_MODES: { id: ColorMode; label: string }[] = [
  { id: 'original', label: 'Original' },
  { id: 'palette', label: 'Palette' },
  { id: 'duotone', label: 'Duotone' },
  { id: 'monochrome', label: 'Mono' },
  { id: 'inverted', label: 'Invert' },
];

interface ColorPanelProps {
  colorConfig: ColorConfig;
  canvasConfig: CanvasConfig;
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
  onBeginTransaction: () => void;
  onEndTransaction: () => void;
}

export const ColorPanel: React.FC<ColorPanelProps> = ({
  colorConfig,
  canvasConfig,
  onPatchColor,
  onPatchCanvas,
  onSetPaletteCategory,
  onSetPaletteName,
  onRandomizePalette,
  onUpdatePaletteColor,
  onTogglePaletteLock,
  onRemovePaletteColor,
  onAddPaletteColor,
  onExportPalette,
  onImportPalette,
  onBeginTransaction,
  onEndTransaction,
}) => {
  const palettesInCat = COLOR_PALETTES.filter(
    (p) => p.category === colorConfig.paletteCategory
  );

  return (
    <CollapsibleSection title="Color Engine" badge={colorConfig.mode} defaultOpen>
      {/* 5 Color Mode Selector */}
      <div className="grid grid-cols-5 gap-1">
        {COLOR_MODES.map((m) => {
          const active = colorConfig.mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onPatchColor({ mode: m.id }, false)}
              className={`py-1 text-[10px] font-semibold rounded-[var(--radius-ui)] border transition-colors ${
                active
                  ? 'bg-[var(--accent)] text-[var(--text-on-accent)] border-[var(--accent)]'
                  : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Color Intensity (0.0 - 2.5) */}
      <StudioSlider
        label="Intensity"
        value={colorConfig.intensity}
        min={0}
        max={2.5}
        step={0.05}
        decimals={2}
        defaultValue={1.1}
        onChange={(v) => onPatchColor({ intensity: v }, true)}
        onDragStart={onBeginTransaction}
        onDragEnd={onEndTransaction}
      />

      {/* Mode-Specific Pickers */}
      {colorConfig.mode === 'monochrome' && (
        <ColorSwatchRow
          label="Tint Color"
          hex={colorConfig.tintColor}
          onChange={(hex) => onPatchColor({ tintColor: hex }, true)}
          onBegin={onBeginTransaction}
          onEnd={onEndTransaction}
        />
      )}

      {colorConfig.mode === 'duotone' && (
        <div className="space-y-1.5">
          <ColorSwatchRow
            label="Shadow Color"
            hex={colorConfig.duotoneShadow}
            onChange={(hex) => onPatchColor({ duotoneShadow: hex }, true)}
            onBegin={onBeginTransaction}
            onEnd={onEndTransaction}
          />
          <ColorSwatchRow
            label="Highlight Color"
            hex={colorConfig.duotoneHighlight}
            onChange={(hex) => onPatchColor({ duotoneHighlight: hex }, true)}
            onBegin={onBeginTransaction}
            onEnd={onEndTransaction}
          />
        </div>
      )}

      {/* Collapsible Palette Editor when Palette Mode active */}
      {colorConfig.mode === 'palette' && (
        <div className="p-2 rounded-[var(--radius-ui)] bg-[var(--bg-recessed)] border border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center gap-1.5">
            <select
              value={colorConfig.paletteCategory}
              onChange={(e) => onSetPaletteCategory(e.target.value as PaletteCategoryId)}
              className="w-24 h-[25px] px-1.5 text-[10px] bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)]"
            >
              {PALETTE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              value={colorConfig.paletteName}
              onChange={(e) => onSetPaletteName(e.target.value)}
              className="flex-1 min-w-0 h-[25px] px-1.5 text-[10px] bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)]"
            >
              {palettesInCat.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
              {!palettesInCat.some((p) => p.name === colorConfig.paletteName) && (
                <option value={colorConfig.paletteName}>{colorConfig.paletteName}</option>
              )}
            </select>
            <button
              type="button"
              onClick={onRandomizePalette}
              title="Randomize palette (respects locked colors)"
              className="w-[25px] h-[25px] flex items-center justify-center bg-[var(--accent)] text-[var(--text-on-accent)] rounded-[var(--radius-ui)] hover:bg-[var(--accent-hover)]"
            >
              <Dices className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1 max-h-[160px] overflow-y-auto studio-scroll pr-0.5">
            {colorConfig.colors.map((c, idx) => (
              <div
                key={c.id}
                className={`flex items-center gap-1.5 px-1.5 py-1 bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)] ${
                  idx < colorConfig.colorDepth ? 'opacity-100' : 'opacity-45'
                }`}
              >
                <label
                  className="relative w-5 h-4 shrink-0 border border-white/20 cursor-pointer rounded-[2px]"
                  style={{ backgroundColor: c.hex }}
                >
                  <input
                    type="color"
                    value={c.hex}
                    onFocus={onBeginTransaction}
                    onBlur={onEndTransaction}
                    onChange={(e) =>
                      onUpdatePaletteColor(c.id, e.target.value.toUpperCase(), true)
                    }
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                </label>
                <span className="flex-1 font-mono text-[10.5px] text-[var(--text-primary)]">
                  {c.hex}
                </span>
                <button
                  type="button"
                  onClick={() => onTogglePaletteLock(c.id)}
                  className={`p-0.5 rounded ${
                    c.locked
                      ? 'bg-[var(--accent)] text-[var(--text-on-accent)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                  title={c.locked ? 'Unlock' : 'Lock'}
                >
                  {c.locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                </button>
                <button
                  type="button"
                  disabled={colorConfig.colors.length <= 1}
                  onClick={() => onRemovePaletteColor(c.id)}
                  className="p-0.5 text-[var(--text-muted)] hover:text-red-400 disabled:opacity-25"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={onAddPaletteColor}
              className="h-[24px] text-[10px] font-semibold bg-[var(--bg-card)] hover:border-[var(--accent)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)] flex items-center justify-center gap-1"
            >
              <Plus className="w-3 h-3" />
              New
            </button>
            <button
              type="button"
              onClick={onExportPalette}
              className="h-[24px] text-[10px] font-semibold bg-[var(--bg-card)] hover:border-[var(--accent)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)] flex items-center justify-center gap-1"
            >
              <Download className="w-3 h-3" />
              Export
            </button>
            <button
              type="button"
              onClick={onImportPalette}
              className="h-[24px] text-[10px] font-semibold bg-[var(--bg-card)] hover:border-[var(--accent)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)] flex items-center justify-center gap-1"
            >
              <Upload className="w-3 h-3" />
              Import
            </button>
          </div>

          <StudioSlider
            label="Color Depth"
            value={Math.min(colorConfig.colorDepth, colorConfig.colors.length)}
            min={1}
            max={Math.max(1, colorConfig.colors.length)}
            defaultValue={colorConfig.colors.length}
            onChange={(v) => onPatchColor({ colorDepth: v }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />

          <div className="grid grid-cols-2 gap-1">
            {(['luminance', 'euclidean'] as const).map((qm) => (
              <button
                key={qm}
                type="button"
                onClick={() => onPatchColor({ quantizeMode: qm }, false)}
                className={`py-0.5 text-[10px] font-semibold rounded-[var(--radius-ui)] border ${
                  colorConfig.quantizeMode === qm
                    ? 'bg-[var(--accent)] text-[var(--text-on-accent)] border-[var(--accent)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                }`}
              >
                {qm === 'luminance' ? 'Luminance Map' : 'Nearest RGB'}
              </button>
            ))}
          </div>
        </div>
      )}

      <StudioToggle
        label="Background Cell Fill (ASCII)"
        checked={colorConfig.bgCellFill}
        onChange={(v) => onPatchColor({ bgCellFill: v }, false)}
      />

      <StudioToggle
        label="Transparent Canvas BG"
        checked={canvasConfig.transparentBackground}
        onChange={(v) => onPatchCanvas({ transparentBackground: v }, false)}
      />

      {!canvasConfig.transparentBackground && (
        <ColorSwatchRow
          label="Canvas Background"
          hex={canvasConfig.backgroundColor}
          onChange={(hex) => onPatchCanvas({ backgroundColor: hex }, true)}
          onBegin={onBeginTransaction}
          onEnd={onEndTransaction}
        />
      )}
    </CollapsibleSection>
  );
};

interface ColorSwatchRowProps {
  label: string;
  hex: string;
  onChange: (hex: string) => void;
  onBegin: () => void;
  onEnd: () => void;
}

const ColorSwatchRow: React.FC<ColorSwatchRowProps> = ({
  label,
  hex,
  onChange,
  onBegin,
  onEnd,
}) => (
  <div className="flex items-center justify-between gap-2">
    <span className="text-[11px] font-medium text-[var(--text-muted)]">{label}</span>
    <div className="flex items-center gap-1.5 px-1.5 py-0.5 bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)]">
      <label
        className="relative w-5 h-4 border border-white/25 cursor-pointer rounded-[2px]"
        style={{ backgroundColor: hex }}
      >
        <input
          type="color"
          value={hex}
          onFocus={onBegin}
          onBlur={onEnd}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
        />
      </label>
      <span className="font-mono text-[10.5px] text-[var(--text-primary)]">{hex}</span>
    </div>
  </div>
);
