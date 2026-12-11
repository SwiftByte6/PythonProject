'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  HIYORI_EXPRESSION_MAP,
  HIYORI_EXPRESSION_SEQUENCE,
} from '@/lib/live2d/hiyoriExpressions';

const DEFAULT_INTERVAL_MS = 2100;

export function useExpressionDemo({
  intervalMs = DEFAULT_INTERVAL_MS,
  onExpressionChange,
  autoStart = true,
} = {}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(autoStart);
  const [progress, setProgress] = useState(0);

  const cycleStartRef = useRef(0);
  const onChangeRef = useRef(onExpressionChange);

  useEffect(() => {
    onChangeRef.current = onExpressionChange;
  }, [onExpressionChange]);

  const currentExpression = useMemo(() => {
    const id = HIYORI_EXPRESSION_SEQUENCE[currentIndex] || HIYORI_EXPRESSION_SEQUENCE[0];
    return HIYORI_EXPRESSION_MAP[id];
  }, [currentIndex]);

  // Apply expression whenever active index changes
  useEffect(() => {
    if (onChangeRef.current && currentExpression) {
      onChangeRef.current(currentExpression.id);
    }
  }, [currentExpression]);

  // Automatic 2-second loop with smooth progress indicator
  useEffect(() => {
    if (!isPlaying) {
      return undefined;
    }

    cycleStartRef.current = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const elapsed = now - cycleStartRef.current;
      const ratio = Math.min(1, elapsed / intervalMs);
      setProgress(ratio);

      if (elapsed >= intervalMs) {
        cycleStartRef.current = now;
        setProgress(0);
        setCurrentIndex((prev) => (prev + 1) % HIYORI_EXPRESSION_SEQUENCE.length);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, intervalMs]);

  const play = useCallback(() => {
    cycleStartRef.current = performance.now();
    setProgress(0);
    setIsPlaying(true);
  }, []);

  const pause = useCallback(() => {
    setIsPlaying(false);
    setProgress(0);
  }, []);

  const togglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      if (!prev) {
        cycleStartRef.current = performance.now();
      }
      setProgress(0);
      return !prev;
    });
  }, []);

  const next = useCallback(() => {
    cycleStartRef.current = performance.now();
    setProgress(0);
    setCurrentIndex((prev) => (prev + 1) % HIYORI_EXPRESSION_SEQUENCE.length);
  }, []);

  const prev = useCallback(() => {
    cycleStartRef.current = performance.now();
    setProgress(0);
    setCurrentIndex(
      (prevIdx) =>
        (prevIdx - 1 + HIYORI_EXPRESSION_SEQUENCE.length) % HIYORI_EXPRESSION_SEQUENCE.length
    );
  }, []);

  /**
   * Manual selection pauses automatic playback so the user's chosen expression stays visible.
   */
  const selectExpression = useCallback((expressionId) => {
    const idx = HIYORI_EXPRESSION_SEQUENCE.indexOf(expressionId);
    if (idx === -1) return;
    setIsPlaying(false);
    setProgress(0);
    setCurrentIndex(idx);
  }, []);

  const restart = useCallback(() => {
    cycleStartRef.current = performance.now();
    setProgress(0);
    setCurrentIndex(0);
    setIsPlaying(true);
  }, []);

  const resetToNeutral = useCallback(() => {
    setIsPlaying(false);
    setProgress(0);
    setCurrentIndex(0);
  }, []);

  return {
    expressions: HIYORI_EXPRESSION_SEQUENCE.map((id) => HIYORI_EXPRESSION_MAP[id]),
    currentIndex,
    totalCount: HIYORI_EXPRESSION_SEQUENCE.length,
    currentExpression,
    isPlaying,
    progress,
    play,
    pause,
    togglePlay,
    next,
    prev,
    selectExpression,
    restart,
    resetToNeutral,
  };
}
