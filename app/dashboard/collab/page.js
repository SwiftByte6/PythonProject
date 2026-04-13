"use client";

import { useState } from "react";
import GlassCard from "@/components/GlassCard";
import { FiUsers, FiGlobe, FiLayers, FiRadio, FiShield, FiArrowRight, FiPlus } from "react-icons/fi";
import { supabase } from "@/lib/supabaseClient";
import CollabRoom from "@/components/CollabRoom";

export default function CollabPage() {
  const [inRoom, setInRoom] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generateCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const createRoom = async () => {
     setLoading(true);
     setError("");
     const newCode = generateCode();
     
     try {
        // Attempt to log the room in Supabase (optional, fails gracefully)
        const { error: dbError } = await supabase
          .from("collab_rooms")
          .insert([{ code: newCode }]);
        
        if (dbError && dbError.code !== '42P01') { 
           // 42P01 is table undefined in postgres. We bypass if table doesn't exist yet.
           console.warn("Supabase insert warning:", dbError.message);
        }
        
        setRoomId(newCode);
        setInRoom(true);
     } catch (err) {
        console.error(err);
        // Fallback: let them in anyway using Liveblocks routing
        setRoomId(newCode);
        setInRoom(true);
     } finally {
        setLoading(false);
     }
  };

  const joinRoom = async (e) => {
     e.preventDefault();
     if (!joinCode.trim()) return;

     setLoading(true);
     setError("");

     try {
        const { data, error: dbError } = await supabase
           .from("collab_rooms")
           .select("code")
           .eq("code", joinCode.trim().toUpperCase())
           .single();

        if (dbError) {
           setError("Room sync failed. Check your Node Code.");
           setLoading(false);
           return;
        }

        setRoomId(joinCode.trim().toUpperCase());
        setInRoom(true);
     } catch (err) {
        console.error(err);
        // If they bypass, just let them in to test if table not created
        setRoomId(joinCode.trim().toUpperCase());
        setInRoom(true);
     } finally {
        setLoading(false);
     }
  };

  if (inRoom) {
     return <CollabRoom roomId={roomId} onLeave={() => setInRoom(false)} />;
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center animate-fade-in relative overflow-hidden pb-10">
      
      {/* Background decoration */}
      <div className="absolute top-[20%] left-[30%] w-[500px] h-[500px] bg-violet-600/10 rounded-full blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-[20%] right-[30%] w-[500px] h-[500px] bg-pink-500/10 rounded-full blur-[120px] animate-pulse delay-1000"></div>

      <div className="relative z-10 flex flex-col items-center text-center max-w-4xl px-6 w-full">
        
        <GlassCard className="!p-12 w-full max-w-2xl flex flex-col items-center bg-linear-to-br from-violet-600/10 via-transparent to-pink-500/5 border-white/10 shadow-[0_40px_100px_rgba(0,0,0,0.5)] rounded-[40px]">
           
           <div className="relative mb-8">
              <div className="w-24 h-24 rounded-[30px] bg-white/5 flex items-center justify-center text-5xl shadow-inner border border-white/10 animate-float relative overflow-hidden group">
                 <div className="absolute inset-0 bg-linear-to-tr from-violet-600/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                 <FiUsers className="relative z-10 text-violet-100" />
              </div>
           </div>

           <h1 className="text-4xl font-black text-white mb-4 tracking-tighter uppercase italic scale-y-95 origin-center">
             Collaboration <span className="bg-linear-to-r from-violet-400 to-pink-400 bg-clip-text text-transparent">Lobby</span>
           </h1>
           <p className="text-slate-400 font-bold leading-relaxed max-w-md mb-8 italic text-sm opacity-80">
             "Synchronize your neural rhythm. Create a new secure node or join an existing squad matrix via access code."
           </p>

           {error && (
              <div className="w-full mb-6 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-bold animate-shake text-center">
                 {error}
              </div>
           )}

           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full mt-4">
              {/* Create Team */}
              <GlassCard className="!p-6 !bg-white/5 border-white/5 hover:border-violet-500/40 transition-colors flex flex-col items-center text-center group">
                 <div className="w-12 h-12 rounded-2xl bg-violet-500/10 text-violet-400 flex items-center justify-center text-xl mb-4 group-hover:bg-violet-500/20 transition-all shadow-inner"><FiPlus /></div>
                 <h3 className="text-sm font-black text-white uppercase tracking-widest mb-2">Initiate Node</h3>
                 <p className="text-[10px] text-slate-500 mb-6 font-bold">Generate a secure room and get an invite code to share with your team.</p>
                 <button 
                    onClick={createRoom}
                    disabled={loading}
                    className="mt-auto px-6 py-3 w-full bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-black text-[10px] tracking-[0.2em] uppercase transition-all shadow-lg active:scale-95 disabled:opacity-50"
                 >
                    {loading ? "Generating..." : "Create Room"}
                 </button>
              </GlassCard>

              {/* Join Team */}
              <GlassCard className="!p-6 !bg-white/5 border-white/5 hover:border-pink-500/40 transition-colors flex flex-col items-center text-center group">
                 <div className="w-12 h-12 rounded-2xl bg-pink-500/10 text-pink-400 flex items-center justify-center text-xl mb-4 group-hover:bg-pink-500/20 transition-all shadow-inner"><FiGlobe /></div>
                 <h3 className="text-sm font-black text-white uppercase tracking-widest mb-2">Link to Matrix</h3>
                 <p className="text-[10px] text-slate-500 mb-6 font-bold">Enter a 6-character access node code to join your team's live session.</p>
                 
                 <form onSubmit={joinRoom} className="w-full mt-auto flex gap-2">
                    <input 
                       value={joinCode}
                       onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                       placeholder="XXXXXX"
                       maxLength={6}
                       required
                       className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl px-4 py-2 text-center text-white font-black tracking-[0.3em] uppercase outline-none focus:border-pink-500/50"
                    />
                    <button 
                       type="submit"
                       disabled={loading || joinCode.length < 3}
                       className="px-4 bg-pink-600 hover:bg-pink-500 text-white rounded-xl font-black transition-all shadow-lg active:scale-95 disabled:opacity-50 flex items-center justify-center"
                    >
                       <FiArrowRight size={18} />
                    </button>
                 </form>
              </GlassCard>
           </div>
        </GlassCard>

        {/* Feature Teasers */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 mt-16 w-full opacity-60">
           <div className="flex flex-col items-center group">
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5 group-hover:border-violet-500/40 transition-all mb-3"><FiRadio className="text-xl text-violet-400/60" /></div>
              <p className="text-[9px] font-black text-white/40 uppercase tracking-widest">Neural Sync</p>
           </div>
           <div className="flex flex-col items-center group">
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5 group-hover:border-pink-500/40 transition-all mb-3"><FiLayers className="text-xl text-pink-400/60" /></div>
              <p className="text-[9px] font-black text-white/40 uppercase tracking-widest">Shared View</p>
           </div>
           <div className="flex flex-col items-center group">
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5 group-hover:border-emerald-500/40 transition-all mb-3"><FiShield className="text-xl text-emerald-400/60" /></div>
              <p className="text-[9px] font-black text-white/40 uppercase tracking-widest">Secure Room</p>
           </div>
           <div className="flex flex-col items-center group">
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5 group-hover:border-blue-500/40 transition-all mb-3"><FiGlobe className="text-xl text-blue-400/60" /></div>
              <p className="text-[9px] font-black text-white/40 uppercase tracking-widest">Global Relay</p>
           </div>
        </div>

      </div>
    </div>
  );
}
