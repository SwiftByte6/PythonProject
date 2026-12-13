import { z } from 'zod';

export const SUPPORTED_EMOTIONS = [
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
];

export const SUPPORTED_GESTURES = [
  'idle',
  'nod',
  'head_tilt',
  'bounce',
  'shake_head',
  'wave',
];

export const SUPPORTED_VOICE_STYLES = [
  'calm',
  'cheerful',
  'playful',
  'concerned',
  'serious',
  'gentle',
];

export const MEMORY_TYPES = ['profile', 'episodic'];

export const MEMORY_CATEGORIES = [
  'goal',
  'preference',
  'project',
  'personal_event',
  'commitment',
  'recurring_context',
  'other',
];

export const LEGACY_SAFE_MEMORY_CATEGORIES = [
  ...MEMORY_CATEGORIES,
  'plan',
  'struggle',
  'general',
];

export const CompanionActionSchema = z.object({
  type: z.string().min(1).max(60),
  summary: z.string().min(1).max(300),
  requiresConfirmation: z.boolean().optional(),
  taskId: z.string().optional(),
  taskTitle: z.string().optional(),
  memoryId: z.string().optional(),
});

export const CompanionResponseSchema = z.object({
  reply: z.string().min(1).max(1600),
  emotion: z.enum(SUPPORTED_EMOTIONS),
  intensity: z.number().min(0).max(1),
  gesture: z.enum(SUPPORTED_GESTURES),
  speaking: z.boolean(),
  speak: z.boolean().optional(),
  voiceStyle: z.enum(SUPPORTED_VOICE_STYLES),
  speechText: z.string().min(1).max(1600),
  action: CompanionActionSchema.nullable().default(null),
});

export const ChatRequestSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  conversationId: z.string().uuid().nullable().optional(),
  localHistory: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .max(20)
    .optional(),
  proactiveHint: z.string().max(300).optional(),
  aiMode: z.enum(['auto', 'online', 'offline']).optional(),
});

export const MemoryExtractSchema = z.object({
  memories: z
    .array(
      z.object({
        memory_type: z.enum(MEMORY_TYPES).default('profile'),
        category: z.enum(MEMORY_CATEGORIES).default('other'),
        content: z.string().trim().min(4).max(280),
        importance: z.number().int().min(1).max(5),
        confidence: z.number().min(0).max(1).default(0.85),
      })
    )
    .max(4),
});

export function extractJsonString(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  let cleaned = rawText.trim();

  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }
  return cleaned;
}

export function buildSafeCompanionResponse(overrides = {}) {
  const reply = String(
    overrides.reply ||
      "Hey, I'm right here with you. Tell me what's on your mind or what we should talk about."
  ).slice(0, 1600);

  const shouldSpeak =
    typeof overrides.speaking === 'boolean'
      ? overrides.speaking
      : typeof overrides.speak === 'boolean'
      ? overrides.speak
      : true;

  return {
    reply,
    emotion: SUPPORTED_EMOTIONS.includes(overrides.emotion) ? overrides.emotion : 'neutral',
    intensity:
      typeof overrides.intensity === 'number'
        ? Math.max(0, Math.min(1, overrides.intensity))
        : 0.65,
    gesture: SUPPORTED_GESTURES.includes(overrides.gesture) ? overrides.gesture : 'idle',
    speaking: shouldSpeak,
    speak: shouldSpeak,
    voiceStyle: SUPPORTED_VOICE_STYLES.includes(overrides.voiceStyle)
      ? overrides.voiceStyle
      : 'calm',
    speechText: String(overrides.speechText || reply).slice(0, 1600),
    action: overrides.action ?? null,
  };
}

export function safeParseCompanionResponse(rawText, defaultAction = null) {
  const jsonStr = extractJsonString(rawText);
  if (!jsonStr) return null;

  try {
    const parsed = JSON.parse(jsonStr);
    if (parsed && typeof parsed === 'object') {
      if (!parsed.speechText && typeof parsed.reply === 'string') {
        parsed.speechText = parsed.reply;
      }
      if (parsed.speaking === undefined) {
        parsed.speaking = typeof parsed.speak === 'boolean' ? parsed.speak : true;
      }
      if (parsed.speak === undefined) {
        parsed.speak = parsed.speaking;
      }
      if (parsed.intensity === undefined) {
        parsed.intensity = 0.75;
      }
      if (parsed.action === undefined) {
        parsed.action = defaultAction;
      }
      if (parsed.action && typeof parsed.action === 'object') {
        for (const optKey of ['requiresConfirmation', 'taskId', 'taskTitle', 'memoryId']) {
          if (parsed.action[optKey] === null) {
            delete parsed.action[optKey];
          }
        }
      }
    }

    const result = CompanionResponseSchema.safeParse(parsed);
    if (result.success) {
      return {
        ...result.data,
        speak: result.data.speaking,
      };
    }
    return null;
  } catch {
    return null;
  }
}
