"use client";

import { useEffect, useMemo, useState } from "react";
import { useUserIdentity } from "@/lib/useUserIdentity";
import { getApiBaseUrl } from "@/lib/apiBaseUrl";
import { FiPlus, FiCheck, FiBarChart2, FiTrash2, FiAlertCircle } from "react-icons/fi";

const API_BASE_URL = getApiBaseUrl();

const priorityConfig = {
   high: { color: "bg-rose-300 text-black", label: "High" },
   medium: { color: "bg-amber-300 text-black", label: "Med" },
   low: { color: "bg-emerald-300 text-black", label: "Low" },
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
      created_at: todo.created_at,
      updated_at: todo.updated_at,
   };
}

function formatTaskDate(value) {
   if (!value) return "Unknown day";
   const date = new Date(value);
   if (Number.isNaN(date.getTime())) return "Unknown day";
   return date.toLocaleDateString(undefined, {
      weekday: "long",
      month: "short",
      day: "numeric",
   });
}

function formatTaskTime(value) {
   if (!value) return "";
   const date = new Date(value);
   if (Number.isNaN(date.getTime())) return "";
   return date.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
   });
}

export default function TasksPage() {
   const user = useUserIdentity();
   const [tasks, setTasks] = useState([]);
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState("");
   const [submitting, setSubmitting] = useState(false);
   const [activeTab, setActiveTab] = useState("day");

  const [newTask, setNewTask] = useState("");
   const [newDescription, setNewDescription] = useState("");
   const [newPriority, setNewPriority] = useState("medium");

   const activeTasks = useMemo(() => tasks.filter((t) => t.status !== "Done"), [tasks]);
   const completedTasks = useMemo(() => tasks.filter((t) => t.status === "Done"), [tasks]);
   const recentTasks = useMemo(
      () => [...tasks].sort((a, b) => new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0)).slice(0, 6),
      [tasks]
   );

   const dayWiseTasks = useMemo(() => {
      const grouped = tasks.reduce((acc, task) => {
         const key = formatTaskDate(task.created_at || task.updated_at);
         if (!acc[key]) acc[key] = [];
         acc[key].push(task);
         return acc;
      }, {});

      return Object.entries(grouped).map(([date, items]) => ({
         date,
         items: [...items].sort((a, b) => {
            const aTime = new Date(a.created_at || a.updated_at || 0).getTime();
            const bTime = new Date(b.created_at || b.updated_at || 0).getTime();
            return bTime - aTime;
         }),
      }));
   }, [tasks]);

   const successRate = tasks.length ? Math.round((completedTasks.length / tasks.length) * 100) : 0;

   const tabButtonClass = (tab) =>
      `rounded-none border-2 border-black px-4 py-2 text-xs font-black uppercase tracking-widest transition-all ${
         activeTab === tab
         ? "bg-[#f5d34e] text-black"
         : "bg-white text-black/70 hover:bg-[#e8eef9]"
      }`;

   async function loadTodos() {
      if (!user?.id) {
         setTasks([]);
         setLoading(false);
         return;
      }

      setLoading(true);
      setError("");
      try {
         const response = await fetch(`${API_BASE_URL}/todos?user_id=${encodeURIComponent(user.id)}`, { cache: "no-store" });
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
   }, [user?.id]);

   useEffect(() => {
      const onMutated = () => {
         if (user?.id) loadTodos();
      };
      window.addEventListener("hiyori:tasks-mutated", onMutated);
      return () => window.removeEventListener("hiyori:tasks-mutated", onMutated);
   }, [user?.id]);

   async function handleCreateTask() {
      if (!user?.id) {
         setError("User not ready. Please wait a moment and try again.");
         return;
      }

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
               user_id: user?.id || null,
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
         setTasks((prev) => {
            const next = prev.map((item) => (item.id === model.id ? model : item));
            if (!task.completed && model.completed && typeof window !== "undefined") {
               const remaining = next.filter((t) => t.status !== "Done").length;
               window.dispatchEvent(
                  new CustomEvent("hiyori:task-event", {
                     detail: {
                        type: remaining === 0 ? "all_completed" : "task_completed",
                        title: model.title,
                     },
                  })
               );
            }
            return next;
         });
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
      <div className="flex flex-col gap-5 pb-10 animate-fade-in text-black">
         <div className="border-2 border-black bg-[#f5d34e] px-5 py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
               <h1 className="text-4xl font-black tracking-tight flex items-center gap-3">
                  Task Board
                  <FiBarChart2 size={24} />
               </h1>
               <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider">
                  <span className="border-2 border-black bg-white px-3 py-1">Completed {completedTasks.length}</span>
                  <span className="border-2 border-black bg-[#b9dcff] px-3 py-1">Success {successRate}%</span>
               </div>
            </div>
         </div>

      {error && (
         <div className="border-2 border-black bg-rose-200 px-4 py-3 flex items-center gap-3">
               <FiAlertCircle className="text-black" />
               <p className="text-sm text-black font-bold">{error}</p>
            </div>
         )}

         <div className="grid grid-cols-12 gap-4">
            <div className="col-span-12 lg:col-span-8 space-y-4">
               <div className="border-2 border-black bg-[#c9b0dc] px-5 py-3">
                  <h2 className="text-3xl font-black">Mission Input</h2>
               </div>

               <div className="border-2 border-black bg-[#f7f3df] p-4 space-y-3">
                  <div className="flex gap-3">
                     <input
                        type="text"
                        placeholder="Add a new mission"
                        className="flex-1 border-2 border-black bg-white px-4 py-3 font-bold outline-none"
                        value={newTask}
                        onChange={(e) => setNewTask(e.target.value)}
                     />
                     <button
                        onClick={handleCreateTask}
                        disabled={submitting || !newTask.trim()}
                        className="h-13 w-13 border-2 border-black bg-[#9fd3b2] text-black flex items-center justify-center transition-all disabled:opacity-50"
                     >
                        <FiPlus size={24} />
                     </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                     <input
                        type="text"
                        placeholder="Description"
                        className="border-2 border-black bg-white px-4 py-3 text-sm font-semibold outline-none"
                        value={newDescription}
                        onChange={(e) => setNewDescription(e.target.value)}
                     />
                     <select
                        className="border-2 border-black bg-white px-4 py-3 text-xs font-black uppercase tracking-wider outline-none"
                        value={newPriority}
                        onChange={(e) => setNewPriority(e.target.value)}
                     >
                        <option value="high">High Priority</option>
                        <option value="medium">Medium Priority</option>
                        <option value="low">Low Priority</option>
                     </select>
                  </div>
               </div>

               <div className="border-2 border-black bg-[#a8d5ba] px-5 py-3 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-2xl font-black">Tasks Timeline</h2>
                  <div className="flex items-center gap-2 border-2 border-black bg-white p-1">
                     <button type="button" onClick={() => setActiveTab("day")} className={tabButtonClass("day")}>
                        Day Wise
                     </button>
                     <button type="button" onClick={() => setActiveTab("recent")} className={tabButtonClass("recent")}>
                        Recent Only
                     </button>
                  </div>
               </div>

               {loading ? (
                  <div className="border-2 border-black bg-white p-10 flex items-center justify-center">
                     <div className="h-8 w-8 animate-spin rounded-full border-2 border-black border-t-transparent" />
                  </div>
               ) : activeTab === "day" ? (
                  <div className="space-y-4">
                     {dayWiseTasks.length > 0 ? dayWiseTasks.map((group) => (
                        <div key={group.date} className="border-2 border-black bg-[#f7f3df] p-4 space-y-3">
                           <p className="text-xs font-black uppercase tracking-[0.2em]">{group.date}</p>

                           <div className="grid gap-3 sm:grid-cols-2">
                              {group.items.map((task) => (
                                 <article key={task.id} className="border-2 border-black bg-white p-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                       <span className={`px-2 py-1 text-[10px] font-black uppercase tracking-widest border-2 border-black ${priorityConfig[task.priority].color}`}>
                                          {priorityConfig[task.priority].label}
                                       </span>
                                       <button onClick={() => handleDeleteTask(task.id)} className="border-2 border-black bg-rose-100 px-2 py-1 text-black">
                                          <FiTrash2 size={12} />
                                       </button>
                                    </div>

                                    <h4 className="text-lg font-black leading-tight">{task.title}</h4>
                                    <p className="text-xs font-semibold text-black/70 line-clamp-2">{task.subtitle}</p>

                                    <div className="flex items-center justify-between gap-2">
                                       <span className="text-[10px] font-black uppercase tracking-wider">{formatTaskTime(task.created_at || task.updated_at)}</span>
                                       <button
                                          onClick={() => handleToggleTask(task)}
                                          className="border-2 border-black bg-[#b9dcff] px-3 py-2 text-[10px] font-black uppercase tracking-wider flex items-center gap-2"
                                       >
                                          <FiCheck size={13} />
                                          {task.completed ? "Undo" : "Complete"}
                                       </button>
                                    </div>
                                 </article>
                              ))}
                           </div>
                        </div>
                     )) : (
                        <div className="border-2 border-black bg-white p-10 text-center">
                           <p className="text-sm font-black uppercase tracking-wider">No tasks yet.</p>
                        </div>
                     )}
                  </div>
               ) : (
                  <div className="space-y-3">
                     {recentTasks.length > 0 ? recentTasks.map((task) => (
                        <div key={task.id} className="border-2 border-black bg-white p-4 flex items-center justify-between gap-3">
                           <div className="min-w-0">
                              <p className="truncate text-sm font-black">{task.title}</p>
                              <p className="mt-1 text-[11px] font-semibold text-black/65">{formatTaskDate(task.created_at || task.updated_at)} · {formatTaskTime(task.created_at || task.updated_at)}</p>
                           </div>
                           <div className="shrink-0 flex items-center gap-2">
                              <span className={`px-2 py-1 text-[10px] font-black uppercase tracking-widest border-2 border-black ${priorityConfig[task.priority].color}`}>
                                 {priorityConfig[task.priority].label}
                              </span>
                              <button
                                 onClick={() => handleToggleTask(task)}
                                 className="border-2 border-black bg-[#b9dcff] px-3 py-2 text-[10px] font-black uppercase tracking-widest"
                              >
                                 {task.completed ? "Undo" : "Complete"}
                              </button>
                           </div>
                        </div>
                     )) : (
                        <div className="border-2 border-black bg-white p-10 text-center">
                           <p className="text-sm font-black uppercase tracking-wider">No recent tasks.</p>
                        </div>
                     )}
                  </div>
               )}
            </div>

            <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
               <div className="border-2 border-black bg-[#b9dcff] p-5">
                  <h3 className="text-xl font-black">Task Snapshot</h3>
                  <p className="mt-1 text-sm font-bold">{completedTasks.length}/{tasks.length} tasks completed</p>
                  <div className="mt-4 h-3 w-full border-2 border-black bg-white overflow-hidden">
                     <div className="h-full bg-black" style={{ width: `${successRate}%` }} />
                  </div>
               </div>

               <div className="border-2 border-black bg-[#f7f3df] p-5">
                  <h4 className="text-lg font-black">Command Note</h4>
                  <p className="mt-2 text-sm font-semibold text-black/75">
                     Keep the board clean and finish high-priority missions first.
                  </p>
               </div>

               <div className="border-2 border-black bg-[#c9b0dc] p-5">
                  <h4 className="text-lg font-black">Status</h4>
                  <p className="mt-2 text-sm font-semibold">Active: {activeTasks.length}</p>
                  <p className="text-sm font-semibold">Done: {completedTasks.length}</p>
               </div>
            </div>
         </div>
      </div>
   );
}
