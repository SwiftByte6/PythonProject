import { Type } from '@google/genai';
import { z } from 'zod';
import { MEMORY_CATEGORIES, MEMORY_TYPES } from '@/lib/companion/schema';
import {
  forgetMemoryByQuery,
  upsertDurableMemory,
} from '@/lib/companion/memory/memoryExtractionService';
import {
  deleteKiaMemory,
  listKiaMemories,
  saveOrSuggestKiaMemory,
} from '@/lib/lifeContext/kiaMemoryService';

export const MEMORY_TOOL_DECLARATIONS = [
  {
    name: 'saveMemory',
    description:
      'Explicitly save a durable memory when the user asks you to remember something or shares a major goal, preference, project, commitment, or milestone.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        memory_type: {
          type: Type.STRING,
          enum: MEMORY_TYPES,
          description: 'profile for ongoing goals/preferences/projects; episodic for events/decisions/promises.',
        },
        category: {
          type: Type.STRING,
          enum: MEMORY_CATEGORIES,
        },
        content: {
          type: Type.STRING,
          description: 'Concise factual statement to remember, written cleanly in third-person or user-centric phrasing.',
        },
        importance: {
          type: Type.INTEGER,
          description: '1 to 5. Use 5 when the user explicitly says "remember this".',
        },
      },
      required: ['memory_type', 'category', 'content', 'importance'],
    },
  },
  {
    name: 'forgetMemory',
    description:
      'Delete stored memories matching a topic or phrase when the user explicitly asks Kia to forget something.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Topic, keyword, or statement the user wants forgotten.',
        },
      },
      required: ['query'],
    },
  },
];

export const MEMORY_TOOL_NAMES = new Set(['saveMemory', 'forgetMemory']);

export async function executeMemoryTool(
  toolName,
  rawArgs,
  { authedSupabase, userId, conversationId }
) {
  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};

  if (toolName === 'saveMemory') {
    const parsed = z
      .object({
        memory_type: z.enum(MEMORY_TYPES).default('profile'),
        category: z.enum(MEMORY_CATEGORIES).default('other'),
        content: z.string().trim().min(3).max(280),
        importance: z.number().int().min(1).max(5).default(4),
      })
      .safeParse(args);

    if (!parsed.success) {
      return { result: { ok: false, error: 'Invalid memory details.' }, memoryEvent: null };
    }

    const kiaRes = await saveOrSuggestKiaMemory(authedSupabase, userId, {
      ...parsed.data,
      status: 'approved',
      confidence: 1.0,
      source: {
        source_type: 'conversation',
        source_id: conversationId || null,
        source_excerpt: parsed.data.content,
      },
    });

    if (!kiaRes.tableMissing && kiaRes.memory) {
      return {
        result: { ok: true, updated: kiaRes.duplicate, memory: kiaRes.memory },
        memoryEvent: { type: 'saved', memory: kiaRes.memory, updated: kiaRes.duplicate },
        action: {
          type: 'save_memory',
          summary: `Remembered: "${parsed.data.content}"`,
          memoryId: kiaRes.memory.id,
        },
      };
    }

    const res = await upsertDurableMemory(authedSupabase, userId, {
      ...parsed.data,
      confidence: 1.0,
      conversationId,
    });

    if (res.tableMissing) {
      return {
        result: { ok: false, error: 'Memory table is not set up in Supabase yet.' },
        memoryEvent: null,
      };
    }

    return {
      result: { ok: true, updated: res.updated, memory: res.memory },
      memoryEvent: { type: 'saved', memory: res.memory, updated: res.updated },
      action: {
        type: 'save_memory',
        summary: res.updated
          ? `Updated memory: "${parsed.data.content}"`
          : `Remembered: "${parsed.data.content}"`,
        memoryId: res.memory?.id,
      },
    };
  }

  if (toolName === 'forgetMemory') {
    const query = String(args.query || '').trim();
    if (!query) {
      return { result: { ok: false, error: 'Missing topic to forget.' }, memoryEvent: null };
    }

    const res = await forgetMemoryByQuery(authedSupabase, userId, query);
    let kiaDeleted = 0;
    const kiaDeletedContents = [];
    const { memories: kiaList, tableMissing: kiaMissing } = await listKiaMemories(
      authedSupabase,
      userId,
      { search: query, limit: 10 }
    );
    if (!kiaMissing && kiaList.length > 0) {
      for (const km of kiaList.slice(0, 3)) {
        const del = await deleteKiaMemory(authedSupabase, userId, km.id);
        if (del.deleted) {
          kiaDeleted += 1;
          kiaDeletedContents.push(km.content);
        }
      }
    }

    const totalDeleted = res.deletedCount + kiaDeleted;
    const allDeleted = [...res.deletedContents, ...kiaDeletedContents];

    return {
      result: { ok: true, deletedCount: totalDeleted, deletedContents: allDeleted },
      memoryEvent:
        totalDeleted > 0
          ? { type: 'forgotten', deletedCount: totalDeleted, deletedContents: allDeleted }
          : null,
      action:
        totalDeleted > 0
          ? {
              type: 'forget_memory',
              summary: `Forgot ${totalDeleted} memory item(s) about "${query}"`,
            }
          : null,
    };
  }

  return { result: { ok: false, error: `Unknown memory tool: ${toolName}` }, memoryEvent: null };
}
