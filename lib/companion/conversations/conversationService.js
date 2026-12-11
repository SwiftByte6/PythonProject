import { isMissingColumnError, isMissingRelationError } from '@/lib/companion/supabaseErrors';

const CONV_SELECT_FULL =
  'id, title, summary, summary_message_count, last_extracted_message_count, created_at, updated_at';
const CONV_SELECT_BASIC = 'id, title, created_at, updated_at';

function normalizeConversation(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title || 'Chat with Kia',
    summary: row.summary || '',
    summary_message_count: Number(row.summary_message_count) || 0,
    last_extracted_message_count: Number(row.last_extracted_message_count) || 0,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function listConversations(authedSupabase, userId, limit = 20) {
  let { data, error } = await authedSupabase
    .from('companion_conversations')
    .select(CONV_SELECT_FULL)
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (error && isMissingColumnError(error)) {
    ({ data, error } = await authedSupabase
      .from('companion_conversations')
      .select(CONV_SELECT_BASIC)
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(limit));
  }

  if (error) {
    if (isMissingRelationError(error)) return { conversations: [], tableMissing: true };
    throw error;
  }

  return {
    conversations: (data || []).map(normalizeConversation),
    tableMissing: false,
  };
}

export async function getConversationById(authedSupabase, userId, conversationId) {
  if (!conversationId) return { conversation: null, tableMissing: false };

  let { data, error } = await authedSupabase
    .from('companion_conversations')
    .select(CONV_SELECT_FULL)
    .eq('id', conversationId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error && isMissingColumnError(error)) {
    ({ data, error } = await authedSupabase
      .from('companion_conversations')
      .select(CONV_SELECT_BASIC)
      .eq('id', conversationId)
      .eq('user_id', userId)
      .maybeSingle());
  }

  if (error) {
    if (isMissingRelationError(error)) return { conversation: null, tableMissing: true };
    throw error;
  }

  return { conversation: normalizeConversation(data), tableMissing: false };
}

export async function createNewConversation(
  authedSupabase,
  userId,
  title = 'Chat with Kia'
) {
  const { data, error } = await authedSupabase
    .from('companion_conversations')
    .insert({ user_id: userId, title: String(title || 'Chat with Kia').slice(0, 120) })
    .select(CONV_SELECT_BASIC)
    .single();

  if (error) {
    if (isMissingRelationError(error)) return { conversation: null, tableMissing: true };
    throw error;
  }

  return { conversation: normalizeConversation(data), tableMissing: false };
}

export async function getOrCreateConversation(authedSupabase, userId, conversationId = null) {
  if (conversationId) {
    const existing = await getConversationById(authedSupabase, userId, conversationId);
    if (existing.tableMissing) return existing;
    if (existing.conversation) return existing;
  }

  const listed = await listConversations(authedSupabase, userId, 1);
  if (listed.tableMissing) return { conversation: null, tableMissing: true };
  if (listed.conversations.length > 0) {
    return { conversation: listed.conversations[0], tableMissing: false };
  }

  return createNewConversation(authedSupabase, userId);
}

export async function updateConversationMeta(authedSupabase, userId, conversationId, patch) {
  if (!conversationId || !patch || Object.keys(patch).length === 0) return;

  const { error } = await authedSupabase
    .from('companion_conversations')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', conversationId)
    .eq('user_id', userId);

  if (error && !isMissingRelationError(error) && !isMissingColumnError(error)) {
    throw error;
  }
}

export async function deriveConversationTitleIfDefault(
  authedSupabase,
  userId,
  conversation,
  firstUserMessage
) {
  if (
    !conversation?.id ||
    (conversation.title !== 'Chat with Kia' && conversation.title !== 'Chat with Hiyori')
  ) {
    return;
  }
  const clean = String(firstUserMessage || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length < 4) return;
  const nextTitle = clean.length > 46 ? `${clean.slice(0, 43)}...` : clean;
  await updateConversationMeta(authedSupabase, userId, conversation.id, { title: nextTitle });
}

export async function clearConversationMessages(authedSupabase, userId, conversationId) {
  if (!conversationId) return { cleared: false, tableMissing: false };

  const { error } = await authedSupabase
    .from('companion_messages')
    .delete()
    .eq('conversation_id', conversationId)
    .eq('user_id', userId);

  if (error) {
    if (isMissingRelationError(error)) return { cleared: false, tableMissing: true };
    throw error;
  }

  await updateConversationMeta(authedSupabase, userId, conversationId, {
    title: 'Chat with Kia',
    summary: '',
    summary_message_count: 0,
    last_extracted_message_count: 0,
  });

  return { cleared: true, tableMissing: false };
}

export async function deleteConversation(authedSupabase, userId, conversationId) {
  if (!conversationId) return { deleted: false, tableMissing: false };

  const { data, error } = await authedSupabase
    .from('companion_conversations')
    .delete()
    .eq('id', conversationId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle();

  if (error) {
    if (isMissingRelationError(error)) return { deleted: false, tableMissing: true };
    throw error;
  }

  return { deleted: Boolean(data), tableMissing: false };
}
