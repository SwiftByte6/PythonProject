'use client';

import React, { useState } from 'react';
import { FiPlus, FiTrash2 } from 'react-icons/fi';

export default function PresetManager({
  customPresets,
  onSaveCurrentPreset,
  onApplyPreset,
  onDeletePreset,
}) {
  const [name, setName] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSaveCurrentPreset(trimmed);
    setName('');
  };

  return (
    <div className="space-y-3">
      <form onSubmit={handleSubmit} className="flex gap-1.5">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Preset name (e.g. Gentle Wink)..."
          className="flex-1 min-w-0 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
        />
        <button
          type="submit"
          disabled={!name.trim()}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold disabled:opacity-40"
        >
          <FiPlus className="w-3.5 h-3.5" />
          Save
        </button>
      </form>

      {customPresets.length === 0 ? (
        <p className="text-[11px] text-slate-500 py-1">
          No custom presets saved yet. Adjust eyes, mouth, brows &amp; pose, then save locally.
        </p>
      ) : (
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {customPresets.map((preset) => (
            <div
              key={preset.id}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white"
            >
              <button
                type="button"
                onClick={() => onApplyPreset(preset)}
                className="flex-1 text-left text-xs font-semibold text-slate-800 hover:text-indigo-600 truncate"
              >
                {preset.name}
              </button>
              <button
                type="button"
                onClick={() => onDeletePreset(preset.id)}
                className="p-1 text-slate-400 hover:text-rose-600"
                title="Delete preset"
              >
                <FiTrash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
