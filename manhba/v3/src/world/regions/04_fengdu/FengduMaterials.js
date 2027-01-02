/**
 * FengduMaterials
 * Dedicated procedural PBR textures, materials, reflective canal water shader,
 * geometry batch-merging helper, and 4-language I18N_ENTRIES for Phong Do Thanh (reg_04_fengdu).
 * Zero asset sharing with reg_11_inn / src/inn / assets/regions/sansheng_inn.
 */

import * as THREE from '../../../../vendor/three/three.module.min.js';
import { mergeGeometries } from '../../../../vendor/three/BufferGeometryUtils.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/regions/04_fengdu/FengduMaterials',
  phase: 'VS-M4',
  regionId: 'reg_04_fengdu',
  responsibility: 'Dedicated Fengdu procedural PBR atlases, materials, water shader, and I18N_ENTRIES',
});

export const I18N_ENTRIES = Object.freeze({
  reg_04_fengdu_name: {
    vi: 'Phong Đô Thành',
    'zh-CN': '酆都城',
    en: 'Fengdu City',
    id: 'Kota Fengdu',
  },
  fengdu_market_avenue: {
    vi: 'Đại Lộ Chợ Đêm',
    'zh-CN': '夜市大道',
    en: 'Night Market Avenue',
    id: 'Jalan Pasar Malam',
  },
  fengdu_altar_plaza: {
    vi: 'Quảng Trường Đài Linh Khí',
    'zh-CN': '灵气坛广场',
    en: 'Spirit Aura Altar Plaza',
    id: 'Alun-Alun Altar Roh',
  },
  fengdu_canal_bridge: {
    vi: 'Cầu Đá Vòm Kênh Đèn',
    'zh-CN': '灯河石拱桥',
    en: 'Lantern Canal Arch Bridge',
    id: 'Jembatan Lengkung Kanal Lentera',
  },
  fengdu_canal_dock: {
    vi: 'Bến Kênh Phong Đô',
    'zh-CN': '酆都运河码头',
    en: 'Fengdu Canal Dock',
    id: 'Dermaga Kanal Fengdu',
  },
  fengdu_admin_district: {
    vi: 'Khu Hành Chính Tam Tầng Lầu',
    'zh-CN': '三层署衙区',
    en: 'Three-Tier Magistrate District',
    id: 'Distrik Administrasi Tiga Tingkat',
  },
  fengdu_spirit_fountain: {
    vi: 'Đài Phun Linh Khí',
    'zh-CN': '灵气泉坛',
    en: 'Spirit Aura Fountain',
    id: 'Air Mancur Aura Roh',
  },
  fengdu_pai_lou: {
    vi: 'Cổng Bài Lâu Thành Thị',
    'zh-CN': '城坊牌楼',
    en: 'Urban Market Archway',
    id: 'Gerbang Pailou Pasar Kota',
  },
});

function createSeededRng(seed = 4041) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeDataTexture(size, fillFn, { srgb = true, repeatX = 1, repeatY = 1 } = {}) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      fillFn(x, y, size, data, idx);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function makeCanvasTexture(size, drawFn, { srgb = true, repeatX = 1, repeatY = 1 } = {}) {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function createCobbleTextures() {
  const rng = createSeededRng(4101);
  const albedo = makeCanvasTexture(512, (ctx, sz) => {
    ctx.fillStyle = '#2f3742';
    ctx.fillRect(0, 0, sz, sz);
    const rows = 12;
    const cols = 8;
    const rh = sz / rows;
    const cw = sz / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + offset + 2;
        const by = r * rh + 2;
        const shade = Math.floor(66 + rng() * 24);
        const blue = Math.floor(shade + 12 + rng() * 10);
        ctx.fillStyle = `rgb(${shade - 4}, ${shade + 4}, ${blue})`;
        ctx.fillRect(bx, by, cw - 4, rh - 4);
        ctx.strokeStyle = 'rgba(18, 24, 34, 0.72)';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, cw - 4, rh - 4);
        // Subtle rain sheen highlight
        if (rng() > 0.55) {
          ctx.fillStyle = 'rgba(148, 172, 200, 0.08)';
          ctx.fillRect(bx + 3, by + 3, cw - 10, rh * 0.35);
        }
      }
    }
  }, { srgb: true, repeatX: 6, repeatY: 6 }) || makeDataTexture(64, (x, y, sz, d, i) => {
    const seam = (x % 16 < 2) || (y % 11 < 2);
    d[i] = seam ? 34 : 74;
    d[i + 1] = seam ? 41 : 84;
    d[i + 2] = seam ? 52 : 98;
    d[i + 3] = 255;
  }, { srgb: true, repeatX: 6, repeatY: 6 });

  const rough = makeDataTexture(128, (x, y, sz, d, i) => {
    const seam = (x % 16 < 2) || (y % 11 < 2);
    const wave = Math.sin(x * 0.14) * Math.cos(y * 0.19);
    const val = seam ? 225 : Math.max(82, Math.min(180, Math.round(115 + wave * 28)));
    d[i] = val;
    d[i + 1] = val;
    d[i + 2] = val;
    d[i + 3] = 255;
  }, { srgb: false, repeatX: 6, repeatY: 6 });

  return { albedo, rough };
}

function createBrickWallTexture() {
  const rng = createSeededRng(4102);
  return makeCanvasTexture(512, (ctx, sz) => {
    ctx.fillStyle = '#242b35';
    ctx.fillRect(0, 0, sz, sz);
    const rows = 16;
    const cols = 8;
    const rh = sz / rows;
    const cw = sz / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + off + 1.5;
        const by = r * rh + 1.5;
        const v = Math.floor(48 + rng() * 20);
        ctx.fillStyle = `rgb(${v}, ${v + 8}, ${v + 18})`;
        ctx.fillRect(bx, by, cw - 3, rh - 3);
      }
    }
    // Vertical atmospheric weathering
    const grad = ctx.createLinearGradient(0, 0, 0, sz);
    grad.addColorStop(0, 'rgba(14, 18, 26, 0.25)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(12, 16, 22, 0.42)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, sz, sz);
  }, { srgb: true, repeatX: 1, repeatY: 1 }) || makeDataTexture(64, (x, y, sz, d, i) => {
    const seam = (y % 8 === 0) || ((x + (Math.floor(y / 8) % 2) * 8) % 16 === 0);
    d[i] = seam ? 28 : 56;
    d[i + 1] = seam ? 34 : 66;
    d[i + 2] = seam ? 44 : 77;
    d[i + 3] = 255;
  }, { srgb: true, repeatX: 1, repeatY: 1 });
}

function createGraniteAshlarTexture() {
  const rng = createSeededRng(4109);
  return makeCanvasTexture(512, (ctx, sz) => {
    ctx.fillStyle = '#252d38';
    ctx.fillRect(0, 0, sz, sz);
    const rows = 8;
    const cols = 4;
    const rh = sz / rows;
    const cw = sz / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * cw + off + 2;
        const by = r * rh + 2;
        const v = Math.floor(72 + rng() * 28);
        ctx.fillStyle = `rgb(${v}, ${v + 10}, ${v + 20})`;
        ctx.fillRect(bx, by, cw - 4, rh - 4);
        ctx.strokeStyle = 'rgba(18, 24, 32, 0.88)';
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, by, cw - 4, rh - 4);
        ctx.fillStyle = 'rgba(170, 190, 215, 0.14)';
        ctx.fillRect(bx + 4, by + 4, cw - 10, 5);
      }
    }
  }, { srgb: true, repeatX: 1, repeatY: 1 }) || makeDataTexture(64, (x, y, sz, d, i) => {
    const seam = (y % 16 < 2) || ((x + (Math.floor(y / 16) % 2) * 16) % 32 < 2);
    d[i] = seam ? 30 : 86;
    d[i + 1] = seam ? 36 : 98;
    d[i + 2] = seam ? 46 : 114;
    d[i + 3] = 255;
  }, { srgb: true, repeatX: 1, repeatY: 1 });
}

function createVermilionTimberTexture() {
  const rng = createSeededRng(4103);
  return makeCanvasTexture(256, (ctx, sz) => {
    ctx.fillStyle = '#5c1c18';
    ctx.fillRect(0, 0, sz, sz);
    for (let x = 0; x < sz; x += 4) {
      const a = 0.04 + rng() * 0.08;
      ctx.fillStyle = rng() > 0.5 ? `rgba(26, 8, 8, ${a})` : `rgba(148, 52, 38, ${a})`;
      ctx.fillRect(x, 0, 3, sz);
    }
    // Gold lacquer border trim band
    ctx.fillStyle = '#c89738';
    ctx.fillRect(0, 0, sz, 10);
    ctx.fillRect(0, sz - 10, sz, 10);
  }, { srgb: true, repeatX: 1, repeatY: 1 }) || makeDataTexture(64, (x, y, sz, d, i) => {
    const trim = y < 4 || y >= sz - 4;
    d[i] = trim ? 200 : 107;
    d[i + 1] = trim ? 151 : 33;
    d[i + 2] = trim ? 56 : 28;
    d[i + 3] = 255;
  }, { srgb: true });
}

function createSlateRoofTexture() {
  const rng = createSeededRng(4104);
  return makeCanvasTexture(256, (ctx, sz) => {
    ctx.fillStyle = '#18202c';
    ctx.fillRect(0, 0, sz, sz);
    const cols = 12;
    const rows = 10;
    const cw = sz / cols;
    const rh = sz / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const y = r * rh;
        const g = Math.floor(26 + rng() * 14);
        ctx.fillStyle = `rgb(${g - 4}, ${g + 4}, ${g + 16})`;
        ctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);
        ctx.fillStyle = 'rgba(130, 160, 195, 0.14)';
        ctx.fillRect(x + 2, y + 2, 3, rh - 4);
      }
    }
  }, { srgb: true, repeatX: 3, repeatY: 2 }) || makeDataTexture(64, (x, y, sz, d, i) => {
    const rib = x % 8 < 2;
    d[i] = rib ? 38 : 24;
    d[i + 1] = rib ? 48 : 32;
    d[i + 2] = rib ? 64 : 44;
    d[i + 3] = 255;
  }, { srgb: true, repeatX: 3, repeatY: 2 });
}

function createWindowLatticeTexture() {
  return makeCanvasTexture(256, (ctx, sz) => {
    const grad = ctx.createRadialGradient(sz * 0.5, sz * 0.52, 12, sz * 0.5, sz * 0.5, sz * 0.68);
    grad.addColorStop(0, '#f2c874');
    grad.addColorStop(0.50, '#c88432');
    grad.addColorStop(1, '#5e2c0e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, sz, sz);

    // Subtle aged paper fibers
    ctx.fillStyle = 'rgba(70, 32, 12, 0.16)';
    for (let y = 8; y < sz; y += 16) {
      ctx.fillRect(0, y, sz, 2);
    }

    // Ornate traditional Chinese carved dark-wood lattice mullions & corner frets
    ctx.fillStyle = '#1e100b';
    const bar = 12;
    ctx.fillRect(0, 0, sz, bar);
    ctx.fillRect(0, sz - bar, sz, bar);
    ctx.fillRect(0, 0, bar, sz);
    ctx.fillRect(sz - bar, 0, bar, sz);

    for (let i = 1; i <= 5; i++) {
      const p = (sz / 6) * i - 2.5;
      ctx.fillRect(p, 0, 5, sz);
      ctx.fillRect(0, p, sz, 5);
    }
    ctx.strokeStyle = '#1b0e09';
    ctx.lineWidth = 6;
    ctx.strokeRect(22, 22, sz - 44, sz - 44);
    ctx.beginPath();
    ctx.arc(sz * 0.5, sz * 0.5, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sz * 0.5, sz * 0.5, 22, 0, Math.PI * 2);
    ctx.stroke();
  }, { srgb: true }) || makeDataTexture(64, (x, y, sz, d, i) => {
    const bar = x < 4 || x >= sz - 4 || y < 4 || y >= sz - 4 || (x % 12 < 2) || (y % 12 < 2);
    d[i] = bar ? 32 : 210;
    d[i + 1] = bar ? 18 : 145;
    d[i + 2] = bar ? 12 : 58;
    d[i + 3] = 255;
  }, { srgb: true });
}

function createLanternTexture() {
  return makeCanvasTexture(256, (ctx, sz) => {
    const grad = ctx.createLinearGradient(0, 0, 0, sz);
    grad.addColorStop(0, '#8d1e18');
    grad.addColorStop(0.28, '#e35d2c');
    grad.addColorStop(0.55, '#f6b850');
    grad.addColorStop(0.82, '#d64526');
    grad.addColorStop(1, '#7a1914');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, sz, sz);

    ctx.strokeStyle = 'rgba(65, 16, 12, 0.55)';
    ctx.lineWidth = 3;
    for (let y = 16; y < sz; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(sz, y);
      ctx.stroke();
    }
  }, { srgb: true }) || makeDataTexture(64, (x, y, sz, d, i) => {
    const rib = y % 8 === 0;
    d[i] = rib ? 120 : 232;
    d[i + 1] = rib ? 34 : 114;
    d[i + 2] = rib ? 24 : 44;
    d[i + 3] = 255;
  }, { srgb: true });
}

function createWaterNormalTexture() {
  return makeDataTexture(128, (x, y, sz, d, i) => {
    const nx = Math.sin((x / sz) * Math.PI * 8 + Math.cos((y / sz) * Math.PI * 6)) * 0.35;
    const ny = Math.cos((y / sz) * Math.PI * 8 - Math.sin((x / sz) * Math.PI * 4)) * 0.35;
    d[i] = Math.round((nx * 0.5 + 0.5) * 255);
    d[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
    d[i + 2] = 235;
    d[i + 3] = 255;
  }, { srgb: false, repeatX: 6, repeatY: 2 });
}

export function createFengduCanalWaterMaterial(normalTex) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uNormalMap: { value: normalTex },
      uDeepColor: { value: new THREE.Color(0x132236) },
      uMistColor: { value: new THREE.Color(0x3a5278) },
      uAmberReflect: { value: new THREE.Color(0xf4ae4a) },
      uCrimsonReflect: { value: new THREE.Color(0xd94832) },
      uLanternXs: { value: new Float32Array([-32, -20, -9, 0, 9, 20, 32, 42]) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.y += sin(p.x * 0.55 + uTime * 1.4) * 0.025 + cos(p.z * 0.9 - uTime * 1.1) * 0.02;
        vec4 world = modelMatrix * vec4(p, 1.0);
        vWorldPos = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform sampler2D uNormalMap;
      uniform vec3 uDeepColor;
      uniform vec3 uMistColor;
      uniform vec3 uAmberReflect;
      uniform vec3 uCrimsonReflect;
      uniform float uLanternXs[8];

      void main() {
        vec2 uv1 = vUv * vec2(8.0, 2.2) + vec2(uTime * 0.028, uTime * 0.012);
        vec2 uv2 = vUv * vec2(12.0, 3.0) - vec2(uTime * 0.021, -uTime * 0.017);
        vec3 n1 = texture2D(uNormalMap, uv1).xyz * 2.0 - 1.0;
        vec3 n2 = texture2D(uNormalMap, uv2).xyz * 2.0 - 1.0;
        vec3 nrm = normalize(vec3((n1.x + n2.x) * 0.55, 1.0, (n1.y + n2.y) * 0.55));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, nrm), 0.0), 3.0);

        vec3 col = mix(uDeepColor, uMistColor, clamp(fresnel * 0.85, 0.0, 1.0));

        float waveShift = (n1.x + n2.y) * 1.25;
        for (int i = 0; i < 8; i++) {
          float lx = uLanternXs[i];
          float dx = abs(vWorldPos.x - lx + waveShift * 0.45);
          float band = exp(-dx * dx * 0.42);
          float shimmer = 0.55 + 0.45 * sin(vWorldPos.z * 3.8 + uTime * 3.4 + float(i));
          vec3 refCol = (i % 2 == 0) ? uAmberReflect : uCrimsonReflect;
          col += refCol * band * shimmer * 0.78;
        }

        // Subtle quay wall shadow near north/south edges (Z in [17, 27])
        float edgeShade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        col *= mix(0.45, 1.0, edgeShade);

        gl_FragColor = vec4(col, 0.94);
      }
    `,
    transparent: true,
    depthWrite: true,
  });
}

export function normalizeGeometryForMerge(geo) {
  if (!geo) return null;
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.attributes.normal) {
    g.computeVertexNormals();
  }
  if (!g.attributes.uv) {
    const count = g.attributes.position.count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  for (const attrName of Object.keys(g.attributes)) {
    if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
      g.deleteAttribute(attrName);
    }
  }
  return g;
}

export function applyWorldBoxUVs(geo, tileSize = 2.4) {
  if (!geo?.attributes?.position) return geo;
  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const count = pos.count;
  const uvs = new Float32Array(count * 2);
  const invTile = 1 / Math.max(0.25, tileSize);

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(nrm.getX(i));
    const ny = Math.abs(nrm.getY(i));
    if (ny > 0.6) {
      uvs[i * 2] = x * invTile;
      uvs[i * 2 + 1] = z * invTile;
    } else if (nx > 0.6) {
      uvs[i * 2] = z * invTile;
      uvs[i * 2 + 1] = y * invTile;
    } else {
      uvs[i * 2] = x * invTile;
      uvs[i * 2 + 1] = y * invTile;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

export function mergeGeoBatch(geoList) {
  const normalized = [];
  for (let i = 0; i < geoList.length; i++) {
    const g = normalizeGeometryForMerge(geoList[i]);
    if (g && g.attributes.position?.count > 0) {
      normalized.push(g);
    }
  }
  if (normalized.length === 0) return null;
  const merged = mergeGeometries(normalized, false);
  for (let i = 0; i < normalized.length; i++) {
    normalized[i].dispose();
  }
  return merged;
}

export function createFengduMaterialSet(scope = null) {
  const cobble = createCobbleTextures();
  const brickTex = createBrickWallTexture();
  const graniteTex = createGraniteAshlarTexture();
  const timberTex = createVermilionTimberTexture();
  const slateTex = createSlateRoofTexture();
  const windowTex = createWindowLatticeTexture();
  const lanternTex = createLanternTexture();
  const waterNormalTex = createWaterNormalTexture();

  let fengduBluestoneTex = null;
  let fengduMasonryTex = null;
  let fengduRoofWebpTex = null;
  if (typeof Image !== 'undefined' && typeof window !== 'undefined') {
    fengduBluestoneTex = new THREE.TextureLoader().load('./assets/textures/env/tex_fengdu_dark_bluestone_paving.webp');
    fengduBluestoneTex.colorSpace = THREE.SRGBColorSpace;
    fengduBluestoneTex.wrapS = THREE.RepeatWrapping;
    fengduBluestoneTex.wrapT = THREE.RepeatWrapping;
    fengduBluestoneTex.repeat.set(6, 6);

    fengduMasonryTex = new THREE.TextureLoader().load('./assets/textures/env/tex_fengdu_dark_bluestone_paving.webp');
    fengduMasonryTex.colorSpace = THREE.SRGBColorSpace;
    fengduMasonryTex.wrapS = THREE.RepeatWrapping;
    fengduMasonryTex.wrapT = THREE.RepeatWrapping;
    fengduMasonryTex.repeat.set(1.5, 1.5);

    fengduRoofWebpTex = new THREE.TextureLoader().load('./assets/textures/env/tex_fengdu_aged_roof_facade.webp');
    fengduRoofWebpTex.colorSpace = THREE.SRGBColorSpace;
    fengduRoofWebpTex.wrapS = THREE.RepeatWrapping;
    fengduRoofWebpTex.wrapT = THREE.RepeatWrapping;
    fengduRoofWebpTex.repeat.set(3, 2);
  }

  const textures = [
    cobble.albedo,
    cobble.rough,
    brickTex,
    graniteTex,
    timberTex,
    slateTex,
    windowTex,
    lanternTex,
    waterNormalTex,
    fengduBluestoneTex,
    fengduMasonryTex,
    fengduRoofWebpTex,
  ].filter(Boolean);

  const stonePaving = new THREE.MeshStandardMaterial({
    name: 'Fengdu_StonePaving',
    map: fengduBluestoneTex || cobble.albedo,
    roughnessMap: cobble.rough,
    color: 0xaab8c8,
    roughness: 0.48,
    metalness: 0.08,
  });

  const darkMasonry = new THREE.MeshStandardMaterial({
    name: 'Fengdu_DarkMasonry',
    map: fengduMasonryTex || brickTex,
    color: 0x8e9cac,
    roughness: 0.74,
    metalness: 0.08,
  });

  const carvedGranite = new THREE.MeshStandardMaterial({
    name: 'Fengdu_CarvedGranite',
    map: fengduMasonryTex || graniteTex,
    color: 0x9aa8b8,
    roughness: 0.70,
    metalness: 0.10,
  });

  const obsidianBronze = new THREE.MeshStandardMaterial({
    name: 'Fengdu_ObsidianBronze',
    color: 0x262e38,
    roughness: 0.36,
    metalness: 0.62,
  });

  const mountainRock = new THREE.MeshStandardMaterial({
    name: 'Fengdu_MountainRock',
    map: fengduMasonryTex || graniteTex,
    color: 0x354252,
    roughness: 0.88,
    metalness: 0.04,
  });

  const vermilionTimber = new THREE.MeshStandardMaterial({
    name: 'Fengdu_VermilionTimber',
    map: timberTex,
    color: 0xb86c5e,
    roughness: 0.46,
    metalness: 0.10,
  });

  const darkTimber = new THREE.MeshStandardMaterial({
    name: 'Fengdu_DarkTimber',
    color: 0x36241e,
    roughness: 0.56,
    metalness: 0.08,
  });

  const goldTrim = new THREE.MeshStandardMaterial({
    name: 'Fengdu_GoldTrim',
    color: 0xb88c3a,
    emissive: 0x3a2408,
    emissiveIntensity: 0.30,
    roughness: 0.34,
    metalness: 0.74,
  });

  const slateRoof = new THREE.MeshStandardMaterial({
    name: 'Fengdu_SlateRoof',
    map: fengduRoofWebpTex || slateTex,
    color: 0xb6c4d4,
    roughness: 0.50,
    metalness: 0.16,
    side: THREE.DoubleSide,
  });

  const windowGlow = new THREE.MeshStandardMaterial({
    name: 'Fengdu_WindowGlow',
    map: windowTex,
    emissiveMap: windowTex,
    emissive: new THREE.Color(0xd68c32),
    emissiveIntensity: 1.05,
    roughness: 0.48,
    metalness: 0.05,
  });

  const lanternGlow = new THREE.MeshStandardMaterial({
    name: 'Fengdu_LanternGlow',
    map: lanternTex,
    emissiveMap: lanternTex,
    emissive: new THREE.Color(0xeb642b),
    emissiveIntensity: 1.55,
    roughness: 0.36,
    metalness: 0.05,
  });

  const tasselCrimson = new THREE.MeshStandardMaterial({
    name: 'Fengdu_TasselCrimson',
    color: 0xd93829,
    emissive: 0x821810,
    emissiveIntensity: 0.65,
    roughness: 0.50,
    metalness: 0.08,
  });

  const spiritCeladon = new THREE.MeshStandardMaterial({
    name: 'Fengdu_SpiritCeladon',
    color: 0x48dfc6,
    emissive: new THREE.Color(0x3ad6bd),
    emissiveIntensity: 0.95,
    roughness: 0.22,
    metalness: 0.1,
    transparent: true,
    opacity: 0.78,
  });

  const spiritMistRing = new THREE.MeshStandardMaterial({
    name: 'Fengdu_SpiritMistRing',
    color: 0x5ee8d4,
    emissive: new THREE.Color(0x3ad6bd),
    emissiveIntensity: 0.75,
    roughness: 0.4,
    metalness: 0.05,
    transparent: true,
    opacity: 0.30,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const spiritAmberMist = new THREE.MeshStandardMaterial({
    name: 'Fengdu_SpiritAmberMist',
    color: 0xe8a642,
    emissive: new THREE.Color(0xe8a642),
    emissiveIntensity: 0.75,
    roughness: 0.35,
    metalness: 0.05,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const canalWater = createFengduCanalWaterMaterial(waterNormalTex);

  const materials = {
    stonePaving,
    darkMasonry,
    carvedGranite,
    obsidianBronze,
    mountainRock,
    vermilionTimber,
    darkTimber,
    goldTrim,
    slateRoof,
    windowGlow,
    lanternGlow,
    tasselCrimson,
    spiritCeladon,
    spiritMistRing,
    spiritAmberMist,
    canalWater,
  };

  if (scope) {
    for (const tex of textures) scope.trackTexture?.(tex);
    for (const mat of Object.values(materials)) scope.trackMaterial?.(mat);
  }

  return {
    materials,
    textures,
    dispose() {
      for (const mat of Object.values(materials)) mat.dispose?.();
      for (const tex of textures) tex.dispose?.();
    },
  };
}
