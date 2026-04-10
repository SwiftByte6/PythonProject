'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../../lib/supabaseClient';
import { useUserIdentity } from '../../../lib/useUserIdentity';
import Link from 'next/link';

export default function CreateTeam() {
    const user = useUserIdentity();
    const router = useRouter();
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!user || !name.trim()) return;
        
        setLoading(true);
        setError(null);
        
        try {
            // 1. Insert Team
            const { data: teamData, error: teamError } = await supabase
                .from('teams')
                .insert([{ name: name.trim(), description: description.trim(), created_by: user.id }])
                .select()
                .single();

            if (teamError) throw teamError;

            // 2. Insert Membership (Owner)
            const { error: memberError } = await supabase
                .from('team_members')
                .insert([{ team_id: teamData.id, user_id: user.id, role: 'owner' }]);

            if (memberError) throw memberError;

            // Success, navigate
            router.push(`/team/${teamData.id}`);

        } catch (err) {
            setError(err.message);
            setLoading(false);
        }
    };

    if (!user) return <div className="p-10 text-white font-medium">Initializing Identity...</div>;

    return (
        <div className="min-h-screen bg-[#0F111A] flex items-center justify-center p-4">
            <div className="glass-panel w-full max-w-md p-8 rounded-2xl border border-white/10 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-[#3B82F6]/10 blur-3xl rounded-full translate-x-32 -translate-y-32" />
                
                <h1 className="text-2xl font-bold text-white mb-2 relative z-10">Create Workspace</h1>
                <p className="text-[#9CA3AF] text-sm mb-6 relative z-10">Set up a new team to collaborate on canvases in real-time.</p>
                
                {error && <div className="mb-4 text-xs text-red-400 bg-red-400/10 p-3 rounded border border-red-400/20">{error}</div>}

                <form onSubmit={handleSubmit} className="space-y-5 relative z-10">
                    <div>
                        <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5 uppercase tracking-wider">Team Name</label>
                        <input 
                            type="text" 
                            required
                            maxLength={50}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-white/20 focus:outline-none focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] transition-all"
                            placeholder="e.g. Design System Team"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-[#9CA3AF] mb-1.5 uppercase tracking-wider">Description <span className="opacity-50">(optional)</span></label>
                        <textarea 
                            rows={3}
                            maxLength={200}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full bg-black/20 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-white/20 focus:outline-none focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] transition-all resize-none"
                            placeholder="What is this workspace for?"
                        />
                    </div>
                    
                    <div className="pt-2 flex items-center justify-end gap-3">
                        <Link href="/teams" className="text-sm font-medium text-[#9CA3AF] hover:text-white transition-colors">
                            Cancel
                        </Link>
                        <button 
                            type="submit" 
                            disabled={loading}
                            className="px-5 py-2.5 bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 text-white rounded-lg font-medium transition-colors cursor-pointer shadow-blue-500/20 shadow-lg"
                        >
                            {loading ? 'Creating...' : 'Create Team'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
