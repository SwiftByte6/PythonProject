'use client';
import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useUserIdentity } from '../lib/useUserIdentity';

const TeamContext = createContext(null);

export const TeamCanvasProvider = ({ teamId, children }) => {
    const [channel, setChannel] = useState(null);
    const [isReady, setIsReady] = useState(false);
    const [team, setTeam] = useState(null);
    const user = useUserIdentity();
    
    // States for presence
    const [presenceState, setPresenceState] = useState({});
    
    // Refs for cursor callbacks isolated from db
    const broadcastListeners = useRef({
        cursor_move: null
    });

    useEffect(() => {
        if (!teamId || !user) return;
        
        supabase.from('teams').select('*').eq('id', teamId).single().then(({ data }) => setTeam(data));

        const newChannel = supabase.channel(`team:${teamId}`, {
            config: {
                presence: { key: user.id },
            },
        });

        // Supabase expects listeners binding prior to subscribing
        newChannel
            .on('presence', { event: 'sync' }, () => {
                setPresenceState(newChannel.presenceState());
            })
            .on('broadcast', { event: 'cursor_move' }, (payload) => {
                if (payload.payload.userId !== user.id && broadcastListeners.current.cursor_move) {
                    broadcastListeners.current.cursor_move(payload.payload);
                }
            });

        newChannel.subscribe((status) => {
            if (status === 'SUBSCRIBED') {
                setIsReady(true);
                newChannel.track({
                    user_id: user.id,
                    name: user.name,
                    color: user.color,
                    cursor: null,
                });
            }
        });

        setChannel(newChannel);

        return () => {
            newChannel.unsubscribe();
            setIsReady(false);
        };
    }, [teamId, user]);

    useEffect(() => {
        if (teamId && user) {
             supabase.from('teams').update({ last_opened_at: new Date().toISOString() }).eq('id', teamId).then();
        }
    }, [teamId, user]);

    return (
        <TeamContext.Provider value={{ 
            channel, 
            myUser: user, 
            teamId, 
            isReady, 
            team, 
            presenceState, 
            broadcastListeners 
        }}>
            {children}
        </TeamContext.Provider>
    );
};

export const useTeamContext = () => {
    const context = useContext(TeamContext);
    if (!context) throw new Error('useTeamContext must be used within TeamCanvasProvider');
    return context;
};
