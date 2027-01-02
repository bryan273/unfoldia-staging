/**
 * WorldMapSandtable
 * Authentic 2.5D/3D Underworld Sandtable Diorama aligned with IMG_8351.PNG & Book 02 Section 2.0:
 * - Sculpted dark-slate floating continent hovering over an animated swirling Sea of Clouds
 * - Luminous winding Wangchuan turquoise-jade river course + eastern cliff-edge waterfall
 * - 12 sculpted miniature terrain islands & architectural landmarks for all 12 Underworld Realms
 * - 12 vertical luminous beacon pillars (radiant gold-jade for unlocked realms, bronze-sealed for
 *   undiscovered slice realms, mist-slate for future realms)
 * - Golden pathway threads (PATH_05, PATH_06, Wangchuan ferry channel, and sealed future links)
 * - Thick swirling 3D Fog-of-War cloud banks shrouding the 9 locked future realms
 *   (reg_01, reg_02, reg_03, reg_05, reg_07, reg_08, reg_09, reg_10, reg_12)
 * Uses the sole WorldKernel WebGLRenderer via kernel.setOverrideScene() and disposes 100% of
 * geometries, materials, and textures via RegionResourceScope.dispose() on unmount.
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { RegionResourceScope } from '../core/RegionResourceScope.js';
import { evaluateFastTravelEligibility } from '../core/SaveStoreV3.js';
import { SANDTABLE_REALM_SPECS, FUTURE_FOG_REALM_IDS } from './WorldGraph.js';
import { mergeGeoBatch } from './regions/06_wangchuan/WangchuanMaterials.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/WorldMapSandtable',
  phase: 'VS-M5',
  responsibility: '3D Underworld Sandtable diorama over sea of clouds, 12 beacon pillars, route threads, and 9-realm Fog of War',
});

function buildContinentalMassGeometry() {
  const parts = [];
  // Upper continental plateau + jagged inverted cliff underbelly (sculpted dark slate #3A434D)
  const topGeo = new THREE.CylinderGeometry(8.8, 9.6, 0.95, 28, 3);
  topGeo.scale(1.18, 1.0, 0.82);
  const tPos = topGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const vx = tPos.getX(i);
    const vy = tPos.getY(i);
    const vz = tPos.getZ(i);
    const angle = Math.atan2(vz, vx);
    const rad = Math.hypot(vx / 1.18, vz / 0.82);
    const coastIrreg = 1.0 + 0.14 * Math.sin(angle * 3.0 + 0.6) + 0.09 * Math.cos(angle * 7.0 - 1.1);
    tPos.setX(i, vx * coastIrreg);
    tPos.setZ(i, vz * coastIrreg);
    if (vy > 0) {
      // Gently rise toward northern peaks (-Z) and dip along the Wangchuan river valley
      const northLift = Math.max(0, -vz * 0.16);
      const riverCarve = Math.exp(-Math.pow((vz - vx * 0.32 - 0.35) * 0.75, 2.0)) * 0.28;
      tPos.setY(i, vy + northLift - riverCarve + (rad > 7.5 ? -0.14 : 0.05));
    }
  }
  topGeo.translate(-0.4, -0.18, -0.1);
  topGeo.computeVertexNormals();
  parts.push(topGeo.toNonIndexed());
  topGeo.dispose();

  // Craggy floating root-spires beneath the continent
  const underSpecs = [
    [-4.8, -1.15, 2.2, 2.8, 1.9],
    [-1.2, -1.35, -1.8, 3.6, 2.4],
    [2.6, -1.25, 0.8, 3.2, 2.1],
    [0.5, -1.45, -3.5, 3.4, 2.5],
    [5.2, -1.10, -0.5, 2.5, 1.8],
    [-6.2, -1.05, -0.4, 2.4, 1.7],
  ];
  for (let i = 0; i < underSpecs.length; i++) {
    const [ux, uy, uz, rTop, h] = underSpecs[i];
    const crag = new THREE.ConeGeometry(rTop, h, 9, 2);
    crag.rotateX(Math.PI);
    const cp = crag.attributes.position;
    for (let k = 0; k < cp.count; k++) {
      const a = Math.atan2(cp.getZ(k), cp.getX(k));
      const f = 1.0 + 0.22 * Math.sin(a * 4.0 + i);
      cp.setX(k, cp.getX(k) * f);
      cp.setZ(k, cp.getZ(k) * f);
    }
    crag.translate(ux, uy, uz);
    crag.computeVertexNormals();
    parts.push(crag.toNonIndexed());
    crag.dispose();
  }

  // Dark jagged fluted foreground shanshui crag silhouettes rising from the outer cloud rim (zero plain cones!)
  const rimSpireCoords = [
    [-7.8, 5.8, 1.3, 1.9], [-5.9, 6.2, 1.5, 2.3], [-4.1, 6.4, 1.2, 1.7],
    [-2.4, 6.1, 1.1, 1.5], [4.6, 5.9, 1.3, 1.8], [6.5, 5.4, 1.4, 2.1],
  ];
  for (let i = 0; i < rimSpireCoords.length; i++) {
    const [rx, rz, rr, rh] = rimSpireCoords[i];
    const spire = new THREE.CylinderGeometry(rr * 0.16, rr, rh, 14, 5);
    const sp = spire.attributes.position;
    for (let k = 0; k < sp.count; k++) {
      const vx = sp.getX(k);
      const vy = sp.getY(k);
      const vz = sp.getZ(k);
      const th = Math.atan2(vz, vx);
      const uY = (vy + rh * 0.5) / rh;
      const flute = 1.0 + 0.24 * Math.sin(th * 5.0 + i * 1.3) + 0.12 * Math.cos(th * 8.0 - i);
      sp.setX(k, vx * flute);
      sp.setZ(k, vz * flute);
      if (uY > 0.78) {
        sp.setY(k, vy + Math.sin(th * 3.0 + i) * rh * 0.08 * ((uY - 0.78) / 0.22));
      }
    }
    spire.translate(rx, -0.35 + rh * 0.45, rz);
    spire.computeVertexNormals();
    parts.push(spire.toNonIndexed());
    spire.dispose();
  }

  return mergeGeoBatch(parts);
}

function buildMiniatureRealmLandmark(spec) {
  const parts = [];
  const push = (geo, tx = 0, ty = 0, tz = 0, rx = 0, ry = 0, rz = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    if (tx || ty || tz) g.translate(tx, ty, tz);
    parts.push(g);
    geo.dispose();
  };

  // Sculpted island pedestal mound
  const mound = new THREE.CylinderGeometry(0.68, 0.92, 0.34, 10);
  push(mound, 0, 0.12, 0);

  switch (spec.archetype) {
    case 'inn_compound': {
      // Multi-courtyard Siheyuan wings + central courtyard + arched curved roofs
      push(new THREE.BoxGeometry(0.86, 0.22, 0.18), 0, 0.36, 0.30);
      push(new THREE.ConeGeometry(0.56, 0.20, 4), 0, 0.56, 0.30, 0, Math.PI * 0.25, 0);
      push(new THREE.BoxGeometry(0.20, 0.26, 0.72), -0.34, 0.38, -0.04);
      push(new THREE.BoxGeometry(0.20, 0.24, 0.72), 0.34, 0.37, -0.04);
      push(new THREE.CylinderGeometry(0.18, 0.22, 0.52, 8), 0, 0.52, -0.32);
      push(new THREE.ConeGeometry(0.28, 0.24, 8), 0, 0.88, -0.32);
      break;
    }
    case 'urban_pagoda': {
      // Multi-tier Fengdu city lantern tower & terraced blocks
      for (let t = 0; t < 3; t++) {
        const s = 0.52 - t * 0.11;
        push(new THREE.BoxGeometry(s, 0.24, s), 0, 0.36 + t * 0.28, 0);
        push(new THREE.ConeGeometry(s * 0.88, 0.16, 4), 0, 0.52 + t * 0.28, 0, 0, Math.PI * 0.25, 0);
      }
      push(new THREE.BoxGeometry(0.32, 0.28, 0.26), -0.38, 0.38, 0.18);
      push(new THREE.BoxGeometry(0.28, 0.34, 0.26), 0.38, 0.40, -0.14);
      break;
    }
    case 'karst_waterfall': {
      // Twin fluted karst peaks framing the Wangchuan cascade
      push(new THREE.ConeGeometry(0.34, 0.98, 7), -0.26, 0.72, -0.18);
      push(new THREE.ConeGeometry(0.28, 0.78, 7), 0.28, 0.62, -0.14);
      push(new THREE.ConeGeometry(0.22, 0.54, 6), 0.08, 0.48, 0.22);
      break;
    }
    case 'imperial_palace': {
      // High white-jade stepped plinth & imperial hall
      push(new THREE.BoxGeometry(0.95, 0.22, 0.68), 0, 0.36, 0);
      push(new THREE.BoxGeometry(0.72, 0.32, 0.46), 0, 0.62, -0.04);
      push(new THREE.ConeGeometry(0.62, 0.28, 4), 0, 0.90, -0.04, 0, Math.PI * 0.25, 0);
      break;
    }
    case 'monument_gate': {
      // Twin monumental fortress gate towers
      push(new THREE.BoxGeometry(0.26, 0.68, 0.26), -0.28, 0.58, 0);
      push(new THREE.BoxGeometry(0.26, 0.68, 0.26), 0.28, 0.58, 0);
      push(new THREE.BoxGeometry(0.84, 0.16, 0.22), 0, 0.82, 0);
      push(new THREE.ConeGeometry(0.62, 0.22, 4), 0, 1.00, 0, 0, Math.PI * 0.25, 0);
      break;
    }
    case 'marble_bridge': {
      // Multi-arch bridge silhouette
      for (let i = 0; i < 5; i++) {
        const u = (i / 4) - 0.5;
        const archY = 0.32 + Math.cos(u * Math.PI) * 0.24;
        push(new THREE.BoxGeometry(0.22, 0.10, 0.30), u * 0.92, archY, 0);
      }
      break;
    }
    case 'archive_tower': {
      for (let t = 0; t < 4; t++) {
        const r = 0.34 - t * 0.045;
        push(new THREE.CylinderGeometry(r * 0.9, r, 0.22, 8), 0, 0.36 + t * 0.24, 0);
        push(new THREE.ConeGeometry(r * 1.18, 0.12, 8), 0, 0.50 + t * 0.24, 0);
      }
      break;
    }
    case 'sacred_monolith': {
      push(new THREE.DodecahedronGeometry(0.36, 0), 0, 0.62, 0, 0.2, 0.4, 0);
      push(new THREE.TorusGeometry(0.54, 0.03, 6, 16), 0, 0.30, 0, Math.PI * 0.5, 0, 0);
      break;
    }
    default: {
      // Mountain peak / pavilion / spider-lily crag
      push(new THREE.ConeGeometry(0.42, 0.72, 6), -0.12, 0.58, -0.08);
      push(new THREE.CylinderGeometry(0.22, 0.24, 0.24, 8), 0.16, 0.42, 0.12);
      push(new THREE.ConeGeometry(0.32, 0.20, 8), 0.16, 0.64, 0.12);
      break;
    }
  }

  return mergeGeoBatch(parts);
}

function createFogOfWarInkCloudShaderMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uBaseSlate: { value: new THREE.Color(0x28384a) },
      uMistSilver: { value: new THREE.Color(0x8fb0ca) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vSeed;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING
          vSeed = instanceMatrix[3][0] * 0.37 + instanceMatrix[3][2] * 0.53;
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        #else
          vSeed = 0.0;
          vec4 wp = modelMatrix * vec4(position, 1.0);
        #endif
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uBaseSlate;
      uniform vec3 uMistSilver;
      varying vec2 vUv;
      varying float vSeed;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float r = length(centered);
        if (r > 1.0) discard;

        vec2 p = vUv * 3.4 + vec2(uTime * 0.12 + vSeed, -uTime * 0.09);
        float n1 = noise2D(p);
        float n2 = noise2D(p * 2.2 - vec2(uTime * 0.16, vSeed));
        float fbmVal = n1 * 0.62 + n2 * 0.38;

        float radialSoft = pow(clamp(1.0 - r, 0.0, 1.0), 1.45);
        float cloudAlpha = smoothstep(0.18, 0.78, fbmVal * radialSoft * 1.65) * 0.68;
        if (cloudAlpha < 0.015) discard;

        vec3 col = mix(uBaseSlate, uMistSilver, clamp(fbmVal * 0.88 + radialSoft * 0.25, 0.0, 1.0));
        gl_FragColor = vec4(col, cloudAlpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

function createCloudSeaShaderMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uVoidColor: { value: new THREE.Color(0x141d29) },
      uCloudColor: { value: new THREE.Color(0x9fb8cc) },
      uCyanTint: { value: new THREE.Color(0x52c4be) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uVoidColor;
      uniform vec3 uCloudColor;
      uniform vec3 uCyanTint;
      varying vec2 vUv;
      varying vec3 vWorld;

      void main() {
        vec2 p = vWorld.xz * 0.22;
        float w1 = sin(p.x * 2.1 + uTime * 0.28 + cos(p.y * 1.9 - uTime * 0.22)) * 0.5 + 0.5;
        float w2 = cos(p.y * 3.3 - uTime * 0.34 + sin(p.x * 2.7 + uTime * 0.19)) * 0.5 + 0.5;
        float cloudSwirl = smoothstep(0.24, 0.88, w1 * 0.58 + w2 * 0.42);

        float dist = length(vWorld.xz);
        // Ring of bright swirling sea-of-clouds around the floating continent perimeter (r ~ 7..14)
        float ringMask = smoothstep(3.2, 8.2, dist) * smoothstep(22.0, 10.5, dist);
        // Eastern waterfall cyan cloud splash near (+8.5, +1.2)
        float eastSplash = exp(-length(vWorld.xz - vec2(8.4, 1.2)) * 0.38);

        vec3 col = mix(uVoidColor, uCloudColor, clamp(cloudSwirl * 0.78 + ringMask * 0.35, 0.0, 1.0));
        col = mix(col, uCyanTint, clamp(eastSplash * 0.65, 0.0, 0.65));
        float alpha = clamp(ringMask * (0.48 + cloudSwirl * 0.44) + eastSplash * 0.45, 0.06, 0.90);
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export class WorldMapSandtable {
  constructor({ saveStore = null, activeRegionId = 'reg_11_inn', selectedRealmId = null } = {}) {
    this.saveStore = saveStore;
    this.activeRegionId = activeRegionId || 'reg_11_inn';
    this.selectedRealmId = selectedRealmId || this.activeRegionId;
    this.scope = new RegionResourceScope('overlay_world_map_sandtable');

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x16202c);
    this.scene.fog = new THREE.FogExp2(0x182330, 0.022);

    this.beaconEntries = new Map();
    this.pickTargets = [];
    this.routeMeshes = {};
    this._fogInst = null;
    this._fogMat = null;
    this._fogSeeds = [];
    this._cloudSeaMat = null;
    this._riverMat = null;
    this._elapsed = 0;
    this._raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();
    this._projVec = new THREE.Vector3();

    this._buildDiorama();
    this.refreshDiscoveryState();
  }

  _buildDiorama() {
    const amb = new THREE.AmbientLight(0x6e85a0, 1.05);
    const hemi = new THREE.HemisphereLight(0xd9e8f6, 0x1e2b38, 1.35);
    const dir = new THREE.DirectionalLight(0xfff0d2, 1.75);
    dir.position.set(8, 18, 10);
    dir.castShadow = false;
    this.scene.add(amb, hemi, dir);

    // Subtle celestial golden crest hovering on the northern mist horizon (as in IMG_8351)
    const crestMat = new THREE.MeshBasicMaterial({
      color: 0xf4df9b,
      transparent: true,
      opacity: 0.42,
    });
    const crestRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.055, 8, 24), crestMat);
    crestRing.position.set(0.2, 4.8, -6.8);
    this.scene.add(crestRing);

    // 1. Sea of Clouds Shader Plane surrounding the floating continent
    this._cloudSeaMat = createCloudSeaShaderMaterial();
    const cloudPlaneGeo = new THREE.PlaneGeometry(46, 36, 32, 24);
    cloudPlaneGeo.rotateX(-Math.PI * 0.5);
    const cloudPlane = new THREE.Mesh(cloudPlaneGeo, this._cloudSeaMat);
    cloudPlane.position.set(0, -0.52, 0.4);
    this.scene.add(cloudPlane);

    // 2. Sculpted Floating Underworld Continent Landmass
    const continentGeo = buildContinentalMassGeometry();
    const continentMat = new THREE.MeshStandardMaterial({
      color: 0x36414d,
      roughness: 0.78,
      metalness: 0.08,
    });
    const continentMesh = new THREE.Mesh(continentGeo, continentMat);
    continentMesh.name = 'Sandtable_ContinentMass';
    this.scene.add(continentMesh);

    // Sculpted northern shanshui mountain crag ridge + curved ink-wash panorama horizon (zero smooth cones!)
    const snowParts = [];
    for (let idx = 0; idx < 4; idx++) {
      const [sx, sy, sz, sr, sh] = [
        [-2.8, 0.2, -3.9, 1.8, 2.7],
        [-0.4, 0.2, -4.5, 2.3, 3.4],
        [2.1, 0.2, -4.2, 2.0, 3.0],
        [4.2, 0.2, -3.7, 1.7, 2.5],
      ][idx];
      const pk = new THREE.CylinderGeometry(sr * 0.14, sr, sh, 16, 6);
      const p = pk.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const vx = p.getX(k);
        const vy = p.getY(k);
        const vz = p.getZ(k);
        const th = Math.atan2(vz, vx);
        const uY = (vy + sh * 0.5) / sh;
        const ridge = 1.0 + 0.24 * Math.sin(th * 5.0 + idx * 1.4) + 0.13 * Math.cos(th * 9.0 - idx + uY * 2.2);
        p.setX(k, vx * ridge);
        p.setZ(k, vz * ridge);
        if (uY > 0.80) {
          p.setY(k, vy + Math.sin(th * 3.0 + idx) * sh * 0.07 * ((uY - 0.80) / 0.20));
        }
      }
      pk.translate(sx, sy + sh * 0.45, sz);
      pk.computeVertexNormals();
      snowParts.push(pk.toNonIndexed());
      pk.dispose();
    }
    const snowRidgeGeo = mergeGeoBatch(snowParts);

    // Panoramic shanshui ink-wash cloud-and-mountain horizon arc behind the northern peaks
    if (typeof Image !== 'undefined' && typeof window !== 'undefined') {
      const panoTex = new THREE.TextureLoader().load('./assets/textures/art/sky_wangchuan_ink_panorama.webp');
      panoTex.colorSpace = THREE.SRGBColorSpace;
      this.scope.trackTexture(panoTex);
      const panoArcGeo = new THREE.CylinderGeometry(21.5, 21.5, 11.5, 36, 1, true, Math.PI * 0.58, Math.PI * 0.84);
      const panoArcMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        side: THREE.BackSide,
        uniforms: { uMap: { value: panoTex } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap;
          varying vec2 vUv;
          void main() {
            vec4 tex = texture2D(uMap, vec2(1.0 - vUv.x, vUv.y));
            float fade = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.72, vUv.y)
                       * smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
            gl_FragColor = vec4(tex.rgb * 1.12, fade * 0.86);
            #include <colorspace_fragment>
          }
        `,
      });
      const panoArcMesh = new THREE.Mesh(panoArcGeo, panoArcMat);
      panoArcMesh.position.set(0, 3.6, 1.5);
      this.scene.add(panoArcMesh);
    }
    const snowRidgeMat = new THREE.MeshStandardMaterial({
      color: 0xc2d0de,
      roughness: 0.65,
      metalness: 0.05,
    });
    const snowRidgeMesh = new THREE.Mesh(snowRidgeGeo, snowRidgeMat);
    this.scene.add(snowRidgeMesh);

    // 3. Winding Turquoise-Jade Wangchuan River Course + Cliff-Edge Cascade
    const riverCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.8, 0.44, -2.6),
      new THREE.Vector3(-1.5, 0.36, -0.6),
      new THREE.Vector3(0.4, 0.34, 0.5),
      new THREE.Vector3(2.8, 0.34, 0.9),
      new THREE.Vector3(5.6, 0.32, 0.8),
      new THREE.Vector3(8.4, 0.26, 1.1),
      new THREE.Vector3(9.1, -0.58, 1.25),
    ]);
    const riverGeo = new THREE.TubeGeometry(riverCurve, 42, 0.32, 8, false);
    riverGeo.scale(1.0, 0.22, 1.0);
    this._riverMat = new THREE.MeshStandardMaterial({
      color: 0x3caea3,
      emissive: 0x1d8c84,
      emissiveIntensity: 0.85,
      roughness: 0.16,
      metalness: 0.12,
    });
    const riverMesh = new THREE.Mesh(riverGeo, this._riverMat);
    riverMesh.position.y = 0.28;
    riverMesh.name = 'Sandtable_WangchuanRiverCourse';
    this.scene.add(riverMesh);

    // Branch stream flowing beside Tam Sinh Quan (11_inn)
    const innStreamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.4, 0.35, 0.5),
      new THREE.Vector3(0.2, 0.35, 2.0),
      new THREE.Vector3(0.3, 0.34, 3.8),
    ]);
    const innStreamGeo = new THREE.TubeGeometry(innStreamCurve, 16, 0.18, 6, false);
    innStreamGeo.scale(1.0, 0.22, 1.0);
    const innStreamMesh = new THREE.Mesh(innStreamGeo, this._riverMat);
    innStreamMesh.position.y = 0.26;
    this.scene.add(innStreamMesh);

    // 4. 12 Realm Miniature Landmarks & 12 Vertical Luminous Beacon Pillars
    for (const spec of SANDTABLE_REALM_SPECS) {
      const realmGroup = new THREE.Group();
      realmGroup.name = `SandtableRealm_${spec.id}`;
      realmGroup.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);

      const landmarkGeo = buildMiniatureRealmLandmark(spec);
      const landmarkMat = new THREE.MeshStandardMaterial({
        color: spec.biomeColor,
        emissive: spec.accentColor,
        emissiveIntensity: 0.22,
        roughness: 0.56,
        metalness: 0.15,
      });
      const landmarkMesh = new THREE.Mesh(landmarkGeo, landmarkMat);
      realmGroup.add(landmarkMesh);

      // Vertical luminous beacon pillar shaft + seal ring + base halo ring
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xf4df9b,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      });
      const beamGeo = new THREE.CylinderGeometry(0.08, 0.19, 2.65, 12, 1, true);
      const beamMesh = new THREE.Mesh(beamGeo, beamMat);
      beamMesh.position.y = 1.65;
      realmGroup.add(beamMesh);

      const sealMat = new THREE.MeshBasicMaterial({
        color: 0xf4df9b,
        transparent: true,
        opacity: 0.92,
      });
      const sealRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 8, 20), sealMat);
      sealRing.position.y = 2.98;
      realmGroup.add(sealRing);

      const baseHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.76, 0.035, 6, 24),
        sealMat
      );
      baseHalo.rotation.x = Math.PI * 0.5;
      baseHalo.position.y = 0.28;
      realmGroup.add(baseHalo);

      // Invisible generous pick cylinder for effortless 3D beacon clicking
      const pickMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });
      const pickMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.82, 3.4, 8), pickMat);
      pickMesh.position.y = 1.6;
      pickMesh.userData.realmId = spec.id;
      realmGroup.add(pickMesh);
      this.pickTargets.push(pickMesh);

      this.scene.add(realmGroup);
      this.beaconEntries.set(spec.id, {
        spec,
        group: realmGroup,
        landmarkMat,
        beamMat,
        sealMat,
        beamMesh,
        sealRing,
        baseHalo,
        unlocked: false,
        fogLocked: Boolean(spec.fogLocked),
      });
    }

    // 5. Golden Thread & River Route Lines (PATH_06, PATH_05, and sealed future links)
    const makeRouteTube = (id, pA, pB, midOffset, colorHex, radius = 0.055) => {
      const mid = new THREE.Vector3(
        (pA[0] + pB[0]) * 0.5 + (midOffset[0] || 0),
        Math.max(pA[1], pB[1]) + 0.36 + (midOffset[1] || 0),
        (pA[2] + pB[2]) * 0.5 + (midOffset[2] || 0)
      );
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(pA[0], pA[1] + 0.32, pA[2]),
        mid,
        new THREE.Vector3(pB[0], pB[1] + 0.32, pB[2]),
      ]);
      const geo = new THREE.TubeGeometry(curve, 20, radius, 6, false);
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.85,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = `SandtableRoute_${id}`;
      this.scene.add(mesh);
      this.routeMeshes[id] = { mesh, mat };
    };

    const byId = Object.fromEntries(SANDTABLE_REALM_SPECS.map((s) => [s.id, s.pos]));
    makeRouteTube('PATH_06', byId.reg_11_inn, byId.reg_06_wangchuan, [-0.25, 0.08, 0.0], 0xf4df9b, 0.065);
    makeRouteTube('PATH_05', byId.reg_06_wangchuan, byId.reg_04_fengdu, [-0.35, 0.12, 0.15], 0xf4df9b, 0.065);
    makeRouteTube('PATH_03', byId.reg_03_guimen, byId.reg_04_fengdu, [0, 0.05, 0], 0x5d6e82, 0.036);
    makeRouteTube('PATH_04', byId.reg_04_fengdu, byId.reg_05_judgment, [0, 0.08, 0], 0x5d6e82, 0.036);
    makeRouteTube('PATH_07', byId.reg_06_wangchuan, byId.reg_07_sansheng_stone, [0, 0.06, 0], 0x5d6e82, 0.036);

    // 6. Swirling Shanshui Ink-Cloud Fog-of-War Veils covering the 9 Locked Future Realms (zero low-poly sphere balls!)
    const puffsPerFogRealm = 11;
    const totalFogPuffs = FUTURE_FOG_REALM_IDS.length * puffsPerFogRealm;
    const fogPuffGeo = new THREE.PlaneGeometry(2.15, 1.85, 4, 4);
    fogPuffGeo.rotateX(-Math.PI * 0.46);
    const fPos = fogPuffGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const r2 = fPos.getX(i) * fPos.getX(i) + fPos.getZ(i) * fPos.getZ(i);
      fPos.setY(i, fPos.getY(i) + Math.max(0, 0.16 - r2 * 0.08));
    }
    fogPuffGeo.computeVertexNormals();
    this._fogMat = createFogOfWarInkCloudShaderMaterial();
    this._fogInst = new THREE.InstancedMesh(fogPuffGeo, this._fogMat, totalFogPuffs);
    this._fogInst.name = 'Sandtable_FogOfWarClouds';

    for (let r = 0; r < FUTURE_FOG_REALM_IDS.length; r++) {
      const fid = FUTURE_FOG_REALM_IDS[r];
      const entry = this.beaconEntries.get(fid);
      const basePos = entry ? entry.spec.pos : [0, 0.6, 0];
      for (let k = 0; k < puffsPerFogRealm; k++) {
        const angle = (k / puffsPerFogRealm) * Math.PI * 2 + r * 0.7;
        const dist = k === 0 ? 0.0 : 0.42 + (k % 3) * 0.38;
        this._fogSeeds.push({
          realmId: fid,
          cx: basePos[0],
          cy: basePos[1] + 0.42 + (k % 3) * 0.22,
          cz: basePos[2],
          angle,
          dist,
          scale: 0.85 + (k % 4) * 0.22,
          speed: 0.22 + (k % 3) * 0.08,
        });
      }
    }
    this.scene.add(this._fogInst);

    this.scope.trackObject3D(this.scene);
    this.update(0.016);
  }

  refreshDiscoveryState(stateOverride = null) {
    const state = stateOverride || this.saveStore?.read?.('auto') || null;
    const discoveredCorridors = state?.worldDiscovery?.discoveredCorridors || [];

    for (const [realmId, entry] of this.beaconEntries.entries()) {
      const check = evaluateFastTravelEligibility(state, realmId);
      entry.unlocked = check.allowed;
      const isSelected = realmId === this.selectedRealmId;
      const isCurrent = realmId === this.activeRegionId;

      if (entry.fogLocked) {
        // 9 Fog-of-War future realms: shrouded pale blue-slate beacon
        entry.beamMat.color.setHex(isSelected ? 0xa9c8e6 : 0x627890);
        entry.beamMat.opacity = isSelected ? 0.46 : 0.26;
        entry.sealMat.color.setHex(isSelected ? 0xb8d4ee : 0x6c8299);
        entry.sealMat.opacity = isSelected ? 0.82 : 0.48;
        entry.landmarkMat.emissiveIntensity = 0.08;
      } else if (entry.unlocked) {
        // Unlocked playable realm: radiant gold-jade beacon pillar!
        const beamHex = isCurrent ? 0x56f5dc : 0xf4df9b;
        entry.beamMat.color.setHex(beamHex);
        entry.beamMat.opacity = isSelected ? 0.88 : 0.68;
        entry.sealMat.color.setHex(isCurrent ? 0x6efce6 : 0xffe89e);
        entry.sealMat.opacity = 1.0;
        entry.landmarkMat.emissiveIntensity = isSelected ? 0.55 : 0.36;
      } else {
        // Undiscovered slice realm (Wangchuan / Fengdu before walking PATH_06 / PATH_05)
        entry.beamMat.color.setHex(isSelected ? 0xd99b4e : 0x9c6e38);
        entry.beamMat.opacity = isSelected ? 0.52 : 0.34;
        entry.sealMat.color.setHex(0xc98b42);
        entry.sealMat.opacity = 0.68;
        entry.landmarkMat.emissiveIntensity = 0.16;
      }
      entry.baseHalo.scale.setScalar(isSelected ? 1.24 : 1.0);
    }

    if (this.routeMeshes.PATH_06) {
      const open6 = discoveredCorridors.includes('PATH_06');
      this.routeMeshes.PATH_06.mat.color.setHex(open6 ? 0x58f2da : 0x9a7842);
      this.routeMeshes.PATH_06.mat.opacity = open6 ? 0.96 : 0.45;
    }
    if (this.routeMeshes.PATH_05) {
      const open5 = discoveredCorridors.includes('PATH_05');
      this.routeMeshes.PATH_05.mat.color.setHex(open5 ? 0xffe28a : 0x9a7842);
      this.routeMeshes.PATH_05.mat.opacity = open5 ? 0.96 : 0.42;
    }
  }

  setSelectedRealm(realmId) {
    if (!this.beaconEntries.has(realmId)) return null;
    this.selectedRealmId = realmId;
    this.refreshDiscoveryState();
    return this.beaconEntries.get(realmId)?.spec || null;
  }

  pickRealmAtNdc(ndcX, ndcY, camera) {
    if (!camera) return null;
    this._ndc.set(ndcX, ndcY);
    this._raycaster.setFromCamera(this._ndc, camera);
    const hits = this._raycaster.intersectObjects(this.pickTargets, false);
    if (hits.length > 0) {
      return hits[0].object?.userData?.realmId || null;
    }
    return null;
  }

  projectBeaconsToScreen(camera, viewportWidth, viewportHeight) {
    if (!camera || !viewportWidth || !viewportHeight) return [];
    camera.updateMatrixWorld(true);
    const out = [];
    for (const [realmId, entry] of this.beaconEntries.entries()) {
      const p = entry.spec.pos;
      this._projVec.set(p[0], p[1] + 3.25, p[2]).project(camera);
      out.push({
        id: realmId,
        x: (this._projVec.x * 0.5 + 0.5) * viewportWidth,
        y: (-this._projVec.y * 0.5 + 0.5) * viewportHeight,
        visible: this._projVec.z >= -1 && this._projVec.z <= 1,
        unlocked: entry.unlocked,
        fogLocked: entry.fogLocked,
      });
    }
    return out;
  }

  update(dt) {
    const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));
    this._elapsed += safeDt;

    if (this._cloudSeaMat?.uniforms?.uTime) {
      this._cloudSeaMat.uniforms.uTime.value = this._elapsed;
    }
    if (this._fogMat?.uniforms?.uTime) {
      this._fogMat.uniforms.uTime.value = this._elapsed;
    }
    if (this._riverMat) {
      this._riverMat.emissiveIntensity = 0.78 + Math.sin(this._elapsed * 2.4) * 0.16;
    }

    // Pulse 12 vertical beacon pillars & slowly rotate floating seal medallions
    let idx = 0;
    for (const entry of this.beaconEntries.values()) {
      entry.sealRing.rotation.y = this._elapsed * 0.75 + idx * 0.5;
      const pulse = 1.0 + Math.sin(this._elapsed * 2.6 + idx) * 0.06;
      entry.beamMesh.scale.set(pulse, 1.0, pulse);
      idx++;
    }

    // Swirl Fog-of-War cloud puffs around the 9 locked future realms
    if (this._fogInst && this._fogSeeds.length > 0) {
      const dummy = new THREE.Object3D();
      for (let i = 0; i < this._fogSeeds.length; i++) {
        const s = this._fogSeeds[i];
        const a = s.angle + this._elapsed * s.speed;
        const bob = Math.sin(this._elapsed * 1.1 + i) * 0.07;
        dummy.position.set(
          s.cx + Math.cos(a) * s.dist,
          s.cy + bob,
          s.cz + Math.sin(a) * s.dist * 0.82
        );
        dummy.rotation.set(0, -a * 0.6, 0);
        dummy.scale.setScalar(s.scale * (0.95 + Math.sin(this._elapsed * 0.9 + i) * 0.08));
        dummy.updateMatrix();
        this._fogInst.setMatrixAt(i, dummy.matrix);
      }
      this._fogInst.instanceMatrix.needsUpdate = true;
    }
  }

  getStats() {
    return {
      realmCount: this.beaconEntries.size,
      fogRealmCount: FUTURE_FOG_REALM_IDS.length,
      fogCloudInstances: this._fogSeeds.length,
      routesRendered: Object.keys(this.routeMeshes),
    };
  }

  dispose() {
    this.scope.dispose(this.scene);
    this.beaconEntries.clear();
    this.pickTargets.length = 0;
    this._fogSeeds.length = 0;
  }
}
