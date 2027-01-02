/**
 * FacialController
 * Controls 16 Hero Blendshapes (Book 03 Section 5.3) and 6 Beast Blendshapes + jaw,
 * with safe 0-morph-target fallback (blink cadence + subtle speech head-nod/tilt)
 * for legacy Tripo3D models.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/npc/rig/FacialController',
  phase: 'VS-M2',
  responsibility: 'Drive 16 Hero and 6 Beast morph targets with safe 0-morph fallback and noBlink mode',
});

export const HERO_BLENDSHAPES_16 = Object.freeze([
  'blink_L',
  'blink_R',
  'eye_wide',
  'eye_squint',
  'brow_down_angry',
  'brow_inner_up_sad',
  'brow_outer_up_question',
  'brow_asymmetric_tease',
  'mouth_aa',
  'mouth_ih',
  'mouth_ou',
  'smile_gentle',
  'smirk_eerie',
  'frown_solemn',
  'sorrow_tremble',
  'mouth_ritual_open',
]);

export const BEAST_BLENDSHAPES_6 = Object.freeze([
  'snarl_upper_lip',
  'nostril_flare',
  'eye_narrow',
  'blink_L',
  'blink_R',
  'roar_open',
]);

export const EXPRESSION_PRESETS = Object.freeze({
  neutral: Object.freeze({}),
  calm: Object.freeze({ smile_gentle: 0.25 }),
  gentle: Object.freeze({ smile_gentle: 0.65 }),
  relieved: Object.freeze({ smile_gentle: 0.55, brow_inner_up_sad: 0.15 }),
  eerie: Object.freeze({ smirk_eerie: 0.72, eye_squint: 0.45, brow_asymmetric_tease: 0.5 }),
  tease: Object.freeze({ smirk_eerie: 0.55, brow_asymmetric_tease: 0.75, eye_squint: 0.3 }),
  wistful: Object.freeze({ brow_inner_up_sad: 0.55, frown_solemn: 0.3, eye_squint: 0.2 }),
  sad: Object.freeze({ brow_inner_up_sad: 0.75, sorrow_tremble: 0.65, frown_solemn: 0.45 }),
  anxious: Object.freeze({ brow_inner_up_sad: 0.6, eye_wide: 0.4, sorrow_tremble: 0.35 }),
  angry: Object.freeze({ brow_down_angry: 0.85, eye_squint: 0.5, frown_solemn: 0.55, snarl_upper_lip: 0.6, nostril_flare: 0.5, eye_narrow: 0.65 }),
  stern: Object.freeze({ brow_down_angry: 0.45, frown_solemn: 0.55 }),
  solemn: Object.freeze({ frown_solemn: 0.65, eye_squint: 0.15 }),
  surprised: Object.freeze({ eye_wide: 0.85, brow_outer_up_question: 0.65, mouth_ou: 0.35 }),
  questioning: Object.freeze({ brow_outer_up_question: 0.75, eye_squint: 0.25 }),
  ritual: Object.freeze({ mouth_ritual_open: 0.6, eye_squint: 0.2 }),
  snarl: Object.freeze({ snarl_upper_lip: 0.85, nostril_flare: 0.75, eye_narrow: 0.7, roar_open: 0.45 }),
});

function clamp01(v) {
  return v < 0 ? 0 : (v > 1 ? 1 : v);
}

export class FacialController {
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
    this.headBone = options.headBone || null;
    this.jawBone = options.jawBone || null;
    this.noBlink = Boolean(options.noBlink);

    this._morphBindings = [];
    this._boundNames = new Set();
    this.hasMorphTargets = false;
    this.morphCount = 0;

    this._expressionWeights = Object.create(null);
    this._manualWeights = Object.create(null);
    this._activeWeights = Object.create(null);
    this._trackedKeysSet = new Set([...HERO_BLENDSHAPES_16, ...BEAST_BLENDSHAPES_6]);
    this._trackedKeys = Array.from(this._trackedKeysSet);
    this._currentPreset = 'neutral';
    this._presetIntensity = 1.0;

    this._talking = false;
    this._audioLevel = 0.5;
    this._talkWeight = 0;
    this._time = 0;

    // Blink state (mean interval ~3.8 s)
    this._blinkTimer = 1.4;
    this._blinkPhase = -1;
    this._blinkDuration = 0.16;
    this._blinkValue = 0;

    // Safe head-accent scratch state (no drift across standalone or mixer updates)
    this._headAccentEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    this._headAccentQ = new THREE.Quaternion();
    this._appliedHeadAccent = new THREE.Quaternion();
    this._appliedHeadAccentInv = new THREE.Quaternion();
    this._lastHeadAfterAccent = new THREE.Quaternion();
    this._hasAppliedHeadAccent = false;

    this._jawRestQ = null;
    this._jawDeltaQ = new THREE.Quaternion();
    this._jawXAxis = new THREE.Vector3(1, 0, 0);

    if (this.root) {
      this.bindRoot(this.root);
    }
  }

  bindRoot(root) {
    this.root = root;
    this._morphBindings.length = 0;
    this._boundNames.clear();

    if (!root || typeof root.traverse !== 'function') {
      this.hasMorphTargets = false;
      this.morphCount = 0;
      return;
    }

    root.traverse((node) => {
      if (!node) return;
      if (!this.headBone && node.name === 'head') {
        this.headBone = node;
      }
      if (!this.jawBone && node.name === 'jaw') {
        this.jawBone = node;
        this._jawRestQ = node.quaternion.clone();
      }
      if (node.morphTargetDictionary && Array.isArray(node.morphTargetInfluences)) {
        const dict = node.morphTargetDictionary;
        const keys = Object.keys(dict);
        if (keys.length > 0) {
          const validEntries = [];
          for (let i = 0; i < keys.length; i++) {
            const name = keys[i];
            const idx = dict[name];
            if (typeof idx === 'number' && idx >= 0 && idx < node.morphTargetInfluences.length) {
              validEntries.push({ name, idx });
              this._boundNames.add(name);
            }
          }
          if (validEntries.length > 0) {
            this._morphBindings.push({ mesh: node, entries: validEntries });
          }
        }
      }
    });

    this.hasMorphTargets = this._morphBindings.length > 0;
    this.morphCount = this._boundNames.size;
  }

  setExpression(presetName, intensity = 1.0) {
    const key = presetName && Object.hasOwn(EXPRESSION_PRESETS, presetName) ? presetName : 'neutral';
    this._currentPreset = key;
    this._presetIntensity = clamp01(intensity);

    for (const k of Object.keys(this._expressionWeights)) {
      this._expressionWeights[k] = 0;
    }
    const preset = EXPRESSION_PRESETS[key];
    for (const [morphName, val] of Object.entries(preset)) {
      this._expressionWeights[morphName] = clamp01(val * this._presetIntensity);
      if (!this._trackedKeysSet.has(morphName)) {
        this._trackedKeysSet.add(morphName);
        this._trackedKeys.push(morphName);
      }
    }
  }

  setMorphWeight(name, value) {
    if (!name) return;
    this._manualWeights[name] = clamp01(value);
    if (!this._trackedKeysSet.has(name)) {
      this._trackedKeysSet.add(name);
      this._trackedKeys.push(name);
    }
  }

  clearManualWeights() {
    for (const k of Object.keys(this._manualWeights)) {
      delete this._manualWeights[k];
    }
  }

  setTalking(speaking, audioLevel = 0.5) {
    this._talking = Boolean(speaking);
    this._audioLevel = clamp01(audioLevel);
  }

  setNoBlink(enabled) {
    this.noBlink = Boolean(enabled);
    if (this.noBlink) {
      this._blinkValue = 0;
      this._blinkPhase = -1;
    }
  }

  _updateBlink(dt) {
    if (this.noBlink) {
      this._blinkValue = 0;
      this._blinkPhase = -1;
      return;
    }

    if (this._blinkPhase >= 0) {
      this._blinkPhase += dt / this._blinkDuration;
      if (this._blinkPhase >= 1) {
        this._blinkPhase = -1;
        this._blinkValue = 0;
        // Deterministic quasi-Poisson cadence around 3.8s
        const jitter = 0.6 * Math.sin(this._time * 1.73) + 0.4 * Math.cos(this._time * 0.91);
        this._blinkTimer = Math.max(1.8, 3.8 + jitter);
      } else {
        this._blinkValue = Math.sin(this._blinkPhase * Math.PI);
      }
    } else {
      this._blinkValue = 0;
      this._blinkTimer -= dt;
      if (this._blinkTimer <= 0) {
        this._blinkPhase = 0;
      }
    }
  }

  update(dt) {
    if (!dt || dt <= 0) return;
    const stepDt = dt > 0.1 ? 0.1 : dt;
    this._time += stepDt;

    this._updateBlink(stepDt);

    // Smooth speech envelope
    const targetTalk = this._talking ? Math.max(0.15, this._audioLevel) : 0;
    const talkAlpha = 1 - Math.exp(-14 * stepDt);
    this._talkWeight += (targetTalk - this._talkWeight) * talkAlpha;

    // Lip-sync vowel weights
    let aa = 0;
    let ih = 0;
    let ou = 0;
    if (this._talkWeight > 0.01) {
      const waveA = 0.5 + 0.5 * Math.sin(this._time * 17.5 + 0.7 * Math.sin(this._time * 5.3));
      const waveB = 0.5 + 0.5 * Math.cos(this._time * 13.1);
      aa = this._talkWeight * (0.25 + 0.75 * waveA);
      ih = this._talkWeight * 0.45 * waveB;
      ou = this._talkWeight * 0.35 * (1 - waveA);
    }

    const lerpAlpha = 1 - Math.exp(-12 * stepDt);
    const tracked = this._trackedKeys;

    for (let k = 0; k < tracked.length; k++) {
      const name = tracked[k];
      let target = this._expressionWeights[name] || 0;
      if (name === 'blink_L' || name === 'blink_R') {
        target = Math.max(target, this._blinkValue);
      } else if (name === 'mouth_aa') {
        target = Math.max(target, aa);
      } else if (name === 'mouth_ih') {
        target = Math.max(target, ih);
      } else if (name === 'mouth_ou') {
        target = Math.max(target, ou);
      }
      if (Object.hasOwn(this._manualWeights, name)) {
        target = this._manualWeights[name];
      }

      const prev = this._activeWeights[name] || 0;
      const next = prev + (target - prev) * lerpAlpha;
      this._activeWeights[name] = next < 0.001 && target === 0 ? 0 : clamp01(next);
    }

    if (this.hasMorphTargets) {
      for (let i = 0; i < this._morphBindings.length; i++) {
        const binding = this._morphBindings[i];
        const influences = binding.mesh.morphTargetInfluences;
        const entries = binding.entries;
        for (let j = 0; j < entries.length; j++) {
          const entry = entries[j];
          influences[entry.idx] = this._activeWeights[entry.name] || 0;
        }
      }
    } else if (this.headBone) {
      // Safe 0-morph-target fallback: subtle head-nod & tilt cadence during speech
      if (this._hasAppliedHeadAccent) {
        const dot = Math.abs(this.headBone.quaternion.dot(this._lastHeadAfterAccent));
        if (dot > 0.9999) {
          this._appliedHeadAccentInv.copy(this._appliedHeadAccent).invert();
          this.headBone.quaternion.multiply(this._appliedHeadAccentInv).normalize();
        }
      }

      if (this._talkWeight > 0.01) {
        const nod = 0.032 * this._talkWeight * Math.sin(this._time * 6.4);
        const tilt = 0.022 * this._talkWeight * Math.sin(this._time * 3.1);
        this._headAccentEuler.set(nod, 0, tilt, 'YXZ');
        this._headAccentQ.setFromEuler(this._headAccentEuler);
        this.headBone.quaternion.multiply(this._headAccentQ).normalize();
        this._appliedHeadAccent.copy(this._headAccentQ);
        this._lastHeadAfterAccent.copy(this.headBone.quaternion);
        this._hasAppliedHeadAccent = true;
      } else {
        this._appliedHeadAccent.identity();
        this._lastHeadAfterAccent.copy(this.headBone.quaternion);
        this._hasAppliedHeadAccent = false;
      }
    }

    // Optional beast jaw bone articulation
    if (this.jawBone && this._jawRestQ) {
      const openAmt = Math.max(aa, this._activeWeights.roar_open || 0, this._activeWeights.mouth_ritual_open || 0);
      this._jawDeltaQ.setFromAxisAngle(this._jawXAxis, openAmt * 0.38);
      this.jawBone.quaternion.copy(this._jawRestQ).multiply(this._jawDeltaQ);
    }
  }

  getActiveWeights() {
    const out = {};
    for (const [k, v] of Object.entries(this._activeWeights)) {
      if (v > 0) out[k] = v;
    }
    return out;
  }

  dispose() {
    this._morphBindings.length = 0;
    this._boundNames.clear();
    this.headBone = null;
    this.jawBone = null;
    this.root = null;
    this.hasMorphTargets = false;
    this.morphCount = 0;
  }
}
