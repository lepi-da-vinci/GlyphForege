import React from 'react';
import { Copy, Download, FileCode2, FileImage, FileText, Film } from 'lucide-react';
import { ExportFormat } from '../../types/studio';
import { CollapsibleSection, StudioSlider } from '../ui/StudioControls';

const FORMAT_CARDS: { id: ExportFormat; label: string; desc: string; icon: React.ReactNode }[] = [
  { id: 'png', label: 'PNG', desc: 'Lossless', icon: <FileImage className="w-3.5 h-3.5" /> },
  { id: 'jpg', label: 'JPEG', desc: 'Compact', icon: <FileImage className="w-3.5 h-3.5" /> },
  { id: 'svg', label: 'SVG', desc: 'Vector', icon: <FileCode2 className="w-3.5 h-3.5" /> },
  { id: 'txt', label: 'TXT', desc: 'ASCII', icon: <FileText className="w-3.5 h-3.5" /> },
  { id: 'webm', label: 'WebM', desc: 'Loop', icon: <Film className="w-3.5 h-3.5" /> },
];

interface ExportPanelProps {
  format: ExportFormat;
  jpegQuality: number;
  exportScale: number;
  webmDuration: number;
  recordingProgress: number | null;
  onChangeFormat: (fmt: ExportFormat) => void;
  onChangeJpegQuality: (q: number) => void;
  onChangeExportScale: (scale: number) => void;
  onChangeWebmDuration: (sec: number) => void;
  onExport: () => void;
  onCopyImage: () => void;
  onCopyText: () => void;
}

export const ExportPanel: React.FC<ExportPanelProps> = ({
  format,
  jpegQuality,
  exportScale,
  webmDuration,
  recordingProgress,
  onChangeFormat,
  onChangeJpegQuality,
  onChangeExportScale,
  onChangeWebmDuration,
  onExport,
  onCopyImage,
  onCopyText,
}) => {
  const isRecording = recordingProgress !== null;

  return (
    <CollapsibleSection title="Export" defaultOpen>
      {/* Format Grid Cards */}
      <div className="grid grid-cols-5 gap-1">
        {FORMAT_CARDS.map((card) => {
          const active = format === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onChangeFormat(card.id)}
              className={`py-1.5 px-1 rounded-[var(--radius-ui)] border flex flex-col items-center gap-0.5 transition-colors ${
                active
                  ? 'bg-[var(--accent)] text-[var(--text-on-accent)] border-[var(--accent)]'
                  : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {card.icon}
              <span className="text-[10px] font-bold leading-none mt-0.5">{card.label}</span>
              <span className="text-[8.5px] opacity-75 leading-none">{card.desc}</span>
            </button>
          );
        })}
      </div>

      {/* Format-Specific Options */}
      {(format === 'png' || format === 'jpg') && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[var(--text-muted)]">
            Export Scale
          </span>
          <div className="flex gap-1">
            {[1, 1.5, 2].map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => onChangeExportScale(sc)}
                className={`px-2 py-0.5 text-[10px] font-mono font-semibold rounded-[var(--radius-ui)] border ${
                  exportScale === sc
                    ? 'bg-[var(--accent)] text-[var(--text-on-accent)] border-[var(--accent)]'
                    : 'bg-[var(--bg-card)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                }`}
              >
                {sc}×
              </button>
            ))}
          </div>
        </div>
      )}

      {format === 'jpg' && (
        <StudioSlider
          label="JPEG Quality"
          value={jpegQuality}
          min={10}
          max={100}
          suffix="%"
          defaultValue={92}
          onChange={onChangeJpegQuality}
        />
      )}

      {format === 'webm' && (
        <StudioSlider
          label="Loop Duration"
          value={webmDuration}
          min={3}
          max={10}
          suffix="s"
          defaultValue={5}
          onChange={onChangeWebmDuration}
        />
      )}

      {/* Primary Export CTA */}
      <button
        type="button"
        disabled={isRecording}
        onClick={onExport}
        className="w-full h-[34px] rounded-[var(--radius-ui)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-60 text-[var(--text-on-accent)] font-theme-display text-[11.5px] font-bold uppercase tracking-[0.1em] flex items-center justify-center gap-2 transition-colors"
      >
        <Download className="w-3.5 h-3.5" />
        {isRecording
          ? `Recording WebM... ${recordingProgress}%`
          : `Export ${format.toUpperCase()}`}
      </button>

      {/* Quick Clipboard Copy Actions */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onCopyImage}
          className="h-[26px] rounded-[var(--radius-ui)] bg-[var(--bg-card)] hover:border-[var(--accent)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-[10px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
        >
          <Copy className="w-3 h-3" />
          Copy PNG
        </button>
        <button
          type="button"
          onClick={onCopyText}
          className="h-[26px] rounded-[var(--radius-ui)] bg-[var(--bg-card)] hover:border-[var(--accent)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-[10px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
        >
          <FileText className="w-3 h-3" />
          Copy ASCII
        </button>
      </div>
    </CollapsibleSection>
  );
};
