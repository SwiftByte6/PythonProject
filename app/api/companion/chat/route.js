import { NextResponse } from 'next/server';
import { authenticateCompanionRequest } from '@/lib/companion/auth';
import {
  ChatRequestSchema,
  buildSafeCompanionResponse,
} from '@/lib/companion/schema';
import { classifyAiError, getAiStatus } from '@/lib/ai/client';
import { buildInitialContextBundle } from '@/lib/companion/tools/todoTools';
import {
  deriveConversationTitleIfDefault,
  getOrCreateConversation,
  listConversations,
} from '@/lib/companion/conversations/conversationService';
import {
  getMessagesPage,
  saveConversationMessages,
} from '@/lib/companion/conversations/messageService';
import {
  RECENT_RAW_WINDOW,
  maybeUpdateConversationSummary,
} from '@/lib/companion/conversations/summarizationService';
import { listUserMemories } from '@/lib/companion/memory/memoryRetrievalService';
import { retrieveCompactLifeContext } from '@/lib/lifeContext/contextRetrievalService';
import { listKiaMemories } from '@/lib/lifeContext/kiaMemoryService';
import { maybeRunBatchedMemoryExtraction } from '@/lib/companion/memory/memoryExtractionService';
import { generateCompanionTurn } from '@/lib/companion/companionResponseService';

function buildOfflineFallbackResponse(userMessage, contextBundle, errorInfo) {
  const lower = userMessage.toLowerCase();
  const { pendingTasks, overdueTasks, completedTodayTasks, stats } = contextBundle;

  if (/overdue|late|missed/i.test(lower)) {
    const reply =
      overdueTasks.length > 0
        ? `My AI link is resting right now, but I checked your list: you have ${overdueTasks.length} overdue task(s), starting with "${overdueTasks[0].title}". Let's knock that one out first.`
        : "My AI link is resting right now, but good news — you don't have any overdue tasks!";
    return buildSafeCompanionResponse({
      reply,
      emotion: overdueTasks.length > 0 ? 'worried' : 'happy',
      intensity: 0.75,
      gesture: overdueTasks.length > 0 ? 'head_tilt' : 'nod',
      voiceStyle: overdueTasks.length > 0 ? 'concerned' : 'cheerful',
    });
  }

  if (/pending|next|what should i do|work on|todo|tasks/i.test(lower)) {
    const reply =
      pendingTasks.length > 0
        ? `My cloud brain is temporarily unavailable (${errorInfo.userMessage}), so here's what I see locally: you have ${stats.pendingCount} pending task(s). Start with "${pendingTasks[0].title}" (${pendingTasks[0].priority} priority).`
        : `My cloud brain is temporarily unavailable (${errorInfo.userMessage}), and your pending list looks clear right now!`;
    return buildSafeCompanionResponse({
      reply,
      emotion: pendingTasks.length > 0 ? 'curious' : 'happy',
      intensity: 0.7,
      gesture: 'nod',
      voiceStyle: 'calm',
    });
  }

  if (/today|accomplish|done|completed/i.test(lower)) {
    const reply =
      completedTodayTasks.length > 0
        ? `You've finished ${completedTodayTasks.length} task(s) today, including "${completedTodayTasks[0].title}". (${errorInfo.userMessage})`
        : `You haven't marked any tasks completed today yet — pick one small one and let's start! (${errorInfo.userMessage})`;
    return buildSafeCompanionResponse({
      reply,
      emotion: completedTodayTasks.length > 0 ? 'happy' : 'neutral',
      intensity: 0.75,
      gesture: completedTodayTasks.length > 0 ? 'bounce' : 'idle',
      voiceStyle: completedTodayTasks.length > 0 ? 'cheerful' : 'gentle',
    });
  }

  return buildSafeCompanionResponse({
    reply: `I can't reach Groq, Gemini, or local Ollama right now (${errorInfo.userMessage}), so I'm running in local task-summary mode. You currently have ${stats.pendingCount} pending and ${stats.overdueCount} overdue tasks.`,
    emotion: 'worried',
    intensity: 0.7,
    gesture: 'head_tilt',
    voiceStyle: 'gentle',
  });
}

export async function GET(request) {
  try {
    const auth = await authenticateCompanionRequest(request);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { user, authedSupabase } = auth;
    const { searchParams } = new URL(request.url);
    const requestedConvId = searchParams.get('conversationId') || null;
    const before = searchParams.get('before') || null;
    const limit = Math.max(5, Math.min(40, Number(searchParams.get('limit')) || 20));

    const [convResult, listResult, contextBundle, memResult, kiaMemResult, aiStatus] = await Promise.all([
      getOrCreateConversation(authedSupabase, user.id, requestedConvId),
      listConversations(authedSupabase, user.id, 20),
      buildInitialContextBundle(authedSupabase, user.id),
      listUserMemories(authedSupabase, user.id, { limit: 60 }),
      listKiaMemories(authedSupabase, user.id, { limit: 80 }),
      getAiStatus(),
    ]);

    const conversation = convResult.conversation;
    const pageResult = conversation
      ? await getMessagesPage(authedSupabase, user.id, conversation.id, {
          limit,
          beforeCreatedAt: before,
        })
      : { messages: [], hasMore: false, tableMissing: false };

    return NextResponse.json(
      {
        conversationId: conversation?.id || null,
        conversationTitle: conversation?.title || 'Chat with Kia',
        summary: conversation?.summary || '',
        conversations: listResult.conversations,
        messages: pageResult.messages,
        hasMore: pageResult.hasMore,
        memories: memResult.memories,
        kiaMemories: kiaMemResult.memories || [],
        kiaSchemaReady: !kiaMemResult.tableMissing,
        contextSummary: contextBundle,
        schemaReady: !convResult.tableMissing && !memResult.tableMissing,
        aiStatus,
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error?.message || 'Failed to load companion state.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const auth = await authenticateCompanionRequest(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { user, authedSupabase } = auth;

  let rawBody;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsedReq = ChatRequestSchema.safeParse(rawBody);
  if (!parsedReq.success) {
    return NextResponse.json(
      { error: parsedReq.error.issues[0]?.message || 'Invalid chat request.' },
      { status: 400 }
    );
  }

  const {
    message,
    conversationId: requestedConvId,
    localHistory = [],
    proactiveHint,
    aiMode = 'auto',
  } = parsedReq.data;

  const [contextBundle, convResult] = await Promise.all([
    buildInitialContextBundle(authedSupabase, user.id),
    getOrCreateConversation(authedSupabase, user.id, requestedConvId),
  ]);

  const conversation = convResult.conversation;
  const conversationId = conversation?.id || null;
  const conversationSummary = conversation?.summary || '';

  // Load recent raw messages & semantic life-context bundle in parallel
  const [recentPage, retrievedContext] = await Promise.all([
    conversationId
      ? getMessagesPage(authedSupabase, user.id, conversationId, {
          limit: RECENT_RAW_WINDOW,
        })
      : Promise.resolve({ messages: [] }),
    retrieveCompactLifeContext({
      authedSupabase,
      userId: user.id,
      userMessage: message,
      conversationSummary,
    }),
  ]);

  const historyMessages =
    recentPage.messages.length > 0
      ? recentPage.messages.map((m) => ({ role: m.role, content: m.content }))
      : localHistory.slice(-RECENT_RAW_WINDOW);

  let finalResponse = null;
  let executedActions = [];
  let memoryEvents = [];
  let taskUpdated = false;
  let degraded = false;
  let warning = null;
  let aiSession = null;
  let aiProvider = 'fallback';
  let aiModel = null;
  let fallbackReason = null;

  try {
    const turn = await generateCompanionTurn({
      authedSupabase,
      user,
      conversationId,
      userMessage: message,
      historyMessages,
      conversationSummary,
      contextBundle,
      profileMemories: retrievedContext.profileMemories,
      episodicMemories: retrievedContext.episodicMemories,
      journalContextLines: retrievedContext.journalContextLines,
      factContextLines: retrievedContext.factContextLines,
      personalGoalLines: retrievedContext.personalGoalLines,
      historicalTaskLines: retrievedContext.historicalTaskLines,
      proactiveHint,
      aiMode,
    });

    aiSession = turn.aiSession;
    aiProvider = turn.provider || 'fallback';
    aiModel = turn.model || null;
    fallbackReason = turn.fallbackReason || null;
    finalResponse = turn.response;
    executedActions = turn.executedActions;
    memoryEvents = turn.memoryEvents;
    taskUpdated = turn.taskUpdated;
  } catch (err) {
    console.error('Companion AI turn failed:', err?.message || err);
    const errInfo = classifyAiError(err);
    degraded = true;
    warning = errInfo.userMessage;
    finalResponse = buildOfflineFallbackResponse(message, contextBundle, errInfo);
  }

  // Persist turn messages and update default title if needed
  let savedMessages = [];
  if (conversationId) {
    try {
      const saveRes = await saveConversationMessages(authedSupabase, user.id, conversationId, [
        { role: 'user', content: message },
        {
          role: 'assistant',
          content: finalResponse.reply,
          emotion: finalResponse.emotion,
          gesture: finalResponse.gesture,
          voiceStyle: finalResponse.voiceStyle,
          action: finalResponse.action,
        },
      ]);
      savedMessages = saveRes.saved || [];
      await deriveConversationTitleIfDefault(authedSupabase, user.id, conversation, message);
    } catch (persistErr) {
      console.warn('Could not persist companion messages:', persistErr?.message);
    }
  }

  // Batched background summarization & memory extraction (skip blocking on local Ollama CPU turns)
  let newlyExtractedMemories = [];
  let updatedSummary = conversationSummary;

  if (
    !degraded &&
    aiSession &&
    aiProvider !== 'ollama' &&
    conversation &&
    !retrievedContext.legacyTableMissing
  ) {
    const [summaryOut, extractedOut] = await Promise.all([
      maybeUpdateConversationSummary({
        aiSession,
        authedSupabase,
        userId: user.id,
        conversation,
      }),
      maybeRunBatchedMemoryExtraction({
        aiSession,
        authedSupabase,
        userId: user.id,
        conversation,
      }),
    ]);
    updatedSummary = summaryOut;
    newlyExtractedMemories = extractedOut;
  }

  const explicitSavedMemories = memoryEvents
    .filter((e) => e.type === 'saved' && e.memory)
    .map((e) => e.memory);
  const suggestedMemories = [
    ...memoryEvents.filter((e) => e.type === 'suggested' && e.memory).map((e) => e.memory),
    ...newlyExtractedMemories.filter((m) => m?.status === 'pending'),
  ];

  return NextResponse.json(
    {
      conversationId,
      summary: updatedSummary,
      response: finalResponse,
      savedMessages,
      executedActions,
      memoryEvents,
      taskUpdated,
      newlySavedMemories: [
        ...explicitSavedMemories,
        ...newlyExtractedMemories.filter((m) => m?.status !== 'pending'),
      ],
      newlySuggestedMemories: suggestedMemories,
      aiMode,
      aiProvider,
      aiModel,
      fallbackReason,
      degraded,
      warning,
    },
    { status: 200 }
  );
}
