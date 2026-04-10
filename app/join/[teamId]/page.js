'use client';
import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../../lib/supabaseClient';
import { useUserIdentity } from '../../../lib/useUserIdentity';
import Link from 'next/link';

export default function JoinTeam({ params }) {
    const user = useUserIdentity();
    const router = useRouter();
    const resolvedParams = use(params);
    const teamId = resolvedParams.teamId;
    
    const [teamInfo, setTeamInfo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [joining, setJoining] = useState(false);

    useEffect(() => {
        if (!teamId) return;
        
        // Fetch team details to verify it exists
        supabase.from('teams').select('name, description').eq('id', teamId).single().then(({ data, error }) => {
            if (error || !data) {
                setError('Workspace not found or link is invalid.');
                setLoading(false);
            } else {
                setTeamInfo(data);
                setLoading(false);
            }
        });
    }, [teamId]);

    const handleJoin = async () => {
        if (!user || !teamId) return;
        setJoining(true);
        
        try {
            // Check if already a member
            const { data: existing } = await supabase.from('team_members').select('id').eq('team_id', teamId).eq('user_id', user.id).single();
            if (!existing) {
                const { error: joinError } = await supabase.from('team_members').insert([{ team_id: teamId, user_id: user.id, role: 'editor' }]);
                if (joinError) throw joinError;
            }
            router.push(`/team/${teamId}`);
        } catch (err) {
            setError('Failed to join the team. Please try again.');
            setJoining(false);
        }
    };

    if (!user || loading) return <div className="p-10 text-white font-medium">Resolving Invites...</div>;

    return (
        <div className="min-h-screen bg-[#0F111A] flex items-center justify-center p-4">
            <div className="glass-panel w-full max-w-md p-8 rounded-2xl border border-white/10 shadow-2xl relative overflow-hidden text-center">
                <div className="absolute top-0 left-0 w-64 h-64 bg-[#3B82F6]/10 blur-3xl rounded-full -translate-x-32 -translate-y-32" />
                
                {error ? (
                    <div className="relative z-10">
                        <div className="text-4xl mb-4">⚠️</div>
                        <h2 className="text-xl font-bold text-white mb-2">Invalid Invite Link</h2>
                        <p className="text-[#9CA3AF] mb-6">{error}</p>
                        <Link href="/teams" className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white rounded-lg font-medium transition-colors">
                            Return to Dashboard
                        </Link>
                    </div>
                ) : (
                    <div className="relative z-10">
                        <div className="w-16 h-16 bg-[#3B82F6]/20 text-[#3B82F6] rounded-full flex items-center justify-center mx-auto mb-6 text-2xl border border-[#3B82F6]/50 shadow-lg shadow-[#3B82F6]/20">
                            🤝
                        </div>
                        <h1 className="text-2xl font-bold text-white mb-2">Join {teamInfo.name}</h1>
                        <p className="text-[#9CA3AF] text-sm mb-8">{teamInfo.description || 'You have been invited to collaborate securely in this workspace.'}</p>
                        
                        <div className="flex flex-col gap-3">
                            <button 
                                onClick={handleJoin}
                                disabled={joining}
                                className="w-full px-5 py-3 bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 text-white rounded-lg font-medium transition-colors cursor-pointer shadow-blue-500/20 shadow-lg"
                            >
                                {joining ? 'Joining Space...' : 'Accept Invite & Join'}
                            </button>
                            <Link href="/teams" className="text-xs font-medium text-[#9CA3AF] hover:text-white transition-colors p-2">
                                Decline
                            </Link>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
