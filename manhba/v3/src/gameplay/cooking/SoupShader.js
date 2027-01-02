/**
 * SoupShader
 * Custom procedural swirling broth, glowing herbal flecks & thermal ripple ShaderMaterial
 * for the Sculpted Bronze Cauldron in inn_kitchen. Driven by uHeat, uSwirl, uEssenceColor, and uClarity.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/cooking/SoupShader',
  phase: 'VS-M3',
  responsibility: 'Custom GLSL soup vortex, luminous botanical flecks, simmering bubbles, and medicinal essence color tinting',
});

export const SOUP_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uHeat;
  uniform float uSwirl;

  varying vec2 vUv;
  varying float vRipple;

  void main() {
    vUv = uv;
    vec3 pos = position;

    vec2 centered = uv * 2.0 - 1.0;
    float r = length(centered);
    float angle = r > 0.0001 ? atan(centered.y, centered.x) : 0.0;

    float boilWave = sin(r * 22.0 - uTime * (4.5 + uHeat * 7.5)) * 0.012 * (0.35 + uHeat);
    float swirlWave = sin(angle * 3.0 + r * 10.0 - uTime * (3.4 + uSwirl * 6.0)) * 0.010 * (0.30 + uSwirl);
    float meniscus = smoothstep(1.0, 0.72, r);

    float disp = (boilWave + swirlWave) * meniscus;
    pos.z += disp;
    vRipple = disp * 60.0;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const SOUP_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uHeat;
  uniform float uSwirl;
  uniform vec3 uEssenceColor;
  uniform float uClarity;

  varying vec2 vUv;
  varying float vRipple;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    vec2 centered = vUv * 2.0 - 1.0;
    float r = length(centered);
    if (r > 1.0) discard;

    float angle = r > 0.0001 ? atan(centered.y, centered.x) : 0.0;
    float spinSpeed = 0.95 + uSwirl * 2.5;
    float twist = angle + (1.0 - r) * (3.6 + uSwirl * 5.8) - uTime * spinSpeed;

    // Multi-arm herbal vortex spirals with strong tonal contrast
    float primaryVortex = 0.5 + 0.5 * sin(twist * 2.0 + r * 11.0);
    float secondaryWisps = 0.5 + 0.5 * cos(twist * 4.0 - r * 15.0 + uTime * 1.8);
    float concentricRipple = 0.5 + 0.5 * sin(r * 26.0 - uTime * (3.2 + uHeat * 5.0));

    vec3 deepAbyss = mix(vec3(0.03, 0.11, 0.12), uEssenceColor * 0.28, 0.65);
    vec3 richBroth = uEssenceColor * 0.76;
    vec3 goldenFoam = mix(uEssenceColor * 1.15, vec3(1.0, 0.88, 0.58), 0.55 + 0.20 * uClarity);

    vec3 col = mix(deepAbyss, richBroth, smoothstep(0.15, 0.85, primaryVortex));
    float foamMask = smoothstep(0.58, 0.94, primaryVortex * 0.62 + secondaryWisps * 0.38) * smoothstep(0.95, 0.08, r);
    col = mix(col, goldenFoam, foamMask * 0.78);
    col += uEssenceColor * 0.24 * concentricRipple * smoothstep(0.85, 0.0, r);
    col += vec3(0.18, 0.32, 0.26) * exp(-r * r * 5.5);

    // Floating swirling botanical herb leaves & crimson/amber petals
    vec2 polarUv = vec2(twist * 2.2, r * 8.0);
    vec2 herbCell = floor(polarUv);
    vec2 herbLocal = fract(polarUv) - 0.5;
    float hRnd = hash21(herbCell);
    float herbSpot = smoothstep(0.24, 0.07, length(herbLocal)) * step(0.74, hRnd) * smoothstep(0.92, 0.10, r);
    vec3 leafCol = mix(vec3(0.14, 0.56, 0.32), vec3(0.92, 0.42, 0.26), step(0.87, hRnd));
    col = mix(col, leafCol, herbSpot * 0.90);

    // Simmering bubble rings scaled by uHeat
    vec2 cellUv = vUv * 14.0 + vec2(sin(uTime * 0.8) * 0.35, -uTime * (0.6 + uHeat * 1.2));
    vec2 cellId = floor(cellUv);
    vec2 cellLocal = fract(cellUv) - 0.5;
    float rnd = hash21(cellId);
    float dCell = length(cellLocal);
    float bubbleRing = smoothstep(0.27, 0.16, dCell) * smoothstep(0.05, 0.15, dCell);
    float bubbleMask = bubbleRing * step(0.75 - uHeat * 0.28, rnd) * smoothstep(0.96, 0.15, r);
    col += vec3(0.55, 0.68, 0.58) * bubbleMask * (0.45 + uHeat * 0.85);

    // Warm bronze-cauldron firelight meniscus ring + dark inner wall shadow
    float meniscusGlow = smoothstep(0.78, 0.92, r) * smoothstep(1.0, 0.90, r);
    col += vec3(0.55, 0.36, 0.14) * meniscusGlow;
    float rimShade = smoothstep(1.0, 0.80, r);
    col *= mix(0.45, 1.15, rimShade);

    // Encode linear shader color to sRGB output framebuffer so colors stay luminous & crisp
    vec3 srgbCol = pow(max(col, vec3(0.0001)), vec3(1.0 / 2.2));
    gl_FragColor = vec4(srgbCol, 0.98);
  }
`;

export function createSoupMaterial({
  heat = 0.52,
  swirl = 0.35,
  essenceColor = 0x54c7ae,
  clarity = 0.75,
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uHeat: { value: heat },
      uSwirl: { value: swirl },
      uEssenceColor: { value: new THREE.Color(essenceColor) },
      uClarity: { value: clarity },
    },
    vertexShader: SOUP_VERTEX_SHADER,
    fragmentShader: SOUP_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: true,
  });
}

export class SoupShader {
  constructor(options = {}) {
    this.material = createSoupMaterial(options);
    this._targetColor = new THREE.Color(options.essenceColor ?? 0x54c7ae);
    this._targetHeat = options.heat ?? 0.52;
    this._targetSwirl = options.swirl ?? 0.35;
    this._targetClarity = options.clarity ?? 0.75;
  }

  setParams({ heat, swirl, essenceColor, clarity } = {}) {
    if (typeof heat === 'number' && Number.isFinite(heat)) {
      this._targetHeat = Math.max(0, Math.min(1, heat));
    }
    if (typeof swirl === 'number' && Number.isFinite(swirl)) {
      this._targetSwirl = Math.max(0, Math.min(1.5, swirl));
    }
    if (typeof clarity === 'number' && Number.isFinite(clarity)) {
      this._targetClarity = Math.max(0, Math.min(1, clarity));
    }
    if (essenceColor !== undefined && essenceColor !== null) {
      this._targetColor.set(essenceColor);
    }
  }

  update(dt = 0) {
    const safeDt = Math.max(0, Math.min(0.1, Number(dt) || 0));
    const u = this.material.uniforms;
    u.uTime.value += safeDt;
    const alpha = safeDt > 0 ? 1 - Math.exp(-6.0 * safeDt) : 1;
    u.uHeat.value += (this._targetHeat - u.uHeat.value) * alpha;
    u.uSwirl.value += (this._targetSwirl - u.uSwirl.value) * alpha;
    u.uClarity.value += (this._targetClarity - u.uClarity.value) * alpha;
    u.uEssenceColor.value.lerp(this._targetColor, alpha);
    this._targetSwirl = Math.max(0.28, this._targetSwirl - safeDt * 0.16);
  }

  dispose() {
    this.material?.dispose?.();
  }
}
