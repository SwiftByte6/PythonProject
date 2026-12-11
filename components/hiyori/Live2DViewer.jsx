'use client';

import React from 'react';
import { FiAlertTriangle, FiLoader } from 'react-icons/fi';

export default function Live2DViewer({
  containerRef,
  status,
  error,
  className = '',
  onStageClick,
}) {
  return (
    <div
      className={`relative w-full h-full flex items-center justify-center ${className}`}
      onClick={onStageClick}
    >
      {/* WebGL Canvas mount target */}
      <div
        ref={containerRef}
        className="w-full h-full cursor-pointer select-none"
        aria-label="Kia Live2D Interactive Model"
      />

      {/* Loading State */}
      {status === 'loading' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#fdf8f2]/70 backdrop-blur-xs rounded-3xl">
          <div className="w-11 h-11 rounded-full bg-white border border-pink-200 shadow-sm flex items-center justify-center text-pink-500">
            <FiLoader className="w-5 h-5 animate-spin" />
          </div>
          <p className="text-xs font-semibold tracking-wider uppercase text-slate-600">
            Loading Kia Live2D...
          </p>
        </div>
      )}

      {/* Error State */}
      {status === 'error' && (
        <div className="absolute inset-4 flex items-center justify-center">
          <div className="max-w-md w-full rounded-2xl border border-rose-200 bg-white/95 p-5 shadow-lg text-slate-800">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-rose-100 text-rose-600 shrink-0">
                <FiAlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-2 text-xs leading-relaxed">
                <h3 className="text-sm font-bold text-slate-900">
                  Unable to load Kia Live2D Model
                </h3>
                <p className="text-slate-600">{error}</p>
                <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                  Ensure <code>/models/hiyori_free/runtime/hiyori_free_t08.model3.json</code> and
                  Live2D Cubism Core (<code>live2dcubismcore.min.js</code>) are accessible.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
