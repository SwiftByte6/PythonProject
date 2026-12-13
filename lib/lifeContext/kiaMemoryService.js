import { generateTextEmbedding, toPgVector } from '@/lib/ai/embeddings';
import { isMissingRelationError } from '@/lib/companion/supabaseErrors';

const KIA_MEM_SELECT =
  'id, memory_type, category, content, status, importance, confidence, approved_at, last_accessed_at, created_at, updated_at';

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

function findDuplicate(list, candidateContent) {
  const lower = String(candidateContent || '').trim().toLowerCase();
  for (const item of list) {
    const ex = String(item.content || '').trim().toLowerCase();
    if (ex === lower || ex.includes(lower) || lower.includes(ex)) return item;
    if (jaccardSimilarity(ex, lower) >= 0.6) return item;
  }
  return null;
}

export async function listKiaMemories(
  authedSupabase,
  userId,
  { status = '', search = '', category = '', limit = 80 } = {}
) {
  let query = authedSupabase
    .from('kia_memory')
    .select(`${KIA_MEM_SELECT}, kia_memory_sources(id, source_type, source_id, source_excerpt, created_at)`)
    .eq('user_id', userId)
    .order('importance', { ascending: false })
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (status) query = query.eq('status', status);
  if (category) query = query.eq('category', category);
  if (search && search.trim()) query = query.ilike('content', `%${search.trim()}%`);

  const { data, error } = await query;
  if (error) {
    if (isMissingRelationError(error)) return { memories: [], tableMissing: true };
    throw error;
  }

  return {
    memories: (data || []).map((row) => ({
      ...row,
      sources: row.kia_memory_sources || [],
      kia_memory_sources: undefined,
    })),
    tableMissing: false,
  };
}

export async function saveOrSuggestKiaMemory(
  authedSupabase,
  userId,
  {
    memory_type = 'profile',
    category = 'other',
    content,
    status = 'pending',
    importance = 3,
    confidence = 0.85,
    source = null,
  }
) {
  const clean = String(content || '').trim().slice(0, 280);
  if (!clean) return { memory: null, duplicate: false, tableMissing: false };

  const { memories: existing, tableMissing } = await listKiaMemories(authedSupabase, userId, {
    limit: 100,
  });
  if (tableMissing) return { memory: null, duplicate: false, tableMissing: true };

  // Avoid duplicates (including previously rejected or approved memories)
  const dup = findDuplicate(existing, clean);
  if (dup) {
    if (source?.source_type) {
      try {
        await authedSupabase.from('kia_memory_sources').insert({
          memory_id: dup.id,
          user_id: userId,
          source_type: source.source_type,
          source_id: source.source_id || null,
          source_excerpt: source.source_excerpt ? String(source.source_excerpt).slice(0, 240) : null,
        });
      } catch {
        // Ignore duplicate source link errors
      }
    }
    return { memory: dup, duplicate: true, tableMissing: false };
  }

  const vec = await generateTextEmbedding(clean);
  const nowIso = new Date().toISOString();

  const { data, error } = await authedSupabase
    .from('kia_memory')
    .insert({
      user_id: userId,
      memory_type,
      category,
      content: clean,
      status,
      importance: Math.max(1, Math.min(5, Math.round(importance))),
      confidence: Math.max(0, Math.min(1, Number(confidence) || 0.85)),
      approved_at: status === 'approved' ? nowIso : null,
      last_accessed_at: nowIso,
      ...(vec ? { embedding: toPgVector(vec) } : {}),
    })
    .select(KIA_MEM_SELECT)
    .single();

  if (error) {
    if (isMissingRelationError(error)) return { memory: null, duplicate: false, tableMissing: true };
    throw error;
  }

  if (source?.source_type) {
    await authedSupabase.from('kia_memory_sources').insert({
      memory_id: data.id,
      user_id: userId,
      source_type: source.source_type,
      source_id: source.source_id || null,
      source_excerpt: source.source_excerpt ? String(source.source_excerpt).slice(0, 240) : null,
    });
  }

  return {
    memory: {
      ...data,
      sources: source?.source_type ? [source] : [],
    },
    duplicate: false,
    tableMissing: false,
  };
}

export async function updateKiaMemory(authedSupabase, userId, memoryId, patch) {
  const { data: existing, error: fetchErr } = await authedSupabase
    .from('kia_memory')
    .select(KIA_MEM_SELECT)
    .eq('id', memoryId)
    .eq('user_id', userId)
    .maybeSingle();

  if (fetchErr) {
    if (isMissingRelationError(fetchErr)) return { memory: null, tableMissing: true };
    throw fetchErr;
  }
  if (!existing) return { memory: null, tableMissing: false };

  const next = {};
  if (typeof patch.content === 'string' && patch.content.trim()) {
    next.content = patch.content.trim().slice(0, 280);
    const vec = await generateTextEmbedding(next.content);
    if (vec) next.embedding = toPgVector(vec);
  }
  if (patch.category) next.category = patch.category;
  if (patch.memory_type) next.memory_type = patch.memory_type;
  if (typeof patch.importance === 'number') {
    next.importance = Math.max(1, Math.min(5, Math.round(patch.importance)));
  }
  if (patch.status && ['pending', 'approved', 'rejected'].includes(patch.status)) {
    next.status = patch.status;
    if (patch.status === 'approved' && !existing.approved_at) {
      next.approved_at = new Date().toISOString();
    }
  }

  const { data, error } = await authedSupabase
    .from('kia_memory')
    .update(next)
    .eq('id', memoryId)
    .eq('user_id', userId)
    .select(`${KIA_MEM_SELECT}, kia_memory_sources(id, source_type, source_id, source_excerpt, created_at)`)
    .single();

  if (error) throw error;

  return {
    memory: {
      ...data,
      sources: data.kia_memory_sources || [],
      kia_memory_sources: undefined,
    },
    tableMissing: false,
  };
}

export async function deleteKiaMemory(authedSupabase, userId, memoryId) {
  const { data, error } = await authedSupabase
    .from('kia_memory')
    .delete()
    .eq('id', memoryId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) {
    if (isMissingRelationError(error)) return { deleted: false, tableMissing: true };
    throw error;
  }
  return { deleted: Boolean(data), tableMissing: false };
}

export async function removeKiaMemoriesBySource(authedSupabase, userId, sourceType, sourceId) {
  if (!sourceType || !sourceId) return { deletedCount: 0 };
  try {
    const { data: links, error } = await authedSupabase
      .from('kia_memory_sources')
      .select('memory_id')
      .eq('user_id', userId)
      .eq('source_type', sourceType)
      .eq('source_id', sourceId);

    if (error) {
      if (isMissingRelationError(error)) return { deletedCount: 0 };
      throw error;
    }

    const memoryIds = Array.from(new Set((links || []).map((l) => l.memory_id).filter(Boolean)));
    if (memoryIds.length === 0) return { deletedCount: 0 };

    // Remove the source links for this source first
    await authedSupabase
      .from('kia_memory_sources')
      .delete()
      .eq('user_id', userId)
      .eq('source_type', sourceType)
      .eq('source_id', sourceId);

    // Delete memories that no longer have any remaining sources
    const { data: remainingLinks } = await authedSupabase
      .from('kia_memory_sources')
      .select('memory_id')
      .eq('user_id', userId)
      .in('memory_id', memoryIds);

    const stillReferenced = new Set((remainingLinks || []).map((l) => l.memory_id));
    const orphanIds = memoryIds.filter((id) => !stillReferenced.has(id));
    if (orphanIds.length === 0) return { deletedCount: 0 };

    const { error: delErr } = await authedSupabase
      .from('kia_memory')
      .delete()
      .eq('user_id', userId)
      .in('id', orphanIds);

    if (delErr) throw delErr;
    return { deletedCount: orphanIds.length };
  } catch (err) {
    console.warn('Could not clean up sourced Kia memories:', err?.message || err);
    return { deletedCount: 0 };
  }
}
