import { useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { deleteCanvasImageByUrl } from '@/lib/canvasStorage';

export function useCanvasBoard(userId) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const updateTimeoutsRef = useRef({});
  const pendingUpdatesRef = useRef({});
  const itemsRef = useRef([]);

  const toInt = useCallback((value) => {
    const num = Number(value);
    if (!Number.isFinite(num)) return 0;
    return Math.round(num);
  }, []);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const flushPendingUpdate = useCallback(async (id) => {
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
  }, [userId]);

  const fetchItems = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from('canvas_items')
        .select('*')
        .eq('user_id', userId)
        .order('z_index', { ascending: true });

      if (error) throw error;
      const formattedItems = data.map(item => ({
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
      }));
      setItems(formattedItems);
      setHistory([formattedItems]);
      setHistoryIndex(0);
    } catch (err) {
      console.error('Error fetching canvas items:', err);
      setError(err.message || 'Failed to fetch canvas items');
    } finally {
      setLoading(false);
    }
  }, [userId]);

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

  const addToHistory = useCallback((newItems) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newItems);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  const addItem = useCallback(
    async (src, x = 0, y = 0, width = 300, height = 300) => {
      if (!userId) return;
      const id = `item-${Date.now()}`;
      const maxZIndex = items.length > 0 ? Math.max(...items.map(i => i.zIndex)) : 0;
      const newItem = { id, src, x, y, width, height, zIndex: maxZIndex + 1, type: 'image' };

      try {
        const { error: insertError } = await supabase.from('canvas_items').insert({
          id,
          user_id: userId,
          type: 'image',
          src,
          x,
          y,
          width,
          height,
          z_index: newItem.zIndex,
        });
        if (insertError) throw insertError;

        const newItems = [...items, newItem];
        setItems(newItems);
        addToHistory(newItems);
      } catch (err) {
        console.error('Error adding item:', err);
        setError(err.message || 'Failed to add item');
        throw err;
      }
    },
    [userId, items, addToHistory]
  );

  const addTextItem = useCallback(
    async (text, fontSize = 24, fontColor = '#000000', x = 50, y = 50, width = 250, height = 100) => {
      if (!userId) return;
      if (!text || !text.trim()) {
        throw new Error('Text cannot be empty');
      }

      const id = `text-${Date.now()}`;
      const maxZIndex = items.length > 0 ? Math.max(...items.map(i => i.zIndex)) : 0;
      const newItem = { 
        id, 
        text_content: text, 
        font_size: fontSize, 
        font_color: fontColor,
        x, 
        y, 
        width, 
        height, 
        zIndex: maxZIndex + 1, 
        type: 'text' 
      };

      try {
        const { error: insertError } = await supabase.from('canvas_items').insert({
          id,
          user_id: userId,
          type: 'text',
          text_content: text,
          font_size: fontSize,
          font_color: fontColor,
          x,
          y,
          width,
          height,
          z_index: newItem.zIndex,
        });
        if (insertError) throw insertError;

        const newItems = [...items, newItem];
        setItems(newItems);
        addToHistory(newItems);
      } catch (err) {
        console.error('Error adding text item:', err);
        setError(err.message || 'Failed to add text item');
        throw err;
      }
    },
    [userId, items, addToHistory]
  );

  const updateItem = useCallback(
    (id, updates) => {
      if (!userId) return;

      const item = items.find(i => i.id === id);
      if (!item) {
        setError('Item not found');
        return;
      }

      const updateData = {};
      if (updates.x !== undefined) updateData.x = toInt(updates.x);
      if (updates.y !== undefined) updateData.y = toInt(updates.y);
      if (updates.width !== undefined) updateData.width = toInt(updates.width);
      if (updates.height !== undefined) updateData.height = toInt(updates.height);
      if (updates.zIndex !== undefined) updateData.z_index = toInt(updates.zIndex);

      const newItems = items.map(i =>
        i.id === id
          ? {
              ...i,
              ...updates,
              ...(updates.x !== undefined ? { x: toInt(updates.x) } : {}),
              ...(updates.y !== undefined ? { y: toInt(updates.y) } : {}),
              ...(updates.width !== undefined ? { width: toInt(updates.width) } : {}),
              ...(updates.height !== undefined ? { height: toInt(updates.height) } : {}),
            }
          : i
      );
      setItems(newItems);
      addToHistory(newItems);

      if (Object.keys(updateData).length > 0) {
        // Merge updates so width/height/x/y are not lost by a later z-index update.
        pendingUpdatesRef.current[id] = {
          ...(pendingUpdatesRef.current[id] || {}),
          ...updateData,
        };

        // Clear existing timeout for this item
        if (updateTimeoutsRef.current[id]) {
          clearTimeout(updateTimeoutsRef.current[id]);
        }

        // Debounce database update (500ms)
        updateTimeoutsRef.current[id] = setTimeout(async () => {
          await flushPendingUpdate(id);
          delete updateTimeoutsRef.current[id];
        }, 500);
      }
    },
    [userId, items, addToHistory, flushPendingUpdate, toInt]
  );

  const deleteItem = useCallback(
    async (id) => {
      if (!userId) return;
      try {
        const item = items.find(i => i.id === id);
        if (!item) throw new Error('Item not found');

        const newItems = items.filter(i => i.id !== id);
        setItems(newItems);
        addToHistory(newItems);

        const { error: deleteError } = await supabase
          .from('canvas_items')
          .delete()
          .eq('id', id)
          .eq('user_id', userId);

        if (deleteError) throw deleteError;

        if (item.type === 'image' && item.src) {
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
    [userId, items, addToHistory]
  );

  const bringToFront = useCallback((id) => {
    const maxZIndex = items.length > 0 ? Math.max(...items.map(i => i.zIndex)) : 0;
    updateItem(id, { zIndex: maxZIndex + 1 });
  }, [items, updateItem]);

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setItems(history[newIndex]);
      setHistoryIndex(newIndex);
    }
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setItems(history[newIndex]);
      setHistoryIndex(newIndex);
    }
  }, [history, historyIndex]);

  const saveAll = useCallback(async () => {
    if (!userId) return;

    // Cancel scheduled debounced saves and flush merged pending patches first.
    const pendingIds = Object.keys(pendingUpdatesRef.current);
    pendingIds.forEach((id) => {
      if (updateTimeoutsRef.current[id]) {
        clearTimeout(updateTimeoutsRef.current[id]);
        delete updateTimeoutsRef.current[id];
      }
    });
    await Promise.all(pendingIds.map((id) => flushPendingUpdate(id)));

    // Hard-save the full current board state so width/height/x/y never drift.
    const snapshot = itemsRef.current;
    if (!snapshot || snapshot.length === 0) {
      setLastSaved(new Date());
      return;
    }

    setIsSaving(true);
    try {
      const saveJobs = snapshot.map((item) =>
        supabase
          .from('canvas_items')
          .update({
            x: toInt(item.x),
            y: toInt(item.y),
            width: toInt(item.width),
            height: toInt(item.height),
            z_index: toInt(item.zIndex),
          })
          .eq('id', item.id)
          .eq('user_id', userId)
      );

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
    deleteItem,
    bringToFront,
    undo,
    redo,
    canUndo: historyIndex > 0,
    canRedo: historyIndex < history.length - 1,
  };
}
