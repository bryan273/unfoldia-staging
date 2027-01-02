/**
 * DynamicDPRGovernor
 * Adaptive Retina pixel ratio controller protecting 60 FPS on Apple M1 (8 GB Unified Memory).
 */

export const DPR_STEPS = Object.freeze([2.0, 1.75, 1.5, 1.25]);
export const WINDOW_SIZE = 30;
export const TRIM_HIGHEST_COUNT = 2;
export const STEP_DOWN_THRESHOLD_MS = 14.2;
export const STEP_DOWN_CONSECUTIVE_FRAMES = 20;
export const STEP_UP_THRESHOLD_MS = 9.5;
export const STEP_UP_CONSECUTIVE_FRAMES = 180;
export const STEP_UP_COOLDOWN_MS = 4000;
export const DPR_MODES = Object.freeze({
  ADAPTIVE: 'adaptive',
  FIXED_RETINA: 'fixed2',
  PERFORMANCE: 'perf125',
});

export class DynamicDPRGovernor {
  constructor({ renderer = null, nativeDpr = null, nowFn = null, mode = DPR_MODES.ADAPTIVE } = {}) {
    this.renderer = renderer;
    this._nowFn = typeof nowFn === 'function'
      ? nowFn
      : () => (typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now());

    const detectedDpr = nativeDpr != null
      ? Number(nativeDpr)
      : (typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio)
        ? window.devicePixelRatio
        : 1.0);

    this.nativeDpr = Number.isFinite(detectedDpr) && detectedDpr > 0 ? detectedDpr : 1.0;
    const capDpr = Math.min(this.nativeDpr, 2.0);

    if (capDpr < 1.25) {
      this.allowedSteps = [capDpr];
    } else {
      this.allowedSteps = DPR_STEPS.filter((step) => step <= capDpr);
      if (this.allowedSteps.length === 0) {
        this.allowedSteps = [capDpr];
      }
    }

    this.mode = DPR_MODES.ADAPTIVE;
    this._stepIndex = 0;
    this.currentDpr = this.allowedSteps[0];
    this._buffer = new Float64Array(WINDOW_SIZE);
    this._count = 0;
    this._cursor = 0;
    this._overBudgetFrames = 0;
    this._underBudgetFrames = 0;
    this.lastChangeMs = this._nowFn();

    if (mode && mode !== DPR_MODES.ADAPTIVE) {
      this.setMode(mode);
    } else if (this.renderer && typeof this.renderer.setPixelRatio === 'function') {
      this.renderer.setPixelRatio(this.currentDpr);
    }
  }

  setRenderer(renderer) {
    this.renderer = renderer;
    if (this.renderer && typeof this.renderer.setPixelRatio === 'function') {
      this.renderer.setPixelRatio(this.currentDpr);
    }
  }

  getMode() {
    return this.mode;
  }

  setMode(mode, nowMs = undefined) {
    const cleanMode =
      mode === DPR_MODES.FIXED_RETINA || mode === DPR_MODES.PERFORMANCE
        ? mode
        : DPR_MODES.ADAPTIVE;
    this.mode = cleanMode;
    if (cleanMode === DPR_MODES.FIXED_RETINA) {
      return this.forceDpr(Math.min(Math.max(this.nativeDpr, 1.0), 2.0), nowMs);
    }
    if (cleanMode === DPR_MODES.PERFORMANCE) {
      const perfDpr = this.allowedSteps[this.allowedSteps.length - 1] || 1.0;
      return this.forceDpr(Math.min(1.25, Math.max(1.0, perfDpr)), nowMs);
    }
    return this.forceDpr(this.allowedSteps[0], nowMs);
  }

  getAllowedSteps() {
    return [...this.allowedSteps];
  }

  getTrimmedMeanMs() {
    if (this._count === 0) return 0;
    const samples = [];
    for (let i = 0; i < this._count; i++) {
      samples.push(this._buffer[i]);
    }
    samples.sort((a, b) => a - b);
    const keepCount = samples.length > TRIM_HIGHEST_COUNT
      ? samples.length - TRIM_HIGHEST_COUNT
      : samples.length;
    let sum = 0;
    for (let i = 0; i < keepCount; i++) {
      sum += samples[i];
    }
    return sum / keepCount;
  }

  forceDpr(dpr, nowMs = undefined) {
    const target = Number(dpr);
    if (!Number.isFinite(target) || target <= 0) return this.currentDpr;

    const exactIdx = this.allowedSteps.indexOf(target);
    if (exactIdx !== -1) {
      this._stepIndex = exactIdx;
      this.currentDpr = this.allowedSteps[exactIdx];
    } else {
      let bestIdx = 0;
      let bestDiff = Infinity;
      for (let i = 0; i < this.allowedSteps.length; i++) {
        const diff = Math.abs(this.allowedSteps[i] - target);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestIdx = i;
        }
      }
      this._stepIndex = bestIdx;
      this.currentDpr = target;
    }

    this._overBudgetFrames = 0;
    this._underBudgetFrames = 0;
    this.lastChangeMs = nowMs !== undefined ? nowMs : this._nowFn();

    if (this.renderer && typeof this.renderer.setPixelRatio === 'function') {
      this.renderer.setPixelRatio(this.currentDpr);
    }
    return this.currentDpr;
  }

  recordFrame(frameMs, nowMs = undefined) {
    if (!Number.isFinite(frameMs) || frameMs < 0) return this.currentDpr;

    const now = nowMs !== undefined ? nowMs : this._nowFn();
    if (nowMs !== undefined && now < this.lastChangeMs) {
      this.lastChangeMs = now;
    }

    this._buffer[this._cursor] = frameMs;
    this._cursor = (this._cursor + 1) % WINDOW_SIZE;
    if (this._count < WINDOW_SIZE) {
      this._count++;
    }

    if (this.mode !== DPR_MODES.ADAPTIVE) {
      return this.currentDpr;
    }

    const trimmedMean = this.getTrimmedMeanMs();

    if (trimmedMean > STEP_DOWN_THRESHOLD_MS) {
      this._overBudgetFrames++;
      this._underBudgetFrames = 0;
      if (
        this._overBudgetFrames >= STEP_DOWN_CONSECUTIVE_FRAMES &&
        this._stepIndex < this.allowedSteps.length - 1
      ) {
        this._stepIndex++;
        this.currentDpr = this.allowedSteps[this._stepIndex];
        this._overBudgetFrames = 0;
        this._underBudgetFrames = 0;
        this.lastChangeMs = now;
        if (this.renderer && typeof this.renderer.setPixelRatio === 'function') {
          this.renderer.setPixelRatio(this.currentDpr);
        }
      }
    } else if (trimmedMean < STEP_UP_THRESHOLD_MS) {
      this._underBudgetFrames++;
      this._overBudgetFrames = 0;
      if (
        this._underBudgetFrames >= STEP_UP_CONSECUTIVE_FRAMES &&
        this._stepIndex > 0 &&
        now - this.lastChangeMs >= STEP_UP_COOLDOWN_MS
      ) {
        this._stepIndex--;
        this.currentDpr = this.allowedSteps[this._stepIndex];
        this._overBudgetFrames = 0;
        this._underBudgetFrames = 0;
        this.lastChangeMs = now;
        if (this.renderer && typeof this.renderer.setPixelRatio === 'function') {
          this.renderer.setPixelRatio(this.currentDpr);
        }
      }
    } else {
      // Hysteresis decay instead of hard 1-frame wipe: prevents alternating vsync drops from blinding step-down
      this._overBudgetFrames = Math.max(0, this._overBudgetFrames - 1);
      this._underBudgetFrames = Math.max(0, this._underBudgetFrames - 1);
    }

    return this.currentDpr;
  }
}
