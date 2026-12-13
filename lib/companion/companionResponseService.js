import { createAiSession, generateUnifiedChatCompletion } from '@/lib/ai/client';
import { COMPANION_FAST_SCHEMA, COMPANION_RESPONSE_SCHEMA } from '@/lib/ai/schemas';
import {
  buildSafeCompanionResponse,
  safeParseCompanionResponse,
} from '@/lib/companion/schema';
import {
  buildCompactHiyoriSystemPrompt,
  buildHiyoriSystemPrompt,
} from '@/lib/companion/prompts/hiyoriPrompt';
import {
  TODO_TOOL_DECLARATIONS,
  executeTodoTool,
} from '@/lib/companion/tools/todoTools';
import {
  MEMORY_TOOL_DECLARATIONS,
  MEMORY_TOOL_NAMES,
  executeMemoryTool,
} from '@/lib/companion/tools/memoryTools';
import {
  LIFE_CONTEXT_TOOL_DECLARATIONS,
  LIFE_CONTEXT_TOOL_NAMES,
  executeLifeContextTool,
} from '@/lib/companion/tools/lifeContextTools';
import {
  LEETCODE_TOOL_DECLARATIONS,
  LEETCODE_TOOL_NAMES,
  executeLeetCodeTool,
} from '@/lib/companion/tools/leetcodeTools';

function buildConversationMessages(systemInstruction, historyMessages, userMessage) {
  const messages = [{ role: 'system', content: systemInstruction }];
  for (const msg of historyMessages) {
    if (!msg?.content) continue;
    messages.push({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.content,
    });
  }
  messages.push({
    role: 'user',
    content: userMessage,
  });
  return messages;
}

function selectToolsForLocalTurn(userMessage) {
  const text = String(userMessage || '').toLowerCase();
  const selected = [];

  const needsTodo =
    /\b(task|tasks|todo|todos|pending|overdue|deadline|due|priority|prioritize|complete|completed|finish|finished|done|add|create|remind|schedule|delete|remove|work on|today|backlog|productivity)\b|karna|padhai|kaam/i.test(
      text
    );
  const needsMemory =
    /\b(remember|forget|memory|memories|yaad|bhool)\b/i.test(text);
  const needsLifeContext =
    /\b(journal|diary|yesterday|last month|last week|ago|wrote|goal|goals|ambition|life context|about me)\b/i.test(
      text
    );
  const needsLeetCode =
    /\b(leetcode|lc|dsa|coding|cp|contest|daily challenge|problem|problems|solved|solve|streak|rating|submission|submissions|rank|ranking)\b/i.test(
      text
    );

  if (needsTodo) selected.push(...TODO_TOOL_DECLARATIONS);
  if (needsMemory) selected.push(...MEMORY_TOOL_DECLARATIONS);
  if (needsLifeContext) selected.push(...LIFE_CONTEXT_TOOL_DECLARATIONS);
  if (needsLeetCode) selected.push(...LEETCODE_TOOL_DECLARATIONS);

  return selected;
}

async function runCompanionTool(
  toolName,
  rawArgs,
  { authedSupabase, user, userId, conversationId, memoryEvents, executedActions }
) {
  if (LEETCODE_TOOL_NAMES.has(toolName)) {
    const outcome = await executeLeetCodeTool(toolName, rawArgs, {
      authedSupabase,
      user,
    });
    if (outcome.action) executedActions.push(outcome.action);
    return { result: outcome.result, mutated: false };
  }

  if (LIFE_CONTEXT_TOOL_NAMES.has(toolName)) {
    const outcome = await executeLifeContextTool(toolName, rawArgs, {
      authedSupabase,
      userId,
      conversationId,
    });
    if (outcome.memoryEvent) memoryEvents.push(outcome.memoryEvent);
    if (outcome.action) executedActions.push(outcome.action);
    return { result: outcome.result, mutated: false };
  }

  if (MEMORY_TOOL_NAMES.has(toolName)) {
    const outcome = await executeMemoryTool(toolName, rawArgs, {
      authedSupabase,
      userId,
      conversationId,
    });
    if (outcome.memoryEvent) memoryEvents.push(outcome.memoryEvent);
    if (outcome.action) executedActions.push(outcome.action);
    return { result: outcome.result, mutated: false };
  }

  const outcome = await executeTodoTool(toolName, rawArgs, {
    authedSupabase,
    userId,
  });
  if (outcome.action) executedActions.push(outcome.action);
  return { result: outcome.result, mutated: Boolean(outcome.mutated) };
}

export async function generateCompanionTurn({
  authedSupabase,
  user,
  conversationId,
  userMessage,
  historyMessages,
  conversationSummary,
  contextBundle,
  profileMemories,
  episodicMemories,
  journalContextLines = [],
  factContextLines = [],
  personalGoalLines = [],
  historicalTaskLines = [],
  proactiveHint,
  aiMode = 'auto',
}) {
  const aiSession = createAiSession({ mode: aiMode });
  const willStartLocal =
    aiSession.mode === 'offline' ||
    (aiSession.mode === 'auto' &&
      !aiSession.groqConfigured &&
      !aiSession.geminiConfigured);
  const useLeanContext = willStartLocal || aiSession.groqConfigured;

  const nowIso = new Date().toLocaleString('en-US', {
    dateStyle: 'full',
    timeStyle: 'short',
  });

  const promptInput = {
    userName: user.name,
    leetcodeUsername: user.leetcodeUsername || '',
    nowIso,
    contextBundle,
    profileMemories,
    episodicMemories,
    journalContextLines,
    factContextLines,
    personalGoalLines,
    historicalTaskLines,
    conversationSummary,
    proactiveHint,
  };

  // Use lean prompt + intent-selected tools for both local Ollama (speed) and Groq (stay well under 8k TPM)
  const systemInstruction = useLeanContext
    ? buildCompactHiyoriSystemPrompt(promptInput)
    : buildHiyoriSystemPrompt(promptInput);

  const recentHistory = useLeanContext ? historyMessages.slice(-6) : historyMessages;
  const tools = useLeanContext
    ? selectToolsForLocalTurn(userMessage)
    : [
        ...TODO_TOOL_DECLARATIONS,
        ...MEMORY_TOOL_DECLARATIONS,
        ...LIFE_CONTEXT_TOOL_DECLARATIONS,
        ...LEETCODE_TOOL_DECLARATIONS,
      ];

  const messages = buildConversationMessages(systemInstruction, recentHistory, userMessage);

  const executedActions = [];
  const memoryEvents = [];
  let taskUpdated = false;
  let completionResult = null;
  const maxToolRounds = willStartLocal ? 2 : 3;

  for (let round = 0; round <= maxToolRounds; round++) {
    const directSchemaOnFirstCall =
      useLeanContext && tools.length === 0
        ? willStartLocal
          ? COMPANION_FAST_SCHEMA
          : COMPANION_RESPONSE_SCHEMA
        : undefined;

    completionResult = await generateUnifiedChatCompletion(aiSession, {
      messages,
      temperature: 0.72,
      maxTokens: willStartLocal ? 200 : 280,
      tools: tools.length > 0 ? tools : undefined,
      responseSchema: directSchemaOnFirstCall,
    });

    const toolCalls = completionResult?.toolCalls;
    if (!Array.isArray(toolCalls) || toolCalls.length === 0) {
      break;
    }

    messages.push({
      role: 'assistant',
      content: completionResult.content || '',
      tool_calls: toolCalls,
      _geminiParts: completionResult._geminiParts,
    });

    for (const call of toolCalls) {
      const toolName = call?.name;
      const parsedArgs =
        call?.arguments && typeof call.arguments === 'object' ? call.arguments : {};

      const outcome = await runCompanionTool(toolName, parsedArgs, {
        authedSupabase,
        user,
        userId: user.id,
        conversationId,
        memoryEvents,
        executedActions,
      });
      if (outcome.mutated) taskUpdated = true;

      messages.push({
        role: 'tool',
        tool_call_id: call.id,
        name: toolName,
        content: JSON.stringify(outcome.result ?? {}),
      });
    }
  }

  const lastAction =
    executedActions.length > 0 ? executedActions[executedActions.length - 1] : null;
  const rawText = completionResult?.content || '';
  let finalResponse = safeParseCompanionResponse(rawText, lastAction);

  // Enforce structured JSON if Phase 1 didn't already emit valid structured JSON
  if (!finalResponse) {
    const isLocalActive = aiSession.activeProvider === 'ollama';
    const schemaPrompt = rawText
      ? `Convert this assistant message into the exact required JSON format while preserving Kia's tone:\n\n${rawText}`
      : `Reply as Kia using the exact required JSON format.`;

    const structuredMessages = [...messages, { role: 'user', content: schemaPrompt }];
    let structuredRes;
    try {
      structuredRes = await generateUnifiedChatCompletion(aiSession, {
        messages: structuredMessages,
        temperature: 0.45,
        maxTokens: isLocalActive ? 180 : 400,
        responseSchema: isLocalActive ? COMPANION_FAST_SCHEMA : COMPANION_RESPONSE_SCHEMA,
      });
    } catch (schemaErr) {
      if (schemaErr?.status === 400) {
        structuredRes = await generateUnifiedChatCompletion(aiSession, {
          messages: structuredMessages,
          temperature: 0.45,
          maxTokens: isLocalActive ? 180 : 400,
        });
      } else {
        throw schemaErr;
      }
    }

    finalResponse = safeParseCompanionResponse(structuredRes?.content || '', lastAction);
  }

  if (!finalResponse) {
    finalResponse = buildSafeCompanionResponse({
      reply: rawText || "I'm right here with you! Tell me what's on your mind.",
      emotion: lastAction ? 'happy' : 'neutral',
      gesture: lastAction ? 'nod' : 'idle',
      voiceStyle: 'calm',
      action: lastAction,
    });
  } else if (lastAction && !finalResponse.action) {
    finalResponse = { ...finalResponse, action: lastAction };
  }

  return {
    aiSession,
    provider: aiSession.activeProvider,
    model: aiSession.activeModel,
    fallbackReason: aiSession.fallbackReason,
    response: finalResponse,
    executedActions,
    memoryEvents,
    taskUpdated,
  };
}
