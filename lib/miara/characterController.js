import {
  MIARA_CLICK_REGIONS,
  MIARA_CLOTHING_PARTS,
  MIARA_MODEL_URL,
  MIARA_SCENE_PARTS,
} from './modelConfig';
import { extractModelMetadata } from './parameterMap';
import { buildCombinedParameterTargets } from './expressionEngine';
import { MiaraAnimationController } from './animationController';
import { MiaraPhysicsController } from './physicsController';

const OFFICIAL_CDN_CORE_URL =
  'https://cubism.live2d.com/sdk-web/cubismcore/live2dcubismcore.min.js';

let cubismCoreLoadPromise = null;

async function ensureMiaraCubismCore() {
  if (typeof window === 'undefined') {
    throw new Error('Live2D Cubism Core requires a browser environment.');
  }
  if (window.Live2DCubismCore) return { source: 'already-loaded' };

  if (!cubismCoreLoadPromise) {
    cubismCoreLoadPromise = (async () => {
      let src = OFFICIAL_CDN_CORE_URL;
      try {
        const res = await fetch('/api/live2d-core');
        if (res.ok) {
          const data = await res.json();
          if (data?.url) src = data.url;
        }
      } catch {
        // Fallback to official CDN
      }

      await new Promise((resolve, reject) => {
        const existing = document.querySelector(`script[data-live2d-core="${src}"]`);
        if (existing) {
          if (window.Live2DCubismCore) return resolve();
          existing.addEventListener('load', () => resolve(), { once: true });
          existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)), {
            once: true,
          });
          return;
        }

        const script = document.createElement('script');
        script.src = src;
        script.async = true;
        script.setAttribute('data-live2d-core', src);
        script.onload = () => {
          if (window.Live2DCubismCore) resolve();
          else reject(new Error('Cubism Core loaded but window.Live2DCubismCore missing.'));
        };
        script.onerror = () => {
          script.remove();
          reject(new Error(`Failed to load Live2D Cubism Core from ${src}`));
        };
        document.head.appendChild(script);
      });

      return { source: src };
    })().catch((err) => {
      cubismCoreLoadPromise = null;
      throw err;
    });
  }

  return cubismCoreLoadPromise;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

const EYE_PARAM_SET = new Set(['ParamEyeLOpen', 'ParamEyeROpen', 'ParamEyeBallX', 'ParamEyeBallY']);
const MOUTH_PARAM_SET = new Set(['ParamMouthForm', 'ParamMouthOpenY']);
const BROW_PARAM_SET = new Set([
  'ParamBrowLY',
  'ParamBrowLX',
  'ParamBrowRY',
  'ParamBrowRX',
  'ParamBrowLAngle',
  'ParamBrowRAngle',
  'ParamBrowLForm',
  'ParamBrowRForm',
]);
const HEAD_BODY_SET = new Set([
  'ParamAngleX',
  'ParamAngleY',
  'ParamAngleZ',
  'ParamBodyAngleX',
  'ParamBodyAngleZ',
]);

/**
 * Complete isolated controller for Miara Character Studio.
 * Keeps real-time parameter interpolation, animations, physics, appearance toggles,
 * blink/breathing, cursor tracking, and zoom/pan decoupled from React re-renders.
 */
export class MiaraCharacterController {
  constructor() {
    this.container = null;
    this.app = null;
    this.model = null;
    this.internalModel = null;
    this.metadata = { parameters: {}, parameterList: [], parts: [], drawables: [] };

    this.animation = new MiaraAnimationController();
    this.physics = new MiaraPhysicsController();

    this.viewState = { zoom: 1, offsetX: 0, offsetY: 0 };

    // Target expression & manual overrides
    this.expressionSelection = {
      emotionId: 'neutral',
      eyeId: 'normal',
      mouthId: 'closed',
      browId: 'relaxed',
    };
    this.combinedTargets = {};
    this.isTalkingMouth = false;
    this.manualOverrides = {}; // { [paramId]: number }
    this.currentValues = {}; // smoothed values

    // Appearance visibility state
    this.appearance = {
      hiddenParts: new Set(),
      hiddenDrawables: new Set(),
      hideBackdrop: true,
      hideFairy: false,
    };

    // Interaction state
    this.interaction = {
      mouseTracking: true,
      eyeTracking: true,
      autoBlink: true,
      randomIdleExpressions: true,
      gentleHeadMovement: true,
      breathing: true,
      breathingIntensity: 1,
      clickReactions: true,
    };

    this._lastFrameTs = 0;
    this._blinkNextAt = performance.now() + 2800;
    this._blinkStartAt = 0;
    this._idleNextMicroAt = performance.now() + 6500;
    this._idleMicroTarget = null;
    this._idleMicroUntil = 0;

    this._resizeObserver = null;
    this._pointerMoveHandler = null;
    this._pointerDownPos = null;
    this._origUpdateNatural = null;
    this._origUpdateFocus = null;
    this._destroyed = false;

    this.callbacks = {};
  }

  async mount(container, initialConfig = {}, callbacks = {}) {
    this.destroy();
    this._destroyed = false;
    this.container = container;
    this.callbacks = callbacks;

    if (initialConfig.appearance) {
      this.setAppearance(initialConfig.appearance);
    }
    if (initialConfig.physics) {
      this.physics.setConfig(initialConfig.physics);
    }
    if (initialConfig.interaction) {
      this.setInteraction(initialConfig.interaction);
    }
    if (typeof initialConfig.zoom === 'number') {
      this.viewState.zoom = clamp(initialConfig.zoom, 0.4, 3);
    }

    await ensureMiaraCubismCore();
    if (this._destroyed) return null;

    const PIXI = await import('pixi.js');
    if (this._destroyed) return null;
    window.PIXI = PIXI;

    const { Live2DModel } = await import('pixi-live2d-display/cubism4');
    if (this._destroyed) return null;
    Live2DModel.registerTicker(PIXI.Ticker);

    const initW = Math.max(320, container.clientWidth || 720);
    const initH = Math.max(380, container.clientHeight || 680);

    const app = new PIXI.Application({
      width: initW,
      height: initH,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      powerPreference: 'high-performance',
    });

    if (this._destroyed) {
      app.destroy(true, { children: true, texture: true, baseTexture: true });
      return null;
    }

    app.view.style.width = '100%';
    app.view.style.height = '100%';
    app.view.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(app.view);
    this.app = app;

    // Fetch display info alongside loading the model
    let cdiJson = null;
    try {
      const cdiRes = await fetch('/miara_en/runtime/miara_pro_t03.cdi3.json');
      if (cdiRes.ok) cdiJson = await cdiRes.json();
    } catch {
      // Optional display names fallback to IDs
    }

    const model = await Live2DModel.from(MIARA_MODEL_URL, {
      autoInteract: false,
      idleMotionGroup: 'Idle',
    });

    if (this._destroyed) {
      model.destroy({ children: true, texture: true, baseTexture: true });
      app.destroy(true, { children: true, texture: true, baseTexture: true });
      this.app = null;
      return null;
    }

    this.model = model;
    this.internalModel = model.internalModel;
    this.metadata = extractModelMetadata(this.internalModel.coreModel, cdiJson);

    for (const p of this.metadata.parameterList) {
      this.currentValues[p.id] = p.defaultValue;
    }

    app.stage.addChild(model);
    this.fitToContainer();

    // Attach sub-controllers cleanly
    this.animation.attach(model, {
      onStateChange: (animState) => this.callbacks.onAnimationStateChange?.(animState),
    });
    if (initialConfig.animation) {
      this.animation.setLoop(initialConfig.animation.loop ?? true);
      this.animation.setSpeed(initialConfig.animation.speed ?? 1);
      this.animation.setBlendWeight(initialConfig.animation.blendWeight ?? 0.85);
      if (initialConfig.animation.isPlaying === false) {
        this.animation.pause();
      } else {
        await this.animation.playScene(initialConfig.animation.activeScene || 'Idle');
      }
    } else {
      await this.animation.playScene('Idle');
    }

    this.physics.attach(this.internalModel);
    this._installModelHooks();

    // Pointer cursor tracking
    this._pointerMoveHandler = (e) => {
      if (!this.model || !this.container) return;
      if (!this.interaction.mouseTracking && !this.interaction.eyeTracking) return;
      const rect = this.container.getBoundingClientRect();
      this.model.focus(e.clientX - rect.left, e.clientY - rect.top);
    };
    this.container.addEventListener('pointermove', this._pointerMoveHandler, { passive: true });

    this._resizeObserver = new ResizeObserver(() => {
      this.fitToContainer();
    });
    this._resizeObserver.observe(this.container);

    this._lastFrameTs = performance.now();
    this._recomputeTargets();

    return this.metadata;
  }

  _installModelHooks() {
    if (!this.internalModel) return;
    const im = this.internalModel;

    this._origUpdateFocus = im.updateFocus.bind(im);
    im.updateFocus = () => {
      if (!this.interaction.mouseTracking && !this.interaction.eyeTracking) return;
      const fc = im.focusController;
      if (!fc) return;
      const core = im.coreModel;
      if (this.interaction.eyeTracking && !this.interaction.mouseTracking) {
        core.addParameterValueById(im.idParamEyeBallX, fc.x);
        core.addParameterValueById(im.idParamEyeBallY, fc.y);
        return;
      }
      if (!this.interaction.eyeTracking && this.interaction.mouseTracking) {
        core.addParameterValueById(im.idParamAngleX, fc.x * 30);
        core.addParameterValueById(im.idParamAngleY, fc.y * 30);
        core.addParameterValueById(im.idParamAngleZ, fc.x * fc.y * -30);
        core.addParameterValueById(im.idParamBodyAngleX, fc.x * 10);
        return;
      }
      this._origUpdateFocus();
    };

    this._origUpdateNatural = im.updateNaturalMovements.bind(im);
    im.updateNaturalMovements = (dt, now) => {
      if (this.interaction.breathing) {
        this._origUpdateNatural(dt, now);
      }
      this._applyStudioFrame();
    };
  }

  _computeBlinkMultiplier(now) {
    if (!this.interaction.autoBlink) return 1;
    if (now >= this._blinkNextAt && this._blinkStartAt === 0) {
      this._blinkStartAt = now;
    }
    if (this._blinkStartAt > 0) {
      const elapsed = now - this._blinkStartAt;
      const duration = 150;
      if (elapsed >= duration) {
        this._blinkStartAt = 0;
        this._blinkNextAt = now + 2600 + Math.random() * 2800;
        return 1;
      }
      const phase = elapsed / duration;
      return Math.abs(phase * 2 - 1);
    }
    return 1;
  }

  _applyStudioFrame() {
    const core = this.internalModel?.coreModel;
    if (!core) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - (this._lastFrameTs || now)) / 1000));
    this._lastFrameTs = now;
    const alpha = 1 - Math.exp(-10 * dt);

    // Subtle random idle micro-expressions when enabled & user is in Neutral
    const isNeutralIdle =
      this.expressionSelection.emotionId === 'neutral' &&
      this.expressionSelection.eyeId === 'normal' &&
      this.expressionSelection.mouthId === 'closed' &&
      this.expressionSelection.browId === 'relaxed' &&
      Object.keys(this.manualOverrides).length === 0;

    if (this.interaction.randomIdleExpressions && isNeutralIdle) {
      if (now >= this._idleNextMicroAt) {
        const pool = [
          { ParamMouthForm: 0.45, ParamBrowLY: 0.25, ParamBrowRY: 0.25 },
          { ParamEyeBallX: 0.35, ParamAngleZ: 4 },
          { ParamEyeBallX: -0.35, ParamAngleZ: -4 },
        ];
        this._idleMicroTarget = pool[Math.floor(Math.random() * pool.length)];
        this._idleMicroUntil = now + 1800;
        this._idleNextMicroAt = now + 5200 + Math.random() * 4500;
      }
    } else {
      this._idleMicroTarget = null;
    }

    const activeMicro = now < this._idleMicroUntil ? this._idleMicroTarget : null;
    const hasCustomExpression =
      this.expressionSelection.emotionId !== 'neutral' ||
      this.expressionSelection.eyeId !== 'normal' ||
      this.expressionSelection.mouthId !== 'closed' ||
      this.expressionSelection.browId !== 'relaxed';

    const blinkMul = this._computeBlinkMultiplier(now);
    const tSec = now / 1000;

    // Smooth & apply expression targets + manual overrides
    for (const meta of this.metadata.parameterList) {
      const id = meta.id;
      const hasOverride = Object.prototype.hasOwnProperty.call(this.manualOverrides, id);
      const hasExprTarget = Object.prototype.hasOwnProperty.call(this.combinedTargets, id);

      if (hasOverride) {
        const target = clamp(this.manualOverrides[id], meta.min, meta.max);
        const cur = this.currentValues[id] ?? core.getParameterValueById(id);
        const next = cur + (target - cur) * Math.min(1, alpha * 1.8);
        this.currentValues[id] = next;
        core.setParameterValueById(id, clamp(next, meta.min, meta.max));
        continue;
      }

      const isFaceParam =
        EYE_PARAM_SET.has(id) || MOUTH_PARAM_SET.has(id) || BROW_PARAM_SET.has(id);

      if (hasExprTarget && (hasCustomExpression || isFaceParam)) {
        let target = this.combinedTargets[id];

        if (id === 'ParamMouthOpenY' && this.isTalkingMouth) {
          const talkWave =
            0.2 + 0.45 * Math.abs(Math.sin(tSec * 11.5) * Math.cos(tSec * 4.3));
          target = meta.min + (meta.max - meta.min) * talkWave;
        }

        const cur = this.currentValues[id] ?? target;
        const next = cur + (target - cur) * alpha;
        this.currentValues[id] = Math.abs(target - next) < 0.0005 ? target : next;

        if (HEAD_BODY_SET.has(id) && hasCustomExpression) {
          const motionBase = core.getParameterValueById(id);
          const blended = motionBase * 0.25 + this.currentValues[id];
          core.setParameterValueById(id, clamp(blended, meta.min, meta.max));
        } else if (id === 'ParamEyeLOpen' || id === 'ParamEyeROpen') {
          const val = this.currentValues[id] * blinkMul;
          core.setParameterValueById(id, clamp(val, meta.min, meta.max));
        } else {
          core.setParameterValueById(id, clamp(this.currentValues[id], meta.min, meta.max));
        }
      } else if (id === 'ParamEyeLOpen' || id === 'ParamEyeROpen') {
        const baseEye = core.getParameterValueById(id);
        core.setParameterValueById(id, clamp(baseEye * blinkMul, meta.min, meta.max));
      } else if (id === 'ParamBreath' && this.interaction.breathing) {
        const curBreath = core.getParameterValueById(id);
        const subtleBreath = 0.5 + 0.5 * Math.sin(tSec * 2.1);
        const scaled =
          (curBreath * 0.4 + subtleBreath * 0.6) *
          clamp(this.interaction.breathingIntensity, 0, 2);
        core.setParameterValueById(id, clamp(scaled, meta.min, meta.max));
      }

      // Gentle subtle head sway & micro-expression overlay in neutral idle
      if (this.interaction.gentleHeadMovement && isNeutralIdle && id === 'ParamAngleZ') {
        const base = core.getParameterValueById(id);
        core.setParameterValueById(id, clamp(base + Math.sin(tSec * 0.9) * 2.5, meta.min, meta.max));
      }
      if (activeMicro && activeMicro[id] !== undefined) {
        const base = core.getParameterValueById(id);
        core.setParameterValueById(id, clamp(base + activeMicro[id], meta.min, meta.max));
      }
    }

    // Apply appearance visibility cleanly every frame (prevents Scene3 Opacity curves from overwriting)
    this._applyPartAndDrawableVisibility();
  }

  _applyPartAndDrawableVisibility() {
    const core = this.internalModel?.coreModel;
    if (!core) return;

    // Reset all parts to 1 first, then hide selected sets
    for (const part of this.metadata.parts) {
      core.setPartOpacityByIndex(part.index, 1);
    }

    const hiddenSet = new Set(this.appearance.hiddenParts);
    if (this.appearance.hideBackdrop) {
      const bg = MIARA_SCENE_PARTS.find((s) => s.id === 'PartBackgroundAll');
      if (bg) {
        hiddenSet.add(bg.id);
        bg.alsoToggle.forEach((p) => hiddenSet.add(p));
      }
    }
    if (this.appearance.hideFairy) {
      const fairy = MIARA_SCENE_PARTS.find((s) => s.id === 'PartFairy');
      if (fairy) {
        hiddenSet.add(fairy.id);
        fairy.alsoToggle.forEach((p) => hiddenSet.add(p));
      }
    }

    for (const partId of hiddenSet) {
      const idx = core.getPartIndex(partId);
      if (idx >= 0 && idx < core.getPartCount()) {
        core.setPartOpacityByIndex(idx, 0);
      }
    }

    const opacities = core.getModel()?.drawables?.opacities;
    if (opacities && this.appearance.hiddenDrawables.size > 0) {
      for (const d of this.metadata.drawables) {
        if (this.appearance.hiddenDrawables.has(d.id)) {
          opacities[d.index] = 0;
        }
      }
    }
  }

  _recomputeTargets() {
    const { targets, isTalkingMouth } = buildCombinedParameterTargets(
      this.metadata.parameters,
      this.expressionSelection
    );
    this.combinedTargets = targets;
    this.isTalkingMouth = isTalkingMouth;
  }

  setExpressionSelection(partial) {
    this.expressionSelection = { ...this.expressionSelection, ...partial };
    this._recomputeTargets();
  }

  setManualOverride(paramId, value) {
    this.manualOverrides = { ...this.manualOverrides, [paramId]: Number(value) };
  }

  clearManualOverrides(paramIds = null) {
    if (!paramIds) {
      this.manualOverrides = {};
      return;
    }
    const next = { ...this.manualOverrides };
    for (const id of paramIds) delete next[id];
    this.manualOverrides = next;
  }

  resetAllExpressions() {
    this.expressionSelection = {
      emotionId: 'neutral',
      eyeId: 'normal',
      mouthId: 'closed',
      browId: 'relaxed',
    };
    this.manualOverrides = {};
    this._recomputeTargets();
  }

  setAppearance(partial) {
    if (partial.hiddenParts) {
      this.appearance.hiddenParts = new Set(partial.hiddenParts);
    }
    if (partial.hiddenDrawables) {
      this.appearance.hiddenDrawables = new Set(partial.hiddenDrawables);
    }
    if (typeof partial.hideBackdrop === 'boolean') {
      this.appearance.hideBackdrop = partial.hideBackdrop;
    }
    if (typeof partial.hideFairy === 'boolean') {
      this.appearance.hideFairy = partial.hideFairy;
    }
  }

  setInteraction(partial) {
    this.interaction = { ...this.interaction, ...partial };
  }

  resetInteractionState() {
    this.interaction = {
      mouseTracking: true,
      eyeTracking: true,
      autoBlink: true,
      randomIdleExpressions: true,
      gentleHeadMovement: true,
      breathing: true,
      breathingIntensity: 1,
      clickReactions: true,
    };
    if (this.model && this.app) {
      this.model.focus(this.app.renderer.width / 2, this.app.renderer.height / 2);
    }
  }

  /**
   * Computes full-body scale so Miara fits 100% head-to-feet inside the canvas,
   * then applies user zoom & pan offsets.
   */
  fitToContainer() {
    if (!this.container || !this.app || !this.model) return;
    const width = Math.max(300, this.container.clientWidth);
    const height = Math.max(360, this.container.clientHeight);
    if (width <= 0 || height <= 0) return;

    this.app.renderer.resize(width, height);

    const baseWidth = this.internalModel?.originalWidth || this.model.width || 1000;
    const baseHeight = this.internalModel?.originalHeight || this.model.height || 1600;

    // Fit COMPLETE character from top of hair/ahoge to bottom of boots cleanly
    const baseFitScale = Math.min((width * 0.92) / baseWidth, (height * 0.94) / baseHeight);
    const scale = baseFitScale * this.viewState.zoom;

    this.model.scale.set(scale);
    this.model.anchor.set(0.5, 0.5);
    this.model.x = width / 2 + this.viewState.offsetX;
    this.model.y = height / 2 + this.viewState.offsetY;
  }

  setViewTransform({ zoom, offsetX, offsetY }) {
    if (typeof zoom === 'number') this.viewState.zoom = clamp(zoom, 0.4, 3);
    if (typeof offsetX === 'number') this.viewState.offsetX = offsetX;
    if (typeof offsetY === 'number') this.viewState.offsetY = offsetY;
    this.fitToContainer();
  }

  resetView() {
    this.viewState = { zoom: 1, offsetX: 0, offsetY: 0 };
    this.fitToContainer();
  }

  /**
   * Maps a click coordinate inside the stage to custom character regions
   * because miara_pro_t03.model3.json defines no HitAreas.
   */
  handleStageClick(clientX, clientY) {
    if (!this.interaction.clickReactions || !this.model || !this.container) return null;
    const bounds = this.model.getBounds();
    const rect = this.container.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;

    if (
      localX < bounds.x ||
      localX > bounds.x + bounds.width ||
      localY < bounds.y ||
      localY > bounds.y + bounds.height
    ) {
      return null;
    }

    const nx = (localX - bounds.x) / Math.max(1, bounds.width);
    const ny = (localY - bounds.y) / Math.max(1, bounds.height);

    const region =
      MIARA_CLICK_REGIONS.find(
        (r) => nx >= r.xMin && nx <= r.xMax && ny >= r.yMin && ny <= r.yMax
      ) || MIARA_CLICK_REGIONS[2];

    this.triggerRegionReaction(region);
    return region;
  }

  triggerRegionReaction(region) {
    if (!region) return;
    this.setExpressionSelection({ emotionId: region.reactionEmotion });
    if (region.motionGroup) {
      this.animation.playScene(region.motionGroup, { force: true });
    }
    this.callbacks.onRegionTriggered?.(region);
  }

  snapshotCurrentPoseValues() {
    const core = this.internalModel?.coreModel;
    const values = {};
    for (const p of this.metadata.parameterList) {
      values[p.id] =
        this.manualOverrides[p.id] ??
        this.currentValues[p.id] ??
        (core ? core.getParameterValueById(p.id) : p.defaultValue);
    }
    return values;
  }

  destroy() {
    this._destroyed = true;
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this._pointerMoveHandler && this.container) {
      this.container.removeEventListener('pointermove', this._pointerMoveHandler);
      this._pointerMoveHandler = null;
    }

    if (this.internalModel) {
      if (this._origUpdateNatural) this.internalModel.updateNaturalMovements = this._origUpdateNatural;
      if (this._origUpdateFocus) this.internalModel.updateFocus = this._origUpdateFocus;
    }
    this._origUpdateNatural = null;
    this._origUpdateFocus = null;

    this.physics.detach();
    this.animation.detach();

    if (this.model) {
      try {
        this.model.destroy({ children: true, texture: true, baseTexture: true });
      } catch {
        // Ignore cleanup errors
      }
      this.model = null;
    }
    if (this.app) {
      try {
        this.app.destroy(true, { children: true, texture: true, baseTexture: true });
      } catch {
        // Ignore cleanup errors
      }
      this.app = null;
    }
    this.internalModel = null;
    this.container = null;
  }
}

export { MIARA_CLOTHING_PARTS };
