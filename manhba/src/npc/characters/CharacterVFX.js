/**
 * CharacterVFX
 * Lightweight runtime Three.js particle & aura emitters for the 4 Quy Than
 * and Manh Ba V3 (Book 03 Section 2 & 3).
 * Zero per-frame heap allocations; clean disposal on character switch or region unload.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';

const VFX_CONFIGS = Object.freeze({
  hei_wuchang: Object.freeze({
    id: 'HeavyShadowMist',
    count: 24,
    colorHex: 0x1a2433,
    accentHex: 0x475569,
    pointSize: 0.24,
    opacity: 0.36,
    blending: THREE.NormalBlending,
    mode: 'ground_mist',
    radius: 1.05,
    minY: 0.04,
    maxY: 0.36,
    speedY: -0.14,
  }),
  bai_wuchang: Object.freeze({
    id: 'JadeSoulWisps',
    count: 22,
    colorHex: 0x8ff0e6,
    accentHex: 0xf1f5f9,
    pointSize: 0.11,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    mode: 'upward_wisps',
    radius: 0.58,
    minY: 0.18,
    maxY: 2.25,
    speedY: 0.46,
  }),
  niu_tou: Object.freeze({
    id: 'NostrilSteamAndDust',
    count: 18,
    colorHex: 0xcbd5e1,
    accentHex: 0xd9532f,
    pointSize: 0.12,
    opacity: 0.34,
    blending: THREE.NormalBlending,
    mode: 'nostril_steam',
    radius: 0.32,
    minY: 2.02,
    maxY: 2.26,
    speedY: 0.22,
  }),
  ma_mian: Object.freeze({
    id: 'FrostSilverGlint',
    count: 18,
    colorHex: 0x96c2d9,
    accentHex: 0xe2e8f0,
    pointSize: 0.09,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    mode: 'frost_glint',
    radius: 0.45,
    minY: 0.90,
    maxY: 2.30,
    speedY: 0.12,
  }),
  meng_po_v3: Object.freeze({
    id: 'CeladonLotusIncense',
    count: 16,
    colorHex: 0x4da69b,
    accentHex: 0xa7e3d8,
    pointSize: 0.085,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    mode: 'lotus_incense',
    radius: 0.34,
    minY: 0.88,
    maxY: 1.56,
    speedY: 0.24,
  }),
});

function createSoftParticleTexture() {
  const size = 32;
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const r = Math.hypot(dx, dy);
      const alpha = r >= 1 ? 0 : Math.pow(1 - r, 2.2);
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

export class CharacterVFXInstance {
  constructor(charId, root) {
    this.charId = charId;
    this.root = root;
    this.config = VFX_CONFIGS[charId] || VFX_CONFIGS.meng_po_v3;
    this.group = new THREE.Group();
    this.group.name = `VFX_${this.config.id}`;
    this._time = 0;
    this._disposed = false;

    const count = this.config.count;
    this._positions = new Float32Array(count * 3);
    this._phases = new Float32Array(count);
    this._speeds = new Float32Array(count);
    this._radii = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      this._phases[i] = (i / count) * Math.PI * 2;
      this._speeds[i] = 0.7 + ((i * 37) % 100) / 140;
      this._radii[i] = 0.25 + ((i * 53) % 100) / 100;
    }

    this._geometry = new THREE.BufferGeometry();
    this._posAttr = new THREE.BufferAttribute(this._positions, 3);
    this._posAttr.setUsage(THREE.DynamicDrawUsage);
    this._geometry.setAttribute('position', this._posAttr);

    this._spriteTex = createSoftParticleTexture();
    this._material = new THREE.PointsMaterial({
      color: this.config.colorHex,
      map: this._spriteTex,
      size: this.config.pointSize,
      transparent: true,
      opacity: this.config.opacity,
      depthWrite: false,
      blending: this.config.blending,
      sizeAttenuation: true,
    });

    this._points = new THREE.Points(this._geometry, this._material);
    this._points.frustumCulled = false;
    this._points.castShadow = false;
    this._points.receiveShadow = false;
    this.group.add(this._points);

    this._syncPositions(0);
  }

  _syncPositions(time) {
    const cfg = this.config;
    const count = cfg.count;
    const pos = this._positions;

    for (let i = 0; i < count; i++) {
      const ph = this._phases[i];
      const sp = this._speeds[i];
      const rf = this._radii[i];
      const off = i * 3;

      if (cfg.mode === 'ground_mist') {
        const ang = ph + time * 0.45 * sp;
        const r = cfg.radius * (0.35 + 0.65 * rf);
        const frac = (time * 0.35 * sp + i / count) % 1;
        pos[off] = Math.cos(ang) * r;
        pos[off + 1] = cfg.maxY - frac * (cfg.maxY - cfg.minY);
        pos[off + 2] = Math.sin(ang) * r;
      } else if (cfg.mode === 'upward_wisps') {
        const frac = (time * 0.28 * sp + i / count) % 1;
        const ang = ph + time * 0.85 * sp;
        const r = cfg.radius * (0.4 + 0.55 * Math.sin(frac * Math.PI));
        pos[off] = Math.cos(ang) * r;
        pos[off + 1] = cfg.minY + frac * (cfg.maxY - cfg.minY);
        pos[off + 2] = Math.sin(ang) * r;
      } else if (cfg.mode === 'nostril_steam') {
        const breath = (time * 0.75 + (i % 2) * 0.05 + (i / count) * 0.4) % 1;
        const side = i % 2 === 0 ? 0.055 : -0.055;
        if (i >= count - 6) {
          // Subtle stomp dust ring near feet
          const a = ph + time * 0.6;
          pos[off] = Math.cos(a) * 0.52;
          pos[off + 1] = 0.05 + breath * 0.14;
          pos[off + 2] = Math.sin(a) * 0.52;
        } else {
          pos[off] = side + Math.sin(ph) * 0.03 * breath;
          pos[off + 1] = 2.09 - breath * 0.08 + Math.sin(breath * Math.PI) * 0.04;
          pos[off + 2] = 0.27 + breath * 0.34;
        }
      } else if (cfg.mode === 'frost_glint') {
        const frac = (time * 0.42 * sp + i / count) % 1;
        const ang = ph + time * 1.1;
        pos[off] = -0.32 + Math.cos(ang) * 0.18 * rf;
        pos[off + 1] = cfg.minY + frac * (cfg.maxY - cfg.minY);
        pos[off + 2] = 0.08 + Math.sin(ang) * 0.18 * rf;
      } else {
        // Celadon lotus incense around hands/bowl
        const frac = (time * 0.32 * sp + i / count) % 1;
        const ang = ph + time * 0.9;
        const r = 0.14 + 0.18 * frac;
        pos[off] = 0.12 + Math.cos(ang) * r;
        pos[off + 1] = cfg.minY + frac * (cfg.maxY - cfg.minY);
        pos[off + 2] = 0.24 + Math.sin(ang) * r;
      }
    }

    this._posAttr.needsUpdate = true;
  }

  update(dt) {
    if (this._disposed || !dt || dt <= 0) return;
    this._time += Math.min(dt, 0.05);
    this._syncPositions(this._time);
  }

  setVisible(visible) {
    this.group.visible = Boolean(visible);
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    if (this.group.parent) {
      this.group.parent.remove(this.group);
    }
    this._geometry.dispose();
    this._material.dispose();
    if (this._spriteTex) this._spriteTex.dispose();
    this.root = null;
  }
}

export function attachCharacterVFX(root, charId) {
  if (!root) return null;
  const cleanId = String(charId || '').replace(/\.glb$/i, '');
  if (!VFX_CONFIGS[cleanId]) return null;

  if (root.userData && root.userData.vfx && typeof root.userData.vfx.dispose === 'function') {
    root.userData.vfx.dispose();
  }

  const instance = new CharacterVFXInstance(cleanId, root);
  root.add(instance.group);
  root.userData = root.userData || {};
  root.userData.vfx = instance;
  return instance;
}

export function getCharacterVfxConfig(charId) {
  const cleanId = String(charId || '').replace(/\.glb$/i, '');
  return VFX_CONFIGS[cleanId] || null;
}
