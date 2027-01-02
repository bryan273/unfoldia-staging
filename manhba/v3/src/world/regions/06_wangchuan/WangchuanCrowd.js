/**
 * WangchuanCrowd
 * Loads compressed KTX2/Meshopt characters in bounded batches (<= 3 concurrent) and spawns
 * 14 living NPCs across Vong Xuyen Ha (reg_06_wangchuan):
 * - 1 Tier-2 Nguoi Lai Do ('ferryman') in conical woven bamboo hat operating the skiff oar
 * - 1 Tier-2 Wayside Tea-Keeper ('attendant') serving tea at PATH_05 Wayside Tea Awning
 * - 11 Tier-1 Riverside waiting souls, lotus-lantern releasers, bamboo-trail & slope travelers
 * - 1 Tier-3 Wistful River Soul gazing at submerged memories from Old Stone Pier & Willow Promontory
 */

import {
  AnimationController,
  TwoBoneIK,
  SpringBoneSolver,
  FacialController,
  normalizeCharacterRig,
  cloneSkinnedHierarchy,
} from '../../../npc/rig/index.js';
import { NPCDirector, SocialDirector } from '../../../npc/index.js';
import { attachConicalBambooHat } from './WangchuanFerry.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/regions/06_wangchuan/WangchuanCrowd',
  phase: 'VS-M5',
  regionId: 'reg_06_wangchuan',
  responsibility: 'Ferryman Tier2JobFSM, Wayside Tea-Keeper, and riverside/corridor souls',
});

const WANGCHUAN_CHAR_URLS = Object.freeze({
  HaKhang: './assets/characters/HaKhang.glb',
  ToDao: './assets/characters/ToDao.glb',
  Case14: './assets/characters/Case14.glb',
  Case15: './assets/characters/Case15.glb',
  R5: './assets/characters/R5.glb',
  R6: './assets/characters/R6.glb',
});

export async function loadWangchuanCharacters(registry, scope = null) {
  const keys = Object.keys(WANGCHUAN_CHAR_URLS);
  const map = new Map();
  for (let i = 0; i < keys.length; i += 3) {
    const batch = keys.slice(i, i + 3);
    const loaded = await Promise.all(
      batch.map((k) => registry.loadGLTF(WANGCHUAN_CHAR_URLS[k], { scope, lruEligible: false }))
    );
    for (let j = 0; j < batch.length; j++) {
      map.set(batch[j], loaded[j]);
    }
  }
  return map;
}

export async function spawnWangchuanCrowd({
  kernel = null,
  scene,
  materials,
  scope = null,
  navGrid,
  corridors,
  microAnchors,
  socialSlots,
  charGltfByKey,
  animBundles,
  sharedMapper,
} = {}) {
  const socialDirector = new SocialDirector({
    tickInterval: 3.0,
    cooldownSeconds: 22.0,
    yieldDistance: 1.05,
    yieldCooldownSeconds: 8.0,
    maxActiveSessions: 3,
  });

  const npcDirector = new NPCDirector({
    kernel,
    navGrid,
    socialDirector,
    minSeparation: 0.78,
    cellSize: 1.5,
  });

  const buildRiggedAgent = (spec) => {
    const gltf = charGltfByKey.get(spec.modelKey);
    const cloned = cloneSkinnedHierarchy(gltf.scene);
    const root = normalizeCharacterRig(cloned, { targetHeight: spec.targetHeight || 1.68 });
    root.traverse((node) => {
      if (node.isMesh || node.isSkinnedMesh) {
        node.frustumCulled = false;
        node.castShadow = Boolean(spec.castShadow);
        node.receiveShadow = true;
      }
    });
    scene.add(root);

    if (spec.wearBambooHat) {
      attachConicalBambooHat(root, materials, scope);
    }

    const profile = sharedMapper.extractRigProfile(root);
    const ik = new TwoBoneIK(root, profile.bonesByName);
    const springSolver = new SpringBoneSolver(root, { hairPreset: 'heiwuchang_hair' });
    const facial = new FacialController({
      root,
      headBone: profile.bonesByName.head || null,
      jawBone: profile.bonesByName.jaw || null,
    });
    const animController = new AnimationController({
      root,
      profile,
      mapper: sharedMapper,
      ik,
      springSolver,
      facial,
    });
    for (let b = 0; b < animBundles.length; b++) {
      animController.registerClipBundle(animBundles[b].animations, animBundles[b].scene);
    }

    return {
      ...spec,
      root,
      animController,
      facial,
      ik,
      springSolver,
    };
  };

  const specs = [];

  // 1. Tier-2 Ferryman (Nguoi Lai Do) in conical woven bamboo hat
  specs.push({
    id: 't2_wangchuan_ferryman',
    tier: 2,
    role: 'ferryman',
    modelKey: 'HaKhang',
    targetHeight: 1.74,
    wearBambooHat: true,
    castShadow: true,
    initialStepIndex: 1,
    navFloor: 0,
    stations: {
      river_pier: { x: 0.0, y: 0.25, z: 5.0, floorId: 0 },
      pier_boat: { x: 0.0, y: 0.04, z: 1.0, floorId: 0 },
    },
    position: { x: 0.0, y: 0.04, z: 1.0 },
  });

  // 2. Tier-2 Wayside Tea-Keeper at PATH_05 Wayside Tea Awning (-12.0, 2.05, -67.0)
  specs.push({
    id: 't2_wayside_teakeeper',
    tier: 2,
    role: 'attendant',
    modelKey: 'ToDao',
    targetHeight: 1.66,
    castShadow: false,
    initialStepIndex: 1,
    navFloor: 0,
    stations: {
      front_hall: { x: -11.0, y: 2.05, z: -67.0, floorId: 0 },
      courtyard: { x: -13.2, y: 2.05, z: -65.4, floorId: 0 },
    },
    position: { x: -11.0, y: 2.05, z: -67.0 },
  });

  // 3. 11 Tier-1 Riverside & Corridor Souls (lantern releasers, waiting souls, bamboo/slope travelers)
  const crowdModels = ['Case14', 'Case15', 'R5', 'R6', 'ToDao'];
  for (let i = 0; i < 11; i++) {
    const corridor = corridors[i % corridors.length];
    const wpIdx = i % corridor.waypoints.length;
    const wp = corridor.waypoints[wpIdx];
    specs.push({
      id: `t1_wangchuan_soul_${i + 1}`,
      tier: 1,
      role: 'crowd',
      modelKey: crowdModels[i % crowdModels.length],
      castShadow: false,
      corridor,
      waypointIdx: wpIdx,
      navFloor: 0,
      position: { x: wp.x, y: wp.y, z: wp.z },
      socialCooldown: i * 2.2,
    });
  }

  // 4. Tier-3 Wistful River Soul watching drifting lotus lanterns at Old Stone Pier
  specs.push({
    id: 't3_wangchuan_memory_gazer',
    tier: 3,
    role: 'story',
    modelKey: 'Case15',
    castShadow: true,
    emotionState: 'wistful',
    trustToPlayer: 58,
    knownFacts: ['fact_wangchuan_submerged_memory'],
    navFloor: 0,
    position: { x: -3.2, y: 0.25, z: 6.4 },
    preferredSpots: [
      {
        id: 'wc_pier_gaze',
        position: { x: -3.2, y: 0.25, z: 6.4 },
        floorId: 0,
        waitSpot: { x: -3.2, y: 0.25, z: 8.4, floorId: 0 },
        state: 'IDLE_ROAM',
        clipName: 'idle_look_around',
      },
      {
        id: 'wc_east_bank_lantern',
        position: { x: 8.4, y: 0.25, z: 12.6 },
        floorId: 0,
        waitSpot: { x: 6.4, y: 0.25, z: 13.0, floorId: 0 },
        state: 'IDLE_ROAM',
        clipName: 'talk_sad_hesitate',
      },
    ],
  });

  const wiredAgents = specs.map((s) => buildRiggedAgent(s));
  npcDirector.spawnRoster({
    corridors,
    microAnchors,
    socialSlots,
    agents: wiredAgents,
  });

  const ferrymanAgent = npcDirector.agents.find((a) => a.id === 't2_wangchuan_ferryman') || wiredAgents[0];

  return {
    npcDirector,
    socialDirector,
    ferrymanAgent,
  };
}
