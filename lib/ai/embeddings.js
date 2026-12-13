import { generateGeminiEmbedding } from '@/lib/ai/geminiProvider';
import { generateOllamaEmbedding } from '@/lib/ai/ollamaProvider';

/**
 * Generates a 768-dimension semantic embedding:
 * tries Gemini online first, then local Ollama if configured,
 * returning null gracefully so callers can fall back to keyword retrieval.
 */
export async function generateTextEmbedding(text, { timeoutMs = 6000 } = {}) {
  const geminiVec = await generateGeminiEmbedding(text, { timeoutMs });
  if (geminiVec) return geminiVec;

  const ollamaVec = await generateOllamaEmbedding(text, { timeoutMs });
  if (ollamaVec) return ollamaVec;

  return null;
}

export function toPgVector(values) {
  if (!Array.isArray(values) || values.length === 0) return null;
  return `[${values.map((v) => (Number.isFinite(v) ? Number(v).toFixed(6) : '0')).join(',')}]`;
}
