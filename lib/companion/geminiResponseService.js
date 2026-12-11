import {
  COMPANION_GEMINI_SCHEMA,
  createGeminiClient,
  generateWithTimeout,
} from '@/lib/gemini/client';
import {
  buildSafeCompanionResponse,
  safeParseCompanionResponse,
} from '@/lib/companion/schema';
import { buildHiyoriSystemPrompt } from '@/lib/companion/prompts/hiyoriPrompt';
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

function buildConversationContents(historyMessages, userMessage) {
  const contents = [];
  for (const msg of historyMessages) {
    if (!msg?.content) continue;
    contents.push({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    });
  }
  contents.push({
    role: 'user',
    parts: [{ text: userMessage }],
  });
  return contents;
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
}) {
  const { ai, model } = createGeminiClient();

  const systemInstruction = buildHiyoriSystemPrompt({
    userName: user.name,
    nowIso: new Date().toLocaleString('en-US', {
      dateStyle: 'full',
      timeStyle: 'short',
    }),
    contextBundle,
    profileMemories,
    episodicMemories,
    journalContextLines,
    factContextLines,
    personalGoalLines,
    historicalTaskLines,
    conversationSummary,
    proactiveHint,
  });

  const allDeclarations = [
    ...TODO_TOOL_DECLARATIONS,
    ...MEMORY_TOOL_DECLARATIONS,
    ...LIFE_CONTEXT_TOOL_DECLARATIONS,
  ];
  const contents = buildConversationContents(historyMessages, userMessage);

  const executedActions = [];
  const memoryEvents = [];
  let taskUpdated = false;
  let geminiResult = null;
  const maxToolRounds = 3;

  for (let round = 0; round <= maxToolRounds; round++) {
    geminiResult = await generateWithTimeout(ai, {
      model,
      contents,
      config: {
        systemInstruction,
        temperature: 0.72,
        maxOutputTokens: 450,
        tools: [{ functionDeclarations: allDeclarations }],
      },
    });

    const calls = geminiResult.functionCalls;
    if (!calls || calls.length === 0) {
      break;
    }

    contents.push({
      role: 'model',
      parts: calls.map((c) => ({ functionCall: c })),
    });

    const responseParts = [];
    for (const call of calls) {
      if (LIFE_CONTEXT_TOOL_NAMES.has(call.name)) {
        const lcOutcome = await executeLifeContextTool(call.name, call.args, {
          authedSupabase,
          userId: user.id,
          conversationId,
        });
        if (lcOutcome.memoryEvent) memoryEvents.push(lcOutcome.memoryEvent);
        if (lcOutcome.action) executedActions.push(lcOutcome.action);
        responseParts.push({
          functionResponse: {
            name: call.name,
            response: lcOutcome.result,
          },
        });
      } else if (MEMORY_TOOL_NAMES.has(call.name)) {
        const memOutcome = await executeMemoryTool(call.name, call.args, {
          authedSupabase,
          userId: user.id,
          conversationId,
        });
        if (memOutcome.memoryEvent) memoryEvents.push(memOutcome.memoryEvent);
        if (memOutcome.action) executedActions.push(memOutcome.action);
        responseParts.push({
          functionResponse: {
            name: call.name,
            response: memOutcome.result,
          },
        });
      } else {
        const todoOutcome = await executeTodoTool(call.name, call.args, {
          authedSupabase,
          userId: user.id,
        });
        if (todoOutcome.mutated) taskUpdated = true;
        if (todoOutcome.action) executedActions.push(todoOutcome.action);
        responseParts.push({
          functionResponse: {
            name: call.name,
            response: todoOutcome.result,
          },
        });
      }
    }

    contents.push({ role: 'user', parts: responseParts });
  }

  const lastAction =
    executedActions.length > 0 ? executedActions[executedActions.length - 1] : null;
  const rawText = geminiResult?.text || '';
  let finalResponse = safeParseCompanionResponse(rawText, lastAction);

  // Enforce strict JSON schema only if Phase 1 didn't already emit valid structured JSON
  if (!finalResponse) {
    const schemaPrompt = rawText
      ? `Convert this assistant message into the exact required JSON format while preserving Kia's tone:\n\n${rawText}`
      : `Reply as Kia using the exact required JSON format.`;

    const structuredRes = await generateWithTimeout(ai, {
      model,
      contents: [...contents, { role: 'user', parts: [{ text: schemaPrompt }] }],
      config: {
        systemInstruction,
        temperature: 0.45,
        maxOutputTokens: 350,
        responseMimeType: 'application/json',
        responseSchema: COMPANION_GEMINI_SCHEMA,
      },
    });

    finalResponse = safeParseCompanionResponse(structuredRes?.text || '', lastAction);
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
    ai,
    model,
    response: finalResponse,
    executedActions,
    memoryEvents,
    taskUpdated,
  };
}
