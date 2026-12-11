"use client";

import { useEffect, useMemo, useState } from "react";
import { useUserIdentity } from "@/lib/useUserIdentity";
import { getApiBaseUrl } from "@/lib/apiBaseUrl";
import { FiCheckCircle, FiCircle, FiClock, FiRefreshCw, FiTrash2, FiAlertCircle } from "react-icons/fi";

const API_BASE_URL = getApiBaseUrl();

const PRIORITY_ORDER = { High: 0, Medium: 1, Low: 2 };
const PRIORITY_BADGE = {
  High: "bg-rose-300 text-black",
  Medium: "bg-amber-300 text-black",
  Low: "bg-emerald-300 text-black",
};

// Sound effect function for task completion
function playCompletionSound() {
  try {
    const audio = new Audio("/task-completer.mp3");
    audio.play().catch((err) => {
      console.log("Audio playback failed:", err);
    });
  } catch (err) {
    console.log("Audio playback not available");
  }
}

function toPriorityLabel(priority) {
  if (priority === "high") return "High";
  if (priority === "low") return "Low";
  return "Medium";
}

function isDateToday(value) {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;

  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

function isDateOverdue(value) {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  
  const now = new Date();
  return date < now && !isDateToday(value);
}

function isDateUpcoming(value) {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  
  const now = new Date();
  return date > now && !isDateToday(value);
}

function toTime24FromDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

function toTodayTask(todo) {
  return {
    id: todo.id,
    title: todo.title,
    priority: toPriorityLabel(todo.priority),
    time: toTime24FromDate(todo.created_at),
    dueDate: todo.created_at,
    completed: Boolean(todo.completed),
  };
}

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

function formatDueDate(value) {
  if (!value) return "No date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No date";
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  date.setHours(0, 0, 0, 0);
  
  if (date.getTime() === today.getTime()) {
    return "Due: Today";
  } else if (date.getTime() === tomorrow.getTime()) {
    return "Due: Tomorrow";
  } else if (date < today) {
    return "Due: Yesterday";
  } else {
    const options = { month: "short", day: "numeric" };
    return `Due: ${date.toLocaleDateString("en-US", options)}`;
  }
}

export default function TodayPage() {
  const user = useUserIdentity();
  const [allTasks, setAllTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  async function loadAllTasks() {
    if (!user?.id) {
      setAllTasks([]);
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
      const tasks = (Array.isArray(data) ? data : []).map(toTodayTask);
      setAllTasks(tasks);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load todos");
      setAllTasks([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllTasks();
  }, [user?.id]);

  useEffect(() => {
    const onMutated = () => {
      if (user?.id) loadAllTasks();
    };
    window.addEventListener("hiyori:tasks-mutated", onMutated);
    return () => window.removeEventListener("hiyori:tasks-mutated", onMutated);
  }, [user?.id]);

  const todayTasks = useMemo(() => allTasks.filter((task) => isDateToday(task.dueDate) && !task.completed), [allTasks]);
  const upcomingTasks = useMemo(() => allTasks.filter((task) => isDateUpcoming(task.dueDate) && !task.completed), [allTasks]);
  const completedTasks = useMemo(() => allTasks.filter((task) => task.completed), [allTasks]);
  const overdueTasks = useMemo(() => allTasks.filter((task) => isDateOverdue(task.dueDate) && !task.completed), [allTasks]);

  const filteredTasks = useMemo(() => {
    let tasks = [...allTasks];
    
    switch (activeTab) {
      case "today":
        tasks = tasks.filter((task) => isDateToday(task.dueDate) && !task.completed);
        break;
      case "upcoming":
        tasks = tasks.filter((task) => isDateUpcoming(task.dueDate) && !task.completed);
        break;
      case "completed":
        tasks = tasks.filter((task) => task.completed);
        break;
      case "overdue":
        tasks = tasks.filter((task) => isDateOverdue(task.dueDate) && !task.completed);
        break;
      default:
        break;
    }
    
    return tasks.sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
  }, [allTasks, activeTab]);

  const progressValue = allTasks.length ? Math.round((completedTasks.length / allTasks.length) * 100) : 0;

  async function toggleTask(taskId) {
    const current = allTasks.find((task) => task.id === taskId);
    if (!current) return;

    try {
      const response = await fetch(`${API_BASE_URL}/todos/${taskId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ completed: !current.completed }),
      });

      if (!response.ok) {
        throw new Error("Failed to update todo");
      }

      const updated = await response.json();
      setAllTasks((prev) => {
        const next = prev.map((task) => (task.id === taskId ? toTodayTask(updated) : task));
        if (!current.completed && typeof window !== "undefined") {
          const remaining = next.filter((t) => !t.completed).length;
          window.dispatchEvent(
            new CustomEvent("hiyori:task-event", {
              detail: {
                type: remaining === 0 ? "all_completed" : "task_completed",
                title: current.title,
              },
            })
          );
        }
        return next;
      });

      // Play sound if task was completed
      if (!current.completed) {
        playCompletionSound();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update todo");
    }
  }

  async function deleteTask(taskId) {
    try {
      const response = await fetch(`${API_BASE_URL}/todos/${taskId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete todo");
      }

      setAllTasks((prev) => prev.filter((task) => task.id !== taskId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete todo");
    }
  }

  const tabButtonClass = (tab) =>
    `rounded-none border-2 border-black px-4 py-2 text-xs font-black uppercase tracking-widest transition-all ${
      activeTab === tab
        ? "bg-[#f5d34e] text-black"
        : "bg-white text-black/70 hover:bg-[#e8eef9]"
    }`;

  const tabs = [
    { id: "all", label: "All", count: allTasks.length },
    { id: "today", label: "Today", count: todayTasks.length },
    { id: "upcoming", label: "Upcoming", count: upcomingTasks.length },
    { id: "completed", label: "Completed", count: completedTasks.length },
    { id: "overdue", label: "Overdue", count: overdueTasks.length },
  ];

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Header with Yellow Block */}
      <div className="border-2 border-black bg-[#f5d34e] px-5 py-3">
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-4xl font-black leading-none mb-1">Today</h1>
              <p className="text-xs font-bold uppercase tracking-widest text-black/70">Daily Task Overview</p>
            </div>
            <button
              onClick={loadAllTasks}
              className="shrink-0 inline-flex items-center gap-2 border-2 border-black bg-white px-3 py-2 text-xs font-black uppercase tracking-widest hover:bg-[#e8eef9] transition-all"
            >
              <FiRefreshCw size={14} />
              Refresh
            </button>
          </div>

          {/* Stat Pills */}
          <div className="flex flex-wrap gap-2">
            <span className="border-2 border-black bg-white px-3 py-1 text-xs font-black uppercase">
              Today {todayTasks.length}
            </span>
            <span className="border-2 border-black bg-white px-3 py-1 text-xs font-black uppercase">
              Upcoming {upcomingTasks.length}
            </span>
            <span className="border-2 border-black bg-white px-3 py-1 text-xs font-black uppercase">
              Completed {completedTasks.length}
            </span>
            <span className="border-2 border-black bg-white px-3 py-1 text-xs font-black uppercase">
              Overdue {overdueTasks.length}
            </span>
            <span className="border-2 border-black bg-white px-3 py-1 text-xs font-black uppercase">
              Total {allTasks.length}
            </span>
          </div>
        </div>
      </div>

      {/* Tab Buttons */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={tabButtonClass(tab.id)}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {/* Error Message */}
      {error && (
        <div className="border-2 border-black bg-rose-300 px-4 py-3">
          <p className="text-sm font-bold text-black">{error}</p>
        </div>
      )}

      {/* Tasks Section */}
      <div className="border-2 border-black bg-white">
        <div className="border-b-2 border-black px-5 py-3 flex items-center justify-between">
          <h2 className="text-2xl font-black text-black capitalize">
            {tabs.find((t) => t.id === activeTab)?.label} Tasks
          </h2>
          <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-black">
            <FiClock size={14} />
            {getTimeLeft()}
          </div>
        </div>
        <div className="px-5 py-4">

        {loading ? (
          <div className="py-20 flex justify-center">
            <div className="h-10 w-10 rounded-full border-3 border-black border-t-transparent animate-spin" />
          </div>
        ) : filteredTasks.length > 0 ? (
          <div className="space-y-3">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="grid grid-cols-[auto_1fr_auto] items-center gap-3 border-2 border-black bg-white p-3 transition-all hover:shadow-md"
              >
                <button
                  onClick={() => toggleTask(task.id)}
                  className={`shrink-0 transition-all ${task.completed ? "text-emerald-600" : "text-black hover:text-emerald-600"}`}
                  aria-label={task.completed ? "Mark task incomplete" : "Mark task complete"}
                >
                  {task.completed ? <FiCheckCircle size={20} /> : <FiCircle size={20} />}
                </button>

                <div className="min-w-0">
                  <p className={`truncate text-sm font-bold transition-all ${task.completed ? "text-black/40 line-through" : "text-black"}`}>
                    {task.title}
                  </p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-widest text-black/60">
                    {formatDueDate(task.dueDate)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className={`border-2 border-black px-2 py-1 text-[9px] font-black uppercase tracking-widest transition-all ${PRIORITY_BADGE[task.priority]}`}>
                    {task.priority}
                  </span>
                  <button
                    onClick={() => deleteTask(task.id)}
                    className="p-1.5 text-black/40 hover:text-black hover:bg-rose-300 transition-all border-2 border-transparent hover:border-black"
                    aria-label="Delete task"
                  >
                    <FiTrash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="border-2 border-dashed border-black bg-[#f5f5f5] p-8 text-center">
            <p className="text-base font-bold text-black">No {activeTab === "all" ? "tasks" : activeTab} tasks found.</p>
            <p className="text-xs font-bold uppercase tracking-widest text-black/60 mt-2">Create tasks to get started</p>
          </div>
        )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="border-2 border-black bg-[#9fd3b2] px-5 py-4">
        <div className="flex items-center gap-4 justify-between">
          <div className="grow">
            <div className="h-3 w-full border-2 border-black bg-white overflow-hidden">
              <div
                className="h-full bg-black transition-all duration-700"
                style={{ width: `${progressValue}%` }}
              />
            </div>
            <p className="mt-3 text-sm font-bold text-black">
              Daily progress: <span className="font-black text-lg">{progressValue}%</span> complete
            </p>
          </div>
          <div className="text-4xl font-black text-black tabular-nums shrink-0">
            {Math.round((completedTasks.length / Math.max(allTasks.length, 1)) * 100)}%
          </div>
        </div>
      </div>
    </div>
  );
}
