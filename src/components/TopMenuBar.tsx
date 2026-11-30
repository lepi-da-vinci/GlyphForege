import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileImage,
  FileText,
  Film,
  FolderOpen,
  FolderPlus,
  ImagePlus,
  Maximize2,
  Minimize2,
  Minus,
  Palette,
  PanelLeft,
  PanelRight,
  Redo2,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  SplitSquareHorizontal,
  Square,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import {
  closeWindow,
  isElectronEnv,
  isWindowMaximized,
  minimizeWindow,
  subscribeWindowMaximized,
  toggleMaximizeWindow,
} from '../services/desktopBridge';

interface TopMenuBarProps {
  canUndo: boolean;
  canRedo: boolean;
  isCompareActive: boolean;
  leftOpen: boolean;
  rightOpen: boolean;
  availableUpdateVersion?: string;
  isCheckingUpdate?: boolean;
  onCheckForUpdates: () => void;
  onOpenUpdateModal: () => void;
  onToggleLeft: () => void;
  onToggleRight: () => void;
  onApplyViralBlend: () => void;
  onAddImagesToProject: () => void;
  onOpenImageInNewTab: () => void;
  onSaveProject: () => void;
  onOpenProject: () => void;
  onExportPng: () => void;
  onExportJpeg: () => void;
  onExportSvg: () => void;
  onExportTxt: () => void;
  onExportWebm: () => void;
  onResetAll: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onCopyImage: () => void;
  onCopyText: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitScreen: () => void;
  onZoomActual: () => void;
  onToggleCompare: () => void;
}

type OpenMenu = 'file' | 'edit' | 'view' | 'theme' | null;

export const TopMenuBar: React.FC<TopMenuBarProps> = ({
  canUndo,
  canRedo,
  isCompareActive,
  leftOpen,
  rightOpen,
  availableUpdateVersion,
  isCheckingUpdate,
  onCheckForUpdates,
  onOpenUpdateModal,
  onToggleLeft,
  onToggleRight,
  onApplyViralBlend,
  onAddImagesToProject,
  onOpenImageInNewTab,
  onSaveProject,
  onOpenProject,
  onExportPng,
  onExportJpeg,
  onExportSvg,
  onExportTxt,
  onExportWebm,
  onResetAll,
  onUndo,
  onRedo,
  onCopyImage,
  onCopyText,
  onZoomIn,
  onZoomOut,
  onFitScreen,
  onZoomActual,
  onToggleCompare,
}) => {
  const { theme, themeDef, setTheme, themes } = useTheme();
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [maximized, setMaximized] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const inElectron = isElectronEnv();

  useEffect(() => {
    if (!inElectron) return;
    isWindowMaximized().then(setMaximized).catch(() => {});
    return subscribeWindowMaximized(setMaximized);
  }, [inElectron]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, []);

  const run = (fn: () => void) => {
    setOpenMenu(null);
    fn();
  };

  return (
    <header
      ref={menuContainerRef}
      className="h-[38px] shrink-0 bg-[var(--bg-panel)] border-b border-[var(--border-subtle)] flex items-center justify-between px-2.5 app-drag relative z-40 select-none"
    >
      {/* Left: Brand Logo + File / Edit / View Menus */}
      <div className="flex items-center gap-1 app-no-drag">
        <div className="flex items-center gap-1.5 pr-2.5 mr-1 border-r border-[var(--border-subtle)]">
          <svg
            viewBox="0 0 16 16"
            className="w-3.5 h-3.5 text-[var(--accent)] shrink-0"
            aria-hidden="true"
          >
            <path
              d="M8 0.5 L10 6 L15.5 8 L10 10 L8 15.5 L6 10 L0.5 8 L6 6 Z"
              fill="currentColor"
            />
          </svg>
          <span className="font-theme-display text-[12px] font-bold tracking-[0.12em] text-[var(--text-primary)]">
            GLYPHFORGE
          </span>
          <span className="font-mono text-[9px] px-1 py-0.2 bg-[var(--accent-soft)] text-[var(--accent)] rounded-[var(--radius-ui)] font-bold">
            v2.0
          </span>
        </div>

        {/* FILE */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
            className={`px-2 py-1 text-[11px] font-medium rounded-[var(--radius-ui)] transition-colors ${
              openMenu === 'file'
                ? 'bg-[var(--accent)] text-[var(--text-on-accent)]'
                : 'text-[var(--text-primary)] hover:bg-[var(--bg-card)]'
            }`}
          >
            File
          </button>
          {openMenu === 'file' && (
            <div className="absolute left-0 top-full mt-1 w-60 bg-[var(--bg-panel)] border border-[var(--border-strong)] rounded-[var(--radius-ui)] shadow-2xl py-1 z-50">
              <MenuItem
                icon={<ImagePlus className="w-3.5 h-3.5" />}
                label="Add Images as Layers..."
                shortcut="Ctrl+O"
                onClick={() => run(onAddImagesToProject)}
              />
              <MenuItem
                icon={<FolderPlus className="w-3.5 h-3.5" />}
                label="Open Image in New Tab..."
                shortcut="Ctrl+Shift+O"
                onClick={() => run(onOpenImageInNewTab)}
              />
              <div className="my-1 border-t border-[var(--border-subtle)]" />
              <MenuItem
                icon={<Save className="w-3.5 h-3.5" />}
                label="Save Project (.gforge)"
                onClick={() => run(onSaveProject)}
              />
              <MenuItem
                icon={<FolderOpen className="w-3.5 h-3.5" />}
                label="Open Project (.gforge)..."
                onClick={() => run(onOpenProject)}
              />
              <div className="my-1 border-t border-[var(--border-subtle)]" />
              <MenuItem
                icon={<Download className="w-3.5 h-3.5" />}
                label="Export PNG (Lossless)"
                shortcut="Ctrl+S"
                onClick={() => run(onExportPng)}
              />
              <MenuItem
                icon={<FileImage className="w-3.5 h-3.5" />}
                label="Export JPEG"
                onClick={() => run(onExportJpeg)}
              />
              <MenuItem
                icon={<FileCode2 className="w-3.5 h-3.5" />}
                label="Export Vector SVG"
                onClick={() => run(onExportSvg)}
              />
              <MenuItem
                icon={<FileText className="w-3.5 h-3.5" />}
                label="Export Raw ASCII (.txt)"
                shortcut="Ctrl+Shift+E"
                onClick={() => run(onExportTxt)}
              />
              <MenuItem
                icon={<Film className="w-3.5 h-3.5" />}
                label="Record WebM Loop"
                onClick={() => run(onExportWebm)}
              />
              <div className="my-1 border-t border-[var(--border-subtle)]" />
              <MenuItem
                icon={<RefreshCw className="w-3.5 h-3.5" />}
                label={isCheckingUpdate ? 'Checking Updates...' : 'Check for Updates...'}
                disabled={isCheckingUpdate}
                onClick={() => run(onCheckForUpdates)}
              />
              <MenuItem
                icon={<RotateCcw className="w-3.5 h-3.5" />}
                label="Reset Studio"
                onClick={() => run(onResetAll)}
              />
            </div>
          )}
        </div>

        {/* EDIT */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'edit' ? null : 'edit')}
            className={`px-2 py-1 text-[11px] font-medium rounded-[var(--radius-ui)] transition-colors ${
              openMenu === 'edit'
                ? 'bg-[var(--accent)] text-[var(--text-on-accent)]'
                : 'text-[var(--text-primary)] hover:bg-[var(--bg-card)]'
            }`}
          >
            Edit
          </button>
          {openMenu === 'edit' && (
            <div className="absolute left-0 top-full mt-1 w-56 bg-[var(--bg-panel)] border border-[var(--border-strong)] rounded-[var(--radius-ui)] shadow-2xl py-1 z-50">
              <MenuItem
                icon={<Undo2 className="w-3.5 h-3.5" />}
                label="Undo"
                shortcut="Ctrl+Z"
                disabled={!canUndo}
                onClick={() => run(onUndo)}
              />
              <MenuItem
                icon={<Redo2 className="w-3.5 h-3.5" />}
                label="Redo"
                shortcut="Ctrl+Y"
                disabled={!canRedo}
                onClick={() => run(onRedo)}
              />
              <div className="my-1 border-t border-[var(--border-subtle)]" />
              <MenuItem
                icon={<Copy className="w-3.5 h-3.5" />}
                label="Copy PNG to Clipboard"
                shortcut="Ctrl+C"
                onClick={() => run(onCopyImage)}
              />
              <MenuItem
                icon={<FileText className="w-3.5 h-3.5" />}
                label="Copy Raw ASCII Text"
                onClick={() => run(onCopyText)}
              />
            </div>
          )}
        </div>

        {/* VIEW */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'view' ? null : 'view')}
            className={`px-2 py-1 text-[11px] font-medium rounded-[var(--radius-ui)] transition-colors ${
              openMenu === 'view'
                ? 'bg-[var(--accent)] text-[var(--text-on-accent)]'
                : 'text-[var(--text-primary)] hover:bg-[var(--bg-card)]'
            }`}
          >
            View
          </button>
          {openMenu === 'view' && (
            <div className="absolute left-0 top-full mt-1 w-56 bg-[var(--bg-panel)] border border-[var(--border-strong)] rounded-[var(--radius-ui)] shadow-2xl py-1 z-50">
              <MenuItem
                icon={<ZoomIn className="w-3.5 h-3.5" />}
                label="Zoom In"
                shortcut="+"
                onClick={() => run(onZoomIn)}
              />
              <MenuItem
                icon={<ZoomOut className="w-3.5 h-3.5" />}
                label="Zoom Out"
                shortcut="-"
                onClick={() => run(onZoomOut)}
              />
              <MenuItem
                icon={<Maximize2 className="w-3.5 h-3.5" />}
                label="Fit to Screen"
                shortcut="F"
                onClick={() => run(onFitScreen)}
              />
              <MenuItem
                icon={<Square className="w-3.5 h-3.5" />}
                label="Actual Size (100%)"
                shortcut="1"
                onClick={() => run(onZoomActual)}
              />
              <div className="my-1 border-t border-[var(--border-subtle)]" />
              <MenuItem
                icon={<SplitSquareHorizontal className="w-3.5 h-3.5" />}
                label={isCompareActive ? 'Hide Split Compare' : 'Compare Original'}
                shortcut="\\"
                onClick={() => run(onToggleCompare)}
              />
              <MenuItem
                icon={<PanelLeft className="w-3.5 h-3.5" />}
                label={leftOpen ? 'Collapse Left Sidebar' : 'Show Left Sidebar'}
                onClick={() => run(onToggleLeft)}
              />
              <MenuItem
                icon={<PanelRight className="w-3.5 h-3.5" />}
                label={rightOpen ? 'Collapse Right Sidebar' : 'Show Right Sidebar'}
                onClick={() => run(onToggleRight)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Center: Quick 1-Click Viral ASCII Block Blend + Compare Original + Theme Switcher */}
      <div className="flex items-center gap-1.5 app-no-drag">
        <button
          type="button"
          onClick={onApplyViralBlend}
          title="1-Click 2-Layer ASCII Detailed + ASCII Blocks Screen Glow (True Original Color)"
          className="h-[26px] px-2.5 rounded-[var(--radius-ui)] bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] text-[10.5px] font-semibold flex items-center gap-1.5 transition-colors"
        >
          <Sparkles className="w-3 h-3" />
          <span className="hidden lg:inline">Viral ASCII Block Blend</span>
          <span className="lg:hidden">Viral Blend</span>
        </button>

        <button
          type="button"
          onClick={onToggleCompare}
          title="Split-Screen Compare Original vs Output (\)"
          className={`h-[26px] px-2.5 rounded-[var(--radius-ui)] border text-[10.5px] font-semibold flex items-center gap-1.5 transition-colors ${
            isCompareActive
              ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
              : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <SplitSquareHorizontal className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Compare</span>
        </button>

        {/* 5-Theme Switcher Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'theme' ? null : 'theme')}
            title="Switch Studio Theme (5 themes)"
            className="h-[26px] px-2.5 rounded-[var(--radius-ui)] bg-[var(--bg-card)] hover:border-[var(--accent)] border border-[var(--border-subtle)] text-[10.5px] font-semibold text-[var(--text-primary)] flex items-center gap-1.5 transition-colors"
          >
            <Palette className="w-3 h-3 text-[var(--accent)]" />
            <span>{themeDef.name}</span>
          </button>

          {openMenu === 'theme' && (
            <div className="absolute right-0 top-full mt-1 w-60 bg-[var(--bg-panel)] border border-[var(--border-strong)] rounded-[var(--radius-ui)] shadow-2xl p-1.5 space-y-1 z-50">
              {themes.map((t) => {
                const active = t.id === theme;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTheme(t.id);
                      setOpenMenu(null);
                    }}
                    className={`w-full px-2 py-1.5 rounded-[var(--radius-ui)] flex items-center justify-between gap-2 text-left transition-colors ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'hover:bg-[var(--bg-card)] text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="flex items-center h-4 w-7 rounded-[2px] overflow-hidden border border-white/15 shrink-0">
                        {t.swatches.map((sw, i) => (
                          <span
                            key={i}
                            className="h-full flex-1"
                            style={{ backgroundColor: sw }}
                          />
                        ))}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold leading-tight truncate">
                          {t.name}
                        </p>
                        <p className="text-[9.5px] text-[var(--text-muted)] truncate">
                          {t.tagline}
                        </p>
                      </div>
                    </div>
                    {active && <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right: Update Pill, Sidebar Toggles, Undo/Redo, Native Electron Window Controls */}
      <div className="flex items-center gap-1 app-no-drag">
        {availableUpdateVersion && (
          <button
            type="button"
            onClick={onOpenUpdateModal}
            title={`New GlyphForge v${availableUpdateVersion} available — click to update`}
            className="h-[24px] px-2 mr-1 rounded-[var(--radius-ui)] bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 text-emerald-300 font-mono text-[10px] font-bold flex items-center gap-1 transition-colors"
          >
            <Download className="w-3 h-3" />
            v{availableUpdateVersion}
          </button>
        )}

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="p-1.5 text-[var(--text-primary)] hover:bg-[var(--bg-card)] disabled:opacity-30 rounded-[var(--radius-ui)]"
          aria-label="Undo"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="p-1.5 text-[var(--text-primary)] hover:bg-[var(--bg-card)] disabled:opacity-30 rounded-[var(--radius-ui)]"
          aria-label="Redo"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-[1px] bg-[var(--border-subtle)] mx-0.5" />

        <button
          type="button"
          onClick={onToggleLeft}
          title={leftOpen ? 'Hide Left Panel' : 'Show Left Panel'}
          className={`p-1.5 rounded-[var(--radius-ui)] transition-colors ${
            leftOpen
              ? 'text-[var(--text-primary)] hover:bg-[var(--bg-card)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <PanelLeft className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleRight}
          title={rightOpen ? 'Hide Right Panel' : 'Show Right Panel'}
          className={`p-1.5 rounded-[var(--radius-ui)] transition-colors ${
            rightOpen
              ? 'text-[var(--text-primary)] hover:bg-[var(--bg-card)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          <PanelRight className="w-3.5 h-3.5" />
        </button>

        {inElectron && (
          <>
            <div className="h-4 w-[1px] bg-[var(--border-subtle)] ml-1 mr-0.5" />
            <button
              type="button"
              onClick={() => minimizeWindow()}
              className="w-7 h-7 flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-card)] rounded-[var(--radius-ui)]"
              aria-label="Minimize"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleMaximizeWindow().then(setMaximized)}
              className="w-7 h-7 flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-card)] rounded-[var(--radius-ui)]"
              aria-label={maximized ? 'Restore' : 'Maximize'}
            >
              {maximized ? (
                <Minimize2 className="w-3 h-3" />
              ) : (
                <Square className="w-3 h-3" />
              )}
            </button>
            <button
              type="button"
              onClick={() => closeWindow()}
              className="w-7 h-7 flex items-center justify-center text-[var(--text-primary)] hover:bg-red-600 hover:text-white rounded-[var(--radius-ui)]"
              aria-label="Close"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>
    </header>
  );
};

interface MenuItemProps {
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  disabled?: boolean;
  onClick: () => void;
}

const MenuItem: React.FC<MenuItemProps> = ({
  icon,
  label,
  shortcut,
  disabled,
  onClick,
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className="w-full px-3 py-1.5 flex items-center justify-between text-left text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--accent)] hover:text-[var(--text-on-accent)] disabled:opacity-35 disabled:pointer-events-none transition-colors group"
  >
    <span className="flex items-center gap-2">
      <span className="text-[var(--accent)] group-hover:text-[var(--text-on-accent)]">
        {icon}
      </span>
      {label}
    </span>
    {shortcut && (
      <span className="font-mono text-[9.5px] text-[var(--text-muted)] group-hover:text-[var(--text-on-accent)]/80">
        {shortcut}
      </span>
    )}
  </button>
);
