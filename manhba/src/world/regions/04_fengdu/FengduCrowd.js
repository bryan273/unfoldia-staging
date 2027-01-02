/**
 * FengduCrowd
 * Loads Fengdu hero Quy Than + crowd GLBs in bounded batches (<= 3 concurrent),
 * preserves Quy Than canonical scales via normalizeCharacterRig(..., { preserveScale: true }),
 * sets castShadow = false on Tier 1 & Tier 2 NPCs, and spawns 31 active NPCs
 * (16 Tier1Crowd + 3 Tier2 story vendors + 6 Tier2 market vendors + 2 Tier2 patrol/porters + 4 Tier3 Quy Than).
 */

import {
  BoneTrackMapper,
  AnimationController,
  TwoBoneIK,
  SpringBoneSolver,
  FacialController,
  normalizeCharacterRig,
  cloneSkinnedHierarchy,
} from '../../../npc/rig/index.js';
import { NPCDirector, SocialDirector } from '../../../npc/index.js';
import { FENGDU_ELEVATIONS } from './FengduCityLayout.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/regions/04_fengdu/FengduCrowd',
  phase: 'VS-M4',
  regionId: 'reg_04_fengdu',
  responsibility: '31-NPC Fengdu crowd, Tier 2 patrols/vendors, and 4 Tier 3 Quy Than deities',
});

export const FENGDU_CROWD_CHAR_URLS = Object.freeze({
  // Tier 3 Quy Than Hero GLBs (Worker A)
  hei_wuchang: './assets/characters/hei_wuchang.glb',
  bai_wuchang: './assets/characters/bai_wuchang.glb',
  niu_tou: './assets/characters/niu_tou.glb',
  ma_mian: './assets/characters/ma_mian.glb',
  // Distinct crowd & vendor GLBs (zero sharing with Tam Sinh Quan hero staff B/C/ThoiHanh/HoHa)
  Case14: './assets/characters/Case14.glb',
  Case15: './assets/characters/Case15.glb',
  Case25: './assets/characters/Case25.glb',
  Case30: './assets/characters/Case30.glb',
  ToDao: './assets/characters/ToDao.glb',
  HaKhang: './assets/characters/HaKhang.glb',
  DuocVien2: './assets/characters/DuocVien2.glb',
  E: './assets/characters/E.glb',
  R5: './assets/characters/R5.glb',
  R6: './assets/characters/R6.glb',
});

const HERO_FALLBACK_KEY = Object.freeze({
  hei_wuchang: 'ToDao',
  bai_wuchang: 'HaKhang',
  niu_tou: 'Case14',
  ma_mian: 'Case15',
});

const HERO_CONFIG = Object.freeze({
  hei_wuchang: { hairPreset: 'heiwuchang_hair', noBlink: false },
  bai_wuchang: { hairPreset: 'baiwuchang_hair', noBlink: true },
  niu_tou: { hairPreset: 'heiwuchang_hair', noBlink: false },
  ma_mian: { hairPreset: 'mamian_mane', noBlink: false },
});

const FALLBACK_STALL_SLOTS = Object.freeze([
  { stallId: 'stall_apothecary', vendorPos: [-9.2, 0.20, 8.0], customerStand: [-6.6, 0.20, 8.0], yaw: Math.PI / 2 },
  { stallId: 'stall_timber_stone', vendorPos: [9.2, 0.20, 8.0], customerStand: [6.6, 0.20, 8.0], yaw: -Math.PI / 2 },
  { stallId: 'stall_celadon_decor', vendorPos: [-9.2, 0.20, 0.0], customerStand: [-6.6, 0.20, 0.0], yaw: Math.PI / 2 },
  { stallId: 'stall_lantern_sundries', vendorPos: [9.2, 0.20, 0.0], customerStand: [6.6, 0.20, 0.0], yaw: -Math.PI / 2 },
  { stallId: 'stall_ritual_artifacts', vendorPos: [-9.2, 0.20, -8.0], customerStand: [-6.6, 0.20, -8.0], yaw: Math.PI / 2 },
  { stallId: 'stall_street_gifts', vendorPos: [9.2, 0.20, -8.0], customerStand: [6.6, 0.20, -8.0], yaw: -Math.PI / 2 },
]);

export async function loadFengduCharacters(registry, scope = null) {
  const keys = Object.keys(FENGDU_CROWD_CHAR_URLS);
  const charGltfByKey = new Map();

  // Bounded batches of <= 3 concurrent GLB loads
  for (let i = 0; i < keys.length; i += 3) {
    const batch = keys.slice(i, i + 3);
    const results = await Promise.all(
      batch.map(async (key) => {
        try {
          const gltf = await registry.loadGLTF(FENGDU_CROWD_CHAR_URLS[key], {
            scope,
            lruEligible: false,
          });
          return { key, gltf };
        } catch {
          return { key, gltf: null };
        }
      })
    );
    for (const item of results) {
      if (item.gltf) {
        charGltfByKey.set(item.key, item.gltf);
      }
    }
  }

  // Fallback mapping if any hero GLB is unavailable during isolated tests
  for (const [heroKey, fallbackKey] of Object.entries(HERO_FALLBACK_KEY)) {
    if (!charGltfByKey.has(heroKey) && charGltfByKey.has(fallbackKey)) {
      charGltfByKey.set(heroKey, charGltfByKey.get(fallbackKey));
    }
  }

  return charGltfByKey;
}

function buildWiredAgent({
  spec,
  charGltfByKey,
  sharedMapper,
  animBundles,
  scene,
  attachCharacterVFX = null,
}) {
  const fallbackModel = charGltfByKey.get(spec.modelKey) || charGltfByKey.values().next().value;
  if (!fallbackModel?.scene) {
    return { ...spec };
  }

  const isHeroQuyThan = Boolean(spec.isQuyThan);
  const cloned = cloneSkinnedHierarchy(fallbackModel.scene);
  const normalizedRoot = normalizeCharacterRig(
    cloned,
    isHeroQuyThan ? { preserveScale: true } : { targetHeight: spec.targetHeight || 1.68 }
  );

  normalizedRoot.traverse((node) => {
    if (node.isMesh || node.isSkinnedMesh) {
      node.frustumCulled = false;
      node.castShadow = isHeroQuyThan ? Boolean(spec.castShadow ?? true) : false;
      node.receiveShadow = true;
    }
  });

  if (spec.position) {
    normalizedRoot.position.set(
      Number(spec.position.x) || 0,
      Number(spec.position.y) || 0,
      Number(spec.position.z) || 0
    );
  }
  if (Number.isFinite(spec.yaw)) {
    normalizedRoot.rotation.y = spec.yaw;
  }

  scene.add(normalizedRoot);

  const heroCfg = HERO_CONFIG[spec.modelKey] || {};
  const profile = sharedMapper.extractRigProfile(normalizedRoot);
  const ik = new TwoBoneIK(normalizedRoot, profile.bonesByName);
  const springSolver = new SpringBoneSolver(normalizedRoot, {
    hairPreset: heroCfg.hairPreset || 'heiwuchang_hair',
  });
  const facial = new FacialController({
    root: normalizedRoot,
    headBone: profile.bonesByName.head || null,
    jawBone: profile.bonesByName.jaw || null,
    noBlink: Boolean(heroCfg.noBlink),
  });
  const animController = new AnimationController({
    root: normalizedRoot,
    profile,
    mapper: sharedMapper,
    ik,
    springSolver,
    facial,
  });

  for (let b = 0; b < animBundles.length; b++) {
    animController.registerClipBundle(animBundles[b].animations, animBundles[b].scene);
  }

  if (isHeroQuyThan && typeof attachCharacterVFX === 'function') {
    try {
      attachCharacterVFX(normalizedRoot, spec.modelKey);
    } catch {
      // Optional hero VFX attachment
    }
  }

  return {
    ...spec,
    root: normalizedRoot,
    animController,
    facial,
    ik,
    springSolver,
  };
}

export async function spawnFengduCrowd({
  kernel = null,
  scene,
  navGrid,
  corridors,
  microAnchors,
  socialSlots,
  charGltfByKey,
  animBundles,
  sharedMapper = new BoneTrackMapper(),
  marketVendorAgents = [],
} = {}) {
  const socialDirector = new SocialDirector({
    tickInterval: 2.3,
    cooldownSeconds: 20.0,
    yieldDistance: 1.1,
    yieldCooldownSeconds: 8.0,
    maxActiveSessions: 4,
  });

  const npcDirector = new NPCDirector({
    kernel,
    navGrid,
    socialDirector,
    minSeparation: 0.78,
    cellSize: 1.5,
  });

  // Optional Worker A hero VFX helper
  let attachCharacterVFX = null;
  try {
    const charMod = await import('../../../npc/characters/index.js');
    if (typeof charMod?.attachCharacterVFX === 'function') {
      attachCharacterVFX = charMod.attachCharacterVFX;
    }
  } catch {
    attachCharacterVFX = null;
  }

  const specs = [];

  // 1. 16 Tier 1 Crowd Pedestrians / Shoppers distributed across Avenue, Bridge, Dock, Plaza & Admin
  const crowdModels = ['R5', 'R6', 'Case14', 'Case15', 'Case25', 'Case30', 'ToDao', 'HaKhang', 'DuocVien2', 'E'];
  for (let i = 0; i < 16; i++) {
    const corridor = corridors[i % corridors.length];
    const wpIdx = (i * 2) % corridor.waypoints.length;
    const wp = corridor.waypoints[wpIdx];
    const laneJitter = ((i % 3) - 1) * 0.42;
    specs.push({
      id: `t1_fengdu_citizen_${i + 1}`,
      tier: 1,
      role: 'crowd',
      modelKey: crowdModels[i % crowdModels.length],
      castShadow: false,
      corridor,
      waypointIdx: wpIdx,
      laneOffset: laneJitter,
      navFloor: wp.floorId,
      position: { x: wp.x, y: wp.y, z: wp.z },
      socialCooldown: (i % 5) * 2.1,
    });
  }

  // 1b. 3 Reassigned Stationary Stall-Bound Story Vendors on Floor 0 (total stays 31)
  const storyVendors = [
    {
      id: 'npc_ba_ho_ha',
      modelKey: 'Case30',
      spot: { x: 8.2, y: 0.20, z: 10.1, floorId: 0, facingYaw: -Math.PI * 0.5 },
    },
    {
      id: 'npc_lao_tran',
      modelKey: 'ToDao',
      spot: { x: -10.8, y: 0.20, z: 12.8, floorId: 0, facingYaw: Math.PI * 0.5 },
    },
    {
      id: 'npc_lantern_keeper',
      modelKey: 'Case14',
      spot: { x: 7.4, y: 0.20, z: 0.2, floorId: 0, facingYaw: -Math.PI * 0.5 },
    },
  ];
  for (const sv of storyVendors) {
    specs.push({
      id: sv.id,
      tier: 2,
      role: 'vendor',
      modelKey: sv.modelKey,
      castShadow: false,
      navFloor: 0,
      facingYaw: sv.spot.facingYaw,
      yaw: sv.spot.facingYaw,
      workflow: [
        { state: 'TEND_STALL', clip: 'idle_look_around', stationKey: 'stall_spot', duration: 6.0 },
      ],
      stations: {
        stall_spot: { ...sv.spot },
      },
      position: { x: sv.spot.x, y: sv.spot.y, z: sv.spot.z },
      socialCooldown: 999999,
    });
  }

  // 2. 6 Tier 2 Market Vendors (from Worker C if built, otherwise fallback specs at FENGDU_STALL_SLOTS)
  const vendorSpecs = [];
  if (Array.isArray(marketVendorAgents) && marketVendorAgents.length > 0) {
    for (let i = 0; i < marketVendorAgents.length; i++) {
      const v = marketVendorAgents[i];
      if (v.root) {
        v.root.traverse?.((n) => {
          if (n.isMesh || n.isSkinnedMesh) n.castShadow = false;
        });
      }
      vendorSpecs.push({
        ...v,
        tier: 2,
        role: 'vendor',
        castShadow: false,
        alreadyWired: Boolean(v.root && v.animController),
      });
    }
  } else {
    const fallbackVendorModels = ['Case25', 'HaKhang', 'ToDao', 'DuocVien2', 'Case30', 'E'];
    for (let i = 0; i < FALLBACK_STALL_SLOTS.length; i++) {
      const slot = FALLBACK_STALL_SLOTS[i];
      vendorSpecs.push({
        id: `t2_vendor_${slot.stallId}`,
        tier: 2,
        role: 'vendor',
        modelKey: fallbackVendorModels[i % fallbackVendorModels.length],
        castShadow: false,
        navFloor: 0,
        yaw: slot.yaw,
        position: { x: slot.vendorPos[0], y: slot.vendorPos[1], z: slot.vendorPos[2] },
        stations: {
          stall_back: { x: slot.vendorPos[0], y: slot.vendorPos[1], z: slot.vendorPos[2], floorId: 0 },
          market_stall: { x: slot.vendorPos[0], y: slot.vendorPos[1], z: slot.vendorPos[2], floorId: 0 },
        },
      });
    }
  }

  // 3. 2 Tier 2 Patrol Guards / Porters walking between Canal Dock, Plaza, and Admin Forecourt
  specs.push(
    {
      id: 't2_fengdu_porter_dock',
      tier: 2,
      role: 'attendant',
      modelKey: 'Case14',
      castShadow: false,
      navFloor: 0,
      position: { x: -16.0, y: FENGDU_ELEVATIONS.DOCK_Y, z: 15.0 },
      stations: {
        front_hall: { x: -7.5, y: FENGDU_ELEVATIONS.AVENUE_Y, z: 14.5, floorId: 0 },
        courtyard: { x: -21.0, y: FENGDU_ELEVATIONS.DOCK_Y, z: 15.0, floorId: 0 },
      },
    },
    {
      id: 't2_fengdu_warden_patrol',
      tier: 2,
      role: 'attendant',
      modelKey: 'Case15',
      castShadow: false,
      navFloor: 2,
      position: { x: -4.8, y: FENGDU_ELEVATIONS.ADMIN_Y, z: -38.0 },
      stations: {
        front_hall: { x: 4.8, y: FENGDU_ELEVATIONS.ADMIN_Y, z: -38.0, floorId: 2 },
        courtyard: { x: 0.0, y: FENGDU_ELEVATIONS.PLAZA_Y, z: -19.0, floorId: 1 },
      },
    }
  );

  // 4. 4 Tier 3 Story Quy Than (preserve canonical scale!)
  const quyThanSpecs = [
    {
      id: 't3_HeiWuchang',
      tier: 3,
      role: 'story',
      modelKey: 'hei_wuchang',
      isQuyThan: true,
      castShadow: true,
      emotionState: 'calm',
      trustToPlayer: 55,
      knownFacts: ['fact_fengdu_night_watch', 'fact_soul_chains'],
      navFloor: 1,
      position: { x: -5.2, y: FENGDU_ELEVATIONS.PLAZA_Y, z: -19.5 },
      preferredSpots: [
        { id: 'hw_plaza_w', position: { x: -5.2, y: FENGDU_ELEVATIONS.PLAZA_Y, z: -19.5 }, floorId: 1, waitSpot: { x: -6.5, y: FENGDU_ELEVATIONS.PLAZA_Y, z: -18.5, floorId: 1 }, state: 'IDLE_ROAM', clipName: 'idle_look_around' },
        { id: 'hw_avenue_n', position: { x: -3.2, y: FENGDU_ELEVATIONS.AVENUE_Y, z: -9.5 }, floorId: 0, waitSpot: { x: -1.8, y: FENGDU_ELEVATIONS.AVENUE_Y, z: -9.5, floorId: 0 }, state: 'IDLE_ROAM', clipName: 'idle_breathe' },
      ],
    },
    {
      id: 't3_BaiWuchang',
      tier: 3,
      role: 'story',
      modelKey: 'bai_wuchang',
      isQuyThan: true,
      castShadow: true,
      emotionState: 'wistful',
      trustToPlayer: 58,
      knownFacts: ['fact_fengdu_lantern_ledger', 'fact_jade_talisman'],
      navFloor: 1,
      position: { x: 5.2, y: FENGDU_ELEVATIONS.PLAZA_Y, z: -19.5 },
      preferredSpots: [
        { id: 'bw_plaza_e', position: { x: 5.2, y: FENGDU_ELEVATIONS.PLAZA_Y, z: -19.5 }, floorId: 1, waitSpot: { x: 6.5, y: FENGDU_ELEVATIONS.PLAZA_Y, z: -18.5, floorId: 1 }, state: 'IDLE_ROAM', clipName: 'idle_look_around' },
        { id: 'bw_bridge_crest', position: { x: 2.2, y: FENGDU_ELEVATIONS.BRIDGE_CREST_Y, z: 22.0 }, floorId: 0, waitSpot: { x: 2.2, y: FENGDU_ELEVATIONS.AVENUE_Y, z: 16.0, floorId: 0 }, state: 'IDLE_ROAM', clipName: 'talk_calm' },
      ],
    },
    {
      id: 't3_NiuTou',
      tier: 3,
      role: 'story',
      modelKey: 'niu_tou',
      isQuyThan: true,
      castShadow: true,
      emotionState: 'calm',
      trustToPlayer: 48,
      knownFacts: ['fact_admin_seal', 'fact_gate_roster'],
      navFloor: 2,
      position: { x: -4.2, y: FENGDU_ELEVATIONS.ADMIN_Y, z: -38.5 },
      preferredSpots: [
        { id: 'nt_admin_w', position: { x: -4.2, y: FENGDU_ELEVATIONS.ADMIN_Y, z: -38.5 }, floorId: 2, waitSpot: { x: -6.0, y: FENGDU_ELEVATIONS.ADMIN_Y, z: -37.0, floorId: 2 }, state: 'IDLE_ROAM', clipName: 'idle_shift_weight' },
        { id: 'nt_plaza_n', position: { x: -4.5, y: FENGDU_ELEVATIONS.PLAZA_Y, z: -29.0 }, floorId: 1, waitSpot: { x: -6.0, y: FENGDU_ELEVATIONS.PLAZA_Y, z: -29.0, floorId: 1 }, state: 'IDLE_ROAM', clipName: 'idle_look_around' },
      ],
    },
    {
      id: 't3_MaMian',
      tier: 3,
      role: 'story',
      modelKey: 'ma_mian',
      isQuyThan: true,
      castShadow: true,
      emotionState: 'calm',
      trustToPlayer: 52,
      knownFacts: ['fact_canal_patrol', 'fact_admin_dispatch'],
      navFloor: 2,
      position: { x: 4.2, y: FENGDU_ELEVATIONS.ADMIN_Y, z: -38.5 },
      preferredSpots: [
        { id: 'mm_admin_e', position: { x: 4.2, y: FENGDU_ELEVATIONS.ADMIN_Y, z: -38.5 }, floorId: 2, waitSpot: { x: 6.0, y: FENGDU_ELEVATIONS.ADMIN_Y, z: -37.0, floorId: 2 }, state: 'IDLE_ROAM', clipName: 'idle_look_around' },
        { id: 'mm_dock_watch', position: { x: -13.5, y: FENGDU_ELEVATIONS.AVENUE_Y, z: 15.0 }, floorId: 0, waitSpot: { x: -11.5, y: FENGDU_ELEVATIONS.AVENUE_Y, z: 15.0, floorId: 0 }, state: 'IDLE_ROAM', clipName: 'idle_breathe' },
      ],
    },
  ];

  const allSpecs = [...specs, ...vendorSpecs, ...quyThanSpecs];
  const wiredAgents = [];
  for (let i = 0; i < allSpecs.length; i++) {
    const spec = allSpecs[i];
    if (spec.alreadyWired) {
      wiredAgents.push(spec);
    } else {
      wiredAgents.push(
        buildWiredAgent({
          spec,
          charGltfByKey,
          sharedMapper,
          animBundles,
          scene,
          attachCharacterVFX,
        })
      );
    }
  }

  npcDirector.spawnRoster({
    corridors,
    microAnchors,
    socialSlots,
    agents: wiredAgents,
  });

  return {
    npcDirector,
    socialDirector,
    wiredAgents,
    sharedMapper,
  };
}
