const DEFAULT_GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
const DEFAULT_GROQ_MODEL = 'qwen/qwen3.8-27b';
const DEFAULT_GROQ_FALLBACKS = ['qwen/qwen3.8-27b', 'openai/gpt-oss-20b'];
const REQUEST_TIMEOUT_MS = 15000;

// Short in-memory cooldown map (modelId -> epochMs) so 429 rate-limited models rotate immediately
const modelCooldownUntil = new Map();

function assertServer() {
  if (typeof window !== 'undefined') {
    throw new Error('Groq client must only be initialized on the server.');
  }
}

export function getGroqConfig() {
  assertServer();
  const apiKey = (process.env.GROQ_API_KEY || '').trim();
  const model = (process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL).trim() || DEFAULT_GROQ_MODEL;
  const fallbackRaw = (process.env.GROQ_FALLBACK_MODELS || '').trim();
  const fallbacks = fallbackRaw
    ? fallbackRaw
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean)
    : DEFAULT_GROQ_FALLBACKS;
  const candidateModels = Array.from(new Set([model, ...fallbacks]));
  const baseUrl = (process.env.GROQ_BASE_URL || DEFAULT_GROQ_BASE_URL)
    .trim()
    .replace(/\/+$/, '');

  return {
    apiKey,
    model,
    candidateModels,
    baseUrl,
    isConfigured: Boolean(apiKey),
  };
}

export function classifyGroqApiError(error) {
  const message = String(error?.message || error || 'Unknown Groq error');
  const status = error?.status || error?.statusCode;

  if (error?.code === 'GROQ_NOT_CONFIGURED' || message.includes('GROQ_API_KEY')) {
    return {
      code: 'NOT_CONFIGURED',
      status: 503,
      retryableFallback: true,
      userMessage: 'Groq API key (GROQ_API_KEY) is not configured.',
    };
  }
  if (
    /fetch failed|ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EAI_AGAIN|network|offline|socket/i.test(
      message
    )
  ) {
    return {
      code: 'NETWORK_OFFLINE',
      status: 503,
      retryableFallback: true,
      userMessage: 'Cannot reach Groq online (network offline or unreachable).',
    };
  }
  if (status === 429 || /rate limit|quota|429|too many requests/i.test(message)) {
    return {
      code: 'RATE_LIMITED',
      status: 429,
      retryableFallback: true,
      userMessage: 'Groq rate limit reached.',
    };
  }
  if (status === 401 || status === 403 || /invalid.*api.*key|unauthorized|permission/i.test(message)) {
    return {
      code: 'AUTH_ERROR',
      status: 401,
      retryableFallback: true,
      userMessage: 'Groq API key was rejected. Check GROQ_API_KEY.',
    };
  }
  if (status === 404 || /model.*not found|does not exist/i.test(message)) {
    return {
      code: 'MODEL_UNAVAILABLE',
      status: 503,
      retryableFallback: true,
      userMessage: 'Configured Groq model is unavailable. Check GROQ_MODEL.',
    };
  }
  if (error?.name === 'AbortError' || /timeout|aborted/i.test(message)) {
    return {
      code: 'TIMEOUT',
      status: 504,
      retryableFallback: true,
      userMessage: 'Groq timed out.',
    };
  }

  return {
    code: 'GROQ_ERROR',
    status: 502,
    retryableFallback: true,
    userMessage: 'Unable to reach Groq right now.',
  };
}

function toOpenAiMessages(messages) {
  const out = [];
  for (const msg of messages) {
    if (!msg) continue;
    if (msg.role === 'tool') {
      out.push({
        role: 'tool',
        tool_call_id: msg.tool_call_id || msg.name || 'tool_call',
        content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content ?? {}),
      });
      continue;
    }

    if (msg.role === 'assistant' && Array.isArray(msg.tool_calls) && msg.tool_calls.length > 0) {
      out.push({
        role: 'assistant',
        content: msg.content || null,
        tool_calls: msg.tool_calls.map((tc) => ({
          id: tc.id,
          type: 'function',
          function: {
            name: tc.name,
            arguments:
              typeof tc.arguments === 'string'
                ? tc.arguments
                : JSON.stringify(tc.arguments && typeof tc.arguments === 'object' ? tc.arguments : {}),
          },
        })),
      });
      continue;
    }

    if (msg.content) {
      out.push({
        role: msg.role === 'assistant' ? 'assistant' : msg.role === 'system' ? 'system' : 'user',
        content: String(msg.content),
      });
    }
  }
  return out;
}

function toOpenAiTools(declarations) {
  if (!Array.isArray(declarations) || declarations.length === 0) return undefined;
  return declarations.map((decl) => ({
    type: 'function',
    function: {
      name: decl.name,
      description: decl.description,
      parameters: decl.parameters,
    },
  }));
}

function cleanToolName(rawName) {
  return String(rawName || '')
    .replace(/^(?:None|functions|default_api)\./i, '')
    .trim();
}

function parseToolArgs(rawArgs) {
  if (!rawArgs) return {};
  if (typeof rawArgs === 'object' && !Array.isArray(rawArgs)) return rawArgs;
  if (typeof rawArgs === 'string') {
    try {
      const parsed = JSON.parse(rawArgs);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

function stripThinkTags(text) {
  return String(text || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

function parseCooldownMs(headers, errMsg = '') {
  const retryAfter = Number(headers?.get?.('retry-after'));
  if (Number.isFinite(retryAfter) && retryAfter > 0) {
    return Math.min(60000, Math.max(2000, retryAfter * 1000));
  }
  const match = String(errMsg).match(/try again in\s+(\d+(?:\.\d+)?)\s*(ms|s)/i);
  if (match) {
    const val = Number(match[1]);
    return match[2].toLowerCase() === 'ms' ? Math.max(2000, val) : Math.min(60000, val * 1000);
  }
  return 15000;
}

async function callSingleGroqModel(
  { apiKey, baseUrl, targetModel, messages, temperature, maxTokens, tools, responseSchema },
  timeoutMs
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const isGptOss = /gpt-oss/i.test(targetModel);

  const payload = {
    model: targetModel,
    messages: toOpenAiMessages(messages),
    temperature,
    stream: false,
  };

  if (isGptOss) {
    payload.reasoning_effort = 'low';
  }
  if (typeof maxTokens === 'number') {
    payload.max_tokens = isGptOss ? Math.max(maxTokens, 260) : maxTokens;
  }
  const openAiTools = toOpenAiTools(tools);
  if (openAiTools) {
    payload.tools = openAiTools;
    payload.tool_choice = 'auto';
  }
  if (responseSchema && !isGptOss) {
    payload.response_format = { type: 'json_object' };
  }

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const errMsg =
        data?.error?.message ||
        (typeof data?.error === 'string' ? data.error : null) ||
        data?.message ||
        `Groq API request failed with status ${response.status}`;
      const err = new Error(errMsg);
      err.status = response.status;
      err.code = data?.code || data?.error?.code;
      if (response.status === 429) {
        modelCooldownUntil.set(
          targetModel,
          Date.now() + parseCooldownMs(response.headers, errMsg)
        );
      }
      throw err;
    }

    const msg = data?.choices?.[0]?.message || {};
    const rawToolCalls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
    const toolCalls = rawToolCalls.map((tc, idx) => ({
      id: tc?.id || `groq-call-${Date.now()}-${idx}`,
      name: cleanToolName(tc?.function?.name),
      arguments: parseToolArgs(tc?.function?.arguments),
    }));

    return {
      provider: 'groq',
      model: data?.model || targetModel,
      content: stripThinkTags(msg.content || ''),
      toolCalls,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function generateGroqChatCompletion(
  {
    model,
    messages,
    temperature = 0.7,
    maxTokens,
    tools,
    responseSchema,
  },
  timeoutMs = REQUEST_TIMEOUT_MS
) {
  const { apiKey, candidateModels, baseUrl, isConfigured } = getGroqConfig();
  if (!isConfigured) {
    const err = new Error('GROQ_API_KEY is not configured on the server.');
    err.code = 'GROQ_NOT_CONFIGURED';
    throw err;
  }

  const ordered = model
    ? Array.from(new Set([model, ...candidateModels]))
    : candidateModels;
  const now = Date.now();
  const readyModels = ordered.filter((m) => (modelCooldownUntil.get(m) || 0) <= now);
  const attempts = readyModels.length > 0 ? readyModels : ordered;

  let lastErr = null;
  for (const targetModel of attempts) {
    try {
      return await callSingleGroqModel(
        {
          apiKey,
          baseUrl,
          targetModel,
          messages,
          temperature,
          maxTokens,
          tools,
          responseSchema,
        },
        timeoutMs
      );
    } catch (err) {
      lastErr = err;
      // Rotate to next Groq model only on 429 rate-limit or 404 model unavailability
      if (err?.status === 429 || err?.status === 404) {
        continue;
      }
      throw err;
    }
  }

  throw lastErr;
}
