'use client';

import React from 'react';

export default function ExpressionControls({
  expressions,
  activeId,
  onSelect,
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
      {expressions.map((exp) => {
        const isActive = exp.id === activeId;
        return (
          <button
            key={exp.id}
            type="button"
            onClick={() => onSelect(exp.id)}
            className={`group flex items-center gap-2 rounded-xl px-3 py-2 text-left border transition-all active:scale-95 ${
              isActive
                ? 'bg-white border-pink-400 shadow-[0_6px_18px_rgba(236,72,153,0.16)] ring-2 ring-pink-200/70'
                : 'bg-white/70 hover:bg-white border-pink-100/90 text-slate-700'
            }`}
          >
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 transition-transform ${
                isActive ? 'scale-125' : 'group-hover:scale-110'
              }`}
              style={{ backgroundColor: exp.accent }}
            />
            <span
              className={`text-xs truncate ${
                isActive ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'
              }`}
            >
              {exp.shortLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
}
