import React from 'react';
import { ArrowRight, Download, ExternalLink, Sparkles, X } from 'lucide-react';
import { UpdateCheckResult, UpdateDownloadProgress } from '../types/studio';

interface UpdateModalProps {
  updateInfo: UpdateCheckResult;
  isDownloading: boolean;
  progress: UpdateDownloadProgress | null;
  errorMsg: string | null;
  onDownloadAndInstall: () => void;
  onOpenReleasePage: () => void;
  onClose: () => void;
}

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const UpdateModal: React.FC<UpdateModalProps> = ({
  updateInfo,
  isDownloading,
  progress,
  errorMsg,
  onDownloadAndInstall,
  onOpenReleasePage,
  onClose,
}) => {
  const sizeLabel =
    updateInfo.installerSize && updateInfo.installerSize > 0
      ? formatMb(updateInfo.installerSize)
      : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-[460px] bg-[var(--bg-panel)] border border-[var(--border-strong)] rounded-[var(--radius-ui)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-[var(--radius-ui)] bg-[var(--accent)] text-[var(--text-on-accent)] flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div>
              <h2 className="font-theme-display text-[13px] font-bold tracking-wide text-[var(--text-primary)]">
                Update Available
              </h2>
              <p className="font-mono text-[10px] text-[var(--text-muted)] flex items-center gap-1">
                <span>v{updateInfo.currentVersion}</span>
                <ArrowRight className="w-2.5 h-2.5 text-[var(--accent)]" />
                <strong className="text-[var(--accent)]">v{updateInfo.latestVersion}</strong>
                {sizeLabel && <span className="opacity-70">· {sizeLabel}</span>}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isDownloading}
            onClick={onClose}
            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30"
            aria-label="Close update dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3">
          <p className="text-[11.5px] font-semibold text-[var(--text-primary)]">
            {updateInfo.releaseName || `GlyphForge v${updateInfo.latestVersion}`}
          </p>

          {updateInfo.releaseNotes && (
            <div className="max-h-[160px] overflow-y-auto studio-scroll p-2.5 rounded-[var(--radius-ui)] bg-[var(--bg-recessed)] border border-[var(--border-subtle)] font-mono text-[10.5px] text-[var(--text-muted)] whitespace-pre-wrap leading-relaxed">
              {updateInfo.releaseNotes}
            </div>
          )}

          {isDownloading && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between font-mono text-[10.5px]">
                <span className="text-[var(--text-primary)]">
                  Downloading {updateInfo.installerName || 'installer'}...
                </span>
                <span className="text-[var(--accent)] font-bold">
                  {progress?.percent ?? 0}%
                </span>
              </div>
              <div className="w-full h-2 bg-[var(--bg-recessed)] border border-[var(--border-subtle)] rounded-[2px] overflow-hidden">
                <div
                  className="h-full bg-[var(--accent)] transition-all duration-150"
                  style={{ width: `${progress?.percent ?? 0}%` }}
                />
              </div>
              {progress && progress.totalBytes > 0 && (
                <p className="font-mono text-[9.5px] text-[var(--text-muted)] text-right">
                  {formatMb(progress.downloadedBytes)} / {formatMb(progress.totalBytes)}
                </p>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="px-2.5 py-2 rounded-[var(--radius-ui)] bg-red-500/15 border border-red-500/40 text-red-400 font-mono text-[10.5px]">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="px-4 py-3 bg-[var(--bg-recessed)] border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={isDownloading}
            onClick={onOpenReleasePage}
            className="h-[30px] px-2.5 rounded-[var(--radius-ui)] bg-[var(--bg-card)] hover:border-[var(--accent)] border border-[var(--border-subtle)] text-[10.5px] font-semibold text-[var(--text-primary)] flex items-center gap-1.5 disabled:opacity-40"
          >
            <ExternalLink className="w-3 h-3" />
            GitHub Release
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isDownloading}
              onClick={onClose}
              className="h-[30px] px-3 rounded-[var(--radius-ui)] bg-transparent hover:bg-[var(--bg-card)] text-[10.5px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-40"
            >
              Later
            </button>

            {updateInfo.installerUrl && (
              <button
                type="button"
                disabled={isDownloading}
                onClick={onDownloadAndInstall}
                className="h-[30px] px-3.5 rounded-[var(--radius-ui)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] text-[11px] font-bold flex items-center gap-1.5 disabled:opacity-60 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                {isDownloading ? 'Installing...' : 'Download & Install'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
