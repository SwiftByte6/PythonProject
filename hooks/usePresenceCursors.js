'use client';
import { useRef } from 'react';
import { useTeamContext } from '../components/TeamCanvasProvider';

export function usePresenceCursors() {
    const { channel, myUser, isReady } = useTeamContext();
    const lastMoveTime = useRef(0);

    const updateCursor = (x, y) => {
        if (!channel || !myUser || !isReady) return;
        
        const now = Date.now();
        if (now - lastMoveTime.current > 25) { // 25ms throttle ~ 40FPS smoother updates
            lastMoveTime.current = now;
            channel.send({
                type: 'broadcast',
                event: 'cursor_move',
                payload: { userId: myUser.id, name: myUser.name, color: myUser.color, x, y }
            });
        }
    };

    return { updateCursor };
}
