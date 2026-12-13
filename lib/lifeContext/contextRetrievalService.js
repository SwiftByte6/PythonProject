import { generateTextEmbedding, toPgVector } from '@/lib/ai/embeddings';
import { retrieveRelevantMemories } from '@/lib/companion/memory/memoryRetrievalService';

const MAX_JOURNAL_CHARS = 1400;
const MAX_FACTS_CHARS = 1000;
const MAX_GOALS_CHARS = 900;
const MAX_HISTORICAL_TASKS_CHARS = 700;

/**
 * Lightweight intent & date-window detector so Kia retrieves only the context
 * slices genuinely needed for the user's message.
 */
export function analyzeContextIntent(message, now = new Date()) {
  const text = String(message || '').toLowerCase();

  const needsJournal =
    /\b(journal|diary|entry|entries|remember|experience|felt|feel|happened|yesterday|last month|last week|ago|wrote|write|written|reflection|day went|memory|memories|progress|unmotivated|stressed|sad|happy|context|baare|likha|yaad)\b/i.test(
      text
    );

  const needsFacts =
    /\b(about me|prefer|preference|like|hate|favorite|friend|family|mentor|career|job|study|college|degree|hobby|hobbies|interest|decision|background|who am i|remember|life context|context|bio|profile|written|wrote|know about me|baare|pata|likha)\b/i.test(
      text
    );

  const needsGoals =
    /\b(goal|goals|ambition|ambitions|dream|future|plan|plans|progress|skill|learn|project|visit|milestone|focus|achieve|stuck|unmotivated|what should i|life context|context|written|wrote)\b/i.test(
      text
    );

  const needsHistoricalTasks =
    /\b(last month|last week|yesterday|previously|used to|was i working|completed|finished|did i do|history|past)\b/i.test(
      text
    );

  // Casual short greetings without personal queries still keep minimal baseline facts/goals
  const isPureGreeting =
    text.trim().length <= 28 &&
    /^(hi|hey|hello|yo|hiya|namaste|good morning|good night|kya haal|kaise ho)[!?. ]*$/i.test(
      text.trim()
    );

  let dateFrom = null;
  let dateTo = null;

  if (/\blast month\b/i.test(text)) {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0);
    dateFrom = start.toISOString().slice(0, 10);
    dateTo = end.toISOString().slice(0, 10);
  } else if (/\bthis month\b/i.test(text)) {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    dateFrom = start.toISOString().slice(0, 10);
    dateTo = now.toISOString().slice(0, 10);
  } else if (/\blast week\b/i.test(text)) {
    const start = new Date(now.getTime() - 14 * 86400000);
    const end = new Date(now.getTime() - 6 * 86400000);
    dateFrom = start.toISOString().slice(0, 10);
    dateTo = end.toISOString().slice(0, 10);
  } else if (/\byesterday\b/i.test(text)) {
    const y = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);
    dateFrom = y;
    dateTo = y;
  }

  return {
    isPureGreeting,
    needsJournal: !isPureGreeting && (needsJournal || needsGoals || Boolean(dateFrom)),
    needsFacts: !isPureGreeting && (needsFacts || needsGoals || needsJournal),
    needsGoals: !isPureGreeting && (needsGoals || needsHistoricalTasks),
    needsHistoricalTasks,
    dateFrom,
    dateTo,
  };
}

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
}

function scoreKeywordMatch(tokens, text) {
  if (!tokens.length || !text) return 0;
  const lower = String(text).toLowerCase();
  let hits = 0;
  for (const tok of tokens) {
    if (lower.includes(tok)) hits += 1;
  }
  return hits;
}

function fitWithinCharBudget(items, formatter, maxChars) {
  const out = [];
  let used = 0;
  for (const item of items) {
    const line = formatter(item);
    if (used + line.length + 1 > maxChars) break;
    out.push({ item, line });
    used += line.length + 1;
  }
  return out;
}

/**
 * Multi-source context retrieval pipeline:
 * 1. Intent & date-range classification
 * 2. Parallel retrieval across pgvector semantic RPCs + metadata/keyword filters
 * 3. Ranking, deduplication, and strict budget compaction for Grok
 */
export async function retrieveCompactLifeContext({
  authedSupabase,
  userId,
  userMessage,
  conversationSummary = '',
}) {
  const now = new Date();
  const intent = analyzeContextIntent(userMessage, now);
  const tokens = tokenize(`${userMessage} ${conversationSummary}`).slice(0, 12);

  // Only pay the embedding call when semantic retrieval will actually use it
  const shouldEmbed =
    !intent.isPureGreeting && (intent.needsJournal || intent.needsFacts || intent.needsGoals);
  const queryVec = shouldEmbed ? await generateTextEmbedding(userMessage) : null;
  const pgVec = toPgVector(queryVec);

  const tasks = {
    legacyMem: retrieveRelevantMemories(authedSupabase, userId, {
      queryText: userMessage,
      conversationSummary,
    }),
    kiaMem: authedSupabase
      .from('kia_memory')
      .select('id, memory_type, category, content, importance, confidence, updated_at')
      .eq('user_id', userId)
      .eq('status', 'approved')
      .order('importance', { ascending: false })
      .order('updated_at', { ascending: false })
      .limit(30),
    kiaMemSem: pgVec
      ? authedSupabase.rpc('match_kia_memory', {
          query_embedding: pgVec,
          match_count: 6,
          min_similarity: 0.35,
        })
      : Promise.resolve({ data: [] }),
  };

  if (intent.needsJournal) {
    let jQuery = authedSupabase
      .from('journal_entries')
      .select('id, title, content, entry_date, entry_type, mood')
      .eq('user_id', userId)
      .eq('ai_accessible', true)
      .order('entry_date', { ascending: false })
      .limit(intent.dateFrom ? 12 : 20);

    if (intent.dateFrom) jQuery = jQuery.gte('entry_date', intent.dateFrom);
    if (intent.dateTo) jQuery = jQuery.lte('entry_date', intent.dateTo);

    tasks.journalRecent = jQuery;
    tasks.journalSem = pgVec
      ? authedSupabase.rpc('match_journal_entries', {
          query_embedding: pgVec,
          match_count: 5,
          min_similarity: 0.35,
        })
      : Promise.resolve({ data: [] });
  }

  if (intent.needsFacts) {
    tasks.factsAll = authedSupabase
      .from('personal_facts')
      .select('id, section, title, content, importance')
      .eq('user_id', userId)
      .eq('ai_accessible', true)
      .order('importance', { ascending: false })
      .limit(35);

    tasks.factsSem = pgVec
      ? authedSupabase.rpc('match_personal_facts', {
          query_embedding: pgVec,
          match_count: 6,
          min_similarity: 0.35,
        })
      : Promise.resolve({ data: [] });
  }

  if (intent.needsGoals) {
    tasks.personalGoals = authedSupabase
      .from('personal_goals')
      .select('id, category, title, description, target_date, status')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(20);

    tasks.personalGoalsSem = pgVec
      ? authedSupabase.rpc('match_personal_goals', {
          query_embedding: pgVec,
          match_count: 5,
          min_similarity: 0.35,
        })
      : Promise.resolve({ data: [] });
  }

  if (intent.needsHistoricalTasks) {
    const startIso = intent.dateFrom
      ? `${intent.dateFrom}T00:00:00Z`
      : new Date(now.getTime() - 35 * 86400000).toISOString();
    const endIso = intent.dateTo ? `${intent.dateTo}T23:59:59Z` : now.toISOString();

    tasks.historicalTodos = authedSupabase
      .from('todos')
      .select('id, title, priority, completed, completed_at, created_at, updated_at')
      .eq('user_id', userId)
      .gte('updated_at', startIso)
      .lte('updated_at', endIso)
      .order('updated_at', { ascending: false })
      .limit(18);
  }

  const keys = Object.keys(tasks);
  const settled = await Promise.allSettled(keys.map((k) => tasks[k]));
  const res = {};
  keys.forEach((k, idx) => {
    res[k] = settled[idx].status === 'fulfilled' ? settled[idx].value : { data: [] };
  });

  // 1. Merge approved memories from kia_memory (semantic + keyword) & legacy companion_memories
  const legacyMem = res.legacyMem || {
    profileMemories: [],
    episodicMemories: [],
    tableMissing: false,
  };

  const kiaRows = new Map();
  for (const m of res.kiaMemSem?.data || []) {
    kiaRows.set(m.id, { ...m, score: (m.similarity || 0.5) * 4 + (m.importance || 3) });
  }
  for (const m of res.kiaMem?.data || []) {
    const kw = scoreKeywordMatch(tokens, m.content);
    const existing = kiaRows.get(m.id);
    const baseScore = kw * 2 + (m.importance || 3) * 1.2;
    if (existing) {
      existing.score += kw * 2;
    } else if (kw > 0 || (m.importance || 3) >= 3 || !intent.isPureGreeting) {
      kiaRows.set(m.id, { ...m, score: baseScore });
    }
  }

  const rankedKiaMemories = Array.from(kiaRows.values()).sort((a, b) => b.score - a.score);
  const approvedProfile = [
    ...rankedKiaMemories
      .filter((m) => m.memory_type !== 'episodic')
      .slice(0, intent.isPureGreeting ? 4 : 7),
    ...legacyMem.profileMemories,
  ].slice(0, 8);
  const approvedEpisodic = [
    ...rankedKiaMemories.filter((m) => m.memory_type === 'episodic').slice(0, 4),
    ...legacyMem.episodicMemories,
  ].slice(0, 5);

  // 2. Rank AI-accessible Journal entries (date match + semantic + keyword)
  const journalMap = new Map();
  for (const j of res.journalSem?.data || []) {
    journalMap.set(j.id, { ...j, score: (j.similarity || 0.5) * 5 });
  }
  for (const j of res.journalRecent?.data || []) {
    const kw = scoreKeywordMatch(tokens, `${j.title} ${j.content} ${j.mood || ''}`);
    const dateBoost = intent.dateFrom ? 3 : 0.5;
    const prev = journalMap.get(j.id);
    if (prev) {
      prev.score += kw * 2 + dateBoost;
    } else if (kw > 0 || intent.dateFrom || journalMap.size < 3) {
      journalMap.set(j.id, { ...j, score: kw * 2 + dateBoost });
    }
  }
  const rankedJournals = Array.from(journalMap.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const journalContextLines = fitWithinCharBudget(
    rankedJournals,
    (j) =>
      `- [${j.entry_date}${j.mood ? ` | mood:${j.mood}` : ''}] "${j.title}": ${String(
        j.content || ''
      )
        .replace(/\s+/g, ' ')
        .slice(0, 260)}`,
    MAX_JOURNAL_CHARS
  ).map((x) => x.line);

  // 3. Rank AI-accessible Personal Facts
  const factMap = new Map();
  for (const f of res.factsSem?.data || []) {
    factMap.set(f.id, { ...f, score: (f.similarity || 0.5) * 4 + (f.importance || 3) });
  }
  for (const f of res.factsAll?.data || []) {
    const kw = scoreKeywordMatch(tokens, `${f.section} ${f.title} ${f.content}`);
    const prev = factMap.get(f.id);
    if (prev) {
      prev.score += kw * 2;
    } else if (kw > 0 || (f.importance || 3) >= 4 || factMap.size < 5) {
      factMap.set(f.id, { ...f, score: kw * 2 + (f.importance || 3) });
    }
  }
  const memoryTextSet = [...approvedProfile, ...approvedEpisodic]
    .map((m) => String(m.content || '').toLowerCase());

  const rankedFacts = Array.from(factMap.values())
    .filter((f) => {
      const titleLower = String(f.title || '').toLowerCase();
      const contentLower = String(f.content || '').toLowerCase().slice(0, 80);
      return !memoryTextSet.some(
        (mem) => (titleLower && mem.includes(titleLower)) && (contentLower && mem.includes(contentLower.slice(0, 32)))
      );
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  const factContextLines = fitWithinCharBudget(
    rankedFacts,
    (f) => `- [${f.section}] ${f.title}: ${String(f.content || '').replace(/\s+/g, ' ').slice(0, 160)}`,
    MAX_FACTS_CHARS
  ).map((x) => x.line);

  // 4. Rank Personal Goals
  const goalMap = new Map();
  for (const g of res.personalGoalsSem?.data || []) {
    goalMap.set(g.id, { ...g, score: (g.similarity || 0.5) * 4 });
  }
  for (const g of res.personalGoals?.data || []) {
    const kw = scoreKeywordMatch(tokens, `${g.category} ${g.title} ${g.description}`);
    const activeBoost = g.status === 'active' || g.status === 'in_progress' ? 1.5 : 0.6;
    const prev = goalMap.get(g.id);
    if (prev) {
      prev.score += kw * 2 + activeBoost;
    } else {
      goalMap.set(g.id, { ...g, score: kw * 2 + activeBoost });
    }
  }
  const rankedPersonalGoals = Array.from(goalMap.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  const personalGoalLines = fitWithinCharBudget(
    rankedPersonalGoals,
    (g) =>
      `- [${g.category} | ${g.status}${g.target_date ? ` | target:${g.target_date}` : ''}] "${g.title}"${
        g.description ? `: ${String(g.description).replace(/\s+/g, ' ').slice(0, 120)}` : ''
      }`,
    MAX_GOALS_CHARS
  ).map((x) => x.line);

  // 5. Historical tasks slice
  const historicalTaskLines = fitWithinCharBudget(
    res.historicalTodos?.data || [],
    (t) =>
      `- [${t.completed ? 'DONE' : 'OPEN'} | ${t.priority}] "${t.title}" (${String(
        t.completed_at || t.updated_at || t.created_at || ''
      ).slice(0, 10)})`,
    MAX_HISTORICAL_TASKS_CHARS
  ).map((x) => x.line);

  return {
    intent,
    profileMemories: approvedProfile,
    episodicMemories: approvedEpisodic,
    journalContextLines,
    factContextLines,
    personalGoalLines,
    historicalTaskLines,
    legacyTableMissing: legacyMem.tableMissing,
  };
}
