'use client';

import React, { useState, useRef, useEffect } from 'react';
import { CanvasItem } from './CanvasItem';
import { useCanvasBoard } from '@/hooks/useCanvasBoard';
import { FiUploadCloud, FiRotateCcw, FiRotateCw, FiType, FiAlertCircle, FiCheck, FiSave, FiLoader } from 'react-icons/fi';
import { uploadCanvasImage, validateCanvasImage, compressImage } from '@/lib/canvasStorage';

export function CanvasBoard({ userId }) {
  const {
    items,
    loading,
    error: globalError,
    clearError,
    isSaving,
    lastSaved,
    saveAll,
    addItem,
    addTextItem,
    updateItem,
    deleteItem,
    bringToFront,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useCanvasBoard(userId);

  const [selectedId, setSelectedId] = useState(null);
  const [showTextModal, setShowTextModal] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [fontSize, setFontSize] = useState(24);
  const [fontColor, setFontColor] = useState('#000000');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const fileInputRef = useRef(null);

  // Auto-save on tab visibility change and page unload
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        saveAll();
      }
    };

    const handleBeforeUnload = (e) => {
      saveAll();
      if (isSaving) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [saveAll, isSaving]);

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !userId) return;

    setUploadError(null);
    setUploadSuccess(false);
    setUploading(true);

    try {
      // Validate file
      const validation = await validateCanvasImage(file);
      if (!validation.isValid) {
        throw new Error(validation.errors.join(', '));
      }

      // Compress image
      let fileToUpload = file;
      try {
        fileToUpload = await compressImage(file);
      } catch (err) {
        console.warn('Compression failed, using original:', err);
      }

      // Upload to Supabase
      const uploadResult = await uploadCanvasImage(fileToUpload, userId);

      // Add to canvas
      await addItem(uploadResult.url);
      setUploadSuccess(true);
      setTimeout(() => setUploadSuccess(false), 3000);
    } catch (err) {
      const errorMessage = err.message || 'Failed to upload image';
      setUploadError(errorMessage);
      console.error('Upload error:', err);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const handleAddText = async () => {
    if (!textInput.trim()) {
      setUploadError('Text cannot be empty');
      return;
    }

    try {
      setUploadError(null);
      await addTextItem(textInput, fontSize, fontColor);
      setTextInput('');
      setFontSize(24);
      setFontColor('#000000');
      setShowTextModal(false);
      setUploadSuccess(true);
      setTimeout(() => setUploadSuccess(false), 3000);
    } catch (err) {
      setUploadError(err.message || 'Failed to add text');
    }
  };

  const handleBoardClick = () => {
    setSelectedId(null);
  };

  if (loading) {
    return (
      <div className="w-full bg-white border-2 border-black rounded-lg p-8 shadow-[6px_6px_0px_#000]">
        <div className="text-black font-medium text-center">Loading canvas...</div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Error Banner */}
      {(globalError || uploadError) && (
        <div className="bg-red-100 border-2 border-red-500 rounded-lg p-4 flex items-start gap-3 shadow-[3px_3px_0px_#000]">
          <FiAlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-red-800 font-medium">{globalError || uploadError}</p>
          </div>
          <button
            onClick={() => {
              clearError();
              setUploadError(null);
            }}
            className="text-red-600 hover:text-red-800 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Success Banner */}
      {uploadSuccess && (
        <div className="bg-green-100 border-2 border-green-500 rounded-lg p-4 flex items-start gap-3 shadow-[3px_3px_0px_#000]">
          <FiCheck className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          <p className="text-green-800 font-medium">Item added successfully!</p>
        </div>
      )}

      {/* Toolbar */}
      <div className="bg-white border-2 border-black p-4 flex items-center gap-3 shadow-[6px_6px_0px_#000] rounded-lg flex-wrap">
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-2 bg-[#f5d34e] hover:bg-[#efc932] disabled:opacity-50 disabled:cursor-not-allowed text-black border-2 border-black px-4 py-2 rounded-lg font-bold transition-all active:translate-x-0.5 active:translate-y-0.5 active:shadow-[3px_3px_0px_#000]"
        >
          <FiUploadCloud className="w-4 h-4" />
          {uploading ? 'Uploading...' : 'Image'}
        </button>

        <button
          onClick={() => setShowTextModal(true)}
          disabled={uploading}
          className="flex items-center gap-2 bg-[#f5d34e] hover:bg-[#efc932] disabled:opacity-50 disabled:cursor-not-allowed text-black border-2 border-black px-4 py-2 rounded-lg font-bold transition-all active:translate-x-0.5 active:translate-y-0.5 active:shadow-[3px_3px_0px_#000]"
        >
          <FiType className="w-4 h-4" />
          Text
        </button>

        <button
          onClick={undo}
          disabled={!canUndo}
          className="flex items-center justify-center bg-white hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed text-black border-2 border-black p-2 rounded-lg transition-all active:translate-x-0.5 active:translate-y-0.5 active:shadow-[3px_3px_0px_#000]"
          title="Undo"
        >
          <FiRotateCcw className="w-4 h-4" />
        </button>

        <button
          onClick={redo}
          disabled={!canRedo}
          className="flex items-center justify-center bg-white hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed text-black border-2 border-black p-2 rounded-lg transition-all active:translate-x-0.5 active:translate-y-0.5 active:shadow-[3px_3px_0px_#000]"
          title="Redo"
        >
          <FiRotateCw className="w-4 h-4" />
        </button>

        <button
          onClick={saveAll}
          disabled={isSaving}
          className="flex items-center gap-2 bg-[#f5d34e] hover:bg-[#efc932] disabled:opacity-50 disabled:cursor-not-allowed text-black border-2 border-black px-3 py-2 rounded-lg font-bold transition-all active:translate-x-0.5 active:translate-y-0.5 active:shadow-[3px_3px_0px_#000]"
          title="Save all changes"
        >
          {isSaving ? (
            <>
              <FiLoader className="w-4 h-4 animate-spin" />
              <span className="text-sm">Saving...</span>
            </>
          ) : (
            <>
              <FiSave className="w-4 h-4" />
              <span className="text-sm">Save</span>
            </>
          )}
        </button>

        <div className="ml-auto">
          {lastSaved ? (
            <div className="text-black text-xs font-medium border-2 border-black px-3 py-2 rounded-lg bg-white text-center">
              <div>Saved ✓</div>
              <div className="text-gray-600">
                {lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          ) : (
            <div className="text-black text-xs font-medium border-2 border-black px-3 py-2 rounded-lg bg-white">
              Not saved yet
            </div>
          )}
        </div>

        <div className="text-black text-sm font-medium border-2 border-black px-3 py-2 rounded-lg bg-white">
          {items.length} {items.length === 1 ? 'item' : 'items'}
        </div>
      </div>

      {/* Canvas Area */}
      <div
        className="relative w-full min-h-[1000px] bg-white border-2 border-black rounded-lg overflow-hidden shadow-[6px_6px_0px_#000] cursor-default"
        onClick={handleBoardClick}
      >
        <div className="absolute inset-0">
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
                <p className="text-black text-base font-medium mb-4">
                  No items yet. Upload an image or add text to get started.
                </p>
                <div className="flex gap-3 justify-center flex-wrap">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="bg-[#f5d34e] hover:bg-[#efc932] disabled:opacity-50 text-black border-2 border-black px-6 py-2 rounded-lg font-bold transition-all active:translate-x-0.5 active:translate-y-0.5 active:shadow-[3px_3px_0px_#000]"
                  >
                    Upload Image
                  </button>
                  <button
                    onClick={() => setShowTextModal(true)}
                    className="bg-[#f5d34e] hover:bg-[#efc932] text-black border-2 border-black px-6 py-2 rounded-lg font-bold transition-all active:translate-x-0.5 active:translate-y-0.5 active:shadow-[3px_3px_0px_#000]"
                  >
                    Add Text
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Text Modal */}
      {showTextModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white border-2 border-black rounded-lg shadow-[6px_6px_0px_#000] p-6 max-w-md w-full">
            <h2 className="text-black font-bold text-lg mb-4">Add Text</h2>

            <div className="mb-4">
              <label className="block text-black font-medium mb-2">Text Content</label>
              <textarea
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Enter your text..."
                className="w-full border-2 border-black p-2 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black"
                rows={4}
                maxLength={500}
              />
              <p className="text-gray-600 text-xs mt-1">{textInput.length}/500</p>
            </div>

            <div className="mb-4">
              <label className="block text-black font-medium mb-2">Font Size: {fontSize}px</label>
              <input
                type="range"
                min="12"
                max="72"
                value={fontSize}
                onChange={(e) => setFontSize(parseInt(e.target.value))}
                className="w-full h-2 border-2 border-black rounded-lg cursor-pointer"
              />
            </div>

            <div className="mb-4">
              <label className="block text-black font-medium mb-2">Color</label>
              <input
                type="color"
                value={fontColor}
                onChange={(e) => setFontColor(e.target.value)}
                className="w-full h-10 border-2 border-black rounded-lg cursor-pointer"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleAddText}
                disabled={!textInput.trim()}
                className="flex-1 bg-[#f5d34e] hover:bg-[#efc932] disabled:opacity-50 disabled:cursor-not-allowed text-black border-2 border-black px-4 py-2 rounded-lg font-bold transition-all active:translate-x-0.5 active:translate-y-0.5 active:shadow-[3px_3px_0px_#000]"
              >
                Add
              </button>
              <button
                onClick={() => {
                  setShowTextModal(false);
                  setTextInput('');
                  setFontSize(24);
                  setFontColor('#000000');
                }}
                className="flex-1 bg-white hover:bg-gray-50 text-black border-2 border-black px-4 py-2 rounded-lg font-bold transition-all active:translate-x-0.5 active:translate-y-0.5 active:shadow-[3px_3px_0px_#000]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileUpload}
        disabled={uploading}
        className="hidden"
      />
    </div>
  );
}
