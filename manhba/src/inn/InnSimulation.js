/**
 * InnSimulation
 * Tam Sinh Quan compound economy, material pools, inventory, Thien Duong dining tables,
 * construction progression rewards, and unified Read-Modify-Write persistence on SaveStoreV3.
 */

import { createFreshV3, FRESH_PROFILE_DEFAULTS } from '../core/SaveStoreV3.js';
import { INN_STAGES, getCatalogItem } from './FurnitureCatalog.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/inn/InnSimulation',
  phase: 'VS-M3',
  responsibility: 'Resource pools, inventory, Thien Duong table service, stage progression, and SaveStoreV3 persistence',
});

const MATERIAL_KEYS = ['agedTimber', 'bluestone', 'celadonTile', 'spiritSilk'];

function cloneDefaultTables() {
  return FRESH_PROFILE_DEFAULTS.innEstate.tables.map((t) => ({
    ...t,
    position: { ...t.position },
    orderSpec: t.orderSpec
      ? { ...t.orderSpec, targetCoord: { ...t.orderSpec.targetCoord } }
      : null,
    servedDish: t.servedDish ? { ...t.servedDish } : null,
  }));
}

function cloneDefaultInventory() {
  return { ...FRESH_PROFILE_DEFAULTS.innEstate.inventory };
}

export class InnSimulation {
  constructor(arg = {}) {
    const isOptionsObj = arg && typeof arg === 'object' && (
      'saveStore' in arg || 'initialState' in arg || 'eventBus' in arg || 'constructionManager' in arg
    );
    const opts = isOptionsObj ? arg : { initialState: arg };

    this.saveStore = opts.saveStore || null;
    this.eventBus = opts.eventBus || null;
    this.constructionManager = opts.constructionManager || null;
    this.renovationController = opts.renovationController || null;
    this.state = opts.initialState || null;

    this.economy = {
      underworldCoin: FRESH_PROFILE_DEFAULTS.economy.underworldCoin,
      merit: FRESH_PROFILE_DEFAULTS.economy.merit,
      spiritStone: FRESH_PROFILE_DEFAULTS.economy.spiritStone,
    };

    this.materials = {
      ...FRESH_PROFILE_DEFAULTS.economy.materials,
    };

    this.compoundStage = FRESH_PROFILE_DEFAULTS.innEstate.compoundStage;
    this.reputationScore = FRESH_PROFILE_DEFAULTS.innEstate.reputationScore;
    this.guestCapacity = INN_STAGES[1].guestCapacity;
    this.diningTableCount = INN_STAGES[1].diningTableCount;
    this.unlockedRecipes = [...INN_STAGES[1].unlockedRecipes];
    this.inventory = cloneDefaultInventory();
    this.tables = cloneDefaultTables();
    this.propertyStore = [];
    this.activeConstructions = [];
    this.completedConstructionIds = [];
    this.currentDay = 1;
    this.pendingSettlements = [];

    if (opts.initialState) {
      this.hydrateFromSave(opts.initialState);
    }
  }

  attachConstructionManager(cm) {
    this.constructionManager = cm || null;
    if (this.constructionManager && typeof this.constructionManager.hydrateState === 'function') {
      if (this.activeConstructions.length > 0 || this.completedConstructionIds.length > 0) {
        this.constructionManager.hydrateState({
          activeConstructions: this.activeConstructions,
          completedConstructionIds: this.completedConstructionIds,
        });
      }
    }
  }

  attachRenovationController(rc) {
    this.renovationController = rc || null;
  }

  _hasFurnitureTagInZone(zoneId, pairTag = 'writing_desk', fallbackCatalogIds = ['ban_tra_ngoc', 'ban_bat_tien']) {
    const matchesItem = (item) => {
      if (!item) return false;
      if (Array.isArray(fallbackCatalogIds) && fallbackCatalogIds.includes(item.catalogId)) {
        return true;
      }
      const cat = item.catalogItem || getCatalogItem(item.catalogId);
      return Array.isArray(cat?.pairTags) && cat.pairTags.includes(pairTag);
    };

    if (this.renovationController && typeof this.renovationController.getPlacedItems === 'function') {
      const placed = this.renovationController.getPlacedItems(zoneId) || [];
      return { known: true, present: placed.some(matchesItem) };
    }

    const saved = this.saveStore?.read?.('auto');
    const savedZone = saved?.innEstate?.zones?.[zoneId];
    if (savedZone && Array.isArray(savedZone.placedItems)) {
      return { known: true, present: savedZone.placedItems.some(matchesItem) };
    }

    return { known: false, present: true };
  }

  syncConstructionState(state = null) {
    if (!state || typeof state !== 'object') return;
    if (Array.isArray(state.activeConstructions)) {
      this.activeConstructions = state.activeConstructions.map((j) => ({ ...j }));
    } else if (Array.isArray(state.activeJobs)) {
      this.activeConstructions = state.activeJobs.map((j) => ({ ...j }));
    }
    if (Array.isArray(state.completedConstructionIds)) {
      this.completedConstructionIds = [...state.completedConstructionIds];
    } else if (Array.isArray(state.completedJobIds)) {
      this.completedConstructionIds = [...state.completedJobIds];
    }
  }

  _emit(eventName, payload) {
    this.eventBus?.emit?.(eventName, payload);
  }

  canAfford(cost = {}) {
    const reqCoin = Math.max(0, Number(cost?.coin || 0));
    if (this.economy.underworldCoin < reqCoin) {
      return false;
    }
    const reqMats = cost?.materials || {};
    for (const key of MATERIAL_KEYS) {
      const req = Math.max(0, Number(reqMats[key] || 0));
      if ((this.materials[key] || 0) < req) {
        return false;
      }
    }
    return true;
  }

  spend(cost = {}, opts = {}) {
    if (!this.canAfford(cost)) return false;

    const reqCoin = Math.max(0, Number(cost?.coin || 0));
    this.economy.underworldCoin -= reqCoin;

    const reqMats = cost?.materials || {};
    for (const key of MATERIAL_KEYS) {
      const req = Math.max(0, Number(reqMats[key] || 0));
      this.materials[key] = (this.materials[key] || 0) - req;
    }

    if (opts?.emit !== false) {
      this._emit('inn:economy-changed', {
        economy: { ...this.economy },
        materials: { ...this.materials },
      });
    }
    return true;
  }

  creditCoin(amount, reason = '') {
    const addCoin = Math.max(0, Number(amount) || 0);
    if (addCoin > 0) {
      this.economy.underworldCoin += addCoin;
    }
    this._emit('inn:economy-changed', {
      economy: { ...this.economy },
      materials: { ...this.materials },
      deltaCoin: addCoin,
      reason,
    });
    this.saveToStore('auto');
    return this.economy.underworldCoin;
  }

  queuePendingSettlement({ id = null, source = '', coin = 0, reason = '', dayDue = null } = {}) {
    const settlementId = String(id || `settlement_${this.currentDay}_${this.pendingSettlements.length + 1}`);
    const existing = this.pendingSettlements.find((s) => s.id === settlementId);
    if (existing) {
      return { ...existing };
    }
    const hasExplicitDayDue = dayDue !== null && dayDue !== undefined && dayDue !== '' && Number.isFinite(Number(dayDue));
    const entry = {
      id: settlementId,
      source: String(source || ''),
      coin: Math.max(0, Number(coin) || 0),
      reason: String(reason || ''),
      dayDue: hasExplicitDayDue ? Number(dayDue) : this.currentDay + 1,
      settled: false,
    };
    this.pendingSettlements.push(entry);
    this._emit('inn:settlement-queued', { ...entry });
    this.saveToStore('auto');
    return { ...entry };
  }

  settleDay(nextDay = null) {
    const hasExplicitNextDay = nextDay !== null && nextDay !== undefined && nextDay !== '' && Number.isFinite(Number(nextDay));
    this.currentDay = hasExplicitNextDay ? Number(nextDay) : (Number(this.currentDay || 1) + 1);
    const settledItems = [];
    let totalCoinCredited = 0;
    for (let i = 0; i < this.pendingSettlements.length; i++) {
      const s = this.pendingSettlements[i];
      if (!s || s.settled) continue;
      if (s.dayDue <= this.currentDay) {
        if (s.id === 'ninh_writing_desk_tip' || s.requiresFurniture) {
          const reqZone = s.requiresFurniture?.zoneId || 'inn_guest_room';
          const reqTag = s.requiresFurniture?.pairTag || 'writing_desk';
          const deskCheck = this._hasFurnitureTagInZone(reqZone, reqTag);
          if (deskCheck.known && !deskCheck.present) {
            s.settled = true;
            s.settledDay = this.currentDay;
            s.paidCoin = 0;
            s.forfeitedReason = 'DESK_REMOVED';
            settledItems.push({ ...s });
            continue;
          }
        }
        const credit = Math.max(0, Number(s.coin) || 0);
        s.settled = true;
        s.settledDay = this.currentDay;
        s.paidCoin = credit;
        totalCoinCredited += credit;
        settledItems.push({ ...s });
      }
    }
    if (totalCoinCredited > 0) {
      this.economy.underworldCoin += totalCoinCredited;
      this._emit('inn:economy-changed', {
        economy: { ...this.economy },
        materials: { ...this.materials },
        deltaCoin: totalCoinCredited,
        reason: 'day_settlement',
      });
    }
    this.saveToStore('auto');
    const summary = {
      day: this.currentDay,
      settledCount: settledItems.length,
      totalCoinCredited,
      settledItems,
    };
    this._emit('inn:day-settled', summary);
    return summary;
  }

  refund(cost = {}) {
    const addCoin = Math.max(0, Number(cost?.coin || 0));
    this.economy.underworldCoin += addCoin;

    const addMats = cost?.materials || {};
    for (const key of MATERIAL_KEYS) {
      const val = Math.max(0, Number(addMats[key] || 0));
      this.materials[key] = (this.materials[key] || 0) + val;
    }

    this._emit('inn:economy-changed', {
      economy: { ...this.economy },
      materials: { ...this.materials },
    });
    return true;
  }

  getItemCount(itemId) {
    if (!itemId) return 0;
    return Math.max(0, Number(this.inventory[itemId] || 0));
  }

  addItem(itemId, qty = 1, opts = {}) {
    if (!itemId) return 0;
    const amount = Math.max(0, Number(qty) || 0);
    if (amount === 0) return this.getItemCount(itemId);
    const next = this.getItemCount(itemId) + amount;
    this.inventory[itemId] = next;
    if (opts?.emit !== false) {
      this._emit('inn:inventory-changed', { itemId, qty: next });
    }
    return next;
  }

  consumeItem(itemId, qty = 1) {
    if (!itemId) return false;
    const amount = Math.max(0, Number(qty) || 0);
    const cur = this.getItemCount(itemId);
    if (cur < amount) return false;
    this.inventory[itemId] = cur - amount;
    this._emit('inn:inventory-changed', { itemId, qty: this.inventory[itemId] });
    return true;
  }

  _getPropertyStoreQty(catalogId) {
    if (!catalogId || !Array.isArray(this.propertyStore)) return 0;
    let total = 0;
    for (const entry of this.propertyStore) {
      if (entry && entry.catalogId === catalogId) {
        total += Math.max(0, Number(entry.qty || 0));
      }
    }
    return total;
  }

  getOwnedFurnitureCount(catalogId) {
    if (!catalogId) return 0;
    const invQty = this.getItemCount(catalogId);
    const storeQty = this._getPropertyStoreQty(catalogId);
    return Math.max(invQty, storeQty);
  }

  addOwnedFurniture(catalogId, qty = 1, meta = {}) {
    if (!catalogId) return 0;
    const amount = Math.max(0, Number(qty) || 0);
    if (amount <= 0) return this.getOwnedFurnitureCount(catalogId);
    const nextQty = this.getOwnedFurnitureCount(catalogId) + amount;
    this.inventory[catalogId] = nextQty;
    if (!Array.isArray(this.propertyStore)) this.propertyStore = [];
    this.propertyStore.push({
      catalogId,
      qty: amount,
      boughtAt: meta.boughtAt || Date.now(),
      sourceStallId: meta.sourceStallId || null,
    });
    if (meta?.emit !== false) {
      this._emit('inn:inventory-changed', { itemId: catalogId, qty: nextQty });
    }
    if (meta?.persist !== false) {
      this.saveToStore('auto');
    }
    return nextQty;
  }

  consumeOwnedFurniture(catalogId, qty = 1, opts = {}) {
    if (!catalogId) return false;
    const amount = Math.max(0, Number(qty) || 0);
    if (amount <= 0) return true;
    const avail = this.getOwnedFurnitureCount(catalogId);
    if (avail < amount) return false;

    const nextQty = avail - amount;
    this.inventory[catalogId] = nextQty;

    if (Array.isArray(this.propertyStore)) {
      let remaining = amount;
      const updated = [];
      for (const entry of this.propertyStore) {
        if (!entry) continue;
        if (entry.catalogId === catalogId && remaining > 0) {
          const entryQty = Math.max(0, Number(entry.qty || 0));
          if (entryQty <= remaining) {
            remaining -= entryQty;
            continue;
          }
          updated.push({ ...entry, qty: entryQty - remaining });
          remaining = 0;
        } else {
          updated.push(entry);
        }
      }
      this.propertyStore = updated;
    }

    if (opts?.emit !== false) {
      this._emit('inn:inventory-changed', { itemId: catalogId, qty: nextQty });
    }
    if (opts?.persist !== false) {
      this.saveToStore('auto');
    }
    return true;
  }

  returnOwnedFurniture(catalogId, qty = 1, meta = {}) {
    if (!catalogId) return 0;
    const amount = Math.max(0, Number(qty) || 0);
    if (amount <= 0) return this.getOwnedFurnitureCount(catalogId);
    const nextQty = this.getOwnedFurnitureCount(catalogId) + amount;
    this.inventory[catalogId] = nextQty;

    if (!Array.isArray(this.propertyStore)) this.propertyStore = [];
    const existing = this.propertyStore.find((e) => e && e.catalogId === catalogId);
    if (existing) {
      existing.qty = Math.max(0, Number(existing.qty || 0)) + amount;
    } else {
      this.propertyStore.push({
        catalogId,
        qty: amount,
        returnedAt: Date.now(),
        sourceStallId: meta.sourceStallId || null,
      });
    }

    if (meta?.emit !== false) {
      this._emit('inn:inventory-changed', { itemId: catalogId, qty: nextQty });
    }
    if (meta?.persist !== false) {
      this.saveToStore('auto');
    }
    return nextQty;
  }

  getTable(tableId) {
    return this.tables.find((t) => t.tableId === tableId) || null;
  }

  onConstructionComplete(project = {}) {
    if (!project) return;
    const targetStage = Number(project.targetStage || 0);
    if (targetStage >= 1 && targetStage <= 4 && targetStage > this.compoundStage) {
      this.compoundStage = targetStage;
      const stageDef = INN_STAGES[targetStage];
      if (stageDef) {
        this.guestCapacity = Math.max(this.guestCapacity, stageDef.guestCapacity);
        this.diningTableCount = Math.max(this.diningTableCount, stageDef.diningTableCount);
        for (const r of stageDef.unlockedRecipes) {
          if (!this.unlockedRecipes.includes(r)) {
            this.unlockedRecipes.push(r);
          }
        }
      }
    }

    if (Number.isFinite(project.capacityDelta) && project.capacityDelta > 0) {
      this.guestCapacity += project.capacityDelta;
    }
    if (Number.isFinite(project.tableDelta) && project.tableDelta > 0) {
      this.diningTableCount += project.tableDelta;
    }
    if (Array.isArray(project.unlockedRecipes)) {
      for (const r of project.unlockedRecipes) {
        if (r && !this.unlockedRecipes.includes(r)) {
          this.unlockedRecipes.push(r);
        }
      }
    }
    if (Number.isFinite(project.reputationDelta) && project.reputationDelta > 0) {
      this.reputationScore += project.reputationDelta;
    }

    this._emit('inn:stage-changed', {
      compoundStage: this.compoundStage,
      guestCapacity: this.guestCapacity,
      diningTableCount: this.diningTableCount,
      unlockedRecipes: [...this.unlockedRecipes],
      reputationScore: this.reputationScore,
    });
  }

  serveTable(tableId, dishResult = {}) {
    const table = this.getTable(tableId);
    if (!table) {
      return {
        served: false,
        reason: 'TABLE_NOT_FOUND',
        tableId,
        matched: false,
        rewardCoin: 0,
        reputationDelta: 0,
      };
    }

    if (!table.orderSpec || table.servedDish !== null) {
      return {
        served: false,
        reason: 'ORDER_ALREADY_SERVED',
        tableId,
        matched: false,
        rewardCoin: 0,
        reputationDelta: 0,
      };
    }

    const flavorX = Number(dishResult.flavorX ?? 0);
    const medicinalY = Number(dishResult.medicinalY ?? 0);
    let rawQuality = Number.isFinite(dishResult.qualityScore) ? Number(dishResult.qualityScore) : null;
    let matched = false;

    const targetCoord = table.orderSpec?.targetCoord;
    if (targetCoord) {
      const dist = Math.hypot(flavorX - Number(targetCoord.x || 0), medicinalY - Number(targetCoord.y || 0));
      const radius = Math.max(0.1, Number(targetCoord.radius ?? 0.35));
      matched = dist <= radius;
      if (rawQuality === null) {
        rawQuality = Math.max(0, Math.min(1, 1 - dist / (radius * 2)));
      }
    } else {
      if (rawQuality === null) rawQuality = 0.75;
      const preNorm = rawQuality > 1 ? Math.min(1, rawQuality / 100) : Math.max(0, rawQuality);
      matched = preNorm >= 0.5;
    }

    const normQuality = rawQuality > 1 ? Math.min(1, rawQuality / 100) : Math.max(0, rawQuality);
    const riverBonus = table.isRiverView ? 4 : 0;
    const matchBonus = matched ? 10 : 3;
    const rewardCoin = Math.round(8 + normQuality * 10 + riverBonus + matchBonus);
    const reputationDelta = Math.round((matched ? 6 : 2) + normQuality * 4 + (table.isRiverView ? 2 : 0));

    this.economy.underworldCoin += rewardCoin;
    this.reputationScore += reputationDelta;
    table.servedDish = {
      dishId: dishResult.dishId || table.orderSpec?.dishId || 'soup_oblivion',
      flavorX,
      medicinalY,
      qualityScore: Number(normQuality.toFixed(3)),
      matched,
      servedAt: Date.now(),
    };

    const payload = {
      served: true,
      tableId,
      dishId: table.servedDish.dishId,
      matched,
      qualityScore: table.servedDish.qualityScore,
      rewardCoin,
      reputationDelta,
      totalCoin: this.economy.underworldCoin,
      reputationScore: this.reputationScore,
    };

    this._emit('inn:dish-served', payload);
    this._emit('inn:economy-changed', {
      economy: { ...this.economy },
      materials: { ...this.materials },
    });
    this.saveToStore('auto');
    return payload;
  }

  exportSaveSlice() {
    if (this.constructionManager && typeof this.constructionManager.exportState === 'function') {
      this.syncConstructionState(this.constructionManager.exportState());
    }
    return {
      day: this.currentDay,
      economy: {
        underworldCoin: this.economy.underworldCoin,
        merit: this.economy.merit,
        spiritStone: this.economy.spiritStone,
        materials: { ...this.materials },
      },
      innEstate: {
        compoundStage: this.compoundStage,
        reputationScore: this.reputationScore,
        guestCapacity: this.guestCapacity,
        diningTableCount: this.diningTableCount,
        unlockedRecipes: [...this.unlockedRecipes],
        inventory: { ...this.inventory },
        propertyStore: Array.isArray(this.propertyStore) ? this.propertyStore.map((p) => ({ ...p })) : [],
        activeConstructions: Array.isArray(this.activeConstructions) ? this.activeConstructions.map((j) => ({ ...j })) : [],
        completedConstructionIds: Array.isArray(this.completedConstructionIds) ? [...this.completedConstructionIds] : [],
        tables: this.tables.map((t) => ({
          ...t,
          position: { ...t.position },
          orderSpec: t.orderSpec ? { ...t.orderSpec, targetCoord: { ...t.orderSpec.targetCoord } } : null,
          servedDish: t.servedDish ? { ...t.servedDish } : null,
        })),
      },
      pendingSettlements: this.pendingSettlements.map((s) => ({ ...s })),
    };
  }

  hydrateFromSave(v3State) {
    if (!v3State || typeof v3State !== 'object') return this;

    if (Number.isFinite(v3State.meta?.day)) {
      this.currentDay = Math.max(1, Number(v3State.meta.day) | 0);
    }
    if (Array.isArray(v3State.sevenDayDocket?.pendingSettlements)) {
      this.pendingSettlements = v3State.sevenDayDocket.pendingSettlements.map((s) => ({ ...s }));
    }

    if (v3State.economy && typeof v3State.economy === 'object') {
      const e = v3State.economy;
      if (Number.isFinite(e.underworldCoin)) this.economy.underworldCoin = e.underworldCoin;
      if (Number.isFinite(e.merit)) this.economy.merit = e.merit;
      if (Number.isFinite(e.spiritStone)) this.economy.spiritStone = e.spiritStone;
      if (e.materials && typeof e.materials === 'object') {
        for (const key of MATERIAL_KEYS) {
          if (Number.isFinite(e.materials[key])) {
            this.materials[key] = e.materials[key];
          }
        }
      }
    }

    const est = v3State.innEstate && typeof v3State.innEstate === 'object' ? v3State.innEstate : v3State;
    if (Number.isFinite(est.compoundStage)) {
      this.compoundStage = Math.max(1, Math.min(4, Number(est.compoundStage) | 0));
      const stageDef = INN_STAGES[this.compoundStage];
      if (stageDef) {
        this.guestCapacity = stageDef.guestCapacity;
        this.diningTableCount = stageDef.diningTableCount;
        this.unlockedRecipes = [...stageDef.unlockedRecipes];
      }
    }
    if (Number.isFinite(est.reputationScore)) this.reputationScore = est.reputationScore;
    if (Number.isFinite(est.guestCapacity)) this.guestCapacity = est.guestCapacity;
    if (Number.isFinite(est.diningTableCount)) this.diningTableCount = est.diningTableCount;
    if (Array.isArray(est.unlockedRecipes)) {
      this.unlockedRecipes = [...est.unlockedRecipes];
    }
    if (est.inventory && typeof est.inventory === 'object') {
      this.inventory = { ...this.inventory, ...est.inventory };
    }
    if (Array.isArray(est.propertyStore)) {
      this.propertyStore = est.propertyStore.map((p) => (p && typeof p === 'object' ? { ...p } : p));
    }
    if (Array.isArray(est.activeConstructions)) {
      this.activeConstructions = est.activeConstructions.map((j) => (j && typeof j === 'object' ? { ...j } : j));
    }
    if (Array.isArray(est.completedConstructionIds)) {
      this.completedConstructionIds = [...est.completedConstructionIds];
    }
    if (Array.isArray(est.tables) && est.tables.length > 0) {
      this.tables = est.tables.map((t) => ({ ...t }));
    }

    if (this.constructionManager && typeof this.constructionManager.hydrateState === 'function') {
      this.constructionManager.hydrateState({
        activeConstructions: this.activeConstructions,
        completedConstructionIds: this.completedConstructionIds,
      });
    }

    return this;
  }

  saveToStore(slot = 'auto') {
    if (!this.saveStore || typeof this.saveStore.read !== 'function' || typeof this.saveStore.write !== 'function') {
      return false;
    }

    const existing = this.saveStore.read(slot) || createFreshV3({ saveSlot: slot });
    const slice = this.exportSaveSlice();

    const merged = {
      ...existing,
      meta: {
        ...(existing.meta || {}),
        day: this.currentDay,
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
      },
    };

    return this.saveStore.write(merged, slot);
  }
}
