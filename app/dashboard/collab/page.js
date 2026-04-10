"use client";

import GlassCard from "@/components/GlassCard";

export default function CollabPage() {
  return (
    <div className="h-full flex items-center justify-center animate-fade-in overflow-hidden">
      
      {/* Background decoration */}
      <div className="absolute top-[20%] left-[30%] w-96 h-96 bg-violet-600/10 rounded-full blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-[20%] right-[30%] w-96 h-96 bg-pink-500/10 rounded-full blur-[120px] animate-pulse delay-1000"></div>

      <div className="relative z-10 flex flex-col items-center text-center max-w-2xl px-6">
        
        {/* Large glass card for "Coming Soon" */}
        <GlassCard glow="purple" className="!p-16 flex flex-col items-center bg-gradient-to-br from-violet-600/10 to-transparent border-violet-500/20 shadow-2xl scale-110">
           
           {/* Animated icon container */}
           <div className="relative mb-10">
              <div className="w-32 h-32 rounded-3xl bg-violet-500/10 flex items-center justify-center text-6xl shadow-inner border border-white/5 animate-float">
                 👥
              </div>
              <div className="absolute -top-4 -right-4 w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center text-xl shadow-lg border border-white/10 animate-pulse">
                ✨
              </div>
           </div>

           <h1 className="text-4xl font-black text-white mb-4 tracking-tighter">
             Collaboration <span className="gradient-text italic">Nexus</span>
           </h1>
           <p className="text-slate-400 font-medium leading-relaxed max-w-sm mb-10 italic">
             "Sync your rhythm with the squad. Real-time shared focus sessions and team milestone tracking are currently in research & development."
           </p>

           <div className="flex flex-col gap-5 w-full">
              <div className="flex justify-between items-center px-4">
                 <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest">Progress to Beta</span>
                 <span className="text-xs font-bold text-violet-400">45%</span>
              </div>
              <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden border border-white/5">
                 <div className="h-full bg-gradient-to-r from-violet-600 via-pink-500 to-violet-600 w-[45%] shadow-[0_0_15px_rgba(139,92,246,0.3)]" />
              </div>
           </div>

           <button className="btn-primary mt-12 w-full !py-4 text-sm font-bold tracking-widest uppercase">
             Join Early Access Waiting List
           </button>

           <p className="text-[10px] text-slate-500 mt-6 font-bold tracking-widest uppercase opacity-40">
             Coming Version 2.0.0
           </p>

        </GlassCard>

        {/* Feature Teasers */}
        <div className="grid grid-cols-3 gap-6 mt-16 w-full opacity-60">
           <div className="flex flex-col items-center">
              <span className="text-2xl mb-2">⚡</span>
              <p className="text-[10px] font-bold text-white uppercase tracking-tighter">Real-time Sync</p>
           </div>
           <div className="flex flex-col items-center">
              <span className="text-2xl mb-2">📡</span>
              <p className="text-[10px] font-bold text-white uppercase tracking-tighter">Shared Habit Stack</p>
           </div>
           <div className="flex flex-col items-center">
              <span className="text-2xl mb-2">💎</span>
              <p className="text-[10px] font-bold text-white uppercase tracking-tighter">Team Rewards</p>
           </div>
        </div>

      </div>
    </div>
  );
}
