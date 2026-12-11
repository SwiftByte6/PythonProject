'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ensureCubismCoreLoaded } from '@/lib/live2d/cubismCoreLoader';
import { ExpressionController } from '@/lib/live2d/ExpressionController';

export const DEFAULT_HIYORI_MODEL_URL =
  '/models/hiyori_free/runtime/hiyori_free_t08.model3.json';

export const HIYORI_MOTION_GROUPS = [
  { group: 'Idle', label: 'Idle Sway' },
  { group: 'Tap', label: 'Tap' },
  { group: 'Flick', label: 'Flick' },
  { group: 'FlickDown', label: 'Flick Down' },
  { group: 'Tap@Body', label: 'Tap Body' },
  { group: 'Flick@Body', label: 'Flick Body' },
];

export function useLive2D(
  containerRef = null,
  modelUrl = DEFAULT_HIYORI_MODEL_URL,
  coreScriptUrl = undefined,
  enabled = true,
  visible = true,
  enableHitMotion = true
) {
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [error, setError] = useState(null);
  const [coreSource, setCoreSource] = useState('');
  const [activeMotion, setActiveMotion] = useState('Idle');
  const [parameterRanges, setParameterRanges] = useState({});

  const activeContainerRef = useRef(null);
  const resizeObserverRef = useRef(null);
  const pointerCleanupRef = useRef(null);
  const motionResetTimerRef = useRef(null);
  const appRef = useRef(null);
  const modelRef = useRef(null);
  const controllerRef = useRef(null);
  const pendingExpressionRef = useRef('neutral');
  const visibleRef = useRef(visible);
  const enableHitMotionRef = useRef(enableHitMotion);

  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);

  useEffect(() => {
    enableHitMotionRef.current = enableHitMotion;
  }, [enableHitMotion]);

  const getActiveContainer = useCallback(() => {
    return activeContainerRef.current || containerRef?.current || null;
  }, [containerRef]);

  const fitModelToContainer = useCallback(() => {
    const container = getActiveContainer();
    const app = appRef.current;
    const model = modelRef.current;
    if (!container || !app || !model) return;
    if (container.clientWidth <= 0 || container.clientHeight <= 0) return;

    const width = Math.max(120, container.clientWidth);
    const height = Math.max(120, container.clientHeight);

    app.renderer.resize(width, height);

    const baseWidth = model.internalModel?.originalWidth || model.width || 1000;
    const baseHeight = model.internalModel?.originalHeight || model.height || 1600;

    // Preserve natural character proportions and frame character cleanly
    const scale = Math.min((width * 0.9) / baseWidth, (height * 0.93) / baseHeight);
    model.scale.set(scale);
    model.anchor.set(0.5, 0.5);
    model.x = width / 2;
    model.y = height / 2 + height * 0.01;
  }, [getActiveContainer]);

  const detachContainerListeners = useCallback(() => {
    if (resizeObserverRef.current) {
      resizeObserverRef.current.disconnect();
      resizeObserverRef.current = null;
    }
    if (pointerCleanupRef.current) {
      pointerCleanupRef.current();
      pointerCleanupRef.current = null;
    }
  }, []);

  const bindCanvasToContainer = useCallback(
    (container) => {
      detachContainerListeners();
      const app = appRef.current;
      if (!container || !app) return;

      if (app.view.parentNode !== container) {
        container.innerHTML = '';
        container.appendChild(app.view);
      }

      const onPointerMove = (event) => {
        const model = modelRef.current;
        if (!model || !container) return;
        const rect = container.getBoundingClientRect();
        model.focus(event.clientX - rect.left, event.clientY - rect.top);
      };
      container.addEventListener('pointermove', onPointerMove, { passive: true });
      pointerCleanupRef.current = () => {
        container.removeEventListener('pointermove', onPointerMove);
      };

      const resizeObserver = new ResizeObserver(() => {
        fitModelToContainer();
      });
      resizeObserver.observe(container);
      resizeObserverRef.current = resizeObserver;

      fitModelToContainer();
    },
    [detachContainerListeners, fitModelToContainer]
  );

  // Callback ref allowing seamless reparenting across floating <-> dedicated layouts with zero reload
  const setContainerRef = useCallback(
    (node) => {
      activeContainerRef.current = node;
      if (!node) {
        detachContainerListeners();
        return;
      }
      if (appRef.current) {
        bindCanvasToContainer(node);
      }
    },
    [bindCanvasToContainer, detachContainerListeners]
  );

  useEffect(() => {
    if (!enabled) return undefined;
    const initialContainer = getActiveContainer();
    if (!initialContainer) return undefined;

    let cancelled = false;
    let ambientTimer = null;
    let localApp = null;
    let localModel = null;
    let localController = null;

    async function init() {
      setStatus('loading');
      setError(null);

      try {
        const coreResult = await ensureCubismCoreLoaded(coreScriptUrl);
        if (cancelled) return;
        setCoreSource(coreResult.source || '');

        const PIXI = await import('pixi.js');
        if (cancelled) return;
        window.PIXI = PIXI;

        const { Live2DModel, MotionPriority } = await import('pixi-live2d-display/cubism4');
        if (cancelled) return;

        Live2DModel.registerTicker(PIXI.Ticker);

        const targetNow = getActiveContainer() || initialContainer;
        const initWidth = Math.max(120, targetNow.clientWidth || 320);
        const initHeight = Math.max(120, targetNow.clientHeight || 220);

        localApp = new PIXI.Application({
          width: initWidth,
          height: initHeight,
          backgroundAlpha: 0,
          antialias: true,
          autoDensity: true,
          resolution: Math.min(window.devicePixelRatio || 1, 2),
          powerPreference: 'high-performance',
        });

        if (cancelled) {
          localApp.destroy(true, { children: true, texture: true, baseTexture: true });
          return;
        }

        localApp.view.style.width = '100%';
        localApp.view.style.height = '100%';
        localApp.view.style.display = 'block';
        appRef.current = localApp;

        localModel = await Live2DModel.from(modelUrl, {
          autoInteract: true,
          idleMotionGroup: 'Idle',
        });

        if (cancelled) {
          localModel.destroy({ children: true, texture: true, baseTexture: true });
          localApp.destroy(true, { children: true, texture: true, baseTexture: true });
          appRef.current = null;
          return;
        }

        modelRef.current = localModel;
        localApp.stage.addChild(localModel);

        // Attach independent expression controller after model loads
        localController = new ExpressionController({ transitionSpeed: 10 });
        localController.attach(localModel);
        localController.setExpression(pendingExpressionRef.current, { immediate: true });
        controllerRef.current = localController;
        setParameterRanges(localController.getParameterRanges());

        // Interactive hit-area (only when hit motions are enabled, and auto-return to Idle)
        localModel.on('hit', (hitAreas) => {
          if (!enableHitMotionRef.current) return;
          const group = hitAreas.includes('Body') ? 'Tap@Body' : 'Tap';
          localModel.motion(group, undefined, MotionPriority?.FORCE ?? 3);
          setActiveMotion(group);
          if (motionResetTimerRef.current) clearTimeout(motionResetTimerRef.current);
          motionResetTimerRef.current = setTimeout(() => {
            if (modelRef.current && !cancelled) {
              modelRef.current.motion('Idle', undefined, MotionPriority?.FORCE ?? 3);
              setActiveMotion('Idle');
            }
          }, 1600);
        });

        // Attach view + ResizeObserver + pointer tracking to whichever container is active right now
        const activeTarget = getActiveContainer();
        if (activeTarget) {
          bindCanvasToContainer(activeTarget);
        }

        // Start gentle idle motion and return to Idle cleanly when one-shot motions finish
        localModel.motion('Idle', 0, MotionPriority?.IDLE ?? 1);
        setActiveMotion('Idle');

        ambientTimer = setInterval(() => {
          if (!localModel || cancelled || !visibleRef.current) return;
          const motionManager = localModel.internalModel?.motionManager;
          if (motionManager && motionManager.isFinished()) {
            localModel.motion('Idle', undefined, MotionPriority?.IDLE ?? 1);
            setActiveMotion('Idle');
          }
        }, 1200);

        if (!visibleRef.current && localApp.ticker) {
          localApp.ticker.stop();
        }

        setStatus('ready');
      } catch (err) {
        if (cancelled) return;
        console.error('Live2D initialization failed:', err);
        setError(err?.message || 'Failed to initialize Live2D Kia model.');
        setStatus('error');
      }
    }

    init();

    return () => {
      cancelled = true;
      if (ambientTimer) clearInterval(ambientTimer);
      if (motionResetTimerRef.current) clearTimeout(motionResetTimerRef.current);
      detachContainerListeners();

      if (localController) {
        localController.destroy();
      }
      if (controllerRef.current) {
        controllerRef.current.destroy();
        controllerRef.current = null;
      }

      if (localModel) {
        try {
          localModel.destroy({ children: true, texture: true, baseTexture: true });
        } catch {
          // Ignore already-destroyed cleanup
        }
      }
      modelRef.current = null;

      if (localApp) {
        try {
          localApp.destroy(true, { children: true, texture: true, baseTexture: true });
        } catch {
          // Ignore already-destroyed cleanup
        }
      }
      appRef.current = null;
    };
  }, [
    enabled,
    modelUrl,
    coreScriptUrl,
    getActiveContainer,
    bindCanvasToContainer,
    detachContainerListeners,
  ]);

  // Pause WebGL ticker when minimized (0% idle GPU) and resume/refit immediately when shown
  useEffect(() => {
    const app = appRef.current;
    if (!app) return undefined;
    if (visible) {
      app.ticker?.start();
      const rafId = requestAnimationFrame(() => {
        fitModelToContainer();
      });
      return () => cancelAnimationFrame(rafId);
    }
    app.ticker?.stop();
    return undefined;
  }, [visible, fitModelToContainer]);

  const setExpression = useCallback((emotionOrId, options) => {
    pendingExpressionRef.current = emotionOrId;
    if (controllerRef.current) {
      return controllerRef.current.setExpression(emotionOrId, options);
    }
    return null;
  }, []);

  const resetExpression = useCallback(() => {
    return setExpression('neutral');
  }, [setExpression]);

  const setSpeakingMouth = useCallback((openAmount, speaking) => {
    if (controllerRef.current) {
      controllerRef.current.setSpeakingMouth(openAmount, speaking);
    }
  }, []);

  const triggerMotion = useCallback(async (group = 'Tap', index = undefined) => {
    const model = modelRef.current;
    if (!model) return false;

    try {
      if (motionResetTimerRef.current) {
        clearTimeout(motionResetTimerRef.current);
        motionResetTimerRef.current = null;
      }
      // Priority 3 (MotionPriority.FORCE) ensures manual motion clicks switch immediately even mid-motion
      const started = await model.motion(group, index, 3);
      if (started !== false) {
        setActiveMotion(group);
        // Model motion files have Loop: true, so return smoothly to Idle after a brief gesture
        if (group !== 'Idle') {
          motionResetTimerRef.current = setTimeout(() => {
            if (modelRef.current) {
              modelRef.current.motion('Idle', undefined, 3);
              setActiveMotion('Idle');
            }
          }, 1500);
        }
      }
      return Boolean(started);
    } catch (err) {
      console.warn(`Could not start motion "${group}":`, err);
      return false;
    }
  }, []);

  return {
    status,
    error,
    coreSource,
    activeMotion,
    parameterRanges,
    setExpression,
    resetExpression,
    setSpeakingMouth,
    triggerMotion,
    refreshLayout: fitModelToContainer,
    setContainerRef,
  };
}
