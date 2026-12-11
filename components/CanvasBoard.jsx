'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { CanvasItem } from './CanvasItem';
import { CanvasInspector } from './CanvasInspector';
import { useCanvasBoard } from '@/hooks/useCanvasBoard';
import { uploadCanvasImage, validateCanvasImage, compressImage } from '@/lib/canvasStorage';
import { exportSlideToPng } from '@/lib/canvasExport';
import {
  FiUploadCloud,
  FiRotateCcw,
  FiRotateCw,
  FiType,
  FiAlertCircle,
  FiCheck,
  FiSave,
  FiLoader,
  FiZoomIn,
  FiZoomOut,
  FiMaximize,
  FiGrid,
  FiMove,
  FiSliders,
  FiDownload,
  FiSidebar,
  FiCrosshair,
} from 'react-icons/fi';

const DEFAULT_BOARD_SETTINGS = {
  width: 1200,
  height: 900,
  background: '#ffffff',
  showGrid: true,
  showFrameGuide: false,
  snapEnabled: false,
  snapStep: 10,
  dragAxis: 'both',
  globalLockAspect: false,
  smartGuides: true,
  zoom: 1,
  panX: 80,
  panY: 80,
};

function getBoardStorageKey(userId) {
  return `canvas_board_settings_${userId}`;
}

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
    duplicateItem,
    deleteItem,
    bringToFront,
    reorderLayer,
    alignItem,
    commitHistorySnapshot,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useCanvasBoard(userId);

  const [selectedId, setSelectedId] = useState(null);
  const [boardSettings, setBoardSettings] = useState(() => {
    if (typeof window !== 'undefined' && userId) {
      try {
        const raw = window.localStorage.getItem(getBoardStorageKey(userId));
        if (raw) {
          return { ...DEFAULT_BOARD_SETTINGS, ...JSON.parse(raw) };
        }
      } catch {
        // Ignore invalid stored settings
      }
    }
    return DEFAULT_BOARD_SETTINGS;
  });
  const [showInspector, setShowInspector] = useState(true);
  const [panToolActive, setPanToolActive] = useState(false);
  const [spacePanActive, setSpacePanActive] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [guides, setGuides] = useState([]);

  const [showTextModal, setShowTextModal] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [fontSize, setFontSize] = useState(28);
  const [fontColor, setFontColor] = useState('#000000');

  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [bannerSuccess, setBannerSuccess] = useState('');
  const [uploadError, setUploadError] = useState(null);
  const [isFileDraggingOver, setIsFileDraggingOver] = useState(false);

  const fileInputRef = useRef(null);
  const replaceTargetIdRef = useRef(null);
  const viewportRef = useRef(null);
  const panStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const latestItemsRef = useRef(items);
  const boardSettingsRef = useRef(boardSettings);

  useEffect(() => {
    latestItemsRef.current = items;
  }, [items]);

  useEffect(() => {
    boardSettingsRef.current = boardSettings;
  }, [boardSettings]);

  // Load persisted infinite canvas camera & control settings
  useEffect(() => {
    if (!userId || typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(getBoardStorageKey(userId));
      if (raw) {
        const parsed = JSON.parse(raw);
        setBoardSettings((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // Ignore invalid stored settings
    }
  }, [userId]);

  const updateBoardSettings = useCallback(
    (patch) => {
      setBoardSettings((prev) => {
        const next = typeof patch === 'function' ? { ...prev, ...patch(prev) } : { ...prev, ...patch };
        if (userId && typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(getBoardStorageKey(userId), JSON.stringify(next));
          } catch {
            // Ignore storage quota errors
          }
        }
        return next;
      });
    },
    [userId]
  );

  const showToast = useCallback((message) => {
    setBannerSuccess(message);
    setTimeout(() => setBannerSuccess(''), 2500);
  }, []);

  // Auto-save on tab visibility change and page unload
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) saveAll();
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

  // Non-passive wheel listener for smooth infinite panning & cursor-anchored zooming
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;

    const onWheel = (e) => {
      e.preventDefault();
      const cur = boardSettingsRef.current;

      if (e.ctrlKey || e.metaKey) {
        const rect = vp.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const factor = e.deltaY > 0 ? 0.92 : 1.08;
        const nextZoom = Math.max(0.15, Math.min(3, Math.round(cur.zoom * factor * 100) / 100));

        const worldX = (mx - cur.panX) / cur.zoom;
        const worldY = (my - cur.panY) / cur.zoom;
        const nextPanX = Math.round(mx - worldX * nextZoom);
        const nextPanY = Math.round(my - worldY * nextZoom);

        updateBoardSettings({ zoom: nextZoom, panX: nextPanX, panY: nextPanY });
      } else {
        updateBoardSettings({
          panX: Math.round(cur.panX - e.deltaX),
          panY: Math.round(cur.panY - e.deltaY),
        });
      }
    };

    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [loading, updateBoardSettings]);

  const zoomAtViewportCenter = useCallback(
    (nextZoomRaw) => {
      const vp = viewportRef.current;
      const cur = boardSettingsRef.current;
      const nextZoom = Math.max(0.15, Math.min(3, Math.round(nextZoomRaw * 100) / 100));
      if (!vp) {
        updateBoardSettings({ zoom: nextZoom });
        return;
      }
      const cx = vp.clientWidth / 2;
      const cy = vp.clientHeight / 2;
      const worldX = (cx - cur.panX) / cur.zoom;
      const worldY = (cy - cur.panY) / cur.zoom;
      updateBoardSettings({
        zoom: nextZoom,
        panX: Math.round(cx - worldX * nextZoom),
        panY: Math.round(cy - worldY * nextZoom),
      });
    },
    [updateBoardSettings]
  );

  const resetCameraToOrigin = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) {
      updateBoardSettings({ panX: 80, panY: 80, zoom: 1 });
      return;
    }
    updateBoardSettings({
      panX: Math.round(vp.clientWidth / 2 - 400),
      panY: Math.round(vp.clientHeight / 2 - 300),
      zoom: 1,
    });
  }, [updateBoardSettings]);

  const fitAllItemsToView = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const list = latestItemsRef.current;
    if (list.length === 0) {
      resetCameraToOrigin();
      return;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    list.forEach((item) => {
      minX = Math.min(minX, item.x || 0);
      minY = Math.min(minY, item.y || 0);
      maxX = Math.max(maxX, (item.x || 0) + (item.width || 100));
      maxY = Math.max(maxY, (item.y || 0) + (item.height || 100));
    });

    const contentW = Math.max(200, maxX - minX);
    const contentH = Math.max(200, maxY - minY);
    const pad = 80;
    const availW = Math.max(240, vp.clientWidth - pad * 2);
    const availH = Math.max(240, vp.clientHeight - pad * 2);
    const nextZoom = Math.max(
      0.15,
      Math.min(1.5, Math.round(Math.min(availW / contentW, availH / contentH) * 100) / 100)
    );

    const centerX = minX + contentW / 2;
    const centerY = minY + contentH / 2;
    const panX = Math.round(vp.clientWidth / 2 - centerX * nextZoom);
    const panY = Math.round(vp.clientHeight / 2 - centerY * nextZoom);

    updateBoardSettings({ zoom: nextZoom, panX, panY });
  }, [resetCameraToOrigin, updateBoardSettings]);

  // Keyboard shortcuts
  useEffect(() => {
    const isTypingTarget = (target) => {
      if (!target) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (e) => {
      if (e.code === 'Space' && !isTypingTarget(e.target)) {
        e.preventDefault();
        setSpacePanActive(true);
        return;
      }

      if (isTypingTarget(e.target)) return;

      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveAll();
        return;
      }
      if (mod && e.key.toLowerCase() === 'd' && selectedId) {
        e.preventDefault();
        duplicateItem(selectedId).then((created) => {
          if (created) setSelectedId(created.id);
        });
        return;
      }

      if (e.key === 'Escape') {
        setSelectedId(null);
        return;
      }

      if (!selectedId) return;
      const active = latestItemsRef.current.find((i) => i.id === selectedId);
      if (!active) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteItem(selectedId);
        setSelectedId(null);
        return;
      }

      if (active.locked) return;

      const cur = boardSettingsRef.current;
      const step = e.shiftKey
        ? Math.max(10, cur.snapEnabled ? cur.snapStep * 2 : 10)
        : cur.snapEnabled
        ? cur.snapStep
        : 1;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        updateItem(active.id, { x: (active.x || 0) - step });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        updateItem(active.id, { x: (active.x || 0) + step });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        updateItem(active.id, { y: (active.y || 0) - step });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        updateItem(active.id, { y: (active.y || 0) + step });
      }
    };

    const onKeyUp = (e) => {
      if (e.code === 'Space') {
        setSpacePanActive(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [selectedId, undo, redo, saveAll, duplicateItem, deleteItem, updateItem]);

  const getViewportWorldCenter = useCallback(() => {
    const vp = viewportRef.current;
    const cur = boardSettingsRef.current;
    const vw = vp ? vp.clientWidth : 1000;
    const vh = vp ? vp.clientHeight : 700;
    return {
      x: Math.round((vw / 2 - cur.panX) / cur.zoom),
      y: Math.round((vh / 2 - cur.panY) / cur.zoom),
    };
  }, []);

  const uploadAndInsertOrReplace = useCallback(
    async (file, dropPosition = null) => {
      if (!file || !userId) return;
      setUploadError(null);
      setUploading(true);

      try {
        const validation = await validateCanvasImage(file);
        if (!validation.isValid) {
          throw new Error(validation.errors.join(', '));
        }

        let fileToUpload = file;
        try {
          fileToUpload = await compressImage(file);
        } catch (err) {
          console.warn('Compression failed, using original:', err);
        }

        const uploadResult = await uploadCanvasImage(fileToUpload, userId);

        if (replaceTargetIdRef.current) {
          const targetId = replaceTargetIdRef.current;
          replaceTargetIdRef.current = null;
          updateItem(targetId, { src: uploadResult.url });
          showToast('Image replaced!');
        } else {
          const center = getViewportWorldCenter();
          const x = dropPosition ? dropPosition.x : center.x - 150;
          const y = dropPosition ? dropPosition.y : center.y - 150;
          const created = await addItem(uploadResult.url, x, y, 300, 300);
          if (created) setSelectedId(created.id);
          showToast('Image added to canvas!');
        }
      } catch (err) {
        replaceTargetIdRef.current = null;
        setUploadError(err.message || 'Failed to upload image');
        console.error('Upload error:', err);
      } finally {
        setUploading(false);
      }
    },
    [userId, addItem, updateItem, getViewportWorldCenter, showToast]
  );

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      await uploadAndInsertOrReplace(file);
    }
  };

  const handleAddText = async () => {
    if (!textInput.trim()) {
      setUploadError('Text cannot be empty');
      return;
    }

    try {
      setUploadError(null);
      const center = getViewportWorldCenter();
      const created = await addTextItem(
        textInput,
        fontSize,
        fontColor,
        center.x - 140,
        center.y - 60,
        280,
        120
      );
      if (created) setSelectedId(created.id);
      setTextInput('');
      setFontSize(28);
      setFontColor('#000000');
      setShowTextModal(false);
      showToast('Text added to canvas!');
    } catch (err) {
      setUploadError(err.message || 'Failed to add text');
    }
  };

  const handleComputeSmartSnap = useCallback((itemId, rawX, rawY, width, height) => {
    const cur = boardSettingsRef.current;
    if (!cur.smartGuides) {
      setGuides((prev) => (prev.length > 0 ? [] : prev));
      return { x: rawX, y: rawY };
    }

    const threshold = 8;
    let nextX = rawX;
    let nextY = rawY;
    const activeGuides = [];

    const cx = rawX + width / 2;
    const cy = rawY + height / 2;

    const xCandidates = [{ itemPos: cx, target: 0, offset: -width / 2, guidePos: 0 }];
    const yCandidates = [{ itemPos: cy, target: 0, offset: -height / 2, guidePos: 0 }];

    if (cur.showFrameGuide) {
      xCandidates.push(
        { itemPos: cx, target: cur.width / 2, offset: -width / 2, guidePos: cur.width / 2 },
        { itemPos: rawX, target: 0, offset: 0, guidePos: 0 },
        { itemPos: rawX + width, target: cur.width, offset: -width, guidePos: cur.width }
      );
      yCandidates.push(
        { itemPos: cy, target: cur.height / 2, offset: -height / 2, guidePos: cur.height / 2 },
        { itemPos: rawY, target: 0, offset: 0, guidePos: 0 },
        { itemPos: rawY + height, target: cur.height, offset: -height, guidePos: cur.height }
      );
    }

    latestItemsRef.current.forEach((other) => {
      if (other.id === itemId) return;
      const ox = other.x || 0;
      const oy = other.y || 0;
      const ow = other.width || 0;
      const oh = other.height || 0;

      xCandidates.push(
        { itemPos: rawX, target: ox, offset: 0, guidePos: ox },
        { itemPos: cx, target: ox + ow / 2, offset: -width / 2, guidePos: ox + ow / 2 },
        { itemPos: rawX + width, target: ox + ow, offset: -width, guidePos: ox + ow }
      );
      yCandidates.push(
        { itemPos: rawY, target: oy, offset: 0, guidePos: oy },
        { itemPos: cy, target: oy + oh / 2, offset: -height / 2, guidePos: oy + oh / 2 },
        { itemPos: rawY + height, target: oy + oh, offset: -height, guidePos: oy + oh }
      );
    });

    let bestDx = threshold + 1;
    let matchedX = null;
    xCandidates.forEach((c) => {
      const d = Math.abs(c.itemPos - c.target);
      if (d < bestDx) {
        bestDx = d;
        matchedX = c;
      }
    });

    if (matchedX) {
      nextX = matchedX.target + matchedX.offset;
      activeGuides.push({ type: 'v', pos: matchedX.guidePos });
    }

    let bestDy = threshold + 1;
    let matchedY = null;
    yCandidates.forEach((c) => {
      const d = Math.abs(c.itemPos - c.target);
      if (d < bestDy) {
        bestDy = d;
        matchedY = c;
      }
    });

    if (matchedY) {
      nextY = matchedY.target + matchedY.offset;
      activeGuides.push({ type: 'h', pos: matchedY.guidePos });
    }

    setGuides(activeGuides);
    return { x: nextX, y: nextY };
  }, []);

  const handleClearGuides = useCallback(() => {
    setGuides([]);
  }, []);

  const panEnabled = panToolActive || spacePanActive;

  const handleViewportMouseDown = (e) => {
    const isMiddleClick = e.button === 1;
    if (!panEnabled && !isMiddleClick) return;
    e.preventDefault();
    setIsPanning(true);
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: boardSettings.panX,
      panY: boardSettings.panY,
    };
  };

  const handleViewportMouseMove = (e) => {
    if (!isPanning) return;
    const dx = e.clientX - panStartRef.current.x;
    const dy = e.clientY - panStartRef.current.y;
    updateBoardSettings({
      panX: Math.round(panStartRef.current.panX + dx),
      panY: Math.round(panStartRef.current.panY + dy),
    });
  };

  const handleViewportMouseUp = () => {
    if (isPanning) setIsPanning(false);
  };

  const handleDropOnCanvas = async (e) => {
    e.preventDefault();
    setIsFileDraggingOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (!file || !file.type.startsWith('image/') || !viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const x = Math.round((e.clientX - rect.left - boardSettings.panX) / boardSettings.zoom - 150);
    const y = Math.round((e.clientY - rect.top - boardSettings.panY) / boardSettings.zoom - 150);
    await uploadAndInsertOrReplace(file, { x, y });
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      await exportSlideToPng(items, boardSettings);
      showToast('Canvas exported as PNG!');
    } catch (err) {
      setUploadError(err.message || 'Failed to export PNG');
    } finally {
      setExporting(false);
    }
  };

  const selectedItem = items.find((i) => i.id === selectedId) || null;
  const visualGridSize = Math.max(16, boardSettings.snapStep || 20) * boardSettings.zoom;

  if (loading) {
    return (
      <div className="w-full bg-white border-2 border-black rounded-lg p-8 shadow-[6px_6px_0px_#000]">
        <div className="text-black font-medium text-center">Loading infinite canvas...</div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-3 pt-4">
      {/* Error Banner */}
      {(globalError || uploadError) && (
        <div className="bg-red-100 border-2 border-red-500 rounded-lg p-3 flex items-start gap-3 shadow-[3px_3px_0px_#000]">
          <FiAlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-red-800 text-sm font-bold">{globalError || uploadError}</p>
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
      {bannerSuccess && (
        <div className="bg-green-100 border-2 border-green-500 rounded-lg p-3 flex items-center gap-2 shadow-[3px_3px_0px_#000]">
          <FiCheck className="w-5 h-5 text-green-600 shrink-0" />
          <p className="text-green-800 text-sm font-bold">{bannerSuccess}</p>
        </div>
      )}

      {/* Primary Toolbar */}
      <div className="bg-white border-2 border-black p-3 flex items-center gap-2 shadow-[6px_6px_0px_#000] rounded-lg flex-wrap">
        <button
          onClick={() => {
            replaceTargetIdRef.current = null;
            fileInputRef.current?.click();
          }}
          disabled={uploading}
          className="flex items-center gap-1.5 bg-[#f5d34e] hover:bg-[#efc932] disabled:opacity-50 text-black border-2 border-black px-3.5 py-2 rounded-lg text-sm font-bold transition-all active:translate-y-0.5"
        >
          <FiUploadCloud className="w-4 h-4" />
          {uploading ? 'Uploading...' : 'Image'}
        </button>

        <button
          onClick={() => setShowTextModal(true)}
          disabled={uploading}
          className="flex items-center gap-1.5 bg-[#f5d34e] hover:bg-[#efc932] disabled:opacity-50 text-black border-2 border-black px-3.5 py-2 rounded-lg text-sm font-bold transition-all active:translate-y-0.5"
        >
          <FiType className="w-4 h-4" />
          Text
        </button>

        <div className="h-6 w-0.5 bg-black/20 mx-0.5" />

        <button
          onClick={undo}
          disabled={!canUndo}
          className="flex items-center justify-center bg-white hover:bg-gray-50 disabled:opacity-30 text-black border-2 border-black p-2 rounded-lg"
          title="Undo (Ctrl+Z)"
        >
          <FiRotateCcw className="w-4 h-4" />
        </button>

        <button
          onClick={redo}
          disabled={!canRedo}
          className="flex items-center justify-center bg-white hover:bg-gray-50 disabled:opacity-30 text-black border-2 border-black p-2 rounded-lg"
          title="Redo (Ctrl+Y)"
        >
          <FiRotateCw className="w-4 h-4" />
        </button>

        <button
          onClick={saveAll}
          disabled={isSaving}
          className="flex items-center gap-1.5 bg-[#f5d34e] hover:bg-[#efc932] disabled:opacity-50 text-black border-2 border-black px-3 py-2 rounded-lg text-sm font-bold"
          title="Save all changes (Ctrl+S)"
        >
          {isSaving ? <FiLoader className="w-4 h-4 animate-spin" /> : <FiSave className="w-4 h-4" />}
          <span>{isSaving ? 'Saving...' : 'Save'}</span>
        </button>

        <button
          onClick={handleExport}
          disabled={exporting}
          className="flex items-center gap-1.5 bg-white hover:bg-gray-50 disabled:opacity-50 text-black border-2 border-black px-3 py-2 rounded-lg text-sm font-bold"
          title="Export canvas items as PNG"
        >
          <FiDownload className="w-4 h-4" />
          <span>{exporting ? 'Exporting...' : 'Export'}</span>
        </button>

        {/* Infinite Zoom & Camera Group */}
        <div className="flex items-center gap-1 border-2 border-black rounded-lg px-2 py-1 bg-[#f7f3df]">
          <button
            type="button"
            onClick={() => zoomAtViewportCenter(boardSettings.zoom - 0.15)}
            title="Zoom out"
            className="p-1 hover:bg-white rounded"
          >
            <FiZoomOut className="w-4 h-4" />
          </button>
          <input
            type="range"
            min={15}
            max={300}
            step={5}
            value={Math.round(boardSettings.zoom * 100)}
            onChange={(e) => zoomAtViewportCenter(Number(e.target.value) / 100)}
            className="w-20 accent-black cursor-pointer hidden sm:block"
            title="Infinite canvas zoom"
          />
          <button
            type="button"
            onClick={() => zoomAtViewportCenter(1)}
            title="Reset zoom to 100%"
            className="text-xs font-black px-1.5 py-0.5 hover:bg-white rounded min-w-[46px] text-center"
          >
            {Math.round(boardSettings.zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => zoomAtViewportCenter(boardSettings.zoom + 0.15)}
            title="Zoom in"
            className="p-1 hover:bg-white rounded"
          >
            <FiZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={fitAllItemsToView}
            title="Fit all items into view"
            className="p-1 hover:bg-white rounded text-xs font-bold flex items-center gap-1"
          >
            <FiMaximize className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Fit</span>
          </button>
          <button
            type="button"
            onClick={resetCameraToOrigin}
            title="Jump to origin (0, 0)"
            className="p-1 hover:bg-white rounded text-xs font-bold flex items-center gap-1"
          >
            <FiCrosshair className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setPanToolActive((p) => !p)}
          title="Pan infinite canvas (or hold Space + Drag / Middle-click)"
          className={`flex items-center gap-1.5 border-2 border-black px-3 py-2 rounded-lg text-xs font-bold ${
            panEnabled ? 'bg-[#b9dcff]' : 'bg-white hover:bg-gray-50'
          }`}
        >
          <FiMove className="w-4 h-4" />
          <span>Pan</span>
        </button>

        <div className="ml-auto flex items-center gap-2">
          <div className="text-black text-xs font-bold border-2 border-black px-2.5 py-1.5 rounded-lg bg-white hidden sm:block">
            {lastSaved
              ? `Saved ${lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
              : 'Ready'}
          </div>

          <button
            type="button"
            onClick={() => setShowInspector((prev) => !prev)}
            className={`flex items-center gap-1.5 border-2 border-black px-3 py-2 rounded-lg text-xs font-bold ${
              showInspector ? 'bg-[#f5d34e]' : 'bg-white hover:bg-gray-50'
            }`}
          >
            <FiSidebar className="w-4 h-4" />
            <span>Controls</span>
          </button>
        </div>
      </div>

      {/* Freedom of Adjustment Strip */}
      <div className="bg-white border-2 border-black px-3 py-2.5 flex items-center gap-3 shadow-[4px_4px_0px_#000] rounded-lg flex-wrap text-xs">
        <div className="flex items-center gap-1.5 font-black uppercase tracking-wider text-black">
          <FiSliders className="w-3.5 h-3.5" />
          <span>Adjustment Freedom:</span>
        </div>

        {/* Axis Freedom */}
        <div className="flex border-2 border-black rounded overflow-hidden">
          {[
            { id: 'both', label: 'XY Free' },
            { id: 'x', label: 'X Only' },
            { id: 'y', label: 'Y Only' },
          ].map((axis, idx) => (
            <button
              key={axis.id}
              type="button"
              onClick={() => updateBoardSettings({ dragAxis: axis.id })}
              className={`px-2 py-1 font-bold ${idx > 0 ? 'border-l-2 border-black' : ''} ${
                boardSettings.dragAxis === axis.id ? 'bg-[#b9dcff]' : 'bg-white hover:bg-gray-50'
              }`}
            >
              {axis.label}
            </button>
          ))}
        </div>

        {/* Aspect Resize Freedom */}
        <button
          type="button"
          onClick={() => updateBoardSettings({ globalLockAspect: !boardSettings.globalLockAspect })}
          className={`px-2.5 py-1 border-2 border-black rounded font-bold ${
            boardSettings.globalLockAspect ? 'bg-[#ffd4d4]' : 'bg-white hover:bg-gray-50'
          }`}
          title="Toggle free resize vs locked aspect ratio (or hold Shift)"
        >
          {boardSettings.globalLockAspect ? 'Ratio Locked' : 'Free Resize'}
        </button>

        {/* Infinite Grid & Snap Step Control */}
        <div className="flex items-center gap-2 border-2 border-black rounded px-2.5 py-1 bg-[#f7f3df]">
          <button
            type="button"
            onClick={() => updateBoardSettings({ showGrid: !boardSettings.showGrid })}
            className={`flex items-center gap-1 font-bold px-1.5 py-0.5 rounded border border-black ${
              boardSettings.showGrid ? 'bg-[#f5d34e]' : 'bg-white'
            }`}
          >
            <FiGrid className="w-3 h-3" />
            Grid
          </button>

          <button
            type="button"
            onClick={() => updateBoardSettings({ snapEnabled: !boardSettings.snapEnabled })}
            className={`font-bold px-1.5 py-0.5 rounded border border-black ${
              boardSettings.snapEnabled ? 'bg-[#9fd3b2]' : 'bg-white'
            }`}
          >
            {boardSettings.snapEnabled ? `Snap ${boardSettings.snapStep}px` : 'Smooth 1px'}
          </button>

          <input
            type="range"
            min={2}
            max={50}
            step={2}
            value={boardSettings.snapStep}
            onChange={(e) =>
              updateBoardSettings({ snapStep: Number(e.target.value), snapEnabled: true })
            }
            title="Adjust grid & snap precision step (px)"
            className="w-20 accent-black cursor-pointer"
          />
        </div>

        {/* Smart Guides */}
        <button
          type="button"
          onClick={() => updateBoardSettings({ smartGuides: !boardSettings.smartGuides })}
          className={`px-2.5 py-1 border-2 border-black rounded font-bold ${
            boardSettings.smartGuides ? 'bg-[#9fd3b2]' : 'bg-white hover:bg-gray-50'
          }`}
          title="Show alignment guides while dragging"
        >
          Guides {boardSettings.smartGuides ? 'On' : 'Off'}
        </button>

        {/* Optional Frame Guide Toggle */}
        <button
          type="button"
          onClick={() => updateBoardSettings({ showFrameGuide: !boardSettings.showFrameGuide })}
          className={`px-2.5 py-1 border-2 border-black rounded font-bold ${
            boardSettings.showFrameGuide ? 'bg-[#f5d34e]' : 'bg-white hover:bg-gray-50'
          }`}
          title="Show optional slide frame boundary guide"
        >
          Frame {boardSettings.showFrameGuide ? 'On' : 'Off'}
        </button>

        <span className="ml-auto text-[11px] font-black uppercase tracking-wider text-black/60">
          Infinite Space • {items.length} {items.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {/* Main Workspace: Infinite Viewport + Inspector */}
      <div className="flex flex-col xl:flex-row gap-4 items-start">
        <div
          ref={viewportRef}
          onMouseDown={handleViewportMouseDown}
          onMouseMove={handleViewportMouseMove}
          onMouseUp={handleViewportMouseUp}
          onMouseLeave={handleViewportMouseUp}
          onDragOver={(e) => {
            e.preventDefault();
            setIsFileDraggingOver(true);
          }}
          onDragLeave={() => setIsFileDraggingOver(false)}
          onDrop={handleDropOnCanvas}
          onClick={() => {
            if (!panEnabled) setSelectedId(null);
          }}
          style={{
            backgroundColor: boardSettings.background,
            backgroundImage: boardSettings.showGrid
              ? `linear-gradient(to right, rgba(0,0,0,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.08) 1px, transparent 1px)`
              : 'none',
            backgroundSize: `${visualGridSize}px ${visualGridSize}px`,
            backgroundPosition: `${boardSettings.panX}px ${boardSettings.panY}px`,
            isolation: 'isolate',
          }}
          className={`relative flex-1 w-full h-[78vh] min-h-[560px] border-2 border-black rounded-lg shadow-[6px_6px_0px_#000] overflow-hidden select-none ${
            panEnabled ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
          } ${isFileDraggingOver ? 'ring-4 ring-sky-500' : ''}`}
        >
          {/* Infinite 2D World Layer */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: 0,
              height: 0,
              transform: `translate(${boardSettings.panX}px, ${boardSettings.panY}px) scale(${boardSettings.zoom})`,
              transformOrigin: '0 0',
            }}
          >
            {/* Origin (0,0) subtle marker */}
            <div
              className="pointer-events-none absolute -left-3 -top-3 w-6 h-6 flex items-center justify-center opacity-35"
              aria-hidden="true"
            >
              <div className="absolute w-6 h-[1.5px] bg-black" />
              <div className="absolute h-6 w-[1.5px] bg-black" />
            </div>

            {/* Optional Frame Guide */}
            {boardSettings.showFrameGuide && (
              <div
                className="pointer-events-none absolute left-0 top-0 border-2 border-dashed border-black/40"
                style={{
                  width: `${boardSettings.width}px`,
                  height: `${boardSettings.height}px`,
                }}
              />
            )}

            {/* Infinite Canvas Items */}
            {items.map((item) => (
              <CanvasItem
                key={item.id}
                item={item}
                isSelected={selectedId === item.id}
                onSelect={setSelectedId}
                onUpdate={updateItem}
                onDelete={(id) => {
                  deleteItem(id);
                  if (selectedId === id) setSelectedId(null);
                }}
                onDuplicate={async (id) => {
                  const created = await duplicateItem(id);
                  if (created) setSelectedId(created.id);
                }}
                onBringToFront={bringToFront}
                onCommitHistory={commitHistorySnapshot}
                scale={boardSettings.zoom}
                snapStep={boardSettings.snapStep}
                snapEnabled={boardSettings.snapEnabled}
                freeBounds={true}
                dragAxis={boardSettings.dragAxis}
                globalLockAspect={boardSettings.globalLockAspect}
                panMode={panEnabled}
                onComputeSmartSnap={handleComputeSmartSnap}
                onClearGuides={handleClearGuides}
              />
            ))}

            {/* Smart Alignment Guides */}
            {guides.map((g, idx) =>
              g.type === 'v' ? (
                <div
                  key={`gv-${idx}`}
                  className="pointer-events-none absolute w-[1.5px] bg-sky-500 z-50"
                  style={{ left: `${g.pos}px`, top: '-20000px', height: '40000px' }}
                />
              ) : (
                <div
                  key={`gh-${idx}`}
                  className="pointer-events-none absolute h-[1.5px] bg-sky-500 z-50"
                  style={{ top: `${g.pos}px`, left: '-20000px', width: '40000px' }}
                />
              )
            )}
          </div>

          {/* Empty State Overlay */}
          {items.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
              <div className="pointer-events-auto text-center bg-white/95 border-2 border-black rounded-lg p-6 shadow-[4px_4px_0px_#000]">
                <p className="text-black text-base font-bold mb-1">
                  Infinite Canvas Ready
                </p>
                <p className="text-black/65 text-xs font-medium mb-4">
                  Drop an image anywhere, add text, or pan & zoom infinitely in any direction.
                </p>
                <div className="flex gap-3 justify-center flex-wrap">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      replaceTargetIdRef.current = null;
                      fileInputRef.current?.click();
                    }}
                    disabled={uploading}
                    className="bg-[#f5d34e] hover:bg-[#efc932] disabled:opacity-50 text-black border-2 border-black px-5 py-2 rounded-lg text-sm font-bold"
                  >
                    Upload Image
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowTextModal(true);
                    }}
                    className="bg-[#f5d34e] hover:bg-[#efc932] text-black border-2 border-black px-5 py-2 rounded-lg text-sm font-bold"
                  >
                    Add Text
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Camera Coordinates & Navigation HUD */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-3 left-3 z-40 flex items-center gap-2 bg-white/95 border-2 border-black rounded-lg px-2.5 py-1.5 shadow-[3px_3px_0px_#000] text-[11px] font-bold"
          >
            <span>
              Cam ({Math.round(-boardSettings.panX / boardSettings.zoom)},{' '}
              {Math.round(-boardSettings.panY / boardSettings.zoom)})
            </span>
            <span className="text-black/30">|</span>
            <span>{Math.round(boardSettings.zoom * 100)}%</span>
            <button
              type="button"
              onClick={resetCameraToOrigin}
              className="px-1.5 py-0.5 border border-black rounded bg-[#f7f3df] hover:bg-[#f5d34e]"
            >
              Origin
            </button>
            <button
              type="button"
              onClick={fitAllItemsToView}
              className="px-1.5 py-0.5 border border-black rounded bg-[#f7f3df] hover:bg-[#f5d34e]"
            >
              Fit All
            </button>
          </div>
        </div>

        {/* Right-Side Inspector & Layers Panel */}
        {showInspector && (
          <CanvasInspector
            items={items}
            selectedItem={selectedItem}
            onSelect={setSelectedId}
            onUpdate={updateItem}
            onCommitHistory={commitHistorySnapshot}
            onDelete={(id) => {
              deleteItem(id);
              if (selectedId === id) setSelectedId(null);
            }}
            onDuplicate={async (id) => {
              const created = await duplicateItem(id);
              if (created) setSelectedId(created.id);
            }}
            onReorderLayer={reorderLayer}
            onAlignItem={(id, alignment) =>
              alignItem(id, alignment, boardSettings.width, boardSettings.height)
            }
            onReplaceImage={(id) => {
              replaceTargetIdRef.current = id;
              fileInputRef.current?.click();
            }}
            boardSettings={boardSettings}
            onUpdateBoardSettings={updateBoardSettings}
          />
        )}
      </div>

      {/* Text Modal */}
      {showTextModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white border-2 border-black rounded-lg shadow-[6px_6px_0px_#000] p-6 max-w-md w-full">
            <h2 className="text-black font-bold text-lg mb-4">Add Text to Canvas</h2>

            <div className="mb-4">
              <label className="block text-black font-medium mb-2">Text Content</label>
              <textarea
                autoFocus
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
                max="96"
                value={fontSize}
                onChange={(e) => setFontSize(parseInt(e.target.value, 10))}
                className="w-full h-2 border-2 border-black rounded-lg cursor-pointer accent-black"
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
                className="flex-1 bg-[#f5d34e] hover:bg-[#efc932] disabled:opacity-50 text-black border-2 border-black px-4 py-2 rounded-lg font-bold"
              >
                Add
              </button>
              <button
                onClick={() => {
                  setShowTextModal(false);
                  setTextInput('');
                  setFontSize(28);
                  setFontColor('#000000');
                }}
                className="flex-1 bg-white hover:bg-gray-50 text-black border-2 border-black px-4 py-2 rounded-lg font-bold"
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
