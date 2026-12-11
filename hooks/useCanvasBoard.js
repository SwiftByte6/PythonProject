import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { deleteCanvasImageByUrl } from '@/lib/canvasStorage';

export const DEFAULT_ITEM_META = {
  rotation: 0,
  opacity: 100,
  objectFit: 'cover',
  flipX: false,
  flipY: false,
  borderRadius: 0,
  borderWidth: 2,
  borderColor: '#000000',
  bgColor: '#ffffff',
  shadowStyle: 'hard',
  fontWeight: 'normal',
  fontStyle: 'normal',
  textDecoration: 'none',
  textAlign: 'center',
  fontFamily: 'sans',
  locked: false,
  aspectLocked: false,
};

const META_FIELDS = Object.keys(DEFAULT_ITEM_META);

function getMetaStorageKey(userId) {
  return `canvas_item_meta_${userId}`;
}

function readStoredMeta(userId) {
  if (typeof window === 'undefined' || !userId) return {};
  try {
    const raw = window.localStorage.getItem(getMetaStorageKey(userId));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeStoredMeta(userId, items) {
  if (typeof window === 'undefined' || !userId) return;
  try {
    const map = {};
    items.forEach((item) => {
      const meta = {};
      META_FIELDS.forEach((field) => {
        if (item[field] !== undefined) {
          meta[field] = item[field];
        }
      });
      map[item.id] = meta;
    });
    window.localStorage.setItem(getMetaStorageKey(userId), JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function withDefaults(item, storedMeta = {}) {
  const defaultBg = item.type === 'image' ? 'transparent' : '#ffffff';
  return {
    ...DEFAULT_ITEM_META,
    bgColor: defaultBg,
    ...storedMeta,
    ...item,
  };
}

export function useCanvasBoard(userId) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [historyState, setHistoryState] = useState({ canUndo: false, canRedo: false });
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);

  const updateTimeoutsRef = useRef({});
  const pendingUpdatesRef = useRef({});
  const itemsRef = useRef([]);
  const historyRef = useRef([]);
  const historyIndexRef = useRef(-1);

  const toInt = useCallback((value) => {
    const num = Number(value);
    if (!Number.isFinite(num)) return 0;
    return Math.round(num);
  }, []);

  const syncHistoryFlags = useCallback(() => {
    setHistoryState({
      canUndo: historyIndexRef.current > 0,
      canRedo: historyIndexRef.current < historyRef.current.length - 1,
    });
  }, []);

  const setItemsAndRef = useCallback(
    (nextItems) => {
      itemsRef.current = nextItems;
      setItems(nextItems);
      writeStoredMeta(userId, nextItems);
    },
    [userId]
  );

  const pushHistory = useCallback(
    (snapshot) => {
      const sliced = historyRef.current.slice(0, historyIndexRef.current + 1);
      // Avoid pushing identical consecutive snapshots
      const prev = sliced[sliced.length - 1];
      if (prev && JSON.stringify(prev) === JSON.stringify(snapshot)) {
        return;
      }
      const nextHistory = [...sliced, snapshot];
      // Cap history at 60 steps to keep memory bounded
      if (nextHistory.length > 60) {
        nextHistory.shift();
      }
      historyRef.current = nextHistory;
      historyIndexRef.current = nextHistory.length - 1;
      syncHistoryFlags();
    },
    [syncHistoryFlags]
  );

  const commitHistorySnapshot = useCallback(() => {
    pushHistory(itemsRef.current);
  }, [pushHistory]);

  const flushPendingUpdate = useCallback(
    async (id) => {
      if (!userId) return;

      const updateData = pendingUpdatesRef.current[id];
      if (!updateData || Object.keys(updateData).length === 0) return;

      try {
        setIsSaving(true);
        const { error: updateError } = await supabase
          .from('canvas_items')
          .update(updateData)
          .eq('id', id)
          .eq('user_id', userId);

        if (updateError) throw updateError;

        delete pendingUpdatesRef.current[id];
        setLastSaved(new Date());
      } catch (err) {
        console.error('Error updating item:', err);
        setError(err.message || 'Failed to save position');
      } finally {
        setIsSaving(false);
      }
    },
    [userId]
  );

  const fetchItems = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('canvas_items')
        .select('*')
        .eq('user_id', userId)
        .order('z_index', { ascending: true });

      if (fetchError) throw fetchError;
      const metaMap = readStoredMeta(userId);
      const formattedItems = (data || []).map((item) =>
        withDefaults(
          {
            id: item.id,
            type: item.type,
            src: item.src,
            text_content: item.text_content,
            font_size: item.font_size,
            font_color: item.font_color,
            x: item.x,
            y: item.y,
            width: item.width,
            height: item.height,
            zIndex: item.z_index,
          },
          metaMap[item.id]
        )
      );

      itemsRef.current = formattedItems;
      setItems(formattedItems);
      historyRef.current = [formattedItems];
      historyIndexRef.current = 0;
      syncHistoryFlags();
    } catch (err) {
      console.error('Error fetching canvas items:', err);
      setError(err.message || 'Failed to fetch canvas items');
    } finally {
      setLoading(false);
    }
  }, [userId, syncHistoryFlags]);

  useEffect(() => {
    fetchItems();
  }, [userId, fetchItems]);

  useEffect(() => {
    return () => {
      Object.values(updateTimeoutsRef.current).forEach((timeoutId) => {
        clearTimeout(timeoutId);
      });
    };
  }, []);

  const addItem = useCallback(
    async (src, x = 80, y = 80, width = 300, height = 300, extraMeta = {}) => {
      if (!userId) return null;
      const current = itemsRef.current;
      const id = `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const maxZIndex = current.length > 0 ? Math.max(...current.map((i) => i.zIndex || 0)) : 0;
      const newItem = withDefaults(
        {
          id,
          src,
          x: toInt(x),
          y: toInt(y),
          width: toInt(width),
          height: toInt(height),
          zIndex: maxZIndex + 1,
          type: 'image',
          ...extraMeta,
        },
        {}
      );

      try {
        const { error: insertError } = await supabase.from('canvas_items').insert({
          id,
          user_id: userId,
          type: 'image',
          src,
          x: newItem.x,
          y: newItem.y,
          width: newItem.width,
          height: newItem.height,
          z_index: newItem.zIndex,
        });
        if (insertError) throw insertError;

        const newItems = [...itemsRef.current, newItem];
        setItemsAndRef(newItems);
        pushHistory(newItems);
        setLastSaved(new Date());
        return newItem;
      } catch (err) {
        console.error('Error adding item:', err);
        setError(err.message || 'Failed to add item');
        throw err;
      }
    },
    [userId, pushHistory, setItemsAndRef, toInt]
  );

  const addTextItem = useCallback(
    async (
      text,
      fontSize = 24,
      fontColor = '#000000',
      x = 100,
      y = 100,
      width = 260,
      height = 110,
      extraMeta = {}
    ) => {
      if (!userId) return null;
      if (!text || !text.trim()) {
        throw new Error('Text cannot be empty');
      }

      const current = itemsRef.current;
      const id = `text-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const maxZIndex = current.length > 0 ? Math.max(...current.map((i) => i.zIndex || 0)) : 0;
      const newItem = withDefaults(
        {
          id,
          text_content: text,
          font_size: toInt(fontSize),
          font_color: fontColor,
          x: toInt(x),
          y: toInt(y),
          width: toInt(width),
          height: toInt(height),
          zIndex: maxZIndex + 1,
          type: 'text',
          ...extraMeta,
        },
        {}
      );

      try {
        const { error: insertError } = await supabase.from('canvas_items').insert({
          id,
          user_id: userId,
          type: 'text',
          text_content: text,
          font_size: newItem.font_size,
          font_color: fontColor,
          x: newItem.x,
          y: newItem.y,
          width: newItem.width,
          height: newItem.height,
          z_index: newItem.zIndex,
        });
        if (insertError) throw insertError;

        const newItems = [...itemsRef.current, newItem];
        setItemsAndRef(newItems);
        pushHistory(newItems);
        setLastSaved(new Date());
        return newItem;
      } catch (err) {
        console.error('Error adding text item:', err);
        setError(err.message || 'Failed to add text item');
        throw err;
      }
    },
    [userId, pushHistory, setItemsAndRef, toInt]
  );

  const scheduleDbPatch = useCallback(
    (id, updateData) => {
      if (Object.keys(updateData).length === 0) return;

      pendingUpdatesRef.current[id] = {
        ...(pendingUpdatesRef.current[id] || {}),
        ...updateData,
      };

      if (updateTimeoutsRef.current[id]) {
        clearTimeout(updateTimeoutsRef.current[id]);
      }

      updateTimeoutsRef.current[id] = setTimeout(async () => {
        await flushPendingUpdate(id);
        delete updateTimeoutsRef.current[id];
      }, 450);
    },
    [flushPendingUpdate]
  );

  const updateItem = useCallback(
    (id, updates, options = {}) => {
      if (!userId) return;
      const { skipHistory = false } = options;

      const current = itemsRef.current;
      const item = current.find((i) => i.id === id);
      if (!item) {
        setError('Item not found');
        return;
      }

      const updateData = {};
      if (updates.x !== undefined) updateData.x = toInt(updates.x);
      if (updates.y !== undefined) updateData.y = toInt(updates.y);
      if (updates.width !== undefined) updateData.width = Math.max(20, toInt(updates.width));
      if (updates.height !== undefined) updateData.height = Math.max(20, toInt(updates.height));
      if (updates.zIndex !== undefined) updateData.z_index = toInt(updates.zIndex);
      if (updates.text_content !== undefined) updateData.text_content = updates.text_content;
      if (updates.font_size !== undefined) updateData.font_size = Math.max(8, toInt(updates.font_size));
      if (updates.font_color !== undefined) updateData.font_color = updates.font_color;
      if (updates.src !== undefined) updateData.src = updates.src;

      const normalizedPatch = { ...updates };
      if (updates.x !== undefined) normalizedPatch.x = updateData.x;
      if (updates.y !== undefined) normalizedPatch.y = updateData.y;
      if (updates.width !== undefined) normalizedPatch.width = updateData.width;
      if (updates.height !== undefined) normalizedPatch.height = updateData.height;
      if (updates.zIndex !== undefined) normalizedPatch.zIndex = updateData.z_index;
      if (updates.font_size !== undefined) normalizedPatch.font_size = updateData.font_size;

      const newItems = current.map((i) =>
        i.id === id ? { ...i, ...normalizedPatch } : i
      );

      setItemsAndRef(newItems);
      if (!skipHistory) {
        pushHistory(newItems);
      }

      scheduleDbPatch(id, updateData);
    },
    [userId, pushHistory, scheduleDbPatch, setItemsAndRef, toInt]
  );

  const duplicateItem = useCallback(
    async (id) => {
      if (!userId) return null;
      const source = itemsRef.current.find((i) => i.id === id);
      if (!source) return null;

      const metaOverrides = {};
      META_FIELDS.forEach((field) => {
        if (source[field] !== undefined) {
          metaOverrides[field] = source[field];
        }
      });
      metaOverrides.locked = false;

      if (source.type === 'text') {
        return addTextItem(
          source.text_content || 'Text',
          source.font_size || 24,
          source.font_color || '#000000',
          (source.x || 0) + 28,
          (source.y || 0) + 28,
          source.width || 250,
          source.height || 100,
          metaOverrides
        );
      }

      return addItem(
        source.src,
        (source.x || 0) + 28,
        (source.y || 0) + 28,
        source.width || 300,
        source.height || 300,
        metaOverrides
      );
    },
    [userId, addItem, addTextItem]
  );

  const deleteItem = useCallback(
    async (id) => {
      if (!userId) return;
      try {
        const current = itemsRef.current;
        const item = current.find((i) => i.id === id);
        if (!item) throw new Error('Item not found');

        if (updateTimeoutsRef.current[id]) {
          clearTimeout(updateTimeoutsRef.current[id]);
          delete updateTimeoutsRef.current[id];
        }
        delete pendingUpdatesRef.current[id];

        const newItems = current.filter((i) => i.id !== id);
        setItemsAndRef(newItems);
        pushHistory(newItems);

        const { error: deleteError } = await supabase
          .from('canvas_items')
          .delete()
          .eq('id', id)
          .eq('user_id', userId);

        if (deleteError) throw deleteError;

        // Only delete the backing storage file if no other item shares the same URL (e.g. duplicated images)
        const stillUsed = newItems.some((other) => other.type === 'image' && other.src === item.src);
        if (item.type === 'image' && item.src && !stillUsed) {
          try {
            await deleteCanvasImageByUrl(item.src);
          } catch (err) {
            console.warn('Failed to delete image file:', err);
          }
        }
      } catch (err) {
        console.error('Error deleting item:', err);
        setError(err.message || 'Failed to delete item');
        throw err;
      }
    },
    [userId, pushHistory, setItemsAndRef]
  );

  const reorderLayer = useCallback(
    (id, direction) => {
      if (!userId) return;
      const current = [...itemsRef.current].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
      const idx = current.findIndex((i) => i.id === id);
      if (idx === -1) return;

      let targetIdx = idx;
      if (direction === 'front') targetIdx = current.length - 1;
      else if (direction === 'back') targetIdx = 0;
      else if (direction === 'forward') targetIdx = Math.min(current.length - 1, idx + 1);
      else if (direction === 'backward') targetIdx = Math.max(0, idx - 1);

      if (targetIdx === idx) return;

      const reordered = [...current];
      const [moved] = reordered.splice(idx, 1);
      reordered.splice(targetIdx, 0, moved);

      const oldZById = new Map(current.map((item) => [item.id, item.zIndex]));
      const normalized = reordered.map((item, index) => ({
        ...item,
        zIndex: index + 1,
      }));

      // Preserve item array order updated with new zIndex
      const zMap = new Map(normalized.map((item) => [item.id, item.zIndex]));
      const nextItems = itemsRef.current.map((item) => ({
        ...item,
        zIndex: zMap.get(item.id) ?? item.zIndex,
      }));

      setItemsAndRef(nextItems);
      pushHistory(nextItems);

      nextItems.forEach((item) => {
        if (oldZById.get(item.id) !== item.zIndex) {
          scheduleDbPatch(item.id, { z_index: item.zIndex });
        }
      });
    },
    [userId, pushHistory, scheduleDbPatch, setItemsAndRef]
  );

  const bringToFront = useCallback(
    (id) => {
      const current = itemsRef.current;
      const target = current.find((i) => i.id === id);
      if (!target || current.length <= 1) return;
      const maxZ = Math.max(...current.map((i) => i.zIndex || 0));
      const countAtMax = current.filter((i) => (i.zIndex || 0) === maxZ).length;
      if (target.zIndex === maxZ && countAtMax === 1) return;
      reorderLayer(id, 'front');
    },
    [reorderLayer]
  );

  const alignItem = useCallback(
    (id, alignment, boardWidth, boardHeight) => {
      const item = itemsRef.current.find((i) => i.id === id);
      if (!item || item.locked) return;

      const w = item.width || 0;
      const h = item.height || 0;
      let patch = null;

      switch (alignment) {
        case 'left':
          patch = { x: 0 };
          break;
        case 'center':
          patch = { x: Math.round((boardWidth - w) / 2) };
          break;
        case 'right':
          patch = { x: Math.round(boardWidth - w) };
          break;
        case 'top':
          patch = { y: 0 };
          break;
        case 'middle':
          patch = { y: Math.round((boardHeight - h) / 2) };
          break;
        case 'bottom':
          patch = { y: Math.round(boardHeight - h) };
          break;
        default:
          break;
      }

      if (patch) {
        updateItem(id, patch);
      }
    },
    [updateItem]
  );

  const undo = useCallback(() => {
    if (historyIndexRef.current > 0) {
      const newIndex = historyIndexRef.current - 1;
      historyIndexRef.current = newIndex;
      const restored = historyRef.current[newIndex];
      setItemsAndRef(restored);
      syncHistoryFlags();
      restored.forEach((item) => {
        scheduleDbPatch(item.id, {
          x: toInt(item.x),
          y: toInt(item.y),
          width: toInt(item.width),
          height: toInt(item.height),
          z_index: toInt(item.zIndex),
          ...(item.type === 'text'
            ? {
                text_content: item.text_content,
                font_size: toInt(item.font_size),
                font_color: item.font_color,
              }
            : {}),
        });
      });
    }
  }, [scheduleDbPatch, setItemsAndRef, syncHistoryFlags, toInt]);

  const redo = useCallback(() => {
    if (historyIndexRef.current < historyRef.current.length - 1) {
      const newIndex = historyIndexRef.current + 1;
      historyIndexRef.current = newIndex;
      const restored = historyRef.current[newIndex];
      setItemsAndRef(restored);
      syncHistoryFlags();
      restored.forEach((item) => {
        scheduleDbPatch(item.id, {
          x: toInt(item.x),
          y: toInt(item.y),
          width: toInt(item.width),
          height: toInt(item.height),
          z_index: toInt(item.zIndex),
          ...(item.type === 'text'
            ? {
                text_content: item.text_content,
                font_size: toInt(item.font_size),
                font_color: item.font_color,
              }
            : {}),
        });
      });
    }
  }, [scheduleDbPatch, setItemsAndRef, syncHistoryFlags, toInt]);

  const saveAll = useCallback(async () => {
    if (!userId) return;

    const pendingIds = Object.keys(pendingUpdatesRef.current);
    pendingIds.forEach((id) => {
      if (updateTimeoutsRef.current[id]) {
        clearTimeout(updateTimeoutsRef.current[id]);
        delete updateTimeoutsRef.current[id];
      }
    });
    await Promise.all(pendingIds.map((id) => flushPendingUpdate(id)));

    const snapshot = itemsRef.current;
    writeStoredMeta(userId, snapshot);

    if (!snapshot || snapshot.length === 0) {
      setLastSaved(new Date());
      return;
    }

    setIsSaving(true);
    try {
      const saveJobs = snapshot.map((item) => {
        const payload = {
          x: toInt(item.x),
          y: toInt(item.y),
          width: toInt(item.width),
          height: toInt(item.height),
          z_index: toInt(item.zIndex),
        };
        if (item.type === 'text') {
          payload.text_content = item.text_content;
          payload.font_size = toInt(item.font_size);
          payload.font_color = item.font_color;
        } else if (item.src) {
          payload.src = item.src;
        }
        return supabase
          .from('canvas_items')
          .update(payload)
          .eq('id', item.id)
          .eq('user_id', userId);
      });

      const results = await Promise.all(saveJobs);
      const failed = results.find((result) => result.error);
      if (failed?.error) {
        throw failed.error;
      }

      setLastSaved(new Date());
    } catch (err) {
      console.error('Error saving board:', err);
      setError(err.message || 'Failed to save board');
    } finally {
      setIsSaving(false);
    }
  }, [userId, flushPendingUpdate, toInt]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    items,
    loading,
    error,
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
    canUndo: historyState.canUndo,
    canRedo: historyState.canRedo,
  };
}
