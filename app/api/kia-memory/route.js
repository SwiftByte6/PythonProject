import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticateCompanionRequest } from '@/lib/companion/auth';
import {
  deleteKiaMemory,
  listKiaMemories,
  saveOrSuggestKiaMemory,
  updateKiaMemory,
} from '@/lib/lifeContext/kiaMemoryService';

const CATEGORIES = [
  'goal',
  'preference',
  'project',
  'personal_event',
  'commitment',
  'recurring_context',
  'fact',
  'ambition',
  'other',
];

export async function GET(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const { searchParams } = new URL(request.url);
    const { memories, tableMissing } = await listKiaMemories(auth.authedSupabase, auth.user.id, {
      status: searchParams.get('status') || '',
      search: searchParams.get('q') || '',
      category: searchParams.get('category') || '',
    });

    return NextResponse.json({ memories, schemaReady: !tableMissing }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to load Kia memories.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const body = await request.json();
    const parsed = z
      .object({
        memory_type: z.enum(['profile', 'episodic']).default('profile'),
        category: z.enum(CATEGORIES).default('other'),
        content: z.string().trim().min(2).max(280),
        importance: z.number().int().min(1).max(5).default(4),
        status: z.enum(['pending', 'approved']).default('approved'),
      })
      .safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid Kia memory payload.' }, { status: 400 });
    }

    const { memory, duplicate, tableMissing } = await saveOrSuggestKiaMemory(
      auth.authedSupabase,
      auth.user.id,
      {
        ...parsed.data,
        confidence: 1.0,
        source: { source_type: 'manual', source_excerpt: parsed.data.content },
      }
    );

    if (tableMissing) {
      return NextResponse.json(
        { error: 'kia_memory table missing. Run life_context_schema.sql.' },
        { status: 503 }
      );
    }

    return NextResponse.json({ memory, duplicate }, { status: duplicate ? 200 : 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to save Kia memory.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const body = await request.json();
    const parsed = z
      .object({
        id: z.string().uuid(),
        content: z.string().trim().min(2).max(280).optional(),
        category: z.enum(CATEGORIES).optional(),
        memory_type: z.enum(['profile', 'episodic']).optional(),
        importance: z.number().int().min(1).max(5).optional(),
        status: z.enum(['pending', 'approved', 'rejected']).optional(),
      })
      .safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid memory update payload.' }, { status: 400 });
    }

    const { id, ...patch } = parsed.data;
    const { memory, tableMissing } = await updateKiaMemory(
      auth.authedSupabase,
      auth.user.id,
      id,
      patch
    );

    if (tableMissing) {
      return NextResponse.json({ error: 'kia_memory table missing.' }, { status: 503 });
    }
    if (!memory) return NextResponse.json({ error: 'Memory not found.' }, { status: 404 });

    return NextResponse.json({ memory }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to update Kia memory.' },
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

    const { deleted, tableMissing } = await deleteKiaMemory(
      auth.authedSupabase,
      auth.user.id,
      id
    );

    if (tableMissing) {
      return NextResponse.json({ error: 'kia_memory table missing.' }, { status: 503 });
    }

    return NextResponse.json({ deleted }, { status: deleted ? 200 : 404 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to delete Kia memory.' },
      { status: 500 }
    );
  }
}
