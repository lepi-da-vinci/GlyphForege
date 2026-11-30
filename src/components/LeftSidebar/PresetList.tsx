import React, { useState } from 'react';
import { Download, Save, Sparkles, Trash2, Upload } from 'lucide-react';
import { STUDIO_PRESETS } from '../../constants/presets';
import { SavedCustomPreset, StudioPresetDefinition } from '../../types/studio';
import { CollapsibleSection } from '../ui/StudioControls';

interface PresetListProps {
  activePresetName: string;
  customPresets: SavedCustomPreset[];
  onApplyPreset: (preset: StudioPresetDefinition) => void;
  onSaveCustomPreset: (name: string) => void;
  onLoadCustomPreset: (preset: SavedCustomPreset) => void;
  onDeleteCustomPreset: (id: string) => void;
  onExportPresetJson: () => void;
  onImportPresetJson: () => void;
}

export const PresetList: React.FC<PresetListProps> = ({
  activePresetName,
  customPresets,
  onApplyPreset,
  onSaveCustomPreset,
  onLoadCustomPreset,
  onDeleteCustomPreset,
  onExportPresetJson,
  onImportPresetJson,
}) => {
  const [newName, setNewName] = useState('');

  const handleSave = () => {
    onSaveCustomPreset(newName);
    setNewName('');
  };

  return (
    <CollapsibleSection title="Presets" badge={`${STUDIO_PRESETS.length}`} defaultOpen>
      {/* Built-in Presets */}
      <div className="space-y-1">
        {STUDIO_PRESETS.map((preset) => {
          const active = activePresetName === preset.name;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              title={preset.description}
              className={`w-full px-2.5 py-1.5 rounded-[var(--radius-ui)] border text-left transition-colors ${
                active
                  ? 'bg-[var(--accent)] text-[var(--text-on-accent)] border-[var(--accent)]'
                  : preset.isFeatured
                    ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] border-[var(--accent)]/50 hover:border-[var(--accent)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold truncate flex items-center gap-1">
                  {preset.isFeatured && <Sparkles className="w-3 h-3 shrink-0" />}
                  {preset.name}
                </span>
              </div>
              <p
                className={`text-[9.5px] truncate ${
                  active ? 'text-[var(--text-on-accent)]/80' : 'text-[var(--text-muted)]'
                }`}
              >
                {preset.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Custom User Presets */}
      <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Custom Presets
        </span>

        <div className="flex items-center gap-1">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave();
            }}
            placeholder="Save current setup..."
            className="flex-1 min-w-0 h-[26px] px-2 text-[10.5px] bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)] focus:outline-none focus:border-[var(--accent)]"
          />
          <button
            type="button"
            onClick={handleSave}
            title="Save to local presets"
            className="h-[26px] px-2 bg-[var(--accent)] text-[var(--text-on-accent)] hover:bg-[var(--accent-hover)] rounded-[var(--radius-ui)] flex items-center gap-1 text-[10px] font-semibold"
          >
            <Save className="w-3 h-3" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={onExportPresetJson}
            className="h-[24px] px-2 text-[10px] font-semibold bg-[var(--bg-card)] hover:border-[var(--accent)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)] flex items-center justify-center gap-1"
          >
            <Download className="w-3 h-3" />
            Export .JSON
          </button>
          <button
            type="button"
            onClick={onImportPresetJson}
            className="h-[24px] px-2 text-[10px] font-semibold bg-[var(--bg-card)] hover:border-[var(--accent)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)] flex items-center justify-center gap-1"
          >
            <Upload className="w-3 h-3" />
            Import .JSON
          </button>
        </div>

        {customPresets.length > 0 && (
          <div className="space-y-1 pt-1">
            {customPresets.map((cp) => (
              <div
                key={cp.id}
                className="flex items-center justify-between gap-1 px-2 py-1 bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-[var(--radius-ui)]"
              >
                <button
                  type="button"
                  onClick={() => onLoadCustomPreset(cp)}
                  className="text-[10.5px] font-medium text-[var(--text-primary)] hover:text-[var(--accent)] truncate text-left flex-1"
                >
                  {cp.name}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCustomPreset(cp.id)}
                  className="text-[var(--text-muted)] hover:text-red-400 p-0.5"
                  title="Delete custom preset"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </CollapsibleSection>
  );
};
