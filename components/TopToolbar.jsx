import React, { useState } from 'react';
import { MdUndo, MdRedo, MdZoomIn, MdZoomOut, MdGridOn, MdGridOff, MdShare } from 'react-icons/md';
import { FiMaximize } from 'react-icons/fi';
import OnlineUsers from './OnlineUsers';
import { useTeamContext } from './TeamCanvasProvider';
import Link from 'next/link';

const TopToolbar = ({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onZoomIn,
  onZoomOut,
  onZoomFit,
  showGrid,
  onToggleGrid,
  zoomLevel
}) => {
  const [copied, setCopied] = useState(false);
  const { team, teamId } = useTeamContext();

  const copyLink = () => {
    const inviteUrl = `${window.location.origin}/join/${teamId}`;
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      {/* Top Left Controls (Team Context) */}
      <div className="absolute top-4 left-4 glass-panel px-4 py-1.5 flex items-center gap-4 z-50">
          <div className="flex flex-col">
              <span className="text-white font-bold text-sm tracking-wide leading-none">{team?.name || 'Loading Workspace...'}</span>
              <span className="text-[#9CA3AF] text-[10px] uppercase font-bold tracking-wider mt-1 leading-none">Team Canvas</span>
          </div>
          <div className="h-6 border-r border-[#1F2937]" />
          <Link href="/teams" className="text-xs font-medium text-[#EF4444] hover:text-white hover:bg-[#EF4444]/20 px-2 py-1 rounded transition-colors cursor-pointer">
              Leave Team
          </Link>
      </div>

      <div className="absolute top-4 left-1/2 -translate-x-1/2 glass-panel px-3 py-1.5 flex items-center gap-2 z-50">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="relative group flex items-center justify-center w-8 h-8 rounded text-[#9CA3AF] transition-colors hover:bg-white/5 hover:text-[#E5E7EB] disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-[#9CA3AF] cursor-pointer disabled:cursor-not-allowed"
          aria-label="Undo"
        >
          <MdUndo size={18} />
          <span className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-max px-2 py-1 bg-[#1F2937] text-[#E5E7EB] text-[11px] rounded shadow-sm opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
            Undo (Ctrl+Z)
          </span>
        </button>

        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className="relative group flex items-center justify-center w-8 h-8 rounded text-[#9CA3AF] transition-colors hover:bg-white/5 hover:text-[#E5E7EB] disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-[#9CA3AF] cursor-pointer disabled:cursor-not-allowed"
          aria-label="Redo"
        >
          <MdRedo size={18} />
          <span className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-max px-2 py-1 bg-[#1F2937] text-[#E5E7EB] text-[11px] rounded shadow-sm opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
            Redo (Ctrl+Y)
          </span>
        </button>

        <div className="h-5 border-r border-[#1F2937] mx-1" />

        <button
          type="button"
          onClick={onZoomOut}
          className="relative group flex items-center justify-center w-8 h-8 rounded text-[#9CA3AF] transition-colors hover:bg-white/5 hover:text-[#E5E7EB] cursor-pointer"
          aria-label="Zoom Out"
        >
          <MdZoomOut size={18} />
        </button>

        <span className="text-[12px] text-[#E5E7EB] w-12 text-center select-none font-medium">
          {Math.round(zoomLevel * 100)}%
        </span>

        <button
          type="button"
          onClick={onZoomIn}
          className="relative group flex items-center justify-center w-8 h-8 rounded text-[#9CA3AF] transition-colors hover:bg-white/5 hover:text-[#E5E7EB] cursor-pointer"
          aria-label="Zoom In"
        >
          <MdZoomIn size={18} />
        </button>

        <button
          type="button"
          onClick={onZoomFit}
          className="relative group flex items-center justify-center w-8 h-8 rounded text-[#9CA3AF] transition-colors hover:bg-white/5 hover:text-[#E5E7EB] cursor-pointer"
          aria-label="Fit to Screen"
        >
          <FiMaximize size={16} />
          <span className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-max px-2 py-1 bg-[#1F2937] text-[#E5E7EB] text-[11px] rounded shadow-sm opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
            Fit to Screen (Shift+1)
          </span>
        </button>

        <div className="h-5 border-r border-[#1F2937] mx-1" />

        <button
          type="button"
          onClick={onToggleGrid}
          className={`relative group flex items-center justify-center w-8 h-8 rounded transition-colors cursor-pointer ${showGrid ? 'bg-[#22C55E]/15 text-[#22C55E]' : 'text-[#9CA3AF] hover:bg-white/5 hover:text-[#E5E7EB]'}`}
          aria-label="Toggle Grid"
        >
          {showGrid ? <MdGridOn size={18} /> : <MdGridOff size={18} />}
          <span className="absolute top-full mt-2 right-0 w-max px-2 py-1 bg-[#1F2937] text-[#E5E7EB] text-[11px] rounded shadow-sm opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
            Snap to Grid (Shift+G)
          </span>
        </button>
      </div>

      {/* Top Right Controls (Multiplayer) */}
      <div className="absolute top-4 right-4 glass-panel px-3 py-1.5 flex items-center gap-3 z-50">
          <OnlineUsers />
          <div className="h-5 border-r border-[#1F2937]" />
          <button 
              onClick={copyLink}
              className="flex items-center gap-2 px-3 py-1 bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded text-sm transition-colors cursor-pointer font-medium"
          >
              <MdShare size={16} />
              {copied ? 'Copied!' : 'Share'}
          </button>
      </div>
    </>
  );
};

export default TopToolbar;
