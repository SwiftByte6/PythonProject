import { generateTextEmbedding, toPgVector } from '@/lib/gemini/embeddings';
import { isMissingRelationError } from '@/lib/companion/supabaseErrors';

export const LIFE_CONTEXT_SECTIONS = [
  { id: 'about_me', label: 'About Me', hint: 'Who you are, background, personality, core values' },
  { id: 'education_career', label: 'Education & Career', hint: 'Degree, job, skills, roles, learning focus' },
  { id: 'interests', label: 'Interests', hint: 'Hobbies, topics, creative obsessions' },
  { id: 'preferences', label: 'Personal Preferences', hint: 'How you like to work, communicate, study' },
  { id: 'ambitions', label: 'Long-term Ambitions', hint: 'Where you want to be in 1–5+ years' },
  { id: 'important_people', label: 'Important People', hint: 'Family, close friends, mentors, collaborators' },
  { id: 'experiences', label: 'Experiences', hint: 'Defining moments, trips, challenges overcome' },
  { id: 'important_decisions', label: 'Important Decisions', hint: 'Key life choices and principles behind them' },
];

export const PERSONAL_FACT_SECTION_IDS = LIFE_CONTEXT_SECTIONS.map((s) => s.id);

const FACT_SELECT = 'id, section, title, content, importance, ai_accessible, created_at, updated_at';

export async function listPersonalFacts(authedSupabase, userId, { section = '', aiOnly = false } = {}) {
  let query = authedSupabase
    .from('personal_facts')
    .select(FACT_SELECT)
    .eq('user_id', userId)
    .order('importance', { ascending: false })
    .order('updated_at', { ascending: false })
    .limit(120);

  if (section) query = query.eq('section', section);
  if (aiOnly) query = query.eq('ai_accessible', true);

  const { data, error } = await query;
  if (error) {
    if (isMissingRelationError(error)) return { facts: [], tableMissing: true };
    throw error;
  }

  return { facts: data || [], tableMissing: false };
}

export async function createPersonalFact(authedSupabase, userId, input) {
  const vec = await generateTextEmbedding(`${input.section}: ${input.title}\n${input.content}`);

  const { data, error } = await authedSupabase
    .from('personal_facts')
    .insert({
      user_id: userId,
      section: input.section,
      title: input.title,
      content: input.content,
      importance: input.importance ?? 3,
      ai_accessible: input.ai_accessible !== false,
      ...(vec ? { embedding: toPgVector(vec) } : {}),
    })
    .select(FACT_SELECT)
    .single();

  if (error) {
    if (isMissingRelationError(error)) return { fact: null, tableMissing: true };
    throw error;
  }

  return { fact: data, tableMissing: false };
}

export async function updatePersonalFact(authedSupabase, userId, factId, patch) {
  const { data: existing, error: fetchErr } = await authedSupabase
    .from('personal_facts')
    .select(FACT_SELECT)
    .eq('id', factId)
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr) {
    if (isMissingRelationError(fetchErr)) return { fact: null, tableMissing: true };
    throw fetchErr;
  }
  if (!existing) return { fact: null, tableMissing: false };

  const next = {
    section: patch.section !== undefined ? patch.section : existing.section,
    title: patch.title !== undefined ? patch.title : existing.title,
    content: patch.content !== undefined ? patch.content : existing.content,
    importance: patch.importance !== undefined ? patch.importance : existing.importance,
    ai_accessible:
      patch.ai_accessible !== undefined ? patch.ai_accessible : existing.ai_accessible,
  };

  let embeddingPatch = {};
  if (patch.section !== undefined || patch.title !== undefined || patch.content !== undefined) {
    const vec = await generateTextEmbedding(`${next.section}: ${next.title}\n${next.content}`);
    if (vec) embeddingPatch = { embedding: toPgVector(vec) };
  }

  const { data, error } = await authedSupabase
    .from('personal_facts')
    .update({ ...next, ...embeddingPatch })
    .eq('id', factId)
    .eq('user_id', userId)
    .select(FACT_SELECT)
    .single();

  if (error) throw error;
  return { fact: data, tableMissing: false };
}

export async function deletePersonalFact(authedSupabase, userId, factId) {
  const { data, error } = await authedSupabase
    .from('personal_facts')
    .delete()
    .eq('id', factId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) {
    if (isMissingRelationError(error)) return { deleted: false, tableMissing: true };
    throw error;
  }
  return { deleted: Boolean(data), tableMissing: false };
}
