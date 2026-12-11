'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const MIC_LANG_PREF_KEY = 'hiyori_mic_lang_v1';

export const MIC_LANGUAGE_OPTIONS = [
  { code: 'en-IN', label: 'Hinglish / English (India)' },
  { code: 'hi-IN', label: 'Hindi (India)' },
  { code: 'en-US', label: 'English (US)' },
];

export function useVoiceInput({ onFinalTranscript } = {}) {
  const [supported, setSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [micError, setMicError] = useState('');
  const [lang, setLang] = useState('en-IN');

  const recognitionRef = useRef(null);
  const finalCbRef = useRef(onFinalTranscript);

  useEffect(() => {
    finalCbRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    setSupported(Boolean(SpeechRecognition));

    try {
      const saved = window.localStorage.getItem(MIC_LANG_PREF_KEY);
      if (saved && MIC_LANGUAGE_OPTIONS.some((o) => o.code === saved)) {
        setLang(saved);
      }
    } catch {
      // Ignore storage errors
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const updateLang = useCallback((nextLang) => {
    setLang(nextLang);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(MIC_LANG_PREF_KEY, nextLang);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(() => {
    if (typeof window === 'undefined') return false;
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setMicError('Speech recognition is not supported in this browser. Use text input instead.');
      return false;
    }

    setMicError('');
    setInterimTranscript('');

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = lang;
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      let committedText = '';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        let interim = '';
        let finals = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript || '';
          if (result.isFinal) {
            finals += text;
          } else {
            interim += text;
          }
        }

        if (finals.trim()) {
          committedText = `${committedText} ${finals}`.trim();
        }
        setInterimTranscript(interim.trim() || committedText);
      };

      recognition.onerror = (event) => {
        if (event?.error === 'not-allowed') {
          setMicError('Microphone permission was denied.');
        } else if (event?.error === 'no-speech') {
          setMicError('No speech detected. Try speaking again.');
        } else if (event?.error !== 'aborted') {
          setMicError(`Microphone error: ${event?.error || 'unknown'}`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        const finalText = committedText.trim();
        setInterimTranscript('');
        recognitionRef.current = null;
        if (finalText && finalCbRef.current) {
          finalCbRef.current(finalText);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
      return true;
    } catch (err) {
      setMicError(err?.message || 'Unable to start microphone.');
      setIsListening(false);
      return false;
    }
  }, [lang]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
      return false;
    }
    return startListening();
  }, [isListening, startListening, stopListening]);

  return {
    supported,
    isListening,
    interimTranscript,
    micError,
    lang,
    setLang: updateLang,
    startListening,
    stopListening,
    toggleListening,
  };
}
