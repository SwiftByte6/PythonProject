'use client';
import { useEffect, useState } from 'react';
import { useUserIdentity } from '../../lib/useUserIdentity';
import { supabase } from '../../lib/supabaseClient';
import Link from 'next/link';

export default function TeamsDashboard() {
    const user = useUserIdentity();
    const [teams, setTeams] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;
        
        async function fetchTeams() {
            // Fetch teams where user is a member
            const { data, error } = await supabase
                .from('team_members')
                .select('role, teams(*)')
                .eq('user_id', user.id)
                .order('joined_at', { ascending: false });

            if (!error && data) {
                // Map out the joined relation into flat array
                setTeams(data.map(tm => ({ ...tm.teams, role: tm.role })));
            }
            setLoading(false);
        }

        fetchTeams();
    }, [user]);

    if (!user || loading) return <div className="p-10 text-white font-medium">Loading Workspace...</div>;

    return (
        <div className="min-h-screen bg-[#0F111A] text-[#E5E7EB] font-sans p-10">
            <div className="max-w-6xl mx-auto">
                <div className="flex items-center justify-between mb-10">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Your Teams</h1>
                        <p className="text-[#9CA3AF]">Manage your ongoing collaboration spaces</p>
                    </div>
                    <Link href="/teams/new" className="px-5 py-2.5 bg-[#3B82F6] hover:bg-[#2563EB] text-white rounded-lg font-medium transition-colors shadow-lg shadow-blue-500/20">
                        Create Team
                    </Link>
                </div>

                {teams.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 glass-panel rounded-2xl border border-white/5 border-dashed">
                        <div className="text-5xl mb-4">🎨</div>
                        <h3 className="text-xl font-medium text-white mb-2">No teams joined yet</h3>
                        <p className="text-[#9CA3AF] max-w-sm text-center mb-6">Create your first team workspace or ask a colleague for an invite link.</p>
                        <Link href="/teams/new" className="px-5 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors font-medium">
                            Create Workspace
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {teams.map(team => (
                            <Link key={team.id} href={`/team/${team.id}`} className="group relative glass-panel rounded-xl p-6 border border-white/5 hover:border-[#3B82F6]/50 hover:bg-white/[0.03] transition-all overflow-hidden flex flex-col h-48 cursor-pointer shadow-sm hover:shadow-xl hover:shadow-[#3B82F6]/5">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-[#3B82F6]/10 blur-3xl rounded-full translate-x-10 -translate-y-10 group-hover:bg-[#3B82F6]/20 transition-colors" />
                                
                                <div className="flex justify-between items-start mb-4 z-10">
                                    <h2 className="text-xl font-bold text-white group-hover:text-[#3B82F6] transition-colors line-clamp-1">{team.name}</h2>
                                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-1 rounded bg-white/5 text-[#9CA3AF] border border-white/10">
                                        {team.role}
                                    </span>
                                </div>
                                
                                <p className="text-sm text-[#9CA3AF] line-clamp-2 mb-auto z-10">
                                    {team.description || 'No workspace description provided.'}
                                </p>
                                
                                <div className="flex items-center justify-between text-xs text-[#6B7280] font-medium z-10 pt-4 border-t border-white/5">
                                    <span suppressHydrationWarning>Opened: {new Date(team.last_opened_at).toLocaleDateString()}</span>
                                    <span className="flex items-center text-[#3B82F6] opacity-0 group-hover:opacity-100 transition-opacity -translate-x-2 group-hover:translate-x-0">
                                        Open Canvas →
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
