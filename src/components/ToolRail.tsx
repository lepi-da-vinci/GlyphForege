import React from 'react';
import {
  Copy,
  FolderOpen,
  Hand,
  Maximize2,
  Search,
  SplitSquareHorizontal,
} from 'lucide-react';
import { ViewportTool } from '../types/studio';

interface ToolRailProps {
  activeTool: ViewportTool;
  onChangeTool: (tool: ViewportTool) => void;
  onFitScreen: () => void;
  onOpenImage: () => void;
  onCopyImage: () => void;
}

export const ToolRail: React.FC<ToolRailProps> = ({
  activeTool,
  onChangeTool,
  onFitScreen,
  onOpenImage,
  onCopyImage,
}) => {
  return (
    <aside className="w-[40px] shrink-0 bg-[#EFE6DD] border-r border-[#D5C7BC] flex flex-col items-center py-2.5 gap-1.5 select-none">
      <RailButton
        active={activeTool === 'pan'}
        onClick={() => onChangeTool('pan')}
        title="Pan Canvas (H / Drag)"
      >
        <Hand className="w-4 h-4" />
      </RailButton>

      <RailButton
        active={activeTool === 'zoom'}
        onClick={() => onChangeTool('zoom')}
        title="Zoom Tool (Z — Click Zoom In, Alt+Click Zoom Out)"
      >
        <Search className="w-4 h-4" />
      </RailButton>

      <RailButton
        active={activeTool === 'compare'}
        onClick={() =>
          onChangeTool(activeTool === 'compare' ? 'pan' : 'compare')
        }
        title="Split Compare Original vs ASCII (\)"
      >
        <SplitSquareHorizontal className="w-4 h-4" />
      </RailButton>

      <div className="w-5 h-[1px] bg-[#D5C7BC] my-1" />

      <RailButton onClick={onFitScreen} title="Fit Artwork to Screen (F)">
        <Maximize2 className="w-4 h-4" />
      </RailButton>

      <RailButton onClick={onOpenImage} title="Open Image File (Ctrl+O)">
        <FolderOpen className="w-4 h-4" />
      </RailButton>

      <RailButton onClick={onCopyImage} title="Copy Rendered PNG to Clipboard (Ctrl+C)">
        <Copy className="w-4 h-4" />
      </RailButton>
    </aside>
  );
};

interface RailButtonProps {
  active?: boolean;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}

const RailButton: React.FC<RailButtonProps> = ({
  active,
  title,
  onClick,
  children,
}) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    aria-label={title}
    className={`w-[30px] h-[30px] flex items-center justify-center border transition-colors ${
      active
        ? 'bg-[#8C3B3B] border-[#732E2E] text-[#FAF5F0]'
        : 'bg-transparent border-transparent text-[#6E5A53] hover:bg-[#E3D7CC] hover:text-[#231919] hover:border-[#D5C7BC]'
    }`}
  >
    {children}
  </button>
);
