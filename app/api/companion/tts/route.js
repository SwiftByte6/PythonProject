import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticateCompanionRequest } from '@/lib/companion/auth';

const DEFAULT_VOICE_ID = 'o6qTxWUeRyzRYZyUNDVJ';
const DEFAULT_MODEL_ID = 'eleven_flash_v2_5';

export const ELEVENLABS_PRESET_VOICES = [
  { id: 'o6qTxWUeRyzRYZyUNDVJ', name: 'Kia (Custom Voice)', lang: 'en/hi' },
  { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica (Expressive)', lang: 'en-US' },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah (Soft & Warm)', lang: 'en-US' },
  { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel (Calm)', lang: 'en-US' },
  { id: 'pFZP5JQG7iQjIQuC4Bku', name: 'Lily (Warm)', lang: 'en-GB' },
];

const STYLE_VOICE_SETTINGS = {
  calm: { stability: 0.55, similarity_boost: 0.8, style: 0.2 },
  cheerful: { stability: 0.42, similarity_boost: 0.82, style: 0.48 },
  playful: { stability: 0.38, similarity_boost: 0.82, style: 0.55 },
  concerned: { stability: 0.6, similarity_boost: 0.8, style: 0.25 },
  serious: { stability: 0.68, similarity_boost: 0.82, style: 0.15 },
  gentle: { stability: 0.58, similarity_boost: 0.82, style: 0.3 },
};

function getElevenLabsConfig() {
  const apiKey = (process.env.ELEVENLABS_API_KEY || '').trim();
  const voiceId = (process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE_ID).trim() || DEFAULT_VOICE_ID;
  const modelId = (process.env.ELEVENLABS_MODEL_ID || DEFAULT_MODEL_ID).trim() || DEFAULT_MODEL_ID;
  return { apiKey, voiceId, modelId, isConfigured: Boolean(apiKey) };
}

export async function GET(request) {
  const auth = await authenticateCompanionRequest(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { isConfigured, voiceId, modelId } = getElevenLabsConfig();
  return NextResponse.json(
    {
      configured: isConfigured,
      defaultVoiceId: voiceId,
      modelId,
      voices: ELEVENLABS_PRESET_VOICES,
    },
    { status: 200 }
  );
}

export async function POST(request) {
  const auth = await authenticateCompanionRequest(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { apiKey, voiceId: defaultVoiceId, modelId, isConfigured } = getElevenLabsConfig();
  if (!isConfigured) {
    return NextResponse.json(
      { error: 'ElevenLabs API key is not configured on the server.' },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = z
    .object({
      text: z.string().trim().min(1).max(1200),
      voiceId: z.string().trim().min(4).max(80).optional(),
      voiceStyle: z
        .enum(['calm', 'cheerful', 'playful', 'concerned', 'serious', 'gentle'])
        .default('calm'),
      speed: z.number().min(0.7).max(1.2).default(1.0),
    })
    .safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid TTS request payload.' }, { status: 400 });
  }

  const chosenVoiceId = parsed.data.voiceId || defaultVoiceId;
  const styleSettings =
    STYLE_VOICE_SETTINGS[parsed.data.voiceStyle] || STYLE_VOICE_SETTINGS.calm;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);

  try {
    const upstream = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(chosenVoiceId)}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text: parsed.data.text,
          model_id: modelId,
          voice_settings: {
            ...styleSettings,
            use_speaker_boost: true,
            speed: Math.max(0.7, Math.min(1.2, parsed.data.speed)),
          },
        }),
        signal: controller.signal,
      }
    );

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      return NextResponse.json(
        { error: `ElevenLabs error (${upstream.status})`, details: errText.slice(0, 200) },
        { status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502 }
      );
    }

    const audioBuffer = await upstream.arrayBuffer();
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.name === 'AbortError' ? 'ElevenLabs request timed out.' : 'ElevenLabs request failed.' },
      { status: 504 }
    );
  } finally {
    clearTimeout(timeout);
  }
}
