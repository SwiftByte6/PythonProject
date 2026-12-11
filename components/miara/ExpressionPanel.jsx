'use client';

import React from 'react';
import { BASIC_EMOTIONS } from '@/lib/miara/expressionEngine';

export default function ExpressionPanel({
  activeEmotionId,
  onSelectEmotion,
  onResetAll,
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-slate-500">
          Select a core mood (combines eyes, brows, mouth &amp; pose)
        </span>
        <button
          type="button"
          onClick={onResetAll}
          className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline"
        >
          Reset
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {BASIC_EMOTIONS.map((em) => {
          const active = activeEmotionId === em.id;
          return (
            <button
              key={em.id}
              type="button"
              onClick={() => onSelectEmotion(em)}
              className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium text-center transition ${
                active
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400 hover:bg-slate-50'
              }`}
            >
              {em.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
