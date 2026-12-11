import { createGeminiClient } from '@/lib/gemini/client';

const EMBEDDING_MODEL = 'gemini-embedding-001';
const EMBEDDING_DIM = 768;

/**
 * Generates a 768-dimension semantic embedding via Gemini API.
 * Returns null gracefully if Gemini is unconfigured, times out, or fails.
 */
export async function generateTextEmbedding(text, { timeoutMs = 6000 } = {}) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return null;

  try {
    const { ai } = createGeminiClient();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await ai.models.embedContent({
        model: EMBEDDING_MODEL,
        contents: clean.slice(0, 6000),
        config: {
          outputDimensionality: EMBEDDING_DIM,
          abortSignal: controller.signal,
        },
      });
      const values = res?.embeddings?.[0]?.values;
      if (!Array.isArray(values) || values.length !== EMBEDDING_DIM) {
        return null;
      }
      return values;
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    console.warn('Embedding generation skipped:', err?.message || err);
    return null;
  }
}

export function toPgVector(values) {
  if (!Array.isArray(values) || values.length === 0) return null;
  return `[${values.map((v) => (Number.isFinite(v) ? Number(v).toFixed(6) : '0')).join(',')}]`;
}
