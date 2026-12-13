const DEFAULT_BASE_URL = 'https://api.x.ai/v1';
const DEFAULT_MODEL = 'grok-4.20-non-reasoning';
const REQUEST_TIMEOUT_MS = 25000;

export function getGrokConfig() {
  if (typeof window !== 'undefined') {
    throw new Error('Grok client must only be initialized on the server.');
  }

  const apiKey = (process.env.XAI_API_KEY || process.env.GROK_API_KEY || '').trim();
  const model =
    (process.env.XAI_MODEL || process.env.GROK_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
  const baseUrl = (process.env.XAI_BASE_URL || DEFAULT_BASE_URL).trim().replace(/\/+$/, '');

  return {
    apiKey,
    model,
    baseUrl,
    isConfigured: Boolean(apiKey),
  };
}

export function createGrokClient() {
  const { apiKey, model, baseUrl, isConfigured } = getGrokConfig();
  if (!isConfigured) {
    const err = new Error('XAI_API_KEY is not configured on the server.');
    err.code = 'GROK_NOT_CONFIGURED';
    throw err;
  }

  return {
    ai: { apiKey, baseUrl },
    model,
  };
}

export function classifyGrokError(error) {
  const message = String(error?.message || error || 'Unknown Grok error');
  const status = error?.status || error?.statusCode;

  if (error?.code === 'GROK_NOT_CONFIGURED' || message.includes('XAI_API_KEY')) {
    return {
      code: 'NOT_CONFIGURED',
      status: 503,
      userMessage: 'Grok (xAI) API key is not configured yet.',
    };
  }
  if (status === 429 || /rate limit|quota|429|too many requests/i.test(message)) {
    return {
      code: 'RATE_LIMITED',
      status: 429,
      userMessage: 'Grok rate limit reached. Please wait a moment and try again.',
    };
  }
  if (
    status === 403 &&
    /credits|licenses|permission-denied/i.test(message)
  ) {
    return {
      code: 'NO_CREDITS',
      status: 403,
      userMessage: 'Your xAI team does not have active credits or licenses yet. Add credits at console.x.ai.',
    };
  }
  if (status === 401 || status === 403 || /invalid.*api.*key|unauthorized|permission/i.test(message)) {
    return {
      code: 'AUTH_ERROR',
      status: 401,
      userMessage: 'Grok API key was rejected. Check XAI_API_KEY in your environment.',
    };
  }
  if (status === 404 || /model.*not found|does not exist/i.test(message)) {
    return {
      code: 'MODEL_UNAVAILABLE',
      status: 503,
      userMessage: 'Configured Grok model is unavailable. Check XAI_MODEL.',
    };
  }
  if (error?.name === 'AbortError' || /timeout|ETIMEDOUT/i.test(message)) {
    return {
      code: 'TIMEOUT',
      status: 504,
      userMessage: 'Grok took too long to respond. Please try again.',
    };
  }

  return {
    code: 'GROK_ERROR',
    status: 502,
    userMessage: 'Unable to reach Grok right now.',
  };
}

export async function generateChatCompletion(
  ai,
  {
    model,
    messages,
    temperature = 0.7,
    maxTokens,
    tools,
    responseFormat,
  },
  timeoutMs = REQUEST_TIMEOUT_MS
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const payload = {
    model,
    messages,
    temperature,
    stream: false,
  };

  if (typeof maxTokens === 'number') {
    payload.max_tokens = maxTokens;
  }
  if (Array.isArray(tools) && tools.length > 0) {
    payload.tools = tools;
    payload.tool_choice = 'auto';
  }
  if (responseFormat) {
    payload.response_format = responseFormat;
  }

  try {
    const response = await fetch(`${ai.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ai.apiKey}`,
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
        `xAI API request failed with status ${response.status}`;
      const err = new Error(errMsg);
      err.status = response.status;
      err.code = data?.code || data?.error?.code;
      throw err;
    }

    return data;
  } finally {
    clearTimeout(timer);
  }
}

export const COMPANION_GROK_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string' },
    emotion: {
      type: 'string',
      enum: [
        'neutral',
        'happy',
        'excited',
        'sad',
        'angry',
        'annoyed',
        'shy',
        'embarrassed',
        'surprised',
        'worried',
        'sleepy',
        'curious',
      ],
    },
    intensity: { type: 'number' },
    gesture: {
      type: 'string',
      enum: ['idle', 'nod', 'head_tilt', 'bounce', 'shake_head', 'wave'],
    },
    speaking: { type: 'boolean' },
    voiceStyle: {
      type: 'string',
      enum: ['calm', 'cheerful', 'playful', 'concerned', 'serious', 'gentle'],
    },
    speechText: { type: 'string' },
    action: {
      anyOf: [
        { type: 'null' },
        {
          type: 'object',
          properties: {
            type: { type: 'string' },
            summary: { type: 'string' },
            requiresConfirmation: { type: ['boolean', 'null'] },
            taskId: { type: ['string', 'null'] },
            taskTitle: { type: ['string', 'null'] },
          },
          required: ['type', 'summary'],
          additionalProperties: false,
        },
      ],
    },
  },
  required: [
    'reply',
    'emotion',
    'intensity',
    'gesture',
    'speaking',
    'voiceStyle',
    'speechText',
    'action',
  ],
  additionalProperties: false,
};

export const MEMORY_GROK_SCHEMA = {
  type: 'object',
  properties: {
    memories: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          memory_type: {
            type: 'string',
            enum: ['profile', 'episodic'],
          },
          category: {
            type: 'string',
            enum: [
              'goal',
              'preference',
              'project',
              'personal_event',
              'commitment',
              'recurring_context',
              'other',
            ],
          },
          content: { type: 'string' },
          importance: { type: 'integer' },
          confidence: { type: 'number' },
        },
        required: ['memory_type', 'category', 'content', 'importance', 'confidence'],
        additionalProperties: false,
      },
    },
  },
  required: ['memories'],
  additionalProperties: false,
};
