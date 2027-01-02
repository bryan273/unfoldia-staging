/**
 * RegionA (VS-M1 Fixture Region A: Warm Courtyard)
 * Procedural geometries, CanvasTexture + DataTexture, camera colliders,
 * occludable eave, and 2 interactable targets. Zero cross-region shared textures.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';

function createWarmTimberTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#4a2e20';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? '#5b3928' : '#3f261a';
    ctx.fillRect(0, y, 256, 28);
    ctx.fillStyle = '#24140d';
    ctx.fillRect(0, y + 28, 256, 4);
  }

  ctx.strokeStyle = '#734a34';
  ctx.lineWidth = 2;
  for (let x = 0; x < 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

function createWarmCourtyardDataTexture() {
  const width = 64;
  const height = 64;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const border = x % 16 === 0 || y % 16 === 0;
      const tone = border ? 140 : 210 + ((x * 3 + y * 5) % 28);
      data[idx] = Math.min(255, tone);
      data[idx + 1] = Math.min(255, Math.floor(tone * 0.88));
      data[idx + 2] = Math.min(255, Math.floor(tone * 0.72));
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.needsUpdate = true;
  return tex;
}

export function buildRegionA({ scope, spawnPose = null } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x231715);
  scene.fog = new THREE.FogExp2(0x2a1c17, 0.025);

  const hemiLight = new THREE.HemisphereLight(0xffdfb4, 0x3b241c, 0.85);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffcf92, 1.4);
  dirLight.position.set(10, 16, 12);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 45;
  dirLight.shadow.camera.left = -16;
  dirLight.shadow.camera.right = 16;
  dirLight.shadow.camera.top = 16;
  dirLight.shadow.camera.bottom = -16;
  scene.add(dirLight);

  const floorTex = createWarmCourtyardDataTexture();
  const timberTex = createWarmTimberTexture();

  const floorGeo = new THREE.PlaneGeometry(34, 34);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.82,
    metalness: 0.06,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const cameraColliders = [];
  const occludableMeshes = [];
  const interactables = [];

  // Courtyard perimeter walls (camera colliders)
  const wallMat = new THREE.MeshStandardMaterial({
    map: timberTex,
    roughness: 0.72,
    metalness: 0.08,
  });
  const backWallGeo = new THREE.BoxGeometry(26, 4.5, 0.6);
  const backWall = new THREE.Mesh(backWallGeo, wallMat);
  backWall.position.set(0, 2.25, -12);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  scene.add(backWall);
  cameraColliders.push(backWall);

  const sideWallGeo = new THREE.BoxGeometry(0.6, 4.5, 24);
  const westWall = new THREE.Mesh(sideWallGeo, wallMat);
  westWall.position.set(-13, 2.25, 0);
  westWall.castShadow = true;
  westWall.receiveShadow = true;
  scene.add(westWall);
  cameraColliders.push(westWall);

  const eastWall = new THREE.Mesh(sideWallGeo, wallMat);
  eastWall.position.set(13, 2.25, 0);
  eastWall.castShadow = true;
  eastWall.receiveShadow = true;
  scene.add(eastWall);
  cameraColliders.push(eastWall);

  // Occludable courtyard eave between camera and player
  const eaveGeo = new THREE.BoxGeometry(10, 0.45, 3.2);
  const eaveMat = new THREE.MeshStandardMaterial({
    color: 0x7b3b2e,
    roughness: 0.65,
    metalness: 0.1,
  });
  const eaveMesh = new THREE.Mesh(eaveGeo, eaveMat);
  eaveMesh.position.set(0, 2.4, 3.5);
  eaveMesh.userData.fadesOnOcclude = true;
  scene.add(eaveMesh);
  occludableMeshes.push(eaveMesh);

  // Warm courtyard lantern pillar 1 (Interactable 1)
  const pillarGeo = new THREE.CylinderGeometry(0.32, 0.4, 2.2, 12);
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x6b4532,
    roughness: 0.68,
    metalness: 0.12,
  });
  const lanternBodyGeo = new THREE.BoxGeometry(0.55, 0.65, 0.55);
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffc876,
    emissive: 0xff9a3c,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });

  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(-2.2, 0, -2.5);
  const pillar = new THREE.Mesh(pillarGeo, pillarMat);
  pillar.position.y = 1.1;
  pillar.castShadow = true;
  const lanternHead = new THREE.Mesh(lanternBodyGeo, lanternGlowMat);
  lanternHead.position.y = 2.45;
  lanternGroup.add(pillar, lanternHead);
  lanternGroup.userData.interactable = {
    id: 'regionA_lantern',
    labelKey: 'prop_lantern_courtyard',
    primaryAction: 'inspect_lantern',
    secondaryAction: 'toggle_flame',
    priority: 1.0,
    anchorOffset: new THREE.Vector3(0, 2.6, 0),
  };
  scene.add(lanternGroup);
  interactables.push(lanternGroup);

  // Tea counter / welcome table (Interactable 2)
  const counterGeo = new THREE.BoxGeometry(2.6, 0.95, 1.1);
  const counterMat = new THREE.MeshStandardMaterial({
    map: timberTex,
    color: 0xd8a87e,
    roughness: 0.55,
    metalness: 0.1,
  });
  const counter = new THREE.Mesh(counterGeo, counterMat);
  counter.position.set(2.4, 0.475, -2.8);
  counter.castShadow = true;
  counter.receiveShadow = true;
  counter.userData.interactable = {
    id: 'regionA_counter',
    labelKey: 'inn_welcome_counter',
    primaryAction: 'open_tally',
    secondaryAction: 'ring_bell',
    priority: 0.9,
    anchorOffset: new THREE.Vector3(0, 1.25, 0),
  };
  scene.add(counter);
  interactables.push(counter);

  // Player anchor with visible proxy avatar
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
    spawnPose?.z ?? 4.5
  );
  playerAnchor.rotation.y = spawnPose?.yaw ?? Math.PI;
  scene.add(playerAnchor);

  scene.traverse((node) => {
    if (node.isMesh) {
      node.frustumCulled = false;
    }
  });

  if (scope) {
    scope.trackObject3D(scene);
  }

  let elapsed = 0;

  return {
    regionId: 'RegionA',
    scene,
    scope,
    colliders: cameraColliders,
    cameraColliders,
    occludableMeshes,
    interactables,
    playerAnchor,
    isCarrying: false,
    update(dt) {
      elapsed += dt;
      lanternGlowMat.emissiveIntensity = 0.8 + Math.sin(elapsed * 2.8) * 0.12;
    },
    fixedUpdate() {},
    dispose() {
      cameraColliders.length = 0;
      occludableMeshes.length = 0;
      interactables.length = 0;
    },
  };
}
