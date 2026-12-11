'use client';

import { useCallback, useRef } from 'react';
import { resolveHiyoriExpression } from '@/lib/live2d/hiyoriExpressions';

const GESTURE_TO_MOTION = {
  idle: null,
  nod: 'Tap',
  head_tilt: 'Flick',
  bounce: 'Tap@Body',
  shake_head: 'FlickDown',
  wave: 'Flick@Body',
};

export function useHiyoriEmotion({ setExpression, triggerMotion }) {
  const lastAppliedRef = useRef({ emotion: 'neutral', intensity: 1 });

  const applyCompanionState = useCallback(
    ({ emotion = 'neutral', intensity = 0.8, gesture = 'idle' } = {}) => {
      const resolved = resolveHiyoriExpression(emotion);
      const prev = lastAppliedRef.current;

      // Avoid jarring identical re-applications unless intensity shifted meaningfully
      if (prev.emotion !== resolved.id || Math.abs(prev.intensity - intensity) > 0.08) {
        lastAppliedRef.current = { emotion: resolved.id, intensity };
        if (setExpression) {
          setExpression(resolved.id, { intensity });
        }
      }

      const motionGroup = GESTURE_TO_MOTION[gesture];
      if (motionGroup && triggerMotion) {
        triggerMotion(motionGroup);
      }

      return resolved;
    },
    [setExpression, triggerMotion]
  );

  /**
   * Gentle attentive reaction when user submits a message while Hiyori thinks.
   */
  const reactToUserMessage = useCallback(() => {
    if (lastAppliedRef.current.emotion === 'neutral' && setExpression) {
      lastAppliedRef.current = { emotion: 'curious', intensity: 0.45 };
      setExpression('curious', { intensity: 0.45 });
    }
  }, [setExpression]);

  const resetToNeutral = useCallback(() => {
    lastAppliedRef.current = { emotion: 'neutral', intensity: 1 };
    if (setExpression) {
      setExpression('neutral', { intensity: 1 });
    }
  }, [setExpression]);

  return {
    applyCompanionState,
    reactToUserMessage,
    resetToNeutral,
    lastAppliedRef,
  };
}
