import { isMissingColumnError, isMissingRelationError } from '@/lib/companion/supabaseErrors';

const MEM_SELECT_FULL =
  'id, memory_type, category, content, importance, confidence, source_conversation_id, created_at, updated_at, last_accessed_at';
const MEM_SELECT_BASIC =
  'id, category, content, importance, source_conversation_id, created_at, updated_at';

const MAX_MEMORY_CONTEXT_CHARS = 1400;

function normalizeMemory(row) {
  const category = row.category || 'other';
  const inferredType =
    row.memory_type ||
    (['personal_event', 'commitment', 'plan'].includes(category) ? 'episodic' : 'profile');

  return {
    id: row.id,
    memory_type: inferredType,
    category,
    content: row.content,
    importance: Number(row.importance) || 3,
    confidence: typeof row.confidence === 'number' ? row.confidence : 0.85,
    source_conversation_id: row.source_conversation_id || null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    last_accessed_at: row.last_accessed_at || row.updated_at || row.created_at,
  };
}

export async function listUserMemories(
  authedSupabase,
  userId,
  { search = '', category = '', limit = 60 } = {}
) {
  let query = authedSupabase
    .from('companion_memories')
    .select(MEM_SELECT_FULL)
    .eq('user_id', userId)
    .order('importance', { ascending: false })
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (category) {
    query = query.eq('category', category);
  }
  if (search && search.trim()) {
    query = query.ilike('content', `%${search.trim()}%`);
  }

  let { data, error } = await query;

  if (error && isMissingColumnError(error)) {
    let fallbackQuery = authedSupabase
      .from('companion_memories')
      .select(MEM_SELECT_BASIC)
      .eq('user_id', userId)
      .order('importance', { ascending: false })
      .order('updated_at', { ascending: false })
      .limit(limit);
    if (category) fallbackQuery = fallbackQuery.eq('category', category);
    if (search && search.trim()) {
      fallbackQuery = fallbackQuery.ilike('content', `%${search.trim()}%`);
    }
    ({ data, error } = await fallbackQuery);
  }

  if (error) {
    if (isMissingRelationError(error)) return { memories: [], tableMissing: true };
    throw error;
  }

  return {
    memories: (data || []).map(normalizeMemory),
    tableMissing: false,
  };
}

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
}

/**
 * Retrieves relevant profile + episodic memories within a strict character/token budget,
 * ranking by relevance + importance + confidence + recency.
 */
export async function retrieveRelevantMemories(
  authedSupabase,
  userId,
  { queryText = '', conversationSummary = '', maxProfile = 5, maxEpisodic = 4 } = {}
) {
  const { memories: all, tableMissing } = await listUserMemories(authedSupabase, userId, {
    limit: 50,
  });

  if (tableMissing || all.length === 0) {
    return { profileMemories: [], episodicMemories: [], allSelected: [], tableMissing };
  }

  const queryTokens = new Set([...tokenize(queryText), ...tokenize(conversationSummary)]);

  const scored = all.map((m) => {
    const lower = m.content.toLowerCase();
    let keywordHits = 0;
    queryTokens.forEach((tok) => {
      if (lower.includes(tok)) keywordHits += 1;
    });

    const ageDays = Math.max(
      0,
      (Date.now() - new Date(m.updated_at || m.created_at).getTime()) / 86400000
    );
    const recencyBoost = Math.max(0, 1.5 - ageDays / 30);

    // High-importance (>=4) memories remain eligible even on general conversations;
    // lower-importance memories need keyword relevance to avoid polluting unrelated chats.
    const relevanceScore = keywordHits * 2.5;
    const eligible = keywordHits > 0 || m.importance >= 4 || queryTokens.size === 0;
    const totalScore =
      relevanceScore + m.importance * 1.4 + m.confidence * 1.2 + recencyBoost;

    return { memory: m, eligible, totalScore };
  });

  const ranked = scored
    .filter((item) => item.eligible)
    .sort((a, b) => b.totalScore - a.totalScore)
    .map((item) => item.memory);

  const profileMemories = [];
  const episodicMemories = [];
  let charBudget = MAX_MEMORY_CONTEXT_CHARS;

  for (const m of ranked) {
    const cost = m.content.length + 28;
    if (charBudget - cost < 0) break;

    if (m.memory_type === 'episodic') {
      if (episodicMemories.length < maxEpisodic) {
        episodicMemories.push(m);
        charBudget -= cost;
      }
    } else if (profileMemories.length < maxProfile) {
      profileMemories.push(m);
      charBudget -= cost;
    }
  }

  const allSelected = [...profileMemories, ...episodicMemories];

  // Update last_accessed_at non-blockingly
  if (allSelected.length > 0) {
    authedSupabase
      .from('companion_memories')
      .update({ last_accessed_at: new Date().toISOString() })
      .in(
        'id',
        allSelected.map((m) => m.id)
      )
      .eq('user_id', userId)
      .then(() => {})
      .catch(() => {});
  }

  return { profileMemories, episodicMemories, allSelected, tableMissing: false };
}
