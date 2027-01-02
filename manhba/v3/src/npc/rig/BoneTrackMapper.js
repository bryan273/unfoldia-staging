/**
 * BoneTrackMapper
 * World-Space Conjugation Retargeter for 28/29/30-bone Tripo3D and V3 Hero rigs.
 * Ensures bind-pose invariance across 90/180-deg axis offsets and spine/neck collapses.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/npc/rig/BoneTrackMapper',
  phase: 'VS-M2',
  responsibility: 'Compile bind-pose-invariant AnimationClips across legacy Tripo3D and hero rigs',
});

export const STANDARD_V3_BONES = new Set([
  'root',
  'pelvis',
  'spine_01',
  'spine_02',
  'spine_03',
  'neck_01',
  'neck_02',
  'head',
  'jaw',
  'eye_l',
  'eye_r',
  'ear_animal_l_01',
  'ear_animal_l_02',
  'ear_animal_r_01',
  'ear_animal_r_02',
  'clavicle_l',
  'upperarm_l',
  'lowerarm_l',
  'hand_l',
  'socket_prop_l',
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
  'socket_prop_r',
  'thumb_01_r',
  'thumb_02_r',
  'index_01_r',
  'index_02_r',
  'fingers_grp_01_r',
  'fingers_grp_02_r',
  'thigh_l',
  'calf_l',
  'foot_l',
  'ball_l',
  'thigh_r',
  'calf_r',
  'foot_r',
  'ball_r',
]);

export const CANONICAL_V3_REST_POSE = Object.freeze({
  root: { parent: null, pos: [0, 0, 0], rot: [0, 0, 0, 1] },
  pelvis: { parent: 'root', pos: [0, 0.94, 0], rot: [0, 0, 0, 1] },
  spine_01: { parent: 'pelvis', pos: [0, 0.10, 0], rot: [0, 0, 0, 1] },
  spine_02: { parent: 'spine_01', pos: [0, 0.14, 0], rot: [0, 0, 0, 1] },
  spine_03: { parent: 'spine_02', pos: [0, 0.15, 0], rot: [0, 0, 0, 1] },
  neck_01: { parent: 'spine_03', pos: [0, 0.16, 0], rot: [0, 0, 0, 1] },
  neck_02: { parent: 'neck_01', pos: [0, 0.06, 0], rot: [0, 0, 0, 1] },
  head: { parent: 'neck_02', pos: [0, 0.07, 0], rot: [0, 0, 0, 1] },
  clavicle_l: { parent: 'spine_03', pos: [0.06, 0.12, 0], rot: [0, 0, 0, 1] },
  upperarm_l: { parent: 'clavicle_l', pos: [0.12, 0, 0], rot: [0, 0, 0, 1] },
  lowerarm_l: { parent: 'upperarm_l', pos: [0.18, -0.18, 0], rot: [0, 0, 0, 1] },
  hand_l: { parent: 'lowerarm_l', pos: [0.16, -0.16, 0], rot: [0, 0, 0, 1] },
  thumb_01_l: { parent: 'hand_l', pos: [0.02, -0.02, 0.03], rot: [0, 0, 0, 1] },
  thumb_02_l: { parent: 'thumb_01_l', pos: [0.015, -0.015, 0.02], rot: [0, 0, 0, 1] },
  index_01_l: { parent: 'hand_l', pos: [0.04, -0.04, 0.01], rot: [0, 0, 0, 1] },
  index_02_l: { parent: 'index_01_l', pos: [0.03, -0.03, 0], rot: [0, 0, 0, 1] },
  clavicle_r: { parent: 'spine_03', pos: [-0.06, 0.12, 0], rot: [0, 0, 0, 1] },
  upperarm_r: { parent: 'clavicle_r', pos: [-0.12, 0, 0], rot: [0, 0, 0, 1] },
  lowerarm_r: { parent: 'upperarm_r', pos: [-0.18, -0.18, 0], rot: [0, 0, 0, 1] },
  hand_r: { parent: 'lowerarm_r', pos: [-0.16, -0.16, 0], rot: [0, 0, 0, 1] },
  thumb_01_r: { parent: 'hand_r', pos: [-0.02, -0.02, 0.03], rot: [0, 0, 0, 1] },
  thumb_02_r: { parent: 'thumb_01_r', pos: [-0.015, -0.015, 0.02], rot: [0, 0, 0, 1] },
  index_01_r: { parent: 'hand_r', pos: [-0.04, -0.04, 0.01], rot: [0, 0, 0, 1] },
  index_02_r: { parent: 'index_01_r', pos: [-0.03, -0.03, 0], rot: [0, 0, 0, 1] },
  thigh_l: { parent: 'pelvis', pos: [0.095, -0.06, 0], rot: [0, 0, 0, 1] },
  calf_l: { parent: 'thigh_l', pos: [0, -0.42, 0], rot: [0, 0, 0, 1] },
  foot_l: { parent: 'calf_l', pos: [0, -0.41, 0], rot: [0, 0, 0, 1] },
  ball_l: { parent: 'foot_l', pos: [0, -0.05, 0.12], rot: [0, 0, 0, 1] },
  thigh_r: { parent: 'pelvis', pos: [-0.095, -0.06, 0], rot: [0, 0, 0, 1] },
  calf_r: { parent: 'thigh_r', pos: [0, -0.42, 0], rot: [0, 0, 0, 1] },
  foot_r: { parent: 'calf_r', pos: [0, -0.41, 0], rot: [0, 0, 0, 1] },
  ball_r: { parent: 'foot_r', pos: [0, -0.05, 0.12], rot: [0, 0, 0, 1] },
});

export const SPINE_FALLBACK_MAP = Object.freeze({
  spine_03: Object.freeze(['spine_03', 'spine_02', 'spine_01', 'pelvis']),
  spine_02: Object.freeze(['spine_02', 'spine_03', 'spine_01', 'pelvis']),
  spine_01: Object.freeze(['spine_01', 'spine_02', 'spine_03', 'pelvis']),
  neck_02: Object.freeze(['neck_02', 'neck_01', 'spine_03', 'spine_02', 'spine_01']),
  neck_01: Object.freeze(['neck_01', 'neck_02', 'spine_03', 'spine_02', 'spine_01']),
  head: Object.freeze(['head', 'neck_02', 'neck_01', 'spine_03']),
});

const LIMB_PRIMARY_CHILD = Object.freeze({
  upperarm_l: 'lowerarm_l',
  lowerarm_l: 'hand_l',
  upperarm_r: 'lowerarm_r',
  lowerarm_r: 'hand_r',
  thigh_l: 'calf_l',
  calf_l: 'foot_l',
  thigh_r: 'calf_r',
  calf_r: 'foot_r',
});

const UP_AXIS = new THREE.Vector3(0, 1, 0);
const IDENTITY_QUAT = new THREE.Quaternion();

function isRecognizedBone(node) {
  if (!node) return false;
  return node.isBone === true || STANDARD_V3_BONES.has(node.name);
}

function collectBones(root) {
  const bonesByName = Object.create(null);
  const orderedBones = [];
  if (!root || typeof root.traverse !== 'function') {
    return { bonesByName, orderedBones };
  }
  root.traverse((node) => {
    if (isRecognizedBone(node) && node.name && !bonesByName[node.name]) {
      bonesByName[node.name] = node;
      orderedBones.push(node);
    }
  });
  return { bonesByName, orderedBones };
}

function findNearestBoneAncestor(node, bonesByName) {
  let curr = node ? node.parent : null;
  while (curr) {
    if (curr.name && bonesByName[curr.name] === curr) {
      return curr;
    }
    curr = curr.parent;
  }
  return null;
}

function quantizeQuat(q) {
  let qx = q.x;
  let qy = q.y;
  let qz = q.z;
  let qw = q.w;
  if (qw < 0) {
    qx = -qx;
    qy = -qy;
    qz = -qz;
    qw = -qw;
  }
  return [
    Math.round(qx * 1000),
    Math.round(qy * 1000),
    Math.round(qz * 1000),
    Math.round(qw * 1000),
  ].join(',');
}

function computeBoneWorldBounds(root, orderedBones) {
  const box = new THREE.Box3();
  let hasMesh = false;
  root.traverse((node) => {
    if (node.isMesh || node.isSkinnedMesh) hasMesh = true;
  });
  if (hasMesh) {
    box.setFromObject(root, true);
  }
  if (box.isEmpty() || !Number.isFinite(box.min.y) || box.max.y - box.min.y < 1e-4) {
    const tmp = new THREE.Vector3();
    box.makeEmpty();
    for (let i = 0; i < orderedBones.length; i++) {
      orderedBones[i].getWorldPosition(tmp);
      box.expandByPoint(tmp);
    }
  }
  return box;
}

/**
 * Deep-clone a GLTF scene containing SkinnedMesh instances, remapping skeletons
 * and sharing geometries/materials safely.
 */
export function cloneSkinnedHierarchy(sourceScene) {
  if (!sourceScene) {
    throw new Error('cloneSkinnedHierarchy: sourceScene is required');
  }
  const cloned = sourceScene.clone(true);
  const nodeMap = new Map();

  function pairNodes(srcNode, dstNode) {
    nodeMap.set(srcNode, dstNode);
    const srcChildren = srcNode.children || [];
    const dstChildren = dstNode.children || [];
    for (let i = 0; i < srcChildren.length; i++) {
      if (dstChildren[i]) {
        pairNodes(srcChildren[i], dstChildren[i]);
      }
    }
  }

  pairNodes(sourceScene, cloned);

  for (const [srcNode, dstNode] of nodeMap) {
    if (srcNode.isSkinnedMesh) {
      if (srcNode.skeleton) {
        const clonedSkeleton = srcNode.skeleton.clone();
        clonedSkeleton.bones = srcNode.skeleton.bones.map((bone) => nodeMap.get(bone) || bone);
        dstNode.skeleton = clonedSkeleton;
        dstNode.bind(clonedSkeleton, srcNode.bindMatrix);
      }
      dstNode.frustumCulled = false;
    }
  }

  return cloned;
}

/**
 * Wrap and normalize a character scene so it faces +Z (+X left, +Y up),
 * stands at targetHeight meters with box.min.y === 0 and pelvis XZ on (0, 0).
 */
export function normalizeCharacterRig(root, options = {}) {
  const { targetHeight = 1.68, preserveScale = false } = options;
  if (!root) {
    throw new Error('normalizeCharacterRig: root is required');
  }

  let characterRoot = root;
  let modelPivot = null;

  if (root.userData && root.userData.isNormalizedCharacterRoot && root.userData.modelPivot) {
    characterRoot = root;
    modelPivot = root.userData.modelPivot;
  } else {
    characterRoot = new THREE.Group();
    characterRoot.name = `${root.name || 'Character'}_Root`;
    modelPivot = new THREE.Group();
    modelPivot.name = 'ModelPivot';
    modelPivot.add(root);
    characterRoot.add(modelPivot);
    characterRoot.userData.isNormalizedCharacterRoot = true;
    characterRoot.userData.modelPivot = modelPivot;
  }

  modelPivot.position.set(0, 0, 0);
  modelPivot.rotation.set(0, 0, 0);
  modelPivot.scale.setScalar(1);
  characterRoot.updateMatrixWorld(true);

  const { bonesByName, orderedBones } = collectBones(modelPivot);
  const ul = bonesByName.upperarm_l;
  const ur = bonesByName.upperarm_r;
  if (ul && ur) {
    const pL = ul.getWorldPosition(new THREE.Vector3());
    const pR = ur.getWorldPosition(new THREE.Vector3());
    const front = pL.sub(pR);
    if (front.lengthSq() > 1e-8) {
      modelPivot.rotation.y = Math.atan2(front.z, front.x);
      characterRoot.updateMatrixWorld(true);
    }
  }

  const rawBox = computeBoneWorldBounds(modelPivot, orderedBones);
  const rawHeight = Math.max(0.01, rawBox.max.y - rawBox.min.y);
  const scaleFactor = preserveScale ? 1.0 : targetHeight / rawHeight;
  modelPivot.scale.setScalar(scaleFactor);
  characterRoot.updateMatrixWorld(true);

  const scaledBox = computeBoneWorldBounds(modelPivot, orderedBones);
  const pelvisNode = bonesByName.pelvis || bonesByName.root || null;
  let pelvisX = 0;
  let pelvisZ = 0;
  if (pelvisNode) {
    const pelvisWorld = pelvisNode.getWorldPosition(new THREE.Vector3());
    pelvisX = pelvisWorld.x;
    pelvisZ = pelvisWorld.z;
  } else {
    const center = scaledBox.getCenter(new THREE.Vector3());
    pelvisX = center.x;
    pelvisZ = center.z;
  }

  modelPivot.position.set(-pelvisX, -scaledBox.min.y, -pelvisZ);

  modelPivot.traverse((node) => {
    if (node.isSkinnedMesh) {
      node.frustumCulled = false;
    }
  });

  characterRoot.updateMatrixWorld(true);
  return characterRoot;
}

export function buildCanonicalSourceRig() {
  const rigRoot = new THREE.Group();
  rigRoot.name = 'CanonicalV3SourceRig';
  rigRoot.userData.isNormalizedCharacterRoot = true;
  const bones = Object.create(null);

  for (const [name, def] of Object.entries(CANONICAL_V3_REST_POSE)) {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.set(def.pos[0], def.pos[1], def.pos[2]);
    bone.quaternion.set(def.rot[0], def.rot[1], def.rot[2], def.rot[3]);
    bones[name] = bone;
  }

  for (const [name, def] of Object.entries(CANONICAL_V3_REST_POSE)) {
    const bone = bones[name];
    if (def.parent && bones[def.parent]) {
      bones[def.parent].add(bone);
    } else {
      rigRoot.add(bone);
    }
  }

  rigRoot.updateMatrixWorld(true);
  return rigRoot;
}

function parseTrackBinding(trackName) {
  const dotIdx = trackName.lastIndexOf('.');
  if (dotIdx <= 0) return null;
  return {
    nodeName: trackName.slice(0, dotIdx),
    property: trackName.slice(dotIdx + 1),
  };
}

function collectKeyTimes(clip) {
  const raw = [];
  for (let i = 0; i < clip.tracks.length; i++) {
    const times = clip.tracks[i].times;
    for (let j = 0; j < times.length; j++) {
      raw.push(times[j]);
    }
  }
  if (raw.length === 0) return [0];
  raw.sort((a, b) => a - b);
  const unique = [raw[0]];
  for (let i = 1; i < raw.length; i++) {
    if (raw[i] - unique[unique.length - 1] > 1e-5) {
      unique.push(raw[i]);
    }
  }
  return unique;
}

export class BoneTrackMapper {
  constructor({ sourceRig = null } = {}) {
    this.compiledClipCache = new Map();
    this.sourceRig = sourceRig || buildCanonicalSourceRig();
    this.defaultSourceProfile = this.extractRigProfile(this.sourceRig);
  }

  clearCache() {
    this.compiledClipCache.clear();
  }

  extractRigProfile(root) {
    if (!root) {
      throw new Error('extractRigProfile: root is required');
    }

    root.updateMatrixWorld(true);
    const { bonesByName, orderedBones } = collectBones(root);

    const rootInvMat = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const rootWorldQuatInv = root.getWorldQuaternion(new THREE.Quaternion()).invert();

    // Determine alignment yaw so extraction always runs in +Z forward, +X left, +Y up space
    let alignYaw = 0;
    const ul = bonesByName.upperarm_l;
    const ur = bonesByName.upperarm_r;
    if (!root.userData?.isNormalizedCharacterRoot && ul && ur) {
      const pL = ul.getWorldPosition(new THREE.Vector3()).applyMatrix4(rootInvMat);
      const pR = ur.getWorldPosition(new THREE.Vector3()).applyMatrix4(rootInvMat);
      const front = pL.sub(pR);
      if (front.lengthSq() > 1e-8) {
        alignYaw = Math.atan2(front.z, front.x);
      }
    }

    const alignQuat = new THREE.Quaternion().setFromAxisAngle(UP_AXIS, alignYaw);
    const alignMat = new THREE.Matrix4().makeRotationFromQuaternion(alignQuat);
    const charTransform = new THREE.Matrix4().multiplyMatrices(alignMat, rootInvMat);

    // Measure height scale normalization if root is an unnormalized GLB
    let charScale = 1.0;
    let minCharY = 0;
    if (!root.userData?.isNormalizedCharacterRoot) {
      const tmpBox = computeBoneWorldBounds(root, orderedBones);
      if (!tmpBox.isEmpty()) {
        const minPt = new THREE.Vector3(0, tmpBox.min.y, 0).applyMatrix4(rootInvMat);
        const maxPt = new THREE.Vector3(0, tmpBox.max.y, 0).applyMatrix4(rootInvMat);
        const span = Math.abs(maxPt.y - minPt.y);
        const hasMesh = (() => {
          let found = false;
          root.traverse((n) => {
            if (n.isMesh || n.isSkinnedMesh) found = true;
          });
          return found;
        })();
        if (hasMesh && span > 0.05 && Math.abs(minPt.y) > 0.05) {
          charScale = 1.68 / span;
          minCharY = minPt.y;
        } else {
          minCharY = Math.min(0, minPt.y);
        }
      }
    }

    const restLocal = Object.create(null);
    const restWorld = Object.create(null);
    const restPosChar = Object.create(null);
    const parentByName = Object.create(null);
    const parentCharWorldQuat = Object.create(null);
    const parentCharLinearInv = Object.create(null);
    const limbComp = Object.create(null);

    const tmpWorldPos = new THREE.Vector3();
    const tmpWorldQuat = new THREE.Quaternion();
    const tmpParentQuat = new THREE.Quaternion();
    const tmpMat = new THREE.Matrix4();

    for (let i = 0; i < orderedBones.length; i++) {
      const bone = orderedBones[i];
      const name = bone.name;
      const parentBone = findNearestBoneAncestor(bone, bonesByName);
      parentByName[name] = parentBone ? parentBone.name : null;

      restLocal[name] = bone.quaternion.clone().normalize();

      bone.getWorldQuaternion(tmpWorldQuat);
      const charWorldQ = new THREE.Quaternion()
        .copy(alignQuat)
        .multiply(rootWorldQuatInv)
        .multiply(tmpWorldQuat)
        .normalize();
      restWorld[name] = charWorldQ;

      bone.getWorldPosition(tmpWorldPos);
      tmpWorldPos.applyMatrix4(charTransform);
      restPosChar[name] = tmpWorldPos.clone();

      if (bone.parent) {
        bone.parent.getWorldQuaternion(tmpParentQuat);
        parentCharWorldQuat[name] = new THREE.Quaternion()
          .copy(alignQuat)
          .multiply(rootWorldQuatInv)
          .multiply(tmpParentQuat)
          .normalize();
        tmpMat.multiplyMatrices(charTransform, bone.parent.matrixWorld);
        // Strip translation so linear transform maps local displacements <-> char-space displacements
        const e = tmpMat.elements;
        e[12] = 0;
        e[13] = 0;
        e[14] = 0;
        parentCharLinearInv[name] = tmpMat.clone().invert();
      } else {
        parentCharWorldQuat[name] = alignQuat.clone();
        parentCharLinearInv[name] = new THREE.Matrix4().identity();
      }
    }

    // Compute limb rest unit directions d_k = normalize(pos(child) - pos(bone)) in character space
    for (const [limbName, childName] of Object.entries(LIMB_PRIMARY_CHILD)) {
      if (restPosChar[limbName] && restPosChar[childName]) {
        const dir = new THREE.Vector3().subVectors(restPosChar[childName], restPosChar[limbName]);
        if (dir.lengthSq() > 1e-10) {
          limbComp[limbName] = dir.normalize();
        }
      }
    }

    // Compute pelvisHeight in normalized meters
    let pelvisHeight = 0.94;
    if (bonesByName.pelvis) {
      const pelRawY = bonesByName.pelvis.getWorldPosition(tmpWorldPos).applyMatrix4(rootInvMat).y;
      if (root.userData?.isNormalizedCharacterRoot) {
        pelvisHeight = Math.max(0.1, pelRawY);
      } else {
        pelvisHeight = Math.max(0.1, (pelRawY - minCharY) * charScale);
      }
    }

    const sortedNames = Object.keys(bonesByName).sort();
    const sigParts = [`h=${Math.round(pelvisHeight * 1000)}`];
    for (let i = 0; i < sortedNames.length; i++) {
      const bn = sortedNames[i];
      sigParts.push(`${bn}:${quantizeQuat(restWorld[bn])}`);
    }
    const signature = sigParts.join('|');

    return {
      signature,
      bonesByName,
      orderedBones,
      restLocal,
      restWorld,
      restPosChar,
      parentByName,
      parentCharWorldQuat,
      parentCharLinearInv,
      limbComp,
      pelvisHeight,
      boneCount: orderedBones.length,
    };
  }

  _resolveAnatomicalSource(dstBoneName, dstProfile, srcProfile) {
    const srcBones = srcProfile.bonesByName;
    const dstBones = dstProfile.bonesByName;

    // Explicit spine / neck collapse rules for 28 / 29 / 30-bone variants
    if (dstBoneName === 'spine_01') {
      if (!dstBones.spine_02 && !dstBones.spine_03) {
        // 28-bone minimal (Case26): spine_01 carries full upper-torso rotation
        if (srcBones.spine_03) return 'spine_03';
        if (srcBones.spine_02) return 'spine_02';
      }
      if (srcBones.spine_01) return 'spine_01';
    }

    if (dstBoneName === 'spine_02') {
      if (!dstBones.spine_03) {
        // 29-bone YenChi / 30-bone C variant: spine_02 receives spine_03 chest rotation
        if (srcBones.spine_03) return 'spine_03';
      }
      if (srcBones.spine_02) return 'spine_02';
    }

    if (dstBoneName === 'neck_02') {
      // Map neck_02 -> neck_02 when src has neck_02, else fall back to neck_01
      if (srcBones.neck_02) return 'neck_02';
      if (srcBones.neck_01) return 'neck_01';
    }

    if (srcBones[dstBoneName]) {
      return dstBoneName;
    }

    const fallbacks = SPINE_FALLBACK_MAP[dstBoneName];
    if (fallbacks) {
      for (let i = 0; i < fallbacks.length; i++) {
        if (srcBones[fallbacks[i]]) return fallbacks[i];
      }
    }

    return null;
  }

  _evaluateSourceFK(clip, srcProfile, times) {
    const quatInterpolants = Object.create(null);
    let pelvisPosInterpolant = null;

    for (let i = 0; i < clip.tracks.length; i++) {
      const track = clip.tracks[i];
      const parsed = parseTrackBinding(track.name);
      if (!parsed) continue;
      if (parsed.property === 'quaternion' && srcProfile.bonesByName[parsed.nodeName]) {
        quatInterpolants[parsed.nodeName] = track.createInterpolant();
      } else if (parsed.property === 'position' && parsed.nodeName === 'pelvis') {
        pelvisPosInterpolant = track.createInterpolant();
      }
    }

    const srcOrder = srcProfile.orderedBones;
    const sampleCount = times.length;
    const deltasByBone = Object.create(null);
    for (let i = 0; i < srcOrder.length; i++) {
      deltasByBone[srcOrder[i].name] = new Array(sampleCount);
    }

    const pelvisPosChars = pelvisPosInterpolant ? new Array(sampleCount) : null;
    const tmpLocalQ = new THREE.Quaternion();
    const tmpWorldByName = Object.create(null);
    const tmpInvRest = new THREE.Quaternion();
    const tmpPos = new THREE.Vector3();

    // Precompute source pelvis parent linear matrix to convert pelvis local pos -> char pos
    let pelvisParentMat = null;
    if (pelvisPosInterpolant && srcProfile.bonesByName.pelvis) {
      const inv = srcProfile.parentCharLinearInv.pelvis;
      pelvisParentMat = inv ? inv.clone().invert() : new THREE.Matrix4().identity();
    }
    const pelvisRestLocalPos = srcProfile.bonesByName.pelvis
      ? srcProfile.bonesByName.pelvis.position.clone()
      : new THREE.Vector3(0, srcProfile.pelvisHeight, 0);

    for (let m = 0; m < sampleCount; m++) {
      const t = times[m];
      for (let i = 0; i < srcOrder.length; i++) {
        const name = srcOrder[i].name;
        const interp = quatInterpolants[name];
        if (interp) {
          const res = interp.evaluate(t);
          tmpLocalQ.set(res[0], res[1], res[2], res[3]).normalize();
        } else {
          tmpLocalQ.copy(srcProfile.restLocal[name]);
        }

        const pName = srcProfile.parentByName[name];
        const parentW = pName && tmpWorldByName[pName]
          ? tmpWorldByName[pName]
          : srcProfile.parentCharWorldQuat[name];
        const worldQ = parentW.clone().multiply(tmpLocalQ).normalize();
        tmpWorldByName[name] = worldQ;

        tmpInvRest.copy(srcProfile.restWorld[name]).invert();
        deltasByBone[name][m] = worldQ.clone().multiply(tmpInvRest).normalize();
      }

      if (pelvisPosInterpolant) {
        const res = pelvisPosInterpolant.evaluate(t);
        tmpPos.set(res[0], res[1], res[2]).sub(pelvisRestLocalPos);
        if (pelvisParentMat) {
          tmpPos.applyMatrix4(pelvisParentMat);
        }
        pelvisPosChars[m] = tmpPos.clone();
      }
    }

    return {
      deltasByBone,
      pelvisPosChars,
      animatedSourceBones: new Set(Object.keys(quatInterpolants)),
    };
  }

  retargetClip(clip, targetProfileOrRoot, { sourceClipRig = null, cacheKey = null } = {}) {
    if (!clip) {
      throw new Error('retargetClip: clip is required');
    }

    const dstProfile = targetProfileOrRoot && targetProfileOrRoot.bonesByName
      ? targetProfileOrRoot
      : this.extractRigProfile(targetProfileOrRoot);

    const srcProfile = sourceClipRig
      ? this.extractRigProfile(sourceClipRig)
      : this.defaultSourceProfile;

    const clipKey = cacheKey || clip.name || 'unnamed_clip';
    const fullCacheKey = `${dstProfile.signature}:${srcProfile.signature}:${clipKey}`;
    if (this.compiledClipCache.has(fullCacheKey)) {
      return this.compiledClipCache.get(fullCacheKey);
    }

    const times = collectKeyTimes(clip);
    const { deltasByBone, pelvisPosChars, animatedSourceBones } = this._evaluateSourceFK(
      clip,
      srcProfile,
      times
    );

    const timesArr = new Float32Array(times);
    const tracks = [];
    const dstDeltaAtM = Object.create(null);
    const dstOrder = dstProfile.orderedBones;

    for (let i = 0; i < dstOrder.length; i++) {
      dstDeltaAtM[dstOrder[i].name] = new Array(times.length);
    }

    const tmpP = new THREE.Quaternion();
    const tmpParentDeltaInv = new THREE.Quaternion();
    const tmpJInv = new THREE.Quaternion();
    const tmpQ = new THREE.Quaternion();

    for (let i = 0; i < dstOrder.length; i++) {
      const dstName = dstOrder[i].name;
      const srcName = this._resolveAnatomicalSource(dstName, dstProfile, srcProfile);
      const pName = dstProfile.parentByName[dstName];

      // Compute P_dst,k = quatFromUnitVectors(d_src,k, d_dst,k)^-1 for primary limb bones
      tmpP.identity();
      let hasLimbOffset = false;
      if (
        LIMB_PRIMARY_CHILD[dstName] &&
        srcName &&
        srcProfile.limbComp[srcName] &&
        dstProfile.limbComp[dstName]
      ) {
        tmpP.setFromUnitVectors(srcProfile.limbComp[srcName], dstProfile.limbComp[dstName]).invert();
        hasLimbOffset = 1 - Math.abs(tmpP.dot(IDENTITY_QUAT)) > 1e-6;
      }

      const srcDeltas = srcName ? deltasByBone[srcName] : null;
      const parentDeltas = pName ? dstDeltaAtM[pName] : null;

      for (let m = 0; m < times.length; m++) {
        if (srcDeltas && srcDeltas[m]) {
          dstDeltaAtM[dstName][m] = srcDeltas[m].clone().multiply(tmpP).normalize();
        } else if (parentDeltas && parentDeltas[m]) {
          dstDeltaAtM[dstName][m] = parentDeltas[m].clone();
        } else {
          dstDeltaAtM[dstName][m] = new THREE.Quaternion();
        }
      }

      // Skip emitting tracks for unmapped non-standard bones (e.g. headsub_a_01) or untouched leaf fingers
      if (!srcName) continue;
      const isFinger =
        dstName.startsWith('thumb_') ||
        dstName.startsWith('index_') ||
        dstName.startsWith('fingers_grp_');
      if (isFinger && !animatedSourceBones.has(srcName)) continue;
      if (!animatedSourceBones.has(srcName) && !hasLimbOffset && !pName) continue;

      const values = new Float32Array(times.length * 4);
      const L_k = dstProfile.restLocal[dstName];
      const J_k = dstProfile.restWorld[dstName];
      tmpJInv.copy(J_k).invert();

      for (let m = 0; m < times.length; m++) {
        const dW_k = dstDeltaAtM[dstName][m];
        if (parentDeltas && parentDeltas[m]) {
          tmpParentDeltaInv.copy(parentDeltas[m]).invert();
        } else {
          tmpParentDeltaInv.identity();
        }
        // q_dst,k = L_dst,k * J_dst,k^-1 * (dW_dst,p'(k)^-1 * dW_dst,k) * J_dst,k
        tmpQ
          .copy(L_k)
          .multiply(tmpJInv)
          .multiply(tmpParentDeltaInv)
          .multiply(dW_k)
          .multiply(J_k)
          .normalize();

        // Keep quaternion hemisphere continuous across keyframes for clean SLERP
        if (m > 0) {
          const prevOff = (m - 1) * 4;
          const dot =
            tmpQ.x * values[prevOff] +
            tmpQ.y * values[prevOff + 1] +
            tmpQ.z * values[prevOff + 2] +
            tmpQ.w * values[prevOff + 3];
          if (dot < 0) {
            tmpQ.set(-tmpQ.x, -tmpQ.y, -tmpQ.z, -tmpQ.w);
          }
        }

        const off = m * 4;
        values[off] = tmpQ.x;
        values[off + 1] = tmpQ.y;
        values[off + 2] = tmpQ.z;
        values[off + 3] = tmpQ.w;
      }

      tracks.push(new THREE.QuaternionKeyframeTrack(`${dstName}.quaternion`, timesArr, values));
    }

    // Scaled pelvis.position track only (strip .position tracks from child bones)
    if (pelvisPosChars && dstProfile.bonesByName.pelvis) {
      const pelvisBone = dstProfile.bonesByName.pelvis;
      const pelvisRestLocalPos = pelvisBone.position.clone();
      const parentLinInv = dstProfile.parentCharLinearInv.pelvis;
      const heightRatio = dstProfile.pelvisHeight / Math.max(0.01, srcProfile.pelvisHeight);
      const posValues = new Float32Array(times.length * 3);
      const tmpDisp = new THREE.Vector3();

      for (let m = 0; m < times.length; m++) {
        tmpDisp.copy(pelvisPosChars[m]).multiplyScalar(heightRatio);
        if (parentLinInv) {
          tmpDisp.applyMatrix4(parentLinInv);
        }
        tmpDisp.add(pelvisRestLocalPos);
        const off = m * 3;
        posValues[off] = tmpDisp.x;
        posValues[off + 1] = tmpDisp.y;
        posValues[off + 2] = tmpDisp.z;
      }

      tracks.push(new THREE.VectorKeyframeTrack('pelvis.position', timesArr, posValues));
    }

    const compiled = new THREE.AnimationClip(clip.name, clip.duration, tracks);
    this.compiledClipCache.set(fullCacheKey, compiled);
    return compiled;
  }

  retargetClips(clipsMapOrArray, targetProfileOrRoot, opts = {}) {
    const out = new Map();
    if (!clipsMapOrArray) return out;

    const dstProfile = targetProfileOrRoot && targetProfileOrRoot.bonesByName
      ? targetProfileOrRoot
      : this.extractRigProfile(targetProfileOrRoot);

    if (clipsMapOrArray instanceof Map) {
      for (const [name, clip] of clipsMapOrArray.entries()) {
        out.set(name, this.retargetClip(clip, dstProfile, { ...opts, cacheKey: name }));
      }
    } else if (Array.isArray(clipsMapOrArray)) {
      for (let i = 0; i < clipsMapOrArray.length; i++) {
        const clip = clipsMapOrArray[i];
        if (!clip) continue;
        const name = clip.name || `clip_${i}`;
        out.set(name, this.retargetClip(clip, dstProfile, { ...opts, cacheKey: name }));
      }
    } else if (typeof clipsMapOrArray === 'object') {
      for (const [name, clip] of Object.entries(clipsMapOrArray)) {
        if (!clip) continue;
        out.set(name, this.retargetClip(clip, dstProfile, { ...opts, cacheKey: name }));
      }
    }

    return out;
  }

  verifyZeroTwist(retargetedClip, sourceClip, targetRoot, sampleTimes = null, sourceClipRig = null) {
    if (!retargetedClip || !sourceClip || !targetRoot) {
      return { maxAngleErrorDeg: Infinity, passed: false };
    }

    const dstProfile = targetRoot.bonesByName
      ? targetRoot
      : this.extractRigProfile(targetRoot);
    const srcProfile = sourceClipRig
      ? this.extractRigProfile(sourceClipRig)
      : this.defaultSourceProfile;

    const times = Array.isArray(sampleTimes) && sampleTimes.length > 0
      ? sampleTimes
      : collectKeyTimes(sourceClip);

    const { deltasByBone: srcDeltas } = this._evaluateSourceFK(sourceClip, srcProfile, times);

    const dstInterp = Object.create(null);
    for (let i = 0; i < retargetedClip.tracks.length; i++) {
      const track = retargetedClip.tracks[i];
      const parsed = parseTrackBinding(track.name);
      if (parsed && parsed.property === 'quaternion' && dstProfile.bonesByName[parsed.nodeName]) {
        dstInterp[parsed.nodeName] = track.createInterpolant();
      }
    }

    let maxAngleErrorDeg = 0;
    const dstOrder = dstProfile.orderedBones;
    const tmpLocalQ = new THREE.Quaternion();
    const tmpWorldByName = Object.create(null);
    const tmpInvRest = new THREE.Quaternion();
    const tmpP = new THREE.Quaternion();
    const tmpExpected = new THREE.Quaternion();

    for (let m = 0; m < times.length; m++) {
      const t = times[m];
      for (let i = 0; i < dstOrder.length; i++) {
        const dstName = dstOrder[i].name;
        const interp = dstInterp[dstName];
        if (interp) {
          const res = interp.evaluate(t);
          tmpLocalQ.set(res[0], res[1], res[2], res[3]).normalize();
        } else {
          tmpLocalQ.copy(dstProfile.restLocal[dstName]);
        }

        const pName = dstProfile.parentByName[dstName];
        const parentW = pName && tmpWorldByName[pName]
          ? tmpWorldByName[pName]
          : dstProfile.parentCharWorldQuat[dstName];
        const worldQ = parentW.clone().multiply(tmpLocalQ).normalize();
        tmpWorldByName[dstName] = worldQ;

        const srcName = this._resolveAnatomicalSource(dstName, dstProfile, srcProfile);
        if (!srcName || !dstInterp[dstName]) continue;

        tmpInvRest.copy(dstProfile.restWorld[dstName]).invert();
        const actualDelta = worldQ.clone().multiply(tmpInvRest).normalize();

        tmpP.identity();
        if (
          LIMB_PRIMARY_CHILD[dstName] &&
          srcProfile.limbComp[srcName] &&
          dstProfile.limbComp[dstName]
        ) {
          tmpP.setFromUnitVectors(srcProfile.limbComp[srcName], dstProfile.limbComp[dstName]).invert();
        }

        tmpExpected.copy(srcDeltas[srcName][m]).multiply(tmpP).normalize();
        const dot = Math.min(1, Math.abs(actualDelta.dot(tmpExpected)));
        const angleDeg = (2 * Math.acos(dot) * 180) / Math.PI;
        if (angleDeg > maxAngleErrorDeg) {
          maxAngleErrorDeg = angleDeg;
        }
      }
    }

    return {
      maxAngleErrorDeg,
      passed: maxAngleErrorDeg < 0.05,
    };
  }
}
