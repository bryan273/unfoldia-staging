/**
 * TwoBoneIK
 * Zero-allocation analytical Law of Cosines two-bone IK solver for:
 * 1) Arm Carry (two-hand bowl/tray rim locking with reach-sphere clamping)
 * 2) Foot Slope (pelvis drop + knee bend + ankle tilt on stairs/ramps)
 */

import * as THREE from '../../../vendor/three/three.module.min.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/npc/rig/TwoBoneIK',
  phase: 'VS-M2',
  responsibility: 'Analytical Law of Cosines two-bone IK for arm carry and stair/slope foot placement',
});

export const CARRY_BOWL_RIM = 0.1218;
const WRIST_TO_PALM_OFFSET = 0.058;
const DISH_CENTER_Y_OFFSET = 0.060;

// Module-level scratch objects for computeDishPoint helper
const _dishPalmL = new THREE.Vector3();
const _dishPalmR = new THREE.Vector3();
const _dishOffset = new THREE.Vector3();
const _dishQuatL = new THREE.Quaternion();
const _dishQuatR = new THREE.Quaternion();
const _dishRootQuat = new THREE.Quaternion();

function clamp(v, min, max) {
  return v < min ? min : (v > max ? max : v);
}

/**
 * Compute world-space dish/bowl center from left & right hand bones without frame lag.
 * Matches rig.js semantics: midpoint of palms (0.058 m along bone -Y in world meters),
 * optional character-forward dishBias, and y clamped >= tableHeight.
 */
export function computeDishPoint(
  characterRoot,
  leftHandBone,
  rightHandBone,
  tableHeight = 0,
  dishBias = 0,
  out = null
) {
  const result = out || new THREE.Vector3();
  if (!leftHandBone || !rightHandBone) {
    if (characterRoot) {
      characterRoot.getWorldPosition(result);
      result.y = Math.max(tableHeight, result.y + 1.0);
    } else {
      result.set(0, Math.max(tableHeight, 1.0), 0);
    }
    return result;
  }

  leftHandBone.updateWorldMatrix(true, false);
  rightHandBone.updateWorldMatrix(true, false);

  leftHandBone.getWorldPosition(_dishPalmL);
  leftHandBone.getWorldQuaternion(_dishQuatL);
  _dishOffset.set(0, -WRIST_TO_PALM_OFFSET, 0).applyQuaternion(_dishQuatL);
  _dishPalmL.add(_dishOffset);

  rightHandBone.getWorldPosition(_dishPalmR);
  rightHandBone.getWorldQuaternion(_dishQuatR);
  _dishOffset.set(0, -WRIST_TO_PALM_OFFSET, 0).applyQuaternion(_dishQuatR);
  _dishPalmR.add(_dishOffset);

  result.addVectors(_dishPalmL, _dishPalmR).multiplyScalar(0.5);

  if (dishBias && characterRoot) {
    characterRoot.getWorldQuaternion(_dishRootQuat);
    _dishOffset.set(0, 0, dishBias).applyQuaternion(_dishRootQuat);
    result.add(_dishOffset);
  }

  result.y = Math.max(tableHeight, result.y - DISH_CENTER_Y_OFFSET);
  return result;
}

export class TwoBoneIK {
  constructor(characterRoot = null, bonesByName = null) {
    this.characterRoot = characterRoot;
    this.bonesByName = bonesByName;

    // Pre-allocated scratch math objects (0 per-frame GC allocations)
    this._pRoot = new THREE.Vector3();
    this._pMid = new THREE.Vector3();
    this._pEnd = new THREE.Vector3();
    this._axis = new THREE.Vector3();
    this._bendDir = new THREE.Vector3();
    this._poleWorld = new THREE.Vector3();
    this._pMidTarget = new THREE.Vector3();
    this._pEndTarget = new THREE.Vector3();
    this._curDir = new THREE.Vector3();
    this._desDir = new THREE.Vector3();

    this._qRootCurWorld = new THREE.Quaternion();
    this._qMidCurWorld = new THREE.Quaternion();
    this._qParentWorld = new THREE.Quaternion();
    this._qParentInv = new THREE.Quaternion();
    this._qDelta = new THREE.Quaternion();
    this._qTargetWorld = new THREE.Quaternion();
    this._qTargetLocal = new THREE.Quaternion();
    this._qRootWorld = new THREE.Quaternion();
    this._qRootInv = new THREE.Quaternion();

    this._goalChar = new THREE.Vector3();
    this._shL = new THREE.Vector3();
    this._shR = new THREE.Vector3();
    this._elL = new THREE.Vector3();
    this._elR = new THREE.Vector3();
    this._haL = new THREE.Vector3();
    this._haR = new THREE.Vector3();
    this._targetL = new THREE.Vector3();
    this._targetR = new THREE.Vector3();
    this._poleChar = new THREE.Vector3();

    this._hipPos = new THREE.Vector3();
    this._kneePos = new THREE.Vector3();
    this._anklePos = new THREE.Vector3();
    this._pelvisPos = new THREE.Vector3();
    this._pelvisDropVec = new THREE.Vector3();
    this._footTiltQ = new THREE.Quaternion();
    this._xAxis = new THREE.Vector3(1, 0, 0);

    this._rootMatInv = new THREE.Matrix4();
    this._mat4 = new THREE.Matrix4();
  }

  _resolveBones(rigBones) {
    if (!rigBones) return this.bonesByName;
    if (rigBones.bonesByName) return rigBones.bonesByName;
    return rigBones;
  }

  _resolveRoot(rigBones, explicitRoot) {
    if (explicitRoot) return explicitRoot;
    if (rigBones && rigBones.characterRoot) return rigBones.characterRoot;
    if (rigBones && rigBones.root) return rigBones.root;
    return this.characterRoot;
  }

  /**
   * Solve an analytical two-bone IK chain in world space using Law of Cosines.
   */
  solveTwoBone(rootBone, midBone, endBone, targetWorldPos, poleWorldDir, weight = 1.0) {
    if (!rootBone || !midBone || !endBone || weight <= 0.0001) return false;

    const w = clamp(weight, 0, 1);
    rootBone.updateWorldMatrix(true, true);

    rootBone.getWorldPosition(this._pRoot);
    midBone.getWorldPosition(this._pMid);
    endBone.getWorldPosition(this._pEnd);

    const a = this._pRoot.distanceTo(this._pMid);
    const b = this._pMid.distanceTo(this._pEnd);
    if (a < 1e-4 || b < 1e-4) return false;

    this._axis.subVectors(targetWorldPos, this._pRoot);
    const rawDist = this._axis.length();
    if (rawDist < 1e-6) {
      this._axis.set(0, -1, 0);
    } else {
      this._axis.multiplyScalar(1 / rawDist);
    }

    const minDist = Math.abs(a - b) + 0.001;
    const maxDist = a + b - 0.001;
    const d = clamp(rawDist, minDist, Math.max(minDist + 0.0005, maxDist));

    // Law of Cosines for mid-joint projection along root -> target axis
    const along = (a * a + d * d - b * b) / (2 * d);
    const perpLen = Math.sqrt(Math.max(1e-7, a * a - along * along));

    this._bendDir.copy(poleWorldDir);
    const dotAxis = this._bendDir.dot(this._axis);
    this._bendDir.addScaledVector(this._axis, -dotAxis);
    if (this._bendDir.lengthSq() < 1e-8) {
      // Fallback orthogonal vector if pole is collinear with axis
      this._bendDir.set(0, 0, 1);
      const d2 = this._bendDir.dot(this._axis);
      this._bendDir.addScaledVector(this._axis, -d2);
      if (this._bendDir.lengthSq() < 1e-8) {
        this._bendDir.set(1, 0, 0);
      }
    }
    this._bendDir.normalize();

    this._pMidTarget
      .copy(this._pRoot)
      .addScaledVector(this._axis, along)
      .addScaledVector(this._bendDir, perpLen);
    this._pEndTarget.copy(this._pRoot).addScaledVector(this._axis, d);

    // 1) Rotate rootBone so (pMid - pRoot) aligns to (pMidTarget - pRoot)
    this._curDir.subVectors(this._pMid, this._pRoot);
    this._desDir.subVectors(this._pMidTarget, this._pRoot);
    if (this._curDir.lengthSq() > 1e-10 && this._desDir.lengthSq() > 1e-10) {
      this._curDir.normalize();
      this._desDir.normalize();
      this._qDelta.setFromUnitVectors(this._curDir, this._desDir);
      rootBone.getWorldQuaternion(this._qRootCurWorld);
      this._qTargetWorld.copy(this._qDelta).multiply(this._qRootCurWorld).normalize();

      if (rootBone.parent) {
        rootBone.parent.getWorldQuaternion(this._qParentWorld);
        this._qParentInv.copy(this._qParentWorld).invert();
        this._qTargetLocal.copy(this._qParentInv).multiply(this._qTargetWorld).normalize();
      } else {
        this._qTargetLocal.copy(this._qTargetWorld);
      }

      if (w >= 0.999) {
        rootBone.quaternion.copy(this._qTargetLocal);
      } else {
        rootBone.quaternion.slerp(this._qTargetLocal, w);
      }
      rootBone.updateMatrixWorld(true);
    }

    // 2) Rotate midBone so (pEnd - pMid) aligns to (pEndTarget - pMid)
    midBone.getWorldPosition(this._pMid);
    endBone.getWorldPosition(this._pEnd);
    this._curDir.subVectors(this._pEnd, this._pMid);
    this._desDir.subVectors(this._pEndTarget, this._pMid);
    if (this._curDir.lengthSq() > 1e-10 && this._desDir.lengthSq() > 1e-10) {
      this._curDir.normalize();
      this._desDir.normalize();
      this._qDelta.setFromUnitVectors(this._curDir, this._desDir);
      midBone.getWorldQuaternion(this._qMidCurWorld);
      this._qTargetWorld.copy(this._qDelta).multiply(this._qMidCurWorld).normalize();

      if (midBone.parent) {
        midBone.parent.getWorldQuaternion(this._qParentWorld);
        this._qParentInv.copy(this._qParentWorld).invert();
        this._qTargetLocal.copy(this._qParentInv).multiply(this._qTargetWorld).normalize();
      } else {
        this._qTargetLocal.copy(this._qTargetWorld);
      }

      if (w >= 0.999) {
        midBone.quaternion.copy(this._qTargetLocal);
      } else {
        midBone.quaternion.slerp(this._qTargetLocal, w);
      }
      midBone.updateMatrixWorld(true);
    }

    return true;
  }

  /**
   * Lock both wrists symmetrically onto a carried bowl/tray rim (0.1218 m),
   * clamping forward reach into both arms' reach spheres.
   */
  solveArmCarry(rigBones, targetWorldOrCharPoint = null, opts = {}) {
    const {
      weight = 1.0,
      dishBias = 0,
      tableHeight = 0,
      isCharacterSpace = false,
      characterRoot = null,
      rim = CARRY_BOWL_RIM,
    } = opts;

    const w = clamp(weight, 0, 1);
    if (w <= 0.0001) return false;

    const bones = this._resolveBones(rigBones);
    const root = this._resolveRoot(rigBones, characterRoot);
    if (!bones || !bones.upperarm_l || !bones.lowerarm_l || !bones.hand_l || !bones.upperarm_r || !bones.lowerarm_r || !bones.hand_r) {
      return false;
    }

    if (root) {
      root.updateWorldMatrix(true, false);
      root.getWorldQuaternion(this._qRootWorld);
      this._rootMatInv.copy(root.matrixWorld).invert();
    } else {
      this._qRootWorld.identity();
      this._rootMatInv.identity();
    }

    // Resolve dish goal in character space (+Z forward, +X left, +Y up)
    if (targetWorldOrCharPoint) {
      this._goalChar.copy(targetWorldOrCharPoint);
      if (!isCharacterSpace && root) {
        this._goalChar.applyMatrix4(this._rootMatInv);
      }
    } else {
      this._goalChar.set(0, 1.057, 0.313);
    }

    if (dishBias) {
      this._goalChar.z += dishBias;
    }
    this._goalChar.y = Math.max(tableHeight, this._goalChar.y);

    // Measure arm segment lengths and clamp Z inside both arms' reach spheres
    bones.upperarm_l.updateWorldMatrix(true, true);
    bones.upperarm_r.updateWorldMatrix(true, true);

    bones.upperarm_l.getWorldPosition(this._shL).applyMatrix4(this._rootMatInv);
    bones.lowerarm_l.getWorldPosition(this._elL).applyMatrix4(this._rootMatInv);
    bones.hand_l.getWorldPosition(this._haL).applyMatrix4(this._rootMatInv);

    bones.upperarm_r.getWorldPosition(this._shR).applyMatrix4(this._rootMatInv);
    bones.lowerarm_r.getWorldPosition(this._elR).applyMatrix4(this._rootMatInv);
    bones.hand_r.getWorldPosition(this._haR).applyMatrix4(this._rootMatInv);

    const radiusL = this._shL.distanceTo(this._elL) + this._elL.distanceTo(this._haL) - 0.002;
    const radiusR = this._shR.distanceTo(this._elR) + this._elR.distanceTo(this._haR) - 0.002;

    const dxL = this._shL.x - rim;
    const dyL = this._shL.y - this._goalChar.y;
    const maxZL = Math.sqrt(Math.max(0, radiusL * radiusL - dxL * dxL - dyL * dyL));

    const dxR = this._shR.x + rim;
    const dyR = this._shR.y - this._goalChar.y;
    const maxZR = Math.sqrt(Math.max(0, radiusR * radiusR - dxR * dxR - dyR * dyR));

    this._goalChar.z = Math.min(this._goalChar.z, this._shL.z + maxZL, this._shR.z + maxZR);

    // Solve left arm (+rim)
    this._targetL.set(rim, this._goalChar.y, this._goalChar.z);
    if (root) this._targetL.applyMatrix4(root.matrixWorld);
    this._poleWorld.set(0.62, -1.12, -0.34).applyQuaternion(this._qRootWorld);
    this.solveTwoBone(bones.upperarm_l, bones.lowerarm_l, bones.hand_l, this._targetL, this._poleWorld, w);

    // Solve right arm (-rim)
    this._targetR.set(-rim, this._goalChar.y, this._goalChar.z);
    if (root) this._targetR.applyMatrix4(root.matrixWorld);
    this._poleWorld.set(-0.62, -1.12, -0.34).applyQuaternion(this._qRootWorld);
    this.solveTwoBone(bones.upperarm_r, bones.lowerarm_r, bones.hand_r, this._targetR, this._poleWorld, w);

    return true;
  }

  /**
   * Adjust pelvis drop, leg knee bend, and ankle tilt for stairs and sloped terrain.
   */
  solveFootSlope(rigBones, opts = {}) {
    const {
      leftGroundY = 0,
      rightGroundY = 0,
      slope = 0,
      weight = 1.0,
      characterRoot = null,
    } = opts;

    const w = clamp(weight, 0, 1);
    if (w <= 0.0001) return false;

    const bones = this._resolveBones(rigBones);
    const root = this._resolveRoot(rigBones, characterRoot);
    if (!bones || !bones.pelvis || !bones.thigh_l || !bones.calf_l || !bones.foot_l || !bones.thigh_r || !bones.calf_r || !bones.foot_r) {
      return false;
    }

    const grade = clamp(slope, -0.75, 0.75);
    const hasStep = Math.abs(leftGroundY) > 1e-4 || Math.abs(rightGroundY) > 1e-4;
    if (!hasStep && Math.abs(grade) <= 1e-4) return false;

    if (root) {
      root.updateWorldMatrix(true, false);
      root.getWorldQuaternion(this._qRootWorld);
      this._rootMatInv.copy(root.matrixWorld).invert();
    } else {
      this._qRootWorld.identity();
      this._rootMatInv.identity();
    }

    // Measure current ankle character-space positions and compute terrain target offsets
    bones.pelvis.updateWorldMatrix(true, true);

    const computeLegDropAndTarget = (thigh, calf, foot, groundDeltaY, outTargetChar) => {
      thigh.getWorldPosition(this._hipPos).applyMatrix4(this._rootMatInv);
      calf.getWorldPosition(this._kneePos).applyMatrix4(this._rootMatInv);
      foot.getWorldPosition(this._anklePos).applyMatrix4(this._rootMatInv);

      const legA = this._hipPos.distanceTo(this._kneePos);
      const legB = this._kneePos.distanceTo(this._anklePos);
      const legReach = legA + legB - 0.002;

      const slopeOffset = hasStep ? groundDeltaY : grade * this._anklePos.z;
      const targetY = this._anklePos.y + slopeOffset;
      outTargetChar.set(this._anklePos.x, targetY, this._anklePos.z);

      const dx = this._hipPos.x - outTargetChar.x;
      const dz = this._hipPos.z - outTargetChar.z;
      const maxVertical = Math.sqrt(Math.max(0.02, legReach * legReach - dx * dx - dz * dz));
      return Math.max(0, this._hipPos.y - targetY - maxVertical);
    };

    const dropL = computeLegDropAndTarget(bones.thigh_l, bones.calf_l, bones.foot_l, leftGroundY, this._targetL);
    const dropR = computeLegDropAndTarget(bones.thigh_r, bones.calf_r, bones.foot_r, rightGroundY, this._targetR);
    const drop = Math.max(dropL, dropR);

    if (drop > 1e-4) {
      this._pelvisDropVec.set(0, -drop * w, 0);
      if (root) this._pelvisDropVec.applyQuaternion(this._qRootWorld);
      if (bones.pelvis.parent) {
        bones.pelvis.parent.updateWorldMatrix(true, false);
        this._mat4.copy(bones.pelvis.parent.matrixWorld).invert();
        this._mat4.elements[12] = 0;
        this._mat4.elements[13] = 0;
        this._mat4.elements[14] = 0;
        this._pelvisDropVec.applyMatrix4(this._mat4);
      }
      bones.pelvis.position.add(this._pelvisDropVec);
      bones.pelvis.updateMatrixWorld(true);
    }

    // Solve left & right legs in world space
    if (root) this._targetL.applyMatrix4(root.matrixWorld);
    this._poleWorld.set(0.035, 0, 1).applyQuaternion(this._qRootWorld);
    this.solveTwoBone(bones.thigh_l, bones.calf_l, bones.foot_l, this._targetL, this._poleWorld, w);

    if (root) this._targetR.applyMatrix4(root.matrixWorld);
    this._poleWorld.set(-0.035, 0, 1).applyQuaternion(this._qRootWorld);
    this.solveTwoBone(bones.thigh_r, bones.calf_r, bones.foot_r, this._targetR, this._poleWorld, w);

    // Apply ankle slope compensation tilt when walking on sloped terrain
    if (!hasStep && Math.abs(grade) > 1e-4) {
      const footTilt = -Math.atan(grade) * w;
      this._xAxis.set(1, 0, 0).applyQuaternion(this._qRootWorld).normalize();
      this._qDelta.setFromAxisAngle(this._xAxis, footTilt);

      const tiltFoot = (footBone) => {
        footBone.getWorldQuaternion(this._qTargetWorld);
        this._qTargetWorld.premultiply(this._qDelta).normalize();
        if (footBone.parent) {
          footBone.parent.getWorldQuaternion(this._qParentWorld);
          this._qParentInv.copy(this._qParentWorld).invert();
          footBone.quaternion.copy(this._qParentInv).multiply(this._qTargetWorld).normalize();
        } else {
          footBone.quaternion.copy(this._qTargetWorld);
        }
        footBone.updateMatrixWorld(true);
      };

      tiltFoot(bones.foot_l);
      tiltFoot(bones.foot_r);
    }

    return true;
  }
}
