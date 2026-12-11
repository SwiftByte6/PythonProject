import { MIARA_MOTIONS } from './modelConfig';

/**
 * Manages Miara's 3 supplied motion scenes (Scene1 Idle, Scene2 Tap, Scene3 Flic),
 * Play/Pause/Stop, Loop toggle, Playback Speed, and Motion Blend Weight.
 */
export class MiaraAnimationController {
  constructor() {
    this.model = null;
    this.internalModel = null;
    this._origUpdate = null;
    this._origMotionUpdate = null;
    this.state = {
      activeScene: 'Idle',
      isPlaying: true,
      loop: true,
      speed: 1,
      blendWeight: 0.85,
    };
    this.elapsedSec = 0;
    this.onStateChange = null;
  }

  attach(live2dModel, { onStateChange } = {}) {
    this.detach();
    if (!live2dModel?.internalModel) return;

    this.model = live2dModel;
    this.internalModel = live2dModel.internalModel;
    this.onStateChange = onStateChange || null;

    const internalModel = this.internalModel;
    const motionManager = internalModel.motionManager;

    this._origUpdate = internalModel.update.bind(internalModel);
    this._origMotionUpdate = motionManager.update.bind(motionManager);

    // Wrap motionManager.update for blend weight + pause/stop handling
    motionManager.update = (coreModel, now) => {
      if (!this.state.isPlaying) {
        return false;
      }

      const preSnapshot =
        this.state.blendWeight < 0.99 ? Float32Array.from(coreModel._parameterValues || []) : null;

      const updated = this._origMotionUpdate(coreModel, now);

      if (updated && preSnapshot && coreModel._parameterValues) {
        const w = Math.max(0, Math.min(1, this.state.blendWeight));
        const vals = coreModel._parameterValues;
        for (let i = 0; i < vals.length; i++) {
          vals[i] = preSnapshot[i] + (vals[i] - preSnapshot[i]) * w;
        }
      }
      return updated;
    };

    // Wrap internalModel.update to apply playback speed cleanly & non-looping finish return
    let virtualNow = performance.now();
    internalModel.update = (dt, _now) => {
      const scaledDt = this.state.isPlaying ? dt * this.state.speed : dt * 0.001;
      virtualNow += this.state.isPlaying ? dt * this.state.speed : 0;

      if (this.state.isPlaying && this.state.activeScene !== 'NONE') {
        this.elapsedSec += (dt * this.state.speed) / 1000;
        const meta = MIARA_MOTIONS.find((m) => m.id === this.state.activeScene);
        if (!this.state.loop && meta && this.elapsedSec >= meta.duration) {
          if (this.state.activeScene !== 'Idle') {
            this.playScene('Idle', { force: true });
          } else {
            this.pause();
          }
        }
      }

      this._origUpdate(this.state.isPlaying ? scaledDt : dt, virtualNow);
    };
  }

  async playScene(group = 'Idle', { force = true } = {}) {
    if (!this.model) return false;
    this.elapsedSec = 0;
    this.state = { ...this.state, activeScene: group, isPlaying: true };
    const priority = force ? 3 : 2;
    const started = await this.model.motion(group, 0, priority);
    if (this.onStateChange) this.onStateChange({ ...this.state });
    return Boolean(started);
  }

  play() {
    if (!this.model) return;
    if (this.state.activeScene === 'NONE') {
      this.playScene('Idle', { force: true });
      return;
    }
    this.state = { ...this.state, isPlaying: true };
    if (this.onStateChange) this.onStateChange({ ...this.state });
  }

  pause() {
    this.state = { ...this.state, isPlaying: false };
    if (this.onStateChange) this.onStateChange({ ...this.state });
  }

  stop() {
    if (this.internalModel?.motionManager) {
      try {
        this.internalModel.motionManager.stopAllMotions();
      } catch {
        // Ignore stop errors
      }
    }
    this.elapsedSec = 0;
    this.state = { ...this.state, activeScene: 'NONE', isPlaying: false };
    if (this.onStateChange) this.onStateChange({ ...this.state });
  }

  returnToIdle() {
    return this.playScene('Idle', { force: true });
  }

  setLoop(loop) {
    this.state = { ...this.state, loop: Boolean(loop) };
    if (this.onStateChange) this.onStateChange({ ...this.state });
  }

  setSpeed(speed) {
    const clamped = Math.max(0.25, Math.min(2, Number(speed) || 1));
    this.state = { ...this.state, speed: clamped };
    if (this.onStateChange) this.onStateChange({ ...this.state });
  }

  setBlendWeight(blendWeight) {
    const clamped = Math.max(0, Math.min(1, Number(blendWeight) || 0.85));
    this.state = { ...this.state, blendWeight: clamped };
    if (this.onStateChange) this.onStateChange({ ...this.state });
  }

  getState() {
    return { ...this.state };
  }

  detach() {
    if (this.internalModel) {
      if (this._origUpdate) {
        this.internalModel.update = this._origUpdate;
      }
      if (this.internalModel.motionManager && this._origMotionUpdate) {
        this.internalModel.motionManager.update = this._origMotionUpdate;
      }
    }
    this._origUpdate = null;
    this._origMotionUpdate = null;
    this.model = null;
    this.internalModel = null;
    this.onStateChange = null;
  }
}
