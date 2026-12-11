import { Type } from '@google/genai';
import { z } from 'zod';

const PRIORITY_VALUES = ['high', 'medium', 'low'];

function isSameLocalDay(dateA, dateB) {
  return (
    dateA.getFullYear() === dateB.getFullYear() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getDate() === dateB.getDate()
  );
}

function isTaskOverdue(task, now = new Date()) {
  if (task.completed || !task.due_date) return false;
  const due = new Date(task.due_date);
  if (Number.isNaN(due.getTime())) return false;
  return due.getTime() < now.getTime() && !isSameLocalDay(due, now);
}

function isTaskDueToday(task, now = new Date()) {
  const ref = task.due_date || task.created_at;
  if (!ref) return false;
  const d = new Date(ref);
  if (Number.isNaN(d.getTime())) return false;
  return isSameLocalDay(d, now);
}

function sortPending(tasks) {
  const rank = { high: 0, medium: 1, low: 2 };
  return [...tasks].sort((a, b) => {
    const aDue = a.due_date ? new Date(a.due_date).getTime() : Number.MAX_SAFE_INTEGER;
    const bDue = b.due_date ? new Date(b.due_date).getTime() : Number.MAX_SAFE_INTEGER;
    if (aDue !== bDue) return aDue - bDue;
    return (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1);
  });
}

function summarizeTask(t) {
  return {
    id: t.id,
    title: t.title,
    description: t.description || null,
    priority: t.priority || 'medium',
    completed: Boolean(t.completed),
    due_date: t.due_date || null,
    completed_at: t.completed_at || null,
    created_at: t.created_at,
    updated_at: t.updated_at,
  };
}

export async function buildInitialContextBundle(authedSupabase, userId) {
  const now = new Date();
  const weekAgoIso = new Date(now.getTime() - 7 * 86400000).toISOString();

  const [{ data: allTodos }, { data: goals }] = await Promise.all([
    authedSupabase
      .from('todos')
      .select('id, title, description, priority, completed, due_date, completed_at, created_at, updated_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(60),
    authedSupabase
      .from('goals')
      .select('id, title, deadline, status')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(6),
  ]);

  const todos = allTodos || [];
  const pendingAll = sortPending(todos.filter((t) => !t.completed));
  const overdueAll = pendingAll.filter((t) => isTaskOverdue(t, now));
  const completedAll = todos.filter((t) => t.completed);
  const completedToday = completedAll.filter((t) => {
    const ts = t.completed_at || t.updated_at;
    if (!ts) return false;
    const d = new Date(ts);
    return !Number.isNaN(d.getTime()) && isSameLocalDay(d, now);
  });
  const recentCompleted = completedAll.filter((t) => {
    const ts = t.completed_at || t.updated_at || t.created_at;
    return ts && ts >= weekAgoIso;
  });

  return {
    pendingTasks: pendingAll.slice(0, 15).map(summarizeTask),
    overdueTasks: overdueAll.slice(0, 8).map(summarizeTask),
    completedTodayTasks: completedToday.slice(0, 10).map(summarizeTask),
    recentCompletedTasks: recentCompleted.slice(0, 10).map(summarizeTask),
    activeGoals: goals || [],
    stats: {
      pendingCount: pendingAll.length,
      overdueCount: overdueAll.length,
      completedTodayCount: completedToday.length,
      completedThisWeekCount: recentCompleted.length,
      totalCompletedCount: completedAll.length,
    },
  };
}

export const TODO_TOOL_DECLARATIONS = [
  {
    name: 'getTodayTasks',
    description: "Get the user's tasks scheduled or created for today (pending and completed).",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'getPendingTasks',
    description: "Get the user's incomplete/pending tasks ordered by deadline and priority.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        limit: { type: Type.INTEGER, description: 'Max tasks to return (1-25).' },
      },
    },
  },
  {
    name: 'getCompletedTasks',
    description: "Get the user's completed tasks from the last N days.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        days: { type: Type.INTEGER, description: 'Lookback window in days (1-60).' },
      },
    },
  },
  {
    name: 'getOverdueTasks',
    description: "Get the user's pending tasks whose due_date has already passed.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'createTask',
    description: 'Create a new Todo task for the authenticated user.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Short clear task title.' },
        description: { type: Type.STRING, description: 'Optional details.' },
        priority: { type: Type.STRING, enum: PRIORITY_VALUES },
        due_date: {
          type: Type.STRING,
          description: 'Optional ISO 8601 date/time string, e.g. 2026-12-13T18:00:00Z.',
        },
      },
      required: ['title'],
    },
  },
  {
    name: 'updateTask',
    description: 'Update an existing task title, description, priority, due_date, or completion.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        taskId: { type: Type.STRING, description: 'Task UUID if known.' },
        titleQuery: { type: Type.STRING, description: 'Fallback partial title to find the task.' },
        title: { type: Type.STRING },
        description: { type: Type.STRING },
        priority: { type: Type.STRING, enum: PRIORITY_VALUES },
        due_date: { type: Type.STRING },
        completed: { type: Type.BOOLEAN },
      },
    },
  },
  {
    name: 'completeTask',
    description: 'Mark an existing task as completed.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        taskId: { type: Type.STRING, description: 'Task UUID if known.' },
        titleQuery: { type: Type.STRING, description: 'Task title or partial title to match.' },
      },
    },
  },
  {
    name: 'setTaskPriority',
    description: 'Change the priority (high, medium, low) of an existing task.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        taskId: { type: Type.STRING },
        titleQuery: { type: Type.STRING },
        priority: { type: Type.STRING, enum: PRIORITY_VALUES },
      },
      required: ['priority'],
    },
  },
  {
    name: 'setTaskDeadline',
    description: 'Set or clear the due_date deadline of an existing task.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        taskId: { type: Type.STRING },
        titleQuery: { type: Type.STRING },
        due_date: { type: Type.STRING, description: 'ISO 8601 date/time string or empty to clear.' },
      },
      required: ['due_date'],
    },
  },
  {
    name: 'getProductivitySummary',
    description: 'Retrieve productivity summary including completion rate, overdue count, and neglected tasks.',
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'requestDeleteTask',
    description:
      'Prepare a destructive task deletion that requires explicit user confirmation before executing.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        taskId: { type: Type.STRING },
        titleQuery: { type: Type.STRING },
      },
    },
  },
];

async function findOwnedTask(authedSupabase, userId, taskId, titleQuery) {
  if (taskId && z.string().uuid().safeParse(taskId).success) {
    const { data, error } = await authedSupabase
      .from('todos')
      .select('*')
      .eq('id', taskId)
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    if (!data) return { task: null, error: 'No matching task found for your account.' };
    return { task: data };
  }

  if (titleQuery && String(titleQuery).trim()) {
    const needle = String(titleQuery).trim();
    const { data, error } = await authedSupabase
      .from('todos')
      .select('*')
      .eq('user_id', userId)
      .ilike('title', `%${needle}%`)
      .order('created_at', { ascending: false })
      .limit(5);
    if (error) throw error;
    if (!data || data.length === 0) {
      return { task: null, error: `Could not find a task matching "${needle}".` };
    }
    const exact = data.find((t) => t.title.toLowerCase() === needle.toLowerCase());
    if (exact) return { task: exact };
    if (data.length === 1) return { task: data[0] };
    // Prefer pending match if multiple
    const pendingMatch = data.find((t) => !t.completed);
    if (pendingMatch && data.filter((t) => !t.completed).length === 1) {
      return { task: pendingMatch };
    }
    return {
      task: null,
      ambiguous: data.map((t) => ({ id: t.id, title: t.title, completed: t.completed })),
      error: `Multiple tasks matched "${needle}". Ask the user which one they mean.`,
    };
  }

  return { task: null, error: 'Missing taskId or titleQuery.' };
}

function normalizeIsoDate(raw) {
  if (raw === '' || raw === null) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

export async function executeTodoTool(toolName, rawArgs, { authedSupabase, userId }) {
  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};
  const now = new Date();

  switch (toolName) {
    case 'getTodayTasks': {
      const { data, error } = await authedSupabase
        .from('todos')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(80);
      if (error) throw error;
      const todayTasks = (data || []).filter((t) => isTaskDueToday(t, now)).map(summarizeTask);
      return {
        result: { count: todayTasks.length, tasks: todayTasks },
        mutated: false,
      };
    }

    case 'getPendingTasks': {
      const limit = Math.max(1, Math.min(25, Number(args.limit) || 15));
      const { data, error } = await authedSupabase
        .from('todos')
        .select('*')
        .eq('user_id', userId)
        .eq('completed', false)
        .limit(80);
      if (error) throw error;
      const sorted = sortPending(data || []).slice(0, limit).map(summarizeTask);
      return {
        result: { count: sorted.length, tasks: sorted },
        mutated: false,
      };
    }

    case 'getCompletedTasks': {
      const days = Math.max(1, Math.min(60, Number(args.days) || 7));
      const since = new Date(now.getTime() - days * 86400000).toISOString();
      const { data, error } = await authedSupabase
        .from('todos')
        .select('*')
        .eq('user_id', userId)
        .eq('completed', true)
        .gte('updated_at', since)
        .order('updated_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      const list = (data || []).map(summarizeTask);
      return {
        result: { count: list.length, days, tasks: list },
        mutated: false,
      };
    }

    case 'getOverdueTasks': {
      const { data, error } = await authedSupabase
        .from('todos')
        .select('*')
        .eq('user_id', userId)
        .eq('completed', false)
        .limit(80);
      if (error) throw error;
      const overdue = sortPending((data || []).filter((t) => isTaskOverdue(t, now))).map(summarizeTask);
      return {
        result: { count: overdue.length, tasks: overdue },
        mutated: false,
      };
    }

    case 'createTask': {
      const parsed = z
        .object({
          title: z.string().trim().min(1).max(200),
          description: z.string().trim().max(1000).optional(),
          priority: z.enum(PRIORITY_VALUES).optional(),
          due_date: z.string().optional(),
        })
        .safeParse(args);
      if (!parsed.success) {
        return { result: { ok: false, error: 'Invalid task parameters.' }, mutated: false };
      }

      let dueIso = null;
      if (parsed.data.due_date) {
        const normalized = normalizeIsoDate(parsed.data.due_date);
        if (normalized === undefined) {
          return { result: { ok: false, error: 'Invalid due_date format.' }, mutated: false };
        }
        dueIso = normalized;
      }

      const { data, error } = await authedSupabase
        .from('todos')
        .insert({
          user_id: userId,
          title: parsed.data.title,
          description: parsed.data.description || null,
          priority: parsed.data.priority || 'medium',
          completed: false,
          due_date: dueIso,
        })
        .select('*')
        .single();
      if (error) throw error;

      return {
        result: { ok: true, task: summarizeTask(data) },
        mutated: true,
        action: {
          type: 'create_task',
          summary: `Created task "${data.title}" (${data.priority})`,
          taskId: data.id,
          taskTitle: data.title,
        },
      };
    }

    case 'updateTask': {
      const found = await findOwnedTask(authedSupabase, userId, args.taskId, args.titleQuery);
      if (!found.task) {
        return { result: { ok: false, error: found.error, matches: found.ambiguous }, mutated: false };
      }

      const patch = {};
      if (typeof args.title === 'string' && args.title.trim()) {
        patch.title = args.title.trim().slice(0, 200);
      }
      if (typeof args.description === 'string') {
        patch.description = args.description.trim().slice(0, 1000);
      }
      if (PRIORITY_VALUES.includes(args.priority)) {
        patch.priority = args.priority;
      }
      if (typeof args.completed === 'boolean') {
        patch.completed = args.completed;
      }
      if (args.due_date !== undefined) {
        const normalized = normalizeIsoDate(args.due_date);
        if (normalized === undefined) {
          return { result: { ok: false, error: 'Invalid due_date format.' }, mutated: false };
        }
        patch.due_date = normalized;
      }

      if (Object.keys(patch).length === 0) {
        return { result: { ok: false, error: 'No valid update fields provided.' }, mutated: false };
      }

      const { data, error } = await authedSupabase
        .from('todos')
        .update(patch)
        .eq('id', found.task.id)
        .eq('user_id', userId)
        .select('*')
        .single();
      if (error) throw error;

      return {
        result: { ok: true, task: summarizeTask(data) },
        mutated: true,
        action: {
          type: 'update_task',
          summary: `Updated task "${data.title}"`,
          taskId: data.id,
          taskTitle: data.title,
        },
      };
    }

    case 'completeTask': {
      const found = await findOwnedTask(authedSupabase, userId, args.taskId, args.titleQuery);
      if (!found.task) {
        return { result: { ok: false, error: found.error, matches: found.ambiguous }, mutated: false };
      }

      const { data, error } = await authedSupabase
        .from('todos')
        .update({ completed: true })
        .eq('id', found.task.id)
        .eq('user_id', userId)
        .select('*')
        .single();
      if (error) throw error;

      return {
        result: { ok: true, task: summarizeTask(data) },
        mutated: true,
        action: {
          type: 'complete_task',
          summary: `Completed "${data.title}"`,
          taskId: data.id,
          taskTitle: data.title,
        },
      };
    }

    case 'setTaskPriority': {
      if (!PRIORITY_VALUES.includes(args.priority)) {
        return { result: { ok: false, error: 'Priority must be high, medium, or low.' }, mutated: false };
      }
      const found = await findOwnedTask(authedSupabase, userId, args.taskId, args.titleQuery);
      if (!found.task) {
        return { result: { ok: false, error: found.error, matches: found.ambiguous }, mutated: false };
      }

      const { data, error } = await authedSupabase
        .from('todos')
        .update({ priority: args.priority })
        .eq('id', found.task.id)
        .eq('user_id', userId)
        .select('*')
        .single();
      if (error) throw error;

      return {
        result: { ok: true, task: summarizeTask(data) },
        mutated: true,
        action: {
          type: 'set_priority',
          summary: `Set "${data.title}" priority to ${args.priority}`,
          taskId: data.id,
          taskTitle: data.title,
        },
      };
    }

    case 'setTaskDeadline': {
      const normalized = normalizeIsoDate(args.due_date);
      if (normalized === undefined) {
        return { result: { ok: false, error: 'Invalid due_date format.' }, mutated: false };
      }
      const found = await findOwnedTask(authedSupabase, userId, args.taskId, args.titleQuery);
      if (!found.task) {
        return { result: { ok: false, error: found.error, matches: found.ambiguous }, mutated: false };
      }

      const { data, error } = await authedSupabase
        .from('todos')
        .update({ due_date: normalized })
        .eq('id', found.task.id)
        .eq('user_id', userId)
        .select('*')
        .single();
      if (error) throw error;

      return {
        result: { ok: true, task: summarizeTask(data) },
        mutated: true,
        action: {
          type: 'set_deadline',
          summary: normalized
            ? `Set deadline for "${data.title}"`
            : `Cleared deadline for "${data.title}"`,
          taskId: data.id,
          taskTitle: data.title,
        },
      };
    }

    case 'getProductivitySummary': {
      const { data: allTodos, error } = await authedSupabase
        .from('todos')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })
        .limit(150);
      if (error) throw error;

      const list = allTodos || [];
      const pending = list.filter((t) => !t.completed);
      const completed = list.filter((t) => t.completed);
      const overdue = pending.filter((t) => isTaskOverdue(t, now));
      const oldestPending = pending.slice(0, 5).map(summarizeTask);
      const completionRate = list.length ? Math.round((completed.length / list.length) * 100) : 0;

      return {
        result: {
          totalTasks: list.length,
          completedCount: completed.length,
          pendingCount: pending.length,
          overdueCount: overdue.length,
          completionRatePercent: completionRate,
          oldestPendingTasks: oldestPending,
        },
        mutated: false,
      };
    }

    case 'requestDeleteTask': {
      const found = await findOwnedTask(authedSupabase, userId, args.taskId, args.titleQuery);
      if (!found.task) {
        return { result: { ok: false, error: found.error, matches: found.ambiguous }, mutated: false };
      }
      return {
        result: {
          pendingConfirmation: true,
          taskId: found.task.id,
          title: found.task.title,
          message: 'Ask the user to confirm deletion using the confirmation button.',
        },
        mutated: false,
        action: {
          type: 'confirm_delete_task',
          summary: `Confirm deleting "${found.task.title}"?`,
          requiresConfirmation: true,
          taskId: found.task.id,
          taskTitle: found.task.title,
        },
      };
    }

    default:
      return { result: { ok: false, error: `Unknown tool: ${toolName}` }, mutated: false };
  }
}
