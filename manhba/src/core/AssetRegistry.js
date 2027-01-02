/**
 * AssetRegistry
 * Bounded concurrent GLTF loader, refCount lifecycle, LRU-6 cache for NPCs,
 * and canonical VRAM estimator shared with tools/character_viewer.js.
 */

import { GLTFLoader } from '../../vendor/three/GLTFLoader.js';

export const MAX_CONCURRENT_LOADS = 3;
export const NPC_LRU_CAPACITY = 6;

export function estimateSceneTextureVramMB(texturesOrRoot) {
  if (!texturesOrRoot) return 0;

  const seen = new Set();
  const collected = [];

  const collectTexture = (tex) => {
    if (!tex || !tex.isTexture) return;
    const key = tex.uuid || tex;
    if (seen.has(key)) return;
    seen.add(key);
    collected.push(tex);
  };

  if (typeof texturesOrRoot.traverse === 'function') {
    texturesOrRoot.traverse((node) => {
      const mats = Array.isArray(node.material)
        ? node.material
        : (node.material ? [node.material] : []);
      for (const mat of mats) {
        if (!mat) continue;
        for (const prop of Object.keys(mat)) {
          if (mat[prop] && mat[prop].isTexture) {
            collectTexture(mat[prop]);
          }
        }
        if (mat.uniforms && typeof mat.uniforms === 'object') {
          for (const uniform of Object.values(mat.uniforms)) {
            if (uniform?.value?.isTexture) {
              collectTexture(uniform.value);
            }
          }
        }
      }
    });
  } else if (typeof texturesOrRoot[Symbol.iterator] === 'function') {
    for (const tex of texturesOrRoot) {
      collectTexture(tex);
    }
  }

  let totalBytes = 0;
  for (const texture of collected) {
    if (texture.isCompressedTexture) {
      const mipmaps = Array.isArray(texture.mipmaps) ? texture.mipmaps : [];
      if (mipmaps.length > 0) {
        for (const mip of mipmaps) {
          totalBytes += mip?.data?.byteLength || 0;
        }
      } else if (texture.image?.data?.byteLength) {
        totalBytes += texture.image.data.byteLength;
      }
    } else {
      const width =
        texture.image?.videoWidth ||
        texture.image?.naturalWidth ||
        texture.image?.width ||
        0;
      const height =
        texture.image?.videoHeight ||
        texture.image?.naturalHeight ||
        texture.image?.height ||
        0;
      totalBytes += width * height * 4 * 1.333;
    }
  }

  return totalBytes / (1024 * 1024);
}

function markLruManaged(root, managed = true) {
  if (!root || typeof root.traverse !== 'function') return;
  root.traverse((node) => {
    node.userData = node.userData || {};
    node.userData.lruManaged = managed;
    if (node.geometry) {
      node.geometry.userData = node.geometry.userData || {};
      node.geometry.userData.lruManaged = managed;
    }
    if (node.skeleton) {
      node.skeleton.userData = node.skeleton.userData || {};
      node.skeleton.userData.lruManaged = managed;
    }
    const matList = Array.isArray(node.material)
      ? node.material
      : (node.material ? [node.material] : []);
    for (const mat of matList) {
      if (!mat) continue;
      mat.userData = mat.userData || {};
      mat.userData.lruManaged = managed;
      for (const k of Object.keys(mat)) {
        const val = mat[k];
        if (val && val.isTexture) {
          val.userData = val.userData || {};
          val.userData.lruManaged = managed;
        }
      }
      if (mat.uniforms && typeof mat.uniforms === 'object') {
        for (const uniform of Object.values(mat.uniforms)) {
          const val = uniform?.value;
          if (val && val.isTexture) {
            val.userData = val.userData || {};
            val.userData.lruManaged = managed;
          }
        }
      }
    }
  });
}

function disposeObjectGraph(root) {
  if (!root || typeof root.traverse !== 'function') return;
  const geos = new Set();
  const mats = new Set();
  const texs = new Set();
  const skeletons = new Set();

  root.traverse((node) => {
    if (node.geometry) geos.add(node.geometry);
    if (node.skeleton) skeletons.add(node.skeleton);
    const matList = Array.isArray(node.material)
      ? node.material
      : (node.material ? [node.material] : []);
    for (const mat of matList) {
      mats.add(mat);
      for (const k of Object.keys(mat)) {
        if (mat[k] && mat[k].isTexture) {
          texs.add(mat[k]);
        }
      }
    }
  });

  for (const sk of skeletons) sk.dispose?.();
  for (const geo of geos) {
    if (!geo.userData?.persistent) geo.dispose?.();
  }
  for (const mat of mats) {
    if (!mat.userData?.persistent) mat.dispose?.();
  }
  for (const tex of texs) {
    if (!tex.userData?.persistent) {
      tex.dispose?.();
      if (tex.image && typeof tex.image.close === 'function') {
        try {
          tex.image.close();
        } catch {
          // Already closed
        }
      }
    }
  }
}

export class AssetRegistry {
  constructor({ maxConcurrent = MAX_CONCURRENT_LOADS, lruCapacity = NPC_LRU_CAPACITY } = {}) {
    this.maxConcurrent = maxConcurrent;
    this.lruCapacity = lruCapacity;
    this.loader = new GLTFLoader();
    this.entries = new Map();
    this.lruOrder = [];
    this.inFlight = new Map();
    this._activeLoads = 0;
    this._queue = [];
    this._ktx2Configured = false;
    this._meshoptConfigured = false;
  }

  configureOptionalDecoders({ ktx2Loader = null, meshoptDecoder = null } = {}) {
    if (ktx2Loader && typeof this.loader.setKTX2Loader === 'function') {
      this.loader.setKTX2Loader(ktx2Loader);
      this._ktx2Configured = true;
    }
    if (meshoptDecoder && typeof this.loader.setMeshoptDecoder === 'function') {
      this.loader.setMeshoptDecoder(meshoptDecoder);
      this._meshoptConfigured = true;
    }
  }

  _enqueue(task) {
    return new Promise((resolve, reject) => {
      const run = () => {
        this._activeLoads++;
        Promise.resolve()
          .then(task)
          .then(resolve, reject)
          .finally(() => {
            this._activeLoads--;
            if (this._queue.length > 0) {
              const next = this._queue.shift();
              next();
            }
          });
      };

      if (this._activeLoads < this.maxConcurrent) {
        run();
      } else {
        this._queue.push(run);
      }
    });
  }

  _touchLru(key) {
    const idx = this.lruOrder.indexOf(key);
    if (idx !== -1) {
      this.lruOrder.splice(idx, 1);
    }
    this.lruOrder.push(key);
  }

  _removeFromLru(key) {
    const idx = this.lruOrder.indexOf(key);
    if (idx !== -1) {
      this.lruOrder.splice(idx, 1);
    }
  }

  _evictLruOverflow() {
    while (this.lruOrder.length > this.lruCapacity) {
      const oldestKey = this.lruOrder.shift();
      const entry = this.entries.get(oldestKey);
      if (entry && entry.refCount <= 0) {
        disposeObjectGraph(entry.gltf?.scene);
        this.entries.delete(oldestKey);
      }
    }
  }

  async loadGLTF(url, { scope = null, lruEligible = false } = {}) {
    const existing = this.entries.get(url);
    if (existing) {
      existing.refCount++;
      existing.lruEligible = existing.lruEligible || Boolean(lruEligible);
      if (existing.lruEligible && existing.gltf?.scene) {
        markLruManaged(existing.gltf.scene, true);
      }
      this._removeFromLru(url);
      scope?.trackAssetKey?.(url);
      return existing.gltf;
    }

    if (this.inFlight.has(url)) {
      const gltf = await this.inFlight.get(url);
      const entry = this.entries.get(url);
      if (entry) {
        entry.refCount++;
        entry.lruEligible = entry.lruEligible || Boolean(lruEligible);
        if (entry.lruEligible && entry.gltf?.scene) {
          markLruManaged(entry.gltf.scene, true);
        }
        this._removeFromLru(url);
      }
      scope?.trackAssetKey?.(url);
      return gltf;
    }

    const loadPromise = this._enqueue(() => this.loader.loadAsync(url)).then((gltf) => {
      const eligible = Boolean(lruEligible);
      if (eligible && gltf?.scene) {
        markLruManaged(gltf.scene, true);
      }
      this.entries.set(url, {
        url,
        gltf,
        refCount: 1,
        lruEligible: eligible,
      });
      this.inFlight.delete(url);
      return gltf;
    }, (err) => {
      this.inFlight.delete(url);
      throw err;
    });

    this.inFlight.set(url, loadPromise);
    const gltf = await loadPromise;
    scope?.trackAssetKey?.(url);
    return gltf;
  }

  async loadBatch(items, options = {}) {
    return Promise.all(
      items.map((item) => {
        if (typeof item === 'string') {
          return this.loadGLTF(item, options);
        }
        return this.loadGLTF(item.url, { ...options, ...item });
      })
    );
  }

  release(key) {
    const entry = this.entries.get(key);
    if (!entry) return;

    entry.refCount = Math.max(0, entry.refCount - 1);
    if (entry.refCount > 0) return;

    if (entry.lruEligible) {
      this._touchLru(key);
      this._evictLruOverflow();
    } else {
      disposeObjectGraph(entry.gltf?.scene);
      this.entries.delete(key);
    }
  }

  getRefCount(key) {
    return this.entries.get(key)?.refCount ?? 0;
  }

  getCacheSummary() {
    return {
      totalEntries: this.entries.size,
      lruCount: this.lruOrder.length,
      activeLoads: this._activeLoads,
      queuedLoads: this._queue.length,
    };
  }

  estimateSceneTextureVramMB(texturesOrRoot) {
    return estimateSceneTextureVramMB(texturesOrRoot);
  }
}
