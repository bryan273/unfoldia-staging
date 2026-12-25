window.WI_V2_ASSET_BYTES = Object.assign({
  "assets3d/v2/doors_threshold.glb": 430404,
  "assets3d/v2/w1_past_bloom.glb": 447424,
  "assets3d/v2/w1_present_vivid.glb": 440664,
  "assets3d/v2/w2_dream_realm_hub.glb": 459432,
  "assets3d/v2/w2_genre_portals_kit.glb": 448136
}, window.WI_V2_ASSET_BYTES);
/* What If? V2 - Asset Manifest & Character Asset Registry.
 *
 * Plug-and-play bridge between the parallel 3D/2D asset pipeline
 * (static/assets3d/v2/, static/assets3d/v2/characters/, static/assets2d/v2/characters/,
 * static/assets2d/v2/backgrounds/) and the runtime. This file never writes into those folders.
 *
 * Presence detection (zero 404 noise):
 *   - scripts/build_static.py scans the asset folders and injects
 *     window.WI_V2_ASSETS_PRESENT = ["assets3d/v2/doors_threshold.glb", ...] into index.html.
 *   - When that list is null (unbuilt dev tree), nothing is probed unless ?probeAssets=1,
 *     in which case a HEAD request checks each candidate.
 *   - Every consumer falls back to the built-in procedural Three.js scene or the SVG portrait.
 *
 * Character GLB normalization: height -> 1.72 units, feet snapped to y = 0, materials get a
 * soft anime Fresnel rim light, AnimationMixer bound to idle / walk / talk clips when present,
 * gentle procedural breathing when the model is static.
 */
(function () {
  "use strict";

  const BASE = "static/";

  const ASSET_MANIFEST_V2 = {
    environments: {
      doors_threshold: "assets3d/v2/doors_threshold.glb",
      w1_past_bloom: "assets3d/v2/w1_past_bloom.glb",
      w1_present_vivid: "assets3d/v2/w1_present_vivid.glb",
      w1_future_horizon: "assets3d/v2/w1_future_horizon.glb",
      w2_dream_realm_hub: "assets3d/v2/w2_dream_realm_hub.glb",
      w2_genre_portals_kit: "assets3d/v2/w2_genre_portals_kit.glb",
    },
    backgrounds: {
      school: ["assets2d/v2/backgrounds/school.webp", "assets2d/v2/backgrounds/school.png"],
      romance: ["assets2d/v2/backgrounds/romance.webp", "assets2d/v2/backgrounds/romance.png"],
      historical: ["assets2d/v2/backgrounds/historical.webp", "assets2d/v2/backgrounds/historical.png"],
      fantasy: ["assets2d/v2/backgrounds/fantasy.webp", "assets2d/v2/backgrounds/fantasy.png"],
      scifi: ["assets2d/v2/backgrounds/scifi.webp", "assets2d/v2/backgrounds/scifi.png"],
      lifestyle: ["assets2d/v2/backgrounds/lifestyle.webp", "assets2d/v2/backgrounds/lifestyle.png"],
    },
  };

  // Character ids used by Dreamlife stories and the Character Room.
  const CHARACTER_IDS = [
    "protagonist_f", "protagonist_m", "npc_romance", "npc_fantasy",
    "npc_school", "npc_historical", "npc_scifi", "npc_lifestyle", "npc_rival", "npc_mentor",
  ];

  const CHARACTER_ASSET_REGISTRY = {};
  CHARACTER_IDS.forEach((id) => {
    CHARACTER_ASSET_REGISTRY[id] = {
      glb: `assets3d/v2/characters/${id}.glb`,
      portraits: [`assets2d/v2/characters/${id}.webp`],
      expressions: {}, // optional per-expression portraits: { smile: "assets2d/v2/characters/<id>_smile.webp" }
    };
  });

  const env = ASSET_MANIFEST_V2.environments;
  env.hub_two_worlds = "assets3d/v2/hub_two_worlds.glb";
  for (const genre of Object.keys(ASSET_MANIFEST_V2.backgrounds))
    env["stage_" + genre] = "assets3d/v2/stages/stage_" + genre + ".glb";
  for (const era of ["past", "present", "future"])
    env["w1_artifact_" + era] = "assets3d/v2/props/w1_artifact_" + era + ".glb";
  for (const id of CHARACTER_IDS) {
    const entry = CHARACTER_ASSET_REGISTRY[id];
    entry.palettes = {};
    const prefix = "assets2d/v2/characters/" + id + "_";
    if (id.startsWith("protagonist"))
      for (const palette of ["warm", "cool", "plum"]) entry.palettes[palette] = prefix + palette + ".webp";
    if (id === "npc_rival" || id === "npc_mentor") continue;
    for (const mood of ["smile", "joy", "surprised", "blush", "guarded", "sad", "determined"])
      entry.expressions[mood] = prefix + mood + ".webp";
    entry.expressions.melancholy = entry.expressions.sad;
  }

  let _present = null;       // Set of relative paths known to exist
  let _probeDone = null;     // Promise when probing in dev mode

  function qs() {
    try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(""); }
  }

  function initPresence() {
    if (_present) return Promise.resolve(_present);
    const injected = window.WI_V2_ASSETS_PRESENT;
    if (Array.isArray(injected)) {
      _present = new Set(injected);
      return Promise.resolve(_present);
    }
    _present = new Set();
    if (qs().get("probeAssets") !== "1" || typeof fetch !== "function") return Promise.resolve(_present);
    if (_probeDone) return _probeDone;
    const candidates = [];
    Object.values(ASSET_MANIFEST_V2.environments).forEach((p) => candidates.push(p));
    Object.values(ASSET_MANIFEST_V2.backgrounds).forEach((arr) => arr.forEach((p) => candidates.push(p)));
    Object.values(CHARACTER_ASSET_REGISTRY).forEach((c) => { candidates.push(c.glb); candidates.push(...Object.values(c.palettes), ...Object.values(c.expressions)); c.portraits.forEach((p) => candidates.push(p)); });
    _probeDone = Promise.all(candidates.map((p) => fetch(BASE + p, { method: "HEAD", cache: "no-store" })
      .then((r) => { if (r.ok) _present.add(p); })
      .catch(() => {}))).then(() => _present);
    return _probeDone;
  }

  function has(rel) { return !!(_present && _present.has(rel)); }
  function url(rel) { return BASE + rel; }

  function portraitFor(id, expression, palette) {
    const c = CHARACTER_ASSET_REGISTRY[id];
    if (!c) return "";
    if (expression && c.expressions[expression] && has(c.expressions[expression])) return url(c.expressions[expression]);
    if ((!expression || expression === "neutral") && has(c.palettes[palette])) return url(c.palettes[palette]);
    const p = c.portraits.find(has);
    return p ? url(p) : "";
  }

  function backgroundFor(genre) {
    const arr = ASSET_MANIFEST_V2.backgrounds[genre] || [];
    const p = arr.find(has);
    return p ? url(p) : "";
  }

  function envGlbFor(key) {
    const rel = ASSET_MANIFEST_V2.environments[key];
    return rel && has(rel) ? url(rel) : "";
  }

  function characterGlbFor(id) {
    const c = CHARACTER_ASSET_REGISTRY[id];
    return c && has(c.glb) ? url(c.glb) : "";
  }

  // ---------- GLB loading + normalization ----------
  const _glbCache = new Map();

  function loadGlb(href) {
    if (!href || !window.THREE || !THREE.GLTFLoader) return Promise.resolve(null);
    if (_glbCache.has(href)) return _glbCache.get(href);
    const p = new Promise((resolve) => {
      try {
        new THREE.GLTFLoader().load(href, (g) => {
          g.scene.traverse(o => {
            if (o.geometry) o.geometry.userData.cached = true;
            for (const m of [].concat(o.material || [])) {
              m.userData.cached = true;
              for (const value of Object.values(m)) if (value && value.isTexture) value.userData.cached = true;
            }
          });
          resolve(g);
        }, undefined, () => resolve(null));
      } catch (e) { resolve(null); }
    });
    _glbCache.set(href, p);
    p.then(g => { if (!g) _glbCache.delete(href); });
    return p;
  }

  function addAnimeRim(material, rimHex) {
    if (!material || material.userData.wiRim) return material;
    material.userData.wiRim = true;
    const rimColor = new THREE.Color(rimHex || 0xFFE9C9);
    material.onBeforeCompile = (shader) => {
      shader.uniforms.wiRimColor = { value: rimColor };
      shader.uniforms.wiRimPower = { value: 2.6 };
      shader.uniforms.wiRimStrength = { value: 0.55 };
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec3 wiRimColor; uniform float wiRimPower; uniform float wiRimStrength;")
        .replace("#include <dithering_fragment>",
          "#include <dithering_fragment>\n" +
          "float wiF = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), wiRimPower);\n" +
          "gl_FragColor.rgb += wiRimColor * wiF * wiRimStrength;");
    };
    material.needsUpdate = true;
    return material;
  }

  /** Normalize a character scene: height 1.72, feet on y=0, centered on x/z, rim-lit materials. */
  function normalizeCharacter(root, opts) {
    opts = opts || {};
    const targetH = opts.height || 1.72;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3(); box.getSize(size);
    if (size.y > 0.0001) {
      const s = targetH / size.y;
      root.scale.multiplyScalar(s);
      root.updateMatrixWorld(true);
    }
    const box2 = new THREE.Box3().setFromObject(root);
    const center = new THREE.Vector3(); box2.getCenter(center);
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y -= box2.min.y;
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone();
      for (const m of [].concat(o.material)) delete m.userData.cached;
      o.castShadow = true; o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (!m) return;
        if ("roughness" in m) m.roughness = Math.min(0.85, Math.max(0.35, m.roughness));
        addAnimeRim(m, opts.rim);
      });
    });
    return root;
  }

  /** Build a ready-to-place character holder from a GLB. Returns { group, update(dt), play(name), dispose } or null. */
  async function loadCharacter(id, opts) {
    const href = characterGlbFor(id);
    if (!href) return null;
    const g = await loadGlb(href);
    if (!g || !g.scene) return null;
    const model = g.scene.clone(true);
    const originals = [], copies = [];
    g.scene.traverse(node => originals.push(node));
    model.traverse(node => copies.push(node));
    const nodes = new Map(originals.map((node, i) => [node, copies[i]]));
    originals.forEach(node => {
      if (!node.isSkinnedMesh) return;
      const mesh = nodes.get(node);
      mesh.skeleton = node.skeleton.clone();
      mesh.skeleton.bones = node.skeleton.bones.map(bone => nodes.get(bone));
      mesh.bind(mesh.skeleton, node.bindMatrix);
    });
    const inner = new THREE.Group();
    inner.add(model);
    normalizeCharacter(inner, opts);
    const group = new THREE.Group();
    group.add(inner);
    group.userData.glbReady = true;
    let mixer = null; const actions = {};
    if (g.animations && g.animations.length) {
      mixer = new THREE.AnimationMixer(model);
      g.animations.forEach((clip) => {
        const n = String(clip.name || "").toLowerCase();
        ["idle", "walk", "talk"].forEach((k) => { if (n.includes(k) && !actions[k]) actions[k] = mixer.clipAction(clip); });
      });
      if (!actions.idle && g.animations[0]) actions.idle = mixer.clipAction(g.animations[0]);
      if (actions.idle) actions.idle.play();
    }
    let t = 0; let current = "idle";
    const baseY = inner.position.y;
    return {
      group,
      animated: !!mixer,
      update(dt) {
        t += dt;
        if (mixer) mixer.update(dt);
        else {
          inner.position.y = baseY + Math.sin(t * 1.6) * 0.012;
          inner.scale.y = inner.scale.x * (1 + Math.sin(t * 1.6) * 0.006);
        }
      },
      play(name) {
        if (!mixer || !actions[name] || name === current) return;
        const prev = actions[current];
        actions[name].reset().fadeIn(0.25).play();
        if (prev) prev.fadeOut(0.25);
        current = name;
      },
      dispose() { if (mixer) mixer.stopAllAction(); },
    };
  }

  /** Load an optional environment GLB and fit it: width -> `width` units, base on y=0, centered on x/z. */
  async function loadEnv(key, width, opts) {
    opts = opts || {};
    const href = envGlbFor(key);
    if (!href) return null;
    const g = await loadGlb(href);
    if (!g || !g.scene) return null;
    const root = g.scene.clone(true);
    const holder = new THREE.Group();
    holder.add(root);
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(holder);
    const size = new THREE.Vector3(); box.getSize(size);
    const span = Math.max(size.x, size.z);
    if (span > 0.0001 && width) root.scale.multiplyScalar(width / span);
    holder.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(holder);
    const c = new THREE.Vector3(); box2.getCenter(c);
    root.position.x -= c.x; root.position.z -= c.z; root.position.y -= box2.min.y;
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone();
      for (const m of [].concat(o.material)) delete m.userData.cached;
      o.castShadow = true; o.receiveShadow = true;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m && opts.rim !== false) addAnimeRim(m, opts.rim); });
    });
    holder.userData.glbEnv = key;
    return holder;
  }

  const artAliases = {
    ringfall_ruins: "floating_ruins", skyharbor_signal: "sky_harbor", glass_villa: "cliffside_summer",
    fantasy: "floating_ruins", lifestyle: "cliffside_summer", romance: "twilight_florist",
    historical: "jade_pavilion", scifi: "sky_harbor", school: "sakura_rooftop",
    realistic: "real_realistic", scratch: "real_scratch", surprise: "real_surprise"
  };
  function artKey(key) {
    return artAliases[key] || key;
  }
  window.WhatIfAssetsV2 = {
    coverFor: key => "static/assets2d/v2/covers/cover_" + artKey(key) + ".webp",
    cgFor: key => "static/assets2d/v2/cgs/cg_" + artKey(key) + ".webp",
    ASSET_MANIFEST_V2, CHARACTER_ASSET_REGISTRY, CHARACTER_IDS,
    ready: initPresence,
    has, url, portraitFor, backgroundFor, envGlbFor, characterGlbFor,
    loadGlb, loadCharacter, loadEnv, normalizeCharacter, addAnimeRim,
  };
  window.ASSET_MANIFEST_V2 = ASSET_MANIFEST_V2;
  window.CHARACTER_ASSET_REGISTRY = CHARACTER_ASSET_REGISTRY;
  initPresence();
})();
