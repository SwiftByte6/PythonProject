'use client';

import React from 'react';
import { EYE_EXPRESSIONS } from '@/lib/miara/expressionEngine';
import { EYE_PARAM_IDS } from '@/lib/miara/parameterMap';
import ParamSlider from './ParamSlider';

export default function EyeControlPanel({
  activeEyeId,
  onSelectEye,
  paramMetadata,
  manualOverrides,
  currentValues,
  onSliderChange,
  onResetEyeParams,
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-500">Eye Presets</span>
        <button
          type="button"
          onClick={onResetEyeParams}
          className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline"
        >
          Reset Eyes
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {EYE_EXPRESSIONS.map((eye) => {
          const active = activeEyeId === eye.id;
          return (
            <button
              key={eye.id}
              type="button"
              onClick={() => onSelectEye(eye.id)}
              className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium truncate transition ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              {eye.label}
            </button>
          );
        })}
      </div>

      <div className="pt-2 border-t border-slate-100 space-y-2.5">
        {EYE_PARAM_IDS.map((id) => (
          <ParamSlider
            key={id}
            meta={paramMetadata[id]}
            value={manualOverrides[id] ?? currentValues[id]}
            isOverridden={Object.prototype.hasOwnProperty.call(manualOverrides, id)}
            onChange={(val) => onSliderChange(id, val)}
            onReset={() => onResetEyeParams([id])}
          />
        ))}
      </div>
    </div>
  );
}
