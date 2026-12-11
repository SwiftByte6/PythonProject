const HAIR_PHYSICS_PARAMS = [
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
];

const CLOTHING_PHYSICS_PARAMS = [
  'ParamBustX',
  'ParamBust',
  'ParamChestAccessory',
  'ParamCloth1',
  'ParamCloth2',
  'ParamSleeve',
  'ParamSleeve2',
  'ParamSleeveRibbon',
  'ParamSleeveL',
  'ParamSleeveL2',
  'ParamSleeveRibbonL',
  'ParamPepram1',
  'ParamPepram2',
  'ParamLegRibbonR1',
  'ParamLegRibbonR2',
  'ParamLegRibbonL1',
  'ParamLegRibbonL2',
  'Param_Angle_Rotation_1_ArtMesh76',
  'Param_Angle_Rotation_2_ArtMesh76',
  'Param_Angle_Rotation_3_ArtMesh76',
  'Param_Angle_Rotation_4_ArtMesh76',
  'Param_Angle_Rotation_5_ArtMesh76',
  'Param_Angle_Rotation_6_ArtMesh76',
  'Param_Angle_Rotation_7_ArtMesh76',
  'Param_Angle_Rotation_1_ArtMesh77',
  'Param_Angle_Rotation_2_ArtMesh77',
  'Param_Angle_Rotation_3_ArtMesh77',
  'Param_Angle_Rotation_4_ArtMesh77',
  'Param_Angle_Rotation_5_ArtMesh77',
  'Param_Angle_Rotation_6_ArtMesh77',
  'Param_Angle_Rotation_7_ArtMesh77',
];

const ACCESSORY_PHYSICS_PARAMS = [
  'Param_Angle_Rotation_1_ArtMesh109',
  'Param_Angle_Rotation_2_ArtMesh109',
  'Param_Angle_Rotation_3_ArtMesh109',
  'Param_Angle_Rotation_4_ArtMesh109',
  'Param_Angle_Rotation_5_ArtMesh109',
  'Param_Angle_Rotation_6_ArtMesh109',
  'Param_Angle_Rotation_7_ArtMesh109',
  'Param_Angle_Rotation_1_ArtMesh108',
  'Param_Angle_Rotation_2_ArtMesh108',
  'Param_Angle_Rotation_3_ArtMesh108',
  'Param_Angle_Rotation_4_ArtMesh108',
  'Param_Angle_Rotation_5_ArtMesh108',
  'Param_Angle_Rotation_6_ArtMesh108',
  'Param_Angle_Rotation_7_ArtMesh108',
  'Param_Angle_Rotation_1_ArtMesh179',
  'Param_Angle_Rotation_2_ArtMesh179',
  'Param_Angle_Rotation_3_ArtMesh179',
  'Param_Angle_Rotation_4_ArtMesh179',
  'Param_Angle_Rotation_5_ArtMesh179',
  'Param_Angle_Rotation_1_ArtMesh181',
  'Param_Angle_Rotation_2_ArtMesh181',
  'Param_Angle_Rotation_3_ArtMesh181',
  'Param_Angle_Rotation_4_ArtMesh181',
  'Param_Angle_Rotation_5_ArtMesh181',
];

/**
 * Wraps CubismPhysics evaluation to allow toggling physics and scaling
 * Hair, Clothing, and Accessory physics intensities without mutating miara_pro_t03.physics3.json.
 */
export class MiaraPhysicsController {
  constructor() {
    this.physics = null;
    this._origEvaluate = null;
    this.config = {
      enabled: true,
      hairIntensity: 1,
      clothingIntensity: 1,
      accessoryIntensity: 1,
    };
  }

  attach(internalModel) {
    this.detach();
    if (!internalModel?.physics) return;
    this.physics = internalModel.physics;
    this._origEvaluate = this.physics.evaluate.bind(this.physics);

    this.physics.evaluate = (coreModel, dt) => {
      if (!this.config.enabled) return;

      const { hairIntensity, clothingIntensity, accessoryIntensity } = this.config;
      const needsScaling =
        hairIntensity !== 1 || clothingIntensity !== 1 || accessoryIntensity !== 1;

      if (!needsScaling) {
        this._origEvaluate(coreModel, dt);
        return;
      }

      const preValues = new Map();
      const snapshot = (list) => {
        for (const id of list) {
          preValues.set(id, coreModel.getParameterValueById(id));
        }
      };

      if (hairIntensity !== 1) snapshot(HAIR_PHYSICS_PARAMS);
      if (clothingIntensity !== 1) snapshot(CLOTHING_PHYSICS_PARAMS);
      if (accessoryIntensity !== 1) snapshot(ACCESSORY_PHYSICS_PARAMS);

      this._origEvaluate(coreModel, dt);

      const scaleGroup = (list, scale) => {
        if (scale === 1) return;
        for (const id of list) {
          const pre = preValues.get(id) ?? 0;
          const post = coreModel.getParameterValueById(id);
          const idx = coreModel.getParameterIndex(id);
          if (idx < 0) continue;
          const min = coreModel.getParameterMinimumValue(idx);
          const max = coreModel.getParameterMaximumValue(idx);
          const next = Math.max(min, Math.min(max, pre + (post - pre) * scale));
          coreModel.setParameterValueById(id, next);
        }
      };

      scaleGroup(HAIR_PHYSICS_PARAMS, hairIntensity);
      scaleGroup(CLOTHING_PHYSICS_PARAMS, clothingIntensity);
      scaleGroup(ACCESSORY_PHYSICS_PARAMS, accessoryIntensity);
    };
  }

  setConfig(partial) {
    this.config = { ...this.config, ...partial };
  }

  detach() {
    if (this.physics && this._origEvaluate) {
      this.physics.evaluate = this._origEvaluate;
    }
    this.physics = null;
    this._origEvaluate = null;
  }
}
