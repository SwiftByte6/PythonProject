import { generateTextEmbedding, toPgVector } from '@/lib/gemini/embeddings';
import { isMissingRelationError } from '@/lib/companion/supabaseErrors';

export const PERSONAL_GOAL_CATEGORIES = [
  { id: 'achieve', label: 'Achievement' },
  { id: 'skill', label: 'Skill to Learn' },
  { id: 'project', label: 'Project to Build' },
  { id: 'place', label: 'Place to Visit' },
  { id: 'milestone', label: 'Milestone' },
  { id: 'ambition', label: 'Long-term Ambition' },
];

export const PERSONAL_GOAL_CATEGORY_IDS = PERSONAL_GOAL_CATEGORIES.map((c) => c.id);
export const PERSONAL_GOAL_STATUSES = ['active', 'in_progress', 'completed', 'paused'];

const GOAL_SELECT =
  'id, linked_goal_id, category, title, description, target_date, status, created_at, updated_at';

export async function listPersonalGoals(authedSupabase, userId, { category = '', status = '' } = {}) {
  let query = authedSupabase
    .from('personal_goals')
    .select(GOAL_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);

  if (category) query = query.eq('category', category);
  if (status) query = query.eq('status', status);

  const { data, error } = await query;
  if (error) {
    if (isMissingRelationError(error)) return { goals: [], tableMissing: true };
    throw error;
  }

  const goalsList = data || [];
  const linkedGoalIds = goalsList.map((g) => g.linked_goal_id).filter(Boolean);

  let tasksByGoalId = new Map();
  if (linkedGoalIds.length > 0) {
    const { data: linkedTodos } = await authedSupabase
      .from('todos')
      .select('id, title, completed, priority, due_date, goal_id')
      .eq('user_id', userId)
      .in('goal_id', linkedGoalIds)
      .order('created_at', { ascending: true });

    for (const todo of linkedTodos || []) {
      const arr = tasksByGoalId.get(todo.goal_id) || [];
      arr.push(todo);
      tasksByGoalId.set(todo.goal_id, arr);
    }
  }

  const enriched = goalsList.map((g) => ({
    ...g,
    linkedTasks: g.linked_goal_id ? tasksByGoalId.get(g.linked_goal_id) || [] : [],
  }));

  return { goals: enriched, tableMissing: false };
}

export async function createPersonalGoal(authedSupabase, userId, input) {
  const vec = await generateTextEmbedding(
    `${input.category}: ${input.title}\n${input.description || ''}`
  );

  const { data, error } = await authedSupabase
    .from('personal_goals')
    .insert({
      user_id: userId,
      category: input.category || 'achieve',
      title: input.title,
      description: input.description || '',
      target_date: input.target_date || null,
      status: input.status || 'active',
      linked_goal_id: input.linked_goal_id || null,
      ...(vec ? { embedding: toPgVector(vec) } : {}),
    })
    .select(GOAL_SELECT)
    .single();

  if (error) {
    if (isMissingRelationError(error)) return { goal: null, tableMissing: true };
    throw error;
  }

  return { goal: { ...data, linkedTasks: [] }, tableMissing: false };
}

export async function updatePersonalGoal(authedSupabase, userId, goalId, patch) {
  const { data: existing, error: fetchErr } = await authedSupabase
    .from('personal_goals')
    .select(GOAL_SELECT)
    .eq('id', goalId)
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr) {
    if (isMissingRelationError(fetchErr)) return { goal: null, tableMissing: true };
    throw fetchErr;
  }
  if (!existing) return { goal: null, tableMissing: false };

  const next = {
    category: patch.category !== undefined ? patch.category : existing.category,
    title: patch.title !== undefined ? patch.title : existing.title,
    description: patch.description !== undefined ? patch.description : existing.description,
    target_date: patch.target_date !== undefined ? patch.target_date : existing.target_date,
    status: patch.status !== undefined ? patch.status : existing.status,
    linked_goal_id:
      patch.linked_goal_id !== undefined ? patch.linked_goal_id : existing.linked_goal_id,
  };

  let embeddingPatch = {};
  if (patch.title !== undefined || patch.description !== undefined || patch.category !== undefined) {
    const vec = await generateTextEmbedding(`${next.category}: ${next.title}\n${next.description}`);
    if (vec) embeddingPatch = { embedding: toPgVector(vec) };
  }

  const { data, error } = await authedSupabase
    .from('personal_goals')
    .update({ ...next, ...embeddingPatch })
    .eq('id', goalId)
    .eq('user_id', userId)
    .select(GOAL_SELECT)
    .single();

  if (error) throw error;

  if (data.linked_goal_id && patch.status) {
    const mappedGoalStatus =
      patch.status === 'completed'
        ? 'completed'
        : patch.status === 'paused'
        ? 'paused'
        : 'active';
    await authedSupabase
      .from('goals')
      .update({ status: mappedGoalStatus })
      .eq('id', data.linked_goal_id)
      .eq('user_id', userId);
  }

  return { goal: data, tableMissing: false };
}

export async function deletePersonalGoal(authedSupabase, userId, goalId) {
  const { data, error } = await authedSupabase
    .from('personal_goals')
    .delete()
    .eq('id', goalId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) {
    if (isMissingRelationError(error)) return { deleted: false, tableMissing: true };
    throw error;
  }
  return { deleted: Boolean(data), tableMissing: false };
}

/**
 * Converts a personal goal into actionable tasks inside the existing `goals`,
 * `goal_parts`, and `todos` tables without duplicating task management.
 */
export async function convertPersonalGoalToTodoTasks(
  authedSupabase,
  userId,
  personalGoalId,
  tasksInput = []
) {
  const { data: pGoal, error: fetchErr } = await authedSupabase
    .from('personal_goals')
    .select(GOAL_SELECT)
    .eq('id', personalGoalId)
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr) {
    if (isMissingRelationError(fetchErr)) return { createdTasks: [], tableMissing: true };
    throw fetchErr;
  }
  if (!pGoal) throw new Error('Personal goal not found.');

  let linkedGoalId = pGoal.linked_goal_id;
  if (!linkedGoalId) {
    const { data: createdCoreGoal, error: goalErr } = await authedSupabase
      .from('goals')
      .insert({
        user_id: userId,
        title: pGoal.title,
        description: pGoal.description || null,
        deadline: pGoal.target_date || null,
        status: pGoal.status === 'completed' ? 'completed' : 'active',
      })
      .select('id')
      .single();

    if (goalErr) throw goalErr;
    linkedGoalId = createdCoreGoal.id;

    await authedSupabase
      .from('personal_goals')
      .update({
        linked_goal_id: linkedGoalId,
        status: pGoal.status === 'active' ? 'in_progress' : pGoal.status,
      })
      .eq('id', personalGoalId)
      .eq('user_id', userId);
  }

  // Ensure at least one goal_part exists so the existing Goals dashboard displays subtasks smoothly
  let { data: parts } = await authedSupabase
    .from('goal_parts')
    .select('id')
    .eq('goal_id', linkedGoalId)
    .order('sort_order', { ascending: true })
    .limit(1);

  let partId = parts?.[0]?.id || null;
  if (!partId) {
    const { data: createdPart, error: partErr } = await authedSupabase
      .from('goal_parts')
      .insert({
        goal_id: linkedGoalId,
        title: 'Action Plan',
        description: `Tasks generated from ${pGoal.category} goal`,
        sort_order: 0,
      })
      .select('id')
      .single();

    if (!partErr && createdPart?.id) partId = createdPart.id;
  }

  const cleanTasks = (Array.isArray(tasksInput) ? tasksInput : [])
    .map((t) => ({
      title: String(t?.title || '').trim().slice(0, 160),
      description: t?.description ? String(t.description).trim().slice(0, 500) : null,
      priority: ['high', 'medium', 'low'].includes(t?.priority) ? t.priority : 'medium',
      due_date: t?.due_date || null,
    }))
    .filter((t) => t.title.length > 0)
    .slice(0, 12);

  if (cleanTasks.length === 0) {
    throw new Error('Provide at least one non-empty task title.');
  }

  const rows = cleanTasks.map((t) => ({
    user_id: userId,
    title: t.title,
    description: t.description,
    priority: t.priority,
    due_date: t.due_date,
    completed: false,
    goal_id: linkedGoalId,
    goal_part_id: partId,
  }));

  const { data: insertedTodos, error: insertErr } = await authedSupabase
    .from('todos')
    .insert(rows)
    .select('*');

  if (insertErr) throw insertErr;

  return {
    linkedGoalId,
    createdTasks: insertedTodos || [],
    tableMissing: false,
  };
}
