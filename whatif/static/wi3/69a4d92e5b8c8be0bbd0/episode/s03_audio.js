// Story 03 extends the shared score, UI tones and mute preference with a
// percussion layer, synthesized fallbacks, and lazy-loaded physical-model
// foley (.wav) + seamless 8.0s circular-FFT ambient beds (0 clipping).
import { sound } from "./audio.js";

export function moodFor(id = "") {
  if (/CHARGE|COUP|BATTLE|CRISIS|URGEN|COMBAT|DEFENSE|LAST_STAND|AVALANCHE|HUNT|CLASH|WRATH|MARCH|DUNGEON|BLADE|DUEL|STORM|BLOOD|TRIBULATION|DEMON|ACTION|SURVIVAL/.test(id)) return "siege";
  if (/INTIMATE|EMOTIONAL|CANDLELIGHT|HEARTBREAK|PROMISE|WARM|SORROW|MIDNIGHT_OATH|VULNERABLE|REUNION|BOND|ROMANCE|GENTLE|SPRING|JIANGNAN|DAWN|VOW|PEACE|LOVE/.test(id)) return "tender";
  if (/MYSTERY|WHISPER|STEALTH|POISON|SECRET|TRUTH|REVE|INTERROGATION|HOURGLASS|INVESTIGATION|SILK|AMBUSH|PROPHECY|VAULT|DEDUCTION|NOIR|GHOST|HORROR|CASE|SHADOW|RAIN|SYSTEM|MIRROR/.test(id)) return "suspense";
  return "court";
}

export function effectFor(cue) {
  if (["Jade","Teacups","WinterAir","SpringAir","Promise"].includes(cue)) return cue;
  if (/shatter|porcelain|glass|choang|vỡ|chén/i.test(cue)) return "shatter";
  if (/arrow|whizz|whoosh|tên|xé gió/i.test(cue)) return "arrow";
  if (/blade|sword|clash|metal|xoẹt|đao|kiếm|dao/i.test(cue)) return "steel";
  if (/gong|bell|chiêng|chuông/i.test(cue)) return "gong";
  if (/thunder|crash|explos|drum|slam|impact|strike|đùng|trống|sấm|cạch|vó ngựa/i.test(cue)) return "impact";
  if (/fire|flame|crackle|lửa|cháy|lách tách/i.test(cue)) return "fire";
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
  "ch12.s02.n001": "SFX_09_IMPERIAL_EDICT_UNROLL",
  "ch13.s04.n000": "SFX_10_CANDLE_GUST_OMEN_DRAFT",
  "ch13.s04.n002": "SFX_08_JADE_HAIRPIN_BUYAO_CHIME",
  "ch13.s04.n003": "SFX_08_JADE_HAIRPIN_BUYAO_CHIME",
  "ch14.s01.n000": "SFX_10_CANDLE_GUST_OMEN_DRAFT",
  "ch18.s02.n003": "SFX_20_POISON_WINE_DROPLET_PLINK",
  "ch18.s03.n001": "SFX_06_EMPRESS_SILK_SLEEVE_TURN",
  "ch20.s01.n000": "SFX_01_JADE_CUP_SET_ROSEWOOD",
  "ch21.s02.n005": "SFX_07_COURT_KNEEL_SILK_AND_PEIYU",
  "ch22.s02.n009": "SFX_05_PHOENIX_SEAL_STAMP_DECREE",
  "ch23.s01.n003": "SFX_04_PHOENIX_SEAL_LIFT_SILK",
  "ch25.s01.n000": "SFX_09_IMPERIAL_EDICT_UNROLL",
  "ch25.s02.n001": "W2S03_P2_SFX_C04_BAMBOO_COVENANT_SLIP_SETTLE",
  "ch28.s01.n002": "W2S03_P2_SFX_C01_BRONZE_TIGER_TALLY_STAMP",
  "ch28.s01.n004": "W2S03_P2_SFX_C03_DISPATCH_TUBE_SLIDE_STOP",
  "ch28.s02.n004": "SFX_13_GUARD_SWORD_SCABBARD_SHIFT",
  "ch36.s04.n004": "W2S03_P2_SFX_C06_CHARRED_SILK_FLUTTER_SETTLE",
  "ch37.s01.n001": "SFX_14_CHRONOS_HOURGLASS_REVERSAL",
  "ch40.s01.n000": "SFX_14_CHRONOS_HOURGLASS_REVERSAL",
  "ch40.s02.n001": "SFX_14_CHRONOS_HOURGLASS_REVERSAL",
  "ch41.s03.n000": "SFX_05_PHOENIX_SEAL_STAMP_DECREE",
  "ch42.s02.n001": "W2S03_P2_SFX_C02_CELADON_GOBLET_TRAY_SLOSH",
  "ch43.s04.n002": "SFX_13_GUARD_SWORD_SCABBARD_SHIFT",
  "ch45.s03.n001": "SFX_03_HOT_TEA_POUR_CELADON",
});

export function foleyFor(nodeId, sfxId = "") {
  if (nodeId && NODE_FOLEY_MAP[nodeId]) return NODE_FOLEY_MAP[nodeId];
  const s = String(sfxId || "");
  if (!s) return null;
  if (/single crimson drop striking the wine/i.test(s)) return "SFX_20_POISON_WINE_DROPLET_PLINK";
  if (/wooden box clicking open.*jade-and-gold seal/i.test(s)) return "SFX_04_PHOENIX_SEAL_LIFT_SILK";
  if (/silk scrolls whispering as they unfurl/i.test(s)) return "SFX_09_IMPERIAL_EDICT_UNROLL";
  if (/whisper of silk.*jade cups gliding/i.test(s)) return "SFX_06_EMPRESS_SILK_SLEEVE_TURN";
  if (/wooden door creaking.*rush of snowy wind/i.test(s)) return "SFX_10_CANDLE_GUST_OMEN_DRAFT";
  if (/snowstorm reverses in a rush of sound/i.test(s)) return "SFX_14_CHRONOS_HOURGLASS_REVERSAL";
  if (/saber clattering|sword/i.test(s)) return "SFX_13_GUARD_SWORD_SCABBARD_SHIFT";
  if (/footsteps/i.test(s)) return "SFX_12_PALACE_STONE_HALL_FOOTSTEPS";
  return null;
}

export function ambienceForBg(bgId = "") {
  if (!bgId) return null;
  if (["BG_S03_09", "BG_S03_28", "BG_S03_30", "BG_S03_32"].includes(bgId)) return "AMB_17_BURNING_COURTYARD_COUP_LOOP";
  if (["BG_S03_17", "BG_S03_34", "BG_S03_35", "BG_S03_40"].includes(bgId)) return "AMB_18_CHRONOS_OBSERVATORY_ASTRAL_LOOP";
  if (["BG_S03_pear", "BG_S03_37", "BG_S03_38", "BG_S03_39"].includes(bgId)) return "AMB_19_SPRING_PEAR_VERANDA_BREEZE_LOOP";
  if (["BG_S03_01", "BG_S03_04", "BG_S03_06", "BG_S03_08", "BG_S03_10", "BG_S03_13", "BG_S03_19", "BG_S03_21", "BG_S03_22", "BG_S03_24", "BG_S03_25", "BG_S03_27", "BG_S03_29", "BG_S03_31", "BG_S03_33"].includes(bgId))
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
  return new URL(`static/assets/story03/sfx/${id}.wav`, document.baseURI).href;
}

export function storySound(signal) {
  let ctx, master, ambientBus, bedGain, pulse, mood, step = 0, ambientVolume = storedAmbientVolume();
  let activeBedId = null, activeBedNode = null, bedToken = 0, voiceDucked = false, modalPaused = false;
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

  function stopBed() {
    bedToken++;
    activeBedId = null;
    if (activeBedNode) {
      try { activeBedNode.stop(); } catch {}
      try { activeBedNode.disconnect(); } catch {}
      activeBedNode = null;
    }
  }

  async function setAmbienceBed(bedId) {
    if (!bedId) {
      stopBed();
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
    if (activeBedNode) {
      try { activeBedNode.stop(); } catch {}
      try { activeBedNode.disconnect(); } catch {}
      activeBedNode = null;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(bedGain);
    src.start(0);
    activeBedNode = src;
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
      default: sound.sfx("page");
    }
  }

  function scene(bgmId, sfxId, nodeId, extra = {}) {
    const next = moodFor(bgmId);
    if (next !== mood) {
      mood = next;
      sound.setGenre({ court: "historical", tender: "romance", suspense: "mystery", siege: "historical" }[mood]);
      refresh();
    }
    if (!extra.isW2 && extra.bgId) {
      setAmbienceBed(ambienceForBg(extra.bgId));
    } else if (extra.isW2 && activeBedId) {
      stopBed();
    }

    const foleyId = !extra.isW2 && extra.fresh !== false ? foleyFor(nodeId, sfxId) : null;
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
    stopBed();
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
  };
}
