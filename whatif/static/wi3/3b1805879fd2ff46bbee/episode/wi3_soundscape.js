/**
 * What If? V3 - Genre-Adaptive Procedural WebAudio Tactile SFX & Soundscape Engine
 * Module: static/wi3/episode/wi3_soundscape.js
 *
 * Design Goals:
 *  - Zero network 404s: enableR2Fetch defaults to false; all tactile micro-SFX and
 *    ambient harmonic pads are synthesized procedurally via WebAudio.
 *  - Safe storage: survives window.localStorage getter throwing "denied" or quota errors.
 *  - Strict user-gesture gating: AudioContext is NEVER instantiated before a trusted
 *    click/tap/keydown gesture calls unlock().
 *  - Mute persistence synced with "wi3.audio.muted" (shared with audio.js).
 *  - Smooth dialogue/modal ducking via setDucked() and prefers-reduced-motion softening.
 */

const STORAGE_MUTE_KEY = "wi3.audio.muted";
const LEGACY_MUTE_KEY = "wi3.soundscape.muted";
const STORAGE_VOL_KEY = "wi3.soundscape.volume";

export const R2_AMBIENT_BASE = "https://assets.unfoldialab.com/whatif/audio/ambient";

export const GENRE_SOUNDSCAPE_MANIFEST = Object.freeze({
  xianxia: {
    id: "xianxia",
    label: "Xianxia Mountain Mist",
    r2Url: `${R2_AMBIENT_BASE}/xianxia_mist_loop.ogg`,
    fallbackR2Mp3: `${R2_AMBIENT_BASE}/xianxia_mist_loop.mp3`,
    crossfadeSec: 2.2,
    baseGain: 0.22,
    procedural: {
      rootMidi: 62, // D4
      chordIntervals: [0, 7, 14], // open fifth + ninth (guqin air)
      filterHz: 1180,
      wave: "sine",
      lfoHz: 0.08,
      accentDesc: "Wind chimes & misty bamboo fifths",
    },
  },
  palace: {
    id: "palace",
    label: "Palace Candlelight Court",
    r2Url: `${R2_AMBIENT_BASE}/palace_lantern_loop.ogg`,
    fallbackR2Mp3: `${R2_AMBIENT_BASE}/palace_lantern_loop.mp3`,
    crossfadeSec: 2.4,
    baseGain: 0.2,
    procedural: {
      rootMidi: 57, // A3
      chordIntervals: [0, 4, 7, 11],
      filterHz: 940,
      wave: "triangle",
      lfoHz: 0.06,
      accentDesc: "Silk resonance & warm lantern drone",
    },
  },
  mystery: {
    id: "mystery",
    label: "Mystery Rainy Dossier",
    r2Url: `${R2_AMBIENT_BASE}/mystery_rain_loop.ogg`,
    fallbackR2Mp3: `${R2_AMBIENT_BASE}/mystery_rain_loop.mp3`,
    crossfadeSec: 1.8,
    baseGain: 0.24,
    procedural: {
      rootMidi: 48, // C3
      chordIntervals: [0, 3, 7, 10],
      filterHz: 680,
      wave: "sine",
      lfoHz: 0.11,
      accentDesc: "Low rain room tone & minor seventh suspense",
    },
  },
  modern: {
    id: "modern",
    label: "Modern Sunroom Morning",
    r2Url: `${R2_AMBIENT_BASE}/modern_sunroom_loop.ogg`,
    fallbackR2Mp3: `${R2_AMBIENT_BASE}/modern_sunroom_loop.mp3`,
    crossfadeSec: 1.6,
    baseGain: 0.18,
    procedural: {
      rootMidi: 60, // C4
      chordIntervals: [0, 4, 9, 14], // Cmaj6/9 sunlit warmth
      filterHz: 1450,
      wave: "triangle",
      lfoHz: 0.05,
      accentDesc: "Warm cafe Rhodes air & gentle street bloom",
    },
  },
  scifi: {
    id: "scifi",
    label: "Sci-Fi Orbital Atrium",
    r2Url: `${R2_AMBIENT_BASE}/scifi_atrium_loop.ogg`,
    fallbackR2Mp3: `${R2_AMBIENT_BASE}/scifi_atrium_loop.mp3`,
    crossfadeSec: 2.6,
    baseGain: 0.21,
    procedural: {
      rootMidi: 55, // G3
      chordIntervals: [0, 7, 12, 19],
      filterHz: 1620,
      wave: "sine",
      lfoHz: 0.14,
      accentDesc: "Glass hull harmonics & clean telemetry shimmer",
    },
  },
});

const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

/**
 * Safe localStorage accessor that survives SecurityError / denied getter throws.
 */
export function safeLocalStorage() {
  try {
    const store = globalThis.localStorage;
    if (!store || typeof store.getItem !== "function") return null;
    return store;
  } catch {
    return null;
  }
}

function safeGetItem(key) {
  try {
    const store = safeLocalStorage();
    return store ? store.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeSetItem(key, value) {
  try {
    const store = safeLocalStorage();
    if (store) store.setItem(key, String(value));
  } catch {
    // Ignore storage denied / quota errors
  }
}

function readPrefBool(primaryKey, fallbackKey, fallback = false) {
  const val = safeGetItem(primaryKey);
  if (val !== null) return val === "true";
  if (fallbackKey) {
    const legacy = safeGetItem(fallbackKey);
    if (legacy !== null) return legacy === "true";
  }
  return fallback;
}

function readPrefNum(key, fallback = 0.8) {
  const raw = safeGetItem(key);
  if (raw === null) return fallback;
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 && num <= 1 ? num : fallback;
}

export function isReducedMotionPreferred() {
  try {
    if (typeof document !== "undefined") {
      if (document.documentElement?.dataset?.reducedMotion === "true") return true;
      if (document.documentElement?.dataset?.motion === "off") return true;
    }
    return Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
  } catch {
    return false;
  }
}

export class Wi3SoundscapeEngine {
  constructor(opts = {}) {
    this.muted = opts.muted ?? readPrefBool(STORAGE_MUTE_KEY, LEGACY_MUTE_KEY, false);
    this.masterVolume = opts.volume ?? readPrefNum(STORAGE_VOL_KEY, 0.8);
    this.ducked = false;
    this.duckRatio = 0.32;
    this.activeGenre = opts.initialGenre || "modern";
    this.ambientMode = "idle"; // "idle" | "r2-stream" | "procedural-pad"
    this.gestureUnlocked = false;
    this.ctx = null;
    this.masterGain = null;
    this.sfxBus = null;
    this.ambientBus = null;
    this.noiseBuffer = null;
    this.activePadNodes = [];
    this.deckIndex = 0;
    this.decks = [null, null];
    this.listeners = new Set();
    this.lastEvent = { type: "init", at: Date.now(), detail: "Awaiting user gesture" };
    // Strictly false by default so zero 404 requests are fired against unuploaded R2 audio.
    this.r2FetchEnabled = Boolean(opts.enableR2Fetch === true);
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(detail) {
    if (detail) {
      this.lastEvent = { ...detail, at: Date.now() };
    }
    const snap = this.getState();
    for (const fn of this.listeners) {
      try {
        fn(snap);
      } catch {
        // Isolate subscriber errors
      }
    }
  }

  getState() {
    const spec = GENRE_SOUNDSCAPE_MANIFEST[this.activeGenre] || GENRE_SOUNDSCAPE_MANIFEST.modern;
    return {
      ready: Boolean(this.ctx && this.ctx.state === "running"),
      gestureUnlocked: this.gestureUnlocked,
      ctxState: this.ctx ? this.ctx.state : "uninitialized",
      muted: this.muted,
      ducked: this.ducked,
      masterVolume: this.masterVolume,
      effectiveAmbientGain: this.muted
        ? 0
        : Number((spec.baseGain * this.masterVolume * (this.ducked ? this.duckRatio : 1)).toFixed(3)),
      activeGenre: spec.id,
      genreLabel: spec.label,
      ambientMode: this.ambientMode,
      r2FetchEnabled: this.r2FetchEnabled,
      r2Url: spec.r2Url,
      reducedMotion: isReducedMotionPreferred(),
      lastEvent: this.lastEvent,
    };
  }

  _ensureContext() {
    if (!this.gestureUnlocked) return false;
    try {
      const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AudioCtx) {
        this.emit({ type: "unavailable", detail: "WebAudio unsupported; running silent no-op" });
        return false;
      }
      if (!this.ctx) {
        this.ctx = new AudioCtx({ latencyHint: "interactive" });
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.masterVolume;

        const warmthFilter = this.ctx.createBiquadFilter();
        warmthFilter.type = "lowpass";
        warmthFilter.frequency.value = 6400;

        this.sfxBus = this.ctx.createGain();
        this.sfxBus.gain.value = 0.38;

        this.ambientBus = this.ctx.createGain();
        this.ambientBus.gain.value = this.ducked ? this.duckRatio : 1;

        this.sfxBus.connect(this.masterGain);
        this.ambientBus.connect(this.masterGain);
        this.masterGain.connect(warmthFilter).connect(this.ctx.destination);

        this.noiseBuffer = this._createSoftNoiseBuffer(1.0);
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume?.().catch(() => {});
      }
      return true;
    } catch {
      this.emit({ type: "unavailable", detail: "WebAudio init blocked" });
      return false;
    }
  }

  /**
   * Lazily open/resume AudioContext strictly inside a trusted user gesture
   * (click, pointerdown, tap, or keydown). Untrusted synthetic events are ignored.
   */
  unlock(ev) {
    if (ev && typeof ev === "object" && "isTrusted" in ev && !ev.isTrusted) {
      this.emit({ type: "gated", detail: "Ignored untrusted gesture event" });
      return false;
    }
    this.gestureUnlocked = true;
    if (this.muted) {
      this.emit({ type: "gated", detail: "Gesture recorded while muted" });
      return false;
    }
    const ok = this._ensureContext();
    if (ok && this.ctx) {
      this.emit({ type: "unlocked", detail: `AudioContext ${this.ctx.state}` });
    }
    return ok;
  }

  _createSoftNoiseBuffer(seconds = 1.0) {
    if (!this.ctx || typeof this.ctx.createBuffer !== "function") return null;
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Pink-weighted filtered noise for natural linen/paper texture
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.04) * 1.4;
    }
    return buffer;
  }

  setMuted(flag, { persist = true } = {}) {
    this.muted = Boolean(flag);
    if (persist) {
      safeSetItem(STORAGE_MUTE_KEY, String(this.muted));
    }
    if (!this.muted && this.gestureUnlocked && !this.ctx) {
      this._ensureContext();
    }
    if (this.ctx && this.masterGain) {
      const t = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues?.(t);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, t, 0.025);
    }
    this.emit({ type: "mute", detail: this.muted ? "Muted" : "Unmuted" });
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  setVolume(vol) {
    const v = Number(vol);
    this.masterVolume = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : this.masterVolume;
    safeSetItem(STORAGE_VOL_KEY, String(this.masterVolume));
    if (this.ctx && this.masterGain && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.04);
    }
    this.emit({ type: "volume", detail: `Master volume ${Math.round(this.masterVolume * 100)}%` });
  }

  setDucked(flag, reason = "dialogue") {
    this.ducked = Boolean(flag);
    if (this.ctx && this.ambientBus) {
      const t = this.ctx.currentTime;
      this.ambientBus.gain.cancelScheduledValues?.(t);
      this.ambientBus.gain.setTargetAtTime(this.ducked ? this.duckRatio : 1, t, 0.14);
    }
    this.emit({
      type: "duck",
      detail: this.ducked ? `Ambient ducked (${reason})` : "Ambient full level",
    });
  }

  _canPlaySfx(name) {
    if (this.muted) {
      this.emit({ type: "sfx", detail: `${name} (silenced: muted)` });
      return false;
    }
    if (!this.gestureUnlocked) {
      this.emit({ type: "sfx", detail: `${name} (gated: awaiting gesture)` });
      return false;
    }
    if (!this._ensureContext() || !this.ctx) return false;
    if (this.ctx.state === "suspended") {
      this.ctx.resume?.().catch(() => {});
    }
    return true;
  }

  // =========================================================================
  // Tactile Sunroom Micro-SFX Palette (Zero External Assets)
  // =========================================================================

  /**
   * 1. Paper Page Turn: soft brushed linen/paper noise sweep for panel transitions.
   */
  playPaperTurn() {
    if (!this._canPlaySfx("paperTurn") || !this.noiseBuffer) return false;
    const now = this.ctx.currentTime;
    const gentle = isReducedMotionPreferred();
    const dur = gentle ? 0.14 : 0.19;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + dur * 0.65);
    bp.frequency.exponentialRampToValueAtTime(1100, now + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gentle ? 0.22 : 0.42, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp).connect(g).connect(this.sfxBus);
    src.start(now);
    src.stop(now + dur + 0.02);
    this.emit({ type: "sfx", detail: "paperTurn", gentle });
    return true;
  }

  /**
   * 2. Wax Seal Choice Commit: tactile warm stamp thump + ceramic fifth shimmer.
   */
  playWaxSealCommit() {
    if (!this._canPlaySfx("waxSealCommit")) return false;
    const now = this.ctx.currentTime;
    const gentle = isReducedMotionPreferred();

    const thumpOsc = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    thumpOsc.type = "sine";
    thumpOsc.frequency.setValueAtTime(165, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(58, now + 0.14);
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.linearRampToValueAtTime(gentle ? 0.42 : 0.72, now + 0.012);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    thumpOsc.connect(thumpGain).connect(this.sfxBus);
    thumpOsc.start(now);
    thumpOsc.stop(now + 0.2);

    const freqs = [392.0, 587.33]; // G4 + D5
    freqs.forEach((freq, idx) => {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(freq, now + 0.045 + idx * 0.028);
      g.gain.setValueAtTime(0.0001, now + 0.045 + idx * 0.028);
      g.gain.linearRampToValueAtTime(gentle ? 0.12 : 0.22, now + 0.065 + idx * 0.028);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42 + idx * 0.06);
      o.connect(g).connect(this.sfxBus);
      o.start(now + 0.045 + idx * 0.028);
      o.stop(now + 0.52);
    });

    this.emit({ type: "sfx", detail: "waxSealCommit", gentle });
    return true;
  }

  /**
   * 3. Fate Branch Chime: crystalline pentatonic bell triad for Fate Map or chapter forks.
   */
  playFateBranchChime() {
    if (!this._canPlaySfx("fateBranchChime")) return false;
    const now = this.ctx.currentTime;
    const gentle = isReducedMotionPreferred();
    const notes = [69, 73, 76, 81]; // A4, C#5, E5, A5 sunlit chime

    notes.forEach((midi, i) => {
      const t = now + i * (gentle ? 0.055 : 0.07);
      const f = midiToHz(midi);
      const o = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const g = this.ctx.createGain();

      o.type = "sine";
      o.frequency.value = f;
      overtone.type = "sine";
      overtone.frequency.value = f * 2.005;

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gentle ? 0.13 : 0.22, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);

      const og = this.ctx.createGain();
      og.gain.value = 0.22;
      overtone.connect(og).connect(g);
      o.connect(g).connect(this.sfxBus);

      o.start(t);
      overtone.start(t);
      o.stop(t + 0.9);
      overtone.stop(t + 0.9);
    });
    this.emit({ type: "sfx", detail: "fateBranchChime", gentle });
    return true;
  }

  /**
   * 4. Heartbeat Tension: dual low-pass sub-pulse lub-dub for timed_hotspot urgency.
   */
  playHeartbeatTension() {
    if (!this._canPlaySfx("heartbeatTension")) return false;
    const now = this.ctx.currentTime;
    const gentle = isReducedMotionPreferred();
    const beats = [
      { offset: 0.0, startHz: 74, endHz: 42, peak: gentle ? 0.38 : 0.72, dur: 0.19 },
      { offset: 0.24, startHz: 62, endHz: 36, peak: gentle ? 0.26 : 0.52, dur: 0.22 },
    ];
    for (const b of beats) {
      const t = now + b.offset;
      const o = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(b.startHz, t);
      o.frequency.exponentialRampToValueAtTime(b.endHz, t + b.dur);
      lp.type = "lowpass";
      lp.frequency.value = 180;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(b.peak, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + b.dur);
      o.connect(lp).connect(g).connect(this.sfxBus);
      o.start(t);
      o.stop(t + b.dur + 0.04);
    }
    this.emit({ type: "sfx", detail: "heartbeatTension", gentle });
    return true;
  }

  /**
   * 5. Slider Tick: crisp micro wooden detent click for sliders & timeline controls.
   */
  playSliderTick(pitchNorm = 0.5) {
    if (!this._canPlaySfx("sliderTick")) return false;
    if (this.ctx.state !== "running") return false;
    const now = this.ctx.currentTime;
    const gentle = isReducedMotionPreferred();
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(520 + Math.max(0, Math.min(1, Number(pitchNorm) || 0)) * 380, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gentle ? 0.07 : 0.11, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    o.connect(g).connect(this.sfxBus);
    o.start(now);
    o.stop(now + 0.04);
    this.emit({ type: "sfx", detail: "sliderTick", gentle });
    return true;
  }

  // =========================================================================
  // Genre-Adaptive Procedural Ambient Pad (Zero R2 404s by default)
  // =========================================================================

  async setGenre(genreId, { startAudio = false } = {}) {
    const key = Object.hasOwn(GENRE_SOUNDSCAPE_MANIFEST, genreId) ? genreId : "modern";
    this.activeGenre = key;
    const spec = GENRE_SOUNDSCAPE_MANIFEST[key];

    if (!startAudio || !this.gestureUnlocked || this.muted) {
      this.emit({ type: "genre", detail: `Armed ${spec.label} (procedural ready)` });
      return this.getState();
    }

    if (!this._ensureContext() || !this.ctx) {
      return this.getState();
    }

    if (this.r2FetchEnabled) {
      const ok = await this._tryCrossfadeR2Deck(spec);
      if (ok) {
        this._stopProceduralPad(spec.crossfadeSec);
        this.ambientMode = "r2-stream";
        this.emit({ type: "ambient", detail: `R2 stream crossfade -> ${spec.label}` });
        return this.getState();
      }
    }

    this._crossfadeProceduralPad(spec);
    this.ambientMode = "procedural-pad";
    this.emit({ type: "ambient", detail: `Procedural crossfade -> ${spec.label}` });
    return this.getState();
  }

  async _tryCrossfadeR2Deck(spec) {
    try {
      const res = await fetch(spec.r2Url, { method: "GET", mode: "cors" });
      if (!res.ok) return false;
      const buf = await res.arrayBuffer();
      const audioBuf = await this.ctx.decodeAudioData(buf);
      const nextIdx = (this.deckIndex + 1) % 2;
      const prevDeck = this.decks[this.deckIndex];
      const now = this.ctx.currentTime;
      const fade = isReducedMotionPreferred() ? 0.4 : spec.crossfadeSec;

      const src = this.ctx.createBufferSource();
      src.buffer = audioBuf;
      src.loop = true;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(spec.baseGain, now + fade);
      src.connect(gain).connect(this.ambientBus);
      src.start(now);

      if (prevDeck) {
        prevDeck.gain.gain.cancelScheduledValues?.(now);
        prevDeck.gain.gain.setValueAtTime(prevDeck.gain.gain.value, now);
        prevDeck.gain.gain.linearRampToValueAtTime(0.0001, now + fade);
        try {
          prevDeck.src.stop(now + fade + 0.1);
        } catch {}
      }

      this.decks[nextIdx] = { src, gain, genre: spec.id };
      this.deckIndex = nextIdx;
      return true;
    } catch {
      return false;
    }
  }

  _stopProceduralPad(fadeSec = 1.2) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const fade = Math.max(0.2, fadeSec * 0.45);
    for (const node of this.activePadNodes.splice(0)) {
      try {
        node.gain.gain.cancelScheduledValues?.(now);
        node.gain.gain.setTargetAtTime(0.0001, now, fade);
        node.osc.stop(now + fade * 4);
        if (node.lfo) node.lfo.stop(now + fade * 4);
      } catch {}
    }
  }

  _crossfadeProceduralPad(spec) {
    const fade = isReducedMotionPreferred() ? 0.35 : spec.crossfadeSec;
    this._stopProceduralPad(fade);
    const now = this.ctx.currentTime;
    const p = spec.procedural;
    const perVoiceGain = (spec.baseGain * 0.45) / p.chordIntervals.length;
    const reduced = isReducedMotionPreferred();

    p.chordIntervals.forEach((semi, idx) => {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = p.wave;
      osc.frequency.value = midiToHz(p.rootMidi + semi);
      osc.detune.value = idx % 2 === 0 ? -3 : 3;

      filter.type = "lowpass";
      filter.frequency.value = p.filterHz;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(perVoiceGain, now + fade * 0.8);

      let lfo = null;
      if (!reduced) {
        lfo = this.ctx.createOscillator();
        const lfoDepth = this.ctx.createGain();
        lfo.frequency.value = p.lfoHz + idx * 0.015;
        lfoDepth.gain.value = perVoiceGain * 0.16;
        lfo.connect(lfoDepth).connect(gain.gain);
        lfo.start(now);
      }

      osc.connect(filter).connect(gain).connect(this.ambientBus);
      osc.start(now);
      this.activePadNodes.push({ osc, gain, lfo });
    });
  }

  stopAmbient() {
    this._stopProceduralPad(0.4);
    if (this.ctx) {
      const now = this.ctx.currentTime;
      for (let i = 0; i < this.decks.length; i++) {
        const d = this.decks[i];
        if (d) {
          try {
            d.gain.gain.setTargetAtTime(0.0001, now, 0.15);
            d.src.stop(now + 0.5);
          } catch {}
          this.decks[i] = null;
        }
      }
    }
    this.ambientMode = "idle";
    this.emit({ type: "ambient", detail: "Ambient paused" });
  }
}

export function createWi3Soundscape(opts = {}) {
  return new Wi3SoundscapeEngine({ enableR2Fetch: false, ...opts });
}

export const soundscape = createWi3Soundscape({ enableR2Fetch: false });
