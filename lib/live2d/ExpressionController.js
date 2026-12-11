import { HIYORI_EXPRESSIONS, resolveHiyoriExpression } from './hiyoriExpressions';

const DIRECT_FACE_PARAMS = [
  'ParamCheek',
  'ParamEyeLSmile',
  'ParamEyeRSmile',
  'ParamBrowLForm',
  'ParamBrowRForm',
  'ParamMouthForm',
  'ParamMouthOpenY',
];

const EYE_OPEN_PARAMS = ['ParamEyeLOpen', 'ParamEyeROpen'];

const GAZE_PARAMS = ['ParamEyeBallX', 'ParamEyeBallY'];

const HEAD_BODY_POSE_PARAMS = [
  'ParamAngleX',
  'ParamAngleY',
  'ParamAngleZ',
  'ParamBodyAngleX',
  'ParamBodyAngleY',
  'ParamBodyAngleZ',
];

const ARM_POSE_PARAMS = ['ParamArmLA', 'ParamArmRA'];

const ALL_EXPRESSION_PARAMS = [
  ...DIRECT_FACE_PARAMS,
  ...EYE_OPEN_PARAMS,
  ...GAZE_PARAMS,
  ...HEAD_BODY_POSE_PARAMS,
  ...ARM_POSE_PARAMS,
];

const NEUTRAL_BASELINE = HIYORI_EXPRESSIONS[0].params;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Independent, frame-interpolated expression, pose, & lip-sync controller for Cubism 4.
 * Runs inside the post-saveParameters() stage (`updateNaturalMovements` before physics)
 * so held expressions never corrupt `saveParameters()/loadParameters()` and never get
 * washed out by Idle motion curves or cursor focus drift.
 */
export class ExpressionController {
  constructor(options = {}) {
    this.transitionSpeed = options.transitionSpeed || 10;
    this.model = null;
    this.internalModel = null;
    this.parameterRanges = {};
    this.currentValues = {};
    this.targetValues = {};
    this.activeExpression = HIYORI_EXPRESSIONS[0];
    this.lastTimestamp = 0;

    // Independent lip-sync overlay state
    this.isSpeaking = false;
    this.speakingMouthTarget = 0;
    this.speakingMouthCurrent = 0;

    this._origUpdateFocus = null;
    this._origUpdateNaturalMovements = null;
    this._initializeValuesFromPreset(this.activeExpression);
  }

  _initializeValuesFromPreset(preset) {
    ALL_EXPRESSION_PARAMS.forEach((id) => {
      const fallback = id === 'ParamEyeLOpen' || id === 'ParamEyeROpen' ? 1 : 0;
      const val = preset.params[id] ?? fallback;
      this.currentValues[id] = val;
      this.targetValues[id] = val;
    });
  }

  attach(live2dModel) {
    this.detach();
    if (!live2dModel?.internalModel?.coreModel) return;

    const internalModel = live2dModel.internalModel;
    this.model = live2dModel;
    this.internalModel = internalModel;
    this.parameterRanges = this._readModelParameterRanges(internalModel.coreModel);
    this.lastTimestamp = performance.now();

    this.setExpression(this.activeExpression.id, { immediate: true });

    // 1. Wrap updateFocus so held non-neutral expressions retain intentional head & eye gaze
    const origFocus = internalModel.updateFocus.bind(internalModel);
    this._origUpdateFocus = internalModel.updateFocus;
    internalModel.updateFocus = () => {
      const fc = internalModel.focusController;
      if (!fc || this.activeExpression.id === 'neutral') {
        origFocus();
        return;
      }
      const prevX = fc.x;
      const prevY = fc.y;
      fc.x = prevX * 0.18;
      fc.y = prevY * 0.18;
      try {
        origFocus();
      } finally {
        fc.x = prevX;
        fc.y = prevY;
      }
    };

    // 2. Wrap updateNaturalMovements (runs AFTER saveParameters() and BEFORE physics.evaluate())
    const origNatural = internalModel.updateNaturalMovements.bind(internalModel);
    this._origUpdateNaturalMovements = internalModel.updateNaturalMovements;
    internalModel.updateNaturalMovements = (dt, now) => {
      origNatural(dt, now);
      this._applyFrame();
    };
  }

  detach() {
    if (this.internalModel) {
      if (this._origUpdateFocus) {
        this.internalModel.updateFocus = this._origUpdateFocus;
      }
      if (this._origUpdateNaturalMovements) {
        this.internalModel.updateNaturalMovements = this._origUpdateNaturalMovements;
      }
    }
    this._origUpdateFocus = null;
    this._origUpdateNaturalMovements = null;
    this.model = null;
    this.internalModel = null;
    this.isSpeaking = false;
    this.speakingMouthTarget = 0;
    this.speakingMouthCurrent = 0;
  }

  _readModelParameterRanges(coreModel) {
    const ranges = {};
    ALL_EXPRESSION_PARAMS.forEach((id) => {
      const index = coreModel.getParameterIndex(id);
      if (index >= 0 && index < coreModel.getParameterCount()) {
        ranges[id] = {
          index,
          min: coreModel.getParameterMinimumValue(index),
          max: coreModel.getParameterMaximumValue(index),
          defaultValue: coreModel.getParameterDefaultValue(index),
        };
      }
    });
    return ranges;
  }

  getParameterRanges() {
    return { ...this.parameterRanges };
  }

  getCurrentExpression() {
    return this.activeExpression;
  }

  /**
   * Public API suitable for UI controls, /hiyori-demo, and Gemini AI companion emotion routing.
   */
  setExpression(emotionOrId, options = {}) {
    const { immediate = false, intensity = 1 } = options;
    const preset = resolveHiyoriExpression(emotionOrId);
    const clampedIntensity = clamp(Number(intensity) || 1, 0.15, 1);
    this.activeExpression = preset;

    ALL_EXPRESSION_PARAMS.forEach((id) => {
      const fallback = id === 'ParamEyeLOpen' || id === 'ParamEyeROpen' ? 1 : 0;
      const base = NEUTRAL_BASELINE[id] ?? fallback;
      const rawTarget = preset.params[id] ?? fallback;
      let target =
        preset.id === 'neutral'
          ? rawTarget
          : base + (rawTarget - base) * clampedIntensity;

      const range = this.parameterRanges[id];
      if (range) {
        target = clamp(target, range.min, range.max);
      }

      this.targetValues[id] = target;
      if (immediate) {
        this.currentValues[id] = target;
      }
    });

    return preset;
  }

  /**
   * Controls live mouth openness (ParamMouthOpenY) during speech playback
   * without disturbing facial expressions or motions.
   */
  setSpeakingMouth(openAmount = 0, speaking = false) {
    this.isSpeaking = Boolean(speaking);
    this.speakingMouthTarget = speaking ? clamp(Number(openAmount) || 0, 0, 1) : 0;
  }

  reset(options = {}) {
    return this.setExpression('neutral', options);
  }

  _applyFrame() {
    const coreModel = this.internalModel?.coreModel;
    if (!coreModel) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - (this.lastTimestamp || now)) / 1000));
    this.lastTimestamp = now;

    const alpha = 1 - Math.exp(-this.transitionSpeed * dt);

    ALL_EXPRESSION_PARAMS.forEach((id) => {
      const cur = this.currentValues[id] ?? 0;
      const target = this.targetValues[id] ?? 0;
      const next = cur + (target - cur) * alpha;
      this.currentValues[id] = Math.abs(target - next) < 0.0005 ? target : next;
    });

    // Smooth mouth envelope for real-time lip sync
    const mouthSpeed = this.isSpeaking ? 24 : 12;
    const mouthAlpha = 1 - Math.exp(-mouthSpeed * dt);
    this.speakingMouthCurrent +=
      (this.speakingMouthTarget - this.speakingMouthCurrent) * mouthAlpha;
    if (!this.isSpeaking && this.speakingMouthCurrent < 0.002) {
      this.speakingMouthCurrent = 0;
    }

    const isNeutral = this.activeExpression.id === 'neutral';

    // 1. Direct facial expression parameters (held authoritatively over Idle curves)
    DIRECT_FACE_PARAMS.forEach((id) => {
      const range = this.parameterRanges[id];
      if (!range) return;

      let value = this.currentValues[id];
      if (id === 'ParamMouthOpenY' && (this.isSpeaking || this.speakingMouthCurrent > 0.002)) {
        value = this.isSpeaking
          ? this.speakingMouthCurrent
          : Math.max(value, this.speakingMouthCurrent);
      }

      coreModel.setParameterValueById(id, clamp(value, range.min, range.max));
    });

    // 2. Eye openness: preserves live blinks from clean baseline without accumulation
    EYE_OPEN_PARAMS.forEach((id) => {
      const range = this.parameterRanges[id];
      if (!range) return;
      const motionEyeOpen = coreModel.getParameterValueById(id);
      const exprFactor = this.currentValues[id];
      const nextEyeOpen = clamp(motionEyeOpen * exprFactor, range.min, range.max);
      coreModel.setParameterValueById(id, nextEyeOpen);
    });

    // 3. Eyeball gaze: hold emotional eye direction with micro life
    GAZE_PARAMS.forEach((id) => {
      const range = this.parameterRanges[id];
      if (!range) return;
      const base = coreModel.getParameterValueById(id);
      const gaze = this.currentValues[id];
      const next = isNeutral ? base + gaze : base * 0.15 + gaze;
      coreModel.setParameterValueById(id, clamp(next, range.min, range.max));
    });

    // 4. Head & body pose: preserve subtle living sway (25%) while holding the anime pose
    HEAD_BODY_POSE_PARAMS.forEach((id) => {
      const range = this.parameterRanges[id];
      if (!range) return;
      const base = coreModel.getParameterValueById(id);
      const pose = this.currentValues[id];
      const next = isNeutral ? base + pose : base * 0.25 + pose;
      coreModel.setParameterValueById(id, clamp(next, range.min, range.max));
    });

    // 5. Arm pose accents
    ARM_POSE_PARAMS.forEach((id) => {
      const range = this.parameterRanges[id];
      if (!range) return;
      const base = coreModel.getParameterValueById(id);
      const arm = this.currentValues[id];
      if (isNeutral && Math.abs(arm) < 0.001) return;
      const next = isNeutral ? base + arm : base * 0.35 + arm;
      coreModel.setParameterValueById(id, clamp(next, range.min, range.max));
    });
  }

  destroy() {
    this.detach();
  }
}
