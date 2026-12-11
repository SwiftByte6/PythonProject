'use client';

import React from 'react';
import { FiPause, FiPlay, FiRepeat, FiRotateCcw, FiSquare } from 'react-icons/fi';
import { MIARA_MOTIONS } from '@/lib/miara/modelConfig';

export default function AnimationPanel({
  animationState,
  onSelectScene,
  onPlay,
  onPause,
  onStop,
  onToggleLoop,
  onChangeSpeed,
  onChangeBlend,
  onReturnToIdle,
}) {
  return (
    <div className="space-y-3">
      {/* Supplied Motion Selector */}
      <div className="space-y-1.5">
        {MIARA_MOTIONS.map((m) => {
          const active = animationState.activeScene === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectScene(m.id)}
              className={`w-full text-left px-2.5 py-2 rounded-lg border transition ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span>{m.label}</span>
                <span className="font-mono text-[10px] opacity-75">{m.duration.toFixed(1)}s</span>
              </div>
              <p className={`text-[10px] mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                {m.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Transport Controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        {animationState.isPlaying ? (
          <button
            type="button"
            onClick={onPause}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-800"
          >
            <FiPause className="w-3.5 h-3.5" /> Pause
          </button>
        ) : (
          <button
            type="button"
            onClick={onPlay}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-semibold"
          >
            <FiPlay className="w-3.5 h-3.5" /> Play
          </button>
        )}

        <button
          type="button"
          onClick={onStop}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-800"
        >
          <FiSquare className="w-3.5 h-3.5" /> Stop
        </button>

        <button
          type="button"
          onClick={() => onToggleLoop(!animationState.loop)}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold ${
            animationState.loop
              ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
              : 'bg-white border-slate-300 text-slate-600'
          }`}
        >
          <FiRepeat className="w-3.5 h-3.5" /> Loop {animationState.loop ? 'On' : 'Off'}
        </button>

        <button
          type="button"
          onClick={onReturnToIdle}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 ml-auto"
        >
          <FiRotateCcw className="w-3 h-3" /> Idle
        </button>
      </div>

      {/* Speed & Blending */}
      <div className="space-y-2 pt-2 border-t border-slate-100">
        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="font-medium text-slate-700">Playback Speed</span>
            <span className="font-mono text-[10px] text-slate-500">
              {animationState.speed.toFixed(2)}x
            </span>
          </div>
          <input
            type="range"
            min={0.25}
            max={2}
            step={0.05}
            value={animationState.speed}
            onChange={(e) => onChangeSpeed(Number(e.target.value))}
            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className="font-medium text-slate-700">Motion Blend Weight</span>
            <span className="font-mono text-[10px] text-slate-500">
              {Math.round(animationState.blendWeight * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={animationState.blendWeight}
            onChange={(e) => onChangeBlend(Number(e.target.value))}
            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
          />
        </div>
      </div>
    </div>
  );
}
