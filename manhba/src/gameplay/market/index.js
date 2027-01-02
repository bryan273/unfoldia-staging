/**
 * src/gameplay/market/index.js
 * Unified exports and buildPhysicalMarket() builder for the 6-stall Fengdu Night Market.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { InnSimulation } from '../../inn/InnSimulation.js';
import {
  BoneTrackMapper,
  AnimationController,
  TwoBoneIK,
  SpringBoneSolver,
  FacialController,
  normalizeCharacterRig,
  cloneSkinnedHierarchy,
} from '../../npc/rig/index.js';
import {
  FENGDU_STALL_SLOTS,
  MARKET_STALLS,
  MARKET_STALL_MAP,
  MARKET_ITEMS,
  BARGAIN_TACTICS,
  MarketCatalog,
  I18N_ENTRIES,
  getStallById,
  getMarketItemById,
  listMarketItemsForStall,
  getSellPrice,
} from './MarketCatalog.js';
import { buildMarketStalls, createPriceBoardTexture } from './StallBuilder.js';
import { MarketController } from './MarketController.js';

export {
  FENGDU_STALL_SLOTS,
  MARKET_STALLS,
  MARKET_STALL_MAP,
  MARKET_ITEMS,
  BARGAIN_TACTICS,
  MarketCatalog,
  I18N_ENTRIES,
  MarketController,
  buildMarketStalls,
  createPriceBoardTexture,
  getStallById,
  getMarketItemById,
  listMarketItemsForStall,
  getSellPrice,
};

function resolveCharGltf(charGltfByKey, modelKey) {
  if (!charGltfByKey) return null;
  if (typeof charGltfByKey.get === 'function') {
    if (charGltfByKey.has(modelKey)) return charGltfByKey.get(modelKey);
    const first = charGltfByKey.values().next();
    return first.done ? null : first.value;
  }
  if (typeof charGltfByKey === 'object') {
    if (charGltfByKey[modelKey]) return charGltfByKey[modelKey];
    const keys = Object.keys(charGltfByKey);
    return keys.length > 0 ? charGltfByKey[keys[0]] : null;
  }
  return null;
}

export async function buildPhysicalMarket({
  scene = null,
  scope = null,
  navGrid = null,
  npcDirector = null,
  animBundles = [],
  charGltfByKey = new Map(),
  innSimulation = null,
  saveStore = null,
  kernel = null,
  eventBus = null,
  stallSlots = FENGDU_STALL_SLOTS,
  registerWithNpcDirector = true,
} = {}) {
  const resolvedSlots = (Array.isArray(stallSlots) && stallSlots.length > 0 ? stallSlots : FENGDU_STALL_SLOTS)
    .map((s) => MARKET_STALL_MAP[s.stallId] || s);

  const builtStalls = buildMarketStalls({
    scene,
    scope,
    navGrid,
    stallSlots: resolvedSlots,
  });

  const resolvedSaveStore = saveStore || innSimulation?.saveStore || kernel?.saveStore || null;
  const resolvedEventBus = eventBus || innSimulation?.eventBus || kernel?.eventBus || null;

  let resolvedInnSim = innSimulation;
  if (!resolvedInnSim) {
    resolvedInnSim = new InnSimulation({
      saveStore: resolvedSaveStore,
      eventBus: resolvedEventBus,
    });
    const savedState = resolvedSaveStore?.read?.('auto');
    if (savedState) {
      resolvedInnSim.hydrateFromSave(savedState);
    }
  } else {
    if (!resolvedInnSim.saveStore && resolvedSaveStore) {
      resolvedInnSim.saveStore = resolvedSaveStore;
    }
    if (!resolvedInnSim.eventBus && resolvedEventBus) {
      resolvedInnSim.eventBus = resolvedEventBus;
    }
  }

  const marketController = new MarketController({
    kernel,
    innSimulation: resolvedInnSim,
    saveStore: resolvedSaveStore,
    eventBus: resolvedEventBus,
    stalls: builtStalls.stalls,
    shopCounterLight: builtStalls.shopCounterLight || null,
  });

  const sharedMapper = new BoneTrackMapper();
  const vendorSpecs = [];

  for (let i = 0; i < builtStalls.stalls.length; i++) {
    const stall = builtStalls.stalls[i];
    const gltf = resolveCharGltf(charGltfByKey, stall.modelKey);

    let root = null;
    let animController = null;
    let facial = null;
    let ik = null;
    let springSolver = null;

    if (gltf && gltf.scene) {
      const cloned = cloneSkinnedHierarchy(gltf.scene);
      root = normalizeCharacterRig(cloned, { targetHeight: 1.68 });
      root.traverse((node) => {
        if (node.isMesh || node.isSkinnedMesh) {
          node.frustumCulled = false;
          node.castShadow = false;
          node.receiveShadow = true;
        }
      });

      const profile = sharedMapper.extractRigProfile(root);
      ik = new TwoBoneIK(root, profile.bonesByName);
      springSolver = new SpringBoneSolver(root, {
        hairPreset: stall.modelKey === 'HoHa' ? 'baiwuchang_hair' : 'heiwuchang_hair',
      });
      facial = new FacialController({
        root,
        headBone: profile.bonesByName.head || null,
        jawBone: profile.bonesByName.jaw || null,
        noBlink: stall.modelKey === 'HoHa',
      });
      animController = new AnimationController({
        root,
        profile,
        mapper: sharedMapper,
        ik,
        springSolver,
        facial,
      });

      for (let b = 0; b < animBundles.length; b++) {
        const bundle = animBundles[b];
        if (bundle?.animations) {
          animController.registerClipBundle(bundle.animations, bundle.scene);
        }
      }
      animController.playBase('vendor_weigh_abacus', { fadeSec: 0, loop: true });
    } else {
      root = new THREE.Group();
      root.name = `VendorFallback_${stall.stallId}`;
    }

    const vPos = stall.vendorPos || stall.slotCenter;
    root.position.set(vPos[0], vPos[1], vPos[2]);
    root.rotation.y = stall.yaw ?? 0;

    if (scene) {
      scene.add(root);
    }
    if (scope && typeof scope.trackObject3D === 'function') {
      scope.trackObject3D(root);
    }

    const stations = {
      stall_back: { x: vPos[0], y: vPos[1], z: vPos[2], floorId: 0 },
      market_stall: { x: vPos[0], y: vPos[1], z: vPos[2], floorId: 0 },
    };

    const vendorSpec = {
      id: `t2_vendor_${i + 1}`,
      stallId: stall.stallId,
      tier: 2,
      role: 'vendor',
      modelKey: stall.modelKey,
      castShadow: false,
      initialStepIndex: 1,
      navFloor: 0,
      stations,
      position: { x: vPos[0], y: vPos[1], z: vPos[2] },
      root,
      animController,
      facial,
      ik,
      springSolver,
      socialCooldown: i * 1.5,
    };

    vendorSpecs.push(vendorSpec);
  }

  let vendorAgents = vendorSpecs;
  if (npcDirector && registerWithNpcDirector && typeof npcDirector.spawnRoster === 'function') {
    const existingIds = new Set((npcDirector.agents || []).map((a) => a.id));
    const toSpawn = vendorSpecs.filter((s) => !existingIds.has(s.id));
    if (toSpawn.length > 0) {
      npcDirector.spawnRoster({ agents: toSpawn });
    }
    const spawnedById = new Map((npcDirector.agents || []).map((a) => [a.id, a]));
    vendorAgents = vendorSpecs.map((spec) => spawnedById.get(spec.id) || spec);
  }

  for (let i = 0; i < builtStalls.stalls.length; i++) {
    const stall = builtStalls.stalls[i];
    const agent = vendorAgents[i] || vendorSpecs[i];
    stall.vendorAgent = agent;
    marketController.attachVendorAgent(stall.stallId, agent);
  }

  return {
    marketController,
    marketGroup: builtStalls.marketGroup,
    batchedMesh: builtStalls.batchedMesh,
    stalls: builtStalls.stalls,
    interactables: builtStalls.interactables,
    vendorAgents,
    drawCallEstimate: builtStalls.drawCallEstimate,
    dispose() {
      marketController.dispose();
      sharedMapper.clearCache();
      vendorSpecs.length = 0;
    },
  };
}
