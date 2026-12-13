export const COMPANION_RESPONSE_SCHEMA = {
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
            requiresConfirmation: { anyOf: [{ type: 'boolean' }, { type: 'null' }] },
            taskId: { anyOf: [{ type: 'string' }, { type: 'null' }] },
            taskTitle: { anyOf: [{ type: 'string' }, { type: 'null' }] },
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

// Lightweight schema for local Ollama models: safeParseCompanionResponse auto-populates
// speaking=true and speechText=reply, saving ~35 generated tokens (~6s on CPU) per turn.
export const COMPANION_FAST_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string' },
    emotion: COMPANION_RESPONSE_SCHEMA.properties.emotion,
    intensity: { type: 'number' },
    gesture: COMPANION_RESPONSE_SCHEMA.properties.gesture,
    voiceStyle: COMPANION_RESPONSE_SCHEMA.properties.voiceStyle,
    action: COMPANION_RESPONSE_SCHEMA.properties.action,
  },
  required: ['reply', 'emotion', 'intensity', 'gesture', 'voiceStyle', 'action'],
  additionalProperties: false,
};

export const MEMORY_EXTRACT_JSON_SCHEMA = {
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
