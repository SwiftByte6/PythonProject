"use client";

import { supabase } from "@/lib/supabaseClient";
import { getApiBaseUrl } from "@/lib/apiBaseUrl";
import { useUserIdentity } from "@/lib/useUserIdentity";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FiBriefcase, FiCheckCircle, FiExternalLink, FiLogOut, FiSearch, FiStar } from "react-icons/fi";

const API_BASE_URL = getApiBaseUrl();

export default function ProfilePage() {
   const router = useRouter();
   const user = useUserIdentity();
   const [logoutLoading, setLogoutLoading] = useState(false);
   const [logoutError, setLogoutError] = useState("");
   const [goals, setGoals] = useState([]);
   const [todos, setTodos] = useState([]);

   useEffect(() => {
      async function loadData() {
         if (!user?.id) {
            setGoals([]);
            setTodos([]);
            return;
         }

         try {
            const qs = `?user_id=${encodeURIComponent(user.id)}`;
            const [goalsRes, todosRes] = await Promise.all([
               fetch(`${API_BASE_URL}/goals${qs}`, { cache: "no-store" }),
               fetch(`${API_BASE_URL}/todos${qs}`, { cache: "no-store" }),
            ]);

            if (!goalsRes.ok || !todosRes.ok) {
               console.error("Profile data fetch failed", {
                  goalsStatus: goalsRes.status,
                  todosStatus: todosRes.status,
               });
               return;
            }

            const [goalsData, todosData] = await Promise.all([goalsRes.json(), todosRes.json()]);
            setGoals(goalsData || []);
            setTodos(todosData || []);
         } catch {
            setGoals([]);
            setTodos([]);
         }
      }

      loadData();
   }, [user?.id]);

   const metrics = useMemo(() => {
      const completedTodos = todos.filter((todo) => todo.completed).length;
      const totalTodos = todos.length;
      const completedGoals = goals.filter((goal) => goal.status === "completed").length;
      const avgGoalProgress = goals.length
         ? Math.round(goals.reduce((sum, goal) => sum + (goal.progress || 0), 0) / goals.length)
         : 0;

      return {
         completedTodos,
         totalTodos,
         completedGoals,
         totalGoals: goals.length,
         avgGoalProgress,
      };
   }, [goals, todos]);

   const workItems = useMemo(() => {
      return goals.slice(0, 3).map((goal) => ({
         id: goal.id,
         title: goal.title,
         role: goal.status === "completed" ? "Completed Track" : "Active Track",
         range: goal.deadline ? `Deadline ${new Date(goal.deadline).toLocaleDateString()}` : "No deadline",
         progress: goal.progress || 0,
      }));
   }, [goals]);

   const reviews = useMemo(() => {
      if (!todos.length) return [];
      return todos.slice(0, 3).map((todo, index) => ({
         id: todo.id,
         name: `Teammate ${index + 1}`,
         rating: todo.completed ? 4.8 : 4.3,
         text: todo.completed
            ? `Great finish on "${todo.title}". Strong execution and clear handoff.`
            : `"${todo.title}" is in progress. Momentum is good and direction is clear.`,
      }));
   }, [todos]);

   async function handleLogout() {
      setLogoutLoading(true);
      setLogoutError("");

      const { error } = await supabase.auth.signOut();
      if (error) {
         setLogoutError(error.message || "Unable to logout right now.");
         setLogoutLoading(false);
         return;
      }

      router.replace("/login");
   }

   return (
      <section className="pb-10 animate-fade-in">
         <div className="border-4 border-white/60 bg-white/20 text-[#111111] shadow-[12px_12px_0px_#fffff]">
            <div className="border-b-4 border-[#111111] px-4 py-3 md:px-6">
               <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-black tracking-[0.2em] text-white uppercase">Profile Board</p>
                  <div className="flex items-center gap-2">
                     <div className="flex items-center gap-2 border-2 border-[#111111] bg-[#fffdf5] px-2 py-1">
                        <FiSearch size={13} />
                        <span className="text-[11px] font-bold text-[#333333]">Find goals, tasks, or notes</span>
                     </div>
                     <button
                        type="button"
                        onClick={handleLogout}
                        disabled={logoutLoading}
                        className="inline-flex items-center gap-2 border-2 border-[#111111] bg-[#ffd4d4] px-3 py-1 text-xs font-black uppercase hover:bg-[#ffc1c1] disabled:opacity-60"
                     >
                        <FiLogOut size={12} />
                        {logoutLoading ? "Leaving" : "Logout"}
                     </button>
                  </div>
               </div>
            </div>

            <div className="grid gap-4 p-4 md:grid-cols-12 md:p-6">
               <div className="md:col-span-7 space-y-4">
                  <div className="border-4 border-[#111111] bg-[#ffd84d] p-3">
                     <h1 className="text-4xl font-black tracking-tight">Profile Info</h1>
                  </div>

                  <div className="border-4 border-[#111111] bg-[#ffd84d] p-3 md:p-4">
                     <div className="grid gap-3 md:grid-cols-[170px_1fr]">
                        <div className="border-2 border-[#111111] bg-[#111111] p-2">
                           {/* eslint-disable-next-line @next/next/no-img-element */}
                           <img
                              src={
                                 ["boy", "boys", "male", "men"].includes(String(user?.gender || "female").toLowerCase())
                                    ? "/MaleProfile.png"
                                    : "/FemaleProfile.png"
                              }
                              alt="Profile avatar"
                              className="h-40 w-full object-cover"
                           />
                        </div>

                        <div className="space-y-3">
                           <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                 <p className="text-3xl font-black leading-none">{user?.name || "Team Explorer"}</p>
                                 <p className="text-xs font-bold opacity-80">{user?.email || "No email available"}</p>
                              </div>
                              <div className="flex gap-1">
                                 <button className="border-2 border-[#111111] bg-[#fffdf5] px-2 py-1 text-[10px] font-black uppercase">Share</button>
                                 <button className="border-2 border-[#111111] bg-[#fffdf5] px-2 py-1 text-[10px] font-black uppercase">Portfolio</button>
                              </div>
                           </div>

                           <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                              <div className="border-2 border-[#111111] bg-[#fffdf5] p-2 text-center">
                                 <p className="text-xl font-black">{metrics.totalGoals}</p>
                                 <p className="text-[10px] font-black uppercase">Goals</p>
                              </div>
                              <div className="border-2 border-[#111111] bg-[#fffdf5] p-2 text-center">
                                 <p className="text-xl font-black">{metrics.completedGoals}</p>
                                 <p className="text-[10px] font-black uppercase">Completed</p>
                              </div>
                              <div className="border-2 border-[#111111] bg-[#fffdf5] p-2 text-center">
                                 <p className="text-xl font-black">{metrics.completedTodos}</p>
                                 <p className="text-[10px] font-black uppercase">Done Tasks</p>
                              </div>
                              <div className="border-2 border-[#111111] bg-[#fffdf5] p-2 text-center">
                                 <p className="text-xl font-black">{metrics.avgGoalProgress}%</p>
                                 <p className="text-[10px] font-black uppercase">Avg Progress</p>
                              </div>
                           </div>

                           <p className="border-2 border-[#111111] bg-[#fff7c2] p-2 text-xs font-bold leading-relaxed">
                              Building focused systems for teams. Current mission: convert long-term goals into weekly execution loops
                              with measurable momentum.
                           </p>
                        </div>
                     </div>
                  </div>

                  <div className="border-4 border-[#111111] bg-[#f0cdf7] p-3 md:p-4">
                     <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-4xl font-black tracking-tight">Student Reviews</h2>
                        <button className="border-2 border-[#111111] bg-[#fffdf5] px-3 py-1 text-[10px] font-black uppercase">View all</button>
                     </div>
                     <div className="grid gap-2 md:grid-cols-3">
                        <div className="border-2 border-[#111111] bg-[#fffdf5] p-3">
                           <p className="text-3xl font-black">{reviews.length ? "4.7" : "--"} / 5.0</p>
                           <p className="text-xs font-bold opacity-75">Based on team feedback</p>
                        </div>
                        {(reviews.length ? reviews : [{ id: "placeholder", name: "No feedback", rating: 0, text: "Finish a few tasks to generate review cards." }]).map((item) => (
                           <div key={item.id} className="border-2 border-[#111111] bg-[#fffdf5] p-3">
                              <div className="mb-1 flex items-center justify-between">
                                 <p className="text-xs font-black uppercase">{item.name}</p>
                                 <p className="inline-flex items-center gap-1 text-xs font-black">
                                    <FiStar size={11} /> {item.rating || "-"}
                                 </p>
                              </div>
                              <p className="text-xs leading-relaxed">{item.text}</p>
                           </div>
                        ))}
                     </div>
                  </div>
               </div>

               <div className="md:col-span-5 space-y-4">
                  <div className="border-4 border-[#111111] bg-[#b9f0d0] p-3">
                     <h2 className="text-4xl font-black tracking-tight">Work Experience</h2>
                     <p className="mt-1 text-xs font-bold">Live cards generated from your active goals.</p>
                  </div>

                  <div className="space-y-2">
                     {(workItems.length ? workItems : [{ id: "empty", title: "No goals yet", role: "Create one from Goals page", range: "Start building your roadmap", progress: 0 }]).map((item) => (
                        <article key={item.id} className="border-4 border-[#111111] bg-[#fffdf5] p-3">
                           <div className="flex items-start justify-between gap-3">
                              <div>
                                 <p className="text-sm font-black uppercase">{item.title}</p>
                                 <p className="text-xs font-bold opacity-75">{item.role}</p>
                                 <p className="text-xs mt-1">{item.range}</p>
                              </div>
                              <span className="inline-flex items-center gap-1 border-2 border-[#111111] bg-[#e6f7ff] px-2 py-1 text-[10px] font-black uppercase">
                                 <FiBriefcase size={11} /> {item.progress}%
                              </span>
                           </div>
                           <div className="mt-2 h-2 w-full border-2 border-[#111111] bg-white">
                              <div className="h-full bg-[#111111]" style={{ width: `${item.progress}%` }} />
                           </div>
                        </article>
                     ))}
                  </div>

                  <div className="border-4 border-[#111111] bg-[#d0e2ff] p-3">
                     <p className="text-xs font-black uppercase">Task Snapshot</p>
                     <p className="mt-1 text-3xl font-black">{metrics.completedTodos}/{metrics.totalTodos}</p>
                     <p className="text-xs">tasks completed</p>
                     <a href="/dashboard/tasks" className="mt-3 inline-flex items-center gap-1 border-2 border-[#111111] bg-[#fffdf5] px-3 py-1 text-[10px] font-black uppercase">
                        Open task board
                        <FiExternalLink size={11} />
                     </a>
                  </div>
               </div>
            </div>

            {logoutError ? (
               <div className="border-t-4 border-[#111111] bg-[#ffd4d4] px-6 py-3 text-xs font-black">{logoutError}</div>
            ) : null}
         </div>
      </section>
   );
}
