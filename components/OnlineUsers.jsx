'use client';
import React from 'react';
import { useTeamMembers } from '../hooks/useTeamMembers';

export default function OnlineUsers() {
    const members = useTeamMembers();

    return (
        <div className="flex items-center -space-x-2">
            {members.map((member) => {
                const initals = member.name.split(' ').map(n => n.charAt(0)).join('').substring(0, 2).toUpperCase();
                return (
                    <div
                        key={member.id}
                        title={member.name}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold border-2 border-[#f1f5f9] shadow-sm z-10 hover:z-20 transition-transform hover:scale-110"
                        style={{ backgroundColor: member.color }}
                    >
                        {initals}
                    </div>
                );
            })}
        </div>
    );
}
