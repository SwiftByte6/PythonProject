const STORAGE_KEY = 'miara_studio_state_v1';

const DEFAULT_STATE = {
  customPresets: [],
  appearance: {
    outfitId: 'original',
    hiddenParts: [],
    hiddenDrawables: [],
    hideBackdrop: true,
    hideFairy: false,
  },
  animation: {
    activeScene: 'Idle',
    isPlaying: true,
    loop: true,
    speed: 1,
    blendWeight: 0.85,
  },
  physics: {
    enabled: true,
    hairIntensity: 1,
    clothingIntensity: 1,
    accessoryIntensity: 1,
  },
  interaction: {
    mouseTracking: true,
    eyeTracking: true,
    autoBlink: true,
    randomIdleExpressions: true,
    gentleHeadMovement: true,
    breathing: true,
    clickReactions: true,
  },
  studio: {
    backgroundId: 'subtle_studio',
    zoom: 1,
    openSections: ['character', 'emotions'],
  },
};

export function loadMiaraLocalState() {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return {
      customPresets: Array.isArray(parsed.customPresets) ? parsed.customPresets : [],
      appearance: { ...DEFAULT_STATE.appearance, ...(parsed.appearance || {}) },
      animation: { ...DEFAULT_STATE.animation, ...(parsed.animation || {}) },
      physics: { ...DEFAULT_STATE.physics, ...(parsed.physics || {}) },
      interaction: { ...DEFAULT_STATE.interaction, ...(parsed.interaction || {}) },
      studio: { ...DEFAULT_STATE.studio, ...(parsed.studio || {}) },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveMiaraLocalState(partial) {
  if (typeof window === 'undefined') return;
  try {
    const current = loadMiaraLocalState();
    const next = {
      ...current,
      ...partial,
      appearance: { ...current.appearance, ...(partial.appearance || {}) },
      animation: { ...current.animation, ...(partial.animation || {}) },
      physics: { ...current.physics, ...(partial.physics || {}) },
      interaction: { ...current.interaction, ...(partial.interaction || {}) },
      studio: { ...current.studio, ...(partial.studio || {}) },
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore localStorage quota/private-mode errors
  }
}

export function getDefaultMiaraState() {
  return DEFAULT_STATE;
}
