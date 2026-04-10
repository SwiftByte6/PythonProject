"use client";

import GlassCard from "@/components/GlassCard";
import TaskCard from "@/components/TaskCard";
import GoalCard from "@/components/GoalCard";
import CalendarCard from "@/components/CalendarCard";
import TeamCard from "@/components/TeamCard";
import ProgressChart from "@/components/ProgressChart";

export default function TodayPage() {
  return (
    <div className="grid grid-cols-12 gap-5 animate-fade-in">
      {/* Left Column: Tasks and Progress (8 columns) */}
      <div className="col-span-12 lg:col-span-8 flex flex-col gap-5">
        
        {/* Top welcome row */}
        <div className="flex justify-between items-center mb-1">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight mb-1">Today's Overview</h1>
            <p className="text-slate-400 text-sm font-medium">You have <span className="text-violet-400">4 tasks</span> to complete today.</p>
          </div>
          <button className="btn-primary flex items-center gap-2 group">
            <span className="text-lg group-hover:rotate-12 transition-transform">📅</span>
            <span>View Schedule</span>
          </button>
        </div>

        {/* Feature Cards Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
           <ProgressChart title="Weekly Productivity" />
           <div className="flex flex-col gap-5">
              <GoalCard 
                title="Q2 Master Goal" 
                current={7} 
                target={10} 
                progress={70} 
                color="pink" 
                icon="🏯"
              />
              <div className="grid grid-cols-2 gap-5">
                 <GlassCard hover className="flex flex-col items-center justify-center p-4 text-center">
                    <span className="text-2xl mb-1">🔥</span>
                    <span className="text-lg font-bold text-white">12 Day</span>
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Streak</span>
                 </GlassCard>
                 <GlassCard hover className="flex flex-col items-center justify-center p-4 text-center">
                    <span className="text-2xl mb-1">⭐</span>
                    <span className="text-lg font-bold text-white">2,450</span>
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Points</span>
                 </GlassCard>
              </div>
           </div>
        </div>

        {/* Today's Tasks Section */}
        <div className="mt-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
              <span className="w-2 h-6 bg-violet-600 rounded-full"></span>
              Priority Missions
            </h3>
            <span className="text-xs text-violet-400 font-bold hover:underline cursor-pointer">View All Tasks</span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TaskCard 
              title="Design System Update" 
              subtitle="Update Figma tokens for Life OS" 
              priority="high" 
              progress={45}
            />
            <TaskCard 
              title="Team Sync" 
              subtitle="Weekly standup with the squad" 
              priority="medium" 
              status="In Progress"
            />
            <TaskCard 
              title="API Integration" 
              subtitle="Connect dashboard to backend" 
              priority="high" 
              progress={12}
            />
            <TaskCard 
              title="Research Report" 
              subtitle="Analyze user feedback tags" 
              priority="low" 
              status="Done"
            />
          </div>
        </div>
      </div>

      {/* Right Column: Widgets and Profile (4 columns) */}
      <div className="col-span-12 lg:col-span-4 flex flex-col gap-5">
        
        {/* Profile/Quick Info */}
        <GlassCard className="p-0 overflow-hidden">
           <div className="h-24 bg-gradient-to-r from-violet-600/30 to-pink-500/30 relative">
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20"></div>
           </div>
           <div className="px-6 pb-6 relative">
              <div className="flex justify-between items-end -translate-y-8">
                 <div className="w-18 h-18 rounded-2xl bg-gradient-to-br from-violet-600 to-pink-500 border-4 border-[#06071a] flex items-center justify-center text-2xl font-bold shadow-xl">
                    E
                 </div>
                 <div className="flex gap-2 mb-2">
                    <span className="badge badge-purple text-[9px]">Lvl 24</span>
                    <span className="badge badge-pink text-[9px]">Pro</span>
                 </div>
              </div>
              <div className="-mt-4">
                 <h2 className="text-xl font-bold text-white">Explorer Chan</h2>
                 <p className="text-slate-500 text-sm font-medium">Digital Architect & Dreamer</p>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-200/5 pt-5">
                 <div className="text-center">
                    <p className="text-lg font-bold text-white">124</p>
                    <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Done</p>
                 </div>
                 <div className="text-center border-x border-slate-200/5">
                    <p className="text-lg font-bold text-white">32</p>
                    <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Goals</p>
                 </div>
                 <div className="text-center">
                    <p className="text-lg font-bold text-white">12</p>
                    <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">Streak</p>
                 </div>
              </div>
           </div>
        </GlassCard>

        {/* Calendar Widget */}
        <CalendarCard />

        {/* Team Members */}
        <TeamCard />

      </div>
    </div>
  );
}
