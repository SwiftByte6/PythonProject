'use client';

import React, { useMemo, useState } from 'react';
import { FiAlertCircle, FiEye, FiEyeOff, FiRotateCcw } from 'react-icons/fi';
import {
  MIARA_BASE_BODY_AUDIT,
  MIARA_CLOTHING_PARTS,
  MIARA_OUTFIT_PRESETS,
} from '@/lib/miara/modelConfig';

export default function AppearancePanel({
  appearance,
  drawables = [],
  onSelectOutfit,
  onTogglePart,
  onToggleMasterOutfit,
  onToggleSceneOption,
  onToggleDrawable,
  onResetOutfit,
}) {
  const [showAudit, setShowAudit] = useState(false);
  const [showDrawableInspector, setShowDrawableInspector] = useState(false);
  const [drawablePartFilter, setDrawablePartFilter] = useState('PartLowerBody');

  const hiddenSet = useMemo(
    () => new Set(appearance.hiddenParts || []),
    [appearance.hiddenParts]
  );
  const hiddenDrawableSet = useMemo(
    () => new Set(appearance.hiddenDrawables || []),
    [appearance.hiddenDrawables]
  );

  const safeAccessoryIds = useMemo(
    () =>
      MIARA_CLOTHING_PARTS.filter((p) => p.safeToHide).flatMap((p) => [
        p.id,
        ...(p.alsoToggle || []),
      ]),
    []
  );

  const allClothingMasterIds = useMemo(
    () => [
      ...safeAccessoryIds,
      'PartBust',
      'PartTrunk',
      'PartLowerBody',
    ],
    [safeAccessoryIds]
  );

  const isMasterHidden = allClothingMasterIds.every((id) => hiddenSet.has(id));

  const filteredDrawables = useMemo(() => {
    if (!drawablePartFilter) return drawables.slice(0, 40);
    return drawables.filter((d) => d.partId === drawablePartFilter);
  }, [drawables, drawablePartFilter]);

  return (
    <div className="space-y-3">
      {/* Outfit Architecture Selector */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-slate-700">Outfit Configuration</span>
          <button
            type="button"
            onClick={onResetOutfit}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline"
          >
            <FiRotateCcw className="w-3 h-3" /> Original
          </button>
        </div>

        <div className="space-y-1.5">
          {MIARA_OUTFIT_PRESETS.map((preset) => {
            const active = appearance.outfitId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={!preset.available}
                onClick={() => onSelectOutfit(preset)}
                className={`w-full text-left px-2.5 py-2 rounded-lg border text-[11px] transition ${
                  !preset.available
                    ? 'bg-amber-50/70 border-amber-200 text-amber-900 cursor-not-allowed'
                    : active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span>{preset.name}</span>
                  {!preset.available && (
                    <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-amber-200 text-amber-950">
                      Needs .cmo3 Art
                    </span>
                  )}
                </div>
                <p
                  className={`text-[10px] mt-0.5 ${
                    !preset.available
                      ? 'text-amber-800'
                      : active
                      ? 'text-slate-300'
                      : 'text-slate-500'
                  }`}
                >
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Master Controls */}
      <div className="pt-2 border-t border-slate-100 space-y-2">
        <button
          type="button"
          onClick={() => onToggleMasterOutfit(allClothingMasterIds, !isMasterHidden)}
          className={`w-full py-1.5 px-2.5 rounded-lg border text-[11px] font-semibold transition ${
            isMasterHidden
              ? 'bg-rose-50 border-rose-300 text-rose-800'
              : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
          }`}
        >
          {isMasterHidden
            ? 'Show All Outfit Layers'
            : 'Hide All Clothing / Torso Layers (Preview Gaps)'}
        </button>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onToggleSceneOption('hideBackdrop')}
            className={`px-2 py-1.5 rounded-lg border text-[10px] font-semibold ${
              !appearance.hideBackdrop
                ? 'bg-sky-50 border-sky-300 text-sky-900'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            Water Scene: {appearance.hideBackdrop ? 'Hidden' : 'On'}
          </button>
          <button
            type="button"
            onClick={() => onToggleSceneOption('hideFairy')}
            className={`px-2 py-1.5 rounded-lg border text-[10px] font-semibold ${
              !appearance.hideFairy
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            Fairy: {appearance.hideFairy ? 'Hidden' : 'Visible'}
          </button>
        </div>
      </div>

      {/* Individual Part Toggles */}
      <div className="pt-2 border-t border-slate-100 space-y-1.5">
        <span className="text-[11px] font-semibold text-slate-700">
          Individual Parts &amp; Clothing Elements
        </span>
        <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
          {MIARA_CLOTHING_PARTS.map((part) => {
            const isHidden = hiddenSet.has(part.id);
            return (
              <div
                key={part.id}
                className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border border-slate-200 bg-white"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium text-slate-800 truncate">
                      {part.label}
                    </span>
                    {!part.safeToHide && (
                      <span
                        title={part.note}
                        className="text-[9px] font-semibold px-1 py-0.2 rounded bg-amber-100 text-amber-800 shrink-0"
                      >
                        No skin under
                      </span>
                    )}
                  </div>
                  <p className="text-[9px] text-slate-400 font-mono truncate">{part.id}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onTogglePart(part)}
                  className={`p-1.5 rounded-md border shrink-0 ${
                    isHidden
                      ? 'bg-slate-100 border-slate-300 text-slate-400'
                      : 'bg-slate-900 border-slate-900 text-white'
                  }`}
                  title={isHidden ? 'Show part' : 'Hide part'}
                >
                  {isHidden ? <FiEyeOff className="w-3 h-3" /> : <FiEye className="w-3 h-3" />}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Drawable / ArtMesh Inspector */}
      <div className="pt-2 border-t border-slate-100 space-y-1.5">
        <button
          type="button"
          onClick={() => setShowDrawableInspector((p) => !p)}
          className="text-[11px] font-semibold text-slate-700 hover:text-slate-900 underline"
        >
          {showDrawableInspector ? 'Hide ArtMesh Inspector' : 'Inspect Individual ArtMeshes'}
        </button>

        {showDrawableInspector && (
          <div className="space-y-1.5 p-2 rounded-lg bg-slate-50 border border-slate-200">
            <select
              value={drawablePartFilter}
              onChange={(e) => setDrawablePartFilter(e.target.value)}
              className="w-full rounded border border-slate-300 px-2 py-1 text-[11px] bg-white"
            >
              {MIARA_CLOTHING_PARTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} ({p.id})
                </option>
              ))}
            </select>
            <div className="max-h-36 overflow-y-auto space-y-1">
              {filteredDrawables.map((d) => {
                const hidden = hiddenDrawableSet.has(d.id);
                return (
                  <div
                    key={d.id}
                    className="flex items-center justify-between text-[10px] px-2 py-1 bg-white rounded border border-slate-200"
                  >
                    <span className="font-mono text-slate-700 truncate">{d.id}</span>
                    <button
                      type="button"
                      onClick={() => onToggleDrawable(d.id)}
                      className={`px-1.5 py-0.5 rounded font-semibold ${
                        hidden ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {hidden ? 'Hidden' : 'Shown'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Base Body Artwork Audit */}
      <div className="pt-2 border-t border-slate-100 space-y-1.5">
        <button
          type="button"
          onClick={() => setShowAudit((p) => !p)}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 hover:text-amber-950"
        >
          <FiAlertCircle className="w-3.5 h-3.5" />
          <span>{showAudit ? 'Hide Base-Body Artwork Audit' : 'View Base-Body Artwork Audit & .cmo3 Guide'}</span>
        </button>

        {showAudit && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[10px] text-amber-950 space-y-2 leading-relaxed">
            <p className="font-semibold">{MIARA_BASE_BODY_AUDIT.summary}</p>
            <div>
              <p className="font-bold uppercase tracking-wider text-[9px] text-amber-800 mb-0.5">
                Missing Underlying Body Artwork
              </p>
              <ul className="list-disc pl-3.5 space-y-0.5">
                {MIARA_BASE_BODY_AUDIT.missingRegions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-bold uppercase tracking-wider text-[9px] text-amber-800 mb-0.5">
                Cubism Editor Reconstruction Workflow
              </p>
              <ol className="space-y-0.5">
                {MIARA_BASE_BODY_AUDIT.cubismWorkflow.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
