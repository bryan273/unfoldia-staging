/**
 * RenovationController
 * HybridGrid 3D Renovation & Interior Design Controller:
 * - 1.00 m structural surface swapping + 0.25 m furniture grid snapping
 * - R / Shift+R rotation (15 deg / 1 deg)
 * - < 5 px #world-canvas pointer travel guard preventing orbit-drag placement conflicts
 * - Floor-aware CameraDirector.transitionTo(CAMERA_RIGS.RENOVATION) & ZonePortalCuller forcedZoneIds
 * - Jade (#38D49C) / Cinnabar (#D9383A) 3D hologram preview + dashed floor path-blocked indicator
 * - 30-step CommandStack Undo/Redo with exact 1:1 InnSimulation cost/refund
 * - Read-Modify-Write SaveStoreV3 persistence + graceful V1 legacy zone hydration
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { CAMERA_RIGS } from '../core/CameraDirector.js';
import { createFreshV3 } from '../core/SaveStoreV3.js';
import {
  FURNITURE_CATALOG,
  INTERIOR_THEMES,
  SURFACE_VARIANTS,
  getCatalogItem,
  buildFurnitureMesh,
} from './FurnitureCatalog.js';
import { PlacementValidator, HOLOGRAM_COLORS } from './PlacementValidator.js';
import {
  CommandStack,
  PlaceItemCmd,
  MoveRotateItemCmd,
  RemoveItemCmd,
  ChangeMaterialVariantCmd,
  PaintSurfaceCmd,
} from './CommandStack.js';
import { InnSimulation } from './InnSimulation.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/inn/RenovationController',
  phase: 'VS-M3',
  responsibility: 'HybridGrid 3D renovation, hologram preview, floor-aware camera/culling, Undo/Redo, and SaveStoreV3 layout persistence',
});

export const STRUCTURAL_GRID_SIZE = 1.0;
export const FURNITURE_GRID_SIZE = 0.25;
export const MAX_CLICK_TRAVEL_PX = 5.0;

const DEFAULT_SURFACES = Object.freeze({
  floorMatId: 'floor_aged_cypress_01',
  wallMatId: 'wall_xuan_paper_lattice_01',
  ceilingMatId: 'ceil_exposed_rafter_dark',
  doorStyleId: 'door_carved_plum_double',
  windowStyleId: 'win_moon_round_wangchuan',
});

// Fallback room specs matching SPEC.md Section 3 so RenovationController
// works cleanly both with live TamSinhQuanCompound and in standalone tests.
const FALLBACK_ROOM_SPECS = Object.freeze({
  inn_front_hall: Object.freeze({
    zoneId: 'inn_front_hall',
    floorId: 0,
    elevationY: 0.35,
    bounds: Object.freeze({ minX: -12, maxX: 12, minZ: 11, maxZ: 23 }),
    gridOrigin: Object.freeze({ x: -12, z: 11 }),
    cellSize: 0.5,
    entryDoorCells: Object.freeze([{ x: 0, z: 22.25 }, { x: 0, z: 11.75 }]),
    requiredAnchors: Object.freeze([
      { id: 'welcome_counter', x: 7.5, z: 17.0 },
      { id: 'screen_center', x: 0.0, z: 15.0 },
    ]),
    doorSwingZones: Object.freeze([{ minX: -1.2, maxX: 1.2, minZ: 21.5, maxZ: 23.0 }]),
    wallObstacles: Object.freeze([]),
  }),
  inn_guest_room: Object.freeze({
    zoneId: 'inn_guest_room',
    floorId: 0,
    elevationY: 0.50,
    bounds: Object.freeze({ minX: 11, maxX: 23, minZ: -9, maxZ: 11 }),
    gridOrigin: Object.freeze({ x: 11, z: -9 }),
    cellSize: 0.5,
    entryDoorCells: Object.freeze([{ x: 11.25, z: 4.0 }]),
    requiredAnchors: Object.freeze([
      { id: 'guest_bed_edge', x: 19.5, z: 4.0 },
      { id: 'guest_tea_corner', x: 16.0, z: -4.0 },
    ]),
    doorSwingZones: Object.freeze([{ minX: 11.0, maxX: 12.2, minZ: 3.1, maxZ: 4.9 }]),
    wallObstacles: Object.freeze([]),
  }),
  inn_upper_room: Object.freeze({
    zoneId: 'inn_upper_room',
    floorId: 1,
    elevationY: 4.50,
    bounds: Object.freeze({ minX: -26, maxX: -11, minZ: -18, maxZ: -1 }),
    gridOrigin: Object.freeze({ x: -26, z: -18 }),
    cellSize: 0.5,
    entryDoorCells: Object.freeze([{ x: -11.75, z: -9.5 }]),
    requiredAnchors: Object.freeze([
      { id: 'upper_balcony_door', x: -24.5, z: -9.5 },
      { id: 'upper_bed_edge', x: -17.0, z: -6.5 },
    ]),
    doorSwingZones: Object.freeze([{ minX: -12.2, maxX: -11.0, minZ: -10.4, maxZ: -8.6 }]),
    wallObstacles: Object.freeze([]),
  }),
  inn_dining_hall: Object.freeze({
    zoneId: 'inn_dining_hall',
    floorId: 0,
    elevationY: 0.35,
    bounds: Object.freeze({ minX: -25, maxX: -11, minZ: -1, maxZ: 11 }),
    gridOrigin: Object.freeze({ x: -25, z: -1 }),
    cellSize: 0.5,
    entryDoorCells: Object.freeze([{ x: -11.75, z: 5.0 }]),
    requiredAnchors: Object.freeze([
      { id: 'river_window_table', x: -23.5, z: 5.0 },
      { id: 'kitchen_pass', x: -18.0, z: -0.25 },
    ]),
    doorSwingZones: Object.freeze([{ minX: -12.2, maxX: -11.0, minZ: 4.1, maxZ: 5.9 }]),
    wallObstacles: Object.freeze([]),
  }),
  inn_player_room: Object.freeze({
    zoneId: 'inn_player_room',
    floorId: 1,
    elevationY: 4.50,
    bounds: Object.freeze({ minX: 13, maxX: 22, minZ: -15, maxZ: -6 }),
    gridOrigin: Object.freeze({ x: 13, z: -15 }),
    cellSize: 0.5,
    entryDoorCells: Object.freeze([{ x: 13.5, z: -10.5 }]),
    requiredAnchors: Object.freeze([
      { id: 'player_bed_edge', x: 19.5, z: -10.5 },
      { id: 'player_desk', x: 17.5, z: -7.5 },
    ]),
    doorSwingZones: Object.freeze([{ minX: 13.0, maxX: 14.1, minZ: -11.3, maxZ: -9.7 }]),
    wallObstacles: Object.freeze([]),
  }),
  inn_mengpo_room: Object.freeze({
    zoneId: 'inn_mengpo_room',
    floorId: 1,
    elevationY: 4.80,
    bounds: Object.freeze({ minX: 6, maxX: 15, minZ: -24.5, maxZ: -16.5 }),
    gridOrigin: Object.freeze({ x: 6, z: -24.5 }),
    cellSize: 0.5,
    entryDoorCells: Object.freeze([{ x: 10.5, z: -17.25 }]),
    requiredAnchors: Object.freeze([
      { id: 'mengpo_tea_mat', x: 10.5, z: -20.5 },
    ]),
    doorSwingZones: Object.freeze([{ minX: 9.7, maxX: 11.3, minZ: -17.7, maxZ: -16.5 }]),
    wallObstacles: Object.freeze([]),
  }),
});

export function snapToGrid(value, step = FURNITURE_GRID_SIZE, origin = 0) {
  return Math.round((value - origin) / step) * step + origin;
}

export class RenovationController {
  constructor({
    kernel = null,
    compound = null,
    innSimulation = null,
    constructionManager = null,
    validator = null,
    commandStack = null,
    offscreenBaker = null,
    saveStore = null,
    portalCuller = null,
    scope = null,
    scene = null,
  } = {}) {
    this.kernel = kernel;
    this.compound = compound;
    this.innSimulation = innSimulation || new InnSimulation({
      saveStore: saveStore || kernel?.saveStore || null,
      eventBus: kernel?.eventBus || null,
    });
    if (typeof this.innSimulation.attachRenovationController === 'function') {
      this.innSimulation.attachRenovationController(this);
    }
    this.constructionManager = constructionManager;
    this.validator = validator || new PlacementValidator();
    this.commandStack = commandStack || new CommandStack({ maxSteps: 30 });
    this.offscreenBaker = offscreenBaker || null;
    this.saveStore = saveStore || kernel?.saveStore || null;
    this.portalCuller = portalCuller || null;
    this.scope = scope || null;
    this.scene = scene || null;

    this.active = false;
    this.activeZoneId = 'inn_guest_room';
    this.activeCategory = 'all';
    this.selectedCatalogId = null;
    this.selectedVariantId = null;
    this.selectedPlacedUid = null;
    this.previewPos = { x: 17.0, y: 0.50, z: 1.0 };
    this.previewRotY = 0;
    this.lastValidation = null;
    this.forcedZoneIds = [];
    this._previewStage = null;

    this._zones = new Map();
    this._placedMeshes = new Map();
    this._previewGroup = null;
    this._pathWarningLine = null;
    this._uidCounter = 1;
    this._bakedThumbnails = new Map();

    // Pointer travel guard so orbit drags never trigger accidental placement
    this._pointerDownPos = null;
    this._raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();
    this._floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this._hitPoint = new THREE.Vector3();

    this._unsubBus = [];
    this._boundCanvasDown = null;
    this._boundCanvasUp = null;
    this._canvasEl = null;

    this._bindEventBus();
    this._bindCanvasInput();
  }

  _emit(eventName, payload) {
    this.kernel?.eventBus?.emit?.(eventName, payload);
  }

  _getPortalCuller() {
    return this.portalCuller || this.kernel?.activeRegion?.portalCuller || null;
  }

  _getScene() {
    return this.scene || this.compound?.root || this.kernel?.activeRegion?.scene || null;
  }

  _ensureZoneState(zoneId) {
    if (!this._zones.has(zoneId)) {
      this._zones.set(zoneId, {
        zoneId,
        roomInstanceId: `${zoneId}_01`,
        stageLevel: this.innSimulation?.compoundStage || 1,
        activeTheme: 'scholar_elegant',
        surfaces: { ...DEFAULT_SURFACES },
        placedItems: [],
        activeConstruction: null,
        legacyMeta: null,
      });
    }
    return this._zones.get(zoneId);
  }

  getRoomSpec(zoneId = this.activeZoneId) {
    if (this.compound && typeof this.compound.getRoomGridSpec === 'function') {
      const spec = this.compound.getRoomGridSpec(zoneId);
      if (spec) return spec;
    }
    return FALLBACK_ROOM_SPECS[zoneId] || FALLBACK_ROOM_SPECS.inn_guest_room;
  }

  snapPos(x, z, zoneId = this.activeZoneId) {
    const spec = this.getRoomSpec(zoneId);
    const ox = spec.gridOrigin?.x ?? spec.bounds?.minX ?? 0;
    const oz = spec.gridOrigin?.z ?? spec.bounds?.minZ ?? 0;
    return {
      x: Number(snapToGrid(x, FURNITURE_GRID_SIZE, ox).toFixed(4)),
      z: Number(snapToGrid(z, FURNITURE_GRID_SIZE, oz).toFixed(4)),
    };
  }

  snapStructural(x, z, zoneId = this.activeZoneId) {
    const spec = this.getRoomSpec(zoneId);
    const ox = spec.gridOrigin?.x ?? spec.bounds?.minX ?? 0;
    const oz = spec.gridOrigin?.z ?? spec.bounds?.minZ ?? 0;
    return {
      x: Number(snapToGrid(x, STRUCTURAL_GRID_SIZE, ox).toFixed(4)),
      z: Number(snapToGrid(z, STRUCTURAL_GRID_SIZE, oz).toFixed(4)),
    };
  }

  _bindEventBus() {
    const bus = this.kernel?.eventBus;
    if (!bus || typeof bus.on !== 'function') return;

    this._unsubBus.push(
      bus.on('input:action', ({ actionName, payload } = {}) => {
        if (!this.active) return;
        if (actionName === 'rotate') {
          this.rotateStep(payload?.shift ? 1 : 15);
        } else if (actionName === 'undo') {
          this.undo();
        } else if (actionName === 'redo') {
          this.redo();
        } else if (actionName === 'delete') {
          if (this.selectedPlacedUid) {
            this.removeItem(this.selectedPlacedUid);
          }
        }
      })
    );

    this._unsubBus.push(
      bus.on('ui:renovation-category', ({ category } = {}) => {
        this.activeCategory = category || 'all';
      })
    );

    this._unsubBus.push(
      bus.on('ui:renovation-action', (msg = {}) => {
        const { actionId } = msg;
        if (!actionId) return;
        switch (actionId) {
          case 'rotate':
            this.rotateStep(msg.shift ? 1 : (msg.stepDeg ?? 15));
            break;
          case 'undo':
            this.undo();
            break;
          case 'redo':
            this.redo();
            break;
          case 'save':
            this.saveLayout(msg.slot || 'auto');
            break;
          case 'material':
            this._cycleSelectedMaterial(msg.variantId);
            break;
          case 'apply_theme':
            this.applyTheme(msg.themeId || 'scholar_elegant', msg.zoneId || this.activeZoneId);
            break;
          case 'apply_stage':
            this.applyStage(msg.stage || 2);
            break;
          case 'confirm_construction':
            this.confirmConstruction(msg.jobId || 'job_build_west_balcony');
            break;
          case 'set_zone':
            if (msg.zoneId) this.setActiveZone(msg.zoneId);
            break;
          case 'select_item':
            if (msg.catalogId) this.selectCatalogItem(msg.catalogId, msg.variantId || null);
            break;
          case 'paint_surface':
            this.paintSurface(
              msg.zoneId || this.activeZoneId,
              msg.slot || 'floor',
              msg.variantId,
              msg.applyToRoom !== false
            );
            break;
          case 'remove':
            if (msg.uid || this.selectedPlacedUid) {
              this.removeItem(msg.uid || this.selectedPlacedUid, msg.zoneId || this.activeZoneId);
            }
            break;
          case 'place':
            if (msg.zoneId && msg.zoneId !== this.activeZoneId && !msg.pos) {
              this.setActiveZone(msg.zoneId);
            }
            if (msg.catalogId) {
              this.selectCatalogItem(msg.catalogId, msg.variantId || null);
            }
            if (msg.pos) {
              this.setPreviewPose(msg.zoneId || this.activeZoneId, msg.pos, msg.rotY ?? this.previewRotY);
            }
            this.confirmPlacement();
            break;
          default:
            break;
        }
      })
    );

    this._unsubBus.push(
      bus.on('ui:context-changed', ({ contextId, payload } = {}) => {
        if (contextId === 'RENOVATION_STUDIO') {
          this.active = true;
          if (payload?.zoneId && payload.zoneId !== this.activeZoneId) {
            this.setActiveZone(payload.zoneId);
          } else {
            this.setActiveZone(this.activeZoneId);
          }
        } else if (this.active) {
          this.active = false;
          this._clearPreviewVisuals();
          this._setForcedZones([]);
          this._restoreActiveStageVisual();
        }
      })
    );
  }

  _restoreActiveStageVisual() {
    this._previewStage = null;
    const realStage = this.innSimulation?.compoundStage || 1;
    if (this.compound && typeof this.compound.setStage === 'function') {
      this.compound.setStage(realStage);
    }
  }

  _bindCanvasInput() {
    const canvas = this.kernel?.canvas || (typeof document !== 'undefined' ? document.getElementById?.('world-canvas') : null);
    if (!canvas || typeof canvas.addEventListener !== 'function') return;

    this._canvasEl = canvas;
    this._boundCanvasDown = (e) => {
      if (!this.active || e.button !== 0) return;
      this._pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    this._boundCanvasUp = (e) => {
      if (!this.active || e.button !== 0 || !this._pointerDownPos) return;
      const dx = e.clientX - this._pointerDownPos.x;
      const dy = e.clientY - this._pointerDownPos.y;
      const travel = Math.hypot(dx, dy);
      this._pointerDownPos = null;
      if (travel >= MAX_CLICK_TRAVEL_PX) {
        return;
      }
      this._handleCanvasClick(e.clientX, e.clientY);
    };

    canvas.addEventListener('pointerdown', this._boundCanvasDown);
    canvas.addEventListener('pointerup', this._boundCanvasUp);
  }

  _handleCanvasClick(clientX, clientY) {
    if (!this.selectedCatalogId) return;
    const camera = this.kernel?.cameraDirector?.activeCamera;
    const rect = this._canvasEl?.getBoundingClientRect?.() || { left: 0, top: 0, width: 1280, height: 720 };
    if (!camera || rect.width <= 0 || rect.height <= 0) {
      this.confirmPlacement();
      return;
    }

    this._ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this._ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this._raycaster.setFromCamera(this._ndc, camera);

    const spec = this.getRoomSpec(this.activeZoneId);
    this._floorPlane.constant = -(spec.elevationY || 0);
    if (this._raycaster.ray.intersectPlane(this._floorPlane, this._hitPoint)) {
      this.setPreviewPose(this.activeZoneId, {
        x: this._hitPoint.x,
        y: spec.elevationY || 0,
        z: this._hitPoint.z,
      }, this.previewRotY);
      this.confirmPlacement();
    }
  }

  _setForcedZones(zoneIds) {
    this.forcedZoneIds = Array.isArray(zoneIds) ? [...zoneIds] : [];
    const culler = this._getPortalCuller();
    if (culler && typeof culler.setForcedZones === 'function') {
      culler.setForcedZones(this.forcedZoneIds);
    }
    if (this.kernel?.activeRegion) {
      this.kernel.activeRegion.forcedZoneIds = this.forcedZoneIds;
    }
  }

  setActiveZone(zoneId) {
    const spec = this.getRoomSpec(zoneId);
    this.activeZoneId = spec.zoneId;
    this._ensureZoneState(this.activeZoneId);

    const bounds = spec.bounds;
    const cx = (bounds.minX + bounds.maxX) * 0.5;
    const cz = (bounds.minZ + bounds.maxZ) * 0.5;
    const elevationY = Number(spec.elevationY || 0);

    // Sync floor-aware camera rig & forced zones ONLY when studio is active (prevent camera hijack while closed)
    if (this.active) {
      const camDir = this.kernel?.cameraDirector;
      if (camDir && typeof camDir.transitionTo === 'function') {
        camDir.transitionTo(CAMERA_RIGS.RENOVATION, {
          floorElevation: elevationY,
          target: [cx, elevationY, cz],
        });
      }

      // Keep target zone + inner courtyard + West Wangchuan River Ta Canh backdrop visible
      this._setForcedZones([this.activeZoneId, 'inn_courtyard', 'river_backdrop']);
    }

    this.previewPos = { x: cx, y: elevationY, z: cz };
    if (this.selectedCatalogId) {
      this.setPreviewPose(this.activeZoneId, this.previewPos, this.previewRotY);
    }
    this._emitStateChanged();
    return spec;
  }

  _clearPreviewVisuals() {
    if (this._previewGroup) {
      if (this._previewGroup.parent) this._previewGroup.parent.remove(this._previewGroup);
      this._previewGroup.traverse((n) => {
        if (n.geometry) n.geometry.dispose();
        if (n.material) {
          if (Array.isArray(n.material)) n.material.forEach((m) => m.dispose());
          else n.material.dispose();
        }
      });
      this._previewGroup = null;
    }
    if (this._pathWarningLine) {
      if (this._pathWarningLine.parent) this._pathWarningLine.parent.remove(this._pathWarningLine);
      this._pathWarningLine.geometry?.dispose?.();
      this._pathWarningLine.material?.dispose?.();
      this._pathWarningLine = null;
    }
  }

  _rebuildPreviewMesh(hologramColor) {
    if (this._previewGroup) {
      if (this._previewGroup.parent) this._previewGroup.parent.remove(this._previewGroup);
      this._previewGroup.traverse((n) => {
        if (n.geometry) n.geometry.dispose();
        if (n.material) {
          if (Array.isArray(n.material)) n.material.forEach((m) => m.dispose());
          else n.material.dispose();
        }
      });
      this._previewGroup = null;
    }
    if (!this.selectedCatalogId) return;

    const zoneState = this._ensureZoneState(this.activeZoneId);
    const mesh = buildFurnitureMesh(this.selectedCatalogId, {
      variantId: this.selectedVariantId,
      themeId: zoneState.activeTheme,
      hologramColor,
    });
    mesh.name = `RenovationPreview_${this.selectedCatalogId}`;
    const scene = this._getScene();
    if (scene) {
      scene.add(mesh);
    }
    this._previewGroup = mesh;
  }

  _updatePathWarningLine(validation, elevationY) {
    if (this._pathWarningLine) {
      if (this._pathWarningLine.parent) this._pathWarningLine.parent.remove(this._pathWarningLine);
      this._pathWarningLine.geometry?.dispose?.();
      this._pathWarningLine.material?.dispose?.();
      this._pathWarningLine = null;
    }

    if (!validation || validation.valid || validation.reasonCode !== 'PATH_BLOCKED' || !validation.blockedPathSegment) {
      return;
    }

    const seg = validation.blockedPathSegment;
    const y = elevationY + 0.06;
    const points = [
      new THREE.Vector3(seg.from.x, y, seg.from.z),
      new THREE.Vector3(seg.to.x, y, seg.to.z),
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineDashedMaterial({
      color: 0xd9383a,
      dashSize: 0.35,
      gapSize: 0.22,
      linewidth: 2,
    });
    const line = new THREE.Line(geo, mat);
    line.computeLineDistances();
    line.name = 'RenovationBlockedPathLine';

    const scene = this._getScene();
    if (scene) {
      scene.add(line);
    }
    this._pathWarningLine = line;
  }

  selectCatalogItem(catalogId, variantId = null) {
    const item = getCatalogItem(catalogId);
    if (!item) return null;
    this.selectedCatalogId = item.id;
    this.selectedVariantId = variantId || item.variants?.[0] || null;
    this._rebuildPreviewMesh(HOLOGRAM_COLORS.VALID);
    this.setPreviewPose(this.activeZoneId, this.previewPos, this.previewRotY);
    return item;
  }

  rotateStep(stepDeg = 15) {
    const rad = (Number(stepDeg) || 15) * (Math.PI / 180);
    this.previewRotY = (this.previewRotY + rad) % (Math.PI * 2);
    if (this.selectedCatalogId) {
      return this.setPreviewPose(this.activeZoneId, this.previewPos, this.previewRotY);
    }
    return null;
  }

  setPreviewPose(zoneId = this.activeZoneId, pos = this.previewPos, rotY = this.previewRotY) {
    const spec = this.getRoomSpec(zoneId);
    this.activeZoneId = spec.zoneId;
    const zoneState = this._ensureZoneState(this.activeZoneId);

    const rawX = Array.isArray(pos) ? Number(pos[0] || 0) : Number(pos.x || 0);
    const rawZ = Array.isArray(pos) ? Number(pos[2] || 0) : Number(pos.z || 0);
    const snapped = this.snapPos(rawX, rawZ, this.activeZoneId);
    const item = getCatalogItem(this.selectedCatalogId);

    let y = Number(spec.elevationY || 0);
    if (item?.wallMount) {
      y += 1.75;
    }

    this.previewPos = { x: snapped.x, y, z: snapped.z };
    this.previewRotY = Number(rotY || 0);

    const validation = this.validator.validate({
      item,
      pos: this.previewPos,
      rotY: this.previewRotY,
      roomSpec: spec,
      placedItems: zoneState.placedItems,
    });

    if (validation.valid && validation.parentSocketUid) {
      const parent = zoneState.placedItems.find((p) => p.uid === validation.parentSocketUid);
      const parentCat = parent ? getCatalogItem(parent.catalogId) : null;
      if (parentCat?.topSurfaceY) {
        this.previewPos.y = Number(spec.elevationY || 0) + parentCat.topSurfaceY;
      }
    }

    this.lastValidation = validation;

    if (!this._previewGroup && item) {
      this._rebuildPreviewMesh(validation.hologramColor);
    }
    if (this._previewGroup) {
      const color = new THREE.Color(validation.hologramColor);
      this._previewGroup.position.set(this.previewPos.x, this.previewPos.y, this.previewPos.z);
      this._previewGroup.rotation.set(0, this.previewRotY, 0);
      this._previewGroup.traverse((n) => {
        if (n.material && n.material.color) {
          n.material.color.copy(color);
          if (n.material.emissive) n.material.emissive.copy(color);
          n.material.emissiveIntensity = 0.85;
          n.material.opacity = 0.65;
        }
      });
    }

    this._updatePathWarningLine(validation, Number(spec.elevationY || 0));

    this._emit('renovation:preview-updated', {
      ...validation,
      zoneId: this.activeZoneId,
      pos: { ...this.previewPos },
      rotY: this.previewRotY,
    });

    return validation;
  }

  _spawnPlacedMesh(zoneId, record) {
    const zoneState = this._ensureZoneState(zoneId);
    const mesh = buildFurnitureMesh(record.catalogId, {
      variantId: record.variantId,
      themeId: zoneState.activeTheme,
      scope: this.scope,
    });
    mesh.name = `Placed_${record.uid}_${record.catalogId}`;
    mesh.position.set(record.pos[0], record.pos[1], record.pos[2]);
    mesh.rotation.set(0, record.rotY, 0);
    const scene = this._getScene();
    if (scene) {
      scene.add(mesh);
    }
    this._placedMeshes.set(record.uid, mesh);
    return mesh;
  }

  _removePlacedMesh(uid) {
    const mesh = this._placedMeshes.get(uid);
    if (!mesh) return;
    this._placedMeshes.delete(uid);
    if (mesh.parent) mesh.parent.remove(mesh);
    mesh.traverse((n) => {
      if (n.geometry) n.geometry.dispose();
      if (n.material) {
        if (Array.isArray(n.material)) n.material.forEach((m) => m.dispose());
        else n.material.dispose();
      }
    });
  }

  confirmPlacement() {
    if (!this.selectedCatalogId) {
      return { placed: false, reason: 'NO_ITEM_SELECTED' };
    }
    const item = getCatalogItem(this.selectedCatalogId);
    if (!item) {
      return { placed: false, reason: 'UNKNOWN_ITEM' };
    }

    const validation = this.setPreviewPose(this.activeZoneId, this.previewPos, this.previewRotY);
    if (!validation.valid) {
      return { placed: false, validation };
    }

    const usedOwnedStock = (this.innSimulation?.getOwnedFurnitureCount?.(item.id) || 0) > 0;
    if (!usedOwnedStock && this.innSimulation && !this.innSimulation.canAfford(item.cost)) {
      return { placed: false, reason: 'INSUFFICIENT_RESOURCES', validation };
    }

    const effectiveCost = usedOwnedStock ? { coin: 0, materials: {} } : item.cost;
    const zoneId = this.activeZoneId;
    const zoneState = this._ensureZoneState(zoneId);
    const uid = `furn_${String(this._uidCounter++).padStart(4, '0')}`;
    const record = {
      uid,
      catalogId: item.id,
      catalogItem: item,
      pos: [this.previewPos.x, this.previewPos.y, this.previewPos.z],
      rotY: this.previewRotY,
      variantId: this.selectedVariantId || item.variants?.[0] || null,
      parentSocketUid: validation.parentSocketUid || null,
      bodyBox: { ...item.bodyBox },
      paidFromOwnedStock: usedOwnedStock,
    };

    const cmd = new PlaceItemCmd({
      costDelta: effectiveCost,
      payload: { zoneId, record },
      execute: () => {
        if (record.paidFromOwnedStock) {
          if (this.innSimulation && !this.innSimulation.consumeOwnedFurniture(item.id, 1, { persist: false })) {
            return false;
          }
        } else if (this.innSimulation && !this.innSimulation.spend(item.cost)) {
          return false;
        }
        zoneState.placedItems.push(record);
        this._spawnPlacedMesh(zoneId, record);
        if (item.capacityDelta && this.innSimulation) {
          this.innSimulation.guestCapacity += item.capacityDelta;
        }
        if (item.beautyDelta && this.innSimulation) {
          this.innSimulation.reputationScore += Math.round(item.beautyDelta * 0.25);
        }
        return true;
      },
      undo: () => {
        const idx = zoneState.placedItems.findIndex((p) => p.uid === record.uid);
        if (idx >= 0) zoneState.placedItems.splice(idx, 1);
        this._removePlacedMesh(record.uid);
        if (item.capacityDelta && this.innSimulation) {
          this.innSimulation.guestCapacity = Math.max(1, this.innSimulation.guestCapacity - item.capacityDelta);
        }
        if (item.beautyDelta && this.innSimulation) {
          this.innSimulation.reputationScore = Math.max(0, this.innSimulation.reputationScore - Math.round(item.beautyDelta * 0.25));
        }
        if (record.paidFromOwnedStock) {
          this.innSimulation?.returnOwnedFurniture?.(item.id, 1, { persist: false });
        } else {
          this.innSimulation?.refund?.(item.cost);
        }
        return true;
      },
    });

    const ok = this.commandStack.pushAndExecute(cmd);
    if (!ok) {
      return { placed: false, reason: 'EXECUTE_FAILED', validation };
    }

    this.selectedPlacedUid = uid;
    this._persistLayout('auto', { emitEvent: false });
    this._emitStateChanged();
    return { placed: true, itemRecord: record, validation };
  }

  moveRotateItem(uid, newPos, newRotY, zoneId = this.activeZoneId) {
    const zoneState = this._ensureZoneState(zoneId);
    const record = zoneState.placedItems.find((p) => p.uid === uid);
    if (!record) return { moved: false, reason: 'NOT_FOUND' };
    const item = getCatalogItem(record.catalogId);
    if (!item) return { moved: false, reason: 'UNKNOWN_ITEM' };

    const snapped = this.snapPos(
      Array.isArray(newPos) ? newPos[0] : newPos.x,
      Array.isArray(newPos) ? newPos[2] : newPos.z,
      zoneId
    );
    const spec = this.getRoomSpec(zoneId);
    const nextPos = [snapped.x, Number(spec.elevationY || 0), snapped.z];
    const others = zoneState.placedItems.filter((p) => p.uid !== uid);
    const validation = this.validator.validate({
      item,
      pos: { x: nextPos[0], y: nextPos[1], z: nextPos[2] },
      rotY: newRotY,
      roomSpec: spec,
      placedItems: others,
    });
    if (!validation.valid) return { moved: false, validation };

    const prevPos = [...record.pos];
    const prevRotY = record.rotY;

    const cmd = new MoveRotateItemCmd({
      payload: { uid, prevPos, prevRotY, nextPos, nextRotY },
      execute: () => {
        record.pos = [...nextPos];
        record.rotY = newRotY;
        const mesh = this._placedMeshes.get(uid);
        if (mesh) {
          mesh.position.set(nextPos[0], nextPos[1], nextPos[2]);
          mesh.rotation.set(0, newRotY, 0);
        }
        return true;
      },
      undo: () => {
        record.pos = [...prevPos];
        record.rotY = prevRotY;
        const mesh = this._placedMeshes.get(uid);
        if (mesh) {
          mesh.position.set(prevPos[0], prevPos[1], prevPos[2]);
          mesh.rotation.set(0, prevRotY, 0);
        }
        return true;
      },
    });

    this.commandStack.pushAndExecute(cmd);
    this._persistLayout('auto', { emitEvent: false });
    this._emitStateChanged();
    return { moved: true, itemRecord: record, validation };
  }

  removeItem(uid, zoneId = this.activeZoneId) {
    const zoneState = this._ensureZoneState(zoneId);
    const idx = zoneState.placedItems.findIndex((p) => p.uid === uid);
    if (idx < 0) return { removed: false };
    const record = zoneState.placedItems[idx];
    const item = getCatalogItem(record.catalogId);
    const paidFromOwnedStock = Boolean(record.paidFromOwnedStock);
    const refundCost = paidFromOwnedStock ? { coin: 0, materials: {} } : (item?.cost || { coin: 0, materials: {} });

    const cmd = new RemoveItemCmd({
      costDelta: refundCost,
      payload: { uid, zoneId },
      execute: () => {
        const i = zoneState.placedItems.findIndex((p) => p.uid === uid);
        if (i < 0) return false;
        zoneState.placedItems.splice(i, 1);
        this._removePlacedMesh(uid);
        if (item?.capacityDelta && this.innSimulation) {
          this.innSimulation.guestCapacity = Math.max(1, this.innSimulation.guestCapacity - item.capacityDelta);
        }
        if (item?.beautyDelta && this.innSimulation) {
          this.innSimulation.reputationScore = Math.max(
            0,
            this.innSimulation.reputationScore - Math.round(item.beautyDelta * 0.25)
          );
        }
        if (paidFromOwnedStock) {
          this.innSimulation?.returnOwnedFurniture?.(record.catalogId, 1, { persist: false });
        } else {
          this.innSimulation?.refund?.(refundCost);
        }
        return true;
      },
      undo: () => {
        if (paidFromOwnedStock) {
          if (this.innSimulation && !this.innSimulation.consumeOwnedFurniture(record.catalogId, 1, { persist: false })) {
            return false;
          }
        } else if (this.innSimulation && !this.innSimulation.spend(refundCost)) {
          return false;
        }
        zoneState.placedItems.push(record);
        this._spawnPlacedMesh(zoneId, record);
        if (item?.capacityDelta && this.innSimulation) {
          this.innSimulation.guestCapacity += item.capacityDelta;
        }
        if (item?.beautyDelta && this.innSimulation) {
          this.innSimulation.reputationScore += Math.round(item.beautyDelta * 0.25);
        }
        return true;
      },
    });

    const ok = this.commandStack.pushAndExecute(cmd);
    if (ok && this.selectedPlacedUid === uid) {
      this.selectedPlacedUid = null;
    }
    if (ok) {
      this._persistLayout('auto', { emitEvent: false });
    }
    this._emitStateChanged();
    return { removed: ok };
  }

  _cycleSelectedMaterial(explicitVariantId = null) {
    if (this.selectedPlacedUid) {
      const zoneState = this._ensureZoneState(this.activeZoneId);
      const record = zoneState.placedItems.find((p) => p.uid === this.selectedPlacedUid);
      if (record) {
        const item = getCatalogItem(record.catalogId);
        const variants = item?.variants || [];
        if (variants.length > 0) {
          const curIdx = variants.indexOf(record.variantId);
          const nextVariant = explicitVariantId || variants[(curIdx + 1) % variants.length];
          return this.changeItemMaterialVariant(record.uid, nextVariant, this.activeZoneId);
        }
      }
    }
    if (this.selectedCatalogId) {
      const item = getCatalogItem(this.selectedCatalogId);
      const variants = item?.variants || [];
      if (variants.length > 0) {
        const curIdx = variants.indexOf(this.selectedVariantId);
        this.selectedVariantId = explicitVariantId || variants[(curIdx + 1) % variants.length];
        this._rebuildPreviewMesh(this.lastValidation?.hologramColor || HOLOGRAM_COLORS.VALID);
        this.setPreviewPose(this.activeZoneId, this.previewPos, this.previewRotY);
      }
    }
    return null;
  }

  changeItemMaterialVariant(uid, nextVariantId, zoneId = this.activeZoneId) {
    const zoneState = this._ensureZoneState(zoneId);
    const record = zoneState.placedItems.find((p) => p.uid === uid);
    if (!record || record.variantId === nextVariantId) return false;
    const prevVariantId = record.variantId;

    const cmd = new ChangeMaterialVariantCmd({
      payload: { uid, prevVariantId, nextVariantId },
      execute: () => {
        record.variantId = nextVariantId;
        this._removePlacedMesh(uid);
        this._spawnPlacedMesh(zoneId, record);
        return true;
      },
      undo: () => {
        record.variantId = prevVariantId;
        this._removePlacedMesh(uid);
        this._spawnPlacedMesh(zoneId, record);
        return true;
      },
    });

    const ok = this.commandStack.pushAndExecute(cmd);
    if (ok) this._emitStateChanged();
    return ok;
  }

  paintSurface(zoneId = this.activeZoneId, slot = 'floor', variantId, applyToRoom = true) {
    const slotVariants = SURFACE_VARIANTS[slot];
    const matDef = slotVariants?.[variantId];
    if (!matDef) return false;

    const zoneState = this._ensureZoneState(zoneId);
    const slotFieldMap = {
      floor: 'floorMatId',
      wall: 'wallMatId',
      ceiling: 'ceilingMatId',
      door: 'doorStyleId',
      window: 'windowStyleId',
    };
    const field = slotFieldMap[slot];
    if (!field) return false;

    const prevVariantId = zoneState.surfaces[field];
    if (prevVariantId === variantId) return true;
    const cost = matDef.cost || { coin: 0, materials: {} };

    const cmd = new PaintSurfaceCmd({
      costDelta: cost,
      payload: { zoneId, slot, field, prevVariantId, variantId, applyToRoom },
      execute: () => {
        if (this.innSimulation && !this.innSimulation.spend(cost)) {
          return false;
        }
        zoneState.surfaces[field] = variantId;
        this.compound?.applyZoneSurfaces?.(zoneId, {
          floor: SURFACE_VARIANTS.floor[zoneState.surfaces.floorMatId]?.colorHex,
          wall: SURFACE_VARIANTS.wall[zoneState.surfaces.wallMatId]?.colorHex,
          ceiling: SURFACE_VARIANTS.ceiling[zoneState.surfaces.ceilingMatId]?.colorHex,
          ...zoneState.surfaces,
        });
        return true;
      },
      undo: () => {
        zoneState.surfaces[field] = prevVariantId;
        this.compound?.applyZoneSurfaces?.(zoneId, {
          floor: SURFACE_VARIANTS.floor[zoneState.surfaces.floorMatId]?.colorHex,
          wall: SURFACE_VARIANTS.wall[zoneState.surfaces.wallMatId]?.colorHex,
          ceiling: SURFACE_VARIANTS.ceiling[zoneState.surfaces.ceilingMatId]?.colorHex,
          ...zoneState.surfaces,
        });
        this.innSimulation?.refund?.(cost);
        return true;
      },
    });

    const ok = this.commandStack.pushAndExecute(cmd);
    if (ok) {
      this._persistLayout('auto', { emitEvent: false });
      this._emitStateChanged();
    }
    return ok;
  }

  applyTheme(themeId, zoneId = this.activeZoneId) {
    const theme = INTERIOR_THEMES[themeId];
    if (!theme) return false;
    const zoneState = this._ensureZoneState(zoneId);
    zoneState.activeTheme = themeId;
    this.compound?.applyZoneSurfaces?.(zoneId, {
      floor: theme.woodHex,
      wall: theme.fabricHex,
      ceiling: theme.primaryHex,
      ...zoneState.surfaces,
      themeId,
    });
    for (const record of zoneState.placedItems) {
      this._removePlacedMesh(record.uid);
      this._spawnPlacedMesh(zoneId, record);
    }
    this._persistLayout('auto', { emitEvent: false });
    this._emitStateChanged();
    return true;
  }

  applyStage(stageLevel) {
    const stage = Math.max(1, Math.min(4, Number(stageLevel) || 1));
    this._previewStage = stage;
    if (this.active) {
      this.compound?.setStage?.(stage);
    }
    const activeStage = this.innSimulation?.compoundStage || 1;
    this._emitStateChanged();
    return {
      previewOnly: true,
      activeStage,
      previewStage: stage,
    };
  }

  confirmConstruction(jobId = 'job_build_west_balcony') {
    if (!this.constructionManager) return null;
    const res = this.constructionManager.startProject(jobId);
    if (res?.started) {
      const zoneState = this._ensureZoneState(res.job.zoneId);
      zoneState.activeConstruction = {
        jobId: res.job.jobId,
        startedMinute: res.job.startedMinute,
        durationMinutes: res.job.durationMinutes,
        assignedArtisans: res.job.assignedArtisans,
        scaffoldMeshState: res.job.phase,
      };
      this._persistLayout('auto', { emitEvent: false });
      this._emitStateChanged();
    }
    return res;
  }

  bakeCatalogThumbnail(catalogId, themeId = 'scholar_elegant') {
    if (!this.offscreenBaker) return null;
    const key = `${catalogId}:${themeId}`;
    if (this._bakedThumbnails.has(key)) {
      return this._bakedThumbnails.get(key);
    }
    const mesh = buildFurnitureMesh(catalogId, { themeId });
    const baked = this.offscreenBaker.bakeThumbnail(mesh);
    mesh.traverse((n) => {
      if (n.geometry) n.geometry.dispose();
      if (n.material) {
        if (Array.isArray(n.material)) n.material.forEach((m) => m.dispose());
        else n.material.dispose();
      }
    });
    this._bakedThumbnails.set(key, baked);
    return baked;
  }

  undo() {
    const cmd = this.commandStack.undo();
    if (!cmd) return null;
    if (this.selectedCatalogId) {
      this.setPreviewPose(this.activeZoneId, this.previewPos, this.previewRotY);
    }
    this._persistLayout('auto', { emitEvent: false });
    this._emitStateChanged();
    return cmd;
  }

  redo() {
    const cmd = this.commandStack.redo();
    if (!cmd) return null;
    if (this.selectedCatalogId) {
      this.setPreviewPose(this.activeZoneId, this.previewPos, this.previewRotY);
    }
    this._persistLayout('auto', { emitEvent: false });
    this._emitStateChanged();
    return cmd;
  }

  _emitStateChanged() {
    const zoneState = this._ensureZoneState(this.activeZoneId);
    const history = this.commandStack.getHistoryState();
    const activeStage = this.innSimulation?.compoundStage || zoneState.stageLevel || 1;
    this._emit('renovation:state-changed', {
      zoneId: this.activeZoneId,
      activeTheme: zoneState.activeTheme,
      stageLevel: activeStage,
      previewStage: this._previewStage ?? activeStage,
      undoCount: history.undoCount,
      redoCount: history.redoCount,
      placedCount: zoneState.placedItems.length,
      economy: this.innSimulation ? { ...this.innSimulation.economy } : null,
      materials: this.innSimulation ? { ...this.innSimulation.materials } : null,
    });
  }

  exportZoneLayout(zoneId = this.activeZoneId) {
    const z = this._ensureZoneState(zoneId);
    const activeJob = this.constructionManager?.getActiveJobs?.().find((j) => j.zoneId === zoneId) || null;
    return {
      zoneId: z.zoneId,
      roomInstanceId: z.roomInstanceId,
      stageLevel: this.innSimulation?.compoundStage || z.stageLevel,
      activeTheme: z.activeTheme,
      surfaces: { ...z.surfaces },
      placedItems: z.placedItems.map((p) => ({
        uid: p.uid,
        catalogId: p.catalogId,
        pos: [...p.pos],
        rotY: p.rotY,
        variantId: p.variantId,
        parentSocketUid: p.parentSocketUid,
        paidFromOwnedStock: Boolean(p.paidFromOwnedStock),
      })),
      activeConstruction: activeJob
        ? {
            jobId: activeJob.jobId,
            startedMinute: activeJob.startedMinute,
            durationMinutes: activeJob.durationMinutes,
            assignedArtisans: activeJob.assignedArtisans,
            scaffoldMeshState: activeJob.phase,
          }
        : z.activeConstruction,
      ...(z.legacyMeta ? { ...z.legacyMeta } : {}),
    };
  }

  _persistLayout(slot = 'auto', { emitEvent = true } = {}) {
    const store = this.saveStore || this.innSimulation?.saveStore || this.kernel?.saveStore;
    if (!store || typeof store.read !== 'function' || typeof store.write !== 'function') {
      return false;
    }

    const existing = store.read(slot) || createFreshV3({ saveSlot: slot });
    const prevInn = existing.innEstate || {};
    const prevZones = { ...(prevInn.zones || {}) };
    const allPropertyItems = [];

    for (const [zoneId] of this._zones) {
      const exported = this.exportZoneLayout(zoneId);
      prevZones[zoneId] = exported;
      for (const item of exported.placedItems) {
        allPropertyItems.push({ zoneId, ...item });
      }
    }

    const simSlice = this.innSimulation?.exportSaveSlice?.();

    const merged = {
      ...existing,
      economy: simSlice
        ? {
            ...existing.economy,
            ...simSlice.economy,
            materials: {
              ...(existing.economy?.materials || {}),
              ...simSlice.economy.materials,
            },
          }
        : existing.economy,
      innEstate: {
        ...prevInn,
        compoundStage: simSlice?.innEstate?.compoundStage ?? prevInn.compoundStage ?? 1,
        reputationScore: simSlice?.innEstate?.reputationScore ?? prevInn.reputationScore ?? 0,
        guestCapacity: simSlice?.innEstate?.guestCapacity ?? prevInn.guestCapacity,
        diningTableCount: simSlice?.innEstate?.diningTableCount ?? prevInn.diningTableCount,
        unlockedRecipes: simSlice?.innEstate?.unlockedRecipes ?? prevInn.unlockedRecipes,
        inventory: simSlice?.innEstate?.inventory ?? prevInn.inventory,
        propertyStore: simSlice?.innEstate?.propertyStore ?? prevInn.propertyStore ?? [],
        activeConstructions: simSlice?.innEstate?.activeConstructions ?? prevInn.activeConstructions ?? [],
        completedConstructionIds: simSlice?.innEstate?.completedConstructionIds ?? prevInn.completedConstructionIds ?? [],
        tables: simSlice?.innEstate?.tables ?? prevInn.tables,
        zones: prevZones,
        propertyItems: allPropertyItems,
      },
    };

    const ok = store.write(merged, slot);
    if (ok && emitEvent) {
      this._emit('renovation:saved', { slot, zoneId: this.activeZoneId });
    }
    return ok;
  }

  saveLayout(slot = 'auto') {
    this._restoreActiveStageVisual();
    return this._persistLayout(slot, { emitEvent: true });
  }

  loadLayout(slot = 'auto') {
    const store = this.saveStore || this.kernel?.saveStore;
    if (!store || typeof store.read !== 'function') return false;
    const saved = store.read(slot);
    if (!saved) return false;

    if (this.innSimulation && typeof this.innSimulation.hydrateFromSave === 'function') {
      this.innSimulation.hydrateFromSave(saved);
    }

    const zones = saved.innEstate?.zones || {};
    const defaultStage = Number(saved.innEstate?.compoundStage || 1);

    for (const uid of [...this._placedMeshes.keys()]) {
      this._removePlacedMesh(uid);
    }
    this._zones.clear();

    // Advance _uidCounter past any existing saved furn_XXXX IDs before hydrating
    let maxUidSuffix = 0;
    for (const rawZone of Object.values(zones)) {
      if (!rawZone || !Array.isArray(rawZone.placedItems)) continue;
      for (const p of rawZone.placedItems) {
        if (typeof p?.uid === 'string') {
          const m = /(\d+)$/.exec(p.uid);
          if (m) {
            const num = Number(m[1]);
            if (Number.isFinite(num) && num > maxUidSuffix) {
              maxUidSuffix = num;
            }
          }
        }
      }
    }
    this._uidCounter = Math.max(this._uidCounter, maxUidSuffix + 1);

    for (const [zoneId, rawZone] of Object.entries(zones)) {
      if (!rawZone || typeof rawZone !== 'object') continue;
      const hasLegacyMeta = 'legacyZone' in rawZone || 'open' in rawZone || 'tenant' in rawZone;

      const hydrated = {
        zoneId,
        roomInstanceId: rawZone.roomInstanceId || `${zoneId}_01`,
        stageLevel: Number.isFinite(rawZone.stageLevel) ? rawZone.stageLevel : defaultStage,
        activeTheme: rawZone.activeTheme && INTERIOR_THEMES[rawZone.activeTheme]
          ? rawZone.activeTheme
          : 'scholar_elegant',
        surfaces: {
          ...DEFAULT_SURFACES,
          ...(rawZone.surfaces && typeof rawZone.surfaces === 'object' ? rawZone.surfaces : {}),
        },
        placedItems: Array.isArray(rawZone.placedItems)
          ? rawZone.placedItems.map((p) => {
              const cat = getCatalogItem(p.catalogId);
              return {
                uid: p.uid || `furn_${String(this._uidCounter++).padStart(4, '0')}`,
                catalogId: p.catalogId,
                catalogItem: cat || null,
                pos: Array.isArray(p.pos) ? [...p.pos] : [0, 0, 0],
                rotY: Number(p.rotY || 0),
                variantId: p.variantId || cat?.variants?.[0] || null,
                parentSocketUid: p.parentSocketUid || null,
                bodyBox: cat ? { ...cat.bodyBox } : { halfW: 0.4, halfD: 0.4, height: 1.0 },
                paidFromOwnedStock: Boolean(p.paidFromOwnedStock),
              };
            })
          : [],
        activeConstruction: rawZone.activeConstruction || null,
        legacyMeta: hasLegacyMeta
          ? {
              ...('legacyZone' in rawZone ? { legacyZone: rawZone.legacyZone } : {}),
              ...('open' in rawZone ? { open: Boolean(rawZone.open) } : {}),
              ...('tenant' in rawZone ? { tenant: rawZone.tenant ?? null } : {}),
            }
          : null,
      };

      this._zones.set(zoneId, hydrated);
      this.compound?.applyZoneSurfaces?.(zoneId, {
        floor: SURFACE_VARIANTS.floor[hydrated.surfaces.floorMatId]?.colorHex,
        wall: SURFACE_VARIANTS.wall[hydrated.surfaces.wallMatId]?.colorHex,
        ceiling: SURFACE_VARIANTS.ceiling[hydrated.surfaces.ceilingMatId]?.colorHex,
        ...hydrated.surfaces,
        themeId: hydrated.activeTheme,
      });
      for (const itemRecord of hydrated.placedItems) {
        this._spawnPlacedMesh(zoneId, itemRecord);
      }
    }

    if (this.compound?.setStage) {
      this.compound.setStage(defaultStage);
    }

    this.commandStack.clear();
    this._emitStateChanged();
    return true;
  }

  getPlacedItems(zoneId = this.activeZoneId) {
    return [...this._ensureZoneState(zoneId).placedItems];
  }

  getState() {
    const z = this._ensureZoneState(this.activeZoneId);
    const history = this.commandStack.getHistoryState();
    return {
      active: this.active,
      activeZoneId: this.activeZoneId,
      activeTheme: z.activeTheme,
      stageLevel: this.innSimulation?.compoundStage || z.stageLevel,
      previewStage: this._previewStage ?? (this.innSimulation?.compoundStage || z.stageLevel || 1),
      selectedCatalogId: this.selectedCatalogId,
      selectedVariantId: this.selectedVariantId,
      previewPos: { ...this.previewPos },
      previewRotY: this.previewRotY,
      lastValidation: this.lastValidation,
      undoCount: history.undoCount,
      redoCount: history.redoCount,
      placedCount: z.placedItems.length,
      forcedZoneIds: [...this.forcedZoneIds],
    };
  }

  dispose() {
    for (const unsub of this._unsubBus) {
      if (typeof unsub === 'function') unsub();
    }
    this._unsubBus.length = 0;

    if (this._canvasEl) {
      if (this._boundCanvasDown) this._canvasEl.removeEventListener('pointerdown', this._boundCanvasDown);
      if (this._boundCanvasUp) this._canvasEl.removeEventListener('pointerup', this._boundCanvasUp);
    }
    this._canvasEl = null;
    this._boundCanvasDown = null;
    this._boundCanvasUp = null;

    this._clearPreviewVisuals();
    this._restoreActiveStageVisual();
    for (const uid of [...this._placedMeshes.keys()]) {
      this._removePlacedMesh(uid);
    }
    this.commandStack.clear();
    this._bakedThumbnails.clear();
    if (this.innSimulation?.renovationController === this) {
      this.innSimulation.renovationController = null;
    }
    this.active = false;
  }
}
