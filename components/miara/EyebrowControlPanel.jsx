'use client';

import React from 'react';
import { BROW_EXPRESSIONS } from '@/lib/miara/expressionEngine';
import { BROW_PARAM_IDS } from '@/lib/miara/parameterMap';
import ParamSlider from './ParamSlider';

export default function EyebrowControlPanel({
  activeBrowId,
  onSelectBrow,
  paramMetadata,
  manualOverrides,
  currentValues,
  onSliderChange,
  onResetBrowParams,
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-500">Eyebrow Presets</span>
        <button
          type="button"
          onClick={() => onResetBrowParams()}
          className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline"
        >
          Reset Brows
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {BROW_EXPRESSIONS.map((b) => {
          const active = activeBrowId === b.id;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelectBrow(b.id)}
              className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium truncate transition ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              {b.label}
            </button>
          );
        })}
      </div>

      <div className="pt-2 border-t border-slate-100 space-y-2.5">
        {BROW_PARAM_IDS.map((id) => (
          <ParamSlider
            key={id}
            meta={paramMetadata[id]}
            value={manualOverrides[id] ?? currentValues[id]}
            isOverridden={Object.prototype.hasOwnProperty.call(manualOverrides, id)}
            onChange={(val) => onSliderChange(id, val)}
            onReset={() => onResetBrowParams([id])}
          />
        ))}
      </div>
    </div>
  );
}
