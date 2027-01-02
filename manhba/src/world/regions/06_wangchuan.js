/**
 * Map 06 Vong Xuyen Ha (Wangchuan River) Region Builder (reg_06_wangchuan)
 * Ethereal Aquatic Fantasy Waterscape:
 * - Vast custom GLSL luminous water basin (>65% viewport coverage in canonical river vista):
 *   dual-wave interference normals, Fresnel sky/mist reflection, submerged starfield & glowing
 *   memory ribbons, shoreline/pier foam & concentric ripple rings, and dynamic boat wake.
 * - Sculpted Fluted Karst Limestone Cliffs + 3-Tier Luminous Turquoise-Jade Waterfalls + mist spray.
 * - Misty Mid-River Islets, carved moon-arch stone bridge, glowing spirit reeds & lotus blossoms.
 * - Weeping Willow Promontory (Mom Da Lieu Ru): stepped cliff + gnarled TubeGeometry willow +
 *   340 hanging bioluminescent willow fronds (zero sphere trees!).
 * - Interactive Ferryman Wooden Skiff (Nguoi Lai Do in bamboo hat, sculling oar, river splines,
 *   and 38-degree high-angle CameraDirector river camera).
 * - Physical Connecting Corridors PATH_06 (Misty Bamboo-Grove Flagstone Path) & PATH_05
 *   (Fengdu Stepped Stone Slope, Boundary Stele & Wayside Tea Awning) with seamless RegionStreamer
 *   handoff and SaveStoreV3 discovery persistence.
 * Strictly isolated: shares zero architectural meshes or PBR textures with other regions.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { AssetRegistry } from '../../core/AssetRegistry.js';
import { REGION_SAFE_ANCHORS } from '../../core/SaveStoreV3.js';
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
import { createWangchuanMaterialSet } from './06_wangchuan/WangchuanMaterials.js';
import { createWangchuanNavGrid, createWangchuanRoutes } from './06_wangchuan/WangchuanLayout.js';
import { buildWangchuanLandmarks } from './06_wangchuan/WangchuanLandmarks.js';
import { buildWangchuanFerry } from './06_wangchuan/WangchuanFerry.js';
import { loadWangchuanCharacters, spawnWangchuanCrowd } from './06_wangchuan/WangchuanCrowd.js';
import { attachWangchuanStoryProps } from '../../gameplay/investigation/WorldStoryProps.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/regions/06_wangchuan',
  phase: 'VS-M5',
  regionId: 'reg_06_wangchuan',
  responsibility: 'Wangchuan River luminous water shader, limestone falls, ferryman boat routes, and piers',
});

export const WANGCHUAN_CANONICAL_VISTA = Object.freeze({
  stationPos: Object.freeze([-4.2, 15.4, 2.8]),
  lookAt: Object.freeze([-0.8, -0.35, -28.0]),
  fov: 54,
});

const ANIM_BUNDLE_URLS = [
  './assets/anims/shared_locomotion.glb',
  './assets/anims/shared_interactions.glb',
  './assets/anims/shared_jobs.glb',
  './assets/anims/shared_social_deities.glb',
];

const PLAYER_CHAR_URL = './assets/characters/B.glb';

function createInteractableAnchor({
  id,
  labelKey,
  label,
  position,
  primaryAction,
  priority = 3,
}) {
  const anchor = new THREE.Object3D();
  anchor.name = `WangchuanInteractable_${id}`;
  anchor.position.set(position[0], position[1], position[2]);
  anchor.userData.interactable = {
    id,
    labelKey,
    label,
    primaryAction,
    priority,
    anchorOffset: [0, 1.4, 0],
  };
  return anchor;
}

export async function buildWangchuanRegion({
  kernel = null,
  scope = null,
  assetRegistry = null,
  spawnPose = null,
} = {}) {
  const registry = assetRegistry || kernel?.assetRegistry || new AssetRegistry();
  const eventBus = kernel?.eventBus || null;
  const saveStore = kernel?.saveStore || null;

  const scene = new THREE.Scene();
  // Pitch-dark oppressive Underworld (Am Phu) nocturnal river sky & cold abyssal death-mist
  scene.background = new THREE.Color(0x050910);
  scene.fog = new THREE.FogExp2(0x070e17, 0.0084);

  // Low-key eerie ghostly moonlight & cold abyssal shadow bounce
  const ambientLight = new THREE.AmbientLight(0x1b2c3e, 0.44);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0x36516a, 0x081018, 0.62);
  scene.add(hemiLight);

  // Single DirectionalLight shadow map (1024x1024): angled across pier & islets so wet dark obsidian stone relief reads crisply
  const moonDirLight = new THREE.DirectionalLight(0x7c9cb8, 1.02);
  moonDirLight.position.set(-14, 34, 22);
  moonDirLight.castShadow = true;
  moonDirLight.shadow.mapSize.set(1024, 1024);
  moonDirLight.shadow.camera.near = 2;
  moonDirLight.shadow.camera.far = 140;
  moonDirLight.shadow.camera.left = -46;
  moonDirLight.shadow.camera.right = 46;
  moonDirLight.shadow.camera.top = 52;
  moonDirLight.shadow.camera.bottom = -56;
  scene.add(moonDirLight);

  // Somber Underworld ghost-lantern & cold waterfall accents (no fairy-tale neon glare)
  const pierGlowLight = new THREE.PointLight(0xd89a48, 2.2, 28, 1.25);
  pierGlowLight.position.set(0.0, 4.2, 6.5);
  pierGlowLight.castShadow = false;
  scene.add(pierGlowLight);

  const fallsGlowLight = new THREE.PointLight(0x235f70, 2.4, 52, 1.15);
  fallsGlowLight.position.set(23.0, 9.5, -65.0);
  fallsGlowLight.castShadow = false;
  scene.add(fallsGlowLight);

  const willowGlowLight = new THREE.PointLight(0x2c7572, 2.0, 34, 1.2);
  willowGlowLight.position.set(27.0, 6.5, -16.0);
  willowGlowLight.castShadow = false;
  scene.add(willowGlowLight);

  const teaWarmLight = new THREE.PointLight(0xe49844, 2.4, 24, 1.2);
  teaWarmLight.position.set(-12.0, 4.2, -67.0);
  teaWarmLight.castShadow = false;
  scene.add(teaWarmLight);

  // 1. Dedicated Wangchuan material set & custom GLSL water/waterfall shaders
  const materialSet = createWangchuanMaterialSet(scope);
  const { materials } = materialSet;

  // 1b. Panoramic Dark Underworld (Am Phu) Abyssal Clouds & Obsidian Karst Backdrop (`sky_wangchuan_abyss_panorama.webp`)
  if (typeof Image !== 'undefined' && typeof window !== 'undefined') {
    const wangchuanSkyTex = new THREE.TextureLoader().load('./assets/textures/art/sky_wangchuan_abyss_panorama.webp');
    wangchuanSkyTex.colorSpace = THREE.SRGBColorSpace;
    wangchuanSkyTex.wrapS = THREE.RepeatWrapping;
    wangchuanSkyTex.wrapT = THREE.ClampToEdgeWrapping;
    scope?.trackTexture?.(wangchuanSkyTex);

    const skyDomeGeo = new THREE.CylinderGeometry(225, 225, 108, 48, 1, true);
    scope?.trackGeometry?.(skyDomeGeo);
    const skyDomeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      side: THREE.BackSide,
      uniforms: {
        uMap: { value: wangchuanSkyTex },
        uSkyZenith: { value: new THREE.Color(0x04070d) },
        uRiverMist: { value: new THREE.Color(0x070e17) },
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
        uniform vec3 uSkyZenith;
        uniform vec3 uRiverMist;
        varying vec2 vUv;
        void main() {
          vec4 pano = texture2D(uMap, vec2(vUv.x * 2.0, clamp(vUv.y, 0.01, 0.99)));
          float bottomFade = smoothstep(0.0, 0.22, vUv.y);
          float topFade = smoothstep(1.0, 0.72, vUv.y);
          vec3 col = mix(uRiverMist, pano.rgb * 0.76, bottomFade);
          col = mix(uSkyZenith, col, topFade);
          gl_FragColor = vec4(col, 0.96);
          #include <colorspace_fragment>
        }
      `,
    });
    scope?.trackMaterial?.(skyDomeMat);
    const skyDomeMesh = new THREE.Mesh(skyDomeGeo, skyDomeMat);
    skyDomeMesh.name = 'Wangchuan_ShanshuiInkPanorama';
    skyDomeMesh.position.set(0, 31.0, -35.0);
    scene.add(skyDomeMesh);
    scene.userData._skyDomeMesh = skyDomeMesh;
  }

  // 2. Multi-level NavGrid (3 water-separated shore zones + PATH_06 & PATH_05 slopes)
  const navGrid = createWangchuanNavGrid();
  const { corridors, microAnchors, socialSlots } = createWangchuanRoutes(navGrid);

  // 3. Load shared 47-clip animation bundles + dedicated Wangchuan Craft QQ 3D props (AssetRegistry caps maxConcurrent=3)
  const animPromise = Promise.all(
    ANIM_BUNDLE_URLS.map((url) => registry.loadGLTF(url, { scope, lruEligible: false }))
  );
  const propsPromise = Promise.all([
    registry.loadGLTF('./assets/props/wangchuan_skiff.glb', { scope, lruEligible: false }),
    registry.loadGLTF('./assets/props/wangchuan_cliff_arch.glb', { scope, lruEligible: false }),
  ]).catch(() => [null, null]);

  const [animBundles, [skiffGltf, cliffGltf]] = await Promise.all([animPromise, propsPromise]);

  // 4. Sculpted Waterscape, Craft QQ Obsidian Cliffs, Waterfalls, Willow Promontory, Piers, Lotus Lanterns, PATH_06 & PATH_05
  const landmarks = buildWangchuanLandmarks(scene, materials, scope, { cliffGltf });

  // Freeze static landmark & sky dome matrices after world transforms are valid (InstancedMeshes still animate via instanceMatrix)
  {
    scene.updateMatrixWorld(true);
    const freezeStaticObj = (obj) => {
      if (!obj || obj.isBone || obj.isSkinnedMesh) return;
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
    };
    landmarks.root?.traverse?.(freezeStaticObj);
    if (scene.userData._skyDomeMesh) {
      scene.userData._skyDomeMesh.traverse(freezeStaticObj);
      delete scene.userData._skyDomeMesh;
    }
  }

  const [charGltfByKey, playerGltf] = await Promise.all([
    loadWangchuanCharacters(registry, scope),
    registry.loadGLTF(PLAYER_CHAR_URL, { scope, lruEligible: false }),
  ]);

  // 5. Build Player Rig at Old Stone Pier safe anchor or corridor entry pose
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

  const safeAnchor = REGION_SAFE_ANCHORS.wangchuan_main_pier.anchor;
  const initX = spawnPose?.x ?? safeAnchor.x;
  const initY = spawnPose?.y ?? safeAnchor.y;
  const initZ = spawnPose?.z ?? safeAnchor.z;
  const initYaw = spawnPose?.yaw ?? safeAnchor.yaw ?? 0.0;
  playerAnchor.position.set(initX, initY, initZ);
  playerAnchor.rotation.y = initYaw;
  scene.add(playerAnchor);

  // 6. Spawn 14 living Wangchuan NPCs (including Nguoi Lai Do in bamboo hat)
  const crowdResult = await spawnWangchuanCrowd({
    kernel,
    scene,
    materials,
    scope,
    navGrid,
    corridors,
    microAnchors,
    socialSlots,
    charGltfByKey,
    animBundles,
    sharedMapper,
  });
  const { npcDirector, socialDirector, ferrymanAgent } = crowdResult;

  // 7. Interactive Ferryman Wooden Skiff (Craft QQ sculpted PBR sampan) & River Splines
  const ferry = buildWangchuanFerry({
    scene,
    materials,
    scope,
    ferrymanAgent,
    kernel,
    saveStore,
    eventBus,
    skiffGltf,
  });

  // If entering Wangchuan from PATH_05 (North bank), station boat ready at North Landing
  if (initZ < -42.0) {
    ferry.snapToPier('fengdu_landing');
  }

  // 8. Corridor Portal & Landmark Interactables
  const portalPath06ToInn = createInteractableAnchor({
    id: 'portal_path_06_to_inn',
    labelKey: 'path_06_return_inn',
    label: 'Theo Đường Rừng Trúc Về Tam Sinh Quán (PATH_06)',
    position: [0.0, 2.05, 47.6],
    primaryAction: 'traverse_corridor_path_06_to_inn',
    priority: 5,
  });

  const portalPath05ToFengdu = createInteractableAnchor({
    id: 'portal_path_05_to_fengdu',
    labelKey: 'path_05_enter_fengdu',
    label: 'Leo Dốc Đá Vào Phong Đô Thành (PATH_05)',
    position: [-18.0, 3.75, -84.6],
    primaryAction: 'traverse_corridor_path_05_to_fengdu',
    priority: 5,
  });

  const relicSalvageAnchor = createInteractableAnchor({
    id: 'wangchuan_salvage_mooring',
    labelKey: 'wangchuan_salvage_mooring',
    label: 'Vớt Di Vật Trôi Dạt Bên Bến Đá Cũ',
    position: [4.5, 0.25, 7.2],
    primaryAction: 'inspect_wangchuan_landmark',
    priority: 3,
  });

  const waysideTeaAnchor = createInteractableAnchor({
    id: 'wangchuan_wayside_tea',
    labelKey: 'path_05_wayside_tea',
    label: 'Quán Nước Nhỏ Đầu Dốc (PATH_05)',
    position: [-12.6, 2.05, -66.8],
    primaryAction: 'inspect_wangchuan_landmark',
    priority: 3,
  });

  const willowLandmarkAnchor = createInteractableAnchor({
    id: 'wangchuan_willow_promontory',
    labelKey: 'wangchuan_willow_promontory',
    label: 'Mỏm Đá Liễu Rủ Vong Xuyên',
    position: [26.8, 2.48, -16.0],
    primaryAction: 'inspect_wangchuan_landmark',
    priority: 3,
  });

  scene.add(
    portalPath06ToInn,
    portalPath05ToFengdu,
    relicSalvageAnchor,
    waysideTeaAnchor,
    willowLandmarkAnchor
  );

  const storyProps = attachWangchuanStoryProps({ scene, scope, kernel });

  const interactables = [
    ...ferry.interactables,
    portalPath06ToInn,
    portalPath05ToFengdu,
    relicSalvageAnchor,
    waysideTeaAnchor,
    willowLandmarkAnchor,
    ...storyProps.interactables,
  ];

  if (scope) {
    scope.trackObject3D(scene);
  }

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

  const flushWangchuanPersistence = () => {
    try {
      kernel?.sharedInnSimulation?.saveToStore?.('auto');
      kernel?.narrativeDirector?.persistToSaveStore?.('auto');
    } catch {
      // Ignore persistence errors in restricted environments
    }
  };

  let _switchingCorridor = false;
  // Require player to move away from entry threshold first if spawned near an archway
  let _path06Armed = initZ < 43.0;
  let _path05Armed = initZ > -80.0;

  const triggerCorridorHandoff = (corridorId, targetRegionId, targetSpawnPose) => {
    if (_switchingCorridor) return false;
    _switchingCorridor = true;
    flushWangchuanPersistence();
    const ferryState = ferry.getState();
    saveStore?.recordCorridorTraversal?.(corridorId, targetRegionId, {
      viaFerry: ferryState.completedTrips > 0,
      ferryRouteId: ferryState.completedTrips > 0 ? 'old_pier_to_fengdu' : null,
      slot: 'auto',
    });
    eventBus?.emit?.('corridor:traversed', {
      corridorId,
      fromRegionId: 'reg_06_wangchuan',
      toRegionId: targetRegionId,
    });
    if (kernel?.regionStreamer) {
      kernel.regionStreamer.switchTo(targetRegionId, targetSpawnPose).catch(() => {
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
      eventBus.on('interaction:trigger', (payload) => {
        if (!payload) return;
        const { actionId, targetId } = payload;

        if (actionId === 'board_ferry_primary' || actionId === 'board_ferry_secondary') {
          const pierObj = ferry.interactables.find((o) => o.userData?.interactable?.id === targetId);
          const meta = pierObj?.userData?.interactable;
          const routeId = actionId === 'board_ferry_secondary'
            ? (meta?.secondaryRoute || meta?.primaryRoute)
            : (meta?.primaryRoute || 'old_pier_to_fengdu');
          ferry.boardRoute(routeId, playerAnchor, playerAnimController);
        } else if (actionId === 'traverse_corridor_path_06_to_inn') {
          triggerCorridorHandoff('PATH_06', INTER_REGION_PATHWAYS.PATH_06.from, INTER_REGION_PATHWAYS.PATH_06.spawnInInn);
        } else if (actionId === 'traverse_corridor_path_05_to_fengdu') {
          triggerCorridorHandoff('PATH_05', INTER_REGION_PATHWAYS.PATH_05.from, INTER_REGION_PATHWAYS.PATH_05.spawnInFengdu);
        } else if (actionId === 'inspect_wangchuan_landmark') {
          eventBus.emit('wangchuan:landmark-inspected', { targetId });
        }
      })
    );
  }

  let _prevPlayerX = initX;
  let _prevPlayerZ = initZ;
  let _lastPlayerSlope = 0;
  let _playerMovingClip = 'idle_breathe';
  let elapsedSec = 0;
  let worldMinutes = 1220; // nocturnal moonlit Wangchuan mist

  const _clampOut = { x: initX, z: initZ };
  const _sampleOut = { y: initY, slope: 0, onStair: false, floorId: 0 };
  const _npcUpdateCtx = { playerPos: playerAnchor.position, camera: null, worldMinutes: 0, regionId: 'reg_06_wangchuan' };
  const _playerAnimCtx = { distanceToCamera: 4.0, inFrustum: true, slope: 0 };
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

  return {
    regionId: 'reg_06_wangchuan',
    scene,
    scope,
    navGrid,
    npcDirector,
    socialDirector,
    ferry,
    landmarks,
    waterMaterial: materials.waterShader,
    canonicalVista: WANGCHUAN_CANONICAL_VISTA,
    playerAnchor,
    playerAnimController,
    colliders: landmarks.cameraColliders,
    cameraColliders: landmarks.cameraColliders,
    occludableMeshes: [],
    interactables,
    regionStats: {
      ...landmarks.stats,
      totalNpcs: npcDirector.agents.length,
    },
    boardFerry(routeId = 'old_pier_to_fengdu', opts = {}) {
      return ferry.boardRoute(routeId, playerAnchor, playerAnimController, opts);
    },
    fixedUpdate(dt) {
      const safeDt = Number.isFinite(dt) ? Math.min(0.05, Math.max(0, dt)) : 0;

      // While riding on the Ferryman skiff across open water, skip land NavGrid clamping
      if (ferry.state.inTransit && ferry.state.passengerOnBoard) {
        _prevPlayerX = playerAnchor.position.x;
        _prevPlayerZ = playerAnchor.position.z;
        _lastPlayerSlope = 0;
        return;
      }

      const px = playerAnchor.position.x;
      const pz = playerAnchor.position.z;

      navGrid.clampToWalkable(px, pz, 0, _prevPlayerX, _prevPlayerZ, _clampOut);
      navGrid.sampleHeightAndSlope(_clampOut.x, _clampOut.z, 0, _sampleOut);
      playerAnchor.position.set(_clampOut.x, _sampleOut.y, _clampOut.z);

      // Re-arm corridor walkthrough portals once player steps into the corridor interior
      if (_clampOut.z < 42.5) _path06Armed = true;
      if (_clampOut.z > -79.5) _path05Armed = true;

      // Physical corridor threshold auto-handoff when walking through the archway
      if (!_switchingCorridor) {
        if (_path06Armed && _clampOut.z >= 47.4 && Math.abs(_clampOut.x) <= 3.6) {
          triggerCorridorHandoff('PATH_06', INTER_REGION_PATHWAYS.PATH_06.from, INTER_REGION_PATHWAYS.PATH_06.spawnInInn);
        } else if (_path05Armed && _clampOut.z <= -84.2 && Math.abs(_clampOut.x - -18.0) <= 3.6) {
          triggerCorridorHandoff('PATH_05', INTER_REGION_PATHWAYS.PATH_05.from, INTER_REGION_PATHWAYS.PATH_05.spawnInFengdu);
        }
      }

      const movedDist = Math.hypot(_clampOut.x - _prevPlayerX, _clampOut.z - _prevPlayerZ);
      const speedEst = safeDt > 0 ? movedDist / safeDt : 0;
      let nextClip = 'idle_breathe';
      if (speedEst > 0.25) {
        if (Math.abs(_sampleOut.slope || 0) > 0.04) {
          const goingUp = (_clampOut.z - _prevPlayerZ) * (_sampleOut.slope || 0) > 0;
          nextClip = goingUp ? 'walk_stairs_up' : 'walk_stairs_down';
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
      elapsedSec += safeDt;
      worldMinutes = (worldMinutes + safeDt * 0.35) % 1440;

      materialSet.update(elapsedSec);
      landmarks.update(safeDt);
      storyProps.update(safeDt);
      kernel?.narrativeDirector?.update?.(safeDt);
      ferry.update(safeDt, playerAnchor, playerAnimController);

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
      // Re-lock Nguoi Lai Do onto the moving/moored skiff stern & solve TwoBoneIK hand-to-oar rowing pose!
      ferry.poseFerrymanOnDeck?.(safeDt);

      _playerAnimCtx.slope = _lastPlayerSlope;
      playerAnimController.update(safeDt, _playerAnimCtx);

      if (kernel?.i18n && kernel.i18n.locale !== _lastResolvedLocale) {
        resolveInteractableLabels();
      }
    },
    dispose() {
      flushWangchuanPersistence();
      if (renderer?.shadowMap) {
        renderer.shadowMap.autoUpdate = true;
        renderer.shadowMap.needsUpdate = true;
      }
      for (let i = 0; i < unsubs.length; i++) {
        if (typeof unsubs[i] === 'function') unsubs[i]();
      }
      unsubs.length = 0;

      kernel?.cameraDirector?.setRiverFerryMode?.(false);
      npcDirector.dispose();
      playerAnimController.dispose();
      sharedMapper.clearCache();
      materialSet.dispose();

      charGltfByKey.clear();
      animBundles.length = 0;
    },
  };
}
