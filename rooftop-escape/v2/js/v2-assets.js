import * as THREE from 'three';

/* =====================================================================
   ROOFTOP ESCAPE V2 — PBR, GLTF PROP, RIGGED CHARACTER & VIEWMODEL ENGINE
   Designed to preserve 100% of V1's pitch-black horror lighting, fixed
   per-floor light inventory, 0.5m BFS nav-grid, and Node _sim compatibility.
===================================================================== */

export const IS_BROWSER =
  typeof window !== 'undefined' &&
  typeof document !== 'undefined' &&
  typeof Image !== 'undefined' &&
  !globalThis.__el;

const ASSET_ROOT = 'assets/v2';

const PBR_SETS = {
  wall: 'corridor_wall_grime',
  floor: 'classroom_tile_stained',
  ceil: 'acoustic_ceiling_dirty',
  stair: 'rusted_stairwell_metal',
  board: 'barricade_wood_planks',
  blood: 'blood_decal_alpha',
  roof: 'rooftop_wet_asphalt',
};

const CHAR_FILES = {
  student_m: 'models/characters/infected_student_m.glb',
  student_f: 'models/characters/infected_student_f.glb',
  crawler: 'models/characters/infected_crawler.glb',
  screamer: 'models/characters/infected_screamer.glb',
  brute: 'models/characters/infected_brute.glb',
  watcher: 'models/characters/the_watcher.glb',
  boss: 'models/characters/boss_butcher.glb',
  jieun: 'models/characters/jieun.glb',
  park: 'models/characters/mr_park.glb',
  bot: 'models/characters/helper_bot.glb',
};

const PROP_FILES = {
  ammo_crate: 'models/props/ammo_crate.glb',
  cctv_console: 'models/props/cctv_console.glb',
  crowbar_pickup: 'models/props/crowbar_pickup.glb',
  desk_chair_kr: 'models/props/desk_chair_kr.glb',
  diesel_generator: 'models/props/diesel_generator.glb',
  electrical_breaker: 'models/props/electrical_breaker.glb',
  flashlight_pickup: 'models/props/flashlight_pickup.glb',
  lab_bench_jars: 'models/props/lab_bench_jars.glb',
  locker_bank: 'models/props/locker_bank.glb',
  medkit_box: 'models/props/medkit_box.glb',
  signal_flare: 'models/props/signal_flare.glb',
  smg_pickup: 'models/props/smg_pickup.glb',
  helicopter_uh60: 'models/helicopter_uh60.glb',
};

const VM_FILES = {
  crowbar_fp: 'models/viewmodel/crowbar_fp.glb',
  smg_fp: 'models/viewmodel/smg_fp.glb',
  flashlight_fp: 'models/viewmodel/flashlight_fp.glb',
  flare_fp: 'models/viewmodel/flare_fp.glb',
  medkit_fp: 'models/viewmodel/medkit_fp.glb',
};

const WEBTOON_FILES = {
  prologue_1: 'webtoon/prologue_1.jpg',
  prologue_2: 'webtoon/prologue_2.jpg',
  prologue_3: 'webtoon/prologue_3.jpg',
  prologue_4: 'webtoon/prologue_4.jpg',
  ch_f2_cctv: 'webtoon/ch_f2_cctv.jpg',
  ch_f3_labs: 'webtoon/ch_f3_labs.jpg',
  ch_f5_quarantine: 'webtoon/ch_f5_quarantine.jpg',
  ch_f7_rooftop: 'webtoon/ch_f7_rooftop.jpg',
  jieun_clue_1: 'webtoon/jieun_clue_1.jpg',
  jieun_clue_2: 'webtoon/jieun_clue_2.jpg',
  jieun_clue_3: 'webtoon/jieun_clue_3.jpg',
  jieun_clue_4: 'webtoon/jieun_clue_4.jpg',
  ending_duo: 'webtoon/ending_duo.jpg',
  ending_solo: 'webtoon/ending_solo.jpg',
  ending_liftoff: 'webtoon/ending_liftoff.jpg',
};

const CCTV_FILES = {
  0: 'cctv/cam1.webp',
  1: 'cctv/cam1.webp',
  2: 'cctv/cam3.webp',
  3: 'cctv/cam3.webp',
  4: 'cctv/cam5.webp',
  5: 'cctv/cam5.webp',
  6: 'cctv/cam7.webp',
  7: 'cctv/cam7.webp',
};

let _GLTFLoader = null;
let _SkeletonUtils = null;

export const V2 = {
  ready: false,
  loadingPromise: null,
  pbrRaw: {},
  charGltf: {},
  propGltf: {},
  vmGltf: {},
  webtoons: {},
  cctvImgs: {},
  flashlightCookie: null,

  /* Preload images early (non-blocking) for cutscenes & CCTV */
  preloadImages() {
    if (!IS_BROWSER) return;
    for (const [k, rel] of Object.entries(WEBTOON_FILES)) {
      if (this.webtoons[k]) continue;
      const img = new Image();
      img.decoding = 'async';
      img.src = `${ASSET_ROOT}/${rel}`;
      this.webtoons[k] = img;
    }
    const seenCctv = new Map();
    for (const [fl, rel] of Object.entries(CCTV_FILES)) {
      if (seenCctv.has(rel)) {
        this.cctvImgs[fl] = seenCctv.get(rel);
        continue;
      }
      const img = new Image();
      img.decoding = 'async';
      img.src = `${ASSET_ROOT}/${rel}`;
      seenCctv.set(rel, img);
      this.cctvImgs[fl] = img;
    }
  },

  /* Preload all 21 PBR textures + 28 GLBs with progress callback */
  async preloadAll(onProgress) {
    if (!IS_BROWSER) {
      this.ready = false;
      return false;
    }
    if (this.ready) return true;
    if (this.loadingPromise) return this.loadingPromise;

    this.preloadImages();

    this.loadingPromise = (async () => {
      try {
        const [{ GLTFLoader }, SkeletonUtils] = await Promise.all([
          import('three/addons/loaders/GLTFLoader.js'),
          import('three/addons/utils/SkeletonUtils.js'),
        ]);
        _GLTFLoader = GLTFLoader;
        _SkeletonUtils = SkeletonUtils;

        const gltfLoader = new _GLTFLoader();
        const texLoader = new THREE.TextureLoader();

        const tasks = [];
        let done = 0;
        const bump = (label) => {
          done++;
          if (onProgress) onProgress(done, tasks.length, label);
        };

        // 1. 7 PBR texture triplets (21 textures)
        for (const [key, base] of Object.entries(PBR_SETS)) {
          for (const ch of ['albedo', 'normal', 'roughness']) {
            tasks.push(
              new Promise((resolve) => {
                const url = `${ASSET_ROOT}/textures/${base}_${ch}.png`;
                texLoader.load(
                  url,
                  (tex) => {
                    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
                    tex.colorSpace = ch === 'albedo' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
                    tex.anisotropy = 4;
                    this.pbrRaw[key] = this.pbrRaw[key] || {};
                    this.pbrRaw[key][ch] = tex;
                    bump(base);
                    resolve();
                  },
                  undefined,
                  () => {
                    bump(base);
                    resolve();
                  }
                );
              })
            );
          }
        }

        // Helper to normalize & sanitize loaded GLTF materials for dark interior horror
        const loadGlb = (bucket, key, rel, isChar = false, isInteriorProp = false) =>
          new Promise((resolve) => {
            gltfLoader.load(
              `${ASSET_ROOT}/${rel}`,
              (gltf) => {
                this._sanitizeGltf(gltf, key, isChar, isInteriorProp);
                bucket[key] = gltf;
                bump(key);
                resolve();
              },
              undefined,
              (err) => {
                console.warn('[V2 GLB load warning]', rel, err);
                bump(key);
                resolve();
              }
            );
          });

        // 2. 10 Rigged character GLBs
        for (const [k, rel] of Object.entries(CHAR_FILES)) {
          tasks.push(loadGlb(this.charGltf, k, rel, true, false));
        }
        // 3. 12 School props + 1 UH-60 Helicopter
        for (const [k, rel] of Object.entries(PROP_FILES)) {
          tasks.push(loadGlb(this.propGltf, k, rel, false, k !== 'helicopter_uh60'));
        }
        // 4. 5 Slim FPS Weapon/Tool GLBs
        for (const [k, rel] of Object.entries(VM_FILES)) {
          tasks.push(loadGlb(this.vmGltf, k, rel, false, true));
        }

        await Promise.all(tasks);
        this.ready = true;
        return true;
      } catch (err) {
        console.warn('[V2 preload fallback]', err);
        this.ready = false;
        return false;
      }
    })();

    return this.loadingPromise;
  },

  _sanitizeGltf(gltf, key, isChar, isInteriorProp) {
    if (!gltf || !gltf.scene) return;
    const box = new THREE.Box3().setFromObject(gltf.scene);
    gltf.userData = gltf.userData || {};
    gltf.userData.bbox = box;

    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = isChar;
      o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        // Clamp interior metallic <= 0.36 (GEMINI.md Rule #3.5) so props don't turn pitch-black without bright IBL
        if (isInteriorProp || isChar) {
          if (typeof m.metalness === 'number') m.metalness = Math.min(m.metalness, 0.36);
          if (typeof m.roughness === 'number') m.roughness = Math.max(m.roughness, 0.30);
        }
        // Fix layered hair cards (alpha-cutout MASK instead of sorting-prone transparent BLEND in fog)
        if (m.name && /wispy|hair|cutout/i.test(m.name)) {
          m.alphaTest = 0.28;
          m.transparent = false;
          m.depthWrite = true;
          m.side = THREE.DoubleSide;
        }
        // Keep character skin/uniform dark-grounded under close flashlight (no plastic white blowout)
        if (isChar && m.map) {
          if (key === 'bot') {
            m.color.setHex(0xd8e0e8);
          } else if (key === 'jieun' || key === 'park') {
            m.color.setHex(0xd4cec4);
          } else {
            m.color.setHex(0xc2bcb2);
          }
          // Boost infected eye emissive texture so eyes pierce the dark corridor like V1 hero.jpg!
          if (m.emissiveMap && key !== 'bot') {
            m.emissive.setHex(key === 'boss' ? 0xffa020 : (key === 'watcher' ? 0xdde8ff : 0xff2b18));
            m.emissiveIntensity = key === 'boss' ? 3.2 : 2.6;
          } else if (m.emissiveMap && key === 'bot') {
            m.emissive.setHex(0x28d8ff);
            m.emissiveIntensity = 2.2;
          }
        }
        m.needsUpdate = true;
      }
    });
  },

  /* Clone a tiled PBR texture set with independent repeat values */
  pbrMaps(setKey, rx = 1, ry = 1, normalStrength = 0.85) {
    const raw = this.pbrRaw[setKey];
    if (!raw || !raw.albedo) return null;
    const cl = (t, isSrgb) => {
      if (!t) return null;
      const c = t.clone();
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(rx, ry);
      c.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      c.anisotropy = 4;
      c.needsUpdate = true;
      return c;
    };
    const out = {
      map: cl(raw.albedo, true),
    };
    if (raw.normal) {
      out.normalMap = cl(raw.normal, false);
      out.normalScale = new THREE.Vector2(normalStrength, normalStrength);
    }
    if (raw.roughness) {
      out.roughnessMap = cl(raw.roughness, false);
    }
    return out;
  },

  /* Dual-cone soft-penumbra IES flashlight cookie map (replaces harsh sharp circle edge) */
  getFlashlightCookie() {
    if (!IS_BROWSER) return null;
    if (this.flashlightCookie) return this.flashlightCookie;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#000';
    x.fillRect(0, 0, 256, 256);
    const g = x.createRadialGradient(128, 128, 4, 128, 128, 124);
    g.addColorStop(0.0, 'rgba(255, 248, 232, 1.0)');
    g.addColorStop(0.32, 'rgba(255, 240, 210, 0.92)');
    g.addColorStop(0.58, 'rgba(240, 216, 178, 0.48)');
    g.addColorStop(0.78, 'rgba(215, 188, 148, 0.22)');
    g.addColorStop(0.88, 'rgba(230, 202, 162, 0.26)'); // subtle realistic flashlight reflector halo
    g.addColorStop(0.96, 'rgba(120, 100, 78, 0.05)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    this.flashlightCookie = t;
    return t;
  },

  /* Clone a 3D static prop, resting its bottom cleanly at local y = 0 */
  cloneProp(key, opts = {}) {
    const gltf = this.propGltf[key];
    if (!gltf || !gltf.scene) return null;
    const clone = gltf.scene.clone(true);
    const bbox = gltf.userData.bbox;
    const wrap = new THREE.Group();
    if (bbox && opts.ground !== false) {
      clone.position.y = -bbox.min.y;
    }
    if (opts.scale) {
      wrap.scale.setScalar(opts.scale);
    }
    if (opts.emissiveBoost) {
      clone.traverse((o) => {
        if (o.isMesh && o.material) {
          o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of ms) {
            m.emissive = new THREE.Color(opts.emissiveColor || 0x2a2218);
            m.emissiveIntensity = opts.emissiveBoost;
          }
        }
      });
    }
    wrap.add(clone);
    wrap.userData.raw = clone;
    wrap.userData.bbox = bbox;
    return wrap;
  },

  /* Clone UH-60 Extraction Helicopter aligned to V1's +X nose convention */
  buildHelicopter() {
    const gltf = this.propGltf.helicopter_uh60;
    if (!gltf || !gltf.scene) return null;
    const root = new THREE.Group();
    const model = gltf.scene.clone(true);
    // GLB nose is +Z, tail is -Z; V1 nose is +X, tail is -X -> rotate +PI/2 around Y!
    model.rotation.y = Math.PI / 2;
    model.position.y = -0.9; // align cabin belly with V1's ladder & searchlight offsets
    model.scale.setScalar(0.82);

    let mainRotor = null;
    let tailRotor = null;
    let searchLens = null;
    model.traverse((o) => {
      if (o.name === 'MainRotor') mainRotor = o;
      else if (o.name === 'TailRotor') tailRotor = o;
      else if (o.name === 'Searchlight lens') searchLens = o;
      if (o.isMesh && o.material) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of ms) {
          if (m.name === 'Airframe enamel') {
            m.color.setHex(0x3a4a3e);
            m.metalness = 0.32;
            m.roughness = 0.46;
            m.emissive.setHex(0x162019);
            m.emissiveIntensity = 0.95;
          }
        }
      }
    });
    root.add(model);
    // Volumetric searchlight cone under the UH-60 belly so it reads dramatically over the stormy rooftop
    const beamCone = new THREE.Mesh(
      new THREE.ConeGeometry(3.2, 10.5, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfff0cc,
        transparent: true,
        opacity: 0.11,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      })
    );
    beamCone.position.set(1.6, -6.1, 0);
    root.add(beamCone);
    return { root, model, mainRotor, tailRotor, searchLens, beamCone };
  },

  /* Build a Slim Bottom-Right FPS Viewmodel from the 5 *_fp.glb assets + Seowon blazer forearm */
  buildSlimViewModel() {
    if (!this.ready) return null;
    const vm = new THREE.Group();

    // Sleek, slim right-hand & Seowon uniform cuff tucked strictly in the bottom-right corner (< 11% screen)
    const forearm = new THREE.Group();
    const blazerMat = new THREE.MeshStandardMaterial({
      color: 0x263830, // Seowon High dark forest-green uniform blazer
      roughness: 0.82,
      metalness: 0.05,
      emissive: 0x09100d,
      emissiveIntensity: 0.55,
    });
    const cuffMat = new THREE.MeshStandardMaterial({
      color: 0xd4cec2,
      roughness: 0.75,
      emissive: 0x161410,
      emissiveIntensity: 0.35,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xc29b7f,
      roughness: 0.72,
      emissive: 0x1d130c,
      emissiveIntensity: 0.42,
    });
    const gloveMat = new THREE.MeshStandardMaterial({
      color: 0x1c1e22,
      roughness: 0.65,
      metalness: 0.15,
      emissive: 0x08090b,
      emissiveIntensity: 0.4,
    });

    const sleeveMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.045, 0.30, 12), blazerMat);
    sleeveMesh.rotation.x = Math.PI / 2;
    sleeveMesh.position.set(0.015, -0.02, 0.18);

    const cuffMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.035, 0.035, 12), cuffMat);
    cuffMesh.rotation.x = Math.PI / 2;
    cuffMesh.position.set(0.012, -0.016, 0.025);

    const palmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.048, 4, 10), gloveMat);
    palmMesh.rotation.x = Math.PI / 2;
    palmMesh.position.set(0.004, -0.014, -0.028);

    const fingersMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.036, 4, 8), skinMat);
    fingersMesh.rotation.z = Math.PI / 2;
    fingersMesh.position.set(-0.006, -0.01, -0.062);

    forearm.add(sleeveMesh, cuffMesh, palmMesh, fingersMesh);
    vm.add(forearm);

    const prepFpWeapon = (key, scale = 1, pos = [0, 0, 0], rot = [0, 0, 0]) => {
      const g = new THREE.Group();
      const gltf = this.vmGltf[key];
      if (gltf && gltf.scene) {
        const cl = gltf.scene.clone(true);
        cl.scale.setScalar(scale);
        cl.position.set(pos[0], pos[1], pos[2]);
        cl.rotation.set(rot[0], rot[1], rot[2]);
        cl.traverse((o) => {
          if (o.isMesh && o.material) {
            o.castShadow = false;
            o.receiveShadow = false;
            const ms = Array.isArray(o.material) ? o.material : [o.material];
            for (const m of ms) {
              m.metalness = Math.min(m.metalness ?? 0.25, 0.42);
              m.roughness = Math.max(m.roughness ?? 0.45, 0.28);
            }
          }
        });
        g.add(cl);
      }
      return g;
    };

    // 1. Crowbar FP (claw forward -Z, angled menacingly in bottom-right)
    vm.crowbar = prepFpWeapon('crowbar_fp', 0.92, [0.0, 0.015, -0.10], [0.34, 0.12, 0.16]);

    // 2. Compact SMG FP (muzzle forward -Z, crisp iron sights)
    vm.pistol = prepFpWeapon('smg_fp', 1.12, [0.0, -0.045, -0.09], [0.04, 0.02, 0.0]);

    // 3. Tactical Flashlight FP (when unarmed)
    vm.torch = prepFpWeapon('flashlight_fp', 1.05, [0.0, 0.006, -0.05], [0.08, 0.0, 0.0]);
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xfff1c0,
      emissive: 0xffe9a8,
      emissiveIntensity: 2.2,
    });
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 12), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.006, -0.188);
    vm.torch.add(lens);
    vm.lens = lens;

    // 4. Slim Left Defensive Fist (only visible during active unarmed jab punch, tucked low otherwise!)
    vm.fist = new THREE.Group();
    const fistGlove = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.045, 4, 10), gloveMat);
    fistGlove.rotation.z = Math.PI / 2;
    fistGlove.position.set(0, 0, -0.05);
    const fistKnuck = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.048, 0.045), skinMat);
    fistKnuck.position.set(0, 0.006, -0.075);
    const fistSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.042, 0.22, 10), blazerMat);
    fistSleeve.rotation.x = Math.PI / 2;
    fistSleeve.position.set(0, -0.01, 0.09);
    vm.fist.add(fistGlove, fistKnuck, fistSleeve);
    vm.fist.position.set(-0.34, -0.22, 0.08);
    vm.fist.rotation.set(0.38, 0.14, 0.08);

    // 5. Optional quick-action Flare & Medkit FP props (shown during flare strike / medkit heal)
    vm.flare = prepFpWeapon('flare_fp', 1.05, [-0.02, 0.02, -0.10], [0.35, 0.1, 0.2]);
    vm.flare.visible = false;
    vm.medkit = prepFpWeapon('medkit_fp', 0.85, [-0.05, 0.01, -0.14], [0.25, 0.2, 0.0]);
    vm.medkit.visible = false;

    vm.add(vm.crowbar, vm.torch, vm.pistol, vm.fist, vm.flare, vm.medkit);
    // Exact V1 slim bottom-right screen framing
    vm.position.set(0.28, -0.28, -0.48);
    vm.rotation.y = -0.13;
    vm.userData.isV2 = true;
    return vm;
  },

  /* Spawn a Rigged Character GLB wrapped to be 100% API-compatible with V1's `parts` & `animateBody` */
  spawnCharacter(opts = {}) {
    if (!this.ready || !_SkeletonUtils) return null;
    const Z = !!opts.zombie;
    const RB = !!opts.robot;
    const ztype = opts.ztype || 'shambler';
    const look = opts.look || (Z ? ztype : RB ? 'robot' : 'player');

    let charKey = null;
    if (RB) {
      charKey = 'bot';
    } else if (look === 'jieun' || ztype === 'jieun') {
      charKey = 'jieun';
    } else if (look === 'park' || ztype === 'park') {
      charKey = 'park';
    } else if (Z) {
      if (ztype === 'boss') charKey = 'boss';
      else if (ztype === 'brute') charKey = 'brute';
      else if (ztype === 'crawler') charKey = 'crawler';
      else if (ztype === 'screamer') charKey = 'screamer';
      else if (ztype === 'watcher') charKey = 'watcher';
      else charKey = opts.girl ? 'student_f' : 'student_m';
    } else {
      // Player 3rd-person / Co-op remote survivor: use student/jieun clean humanoid fallback or V1 humanoid
      return null;
    }

    const gltf = this.charGltf[charKey];
    if (!gltf || !gltf.scene) return null;

    const root = new THREE.Group();
    const model = _SkeletonUtils.clone(gltf.scene);
    // GLB faces +Z; V1 character root faces -Z -> rotate PI around Y!
    model.rotation.y = Math.PI;
    const bbox = gltf.userData.bbox;
    if (bbox && bbox.min.y < -0.02 && charKey !== 'boss' && charKey !== 'bot') {
      model.position.y = -bbox.min.y;
    }
    // Note: Zombie class in game.js applies `this.g.scale.setScalar(this.cfg.scale)`.
    // Since boss_butcher.glb is already sculpted at 2.35m (1.36x human height), normalize its base model scale
    // so when game.js multiplies by `this.cfg.scale` (1.75), he stands an imposing ~2.45m instead of 4.1m clipping through ceilings!
    if (charKey === 'boss') {
      model.scale.setScalar(1.0 / 1.32);
      model.position.y = 0;
    } else if (charKey === 'watcher') {
      model.scale.setScalar(1.0 / 1.12);
    } else if (charKey === 'park' && !Z) {
      // Align wounded Mr. Park GLB body with V1's `center()` (+0.95 along sin/cos yaw) & Floor 3 blood pool
      model.position.z = 0.85;
    }
    root.add(model);

    // Index rig bones & clone instance materials for hit-flash and tint variety
    const bones = {};
    const flashMats = [];
    model.traverse((o) => {
      if (o.isBone || o.type === 'Bone' || o.name) {
        if (
          /^(Root|Hips|Spine|Spine1|Chest|Neck|Head|Jaw|Antenna|Shoulder_[LR]|UpperArm_[LR]|ForeArm_[LR]|Hand_[LR]|Thigh_[LR]|Shin_[LR]|Foot_[LR]|Weapon)$/.test(
            o.name
          )
        ) {
          bones[o.name] = o;
        }
      }
      if (o.isMesh && o.material) {
        o.castShadow = true;
        o.receiveShadow = true;
        const cloneMat = (m) => {
          const cm = m.clone();
          // Subtle per-zombie uniform/skin variation &Helper-Bot color variety
          if (RB && opts.cloth && cm.name === 'Turnaround PBR') {
            cm.color.lerp(new THREE.Color(opts.cloth), 0.38);
          } else if (Z && (charKey === 'student_m' || charKey === 'student_f')) {
            const v = opts.variant ?? 0;
            if (v === 1) cm.color.setHex(0x989c90);
            else if (v === 2) cm.color.setHex(0xa89490);
          }
          cm.userData = cm.userData || {};
          cm.userData.baseEmissiveHex = cm.emissive ? cm.emissive.getHex() : 0x000000;
          cm.userData.baseEmissiveInt = typeof cm.emissiveIntensity === 'number' ? cm.emissiveIntensity : 0;
          flashMats.push(cm);
          return cm;
        };
        o.material = Array.isArray(o.material) ? o.material.map(cloneMat) : cloneMat(o.material);
      }
    });

    // If Mr. Park or Ji-eun has turned into a zombie, attach glowing crimson eyes to their Head bone!
    if (Z && (charKey === 'park' || charKey === 'jieun') && bones.Head) {
      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0x330000,
        emissive: 0xff2a1a,
        emissiveIntensity: 3.0,
        roughness: 0.3,
      });
      const eyeGeo = new THREE.SphereGeometry(0.011, 8, 6);
      for (const sx of [-0.034, 0.034]) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(sx, 0.075, 0.095); // +Z in GLB Head local space is forward face!
        bones.Head.add(eye);
      }
    }

    // Hide Ji-eun's pistol mesh until she actually joins & fights (`startFollow` / `follow === true`)
    const weaponNodes = [];
    if (charKey === 'jieun') {
      model.traverse((o) => {
        if (/^(Grip|Rear sight|Slide)$/.test(o.name)) {
          o.visible = false;
          weaponNodes.push(o);
        }
      });
    }

    // Setup Three.js AnimationMixer & pre-indexed actions
    const mixer = new THREE.AnimationMixer(model);
    const actions = {};
    for (const clip of gltf.animations || []) {
      const act = mixer.clipAction(clip);
      actions[clip.name] = act;
    }

    let curClip = null;
    const playClip = (name, fade = 0.18, timeScale = 1.0, once = false) => {
      let target = actions[name];
      if (!target) {
        // Fallback mapping across diverse character rigs
        const fallbacks = {
          run: ['walk', 'idle'],
          walk: ['run', 'crawl', 'idle'],
          crawl: ['walk', 'idle'],
          scream: ['roar', 'attack', 'idle'],
          door_pound: ['attack', 'walk'],
          cleave: ['attack'],
          slam: ['attack'],
          wounded_floor: ['cower_sit', 'idle'],
          wounded_talk: ['wounded_floor', 'nervous_talk', 'idle'],
          cower_sit: ['crouch_idle', 'idle'],
          nervous_talk: ['cower_sit', 'idle'],
        };
        for (const fb of fallbacks[name] || ['idle']) {
          if (actions[fb]) {
            target = actions[fb];
            name = fb;
            break;
          }
        }
      }
      if (!target) return;
      target.timeScale = timeScale;
      if (curClip === name) return;
      const prev = curClip ? actions[curClip] : null;
      curClip = name;
      target.reset();
      if (once) {
        target.setLoop(THREE.LoopOnce, 1);
        target.clampWhenFinished = true;
      } else {
        target.setLoop(THREE.LoopRepeat, Infinity);
      }
      target.play();
      if (prev && prev !== target) {
        prev.crossFadeTo(target, fade, false);
      }
    };

    // Start in default idle clip
    playClip(charKey === 'crawler' ? 'crawl' : 'idle', 0.01, 1.0, false);

    // Build dummy/proxy nodes so every V1 `this.body.torso`, `this.body.head`, `armL/R`, `legL/R`, `wounds` reference works seamlessly!
    const dummyMat = new THREE.MeshStandardMaterial();
    const torsoProxy = { position: new THREE.Vector3(0, 0.94, 0), rotation: new THREE.Euler(), scale: new THREE.Vector3(1, 1, 1), material: flashMats };
    const headProxy = { position: new THREE.Vector3(0, 0.83, 0), rotation: new THREE.Euler(), scale: new THREE.Vector3(1, 1, 1), material: [] };
    const mkJoint = () => ({ position: new THREE.Vector3(), rotation: new THREE.Euler() });

    // Wound anchors attached to real rig bones so V1's dripping blood (`bleed()`) drips from real shoulders/neck/chest!
    const wounds = [];
    if (Z && !RB) {
      for (const bName of ['Neck', 'Chest', 'ForeArm_L', 'Thigh_R']) {
        if (bones[bName]) {
          const w = new THREE.Object3D();
          w.position.set(0, 0.05, 0.06);
          bones[bName].add(w);
          wounds.push(w);
        }
      }
    }

    const parts = {
      isV2Rig: true,
      charKey,
      g: root,
      model,
      bones,
      mixer,
      actions,
      playClip,
      getCurClip: () => curClip,
      weaponNodes,
      flashMats,
      wounds,
      torso: torsoProxy,
      head: headProxy,
      armL: mkJoint(),
      armR: mkJoint(),
      elbowL: mkJoint(),
      elbowR: mkJoint(),
      handL: bones.Hand_L || mkJoint(),
      handR: bones.Hand_R || mkJoint(),
      legL: mkJoint(),
      legR: mkJoint(),
      kneeL: RB ? null : mkJoint(),
      kneeR: RB ? null : mkJoint(),
      dummyMat,
    };

    return parts;
  },

  /* Drive Rigged GLB via AnimationMixer + V1's Signature Asymmetric Broken-Body Procedural Horror Offsets! */
  animateRiggedZombie(z, dt, moving, chase, reach) {
    const b = z.body;
    if (!b || !b.isV2Rig) return;
    const gt = z.gait;
    const t = z.v2Time || 0;
    z.v2Time = t + dt;

    // Restore pure post-mixer quaternions BEFORE mixer.update(dt) so additive horror offsets NEVER accumulate across frames!
    if (b._savedQuats) {
      for (const [bName, q] of b._savedQuats) {
        if (b.bones[bName]) b.bones[bName].quaternion.copy(q);
      }
    } else {
      b._savedQuats = new Map();
    }

    // 1. Choose base embedded clip & playback speed
    if (z.dead) {
      b.playClip('death', 0.12, 1.0, true);
      b.mixer.update(dt);
      return;
    }
    if (z.hurtT > 0.14 && b.actions.hit) {
      b.playClip('hit', 0.08, 1.25, false);
    } else if (z.windup >= 0) {
      if (z.type === 'boss') {
        b.playClip(z._bossMove || 'cleave', 0.1, 1.15, false);
      } else {
        b.playClip('attack', 0.1, 1.2, false);
      }
    } else if (z.doorT > 0.25 && b.actions.door_pound) {
      b.playClip('door_pound', 0.15, 1.15, false);
    } else if (z.type === 'screamer' && z.screamAnimT > 0) {
      z.screamAnimT -= dt;
      b.playClip('scream', 0.12, 1.0, false);
    } else if (z.type === 'crawler') {
      b.playClip(moving ? 'crawl' : 'idle', 0.2, moving ? (chase ? 1.45 : 0.95) : 0.8, false);
    } else if (moving) {
      const useRun = chase && (z.type === 'runner' || z.type === 'watcher');
      // Warped stride speed from V1's `gt.limp`: surges on good leg, stalls on bad leg!
      const limpWarp = z.robot ? 1.0 : 1.0 + gt.limp * 0.42 * Math.sin(z.phase);
      const baseRate = useRun ? (z.type === 'runner' ? 1.32 : 1.08) : (chase ? 1.18 : 0.88);
      b.playClip(useRun ? 'run' : 'walk', 0.2, Math.max(0.35, baseRate * limpWarp), false);
    } else {
      b.playClip('idle', 0.25, 0.9, false);
    }

    // Advance skeletal animation
    b.mixer.update(dt);

    // Snapshot clean post-mixer bone orientations before applying single-frame procedural horror offsets
    for (const bName of ['Spine1', 'Chest', 'Spine', 'Neck', 'Head', 'UpperArm_L', 'ForeArm_L', 'UpperArm_R', 'ForeArm_R']) {
      const bn = b.bones[bName];
      if (bn) {
        let q = b._savedQuats.get(bName);
        if (!q) {
          q = new THREE.Quaternion();
          b._savedQuats.set(bName, q);
        }
        q.copy(bn.quaternion);
      }
    }

    // Daylight Helper-Bots keep clean robotic motion + spinning antenna
    if (z.robot) {
      if (b.bones.Antenna) b.bones.Antenna.rotation.y += dt * 4.0;
      return;
    }

    // 2. LAYER V1'S PROCEDURAL HORROR TWITCHES & BROKEN-SPINE GAIT ON TOP OF SKELETAL POSE!
    gt.jerkT -= dt;
    if (gt.jerkT <= 0) {
      gt.jerkT = chase ? 0.65 + Math.random() * 1.5 : 1.8 + Math.random() * 3.6;
      gt.jd = (0.08 + Math.random() * 0.14) * (z.type === 'brute' || z.type === 'boss' ? 0.6 : 1);
      gt.jx = (Math.random() - 0.5) * 0.65;
      gt.jz = (Math.random() - 0.5) * 0.85;
      gt.jy = (Math.random() - 0.5) * 0.9;
    }
    const jk = gt.jd > 0 ? 1 : 0;
    gt.jd = Math.max(0, gt.jd - dt);
    const tw = z.twitchT > 0 ? 1 : 0;
    const sgn = gt.side > 0 ? 1 : -1;
    const wph = z.phase + gt.limp * 0.65 * Math.sin(z.phase);
    const sw = moving ? Math.sin(wph) : 0;

    if (z.type !== 'crawler') {
      // Body dip & roll onto the ruined leg
      const plant = Math.max(0, -sgn * sw);
      b.model.position.y = -(moving ? gt.limp * 0.055 * plant : 0);
      z.g.rotation.z = (moving ? gt.limp * 0.11 * sgn * plant : 0) + gt.lean * 0.35 + jk * gt.jz * 0.12;

      // Twisted spine & hunch
      const sp = b.bones.Spine1 || b.bones.Chest || b.bones.Spine;
      if (sp) {
        const hunch = z.type === 'watcher' ? 0.05 : z.type === 'runner' ? 0.28 : chase ? 0.22 : 0.14;
        sp.rotation.x += hunch + 0.04 * Math.sin(2 * wph) + jk * gt.jx * 0.45 + tw * 0.16;
        sp.rotation.z += gt.lean * 0.7 + 0.06 * sw + jk * gt.jz * 0.35;
        sp.rotation.y += gt.twist * 0.65 + 0.09 * sw + jk * gt.jy * 0.22;
      }

      // Lolling head & sudden disturbing neck snaps
      const hd = b.bones.Head;
      const nk = b.bones.Neck;
      if (nk) {
        nk.rotation.z += sgn * gt.loll * 0.45 + jk * gt.jz * 0.4;
        nk.rotation.x += jk * gt.jx * 0.35 + tw * 0.25;
      }
      if (hd) {
        hd.rotation.z += sgn * gt.loll * 0.55 + z.headTilt * 0.45 + 0.08 * Math.sin(wph * 0.5) + jk * gt.jz * 0.6 + tw * 0.28;
        hd.rotation.x += 0.11 * Math.sin(t * 0.7 + z.id) + jk * gt.jx * 0.5 + tw * 0.32;
        hd.rotation.y += (chase ? 0.12 : 0.30) * Math.sin(t * 0.8 + z.id * 2) + jk * gt.jy * 0.55;
      }

      // Dead pendulum arm (if this zombie rolled `gt.deadArm`)
      if (gt.deadArm && z.windup < 0) {
        const uArm = b.bones['UpperArm_' + gt.deadArm];
        const fArm = b.bones['ForeArm_' + gt.deadArm];
        if (uArm) {
          uArm.rotation.x += 0.45 + (moving ? -sw * 0.22 : Math.sin(t * 1.1 + z.id) * 0.04);
        }
        if (fArm) {
          fArm.rotation.x *= 0.25;
        }
      }
    } else if (b.bones.Head) {
      // Crawler neck snap upward toward prey
      b.bones.Head.rotation.z += gt.loll * 0.35 + jk * gt.jz * 0.5;
      b.bones.Head.rotation.y += jk * gt.jy * 0.4 + tw * 0.25;
    }
  },

  /* Drive Rigged Survivor NPCs (Mr. Park Floor 3 wounded/convulsing & Ji-eun Floor 5 cowering/companion) */
  animateRiggedNPC(npc, dt, t, state = {}) {
    const b = npc.parts;
    if (!b || !b.isV2Rig) return;

    // Show Ji-eun's pistol meshes when she is actively following/fighting
    if (b.charKey === 'jieun' && b.weaponNodes.length) {
      const showGun = !!npc.follow;
      if (b.weaponNodes[0].visible !== showGun) {
        for (const wn of b.weaponNodes) wn.visible = showGun;
      }
    }

    if (npc.corpse) {
      b.playClip('death', 0.1, 1.0, true);
      b.mixer.update(dt);
      return;
    }

    if (b.charKey === 'park') {
      // Note: V1 rotates g.rotation.x = Math.PI/2 for procedural capsule lying pose;
      // Since mr_park.glb HAS dedicated `wounded_floor`, `wounded_talk`, and `convulse_rise` animations,
      // keep g.rotation.x = 0 and drive him via his real bespoke animations!
      b.g.rotation.x = 0;
      if (npc.convulse) {
        b.playClip('convulse_rise', 0.15, 0.75, false);
      } else if (state.talking) {
        b.playClip('wounded_talk', 0.2, 1.0, false);
      } else {
        b.playClip('wounded_floor', 0.2, 0.85, false);
      }
      b.mixer.update(dt);
      if (npc.convulse && b.bones.Head) {
        b.bones.Head.rotation.z += Math.sin(t * 34) * 0.28;
        b.bones.Head.rotation.x += Math.cos(t * 29) * 0.22;
      }
      return;
    }

    if (b.charKey === 'jieun') {
      if (!npc.follow) {
        // Cowering behind the shelf in Floor 5 safe room
        b.g.position.y = npc.f * (state.fh || 3.4);
        b.playClip(state.talking ? 'nervous_talk' : 'cower_sit', 0.22, 0.95, false);
        b.mixer.update(dt);
        return;
      }
      // Companion combat & movement
      if (state.shooting) {
        b.playClip('shoot', 0.08, 1.15, false);
      } else if (state.moving) {
        b.playClip('run', 0.16, state.spd > 3 ? 1.12 : 0.76, false);
      } else if (state.weak) {
        b.playClip('crouch_idle', 0.25, 0.85, false);
      } else {
        b.playClip('idle', 0.25, 0.95, false);
      }
      b.mixer.update(dt);
    }
  },
};
