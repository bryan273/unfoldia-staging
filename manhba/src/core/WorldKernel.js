/**
 * WorldKernel
 * Singleton owning the sole WebGLRenderer, EventBus, WorldClock, DynamicDPRGovernor,
 * AssetRegistry, EngineLoop, RegionStreamer, and SaveStoreV3.
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { DynamicDPRGovernor } from './DynamicDPRGovernor.js';
import { AssetRegistry, estimateSceneTextureVramMB } from './AssetRegistry.js';
import { EngineLoop } from './EngineLoop.js';
import { RegionStreamer } from '../world/RegionStreamer.js';
import { SaveStoreV3, isTestHarnessActive } from './SaveStoreV3.js';

export class EventBus {
  constructor() {
    this._listeners = new Map();
  }

  on(event, fn) {
    if (typeof fn !== 'function') return () => {};
    let set = this._listeners.get(event);
    if (!set) {
      set = new Set();
      this._listeners.set(event, set);
    }
    set.add(fn);
    return () => this.off(event, fn);
  }

  off(event, fn) {
    const set = this._listeners.get(event);
    if (!set) return;
    set.delete(fn);
    if (set.size === 0) {
      this._listeners.delete(event);
    }
  }

  emit(event, payload) {
    const set = this._listeners.get(event);
    if (!set) return;
    for (const fn of [...set]) {
      fn(payload);
    }
  }
}

export class WorldClock {
  constructor({ timeScale = 1.0, eventBus = null } = {}) {
    this.timeScale = Number.isFinite(timeScale) ? Math.max(0, Math.min(2.0, timeScale)) : 1.0;
    this.eventBus = eventBus;
  }

  setTimeScale(nextScale) {
    const clamped = Number.isFinite(Number(nextScale))
      ? Math.max(0, Math.min(2.0, Number(nextScale)))
      : 1.0;
    if (this.timeScale !== clamped) {
      const previousTimeScale = this.timeScale;
      this.timeScale = clamped;
      this.eventBus?.emit?.('clock:timescale-changed', {
        timeScale: clamped,
        previousTimeScale,
      });
    }
    return this.timeScale;
  }

  getTimeScale() {
    return this.timeScale;
  }
}

export class WorldKernel {
  constructor({ canvas = null, onError = null } = {}) {
    this.eventBus = new EventBus();
    this.worldClock = new WorldClock({ timeScale: 1.0, eventBus: this.eventBus });
    this.onError = onError;
    this.renderer = null;
    this.canvas = null;

    this.dprGovernor = new DynamicDPRGovernor();
    this.assetRegistry = new AssetRegistry();
    this.saveStore = new SaveStoreV3();
    this.engineLoop = new EngineLoop({ kernel: this, dprGovernor: this.dprGovernor });
    this.regionStreamer = new RegionStreamer({ kernel: this, assetRegistry: this.assetRegistry });

    this.audio = null;
    this.cameraDirector = null;
    this.inputManager = null;
    this.interactionController = null;
    this.settingsOverlay = null;
    this.activeRegion = null;
    this.overrideScene = null;
    this.overrideUpdatable = null;
    this.debugTelemetryVisible = false;
    this._boundResize = null;
    this._vramCache = {
      sceneUuid: null,
      childVersion: -1,
      texturesCount: -1,
      valueMB: 0,
      dirty: true,
    };
    this.eventBus.on('region:changed', () => this.invalidateVramCache());
    this.eventBus.on('inn:renovation-updated', () => this.invalidateVramCache());
    this.eventBus.on('inn:stage-changed', () => this.invalidateVramCache());

    if (canvas) {
      this.init({ canvas, onError });
    }
  }

  init({ canvas, onError = null } = {}) {
    if (onError) this.onError = onError;
    if (this.renderer) return this;

    try {
      this.canvas = canvas;
      const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        stencil: false,
        depth: true,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.info.autoReset = false;

      this.renderer = renderer;
      this.dprGovernor.setRenderer(renderer);

      if (typeof window !== 'undefined') {
        const w = Math.max(1, window.innerWidth || canvas.clientWidth || 1280);
        const h = Math.max(1, window.innerHeight || canvas.clientHeight || 720);
        renderer.setSize(w, h, false);

        if (typeof window.location?.search === 'string') {
          const params = new URLSearchParams(window.location.search);
          if (params.get('debug') === '1' && isTestHarnessActive()) {
            this.debugTelemetryVisible = true;
          }
        }

        this._boundResize = () => {
          const width = Math.max(1, window.innerWidth || 1280);
          const height = Math.max(1, window.innerHeight || 720);
          this.renderer?.setSize(width, height, false);
          this.cameraDirector?.onResize?.(width / height);
        };
        window.addEventListener('resize', this._boundResize);

        this._installGlobalTelemetry();
      }
    } catch (err) {
      if (typeof this.onError === 'function') {
        this.onError(err);
      } else {
        throw err;
      }
    }

    return this;
  }

  setDebugTelemetryVisible(visible) {
    const next = Boolean(visible);
    if (this.debugTelemetryVisible !== next) {
      this.debugTelemetryVisible = next;
      this.eventBus.emit('debug:telemetry-toggled', { visible: next });
    }
    return this.debugTelemetryVisible;
  }

  toggleDebugTelemetry() {
    return this.setDebugTelemetryVisible(!this.debugTelemetryVisible);
  }

  _installGlobalTelemetry() {
    if (typeof window === 'undefined') return;
    const api = {
      getDprMode: () => this.dprGovernor.getMode(),
      getDebugTelemetryVisible: () => this.debugTelemetryVisible,
      getWorldClock: () => this.worldClock,
      getAudio: () => this.audio,
      getEngineDiagnostics: () => this.engineLoop.getDiagnostics(),
      getTelemetry: () => {
        const stats = this.getStats();
        const rigState = this.cameraDirector?.getState?.() || null;
        return {
          activeRegionId: this.activeRegion?.regionId || null,
          calls: stats.calls,
          triangles: stats.triangles,
          geometries: stats.geometries,
          textures: stats.textures,
          programs: stats.programs,
          estimatedVramMB: stats.estimatedVramMB,
          dpr: stats.dpr,
          dprMode: this.dprGovernor.getMode(),
          timeScale: this.worldClock.getTimeScale(),
          rig: rigState?.rigId || null,
        };
      },
      getCameraDirector: () => this.cameraDirector,
      getInputState: () => this.inputManager?.getState?.() || null,
      getFpsSnapshot: () => this.engineLoop.getFpsSnapshot(),
      getActiveRegion: () => this.activeRegion,
      getNpcDirector: () => this.activeRegion?.npcDirector || null,
    };
    if (isTestHarnessActive()) {
      api.switchRegion = async (regionId, spawnPose) => {
        await this.regionStreamer.switchTo(regionId, spawnPose);
      };
      api.setDprMode = (mode) => this.dprGovernor.setMode(mode);
      api.setDebugTelemetryVisible = (v) => this.setDebugTelemetryVisible(v);
    }
    window.__V3_KERNEL__ = api;
  }

  getRenderer() {
    return this.renderer;
  }

  attachCameraDirector(cameraDirector) {
    this.cameraDirector = cameraDirector;
    if (typeof window !== 'undefined' && cameraDirector?.onResize) {
      const w = Math.max(1, window.innerWidth || 1280);
      const h = Math.max(1, window.innerHeight || 720);
      cameraDirector.onResize(w / h);
    }
    return this;
  }

  attachInputManager(inputManager) {
    this.inputManager = inputManager;
    return this;
  }

  attachInteractionController(interactionController) {
    this.interactionController = interactionController;
    if (this.activeRegion?.interactables && interactionController?.setInteractables) {
      interactionController.setInteractables(this.activeRegion.interactables);
    }
    return this;
  }

  invalidateVramCache() {
    this._vramCache.dirty = true;
  }

  setOverrideScene(scene = null, updatable = null) {
    this.overrideScene = scene || null;
    this.overrideUpdatable = updatable || null;
    this.invalidateVramCache();
    return this;
  }

  getStats() {
    const info = this.renderer?.info;
    const targetScene = this.overrideScene || this.activeRegion?.scene || null;
    let estimatedVramMB = 0;
    if (targetScene) {
      const childVersion = targetScene.children?.length ?? 0;
      const texturesCount = info?.memory?.textures ?? -1;
      const cache = this._vramCache;
      if (
        cache.dirty ||
        cache.sceneUuid !== targetScene.uuid ||
        cache.childVersion !== childVersion ||
        cache.texturesCount !== texturesCount
      ) {
        cache.sceneUuid = targetScene.uuid;
        cache.childVersion = childVersion;
        cache.texturesCount = texturesCount;
        cache.valueMB = Number(estimateSceneTextureVramMB(targetScene).toFixed(3));
        cache.dirty = false;
      }
      estimatedVramMB = cache.valueMB;
    }

    return {
      calls: info?.render?.calls ?? 0,
      triangles: info?.render?.triangles ?? 0,
      geometries: info?.memory?.geometries ?? 0,
      textures: info?.memory?.textures ?? 0,
      programs: Array.isArray(info?.programs) ? info.programs.length : 0,
      dpr: this.dprGovernor.currentDpr,
      estimatedVramMB,
    };
  }

  dispose() {
    this.engineLoop.stop();
    if (typeof window !== 'undefined' && this._boundResize) {
      window.removeEventListener('resize', this._boundResize);
      this._boundResize = null;
    }
    if (this.activeRegion) {
      this.activeRegion.scope?.dispose?.(this.activeRegion.scene);
      this.activeRegion.dispose?.();
      this.activeRegion = null;
    }
    this.settingsOverlay?.dispose?.();
    this.audio?.dispose?.();
    this.inputManager?.dispose?.();
    this.interactionController?.dispose?.();
    this.renderer?.dispose?.();
    this.renderer = null;
  }
}
