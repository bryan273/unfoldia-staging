/* What If? V2 - Dreamlife 3D (World 02) + Three Sculptural Doors + Unified Hub stage.
 * Procedural Three.js scenes. Every scene is a complete, game-grade fallback with zero external
 * assets; optional .glb drop-ins from window.WhatIfAssetsV2 upgrade them in place.
 *
 * window.Dreamlife3D = {
 *   available(),
 *   mountDoors(el, { onEnter(idx), onHover(idx) })            -> { hover(idx), enter(idx), dispose }
 *   mountTwinHub(el, { onSelect(key), onHover(key) })          -> { focus(key), dispose }
 *   mountRealm(el, { onSelect(key), onFocus(key) })            -> { flyTo(key), dispose }
 *   mountPortals(el, { stories, genres, active, onSelect(i) })  -> { setActive(i), dispose }
 *   mountStoryStage(el, { genre, stage })                       -> { setGenre(g, stage), pulse(kind), dispose }
 *   mountAvatar(el, { look, characterId })                      -> { setLook(look), dispose }
 * }
 */
(function () {
  "use strict";

  const REALM_KEYS = ["plaza", "atelier", "forge", "shrine", "sanctuary"];

  function available() { return window.WIStage.available(); }
  function reducedMotion() {
    try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; }
  }
  function isSmall() { return (window.innerWidth || 1200) < 760; }
  // Low-power mode: automated QA, low-memory devices and phones skip shadows and transmission passes.
  function lowPower() {
    try {
      return !!(navigator.webdriver || /[?&]qa=1\b/.test(location.search) || (navigator.deviceMemory && navigator.deviceMemory <= 4) || isSmall());
    } catch (e) { return false; }
  }
  function tameMaterials(root) {
    root.traverse((o) => {
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach((m) => {
        if (m && m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = Math.min(m.opacity, 0.72); m.needsUpdate = true; }
      });
    });
  }
  // Soft gradient environment so chrome, brass and glossy ceramics reflect a bright dreamlike sky instead of black.
  const col = (h) => new THREE.Color(h);

  // ---------- Shared stage core ----------
  function createStage(el, opts) {
    opts = opts || {};
    const rect = el.getBoundingClientRect();
    let w = Math.max(10, Math.round(el.clientWidth || rect.width || window.innerWidth || 1200));
    let h = Math.max(10, Math.round(el.clientHeight || rect.height || 600));
    const lowp = lowPower();
    const renderer = new THREE.WebGLRenderer({ antialias: !lowp, alpha: !!opts.alpha, powerPreference: "high-performance" });
    const qa = (() => { try { return !!navigator.webdriver || /[?&]qa=1\b/.test(location.search); } catch (e) { return false; } })();
    renderer.setPixelRatio(qa ? 0.75 : lowp ? 1 : Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.setSize(w, h, false);
    if (THREE.sRGBEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = opts.exposure || 0.98;
    renderer.shadowMap.enabled = false;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    Object.assign(renderer.domElement.style, { width: "100%", height: "100%", display: "block" });
    renderer.domElement.setAttribute("aria-hidden", "true");
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(opts.fov || 42, w / h, 0.1, 400);
    const frameFns = [];
    const pickables = [];
    function addHitbox(group, w, h, d, y) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
      box.position.y = y;
      group.add(box);
      pickables.push(box);
    }
    const clock = new THREE.Clock();
    const reduced = reducedMotion();
    let disposed = false;

    const onResize = () => {
      if (disposed) return;
      const nw = Math.round(el.clientWidth || 0), nh = Math.round(el.clientHeight || 0);
      if (nw < 10 || nh < 10 || (nw === w && nh === h)) return;
      w = nw; h = nh;
      camera.aspect = w / h; camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (opts.onResize) opts.onResize(w, h);
    };
    let ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(onResize); ro.observe(el); } else window.addEventListener("resize", onResize);
    const onLost = (e) => { e.preventDefault(); if (opts.onContextLost) opts.onContextLost(); };
    renderer.domElement.addEventListener("webglcontextlost", onLost);

    // Pointer picking
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2(-9, -9);
    let hoverObj = null;
    const findPick = (obj) => { while (obj) { if (obj.userData && obj.userData.pick !== undefined) return obj; obj = obj.parent; } return null; };
    const pickAt = (ev) => {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(pickables, false)[0];
      return hit ? findPick(hit.object) : null;
    };
    let pointerDirty = false, lastPick = -Infinity;
    const pointer = { clientX: 0, clientY: 0 };
    const onMove = ev => {
      pointer.clientX = ev.clientX;
      pointer.clientY = ev.clientY;
      pointerDirty = true;
    };
    const updateHover = (ev) => {
      const p = pickAt(ev);
      if (p !== hoverObj) {
        hoverObj = p;
        renderer.domElement.style.cursor = p ? "pointer" : "";
        if (opts.onHover) opts.onHover(p ? p.userData.pick : null);
      }
    };
    const onClick = (ev) => { const p = pickAt(ev); if (p && opts.onPick) opts.onPick(p.userData.pick); };
    renderer.domElement.addEventListener("pointermove", onMove);
    renderer.domElement.addEventListener("click", onClick);

    let tamed = false;
    const loop = (now) => {
      if (disposed) return;
      if (pointerDirty && now - lastPick >= 50) {
        pointerDirty = false;
        lastPick = now;
        updateHover(pointer);
      }
      if (!tamed) {
        tamed = true;
        if (lowp) tameMaterials(scene);
        if (opts.env !== false && !scene.environment) scene.environment = WIStage.environment(opts.envColors || ["#BFD4F5", "#FFE9EF", "#FFF6E8"]);
        // Env light is a reflection layer, not extra fill: keep colors saturated instead of washed out.
        scene.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach((m) => { if (m && "envMapIntensity" in m && !m.userData.wiEnvSet) { m.envMapIntensity = m.metalness > 0.5 ? 1 : 0.35; m.userData.wiEnvSet = true; } }); });
      }
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;
      for (const fn of frameFns) fn(dt, reduced ? 0 : t, reduced);
      renderer.render(scene, camera);
    };
    const stop = WIStage.animate(el, clock, loop);

    return {
      el, renderer, scene, camera, addHitbox, reduced, clock, lowp, isDisposed: () => disposed,
      size: () => ({ w, h }),
      onFrame(fn) { frameFns.push(fn); },
      dispose() {
        disposed = true;
        stop();
        if (ro) ro.disconnect(); else window.removeEventListener("resize", onResize);
        renderer.domElement.removeEventListener("webglcontextlost", onLost);
        renderer.domElement.removeEventListener("pointermove", onMove);
        renderer.domElement.removeEventListener("click", onClick);
        scene.traverse((o) => {
          if (o.geometry && !o.geometry.userData.cached) o.geometry.dispose();
          const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach((mm) => {
            ["map", "bumpMap", "emissiveMap", "alphaMap", "roughnessMap"].forEach((k) => { if (mm[k] && !mm[k].userData.cached) mm[k].dispose(); });
            if (!mm.userData.cached) mm.dispose();
          });
        });
        if (scene.environment) scene.environment.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
      },
    };
  }

  // ---------- Building blocks ----------
  function skyDome(colors) {
    const uniforms = { top: { value: col(colors[0]) }, mid: { value: col(colors[1]) }, bot: { value: col(colors[2]) }, sun: { value: new THREE.Vector3(0.4, 0.35, -1).normalize() }, sunCol: { value: col(colors[3] || "#FFF1D6") } };
    const mat = new THREE.ShaderMaterial({
      uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: "varying vec3 vP; void main(){ vP = normalize((modelMatrix*vec4(position,1.0)).xyz - cameraPosition); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: "uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 sun; uniform vec3 sunCol; varying vec3 vP;" +
        "void main(){ float y = vP.y; vec3 c = y > 0.0 ? mix(mid, top, smoothstep(0.0, 0.65, y)) : mix(mid, bot, smoothstep(0.0, 0.5, -y));" +
        " float s = max(dot(normalize(vP), sun), 0.0); c += sunCol * (pow(s, 24.0) * 0.55 + pow(s, 3.0) * 0.12); gl_FragColor = vec4(c, 1.0); }",
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), mat);
    m.renderOrder = -10;
    m.userData.uniforms = uniforms;
    return m;
  }

  let _dotTex = null;
  function dotTexture() {
    if (_dotTex) return _dotTex;
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d");
    const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(0.35, "rgba(255,255,255,.75)"); rg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    _dotTex = new THREE.CanvasTexture(c);
    return _dotTex;
  }

  function particles(count, spread, colors, size, opts) {
    opts = opts || {};
    const n = isSmall() ? Math.round(count * 0.55) : count;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3), cl = new Float32Array(n * 3), sp = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spread[0];
      pos[i * 3 + 1] = Math.random() * spread[1] + (spread[3] || 0);
      pos[i * 3 + 2] = (Math.random() - 0.5) * spread[2];
      const c = col(colors[i % colors.length]);
      cl[i * 3] = c.r; cl[i * 3 + 1] = c.g; cl[i * 3 + 2] = c.b;
      sp[i] = 0.3 + Math.random();
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(cl, 3));
    const mat = new THREE.PointsMaterial({ size, map: dotTexture(), vertexColors: true, transparent: true, opacity: opts.opacity || 0.85, depthWrite: false, blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true });
    const pts = new THREE.Points(geo, mat);
    pts.userData.update = (dt, t) => {
      const p = geo.attributes.position.array;
      const dir = opts.fall ? -1 : 1;
      for (let i = 0; i < n; i++) {
        p[i * 3 + 1] += dir * dt * 0.35 * sp[i];
        p[i * 3] += Math.sin(t * 0.6 + i) * dt * 0.12;
        if (dir > 0 && p[i * 3 + 1] > spread[1] + (spread[3] || 0)) p[i * 3 + 1] = spread[3] || 0;
        if (dir < 0 && p[i * 3 + 1] < (spread[3] || 0)) p[i * 3 + 1] = spread[1] + (spread[3] || 0);
      }
      geo.attributes.position.needsUpdate = true;
    };
    return pts;
  }

  function cloud(scale, color) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: color || "#FFFFFF", roughness: 1, transparent: true, opacity: 0.92, emissive: col(color || "#FFFFFF"), emissiveIntensity: 0.18 });
    const parts = [[0, 0, 0, 1.2], [1.1, -0.1, 0.2, 0.9], [-1.1, -0.15, 0.1, 0.85], [0.5, 0.45, -0.1, 0.8], [-0.5, 0.35, 0.2, 0.75]];
    parts.forEach(([x, y, z, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat); m.position.set(x, y, z); m.scale.y = 0.72; g.add(m); });
    g.scale.setScalar(scale);
    return g;
  }

  function island(radius, topColor, rockColor) {
    const g = new THREE.Group();
    const rock = new THREE.Mesh(new THREE.ConeGeometry(radius, radius * 1.6, 9, 3), new THREE.MeshStandardMaterial({ color: rockColor || "#C9A98F", roughness: 0.85, flatShading: true }));
    rock.rotation.x = Math.PI; rock.position.y = -radius * 0.8; rock.castShadow = true;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.02, radius * 0.96, radius * 0.22, 24), new THREE.MeshStandardMaterial({ color: topColor || "#A9C96B", roughness: 0.7 }));
    top.position.y = 0.02; top.receiveShadow = true; top.castShadow = true;
    g.add(rock, top);
    return g;
  }

  function tree(h, leaf) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * h, 0.09 * h, 0.5 * h, 6), new THREE.MeshStandardMaterial({ color: "#8A5E48", roughness: 0.9 }));
    trunk.position.y = 0.25 * h;
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 * h, 1), new THREE.MeshStandardMaterial({ color: leaf || "#F3B9C6", roughness: 0.75, flatShading: true }));
    crown.position.y = 0.72 * h; crown.castShadow = true;
    g.add(trunk, crown);
    return g;
  }

  function portalRing(radius, colors, opts) {
    opts = opts || {};
    const g = new THREE.Group();
    const ringMat = new THREE.MeshStandardMaterial({ color: col(colors[0]), metalness: 0.65, roughness: 0.25, emissive: col(colors[0]), emissiveIntensity: 0.35 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.07, 16, 64), ringMat);
    const uniforms = { t: { value: 0 }, a: { value: col(colors[1] || colors[0]) }, b: { value: col(colors[2] || "#FFFFFF") }, c: { value: col(colors[3] || colors[0]) }, glow: { value: opts.glow || 1 } };
    const disc = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.96, 48), new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: "uniform float t; uniform vec3 a; uniform vec3 b; uniform vec3 c; uniform float glow; varying vec2 vUv;" +
        "void main(){ vec2 p = vUv - 0.5; float r = length(p) * 2.0; float ang = atan(p.y, p.x);" +
        " float sw = sin(ang * 3.0 + r * 9.0 - t * 1.4) * 0.5 + 0.5; vec3 col = mix(a, c, sw); col = mix(b, col, smoothstep(0.0, 0.75, r));" +
        " float alpha = (1.0 - smoothstep(0.82, 1.0, r)) * 0.92 * glow; gl_FragColor = vec4(col, alpha); }",
    }));
    g.add(ring, disc);
    g.userData.uniforms = uniforms;
    g.userData.ringMat = ringMat;
    g.userData.update = (dt, t) => { uniforms.t.value = t; };
    return g;
  }

  function lightBridge(a, b, color) {
    const mid = a.clone().add(b).multiplyScalar(0.5); mid.y += a.distanceTo(b) * 0.22;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.06, 6, false), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false }));
    return m;
  }

  function lightFall(height, width, color) {
    const uniforms = { t: { value: 0 }, c: { value: col(color) } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(width, height, 1, 1), new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: "uniform float t; uniform vec3 c; varying vec2 vUv; void main(){ float s = sin(vUv.y * 40.0 + t * 6.0 + sin(vUv.x * 12.0) * 2.0) * 0.5 + 0.5;" +
        " float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x); float a = edge * (0.25 + s * 0.35) * smoothstep(0.0, 0.2, vUv.y); gl_FragColor = vec4(c, a); }",
    }));
    m.userData.update = (dt, t) => { uniforms.t.value = t; };
    return m;
  }

  function lightBeam(color, h, r) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 24, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    return m;
  }

  function addLights(scene, sunColor, skyColor, groundColor, intensity) {
    const hemi = new THREE.HemisphereLight(col(skyColor || "#FFFFFF"), col(groundColor || "#E8D8C8"), 0.6);
    const sun = new THREE.DirectionalLight(col(sunColor || "#FFF1D6"), intensity || 1.35);
    sun.position.set(8, 14, 10); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -14; sun.shadow.camera.right = 14; sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0005;
    scene.add(hemi, sun);
    return { hemi, sun };
  }

  // ---------- Genre prop kits (story previews + story stages) ----------
  function genreKit(key, s) {
    s = s || 1;
    const g = new THREE.Group();
    const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6 }, o || {}));
    const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    if (key === "school") {
      const b = box(2.6, 1.4, 1.1, std("#F5EDE2")); b.position.set(0, 0.7, -0.6);
      const roof = box(2.7, 0.12, 1.2, std("#3E6FA8")); roof.position.set(0, 1.46, -0.6);
      const clock = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24), std("#F7C96B", { emissive: col("#F7C96B"), emissiveIntensity: 0.3 })); clock.position.set(0, 1.12, -0.04);
      g.add(b, roof, clock);
      for (let i = 0; i < 4; i++) { const win = box(0.32, 0.3, 0.02, std("#BFE3FA", { metalness: 0.2, roughness: 0.15 })); win.position.set(-0.9 + i * 0.6, 0.62, -0.04); g.add(win); }
      [-1.7, 1.7, -2.2, 2.3].forEach((x, i) => { const t = tree(1 + (i % 2) * 0.3, i % 2 ? "#F9C6D3" : "#F3A9BD"); t.position.set(x, 0, 0.4 - (i > 1 ? 0.8 : 0)); g.add(t); });
    } else if (key === "romance") {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 10, 32, Math.PI), std("#E9A9B8", { roughness: 0.4 })); arch.position.set(0, 0.2, 0);
      g.add(arch);
      for (let i = 0; i < 9; i++) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), std(i % 2 ? "#F28E75" : "#F8B7A6")); const a = (i / 8) * Math.PI; r.position.set(Math.cos(a) * 0.9, 0.2 + Math.sin(a) * 0.9, 0.05); g.add(r); }
      [-1.6, 1.6].forEach((x) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), std("#8C6A4E")); pole.position.set(x, 0.7, -0.3);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), std("#FFE3B0", { emissive: col("#FFC98A"), emissiveIntensity: 1.2 })); lamp.position.set(x, 1.45, -0.3);
        g.add(pole, lamp);
      });
      const bench = box(1, 0.1, 0.3, std("#B98A6A")); bench.position.set(0, 0.28, 0.5); g.add(bench);
    } else if (key === "historical") {
      for (let i = 0; i < 3; i++) {
        const w = 1.8 - i * 0.45;
        const body = box(w * 0.8, 0.45, w * 0.8, std(i === 0 ? "#B84A3E" : "#F2E3C2")); body.position.y = 0.25 + i * 0.62;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, 0.32, 4), std("#2E7D6B", { roughness: 0.35, metalness: 0.2 })); roof.position.y = 0.6 + i * 0.62; roof.rotation.y = Math.PI / 4;
        g.add(body, roof);
      }
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), std("#C79A3B", { metalness: 1, roughness: 0.3 })); top.position.y = 2.15; g.add(top);
      [-1.4, 1.4].forEach((x) => { const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 10), std("#F4C784", { emissive: col("#F3A24A"), emissiveIntensity: 1 })); lan.position.set(x, 1.2, 0.4); g.add(lan); });
    } else if (key === "fantasy") {
      for (let i = 0; i < 3; i++) {
        const a = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.11, 6, 12, Math.PI), std("#E8E1F2", { flatShading: true })); a.position.set(-1.2 + i * 1.2, 0.2 + (i % 2) * 0.4, -0.3 * i); a.rotation.z = (i - 1) * 0.15; g.add(a);
      }
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), new THREE.MeshPhysicalMaterial({ color: "#A6F0DD", roughness: 0.05, transmission: 0.6, thickness: 0.5, emissive: col("#35B39A"), emissiveIntensity: 0.5 }));
      crystal.position.set(0, 1.5, 0.2); crystal.userData.spin = 0.6; g.add(crystal);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.03, 8, 64), new THREE.MeshBasicMaterial({ color: "#F7C96B" })); ring.position.set(0, 1.5, 0.2); ring.rotation.x = 1.2; ring.userData.spin = 0.25; g.add(ring);
    } else if (key === "scifi") {
      for (let i = 0; i < 5; i++) {
        const hgt = 1.2 + (i % 3) * 0.7;
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, hgt, 6), new THREE.MeshPhysicalMaterial({ color: i % 2 ? "#DDEBFF" : "#CFC6F5", metalness: 0.6, roughness: 0.12, clearcoat: 1 }));
        t.position.set(-1.6 + i * 0.8, hgt / 2, -0.4 + (i % 2) * 0.4);
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 6, 24), new THREE.MeshBasicMaterial({ color: "#77D5DE" })); band.rotation.x = Math.PI / 2; band.position.set(t.position.x, hgt * 0.8, t.position.z);
        g.add(t, band);
      }
      const ship = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.14, 0.7, 4, 8) : new THREE.CylinderGeometry(0.14, 0.14, 0.9, 8), std("#F4EFFF", { metalness: 0.5, roughness: 0.2 }));
      ship.rotation.z = Math.PI / 2; ship.position.set(0, 2.4, 0.3); ship.userData.drift = true; g.add(ship);
    } else {
      const base = box(2.6, 0.18, 1.6, std("#E8DCC8")); base.position.y = 0.09;
      const glass = box(1.8, 0.9, 1, new THREE.MeshPhysicalMaterial({ color: "#FFE7C4", roughness: 0.08, transmission: 0.55, thickness: 0.2, metalness: 0 })); glass.position.set(-0.2, 0.63, -0.1);
      const roof = box(2.2, 0.1, 1.3, std("#F5E8CE")); roof.position.set(-0.2, 1.13, -0.1);
      const pool = box(1, 0.04, 0.5, std("#83C8D8", { roughness: 0.05, metalness: 0.3, emissive: col("#5FB8C8"), emissiveIntensity: 0.2 })); pool.position.set(0.7, 0.2, 0.55);
      const lamp = new THREE.PointLight(col("#FFC27A"), 0.8, 4); lamp.position.set(-0.2, 0.7, -0.1);
      g.add(base, glass, roof, pool, lamp);
      [-1.5, 1.6].forEach((x) => { const palm = tree(1.1, "#83B8A5"); palm.position.set(x, 0, 0.2); g.add(palm); });
    }
    g.scale.setScalar(s);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.userData.update = (dt, t) => {
      g.traverse((o) => {
        if (o.userData.spin) o.rotation.y += dt * o.userData.spin;
        if (o.userData.drift) o.position.x = Math.sin(t * 0.25) * 1.4;
      });
    };
    return g;
  }

  // ======================= THREE SCULPTURAL DOORS =======================
  function woodTexture() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 512;
    const g = c.getContext("2d");
    const lg = g.createLinearGradient(0, 0, 256, 0);
    lg.addColorStop(0, "#9A5E3C"); lg.addColorStop(0.5, "#B87A50"); lg.addColorStop(1, "#8E5534");
    g.fillStyle = lg; g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(${90 + Math.random() * 40},${50 + Math.random() * 20},${30},${0.15 + Math.random() * 0.2})`;
      g.lineWidth = 1 + Math.random() * 2;
      g.beginPath(); const x = Math.random() * 256; g.moveTo(x, 0);
      for (let y = 0; y <= 512; y += 32) g.lineTo(x + Math.sin(y * 0.02 + i) * 6, y);
      g.stroke();
    }
    g.strokeStyle = "rgba(60,30,15,.45)"; g.lineWidth = 6;
    [[28, 40, 200, 190], [28, 270, 200, 200]].forEach(([x, y, w, h]) => { g.strokeRect(x, y, w, h); g.strokeStyle = "rgba(255,220,170,.25)"; g.lineWidth = 2; g.strokeRect(x + 8, y + 8, w - 16, h - 16); g.strokeStyle = "rgba(60,30,15,.45)"; g.lineWidth = 6; });
    const t = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  function floralTexture(bump) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 512;
    const g = c.getContext("2d");
    g.fillStyle = bump ? "#808080" : "#FFF6EA"; g.fillRect(0, 0, 256, 512);
    const petal = (x, y, r, a) => {
      g.save(); g.translate(x, y); g.rotate(a);
      for (let k = 0; k < 6; k++) {
        g.rotate(Math.PI / 3);
        g.beginPath(); g.ellipse(0, r * 0.55, r * 0.28, r * 0.55, 0, 0, Math.PI * 2);
        g.fillStyle = bump ? "#D8D8D8" : (k % 2 ? "#F7E7D6" : "#F3DDC8"); g.fill();
      }
      g.beginPath(); g.arc(0, 0, r * 0.22, 0, Math.PI * 2); g.fillStyle = bump ? "#FFFFFF" : "#F5D77E"; g.fill();
      g.restore();
    };
    g.strokeStyle = bump ? "#B0B0B0" : "#E8D4BE"; g.lineWidth = 5;
    g.beginPath(); g.moveTo(128, 512); for (let y = 512; y > 40; y -= 20) g.lineTo(128 + Math.sin(y * 0.03) * 40, y); g.stroke();
    for (let i = 0; i < 9; i++) { const y = 470 - i * 50; petal(128 + Math.sin(y * 0.03) * 40 + (i % 2 ? 46 : -46), y, 26 + (i % 3) * 6, i); }
    const t = new THREE.CanvasTexture(c);
    if (!bump && THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  function archShape(w, h) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2);
    s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true);
    s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0);
    return s;
  }

  async function authoredKit(stage, key, attach) {
    const assets = window.WhatIfAssetsV2;
    if (!assets) return;
    await assets.ready();
    const file = await assets.loadGlb(assets.envGlbFor(key));
    if (file && !stage.isDisposed()) attach(file.scene);
  }

  function mountDoors(el, opts) {
    opts = opts || {};
    if (!el || !available()) return null;
    let hovered = -1, entering = -1, enterT = 0, enterStart = 0;
    const S = createStage(el, {
      fov: isSmall() ? 52 : 38, exposure: 1.08, onContextLost: opts.onContextLost, envColors: ["#BFD4F5", "#F9DCE4", "#FFF1DC"],
      onHover: (k) => { hovered = k === null ? -1 : k; if (opts.onHover) opts.onHover(hovered); },
      onPick: (k) => api.enter(k),
    });
    const { scene, camera } = S;
    scene.fog = new THREE.Fog(col("#F6E6E9"), 18, 60);
    const sky = skyDome(["#BFD4F5", "#F9DCE4", "#FFF1DC", "#FFE7B8"]);
    scene.add(sky);
    addLights(scene, "#FFE9C8", "#FFF4EA", "#E9D2C8", 1.15);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: "#F4E6DA", roughness: 0.35, metalness: 0.05 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const glowRing = new THREE.Mesh(new THREE.RingGeometry(5.2, 5.5, 64), new THREE.MeshBasicMaterial({ color: "#F7C96B", transparent: true, opacity: 0.35 }));
    glowRing.rotation.x = -Math.PI / 2; glowRing.position.y = 0.01; scene.add(glowRing);

    const spacing = isSmall() ? 2.15 : 3.3;
    const doors = [];
    const behindColors = ["#F5D77E", "#F3B9A9", "#A99BE8"];
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group(); g.position.set((i - 1) * spacing, 0, 0); g.userData.pick = i;
      const spot = new THREE.SpotLight(col(behindColors[i]), 0.0, 9, 0.5, 0.6); spot.position.set(0, 5, 3); spot.target.position.set(0, 1.4, 0);
      g.add(spot, spot.target);
      const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.6), new THREE.MeshBasicMaterial({ color: behindColors[i], transparent: true, opacity: 0.55 }));
      glowPlane.position.set(0, 1.3, -0.05);
      g.add(glowPlane);
      let frame, leaf;
      const pivot = new THREE.Group(); pivot.position.set(-0.62, 0, 0); g.add(pivot);
      if (i === 0) {
        const brass = new THREE.MeshStandardMaterial({ color: "#C9A15A", metalness: 1, roughness: 0.32 });
        const woodMat = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.55 });
        frame = new THREE.Group();
        [[-0.72, 1.4, 0.18, 2.9], [0.72, 1.4, 0.18, 2.9], [0, 2.86, 1.62, 0.2]].forEach(([x, y, w, h]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.32), new THREE.MeshStandardMaterial({ color: "#7E4A2E", roughness: 0.6 })); m.position.set(x, y, 0); frame.add(m); });
        leaf = new THREE.Mesh(new THREE.BoxGeometry(1.24, 2.62, 0.12), woodMat); leaf.position.set(0.62, 1.31, 0);
        const inlay = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.04, 0.14), brass); inlay.position.set(0.62, 1.38, 0.01);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 8, 20), brass); handle.position.set(1.08, 1.25, 0.09);
        pivot.add(leaf, inlay, handle);
      } else if (i === 1) {
        const ivory = new THREE.MeshPhysicalMaterial({ color: "#FFF3E4", roughness: 0.45, sheen: 1, sheenColor: col("#F3B9A9"), map: floralTexture(false), bumpMap: floralTexture(true), bumpScale: 0.04 });
        const shape = archShape(1.24, 2.7);
        const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 });
        geo.computeBoundingBox();
        const bb = geo.boundingBox; const uv = geo.attributes.uv;
        for (let k = 0; k < uv.count; k++) { const x = geo.attributes.position.getX(k), y = geo.attributes.position.getY(k); uv.setXY(k, (x - bb.min.x) / (bb.max.x - bb.min.x), (y - bb.min.y) / (bb.max.y - bb.min.y)); }
        leaf = new THREE.Mesh(geo, ivory); leaf.position.set(0.62, 0, -0.06);
        pivot.add(leaf);
        frame = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.09, 12, 40, Math.PI), new THREE.MeshPhysicalMaterial({ color: "#FFF8EE", roughness: 0.4, sheen: 1, sheenColor: col("#E9A9B8") }));
        frame.position.set(0, 2.08, 0);
        [-0.72, 0.72].forEach((x) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.08, 16), frame.material); p.position.set(x, 1.04, 0); g.add(p); });
      } else {
        const chrome = new THREE.MeshStandardMaterial({ color: "#E6E9F2", metalness: 1, roughness: 0.18 });
        const glass = new THREE.MeshPhysicalMaterial({ color: "#E8E2FF", roughness: 0.05, transmission: 0.82, thickness: 0.3, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 1, transparent: true, opacity: 0.85 });
        frame = new THREE.Group();
        const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.0, 0.3), chrome); f1.position.set(-0.7, 1.5, 0); f1.rotation.z = 0.04;
        const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.6, 0.3), chrome); f2.position.set(0.72, 1.3, 0);
        const f3 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.3), chrome); f3.position.set(0.05, 2.9, 0); f3.rotation.z = -0.08;
        frame.add(f1, f2, f3);
        leaf = new THREE.Mesh(new THREE.BoxGeometry(1.24, 2.62, 0.06), glass); leaf.position.set(0.62, 1.31, 0);
        const seam = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.025, 0.08), new THREE.MeshBasicMaterial({ color: "#77D5DE" })); seam.position.set(0.62, 1.0, 0.02); seam.rotation.z = 0.18;
        const seam2 = seam.clone(); seam2.material = new THREE.MeshBasicMaterial({ color: "#F4D59D" }); seam2.position.y = 1.7; seam2.rotation.z = -0.12;
        pivot.add(leaf, seam, seam2);
      }
      g.add(frame);
      g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      scene.add(g);
      S.addHitbox(g, 1.8, 3.2, 0.6, 1.5);
      doors.push({ g, pivot, spot, glowPlane });
    }
    authoredKit(S, "doors_threshold", root => {
      ["Door_01_Wood", "Door_02_Ivory", "Door_03_Future"].forEach((name, i) => {
        const model = root.getObjectByName(name)?.clone(true);
        const leaf = model?.getObjectByName("Door_0" + (i + 1) + "_Leaf");
        if (!leaf) return;
        const door = doors[i];
        door.g.children.slice(3).forEach(o => { o.visible = false; });
        model.position.set(0, 0, 0);
        door.g.add(model);
        door.pivot = leaf;
        door.closedYaw = leaf.rotation.y;
      });
    });
    const pts = particles(160, [12, 5, 6, 0.2], ["#F5D77E", "#F3B9A9", "#A99BE8", "#FFFFFF"], 0.07, { additive: true });
    scene.add(pts);

    const camBase = new THREE.Vector3(0, 1.7, isSmall() ? 9.8 : 8.2);
    camera.position.copy(camBase);
    const look = new THREE.Vector3(0, 1.35, 0);
    S.onFrame((dt, t, reduced) => {
      if (!reduced) pts.userData.update(dt, t);
      glowRing.material.opacity = 0.25 + Math.sin(t * 1.4) * 0.1;
      doors.forEach((d, i) => {
        const active = i === hovered || i === entering;
        const open = i === entering ? Math.min(1.35, enterT * 2.2) : active ? 0.32 : 0;
        d.pivot.rotation.y += ((d.closedYaw || 0) - open - d.pivot.rotation.y) * Math.min(1, dt * 6);
        d.spot.intensity += ((active ? 2.4 : 0.15) - d.spot.intensity) * Math.min(1, dt * 5);
        d.glowPlane.material.opacity = 0.35 + (active ? 0.5 : 0) + Math.sin(t * 2 + i) * 0.05;
        if (!reduced) d.g.position.y = Math.sin(t * 0.8 + i) * 0.02;
      });
      if (entering >= 0) {
        enterT = (performance.now() - enterStart) / 1000 + (S.reduced ? 1.2 : 0);
        const target = new THREE.Vector3(doors[entering].g.position.x, 1.4, -2.5);
        const k = Math.min(1, Math.max(0, (enterT - 0.35) / 1.0));
        const e = k * k * (3 - 2 * k);
        camera.position.lerpVectors(camBase, target, e);
        look.lerp(new THREE.Vector3(doors[entering].g.position.x, 1.35, -6), Math.min(1, dt * 3));
        if (enterT > 1.45 && !api._done) { api._done = true; if (opts.onEnter) opts.onEnter(entering); }
      } else if (!reduced) {
        camera.position.x = camBase.x + Math.sin(t * 0.25) * 0.25;
        camera.position.y = camBase.y + Math.sin(t * 0.3) * 0.08;
      }
      camera.lookAt(look);
    });
    const api = {
      _done: false,
      hover(i) { hovered = typeof i === "number" ? i : -1; },
      enter(i) {
        if (entering >= 0) return;
        entering = Math.max(0, Math.min(2, i | 0)); enterT = 0; enterStart = performance.now();
      },
      dispose: S.dispose,
    };
    return api;
  }

  // ======================= UNIFIED TWIN-WORLD HUB =======================
  function mountTwinHub(el, opts) {
    opts = opts || {};
    if (!el || !available()) return null;
    let hovered = null;
    const S = createStage(el, {
      fov: isSmall() ? 55 : 40, onContextLost: opts.onContextLost,
      onHover: (k) => { hovered = k; if (opts.onHover) opts.onHover(k); },
      onPick: (k) => { if (opts.onSelect) opts.onSelect(k); },
    });
    const { scene, camera } = S;
    scene.fog = new THREE.Fog(col("#F9E4DA"), 26, 90);
    scene.add(skyDome(["#9FBFF0", "#F8D9D2", "#FFF1DC", "#FFE3A8"]));
    addLights(scene, "#FFE7C2", "#FFF6EC", "#E3C9D8", 1.25);

    const sep = isSmall() ? 3.6 : 5.4;
    // World 01 island: time rings + three dimension orbs
    const w1 = new THREE.Group(); w1.position.set(-sep, 0, 0); w1.userData.pick = "w1";
    const is1 = island(2.3, "#F9D3C0", "#E3A9A0"); w1.add(is1);
    const dims = [["#F3B9A9", "#F5D77E"], ["#F28E78", "#477CC6"], ["#A99BE8", "#77D5DE"]];
    const orbs = [];
    dims.forEach((c, i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1 + i * 0.42, 0.035, 8, 80), new THREE.MeshStandardMaterial({ color: c[0], emissive: col(c[0]), emissiveIntensity: 0.5, metalness: 0.4, roughness: 0.3 }));
      ring.position.y = 1.6; ring.rotation.x = Math.PI / 2 + (i - 1) * 0.35; ring.rotation.y = i * 0.5;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 16), new THREE.MeshPhysicalMaterial({ color: c[1], emissive: col(c[0]), emissiveIntensity: 0.35, roughness: 0.15, clearcoat: 1, iridescence: i === 2 ? 1 : 0 }));
      w1.add(ring, orb); orbs.push({ ring, orb, r: 1.1 + i * 0.42, sp: 0.6 - i * 0.12, i });
    });
    const hourglass = new THREE.Group();
    const glassM = new THREE.MeshPhysicalMaterial({ color: "#FFFFFF", roughness: 0.05, transmission: 0.85, thickness: 0.3, clearcoat: 1 });
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.8, 24, 1, true), glassM); c1.position.y = 0.4; c1.rotation.x = Math.PI;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.8, 24, 1, true), glassM); c2.position.y = -0.4;
    const sand = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.35, 20), new THREE.MeshStandardMaterial({ color: "#F5D77E", emissive: col("#F4D59D"), emissiveIntensity: 0.4 })); sand.position.y = -0.62;
    hourglass.add(c1, c2, sand); hourglass.position.y = 1.6; w1.add(hourglass);
    scene.add(w1);

    // World 02 island: portal + satellites
    const w2 = new THREE.Group(); w2.position.set(sep, 0.2, -0.6); w2.userData.pick = "w2";
    const is2 = island(2.4, "#8FD0B4", "#A994C6"); w2.add(is2);
    const portal = portalRing(1.25, ["#F7C96B", "#F28E75", "#FFF6E0", "#789ACB"]); portal.position.y = 1.55; w2.add(portal);
    const sats = [];
    ["#F28E75", "#83B8A5", "#789ACB"].forEach((c, i) => {
      const s = island(0.45, c, "#CBB8D9"); s.position.set(Math.cos(i * 2.1) * 3, 1.4 + i * 0.5, Math.sin(i * 2.1) * 1.4 - 0.4); w2.add(s); sats.push(s);
    });
    const fall = lightFall(4.5, 0.8, "#F7C96B"); fall.position.set(1.4, -1.6, 1.2); w2.add(fall);
    scene.add(w2);

    scene.add(lightBridge(new THREE.Vector3(-sep + 1.6, 0.4, 0.2), new THREE.Vector3(sep - 1.6, 0.6, -0.2), "#FFE3A8"));
    for (let i = 0; i < 6; i++) { const c = cloud(0.9 + Math.random() * 0.8, i % 2 ? "#FFFFFF" : "#FFF1F4"); c.position.set((Math.random() - 0.5) * 34, -2.6 - Math.random() * 2, -8 - Math.random() * 14); scene.add(c); }
    const pts = particles(220, [26, 9, 14, -1], ["#F5D77E", "#F3B9A9", "#A99BE8", "#77D5DE", "#FFFFFF"], 0.08, { additive: true });
    scene.add(pts);
    [w1, w2].forEach(g => S.addHitbox(g, 4.6, 3.6, 3.4, 0.6));
    authoredKit(S, "hub_two_worlds", root => {
      const model = root.clone(true);
      const anchors = [model.getObjectByName("World01_Time_Island"), model.getObjectByName("World02_Dream_Island")];
      if (anchors.some(a => !a)) return;
      const scale = sep / Math.abs(anchors[0].position.x);
      [w1, w2].forEach((wrapper, i) => {
        wrapper.children.forEach(child => { child.visible = false; });
        const anchor = anchors[i];
        wrapper.add(anchor);
        anchor.position.set(0, 0, 0);
        anchor.scale.multiplyScalar(scale);
      });
      model.scale.setScalar(scale);
      scene.add(model);
    });

    const camBase = new THREE.Vector3(0, 2.6, isSmall() ? 15 : 12.2);
    camera.position.copy(camBase);
    const look = new THREE.Vector3(0, 1.2, 0);
    let focusKey = null;
    S.onFrame((dt, t, reduced) => {
      if (!reduced) pts.userData.update(dt, t);
      if (!reduced) portal.userData.update(dt, t); if (!reduced) fall.userData.update(dt, t);
      orbs.forEach((o) => { const a = t * o.sp + o.i * 2; o.orb.position.set(Math.cos(a) * o.r, 1.6 + Math.sin(a) * o.r * Math.sin(o.ring.rotation.x - Math.PI / 2), Math.sin(a) * o.r * 0.5); });
      hourglass.rotation.z = reduced ? 0 : Math.sin(t * 0.4) * 0.15;
      [w1, w2].forEach((g, i) => {
        const key = i ? "w2" : "w1";
        const hl = hovered === key || focusKey === key;
        const s = hl ? 1.07 : 1;
        g.scale.lerp(new THREE.Vector3(s, s, s), Math.min(1, dt * 5));
        if (!reduced) g.position.y = (i ? 0.2 : 0) + Math.sin(t * 0.7 + i * 1.7) * 0.12;
      });
      sats.forEach((s, i) => { if (!reduced) s.rotation.y += dt * 0.2; if (!reduced) s.position.y = 1.4 + i * 0.5 + Math.sin(t + i) * 0.1; });
      portal.userData.ringMat.emissiveIntensity = hovered === "w2" ? 0.9 : 0.35;
      const tx = focusKey === "w1" ? -sep * 0.35 : focusKey === "w2" ? sep * 0.35 : 0;
      camera.position.x += (camBase.x + tx + (reduced ? 0 : Math.sin(t * 0.2) * 0.4) - camera.position.x) * Math.min(1, dt * 2);
      look.x += (tx - look.x) * Math.min(1, dt * 2);
      camera.lookAt(look);
    });
    return { focus(k) { focusKey = k; }, dispose: S.dispose };
  }

  // ======================= DREAM REALM HUB (World 02) =======================
  const REALM_LAYOUT = {
    plaza: { pos: [0, 0, 0], r: 2.6, top: "#F5E8CE", rock: "#D7B9C9", color: "#F7C96B" },
    atelier: { pos: [-7, 1.4, -3.5], r: 1.8, top: "#F8D3DC", rock: "#C9A9C3", color: "#F28E75" },
    forge: { pos: [7, 1.1, -3.8], r: 1.9, top: "#BFE3D3", rock: "#A9A6C9", color: "#83B8A5" },
    shrine: { pos: [-4.6, 3.2, -10], r: 1.5, top: "#F1E3B4", rock: "#B9A2C6", color: "#A94F70" },
    sanctuary: { pos: [5, 3.6, -11], r: 1.6, top: "#CFDDF4", rock: "#A39ACB", color: "#789ACB" },
  };

  function mountRealm(el, opts) {
    opts = opts || {};
    if (!el || !available()) return null;
    let hovered = null, focused = opts.focus || "plaza";
    const S = createStage(el, {
      fov: isSmall() ? 56 : 44, onContextLost: opts.onContextLost,
      onHover: (k) => { hovered = k; },
      onPick: (k) => { api.flyTo(k); if (opts.onSelect) opts.onSelect(k); },
    });
    const { scene, camera } = S;
    scene.fog = new THREE.Fog(col("#F4DCE6"), 24, 95);
    scene.add(skyDome(["#7F9FE0", "#F2C9D8", "#FFE9CF", "#FFD98A"]));
    addLights(scene, "#FFE3B8", "#FDF1FF", "#D9C2D8", 1.2);
    const groups = {};
    Object.entries(REALM_LAYOUT).forEach(([key, L]) => {
      const g = new THREE.Group(); g.position.set(L.pos[0], L.pos[1], L.pos[2]); g.userData.pick = key; g.userData.base = L.pos[1];
      g.add(island(L.r, L.top, L.rock));
      if (key === "plaza") {
        const ring = portalRing(1.5, ["#F7C96B", "#F28E75", "#FFF8E6", "#A94F70"]); ring.position.y = 1.8; g.add(ring); g.userData.portal = ring;
        for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.9, 8), new THREE.MeshStandardMaterial({ color: "#FFF4E2", roughness: 0.4 })); const a = (i / 6) * Math.PI * 2; p.position.set(Math.cos(a) * 2.1, 0.5, Math.sin(a) * 2.1); g.add(p); const orb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshStandardMaterial({ color: "#F7C96B", emissive: col("#F7C96B"), emissiveIntensity: 1 })); orb.position.set(p.position.x, 1.05, p.position.z); g.add(orb); }
      } else if (key === "atelier") {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: "#FFE6EC", roughness: 0.1, transmission: 0.5, thickness: 0.2, clearcoat: 1 }));
        dome.position.y = 0.12; g.add(dome);
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshStandardMaterial({ color: "#F7C96B", emissive: col("#F7C96B"), emissiveIntensity: 1.2 })); star.position.y = 1.4; star.userData.spin = 1; g.add(star);
      } else if (key === "forge") {
        const anvil = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 0.6, 6), new THREE.MeshStandardMaterial({ color: "#6F7FA8", metalness: 0.6, roughness: 0.35 })); anvil.position.y = 0.4; g.add(anvil);
        const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshStandardMaterial({ color: "#83B8A5", emissive: col("#83B8A5"), emissiveIntensity: 0.6, wireframe: true })); globe.position.y = 1.4; globe.userData.spin = 0.5; g.add(globe);
      } else if (key === "shrine") {
        const torii = new THREE.Group();
        const red = new THREE.MeshStandardMaterial({ color: "#A94F70", roughness: 0.45 });
        [-0.55, 0.55].forEach((x) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.4, 10), red); p.position.set(x, 0.7, 0); torii.add(p); });
        const beam = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.16), red); beam.position.y = 1.42; torii.add(beam);
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), new THREE.MeshStandardMaterial({ color: "#F7C96B", emissive: col("#F7C96B"), emissiveIntensity: 0.6, metalness: 0.5, roughness: 0.3 })); box.position.y = 0.6; box.userData.spin = 0.8;
        g.add(torii, box);
      } else if (key === "sanctuary") {
        for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.6 + i * 0.25, 0.2), new THREE.MeshStandardMaterial({ color: "#EAF0FF", roughness: 0.3 })); const a = (i / 5) * Math.PI * 2; s.position.set(Math.cos(a) * 0.8, (0.6 + i * 0.25) / 2 + 0.1, Math.sin(a) * 0.8); g.add(s); }
        const echo = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 8, 48), new THREE.MeshBasicMaterial({ color: "#789ACB" })); echo.rotation.x = Math.PI / 2; echo.position.y = 1.2; echo.userData.pulse = true; g.add(echo);
      }
      const beacon = lightBeam(L.color, 6, 0.6); beacon.position.y = 3; g.add(beacon); g.userData.beacon = beacon;
      scene.add(g); groups[key] = g; S.addHitbox(g, 3, 2.8, 2.8, 0.6);
    });
    if (window.WhatIfAssetsV2) {
      window.WhatIfAssetsV2.ready().then(() => window.WhatIfAssetsV2.loadEnv("w2_dream_realm_hub", 4.6)).then((env) => {
        if (!env || S.isDisposed()) return;
        env.position.y = 0.12;
        groups.plaza.add(env);
        groups.plaza.userData.portal.position.set(0, 2.3, -1.4);
        groups.plaza.userData.portal.scale.setScalar(0.7);
      }).catch(() => {});
    }
    const P = (k) => new THREE.Vector3(...REALM_LAYOUT[k].pos);
    [["plaza", "atelier"], ["plaza", "forge"], ["atelier", "shrine"], ["forge", "sanctuary"], ["shrine", "sanctuary"]].forEach(([a, b]) => scene.add(lightBridge(P(a).add(new THREE.Vector3(0, 0.2, 0)), P(b).add(new THREE.Vector3(0, 0.2, 0)), "#FFE3A8")));
    const falls = [lightFall(7, 1.2, "#F7C96B"), lightFall(6, 0.9, "#A9DCC6")];
    falls[0].position.set(-1.6, -3.4, 1.6); falls[1].position.set(7.8, -2.6, -2.6);
    falls.forEach((f) => scene.add(f));
    for (let i = 0; i < 10; i++) { const c = cloud(1 + Math.random() * 1.2, i % 3 ? "#FFFFFF" : "#FBE7F0"); c.position.set((Math.random() - 0.5) * 50, -4 - Math.random() * 3, -4 - Math.random() * 26); scene.add(c); }
    const stars = particles(260, [40, 16, 30, -2], ["#F7C96B", "#F28E75", "#83B8A5", "#789ACB", "#FFFFFF"], 0.09, { additive: true });
    scene.add(stars);

    // Camera rig: orbit-ish around focus island; WASD/arrows pan
    const camOffset = new THREE.Vector3(0, 3.4, isSmall() ? 11.5 : 9.5);
    const target = P(focused).clone();
    const lookAt = target.clone();
    camera.position.copy(target.clone().add(camOffset));
    const pan = new THREE.Vector3();
    const keys = {};
    const onKey = (e) => {
      const tag = (e.target && e.target.tagName) || "";
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      const k = e.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].indexOf(k) < 0) return;
      keys[k] = e.type === "keydown";
      if (e.type === "keydown" && opts.captureKeys !== false) e.preventDefault();
    };
    window.addEventListener("keydown", onKey); window.addEventListener("keyup", onKey);

    S.onFrame((dt, t, reduced) => {
      if (!reduced) stars.userData.update(dt, t);
      if (!reduced) falls.forEach((f) => f.userData.update(dt, t));
      Object.entries(groups).forEach(([k, g], i) => {
        if (!reduced) g.position.y = g.userData.base + Math.sin(t * 0.6 + i * 1.3) * 0.15;
        const on = k === hovered || k === focused;
        g.userData.beacon.material.opacity = on ? 0.2 : 0.06;
        if (!reduced) g.traverse((o) => { if (o.userData.spin) o.rotation.y += dt * o.userData.spin; if (o.userData.pulse) { const s = 1 + ((t * 0.6) % 1) * 1.2; o.scale.set(s, s, s); o.material.opacity = 1 - ((t * 0.6) % 1); o.material.transparent = true; } });
        if (!reduced && g.userData.portal) g.userData.portal.userData.update(dt, t);
      });
      const sp = 6 * dt;
      if (keys.w || keys.arrowup) pan.z -= sp; if (keys.s || keys.arrowdown) pan.z += sp;
      if (keys.a || keys.arrowleft) pan.x -= sp; if (keys.d || keys.arrowright) pan.x += sp;
      pan.x = Math.max(-10, Math.min(10, pan.x)); pan.z = Math.max(-12, Math.min(6, pan.z));
      const goal = target.clone().add(pan);
      lookAt.lerp(goal, Math.min(1, dt * 2.2));
      const camGoal = goal.clone().add(camOffset);
      if (!reduced) camGoal.x += Math.sin(t * 0.15) * 0.6;
      camera.position.lerp(camGoal, Math.min(1, dt * 1.8));
      camera.lookAt(lookAt.x, lookAt.y + 0.8, lookAt.z);
    });
    const api = {
      flyTo(k) {
        if (!REALM_LAYOUT[k]) return;
        focused = k; target.copy(P(k)); pan.set(0, 0, 0);
        if (opts.onFocus) opts.onFocus(k);
      },
      dispose() { window.removeEventListener("keydown", onKey); window.removeEventListener("keyup", onKey); S.dispose(); },
    };
    return api;
  }

  // ======================= STORY LIBRARY PORTALS =======================
  function mountPortals(el, opts) {
    opts = opts || {};
    if (!el || !available()) return null;
    const stories = opts.stories || [];
    const genres = opts.genres || {};
    let active = Math.max(0, Math.min(stories.length - 1, opts.active || 0));
    const S = createStage(el, { fov: isSmall() ? 54 : 40, onContextLost: opts.onContextLost, onPick: (i) => { if (i === active) { if (opts.onEnter) opts.onEnter(i); } else { api.setActive(i); if (opts.onSelect) opts.onSelect(i); } } });
    const { scene, camera } = S;
    const gOf = (i) => genres[(stories[i] || {}).genre] || { palette: ["#F7C96B", "#F28E75", "#FFFFFF", "#789ACB"], stage: { sky: ["#9FBFF0", "#F8D9D2", "#FFF1DC"], sun: "#FFE7C2" } };
    const sky = skyDome(gOf(active).stage.sky.concat([gOf(active).stage.sun]));
    scene.add(sky);
    scene.fog = new THREE.Fog(col(gOf(active).stage.fog || "#F8E4E8"), 20, 70);
    const lights = addLights(scene, "#FFF0D8", "#FFF6F0", "#E8D2DC", 1.1);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(26, 48), new THREE.MeshStandardMaterial({ color: "#F6ECE4", roughness: 0.3, metalness: 0.1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.01; floor.receiveShadow = true; scene.add(floor);
    const portals = stories.map((s, i) => {
      const g = genres[s.genre] || gOf(i);
      const p = portalRing(1.15, [g.accent || g.palette[0], g.palette[0], g.glow || "#FFFFFF", g.palette[2] || g.palette[1]]);
      p.userData.pick = i;
      const kit = genreKit(s.genre, 0.42); kit.position.set(0, -1.05, 0.5); p.add(kit); p.userData.kit = kit;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, 0.22, 32), new THREE.MeshStandardMaterial({ color: "#FFF6EC", roughness: 0.3 })); ped.position.y = -1.22; p.add(ped);
      scene.add(p); S.addHitbox(p, 2.4, 2.6, 0.7, 0);
      return p;
    });
    authoredKit(S, "w2_genre_portals_kit", root => {
      portals.forEach((portal, i) => {
        const model = root.getObjectByName("Portal_" + stories[i].genre)?.clone(true);
        if (!model) return;
        model.position.set(0, 0, 0);
        const box = new THREE.Box3().setFromObject(model);
        model.scale.multiplyScalar(2.6 / (box.max.y - box.min.y || 1));
        model.position.sub(box.setFromObject(model).getCenter(new THREE.Vector3()));
        portal.children.forEach(child => { child.visible = false; });
        portal.add(model);
      });
    });
    const pts = particles(200, [22, 7, 10, -0.5], ["#FFFFFF", "#F7C96B", "#F3B9A9", "#A99BE8"], 0.07, { additive: true });
    scene.add(pts);
    camera.position.set(0, 1.6, isSmall() ? 8.6 : 7);
    const skyU = sky.userData.uniforms;
    const goalSky = [col("#000"), col("#000"), col("#000")];
    const retint = () => {
      const g = gOf(active);
      goalSky[0].set(g.stage.sky[0]); goalSky[1].set(g.stage.sky[1]); goalSky[2].set(g.stage.sky[2]);
      lights.sun.color.set(g.stage.sun || "#FFF0D8");
    };
    retint();
    S.onFrame((dt, t, reduced) => {
      if (!reduced) pts.userData.update(dt, t);
      skyU.top.value.lerp(goalSky[0], dt * 2); skyU.mid.value.lerp(goalSky[1], dt * 2); skyU.bot.value.lerp(goalSky[2], dt * 2);
      scene.fog.color.lerp(goalSky[1], dt * 2);
      const n = portals.length;
      portals.forEach((p, i) => {
        let d = i - active;
        if (d > n / 2) d -= n; if (d < -n / 2) d += n;
        const ang = d * (isSmall() ? 0.62 : 0.5);
        const R = 7.5;
        const gx = Math.sin(ang) * R, gz = -Math.cos(ang) * R + R - (d === 0 ? 0 : 1.2);
        p.position.x += (gx - p.position.x) * Math.min(1, dt * 4);
        p.position.z += (gz - p.position.z) * Math.min(1, dt * 4);
        p.position.y = 1.6 + (reduced ? 0 : Math.sin(t + i) * 0.06);
        p.rotation.y = -ang * 0.6;
        const s = d === 0 ? 1.18 : 0.78;
        p.scale.lerp(new THREE.Vector3(s, s, s), Math.min(1, dt * 4));
        p.userData.uniforms.glow.value = d === 0 ? 1 : 0.55;
        p.userData.ringMat.emissiveIntensity = d === 0 ? 0.8 : 0.25;
        if (!reduced) p.userData.update(dt, t);
        if (!reduced) p.userData.kit.userData.update(dt, t);
        p.userData.kit.rotation.y = reduced ? 0 : Math.sin(t * 0.3 + i) * 0.4;
      });
      camera.lookAt(0, 1.45, 0);
    });
    const api = {
      setActive(i) { active = ((i % portals.length) + portals.length) % portals.length; retint(); },
      dispose: S.dispose,
    };
    return api;
  }

  // ======================= STORY GAMEPLAY STAGE (2.5D) =======================
  function mountStoryStage(el, opts) {
    opts = opts || {};
    if (!el || !available()) return null;
    // overlay=true: a painted background exists behind the canvas, so render only light beams,
    // particles and gentle camera drift on a transparent canvas (2.5D parallax over the painting).
    const overlay = !!opts.overlay;
    const S = createStage(el, { fov: 40, alpha: overlay, onContextLost: opts.onContextLost, shadows: !isSmall() && !overlay });
    const { scene, camera } = S;
    if (overlay) S.renderer.setClearColor(0x000000, 0);
    let stage = opts.stage || {};
    const sky = skyDome((stage.sky || ["#BFE3FA", "#FFE7EE", "#FFF6E8"]).concat([stage.sun || "#FFF1D6"]));
    scene.add(sky);
    scene.fog = new THREE.Fog(col(stage.fog || "#FFE9EF"), 14, 60);
    const lights = addLights(scene, stage.sun || "#FFF1D6", "#FFFFFF", stage.ground || "#E9D9C4", 1.3);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ color: stage.ground || "#E9D9C4", roughness: 0.8 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    let kitBack = null, kitL = null, kitR = null, pts = null;
    const beams = [lightBeam(stage.sun || "#FFF1D6", 14, 2.2), lightBeam(stage.rim || "#FFFFFF", 12, 1.6)];
    beams[0].position.set(-4, 6, -6); beams[0].rotation.z = 0.35; beams[1].position.set(5, 5.5, -8); beams[1].rotation.z = -0.3;
    beams.forEach((b) => scene.add(b));
    const PCOL = { petals: ["#FFD6DE", "#F9C6D3", "#FFFFFF"], bokeh: ["#FFD6A8", "#F8B7A6", "#FFF0E6"], lanterns: ["#F4C784", "#F3A24A", "#FFE2A6"], sparks: ["#A6F0DD", "#F7C96B", "#C9B8F2"], data: ["#77D5DE", "#A99BE8", "#F4EFFF"], sunmotes: ["#FFD39A", "#FFF1DC", "#F7C96B"] };
    sky.visible = !overlay; ground.visible = !overlay;
    if (overlay) scene.fog = null;
    let stageModel, revision = 0;
    const build = (genre, st) => {
      const current = ++revision;
      if (stageModel) scene.remove(stageModel);
      authoredKit(S, "stage_" + genre, root => {
        if (revision !== current) return;
        stageModel = root.clone(true);
        stageModel.position.set(0, 0, -6);
        scene.add(stageModel);
        kitBack.visible = kitL.visible = kitR.visible = false;
      });
      [kitBack, kitL, kitR, pts].forEach((o) => { if (o) { scene.remove(o); o.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); } });
      kitBack = genreKit(genre, 2.2); kitBack.position.set(0, 0, -9);
      kitL = genreKit(genre, 1.1); kitL.position.set(-6.5, 0, -4); kitL.rotation.y = 0.5;
      kitR = genreKit(genre, 1.1); kitR.position.set(6.5, 0, -4.5); kitR.rotation.y = -0.5;
      [kitBack, kitL, kitR].forEach((k) => { k.visible = !overlay; });
      const pc = PCOL[st.particles] || PCOL.petals;
      pts = particles(st.particles === "lanterns" ? 90 : 180, [22, 10, 14, 0], pc, st.particles === "lanterns" ? 0.22 : 0.1, { additive: st.particles !== "petals", fall: st.particles === "petals" });
      scene.add(kitBack, kitL, kitR, pts);
      sky.userData.uniforms.top.value.set(st.sky[0]); sky.userData.uniforms.mid.value.set(st.sky[1]); sky.userData.uniforms.bot.value.set(st.sky[2]); sky.userData.uniforms.sunCol.value.set(st.sun || "#FFF1D6");
      if (scene.fog) scene.fog.color.set(st.fog || st.sky[1]);
      ground.material.color.set(st.ground || "#E9D9C4");
      lights.sun.color.set(st.sun || "#FFF1D6");
      beams[0].material.color.set(st.sun || "#FFF1D6"); beams[1].material.color.set(st.rim || "#FFFFFF");
      stage = st;
    };
    build(opts.genre || "school", stage.sky ? stage : { sky: ["#BFE3FA", "#FFE7EE", "#FFF6E8"], particles: "petals" });
    camera.position.set(0, 1.9, 7.5);
    let push = 0, pushGoal = 0;
    S.onFrame((dt, t, reduced) => {
      if (!reduced && pts) pts.userData.update(dt, t);
      if (!reduced) [kitBack, kitL, kitR].forEach((k) => k && k.userData.update(dt, t));
      beams.forEach((b, i) => { b.material.opacity = 0.06 + Math.sin(t * 0.5 + i) * 0.025; });
      push += (pushGoal - push) * Math.min(1, dt * 2);
      pushGoal *= Math.pow(0.4, dt);
      camera.position.x = reduced ? 0 : Math.sin(t * 0.12) * 0.6;
      camera.position.z = 7.5 - push;
      camera.position.y = 1.9 + (reduced ? 0 : Math.sin(t * 0.2) * 0.08);
      camera.lookAt(0, 1.6, -2);
    });
    return {
      setGenre(g, st) { build(g, st || stage); },
      pulse(kind) { pushGoal = kind === "choice" ? 1.2 : kind === "twist" ? 2 : 0.5; },
      dispose: S.dispose,
    };
  }

  // ======================= CHARACTER ROOM AVATAR TURNTABLE =======================
  function mountAvatar(el, opts) {
    opts = opts || {};
    if (!el || !available()) return null;
    const S = createStage(el, { fov: 30, alpha: true, onContextLost: opts.onContextLost, shadows: false });
    const { scene, camera } = S;
    S.renderer.setClearColor(0x000000, 0);
    addLights(scene, "#FFF1DC", "#FFFFFF", "#F3D8E0", 1.2);
    const rim = new THREE.DirectionalLight(col("#A99BE8"), 0.8); rim.position.set(-4, 3, -4); scene.add(rim);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1, 0.16, 48), new THREE.MeshStandardMaterial({ color: "#FFF4E6", roughness: 0.35 }));
    ped.position.y = -0.08; scene.add(ped);
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.05, 64), new THREE.MeshBasicMaterial({ color: "#F7C96B", transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
    halo.rotation.x = -Math.PI / 2; halo.position.y = 0.01; scene.add(halo);
    const holder = new THREE.Group(); scene.add(holder);
    const A = window.DreamlifeArt;
    let glb = null;
    const mats = {
      skin: new THREE.MeshStandardMaterial({ roughness: 0.6 }),
      hair: new THREE.MeshStandardMaterial({ roughness: 0.45 }),
      outfit: new THREE.MeshStandardMaterial({ roughness: 0.55 }),
      accent: new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 }),
      eye: new THREE.MeshStandardMaterial({ roughness: 0.2 }),
    };
    if (window.WhatIfAssetsV2) [mats.skin, mats.hair, mats.outfit].forEach((m) => window.WhatIfAssetsV2.addAnimeRim(m, 0xFFE9C9));
    const fig = new THREE.Group();
    const body = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.22, 0], [0.24, 0.5], [0.2, 0.75], [0.27, 1.05], [0.24, 1.22], [0.08, 1.3], [0, 1.3]].map((p) => new THREE.Vector2(p[0], p[1])), 24), mats.outfit);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24), mats.skin); head.position.y = 1.5; head.scale.set(1, 1.08, 1);
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.215, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.62), mats.hair); hairCap.position.y = 1.52; hairCap.rotation.x = -0.25;
    const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.5, 20, 1, true, Math.PI * 0.6, Math.PI * 0.8), mats.hair); hairBack.position.set(0, 1.3, -0.02); hairBack.rotation.y = Math.PI;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), mats.eye); eyeL.position.set(-0.07, 1.5, 0.18); eyeL.scale.set(1, 1.35, 0.4);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.07;
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.03, 8, 32), mats.accent); sash.rotation.x = Math.PI / 2; sash.position.y = 0.78;
    fig.add(body, head, hairCap, hairBack, eyeL, eyeR, sash);
    holder.add(fig);
    let revision = 0;
    const setLook = (look, id) => {
      const current = ++revision;
      if (glb) { holder.remove(glb.group); glb.dispose(); glb = null; }
      fig.visible = true;
      const assets = window.WhatIfAssetsV2;
      const rel = assets?.CHARACTER_ASSET_REGISTRY[id]?.glb;
      const bytes = (window.WI_V2_ASSET_BYTES || {})[rel];
      if (rel && (bytes > 0 && bytes < 750000 || !lowPower() || /[?&]glb=1\b/.test(location.search))) {
        assets.ready().then(() => assets.loadCharacter(id)).then(c => {
          if (!c) return;
          if (S.isDisposed() || current !== revision) { c.dispose(); return; }
          const colors = {body: mats.outfit.color, sleeve: mats.outfit.color, hair: mats.hair.color,
            head: mats.skin.color, neck: mats.skin.color, hand: mats.skin.color};
          c.group.traverse(node => {
            for (const material of [].concat(node.material || [])) {
              const tint = colors[material.name];
              if (tint) material.color.copy(tint);
            }
          });
          glb = c; holder.add(c.group); fig.visible = false;
        });
      }
      const L = A ? A.normalizeLook(look) : look;
      if (!A) return;
      mats.skin.color.set(A.SKIN_TONES[L.skin].base);
      mats.hair.color.set(A.HAIR_COLORS[L.hairColor][1]);
      mats.outfit.color.set(L.outfitTint || A.OUTFIT_COLORS[L.outfit][0]);
      mats.accent.color.set(A.OUTFIT_COLORS[L.outfit][2]);
      mats.eye.color.set(A.EYE_COLORS[L.eyeColor][1]);
      hairBack.visible = ["long", "wavy", "twintails", "ponytail"].indexOf(L.hairStyle) >= 0;
      hairBack.scale.y = L.hairStyle === "long" || L.hairStyle === "wavy" ? 1.6 : 1;
      hairBack.position.y = L.hairStyle === "long" || L.hairStyle === "wavy" ? 1.18 : 1.3;
    };
    setLook(opts.look || {}, opts.characterId);
    camera.position.set(0, 1.15, 4.4);
    S.onFrame((dt, t, reduced) => {
      holder.rotation.y += dt * (reduced ? 0 : 0.45);
      if (!glb) fig.position.y = Math.sin(t * 1.6) * 0.012;
      else if (!reduced) glb.update(dt);
      halo.material.opacity = 0.45 + Math.sin(t * 1.5) * 0.15;
      camera.lookAt(0, 0.95, 0);
    });
    return { setLook, dispose() { if (glb) glb.dispose(); S.dispose(); } };
  }

  window.Dreamlife3D = { available, mountDoors, mountTwinHub, mountRealm, mountPortals, mountStoryStage, mountAvatar, REALM_KEYS, genreKit };
})();
