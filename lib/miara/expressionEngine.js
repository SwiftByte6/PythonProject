import { resolveNormalizedParam } from './parameterMap';

/**
 * Parameter values here use normalized weights relative to each parameter's real
 * [min, defaultValue, max] from miara_pro_t03.moc3:
 *   0  -> parameter default
 *  +1  -> parameter max
 *  -1  -> parameter min
 * Exceptions: `ParamEyeLOpen` / `ParamEyeROpen` use direct [0..1] scale factors
 * against their natural range so eye presets & blinking compose naturally.
 */

export const BASIC_EMOTIONS = [
  {
    id: 'neutral',
    label: 'Neutral',
    eyePreset: 'normal',
    mouthPreset: 'closed',
    browPreset: 'relaxed',
    pose: { ParamAngleX: 0, ParamAngleY: 0, ParamAngleZ: 0, ParamBodyAngleX: 0, ParamBodyAngleZ: 0 },
  },
  {
    id: 'happy',
    label: 'Happy',
    eyePreset: 'normal',
    mouthPreset: 'big_smile',
    browPreset: 'raised',
    pose: { ParamAngleX: 0.15, ParamAngleY: 0.25, ParamAngleZ: 0.35, ParamBodyAngleX: 0.15, ParamBodyAngleZ: 0.2 },
  },
  {
    id: 'sad',
    label: 'Sad',
    eyePreset: 'half_closed',
    mouthPreset: 'sad_mouth',
    browPreset: 'sad',
    pose: { ParamAngleX: -0.2, ParamAngleY: -0.55, ParamAngleZ: -0.25, ParamBodyAngleX: -0.15, ParamBodyAngleZ: -0.2 },
  },
  {
    id: 'angry',
    label: 'Angry',
    eyePreset: 'half_closed',
    mouthPreset: 'pouting',
    browPreset: 'angry',
    pose: { ParamAngleX: 0, ParamAngleY: -0.45, ParamAngleZ: 0.08, ParamBodyAngleX: 0, ParamBodyAngleZ: -0.1 },
  },
  {
    id: 'surprised',
    label: 'Surprised',
    eyePreset: 'wide_open',
    mouthPreset: 'surprised_mouth',
    browPreset: 'surprised',
    pose: { ParamAngleX: 0.45, ParamAngleY: 0.35, ParamAngleZ: -0.2, ParamBodyAngleX: 0.3, ParamBodyAngleZ: -0.15 },
  },
  {
    id: 'excited',
    label: 'Excited',
    eyePreset: 'wide_open',
    mouthPreset: 'laughing_mouth',
    browPreset: 'raised',
    pose: { ParamAngleX: 0.1, ParamAngleY: 0.4, ParamAngleZ: 0.25, ParamBodyAngleX: 0.2, ParamBodyAngleZ: 0.25 },
  },
  {
    id: 'confused',
    label: 'Confused',
    eyePreset: 'looking_left',
    mouthPreset: 'pouting',
    browPreset: 'asymmetrical',
    pose: { ParamAngleX: -0.25, ParamAngleY: 0.1, ParamAngleZ: 0.45, ParamBodyAngleX: -0.1, ParamBodyAngleZ: 0.18 },
  },
  {
    id: 'curious',
    label: 'Curious',
    eyePreset: 'wide_open',
    mouthPreset: 'slight_smile',
    browPreset: 'asymmetrical',
    pose: { ParamAngleX: 0.25, ParamAngleY: 0.2, ParamAngleZ: -0.42, ParamBodyAngleX: 0.15, ParamBodyAngleZ: -0.2 },
  },
  {
    id: 'shy',
    label: 'Shy',
    eyePreset: 'looking_down',
    mouthPreset: 'slight_smile',
    browPreset: 'sad',
    pose: { ParamAngleX: -0.5, ParamAngleY: -0.35, ParamAngleZ: -0.28, ParamBodyAngleX: -0.3, ParamBodyAngleZ: -0.18 },
  },
  {
    id: 'embarrassed',
    label: 'Embarrassed',
    eyePreset: 'left_wink',
    mouthPreset: 'pouting',
    browPreset: 'sad',
    pose: { ParamAngleX: 0.35, ParamAngleY: -0.5, ParamAngleZ: 0.35, ParamBodyAngleX: 0.2, ParamBodyAngleZ: 0.18 },
  },
  {
    id: 'annoyed',
    label: 'Annoyed',
    eyePreset: 'looking_right',
    mouthPreset: 'sad_mouth',
    browPreset: 'angry',
    pose: { ParamAngleX: 0.42, ParamAngleY: -0.2, ParamAngleZ: -0.2, ParamBodyAngleX: 0.25, ParamBodyAngleZ: -0.12 },
  },
  {
    id: 'disappointed',
    label: 'Disappointed',
    eyePreset: 'half_closed',
    mouthPreset: 'sad_mouth',
    browPreset: 'sad',
    pose: { ParamAngleX: -0.1, ParamAngleY: -0.45, ParamAngleZ: -0.15, ParamBodyAngleX: -0.1, ParamBodyAngleZ: -0.1 },
  },
  {
    id: 'sleepy',
    label: 'Sleepy',
    eyePreset: 'half_closed',
    mouthPreset: 'open',
    browPreset: 'relaxed',
    pose: { ParamAngleX: 0.18, ParamAngleY: -0.4, ParamAngleZ: 0.4, ParamBodyAngleX: 0.1, ParamBodyAngleZ: 0.2 },
  },
  {
    id: 'scared',
    label: 'Scared',
    eyePreset: 'wide_open',
    mouthPreset: 'surprised_mouth',
    browPreset: 'sad',
    pose: { ParamAngleX: -0.3, ParamAngleY: -0.3, ParamAngleZ: -0.2, ParamBodyAngleX: -0.35, ParamBodyAngleZ: -0.2 },
  },
  {
    id: 'thinking',
    label: 'Thinking',
    eyePreset: 'looking_up',
    mouthPreset: 'closed',
    browPreset: 'asymmetrical',
    pose: { ParamAngleX: -0.25, ParamAngleY: 0.3, ParamAngleZ: 0.25, ParamBodyAngleX: -0.1, ParamBodyAngleZ: 0.1 },
  },
  {
    id: 'bored',
    label: 'Bored',
    eyePreset: 'half_closed',
    mouthPreset: 'closed',
    browPreset: 'relaxed',
    pose: { ParamAngleX: 0.2, ParamAngleY: -0.2, ParamAngleZ: -0.25, ParamBodyAngleX: 0.15, ParamBodyAngleZ: -0.15 },
  },
  {
    id: 'laughing',
    label: 'Laughing',
    eyePreset: 'both_closed',
    mouthPreset: 'laughing_mouth',
    browPreset: 'raised',
    pose: { ParamAngleX: 0.15, ParamAngleY: 0.35, ParamAngleZ: 0.35, ParamBodyAngleX: 0.15, ParamBodyAngleZ: 0.2 },
  },
  {
    id: 'crying',
    label: 'Crying',
    eyePreset: 'both_closed',
    mouthPreset: 'sad_mouth',
    browPreset: 'sad',
    extraParams: { ParamMouthOpenY: 0.72 },
    pose: { ParamAngleX: -0.15, ParamAngleY: -0.5, ParamAngleZ: -0.2, ParamBodyAngleX: -0.15, ParamBodyAngleZ: -0.15 },
  },
];

export const EYE_EXPRESSIONS = [
  { id: 'normal', label: 'Normal', eyeOpenL: 1, eyeOpenR: 1, ballX: 0, ballY: 0 },
  { id: 'wide_open', label: 'Wide Open', eyeOpenL: 1.25, eyeOpenR: 1.25, ballX: 0, ballY: 0.08 },
  { id: 'half_closed', label: 'Half Closed', eyeOpenL: 0.45, eyeOpenR: 0.45, ballX: 0, ballY: -0.15 },
  { id: 'closed', label: 'Closed', eyeOpenL: 0, eyeOpenR: 0, ballX: 0, ballY: 0 },
  { id: 'left_wink', label: 'Left Wink', eyeOpenL: 0, eyeOpenR: 1, ballX: 0.1, ballY: 0 },
  { id: 'right_wink', label: 'Right Wink', eyeOpenL: 1, eyeOpenR: 0, ballX: -0.1, ballY: 0 },
  { id: 'both_closed', label: 'Both Eyes Closed', eyeOpenL: 0, eyeOpenR: 0, ballX: 0, ballY: 0 },
  { id: 'looking_left', label: 'Looking Left', eyeOpenL: 1, eyeOpenR: 1, ballX: -0.8, ballY: 0 },
  { id: 'looking_right', label: 'Looking Right', eyeOpenL: 1, eyeOpenR: 1, ballX: 0.8, ballY: 0 },
  { id: 'looking_up', label: 'Looking Up', eyeOpenL: 1.05, eyeOpenR: 1.05, ballX: 0, ballY: 0.8 },
  { id: 'looking_down', label: 'Looking Down', eyeOpenL: 0.85, eyeOpenR: 0.85, ballX: 0, ballY: -0.8 },
];

export const MOUTH_EXPRESSIONS = [
  { id: 'closed', label: 'Closed', form: 0.1, openY: 0 },
  { id: 'slight_smile', label: 'Slight Smile', form: 0.6, openY: 0.05 },
  { id: 'big_smile', label: 'Big Smile', form: 1, openY: 0.45 },
  { id: 'open', label: 'Open', form: 0, openY: 0.65 },
  { id: 'talking', label: 'Talking', form: 0.25, openY: 0.55, animatedTalk: true },
  { id: 'pouting', label: 'Pouting', form: -0.75, openY: 0.06 },
  { id: 'sad_mouth', label: 'Sad Mouth', form: -1, openY: 0.08 },
  { id: 'surprised_mouth', label: 'Surprised Mouth', form: -0.25, openY: 0.92 },
  { id: 'laughing_mouth', label: 'Laughing Mouth', form: 1, openY: 0.88 },
];

export const BROW_EXPRESSIONS = [
  { id: 'relaxed', label: 'Relaxed', ly: 0, ry: 0, lx: 0, rx: 0, la: 0, ra: 0, lf: 0, rf: 0 },
  { id: 'raised', label: 'Raised', ly: 0.8, ry: 0.8, lx: 0, rx: 0, la: 0.25, ra: 0.25, lf: 0.6, rf: 0.6 },
  { id: 'angry', label: 'Angry', ly: -0.8, ry: -0.8, lx: -0.2, rx: -0.2, la: -0.9, ra: -0.9, lf: -0.8, rf: -0.8 },
  { id: 'sad', label: 'Sad', ly: -0.4, ry: -0.4, lx: 0.15, rx: 0.15, la: 0.8, ra: 0.8, lf: -0.6, rf: -0.6 },
  { id: 'surprised', label: 'Surprised', ly: 1, ry: 1, lx: 0, rx: 0, la: 0.4, ra: 0.4, lf: 1, rf: 1 },
  { id: 'asymmetrical', label: 'Asymmetrical', ly: 0.75, ry: -0.35, lx: 0, rx: 0, la: 0.4, ra: -0.5, lf: 0.6, rf: -0.4 },
];

function findById(list, id) {
  return list.find((item) => item.id === id) || list[0];
}

/**
 * Resolves a combined facial + pose target map in actual model parameter space
 * using the model's inspected min/max/default metadata.
 */
export function buildCombinedParameterTargets(
  paramMetadata,
  { emotionId = 'neutral', eyeId = 'normal', mouthId = 'closed', browId = 'relaxed' }
) {
  const emotion = findById(BASIC_EMOTIONS, emotionId);
  const eye = findById(EYE_EXPRESSIONS, eyeId);
  const mouth = findById(MOUTH_EXPRESSIONS, mouthId);
  const brow = findById(BROW_EXPRESSIONS, browId);

  const targets = {};

  // Eyes (normalized to actual ParamEyeLOpen/ROpen range so 1.25 clamps at max)
  if (paramMetadata.ParamEyeLOpen) {
    const m = paramMetadata.ParamEyeLOpen;
    const raw = eye.eyeOpenL <= 1 ? m.min + (m.defaultValue - m.min) * eye.eyeOpenL : m.defaultValue + (m.max - m.defaultValue) * (eye.eyeOpenL - 1);
    targets.ParamEyeLOpen = Math.max(m.min, Math.min(m.max, raw));
  }
  if (paramMetadata.ParamEyeROpen) {
    const m = paramMetadata.ParamEyeROpen;
    const raw = eye.eyeOpenR <= 1 ? m.min + (m.defaultValue - m.min) * eye.eyeOpenR : m.defaultValue + (m.max - m.defaultValue) * (eye.eyeOpenR - 1);
    targets.ParamEyeROpen = Math.max(m.min, Math.min(m.max, raw));
  }
  targets.ParamEyeBallX = resolveNormalizedParam(paramMetadata.ParamEyeBallX, eye.ballX);
  targets.ParamEyeBallY = resolveNormalizedParam(paramMetadata.ParamEyeBallY, eye.ballY);

  // Mouth
  targets.ParamMouthForm = resolveNormalizedParam(paramMetadata.ParamMouthForm, mouth.form);
  targets.ParamMouthOpenY = resolveNormalizedParam(
    paramMetadata.ParamMouthOpenY,
    emotion.extraParams?.ParamMouthOpenY ?? mouth.openY
  );

  // Brows
  targets.ParamBrowLY = resolveNormalizedParam(paramMetadata.ParamBrowLY, brow.ly);
  targets.ParamBrowRY = resolveNormalizedParam(paramMetadata.ParamBrowRY, brow.ry);
  targets.ParamBrowLX = resolveNormalizedParam(paramMetadata.ParamBrowLX, brow.lx);
  targets.ParamBrowRX = resolveNormalizedParam(paramMetadata.ParamBrowRX, brow.rx);
  targets.ParamBrowLAngle = resolveNormalizedParam(paramMetadata.ParamBrowLAngle, brow.la);
  targets.ParamBrowRAngle = resolveNormalizedParam(paramMetadata.ParamBrowRAngle, brow.ra);
  targets.ParamBrowLForm = resolveNormalizedParam(paramMetadata.ParamBrowLForm, brow.lf);
  targets.ParamBrowRForm = resolveNormalizedParam(paramMetadata.ParamBrowRForm, brow.rf);

  // Head & Body Pose from Emotion
  for (const [paramId, normVal] of Object.entries(emotion.pose || {})) {
    if (paramMetadata[paramId]) {
      targets[paramId] = resolveNormalizedParam(paramMetadata[paramId], normVal);
    }
  }

  return {
    targets,
    isTalkingMouth: Boolean(mouth.animatedTalk),
  };
}
