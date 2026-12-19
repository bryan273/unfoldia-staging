/* Lazy 3D Loader for What If? (China No-VPN perf):
 * Defers three.min.js, GLTFLoader.js, stage-runtime.js, world3d-v2.js, dreamlife3d.js,
 * and character_kit.glb until the user enters a 3D scene.
 */
(function () {
  "use strict";
  const loaded = new Map();
  let _webgl = null;

  function canWebGL() {
    if (_webgl !== null) return _webgl;
    try {
      if (localStorage.getItem("wi_v2_3d_off") === "1") return (_webgl = false);
    } catch (e) {}
    try {
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return (_webgl = false);
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl") || c.getContext("experimental-webgl");
      _webgl = !!gl;
    } catch (e) {
      _webgl = false;
    }
    return _webgl;
  }

  function loadScript(src) {
    if (loaded.has(src)) return loaded.get(src);
    const p = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = false;
      s.onload = () => resolve();
      s.onerror = () => {
        loaded.delete(src);
        reject(new Error("Failed to load " + src));
      };
      document.head.appendChild(s);
    });
    loaded.set(src, p);
    return p;
  }

  let _worldPromise = null;
  function ensureWorld3D() {
    if (window.WhatIfWorld3D) return Promise.resolve(window.WhatIfWorld3D);
    if (!canWebGL()) return Promise.resolve(null);
    if (!_worldPromise) {
      _worldPromise = loadScript("static/vendor/three.min.js")
        .then(() => loadScript("static/vendor/GLTFLoader.js"))
        .then(() => loadScript("static/stage-runtime.js"))
        .then(() => loadScript("static/world3d-v2.js"))
        .then(() => window.WhatIfWorld3D || null)
        .catch(() => { _worldPromise = null; return null; });
    }
    return _worldPromise;
  }

  let _dreamPromise = null;
  function ensureDreamlife3D() {
    if (window.Dreamlife3D) return Promise.resolve(window.Dreamlife3D);
    if (!canWebGL()) return Promise.resolve(null);
    if (!_dreamPromise) {
      _dreamPromise = loadScript("static/vendor/three.min.js")
        .then(() => loadScript("static/stage-runtime.js"))
        .then(() => loadScript("static/dreamlife3d.js"))
        .then(() => window.Dreamlife3D || null)
        .catch(() => { _dreamPromise = null; return null; });
    }
    return _dreamPromise;
  }

  window.WILazy3D = { canWebGL, ensureWorld3D, ensureDreamlife3D };
})();
