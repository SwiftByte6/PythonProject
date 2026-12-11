import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticateCompanionRequest } from '@/lib/companion/auth';
import {
  LEGACY_SAFE_MEMORY_CATEGORIES,
  MEMORY_TYPES,
} from '@/lib/companion/schema';
import { listUserMemories } from '@/lib/companion/memory/memoryRetrievalService';
import {
  deleteMemoryById,
  updateMemoryById,
  upsertDurableMemory,
} from '@/lib/companion/memory/memoryExtractionService';

export async function GET(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('q') || '';
    const category = searchParams.get('category') || '';

    const { memories, tableMissing } = await listUserMemories(
      auth.authedSupabase,
      auth.user.id,
      { search, category, limit: 60 }
    );

    return NextResponse.json({ memories, schemaReady: !tableMissing }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || 'Failed to load memories.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const parsed = z
      .object({
        memory_type: z.enum(MEMORY_TYPES).default('profile'),
        category: z.enum(LEGACY_SAFE_MEMORY_CATEGORIES).default('other'),
        content: z.string().trim().min(2).max(280),
        importance: z.number().int().min(1).max(5).default(4),
      })
      .safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid memory payload.' }, { status: 400 });
    }

    const { memory, updated, tableMissing } = await upsertDurableMemory(
      auth.authedSupabase,
      auth.user.id,
      { ...parsed.data, confidence: 1.0 }
    );

    if (tableMissing) {
      return NextResponse.json(
        { error: 'companion_memories table is not created yet. Run companion_schema.sql.' },
        { status: 503 }
      );
    }

    return NextResponse.json({ memory, updated }, { status: updated ? 200 : 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || 'Failed to save memory.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const parsed = z
      .object({
        id: z.string().uuid(),
        content: z.string().trim().min(2).max(280).optional(),
        category: z.enum(LEGACY_SAFE_MEMORY_CATEGORIES).optional(),
        memory_type: z.enum(MEMORY_TYPES).optional(),
        importance: z.number().int().min(1).max(5).optional(),
      })
      .safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid memory update payload.' }, { status: 400 });
    }

    const { id, ...patch } = parsed.data;
    const { memory, tableMissing } = await updateMemoryById(
      auth.authedSupabase,
      auth.user.id,
      id,
      patch
    );

    if (tableMissing) {
      return NextResponse.json({ error: 'companion_memories table missing.' }, { status: 503 });
    }
    if (!memory) {
      return NextResponse.json({ error: 'Memory not found.' }, { status: 404 });
    }

    return NextResponse.json({ memory }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || 'Failed to update memory.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id || !z.string().uuid().safeParse(id).success) {
      return NextResponse.json({ error: 'Valid memory id is required.' }, { status: 400 });
    }

    const { deleted, tableMissing } = await deleteMemoryById(
      auth.authedSupabase,
      auth.user.id,
      id
    );

    if (tableMissing) {
      return NextResponse.json(
        { error: 'companion_memories table is missing.' },
        { status: 503 }
      );
    }

    if (!deleted) {
      return NextResponse.json({ error: 'Memory not found.' }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || 'Failed to delete memory.' },
      { status: 500 }
    );
  }
}
