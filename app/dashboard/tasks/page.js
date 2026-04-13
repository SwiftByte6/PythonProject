"use client";

import { useEffect, useMemo, useState } from "react";
import GlassCard from "@/components/GlassCard";
import TaskCard from "@/components/TaskCard";
import ProgressChart from "@/components/ProgressChart";

const API_BASE_URL = process.env.NEXT_PUBLIC_TODO_API_BASE_URL || "http://localhost:8000";

function toTaskCardModel(todo) {
   return {
      id: todo.id,
      title: todo.title,
      subtitle: todo.description || "No description",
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
           <GlassCard className="p-3! flex items-center gap-3">
              <span className="text-lg">✅</span>
              <div>
                 <p className="text-xs text-slate-500 font-bold uppercase tracking-tighter">Completed</p>
                 <p className="text-sm font-bold text-white">{completedTasks.length} / {tasks.length}</p>
              </div>
           </GlassCard>
           <GlassCard className="p-3! flex items-center gap-3">
              <span className="text-lg">📈</span>
              <div>
                 <p className="text-xs text-slate-500 font-bold uppercase tracking-tighter">Success Rate</p>
                         <p className="text-sm font-bold text-white">{successRate}%</p>
              </div>
           </GlassCard>
        </div>
      </div>

         {error && (
            <GlassCard className="p-3! border border-rose-400/40">
               <p className="text-sm text-rose-300 font-semibold">{error}</p>
            </GlassCard>
         )}

      <div className="grid grid-cols-12 gap-6">
        {/* Left: Task List (8 columns) */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
           
           {/* Add Task Input */}
           <GlassCard className="p-4! border-[#8b5cf6]/30">
              <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr_auto_auto] gap-3">
                 <input
                    type="text"
                    placeholder="Describe your next mission..." 
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-slate-200 outline-none focus:border-violet-500/50 transition-all font-medium"
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                 />
                 <input
                    type="text"
                    placeholder="Optional details"
                    className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-slate-200 outline-none focus:border-violet-500/50 transition-all font-medium"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                 />
                 <select
                    className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-slate-400 outline-none focus:border-violet-500/50 transition-all text-sm font-semibold cursor-pointer"
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value)}
                 >
                    <option value="high">High Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="low">Low Priority</option>
                 </select>
                 <button
                    onClick={handleCreateTask}
                    disabled={submitting || !newTask.trim()}
                    className="btn-primary flex items-center justify-center p-2 rounded-xl aspect-square w-11 h-11 disabled:opacity-50"
                 >
                    <span className="text-xl">+</span>
                 </button>
              </div>
           </GlassCard>

           {loading && <p className="text-sm text-slate-400">Loading todos...</p>}

           {/* Active Tasks */}
           <div>
              <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2 mb-4">
                 <span className="w-2 h-6 bg-pink-500 rounded-full"></span>
                 Current Missions
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         {activeTasks.map((task) => {
                              return (
                                 <div key={task.id} className="space-y-2">
                                    <TaskCard {...task} onToggle={() => handleToggleTask(task)} />
                                    <button
                                       onClick={() => handleDeleteTask(task.id)}
                                       className="text-xs text-rose-300 hover:text-rose-200 font-semibold"
                                    >
                                       Delete
                                    </button>
                                 </div>
                              );
                         })}
              </div>
           </div>

           {/* Completed Tasks */}
           <div className="opacity-60 grayscale-[0.2]">
              <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2 mb-4">
                 <span className="w-2 h-6 bg-emerald-500 rounded-full"></span>
                 Archived Memories
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         {completedTasks.map((task) => {
                              return (
                                 <div key={task.id} className="space-y-2">
                                    <TaskCard {...task} onToggle={() => handleToggleTask(task)} />
                                    <button
                                       onClick={() => handleDeleteTask(task.id)}
                                       className="text-xs text-rose-300 hover:text-rose-200 font-semibold"
                                    >
                                       Delete
                                    </button>
                                 </div>
                              );
                         })}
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
           
           <GlassCard glow="purple" className="flex flex-col items-center justify-center py-8 text-center bg-linear-to-br from-violet-600/10 to-pink-500/10">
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
