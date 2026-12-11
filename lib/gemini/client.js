import { GoogleGenAI, Type } from '@google/genai';

const DEFAULT_MODEL = 'gemini-2.5-flash';
const REQUEST_TIMEOUT_MS = 25000;

export function getGeminiConfig() {
  if (typeof window !== 'undefined') {
    throw new Error('Gemini client must only be initialized on the server.');
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL;

  return {
    apiKey,
    model,
    isConfigured: Boolean(apiKey),
  };
}

export function createGeminiClient() {
  const { apiKey, model, isConfigured } = getGeminiConfig();
  if (!isConfigured) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    err.code = 'GEMINI_NOT_CONFIGURED';
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey });
  return { ai, model };
}

export function classifyGeminiError(error) {
  const message = String(error?.message || error || 'Unknown Gemini error');
  const status = error?.status || error?.statusCode;

  if (error?.code === 'GEMINI_NOT_CONFIGURED' || message.includes('GEMINI_API_KEY')) {
    return {
      code: 'NOT_CONFIGURED',
      status: 503,
      userMessage: 'Gemini API key is not configured yet.',
    };
  }
  if (status === 429 || /rate limit|quota|429|RESOURCE_EXHAUSTED/i.test(message)) {
    return {
      code: 'RATE_LIMITED',
      status: 429,
      userMessage: 'Gemini rate limit reached. Please wait a moment and try again.',
    };
  }
  if (status === 401 || status === 403 || /API_KEY_INVALID|permission|unauthorized/i.test(message)) {
    return {
      code: 'AUTH_ERROR',
      status: 401,
      userMessage: 'Gemini API key was rejected. Check GEMINI_API_KEY in your environment.',
    };
  }
  if (status === 404 || /model.*not found|NOT_FOUND/i.test(message)) {
    return {
      code: 'MODEL_UNAVAILABLE',
      status: 503,
      userMessage: 'Configured Gemini model is unavailable. Check GEMINI_MODEL.',
    };
  }
  if (error?.name === 'AbortError' || /timeout|ETIMEDOUT/i.test(message)) {
    return {
      code: 'TIMEOUT',
      status: 504,
      userMessage: 'Gemini took too long to respond. Please try again.',
    };
  }

  return {
    code: 'GEMINI_ERROR',
    status: 502,
    userMessage: 'Unable to reach Gemini right now.',
  };
}

export async function generateWithTimeout(ai, params, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await ai.models.generateContent({
      ...params,
      config: {
        ...(params.config || {}),
        abortSignal: controller.signal,
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

export const COMPANION_GEMINI_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reply: { type: Type.STRING },
    emotion: {
      type: Type.STRING,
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
    intensity: { type: Type.NUMBER },
    gesture: {
      type: Type.STRING,
      enum: ['idle', 'nod', 'head_tilt', 'bounce', 'shake_head', 'wave'],
    },
    speaking: { type: Type.BOOLEAN },
    voiceStyle: {
      type: Type.STRING,
      enum: ['calm', 'cheerful', 'playful', 'concerned', 'serious', 'gentle'],
    },
    speechText: { type: Type.STRING },
    action: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        type: { type: Type.STRING },
        summary: { type: Type.STRING },
        requiresConfirmation: { type: Type.BOOLEAN },
        taskId: { type: Type.STRING },
        taskTitle: { type: Type.STRING },
      },
      required: ['type', 'summary'],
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
  ],
};

export const MEMORY_GEMINI_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    memories: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          memory_type: {
            type: Type.STRING,
            enum: ['profile', 'episodic'],
          },
          category: {
            type: Type.STRING,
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
          content: { type: Type.STRING },
          importance: { type: Type.INTEGER },
          confidence: { type: Type.NUMBER },
        },
        required: ['memory_type', 'category', 'content', 'importance', 'confidence'],
      },
    },
  },
  required: ['memories'],
};
