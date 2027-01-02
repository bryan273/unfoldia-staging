/**
 * SpringBoneSolver
 * Allocation-free bounded Verlet spring-bone solver for hair, wide sleeves,
 * robes, mane, and spirit tongue chains, with SphereCollider push-out.
 * Safely becomes a 0.000 ms no-op on legacy 28/29/30-bone models without spring chains.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/npc/rig/SpringBoneSolver',
  phase: 'VS-M2',
  responsibility: 'Bounded allocation-free Verlet spring physics and collider push-out for cloth and hair chains',
});

export const DEFAULT_SPRING_PRESETS = Object.freeze({
  heiwuchang_hair: Object.freeze({ stiffness: 0.35, drag: 0.55, gravityY: -1.2, nodeRadius: 0.025 }),
  baiwuchang_hair: Object.freeze({ stiffness: 0.28, drag: 0.32, gravityY: 0.45, nodeRadius: 0.025 }),
  sleeve_drape: Object.freeze({ stiffness: 0.48, drag: 0.40, gravityY: -6.5, nodeRadius: 0.03 }),
  robe: Object.freeze({ stiffness: 0.52, drag: 0.45, gravityY: -7.8, nodeRadius: 0.03 }),
  mamian_mane: Object.freeze({ stiffness: 0.60, drag: 0.35, gravityY: -8.5, nodeRadius: 0.03 }),
  tongue: Object.freeze({ stiffness: 0.55, drag: 0.40, gravityY: -3.5, nodeRadius: 0.015 }),
});

const SPRING_CHAIN_PREFIXES = [
  'hair_front_l',
  'hair_front_r',
  'hair_back_',
  'sleeve_drape_l_',
  'sleeve_drape_r_',
  'robe_front_',
  'robe_back_',
  'robe_side_',
  'mane_',
  'tongue_',
];

function matchSpringPrefix(name) {
  if (!name) return null;
  for (let i = 0; i < SPRING_CHAIN_PREFIXES.length; i++) {
    if (name.startsWith(SPRING_CHAIN_PREFIXES[i])) {
      return SPRING_CHAIN_PREFIXES[i];
    }
  }
  return null;
}

function resolvePresetForPrefix(prefix, hairPresetKey = 'heiwuchang_hair', customPresets = null) {
  const presets = customPresets || DEFAULT_SPRING_PRESETS;
  if (prefix.startsWith('hair_')) {
    return presets[hairPresetKey] || DEFAULT_SPRING_PRESETS.heiwuchang_hair;
  }
  if (prefix.startsWith('sleeve_drape_')) {
    return presets.sleeve_drape || DEFAULT_SPRING_PRESETS.sleeve_drape;
  }
  if (prefix.startsWith('robe_')) {
    return presets.robe || DEFAULT_SPRING_PRESETS.robe;
  }
  if (prefix.startsWith('mane_')) {
    return presets.mamian_mane || DEFAULT_SPRING_PRESETS.mamian_mane;
  }
  if (prefix.startsWith('tongue_')) {
    return presets.tongue || DEFAULT_SPRING_PRESETS.tongue;
  }
  return DEFAULT_SPRING_PRESETS.robe;
}

export class SpringBoneSolver {
  constructor(rootOrOpts = null, opts = {}) {
    let root = null;
    let options = opts || {};
    if (rootOrOpts && rootOrOpts.isObject3D) {
      root = rootOrOpts;
    } else if (rootOrOpts && typeof rootOrOpts === 'object') {
      root = rootOrOpts.root || null;
      options = rootOrOpts;
    }

    this.root = root;
    this.hairPreset = options.hairPreset || 'heiwuchang_hair';
    this.presets = options.presets ? { ...DEFAULT_SPRING_PRESETS, ...options.presets } : DEFAULT_SPRING_PRESETS;
    this.chains = [];
    this.colliders = [];
    this.enabled = true;

    // Pre-allocated scratch math instances (zero per-frame heap allocations)
    this._boneWorldPos = new THREE.Vector3();
    this._parentWorldQuat = new THREE.Quaternion();
    this._parentWorldInv = new THREE.Quaternion();
    this._restWorldQuat = new THREE.Quaternion();
    this._restWorldDir = new THREE.Vector3();
    this._restTipTarget = new THREE.Vector3();
    this._vel = new THREE.Vector3();
    this._nextTip = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    this._deltaQ = new THREE.Quaternion();
    this._targetWorldQ = new THREE.Quaternion();
    this._colliderCenter = new THREE.Vector3();
    this._pushVec = new THREE.Vector3();
    this._windVec = new THREE.Vector3();

    if (this.root) {
      this.discoverChains(this.root);
    }
  }

  discoverChains(root) {
    this.chains.length = 0;
    this.colliders.length = 0;
    if (!root || typeof root.traverse !== 'function') return this.chains;

    root.updateMatrixWorld(true);

    const springBones = [];
    const colliderCandidates = Object.create(null);

    root.traverse((node) => {
      if (!node || !node.name) return;
      const prefix = matchSpringPrefix(node.name);
      if (prefix) {
        springBones.push({ node, prefix });
      }
      if (
        node.name === 'head' ||
        node.name === 'spine_03' ||
        node.name === 'spine_02' ||
        node.name === 'spine_01' ||
        node.name === 'thigh_l' ||
        node.name === 'thigh_r'
      ) {
        colliderCandidates[node.name] = node;
      }
    });

    if (springBones.length === 0) {
      return this.chains;
    }

    // Build SphereColliders (head r=0.11, upperBack r=0.18, thigh_l/r r=0.13)
    if (colliderCandidates.head) {
      this.colliders.push({ bone: colliderCandidates.head, radius: 0.11 });
    }
    const upperBack =
      colliderCandidates.spine_03 ||
      colliderCandidates.spine_02 ||
      colliderCandidates.spine_01;
    if (upperBack) {
      this.colliders.push({ bone: upperBack, radius: 0.18 });
    }
    if (colliderCandidates.thigh_l) {
      this.colliders.push({ bone: colliderCandidates.thigh_l, radius: 0.13 });
    }
    if (colliderCandidates.thigh_r) {
      this.colliders.push({ bone: colliderCandidates.thigh_r, radius: 0.13 });
    }

    // Order discovered spring bones into parent -> child chains
    const visited = new Set();
    const springSet = new Set(springBones.map((entry) => entry.node));

    const buildChainFrom = (startNode, prefix) => {
      const nodes = [];
      let curr = startNode;
      while (curr && !visited.has(curr)) {
        visited.add(curr);
        const childSpring = (curr.children || []).find((c) => springSet.has(c)) || null;

        curr.getWorldPosition(this._boneWorldPos);
        let boneLength = 0.14;
        const localDir = new THREE.Vector3(0, -1, 0);

        if (childSpring) {
          childSpring.getWorldPosition(this._nextTip);
          const worldSpan = this._nextTip.distanceTo(this._boneWorldPos);
          if (worldSpan > 1e-4) {
            boneLength = worldSpan;
          }
          if (childSpring.position.lengthSq() > 1e-8) {
            localDir.copy(childSpring.position).normalize();
          }
        } else {
          // Leaf spring bone: orient along local offset from parent if available, else -Y
          if (curr.position.lengthSq() > 1e-8) {
            localDir.copy(curr.position).normalize();
          }
          this._nextTip.copy(localDir).applyQuaternion(curr.getWorldQuaternion(this._restWorldQuat));
          this._nextTip.multiplyScalar(boneLength).add(this._boneWorldPos);
        }

        nodes.push({
          bone: curr,
          restLocalQuat: curr.quaternion.clone().normalize(),
          localDir,
          boneLength,
          currTipPos: this._nextTip.clone(),
          prevTipPos: this._nextTip.clone(),
        });

        curr = childSpring;
      }

      if (nodes.length > 0) {
        const preset = resolvePresetForPrefix(prefix, this.hairPreset, this.presets);
        this.chains.push({
          prefix,
          stiffness: preset.stiffness,
          drag: preset.drag,
          gravityY: preset.gravityY,
          nodeRadius: preset.nodeRadius ?? 0.025,
          nodes,
        });
      }
    };

    for (let i = 0; i < springBones.length; i++) {
      const { node, prefix } = springBones[i];
      const hasSpringParent = node.parent && springSet.has(node.parent);
      if (!hasSpringParent && !visited.has(node)) {
        buildChainFrom(node, prefix);
      }
    }

    // Handle any remaining disconnected nodes deterministically
    for (let i = 0; i < springBones.length; i++) {
      const { node, prefix } = springBones[i];
      if (!visited.has(node)) {
        buildChainFrom(node, prefix);
      }
    }

    return this.chains;
  }

  update(dt, wind = null) {
    if (!this.enabled || this.chains.length === 0) return;

    const clampedDt = dt > 0.05 ? 0.05 : (dt < 0 ? 0 : dt);
    if (clampedDt <= 0) return;

    if (wind) {
      this._windVec.set(wind.x || 0, wind.y || 0, wind.z || 0);
    } else {
      this._windVec.set(0, 0, 0);
    }

    const dtSq = clampedDt * clampedDt;
    const frameScale = clampedDt * 60;

    for (let c = 0; c < this.chains.length; c++) {
      const chain = this.chains[c];
      const dragFactor = 1 - Math.min(0.95, Math.max(0, chain.drag));
      const stiffAlpha = 1 - Math.pow(Math.max(0.01, 1 - chain.stiffness), frameScale);
      const nodeRadius = chain.nodeRadius;
      const nodes = chain.nodes;

      for (let i = 0; i < nodes.length; i++) {
        const item = nodes[i];
        const bone = item.bone;

        if (bone.parent) {
          bone.parent.updateWorldMatrix(true, false);
          bone.parent.getWorldQuaternion(this._parentWorldQuat);
        } else {
          this._parentWorldQuat.identity();
        }
        bone.getWorldPosition(this._boneWorldPos);

        this._restWorldQuat.copy(this._parentWorldQuat).multiply(item.restLocalQuat).normalize();
        this._restWorldDir.copy(item.localDir).applyQuaternion(this._restWorldQuat).normalize();
        this._restTipTarget.copy(this._boneWorldPos).addScaledVector(this._restWorldDir, item.boneLength);

        // Verlet integration
        this._vel.subVectors(item.currTipPos, item.prevTipPos).multiplyScalar(dragFactor);
        item.prevTipPos.copy(item.currTipPos);

        this._nextTip.copy(item.currTipPos).add(this._vel);
        this._nextTip.y += chain.gravityY * dtSq;
        this._nextTip.addScaledVector(this._windVec, dtSq);

        // Stiffness pull toward animated rest direction
        this._nextTip.lerp(this._restTipTarget, stiffAlpha);

        // SphereCollider push-out
        for (let k = 0; k < this.colliders.length; k++) {
          const col = this.colliders[k];
          col.bone.getWorldPosition(this._colliderCenter);
          const minSep = col.radius + nodeRadius;
          this._pushVec.subVectors(this._nextTip, this._colliderCenter);
          const distSq = this._pushVec.lengthSq();
          if (distSq < minSep * minSep) {
            if (distSq > 1e-8) {
              this._pushVec.multiplyScalar(minSep / Math.sqrt(distSq));
            } else {
              this._pushVec.set(0, 0, minSep);
            }
            this._nextTip.copy(this._colliderCenter).add(this._pushVec);
          }
        }

        // Enforce fixed bone segment length
        this._dir.subVectors(this._nextTip, this._boneWorldPos);
        if (this._dir.lengthSq() < 1e-10) {
          this._dir.copy(this._restWorldDir);
        } else {
          this._dir.normalize();
        }
        item.currTipPos.copy(this._boneWorldPos).addScaledVector(this._dir, item.boneLength);

        // Orient bone from restWorldDir to simulated dir
        this._deltaQ.setFromUnitVectors(this._restWorldDir, this._dir);
        this._targetWorldQ.copy(this._deltaQ).multiply(this._restWorldQuat).normalize();
        this._parentWorldInv.copy(this._parentWorldQuat).invert();
        bone.quaternion.copy(this._parentWorldInv).multiply(this._targetWorldQ).normalize();
        bone.updateMatrixWorld(true);
      }
    }
  }

  reset() {
    if (!this.root || this.chains.length === 0) return;
    this.root.updateMatrixWorld(true);
    for (let c = 0; c < this.chains.length; c++) {
      const nodes = this.chains[c].nodes;
      for (let i = 0; i < nodes.length; i++) {
        const item = nodes[i];
        item.bone.quaternion.copy(item.restLocalQuat);
        item.bone.updateMatrixWorld(true);
        item.bone.getWorldPosition(this._boneWorldPos);
        item.bone.getWorldQuaternion(this._restWorldQuat);
        this._restWorldDir.copy(item.localDir).applyQuaternion(this._restWorldQuat).normalize();
        item.currTipPos.copy(this._boneWorldPos).addScaledVector(this._restWorldDir, item.boneLength);
        item.prevTipPos.copy(item.currTipPos);
      }
    }
  }

  dispose() {
    this.chains.length = 0;
    this.colliders.length = 0;
    this.root = null;
  }
}
