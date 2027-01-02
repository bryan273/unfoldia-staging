/**
 * FengduPlazaAndAdmin
 * Floor 1 Spirit Aura Altar Plaza (Y = 1.80 m) with stepped octagonal altar,
 * glowing celadon-amber spirit fountain & rotating mist rings;
 * Floor 2 Upper Administrative District Forecourt (Y = 3.60 m) with grand staircase,
 * bronze braziers, and multi-story Tam Tang Lau magistrate palace + winged pavilions (up to Y = 18.5 m).
 */

import * as THREE from '../../../../vendor/three/three.module.min.js';
import { mergeGeoBatch, applyWorldBoxUVs } from './FengduMaterials.js';
import { FENGDU_ELEVATIONS } from './FengduCityLayout.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/regions/04_fengdu/FengduPlazaAndAdmin',
  phase: 'VS-M4',
  regionId: 'reg_04_fengdu',
  responsibility: 'Spirit Aura Altar Plaza, grand staircases, and Tam Tang Lau administrative facade',
});

function pushGeo(bucket, geo, tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (rx !== 0) g.rotateX(rx);
  if (ry !== 0) g.rotateY(ry);
  if (rz !== 0) g.rotateZ(rz);
  if (tx !== 0 || ty !== 0 || tz !== 0) g.translate(tx, ty, tz);
  bucket.push(g);
}

function buildCurvedRoof(width, depth, height, lift = 0.45) {
  const segX = 8;
  const segZ = 6;
  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const ridgeHalfW = halfW * 0.64;
  const positions = [];
  const uvs = [];

  const evalPt = (u, v, s) => [
    u * THREE.MathUtils.lerp(ridgeHalfW, halfW, v),
    -0.22 + Math.pow(1 - v, 1.5) * height + Math.pow(Math.abs(u), 2.1) * Math.pow(v, 2.0) * lift,
    s * v * halfD,
  ];
  const emitQuad = (p00, p10, p11, p01, u0, u1, v0, v1) => {
    positions.push(...p00, ...p10, ...p11, ...p00, ...p11, ...p01);
    uvs.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  };

  for (const s of [-1, 1]) {
    for (let ix = 0; ix < segX; ix++) {
      const u0 = -1 + (ix / segX) * 2;
      const u1 = -1 + ((ix + 1) / segX) * 2;
      for (let iz = 0; iz < segZ; iz++) {
        const v0 = iz / segZ;
        const v1 = (iz + 1) / segZ;
        const p00 = evalPt(u0, v0, s);
        const p10 = evalPt(u1, v0, s);
        const p11 = evalPt(u1, v1, s);
        const p01 = evalPt(u0, v1, s);
        if (s > 0) emitQuad(p00, p01, p11, p10, (u0 + 1) * 0.5, (u1 + 1) * 0.5, v0, v1);
        else emitQuad(p00, p10, p11, p01, (u0 + 1) * 0.5, (u1 + 1) * 0.5, v0, v1);
      }
    }
  }
  for (const endS of [-1, 1]) {
    for (let iz = 0; iz < segZ; iz++) {
      const v0 = iz / segZ;
      const v1 = (iz + 1) / segZ;
      const pN0 = evalPt(endS, v0, -1);
      const pN1 = evalPt(endS, v1, -1);
      const pP0 = evalPt(endS, v0, 1);
      const pP1 = evalPt(endS, v1, 1);
      if (endS > 0) emitQuad(pN0, pP0, pP1, pN1, 0, 1, v0, v1);
      else emitQuad(pP0, pN0, pN1, pP1, 0, 1, v0, v1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function addStaircase(buckets, { width, zStart, yStart, zEnd, yEnd, steps = 10, withDragonRamp = false }) {
  const dz = (zEnd - zStart) / steps;
  const dy = (yEnd - yStart) / steps;
  const treadGeo = new THREE.BoxGeometry(width, Math.abs(dy) + 0.36, Math.abs(dz) + 0.08);
  for (let i = 0; i < steps; i++) {
    const z = zStart + (i + 0.5) * dz;
    const y = yStart + (i + 0.5) * dy;
    pushGeo(buckets.paving, treadGeo, 0, y - 0.18, z);
  }
  treadGeo.dispose();

  // Flanking sloped stone cheek walls & balustrades
  const len = Math.hypot(zEnd - zStart, yEnd - yStart);
  const pitch = Math.atan2(yEnd - yStart, -(zEnd - zStart));
  const midZ = (zStart + zEnd) * 0.5;
  const midY = (yStart + yEnd) * 0.5;
  const cheekGeo = new THREE.BoxGeometry(0.45, 0.92, len + 0.5);
  for (const sx of [-width * 0.5 - 0.22, width * 0.5 + 0.22]) {
    pushGeo(buckets.granite, cheekGeo, sx, midY + 0.22, midZ, pitch, 0, 0);
  }
  cheekGeo.dispose();

  if (withDragonRamp) {
    const rampGeo = new THREE.BoxGeometry(1.75, 0.38, len + 0.3);
    pushGeo(buckets.gold, rampGeo, 0, midY + 0.04, midZ, pitch, 0, 0);
    rampGeo.dispose();
  }
}

export function buildFengduPlazaAndAdmin(scene, materials, scope = null, { dingGltf = null } = {}) {
  const group = new THREE.Group();
  group.name = 'FengduPlazaAndAdmin';

  const buckets = {
    paving: [],
    granite: [],
    masonry: [],
    obsidian: [],
    vermilion: [],
    gold: [],
    slate: [],
  };
  const windowSpecs = [];
  const lanternSpecs = [];
  const cameraColliders = [];

  // 1. Wide Staircase (Floor 0 Avenue Y=0.20 -> Floor 1 Plaza Y=1.80)
  addStaircase(buckets, {
    width: 10.6,
    zStart: -12.5,
    yStart: FENGDU_ELEVATIONS.AVENUE_Y,
    zEnd: -16.5,
    yEnd: FENGDU_ELEVATIONS.PLAZA_Y,
    steps: 9,
  });

  // 2. Spirit Aura Altar Plaza Terrace (Y = 1.80 m, X in [-28, 28], Z in [-34, -14])
  const plazaDeck = new THREE.BoxGeometry(56.0, 2.20, 20.4);
  pushGeo(buckets.paving, plazaDeck, 0, FENGDU_ELEVATIONS.PLAZA_Y - 1.10, -24.0);
  plazaDeck.dispose();

  // Plaza south retaining wall left/right of stair opening
  const retainLeft = new THREE.BoxGeometry(22.0, 2.15, 0.85);
  const retainRight = new THREE.BoxGeometry(22.0, 2.15, 0.85);
  pushGeo(buckets.granite, retainLeft, -16.8, 0.90, -14.2);
  pushGeo(buckets.granite, retainRight, 16.8, 0.90, -14.2);
  retainLeft.dispose();
  retainRight.dispose();

  // Central Spirit Aura Altar / Fountain at (0, 1.80, -23.5)
  const altarX = 0;
  const altarY = FENGDU_ELEVATIONS.PLAZA_Y;
  const altarZ = -23.5;

  const dais1 = new THREE.CylinderGeometry(3.85, 4.15, 0.36, 8);
  const dais2 = new THREE.CylinderGeometry(3.05, 3.30, 0.38, 8);
  const basinRim = new THREE.CylinderGeometry(2.25, 2.48, 0.52, 8);
  const basinLip = new THREE.CylinderGeometry(2.38, 2.28, 0.14, 8);
  const censerPlinth = new THREE.CylinderGeometry(0.92, 1.12, 0.42, 8);
  pushGeo(buckets.granite, dais1, altarX, altarY + 0.18, altarZ);
  pushGeo(buckets.obsidian, dais2, altarX, altarY + 0.55, altarZ);
  pushGeo(buckets.granite, basinRim, altarX, altarY + 0.98, altarZ);
  pushGeo(buckets.gold, basinLip, altarX, altarY + 1.28, altarZ);
  pushGeo(buckets.granite, censerPlinth, altarX, altarY + 1.35, altarZ);
  dais1.dispose();
  dais2.dispose();
  basinRim.dispose();
  basinLip.dispose();
  censerPlinth.dispose();

  // Real Sculpted Craft QQ Taotie Bronze Giant Tripod Censer (`fengdu_bronze_ding.glb`) replacing toy cylinder/spheres
  let dingSrcMesh = null;
  dingGltf?.scene?.traverse?.((n) => {
    if (n.isMesh && !dingSrcMesh) dingSrcMesh = n;
  });

  if (dingSrcMesh && dingSrcMesh.geometry) {
    const dingGeo = dingSrcMesh.geometry.clone();
    dingGeo.computeBoundingBox();
    const minY = dingGeo.boundingBox ? dingGeo.boundingBox.min.y : -0.497;
    dingGeo.translate(0, -minY, 0);
    dingGeo.computeVertexNormals();
    scope?.trackGeometry?.(dingGeo);

    const dingMat = dingSrcMesh.material ? dingSrcMesh.material.clone() : materials.obsidianBronze;
    if (dingMat !== materials.obsidianBronze) {
      dingMat.roughness = 0.44;
      dingMat.metalness = 0.72;
      scope?.trackMaterial?.(dingMat);
    }
    const dingMesh = new THREE.Mesh(dingGeo, dingMat);
    dingMesh.name = 'Fengdu_SculptedBronzeDing';
    dingMesh.position.set(altarX, altarY + 1.38, altarZ);
    dingMesh.scale.setScalar(2.38);
    dingMesh.castShadow = true;
    dingMesh.receiveShadow = true;
    group.add(dingMesh);
  } else {
    const legGeo = new THREE.CylinderGeometry(0.11, 0.08, 0.56, 8);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI * 0.5;
      pushGeo(
        buckets.gold,
        legGeo,
        altarX + Math.cos(a) * 0.48,
        altarY + 1.76,
        altarZ + Math.sin(a) * 0.48,
        Math.sin(a) * 0.18,
        0,
        -Math.cos(a) * 0.18
      );
    }
    legGeo.dispose();

    const cauldronBelly = new THREE.SphereGeometry(0.68, 16, 10);
    cauldronBelly.scale(1.0, 0.68, 1.0);
    const cauldronNeck = new THREE.CylinderGeometry(0.56, 0.64, 0.24, 16);
    pushGeo(buckets.obsidian, cauldronBelly, altarX, altarY + 2.15, altarZ);
    pushGeo(buckets.gold, cauldronNeck, altarX, altarY + 2.58, altarZ);
    cauldronBelly.dispose();
    cauldronNeck.dispose();
  }

  // 8 carved dark-stone balustrade posts around the Spirit Aura Altar (no bright yellow spheres)
  const cornerPostGeo = new THREE.CylinderGeometry(0.12, 0.15, 0.96, 6);
  const cornerCapGeo = new THREE.ConeGeometry(0.20, 0.22, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = altarX + Math.cos(a) * 3.35;
    const pz = altarZ + Math.sin(a) * 3.35;
    pushGeo(buckets.granite, cornerPostGeo, px, altarY + 0.82, pz);
    pushGeo(buckets.slate, cornerCapGeo, px, altarY + 1.38, pz);
  }
  cornerPostGeo.dispose();
  cornerCapGeo.dispose();

  // Twin Plaza Guardian Stone Lanterns at (-8.5, 1.80, -20.1) and (+8.5, 1.80, -20.1)
  const gBase = new THREE.BoxGeometry(1.15, 0.45, 1.15);
  const gShaft = new THREE.CylinderGeometry(0.24, 0.34, 2.25, 6);
  const gCap = new THREE.ConeGeometry(0.95, 0.68, 6);
  for (const gx of [-8.5, 8.5]) {
    const gz = -20.1;
    pushGeo(buckets.granite, gBase, gx, altarY + 0.22, gz);
    pushGeo(buckets.obsidian, gShaft, gx, altarY + 1.55, gz);
    pushGeo(buckets.slate, gCap, gx, altarY + 3.45, gz);
    lanternSpecs.push({ pos: [gx, altarY + 2.92, gz], scale: 1.35 });
  }
  gBase.dispose();
  gShaft.dispose();
  gCap.dispose();

  // 3. Grand Imperial Staircase (Floor 1 Plaza Y=1.80 -> Floor 2 Admin Forecourt Y=3.60)
  addStaircase(buckets, {
    width: 12.4,
    zStart: -31.5,
    yStart: FENGDU_ELEVATIONS.PLAZA_Y,
    zEnd: -35.5,
    yEnd: FENGDU_ELEVATIONS.ADMIN_Y,
    steps: 10,
    withDragonRamp: true,
  });

  // 4. Administrative District Forecourt Terrace (Y = 3.60 m, X in [-32, +32], Z in [-56, -33.5])
  const adminDeck = new THREE.BoxGeometry(64.0, 4.00, 22.8);
  pushGeo(buckets.paving, adminDeck, 0, FENGDU_ELEVATIONS.ADMIN_Y - 2.00, -45.0);
  adminDeck.dispose();

  const adminRetainL = new THREE.BoxGeometry(24.0, 2.2, 0.85);
  const adminRetainR = new THREE.BoxGeometry(24.0, 2.2, 0.85);
  pushGeo(buckets.granite, adminRetainL, -18.5, 2.55, -33.8);
  pushGeo(buckets.granite, adminRetainR, 18.5, 2.55, -33.8);
  adminRetainL.dispose();
  adminRetainR.dispose();

  // Twin Bronze Incense Braziers at (-7.0, 3.60, -38.0) and (+7.0, 3.60, -38.0)
  const brazierFoot = new THREE.CylinderGeometry(0.45, 0.65, 0.55, 8);
  const brazierBowl = new THREE.CylinderGeometry(0.72, 0.44, 0.72, 10);
  for (const bx of [-7.0, 7.0]) {
    pushGeo(buckets.obsidian, brazierFoot, bx, FENGDU_ELEVATIONS.ADMIN_Y + 0.27, -38.0);
    pushGeo(buckets.gold, brazierBowl, bx, FENGDU_ELEVATIONS.ADMIN_Y + 0.88, -38.0);
    lanternSpecs.push({ pos: [bx, FENGDU_ELEVATIONS.ADMIN_Y + 1.38, -38.0], scale: 0.9 });
  }
  brazierFoot.dispose();
  brazierBowl.dispose();

  // 5. Magistrate Palace Facade (Tam Tang Lau rising from Y=3.60 to Y=18.50 m)
  const palZ = -46.8;
  const palBaseY = FENGDU_ELEVATIONS.ADMIN_Y;

  // Palace stepped white-grey granite podium (3 tiers)
  const pTier1 = new THREE.BoxGeometry(26.0, 0.42, 10.5);
  const pTier2 = new THREE.BoxGeometry(24.0, 0.40, 9.5);
  const pTier3 = new THREE.BoxGeometry(22.0, 0.38, 8.6);
  pushGeo(buckets.granite, pTier1, 0, palBaseY + 0.21, palZ);
  pushGeo(buckets.obsidian, pTier2, 0, palBaseY + 0.62, palZ);
  pushGeo(buckets.granite, pTier3, 0, palBaseY + 1.01, palZ);
  pTier1.dispose();
  pTier2.dispose();
  pTier3.dispose();

  const floorStart = palBaseY + 1.20; // 4.80m
  const tierHeights = [4.0, 3.3, 2.8];
  const tierWidths = [20.4, 16.4, 12.2];
  const tierDepths = [7.6, 6.4, 5.2];

  let curY = floorStart;
  for (let t = 0; t < 3; t++) {
    const w = tierWidths[t];
    const d = tierDepths[t];
    const h = tierHeights[t];

    const coreWall = new THREE.BoxGeometry(w - 0.5, h, d - 0.5);
    pushGeo(buckets.masonry, coreWall, 0, curY + h * 0.5, palZ);
    coreWall.dispose();

    // Vermilion imperial pillars across front bay
    const bays = 6 - t;
    const colGeo = new THREE.CylinderGeometry(0.18, 0.22, h, 8);
    for (let i = 0; i <= bays; i++) {
      const cx = -w * 0.5 + 0.35 + (i / bays) * (w - 0.7);
      pushGeo(buckets.vermilion, colGeo, cx, curY + h * 0.5, palZ + d * 0.5 - 0.15);
    }
    colGeo.dispose();

    // Gold/vermilion crossbeam + stepped dau cung brackets + solid eaves soffit slab (eliminates sky gaps)
    const beamGeo = new THREE.BoxGeometry(w + 0.72, 0.30, d + 0.72);
    const soffitGeo = new THREE.BoxGeometry(w + 1.15, 0.46, d + 1.15);
    pushGeo(buckets.vermilion, beamGeo, 0, curY + h - 0.15, palZ);
    pushGeo(buckets.vermilion, soffitGeo, 0, curY + h - 0.02, palZ);
    beamGeo.dispose();
    soffitGeo.dispose();

    const brk1 = new THREE.BoxGeometry(0.56, 0.20, 0.62);
    const brk2 = new THREE.BoxGeometry(0.84, 0.20, 0.88);
    const xagoTail = new THREE.BoxGeometry(0.24, 0.20, 1.15);
    for (let i = 0; i <= bays; i++) {
      const cx = -w * 0.5 + 0.35 + (i / bays) * (w - 0.7);
      pushGeo(buckets.gold, xagoTail, cx, curY + h - 0.58, palZ + d * 0.5 + 0.38);
      pushGeo(buckets.gold, brk1, cx, curY + h - 0.46, palZ + d * 0.5 + 0.38);
      pushGeo(buckets.vermilion, brk2, cx, curY + h - 0.28, palZ + d * 0.5 + 0.46);
    }
    brk1.dispose();
    brk2.dispose();
    xagoTail.dispose();

    // Palace window bays (ground tier center 2 bays form the grand Magistrate Gate instead of windows)
    const gateDoorGeo = new THREE.BoxGeometry(2.1, h * 0.78, 0.28);
    const gateArchGeo = new THREE.BoxGeometry(5.6, 0.34, 0.42);
    for (let b = 0; b < bays; b++) {
      const wx = -w * 0.5 + 0.35 + ((b + 0.5) / bays) * (w - 0.7);
      const isCenterGate = t === 0 && (b === 2 || b === 3);
      if (isCenterGate) {
        pushGeo(buckets.obsidian, gateDoorGeo, wx, curY + h * 0.39, palZ + d * 0.5 - 0.08);
        if (b === 2) {
          pushGeo(buckets.gold, gateArchGeo, 0, curY + h * 0.80, palZ + d * 0.5 - 0.02);
        }
      } else {
        windowSpecs.push({
          pos: [wx, curY + h * 0.52, palZ + d * 0.5 - 0.12],
          rotY: 0,
          sx: Math.min(1.45, (w / bays) * 0.65) * 0.78,
          sy: h * 0.56 * 0.74,
        });
      }
      if (t === 0 && b % 2 === 0) {
        lanternSpecs.push({ pos: [wx, curY + h - 0.55, palZ + d * 0.5 + 0.86], scale: 1.12 });
      }
    }
    gateDoorGeo.dispose();
    gateArchGeo.dispose();

    // Tiered dramatic upturned flying-eave roof (Phi Diem) seated flush on soffit
    const roof = buildCurvedRoof(w + 3.2, d + 3.0, t === 2 ? 2.75 : 1.35, 0.96);
    pushGeo(buckets.slate, roof, 0, curY + h - 0.02, palZ);
    roof.dispose();

    if (t < 2) {
      const stepFrieze = new THREE.BoxGeometry(tierWidths[t + 1] + 0.2, 0.44, tierDepths[t + 1] + 0.2);
      pushGeo(buckets.gold, stepFrieze, 0, curY + h + 0.18, palZ);
      stepFrieze.dispose();
    }

    curY += h + (t === 2 ? 2.72 : 0.22);
  }

  // Palace ridge beam & golden dragon finials at Y ~ 18.5 m
  const ridgeGeo = new THREE.BoxGeometry(8.4, 0.32, 0.34);
  const finialGeo = new THREE.ConeGeometry(0.24, 0.78, 6);
  pushGeo(buckets.gold, ridgeGeo, 0, curY + 0.16, palZ);
  pushGeo(buckets.gold, finialGeo, -4.2, curY + 0.52, palZ, 0, 0, 0.25);
  pushGeo(buckets.gold, finialGeo, 4.2, curY + 0.52, palZ, 0, 0, -0.25);
  ridgeGeo.dispose();
  finialGeo.dispose();

  // Flanking Winged Pavilions at X = -17.5 and X = +17.5, Z = -44.2
  for (const side of [-1, 1]) {
    const wx = side * 17.5;
    const wz = -44.2;
    const wingBase = new THREE.BoxGeometry(8.6, 0.65, 7.2);
    const wingBody = new THREE.BoxGeometry(7.6, 5.4, 6.2);
    const wingSoffit = new THREE.BoxGeometry(8.8, 0.48, 7.3);
    const wingRoof = buildCurvedRoof(10.0, 8.2, 2.05, 0.82);
    pushGeo(buckets.granite, wingBase, wx, palBaseY + 0.32, wz);
    pushGeo(buckets.masonry, wingBody, wx, palBaseY + 3.35, wz);
    pushGeo(buckets.gold, wingSoffit, wx, palBaseY + 5.95, wz);
    pushGeo(buckets.slate, wingRoof, wx, palBaseY + 5.90, wz);
    wingBase.dispose();
    wingBody.dispose();
    wingSoffit.dispose();
    wingRoof.dispose();

    // Wing dau cung brackets + protruding xa go tails (+0.28m forward & -0.18m lower)
    const wBrk1 = new THREE.BoxGeometry(0.58, 0.20, 0.62);
    const wBrk2 = new THREE.BoxGeometry(0.82, 0.20, 0.80);
    const wXago = new THREE.BoxGeometry(0.24, 0.20, 1.12);
    for (const ox of [-2.4, 0, 2.4]) {
      pushGeo(buckets.gold, wXago, wx + ox, palBaseY + 5.32, wz + 3.44);
      pushGeo(buckets.vermilion, wBrk1, wx + ox, palBaseY + 5.44, wz + 3.44);
      pushGeo(buckets.gold, wBrk2, wx + ox, palBaseY + 5.62, wz + 3.52);
    }
    wBrk1.dispose();
    wBrk2.dispose();
    wXago.dispose();

    // Connecting covered corridor (Hoi Lang)
    const corrWall = new THREE.BoxGeometry(4.2, 3.2, 2.8);
    const corrSoffit = new THREE.BoxGeometry(4.8, 0.38, 3.4);
    const corrRoof = buildCurvedRoof(5.4, 4.0, 1.05, 0.35);
    pushGeo(buckets.vermilion, corrWall, side * 12.2, palBaseY + 2.2, -45.4);
    pushGeo(buckets.gold, corrSoffit, side * 12.2, palBaseY + 3.74, -45.4);
    pushGeo(buckets.slate, corrRoof, side * 12.2, palBaseY + 3.68, -45.4);
    corrWall.dispose();
    corrSoffit.dispose();
    corrRoof.dispose();

    const wingDoorGeo = new THREE.BoxGeometry(1.15, 2.15, 0.24);
    for (const wy of [palBaseY + 2.2, palBaseY + 4.7]) {
      for (const ox of [-1.8, 0, 1.8]) {
        if (wy < palBaseY + 3.0 && ox === 0) {
          pushGeo(buckets.obsidian, wingDoorGeo, wx, palBaseY + 1.72, wz + 3.05);
        } else {
          windowSpecs.push({ pos: [wx + ox, wy, wz + 3.15], rotY: 0, sx: 1.1 * 0.78, sy: 1.5 * 0.74 });
        }
      }
    }
    wingDoorGeo.dispose();
    lanternSpecs.push({ pos: [wx - 2.4, palBaseY + 5.3, wz + 3.6], scale: 1.1 });
    lanternSpecs.push({ pos: [wx + 2.4, palBaseY + 5.3, wz + 3.6], scale: 1.1 });
  }

  for (const g of buckets.granite) applyWorldBoxUVs(g, 2.4);
  for (const g of buckets.masonry) applyWorldBoxUVs(g, 2.4);

  // Merge static buckets by material
  const matPairs = [
    ['paving', buckets.paving, materials.stonePaving, false],
    ['granite', buckets.granite, materials.carvedGranite, true],
    ['masonry', buckets.masonry, materials.darkMasonry, true],
    ['obsidian', buckets.obsidian, materials.obsidianBronze, true],
    ['vermilion', buckets.vermilion, materials.vermilionTimber, true],
    ['gold', buckets.gold, materials.goldTrim, false],
    ['slate', buckets.slate, materials.slateRoof, true],
  ];
  for (const [label, list, mat, isCollider] of matPairs) {
    const merged = mergeGeoBatch(list);
    for (const g of list) g.dispose();
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.name = `Fengdu_PlazaAdmin_${label}`;
    mesh.castShadow = label !== 'paving';
    mesh.receiveShadow = true;
    group.add(mesh);
    if (isCollider) cameraColliders.push(mesh);
  }

  // Instanced palace windows & lanterns
  const dummy = new THREE.Object3D();
  if (windowSpecs.length > 0) {
    const winGeo = new THREE.PlaneGeometry(1, 1);
    const winInst = new THREE.InstancedMesh(winGeo, materials.windowGlow, windowSpecs.length);
    winInst.name = 'Fengdu_PlazaAdmin_Windows';
    for (let i = 0; i < windowSpecs.length; i++) {
      const w = windowSpecs[i];
      dummy.position.set(w.pos[0], w.pos[1], w.pos[2]);
      dummy.rotation.set(0, w.rotY, 0);
      dummy.scale.set(w.sx, w.sy, 1);
      dummy.updateMatrix();
      winInst.setMatrixAt(i, dummy.matrix);
    }
    winInst.instanceMatrix.needsUpdate = true;
    group.add(winInst);
  }

  if (lanternSpecs.length > 0) {
    const lGeo = new THREE.CylinderGeometry(0.22, 0.18, 0.48, 6);
    const lCapGeo = new THREE.ConeGeometry(0.32, 0.16, 6);
    lCapGeo.translate(0, 0.28, 0);
    const lInst = new THREE.InstancedMesh(lGeo, materials.lanternGlow, lanternSpecs.length);
    const lCapInst = new THREE.InstancedMesh(lCapGeo, materials.obsidianBronze, lanternSpecs.length);
    lInst.name = 'Fengdu_PlazaAdmin_Lanterns';
    lCapInst.name = 'Fengdu_PlazaAdmin_LanternCaps';
    for (let i = 0; i < lanternSpecs.length; i++) {
      const l = lanternSpecs[i];
      dummy.position.set(l.pos[0], l.pos[1], l.pos[2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(l.scale || 1);
      dummy.updateMatrix();
      lInst.setMatrixAt(i, dummy.matrix);
      lCapInst.setMatrixAt(i, dummy.matrix);
    }
    lInst.instanceMatrix.needsUpdate = true;
    lCapInst.instanceMatrix.needsUpdate = true;
    group.add(lInst, lCapInst);
  }

  // Sculpted Spirit Aura Fountain base basin + eerie spirit-fire hovering ABOVE the mouth of `fengdu_bronze_ding.glb` (zero belly clipping!)
  const basinSurfaceGeo = new THREE.CircleGeometry(2.12, 16);
  basinSurfaceGeo.rotateX(-Math.PI * 0.5);
  const basinSurface = new THREE.Mesh(basinSurfaceGeo, materials.spiritCeladon);
  basinSurface.name = 'Fengdu_SpiritBasinWater';
  basinSurface.position.set(altarX, altarY + 1.26, altarZ);
  group.add(basinSurface);

  const jewelBaseY = dingSrcMesh ? altarY + 3.92 : altarY + 3.22;
  const upperHaloBaseY = dingSrcMesh ? altarY + 3.68 : altarY + 2.86;

  const lotusJewelGeo = new THREE.OctahedronGeometry(0.18, 1);
  const lotusJewel = new THREE.Mesh(lotusJewelGeo, materials.spiritCeladon);
  lotusJewel.name = 'Fengdu_SpiritLotusJewel';
  lotusJewel.position.set(altarX, jewelBaseY, altarZ);
  group.add(lotusJewel);

  const auraHaloLowerGeo = new THREE.RingGeometry(1.38, 1.96, 24);
  auraHaloLowerGeo.rotateX(-Math.PI * 0.5);
  const auraHaloLower = new THREE.Mesh(auraHaloLowerGeo, materials.spiritMistRing);
  auraHaloLower.position.set(altarX, altarY + 1.32, altarZ);
  group.add(auraHaloLower);

  const auraHaloUpperGeo = new THREE.RingGeometry(0.42, 0.86, 24);
  auraHaloUpperGeo.rotateX(-Math.PI * 0.5);
  const auraHaloUpper = new THREE.Mesh(auraHaloUpperGeo, materials.spiritAmberMist);
  auraHaloUpper.position.set(altarX, upperHaloBaseY, altarZ);
  group.add(auraHaloUpper);

  scene.add(group);
  if (scope) {
    scope.trackObject3D?.(group);
  }

  let elapsed = 0;
  return {
    group,
    cameraColliders,
    update(dt) {
      elapsed += Math.min(0.1, Math.max(0, Number(dt) || 0));
      lotusJewel.rotation.y = elapsed * 0.75;
      lotusJewel.position.y = jewelBaseY + Math.sin(elapsed * 1.8) * 0.05;
      const pulse = 1.0 + Math.sin(elapsed * 1.8) * 0.05;
      auraHaloLower.scale.set(pulse, 1, pulse);
      auraHaloLower.rotation.y = elapsed * 0.35;
      auraHaloUpper.rotation.y = -elapsed * 0.45;
      auraHaloUpper.position.y = upperHaloBaseY + Math.cos(elapsed * 1.4) * 0.04;
    },
  };
}
