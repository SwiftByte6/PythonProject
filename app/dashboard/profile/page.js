"use client";

import GlassCard from "@/components/GlassCard";
import CalendarCard from "@/components/CalendarCard";
import ProgressChart from "@/components/ProgressChart";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FiUser, FiActivity, FiLogOut, FiEdit3, FiShare2, FiZap, FiAward, FiStar } from "react-icons/fi";

export default function ProfilePage() {
   const router = useRouter();
   const [logoutLoading, setLogoutLoading] = useState(false);
   const [logoutError, setLogoutError] = useState("");

  const stats = [
    { label: "Missions Sync", value: "124", icon: "✅", color: "from-emerald-500 to-teal-400" },
    { label: "Active Nodes", value: "8", icon: "🎯", color: "from-violet-500 to-indigo-400" },
    { label: "Neural Hours", value: "48h", icon: "⚡", color: "from-blue-500 to-sky-400" },
    { label: "Sync Streak", value: "12", icon: "🔥", color: "from-orange-500 to-amber-400" },
  ];

   const handleLogout = async () => {
      setLogoutLoading(true);
      setLogoutError("");

      const { error } = await supabase.auth.signOut();

      if (error) {
         setLogoutError(error.message || "Unable to logout right now.");
         setLogoutLoading(false);
         return;
      }

      router.replace("/login");
   };

  return (
    <div className="flex flex-col gap-8 animate-fade-in pb-10">
      
      {/* Header section with expanded cover photo style */}
      <GlassCard className="!p-0 overflow-hidden border-white/10 shadow-[0_40px_100px_rgba(0,0,0,0.4)] rounded-[40px]">
         <div className="h-64 bg-gradient-to-r from-violet-600/40 via-pink-500/30 to-blue-500/40 relative">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10"></div>
            <div className="absolute inset-0 flex items-center justify-center opacity-5">
               <div className="text-[12rem] font-black tracking-[-0.1em] select-none">IDENTITY</div>
            </div>
            
            <div className="absolute bottom-0 left-0 right-0 h-32 bg-linear-to-t from-[#06071a] to-transparent" />
         </div>

         <div className="px-10 pb-10 relative">
            <div className="flex flex-col md:flex-row justify-between items-end -translate-y-16 gap-8">
               <div className="flex flex-col md:flex-row items-center md:items-end gap-8 text-center md:text-left">
                  <div className="relative group">
                    <div className="w-40 h-40 rounded-[36px] bg-linear-to-br from-violet-600 to-pink-500 border-8 border-[#06071a] flex items-center justify-center text-6xl font-black shadow-2xl transition-transform group-hover:scale-105 duration-500">
                       E
                    </div>
                    <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-full bg-emerald-500 border-4 border-[#06071a] shadow-xl animate-pulse"></div>
                  </div>
                  
                  <div className="pb-4">
                     <h1 className="text-5xl font-black text-white tracking-tighter italic uppercase scale-y-95 origin-left">Explorer Chan</h1>
                     <div className="flex items-center gap-3 mt-2">
                        <span className="px-3 py-1 bg-violet-500/20 text-violet-400 font-black tracking-widest uppercase text-[10px] rounded-lg border border-violet-500/20">Lvl 24</span>
                        <div className="h-1 w-1 rounded-full bg-white/20" />
                        <p className="text-slate-400 font-bold tracking-widest uppercase text-xs">Digital Architect • Sync Pilot</p>
                     </div>
                  </div>
               </div>

               <div className="flex gap-4 pb-4">
                  <button className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-[20px] font-black text-xs uppercase tracking-widest transition-all glass-morphism border border-white/10 flex items-center gap-2">
                     <FiEdit3 />
                     Update
                  </button>
                  <button className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-[20px] font-black text-xs uppercase tracking-widest transition-all glass-morphism border border-white/10 flex items-center gap-2">
                     <FiShare2 />
                     Relay
                  </button>
                  <button
                      type="button"
                      onClick={handleLogout}
                      disabled={logoutLoading}
                      className="px-6 py-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 rounded-[20px] font-black text-xs uppercase tracking-widest transition-all border border-rose-500/20 flex items-center gap-2 disabled:opacity-50"
                  >
                      <FiLogOut />
                      {logoutLoading ? "Sync End..." : "Sync End"}
                  </button>
               </div>
            </div>

            {logoutError && (
               <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-bold animate-shake">
                  {logoutError}
               </div>
            )}
            
            <p className="text-slate-400 max-w-3xl leading-relaxed -mt-6 font-medium italic text-lg opacity-80">
               "Building digital ecosystems where fluid aesthetics meets tactical utility. Currently initializing shared focus protocols in the animeverse."
            </p>
         </div>
      </GlassCard>

      <div className="grid grid-cols-12 gap-8">
         
         {/* Stats Grid (8 columns) */}
         <div className="col-span-12 lg:col-span-8 flex flex-col gap-8">
            
            {/* Quick Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
               {stats.map((stat, idx) => (
                  <GlassCard key={idx} className="flex flex-col items-center justify-center !p-8 text-center group hover:bg-white/10 border-white/5 transition-all cursor-crosshair">
                     <span className="text-4xl mb-4 group-hover:scale-125 group-hover:rotate-12 transition-all duration-500">{stat.icon}</span>
                     <p className="text-3xl font-black text-white tracking-tighter whitespace-nowrap">{stat.value}</p>
                     <p className="text-[9px] text-slate-500 font-black uppercase tracking-[0.2em] mt-2 opacity-60">{stat.label}</p>
                  </GlassCard>
               ))}
            </div>

            {/* Achievement Section */}
            <div>
               <h3 className="text-xs font-black text-violet-400 mb-8 uppercase tracking-[0.4em] flex items-center gap-4">
                  <FiActivity size={14} />
                  Neural Patterns
                  <div className="h-px flex-1 bg-linear-to-r from-violet-600/30 to-transparent" />
               </h3>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <GlassCard className="!p-8 bg-white/5 border-white/5 group overflow-hidden">
                     <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center gap-3">
                           <div className="p-2 rounded-xl bg-violet-600/10 text-violet-400"><FiZap size={18} /></div>
                           <span className="font-black text-white text-sm uppercase italic">Frontend Relay</span>
                        </div>
                        <span className="text-[10px] font-black text-violet-400 uppercase tracking-widest bg-violet-500/10 px-2 py-1 rounded-lg">Master</span>
                     </div>
                     <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                        <div className="h-full bg-linear-to-r from-violet-600 via-pink-500 to-violet-600 w-[92%] shadow-[0_0_15px_rgba(139,92,246,0.5)]" />
                     </div>
                     <p className="text-[10px] text-slate-500 mt-4 font-bold uppercase tracking-widest">Global Top 5% Rank</p>
                  </GlassCard>
                  
                  <GlassCard className="!p-8 bg-white/5 border-white/5 group overflow-hidden">
                     <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center gap-3">
                           <div className="p-2 rounded-xl bg-pink-600/10 text-pink-400"><FiAward size={18} /></div>
                           <span className="font-black text-white text-sm uppercase italic">System Design</span>
                        </div>
                        <span className="text-[10px] font-black text-pink-400 uppercase tracking-widest bg-pink-500/10 px-2 py-1 rounded-lg">Adept</span>
                     </div>
                     <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                        <div className="h-full bg-linear-to-r from-pink-600 via-rose-500 to-pink-600 w-[68%] shadow-[0_0_15px_rgba(236,72,153,0.3)]" />
                     </div>
                     <p className="text-[10px] text-slate-500 mt-4 font-bold uppercase tracking-widest">Next Sync: +1,200 EXP</p>
                  </GlassCard>
               </div>
            </div>

            <ProgressChart title="Neural Growth Index" />

         </div>

         {/* Sidebar Widgets (4 columns) */}
         <div className="col-span-12 lg:col-span-4 flex flex-col gap-8">
            <CalendarCard />
            
            <GlassCard className="!p-8 bg-linear-to-br from-violet-600/10 via-transparent to-pink-500/5 border-white/10 relative group overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-violet-500/5 rounded-full blur-[40px]" />
               <h4 className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] mb-8 flex items-center gap-2">
                 <FiStar className="text-violet-400" />
                 Experience Sync
               </h4>
               <div className="flex items-center gap-8">
                  <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                     <svg className="w-full h-full -rotate-90">
                        <circle cx="48" cy="48" r="42" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="10" />
                        <circle cx="48" cy="48" r="42" fill="none" stroke="#8b5cf6" strokeWidth="10" strokeDasharray="264" strokeDashoffset="66" strokeLinecap="round" className="shadow-[0_0_15px_rgba(139,92,246,0.5)]" />
                     </svg>
                     <span className="absolute inset-0 flex items-center justify-center font-black text-white text-xl">75%</span>
                  </div>
                  <div>
                     <p className="text-lg font-black text-white tracking-widest uppercase italic scale-y-95 origin-left">LVL 24 Pilot</p>
                     <p className="text-xs text-slate-500 mt-1 font-bold">14,250 / 20,000 XP</p>
                     <div className="mt-4 flex gap-2">
                        <div className="px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-400 text-[8px] font-black uppercase border border-violet-500/10">Expert Sync</div>
                        <div className="px-2 py-0.5 rounded-md bg-pink-500/10 text-pink-400 text-[8px] font-black uppercase border border-pink-500/10">Active Shift</div>
                     </div>
                  </div>
               </div>
            </GlassCard>

            <GlassCard className="!p-8 bg-white/5 border-white/5">
               <h4 className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                 <FiActivity size={12} />
                 Identity Brief
               </h4>
               <p className="text-xs text-slate-400 leading-relaxed font-bold italic opacity-70">
                  "Your digital footprint is the bridge between nodes. Maintain peak sync state and proceed to the next objective with extreme prejudice."
               </p>
            </GlassCard>
         </div>

      </div>
    </div>
  );
}
