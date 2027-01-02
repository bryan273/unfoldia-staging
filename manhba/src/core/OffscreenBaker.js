/**
 * OffscreenBaker
 * Single-renderer WebGLRenderTarget(256, 192) thumbnail baker.
 * Reuses WorldKernel.renderer without allocating a second WebGLRenderer,
 * safely snapshots/clears/restores renderer.clippingPlanes and renderTarget,
 * and disposes all temporary baking objects with zero GPU leaks.
 */

import * as THREE from '../../vendor/three/three.module.min.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/core/OffscreenBaker',
  phase: 'VS-M3',
  responsibility: 'Single-renderer offscreen thumbnail baking with clippingPlane isolation',
});

export class OffscreenBaker {
  constructor({ renderer = null, size = 256, width = null, height = 192 } = {}) {
    this.renderer = renderer;
    this.width = Math.max(16, Number(width ?? size) || 256);
    this.height = Math.max(16, Number(height) || 192);

    this.renderTarget = new THREE.WebGLRenderTarget(this.width, this.height, {
      depthBuffer: true,
      stencilBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
    });
    this.renderTarget.texture.colorSpace = THREE.SRGBColorSpace;

    this._pixelBuffer = new Uint8Array(this.width * this.height * 4);
    this._box = new THREE.Box3();
    this._size = new THREE.Vector3();
    this._center = new THREE.Vector3();
    this._prevClearColor = new THREE.Color();
    this._canvas = null;
    this._ctx = null;
    this._disposed = false;
  }

  setRenderer(renderer) {
    this.renderer = renderer;
  }

  _ensureCanvas() {
    if (this._canvas) return this._canvas;
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      const canvas = document.createElement('canvas');
      if (canvas && typeof canvas.getContext === 'function') {
        canvas.width = this.width;
        canvas.height = this.height;
        this._canvas = canvas;
        this._ctx = canvas.getContext('2d');
      }
    }
    return this._canvas;
  }

  _pixelsToDataUrl() {
    const canvas = this._ensureCanvas();
    const ctx = this._ctx;
    if (!canvas || !ctx || typeof ImageData === 'undefined') return null;

    const w = this.width;
    const h = this.height;
    const src = this._pixelBuffer;
    const flipped = new Uint8ClampedArray(src.length);
    const rowBytes = w * 4;

    // Flip Y from WebGL bottom-left origin to 2D Canvas top-left origin
    for (let y = 0; y < h; y++) {
      const srcRow = (h - 1 - y) * rowBytes;
      const dstRow = y * rowBytes;
      flipped.set(src.subarray(srcRow, srcRow + rowBytes), dstRow);
    }

    const imgData = new ImageData(flipped, w, h);
    ctx.putImageData(imgData, 0, 0);
    try {
      return canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  bakeThumbnail(object3D, options = {}) {
    if (this._disposed || !object3D) {
      return { dataUrl: null, width: this.width, height: this.height, pixels: null };
    }

    const renderer = options.renderer || this.renderer;
    if (!renderer) {
      return { dataUrl: null, width: this.width, height: this.height, pixels: null };
    }

    const prevClippingPlanes = Array.isArray(renderer.clippingPlanes)
      ? renderer.clippingPlanes.slice()
      : [];
    const prevRenderTarget = typeof renderer.getRenderTarget === 'function'
      ? renderer.getRenderTarget()
      : null;
    const prevShadowAutoUpdate = renderer.shadowMap ? Boolean(renderer.shadowMap.autoUpdate) : false;
    const prevClearAlpha = typeof renderer.getClearAlpha === 'function' ? renderer.getClearAlpha() : 1;
    if (typeof renderer.getClearColor === 'function') {
      renderer.getClearColor(this._prevClearColor);
    }

    const origParent = object3D.parent || null;
    const origPos = object3D.position.clone();
    const origQuat = object3D.quaternion.clone();
    const origScale = object3D.scale.clone();

    const tempScene = new THREE.Scene();
    const tempCamera = new THREE.PerspectiveCamera(34, this.width / this.height, 0.05, 50);
    const ambient = new THREE.HemisphereLight(0xf6ecd8, 0x263230, 1.35);
    const keyLight = new THREE.DirectionalLight(0xffe8c2, 1.65);
    keyLight.position.set(2.8, 4.2, 3.1);
    const rimLight = new THREE.DirectionalLight(0x52c8b0, 0.75);
    rimLight.position.set(-2.6, 2.0, -2.2);
    tempScene.add(ambient, keyLight, rimLight);

    try {
      renderer.clippingPlanes = [];
      if (renderer.shadowMap) {
        renderer.shadowMap.autoUpdate = false;
      }

      if (origParent) {
        origParent.remove(object3D);
      }
      object3D.position.set(0, 0, 0);
      object3D.rotation.set(0, 0, 0);
      object3D.scale.set(1, 1, 1);
      object3D.updateMatrixWorld(true);
      tempScene.add(object3D);

      this._box.setFromObject(object3D);
      if (this._box.isEmpty()) {
        this._center.set(0, 0.5, 0);
        this._size.set(1, 1, 1);
      } else {
        this._box.getCenter(this._center);
        this._box.getSize(this._size);
      }

      const maxDim = Math.max(0.4, this._size.x, this._size.y, this._size.z);
      const dist = maxDim * 2.15;
      tempCamera.position.set(
        this._center.x + dist * 0.72,
        this._center.y + dist * 0.52,
        this._center.z + dist * 0.82
      );
      tempCamera.lookAt(this._center);
      tempCamera.updateMatrixWorld(true);

      renderer.setRenderTarget(this.renderTarget);
      if (typeof renderer.setClearColor === 'function') {
        renderer.setClearColor(options.clearColor ?? 0x000000, options.clearAlpha ?? 0);
      }
      if (typeof renderer.clear === 'function') {
        renderer.clear();
      }
      renderer.render(tempScene, tempCamera);

      if (typeof renderer.readRenderTargetPixels === 'function') {
        renderer.readRenderTargetPixels(
          this.renderTarget,
          0,
          0,
          this.width,
          this.height,
          this._pixelBuffer
        );
      }

      const dataUrl = this._pixelsToDataUrl();
      return {
        dataUrl,
        width: this.width,
        height: this.height,
        pixels: this._pixelBuffer,
      };
    } finally {
      tempScene.remove(object3D);
      object3D.position.copy(origPos);
      object3D.quaternion.copy(origQuat);
      object3D.scale.copy(origScale);
      if (origParent) {
        origParent.add(object3D);
      }
      object3D.updateMatrixWorld(true);

      ambient.dispose?.();
      keyLight.dispose?.();
      rimLight.dispose?.();
      tempScene.clear();

      renderer.clippingPlanes = prevClippingPlanes;
      if (typeof renderer.setRenderTarget === 'function') {
        renderer.setRenderTarget(prevRenderTarget);
      }
      if (renderer.shadowMap) {
        renderer.shadowMap.autoUpdate = prevShadowAutoUpdate;
      }
      if (typeof renderer.setClearColor === 'function') {
        renderer.setClearColor(this._prevClearColor, prevClearAlpha);
      }
    }
  }

  bakeToDataUrl(object3D, options = {}) {
    return this.bakeThumbnail(object3D, options).dataUrl;
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this.renderTarget?.dispose?.();
    this.renderTarget = null;
    this._pixelBuffer = null;
    this._canvas = null;
    this._ctx = null;
  }
}
