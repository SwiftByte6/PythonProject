import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticateCompanionRequest } from '@/lib/companion/auth';
import {
  clearConversationMessages,
  createNewConversation,
  deleteConversation,
  getConversationById,
  listConversations,
} from '@/lib/companion/conversations/conversationService';
import { createGeminiClient, getGeminiConfig } from '@/lib/gemini/client';
import { maybeRunBatchedMemoryExtraction } from '@/lib/companion/memory/memoryExtractionService';
import { maybeUpdateConversationSummary } from '@/lib/companion/conversations/summarizationService';

export async function GET(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { conversations, tableMissing } = await listConversations(
      auth.authedSupabase,
      auth.user.id,
      30
    );

    return NextResponse.json({ conversations, schemaReady: !tableMissing }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || 'Failed to list conversations.' },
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

    const body = await request.json().catch(() => ({}));
    const parsed = z
      .object({
        title: z.string().trim().max(120).optional(),
        finalizeConversationId: z.string().uuid().nullable().optional(),
      })
      .safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid conversation request.' }, { status: 400 });
    }

    // When ending/switching from a previous conversation, extract any remaining durable memories
    if (parsed.data.finalizeConversationId && getGeminiConfig().isConfigured) {
      try {
        const { ai, model } = createGeminiClient();
        const { conversation: prevConv } = await getConversationById(
          auth.authedSupabase,
          auth.user.id,
          parsed.data.finalizeConversationId
        );
        if (prevConv) {
          await Promise.all([
            maybeRunBatchedMemoryExtraction({
              ai,
              model,
              authedSupabase: auth.authedSupabase,
              userId: auth.user.id,
              conversation: prevConv,
              force: true,
            }),
            maybeUpdateConversationSummary({
              ai,
              model,
              authedSupabase: auth.authedSupabase,
              userId: auth.user.id,
              conversation: prevConv,
            }),
          ]);
        }
      } catch (err) {
        console.warn('Finalize conversation background step skipped:', err?.message);
      }
    }

    const { conversation, tableMissing } = await createNewConversation(
      auth.authedSupabase,
      auth.user.id,
      parsed.data.title || 'Chat with Kia'
    );

    if (tableMissing) {
      return NextResponse.json(
        { error: 'companion_conversations table is missing. Run companion_schema.sql.' },
        { status: 503 }
      );
    }

    return NextResponse.json({ conversation }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || 'Failed to create conversation.' },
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
    const mode = searchParams.get('mode') || 'clear';

    if (!id || !z.string().uuid().safeParse(id).success) {
      return NextResponse.json({ error: 'Valid conversation id is required.' }, { status: 400 });
    }

    if (mode === 'delete') {
      const res = await deleteConversation(auth.authedSupabase, auth.user.id, id);
      if (res.tableMissing) {
        return NextResponse.json({ error: 'companion_conversations table missing.' }, { status: 503 });
      }
      return NextResponse.json({ deleted: res.deleted, id }, { status: 200 });
    }

    const res = await clearConversationMessages(auth.authedSupabase, auth.user.id, id);
    if (res.tableMissing) {
      return NextResponse.json({ error: 'companion_messages table missing.' }, { status: 503 });
    }

    return NextResponse.json({ cleared: res.cleared, id }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || 'Failed to modify conversation.' },
      { status: 500 }
    );
  }
}
