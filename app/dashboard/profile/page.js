"use client";

import { supabase } from "@/lib/supabaseClient";
import { getApiBaseUrl } from "@/lib/apiBaseUrl";
import { useUserIdentity } from "@/lib/useUserIdentity";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FiAward, FiBriefcase, FiCheckCircle, FiCode, FiExternalLink, FiLogOut, FiRefreshCw, FiSearch, FiStar, FiTrendingUp, FiZap } from "react-icons/fi";

const API_BASE_URL = getApiBaseUrl();

export default function ProfilePage() {
   const router = useRouter();
   const user = useUserIdentity();
   const [logoutLoading, setLogoutLoading] = useState(false);
   const [logoutError, setLogoutError] = useState("");
   const [goals, setGoals] = useState([]);
   const [todos, setTodos] = useState([]);
   const [lcUsernameInput, setLcUsernameInput] = useState("");
   const [lcStats, setLcStats] = useState(null);
   const [lcDaily, setLcDaily] = useState(null);
   const [lcLoading, setLcLoading] = useState(false);
   const [lcSaving, setLcSaving] = useState(false);
   const [lcError, setLcError] = useState("");
   const [lcNotice, setLcNotice] = useState("");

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

   async function fetchLeetCode(overrideUsername = null) {
      if (!user?.id) return;
      setLcLoading(true);
      setLcError("");
      try {
         const { data: sessionData } = await supabase.auth.getSession();
         const token = sessionData?.session?.access_token;
         if (!token) return;

         const qs = new URLSearchParams({ daily: "1" });
         if (overrideUsername) qs.set("username", overrideUsername);

         const res = await fetch(`/api/leetcode?${qs.toString()}`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
         });
         const data = await res.json();
         if (data.daily) setLcDaily(data.daily);

         if (!res.ok) {
            setLcError(data.error || "Could not load LeetCode stats.");
            return;
         }

         if (data.connected && data.stats) {
            setLcStats(data.stats);
            setLcUsernameInput(data.username || data.stats.username || "");
         } else {
            setLcStats(null);
         }
      } catch {
         setLcError("Unable to reach LeetCode service right now.");
      } finally {
         setLcLoading(false);
      }
   }

   useEffect(() => {
      if (user?.id) {
         if (user?.leetcodeUsername && !lcUsernameInput) {
            setLcUsernameInput(user.leetcodeUsername);
         }
         fetchLeetCode();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [user?.id]);

   async function handleSaveLeetCode(e) {
      e.preventDefault();
      const raw = lcUsernameInput.trim();
      if (!raw || lcSaving) return;
      setLcSaving(true);
      setLcError("");
      setLcNotice("");
      try {
         const { data: sessionData } = await supabase.auth.getSession();
         const token = sessionData?.session?.access_token;
         if (!token) throw new Error("Please log in first.");

         const res = await fetch("/api/leetcode", {
            method: "POST",
            headers: {
               "Content-Type": "application/json",
               Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ username: raw }),
         });
         const data = await res.json();
         if (!res.ok) throw new Error(data.error || "Could not connect LeetCode account.");

         await supabase.auth.updateUser({
            data: { leetcode_username: data.username },
         });

         setLcStats(data.stats);
         setLcUsernameInput(data.username);
         setLcNotice(`Connected @${data.username} and synced stats to Kia!`);
      } catch (err) {
         setLcError(err?.message || "Failed to connect LeetCode account.");
      } finally {
         setLcSaving(false);
      }
   }

   async function handleDisconnectLeetCode() {
      setLcSaving(true);
      setLcError("");
      setLcNotice("");
      try {
         const { data: sessionData } = await supabase.auth.getSession();
         const token = sessionData?.session?.access_token;
         if (token) {
            await fetch("/api/leetcode", {
               method: "DELETE",
               headers: { Authorization: `Bearer ${token}` },
            });
         }
         await supabase.auth.updateUser({
            data: { leetcode_username: null },
         });
         setLcStats(null);
         setLcUsernameInput("");
         setLcNotice("Disconnected LeetCode account.");
      } catch (err) {
         setLcError(err?.message || "Failed to disconnect.");
      } finally {
         setLcSaving(false);
      }
   }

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

               {/* LeetCode Account & Live Stats (Profile Page Only) */}
               <div className="md:col-span-12 border-4 border-[#111111] bg-[#fffdf5] p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#111111] pb-3">
                     <div className="flex items-center gap-2">
                        <span className="border-2 border-[#111111] bg-[#ffd84d] p-2">
                           <FiCode size={18} />
                        </span>
                        <div>
                           <h2 className="text-2xl font-black tracking-tight">LeetCode Account</h2>
                           <p className="text-xs font-bold opacity-75">
                              Connect your LeetCode username so your solve stats live here and Kia can check your progress anytime.
                           </p>
                        </div>
                     </div>

                     <form onSubmit={handleSaveLeetCode} className="flex flex-wrap items-center gap-2">
                        <input
                           type="text"
                           value={lcUsernameInput}
                           onChange={(e) => setLcUsernameInput(e.target.value)}
                           placeholder="LeetCode username or URL"
                           className="border-2 border-[#111111] bg-white px-3 py-1.5 text-xs font-bold min-w-[200px]"
                           required
                        />
                        <button
                           type="submit"
                           disabled={lcSaving}
                           className="border-2 border-[#111111] bg-[#ffd84d] hover:bg-[#f5ca2f] px-3 py-1.5 text-xs font-black uppercase disabled:opacity-50"
                        >
                           {lcSaving ? "Connecting..." : lcStats ? "Update" : "Connect"}
                        </button>
                        {lcStats && (
                           <>
                              <button
                                 type="button"
                                 onClick={() => fetchLeetCode(lcStats.username)}
                                 disabled={lcLoading}
                                 title="Refresh LeetCode stats"
                                 className="inline-flex items-center gap-1 border-2 border-[#111111] bg-[#d0e2ff] hover:bg-[#bad4ff] px-2.5 py-1.5 text-xs font-black uppercase disabled:opacity-50"
                              >
                                 <FiRefreshCw size={12} className={lcLoading ? "animate-spin" : ""} />
                                 Refresh
                              </button>
                              <button
                                 type="button"
                                 onClick={handleDisconnectLeetCode}
                                 disabled={lcSaving}
                                 className="border-2 border-[#111111] bg-[#ffd4d4] hover:bg-[#ffbebe] px-2.5 py-1.5 text-xs font-black uppercase disabled:opacity-50"
                              >
                                 Remove
                              </button>
                           </>
                        )}
                     </form>
                  </div>

                  {lcError ? (
                     <div className="border-2 border-[#111111] bg-[#ffd4d4] px-3 py-2 text-xs font-black">{lcError}</div>
                  ) : null}
                  {lcNotice ? (
                     <div className="border-2 border-[#111111] bg-[#b9f0d0] px-3 py-2 text-xs font-black">{lcNotice}</div>
                  ) : null}

                  {lcLoading && !lcStats ? (
                     <p className="text-xs font-bold opacity-70 py-4">Loading LeetCode profile…</p>
                  ) : lcStats ? (
                     <div className="space-y-4">
                        {/* Top Overview Row */}
                        <div className="grid gap-3 md:grid-cols-4">
                           <div className="border-2 border-[#111111] bg-[#ffd84d] p-3">
                              <div className="flex items-center justify-between gap-2">
                                 <p className="text-[10px] font-black uppercase">Account</p>
                                 <a
                                    href={lcStats.profileUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-[10px] font-black underline"
                                 >
                                    Profile <FiExternalLink size={10} />
                                 </a>
                              </div>
                              <p className="mt-1 text-xl font-black truncate">@{lcStats.username}</p>
                              <p className="text-xs font-bold opacity-80 truncate">
                                 {lcStats.realName || lcStats.countryName || "LeetCoder"}
                              </p>
                              {lcStats.ranking ? (
                                 <p className="mt-1 text-xs font-black">Rank #{lcStats.ranking.toLocaleString()}</p>
                              ) : null}
                           </div>

                           <div className="border-2 border-[#111111] bg-[#b9f0d0] p-3">
                              <p className="text-[10px] font-black uppercase">Total Solved</p>
                              <p className="mt-1 text-3xl font-black">
                                 {lcStats.solved.total}
                                 <span className="text-sm font-bold opacity-65"> / {lcStats.totals.total || "--"}</span>
                              </p>
                              <p className="text-xs font-bold mt-1">
                                 Acceptance: {lcStats.submissions.acceptanceRate}% ({lcStats.submissions.accepted} AC)
                              </p>
                           </div>

                           <div className="border-2 border-[#111111] bg-[#d0e2ff] p-3">
                              <p className="text-[10px] font-black uppercase inline-flex items-center gap-1">
                                 <FiZap size={11} /> Activity &amp; Streaks
                              </p>
                              <p className="mt-1 text-2xl font-black">
                                 {lcStats.calendar.currentStreak}d streak
                                 <span className="text-xs font-bold opacity-70 ml-1">(max {lcStats.calendar.maxStreak}d)</span>
                              </p>
                              <p className="text-xs font-bold mt-1">
                                 {lcStats.calendar.activeDays} active days • {lcStats.calendar.totalSubmissionsLastYear} subs (1y)
                              </p>
                           </div>

                           <div className="border-2 border-[#111111] bg-[#f0cdf7] p-3">
                              <p className="text-[10px] font-black uppercase inline-flex items-center gap-1">
                                 <FiTrendingUp size={11} /> Contest &amp; Points
                              </p>
                              {lcStats.contest?.rating ? (
                                 <>
                                    <p className="mt-1 text-2xl font-black">{lcStats.contest.rating} rating</p>
                                    <p className="text-xs font-bold mt-1">
                                       {lcStats.contest.attendedCount} contests
                                       {lcStats.contest.topPercentage != null ? ` • Top ${lcStats.contest.topPercentage}%` : ""}
                                    </p>
                                 </>
                              ) : (
                                 <>
                                    <p className="mt-1 text-2xl font-black">{lcStats.contributions.points} pts</p>
                                    <p className="text-xs font-bold mt-1">Reputation: {lcStats.reputation}</p>
                                 </>
                              )}
                           </div>
                        </div>

                        {/* Difficulty Breakdown */}
                        <div className="grid gap-3 md:grid-cols-3">
                           {[
                              { label: "Easy", solved: lcStats.solved.easy, total: lcStats.totals.easy, bg: "bg-[#b9f0d0]" },
                              { label: "Medium", solved: lcStats.solved.medium, total: lcStats.totals.medium, bg: "bg-[#ffd84d]" },
                              { label: "Hard", solved: lcStats.solved.hard, total: lcStats.totals.hard, bg: "bg-[#ffd4d4]" },
                           ].map((tier) => {
                              const pct = tier.total > 0 ? Math.min(100, Math.round((tier.solved / tier.total) * 100)) : 0;
                              return (
                                 <div key={tier.label} className="border-2 border-[#111111] bg-white p-3">
                                    <div className="flex items-center justify-between text-xs font-black uppercase">
                                       <span>{tier.label}</span>
                                       <span>{tier.solved} / {tier.total || "--"}</span>
                                    </div>
                                    <div className="mt-2 h-2.5 w-full border-2 border-[#111111] bg-[#f5f5f5]">
                                       <div className={`h-full ${tier.bg}`} style={{ width: `${pct}%` }} />
                                    </div>
                                 </div>
                              );
                           })}
                        </div>

                        {/* Recent Submissions & Badges / Daily */}
                        <div className="grid gap-3 md:grid-cols-2">
                           <div className="border-2 border-[#111111] bg-white p-3 space-y-2">
                              <p className="text-xs font-black uppercase">Recent Submissions</p>
                              {lcStats.recentSubmissions?.length ? (
                                 <div className="space-y-1.5">
                                    {lcStats.recentSubmissions.map((sub, idx) => (
                                       <a
                                          key={`${sub.titleSlug}-${idx}`}
                                          href={`https://leetcode.com/problems/${sub.titleSlug}/`}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="flex items-center justify-between gap-2 border border-[#111111] bg-[#fffdf5] px-2.5 py-1.5 text-xs hover:bg-[#fff7c2]"
                                       >
                                          <span className="font-bold truncate">{sub.title}</span>
                                          <div className="flex items-center gap-1.5 shrink-0">
                                             <span className="border border-[#111111] bg-white px-1.5 py-0.5 text-[10px] font-black uppercase">
                                                {sub.lang}
                                             </span>
                                             <span
                                                className={`border border-[#111111] px-1.5 py-0.5 text-[10px] font-black uppercase ${
                                                   sub.status === "Accepted" ? "bg-[#b9f0d0]" : "bg-[#ffd4d4]"
                                                }`}
                                             >
                                                {sub.status}
                                             </span>
                                          </div>
                                       </a>
                                    ))}
                                 </div>
                              ) : (
                                 <p className="text-xs opacity-70">No recent public submissions.</p>
                              )}
                           </div>

                           <div className="border-2 border-[#111111] bg-white p-3 space-y-3">
                              <div>
                                 <p className="text-xs font-black uppercase inline-flex items-center gap-1">
                                    <FiAward size={12} /> Badges ({lcStats.badges?.length || 0})
                                 </p>
                                 {lcStats.badges?.length ? (
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                       {lcStats.badges.map((b) => (
                                          <span
                                             key={b.id}
                                             className="inline-flex items-center gap-1 border border-[#111111] bg-[#fff7c2] px-2 py-1 text-[10px] font-black"
                                          >
                                             <FiCheckCircle size={10} /> {b.name}
                                          </span>
                                       ))}
                                    </div>
                                 ) : (
                                    <p className="mt-1 text-xs opacity-70">No badges earned yet.</p>
                                 )}
                              </div>

                              {lcDaily ? (
                                 <div className="border-t border-[#111111]/20 pt-2">
                                    <p className="text-[10px] font-black uppercase opacity-70">Today&apos;s Daily Challenge ({lcDaily.date})</p>
                                    <a
                                       href={lcDaily.link}
                                       target="_blank"
                                       rel="noreferrer"
                                       className="mt-1 inline-flex items-center gap-1.5 text-xs font-black underline"
                                    >
                                       #{lcDaily.id} {lcDaily.title} ({lcDaily.difficulty})
                                       <FiExternalLink size={11} />
                                    </a>
                                 </div>
                              ) : null}
                           </div>
                        </div>
                     </div>
                  ) : (
                     <div className="border-2 border-dashed border-[#111111]/40 bg-[#fff7c2]/50 p-4 text-xs font-bold">
                        No LeetCode account connected yet. Enter your LeetCode username above to display solved counts, streaks, contest rating, and recent submissions—and let Kia track your coding progress!
                     </div>
                  )}
               </div>
            </div>

            {logoutError ? (
               <div className="border-t-4 border-[#111111] bg-[#ffd4d4] px-6 py-3 text-xs font-black">{logoutError}</div>
            ) : null}
         </div>
      </section>
   );
}
