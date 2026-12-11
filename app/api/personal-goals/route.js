import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticateCompanionRequest } from '@/lib/companion/auth';
import {
  PERSONAL_GOAL_CATEGORY_IDS,
  PERSONAL_GOAL_STATUSES,
  convertPersonalGoalToTodoTasks,
  createPersonalGoal,
  deletePersonalGoal,
  listPersonalGoals,
  updatePersonalGoal,
} from '@/lib/lifeContext/personalGoalsService';

const CreateSchema = z.object({
  category: z.enum(PERSONAL_GOAL_CATEGORY_IDS).default('achieve'),
  title: z.string().trim().min(1, 'Title is required').max(160),
  description: z.string().max(2000).default(''),
  target_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  status: z.enum(PERSONAL_GOAL_STATUSES).default('active'),
});

const PatchSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(['update', 'convert_to_tasks']).default('update'),
  category: z.enum(PERSONAL_GOAL_CATEGORY_IDS).optional(),
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().max(2000).optional(),
  target_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  status: z.enum(PERSONAL_GOAL_STATUSES).optional(),
  tasks: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(160),
        description: z.string().max(500).optional(),
        priority: z.enum(['high', 'medium', 'low']).default('medium'),
        due_date: z.string().nullable().optional(),
      })
    )
    .max(12)
    .optional(),
});

export async function GET(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const { searchParams } = new URL(request.url);
    const { goals, tableMissing } = await listPersonalGoals(
      auth.authedSupabase,
      auth.user.id,
      {
        category: searchParams.get('category') || '',
        status: searchParams.get('status') || '',
      }
    );

    return NextResponse.json({ goals, schemaReady: !tableMissing }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to load personal goals.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const body = await request.json();
    const parsed = CreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid personal goal.' },
        { status: 400 }
      );
    }

    const { goal, tableMissing } = await createPersonalGoal(
      auth.authedSupabase,
      auth.user.id,
      parsed.data
    );

    if (tableMissing) {
      return NextResponse.json(
        { error: 'personal_goals table missing. Run life_context_schema.sql.' },
        { status: 503 }
      );
    }

    return NextResponse.json({ goal }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to save personal goal.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const body = await request.json();
    const parsed = PatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid personal goal update.' },
        { status: 400 }
      );
    }

    const { id, action, tasks, ...patch } = parsed.data;

    if (action === 'convert_to_tasks') {
      const result = await convertPersonalGoalToTodoTasks(
        auth.authedSupabase,
        auth.user.id,
        id,
        tasks || []
      );
      if (result.tableMissing) {
        return NextResponse.json({ error: 'personal_goals table missing.' }, { status: 503 });
      }
      return NextResponse.json(result, { status: 201 });
    }

    const { goal, tableMissing } = await updatePersonalGoal(
      auth.authedSupabase,
      auth.user.id,
      id,
      patch
    );

    if (tableMissing) {
      return NextResponse.json({ error: 'personal_goals table missing.' }, { status: 503 });
    }
    if (!goal) return NextResponse.json({ error: 'Goal not found.' }, { status: 404 });

    return NextResponse.json({ goal }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to update personal goal.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id || !z.string().uuid().safeParse(id).success) {
      return NextResponse.json({ error: 'Valid id is required.' }, { status: 400 });
    }

    const { deleted, tableMissing } = await deletePersonalGoal(
      auth.authedSupabase,
      auth.user.id,
      id
    );

    if (tableMissing) {
      return NextResponse.json({ error: 'personal_goals table missing.' }, { status: 503 });
    }

    return NextResponse.json({ deleted }, { status: deleted ? 200 : 404 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to delete personal goal.' },
      { status: 500 }
    );
  }
}
