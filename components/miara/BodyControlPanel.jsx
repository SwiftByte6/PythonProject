'use client';

import React, { useState } from 'react';
import { MANUAL_POSE_GROUPS } from '@/lib/miara/parameterMap';
import ParamSlider from './ParamSlider';

export default function BodyControlPanel({
  paramMetadata,
  manualOverrides,
  currentValues,
  breathingIntensity,
  onChangeBreathingIntensity,
  onSliderChange,
  onResetGroup,
}) {
  const [activeGroupId, setActiveGroupId] = useState('head');
  const activeGroup =
    MANUAL_POSE_GROUPS.find((g) => g.id === activeGroupId) || MANUAL_POSE_GROUPS[0];

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-slate-700">Breathing Intensity</span>
          <span className="font-mono text-[10px] text-slate-500">
            {breathingIntensity.toFixed(2)}x
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={2}
          step={0.05}
          value={breathingIntensity}
          onChange={(e) => onChangeBreathingIntensity(Number(e.target.value))}
          className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
        />
      </div>

      <div className="flex flex-wrap gap-1">
        {MANUAL_POSE_GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setActiveGroupId(g.id)}
            className={`px-2 py-1 rounded-lg border text-[10px] font-semibold transition ${
              activeGroupId === g.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="text-[11px] font-semibold text-slate-700">{activeGroup.label}</span>
        <button
          type="button"
          onClick={() => onResetGroup(activeGroup.paramIds)}
          className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline"
        >
          Reset Group
        </button>
      </div>

      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
        {activeGroup.paramIds.map((id) => (
          <ParamSlider
            key={id}
            meta={paramMetadata[id]}
            value={manualOverrides[id] ?? currentValues[id]}
            isOverridden={Object.prototype.hasOwnProperty.call(manualOverrides, id)}
            onChange={(val) => onSliderChange(id, val)}
            onReset={() => onResetGroup([id])}
          />
        ))}
      </div>
    </div>
  );
}
