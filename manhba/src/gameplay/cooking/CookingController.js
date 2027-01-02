/**
 * CookingController
 * Interactive 1st-person multi-station broth preparation controller in inn_kitchen.
 * Manages cutting_board (Flavor -X Thanh), mortar_pestle (Flavor +X Dam),
 * cauldron (Medicinal -Y Tinh <-> +Y Khoi), SoupShader uniforms, 2-axis balance math,
 * and TwoBoneIK carry handoff via playerControl.setCarry().
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { SoupShader } from './SoupShader.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/cooking/CookingController',
  phase: 'VS-M3',
  responsibility: 'Multi-station broth preparation, 2-axis balance math, SoupShader updates, and carry handoff',
});

export const COOKING_STATIONS = Object.freeze([
  'cutting_board',
  'mortar_pestle',
  'cauldron',
  'ladle_bowls',
]);

export const COOKING_INGREDIENTS = Object.freeze({
  nguyet_lien: Object.freeze({
    id: 'nguyet_lien',
    nameKey: 'ing_nguyet_lien',
    dx: -0.22,
    dy: 0.28,
    color: 0x6fd9c5,
    pantryInfinite: false,
  }),
  lien_tam: Object.freeze({
    id: 'lien_tam',
    nameKey: 'ing_lien_tam',
    dx: -0.28,
    dy: -0.24,
    color: 0x5ca494,
    pantryInfinite: true,
  }),
  vu_diep: Object.freeze({
    id: 'vu_diep',
    nameKey: 'ing_vu_diep',
    dx: -0.14,
    dy: 0.34,
    color: 0x7ab8d9,
    pantryInfinite: true,
  }),
  le_bi_ngan: Object.freeze({
    id: 'le_bi_ngan',
    nameKey: 'ing_le_bi_ngan',
    dx: 0.30,
    dy: 0.38,
    color: 0xc9424b,
    pantryInfinite: false,
  }),
  nuoc_lang: Object.freeze({
    id: 'nuoc_lang',
    nameKey: 'ing_nuoc_lang',
    dx: -0.18,
    dy: -0.18,
    color: 0x4ca6a8,
    pantryInfinite: true,
  }),
  gung_am: Object.freeze({
    id: 'gung_am',
    nameKey: 'ing_gung_am',
    dx: 0.32,
    dy: 0.16,
    color: 0xd99b43,
    pantryInfinite: true,
  }),
});

const INGREDIENT_ALIASES = Object.freeze({
  oblivion_petals: 'le_bi_ngan',
  jade_root: 'lien_tam',
  spring_dew: 'nuoc_lang',
  amber_ginger: 'gung_am',
});

export const CANONICAL_RECIPES = Object.freeze({
  soup_oblivion: Object.freeze({
    id: 'soup_oblivion',
    minIngredients: 1,
    compatibleIngredients: Object.freeze(['lien_tam', 'nuoc_lang', 'nguyet_lien']),
  }),
  soup_spirit_ginger: Object.freeze({
    id: 'soup_spirit_ginger',
    minIngredients: 1,
    compatibleIngredients: Object.freeze(['gung_am', 'nuoc_lang']),
  }),
  soup_wangchuan_lotus: Object.freeze({
    id: 'soup_wangchuan_lotus',
    minIngredients: 1,
    compatibleIngredients: Object.freeze(['nguyet_lien', 'lien_tam']),
  }),
  soup_noctilucent_tea: Object.freeze({
    id: 'soup_noctilucent_tea',
    minIngredients: 1,
    compatibleIngredients: Object.freeze(['vu_diep', 'nguyet_lien', 'le_bi_ngan', 'lien_tam']),
  }),
  soup_memory_echo: Object.freeze({
    id: 'soup_memory_echo',
    minIngredients: 1,
    compatibleIngredients: Object.freeze(['vu_diep', 'nguyet_lien', 'le_bi_ngan', 'lien_tam']),
  }),
  soup_dream_herb: Object.freeze({
    id: 'soup_dream_herb',
    minIngredients: 1,
    compatibleIngredients: Object.freeze(['vu_diep', 'nguyet_lien', 'le_bi_ngan', 'lien_tam']),
  }),
});

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function resolveStationObject(stationsMap, stationId) {
  if (!stationsMap) return null;
  if (stationsMap[stationId]) return stationsMap[stationId];
  if (stationId === 'ladle' && stationsMap.ladle_bowls) return stationsMap.ladle_bowls;
  return null;
}

export class CookingController {
  constructor({
    kernel = null,
    innSimulation = null,
    cookingStations = null,
    playerControl = null,
    eventBus = null,
  } = {}) {
    this.kernel = kernel;
    this.innSimulation = innSimulation;
    this.cookingStations = cookingStations || {};
    this.playerControl = playerControl;
    this.eventBus = eventBus || kernel?.eventBus || null;

    this.soupShader = new SoupShader({
      heat: 0.52,
      swirl: 0.32,
      essenceColor: 0x54c7ae,
      clarity: 0.76,
    });

    this.activeStation = 'cauldron';
    this.step = 'prep';
    this.flavorX = 0.0;
    this.medicinalY = 0.0;
    this.heatLevel = 0.45;
    this.ingredients = [];
    this.dishReady = false;
    this.carryingDish = null;
    this.dishId = 'soup_wangchuan_lotus';
    this.guestName = 'Liễu Nương';
    this.guestNameKey = 'nar.npc.lieu_nuong.name';
    this.targetCoord = { x: -0.35, y: 0.35, radius: 0.28 };
    this.allOrdersServed = false;
    this.targetOrder = {
      tableId: 'table_west_window_01',
      recipeId: this.dishId,
      dishId: this.dishId,
      guestName: this.guestName,
      guestNameKey: this.guestNameKey,
      targetCoord: { ...this.targetCoord },
      allOrdersServed: false,
    };

    this._cauldronBrothMesh = null;
    this._steamMesh = null;
    this._unsubs = [];
    this._disposed = false;

    this._bindStationMeshes();
    this._bindEventBus();
  }

  _bindStationMeshes() {
    const cauldron = resolveStationObject(this.cookingStations, 'cauldron');
    if (!cauldron) return;

    const findMesh = (entry, nameHint) => {
      if (!entry) return null;
      if (entry.userData?.[nameHint]) return entry.userData[nameHint];
      if (entry[nameHint]) return entry[nameHint];
      if (nameHint === 'broth' && entry.soupMesh) return entry.soupMesh;
      if (nameHint === 'steam' && entry.steamMesh) return entry.steamMesh;
      const objRoot = entry.group || entry;
      if (objRoot.userData?.[nameHint]) return objRoot.userData[nameHint];
      if (objRoot[nameHint]) return objRoot[nameHint];
      let found = null;
      if (typeof objRoot.traverse === 'function') {
        objRoot.traverse((child) => {
          if (!found && (child.isMesh || child.isInstancedMesh) && child.name && child.name.toLowerCase().includes(nameHint.toLowerCase())) {
            found = child;
          }
        });
      }
      return found;
    };

    this._cauldronBrothMesh = findMesh(cauldron, 'broth');
    if (this._cauldronBrothMesh) {
      this._cauldronBrothMesh.material = this.soupShader.material;
    }
    this._steamMesh = findMesh(cauldron, 'steam');
  }

  _bindEventBus() {
    if (!this.eventBus || typeof this.eventBus.on !== 'function') return;

    this._unsubs.push(
      this.eventBus.on('ui:cooking-ingredient', (payload) => {
        const id = payload?.ingredientId || payload?.ingredient?.id || payload?.id;
        if (id) {
          this.addIngredient(id);
        }
      })
    );

    this._unsubs.push(
      this.eventBus.on('ui:cooking-station', (payload) => {
        if (!payload) return;
        const stationId = payload.stationId || this.activeStation;
        const action = payload.action || 'select';
        if (stationId === 'ladle' || stationId === 'ladle_bowls' || action === 'ladle') {
          this.ladleToBowl();
          return;
        }
        if (action === 'select') {
          this.selectStation(stationId);
          return;
        }
        if (stationId === 'cutting_board' || action === 'tap') {
          this.selectStation('cutting_board');
          this.tapChop(payload.accuracy ?? 0.9);
        } else if (stationId === 'mortar_pestle' || action === 'hold') {
          this.selectStation('mortar_pestle');
          this.holdMortar(payload.durationSec ?? 1.0);
        } else if (stationId === 'cauldron' || action === 'stir') {
          this.selectStation('cauldron');
          this.stirCauldron(payload.durationSec ?? 1.0, payload.heatLevel ?? this.heatLevel);
        }
      })
    );
  }

  setTargetOrder(orderSpec = {}) {
    const spec = orderSpec || {};
    const nextDishId = spec.dishId || spec.recipeId || null;
    if (nextDishId) this.dishId = nextDishId;
    if (spec.guestName) this.guestName = spec.guestName;
    if (spec.guestNameKey) {
      this.guestNameKey = spec.guestNameKey;
    } else if (this.dishId === 'soup_spirit_ginger' || spec.guestName === 'Thôi Hành') {
      this.guestNameKey = 'nar.npc.thoi_hanh.name';
    } else if (this.dishId === 'soup_wangchuan_lotus' || spec.guestName === 'Liễu Nương') {
      this.guestNameKey = 'nar.npc.lieu_nuong.name';
    }
    if (spec.targetCoord && typeof spec.targetCoord === 'object') {
      this.targetCoord = {
        x: clamp(Number(spec.targetCoord.x) || 0, -1, 1),
        y: clamp(Number(spec.targetCoord.y) || 0, -1, 1),
        radius: Number(spec.targetCoord.radius) > 0 ? Number(spec.targetCoord.radius) : 0.28,
      };
    }
    this.allOrdersServed = Boolean(spec.allOrdersServed);
    this.targetOrder = {
      tableId: spec.tableId !== undefined ? spec.tableId : (this.targetOrder?.tableId || null),
      recipeId: this.dishId,
      dishId: this.dishId,
      guestName: this.guestName,
      guestNameKey: this.guestNameKey,
      targetCoord: { ...this.targetCoord },
      allOrdersServed: this.allOrdersServed,
    };
    this._emitStateChanged();
    return this.getState();
  }

  syncTargetOrderFromInnSimulation({ emit = true } = {}) {
    const tables = this.innSimulation?.tables;
    if (!Array.isArray(tables) || tables.length === 0) return null;
    const orderTables = tables.filter((t) => Boolean(t?.orderSpec));
    if (orderTables.length === 0) return null;
    const nextUnserved = orderTables.find((t) => !t.servedDish) || null;
    if (!nextUnserved) {
      this.allOrdersServed = true;
      this.targetOrder = {
        ...(this.targetOrder || {}),
        tableId: null,
        allOrdersServed: true,
      };
      if (emit) this._emitStateChanged();
      return this.targetOrder;
    }

    const spec = nextUnserved.orderSpec;
    const occupant = nextUnserved.occupantNpcId || '';
    const guestNameKey = occupant === 't3_ThoiHanh'
      ? 'nar.npc.thoi_hanh.name'
      : occupant === 't3_LieuNuong'
        ? 'nar.npc.lieu_nuong.name'
        : (spec.dishId === 'soup_spirit_ginger' ? 'nar.npc.thoi_hanh.name' : 'nar.npc.lieu_nuong.name');
    const guestName = guestNameKey === 'nar.npc.thoi_hanh.name' ? 'Thôi Hành' : 'Liễu Nương';

    this.dishId = spec.dishId || this.dishId;
    this.guestName = guestName;
    this.guestNameKey = guestNameKey;
    if (spec.targetCoord) {
      this.targetCoord = {
        x: clamp(Number(spec.targetCoord.x) || 0, -1, 1),
        y: clamp(Number(spec.targetCoord.y) || 0, -1, 1),
        radius: Number(spec.targetCoord.radius) > 0 ? Number(spec.targetCoord.radius) : 0.28,
      };
    }
    this.allOrdersServed = false;
    this.targetOrder = {
      tableId: nextUnserved.tableId,
      recipeId: this.dishId,
      dishId: this.dishId,
      guestName: this.guestName,
      guestNameKey: this.guestNameKey,
      targetCoord: { ...this.targetCoord },
      allOrdersServed: false,
    };
    if (emit) this._emitStateChanged();
    return this.targetOrder;
  }

  validateRecipe(recipeId = this.targetOrder?.recipeId || this.dishId, ingredients = this.ingredients) {
    const list = Array.isArray(ingredients)
      ? ingredients.map((id) => INGREDIENT_ALIASES[id] || id).filter(Boolean)
      : [];
    if (list.length === 0) {
      return { valid: false, reason: 'EMPTY_CAULDRON' };
    }
    const recipe = recipeId ? CANONICAL_RECIPES[recipeId] : null;
    if (recipe) {
      if (list.length < recipe.minIngredients) {
        return { valid: false, reason: 'INVALID_RECIPE' };
      }
      const hasCompatible = list.some((id) => recipe.compatibleIngredients.includes(id));
      if (!hasCompatible) {
        return { valid: false, reason: 'INVALID_RECIPE' };
      }
    }
    return { valid: true, reason: null };
  }

  selectStation(stationId) {
    const normalized = stationId === 'ladle' ? 'ladle_bowls' : stationId;
    if (!COOKING_STATIONS.includes(normalized)) return false;
    this.activeStation = normalized;

    const obj = resolveStationObject(this.cookingStations, normalized);
    const camDir = this.kernel?.cameraDirector;
    if (obj && camDir && typeof camDir.transitionTo === 'function') {
      if (camDir.getState?.().rigId === 'FirstPersonStationRig') {
        if (obj.stationCamera?.pos && obj.stationCamera?.lookAt) {
          camDir.setStationPose(obj.stationCamera.pos, obj.stationCamera.lookAt, 0.32);
        } else {
          const wp = new THREE.Vector3();
          if (typeof obj.getWorldPosition === 'function') {
            obj.getWorldPosition(wp);
          } else if (obj.position) {
            wp.set(obj.position.x || 0, obj.position.y || 0, obj.position.z || 0);
          }
          camDir.setStationPose(
            [wp.x, wp.y + 0.72, wp.z + 0.85],
            [wp.x, wp.y + 0.15, wp.z],
            0.32
          );
        }
      }
    }

    this._emitStateChanged();
    return true;
  }

  addIngredient(ingredientId) {
    const canonicalId = INGREDIENT_ALIASES[ingredientId] || ingredientId;
    const def = COOKING_INGREDIENTS[canonicalId];
    if (!def) return null;

    if (this.innSimulation && typeof this.innSimulation.getItemCount === 'function') {
      const count = this.innSimulation.getItemCount(canonicalId);
      if (!def.pantryInfinite && count <= 0) {
        const err = {
          ok: false,
          reason: 'INSUFFICIENT_INGREDIENT',
          ingredientId: canonicalId,
        };
        this.eventBus?.emit?.('cooking:error', err);
        return err;
      }
      if (count > 0 && typeof this.innSimulation.consumeItem === 'function') {
        this.innSimulation.consumeItem(canonicalId, 1);
      }
    }

    this.ingredients.push(canonicalId);
    this.flavorX = clamp(this.flavorX + def.dx, -1, 1);
    this.medicinalY = clamp(this.medicinalY + def.dy, -1, 1);
    if (this.step === 'prep') {
      this.step = 'simmer';
    }

    this.innSimulation?.saveToStore?.('auto');
    this._syncShaderFromState({ swirlBump: 0.45, color: def.color });
    this._emitStateChanged();
    return this.getState();
  }

  /**
   * Station 1: Cutting Board (beat tap) -> shifts Flavor X toward Thanh (-X)
   */
  tapChop(accuracy = 1.0) {
    const acc = clamp(Number(accuracy) || 0.85, 0.2, 1.0);
    const delta = -0.18 * (0.65 + 0.35 * acc);
    this.activeStation = 'cutting_board';
    this.flavorX = clamp(this.flavorX + delta, -1, 1);
    if (this.step === 'prep') this.step = 'simmer';
    this._syncShaderFromState({ swirlBump: 0.25 });
    this._emitStateChanged();
    return this.getState();
  }

  /**
   * Station 2: Mortar & Pestle (hold) -> shifts Flavor X toward Dam (+X)
   */
  holdMortar(durationSec = 1.0) {
    const dur = clamp(Number(durationSec) || 1.0, 0.2, 3.0);
    const delta = 0.16 * dur;
    this.activeStation = 'mortar_pestle';
    this.flavorX = clamp(this.flavorX + delta, -1, 1);
    if (this.step === 'prep') this.step = 'simmer';
    this._syncShaderFromState({ swirlBump: 0.30 });
    this._emitStateChanged();
    return this.getState();
  }

  /**
   * Station 3: Copper Cauldron (fire & stir hold-release) -> shifts Medicinal Y (Tinh -Y <-> Khoi +Y)
   * Low heatLevel (< 0.5) settles broth toward Tinh (-Y); higher heatLevel (>= 0.5) awakens toward Khoi (+Y).
   */
  stirCauldron(holdSec = 1.0, heatLevel = 0.65) {
    const dur = clamp(Number(holdSec) || 1.0, 0.2, 3.0);
    const heat = clamp(Number(heatLevel) || 0.5, 0, 1);
    this.activeStation = 'cauldron';
    this.heatLevel = heat;

    const direction = heat >= 0.5 ? 1 : -1;
    const magnitude = (0.12 + 0.18 * Math.abs(heat - 0.5) * 2) * dur;
    this.medicinalY = clamp(this.medicinalY + direction * magnitude, -1, 1);
    this.step = 'simmer';
    this.dishReady = this.ingredients.length > 0 || Math.abs(this.flavorX) > 0.05 || Math.abs(this.medicinalY) > 0.05;

    this._syncShaderFromState({
      heat,
      swirlBump: 0.65 + 0.55 * clamp(dur / 2, 0, 1),
    });
    this._emitStateChanged();
    return this.getState();
  }

  checkTargetMatch(targetCoord = this.targetCoord) {
    const tx = clamp(Number(targetCoord?.x) || 0, -1, 1);
    const ty = clamp(Number(targetCoord?.y) || 0, -1, 1);
    const radius = Number(targetCoord?.radius) > 0 ? Number(targetCoord.radius) : 0.25;

    const dx = this.flavorX - tx;
    const dy = this.medicinalY - ty;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const matched = distance <= radius;
    const qualityScore = Math.round(clamp(100 - (distance / Math.max(radius, 0.01)) * 35, 25, 100));

    return {
      matched,
      distance: Number(distance.toFixed(4)),
      qualityScore,
    };
  }

  ladleToBowl() {
    this.activeStation = 'ladle_bowls';
    const recipeId = this.targetOrder?.recipeId || this.dishId;
    const validation = this.validateRecipe(recipeId, this.ingredients);
    if (!validation.valid) {
      const err = {
        ok: false,
        served: false,
        reason: validation.reason,
        dishId: recipeId,
      };
      this.eventBus?.emit?.('cooking:error', err);
      return err;
    }

    const match = this.checkTargetMatch(this.targetCoord);
    const dishResult = {
      dishId: recipeId,
      flavorX: Number(this.flavorX.toFixed(4)),
      medicinalY: Number(this.medicinalY.toFixed(4)),
      qualityScore: match.qualityScore,
      matched: match.matched,
      ingredients: [...this.ingredients],
    };

    this.dishReady = true;
    this.step = 'ready';
    this.carryingDish = dishResult;

    if (this.playerControl && typeof this.playerControl.setCarry === 'function') {
      this.playerControl.setCarry(true, dishResult);
    }

    this.eventBus?.emit?.('cooking:broth-ready', dishResult);
    this._emitStateChanged();
    return dishResult;
  }

  serveAtTable(tableId = 'table_west_window_01') {
    const activeRecipeId = this.carryingDish?.dishId || this.targetOrder?.recipeId || this.dishId;
    const activeIngredients = this.carryingDish?.ingredients || this.ingredients;
    const validation = this.validateRecipe(activeRecipeId, activeIngredients);
    if (!validation.valid) {
      const err = {
        ok: false,
        served: false,
        reason: validation.reason,
        tableId,
        dishId: activeRecipeId,
      };
      this.eventBus?.emit?.('cooking:error', err);
      return err;
    }

    const dishResult = this.carryingDish || {
      dishId: activeRecipeId,
      flavorX: Number(this.flavorX.toFixed(4)),
      medicinalY: Number(this.medicinalY.toFixed(4)),
      qualityScore: this.checkTargetMatch(this.targetCoord).qualityScore,
      ingredients: [...activeIngredients],
    };

    let serveOutcome = null;
    if (this.innSimulation && typeof this.innSimulation.serveTable === 'function') {
      serveOutcome = this.innSimulation.serveTable(tableId, dishResult);
      if (serveOutcome && serveOutcome.served === false) {
        const err = {
          ok: false,
          served: false,
          reason: serveOutcome.reason || 'ORDER_ALREADY_SERVED',
          tableId,
          dishId: dishResult.dishId,
          rewardCoin: 0,
          reputationDelta: 0,
        };
        this.eventBus?.emit?.('cooking:error', err);
        return err;
      }
    }

    if (this.playerControl && typeof this.playerControl.setCarry === 'function') {
      this.playerControl.setCarry(false, null);
    }

    const rewardCoin = Number(serveOutcome?.rewardCoin ?? serveOutcome?.coinDelta ?? 18);
    const reputationDelta = Number(serveOutcome?.reputationDelta ?? 4);
    const payload = {
      ok: true,
      served: true,
      tableId,
      dishId: dishResult.dishId,
      qualityScore: dishResult.qualityScore,
      rewardCoin,
      reputationDelta,
    };

    this.eventBus?.emit?.('cooking:served', payload);

    // Reset pot state for the next broth and advance active order to next unserved guest table
    this.carryingDish = null;
    this.dishReady = false;
    this.ingredients = [];
    this.flavorX = 0;
    this.medicinalY = 0;
    this.step = 'served';
    this.syncTargetOrderFromInnSimulation({ emit: false });
    this.innSimulation?.saveToStore?.('auto');
    this._syncShaderFromState({ heat: 0.35, swirlBump: 0.15, color: 0x5f9a8d });
    this._emitStateChanged();

    return payload;
  }

  _syncShaderFromState({ heat = this.heatLevel, swirlBump = 0.36, color = null } = {}) {
    let targetCol;
    if (color !== null && color !== undefined) {
      targetCol = new THREE.Color(color);
    } else {
      // Luminous spirit-jade calm (-Y) <-> radiant emerald-gold awaken (+Y), contrasting bronze cauldron
      const tY = clamp((this.medicinalY + 1.0) * 0.5, 0, 1);
      targetCol = new THREE.Color(0x2ec4b6).lerp(new THREE.Color(0x6be69c), tY);
      if (this.ingredients.length > 0) {
        const lastId = this.ingredients[this.ingredients.length - 1];
        const lastDef = COOKING_INGREDIENTS[lastId];
        if (lastDef?.color) {
          targetCol.lerp(new THREE.Color(lastDef.color), 0.45);
        }
      }
    }
    const clarity = clamp(0.86 - Math.max(0, this.flavorX) * 0.42, 0.30, 0.96);
    this.soupShader.setParams({
      heat,
      swirl: swirlBump,
      essenceColor: targetCol.getHex(),
      clarity,
    });
    if (this._steamMesh && this._steamMesh.material && this._steamMesh.material.color) {
      const steamTint = targetCol.clone().lerp(new THREE.Color(0xeefcf8), 0.62);
      this._steamMesh.material.color.copy(steamTint);
    }
  }

  _emitStateChanged() {
    this.eventBus?.emit?.('cooking:state-changed', this.getState());
  }

  getState() {
    return {
      activeStation: this.activeStation,
      step: this.step,
      flavorX: Number(this.flavorX.toFixed(4)),
      medicinalY: Number(this.medicinalY.toFixed(4)),
      heatLevel: Number(this.heatLevel.toFixed(3)),
      ingredients: [...this.ingredients],
      dishReady: this.dishReady,
      dishId: this.dishId,
      guestName: this.guestName,
      guestNameKey: this.guestNameKey,
      targetCoord: { ...this.targetCoord },
      targetOrder: this.targetOrder ? { ...this.targetOrder, targetCoord: { ...this.targetOrder.targetCoord } } : null,
      allOrdersServed: Boolean(this.allOrdersServed),
      carryingDish: this.carryingDish ? { ...this.carryingDish } : null,
      match: this.checkTargetMatch(this.targetCoord),
    };
  }

  update(dt = 0) {
    if (this._disposed) return;
    this.soupShader.update(dt);
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    for (const unsub of this._unsubs) {
      if (typeof unsub === 'function') unsub();
    }
    this._unsubs.length = 0;
    this.soupShader.dispose();
  }
}
