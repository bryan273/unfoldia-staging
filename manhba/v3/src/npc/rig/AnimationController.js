/**
 * AnimationController
 * 6-layer character animation pipeline:
 * 1) Base Full-Body AnimationMixer (with 20 Hz >18m LOD decimation & frustum cull skip)
 * 2) Upper-Body Masked Override (filtering out lower-body tracks)
 * 3) TwoBoneIK (carryState arm carry & FootSlopeIK)
 * 4) Soft Head/Eye LookAt (+/- 42 deg yaw, +/- 22 deg pitch, weight 0.65 within 2.8m)
 * 5) SpringBoneSolver (bounded Verlet cloth/hair/mane/tongue)
 * 6) FacialController (16/6 morph targets or 0-morph fallback)
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { BoneTrackMapper } from './BoneTrackMapper.js';
import { TwoBoneIK } from './TwoBoneIK.js';
import { SpringBoneSolver } from './SpringBoneSolver.js';
import { FacialController } from './FacialController.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/npc/rig/AnimationController',
  phase: 'VS-M2',
  responsibility: '6-layer character animation pipeline with LOD decimation and clean disposal',
});

export const UPPER_BODY_BONES = new Set([
  'spine_02',
  'spine_03',
  'neck_01',
  'neck_02',
  'head',
  'clavicle_l',
  'upperarm_l',
  'lowerarm_l',
  'hand_l',
  'thumb_01_l',
  'thumb_02_l',
  'index_01_l',
  'index_02_l',
  'fingers_grp_01_l',
  'fingers_grp_02_l',
  'clavicle_r',
  'upperarm_r',
  'lowerarm_r',
  'hand_r',
  'thumb_01_r',
  'thumb_02_r',
  'index_01_r',
  'index_02_r',
  'fingers_grp_01_r',
  'fingers_grp_02_r',
]);

const DEG2RAD = Math.PI / 180;
const LOOK_MAX_DISTANCE = 2.8;
const LOOK_MAX_YAW = 42 * DEG2RAD;
const LOOK_MAX_PITCH = 22 * DEG2RAD;
const LOOK_TARGET_WEIGHT = 0.65;
const LOD_DISTANCE_THRESHOLD = 12.0;
const LOD_IDLE_DISTANCE_THRESHOLD = 6.0;
const LOD_SHOULDER_RELAX_THRESHOLD = 10.0;
const LOD_STEP_INTERVAL = 0.05; // 20 Hz

function clamp(v, min, max) {
  return v < min ? min : (v > max ? max : v);
}

function getTrackNodeName(trackName) {
  const idx = trackName.lastIndexOf('.');
  return idx > 0 ? trackName.slice(0, idx) : trackName;
}

function filterUpperBodyClip(compiledClip, clipName) {
  const filteredTracks = [];
  for (let i = 0; i < compiledClip.tracks.length; i++) {
    const track = compiledClip.tracks[i];
    const nodeName = getTrackNodeName(track.name);
    if (UPPER_BODY_BONES.has(nodeName) && !track.name.endsWith('.position')) {
      filteredTracks.push(track);
    }
  }
  return new THREE.AnimationClip(`${clipName}::upper`, compiledClip.duration, filteredTracks);
}

export class AnimationController {
  constructor({
    root,
    profile = null,
    mapper = null,
    clips = null,
    ik = null,
    springSolver = null,
    facial = null,
    hairPreset = null,
    noBlink = false,
    armRelaxRad = 0,
  } = {}) {
    if (!root) {
      throw new Error('AnimationController: root is required');
    }

    this.root = root;
    this.mapper = mapper || new BoneTrackMapper();
    this.profile = profile || this.mapper.extractRigProfile(this.root);

    this.mixer = new THREE.AnimationMixer(this.root);
    this._upperMixer = new THREE.AnimationMixer(this.root);

    this.ik = ik || new TwoBoneIK(this.root, this.profile.bonesByName);
    this.springSolver = springSolver || new SpringBoneSolver(this.root, {
      hairPreset: hairPreset || 'heiwuchang_hair',
    });
    this.facial = facial || new FacialController({
      root: this.root,
      headBone: this.profile.bonesByName.head || null,
      jawBone: this.profile.bonesByName.jaw || null,
      noBlink,
    });

    this.compiledClips = new Map();
    this.upperClips = new Map();
    this.baseActions = new Map();
    this.upperActions = new Map();

    this._baseClipName = null;
    this._baseAction = null;
    this._upperClipName = null;
    this._upperAction = null;
    this._upperWeight = 0;
    this._targetUpperWeight = 0;
    this._upperFadeDuration = 0.18;

    this._carryState = null;
    this._lookTarget = null;
    this._lookWeight = 0;
    this._lookYaw = 0;
    this._lookPitch = 0;
    this.armRelaxRad = Number.isFinite(Number(armRelaxRad)) ? Number(armRelaxRad) : 0;
    this._armRelaxWeight = 0;
    this._armAxisL = new THREE.Vector3(0, 0, -1);
    this._armAxisR = new THREE.Vector3(0, 0, 1);
    this._armDeltaL = new THREE.Quaternion();
    this._armDeltaR = new THREE.Quaternion();
    this._armBoneWorldQ = new THREE.Quaternion();
    this._armParentWorldQ = new THREE.Quaternion();
    this._upperArmL = this.profile.bonesByName.upperarm_l || null;
    this._upperArmR = this.profile.bonesByName.upperarm_r || null;

    this._decimateAcc = 0;
    this._decimationHz = 60;
    this._lastSteppedClipName = null;
    this._disposed = false;

    const pelvisBone = this.profile.bonesByName.pelvis;
    this._pelvisRestPos = pelvisBone ? pelvisBone.position.clone() : null;

    // Cache procedural additive bones so restLocal is restored before mixer evaluation
    // (prevents unbound/one-shot clips from accumulating 360-deg windmill rotations)
    this._proceduralResetBones = [];
    for (const bName of ['upperarm_l', 'upperarm_r', 'head']) {
      const bone = this.profile.bonesByName[bName];
      const restQuat = this.profile.restLocal?.[bName];
      if (bone && restQuat) {
        this._proceduralResetBones.push({ bone, restQuat });
      }
    }

    // Pre-allocate upper-body scratch quaternions (zero per-frame allocation)
    this._upperScratch = [];
    for (const boneName of UPPER_BODY_BONES) {
      const bone = this.profile.bonesByName[boneName];
      if (bone) {
        this._upperScratch.push({ bone, savedQuat: new THREE.Quaternion() });
      }
    }

    // Scratch math objects for LookAt and IK
    this._headWorldPos = new THREE.Vector3();
    this._lookLocalVec = new THREE.Vector3();
    this._rootMatInv = new THREE.Matrix4();
    this._rootWorldQuat = new THREE.Quaternion();
    this._rootWorldQuatInv = new THREE.Quaternion();
    this._headWorldQuat = new THREE.Quaternion();
    this._parentWorldQuat = new THREE.Quaternion();
    this._parentWorldInv = new THREE.Quaternion();
    this._lookEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    this._lookDeltaCharQ = new THREE.Quaternion();
    this._lookTargetWorldQ = new THREE.Quaternion();
    this._lookTargetLocalQ = new THREE.Quaternion();
    this._lanternPole = new THREE.Vector3();

    if (clips) {
      this.registerClipBundle(clips, null);
    }
  }

  registerClip(name, rawClip, sourceRig = null) {
    if (this._disposed || !name || !rawClip) return null;
    const compiled = this.mapper.retargetClip(rawClip, this.profile, {
      sourceClipRig: sourceRig,
      cacheKey: name,
    });
    this.compiledClips.set(name, compiled);
    this.upperClips.delete(name);
    return compiled;
  }

  registerClipBundle(clipsByName, sourceRig = null) {
    if (this._disposed || !clipsByName) return;
    if (clipsByName instanceof Map) {
      for (const [name, clip] of clipsByName.entries()) {
        this.registerClip(name, clip, sourceRig);
      }
    } else if (Array.isArray(clipsByName)) {
      for (let i = 0; i < clipsByName.length; i++) {
        const clip = clipsByName[i];
        if (clip) this.registerClip(clip.name || `clip_${i}`, clip, sourceRig);
      }
    } else if (typeof clipsByName === 'object') {
      for (const [name, clip] of Object.entries(clipsByName)) {
        if (clip) this.registerClip(name, clip, sourceRig);
      }
    }
  }

  _getOrCreateBaseAction(clipName) {
    if (this.baseActions.has(clipName)) {
      return this.baseActions.get(clipName);
    }
    const clip = this.compiledClips.get(clipName);
    if (!clip) return null;
    const action = this.mixer.clipAction(clip);
    this.baseActions.set(clipName, action);
    return action;
  }

  _getOrCreateUpperAction(clipName) {
    if (this.upperActions.has(clipName)) {
      return this.upperActions.get(clipName);
    }
    const compiled = this.compiledClips.get(clipName);
    if (!compiled) return null;
    let maskedClip = this.upperClips.get(clipName);
    if (!maskedClip) {
      maskedClip = filterUpperBodyClip(compiled, clipName);
      this.upperClips.set(clipName, maskedClip);
    }
    const action = this._upperMixer.clipAction(maskedClip);
    this.upperActions.set(clipName, action);
    return action;
  }

  playBase(clipName, { fadeSec = 0.22, loop = true, timeScale = 1 } = {}) {
    if (this._disposed) return null;
    const nextAction = this._getOrCreateBaseAction(clipName);
    if (!nextAction) return null;

    nextAction.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    nextAction.clampWhenFinished = !loop;
    nextAction.timeScale = timeScale;

    if (this._baseAction === nextAction && this._baseClipName === clipName) {
      if (!nextAction.isRunning()) {
        nextAction.reset().play();
      }
      return nextAction;
    }

    const prevAction = this._baseAction;
    nextAction.reset();
    nextAction.setEffectiveWeight(1);
    nextAction.play();

    if (prevAction && prevAction !== nextAction && fadeSec > 0) {
      prevAction.crossFadeTo(nextAction, fadeSec, false);
    } else if (prevAction && prevAction !== nextAction) {
      prevAction.stop();
    }

    this._baseClipName = clipName;
    this._baseAction = nextAction;
    return nextAction;
  }

  crossfadeBase(clipName, fadeSec = 0.22, opts = {}) {
    return this.playBase(clipName, { ...opts, fadeSec });
  }

  setUpperBodyOverride(clipName, { weight = 1.0, fadeSec = 0.18, loop = true } = {}) {
    if (this._disposed) return null;
    const nextAction = this._getOrCreateUpperAction(clipName);
    if (!nextAction) return null;

    nextAction.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    nextAction.clampWhenFinished = !loop;

    const prevAction = this._upperAction;
    if (prevAction !== nextAction) {
      nextAction.reset();
      nextAction.setEffectiveWeight(1);
      nextAction.play();
      if (prevAction && fadeSec > 0) {
        prevAction.crossFadeTo(nextAction, fadeSec, false);
      } else if (prevAction) {
        prevAction.stop();
      }
    } else if (!nextAction.isRunning()) {
      nextAction.reset().play();
    }

    this._upperClipName = clipName;
    this._upperAction = nextAction;
    this._targetUpperWeight = clamp(weight, 0, 1);
    this._upperFadeDuration = Math.max(0.01, fadeSec);
    if (fadeSec <= 0) {
      this._upperWeight = this._targetUpperWeight;
    }
    return nextAction;
  }

  clearUpperBodyOverride(fadeSec = 0.18) {
    if (this._disposed) return;
    this._targetUpperWeight = 0;
    this._upperFadeDuration = Math.max(0.01, fadeSec);
    if (fadeSec <= 0) {
      this._upperWeight = 0;
      if (this._upperAction) {
        this._upperAction.stop();
        this._upperAction = null;
      }
      this._upperClipName = null;
    }
  }

  setCarryState(carryState) {
    this._carryState = carryState || null;
  }

  setLookTarget(vec3OrNull) {
    if (!vec3OrNull) {
      this._lookTarget = null;
      return;
    }
    if (!this._lookTarget) {
      this._lookTarget = new THREE.Vector3();
    }
    this._lookTarget.copy(vec3OrNull);
  }

  _applyShoulderRelax(bone, deltaCharQ) {
    if (!bone || !bone.parent) return;
    bone.updateWorldMatrix(true, false);
    bone.getWorldQuaternion(this._armBoneWorldQ);
    bone.parent.getWorldQuaternion(this._armParentWorldQ);
    this._parentWorldInv.copy(this._armParentWorldQ).invert();
    this._lookTargetWorldQ
      .copy(this._rootWorldQuat)
      .multiply(deltaCharQ)
      .multiply(this._rootWorldQuatInv)
      .multiply(this._armBoneWorldQ)
      .normalize();
    bone.quaternion.copy(this._parentWorldInv).multiply(this._lookTargetWorldQ).normalize();
    bone.updateMatrix();
  }

  _stepUpperOverride(stepDt) {
    if (!this._upperAction) return;

    if (this._upperWeight !== this._targetUpperWeight) {
      const rate = stepDt / this._upperFadeDuration;
      if (this._upperWeight < this._targetUpperWeight) {
        this._upperWeight = Math.min(this._targetUpperWeight, this._upperWeight + rate);
      } else {
        this._upperWeight = Math.max(this._targetUpperWeight, this._upperWeight - rate);
      }
    }

    if (this._upperWeight <= 0.001 && this._targetUpperWeight <= 0.001) {
      this._upperAction.stop();
      this._upperAction = null;
      this._upperClipName = null;
      this._upperWeight = 0;
      return;
    }

    const w = this._upperWeight;
    const scratch = this._upperScratch;
    if (w < 0.999) {
      for (let i = 0; i < scratch.length; i++) {
        scratch[i].savedQuat.copy(scratch[i].bone.quaternion);
      }
    }

    this._upperMixer.update(stepDt);

    if (w < 0.999) {
      for (let i = 0; i < scratch.length; i++) {
        const entry = scratch[i];
        entry.savedQuat.slerp(entry.bone.quaternion, w);
        entry.bone.quaternion.copy(entry.savedQuat);
      }
    }
  }

  _stepHeadLookAt(stepDt) {
    const headBone = this.profile.bonesByName.head;
    if (!headBone) return;

    let targetWeight = 0;
    let targetYaw = 0;
    let targetPitch = 0;

    if (this._lookTarget) {
      this.root.updateMatrixWorld(true);
      headBone.getWorldPosition(this._headWorldPos);
      const dist = this._headWorldPos.distanceTo(this._lookTarget);

      if (dist <= LOOK_MAX_DISTANCE && dist > 1e-4) {
        this._rootMatInv.copy(this.root.matrixWorld).invert();
        this._lookLocalVec.copy(this._lookTarget).applyMatrix4(this._rootMatInv);
        this._headWorldPos.applyMatrix4(this._rootMatInv);
        this._lookLocalVec.sub(this._headWorldPos);

        const len = this._lookLocalVec.length();
        if (len > 1e-4) {
          targetYaw = clamp(Math.atan2(this._lookLocalVec.x, this._lookLocalVec.z), -LOOK_MAX_YAW, LOOK_MAX_YAW);
          targetPitch = clamp(-Math.asin(clamp(this._lookLocalVec.y / len, -1, 1)), -LOOK_MAX_PITCH, LOOK_MAX_PITCH);
          targetWeight = LOOK_TARGET_WEIGHT;
        }
      }
    }

    const alpha = 1 - Math.exp(-8.5 * stepDt);
    this._lookWeight += (targetWeight - this._lookWeight) * alpha;
    if (this._lookWeight <= 0.002 && targetWeight === 0) {
      this._lookWeight = 0;
      return;
    }

    this._lookYaw += (targetYaw - this._lookYaw) * alpha;
    this._lookPitch += (targetPitch - this._lookPitch) * alpha;

    this.root.getWorldQuaternion(this._rootWorldQuat);
    this._rootWorldQuatInv.copy(this._rootWorldQuat).invert();
    this._lookEuler.set(this._lookPitch, this._lookYaw, 0, 'YXZ');
    this._lookDeltaCharQ.setFromEuler(this._lookEuler);

    // Apply character-space look rotation onto head bone's current animated world orientation
    headBone.updateWorldMatrix(true, false);
    headBone.getWorldQuaternion(this._headWorldQuat);
    this._lookTargetWorldQ
      .copy(this._rootWorldQuat)
      .multiply(this._lookDeltaCharQ)
      .multiply(this._rootWorldQuatInv)
      .multiply(this._headWorldQuat)
      .normalize();

    if (headBone.parent) {
      headBone.parent.getWorldQuaternion(this._parentWorldQuat);
      this._parentWorldInv.copy(this._parentWorldQuat).invert();
      this._lookTargetLocalQ.copy(this._parentWorldInv).multiply(this._lookTargetWorldQ).normalize();
    } else {
      this._lookTargetLocalQ.copy(this._lookTargetWorldQ);
    }

    headBone.quaternion.slerp(this._lookTargetLocalQ, this._lookWeight);
    headBone.updateMatrixWorld(true);
  }

  update(dt, context = {}) {
    if (this._disposed || !dt || dt <= 0) return;

    const {
      distanceToCamera = 0,
      inFrustum = true,
      slope = 0,
      footElevations = null,
      wind = null,
    } = context;

    // Outside camera frustum: coordinate-only skip (0.002 ms/NPC)
    if (inFrustum === false) {
      this._decimationHz = 0;
      return;
    }

    // Distance > 12 m (or > 6 m while idle/talking without carry/upper override): 20 Hz animation decimation
    const isIdleOrTalk = !this._baseClipName || this._baseClipName.startsWith('idle') || this._baseClipName.startsWith('talk');
    const hasUpperOrCarry = Boolean(this._carryState) || this._upperWeight > 0.05;
    const use20HzLod =
      distanceToCamera > LOD_DISTANCE_THRESHOLD ||
      (distanceToCamera > LOD_IDLE_DISTANCE_THRESHOLD && isIdleOrTalk && !hasUpperOrCarry);

    let stepDt = dt;
    if (use20HzLod) {
      this._decimationHz = 20;
      this._decimateAcc += dt;
      const clipChanged = this._baseClipName !== this._lastSteppedClipName;
      if (!clipChanged && this._decimateAcc < LOD_STEP_INTERVAL) {
        return;
      }
      stepDt = this._decimateAcc;
      this._decimateAcc = 0;
    } else {
      this._decimationHz = 60;
      if (this._decimateAcc > 0) {
        stepDt += this._decimateAcc;
        this._decimateAcc = 0;
      }
    }

    // Restore pelvis rest position and procedural additive bone rest quaternions before mixer
    // so non-root-motion clips and partial-track / LoopOnce clips never drift or accumulate rotations
    if (this._pelvisRestPos && this.profile.bonesByName.pelvis) {
      this.profile.bonesByName.pelvis.position.copy(this._pelvisRestPos);
    }
    for (let i = 0; i < this._proceduralResetBones.length; i++) {
      const entry = this._proceduralResetBones[i];
      entry.bone.quaternion.copy(entry.restQuat);
    }

    // Layer 1: Base Full-Body AnimationMixer
    this.mixer.update(stepDt);
    this._lastSteppedClipName = this._baseClipName;

    // Layer 2: Upper-Body Masked Override
    this._stepUpperOverride(stepDt);

    // Layer 2b: Runtime Idle/Walk Shoulder Relaxation (skipped > 10 m for distant background NPCs)
    if (this.armRelaxRad > 0.001 && distanceToCamera <= LOD_SHOULDER_RELAX_THRESHOLD) {
      const targetRelax = hasUpperOrCarry ? 0 : (isIdleOrTalk ? 1.0 : 0.35);
      const relaxAlpha = 1 - Math.exp(-9.0 * stepDt);
      this._armRelaxWeight += (targetRelax - this._armRelaxWeight) * relaxAlpha;
      if (this._armRelaxWeight > 0.005) {
        const angle = this.armRelaxRad * this._armRelaxWeight;
        this.root.updateMatrixWorld(false);
        this.root.getWorldQuaternion(this._rootWorldQuat);
        this._rootWorldQuatInv.copy(this._rootWorldQuat).invert();
        this._armDeltaL.setFromAxisAngle(this._armAxisL, angle);
        this._armDeltaR.setFromAxisAngle(this._armAxisR, angle);

        this._applyShoulderRelax(this._upperArmL, this._armDeltaL);
        this._applyShoulderRelax(this._upperArmR, this._armDeltaR);
      }
    }

    // Layer 3: TwoBoneIK (Arm Carry & Foot Slope)
    if (this._carryState && this.ik) {
      const mode = this._carryState.mode || 'tray';
      if (mode === 'lantern' && this._carryState.targetPoint && this.profile.bonesByName.upperarm_r) {
        const bones = this.profile.bonesByName;
        this.root.getWorldQuaternion(this._rootWorldQuat);
        this._lanternPole.set(-0.62, -1.12, -0.34).applyQuaternion(this._rootWorldQuat);
        this.ik.solveTwoBone(
          bones.upperarm_r,
          bones.lowerarm_r,
          bones.hand_r,
          this._carryState.targetPoint,
          this._lanternPole,
          this._carryState.weight ?? 1.0
        );
      } else {
        this.ik.solveArmCarry(this.profile.bonesByName, this._carryState.targetPoint || null, {
          weight: this._carryState.weight ?? 1.0,
          dishBias: this._carryState.dishBias ?? 0,
          tableHeight: this._carryState.tableHeight ?? 0,
          isCharacterSpace: Boolean(this._carryState.isCharacterSpace),
          characterRoot: this.root,
        });
      }
    }

    if (this.ik && (footElevations || Math.abs(slope) > 0.001)) {
      let leftGroundY = 0;
      let rightGroundY = 0;
      if (Array.isArray(footElevations)) {
        leftGroundY = footElevations[0] || 0;
        rightGroundY = footElevations[1] || 0;
      } else if (footElevations && typeof footElevations === 'object') {
        leftGroundY = footElevations.left ?? footElevations.l ?? 0;
        rightGroundY = footElevations.right ?? footElevations.r ?? 0;
      }
      this.ik.solveFootSlope(this.profile.bonesByName, {
        leftGroundY,
        rightGroundY,
        slope,
        weight: 1.0,
        characterRoot: this.root,
      });
    }

    // Layer 4: Soft Head/Eye LookAt
    this._stepHeadLookAt(stepDt);

    // Layer 5: SpringBoneSolver (skipped > 12 m for distant background NPCs)
    if (this.springSolver && distanceToCamera <= LOD_DISTANCE_THRESHOLD) {
      this.springSolver.update(stepDt, wind);
    }

    // Layer 6: FacialController
    if (this.facial) {
      this.facial.update(stepDt);
    }
  }

  getBaseClipName() {
    return this._baseClipName;
  }

  getState() {
    return {
      baseClip: this._baseClipName,
      upperClip: this._upperClipName,
      upperWeight: this._upperWeight,
      carryActive: Boolean(this._carryState),
      decimationHz: this._decimationHz,
      morphCount: this.facial ? this.facial.morphCount : 0,
    };
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;

    if (this.mixer) {
      this.mixer.stopAllAction();
      if (this.root) this.mixer.uncacheRoot(this.root);
    }
    if (this._upperMixer) {
      this._upperMixer.stopAllAction();
      if (this.root) this._upperMixer.uncacheRoot(this.root);
    }

    if (this.springSolver && typeof this.springSolver.dispose === 'function') {
      this.springSolver.dispose();
    }
    if (this.facial && typeof this.facial.dispose === 'function') {
      this.facial.dispose();
    }

    this.compiledClips.clear();
    this.upperClips.clear();
    this.baseActions.clear();
    this.upperActions.clear();
    this._upperScratch.length = 0;

    this._baseAction = null;
    this._upperAction = null;
    this._carryState = null;
    this._lookTarget = null;
    this.ik = null;
    this.springSolver = null;
    this.facial = null;
    this.mapper = null;
    this.profile = null;
    this.mixer = null;
    this._upperMixer = null;
    this.root = null;
  }
}
