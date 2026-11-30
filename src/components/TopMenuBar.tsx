import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Download,
  FileCode2,
  FileText,
  FolderOpen,
  Maximize2,
  Minimize2,
  Minus,
  Redo2,
  RotateCcw,
  SplitSquareHorizontal,
  Square,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { SAMPLE_ART_OPTIONS } from '../engine/sampleGenerator';
import {
  closeWindow,
  isElectronEnv,
  isWindowMaximized,
  minimizeWindow,
  subscribeWindowMaximized,
  toggleMaximizeWindow,
} from '../services/desktopBridge';
import { SampleArtId, SourceImageInfo } from '../types/studio';

interface TopMenuBarProps {
  source: SourceImageInfo;
  canUndo: boolean;
  canRedo: boolean;
  isCompareActive: boolean;
  onSelectSample: (id: SampleArtId) => void;
  onOpenImage: () => void;
  onExportPng: () => void;
  onExportTxt: () => void;
  onExportSvg: () => void;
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

type OpenMenu = 'file' | 'edit' | 'view' | null;

export const TopMenuBar: React.FC<TopMenuBarProps> = ({
  source,
  canUndo,
  canRedo,
  isCompareActive,
  onSelectSample,
  onOpenImage,
  onExportPng,
  onExportTxt,
  onExportSvg,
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
    const handleOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, []);

  const runAction = (fn: () => void) => {
    setOpenMenu(null);
    fn();
  };

  return (
    <header className="h-[36px] shrink-0 bg-[#EFE6DD] border-b border-[#D5C7BC] flex items-center justify-between px-2 app-drag relative z-40">
      {/* Left: App Crest + Native-Style Menus */}
      <div ref={menuContainerRef} className="flex items-center gap-1 app-no-drag">
        <div className="flex items-center gap-1.5 pl-1 pr-2 border-r border-[#D5C7BC] mr-1">
          <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-[#8C3B3B]" aria-hidden="true">
            <path
              d="M8 0.5 L10 6 L15.5 8 L10 10 L8 15.5 L6 10 L0.5 8 L6 6 Z"
              fill="currentColor"
            />
          </svg>
          <span className="font-gothic text-[11px] font-bold tracking-[0.12em] text-[#231919]">
            GF
          </span>
        </div>

        {/* FILE MENU */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
            className={`px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
              openMenu === 'file'
                ? 'bg-[#8C3B3B] text-[#FAF5F0]'
                : 'text-[#231919] hover:bg-[#E3D7CC]'
            }`}
          >
            File
          </button>
          {openMenu === 'file' && (
            <div className="absolute left-0 top-full mt-1 w-56 bg-[#F7F1EB] border border-[#C5B4A7] shadow-xl py-1 z-50">
              <MenuItem
                icon={<FolderOpen className="w-3.5 h-3.5" />}
                label="Open Image..."
                shortcut="Ctrl+O"
                onClick={() => runAction(onOpenImage)}
              />
              <div className="my-1 border-t border-[#E0D4C8]" />
              <MenuItem
                icon={<Download className="w-3.5 h-3.5" />}
                label="Export High-Res PNG"
                shortcut="Ctrl+S"
                onClick={() => runAction(onExportPng)}
              />
              <MenuItem
                icon={<FileText className="w-3.5 h-3.5" />}
                label="Export Raw ASCII (.txt)"
                shortcut="Ctrl+Shift+E"
                onClick={() => runAction(onExportTxt)}
              />
              <MenuItem
                icon={<FileCode2 className="w-3.5 h-3.5" />}
                label="Export Vector (.svg)"
                onClick={() => runAction(onExportSvg)}
              />
              <div className="my-1 border-t border-[#E0D4C8]" />
              <MenuItem
                icon={<RotateCcw className="w-3.5 h-3.5" />}
                label="Reset All Settings"
                onClick={() => runAction(onResetAll)}
              />
            </div>
          )}
        </div>

        {/* EDIT MENU */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'edit' ? null : 'edit')}
            className={`px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
              openMenu === 'edit'
                ? 'bg-[#8C3B3B] text-[#FAF5F0]'
                : 'text-[#231919] hover:bg-[#E3D7CC]'
            }`}
          >
            Edit
          </button>
          {openMenu === 'edit' && (
            <div className="absolute left-0 top-full mt-1 w-56 bg-[#F7F1EB] border border-[#C5B4A7] shadow-xl py-1 z-50">
              <MenuItem
                icon={<Undo2 className="w-3.5 h-3.5" />}
                label="Undo"
                shortcut="Ctrl+Z"
                disabled={!canUndo}
                onClick={() => runAction(onUndo)}
              />
              <MenuItem
                icon={<Redo2 className="w-3.5 h-3.5" />}
                label="Redo"
                shortcut="Ctrl+Y"
                disabled={!canRedo}
                onClick={() => runAction(onRedo)}
              />
              <div className="my-1 border-t border-[#E0D4C8]" />
              <MenuItem
                icon={<Copy className="w-3.5 h-3.5" />}
                label="Copy Image to Clipboard"
                shortcut="Ctrl+C"
                onClick={() => runAction(onCopyImage)}
              />
              <MenuItem
                icon={<FileText className="w-3.5 h-3.5" />}
                label="Copy Raw ASCII Text"
                onClick={() => runAction(onCopyText)}
              />
            </div>
          )}
        </div>

        {/* VIEW MENU */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'view' ? null : 'view')}
            className={`px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
              openMenu === 'view'
                ? 'bg-[#8C3B3B] text-[#FAF5F0]'
                : 'text-[#231919] hover:bg-[#E3D7CC]'
            }`}
          >
            View
          </button>
          {openMenu === 'view' && (
            <div className="absolute left-0 top-full mt-1 w-56 bg-[#F7F1EB] border border-[#C5B4A7] shadow-xl py-1 z-50">
              <MenuItem
                icon={<ZoomIn className="w-3.5 h-3.5" />}
                label="Zoom In"
                shortcut="+"
                onClick={() => runAction(onZoomIn)}
              />
              <MenuItem
                icon={<ZoomOut className="w-3.5 h-3.5" />}
                label="Zoom Out"
                shortcut="-"
                onClick={() => runAction(onZoomOut)}
              />
              <MenuItem
                icon={<Maximize2 className="w-3.5 h-3.5" />}
                label="Fit to Screen"
                shortcut="F"
                onClick={() => runAction(onFitScreen)}
              />
              <MenuItem
                icon={<Square className="w-3.5 h-3.5" />}
                label="Actual Size (100%)"
                shortcut="1"
                onClick={() => runAction(onZoomActual)}
              />
              <div className="my-1 border-t border-[#E0D4C8]" />
              <MenuItem
                icon={<SplitSquareHorizontal className="w-3.5 h-3.5" />}
                label={isCompareActive ? 'Hide Split Compare' : 'Split Compare (Original)'}
                shortcut="\\"
                onClick={() => runAction(onToggleCompare)}
              />
            </div>
          )}
        </div>

        {/* Quick Sample Artwork Switcher */}
        <div className="flex items-center gap-1 ml-3 pl-3 border-l border-[#D5C7BC]">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#6E5A53] mr-1 hidden xl:inline">
            Samples:
          </span>
          {SAMPLE_ART_OPTIONS.map((sample) => {
            const active = source.kind === 'sample' && source.sampleId === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => onSelectSample(sample.id)}
                title={sample.subtitle}
                className={`px-2 py-0.5 text-[10.5px] font-semibold border transition-colors ${
                  active
                    ? 'bg-[#8C3B3B] border-[#8C3B3B] text-[#FAF5F0]'
                    : 'bg-[#F7F1EB] border-[#D5C7BC] text-[#6E5A53] hover:text-[#231919] hover:border-[#8C3B3B]'
                }`}
              >
                {sample.label}
              </button>
            );
          })}

          {source.kind === 'file' && (
            <span
              className="ml-1 px-2 py-0.5 text-[10.5px] font-mono font-medium bg-[#231919] text-[#FAF5F0] max-w-[160px] truncate"
              title={source.name}
            >
              {source.name}
            </span>
          )}
        </div>
      </div>

      {/* Right: Quick Undo/Redo + Open + Electron Window Controls */}
      <div className="flex items-center gap-1 app-no-drag">
        <button
          type="button"
          onClick={onOpenImage}
          title="Open Image (Ctrl+O)"
          className="flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#231919] hover:bg-[#E3D7CC] border border-transparent hover:border-[#D5C7BC] transition-colors"
        >
          <FolderOpen className="w-3.5 h-3.5 text-[#8C3B3B]" />
          <span className="hidden md:inline">Open</span>
        </button>

        <div className="h-4 w-[1px] bg-[#D5C7BC] mx-0.5" />

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="p-1.5 text-[#231919] hover:bg-[#E3D7CC] disabled:opacity-30 transition-colors"
          aria-label="Undo"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="p-1.5 text-[#231919] hover:bg-[#E3D7CC] disabled:opacity-30 transition-colors"
          aria-label="Redo"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        {inElectron && (
          <>
            <div className="h-4 w-[1px] bg-[#D5C7BC] ml-1.5 mr-0.5" />
            <button
              type="button"
              onClick={() => minimizeWindow()}
              className="w-8 h-7 flex items-center justify-center text-[#231919] hover:bg-[#E3D7CC] transition-colors"
              aria-label="Minimize"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleMaximizeWindow().then(setMaximized)}
              className="w-8 h-7 flex items-center justify-center text-[#231919] hover:bg-[#E3D7CC] transition-colors"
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
              className="w-8 h-7 flex items-center justify-center text-[#231919] hover:bg-[#8C3B3B] hover:text-[#FAF5F0] transition-colors"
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
    className="w-full px-3 py-1.5 flex items-center justify-between text-left text-[11.5px] font-medium text-[#231919] hover:bg-[#8C3B3B] hover:text-[#FAF5F0] disabled:opacity-35 disabled:pointer-events-none transition-colors group"
  >
    <span className="flex items-center gap-2">
      <span className="text-[#8C3B3B] group-hover:text-[#FAF5F0]">{icon}</span>
      {label}
    </span>
    {shortcut && (
      <span className="font-mono text-[10px] text-[#6E5A53] group-hover:text-[#FAF5F0]/80">
        {shortcut}
      </span>
    )}
  </button>
);
