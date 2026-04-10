"use client";

import GlassCard from "@/components/GlassCard";
import GoalCard from "@/components/GoalCard";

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
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
             <span className="p-2 rounded-xl bg-violet-600/20 text-violet-400">🎯</span>
             Strategic Objectives
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">Focus on what matters most for the long run.</p>
        </div>
        <button className="btn-primary flex items-center gap-2">
           <span className="text-xl">+</span>
           <span>Define New Goal</span>
        </button>
      </div>

      <div className="grid grid-cols-12 gap-8">
        
        {/* Main Goals Grid (8 columns) */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-8">
           
           {/* Section 1: Active Goals */}
           <div>
              <div className="flex items-center gap-3 mb-6">
                 <div className="h-0.5 flex-1 bg-gradient-to-r from-violet-600/50 to-transparent" />
                 <h2 className="text-sm font-bold uppercase tracking-[0.2em] text-violet-400">Current Pursuits</h2>
                 <div className="h-0.5 flex-1 bg-gradient-to-l from-violet-600/50 to-transparent" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                 {goals.map((goal, idx) => (
                    <GoalCard key={idx} {...goal} />
                 ))}
              </div>
           </div>

           {/* Section 2: Milestone Tracker */}
           <div>
              <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2 mb-6">
                 <span className="w-2 h-6 bg-pink-500 rounded-full"></span>
                 Project Timeline
              </h3>
              <div className="flex flex-col gap-4 relative">
                 {/* Connection line */}
                 <div className="absolute left-[27px] top-6 bottom-6 w-0.5 bg-white/5" />
                 
                 {milestones.map((ms, idx) => (
                    <GlassCard key={idx} hover className="!py-4 !px-6 flex items-center gap-6 group">
                       <div className={`
                          w-3.5 h-3.5 rounded-full z-10 
                          ${ms.status === "completed" ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" : 
                            ms.status === "in-progress" ? "bg-violet-500 shadow-[0_0_10px_rgba(139,92,246,0.5)] animate-pulse" : 
                            "bg-slate-700"}
                       `} />
                       <div className="flex-1">
                          <h4 className="text-sm font-bold text-slate-200 group-hover:text-white transition-colors capitalize">{ms.title}</h4>
                          <p className="text-xs text-slate-500 mt-0.5">{ms.date}</p>
                       </div>
                       <span className={`
                          badge text-[9px] 
                          ${ms.status === "completed" ? "badge-teal" : 
                            ms.status === "in-progress" ? "badge-purple" : "badge-blue opacity-40"}
                       `}>
                          {ms.status.replace("-", " ")}
                       </span>
                    </GlassCard>
                 ))}
              </div>
           </div>

        </div>

        {/* Right Info Panel (4 columns) */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
           <GlassCard className="text-center p-8 bg-gradient-to-b from-violet-600/10 to-transparent border-violet-500/10">
              <span className="text-4xl mb-4 block">🔮</span>
              <h3 className="text-xl font-black text-white mb-2">Quarterly Review</h3>
              <p className="text-sm text-slate-400 leading-relaxed mb-6">
                 You are currently on track to hit 75% of your major goals by the end of June.
              </p>
              <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                 <div className="flex justify-between items-center mb-1">
                    <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Overall Success</span>
                    <span className="text-xs font-bold text-white">72%</span>
                 </div>
                 <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-violet-600 to-pink-500 w-[72%]" />
                 </div>
              </div>
           </GlassCard>

           <GlassCard className="p-0 overflow-hidden">
              <div className="p-5 border-b border-white/5">
                 <h4 className="text-sm font-bold text-slate-200 uppercase tracking-widest">Streaks & Powerups</h4>
              </div>
              <div className="p-5 flex flex-col gap-4">
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center text-xl">🔥</div>
                    <div>
                       <p className="text-xs text-slate-500 font-bold">12 DAY STREAK</p>
                       <p className="text-[10px] text-slate-400 mt-0.5">Keep it up to unlock "Legendary" badge.</p>
                    </div>
                 </div>
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center text-xl">🧬</div>
                    <div>
                       <p className="text-xs text-slate-500 font-bold">SYNERGY BONUS</p>
                       <p className="text-[10px] text-slate-400 mt-0.5">+50 EXP for completing 2 related goals.</p>
                    </div>
                 </div>
              </div>
           </GlassCard>
        </div>
      </div>
    </div>
  );
}
