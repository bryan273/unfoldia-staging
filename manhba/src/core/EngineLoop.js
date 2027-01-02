/**
 * EngineLoop
 * Fixed-step simulation (30 Hz) + variable requestAnimationFrame render loop (60 Hz)
 * with transparent cold-start / TTI / long-frame diagnostics and worldClock / freezeMainWorldPass support.
 */

export const SIM_DT = 1 / 30;
export const MAX_ACCUMULATOR_S = 0.1;
const LONG_FRAME_THRESHOLD_MS = 50.0;
const MAX_RECORDED_LONG_FRAMES = 64;

export class EngineLoop {
  constructor({ kernel, dprGovernor } = {}) {
    this.kernel = kernel;
    this.dprGovernor = dprGovernor;
    this._running = false;
    this._rafId = 0;
    this._lastTimeMs = 0;
    this._accumulator = 0;
    this._frameCount = 0;
    this._maxHistory = 60;
    this._frameHistory = new Float64Array(this._maxHistory);
    this._frameCursor = 0;
    this._frameRingCount = 0;
    this._steadyHistory = new Float64Array(this._maxHistory);
    this._steadyCursor = 0;
    this._steadyRingCount = 0;
    this._workHistory = new Float64Array(this._maxHistory);
    this._workCursor = 0;
    this._workRingCount = 0;
    this._sortScratch = new Float64Array(this._maxHistory);
    this._lastWorkMs = 0;

    // Honest cold-start & spike diagnostics (never hidden or discarded)
    this._bootOriginMs = this._nowMs();
    this.coldStartFirstFrameMs = null;
    this.ttiMs = null;
    this._steadyStreak = 0;
    this.longFrames = [];
    this.totalLongFrameCount = 0;

    this._boundTick = this._onRaf.bind(this);
  }

  _nowMs() {
    return typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTimeMs = this._nowMs();
    this._accumulator = 0;
    if (typeof requestAnimationFrame === 'function') {
      this._rafId = requestAnimationFrame(this._boundTick);
    }
  }

  stop() {
    if (!this._running) return;
    this._running = false;
    if (this._rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._rafId);
    }
    this._rafId = 0;
  }

  _onRaf(nowMs) {
    if (!this._running) return;
    const rawMs = Math.max(0, nowMs - this._lastTimeMs);
    this._lastTimeMs = nowMs;
    const dt = Math.min(rawMs / 1000, MAX_ACCUMULATOR_S);

    this.stepForTest(dt, rawMs, nowMs);

    if (this._running && typeof requestAnimationFrame === 'function') {
      this._rafId = requestAnimationFrame(this._boundTick);
    }
  }

  stepForTest(dt, rawFrameMs = undefined, nowMs = undefined) {
    const safeDt = Math.min(Math.max(Number(dt) || 0, 0), MAX_ACCUMULATOR_S);
    const frameMs = rawFrameMs !== undefined ? rawFrameMs : safeDt * 1000;
    const clockNow = nowMs !== undefined ? nowMs : this._nowMs();

    this._frameCount++;

    if (this.coldStartFirstFrameMs === null) {
      this.coldStartFirstFrameMs = Number(Math.max(0, clockNow).toFixed(2));
    }

    if (frameMs > 0) {
      this._frameHistory[this._frameCursor] = frameMs;
      this._frameCursor = (this._frameCursor + 1) % this._maxHistory;
      if (this._frameRingCount < this._maxHistory) this._frameRingCount++;

      if (frameMs > LONG_FRAME_THRESHOLD_MS) {
        this.totalLongFrameCount++;
        if (this.longFrames.length < MAX_RECORDED_LONG_FRAMES) {
          this.longFrames.push({
            frame: this._frameCount,
            durationMs: Number(frameMs.toFixed(2)),
            atMs: Number(Math.max(0, clockNow).toFixed(1)),
          });
        }
      }

      if (this.ttiMs === null) {
        if (frameMs <= 35.0) {
          this._steadyStreak++;
          if (this._steadyStreak >= 10) {
            this.ttiMs = Number(Math.max(0, clockNow).toFixed(2));
          }
        } else {
          this._steadyStreak = 0;
        }
      }

      if (this.ttiMs !== null) {
        this._steadyHistory[this._steadyCursor] = frameMs;
        this._steadyCursor = (this._steadyCursor + 1) % this._maxHistory;
        if (this._steadyRingCount < this._maxHistory) this._steadyRingCount++;
      }
    }

    const kernel = this.kernel;
    if (!kernel) {
      if (this.dprGovernor && frameMs > 0) {
        this.dprGovernor.recordFrame(frameMs, nowMs);
      }
      return;
    }

    const inputManager = kernel.inputManager;
    const cameraDirector = kernel.cameraDirector;
    const interactionController = kernel.interactionController;
    const activeRegion = kernel.activeRegion;
    const renderer = kernel.renderer;

    const rawScale = kernel.worldClock?.getTimeScale?.() ?? kernel.worldClock?.timeScale;
    const timeScale = Number.isFinite(rawScale) ? Math.max(0, Math.min(2.0, rawScale)) : 1.0;
    const topUi = kernel.uiRouter?.getCurrentContext?.();
    const freezeMainWorldPass = Boolean(topUi?.descriptor?.freezeMainWorldPass);

    const workStart = this._nowMs();

    if (inputManager && typeof inputManager.update === 'function') {
      inputManager.update(safeDt);
    }

    const simDtBudget = freezeMainWorldPass ? 0 : safeDt * timeScale;
    if (simDtBudget > 0) {
      this._accumulator = Math.min(this._accumulator + simDtBudget, MAX_ACCUMULATOR_S);
      while (this._accumulator >= SIM_DT) {
        const move = inputManager && typeof inputManager.getMovementVector === 'function'
          ? inputManager.getMovementVector(Boolean(activeRegion?.isCarrying))
          : null;

        if (move && move.isMoving && activeRegion?.playerAnchor) {
          activeRegion.playerAnchor.position.x += move.dirX * move.speed * SIM_DT;
          activeRegion.playerAnchor.position.z += move.dirZ * move.speed * SIM_DT;
          if (Math.hypot(move.dirX, move.dirZ) > 0.001) {
            activeRegion.playerAnchor.rotation.y = Math.atan2(move.dirX, move.dirZ);
          }
        }

        if (activeRegion && typeof activeRegion.fixedUpdate === 'function') {
          activeRegion.fixedUpdate(SIM_DT);
        }
        this._accumulator -= SIM_DT;
      }
    } else {
      this._accumulator = 0;
    }

    if (kernel.overrideUpdatable && typeof kernel.overrideUpdatable.update === 'function') {
      kernel.overrideUpdatable.update(safeDt);
    } else if (activeRegion && typeof activeRegion.update === 'function' && !freezeMainWorldPass) {
      // When timeScale === 0 (e.g. RENOVATION_STUDIO), pass 0 so world simulation pauses
      // while ZonePortalCuller visibility still refreshes for isometric camera editing.
      activeRegion.update(safeDt * timeScale);
    }

    if (cameraDirector && typeof cameraDirector.update === 'function') {
      cameraDirector.update(
        safeDt,
        activeRegion?.playerAnchor || null,
        activeRegion?.cameraColliders || activeRegion?.colliders || [],
        activeRegion?.occludableMeshes || []
      );
    }

    if (!kernel.overrideScene && !freezeMainWorldPass && interactionController && typeof interactionController.update === 'function') {
      interactionController.update(
        safeDt,
        activeRegion?.playerAnchor || null,
        cameraDirector?.activeCamera || null,
        activeRegion?.cameraColliders || null
      );
    }

    const renderScene = kernel.overrideScene || activeRegion?.scene || null;
    if (renderer && renderScene && cameraDirector?.activeCamera) {
      renderer.info.reset();
      renderer.render(renderScene, cameraDirector.activeCamera);
    }

    const workMs = Math.max(0, this._nowMs() - workStart);
    this._lastWorkMs = workMs;
    this._workHistory[this._workCursor] = workMs;
    this._workCursor = (this._workCursor + 1) % this._maxHistory;
    if (this._workRingCount < this._maxHistory) this._workRingCount++;

    if (this.dprGovernor) {
      if (renderer) {
        const dprBudgetMs = frameMs > 18.0 ? frameMs : workMs;
        this.dprGovernor.recordFrame(dprBudgetMs, nowMs);
      } else if (frameMs > 0) {
        this.dprGovernor.recordFrame(frameMs, nowMs);
      }
    }
  }

  getDiagnostics() {
    return {
      coldStartFirstFrameMs: this.coldStartFirstFrameMs,
      ttiMs: this.ttiMs,
      totalLongFrameCount: this.totalLongFrameCount,
      longFrames: [...this.longFrames],
    };
  }

  getFpsSnapshot() {
    const workLen = this._workRingCount;
    let workSum = 0;
    for (let i = 0; i < workLen; i++) {
      workSum += this._workHistory[i];
    }
    const avgWorkMs = workLen > 0 ? Number((workSum / workLen).toFixed(3)) : 0;
    const lastWorkMs = Number(this._lastWorkMs.toFixed(3));

    const len = this._frameRingCount;
    if (len === 0) {
      return {
        fps: 0,
        rawRollingFps: 0,
        steadyFps: 0,
        avgFrameMs: 0,
        p95FrameMs: 0,
        avgWorkMs,
        lastWorkMs,
        coldStartMs: this.coldStartFirstFrameMs,
        ttiMs: this.ttiMs,
        longFrameCount: this.totalLongFrameCount,
        frameCount: this._frameCount,
        running: this._running,
      };
    }

    let sum = 0;
    const scratch = this._sortScratch;
    for (let i = 0; i < len; i++) {
      const v = this._frameHistory[i];
      sum += v;
      scratch[i] = v;
    }
    const avgFrameMs = sum / len;
    // In-place insertion sort on small buffer (len <= 60, 0 allocations)
    for (let i = 1; i < len; i++) {
      const key = scratch[i];
      let j = i - 1;
      while (j >= 0 && scratch[j] > key) {
        scratch[j + 1] = scratch[j];
        j--;
      }
      scratch[j + 1] = key;
    }
    const p95Idx = Math.min(len - 1, Math.floor(len * 0.95));
    const p95FrameMs = scratch[p95Idx];
    const rawRollingFps = avgFrameMs > 0 ? Number((1000 / avgFrameMs).toFixed(2)) : 0;

    let steadyFps = rawRollingFps;
    const sLen = this._steadyRingCount;
    if (sLen >= 6) {
      let sSum = 0;
      for (let i = 0; i < sLen; i++) {
        sSum += this._steadyHistory[i];
      }
      const sAvg = sSum / sLen;
      steadyFps = sAvg > 0 ? Number((1000 / sAvg).toFixed(2)) : rawRollingFps;
    }

    return {
      fps: rawRollingFps,
      rawRollingFps,
      steadyFps,
      avgFrameMs: Number(avgFrameMs.toFixed(3)),
      p95FrameMs: Number(p95FrameMs.toFixed(3)),
      avgWorkMs,
      lastWorkMs,
      coldStartMs: this.coldStartFirstFrameMs,
      ttiMs: this.ttiMs,
      longFrameCount: this.totalLongFrameCount,
      frameCount: this._frameCount,
      running: this._running,
    };
  }
}
