'use client';

import React from 'react';
import { MOUTH_EXPRESSIONS } from '@/lib/miara/expressionEngine';
import { MOUTH_PARAM_IDS } from '@/lib/miara/parameterMap';
import ParamSlider from './ParamSlider';

export default function MouthControlPanel({
  activeMouthId,
  onSelectMouth,
  paramMetadata,
  manualOverrides,
  currentValues,
  onSliderChange,
  onResetMouthParams,
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-500">Mouth Shapes</span>
        <button
          type="button"
          onClick={() => onResetMouthParams()}
          className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline"
        >
          Reset Mouth
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {MOUTH_EXPRESSIONS.map((m) => {
          const active = activeMouthId === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectMouth(m.id)}
              className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium truncate transition ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      <div className="pt-2 border-t border-slate-100 space-y-2.5">
        {MOUTH_PARAM_IDS.map((id) => (
          <ParamSlider
            key={id}
            meta={paramMetadata[id]}
            value={manualOverrides[id] ?? currentValues[id]}
            isOverridden={Object.prototype.hasOwnProperty.call(manualOverrides, id)}
            onChange={(val) => onSliderChange(id, val)}
            onReset={() => onResetMouthParams([id])}
          />
        ))}
      </div>
    </div>
  );
}
