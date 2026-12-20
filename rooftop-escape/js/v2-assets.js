import * as THREE from 'three';
import { resolveMapId } from './campaigns.js';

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

// Camera lights sit centimeters from the viewmodel. Scale all channels
// together before Three evaluates the BRDF, preserving hue and shadowing.
function limitViewLight(shader) {
  const lights = THREE.ShaderChunk.lights_fragment_begin.replaceAll(
    /(?:if \(directLight\.visible\) )?RE_Direct\( directLight,/g,
    'directLight.color /= max(1.0, max(max(directLight.color.r, directLight.color.g), directLight.color.b) / 5.0); $&'
  );
  shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', lights);
}

const ASSET_ROOT = 'assets/v2';

const PBR_SETS = {
  ...Object.fromEntries(['', '_b', '_c', '_drill', '_drill_b', '_drill_c'].map(suffix => {
    const key = 'door_outbreak' + suffix;
    return [key, key];
  })),
  wall: 'corridor_wall_grime',
  floor: 'classroom_tile_stained',
  ceil: 'acoustic_ceiling_dirty',
  stair: 'rusted_stairwell_metal',
  board: 'barricade_wood_planks',
  blood: 'blood_organic_v4',
  roof: 'rooftop_wet_asphalt',
};

const CHAR_FILES = {
  survivor_m: 'models/characters/survivor_seowon_m.glb',
  survivor_f: 'models/characters/survivor_seowon_f.glb',
  prefect: 'models/characters/infected_prefect.glb',
  guard: 'models/characters/infected_guard.glb',
  janitor: 'models/characters/infected_janitor.glb',
  nurse: 'models/characters/infected_nurse.glb',
  park_infected: 'models/characters/mr_park_infected.glb',
  student_m: 'models/characters/infected_student_m.glb',
  student_f: 'models/characters/infected_student_f.glb',
  crawler: 'models/characters/infected_crawler.glb',
  screamer: 'models/characters/infected_screamer.glb',
  brute: 'models/characters/infected_brute.glb',
  watcher: 'models/characters/the_watcher.glb',
  boss: 'models/characters/boss_butcher.glb',
  jieun: 'models/characters/jieun.glb',
  jieun_infected: 'models/characters/jieun_infected.glb',
  park: 'models/characters/mr_park.glb',
  bot: 'models/characters/helper_bot.glb',
};

const PROP_FILES = {
  security_kit: 'models/props/security_kit.glb',
  school_kit: 'models/props/school_kit.glb',
  fallen_student: 'models/props/fallen_student.glb',
  safe_room_padlock: 'models/props/safe_room_padlock.glb',
  door_kit: 'models/props/door_kit.glb',
  keycard: 'models/props/keycard.glb',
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
  jieun_clue_1: 'webtoon/jieun_clue_1.jpg',
  jieun_clue_2: 'webtoon/jieun_clue_2.jpg',
  jieun_clue_3: 'webtoon/jieun_clue_3.jpg',
  jieun_clue_4: 'webtoon/jieun_clue_4.jpg',
  ending_duo: 'webtoon/ending_duo.jpg',
  ending_solo: 'webtoon/ending_solo.jpg',
  ending_liftoff: 'webtoon/ending_liftoff.jpg',
};

const mingRoot = ASSET_ROOT + '/jiangshi_pack/';
const files = (folder, names) => Object.fromEntries(names.split(' ').map(name =>
  [name, 'jiangshi_pack/models/' + folder + '/' + name + '.glb']));
const mingCharacters = files('characters','nightwatch_ming_m nightwatch_ming_f jiangshi_guard jiangshi_crawler jiangshi_bride jiangshi_brute boss_corpse_general taoist_lin taoist_lin_jiangshi spirit_lantern_bot');
const mingProps = files('props','coffin_black_lacquer lattice_door_kit incense_brazier yinyang_astrolabe_lock purification_bell folding_screen_bamboo ancestral_altar_kit weapon_rack_ancient pagoda_pillar_eave_kit dragon_beacon_cauldron sky_winch_gondola ancient_pickups_kit stone_guardian_lion fallen_nightwatch wu_peng_ferry red_bridal_sedan paper_attendant opera_shadow_stage wind_rain_bridge_kit offering_table_6bowls ancestral_tablet_altar');
const mingGear = {dao:'dao_sword_fp',crossbow:'zhuge_crossbow_fp',huochong:'huochong_cannon_fp',flare:'firecracker_ward_fp',medkit:'ginseng_salve_fp'};
const mingVM = files('viewmodel','fp_hands_ming lantern_bamboo_fp luopan_compass_fp corpse_bell_fp rice_pouch_fp '+Object.values(mingGear).join(' '));
const mingPBR = Object.fromEntries('ancient_brick_moss red_lacquer_timber courtyard_wet_flagstone wood_plank_aged curved_clay_tile paper_lattice_aged coffin_lacquer_scratched bronze_patina_verdigris'.split(' ').map(n=>[n,n]));
const mingSounds = 'erhu_dread_loop bangzi_nightwatch jiangshi_hop_01 jiangshi_hop_02 jiangshi_hop_03 jiangshi_hiss_01 jiangshi_hiss_02 bride_weep bride_shriek chain_drag coffin_rattle talisman_seal dao_slash dao_hit_flesh crossbow_shot huochong_blast firecracker_burst bell_toll_giant bell_cadence_80bpm suona_wedding_drone opera_drum_hit paper_rustle river_current_loop boatman_call rice_scatter cinnabar_brush'.split(' ');
const streamed = new Set(['taoist_lin','taoist_lin_jiangshi','boss_corpse_general','jiangshi_brute','jiangshi_bride','jiangshi_crawler']);
let _SkeletonUtils = null;

const bootKeys = new Set([
  'wall','floor','ceil','stair','board','blood','door_outbreak','door_outbreak_drill',
  'fp_hands','flashlight_fp',
  'door_kit','school_kit','flashlight_pickup',
]);
const coreSpawnKeys = ['wall','floor','ceil','stair','board','blood','fp_hands','flashlight_fp','door_kit','flashlight_pickup'];

export const V2 = {
  bootReady: false,
  coreReady: false,
  corePromise: null,
  maxConcurrent: 6,
  _pending: new Map(),
  _progress: new Set(),
  ready: false,
  loadingPromise: null,
  pbrRaw: {},
  charGltf: {},
  propGltf: {},
  vmGltf: {},
  webtoons: {},
  sfx: { tile: [], metal: [] },
  flashlightCookie: null,

  /* Decode standalone footstep WAV variations (non-blocking) */
  async loadFootsteps(ctx) {
    if (!IS_BROWSER || !ctx || this._sfxLoading || this._sfxReady) return;
    this._sfxLoading = true;
    const groups = {
      tile: ['step_tile_01.flac', 'step_tile_02.flac', 'step_tile_03.flac'],
      metal: ['step_metal_01.flac', 'step_metal_02.flac', 'step_metal_03.flac'],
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

  // Keep only the current reel's plates and rig sheets. Never block input on decode.
  loadFilm(plates, cast, signal) {
    const images = {};
    if (!IS_BROWSER) return images;
    const load = (key, path) => {
      const image = new Image();
      image.decoding = 'async';
      const ready = () => {
        if (!signal.aborted) images[key] = image;
      };
      if (!image.decode) image.onload = ready;
      image.src = ASSET_ROOT + '/' + path;
      image.decode?.().then(ready).catch(() => {}); // Keep the procedural fallback on decode failure.
      signal.addEventListener('abort', () => image.removeAttribute('src'), { once: true });
    };
    for (const key of plates) load(key, 'webtoon/' + key + '.jpg');
    for (const key of cast) load(key, 'cinema/' + key + '.webp');
    return images;
  },

  /* Preload images early (non-blocking) for clues and endings */
  preloadImages() {
    if (!IS_BROWSER) return;
    for (const [k, rel] of Object.entries(WEBTOON_FILES)) {
      if (this.webtoons[k]) continue;
      const img = new Image();
      img.decoding = 'async';
      img.src = `${ASSET_ROOT}/${rel}`;
      this.webtoons[k] = img;
    }
  },

  setVideoPriority(active) {
    if (!IS_BROWSER || !!active === !!this._buffering) return;
    this._buffering = !!active;
    if (active) {
      this._videoWait = new Promise(resolve => {
        this._resume = resolve;
        this._timer = setTimeout(resolve, 3000);
      });
    } else {
      clearTimeout(this._timer);
      this._resume?.();
      this._videoWait = null;
    }
  },

  // Listeners are scoped to one world. Never retain scene nodes across reset.
  defer(key, fn) {
    if (!IS_BROWSER || !key || this.propGltf[key] || this.charGltf[key]) return;
    if (!this._pending.has(key)) this._pending.set(key, []);
    this._pending.get(key).push(fn);
  },

  _notify(key) {
    const callbacks = this._pending.get(key);
    this._pending.delete(key);
    for (const fn of callbacks || []) {
      try { fn(); } catch (e) { console.warn('Deferred model', key, e); }
    }
  },

  async loadMingSounds(ctx, buffers) {
    if (!IS_BROWSER || !ctx?.decodeAudioData || this.decoding || this.mingAudioReady) return;
    this.decoding = true;
    await Promise.all(mingSounds.map(async name => {
      if (buffers[name]) return;
      try {
        const response = await fetch(mingRoot+'sfx/'+name+'.flac');
        if (response.ok) buffers[name] = await ctx.decodeAudioData(await response.arrayBuffer());
      } catch {} // Keep the synthesized cue until the next retry.
    }));
    this.decoding = false;
    this.mingAudioReady=mingSounds.every(name=>buffers[name]);
  },

  mingRig(opts) {
    if (opts.look==='lin') return 'taoist_lin';
    if (opts.ztype==='lin') return 'taoist_lin_jiangshi';
    if (opts.robot) return 'spirit_lantern_bot';
    if (!opts.zombie) return opts.girl?'nightwatch_ming_f':'nightwatch_ming_m';
    return ({boss:'boss_corpse_general',brute:'jiangshi_brute',screamer:'jiangshi_bride',crawler:'jiangshi_crawler'})[opts.ztype] || 'jiangshi_guard';
  },

  async _loadTier(background, mapId=this.mapId) {
    const ming=mapId==='jiangshi';
    const [{ GLTFLoader }, skeleton] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'), import('three/addons/utils/SkeletonUtils.js'),
    ]);
    _SkeletonUtils = skeleton;
    const loader = new GLTFLoader(), textures = new THREE.TextureLoader();
    const tasks = [];
    const isBootKey = key => bootKeys.has(key) && key !== (this.lite ? 'door_outbreak' : 'door_outbreak_drill');
    const include = key => ming ? (background || !streamed.has(key)) : isBootKey(key) !== background;
    const checkCore = () => {
      if (ming || background || this.coreReady) return;
      const doorKey = this.lite ? 'door_outbreak_drill' : 'door_outbreak';
      const pbrOk = ['wall','floor','ceil','stair','board','blood',doorKey].every(k => this.pbrRaw[k]?.albedo);
      const glbOk = this.vmGltf.fp_hands && this.vmGltf.flashlight_fp && this.propGltf.door_kit && this.propGltf.flashlight_pickup;
      if (pbrOk && glbOk) {
        this.coreReady = true;
        this._resolveCore?.(true);
      }
    };
    for (const [bucket, files] of [[this.charGltf, ming?mingCharacters:CHAR_FILES], [this.vmGltf, ming?mingVM:VM_FILES], [this.propGltf, ming?mingProps:PROP_FILES]]) {
      for (const [key, path] of Object.entries(files)) {
        if (!include(key) || bucket[key]) continue;
        tasks.push([key, async () => {
          const slim = !ming && (key === 'door_kit' || bucket === this.vmGltf);
          const gltf = await loader.loadAsync(ASSET_ROOT + '/' + (slim ? 'spawn/' + path.split('/').pop() : path));
          const character = bucket === this.charGltf;
          this._sanitizeGltf(gltf, key, character, !character && key !== 'helicopter_uh60');
          bucket[key] = gltf;
          this.ready = true;
          this._notify(key);
          checkCore();
        }]);
      }
    }
    for (const [key, base] of Object.entries(ming?mingPBR:PBR_SETS)) {
      if (!include(key)) continue;
      let remaining = 3;
      for (const channel of ['albedo', 'normal', 'roughness']) {
        tasks.push([key, async () => {
          try {
            if(this.pbrRaw[key]?.[channel])return;
            const compact = !ming && bootKeys.has(key);
            const tex = await textures.loadAsync((ming?mingRoot:ASSET_ROOT+'/') +
              (compact?'spawn/':'textures/') + base + '_' + channel + '.webp');
            if (key.startsWith('door_outbreak')) tex.flipY = false;
            tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
            tex.colorSpace = channel === 'albedo' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
            tex.anisotropy = 4;
            (this.pbrRaw[key] ??= {})[channel] = tex;
            this.ready = true;
            if(ming&&this._pbrCache)for(const cached of this._pbrCache.keys()){
              if(cached.startsWith(key+'|'))this._pbrCache.delete(cached);
            }
          } finally {
            if (!--remaining && (!ming||Object.keys(this.pbrRaw[key]||{}).length===3)) {
              this._notify(key);
              checkCore();
            }
          }
        }]);
      }
    }
    if (background && !ming) for (const [key, path] of Object.entries(WEBTOON_FILES)) {
      if (!this.webtoons[key]) tasks.push([key, async () => {
        const img = this.webtoons[key] = new Image();
        img.src = ASSET_ROOT + '/' + path;
        await img.decode();
      }]);
    }
    let later;
    if(!ming){
      // Keep equipment and nearby actors ahead of later encounters. In
      // particular, never queue a boss or roof prop ahead of the first door.
      const order=background
        ? ['locker_bank','desk_chair_kr','crowbar_fp','battery_pack','medkit_box','crowbar_pickup','smg_fp','medkit_fp','flare_fp',
          'survivor_m','survivor_f','student_m','student_f','bot','safe_room_padlock','security_kit']
        : ['wall','floor','door_outbreak','door_outbreak_drill','flashlight_pickup','fp_hands','flashlight_fp','door_kit','ceil','stair','board','blood','school_kit'];
      const rank=k=>{const n=order.indexOf(k);return n<0?order.length:n;};
      tasks.sort(([a],[b])=>rank(a)-rank(b));
      if(background)later=key=>!order.includes(key);
    }
    let cursor = 0, done = 0;
    const worker = async () => {
      while (cursor < tasks.length) {
        const [key, load] = tasks[cursor++];
        // Keep later encounters out of spawn's decode/upload window.
        if(later?.(key))await this._upperFloors;
        if(background&&!ming)await new Promise(r=>setTimeout(r,180));
        if (this._videoWait) await this._videoWait;
        try { await load(); }
        catch (err) { console.warn('Optional asset unavailable', key, err); }
        done++;
        if (!background) for (const fn of this._progress) fn(done, tasks.length, key);
      }
    };
    await Promise.all(Array.from({length: background ? (ming ? 3 : 2) : this.maxConcurrent}, worker));
    return true;
  },

  async preloadBoot(mapId, onProgress, mode = 'scary') {
    if (!IS_BROWSER) return false;
    const id = resolveMapId(mapId);
    if (this.mapId !== id) {
      this.mapId=id;
      this.bootReady=this.coreReady=this.ready=false;
      this.loadingPromise=this.corePromise=this._stream=null;
    }
    if (this.bootReady) return true;
    if (onProgress) this._progress.add(onProgress);
    if (!this.loadingPromise) {
      this.lite = mode === 'lite';
      this.corePromise = new Promise(resolve => { this._resolveCore = resolve; });
      this.loadingPromise = this._loadTier(false,id).then(() => {
        if (this.mapId === id) {
          this.bootReady = this.coreReady = this.ready = true;
          this._resolveCore?.(true);
          return true;
        }
        return false;
      })
        .catch(error => {
          console.warn('Using procedural assets', error);
          this.loadingPromise = null;
          this._resolveCore?.(false);
          return false;
        }).finally(() => this._progress.clear());
    }
    return this.loadingPromise;
  },

  stageSchool() {
    if(this._upperFloors)return;
    this._upperFloors=new Promise(resolve=>{this.unlockSchool=resolve;});
    // Keep streaming for anyone who spends longer exploring reception.
    setTimeout(this.unlockSchool,45000);
  },

  async streamRemaining(mapId) {
    if (!await this.preloadBoot(mapId)) return false;
    if(this.mapId==='jiangshi'){
      const complete = [[mingCharacters,this.charGltf],[mingProps,this.propGltf],[mingVM,this.vmGltf]]
        .every(([files,bucket])=>Object.keys(files).every(key=>bucket[key])) &&
        Object.keys(mingPBR).every(key=>Object.keys(this.pbrRaw[key]||{}).length===3);
      if(complete)return true;
      if(!this._stream)this._stream=this._loadTier(true).catch(()=>false).finally(()=>this._stream=null);
      return this._stream;
    }
    return this._stream ??= this._loadTier(true).catch(error => {
      console.warn('Background assets unavailable', error);
      return false;
    });
  },

  async preloadAll(onProgress) {
    const id = this.mapId || resolveMapId();
    return await this.preloadBoot(id, onProgress) && this.streamRemaining(id);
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
          // A little fabric bounce keeps squad members legible against unlit walls.
          if (key.startsWith('survivor_')) {
            m.emissiveMap = m.map;
            m.emissive.setHex(0x878ba1);
            m.emissiveIntensity = .52;
          }
          // Keep dead milky-pale eyes on infected/bosses (zero red eyes); keep cyan visor on helper_bot
          if (m.emissiveMap && key !== 'bot' && !key.startsWith('survivor_')) {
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

  // Kit roots are laid out for inspection. Keep child transforms, including joints
  // and sockets, but place each extracted root at its own mounting origin.
  kitPart(key, name) {
    const source = this.propGltf[key]?.scene.getObjectByName(name);
    if (!source) return null;
    const part = source.clone(true);
    part.position.set(0, 0, 0);
    return part;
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
    const airframe = model.getObjectByName('helicopter_uh60');
    model.traverse((o) => {
      if (o.name === 'MainRotor') mainRotor = o;
      else if (o.name === 'TailRotor') tailRotor = o;
      if (o.isMesh && o.material) {
        // The textured export shares one dark material between the hull and rotor.
        if (o === airframe && o.material.map) {
          const hull = o.material = o.material.clone();
          hull.emissiveMap = hull.map;
          hull.emissive.setHex(0x839fc8);
          hull.emissiveIntensity = 1.25;
        }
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
    // Put the main rotor pivot on the landing axis, independent of the tail length.
    if (mainRotor) {
      model.position.x = -mainRotor.position.x * model.scale.x;
      model.position.z = -mainRotor.position.z * model.scale.z;
    }
    root.add(model);
    return { root, model, mainRotor, tailRotor };
  },

  attachSearchlight(heli, loaded) {
    const searchLens = new THREE.Mesh(
      new THREE.SphereGeometry(.145, 12, 8),
      new THREE.MeshBasicMaterial({color:0xe6f6ff, toneMapped:false})
    );
    searchLens.position.set(1.65, loaded ? -.6 : -2.55, 0);
    // Unit cone starts at the lens and extends along local -Y. Its base scales to the footprint.
    const geometry = new THREE.ConeGeometry(1, 1, 32, 1, true).translate(0, -.5, 0);
    const colors = [];
    for (let i=0; i<geometry.attributes.position.count; i++) {
      const v = geometry.attributes.position.getY(i) < -.5 ? .06 : 1;
      colors.push(v,v,v);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
    const beamCone = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      color:0xb9dfff, vertexColors:true, transparent:true, opacity:.1, depthWrite:false,
      blending:THREE.AdditiveBlending, side:THREE.DoubleSide
    }));
    searchLens.add(beamCone);
    heli.add(searchLens);
    return { searchLens, beamCone };
  },

  // Only the first-person clone is lit this close. The pickup and third-person
  // rigs still use the original PBR materials.
  prepareMingView(object, hand = false) {
    const cache = new Map();
    function tune(source) {
      if (!cache.has(source)) {
        const m = source.clone();
        m.onBeforeCompile = limitViewLight;
        m.color.multiplyScalar(hand ? .32 : .34);
        // Counter the combined orange cast of the lamp and camera fill.
        if (!hand) m.color.multiply(new THREE.Color(.52, .94, 1.28));
        m.roughness = Math.max(m.roughness, hand ? .90 : .72);
        m.metalness = Math.min(m.metalness, hand ? 0 : .35);
        cache.set(source, m);
      }
      return cache.get(source);
    }
    object.traverse(o => {
      if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(tune) : tune(o.material);
    });
    return object;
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
        mat.onBeforeCompile = limitViewLight;
        mat.roughness = 0.90;
        mat.metalness = 0;
        mat.color.multiplyScalar(0.30);
        mat.emissive.setHex(0x181310);
        mat.emissiveIntensity = 0.28;
        materials.set(hand.material, mat);
      }
      hand.material = materials.get(hand.material);
      if (slot === 'handFistR') {
        // Extend only the blazer sleeve beyond the lower screen edge at full reach.
        hand.geometry = source.geometry.clone();
        const pos = hand.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const extra = Math.max(0, pos.getZ(i) - .14) * 1.65;
          pos.setZ(i, pos.getZ(i) + extra);
          pos.setY(i, pos.getY(i) - extra * .32);
        }
        hand.geometry.computeVertexNormals();
        hand.geometry.computeBoundingSphere();
      }
      hand.visible = false;
      vm[slot] = hand;
      vm.add(hand);
    }

    const prepFpWeapon = (key, scale = 1, pos = [0, 0, 0], rot = [0, 0, 0]) => {
      const g = new THREE.Group();
      const mount = () => {
        const gltf = this.vmGltf[key];
        if (!gltf?.scene) return;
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
      };
      if(this.vmGltf[key])mount();
      else this.defer(key,mount);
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
  attachSurvivorGear(parts, { weapon, flashOn, muzzle, mapId }) {
    if (!IS_BROWSER) return;
    if (!parts.gear) {
      const left = parts.bones?.Hand_L || parts.handL || parts.armL;
      const right = parts.bones?.Hand_R || parts.handR || parts.armR;
      const lamp = new THREE.Group(), grip = new THREE.Group();
      left.add(lamp);
      right.add(grip);
      // The exported models face +Z before the character root's half turn.
      if (parts.isV2Rig) lamp.rotation.y = grip.rotation.y = Math.PI;
      const glow = (geometry, color, opacity, z) => {
        const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
          color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
        }));
        mesh.position.z = z;
        return mesh;
      };
      const beam = glow(new THREE.ConeGeometry(.46, 2.8, 12).rotateX(Math.PI/2), 0xffe6bd, .055, -1.58);
      const lens = glow(new THREE.SphereGeometry(.047, 8, 6), 0xffedbf, .92, -.19);
      const spark = glow(new THREE.OctahedronGeometry(.125), 0xffb43a, 1, -.52);
      lamp.add(beam, lens);
      grip.add(spark);
      parts.gear = { lamp, grip, beam, lens, spark, facing: new THREE.Quaternion() };
    }
    const gear = parts.gear;
    // Pin the grip to the hand but stabilize the aimed axis through wrist rolls.
    if (parts.isV2Rig) {
      parts.g.getWorldQuaternion(gear.facing);
      const align = socket => {
        socket.parent.getWorldQuaternion(socket.quaternion);
        socket.quaternion.invert().multiply(gear.facing);
      };
      if (flashOn) align(gear.lamp);
      else gear.lamp.rotation.set(0, Math.PI, 0);
      if (['pistol','crossbow','huochong'].includes(weapon)) align(gear.grip);
      else gear.grip.rotation.set(0, Math.PI, 0);
    }
    const torch=this.vmGltf[mapId==='jiangshi'?'lantern_bamboo_fp':'flashlight_fp'];
    if (!gear.torch && torch) {
      gear.torch = torch.scene.clone();
      gear.torch.rotation.y = Math.PI;
      gear.torch.position.z = -.055;
      gear.lamp.add(gear.torch);
    }
    gear.beam.visible = gear.lens.visible = !!flashOn;
    gear.spark.visible = !!muzzle;
    const key = weapon === 'fists' ? '' : mapId === 'jiangshi' ? mingGear[weapon] :
      weapon === 'melee' ? 'crowbar_fp' : weapon === 'pistol' ? 'smg_fp' : weapon + '_fp';
    if (gear.key !== key || key && !gear.item && this.vmGltf[key]) {
      if (gear.item) gear.grip.remove(gear.item);
      gear.item = null;
      gear.key = key;
      const source = this.vmGltf[key] || this.propGltf[weapon];
      if (key && weapon !== 'fists' && source) {
        const item = gear.item = source.scene.clone();
        item.rotation.y = Math.PI;
        if (weapon === 'pistol') item.position.set(0,.09,-.2);
        if (weapon === 'melee') {
          item.rotation.x = -.55;
          item.position.set(.06,.16,-.21);
        }
        gear.grip.add(item);
      } else if (key && weapon !== 'fists') gear.key = null;
    }
  },

  spawnCharacter(opts = {}) {
    if (!_SkeletonUtils) return null;
    const Z = !!opts.zombie;
    const RB = !!opts.robot;
    const ztype = opts.ztype || 'shambler';
    const look = opts.look || (Z ? ztype : RB ? 'robot' : 'player');

    let charKey = null;
    if (this.mapId==='jiangshi') charKey=this.mingRig(opts);
    else if (RB) {
      charKey = 'bot';
    } else if (look === 'jieun' || ztype === 'jieun') {
      charKey = Z ? 'jieun_infected' : 'jieun';
    } else if (look === 'park' || ztype === 'park') {
      charKey = Z && this.charGltf.park_infected ? 'park_infected' : 'park';
    } else if (Z) {
      if (ztype === 'boss') charKey = 'boss';
      else if (ztype === 'brute') charKey = 'brute';
      else if (ztype === 'crawler') charKey = 'crawler';
      else if (ztype === 'screamer') charKey = 'screamer';
      else if (ztype === 'watcher') charKey = 'watcher';
      else if (opts.appearance && this.charGltf[opts.appearance]) charKey = opts.appearance;
      else charKey = opts.girl ? 'student_f' : 'student_m';
    } else if (look === 'player' || look === 'survivor') {
      const preferred = opts.girl ? 'survivor_f' : 'survivor_m';
      charKey = this.charGltf[preferred] ? preferred : opts.girl ? 'survivor_m' : 'survivor_f';
    } else return null;

    const gltf = this.charGltf[charKey];
    if (!gltf || !gltf.scene) return null;

    const root = new THREE.Group();
    const model = _SkeletonUtils.clone(gltf.scene);
    // GLB faces +Z; V1 character root faces -Z -> rotate PI around Y!
    model.rotation.y = Math.PI;
    const bbox = gltf.userData.bbox;
    if (bbox && !gltf.scene.getObjectByName('Sole_L0') && bbox.min.y < -0.02 && charKey !== 'boss' && charKey !== 'bot') {
      model.position.y = -bbox.min.y;
    }
    if (charKey === 'boss' || charKey === 'boss_corpse_general') {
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
          if (Z && charKey === 'park') {
            cm.color.setHex(0x91a499);
          } else if (RB && opts.cloth && cm.name === 'Turnaround PBR') {
            cm.color.lerp(new THREE.Color(opts.cloth), 0.38);
          } else if (Z && (charKey === 'student_m' || charKey === 'student_f')) {
            const v = opts.variant ?? 0;
            if (v === 1) cm.color.setHex(0x989c90);
            else if (v === 2) cm.color.setHex(0xa89490);
          }
          flashMats.push(cm);
          return cm;
        };
        o.material = Array.isArray(o.material) ? o.material.map(cloneMat) : cloneMat(o.material);
      }
    });

    // Pale cataracts for the Park fallback only.
    if (Z && charKey === 'park' && bones.Head) {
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

    // The original skinned pieces point into the wrist. Keep them hidden on every clip.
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
      // Bring the wide, parallel arms together in the companion pose. Edit a
      // private clip so the authored motion still blends with run and crouch.
      let motion = clip;
      if (charKey === 'jieun' && !Z && clip.name === 'shoot') {
        motion = clip.clone();
        const corrections = {
          UpperArm_R: [0, 0, -.32], Hand_R: [0, 0, .28],
          UpperArm_L: [0, -.08, .33], ForeArm_L: [0, 0, .22],
        };
        const q = new THREE.Quaternion();
        for (const track of motion.tracks) {
          const [bone, property] = track.name.split('.');
          if (property !== 'quaternion' || !corrections[bone]) continue;
          const delta = new THREE.Quaternion().setFromEuler(new THREE.Euler(...corrections[bone], 'ZYX'));
          for (let i = 0; i < track.values.length; i += 4) {
            q.fromArray(track.values, i).multiply(delta).normalize().toArray(track.values, i);
          }
        }
      }
      const act = mixer.clipAction(motion);
      actions[clip.name.replace(/_CharacterRig$/,'')] = act;
    }

    // The human and infected exports share a skeleton. Only the infected mesh has sole helpers.
    if (charKey === 'park' && !Z) {
      const turn = this.charGltf.park_infected?.animations.find(c => c.name === 'turn');
      if (turn) {
        const tracks = turn.tracks.filter(track => !track.name.startsWith('Sole_'));
        actions.turn = mixer.clipAction(new THREE.AnimationClip('turn', turn.duration, tracks));
      }
    }

    let curClip = null;
    const playClip = (name, fade = 0.18, timeScale = 1.0, once = false) => {
      let target = actions[name];
      if (!target) {
        // Fallback mapping across diverse character rigs
        const fallbacks = {
          death: ['fall', 'downed_crawl'],
          crouch_idle: ['cower_sit', 'idle'],
          crouch_walk: ['crawl', 'walk', 'idle'],
          aim_smg: ['aim', 'shoot', 'idle'],
          melee_swing: ['attack', 'punch', 'idle'],
          downed_crawl: ['crawl', 'wounded_floor', 'cower_sit', 'idle'],
          revive_kneel: ['kneel', 'crouch_idle', 'cower_sit', 'idle'],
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
        if (fade > 0) prev.crossFadeTo(target, fade, false);
        else prev.stop();
      }
    };

    // Absolute sampling keeps the two one-shots aligned with simulation and network time.
    const samplePose = (name, seconds) => {
      if (curClip !== name) {
        mixer.stopAllAction();
        playClip(name, 0, 1, true);
      }
      const action = actions[name];
      action.paused = true;
      action.time = Math.min(seconds, action.getClip().duration);
      mixer.update(0);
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
      playClip, samplePose,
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

    parts.v2 = { bones, mixer, playClip, actions };
    return parts;
  },

  // Start with the T-117 crawler frame, tuck the knees and fold the spine over the victim.
  // Cache joint rotations in the parent frame so repeated bites never accumulate drift.
  feedPose(b, seconds, lift, release = 0) {
    if(b.charKey==='jiangshi_crawler'){
      b.playClip('idle',.1);b.mixer.update(.016);
      if(b.bones.Head)b.bones.Head.rotation.x+=.28+.13*Math.sin(seconds*5);
      return;
    }
    if (b.charKey !== 'crawler' || !b.actions.idle) return;
    if (!b.feed) {
      b.playClip('idle', 0, 0);
      b.actions.idle.time = b.actions.idle.getClip().duration * .16;
      b.mixer.update(0);
      const joints = ['Spine','UpperArm_L','UpperArm_R','ForeArm_L','ForeArm_R','Neck','Head',
        'Thigh_L','Thigh_R','Shin_L','Shin_R','Shoulder_L','Shoulder_R'];
      const rotation = new THREE.Quaternion();
      const pose = joints.map(name => {
        const joint = b.bones[name];
        const parent = joint.parent.getWorldQuaternion(rotation).invert();
        return {joint, rest:joint.quaternion.clone(),
          forward:new THREE.Vector3(1,0,0).applyQuaternion(parent),
          up:new THREE.Vector3(0,1,0).applyQuaternion(parent),
          side:new THREE.Vector3(0,0,1).applyQuaternion(parent)};
      });
      b.feed = {pose, rotation, y:b.model.position.y};
    }
    const {pose,rotation} = b.feed;
    const bite = .6 + .6 * Math.sin(5*seconds + .7*Math.sin(3*seconds));
    // Blender world Z and Y correspond to +Y and -Z here. The actor faces +X.
    b.model.position.y = -.009 + .296 * (1-release);
    // Thighs descend from Spine on this rig. Counter its pitch to plant the knees.
    const pitch = -27+lift*16;
    const angles = [pitch,67,-70,35,-35,-17+bite+lift*27,-16+bite+lift*21,
      66-pitch,66-pitch,-37,-39,-27,30];
    pose.forEach(({joint,rest,up,side,forward},i) => {
      rotation.setFromAxisAngle(i>10 ? forward : i>0 && i<5 ? up : side, angles[i]*(1-release)*Math.PI/180);
      joint.quaternion.copy(rest).premultiply(rotation);
    });
  },
  clearFeed(b) {
    if (!b.feed) return;
    for (const {joint,rest} of b.feed.pose) joint.quaternion.copy(rest);
    b.model.position.y = b.feed.y;
    b.actions.idle.timeScale = 1;
    b.feed = null;
  },

  // T-117. Seek directly on late joins, then advance the actual mixer through
  // the last 200 ms so the first running stride starts at exactly 3.05 s.
  jieunRise(b, age) {
    if (!b.actions?.turn) return;
    if (age < 3.05) {
      b.samplePose('turn', age);
      return;
    }
    if (b.getCurClip() !== 'run') {
      b.samplePose('turn', 3.05);
      b.actions.turn.paused = false;
      b.playClip('run', .2, 1.08);
      b.blendAge = 3.05;
    }
    b.mixer.update(Math.max(0, age - b.blendAge));
    b.blendAge = age;
  },

  // Unscheduled hits and opposite-stride blends can dip below both source
  // poses. Correct only the visual mesh during those fades, never the AI root.
  groundJieun(b, dt) {
    if (b.charKey !== 'jieun_infected') return;
    b.model.position.y = 0;
    if (b.lastMotion !== b.getCurClip()) {
      b.lastMotion = b.getCurClip();
      b.groundTime = .25;
    }
    if (b.groundTime <= 0) return;
    b.groundTime -= dt;
    b.g.updateMatrixWorld(true);
    let min = b.g.position.y;
    b.model.traverse(mesh => {
      if (!mesh.isSkinnedMesh) return;
      mesh.computeBoundingBox();
      min = Math.min(min, mesh.boundingBox.min.y * mesh.matrixWorld.elements[5] + mesh.matrixWorld.elements[13]);
    });
    if (min < b.g.position.y) b.model.position.y = b.g.position.y - min + .0001;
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
      this.groundJieun(b, dt);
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
      const useRun = chase && (b.charKey==='jiangshi_guard'||z.type === 'jieun' || z.type === 'runner' || z.type === 'park' || z.type === 'watcher' || z.type === 'screamer');
      // Warped stride speed from V1's `gt.limp`: surges on good leg, stalls on bad leg!
      const limpWarp = z.robot || z.type === 'jieun' ? 1.0 : 1.0 + gt.limp * 0.42 * Math.sin(z.phase);
      const baseRate = useRun ? (z.type === 'runner' ? 1.32 : 1.08) : (chase ? 1.18 : 0.88);
      b.playClip(useRun ? 'run' : 'walk', 0.2, Math.max(0.35, baseRate * limpWarp), false);
    } else {
      b.playClip('idle', 0.25, 0.9, false);
    }

    // Advance skeletal animation
    b.mixer.update(dt);
    this.groundJieun(b, dt);

    // If the infected file failed, retain Park's face and bend his human posture.
    if (z.type === 'park' && b.charKey === 'park' && b.bones.Chest) {
      b.bones.Chest.rotation.x += 0.24;
      b.bones.Head.rotation.z += 0.16;
    }
    // The authored horror clips include body offsets and per-frame floor contact.
    if (z.robot && b.bones.Antenna) b.bones.Antenna.rotation.y += dt * 4;
  },

  /* Drive Rigged Survivor NPCs (Mr. Park Floor 3 wounded/convulsing & Ji-eun Floor 5 cowering/companion) */
  animateRiggedNPC(npc, dt, t, state = {}) {
    const b = npc.parts;
    if (!b || !b.isV2Rig) return;

    if (npc.corpse) {
      b.playClip('death', 0.1, 1.0, true);
      b.mixer.update(dt);
      return;
    }

    if (b.charKey === 'park') {
      b.g.rotation.x = 0;
      b.playClip(state.talking ? 'wounded_talk' : 'wounded_floor', 0.2, state.talking ? 1 : 0.85);
      b.mixer.update(dt);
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
      // Use the two-handed stance for the reload, with the socket tilted inward.
      if (npc.reloadT > 0) {
        b.playClip('shoot', .15, 0);
      } else if (state.shooting) {
        b.playClip('shoot', state.fired ? 0 : 0.08, 1.15, false);
      } else if (state.moving) {
        b.playClip('run', 0.16, state.spd > 3 ? 1.12 : 0.76, false);
      } else if (state.weak) {
        b.playClip('crouch_idle', 0.25, 0.85, false);
      } else {
        b.playClip('idle', 0.25, 0.95, false);
      }
      b.mixer.update(dt);
      if (npc.reloadT > 0) {
        const lift = Math.sin(Math.PI * state.reloadProgress);
        b.bones.ForeArm_L.rotation.x += .35 * lift;
        b.bones.Head.rotation.x += .25 * lift;
      }
    }
  },
};
