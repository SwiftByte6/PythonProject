export const MIARA_MODEL_URL = '/miara_en/runtime/miara_pro_t03.model3.json';

export const MIARA_MOTIONS = [
  {
    id: 'Idle',
    group: 'Idle',
    index: 0,
    file: 'motion/Scene1.motion3.json',
    label: 'Scene 1 — Idle',
    duration: 2.633,
    description: 'Gentle standing idle sway with subtle fairy float and water shimmer.',
  },
  {
    id: 'Tap',
    group: 'Tap',
    index: 0,
    file: 'motion/Scene2.motion3.json',
    label: 'Scene 2 — Tap',
    duration: 5.167,
    description: 'Expressive multi-limb reaction sequence from Scene2.motion3.json.',
  },
  {
    id: 'Flic',
    group: 'Flic',
    index: 0,
    file: 'motion/Scene3.motion3.json',
    label: 'Scene 3 — Flic',
    duration: 5.0,
    description: 'Dynamic full-body and fairy motion sequence from Scene3.motion3.json.',
  },
];

export const STUDIO_BACKGROUNDS = [
  {
    id: 'subtle_studio',
    label: 'Studio Mist',
    style: 'radial-gradient(circle at 50% 38%, #f8fafc 0%, #e2e8f0 58%, #cbd5e1 100%)',
    isDark: false,
  },
  {
    id: 'warm_cream',
    label: 'Warm Cream',
    style: 'radial-gradient(circle at 50% 40%, #fffdf7 0%, #f7f3df 65%, #ebe4c4 100%)',
    isDark: false,
  },
  {
    id: 'slate_dark',
    label: 'Studio Dark',
    style: 'radial-gradient(circle at 50% 35%, #1e293b 0%, #0f172a 65%, #020617 100%)',
    isDark: true,
  },
  {
    id: 'soft_aqua',
    label: 'Soft Aqua',
    style: 'radial-gradient(circle at 50% 35%, #f0fdfa 0%, #ccfbf1 52%, #bae6fd 100%)',
    isDark: false,
  },
  {
    id: 'transparent_grid',
    label: 'Transparent Grid',
    style:
      'repeating-conic-gradient(#e2e8f0 0% 25%, #f8fafc 0% 50%) 50% / 24px 24px',
    isDark: false,
  },
];

/**
 * Verified Part definitions from miara_pro_t03.cdi3.json & texture_00.png audit.
 */
export const MIARA_CLOTHING_PARTS = [
  {
    id: 'PartChestClothLRotation',
    alsoToggle: ['ArtMesh76_Skinning'],
    label: 'Chest Cloth Ribbon (Left)',
    group: 'accessory',
    safeToHide: true,
    note: 'Independent front chest ribbon mesh; safe to toggle cleanly.',
  },
  {
    id: 'PartChestClothRRotation',
    alsoToggle: ['ArtMesh77_Skinning'],
    label: 'Chest Cloth Ribbon (Right)',
    group: 'accessory',
    safeToHide: true,
    note: 'Independent front chest ribbon mesh; safe to toggle cleanly.',
  },
  {
    id: 'PartWingBackLRotation',
    alsoToggle: ['ArtMesh109_Skinning'],
    label: 'Back Feather Wing (Left)',
    group: 'accessory',
    safeToHide: true,
    note: 'Independent back ornament mesh.',
  },
  {
    id: 'PartWingBackRRotation',
    alsoToggle: ['ArtMesh108_Skinning'],
    label: 'Back Feather Wing (Right)',
    group: 'accessory',
    safeToHide: true,
    note: 'Independent back ornament mesh.',
  },
  {
    id: 'PartHairAccFront',
    alsoToggle: [],
    label: 'Front Hair Accessory',
    group: 'accessory',
    safeToHide: true,
    note: 'Hair ornament above the bangs.',
  },
  {
    id: 'PartBust',
    alsoToggle: [],
    label: 'Bust / Upper Bodice',
    group: 'clothing',
    safeToHide: false,
    note: 'Blue/gold bodice top is painted directly onto the bust ArtMesh (no bare skin underneath).',
  },
  {
    id: 'PartTrunk',
    alsoToggle: [],
    label: 'Trunk / Waist Corset',
    group: 'clothing',
    safeToHide: false,
    note: 'Dark corset and lower torso garment are baked into the trunk ArtMesh.',
  },
  {
    id: 'PartLowerBody',
    alsoToggle: [],
    label: 'Lower Body / Skirt & Peplum',
    group: 'clothing',
    safeToHide: false,
    note: 'Skirt, peplum frills, and hip garments; no complete hip/pelvis skin artwork underneath.',
  },
  {
    id: 'PartArmL',
    alsoToggle: ['PartHandL'],
    label: 'Left Arm & Sheer Sleeve',
    group: 'body_clothing',
    safeToHide: false,
    note: 'Sheer sleeve cuff shares mesh hierarchy with the left arm.',
  },
  {
    id: 'PartArmR',
    alsoToggle: [],
    label: 'Right Arm & Sheer Sleeve',
    group: 'body_clothing',
    safeToHide: false,
    note: 'Sheer sleeve cuff shares mesh hierarchy with the right arm.',
  },
  {
    id: 'PartLegL',
    alsoToggle: [],
    label: 'Left Leg, Stocking & Boot',
    group: 'body_clothing',
    safeToHide: false,
    note: 'Upper thigh transitions directly into stocking/ribbon/boot ArtMeshes.',
  },
  {
    id: 'PartLegR',
    alsoToggle: [],
    label: 'Right Leg, Stocking & Boot',
    group: 'body_clothing',
    safeToHide: false,
    note: 'Upper thigh transitions directly into stocking/ribbon/boot ArtMeshes.',
  },
];

export const MIARA_SCENE_PARTS = [
  {
    id: 'PartBackgroundAll',
    alsoToggle: [
      'PartBackground',
      'PartWaterSurface',
      'PartWaterSurfaceUpper',
      'PartWaterSurfaceBack',
      'PartWaterSurfaceUnder',
      'PartWaterSurfaceReflection',
      'PartSparkle',
    ],
    label: 'Built-in Water & Backdrop Scene',
  },
  {
    id: 'PartFairy',
    alsoToggle: [
      'PartFairyBody',
      'PartFairyUpperWingL',
      'PartFairyLowerWingL',
      'PartFairyUpperWingR',
      'PartFairyLowerWingR',
      'ArtMesh179_Skinning',
      'PartWingL2Rotation',
      'ArtMesh181_Skinning',
      'PartWingR2Rotation',
    ],
    label: 'Fairy Companion',
  },
];

export const MIARA_OUTFIT_PRESETS = [
  {
    id: 'original',
    name: 'Original Outfit',
    available: true,
    description: 'Full default outfit from miara_pro_t03 with all clothing and accessories visible.',
    hiddenParts: [],
  },
  {
    id: 'accessories_off',
    name: 'Minimal (Accessories Off)',
    available: true,
    description:
      'Hides dangling front chest ribbons, back feathers, and front hair accessory without exposing missing skin.',
    hiddenParts: [
      'PartChestClothLRotation',
      'ArtMesh76_Skinning',
      'PartChestClothRRotation',
      'ArtMesh77_Skinning',
      'PartWingBackLRotation',
      'ArtMesh109_Skinning',
      'PartWingBackRRotation',
      'ArtMesh108_Skinning',
      'PartHairAccFront',
    ],
  },
  {
    id: 'base_body_blueprint',
    name: 'Base Body (Artwork Required)',
    available: false,
    description:
      'Non-explicit adult base-body configuration requires separate skin ArtMeshes painted in Cubism Editor (.cmo3) — not present in texture_00.png.',
    hiddenParts: [],
  },
];

/**
 * Audited missing underlying body artwork in miara_pro_t03.4096/texture_00.png.
 */
export const MIARA_BASE_BODY_AUDIT = {
  summary:
    'In miara_pro_t03.4096/texture_00.png, clothing is painted directly onto the primary body ArtMeshes rather than layered over a complete bare base body.',
  missingRegions: [
    'Chest & Bust (PartBust): Blue/white/gold bodice is baked directly onto the bust ArtMesh; no underlying skin texture exists.',
    'Midriff, Waist & Pelvis (PartTrunk): Dark brown/blue corset and hip band are baked into the trunk ArtMesh.',
    'Lower Torso & Hips (PartLowerBody): Covered by skirt and peplum ArtMeshes with no continuous hip/pelvis base anatomy beneath.',
    'Forearms (PartArmL / PartArmR): Long sheer sleeves and butterfly cuffs replace lower-arm skin.',
    'Lower Legs & Feet (PartLegL / PartLegR): Stockings, ribbons, and boots are painted directly onto leg meshes with no bare lower-leg/foot artwork underneath.',
  ],
  cubismWorkflow: [
    '1. Open public/miara_en/miara_pro_t04.cmo3 in Live2D Cubism Editor alongside a PSD containing a clean, non-explicit base body layer (e.g., simple neutral leotard/bodysuit or anatomical mannequin layer) separated from outfit layers.',
    '2. Bind the new base-body ArtMeshes to existing deformers (ParamBodyAngleX/Z, ParamBreath, ParamBust, ParamArmL/R, ParamLegL/R) so original rigging and physics stay intact.',
    '3. Keep each outfit in its own Part group (e.g., PartOutfitOriginal, PartOutfitCustom1, PartBaseBody) so outfits toggle via Part Opacity without hiding skin.',
    '4. Export an updated runtime .moc3 + texture atlas (e.g., public/miara_en/outfits/base_body/) and register it in MIARA_OUTFIT_PRESETS.',
  ],
};

/**
 * Custom clickable body regions in normalized model bounding-box coordinates [0..1]
 * (since miara_pro_t03.model3.json defines HitAreas: []).
 */
export const MIARA_CLICK_REGIONS = [
  { id: 'head', label: 'Head / Face', xMin: 0.34, xMax: 0.66, yMin: 0.05, yMax: 0.28, reactionEmotion: 'shy', motionGroup: 'Tap' },
  { id: 'fairy', label: 'Fairy Companion', xMin: 0.08, xMax: 0.35, yMin: 0.14, yMax: 0.42, reactionEmotion: 'curious', motionGroup: 'Flic' },
  { id: 'torso', label: 'Torso / Ribbons', xMin: 0.38, xMax: 0.62, yMin: 0.28, yMax: 0.49, reactionEmotion: 'surprised', motionGroup: 'Tap' },
  { id: 'arm_l', label: 'Left Arm / Sleeve', xMin: 0.58, xMax: 0.82, yMin: 0.28, yMax: 0.56, reactionEmotion: 'happy', motionGroup: 'Flic' },
  { id: 'arm_r', label: 'Right Arm / Sleeve', xMin: 0.2, xMax: 0.42, yMin: 0.28, yMax: 0.56, reactionEmotion: 'excited', motionGroup: 'Tap' },
  { id: 'legs', label: 'Skirt & Legs', xMin: 0.32, xMax: 0.68, yMin: 0.49, yMax: 0.96, reactionEmotion: 'embarrassed', motionGroup: 'Flic' },
];
