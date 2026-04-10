'use client';
import { useEffect, useState } from 'react';
import { useRoom } from '../components/CanvasRoomProvider';

export function useRoomMembers() {
    const { channel, isReady } = useRoom();
    const [members, setMembers] = useState([]);

    useEffect(() => {
        if (!channel || !isReady) return;

        const updateMembers = () => {
            const state = channel.presenceState();
            const onlineMembers = [];
            
            for (const [key, presenceArray] of Object.entries(state)) {
                if (presenceArray.length > 0) {
                    const presence = presenceArray[0];
                    onlineMembers.push({
                        id: presence.user_id,
                        name: presence.name,
                        color: presence.color,
                    });
                }
            }
            setMembers(onlineMembers);
        };

        channel.on('presence', { event: 'sync' }, updateMembers);
        
        // Initial set if available
        updateMembers();

    }, [channel, isReady]);

    return members;
}
