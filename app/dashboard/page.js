"use client";

import { useEffect, useState } from "react";
import { useUserIdentity } from "@/lib/useUserIdentity";
import Image from "next/image";
import { FiActivity, FiCheckCircle, FiCircle } from "react-icons/fi";
import GenderButton from "@/components/GenderButton";
import ProfileMiniCard from "@/components/ProfileMiniCard";
import CalendarMiniCard from "@/components/CalendarMiniCard";
import ProductivityChart from "@/components/ProductivityChart";
import RecentTaskLogs from "@/components/RecentTaskLogs";
import BehaviorInsights from "@/components/BehaviorInsights";
import GlassCard from "@/components/GlassCard";

export default function DashboardPage() {
const user = useUserIdentity();
const [goals, setGoals] = useState([]);
const [todos, setTodos] = useState([]);
const [loading, setLoading] = useState(true);
const [expandedGoalId, setExpandedGoalId] = useState("");

useEffect(() => {
if (!user?.id) {
setGoals([]);
setTodos([]);
setLoading(false);
return;
}
fetchDashboardData(user.id);
}, [user?.id]);

async function fetchDashboardData(userId) {
try {
setLoading(true);
const qs = `?user_id=${encodeURIComponent(userId)}`;
const [goalsResponse, todosResponse] = await Promise.all([
fetch(`/api/goals${qs}`, { cache: "no-store" }),
fetch(`/api/todos${qs}`, { cache: "no-store" }),
]);

if (!goalsResponse.ok) throw new Error("Failed to fetch goals");
if (!todosResponse.ok) throw new Error("Failed to fetch todos");

const [goalsData, todosData] = await Promise.all([
goalsResponse.json(),
todosResponse.json(),
]);

setGoals(Array.isArray(goalsData) ? goalsData : []);
setTodos(Array.isArray(todosData) ? todosData : []);
} catch (err) {
console.error("Error fetching dashboard data:", err);
setGoals([]);
setTodos([]);
} finally {
setLoading(false);
}
}

function formatDate(value) {
if (!value) return "No deadline";
const date = new Date(value);
if (Number.isNaN(date.getTime())) return "No deadline";
return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

async function toggleSubtask(todo) {
if (!todo?.id || !user?.id) return;

try {
const response = await fetch(`/api/todos/${todo.id}`, {
method: "PUT",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({ completed: !todo.completed }),
});

if (!response.ok) {
throw new Error("Failed to update subtask");
}

await fetchDashboardData(user.id);
} catch (err) {
console.error("Failed to toggle subtask:", err);
}
}

const gender = user?.gender;
const normalizedGender = String(gender || "").toLowerCase();
const isGirl = ["girl", "girls", "female", "women"].includes(normalizedGender);
const isBoy = ["boy", "boys", "male", "men"].includes(normalizedGender);
const resolvedHero = isGirl ? "/FemaleHero.png" : isBoy ? "/MaleHero.png" : null;

return (
<section className="min-h-screen w-full px-0 pb-0 pt-10 text-black">
<div className="relative min-h-screen">
<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(245,211,78,0.25),transparent_40%),radial-gradient(circle_at_70%_50%,rgba(185,220,255,0.2),transparent_45%)]" />

<div className="grid mt-10 min-h-full gap-4 xl:grid-cols-[1fr_320px]">
<div className="relative flex min-h-0 flex-col gap-4">
<section className="relative border-2 border-black bg-[#f5d34e] p-6 shadow-[6px_6px_0px_#000] sm:p-8">
<div className="relative z-10 max-w-md">
<h1 className="text-4xl leading-[1.1] font-black tracking-tight sm:text-[3.4rem]">Today Task</h1>
<p className="mt-3 max-w-70 text-sm font-black uppercase tracking-widest text-black/70">Check your daily tasks and refine your schedules</p>
<GenderButton href="/dashboard/today" gender={gender} variant="schedule" className="mt-8 px-8 py-4 text-base font-bold transition-all hover:scale-105 active:scale-95">
Today&apos;s schedule
</GenderButton>
</div>

<div className="pointer-events-none absolute right-0 bottom-0 z-0  transition-transform duration-700 hover:scale-110">
{resolvedHero ? (
<Image src={resolvedHero} width={300} height={350} alt="hero" className="h-64 w-auto object-contain sm:h-55 lg:h-76" />
) : (
<div className="mr-10 mb-10 h-60 w-45 rounded-full bg-white/10 blur-3xl" />
)}
</div>
</section>

<section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
{loading ? (
<div className="text-sm font-bold text-black/70">Loading goals...</div>
) : goals.length === 0 ? (
<div className="text-sm font-bold text-black/70">No goals yet. Create one in the Goals section.</div>
) : (
goals.slice(0, 3).map((goal) => (
<article
key={goal.id}
onClick={() => setExpandedGoalId((prev) => (prev === goal.id ? "" : goal.id))}
className="group relative cursor-pointer overflow-hidden border-2 border-black bg-white p-5 text-black shadow-[4px_4px_0px_#000] transition-all duration-300 hover:-translate-y-1"
>
<div className="flex items-center justify-between">
<div className="text-[10px] font-bold tracking-widest text-black/50 uppercase">{formatDate(goal.deadline).toUpperCase()}</div>
<span className="border-2 border-black bg-[#b9dcff] px-2.5 py-1 text-[10px] font-black tracking-wider">{goal.progress || 0}%</span>
</div>
<h3 className="mt-4 origin-left scale-y-95 line-clamp-2 text-[24px] leading-tight font-black tracking-tight">{goal.title}</h3>
<p className="mt-1 line-clamp-1 text-xs font-bold tracking-tighter text-black/55 uppercase">{goal.description || "No description"}</p>

<div className="mt-6 flex items-center justify-between">
<div className="flex items-center gap-2 text-xs font-black text-black/80">
<div className="relative flex h-3 w-3">
<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-40" />
<span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
</div>
{goal.status}
</div>

<div className="h-2 w-24 overflow-hidden border-2 border-black bg-white">
<div className="h-full bg-black" style={{ width: `${goal.progress || 0}%` }} />
</div>
</div>

{expandedGoalId === goal.id ? (
<div className="mt-4 border-t border-white/20 pt-3">
{Array.isArray(goal.parts) && goal.parts.length > 0 ? (
goal.parts.map((part) => (
<div key={part.id} className="mb-3 border-2 border-black bg-[#f5f5f5] p-3">
<p className="text-xs font-black uppercase tracking-wider text-black/75">{part.title}</p>
<div className="mt-2 space-y-1.5">
{Array.isArray(part.todos) && part.todos.length > 0 ? (
part.todos.map((todo) => (
<button
key={todo.id}
type="button"
onClick={(e) => {
e.stopPropagation();
toggleSubtask(todo);
}}
className="flex w-full items-center gap-2 border border-black/20 bg-white px-2 py-1 text-left hover:bg-[#e8eef9]"
>
{todo.completed ? <FiCheckCircle size={14} className="text-emerald-600" /> : <FiCircle size={14} className="text-black/70" />}
<span className={`text-xs ${todo.completed ? "line-through text-black/45" : "text-black/85"}`}>{todo.title}</span>
</button>
))
) : (
<p className="text-xs text-black/45">No subtasks in this part.</p>
)}
</div>
</div>
))
) : (
<p className="text-xs text-black/55">No parts or subtasks yet.</p>
)}
</div>
) : null}
</article>
))
)}
</section>

<section className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
<article className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_#000]">
<ProductivityChart todos={todos} />
</article>

<article className="border-2 border-black bg-white p-6 shadow-[4px_4px_0px_#000]">
<RecentTaskLogs todos={todos} goals={goals} />
<GenderButton href="/dashboard/tasks" gender={gender} variant="block" className="mt-6 border-white/10 bg-white/10 font-bold opacity-80 hover:bg-white/20 hover:opacity-100">
See full activity
</GenderButton>
</article>
</section>
</div>

<aside className="relative flex flex-col gap-4">
<div className="sticky top-0 flex flex-col gap-4 pb-4">
<ProfileMiniCard
name={user?.name}
role={isGirl ? "Girl / Designer" : "Boy / Designer"}
gender={gender}
streak="12 days"
/>
<GlassCard className="p-6! border-2 border-black bg-white shadow-[4px_4px_0px_#000]">
<div className="mb-4 flex items-center gap-2">
<FiActivity className="text-black" />
<h2 className="text-xs font-black tracking-[0.2em] text-black/60 uppercase">Neural Insights</h2>
</div>
<BehaviorInsights userId={user?.id} />
</GlassCard>
<CalendarMiniCard />
</div>
</aside>
</div>
</div>
</section>
);
}
