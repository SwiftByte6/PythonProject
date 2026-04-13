"use client";

import { useMemo, useState } from "react";
import GlassCard from "@/components/GlassCard";
import { FiTarget, FiClock, FiActivity, FiCheckCircle, FiZap, FiTrash2, FiEdit3 } from "react-icons/fi";

const STREAK_DAYS = 12;

const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };
const PRIORITY_COLORS = {
  High: "bg-rose-500",
  Medium: "bg-amber-500",
  Low: "bg-emerald-500",
};

const INITIAL_TASKS = [
  { id: "t1", title: "Finalize API rollout checklist", priority: "High", time: "09:30", tag: "Work", completed: false },
  { id: "t2", title: "Prepare stakeholder update", priority: "High", time: "11:00", tag: "Work", completed: false },
  { id: "t3", title: "Deep study block: auth flow", priority: "Medium", time: "14:30", tag: "Study", completed: false },
  { id: "t4", title: "Review open pull requests", priority: "Medium", time: "16:00", tag: "Work", completed: false },
  { id: "t5", title: "Plan tomorrow priorities", priority: "Low", time: "20:30", tag: "Personal", completed: false },
  { id: "t6", title: "Inbox cleanup sprint", priority: "Low", time: "18:15", tag: "Admin", completed: true },
  { id: "t7", title: "Walk and reset", priority: "Low", time: "19:15", tag: "Health", completed: true },
];

function to12Hour(time24) {
  if (!time24) return "No time";
  const [h, m] = time24.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

function getTimeLeft() {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 0, 0, 0);
  const diff = Math.max(end.getTime() - now.getTime(), 0);
  const h = Math.floor(diff / (1000 * 60 * 60));
  const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${h}h ${m}m left`;
}

export default function TodayPage() {
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [focusMode, setFocusMode] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState("");

  const completedTasks = useMemo(() => tasks.filter((task) => task.completed), [tasks]);
  const openTasks = useMemo(() => tasks.filter((task) => !task.completed), [tasks]);

  const sortedOpenTasks = useMemo(() => {
    return [...openTasks].sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
  }, [openTasks]);

  const focusTasks = useMemo(() => sortedOpenTasks.slice(0, 3), [sortedOpenTasks]);
  const focusTaskIds = useMemo(() => new Set(focusTasks.map((task) => task.id)), [focusTasks]);

  const actionTasks = useMemo(() => sortedOpenTasks.filter((task) => !focusTaskIds.has(task.id)), [sortedOpenTasks, focusTaskIds]);

  const defaultActiveId = focusTasks[0]?.id || "";
  const highlightedTaskId = activeTaskId || defaultActiveId;

  const progressValue = tasks.length ? Math.round((completedTasks.length / tasks.length) * 100) : 0;

  function toggleTask(taskId) {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      )
    );
  }

  function deleteTask(taskId) {
    setTasks((prev) => prev.filter((task) => task.id !== taskId));
    setActiveTaskId((prev) => (prev === taskId ? "" : prev));
  }

  function editTask(taskId) {
    const current = tasks.find((task) => task.id === taskId);
    if (!current) return;
    const next = window.prompt("Edit mission:", current.title);
    if (!next || !next.trim()) return;

    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, title: next.trim() } : task
      )
    );
  }

  return (
    <div className="flex flex-col gap-6 animate-fade-in pb-10">
      {/* Header section */}
      <GlassCard className="!p-8 bg-gradient-to-br from-violet-600/10 to-transparent border-white/15 overflow-hidden relative">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-violet-500/10 rounded-full blur-3xl animate-pulse" />
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-10">
          <div className="space-y-1">
            <h1 className="text-4xl font-black tracking-tight text-white sm:text-5xl leading-tight inline-flex items-center gap-4">
              Mission Control
              <span className="text-sm bg-violet-500/20 text-violet-300 font-bold px-3 py-1 rounded-full border border-violet-500/20">Active</span>
            </h1>
            <p className="text-slate-400 font-medium tracking-wide">Sync your day, crush your goals.</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-2xl font-black text-white leading-none">{progressValue}%</div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Daily Sync</div>
            </div>
            <button
              onClick={() => setFocusMode(!focusMode)}
              className={`px-6 py-3 rounded-2xl font-black text-sm transition-all duration-300 transform active:scale-95 ${
                focusMode 
                ? "bg-violet-500 text-white shadow-[0_0_20px_rgba(139,92,246,0.4)]" 
                : "bg-white/5 text-white border border-white/10 hover:bg-white/10"
              }`}
            >
              {focusMode ? "Focus Active" : "Start Focus"}
            </button>
          </div>
        </div>

        <div className="mt-8 h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
          <div
            className="h-full bg-gradient-to-r from-violet-500 via-pink-500 to-violet-500 transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(139,92,246,0.5)]"
            style={{ width: `${progressValue}%` }}
          />
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <GlassCard className="flex items-center gap-4 !bg-white/5 border-white/5">
          <div className="p-3 rounded-2xl bg-violet-500/10 text-violet-400"><FiClock size={20} /></div>
          <div>
            <div className="text-lg font-black text-white leading-none">{getTimeLeft()}</div>
            <div className="text-[10px] font-bold text-slate-500 uppercase mt-1">Time Remaining</div>
          </div>
        </GlassCard>
        <GlassCard className="flex items-center gap-4 !bg-white/5 border-white/5">
          <div className="p-3 rounded-2xl bg-pink-500/10 text-pink-400"><FiActivity size={20} /></div>
          <div>
            <div className="text-lg font-black text-white leading-none">{openTasks.length}</div>
            <div className="text-[10px] font-bold text-slate-500 uppercase mt-1">Pending Missions</div>
          </div>
        </GlassCard>
        <GlassCard className="flex items-center gap-4 !bg-white/5 border-white/5">
          <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-400"><FiZap size={20} /></div>
          <div>
            <div className="text-lg font-black text-white leading-none">{STREAK_DAYS} Days</div>
            <div className="text-[10px] font-bold text-slate-500 uppercase mt-1">Current Streak</div>
          </div>
        </GlassCard>
      </div>

      <div className="grid grid-cols-12 gap-8">
        <div className="col-span-12 lg:col-span-8 space-y-8">
          <section>
            <h2 className="text-xl font-black text-white mb-6 flex items-center gap-3">
              <span className="p-2 rounded-xl bg-violet-500/10 text-violet-400"><FiTarget size={18} /></span>
              High-Priority Targets
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {focusTasks.map((task) => (
                <article
                  key={task.id}
                  onClick={() => setActiveTaskId(task.id)}
                  className={`group relative cursor-pointer overflow-hidden rounded-[28px] border p-5 transition-all duration-300 ${
                    task.id === highlightedTaskId
                    ? "bg-white/15 border-violet-500/40 shadow-xl -translate-y-1"
                    : "bg-white/5 border-white/10 hover:bg-white/10"
                  } ${focusMode && task.id !== highlightedTaskId ? "opacity-30 blur-[1px]" : "opacity-100"}`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest text-white border border-white/10 ${PRIORITY_COLORS[task.priority]}`}>
                      {task.priority}
                    </span>
                    <span className="text-[10px] font-bold text-white/40">{to12Hour(task.time)}</span>
                  </div>
                  <h3 className="text-lg font-black text-white leading-tight min-h-[3rem] tracking-tight">{task.title}</h3>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-violet-400/70">{task.tag}</span>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleTask(task.id);
                      }}
                      className="p-2 rounded-xl bg-white/5 hover:bg-emerald-500/20 text-white/40 hover:text-emerald-400 transition-colors"
                    >
                      <FiCheckCircle size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-black text-white mb-6 flex items-center gap-3">
              <span className="p-2 rounded-xl bg-blue-500/10 text-blue-400"><FiActivity size={18} /></span>
              General Task Deck
            </h2>
            <div className="space-y-3">
              {actionTasks.map((task) => (
                <div 
                  key={task.id} 
                  className={`group flex items-center gap-4 rounded-[24px] border border-white/10 bg-white/5 p-4 transition-all hover:bg-white/10 ${focusMode ? "opacity-30 blur-[1px]" : "opacity-100"}`}
                >
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => toggleTask(task.id)}
                    className="h-5 w-5 cursor-pointer rounded-lg accent-violet-500"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="truncate text-sm font-bold text-white/90">{task.title}</h4>
                    <div className="flex gap-4 mt-1">
                      <span className="text-[10px] font-bold text-white/40 uppercase">{to12Hour(task.time)}</span>
                      <span className="text-[10px] font-bold text-violet-400/60 uppercase">{task.tag}</span>
                    </div>
                  </div>
                  <div className="flex gap-2 transition-all duration-300 translate-x-4 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 font-bold uppercase tracking-tighter">
                    <button onClick={() => editTask(task.id)} className="p-2 hover:bg-white/10 rounded-lg text-white/40 hover:text-white"><FiEdit3 size={14} /></button>
                    <button onClick={() => deleteTask(task.id)} className="p-2 hover:bg-rose-500/10 rounded-lg text-white/40 hover:text-rose-400"><FiTrash2 size={14} /></button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="col-span-12 lg:col-span-4 space-y-6">
          <GlassCard className="!bg-white/5 border-white/10 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-colors" />
            <h3 className="text-sm font-black text-white/60 mb-6 uppercase tracking-[0.2em] flex items-center justify-between">
              Archives
              <button 
                onClick={() => setShowCompleted(!showCompleted)} 
                className="text-[10px] text-violet-400 hover:text-violet-300"
              >
                {showCompleted ? "Hide" : "Expand"}
              </button>
            </h3>
            {showCompleted ? (
              <div className="space-y-3">
                {completedTasks.length > 0 ? (
                  completedTasks.map((task) => (
                    <div key={task.id} className="flex items-center gap-3 opacity-50 hover:opacity-100 transition-opacity">
                      <div className="p-1 rounded bg-emerald-500/20 text-emerald-400"><FiCheckCircle size={12} /></div>
                      <span className="text-xs font-medium text-white/80 line-through truncate">{task.title}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-white/20 italic">No missions completed yet today.</p>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center py-6 text-center">
                <div className="text-3xl mb-2">📦</div>
                <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest">{completedTasks.length} missions stored</p>
              </div>
            )}
          </GlassCard>

          <GlassCard className="!bg-linear-to-br from-violet-600/5 to-pink-500/5 border-white/10">
            <h3 className="text-sm font-black text-white/60 mb-4 uppercase tracking-[0.2em]">Pilot Note</h3>
            <p className="text-xs text-slate-400 leading-relaxed font-medium italic">
              "The sky is not the limit; your focus is. Realign your trajectory and proceed with maximum efficiency."
            </p>
            <div className="mt-4 flex justify-end">
              <span className="text-[9px] font-black tracking-widest text-violet-400/60 uppercase">— Mission Command</span>
            </div>
          </GlassCard>
        </aside>
      </div>
    </div>
  );
}
