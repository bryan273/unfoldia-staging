/**
 * Tam Sinh Quan Inn Region Builder (reg_11_inn & reg_11b_herbgarden)
 * Integrates the 16-zone TamSinhQuanCompound, ZonePortalCuller, InnSimulation,
 * PlacementValidator, CommandStack, ConstructionManager, OffscreenBaker,
 * RenovationController, CookingController, GardeningController, NPCDirector,
 * MultiLevelNavGrid, TwoBoneIK carry pose, and EventBus UI wiring.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { AssetRegistry } from '../../core/AssetRegistry.js';
import { CAMERA_RIGS } from '../../core/CameraDirector.js';
import { TamSinhQuanCompound, INN_ZONE_SPEC_MAP } from '../../inn/TamSinhQuanCompound.js';
import { ZonePortalCuller } from '../../inn/ZonePortalCuller.js';
import { InnSimulation } from '../../inn/InnSimulation.js';
import { PlacementValidator } from '../../inn/PlacementValidator.js';
import { CommandStack } from '../../inn/CommandStack.js';
import { ConstructionManager } from '../../inn/ConstructionManager.js';
import { OffscreenBaker } from '../../core/OffscreenBaker.js';
import { RenovationController } from '../../inn/RenovationController.js';
import { CookingController } from '../../gameplay/cooking/index.js';
import { GardeningController } from '../../gameplay/gardening/index.js';
import {
  BoneTrackMapper,
  AnimationController,
  TwoBoneIK,
  SpringBoneSolver,
  FacialController,
  computeDishPoint,
  normalizeCharacterRig,
  cloneSkinnedHierarchy,
} from '../../npc/rig/index.js';
import { NPCDirector, SocialDirector } from '../../npc/index.js';
import { UI_CONTEXT_IDS } from '../../ui/contexts/index.js';
import { INTER_REGION_PATHWAYS } from '../WorldGraph.js';
import { attachInnStoryProps } from '../../gameplay/investigation/WorldStoryProps.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/regions/11_inn',
  phase: 'VS-M3',
  regionId: 'reg_11_inn',
  responsibility: '16-zone Sansheng Inn compound, renovation, cooking, gardening, NPC simulation, and portal culling',
});

const ANIM_BUNDLE_URLS = [
  './assets/anims/shared_locomotion.glb',
  './assets/anims/shared_interactions.glb',
  './assets/anims/shared_jobs.glb',
  './assets/anims/shared_social_deities.glb',
];

const CHAR_URLS = {
  A: './assets/characters/A.glb',
  B: './assets/characters/B.glb',
  C: './assets/characters/C.glb',
  D: './assets/characters/D.glb',
  TaVan: './assets/characters/TaVan.glb',
  Case14: './assets/characters/Case14.glb',
  MengPoV3: './assets/characters/meng_po_v3.glb',
  ThoiHanh: './assets/characters/ThoiHanh.glb',
  HoHa: './assets/characters/HoHa.glb',
  KhuongNghi: './assets/characters/KhuongNghi.glb',
  YenChi: './assets/characters/YenChi.glb',
  R4: './assets/characters/R4.glb',
  StripedCat: './assets/characters/striped_cat.glb',
};

function createCompoundSocialSlots(navGrid) {
  const slots = [
    { id: 'inn_slot_courtyard_s', floorId: 0, a: { x: -1.8, y: 0, z: 7.8 }, b: { x: -0.4, y: 0, z: 7.8 }, label: 'Courtyard South' },
    { id: 'inn_slot_courtyard_n', floorId: 0, a: { x: 1.2, y: 0, z: -7.8 }, b: { x: 2.6, y: 0, z: -7.8 }, label: 'Courtyard North' },
    { id: 'inn_slot_front_hall', floorId: 0, a: { x: -2.0, y: 0.35, z: 16.5 }, b: { x: -0.6, y: 0.35, z: 16.5 }, label: 'Front Hall' },
    { id: 'inn_slot_dining', floorId: 0, a: { x: -17.0, y: 0.35, z: 4.5 }, b: { x: -15.6, y: 0.35, z: 4.5 }, label: 'Dining Hall' },
    { id: 'inn_slot_garden', floorId: 0, a: { x: -2.0, y: 0.50, z: -30.5 }, b: { x: -0.6, y: 0.50, z: -30.5 }, label: 'Herb Garden' },
    { id: 'inn_slot_gallery_f1', floorId: 1, a: { x: -2.0, y: 4.50, z: 9.2 }, b: { x: -0.6, y: 4.50, z: 9.2 }, label: 'Floor 2 Gallery' },
  ];
  for (let i = 0; i < slots.length; i++) {
    navGrid.markSocialSlot(slots[i].a.x, slots[i].a.z, slots[i].floorId);
    navGrid.markSocialSlot(slots[i].b.x, slots[i].b.z, slots[i].floorId);
  }
  return slots;
}

function createCompoundCorridorsAndAnchors() {
  const corridors = [
    {
      id: 'inn_corridor_courtyard',
      loop: true,
      waypoints: [
        { x: -7.5, y: 0.0, z: 7.5, floorId: 0, anchor: true, pauseMin: 3.5, pauseMax: 6.5 },
        { x: 7.5, y: 0.0, z: 7.5, floorId: 0, anchor: true, pauseMin: 3.5, pauseMax: 6.5 },
        { x: 7.5, y: 0.0, z: -7.5, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 7.0 },
        { x: -7.5, y: 0.0, z: -7.5, floorId: 0, anchor: true, pauseMin: 3.5, pauseMax: 6.5 },
      ],
    },
    {
      id: 'inn_corridor_hall_dining',
      loop: true,
      waypoints: [
        { x: -1.5, y: 0.35, z: 17.0, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 7.0 },
        { x: -8.0, y: 0.0, z: 8.5, floorId: 0, anchor: false },
        { x: -15.5, y: 0.35, z: 5.0, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 7.5 },
        { x: -14.5, y: 0.35, z: 8.0, floorId: 0, anchor: false },
        { x: 0.0, y: 0.15, z: 7.5, floorId: 0, anchor: true, pauseMin: 3.5, pauseMax: 6.5 },
      ],
    },
    {
      id: 'inn_corridor_f1_gallery',
      loop: true,
      waypoints: [
        { x: -9.5, y: 4.5, z: 9.2, floorId: 1, anchor: true, pauseMin: 4.0, pauseMax: 7.0 },
        { x: 9.5, y: 4.5, z: 9.2, floorId: 1, anchor: true, pauseMin: 4.0, pauseMax: 7.0 },
        { x: 9.5, y: 4.5, z: -9.5, floorId: 1, anchor: true, pauseMin: 4.0, pauseMax: 7.0 },
        { x: -9.5, y: 4.5, z: -9.5, floorId: 1, anchor: true, pauseMin: 4.0, pauseMax: 7.0 },
      ],
    },
  ];

  const microAnchors = [
    { id: 'inn_anchor_bridge', x: 0.0, y: 0.45, z: 0.0, floorId: 0, lookAt: { x: -4.0, z: 0.0 }, pauseMin: 4.0, pauseMax: 7.0 },
    { id: 'inn_anchor_counter', x: 5.5, y: 0.35, z: 16.5, floorId: 0, lookAt: { x: 7.5, z: 16.5 }, pauseMin: 4.0, pauseMax: 7.0 },
    { id: 'inn_anchor_dining_w', x: -22.5, y: 0.35, z: 5.0, floorId: 0, lookAt: { x: -28.0, z: 5.0 }, pauseMin: 4.5, pauseMax: 7.5 },
    { id: 'inn_anchor_garden', x: 0.0, y: 1.50, z: -41.5, floorId: 0, lookAt: { x: 0.0, z: -45.0 }, pauseMin: 4.0, pauseMax: 7.0 },
  ];

  return { corridors, microAnchors };
}

function buildInnNpcSpecs(corridors, builderStations) {
  const specs = [];

  // 4 Tier 1 Ambient Soul Guests
  const t1Models = ['R4', 'R4', 'A', 'YenChi'];
  for (let i = 0; i < t1Models.length; i++) {
    const corridor = corridors[i % corridors.length];
    const wpIdx = i % corridor.waypoints.length;
    const wp = corridor.waypoints[wpIdx];
    specs.push({
      id: `t1_inn_guest_${i + 1}`,
      tier: 1,
      role: 'crowd',
      modelKey: t1Models[i],
      castShadow: false,
      corridor,
      waypointIdx: wpIdx,
      navFloor: wp.floorId,
      position: { x: wp.x, y: wp.y, z: wp.z },
      socialCooldown: i * 2.5,
    });
  }

  // Tier 2 Functional Staff: Waiters, Chefs, Builder (compound-accurate stations), Apothecary Attendant
  const waiterStations = {
    courtyard: { x: 0.0, y: 0.0, z: 7.5, floorId: 0 },
    front_hall: { x: 4.5, y: 0.35, z: 16.5, floorId: 0 },
    kitchen: { x: -14.0, y: 0.10, z: -2.2, floorId: 0 },
    dining_hall: { x: -21.5, y: 0.35, z: 5.0, floorId: 0 },
  };
  const chefStations = {
    pantry: { x: -21.5, y: 0.10, z: -13.5, floorId: 0 },
    chop_table: { x: -21.0, y: 0.10, z: -5.5, floorId: 0 },
    mortar_table: { x: -18.5, y: 0.10, z: -5.5, floorId: 0 },
    cauldron: { x: -15.5, y: 0.10, z: -5.5, floorId: 0 },
  };
  const attendantStations = {
    front_hall: { x: -14.5, y: 0.20, z: -14.0, floorId: 0 },
    courtyard: { x: -2.5, y: 0.50, z: -30.5, floorId: 0 },
  };

  specs.push(
    {
      id: 't2_waiter_1',
      tier: 2,
      role: 'waiter',
      modelKey: 'A',
      castShadow: false,
      initialStepIndex: 2,
      navFloor: 0,
      stations: waiterStations,
      position: { x: -14.5, y: 0.35, z: 3.0 },
    },
    {
      id: 't2_waiter_2',
      tier: 2,
      role: 'vendor',
      modelKey: 'TaVan',
      castShadow: false,
      initialStepIndex: 0,
      navFloor: 0,
      facingYaw: -Math.PI * 0.5,
      workflow: [
        { state: 'TEND_STALL', clip: 'official_read_stamp_scroll', stationKey: 'ledger_desk', duration: 5.2, carryState: null, upperOverride: null },
        { state: 'STOCK_SHELF', clip: 'vendor_weigh_abacus', stationKey: 'abacus_desk', duration: 5.0, carryState: null, upperOverride: null },
        { state: 'GREET_GUEST', clip: 'bow_greet_polite', stationKey: 'counter_center', duration: 3.2, carryState: null, upperOverride: null },
        { state: 'HAGGLE_CHAT', clip: 'idle_look_around', stationKey: 'counter_center', duration: 4.2, carryState: null, upperOverride: null },
      ],
      stations: {
        ledger_desk: { x: 8.16, y: 0.35, z: 16.48, floorId: 0, facingYaw: -Math.PI * 0.5 },
        abacus_desk: { x: 8.18, y: 0.35, z: 17.24, floorId: 0, facingYaw: -Math.PI * 0.5 },
        counter_center: { x: 8.16, y: 0.35, z: 16.56, floorId: 0, facingYaw: -Math.PI * 0.5 },
        market_stall: { x: 8.16, y: 0.35, z: 16.56, floorId: 0, facingYaw: -Math.PI * 0.5 },
        stall_back: { x: 8.32, y: 0.35, z: 16.56, floorId: 0, facingYaw: -Math.PI * 0.5 },
      },
      position: { x: 8.16, y: 0.35, z: 16.48 },
    },
    {
      id: 't2_chef_1',
      tier: 2,
      role: 'chef',
      modelKey: 'C',
      castShadow: false,
      initialStepIndex: 3,
      navFloor: 0,
      stations: chefStations,
      position: { x: -15.5, y: 0.10, z: -5.5 },
    },
    {
      id: 't2_builder_1',
      tier: 2,
      role: 'builder',
      modelKey: 'D',
      castShadow: false,
      initialStepIndex: 0,
      navFloor: 0,
      stations: builderStations,
      position: { x: -16.5, y: 0.10, z: -21.0 },
    },
    {
      id: 't2_attendant_1',
      tier: 2,
      role: 'attendant',
      modelKey: 'YenChi',
      castShadow: false,
      initialStepIndex: 0,
      navFloor: 0,
      stations: attendantStations,
      position: { x: -14.5, y: 0.20, z: -14.0 },
    }
  );

  // Tier 3 Story Guests: ThoiHanh, HoHa (LieuNuong), KhuongNghi
  specs.push(
    {
      id: 't3_ThoiHanh',
      tier: 3,
      role: 'story',
      modelKey: 'ThoiHanh',
      castShadow: true,
      emotionState: 'calm',
      trustToPlayer: 68,
      knownFacts: ['fact_courier_seal', 'fact_midnight_watch'],
      navFloor: 0,
      position: { x: -23.0, y: 0.35, z: 8.2 },
      preferredSpots: [
        { id: 'th_dining', position: { x: -23.0, y: 0.35, z: 8.2 }, floorId: 0, waitSpot: { x: -20.5, y: 0.35, z: 7.5, floorId: 0 }, state: 'DINING', clipName: 'official_read_stamp_scroll' },
        { id: 'th_courtyard', position: { x: -7.5, y: 0.0, z: 7.5 }, floorId: 0, waitSpot: { x: -5.0, y: 0.0, z: 7.5, floorId: 0 }, state: 'IDLE_ROAM', clipName: 'idle_look_around' },
      ],
    },
    {
      id: 't3_LieuNuong',
      tier: 3,
      role: 'story',
      modelKey: 'HoHa',
      castShadow: true,
      emotionState: 'wistful',
      trustToPlayer: 54,
      knownFacts: ['fact_river_lantern', 'fact_silver_hairpin'],
      navFloor: 0,
      position: { x: -23.2, y: 0.35, z: 5.0 },
      preferredSpots: [
        { id: 'ln_window', position: { x: -23.2, y: 0.35, z: 5.0 }, floorId: 0, waitSpot: { x: -20.5, y: 0.35, z: 5.0, floorId: 0 }, state: 'DINING', clipName: 'idle_look_around' },
        { id: 'ln_upper', position: { x: -23.5, y: 4.5, z: -9.5 }, floorId: 1, waitSpot: { x: -20.0, y: 4.5, z: -9.5, floorId: 1 }, state: 'IDLE_ROAM', clipName: 'talk_sad_hesitate' },
      ],
    },
    {
      id: 't3_KhuongNghi',
      tier: 3,
      role: 'story',
      modelKey: 'KhuongNghi',
      castShadow: true,
      emotionState: 'anxious',
      trustToPlayer: 42,
      knownFacts: ['fact_lantern_omen'],
      navFloor: 1,
      position: { x: 16.5, y: 4.5, z: -10.5 },
      preferredSpots: [
        { id: 'kn_gallery', position: { x: 16.5, y: 4.5, z: -10.5 }, floorId: 1, waitSpot: { x: 14.0, y: 4.5, z: -10.5, floorId: 1 }, state: 'IDLE_ROAM', clipName: 'idle_look_around' },
        { id: 'kn_front_hall', position: { x: -4.0, y: 0.35, z: 16.5 }, floorId: 0, waitSpot: { x: -2.0, y: 0.35, z: 16.5, floorId: 0 }, state: 'IDLE_ROAM', clipName: 'idle_shift_weight' },
      ],
    }
  );

  return specs;
}

export async function buildInnRegion({
  kernel = null,
  scope = null,
  assetRegistry = null,
  spawnPose = null,
  initialZoneId = 'inn_front_hall',
} = {}) {
  const registry = assetRegistry || kernel?.assetRegistry || new AssetRegistry();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070a12);
  scene.fog = new THREE.FogExp2(0x090e18, 0.0080);

  let innSkyDome = null;
  if (typeof Image !== 'undefined' && typeof window !== 'undefined') {
    const innSkyTex = new THREE.TextureLoader().load('./assets/textures/art/sky_inn_abyss_panorama.webp');
    innSkyTex.colorSpace = THREE.SRGBColorSpace;
    innSkyTex.wrapS = THREE.RepeatWrapping;
    innSkyTex.wrapT = THREE.ClampToEdgeWrapping;
    scope?.trackTexture?.(innSkyTex);

    const innSkyGeo = new THREE.CylinderGeometry(185, 185, 92, 40, 1, true);
    scope?.trackGeometry?.(innSkyGeo);
    const innSkyMat = new THREE.MeshBasicMaterial({
      map: innSkyTex,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      color: 0x9aa4b4,
    });
    scope?.trackMaterial?.(innSkyMat);
    innSkyDome = new THREE.Mesh(innSkyGeo, innSkyMat);
    innSkyDome.name = 'Inn_AbyssSkyPanorama';
    innSkyDome.position.set(0, 24.0, -8.0);
    scene.add(innSkyDome);
  }

  // Cool nocturnal indigo shadow base + moonlit slate sky vs warm cedar ground bounce
  const ambientLight = new THREE.AmbientLight(0x324360, 0.56);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0x93afd8, 0x6c462c, 1.04);
  scene.add(hemiLight);

  // Single DirectionalLight shadow map (<= 1024x1024) per M1 hardware budget: cool silver moonlight on curved roofs
  const dirLight = new THREE.DirectionalLight(0xc4d8f4, 1.18);
  dirLight.position.set(-20, 30, 20);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 96;
  dirLight.shadow.camera.left = -36;
  dirLight.shadow.camera.right = 36;
  dirLight.shadow.camera.top = 36;
  dirLight.shadow.camera.bottom = -42;
  scene.add(dirLight);

  // Warm amber-orange lantern pools & hearth glow contrasting cool night indigo (no castShadow)
  const courtyardWarmLight = new THREE.PointLight(0xffa144, 3.3, 28, 1.35);
  courtyardWarmLight.position.set(1.5, 3.8, 5.8);
  courtyardWarmLight.castShadow = false;
  scene.add(courtyardWarmLight);

  const peachTreeLanternLight = new THREE.PointLight(0xff9c4a, 3.4, 26, 1.35);
  peachTreeLanternLight.position.set(-4.6, 3.9, -4.4);
  peachTreeLanternLight.castShadow = false;
  scene.add(peachTreeLanternLight);

  // Focal 3-Layer Lighting in ZONE 01 (Tien Duong):
  // 1) Warm Tea & Lantern Key positioned IN FRONT of Manh Ba, Ninh, & Ta Van faces (y=2.24m)
  // 2) Warm Counter & Ceiling Canopy Bounce illuminating Ta Van's desk + exposed timber rafters
  // 3) Cool Moonlit Threshold Fill & Courtyard Celadon Rim preserving atmospheric shadow contrast
  const receptionAmberKey = new THREE.PointLight(0xffba6e, 4.25, 16.5, 1.32);
  receptionAmberKey.position.set(4.85, 2.24, 16.15);
  receptionAmberKey.castShadow = false;
  scene.add(receptionAmberKey);

  const counterCanopyBounce = new THREE.PointLight(0xeca152, 2.25, 15.5, 1.28);
  counterCanopyBounce.position.set(6.85, 3.32, 16.55);
  counterCanopyBounce.castShadow = false;
  scene.add(counterCanopyBounce);

  const thresholdMoonFill = new THREE.PointLight(0x84b2d8, 2.75, 20.5, 1.22);
  thresholdMoonFill.position.set(-0.8, 2.78, 20.8);
  thresholdMoonFill.castShadow = false;
  scene.add(thresholdMoonFill);

  const frontHallBounceFill = new THREE.PointLight(0x7ea6c0, 2.10, 19.5, 1.22);
  frontHallBounceFill.position.set(1.2, 2.52, 12.6);
  frontHallBounceFill.castShadow = false;
  scene.add(frontHallBounceFill);

  const westVerandaLanternLight = new THREE.PointLight(0xff983e, 3.2, 28, 1.35);
  westVerandaLanternLight.position.set(-22.5, 4.8, -3.5);
  westVerandaLanternLight.castShadow = false;
  scene.add(westVerandaLanternLight);

  const kitchenHearthLight = new THREE.PointLight(0xff8433, 3.4, 15, 1.3);
  kitchenHearthLight.position.set(-15.5, 1.72, -3.65);
  kitchenHearthLight.castShadow = false;
  scene.add(kitchenHearthLight);

  const kitchenWorkbenchFill = new THREE.PointLight(0xffc985, 2.8, 18, 1.3);
  kitchenWorkbenchFill.position.set(-17.1, 2.65, -4.85);
  kitchenWorkbenchFill.castShadow = false;
  scene.add(kitchenWorkbenchFill);

  const gardenSpiritLight = new THREE.PointLight(0x88ebda, 2.1, 38, 1.3);
  gardenSpiritLight.position.set(0, 6.5, -45.0);
  gardenSpiritLight.castShadow = false;
  scene.add(gardenSpiritLight);

  const compound = new TamSinhQuanCompound({ scope, stage: 1 });
  const built = compound.build(scene);

  // Place sculpted Craft QQ dark-walnut waterside & garden pavilions (`inn_courtyard_pavilion.glb`, 1 draw call, 0 zone AABB/NavGrid collision)
  try {
    const pavGltf = await registry.loadGLTF('./assets/props/inn_courtyard_pavilion.glb', { scope, lruEligible: false });
    let pavSrc = null;
    pavGltf?.scene?.traverse?.((n) => {
      if (n.isMesh && !pavSrc) pavSrc = n;
    });
    if (pavSrc && pavSrc.geometry) {
      const pavGeo = pavSrc.geometry.clone();
      pavGeo.computeBoundingBox();
      const minY = pavGeo.boundingBox ? pavGeo.boundingBox.min.y : -0.499;
      pavGeo.translate(0, -minY, 0);
      pavGeo.computeVertexNormals();
      scope?.trackGeometry?.(pavGeo);

      const pavMat = pavSrc.material ? pavSrc.material.clone() : null;
      if (pavMat) {
        pavMat.color = new THREE.Color(0xb8a896);
        pavMat.roughness = 0.78;
        pavMat.metalness = 0.08;
        scope?.trackMaterial?.(pavMat);
      }

      const dummy = new THREE.Object3D();
      const riverPlacements = [
        { x: -31.2, y: -0.45, z: 5.0, rotY: Math.PI * 0.5, s: 6.2 },
        { x: -31.2, y: -0.45, z: -11.2, rotY: Math.PI * 0.5, s: 5.8 },
      ];
      const gardenPlacements = [
        { x: 16.5, y: 0.48, z: -35.5, rotY: -Math.PI * 0.25, s: 6.0 },
        { x: -16.5, y: 1.48, z: -48.5, rotY: Math.PI * 0.25, s: 6.0 },
      ];
      const buildZonePavInst = (list, name, targetParent) => {
        const inst = new THREE.InstancedMesh(pavGeo, pavMat || new THREE.MeshStandardMaterial(), list.length);
        inst.name = name;
        inst.castShadow = false;
        inst.receiveShadow = true;
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(0, p.rotY, 0);
          dummy.scale.setScalar(p.s);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
        (targetParent || scene).add(inst);
      };
      buildZonePavInst(riverPlacements, 'Inn_SculptedWatersidePavilions', built.zoneGroups.get('river_backdrop'));
      buildZonePavInst(gardenPlacements, 'Inn_SculptedGardenPavilions', built.zoneGroups.get('inn_herb_garden'));
    }
  } catch {
    // Fallback gracefully if prop is absent in lightweight unit environments
  }

  // Freeze static architectural matrices after world transforms are valid (keeps animated VFX rigs dynamic)
  {
    scene.updateMatrixWorld(true);
    const dynamicArchExcluded = new Set();
    if (compound._peachTreeRig?.petalInst) dynamicArchExcluded.add(compound._peachTreeRig.petalInst);
    if (compound._willowRig?.frondInst) dynamicArchExcluded.add(compound._willowRig.frondInst);
    if (compound._kitchenRig?.steamInst) dynamicArchExcluded.add(compound._kitchenRig.steamInst);
    if (compound._frontHallTeaSteam) dynamicArchExcluded.add(compound._frontHallTeaSteam);
    if (compound._riverLanternMesh) dynamicArchExcluded.add(compound._riverLanternMesh);

    const freezeStaticSubtree = (rootObj) => {
      if (!rootObj || typeof rootObj.traverse !== 'function') return;
      rootObj.traverse((obj) => {
        if (dynamicArchExcluded.has(obj) || obj.isBone || obj.isSkinnedMesh) return;
        obj.updateMatrix();
        obj.matrixAutoUpdate = false;
      });
    };
    freezeStaticSubtree(built.root);
    if (innSkyDome) freezeStaticSubtree(innSkyDome);
  }

  const portalCuller = new ZonePortalCuller({
    zoneGroups: built.zoneGroups,
    camera: kernel?.cameraDirector?.activeCamera || null,
  });

  const eventBus = kernel?.eventBus || null;
  const saveStore = kernel?.saveStore || null;

  const sharedSim =
    kernel?.sharedInnSimulation && typeof kernel.sharedInnSimulation.saveToStore === 'function'
      ? kernel.sharedInnSimulation
      : null;
  const innSimulation = sharedSim || new InnSimulation({ saveStore, eventBus });
  if (sharedSim) {
    innSimulation.saveStore = saveStore || innSimulation.saveStore;
    innSimulation.eventBus = eventBus || innSimulation.eventBus;
  }
  if (kernel) {
    kernel.sharedInnSimulation = innSimulation;
  }
  const validator = new PlacementValidator({ cellSize: 0.5, agentRadius: 0.28 });
  const commandStack = new CommandStack({ maxSteps: 30 });
  const renderer = kernel?.getRenderer?.() || kernel?.renderer || null;
  if (renderer?.shadowMap) {
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
  }
  const offscreenBaker = new OffscreenBaker({ renderer, size: 256, height: 192 });

  // Pipeline shared animation bundles and character GLTFs concurrently; AssetRegistry caps maxConcurrent=3
  const charKeys = Object.keys(CHAR_URLS);
  const [animBundles, charLoaded] = await Promise.all([
    Promise.all(ANIM_BUNDLE_URLS.map((url) => registry.loadGLTF(url, { scope, lruEligible: false }))),
    Promise.all(charKeys.map((k) => registry.loadGLTF(CHAR_URLS[k], { scope, lruEligible: false }))),
  ]);
  const charGltfByKey = new Map();
  for (let i = 0; i < charKeys.length; i++) {
    charGltfByKey.set(charKeys[i], charLoaded[i]);
  }

  // Clone helper before normalization so shared gltf.scene stays pristine
  const sharedMapper = new BoneTrackMapper();
  const socialSlots = createCompoundSocialSlots(built.navGrid);
  const { corridors, microAnchors } = createCompoundCorridorsAndAnchors();
  const specs = buildInnNpcSpecs(corridors, built.builderStations);

  // Runtime non-destructive PBR tuner for non-IBL scenes (scene.environment === null):
  // Tripo3D character GLBs export metalness=1.0 with ORM maps that crush skin/fabric diffuse albedo into black chrome without IBL.
  // Clamping runtime material clones keeps source .glb files 100% untouched while restoring readable faces, hands, and cloth folds.
  const tuneCharacterMaterialsForNoIbl = (charRoot, { isHero = false } = {}) => {
    if (!charRoot || typeof charRoot.traverse !== 'function') return;
    const clonedBySrc = new Map();
    charRoot.traverse((node) => {
      if (!(node.isMesh || node.isSkinnedMesh) || !node.material) return;
      const adaptOne = (srcMat) => {
        if (!srcMat) return srcMat;
        if (clonedBySrc.has(srcMat)) return clonedBySrc.get(srcMat);
        const m = srcMat.clone();
        const isJadeAccent = Boolean(m.emissive && m.emissive.getHex() > 0x050505);
        if (isJadeAccent) {
          m.metalness = Math.min(Number.isFinite(m.metalness) ? m.metalness : 0.15, 0.18);
          m.roughness = Math.max(0.32, Number.isFinite(m.roughness) ? m.roughness : 0.36);
        } else if (m.map) {
          m.metalness = Math.min(Number.isFinite(m.metalness) ? m.metalness : 0.06, 0.06);
          const baseRough = Number.isFinite(m.roughness) ? m.roughness : 0.85;
          m.roughness = Math.max(0.76, Math.min(0.92, baseRough * 0.88));
          if (isHero && m.emissive) {
            m.emissive = new THREE.Color(0x16110e);
            m.emissiveIntensity = 0.08;
          }
        } else {
          m.metalness = Math.min(Number.isFinite(m.metalness) ? m.metalness : 0.04, 0.04);
          m.roughness = 0.90;
          if (m.color) {
            const luma = 0.2126 * m.color.r + 0.7152 * m.color.g + 0.0722 * m.color.b;
            if (luma > 0.48) {
              m.color = m.color.clone().multiplyScalar(0.83);
            }
          }
        }
        m.needsUpdate = true;
        scope?.trackMaterial?.(m);
        clonedBySrc.set(srcMat, m);
        return m;
      };
      node.material = Array.isArray(node.material)
        ? node.material.map(adaptOne)
        : adaptOne(node.material);
    });
  };

  // Build real GLTF player rig (cloned from B) with AnimationController + TwoBoneIK + SpringBoneSolver
  const playerModelRaw = cloneSkinnedHierarchy(charGltfByKey.get('B').scene);
  const playerRigRoot = normalizeCharacterRig(playerModelRaw, { targetHeight: 1.68 });
  tuneCharacterMaterialsForNoIbl(playerRigRoot, { isHero: true });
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
    armRelaxRad: 0.185,
  });
  for (let b = 0; b < animBundles.length; b++) {
    playerAnimController.registerClipBundle(animBundles[b].animations, animBundles[b].scene);
  }
  playerAnimController.playBase('idle_breathe', { fadeSec: 0, loop: true });

  const playerAnchor = new THREE.Group();
  playerAnchor.name = 'PlayerAnchor';
  playerAnchor.add(playerRigRoot);

  // Carried celadon broth bowl mesh attached to player scene, locked between hands via computeDishPoint
  const carriedBowlMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.09, 0.12, 12),
    new THREE.MeshStandardMaterial({ color: 0x4da69b, emissive: 0x1d5e54, emissiveIntensity: 0.35, roughness: 0.2 })
  );
  carriedBowlMesh.visible = false;
  scene.add(carriedBowlMesh);

  const isSealedDoorUnlocked = () =>
    Boolean(kernel?.narrativeDirector?.quarantineState?.sealedDoorUnlocked === true);
  const safeInitialZoneId =
    initialZoneId === 'inn_sealed_room' && !isSealedDoorUnlocked()
      ? 'inn_front_hall'
      : initialZoneId;

  const defaultAnchor = INN_ZONE_SPEC_MAP[safeInitialZoneId]?.safeAnchor || [0.0, 0.35, 18.5, 3.14];
  const initX = spawnPose?.x ?? defaultAnchor[0];
  const initY = spawnPose?.y ?? defaultAnchor[1];
  const initZ = spawnPose?.z ?? defaultAnchor[2];
  const initYaw = spawnPose?.yaw ?? defaultAnchor[3] ?? Math.PI;
  playerAnchor.position.set(initX, initY, initZ);
  playerAnchor.rotation.y = initYaw;
  scene.add(playerAnchor);

  // Build NPCs via cloneSkinnedHierarchy BEFORE normalizeCharacterRig
  const socialDirector = new SocialDirector({
    tickInterval: 2.4,
    cooldownSeconds: 20.0,
    yieldDistance: 1.1,
    yieldCooldownSeconds: 8.0,
    maxActiveSessions: 4,
  });
  const npcDirector = new NPCDirector({
    kernel,
    navGrid: built.navGrid,
    socialDirector,
    minSeparation: 0.78,
    cellSize: 1.5,
  });

  const wiredAgents = [];
  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const gltf = charGltfByKey.get(spec.modelKey);
    const cloned = cloneSkinnedHierarchy(gltf.scene);
    const normalizedRoot = normalizeCharacterRig(cloned, { targetHeight: 1.68 });
    tuneCharacterMaterialsForNoIbl(normalizedRoot, { isHero: spec.modelKey === 'TaVan' || spec.tier === 3 });
    normalizedRoot.traverse((node) => {
      if (node.isMesh || node.isSkinnedMesh) {
        node.frustumCulled = false;
        node.castShadow = Boolean(spec.castShadow);
        node.receiveShadow = true;
      }
    });
    scene.add(normalizedRoot);

    const profile = sharedMapper.extractRigProfile(normalizedRoot);
    const ik = new TwoBoneIK(normalizedRoot, profile.bonesByName);
    const springSolver = new SpringBoneSolver(normalizedRoot, {
      hairPreset: spec.modelKey === 'HoHa' ? 'baiwuchang_hair' : 'heiwuchang_hair',
    });
    const facial = new FacialController({
      root: normalizedRoot,
      headBone: profile.bonesByName.head || null,
      jawBone: profile.bonesByName.jaw || null,
      noBlink: spec.modelKey === 'HoHa',
    });
    const animController = new AnimationController({
      root: normalizedRoot,
      profile,
      mapper: sharedMapper,
      ik,
      springSolver,
      facial,
      armRelaxRad: 0.16,
    });
    for (let b = 0; b < animBundles.length; b++) {
      animController.registerClipBundle(animBundles[b].animations, animBundles[b].scene);
    }

    wiredAgents.push({
      ...spec,
      root: normalizedRoot,
      animController,
      facial,
      ik,
      springSolver,
    });
  }

  npcDirector.spawnRoster({
    corridors,
    microAnchors,
    socialSlots,
    agents: wiredAgents,
  });

  // ==========================================================================
  // PHASE 1 P0 PHYSICAL HERO CHARACTERS IN ZONE 01 (TIEN DUONG):
  // 1. Manh Ba (meng_po_v3.glb) presiding beside the Front Hall Celadon Tea Table
  // 2. Ninh Thien Hanh (Case14.glb - male travelling scholar with wooden book-pack, 0 duplicates in 11_inn) at (4.75, 0.35, 17.08)
  // ==========================================================================
  const frontHallGrp = built.zoneGroups.get('inn_front_hall') || scene;
  const buildStationaryHeroNpc = ({ id, modelKey, preserveScale = false, targetHeight = 1.72, pos, yaw, expression = 'gentle' }) => {
    const srcGltf = charGltfByKey.get(modelKey);
    if (!srcGltf?.scene) return null;
    const cloned = cloneSkinnedHierarchy(srcGltf.scene);
    const root = normalizeCharacterRig(cloned, preserveScale ? { preserveScale: true } : { targetHeight });
    tuneCharacterMaterialsForNoIbl(root, { isHero: true });
    root.name = id;
    root.traverse((node) => {
      if (node.isMesh || node.isSkinnedMesh) {
        node.frustumCulled = false;
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });
    root.position.set(pos[0], pos[1], pos[2]);
    root.rotation.y = yaw;
    frontHallGrp.add(root);

    const profile = sharedMapper.extractRigProfile(root);
    const ik = new TwoBoneIK(root, profile.bonesByName);
    const springSolver = new SpringBoneSolver(root, { hairPreset: 'heiwuchang_hair' });
    const facial = new FacialController({
      root,
      headBone: profile.bonesByName.head || null,
      jawBone: profile.bonesByName.jaw || null,
    });
    facial.setExpression(expression, 0.8);
    const animController = new AnimationController({
      root,
      profile,
      mapper: sharedMapper,
      ik,
      springSolver,
      facial,
      armRelaxRad: 0.185,
    });
    for (let b = 0; b < animBundles.length; b++) {
      animController.registerClipBundle(animBundles[b].animations, animBundles[b].scene);
    }
    animController.playBase('idle_breathe', { fadeSec: 0, loop: true });
    animController.update(0.033, { distanceToCamera: 3.0, inFrustum: true });
    return { id, modelKey, root, profile, animController, facial, springSolver };
  };

  const mengPoActor = buildStationaryHeroNpc({
    id: 'HeroNPC_MengPoV3',
    modelKey: 'MengPoV3',
    preserveScale: true,
    pos: [5.78, 0.35, 14.86],
    yaw: -0.60,
    expression: 'gentle',
  });

  const ninhScholarActor = buildStationaryHeroNpc({
    id: 'HeroNPC_NinhThienHanh',
    modelKey: 'Case14',
    preserveScale: false,
    targetHeight: 1.72,
    pos: [4.68, 0.35, 17.08],
    yaw: -0.66,
    expression: 'calm',
  });

  const constructionManager = new ConstructionManager({
    scene,
    compound,
    innSimulation,
    npcDirector,
    navGrid: built.navGrid,
    scope,
    eventBus,
    builderStations: built.builderStations,
  });

  const renovationController = new RenovationController({
    kernel,
    compound,
    innSimulation,
    constructionManager,
    validator,
    commandStack,
    offscreenBaker,
    saveStore,
  });

  const regionObj = {
    regionId: initialZoneId === 'inn_herb_garden' ? 'reg_11b_herbgarden' : 'reg_11_inn',
    scene,
    scope,
    compound,
    portalCuller,
    navGrid: built.navGrid,
    npcDirector,
    socialDirector,
    innSimulation,
    validator,
    commandStack,
    constructionManager,
    offscreenBaker,
    renovationController,
    cookingController: null,
    gardeningController: null,
    playerAnchor,
    playerAnimController,
    mengPoActor,
    ninhScholarActor,
    colliders: built.cameraColliders,
    cameraColliders: built.cameraColliders,
    occludableMeshes: built.occludableMeshes,
    interactables: built.interactables,
    isCarrying: false,
    carriedDish: null,
    update: null,
    fixedUpdate: null,
    dispose: null,
  };

  const playerControl = {
    setCarry(carrying, dishResult = null) {
      regionObj.isCarrying = Boolean(carrying);
      regionObj.carriedDish = dishResult || null;
      if (carrying) {
        playerAnimController.setCarryState({ mode: 'tray', weight: 1.0, dishBias: 0.03 });
        playerAnimController.setUpperBodyOverride('carry_tray_upper', { weight: 1.0, fadeSec: 0.18, loop: true });
      } else {
        playerAnimController.setCarryState(null);
        playerAnimController.clearUpperBodyOverride(0.18);
      }
      carriedBowlMesh.visible = Boolean(carrying);
    },
    getCarry() {
      return {
        isCarrying: regionObj.isCarrying,
        dish: regionObj.carriedDish,
      };
    },
  };

  const cookingController = new CookingController({
    kernel,
    innSimulation,
    cookingStations: built.cookingStations,
    playerControl,
    eventBus,
  });

  const gardeningController = new GardeningController({
    kernel,
    innSimulation,
    gardenPlots: built.gardenPlots,
    saveStore,
    eventBus,
  });

  regionObj.cookingController = cookingController;
  regionObj.gardeningController = gardeningController;
  regionObj.portalCuller = portalCuller;

  const storyProps = attachInnStoryProps({
    scene,
    scope,
    kernel,
    stripedCatGltf: charGltfByKey.get('StripedCat') || null,
    npcDirector,
  });
  for (const stObj of storyProps.interactables) {
    built.interactables.push(stObj);
  }
  regionObj.storyProps = storyProps;

  const restBedAnchor = new THREE.Object3D();
  restBedAnchor.name = 'InnInteract_PlayerBedRest';
  restBedAnchor.position.set(20.0, 4.50, -10.5);
  restBedAnchor.userData.interactable = {
    id: 'inn_player_bed_rest',
    labelKey: 'gp.prompt.rest_tinh_that',
    label: 'Nghỉ ngơi tại Tĩnh Thất (Kết sổ sang sáng mai)',
    primaryAction: 'rest_tinh_that',
    zoneId: 'inn_player_room',
    radius: 3.5,
    priority: 4,
    anchorOffset: new THREE.Vector3(0, 0.9, 0),
  };
  (built.zoneGroups.get('inn_player_room') || scene).add(restBedAnchor);
  built.interactables.push(restBedAnchor);

  // Hydrate persisted V3 state on entry (avoid redundant localStorage writes/reads on fresh boot)
  try {
    const savedState = saveStore?.read?.('auto');
    innSimulation.attachConstructionManager?.(constructionManager);
    if (savedState) {
      innSimulation.hydrateFromSave?.(savedState);
      constructionManager.hydrateState?.(innSimulation.exportSaveSlice?.());
      kernel?.narrativeDirector?.hydrateFromSaveStore?.('auto');
      renovationController.loadLayout?.('auto');
      gardeningController.loadPlots?.('auto');
    }
    cookingController.syncTargetOrderFromInnSimulation?.({ emit: false });
    if (innSimulation.compoundStage > 1) {
      compound.setStage(innSimulation.compoundStage);
    }
  } catch {
    // Graceful fallback when storage is empty or unavailable
  }

  if (scope) {
    scope.trackObject3D(scene);
  }

  // Player floor & movement tracking across fixedUpdate ticks
  let _prevPlayerX = initX;
  let _prevPlayerZ = initZ;
  let _playerFloorId = INN_ZONE_SPEC_MAP[safeInitialZoneId]?.floorLevel ?? 0;
  if (_playerFloorId === -1 && !isSealedDoorUnlocked()) {
    _playerFloorId = 0;
  }
  let _lastPlayerSlope = 0;
  let _playerMovingClip = 'idle_breathe';
  let _stairCooldown = 0;
  let worldMinutes = 540; // 09:00
  let _morningSettlementArmed = false;

  const flushInnPersistence = () => {
    try {
      innSimulation.saveToStore?.('auto');
      gardeningController.savePlots?.('auto');
      renovationController.saveLayout?.('auto');
      kernel?.narrativeDirector?.persistToSaveStore?.('auto');
    } catch {
      // Ignore persistence errors in restricted environments
    }
  };

  const _clampOut = { x: initX, z: initZ };
  const _sampleOut = { y: initY, slope: 0, onStair: false, floorId: _playerFloorId };

  const toggleContext = (contextId, payload = null) => {
    const router = kernel?.uiRouter;
    if (!router) return;
    const topId = router.getCurrentContext?.()?.id || null;
    if (topId === contextId) {
      router.pop?.().catch(() => {});
    } else if (!topId || topId === UI_CONTEXT_IDS.EXPLORATION_HUD) {
      router.push?.(contextId, payload).catch(() => {});
    } else {
      router.replace?.(contextId, payload).catch(() => {});
    }
  };

  // Resolve interactable prompt labels via I18nManager (init + locale changes)
  let _lastResolvedLocale = null;
  const resolveInteractableLabels = () => {
    const i18n = kernel?.i18n;
    if (!i18n || typeof i18n.t !== 'function') return;
    _lastResolvedLocale = i18n.locale || null;
    const list = built.interactables || [];
    for (let i = 0; i < list.length; i++) {
      const meta = list[i]?.userData?.interactable;
      if (!meta) continue;
      if (meta.labelKey) {
        meta.label = i18n.t(meta.labelKey, meta.label || meta.labelKey);
      }
      if (meta.secondaryLabelKey) {
        meta.secondaryLabel = i18n.t(meta.secondaryLabelKey, meta.secondaryLabel || meta.secondaryLabelKey);
      }
    }
    const riverMeta = built.riverTableTarget?.interactable?.userData?.interactable;
    if (riverMeta) {
      if (riverMeta.labelKey) {
        riverMeta.label = i18n.t(riverMeta.labelKey, riverMeta.label || riverMeta.labelKey);
      }
      if (riverMeta.secondaryLabelKey) {
        riverMeta.secondaryLabel = i18n.t(riverMeta.secondaryLabelKey, riverMeta.secondaryLabel || riverMeta.secondaryLabelKey);
      }
    }
  };
  resolveInteractableLabels();

  // EventBus subscriptions (RenovationController._bindEventBus owns rotate/undo/redo/delete & ui:renovation-*)
  let _switchingCorridor = false;
  let _path06Armed = initZ < 39.5;
  const triggerPath06ToWangchuan = () => {
    if (_switchingCorridor) return false;
    _switchingCorridor = true;
    flushInnPersistence();
    saveStore?.recordCorridorTraversal?.('PATH_06', 'reg_06_wangchuan', { slot: 'auto' });
    eventBus?.emit?.('corridor:traversed', {
      corridorId: 'PATH_06',
      fromRegionId: regionObj.regionId,
      toRegionId: 'reg_06_wangchuan',
    });
    if (kernel?.regionStreamer) {
      kernel.regionStreamer
        .switchTo('reg_06_wangchuan', INTER_REGION_PATHWAYS.PATH_06.spawnInWangchuan)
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
      eventBus.on('interaction:trigger', (payload) => {
        if (!payload) return;
        const { actionId, targetId } = payload;

        if (actionId === 'traverse_corridor_path_06_to_wangchuan') {
          triggerPath06ToWangchuan();
          return;
        }
        if (actionId === 'open_cooking_station') {
          const stationMap = {
            station_cutting_board: 'cutting_board',
            station_mortar_pestle: 'mortar_pestle',
            station_cauldron: 'cauldron',
            station_ladle_bowls: 'ladle_bowls',
          };
          const stationId = stationMap[targetId] || 'cauldron';
          cookingController.syncTargetOrderFromInnSimulation?.();
          kernel?.narrativeDirector?.syncCookingTargetOrder?.();
          cookingController.selectStation(stationId);
          const camCfg = built.cookingStations[stationId]?.stationCamera;
          toggleContext(UI_CONTEXT_IDS.TACTILE_COOKING_UI, {
            state: cookingController.getState(),
            cameraOptions: camCfg ? { stationPos: camCfg.pos, lookAt: camCfg.lookAt, duration: 0.35 } : undefined,
          });
        } else if (actionId === 'rest_tinh_that') {
          const zoneAtPlayer = portalCuller.findZoneAt?.(playerAnchor.position);
          const distXZ = Math.hypot(playerAnchor.position.x - 20.0, playerAnchor.position.z - (-10.5));
          if (zoneAtPlayer !== 'inn_player_room' || distXZ > 3.5) {
            const mono = kernel?.narrativeDirector?.innerMonologue;
            if (mono) {
              mono.activeCaption = {
                triggerId: 'rest_too_far',
                textKey: 'sys.rest.too_far',
                staticUntilChoice: false,
                expiresAtSec: (mono.nowSec || 0) + 4.0,
              };
            }
            eventBus.emit('inn:rest-blocked', { reason: 'TOO_FAR', zoneId: zoneAtPlayer, distXZ });
            eventBus.emit('monologue:spoken', {
              triggerId: 'rest_too_far',
              textKey: 'sys.rest.too_far',
              durationSec: 4.0,
            });
            return;
          }

          const summary = innSimulation.settleDay?.() || {
            day: (innSimulation.currentDay || 1) + 1,
            totalCoinCredited: 0,
          };
          gardeningController.advanceGrowth?.(24);
          constructionManager.advanceTime?.(480);
          worldMinutes = 420;
          _morningSettlementArmed = false;
          flushInnPersistence();

          const restPayload = {
            day: summary.day ?? innSimulation.currentDay,
            settledCoin: Number(summary.totalCoinCredited || 0),
            textKey: 'sys.rest.morning_summary',
            params: {
              day: summary.day ?? innSimulation.currentDay,
              coin: Number(summary.totalCoinCredited || 0),
            },
          };
          const mono = kernel?.narrativeDirector?.innerMonologue;
          if (mono) {
            mono.activeCaption = {
              triggerId: 'rest_morning_summary',
              textKey: 'sys.rest.morning_summary',
              params: restPayload.params,
              staticUntilChoice: false,
              expiresAtSec: (mono.nowSec || 0) + 5.2,
            };
          }
          eventBus.emit('inn:rest-completed', restPayload);
          eventBus.emit('monologue:spoken', {
            triggerId: 'rest_morning_summary',
            textKey: 'sys.rest.morning_summary',
            params: restPayload.params,
            durationSec: 5.2,
          });
        } else if (actionId === 'cook_chop') {
          cookingController.tapChop(0.9);
        } else if (actionId === 'cook_grind') {
          cookingController.holdMortar(1.0);
        } else if (actionId === 'cook_stir') {
          cookingController.stirCauldron(1.0, 0.65);
        } else if (actionId === 'ladle_soup') {
          cookingController.ladleToBowl();
        } else if (actionId === 'serve_table') {
          cookingController.serveAtTable(targetId || 'table_west_window_01');
        } else if (actionId === 'open_gardening') {
          if (targetId) gardeningController.setActivePlot(targetId);
          toggleContext(UI_CONTEXT_IDS.GARDENING_UI, {
            activeTool: gardeningController.selectedTool,
            plot: gardeningController.getPlot(targetId || gardeningController.activePlotId),
          });
        } else if (actionId === 'garden_quick_tool' && targetId) {
          gardeningController.useTool(gardeningController.selectedTool, targetId);
        } else if (actionId === 'harvest_spirit_herb' && targetId) {
          gardeningController.useTool('shears', targetId);
        } else if (actionId === 'open_renovation') {
          const activeZone = portalCuller.getStats().activeZoneId || 'inn_upper_room';
          toggleContext(UI_CONTEXT_IDS.RENOVATION_STUDIO, { zoneId: activeZone, innSimulation });
        } else if (actionId === 'open_tally') {
          const eco = innSimulation.economy || {};
          const i18nMgr = kernel?.i18n;
          const tr = (k, fb, params) => i18nMgr?.t?.(k, fb, params) || fb;
          const tallyTitle = tr('inn_welcome_counter', 'Quầy Tiếp Khách');
          const summaryPayload = {
            title: tallyTitle,
            lore: tr(
              'sys.tally.summary_line',
              `Tam Sinh Quán · Giai đoạn ${innSimulation.compoundStage} | Âm tiền: ${eco.underworldCoin ?? 0} | Công đức: ${eco.merit ?? 0} | Danh tiếng: ${innSimulation.reputationScore ?? 0}`,
              {
                stage: innSimulation.compoundStage,
                coin: eco.underworldCoin ?? 0,
                merit: eco.merit ?? 0,
                rep: innSimulation.reputationScore ?? 0,
              }
            ),
            steps: [
              tr(
                'sys.tally.step_capacity',
                `Sức chứa hiện tại: ${innSimulation.guestCapacity} vị khách | ${innSimulation.diningTableCount} bàn Thiện Đường.`,
                { cap: innSimulation.guestCapacity, tables: innSimulation.diningTableCount }
              ),
              tr('sys.tally.step_west_table', 'Bàn cửa sổ Vong Xuyên (Thiện Đường Tây): Chờ dâng Canh Liên Tâm cho Liễu Nương.'),
              tr('sys.tally.step_reno_hint', 'Ấn [F] tại Quầy Tiếp Khách để mở Chế độ Tu Sửa & Bài Trí 3D.'),
            ],
          };
          eventBus.emit('inn:tally-opened', summaryPayload);
          toggleContext(UI_CONTEXT_IDS.QUEST_JOURNAL, summaryPayload);
        }
      })
    );
  }

  regionObj.fixedUpdate = (dt) => {
    const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));
    if (_stairCooldown > 0) {
      _stairCooldown = Math.max(0, _stairCooldown - safeDt);
    }

    const sealedUnlocked = isSealedDoorUnlocked();
    if (_playerFloorId === -1 && !sealedUnlocked) {
      _playerFloorId = 0;
    }

    const px = playerAnchor.position.x;
    const pz = playerAnchor.position.z;

    // Stair-portal floor switching with endpoint/midpoint hysteresis (skip builder-only scaffold & sealed II.2.3 links)
    if (_stairCooldown <= 0) {
      for (let i = 0; i < built.navGrid.stairLinks.length; i++) {
        const link = built.navGrid.stairLinks[i];
        if (link.builderOnly || link.requiresActiveScaffold) continue;
        if (!sealedUnlocked && (link.sealedLocked || link.requiresSealedUnlock || link.floorA === -1 || link.floorB === -1)) {
          continue;
        }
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

    built.navGrid.clampToWalkable(px, pz, _playerFloorId, _prevPlayerX, _prevPlayerZ, _clampOut);
    built.navGrid.sampleHeightAndSlope(_clampOut.x, _clampOut.z, _playerFloorId, _sampleOut);
    if (_sampleOut.onStair) {
      const floorObj = built.navGrid.getFloor(_playerFloorId);
      const onPlayerStair = built.navGrid.stairLinks.some((lnk) => {
        if (lnk.builderOnly || lnk.requiresActiveScaffold) return false;
        if (!sealedUnlocked && (lnk.sealedLocked || lnk.requiresSealedUnlock || lnk.floorA === -1 || lnk.floorB === -1)) {
          return false;
        }
        if (lnk.floorA !== _playerFloorId && lnk.floorB !== _playerFloorId) return false;
        const abx = lnk.posB.x - lnk.posA.x;
        const abz = lnk.posB.z - lnk.posA.z;
        const lenSq = abx * abx + abz * abz;
        let t = 0;
        if (lenSq > 1e-8) {
          t = Math.max(0, Math.min(1, ((_clampOut.x - lnk.posA.x) * abx + (_clampOut.z - lnk.posA.z) * abz) / lenSq));
        }
        const dx = _clampOut.x - (lnk.posA.x + abx * t);
        const dz = _clampOut.z - (lnk.posA.z + abz * t);
        const hw = lnk.width * 0.55;
        return dx * dx + dz * dz <= hw * hw;
      });
      if (!onPlayerStair && floorObj) {
        const cell = built.navGrid.worldToGrid(_clampOut.x, _clampOut.z);
        const idx = cell.gz * built.navGrid.cols + cell.gx;
        _sampleOut.y = floorObj.heightGrid[idx];
        _sampleOut.slope = floorObj.slopeGrid[idx];
        _sampleOut.onStair = false;
      }
    }
    playerAnchor.position.set(_clampOut.x, _sampleOut.y, _clampOut.z);

    if (_clampOut.z < 39.2) {
      _path06Armed = true;
    }
    if (!_switchingCorridor && _path06Armed && _playerFloorId === 0 && _clampOut.z >= 41.0 && Math.abs(_clampOut.x) <= 2.5) {
      triggerPath06ToWangchuan();
    }

    const movedDist = Math.hypot(_clampOut.x - _prevPlayerX, _clampOut.z - _prevPlayerZ);
    const speedEst = safeDt > 0 ? movedDist / safeDt : 0;
    const nextClip = speedEst > 0.25 ? (regionObj.isCarrying ? 'walk_slow' : 'walk_normal') : 'idle_breathe';
    if (nextClip !== _playerMovingClip) {
      _playerMovingClip = nextClip;
      playerAnimController.playBase(nextClip, { fadeSec: 0.18, loop: true });
    }

    _lastPlayerSlope = _sampleOut.slope || 0;
    _prevPlayerX = _clampOut.x;
    _prevPlayerZ = _clampOut.z;
  };

  const _npcCullFrustum = new THREE.Frustum();
  const _npcCullProjMat = new THREE.Matrix4();
  const _npcCullSphere = new THREE.Sphere(new THREE.Vector3(), 2.55);
  const _playerHeadLook = new THREE.Vector3();
  const _forcedZoneIds = [];
  const _portalCullOpts = { forceAllVisible: false, forcedZoneIds: _forcedZoneIds, includeStats: false };
  const _storyPropsCtx = { frontHallVisible: true, playerPos: playerAnchor.position };
  const _npcUpdateCtx = { playerPos: playerAnchor.position, camera: null, worldMinutes: 0, regionId: regionObj.regionId };
  const _heroAnimCtx = { distanceToCamera: 0, inFrustum: true };
  const _playerAnimCtx = { distanceToCamera: 3.5, inFrustum: true, slope: 0 };
  const _warmupTargets = [...built.zoneGroups.values(), carriedBowlMesh];
  let _warmupIndex = 0;
  const _warmupClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100);
  const _warmupClipArr = [_warmupClipPlane];
  const _clipWarmupZones = [
    'inn_upper_room',
    'inn_courtyard',
    'river_backdrop',
    'inn_front_hall',
    'inn_dining_hall',
    'inn_kitchen',
    'inn_guest_room',
    'inn_herb_garden',
    'inn_mengpo_room',
  ]
    .map((id) => built.zoneGroups.get(id))
    .filter(Boolean);
  if (storyProps?.group) _clipWarmupZones.push(storyProps.group);
  if (playerAnchor) _clipWarmupZones.push(playerAnchor);
  let _clipWarmupIndex = 0;
  let _warmupTexQueue = null;
  let _warmupTexRetries = 0;
  let _shadowFrameIdx = 0;
  let _shadowDirty = true;
  if (eventBus && typeof eventBus.on === 'function') {
    unsubs.push(
      eventBus.on('inn:renovation-updated', () => {
        _shadowDirty = true;
      }),
      eventBus.on('inn:stage-changed', () => {
        _shadowDirty = true;
      })
    );
  }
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
  let _mengPoNightMode = null;
  const mpHallAnchor = storyProps.interactables.find((o) => o?.userData?.interactable?.id === 'story_p0_mengpo_front_hall') || null;
  const mengPoRoomGroup = built.zoneGroups.get('inn_mengpo_room') || null;

  regionObj.update = (dt) => {
    const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));
    const prevMinutes = worldMinutes;
    worldMinutes = (worldMinutes + safeDt * 0.5) % 1440;
    if (worldMinutes < prevMinutes) {
      _morningSettlementArmed = true;
    }
    if (_morningSettlementArmed && worldMinutes >= 360) {
      _morningSettlementArmed = false;
      innSimulation.settleDay?.();
    }

    const activeCamera = kernel?.cameraDirector?.activeCamera || null;

    // 1) Update ZonePortalCuller + room light intensities + roaming NPC visibility BEFORE storyProps & npcDirector
    // Keeping lights visible=true and modulating intensity avoids NUM_POINT_LIGHTS GLSL recompiles mid-route.
    const isRenovating = Boolean(
      renovationController.active ||
      kernel?.cameraDirector?.getState?.()?.rigId === CAMERA_RIGS.RENOVATION
    );
    const activeUiId = kernel?.uiRouter?.getCurrentContext?.()?.id || null;
    _forcedZoneIds.length = 0;
    if (isRenovating) {
      if (Array.isArray(regionObj.forcedZoneIds)) {
        for (const zid of regionObj.forcedZoneIds) _forcedZoneIds.push(zid);
      }
      _forcedZoneIds.push(renovationController.activeZoneId || 'inn_upper_room');
      _forcedZoneIds.push('inn_courtyard');
      _forcedZoneIds.push('river_backdrop');
    } else if (activeUiId === UI_CONTEXT_IDS.TACTILE_COOKING_UI) {
      _forcedZoneIds.push('inn_kitchen');
      _forcedZoneIds.push('inn_dining_hall');
    } else if (activeUiId === UI_CONTEXT_IDS.GARDENING_UI) {
      _forcedZoneIds.push('inn_herb_garden');
    }

    _portalCullOpts.forceAllVisible = Boolean(renovationController.forceAllVisible);
    portalCuller.update(playerAnchor.position, activeCamera, _portalCullOpts);

    const forceAll = _portalCullOpts.forceAllVisible || isRenovating;
    const frontHallVisible = forceAll || portalCuller.isZoneVisible('inn_front_hall') || portalCuller.isZoneVisible('inn_courtyard');
    receptionAmberKey.intensity = frontHallVisible ? 4.25 : 0;
    counterCanopyBounce.intensity = frontHallVisible ? 2.25 : 0;
    thresholdMoonFill.intensity = frontHallVisible ? 2.75 : 0;
    frontHallBounceFill.intensity = frontHallVisible ? 2.10 : 0;
    const kitchenVisible = forceAll || portalCuller.isZoneVisible('inn_kitchen');
    kitchenHearthLight.intensity = kitchenVisible ? 3.4 : 0;
    kitchenWorkbenchFill.intensity = kitchenVisible ? 2.8 : 0;
    westVerandaLanternLight.intensity =
      (forceAll || portalCuller.isZoneVisible('inn_dining_hall') || portalCuller.isZoneVisible('inn_upper_room')) ? 3.2 : 0;
    gardenSpiritLight.intensity = (forceAll || portalCuller.isZoneVisible('inn_herb_garden')) ? 2.1 : 0;
    peachTreeLanternLight.intensity = (forceAll || portalCuller.isZoneVisible('inn_courtyard')) ? 3.4 : 0;

    // Staggered zone-by-zone shader compilation + clipping-plane warmup + GPU texture upload across initial frames
    if (_warmupIndex < _warmupTargets.length && activeCamera && typeof renderer?.compile === 'function') {
      const target = _warmupTargets[_warmupIndex++];
      if (target) {
        renderer.compile(target, activeCamera, scene);
      }
    } else if (
      _clipWarmupIndex < _clipWarmupZones.length &&
      activeCamera &&
      typeof renderer?.compile === 'function'
    ) {
      const prevPlanes = renderer.clippingPlanes;
      renderer.clippingPlanes = _warmupClipArr;
      try {
        const endIdx = Math.min(_clipWarmupZones.length, _clipWarmupIndex + 5);
        for (let ci = _clipWarmupIndex; ci < endIdx; ci++) {
          renderer.compile(_clipWarmupZones[ci], activeCamera, scene);
        }
        _clipWarmupIndex = endIdx;
      } finally {
        renderer.clippingPlanes = prevPlanes;
      }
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

    // 30 Hz shadow map cadence (+ immediate update during first 4 frames or renovation/stage edits)
    if (renderer?.shadowMap) {
      if (_shadowFrameIdx < 4 || (_shadowFrameIdx & 1) === 0 || _shadowDirty) {
        renderer.shadowMap.needsUpdate = true;
        _shadowDirty = false;
      }
      _shadowFrameIdx = (_shadowFrameIdx + 1) | 0;
    }

    _storyPropsCtx.frontHallVisible = frontHallVisible;
    _storyPropsCtx.playerPos = playerAnchor.position;

    compound.update(safeDt);
    storyProps.update(safeDt, _storyPropsCtx);
    kernel?.narrativeDirector?.update?.(safeDt);
    constructionManager.update?.(safeDt, worldMinutes);
    gardeningController.update?.(safeDt);
    cookingController.update?.(safeDt);

    let hasValidCamFrustum = false;
    if (activeCamera && activeCamera.projectionMatrix && activeCamera.matrixWorldInverse) {
      activeCamera.updateMatrixWorld();
      _npcCullProjMat.multiplyMatrices(activeCamera.projectionMatrix, activeCamera.matrixWorldInverse);
      _npcCullFrustum.setFromProjectionMatrix(_npcCullProjMat);
      hasValidCamFrustum = true;
    }
    const agentsList = npcDirector.agents || [];
    for (let i = 0; i < agentsList.length; i++) {
      const ag = agentsList[i];
      if (!ag?.root) continue;
      if (forceAll) {
        ag.root.visible = true;
        continue;
      }
      const agPos = ag.root.position;
      if (agPos.distanceToSquared(playerAnchor.position) <= 72.25) {
        ag.root.visible = true;
        continue;
      }
      let agZone = ag._lastZoneId;
      if (
        agZone === undefined ||
        (agPos.x - ag._lastZoneX) * (agPos.x - ag._lastZoneX) +
          (agPos.z - ag._lastZoneZ) * (agPos.z - ag._lastZoneZ) >= 0.25 ||
        Math.abs(agPos.y - ag._lastZoneY) >= 0.4
      ) {
        agZone = portalCuller.findZoneAt(agPos);
        ag._lastZoneId = agZone;
        ag._lastZoneX = agPos.x;
        ag._lastZoneY = agPos.y;
        ag._lastZoneZ = agPos.z;
      }
      if (!portalCuller.isZoneVisible(agZone)) {
        ag.root.visible = false;
        continue;
      }
      if (hasValidCamFrustum) {
        _npcCullSphere.center.set(agPos.x, agPos.y + 0.95, agPos.z);
        ag.root.visible = _npcCullFrustum.intersectsSphere(_npcCullSphere);
      } else {
        ag.root.visible = true;
      }
    }

    // 2) Step NPC AI + animation (skips culled agents with root.visible === false)
    _npcUpdateCtx.playerPos = playerAnchor.position;
    _npcUpdateCtx.camera = activeCamera;
    _npcUpdateCtx.worldMinutes = worldMinutes;
    _npcUpdateCtx.regionId = regionObj.regionId;
    npcDirector.update(safeDt, _npcUpdateCtx);

    // 3) Update Front Hall stationary hero actors (Manh Ba & Ninh Thien Hanh) with soft player eye-contact
    _playerHeadLook.set(playerAnchor.position.x, playerAnchor.position.y + 1.52, playerAnchor.position.z);
    if (mengPoActor) {
      const isDeepNight = worldMinutes >= 1350 || worldMinutes < 330;
      if (isDeepNight !== _mengPoNightMode) {
        _mengPoNightMode = isDeepNight;
        if (isDeepNight) {
          if (mengPoRoomGroup && mengPoActor.root.parent !== mengPoRoomGroup) {
            mengPoRoomGroup.add?.(mengPoActor.root);
          }
          mengPoActor.root.position.set(9.5, 4.80, -19.5);
          mengPoActor.root.rotation.y = 0.0;
          if (mpHallAnchor) mpHallAnchor.visible = false;
        } else {
          if (mengPoActor.root.parent !== frontHallGrp) {
            frontHallGrp.add(mengPoActor.root);
          }
          mengPoActor.root.position.set(5.78, 0.35, 14.86);
          mengPoActor.root.rotation.y = -0.60;
          if (mpHallAnchor) mpHallAnchor.visible = true;
        }
      }
      if (mengPoActor.root.visible && mengPoActor.root.parent?.visible !== false && safeDt > 0) {
        const mpPos = mengPoActor.root.position;
        let mpInFrustum = true;
        if (hasValidCamFrustum && !forceAll) {
          _npcCullSphere.center.set(mpPos.x, mpPos.y + 0.95, mpPos.z);
          mpInFrustum = _npcCullFrustum.intersectsSphere(_npcCullSphere);
        }
        const dPlayerMp = mpPos.distanceTo(playerAnchor.position);
        const dCamMp = activeCamera ? activeCamera.position.distanceTo(mpPos) : dPlayerMp;
        mengPoActor.animController.setLookTarget(dPlayerMp <= 3.2 ? _playerHeadLook : null);
        _heroAnimCtx.distanceToCamera = dCamMp;
        _heroAnimCtx.inFrustum = mpInFrustum;
        mengPoActor.animController.update(safeDt, _heroAnimCtx);
      }
    }
    if (ninhScholarActor && ninhScholarActor.root.visible && ninhScholarActor.root.parent?.visible !== false && safeDt > 0) {
      const ninhPos = ninhScholarActor.root.position;
      let ninhInFrustum = true;
      if (hasValidCamFrustum && !forceAll) {
        _npcCullSphere.center.set(ninhPos.x, ninhPos.y + 0.95, ninhPos.z);
        ninhInFrustum = _npcCullFrustum.intersectsSphere(_npcCullSphere);
      }
      const dPlayerNinh = ninhPos.distanceTo(playerAnchor.position);
      const dCamNinh = activeCamera ? activeCamera.position.distanceTo(ninhPos) : dPlayerNinh;
      ninhScholarActor.animController.setLookTarget(dPlayerNinh <= 3.2 ? _playerHeadLook : null);
      _heroAnimCtx.distanceToCamera = dCamNinh;
      _heroAnimCtx.inFrustum = ninhInFrustum;
      ninhScholarActor.animController.update(safeDt, _heroAnimCtx);
    }

    _playerAnimCtx.slope = _lastPlayerSlope;
    playerAnimController.update(safeDt > 0 ? safeDt : 0.0001, _playerAnimCtx);

    if (regionObj.isCarrying && playerProfile.bonesByName) {
      computeDishPoint(
        playerAnchor,
        playerProfile.bonesByName.hand_l,
        playerProfile.bonesByName.hand_r,
        playerAnchor.position.y + 0.5,
        0.03,
        carriedBowlMesh.position
      );
      carriedBowlMesh.rotation.y = playerAnchor.rotation.y;
    }

    if (kernel?.i18n && kernel.i18n.locale !== _lastResolvedLocale) {
      resolveInteractableLabels();
    }
  };

  regionObj.dispose = () => {
    flushInnPersistence();
    if (renderer?.shadowMap) {
      renderer.shadowMap.autoUpdate = true;
      renderer.shadowMap.needsUpdate = true;
    }
    for (let i = 0; i < unsubs.length; i++) {
      if (typeof unsubs[i] === 'function') unsubs[i]();
    }
    unsubs.length = 0;

    renovationController.dispose?.();
    constructionManager.dispose?.();
    cookingController.dispose?.();
    gardeningController.dispose?.();
    offscreenBaker.dispose?.();
    npcDirector.dispose();
    mengPoActor?.animController?.dispose?.();
    ninhScholarActor?.animController?.dispose?.();
    playerAnimController.dispose();
    portalCuller.dispose();
    compound.dispose();
    sharedMapper.clearCache();

    charGltfByKey.clear();
    animBundles.length = 0;
    wiredAgents.length = 0;
  };

  return regionObj;
}
