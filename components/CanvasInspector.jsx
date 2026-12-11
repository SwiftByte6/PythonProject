'use client';

import React, { useState } from 'react';
import {
  FiAlignLeft,
  FiAlignCenter,
  FiAlignRight,
  FiArrowUp,
  FiArrowDown,
  FiChevronsUp,
  FiChevronsDown,
  FiCopy,
  FiTrash2,
  FiLock,
  FiUnlock,
  FiLayers,
  FiSliders,
  FiRotateCcw,
  FiRefreshCw,
} from 'react-icons/fi';

const TEXT_SWATCHES = ['#000000', '#ffffff', '#ef4444', '#2563eb', '#16a34a', '#d97706', '#7c3aed', '#ec4899'];
const SLIDE_BG_SWATCHES = [
  { label: 'White', value: '#ffffff' },
  { label: 'Cream', value: '#f7f3df' },
  { label: 'Sky', value: '#e8eef9' },
  { label: 'Lemon', value: '#fef9c3' },
  { label: 'Mint', value: '#dcfce7' },
  { label: 'Charcoal', value: '#111827' },
];

export const SLIDE_PRESETS = [
  { id: 'default', label: 'Default (1200×900)', width: 1200, height: 900 },
  { id: '16:9', label: '16:9 Slide (1280×720)', width: 1280, height: 720 },
  { id: '4:3', label: '4:3 Slide (1024×768)', width: 1024, height: 768 },
  { id: 'square', label: 'Square (1000×1000)', width: 1000, height: 1000 },
  { id: 'portrait', label: 'Portrait (800×1100)', width: 800, height: 1100 },
  { id: 'wide', label: 'Wide Board (1600×1000)', width: 1600, height: 1000 },
];

export function CanvasInspector({
  items,
  selectedItem,
  onSelect,
  onUpdate,
  onCommitHistory,
  onDelete,
  onDuplicate,
  onReorderLayer,
  onAlignItem,
  onReplaceImage,
  boardSettings,
  onUpdateBoardSettings,
}) {
  const [activeTab, setActiveTab] = useState('controls');
  const [nudgeStep, setNudgeStep] = useState(5);

  const sortedLayers = [...items].sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0));

  const patchLive = (patch) => {
    if (!selectedItem) return;
    onUpdate(selectedItem.id, patch, { skipHistory: true });
  };

  const patchCommit = (patch) => {
    if (!selectedItem) return;
    onUpdate(selectedItem.id, patch);
  };

  const nudge = (dx, dy) => {
    if (!selectedItem || selectedItem.locked) return;
    patchCommit({
      x: (selectedItem.x || 0) + dx,
      y: (selectedItem.y || 0) + dy,
    });
  };

  return (
    <aside className="w-full xl:w-80 shrink-0 bg-white border-2 border-black rounded-lg shadow-[6px_6px_0px_#000] flex flex-col max-h-[82vh] overflow-hidden">
      {/* Panel Tabs */}
      <div className="grid grid-cols-2 border-b-2 border-black bg-[#f7f3df]">
        <button
          type="button"
          onClick={() => setActiveTab('controls')}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-black uppercase tracking-wider border-r-2 border-black transition-colors ${
            activeTab === 'controls' ? 'bg-[#f5d34e] text-black' : 'hover:bg-white text-black/70'
          }`}
        >
          <FiSliders className="w-3.5 h-3.5" />
          {selectedItem ? 'Item Controls' : 'Canvas Setup'}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('layers')}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-black uppercase tracking-wider transition-colors ${
            activeTab === 'layers' ? 'bg-[#f5d34e] text-black' : 'hover:bg-white text-black/70'
          }`}
        >
          <FiLayers className="w-3.5 h-3.5" />
          Layers ({items.length})
        </button>
      </div>

      <div className="p-4 overflow-y-auto space-y-4 text-black">
        {activeTab === 'layers' ? (
          <div className="space-y-2">
            {sortedLayers.length === 0 ? (
              <p className="text-xs text-black/60 font-medium text-center py-6">
                No layers yet. Add an image or text to inspect layers.
              </p>
            ) : (
              sortedLayers.map((layer, index) => {
                const isSelected = selectedItem?.id === layer.id;
                const label =
                  layer.type === 'text'
                    ? (layer.text_content || 'Text').slice(0, 26)
                    : `Image #${sortedLayers.length - index}`;
                return (
                  <div
                    key={layer.id}
                    onClick={() => onSelect(layer.id)}
                    className={`flex items-center gap-2 p-2 border-2 border-black rounded cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#f5d34e] shadow-[3px_3px_0px_#000]' : 'bg-white hover:bg-gray-50'
                    }`}
                  >
                    {layer.type === 'image' ? (
                      <img
                        src={layer.src}
                        alt=""
                        className="w-8 h-8 object-cover border border-black rounded shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 border border-black rounded bg-white flex items-center justify-center font-black text-xs shrink-0">
                        T
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate">{label}</p>
                      <p className="text-[10px] text-black/60">
                        {Math.round(layer.width)}×{Math.round(layer.height)} • {layer.rotation || 0}°
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdate(layer.id, { locked: !layer.locked });
                      }}
                      title={layer.locked ? 'Unlock' : 'Lock'}
                      className="p-1 border border-black rounded bg-white hover:bg-gray-100"
                    >
                      {layer.locked ? <FiLock className="w-3 h-3" /> : <FiUnlock className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(layer.id);
                      }}
                      title="Delete layer"
                      className="p-1 border border-black rounded bg-white hover:bg-red-100 text-red-600"
                    >
                      <FiTrash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        ) : !selectedItem ? (
          /* Infinite Canvas Setup when no item is selected */
          <div className="space-y-4">
            <div className="border-2 border-black rounded bg-[#f7f3df] p-3">
              <h3 className="text-xs font-black uppercase tracking-wider mb-1">Infinite Canvas</h3>
              <p className="text-[11px] font-medium text-black/75">
                Pan freely in every direction (−∞ to +∞). Scroll with mouse wheel or trackpad to pan, and Ctrl+Wheel to zoom toward your cursor.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-black uppercase tracking-wider mb-2">Canvas Background</h3>
              <div className="flex items-center gap-2 flex-wrap">
                {SLIDE_BG_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.value}
                    type="button"
                    title={swatch.label}
                    onClick={() => onUpdateBoardSettings({ background: swatch.value })}
                    className={`w-7 h-7 rounded border-2 border-black ${
                      boardSettings.background === swatch.value ? 'ring-2 ring-offset-1 ring-black scale-110' : ''
                    }`}
                    style={{ backgroundColor: swatch.value }}
                  />
                ))}
                <input
                  type="color"
                  value={boardSettings.background}
                  onChange={(e) => onUpdateBoardSettings({ background: e.target.value })}
                  title="Custom canvas background"
                  className="w-8 h-7 border-2 border-black rounded cursor-pointer p-0"
                />
              </div>
            </div>

            <div className="border-t-2 border-black pt-3 space-y-2">
              <h3 className="text-xs font-black uppercase tracking-wider">Reference Guide Frame</h3>
              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(boardSettings.showFrameGuide)}
                  onChange={(e) => onUpdateBoardSettings({ showFrameGuide: e.target.checked })}
                  className="w-4 h-4 accent-black"
                />
                Show optional slide frame outline
              </label>

              {boardSettings.showFrameGuide && (
                <div className="space-y-2 pt-1">
                  <select
                    value={
                      SLIDE_PRESETS.find(
                        (p) => p.width === boardSettings.width && p.height === boardSettings.height
                      )?.id || 'custom'
                    }
                    onChange={(e) => {
                      const preset = SLIDE_PRESETS.find((p) => p.id === e.target.value);
                      if (preset) {
                        onUpdateBoardSettings({ width: preset.width, height: preset.height });
                      }
                    }}
                    className="w-full border-2 border-black rounded px-2.5 py-1.5 text-xs font-bold bg-white"
                  >
                    {SLIDE_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                    <option value="custom">Custom Size</option>
                  </select>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[11px] font-bold">
                      Frame W (px)
                      <input
                        type="number"
                        min={320}
                        max={4000}
                        value={boardSettings.width}
                        onChange={(e) => {
                          const val = Math.max(320, Math.min(4000, Number(e.target.value) || 320));
                          onUpdateBoardSettings({ width: val });
                        }}
                        className="mt-1 w-full border-2 border-black rounded px-2 py-1 text-xs font-bold"
                      />
                    </label>
                    <label className="text-[11px] font-bold">
                      Frame H (px)
                      <input
                        type="number"
                        min={240}
                        max={4000}
                        value={boardSettings.height}
                        onChange={(e) => {
                          const val = Math.max(240, Math.min(4000, Number(e.target.value) || 240));
                          onUpdateBoardSettings({ height: val });
                        }}
                        className="mt-1 w-full border-2 border-black rounded px-2 py-1 text-xs font-bold"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t-2 border-black pt-3 space-y-1.5 text-[11px] text-black/75">
              <h3 className="text-xs font-black uppercase tracking-wider text-black mb-1">Tips & Shortcuts</h3>
              <p>• Click any item to adjust position, size, rotation, opacity, and styling.</p>
              <p>• Double-click any text box to edit text directly on the canvas.</p>
              <p>• Drag the top yellow knob on a selected item to rotate freely (hold Shift for 15° steps).</p>
              <p>• Use Arrow keys to nudge (Shift + Arrow for 10px), Del to remove, Ctrl+D to duplicate.</p>
              <p>• Wheel / Space+Drag / Middle-click to pan infinitely, Ctrl+Wheel to zoom (15%–300%).</p>
            </div>
          </div>
        ) : (
          /* Selected Item Controls */
          <div className="space-y-4">
            {/* Quick Actions Row */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => patchCommit({ locked: !selectedItem.locked })}
                className={`flex items-center gap-1 px-2.5 py-1.5 border-2 border-black rounded text-xs font-bold ${
                  selectedItem.locked ? 'bg-amber-300' : 'bg-white hover:bg-gray-50'
                }`}
              >
                {selectedItem.locked ? <FiLock className="w-3.5 h-3.5" /> : <FiUnlock className="w-3.5 h-3.5" />}
                {selectedItem.locked ? 'Unlock' : 'Lock'}
              </button>
              <button
                type="button"
                onClick={() => onDuplicate(selectedItem.id)}
                className="flex items-center gap-1 px-2.5 py-1.5 border-2 border-black rounded text-xs font-bold bg-white hover:bg-gray-50"
              >
                <FiCopy className="w-3.5 h-3.5" />
                Copy
              </button>
              <button
                type="button"
                onClick={() => onDelete(selectedItem.id)}
                className="flex items-center gap-1 px-2.5 py-1.5 border-2 border-black rounded text-xs font-bold bg-red-100 hover:bg-red-200 text-red-700 ml-auto"
              >
                <FiTrash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>

            {/* Position & Size */}
            <div className="border-t-2 border-black pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider">Position & Size</h3>
                <button
                  type="button"
                  onClick={() => patchCommit({ aspectLocked: !selectedItem.aspectLocked })}
                  className={`text-[10px] font-bold px-2 py-0.5 border border-black rounded ${
                    selectedItem.aspectLocked ? 'bg-[#f5d34e]' : 'bg-white'
                  }`}
                >
                  {selectedItem.aspectLocked ? 'Ratio Locked' : 'Free Ratio'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] font-bold">
                  X (px)
                  <input
                    type="number"
                    disabled={selectedItem.locked}
                    value={Math.round(selectedItem.x || 0)}
                    onChange={(e) => patchCommit({ x: Number(e.target.value) || 0 })}
                    className="mt-0.5 w-full border-2 border-black rounded px-2 py-1 text-xs font-bold disabled:opacity-50"
                  />
                </label>
                <label className="text-[11px] font-bold">
                  Y (px)
                  <input
                    type="number"
                    disabled={selectedItem.locked}
                    value={Math.round(selectedItem.y || 0)}
                    onChange={(e) => patchCommit({ y: Number(e.target.value) || 0 })}
                    className="mt-0.5 w-full border-2 border-black rounded px-2 py-1 text-xs font-bold disabled:opacity-50"
                  />
                </label>
                <label className="text-[11px] font-bold">
                  W (px)
                  <input
                    type="number"
                    min={20}
                    disabled={selectedItem.locked}
                    value={Math.round(selectedItem.width || 100)}
                    onChange={(e) => {
                      const newW = Math.max(20, Number(e.target.value) || 20);
                      if (selectedItem.aspectLocked && selectedItem.width > 0) {
                        const ratio = selectedItem.height / selectedItem.width;
                        patchCommit({ width: newW, height: Math.max(20, Math.round(newW * ratio)) });
                      } else {
                        patchCommit({ width: newW });
                      }
                    }}
                    className="mt-0.5 w-full border-2 border-black rounded px-2 py-1 text-xs font-bold disabled:opacity-50"
                  />
                </label>
                <label className="text-[11px] font-bold">
                  H (px)
                  <input
                    type="number"
                    min={20}
                    disabled={selectedItem.locked}
                    value={Math.round(selectedItem.height || 100)}
                    onChange={(e) => {
                      const newH = Math.max(20, Number(e.target.value) || 20);
                      if (selectedItem.aspectLocked && selectedItem.height > 0) {
                        const ratio = selectedItem.width / selectedItem.height;
                        patchCommit({ height: newH, width: Math.max(20, Math.round(newH * ratio)) });
                      } else {
                        patchCommit({ height: newH });
                      }
                    }}
                    className="mt-0.5 w-full border-2 border-black rounded px-2 py-1 text-xs font-bold disabled:opacity-50"
                  />
                </label>
              </div>

              {/* Nudge Pad */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-bold text-black/70 mr-1">Nudge:</span>
                  {[1, 5, 10, 25].map((step) => (
                    <button
                      key={step}
                      type="button"
                      onClick={() => setNudgeStep(step)}
                      className={`px-1.5 py-0.5 text-[10px] font-bold border border-black rounded ${
                        nudgeStep === step ? 'bg-[#f5d34e]' : 'bg-white'
                      }`}
                    >
                      {step}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" disabled={selectedItem.locked} onClick={() => nudge(-nudgeStep, 0)} className="px-1.5 py-0.5 border border-black rounded text-xs font-bold bg-white hover:bg-gray-100 disabled:opacity-40">←</button>
                  <button type="button" disabled={selectedItem.locked} onClick={() => nudge(0, -nudgeStep)} className="px-1.5 py-0.5 border border-black rounded text-xs font-bold bg-white hover:bg-gray-100 disabled:opacity-40">↑</button>
                  <button type="button" disabled={selectedItem.locked} onClick={() => nudge(0, nudgeStep)} className="px-1.5 py-0.5 border border-black rounded text-xs font-bold bg-white hover:bg-gray-100 disabled:opacity-40">↓</button>
                  <button type="button" disabled={selectedItem.locked} onClick={() => nudge(nudgeStep, 0)} className="px-1.5 py-0.5 border border-black rounded text-xs font-bold bg-white hover:bg-gray-100 disabled:opacity-40">→</button>
                </div>
              </div>

              {/* Align to Slide */}
              <div className="grid grid-cols-6 gap-1 pt-1">
                {[
                  { id: 'left', label: 'L' },
                  { id: 'center', label: 'CH' },
                  { id: 'right', label: 'R' },
                  { id: 'top', label: 'T' },
                  { id: 'middle', label: 'CV' },
                  { id: 'bottom', label: 'B' },
                ].map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    disabled={selectedItem.locked}
                    onClick={() => onAlignItem(selectedItem.id, a.id)}
                    title={`Align ${a.id} to slide`}
                    className="py-1 border border-black rounded text-[10px] font-black bg-white hover:bg-[#f5d34e] disabled:opacity-40"
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Rotation & Opacity */}
            <div className="border-t-2 border-black pt-3 space-y-2.5">
              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span>Rotation</span>
                  <div className="flex items-center gap-1">
                    <span>{selectedItem.rotation || 0}°</span>
                    <button
                      type="button"
                      disabled={selectedItem.locked}
                      onClick={() => patchCommit({ rotation: 0 })}
                      title="Reset rotation"
                      className="p-0.5 border border-black rounded bg-white hover:bg-gray-100"
                    >
                      <FiRotateCcw className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  disabled={selectedItem.locked}
                  value={selectedItem.rotation || 0}
                  onChange={(e) => patchLive({ rotation: Number(e.target.value) })}
                  onMouseUp={onCommitHistory}
                  onTouchEnd={onCommitHistory}
                  className="w-full accent-black cursor-pointer"
                />
                <div className="grid grid-cols-3 gap-1 mt-1">
                  {[-90, 0, 90].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      disabled={selectedItem.locked}
                      onClick={() => patchCommit({ rotation: deg })}
                      className="py-0.5 border border-black rounded text-[10px] font-bold bg-white hover:bg-gray-100"
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span>Opacity</span>
                  <span>{selectedItem.opacity ?? 100}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={selectedItem.opacity ?? 100}
                  onChange={(e) => patchLive({ opacity: Number(e.target.value) })}
                  onMouseUp={onCommitHistory}
                  onTouchEnd={onCommitHistory}
                  className="w-full accent-black cursor-pointer"
                />
              </div>
            </div>

            {/* Frame & Border */}
            <div className="border-t-2 border-black pt-3 space-y-2.5">
              <h3 className="text-xs font-black uppercase tracking-wider">Frame & Shadow</h3>
              <div>
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span>Corner Radius</span>
                  <span>{selectedItem.borderRadius || 0}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  value={selectedItem.borderRadius || 0}
                  onChange={(e) => patchLive({ borderRadius: Number(e.target.value) })}
                  onMouseUp={onCommitHistory}
                  onTouchEnd={onCommitHistory}
                  className="w-full accent-black cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span>Border</span>
                    <span>{selectedItem.borderWidth ?? 2}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={selectedItem.borderWidth ?? 2}
                    onChange={(e) => patchLive({ borderWidth: Number(e.target.value) })}
                    onMouseUp={onCommitHistory}
                    onTouchEnd={onCommitHistory}
                    className="w-full accent-black cursor-pointer"
                  />
                </div>
                <input
                  type="color"
                  value={selectedItem.borderColor || '#000000'}
                  onChange={(e) => patchCommit({ borderColor: e.target.value })}
                  title="Border color"
                  className="w-8 h-8 border-2 border-black rounded cursor-pointer p-0 shrink-0"
                />
              </div>

              <div className="grid grid-cols-3 gap-1">
                {[
                  { id: 'hard', label: 'Hard Shadow' },
                  { id: 'soft', label: 'Soft' },
                  { id: 'none', label: 'Flat' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => patchCommit({ shadowStyle: s.id })}
                    className={`py-1 border-2 border-black rounded text-[10px] font-bold ${
                      (selectedItem.shadowStyle || 'hard') === s.id ? 'bg-[#f5d34e]' : 'bg-white'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Image Specific Controls */}
            {selectedItem.type === 'image' && (
              <div className="border-t-2 border-black pt-3 space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider">Image Adjustments</h3>
                <div className="grid grid-cols-3 gap-1">
                  {['cover', 'contain', 'fill'].map((fit) => (
                    <button
                      key={fit}
                      type="button"
                      onClick={() => patchCommit({ objectFit: fit })}
                      className={`py-1 border-2 border-black rounded text-[11px] font-bold capitalize ${
                        (selectedItem.objectFit || 'cover') === fit ? 'bg-[#f5d34e]' : 'bg-white'
                      }`}
                    >
                      {fit}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => patchCommit({ flipX: !selectedItem.flipX })}
                    className={`py-1.5 border-2 border-black rounded text-xs font-bold ${
                      selectedItem.flipX ? 'bg-[#f5d34e]' : 'bg-white'
                    }`}
                  >
                    Flip Horizontal
                  </button>
                  <button
                    type="button"
                    onClick={() => patchCommit({ flipY: !selectedItem.flipY })}
                    className={`py-1.5 border-2 border-black rounded text-xs font-bold ${
                      selectedItem.flipY ? 'bg-[#f5d34e]' : 'bg-white'
                    }`}
                  >
                    Flip Vertical
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onReplaceImage(selectedItem.id)}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 border-2 border-black rounded text-xs font-bold bg-white hover:bg-gray-50"
                >
                  <FiRefreshCw className="w-3.5 h-3.5" />
                  Replace Image
                </button>
              </div>
            )}

            {/* Text Specific Controls */}
            {selectedItem.type === 'text' && (
              <div className="border-t-2 border-black pt-3 space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider">Text Controls</h3>
                <textarea
                  rows={3}
                  value={selectedItem.text_content || ''}
                  onChange={(e) => patchLive({ text_content: e.target.value })}
                  onBlur={onCommitHistory}
                  className="w-full border-2 border-black rounded p-2 text-xs font-medium resize-none"
                />

                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span>Font Size</span>
                    <span>{selectedItem.font_size || 24}px</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={140}
                    value={selectedItem.font_size || 24}
                    onChange={(e) => patchLive({ font_size: Number(e.target.value) })}
                    onMouseUp={onCommitHistory}
                    onTouchEnd={onCommitHistory}
                    className="w-full accent-black cursor-pointer"
                  />
                </div>

                {/* Style Buttons */}
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() =>
                      patchCommit({ fontWeight: selectedItem.fontWeight === 'bold' ? 'normal' : 'bold' })
                    }
                    className={`px-2.5 py-1 border-2 border-black rounded text-xs font-black ${
                      selectedItem.fontWeight === 'bold' ? 'bg-[#f5d34e]' : 'bg-white'
                    }`}
                  >
                    B
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      patchCommit({ fontStyle: selectedItem.fontStyle === 'italic' ? 'normal' : 'italic' })
                    }
                    className={`px-2.5 py-1 border-2 border-black rounded text-xs italic font-bold ${
                      selectedItem.fontStyle === 'italic' ? 'bg-[#f5d34e]' : 'bg-white'
                    }`}
                  >
                    I
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      patchCommit({
                        textDecoration: selectedItem.textDecoration === 'underline' ? 'none' : 'underline',
                      })
                    }
                    className={`px-2.5 py-1 border-2 border-black rounded text-xs underline font-bold ${
                      selectedItem.textDecoration === 'underline' ? 'bg-[#f5d34e]' : 'bg-white'
                    }`}
                  >
                    U
                  </button>
                  <div className="flex ml-auto border-2 border-black rounded overflow-hidden">
                    {[
                      { id: 'left', icon: FiAlignLeft },
                      { id: 'center', icon: FiAlignCenter },
                      { id: 'right', icon: FiAlignRight },
                    ].map(({ id, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => patchCommit({ textAlign: id })}
                        className={`p-1.5 ${
                          (selectedItem.textAlign || 'center') === id ? 'bg-[#f5d34e]' : 'bg-white'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {['sans', 'serif', 'mono'].map((fam) => (
                    <button
                      key={fam}
                      type="button"
                      onClick={() => patchCommit({ fontFamily: fam })}
                      className={`py-1 border-2 border-black rounded text-[11px] font-bold capitalize ${
                        (selectedItem.fontFamily || 'sans') === fam ? 'bg-[#f5d34e]' : 'bg-white'
                      }`}
                    >
                      {fam}
                    </button>
                  ))}
                </div>

                <div>
                  <span className="block text-[11px] font-bold mb-1">Text Color</span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {TEXT_SWATCHES.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => patchCommit({ font_color: color })}
                        className={`w-5 h-5 rounded border border-black ${
                          selectedItem.font_color === color ? 'ring-2 ring-black ring-offset-1' : ''
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                    <input
                      type="color"
                      value={selectedItem.font_color || '#000000'}
                      onChange={(e) => patchCommit({ font_color: e.target.value })}
                      className="w-6 h-5 border border-black rounded cursor-pointer p-0"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold">Box Fill</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        patchCommit({
                          bgColor: selectedItem.bgColor === 'transparent' ? '#ffffff' : 'transparent',
                        })
                      }
                      className={`px-2 py-0.5 border border-black rounded text-[10px] font-bold ${
                        selectedItem.bgColor === 'transparent' ? 'bg-[#f5d34e]' : 'bg-white'
                      }`}
                    >
                      {selectedItem.bgColor === 'transparent' ? 'Transparent ✓' : 'Make Transparent'}
                    </button>
                    <input
                      type="color"
                      value={
                        selectedItem.bgColor && selectedItem.bgColor !== 'transparent'
                          ? selectedItem.bgColor
                          : '#ffffff'
                      }
                      onChange={(e) => patchCommit({ bgColor: e.target.value })}
                      className="w-7 h-6 border border-black rounded cursor-pointer p-0"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Layer Z-Order */}
            <div className="border-t-2 border-black pt-3">
              <h3 className="text-xs font-black uppercase tracking-wider mb-2">Layer Order</h3>
              <div className="grid grid-cols-4 gap-1">
                <button
                  type="button"
                  onClick={() => onReorderLayer(selectedItem.id, 'front')}
                  title="Bring to Front"
                  className="flex items-center justify-center gap-1 py-1.5 border-2 border-black rounded text-[10px] font-bold bg-white hover:bg-[#f5d34e]"
                >
                  <FiChevronsUp className="w-3.5 h-3.5" /> Front
                </button>
                <button
                  type="button"
                  onClick={() => onReorderLayer(selectedItem.id, 'forward')}
                  title="Bring Forward"
                  className="flex items-center justify-center gap-1 py-1.5 border-2 border-black rounded text-[10px] font-bold bg-white hover:bg-[#f5d34e]"
                >
                  <FiArrowUp className="w-3.5 h-3.5" /> Up
                </button>
                <button
                  type="button"
                  onClick={() => onReorderLayer(selectedItem.id, 'backward')}
                  title="Send Backward"
                  className="flex items-center justify-center gap-1 py-1.5 border-2 border-black rounded text-[10px] font-bold bg-white hover:bg-[#f5d34e]"
                >
                  <FiArrowDown className="w-3.5 h-3.5" /> Down
                </button>
                <button
                  type="button"
                  onClick={() => onReorderLayer(selectedItem.id, 'back')}
                  title="Send to Back"
                  className="flex items-center justify-center gap-1 py-1.5 border-2 border-black rounded text-[10px] font-bold bg-white hover:bg-[#f5d34e]"
                >
                  <FiChevronsDown className="w-3.5 h-3.5" /> Back
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
