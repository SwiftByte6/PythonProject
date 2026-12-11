'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import {
  FiAlertTriangle,
  FiArrowLeft,
  FiLoader,
  FiMaximize2,
  FiMove,
  FiRotateCcw,
  FiSidebar,
  FiZoomIn,
  FiZoomOut,
} from 'react-icons/fi';
import { STUDIO_BACKGROUNDS } from '@/lib/miara/modelConfig';

export default function MiaraCanvas({
  containerRef,
  status,
  error,
  backgroundId,
  onChangeBackground,
  zoom,
  onChangeZoom,
  onOffsetChange,
  offsetX,
  offsetY,
  onResetView,
  onStageClick,
  activeReactionLabel,
  sidebarOpen,
  onToggleSidebar,
}) {
  const dragRef = useRef(null);
  const movedRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const bg = STUDIO_BACKGROUNDS.find((b) => b.id === backgroundId) || STUDIO_BACKGROUNDS[0];

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    movedRef.current = false;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      baseOffsetX: offsetX,
      baseOffsetY: offsetY,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 5) {
      movedRef.current = true;
      onOffsetChange(dragRef.current.baseOffsetX + dx, dragRef.current.baseOffsetY + dy);
    }
  };

  const handlePointerUp = (e) => {
    if (dragRef.current && !movedRef.current) {
      onStageClick?.(e.clientX, e.clientY);
    }
    dragRef.current = null;
    setIsDragging(false);
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    onChangeZoom(Math.max(0.4, Math.min(3, Number((zoom + delta).toFixed(2)))));
  };

  return (
    <div
      className="relative flex-1 h-full min-h-[480px] overflow-hidden select-none"
      style={{ background: bg.style }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => {
        dragRef.current = null;
        setIsDragging(false);
      }}
      onWheel={handleWheel}
    >
      {/* Top Studio Bar */}
      <div
        className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 pointer-events-auto">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 hover:bg-white border border-slate-300/80 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-xs backdrop-blur-sm transition"
          >
            <FiArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </Link>

          <div className="inline-flex items-center gap-2 rounded-xl bg-white/90 border border-slate-300/80 px-3 py-1.5 shadow-xs backdrop-blur-sm">
            <span
              className={`w-2 h-2 rounded-full ${
                status === 'ready'
                  ? 'bg-emerald-500'
                  : status === 'error'
                  ? 'bg-rose-500'
                  : 'bg-amber-400 animate-pulse'
              }`}
            />
            <span className="text-xs font-bold tracking-tight text-slate-900">
              Miara Studio
            </span>
            <span className="text-[10px] font-medium text-slate-500 hidden sm:inline">
              Full-Body Live2D Rig
            </span>
          </div>
        </div>

        {/* Background & Sidebar Toggle */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <div className="hidden md:flex items-center gap-1 rounded-xl bg-white/90 border border-slate-300/80 p-1 shadow-xs backdrop-blur-sm">
            {STUDIO_BACKGROUNDS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeBackground(item.id)}
                className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition ${
                  backgroundId === item.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleSidebar}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 hover:bg-white border border-slate-300/80 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-xs backdrop-blur-sm lg:hidden"
          >
            <FiSidebar className="w-3.5 h-3.5" />
            <span>{sidebarOpen ? 'Hide Controls' : 'Controls'}</span>
          </button>
        </div>
      </div>

      {/* Interactive Region Feedback Pill */}
      {activeReactionLabel && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-20 rounded-full bg-slate-900/85 text-white px-3.5 py-1 text-[11px] font-semibold shadow-md backdrop-blur-sm">
          {activeReactionLabel}
        </div>
      )}

      {/* WebGL Stage Container */}
      <div
        ref={containerRef}
        className={`w-full h-full ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        aria-label="Miara Full-Body Live2D Viewport"
      />

      {/* Bottom Viewport Controls */}
      <div
        className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 border border-slate-300/80 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 shadow-xs backdrop-blur-sm pointer-events-auto">
          <FiMove className="w-3.5 h-3.5 text-slate-500" />
          <span className="hidden sm:inline">Drag to reposition • Scroll to zoom • Click Miara to interact</span>
          <span className="sm:hidden">Drag • Zoom • Tap</span>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-white/90 border border-slate-300/80 p-1 shadow-xs backdrop-blur-sm pointer-events-auto">
          <button
            type="button"
            onClick={() => onChangeZoom(Math.max(0.4, Number((zoom - 0.15).toFixed(2))))}
            title="Zoom out"
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700"
          >
            <FiZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="px-1.5 text-[11px] font-mono font-semibold text-slate-800 min-w-[44px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => onChangeZoom(Math.min(3, Number((zoom + 0.15).toFixed(2))))}
            title="Zoom in"
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700"
          >
            <FiZoomIn className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 bg-slate-200 mx-0.5" />
          <button
            type="button"
            onClick={onResetView}
            title="Center & fit full body"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-100 text-[11px] font-semibold text-slate-700"
          >
            <FiMaximize2 className="w-3 h-3" />
            <span>Fit</span>
          </button>
          <button
            type="button"
            onClick={onResetView}
            title="Reset viewport"
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700"
          >
            <FiRotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Loading State */}
      {status === 'loading' && (
        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-white/60 backdrop-blur-xs">
          <div className="w-11 h-11 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-800">
            <FiLoader className="w-5 h-5 animate-spin" />
          </div>
          <p className="text-xs font-bold tracking-wider uppercase text-slate-700">
            Loading Miara Live2D Studio...
          </p>
        </div>
      )}

      {/* Error State */}
      {status === 'error' && (
        <div className="absolute inset-4 z-30 flex items-center justify-center">
          <div className="max-w-md w-full rounded-2xl border border-rose-200 bg-white/95 p-5 shadow-xl text-slate-800">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-rose-100 text-rose-600 shrink-0">
                <FiAlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-2 text-xs leading-relaxed">
                <h3 className="text-sm font-bold text-slate-900">
                  Unable to load Miara Live2D Model
                </h3>
                <p className="text-slate-600">{error}</p>
                <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                  Ensure <code>/miara_en/runtime/miara_pro_t03.model3.json</code> and Live2D Cubism Core are accessible.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
