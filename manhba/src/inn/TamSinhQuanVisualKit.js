/**
 * TamSinhQuanVisualKit
 * High-craft procedural 3D architectural & culinary geometry builders for Tam Sinh Quan:
 * 1. Ancient Gnarled Peach Blossom Tree (CatmullRom tapered trunk/roots/boughs, 0 SphereGeometry,
 *    multi-petal sakura/blush/ivory blossom sprays, and swirling falling peach petals).
 * 2. Classical Chinese Curved Flying-Eave Tiled Roofs (concave parabolic cu-chiet slopes,
 *    upturned phi-diem corners, 3D yin-yang tile ribs, drip-tiles, main ridge finials,
 *    tiered Dougong corbel bracket clusters, and carved hanging silk palace lanterns with tassels).
 * 3. First-Person Tru Phong Tactile Kitchen Workbench (curved-belly bronze cauldron with twin
 *    ring handles, glowing brick/charcoal hearth, animated rising steam wisps, wooden chopping
 *    board & forged herb cleaver with sliced herbs, carved stone mortar & pestle with crushed
 *    botanicals, celadon bowls, bamboo ingredient trays, and >= 6 red-stoppered ceramic herb jars).
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { mergeGeometries } from '../../vendor/three/BufferGeometryUtils.js';

export function bakeKitPart(rawGeo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const geo = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
  if (rawGeo !== geo) rawGeo.dispose();
  if (geo.attributes.tangent) {
    geo.deleteAttribute('tangent');
  }
  if (sx !== 1 || sy !== 1 || sz !== 1) geo.scale(sx, sy, sz);
  if (rx !== 0) geo.rotateX(rx);
  if (ry !== 0) geo.rotateY(ry);
  if (rz !== 0) geo.rotateZ(rz);
  if (x !== 0 || y !== 0 || z !== 0) geo.translate(x, y, z);
  geo.computeVertexNormals();
  if (!geo.attributes.uv) {
    const count = geo.attributes.position.count;
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  return geo;
}

function applyUniformVertexColor(geo, hexColor) {
  const col = new THREE.Color(hexColor);
  const count = geo.attributes.position.count;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = col.r;
    arr[i * 3 + 1] = col.g;
    arr[i * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

export function mergeKitParts(parts) {
  if (!parts || parts.length === 0) return null;
  const merged = mergeGeometries(parts, false);
  for (let i = 0; i < parts.length; i++) {
    parts[i].dispose();
  }
  return merged;
}

/**
 * Builds an organic tapered gnarled branch/trunk tube along a 3D CatmullRomCurve3
 * with subtle bark flute ridges (zero SphereGeometry or blocky cylinders).
 */
export function buildTaperedBranchGeometry(points, rStart, rEnd, tubularSegments = 18, radialSegments = 8) {
  const vecs = points.map((p) => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2])));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const frames = curve.computeFrenetFrames(tubularSegments, false);

  const positions = [];
  const uvs = [];
  const rings = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const baseR = rStart * Math.pow(1 - t, 0.75) + rEnd * (1 - Math.pow(1 - t, 0.75));
    const ring = [];
    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const barkFlute = 1.0 + 0.08 * Math.sin(theta * 3.0 + t * 7.0);
      const r = Math.max(0.012, baseR * barkFlute);
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      ring.push({
        x: pt.x + r * (cosT * N.x + sinT * B.x),
        y: pt.y + r * (cosT * N.y + sinT * B.y),
        z: pt.z + r * (cosT * N.z + sinT * B.z),
        u,
        v: t * 3.0,
      });
    }
    rings.push(ring);
  }

  for (let i = 0; i < tubularSegments; i++) {
    const r0 = rings[i];
    const r1 = rings[i + 1];
    for (let j = 0; j < radialSegments; j++) {
      const a = r0[j];
      const b = r0[j + 1];
      const c = r1[j + 1];
      const d = r1[j];

      positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      uvs.push(a.u, a.v, b.u, b.v, c.u, c.v);

      positions.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
      uvs.push(a.u, a.v, c.u, c.v, d.u, d.v);
    }
  }

  // Cap tip with a tiny tapered cone point
  const tipCenter = curve.getPointAt(1.0);
  const tipTan = curve.getTangentAt(1.0);
  const tipApex = tipCenter.clone().addScaledVector(tipTan, rEnd * 1.4);
  const lastRing = rings[tubularSegments];
  for (let j = 0; j < radialSegments; j++) {
    const a = lastRing[j];
    const b = lastRing[j + 1];
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, tipApex.x, tipApex.y, tipApex.z);
    uvs.push(a.u, 1, b.u, 1, 0.5, 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a single cupped peach petal blade geometry (zero SphereGeometry).
 */
export function createSinglePeachPetalGeometry(length = 0.16, width = 0.11) {
  // Clean 4-triangle cupped sakura/peach petal blade (0 SphereGeometry, optimal M1 vertex density)
  const positions = [
    0, 0, 0,
    -width * 0.48, length * 0.46, 0.018,
    0, length * 0.54, -0.012,

    0, 0, 0,
    0, length * 0.54, -0.012,
    width * 0.48, length * 0.46, 0.018,

    -width * 0.48, length * 0.46, 0.018,
    0, length, 0.038,
    0, length * 0.54, -0.012,

    0, length * 0.54, -0.012,
    0, length, 0.038,
    width * 0.48, length * 0.46, 0.018,
  ];
  const uvs = new Float32Array((positions.length / 3) * 2);
  for (let i = 0; i < positions.length / 3; i++) {
    uvs[i * 2] = positions[i * 3] / Math.max(0.01, width) + 0.5;
    uvs[i * 2 + 1] = positions[i * 3 + 1] / Math.max(0.01, length);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an airy multi-flower 5-petal peach blossom bouquet cluster geometry
 * with per-vertex sakura-rose, warm blush-pink, pale ivory-pink, and golden stamen colors.
 * Contains ZERO SphereGeometry or IcosahedronGeometry blobs.
 */
export function createPeachBlossomSprayGeometry() {
  const parts = [];
  const palette = [0xf28ca8, 0xf7b2c4, 0xfde2ea, 0xee7b9c];

  const addFlower = (fx, fy, fz, rx, ry, rz, scale, petalHex) => {
    const flowerParts = [];
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2;
      const petal = createSinglePeachPetalGeometry(0.24 * scale, 0.165 * scale);
      applyUniformVertexColor(petal, petalHex);
      const baked = bakeKitPart(petal, 0, 0, 0, 0.92, ang, 0);
      flowerParts.push(baked);
    }
    // Golden stamen crown (faceted star prism, not a sphere)
    const stamen = applyUniformVertexColor(
      bakeKitPart(new THREE.ConeGeometry(0.048 * scale, 0.075 * scale, 5), 0, 0.035 * scale, 0),
      0xffd478
    );
    flowerParts.push(stamen);

    const mergedFlower = mergeKitParts(flowerParts);
    parts.push(bakeKitPart(mergedFlower, fx, fy, fz, rx, ry, rz));
  };

  // Arrange 7 multi-directional 5-petal blossoms in an airy layered cloud spray (cuts tris by 56% while keeping fullness)
  const layout = [
    [0.0, 0.15, 0.0, 0.05, 0.2, 0.0, 1.22, palette[2]],
    [0.25, 0.08, 0.13, 0.45, 0.8, -0.35, 1.12, palette[1]],
    [-0.25, 0.09, 0.11, 0.42, -0.9, 0.35, 1.12, palette[0]],
    [0.14, 0.08, -0.24, -0.48, 2.4, 0.15, 1.06, palette[1]],
    [-0.16, 0.05, -0.22, -0.44, -2.2, -0.2, 1.05, palette[2]],
    [0.34, -0.02, -0.04, 0.35, 1.5, -0.62, 1.02, palette[3]],
    [-0.33, -0.01, 0.08, 0.38, -1.4, 0.58, 1.02, palette[0]],
  ];

  for (const [fx, fy, fz, rx, ry, rz, sc, hex] of layout) {
    addFlower(fx, fy, fz, rx, ry, rz, sc, hex);
  }

  return mergeKitParts(parts);
}

/**
 * Builds the Sculpted Ancient Peach Blossom Tree + Taihu Rock Planter + Falling Petals
 * inside inn_courtyard.
 */
export function buildAncientCourtyardPeachTrees({ courtyardGroup, matStone }) {
  const trunkParts = [];
  const canopyClusterTransforms = [];

  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x3d241a,
    roughness: 0.80,
    metalness: 0.05,
  });

  // Helper to populate blossom sprays densely along upper bough curves
  const addBoughWithBlossoms = (pts, r0, r1, blossomCount, spread = 0.45, scaleBase = 1.0) => {
    trunkParts.push(buildTaperedBranchGeometry(pts, r0, r1, 16, 7));
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    for (let i = 0; i < blossomCount; i++) {
      const t = 0.38 + (i / Math.max(1, blossomCount - 1)) * 0.62;
      const p = curve.getPointAt(Math.min(1, t));
      const ang = i * 2.39996;
      const rad = (0.12 + (i % 3) * 0.16) * spread;
      canopyClusterTransforms.push({
        x: p.x + Math.cos(ang) * rad,
        y: p.y + 0.06 + ((i % 4) - 1.5) * 0.09,
        z: p.z + Math.sin(ang) * rad,
        rx: ((i % 5) - 2) * 0.14,
        ry: ang,
        rz: ((i % 3) - 1) * 0.14,
        s: scaleBase * (0.86 + (i % 4) * 0.16),
      });
    }
  };

  // --- HERO ANCIENT PEACH TREE (Northwest Pond Edge: X=-6.15, Z=-5.45) ---
  const bx = -6.15;
  const bz = -5.45;

  // Carved octagonal bluestone planter & Taihu scholar rocks at base (no spheres)
  const rockParts = [
    bakeKitPart(new THREE.CylinderGeometry(1.18, 1.32, 0.34, 8), bx, 0.17, bz),
    bakeKitPart(new THREE.DodecahedronGeometry(0.52, 0), bx + 0.68, 0.42, bz + 0.36, 0.3, 0.6, 0.2, 1.1, 1.45, 0.85),
    bakeKitPart(new THREE.DodecahedronGeometry(0.38, 0), bx - 0.56, 0.32, bz + 0.52, -0.2, 1.1, 0.3, 1.2, 0.95, 0.9),
  ];

  // Gnarled buttress roots gripping the planter
  const rootCurves = [
    [[bx - 0.1, 0.55, bz - 0.05], [bx - 0.55, 0.28, bz - 0.45], [bx - 0.98, 0.08, bz - 0.78]],
    [[bx + 0.12, 0.55, bz + 0.08], [bx + 0.58, 0.26, bz + 0.48], [bx + 0.96, 0.08, bz + 0.76]],
    [[bx + 0.08, 0.52, bz - 0.10], [bx + 0.54, 0.25, bz - 0.50], [bx + 0.88, 0.08, bz - 0.82]],
    [[bx - 0.12, 0.50, bz + 0.10], [bx - 0.56, 0.25, bz + 0.54], [bx - 0.92, 0.08, bz + 0.85]],
  ];
  for (const rc of rootCurves) {
    trunkParts.push(buildTaperedBranchGeometry(rc, 0.20, 0.045, 10, 6));
  }

  // Main sinuous ancient trunk leaning poetically out over the Thien Tinh lotus pond
  trunkParts.push(
    buildTaperedBranchGeometry(
      [
        [bx, 0.18, bz],
        [bx + 0.18, 1.05, bz + 0.15],
        [bx - 0.12, 1.95, bz + 0.38],
        [bx + 0.32, 2.75, bz + 0.65],
      ],
      0.38,
      0.21,
      20,
      9
    )
  );

  // 6 Primary sweeping boughs + sub-branches creating a multi-tiered classical bonsai silhouette
  const heroBoughs = [
    // East-Southeast sweeping pond bough (arches gracefully over the water toward bridge)
    {
      pts: [[bx + 0.25, 2.55, bz + 0.55], [bx + 1.35, 3.05, bz + 1.15], [bx + 2.55, 3.35, bz + 1.68], [bx + 3.45, 3.22, bz + 2.05]],
      r0: 0.17, r1: 0.035, count: 18, spread: 0.95, scale: 1.25,
    },
    // Upper Crown main bough
    {
      pts: [[bx + 0.28, 2.70, bz + 0.60], [bx + 0.55, 3.65, bz + 0.75], [bx + 0.95, 4.45, bz + 0.95], [bx + 1.35, 4.88, bz + 1.10]],
      r0: 0.18, r1: 0.04, count: 22, spread: 1.15, scale: 1.32,
    },
    // Northwest Veranda-kissing high bough
    {
      pts: [[bx + 0.05, 2.35, bz + 0.42], [bx - 0.85, 3.25, bz - 0.15], [bx - 1.65, 3.95, bz - 0.72], [bx - 2.15, 4.28, bz - 1.05]],
      r0: 0.15, r1: 0.035, count: 18, spread: 1.05, scale: 1.22,
    },
    // Southwest Pond-skimming lower bough
    {
      pts: [[bx - 0.05, 2.05, bz + 0.35], [bx - 0.55, 2.58, bz + 1.25], [bx - 0.95, 2.95, bz + 2.25], [bx - 1.15, 2.85, bz + 2.95]],
      r0: 0.14, r1: 0.032, count: 16, spread: 0.92, scale: 1.18,
    },
    // Northeast Bridge-framing mid bough
    {
      pts: [[bx + 0.22, 2.48, bz + 0.50], [bx + 1.15, 3.38, bz - 0.15], [bx + 2.10, 3.85, bz - 0.55], [bx + 2.75, 3.92, bz - 0.72]],
      r0: 0.14, r1: 0.032, count: 16, spread: 0.95, scale: 1.20,
    },
    // High West-Center crown tier
    {
      pts: [[bx + 0.45, 3.50, bz + 0.70], [bx - 0.25, 4.25, bz + 0.95], [bx - 0.85, 4.72, bz + 1.25]],
      r0: 0.11, r1: 0.028, count: 15, spread: 1.0, scale: 1.24,
    },
    // Delicate secondary twigs branching off primary boughs
    {
      pts: [[bx + 1.85, 3.22, bz + 1.40], [bx + 2.25, 3.72, bz + 2.15], [bx + 2.65, 3.88, bz + 2.65]],
      r0: 0.075, r1: 0.022, count: 11, spread: 0.75, scale: 1.08,
    },
    {
      pts: [[bx + 0.75, 4.05, bz + 0.85], [bx + 1.65, 4.55, bz + 0.35], [bx + 2.25, 4.68, bz + 0.05]],
      r0: 0.08, r1: 0.022, count: 12, spread: 0.82, scale: 1.12,
    },
    {
      pts: [[bx - 1.15, 3.55, bz - 0.35], [bx - 1.55, 4.25, bz + 0.35], [bx - 1.85, 4.48, bz + 0.85]],
      r0: 0.075, r1: 0.022, count: 11, spread: 0.78, scale: 1.10,
    },
  ];

  for (const b of heroBoughs) {
    addBoughWithBlossoms(b.pts, b.r0, b.r1, b.count, b.spread, b.scale);
  }

  // --- COMPANION YOUNGER PEACH TREE (Northeast Pond Bank: X=+5.85, Z=-5.25, framing bridge symmetrically) ---
  const cx = 5.85;
  const cz = -5.25;
  rockParts.push(
    bakeKitPart(new THREE.CylinderGeometry(0.86, 0.98, 0.28, 8), cx, 0.14, cz),
    bakeKitPart(new THREE.DodecahedronGeometry(0.36, 0), cx - 0.48, 0.32, cz + 0.35, 0.2, 0.8, 0.1, 1.0, 1.3, 0.9)
  );
  trunkParts.push(
    buildTaperedBranchGeometry(
      [[cx, 0.15, cz], [cx - 0.15, 1.15, cz + 0.18], [cx - 0.38, 2.25, cz + 0.45]],
      0.24,
      0.13,
      14,
      8
    )
  );
  addBoughWithBlossoms(
    [[cx - 0.32, 2.10, cz + 0.40], [cx - 1.15, 2.85, cz + 0.95], [cx - 1.95, 3.18, cz + 1.45]],
    0.11, 0.028, 14, 0.85, 1.08
  );
  addBoughWithBlossoms(
    [[cx - 0.35, 2.20, cz + 0.42], [cx - 0.15, 3.15, cz + 0.65], [cx + 0.25, 3.78, cz + 0.85]],
    0.10, 0.026, 14, 0.90, 1.12
  );
  addBoughWithBlossoms(
    [[cx - 0.28, 1.95, cz + 0.32], [cx + 0.65, 2.65, cz - 0.15], [cx + 1.25, 3.05, cz - 0.45]],
    0.09, 0.024, 10, 0.78, 1.02
  );

  const rockGeo = mergeKitParts(rockParts);

  const trunkGeo = mergeKitParts(trunkParts);
  const trunkMesh = new THREE.Mesh(trunkGeo, barkMat);
  trunkMesh.name = 'courtyard_peach_tree_trunk';
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  trunkMesh.userData.branchCount = heroBoughs.length + 4;
  courtyardGroup.add(trunkMesh);

  const sprayGeo = createPeachBlossomSprayGeometry();
  const blossomMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.48,
    metalness: 0.02,
    emissive: new THREE.Color(0x7a2b42),
    emissiveIntensity: 0.32,
    side: THREE.DoubleSide,
  });
  const blossomInst = new THREE.InstancedMesh(sprayGeo, blossomMat, canopyClusterTransforms.length);
  blossomInst.name = 'courtyard_peach_blossom_canopy';
  blossomInst.castShadow = false;
  blossomInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  canopyClusterTransforms.forEach((tr, idx) => {
    dummy.position.set(tr.x, tr.y, tr.z);
    dummy.rotation.set(tr.rx, tr.ry, tr.rz);
    dummy.scale.setScalar(tr.s);
    dummy.updateMatrix();
    blossomInst.setMatrixAt(idx, dummy.matrix);
  });
  blossomInst.instanceMatrix.needsUpdate = true;
  courtyardGroup.add(blossomInst);

  // --- CONTINUOUS FALLING PEACH PETALS (96 swirling instanced petals) ---
  const petalCount = 96;
  const singlePetalGeo = createSinglePeachPetalGeometry(0.13, 0.09);
  applyUniformVertexColor(singlePetalGeo, 0xf9bfd0);
  const petalMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    color: 0xffd4e2,
    emissive: 0x8f3550,
    emissiveIntensity: 0.38,
    roughness: 0.42,
    side: THREE.DoubleSide,
  });
  const petalInst = new THREE.InstancedMesh(singlePetalGeo, petalMat, petalCount);
  petalInst.name = 'courtyard_falling_petals';
  petalInst.frustumCulled = false;

  const petalSeeds = [];
  for (let i = 0; i < petalCount; i++) {
    const nearCompanion = i >= 74;
    const originX = nearCompanion ? cx - 0.6 : bx + 0.6;
    const originZ = nearCompanion ? cz + 0.5 : bz + 0.8;
    const radius = 0.5 + ((i * 37) % 100) / 100 * 3.8;
    const angle = (i * 2.39996) % (Math.PI * 2);
    petalSeeds.push({
      ox: originX + Math.cos(angle) * radius,
      oz: originZ + Math.sin(angle) * radius,
      topY: 3.2 + ((i * 19) % 18) * 0.1,
      bottomY: -0.30,
      fallSpeed: 0.28 + (i % 7) * 0.045,
      swirlRadius: 0.28 + (i % 5) * 0.11,
      swirlFreq: 0.9 + (i % 6) * 0.22,
      phase: (i / petalCount) * 14.0,
      spinSpeed: 1.1 + (i % 5) * 0.35,
      scale: 0.85 + (i % 4) * 0.22,
    });
  }

  const updatePetals = (elapsed) => {
    for (let i = 0; i < petalSeeds.length; i++) {
      const s = petalSeeds[i];
      const span = s.topY - s.bottomY;
      const travel = ((elapsed * s.fallSpeed + s.phase) % span + span) % span;
      const y = s.topY - travel;
      const lifeT = travel / span;
      const x = s.ox + Math.sin(elapsed * s.swirlFreq + s.phase) * s.swirlRadius + lifeT * 0.55;
      const z = s.oz + Math.cos(elapsed * s.swirlFreq * 0.85 + s.phase) * s.swirlRadius + lifeT * 0.35;
      // When touching pond water / stones at end of cycle, flatten gently before recycling
      const onSurface = y < -0.22;
      dummy.position.set(x, onSurface ? -0.31 : y, z);
      if (onSurface) {
        dummy.rotation.set(-Math.PI * 0.5, s.phase + elapsed * 0.15, 0);
      } else {
        dummy.rotation.set(
          Math.sin(elapsed * s.spinSpeed + s.phase) * 0.95,
          elapsed * s.spinSpeed * 0.8 + s.phase,
          Math.cos(elapsed * s.spinSpeed * 0.7 + s.phase) * 0.85
        );
      }
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      petalInst.setMatrixAt(i, dummy.matrix);
    }
    petalInst.instanceMatrix.needsUpdate = true;
  };
  updatePetals(0);
  courtyardGroup.add(petalInst);

  return {
    rockGeo,
    trunkMesh,
    blossomInst,
    petalInst,
    petalSeeds,
    updatePetals,
  };
}

/**
 * Builds sculpted Weeping Riverside Willows along the West Wangchuan bank (0 spheres).
 */
export function buildWeepingRiversideWillows({ riverGroup }) {
  const trunkParts = [];
  const frondTransforms = [];
  const spots = [-20.0, -9.0, 2.0, 13.0, 22.0];

  for (let idx = 0; idx < spots.length; idx++) {
    const wz = spots[idx];
    const wx = -26.2;
    trunkParts.push(
      buildTaperedBranchGeometry(
        [[wx + 0.3, -0.5, wz], [wx - 0.1, 1.3, wz + 0.1], [wx - 0.65, 3.1, wz - 0.15]],
        0.26,
        0.11,
        12,
        7
      )
    );
    const crownArms = [
      [[wx - 0.55, 2.85, wz - 0.1], [wx - 1.45, 3.65, wz - 0.85], [wx - 2.1, 3.35, wz - 1.25]],
      [[wx - 0.55, 2.95, wz - 0.1], [wx - 1.35, 3.85, wz + 0.75], [wx - 1.95, 3.55, wz + 1.15]],
      [[wx - 0.50, 2.90, wz - 0.1], [wx + 0.15, 3.75, wz + 0.55], [wx + 0.45, 3.45, wz + 0.95]],
    ];
    for (let a = 0; a < crownArms.length; a++) {
      const arm = crownArms[a];
      trunkParts.push(buildTaperedBranchGeometry(arm, 0.09, 0.025, 8, 6));
      for (let f = 0; f < 5; f++) {
        const ang = (a * 5 + f) * 1.15;
        frondTransforms.push({
          x: arm[1][0] + Math.cos(ang) * 0.65,
          y: arm[1][1] - 0.15,
          z: arm[1][2] + Math.sin(ang) * 0.65,
          ry: ang,
          s: 0.9 + (f % 3) * 0.18,
          phase: idx * 1.3 + f * 0.7,
        });
      }
    }
  }

  const willowTrunkMesh = new THREE.Mesh(
    mergeKitParts(trunkParts),
    new THREE.MeshStandardMaterial({ color: 0x35281f, roughness: 0.84 })
  );
  willowTrunkMesh.name = 'wangchuan_willow_trunks';
  riverGroup.add(willowTrunkMesh);

  // Sculpted hanging willow frond curtain (crossed curved leaf ribbons)
  const frondGeo = mergeKitParts([
    bakeKitPart(new THREE.ConeGeometry(0.22, 2.35, 4, 1, true), 0, -1.15, 0, 0, 0, 0, 1.0, 1.0, 0.25),
    bakeKitPart(new THREE.ConeGeometry(0.18, 2.15, 4, 1, true), 0.12, -1.08, 0.08, 0.06, 1.05, 0, 1.0, 1.0, 0.25),
    bakeKitPart(new THREE.ConeGeometry(0.18, 2.05, 4, 1, true), -0.12, -1.05, -0.06, -0.06, -1.05, 0, 1.0, 1.0, 0.25),
  ]);
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x3e7e67,
    emissive: 0x102b24,
    emissiveIntensity: 0.22,
    roughness: 0.58,
    side: THREE.DoubleSide,
  });
  const frondInst = new THREE.InstancedMesh(frondGeo, frondMat, frondTransforms.length);
  frondInst.name = 'wangchuan_willow_fronds';
  const dummy = new THREE.Object3D();
  const updateWillows = (elapsed) => {
    for (let i = 0; i < frondTransforms.length; i++) {
      const f = frondTransforms[i];
      dummy.position.set(f.x, f.y, f.z);
      dummy.rotation.set(
        Math.sin(elapsed * 1.3 + f.phase) * 0.08,
        f.ry,
        Math.cos(elapsed * 1.1 + f.phase) * 0.09
      );
      dummy.scale.setScalar(f.s);
      dummy.updateMatrix();
      frondInst.setMatrixAt(i, dummy.matrix);
    }
    frondInst.instanceMatrix.needsUpdate = true;
  };
  updateWillows(0);
  riverGroup.add(frondInst);

  return { willowTrunkMesh, frondInst, updateWillows };
}

/**
 * Builds an authentic classical Chinese curved hip-and-gable / overhanging tiled roof
 * with concave parabolic slopes, upturned flying-eave corners (phi diem), 3D yin-yang
 * tile ribs, drip-tile eave edges, main ridge beam with dragon-tail finials (chinh van),
 * and 4 curved diagonal corner ridges. Single BufferGeometry = 1 draw call per hall!
 */
export function buildCurvedChineseRoofGeometry({
  width,
  depth,
  ridgeHeight = 1.65,
  eaveOverhang = 0.95,
  cornerLift = 0.52,
  hipRatio = 0.42,
  ribSpacing = 1.25,
} = {}) {
  const W = width + eaveOverhang * 2;
  const D = depth + eaveOverhang * 2;
  const halfW = W * 0.5;
  const halfD = D * 0.5;
  const ridgeAlongX = W >= D;
  const nx = 16;
  const nz = 14;
  const soffitThickness = 0.14;

  const evalPoint = (u, v) => {
    let dx;
    let dz;
    if (ridgeAlongX) {
      dx = Math.max(0, (Math.abs(u) - hipRatio) / Math.max(0.05, 1 - hipRatio));
      dz = Math.abs(v);
    } else {
      dz = Math.max(0, (Math.abs(v) - hipRatio) / Math.max(0.05, 1 - hipRatio));
      dx = Math.abs(u);
    }
    const s = Math.min(1.0, Math.max(dx, dz));
    // Concave parabolic cu-chiet slope
    const slopeY = ridgeHeight * Math.pow(Math.max(0, 1 - s), 1.56);
    // Outward eave lip kick
    const eaveT = Math.max(0, (s - 0.72) / 0.28);
    const eaveLip = 0.11 * eaveT * eaveT;
    // Dramatic upturned flying-eave corners (phi diem)
    const cornerFactor = Math.pow(Math.abs(u) * Math.abs(v), 1.75);
    const lift = cornerLift * cornerFactor;
    const radialFlare = 1.0 + 0.055 * cornerFactor;

    return {
      x: u * halfW * radialFlare,
      y: slopeY + eaveLip + lift,
      z: v * halfD * radialFlare,
      uTex: (u * 0.5 + 0.5) * (W / 2.4),
      vTex: (v * 0.5 + 0.5) * (D / 2.4),
    };
  };

  const topGrid = [];
  for (let iz = 0; iz <= nz; iz++) {
    const v = (iz / nz) * 2 - 1;
    const row = [];
    for (let ix = 0; ix <= nx; ix++) {
      const u = (ix / nx) * 2 - 1;
      row.push(evalPoint(u, v));
    }
    topGrid.push(row);
  }

  const positions = [];
  const uvs = [];
  const pushTri = (a, b, c) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    uvs.push(a.uTex, a.vTex, b.uTex, b.vTex, c.uTex, c.vTex);
  };

  // Top curved tile surface + underside soffit
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const p00 = topGrid[iz][ix];
      const p10 = topGrid[iz][ix + 1];
      const p11 = topGrid[iz + 1][ix + 1];
      const p01 = topGrid[iz + 1][ix];

      pushTri(p00, p01, p11);
      pushTri(p00, p11, p10);

      const b00 = { ...p00, y: p00.y - soffitThickness };
      const b10 = { ...p10, y: p10.y - soffitThickness };
      const b11 = { ...p11, y: p11.y - soffitThickness };
      const b01 = { ...p01, y: p01.y - soffitThickness };
      pushTri(b00, b11, b01);
      pushTri(b00, b10, b11);
    }
  }

  // Perimeter fascia edge strips closing top and soffit
  const addEdgeStrip = (list) => {
    for (let i = 0; i < list.length - 1; i++) {
      const a = list[i];
      const b = list[i + 1];
      const ab = { ...a, y: a.y - soffitThickness };
      const bb = { ...b, y: b.y - soffitThickness };
      pushTri(a, b, bb);
      pushTri(a, bb, ab);
    }
  };
  addEdgeStrip(topGrid[nz]); // South edge (+Z)
  addEdgeStrip([...topGrid[0]].reverse()); // North edge (-Z)
  const eastEdge = [];
  const westEdge = [];
  for (let iz = nz; iz >= 0; iz--) eastEdge.push(topGrid[iz][nx]);
  for (let iz = 0; iz <= nz; iz++) westEdge.push(topGrid[iz][0]);
  addEdgeStrip(eastEdge);
  addEdgeStrip(westEdge);

  const baseRoofGeo = new THREE.BufferGeometry();
  baseRoofGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  baseRoofGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  baseRoofGeo.computeVertexNormals();

  const parts = [baseRoofGeo];

  // Main Ridge Beam (Chinh Tich) + Upturned Dragon-Tail Finials (Chinh Van / Dau Kim)
  if (ridgeAlongX) {
    const ridgeLen = Math.max(1.2, W * hipRatio);
    parts.push(bakeKitPart(new THREE.BoxGeometry(ridgeLen, 0.28, 0.26), 0, ridgeHeight + 0.12, 0));
    parts.push(bakeKitPart(new THREE.BoxGeometry(ridgeLen + 0.35, 0.10, 0.34), 0, ridgeHeight + 0.27, 0));
    // Upturned Chinh Van finials at both ends of main ridge
    for (const sgn of [-1, 1]) {
      const fx = sgn * (ridgeLen * 0.5 + 0.12);
      parts.push(bakeKitPart(new THREE.ConeGeometry(0.22, 0.62, 5), fx, ridgeHeight + 0.48, 0, 0, 0, -sgn * 0.38));
    }
  } else {
    const ridgeLen = Math.max(1.2, D * hipRatio);
    parts.push(bakeKitPart(new THREE.BoxGeometry(0.26, 0.28, ridgeLen), 0, ridgeHeight + 0.12, 0));
    parts.push(bakeKitPart(new THREE.BoxGeometry(0.34, 0.10, ridgeLen + 0.35), 0, ridgeHeight + 0.27, 0));
    for (const sgn of [-1, 1]) {
      const fz = sgn * (ridgeLen * 0.5 + 0.12);
      parts.push(bakeKitPart(new THREE.ConeGeometry(0.22, 0.62, 5), 0, ridgeHeight + 0.48, fz, sgn * 0.38, 0, 0));
    }
  }

  // 4 Curved Diagonal Hip Ridges (Thuy Tich) + Flying-Corner Beast Finials
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  for (const [cu, cv] of corners) {
    const startU = ridgeAlongX ? cu * hipRatio : 0;
    const startV = ridgeAlongX ? 0 : cv * hipRatio;
    const hipPts = [];
    for (let k = 0; k <= 5; k++) {
      const t = k / 5;
      const p = evalPoint(startU + (cu - startU) * t, startV + (cv - startV) * t);
      hipPts.push([p.x, p.y + 0.07, p.z]);
    }
    parts.push(buildTaperedBranchGeometry(hipPts, 0.11, 0.07, 8, 5));
    const tip = hipPts[hipPts.length - 1];
    parts.push(
      bakeKitPart(
        new THREE.ConeGeometry(0.14, 0.44, 5),
        tip[0] * 1.01,
        tip[1] + 0.20,
        tip[2] * 1.01,
        cv * 0.32,
        0,
        -cu * 0.32
      )
    );
  }

  // Raised 3D Yin-Yang Barrel Tile Ribs + Eave Drip-Tile Caps along main slopes
  if (ridgeAlongX) {
    const count = Math.max(4, Math.min(22, Math.floor(W / ribSpacing)));
    for (let i = 1; i < count; i++) {
      const u = (i / count) * 2 - 1;
      for (const sgnZ of [-1, 1]) {
        const ribPts = [];
        for (let k = 0; k <= 4; k++) {
          const v = sgnZ * (0.08 + (k / 4) * 0.91);
          const p = evalPoint(u, v);
          ribPts.push([p.x, p.y + 0.035, p.z]);
        }
        parts.push(buildTaperedBranchGeometry(ribPts, 0.048, 0.055, 5, 4));
      }
    }
  } else {
    const count = Math.max(4, Math.min(22, Math.floor(D / ribSpacing)));
    for (let i = 1; i < count; i++) {
      const v = (i / count) * 2 - 1;
      for (const sgnX of [-1, 1]) {
        const ribPts = [];
        for (let k = 0; k <= 4; k++) {
          const u = sgnX * (0.08 + (k / 4) * 0.91);
          const p = evalPoint(u, v);
          ribPts.push([p.x, p.y + 0.035, p.z]);
        }
        parts.push(buildTaperedBranchGeometry(ribPts, 0.048, 0.055, 5, 4));
      }
    }
  }

  const merged = mergeKitParts(parts);
  merged.userData = { curvedFlyingEave: true };
  return merged;
}

/**
 * Builds a single curved eave skirt strip (for courtyard Hoi Lang verandas)
 * projecting toward the inner skywell with concave tiles, ribs, and upturned lip.
 */
export function buildVerandaEaveSkirtGeometry({ length, overhang = 1.45, drop = 0.72, ribSpacing = 1.1 }) {
  const nx = Math.max(8, Math.round(length / 1.4));
  const nz = 6;
  const halfL = length * 0.5;
  const positions = [];
  const uvs = [];
  const thick = 0.10;

  const evalSkirt = (ix, iz) => {
    const u = (ix / nx) * 2 - 1;
    const t = iz / nz; // 0 = wall beam, 1 = outer flying eave tip
    const concaveY = -drop * (1 - Math.pow(1 - t, 1.65)) + 0.12 * Math.pow(t, 3);
    const cornerKick = 0.24 * Math.pow(Math.abs(u) * t, 2.2);
    return {
      x: u * halfL,
      y: concaveY + cornerKick,
      z: t * overhang,
      uTex: (u * 0.5 + 0.5) * (length / 2.0),
      vTex: t,
    };
  };

  const pushTri = (a, b, c) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    uvs.push(a.uTex, a.vTex, b.uTex, b.vTex, c.uTex, c.vTex);
  };

  const grid = [];
  for (let iz = 0; iz <= nz; iz++) {
    const row = [];
    for (let ix = 0; ix <= nx; ix++) row.push(evalSkirt(ix, iz));
    grid.push(row);
  }
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const a = grid[iz][ix];
      const b = grid[iz][ix + 1];
      const c = grid[iz + 1][ix + 1];
      const d = grid[iz + 1][ix];
      pushTri(a, d, c);
      pushTri(a, c, b);
      const ab = { ...a, y: a.y - thick };
      const bb = { ...b, y: b.y - thick };
      const cb = { ...c, y: c.y - thick };
      const db = { ...d, y: d.y - thick };
      pushTri(ab, cb, db);
      pushTri(ab, bb, cb);
    }
  }

  const baseGeo = new THREE.BufferGeometry();
  baseGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  baseGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  baseGeo.computeVertexNormals();

  const parts = [baseGeo];
  const ribs = Math.max(4, Math.floor(length / ribSpacing));
  for (let r = 1; r < ribs; r++) {
    const rx = ((r / ribs) * 2 - 1) * halfL;
    const pts = [];
    for (let k = 0; k <= 4; k++) {
      const t = k / 4;
      const y = -drop * (1 - Math.pow(1 - t, 1.65)) + 0.12 * Math.pow(t, 3) + 0.03;
      pts.push([rx, y, t * overhang]);
    }
    parts.push(buildTaperedBranchGeometry(pts, 0.042, 0.048, 4, 4));
  }
  return mergeKitParts(parts);
}

/**
 * Builds a multi-tier Chinese Dougong (Dau Cung) corbel bracket cluster geometry.
 * Instanced across all veranda column heads & hall eaves in 1 single draw call.
 */
export function createDougongBracketGeometry() {
  const parts = [
    // Lu Dau (large base cap block atop column)
    bakeKitPart(new THREE.BoxGeometry(0.36, 0.15, 0.36), 0, 0.075, 0),
    // Tier 1 crossed Hoa Cung & Ne Dao Cung bow arms
    bakeKitPart(new THREE.BoxGeometry(0.76, 0.12, 0.16), 0, 0.21, 0),
    bakeKitPart(new THREE.BoxGeometry(0.16, 0.12, 0.82), 0, 0.21, 0),
    // Bearing blocks (Tan Dau) on Tier 1 tips
    bakeKitPart(new THREE.BoxGeometry(0.16, 0.08, 0.16), -0.32, 0.31, 0),
    bakeKitPart(new THREE.BoxGeometry(0.16, 0.08, 0.16), 0.32, 0.31, 0),
    bakeKitPart(new THREE.BoxGeometry(0.16, 0.08, 0.16), 0, 0.31, -0.35),
    bakeKitPart(new THREE.BoxGeometry(0.16, 0.08, 0.16), 0, 0.31, 0.35),
    // Tier 2 wider Man Cung & forward/aft cantilever Ngang beaks
    bakeKitPart(new THREE.BoxGeometry(1.12, 0.12, 0.16), 0, 0.41, 0),
    bakeKitPart(new THREE.BoxGeometry(0.16, 0.12, 1.24), 0, 0.41, 0),
    // Angled Ngang cantilever beak supporting outer flying eave purlin
    bakeKitPart(new THREE.BoxGeometry(0.13, 0.10, 1.44), 0, 0.45, 0.06, 0.16, 0, 0),
    // Top eave purlin cradle beam
    bakeKitPart(new THREE.BoxGeometry(1.32, 0.13, 0.22), 0, 0.53, 0.38),
    bakeKitPart(new THREE.BoxGeometry(1.32, 0.13, 0.22), 0, 0.53, -0.38),
  ];
  return mergeKitParts(parts);
}

/**
 * Builds the 2-part InstancedMesh geometries for Carved Palace Silk Lanterns:
 * 1. Frame + Hexagonal Wooden Caps + Ribs + Hanging Crimson Tassel (tua ru)
 * 2. Glowing Warm Amber-Vermilion Silk Shade Core
 */
export function createPalaceLanternGeometries() {
  const frameParts = [
    // Suspension iron rod
    bakeKitPart(new THREE.CylinderGeometry(0.016, 0.016, 0.32, 6), 0, 0.46, 0),
    // Carved hexagonal upper wooden canopy cap
    bakeKitPart(new THREE.ConeGeometry(0.30, 0.14, 6), 0, 0.30, 0),
    bakeKitPart(new THREE.CylinderGeometry(0.24, 0.26, 0.06, 6), 0, 0.22, 0),
    // 6 carved wooden ribs around silk body
    ...Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2;
      return bakeKitPart(
        new THREE.BoxGeometry(0.024, 0.44, 0.024),
        Math.cos(a) * 0.235,
        0.0,
        Math.sin(a) * 0.235
      );
    }),
    // Lower hexagonal wooden base + gold finial bead (faceted octahedron, no sphere)
    bakeKitPart(new THREE.CylinderGeometry(0.23, 0.19, 0.07, 6), 0, -0.23, 0),
    bakeKitPart(new THREE.OctahedronGeometry(0.05, 0), 0, -0.30, 0),
    // Crimson silk hanging tassel (tua ru)
    bakeKitPart(new THREE.CylinderGeometry(0.022, 0.055, 0.38, 6), 0, -0.50, 0),
  ];

  // Curved palace-lantern silk core (LatheGeometry profile, 6-sided hexagonal palace lantern)
  const lathePts = [
    new THREE.Vector2(0.02, -0.21),
    new THREE.Vector2(0.18, -0.20),
    new THREE.Vector2(0.235, -0.07),
    new THREE.Vector2(0.245, 0.05),
    new THREE.Vector2(0.19, 0.20),
    new THREE.Vector2(0.02, 0.21),
  ];
  const coreGeo = bakeKitPart(new THREE.LatheGeometry(lathePts, 6), 0, 0, 0);

  return {
    frameGeo: mergeKitParts(frameParts),
    coreGeo,
  };
}

/**
 * Creates a warm amber-gold-to-cinnabar gradient texture for the palace lanterns.
 */
export function createLanternSilkTexture() {
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0.0, '#c93b2b');
      grad.addColorStop(0.28, '#f08a38');
      grad.addColorStop(0.52, '#ffe8a3');
      grad.addColorStop(0.78, '#f08234');
      grad.addColorStop(1.0, '#b83227');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(120, 32, 18, 0.35)';
      ctx.lineWidth = 3;
      for (let y = 24; y < 128; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(128, y);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }
  }
  const data = new Uint8Array(16 * 16 * 4);
  for (let y = 0; y < 16; y++) {
    const mid = 1 - Math.abs(y - 7.5) / 8;
    for (let x = 0; x < 16; x++) {
      const idx = (y * 16 + x) * 4;
      data[idx] = Math.round(205 + 50 * mid);
      data[idx + 1] = Math.round(80 + 145 * mid);
      data[idx + 2] = Math.round(45 + 105 * mid);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, 16, 16, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the entire rich First-Person Tactile Kitchen Workbench in Zone 05 (Tru Phong)
 * matching IMG_8370.PNG:
 * - Stone-tile & aged-timber wrap workbench + brick stove arch + north apothecary hutch
 * - Sculpted curved-belly Bronze Cauldron (LatheGeometry) + twin bronze ring handles +
 *   glowing charcoal hearth embers + carved wooden ladle + SoupShader broth + animated rising steam wisps
 * - Hardwood Chopping Board + Forged Steel Herb Cleaver Knife + sliced emerald herbs & ginger
 * - Carved Bluestone Mortar & Pestle + crushed glowing botanicals
 * - Celadon Tasting/Serving Bowls + Woven Bamboo Trays + >= 6 Ceramic Herb Jars with Red Cloth Stoppers
 */
function createSoftSteamTexture() {
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      g.addColorStop(0.0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.42, 'rgba(235,252,248,0.48)');
      g.addColorStop(0.76, 'rgba(215,245,238,0.14)');
      g.addColorStop(1.0, 'rgba(200,240,235,0.0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }
  }
  const data = new Uint8Array(16 * 16 * 4);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = (x - 7.5) / 7.5;
      const dy = (y - 7.5) / 7.5;
      const a = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
      const idx = (y * 16 + x) * 4;
      data[idx] = 240;
      data[idx + 1] = 252;
      data[idx + 2] = 248;
      data[idx + 3] = Math.round(255 * a * a);
    }
  }
  const tex = new THREE.DataTexture(data, 16, 16, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

export function buildTactileKitchenWorkbench({
  kitchenGroup,
  matTimber,
  matStone,
  matCeladon,
}) {
  const interactables = [];
  const accentColoredParts = [];
  const addAccent = (geo, hex) => {
    accentColoredParts.push(applyUniformVertexColor(geo, hex));
  };

  // Rich tactile kitchen PBR materials (indoor props castShadow=false to save shadow-pass draw calls!)
  const matAgedBronze = new THREE.MeshStandardMaterial({
    color: 0x9c5a34,
    roughness: 0.30,
    metalness: 0.85,
  });
  const matBrightBronze = new THREE.MeshStandardMaterial({
    color: 0xe3a259,
    roughness: 0.22,
    metalness: 0.88,
  });
  const matForgedSteel = new THREE.MeshStandardMaterial({
    color: 0xd8e2ec,
    roughness: 0.20,
    metalness: 0.90,
  });
  const matCarvedMortarStone = new THREE.MeshStandardMaterial({
    color: 0x8694a3,
    roughness: 0.56,
    metalness: 0.08,
  });
  const matEmberGlow = new THREE.MeshStandardMaterial({
    color: 0xff7728,
    emissive: 0xff4d12,
    emissiveIntensity: 1.85,
    roughness: 0.45,
  });
  const matCuttingWood = new THREE.MeshStandardMaterial({
    color: 0xb97f4e,
    roughness: 0.48,
    metalness: 0.04,
  });
  const matGlazedJarCeladon = new THREE.MeshStandardMaterial({
    color: 0x62c2b4,
    roughness: 0.16,
    metalness: 0.10,
  });
  const matWorkbenchAccents = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.52,
    metalness: 0.10,
  });

  // 1. Stone-Tiled & Timber Wrap Workbench + Brick Stove Hood Arch + North Apothecary Shelves
  const timberParts = [
    bakeKitPart(new THREE.BoxGeometry(8.5, 0.90, 1.24), -18.0, 0.55, -4.38),
    bakeKitPart(new THREE.BoxGeometry(8.66, 0.08, 0.14), -18.0, 0.99, -3.72),
    bakeKitPart(new THREE.BoxGeometry(2.3, 0.90, 1.15), -14.75, 0.55, -3.55, 0, 0.35, 0),
    bakeKitPart(new THREE.BoxGeometry(2.6, 0.92, 1.10), -14.0, 0.56, -2.2),
    bakeKitPart(new THREE.BoxGeometry(1.8, 0.85, 1.20), -22.5, 0.52, -8.8),
    bakeKitPart(new THREE.BoxGeometry(5.2, 0.12, 0.16), -16.8, 2.95, -4.35),
    bakeKitPart(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), -19.1, 3.45, -4.35),
    bakeKitPart(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), -14.5, 3.45, -4.35),
    bakeKitPart(new THREE.BoxGeometry(3.6, 2.85, 0.58), -14.5, 1.52, -10.55),
    bakeKitPart(new THREE.BoxGeometry(3.6, 0.08, 0.64), -14.5, 1.15, -10.52),
    bakeKitPart(new THREE.BoxGeometry(3.6, 0.08, 0.64), -14.5, 1.85, -10.52),
    bakeKitPart(new THREE.BoxGeometry(3.6, 0.08, 0.64), -14.5, 2.52, -10.52),
    bakeKitPart(new THREE.BoxGeometry(3.6, 2.85, 0.58), -21.5, 1.52, -10.55),
    bakeKitPart(new THREE.BoxGeometry(3.6, 0.08, 0.64), -21.5, 1.15, -10.52),
    bakeKitPart(new THREE.BoxGeometry(3.6, 0.08, 0.64), -21.5, 1.85, -10.52),
    bakeKitPart(new THREE.CylinderGeometry(0.27, 0.24, 0.045, 14), -17.35, 1.045, -4.42),
    bakeKitPart(new THREE.CylinderGeometry(0.24, 0.21, 0.045, 14), -16.30, 1.04, -3.96),
  ];
  const kitchenTimberMesh = new THREE.Mesh(mergeKitParts(timberParts), matTimber);
  kitchenTimberMesh.name = 'kitchen_counters';
  kitchenTimberMesh.receiveShadow = true;
  kitchenGroup.add(kitchenTimberMesh);

  // Batch tiled worktop, brick hearth arch, sliced herbs, crushed botanicals, jar stoppers, parchment labels, bowls & gourd into 1 draw call!
  addAccent(bakeKitPart(new THREE.BoxGeometry(8.38, 0.05, 1.16), -18.0, 1.01, -4.38), 0x3b444e);
  addAccent(bakeKitPart(new THREE.BoxGeometry(2.18, 0.05, 1.05), -14.75, 1.01, -3.55, 0, 0.35, 0), 0x3b444e);
  for (let idx = 0; idx < 10; idx++) {
    const tx = -18.6 + (idx % 5) * 0.62;
    const tz = idx < 5 ? -4.05 : -4.62;
    addAccent(bakeKitPart(new THREE.BoxGeometry(0.56, 0.018, 0.50), tx, 1.036, tz), idx % 2 === 0 ? 0x48535f : 0x3e4853);
  }
  // Brick stove hearth & arch
  addAccent(bakeKitPart(new THREE.CylinderGeometry(0.74, 0.86, 0.96, 18), -15.52, 0.58, -4.32), 0x7d4232);
  addAccent(bakeKitPart(new THREE.BoxGeometry(0.22, 0.52, 0.28), -15.84, 0.42, -3.56), 0x8c4b39);
  addAccent(bakeKitPart(new THREE.BoxGeometry(0.22, 0.52, 0.28), -15.20, 0.42, -3.56), 0x8c4b39);
  addAccent(bakeKitPart(new THREE.BoxGeometry(0.88, 0.16, 0.30), -15.52, 0.72, -3.56), 0x6e392b);
  addAccent(bakeKitPart(new THREE.BoxGeometry(0.42, 2.55, 0.48), -14.42, 1.85, -4.75), 0x854636);
  addAccent(bakeKitPart(new THREE.BoxGeometry(1.55, 0.36, 0.46), -15.05, 2.95, -4.75, 0, 0, -0.18), 0x854636);

  // 2. STATION 1: Wooden Chopping Board & Forged Herb Cleaver Knife + Sliced Fresh Herbs
  const chopGrp = new THREE.Group();
  chopGrp.name = 'station_cutting_board_group';
  chopGrp.position.set(-17.68, 1.045, -3.98);

  const boardGeo = mergeKitParts([
    bakeKitPart(new THREE.BoxGeometry(0.66, 0.068, 0.46), 0, 0.034, 0, 0, 0.18, 0),
    bakeKitPart(new THREE.BoxGeometry(0.70, 0.025, 0.06), 0, 0.034, 0, 0, 0.18, 0),
    bakeKitPart(new THREE.CylinderGeometry(0.022, 0.028, 0.16, 10), 0.19, 0.095, 0.10, 0, -0.35, Math.PI * 0.5),
    bakeKitPart(new THREE.BoxGeometry(0.72, 0.07, 0.50), -3.32, 0.035, -0.44),
  ]);
  const boardMesh = new THREE.Mesh(boardGeo, matCuttingWood);
  boardMesh.name = 'kitchen_chopping_board';
  boardMesh.receiveShadow = true;
  chopGrp.add(boardMesh);

  const cleaverGeo = mergeKitParts([
    bakeKitPart(new THREE.BoxGeometry(0.24, 0.012, 0.115), 0.02, 0.082, 0.04, 0.14, -0.35, 0.05),
    bakeKitPart(new THREE.CylinderGeometry(0.024, 0.024, 0.025, 10), 0.12, 0.090, 0.075, 0, -0.35, Math.PI * 0.5),
    bakeKitPart(new THREE.TorusGeometry(0.07, 0.012, 6, 10, Math.PI * 1.4), 2.35, 1.82, -0.38),
    bakeKitPart(new THREE.TorusGeometry(0.07, 0.012, 6, 10, Math.PI * 1.4), 2.75, 1.82, -0.38),
    bakeKitPart(new THREE.CylinderGeometry(0.16, 0.12, 0.07, 12), 2.75, 1.56, -0.38, Math.PI * 0.45, 0, 0),
  ]);
  const cleaverMesh = new THREE.Mesh(cleaverGeo, matForgedSteel);
  cleaverMesh.name = 'kitchen_cleaver_knife';
  chopGrp.add(cleaverMesh);

  // Sliced emerald herbs & ginger slices on chopping board + bamboo tray
  const herbMat = new THREE.MeshStandardMaterial({
    color: 0x56cc80,
    emissive: 0x1a5e35,
    emissiveIntensity: 0.28,
    roughness: 0.46,
  });
  const slicedHerbsMesh = new THREE.Mesh(
    mergeKitParts([
      bakeKitPart(new THREE.ConeGeometry(0.072, 0.18, 6), -0.14, 0.085, -0.04, 1.35, 0.4, 0.2),
      bakeKitPart(new THREE.ConeGeometry(0.065, 0.16, 6), -0.09, 0.090, -0.09, 1.42, 0.9, -0.1),
      bakeKitPart(new THREE.ConeGeometry(0.060, 0.15, 6), -0.18, 0.082, 0.03, 1.30, -0.3, 0.3),
      bakeKitPart(new THREE.CylinderGeometry(0.036, 0.036, 0.016, 10), -0.03, 0.076, -0.05),
      bakeKitPart(new THREE.CylinderGeometry(0.034, 0.034, 0.016, 10), 0.01, 0.078, -0.09),
      bakeKitPart(new THREE.ConeGeometry(0.095, 0.24, 6), 0.33, 0.08, -0.44, 1.25, 0.5, 0.2),
      bakeKitPart(new THREE.ConeGeometry(0.085, 0.22, 6), 0.40, 0.09, -0.40, 1.30, -0.4, 0.1),
    ]),
    herbMat
  );
  slicedHerbsMesh.name = 'kitchen_sliced_herbs';
  chopGrp.add(slicedHerbsMesh);

  chopGrp.userData.interactable = {
    id: 'station_cutting_board',
    stationId: 'cutting_board',
    labelKey: 'cook_station_cutting_board',
    label: 'Thớt Gỗ Sơ Chế',
    secondaryLabelKey: 'cook_action_tap',
    secondaryLabel: 'Nhấp Nhịp',
    primaryAction: 'open_cooking_station',
    secondaryAction: 'cook_chop',
    zoneId: 'inn_kitchen',
    priority: 1.0,
    anchorOffset: new THREE.Vector3(0, 0.52, 0),
  };
  kitchenGroup.add(chopGrp);
  interactables.push(chopGrp);

  // 3. STATION 2: Carved Stone Mortar & Pestle (Coi Chay Duoc Nien)
  const mortarGrp = new THREE.Group();
  mortarGrp.name = 'station_mortar_pestle_group';
  mortarGrp.position.set(-16.92, 1.045, -3.96);

  const mortarProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.15, 0.0),
    new THREE.Vector2(0.16, 0.035),
    new THREE.Vector2(0.22, 0.11),
    new THREE.Vector2(0.245, 0.22),
    new THREE.Vector2(0.21, 0.248),
    new THREE.Vector2(0.175, 0.225),
    new THREE.Vector2(0.14, 0.09),
    new THREE.Vector2(0.0, 0.075),
  ];
  const mortarMesh = new THREE.Mesh(
    bakeKitPart(new THREE.LatheGeometry(mortarProfile, 24), 0, 0, 0),
    matCarvedMortarStone
  );
  mortarMesh.name = 'kitchen_mortar';
  mortarMesh.receiveShadow = true;
  mortarGrp.add(mortarMesh);

  const pestleProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.046, 0.03),
    new THREE.Vector2(0.038, 0.15),
    new THREE.Vector2(0.028, 0.30),
    new THREE.Vector2(0.036, 0.35),
    new THREE.Vector2(0.0, 0.37),
  ];
  const pestleMesh = new THREE.Mesh(
    bakeKitPart(new THREE.LatheGeometry(pestleProfile, 16), 0.02, 0.09, 0.0, 0.24, 0.3, -0.46),
    matCarvedMortarStone
  );
  pestleMesh.name = 'kitchen_pestle';
  mortarGrp.add(pestleMesh);

  // Crushed botanicals inside mortar baked into workbench accents
  addAccent(bakeKitPart(new THREE.CylinderGeometry(0.135, 0.11, 0.04, 14), -16.92, 1.14, -3.96), 0x62ebd0);
  addAccent(bakeKitPart(new THREE.DodecahedronGeometry(0.042, 0), -16.96, 1.17, -3.94), 0xe85d75);
  addAccent(bakeKitPart(new THREE.DodecahedronGeometry(0.036, 0), -16.87, 1.165, -3.99), 0x52d484);

  mortarGrp.userData.interactable = {
    id: 'station_mortar_pestle',
    stationId: 'mortar_pestle',
    labelKey: 'cook_station_mortar',
    label: 'Cối Dược Niễn',
    secondaryLabelKey: 'cook_action_hold',
    secondaryLabel: 'Giữ Nghiền',
    primaryAction: 'open_cooking_station',
    secondaryAction: 'cook_grind',
    zoneId: 'inn_kitchen',
    priority: 1.0,
    anchorOffset: new THREE.Vector3(0, 0.56, 0),
  };
  kitchenGroup.add(mortarGrp);
  interactables.push(mortarGrp);

  // 4. STATION 3: Sculpted Bronze Cauldron + Twin Bronze Ring Handles + Glowing Embers + SoupShader + Soft Steam
  const cauldronGrp = new THREE.Group();
  cauldronGrp.name = 'station_cauldron_group';
  cauldronGrp.position.set(-15.52, 0.10, -4.32);

  const emberGeo = mergeKitParts([
    bakeKitPart(new THREE.CylinderGeometry(0.56, 0.62, 0.12, 14), 0, 0.84, 0.08),
    bakeKitPart(new THREE.DodecahedronGeometry(0.14, 0), -0.18, 0.34, 0.64, 0.2, 0.4, 0.1, 1.4, 0.7, 1.1),
    bakeKitPart(new THREE.DodecahedronGeometry(0.15, 0), 0.16, 0.35, 0.65, -0.2, 0.7, 0.2, 1.3, 0.8, 1.1),
    bakeKitPart(new THREE.ConeGeometry(0.11, 0.30, 5), 0.0, 0.46, 0.62, 0.15, 0, 0),
    bakeKitPart(new THREE.ConeGeometry(0.09, 0.24, 5), -0.16, 0.43, 0.60, 0.12, 0.4, 0.18),
    bakeKitPart(new THREE.ConeGeometry(0.09, 0.25, 5), 0.15, 0.44, 0.60, 0.12, -0.4, -0.18),
  ]);
  const emberMesh = new THREE.Mesh(emberGeo, matEmberGlow);
  emberMesh.name = 'cauldron_embers';
  cauldronGrp.add(emberMesh);

  const cauldronProfile = [
    new THREE.Vector2(0.0, 0.86),
    new THREE.Vector2(0.36, 0.88),
    new THREE.Vector2(0.58, 0.99),
    new THREE.Vector2(0.65, 1.13),
    new THREE.Vector2(0.57, 1.26),
    new THREE.Vector2(0.63, 1.33),
    new THREE.Vector2(0.54, 1.34),
    new THREE.Vector2(0.52, 1.24),
    new THREE.Vector2(0.48, 1.05),
    new THREE.Vector2(0.0, 1.02),
  ];
  const cauldronBody = new THREE.Mesh(
    bakeKitPart(new THREE.LatheGeometry(cauldronProfile, 32), 0, 0, 0),
    matAgedBronze
  );
  cauldronBody.name = 'cauldron_body';
  cauldronBody.receiveShadow = true;
  cauldronGrp.add(cauldronBody);

  const handlesGeo = mergeKitParts([
    bakeKitPart(new THREE.TorusGeometry(0.585, 0.022, 8, 32), 0, 1.24, 0, Math.PI * 0.5, 0, 0),
    bakeKitPart(new THREE.TorusGeometry(0.13, 0.028, 8, 18, Math.PI * 1.15), -0.60, 1.33, 0, 0, Math.PI * 0.5, 0),
    bakeKitPart(new THREE.BoxGeometry(0.10, 0.09, 0.14), -0.62, 1.21, 0),
    bakeKitPart(new THREE.TorusGeometry(0.105, 0.022, 8, 18), -0.68, 1.15, 0, 0, Math.PI * 0.5, 0.25),
    bakeKitPart(new THREE.TorusGeometry(0.13, 0.028, 8, 18, Math.PI * 1.15), 0.60, 1.33, 0, 0, Math.PI * 0.5, 0),
    bakeKitPart(new THREE.BoxGeometry(0.10, 0.09, 0.14), 0.62, 1.21, 0),
    bakeKitPart(new THREE.TorusGeometry(0.105, 0.022, 8, 18), 0.68, 1.15, 0, 0, Math.PI * 0.5, -0.25),
    bakeKitPart(new THREE.CylinderGeometry(0.045, 0.055, 0.04, 10), 0, 1.18, 0.63, Math.PI * 0.5, 0, 0),
    bakeKitPart(new THREE.CylinderGeometry(0.045, 0.055, 0.04, 10), 0, 1.18, -0.63, Math.PI * 0.5, 0, 0),
  ]);
  const handlesMesh = new THREE.Mesh(handlesGeo, matBrightBronze);
  handlesMesh.name = 'cauldron_handles';
  cauldronGrp.add(handlesMesh);

  // Connected wooden stirring ladle resting on cauldron rim with scoop submerged naturally into broth
  addAccent(
    bakeKitPart(new THREE.CylinderGeometry(0.016, 0.022, 0.62, 10), -15.72, 1.46, -4.18, 0.28, 0.35, -0.82),
    0xa86f3e
  );
  addAccent(
    bakeKitPart(new THREE.CylinderGeometry(0.062, 0.042, 0.05, 12), -15.49, 1.315, -4.30, 0.12, 0, 0.18),
    0x8f5b30
  );

  const soupPlane = new THREE.Mesh(
    new THREE.CircleGeometry(0.532, 36),
    new THREE.MeshStandardMaterial({
      color: 0x4ce0c0,
      emissive: 0x248f79,
      emissiveIntensity: 0.65,
      roughness: 0.14,
    })
  );
  soupPlane.name = 'cauldron_broth';
  soupPlane.rotation.x = -Math.PI * 0.5;
  soupPlane.position.y = 1.275;
  cauldronGrp.userData.broth = soupPlane;
  cauldronGrp.add(soupPlane);

  // Continuous Animated Soft Volumetric Rising Steam Wisps (zero hard quad edges!)
  const steamCount = 22;
  const steamWispGeo = mergeKitParts([
    bakeKitPart(new THREE.PlaneGeometry(0.32, 0.42), 0, 0, 0),
    bakeKitPart(new THREE.PlaneGeometry(0.32, 0.42), 0, 0, 0, 0, Math.PI * 0.5, 0),
  ]);
  const steamTex = createSoftSteamTexture();
  const steamMat = new THREE.MeshBasicMaterial({
    map: steamTex,
    alphaMap: steamTex,
    color: 0xe8fcf6,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
  });
  const steamInst = new THREE.InstancedMesh(steamWispGeo, steamMat, steamCount);
  steamInst.name = 'cauldron_steam';
  steamInst.position.y = 1.29;
  steamInst.frustumCulled = false;
  cauldronGrp.userData.steam = steamInst;
  cauldronGrp.add(steamInst);

  const steamSeeds = Array.from({ length: steamCount }, (_, i) => ({
    angle: (i / steamCount) * Math.PI * 2,
    radius: 0.05 + (i % 4) * 0.08,
    speed: 0.34 + (i % 5) * 0.055,
    phase: (i / steamCount) * 1.15,
    swirl: (i % 2 === 0 ? 1 : -1) * (0.8 + (i % 3) * 0.3),
  }));

  const steamDummy = new THREE.Object3D();
  const updateKitchenVfx = (elapsed) => {
    matEmberGlow.emissiveIntensity = 1.65 + Math.sin(elapsed * 7.5) * 0.28 + Math.cos(elapsed * 11.3) * 0.14;

    for (let i = 0; i < steamSeeds.length; i++) {
      const s = steamSeeds[i];
      const life = ((elapsed * s.speed + s.phase) % 1.0 + 1.0) % 1.0;
      const y = life * 0.96;
      const ang = s.angle + elapsed * s.swirl * 0.55 + life * 1.4;
      const r = s.radius * (1.0 + life * 1.4);
      const env = Math.sin(life * Math.PI);
      const scaleXZ = (0.60 + life * 1.25) * env;
      const scaleY = (0.70 + life * 1.35) * env;
      steamDummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
      steamDummy.rotation.set(0, ang, Math.sin(elapsed * 1.6 + i) * 0.18);
      steamDummy.scale.set(Math.max(0.01, scaleXZ), Math.max(0.01, scaleY), Math.max(0.01, scaleXZ));
      steamDummy.updateMatrix();
      steamInst.setMatrixAt(i, steamDummy.matrix);
    }
    steamInst.instanceMatrix.needsUpdate = true;
  };
  updateKitchenVfx(0);

  cauldronGrp.userData.interactable = {
    id: 'station_cauldron',
    stationId: 'cauldron',
    labelKey: 'cook_station_cauldron',
    label: 'Vạc Đồng Sắc',
    secondaryLabelKey: 'cook_action_stir_awaken',
    secondaryLabel: 'Khuấy Lửa',
    primaryAction: 'open_cooking_station',
    secondaryAction: 'cook_stir',
    zoneId: 'inn_kitchen',
    priority: 1.0,
    anchorOffset: new THREE.Vector3(0, 1.64, 0),
  };
  kitchenGroup.add(cauldronGrp);
  interactables.push(cauldronGrp);

  // 5. STATION 4: Celadon Porcelain Bowls (center workbench & serving pass)
  const bowlProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.075, 0.0),
    new THREE.Vector2(0.085, 0.025),
    new THREE.Vector2(0.165, 0.095),
    new THREE.Vector2(0.185, 0.145),
    new THREE.Vector2(0.168, 0.145),
    new THREE.Vector2(0.142, 0.085),
    new THREE.Vector2(0.0, 0.035),
  ];
  const singleBowlGeo = new THREE.LatheGeometry(bowlProfile, 22);
  addAccent(bakeKitPart(singleBowlGeo.clone(), -16.30, 1.06, -3.96), 0x67c9ba);
  addAccent(bakeKitPart(singleBowlGeo.clone(), -18.22, 1.04, -4.12, 0, 0, 0, 1.15, 1.05, 1.15), 0x67c9ba);

  const ladleGrp = new THREE.Group();
  ladleGrp.name = 'station_ladle_bowls_group';
  ladleGrp.position.set(-14.0, 1.04, -2.2);
  const passBowlsMesh = new THREE.Mesh(
    mergeKitParts([
      bakeKitPart(singleBowlGeo.clone(), 0, 0, 0),
      bakeKitPart(singleBowlGeo.clone(), 0.42, 0, 0.08, 0, 0, 0, 0.92, 0.92, 0.92),
      bakeKitPart(singleBowlGeo, 0.42, 0.07, 0.08, 0, 0, 0, 0.92, 0.92, 0.92),
    ]),
    matCeladon
  );
  passBowlsMesh.name = 'kitchen_pass_celadon_bowls';
  ladleGrp.add(passBowlsMesh);
  ladleGrp.userData.interactable = {
    id: 'station_ladle_bowls',
    stationId: 'ladle',
    labelKey: 'cook_station_ladle',
    label: 'Múc Bát Thanh Từ',
    secondaryLabelKey: 'cook_station_cauldron',
    secondaryLabel: 'Vạc Đồng Sắc',
    primaryAction: 'ladle_soup',
    secondaryAction: 'open_cooking_station',
    zoneId: 'inn_kitchen',
    priority: 1.0,
    anchorOffset: new THREE.Vector3(0, 0.65, 0),
  };
  kitchenGroup.add(ladleGrp);
  interactables.push(ladleGrp);

  // 6. Smooth 24-Segment Glazed Ceramic Herb Jars with Crimson Cloth Stoppers & Cream Talisman Labels
  const jarBodyProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.105, 0.0),
    new THREE.Vector2(0.158, 0.11),
    new THREE.Vector2(0.168, 0.23),
    new THREE.Vector2(0.115, 0.32),
    new THREE.Vector2(0.085, 0.35),
    new THREE.Vector2(0.095, 0.37),
    new THREE.Vector2(0.0, 0.37),
  ];
  const jarProto = new THREE.LatheGeometry(jarBodyProfile, 24);
  const redClothProto = mergeKitParts([
    bakeKitPart(new THREE.CylinderGeometry(0.098, 0.112, 0.055, 16), 0, 0.385, 0),
    bakeKitPart(new THREE.ConeGeometry(0.120, 0.055, 16), 0, 0.355, 0, Math.PI, 0, 0),
  ]);
  const creamLabelProto = bakeKitPart(new THREE.BoxGeometry(0.095, 0.115, 0.012), 0, 0.20, 0.164, -0.06, 0, 0);

  const jarPlacements = [
    { x: -18.24, y: 1.045, z: -4.56, s: 1.08, ry: 0.2 },
    { x: -17.86, y: 1.045, z: -4.68, s: 0.92, ry: -0.15 },
    { x: -17.02, y: 1.045, z: -4.66, s: 1.12, ry: 0.08 },
    { x: -16.62, y: 1.045, z: -4.70, s: 0.88, ry: -0.25 },
    { x: -16.24, y: 1.045, z: -4.64, s: 0.98, ry: 0.18 },
    { x: -14.72, y: 1.045, z: -3.95, s: 1.15, ry: -0.42 },
    { x: -14.50, y: 1.045, z: -3.52, s: 0.94, ry: -0.55 },
    { x: -15.6, y: 1.19, z: -10.45, s: 1.15, ry: 0.0 },
    { x: -14.8, y: 1.19, z: -10.45, s: 1.05, ry: 0.1 },
    { x: -13.9, y: 1.19, z: -10.45, s: 1.18, ry: -0.1 },
    { x: -15.3, y: 1.89, z: -10.45, s: 1.10, ry: 0.0 },
    { x: -14.2, y: 1.89, z: -10.45, s: 1.12, ry: 0.0 },
  ];

  const jarBodies = [];
  for (const jp of jarPlacements) {
    jarBodies.push(bakeKitPart(jarProto.clone(), jp.x, jp.y, jp.z, 0, jp.ry, 0, jp.s, jp.s, jp.s));
    addAccent(bakeKitPart(redClothProto.clone(), jp.x, jp.y, jp.z, 0, jp.ry, 0, jp.s, jp.s, jp.s), 0xc42b2d);
    addAccent(bakeKitPart(creamLabelProto.clone(), jp.x, jp.y, jp.z, 0, jp.ry, 0, jp.s, jp.s, jp.s), 0xf3e2c0);
  }
  jarProto.dispose();
  redClothProto.dispose();
  creamLabelProto.dispose();

  const herbJarsMesh = new THREE.Mesh(mergeKitParts(jarBodies), matGlazedJarCeladon);
  herbJarsMesh.name = 'kitchen_herb_jars';
  herbJarsMesh.userData.jarCount = jarPlacements.length;
  herbJarsMesh.userData.workbenchJarCount = 7;
  herbJarsMesh.userData.workbenchJarPositions = jarPlacements.slice(0, 7).map((j) => [j.x, j.y + 0.18, j.z]);
  herbJarsMesh.receiveShadow = true;
  kitchenGroup.add(herbJarsMesh);

  // Brass gourd wine/dew bottle baked into accents
  const gourdPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.15, 0.12),
    new THREE.Vector2(0.08, 0.24),
    new THREE.Vector2(0.11, 0.34),
    new THREE.Vector2(0.04, 0.44),
    new THREE.Vector2(0.045, 0.50),
    new THREE.Vector2(0.0, 0.50),
  ];
  addAccent(bakeKitPart(new THREE.LatheGeometry(gourdPts, 18), -14.58, 1.045, -4.32), 0xd8a648);

  const herbStoppersMesh = new THREE.Mesh(mergeKitParts(accentColoredParts), matWorkbenchAccents);
  herbStoppersMesh.name = 'kitchen_herb_jar_stoppers';
  herbStoppersMesh.receiveShadow = true;
  kitchenGroup.add(herbStoppersMesh);

  // Curated First-Person Station Camera Poses framing the entire workbench + each hero tool!
  const cookingStations = {
    cutting_board: {
      group: chopGrp,
      position: { x: -17.68, y: 0.10, z: -3.98 },
      stationCamera: { pos: [-17.35, 1.88, -2.62], lookAt: [-17.45, 1.10, -4.15] },
    },
    mortar_pestle: {
      group: mortarGrp,
      position: { x: -16.92, y: 0.10, z: -3.96 },
      stationCamera: { pos: [-16.85, 1.90, -2.58], lookAt: [-16.82, 1.12, -4.22] },
    },
    cauldron: {
      group: cauldronGrp,
      soupMesh: soupPlane,
      steamMesh: steamInst,
      handlesMesh,
      position: { x: -15.52, y: 0.10, z: -4.32 },
      stationCamera: { pos: [-16.70, 1.96, -2.55], lookAt: [-16.55, 1.16, -4.45] },
    },
    ladle_bowls: {
      group: ladleGrp,
      position: { x: -14.0, y: 0.10, z: -2.2 },
      stationCamera: { pos: [-16.55, 1.94, -2.52], lookAt: [-16.35, 1.14, -4.35] },
    },
  };

  return {
    cookingStations,
    interactables,
    herbJarsMesh,
    boardMesh,
    cleaverMesh,
    mortarMesh,
    pestleMesh,
    cauldronBody,
    handlesMesh,
    soupPlane,
    steamInst,
    updateKitchenVfx,
  };
}
