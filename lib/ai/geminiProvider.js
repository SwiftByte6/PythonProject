import { GoogleGenAI, createPartFromFunctionResponse } from '@google/genai';

const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';
const DEFAULT_GEMINI_EMBEDDING_MODEL = 'text-embedding-004';
const REQUEST_TIMEOUT_MS = 25000;
const EMBEDDING_DIM = 768;

function assertServer() {
  if (typeof window !== 'undefined') {
    throw new Error('Gemini client must only be initialized on the server.');
  }
}

export function getGeminiConfig() {
  assertServer();
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  const model =
    (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL;
  const embeddingModel =
    (process.env.GEMINI_EMBEDDING_MODEL || DEFAULT_GEMINI_EMBEDDING_MODEL).trim() ||
    DEFAULT_GEMINI_EMBEDDING_MODEL;

  return {
    apiKey,
    model,
    embeddingModel,
    isConfigured: Boolean(apiKey),
  };
}

export function createGeminiClient() {
  const config = getGeminiConfig();
  if (!config.isConfigured) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    err.code = 'GEMINI_NOT_CONFIGURED';
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey: config.apiKey });
  return {
    ai,
    model: config.model,
    embeddingModel: config.embeddingModel,
  };
}

export function classifyGeminiError(error) {
  const message = String(error?.message || error || 'Unknown Gemini error');
  const status = error?.status || error?.statusCode;

  if (error?.code === 'GEMINI_NOT_CONFIGURED' || message.includes('GEMINI_API_KEY')) {
    return {
      code: 'NOT_CONFIGURED',
      status: 503,
      retryableOffline: true,
      userMessage: 'Gemini API key (GEMINI_API_KEY) is not configured.',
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
      retryableOffline: true,
      userMessage: 'Cannot reach Gemini online (network offline or unreachable).',
    };
  }
  if (status === 429 || /rate limit|quota|429|RESOURCE_EXHAUSTED/i.test(message)) {
    return {
      code: 'RATE_LIMITED',
      status: 429,
      retryableOffline: true,
      userMessage: 'Gemini rate limit or quota reached.',
    };
  }
  if (status === 401 || status === 403 || /API_KEY_INVALID|unauthorized|permission/i.test(message)) {
    return {
      code: 'AUTH_ERROR',
      status: 401,
      retryableOffline: false,
      userMessage: 'Gemini API key was rejected. Check GEMINI_API_KEY.',
    };
  }
  if (status === 404 || /model.*not found|NOT_FOUND/i.test(message)) {
    return {
      code: 'MODEL_UNAVAILABLE',
      status: 503,
      retryableOffline: true,
      userMessage: 'Configured Gemini model is unavailable. Check GEMINI_MODEL.',
    };
  }
  if (error?.name === 'AbortError' || /timeout|aborted/i.test(message)) {
    return {
      code: 'TIMEOUT',
      status: 504,
      retryableOffline: true,
      userMessage: 'Gemini timed out.',
    };
  }

  return {
    code: 'GEMINI_ERROR',
    status: 502,
    retryableOffline: true,
    userMessage: 'Unable to reach Gemini right now.',
  };
}

function buildGeminiPayload(messages) {
  const systemParts = [];
  const contents = [];
  let pendingToolParts = [];

  const flushToolParts = () => {
    if (pendingToolParts.length > 0) {
      contents.push({
        role: 'user',
        parts: pendingToolParts,
      });
      pendingToolParts = [];
    }
  };

  for (const msg of messages) {
    if (!msg) continue;
    if (msg.role === 'system') {
      if (msg.content) systemParts.push(String(msg.content));
      continue;
    }

    if (msg.role === 'tool') {
      let responseObj = {};
      try {
        const parsed = typeof msg.content === 'string' ? JSON.parse(msg.content) : msg.content;
        responseObj =
          parsed && typeof parsed === 'object' && !Array.isArray(parsed)
            ? parsed
            : { output: parsed };
      } catch {
        responseObj = { output: String(msg.content || '') };
      }

      pendingToolParts.push(
        createPartFromFunctionResponse(
          msg.tool_call_id || msg.name || 'tool_call',
          msg.name || 'tool',
          responseObj
        )
      );
      continue;
    }

    flushToolParts();

    if (msg.role === 'assistant') {
      if (Array.isArray(msg._geminiParts) && msg._geminiParts.length > 0) {
        contents.push({
          role: 'model',
          parts: msg._geminiParts,
        });
        continue;
      }

      const parts = [];
      if (msg.content) {
        parts.push({ text: String(msg.content) });
      }
      if (Array.isArray(msg.tool_calls)) {
        for (const call of msg.tool_calls) {
          parts.push({
            functionCall: {
              id: call.id,
              name: call.name,
              args: call.arguments && typeof call.arguments === 'object' ? call.arguments : {},
            },
          });
        }
      }
      if (parts.length > 0) {
        contents.push({ role: 'model', parts });
      }
      continue;
    }

    if (msg.content) {
      contents.push({
        role: 'user',
        parts: [{ text: String(msg.content) }],
      });
    }
  }

  flushToolParts();

  return {
    systemInstruction: systemParts.length > 0 ? systemParts.join('\n\n') : undefined,
    contents,
  };
}

function toGeminiTools(declarations) {
  if (!Array.isArray(declarations) || declarations.length === 0) return undefined;
  return [
    {
      functionDeclarations: declarations.map((decl) => ({
        name: decl.name,
        description: decl.description,
        parametersJsonSchema: decl.parameters,
      })),
    },
  ];
}

export async function generateGeminiChatCompletion(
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
  const { ai, model: defaultModel } = createGeminiClient();
  const targetModel = model || defaultModel;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const { systemInstruction, contents } = buildGeminiPayload(messages);
  const config = {
    temperature,
    abortSignal: controller.signal,
  };

  if (systemInstruction) {
    config.systemInstruction = systemInstruction;
  }
  if (typeof maxTokens === 'number') {
    config.maxOutputTokens = maxTokens;
  }
  const geminiTools = toGeminiTools(tools);
  if (geminiTools) {
    config.tools = geminiTools;
  }
  if (responseSchema) {
    config.responseMimeType = 'application/json';
    config.responseJsonSchema = responseSchema;
  }

  try {
    const response = await ai.models.generateContent({
      model: targetModel,
      contents,
      config,
    });

    const rawParts = response?.candidates?.[0]?.content?.parts || [];
    const rawCalls = response?.functionCalls || [];
    const toolCalls = rawCalls.map((fc, idx) => ({
      id: fc.id || `gemini-call-${Date.now()}-${idx}`,
      name: fc.name,
      arguments: fc.args && typeof fc.args === 'object' ? fc.args : {},
    }));

    return {
      provider: 'gemini',
      model: targetModel,
      content: response?.text || '',
      toolCalls,
      _geminiParts: rawParts,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function generateGeminiEmbedding(text, { timeoutMs = 6000 } = {}) {
  const config = getGeminiConfig();
  if (!config.isConfigured) return null;

  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return null;

  const { ai, embeddingModel } = createGeminiClient();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await ai.models.embedContent({
      model: embeddingModel,
      contents: clean.slice(0, 6000),
      config: {
        outputDimensionality: EMBEDDING_DIM,
        abortSignal: controller.signal,
      },
    });

    const values = response?.embeddings?.[0]?.values;
    if (!Array.isArray(values) || values.length !== EMBEDDING_DIM) {
      return null;
    }
    return values;
  } catch (err) {
    console.warn('Gemini embedding skipped:', err?.message || err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
