import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticateCompanionRequest } from '@/lib/companion/auth';
import {
  JOURNAL_MOODS,
  createJournalEntry,
  deleteJournalEntry,
  listJournalEntries,
  updateJournalEntry,
} from '@/lib/lifeContext/journalService';

const AttachmentSchema = z.object({
  path: z.string().min(1),
  name: z.string().min(1).max(200),
  size: z.number().nonnegative().optional(),
  contentType: z.string().optional(),
  url: z.string().nullable().optional(),
});

const CreateSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(180),
  content: z.string().max(20000).default(''),
  entry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  entry_type: z.enum(['freewrite', 'reflection']).default('freewrite'),
  reflection_data: z.record(z.string(), z.string().max(4000)).optional(),
  mood: z.enum(JOURNAL_MOODS).nullable().optional(),
  tags: z.array(z.string().max(40)).max(12).optional(),
  attachments: z.array(AttachmentSchema).max(6).optional(),
  ai_accessible: z.boolean().default(true),
});

const UpdateSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(180).optional(),
  content: z.string().max(20000).optional(),
  entry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  entry_type: z.enum(['freewrite', 'reflection']).optional(),
  reflection_data: z.record(z.string(), z.string().max(4000)).optional(),
  mood: z.enum(JOURNAL_MOODS).nullable().optional(),
  tags: z.array(z.string().max(40)).max(12).optional(),
  attachments: z.array(AttachmentSchema).max(6).optional(),
  ai_accessible: z.boolean().optional(),
});

export async function GET(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const { searchParams } = new URL(request.url);
    const { entries, tags, tableMissing } = await listJournalEntries(
      auth.authedSupabase,
      auth.user.id,
      {
        search: searchParams.get('q') || '',
        tag: searchParams.get('tag') || '',
        mood: searchParams.get('mood') || '',
        dateFrom: searchParams.get('dateFrom') || '',
        dateTo: searchParams.get('dateTo') || '',
        aiOnly: searchParams.get('aiOnly') === 'true',
      }
    );

    return NextResponse.json({ entries, tags, schemaReady: !tableMissing }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to load journal entries.' },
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
        { error: parsed.error.issues[0]?.message || 'Invalid journal entry.' },
        { status: 400 }
      );
    }

    const { entry, tableMissing } = await createJournalEntry(
      auth.authedSupabase,
      auth.user.id,
      parsed.data
    );

    if (tableMissing) {
      return NextResponse.json(
        { error: 'Journal tables not set up yet. Run life_context_schema.sql.' },
        { status: 503 }
      );
    }

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to save journal entry.' },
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
        { error: parsed.error.issues[0]?.message || 'Invalid journal update.' },
        { status: 400 }
      );
    }

    const { id, ...patch } = parsed.data;
    const { entry, tableMissing } = await updateJournalEntry(
      auth.authedSupabase,
      auth.user.id,
      id,
      patch
    );

    if (tableMissing) {
      return NextResponse.json({ error: 'Journal tables missing.' }, { status: 503 });
    }
    if (!entry) return NextResponse.json({ error: 'Entry not found.' }, { status: 404 });

    return NextResponse.json({ entry }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to update journal entry.' },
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
      return NextResponse.json({ error: 'Valid entry id is required.' }, { status: 400 });
    }

    const { deleted, tableMissing } = await deleteJournalEntry(
      auth.authedSupabase,
      auth.user.id,
      id
    );

    if (tableMissing) {
      return NextResponse.json({ error: 'Journal tables missing.' }, { status: 503 });
    }

    return NextResponse.json({ deleted }, { status: deleted ? 200 : 404 });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Failed to delete journal entry.' },
      { status: 500 }
    );
  }
}
