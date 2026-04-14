"use client";

import { useState } from "react";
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
     const normalizedCode = joinCode.trim().toUpperCase();
     if (!normalizedCode) return;

     setLoading(true);
     setError("");

     try {
        const { data, error: dbError } = await supabase
           .from("collab_rooms")
           .select("code")
           .eq("code", normalizedCode)
           .maybeSingle();

        // Keep DB validation optional so shared codes still work even without table/policies.
        if (dbError) {
           if (dbError.code === "42P01") {
              console.warn("collab_rooms table missing; bypassing DB check and joining directly");
           } else {
              console.warn("Supabase join check warning:", dbError.message);
           }
        } else if (data == null) {
           console.warn("Room code not found in collab_rooms; joining directly via shared code");
        }

        setRoomId(normalizedCode);
        setInRoom(true);
     } catch (err) {
        console.error(err);
        // Fallback to direct room join if DB check throws
        setRoomId(normalizedCode);
        setInRoom(true);
     } finally {
        setLoading(false);
     }
  };

  if (inRoom) {
     return <CollabRoom roomId={roomId} onLeave={() => setInRoom(false)} />;
  }

  return (
      <div className="min-h-[80vh] flex items-center justify-center animate-fade-in relative overflow-hidden pb-10 text-black">
      
      {/* Background decoration */}
      <div className="absolute top-[20%] left-[30%] w-125 h-125 bg-[#f5d34e]/20 rounded-full blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-[20%] right-[30%] w-125 h-125 bg-[#b9dcff]/25 rounded-full blur-[120px] animate-pulse delay-1000"></div>

      <div className="relative z-10 flex flex-col items-center text-center max-w-4xl px-6 w-full">
        
      <div className="p-10 w-full max-w-2xl flex flex-col items-center bg-white border-2 border-black shadow-[8px_8px_0px_#000]">
           
           <div className="relative mb-8">
                     <div className="w-24 h-24 border-2 border-black bg-[#f5d34e] flex items-center justify-center text-5xl animate-float relative overflow-hidden group">
                         <FiUsers className="relative z-10 text-black" />
              </div>
           </div>

                <h1 className="text-4xl font-black mb-4 tracking-tighter uppercase italic scale-y-95 origin-center">
                   Collaboration Lobby
           </h1>
                <p className="text-black/70 font-bold leading-relaxed max-w-md mb-8 italic text-sm">
             "Synchronize your neural rhythm. Create a new secure node or join an existing squad matrix via access code."
           </p>

           {error && (
              <div className="w-full mb-6 p-3 border-2 border-black bg-rose-300 text-black text-xs font-bold animate-shake text-center">
                 {error}
              </div>
           )}

           <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full mt-4">
              {/* Create Team */}
              <div className="p-6 border-2 border-black bg-[#f7f3df] transition-colors flex flex-col items-center text-center group">
                 <div className="w-12 h-12 border-2 border-black bg-[#b9dcff] text-black flex items-center justify-center text-xl mb-4 transition-all"><FiPlus /></div>
                 <h3 className="text-sm font-black uppercase tracking-widest mb-2">Initiate Node</h3>
                 <p className="text-[10px] text-black/65 mb-6 font-bold">Generate a secure room and get an invite code to share with your team.</p>
                 <button 
                    onClick={createRoom}
                    disabled={loading}
                    className="mt-auto px-6 py-3 w-full border-2 border-black bg-[#9fd3b2] hover:bg-emerald-300 text-black font-black text-[10px] tracking-[0.2em] uppercase transition-all active:scale-95 disabled:opacity-50"
                 >
                    {loading ? "Generating..." : "Create Room"}
                 </button>
              </div>

              {/* Join Team */}
              <div className="p-6 border-2 border-black bg-[#f7f3df] transition-colors flex flex-col items-center text-center group">
                 <div className="w-12 h-12 border-2 border-black bg-[#ffd4d4] text-black flex items-center justify-center text-xl mb-4 transition-all"><FiGlobe /></div>
                 <h3 className="text-sm font-black uppercase tracking-widest mb-2">Link to Matrix</h3>
                 <p className="text-[10px] text-black/65 mb-6 font-bold">Enter a 6-character access node code to join your team's live session.</p>
                 
                 <form onSubmit={joinRoom} className="w-full mt-auto flex gap-2">
                    <input 
                       value={joinCode}
                       onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                       placeholder="XXXXXX"
                       maxLength={6}
                       required
                       className="w-full bg-white border-2 border-black px-4 py-2 text-center text-black font-black tracking-[0.3em] uppercase outline-none"
                    />
                    <button 
                       type="submit"
                       disabled={loading || joinCode.length < 3}
                       className="px-4 border-2 border-black bg-[#b9dcff] hover:bg-blue-300 text-black font-black transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center"
                    >
                       <FiArrowRight size={18} />
                    </button>
                 </form>
              </div>
           </div>
        </div>

        {/* Feature Teasers */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mt-12 w-full">
           <div className="flex flex-col items-center group">
              <div className="p-3 border-2 border-black bg-white transition-all mb-3"><FiRadio className="text-xl text-black/70" /></div>
              <p className="text-[9px] font-black text-black/50 uppercase tracking-widest">Live Cursors</p>
           </div>
           <div className="flex flex-col items-center group">
              <div className="p-3 border-2 border-black bg-white transition-all mb-3"><FiLayers className="text-xl text-black/70" /></div>
              <p className="text-[9px] font-black text-black/50 uppercase tracking-widest">Resize Layers</p>
           </div>
           <div className="flex flex-col items-center group">
              <div className="p-3 border-2 border-black bg-white transition-all mb-3"><FiShield className="text-xl text-black/70" /></div>
              <p className="text-[9px] font-black text-black/50 uppercase tracking-widest">Snap Guides</p>
           </div>
           <div className="flex flex-col items-center group">
              <div className="p-3 border-2 border-black bg-white transition-all mb-3"><FiGlobe className="text-xl text-black/70" /></div>
              <p className="text-[9px] font-black text-black/50 uppercase tracking-widest">Text Layers</p>
           </div>
        </div>

      </div>
    </div>
  );
}
