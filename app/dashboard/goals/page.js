"use client";

import GlassCard from "@/components/GlassCard";
import GoalCard from "@/components/GoalCard";
import { FiTarget, FiTrendingUp, FiMap, FiAward, FiPlus } from "react-icons/fi";

export default function GoalsPage() {
  const goals = [
    { title: "Master React Canvas", icon: "🎨", progress: 85, target: "15 chapters", current: "12", color: "blue" },
    { title: "Body Transformation", icon: "💪", progress: 45, target: "20kg", current: "9kg", color: "pink" },
    { title: "SDR Language Prep", icon: "🇯🇵", progress: 20, target: "2000 kanji", current: "400", color: "purple" },
    { title: "Financial Freedom", icon: "💰", progress: 65, target: "$10k savings", current: "$6.5k", color: "teal" },
  ];

  const milestones = [
    { title: "Complete design system", date: "April 15", status: "completed" },
    { title: "Beta feature set", date: "May 1", status: "in-progress" },
    { title: "Official public release", date: "June 12", status: "upcoming" },
  ];

  return (
    <div className="flex flex-col gap-8 animate-fade-in pb-10">
      
      {/* Page Header */}
      <GlassCard className="!p-8 bg-linear-to-r from-violet-600/10 via-pink-500/5 to-transparent border-white/10 overflow-hidden relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-violet-500/10 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/2" />
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
          <div>
            <h1 className="text-4xl font-black text-white tracking-tight flex items-center gap-4">
               Strategic Vision
               <span className="p-2.5 rounded-2xl bg-violet-500/20 text-violet-300 border border-violet-500/20 shadow-lg">
                 <FiTarget size={24} />
               </span>
            </h1>
            <p className="text-slate-400 font-bold mt-2 tracking-widest uppercase text-[10px] opacity-60">Mapping the long-term trajectory</p>
          </div>
          <button className="px-6 py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-2xl font-black text-sm flex items-center gap-2 transition-all shadow-[0_10px_20px_rgba(124,58,237,0.3)] active:scale-95">
             <FiPlus size={20} />
             <span>NEW OBJECTIVE</span>
          </button>
        </div>
      </GlassCard>

      <div className="grid grid-cols-12 gap-8">
        
        {/* Main Goals Grid (8 columns) */}
        <div className="col-span-12 lg:col-span-8 space-y-10">
           
           {/* Section 1: Active Goals */}
           <div>
              <div className="flex items-center gap-4 mb-8">
                 <h2 className="text-xs font-black uppercase tracking-[0.4em] text-violet-400 whitespace-nowrap">Current Pursuits</h2>
                 <div className="h-0.5 w-full bg-linear-to-r from-violet-600/30 to-transparent" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {goals.map((goal, idx) => (
                    <GoalCard key={idx} {...goal} className="hover:-translate-y-1 transition-transform cursor-pointer" />
                 ))}
              </div>
           </div>

           {/* Section 2: Milestone Tracker */}
           <div>
              <h3 className="text-lg font-black text-white flex items-center gap-3 mb-8 uppercase tracking-widest">
                 <span className="p-2 rounded-xl bg-pink-500/10 text-pink-400 shadow-[0_0_15px_rgba(236,72,153,0.2)]">
                   <FiMap size={18} />
                 </span>
                 Project Timeline
              </h3>
              <div className="flex flex-col gap-4 relative pl-8">
                 {/* Connection line */}
                 <div className="absolute left-[45px] top-6 bottom-6 w-0.5 bg-white/5" />
                 
                 {milestones.map((ms, idx) => (
                    <GlassCard key={idx} className="!py-5 !px-8 flex items-center gap-6 group hover:bg-white/10 transition-colors border-white/5 relative">
                       <div className={`
                          absolute left-[-22px] w-4 h-4 rounded-full z-10 
                          ${ms.status === "completed" ? "bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.4)]" : 
                            ms.status === "in-progress" ? "bg-violet-500 shadow-[0_0_15px_rgba(139,92,246,0.4)] animate-pulse" : 
                            "bg-white/10 border border-white/10"}
                       `} />
                       
                       <div className="flex-1">
                          <h4 className="text-sm font-black text-white group-hover:text-violet-300 transition-colors tracking-tight uppercase italic">{ms.title}</h4>
                          <p className="text-[10px] font-bold text-slate-500 mt-1 uppercase tracking-widest">{ms.date}</p>
                       </div>
                       
                       <div className={`
                          px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest
                          ${ms.status === "completed" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : 
                            ms.status === "in-progress" ? "bg-violet-500/10 text-violet-400 border border-violet-500/20" : "bg-white/5 text-slate-500 border border-white/5"}
                       `}>
                          {ms.status.replace("-", " ")}
                       </div>
                    </GlassCard>
                 ))}
              </div>
           </div>

        </div>

        {/* Right Info Panel (4 columns) */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
           <GlassCard className="!p-8 text-center bg-linear-to-b from-violet-600/15 via-transparent to-transparent border-violet-500/10 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-pink-500/5 rounded-full blur-[40px] group-hover:bg-pink-500/10 transition-colors" />
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-20 h-20 rounded-[32px] bg-violet-600/10 border border-violet-500/10 flex items-center justify-center text-4xl mb-6 shadow-inner animate-float">🔮</div>
                <h3 className="text-2xl font-black text-white mb-2 tracking-tight">Sync Review</h3>
                <p className="text-sm text-slate-400 font-medium leading-relaxed mb-8 italic">
                   "You are currently on track to hit <span className="text-white font-black">75%</span> of your major targets by end of cycle."
                </p>
                <div className="w-full p-6 bg-white/5 rounded-[32px] border border-white/5 group-hover:border-white/10 transition-colors">
                   <div className="flex justify-between items-center mb-3">
                      <span className="text-[10px] uppercase font-black text-slate-500 tracking-[0.2em]">Overall Velocity</span>
                      <span className="text-xs font-black text-white italic">72%</span>
                   </div>
                   <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                      <div className="h-full bg-linear-to-r from-violet-600 via-pink-500 to-violet-600 w-[72%] shadow-[0_0_15px_rgba(139,92,246,0.3)]" />
                   </div>
                </div>
              </div>
           </GlassCard>

           <GlassCard className="!p-0 overflow-hidden bg-white/5 border-white/5">
              <div className="p-6 border-b border-white/5 bg-white/5">
                 <h4 className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] flex items-center gap-2">
                   <FiTrendingUp className="text-violet-400" />
                   Status Upgrades
                 </h4>
              </div>
              <div className="p-6 space-y-6">
                 <div className="flex items-center gap-4 group cursor-help">
                    <div className="w-12 h-12 rounded-2xl bg-orange-500/10 flex items-center justify-center text-2xl border border-orange-500/10 group-hover:scale-110 transition-transform">🔥</div>
                    <div>
                       <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Momentum Bonus</p>
                       <p className="text-[11px] text-white/80 mt-1 font-bold italic leading-tight">12 DAY STREAK ACTIVE</p>
                    </div>
                 </div>
                 <div className="flex items-center gap-4 group cursor-help">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-2xl border border-indigo-500/10 group-hover:scale-110 transition-transform">🧬</div>
                    <div>
                       <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Synergy Protocol</p>
                       <p className="text-[11px] text-white/80 mt-1 font-bold italic leading-tight">+50 EXP NEXT SYNC</p>
                    </div>
                 </div>
                 <div className="flex items-center gap-4 group cursor-help">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-2xl border border-emerald-500/10 group-hover:scale-110 transition-transform">💎</div>
                    <div>
                       <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Legendary Badge</p>
                       <p className="text-[11px] text-white/80 mt-1 font-bold italic leading-tight">LOCKED (3 MISSIONS)</p>
                    </div>
                 </div>
              </div>
           </GlassCard>
        </div>
      </div>
    </div>
  );
}
