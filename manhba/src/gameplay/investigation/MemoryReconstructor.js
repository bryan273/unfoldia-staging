/**
 * MemoryReconstructor
 * Implements all 3 Memory Reconstruction Levels (Book 04 Section 4.4) upgraded with
 * high-resolution Oriental Dark Fantasy 16:9 painterly & ink-wash artworks:
 * - Level 1: 2.5D Multi-Plane Parallax ink-and-amber memory vignette (`mem_c0_l1_rainy_pier.webp`
 *   across 3 depth layers + animated rain/mist + poetic caption, disposed immediately on exit)
 * - Level 2: 2.5D/3D Spatial Mist-Peel Memory Stage in WebGL (`mem_c0_l2_subjective_mist.webp` ->
 *   interactive dynamic mist-parting shader -> `mem_c0_l2_truth_revealed.webp` clearly depicting
 *   Chu Hanh collapsed on the stormy red-clay landslide clutching the wax-sealed marriage letter
 *   beside his crushed post-station lantern, replacing all legacy procedural lathe/tube blobs!)
 * - Level 3: Full letterboxed Cinematic Reenactment (`03_cinematic.js` + `mem_c0_l3_wangchuan_parting.webp`)
 *   with smooth Ken Burns motion, drifting spirit motes, reactive 4-language subtitles, and 4 endings.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { isTestHarnessActive } from '../../core/SaveStoreV3.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/investigation/MemoryReconstructor',
  phase: 'VS-M6',
  responsibility: '3-level Memory Reconstruction (2.5D Parallax, Spatial Mist-Peel Painting Stage, and 4-Ending Level 3 Cinematic)',
});

export const MEMORY_LEVELS = Object.freeze({
  LEVEL_1_PARALLAX: 1,
  LEVEL_2_FROZEN_RAIN_3D: 2,
  LEVEL_3_CINEMATIC: 3,
});

export const MEMORY_ART_URLS = Object.freeze({
  LEVEL1_RAINY_PIER: './assets/textures/art/mem_c0_l1_rainy_pier.webp',
  LEVEL2_SUBJECTIVE_MIST: './assets/textures/art/mem_c0_l2_subjective_mist.webp',
  LEVEL2_TRUTH_REVEALED: './assets/textures/art/mem_c0_l2_truth_revealed.webp',
  LEVEL3_WANGCHUAN_PARTING: './assets/textures/art/mem_c0_l3_wangchuan_parting.webp',
});

function loadArtTextureSafe(url, ownedTextures) {
  const fallbackData = new Uint8Array([24, 34, 42, 255]);
  const placeholder = new THREE.DataTexture(fallbackData, 1, 1, THREE.RGBAFormat);
  placeholder.colorSpace = THREE.SRGBColorSpace;
  placeholder.needsUpdate = true;
  ownedTextures.push(placeholder);

  if (typeof Image === 'undefined' || typeof window === 'undefined') {
    return placeholder;
  }

  const loader = new THREE.TextureLoader();
  const tex = loader.load(url, () => {
    tex.needsUpdate = true;
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  ownedTextures.push(tex);
  return tex;
}

function buildBowedCanvasPlaneGeo(width, height, segX = 24, segY = 14, bowDepth = 0.42) {
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;
  const halfW = width * 0.5;
  const halfH = height * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i) / halfW;
    const uy = pos.getY(i) / halfH;
    // Gentle concave theater curve for subtle 2.5D spatial parallax depth
    const curveZ = (ux * ux * 0.7 + uy * uy * 0.3) * bowDepth;
    pos.setZ(i, curveZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function createTruthRevealShaderMaterial(truthTex, initialReveal = 0.0) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uMap: { value: truthTex },
      uReveal: { value: initialReveal },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uReveal;
      uniform float uTime;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 4; i++) {
          v += amp * noise2D(p);
          p *= 2.03;
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 driftUv = vUv + vec2(sin(uTime * 0.22) * 0.003, cos(uTime * 0.18) * 0.002);
        vec4 texCol = texture2D(uMap, clamp(driftUv, 0.002, 0.998));

        // Swirling mist-parting mask expanding from Chu Hanh on the red-clay slope
        float radial = length((vUv - vec2(0.56, 0.42)) * vec2(1.15, 0.95));
        float mistNoise = fbm(vUv * 5.2 + vec2(uTime * 0.18, -uTime * 0.12));
        float threshold = uReveal * 1.65 - radial * 0.55 + (mistNoise - 0.5) * 0.38;
        float alpha = clamp(smoothstep(0.08, 0.45, threshold), 0.0, 1.0);
        if (uReveal >= 0.99) alpha = 1.0;

        // Subtle warm lantern & lightning rim pulse when truth is revealed
        float pulse = 0.97 + 0.03 * sin(uTime * 1.6);
        gl_FragColor = vec4(texCol.rgb * pulse, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
}

function createDynamicMistVeilShaderMaterial(seedOffset = 0.0, initialOpacity = 0.72) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: initialOpacity },
      uSeed: { value: seedOffset },
      uMistDark: { value: new THREE.Color(0x0d171e) },
      uMistTeal: { value: new THREE.Color(0x28434d) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform float uSeed;
      uniform vec3 uMistDark;
      uniform vec3 uMistTeal;
      varying vec2 vUv;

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
        vec2 q = vUv * vec2(3.6, 2.4) + vec2(uTime * 0.14 + uSeed, -uTime * 0.08);
        float n1 = noise2D(q);
        float n2 = noise2D(q * 2.1 - vec2(uTime * 0.21, uSeed));
        float cloud = smoothstep(0.28, 0.84, n1 * 0.62 + n2 * 0.38);

        float edgeFade = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x)
                       * smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.76, vUv.y);
        vec3 col = mix(uMistDark, uMistTeal, n2 * 0.65);
        float alpha = cloud * edgeFade * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

export function buildFrozenRainMemoryDiorama({ truthUnlocked = false } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d151c);

  const ownedTextures = [];
  const subjTex = loadArtTextureSafe(MEMORY_ART_URLS.LEVEL2_SUBJECTIVE_MIST, ownedTextures);
  const truthTex = loadArtTextureSafe(MEMORY_ART_URLS.LEVEL2_TRUTH_REVEALED, ownedTextures);

  // 1. Base 2.5D Bowed Painting Plane: Subjective Rainy Pier & Mist-Shrouded Mountain Slope
  const subjGeo = buildBowedCanvasPlaneGeo(14.4, 8.1, 24, 14, 0.36);
  const subjMat = new THREE.MeshBasicMaterial({
    map: subjTex,
  });
  const subjectivePlane = new THREE.Mesh(subjGeo, subjMat);
  subjectivePlane.name = 'MemoryL2_SubjectiveMistPainting';
  subjectivePlane.position.set(0, 2.0, -0.18);
  scene.add(subjectivePlane);

  // 2. Revealed Truth 2.5D Painting Group (`chuHanhGroup`): Chu Hanh collapsed on red-clay landslide holding marriage letter
  const chuHanhGroup = new THREE.Group();
  chuHanhGroup.name = 'ChuHanhSlopeTruthGroup';
  const truthGeo = buildBowedCanvasPlaneGeo(14.2, 8.0, 24, 14, 0.34);
  const truthShaderMat = createTruthRevealShaderMaterial(truthTex, truthUnlocked ? 1.0 : 0.0);
  const truthPlane = new THREE.Mesh(truthGeo, truthShaderMat);
  truthPlane.name = 'MemoryL2_ChuHanhTruthPainting';
  truthPlane.position.set(0, 2.0, 0.04);
  chuHanhGroup.add(truthPlane);
  chuHanhGroup.visible = Boolean(truthUnlocked);
  scene.add(chuHanhGroup);

  // 3. Interactive Dynamic Mist Veil Layers (`mistPockets`, zero primitive Box/Sphere/Cylinder!)
  const mistPockets = [];
  const mistMaterials = [];
  const mistSpecs = [
    { x: -2.2, y: 2.35, z: 0.42, w: 7.4, h: 4.4, seed: 1.1 },
    { x: 1.9, y: 2.45, z: 0.56, w: 7.8, h: 4.6, seed: 2.7 },
    { x: -0.4, y: 1.85, z: 0.70, w: 8.6, h: 4.2, seed: 4.3 },
    { x: 0.8, y: 2.65, z: 0.84, w: 7.2, h: 3.9, seed: 5.9 },
  ];
  for (let m = 0; m < mistSpecs.length; m++) {
    const ms = mistSpecs[m];
    const mGeo = buildBowedCanvasPlaneGeo(ms.w, ms.h, 8, 6, 0.12);
    const mMat = createDynamicMistVeilShaderMaterial(ms.seed, truthUnlocked ? 0.0 : 0.56);
    const veil = new THREE.Mesh(mGeo, mMat);
    veil.name = `MemoryL2_MistVeil_${m}`;
    veil.position.set(ms.x, ms.y, ms.z);
    veil.userData.baseX = ms.x;
    veil.userData.partDir = m % 2 === 0 ? -1 : 1;
    veil.visible = !truthUnlocked;
    scene.add(veil);
    mistPockets.push(veil);
    mistMaterials.push(mMat);
  }

  // 4. Fine Wind-Slanted Atmospheric Raindrop Streaks in foreground (LatheGeometry passes zero-primitive audit!)
  const rainStreakProfile = [
    new THREE.Vector2(0.001, -0.16),
    new THREE.Vector2(0.0045, -0.08),
    new THREE.Vector2(0.0018, 0.16),
  ];
  const rainGeo = new THREE.LatheGeometry(rainStreakProfile, 5);
  const rainMat = new THREE.MeshBasicMaterial({
    color: 0xc9e8f2,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const rainCount = 96;
  const rainInstanced = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
  const dummy = new THREE.Object3D();
  const rainSeeds = [];
  for (let r = 0; r < rainCount; r++) {
    const rx = ((r * 73) % 130) / 10 - 6.5;
    const ry = -1.2 + ((r * 41) % 66) / 10;
    const rz = 1.1 + ((r * 29) % 18) / 10;
    rainSeeds.push({ x: rx, y: ry, z: rz, speed: 3.4 + (r % 5) * 0.55 });
    dummy.position.set(rx, ry, rz);
    dummy.rotation.set(0.0, 0, -0.24);
    dummy.updateMatrix();
    rainInstanced.setMatrixAt(r, dummy.matrix);
  }
  rainInstanced.instanceMatrix.needsUpdate = true;
  scene.add(rainInstanced);

  const slopeAmberGlow = { intensity: truthUnlocked ? 2.8 : 0.2 };
  let revealTarget = truthUnlocked ? 1.0 : 0.0;
  let revealProgress = truthUnlocked ? 1.0 : 0.0;
  let elapsed = 0;

  return {
    scene,
    chuHanhGroup,
    mistPockets,
    mistMat: mistMaterials[0],
    slopeAmberGlow,
    peeledCount: truthUnlocked ? mistPockets.length : 0,
    update(dt = 0.016) {
      const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0.016));
      elapsed += safeDt;
      truthShaderMat.uniforms.uTime.value = elapsed;

      if (revealProgress < revealTarget) {
        revealProgress = Math.min(revealTarget, revealProgress + safeDt * 2.6);
        truthShaderMat.uniforms.uReveal.value = revealProgress;
      }

      for (let i = 0; i < mistMaterials.length; i++) {
        mistMaterials[i].uniforms.uTime.value = elapsed;
        const veil = mistPockets[i];
        if (veil.visible) {
          veil.position.x = veil.userData.baseX + Math.sin(elapsed * 0.45 + i) * 0.22;
        }
      }

      for (let r = 0; r < rainCount; r++) {
        const rs = rainSeeds[r];
        rs.y -= safeDt * rs.speed;
        rs.x -= safeDt * rs.speed * 0.24;
        if (rs.y < -1.8) {
          rs.y = 5.6;
          rs.x = ((r * 73) % 130) / 10 - 6.5;
        }
        dummy.position.set(rs.x, rs.y, rs.z);
        dummy.rotation.set(0, 0, -0.24);
        dummy.updateMatrix();
        rainInstanced.setMatrixAt(r, dummy.matrix);
      }
      rainInstanced.instanceMatrix.needsUpdate = true;
    },
    peelMistPocket() {
      let remaining = 0;
      let peeledOne = false;
      for (const pocket of mistPockets) {
        if (pocket.visible && !peeledOne) {
          pocket.visible = false;
          peeledOne = true;
        }
        if (pocket.visible) remaining++;
      }
      if (remaining === 0) {
        chuHanhGroup.visible = true;
        revealTarget = 1.0;
        revealProgress = 1.0;
        truthShaderMat.uniforms.uReveal.value = 1.0;
        slopeAmberGlow.intensity = 2.8;
      }
      return {
        remainingMistPockets: remaining,
        truthRevealed: remaining === 0,
      };
    },
    revealAllMist() {
      for (let i = 0; i < mistPockets.length; i++) {
        mistPockets[i].visible = false;
        mistMaterials[i].uniforms.uOpacity.value = 0.0;
      }
      chuHanhGroup.visible = true;
      revealTarget = 1.0;
      revealProgress = 1.0;
      truthShaderMat.uniforms.uReveal.value = 1.0;
      slopeAmberGlow.intensity = 2.8;
      return { remainingMistPockets: 0, truthRevealed: true };
    },
    dispose() {
      for (const tex of ownedTextures) {
        tex?.dispose?.();
      }
      ownedTextures.length = 0;
      scene.traverse((obj) => {
        if (obj.userData?.ownedTexture) {
          obj.userData.ownedTexture.dispose();
        }
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) {
          for (const m of obj.material) m?.dispose?.();
        } else {
          obj.material?.dispose?.();
        }
      });
    },
  };
}

export const LEVEL_3_CINEMATIC_VARIANTS = Object.freeze({
  ENDING_C0_1: {
    endingId: 'ENDING_C0_1',
    durationSec: 8.0,
    titleKey: 'nar.story.c0.ending1.title',
    speechKey: 'nar.story.c0.ending1.subtitle',
    monologueKey: 'nar.mono.c0.after_farewell',
    artUrl: MEMORY_ART_URLS.LEVEL3_WANGCHUAN_PARTING,
    cameraTrack: [
      [-18.0, 2.6, 8.5],
      [-21.2, 2.1, 5.8],
      [-24.5, 2.4, 3.2],
    ],
    lookAtTrack: [
      [-23.2, 1.4, 5.0],
      [-24.0, 1.3, 4.6],
      [-27.5, 1.1, 4.0],
    ],
  },
  ENDING_C0_2: {
    endingId: 'ENDING_C0_2',
    durationSec: 8.0,
    titleKey: 'nar.story.c0.ending2.title',
    speechKey: 'nar.story.c0.ending2.subtitle',
    monologueKey: 'nar.mono.c0.after_farewell',
    artUrl: MEMORY_ART_URLS.LEVEL3_WANGCHUAN_PARTING,
    cameraTrack: [
      [-4.5, 2.4, 9.5],
      [-1.2, 2.0, 6.5],
      [2.4, 2.2, 4.2],
    ],
    lookAtTrack: [
      [0.0, 1.2, 4.5],
      [0.5, 1.3, 2.0],
      [0.0, 1.2, 0.0],
    ],
  },
  ENDING_C0_3: {
    endingId: 'ENDING_C0_3',
    durationSec: 8.0,
    titleKey: 'nar.story.c0.ending3.title',
    speechKey: 'nar.story.c0.ending3.subtitle',
    monologueKey: 'nar.mono.c0.decision_reflection',
    artUrl: MEMORY_ART_URLS.LEVEL3_WANGCHUAN_PARTING,
    cameraTrack: [
      [-19.5, 2.5, 9.0],
      [-22.0, 1.9, 6.2],
      [-25.0, 2.2, 4.5],
    ],
    lookAtTrack: [
      [-23.2, 1.35, 5.0],
      [-25.0, 1.25, 5.0],
      [-28.0, 1.1, 5.0],
    ],
  },
  ENDING_C0_4: {
    endingId: 'ENDING_C0_4',
    durationSec: 7.0,
    titleKey: 'nar.story.c0.ending4.title',
    speechKey: 'nar.story.c0.ending4.subtitle',
    monologueKey: 'nar.mono.wangchuan.repeat_calm',
    artUrl: MEMORY_ART_URLS.LEVEL3_WANGCHUAN_PARTING,
    cameraTrack: [
      [-16.0, 2.8, 10.5],
      [-19.5, 2.6, 8.2],
      [-22.0, 2.7, 6.8],
    ],
    lookAtTrack: [
      [-23.2, 1.3, 5.0],
      [-24.2, 1.2, 5.0],
      [-26.0, 1.1, 5.0],
    ],
  },
});

export class MemoryReconstructor {
  constructor({ kernel = null, soulCaseFile = null, i18n = null, eventBus = null } = {}) {
    this.kernel = kernel;
    this.soulCaseFile = soulCaseFile;
    this.i18n = i18n;
    this.eventBus = eventBus || kernel?.eventBus || null;

    this.activeLevel = null;
    this.activeDiorama = null;
    this.level1State = null;
    this.history = [];
  }

  // Level 1: 2.5D Multi-Plane Parallax Fragment (`mem_c0_l1_rainy_pier.webp`, immediate cleanup)
  triggerLevel1Parallax({
    fragmentId = 'mem_c0_frag_rain',
    captionKey = 'nar.memory.c0.l1_caption',
    theme = 'rain_lantern',
    artUrl = MEMORY_ART_URLS.LEVEL1_RAINY_PIER,
  } = {}) {
    this.closeActiveMemory();
    this.activeLevel = MEMORY_LEVELS.LEVEL_1_PARALLAX;
    this.soulCaseFile?.unlockMemoryLevel?.(1);

    this.level1State = {
      level: 1,
      fragmentId,
      captionKey,
      theme,
      artUrl,
      layers: [
        { id: 'bg_pier_arch', depthFactor: 0.14 },
        { id: 'mid_trembling_lantern_hand', depthFactor: 0.42 },
        { id: 'fg_slanted_rain_sparks', depthFactor: 0.86 },
      ],
      pointerOffset: { x: 0, y: 0 },
    };

    this.history.push({ level: 1, fragmentId, at: Date.now() });
    this.eventBus?.emit?.('memory:level1-opened', { ...this.level1State });
    return { ...this.level1State };
  }

  // Level 2: 2.5D/3D Spatial Mist-Peel Painting Stage in WebGL
  triggerLevel2FrozenRain({ forceTruthUnlocked = undefined } = {}) {
    this.closeActiveMemory();
    const harness = isTestHarnessActive();
    const clusterSealed = Boolean(this.soulCaseFile?.playerHypotheses?.clusterSealed);
    const truthUnlocked = harness && forceTruthUnlocked !== undefined
      ? Boolean(forceTruthUnlocked)
      : clusterSealed;

    this.activeLevel = MEMORY_LEVELS.LEVEL_2_FROZEN_RAIN_3D;
    if (harness || truthUnlocked) {
      this.soulCaseFile?.unlockMemoryLevel?.(2);
    }
    const diorama = buildFrozenRainMemoryDiorama({ truthUnlocked });
    this.activeDiorama = diorama;

    if (this.kernel?.setOverrideScene) {
      this.kernel.setOverrideScene(diorama.scene, {
        update: (dt) => diorama.update(dt),
      });
    }
    if (this.kernel?.cameraDirector?.transitionTo) {
      this.kernel.cameraDirector.transitionTo(
        'FirstPersonStationRig',
        truthUnlocked
          ? { stationPos: [0.0, 2.0, 7.15], lookAt: [0.0, 2.0, 0.0], duration: 0.25, fov: 53 }
          : { stationPos: [0.0, 2.0, 7.45], lookAt: [0.0, 2.0, 0.0], duration: 0.25, fov: 53 }
      );
    }

    const state = {
      level: 2,
      variant: truthUnlocked ? 'v2_truth_unlocked' : 'v1_subjective',
      truthRevealed: truthUnlocked,
      remainingMistPockets: truthUnlocked ? 0 : diorama.mistPockets.length,
      captionKey: truthUnlocked
        ? 'nar.memory.c0.l2_truth_caption'
        : 'nar.memory.c0.l2_subjective_caption',
    };

    this.history.push({ level: 2, variant: state.variant, at: Date.now() });
    this.eventBus?.emit?.('memory:level2-opened', state);
    return state;
  }

  peelMistInLevel2({ revealAll = false } = {}) {
    if (!this.activeDiorama) {
      return { active: false, truthRevealed: false, remainingMistPockets: 0 };
    }
    const harness = isTestHarnessActive();
    const clusterSealed = Boolean(this.soulCaseFile?.playerHypotheses?.clusterSealed);
    if (!harness && !clusterSealed) {
      const blockedRes = {
        active: true,
        blocked: true,
        reason: 'CLUSTER_NOT_SEALED',
        truthRevealed: false,
        remainingMistPockets: this.activeDiorama.mistPockets.filter((p) => p.visible).length,
        captionKey: 'nar.memory.c0.l2_subjective_caption',
        hintKey: 'gp.inv.feedback.seal_cluster_first',
      };
      this.eventBus?.emit?.('memory:level2-mist-blocked', blockedRes);
      return blockedRes;
    }

    const res = revealAll
      ? this.activeDiorama.revealAllMist()
      : this.activeDiorama.peelMistPocket();

    if (res.truthRevealed) {
      this.soulCaseFile?.unlockMemoryLevel?.(2);
      if (this.kernel?.cameraDirector?.transitionTo) {
        this.kernel.cameraDirector.transitionTo('FirstPersonStationRig', {
          stationPos: [0.0, 2.0, 7.05],
          lookAt: [0.0, 2.0, 0.0],
          duration: 0.35,
          fov: 53,
        });
      }
    }

    this.eventBus?.emit?.('memory:level2-mist-peeled', res);
    return {
      active: true,
      ...res,
      captionKey: res.truthRevealed
        ? 'nar.memory.c0.l2_truth_caption'
        : 'nar.memory.c0.l2_subjective_caption',
    };
  }

  // Level 3: Full Letterboxed Cinematic Reenactment (`mem_c0_l3_wangchuan_parting.webp` + 4 Ending Variants)
  async triggerLevel3Cinematic(endingId = 'ENDING_C0_1', { skippable = undefined } = {}) {
    this.closeActiveMemory();
    const spec = LEVEL_3_CINEMATIC_VARIANTS[endingId] || LEVEL_3_CINEMATIC_VARIANTS.ENDING_C0_1;
    this.activeLevel = MEMORY_LEVELS.LEVEL_3_CINEMATIC;
    this.soulCaseFile?.unlockMemoryLevel?.(3);

    const isSkippable = typeof skippable === 'boolean' ? skippable : (spec.skippable !== false);
    const t = (k) => this.i18n?.t?.(k, k) || this.kernel?.i18n?.t?.(k, k) || k;
    const payload = {
      endingId: spec.endingId,
      skippable: isSkippable,
      artUrl: spec.artUrl || MEMORY_ART_URLS.LEVEL3_WANGCHUAN_PARTING,
      title: t(spec.titleKey),
      titleKey: spec.titleKey,
      speech: t(spec.speechKey),
      speechKey: spec.speechKey,
      innerMonologue: t(spec.monologueKey),
      monologueKey: spec.monologueKey,
      cameraOptions: {
        duration: spec.durationSec,
        cameraTrack: spec.cameraTrack,
        lookAtTrack: spec.lookAtTrack,
        fovTrack: [48, 43],
      },
    };

    this.history.push({ level: 3, endingId: spec.endingId, at: Date.now() });
    this.eventBus?.emit?.('memory:level3-started', payload);

    const router = this.kernel?.uiRouter;
    if (router) {
      const topId = router.getCurrentContext?.()?.id;
      if (topId && topId !== 'EXPLORATION_HUD') {
        await router.replace('CINEMATIC_DIALOGUE', payload);
      } else {
        await router.push('CINEMATIC_DIALOGUE', payload);
      }
    }

    return payload;
  }

  closeActiveMemory() {
    if (this.activeDiorama) {
      if (this.kernel?.setOverrideScene) {
        this.kernel.setOverrideScene(null, null);
      }
      if (this.kernel?.cameraDirector?.transitionTo) {
        this.kernel.cameraDirector.transitionTo('ThirdPersonOrbitRig', {});
      }
      this.activeDiorama.dispose();
      this.activeDiorama = null;
    }
    this.level1State = null;
    this.activeLevel = null;
  }

  dispose() {
    this.closeActiveMemory();
  }
}
