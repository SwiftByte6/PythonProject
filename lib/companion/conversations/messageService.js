import { isMissingRelationError } from '@/lib/companion/supabaseErrors';

export async function getMessagesPage(
  authedSupabase,
  userId,
  conversationId,
  { limit = 20, beforeCreatedAt = null } = {}
) {
  if (!conversationId) return { messages: [], hasMore: false, tableMissing: false };

  let query = authedSupabase
    .from('companion_messages')
    .select('id, role, content, emotion, gesture, voice_style, action_payload, created_at')
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit + 1);

  if (beforeCreatedAt) {
    query = query.lt('created_at', beforeCreatedAt);
  }

  const { data, error } = await query;

  if (error) {
    if (isMissingRelationError(error)) {
      return { messages: [], hasMore: false, tableMissing: true };
    }
    throw error;
  }

  const rows = data || [];
  const hasMore = rows.length > limit;
  const page = rows.slice(0, limit).reverse();

  return { messages: page, hasMore, tableMissing: false };
}

export async function getTotalMessageCount(authedSupabase, userId, conversationId) {
  if (!conversationId) return 0;

  const { count, error } = await authedSupabase
    .from('companion_messages')
    .select('id', { count: 'exact', head: true })
    .eq('conversation_id', conversationId)
    .eq('user_id', userId);

  if (error) {
    if (isMissingRelationError(error)) return 0;
    throw error;
  }

  return count || 0;
}

export async function getMessagesSliceAsc(
  authedSupabase,
  userId,
  conversationId,
  fromIndex,
  toIndexInclusive
) {
  if (!conversationId || toIndexInclusive < fromIndex) return [];

  const { data, error } = await authedSupabase
    .from('companion_messages')
    .select('role, content, created_at')
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .range(fromIndex, toIndexInclusive);

  if (error) {
    if (isMissingRelationError(error)) return [];
    throw error;
  }

  return data || [];
}

export async function saveConversationMessages(authedSupabase, userId, conversationId, messages) {
  if (!conversationId || !messages.length) return { tableMissing: false };

  const rows = messages.map((m) => ({
    conversation_id: conversationId,
    user_id: userId,
    role: m.role,
    content: String(m.content || '').slice(0, 4000),
    emotion: m.emotion || 'neutral',
    gesture: m.gesture || 'idle',
    voice_style: m.voiceStyle || 'calm',
    action_payload: m.action || null,
  }));

  const { data, error } = await authedSupabase
    .from('companion_messages')
    .insert(rows)
    .select('id, role, content, emotion, gesture, voice_style, action_payload, created_at');

  if (error) {
    if (isMissingRelationError(error)) return { saved: [], tableMissing: true };
    throw error;
  }

  await authedSupabase
    .from('companion_conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', conversationId)
    .eq('user_id', userId);

  return { saved: data || [], tableMissing: false };
}
