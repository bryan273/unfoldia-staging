import * as THREE from '../../vendor/three/three.module.min.js';

const TARGET_FADE_OPACITY = 0.22;
const FADE_SPEED = 12.0;
const CHEST_OFFSET_Y = 1.15;
const RESTORE_EPSILON = 0.005;
const MOVE_SKIP_THRESHOLD_SQ = 0.02 * 0.02;

function hasFadeTag(object) {
  let curr = object;
  while (curr) {
    if (curr.userData && curr.userData.fadesOnOcclude === true) {
      return true;
    }
    curr = curr.parent;
  }
  return false;
}

export function isEffectivelyVisible(object) {
  let curr = object;
  while (curr) {
    if (curr.visible === false) return false;
    curr = curr.parent;
  }
  return true;
}

function getLocalBoundingBox(mesh) {
  if (mesh.isInstancedMesh) {
    if (!mesh.boundingBox) {
      mesh.computeBoundingBox();
    }
    return mesh.boundingBox;
  }
  const geom = mesh.geometry;
  if (!geom) return null;
  if (!geom.boundingBox) {
    geom.computeBoundingBox();
  }
  return geom.boundingBox;
}

export function syncEntryWorldBox(entry) {
  const te = entry.mesh.matrixWorld.elements;
  const ce = entry.matElements;
  if (
    !entry.dirty &&
    ce[12] === te[12] && ce[13] === te[13] && ce[14] === te[14] &&
    ce[0] === te[0] && ce[5] === te[5] && ce[10] === te[10] &&
    ce[1] === te[1] && ce[2] === te[2] && ce[4] === te[4] &&
    ce[6] === te[6] && ce[8] === te[8] && ce[9] === te[9] &&
    ce[3] === te[3] && ce[7] === te[7] && ce[11] === te[11] && ce[15] === te[15]
  ) {
    return entry.hasBox;
  }
  ce.set(te);
  const localBox = getLocalBoundingBox(entry.mesh);
  if (localBox && !localBox.isEmpty()) {
    entry.worldBox.copy(localBox).applyMatrix4(entry.mesh.matrixWorld);
    entry.hasBox = true;
  } else {
    entry.hasBox = false;
  }
  entry.dirty = false;
  return entry.hasBox;
}

export function didEntryMatrixChange(entry) {
  const te = entry.mesh.matrixWorld.elements;
  const ce = entry.matElements;
  return (
    entry.dirty ||
    ce[12] !== te[12] || ce[13] !== te[13] || ce[14] !== te[14] ||
    ce[0] !== te[0] || ce[5] !== te[5] || ce[10] !== te[10] ||
    ce[1] !== te[1] || ce[2] !== te[2] || ce[4] !== te[4] ||
    ce[6] !== te[6] || ce[8] !== te[8] || ce[9] !== te[9] ||
    ce[3] !== te[3] || ce[7] !== te[7] || ce[11] !== te[11] || ce[15] !== te[15]
  );
}

/**
 * Caches flattened leaf Mesh entries with world-space Box3 bounds so 60 Hz raycasters
 * never recursively traverse Groups or test out-of-ray triangles.
 */
export class RayMeshCache {
  constructor({ recursive = true, filterFn = null } = {}) {
    this.recursive = recursive;
    this.filterFn = filterFn;
    this.entries = [];
    this.rebuilt = false;

    this._sourceRef = null;
    this._sourceLen = -1;
    this._sourceFirst = null;
    this._sourceMid = null;
    this._sourceLast = null;
    this._seen = new Set();
  }

  _addMesh(node) {
    if (!node || !node.isMesh || this._seen.has(node)) return;
    if (this.filterFn && !this.filterFn(node)) return;
    this._seen.add(node);
    this.entries.push({
      mesh: node,
      worldBox: new THREE.Box3(),
      matElements: new Float32Array(16),
      hasBox: false,
      dirty: true,
      lastVisible: false,
    });
  }

  sync(sourceList) {
    this.rebuilt = false;
    if (!Array.isArray(sourceList) || sourceList.length === 0) {
      if (this.entries.length > 0 || this._sourceRef !== null) {
        this.entries.length = 0;
        this._sourceRef = null;
        this._sourceLen = 0;
        this._sourceFirst = null;
        this._sourceMid = null;
        this._sourceLast = null;
        this.rebuilt = true;
      }
      return this.entries;
    }

    const len = sourceList.length;
    const first = sourceList[0];
    const mid = sourceList[len >> 1];
    const last = sourceList[len - 1];

    if (
      sourceList === this._sourceRef &&
      len === this._sourceLen &&
      first === this._sourceFirst &&
      mid === this._sourceMid &&
      last === this._sourceLast
    ) {
      return this.entries;
    }

    this._sourceRef = sourceList;
    this._sourceLen = len;
    this._sourceFirst = first;
    this._sourceMid = mid;
    this._sourceLast = last;

    this.entries.length = 0;
    this._seen.clear();
    const seen = this._seen;
    const recursive = this.recursive;

    for (let i = 0; i < len; i++) {
      const obj = sourceList[i];
      if (!obj) continue;
      if (recursive && typeof obj.traverse === 'function') {
        obj.traverse((node) => {
          if (node && node.isMesh && !seen.has(node)) {
            this._addMesh(node);
          }
        });
      } else if (obj.isMesh) {
        this._addMesh(obj);
      }
    }

    this._seen.clear();
    this.rebuilt = true;
    return this.entries;
  }

  hasAnyVisibleOrMatrixChange() {
    const entries = this.entries;
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const vis = isEffectivelyVisible(entry.mesh);
      if (vis !== entry.lastVisible) {
        return true;
      }
      if (vis && didEntryMatrixChange(entry)) {
        return true;
      }
    }
    return false;
  }

  clear() {
    this.entries.length = 0;
    this._seen.clear();
    this._sourceRef = null;
    this._sourceLen = -1;
    this._sourceFirst = null;
    this._sourceMid = null;
    this._sourceLast = null;
    this.rebuilt = false;
  }
}

export class OccluderFade {
  constructor(options = {}) {
    this.fadeOpacity = typeof options.fadeOpacity === 'number' ? options.fadeOpacity : TARGET_FADE_OPACITY;
    this.fadeSpeed = typeof options.fadeSpeed === 'number' ? options.fadeSpeed : FADE_SPEED;
    this.chestOffsetY = typeof options.chestOffsetY === 'number' ? options.chestOffsetY : CHEST_OFFSET_Y;

    this._raycaster = new THREE.Raycaster();
    this._chestPos = new THREE.Vector3();
    this._rayDir = new THREE.Vector3();
    this._boxHitVec = new THREE.Vector3();
    this._hits = [];
    this._meshCache = new RayMeshCache({ recursive: true });

    this._lastCamPos = new THREE.Vector3();
    this._lastPlayerX = 0;
    this._lastPlayerY = 0;
    this._lastPlayerZ = 0;
    this._hasLastCheck = false;
    this._midTransition = false;

    this._originals = new WeakMap();
    this._trackedMaterials = new Set();
    this._hitMaterials = new Set();
    this._fadedCount = 0;
  }

  _markHitMaterial(mat) {
    if (!mat || typeof mat.opacity !== 'number') return;
    if (!this._originals.has(mat)) {
      this._originals.set(mat, {
        transparent: Boolean(mat.transparent),
        opacity: mat.opacity,
      });
    }
    this._hitMaterials.add(mat);
    this._trackedMaterials.add(mat);
  }

  _recordHitMesh(hitObj) {
    if (!hitObj || !hitObj.isMesh) return;
    const rawMat = hitObj.material;
    if (Array.isArray(rawMat)) {
      for (let j = 0; j < rawMat.length; j++) {
        this._markHitMaterial(rawMat[j]);
      }
    } else if (rawMat) {
      this._markHitMaterial(rawMat);
    }
  }

  update(dt, camera, playerPos, occludableMeshes = []) {
    if (!camera || !playerPos) {
      this.resetAll();
      return 0;
    }

    const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
    const entries = this._meshCache.sync(occludableMeshes);
    const camPos = camera.position;
    const px = playerPos.x || 0;
    const py = playerPos.y || 0;
    const pz = playerPos.z || 0;

    let canReuseHits = false;
    if (this._hasLastCheck && !this._meshCache.rebuilt && !this._midTransition) {
      const dx = px - this._lastPlayerX;
      const dy = py - this._lastPlayerY;
      const dz = pz - this._lastPlayerZ;
      if (
        camPos.distanceToSquared(this._lastCamPos) < MOVE_SKIP_THRESHOLD_SQ &&
        dx * dx + dy * dy + dz * dz < MOVE_SKIP_THRESHOLD_SQ &&
        !this._meshCache.hasAnyVisibleOrMatrixChange()
      ) {
        canReuseHits = true;
      }
    }

    if (!canReuseHits) {
      this._lastCamPos.copy(camPos);
      this._lastPlayerX = px;
      this._lastPlayerY = py;
      this._lastPlayerZ = pz;
      this._hasLastCheck = true;

      this._hitMaterials.clear();

      if (entries.length > 0) {
        this._chestPos.set(px, py + this.chestOffsetY, pz);
        this._rayDir.subVectors(this._chestPos, camPos);
        const dist = this._rayDir.length();
        if (dist > 0.15) {
          this._rayDir.divideScalar(dist);
          this._raycaster.set(camPos, this._rayDir);
          this._raycaster.near = 0.05;
          this._raycaster.far = Math.max(0.06, dist - 0.12);
          const ray = this._raycaster.ray;
          const farSq = this._raycaster.far * this._raycaster.far;

          for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            const vis = isEffectivelyVisible(entry.mesh);
            entry.lastVisible = vis;
            if (!vis) continue;
            if (syncEntryWorldBox(entry)) {
              if (!ray.intersectBox(entry.worldBox, this._boxHitVec)) continue;
              if (camPos.distanceToSquared(this._boxHitVec) > farSq) continue;
            }
            if (!hasFadeTag(entry.mesh)) continue;
            this._hits.length = 0;
            this._raycaster.intersectObject(entry.mesh, false, this._hits);
            if (this._hits.length > 0) {
              this._recordHitMesh(entry.mesh);
            }
          }
        } else {
          this._hasLastCheck = false;
        }
      }
    }

    const alpha = 1 - Math.exp(-this.fadeSpeed * safeDt);
    let fadedCount = 0;
    let midTransition = false;

    for (const mat of this._trackedMaterials) {
      const orig = this._originals.get(mat);
      if (!orig) {
        this._trackedMaterials.delete(mat);
        continue;
      }

      const isHit = this._hitMaterials.has(mat);
      const targetOpacity = isHit ? Math.min(orig.opacity, this.fadeOpacity) : orig.opacity;

      if (isHit && !mat.transparent) {
        mat.transparent = true;
        mat.needsUpdate = true;
      }

      if (safeDt <= 0) {
        mat.opacity = targetOpacity;
      } else {
        mat.opacity += (targetOpacity - mat.opacity) * alpha;
      }

      if (!isHit && Math.abs(mat.opacity - orig.opacity) <= RESTORE_EPSILON) {
        mat.opacity = orig.opacity;
        if (mat.transparent !== orig.transparent) {
          mat.transparent = orig.transparent;
          mat.needsUpdate = true;
        }
        this._trackedMaterials.delete(mat);
      } else {
        if (Math.abs(mat.opacity - targetOpacity) > RESTORE_EPSILON) {
          midTransition = true;
        }
        if (mat.opacity < orig.opacity - 0.02) {
          fadedCount++;
        }
      }
    }

    this._midTransition = midTransition;
    this._fadedCount = fadedCount;
    return fadedCount;
  }

  getFadedCount() {
    return this._fadedCount;
  }

  resetAll() {
    for (const mat of this._trackedMaterials) {
      const orig = this._originals.get(mat);
      if (!orig) continue;
      mat.opacity = orig.opacity;
      if (mat.transparent !== orig.transparent) {
        mat.transparent = orig.transparent;
        mat.needsUpdate = true;
      }
    }
    this._trackedMaterials.clear();
    this._hitMaterials.clear();
    this._hasLastCheck = false;
    this._midTransition = false;
    this._fadedCount = 0;
  }

  dispose() {
    this.resetAll();
    this._meshCache.clear();
    this._hits.length = 0;
  }
}
