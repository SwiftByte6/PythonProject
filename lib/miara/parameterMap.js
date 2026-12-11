/**
 * Reads actual runtime parameter metadata, Part IDs, and Drawable hierarchy
 * from the loaded Cubism 4 coreModel without guessing ranges.
 */

export const MANUAL_POSE_GROUPS = [
  {
    id: 'head',
    label: 'Head & Neck',
    paramIds: ['ParamAngleX', 'ParamAngleY', 'ParamAngleZ', 'ParamBodyAngleX', 'ParamBodyAngleZ', 'ParamBreath'],
  },
  {
    id: 'arms_l',
    label: 'Left Arm & Fingers',
    paramIds: [
      'ParamArmL1',
      'ParamArmL2',
      'ParamArmL3',
      'ParamFingerL1X',
      'ParamFingerL1Z',
      'ParamFingerL2',
      'ParamFingerL3',
      'ParamFingerL4',
    ],
  },
  {
    id: 'arms_r',
    label: 'Right Arm & Fingers',
    paramIds: [
      'ParamArmR1',
      'ParamArmR2',
      'ParamArmR3',
      'ParamFingerR1',
      'ParamFingerR2',
      'ParamFingerR3',
      'ParamFingerR4',
    ],
  },
  {
    id: 'legs_l',
    label: 'Left Leg',
    paramIds: [
      'ParamLegL1X',
      'ParamLegL1Z',
      'ParamLegL2X',
      'ParamLegL2Z',
      'ParamLegL3X',
      'ParamLegL3Z',
      'ParamLegLDO',
    ],
  },
  {
    id: 'legs_r',
    label: 'Right Leg',
    paramIds: [
      'ParamLegR1X',
      'ParamLegR1Z',
      'ParamLegR2X',
      'ParamLegR2',
      'ParamLegR3X',
      'ParamLegR3Z',
    ],
  },
  {
    id: 'hair_cloth',
    label: 'Hair, Sleeves & Accessories',
    paramIds: [
      'ParamHairFront',
      'ParamHairFront2',
      'ParamHairSide',
      'ParamHairSide2',
      'ParamHairBack',
      'ParamHairBack2',
      'ParamHairTail',
      'ParamHairTail2',
      'ParamHairAho1',
      'ParamHairAho2',
      'ParamHairCloth',
      'ParamHairCloth2',
      'ParamSleeve',
      'ParamSleeve2',
      'ParamSleeveRibbon',
      'ParamSleeveL',
      'ParamSleeveL2',
      'ParamSleeveRibbonL',
      'ParamPepram1',
      'ParamPepram2',
      'ParamChestAccessory',
      'ParamCloth1',
      'ParamCloth2',
      'ParamLegRibbonR1',
      'ParamLegRibbonR2',
      'ParamLegRibbonL1',
      'ParamLegRibbonL2',
      'ParamBustX',
      'ParamBust',
    ],
  },
];

export const EYE_PARAM_IDS = [
  'ParamEyeLOpen',
  'ParamEyeROpen',
  'ParamEyeBallX',
  'ParamEyeBallY',
];

export const MOUTH_PARAM_IDS = ['ParamMouthForm', 'ParamMouthOpenY'];

export const BROW_PARAM_IDS = [
  'ParamBrowLY',
  'ParamBrowLX',
  'ParamBrowRY',
  'ParamBrowRX',
  'ParamBrowLAngle',
  'ParamBrowRAngle',
  'ParamBrowLForm',
  'ParamBrowRForm',
];

export function extractModelMetadata(coreModel, cdiJson = null) {
  const displayNames = new Map();
  const displayParts = new Map();
  if (cdiJson) {
    for (const p of cdiJson.Parameters || []) {
      displayNames.set(p.Id, p.Name || p.Id);
    }
    for (const pt of cdiJson.Parts || []) {
      displayParts.set(pt.Id, pt.Name || pt.Id);
    }
  }

  const parameters = {};
  const parameterList = [];
  const count = coreModel.getParameterCount();
  for (let i = 0; i < count; i++) {
    const id = coreModel._parameterIds?.[i] || coreModel.getModel()?.parameters?.ids?.[i];
    if (!id) continue;
    const min = coreModel.getParameterMinimumValue(i);
    const max = coreModel.getParameterMaximumValue(i);
    const defaultValue = coreModel.getParameterDefaultValue(i);
    const meta = {
      id,
      index: i,
      name: displayNames.get(id) || id,
      min,
      max,
      defaultValue,
    };
    parameters[id] = meta;
    parameterList.push(meta);
  }

  const parts = [];
  const partCount = coreModel.getPartCount();
  const partIds = coreModel._partIds || coreModel.getModel()?.parts?.ids || [];
  const parentPartIndices = coreModel.getModel()?.parts?.parentPartIndices || [];
  for (let i = 0; i < partCount; i++) {
    const id = partIds[i];
    if (!id) continue;
    const parentIdx = parentPartIndices[i];
    parts.push({
      id,
      index: i,
      name: displayParts.get(id) || id,
      parentPartId: parentIdx >= 0 && parentIdx < partCount ? partIds[parentIdx] : null,
      defaultOpacity: coreModel.getPartOpacityByIndex(i),
    });
  }

  const drawables = [];
  const drawableCount = coreModel.getDrawableCount();
  const drawableIds = coreModel.getDrawableIds() || [];
  const drawableParentPartIndices = coreModel.getModel()?.drawables?.parentPartIndices || [];
  for (let i = 0; i < drawableCount; i++) {
    const pIdx = drawableParentPartIndices[i];
    drawables.push({
      id: drawableIds[i],
      index: i,
      partId: pIdx >= 0 && pIdx < partCount ? partIds[pIdx] : null,
    });
  }

  return {
    parameters,
    parameterList,
    parts,
    drawables,
  };
}

/**
 * Maps a normalized weight [-1 .. 0 .. +1] cleanly onto a parameter's real [min, defaultValue, max].
 */
export function resolveNormalizedParam(meta, normalized) {
  if (!meta) return 0;
  const n = Math.max(-1, Math.min(1, Number(normalized) || 0));
  if (n >= 0) {
    return meta.defaultValue + (meta.max - meta.defaultValue) * n;
  }
  return meta.defaultValue + (meta.defaultValue - meta.min) * n;
}
