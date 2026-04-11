"use client";

import GlassCard from "@/components/GlassCard";
import CalendarCard from "@/components/CalendarCard";
import ProgressChart from "@/components/ProgressChart";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ProfilePage() {
   const router = useRouter();
   const [logoutLoading, setLogoutLoading] = useState(false);
   const [logoutError, setLogoutError] = useState("");

  const stats = [
    { label: "Tasks Completed", value: "124", icon: "✅", color: "from-emerald-500 to-teal-400" },
    { label: "Active Goals", value: "8", icon: "🎯", color: "from-violet-500 to-indigo-400" },
    { label: "Focus Hours", value: "48h", icon: "⏱️", color: "from-blue-500 to-sky-400" },
    { label: "Day Streak", value: "12", icon: "🔥", color: "from-orange-500 to-amber-400" },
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
      
      {/* Header section with cover photo style */}
      <GlassCard className="p-0 overflow-hidden border-violet-500/20 shadow-2xl">
         <div className="h-48 bg-gradient-to-r from-[#7c3aed]/40 via-[#db2777]/30 to-[#38bdf8]/40 relative">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20"></div>
            <div className="absolute inset-0 flex items-center justify-center">
               <div className="text-white/10 text-9xl font-black select-none tracking-tighter">PROFILE</div>
            </div>
         </div>
         <div className="px-10 pb-10 relative">
            <div className="flex flex-col md:flex-row justify-between items-end -translate-y-12 gap-6">
               <div className="flex flex-col md:flex-row items-center md:items-end gap-6 text-center md:text-left">
                  <div className="w-32 h-32 rounded-3xl bg-gradient-to-br from-violet-600 to-pink-500 border-8 border-[#06071a] flex items-center justify-center text-5xl font-black shadow-2xl relative">
                     E
                     <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-emerald-500 border-4 border-[#06071a] shadow-lg"></div>
                  </div>
                  <div className="pb-2">
                     <h1 className="text-4xl font-extrabold text-white tracking-tight">Explorer Chan</h1>
                     <p className="text-violet-400 font-bold tracking-widest uppercase text-xs mt-1">Lvl 24 • Digital Architect</p>
                  </div>
               </div>
                      <div className="flex gap-3 pb-2">
                           <button className="btn-primary py-2.5! px-6! text-sm">Edit Profile</button>
                           <button className="btn-ghost py-2.5! px-6! text-sm border-white/10">Share</button>
                           <button
                              type="button"
                              onClick={handleLogout}
                              disabled={logoutLoading}
                              className="btn-ghost py-2.5! px-6! text-sm border-red-400/30 text-red-200 hover:bg-red-500/20 disabled:opacity-60"
                           >
                              {logoutLoading ? "Logging out..." : "Logout"}
                           </button>
               </div>
            </div>

                  {logoutError ? (
                     <p className="-mt-3 mb-4 rounded-lg border border-red-300/20 bg-red-500/15 px-3 py-2 text-sm text-red-100">
                        {logoutError}
                     </p>
                  ) : null}
            
            <p className="text-slate-400 max-w-2xl leading-relaxed -mt-4 font-medium italic">
               "Building digital worlds where aesthetics meets utility. Currently focused on mastering glassmorphism and real-time collaboration systems in the animeverse."
            </p>
         </div>
      </GlassCard>

      <div className="grid grid-cols-12 gap-8">
         
         {/* Stats Grid (8 columns) */}
         <div className="col-span-12 lg:col-span-8 flex flex-col gap-8">
            
            {/* Quick Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
               {stats.map((stat, idx) => (
                  <GlassCard key={idx} hover className="flex flex-col items-center justify-center p-6 text-center group">
                     <span className="text-3xl mb-3 group-hover:scale-110 transition-transform">{stat.icon}</span>
                     <p className="text-2xl font-black text-white">{stat.value}</p>
                     <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">{stat.label}</p>
                  </GlassCard>
               ))}
            </div>

            {/* Achievement Section */}
            <div>
               <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2 mb-6 uppercase tracking-wider">
                  <span className="w-2 h-6 bg-pink-500 rounded-full"></span>
                  Skill Mastery
               </h3>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <GlassCard className="p-6">
                     <div className="flex justify-between items-center mb-4">
                        <span className="font-bold text-white text-sm">Frontend Engineering</span>
                        <span className="text-xs font-bold text-violet-400">Master</span>
                     </div>
                     <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-violet-600 to-violet-400 w-[92%]" />
                     </div>
                     <p className="text-[11px] text-slate-500 mt-3 font-medium">Top 5% of users in this category</p>
                  </GlassCard>
                  <GlassCard className="p-6">
                     <div className="justify-between flex items-center mb-4">
                        <span className="font-bold text-white text-sm">Strategic Planning</span>
                        <span className="text-xs font-bold text-pink-400">Adept</span>
                     </div>
                     <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-pink-600 to-pink-400 w-[68%]" />
                     </div>
                     <p className="text-[11px] text-slate-500 mt-3 font-medium">Next level in 1,200 EXP</p>
                  </GlassCard>
               </div>
            </div>

            <ProgressChart title="Personal Growth Index" />

         </div>

         {/* Sidebar Widgets (4 columns) */}
         <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
            <CalendarCard />
            <GlassCard className="p-6">
               <h4 className="text-sm font-bold text-slate-200 uppercase tracking-widest mb-6">Experience Points</h4>
               <div className="flex items-center gap-5">
                  <div className="relative w-20 h-20 flex items-center justify-center">
                     <svg className="w-full h-full -rotate-90">
                        <circle cx="40" cy="40" r="36" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
                        <circle cx="40" cy="40" r="36" fill="none" stroke="#8b5cf6" strokeWidth="8" strokeDasharray="226" strokeDashoffset="56" strokeLinecap="round" />
                     </svg>
                     <span className="absolute inset-0 flex items-center justify-center font-bold text-white text-lg">75%</span>
                  </div>
                  <div>
                     <p className="text-sm font-bold text-slate-200">LVL 24 Digital Nomad</p>
                     <p className="text-xs text-slate-500 mt-1">14,250 / 20,000 XP</p>
                     <div className="mt-3 flex gap-2">
                        <div className="badge badge-purple text-[8px]">Expert</div>
                        <div className="badge badge-pink text-[8px]">Tuned In</div>
                     </div>
                  </div>
               </div>
            </GlassCard>
         </div>

      </div>
    </div>
  );
}
