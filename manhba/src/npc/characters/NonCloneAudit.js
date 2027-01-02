/**
 * NonCloneAudit
 * Isomorphic (Node + Browser) structural, anatomical, skeletal, and buffer-hash
 * verification ensuring the 4 Quy Than and Manh Ba V3 are 100% independent models.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256Hex(bytes) {
  const len = bytes.length;
  const bitLenHi = Math.floor((len * 8) / 0x100000000);
  const bitLenLo = (len * 8) >>> 0;
  const paddedLen = Math.ceil((len + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[len] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(paddedLen - 8, bitLenHi, false);
  dv.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = dv.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ ((~e) & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

function quantizeFloatArrayIntoBytes(arr, maxSamples = 6000) {
  const len = arr.length;
  const stride = Math.max(1, Math.floor(len / maxSamples));
  const out = [];
  for (let i = 0; i < len; i += stride) {
    const q = Math.round(arr[i] * 10000);
    out.push((q >> 24) & 0xff, (q >> 16) & 0xff, (q >> 8) & 0xff, q & 0xff);
  }
  return new Uint8Array(out);
}

export function computeCharacterSignature(root, label = 'character') {
  if (!root) {
    throw new Error(`computeCharacterSignature: root is required for ${label}`);
  }

  root.updateMatrixWorld(true);

  let vertexCount = 0;
  let triangleCount = 0;
  let meshDrawCalls = 0;
  const hashChunks = [];
  const boneMap = new Map();
  const morphNamesSet = new Set();

  root.traverse((node) => {
    if (node.isBone && node.name && !boneMap.has(node.name)) {
      boneMap.set(node.name, node);
    }
    if (node.skeleton && Array.isArray(node.skeleton.bones)) {
      for (const bone of node.skeleton.bones) {
        if (bone && bone.name && !boneMap.has(bone.name)) {
          boneMap.set(bone.name, bone);
        }
      }
    }
    if (node.morphTargetDictionary) {
      for (const key of Object.keys(node.morphTargetDictionary)) {
        morphNamesSet.add(key);
      }
    }
    if (node.isMesh && node.geometry) {
      meshDrawCalls += 1;
      const geo = node.geometry;
      const posAttr = geo.attributes && geo.attributes.position;
      const uvAttr = geo.attributes && geo.attributes.uv;
      if (posAttr) {
        vertexCount += posAttr.count;
        hashChunks.push(quantizeFloatArrayIntoBytes(posAttr.array));
      }
      if (uvAttr) {
        hashChunks.push(quantizeFloatArrayIntoBytes(uvAttr.array));
      }
      if (geo.index) {
        triangleCount += geo.index.count / 3;
      } else if (posAttr) {
        triangleCount += posAttr.count / 3;
      }
    }
  });

  const totalBytes = hashChunks.reduce((sum, c) => sum + c.length, 0) + 8;
  const merged = new Uint8Array(totalBytes);
  const dv = new DataView(merged.buffer);
  dv.setUint32(0, vertexCount, false);
  dv.setUint32(4, Math.round(triangleCount), false);
  let cursor = 8;
  for (const chunk of hashChunks) {
    merged.set(chunk, cursor);
    cursor += chunk.length;
  }
  const vertexHash = sha256Hex(merged);

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);

  const jointPositions = {};
  const sortedBoneNames = Array.from(boneMap.keys()).sort();
  const rootPos = new THREE.Vector3();
  if (boneMap.has('pelvis')) {
    boneMap.get('pelvis').getWorldPosition(rootPos);
  } else {
    root.getWorldPosition(rootPos);
  }

  const tmp = new THREE.Vector3();
  for (const name of sortedBoneNames) {
    boneMap.get(name).getWorldPosition(tmp);
    jointPositions[name] = [
      Number((tmp.x - rootPos.x).toFixed(4)),
      Number((tmp.y - rootPos.y).toFixed(4)),
      Number((tmp.z - rootPos.z).toFixed(4)),
    ];
  }

  let shoulderWidth = 0;
  if (jointPositions.upperarm_l && jointPositions.upperarm_r) {
    const l = jointPositions.upperarm_l;
    const r = jointPositions.upperarm_r;
    shoulderWidth = Math.hypot(l[0] - r[0], l[1] - r[1], l[2] - r[2]);
  }

  let neckLength = 0;
  if (jointPositions.head && jointPositions.neck_01) {
    const h = jointPositions.head;
    const n = jointPositions.neck_01;
    neckLength = Math.hypot(h[0] - n[0], h[1] - n[1], h[2] - n[2]);
  }

  return {
    label,
    vertexCount,
    triangleCount: Math.round(triangleCount),
    meshDrawCalls,
    boneCount: sortedBoneNames.length,
    boneNames: sortedBoneNames,
    morphCount: morphNamesSet.size,
    height: Number(size.y.toFixed(4)),
    width: Number(size.x.toFixed(4)),
    depth: Number(size.z.toFixed(4)),
    minY: Number(box.min.y.toFixed(4)),
    maxY: Number(box.max.y.toFixed(4)),
    shoulderWidth: Number(shoulderWidth.toFixed(4)),
    neckLength: Number(neckLength.toFixed(4)),
    vertexHash,
    jointPositions,
  };
}

export function compareCharactersNonClone(sceneOrSigA, sceneOrSigB, labelA = 'A', labelB = 'B') {
  const sigA = sceneOrSigA && sceneOrSigA.vertexHash
    ? sceneOrSigA
    : computeCharacterSignature(sceneOrSigA, labelA);
  const sigB = sceneOrSigB && sceneOrSigB.vertexHash
    ? sceneOrSigB
    : computeCharacterSignature(sceneOrSigB, labelB);

  const sharedBones = sigA.boneNames.filter((b) => sigB.jointPositions[b]);
  let sumSq = 0;
  for (const name of sharedBones) {
    const a = sigA.jointPositions[name];
    const b = sigB.jointPositions[name];
    const dx = a[0] - b[0];
    const dy = a[1] - b[1];
    const dz = a[2] - b[2];
    sumSq += dx * dx + dy * dy + dz * dz;
  }
  const jointL2Distance = sharedBones.length > 0 ? Math.sqrt(sumSq / sharedBones.length) : 0;

  const uniqueBonesA = sigA.boneNames.filter((b) => !sigB.jointPositions[b]);
  const uniqueBonesB = sigB.boneNames.filter((b) => !sigA.jointPositions[b]);
  const boneTopologyDiffers =
    sigA.boneCount !== sigB.boneCount || uniqueBonesA.length > 0 || uniqueBonesB.length > 0;

  const vertexCountDiffers = sigA.vertexCount !== sigB.vertexCount;
  const triangleCountDiffers = sigA.triangleCount !== sigB.triangleCount;
  const hashDiffers = sigA.vertexHash !== sigB.vertexHash;
  const poseDistanceOk = jointL2Distance > 0.08 || boneTopologyDiffers;

  const shoulderRatio =
    sigA.shoulderWidth > 0 && sigB.shoulderWidth > 0
      ? Math.max(sigA.shoulderWidth, sigB.shoulderWidth) / Math.min(sigA.shoulderWidth, sigB.shoulderWidth)
      : 1;

  const pass = Boolean(
    hashDiffers &&
    vertexCountDiffers &&
    triangleCountDiffers &&
    poseDistanceOk
  );

  return {
    pair: `${sigA.label} vs ${sigB.label}`,
    pass,
    hashDiffers,
    vertexCountDiffers,
    triangleCountDiffers,
    boneTopologyDiffers,
    jointL2Distance: Number(jointL2Distance.toFixed(4)),
    heightDiff: Number(Math.abs(sigA.height - sigB.height).toFixed(4)),
    shoulderRatio: Number(shoulderRatio.toFixed(4)),
    vertexDelta: Math.abs(sigA.vertexCount - sigB.vertexCount),
    triangleDelta: Math.abs(sigA.triangleCount - sigB.triangleCount),
    boneCountA: sigA.boneCount,
    boneCountB: sigB.boneCount,
    uniqueBonesA,
    uniqueBonesB,
  };
}

export function auditAllQuyThanNonClone(scenesOrSigsById) {
  const entries = scenesOrSigsById instanceof Map
    ? Array.from(scenesOrSigsById.entries())
    : Object.entries(scenesOrSigsById || {});

  const signatures = {};
  for (const [id, sceneOrSig] of entries) {
    signatures[id] = sceneOrSig && sceneOrSig.vertexHash
      ? sceneOrSig
      : computeCharacterSignature(sceneOrSig, id);
  }

  const ids = Object.keys(signatures);
  const pairs = [];
  let allPass = ids.length >= 2;

  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const result = compareCharactersNonClone(signatures[ids[i]], signatures[ids[j]]);
      if (
        (ids[i] === 'hei_wuchang' && ids[j] === 'bai_wuchang') ||
        (ids[i] === 'bai_wuchang' && ids[j] === 'hei_wuchang')
      ) {
        result.shoulderRatioOk = result.shoulderRatio >= 1.20;
        result.pass = result.pass && result.boneTopologyDiffers && result.shoulderRatioOk;
      }
      if (!result.pass) allPass = false;
      pairs.push(result);
    }
  }

  return {
    pass: allPass,
    checkedIds: ids,
    pairs,
    signatures,
    summary: allPass
      ? `PASS (${pairs.length} independent pairs verified)`
      : `FAIL (${pairs.filter((p) => !p.pass).length} pair(s) failed)`,
  };
}
