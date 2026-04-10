'use client';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

const RoomContext = createContext(null);

export const CanvasRoomProvider = ({ roomId, children }) => {
    const [channel, setChannel] = useState(null);
    const [myUser, setMyUser] = useState(null);
    const [isReady, setIsReady] = useState(false);

    useEffect(() => {
        if (!roomId) return;
        
        // Generate random user info for demo
        const colors = ['#EF4444', '#F97316', '#F59E0B', '#10B981', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899'];
        const animals = ['Aardvark', 'Baboon', 'Cheetah', 'Dolphin', 'Elephant', 'Falcon', 'Giraffe', 'Hippo'];
        
        const randomColor = colors[Math.floor(Math.random() * colors.length)];
        const randomName = 'Anonymous ' + animals[Math.floor(Math.random() * animals.length)];
        const userId = crypto.randomUUID();

        const user = { userId, name: randomName, color: randomColor };
        setMyUser(user);

        const newChannel = supabase.channel(`room:${roomId}`, {
            config: {
                presence: { key: userId },
            },
        });

        newChannel.subscribe((status) => {
            if (status === 'SUBSCRIBED') {
                setIsReady(true);
                newChannel.track({
                    user_id: user.userId,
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
    }, [roomId]);

    return (
        <RoomContext.Provider value={{ channel, myUser, roomId, isReady }}>
            {children}
        </RoomContext.Provider>
    );
};

export const useRoom = () => {
    const context = useContext(RoomContext);
    if (!context) throw new Error('useRoom must be used within CanvasRoomProvider');
    return context;
};
