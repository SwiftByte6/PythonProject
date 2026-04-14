"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useUserIdentity } from "@/lib/useUserIdentity";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  FiCalendar,
  FiCheckCircle,
  FiCircle,
  FiClock,
  FiPlus,
  FiTarget,
  FiTrendingUp,
  FiUserPlus,
} from "react-icons/fi";

const API_BASE_URL = process.env.NEXT_PUBLIC_TODO_API_BASE_URL || "http://localhost:8000";

function formatDate(value) {
  if (!value) return "No deadline";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No deadline";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function formatDateTime(value) {
  if (!value) return "Unknown";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function statusClass(status) {
  if (status === "completed") return "bg-emerald-300 text-black border-black";
  if (status === "paused") return "bg-amber-300 text-black border-black";
  return "bg-sky-300 text-black border-black";
}

function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function newSubtaskDraft() {
  return { key: uid(), title: "" };
}

function newPartDraft() {
  return {
    key: uid(),
    title: "",
    description: "",
    subtasks: [newSubtaskDraft()],
  };
}

function getGoalSubtaskCount(goal) {
  return (goal.parts || []).reduce((sum, part) => sum + (part.todos || []).length, 0);
}

function isTodoCompleted(todo) {
  const value = todo?.completed;
  if (value === true || value === 1) return true;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "true" || normalized === "1" || normalized === "completed";
  }
  return false;
}

export default function GoalsPage() {
  const user = useUserIdentity();
  const [goals, setGoals] = useState([]);
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedCreator, setExpandedCreator] = useState(false);
  const [expandedGoalId, setExpandedGoalId] = useState("");
  const [expandedPartByGoal, setExpandedPartByGoal] = useState({});
  const [attachTodoByPart, setAttachTodoByPart] = useState({});
  const [quickTaskByPart, setQuickTaskByPart] = useState({});
  const [draft, setDraft] = useState({
    title: "",
    description: "",
    deadline: "",
    parts: [newPartDraft()],
  });

  const activeGoals = useMemo(() => goals.filter((goal) => goal.status !== "completed"), [goals]);
  const completedGoals = useMemo(() => goals.filter((goal) => goal.status === "completed"), [goals]);
  const overallProgress = useMemo(() => {
    if (!goals.length) return 0;
    return Math.round(goals.reduce((sum, goal) => sum + (goal.progress || 0), 0) / goals.length);
  }, [goals]);

  const availableTodos = useMemo(() => todos.filter((todo) => !todo.goal_part_id), [todos]);

  const timelineItems = useMemo(() => {
    return [...goals]
      .filter((goal) => goal.deadline)
      .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
      .map((goal) => ({
        id: goal.id,
        title: goal.title,
        deadline: goal.deadline,
        progress: goal.progress || 0,
      }));
  }, [goals]);

  const recentActivity = useMemo(() => {
    const goalEvents = goals.map((goal) => ({
      id: `goal-${goal.id}`,
      type: "Goal created",
      title: goal.title,
      at: goal.created_at,
    }));

    const partEvents = goals.flatMap((goal) =>
      (goal.parts || []).map((part) => ({
        id: `part-${part.id}`,
        type: "Part added",
        title: `${goal.title} / ${part.title}`,
        at: part.created_at,
      }))
    );

    const completedTaskEvents = goals.flatMap((goal) =>
      (goal.parts || []).flatMap((part) =>
        (part.todos || [])
          .filter((todo) => isTodoCompleted(todo))
          .map((todo) => ({
            id: `todo-done-${todo.id}`,
            type: "Task completed",
            title: todo.title,
            at: todo.updated_at,
          }))
      )
    );

    const progressEvents = goals.map((goal) => ({
      id: `goal-progress-${goal.id}`,
      type: "Progress updated",
      title: `${goal.title} (${goal.progress || 0}%)`,
      at: goal.updated_at,
    }));

    return [...completedTaskEvents, ...partEvents, ...goalEvents, ...progressEvents]
      .filter((item) => item.at)
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
      .slice(0, 8);
  }, [goals]);

  async function loadData() {
    if (!user?.id) {
      setGoals([]);
      setTodos([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const qs = `?user_id=${encodeURIComponent(user.id)}`;
      const [goalsRes, todosRes] = await Promise.all([
        fetch(`${API_BASE_URL}/goals${qs}`, { cache: "no-store" }),
        fetch(`${API_BASE_URL}/todos${qs}`, { cache: "no-store" }),
      ]);

      if (!goalsRes.ok || !todosRes.ok) {
        throw new Error("Failed to load goals dashboard data");
      }

      const [goalsData, todosData] = await Promise.all([goalsRes.json(), todosRes.json()]);
      setGoals(Array.isArray(goalsData) ? goalsData : []);
      setTodos(Array.isArray(todosData) ? todosData : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load goals dashboard data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [user?.id]);

  function addDraftPart() {
    setDraft((prev) => ({
      ...prev,
      parts: [...prev.parts, newPartDraft()],
    }));
  }

  function updateDraftPart(key, field, value) {
    setDraft((prev) => ({
      ...prev,
      parts: prev.parts.map((part) => (part.key === key ? { ...part, [field]: value } : part)),
    }));
  }

  function removeDraftPart(key) {
    setDraft((prev) => ({
      ...prev,
      parts: prev.parts.length > 1 ? prev.parts.filter((part) => part.key !== key) : prev.parts,
    }));
  }

  function addDraftSubtask(partKey) {
    setDraft((prev) => ({
      ...prev,
      parts: prev.parts.map((part) =>
        part.key === partKey
          ? {
              ...part,
              subtasks: [...(part.subtasks || []), newSubtaskDraft()],
            }
          : part
      ),
    }));
  }

  function updateDraftSubtask(partKey, subtaskKey, value) {
    setDraft((prev) => ({
      ...prev,
      parts: prev.parts.map((part) =>
        part.key === partKey
          ? {
              ...part,
              subtasks: (part.subtasks || []).map((subtask) =>
                subtask.key === subtaskKey ? { ...subtask, title: value } : subtask
              ),
            }
          : part
      ),
    }));
  }

  function removeDraftSubtask(partKey, subtaskKey) {
    setDraft((prev) => ({
      ...prev,
      parts: prev.parts.map((part) => {
        if (part.key !== partKey) return part;
        const next = (part.subtasks || []).filter((subtask) => subtask.key !== subtaskKey);
        return {
          ...part,
          subtasks: next.length > 0 ? next : [newSubtaskDraft()],
        };
      }),
    }));
  }

  async function createGoal() {
    if (!user?.id) {
      setError("User not ready. Please wait a moment and try again.");
      return;
    }

    if (!draft.title.trim()) {
      setError("Goal title is required");
      return;
    }

    setError("");
    try {
      const createGoalRes = await fetch(`${API_BASE_URL}/goals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft.title,
          description: draft.description,
          deadline: draft.deadline || null,
          status: "active",
          user_id: user?.id || null,
        }),
      });

      if (!createGoalRes.ok) {
        throw new Error("Failed to create goal");
      }

      const createdGoal = await createGoalRes.json();
      const validParts = draft.parts.filter((part) => part.title.trim());

      await Promise.all(
        validParts.map(async (part, index) => {
          const createPartRes = await fetch(`${API_BASE_URL}/goals/${createdGoal.id}/parts`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: part.title,
              description: part.description,
              status: "active",
              sort_order: index,
            }),
          });

          if (!createPartRes.ok) {
            throw new Error("Failed to create goal part");
          }

          const createdPart = await createPartRes.json();
          const validSubtasks = (part.subtasks || []).filter((subtask) => subtask.title.trim());

          await Promise.all(
            validSubtasks.map((subtask) =>
              fetch(`${API_BASE_URL}/todos`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  title: subtask.title,
                  description: null,
                  priority: "medium",
                  completed: false,
                  user_id: user?.id || null,
                  goal_id: createdGoal.id,
                  goal_part_id: createdPart.id,
                }),
              })
            )
          );
        })
      );

      setDraft({
        title: "",
        description: "",
        deadline: "",
        parts: [newPartDraft()],
      });
      setExpandedCreator(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create goal");
    }
  }

  async function toggleTodo(todo) {
    const nextCompleted = !isTodoCompleted(todo);
    try {
      setGoals((prevGoals) =>
        prevGoals.map((goal) => ({
          ...goal,
          parts: (goal.parts || []).map((part) => ({
            ...part,
            todos: (part.todos || []).map((item) =>
              item.id === todo.id ? { ...item, completed: nextCompleted } : item
            ),
          })),
        }))
      );
      setTodos((prevTodos) =>
        prevTodos.map((item) => (item.id === todo.id ? { ...item, completed: nextCompleted } : item))
      );

      const response = await fetch(`${API_BASE_URL}/todos/${todo.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: nextCompleted }),
      });

      if (!response.ok) {
        throw new Error("Failed to update todo");
      }

      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update todo");
      await loadData();
    }
  }

  async function attachExistingTodo(goalId, partId) {
    const todoId = attachTodoByPart[partId];
    if (!todoId) return;

    try {
      const response = await fetch(`${API_BASE_URL}/todos/${todoId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal_id: goalId, goal_part_id: partId }),
      });

      if (!response.ok) {
        throw new Error("Failed to attach todo");
      }

      setAttachTodoByPart((prev) => ({ ...prev, [partId]: "" }));
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to attach todo");
    }
  }

  async function createPartTodo(goalId, partId) {
    if (!user?.id) {
      setError("User not ready. Please wait a moment and try again.");
      return;
    }

    const title = (quickTaskByPart[partId] || "").trim();
    if (!title) return;

    try {
      const response = await fetch(`${API_BASE_URL}/todos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description: null,
          priority: "medium",
          completed: false,
          user_id: user?.id || null,
          goal_id: goalId,
          goal_part_id: partId,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create todo");
      }

      setQuickTaskByPart((prev) => ({ ...prev, [partId]: "" }));
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create todo");
    }
  }

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Header with Yellow Block */}
      <div className="border-2 border-black bg-[#f5d34e] px-5 py-4">
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-4xl font-black leading-none mb-1">Strategic Goals</h1>
              <p className="text-xs font-bold uppercase tracking-widest text-black/70">Build long-term outcomes part-by-part</p>
            </div>
            <button
              onClick={() => setExpandedCreator((prev) => !prev)}
              className="shrink-0 text-black inline-flex items-center gap-2 border-2 border-black bg-white px-3 py-2 text-xs font-black uppercase tracking-widest hover:bg-[#e8eef9] transition-all"
            >
              <FiPlus size={14} />
              Create Goal
            </button>
          </div>

          {/* Stat Pills */}
          <div className="flex flex-wrap gap-2 text-black">
            <span className="border-2 border-black bg-white px-3 py-1 text-xs font-black uppercase">
              Overall {overallProgress}%
            </span>
            <span className="border-2 border-black bg-white px-3 py-1 text-xs font-black uppercase">
              Active {activeGoals.length}
            </span>
            <span className="border-2 border-black bg-white px-3 py-1 text-xs font-black uppercase">
              Completed {completedGoals.length}
            </span>
          </div>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expandedCreator ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
          >
            <div className="border-2 border-black bg-white px-5 py-4">
              <h2 className="text-2xl font-black text-black mb-1">Create Goal</h2>
              <p className="text-xs font-bold uppercase tracking-widest text-black/70 mb-4">Define a goal and break it into execution parts</p>

              <div className="grid gap-3 lg:grid-cols-3 mb-4">
                <input
                  value={draft.title}
                  onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="Goal title"
                  className="border-2 border-black bg-white px-3 py-2 text-sm text-black placeholder:text-black/40 outline-none"
                />
                <input
                  value={draft.description}
                  onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Goal description"
                  className="border-2 border-black bg-white px-3 py-2 text-sm text-black placeholder:text-black/40 outline-none"
                />
                <input
                  type="date"
                  value={draft.deadline}
                  onChange={(e) => setDraft((prev) => ({ ...prev, deadline: e.target.value }))}
                  className="border-2 border-black bg-white px-3 py-2 text-sm text-black outline-none"
                />
              </div>

              <div className="space-y-2">
                {draft.parts.map((part, index) => (
                  <div key={part.key} className="border-2 border-black bg-[#f5f5f5] p-3">
                    <div className="grid gap-2 lg:grid-cols-[1fr_1fr_auto]">
                      <input
                        value={part.title}
                        onChange={(e) => updateDraftPart(part.key, "title", e.target.value)}
                        placeholder={`Part ${index + 1} title`}
                        className="border-2 border-black bg-white px-2 py-1 text-xs text-black placeholder:text-black/40 outline-none"
                      />
                      <input
                        value={part.description}
                        onChange={(e) => updateDraftPart(part.key, "description", e.target.value)}
                        placeholder="Part description"
                        className="border-2 border-black bg-white px-2 py-1 text-xs text-black placeholder:text-black/40 outline-none"
                      />
                      <button
                        onClick={() => removeDraftPart(part.key)}
                        className="border-2 border-black bg-rose-300 px-2 py-1 text-xs font-black text-black hover:bg-rose-400 transition-all"
                      >
                        Remove Part
                      </button>
                    </div>

                    <div className="mt-3 border-t-2 border-black pt-2">
                      <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-black/70">Subtasks</p>

                      <div className="space-y-2">
                        {(part.subtasks || []).map((subtask) => (
                          <div key={subtask.key} className="grid gap-2 lg:grid-cols-[1fr_auto]">
                            <input
                              value={subtask.title}
                              onChange={(e) => updateDraftSubtask(part.key, subtask.key, e.target.value)}
                              placeholder="Subtask title"
                              className="border-2 border-black bg-white px-2 py-1 text-xs text-black placeholder:text-black/40 outline-none"
                            />
                            <button
                              onClick={() => removeDraftSubtask(part.key, subtask.key)}
                              className="border-2 border-black bg-rose-200 px-2 py-1 text-xs font-black text-black hover:bg-rose-300 transition-all"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>

                      <button
                        onClick={() => addDraftSubtask(part.key)}
                        className="mt-2 border-2 border-black bg-[#b9dcff] px-2 py-1 text-[10px] font-black uppercase tracking-widest text-black hover:bg-blue-400 transition-all"
                      >
                        + Add Subtask
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between">
                <button
                  onClick={addDraftPart}
                  className="border-2 border-black bg-[#b9dcff] px-3 py-1 text-xs font-black uppercase tracking-widest text-black hover:bg-blue-400 transition-all"
                >
                  + Add Part
                </button>
                <button
                  onClick={createGoal}
                  className="border-2 border-black bg-[#9fd3b2] px-4 py-1 text-xs font-black uppercase tracking-widest text-black hover:bg-emerald-400 transition-all"
                >
                  Save Goal
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {error ? (
        <div className="border-2 border-black bg-rose-300 px-4 py-3">
          <p className="text-sm font-bold text-black">{error}</p>
        </div>
      ) : null}

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 xl:col-span-8 space-y-6">
          {loading ? (
            <div className="border-2 border-black bg-white px-5 py-6">
              <p className="text-sm font-bold text-black">Loading goals...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {goals.map((goal) => (
                <motion.div key={goal.id} layout>
                  <div
                    className="border-2 border-black bg-white px-4 py-3 h-full flex flex-col cursor-pointer"
                    onClick={() => setExpandedGoalId((prev) => (prev === goal.id ? "" : goal.id))}
                  >
                    <h3 className="text-lg font-black text-black leading-tight">{goal.title}</h3>
                    <p className="text-xs font-bold text-black/60 mt-2 line-clamp-3 flex-1">{goal.description || "No description"}</p>
                    
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-2xl font-black text-black">{goal.progress || 0}%</span>
                      <span className={`text-[9px] font-black px-2 py-1 border-2 uppercase tracking-widest ${statusClass(goal.status)}`}>
                        {goal.status}
                      </span>
                    </div>
                    
                    <div className="mt-3 h-2 w-full border-2 border-black bg-white overflow-hidden">
                      <div className="h-full bg-black" style={{ width: `${goal.progress || 0}%` }} />
                    </div>

                    <p className="mt-3 text-[10px] font-black uppercase tracking-widest text-black/60">
                      Subtasks {getGoalSubtaskCount(goal)}
                    </p>

                    {expandedGoalId === goal.id ? (
                      <div
                        className="mt-3 border-t-2 border-black pt-3 space-y-2"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {(goal.parts || []).length > 0 ? (
                          (goal.parts || []).map((part) => (
                            <div key={part.id} className="border-2 border-black bg-[#f5f5f5] p-2">
                              <p className="text-[10px] font-black uppercase tracking-widest text-black/70">{part.title}</p>

                              <div className="mt-2 space-y-1.5">
                                {(part.todos || []).length > 0 ? (
                                  (part.todos || []).map((todo) => {
                                    const completed = isTodoCompleted(todo);
                                    return (
                                      <button
                                        key={todo.id}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleTodo(todo);
                                        }}
                                        className="flex w-full items-center gap-2 border border-black/20 bg-white px-2 py-1 text-left hover:bg-[#e8eef9]"
                                      >
                                        <span
                                          className={`flex h-4 w-4 shrink-0 items-center justify-center border-2 border-black text-[10px] font-black ${completed ? "bg-emerald-400 text-black" : "bg-white text-transparent"}`}
                                          aria-hidden="true"
                                        >
                                          ✓
                                        </span>
                                        <span className={`text-xs font-bold ${completed ? "text-black/40 line-through" : "text-black/80"}`}>
                                          {todo.title}
                                        </span>
                                      </button>
                                    );
                                  })
                                ) : (
                                  <p className="text-xs font-bold text-black/50">No subtasks in this part</p>
                                )}
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-xs font-bold text-black/50">No parts or subtasks yet</p>
                        )}
                      </div>
                    ) : null}
                  </div>
                </motion.div>
              ))}

              {!goals.length ? (
                <div className="border-2 border-dashed border-black bg-[#f5f5f5] px-5 py-8 lg:col-span-2">
                  <p className="text-sm font-bold text-black">No goals yet. Use Create Goal to build your first roadmap.</p>
                </div>
              ) : null}
            </div>
          )}
        </div>

        <div className="col-span-12 xl:col-span-4 space-y-6">
          <div className="border-2 border-black bg-white px-5 py-4">
            <h3 className="text-lg font-black text-black flex items-center gap-2">
              <FiCalendar size={17} /> Goal Timeline
            </h3>
            <div className="mt-3 space-y-2">
              {timelineItems.map((item) => (
                <div key={item.id} className="border-2 border-black bg-[#f5f5f5] p-2">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <p className="text-xs font-bold text-black">{item.title}</p>
                    <span className="text-[9px] uppercase tracking-widest font-black text-black">{item.progress}%</span>
                  </div>
                  <p className="text-xs font-bold text-black/60">Deadline {formatDate(item.deadline)}</p>
                  <div className="mt-1 h-1.5 border-2 border-black bg-white overflow-hidden">
                    <div className="h-full bg-black" style={{ width: `${item.progress}%` }} />
                  </div>
                </div>
              ))}
              {!timelineItems.length ? <p className="text-xs font-bold text-black/60">No timeline milestones yet</p> : null}
            </div>
          </div>

          <div className="border-2 border-black bg-white px-5 py-4">
            <h3 className="text-lg font-black text-black flex items-center gap-2">
              <FiTrendingUp size={17} /> Recent Activity
            </h3>
            <div className="mt-3 space-y-2">
              {recentActivity.map((item) => (
                <div key={item.id} className="border-2 border-black bg-[#f5f5f5] p-2">
                  <p className="text-[9px] uppercase tracking-widest font-black text-black inline-flex items-center gap-1">
                    {item.type === "Task completed" ? <FiCheckCircle size={12} /> : <FiUserPlus size={12} />}
                    {item.type}
                  </p>
                  <p className="text-xs font-bold text-black mt-1">{item.title}</p>
                  <p className="text-xs font-bold text-black/60 mt-1 inline-flex items-center gap-1">
                    <FiClock size={12} /> {formatDateTime(item.at)}
                  </p>
                </div>
              ))}
              {!recentActivity.length ? <p className="text-xs font-bold text-black/60">No activity yet</p> : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
