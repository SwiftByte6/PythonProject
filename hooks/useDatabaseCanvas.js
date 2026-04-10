'use client';
import { useEffect, useRef } from 'react';
import * as fabric from 'fabric';
import { supabase } from '../lib/supabaseClient';

export function useDatabaseCanvas(canvas, teamId) {
    const isReceiving = useRef(false);
    const channelRef = useRef(null);

    // Initial HTTP Load & Postgres Subscriptions
    useEffect(() => {
        if (!canvas || !teamId) return;

        const loadInitialState = async () => {
            isReceiving.current = true;
            try {
                const { data, error } = await supabase
                    .from('canvas_elements')
                    .select('payload')
                    .eq('team_id', teamId);
                    
                if (error) throw error;
                
                if (data && data.length > 0) {
                    const payloads = data.map(row => row.payload);
                    const currentIds = canvas.getObjects().map(o => o.id);
                    const newPayloads = payloads.filter(p => !currentIds.includes(p.id));
                    
                    if (newPayloads.length > 0) {
                        const enlivened = await fabric.util.enlivenObjects(newPayloads);
                        enlivened.forEach(obj => {
                            canvas.add(obj);
                        });
                        canvas.requestRenderAll();
                    }
                }
            } catch (err) {
                console.error("Error loading initial DB state:", err);
            } finally {
                setTimeout(() => { isReceiving.current = false; }, 50);
            }
        };

        const handleDbChange = (payload) => {
            if (!canvas) return;
            const { eventType, new: newRow, old: oldRow } = payload;
            
            isReceiving.current = true;
            const releaseLock = () => setTimeout(() => { isReceiving.current = false; }, 50);
    
            try {
                if (eventType === 'INSERT') {
                     if (canvas.getObjects().some(o => o.id === newRow.id)) return releaseLock();
                     fabric.util.enlivenObjects([newRow.payload]).then((objects) => {
                         if (objects[0]) canvas.add(objects[0]);
                         canvas.requestRenderAll();
                         releaseLock();
                     });
                } else if (eventType === 'UPDATE') {
                     const existing = canvas.getObjects().find(o => o.id === newRow.id);
                     if (existing) {
                         const { type, version, ...safeProps } = newRow.payload;
                         existing.set(safeProps);
                         existing.setCoords();
                         canvas.requestRenderAll();
                     }
                     releaseLock();
                } else if (eventType === 'DELETE') {
                     const existing = canvas.getObjects().find(o => o.id === oldRow.id);
                     if (existing) {
                         canvas.remove(existing);
                         canvas.requestRenderAll();
                     }
                     releaseLock();
                } else {
                     releaseLock();
                }
            } catch (err) {
                console.error("Error patching realtime row", err);
                releaseLock();
            }
        };

        loadInitialState();

        // Setup strictly scoped Database Listeners utilizing Postgres Replication directly
        const dbChannel = supabase.channel(`canvas-db-${teamId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'canvas_elements',
                    filter: `team_id=eq.${teamId}`
                },
                (payload) => {
                    handleDbChange(payload);
                }
            )
            .subscribe();

        channelRef.current = dbChannel;

        return () => {
            if (channelRef.current) {
                supabase.removeChannel(channelRef.current);
            }
        };
    }, [canvas, teamId]);

    // Local Mutation Interceptors sending DB Upserts via standard async pushes
    useEffect(() => {
        if (!canvas || !teamId) return;

        const serialize = (obj) => obj.toJSON(['id', 'name', '__layerId', 'selectable', 'evented']);

        const onObjAdded = async (e) => {
            if (isReceiving.current || !e.target) return;
            if (e.target.name === 'Artboard') return;
            if (!e.target.id) e.target.id = crypto.randomUUID();
            
            const payload = serialize(e.target);
            await supabase.from('canvas_elements').upsert({
                id: e.target.id,
                team_id: teamId,
                payload: payload
            });
        };

        const onObjModified = async (e) => {
            // e.target correctly accesses objects like those forced out remotely via StyleEditor
            if (isReceiving.current || !e.target) return;
            if (e.target.name === 'Artboard') return;
            
            const payload = serialize(e.target);
            await supabase.from('canvas_elements').upsert({
                id: e.target.id,
                team_id: teamId,
                payload: payload
            });
        };

        const onObjRemoved = async (e) => {
            if (isReceiving.current || !e.target) return;
            if (e.target.name === 'Artboard') return;
            if (e.target.id) {
                await supabase.from('canvas_elements').delete().eq('id', e.target.id);
            }
        };

        canvas.on('object:added', onObjAdded);
        canvas.on('object:modified', onObjModified);
        canvas.on('object:removed', onObjRemoved);

        return () => {
            canvas.off('object:added', onObjAdded);
            canvas.off('object:modified', onObjModified);
            canvas.off('object:removed', onObjRemoved);
        };
    }, [canvas, teamId]);
}
