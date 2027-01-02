/**
 * WangchuanFerry
 * Sculpted Ferryman Wooden Skiff (curved planked lofted hull, structural ribs, thwarts,
 * woven bamboo arched canopy, curved bow pole with swaying cyan-gold spirit lantern,
 * animated figure-8 sculling wooden oar) + Nguoi Lai Do Tier2JobFSM ('ferryman') in conical
 * woven bamboo hat, smooth Catmull-Rom river spline transit across piers, 38-degree
 * high-angle CameraDirector river framing, and clean navmesh disembarkation.
 */

import * as THREE from '../../../../vendor/three/three.module.min.js';
import { mergeGeoBatch } from './WangchuanMaterials.js';
import { PIER_ANCHORS, WANGCHUAN_ELEVATIONS } from './WangchuanLayout.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/regions/06_wangchuan/WangchuanFerry',
  phase: 'VS-M5',
  regionId: 'reg_06_wangchuan',
  responsibility: 'Sculpted Ferryman skiff, sculling oar, river spline boarding/transit, and 38-deg camera coupling',
});

export const FERRY_ROUTES = Object.freeze({
  old_pier_to_fengdu: Object.freeze({
    id: 'old_pier_to_fengdu',
    fromPier: 'old_stone_pier',
    toPier: 'fengdu_landing',
    durationSec: 6.2,
    controlPoints: Object.freeze([
      [0.0, -0.32, 2.8],
      [1.4, -0.32, -9.0],
      [-1.2, -0.32, -21.0],
      [-9.2, -0.32, -32.2],
      [-18.0, -0.32, -40.8],
    ]),
  }),
  fengdu_to_old_pier: Object.freeze({
    id: 'fengdu_to_old_pier',
    fromPier: 'fengdu_landing',
    toPier: 'old_stone_pier',
    durationSec: 6.2,
    controlPoints: Object.freeze([
      [-18.0, -0.32, -40.8],
      [-9.2, -0.32, -32.2],
      [-1.2, -0.32, -21.0],
      [1.4, -0.32, -9.0],
      [0.0, -0.32, 2.8],
    ]),
  }),
  old_pier_to_willow: Object.freeze({
    id: 'old_pier_to_willow',
    fromPier: 'old_stone_pier',
    toPier: 'willow_promontory',
    durationSec: 4.8,
    controlPoints: Object.freeze([
      [0.0, -0.32, 2.8],
      [5.5, -0.32, -3.5],
      [11.8, -0.32, -10.5],
      [17.2, -0.32, -16.0],
    ]),
  }),
  willow_to_fengdu: Object.freeze({
    id: 'willow_to_fengdu',
    fromPier: 'willow_promontory',
    toPier: 'fengdu_landing',
    durationSec: 5.4,
    controlPoints: Object.freeze([
      [17.2, -0.32, -16.0],
      [7.4, -0.32, -24.5],
      [-5.6, -0.32, -33.2],
      [-18.0, -0.32, -40.8],
    ]),
  }),
  willow_to_old_pier: Object.freeze({
    id: 'willow_to_old_pier',
    fromPier: 'willow_promontory',
    toPier: 'old_stone_pier',
    durationSec: 4.8,
    controlPoints: Object.freeze([
      [17.2, -0.32, -16.0],
      [11.8, -0.32, -10.5],
      [5.5, -0.32, -3.5],
      [0.0, -0.32, 2.8],
    ]),
  }),
});

/**
 * Builds a custom lofted curved-plank wooden river skiff geometry (no primitive box/cylinder boat!).
 * Local forward is +Z (bow at +Z = +3.1m, stern at -Z = -3.1m).
 */
function buildSculptedBoatHullGeometry() {
  const stations = 18;
  const profilePts = 9; // U-shaped planked hull cross-section from port gunwale to starboard gunwale
  const length = 6.2;

  const positions = [];
  const uvs = [];
  const indices = [];

  const stationRings = [];
  for (let s = 0; s <= stations; s++) {
    const u = s / stations; // 0 = stern (-3.1), 1 = bow (+3.1)
    const z = (u - 0.5) * length;
    // Asymmetric traditional Chinese river skiff taper: fuller midship, graceful upturned pointed prow, square-tapered stern
    const longitudinalSin = Math.sin(Math.pow(u, 0.86) * Math.PI);
    const halfBeam = Math.max(0.14, 0.94 * Math.pow(longitudinalSin, 0.68) + (1 - u) * 0.16 * (1 - u));
    const sheerLift = Math.pow(Math.abs(u - 0.46) * 2.0, 2.2) * (u > 0.46 ? 0.44 : 0.28);
    const keelY = 0.04 + Math.pow(Math.abs(u - 0.48) * 2.0, 2.4) * 0.14;
    const gunwaleY = 0.50 + sheerLift;

    const ring = [];
    for (let p = 0; p < profilePts; p++) {
      const v = p / (profilePts - 1); // 0 = port gunwale (-X), 0.5 = keel, 1 = starboard gunwale (+X)
      const side = (v - 0.5) * 2.0; // -1 .. +1
      const absSide = Math.abs(side);
      const x = Math.sign(side) * Math.pow(absSide, 0.82) * halfBeam;
      const y = keelY + Math.pow(absSide, 1.85) * (gunwaleY - keelY);
      ring.push({ x, y, z, u, v });
    }
    stationRings.push(ring);
  }

  for (let s = 0; s <= stations; s++) {
    for (let p = 0; p < profilePts; p++) {
      const pt = stationRings[s][p];
      positions.push(pt.x, pt.y, pt.z);
      uvs.push(pt.u * 3.0, pt.v * 2.0);
    }
  }

  const stride = profilePts;
  for (let s = 0; s < stations; s++) {
    for (let p = 0; p < profilePts - 1; p++) {
      const a = s * stride + p;
      const b = (s + 1) * stride + p;
      const c = (s + 1) * stride + (p + 1);
      const d = s * stride + (p + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const hullShell = new THREE.BufferGeometry();
  hullShell.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  hullShell.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  hullShell.setIndex(indices);
  hullShell.computeVertexNormals();

  // Combine outer hull shell with sculpted gunwales, curved structural ribs, floorboards, and passenger/stern thwarts
  const parts = [hullShell.toNonIndexed()];
  hullShell.dispose();

  // Curved port & starboard gunwale rails
  for (const sideSign of [-1, 1]) {
    const railPts = stationRings.map((r) => {
      const edge = sideSign < 0 ? r[0] : r[profilePts - 1];
      return new THREE.Vector3(edge.x, edge.y + 0.02, edge.z);
    });
    const curve = new THREE.CatmullRomCurve3(railPts);
    const railGeo = new THREE.TubeGeometry(curve, 20, 0.048, 6, false);
    parts.push(railGeo.toNonIndexed());
    railGeo.dispose();
  }

  // Sculpted interior curved ribs (7 framing ribs) + floorboards + thwarts
  for (const sIdx of [3, 5, 7, 9, 11, 13, 15]) {
    const ring = stationRings[sIdx];
    const ribPts = ring.map((pt) => new THREE.Vector3(pt.x * 0.95, pt.y + 0.025, pt.z));
    const ribCurve = new THREE.CatmullRomCurve3(ribPts);
    const ribGeo = new THREE.TubeGeometry(ribCurve, 10, 0.034, 5, false);
    parts.push(ribGeo.toNonIndexed());
    ribGeo.dispose();
  }

  // Planked interior sole deck + 3 wooden seating thwarts + raised prow/stern decks
  const floorPlank = new THREE.BoxGeometry(1.18, 0.05, 3.9);
  floorPlank.translate(0, 0.16, -0.1);
  parts.push(floorPlank.toNonIndexed());
  floorPlank.dispose();

  for (const [tz, tw, ty] of [
    [-2.05, 1.02, 0.34], // Ferryman stern standing platform
    [-0.15, 1.48, 0.32], // Passenger midship bench
    [1.35, 1.18, 0.34],  // Forward thwart
  ]) {
    const thwart = new THREE.BoxGeometry(tw, 0.06, 0.44);
    thwart.translate(0, ty, tz);
    parts.push(thwart.toNonIndexed());
    thwart.dispose();
  }

  return mergeGeoBatch(parts);
}

function buildWovenCanopyGeometry() {
  const parts = [];
  // Swept double-curved woven bamboo canopy arch with subtle upturned eaves at front/back
  const segZ = 10;
  const segArc = 10;
  const canopyLen = 1.95;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const uz = iz / segZ;
    const z = (uz - 0.5) * canopyLen - 0.35;
    const eaveLift = Math.pow(Math.abs(uz - 0.5) * 2.0, 2.4) * 0.11;
    const widthScale = 1.0 + Math.pow(Math.abs(uz - 0.5) * 2.0, 2.0) * 0.06;
    for (let ia = 0; ia <= segArc; ia++) {
      const ua = ia / segArc;
      const theta = (ua - 0.5) * Math.PI * 0.94;
      const x = Math.sin(theta) * 0.88 * widthScale;
      const y = 0.52 + Math.cos(theta) * 0.76 + eaveLift;
      positions.push(x, y, z);
      uvs.push(ua * 2.0, uz * 2.0);
    }
  }
  const stride = segArc + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ia = 0; ia < segArc; ia++) {
      const a = iz * stride + ia;
      const b = (iz + 1) * stride + ia;
      const c = (iz + 1) * stride + (ia + 1);
      const d = iz * stride + (ia + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  const archShell = new THREE.BufferGeometry();
  archShell.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  archShell.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  archShell.setIndex(indices);
  archShell.computeVertexNormals();
  parts.push(archShell.toNonIndexed());
  archShell.dispose();

  // Bamboo hoop ribs outlining the canopy
  for (const rz of [-1.28, -0.82, -0.35, 0.12, 0.58]) {
    const hoopPts = [];
    for (let i = 0; i <= 10; i++) {
      const theta = (i / 10 - 0.5) * Math.PI * 0.94;
      hoopPts.push(new THREE.Vector3(Math.sin(theta) * 0.90, 0.53 + Math.cos(theta) * 0.78, rz));
    }
    const hoopGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hoopPts), 12, 0.025, 5, false);
    parts.push(hoopGeo.toNonIndexed());
    hoopGeo.dispose();
  }

  return mergeGeoBatch(parts);
}

export function attachConicalBambooHat(characterRoot, materials, scope = null) {
  const headBone = characterRoot.getObjectByName('head') || characterRoot.getObjectByName('Head');
  const hatGroup = new THREE.Group();
  hatGroup.name = 'Ferryman_ConicalBambooHat';

  // Sculpted concave-curved conical woven bamboo hat (LatheGeometry profile)
  const profile = [
    new THREE.Vector2(0.001, 0.24),
    new THREE.Vector2(0.08, 0.19),
    new THREE.Vector2(0.20, 0.11),
    new THREE.Vector2(0.34, 0.03),
    new THREE.Vector2(0.42, 0.00),
  ];
  const hatGeo = new THREE.LatheGeometry(profile, 16);
  const hatMesh = new THREE.Mesh(hatGeo, materials.wovenBamboo);
  hatMesh.castShadow = true;
  hatGroup.add(hatMesh);

  if (headBone) {
    // Undo parent scale if rig root had internal 100x scale normalized at root
    const worldScale = new THREE.Vector3();
    headBone.getWorldScale(worldScale);
    const invS = worldScale.y > 1e-4 ? 1.0 / worldScale.y : 1.0;
    hatGroup.scale.setScalar(invS);
    hatGroup.position.set(0, 0.15 * invS, 0);
    headBone.add(hatGroup);
  } else {
    hatGroup.position.set(0, 1.62, 0);
    characterRoot.add(hatGroup);
  }

  if (scope) scope.trackObject3D(hatGroup);
  return hatGroup;
}

export function buildWangchuanFerry({
  scene,
  materials,
  scope = null,
  ferrymanAgent = null,
  kernel = null,
  saveStore = null,
  eventBus = null,
  skiffGltf = null,
} = {}) {
  const boatGroup = new THREE.Group();
  boatGroup.name = 'Wangchuan_FerrymanSkiff';

  // 1. Real Sculpted Craft QQ PBR Weathered Underworld Sampan (`wangchuan_skiff.glb`), with procedural fallback
  let skiffSrcMesh = null;
  skiffGltf?.scene?.traverse?.((n) => {
    if (n.isMesh && !skiffSrcMesh) skiffSrcMesh = n;
  });

  if (skiffSrcMesh && skiffSrcMesh.geometry) {
    const skiffGeo = skiffSrcMesh.geometry.clone();
    // Raw GLB bow-to-stern is along X (0.998), height Y (0.389), beam Z (0.369); rotate to +Z forward!
    skiffGeo.rotateY(-Math.PI * 0.5);
    skiffGeo.scale(5.6, 5.0, 6.2);
    skiffGeo.computeBoundingBox();
    const minY = skiffGeo.boundingBox ? skiffGeo.boundingBox.min.y : -0.97;
    skiffGeo.translate(0, -minY + 0.02, 0);
    skiffGeo.computeVertexNormals();
    scope?.trackGeometry?.(skiffGeo);

    const skiffMat = skiffSrcMesh.material ? skiffSrcMesh.material.clone() : materials.boatCedar;
    if (skiffMat !== materials.boatCedar) {
      skiffMat.roughness = 0.84;
      skiffMat.metalness = 0.08;
      scope?.trackMaterial?.(skiffMat);
    }
    const skiffMesh = new THREE.Mesh(skiffGeo, skiffMat);
    skiffMesh.name = 'FerrySkiff_SculptedHull';
    skiffMesh.castShadow = true;
    skiffMesh.receiveShadow = true;
    boatGroup.add(skiffMesh);
  } else {
    const hullGeo = buildSculptedBoatHullGeometry();
    const hullMesh = new THREE.Mesh(hullGeo, materials.boatCedar);
    hullMesh.name = 'FerrySkiff_SculptedHull';
    hullMesh.castShadow = true;
    hullMesh.receiveShadow = true;
    boatGroup.add(hullMesh);

    const canopyGeo = buildWovenCanopyGeometry();
    const canopyMesh = new THREE.Mesh(canopyGeo, materials.wovenBamboo);
    canopyMesh.name = 'FerrySkiff_BambooCanopy';
    canopyMesh.castShadow = true;
    boatGroup.add(canopyMesh);
  }

  // 2. Curved bow spirit-lantern pole & swaying hexagonal bow lantern
  const bowPoleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.62, 2.35),
    new THREE.Vector3(0, 1.25, 2.75),
    new THREE.Vector3(0, 1.72, 3.12),
    new THREE.Vector3(0, 1.64, 3.36),
  ]);
  const bowPoleGeo = new THREE.TubeGeometry(bowPoleCurve, 12, 0.032, 6, false);
  const bowPoleMesh = new THREE.Mesh(bowPoleGeo, materials.boatCedar);
  boatGroup.add(bowPoleMesh);

  const lanternPivot = new THREE.Group();
  lanternPivot.name = 'FerrySkiff_BowLanternPivot';
  lanternPivot.position.set(0, 1.62, 3.36);

  const lanternCapGeo = new THREE.ConeGeometry(0.24, 0.16, 6);
  const lanternCap = new THREE.Mesh(lanternCapGeo, materials.eaveRoofSlate);
  lanternCap.position.y = -0.14;
  lanternPivot.add(lanternCap);

  const lanternCoreGeo = new THREE.CylinderGeometry(0.14, 0.12, 0.28, 6);
  const lanternCore = new THREE.Mesh(lanternCoreGeo, materials.lotusCandle);
  lanternCore.position.y = -0.32;
  lanternPivot.add(lanternCore);

  const boatLanternLight = new THREE.PointLight(0xffd28a, 3.4, 24, 1.1);
  boatLanternLight.position.set(0, 0.45, -0.2);
  boatLanternLight.castShadow = false;
  lanternPivot.add(boatLanternLight);
  boatGroup.add(lanternPivot);

  // 3. Sculpted stern oarlock post + long wooden sculling oar (Mai Cheo Go) coupled directly to Ferryman's hands via TwoBoneIK!
  const oarlockPostGeo = new THREE.CylinderGeometry(0.036, 0.044, 0.42, 7);
  const oarlockPost = new THREE.Mesh(oarlockPostGeo, materials.boatCedar);
  oarlockPost.position.set(-0.34, 0.64, -2.38);
  boatGroup.add(oarlockPost);

  const oarPivot = new THREE.Group();
  oarPivot.name = 'FerrySkiff_ScullingOarPivot';
  // Fulcrum seated on starboard-stern gunwale oarlock so upper handle reaches right in front of Ferryman's chest/hands!
  oarPivot.position.set(-0.34, 0.84, -2.38);

  const oarParts = [];
  const shaftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 0.46, 0.64),
    new THREE.Vector3(0.11, 0.25, 0.34),
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(-0.20, -0.52, -1.15),
    new THREE.Vector3(-0.34, -0.88, -1.95),
  ]);
  const shaftGeo = new THREE.TubeGeometry(shaftCurve, 14, 0.030, 7, false);
  oarParts.push(shaftGeo.toNonIndexed());
  shaftGeo.dispose();

  // Cross-pin wooden T-grip at top of sculling oar for right hand
  const tGripGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.16, 6);
  tGripGeo.rotateZ(Math.PI * 0.5);
  tGripGeo.translate(0.24, 0.46, 0.64);
  oarParts.push(tGripGeo.toNonIndexed());
  tGripGeo.dispose();

  // Tapered wooden sculling paddle blade (no boxy black rectangle)
  const bladeGeo = new THREE.CylinderGeometry(0.055, 0.115, 1.24, 8, 1);
  bladeGeo.scale(1.0, 1.0, 0.24);
  bladeGeo.rotateX(Math.PI * 0.5 - 0.36);
  bladeGeo.rotateY(0.16);
  bladeGeo.translate(-0.39, -0.99, -2.28);
  oarParts.push(bladeGeo.toNonIndexed());
  bladeGeo.dispose();

  const oarGeo = mergeGeoBatch(oarParts);
  const oarMesh = new THREE.Mesh(oarGeo, materials.boatCedar);
  oarMesh.name = 'FerrySkiff_ScullingOar';
  oarPivot.add(oarMesh);

  // Two exact hand-grip target sockets attached to the oar handle for TwoBoneIK (`hand_r` & `hand_l`)
  const oarGripRight = new THREE.Object3D();
  oarGripRight.name = 'OarGrip_HandR';
  oarGripRight.position.set(0.23, 0.45, 0.62);
  oarPivot.add(oarGripRight);

  const oarGripLeft = new THREE.Object3D();
  oarGripLeft.name = 'OarGrip_HandL';
  oarGripLeft.position.set(0.13, 0.30, 0.41);
  oarPivot.add(oarGripLeft);

  boatGroup.add(oarPivot);

  // Initial mooring at Old Stone Pier
  const startMoor = PIER_ANCHORS.old_stone_pier.boatMoorPos;
  boatGroup.position.set(startMoor.x, startMoor.y, startMoor.z);
  boatGroup.rotation.y = startMoor.yaw;
  scene.add(boatGroup);

  // Create pier boarding interactables at all 3 river landings
  const makePierInteractable = ({ id, pierId, pos, labelKey, label, primaryRoute, secondaryRoute, secondaryLabelKey, secondaryLabel }) => {
    const anchor = new THREE.Object3D();
    anchor.name = `WangchuanPierInteractable_${id}`;
    anchor.position.set(pos[0], pos[1], pos[2]);
    anchor.userData.interactable = {
      id,
      pierId,
      labelKey,
      label,
      primaryAction: 'board_ferry_primary',
      primaryRoute,
      secondaryAction: secondaryRoute ? 'board_ferry_secondary' : null,
      secondaryRoute: secondaryRoute || null,
      secondaryLabelKey: secondaryLabelKey || null,
      secondaryLabel: secondaryLabel || null,
      priority: 4,
      anchorOffset: [0, 1.35, 0],
    };
    scene.add(anchor);
    return anchor;
  };

  const interactOldPier = makePierInteractable({
    id: 'ferry_board_old_pier',
    pierId: 'old_stone_pier',
    pos: PIER_ANCHORS.old_stone_pier.interactPos,
    labelKey: 'wangchuan_board_ferry_fengdu',
    label: 'Lên Đò Qua Sông Tới Bến Dốc Phong Đô',
    primaryRoute: 'old_pier_to_fengdu',
    secondaryRoute: 'old_pier_to_willow',
    secondaryLabelKey: 'wangchuan_board_ferry_willow',
    secondaryLabel: 'Đi Đò Tới Mỏm Đá Liễu Rủ',
  });

  const interactWillowPier = makePierInteractable({
    id: 'ferry_board_willow_pier',
    pierId: 'willow_promontory',
    pos: PIER_ANCHORS.willow_promontory.interactPos,
    labelKey: 'wangchuan_board_ferry_fengdu',
    label: 'Lên Đò Tới Bến Dốc Phong Đô',
    primaryRoute: 'willow_to_fengdu',
    secondaryRoute: 'willow_to_old_pier',
    secondaryLabelKey: 'wangchuan_board_ferry_south',
    secondaryLabel: 'Lên Đò Quay Về Bến Đá Cũ',
  });

  const interactFengduPier = makePierInteractable({
    id: 'ferry_board_fengdu_pier',
    pierId: 'fengdu_landing',
    pos: PIER_ANCHORS.fengdu_landing.interactPos,
    labelKey: 'wangchuan_board_ferry_south',
    label: 'Lên Đò Quay Về Bến Đá Cũ (Lối Rừng Trúc)',
    primaryRoute: 'fengdu_to_old_pier',
    secondaryRoute: null,
  });

  const interactables = [interactOldPier, interactWillowPier, interactFengduPier];

  if (scope) {
    scope.trackObject3D(boatGroup);
  }

  // Pre-build CatmullRomCurve3 splines for each route
  const curves = new Map();
  for (const [routeId, spec] of Object.entries(FERRY_ROUTES)) {
    const pts = spec.controlPoints.map((c) => new THREE.Vector3(c[0], c[1], c[2]));
    curves.set(routeId, new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5));
  }

  const state = {
    currentPier: 'old_stone_pier',
    inTransit: false,
    passengerOnBoard: false,
    activeRouteId: null,
    progress: 0,
    durationSec: 6.0,
    elapsed: 0,
    speed: 0,
    completedTrips: 0,
  };

  const _pt = new THREE.Vector3();
  const _tan = new THREE.Vector3();
  const _seatWorld = new THREE.Vector3();
  const _ferrymanWorld = new THREE.Vector3();
  const _gripWorldR = new THREE.Vector3();
  const _gripWorldL = new THREE.Vector3();
  const _poleWorldR = new THREE.Vector3();
  const _poleWorldL = new THREE.Vector3();
  const _leanQuat = new THREE.Quaternion();
  const _leanEuler = new THREE.Euler();

  function syncActorsOnDeck() {
    boatGroup.updateMatrixWorld(true);
    if (ferrymanAgent?.root) {
      _ferrymanWorld.set(-0.08, 0.34, -2.06).applyMatrix4(boatGroup.matrixWorld);
      ferrymanAgent.root.position.copy(_ferrymanWorld);
      // Slight natural boatman stance angle facing forward-starboard toward the sculling oar handle
      ferrymanAgent.root.rotation.y = boatGroup.rotation.y - 0.22;
      if (ferrymanAgent._fsm) {
        ferrymanAgent._fsm._socialLockTimer = 1.5; // keep Ferryman stationed on deck instead of walking onto water
      }
    }
  }

  function poseFerrymanOnDeck(dt = 0.016) {
    syncActorsOnDeck();
    if (!ferrymanAgent?.root) return;

    const ac = ferrymanAgent.animController;
    const targetClip = state.inTransit ? 'ferry_row_oar' : 'ferry_row_oar';
    if (ac) {
      const curBase = ac.getState?.()?.baseClip || '';
      if (curBase !== targetClip) {
        ac.playBase(targetClip, { fadeSec: 0.2, loop: true });
      }
      // Explicitly step Ferryman animation right on deck (prevents off-shore NavGrid frustum LOD skipping!)
      ac.update(Math.max(0.001, Math.min(0.05, Number(dt) || 0.016)), {
        distanceToCamera: 2.2,
        inFrustum: true,
        slope: 0,
      });
    }

    ferrymanAgent.root.updateMatrixWorld(true);
    boatGroup.updateMatrixWorld(true);

    // Couple rhythmic wave-rowing torso push/pull lean to oar stroke phase
    const bones = ac?.profile?.bonesByName || ferrymanAgent.ik?.bonesByName || null;
    const freq = state.inTransit ? 3.2 : 1.35;
    const amp = state.inTransit ? 1.0 : 0.38;
    const strokeSin = Math.sin(state.elapsed * freq);
    const strokeCos = Math.cos(state.elapsed * freq);

    if (bones?.spine_01) {
      _leanEuler.set(0.14 * amp * strokeCos + 0.08, -0.10 * amp * strokeSin, 0.04 * amp * strokeSin);
      _leanQuat.setFromEuler(_leanEuler);
      bones.spine_01.quaternion.multiply(_leanQuat);
      bones.spine_01.updateMatrixWorld(true);
    }

    // Lock both hands (`hand_r` & `hand_l`) directly onto the moving wooden oar shaft via analytical TwoBoneIK!
    const ik = ferrymanAgent.ik;
    if (ik && bones?.upperarm_r && bones?.lowerarm_r && bones?.hand_r) {
      oarGripRight.getWorldPosition(_gripWorldR);
      _poleWorldR.set(-0.65, -0.45, -0.55).applyQuaternion(ferrymanAgent.root.quaternion).normalize();
      ik.solveTwoBone(bones.upperarm_r, bones.lowerarm_r, bones.hand_r, _gripWorldR, _poleWorldR, 0.98);
    }
    if (ik && bones?.upperarm_l && bones?.lowerarm_l && bones?.hand_l) {
      oarGripLeft.getWorldPosition(_gripWorldL);
      _poleWorldL.set(0.55, -0.45, -0.45).applyQuaternion(ferrymanAgent.root.quaternion).normalize();
      ik.solveTwoBone(bones.upperarm_l, bones.lowerarm_l, bones.hand_l, _gripWorldL, _poleWorldL, 0.95);
    }
    ferrymanAgent.root.updateMatrixWorld(true);
  }

  syncActorsOnDeck();
  poseFerrymanOnDeck(0.016);

  const controller = {
    boatGroup,
    oarPivot,
    oarGripRight,
    oarGripLeft,
    lanternPivot,
    interactables,
    state,
    syncActorsOnDeck,
    poseFerrymanOnDeck,
    getState() {
      return {
        ...state,
        boatPosition: {
          x: Number(boatGroup.position.x.toFixed(3)),
          y: Number(boatGroup.position.y.toFixed(3)),
          z: Number(boatGroup.position.z.toFixed(3)),
        },
        boatYaw: Number(boatGroup.rotation.y.toFixed(3)),
      };
    },
    snapToPier(pierId) {
      const anchor = PIER_ANCHORS[pierId];
      if (!anchor) return false;
      state.currentPier = pierId;
      state.inTransit = false;
      state.passengerOnBoard = false;
      state.activeRouteId = null;
      state.progress = 0;
      state.speed = 0;
      boatGroup.position.set(anchor.boatMoorPos.x, anchor.boatMoorPos.y, anchor.boatMoorPos.z);
      boatGroup.rotation.set(0, anchor.boatMoorPos.yaw, 0);
      syncActorsOnDeck();
      return true;
    },
    boardRoute(routeId, playerAnchor, playerAnimController = null, { durationOverride = null, immediateCamera = false } = {}) {
      const spec = FERRY_ROUTES[routeId];
      const curve = curves.get(routeId);
      if (!spec || !curve || state.inTransit) return false;

      // Ensure skiff starts cleanly at departure pier mooring
      const startPt = curve.getPoint(0);
      const initTan = curve.getTangent(0);
      const initHeading = Math.atan2(initTan.x, initTan.z);
      boatGroup.position.copy(startPt);
      boatGroup.rotation.set(0, initHeading, 0);

      state.currentPier = spec.fromPier;
      state.inTransit = true;
      state.passengerOnBoard = true;
      state.activeRouteId = routeId;
      state.progress = 0;
      state.durationSec = Math.max(1.2, Number(durationOverride ?? spec.durationSec));
      state.speed = curve.getLength() / state.durationSec;

      if (ferrymanAgent?.animController) {
        ferrymanAgent.animController.playBase('ferry_row_oar', { fadeSec: 0.2, loop: true });
      }
      if (playerAnimController) {
        playerAnimController.playBase('idle_look_around', { fadeSec: 0.2, loop: true });
      }

      if (playerAnchor) {
        boatGroup.updateMatrixWorld(true);
        _seatWorld.set(0.0, 0.34, 0.35).applyMatrix4(boatGroup.matrixWorld);
        playerAnchor.position.copy(_seatWorld);
        playerAnchor.rotation.y = initHeading;
      }

      // Engage 38-degree high-angle river camera framing boat + glowing submerged memory reflections
      const camDir = kernel?.cameraDirector || null;
      const camYaw = initHeading + Math.PI; // camera looks along boat travel direction from 38-deg elevated angle behind/side
      camDir?.setRiverFerryMode?.(true, {
        pitchDeg: 38,
        distance: 7.4,
        fov: 58,
        yaw: camYaw + 0.32,
        immediate: immediateCamera,
      });

      eventBus?.emit?.('wangchuan:ferry-boarded', {
        routeId,
        fromPier: spec.fromPier,
        toPier: spec.toPier,
        cameraPitchDeg: 38,
      });
      return true;
    },
    disembark(playerAnchor, playerAnimController = null) {
      const spec = FERRY_ROUTES[state.activeRouteId];
      const destPierId = spec?.toPier || state.currentPier || 'fengdu_landing';
      const destAnchor = PIER_ANCHORS[destPierId] || PIER_ANCHORS.fengdu_landing;

      const completedRouteId = state.activeRouteId;
      state.currentPier = destPierId;
      state.inTransit = false;
      state.passengerOnBoard = false;
      state.activeRouteId = null;
      state.progress = 1;
      state.speed = 0;
      state.completedTrips += 1;

      if (playerAnchor) {
        playerAnchor.position.set(
          destAnchor.walkPos.x,
          destAnchor.walkPos.y,
          destAnchor.walkPos.z
        );
        playerAnchor.rotation.y = destAnchor.walkPos.yaw;
      }
      if (playerAnimController) {
        playerAnimController.playBase('idle_breathe', { fadeSec: 0.2, loop: true });
      }
      if (ferrymanAgent?.animController) {
        ferrymanAgent.animController.playBase('idle_look_around', { fadeSec: 0.25, loop: true });
      }

      kernel?.cameraDirector?.setRiverFerryMode?.(false, {
        restorePitch: 16 * (Math.PI / 180),
        restoreDistance: 4.2,
        restoreFov: 56,
      });

      if (completedRouteId) {
        saveStore?.recordFerryRide?.(completedRouteId, { slot: 'auto' });
      }

      syncActorsOnDeck();

      eventBus?.emit?.('wangchuan:ferry-disembarked', {
        routeId: completedRouteId,
        pierId: destPierId,
        walkPos: { ...destAnchor.walkPos },
      });
      return destAnchor;
    },
    update(dt, playerAnchor = null, playerAnimController = null) {
      const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));
      state.elapsed += safeDt;

      if (state.inTransit && state.activeRouteId) {
        const curve = curves.get(state.activeRouteId);
        state.progress = Math.min(1.0, state.progress + safeDt / state.durationSec);
        const eased = state.progress < 0.5
          ? 2 * state.progress * state.progress
          : 1 - Math.pow(-2 * state.progress + 2, 2) / 2;
        const sampleT = THREE.MathUtils.lerp(state.progress, eased, 0.35);

        curve.getPoint(sampleT, _pt);
        curve.getTangent(Math.min(0.999, sampleT), _tan);
        const heading = Math.atan2(_tan.x, _tan.z);

        const bob = Math.sin(state.elapsed * 2.1) * 0.032;
        boatGroup.position.set(_pt.x, WANGCHUAN_ELEVATIONS.WATER_Y + 0.03 + bob, _pt.z);
        boatGroup.rotation.y = heading;
        boatGroup.rotation.z = Math.sin(state.elapsed * 1.9) * 0.025;
        boatGroup.rotation.x = -0.018 + Math.cos(state.elapsed * 1.6) * 0.016;

        // Sculling figure-8 yuloh oar sweep synchronized with Ferryman's TwoBoneIK hands
        oarPivot.rotation.y = Math.sin(state.elapsed * 3.2) * 0.32;
        oarPivot.rotation.x = Math.cos(state.elapsed * 3.2) * 0.18;
        oarPivot.rotation.z = Math.sin(state.elapsed * 6.4) * 0.12;

        lanternPivot.rotation.z = Math.sin(state.elapsed * 2.8) * 0.08;
        lanternPivot.rotation.x = Math.cos(state.elapsed * 2.2) * 0.06;

        syncActorsOnDeck();

        if (state.passengerOnBoard && playerAnchor) {
          _seatWorld.set(0.0, 0.34, 0.35).applyMatrix4(boatGroup.matrixWorld);
          playerAnchor.position.copy(_seatWorld);
          playerAnchor.rotation.y = heading;
        }

        // Update CameraDirector follow yaw smoothly along river curve
        if (kernel?.cameraDirector?._ferryState?.active) {
          kernel.cameraDirector._ferryState.followYaw = heading + Math.PI + 0.32;
        }

        // Couple water shader uniforms for wake & submerged memory glow beneath hull
        const waterUniforms = materials.waterShader?.uniforms;
        if (waterUniforms) {
          waterUniforms.uBoatPos.value.copy(boatGroup.position);
          waterUniforms.uBoatDir.value.set(Math.sin(heading), Math.cos(heading));
          waterUniforms.uBoatSpeed.value = state.speed;
          waterUniforms.uBoatMemoryBoost.value = 1.25;
        }

        if (state.progress >= 1.0) {
          controller.disembark(playerAnchor, playerAnimController);
        }
      } else {
        // Gentle wave-balancing oar scull at pier mooring
        const bob = Math.sin(state.elapsed * 1.45) * 0.026;
        boatGroup.position.y = WANGCHUAN_ELEVATIONS.WATER_Y + 0.03 + bob;
        boatGroup.rotation.z = Math.sin(state.elapsed * 1.1) * 0.022;
        boatGroup.rotation.x = Math.cos(state.elapsed * 0.95) * 0.014;
        oarPivot.rotation.set(
          0.05 + Math.cos(state.elapsed * 1.35) * 0.07,
          Math.sin(state.elapsed * 1.35) * 0.14,
          Math.sin(state.elapsed * 2.7) * 0.05
        );
        lanternPivot.rotation.z = Math.sin(state.elapsed * 1.7) * 0.04;

        syncActorsOnDeck();

        const waterUniforms = materials.waterShader?.uniforms;
        if (waterUniforms) {
          waterUniforms.uBoatPos.value.copy(boatGroup.position);
          waterUniforms.uBoatSpeed.value = 0.0;
          waterUniforms.uBoatMemoryBoost.value = 0.55;
        }
      }
    },
  };

  return controller;
}
