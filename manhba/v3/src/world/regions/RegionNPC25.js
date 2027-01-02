/**
 * RegionNPC25 (VS-M2 3-Floor Courtyard + Market Stall + River Pier + 25 Autonomous NPCs)
 * Integrates 47 shared animation clips, 10 compressed GLTF character rigs + 15 clones,
 * BoneTrackMapper, AnimationController (6 layers), TwoBoneIK, SpringBoneSolver,
 * FacialController, MultiLevelNavGrid (Floors 0/1/2), SocialDirector, and NPCDirector.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { AssetRegistry } from '../../core/AssetRegistry.js';
import { MultiLevelNavGrid } from '../nav/MultiLevelNavGrid.js';
import {
  BoneTrackMapper,
  AnimationController,
  TwoBoneIK,
  SpringBoneSolver,
  FacialController,
  normalizeCharacterRig,
  cloneSkinnedHierarchy,
} from '../../npc/rig/index.js';
import { NPCDirector, SocialDirector } from '../../npc/index.js';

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
  YenChi: './assets/characters/YenChi.glb',
  ThoiHanh: './assets/characters/ThoiHanh.glb',
  HoHa: './assets/characters/HoHa.glb',
  KhuongNghi: './assets/characters/KhuongNghi.glb',
  R4: './assets/characters/R4.glb',
};

function createCourtyardStoneTexture() {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#332822';
      ctx.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 8; row++) {
        const y = row * 32;
        const offset = (row % 2) * 32;
        for (let col = -1; col < 5; col++) {
          const x = col * 64 + offset;
          ctx.fillStyle = (row + col) % 2 === 0 ? '#47382e' : '#3d3027';
          ctx.fillRect(x + 2, y + 2, 60, 28);
        }
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(8, 8);
      return tex;
    }
  }

  const data = new Uint8Array(32 * 32 * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 68;
    data[i + 1] = 54;
    data[i + 2] = 44;
    data[i + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, 32, 32, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createTimberDeckTexture() {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#4e2d20';
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) {
        ctx.fillStyle = y % 64 === 0 ? '#623929' : '#46271c';
        ctx.fillRect(0, y, 256, 28);
        ctx.fillStyle = '#29150e';
        ctx.fillRect(0, y + 28, 256, 4);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(6, 6);
      return tex;
    }
  }

  const data = new Uint8Array(16 * 16 * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 92;
    data[i + 1] = 54;
    data[i + 2] = 38;
    data[i + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, 16, 16, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildNavAndArchitecture(scene) {
  const cameraColliders = [];
  const occludableMeshes = [];
  const interactables = [];

  const stoneTex = createCourtyardStoneTexture();
  const timberTex = createTimberDeckTexture();

  const floorMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.84,
    metalness: 0.06,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    map: timberTex,
    roughness: 0.72,
    metalness: 0.08,
  });
  const deckGlassMat = new THREE.MeshStandardMaterial({
    map: timberTex,
    color: 0xc2936b,
    roughness: 0.68,
    metalness: 0.08,
    transparent: true,
    opacity: 0.88,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x3b2722,
    roughness: 0.76,
    metalness: 0.08,
  });
  const lacquerMat = new THREE.MeshStandardMaterial({
    color: 0x6f261f,
    roughness: 0.56,
    metalness: 0.12,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x16384a,
    roughness: 0.25,
    metalness: 0.2,
  });

  // Floor 0 courtyard flagstones (27 x 27 m)
  const floor0 = new THREE.Mesh(new THREE.PlaneGeometry(27, 27), floorMat);
  floor0.rotation.x = -Math.PI / 2;
  floor0.receiveShadow = true;
  scene.add(floor0);

  // Wangchuan river band along southwest edge
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(-12.5, -0.35, 13.5);
  scene.add(waterMesh);

  // River pier extension
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.3, 4.5), floorMat);
  pierDeck.position.set(-8.8, -0.15, 8.8);
  pierDeck.receiveShadow = true;
  scene.add(pierDeck);

  // Perimeter walls (camera colliders + nav obstacles)
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(25, 4.2, 1.0), wallMat);
  northWall.position.set(0, 2.1, -12.0);
  northWall.castShadow = true;
  northWall.receiveShadow = true;
  scene.add(northWall);
  cameraColliders.push(northWall);

  const westWall = new THREE.Mesh(new THREE.BoxGeometry(1.0, 4.2, 15.0), wallMat);
  westWall.position.set(-12.0, 2.1, -4.0);
  westWall.castShadow = true;
  scene.add(westWall);
  cameraColliders.push(westWall);

  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(1.0, 4.2, 20.0), wallMat);
  eastWall.position.set(12.0, 2.1, -1.5);
  eastWall.castShadow = true;
  scene.add(eastWall);
  cameraColliders.push(eastWall);

  // Kitchen hearth block
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 1.6), lacquerMat);
  hearth.position.set(-9.0, 0.65, -8.0);
  hearth.castShadow = true;
  hearth.receiveShadow = true;
  scene.add(hearth);

  // Dining hall pillar
  const diningPillar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.4, 0.8), lacquerMat);
  diningPillar.position.set(-1.8, 1.7, -4.6);
  diningPillar.castShadow = true;
  scene.add(diningPillar);

  // Market stall counter + awning
  const stallCounter = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.05, 1.8), timberMat);
  stallCounter.position.set(9.25, 0.525, 5.5);
  stallCounter.castShadow = true;
  stallCounter.receiveShadow = true;
  scene.add(stallCounter);

  const stallAwning = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 2.4), lacquerMat);
  stallAwning.position.set(9.25, 2.45, 5.5);
  stallAwning.userData.fadesOnOcclude = true;
  scene.add(stallAwning);
  occludableMeshes.push(stallAwning);

  // Floor 1 timber gallery deck (y = 3.4)
  const floor1Deck = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.18, 14.0), deckGlassMat);
  floor1Deck.position.set(0, 3.31, -1.5);
  floor1Deck.receiveShadow = true;
  floor1Deck.userData.fadesOnOcclude = true;
  scene.add(floor1Deck);
  occludableMeshes.push(floor1Deck);

  const f1PillarW = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.4, 0.8), lacquerMat);
  f1PillarW.position.set(-3.1, 5.1, -2.1);
  scene.add(f1PillarW);

  const f1PillarE = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.4, 0.8), lacquerMat);
  f1PillarE.position.set(1.9, 5.1, -2.1);
  scene.add(f1PillarE);

  // Floor 2 upper pavilion deck (y = 6.8)
  const floor2Deck = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.18, 10.0), timberMat);
  floor2Deck.position.set(0, 6.71, -2.5);
  floor2Deck.receiveShadow = true;
  scene.add(floor2Deck);

  const f2Pillar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 2.8, 0.8), lacquerMat);
  f2Pillar.position.set(-2.2, 8.2, -3.0);
  scene.add(f2Pillar);

  // Visual stair ramps matching MultiLevelNavGrid stair links
  const addStairRampMesh = (posA, posB, width) => {
    const dx = posB.x - posA.x;
    const dy = posB.y - posA.y;
    const dz = posB.z - posA.z;
    const length = Math.hypot(dx, dy, dz);
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(width, 0.16, length), timberMat);
    ramp.position.set(
      (posA.x + posB.x) * 0.5,
      (posA.y + posB.y) * 0.5 - 0.08,
      (posA.z + posB.z) * 0.5
    );
    const yaw = Math.atan2(dx, dz);
    const horiz = Math.hypot(dx, dz);
    const pitch = -Math.atan2(dy, horiz);
    ramp.rotation.order = 'YXZ';
    ramp.rotation.y = yaw;
    ramp.rotation.x = pitch;
    ramp.receiveShadow = true;
    scene.add(ramp);
  };

  const stair01EastA = { x: 8.5, y: 0.0, z: 3.0 };
  const stair01EastB = { x: 8.5, y: 3.4, z: -2.5 };
  const stair01WestA = { x: -8.5, y: 0.0, z: 2.5 };
  const stair01WestB = { x: -8.5, y: 3.4, z: -3.0 };
  const stair12NeA = { x: 3.8, y: 3.4, z: 1.8 };
  const stair12NeB = { x: 3.8, y: 6.8, z: -3.8 };

  addStairRampMesh(stair01EastA, stair01EastB, 2.0);
  addStairRampMesh(stair01WestA, stair01WestB, 2.0);
  addStairRampMesh(stair12NeA, stair12NeB, 2.0);

  // Courtyard lantern pillar (Interactable 1)
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(-2.0, 0, 2.6);
  const lanternPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.3, 2.1, 10),
    wallMat
  );
  lanternPost.position.y = 1.05;
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd082,
    emissive: 0xff9d3b,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });
  const lanternHead = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 0.48), lanternGlowMat);
  lanternHead.position.y = 2.35;
  lanternGroup.add(lanternPost, lanternHead);
  lanternGroup.userData.interactable = {
    id: 'regionNPC25_courtyard_lantern',
    labelKey: 'prop_lantern_courtyard',
    primaryAction: 'inspect_lantern',
    secondaryAction: 'toggle_flame',
    priority: 1.0,
    anchorOffset: new THREE.Vector3(0, 2.5, 0),
  };
  scene.add(lanternGroup);
  interactables.push(lanternGroup);

  // River pier spirit lantern (Interactable 2)
  const pierLantern = new THREE.Group();
  pierLantern.position.set(-7.6, 0, 9.6);
  const pierPost = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.0, 10), wallMat);
  pierPost.position.y = 1.0;
  const pierOrbMat = new THREE.MeshStandardMaterial({
    color: 0x9ef0ff,
    emissive: 0x3ec6e8,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const pierOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), pierOrbMat);
  pierOrb.position.y = 2.25;
  pierLantern.add(pierPost, pierOrb);
  pierLantern.userData.interactable = {
    id: 'regionNPC25_pier_lantern',
    labelKey: 'prop_soul_lantern',
    primaryAction: 'gaze_water',
    secondaryAction: 'summon_ferry',
    priority: 0.92,
    anchorOffset: new THREE.Vector3(0, 2.4, 0),
  };
  scene.add(pierLantern);
  interactables.push(pierLantern);

  // MultiLevelNavGrid setup matching 3 floors, walls, obstacles, and stairs
  const navGrid = new MultiLevelNavGrid({
    minX: -14,
    maxX: 14,
    minZ: -14,
    maxZ: 14,
    cellSize: 0.5,
    agentRadius: 0.35,
    floors: [
      { floorId: 0, elevationY: 0.0 },
      { floorId: 1, elevationY: 3.4 },
      { floorId: 2, elevationY: 6.8 },
    ],
    defaultWalkable: false,
  });

  navGrid.setRegionWalkable(-12.5, -12.5, 12.5, 12.5, 0, true);
  navGrid.setRegionWalkable(-9.5, -8.5, 9.5, 5.5, 1, true);
  navGrid.setRegionWalkable(-7.5, -7.5, 7.5, 2.5, 2, true);

  // Floor 0 obstacles (inflated by agentRadius = 0.35 m)
  navGrid.addStaticObstacleAABB(-12.5, -12.5, 12.5, -11.5, 0);
  navGrid.addStaticObstacleAABB(-12.5, -11.5, -11.5, 3.5, 0);
  navGrid.addStaticObstacleAABB(11.5, -11.5, 12.5, 8.5, 0);
  navGrid.addStaticObstacleAABB(-9.8, -8.8, -8.2, -7.2, 0);
  navGrid.addStaticObstacleAABB(-2.2, -5.0, -1.4, -4.2, 0);
  navGrid.addStaticObstacleAABB(-2.3, 2.3, -1.7, 2.9, 0);
  navGrid.addStaticObstacleAABB(8.5, 4.6, 10.0, 6.4, 0);
  navGrid.addStaticObstacleAABB(-12.5, 10.8, -4.5, 12.5, 0);

  // Floor 1 obstacles
  navGrid.addStaticObstacleAABB(-3.5, -2.5, -2.7, -1.7, 1);
  navGrid.addStaticObstacleAABB(1.5, -2.5, 2.3, -1.7, 1);

  // Floor 2 obstacles
  navGrid.addStaticObstacleAABB(-2.6, -3.4, -1.8, -2.6, 2);

  // Bidirectional stair links across Floors 0 <-> 1 <-> 2
  navGrid.addStairLink({ id: 'stair_0_1_east', floorA: 0, posA: stair01EastA, floorB: 1, posB: stair01EastB, width: 2.0 });
  navGrid.addStairLink({ id: 'stair_0_1_west', floorA: 0, posA: stair01WestA, floorB: 1, posB: stair01WestB, width: 2.0 });
  navGrid.addStairLink({ id: 'stair_1_2_ne', floorA: 1, posA: stair12NeA, floorB: 2, posB: stair12NeB, width: 2.0 });

  return {
    navGrid,
    cameraColliders,
    occludableMeshes,
    interactables,
    lanternGlowMat,
    pierOrb,
  };
}

function createSocialSlots(navGrid) {
  const slots = [
    { id: 'slot_f0_courtyard_n', floorId: 0, a: { x: -1.6, y: 0, z: -0.5 }, b: { x: -0.4, y: 0, z: -0.5 }, label: 'Courtyard North' },
    { id: 'slot_f0_courtyard_s', floorId: 0, a: { x: 1.0, y: 0, z: 3.4 }, b: { x: 2.2, y: 0, z: 3.4 }, label: 'Courtyard South' },
    { id: 'slot_f0_market', floorId: 0, a: { x: 4.4, y: 0, z: 5.2 }, b: { x: 5.6, y: 0, z: 5.2 }, label: 'Market Stall' },
    { id: 'slot_f0_pier', floorId: 0, a: { x: -6.8, y: 0, z: 7.0 }, b: { x: -5.6, y: 0, z: 7.0 }, label: 'River Pier' },
    { id: 'slot_f0_dining', floorId: 0, a: { x: -4.4, y: 0, z: -1.2 }, b: { x: -3.2, y: 0, z: -1.2 }, label: 'Dining Hall' },
    { id: 'slot_f0_gate', floorId: 0, a: { x: -0.8, y: 0, z: 6.8 }, b: { x: 0.4, y: 0, z: 6.8 }, label: 'Front Gate' },
    { id: 'slot_f1_west', floorId: 1, a: { x: -5.0, y: 3.4, z: -2.5 }, b: { x: -3.8, y: 3.4, z: -2.5 }, label: 'Gallery West' },
    { id: 'slot_f1_east', floorId: 1, a: { x: 2.4, y: 3.4, z: -2.5 }, b: { x: 3.6, y: 3.4, z: -2.5 }, label: 'Gallery East' },
    { id: 'slot_f2_pavilion', floorId: 2, a: { x: -1.2, y: 6.8, z: -4.2 }, b: { x: 0.0, y: 6.8, z: -4.2 }, label: 'Upper Pavilion' },
    { id: 'slot_f2_balcony', floorId: 2, a: { x: 2.2, y: 6.8, z: -2.5 }, b: { x: 3.4, y: 6.8, z: -2.5 }, label: 'Upper Balcony' },
  ];

  for (let i = 0; i < slots.length; i++) {
    navGrid.markSocialSlot(slots[i].a.x, slots[i].a.z, slots[i].floorId);
    navGrid.markSocialSlot(slots[i].b.x, slots[i].b.z, slots[i].floorId);
  }
  return slots;
}

function createCorridorsAndAnchors() {
  const corridors = [
    {
      id: 'corridor_courtyard_market',
      loop: true,
      waypoints: [
        { x: 1.2, y: 0, z: 3.4, floorId: 0, anchor: true, pauseMin: 4.2, pauseMax: 7.5 },
        { x: 4.8, y: 0, z: 5.2, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 7.0 },
        { x: 5.8, y: 0, z: 0.5, floorId: 0, anchor: false },
        { x: -0.5, y: 0, z: -0.5, floorId: 0, anchor: true, pauseMin: 4.5, pauseMax: 8.0 },
        { x: -4.0, y: 0, z: 0.8, floorId: 0, anchor: false },
        { x: -6.2, y: 0, z: 7.0, floorId: 0, anchor: true, pauseMin: 4.2, pauseMax: 7.2 },
        { x: -0.8, y: 0, z: 6.8, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 6.8 },
      ],
    },
    {
      id: 'corridor_multi_floor_loop',
      loop: true,
      waypoints: [
        { x: 2.5, y: 0, z: 4.0, floorId: 0, anchor: false },
        { x: 8.5, y: 0, z: 3.0, floorId: 0, anchor: false },
        { x: 8.5, y: 3.4, z: -2.5, floorId: 1, anchor: false },
        { x: 2.8, y: 3.4, z: -2.5, floorId: 1, anchor: true, pauseMin: 4.2, pauseMax: 7.5 },
        { x: -4.4, y: 3.4, z: -2.5, floorId: 1, anchor: true, pauseMin: 4.5, pauseMax: 8.0 },
        { x: -8.5, y: 3.4, z: -3.0, floorId: 1, anchor: false },
        { x: -8.5, y: 0, z: 2.5, floorId: 0, anchor: false },
        { x: -3.6, y: 0, z: 4.5, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 7.0 },
      ],
    },
    {
      id: 'corridor_upper_pavilion',
      loop: false,
      waypoints: [
        { x: -1.0, y: 3.4, z: 1.8, floorId: 1, anchor: true, pauseMin: 4.2, pauseMax: 7.0 },
        { x: 3.8, y: 3.4, z: 1.8, floorId: 1, anchor: false },
        { x: 3.8, y: 6.8, z: -3.8, floorId: 2, anchor: false },
        { x: -0.6, y: 6.8, z: -4.2, floorId: 2, anchor: true, pauseMin: 4.5, pauseMax: 8.0 },
        { x: 2.8, y: 6.8, z: -2.5, floorId: 2, anchor: true, pauseMin: 4.0, pauseMax: 7.0 },
      ],
    },
  ];

  const microAnchors = [
    { id: 'micro_lantern', x: -0.8, y: 0, z: 2.2, floorId: 0, lookAt: { x: -2.0, z: 2.6 }, pauseMin: 4.2, pauseMax: 7.5 },
    { id: 'micro_market', x: 5.2, y: 0, z: 5.2, floorId: 0, lookAt: { x: 9.2, z: 5.5 }, pauseMin: 4.0, pauseMax: 7.2 },
    { id: 'micro_pier', x: -6.4, y: 0, z: 7.2, floorId: 0, lookAt: { x: -9.5, z: 9.5 }, pauseMin: 4.5, pauseMax: 8.0 },
    { id: 'micro_f1_rail', x: -1.0, y: 3.4, z: 1.6, floorId: 1, lookAt: { x: 0, z: 5.0 }, pauseMin: 4.2, pauseMax: 7.4 },
    { id: 'micro_f2_view', x: 0.0, y: 6.8, z: -4.0, floorId: 2, lookAt: { x: 0, z: 4.0 }, pauseMin: 4.5, pauseMax: 8.0 },
  ];

  return { corridors, microAnchors };
}

function build25NpcSpecs(corridors) {
  const specs = [];

  // 15 Tier 1 Crowd NPCs across the 3 corridors
  const tier1Models = [
    'R4', 'R4', 'R4', 'R4', 'R4',
    'R4', 'R4', 'R4', 'R4', 'A',
    'B', 'C', 'D', 'TaVan', 'YenChi',
  ];
  const corridorAssignment = [
    0, 0, 0, 0, 0, 0,
    1, 1, 1, 1, 1,
    2, 2, 2, 2,
  ];
  for (let i = 0; i < 15; i++) {
    const cIdx = corridorAssignment[i];
    const corridor = corridors[cIdx];
    const wpIdx = i % corridor.waypoints.length;
    const wp = corridor.waypoints[wpIdx];
    specs.push({
      id: `t1_crowd_${i + 1}`,
      tier: 1,
      role: 'crowd',
      modelKey: tier1Models[i],
      castShadow: false,
      corridor,
      waypointIdx: wpIdx,
      navFloor: wp.floorId,
      position: { x: wp.x, y: wp.y, z: wp.z },
      socialCooldown: (i % 5) * 3.0,
    });
  }

  // 7 Tier 2 Job NPCs covering all 5 required roles (waiter, chef, builder, vendor, ferryman)
  specs.push(
    {
      id: 't2_waiter_1',
      tier: 2,
      role: 'waiter',
      modelKey: 'A',
      castShadow: true,
      initialStepIndex: 0,
      navFloor: 0,
      position: { x: 0.4, y: 0, z: 2.2 },
    },
    {
      id: 't2_waiter_2',
      tier: 2,
      role: 'waiter',
      modelKey: 'B',
      castShadow: true,
      initialStepIndex: 2,
      navFloor: 0,
      position: { x: -6.5, y: 0, z: -4.5 },
    },
    {
      id: 't2_chef_1',
      tier: 2,
      role: 'chef',
      modelKey: 'C',
      castShadow: true,
      initialStepIndex: 1,
      navFloor: 0,
      position: { x: -6.2, y: 0, z: -5.8 },
    },
    {
      id: 't2_builder_1',
      tier: 2,
      role: 'builder',
      modelKey: 'D',
      castShadow: true,
      initialStepIndex: 0,
      navFloor: 0,
      position: { x: 5.5, y: 0, z: 3.0 },
    },
    {
      id: 't2_builder_2',
      tier: 2,
      role: 'builder',
      modelKey: 'D',
      castShadow: true,
      initialStepIndex: 2,
      navFloor: 2,
      position: { x: 5.5, y: 6.8, z: -2.0 },
    },
    {
      id: 't2_vendor_1',
      tier: 2,
      role: 'vendor',
      modelKey: 'TaVan',
      castShadow: true,
      initialStepIndex: 1,
      navFloor: 0,
      position: { x: 6.0, y: 0, z: 5.2 },
    },
    {
      id: 't2_ferryman_1',
      tier: 2,
      role: 'ferryman',
      modelKey: 'YenChi',
      castShadow: true,
      initialStepIndex: 1,
      navFloor: 0,
      position: { x: -9.8, y: 0, z: 9.8 },
    }
  );

  // 3 Tier 3 Story NPCs (ThoiHanh, HoHa, KhuongNghi)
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
      position: { x: -3.5, y: 0, z: -2.2 },
      preferredSpots: [
        { id: 'th_dining', position: { x: -3.5, y: 0, z: -2.2 }, floorId: 0, waitSpot: { x: -1.8, y: 0, z: -1.2, floorId: 0 }, state: 'DINING', clipName: 'official_read_stamp_scroll' },
        { id: 'th_gallery', position: { x: -4.5, y: 3.4, z: -3.5 }, floorId: 1, waitSpot: { x: -2.0, y: 3.4, z: -3.2, floorId: 1 }, state: 'IDLE_ROAM', clipName: 'idle_look_around' },
      ],
    },
    {
      id: 't3_HoHa',
      tier: 3,
      role: 'story',
      modelKey: 'HoHa',
      castShadow: true,
      emotionState: 'wistful',
      trustToPlayer: 52,
      knownFacts: ['fact_river_tide'],
      navFloor: 0,
      position: { x: -6.4, y: 0, z: 6.2 },
      preferredSpots: [
        { id: 'hh_pier', position: { x: -6.4, y: 0, z: 6.2 }, floorId: 0, waitSpot: { x: -4.4, y: 0, z: 5.5, floorId: 0 }, state: 'IDLE_ROAM', clipName: 'idle_look_around' },
        { id: 'hh_gallery', position: { x: 2.5, y: 3.4, z: -2.8 }, floorId: 1, waitSpot: { x: 1.0, y: 3.4, z: -1.0, floorId: 1 }, state: 'IDLE_ROAM', clipName: 'talk_sad_hesitate' },
      ],
    },
    {
      id: 't3_KhuongNghi',
      tier: 3,
      role: 'story',
      modelKey: 'KhuongNghi',
      castShadow: true,
      emotionState: 'anxious',
      trustToPlayer: 40,
      knownFacts: ['fact_lantern_omen'],
      navFloor: 2,
      position: { x: 0.6, y: 6.8, z: -4.4 },
      preferredSpots: [
        { id: 'kn_pavilion', position: { x: 0.6, y: 6.8, z: -4.4 }, floorId: 2, waitSpot: { x: 2.0, y: 6.8, z: -3.2, floorId: 2 }, state: 'IDLE_ROAM', clipName: 'idle_look_around' },
        { id: 'kn_front_hall', position: { x: 1.6, y: 0, z: 5.4 }, floorId: 0, waitSpot: { x: 0.4, y: 0, z: 4.5, floorId: 0 }, state: 'IDLE_ROAM', clipName: 'idle_shift_weight' },
      ],
    }
  );

  return specs;
}

export async function buildRegionNPC25({ kernel = null, scope = null, assetRegistry = null, spawnPose = null } = {}) {
  const registry = assetRegistry || kernel?.assetRegistry || new AssetRegistry();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1416);
  scene.fog = new THREE.FogExp2(0x1f181a, 0.02);

  const hemiLight = new THREE.HemisphereLight(0xffe1ba, 0x261d20, 0.9);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffd49b, 1.35);
  dirLight.position.set(12, 18, 12);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 52;
  dirLight.shadow.camera.left = -16;
  dirLight.shadow.camera.right = 16;
  dirLight.shadow.camera.top = 16;
  dirLight.shadow.camera.bottom = -16;
  scene.add(dirLight);

  const arch = buildNavAndArchitecture(scene);
  const { navGrid, cameraColliders, occludableMeshes, interactables, lanternGlowMat, pierOrb } = arch;
  const socialSlots = createSocialSlots(navGrid);
  const { corridors, microAnchors } = createCorridorsAndAnchors();

  // Load 4 shared animation bundles (47 clips total) with lruEligible: false
  const animBundles = [];
  for (let i = 0; i < ANIM_BUNDLE_URLS.length; i += 2) {
    const batch = ANIM_BUNDLE_URLS.slice(i, i + 2);
    const loaded = await Promise.all(
      batch.map((url) => registry.loadGLTF(url, { scope, lruEligible: false }))
    );
    animBundles.push(...loaded);
  }

  // Load 10 compressed character GLTFs in bounded batches (MAX_CONCURRENT_LOADS = 3)
  const charKeys = Object.keys(CHAR_URLS);
  const charGltfByKey = new Map();
  for (let i = 0; i < charKeys.length; i += 3) {
    const batchKeys = charKeys.slice(i, i + 3);
    const loaded = await Promise.all(
      batchKeys.map((k) => registry.loadGLTF(CHAR_URLS[k], { scope, lruEligible: false }))
    );
    for (let j = 0; j < batchKeys.length; j++) {
      charGltfByKey.set(batchKeys[j], loaded[j]);
    }
  }

  // Build 25 NPC instances: use original gltf.scene for 1st instance of each key,
  // cloneSkinnedHierarchy() BEFORE normalization for every shared instance.
  const specs = build25NpcSpecs(corridors);
  const rawModels = new Array(specs.length);
  const usedOriginalKeys = new Set();

  // First pass: create clones while gltf.scene is still in pristine un-normalized pose
  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const gltf = charGltfByKey.get(spec.modelKey);
    if (!usedOriginalKeys.has(spec.modelKey)) {
      usedOriginalKeys.add(spec.modelKey);
      rawModels[i] = { model: gltf.scene, isFirst: true };
    } else {
      rawModels[i] = { model: cloneSkinnedHierarchy(gltf.scene), isFirst: false };
    }
  }

  const sharedMapper = new BoneTrackMapper();
  const socialDirector = new SocialDirector({
    tickInterval: 2.2,
    cooldownSeconds: 20.5,
    yieldDistance: 1.1,
    yieldCooldownSeconds: 8.0,
    maxActiveSessions: 5,
  });
  const npcDirector = new NPCDirector({
    kernel,
    navGrid,
    socialDirector,
    minSeparation: 0.78,
    cellSize: 1.5,
  });

  const wiredAgents = [];
  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const normalizedRoot = normalizeCharacterRig(rawModels[i].model, { targetHeight: 1.68 });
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
    });

    for (let b = 0; b < animBundles.length; b++) {
      const bundle = animBundles[b];
      animController.registerClipBundle(bundle.animations, bundle.scene);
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

  // Player anchor
  const playerAnchor = new THREE.Group();
  const bodyGeo = new THREE.CapsuleGeometry(0.28, 0.9, 6, 12);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xc88d55,
    roughness: 0.55,
    metalness: 0.1,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.position.y = 0.85;
  bodyMesh.castShadow = true;
  playerAnchor.add(bodyMesh);
  playerAnchor.position.set(
    spawnPose?.x ?? 0,
    spawnPose?.y ?? 0,
    spawnPose?.z ?? 8.2
  );
  playerAnchor.rotation.y = spawnPose?.yaw ?? Math.PI;
  scene.add(playerAnchor);

  scene.traverse((node) => {
    if (node.isMesh || node.isSkinnedMesh) {
      node.frustumCulled = false;
    }
  });

  if (scope) {
    scope.trackObject3D(scene);
  }

  let elapsed = 0;
  let worldMinutes = 540; // 09:00

  const stepNpcDirector = (dt) => {
    worldMinutes = (worldMinutes + dt * 0.5) % 1440;
    const activeCamera = kernel?.cameraDirector?.activeCamera || null;
    npcDirector.update(dt, {
      playerPos: playerAnchor.position,
      camera: activeCamera,
      worldMinutes,
      regionId: 'RegionNPC25',
    });
  };

  return {
    regionId: 'RegionNPC25',
    scene,
    scope,
    colliders: cameraColliders,
    cameraColliders,
    occludableMeshes,
    interactables,
    playerAnchor,
    navGrid,
    socialDirector,
    npcDirector,
    loadedClipCount: animBundles.reduce((sum, b) => sum + (b.animations?.length || 0), 0),
    isCarrying: false,
    getMetrics() {
      return {
        ...npcDirector.getMetrics(),
        loadedClips: this.loadedClipCount,
        socialSlots: socialSlots.length,
      };
    },
    stepSimulation(steps = 1, dt = 1 / 30) {
      const count = Math.max(0, Number(steps) | 0);
      for (let i = 0; i < count; i++) {
        stepNpcDirector(dt);
      }
      return this.getMetrics();
    },
    update(dt) {
      const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));
      elapsed += safeDt;
      lanternGlowMat.emissiveIntensity = 0.8 + Math.sin(elapsed * 2.6) * 0.12;
      pierOrb.rotation.y += safeDt * 0.85;
      stepNpcDirector(safeDt);
    },
    fixedUpdate() {
      // Clamp player inside Floor 0 courtyard bounds
      if (playerAnchor.position.x < -11.0) playerAnchor.position.x = -11.0;
      if (playerAnchor.position.x > 11.0) playerAnchor.position.x = 11.0;
      if (playerAnchor.position.z < -11.0) playerAnchor.position.z = -11.0;
      if (playerAnchor.position.z > 11.0) playerAnchor.position.z = 11.0;
    },
    dispose() {
      npcDirector.dispose();
      sharedMapper.clearCache();
      cameraColliders.length = 0;
      occludableMeshes.length = 0;
      interactables.length = 0;
      animBundles.length = 0;
      charGltfByKey.clear();
      wiredAgents.length = 0;
    },
  };
}
