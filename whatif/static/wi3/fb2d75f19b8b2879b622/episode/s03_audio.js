// Story 03 extends the shared score, UI tones and mute preference with a
// percussion layer, synthesized fallbacks, and lazy-loaded physical-model
// foley (.wav) + seamless 8.0s circular-FFT ambient beds (0 clipping).
import { sound } from "./audio.js";

export function moodFor(id = "", extra = {}) {
  const up = String(id || "").toUpperCase();
  if (/CHARGE|COUP|BATTLE|CRISIS|URGEN|COMBAT|DEFENSE|LAST_STAND|AVALANCHE|HUNT|CLASH|WRATH|MARCH|DUNGEON|BLADE|DUEL|STORM|BLOOD|TRIBULATION|DEMON|ACTION|SURVIVAL/.test(up)) return "siege";
  if (/HORROR|GHOST|HAUNT|CURSE|NIGHTMARE|404|OCCULT|BLOOD_MOON/.test(up)) return "horror";
  if (/SYSTEM|CYBER|ASTRAL|PORTAL|DIMENSION|MATRIX|TRANSMIGRAT/.test(up)) return "scifi";
  if (/INTIMATE|EMOTIONAL|CANDLELIGHT|HEARTBREAK|PROMISE|WARM|SORROW|MIDNIGHT_OATH|VULNERABLE|REUNION|BOND|ROMANCE|GENTLE|SPRING|JIANGNAN|DAWN|VOW|PEACE|LOVE|NOSTALGI|MEMORY|HEARTFELT|COZY|FIREPLACE|MUSIC_BOX|WALTZ|ROADTRIP/.test(up)) return "tender";
  if (/MYSTERY|WHISPER|STEALTH|POISON|SECRET|TRUTH|REVE|INTERROGATION|HOURGLASS|INVESTIGATION|SILK|AMBUSH|PROPHECY|VAULT|DEDUCTION|NOIR|CASE|SHADOW|RAIN|MIRROR|DARKROOM|BLUEPRINT|CLIFFHANGER|BLIZZARD/.test(up)) return "suspense";
  if (extra?.isW2) {
    const tab = Number(extra.w2Tab || 1);
    const byTab = {
      1: "court",
      2: "xianxia",
      3: "tender",
      4: "campus",
      5: "scifi",
      6: "horror",
      7: "suspense",
      8: "action",
      10: "western_royal",
    };
    return byTab[tab] || "court";
  }
  return "court";
}

export function effectFor(cue) {
  if (["Jade","Teacups","WinterAir","SpringAir","Promise"].includes(cue)) return cue;
  if (/phone_vibrate|vibrate|rung/i.test(cue)) return "phoneVibrate";
  if (/phone|message|sms|notification|tin_nhan|ui_alert|minigame_start|system/i.test(cue)) return "phoneChime";
  if (/keyboard|typing|typewriter|go_phim/i.test(cue)) return "keyboard";
  if (/camera|shutter|chup_anh/i.test(cue)) return "cameraShutter";
  if (/elevator|ding|thang_may/i.test(cue)) return "elevatorDing";
  if (/champagne|clink|cung_ly/i.test(cue)) return "glassClink";
  if (/clock|tick|kim_dong_ho/i.test(cue)) return "clockTick";
  if (/door|creak|knock|cua_mo|go_cua/i.test(cue)) return "doorHeavy";
  if (/heartbeat|tim_dap|pulse/i.test(cue)) return "heartbeat";
  if (/shatter|porcelain|glass|choang|vỡ|chén/i.test(cue)) return "shatter";
  if (/arrow|whizz|whoosh|tên|xé gió/i.test(cue)) return "arrow";
  if (/blade|sword|clash|metal|chain|xoẹt|đao|kiếm|dao|xiềng/i.test(cue)) return "steel";
  if (/gong|bell|chiêng|chuông/i.test(cue)) return "gong";
  if (/thunder|crash|explos|drum|slam|impact|strike|gallop|hoof|đùng|trống|sấm|cạch|vó ngựa/i.test(cue)) return "impact";
  if (/fire|flame|crackle|brazier|lửa|cháy|lách tách/i.test(cue)) return "fire";
  if (/poison|venom|độc/i.test(cue)) return "poison";
  if (/wind|snow|rain|gió|tuyết|mưa/i.test(cue)) return "WinterAir";
  return "page";
}

// Verified node & script directive foley mapping (20 Batch 1 + 8 Batch 2 Set C 48kHz PCM cues).
export const NODE_FOLEY_MAP = Object.freeze({
  "ch01.s01.n001": "SFX_01_JADE_CUP_SET_ROSEWOOD",
  "ch01.s01.n005": "SFX_02_JADE_CUP_OMEN_TREMOR",
  "ch01.s02.n005": "SFX_04_PHOENIX_SEAL_LIFT_SILK",
  "ch01.s02.n010": "SFX_06_EMPRESS_SILK_SLEEVE_TURN",
  "ch01.s03.n000": "SFX_13_GUARD_SWORD_SCABBARD_SHIFT",
  "ch01.s03.n001": "SFX_12_PALACE_STONE_HALL_FOOTSTEPS",
  "ch02.s01.n001": "SFX_03_HOT_TEA_POUR_CELADON",
  "ch02.s01.n003": "SFX_07_COURT_KNEEL_SILK_AND_PEIYU",
  "ch03.s01.n001": "SFX_08_JADE_HAIRPIN_BUYAO_CHIME",
  "ch03.s01.n012": "W2S03_P2_SFX_C07_MOLTEN_WAX_PRESS_AND_PEEL",
  "ch05.s01.n001": "SFX_09_IMPERIAL_EDICT_UNROLL",
  "ch05.s03.n000": "SFX_13_GUARD_SWORD_SCABBARD_SHIFT",
  "ch06.s02.n007": "SFX_06_EMPRESS_SILK_SLEEVE_TURN",
  "ch06.s03.n002": "SFX_05_PHOENIX_SEAL_STAMP_DECREE",
  "ch07.s05.n000": "SFX_11_PALACE_CEDAR_LATTICE_CREAK",
  "ch08.s01.n001": "SFX_11_PALACE_CEDAR_LATTICE_CREAK",
  "ch08.s01.n012": "W2S03_P2_SFX_C08_SECRET_SCROLL_STONE_WEIGHT",
  "ch10.s01.n006": "W2S03_P2_SFX_C05_SILVER_WOLF_CLASP_FUR_SET",
  "ch12.s01.n000": "SFX_12_PALACE_STONE_HALL_FOOTSTEPS",
  "ch12.s01.n014": "W2S03_P4_SFX_03_BRAZIER_SCROLL_IGNITE",
  "ch12.s02.n001": "SFX_09_IMPERIAL_EDICT_UNROLL",
  "ch12.s02.n019": "SFX_05_PHOENIX_SEAL_STAMP_DECREE",
  "ch13.s04.n000": "SFX_10_CANDLE_GUST_OMEN_DRAFT",
  "ch13.s04.n002": "SFX_08_JADE_HAIRPIN_BUYAO_CHIME",
  "ch13.s04.n003": "SFX_08_JADE_HAIRPIN_BUYAO_CHIME",
  "ch14.s01.n000": "SFX_10_CANDLE_GUST_OMEN_DRAFT",
  "ch17.s02.n007": "SFX_13_GUARD_SWORD_SCABBARD_SHIFT",
  "ch18.s02.n003": "SFX_20_POISON_WINE_DROPLET_PLINK",
  "ch18.s03.n001": "SFX_06_EMPRESS_SILK_SLEEVE_TURN",
  "ch20.s01.n000": "SFX_01_JADE_CUP_SET_ROSEWOOD",
  "ch20.s04.n002": "SFX_13_GUARD_SWORD_SCABBARD_SHIFT",
  "ch21.s02.n002": "W2S03_P4_SFX_06_HEARTBEAT_TENSION_PULSE",
  "ch21.s02.n005": "SFX_07_COURT_KNEEL_SILK_AND_PEIYU",
  "ch22.s02.n009": "SFX_05_PHOENIX_SEAL_STAMP_DECREE",
  "ch23.s01.n003": "SFX_04_PHOENIX_SEAL_LIFT_SILK",
  "ch25.s01.n000": "SFX_09_IMPERIAL_EDICT_UNROLL",
  "ch25.s02.n001": "W2S03_P2_SFX_C04_BAMBOO_COVENANT_SLIP_SETTLE",
  "ch26.s01.n001": "W2S03_P4_SFX_05_GALLOPING_CAVALRY_SNOW",
  "ch28.s01.n002": "W2S03_P2_SFX_C01_BRONZE_TIGER_TALLY_STAMP",
  "ch28.s01.n004": "W2S03_P2_SFX_C03_DISPATCH_TUBE_SLIDE_STOP",
  "ch28.s02.n004": "SFX_13_GUARD_SWORD_SCABBARD_SHIFT",
  "ch28.s04.n002": "W2S03_P4_SFX_06_HEARTBEAT_TENSION_PULSE",
  "ch29.s02.n005": "W2S03_P4_SFX_02_BLIZZARD_CLIFF_ROPE_STRAIN",
  "ch32.s03.n002": "W2S03_P4_SFX_01_IRON_CHAINS_SHATTER",
  "ch35.s02.n004": "W2S03_P2_SFX_C03_DISPATCH_TUBE_SLIDE_STOP",
  "ch36.s03.n001": "SFX_08_JADE_HAIRPIN_BUYAO_CHIME",
  "ch36.s04.n004": "W2S03_P2_SFX_C06_CHARRED_SILK_FLUTTER_SETTLE",
  "ch37.s01.n001": "SFX_14_CHRONOS_HOURGLASS_REVERSAL",
  "ch40.s01.n000": "SFX_14_CHRONOS_HOURGLASS_REVERSAL",
  "ch40.s02.n001": "SFX_14_CHRONOS_HOURGLASS_REVERSAL",
  "ch40.s02.n002": "W2S03_P4_SFX_04_CHRONOS_CRYSTAL_SHATTER",
  "ch41.s03.n000": "SFX_05_PHOENIX_SEAL_STAMP_DECREE",
  "ch42.s02.n001": "W2S03_P2_SFX_C02_CELADON_GOBLET_TRAY_SLOSH",
  "ch42.s05.n006": "W2S03_P4_SFX_05_GALLOPING_CAVALRY_SNOW",
  "ch43.s02.n005": "SFX_05_PHOENIX_SEAL_STAMP_DECREE",
  "ch43.s04.n002": "SFX_13_GUARD_SWORD_SCABBARD_SHIFT",
  "ch44.s05.n001": "SFX_14_CHRONOS_HOURGLASS_REVERSAL",
  "ch45.s03.n001": "SFX_03_HOT_TEA_POUR_CELADON",
});

export function foleyFor(nodeId, sfxId = "", extra = {}) {
  if (!extra?.isW2 && nodeId && NODE_FOLEY_MAP[nodeId]) return NODE_FOLEY_MAP[nodeId];
  const s = String(sfxId || "");
  if (!s) return null;
  const isHist = !extra?.isW2 || [1, 2, 10].includes(Number(extra?.w2Tab || 1));
  if (/chain|manacle|shackle|xiềng|xích/i.test(s)) return "W2S03_P4_SFX_01_IRON_CHAINS_SHATTER";
  if (/rope.*snap|rope.*strain|cliff.*wind|dây_thừng/i.test(s)) return "W2S03_P4_SFX_02_BLIZZARD_CLIFF_ROPE_STRAIN";
  if (/heartbeat|pulse|tim_dap|nhịp_tim/i.test(s)) return "W2S03_P4_SFX_06_HEARTBEAT_TENSION_PULSE";
  if (/gallop|hooves|cavalry|warhorse|vó_ngựa|ngựa_phi/i.test(s)) return "W2S03_P4_SFX_05_GALLOPING_CAVALRY_SNOW";
  if (/brazier.*ignite|burn.*scroll|charred|lò_than|thiêu/i.test(s)) return "W2S03_P4_SFX_03_BRAZIER_SCROLL_IGNITE";
  if (/hourglass.*shatter|chronos.*break|time.*shatter/i.test(s)) return "W2S03_P4_SFX_04_CHRONOS_CRYSTAL_SHATTER";
  if (/single crimson drop striking the wine|poison.*drop|nhỏ_độc/i.test(s)) return "SFX_20_POISON_WINE_DROPLET_PLINK";
  if (/wooden box clicking open.*jade-and-gold seal|seal.*lift|ngọc_tỷ/i.test(s)) return "SFX_04_PHOENIX_SEAL_LIFT_SILK";
  if (/seal.*stamp|đóng_ấn|tiger_tally|hổ_phù/i.test(s)) return "SFX_05_PHOENIX_SEAL_STAMP_DECREE";
  if (/silk scrolls whispering|edict|unfurl|scroll|chiếu_thư|cuộn_giấy/i.test(s)) return "SFX_09_IMPERIAL_EDICT_UNROLL";
  if (/porcelain teacups|teacup|tea.*pour|rót_trà|chén_trà/i.test(s)) return "SFX_03_HOT_TEA_POUR_CELADON";
  if (/jade.*cup|goblet|wine_cup|chén_ngọc/i.test(s)) return "SFX_01_JADE_CUP_SET_ROSEWOOD";
  if (/hairpin|buyao|trâm_ngọc/i.test(s)) return "SFX_08_JADE_HAIRPIN_BUYAO_CHIME";
  if (/whisper of silk|sleeve|kneel|vạt_áo|quỳ/i.test(s) && isHist) return "SFX_06_EMPRESS_SILK_SLEEVE_TURN";
  if (/wooden door creaking.*rush of snowy wind|candle.*gust|nến_tắt|gió_lùa/i.test(s)) return "SFX_10_CANDLE_GUST_OMEN_DRAFT";
  if (/lattice.*creak|cửa_gỗ/i.test(s) && isHist) return "SFX_11_PALACE_CEDAR_LATTICE_CREAK";
  if (/snowstorm reverses|hourglass|time_loop/i.test(s)) return "SFX_14_CHRONOS_HOURGLASS_REVERSAL";
  if (/saber|sword|blade|armor|scabbard|kiếm|đao|giáp/i.test(s) && isHist) return "SFX_13_GUARD_SWORD_SCABBARD_SHIFT";
  if (/footsteps|strides|tiếng_bước_chân|footstep/i.test(s)) return "SFX_12_PALACE_STONE_HALL_FOOTSTEPS";
  if (/wax.*seal|sáp_niêm/i.test(s)) return "W2S03_P2_SFX_C07_MOLTEN_WAX_PRESS_AND_PEEL";
  return null;
}

export function ambienceForBg(bgId = "", extra = {}) {
  if (extra?.isW2) {
    const bm = extra.bgMeta || {};
    const tab = Number(extra.w2Tab || 1);
    if (bm.weather === "embers") return "AMB_17_BURNING_COURTYARD_COUP_LOOP";
    if (bm.weather === "snow" || bm.weather === "rain") return "AMB_15_WINTER_COURTYARD_WIND_LOOP";
    if (tab === 5 || tab === 6) return bm.time === "day" || bm.time === "dawn" ? "SHELL:w2_dream_realm" : "AMB_18_CHRONOS_OBSERVATORY_ASTRAL_LOOP";
    if (bm.weather === "petals" || bm.time === "day" || tab === 4) return "AMB_19_SPRING_PEAR_VERANDA_BREEZE_LOOP";
    if (bm.time === "dusk" || bm.time === "dawn") return "SHELL:afterglow_dusk";
    return [1, 2, 10].includes(tab) ? "AMB_16_PALACE_NIGHT_BRAZIER_LOOP" : "SHELL:w2_dream_realm";
  }
  if (!bgId) return null;
  if (["BG_S03_09", "BG_S03_28", "BG_S03_30", "BG_S03_32", "BG_S03_47"].includes(bgId)) return "AMB_17_BURNING_COURTYARD_COUP_LOOP";
  if (["BG_S03_17", "BG_S03_34", "BG_S03_35", "BG_S03_40"].includes(bgId)) return "AMB_18_CHRONOS_OBSERVATORY_ASTRAL_LOOP";
  if (["BG_S03_pear", "BG_S03_37", "BG_S03_38", "BG_S03_39"].includes(bgId)) return "AMB_19_SPRING_PEAR_VERANDA_BREEZE_LOOP";
  if (["BG_S03_01", "BG_S03_04", "BG_S03_06", "BG_S03_08", "BG_S03_10", "BG_S03_13", "BG_S03_19", "BG_S03_21", "BG_S03_22", "BG_S03_24", "BG_S03_25", "BG_S03_27", "BG_S03_29", "BG_S03_31", "BG_S03_33", "BG_S03_46"].includes(bgId))
    return "AMB_15_WINTER_COURTYARD_WIND_LOOP";
  if (bgId.startsWith("BG_S03_")) return "AMB_16_PALACE_NIGHT_BRAZIER_LOOP";
  return null;
}

const AMBIENT_VOL_KEY = "wi3.story03.ambientVolume";
const MAX_WAV_BUFFERS = 10;

function storedAmbientVolume() {
  try {
    const raw = localStorage.getItem(AMBIENT_VOL_KEY);
    if (raw == null) return sound.bgmVolume ?? 1;
    const v = Number(raw);
    return Number.isFinite(v) && v >= 0 && v <= 1 ? v : 1;
  } catch {
    return 1;
  }
}

function sfxAssetUrl(id) {
  if (typeof id === "string" && id.startsWith("SHELL:")) {
    return new URL(`static/audio/${id.slice(6)}.wav`, document.baseURI).href;
  }
  return new URL(`static/assets/story03/sfx/${id}.wav`, document.baseURI).href;
}

export function storySound(signal) {
  let ctx, master, ambientBus, bedGain, pulse, mood, step = 0, ambientVolume = storedAmbientVolume();
  let activeBedId = null, activeBedNode = null, activeBedFadeGain = null, bedToken = 0, voiceDucked = false, modalPaused = false;
  let lastFoleyId = null, playedFoleyCount = 0;
  const decodedCache = new Map();
  const inflight = new Map();

  sound.setBgmVolume?.(ambientVolume);
  const active = () => !sound.muted && !document.hidden && !modalPaused && ctx?.state === "running";

  function cacheBuffer(id, buf) {
    if (!id || !buf) return;
    if (decodedCache.has(id)) decodedCache.delete(id);
    else if (decodedCache.size >= MAX_WAV_BUFFERS) {
      const oldest = decodedCache.keys().next().value;
      if (oldest && oldest !== activeBedId) decodedCache.delete(oldest);
    }
    decodedCache.set(id, buf);
  }

  async function loadWavBuffer(id) {
    if (!ctx || signal.aborted) return null;
    if (decodedCache.has(id)) return decodedCache.get(id);
    if (inflight.has(id)) return inflight.get(id);
    const p = fetch(sfxAssetUrl(id), { mode: "same-origin", signal })
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((bytes) => (bytes && ctx && !signal.aborted ? ctx.decodeAudioData(bytes.slice(0)) : null))
      .then((buf) => {
        if (buf) cacheBuffer(id, buf);
        return buf;
      })
      .catch(() => null)
      .finally(() => inflight.delete(id));
    inflight.set(id, p);
    return p;
  }

  function note(from, to, duration, level, offset = 0, type = "sine") {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    const at = ctx.currentTime + offset;
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + duration);
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    osc.connect(gain).connect(ambientBus || master);
    osc.start(at);
    osc.stop(at + duration + .01);
  }

  let stringsUntil = 0;
  function strings(reply) {
    if (ctx.currentTime < stringsUntil) return;
    stringsUntil = ctx.currentTime + 1.32;
    const phrase = reply ? [392, 329.63, 261.63] : [196, 261.63, 329.63, 587.33];
    const timing = reply ? [0, .18, .54] : [0, .105, .24, .52];
    phrase.forEach((hz, i) => {
      const at = timing[i], level = (reply ? .021 : .027) * (i ? 1 : 1.2);
      note(hz * 1.009, hz, 2.35, level, at);
      note(hz * 2.016, hz * 2.003, .92, level * .42, at);
      note(hz * 3.04, hz * 3.02, .32, level * .21, at);
      note(hz * 1.003, hz, 1.8, level * .22, at + .09);
    });
  }

  function beat() {
    if (!active()) return;
    note(120, 48, .55, step++ % 4 ? .038 : .09);
    if (step % 4 === 0) note(160, 66, .24, .045, .24);
  }

  function syncBedGain() {
    if (!bedGain || !ctx) return;
    const target = (sound.muted || document.hidden || modalPaused)
      ? 0
      : (voiceDucked ? 0.22 * 0.631 : 0.22); // -4 dB ducking under voiceover
    bedGain.gain.setTargetAtTime(target, ctx.currentTime, 0.06);
  }

  function fadeOutAndStopBed(node, gNode, immediate = false) {
    if (!node) return;
    if (immediate || !ctx || !gNode) {
      try { node.stop(); } catch {}
      try { node.disconnect(); gNode?.disconnect(); } catch {}
      return;
    }
    try {
      const now = ctx.currentTime;
      gNode.gain.cancelScheduledValues(now);
      gNode.gain.setValueAtTime(Math.max(0.0001, gNode.gain.value), now);
      gNode.gain.linearRampToValueAtTime(0.0001, now + 0.65);
      node.stop(now + 0.68);
      setTimeout(() => {
        try { node.disconnect(); gNode.disconnect(); } catch {}
      }, 740);
    } catch {
      try { node.stop(); node.disconnect(); gNode.disconnect(); } catch {}
    }
  }

  function stopBed(immediate = false) {
    bedToken++;
    activeBedId = null;
    if (activeBedNode) {
      fadeOutAndStopBed(activeBedNode, activeBedFadeGain, immediate);
      activeBedNode = null;
      activeBedFadeGain = null;
    }
  }

  async function setAmbienceBed(bedId) {
    if (!bedId) {
      stopBed(false);
      return;
    }
    if (bedId === activeBedId && activeBedNode) {
      syncBedGain();
      return;
    }
    activeBedId = bedId;
    if (!ctx) return;
    const tok = ++bedToken;
    const buf = await loadWavBuffer(bedId);
    if (!buf || tok !== bedToken || signal.aborted || !ctx) return;
    const oldNode = activeBedNode;
    const oldGain = activeBedFadeGain;
    const src = ctx.createBufferSource();
    const fadeGain = ctx.createGain();
    const now = ctx.currentTime;
    fadeGain.gain.setValueAtTime(0.0001, now);
    fadeGain.gain.linearRampToValueAtTime(1.0, now + 0.65);
    src.buffer = buf;
    src.loop = true;
    src.connect(fadeGain).connect(bedGain);
    src.start(0);
    activeBedNode = src;
    activeBedFadeGain = fadeGain;
    if (oldNode) fadeOutAndStopBed(oldNode, oldGain, false);
    syncBedGain();
  }

  async function playFoleyWav(foleyId) {
    if (!foleyId || !active()) return false;
    const buf = await loadWavBuffer(foleyId);
    if (!buf || !active() || signal.aborted) return false;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    g.gain.value = 0.78;
    src.buffer = buf;
    src.connect(g).connect(ambientBus || master);
    src.onended = () => {
      try { src.disconnect(); g.disconnect(); } catch {}
    };
    src.start(0);
    lastFoleyId = foleyId;
    playedFoleyCount++;
    try {
      window.heard ??= new Set();
      window.heard.add(foleyId);
    } catch {}
    return true;
  }

  function refresh() {
    clearInterval(pulse);
    if (master && ctx) master.gain.setTargetAtTime(sound.muted || document.hidden ? 0 : 1, ctx.currentTime, .035);
    if (ambientBus && ctx) ambientBus.gain.setTargetAtTime(ambientVolume, ctx.currentTime, .04);
    syncBedGain();
    if (mood === "siege" && ctx && !sound.muted && !document.hidden && !modalPaused) {
      step = 0;
      beat();
      pulse = setInterval(beat, 465);
    }
  }

  function unlock() {
    if (sound.muted || signal.aborted) return;
    sound.unlock();
    try {
      if (!ctx && sound.available) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.connect(ctx.destination);
        ambientBus = ctx.createGain();
        ambientBus.gain.value = ambientVolume;
        ambientBus.connect(master);
        bedGain = ctx.createGain();
        bedGain.gain.value = 0.22;
        bedGain.connect(ambientBus);
        refresh();
        if (activeBedId && !activeBedNode) {
          const pendingBed = activeBedId;
          activeBedId = null;
          setAmbienceBed(pendingBed);
        }
      }
      if (ctx?.state === "suspended") ctx.resume().catch(() => {});
    } catch { /* Browsers without usable audio still support silent reading. */ }
  }

  function playSynthFallback(sfxId, nodeId) {
    if (!sfxId || !active()) return;
    switch (effectFor(sfxId)) {
      case "Jade":
      case "Teacups": {
        const hz = sfxId === "Jade" ? 1320 : 898;
        [1, 2.18, 3.32].forEach((part, i) => {
          note(hz * part, hz * part * .995, .97 / (1 + i), .036 / (1 + i));
          note(hz * part * .89, hz * part * .888, .78 / (1 + i), .022 / (1 + i), .14);
        });
        break;
      }
      case "Promise":
        strings(nodeId === "ch30.s03.n006" || nodeId === "ch37.s03.n011");
        break;
      case "SpringAir":
        [0,.21,.55].forEach((dt,i) => note(2080 + 90*i,3300 - 130*i,.17,.011,dt));
        break;
      case "WinterAir": {
        const duration = 3.8, at = ctx.currentTime;
        const data = ctx.createBuffer(1, Math.ceil(duration * ctx.sampleRate), ctx.sampleRate);
        const samples = data.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        const air = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
        air.buffer = data;
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(390, at);
        filter.frequency.linearRampToValueAtTime(760, at + 1.4);
        filter.frequency.linearRampToValueAtTime(300, at + duration);
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(.115, at + .85);
        gain.gain.linearRampToValueAtTime(0, at + duration);
        air.connect(filter).connect(gain).connect(ambientBus || master);
        air.start(at);
        break;
      }
      case "shatter":
        [1250, 1844, 2833, 2200, 1450].forEach((hz, i) => note(hz, hz * .72, .32, .035, i * .035, "triangle"));
        break;
      case "gong":
        [146, 294, 419, 612].forEach((hz, i) => note(hz, hz * .98, 2.2, .062 / (1 + i)));
        break;
      case "steel":
        note(1240, 780, .38, .055, 0, "triangle");
        note(1920, 1890, .8, .025);
        break;
      case "impact":
        note(135, 34, .96, .14, 0, "triangle");
        note(95, 45, .74, .08, .09);
        break;
      case "arrow": note(1840, 190, .23, .048, 0, "triangle"); break;
      case "poison": note(393, 92, 1.2, .05); note(385, 91, .9, .045); break;
      case "fire":
        [350, 940, 640, 1170, 480].forEach((hz, i) => note(hz, 64, .085, .05, i * .074, "triangle"));
        break;
      case "heartbeat":
        note(78, 42, .18, .12, 0, "sine");
        note(96, 48, .15, .09, .22, "sine");
        break;
      case "phoneChime":
      case "phoneVibrate":
      case "keyboard":
      case "cameraShutter":
      case "elevatorDing":
      case "doorHeavy":
      case "glassClink":
      case "clockTick":
        sound.sfx(effectFor(sfxId));
        break;
      default: sound.sfx("page");
    }
  }

  function scene(bgmId, sfxId, nodeId, extra = {}) {
    const next = moodFor(bgmId, extra);
    if (next !== mood) {
      mood = next;
      const genreMap = {
        court: "historical",
        xianxia: "xianxia",
        tender: "romance",
        campus: "campus",
        scifi: "scifi",
        horror: "horror",
        suspense: "mystery",
        siege: "historical",
        action: "action",
        western_royal: "western_royal",
      };
      sound.setGenre(genreMap[mood] || "historical");
      refresh();
    }
    if (extra.bgId || extra.isW2) {
      setAmbienceBed(ambienceForBg(extra.bgId, extra));
    }

    const foleyId = extra.fresh !== false ? foleyFor(nodeId, sfxId, extra) : null;
    if (foleyId && active()) {
      playFoleyWav(foleyId).then((ok) => {
        if (!ok && sfxId) playSynthFallback(sfxId, nodeId);
      });
      if (sfxId === "Promise") playSynthFallback(sfxId, nodeId);
      return;
    }
    playSynthFallback(sfxId, nodeId);
  }

  function setVoiceDuck(talking) {
    voiceDucked = Boolean(talking);
    syncBedGain();
  }

  function setModalPaused(paused) {
    if (modalPaused === Boolean(paused)) return;
    modalPaused = Boolean(paused);
    refresh();
  }

  const off = sound.subscribe(refresh);
  document.addEventListener("visibilitychange", refresh, { signal });
  signal.addEventListener("abort", () => {
    off();
    clearInterval(pulse);
    stopBed(true);
    decodedCache.clear();
    inflight.clear();
    ctx?.close().catch(() => {});
    sound.stop();
  }, { once: true });

  function voiceBus() {
    unlock();
    return ctx && master ? { context: ctx, output: master } : null;
  }

  function setAmbientVolume(value) {
    const v = Math.max(0, Math.min(1, Number(value)));
    if (!Number.isFinite(v)) return ambientVolume;
    ambientVolume = v;
    try { localStorage.setItem(AMBIENT_VOL_KEY, String(ambientVolume)); } catch {}
    sound.setBgmVolume?.(ambientVolume);
    if (ambientBus && ctx) ambientBus.gain.setTargetAtTime(ambientVolume, ctx.currentTime, .04);
    return ambientVolume;
  }

  return {
    unlock,
    scene,
    voiceBus,
    setAmbientVolume,
    setVoiceDuck,
    setModalPaused,
    get ambientVolume() { return ambientVolume; },
    toggle() { sound.toggle(); unlock(); },
    get mood() { return mood; },
    get activeAmbience() { return activeBedId; },
    get isAmbiencePlaying() { return Boolean(activeBedNode && active()); },
    get lastFoley() { return lastFoleyId; },
    get playedFoleyCount() { return playedFoleyCount; },
    get voiceDucked() { return voiceDucked; },
    tapMediaStream() {
      unlock();
      if (!ctx || !master) return null;
      const dest = ctx.createMediaStreamDestination();
      master.connect(dest);
      return dest.stream;
    },
  };
}
