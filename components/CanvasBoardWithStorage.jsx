'use client';

import React, { useState, useRef } from 'react';
import { CanvasItem } from './CanvasItem';
import { useCanvasBoard } from '@/hooks/useCanvasBoard';
import { uploadCanvasImage } from '@/lib/canvasStorage';

export function CanvasBoardWithStorage({ userId }) {
  const {
    items,
    loading,
    addItem,
    updateItem,
    deleteItem,
    bringToFront,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useCanvasBoard(userId);

  const [selectedId, setSelectedId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !userId) return;

    setUploading(true);
    try {
      const publicUrl = await uploadCanvasImage(file, userId);
      addItem(publicUrl);
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Failed to upload image. Using local preview instead.');
      // Fallback to base64
      const reader = new FileReader();
      reader.onload = (e) => {
        const src = e.target?.result;
        if (src) addItem(src);
      };
      reader.readAsDataURL(file);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const handleBoardClick = () => {
    setSelectedId(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center w-full h-screen bg-gray-900">
        <div className="text-white text-lg">Loading canvas...</div>
      </div>
    );
  }

  return (
    <div className="w-full h-screen bg-gradient-to-br from-gray-900 to-black overflow-hidden flex flex-col">
      {/* Toolbar */}
      <div className="bg-gray-800 border-b border-gray-700 p-4 flex items-center gap-4 shadow-lg">
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          {uploading ? 'Uploading...' : '+ Upload Image'}
        </button>

        <button
          onClick={undo}
          disabled={!canUndo}
          className="bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-3 py-2 rounded-lg transition-colors"
          title="Undo"
        >
          ↶
        </button>

        <button
          onClick={redo}
          disabled={!canRedo}
          className="bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-3 py-2 rounded-lg transition-colors"
          title="Redo"
        >
          ↷
        </button>

        <div className="ml-auto text-gray-300 text-sm">
          {items.length} items
        </div>
      </div>

      {/* Canvas Area */}
      <div
        className="flex-1 overflow-auto cursor-default"
        onClick={handleBoardClick}
      >
        <div className="relative min-h-full min-w-full">
          {items.map((item) => (
            <CanvasItem
              key={item.id}
              item={item}
              isSelected={selectedId === item.id}
              onSelect={setSelectedId}
              onUpdate={updateItem}
              onDelete={deleteItem}
              onBringToFront={bringToFront}
            />
          ))}

          {items.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="text-gray-500 text-xl mb-4">
                  No images yet. Upload one to get started.
                </p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                >
                  Upload Your First Image
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileUpload}
        className="hidden"
      />
    </div>
  );
}
