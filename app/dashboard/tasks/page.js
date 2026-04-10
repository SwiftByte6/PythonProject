"use client";

import { useState } from "react";
import GlassCard from "@/components/GlassCard";
import TaskCard from "@/components/TaskCard";
import ProgressChart from "@/components/ProgressChart";

export default function TasksPage() {
  const [tasks, setTasks] = useState([
    { id: 1, title: "Finalize Anime UI Theme", subtitle: "Apply glassmorphism to all cards", priority: "high", progress: 85, status: "In Progress" },
    { id: 2, title: "Database Schema Design", subtitle: "Create migrations for tasks and goals", priority: "medium", progress: 40, status: "In Progress" },
    { id: 3, title: "User Authentication", subtitle: "Implement NextAuth or Supabase Auth", priority: "high", progress: 0, status: "Todo" },
    { id: 4, title: "Deploy to Staging", subtitle: "Host on Vercel and check environment vars", priority: "low", status: "Done" },
    { id: 5, title: "Asset Optimization", subtitle: "Compress anime background images", priority: "low", status: "Done" },
  ]);

  const [newTask, setNewTask] = useState("");

  const activeTasks = tasks.filter(t => t.status !== "Done");
  const completedTasks = tasks.filter(t => t.status === "Done");

  return (
    <div className="flex flex-col gap-6 animate-fade-in pb-10">
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
             <span className="p-2 rounded-xl bg-violet-600/20 text-violet-400">📋</span>
             Task Management
          </h1>
          <p className="text-slate-400 text-sm font-medium mt-1">Organize your daily missions and track progress.</p>
        </div>
        <div className="flex gap-3">
           <GlassCard className="!p-3 flex items-center gap-3">
              <span className="text-lg">✅</span>
              <div>
                 <p className="text-xs text-slate-500 font-bold uppercase tracking-tighter">Completed</p>
                 <p className="text-sm font-bold text-white">{completedTasks.length} / {tasks.length}</p>
              </div>
           </GlassCard>
           <GlassCard className="!p-3 flex items-center gap-3">
              <span className="text-lg">📈</span>
              <div>
                 <p className="text-xs text-slate-500 font-bold uppercase tracking-tighter">Success Rate</p>
                 <p className="text-sm font-bold text-white">{Math.round((completedTasks.length / tasks.length) * 100)}%</p>
              </div>
           </GlassCard>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Left: Task List (8 columns) */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
           
           {/* Add Task Input */}
           <GlassCard className="!p-4 border-[#8b5cf6]/30">
              <div className="flex gap-3">
                 <input 
                    type="text" 
                    placeholder="Describe your next mission..." 
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-slate-200 outline-none focus:border-violet-500/50 transition-all font-medium"
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                 />
                 <select className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-slate-400 outline-none focus:border-violet-500/50 transition-all text-sm font-semibold cursor-pointer">
                    <option value="high">High Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="low">Low Priority</option>
                 </select>
                 <button className="btn-primary flex items-center justify-center p-2 rounded-xl aspect-square w-11 h-11">
                    <span className="text-xl">+</span>
                 </button>
              </div>
           </GlassCard>

           {/* Active Tasks */}
           <div>
              <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2 mb-4">
                 <span className="w-2 h-6 bg-pink-500 rounded-full"></span>
                 Current Missions
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {activeTasks.map(task => (
                    <TaskCard key={task.id} {...task} />
                 ))}
              </div>
           </div>

           {/* Completed Tasks */}
           <div className="opacity-60 grayscale-[0.2]">
              <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2 mb-4">
                 <span className="w-2 h-6 bg-emerald-500 rounded-full"></span>
                 Archived Memories
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {completedTasks.map(task => (
                    <TaskCard key={task.id} {...task} />
                 ))}
              </div>
           </div>

        </div>

        {/* Right: Stats & Charts (4 columns) */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
           <ProgressChart title="Task Flow" />
           <GlassCard>
              <h4 className="text-sm font-bold text-slate-200 mb-4 uppercase tracking-widest opacity-60">Productivity Tip</h4>
              <p className="text-slate-400 text-sm leading-relaxed italic">
                 "Concentrate all your thoughts upon the work at hand. The sun's rays do not burn until brought to a focus."
              </p>
              <div className="mt-4 flex justify-end">
                 <span className="text-[10px] text-violet-400 font-bold">— Alexander Graham Bell</span>
              </div>
           </GlassCard>
           
           <GlassCard glow="purple" className="flex flex-col items-center justify-center py-8 text-center bg-gradient-to-br from-violet-600/10 to-pink-500/10">
              <div className="w-16 h-16 rounded-full bg-violet-500/20 flex items-center justify-center text-3xl mb-4 border border-violet-500/30">
                 🏆
              </div>
              <h4 className="text-lg font-bold text-white mb-1">Rank Up!</h4>
              <p className="text-slate-400 text-xs px-6">Complete 3 more priority tasks to reach level 25.</p>
              <div className="w-full px-8 mt-5">
                 <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-violet-500 w-[75%]" />
                 </div>
              </div>
           </GlassCard>
        </div>
      </div>
    </div>
  );
}
