"use client";

import { useMemo, useState } from "react";

const STREAK_DAYS = 12;

const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };
const PRIORITY_DOT = {
  High: "bg-red-400",
  Medium: "bg-amber-400",
  Low: "bg-emerald-400",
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

  const completionText = `${completedTasks.length}/${tasks.length} completed`;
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
    const next = window.prompt("Edit task", current.title);
    if (!next || !next.trim()) return;

    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId ? { ...task, title: next.trim() } : task
      )
    );
  }

  return (
    <div className="space-y-6 pb-8 text-slate-100">
      <section className="rounded-2xl bg-[#1a1a1a] p-5 shadow-[0_20px_45px_rgba(0,0,0,0.45)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white">Today</h1>
            <p className="mt-1 text-sm text-slate-300">{completionText}</p>
          </div>

          <button
            type="button"
            onClick={() => setFocusMode((prev) => !prev)}
            className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              focusMode
                ? "border-violet-300/50 bg-violet-500/20 text-violet-100"
                : "border-white/15 bg-[#111111] text-slate-300 hover:border-violet-300/40"
            }`}
          >
            Focus Mode
          </button>
        </div>

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full bg-linear-to-r from-violet-500 via-blue-500 to-cyan-400 transition-all duration-500"
            style={{ width: `${progressValue}%` }}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-white">🎯 Focus</h2>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {focusTasks.map((task) => {
            const isHighlighted = task.id === highlightedTaskId;
            const isDimmed = focusMode && !isHighlighted;

            return (
              <article
                key={task.id}
                className={`rounded-2xl p-4 transition-all duration-300 ${
                  isHighlighted
                    ? "bg-linear-to-br from-[#20202e] to-[#1a1a1a] ring-1 ring-violet-300/45 shadow-[0_16px_32px_rgba(0,0,0,0.4)]"
                    : "bg-[#1a1a1a] shadow-[0_12px_24px_rgba(0,0,0,0.35)]"
                } ${isDimmed ? "opacity-35" : "opacity-100"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${PRIORITY_DOT[task.priority]}`} />
                    <p className="text-xs text-slate-300">{task.priority}</p>
                  </div>
                  <p className="text-xs text-slate-400">{to12Hour(task.time)}</p>
                </div>

                <p className="mt-3 text-base font-bold text-white">{task.title}</p>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTaskId(task.id);
                    setFocusMode(true);
                  }}
                  className="mt-4 rounded-xl bg-linear-to-r from-violet-500 to-blue-500 px-3 py-2 text-xs font-semibold text-white transition hover:brightness-110"
                >
                  Start Focus
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <section className="grid gap-2 rounded-2xl bg-[#171717] p-3 text-xs text-slate-300 sm:grid-cols-3">
        <div className="rounded-xl bg-white/5 px-3 py-2">⏳ {getTimeLeft()}</div>
        <div className="rounded-xl bg-white/5 px-3 py-2">🧩 {openTasks.length} tasks remaining</div>
        <div className="rounded-xl bg-white/5 px-3 py-2">🔥 {STREAK_DAYS} day streak</div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-white">⚡ Tasks for Today</h2>

        <div className="grid gap-3 md:grid-cols-2">
          {actionTasks.map((task, index) => {
            const prevPriority = actionTasks[index - 1]?.priority;
            const spacerClass = prevPriority && prevPriority !== task.priority ? "mt-2" : "";
            const isHighlighted = task.id === highlightedTaskId;
            const isDimmed = focusMode && !isHighlighted;

            return (
              <article
                key={task.id}
                className={`group rounded-2xl bg-[#1a1a1a] p-4 shadow-[0_10px_20px_rgba(0,0,0,0.3)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_28px_rgba(0,0,0,0.38)] ${spacerClass} ${
                  isHighlighted ? "ring-1 ring-violet-300/45" : ""
                } ${isDimmed ? "opacity-35" : "opacity-100"}`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => toggleTask(task.id)}
                    className="mt-1 h-4 w-4 cursor-pointer accent-violet-500 transition-transform duration-300 checked:scale-110"
                    aria-label={`Mark ${task.title} complete`}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${PRIORITY_DOT[task.priority]}`} />
                      <p className="truncate text-sm font-semibold text-white">{task.title}</p>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                      <span className="rounded-full bg-white/10 px-2 py-0.5">{to12Hour(task.time)}</span>
                      <span className="rounded-full bg-white/10 px-2 py-0.5">{task.tag}</span>
                    </div>
                  </div>

                  <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => editTask(task.id)}
                      className="rounded-md bg-white/10 px-2 py-1 text-[11px] text-slate-200"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTask(task.id)}
                      className="rounded-md bg-red-500/20 px-2 py-1 text-[11px] text-red-100"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {!focusMode && (
        <section className="rounded-2xl bg-[#171717] p-4 text-slate-300 shadow-[0_8px_20px_rgba(0,0,0,0.3)]">
          <button
            type="button"
            onClick={() => setShowCompleted((prev) => !prev)}
            className="flex w-full items-center justify-between"
          >
            <h2 className="text-sm font-semibold">✅ Completed Today ({completedTasks.length})</h2>
            <span className="text-xs text-slate-400">{showCompleted ? "Hide" : "Show"}</span>
          </button>

          {showCompleted && (
            <div className="mt-3 grid gap-2 md:grid-cols-2">
              {completedTasks.map((task) => (
                <article
                  key={task.id}
                  className="rounded-xl bg-white/5 px-3 py-2 opacity-65 transition-opacity hover:opacity-85"
                >
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => toggleTask(task.id)}
                      className="h-4 w-4 accent-emerald-500"
                    />
                    <span className="truncate line-through decoration-emerald-300/80">{task.title}</span>
                  </label>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
