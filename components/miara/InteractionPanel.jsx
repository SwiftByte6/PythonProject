'use client';

import React from 'react';
import { MIARA_CLICK_REGIONS } from '@/lib/miara/modelConfig';

export default function InteractionPanel({
  interaction,
  onChangeInteraction,
  onTriggerRegion,
  onResetInteraction,
}) {
  const toggles = [
    { key: 'mouseTracking', label: 'Head Mouse Tracking' },
    { key: 'eyeTracking', label: 'Eye Cursor Tracking' },
    { key: 'autoBlink', label: 'Automatic Blinking' },
    { key: 'randomIdleExpressions', label: 'Subtle Idle Micro-Expressions' },
    { key: 'gentleHeadMovement', label: 'Gentle Head Sway' },
    { key: 'breathing', label: 'Breathing Simulation' },
    { key: 'clickReactions', label: 'Click Reaction Zones' },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-500">Natural Behavior &amp; Sensors</span>
        <button
          type="button"
          onClick={onResetInteraction}
          className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline"
        >
          Reset
        </button>
      </div>

      <div className="space-y-1.5">
        {toggles.map((item) => (
          <label
            key={item.key}
            className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-700 cursor-pointer"
          >
            <span>{item.label}</span>
            <input
              type="checkbox"
              checked={Boolean(interaction[item.key])}
              onChange={(e) => onChangeInteraction({ [item.key]: e.target.checked })}
              className="rounded border-slate-300 accent-slate-900"
            />
          </label>
        ))}
      </div>

      <div className="pt-2 border-t border-slate-100 space-y-1.5">
        <span className="text-[11px] font-semibold text-slate-700">
          Configured Clickable Regions
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {MIARA_CLICK_REGIONS.map((region) => (
            <button
              key={region.id}
              type="button"
              onClick={() => onTriggerRegion(region)}
              className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-slate-400 text-left text-[10px] font-semibold text-slate-700 truncate"
              title={`React: ${region.reactionEmotion} + ${region.motionGroup}`}
            >
              {region.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
