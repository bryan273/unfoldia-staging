/**
 * RegionResourceScope
 * Zero-Leak GPU resource barrier for active world regions and overlays.
 */

export class RegionResourceScope {
  constructor(regionId, assetRegistry = null) {
    this.regionId = regionId;
    this.registry = assetRegistry;
    this.geometries = new Set();
    this.materials = new Set();
    this.textures = new Set();
    this.renderTargets = new Set();
    this.skeletons = new Set();
    this.assetKeys = new Set();
    this.disposed = false;
  }

  trackGeometry(geo) {
    if (geo && !this.disposed) {
      this.geometries.add(geo);
    }
    return geo;
  }

  trackMaterial(mat) {
    if (!mat || this.disposed) return mat;
    this.materials.add(mat);
    for (const key of Object.keys(mat)) {
      const val = mat[key];
      if (val && val.isTexture) {
        this.textures.add(val);
      }
    }
    if (mat.uniforms && typeof mat.uniforms === 'object') {
      for (const uniform of Object.values(mat.uniforms)) {
        const val = uniform && uniform.value;
        if (val && val.isTexture) {
          this.textures.add(val);
        } else if (Array.isArray(val)) {
          for (const item of val) {
            if (item && item.isTexture) {
              this.textures.add(item);
            }
          }
        }
      }
    }
    return mat;
  }

  trackTexture(tex) {
    if (tex && !this.disposed) {
      this.textures.add(tex);
    }
    return tex;
  }

  trackRenderTarget(rt) {
    if (rt && !this.disposed) {
      this.renderTargets.add(rt);
    }
    return rt;
  }

  trackSkeleton(skeleton) {
    if (skeleton && !this.disposed) {
      this.skeletons.add(skeleton);
    }
    return skeleton;
  }

  trackAssetKey(key) {
    if (key && !this.disposed) {
      this.assetKeys.add(key);
    }
    return key;
  }

  trackObject3D(root) {
    if (!root || this.disposed) return root;
    const visit = (node) => {
      if (node.geometry) {
        this.trackGeometry(node.geometry);
      }
      if (node.skeleton) {
        this.trackSkeleton(node.skeleton);
      }
      const mats = Array.isArray(node.material)
        ? node.material
        : (node.material ? [node.material] : []);
      for (const mat of mats) {
        this.trackMaterial(mat);
      }
    };

    if (typeof root.traverse === 'function') {
      root.traverse(visit);
    } else {
      visit(root);
    }
    return root;
  }

  getTrackedCounts() {
    return {
      geometries: this.geometries.size,
      materials: this.materials.size,
      textures: this.textures.size,
      renderTargets: this.renderTargets.size,
      skeletons: this.skeletons.size,
      assetKeys: this.assetKeys.size,
    };
  }

  dispose(sceneRoot = null) {
    if (this.disposed) return;

    if (sceneRoot && typeof sceneRoot.traverse === 'function') {
      sceneRoot.traverse((node) => {
        if (!node) return;
        this.trackObject3D(node);

        if (node.shadow) {
          node.shadow.map?.dispose?.();
          node.shadow.mapPass?.dispose?.();
          node.shadow.dispose?.();
        }

        if (
          node !== sceneRoot &&
          typeof node.dispose === 'function' &&
          !node.userData?.persistent &&
          !node.userData?.lruManaged
        ) {
          node.dispose();
        }
      });
    }

    this.disposed = true;

    if (sceneRoot && sceneRoot.parent && typeof sceneRoot.removeFromParent === 'function') {
      sceneRoot.removeFromParent();
    }

    for (const sk of this.skeletons) {
      if (sk && !sk.userData?.persistent && !sk.userData?.lruManaged && typeof sk.dispose === 'function') {
        sk.dispose();
      }
    }

    for (const geo of this.geometries) {
      if (geo && !geo.userData?.persistent && !geo.userData?.lruManaged && typeof geo.dispose === 'function') {
        geo.dispose();
      }
    }

    for (const mat of this.materials) {
      if (mat && !mat.userData?.persistent && !mat.userData?.lruManaged && typeof mat.dispose === 'function') {
        mat.dispose();
      }
    }

    for (const rt of this.renderTargets) {
      if (rt && !rt.userData?.persistent && !rt.userData?.lruManaged && typeof rt.dispose === 'function') {
        rt.dispose();
      }
    }

    for (const tex of this.textures) {
      if (tex && !tex.userData?.persistent && !tex.userData?.lruManaged) {
        if (typeof tex.dispose === 'function') {
          tex.dispose();
        }
        if (tex.image && typeof tex.image.close === 'function') {
          try {
            tex.image.close();
          } catch {
            // ImageBitmap may already be closed
          }
        }
      }
    }

    for (const key of this.assetKeys) {
      if (this.registry && typeof this.registry.release === 'function') {
        this.registry.release(key);
      }
    }

    this.skeletons.clear();
    this.geometries.clear();
    this.materials.clear();
    this.renderTargets.clear();
    this.textures.clear();
    this.assetKeys.clear();
  }
}
