'use client';

import React from 'react';
import {
  FiPlay,
  FiPause,
  FiSkipBack,
  FiSkipForward,
  FiRotateCcw,
  FiRefreshCw,
  FiZap,
} from 'react-icons/fi';
import { HIYORI_MOTION_GROUPS } from '@/hooks/useLive2D';

export default function DemoPlaybackControls({
  isPlaying,
  onTogglePlay,
  onPrev,
  onNext,
  onRestart,
  onResetNeutral,
  onTriggerMotion,
  activeMotion,
  disabled,
}) {
  return (
    <div className="flex flex-col gap-3">
      {/* Main Demo Playback Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onPrev}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 hover:bg-white border border-pink-200 px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition active:scale-95"
        >
          <FiSkipBack className="w-3.5 h-3.5" />
          Previous
        </button>

        <button
          type="button"
          onClick={onTogglePlay}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition active:scale-95 border ${
            isPlaying
              ? 'bg-pink-500 hover:bg-pink-600 text-white border-pink-500'
              : 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-500'
          }`}
        >
          {isPlaying ? (
            <>
              <FiPause className="w-3.5 h-3.5" />
              Pause Demo
            </>
          ) : (
            <>
              <FiPlay className="w-3.5 h-3.5" />
              Resume Demo
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onNext}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 hover:bg-white border border-pink-200 px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition active:scale-95"
        >
          Next
          <FiSkipForward className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="inline-flex items-center gap-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 px-3.5 py-2 text-xs font-semibold text-purple-700 shadow-xs transition active:scale-95"
        >
          <FiRefreshCw className="w-3.5 h-3.5" />
          Restart Demo
        </button>

        <button
          type="button"
          onClick={onResetNeutral}
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 hover:bg-slate-50 border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 shadow-xs transition active:scale-95"
        >
          <FiRotateCcw className="w-3.5 h-3.5" />
          Reset Neutral
        </button>
      </div>

      {/* Independent Motion Triggers */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
          <FiZap className="w-3 h-3 text-pink-400" />
          Motions:
        </span>
        {HIYORI_MOTION_GROUPS.map((m) => {
          const isActive = activeMotion === m.group;
          return (
            <button
              key={m.group}
              type="button"
              disabled={disabled}
              onClick={() => onTriggerMotion(m.group)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition active:scale-95 disabled:opacity-45 ${
                isActive
                  ? 'bg-purple-100 text-purple-800 border-purple-300'
                  : 'bg-white/75 hover:bg-white text-slate-600 border-pink-100'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
