/**
 * GardeningController
 * Physical herb-garden controller for 12 terraced soil beds + lakeside glowing spirit herbs
 * in inn_herb_garden (reg_11b_herbgarden).
 * Manages the 5-tool wheel (hoe, seeds, wateringCan, weeding, shears), wet/dry PBR soil
 * transitions, growth & harvest into InnSimulation, and Read-Modify-Write SaveStoreV3 sync.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { createFreshV3 } from '../../core/SaveStoreV3.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/gardening/GardeningController',
  phase: 'VS-M3',
  responsibility: '5-tool physical gardening, wet-soil PBR darkening, growth, harvest, and SaveStoreV3 RMW',
});

export const GARDEN_TOOLS = Object.freeze([
  'hoe',
  'seeds',
  'wateringCan',
  'weeding',
  'shears',
]);

export const SEED_CATALOG = Object.freeze({
  nguyet_lien: Object.freeze({
    id: 'nguyet_lien',
    nameKey: 'ing_nguyet_lien',
    growthHours: 6,
    baseYield: 2,
    glowColor: 0x6fd9c5,
  }),
  le_bi_ngan: Object.freeze({
    id: 'le_bi_ngan',
    nameKey: 'ing_le_bi_ngan',
    growthHours: 8,
    baseYield: 2,
    glowColor: 0xc9424b,
  }),
  lien_tam: Object.freeze({
    id: 'lien_tam',
    nameKey: 'ing_lien_tam',
    growthHours: 5,
    baseYield: 2,
    glowColor: 0x5ca494,
  }),
});

export const DRY_SOIL_COLOR = 0x6b4c35;
export const WET_SOIL_COLOR = 0x362417;
export const DRY_SOIL_ROUGHNESS = 0.92;
export const WET_SOIL_ROUGHNESS = 0.38;
export const GARDEN_OPEN_MAX_DISTANCE = 3.5;
export const GARDEN_OPEN_MIN_FACING_DOT = 0.35;

const DEFAULT_PLOT_POSITIONS = Object.freeze([
  ...Array.from({ length: 12 }, (_, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    return {
      plotId: `plot_${String(i + 1).padStart(2, '0')}`,
      zoneId: 'inn_herb_garden',
      position: { x: -6 + col * 4, y: 0.6 + row * 0.8, z: -38 - row * 6 },
      isSpiritHerbShore: false,
    };
  }),
  { plotId: 'spirit_nguyet_lien_01', zoneId: 'inn_herb_garden', position: { x: -12, y: 0.55, z: -48 }, isSpiritHerbShore: true, defaultHerbId: 'nguyet_lien' },
  { plotId: 'spirit_nguyet_lien_02', zoneId: 'inn_herb_garden', position: { x: -10, y: 0.55, z: -52 }, isSpiritHerbShore: true, defaultHerbId: 'nguyet_lien' },
  { plotId: 'spirit_nguyet_lien_03', zoneId: 'inn_herb_garden', position: { x: 10, y: 0.55, z: -48 }, isSpiritHerbShore: true, defaultHerbId: 'nguyet_lien' },
  { plotId: 'spirit_nguyet_lien_04', zoneId: 'inn_herb_garden', position: { x: 12, y: 0.55, z: -52 }, isSpiritHerbShore: true, defaultHerbId: 'nguyet_lien' },
  { plotId: 'spirit_le_bi_ngan_01', zoneId: 'inn_herb_garden', position: { x: -14, y: 0.55, z: -56 }, isSpiritHerbShore: true, defaultHerbId: 'le_bi_ngan' },
  { plotId: 'spirit_le_bi_ngan_02', zoneId: 'inn_herb_garden', position: { x: 14, y: 0.55, z: -56 }, isSpiritHerbShore: true, defaultHerbId: 'le_bi_ngan' },
]);

const _ctxRaycaster = new THREE.Raycaster();
const _ctxRayHits = [];
const _ctxCamDir = new THREE.Vector3();
const _ctxWorldPos = new THREE.Vector3();

function readPlotWorldPosition(plot) {
  if (!plot) return null;
  if (plot.worldPos && Number.isFinite(Number(plot.worldPos.x)) && Number.isFinite(Number(plot.worldPos.z))) {
    return {
      x: Number(plot.worldPos.x),
      y: Number(plot.worldPos.y) || 0,
      z: Number(plot.worldPos.z),
    };
  }
  if (plot.position && Number.isFinite(Number(plot.position.x)) && Number.isFinite(Number(plot.position.z))) {
    return {
      x: Number(plot.position.x),
      y: Number(plot.position.y) || 0,
      z: Number(plot.position.z),
    };
  }
  if (plot.soilMesh && typeof plot.soilMesh.getWorldPosition === 'function') {
    plot.soilMesh.getWorldPosition(_ctxWorldPos);
    return { x: _ctxWorldPos.x, y: _ctxWorldPos.y, z: _ctxWorldPos.z };
  }
  return null;
}

function readCameraForwardXZ(camera) {
  if (!camera) return null;
  if (typeof camera.getWorldDirection === 'function') {
    camera.getWorldDirection(_ctxCamDir);
  } else if (camera.forward) {
    _ctxCamDir.set(Number(camera.forward.x) || 0, Number(camera.forward.y) || 0, Number(camera.forward.z) || 0);
  } else if (camera.direction) {
    _ctxCamDir.set(Number(camera.direction.x) || 0, Number(camera.direction.y) || 0, Number(camera.direction.z) || 0);
  } else {
    return null;
  }
  const len = Math.hypot(_ctxCamDir.x, _ctxCamDir.z);
  if (len <= 1e-4) return null;
  return { x: _ctxCamDir.x / len, z: _ctxCamDir.z / len };
}

export function canOpenFromPlayerContext({
  controller = null,
  gardeningController = null,
  plots = null,
  regionId = null,
  zoneId = null,
  playerPos = null,
  camera = null,
  focusedTarget = null,
} = {}) {
  // Condition 1: Must physically be in inn_herb_garden (or reg_11b_herbgarden without another zone active)
  if (regionId && regionId !== 'reg_11_inn' && regionId !== 'reg_11b_herbgarden') {
    return { allowed: false, reason: 'WRONG_REGION', plot: null };
  }
  const inGardenZone = zoneId === 'inn_herb_garden' || (regionId === 'reg_11b_herbgarden' && (!zoneId || zoneId === 'inn_herb_garden'));
  if (!inGardenZone) {
    return { allowed: false, reason: 'WRONG_ZONE', plot: null };
  }

  // Condition 2: Player must be within <= 3.5 m (XZ planar) of an actual garden plot
  const px = Number(playerPos?.x);
  const pz = Number(playerPos?.z);
  if (!playerPos || !Number.isFinite(px) || !Number.isFinite(pz)) {
    return { allowed: false, reason: 'NO_PLAYER_POS', plot: null };
  }

  const sourceCtrl = controller || gardeningController || null;
  const rawPlots = plots || sourceCtrl?.plots || DEFAULT_PLOT_POSITIONS;
  const plotList = rawPlots instanceof Map ? Array.from(rawPlots.values()) : Array.from(rawPlots || []);
  const inRange = [];
  for (let i = 0; i < plotList.length; i++) {
    const plot = plotList[i];
    const pos = readPlotWorldPosition(plot);
    if (!pos) continue;
    const distXZ = Math.hypot(px - pos.x, pz - pos.z);
    if (distXZ <= GARDEN_OPEN_MAX_DISTANCE) {
      inRange.push({ plot, pos, distXZ });
    }
  }
  if (inRange.length === 0) {
    return { allowed: false, reason: 'TOO_FAR_FROM_PLOT', plot: null };
  }
  inRange.sort((a, b) => a.distXZ - b.distXZ);

  // Condition 3: Camera / raycast / focusedTarget must face the in-range plot
  const focusedMeta = focusedTarget?.interactable || focusedTarget?.userData?.interactable || null;
  const focusedAction = focusedMeta?.primaryAction || null;
  if (focusedAction === 'open_gardening' || focusedAction === 'harvest_spirit_herb') {
    const targetPlotId = focusedMeta.plotId || focusedMeta.id || null;
    const matched = targetPlotId
      ? inRange.find((entry) => entry.plot.plotId === targetPlotId)
      : inRange[0];
    if (matched) {
      return { allowed: true, reason: 'OK', plot: serializePlot(matched.plot) };
    }
  }

  if (camera) {
    // 3a) Direct center-screen Three.js raycast onto plot soilMesh / cropGroup
    const rayTargets = [];
    const meshToEntry = new Map();
    for (let i = 0; i < inRange.length; i++) {
      const entry = inRange[i];
      if (entry.plot.soilMesh) {
        rayTargets.push(entry.plot.soilMesh);
        meshToEntry.set(entry.plot.soilMesh, entry);
      }
      if (entry.plot.cropGroup) {
        rayTargets.push(entry.plot.cropGroup);
        meshToEntry.set(entry.plot.cropGroup, entry);
      }
    }
    if (rayTargets.length > 0 && camera.projectionMatrix && camera.matrixWorldInverse) {
      try {
        camera.updateMatrixWorld?.();
        _ctxRaycaster.setFromCamera({ x: 0, y: 0 }, camera);
        _ctxRaycaster.near = 0.05;
        _ctxRaycaster.far = 8.0;
        _ctxRayHits.length = 0;
        _ctxRaycaster.intersectObjects(rayTargets, true, _ctxRayHits);
        if (_ctxRayHits.length > 0) {
          let hitObj = _ctxRayHits[0].object;
          while (hitObj && !meshToEntry.has(hitObj)) {
            hitObj = hitObj.parent;
          }
          const hitEntry = hitObj ? meshToEntry.get(hitObj) : null;
          if (hitEntry) {
            return { allowed: true, reason: 'OK', plot: serializePlot(hitEntry.plot) };
          }
        }
      } catch {
        // Fallback to XZ forward alignment if mock camera lacks full matrices
      }
    }

    // 3b) Camera forward XZ alignment check dot(camForwardXZ, toPlotXZ) >= 0.35
    const camForwardXZ = readCameraForwardXZ(camera);
    if (camForwardXZ) {
      let bestEntry = null;
      let bestScore = -Infinity;
      for (let i = 0; i < inRange.length; i++) {
        const entry = inRange[i];
        const dx = entry.pos.x - px;
        const dz = entry.pos.z - pz;
        const dLen = Math.hypot(dx, dz);
        const dot = dLen < 0.25
          ? 1.0
          : (camForwardXZ.x * (dx / dLen)) + (camForwardXZ.z * (dz / dLen));
        if (dot >= GARDEN_OPEN_MIN_FACING_DOT) {
          const score = dot - entry.distXZ * 0.05;
          if (score > bestScore) {
            bestScore = score;
            bestEntry = entry;
          }
        }
      }
      if (bestEntry) {
        return { allowed: true, reason: 'OK', plot: serializePlot(bestEntry.plot) };
      }
    }
  }

  return { allowed: false, reason: 'NOT_FACING_PLOT', plot: null };
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function serializePlot(plot) {
  return {
    plotId: plot.plotId,
    zoneId: plot.zoneId || 'inn_herb_garden',
    tilled: Boolean(plot.tilled),
    seedId: plot.seedId || null,
    growth: Number(plot.growth) || 0,
    moisture: Number(plot.moisture) || 0,
    hasWeeds: Boolean(plot.hasWeeds),
    readyToHarvest: Boolean(plot.readyToHarvest),
    isSpiritHerbShore: Boolean(plot.isSpiritHerbShore),
    defaultHerbId: plot.defaultHerbId || null,
  };
}

export class GardeningController {
  constructor({
    kernel = null,
    innSimulation = null,
    gardenPlots = [],
    saveStore = null,
    eventBus = null,
    autoSave = undefined,
  } = {}) {
    this.kernel = kernel;
    this.innSimulation = innSimulation;
    this.saveStore = saveStore || kernel?.saveStore || null;
    this.eventBus = eventBus || kernel?.eventBus || null;
    this.autoSave = autoSave !== undefined ? Boolean(autoSave) : Boolean(kernel);

    this.selectedTool = 'hoe';
    this.selectedSeedId = 'nguyet_lien';
    this.activePlotId = 'plot_01';

    this.plots = new Map();
    this._ownedMaterials = [];
    this._unsubs = [];
    this._simAccumSec = 0;
    this._disposed = false;

    this._initPlots(gardenPlots);
    this._bindEventBus();
  }

  _initPlots(inputPlots) {
    const list = Array.isArray(inputPlots) ? inputPlots : [];
    for (const raw of list) {
      if (!raw || !raw.plotId) continue;
      this._registerPlot(raw);
    }

    // Ensure 12 terraced soil beds exist even in headless/unit test environments
    for (let i = 1; i <= 12; i++) {
      const plotId = `plot_${String(i).padStart(2, '0')}`;
      if (!this.plots.has(plotId)) {
        const col = (i - 1) % 4;
        const row = Math.floor((i - 1) / 4);
        const soilMaterial = new THREE.MeshStandardMaterial({
          color: DRY_SOIL_COLOR,
          roughness: DRY_SOIL_ROUGHNESS,
          metalness: 0.02,
        });
        this._ownedMaterials.push(soilMaterial);
        this._registerPlot({
          plotId,
          zoneId: 'inn_herb_garden',
          position: { x: -6 + col * 4, y: 0.6 + row * 0.8, z: -38 - row * 6 },
          soilMaterial,
          isSpiritHerbShore: false,
        });
      }
    }

    // Ensure lakeside glowing spirit herbs exist if not provided by compound
    const defaultSpiritNodes = [
      { plotId: 'spirit_nguyet_lien_01', defaultHerbId: 'nguyet_lien', x: -12, z: -48 },
      { plotId: 'spirit_nguyet_lien_02', defaultHerbId: 'nguyet_lien', x: -10, z: -52 },
      { plotId: 'spirit_nguyet_lien_03', defaultHerbId: 'nguyet_lien', x: 10, z: -48 },
      { plotId: 'spirit_nguyet_lien_04', defaultHerbId: 'nguyet_lien', x: 12, z: -52 },
      { plotId: 'spirit_le_bi_ngan_01', defaultHerbId: 'le_bi_ngan', x: -14, z: -56 },
      { plotId: 'spirit_le_bi_ngan_02', defaultHerbId: 'le_bi_ngan', x: 14, z: -56 },
    ];
    for (const node of defaultSpiritNodes) {
      if (!this.plots.has(node.plotId)) {
        this._registerPlot({
          plotId: node.plotId,
          zoneId: 'inn_herb_garden',
          position: { x: node.x, y: 0.55, z: node.z },
          isSpiritHerbShore: true,
          defaultHerbId: node.defaultHerbId,
        });
      }
    }

    if (!this.plots.has(this.activePlotId)) {
      const first = this.plots.keys().next();
      if (!first.done) this.activePlotId = first.value;
    }
  }

  _registerPlot(raw) {
    const isShore = Boolean(raw.isSpiritHerbShore);
    const defaultHerbId = raw.defaultHerbId || (isShore ? 'nguyet_lien' : null);

    let soilMaterial = raw.soilMaterial || null;
    if (!soilMaterial && raw.soilMesh && raw.soilMesh.material) {
      soilMaterial = raw.soilMesh.material;
    }

    const plot = {
      plotId: raw.plotId,
      zoneId: raw.zoneId || 'inn_herb_garden',
      position: raw.position ? { ...raw.position } : { x: 0, y: 0.5, z: -36 },
      tilled: isShore ? true : Boolean(raw.tilled),
      seedId: raw.seedId ?? (isShore ? defaultHerbId : null),
      growth: Number.isFinite(raw.growth) ? clamp(raw.growth, 0, 100) : (isShore ? 100 : 0),
      moisture: Number.isFinite(raw.moisture) ? clamp(raw.moisture, 0, 100) : (isShore ? 100 : 0),
      hasWeeds: isShore ? false : Boolean(raw.hasWeeds),
      readyToHarvest: isShore ? true : Boolean(raw.readyToHarvest),
      isSpiritHerbShore: isShore,
      defaultHerbId,
      soilMesh: raw.soilMesh || null,
      soilMaterial,
      _lastVisualWet: null,
      cropGroup: raw.cropGroup || null,
      weedMesh: raw.weedMesh || null,
    };

    if (plot.growth >= 100 && plot.seedId) {
      plot.readyToHarvest = true;
    }

    this.plots.set(plot.plotId, plot);
    this._syncPlotVisuals(plot);
  }

  _bindEventBus() {
    if (!this.eventBus || typeof this.eventBus.on !== 'function') return;

    this._unsubs.push(
      this.eventBus.on('ui:garden-tool-selected', (payload) => {
        if (payload?.toolId) {
          this.selectTool(payload.toolId);
        }
      })
    );

    this._unsubs.push(
      this.eventBus.on('ui:garden-seed-selected', (payload) => {
        if (payload?.seedId) {
          this.selectSeed(payload.seedId);
        }
      })
    );

    this._unsubs.push(
      this.eventBus.on('ui:garden-action', (payload) => {
        if (!payload) return;
        const toolId = payload.toolId || this.selectedTool;
        const plotId = payload.plotId || this.activePlotId;
        this.useTool(toolId, plotId, { seedId: payload.seedId || this.selectedSeedId });
      })
    );
  }

  selectTool(toolId) {
    if (!GARDEN_TOOLS.includes(toolId)) return false;
    this.selectedTool = toolId;
    return true;
  }

  selectSeed(seedId) {
    if (!SEED_CATALOG[seedId]) return false;
    this.selectedSeedId = seedId;
    return true;
  }

  setActivePlot(plotId) {
    const plot = this.plots.get(plotId);
    if (!plot) return null;
    this.activePlotId = plotId;
    this._emitPlotUpdated(plot);
    return serializePlot(plot);
  }

  getPlot(plotId) {
    return this.plots.get(plotId) || null;
  }

  getAllPlots() {
    return Array.from(this.plots.values()).map((p) => serializePlot(p));
  }

  canOpenFromPlayerContext(ctx = {}) {
    return canOpenFromPlayerContext({
      ...ctx,
      controller: this,
      plots: this.plots,
    });
  }

  _persistAtomic() {
    if (!this.autoSave) return;
    if (this.saveStore && typeof this.saveStore.read === 'function' && typeof this.saveStore.write === 'function') {
      const existing = this.saveStore.read('auto') || createFreshV3({ saveSlot: 'auto' });
      const serializedPlots = this.getAllPlots();
      const sim = this.innSimulation;
      const canMergeSim = sim && typeof sim.exportSaveSlice === 'function' && (!sim.saveStore || sim.saveStore === this.saveStore);
      if (canMergeSim) {
        const slice = sim.exportSaveSlice();
        const merged = {
          ...existing,
          meta: {
            ...(existing.meta || {}),
            day: sim.currentDay,
          },
          economy: {
            ...existing.economy,
            ...slice.economy,
            materials: {
              ...(existing.economy?.materials || {}),
              ...slice.economy.materials,
            },
          },
          sevenDayDocket: {
            ...(existing.sevenDayDocket || {}),
            pendingSettlements: slice.pendingSettlements,
          },
          innEstate: {
            ...(existing.innEstate || {}),
            compoundStage: slice.innEstate.compoundStage,
            reputationScore: slice.innEstate.reputationScore,
            guestCapacity: slice.innEstate.guestCapacity,
            diningTableCount: slice.innEstate.diningTableCount,
            unlockedRecipes: slice.innEstate.unlockedRecipes,
            inventory: slice.innEstate.inventory,
            propertyStore: slice.innEstate.propertyStore,
            activeConstructions: slice.innEstate.activeConstructions,
            completedConstructionIds: slice.innEstate.completedConstructionIds,
            tables: slice.innEstate.tables,
            gardenPlots: serializedPlots,
          },
        };
        this.saveStore.write(merged, 'auto');
        return;
      }
      this.savePlots('auto');
      sim?.saveToStore?.('auto');
      return;
    }
    this.innSimulation?.saveToStore?.('auto');
  }

  _fail(reason, toolId, plotId, plot = null) {
    const err = {
      ok: false,
      reason,
      toolId,
      plotId,
      ...(plot ? { plot: serializePlot(plot) } : {}),
    };
    this.eventBus?.emit?.('gardening:error', err);
    return err;
  }

  useTool(toolId, plotId, opts = {}) {
    const plot = this.plots.get(plotId);
    if (!plot) {
      return this._fail('PLOT_NOT_FOUND', toolId, plotId);
    }

    this.activePlotId = plotId;
    const normalizedTool = toolId === 'fertilizer' ? 'weeding' : toolId;

    if (normalizedTool === 'hoe') {
      plot.tilled = true;
      this._syncPlotVisuals(plot);
      this._emitPlotUpdated(plot);
      this._persistAtomic();
      return { ok: true, toolId: normalizedTool, plot: serializePlot(plot) };
    }

    if (normalizedTool === 'seeds') {
      const seedId = opts.seedId && SEED_CATALOG[opts.seedId] ? opts.seedId : this.selectedSeedId;
      if (!plot.tilled) {
        return this._fail('NOT_TILLED', normalizedTool, plotId, plot);
      }
      if (plot.seedId && plot.growth > 0) {
        return this._fail('ALREADY_SEEDED', normalizedTool, plotId, plot);
      }
      if (this.innSimulation && typeof this.innSimulation.getItemCount === 'function') {
        const seedKey = `seed_${seedId}`;
        if (this.innSimulation.getItemCount(seedKey) <= 0) {
          return this._fail('NO_SEEDS', normalizedTool, plotId, plot);
        }
        if (typeof this.innSimulation.consumeItem === 'function') {
          this.innSimulation.consumeItem(seedKey, 1);
        }
      }
      plot.seedId = seedId;
      plot.growth = Math.max(plot.growth, 5);
      plot.readyToHarvest = false;
      this._syncPlotVisuals(plot);
      this._emitPlotUpdated(plot);
      this._persistAtomic();
      return { ok: true, toolId: normalizedTool, plot: serializePlot(plot) };
    }

    if (normalizedTool === 'wateringCan') {
      plot.moisture = 100;
      this._syncPlotVisuals(plot);
      this._emitPlotUpdated(plot);
      this._persistAtomic();
      return { ok: true, toolId: normalizedTool, plot: serializePlot(plot) };
    }

    if (normalizedTool === 'weeding') {
      plot.hasWeeds = false;
      this._syncPlotVisuals(plot);
      this._emitPlotUpdated(plot);
      this._persistAtomic();
      return { ok: true, toolId: normalizedTool, plot: serializePlot(plot) };
    }

    if (normalizedTool === 'shears') {
      if (!plot.readyToHarvest && plot.growth < 100) {
        return this._fail('NOT_READY', normalizedTool, plotId, plot);
      }
      const herbId = plot.seedId || plot.defaultHerbId || 'nguyet_lien';
      const seedDef = SEED_CATALOG[herbId];
      const baseYield = seedDef ? seedDef.baseYield : 1;
      const yieldCount = plot.moisture >= 50 ? baseYield : 1;

      if (this.innSimulation && typeof this.innSimulation.addItem === 'function') {
        this.innSimulation.addItem(herbId, yieldCount);
      }

      if (plot.isSpiritHerbShore) {
        plot.growth = 0;
        plot.readyToHarvest = false;
        plot.seedId = plot.defaultHerbId || herbId;
      } else {
        plot.seedId = null;
        plot.growth = 0;
        plot.readyToHarvest = false;
      }

      this._syncPlotVisuals(plot);
      this._emitPlotUpdated(plot);
      this._persistAtomic();
      return {
        ok: true,
        toolId: normalizedTool,
        harvestedItemId: herbId,
        yieldCount,
        plot: serializePlot(plot),
      };
    }

    return this._fail('UNKNOWN_TOOL', normalizedTool, plotId, plot);
  }

  /**
   * Advance herb growth by simulated hours.
   * Tilled, seeded, moist plots grow cleanly; weeds slow growth until cleared.
   */
  advanceGrowth(hours = 1) {
    const dtHours = Math.max(0, Number(hours) || 0);
    if (dtHours <= 0) return;

    let milestonePersist = false;
    for (const plot of this.plots.values()) {
      let changed = false;

      if (plot.isSpiritHerbShore) {
        if (!plot.readyToHarvest) {
          const prev = plot.growth;
          const prevReady = plot.readyToHarvest;
          plot.growth = clamp(plot.growth + dtHours * 25, 0, 100);
          if (plot.growth >= 100) plot.readyToHarvest = true;
          if (plot.growth !== prev) changed = true;
          if (Math.floor(prev / 25) !== Math.floor(plot.growth / 25) || prevReady !== plot.readyToHarvest) {
            milestonePersist = true;
          }
        }
      } else if (plot.tilled && plot.seedId && !plot.readyToHarvest) {
        const seedDef = SEED_CATALOG[plot.seedId] || SEED_CATALOG.nguyet_lien;
        const ratePerHour = 100 / Math.max(1, seedDef.growthHours);
        const moistureFactor = plot.moisture > 15 ? 1.0 : 0.2;
        const weedFactor = plot.hasWeeds ? 0.45 : 1.0;

        const prevGrowth = plot.growth;
        const prevReady = plot.readyToHarvest;
        plot.growth = clamp(plot.growth + dtHours * ratePerHour * moistureFactor * weedFactor, 0, 100);
        if (plot.growth >= 100) {
          plot.readyToHarvest = true;
        }

        const prevWet = plot.moisture >= 40;
        plot.moisture = clamp(plot.moisture - dtHours * 8, 0, 100);
        const nextWet = plot.moisture >= 40;

        if (Math.floor(prevGrowth / 25) !== Math.floor(plot.growth / 25) || prevReady !== plot.readyToHarvest || prevWet !== nextWet) {
          changed = true;
          milestonePersist = true;
        }
      } else if (!plot.isSpiritHerbShore && plot.moisture > 0) {
        const prevWet = plot.moisture >= 40;
        plot.moisture = clamp(plot.moisture - dtHours * 6, 0, 100);
        if (prevWet !== (plot.moisture >= 40)) {
          changed = true;
          milestonePersist = true;
        }
      }

      if (changed) {
        this._syncPlotVisuals(plot);
        this._emitPlotUpdated(plot);
      }
    }

    if (milestonePersist) {
      this._persistAtomic();
    }
  }

  _hasActiveSimulationPlots() {
    for (const plot of this.plots.values()) {
      if (plot.isSpiritHerbShore) {
        if (!plot.readyToHarvest) return true;
      } else if ((plot.tilled && plot.seedId && !plot.readyToHarvest) || plot.moisture > 0) {
        return true;
      }
    }
    return false;
  }

  update(dt = 0) {
    if (this._disposed || !dt || dt <= 0) return;
    if (!this._hasActiveSimulationPlots()) {
      this._simAccumSec = 0;
      return;
    }
    this._simAccumSec += dt;
    if (this._simAccumSec < 0.5) return;
    const stepSec = this._simAccumSec;
    this._simAccumSec = 0;
    // 1 real second ~ 0.05 in-game hour (20s per hour) for smooth visible garden progress
    this.advanceGrowth(stepSec * 0.05);
  }

  _syncPlotVisuals(plot) {
    const isWet = plot.moisture >= 40;
    if (plot.soilMaterial && plot._lastVisualWet !== isWet) {
      plot._lastVisualWet = isWet;
      if (plot.soilMaterial.color && typeof plot.soilMaterial.color.setHex === 'function') {
        plot.soilMaterial.color.setHex(isWet ? WET_SOIL_COLOR : DRY_SOIL_COLOR);
      }
      if (typeof plot.soilMaterial.roughness === 'number') {
        plot.soilMaterial.roughness = isWet ? WET_SOIL_ROUGHNESS : DRY_SOIL_ROUGHNESS;
      }
    }

    if (plot.cropGroup) {
      const hasPlant = Boolean(plot.seedId) && plot.growth > 0;
      plot.cropGroup.visible = hasPlant;
      if (hasPlant && plot.cropGroup.scale) {
        const s = 0.35 + 0.75 * (clamp(plot.growth, 0, 100) / 100);
        plot.cropGroup.scale.set(s, s, s);
      }
    }

    if (plot.weedMesh) {
      plot.weedMesh.visible = Boolean(plot.hasWeeds);
    }
  }

  _emitPlotUpdated(plot) {
    this.eventBus?.emit?.('gardening:plot-updated', serializePlot(plot));
  }

  savePlots(slot = 'auto') {
    if (!this.saveStore || typeof this.saveStore.read !== 'function' || typeof this.saveStore.write !== 'function') {
      return false;
    }
    const existing = this.saveStore.read(slot) || createFreshV3({ saveSlot: slot });
    const serialized = this.getAllPlots();
    const patched = {
      ...existing,
      innEstate: {
        ...(existing.innEstate || {}),
        gardenPlots: serialized,
      },
    };
    return this.saveStore.write(patched, slot);
  }

  loadPlots(slot = 'auto') {
    if (!this.saveStore || typeof this.saveStore.read !== 'function') {
      return false;
    }
    const state = this.saveStore.read(slot);
    const saved = state?.innEstate?.gardenPlots;
    if (!Array.isArray(saved)) return false;

    let loadedCount = 0;
    for (const rec of saved) {
      if (!rec || typeof rec !== 'object' || !rec.plotId) continue;
      const plot = this.plots.get(rec.plotId);
      if (!plot) continue;
      plot.tilled = Boolean(rec.tilled);
      plot.seedId = rec.seedId || null;
      plot.growth = Number.isFinite(rec.growth) ? clamp(rec.growth, 0, 100) : 0;
      plot.moisture = Number.isFinite(rec.moisture) ? clamp(rec.moisture, 0, 100) : 0;
      plot.hasWeeds = Boolean(rec.hasWeeds);
      plot.readyToHarvest = Boolean(rec.readyToHarvest) || (plot.growth >= 100 && Boolean(plot.seedId));
      this._syncPlotVisuals(plot);
      this._emitPlotUpdated(plot);
      loadedCount++;
    }
    return loadedCount > 0;
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    for (const unsub of this._unsubs) {
      if (typeof unsub === 'function') unsub();
    }
    this._unsubs.length = 0;
    for (const mat of this._ownedMaterials) {
      mat?.dispose?.();
    }
    this._ownedMaterials.length = 0;
  }
}
