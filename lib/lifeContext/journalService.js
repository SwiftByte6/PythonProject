import { generateTextEmbedding, toPgVector } from '@/lib/gemini/embeddings';
import { isMissingRelationError } from '@/lib/companion/supabaseErrors';

const JOURNAL_SELECT =
  'id, title, content, entry_date, entry_type, reflection_data, mood, attachments, ai_accessible, created_at, updated_at';

export const JOURNAL_MOODS = [
  'happy',
  'grateful',
  'calm',
  'motivated',
  'reflective',
  'tired',
  'stressed',
  'anxious',
  'sad',
  'excited',
];

function buildJournalEmbeddingText({ title, content, mood, reflection_data, tags = [] }) {
  const reflectionParts = reflection_data && typeof reflection_data === 'object'
    ? Object.entries(reflection_data)
        .filter(([, v]) => typeof v === 'string' && v.trim())
        .map(([k, v]) => `${k}: ${v}`)
    : [];

  return [
    title || '',
    mood ? `Mood: ${mood}` : '',
    tags.length > 0 ? `Tags: ${tags.join(', ')}` : '',
    content || '',
    ...reflectionParts,
  ]
    .filter(Boolean)
    .join('\n');
}

async function attachTagsAndUrls(authedSupabase, entries) {
  if (!entries || entries.length === 0) return [];
  const entryIds = entries.map((e) => e.id);

  // Fetch tag relations cleanly
  let tagsByEntry = new Map();
  try {
    const { data: links } = await authedSupabase
      .from('journal_entry_tags')
      .select('entry_id, journal_tags(id, name)')
      .in('entry_id', entryIds);

    for (const link of links || []) {
      const tagName = link.journal_tags?.name;
      if (!tagName) continue;
      const list = tagsByEntry.get(link.entry_id) || [];
      list.push(tagName);
      tagsByEntry.set(link.entry_id, list);
    }
  } catch {
    // Ignore tag lookup issues if table missing
  }

  // Generate short-lived signed URLs for private storage attachments
  const allPaths = [];
  for (const e of entries) {
    const list = Array.isArray(e.attachments) ? e.attachments : [];
    for (const att of list) {
      if (att?.path) allPaths.push(att.path);
    }
  }

  const signedMap = new Map();
  if (allPaths.length > 0) {
    try {
      const { data: signedList } = await authedSupabase.storage
        .from('journal-attachments')
        .createSignedUrls(allPaths, 3600);
      for (const item of signedList || []) {
        if (item?.path && item?.signedUrl) {
          signedMap.set(item.path, item.signedUrl);
        }
      }
    } catch {
      // Ignore storage URL errors
    }
  }

  return entries.map((e) => ({
    ...e,
    tags: tagsByEntry.get(e.id) || [],
    attachments: (Array.isArray(e.attachments) ? e.attachments : []).map((att) => ({
      ...att,
      url: att?.path ? signedMap.get(att.path) || att.url || null : att?.url || null,
    })),
  }));
}

async function syncEntryTags(authedSupabase, userId, entryId, rawTags = []) {
  const cleanTags = Array.from(
    new Set(
      (Array.isArray(rawTags) ? rawTags : [])
        .map((t) => String(t || '').trim().toLowerCase().replace(/^#+/, '').slice(0, 40))
        .filter(Boolean)
    )
  ).slice(0, 12);

  await authedSupabase
    .from('journal_entry_tags')
    .delete()
    .eq('entry_id', entryId)
    .eq('user_id', userId);

  if (cleanTags.length === 0) return [];

  for (const name of cleanTags) {
    await authedSupabase
      .from('journal_tags')
      .upsert({ user_id: userId, name }, { onConflict: 'user_id,name' });
  }

  const { data: tagRows } = await authedSupabase
    .from('journal_tags')
    .select('id, name')
    .eq('user_id', userId)
    .in('name', cleanTags);

  if (tagRows && tagRows.length > 0) {
    const linkRows = tagRows.map((t) => ({
      entry_id: entryId,
      tag_id: t.id,
      user_id: userId,
    }));
    await authedSupabase.from('journal_entry_tags').insert(linkRows);
  }

  return cleanTags;
}

export async function listJournalEntries(
  authedSupabase,
  userId,
  { search = '', tag = '', mood = '', aiOnly = false, dateFrom = '', dateTo = '', limit = 50 } = {}
) {
  let query = authedSupabase
    .from('journal_entries')
    .select(JOURNAL_SELECT)
    .eq('user_id', userId)
    .order('entry_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (mood) query = query.eq('mood', mood);
  if (aiOnly) query = query.eq('ai_accessible', true);
  if (dateFrom) query = query.gte('entry_date', dateFrom);
  if (dateTo) query = query.lte('entry_date', dateTo);
  if (search && search.trim()) {
    const q = search.trim();
    query = query.or(`title.ilike.%${q}%,content.ilike.%${q}%`);
  }

  const { data, error } = await query;
  if (error) {
    if (isMissingRelationError(error)) {
      return { entries: [], tags: [], tableMissing: true };
    }
    throw error;
  }

  let hydrated = await attachTagsAndUrls(authedSupabase, data || []);
  if (tag && tag.trim()) {
    const tNeedle = tag.trim().toLowerCase();
    hydrated = hydrated.filter((e) => e.tags.includes(tNeedle));
  }

  let allTags = [];
  try {
    const { data: tagRows } = await authedSupabase
      .from('journal_tags')
      .select('id, name')
      .eq('user_id', userId)
      .order('name', { ascending: true });
    allTags = tagRows || [];
  } catch {
    allTags = [];
  }

  return { entries: hydrated, tags: allTags, tableMissing: false };
}

export async function createJournalEntry(authedSupabase, userId, input) {
  const embeddingVec = await generateTextEmbedding(
    buildJournalEmbeddingText({
      title: input.title,
      content: input.content,
      mood: input.mood,
      reflection_data: input.reflection_data,
      tags: input.tags,
    })
  );

  const payload = {
    user_id: userId,
    title: input.title,
    content: input.content || '',
    entry_date: input.entry_date || new Date().toISOString().slice(0, 10),
    entry_type: input.entry_type || 'freewrite',
    reflection_data: input.reflection_data || {},
    mood: input.mood || null,
    attachments: Array.isArray(input.attachments) ? input.attachments : [],
    ai_accessible: input.ai_accessible !== false,
    ...(embeddingVec ? { embedding: toPgVector(embeddingVec) } : {}),
  };

  const { data, error } = await authedSupabase
    .from('journal_entries')
    .insert(payload)
    .select(JOURNAL_SELECT)
    .single();

  if (error) {
    if (isMissingRelationError(error)) return { entry: null, tableMissing: true };
    throw error;
  }

  const savedTags = await syncEntryTags(authedSupabase, userId, data.id, input.tags || []);
  const [hydrated] = await attachTagsAndUrls(authedSupabase, [data]);
  return { entry: { ...hydrated, tags: savedTags }, tableMissing: false };
}

export async function updateJournalEntry(authedSupabase, userId, entryId, patch) {
  const { data: existing, error: fetchErr } = await authedSupabase
    .from('journal_entries')
    .select(JOURNAL_SELECT)
    .eq('id', entryId)
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr) {
    if (isMissingRelationError(fetchErr)) return { entry: null, tableMissing: true };
    throw fetchErr;
  }
  if (!existing) return { entry: null, tableMissing: false };

  const nextState = {
    title: patch.title !== undefined ? patch.title : existing.title,
    content: patch.content !== undefined ? patch.content : existing.content,
    entry_date: patch.entry_date !== undefined ? patch.entry_date : existing.entry_date,
    entry_type: patch.entry_type !== undefined ? patch.entry_type : existing.entry_type,
    reflection_data:
      patch.reflection_data !== undefined ? patch.reflection_data : existing.reflection_data,
    mood: patch.mood !== undefined ? patch.mood : existing.mood,
    attachments: patch.attachments !== undefined ? patch.attachments : existing.attachments,
    ai_accessible:
      patch.ai_accessible !== undefined ? patch.ai_accessible : existing.ai_accessible,
  };

  const contentChanged =
    patch.title !== undefined ||
    patch.content !== undefined ||
    patch.mood !== undefined ||
    patch.reflection_data !== undefined ||
    patch.tags !== undefined;

  let embeddingPatch = {};
  if (contentChanged) {
    const vec = await generateTextEmbedding(
      buildJournalEmbeddingText({
        ...nextState,
        tags: Array.isArray(patch.tags) ? patch.tags : [],
      })
    );
    if (vec) embeddingPatch = { embedding: toPgVector(vec) };
  }

  const { data, error } = await authedSupabase
    .from('journal_entries')
    .update({ ...nextState, ...embeddingPatch })
    .eq('id', entryId)
    .eq('user_id', userId)
    .select(JOURNAL_SELECT)
    .single();

  if (error) throw error;

  if (Array.isArray(patch.tags)) {
    await syncEntryTags(authedSupabase, userId, entryId, patch.tags);
  }

  const [hydrated] = await attachTagsAndUrls(authedSupabase, [data]);
  return { entry: hydrated, tableMissing: false };
}

export async function deleteJournalEntry(authedSupabase, userId, entryId) {
  const { data, error } = await authedSupabase
    .from('journal_entries')
    .delete()
    .eq('id', entryId)
    .eq('user_id', userId)
    .select('id, attachments')
    .maybeSingle();

  if (error) {
    if (isMissingRelationError(error)) return { deleted: false, tableMissing: true };
    throw error;
  }

  if (data && Array.isArray(data.attachments) && data.attachments.length > 0) {
    const paths = data.attachments.map((a) => a?.path).filter(Boolean);
    if (paths.length > 0) {
      await authedSupabase.storage.from('journal-attachments').remove(paths).catch(() => {});
    }
  }

  return { deleted: Boolean(data), tableMissing: false };
}
