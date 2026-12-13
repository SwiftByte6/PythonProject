import {
  classifyGroqApiError,
  generateGroqChatCompletion,
  getGroqConfig,
} from '@/lib/ai/groqProvider';
import {
  classifyGeminiError,
  generateGeminiChatCompletion,
  getGeminiConfig,
} from '@/lib/ai/geminiProvider';
import {
  checkOllamaHealth,
  classifyOllamaError,
  generateOllamaChatCompletion,
  getOllamaConfig,
} from '@/lib/ai/ollamaProvider';

export const AI_MODES = ['auto', 'online', 'offline'];

export function normalizeAiMode(rawMode) {
  const val = String(rawMode || '').trim().toLowerCase();
  if (val === 'online' || val === 'groq' || val === 'gemini') return 'online';
  if (val === 'offline' || val === 'ollama' || val === 'local') return 'offline';
  return 'auto';
}

export function getDefaultAiMode() {
  return normalizeAiMode(process.env.AI_MODE || 'auto');
}

export function createAiSession({ mode } = {}) {
  const resolvedMode = mode ? normalizeAiMode(mode) : getDefaultAiMode();
  const groqCfg = getGroqConfig();
  const geminiCfg = getGeminiConfig();
  const ollamaCfg = getOllamaConfig();

  return {
    mode: resolvedMode,
    activeProvider: null,
    activeModel: null,
    fallbackReason: null,
    groqModel: groqCfg.model,
    groqConfigured: groqCfg.isConfigured,
    geminiModel: geminiCfg.model,
    geminiConfigured: geminiCfg.isConfigured,
    ollamaModel: ollamaCfg.model,
    ollamaBaseUrl: ollamaCfg.baseUrl,
  };
}

export function classifyAiError(error) {
  if (error?.provider === 'ollama') {
    return classifyOllamaError(error, error?.model);
  }
  if (error?.provider === 'groq') {
    return classifyGroqApiError(error);
  }
  if (error?.provider === 'gemini') {
    return classifyGeminiError(error);
  }
  if (/ollama/i.test(String(error?.message || ''))) {
    return classifyOllamaError(error);
  }
  if (/groq/i.test(String(error?.message || ''))) {
    return classifyGroqApiError(error);
  }
  return classifyGeminiError(error);
}

async function callProvider(provider, params, timeoutMs) {
  if (provider === 'ollama') {
    try {
      return await generateOllamaChatCompletion(params, timeoutMs);
    } catch (err) {
      err.provider = 'ollama';
      err.model = params?.model || getOllamaConfig().model;
      throw err;
    }
  }

  if (provider === 'groq') {
    try {
      return await generateGroqChatCompletion(params, timeoutMs);
    } catch (err) {
      err.provider = 'groq';
      err.model = params?.model || getGroqConfig().model;
      throw err;
    }
  }

  try {
    return await generateGeminiChatCompletion(params, timeoutMs);
  } catch (err) {
    err.provider = 'gemini';
    err.model = params?.model || getGeminiConfig().model;
    throw err;
  }
}

export async function generateUnifiedChatCompletion(session, params, timeoutMs) {
  const activeSession = session || createAiSession();

  // Keep follow-up calls in the same turn on whichever provider already started it
  if (activeSession.activeProvider) {
    const modelOverride =
      activeSession.activeProvider === 'ollama'
        ? activeSession.ollamaModel
        : activeSession.activeProvider === 'groq'
        ? activeSession.groqModel
        : activeSession.geminiModel;
    return callProvider(
      activeSession.activeProvider,
      { ...params, model: modelOverride },
      timeoutMs
    );
  }

  if (activeSession.mode === 'offline') {
    const res = await callProvider(
      'ollama',
      { ...params, model: activeSession.ollamaModel },
      timeoutMs
    );
    activeSession.activeProvider = 'ollama';
    activeSession.activeModel = res.model;
    return res;
  }

  const reasons = [];

  // Online chain: Groq (primary fast) -> Gemini (secondary online fallback)
  if (activeSession.groqConfigured) {
    try {
      const res = await callProvider(
        'groq',
        { ...params, model: activeSession.groqModel },
        timeoutMs
      );
      activeSession.activeProvider = 'groq';
      activeSession.activeModel = res.model;
      return res;
    } catch (groqErr) {
      const classified = classifyGroqApiError(groqErr);
      reasons.push(classified.userMessage);
      if (!activeSession.geminiConfigured && activeSession.mode === 'online') {
        throw groqErr;
      }
    }
  }

  if (activeSession.geminiConfigured) {
    try {
      const res = await callProvider(
        'gemini',
        { ...params, model: activeSession.geminiModel },
        timeoutMs
      );
      activeSession.activeProvider = 'gemini';
      activeSession.activeModel = res.model;
      if (reasons.length > 0) {
        activeSession.fallbackReason = `${reasons.join(' ')} Switched to Gemini fallback.`;
      }
      return res;
    } catch (geminiErr) {
      const classified = classifyGeminiError(geminiErr);
      reasons.push(classified.userMessage);
      if (activeSession.mode === 'online') {
        throw geminiErr;
      }
    }
  } else if (activeSession.mode === 'online' && !activeSession.groqConfigured) {
    const err = new Error('Neither GROQ_API_KEY nor GEMINI_API_KEY is configured for online mode.');
    err.provider = 'groq';
    err.code = 'GROQ_NOT_CONFIGURED';
    throw err;
  }

  // Auto mode offline fallback: local Ollama
  activeSession.fallbackReason =
    reasons.length > 0 ? reasons.join(' ') : 'Using local Ollama offline.';
  const ollamaRes = await callProvider(
    'ollama',
    { ...params, model: activeSession.ollamaModel },
    timeoutMs
  );
  activeSession.activeProvider = 'ollama';
  activeSession.activeModel = ollamaRes.model;
  return ollamaRes;
}

export async function getAiStatus() {
  const groqCfg = getGroqConfig();
  const geminiCfg = getGeminiConfig();
  const ollamaHealth = await checkOllamaHealth();

  return {
    defaultMode: getDefaultAiMode(),
    groq: {
      configured: groqCfg.isConfigured,
      model: groqCfg.model,
    },
    gemini: {
      configured: geminiCfg.isConfigured,
      model: geminiCfg.model,
      embeddingModel: geminiCfg.embeddingModel,
    },
    ollama: ollamaHealth,
  };
}
