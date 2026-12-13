import { generateUnifiedChatCompletion } from '@/lib/ai/client';
import { getMessagesSliceAsc, getTotalMessageCount } from './messageService';
import { updateConversationMeta } from './conversationService';

export const RECENT_RAW_WINDOW = 10;
const SUMMARIZE_BATCH_THRESHOLD = 8;

/**
 * Incrementally summarizes older messages beyond RECENT_RAW_WINDOW without
 * re-summarizing already-covered messages.
 */
export async function maybeUpdateConversationSummary({
  aiSession,
  authedSupabase,
  userId,
  conversation,
}) {
  if (!aiSession || !conversation?.id) return conversation?.summary || '';

  try {
    const totalCount = await getTotalMessageCount(authedSupabase, userId, conversation.id);
    const alreadySummarized = Number(conversation.summary_message_count) || 0;
    const cutoffIndex = totalCount - RECENT_RAW_WINDOW;

    if (cutoffIndex - alreadySummarized < SUMMARIZE_BATCH_THRESHOLD) {
      return conversation.summary || '';
    }

    const newlyAged = await getMessagesSliceAsc(
      authedSupabase,
      userId,
      conversation.id,
      alreadySummarized,
      cutoffIndex - 1
    );

    if (newlyAged.length === 0) {
      return conversation.summary || '';
    }

    const transcript = newlyAged
      .map((m) => `${m.role === 'assistant' ? 'Kia' : 'User'}: ${m.content}`)
      .join('\n');

    const prompt = `Update the rolling conversation summary concisely (max 180 words).
Preserve key user statements, decisions, emotional context, and unresolved threads. Do NOT invent details.

Previous summary:
${conversation.summary || 'None yet.'}

New older messages to fold into the summary:
${transcript}`;

    const res = await generateUnifiedChatCompletion(
      aiSession,
      {
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        maxTokens: 300,
      },
      15000
    );

    const nextSummary = String(res?.content || '').trim().slice(0, 1500);
    if (!nextSummary) return conversation.summary || '';

    await updateConversationMeta(authedSupabase, userId, conversation.id, {
      summary: nextSummary,
      summary_message_count: cutoffIndex,
    });

    return nextSummary;
  } catch (err) {
    console.warn('Conversation summarization skipped:', err?.message || err);
    return conversation.summary || '';
  }
}
