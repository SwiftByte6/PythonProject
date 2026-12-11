'use client';

import React from 'react';

export default function PhysicsPanel({ physics, onChangePhysics, onResetPhysics }) {
  const sliders = [
    { key: 'hairIntensity', label: 'Hair Movement Physics' },
    { key: 'clothingIntensity', label: 'Clothing & Sleeve Physics' },
    { key: 'accessoryIntensity', label: 'Accessory & Wing Physics' },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={physics.enabled}
            onChange={(e) => onChangePhysics({ enabled: e.target.checked })}
            className="rounded border-slate-300 accent-slate-900"
          />
          <span>Enable Physics Simulation</span>
        </label>
        <button
          type="button"
          onClick={onResetPhysics}
          className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline"
        >
          Reset
        </button>
      </div>

      <div className={`space-y-2.5 ${!physics.enabled ? 'opacity-45 pointer-events-none' : ''}`}>
        {sliders.map((s) => (
          <div key={s.key} className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="font-medium text-slate-700">{s.label}</span>
              <span className="font-mono text-[10px] text-slate-500">
                {Number(physics[s.key] ?? 1).toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={2}
              step={0.05}
              value={physics[s.key] ?? 1}
              onChange={(e) => onChangePhysics({ [s.key]: Number(e.target.value) })}
              className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
