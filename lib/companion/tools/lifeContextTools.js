import { z } from 'zod';
import { generateTextEmbedding, toPgVector } from '@/lib/ai/embeddings';
import { saveOrSuggestKiaMemory } from '@/lib/lifeContext/kiaMemoryService';

export const LIFE_CONTEXT_TOOL_DECLARATIONS = [
  {
    name: 'searchLifeContext',
    description:
      'Search the user’s AI-accessible journal entries, life-context personal facts, personal goals, and historical tasks by topic and/or date range.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Topic, person, experience, skill, or keyword to look up.',
        },
        dateFrom: {
          type: 'string',
          description: 'Optional YYYY-MM-DD start date filter.',
        },
        dateTo: {
          type: 'string',
          description: 'Optional YYYY-MM-DD end date filter.',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'suggestMemory',
    description:
      'Propose a meaningful durable memory (preference, personal experience, ambition, milestone, or life fact) for the user to approve in Memories before saving permanently.',
    parameters: {
      type: 'object',
      properties: {
        memory_type: {
          type: 'string',
          enum: ['profile', 'episodic'],
        },
        category: {
          type: 'string',
          enum: [
            'goal',
            'preference',
            'project',
            'personal_event',
            'commitment',
            'recurring_context',
            'fact',
            'ambition',
            'other',
          ],
        },
        content: {
          type: 'string',
          description: 'Clean concise statement worth remembering.',
        },
        importance: {
          type: 'integer',
          description: '1 to 5.',
        },
      },
      required: ['memory_type', 'category', 'content', 'importance'],
    },
  },
];

export const LIFE_CONTEXT_TOOL_NAMES = new Set(['searchLifeContext', 'suggestMemory']);

export async function executeLifeContextTool(
  toolName,
  rawArgs,
  { authedSupabase, userId, conversationId }
) {
  const args = rawArgs && typeof rawArgs === 'object' ? rawArgs : {};

  if (toolName === 'searchLifeContext') {
    const query = String(args.query || '').trim();
    const dateFrom = typeof args.dateFrom === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(args.dateFrom)
      ? args.dateFrom
      : null;
    const dateTo = typeof args.dateTo === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(args.dateTo)
      ? args.dateTo
      : null;

    const vec = query ? await generateTextEmbedding(query) : null;
    const pgVec = toPgVector(vec);

    let jQuery = authedSupabase
      .from('journal_entries')
      .select('id, title, content, entry_date, mood')
      .eq('user_id', userId)
      .eq('ai_accessible', true)
      .order('entry_date', { ascending: false })
      .limit(6);

    if (dateFrom) jQuery = jQuery.gte('entry_date', dateFrom);
    if (dateTo) jQuery = jQuery.lte('entry_date', dateTo);
    if (query) jQuery = jQuery.or(`title.ilike.%${query}%,content.ilike.%${query}%`);

    const [jKw, jRecent, jSem, fKw, fRecent, gKw] = await Promise.allSettled([
      jQuery,
      authedSupabase
        .from('journal_entries')
        .select('id, title, content, entry_date, mood')
        .eq('user_id', userId)
        .eq('ai_accessible', true)
        .order('entry_date', { ascending: false })
        .limit(4),
      pgVec
        ? authedSupabase.rpc('match_journal_entries', {
            query_embedding: pgVec,
            match_count: 4,
            min_similarity: 0.35,
          })
        : Promise.resolve({ data: [] }),
      authedSupabase
        .from('personal_facts')
        .select('id, section, title, content')
        .eq('user_id', userId)
        .eq('ai_accessible', true)
        .or(query ? `title.ilike.%${query}%,content.ilike.%${query}%` : 'id.not.is.null')
        .limit(5),
      authedSupabase
        .from('personal_facts')
        .select('id, section, title, content')
        .eq('user_id', userId)
        .eq('ai_accessible', true)
        .order('importance', { ascending: false })
        .order('updated_at', { ascending: false })
        .limit(5),
      authedSupabase
        .from('personal_goals')
        .select('id, category, title, description, status, target_date')
        .eq('user_id', userId)
        .limit(6),
    ]);

    const journalMap = new Map();
    for (const item of jSem.status === 'fulfilled' ? jSem.value.data || [] : []) {
      journalMap.set(item.id, {
        title: item.title,
        date: item.entry_date,
        mood: item.mood,
        excerpt: String(item.content || '').slice(0, 260),
      });
    }
    for (const item of jKw.status === 'fulfilled' ? jKw.value.data || [] : []) {
      if (!journalMap.has(item.id)) {
        journalMap.set(item.id, {
          title: item.title,
          date: item.entry_date,
          mood: item.mood,
          excerpt: String(item.content || '').slice(0, 260),
        });
      }
    }
    if (journalMap.size === 0 && jRecent.status === 'fulfilled') {
      for (const item of jRecent.value.data || []) {
        journalMap.set(item.id, {
          title: item.title,
          date: item.entry_date,
          mood: item.mood,
          excerpt: String(item.content || '').slice(0, 260),
        });
      }
    }

    const matchedFacts = fKw.status === 'fulfilled' ? fKw.value.data || [] : [];
    const fallbackFacts = fRecent.status === 'fulfilled' ? fRecent.value.data || [] : [];

    return {
      result: {
        journals: Array.from(journalMap.values()).slice(0, 5),
        facts: matchedFacts.length > 0 ? matchedFacts : fallbackFacts,
        goals: gKw.status === 'fulfilled' ? gKw.value.data || [] : [],
      },
    };
  }

  if (toolName === 'suggestMemory') {
    const parsed = z
      .object({
        memory_type: z.enum(['profile', 'episodic']).default('profile'),
        category: z
          .enum([
            'goal',
            'preference',
            'project',
            'personal_event',
            'commitment',
            'recurring_context',
            'fact',
            'ambition',
            'other',
          ])
          .default('other'),
        content: z.string().trim().min(3).max(280),
        importance: z.number().int().min(1).max(5).default(3),
      })
      .safeParse(args);

    if (!parsed.success) {
      return { result: { ok: false, error: 'Invalid suggestion.' } };
    }

    const res = await saveOrSuggestKiaMemory(authedSupabase, userId, {
      ...parsed.data,
      status: 'pending',
      confidence: 0.9,
      source: {
        source_type: 'conversation',
        source_id: conversationId || null,
        source_excerpt: parsed.data.content,
      },
    });

    if (res.tableMissing) {
      return { result: { ok: false, error: 'kia_memory table not created yet.' } };
    }

    return {
      result: {
        ok: true,
        duplicate: res.duplicate,
        status: res.memory?.status || 'pending',
        memory: res.memory,
      },
      memoryEvent: !res.duplicate
        ? { type: 'suggested', memory: res.memory }
        : null,
      action: !res.duplicate
        ? {
            type: 'suggest_memory',
            summary: `Suggested memory for your approval: "${parsed.data.content}"`,
            memoryId: res.memory?.id,
          }
        : null,
    };
  }

  return { result: { ok: false, error: `Unknown life context tool: ${toolName}` } };
}
