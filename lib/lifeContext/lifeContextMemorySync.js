import { z } from 'zod';
import { createAiSession, generateUnifiedChatCompletion } from '@/lib/ai/client';
import { extractJsonString } from '@/lib/companion/schema';
import {
  removeKiaMemoriesBySource,
  saveOrSuggestKiaMemory,
} from '@/lib/lifeContext/kiaMemoryService';
import { listPersonalFacts, updatePersonalFact } from '@/lib/lifeContext/personalFactsService';

const SECTION_MEMORY_DEFAULTS = {
  about_me: { memory_type: 'profile', category: 'fact' },
  education_career: { memory_type: 'profile', category: 'fact' },
  interests: { memory_type: 'profile', category: 'preference' },
  preferences: { memory_type: 'profile', category: 'preference' },
  ambitions: { memory_type: 'profile', category: 'ambition' },
  important_people: { memory_type: 'profile', category: 'fact' },
  experiences: { memory_type: 'episodic', category: 'personal_event' },
  important_decisions: { memory_type: 'episodic', category: 'commitment' },
};

const DISTILL_CATEGORIES = [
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

function createDistillSchema(defaults) {
  return z.object({
    formattedTitle: z.string().trim().min(1).max(140).optional(),
    formattedContent: z.string().trim().min(1).max(3000),
    memories: z
      .array(
        z.object({
          memory_type: z.enum(['profile', 'episodic']).catch(defaults.memory_type),
          category: z.enum(DISTILL_CATEGORIES).catch(defaults.category),
          content: z.string().trim().min(4).max(240),
          importance: z.coerce.number().int().min(1).max(5).catch(4),
        })
      )
      .min(1)
      .max(4),
  });
}

const LIFE_CONTEXT_DISTILL_JSON_SCHEMA = {
  type: 'object',
  properties: {
    formattedTitle: { type: 'string' },
    formattedContent: { type: 'string' },
    memories: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          memory_type: { type: 'string', enum: ['profile', 'episodic'] },
          category: { type: 'string', enum: DISTILL_CATEGORIES },
          content: { type: 'string' },
          importance: { type: 'integer' },
        },
        required: ['memory_type', 'category', 'content', 'importance'],
        additionalProperties: false,
      },
    },
  },
  required: ['formattedTitle', 'formattedContent', 'memories'],
  additionalProperties: false,
};

function buildDeterministicFallback(fact) {
  const cleanTitle = String(fact.title || '').replace(/\s+/g, ' ').trim().slice(0, 140);
  const lines = String(fact.content || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const formattedContent =
    lines.length > 1
      ? lines.map((l) => (l.startsWith('- ') || l.startsWith('• ') ? l : `- ${l}`)).join('\n')
      : String(fact.content || '').replace(/\s+/g, ' ').trim();

  const defaults = SECTION_MEMORY_DEFAULTS[fact.section] || {
    memory_type: 'profile',
    category: 'fact',
  };
  const compactLine = `${cleanTitle}: ${formattedContent.replace(/\s+/g, ' ')}`.slice(0, 240);

  return {
    formattedTitle: cleanTitle,
    formattedContent,
    memories: [
      {
        memory_type: defaults.memory_type,
        category: defaults.category,
        content: compactLine,
        importance: Math.max(1, Math.min(5, Number(fact.importance) || 3)),
      },
    ],
  };
}

async function distillFactWithAi(fact) {
  const aiSession = createAiSession({ mode: 'auto' });
  const isLocalOnly =
    !aiSession.groqConfigured && !aiSession.geminiConfigured;

  const defaults = SECTION_MEMORY_DEFAULTS[fact.section] || {
    memory_type: 'profile',
    category: 'fact',
  };

  const prompt = `You are Kia's memory optimizer. Cleanly format the user's Life Context entry AND distill it into 1-4 atomic, fast-to-recall memories for Kia's brain.

Rules:
- Preserve ALL real facts, names, dates, preferences, and details. NEVER invent anything.
- "formattedTitle": concise clean title (max 8 words).
- "formattedContent": cleanly formatted readable summary or bullet points ("- ..."), keeping all key details without fluff.
- "memories": 1 to 4 concise, self-contained third-person/user-centric statements (each <= 220 chars, e.g. "User is studying..." or "User prefers...").
  * memory_type MUST be ONLY "profile" or "episodic" (default "${defaults.memory_type}").
  * category MUST be ONLY one of: ${DISTILL_CATEGORIES.join(', ')} (default "${defaults.category}").

Section: ${fact.section}
Importance: ${fact.importance || 3}/5
Raw Title: ${fact.title}
Raw Content:
${fact.content}

Output ONLY valid JSON matching { "formattedTitle", "formattedContent", "memories": [{ "memory_type", "category", "content", "importance" }] }.`;

  try {
    const res = await generateUnifiedChatCompletion(
      aiSession,
      {
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        maxTokens: isLocalOnly ? 280 : 500,
        responseSchema: LIFE_CONTEXT_DISTILL_JSON_SCHEMA,
      },
      isLocalOnly ? 60000 : 12000
    );

    const jsonStr = extractJsonString(res?.content || '');
    if (!jsonStr) return { distilled: buildDeterministicFallback(fact), usedAi: false };

    const parsed = createDistillSchema(defaults).safeParse(JSON.parse(jsonStr));
    if (!parsed.success) {
      return { distilled: buildDeterministicFallback(fact), usedAi: false };
    }

    return {
      distilled: parsed.data,
      usedAi: true,
      provider: aiSession.activeProvider,
    };
  } catch (err) {
    console.warn('Life context AI distillation fallback:', err?.message || err);
    return { distilled: buildDeterministicFallback(fact), usedAi: false };
  }
}

export async function processLifeContextFactWithKia(
  authedSupabase,
  userId,
  fact,
  { replaceExisting = true, autoFormat = true } = {}
) {
  if (!fact?.id) {
    return { fact, memories: [], usedAi: false };
  }

  if (replaceExisting) {
    await removeKiaMemoriesBySource(authedSupabase, userId, 'personal_fact', fact.id);
  }

  if (fact.ai_accessible === false) {
    return { fact, memories: [], usedAi: false };
  }

  const { distilled, usedAi, provider } = await distillFactWithAi(fact);
  let updatedFact = fact;

  if (
    autoFormat &&
    distilled.formattedContent &&
    (distilled.formattedContent !== fact.content ||
      (distilled.formattedTitle && distilled.formattedTitle !== fact.title))
  ) {
    try {
      const { fact: savedFact } = await updatePersonalFact(authedSupabase, userId, fact.id, {
        title: distilled.formattedTitle || fact.title,
        content: distilled.formattedContent,
      });
      if (savedFact) updatedFact = savedFact;
    } catch (err) {
      console.warn('Could not update formatted personal fact:', err?.message || err);
    }
  }

  const savedMemories = [];
  for (const item of distilled.memories) {
    const res = await saveOrSuggestKiaMemory(authedSupabase, userId, {
      memory_type: item.memory_type,
      category: item.category,
      content: item.content,
      status: 'approved',
      importance: Math.max(
        1,
        Math.min(5, Math.max(Number(fact.importance) || 3, Number(item.importance) || 3))
      ),
      confidence: usedAi ? 0.95 : 0.85,
      source: {
        source_type: 'personal_fact',
        source_id: fact.id,
        source_excerpt: `${updatedFact.title}: ${updatedFact.content}`.slice(0, 220),
      },
    });
    if (res.memory) savedMemories.push(res.memory);
  }

  return {
    fact: updatedFact,
    memories: savedMemories,
    usedAi,
    provider: provider || null,
  };
}

export async function syncAllLifeContextToKiaMemory(
  authedSupabase,
  userId,
  { autoFormat = true, force = false } = {}
) {
  const { facts, tableMissing } = await listPersonalFacts(authedSupabase, userId, { aiOnly: true });
  if (tableMissing) {
    return { processedCount: 0, memoryCount: 0, facts: [], tableMissing: true };
  }

  let syncedFactIds = new Set();
  if (!force) {
    try {
      const { data: existingLinks } = await authedSupabase
        .from('kia_memory_sources')
        .select('source_id')
        .eq('user_id', userId)
        .eq('source_type', 'personal_fact');
      syncedFactIds = new Set((existingLinks || []).map((l) => l.source_id).filter(Boolean));
    } catch {
      // Ignore source check errors
    }
  }

  const pendingFacts = force ? facts : facts.filter((f) => !syncedFactIds.has(f.id));
  const results = [];
  let memoryCount = 0;

  // Process sequentially so we don't burst Groq's 8k TPM rate limit
  for (const fact of pendingFacts) {
    const out = await processLifeContextFactWithKia(authedSupabase, userId, fact, {
      replaceExisting: true,
      autoFormat,
    });
    results.push(out.fact);
    memoryCount += out.memories.length;
  }

  return {
    processedCount: results.length,
    memoryCount,
    facts: results,
    tableMissing: false,
  };
}
