'use client';

import React from 'react';

export default function ParamSlider({
  meta,
  value,
  onChange,
  onReset,
  isOverridden = false,
}) {
  if (!meta) return null;
  const current = typeof value === 'number' ? value : meta.defaultValue;
  const step = Math.abs(meta.max - meta.min) <= 4 ? 0.01 : 0.5;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-medium text-slate-700 truncate" title={meta.id}>
          {meta.name}
          {isOverridden && (
            <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-indigo-500 align-middle" />
          )}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-mono text-[10px] text-slate-500">
            {Number(current).toFixed(step < 0.1 ? 2 : 1)}
          </span>
          {onReset && isOverridden && (
            <button
              type="button"
              onClick={onReset}
              className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-800"
              title="Reset parameter"
            >
              Reset
            </button>
          )}
        </div>
      </div>
      <input
        type="range"
        min={meta.min}
        max={meta.max}
        step={step}
        value={current}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
      />
    </div>
  );
}
