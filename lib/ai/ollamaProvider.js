const DEFAULT_OLLAMA_BASE_URL = 'http://127.0.0.1:11434';
const DEFAULT_OLLAMA_MODEL = 'qwen3.5:4b';
const REQUEST_TIMEOUT_MS = 120000;
const EMBEDDING_DIM = 768;

function assertServer() {
  if (typeof window !== 'undefined') {
    throw new Error('Ollama client must only be initialized on the server.');
  }
}

export function getOllamaConfig() {
  assertServer();
  const baseUrl = (process.env.OLLAMA_BASE_URL || DEFAULT_OLLAMA_BASE_URL)
    .trim()
    .replace(/\/+$/, '');
  const model = (process.env.OLLAMA_MODEL || DEFAULT_OLLAMA_MODEL).trim() || DEFAULT_OLLAMA_MODEL;
  const embeddingModel = (process.env.OLLAMA_EMBEDDING_MODEL || '').trim();
  const think = process.env.OLLAMA_THINK === 'true';
  const numCtx = Math.max(2048, Number(process.env.OLLAMA_NUM_CTX) || 4096);
  const keepAlive = (process.env.OLLAMA_KEEP_ALIVE || '30m').trim() || '30m';

  return {
    baseUrl,
    model,
    embeddingModel,
    think,
    numCtx,
    keepAlive,
  };
}

export function classifyOllamaError(error, model = getOllamaConfig().model) {
  const message = String(error?.message || error || 'Unknown Ollama error');
  const status = error?.status || error?.statusCode;

  if (
    /fetch failed|ECONNREFUSED|ECONNRESET|ENOTFOUND|network|connect/i.test(message) ||
    error?.code === 'OLLAMA_UNREACHABLE'
  ) {
    return {
      code: 'OLLAMA_UNREACHABLE',
      status: 503,
      userMessage: 'Local Ollama server is not running. Start Ollama and try again.',
    };
  }
  if (status === 404 || /model.*not found|pull/i.test(message)) {
    return {
      code: 'OLLAMA_MODEL_MISSING',
      status: 503,
      userMessage: `Local Ollama model "${model}" is not installed. Run "ollama pull ${model}".`,
    };
  }
  if (error?.name === 'AbortError' || /timeout|aborted/i.test(message)) {
    return {
      code: 'TIMEOUT',
      status: 504,
      userMessage: `Local Ollama (${model}) took too long to respond.`,
    };
  }

  return {
    code: 'OLLAMA_ERROR',
    status: 502,
    userMessage: `Unable to reach local Ollama (${model}).`,
  };
}

export async function checkOllamaHealth({ timeoutMs = 1500 } = {}) {
  const { baseUrl, model } = getOllamaConfig();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${baseUrl}/api/tags`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!response.ok) {
      return {
        reachable: false,
        baseUrl,
        configuredModel: model,
        installedModels: [],
        modelReady: false,
      };
    }

    const data = await response.json().catch(() => ({}));
    const installedModels = Array.isArray(data?.models)
      ? data.models.map((m) => m?.name).filter(Boolean)
      : [];

    const normalizedTarget = model.toLowerCase();
    const modelReady = installedModels.some((name) => {
      const lower = name.toLowerCase();
      return lower === normalizedTarget || lower === `${normalizedTarget}:latest`;
    });

    return {
      reachable: true,
      baseUrl,
      configuredModel: model,
      installedModels,
      modelReady,
    };
  } catch {
    return {
      reachable: false,
      baseUrl,
      configuredModel: model,
      installedModels: [],
      modelReady: false,
    };
  } finally {
    clearTimeout(timer);
  }
}

function toOllamaMessages(messages) {
  const out = [];
  for (const msg of messages) {
    if (!msg) continue;
    if (msg.role === 'tool') {
      out.push({
        role: 'tool',
        tool_name: msg.name || undefined,
        content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content ?? {}),
      });
      continue;
    }

    if (msg.role === 'assistant' && Array.isArray(msg.tool_calls) && msg.tool_calls.length > 0) {
      out.push({
        role: 'assistant',
        content: msg.content || '',
        tool_calls: msg.tool_calls.map((tc) => ({
          type: 'function',
          function: {
            name: tc.name,
            arguments: tc.arguments && typeof tc.arguments === 'object' ? tc.arguments : {},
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

function toOllamaTools(declarations) {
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

export async function generateOllamaChatCompletion(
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
  const { baseUrl, model: defaultModel, think, numCtx, keepAlive } = getOllamaConfig();
  const targetModel = model || defaultModel;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const options = {
    temperature,
    num_ctx: numCtx,
  };
  if (typeof maxTokens === 'number') {
    options.num_predict = maxTokens;
  }

  const payload = {
    model: targetModel,
    messages: toOllamaMessages(messages),
    stream: false,
    think,
    keep_alive: keepAlive,
    options,
  };

  const ollamaTools = toOllamaTools(tools);
  if (ollamaTools) {
    payload.tools = ollamaTools;
  }
  if (responseSchema) {
    payload.format = responseSchema;
  }

  try {
    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const errMsg =
        data?.error || data?.message || `Ollama request failed with status ${response.status}`;
      const err = new Error(errMsg);
      err.status = response.status;
      throw err;
    }

    const msg = data?.message || {};
    const rawToolCalls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];
    const toolCalls = rawToolCalls.map((tc, idx) => ({
      id: tc?.id || `ollama-call-${Date.now()}-${idx}`,
      name: tc?.function?.name || '',
      arguments: parseToolArgs(tc?.function?.arguments),
    }));

    return {
      provider: 'ollama',
      model: data?.model || targetModel,
      content: stripThinkTags(msg.content || ''),
      toolCalls,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function generateOllamaEmbedding(text, { timeoutMs = 5000 } = {}) {
  const { baseUrl, embeddingModel } = getOllamaConfig();
  if (!embeddingModel) return null;

  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${baseUrl}/api/embed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: embeddingModel,
        input: clean.slice(0, 6000),
        dimensions: EMBEDDING_DIM,
      }),
      signal: controller.signal,
    });

    if (!response.ok) return null;
    const data = await response.json().catch(() => null);
    const values = data?.embeddings?.[0];
    if (!Array.isArray(values) || values.length !== EMBEDDING_DIM) {
      return null;
    }
    return values;
  } catch (err) {
    console.warn('Ollama embedding skipped:', err?.message || err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}
