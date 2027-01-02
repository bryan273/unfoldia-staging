/**
 * WangchuanLandmarks
 * Sculpted ancient-fantasy landmarks and physical corridors for Map 06 Vong Xuyen Ha (reg_06_wangchuan):
 * 1. Vast Luminous River Basin (280m x 240m custom GLSL ShaderMaterial water surface, >65% vista coverage)
 * 2. Fluted Karst Limestone Cliffs & 3-Tier Luminous Turquoise-Jade Waterfalls (Thac Lam Ngoc) + mist spray
 * 3. Misty Mid-River Islets (Dao Nho) with carved moon-arch stone bridge, glowing spirit reeds & lotus blossoms
 * 4. Weeping Willow Promontory (Mom Da Lieu Ru): stepped cliff + gnarled multi-branch TubeGeometry willow +
 *    340 hanging bioluminescent willow frond ribbons (zero primitive sphere trees!)
 * 5. Old Stone Pier (Ben Da Cu), Willow Landing & Fengdu Landing: carved stone steps, chamfered bollards with
 *    helical coiled rope, swept flying-eave (Feiyan) riverside lantern posts, and Salvaged Relic Mooring
 * 6. 96 Drifting River Lotus Lanterns (Hoa Dang Troi) via InstancedMesh with warm-amber/cyan candle flicker
 * 7. PATH_06 Physical Misty Bamboo-Grove Flagstone Corridor (jointed bamboo culms with node rings + archway)
 * 8. PATH_05 Physical Fengdu Stepped Stone Slope Corridor (stone steps, boundary stele, wayside tea awning, gate)
 */

import * as THREE from '../../../../vendor/three/three.module.min.js';
import { mergeGeoBatch, applyWorldTriplanarUVs } from './WangchuanMaterials.js';
import {
  WANGCHUAN_ELEVATIONS,
  samplePath06Height,
  samplePath05Height,
  sampleWillowPromontoryHeight,
} from './WangchuanLayout.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/regions/06_wangchuan/WangchuanLandmarks',
  phase: 'VS-M5',
  regionId: 'reg_06_wangchuan',
  responsibility: 'Sculpted Wangchuan river basin, karst waterfalls, willow promontory, piers, lotus lanterns, PATH_05 & PATH_06',
});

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
 * Builds a sculpted fluted karst limestone peak (multi-lobed vertical erosion ridges + terraced rock strata).
 */
function buildFlutedKarstPeakGeo(baseRadius, height, seedPhase = 0) {
  const radialSegs = 18;
  const heightSegs = 14;
  const geo = new THREE.CylinderGeometry(baseRadius * 0.16, baseRadius, height, radialSegs, heightSegs, false);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const uY = (vy + height * 0.5) / height; // 0 at base, 1 at summit
    const theta = Math.atan2(vz, vx);
    const r = Math.hypot(vx, vz);

    if (r > 0.001) {
      // Guilin / Wangchuan vertical karst fluting + stepped horizontal limestone strata
      const flute = 1.0
        + 0.24 * Math.sin(theta * 5.0 + seedPhase)
        + 0.14 * Math.cos(theta * 9.0 - seedPhase * 1.7 + uY * 2.4);
      const strata = 1.0 + 0.09 * Math.sin(uY * Math.PI * 11.0);
      // Slight dramatic mid-cliff overhang bulge typical of karst pillars
      const karstBulge = 1.0 + Math.sin(uY * Math.PI) * 0.28;
      const scaleR = flute * strata * karstBulge;
      pos.setX(i, vx * scaleR);
      pos.setZ(i, vz * scaleR);
    }
    // Irregular craggy summit crest
    if (uY > 0.82) {
      const crestOffset = Math.sin(theta * 3.0 + seedPhase) * height * 0.06 * ((uY - 0.82) / 0.18);
      pos.setY(i, vy + crestOffset);
    }
  }
  geo.translate(0, height * 0.5 - 0.8, 0);
  geo.computeVertexNormals();
  return applyWorldTriplanarUVs(geo, 0.16);
}

/**
 * Builds a sculpted flat-topped stepped karst outcrop for mid-river islets & promontory shelves.
 */
function buildLayeredRockOutcropGeo(radiusX, radiusZ, height, seedPhase = 0) {
  const geo = new THREE.CylinderGeometry(1.0, 1.18, height, 14, 5, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const theta = Math.atan2(vz, vx);
    const uY = (vy + height * 0.5) / height;
    const lobe = 1.0 + 0.18 * Math.sin(theta * 4.0 + seedPhase) + 0.11 * Math.cos(theta * 7.0 - seedPhase);
    const stepShelf = 1.0 - Math.floor(uY * 3.0) * 0.07;
    pos.setX(i, vx * radiusX * lobe * stepShelf);
    pos.setZ(i, vz * radiusZ * lobe * stepShelf);
  }
  geo.computeVertexNormals();
  return applyWorldTriplanarUVs(geo, 0.28);
}

/**
 * Builds a swept flying-eave (Feiyan) curved pagoda/pavilion roof (never a flat slab!).
 */
function buildFlyingEaveRoofGeo(spanX, spanZ, riseH, sides = 4) {
  const layers = 6;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iy = 0; iy <= layers; iy++) {
    const t = iy / layers; // 0 = outer upturned eave rim, 1 = central finial peak
    // Concave traditional Chinese roof curve: steep near ridge, sweeping outward & upward at eaves
    const rFactor = 1.0 - Math.pow(t, 0.85);
    const curveY = Math.pow(t, 1.65) * riseH + Math.pow(1.0 - t, 3.2) * (riseH * 0.24);

    for (let is = 0; is <= sides; is++) {
      const a = (is / sides) * Math.PI * 2 + (sides === 4 ? Math.PI * 0.25 : 0);
      // Corner flare lift (upturned flying eave tips)
      const cornerBoost = 1.08;
      const x = Math.cos(a) * spanX * 0.5 * rFactor * cornerBoost;
      const z = Math.sin(a) * spanZ * 0.5 * rFactor * cornerBoost;
      positions.push(x, curveY, z);
      uvs.push(is / sides, t);
    }
  }

  const stride = sides + 1;
  for (let iy = 0; iy < layers; iy++) {
    for (let is = 0; is < sides; is++) {
      const a = iy * stride + is;
      const b = (iy + 1) * stride + is;
      const c = (iy + 1) * stride + (is + 1);
      const d = iy * stride + (is + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a sculpted multi-petal open lotus blossom geometry for drifting river lotus lanterns.
 */
function buildSculptedLotusFlowerGeo(scale = 1.0) {
  const parts = [];
  const tiers = [
    { count: 6, tilt: 0.42, len: 0.28 * scale, width: 0.13 * scale, yOff: 0.02 * scale },
    { count: 6, tilt: 0.82, len: 0.23 * scale, width: 0.11 * scale, yOff: 0.05 * scale, phase: Math.PI / 6 },
  ];

  for (const tier of tiers) {
    for (let i = 0; i < tier.count; i++) {
      const angle = (i / tier.count) * Math.PI * 2 + (tier.phase || 0);
      // Curved cupped petal via bent plane
      const petal = new THREE.PlaneGeometry(tier.width, tier.len, 2, 4);
      const pPos = petal.attributes.position;
      for (let v = 0; v < pPos.count; v++) {
        const px = pPos.getX(v);
        const py = pPos.getY(v) + tier.len * 0.5;
        const u = Math.max(0, Math.min(1, py / tier.len));
        // Tapered pointed lotus tip + concave cupping
        const taper = Math.sin(Math.pow(u, 0.7) * Math.PI);
        const cupZ = Math.pow(u, 1.6) * 0.07 * scale - (px * px) * 1.8;
        pPos.setXYZ(v, px * (0.35 + taper * 0.95), py, cupZ);
      }
      petal.rotateX(Math.PI * 0.5 - tier.tilt);
      petal.rotateY(angle);
      petal.translate(0, tier.yOff, 0);
      petal.computeVertexNormals();
      parts.push(petal.toNonIndexed());
      petal.dispose();
    }
  }
  return mergeGeoBatch(parts);
}

/**
 * Builds a single curved tapered willow frond ribbon (multiple hanging leaf segments along a drooping arc).
 */
function buildWillowFrondRibbonGeo() {
  const segs = 7;
  const length = 3.2;
  const geo = new THREE.PlaneGeometry(0.18, length, 1, segs);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i); // +length/2 at top attachment, -length/2 at bottom tip
    const uDown = Math.max(0, Math.min(1, (length * 0.5 - py) / length)); // 0 at top bough, 1 at hanging tip
    const taper = Math.sin(Math.pow(uDown, 0.65) * Math.PI) * 0.85 + 0.15;
    const gracefulCurveZ = Math.sin(uDown * Math.PI * 0.9) * 0.28;
    pos.setX(i, px * taper);
    pos.setY(i, -uDown * length);
    pos.setZ(i, gracefulCurveZ);
  }
  geo.computeVertexNormals();

  // Crossed twin ribbon planes at 55 deg so fronds have lush 3D volume from every camera angle
  const p1 = geo.toNonIndexed();
  const p2 = geo.toNonIndexed();
  p2.rotateY(0.96);
  geo.dispose();
  return mergeGeoBatch([p1, p2]);
}

/**
 * Builds a jointed bamboo culm with 5 tapered internodes and raised bamboo node rings + leaf sprays (no plain cylinder!).
 */
function buildJointedBambooStalkGeo() {
  const parts = [];
  const nodeHeights = [0.0, 0.95, 1.95, 2.95, 3.95, 4.85];
  for (let s = 0; s < nodeHeights.length - 1; s++) {
    const y0 = nodeHeights[s];
    const y1 = nodeHeights[s + 1];
    const segH = y1 - y0;
    const rBot = 0.085 - s * 0.008;
    const rTop = 0.079 - s * 0.008;
    const bendX = Math.pow(y0 * 0.2, 1.8) * 0.14;
    const nextBendX = Math.pow(y1 * 0.2, 1.8) * 0.14;
    const midX = (bendX + nextBendX) * 0.5;
    const tiltZ = -Math.atan2(nextBendX - bendX, segH);

    const seg = new THREE.CylinderGeometry(rTop, rBot, segH, 7, 1);
    seg.rotateZ(tiltZ);
    seg.translate(midX, (y0 + y1) * 0.5, 0);
    parts.push(seg.toNonIndexed());
    seg.dispose();

    // Raised bamboo node ring at y1
    const ring = new THREE.TorusGeometry(rTop * 1.16, 0.014, 5, 8);
    ring.rotateX(Math.PI * 0.5);
    ring.translate(nextBendX, y1, 0);
    parts.push(ring.toNonIndexed());
    ring.dispose();
  }
  return mergeGeoBatch(parts);
}

function buildBambooLeafClusterGeo() {
  const parts = [];
  const bladeAngles = [0, 0.85, -0.85, 1.75, -1.75, 2.6];
  for (let i = 0; i < bladeAngles.length; i++) {
    const blade = new THREE.PlaneGeometry(0.11, 0.72, 1, 3);
    const bp = blade.attributes.position;
    for (let k = 0; k < bp.count; k++) {
      const bx = bp.getX(k);
      const by = bp.getY(k) + 0.36;
      const u = by / 0.72;
      const taper = Math.sin(u * Math.PI);
      bp.setXYZ(k, bx * taper, by * 0.82, -u * u * 0.22);
    }
    blade.rotateX(0.65 + (i % 2) * 0.22);
    blade.rotateY(bladeAngles[i]);
    blade.computeVertexNormals();
    parts.push(blade.toNonIndexed());
    blade.dispose();
  }
  return mergeGeoBatch(parts);
}

/**
 * Adds a carved stone lantern pillar (octagonal plinth, tapered shaft, openwork firebox, curved flying-eave cap).
 */
function addCarvedStoneLantern(stoneBucket, roofBucket, glowSpots, x, y, z, scale = 1.0) {
  const plinth = new THREE.CylinderGeometry(0.28 * scale, 0.36 * scale, 0.28 * scale, 6);
  pushGeo(stoneBucket, plinth, x, y + 0.14 * scale, z);
  plinth.dispose();

  const shaft = new THREE.CylinderGeometry(0.11 * scale, 0.15 * scale, 1.25 * scale, 6);
  pushGeo(stoneBucket, shaft, x, y + 0.90 * scale, z);
  shaft.dispose();

  const tray = new THREE.CylinderGeometry(0.26 * scale, 0.16 * scale, 0.12 * scale, 6);
  pushGeo(stoneBucket, tray, x, y + 1.56 * scale, z);
  tray.dispose();

  const cap = buildFlyingEaveRoofGeo(0.84 * scale, 0.84 * scale, 0.38 * scale, 6);
  pushGeo(roofBucket, cap, x, y + 1.92 * scale, z);
  cap.dispose();

  glowSpots.push([x, y + 1.75 * scale, z, scale]);
}

/**
 * Adds a sculpted ancient wooden/stone archway (Pai Lou) with swept flying eaves.
 */
function addSculptedArchway(timberBucket, roofBucket, stoneBucket, x, y, z, rotY = 0, span = 4.6) {
  const cosR = Math.cos(rotY);
  const sinR = Math.sin(rotY);
  const toWorld = (lx, ly, lz) => [
    x + lx * cosR + lz * sinR,
    y + ly,
    z - lx * sinR + lz * cosR,
  ];

  const halfSpan = span * 0.5;
  const plinthGeo = new THREE.CylinderGeometry(0.32, 0.40, 0.48, 8);
  const postGeo = new THREE.CylinderGeometry(0.17, 0.21, 4.1, 8);
  for (const sx of [-halfSpan, halfSpan]) {
    const [px, py, pz] = toWorld(sx, 0.24, 0);
    pushGeo(stoneBucket, plinthGeo, px, py, pz, 0, rotY, 0);
    const [cx, cy, cz] = toWorld(sx, 2.45, 0);
    pushGeo(timberBucket, postGeo, cx, cy, cz, 0, rotY, 0);
  }
  plinthGeo.dispose();
  postGeo.dispose();

  // Carved crossbeams + inscribed plaque board
  const beamLower = new THREE.BoxGeometry(span + 1.1, 0.24, 0.26);
  const beamUpper = new THREE.BoxGeometry(span + 1.5, 0.22, 0.30);
  const plaque = new THREE.BoxGeometry(1.9, 0.62, 0.16);
  const [b1x, b1y, b1z] = toWorld(0, 3.65, 0);
  const [b2x, b2y, b2z] = toWorld(0, 4.32, 0);
  const [plx, ply, plz] = toWorld(0, 3.98, 0);
  pushGeo(timberBucket, beamLower, b1x, b1y, b1z, 0, rotY, 0);
  pushGeo(timberBucket, beamUpper, b2x, b2y, b2z, 0, rotY, 0);
  pushGeo(stoneBucket, plaque, plx, ply, plz, 0, rotY, 0);
  beamLower.dispose();
  beamUpper.dispose();
  plaque.dispose();

  // Swept flying-eave main roof + flanking lower wing eaves
  const mainRoof = buildFlyingEaveRoofGeo(span + 2.4, 1.85, 0.95, 4);
  const [mrx, mry, mrz] = toWorld(0, 4.42, 0);
  pushGeo(roofBucket, mainRoof, mrx, mry, mrz, 0, rotY, 0);
  mainRoof.dispose();
}

export function buildWangchuanLandmarks(scene, materials, scope = null, { cliffGltf = null } = {}) {
  const root = new THREE.Group();
  root.name = 'WangchuanLandmarks';

  const karstBucket = [];
  const slateBucket = [];
  const carvedStoneBucket = [];
  const timberBucket = [];
  const roofBucket = [];
  const ropeBucket = [];
  const runeBucket = [];
  const cameraColliders = [];
  const lanternOrbSpots = [];

  // ==========================================================================
  // 1. VAST LUMINOUS SUPERNATURAL WATER BASIN (560m x 520m, Y = -0.35m)
  // ==========================================================================
  const waterGeo = new THREE.PlaneGeometry(560, 520, 96, 84);
  waterGeo.rotateX(-Math.PI * 0.5);
  const waterMesh = new THREE.Mesh(waterGeo, materials.waterShader);
  waterMesh.name = 'Wangchuan_LuminousWaterSurface';
  waterMesh.position.set(0, WANGCHUAN_ELEVATIONS.WATER_Y, -120.0);
  root.add(waterMesh);

  // ==========================================================================
  // 2. KARST LIMESTONE CLIFFS & 3-TIER LUMINOUS TURQUOISE-JADE WATERFALLS
  //    Framed as a wide open central river gorge (matching IMG_8358.PNG) so the
  //    luminous river channel dominates >70% of the viewport!
  // ==========================================================================
  const karstSpecs = [
    // East Jade Waterfall Karst Spire Cluster (around X = +24, Z = -76)
    { x: 24.0, z: -76.5, r: 9.2, h: 29.5, phase: 0.4 },
    { x: 34.5, z: -72.0, r: 7.8, h: 23.0, phase: 1.7 },
    { x: 15.8, z: -78.5, r: 7.2, h: 20.5, phase: 2.9 },
    // West Jade Cascade Karst Peaks (around X = -33, Z = -82)
    { x: -33.0, z: -81.0, r: 9.5, h: 28.0, phase: 1.1 },
    { x: -43.5, z: -76.5, r: 8.0, h: 21.5, phase: 3.5 },
    // Distant central-gorge misty karst pinnacles far across the river (Z = -118)
    { x: -6.5, z: -118.0, r: 8.8, h: 26.0, phase: 2.6 },
    { x: 8.5, z: -124.0, r: 8.2, h: 24.0, phase: 4.8 },
    // Flanking river gorge cliffs
    { x: -58.0, z: -38.0, r: 9.6, h: 24.5, phase: 2.1 },
    { x: 56.0, z: -42.0, r: 10.2, h: 26.0, phase: 4.2 },
  ];

  let cliffSrcMesh = null;
  cliffGltf?.scene?.traverse?.((n) => {
    if (n.isMesh && !cliffSrcMesh) cliffSrcMesh = n;
  });

  if (cliffSrcMesh && cliffSrcMesh.geometry) {
    const cliffGeo = cliffSrcMesh.geometry.clone();
    cliffGeo.computeBoundingBox();
    const minY = cliffGeo.boundingBox ? cliffGeo.boundingBox.min.y : -0.499;
    cliffGeo.translate(0, -minY, 0);
    cliffGeo.computeVertexNormals();
    scope?.trackGeometry?.(cliffGeo);

    const cliffMat = cliffSrcMesh.material ? cliffSrcMesh.material.clone() : materials.karstRock;
    if (cliffMat !== materials.karstRock) {
      cliffMat.color = new THREE.Color(0x6c7a88);
      cliffMat.roughness = 0.82;
      cliffMat.metalness = 0.08;
      scope?.trackMaterial?.(cliffMat);
    }

    const cliffInst = new THREE.InstancedMesh(cliffGeo, cliffMat, karstSpecs.length);
    cliffInst.name = 'Wangchuan_SculptedObsidianCliffs';
    cliffInst.castShadow = true;
    cliffInst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < karstSpecs.length; i++) {
      const kp = karstSpecs[i];
      dummy.position.set(kp.x, -1.2, kp.z);
      dummy.rotation.set(0, kp.phase, 0);
      dummy.scale.set(kp.r * 2.15, kp.h * 1.05, kp.r * 2.15);
      dummy.updateMatrix();
      cliffInst.setMatrixAt(i, dummy.matrix);
    }
    cliffInst.instanceMatrix.needsUpdate = true;
    root.add(cliffInst);
  } else {
    for (const kp of karstSpecs) {
      const peakGeo = buildFlutedKarstPeakGeo(kp.r, kp.h, kp.phase);
      pushGeo(karstBucket, peakGeo, kp.x, 0, kp.z);
      peakGeo.dispose();
    }
  }

  // Sculpted cliff-top moon pavilion silhouette perched high on the east karst shoulder (34.5, 22.0, -72.0)
  const cliffPavRoof = buildFlyingEaveRoofGeo(4.4, 4.4, 1.7, 6);
  pushGeo(roofBucket, cliffPavRoof, 34.5, 24.2, -72.0);
  cliffPavRoof.dispose();
  const cliffPavCol = new THREE.CylinderGeometry(0.14, 0.16, 2.3, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    pushGeo(timberBucket, cliffPavCol, 34.5 + Math.cos(a) * 1.4, 23.0, -72.0 + Math.sin(a) * 1.4);
  }
  cliffPavCol.dispose();
  lanternOrbSpots.push([34.5, 23.3, -72.0, 1.5]);

  // 3-Tier Luminous Turquoise-Jade Waterfall Curtains (Sculpted organic cascade sheets + foaming plunge aprons)
  const waterfallGroup = new THREE.Group();
  waterfallGroup.name = 'Wangchuan_TurquoiseJadeWaterfalls';

  const makeCascadeTier = (w, h, x, y, z, tiltX = 0.14, rotY = 0) => {
    const cGeo = new THREE.CylinderGeometry(w * 0.44, w * 0.68, h, 26, 18, true, -Math.PI * 0.40, Math.PI * 0.80);
    const cPos = cGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const vx = cPos.getX(i);
      const vy = cPos.getY(i);
      const vz = cPos.getZ(i);
      const uY = THREE.MathUtils.clamp((vy + h * 0.5) / h, 0, 1); // 0 = plunge base, 1 = upper crest
      const th = Math.atan2(vz, vx);
      // Organic rock-ledge chute undulations + flared foaming plunge skirt
      const chute = 1.0 + 0.12 * Math.sin(th * 7.0 + uY * 4.0) + Math.pow(Math.max(0, 1.0 - uY), 2.2) * 0.22;
      cPos.setX(i, vx * chute);
      cPos.setZ(i, vz * chute);
    }
    cGeo.computeVertexNormals();
    const mesh = new THREE.Mesh(cGeo, materials.waterfallShader);
    mesh.position.set(x, y, z);
    mesh.rotation.set(tiltX, rotY, 0);
    waterfallGroup.add(mesh);

    // Foaming plunge-pool apron disc at cascade foot
    const apronGeo = new THREE.RingGeometry(0.4, w * 0.76, 22, 2);
    apronGeo.rotateX(-Math.PI * 0.5);
    const apron = new THREE.Mesh(apronGeo, materials.waterfallShader);
    apron.position.set(x, y - h * 0.47, z + Math.sin(tiltX) * h * 0.45);
    waterfallGroup.add(apron);
  };

  // Main 3-tier jade cascade (24.0, -72 -> -67) + stepped ledge pools
  makeCascadeTier(4.6, 8.6, 24.0, 19.2, -71.5, 0.12, -0.15);
  makeCascadeTier(5.5, 7.8, 23.6, 11.6, -69.4, 0.15, -0.15);
  makeCascadeTier(6.9, 8.8, 23.2, 3.8, -67.0, 0.16, -0.15);

  const ledge1 = buildLayeredRockOutcropGeo(4.0, 2.5, 1.5, 1.2);
  pushGeo(karstBucket, ledge1, 23.8, 14.9, -70.4);
  ledge1.dispose();
  const ledge2 = buildLayeredRockOutcropGeo(4.8, 2.8, 1.6, 2.4);
  pushGeo(karstBucket, ledge2, 23.4, 7.6, -68.2);
  ledge2.dispose();

  // Secondary West 2-tier cascade (-33.0, -76 -> -72.5)
  makeCascadeTier(4.2, 9.4, -33.0, 14.2, -75.8, 0.15, 0.22);
  makeCascadeTier(5.5, 10.0, -32.2, 4.6, -73.2, 0.16, 0.22);
  root.add(waterfallGroup);

  // Soft Billowing Mist Spray Plumes at waterfall plunge pools (3-way crossed shader quads, zero faceted grey balls!)
  const mistPlumeParts = [];
  for (let p = 0; p < 3; p++) {
    const quad = new THREE.PlaneGeometry(3.1, 2.6, 1, 1);
    quad.rotateY((p * Math.PI) / 3);
    mistPlumeParts.push(quad.toNonIndexed());
    quad.dispose();
  }
  const mistGeo = mergeGeoBatch(mistPlumeParts);
  const mistInst = new THREE.InstancedMesh(mistGeo, materials.mistSpray, 36);
  mistInst.name = 'Wangchuan_WaterfallMistSpray';
  const mistSeeds = [];
  for (let i = 0; i < 36; i++) {
    const isMain = i < 24;
    const cx = isMain ? 23.0 : -32.0;
    const cz = isMain ? -65.6 : -71.8;
    const angle = (i * 1.7) % (Math.PI * 2);
    const rad = 1.0 + (i % 6) * 0.85;
    mistSeeds.push({
      x: cx + Math.cos(angle) * rad,
      baseY: -0.1 + (i % 4) * 0.65,
      z: cz + Math.sin(angle) * rad * 0.65,
      scale: 0.78 + (i % 5) * 0.28,
      phase: i * 0.63,
    });
  }
  root.add(mistInst);

  // ==========================================================================
  // 3. MISTY MID-RIVER ISLETS, MOON-ARCH BRIDGE, SPIRIT REEDS & LOTUSES
  // ==========================================================================
  const isletSpecs = [
    { x: -13.5, z: -20.0, rx: 2.6, rz: 2.1, h: 1.25, phase: 0.6 },
    { x: -7.5, z: -24.0, rx: 2.2, rz: 1.9, h: 1.15, phase: 2.1 },
    { x: 9.2, z: -34.5, rx: 2.5, rz: 2.0, h: 1.20, phase: 3.8 },
  ];
  for (const isl of isletSpecs) {
    const outGeo = buildLayeredRockOutcropGeo(isl.rx, isl.rz, isl.h, isl.phase);
    pushGeo(karstBucket, outGeo, isl.x, -0.35 + isl.h * 0.42, isl.z);
    outGeo.dispose();
  }
  addCarvedStoneLantern(carvedStoneBucket, roofBucket, lanternOrbSpots, -13.8, 0.24, -19.8, 0.88);
  addCarvedStoneLantern(carvedStoneBucket, roofBucket, lanternOrbSpots, 9.2, 0.22, -34.4, 0.85);

  // Slender Parabolic Carved Moon-Arch Stone Footbridge linking the twin west islets (-13.5,-20.0 <-> -7.5,-24.0)
  const archSpan = Math.hypot(-7.5 - -13.5, -24.0 - -20.0);
  const archYaw = Math.atan2(-24.0 - -20.0, -7.5 - -13.5);
  const archSegs = 12;
  const archSegGeo = new THREE.BoxGeometry(archSpan / archSegs + 0.08, 0.20, 1.15);
  const archPostGeo = new THREE.BoxGeometry(0.12, 0.48, 0.12);
  for (let i = 0; i < archSegs; i++) {
    const u0 = i / archSegs;
    const u1 = (i + 1) / archSegs;
    const um = (u0 + u1) * 0.5;
    const h0 = 0.22 + Math.sin(u0 * Math.PI) * 1.25;
    const h1 = 0.22 + Math.sin(u1 * Math.PI) * 1.25;
    const hm = (h0 + h1) * 0.5;
    const lx = THREE.MathUtils.lerp(-13.5, -7.5, um);
    const lz = THREE.MathUtils.lerp(-20.0, -24.0, um);
    const pitchZ = Math.atan2(h1 - h0, archSpan / archSegs);
    pushGeo(carvedStoneBucket, archSegGeo, lx, hm, lz, 0, -archYaw, pitchZ);
    if (i % 3 === 0) {
      for (const sideOff of [-0.50, 0.50]) {
        const px = lx - Math.sin(archYaw) * sideOff;
        const pz = lz + Math.cos(archYaw) * sideOff;
        pushGeo(carvedStoneBucket, archPostGeo, px, hm + 0.30, pz, 0, -archYaw, 0);
      }
    }
  }
  archSegGeo.dispose();
  archPostGeo.dispose();

  // Bioluminescent Spirit Reeds (InstancedMesh around islets & shoreline shallows)
  const reedCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.05, 0.55, 0.02),
    new THREE.Vector3(0.16, 1.15, 0.06),
    new THREE.Vector3(0.32, 1.62, 0.12),
  ]);
  const reedGeo = new THREE.TubeGeometry(reedCurve, 7, 0.026, 4, false);
  const reedClusters = [
    [-18.2, -18.5], [-12.2, -21.2], [-9.2, -25.8], [-4.8, -23.2],
    [6.2, -31.8], [10.8, -34.6], [-8.5, 11.2], [8.8, 11.0],
    [18.8, -12.5], [19.5, -20.2], [-23.2, -43.5], [-13.0, -43.8],
  ];
  const reedsPerCluster = 7;
  const reedInst = new THREE.InstancedMesh(reedGeo, materials.spiritReed, reedClusters.length * reedsPerCluster);
  reedInst.name = 'Wangchuan_BioluminescentSpiritReeds';
  const dummy = new THREE.Object3D();
  let rIdx = 0;
  for (let c = 0; c < reedClusters.length; c++) {
    const [cx, cz] = reedClusters[c];
    for (let k = 0; k < reedsPerCluster; k++) {
      const a = (k / reedsPerCluster) * Math.PI * 2 + c;
      const dist = 0.25 + (k % 3) * 0.36;
      dummy.position.set(cx + Math.cos(a) * dist, WANGCHUAN_ELEVATIONS.WATER_Y - 0.05, cz + Math.sin(a) * dist);
      dummy.rotation.set(0, a + k * 0.5, 0);
      dummy.scale.setScalar(0.75 + (k % 4) * 0.18);
      dummy.updateMatrix();
      reedInst.setMatrixAt(rIdx++, dummy.matrix);
    }
  }
  reedInst.instanceMatrix.needsUpdate = true;
  root.add(reedInst);

  // ==========================================================================
  // 4. WEEPING WILLOW PROMONTORY (MOM DA LIEU RU) - ZERO SPHERE TREES!
  // ==========================================================================
  // Stepped carved limestone cliff shelves rising from X = +18.2 (Y = 0.25m) to X = +31.5 (Y = 2.55m)
  const promBase = buildLayeredRockOutcropGeo(8.8, 6.8, 2.2, 1.4);
  pushGeo(karstBucket, promBase, 25.5, 0.25, -16.0);
  promBase.dispose();

  const promUpper = buildLayeredRockOutcropGeo(5.8, 5.2, 2.9, 2.9);
  pushGeo(karstBucket, promUpper, 29.2, 1.25, -16.0);
  promUpper.dispose();

  // Carved stone steps ascending the promontory from boat landing (X = 20.2 -> 27.5)
  const promStepGeo = new THREE.BoxGeometry(0.95, 0.42, 3.2);
  for (let i = 0; i < 8; i++) {
    const sx = 20.6 + i * 0.9;
    const sy = sampleWillowPromontoryHeight(sx).y - 0.18;
    pushGeo(slateBucket, promStepGeo, sx, sy, -16.0);
  }
  promStepGeo.dispose();

  addCarvedStoneLantern(carvedStoneBucket, roofBucket, lanternOrbSpots, 20.2, 0.28, -13.6, 0.95);
  addCarvedStoneLantern(carvedStoneBucket, roofBucket, lanternOrbSpots, 27.2, 2.52, -19.2, 1.05);

  // Ancient Gnarled Weeping Willow: multi-branch curved TubeGeometry timber trunk + roots + 8 sweeping boughs
  const willowOrigin = new THREE.Vector3(29.6, 2.48, -15.8);
  const willowWoodParts = [];

  // Twisted trunk & buttress roots
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.2, -0.35, 0.1),
    new THREE.Vector3(0.0, 1.35, 0.0),
    new THREE.Vector3(-0.45, 3.15, -0.25),
    new THREE.Vector3(-1.15, 4.95, 0.15),
    new THREE.Vector3(-1.85, 6.25, 0.05),
  ]);
  const trunkGeo = new THREE.TubeGeometry(trunkCurve, 18, 0.56, 9, false);
  // Taper trunk radius toward crown
  const tPos = trunkGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const vy = tPos.getY(i);
    const u = THREE.MathUtils.clamp(vy / 6.5, 0, 1);
    const center = trunkCurve.getPoint(u);
    const taper = 1.15 - u * 0.62;
    tPos.setX(i, center.x + (tPos.getX(i) - center.x) * taper);
    tPos.setZ(i, center.z + (tPos.getZ(i) - center.z) * taper);
  }
  trunkGeo.computeVertexNormals();
  willowWoodParts.push(trunkGeo.toNonIndexed());
  trunkGeo.dispose();

  // 4 gripping gnarled surface roots
  for (let r = 0; r < 4; r++) {
    const ra = (r / 4) * Math.PI * 2 + 0.4;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(ra) * 0.35, 0.65, Math.sin(ra) * 0.35),
      new THREE.Vector3(Math.cos(ra) * 1.15, 0.12, Math.sin(ra) * 1.15),
      new THREE.Vector3(Math.cos(ra) * 1.95, -0.32, Math.sin(ra) * 1.95),
    ]);
    const rGeo = new THREE.TubeGeometry(rootCurve, 8, 0.16, 6, false);
    willowWoodParts.push(rGeo.toNonIndexed());
    rGeo.dispose();
  }

  // 8 sweeping weeping boughs arching gracefully out over the luminous river water
  const boughCurves = [];
  const boughSpecs = [
    { az: Math.PI * 0.92, reach: 6.4, apexY: 7.4, tipY: 5.1 },
    { az: Math.PI * 1.12, reach: 6.8, apexY: 7.7, tipY: 5.3 },
    { az: Math.PI * 0.72, reach: 5.8, apexY: 7.1, tipY: 4.9 },
    { az: Math.PI * 1.34, reach: 5.4, apexY: 7.2, tipY: 5.0 },
    { az: Math.PI * 0.48, reach: 4.9, apexY: 6.9, tipY: 4.8 },
    { az: Math.PI * 1.56, reach: 4.8, apexY: 6.8, tipY: 4.7 },
    { az: Math.PI * 0.18, reach: 4.2, apexY: 6.7, tipY: 4.8 },
    { az: Math.PI * 1.82, reach: 4.3, apexY: 6.6, tipY: 4.7 },
  ];

  for (const bs of boughSpecs) {
    const dx = Math.cos(bs.az);
    const dz = Math.sin(bs.az);
    const bc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.45, 5.45, 0.08),
      new THREE.Vector3(-1.45 + dx * bs.reach * 0.36, bs.apexY, dz * bs.reach * 0.36),
      new THREE.Vector3(-1.45 + dx * bs.reach * 0.74, bs.apexY - 0.55, dz * bs.reach * 0.74),
      new THREE.Vector3(-1.45 + dx * bs.reach, bs.tipY, dz * bs.reach),
    ]);
    boughCurves.push(bc);
    const bGeo = new THREE.TubeGeometry(bc, 14, 0.11, 6, false);
    const bPos = bGeo.attributes.position;
    for (let vi = 0; vi < bPos.count; vi++) {
      const uApprox = Math.min(1, Math.floor(vi / 7) / 14);
      const cPt = bc.getPoint(uApprox);
      const tap = 1.1 - uApprox * 0.68;
      bPos.setXYZ(
        vi,
        cPt.x + (bPos.getX(vi) - cPt.x) * tap,
        cPt.y + (bPos.getY(vi) - cPt.y) * tap,
        cPt.z + (bPos.getZ(vi) - cPt.z) * tap
      );
    }
    bGeo.computeVertexNormals();
    willowWoodParts.push(bGeo.toNonIndexed());
    bGeo.dispose();
  }

  const willowTimberGeo = mergeGeoBatch(willowWoodParts);
  willowTimberGeo.translate(willowOrigin.x, willowOrigin.y, willowOrigin.z);
  pushGeo(timberBucket, willowTimberGeo);
  willowTimberGeo.dispose();

  // 340 Hanging Translucent Bioluminescent Willow Frond Ribbons cascading from the 8 boughs
  const frondGeo = buildWillowFrondRibbonGeo();
  const frondPoints = [];
  for (let b = 0; b < boughCurves.length; b++) {
    const bc = boughCurves[b];
    const samples = 42;
    for (let s = 5; s <= samples; s++) {
      const u = s / samples;
      const pt = bc.getPoint(u);
      const spreadAngle = (s * 2.39996) + b;
      const radialJitter = 0.25 + (s % 4) * 0.24;
      frondPoints.push({
        x: willowOrigin.x + pt.x + Math.cos(spreadAngle) * radialJitter,
        y: willowOrigin.y + pt.y,
        z: willowOrigin.z + pt.z + Math.sin(spreadAngle) * radialJitter,
        rotY: spreadAngle,
        scaleY: 0.78 + ((s + b) % 5) * 0.16,
        scaleXZ: 0.85 + (s % 3) * 0.22,
      });
    }
  }
  const willowFrondInst = new THREE.InstancedMesh(frondGeo, materials.willowFrond, frondPoints.length);
  willowFrondInst.name = 'Wangchuan_BioluminescentWillowFronds';
  for (let i = 0; i < frondPoints.length; i++) {
    const fp = frondPoints[i];
    dummy.position.set(fp.x, fp.y, fp.z);
    dummy.rotation.set(0, fp.rotY, 0);
    dummy.scale.set(fp.scaleXZ, fp.scaleY, fp.scaleXZ);
    dummy.updateMatrix();
    willowFrondInst.setMatrixAt(i, dummy.matrix);
  }
  willowFrondInst.instanceMatrix.needsUpdate = true;
  root.add(willowFrondInst);

  // ==========================================================================
  // 5. THREE SCULPTED PIERS (OLD STONE PIER, WILLOW LANDING, FENGDU LANDING)
  // ==========================================================================
  const addMooringBollardWithCoiledRope = (x, y, z) => {
    const post = new THREE.CylinderGeometry(0.14, 0.17, 0.92, 8);
    pushGeo(timberBucket, post, x, y + 0.44, z);
    post.dispose();
    const cap = new THREE.CylinderGeometry(0.11, 0.18, 0.14, 8);
    pushGeo(carvedStoneBucket, cap, x, y + 0.94, z);
    cap.dispose();
    // 3 stacked helical rope coils wrapped tightly around the mooring post + rope coil on deck
    const ropeRing = new THREE.TorusGeometry(0.175, 0.032, 6, 12);
    ropeRing.rotateX(Math.PI * 0.5);
    for (let r = 0; r < 3; r++) {
      pushGeo(ropeBucket, ropeRing, x, y + 0.34 + r * 0.065, z);
    }
    ropeRing.dispose();
    const deckCoil = new THREE.TorusGeometry(0.28, 0.035, 6, 12);
    deckCoil.rotateX(Math.PI * 0.5);
    pushGeo(ropeBucket, deckCoil, x + 0.24, y + 0.035, z + 0.18);
    deckCoil.dispose();
  };

  const addFlyingEavePierPavilionPost = (x, y, z, rotY = 0) => {
    const post = new THREE.CylinderGeometry(0.11, 0.14, 3.15, 8);
    pushGeo(timberBucket, post, x, y + 1.55, z);
    post.dispose();
    const arm = new THREE.BoxGeometry(0.95, 0.11, 0.11);
    pushGeo(timberBucket, arm, x + Math.sin(rotY) * 0.42, y + 2.95, z + Math.cos(rotY) * 0.42, 0, rotY, 0);
    arm.dispose();
    const eaveCap = buildFlyingEaveRoofGeo(0.92, 0.92, 0.38, 6);
    const lx = x + Math.sin(rotY) * 0.78;
    const lz = z + Math.cos(rotY) * 0.78;
    pushGeo(roofBucket, eaveCap, lx, y + 2.74, lz);
    eaveCap.dispose();
    lanternOrbSpots.push([lx, y + 2.52, lz, 1.15]);
  };

  // 5A. Old Stone Pier (Ben Da Cu, X in [-4.8, +4.8], Z in [4.5, 14.5], Y = 0.25m) + South Embankment
  const oldPierDeck = new THREE.BoxGeometry(9.6, 0.68, 10.2);
  pushGeo(slateBucket, oldPierDeck, 0.0, -0.09, 9.5);
  oldPierDeck.dispose();

  // Carved water-level landing steps at North edge of Old Stone Pier (Z = 4.4 -> 3.4)
  for (let s = 0; s < 3; s++) {
    const st = new THREE.BoxGeometry(4.6, 0.24, 0.48);
    pushGeo(carvedStoneBucket, st, 0.0, 0.14 - s * 0.16, 4.25 - s * 0.38);
    st.dispose();
  }

  // South embankment quay wall & riverside promenade (X in [-16.5, +16.5], Z in [12.0, 17.8])
  const southProm = new THREE.BoxGeometry(33.0, 0.72, 6.0);
  pushGeo(slateBucket, southProm, 0.0, -0.11, 14.8);
  southProm.dispose();

  addMooringBollardWithCoiledRope(-3.8, 0.25, 4.9);
  addMooringBollardWithCoiledRope(3.8, 0.25, 4.9);
  addMooringBollardWithCoiledRope(-4.2, 0.25, 9.2);
  addMooringBollardWithCoiledRope(4.2, 0.25, 9.2);
  addFlyingEavePierPavilionPost(-4.3, 0.25, 6.2, Math.PI);
  addFlyingEavePierPavilionPost(4.3, 0.25, 6.2, Math.PI);

  // Salvaged Relic Mooring Zone (Vung Vot Di Vat) tucked beside East apron of Old Stone Pier (X = +4.4, Z = +7.4)
  const relicCrate = new THREE.BoxGeometry(0.75, 0.42, 0.55);
  pushGeo(timberBucket, relicCrate, 5.35, -0.24, 7.6, 0.14, 0.42, -0.18);
  relicCrate.dispose();
  const brokenLanternRing = new THREE.TorusGeometry(0.26, 0.025, 6, 8);
  pushGeo(timberBucket, brokenLanternRing, 5.15, -0.28, 6.75, 1.35, 0.3, 0.2);
  brokenLanternRing.dispose();
  const relicShimmer = new THREE.OctahedronGeometry(0.14, 0);
  pushGeo(runeBucket, relicShimmer, 5.18, -0.18, 6.85);
  relicShimmer.dispose();

  // 5B. Willow Promontory Boat Landing (X in [18.0, 21.0], Z in [-18.2, -13.8])
  const willowDock = new THREE.BoxGeometry(3.2, 0.65, 4.6);
  pushGeo(slateBucket, willowDock, 19.5, -0.05, -16.0);
  willowDock.dispose();
  addMooringBollardWithCoiledRope(18.2, 0.28, -14.2);
  addMooringBollardWithCoiledRope(18.2, 0.28, -17.8);

  // 5C. North Shore: Fengdu Stone Landing (Ben Da Phong Do, X in [-24.5, -11.5], Z in [-48.5, -42.5], Y = 0.25m)
  const fengduPierDeck = new THREE.BoxGeometry(13.0, 0.72, 6.2);
  pushGeo(slateBucket, fengduPierDeck, -18.0, -0.11, -45.5);
  fengduPierDeck.dispose();
  for (let s = 0; s < 3; s++) {
    const st = new THREE.BoxGeometry(5.2, 0.24, 0.46);
    pushGeo(carvedStoneBucket, st, -18.0, 0.14 - s * 0.16, -42.25 + s * 0.38);
    st.dispose();
  }
  addMooringBollardWithCoiledRope(-21.8, 0.25, -42.9);
  addMooringBollardWithCoiledRope(-14.2, 0.25, -42.9);
  addFlyingEavePierPavilionPost(-22.8, 0.25, -44.2, 0);
  addFlyingEavePierPavilionPost(-13.2, 0.25, -44.2, 0);

  // ==========================================================================
  // 6. PATH_06: MISTY BAMBOO-GROVE FLAGSTONE CORRIDOR (SOUTH: Z = +16 .. +50)
  // ==========================================================================
  // Sculpted mossy riverbank terrain slopes flanking PATH_06 so the bamboo forest grows on solid earth (Z >= 14.5)
  for (let b = 0; b < 8; b++) {
    const bz = 17.5 + b * 4.8;
    const bh = samplePath06Height(Math.min(48, bz)).y;
    const leftBank = buildLayeredRockOutcropGeo(11.5, 3.6, bh + 0.85, b * 0.9);
    pushGeo(karstBucket, leftBank, -13.5, (bh + 0.85) * 0.5 - 0.55, bz);
    leftBank.dispose();
    const rightBank = buildLayeredRockOutcropGeo(11.5, 3.6, bh + 0.85, b * 1.3 + 0.4);
    pushGeo(karstBucket, rightBank, 13.5, (bh + 0.85) * 0.5 - 0.55, bz);
    rightBank.dispose();
  }

  const path06Steps = 24;
  const p6SlabGeo = new THREE.BoxGeometry(6.8, 0.36, 1.45);
  const p6CurbGeo = new THREE.BoxGeometry(0.42, 0.48, 1.48);
  for (let i = 0; i < path06Steps; i++) {
    const z = 16.5 + (i / (path06Steps - 1)) * 32.5;
    const h = samplePath06Height(z).y;
    pushGeo(slateBucket, p6SlabGeo, 0.0, h - 0.18, z);
    pushGeo(carvedStoneBucket, p6CurbGeo, -3.55, h - 0.05, z);
    pushGeo(carvedStoneBucket, p6CurbGeo, 3.55, h - 0.05, z);
  }
  p6SlabGeo.dispose();
  p6CurbGeo.dispose();

  for (const lz of [19.5, 26.5, 33.5, 40.5]) {
    const ly = samplePath06Height(lz).y;
    addCarvedStoneLantern(carvedStoneBucket, roofBucket, lanternOrbSpots, -3.85, ly, lz, 0.92);
    addCarvedStoneLantern(carvedStoneBucket, roofBucket, lanternOrbSpots, 3.85, ly, lz, 0.92);
  }

  // Sculpted wooden archway at head of PATH_06 leading to Tam Sinh Quan (Z = +47.8)
  addSculptedArchway(timberBucket, roofBucket, carvedStoneBucket, 0.0, WANGCHUAN_ELEVATIONS.PATH06_TOP_Y, 47.8, 0, 4.8);

  // 156 Swaying Jointed Bamboo Stalks + Leaf Sprays flanking PATH_06
  const bambooStalkGeo = buildJointedBambooStalkGeo();
  const bambooLeafGeo = buildBambooLeafClusterGeo();
  const bambooSpots = [];
  for (let i = 0; i < 78; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const row = Math.floor(i / 2);
    const bz = 16.2 + (row / 39) * 34.0 + ((i * 7) % 5) * 0.18;
    const baseH = samplePath06Height(Math.min(48, bz)).y;
    const bxInner = side * (4.4 + ((i * 3) % 5) * 0.65);
    const bxOuter = side * (7.2 + ((i * 5) % 6) * 0.85);
    bambooSpots.push({ x: bxInner, y: baseH - 0.1, z: bz, rotY: i * 1.1, scale: 0.92 + (i % 4) * 0.12 });
    bambooSpots.push({ x: bxOuter, y: baseH - 0.05, z: bz + 0.4, rotY: i * 1.7 + 0.5, scale: 1.0 + (i % 3) * 0.14 });
  }
  const bambooCulmInst = new THREE.InstancedMesh(bambooStalkGeo, materials.bambooCulm, bambooSpots.length);
  const bambooLeafInst = new THREE.InstancedMesh(bambooLeafGeo, materials.bambooLeaf, bambooSpots.length);
  bambooCulmInst.name = 'Wangchuan_Path06_JointedBambooCulms';
  bambooLeafInst.name = 'Wangchuan_Path06_BambooLeafSprays';
  for (let i = 0; i < bambooSpots.length; i++) {
    const bs = bambooSpots[i];
    dummy.position.set(bs.x, bs.y, bs.z);
    dummy.rotation.set(0, bs.rotY, 0);
    dummy.scale.setScalar(bs.scale);
    dummy.updateMatrix();
    bambooCulmInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bs.x, bs.y + 3.85 * bs.scale, bs.z);
    dummy.rotation.set(0, bs.rotY + 0.4, 0);
    dummy.scale.setScalar(bs.scale * 1.25);
    dummy.updateMatrix();
    bambooLeafInst.setMatrixAt(i, dummy.matrix);
  }
  bambooCulmInst.instanceMatrix.needsUpdate = true;
  bambooLeafInst.instanceMatrix.needsUpdate = true;
  root.add(bambooCulmInst, bambooLeafInst);

  // ==========================================================================
  // 7. PATH_05: FENGDU STEPPED STONE SLOPE, BOUNDARY STELE & WAYSIDE TEA AWNING
  // ==========================================================================
  const path05Steps = 28;
  const p5StepGeo = new THREE.BoxGeometry(6.6, 0.42, 1.42);
  const p5BalusterGeo = new THREE.BoxGeometry(0.46, 0.72, 1.44);
  for (let i = 0; i < path05Steps; i++) {
    const z = -48.2 - (i / (path05Steps - 1)) * 37.0;
    const h = samplePath05Height(z).y;
    pushGeo(slateBucket, p5StepGeo, -18.0, h - 0.19, z);
    pushGeo(carvedStoneBucket, p5BalusterGeo, -21.55, h + 0.12, z);
    // Leave opening on East curb at Z in [-70.2, -63.8] for Wayside Tea Awning terrace!
    if (z > -63.6 || z < -70.4) {
      pushGeo(carvedStoneBucket, p5BalusterGeo, -14.45, h + 0.12, z);
    }
  }
  p5StepGeo.dispose();
  p5BalusterGeo.dispose();

  for (const lz of [-51.5, -59.5, -72.5, -80.5]) {
    const ly = samplePath05Height(lz).y;
    addCarvedStoneLantern(carvedStoneBucket, roofBucket, lanternOrbSpots, -21.9, ly, lz, 0.96);
    addCarvedStoneLantern(carvedStoneBucket, roofBucket, lanternOrbSpots, -14.1, ly, lz, 0.96);
  }

  // Engraved Boundary Stele (Bia Da Dia Gioi Phong Do - Vong Xuyen) beside PATH_05 at (-14.0, Y, -55.0)
  const steleY = samplePath05Height(-55.0).y;
  const tortoisePlinth = buildLayeredRockOutcropGeo(0.95, 0.72, 0.48, 0.5);
  pushGeo(carvedStoneBucket, tortoisePlinth, -13.5, steleY + 0.22, -55.0);
  tortoisePlinth.dispose();
  const steleTablet = new THREE.BoxGeometry(0.92, 2.15, 0.26);
  pushGeo(carvedStoneBucket, steleTablet, -13.5, steleY + 1.48, -55.0, 0, -0.35, 0);
  steleTablet.dispose();
  const steleCap = buildFlyingEaveRoofGeo(1.24, 0.62, 0.34, 4);
  pushGeo(roofBucket, steleCap, -13.5, steleY + 2.55, -55.0, 0, -0.35, 0);
  steleCap.dispose();
  const runeStrip = new THREE.BoxGeometry(0.28, 1.45, 0.28);
  pushGeo(runeBucket, runeStrip, -13.5, steleY + 1.48, -55.0, 0, -0.35, 0);
  runeStrip.dispose();

  // Wayside Tea Awning (Quan Nuoc Nho Dau Doc) on sculpted stone terrace off PATH_05 (-12.0, 2.05, -67.0)
  const teaY = WANGCHUAN_ELEVATIONS.PATH05_TEA_Y;
  const teaTerrace = new THREE.BoxGeometry(5.6, 2.4, 7.2);
  pushGeo(slateBucket, teaTerrace, -12.0, teaY - 1.2, -67.0);
  teaTerrace.dispose();

  const teaPostGeo = new THREE.CylinderGeometry(0.10, 0.12, 2.65, 7);
  for (const [px, pz] of [[-13.8, -69.2], [-10.2, -69.2], [-13.8, -64.8], [-10.2, -64.8]]) {
    pushGeo(timberBucket, teaPostGeo, px, teaY + 1.32, pz);
  }
  teaPostGeo.dispose();

  const teaAwningRoof = buildFlyingEaveRoofGeo(4.8, 5.6, 1.05, 4);
  pushGeo(roofBucket, teaAwningRoof, -12.0, teaY + 2.62, -67.0);
  teaAwningRoof.dispose();
  lanternOrbSpots.push([-13.8, teaY + 2.28, -64.8, 0.95]);

  // Sculpted wooden tea table, benches, and celadon teapot + cups inside the Wayside Tea Awning
  const teaTableTop = new THREE.BoxGeometry(1.25, 0.08, 1.45);
  pushGeo(timberBucket, teaTableTop, -11.9, teaY + 0.74, -67.0);
  teaTableTop.dispose();
  const teaLeg = new THREE.CylinderGeometry(0.05, 0.05, 0.72, 6);
  for (const [lx, lz] of [[-12.4, -67.6], [-11.4, -67.6], [-12.4, -66.4], [-11.4, -66.4]]) {
    pushGeo(timberBucket, teaLeg, lx, teaY + 0.36, lz);
  }
  teaLeg.dispose();
  const teaBench = new THREE.BoxGeometry(0.36, 0.44, 1.35);
  pushGeo(timberBucket, teaBench, -13.0, teaY + 0.22, -67.0);
  pushGeo(timberBucket, teaBench, -10.8, teaY + 0.22, -67.0);
  teaBench.dispose();

  const teapotProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.11, 0.02),
    new THREE.Vector2(0.14, 0.11),
    new THREE.Vector2(0.08, 0.20),
    new THREE.Vector2(0.02, 0.24),
  ];
  const teapotGeo = new THREE.LatheGeometry(teapotProfile, 10);
  pushGeo(runeBucket, teapotGeo, -11.9, teaY + 0.78, -67.0);
  teapotGeo.dispose();

  // Monumental Fengdu Outer River-Wall Gate at top of PATH_05 (-18.0, 3.75, -85.2)
  addSculptedArchway(timberBucket, roofBucket, carvedStoneBucket, -18.0, WANGCHUAN_ELEVATIONS.PATH05_TOP_Y, -85.2, 0, 5.2);
  // Flanking dark stone city wall wings behind PATH_05 gate
  const wallWing = new THREE.BoxGeometry(14.0, 5.4, 1.2);
  pushGeo(karstBucket, wallWing, -28.0, WANGCHUAN_ELEVATIONS.PATH05_TOP_Y + 2.2, -86.2);
  pushGeo(karstBucket, wallWing, -8.0, WANGCHUAN_ELEVATIONS.PATH05_TOP_Y + 2.2, -86.2);
  wallWing.dispose();

  // ==========================================================================
  // 8. MERGE STATIC BUCKETS BY DEDICATED MATERIAL (ULTRA-LOW DRAW CALLS!)
  // ==========================================================================
  for (const g of slateBucket) applyWorldTriplanarUVs(g, 0.42);
  for (const g of carvedStoneBucket) applyWorldTriplanarUVs(g, 0.45);

  const staticBatches = [
    ['KarstCliffs', karstBucket, materials.karstRock, true],
    ['RiverSlatePiersAndPaths', slateBucket, materials.riverSlate, false],
    ['CarvedStoneWork', carvedStoneBucket, materials.carvedStone, true],
    ['WillowAndArchTimber', timberBucket, materials.willowTimber, true],
    ['FlyingEaveRoofs', roofBucket, materials.eaveRoofSlate, false],
    ['CoiledMooringRopes', ropeBucket, materials.ropeHemp, false],
    ['LuminescentSteleRunes', runeBucket, materials.steleRune, false],
  ];

  for (const [name, list, mat, isCollider] of staticBatches) {
    const merged = mergeGeoBatch(list);
    for (const g of list) g.dispose();
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.name = `Wangchuan_${name}`;
    mesh.castShadow = name !== 'RiverSlatePiersAndPaths';
    mesh.receiveShadow = true;
    root.add(mesh);
    if (isCollider) cameraColliders.push(mesh);
  }

  // Shared InstancedMesh for all carved stone lantern glowing cyan-jade cores
  const lanternOrbGeo = new THREE.OctahedronGeometry(0.19, 1);
  const lanternOrbInst = new THREE.InstancedMesh(lanternOrbGeo, materials.cyanLanternGlow, lanternOrbSpots.length);
  lanternOrbInst.name = 'Wangchuan_LanternGlowOrbs';
  for (let i = 0; i < lanternOrbSpots.length; i++) {
    const [lx, ly, lz, sc] = lanternOrbSpots[i];
    dummy.position.set(lx, ly, lz);
    dummy.rotation.set(0, i * 0.5, 0);
    dummy.scale.set(sc, sc * 1.25, sc);
    dummy.updateMatrix();
    lanternOrbInst.setMatrixAt(i, dummy.matrix);
  }
  lanternOrbInst.instanceMatrix.needsUpdate = true;
  root.add(lanternOrbInst);

  // ==========================================================================
  // 9. 96 DRIFTING RIVER LOTUS LANTERNS (HOA DANG TROI) VIA INSTANCEDMESH
  // ==========================================================================
  const lotusCount = 96;
  const lotusPetalGeo = buildSculptedLotusFlowerGeo(1.0);
  const lotusCandleGeo = new THREE.CylinderGeometry(0.065, 0.085, 0.16, 6);
  const lotusPetalInst = new THREE.InstancedMesh(lotusPetalGeo, materials.lotusPetal, lotusCount);
  const lotusCandleInst = new THREE.InstancedMesh(lotusCandleGeo, materials.lotusCandle, lotusCount);
  lotusPetalInst.name = 'Wangchuan_DriftingLotusPetals';
  lotusCandleInst.name = 'Wangchuan_DriftingLotusCandles';

  const lotusSeeds = [];
  for (let i = 0; i < lotusCount; i++) {
    const lane = i % 4;
    const u = (i / lotusCount);
    const baseZ = THREE.MathUtils.lerp(2.5, -56.0, (u + lane * 0.17) % 1.0);
    const baseX = THREE.MathUtils.lerp(-42.0, 42.0, ((i * 0.6180339) % 1.0));
    lotusSeeds.push({
      baseX,
      baseZ,
      driftSpeed: 0.42 + (i % 5) * 0.12,
      swayAmp: 0.9 + (i % 4) * 0.45,
      phase: i * 0.87,
      scale: 0.85 + (i % 4) * 0.18,
    });
  }
  root.add(lotusPetalInst, lotusCandleInst);

  scene.add(root);
  if (scope) {
    scope.trackObject3D(root);
  }

  let elapsed = 0;
  const updateDynamic = (dt) => {
    elapsed += Math.min(0.1, Math.max(0, Number(dt) || 0));

    // Animate 96 drifting river lotus lanterns + warm-amber/cyan candle flicker
    materials.lotusCandle.emissiveIntensity = 1.45 + Math.sin(elapsed * 5.8) * 0.18 + Math.cos(elapsed * 9.3) * 0.08;
    for (let i = 0; i < lotusCount; i++) {
      const s = lotusSeeds[i];
      const wrappedX = ((s.baseX + elapsed * s.driftSpeed + 46.0) % 92.0) - 46.0;
      const z = s.baseZ + Math.sin(elapsed * 0.35 + s.phase) * s.swayAmp;
      const bobY = WANGCHUAN_ELEVATIONS.WATER_Y + 0.03
        + Math.sin(wrappedX * 0.19 + elapsed * 1.15) * 0.045
        + Math.sin(elapsed * 1.8 + s.phase) * 0.02;

      dummy.position.set(wrappedX, bobY, z);
      dummy.rotation.set(Math.sin(elapsed + s.phase) * 0.05, elapsed * 0.22 + s.phase, Math.cos(elapsed + s.phase) * 0.05);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      lotusPetalInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(wrappedX, bobY + 0.09 * s.scale, z);
      dummy.scale.set(
        s.scale,
        s.scale * (0.92 + Math.sin(elapsed * 7.5 + s.phase * 2.1) * 0.14),
        s.scale
      );
      dummy.updateMatrix();
      lotusCandleInst.setMatrixAt(i, dummy.matrix);
    }
    lotusPetalInst.instanceMatrix.needsUpdate = true;
    lotusCandleInst.instanceMatrix.needsUpdate = true;

    // Animate waterfall plunge-pool rising mist spray wisps
    for (let i = 0; i < mistSeeds.length; i++) {
      const m = mistSeeds[i];
      const cycle = ((elapsed * 0.32 + m.phase) % 1.0);
      const y = m.baseY + cycle * 2.8;
      const pulse = Math.sin(cycle * Math.PI) * m.scale;
      dummy.position.set(m.x + Math.sin(elapsed * 0.6 + m.phase) * 0.45, y, m.z);
      dummy.rotation.set(0, elapsed * 0.25 + m.phase, 0);
      dummy.scale.set(Math.max(0.15, pulse * 1.3), Math.max(0.15, pulse * 0.8), Math.max(0.15, pulse * 1.3));
      dummy.updateMatrix();
      mistInst.setMatrixAt(i, dummy.matrix);
    }
    mistInst.instanceMatrix.needsUpdate = true;

    // Subtle bamboo grove wind sway
    for (let i = 0; i < bambooSpots.length; i++) {
      const bs = bambooSpots[i];
      const swayZ = Math.sin(elapsed * 1.25 + bs.z * 0.18 + i) * 0.032;
      const swayX = Math.cos(elapsed * 0.95 + bs.x * 0.22) * 0.022;
      dummy.position.set(bs.x, bs.y, bs.z);
      dummy.rotation.set(swayX, bs.rotY, swayZ);
      dummy.scale.setScalar(bs.scale);
      dummy.updateMatrix();
      bambooCulmInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bs.x - swayZ * 3.8 * bs.scale, bs.y + 3.85 * bs.scale, bs.z + swayX * 3.8 * bs.scale);
      dummy.rotation.set(swayX * 1.6, bs.rotY + 0.4, swayZ * 1.6);
      dummy.scale.setScalar(bs.scale * 1.25);
      dummy.updateMatrix();
      bambooLeafInst.setMatrixAt(i, dummy.matrix);
    }
    bambooCulmInst.instanceMatrix.needsUpdate = true;
    bambooLeafInst.instanceMatrix.needsUpdate = true;
  };

  // Run one initial tick so all InstancedMesh matrices are populated immediately at frame 0
  updateDynamic(0.016);

  return {
    root,
    waterMesh,
    willowFrondInst,
    lotusPetalInst,
    bambooCulmInst,
    cameraColliders,
    stats: {
      karstPeakCount: karstSpecs.length,
      willowFrondCount: frondPoints.length,
      lotusLanternCount: lotusCount,
      bambooStalkCount: bambooSpots.length,
      spiritReedCount: reedClusters.length * reedsPerCluster,
    },
    update: updateDynamic,
  };
}
