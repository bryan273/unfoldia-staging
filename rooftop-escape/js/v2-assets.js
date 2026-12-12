import * as THREE from 'three';

/* =====================================================================
   ROOFTOP ESCAPE V2 - PBR, GLTF PROP, RIGGED CHARACTER & VIEWMODEL ENGINE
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
  battery_pack: 'models/props/battery_pack.glb',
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
  teacher_desk_kr: 'astra_pack/models/teacher_desk_kr.glb',
  blackboard_kr: 'astra_pack/models/blackboard_kr.glb',
  office_bookshelf: 'astra_pack/models/office_bookshelf.glb',
};

const VM_FILES = {
  fp_hands: 'models/viewmodel/fp_hands_seowon.glb',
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
  sfx: { tile: [], metal: [] },
  flashlightCookie: null,

  /* Decode standalone footstep WAV variations (non-blocking) */
  async loadFootsteps(ctx) {
    if (!IS_BROWSER || !ctx || this._sfxLoading || this._sfxReady) return;
    this._sfxLoading = true;
    const groups = {
      tile: ['step_tile_01.wav', 'step_tile_02.wav', 'step_tile_03.wav'],
      metal: ['step_metal_01.wav', 'step_metal_02.wav', 'step_metal_03.wav'],
    };
    this._decodedSteps ??= new Set();
    try {
      const tasks = Object.entries(groups).flatMap(([surface, files]) => files.map(async file => {
        if (this._decodedSteps.has(file)) return;
        try {
          const res = await fetch(`${ASSET_ROOT}/astra_pack/sfx/${file}`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          this.sfx[surface].push(await ctx.decodeAudioData(await res.arrayBuffer()));
          this._decodedSteps.add(file);
        } catch (error) {
          console.warn('Footstep unavailable:', file, error);
        }
      }));
      await Promise.all(tasks);
      this._sfxReady = this._decodedSteps.size === tasks.length;
    } finally {
      this._sfxLoading = false;
    }
  },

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

  /* Preload all 21 PBR textures + 33 GLBs with progress callback */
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
          // Keep dead milky-pale eyes on infected/bosses (zero red eyes); keep cyan visor on helper_bot
          if (m.emissiveMap && key !== 'bot') {
            m.emissive.setHex(0xdde6f0);
            m.emissiveIntensity = 0.45;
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
    const key = `${setKey}|${rx.toFixed(3)}|${ry.toFixed(3)}|${normalStrength.toFixed(2)}`;
    this._pbrCache ??= new Map();
    if (this._pbrCache.has(key)) return this._pbrCache.get(key);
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
    this._pbrCache.set(key, out);
    return out;
  },

  /* Dual-cone soft-penumbra IES flashlight cookie map (replaces harsh sharp circle edge) */
  getFlashlightCookie() {
    if (!IS_BROWSER) return null;
    if (this.flashlightCookie) return this.flashlightCookie;
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const x = c.getContext('2d');
    x.fillStyle = '#000';
    x.fillRect(0, 0, 512, 512);
    const g = x.createRadialGradient(256, 256, 0, 256, 256, 256);
    g.addColorStop(0, 'rgba(255,248,234,1)');
    g.addColorStop(0.18, 'rgba(255,242,218,.94)');
    g.addColorStop(0.38, 'rgba(246,224,190,.64)');
    g.addColorStop(0.58, 'rgba(228,202,166,.34)');
    g.addColorStop(0.78, 'rgba(198,174,142,.15)');
    g.addColorStop(0.92, 'rgba(140,122,98,.05)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 512, 512);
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
    const small = ['desk_chair_kr','ammo_crate','battery_pack','medkit_box','crowbar_pickup','flashlight_pickup','signal_flare','smg_pickup'].includes(key);
    this._propMatCache ??= new Map();
    const boosted = m => {
      const id = `${key}|${m.uuid}|${opts.emissiveColor||0}|${opts.emissiveBoost}`;
      if (!this._propMatCache.has(id)) {
        const mat = m.clone();
        mat.emissive.setHex(opts.emissiveColor || 0x2a2218);
        mat.emissiveIntensity = opts.emissiveBoost;
        this._propMatCache.set(id, mat);
      }
      return this._propMatCache.get(id);
    };
    clone.traverse(o => {
      o.updateMatrix();
      o.matrixAutoUpdate = false;
      if (!o.isMesh) return;
      if (small) o.castShadow = o.receiveShadow = false;
      if (opts.emissiveBoost) o.material = Array.isArray(o.material) ? o.material.map(boosted) : boosted(o.material);
    });
    wrap.add(clone);
    wrap.userData.raw = clone;
    wrap.userData.bbox = bbox;
    return wrap;
  },

  fitQuarterTurn(model,width,depth) {
    const bounds=model.userData.bbox;
    const size=bounds.getSize(new THREE.Vector3());
    const center=bounds.getCenter(new THREE.Vector3());
    model.rotation.y=Math.PI/2;
    model.scale.x=depth/size.x;
    model.scale.z=width/size.z;
    model.position.x=-center.z*model.scale.z;
    model.position.z=center.x*model.scale.x;
  },

  /* Clone UH-60 Extraction Helicopter aligned to V1's +X nose convention */
  buildHelicopter() {
    const gltf = this.propGltf.helicopter_uh60;
    if (!gltf || !gltf.scene) return null;
    const root = new THREE.Group();
    const model = gltf.scene.clone(true);
    // The GLB nose already points along the flight path (+X).
    model.rotation.y = 0;
    model.position.y = -0.9; // align cabin belly with V1's ladder & searchlight offsets
    model.scale.setScalar(0.82);

    let mainRotor = null;
    let tailRotor = null;
    let searchLens = null;
    const airframe = model.getObjectByName('helicopter_uh60');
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
    if (airframe?.geometry.index && mainRotor?.geometry.index) {
      // The export baked blade fragments into the hull and tail fragments into MainRotor.
      // Keep the original hub and mount complete blades on its existing pivot.
      const keepTriangles = (mesh, keep) => {
        const geometry = mesh.geometry;
        const { index, attributes: { position } } = geometry;
        const indices = [];
        for (let i = 0; i < index.count; i += 3) {
          const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
          const x = (position.getX(a) + position.getX(b) + position.getX(c)) / 3;
          const y = (position.getY(a) + position.getY(b) + position.getY(c)) / 3;
          const z = (position.getZ(a) + position.getZ(b) + position.getZ(c)) / 3;
          if (keep(x, y, z)) indices.push(a, b, c);
        }
        mesh.geometry = geometry.clone().setIndex(indices);
      };
      keepTriangles(airframe, (x, y, z) => y < 2.95 || Math.abs(x - 1.08) > 0.8 || Math.abs(z) < 1.18);
      keepTriangles(mainRotor, (x, y, z) => Math.hypot(x, z) < 0.84);
      const bladeGeometry = new THREE.BoxGeometry(0.32, 0.032, 4.53);
      bladeGeometry.translate(0, 0.16, 2.73);
      const bladeMaterial = new THREE.MeshStandardMaterial({color: 0x26292a, roughness: 0.86, metalness: 0.18});
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(bladeGeometry, bladeMaterial);
        blade.rotation.y = i * Math.PI / 2;
        blade.castShadow = true;
        mainRotor.add(blade);
      }
    }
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

    const hands = this.vmGltf.fp_hands?.scene;
    const materials = new Map();
    for (const [slot, name] of Object.entries({handGripR:'RightHandGrip', handFistR:'RightHandFist', handFistL:'LeftHandFist'})) {
      const source = hands?.getObjectByName(name);
      if (!source) return null;
      const hand = source.clone();
      hand.castShadow = hand.receiveShadow = false;
      if (!materials.has(hand.material)) {
        const mat = hand.material.clone();
        mat.normalMap = null;
        // The camera lights are centimeters from these meshes. Limit their
        // incident radiance while preserving hue, shadow, and beam response.
        mat.onBeforeCompile = shader => {
          const lights = THREE.ShaderChunk.lights_fragment_begin.replaceAll(
            'if (directLight.visible) RE_Direct(',
            'directLight.color /= max(1.0, max(max(directLight.color.r, directLight.color.g), directLight.color.b) / 5.0); if (directLight.visible) RE_Direct('
          );
          shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', lights);
        };
        mat.roughness = 0.90;
        mat.metalness = 0;
        mat.color.multiplyScalar(0.30);
        mat.emissive.setHex(0x181310);
        mat.emissiveIntensity = 0.28;
        materials.set(hand.material, mat);
      }
      hand.material = materials.get(hand.material);
      vm[slot] = hand;
      vm.add(hand);
    }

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
            const tune = (material) => {
              const m = material.clone();
              m.color.multiplyScalar(0.55);
              // Account for the beam hitting the held gear at close range.
              m.color.multiply(new THREE.Color(key === 'crowbar_fp' ? 0x916c62 : 0x777e87));
              m.roughness = Math.max(m.roughness ?? 0.8, 0.78);
              m.metalness = Math.min(m.metalness ?? 0.2, 0.25);
              return m;
            };
            o.material = Array.isArray(o.material) ? o.material.map(tune) : tune(o.material);
          }
        });
        g.add(cl);
      }
      return g;
    };

    // Face the curved claw toward the camera, with the grip low and right.
    vm.crowbar = prepFpWeapon('crowbar_fp', 0.43, [0.035, 0.055, -0.24], [0.06, -0.65, 0.08]);

    // 2. Compact SMG FP (muzzle forward -Z, crisp iron sights)
    vm.pistol = prepFpWeapon('smg_fp', 0.60, [0.015, 0.026, -0.23], [0.06, -2.52, -0.08]);

    // 3. Tactical Flashlight FP (when unarmed)
    vm.torch = prepFpWeapon('flashlight_fp', 0.85, [0.025, -0.015, -0.19], [0.10, 2.70, 0.0]);
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xfff1c0,
      emissive: 0xffe9a8,
      emissiveIntensity: 2.2,
    });
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 12), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0.018, -0.008, -0.296);
    lens.visible = !this.vmGltf.flashlight_fp; // The GLB already includes its lens.
    vm.torch.add(lens);
    vm.lens = lens;

    // 5. Optional quick-action Flare & Medkit FP props (shown during flare strike / medkit heal)
    vm.flare = prepFpWeapon('flare_fp', 0.86, [0.02, -0.015, -0.24], [0.20, 0.1, 0.42]);
    vm.flare.visible = false;
    vm.medkit = prepFpWeapon('medkit_fp', 0.72, [0.025, -0.018, -0.23], [0.38, -0.35, -0.13]);
    vm.medkit.visible = false;

    vm.add(vm.crowbar, vm.torch, vm.pistol, vm.flare, vm.medkit);
    // Exact V1 slim bottom-right screen framing
    vm.position.set(0.28, -0.28, -0.48);
    vm.rotation.y = -0.13;
    // Compress camera-space depth and translation together to preserve projected framing.
    const viewScale=new THREE.Matrix4().makeScale(0.23,0.23,0.23);
    vm.updateMatrix=function(){
      THREE.Object3D.prototype.updateMatrix.call(this);
      this.matrix.premultiply(viewScale);
    };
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
    if (charKey === 'boss') {
      // The Zombie root applies another 1.75x scale.
      const scale = 2.45 / (1.75 * (bbox.max.y - bbox.min.y));
      model.scale.setScalar(scale);
      model.position.y = -bbox.min.y * scale;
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

    // If Mr. Park or Ji-eun has turned into a zombie, attach pale dead cataract eyes (no red glow)
    if (Z && (charKey === 'park' || charKey === 'jieun') && bones.Head) {
      const eyeMat = new THREE.MeshStandardMaterial({
        color: 0xd0d8e0,
        emissive: 0xc8d4e0,
        emissiveIntensity: 0.65,
        roughness: 0.45,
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
        if (/^(Grip|Rear[ _]sight|Slide)$/.test(o.name)) {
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

  /* Play the rig's grounded locomotion and attack clips. */
  animateRiggedZombie(z, dt, moving, chase, reach) {
    const b = z.body;
    if (!b || !b.isV2Rig) return;
    const gt = z.gait;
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
      const useRun = chase && (z.type === 'runner' || z.type === 'watcher' || z.type === 'screamer');
      // Warped stride speed from V1's `gt.limp`: surges on good leg, stalls on bad leg!
      const limpWarp = z.robot ? 1.0 : 1.0 + gt.limp * 0.42 * Math.sin(z.phase);
      const baseRate = useRun ? (z.type === 'runner' ? 1.32 : 1.08) : (chase ? 1.18 : 0.88);
      b.playClip(useRun ? 'run' : 'walk', 0.2, Math.max(0.35, baseRate * limpWarp), false);
    } else {
      b.playClip('idle', 0.25, 0.9, false);
    }

    // Advance skeletal animation
    b.mixer.update(dt);

    // The authored horror clips include body offsets and per-frame floor contact.
    if (z.robot && b.bones.Antenna) b.bones.Antenna.rotation.y += dt * 4;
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
