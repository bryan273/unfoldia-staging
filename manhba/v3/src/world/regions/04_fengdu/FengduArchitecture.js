/**
 * FengduArchitecture
 * Multi-tier Phong Do Thanh urban architecture (180m x 140m visual footprint):
 * - 4 distinct traditional roof styles: Xie Shan (double hip-and-gable), Ma Tou Qiang (stepped gable),
 *   Ba Jiao Ting (octagonal pavilion spire), and Pai Lou (ornate street archway)
 * - Stepped stone plinths, tapered pilasters, balcony railings, dau cung brackets, flying eaves
 * - Material-merged static geometry batches + InstancedMesh (>= 180 glowing windows, >= 80 hanging lanterns)
 */

import * as THREE from '../../../../vendor/three/three.module.min.js';
import { mergeGeoBatch, applyWorldBoxUVs } from './FengduMaterials.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/regions/04_fengdu/FengduArchitecture',
  phase: 'VS-M4',
  regionId: 'reg_04_fengdu',
  responsibility: 'Multi-story Fengdu urban blocks, 4+ roof styles, Pai Lou, InstancedMesh windows and lanterns',
});

function createCollector() {
  return {
    stonePaving: [],
    darkMasonry: [],
    carvedGranite: [],
    obsidianBronze: [],
    mountainRock: [],
    vermilionTimber: [],
    darkTimber: [],
    goldTrim: [],
    slateRoof: [],
    windows: [], // { pos, rotY, sx, sy }
    lanterns: [], // { pos, scale }
  };
}

function pushGeo(bucket, geo, tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (sx !== 1 || sy !== 1 || sz !== 1) g.scale(sx, sy, sz);
  if (rx !== 0) g.rotateX(rx);
  if (ry !== 0) g.rotateY(ry);
  if (rz !== 0) g.rotateZ(rz);
  if (tx !== 0 || ty !== 0 || tz !== 0) g.translate(tx, ty, tz);
  bucket.push(g);
}

/**
 * Curved concave Chinese pitched roof slope with upturned flying eave horns (Phi Diem).
 */
function buildCurvedEaveRoofGeo(width, depth, height, eaveLift = 0.88) {
  const segX = 8;
  const segZ = 6;
  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const ridgeHalfW = Math.max(0.25, halfW * 0.62);

  const positions = [];
  const uvs = [];

  const evalPoint = (u, v, sideSign) => {
    // u in [-1, 1] along X; v in [0, 1] from ridge (0) to eave tip (1)
    const spanW = THREE.MathUtils.lerp(ridgeHalfW, halfW, v);
    const x = u * spanW;
    const z = sideSign * (v * halfD);
    // Concave sagging curve + upturned corner tip + -0.22m overhang skirt so zero sky gap shows under eaves
    const sag = Math.pow(1 - v, 1.55) * height;
    const cornerTurn = Math.pow(Math.abs(u), 2.2) * Math.pow(v, 2.0) * eaveLift;
    const y = -0.22 + sag + cornerTurn;
    return [x, y, z];
  };

  const emitQuad = (p00, p10, p11, p01, u0, u1, v0, v1) => {
    positions.push(...p00, ...p10, ...p11, ...p00, ...p11, ...p01);
    uvs.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  };

  for (const side of [-1, 1]) {
    for (let ix = 0; ix < segX; ix++) {
      const u0 = -1 + (ix / segX) * 2;
      const u1 = -1 + ((ix + 1) / segX) * 2;
      for (let iz = 0; iz < segZ; iz++) {
        const v0 = iz / segZ;
        const v1 = (iz + 1) / segZ;
        const p00 = evalPoint(u0, v0, side);
        const p10 = evalPoint(u1, v0, side);
        const p11 = evalPoint(u1, v1, side);
        const p01 = evalPoint(u0, v1, side);
        if (side > 0) {
          emitQuad(p00, p01, p11, p10, (u0 + 1) * 0.5, (u1 + 1) * 0.5, v0, v1);
        } else {
          emitQuad(p00, p10, p11, p01, (u0 + 1) * 0.5, (u1 + 1) * 0.5, v0, v1);
        }
      }
    }
  }

  // Side hip skirts (X = -/+ side)
  for (const endSign of [-1, 1]) {
    for (let iz = 0; iz < segZ; iz++) {
      const v0 = iz / segZ;
      const v1 = (iz + 1) / segZ;
      const pN0 = evalPoint(endSign, v0, -1);
      const pN1 = evalPoint(endSign, v1, -1);
      const pP0 = evalPoint(endSign, v0, 1);
      const pP1 = evalPoint(endSign, v1, 1);
      if (endSign > 0) {
        emitQuad(pN0, pP0, pP1, pN1, 0, 1, v0, v1);
      } else {
        emitQuad(pP0, pN0, pN1, pP1, 0, 1, v0, v1);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Octagonal upturned pavilion roof (Ba Jiao Ting) tier.
 */
function buildOctagonalRoofGeo(radiusBottom, radiusTop, height, eaveLift = 0.72) {
  const sides = 8;
  const rings = 4;
  const positions = [];
  const uvs = [];

  for (let s = 0; s < sides; s++) {
    const a0 = (s / sides) * Math.PI * 2 + Math.PI / 8;
    const a1 = ((s + 1) / sides) * Math.PI * 2 + Math.PI / 8;
    const aMid = (a0 + a1) * 0.5;
    for (let r = 0; r < rings; r++) {
      const t0 = r / rings;
      const t1 = (r + 1) / rings;
      const rad0 = THREE.MathUtils.lerp(radiusTop, radiusBottom, t0);
      const rad1 = THREE.MathUtils.lerp(radiusTop, radiusBottom, t1);
      const y0 = Math.pow(1 - t0, 1.45) * height + Math.pow(t0, 2.2) * eaveLift;
      const y1 = Math.pow(1 - t1, 1.45) * height + Math.pow(t1, 2.2) * eaveLift;

      // Slight radial flare at corners vs facet midpoint
      const cornerBoost0 = Math.pow(t0, 1.8) * 0.14 * radiusBottom;
      const cornerBoost1 = Math.pow(t1, 1.8) * 0.14 * radiusBottom;
      const p00 = [Math.cos(a0) * (rad0 + cornerBoost0), y0, Math.sin(a0) * (rad0 + cornerBoost0)];
      const p10 = [Math.cos(a1) * (rad0 + cornerBoost0), y0, Math.sin(a1) * (rad0 + cornerBoost0)];
      const p11 = [Math.cos(a1) * (rad1 + cornerBoost1), y1, Math.sin(a1) * (rad1 + cornerBoost1)];
      const p01 = [Math.cos(a0) * (rad1 + cornerBoost1), y1, Math.sin(a0) * (rad1 + cornerBoost1)];
      void aMid;

      positions.push(...p00, ...p11, ...p10, ...p00, ...p01, ...p11);
      uvs.push(0, t0, 1, t1, 1, t0, 0, t0, 0, t1, 1, t1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function addBracketCluster(collector, x, y, z, rotY = 0) {
  // Articulated Dau Cung corbel bracket + protruding Xa Go beam tail
  const xagoTail = new THREE.BoxGeometry(0.24, 0.22, 1.28);
  const b1 = new THREE.BoxGeometry(0.58, 0.22, 0.66);
  const b2 = new THREE.BoxGeometry(0.86, 0.22, 0.92);
  const b3 = new THREE.BoxGeometry(1.16, 0.22, 1.18);
  pushGeo(collector.goldTrim, xagoTail, x, y - 0.14, z, 0, rotY, 0);
  pushGeo(collector.vermilionTimber, b1, x, y, z, 0, rotY, 0);
  pushGeo(collector.goldTrim, b2, x, y + 0.20, z, 0, rotY, 0);
  pushGeo(collector.vermilionTimber, b3, x, y + 0.40, z, 0, rotY, 0);
  xagoTail.dispose();
  b1.dispose();
  b2.dispose();
  b3.dispose();
}

/**
 * Craggy displaced karst/mountain ridge geometry (replaces smooth cones).
 */
function buildCraggyMountainRidgeGeo({ radiusTop = 6, radiusBot = 28, height = 34, seed = 1, plateau = false } = {}) {
  const radialSegs = 14;
  const heightSegs = 6;
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBot, height, radialSegs, heightSegs, false);
  const pos = geo.attributes.position;
  const halfH = height * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 0.01) {
      if (!plateau && y > halfH - 0.1) {
        pos.setY(i, y + 1.8 + Math.sin(seed * 3.1) * 1.2);
      }
      continue;
    }
    const ang = Math.atan2(z, x);
    const hNorm = (y + halfH) / height; // 0 bottom .. 1 top
    const ridgeNoise =
      Math.sin(ang * 3 + seed * 1.7) * 0.22 +
      Math.cos(ang * 5 - seed * 2.3) * 0.14 +
      Math.sin(hNorm * 9.0 + ang * 2.0 + seed) * 0.09;
    const strataStep = (1 - hNorm) * (1 + ridgeNoise);
    const scaleR = plateau && hNorm > 0.88 ? 1.05 : Math.max(0.45, 0.72 + strataStep * 0.45);
    pos.setX(i, x * scaleR);
    pos.setZ(i, z * scaleR);
    if (!plateau || hNorm < 0.92) {
      pos.setY(i, y + Math.sin(ang * 4 + hNorm * 6 + seed) * 1.35 * (1 - Math.abs(hNorm - 0.5)));
    }
  }
  const nonIdx = geo.toNonIndexed();
  geo.dispose();
  nonIdx.computeVertexNormals();
  return nonIdx;
}

function addBalconyAndRailings(collector, cx, y, cz, w, d, facingRotY, { frontOnly = false } = {}) {
  const deckGeo = new THREE.BoxGeometry(w, 0.14, d);
  pushGeo(collector.darkTimber, deckGeo, cx, y, cz, 0, facingRotY, 0);
  deckGeo.dispose();

  const halfW = w * 0.5;
  const halfD = d * 0.5;
  const postGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.85, 6);
  const railGeo = new THREE.BoxGeometry(w - 0.1, 0.08, 0.08);
  const cosY = Math.cos(facingRotY);
  const sinY = Math.sin(facingRotY);
  const toWorld = (lx, lz) => [cx + lx * cosY + lz * sinY, cz - lx * sinY + lz * cosY];

  const sides = frontOnly ? [1] : [-1, 1];
  for (const s of sides) {
    const lz = s * (halfD - 0.08);
    const [rx, rz] = toWorld(0, lz);
    pushGeo(collector.vermilionTimber, railGeo, rx, y + 0.78, rz, 0, facingRotY, 0);
    pushGeo(collector.goldTrim, railGeo, rx, y + 0.42, rz, 0, facingRotY, 0);
    const postCount = Math.max(3, Math.round(w / 1.5) + 1);
    for (let i = 0; i < postCount; i++) {
      const lx = -halfW + 0.18 + (i / (postCount - 1)) * (w - 0.36);
      const [px, pz] = toWorld(lx, lz);
      pushGeo(collector.vermilionTimber, postGeo, px, y + 0.48, pz, 0, facingRotY, 0);
    }
  }
  postGeo.dispose();
  railGeo.dispose();
}

/**
 * Style 1 & 2: Multi-story Xie Shan (Double-tier Hip-and-Gable) or Ma Tou Qiang (Stepped Gable) Building.
 */
function buildMultiStoryBuilding(collector, {
  x,
  y = 0.20,
  z,
  width = 8.4,
  depth = 6.4,
  floors = 3,
  floorHeight = 2.95,
  rotY = 0,
  roofStyle = 'xie_shan', // 'xie_shan' | 'ma_tou_qiang'
  includeLanterns = true,
  windowFrontAndBack = true,
} = {}) {
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const localToWorld = (lx, ly, lz) => [
    x + lx * cosY + lz * sinY,
    y + ly,
    z - lx * sinY + lz * cosY,
  ];

  // 2-tier stepped stone plinth (anti-primitive podium)
  const plinth1 = new THREE.BoxGeometry(width + 0.85, 0.32, depth + 0.85);
  const plinth2 = new THREE.BoxGeometry(width + 0.42, 0.26, depth + 0.42);
  const [p1x, p1y, p1z] = localToWorld(0, 0.16, 0);
  const [p2x, p2y, p2z] = localToWorld(0, 0.45, 0);
  pushGeo(collector.carvedGranite, plinth1, p1x, p1y, p1z, 0, rotY, 0);
  pushGeo(collector.obsidianBronze, plinth2, p2x, p2y, p2z, 0, rotY, 0);
  plinth1.dispose();
  plinth2.dispose();

  const baseBodyY = 0.58;
  const totalWallH = floors * floorHeight;

  // Main masonry core recessed behind columns
  const wallGeo = new THREE.BoxGeometry(width - 0.35, totalWallH, depth - 0.35);
  const [wx, wy, wz] = localToWorld(0, baseBodyY + totalWallH * 0.5, 0);
  pushGeo(collector.darkMasonry, wallGeo, wx, wy, wz, 0, rotY, 0);
  wallGeo.dispose();

  // Tapered vermilion facade columns across bays
  const bayCount = Math.max(2, Math.round(width / 2.4));
  const colGeo = new THREE.CylinderGeometry(0.14, 0.19, totalWallH, 8);
  const colBaseGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.22, 8);
  for (let i = 0; i <= bayCount; i++) {
    const lx = -width * 0.5 + 0.22 + (i / bayCount) * (width - 0.44);
    for (const sideZ of [-depth * 0.5 + 0.14, depth * 0.5 - 0.14]) {
      const [cx, cy, cz] = localToWorld(lx, baseBodyY + totalWallH * 0.5, sideZ);
      pushGeo(collector.vermilionTimber, colGeo, cx, cy, cz, 0, rotY, 0);
      pushGeo(collector.carvedGranite, colBaseGeo, cx, y + baseBodyY + 0.11, cz, 0, rotY, 0);
    }
  }
  colGeo.dispose();
  colBaseGeo.dispose();

  // Per-floor timber crossbeams (Xa Go Phan Tang), dau cung brackets, balconies & glowing windows
  const beamGeo = new THREE.BoxGeometry(width + 0.58, 0.26, depth + 0.58);
  const sillGeo = new THREE.BoxGeometry(1.18, 0.12, 0.24);
  const ridgeRoof = buildCurvedEaveRoofGeo(width + 2.1, depth + 2.1, 1.75, 0.92);
  const lowerEaveRoof = buildCurvedEaveRoofGeo(width + 2.3, depth + 2.3, 0.92, 0.72);

  for (let f = 0; f < floors; f++) {
    const fy = baseBodyY + f * floorHeight;

    // Crossbeam band at floor ceiling
    const [bx, by, bz] = localToWorld(0, fy + floorHeight - 0.11, 0);
    pushGeo(collector.vermilionTimber, beamGeo, bx, by, bz, 0, rotY, 0);

    // Articulated Dau Cung brackets + Xa Go tails pushed +0.28m forward & -0.18m lower to catch lantern light
    for (let i = 0; i <= bayCount; i++) {
      const lx = -width * 0.5 + 0.25 + (i / bayCount) * (width - 0.50);
      const [kfx, kfy, kfz] = localToWorld(lx, fy + floorHeight - 0.40, depth * 0.5 + 0.36);
      addBracketCluster(collector, kfx, kfy, kfz, rotY);
      if (windowFrontAndBack) {
        const [kbx, kby, kbz] = localToWorld(lx, fy + floorHeight - 0.40, -depth * 0.5 - 0.36);
        addBracketCluster(collector, kbx, kby, kbz, rotY);
      }
    }

    // Balcony gallery on floor 1 and upper floors
    if (f >= 1) {
      const [balX, balY, balZ] = localToWorld(0, fy, depth * 0.5 + 0.52);
      addBalconyAndRailings(collector, balX, balY, balZ, width + 0.3, 1.05, rotY, { frontOnly: true });
      // Intermediate skirt roof eave above ground floor with solid soffit collar
      if (f === 1) {
        const skirtSoffit = new THREE.BoxGeometry(width + 0.95, 0.34, depth + 0.95);
        const [sx, sy, sz] = localToWorld(0, fy - 0.14, 0);
        pushGeo(collector.vermilionTimber, skirtSoffit, sx, sy, sz, 0, rotY, 0);
        skirtSoffit.dispose();
        const [ex, ey, ez] = localToWorld(0, fy - 0.06, 0);
        pushGeo(collector.slateRoof, lowerEaveRoof, ex, ey, ez, 0, rotY, 0);
      }
    }

    // Varied window & ground-floor carved doorway bays (breaks up uniform orange grids)
    const doorwayGeo = new THREE.BoxGeometry(1.38, floorHeight * 0.72, 0.24);
    const doorLintelGeo = new THREE.BoxGeometry(1.62, 0.24, 0.32);
    for (let b = 0; b < bayCount; b++) {
      const lx = -width * 0.5 + 0.22 + ((b + 0.5) / bayCount) * (width - 0.44);
      const winY = fy + floorHeight * 0.52;
      const winW = Math.min(1.15, (width - 0.8) / bayCount * 0.68) * 0.78;
      const winH = floorHeight * 0.54 * 0.74;

      const isGroundShopDoor = f === 0 && (b === Math.floor(bayCount / 2) || b % 2 === 1);
      if (isGroundShopDoor) {
        const [dx, dy, dz] = localToWorld(lx, fy + floorHeight * 0.36, depth * 0.5 - 0.10);
        const [tx, ty, tz] = localToWorld(lx, fy + floorHeight * 0.74, depth * 0.5 - 0.04);
        pushGeo(collector.darkTimber, doorwayGeo, dx, dy, dz, 0, rotY, 0);
        pushGeo(collector.goldTrim, doorLintelGeo, tx, ty, tz, 0, rotY, 0);
      } else {
        const [wfx, wfy, wfz] = localToWorld(lx, winY, depth * 0.5 - 0.12);
        collector.windows.push({ pos: [wfx, wfy, wfz], rotY, sx: winW, sy: winH });
        const [sfx, sfy, sfz] = localToWorld(lx, winY - winH * 0.5 - 0.06, depth * 0.5 - 0.08);
        pushGeo(collector.darkTimber, sillGeo, sfx, sfy, sfz, 0, rotY, 0);
      }

      if (windowFrontAndBack && !(f === 0 && b % 2 === 1)) {
        const [wbx, wby, wbz] = localToWorld(lx, winY, -depth * 0.5 + 0.12);
        collector.windows.push({ pos: [wbx, wby, wbz], rotY: rotY + Math.PI, sx: winW, sy: winH });
      }

      // Hanging eave lanterns on ground & upper floor front bays
      if (includeLanterns && (f === 0 || f === floors - 1) && b % 2 === 0) {
        const [lnx, lny, lnz] = localToWorld(lx, fy + floorHeight - 0.55, depth * 0.5 + 0.85);
        collector.lanterns.push({ pos: [lnx, lny, lnz], scale: 0.92 });
      }
    }
    doorwayGeo.dispose();
    doorLintelGeo.dispose();

    // Protruding carved wooden shopfront signboard & lantern arm on ground floor avenue facades
    if (includeLanterns && f === 0) {
      const signArmGeo = new THREE.BoxGeometry(0.14, 0.14, 1.35);
      const signBoardGeo = new THREE.BoxGeometry(0.14, 1.35, 0.62);
      const signFrameGeo = new THREE.BoxGeometry(0.18, 1.42, 0.68);
      for (const sx of [-width * 0.28, width * 0.28]) {
        const [ax, ay, az] = localToWorld(sx, fy + floorHeight - 0.45, depth * 0.5 + 0.75);
        const [bx, by, bz] = localToWorld(sx, fy + floorHeight - 1.15, depth * 0.5 + 1.12);
        pushGeo(collector.vermilionTimber, signArmGeo, ax, ay, az, 0, rotY, 0);
        pushGeo(collector.goldTrim, signFrameGeo, bx, by, bz, 0, rotY, 0);
        pushGeo(collector.obsidianBronze, signBoardGeo, bx, by, bz, 0, rotY, 0);
      }
      signArmGeo.dispose();
      signBoardGeo.dispose();
      signFrameGeo.dispose();
    }
  }

  const roofBaseY = baseBodyY + totalWallH;

  // Solid vermilion-gold dau cung architrave & eaves soffit slab flush under every building roof
  const mainSoffit = new THREE.BoxGeometry(width + 0.98, 0.42, depth + 0.98);
  const [msx, msy, msz] = localToWorld(0, roofBaseY - 0.04, 0);
  pushGeo(collector.vermilionTimber, mainSoffit, msx, msy, msz, 0, rotY, 0);
  mainSoffit.dispose();

  if (roofStyle === 'ma_tou_qiang') {
    // Stepped gable walls (Ma Tou Qiang) on left and right ends with slate cap tiles
    const tierCounts = 3;
    for (const endX of [-width * 0.5 + 0.12, width * 0.5 - 0.12]) {
      for (let t = 0; t < tierCounts; t++) {
        const stepD = depth + 0.6 - t * 1.35;
        const stepH = 0.72;
        const stepY = roofBaseY + t * 0.58 + stepH * 0.5;
        const gableGeo = new THREE.BoxGeometry(0.36, stepH, stepD);
        const capGeo = new THREE.BoxGeometry(0.54, 0.14, stepD + 0.24);
        const [gx, gy, gz] = localToWorld(endX, stepY, 0);
        const [cx, cy, cz] = localToWorld(endX, stepY + stepH * 0.5 + 0.05, 0);
        pushGeo(collector.darkMasonry, gableGeo, gx, gy, gz, 0, rotY, 0);
        pushGeo(collector.slateRoof, capGeo, cx, cy, cz, 0, rotY, 0);
        gableGeo.dispose();
        capGeo.dispose();
      }
    }
    const [rx, ry, rz] = localToWorld(0, roofBaseY + 0.05, 0);
    pushGeo(collector.slateRoof, ridgeRoof, rx, ry, rz, 0, rotY, 0);
  } else {
    // Double-tier Xie Shan (hip-and-gable) upper crown + lower eave skirt + golden ridge ornaments
    const [rx1, ry1, rz1] = localToWorld(0, roofBaseY + 0.02, 0);
    pushGeo(collector.slateRoof, lowerEaveRoof, rx1, ry1, rz1, 0, rotY, 0);

    const crownWallGeo = new THREE.BoxGeometry(width * 0.82, 1.35, depth * 0.76);
    const [cwx, cwy, cwz] = localToWorld(0, roofBaseY + 0.58, 0);
    pushGeo(collector.darkMasonry, crownWallGeo, cwx, cwy, cwz, 0, rotY, 0);
    crownWallGeo.dispose();

    const upperSoffit = new THREE.BoxGeometry(width * 0.88, 0.36, depth * 0.82);
    const [usx, usy, usz] = localToWorld(0, roofBaseY + 1.06, 0);
    pushGeo(collector.vermilionTimber, upperSoffit, usx, usy, usz, 0, rotY, 0);
    upperSoffit.dispose();

    const upperCrownRoof = buildCurvedEaveRoofGeo(width * 0.92 + 1.45, depth * 0.88 + 1.45, 1.65, 0.68);
    const [rx2, ry2, rz2] = localToWorld(0, roofBaseY + 0.96, 0);
    pushGeo(collector.slateRoof, upperCrownRoof, rx2, ry2, rz2, 0, rotY, 0);
    upperCrownRoof.dispose();

    // Ridge beam & Chi Wen horn finials
    const ridgeBeam = new THREE.BoxGeometry(width * 0.55, 0.24, 0.26);
    const finial = new THREE.ConeGeometry(0.18, 0.62, 6);
    const [rbx, rby, rbz] = localToWorld(0, roofBaseY + 2.62, 0);
    pushGeo(collector.goldTrim, ridgeBeam, rbx, rby, rbz, 0, rotY, 0);
    for (const endSign of [-1, 1]) {
      const [fx, fy, fz] = localToWorld(endSign * width * 0.28, roofBaseY + 2.88, 0);
      pushGeo(collector.goldTrim, finial, fx, fy, fz, 0, rotY, endSign * -0.28);
    }
    ridgeBeam.dispose();
    finial.dispose();
  }

  beamGeo.dispose();
  sillGeo.dispose();
  ridgeRoof.dispose();
  lowerEaveRoof.dispose();
}

/**
 * Style 3: Octagonal Spire Pavilion (Ba Jiao Ting) corner landmark watch/tea towers.
 */
function buildOctagonalPavilion(collector, {
  x,
  y = 0.20,
  z,
  radius = 3.6,
  tiers = 2,
  rotY = 0,
} = {}) {
  const base1 = new THREE.CylinderGeometry(radius + 0.65, radius + 0.9, 0.45, 8);
  const base2 = new THREE.CylinderGeometry(radius + 0.3, radius + 0.45, 0.35, 8);
  pushGeo(collector.carvedGranite, base1, x, y + 0.22, z, 0, rotY, 0);
  pushGeo(collector.obsidianBronze, base2, x, y + 0.62, z, 0, rotY, 0);
  base1.dispose();
  base2.dispose();

  let curY = y + 0.80;
  for (let t = 0; t < tiers; t++) {
    const r = radius * (1 - t * 0.24);
    const h = 3.1 - t * 0.45;
    const colGeo = new THREE.CylinderGeometry(0.13, 0.16, h, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8 + rotY;
      const cx = x + Math.cos(a) * (r - 0.35);
      const cz = z + Math.sin(a) * (r - 0.35);
      pushGeo(collector.vermilionTimber, colGeo, cx, curY + h * 0.5, cz);
    }
    colGeo.dispose();

    // Inner octagonal lantern chamber on upper tier
    const coreWall = new THREE.CylinderGeometry(r * 0.68, r * 0.70, h * 0.78, 8);
    pushGeo(collector.darkMasonry, coreWall, x, curY + h * 0.45, z, 0, rotY, 0);
    coreWall.dispose();

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + rotY;
      const wx = x + Math.cos(a) * (r * 0.68);
      const wz = z + Math.sin(a) * (r * 0.68);
      collector.windows.push({ pos: [wx, curY + h * 0.48, wz], rotY: -a + Math.PI * 0.5, sx: 0.95, sy: 1.35 });
    }

    const soffitGeo = new THREE.CylinderGeometry(r + 0.45, r + 0.32, 0.34, 8);
    pushGeo(collector.vermilionTimber, soffitGeo, x, curY + h - 0.08, z, 0, rotY, 0);
    soffitGeo.dispose();

    const roofGeo = buildOctagonalRoofGeo(r + 1.45, t === tiers - 1 ? 0.18 : r * 0.72, t === tiers - 1 ? 2.45 : 1.15, 0.78);
    pushGeo(collector.slateRoof, roofGeo, x, curY + h - 0.06, z, 0, rotY, 0);
    roofGeo.dispose();

    // Lanterns hung at alternating pavilion eaves
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 8 + rotY;
      collector.lanterns.push({
        pos: [x + Math.cos(a) * (r + 0.95), curY + h - 0.22, z + Math.sin(a) * (r + 0.95)],
        scale: 0.92,
      });
    }

    curY += h + (t === tiers - 1 ? 2.38 : 0.42);
  }

  // Golden lotus spire finial
  const spireBase = new THREE.SphereGeometry(0.28, 10, 8);
  const spireNeedle = new THREE.ConeGeometry(0.16, 1.05, 8);
  pushGeo(collector.goldTrim, spireBase, x, curY + 0.15, z);
  pushGeo(collector.goldTrim, spireNeedle, x, curY + 0.75, z);
  spireBase.dispose();
  spireNeedle.dispose();
}

/**
 * Style 4: Ornate Street Archway (Pai Lou) spanning Night Market Avenue / Southern Gate.
 */
function buildPaiLouArchway(collector, { x = 0, y = 0.20, z = 33.5, spanWidth = 12.2, rotY = 0 } = {}) {
  const halfSpan = spanWidth * 0.5;
  const sideX = halfSpan - 1.4;
  const colPositions = [-halfSpan, -sideX, sideX, halfSpan];
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const toW = (lx, ly, lz) => [x + lx * cosY + lz * sinY, y + ly, z - lx * sinY + lz * cosY];

  const drumGeo = new THREE.CylinderGeometry(0.45, 0.54, 0.65, 10);
  const mainColGeo = new THREE.CylinderGeometry(0.22, 0.26, 7.2, 10);
  const sideColGeo = new THREE.CylinderGeometry(0.19, 0.23, 5.8, 10);

  for (let i = 0; i < colPositions.length; i++) {
    const isInner = i === 1 || i === 2;
    const h = isInner ? 7.2 : 5.8;
    const [dx, dy, dz] = toW(colPositions[i], 0.32, 0);
    const [cx, cy, cz] = toW(colPositions[i], 0.65 + h * 0.5, 0);
    pushGeo(collector.carvedGranite, drumGeo, dx, dy, dz, 0, rotY, 0);
    pushGeo(collector.vermilionTimber, isInner ? mainColGeo : sideColGeo, cx, cy, cz, 0, rotY, 0);
  }
  drumGeo.dispose();
  mainColGeo.dispose();
  sideColGeo.dispose();

  // Horizontal carved lintels & plaque
  const mainBeam = new THREE.BoxGeometry(spanWidth + 1.2, 0.48, 0.52);
  const upperBeam = new THREE.BoxGeometry(sideX * 2 + 1.2, 0.44, 0.56);
  const plaqueGeo = new THREE.BoxGeometry(3.4, 1.15, 0.28);
  const [mbx, mby, mbz] = toW(0, 5.75, 0);
  const [ubx, uby, ubz] = toW(0, 7.25, 0);
  const [px, py, pz] = toW(0, 6.45, 0);
  pushGeo(collector.vermilionTimber, mainBeam, mbx, mby, mbz, 0, rotY, 0);
  pushGeo(collector.goldTrim, upperBeam, ubx, uby, ubz, 0, rotY, 0);
  pushGeo(collector.obsidianBronze, plaqueGeo, px, py, pz, 0, rotY, 0);
  mainBeam.dispose();
  upperBeam.dispose();
  plaqueGeo.dispose();

  // 3 Tiered Flying-Eave Pai Lou Roofs
  const centerRoof = buildCurvedEaveRoofGeo(sideX * 2 + 2.6, 2.5, 1.45, 0.85);
  const wingRoof = buildCurvedEaveRoofGeo(3.4, 2.1, 1.05, 0.68);
  const [crx, cry, crz] = toW(0, 7.65, 0);
  const [wlx, wly, wlz] = toW(-(halfSpan + sideX) * 0.5, 6.05, 0);
  const [wrx, wry, wrz] = toW((halfSpan + sideX) * 0.5, 6.05, 0);
  pushGeo(collector.slateRoof, centerRoof, crx, cry, crz, 0, rotY, 0);
  pushGeo(collector.slateRoof, wingRoof, wlx, wly, wlz, 0, rotY, 0);
  pushGeo(collector.slateRoof, wingRoof, wrx, wry, wrz, 0, rotY, 0);
  centerRoof.dispose();
  wingRoof.dispose();

  // Archway lanterns (skip center k=0 if low; keep flanking columns warm)
  for (const lx of [-sideX, sideX]) {
    const [l1x, l1y, l1z] = toW(lx, 5.15, 0.55);
    const [l2x, l2y, l2z] = toW(lx, 5.15, -0.55);
    collector.lanterns.push({ pos: [l1x, l1y, l1z], scale: 1.0 });
    collector.lanterns.push({ pos: [l2x, l2y, l2z], scale: 1.0 });
  }
}

export function buildFengduArchitecture(scene, materials, scope = null, { pailouGltf = null, towerGltf = null } = {}) {
  const group = new THREE.Group();
  group.name = 'FengduArchitecture';
  const collector = createCollector();

  const cameraColliders = [];
  const occludableMeshes = [];

  // 1. Multi-tier city ground terraces & Night Market Avenue paving (180m x 140m footprint)
  // Night Market Avenue (Z in [-14.0, 17.0], X in [-11.5, 11.5])
  const avenueDeck = new THREE.BoxGeometry(23.0, 0.60, 31.0);
  pushGeo(collector.stonePaving, avenueDeck, 0, -0.10, 1.5);
  avenueDeck.dispose();

  // East canal promenade & merchant plinth zone
  const eastProm = new THREE.BoxGeometry(28.0, 0.60, 34.0);
  pushGeo(collector.stonePaving, eastProm, 25.5, -0.10, 0.0);
  eastProm.dispose();

  // West merchant plinth behind dock
  const westMerchantDeck = new THREE.BoxGeometry(36.0, 0.60, 29.0);
  pushGeo(collector.stonePaving, westMerchantDeck, -29.5, -0.10, -1.5);
  westMerchantDeck.dispose();

  // Southern approach plaza & streets (Z in [27.0, 46.0])
  const southDeck = new THREE.BoxGeometry(92.0, 0.60, 20.0);
  pushGeo(collector.stonePaving, southDeck, 0, -0.10, 37.0);
  southDeck.dispose();

  // Outer hillside stepped city terraces split cleanly north & south of the canal (Z in [17, 27] stays 100% open!)
  const hillNorthGeo = new THREE.BoxGeometry(36.0, 3.40, 86.5);
  const hillSouthGeo = new THREE.BoxGeometry(36.0, 3.40, 42.5);
  pushGeo(collector.carvedGranite, hillNorthGeo, -72.0, 1.50, -26.75);
  pushGeo(collector.carvedGranite, hillNorthGeo, 72.0, 1.50, -26.75);
  pushGeo(collector.carvedGranite, hillSouthGeo, -72.0, 1.50, 48.75);
  pushGeo(collector.carvedGranite, hillSouthGeo, 72.0, 1.50, 48.75);
  hillNorthGeo.dispose();
  hillSouthGeo.dispose();

  // 2. Flanking 3-4 Story Night Market Avenue Buildings (strictly outside |X| >= 11.8 so stalls fit cleanly)
  const avenueBuildings = [
    { x: -16.8, z: 9.0, width: 9.2, depth: 7.4, floors: 3, rotY: Math.PI * 0.5, roofStyle: 'xie_shan' },
    { x: -16.8, z: 0.0, width: 8.8, depth: 7.2, floors: 4, rotY: Math.PI * 0.5, roofStyle: 'ma_tou_qiang' },
    { x: -16.8, z: -9.0, width: 9.2, depth: 7.4, floors: 3, rotY: Math.PI * 0.5, roofStyle: 'xie_shan' },
    { x: 16.8, z: 9.0, width: 9.2, depth: 7.4, floors: 3, rotY: -Math.PI * 0.5, roofStyle: 'ma_tou_qiang' },
    { x: 16.8, z: 0.0, width: 8.8, depth: 7.2, floors: 4, rotY: -Math.PI * 0.5, roofStyle: 'xie_shan' },
    { x: 16.8, z: -9.0, width: 9.2, depth: 7.4, floors: 3, rotY: -Math.PI * 0.5, roofStyle: 'ma_tou_qiang' },
  ];
  for (const b of avenueBuildings) {
    buildMultiStoryBuilding(collector, { ...b, y: 0.20 });
  }

  // 3. Southern canal-side tea houses & merchant halls (kept strictly outside |X| <= 26.0 so canal panorama stays 100% open)
  const southBuildings = [
    { x: -32.0, z: 35.5, width: 9.8, depth: 7.2, floors: 3, rotY: Math.PI, roofStyle: 'xie_shan' },
    { x: -44.0, z: 35.5, width: 9.2, depth: 7.2, floors: 4, rotY: Math.PI, roofStyle: 'ma_tou_qiang' },
    { x: 32.0, z: 35.5, width: 9.8, depth: 7.2, floors: 3, rotY: Math.PI, roofStyle: 'ma_tou_qiang' },
    { x: 44.0, z: 35.5, width: 9.2, depth: 7.2, floors: 4, rotY: Math.PI, roofStyle: 'xie_shan' },
  ];
  for (const b of southBuildings) {
    buildMultiStoryBuilding(collector, { ...b, y: 0.20 });
  }

  // 4. Outer hillside terraced skyline towers (multi-elevation urban depth like IMG_8355.PNG)
  const hillsideBlocks = [
    { x: -33.0, y: 0.20, z: -4.0, width: 10.0, depth: 8.0, floors: 4, rotY: Math.PI * 0.5, roofStyle: 'xie_shan' },
    { x: -33.0, y: 0.20, z: -22.0, width: 11.0, depth: 8.2, floors: 4, rotY: Math.PI * 0.45, roofStyle: 'ma_tou_qiang' },
    { x: 33.0, y: 0.20, z: -4.0, width: 10.0, depth: 8.0, floors: 4, rotY: -Math.PI * 0.5, roofStyle: 'ma_tou_qiang' },
    { x: 33.0, y: 0.20, z: -22.0, width: 11.0, depth: 8.2, floors: 4, rotY: -Math.PI * 0.45, roofStyle: 'xie_shan' },
    { x: -64.0, y: 3.20, z: -30.0, width: 12.0, depth: 9.0, floors: 4, rotY: Math.PI * 0.35, roofStyle: 'xie_shan' },
    { x: -64.0, y: 3.20, z: -8.0, width: 11.5, depth: 8.5, floors: 3, rotY: Math.PI * 0.5, roofStyle: 'ma_tou_qiang' },
    { x: -64.0, y: 3.20, z: 36.0, width: 11.5, depth: 8.5, floors: 3, rotY: Math.PI * 0.55, roofStyle: 'xie_shan' },
    { x: 64.0, y: 3.20, z: -30.0, width: 12.0, depth: 9.0, floors: 4, rotY: -Math.PI * 0.35, roofStyle: 'ma_tou_qiang' },
    { x: 64.0, y: 3.20, z: -8.0, width: 11.5, depth: 8.5, floors: 3, rotY: -Math.PI * 0.5, roofStyle: 'xie_shan' },
    { x: 64.0, y: 3.20, z: 36.0, width: 11.5, depth: 8.5, floors: 3, rotY: -Math.PI * 0.55, roofStyle: 'ma_tou_qiang' },
  ];
  for (const b of hillsideBlocks) {
    buildMultiStoryBuilding(collector, { ...b, includeLanterns: false, windowFrontAndBack: false });
  }

  // 5. Real Sculpted Craft QQ Multi-Story Ghost-City Towers (`fengdu_ghost_tower.glb`, 1 InstancedMesh draw call)
  //    Replaces procedural octagonal cones & giant Roblox cylinder mountains while letting `sky_fengdu_ink_panorama.webp` frame the dark mountain horizon!
  let towerSrcMesh = null;
  towerGltf?.scene?.traverse?.((n) => {
    if (n.isMesh && !towerSrcMesh) towerSrcMesh = n;
  });

  if (towerSrcMesh && towerSrcMesh.geometry) {
    const towerGeo = towerSrcMesh.geometry.clone();
    towerGeo.computeBoundingBox();
    const minY = towerGeo.boundingBox ? towerGeo.boundingBox.min.y : -0.499;
    towerGeo.translate(0, -minY, 0);
    towerGeo.computeVertexNormals();
    scope?.trackGeometry?.(towerGeo);

    const towerMat = towerSrcMesh.material ? towerSrcMesh.material.clone() : materials.darkMasonry;
    if (towerMat !== materials.darkMasonry) {
      towerMat.color = new THREE.Color(0xa6b2c0);
      towerMat.roughness = 0.72;
      towerMat.metalness = 0.10;
      scope?.trackMaterial?.(towerMat);
    }

    const towerPlacements = [
      { x: -21.5, y: 1.80, z: -31.5, rotY: 0.35, s: 12.2 },
      { x: 21.5, y: 1.80, z: -31.5, rotY: -0.35, s: 12.2 },
      { x: -31.0, y: 3.55, z: -46.5, rotY: 0.18, s: 14.5 },
      { x: 31.0, y: 3.55, z: -46.5, rotY: -0.18, s: 14.5 },
      { x: -19.8, y: 0.20, z: -6.5, rotY: Math.PI * 0.5, s: 11.4 },
      { x: 19.8, y: 0.20, z: -6.5, rotY: -Math.PI * 0.5, s: 11.4 },
      { x: -19.8, y: 0.20, z: 7.5, rotY: Math.PI * 0.5, s: 11.0 },
      { x: 19.8, y: 0.20, z: 7.5, rotY: -Math.PI * 0.5, s: 11.0 },
      { x: 25.0, y: 0.20, z: 12.5, rotY: -0.5, s: 11.8 },
      { x: 52.0, y: 0.20, z: 12.5, rotY: -Math.PI * 0.5, s: 12.6 },
    ];
    const towerInst = new THREE.InstancedMesh(towerGeo, towerMat, towerPlacements.length);
    towerInst.name = 'Fengdu_SculptedGhostTowers';
    towerInst.castShadow = true;
    towerInst.receiveShadow = true;
    const dummyTower = new THREE.Object3D();
    for (let i = 0; i < towerPlacements.length; i++) {
      const t = towerPlacements[i];
      dummyTower.position.set(t.x, t.y, t.z);
      dummyTower.rotation.set(0, t.rotY, 0);
      dummyTower.scale.setScalar(t.s);
      dummyTower.updateMatrix();
      towerInst.setMatrixAt(i, dummyTower.matrix);
      // Warm hanging eave palace lanterns on tower corners
      const rOff = t.s * 0.36;
      collector.lanterns.push({ pos: [t.x - rOff, t.y + t.s * 0.34, t.z + rOff], scale: 0.92 });
      collector.lanterns.push({ pos: [t.x + rOff, t.y + t.s * 0.34, t.z - rOff], scale: 0.92 });
    }
    towerInst.instanceMatrix.needsUpdate = true;
    group.add(towerInst);
  } else {
    buildOctagonalPavilion(collector, { x: -20.5, y: 1.80, z: -31.5, radius: 3.4, tiers: 3 });
    buildOctagonalPavilion(collector, { x: 20.5, y: 1.80, z: -31.5, radius: 3.4, tiers: 3 });
    buildOctagonalPavilion(collector, { x: 24.5, y: 0.20, z: 12.0, radius: 3.3, tiers: 3 });
    buildOctagonalPavilion(collector, { x: 52.0, y: 0.20, z: 12.5, radius: 3.6, tiers: 3 });
    buildOctagonalPavilion(collector, { x: 54.0, y: 0.20, z: 31.5, radius: 3.4, tiers: 3 });
  }

  // 6. Real Sculpted Craft QQ Carved Dragon Pailou Memorial Archways (`fengdu_pailou.glb`, 1 InstancedMesh draw call)
  let pailouSrcMesh = null;
  pailouGltf?.scene?.traverse?.((n) => {
    if (n.isMesh && !pailouSrcMesh) pailouSrcMesh = n;
  });

  if (pailouSrcMesh && pailouSrcMesh.geometry) {
    const pailouGeo = pailouSrcMesh.geometry.clone();
    // Raw GLB wide archway span is Z (0.998) and walk-through depth is X (0.361); rotate 90 deg so span is X!
    pailouGeo.rotateY(Math.PI * 0.5);
    pailouGeo.computeBoundingBox();
    const minY = pailouGeo.boundingBox ? pailouGeo.boundingBox.min.y : -0.446;
    pailouGeo.translate(0, -minY, 0);
    pailouGeo.computeVertexNormals();
    scope?.trackGeometry?.(pailouGeo);

    const pailouMat = pailouSrcMesh.material ? pailouSrcMesh.material.clone() : materials.carvedGranite;
    if (pailouMat !== materials.carvedGranite) {
      pailouMat.color = new THREE.Color(0xb2beca);
      pailouMat.roughness = 0.72;
      pailouMat.metalness = 0.12;
      scope?.trackMaterial?.(pailouMat);
    }

    const pailouPlacements = [
      { x: 0.0, y: 0.20, z: 33.5, rotY: 0, sx: 13.5, sy: 10.6, sz: 10.6 },
      { x: 0.0, y: 0.20, z: -12.0, rotY: 0, sx: 13.2, sy: 10.4, sz: 10.4 },
      { x: -29.5, y: 0.20, z: 15.2, rotY: Math.PI * 0.5, sx: 9.8, sy: 8.6, sz: 8.6 },
      { x: 64.0, y: 0.20, z: 22.0, rotY: Math.PI * 0.5, sx: 13.6, sy: 10.6, sz: 10.6 },
      { x: 0.0, y: -0.65, z: 51.2, rotY: 0, sx: 8.2, sy: 7.4, sz: 7.4 },
    ];
    const pailouInst = new THREE.InstancedMesh(pailouGeo, pailouMat, pailouPlacements.length);
    pailouInst.name = 'Fengdu_SculptedPailouGates';
    pailouInst.castShadow = true;
    pailouInst.receiveShadow = true;
    const dummyPailou = new THREE.Object3D();
    for (let i = 0; i < pailouPlacements.length; i++) {
      const p = pailouPlacements[i];
      dummyPailou.position.set(p.x, p.y, p.z);
      dummyPailou.rotation.set(0, p.rotY, 0);
      dummyPailou.scale.set(p.sx, p.sy, p.sz);
      dummyPailou.updateMatrix();
      pailouInst.setMatrixAt(i, dummyPailou.matrix);
      // Flanking carved Pailou archway lanterns
      const cosR = Math.cos(p.rotY);
      const sinR = Math.sin(p.rotY);
      const lx = p.sx * 0.28;
      collector.lanterns.push({ pos: [p.x - lx * cosR, p.y + p.sy * 0.48, p.z + lx * sinR], scale: 1.0 });
      collector.lanterns.push({ pos: [p.x + lx * cosR, p.y + p.sy * 0.48, p.z - lx * sinR], scale: 1.0 });
    }
    pailouInst.instanceMatrix.needsUpdate = true;
    group.add(pailouInst);
  } else {
    buildPaiLouArchway(collector, { x: 0, y: 0.20, z: 33.5, spanWidth: 12.2, rotY: 0 });
    buildPaiLouArchway(collector, { x: -29.5, y: 0.20, z: 15.2, spanWidth: 8.6, rotY: Math.PI * 0.5 });
    buildPaiLouArchway(collector, { x: 64.0, y: 0.20, z: 22.0, spanWidth: 12.8, rotY: Math.PI * 0.5 });
  }

  // 7. High overhead Night Market Avenue festoon lines (Y = 8.45 m, NO low center X = 0 lanterns!)
  // Plus flanking eave street-lantern posts along |X| = 6.8 m
  const catenaryCableGeo = new THREE.CylinderGeometry(0.025, 0.025, 16.5, 4);
  for (const lz of [9.0, 2.5, -4.0, -10.0]) {
    pushGeo(collector.darkTimber, catenaryCableGeo, 0, 8.55, lz, 0, 0, Math.PI * 0.5);
    for (const lx of [-6.4, -4.4, -2.4, 2.4, 4.4, 6.4]) {
      const u = lx / 7.5;
      const sag = (1 - u * u) * 0.45;
      collector.lanterns.push({ pos: [lx, 8.32 - sag, lz], scale: 0.90 });
    }
  }
  catenaryCableGeo.dispose();

  // Flanking shop-eave lanterns along |X| = 7.0 m (clear of center street sightlines)
  for (const sx of [-7.0, 7.0]) {
    for (const sz of [12.0, 4.0, -4.0, -12.0]) {
      collector.lanterns.push({ pos: [sx, 3.25, sz], scale: 0.85 });
    }
  }

  // 7b. Physical Connecting Corridor PATH_05 (South Riverbank Stepped Stone Slope: Z = +42.0 .. +52.0 -> Wangchuan River)
  {
    const slopeStepGeo = new THREE.BoxGeometry(6.8, 0.32, 1.05);
    const slopeCurbGeo = new THREE.BoxGeometry(0.45, 0.58, 1.08);
    for (let i = 0; i < 10; i++) {
      const sz = 42.4 + i * 0.96;
      const sy = 0.20 - (i / 9) * 0.85;
      pushGeo(collector.stonePaving, slopeStepGeo, 0, sy - 0.16, sz);
      pushGeo(collector.carvedGranite, slopeCurbGeo, -3.62, sy + 0.10, sz);
      pushGeo(collector.carvedGranite, slopeCurbGeo, 3.62, sy + 0.10, sz);
    }
    slopeStepGeo.dispose();
    slopeCurbGeo.dispose();

    // Boundary stele & wayside tea awning on East shoulder of PATH_05 (X = +5.4, Z = +45.5)
    const steleTablet = new THREE.BoxGeometry(0.85, 1.95, 0.24);
    pushGeo(collector.carvedGranite, steleTablet, -4.5, 0.95, 44.2, 0, 0.28, 0);
    steleTablet.dispose();

    const teaTerrace = new THREE.BoxGeometry(3.8, 0.95, 4.2);
    pushGeo(collector.stonePaving, teaTerrace, 5.5, -0.55, 46.2);
    teaTerrace.dispose();
    const teaPost = new THREE.CylinderGeometry(0.09, 0.11, 2.45, 7);
    for (const [px, pz] of [[4.0, 44.5], [7.0, 44.5], [4.0, 47.9], [7.0, 47.9]]) {
      pushGeo(collector.vermilionTimber, teaPost, px, 1.15, pz);
    }
    teaPost.dispose();
    const teaRoof = buildCurvedEaveRoofGeo(4.4, 4.8, 0.95, 0.45);
    pushGeo(collector.slateRoof, teaRoof, 5.5, 2.38, 46.2);
    teaRoof.dispose();
    collector.lanterns.push({ pos: [4.0, 2.05, 44.5], scale: 0.85 });

    // Stone lantern pillars at Z = +47.5 (River-Slope Archway at Z = +51.2 handled by Fengdu_SculptedPailouGates when loaded)
    if (!pailouSrcMesh) {
      buildPaiLouArchway(collector, { x: 0, y: -0.65, z: 51.2, spanWidth: 6.4, rotY: 0 });
    }
    collector.lanterns.push({ pos: [-3.8, 0.95, 47.5], scale: 0.85 });
    collector.lanterns.push({ pos: [3.8, 0.95, 47.5], scale: 0.85 });
  }

  // Apply crisp world-space ashlar, brick & mountain rock UVs before material merge
  for (const g of collector.carvedGranite) applyWorldBoxUVs(g, 2.4);
  for (const g of collector.darkMasonry) applyWorldBoxUVs(g, 2.4);
  for (const g of collector.mountainRock) applyWorldBoxUVs(g, 7.5);

  // Merge static geometry buckets by material (<= 9 draw calls for entire city shell!)
  const bucketMatMap = [
    ['stonePaving', materials.stonePaving, true],
    ['darkMasonry', materials.darkMasonry, true],
    ['carvedGranite', materials.carvedGranite, true],
    ['obsidianBronze', materials.obsidianBronze, true],
    ['mountainRock', materials.mountainRock || materials.carvedGranite, false],
    ['vermilionTimber', materials.vermilionTimber, true],
    ['darkTimber', materials.darkTimber, false],
    ['goldTrim', materials.goldTrim, false],
    ['slateRoof', materials.slateRoof, true],
  ];

  for (const [key, mat, isCollider] of bucketMatMap) {
    const merged = mergeGeoBatch(collector[key]);
    for (const g of collector[key]) g.dispose();
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.name = `Fengdu_Merged_${key}`;
    mesh.castShadow = key !== 'stonePaving';
    mesh.receiveShadow = true;
    group.add(mesh);
    if (isCollider) {
      cameraColliders.push(mesh);
    }
    if (key === 'slateRoof') {
      occludableMeshes.push(mesh);
    }
  }

  // 8. InstancedMesh for glowing lattice windows (>= 180 instances, 1 draw call)
  const winCount = collector.windows.length;
  const winGeo = new THREE.PlaneGeometry(1, 1);
  const winInst = new THREE.InstancedMesh(winGeo, materials.windowGlow, Math.max(1, winCount));
  winInst.name = 'Fengdu_InstancedWindows';
  const dummy = new THREE.Object3D();
  for (let i = 0; i < winCount; i++) {
    const w = collector.windows[i];
    dummy.position.set(w.pos[0], w.pos[1], w.pos[2]);
    dummy.rotation.set(0, w.rotY, 0);
    dummy.scale.set(w.sx, w.sy, 1);
    dummy.updateMatrix();
    winInst.setMatrixAt(i, dummy.matrix);
  }
  winInst.instanceMatrix.needsUpdate = true;
  group.add(winInst);

  // 9. InstancedMesh for hexagonal palace lanterns + crimson-gold silk tassels (>= 80 instances, 3 draw calls, zero lollipop spheres)
  const lanternCount = collector.lanterns.length;
  const lanternBodyGeo = new THREE.CylinderGeometry(0.19, 0.16, 0.42, 6);
  const lanternCapGeo = new THREE.ConeGeometry(0.28, 0.15, 6);
  lanternCapGeo.translate(0, 0.24, 0);
  const tasselGeo = new THREE.CylinderGeometry(0.042, 0.018, 0.42, 6);

  const lanternBodyInst = new THREE.InstancedMesh(lanternBodyGeo, materials.lanternGlow, Math.max(1, lanternCount));
  const lanternCapInst = new THREE.InstancedMesh(lanternCapGeo, materials.goldTrim, Math.max(1, lanternCount));
  const lanternTasselInst = new THREE.InstancedMesh(tasselGeo, materials.tasselCrimson, Math.max(1, lanternCount));
  lanternBodyInst.name = 'Fengdu_InstancedLanternBodies';
  lanternCapInst.name = 'Fengdu_InstancedLanternCaps';
  lanternTasselInst.name = 'Fengdu_InstancedLanternTassels';

  for (let i = 0; i < lanternCount; i++) {
    const l = collector.lanterns[i];
    const s = l.scale || 1.0;
    dummy.position.set(l.pos[0], l.pos[1], l.pos[2]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    lanternBodyInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(l.pos[0], l.pos[1] + 0.03 * s, l.pos[2]);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    lanternCapInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(l.pos[0], l.pos[1] - 0.42 * s, l.pos[2]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    lanternTasselInst.setMatrixAt(i, dummy.matrix);
  }
  lanternBodyInst.instanceMatrix.needsUpdate = true;
  lanternCapInst.instanceMatrix.needsUpdate = true;
  lanternTasselInst.instanceMatrix.needsUpdate = true;
  group.add(lanternBodyInst, lanternCapInst, lanternTasselInst);

  scene.add(group);
  if (scope) {
    scope.trackObject3D?.(group);
  }

  return {
    group,
    cameraColliders,
    occludableMeshes,
    stats: {
      windowInstances: winCount,
      lanternInstances: lanternCount,
      roofStyles: ['XieShan', 'MaTouQiang', 'BaJiaoTing', 'PaiLou'],
    },
  };
}
