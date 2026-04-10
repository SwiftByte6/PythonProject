'use client';
import { useEffect, useState } from 'react';
import { useTeamContext } from '../components/TeamCanvasProvider';

export function useTeamMembers() {
    const { presenceState } = useTeamContext();
    const [members, setMembers] = useState([]);

    useEffect(() => {
        const onlineMembers = [];
        for (const [key, presenceArray] of Object.entries(presenceState)) {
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
    }, [presenceState]);

    return members;
}
