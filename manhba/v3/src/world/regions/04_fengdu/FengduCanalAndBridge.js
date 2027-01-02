/**
 * FengduCanalAndBridge
 * East-West stone canal (Z in [17, 27], water at Y = -0.75m), reflective lantern water shader,
 * multi-voussoir arched stone bridge (X in [-3.5, +3.5], Z in [16.5, 27.5], crest Y = 1.65m),
 * dragon-cloud balustrades, Canal Dock (Ben Kenh), moored underworld lantern skiff, and floating lotus lanterns.
 */

import * as THREE from '../../../../vendor/three/three.module.min.js';
import { mergeGeoBatch, applyWorldBoxUVs } from './FengduMaterials.js';
import { BRIDGE_BOUNDS, FENGDU_ELEVATIONS, bridgeHeightAtZ, dockHeightAtX } from './FengduCityLayout.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/regions/04_fengdu/FengduCanalAndBridge',
  phase: 'VS-M4',
  regionId: 'reg_04_fengdu',
  responsibility: 'Reflective canal water, arched voussoir stone bridge, Ben Kenh dock, skiff, and lotus lanterns',
});

function pushGeo(bucket, geo, tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (rx !== 0) g.rotateX(rx);
  if (ry !== 0) g.rotateY(ry);
  if (rz !== 0) g.rotateZ(rz);
  if (tx !== 0 || ty !== 0 || tz !== 0) g.translate(tx, ty, tz);
  bucket.push(g);
}

export function buildFengduCanalAndBridge(scene, materials, scope = null) {
  const group = new THREE.Group();
  group.name = 'FengduCanalAndBridge';

  const graniteBucket = [];
  const pavingBucket = [];
  const bronzeBucket = [];
  const timberBucket = [];
  const cameraColliders = [];

  // 1. Stone canal bed & quay walls (Z in [17.0, 27.0], X in [-88, +88])
  const canalBed = new THREE.BoxGeometry(176.0, 0.40, 11.2);
  pushGeo(graniteBucket, canalBed, 0, -1.65, 22.0);
  canalBed.dispose();

  // North quay wall (cut out around dock X in [-28, -14] so dock steps down cleanly)
  const northQuayEast = new THREE.BoxGeometry(92.0, 2.05, 0.85);
  pushGeo(graniteBucket, northQuayEast, 42.0, -0.78, 16.75);
  northQuayEast.dispose();

  const northQuayWestFar = new THREE.BoxGeometry(60.0, 2.05, 0.85);
  pushGeo(graniteBucket, northQuayWestFar, -58.0, -0.78, 16.75);
  northQuayWestFar.dispose();

  const northQuayInner = new THREE.BoxGeometry(10.0, 2.05, 0.85);
  pushGeo(graniteBucket, northQuayInner, -9.0, -0.78, 16.75);
  northQuayInner.dispose();

  // South quay wall along Z = 27.25
  const southQuay = new THREE.BoxGeometry(176.0, 2.05, 0.85);
  pushGeo(graniteBucket, southQuay, 0, -0.78, 27.25);
  southQuay.dispose();

  // Quay coping capstones & carved vertical stone buttress pilasters + bronze tie-rings every 4.0 m
  const capWallN1 = new THREE.BoxGeometry(92.0, 0.22, 1.08);
  const capWallS = new THREE.BoxGeometry(176.0, 0.22, 1.08);
  pushGeo(bronzeBucket, capWallN1, 42.0, 0.22, 16.75);
  pushGeo(bronzeBucket, capWallS, 0, 0.22, 27.25);
  capWallN1.dispose();
  capWallS.dispose();

  const buttressGeo = new THREE.BoxGeometry(0.48, 2.15, 0.36);
  const tieRingGeo = new THREE.TorusGeometry(0.14, 0.032, 6, 12);
  for (let bx = -44; bx <= 56; bx += 4.0) {
    if (Math.abs(bx) <= 4.2) continue;
    // South canal wall buttresses (facing water)
    pushGeo(graniteBucket, buttressGeo, bx, -0.78, 26.75);
    pushGeo(bronzeBucket, tieRingGeo, bx, -0.18, 26.52);
    // North canal wall buttresses (skip Ben Kenh dock cutout [-28, -14])
    if (bx < -28.5 || bx > -13.5) {
      pushGeo(graniteBucket, buttressGeo, bx, -0.78, 17.25);
      pushGeo(bronzeBucket, tieRingGeo, bx, -0.18, 17.48);
    }
  }
  buttressGeo.dispose();
  tieRingGeo.dispose();

  // 2. Canal Dock (Ben Kenh): lower landing X in [-28, -15.5], Z in [13.5, 17.0], Y = -0.35m + steps
  const dockDeck = new THREE.BoxGeometry(12.6, 1.25, 3.6);
  pushGeo(pavingBucket, dockDeck, -21.8, FENGDU_ELEVATIONS.DOCK_Y - 0.625, 15.25);
  dockDeck.dispose();

  // Dock retaining wall along north edge Z = 13.4
  const dockBackWall = new THREE.BoxGeometry(15.2, 1.10, 0.45);
  pushGeo(graniteBucket, dockBackWall, -20.5, -0.05, 13.35);
  dockBackWall.dispose();

  // Stepped stone stair treads descending from X = -13.0 (0.20) to X = -15.5 (-0.35)
  const stepCount = 6;
  const stepW = 2.5 / stepCount;
  const stepGeo = new THREE.BoxGeometry(stepW + 0.04, 0.65, 3.5);
  for (let i = 0; i < stepCount; i++) {
    const sx = -13.0 - (i + 0.5) * stepW;
    const sy = dockHeightAtX(sx) - 0.325;
    pushGeo(pavingBucket, stepGeo, sx, sy, 15.25);
  }
  stepGeo.dispose();

  // Mooring timber bollards at Ben Kenh
  const bollardGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.85, 8);
  const bollardCapGeo = new THREE.SphereGeometry(0.16, 8, 6);
  for (const bx of [-26.5, -22.5, -18.5, -16.0]) {
    pushGeo(timberBucket, bollardGeo, bx, FENGDU_ELEVATIONS.DOCK_Y + 0.38, 16.75);
    pushGeo(bronzeBucket, bollardCapGeo, bx, FENGDU_ELEVATIONS.DOCK_Y + 0.82, 16.75);
  }
  bollardGeo.dispose();
  bollardCapGeo.dispose();

  // 3. Arched Stone Bridge (Cau Da Vom): X in [-3.5, +3.5], Z in [16.5, 27.5], crest Y = 1.65m
  const bridgeSegments = 16;
  const dz = (BRIDGE_BOUNDS.maxZ - BRIDGE_BOUNDS.minZ) / bridgeSegments;
  const slabW = BRIDGE_BOUNDS.maxX - BRIDGE_BOUNDS.minX;
  const deckSlabGeo = new THREE.BoxGeometry(slabW, 0.34, dz + 0.06);
  const voussoirGeo = new THREE.BoxGeometry(0.46, 0.54, dz * 0.92);

  for (let i = 0; i < bridgeSegments; i++) {
    const z0 = BRIDGE_BOUNDS.minZ + i * dz;
    const z1 = z0 + dz;
    const zMid = (z0 + z1) * 0.5;
    const y0 = bridgeHeightAtZ(z0);
    const y1 = bridgeHeightAtZ(z1);
    const yMid = bridgeHeightAtZ(zMid);
    const pitch = -Math.atan2(y1 - y0, dz);

    pushGeo(pavingBucket, deckSlabGeo, 0, yMid - 0.17, zMid, pitch, 0, 0);

    // Dual stone voussoir arch ribs flanking the bridge underbelly
    for (const sideX of [-3.32, 3.32]) {
      pushGeo(graniteBucket, voussoirGeo, sideX, yMid - 0.34, zMid, pitch, 0, 0);
    }
  }
  deckSlabGeo.dispose();
  voussoirGeo.dispose();

  // Central carved keystone & abutment piers at Z = 16.5 and Z = 27.5
  const keystoneGeo = new THREE.BoxGeometry(0.68, 0.72, 0.65);
  for (const sideX of [-3.34, 3.34]) {
    pushGeo(bronzeBucket, keystoneGeo, sideX, FENGDU_ELEVATIONS.BRIDGE_CREST_Y - 0.32, BRIDGE_BOUNDS.centerZ);
  }
  keystoneGeo.dispose();

  const pierGeo = new THREE.BoxGeometry(slabW + 0.8, 1.8, 1.4);
  pushGeo(graniteBucket, pierGeo, 0, -0.65, 16.6);
  pushGeo(graniteBucket, pierGeo, 0, -0.65, 27.4);
  pierGeo.dispose();

  // Dragon-cloud stone balustrades along both sides of the bridge
  const postGeo = new THREE.BoxGeometry(0.28, 1.02, 0.28);
  const lotusCapGeo = new THREE.SphereGeometry(0.16, 8, 6);
  const cloudPanelGeo = new THREE.BoxGeometry(0.16, 0.56, 1.55);

  const balusterCount = 8;
  for (const sideX of [-3.42, 3.42]) {
    for (let i = 0; i < balusterCount; i++) {
      const bz = BRIDGE_BOUNDS.minZ + (i / (balusterCount - 1)) * (BRIDGE_BOUNDS.maxZ - BRIDGE_BOUNDS.minZ);
      const by = bridgeHeightAtZ(bz);
      pushGeo(graniteBucket, postGeo, sideX, by + 0.48, bz);
      pushGeo(bronzeBucket, lotusCapGeo, sideX, by + 1.05, bz);

      if (i < balusterCount - 1) {
        const nz = BRIDGE_BOUNDS.minZ + ((i + 1) / (balusterCount - 1)) * (BRIDGE_BOUNDS.maxZ - BRIDGE_BOUNDS.minZ);
        const ny = bridgeHeightAtZ(nz);
        const midZ = (bz + nz) * 0.5;
        const midY = (by + ny) * 0.5;
        const pitch = -Math.atan2(ny - by, nz - bz);
        pushGeo(graniteBucket, cloudPanelGeo, sideX, midY + 0.40, midZ, pitch, 0, 0);
      }
    }
  }
  postGeo.dispose();
  lotusCapGeo.dispose();
  cloudPanelGeo.dispose();

  // Quay-side & Bridge-crest carved stone lantern posts (1 InstancedMesh for warm lantern cores)
  const quayLanternSpots = [
    [-25.5, FENGDU_ELEVATIONS.DOCK_Y, 16.5],
    [-19.5, FENGDU_ELEVATIONS.DOCK_Y, 16.5],
    [-9.5, FENGDU_ELEVATIONS.AVENUE_Y, 16.6],
    [9.5, FENGDU_ELEVATIONS.AVENUE_Y, 16.6],
    [-18.0, FENGDU_ELEVATIONS.AVENUE_Y, 27.3],
    [-9.5, FENGDU_ELEVATIONS.AVENUE_Y, 27.3],
    [9.5, FENGDU_ELEVATIONS.AVENUE_Y, 27.3],
    [18.0, FENGDU_ELEVATIONS.AVENUE_Y, 27.3],
    [-3.42, FENGDU_ELEVATIONS.BRIDGE_CREST_Y, BRIDGE_BOUNDS.centerZ],
    [3.42, FENGDU_ELEVATIONS.BRIDGE_CREST_Y, BRIDGE_BOUNDS.centerZ],
  ];
  const qPostGeo = new THREE.CylinderGeometry(0.11, 0.14, 1.55, 6);
  const qRoofGeo = new THREE.ConeGeometry(0.42, 0.34, 6);
  for (const [qx, qy, qz] of quayLanternSpots) {
    pushGeo(graniteBucket, qPostGeo, qx, qy + 0.78, qz);
    pushGeo(bronzeBucket, qRoofGeo, qx, qy + 2.02, qz);
  }
  qPostGeo.dispose();
  qRoofGeo.dispose();

  // Apply crisp world-space ashlar UVs to stone walls & paving before merging
  for (const g of graniteBucket) applyWorldBoxUVs(g, 2.4);
  for (const g of pavingBucket) applyWorldBoxUVs(g, 2.4);

  // Merge static canal & bridge geometry by material
  const buckets = [
    ['granite', graniteBucket, materials.carvedGranite, true],
    ['paving', pavingBucket, materials.stonePaving, false],
    ['bronze', bronzeBucket, materials.obsidianBronze, true],
    ['timber', timberBucket, materials.vermilionTimber, false],
  ];
  for (const [label, list, mat, isCollider] of buckets) {
    const merged = mergeGeoBatch(list);
    for (const g of list) g.dispose();
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.name = `Fengdu_Canal_${label}`;
    mesh.castShadow = label !== 'paving';
    mesh.receiveShadow = true;
    group.add(mesh);
    if (isCollider) cameraColliders.push(mesh);
  }

  const quayOrbGeo = new THREE.SphereGeometry(0.18, 8, 6);
  quayOrbGeo.scale(1, 1.25, 1);
  const quayOrbInst = new THREE.InstancedMesh(quayOrbGeo, materials.lanternGlow, quayLanternSpots.length);
  quayOrbInst.name = 'Fengdu_QuayLanternOrbs';
  const qDummy = new THREE.Object3D();
  for (let i = 0; i < quayLanternSpots.length; i++) {
    const [qx, qy, qz] = quayLanternSpots[i];
    qDummy.position.set(qx, qy + 1.72, qz);
    qDummy.updateMatrix();
    quayOrbInst.setMatrixAt(i, qDummy.matrix);
  }
  quayOrbInst.instanceMatrix.needsUpdate = true;
  group.add(quayOrbInst);

  // 4. Reflective Canal Water Surface (Y = -0.75 m)
  const waterGeo = new THREE.PlaneGeometry(176.0, 10.6, 64, 10);
  waterGeo.rotateX(-Math.PI * 0.5);
  const waterMesh = new THREE.Mesh(waterGeo, materials.canalWater);
  waterMesh.name = 'Fengdu_CanalWater';
  waterMesh.position.set(0, FENGDU_ELEVATIONS.WATER_Y, 22.0);
  group.add(waterMesh);

  // 5. Moored Underworld Lantern Skiff at Canal Dock (Ben Kenh)
  const skiffGroup = new THREE.Group();
  skiffGroup.name = 'Fengdu_LanternSkiff';
  skiffGroup.position.set(-20.8, FENGDU_ELEVATIONS.WATER_Y + 0.06, 18.6);

  const hullGeo = new THREE.CylinderGeometry(0.65, 0.42, 4.6, 8);
  hullGeo.rotateZ(Math.PI * 0.5);
  hullGeo.scale(1.0, 0.45, 1.35);
  const hullMesh = new THREE.Mesh(hullGeo, materials.darkTimber);
  skiffGroup.add(hullMesh);

  const canopyGeo = new THREE.CylinderGeometry(0.76, 0.76, 2.0, 8, 1, true, 0, Math.PI);
  canopyGeo.rotateZ(Math.PI * 0.5);
  const canopyMesh = new THREE.Mesh(canopyGeo, materials.vermilionTimber);
  canopyMesh.position.set(-0.2, 0.35, 0);
  skiffGroup.add(canopyMesh);

  const prowPoleGeo = new THREE.CylinderGeometry(0.03, 0.04, 1.25, 6);
  const prowPole = new THREE.Mesh(prowPoleGeo, materials.goldTrim);
  prowPole.position.set(2.05, 0.72, 0);
  prowPole.rotation.z = -0.25;
  skiffGroup.add(prowPole);

  const prowLanternGeo = new THREE.SphereGeometry(0.20, 8, 6);
  const prowLantern = new THREE.Mesh(prowLanternGeo, materials.lanternGlow);
  prowLantern.position.set(2.22, 1.18, 0);
  skiffGroup.add(prowLantern);
  group.add(skiffGroup);

  // 6. Floating Lotus Water Lanterns (InstancedMesh)
  const lotusPositions = [
    [-34, 21.5], [-29, 23.8], [-24, 20.4], [-15, 22.8], [-11, 20.2], [-7, 24.4],
    [7, 20.8], [11, 23.6], [16, 21.2], [21, 24.1], [27, 20.5], [33, 22.9], [39, 21.6], [44, 23.8],
  ];
  const lotusBaseGeo = new THREE.CylinderGeometry(0.28, 0.16, 0.08, 6);
  const lotusCoreGeo = new THREE.SphereGeometry(0.14, 6, 5);
  const lotusBaseInst = new THREE.InstancedMesh(lotusBaseGeo, materials.tasselCrimson, lotusPositions.length);
  const lotusCoreInst = new THREE.InstancedMesh(lotusCoreGeo, materials.lanternGlow, lotusPositions.length);
  lotusBaseInst.name = 'Fengdu_FloatingLotusBases';
  lotusCoreInst.name = 'Fengdu_FloatingLotusGlows';

  const dummy = new THREE.Object3D();
  for (let i = 0; i < lotusPositions.length; i++) {
    const [lx, lz] = lotusPositions[i];
    dummy.position.set(lx, FENGDU_ELEVATIONS.WATER_Y + 0.04, lz);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    lotusBaseInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(lx, FENGDU_ELEVATIONS.WATER_Y + 0.14, lz);
    dummy.updateMatrix();
    lotusCoreInst.setMatrixAt(i, dummy.matrix);
  }
  lotusBaseInst.instanceMatrix.needsUpdate = true;
  lotusCoreInst.instanceMatrix.needsUpdate = true;
  group.add(lotusBaseInst, lotusCoreInst);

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
      materials.canalWater.uniforms.uTime.value = elapsed;
      skiffGroup.position.y = FENGDU_ELEVATIONS.WATER_Y + 0.06 + Math.sin(elapsed * 1.4) * 0.04;
      skiffGroup.rotation.z = Math.sin(elapsed * 1.1) * 0.028;
      skiffGroup.rotation.x = Math.cos(elapsed * 0.9) * 0.018;
    },
  };
}
