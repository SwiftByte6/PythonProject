"use client";

import { useEffect, useMemo, useState } from "react";
import GlassCard from "@/components/GlassCard";
import { FiPlus, FiCheck, FiBarChart2, FiCheckCircle, FiTrash2, FiClock, FiAlertCircle } from "react-icons/fi";

const API_BASE_URL = process.env.NEXT_PUBLIC_TODO_API_BASE_URL || "http://localhost:8000";

const priorityConfig = {
  high: { color: "from-rose-500 to-pink-500", label: "High" },
  medium: { color: "from-amber-500 to-orange-400", label: "Med" },
  low: { color: "from-emerald-500 to-teal-400", label: "Low" },
};

function toTaskCardModel(todo) {
   return {
      id: todo.id,
      title: todo.title,
      subtitle: todo.description || "No mission brief",
      priority: todo.priority || "medium",
      progress: todo.completed ? 100 : 0,
      status: todo.completed ? "Done" : "Todo",
      completed: todo.completed,
   };
}

export default function TasksPage() {
   const [tasks, setTasks] = useState([]);
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState("");
   const [submitting, setSubmitting] = useState(false);

  const [newTask, setNewTask] = useState("");
   const [newDescription, setNewDescription] = useState("");
   const [newPriority, setNewPriority] = useState("medium");

   const activeTasks = useMemo(() => tasks.filter((t) => t.status !== "Done"), [tasks]);
   const completedTasks = useMemo(() => tasks.filter((t) => t.status === "Done"), [tasks]);

   const successRate = tasks.length ? Math.round((completedTasks.length / tasks.length) * 100) : 0;

   async function loadTodos() {
      setLoading(true);
      setError("");
      try {
         const response = await fetch(`${API_BASE_URL}/todos`, { cache: "no-store" });
         if (!response.ok) {
            throw new Error("Failed to fetch todos");
         }
         const data = await response.json();
         setTasks(data.map(toTaskCardModel));
      } catch (err) {
         setError(err instanceof Error ? err.message : "Failed to load todos");
      } finally {
         setLoading(false);
      }
   }

   useEffect(() => {
      loadTodos();
   }, []);

   async function handleCreateTask() {
      if (!newTask.trim()) {
         return;
      }

      setSubmitting(true);
      setError("");
      try {
         const response = await fetch(`${API_BASE_URL}/todos`, {
            method: "POST",
            headers: {
               "Content-Type": "application/json",
            },
            body: JSON.stringify({
               title: newTask,
               description: newDescription,
               priority: newPriority,
               completed: false,
            }),
         });

         if (!response.ok) {
            throw new Error("Failed to create todo");
         }

         const created = await response.json();
         setTasks((prev) => [toTaskCardModel(created), ...prev]);
         setNewTask("");
         setNewDescription("");
         setNewPriority("medium");
      } catch (err) {
         setError(err instanceof Error ? err.message : "Failed to create todo");
      } finally {
         setSubmitting(false);
      }
   }

   async function handleToggleTask(task) {
      setError("");
      try {
         const response = await fetch(`${API_BASE_URL}/todos/${task.id}`, {
            method: "PUT",
            headers: {
               "Content-Type": "application/json",
            },
            body: JSON.stringify({ completed: !task.completed }),
         });

         if (!response.ok) {
            throw new Error("Failed to update todo");
         }

         const updated = await response.json();
         const model = toTaskCardModel(updated);
         setTasks((prev) => prev.map((item) => (item.id === model.id ? model : item)));
      } catch (err) {
         setError(err instanceof Error ? err.message : "Failed to update todo");
      }
   }

   async function handleDeleteTask(id) {
      setError("");
      try {
         const response = await fetch(`${API_BASE_URL}/todos/${id}`, {
            method: "DELETE",
         });

         if (!response.ok) {
            throw new Error("Failed to delete todo");
         }

         setTasks((prev) => prev.filter((task) => task.id !== id));
      } catch (err) {
         setError(err instanceof Error ? err.message : "Failed to delete todo");
      }
   }

  return (
    <div className="flex flex-col gap-8 animate-fade-in pb-10">
      {/* Header section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-4xl font-black text-white tracking-tight flex items-center gap-4">
             Command Center
             <span className="p-2.5 rounded-2xl bg-violet-600/10 text-violet-400 border border-violet-500/10 shadow-lg">
               <FiBarChart2 size={24} />
             </span>
          </h1>
          <p className="text-slate-400 font-medium mt-2 tracking-wide uppercase text-[10px] opacity-60">Syncing missions across the network</p>
        </div>
        
        <div className="flex gap-4">
           <GlassCard className="!py-3 !px-5 bg-white/5 border-white/5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <FiCheckCircle size={18} />
              </div>
              <div>
                 <div className="text-lg font-black text-white leading-none">{completedTasks.length}</div>
                 <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Archived</div>
              </div>
           </GlassCard>
           <GlassCard className="!py-3 !px-5 bg-white/5 border-white/5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-violet-500/10 text-violet-400 flex items-center justify-center">
                <FiClock size={18} />
              </div>
              <div>
                 <div className="text-lg font-black text-white leading-none">{successRate}%</div>
                 <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Sync Rate</div>
              </div>
           </GlassCard>
        </div>
      </div>

      {error && (
        <GlassCard className="!p-4 bg-rose-500/10 border-rose-500/20 flex items-center gap-3">
          <FiAlertCircle className="text-rose-400" />
          <p className="text-sm text-rose-300 font-bold">{error}</p>
        </GlassCard>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-12 gap-8">
        {/* Left: Command Console (8 columns) */}
        <div className="col-span-12 lg:col-span-8 space-y-8">
           
           {/* New Mission Input */}
           <GlassCard className="!p-6 bg-linear-to-br from-violet-600/10 to-transparent border-white/15">
              <div className="flex flex-col gap-4">
                <div className="flex gap-4">
                  <input
                      type="text"
                      placeholder="Identify your next target..." 
                      className="flex-1 bg-white/5 border border-white/10 rounded-[20px] px-6 py-4 text-white placeholder-white/20 outline-none focus:border-violet-500/40 focus:bg-white/10 transition-all font-bold text-lg"
                      value={newTask}
                      onChange={(e) => setNewTask(e.target.value)}
                  />
                  <button
                      onClick={handleCreateTask}
                      disabled={submitting || !newTask.trim()}
                      className="aspect-square h-16 w-16 bg-violet-500 hover:bg-violet-400 text-white rounded-[20px] flex items-center justify-center transition-all shadow-xl active:scale-95 disabled:opacity-50"
                  >
                      <FiPlus size={28} />
                  </button>
                </div>
                
                <div className="flex flex-col sm:flex-row gap-4">
                  <input
                      type="text"
                      placeholder="Mission parameters (optional)"
                      className="flex-1 bg-white/5 border border-white/10 rounded-2xl px-5 py-3 text-sm text-slate-300 outline-none focus:border-violet-500/30 transition-all font-medium"
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                  />
                  <div className="relative">
                    <select
                        className="bg-white/5 border border-white/10 rounded-2xl px-5 py-3 text-xs font-bold text-slate-400 outline-none focus:border-violet-500/30 transition-all cursor-pointer appearance-none uppercase tracking-widest min-w-[140px]"
                        value={newPriority}
                        onChange={(e) => setNewPriority(e.target.value)}
                    >
                        <option value="high" className="bg-[#06071a]">High Priority</option>
                        <option value="medium" className="bg-[#06071a]">Medium Priority</option>
                        <option value="low" className="bg-[#06071a]">Low Priority</option>
                    </select>
                  </div>
                </div>
              </div>
           </GlassCard>

           {/* Task List */}
           <div className="space-y-4">
              <h2 className="text-lg font-black text-white/60 mb-6 uppercase tracking-[0.3em] flex items-center gap-3">
                 <span className="w-1.5 h-6 bg-pink-500 rounded-full shadow-[0_0_10px_rgba(236,72,153,0.5)]"></span>
                 Active Missions
              </h2>
              
              {loading ? (
                <div className="flex items-center justify-center py-20 bg-white/5 rounded-[40px] border border-white/5 border-dashed">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-500"></div>
                </div>
              ) : activeTasks.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-2">
                   {activeTasks.map((task) => (
                      <article 
                        key={task.id} 
                        className="group relative overflow-hidden rounded-[32px] border border-white/10 bg-white/5 p-6 transition-all duration-300 hover:bg-white/10 hover:border-white/20 hover:-translate-y-1 shadow-lg"
                      >
                         <div className="flex items-center justify-between mb-4">
                            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest text-white bg-linear-to-r ${priorityConfig[task.priority].color}`}>
                              {priorityConfig[task.priority].label}
                            </span>
                            <button 
                              onClick={() => handleDeleteTask(task.id)}
                              className="p-2 opacity-0 group-hover:opacity-100 text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                            >
                               <FiTrash2 size={14} />
                            </button>
                         </div>
                         <h4 className="text-xl font-black text-white leading-tight mb-2 tracking-tight group-hover:text-violet-300 transition-colors uppercase italic scale-y-95 origin-left">
                           {task.title}
                         </h4>
                         <p className="text-xs text-slate-500 font-medium mb-6 line-clamp-2 italic">"{task.subtitle}"</p>
                         
                         <div className="flex items-center justify-between">
                            <button 
                              onClick={() => handleToggleTask(task)}
                              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 text-[10px] font-black uppercase text-white hover:bg-emerald-500 hover:text-white transition-all scale-95 origin-left border border-white/5"
                            >
                              <FiCheck size={14} />
                              Log Completion
                            </button>
                         </div>
                      </article>
                   ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 bg-white/5 rounded-[40px] border border-white/5 border-dashed text-center">
                   <div className="text-4xl mb-4">🌌</div>
                   <p className="text-sm font-bold text-white/30 tracking-widest uppercase">Deep space silence. No active missions.</p>
                </div>
              )}
           </div>

           {/* Completed Feed */}
           {completedTasks.length > 0 && (
             <div className="opacity-50 hover:opacity-100 transition-opacity duration-500">
                <h2 className="text-lg font-black text-white/60 mb-6 uppercase tracking-[0.3em] flex items-center gap-3">
                   <span className="w-1.5 h-6 bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)]"></span>
                   Archived History
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                   {completedTasks.slice(0, 6).map((task) => (
                      <div key={task.id} className="p-4 rounded-[24px] bg-white/5 border border-white/5 line-through decoration-white/20 flex items-center gap-3">
                        <div className="w-6 h-6 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center shrink-0">
                          <FiCheck size={10} />
                        </div>
                        <span className="text-[11px] font-bold text-white/40 truncate italic">{task.title}</span>
                      </div>
                   ))}
                </div>
             </div>
           )}
        </div>

        {/* Right Info Panel (4 columns) */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
           <GlassCard className="!p-8 text-center bg-linear-to-b from-violet-600/10 to-transparent border-violet-500/10 overflow-hidden relative group">
              <div className="absolute inset-0 bg-violet-600/5 blur-3xl rounded-full translate-y-12 group-hover:translate-y-6 transition-transform" />
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-20 h-20 rounded-[28px] bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-4xl mb-6 shadow-inner">🏆</div>
                <h3 className="text-2xl font-black text-white mb-2 tracking-tight">Sync Mastery</h3>
                <p className="text-sm text-slate-400 font-medium leading-relaxed mb-8 italic">
                  "Your ability to orchestrate complex missions defines your rank. Proceed with precision."
                </p>
                <div className="w-full space-y-4">
                  <div className="flex justify-between items-center text-[10px] font-black uppercase text-violet-400 text-left">
                     <span>Rank: Pilot Class B</span>
                     <span>850 XP to rank up</span>
                  </div>
                  <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                     <div className="h-full bg-gradient-to-r from-violet-600 to-pink-500 w-[72%] shadow-[0_0_15px_rgba(139,92,246,0.5)]" />
                  </div>
                </div>
              </div>
           </GlassCard>

           <GlassCard className="!p-6 bg-white/5 border-white/5">
              <h4 className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] mb-4">Command Broadcast</h4>
              <p className="text-xs text-slate-400 leading-relaxed font-bold italic">
                 "Orchestration is the bridge between intention and reality. Keep your deck clean, keep your head focused."
              </p>
              <div className="mt-4 flex justify-end">
                 <span className="text-[9px] text-violet-400 font-extrabold tracking-widest uppercase">— SYSTEM CORE</span>
              </div>
           </GlassCard>
        </div>
      </div>
    </div>
  );
}
