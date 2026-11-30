import React, { useState } from 'react';
import { Copy, FolderPlus, Plus, X } from 'lucide-react';
import { resolvePrimaryAsset } from '../engine/compositor';
import { ProjectTab } from '../types/studio';

interface DocumentTabsProps {
  projects: ProjectTab[];
  activeProjectId: string;
  onSelectProject: (id: string) => void;
  onCreateNewTab: () => void;
  onOpenImageInNewTab: () => void;
  onDuplicateProject: (id: string) => void;
  onCloseProject: (id: string) => void;
  onRenameProject: (id: string, title: string) => void;
}

export const DocumentTabs: React.FC<DocumentTabsProps> = ({
  projects,
  activeProjectId,
  onSelectProject,
  onCreateNewTab,
  onOpenImageInNewTab,
  onDuplicateProject,
  onCloseProject,
  onRenameProject,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  const startRename = (proj: ProjectTab) => {
    setEditingId(proj.id);
    setDraftTitle(proj.title);
  };

  const commitRename = (id: string) => {
    if (draftTitle.trim()) {
      onRenameProject(id, draftTitle.trim());
    }
    setEditingId(null);
  };

  return (
    <div className="h-[32px] shrink-0 bg-[var(--bg-recessed)] border-b border-[var(--border-subtle)] flex items-center justify-between px-1.5 gap-1 select-none overflow-hidden">
      {/* Scrollable Project Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto studio-scroll flex-1 min-w-0 h-full py-0.5">
        {projects.map((proj) => {
          const active = proj.id === activeProjectId;
          const primary = resolvePrimaryAsset(proj.assets, proj.primaryAssetId);

          return (
            <div
              key={proj.id}
              onClick={() => onSelectProject(proj.id)}
              onDoubleClick={() => startRename(proj)}
              title={`${proj.title} — ${proj.assets.length} image(s), ${proj.document.layers.length} layer(s) (Double-click to rename)`}
              className={`group h-[26px] max-w-[200px] min-w-[110px] px-2 rounded-t-[var(--radius-ui)] border flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
                active
                  ? 'bg-[var(--bg-panel)] border-[var(--accent)] border-b-[var(--bg-panel)] text-[var(--text-primary)]'
                  : 'bg-[var(--bg-card)]/60 border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]'
              }`}
            >
              {/* Miniature Project Thumbnail */}
              <img
                src={primary.thumbnailUrl}
                alt=""
                className="w-4 h-4 rounded-[2px] object-cover border border-white/15 shrink-0 bg-black"
              />

              {/* Editable Title */}
              {editingId === proj.id ? (
                <input
                  type="text"
                  autoFocus
                  value={draftTitle}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  onBlur={() => commitRename(proj.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitRename(proj.id);
                    if (e.key === 'Escape') setEditingId(null);
                  }}
                  className="w-24 bg-[var(--bg-recessed)] text-[10.5px] font-semibold text-[var(--text-primary)] px-1 rounded-[2px] focus:outline-none border border-[var(--accent)]"
                />
              ) : (
                <span className="text-[10.5px] font-semibold truncate flex-1">
                  {proj.title}
                </span>
              )}

              {/* Image / Layer Badge */}
              <span className="font-mono text-[9px] px-1 rounded bg-[var(--bg-recessed)] text-[var(--text-muted)] shrink-0">
                {proj.assets.length > 1
                  ? `${proj.assets.length}I·${proj.document.layers.length}L`
                  : `${proj.document.layers.length}L`}
              </span>

              {/* Duplicate & Close Tab */}
              <div
                className="flex items-center gap-0.5 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => onDuplicateProject(proj.id)}
                  title="Duplicate Project Tab"
                  className="opacity-0 group-hover:opacity-100 p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-opacity"
                >
                  <Copy className="w-2.5 h-2.5" />
                </button>
                {projects.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onCloseProject(proj.id)}
                    title="Close Project Tab"
                    className="p-0.5 text-[var(--text-muted)] hover:text-red-400 transition-colors"
                    aria-label={`Close ${proj.title}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {/* + New Blank/Sample Project Tab */}
        <button
          type="button"
          onClick={onCreateNewTab}
          title="New Project Tab"
          className="h-[24px] w-[24px] shrink-0 flex items-center justify-center rounded-[var(--radius-ui)] bg-[var(--bg-card)] hover:bg-[var(--accent)] hover:text-[var(--text-on-accent)] text-[var(--text-muted)] border border-[var(--border-subtle)] transition-colors"
          aria-label="New Project Tab"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Right Action: Open Image Directly Into New Tab */}
      <button
        type="button"
        onClick={onOpenImageInNewTab}
        title="Open an image in a brand-new Project Tab (keeps current work untouched)"
        className="h-[24px] px-2 shrink-0 rounded-[var(--radius-ui)] bg-[var(--bg-card)] hover:border-[var(--accent)] border border-[var(--border-subtle)] text-[10px] font-semibold text-[var(--text-primary)] flex items-center gap-1 transition-colors"
      >
        <FolderPlus className="w-3 h-3 text-[var(--accent)]" />
        <span className="hidden md:inline">Open in New Tab</span>
      </button>
    </div>
  );
};
