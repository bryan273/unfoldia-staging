/**
 * RegionB (VS-M1 Fixture Region B: Cool Wangchuan River Pier)
 * Distinct procedural CanvasTexture + DataTexture, water shader, stone bridge,
 * camera colliders, occludable arch, and 2 interactable targets.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';

function createCoolSlateTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1b2b3a';
  ctx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const offset = (row % 2) * 32;
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + offset;
      ctx.fillStyle = (row + col) % 2 === 0 ? '#24384c' : '#1e3042';
      ctx.fillRect(x + 2, y + 2, 60, 28);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  return tex;
}

function createRiverRippleDataTexture() {
  const width = 64;
  const height = 64;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const wave = Math.sin(x * 0.35 + y * 0.2) * 0.5 + 0.5;
      data[idx] = Math.floor(24 + wave * 36);
      data[idx + 1] = Math.floor(72 + wave * 84);
      data[idx + 2] = Math.floor(110 + wave * 96);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.needsUpdate = true;
  return tex;
}

export function buildRegionB({ scope, spawnPose = null } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1724);
  scene.fog = new THREE.FogExp2(0x0f2031, 0.024);

  const hemiLight = new THREE.HemisphereLight(0x8ecae6, 0x0c1b29, 0.9);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xaad8f5, 1.3);
  dirLight.position.set(-8, 15, 10);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 45;
  dirLight.shadow.camera.left = -16;
  dirLight.shadow.camera.right = 16;
  dirLight.shadow.camera.top = 16;
  dirLight.shadow.camera.bottom = -16;
  scene.add(dirLight);

  const slateTex = createCoolSlateTexture();
  const rippleTex = createRiverRippleDataTexture();

  // Animated cool river surface
  const waterGeo = new THREE.PlaneGeometry(42, 42, 24, 24);
  const waterUniforms = {
    uTime: { value: 0 },
    uRippleTex: { value: rippleTex },
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 pos = position;
        pos.z += sin(pos.x * 0.7 + uTime * 1.4) * 0.06;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform sampler2D uRippleTex;
      void main() {
        vec2 uvA = vUv * 4.0 + vec2(uTime * 0.03, uTime * 0.015);
        vec3 texColor = texture2D(uRippleTex, uvA).rgb;
        float glow = smoothstep(0.55, 0.95, sin(vUv.x * 24.0 + uTime) * 0.5 + 0.5);
        vec3 col = mix(texColor * 0.65, vec3(0.28, 0.65, 0.82), glow * 0.28);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.y = -0.35;
  scene.add(waterMesh);

  // Stone pier deck
  const pierGeo = new THREE.BoxGeometry(10, 0.5, 16);
  const pierMat = new THREE.MeshStandardMaterial({
    map: slateTex,
    roughness: 0.75,
    metalness: 0.14,
  });
  const pierMesh = new THREE.Mesh(pierGeo, pierMat);
  pierMesh.position.set(0, -0.1, 2);
  pierMesh.receiveShadow = true;
  scene.add(pierMesh);

  const cameraColliders = [];
  const occludableMeshes = [];
  const interactables = [];

  // Stone bridge arch (camera collider + occluder beam)
  const colGeo = new THREE.BoxGeometry(1.1, 4.2, 1.1);
  const colLeft = new THREE.Mesh(colGeo, pierMat);
  colLeft.position.set(-4.4, 2.0, -4.5);
  colLeft.castShadow = true;
  scene.add(colLeft);
  cameraColliders.push(colLeft);

  const colRight = new THREE.Mesh(colGeo, pierMat);
  colRight.position.set(4.4, 2.0, -4.5);
  colRight.castShadow = true;
  scene.add(colRight);
  cameraColliders.push(colRight);

  const archBeamGeo = new THREE.BoxGeometry(10.2, 0.55, 2.4);
  const archBeamMat = new THREE.MeshStandardMaterial({
    color: 0x2c4b66,
    roughness: 0.6,
    metalness: 0.18,
  });
  const archBeam = new THREE.Mesh(archBeamGeo, archBeamMat);
  archBeam.position.set(0, 2.6, 2.8);
  archBeam.userData.fadesOnOcclude = true;
  scene.add(archBeam);
  occludableMeshes.push(archBeam);

  // Soul-guiding river lantern post (Interactable 1)
  const postGeo = new THREE.CylinderGeometry(0.18, 0.24, 2.3, 10);
  const orbGeo = new THREE.OctahedronGeometry(0.38, 1);
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0x9ef0ff,
    emissive: 0x3ec6e8,
    emissiveIntensity: 0.95,
    roughness: 0.22,
  });
  const riverLantern = new THREE.Group();
  riverLantern.position.set(-2.5, 0.15, -1.8);
  const postMesh = new THREE.Mesh(postGeo, pierMat);
  postMesh.position.y = 1.15;
  const orbMesh = new THREE.Mesh(orbGeo, orbMat);
  orbMesh.position.y = 2.55;
  riverLantern.add(postMesh, orbMesh);
  riverLantern.userData.interactable = {
    id: 'regionB_river_lantern',
    labelKey: 'prop_soul_lantern',
    primaryAction: 'gaze_water',
    secondaryAction: 'summon_ferry',
    priority: 1.0,
    anchorOffset: new THREE.Vector3(0, 2.7, 0),
  };
  scene.add(riverLantern);
  interactables.push(riverLantern);

  // Ferryman bollard / boat mooring (Interactable 2)
  const bollardGeo = new THREE.CylinderGeometry(0.3, 0.36, 1.0, 12);
  const bollard = new THREE.Mesh(bollardGeo, pierMat);
  bollard.position.set(2.4, 0.65, -2.5);
  bollard.castShadow = true;
  bollard.userData.interactable = {
    id: 'regionB_ferry_mooring',
    labelKey: 'npc_ferryman_mooring',
    primaryAction: 'board_ferry',
    secondaryAction: 'ask_ferryman',
    priority: 0.92,
    anchorOffset: new THREE.Vector3(0, 1.2, 0),
  };
  scene.add(bollard);
  interactables.push(bollard);

  // Player anchor
  const playerAnchor = new THREE.Group();
  const bodyGeo = new THREE.CapsuleGeometry(0.28, 0.9, 6, 12);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x6ea7c9,
    roughness: 0.5,
    metalness: 0.12,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.position.y = 0.85;
  bodyMesh.castShadow = true;
  playerAnchor.add(bodyMesh);
  playerAnchor.position.set(
    spawnPose?.x ?? 0,
    spawnPose?.y ?? 0.15,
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
    regionId: 'RegionB',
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
      waterUniforms.uTime.value = elapsed;
      orbMesh.rotation.y += dt * 0.9;
    },
    fixedUpdate() {},
    dispose() {
      cameraColliders.length = 0;
      occludableMeshes.length = 0;
      interactables.length = 0;
    },
  };
}
