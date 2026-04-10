'use client';
import React, { useEffect, useState } from 'react';
import { useTeamContext } from './TeamCanvasProvider';

export default function RealtimeCursors({ canvas }) {
    const { broadcastListeners } = useTeamContext();
    const [cursors, setCursors] = useState({});
    
    useEffect(() => {
        const handleCursorMove = (payload) => {
            const { userId, x, y, name, color } = payload;
            setCursors(prev => ({
                ...prev,
                [userId]: { x, y, name, color, lastUpdate: Date.now() }
            }));
        };
        broadcastListeners.current.cursor_move = handleCursorMove;
        return () => { broadcastListeners.current.cursor_move = null; };
    }, [broadcastListeners]);

    // Cleanup idle cursors (hide after 3 seconds)
    useEffect(() => {
        const interval = setInterval(() => {
            const now = Date.now();
            setCursors(prev => {
                const next = { ...prev };
                let changed = false;
                for (const key in next) {
                    if (now - next[key].lastUpdate > 3000) {
                        delete next[key];
                        changed = true;
                    }
                }
                return changed ? next : prev;
            });
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const vpt = canvas?.viewportTransform || [1, 0, 0, 1, 0, 0];

    return (
        <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden">
            {Object.entries(cursors).map(([key, cursor]) => {
                const screenX = cursor.x * vpt[0] + vpt[4];
                const screenY = cursor.y * vpt[3] + vpt[5];

                return (
                    <div
                        key={key}
                        className="absolute top-0 left-0 transition-transform duration-[25ms] ease-linear"
                        style={{
                            transform: `translate(${screenX}px, ${screenY}px)`,
                        }}
                    >
                        <svg
                            style={{ fill: cursor.color, transform: 'translate(-5px, -5px)', stroke: '#ffffff', strokeWidth: 1.5 }}
                            width="24"
                            height="36"
                            viewBox="0 0 24 36"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <path d="M5.65376 2.15376C5.40128 1.90128 5 2.08036 5 2.43769V29.5623C5 29.9196 5.40128 30.0987 5.65376 29.8462L11 24.5L14.5 34.5C14.6545 34.9392 15.1481 35.1822 15.5873 35.0276L18.4127 34.0336C18.8519 33.879 19.0949 33.3854 18.9403 32.9463L15.3533 22.7505L21.8462 22.7505C22.2036 22.7505 22.3826 22.3492 22.1302 22.0968L5.65376 2.15376Z" />
                        </svg>
                        <div
                            className="px-2 py-1 rounded text-white text-xs whitespace-nowrap shadow-sm shadow-black/20"
                            style={{ backgroundColor: cursor.color, transform: 'translate(10px, 0px)' }}
                        >
                            {cursor.name}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
