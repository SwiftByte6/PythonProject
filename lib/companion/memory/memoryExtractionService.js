import { MemoryExtractSchema, extractJsonString } from '@/lib/companion/schema';
import { isMissingColumnError, isMissingRelationError } from '@/lib/companion/supabaseErrors';
import { generateUnifiedChatCompletion } from '@/lib/ai/client';
import { MEMORY_EXTRACT_JSON_SCHEMA } from '@/lib/ai/schemas';
import { updateConversationMeta } from '@/lib/companion/conversations/conversationService';
import {
  getMessagesSliceAsc,
  getTotalMessageCount,
} from '@/lib/companion/conversations/messageService';
import { saveOrSuggestKiaMemory } from '@/lib/lifeContext/kiaMemoryService';
import { listUserMemories } from './memoryRetrievalService';

const EXTRACTION_BATCH_SIZE = 6;

function normalizeWords(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3)
  );
}

function jaccardSimilarity(aText, bText) {
  const a = normalizeWords(aText);
  const b = normalizeWords(bText);
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  a.forEach((w) => {
    if (b.has(w)) intersection++;
  });
  const union = a.size + b.size - intersection;
  return union > 0 ? intersection / union : 0;
}

function findSimilarMemory(existingList, candidateContent) {
  const lower = candidateContent.trim().toLowerCase();
  for (const existing of existingList) {
    const exLower = existing.content.trim().toLowerCase();
    if (exLower === lower || exLower.includes(lower) || lower.includes(exLower)) {
      return existing;
    }
    if (jaccardSimilarity(exLower, lower) >= 0.62) {
      return existing;
    }
  }
  return null;
}

export async function upsertDurableMemory(
  authedSupabase,
  userId,
  {
    memory_type = 'profile',
    category = 'other',
    content,
    importance = 3,
    confidence = 0.85,
    conversationId = null,
  },
  existingMemories = null
) {
  const clean = String(content || '').trim().slice(0, 280);
  if (!clean) return { memory: null, updated: false, tableMissing: false };

  let existingList = existingMemories;
  if (!existingList) {
    const res = await listUserMemories(authedSupabase, userId, { limit: 60 });
    if (res.tableMissing) return { memory: null, updated: false, tableMissing: true };
    existingList = res.memories;
  }

  const similar = findSimilarMemory(existingList, clean);
  const nowIso = new Date().toISOString();

  if (similar) {
    const nextImportance = Math.max(similar.importance || 3, Math.round(importance));
    const nextConfidence = Math.max(similar.confidence || 0.8, Number(confidence) || 0.85);
    let { data, error } = await authedSupabase
      .from('companion_memories')
      .update({
        memory_type,
        category,
        content: clean,
        importance: Math.max(1, Math.min(5, nextImportance)),
        confidence: Math.max(0, Math.min(1, nextConfidence)),
        updated_at: nowIso,
        last_accessed_at: nowIso,
      })
      .eq('id', similar.id)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error && isMissingColumnError(error)) {
      ({ data, error } = await authedSupabase
        .from('companion_memories')
        .update({
          category,
          content: clean,
          importance: Math.max(1, Math.min(5, nextImportance)),
          updated_at: nowIso,
        })
        .eq('id', similar.id)
        .eq('user_id', userId)
        .select('*')
        .single());
    }

    if (error) {
      if (isMissingRelationError(error)) {
        return { memory: null, updated: false, tableMissing: true };
      }
      throw error;
    }

    return { memory: data, updated: true, tableMissing: false };
  }

  let { data, error } = await authedSupabase
    .from('companion_memories')
    .insert({
      user_id: userId,
      memory_type,
      category,
      content: clean,
      importance: Math.max(1, Math.min(5, Math.round(importance))),
      confidence: Math.max(0, Math.min(1, Number(confidence) || 0.85)),
      source_conversation_id: conversationId || null,
      last_accessed_at: nowIso,
    })
    .select('*')
    .single();

  if (error && isMissingColumnError(error)) {
    ({ data, error } = await authedSupabase
      .from('companion_memories')
      .insert({
        user_id: userId,
        category,
        content: clean,
        importance: Math.max(1, Math.min(5, Math.round(importance))),
        source_conversation_id: conversationId || null,
      })
      .select('*')
      .single());
  }

  if (error) {
    if (isMissingRelationError(error)) {
      return { memory: null, updated: false, tableMissing: true };
    }
    throw error;
  }

  return { memory: data, updated: false, tableMissing: false };
}

export async function updateMemoryById(authedSupabase, userId, memoryId, patch) {
  const updatePayload = {
    updated_at: new Date().toISOString(),
  };
  if (typeof patch.content === 'string' && patch.content.trim()) {
    updatePayload.content = patch.content.trim().slice(0, 280);
  }
  if (patch.category) updatePayload.category = patch.category;
  if (patch.memory_type) updatePayload.memory_type = patch.memory_type;
  if (typeof patch.importance === 'number') {
    updatePayload.importance = Math.max(1, Math.min(5, Math.round(patch.importance)));
  }

  let { data, error } = await authedSupabase
    .from('companion_memories')
    .update(updatePayload)
    .eq('id', memoryId)
    .eq('user_id', userId)
    .select('*')
    .maybeSingle();

  if (error && isMissingColumnError(error)) {
    delete updatePayload.memory_type;
    ({ data, error } = await authedSupabase
      .from('companion_memories')
      .update(updatePayload)
      .eq('id', memoryId)
      .eq('user_id', userId)
      .select('*')
      .maybeSingle());
  }

  if (error) {
    if (isMissingRelationError(error)) return { memory: null, tableMissing: true };
    throw error;
  }

  return { memory: data, tableMissing: false };
}

export async function deleteMemoryById(authedSupabase, userId, memoryId) {
  const { data, error } = await authedSupabase
    .from('companion_memories')
    .delete()
    .eq('id', memoryId)
    .eq('user_id', userId)
    .select('id, content')
    .maybeSingle();

  if (error) {
    if (isMissingRelationError(error)) return { deleted: false, tableMissing: true };
    throw error;
  }

  return { deleted: Boolean(data), memory: data, tableMissing: false };
}

export async function forgetMemoryByQuery(authedSupabase, userId, queryText) {
  const needle = String(queryText || '').trim();
  if (!needle) return { deletedCount: 0, deletedContents: [] };

  const { memories, tableMissing } = await listUserMemories(authedSupabase, userId, {
    limit: 60,
  });
  if (tableMissing || memories.length === 0) {
    return { deletedCount: 0, deletedContents: [] };
  }

  const lower = needle.toLowerCase();
  const matches = memories.filter(
    (m) =>
      m.content.toLowerCase().includes(lower) ||
      jaccardSimilarity(m.content, needle) >= 0.35
  );

  if (matches.length === 0) {
    return { deletedCount: 0, deletedContents: [] };
  }

  const ids = matches.slice(0, 3).map((m) => m.id);
  const { error } = await authedSupabase
    .from('companion_memories')
    .delete()
    .in('id', ids)
    .eq('user_id', userId);

  if (error) throw error;

  return {
    deletedCount: ids.length,
    deletedContents: matches.slice(0, 3).map((m) => m.content),
  };
}

/**
 * Batched durable memory extraction: runs ONLY when enough unextracted messages
 * have accumulated (>= EXTRACTION_BATCH_SIZE) or when explicitly finalizing a chat.
 */
export async function maybeRunBatchedMemoryExtraction({
  aiSession,
  authedSupabase,
  userId,
  conversation,
  force = false,
}) {
  if (!aiSession || !conversation?.id) return [];

  try {
    const totalCount = await getTotalMessageCount(authedSupabase, userId, conversation.id);
    const lastExtracted = Number(conversation.last_extracted_message_count) || 0;
    const unextractedCount = totalCount - lastExtracted;

    if (!force && unextractedCount < EXTRACTION_BATCH_SIZE) {
      return [];
    }
    if (unextractedCount <= 0) return [];

    const batchMessages = await getMessagesSliceAsc(
      authedSupabase,
      userId,
      conversation.id,
      lastExtracted,
      totalCount - 1
    );

    const userTurns = batchMessages.filter((m) => m.role === 'user');
    if (userTurns.length === 0) {
      await updateConversationMeta(authedSupabase, userId, conversation.id, {
        last_extracted_message_count: totalCount,
      });
      return [];
    }

    const { memories: existingMemories, tableMissing } = await listUserMemories(
      authedSupabase,
      userId,
      { limit: 50 }
    );
    if (tableMissing) return [];

    const existingSummary =
      existingMemories.length > 0
        ? existingMemories.map((m) => `- [${m.memory_type}/${m.category}] ${m.content}`).join('\n')
        : 'None';

    const transcript = batchMessages
      .map((m) => `${m.role === 'assistant' ? 'Kia' : 'User'}: ${m.content}`)
      .join('\n');

    const prompt = `Review this conversation slice and extract ONLY durable, worthwhile long-term memories about the user.
Memory types:
- "profile": durable long-term goals, interests, preferences, ongoing projects, recurring commitments.
- "episodic": important personal events, milestones, decisions, promises, important plans.

Rules:
- NEVER save temporary states like "I am tired today" or transient small talk.
- NEVER invent facts or guesses. Only extract what the user clearly stated.
- If a fact updates or refines an existing memory, output the refined version so it replaces the old one.
- Set confidence between 0.7 and 1.0. Omit uncertain items.

Existing Memories:
${existingSummary}

Conversation Slice:
${transcript}`;

    const res = await generateUnifiedChatCompletion(
      aiSession,
      {
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1,
        responseSchema: MEMORY_EXTRACT_JSON_SCHEMA,
      },
      15000
    );

    await updateConversationMeta(authedSupabase, userId, conversation.id, {
      last_extracted_message_count: totalCount,
    });

    const jsonStr = extractJsonString(res?.content || '');
    if (!jsonStr) return [];
    const parsed = MemoryExtractSchema.safeParse(JSON.parse(jsonStr));
    if (!parsed.success || parsed.data.memories.length === 0) return [];

    const saved = [];
    for (const candidate of parsed.data.memories) {
      if ((candidate.confidence ?? 0.85) < 0.7) continue;

      // Queue as an approval-pending suggestion in kia_memory with source provenance
      const suggested = await saveOrSuggestKiaMemory(authedSupabase, userId, {
        ...candidate,
        status: 'pending',
        source: {
          source_type: 'conversation',
          source_id: conversation.id,
          source_excerpt: candidate.content,
        },
      });

      if (!suggested.tableMissing) {
        if (suggested.memory && !suggested.duplicate) {
          saved.push(suggested.memory);
        }
        continue;
      }

      // Fallback to companion_memories only when life_context_schema.sql has not been applied
      const { memory } = await upsertDurableMemory(
        authedSupabase,
        userId,
        { ...candidate, conversationId: conversation.id },
        existingMemories
      );
      if (memory) {
        saved.push(memory);
        if (!existingMemories.some((e) => e.id === memory.id)) {
          existingMemories.push(memory);
        }
      }
    }

    return saved;
  } catch (err) {
    console.warn('Batched memory extraction skipped:', err?.message || err);
    return [];
  }
}
