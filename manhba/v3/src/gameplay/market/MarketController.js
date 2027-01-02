/**
 * MarketController
 * Handles 6-stall Fengdu Night Market transactions (Buy, Sell, Bargain / Mac Ca),
 * deterministic vendor personality/patience logic, vendor 3D animations & expressions,
 * BatchedMesh shelf stock visual pulse, and 1:1 InnSimulation + SaveStoreV3 RMW sync.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { createFreshV3 } from '../../core/SaveStoreV3.js';
import {
  MARKET_STALLS,
  MARKET_ITEMS,
  BARGAIN_TACTICS,
  getStallById,
  getMarketItemById,
  listMarketItemsForStall,
  getSellPrice,
} from './MarketCatalog.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/market/MarketController',
  phase: 'VS-M4',
  responsibility: 'Buy/Sell/Bargain state machine, vendor NPC animations, shelf BatchedMesh pulse, and SaveStoreV3 RMW sync',
});

const PERSONALITY_MODIFIERS = Object.freeze({
  cheerful_peddler: 0.14,
  gossip_hawker: 0.12,
  calm_scholar: 0.06,
  shrewd_carpenter: 0.0,
  proud_artisan: -0.08,
  stern_warden: -0.12,
});

const MATERIAL_MARKET_TO_KEY = Object.freeze({
  mat_am_moc: 'agedTimber',
  mat_thanh_thach: 'bluestone',
  mat_ngoa_thanh_tu: 'celadonTile',
  mat_linh_to: 'spiritSilk',
});

const MATERIAL_KEY_TO_MARKET = Object.freeze({
  agedTimber: 'mat_am_moc',
  bluestone: 'mat_thanh_thach',
  celadonTile: 'mat_ngoa_thanh_tu',
  spiritSilk: 'mat_linh_to',
});

const MATERIAL_FALLBACK_NAMES = Object.freeze({
  agedTimber: 'Âm Mộc',
  bluestone: 'Thanh Thạch',
  celadonTile: 'Ngõa Thanh Từ',
  spiritSilk: 'Linh Tơ',
});

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function parseStrictPositiveInt(qty) {
  if (typeof qty !== 'number' || !Number.isFinite(qty) || !Number.isInteger(qty) || qty < 1 || qty > 999999) {
    return null;
  }
  return qty;
}

export class MarketController {
  constructor({
    kernel = null,
    innSimulation = null,
    saveStore = null,
    eventBus = null,
    stalls = [],
    shopCounterLight = null,
  } = {}) {
    this.kernel = kernel;
    this.innSimulation = innSimulation;
    this.saveStore = saveStore || innSimulation?.saveStore || kernel?.saveStore || null;
    this.eventBus = eventBus || innSimulation?.eventBus || kernel?.eventBus || null;
    this.shopCounterLight = shopCounterLight || null;

    this._stallMap = new Map();
    this._sellRemainder = new Map();
    this._unsubs = [];
    this._disposed = false;

    // Reusable Three.js scratch objects for shelf BatchedMesh pulse animation
    this._pulseScaleVec = new THREE.Vector3();
    this._pulsePosVec = new THREE.Vector3();
    this._pulseMat = new THREE.Matrix4();

    this._initStalls(stalls);
    this._bindEventBus();
  }

  _initStalls(inputStalls) {
    const byId = new Map();
    if (Array.isArray(inputStalls)) {
      for (const s of inputStalls) {
        if (s && s.stallId) byId.set(s.stallId, s);
      }
    }

    for (const def of MARKET_STALLS) {
      const runtime = byId.get(def.stallId) || {};
      const stock = new Map();
      for (const itemId of def.itemIds) {
        const item = MARKET_ITEMS[itemId];
        if (item) {
          stock.set(itemId, item.initialStock ?? 8);
        }
      }

      this._stallMap.set(def.stallId, {
        def,
        runtime,
        stock,
        relationship: def.initialRelationship ?? 40,
        bargainAttempts: 0,
        bargainState: {
          activeDiscountPct: 0,
          lockedItemId: null,
          patience: def.maxPatience ?? 3,
          maxPatience: def.maxPatience ?? 3,
          lastDialogue: def.greeting || '',
          lastDialogueKey: def.greetingKey || '',
          mood: 'calm',
          moodKey: 'shop_mood_calm',
          lockedOut: false,
        },
        vendorAgent: runtime.vendorAgent || null,
      });
    }
  }

  attachVendorAgent(stallId, agent) {
    const rec = this._stallMap.get(stallId);
    if (!rec) return false;
    rec.vendorAgent = agent;
    if (rec.runtime) {
      rec.runtime.vendorAgent = agent;
    }
    return true;
  }

  attachStallRuntime(stallRecords) {
    if (!Array.isArray(stallRecords)) return;
    for (const r of stallRecords) {
      if (!r || !r.stallId) continue;
      const rec = this._stallMap.get(r.stallId);
      if (rec) {
        rec.runtime = r;
        if (r.vendorAgent) rec.vendorAgent = r.vendorAgent;
      }
    }
  }

  _bindEventBus() {
    if (!this.eventBus || typeof this.eventBus.on !== 'function') return;

    this._unsubs.push(
      this.eventBus.on('ui:shop-transaction', (payload) => {
        if (!payload || this._disposed) return;
        const mode = payload.mode || 'buy';
        const stallId = payload.stallId || 'stall_apothecary';
        const itemId = payload.itemId || payload.item?.id;
        const qty = payload.qty === undefined ? 1 : payload.qty;

        if (mode === 'buy') {
          this.buyItem(stallId, itemId, qty);
        } else if (mode === 'sell') {
          this.sellItem(stallId, itemId, qty);
        } else if (mode === 'bargain' || mode === 'haggle') {
          const tacticId = payload.tacticId || (
            payload.offeredDiscountPct >= 25
              ? 'bold_cut'
              : payload.offeredDiscountPct <= 12
                ? 'gentle_ask'
                : 'fair_haggle'
          );
          this.submitBargain(stallId, itemId, tacticId);
        }
      })
    );
  }

  _triggerVendorAnim(rec, clipName, exprName = 'calm', { talking = false } = {}) {
    const agent = rec?.vendorAgent;
    if (!agent) return;
    if (agent.facial) {
      agent.facial.setExpression?.(exprName, 0.85);
      agent.facial.setTalking?.(talking, talking ? 0.6 : 0);
    }
    const ctrl = agent.animController;
    if (!ctrl) return;
    if (ctrl.setUpperBodyOverride && (clipName === 'hand_over_item' || clipName === 'bow_greet_polite')) {
      ctrl.setUpperBodyOverride(clipName, { weight: 1.0, fadeSec: 0.14, loop: false });
    } else if (ctrl.playBase) {
      ctrl.playBase(clipName, { fadeSec: 0.16, loop: false });
    }
  }

  _pulseShelfItem(rec, itemId) {
    const slots = rec?.runtime?.shelfItemSlots;
    if (!Array.isArray(slots) || slots.length === 0) return;
    let matched = false;
    for (let i = 0; i < slots.length; i++) {
      if (slots[i].itemId === itemId) {
        slots[i].pulseTimer = 0.45;
        matched = true;
      }
    }
    if (!matched && slots[0]) {
      slots[0].pulseTimer = 0.45;
    }
  }

  _safeEmitSim(sim, eventName, payload) {
    if (!sim || typeof sim._emit !== 'function') return;
    try {
      sim._emit(eventName, payload);
    } catch (err) {
      console.warn(`[MarketController] Post-commit listener error on ${eventName}:`, err);
    }
  }

  _safeEmitBus(eventName, payload) {
    if (!this.eventBus || typeof this.eventBus.emit !== 'function') return;
    try {
      this.eventBus.emit(eventName, payload);
    } catch (err) {
      console.warn(`[MarketController] Post-commit listener error on ${eventName}:`, err);
    }
  }

  _syncSaveStore({ purchasedFurniture = null } = {}) {
    const store = this.saveStore || this.innSimulation?.saveStore || this.kernel?.saveStore;
    if (!store || typeof store.read !== 'function' || typeof store.write !== 'function') {
      return false;
    }

    const existing = store.read('auto') || createFreshV3({ saveSlot: 'auto' });
    const simSlice = this.innSimulation?.exportSaveSlice?.() || null;

    let nextPropertyStore;
    if (simSlice?.innEstate?.propertyStore) {
      nextPropertyStore = [...simSlice.innEstate.propertyStore];
    } else {
      nextPropertyStore = Array.isArray(existing.innEstate?.propertyStore)
        ? [...existing.innEstate.propertyStore]
        : [];
      if (purchasedFurniture) {
        nextPropertyStore.push(purchasedFurniture);
      }
    }

    const npcRelationships = { ...(existing.playerAgency?.npcRelationships || {}) };
    for (const [stallId, rec] of this._stallMap.entries()) {
      npcRelationships[rec.def.vendorId || stallId] = {
        affinity: rec.relationship,
        stallId,
      };
    }

    const merged = {
      ...existing,
      meta: simSlice
        ? {
            ...(existing.meta || {}),
            day: simSlice.day,
          }
        : existing.meta,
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
      sevenDayDocket: simSlice
        ? {
            ...(existing.sevenDayDocket || {}),
            pendingSettlements: simSlice.pendingSettlements,
          }
        : existing.sevenDayDocket,
      innEstate: {
        ...(existing.innEstate || {}),
        ...(simSlice?.innEstate || {}),
        propertyStore: nextPropertyStore,
      },
      playerAgency: {
        ...(existing.playerAgency || {}),
        npcRelationships,
      },
    };

    return store.write(merged, 'auto');
  }

  openStall(stallId) {
    const rec = this._stallMap.get(stallId);
    if (!rec) return null;
    rec.bargainState.activeDiscountPct = 0;
    rec.bargainState.lockedItemId = null;
    rec.bargainState.patience = rec.def.maxPatience ?? 3;
    rec.bargainState.maxPatience = rec.def.maxPatience ?? 3;
    rec.bargainState.lockedOut = false;
    rec.bargainState.lastDialogue = rec.def.greeting;
    rec.bargainState.lastDialogueKey = rec.def.greetingKey || '';
    rec.bargainState.mood = 'calm';
    rec.bargainState.moodKey = 'shop_mood_calm';
    if (this.shopCounterLight) {
      const sign = rec.def.side === 'west' ? 1 : -1;
      const sx = rec.def.slotCenter[0] + sign * 2.15;
      const sz = rec.def.slotCenter[2];
      this.shopCounterLight.position.set(sx, 2.05, sz);
      this.shopCounterLight.intensity = 6.5;
    }
    this._triggerVendorAnim(rec, 'bow_greet_polite', 'gentle', { talking: true });
    return this.getStallState(stallId);
  }

  closeStall(stallId) {
    const rec = this._stallMap.get(stallId);
    if (this.shopCounterLight) {
      this.shopCounterLight.intensity = 0.0;
    }
    if (!rec) return;
    rec.bargainState.activeDiscountPct = 0;
    rec.bargainState.lockedItemId = null;
    rec.bargainState.patience = rec.def.maxPatience ?? 3;
    rec.bargainState.lockedOut = false;
    rec.bargainState.mood = 'calm';
    rec.bargainState.moodKey = 'shop_mood_calm';
    if (rec.vendorAgent?.facial) {
      rec.vendorAgent.facial.setTalking?.(false, 0);
      rec.vendorAgent.facial.setExpression?.('calm', 0.6);
    }
  }

  getEffectiveUnitPrice(stallId, itemId) {
    const rec = this._stallMap.get(stallId);
    const item = getMarketItemById(itemId);
    if (!item) return 0;
    if (!rec) return item.basePrice;
    const bs = rec.bargainState;
    const discountApplies =
      bs.activeDiscountPct > 0 && (!bs.lockedItemId || bs.lockedItemId === itemId);
    const pct = discountApplies ? bs.activeDiscountPct : 0;
    return Math.max(1, Math.round(item.basePrice * (1 - pct / 100)));
  }

  getStallState(stallId) {
    const rec = this._stallMap.get(stallId) || this._stallMap.values().next().value;
    if (!rec) return null;

    const items = listMarketItemsForStall(rec.def.stallId).map((it) => ({
      ...it,
      stock: rec.stock.get(it.id) ?? 0,
      effectivePrice: this.getEffectiveUnitPrice(rec.def.stallId, it.id),
      sellPrice: getSellPrice(it.id),
    }));

    return {
      stall: rec.def,
      items,
      relationship: rec.relationship,
      bargainAttempts: rec.bargainAttempts,
      bargainState: { ...rec.bargainState },
      economy: this.innSimulation ? { ...this.innSimulation.economy } : { underworldCoin: 0 },
      materials: this.innSimulation ? { ...this.innSimulation.materials } : { agedTimber: 0 },
      sellable: this.listSellableInventory(),
    };
  }

  getShopPayload(stallId) {
    const state = this.getStallState(stallId);
    if (!state) return null;
    const cam = state.stall.cameraOptions || {};
    return {
      stallId: state.stall.stallId,
      stall: state.stall,
      vendorName: state.stall.vendorName,
      vendorNameKey: state.stall.vendorNameKey,
      items: state.items,
      marketController: this,
      innSimulation: this.innSimulation,
      cameraOptions: {
        stationPos: Array.isArray(cam.stationPos) ? [...cam.stationPos] : [0, 1.56, 0],
        lookAt: Array.isArray(cam.lookAt) ? [...cam.lookAt] : [0, 1.24, -1],
        duration: cam.duration ?? 0.35,
        fov: cam.fov ?? 50,
      },
    };
  }

  listSellableInventory() {
    const list = [];
    if (!this.innSimulation) return list;

    const mats = this.innSimulation.materials || {};
    for (const [matKey, amount] of Object.entries(mats)) {
      if ((Number(amount) || 0) <= 0) continue;
      const marketId = MATERIAL_KEY_TO_MARKET[matKey];
      const marketItem = marketId ? getMarketItemById(marketId) : null;
      list.push({
        id: matKey,
        itemId: matKey,
        kind: 'material',
        materialKey: matKey,
        nameKey: marketItem?.nameKey || matKey,
        fallbackName: MATERIAL_FALLBACK_NAMES[matKey] || matKey,
        count: Number(amount),
        sellPrice: marketItem ? getSellPrice(marketItem.id) : 6,
      });
    }

    const inv = this.innSimulation.inventory || {};
    for (const [itemId, count] of Object.entries(inv)) {
      if ((Number(count) || 0) <= 0) continue;
      const marketItem = getMarketItemById(itemId);
      list.push({
        id: itemId,
        itemId,
        kind: 'item',
        nameKey: marketItem?.nameKey || `ing_${itemId}`,
        fallbackName: marketItem?.fallbackName || itemId,
        count: Number(count),
        sellPrice: marketItem ? getSellPrice(itemId) : 5,
      });
    }

    return list;
  }

  submitBargain(stallId, itemId, tacticId = 'fair_haggle') {
    const rec = this._stallMap.get(stallId);
    const item = getMarketItemById(itemId);
    if (!rec || !item) {
      return { ok: false, reason: 'UNKNOWN_STALL_OR_ITEM' };
    }

    const tactic = BARGAIN_TACTICS.find((t) => t.id === tacticId) || BARGAIN_TACTICS[1];
    const bs = rec.bargainState;

    if (bs.patience <= 0 || bs.lockedOut) {
      bs.lockedOut = true;
      bs.lastDialogue = rec.def.bargainFailLine;
      bs.lastDialogueKey = rec.def.bargainFailKey || '';
      bs.mood = 'angry';
      bs.moodKey = 'shop_mood_angry';
      this._triggerVendorAnim(rec, 'talk_argue_angry', 'angry', { talking: true });
      const result = {
        ok: false,
        reason: 'PATIENCE_EXHAUSTED',
        stallId,
        itemId,
        tacticId: tactic.id,
        bargainState: { ...bs },
      };
      this.eventBus?.emit?.('market:bargain-updated', result);
      return result;
    }

    const personalityMod = PERSONALITY_MODIFIERS[rec.def.personality] ?? 0;
    const relMod = ((rec.relationship - 40) / 100) * 0.25;
    const attemptPenalty = (rec.bargainAttempts % 2) * 0.08;
    const successProb = clamp(tactic.baseSuccessProb + personalityMod + relMod - attemptPenalty, 0.12, 0.95);
    const deterministicThreshold = [0.42, 0.68, 0.28, 0.78, 0.54][rec.bargainAttempts % 5];

    rec.bargainAttempts += 1;
    const succeeded = successProb >= deterministicThreshold;

    if (succeeded) {
      bs.activeDiscountPct = Math.max(bs.activeDiscountPct, tactic.discountPct);
      bs.lockedItemId = itemId;
      bs.lastDialogue = rec.def.bargainSuccessLine;
      bs.lastDialogueKey = rec.def.bargainSuccessKey || '';
      bs.mood = 'gentle';
      bs.moodKey = 'shop_mood_gentle';
      rec.relationship = Math.min(100, rec.relationship + 3);
      this._triggerVendorAnim(rec, 'talk_calm', 'gentle', { talking: true });
    } else {
      bs.patience = Math.max(0, bs.patience - 1);
      bs.lockedOut = bs.patience <= 0;
      bs.lastDialogue = rec.def.bargainFailLine;
      bs.lastDialogueKey = rec.def.bargainFailKey || '';
      bs.mood = bs.lockedOut ? 'angry' : 'stern';
      bs.moodKey = `shop_mood_${bs.mood}`;
      this._triggerVendorAnim(rec, 'talk_argue_angry', bs.lockedOut ? 'angry' : 'stern', { talking: true });
    }

    const effectivePrice = this.getEffectiveUnitPrice(stallId, itemId);
    const payload = {
      ok: succeeded,
      mode: 'bargain',
      stallId,
      itemId,
      tacticId: tactic.id,
      discountPct: succeeded ? bs.activeDiscountPct : 0,
      effectivePrice,
      relationship: rec.relationship,
      bargainState: { ...bs },
      bargainResult: {
        succeeded,
        discountPct: succeeded ? bs.activeDiscountPct : 0,
        patienceRemaining: bs.patience,
        lockedOut: bs.lockedOut,
        dialogue: bs.lastDialogue,
      },
    };

    this.eventBus?.emit?.('market:bargain-updated', payload);
    this.eventBus?.emit?.('market:transaction-complete', payload);
    return payload;
  }

  buyItem(stallId, itemId, qty = 1) {
    const buyQty = parseStrictPositiveInt(qty);
    if (buyQty === null) {
      return { ok: false, reason: 'INVALID_QUANTITY', stallId, itemId, qty };
    }
    const rec = this._stallMap.get(stallId);
    const item = getMarketItemById(itemId);
    if (!rec || !item) {
      return { ok: false, reason: 'UNKNOWN_STALL_OR_ITEM' };
    }

    const curStock = rec.stock.get(itemId) ?? 0;
    if (curStock < buyQty) {
      return {
        ok: false,
        reason: 'OUT_OF_STOCK',
        stallId,
        itemId,
        stock: curStock,
      };
    }

    const unitPrice = this.getEffectiveUnitPrice(stallId, itemId);
    const totalPrice = unitPrice * buyQty;

    if (this.innSimulation && !this.innSimulation.canAfford({ coin: totalPrice })) {
      rec.bargainState.lastDialogue = 'Ngân lượng không đủ rồi, hay chọn món vừa túi hơn nhé.';
      rec.bargainState.lastDialogueKey = 'shop_err_insufficient_coin_line';
      rec.bargainState.mood = 'stern';
      rec.bargainState.moodKey = 'shop_mood_stern';
      this._triggerVendorAnim(rec, 'talk_sad_hesitate', 'frown_solemn', { talking: true });
      const failPayload = {
        ok: false,
        mode: 'buy',
        reason: 'INSUFFICIENT_COIN',
        stallId,
        itemId,
        qty: buyQty,
        unitPrice,
        finalPrice: totalPrice,
        totalPrice,
        coinAfter: this.innSimulation.economy.underworldCoin,
        materialsAfter: { ...this.innSimulation.materials },
      };
      this.eventBus?.emit?.('market:transaction-complete', failPayload);
      return failPayload;
    }

    const grantAmount = buyQty * (item.yieldQty || 1);
    let purchasedFurniture = null;
    let grantedItemId = null;
    let grantedItemQty = null;

    const sim = this.innSimulation;
    const prevCoin = sim ? Number(sim.economy?.underworldCoin || 0) : 0;
    const prevMatVal = sim && item.itemType === 'material' && item.materialKey
      ? Number(sim.materials?.[item.materialKey] || 0)
      : 0;
    const targetCatalogOrItemId = item.itemType === 'furniture'
      ? (item.catalogId || item.itemId || item.id)
      : (item.itemId || item.id);
    const prevInvQty = sim && typeof sim.getItemCount === 'function'
      ? sim.getItemCount(targetCatalogOrItemId)
      : 0;
    const prevPropStoreLen = sim && Array.isArray(sim.propertyStore)
      ? sim.propertyStore.length
      : 0;
    const prevRel = rec.relationship;
    const prevBargain = { ...rec.bargainState };

    try {
      if (sim) {
        const spent = sim.spend({ coin: totalPrice }, { emit: false });
        if (!spent) {
          throw new Error('SPEND_FAILED');
        }

        if (item.itemType === 'material' && item.materialKey) {
          sim.materials[item.materialKey] = prevMatVal + grantAmount;
        } else if (item.itemType === 'furniture') {
          purchasedFurniture = {
            catalogId: targetCatalogOrItemId,
            qty: grantAmount,
            boughtAt: Date.now(),
            sourceStallId: stallId,
          };
          if (typeof sim.addOwnedFurniture === 'function') {
            grantedItemQty = sim.addOwnedFurniture(targetCatalogOrItemId, grantAmount, {
              boughtAt: purchasedFurniture.boughtAt,
              sourceStallId: stallId,
              persist: false,
              emit: false,
            });
          } else {
            grantedItemQty = sim.addItem(targetCatalogOrItemId, grantAmount, { emit: false });
          }
          grantedItemId = targetCatalogOrItemId;
        } else {
          grantedItemQty = sim.addItem(targetCatalogOrItemId, grantAmount, { emit: false });
          grantedItemId = targetCatalogOrItemId;
        }
      }

      rec.stock.set(itemId, Math.max(0, curStock - buyQty));
      rec.relationship = Math.min(100, rec.relationship + 2);
      rec.bargainState.lastDialogue = rec.def.buyCompleteLine;
      rec.bargainState.lastDialogueKey = rec.def.buyCompleteKey || '';
      rec.bargainState.mood = 'relieved';
      rec.bargainState.moodKey = 'shop_mood_relieved';
      if (rec.bargainState.lockedItemId === itemId) {
        rec.bargainState.activeDiscountPct = 0;
        rec.bargainState.lockedItemId = null;
      }

      this._syncSaveStore({ purchasedFurniture });
    } catch {
      if (sim) {
        if (sim.economy) {
          sim.economy.underworldCoin = prevCoin;
        }
        if (item.itemType === 'material' && item.materialKey && sim.materials) {
          sim.materials[item.materialKey] = prevMatVal;
        } else if (sim.inventory) {
          if (prevInvQty <= 0 && !Object.hasOwn(sim.inventory, targetCatalogOrItemId)) {
            delete sim.inventory[targetCatalogOrItemId];
          } else {
            sim.inventory[targetCatalogOrItemId] = prevInvQty;
          }
          if (Array.isArray(sim.propertyStore) && sim.propertyStore.length > prevPropStoreLen) {
            sim.propertyStore.length = prevPropStoreLen;
          }
        }
      }
      rec.stock.set(itemId, curStock);
      rec.relationship = prevRel;
      rec.bargainState = prevBargain;
      return {
        ok: false,
        mode: 'buy',
        reason: 'TRANSACTION_FAILED',
        stallId,
        itemId,
        qty: buyQty,
        coinAfter: sim?.economy?.underworldCoin ?? 0,
      };
    }

    if (sim) {
      if (grantedItemId !== null && grantedItemQty !== null) {
        this._safeEmitSim(sim, 'inn:inventory-changed', { itemId: grantedItemId, qty: grantedItemQty });
      }
      this._safeEmitSim(sim, 'inn:economy-changed', {
        economy: { ...sim.economy },
        materials: { ...sim.materials },
      });
    }

    this._triggerVendorAnim(rec, 'hand_over_item', 'relieved', { talking: false });
    this._pulseShelfItem(rec, itemId);

    const payload = {
      ok: true,
      mode: 'buy',
      stallId,
      itemId,
      qty: buyQty,
      grantAmount,
      unitPrice,
      finalPrice: totalPrice,
      totalPrice,
      stockAfter: rec.stock.get(itemId),
      coinAfter: this.innSimulation?.economy?.underworldCoin ?? 0,
      materialsAfter: this.innSimulation ? { ...this.innSimulation.materials } : {},
      bargainResult: { ...rec.bargainState },
    };

    this._safeEmitBus('market:transaction-complete', payload);
    return payload;
  }

  sellItem(stallId, itemOrMatId, qty = 1) {
    const sellQty = parseStrictPositiveInt(qty);
    if (sellQty === null) {
      return { ok: false, reason: 'INVALID_QUANTITY', stallId, itemId: itemOrMatId, qty };
    }
    const rec = this._stallMap.get(stallId) || getStallById(stallId);
    if (!rec || !this.innSimulation) {
      return { ok: false, reason: 'UNAVAILABLE' };
    }

    // Resolve whether selling a material (by materialKey or marketId) or inventory item
    const resolvedMatKey = MATERIAL_MARKET_TO_KEY[itemOrMatId]
      || (Object.hasOwn(this.innSimulation.materials, itemOrMatId) ? itemOrMatId : null);

    let unitSellPrice = 5;
    let restockMarketId = itemOrMatId;
    if (resolvedMatKey) {
      const avail = Number(this.innSimulation.materials[resolvedMatKey] || 0);
      if (avail < sellQty) {
        return { ok: false, reason: 'INSUFFICIENT_QUANTITY', available: avail };
      }
      this.innSimulation.materials[resolvedMatKey] = avail - sellQty;
      const marketId = MATERIAL_KEY_TO_MARKET[resolvedMatKey];
      restockMarketId = marketId || itemOrMatId;
      unitSellPrice = marketId ? getSellPrice(marketId) : 6;
    } else {
      const marketMeta = getMarketItemById(itemOrMatId);
      const isFurniture = marketMeta?.itemType === 'furniture';
      const avail = isFurniture && typeof this.innSimulation.getOwnedFurnitureCount === 'function'
        ? this.innSimulation.getOwnedFurnitureCount(itemOrMatId)
        : this.innSimulation.getItemCount(itemOrMatId);
      if (avail < sellQty) {
        return { ok: false, reason: 'INSUFFICIENT_QUANTITY', available: avail };
      }
      if (isFurniture && typeof this.innSimulation.consumeOwnedFurniture === 'function') {
        this.innSimulation.consumeOwnedFurniture(itemOrMatId, sellQty, { persist: false });
      } else {
        this.innSimulation.consumeItem(itemOrMatId, sellQty);
      }
      unitSellPrice = getSellPrice(itemOrMatId);
    }

    const totalCredit = unitSellPrice * sellQty;
    this.innSimulation.refund({ coin: totalCredit });

    const stallRec = this._stallMap.get(stallId);
    if (stallRec) {
      stallRec.relationship = Math.min(100, stallRec.relationship + 1);
      stallRec.bargainState.lastDialogue = stallRec.def.sellCompleteLine;
      stallRec.bargainState.lastDialogueKey = stallRec.def.sellCompleteKey || '';
      stallRec.bargainState.mood = 'calm';
      stallRec.bargainState.moodKey = 'shop_mood_calm';
      if (stallRec.stock.has(restockMarketId)) {
        const marketItem = getMarketItemById(restockMarketId);
        const yieldQty = Math.max(1, marketItem?.yieldQty || 1);
        if (yieldQty > 1) {
          const remKey = `${stallId}:${restockMarketId}`;
          const accumulated = (this._sellRemainder.get(remKey) || 0) + sellQty;
          const wholeBundles = Math.floor(accumulated / yieldQty);
          this._sellRemainder.set(remKey, accumulated % yieldQty);
          if (wholeBundles > 0) {
            stallRec.stock.set(restockMarketId, (stallRec.stock.get(restockMarketId) || 0) + wholeBundles);
          }
        } else {
          stallRec.stock.set(restockMarketId, (stallRec.stock.get(restockMarketId) || 0) + sellQty);
        }
      }
      this._triggerVendorAnim(stallRec, 'vendor_weigh_abacus', 'calm', { talking: false });
      this._pulseShelfItem(stallRec, restockMarketId);
    }

    this._syncSaveStore();

    const payload = {
      ok: true,
      mode: 'sell',
      stallId,
      itemId: itemOrMatId,
      qty: sellQty,
      unitPrice: unitSellPrice,
      finalPrice: totalCredit,
      totalPrice: totalCredit,
      coinAfter: this.innSimulation.economy.underworldCoin,
      materialsAfter: { ...this.innSimulation.materials },
      bargainResult: stallRec ? { ...stallRec.bargainState } : null,
    };

    this._safeEmitBus('market:transaction-complete', payload);
    return payload;
  }

  update(dt = 0) {
    if (this._disposed || !dt || dt <= 0) return;
    const safeDt = Math.min(0.1, dt);

    for (const rec of this._stallMap.values()) {
      const slots = rec.runtime?.shelfItemSlots;
      const batchedMesh = rec.runtime?.shelfBatchedMesh;
      if (!Array.isArray(slots) || !batchedMesh) continue;

      let dirty = false;
      for (let i = 0; i < slots.length; i++) {
        const s = slots[i];
        if (!s || s.pulseTimer <= 0) continue;

        s.pulseTimer = Math.max(0, s.pulseTimer - safeDt);
        const phase = s.pulseTimer / 0.45;
        const bounce = Math.sin((1 - phase) * Math.PI);
        const sc = s.baseScale * (1 + bounce * 0.28);

        this._pulsePosVec.copy(s.basePos);
        this._pulsePosVec.y += bounce * 0.08;
        this._pulseScaleVec.set(sc, sc, sc);
        this._pulseMat.compose(this._pulsePosVec, s.baseQuat, this._pulseScaleVec);
        batchedMesh.setMatrixAt(s.instanceId, this._pulseMat);
        dirty = true;
      }

      if (dirty && batchedMesh.instanceMatrix) {
        batchedMesh.instanceMatrix.needsUpdate = true;
      }
    }
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    for (const unsub of this._unsubs) {
      if (typeof unsub === 'function') unsub();
    }
    this._unsubs.length = 0;
    this._stallMap.clear();
  }
}
