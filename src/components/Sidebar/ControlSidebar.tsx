import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, RotateCcw } from 'lucide-react';
import {
  CHARACTER_CATEGORIES,
  CHARACTER_SETS,
  COLOR_PALETTES,
  DEFAULT_FILTERS,
  PALETTE_CATEGORIES,
  PRESET_CATEGORIES,
  STUDIO_PRESETS,
} from '../../constants/presets';
import { isValidHex, normalizeHex } from '../../engine/mathFilters';
import {
  AsciiSettings,
  CharacterCategoryId,
  ColorSettings,
  ExportFormat,
  FilterConfig,
  FontStyleId,
  PaletteCategoryId,
  PresetCategoryId,
  StudioConfig,
} from '../../types/studio';
import { GothicCheckbox } from './GothicCheckbox';
import { GothicLogo, SectionHeading } from './GothicLogo';
import { PaletteEditor } from './PaletteEditor';
import { RetroSlider } from './RetroSlider';
import { StepperSelect } from './StepperSelect';

const FONT_STYLES: FontStyleId[] = ['Regular', 'Bold', 'Italic', 'Pixel Mono'];
const EXPORT_FORMATS: ExportFormat[] = ['png', 'txt', 'svg'];

interface ControlSidebarProps {
  config: StudioConfig;
  exportFormat: ExportFormat;
  onChangeExportFormat: (fmt: ExportFormat) => void;
  onExport: () => void;
  onBeginTransaction: () => void;
  onEndTransaction: () => void;
  onSetPresetCategory: (cat: PresetCategoryId) => void;
  onSetPresetName: (name: string) => void;
  onRandomizePreset: () => void;
  onPatchAscii: (patch: Partial<AsciiSettings>, transactional?: boolean) => void;
  onSetCharacterCategory: (cat: CharacterCategoryId) => void;
  onSetCharacterSetName: (name: string) => void;
  onRandomizeCharacterSet: () => void;
  onPatchColor: (patch: Partial<ColorSettings>, transactional?: boolean) => void;
  onSetPaletteCategory: (cat: PaletteCategoryId) => void;
  onSetPaletteName: (name: string) => void;
  onRandomizePalette: () => void;
  onUpdatePaletteColor: (id: string, hex: string, transactional?: boolean) => void;
  onTogglePaletteLock: (id: string) => void;
  onRemovePaletteColor: (id: string) => void;
  onAddPaletteColor: () => void;
  onExportPalette: () => void;
  onImportPalette: () => void;
  onPatchFilters: (patch: Partial<FilterConfig>, transactional?: boolean) => void;
  onResetAllFilters: () => void;
}

export const ControlSidebar: React.FC<ControlSidebarProps> = ({
  config,
  exportFormat,
  onChangeExportFormat,
  onExport,
  onBeginTransaction,
  onEndTransaction,
  onSetPresetCategory,
  onSetPresetName,
  onRandomizePreset,
  onPatchAscii,
  onSetCharacterCategory,
  onSetCharacterSetName,
  onRandomizeCharacterSet,
  onPatchColor,
  onSetPaletteCategory,
  onSetPaletteName,
  onRandomizePalette,
  onUpdatePaletteColor,
  onTogglePaletteLock,
  onRemovePaletteColor,
  onAddPaletteColor,
  onExportPalette,
  onImportPalette,
  onPatchFilters,
  onResetAllFilters,
}) => {
  const [bgDraft, setBgDraft] = useState(config.ascii.backgroundColor);

  useEffect(() => {
    setBgDraft(config.ascii.backgroundColor);
  }, [config.ascii.backgroundColor]);

  const presetsInCategory = STUDIO_PRESETS.filter(
    (p) => p.category === config.presetCategory
  ).map((p) => p.name);

  const charSetsInCategory = CHARACTER_SETS.filter(
    (s) => s.category === config.ascii.characterCategory
  ).map((s) => s.name);

  const palettesInCategory = COLOR_PALETTES.filter(
    (p) => p.category === config.color.paletteCategory
  ).map((p) => p.name);

  const cycleExportFormat = () => {
    const idx = EXPORT_FORMATS.indexOf(exportFormat);
    onChangeExportFormat(EXPORT_FORMATS[(idx + 1) % EXPORT_FORMATS.length]);
  };

  const hasAnyFilterModified =
    config.filters.brightness !== 0 ||
    config.filters.contrast !== 0 ||
    config.filters.saturation !== 0 ||
    config.filters.vibrance !== 0 ||
    config.filters.highlights !== 0 ||
    config.filters.shadows !== 0 ||
    config.filters.blur !== 0 ||
    config.filters.sharpen !== 0 ||
    config.filters.noise !== 0;

  return (
    <aside className="w-[360px] shrink-0 h-full parchment-texture border-l border-[#D5C7BC] flex flex-col overflow-hidden">
      {/* Brand Header & Export Bar (Sticky Top) */}
      <div className="shrink-0 pb-3 px-4 border-b border-[#D5C7BC] bg-[#EFE6DD]">
        <GothicLogo />

        <div className="flex items-center gap-2 mt-1">
          <button
            type="button"
            onClick={onExport}
            className="clip-ribbon flex-1 h-[34px] bg-[#231919] hover:bg-[#382727] active:bg-[#160F0F] text-[#FAF5F0] text-[12px] font-gothic font-bold tracking-[0.08em] uppercase flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export {exportFormat === 'png' ? 'Image' : exportFormat.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={cycleExportFormat}
            title="Switch export format (PNG / TXT / SVG)"
            className="clip-ribbon-sm w-[72px] h-[34px] bg-[#8C3B3B] hover:bg-[#A64646] active:bg-[#732E2E] text-[#FAF5F0] font-mono text-[11.5px] font-bold tracking-wider uppercase flex items-center justify-center transition-colors"
          >
            {exportFormat.toUpperCase()}
          </button>
        </div>
      </div>

      {/* Scrollable Control Sections */}
      <div className="flex-1 overflow-y-auto gothic-scroll px-4 pb-8 space-y-3">
        {/* 1. PRESET SECTION */}
        <section className="space-y-2.5">
          <div className="pt-3 pb-1 flex items-center gap-1.5">
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-[#8C3B3B]" aria-hidden="true">
              <path
                d="M8 0.5 L9.8 6.2 L15.5 8 L9.8 9.8 L8 15.5 L6.2 9.8 L0.5 8 L6.2 6.2 Z"
                fill="currentColor"
              />
            </svg>
            <h2 className="font-gothic text-[12.5px] font-bold tracking-[0.08em] uppercase text-[#231919]">
              Preset
            </h2>
          </div>

          <StepperSelect
            label="Category"
            value={config.presetCategory}
            options={PRESET_CATEGORIES}
            onChange={(val) => onSetPresetCategory(val as PresetCategoryId)}
          />

          <StepperSelect
            label="Preset"
            value={config.presetName}
            options={
              presetsInCategory.includes(config.presetName)
                ? presetsInCategory
                : [config.presetName, ...presetsInCategory]
            }
            onChange={onSetPresetName}
            onRandomize={onRandomizePreset}
            randomizeTitle="Randomize Preset (R)"
          />
        </section>

        {/* 2. ASCII GROUP SECTION */}
        <section className="space-y-2.5">
          <SectionHeading title="ASCII Group" />

          <RetroSlider
            label="Depth"
            value={config.ascii.depth}
            min={1}
            max={64}
            defaultValue={28}
            showRatio
            showSteppers
            onChange={(val) => onPatchAscii({ depth: val }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />

          <StepperSelect
            label="Character Category"
            value={config.ascii.characterCategory}
            options={CHARACTER_CATEGORIES}
            onChange={(val) => onSetCharacterCategory(val as CharacterCategoryId)}
          />

          <StepperSelect
            label="Character Set"
            value={config.ascii.characterSetName}
            options={
              charSetsInCategory.includes(config.ascii.characterSetName)
                ? charSetsInCategory
                : [config.ascii.characterSetName, ...charSetsInCategory]
            }
            onChange={onSetCharacterSetName}
            onRandomize={onRandomizeCharacterSet}
            randomizeTitle="Randomize Character Set"
          />

          {/* Editable Custom Character String Field */}
          <div className="space-y-1">
            <label className="block text-[10.5px] font-semibold text-[#6E5A53]">
              Active Characters (Dark → Light)
            </label>
            <input
              type="text"
              value={config.ascii.characterSet}
              onFocus={onBeginTransaction}
              onBlur={onEndTransaction}
              onChange={(e) =>
                onPatchAscii(
                  { characterSet: e.target.value, characterSetName: 'Custom' },
                  true
                )
              }
              spellCheck={false}
              className="w-full h-[28px] px-2 bg-[#F7F1EB] border border-[#D5C7BC] focus:border-[#8C3B3B] focus:outline-none font-mono text-[11.5px] text-[#231919]"
              placeholder=" .:-=+*#%@"
            />
          </div>

          {/* Inject Characters */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-[#6E5A53]">
                Inject Characters
              </label>
              {config.ascii.injectCharacters && (
                <button
                  type="button"
                  onClick={() => onPatchAscii({ injectCharacters: '' }, false)}
                  className="text-[10px] font-semibold text-[#8C3B3B] hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            <input
              type="text"
              value={config.ascii.injectCharacters}
              onFocus={onBeginTransaction}
              onBlur={onEndTransaction}
              onChange={(e) => onPatchAscii({ injectCharacters: e.target.value }, true)}
              spellCheck={false}
              placeholder="Enter text... (e.g. @GLYPHFORGE)"
              className="w-full h-[29px] px-2 bg-[#F7F1EB] border border-[#D5C7BC] focus:border-[#8C3B3B] focus:outline-none font-mono text-[11.5px] text-[#231919] placeholder:text-[#A59489]"
            />
          </div>

          <RetroSlider
            label="Character Offset"
            value={config.ascii.characterOffset}
            min={0}
            max={10}
            defaultValue={0}
            showRatio
            showSteppers
            onChange={(val) => onPatchAscii({ characterOffset: val }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />

          <StepperSelect
            label="Font Style"
            value={config.ascii.fontStyle}
            options={FONT_STYLES}
            onChange={(val) => onPatchAscii({ fontStyle: val as FontStyleId }, false)}
          />

          <RetroSlider
            label="Phosphor Glow"
            value={config.ascii.glow}
            min={0}
            max={100}
            defaultValue={0}
            suffix="%"
            onChange={(val) => onPatchAscii({ glow: val }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />

          <div className="pt-1 space-y-1.5">
            <GothicCheckbox
              label="Use Palette"
              checked={config.ascii.usePalette}
              onChange={(checked) => onPatchAscii({ usePalette: checked }, false)}
            />

            <GothicCheckbox
              label="Transparent Background"
              checked={config.ascii.transparentBackground}
              onChange={(checked) => onPatchAscii({ transparentBackground: checked }, false)}
            />
          </div>

          {/* Background Color Swatch + Hex */}
          <div
            className={`space-y-1 transition-opacity ${
              config.ascii.transparentBackground ? 'opacity-45 pointer-events-none' : 'opacity-100'
            }`}
          >
            <span className="block text-[11px] font-semibold text-[#6E5A53]">
              Background Color
            </span>
            <div className="flex items-center gap-2 px-2 py-1 bg-[#F7F1EB] border border-[#D5C7BC]">
              <label
                className="relative w-7 h-5 shrink-0 border border-[#231919]/40 cursor-pointer"
                style={{ backgroundColor: config.ascii.backgroundColor }}
              >
                <input
                  type="color"
                  value={config.ascii.backgroundColor}
                  onFocus={onBeginTransaction}
                  onBlur={onEndTransaction}
                  onChange={(e) =>
                    onPatchAscii({ backgroundColor: e.target.value.toUpperCase() }, true)
                  }
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  aria-label="Background color picker"
                />
              </label>
              <input
                type="text"
                value={bgDraft}
                onChange={(e) => {
                  const up = e.target.value.toUpperCase();
                  setBgDraft(up);
                  if (isValidHex(up) && up.replace('#', '').length === 6) {
                    onPatchAscii({ backgroundColor: normalizeHex(up) }, false);
                  }
                }}
                onBlur={() => {
                  if (isValidHex(bgDraft)) {
                    const norm = normalizeHex(bgDraft);
                    setBgDraft(norm);
                    onPatchAscii({ backgroundColor: norm }, false);
                  } else {
                    setBgDraft(config.ascii.backgroundColor);
                  }
                }}
                maxLength={7}
                spellCheck={false}
                className="flex-1 bg-transparent font-mono text-[11.5px] font-medium text-[#231919] focus:outline-none"
                aria-label="Background hex code"
              />
            </div>
          </div>
        </section>

        {/* 3. COLOR GROUP SECTION */}
        <section
          className={`space-y-2.5 transition-opacity ${
            config.ascii.usePalette ? 'opacity-100' : 'opacity-50'
          }`}
        >
          <SectionHeading
            title="Color Group"
            rightSlot={
              !config.ascii.usePalette && (
                <span className="font-mono text-[9.5px] uppercase text-[#8C3B3B]">
                  Original RGB
                </span>
              )
            }
          />

          <StepperSelect
            label="Category"
            value={config.color.paletteCategory}
            options={PALETTE_CATEGORIES}
            onChange={(val) => onSetPaletteCategory(val as PaletteCategoryId)}
          />

          <StepperSelect
            label="Palette"
            value={config.color.paletteName}
            options={
              palettesInCategory.includes(config.color.paletteName)
                ? palettesInCategory
                : [config.color.paletteName, ...palettesInCategory]
            }
            colorPreview={config.color.colors.map((c) => c.hex)}
            onChange={onSetPaletteName}
            onRandomize={onRandomizePalette}
            randomizeTitle="Randomize Palette (respects locked colors)"
          />

          <PaletteEditor
            colors={config.color.colors}
            colorDepth={config.color.colorDepth}
            quantizeMode={config.color.quantizeMode}
            onUpdateColor={onUpdatePaletteColor}
            onToggleLock={onTogglePaletteLock}
            onRemoveColor={onRemovePaletteColor}
            onAddColor={onAddPaletteColor}
            onExportPalette={onExportPalette}
            onImportPalette={onImportPalette}
            onChangeColorDepth={(depth) => onPatchColor({ colorDepth: depth }, true)}
            onChangeQuantizeMode={(mode) => onPatchColor({ quantizeMode: mode }, false)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
        </section>

        {/* 4. POST-PROCESSING / IMAGE ADJUSTMENTS SECTION */}
        <section className="space-y-2.5">
          <SectionHeading
            title="Adjustments"
            rightSlot={
              hasAnyFilterModified && (
                <button
                  type="button"
                  onClick={onResetAllFilters}
                  className="flex items-center gap-1 text-[10px] font-semibold text-[#8C3B3B] hover:text-[#A64646] transition-colors"
                  title="Reset all 9 image adjustments"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset All
                </button>
              )
            }
          />

          <RetroSlider
            label="Brightness"
            value={config.filters.brightness}
            min={-100}
            max={100}
            defaultValue={DEFAULT_FILTERS.brightness}
            showSigned
            onChange={(val) => onPatchFilters({ brightness: val }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />

          <RetroSlider
            label="Contrast"
            value={config.filters.contrast}
            min={-100}
            max={100}
            defaultValue={DEFAULT_FILTERS.contrast}
            showSigned
            onChange={(val) => onPatchFilters({ contrast: val }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />

          <RetroSlider
            label="Saturation"
            value={config.filters.saturation}
            min={-100}
            max={100}
            defaultValue={DEFAULT_FILTERS.saturation}
            showSigned
            onChange={(val) => onPatchFilters({ saturation: val }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />

          <RetroSlider
            label="Vibrance"
            value={config.filters.vibrance}
            min={-100}
            max={100}
            defaultValue={DEFAULT_FILTERS.vibrance}
            showSigned
            onChange={(val) => onPatchFilters({ vibrance: val }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />

          <RetroSlider
            label="Highlights"
            value={config.filters.highlights}
            min={-100}
            max={100}
            defaultValue={DEFAULT_FILTERS.highlights}
            showSigned
            onChange={(val) => onPatchFilters({ highlights: val }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />

          <RetroSlider
            label="Shadows"
            value={config.filters.shadows}
            min={-100}
            max={100}
            defaultValue={DEFAULT_FILTERS.shadows}
            showSigned
            onChange={(val) => onPatchFilters({ shadows: val }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />

          <RetroSlider
            label="Blur"
            value={config.filters.blur}
            min={0}
            max={20}
            defaultValue={DEFAULT_FILTERS.blur}
            suffix="px"
            onChange={(val) => onPatchFilters({ blur: val }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />

          <RetroSlider
            label="Sharpen"
            value={config.filters.sharpen}
            min={0}
            max={100}
            defaultValue={DEFAULT_FILTERS.sharpen}
            onChange={(val) => onPatchFilters({ sharpen: val }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />

          <RetroSlider
            label="Noise"
            value={config.filters.noise}
            min={0}
            max={100}
            defaultValue={DEFAULT_FILTERS.noise}
            extraAction={
              config.filters.noise > 0 ? (
                <button
                  type="button"
                  onClick={() =>
                    onPatchFilters(
                      { noiseSeed: Math.floor(Math.random() * 100000) },
                      false
                    )
                  }
                  title="Reseed noise grain pattern"
                  className="text-[#6E5A53] hover:text-[#8C3B3B] p-0.5 transition-colors"
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
              ) : undefined
            }
            onChange={(val) => onPatchFilters({ noise: val }, true)}
            onDragStart={onBeginTransaction}
            onDragEnd={onEndTransaction}
          />
        </section>
      </div>
    </aside>
  );
};
