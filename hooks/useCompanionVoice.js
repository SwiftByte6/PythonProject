'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

const VOICE_PREFS_KEY = 'hiyori_voice_prefs_v2';
const DEFAULT_ELEVENLABS_VOICE_ID = 'o6qTxWUeRyzRYZyUNDVJ';

const VOICE_STYLE_PROSODY = {
  calm: { pitch: 1.08, rateMult: 1.0 },
  cheerful: { pitch: 1.18, rateMult: 1.06 },
  playful: { pitch: 1.22, rateMult: 1.08 },
  concerned: { pitch: 1.02, rateMult: 0.94 },
  serious: { pitch: 0.98, rateMult: 0.96 },
  gentle: { pitch: 1.12, rateMult: 0.93 },
};

const FEMALE_VOICE_HINTS = [
  'aria',
  'jenny',
  'samantha',
  'victoria',
  'karen',
  'zira',
  'susan',
  'hazel',
  'libby',
  'sonia',
  'swara',
  'lekha',
  'heera',
  'kalpana',
  'female',
  'google हिन्दी',
  'google us english',
  'natural',
];

function scoreFemaleVoice(voice) {
  const lang = (voice.lang || '').toLowerCase();
  if (!lang.startsWith('en') && !lang.startsWith('hi')) return -100;

  const name = (voice.name || '').toLowerCase();
  let score = lang.startsWith('hi') ? 14 : lang === 'en-in' ? 12 : lang === 'en-us' ? 11 : 8;

  if (/male|david|mark|george|daniel|ryan|guy|alex|hemant|prabhat/i.test(name)) {
    score -= 30;
  }

  for (let i = 0; i < FEMALE_VOICE_HINTS.length; i++) {
    if (name.includes(FEMALE_VOICE_HINTS[i])) {
      score += 25 - Math.min(i, 15);
      break;
    }
  }

  if (voice.localService) score += 2;
  return score;
}

function phonemeOpennessForChar(ch) {
  if (!ch) return 0.05;
  const c = ch.toLowerCase();
  if (/[aoआअओऔ]/.test(c)) return 0.88;
  if (/[eएऐ]/.test(c)) return 0.72;
  if (/[iuइईउऊ]/.test(c)) return 0.52;
  if (/[y]/.test(c)) return 0.45;
  if (/[,;:|।]/.test(c)) return 0.06;
  if (/[.!?]/.test(c)) return 0.02;
  return 0.28;
}

export function useCompanionVoice({ userId, onMouthUpdate } = {}) {
  const [browserSupported, setBrowserSupported] = useState(false);
  const [elevenLabsConfigured, setElevenLabsConfigured] = useState(false);
  const [elevenLabsVoices, setElevenLabsVoices] = useState([]);
  const [browserVoices, setBrowserVoices] = useState([]);
  const [selectedVoiceKey, setSelectedVoiceKey] = useState(
    `elevenlabs:${DEFAULT_ELEVENLABS_VOICE_ID}`
  );
  const [rate, setRate] = useState(1.0);
  const [muted, setMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeProvider, setActiveProvider] = useState('elevenlabs');
  const [voiceError, setVoiceError] = useState('');

  const mouthCbRef = useRef(onMouthUpdate);
  const rafRef = useRef(0);
  const activeTokenRef = useRef(0);
  const lastSpokenRef = useRef({ text: '', time: 0 });
  const fetchAbortRef = useRef(null);
  const audioCtxRef = useRef(null);
  const audioSourceRef = useRef(null);

  const boundaryStateRef = useRef({
    word: '',
    wordStartMs: 0,
    estimatedWordDurationMs: 260,
    sawBoundary: false,
    text: '',
    speechStartMs: 0,
    effectiveRate: 1,
  });

  useEffect(() => {
    mouthCbRef.current = onMouthUpdate;
  }, [onMouthUpdate]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(VOICE_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.muted === 'boolean') setMuted(parsed.muted);
        if (typeof parsed.rate === 'number') {
          setRate(Math.max(0.7, Math.min(1.3, parsed.rate)));
        }
        if (typeof parsed.selectedVoiceKey === 'string' && parsed.selectedVoiceKey) {
          setSelectedVoiceKey(parsed.selectedVoiceKey);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persistPrefs = useCallback(
    (patch) => {
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(
          VOICE_PREFS_KEY,
          JSON.stringify({ muted, rate, selectedVoiceKey, ...patch })
        );
      } catch {
        // Ignore storage errors
      }
    },
    [muted, rate, selectedVoiceKey]
  );

  // Discover ElevenLabs configuration + voices from authenticated server route
  useEffect(() => {
    if (!userId) return undefined;
    let cancelled = false;

    async function loadElevenLabsVoices() {
      try {
        const { data } = await supabase.auth.getSession();
        const token = data?.session?.access_token;
        if (!token) return;

        const res = await fetch('/api/companion/tts', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || cancelled) return;
        const json = await res.json();
        if (cancelled) return;

        setElevenLabsConfigured(Boolean(json.configured));
        const presets = Array.isArray(json.voices) ? json.voices : [];
        setElevenLabsVoices(presets);

        if (json.configured && json.defaultVoiceId) {
          setSelectedVoiceKey((prev) => {
            if (prev?.startsWith('elevenlabs:') || prev?.startsWith('browser:')) {
              return prev;
            }
            return `elevenlabs:${json.defaultVoiceId}`;
          });
        }
      } catch {
        // Keep browser fallback ready
      }
    }

    loadElevenLabsVoices();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Discover Browser SpeechSynthesis voices (English + Hindi)
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setBrowserSupported(false);
      return undefined;
    }

    setBrowserSupported(true);

    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices() || [];
      const filtered = all
        .filter((v) => {
          const l = (v.lang || '').toLowerCase();
          return l.startsWith('en') || l.startsWith('hi');
        })
        .sort((a, b) => scoreFemaleVoice(b) - scoreFemaleVoice(a));

      setBrowserVoices(filtered);
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    };
  }, []);

  const voices = useMemo(() => {
    const items = [];
    if (elevenLabsConfigured) {
      elevenLabsVoices.forEach((v) => {
        items.push({
          key: `elevenlabs:${v.id}`,
          label: `ElevenLabs • ${v.name}`,
          lang: v.lang || 'en/hi',
          provider: 'elevenlabs',
        });
      });
    }
    browserVoices.forEach((v) => {
      items.push({
        key: `browser:${v.voiceURI}`,
        label: `Browser • ${v.name} (${v.lang})`,
        lang: v.lang,
        provider: 'browser',
      });
    });
    return items;
  }, [elevenLabsConfigured, elevenLabsVoices, browserVoices]);

  const stopAudioNodes = useCallback(() => {
    if (fetchAbortRef.current) {
      fetchAbortRef.current.abort();
      fetchAbortRef.current = null;
    }
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.onended = null;
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      audioSourceRef.current = null;
    }
  }, []);

  const stopLipSyncLoop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (mouthCbRef.current) {
      mouthCbRef.current(0, false);
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    activeTokenRef.current += 1;
    stopAudioNodes();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
    setIsSpeaking(false);
    stopLipSyncLoop();
  }, [stopAudioNodes, stopLipSyncLoop]);

  const startWaveformLipSync = useCallback(
    (analyser, token) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      const timeData = new Uint8Array(analyser.fftSize);

      const tick = () => {
        if (activeTokenRef.current !== token) {
          stopLipSyncLoop();
          return;
        }

        analyser.getByteTimeDomainData(timeData);
        let sumSq = 0;
        for (let i = 0; i < timeData.length; i++) {
          const sample = (timeData[i] - 128) / 128;
          sumSq += sample * sample;
        }
        const rms = Math.sqrt(sumSq / timeData.length);
        // Gate ambient noise floor and map vocal RMS smoothly to [0..1]
        const gated = Math.max(0, rms - 0.012);
        const mouthOpen = Math.min(1, Math.pow(gated * 5.2, 0.82));

        if (mouthCbRef.current) {
          mouthCbRef.current(mouthOpen, true);
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [stopLipSyncLoop]
  );

  const startBrowserLipSyncLoop = useCallback(
    (token) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);

      const tick = (now) => {
        if (activeTokenRef.current !== token) {
          stopLipSyncLoop();
          return;
        }

        const st = boundaryStateRef.current;
        let targetOpen = 0.25;

        if (st.sawBoundary && st.word) {
          const elapsed = Math.max(0, now - st.wordStartMs);
          const progress = Math.min(1, elapsed / Math.max(120, st.estimatedWordDurationMs));
          const charIdx = Math.min(st.word.length - 1, Math.floor(progress * st.word.length));
          const baseOpen = phonemeOpennessForChar(st.word[charIdx]);
          const envelope = progress > 0.85 ? (1 - progress) / 0.15 : 1;
          targetOpen = Math.max(0.06, baseOpen * envelope);
        } else if (st.text) {
          const charsPerMs = (14.5 * st.effectiveRate) / 1000;
          const charPos = Math.floor((now - st.speechStartMs) * charsPerMs);
          const safeIdx = Math.min(st.text.length - 1, Math.max(0, charPos));
          const ch = st.text[safeIdx];
          const nextCh = st.text[Math.min(st.text.length - 1, safeIdx + 1)];
          targetOpen = (phonemeOpennessForChar(ch) + phonemeOpennessForChar(nextCh)) / 2;
        }

        if (mouthCbRef.current) {
          mouthCbRef.current(targetOpen, true);
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [stopLipSyncLoop]
  );

  const speakWithBrowserFallback = useCallback(
    (cleanText, { voiceStyle, browserVoiceURI, token, onEnd }) => {
      if (!browserSupported || typeof window === 'undefined') {
        setIsSpeaking(false);
        stopLipSyncLoop();
        if (onEnd) onEnd();
        return false;
      }

      setActiveProvider('browser');
      const utterance = new SpeechSynthesisUtterance(cleanText);
      const hasDevanagari = /[\u0900-\u097F]/.test(cleanText);
      const chosen =
        (browserVoiceURI && browserVoices.find((v) => v.voiceURI === browserVoiceURI)) ||
        (hasDevanagari && browserVoices.find((v) => (v.lang || '').toLowerCase().startsWith('hi'))) ||
        browserVoices[0];

      if (chosen) {
        utterance.voice = chosen;
        utterance.lang = chosen.lang || (hasDevanagari ? 'hi-IN' : 'en-US');
      } else {
        utterance.lang = hasDevanagari ? 'hi-IN' : 'en-US';
      }

      const prosody = VOICE_STYLE_PROSODY[voiceStyle] || VOICE_STYLE_PROSODY.calm;
      const effectiveRate = Math.max(0.7, Math.min(1.5, rate * prosody.rateMult));
      utterance.rate = effectiveRate;
      utterance.pitch = prosody.pitch;

      boundaryStateRef.current = {
        word: '',
        wordStartMs: performance.now(),
        estimatedWordDurationMs: 260,
        sawBoundary: false,
        text: cleanText,
        speechStartMs: performance.now(),
        effectiveRate,
      };

      utterance.onstart = () => {
        if (activeTokenRef.current !== token) return;
        boundaryStateRef.current.speechStartMs = performance.now();
        setIsSpeaking(true);
        startBrowserLipSyncLoop(token);
      };

      utterance.onboundary = (event) => {
        if (activeTokenRef.current !== token) return;
        if (typeof event.charIndex === 'number') {
          const rest = cleanText.slice(event.charIndex);
          const match = rest.match(/^[^\s]+/);
          const word = match ? match[0] : '';
          if (word) {
            boundaryStateRef.current.sawBoundary = true;
            boundaryStateRef.current.word = word;
            boundaryStateRef.current.wordStartMs = performance.now();
            boundaryStateRef.current.estimatedWordDurationMs = Math.max(
              140,
              (word.length * 68) / effectiveRate
            );
          }
        }
      };

      utterance.onend = () => {
        if (activeTokenRef.current !== token) return;
        setIsSpeaking(false);
        stopLipSyncLoop();
        if (onEnd) onEnd();
      };

      utterance.onerror = (event) => {
        if (activeTokenRef.current !== token) return;
        if (event?.error !== 'canceled' && event?.error !== 'interrupted') {
          setVoiceError(`Voice playback error: ${event?.error || 'unknown'}`);
        }
        setIsSpeaking(false);
        stopLipSyncLoop();
        if (onEnd) onEnd();
      };

      window.speechSynthesis.speak(utterance);
      return true;
    },
    [browserSupported, browserVoices, rate, startBrowserLipSyncLoop, stopLipSyncLoop]
  );

  const speak = useCallback(
    async (rawText, options = {}) => {
      const { voiceStyle = 'calm', force = false, onEnd } = options;
      const cleanText = String(rawText || '')
        .replace(/[*_`#]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      if (!cleanText || muted || typeof window === 'undefined') {
        if (onEnd) onEnd();
        return false;
      }

      const now = Date.now();
      if (
        !force &&
        lastSpokenRef.current.text === cleanText &&
        now - lastSpokenRef.current.time < 900
      ) {
        return false;
      }
      lastSpokenRef.current = { text: cleanText, time: now };

      setVoiceError('');
      stopSpeaking();

      const token = activeTokenRef.current + 1;
      activeTokenRef.current = token;

      const useBrowserOnly = selectedVoiceKey.startsWith('browser:');
      if (!useBrowserOnly && elevenLabsConfigured) {
        const chosenVoiceId = selectedVoiceKey.startsWith('elevenlabs:')
          ? selectedVoiceKey.slice('elevenlabs:'.length)
          : DEFAULT_ELEVENLABS_VOICE_ID;

        const abortController = new AbortController();
        fetchAbortRef.current = abortController;

        try {
          setActiveProvider('elevenlabs');
          const { data: sessionData } = await supabase.auth.getSession();
          const accessToken = sessionData?.session?.access_token;
          if (!accessToken) {
            throw new Error('Authentication required for neural voice');
          }

          const res = await fetch('/api/companion/tts', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              text: cleanText,
              voiceId: chosenVoiceId,
              voiceStyle,
              speed: Math.max(0.7, Math.min(1.2, rate)),
            }),
            signal: abortController.signal,
          });

          if (!res.ok) {
            throw new Error(`TTS returned ${res.status}`);
          }

          const arrayBuffer = await res.arrayBuffer();
          if (activeTokenRef.current !== token) return false;

          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) {
            throw new Error('Web Audio API unavailable');
          }
          if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
            audioCtxRef.current = new AudioCtx();
          }
          if (audioCtxRef.current.state === 'suspended') {
            await audioCtxRef.current.resume();
          }

          const audioBuffer = await audioCtxRef.current.decodeAudioData(arrayBuffer.slice(0));
          if (activeTokenRef.current !== token) return false;

          const source = audioCtxRef.current.createBufferSource();
          source.buffer = audioBuffer;

          const analyser = audioCtxRef.current.createAnalyser();
          analyser.fftSize = 512;
          analyser.smoothingTimeConstant = 0.55;

          source.connect(analyser);
          analyser.connect(audioCtxRef.current.destination);
          audioSourceRef.current = source;

          source.onended = () => {
            if (activeTokenRef.current !== token) return;
            audioSourceRef.current = null;
            setIsSpeaking(false);
            stopLipSyncLoop();
            if (onEnd) onEnd();
          };

          setIsSpeaking(true);
          startWaveformLipSync(analyser, token);
          source.start(0);
          return true;
        } catch (err) {
          if (err?.name === 'AbortError' || activeTokenRef.current !== token) {
            return false;
          }
          console.warn('ElevenLabs TTS failed, falling back to browser SpeechSynthesis:', err?.message);
        } finally {
          if (fetchAbortRef.current === abortController) {
            fetchAbortRef.current = null;
          }
        }
      }

      const browserURI = selectedVoiceKey.startsWith('browser:')
        ? selectedVoiceKey.slice('browser:'.length)
        : '';

      return speakWithBrowserFallback(cleanText, {
        voiceStyle,
        browserVoiceURI: browserURI,
        token,
        onEnd,
      });
    },
    [
      muted,
      selectedVoiceKey,
      elevenLabsConfigured,
      rate,
      stopSpeaking,
      stopLipSyncLoop,
      startWaveformLipSync,
      speakWithBrowserFallback,
    ]
  );

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      if (next) stopSpeaking();
      persistPrefs({ muted: next });
      return next;
    });
  }, [stopSpeaking, persistPrefs]);

  const updateRate = useCallback(
    (nextRate) => {
      const clamped = Math.max(0.7, Math.min(1.2, Number(nextRate) || 1));
      setRate(clamped);
      persistPrefs({ rate: clamped });
    },
    [persistPrefs]
  );

  const updateVoiceKey = useCallback(
    (key) => {
      setSelectedVoiceKey(key);
      persistPrefs({ selectedVoiceKey: key });
    },
    [persistPrefs]
  );

  const testVoice = useCallback(() => {
    return speak("अरे! मैं किया हूँ। चलो आज का दिन मज़ेदार बनाते हैं!", {
      voiceStyle: 'cheerful',
      force: true,
    });
  }, [speak]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopSpeaking]);

  return {
    supported: elevenLabsConfigured || browserSupported,
    elevenLabsConfigured,
    activeProvider,
    voices,
    selectedVoiceURI: selectedVoiceKey,
    setSelectedVoiceURI: updateVoiceKey,
    rate,
    setRate: updateRate,
    muted,
    toggleMute,
    isSpeaking,
    voiceError,
    speak,
    stopSpeaking,
    testVoice,
  };
}
