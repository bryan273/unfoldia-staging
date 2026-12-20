// Dialogue uses the episode's AudioContext so mute, tab visibility and teardown
// apply to the same output as ambience. No system speech or remote fallback.
import { recordings } from "./s03_voice_bank.js";
import { sound } from "./audio.js";
import { s03Partner, s03VoiceVariant } from "./s03_engine.js";

const KEY = "wi3.story03.voice";
const VOL_KEY = "wi3.story03.voiceVolume";
const MAX_PREFETCH_CACHE = 6;

// Measured EBU R128 integrated loudness trims toward -16.5 LUFS target so all
// approved recordings share even perceived loudness without mutating MP3 hashes.
const CLIP_TRIM_DB = Object.freeze({
  "en/ch01.s01.n003.mp3": 2.8,
  "en/ch01.s01.n004.mc_f.mp3": 5.7,
  "en/ch01.s01.n004.mc_m.mp3": 3.1,
  "en/ch01.s01.n009.mp3": 6.0,
  "en/ch30.s03.n006.mp3": 4.6,
  "id/ch01.s01.n000.mp3": 1.6,
  "id/ch01.s01.n001.mp3": 2.5,
  "id/ch01.s01.n002.mp3": 1.5,
  "id/ch01.s01.n003.mp3": 2.1,
  "id/ch01.s01.n004.mc_f.mp3": 3.7,
  "id/ch01.s01.n004.mc_m.mp3": 3.8,
  "id/ch01.s01.n005.mp3": 1.8,
  "id/ch01.s01.n008.mp3": 2.0,
  "id/ch01.s01.n009.mp3": 3.2,
  "id/ch01.s01.n010.mp3": 1.7,
  "id/ch30.s03.n000.mp3": 1.5,
  "id/ch30.s03.n002.mp3": 1.5,
  "id/ch30.s03.n004.mp3": 1.4,
  "id/ch30.s03.n005.mp3": 1.8,
  "id/ch30.s03.n006.mp3": 4.0,
  "vi/ch01.s01.n003.mp3": 5.8,
  "vi/ch01.s01.n004.mc_f.mp3": 4.8,
  "vi/ch01.s01.n004.mc_m.mp3": 4.7,
  "vi/ch01.s01.n009.mp3": 4.6,
  "vi/ch30.s03.n006.mp3": 5.6,
  "zh/ch01.s01.n003.mp3": 3.3,
  "zh/ch01.s01.n004.mc_f.mp3": 4.2,
  "zh/ch01.s01.n004.mc_m.mp3": 4.9,
  "zh/ch01.s01.n009.mp3": 3.1,
  "zh/ch30.s03.n006.mp3": 1.1,
});

export function clipTrimGainFor(url) {
  if (!url) return 1;
  const clean = String(url).split("?")[0];
  const idx = clean.indexOf("/voice/");
  const rel = idx >= 0 ? clean.slice(idx + 7) : "";
  const db = CLIP_TRIM_DB[rel] || 0;
  return db ? 10 ** (db / 20) : 1;
}
export function voiceFile(lang, node, run) {
  const bank = recordings[lang];
  if (!bank || !node || !run || run.status !== "active") return null;
  let key = node.nodeId;
  if (node.speakerId === "mc") key += run.mcId?.startsWith("MC_M") ? ".mc_m" : ".mc_f";
  if (node.speakerId === "partner") key += "." + s03Partner(run);
  key += s03VoiceVariant(lang, node, run.flags);
  if (node.variant && run.flags[node.variant.flag]) key += ".alt";
  const file = bank[key];
  return file ? new URL("static/assets/story03/voice/" + lang + "/" + file, document.baseURI).href : null;
}

export function narration(root, signal, bus) {
  let enabled = true, volume = 1, current, pending, playing, activeNodes = [], started, clock, generation = 0;
  let chainCtx = null, userGain = null, softLimiter = null;
  const byteCache = new Map();
  const inflightPrefetch = new Map();
  try { enabled = localStorage.getItem(KEY) !== "false"; } catch { /* Memory only. */ }
  try {
    const rawVol = localStorage.getItem(VOL_KEY);
    if (rawVol != null) {
      const v = Number(rawVol);
      if (Number.isFinite(v) && v >= 0 && v <= 1) volume = v;
    }
  } catch { /* Memory only. */ }

  function ensureVoiceChain(ctx) {
    if (chainCtx === ctx.context && userGain && softLimiter) return userGain;
    chainCtx = ctx.context;
    userGain = chainCtx.createGain();
    userGain.gain.value = volume;
    softLimiter = chainCtx.createDynamicsCompressor();
    softLimiter.threshold.value = -2.0;
    softLimiter.knee.value = 6.0;
    softLimiter.ratio.value = 12.0;
    softLimiter.attack.value = 0.003;
    softLimiter.release.value = 0.14;
    userGain.connect(softLimiter).connect(ctx.output);
    return userGain;
  }

  function cachePut(url, buf) {
    if (!url || !buf) return;
    if (byteCache.has(url)) byteCache.delete(url);
    else if (byteCache.size >= MAX_PREFETCH_CACHE) {
      const oldest = byteCache.keys().next().value;
      if (oldest) byteCache.delete(oldest);
    }
    byteCache.set(url, buf);
  }

  function abortPrefetches() {
    for (const ctrl of inflightPrefetch.values()) ctrl.abort();
    inflightPrefetch.clear();
  }

  function state(value) {
    root.dataset.voice = value;
    const replay = root.querySelector(".s03-replay");
    if (replay) {
      replay.disabled = sound.muted || !enabled;
      replay.dataset.playing = String(value === "talking");
    }
  }
  function stop(clear = false) {
    generation++;
    clearTimeout(clock);
    pending?.abort();
    pending = null;
    if (clear) current = null;
    if (playing) {
      playing.onended = null;
      try { playing.stop(); } catch {}
      try { playing.disconnect(); } catch {}
      playing = null;
      for (const n of activeNodes.splice(0)) {
        try { n.disconnect(); } catch {}
      }
      sound.duckSpeech(false);
    }
    state(enabled ? "idle" : "off");
  }
  function canPlay() {
    return enabled && current && started && !signal.aborted && !document.hidden &&
      !sound.muted && !root.querySelector("dialog[open]");
  }
  async function fetchBytes(url, controller) {
    if (byteCache.has(url)) {
      const hit = byteCache.get(url);
      cachePut(url, hit);
      return hit;
    }
    const response = await fetch(url, { signal: controller.signal, mode: "same-origin" });
    if (!response.ok) throw Error("unavailable");
    const bytes = await response.arrayBuffer();
    cachePut(url, bytes);
    return bytes;
  }
  async function play() {
    stop();
    if (!canPlay()) return;
    const turn = generation;
    const targetUrl = current;
    const ctx = bus();
    if (!ctx) return;
    const controller = pending = new AbortController();
    // A stalled read must never silence the score or delay a player tap.
    clock = setTimeout(() => controller.abort(), 12000);
    state("loading");
    try {
      const bytes = await fetchBytes(targetUrl, controller);
      if (turn !== generation) return;
      const buffer = await ctx.context.decodeAudioData(bytes.slice(0));
      if (turn !== generation || !canPlay() || controller.signal.aborted) return;
      const src = ctx.context.createBufferSource();
      const trim = ctx.context.createGain();
      trim.gain.value = clipTrimGainFor(targetUrl);
      src.buffer = buffer;
      src.connect(trim).connect(ensureVoiceChain(ctx));
      activeNodes = [trim];
      src.onended = () => {
        try { src.disconnect(); trim.disconnect(); } catch {}
        if (playing === src) {
          playing = null;
          activeNodes = [];
          sound.duckSpeech(false);
          state("idle");
        }
      };
      src.start();
      playing = src;
      sound.duckSpeech(true);
      state("talking");
    } catch {
      if (turn === generation) state("missing");
    } finally {
      if (turn === generation) {
        clearTimeout(clock);
        pending = null;
        if (root.dataset.voice === "loading") state("idle");
      }
    }
  }
  function prefetch(urls) {
    if (!enabled || sound.muted || signal.aborted || !Array.isArray(urls)) return;
    for (const url of urls.filter(Boolean).slice(0, 3)) {
      if (byteCache.has(url) || inflightPrefetch.has(url)) continue;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      inflightPrefetch.set(url, ctrl);
      fetch(url, { signal: ctrl.signal, mode: "same-origin" })
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((buf) => { if (buf && !signal.aborted) cachePut(url, buf); })
        .catch(() => {})
        .finally(() => {
          clearTimeout(timer);
          inflightPrefetch.delete(url);
        });
    }
  }
  function activate() { started = true; }
  root.addEventListener("pointerdown", activate, { signal, capture: true });
  root.addEventListener("keydown", activate, { signal, capture: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); }, { signal });
  const off = sound.subscribe(() => stop());
  signal.addEventListener("abort", () => {
    off();
    abortPrefetches();
    stop(true);
    byteCache.clear();
  }, { once: true });
  return {
    get enabled() { return enabled; },
    get volume() { return volume; },
    setVolume(value) {
      const v = Math.max(0, Math.min(1, Number(value)));
      if (!Number.isFinite(v)) return volume;
      volume = v;
      try { localStorage.setItem(VOL_KEY, String(volume)); } catch {}
      if (userGain && chainCtx) userGain.gain.setTargetAtTime(volume, chainCtx.currentTime, 0.03);
      return volume;
    },
    toggle() {
      enabled = !enabled;
      try { localStorage.setItem(KEY, String(enabled)); } catch { /* Memory only. */ }
      if (!enabled) abortPrefetches();
      stop();
      return enabled;
    },
    cue(src) {
      if (src === current) return;
      current = src;
      play();
    },
    prefetch,
    replay() { activate(); play(); },
    pause() { stop(); },
    clear() { abortPrefetches(); stop(true); },
  };
}
