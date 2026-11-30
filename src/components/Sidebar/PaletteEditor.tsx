import React, { useEffect, useState } from 'react';
import { Download, Lock, Plus, Unlock, Upload, X } from 'lucide-react';
import { isValidHex, normalizeHex } from '../../engine/mathFilters';
import { PaletteColorItem, QuantizeMode } from '../../types/studio';
import { RetroSlider } from './RetroSlider';

interface PaletteRowProps {
  item: PaletteColorItem;
  isActive: boolean;
  canDelete: boolean;
  onUpdateHex: (id: string, hex: string, transactional?: boolean) => void;
  onToggleLock: (id: string) => void;
  onRemove: (id: string) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}

const PaletteRow: React.FC<PaletteRowProps> = ({
  item,
  isActive,
  canDelete,
  onUpdateHex,
  onToggleLock,
  onRemove,
  onDragStart,
  onDragEnd,
}) => {
  const [draft, setDraft] = useState(item.hex);

  useEffect(() => {
    setDraft(item.hex);
  }, [item.hex]);

  const handleHexInput = (val: string) => {
    const upper = val.toUpperCase();
    setDraft(upper);
    if (isValidHex(upper) && upper.replace('#', '').length === 6) {
      onUpdateHex(item.id, normalizeHex(upper), false);
    }
  };

  const handleHexBlur = () => {
    if (isValidHex(draft)) {
      const normalized = normalizeHex(draft);
      setDraft(normalized);
      if (normalized !== item.hex) {
        onUpdateHex(item.id, normalized, false);
      }
    } else {
      setDraft(item.hex);
    }
  };

  return (
    <div
      className={`flex items-center gap-1.5 px-1.5 py-1 bg-[#F7F1EB] border border-[#D5C7BC] transition-opacity ${
        isActive ? 'opacity-100' : 'opacity-45'
      }`}
    >
      {/* Color Picker Swatch */}
      <label
        className="relative w-6 h-5 shrink-0 border border-[#231919]/40 cursor-pointer overflow-hidden"
        style={{ backgroundColor: item.hex }}
        title="Pick color"
      >
        <input
          type="color"
          value={item.hex}
          onFocus={onDragStart}
          onBlur={onDragEnd}
          onChange={(e) => onUpdateHex(item.id, e.target.value.toUpperCase(), true)}
          className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          aria-label={`Color swatch ${item.hex}`}
        />
      </label>

      {/* Hex Text Input */}
      <input
        type="text"
        value={draft}
        onChange={(e) => handleHexInput(e.target.value)}
        onBlur={handleHexBlur}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleHexBlur();
        }}
        maxLength={7}
        spellCheck={false}
        className="flex-1 min-w-0 bg-transparent font-mono text-[11px] font-medium text-[#231919] focus:outline-none focus:bg-[#EFE6DD] px-1 py-0.5"
        aria-label="Hex color code"
      />

      {!isActive && (
        <span className="font-mono text-[9px] uppercase px-1 bg-[#E3D7CC] text-[#6E5A53]">
          OFF
        </span>
      )}

      {/* Lock Toggle */}
      <button
        type="button"
        onClick={() => onToggleLock(item.id)}
        title={item.locked ? 'Unlock color' : 'Lock color (preserved on randomize)'}
        className={`w-5 h-5 flex items-center justify-center rounded-full transition-colors ${
          item.locked
            ? 'bg-[#231919] text-[#FAF5F0]'
            : 'text-[#6E5A53] hover:bg-[#E3D7CC] hover:text-[#231919]'
        }`}
        aria-label={item.locked ? 'Unlock color' : 'Lock color'}
      >
        {item.locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
      </button>

      {/* Delete Button */}
      <button
        type="button"
        onClick={() => onRemove(item.id)}
        disabled={!canDelete}
        title="Remove color"
        className="w-5 h-5 flex items-center justify-center text-[#6E5A53] hover:text-[#8C3B3B] hover:bg-[#E3D7CC] disabled:opacity-25 transition-colors"
        aria-label="Remove color"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
};

interface PaletteEditorProps {
  colors: PaletteColorItem[];
  colorDepth: number;
  quantizeMode: QuantizeMode;
  onUpdateColor: (id: string, hex: string, transactional?: boolean) => void;
  onToggleLock: (id: string) => void;
  onRemoveColor: (id: string) => void;
  onAddColor: () => void;
  onExportPalette: () => void;
  onImportPalette: () => void;
  onChangeColorDepth: (depth: number) => void;
  onChangeQuantizeMode: (mode: QuantizeMode) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}

export const PaletteEditor: React.FC<PaletteEditorProps> = ({
  colors,
  colorDepth,
  quantizeMode,
  onUpdateColor,
  onToggleLock,
  onRemoveColor,
  onAddColor,
  onExportPalette,
  onImportPalette,
  onChangeColorDepth,
  onChangeQuantizeMode,
  onDragStart,
  onDragEnd,
}) => {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-[#6E5A53]">Colors</span>
        <span className="font-mono text-[10px] text-[#8E7A71]">
          {Math.min(colorDepth, colors.length)} active / {colors.length}
        </span>
      </div>

      {/* Swatch List */}
      <div className="space-y-1 max-h-[210px] overflow-y-auto gothic-scroll pr-0.5">
        {colors.map((item, idx) => (
          <PaletteRow
            key={item.id}
            item={item}
            isActive={idx < colorDepth}
            canDelete={colors.length > 1}
            onUpdateHex={onUpdateColor}
            onToggleLock={onToggleLock}
            onRemove={onRemoveColor}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
          />
        ))}
      </div>

      {/* Palette Action Buttons: + New, Export, Import */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={onAddColor}
          disabled={colors.length >= 16}
          className="clip-bevel h-[26px] bg-[#231919] hover:bg-[#3A2929] disabled:opacity-40 text-[#FAF5F0] text-[10.5px] font-semibold flex items-center justify-center gap-1 transition-colors"
        >
          <Plus className="w-3 h-3" />
          New
        </button>
        <button
          type="button"
          onClick={onExportPalette}
          className="clip-bevel h-[26px] bg-[#231919] hover:bg-[#3A2929] text-[#FAF5F0] text-[10.5px] font-semibold flex items-center justify-center gap-1 transition-colors"
        >
          <Download className="w-3 h-3" />
          Export
        </button>
        <button
          type="button"
          onClick={onImportPalette}
          className="clip-bevel h-[26px] bg-[#231919] hover:bg-[#3A2929] text-[#FAF5F0] text-[10.5px] font-semibold flex items-center justify-center gap-1 transition-colors"
        >
          <Upload className="w-3 h-3" />
          Import
        </button>
      </div>

      {/* Color Depth Slider */}
      <RetroSlider
        label="Color Depth"
        value={Math.min(colorDepth, colors.length)}
        min={1}
        max={Math.max(1, colors.length)}
        defaultValue={colors.length}
        showRatio
        onChange={onChangeColorDepth}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
      />

      {/* Quantization Mode Selector */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <span className="text-[11px] font-semibold text-[#6E5A53]">Quantize Mode</span>
        <div className="flex border border-[#D5C7BC] bg-[#E3D7CC] p-0.5">
          <button
            type="button"
            onClick={() => onChangeQuantizeMode('luminance')}
            className={`px-2 py-0.5 text-[10px] font-semibold transition-colors ${
              quantizeMode === 'luminance'
                ? 'bg-[#8C3B3B] text-[#FAF5F0]'
                : 'text-[#6E5A53] hover:text-[#231919]'
            }`}
          >
            Luminance
          </button>
          <button
            type="button"
            onClick={() => onChangeQuantizeMode('euclidean')}
            className={`px-2 py-0.5 text-[10px] font-semibold transition-colors ${
              quantizeMode === 'euclidean'
                ? 'bg-[#8C3B3B] text-[#FAF5F0]'
                : 'text-[#6E5A53] hover:text-[#231919]'
            }`}
          >
            Nearest RGB
          </button>
        </div>
      </div>
    </div>
  );
};
