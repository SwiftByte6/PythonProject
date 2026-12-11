import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticateCompanionRequest } from '@/lib/companion/auth';
import {
  PERSONAL_FACT_SECTION_IDS,
  createPersonalFact,
  deletePersonalFact,
  listPersonalFacts,
  updatePersonalFact,
} from '@/lib/lifeContext/personalFactsService';

const CreateSchema = z.object({
  section: z.enum(PERSONAL_FACT_SECTION_IDS),
  title: z.string().trim().min(1, 'Title is required').max(140),
  content: z.string().trim().min(1, 'Details are required').max(3000),
  importance: z.number().int().min(1).max(5).default(3),
  ai_accessible: z.boolean().default(true),
});

const UpdateSchema = z.object({
  id: z.string().uuid(),
  section: z.enum(PERSONAL_FACT_SECTION_IDS).optional(),
  title: z.string().trim().min(1).max(140).optional(),
  content: z.string().trim().min(1).max(3000).optional(),
  importance: z.number().int().min(1).max(5).optional(),
  ai_accessible: z.boolean().optional(),
});

export async function GET(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const { searchParams } = new URL(request.url);
    const { facts, tableMissing } = await listPersonalFacts(
      auth.authedSupabase,
      auth.user.id,
      { section: searchParams.get('section') || '' }
    );

    return NextResponse.json({ facts, schemaReady: !tableMissing }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to load life context.' },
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
        { error: parsed.error.issues[0]?.message || 'Invalid life context payload.' },
        { status: 400 }
      );
    }

    const { fact, tableMissing } = await createPersonalFact(
      auth.authedSupabase,
      auth.user.id,
      parsed.data
    );

    if (tableMissing) {
      return NextResponse.json(
        { error: 'personal_facts table not created yet. Run life_context_schema.sql.' },
        { status: 503 }
      );
    }

    return NextResponse.json({ fact }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to save life context.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const body = await request.json();
    const parsed = UpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid update payload.' },
        { status: 400 }
      );
    }

    const { id, ...patch } = parsed.data;
    const { fact, tableMissing } = await updatePersonalFact(
      auth.authedSupabase,
      auth.user.id,
      id,
      patch
    );

    if (tableMissing) {
      return NextResponse.json({ error: 'personal_facts table missing.' }, { status: 503 });
    }
    if (!fact) return NextResponse.json({ error: 'Item not found.' }, { status: 404 });

    return NextResponse.json({ fact }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to update life context.' },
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

    const { deleted, tableMissing } = await deletePersonalFact(
      auth.authedSupabase,
      auth.user.id,
      id
    );

    if (tableMissing) {
      return NextResponse.json({ error: 'personal_facts table missing.' }, { status: 503 });
    }

    return NextResponse.json({ deleted }, { status: deleted ? 200 : 404 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to delete item.' },
      { status: 500 }
    );
  }
}
