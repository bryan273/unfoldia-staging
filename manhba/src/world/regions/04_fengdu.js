/**
 * Phong Do Thanh (Fengdu City) Region Builder (reg_04_fengdu)
 * Multi-elevation Underworld Urban Hub:
 * - Floor 0 (Y = 0.20 m): Night Market Avenue, 6 physical market stalls, Canal Dock (Ben Kenh, Y = -0.35 m),
 *   and parabolic Arched Stone Bridge (Cau Da Vom, crest Y = 1.65 m) over reflective lantern canal (Y = -0.75 m)
 * - Floor 1 (Y = 1.80 m): Spirit Aura Altar Plaza (Quang truong Dai Linh Khi) with spirit fountain & mist rings
 * - Floor 2 (Y = 3.60 m): Upper Administrative District Forecourt with Tam Tang Lau palace facade (up to Y = 18.5 m)
 * - 31 Active NPCs: 19 Tier1Crowd + 6 Tier2 market vendors + 2 Tier2 patrol/porters + 4 Tier3 Quy Than
 *   (Hei Wuchang, Bai Wuchang, Niu Tou, Ma Mian with preserveScale: true)
 * Zero asset sharing with reg_11_inn / src/inn / assets/regions/sansheng_inn.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { AssetRegistry } from '../../core/AssetRegistry.js';
import { REGION_SAFE_ANCHORS, createFreshV3, FRESH_PROFILE_DEFAULTS } from '../../core/SaveStoreV3.js';
import { INTER_REGION_PATHWAYS } from '../WorldGraph.js';
import {
  BoneTrackMapper,
  AnimationController,
  TwoBoneIK,
  SpringBoneSolver,
  FacialController,
  normalizeCharacterRig,
  cloneSkinnedHierarchy,
} from '../../npc/rig/index.js';
import { UI_CONTEXT_IDS } from '../../ui/contexts/index.js';
import { createFengduMaterialSet } from './04_fengdu/FengduMaterials.js';
import { createFengduNavGrid, createFengduRoutes } from './04_fengdu/FengduCityLayout.js';
import { buildFengduArchitecture } from './04_fengdu/FengduArchitecture.js';
import { buildFengduCanalAndBridge } from './04_fengdu/FengduCanalAndBridge.js';
import { buildFengduPlazaAndAdmin } from './04_fengdu/FengduPlazaAndAdmin.js';
import { loadFengduCharacters, spawnFengduCrowd } from './04_fengdu/FengduCrowd.js';
import { attachFengduStoryProps } from '../../gameplay/investigation/WorldStoryProps.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/regions/04_fengdu',
  phase: 'VS-M4',
  regionId: 'reg_04_fengdu',
  responsibility: 'Multi-tier Fengdu market street, canal, bridges, plaza, admin facade, 31 NPCs, and 6 physical shop stalls',
});

const ANIM_BUNDLE_URLS = [
  './assets/anims/shared_locomotion.glb',
  './assets/anims/shared_interactions.glb',
  './assets/anims/shared_jobs.glb',
  './assets/anims/shared_social_deities.glb',
];

const PLAYER_CHAR_URL = './assets/characters/B.glb';

function createFallbackEconomyProxy(saveStore, eventBus) {
  const saved = saveStore?.read?.('auto');
  const defEco = FRESH_PROFILE_DEFAULTS.economy;
  const economy = {
    underworldCoin: Number.isFinite(saved?.economy?.underworldCoin) ? saved.economy.underworldCoin : defEco.underworldCoin,
    merit: Number.isFinite(saved?.economy?.merit) ? saved.economy.merit : defEco.merit,
    spiritStone: Number.isFinite(saved?.economy?.spiritStone) ? saved.economy.spiritStone : defEco.spiritStone,
  };
  const materials = {
    agedTimber: Number.isFinite(saved?.economy?.materials?.agedTimber) ? saved.economy.materials.agedTimber : defEco.materials.agedTimber,
    bluestone: Number.isFinite(saved?.economy?.materials?.bluestone) ? saved.economy.materials.bluestone : defEco.materials.bluestone,
    celadonTile: Number.isFinite(saved?.economy?.materials?.celadonTile) ? saved.economy.materials.celadonTile : defEco.materials.celadonTile,
    spiritSilk: Number.isFinite(saved?.economy?.materials?.spiritSilk) ? saved.economy.materials.spiritSilk : defEco.materials.spiritSilk,
  };
  const inventory = {
    ...FRESH_PROFILE_DEFAULTS.innEstate.inventory,
    ...(saved?.innEstate?.inventory || {}),
  };
  const propertyStore = Array.isArray(saved?.innEstate?.propertyStore)
    ? saved.innEstate.propertyStore.map((p) => (p && typeof p === 'object' ? { ...p } : p))
    : [];

  const proxy = {
    saveStore,
    eventBus,
    economy,
    materials,
    inventory,
    propertyStore,
    getItemCount: (id) => Math.max(0, Number(inventory[id] || 0)),
    addItem: (id, qty = 1) => {
      const add = Math.max(0, Number(qty) || 0);
      inventory[id] = Math.max(0, Number(inventory[id] || 0)) + add;
      eventBus?.emit?.('inn:inventory-changed', { itemId: id, qty: inventory[id] });
      proxy.saveToStore('auto');
      return inventory[id];
    },
    consumeItem: (id, qty = 1) => {
      const req = Math.max(0, Number(qty) || 0);
      const cur = Math.max(0, Number(inventory[id] || 0));
      if (cur < req) return false;
      inventory[id] = cur - req;
      eventBus?.emit?.('inn:inventory-changed', { itemId: id, qty: inventory[id] });
      proxy.saveToStore('auto');
      return true;
    },
    getOwnedFurnitureCount: (catalogId) => Math.max(0, Number(inventory[catalogId] || 0)),
    addOwnedFurniture: (catalogId, qty = 1, meta = {}) => {
      const add = Math.max(0, Number(qty) || 0);
      if (add <= 0) return proxy.getOwnedFurnitureCount(catalogId);
      inventory[catalogId] = Math.max(0, Number(inventory[catalogId] || 0)) + add;
      propertyStore.push({
        catalogId,
        qty: add,
        boughtAt: meta.boughtAt || Date.now(),
        sourceStallId: meta.sourceStallId || null,
      });
      eventBus?.emit?.('inn:inventory-changed', { itemId: catalogId, qty: inventory[catalogId] });
      proxy.saveToStore('auto');
      return inventory[catalogId];
    },
    canAfford: (cost = {}) => {
      if (economy.underworldCoin < Math.max(0, Number(cost?.coin || 0))) return false;
      const mats = cost?.materials || {};
      for (const k of ['agedTimber', 'bluestone', 'celadonTile', 'spiritSilk']) {
        if ((materials[k] || 0) < Math.max(0, Number(mats[k] || 0))) return false;
      }
      return true;
    },
    spend: (cost = {}) => {
      if (!proxy.canAfford(cost)) return false;
      economy.underworldCoin -= Math.max(0, Number(cost?.coin || 0));
      const mats = cost?.materials || {};
      for (const k of ['agedTimber', 'bluestone', 'celadonTile', 'spiritSilk']) {
        materials[k] = (materials[k] || 0) - Math.max(0, Number(mats[k] || 0));
      }
      eventBus?.emit?.('inn:economy-changed', { economy: { ...economy }, materials: { ...materials } });
      proxy.saveToStore('auto');
      return true;
    },
    creditCoin: (amount = 0, reason = '') => {
      const add = Math.max(0, Number(amount) || 0);
      if (add > 0) economy.underworldCoin += add;
      eventBus?.emit?.('inn:economy-changed', { economy: { ...economy }, materials: { ...materials }, deltaCoin: add, reason });
      proxy.saveToStore('auto');
      return economy.underworldCoin;
    },
    exportSaveSlice: () => ({
      economy: { ...economy, materials: { ...materials } },
      innEstate: {
        inventory: { ...inventory },
        propertyStore: propertyStore.map((p) => (p && typeof p === 'object' ? { ...p } : p)),
      },
    }),
    saveToStore: (slot = 'auto') => {
      if (!saveStore || typeof saveStore.read !== 'function' || typeof saveStore.write !== 'function') {
        return false;
      }
      const existing = saveStore.read(slot) || createFreshV3({ saveSlot: slot });
      const merged = {
        ...existing,
        economy: {
          ...(existing.economy || {}),
          ...economy,
          materials: {
            ...(existing.economy?.materials || {}),
            ...materials,
          },
        },
        innEstate: {
          ...(existing.innEstate || {}),
          inventory: {
            ...(existing.innEstate?.inventory || {}),
            ...inventory,
          },
          propertyStore: propertyStore.map((p) => (p && typeof p === 'object' ? { ...p } : p)),
        },
      };
      return saveStore.write(merged, slot);
    },
  };
  return proxy;
}

function createLandmarkInteractable({ id, labelKey, label, position, actionId = 'inspect_fengdu_landmark' }) {
  const anchor = new THREE.Object3D();
  anchor.name = `FengduLandmark_${id}`;
  anchor.position.set(position[0], position[1], position[2]);
  anchor.userData.interactable = {
    id,
    labelKey,
    label,
    primaryAction: actionId,
    priority: 3,
    anchorOffset: [0, 1.4, 0],
  };
  return anchor;
}

export async function buildFengduRegion({
  kernel = null,
  scope = null,
  assetRegistry = null,
  spawnPose = null,
} = {}) {
  const registry = assetRegistry || kernel?.assetRegistry || new AssetRegistry();
  const eventBus = kernel?.eventBus || null;
  const saveStore = kernel?.saveStore || null;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x080c14);
  scene.fog = new THREE.FogExp2(0x0b121c, 0.0108);

  // Dark nocturnal Underworld Ghost Metropolis mood vs warm amber market lanterns
  const ambientLight = new THREE.AmbientLight(0x2e3d52, 0.56);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0x5c7699, 0x181f2b, 0.84);
  scene.add(hemiLight);

  // Single DirectionalLight shadow map (1024x1024)
  const dirLight = new THREE.DirectionalLight(0x90aed4, 1.18);
  dirLight.position.set(-24, 42, 28);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 115;
  dirLight.shadow.camera.left = -45;
  dirLight.shadow.camera.right = 45;
  dirLight.shadow.camera.top = 45;
  dirLight.shadow.camera.bottom = -48;
  scene.add(dirLight);

  // <= 4 non-shadow-casting PointLights amplifying amber market, canal dock, and plaza/palace contrast
  const marketWarmSouth = new THREE.PointLight(0xf2ae4e, 3.6, 40, 1.05);
  marketWarmSouth.position.set(0, 5.5, 7.0);
  marketWarmSouth.castShadow = false;
  scene.add(marketWarmSouth);

  const marketWarmNorth = new THREE.PointLight(0xf0a848, 3.2, 38, 1.05);
  marketWarmNorth.position.set(0, 5.5, -7.0);
  marketWarmNorth.castShadow = false;
  scene.add(marketWarmNorth);

  const altarSpiritLight = new THREE.PointLight(0xe4a04c, 3.4, 36, 1.05);
  altarSpiritLight.position.set(0, 5.2, -20.8);
  altarSpiritLight.castShadow = false;
  scene.add(altarSpiritLight);

  const canalBridgeLight = new THREE.PointLight(0xffaa52, 3.6, 44, 1.05);
  canalBridgeLight.position.set(-8.0, 5.4, 20.5);
  canalBridgeLight.castShadow = false;
  scene.add(canalBridgeLight);

  // 1. Dedicated Fengdu PBR material set & water shader
  const materialSet = createFengduMaterialSet(scope);
  const { materials } = materialSet;

  // 1b. Nocturnal Shanshui Ink-Wash Mountain & Cloud Panorama Backdrop (`sky_fengdu_ink_panorama.webp`)
  if (typeof Image !== 'undefined' && typeof window !== 'undefined') {
    const fengduSkyTex = new THREE.TextureLoader().load('./assets/textures/art/sky_fengdu_ink_panorama.webp');
    fengduSkyTex.colorSpace = THREE.SRGBColorSpace;
    fengduSkyTex.wrapS = THREE.RepeatWrapping;
    fengduSkyTex.wrapT = THREE.ClampToEdgeWrapping;
    scope?.trackTexture?.(fengduSkyTex);

    const skyDomeGeo = new THREE.CylinderGeometry(188, 188, 96, 48, 1, true);
    scope?.trackGeometry?.(skyDomeGeo);
    const skyDomeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      side: THREE.BackSide,
      uniforms: {
        uMap: { value: fengduSkyTex },
        uSkyTop: { value: new THREE.Color(0x060a11) },
        uFogBase: { value: new THREE.Color(0x0b121c) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uMap;
        uniform vec3 uSkyTop;
        uniform vec3 uFogBase;
        varying vec2 vUv;
        void main() {
          vec4 pano = texture2D(uMap, vec2(vUv.x * 2.0, clamp(vUv.y, 0.01, 0.99)));
          float bottomBlend = smoothstep(0.0, 0.22, vUv.y);
          float topBlend = smoothstep(1.0, 0.76, vUv.y);
          vec3 col = mix(uFogBase, pano.rgb * 0.84, bottomBlend);
          col = mix(uSkyTop, col, topBlend);
          gl_FragColor = vec4(col, 0.96);
          #include <colorspace_fragment>
        }
      `,
    });
    scope?.trackMaterial?.(skyDomeMat);
    const skyDomeMesh = new THREE.Mesh(skyDomeGeo, skyDomeMat);
    skyDomeMesh.name = 'Fengdu_ShanshuiInkPanorama';
    skyDomeMesh.position.set(0, 28.0, -8.0);
    scene.add(skyDomeMesh);
    scene.userData._skyDomeMesh = skyDomeMesh;
  }

  // 2. Multi-level NavGrid (floors 0, 1, 2) & routes
  const navGrid = createFengduNavGrid();
  const { corridors, microAnchors, socialSlots } = createFengduRoutes(navGrid);

  // 2b. Load dedicated Fengdu Craft QQ 3D architectural & ritual props (0 shared UUIDs with Inn or Wangchuan)
  let dingGltf = null;
  let pailouGltf = null;
  let towerGltf = null;
  try {
    [dingGltf, pailouGltf, towerGltf] = await Promise.all([
      registry.loadGLTF('./assets/props/fengdu_bronze_ding.glb', { scope, lruEligible: false }),
      registry.loadGLTF('./assets/props/fengdu_pailou.glb', { scope, lruEligible: false }),
      registry.loadGLTF('./assets/props/fengdu_ghost_tower.glb', { scope, lruEligible: false }),
    ]);
  } catch {
    dingGltf = null;
    pailouGltf = null;
    towerGltf = null;
  }

  // 3. Build city architecture, canal/bridge/dock, plaza & administrative facade
  const arch = buildFengduArchitecture(scene, materials, scope, { pailouGltf, towerGltf });
  const canal = buildFengduCanalAndBridge(scene, materials, scope);
  const plazaAdmin = buildFengduPlazaAndAdmin(scene, materials, scope, { dingGltf });

  // Freeze static architectural matrices after world transforms are valid (keeps animated skiff & plaza halos dynamic)
  {
    scene.updateMatrixWorld(true);
    const freezeStaticObj = (obj) => {
      if (!obj || obj.isBone || obj.isSkinnedMesh) return;
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
    };
    arch.group?.traverse?.(freezeStaticObj);
    if (scene.userData._skyDomeMesh) {
      scene.userData._skyDomeMesh.traverse(freezeStaticObj);
      delete scene.userData._skyDomeMesh;
    }
    const skiffRoot = canal.group?.getObjectByName?.('Fengdu_LanternSkiff') || null;
    canal.group?.traverse?.((obj) => {
      if (skiffRoot && (obj === skiffRoot || obj.parent === skiffRoot)) return;
      freezeStaticObj(obj);
    });
    plazaAdmin.group?.traverse?.((obj) => {
      if (obj.name === 'Fengdu_SpiritLotusJewel' || obj.geometry?.type === 'RingGeometry') return;
      freezeStaticObj(obj);
    });
  }

  const cameraColliders = [
    ...arch.cameraColliders,
    ...canal.cameraColliders,
    ...plazaAdmin.cameraColliders,
  ];
  const occludableMeshes = [...arch.occludableMeshes];

  // 4. Load shared animation bundles + Fengdu characters (AssetRegistry enforces maxConcurrent=3)
  const [animBundles, charGltfByKey, playerGltf] = await Promise.all([
    Promise.all(ANIM_BUNDLE_URLS.map((url) => registry.loadGLTF(url, { scope, lruEligible: false }))),
    loadFengduCharacters(registry, scope),
    registry.loadGLTF(PLAYER_CHAR_URL, { scope, lruEligible: false }),
  ]);

  // 5. Build player rig on safe anchor (0.0, 0.20, 12.0) on floorId: 0
  const sharedMapper = new BoneTrackMapper();
  const playerModelRaw = cloneSkinnedHierarchy(playerGltf.scene);
  const playerRigRoot = normalizeCharacterRig(playerModelRaw, { targetHeight: 1.68 });
  playerRigRoot.traverse((node) => {
    if (node.isMesh || node.isSkinnedMesh) {
      node.frustumCulled = false;
      node.castShadow = true;
      node.receiveShadow = true;
    }
  });
  const playerProfile = sharedMapper.extractRigProfile(playerRigRoot);
  const playerIk = new TwoBoneIK(playerRigRoot, playerProfile.bonesByName);
  const playerSpring = new SpringBoneSolver(playerRigRoot, { hairPreset: 'heiwuchang_hair' });
  const playerFacial = new FacialController({
    root: playerRigRoot,
    headBone: playerProfile.bonesByName.head || null,
    jawBone: playerProfile.bonesByName.jaw || null,
  });
  const playerAnimController = new AnimationController({
    root: playerRigRoot,
    profile: playerProfile,
    mapper: sharedMapper,
    ik: playerIk,
    springSolver: playerSpring,
    facial: playerFacial,
  });
  for (let b = 0; b < animBundles.length; b++) {
    playerAnimController.registerClipBundle(animBundles[b].animations, animBundles[b].scene);
  }
  playerAnimController.playBase('idle_breathe', { fadeSec: 0, loop: true });

  const playerAnchor = new THREE.Group();
  playerAnchor.name = 'PlayerAnchor';
  playerAnchor.add(playerRigRoot);

  const safeAnchor = REGION_SAFE_ANCHORS.fengdu_market_street.anchor;
  const initX = spawnPose?.x ?? safeAnchor.x;
  const initY = spawnPose?.y ?? safeAnchor.y;
  const initZ = spawnPose?.z ?? safeAnchor.z;
  const initYaw = spawnPose?.yaw ?? safeAnchor.yaw ?? Math.PI;
  playerAnchor.position.set(initX, initY, initZ);
  playerAnchor.rotation.y = initYaw;
  scene.add(playerAnchor);

  // 6. Guarded integration with Worker C's 6-Stall Physical Market
  let market = null;
  let marketMod = null;
  try {
    marketMod = await import('../../gameplay/market/index.js');
  } catch {
    marketMod = null;
  }
  if (typeof marketMod?.buildPhysicalMarket === 'function') {
    try {
      market = await marketMod.buildPhysicalMarket({
        scene,
        scope,
        navGrid,
        npcDirector: null, // FengduCrowd performs unified spawnRoster across all 31 NPCs
        animBundles,
        charGltfByKey,
        innSimulation: kernel?.sharedInnSimulation || null,
        saveStore,
        kernel,
        eventBus,
      });
    } catch (err) {
      console.warn('[04_fengdu] buildPhysicalMarket failed:', err);
      market = null;
    }
  }

  const innSimulation =
    kernel?.sharedInnSimulation ||
    market?.marketController?.innSimulation ||
    createFallbackEconomyProxy(saveStore, eventBus);
  if (kernel && !kernel.sharedInnSimulation && market?.marketController?.innSimulation) {
    kernel.sharedInnSimulation = market.marketController.innSimulation;
  }

  // 7. Spawn 31 Fengdu NPCs (19 Tier1 + 6 Tier2 vendors + 2 Tier2 patrol/porters + 4 Tier3 Quy Than)
  const crowdResult = await spawnFengduCrowd({
    kernel,
    scene,
    navGrid,
    corridors,
    microAnchors,
    socialSlots,
    charGltfByKey,
    animBundles,
    sharedMapper,
    marketVendorAgents: market?.vendorAgents || [],
  });
  const { npcDirector, socialDirector } = crowdResult;

  // 8. Interactables (6 physical market stalls + city landmarks)
  const landmarkAltar = createLandmarkInteractable({
    id: 'fengdu_spirit_fountain',
    labelKey: 'fengdu_spirit_fountain',
    label: 'Đài Phun Linh Khí',
    position: [0, 1.80, -20.2],
  });
  const landmarkDock = createLandmarkInteractable({
    id: 'fengdu_canal_dock',
    labelKey: 'fengdu_canal_dock',
    label: 'Bến Kênh Phong Đô',
    position: [-20.5, -0.35, 16.5],
  });
  const portalPath05ToWangchuan = createLandmarkInteractable({
    id: 'portal_path_05_to_wangchuan',
    labelKey: 'path_05_enter_wangchuan',
    label: 'Xuống Dốc Bậc Đá Ra Bờ Vong Xuyên Hà (PATH_05)',
    position: [0.0, -0.58, 50.4],
    actionId: 'traverse_corridor_path_05_to_wangchuan',
  });
  scene.add(landmarkAltar, landmarkDock, portalPath05ToWangchuan);

  const storyProps = attachFengduStoryProps({ scene, scope, kernel, npcDirector });

  const interactables = [
    ...(Array.isArray(market?.interactables) ? market.interactables : []),
    landmarkAltar,
    landmarkDock,
    portalPath05ToWangchuan,
    ...storyProps.interactables,
  ];

  // Track entire Fengdu scene graph on RegionResourceScope
  if (scope) {
    scope.trackObject3D(scene);
  }

  const toggleShopContext = (payload = null) => {
    const router = kernel?.uiRouter || globalThis.__V3_KERNEL__?.uiRouter;
    if (!router) return;
    const topId = router.getCurrentContext?.()?.id || null;
    if (topId === UI_CONTEXT_IDS.PHYSICAL_SHOP_UI) {
      router.replace?.(UI_CONTEXT_IDS.PHYSICAL_SHOP_UI, payload).catch(() => {});
    } else if (!topId || topId === UI_CONTEXT_IDS.EXPLORATION_HUD) {
      router.push?.(UI_CONTEXT_IDS.PHYSICAL_SHOP_UI, payload).catch(() => {});
    } else {
      router.replace?.(UI_CONTEXT_IDS.PHYSICAL_SHOP_UI, payload).catch(() => {});
    }
  };

  let _lastResolvedLocale = null;
  const resolveInteractableLabels = () => {
    const i18n = kernel?.i18n;
    if (!i18n || typeof i18n.t !== 'function') return;
    _lastResolvedLocale = i18n.locale || null;
    for (let i = 0; i < interactables.length; i++) {
      const meta = interactables[i]?.userData?.interactable;
      if (!meta) continue;
      if (meta.labelKey) {
        meta.label = i18n.t(meta.labelKey, meta.label || meta.labelKey);
      }
      if (meta.secondaryLabelKey) {
        meta.secondaryLabel = i18n.t(meta.secondaryLabelKey, meta.secondaryLabel || meta.secondaryLabelKey);
      }
    }
  };
  resolveInteractableLabels();

  const hiddenShopCrowd = new Set();
  const hideNearbyCrowdForStall = (stall) => {
    const stand = stall?.customerStand || stall?.slotCenter;
    if (!stand || !npcDirector?.agents) return;
    const sx = Number(Array.isArray(stand) ? stand[0] : stand.x) || 0;
    const sz = Number(Array.isArray(stand) ? stand[2] : stand.z) || 0;
    const maxSq = 5.5 * 5.5;
    for (let i = 0; i < npcDirector.agents.length; i++) {
      const a = npcDirector.agents[i];
      if (!a || a.tier !== 1 || !a.root) continue;
      const dx = a.root.position.x - sx;
      const dz = a.root.position.z - sz;
      if (dx * dx + dz * dz <= maxSq) {
        a.root.visible = false;
        hiddenShopCrowd.add(a);
      }
    }
  };
  const restoreHiddenShopCrowd = () => {
    for (const a of hiddenShopCrowd) {
      if (a?.root) a.root.visible = true;
    }
    hiddenShopCrowd.clear();
  };

  const flushFengduPersistence = () => {
    try {
      innSimulation?.saveToStore?.('auto');
      kernel?.narrativeDirector?.persistToSaveStore?.('auto');
    } catch {
      // Ignore persistence errors in restricted environments
    }
  };

  let _switchingCorridor = false;
  let _path05Armed = initZ < 47.8;
  const triggerPath05ToWangchuan = () => {
    if (_switchingCorridor) return false;
    _switchingCorridor = true;
    flushFengduPersistence();
    saveStore?.recordCorridorTraversal?.('PATH_05', 'reg_06_wangchuan', { slot: 'auto' });
    eventBus?.emit?.('corridor:traversed', {
      corridorId: 'PATH_05',
      fromRegionId: 'reg_04_fengdu',
      toRegionId: 'reg_06_wangchuan',
    });
    if (kernel?.regionStreamer) {
      kernel.regionStreamer
        .switchTo('reg_06_wangchuan', INTER_REGION_PATHWAYS.PATH_05.spawnInWangchuan)
        .catch(() => {
          _switchingCorridor = false;
        });
    }
    return true;
  };

  const unsubs = [];
  if (eventBus && typeof eventBus.on === 'function') {
    unsubs.push(
      eventBus.on('i18n:locale-changed', () => {
        resolveInteractableLabels();
      })
    );

    unsubs.push(
      eventBus.on('ui:context-changed', (evt) => {
        const ic = kernel?.interactionController || globalThis.__V3_KERNEL__?.uiRouter?.kernel?.interactionController;
        if (evt?.contextId === UI_CONTEXT_IDS.PHYSICAL_SHOP_UI) {
          playerAnchor.visible = false;
          ic?.setInteractables?.([]);
          hideNearbyCrowdForStall(evt?.payload?.stall);
        } else if (evt?.previousContextId === UI_CONTEXT_IDS.PHYSICAL_SHOP_UI) {
          playerAnchor.visible = true;
          ic?.setInteractables?.(interactables);
          restoreHiddenShopCrowd();
        }
      })
    );

    unsubs.push(
      eventBus.on('interaction:trigger', (payload) => {
        if (!payload) return;
        const { actionId, targetId } = payload;

        if (actionId === 'traverse_corridor_path_05_to_wangchuan') {
          triggerPath05ToWangchuan();
          return;
        }
        if (actionId === 'open_shop_stall') {
          const ic = kernel?.interactionController || globalThis.__V3_KERNEL__?.uiRouter?.kernel?.interactionController;
          ic?.setInteractables?.([]);
          const marketController = market?.marketController || null;
          const stall =
            market?.stalls?.find((s) => s.stallId === targetId || s.interactable?.userData?.interactable?.id === targetId) ||
            market?.stalls?.[0] ||
            null;
          const shopPayload = marketController?.getShopPayload?.(stall?.stallId || targetId) || {
            stall,
            items: stall?.items || [],
            marketController,
            innSimulation,
          };
          const cameraOptions = shopPayload?.cameraOptions || stall?.cameraOptions || undefined;
          hideNearbyCrowdForStall(shopPayload?.stall || stall);
          toggleShopContext({
            ...shopPayload,
            marketController,
            innSimulation,
            cameraOptions,
          });
          playerAnchor.visible = false;
        } else if (actionId === 'inspect_fengdu_landmark') {
          const title = targetId === 'fengdu_canal_dock'
            ? (kernel?.i18n?.t?.('fengdu_canal_dock', 'Bến Kênh Phong Đô'))
            : (kernel?.i18n?.t?.('fengdu_spirit_fountain', 'Đài Phun Linh Khí'));
          const lore = targetId === 'fengdu_canal_dock'
            ? 'Thuyền đèn âm giới neo đậu dưới cầu đá vòm, nối bến chợ đêm với dòng Vong Xuyên.'
            : 'Đài Linh Khí tầng trung tâm Phong Đô Thành, dẫn ánh sáng thanh từ lên Khu Hành Chính Tam Tầng Lầu.';
          eventBus.emit('fengdu:landmark-inspected', { targetId, title, lore });
        }
      })
    );
  }

  let _prevPlayerX = initX;
  let _prevPlayerZ = initZ;
  let _playerFloorId = 0;
  let _lastPlayerSlope = 0;
  let _playerMovingClip = 'idle_breathe';
  let _stairCooldown = 0;
  let worldMinutes = 1140; // 19:00 nocturnal market rush

  const _clampOut = { x: initX, z: initZ };
  const _sampleOut = { y: initY, slope: 0, onStair: false, floorId: 0 };
  const _npcUpdateCtx = { playerPos: playerAnchor.position, camera: null, worldMinutes: 0, regionId: 'reg_04_fengdu' };
  const _playerAnimCtx = { distanceToCamera: 3.5, inFrustum: true, slope: 0 };
  const renderer = kernel?.getRenderer?.() || kernel?.renderer || null;
  if (renderer?.shadowMap) {
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
  }
  let _shadowFrameIdx = 0;
  let _shadersWarmed = false;
  let _warmupTexQueue = null;
  let _warmupTexRetries = 0;
  const collectUniqueSceneTextures = (rootScene) => {
    const seen = new Set();
    const list = [];
    const addTex = (tex) => {
      if (!tex || !tex.isTexture || seen.has(tex)) return;
      seen.add(tex);
      list.push(tex);
    };
    rootScene?.traverse?.((node) => {
      const mats = Array.isArray(node.material) ? node.material : (node.material ? [node.material] : []);
      for (let i = 0; i < mats.length; i++) {
        const m = mats[i];
        if (!m) continue;
        const keys = Object.keys(m);
        for (let k = 0; k < keys.length; k++) {
          const val = m[keys[k]];
          if (val && val.isTexture) addTex(val);
        }
        if (m.uniforms && typeof m.uniforms === 'object') {
          const uVals = Object.values(m.uniforms);
          for (let u = 0; u < uVals.length; u++) {
            if (uVals[u]?.value?.isTexture) addTex(uVals[u].value);
          }
        }
      }
    });
    return list;
  };

  const regionObj = {
    regionId: 'reg_04_fengdu',
    scene,
    scope,
    navGrid,
    npcDirector,
    socialDirector,
    innSimulation,
    marketController: market?.marketController || null,
    market,
    playerAnchor,
    playerAnimController,
    colliders: cameraColliders,
    cameraColliders,
    occludableMeshes,
    interactables,
    cityStats: {
      ...arch.stats,
      floors: 3,
      totalNpcs: npcDirector.agents.length,
    },
    fixedUpdate(dt) {
      const safeDt = Number.isFinite(dt) ? Math.min(0.05, Math.max(0, dt)) : 0;
      if (_stairCooldown > 0) {
        _stairCooldown = Math.max(0, _stairCooldown - safeDt);
      }

      const px = playerAnchor.position.x;
      const pz = playerAnchor.position.z;

      // Multi-elevation stair link hysteresis (floor 0 <-> 1 <-> 2)
      if (_stairCooldown <= 0) {
        for (let i = 0; i < navGrid.stairLinks.length; i++) {
          const link = navGrid.stairLinks[i];
          if (link.floorA !== _playerFloorId && link.floorB !== _playerFloorId) continue;
          const ax = link.posA.x;
          const az = link.posA.z;
          const bx = link.posB.x;
          const bz = link.posB.z;
          const abx = bx - ax;
          const abz = bz - az;
          const lenSq = abx * abx + abz * abz;
          if (lenSq < 1e-4) continue;
          const t = ((px - ax) * abx + (pz - az) * abz) / lenSq;
          if (t < -0.05 || t > 1.05) continue;
          const cx = ax + abx * Math.max(0, Math.min(1, t));
          const cz = az + abz * Math.max(0, Math.min(1, t));
          const perpDistSq = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
          const halfW = link.width * 0.65;
          if (perpDistSq <= halfW * halfW) {
            if (_playerFloorId === link.floorA && t > 0.62) {
              _playerFloorId = link.floorB;
              _stairCooldown = 0.45;
              break;
            } else if (_playerFloorId === link.floorB && t < 0.38) {
              _playerFloorId = link.floorA;
              _stairCooldown = 0.45;
              break;
            }
          }
        }
      }

      navGrid.clampToWalkable(px, pz, _playerFloorId, _prevPlayerX, _prevPlayerZ, _clampOut);
      navGrid.sampleHeightAndSlope(_clampOut.x, _clampOut.z, _playerFloorId, _sampleOut);
      playerAnchor.position.set(_clampOut.x, _sampleOut.y, _clampOut.z);

      if (_clampOut.z < 47.2) {
        _path05Armed = true;
      }
      if (!_switchingCorridor && _path05Armed && _playerFloorId === 0 && _clampOut.z >= 49.8 && Math.abs(_clampOut.x) <= 3.5) {
        triggerPath05ToWangchuan();
      }

      const movedDist = Math.hypot(_clampOut.x - _prevPlayerX, _clampOut.z - _prevPlayerZ);
      const speedEst = safeDt > 0 ? movedDist / safeDt : 0;
      let nextClip = 'idle_breathe';
      if (speedEst > 0.25) {
        if (Math.abs(_sampleOut.slope || 0) > 0.14) {
          nextClip = _sampleOut.slope > 0 ? 'walk_stairs_up' : 'walk_stairs_down';
        } else {
          nextClip = 'walk_normal';
        }
      }
      if (nextClip !== _playerMovingClip) {
        _playerMovingClip = nextClip;
        playerAnimController.playBase(nextClip, { fadeSec: 0.18, loop: true });
      }

      _lastPlayerSlope = _sampleOut.slope || 0;
      _prevPlayerX = _clampOut.x;
      _prevPlayerZ = _clampOut.z;
    },
    update(dt) {
      const safeDt = Number.isFinite(dt) ? Math.min(0.05, Math.max(0, dt)) : 0;
      worldMinutes = (worldMinutes + safeDt * 0.4) % 1440;

      canal.update(safeDt);
      plazaAdmin.update(safeDt);
      storyProps.update(safeDt);
      kernel?.narrativeDirector?.update?.(safeDt);
      market?.marketController?.update?.(safeDt);

      const activeCamera = kernel?.cameraDirector?.activeCamera || null;
      if (!_shadersWarmed && activeCamera && typeof renderer?.compile === 'function') {
        _shadersWarmed = true;
        renderer.compile(scene, activeCamera);
      }
      if (typeof renderer?.initTexture === 'function') {
        if (_warmupTexQueue === null) {
          _warmupTexQueue = collectUniqueSceneTextures(scene);
        }
        if (_warmupTexQueue.length > 0) {
          let uploaded = 0;
          let checked = 0;
          const qLen = _warmupTexQueue.length;
          while (uploaded < 12 && checked < qLen && _warmupTexQueue.length > 0) {
            const tex = _warmupTexQueue.shift();
            checked++;
            if (!tex) continue;
            const texReady = tex.isCompressedTexture
              ? (Array.isArray(tex.mipmaps) && tex.mipmaps.length > 0) || Boolean(tex.image?.data)
              : Boolean(tex.image && (tex.image.width > 0 || tex.image.videoWidth > 0));
            if (texReady) {
              renderer.initTexture(tex);
              uploaded++;
            } else if (_warmupTexRetries < 30) {
              _warmupTexQueue.push(tex);
            }
          }
          _warmupTexRetries++;
        }
      }
      if (renderer?.shadowMap) {
        if (_shadowFrameIdx < 4 || (_shadowFrameIdx & 1) === 0) {
          renderer.shadowMap.needsUpdate = true;
        }
        _shadowFrameIdx = (_shadowFrameIdx + 1) | 0;
      }

      _npcUpdateCtx.playerPos = playerAnchor.position;
      _npcUpdateCtx.camera = activeCamera;
      _npcUpdateCtx.worldMinutes = worldMinutes;
      npcDirector.update(safeDt, _npcUpdateCtx);

      _playerAnimCtx.slope = _lastPlayerSlope;
      playerAnimController.update(safeDt, _playerAnimCtx);

      if (kernel?.i18n && kernel.i18n.locale !== _lastResolvedLocale) {
        resolveInteractableLabels();
      }
    },
    dispose() {
      flushFengduPersistence();
      if (renderer?.shadowMap) {
        renderer.shadowMap.autoUpdate = true;
        renderer.shadowMap.needsUpdate = true;
      }
      for (let i = 0; i < unsubs.length; i++) {
        if (typeof unsubs[i] === 'function') unsubs[i]();
      }
      unsubs.length = 0;
      restoreHiddenShopCrowd();

      market?.dispose?.();
      npcDirector.dispose();
      playerAnimController.dispose();
      sharedMapper.clearCache();
      materialSet.dispose();

      charGltfByKey.clear();
      animBundles.length = 0;
    },
  };

  return regionObj;
}
