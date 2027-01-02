import { soundscape } from "./wi3_soundscape.js";

// Procedural Dream Life sound. Every tone is synthesized with WebAudio, so the
// episode never requests an audio file. The context opens only after a player
// gesture, and every call degrades to a no-op where audio is unavailable.
const KEY = "wi3.audio.muted";
const BGM_VOL_KEY = "wi3.audio.bgmVolume";
const LEVEL = { bgm: 0.075, sfx: 0.16 };
const SOUNDSCAPE_GENRE_MAP = {
  historical: "palace",
  western_royal: "palace",
  xianxia: "xianxia",
  mystery: "mystery",
  horror: "mystery",
  scifi: "scifi",
  romance: "modern",
  campus: "modern",
  action: "palace",
};
// Scale degrees in semitones from the root, a phrase and a tempo per genre.
const SCORES = {
  historical: { root: 57, scale: [0, 2, 4, 7, 9], beat: 0.62, voice: "pluck", pad: [0, 7] },
  xianxia: { root: 62, scale: [0, 2, 5, 7, 9], beat: 0.84, voice: "pluck", pad: [0, 7, 12] },
  romance: { root: 60, scale: [0, 4, 7, 11, 14], beat: 0.78, voice: "piano", pad: [0, 4, 11] },
  campus: { root: 65, scale: [0, 2, 4, 7, 11], beat: 0.72, voice: "piano", pad: [0, 7, 11] },
  scifi: { root: 62, scale: [0, 7, 12, 14, 19], beat: 1.1, voice: "shimmer", pad: [0, 7, 14] },
  mystery: { root: 45, scale: [0, 3, 7, 10, 15], beat: 1.9, voice: "chime", pad: [0, 3] },
  horror: { root: 41, scale: [0, 1, 6, 7, 13], beat: 2.35, voice: "chime", pad: [0, 6] },
  action: { root: 50, scale: [0, 3, 5, 7, 10], beat: 0.48, voice: "pluck", pad: [0, 7] },
  western_royal: { root: 55, scale: [0, 2, 3, 7, 8], beat: 0.88, voice: "piano", pad: [0, 3, 7] },
};
const PHRASE = [0, 2, 4, 3, 1, 2, 4, 1, 0, 3, 2, 4, 1, 3, 0, null];
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

function stored() {
  try {
    return globalThis.localStorage?.getItem(KEY) === "true";
  } catch {
    return false;
  }
}
function storedVol() {
  try {
    const raw = Number(globalThis.localStorage?.getItem(BGM_VOL_KEY));
    return Number.isFinite(raw) && raw >= 0 && raw <= 1 ? raw : 1;
  } catch {
    return 1;
  }
}

let ctx = null,
  master = null,
  bgmBus = null,
  sfxBus = null,
  timer = 0,
  genre = null,
  step = 0,
  next = 0,
  pad = [],
  muted = stored(),
  bgmVolume = storedVol(),
  ducked = false,
  broken = false;
const listeners = new Set();

function graph() {
  if (ctx || broken) return ctx;
  try {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) throw Error("audio");
    ctx = new Context({ latencyHint: "playback" });
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    const soften = ctx.createBiquadFilter();
    soften.type = "lowpass";
    soften.frequency.value = 5200;
    master.connect(soften).connect(ctx.destination);
    bgmBus = ctx.createGain();
    bgmBus.gain.value = LEVEL.bgm * bgmVolume;
    sfxBus = ctx.createGain();
    sfxBus.gain.value = LEVEL.sfx * Math.max(0.25, bgmVolume);
    bgmBus.connect(master);
    sfxBus.connect(master);
  } catch {
    broken = true;
    ctx = null;
  }
  return ctx;
}

function tone(bus, freq, at, length, { type = "sine", attack = 0.01, peak = 1, detune = 0, cutoff } = {}) {
  const o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  let tail = o.connect(g);
  if (cutoff) {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = cutoff;
    tail = tail.connect(f);
  }
  tail.connect(bus);
  o.start(at);
  o.stop(at + length + 0.05);
}

function voice(kind, note, at, beat) {
  const f = hz(note);
  if (kind === "pluck") {
    tone(bgmBus, f, at, 1.4, { type: "triangle", attack: 0.005, peak: 0.55, cutoff: 2400 });
    tone(bgmBus, f * 2, at, 0.5, { attack: 0.003, peak: 0.12 });
  } else if (kind === "piano") {
    tone(bgmBus, f, at, 2.6, { type: "triangle", attack: 0.008, peak: 0.42, cutoff: 1800 });
    tone(bgmBus, f * 2, at, 1.4, { attack: 0.006, peak: 0.1 });
    tone(bgmBus, f / 2, at, 2.8, { attack: 0.02, peak: 0.16 });
  } else if (kind === "shimmer") {
    for (const d of [-7, 7])
      tone(bgmBus, f * 2, at, beat * 2.2, { attack: 0.4, peak: 0.12, detune: d });
  } else {
    // Bell partials: a contemplative, slightly inharmonic chime.
    tone(bgmBus, f * 2, at, 3.4, { attack: 0.004, peak: 0.3 });
    tone(bgmBus, f * 5.4, at, 1.6, { attack: 0.004, peak: 0.06 });
  }
}

function drone(score) {
  for (const n of pad.splice(0)) {
    try {
      n.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.6);
      n.o.stop(ctx.currentTime + 3);
      n.lfo.stop(ctx.currentTime + 3);
    } catch {}
  }
  if (!score) return;
  for (const [i, interval] of score.pad.entries()) {
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      f = ctx.createBiquadFilter(),
      lfo = ctx.createOscillator(),
      depth = ctx.createGain();
    o.type = score.voice === "piano" ? "sawtooth" : "sine";
    o.frequency.value = hz(score.root - 12 + interval);
    o.detune.value = i % 2 ? 4 : -4;
    f.type = "lowpass";
    f.frequency.value = score.voice === "piano" ? 700 : 1400;
    lfo.frequency.value = 0.07 + i * 0.03;
    depth.gain.value = 0.05;
    lfo.connect(depth).connect(g.gain);
    g.gain.value = 0.0001;
    g.gain.setTargetAtTime(score.voice === "piano" ? 0.12 : 0.2, ctx.currentTime, 2);
    o.connect(f).connect(g).connect(bgmBus);
    o.start();
    lfo.start();
    pad.push({ o, g, lfo });
  }
}

function schedule() {
  const score = SCORES[genre];
  if (!ctx || !score || ctx.state !== "running") return;
  while (next < ctx.currentTime + 0.6) {
    const degree = PHRASE[step % PHRASE.length];
    if (degree != null) {
      const octave = step % 32 >= 16 ? 12 : 0;
      voice(score.voice, score.root + score.scale[degree] + octave, next, score.beat);
    }
    step++;
    next += score.beat * (step % 4 === 0 ? 1.5 : 1);
  }
}

function play() {
  clearInterval(timer);
  timer = 0;
  if (!ctx || muted || !genre || ctx.state !== "running") return;
  next = Math.max(next, ctx.currentTime + 0.1);
  if (!pad.length) drone(SCORES[genre]);
  timer = setInterval(schedule, 200);
  schedule();
}

// SFX are short and dry so they never mask narration.
const EFFECTS = {
  ui(at) {
    tone(sfxBus, 1320, at, 0.07, { type: "triangle", attack: 0.002, peak: 0.35 });
  },
  page(at) {
    const length = 0.18,
      data = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate),
      ch = data.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
    const src = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain();
    src.buffer = data;
    f.type = "bandpass";
    f.frequency.setValueAtTime(1800, at);
    f.frequency.exponentialRampToValueAtTime(4200, at + length);
    g.gain.value = 0.22;
    src.connect(f).connect(g).connect(sfxBus);
    src.start(at);
  },
  choice(at) {
    tone(sfxBus, hz(72), at, 0.32, { type: "triangle", peak: 0.4 });
    tone(sfxBus, hz(79), at + 0.08, 0.42, { type: "triangle", peak: 0.36 });
  },
  clue(at) {
    [84, 88, 91, 96].forEach((n, i) =>
      tone(sfxBus, hz(n), at + i * 0.06, 0.5, { peak: 0.28 - i * 0.04 }),
    );
  },
  bondWarm(at) {
    [76, 81, 85].forEach((n, i) =>
      tone(sfxBus, hz(n), at + i * 0.075, 0.55, { type: "sine", attack: 0.015, peak: 0.22 - i * 0.03 }),
    );
  },
  bondTense(at) {
    tone(sfxBus, hz(61), at, 0.36, { type: "triangle", attack: 0.006, peak: 0.24, cutoff: 1400 });
    tone(sfxBus, hz(62), at + 0.06, 0.42, { type: "sine", attack: 0.01, peak: 0.18 });
  },
  chapterEnd(at) {
    [72, 76, 79, 84].forEach((n, i) =>
      tone(sfxBus, hz(n), at + i * 0.09, 0.68, { type: "triangle", attack: 0.012, peak: 0.26 - i * 0.03, cutoff: 2600 }),
    );
  },
  receipt(at) {
    [79, 83, 86, 91, 95].forEach((n, i) =>
      tone(sfxBus, hz(n), at + i * 0.07, 0.72, { type: "sine", attack: 0.01, peak: 0.24 - i * 0.03 }),
    );
  },
  phoneChime(at) {
    tone(sfxBus, 1046.5, at, 0.16, { type: "sine", attack: 0.003, peak: 0.28 });
    tone(sfxBus, 1568.0, at + 0.09, 0.28, { type: "sine", attack: 0.003, peak: 0.26 });
  },
  phoneVibrate(at) {
    [0, 0.18].forEach((dt) =>
      tone(sfxBus, 138, at + dt, 0.11, { type: "sawtooth", attack: 0.008, peak: 0.2, cutoff: 340 }),
    );
  },
  keyboard(at) {
    [0, 0.048, 0.105, 0.152].forEach((dt, i) =>
      tone(sfxBus, 1950 + (i % 3) * 240, at + dt, 0.028, { type: "triangle", attack: 0.001, peak: 0.22 }),
    );
  },
  cameraShutter(at) {
    tone(sfxBus, 2400, at, 0.024, { type: "square", attack: 0.001, peak: 0.18, cutoff: 3800 });
    tone(sfxBus, 1650, at + 0.038, 0.032, { type: "triangle", attack: 0.001, peak: 0.22, cutoff: 3200 });
  },
  elevatorDing(at) {
    tone(sfxBus, 987.77, at, 0.65, { type: "sine", attack: 0.003, peak: 0.3 });
    tone(sfxBus, 1975.5, at, 0.32, { type: "sine", attack: 0.002, peak: 0.09 });
  },
  doorHeavy(at) {
    tone(sfxBus, 168, at, 0.28, { type: "triangle", attack: 0.006, peak: 0.34, cutoff: 540 });
    tone(sfxBus, 92, at + 0.08, 0.34, { type: "sine", attack: 0.01, peak: 0.28 });
  },
  glassClink(at) {
    tone(sfxBus, 2637, at, 0.42, { type: "sine", attack: 0.001, peak: 0.24 });
    tone(sfxBus, 3951, at + 0.01, 0.26, { type: "sine", attack: 0.001, peak: 0.12 });
  },
  clockTick(at) {
    [0, 0.48].forEach((dt, i) =>
      tone(sfxBus, i ? 1480 : 1760, at + dt, 0.03, { type: "triangle", attack: 0.001, peak: 0.22 }),
    );
  },
};

function notify() {
  for (const fn of listeners) fn(muted);
}

export const sound = {
  // Call from a trusted gesture. Safe to call repeatedly.
  unlock(ev) {
    soundscape.unlock(ev);
    if (muted || !graph()) return;
    if (ctx.state === "suspended") ctx.resume().then(play, () => {});
    else if (!timer) play();
  },
  duckSpeech(speaking) {
    ducked = !!speaking;
    soundscape.setDucked(ducked, "dialogue");
    if (!bgmBus || !ctx) return;
    bgmBus.gain.setTargetAtTime(LEVEL.bgm * bgmVolume * (ducked ? 0.28 : 1), ctx.currentTime, ducked ? 0.05 : 0.18);
  },
  get bgmVolume() {
    return bgmVolume;
  },
  setBgmVolume(value) {
    const v = Math.max(0, Math.min(1, Number(value)));
    if (!Number.isFinite(v)) return bgmVolume;
    bgmVolume = v;
    try {
      globalThis.localStorage?.setItem(BGM_VOL_KEY, String(bgmVolume));
    } catch {}
    soundscape.setVolume(bgmVolume);
    if (bgmBus && ctx) {
      bgmBus.gain.setTargetAtTime(LEVEL.bgm * bgmVolume * (ducked ? 0.28 : 1), ctx.currentTime, 0.04);
    }
    if (sfxBus && ctx) {
      sfxBus.gain.setTargetAtTime(LEVEL.sfx * (bgmVolume === 0 ? 0 : Math.max(0.25, bgmVolume)), ctx.currentTime, 0.04);
    }
    return bgmVolume;
  },
  setGenre(next) {
    if (next === genre) return;
    genre = next;
    step = 0;
    soundscape.setGenre(SOUNDSCAPE_GENRE_MAP[next] || "modern", { startAudio: false });
    if (ctx) {
      drone(null);
      play();
    }
  },
  tactile(name, arg) {
    if (muted) return false;
    switch (name) {
      case "paperTurn":
        return soundscape.playPaperTurn();
      case "waxSealCommit":
        return soundscape.playWaxSealCommit();
      case "fateBranchChime":
        return soundscape.playFateBranchChime();
      case "heartbeatTension":
        return soundscape.playHeartbeatTension();
      case "sliderTick":
        return soundscape.playSliderTick(arg);
      default:
        return false;
    }
  },
  get soundscape() {
    return soundscape;
  },
  sfx(name, arg) {
    if (muted) return;
    if (
      name === "paperTurn" ||
      name === "waxSealCommit" ||
      name === "fateBranchChime" ||
      name === "heartbeatTension" ||
      name === "sliderTick"
    ) {
      this.tactile(name, arg);
      return;
    }
    if (!ctx || ctx.state !== "running" || !EFFECTS[name]) return;
    try {
      EFFECTS[name](ctx.currentTime + 0.01);
    } catch {}
  },
  get muted() {
    return muted;
  },
  get available() {
    return !broken && !!(globalThis.AudioContext || globalThis.webkitAudioContext);
  },
  setMuted(value) {
    muted = !!value;
    try {
      globalThis.localStorage?.setItem(KEY, String(muted));
    } catch {}
    soundscape.setMuted(muted, { persist: false });
    if (muted) {
      clearInterval(timer);
      timer = 0;
      if (ctx) {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
        drone(null);
      }
    } else if (graph()) {
      master.gain.setTargetAtTime(1, ctx.currentTime, 0.1);
      this.unlock();
    }
    notify();
  },
  toggle() {
    this.setMuted(!muted);
    return muted;
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  // Leaving the episode silences the score but keeps the context for reuse.
  stop() {
    clearInterval(timer);
    timer = 0;
    genre = null;
    soundscape.stopAmbient();
    if (ctx) drone(null);
  },
  get state() {
    return { context: ctx?.state || "closed", genre, muted, playing: !!timer };
  },
  tapMediaStream() {
    if (!graph() || !master) return null;
    const dest = ctx.createMediaStreamDestination();
    master.connect(dest);
    return dest.stream;
  },
};
if (typeof document !== "undefined")
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) {
      clearInterval(timer);
      timer = 0;
      ctx.suspend().catch(() => {});
    } else if (!muted && genre) ctx.resume().then(play, () => {});
  });
