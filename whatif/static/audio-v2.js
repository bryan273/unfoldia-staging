/* What If? V2 - Subtle Ambient Soundscape & Tactile WebAudio Engine (100% Gemini Carbon)
 * Respects browser autoplay policies: muted by default until user activates the Sound pill,
 * remembers preference in localStorage ("wi_v2_sound"), and never runs in headless QA unless explicitly toggled.
 */
(function () {
  "use strict";

  const STORAGE_KEY = "wi_v2_sound";
  const IS_QA = Boolean(
    (typeof navigator !== "undefined" && navigator.webdriver) ||
    (typeof window !== "undefined" && window.location && /[?&]qa=1\b/.test(window.location.search))
  );

  let enabled = false;
  try {
    if (!IS_QA && window.localStorage && window.localStorage.getItem(STORAGE_KEY) === "1") {
      enabled = true;
    }
  } catch (e) {}

  let ctx = null;
  let masterGain = null;
  let curMood = "dawn";
  let lastHoverAt = 0;
  let unlocked = false;

  const tracks = {
    day: null,
    dusk: null,
  };
  let activeTrackKey = "day";
  let fadeTimer = 0;

  function assetUrl(file) {
    const v = (typeof window !== "undefined" && window.WHATIF_V) ? (`?v=${window.WHATIF_V}`) : "";
    return `static/audio/${file}${v}`;
  }

  function moodToTrackKey(mood) {
    if (["past", "future", "dreamlife"].includes(mood)) return mood;
    return (mood === "night" || mood === "storm" || mood === "dusk") ? "dusk" : "day";
  }

  function ensureContext() {
    if (IS_QA) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.55;
        masterGain.connect(ctx.destination);
      } catch (e) {
        ctx = null;
      }
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function ensureTracks() {
    if (IS_QA || typeof Audio === "undefined") return;
    const files = {day: "sunroom_day.wav", dusk: "afterglow_dusk.wav", past: "w1_past_bloom.wav", future: "w1_future_horizon.wav", dreamlife: "w2_dream_realm.wav"};
    for (const [key, file] of Object.entries(files)) {
      if (tracks[key]) continue;
      const track = new Audio(assetUrl(file));
      track.loop = true;
      track.preload = "none";
      track.volume = 0;
      tracks[key] = track;
    }
  }

  function syncAmbientPlayback() {
    if (IS_QA) return;
    ensureTracks();
    if (!tracks.day || !tracks.dusk) return;

    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = 0;
    }

    const targetKey = moodToTrackKey(curMood);
    activeTrackKey = targetKey;

    if (enabled && tracks[targetKey].paused) tracks[targetKey].play().catch(() => {});

    fadeTimer = setInterval(() => {
      let done = true;
      const step = (tr, goal) => {
        if (!tr) return;
        const diff = goal - tr.volume;
        if (Math.abs(diff) <= 0.015) {
          tr.volume = goal;
          if (goal === 0 && !tr.paused) {
            try { tr.pause(); } catch (e) {}
          }
        } else {
          tr.volume = Math.max(0, Math.min(1, tr.volume + diff * 0.22));
          done = false;
        }
      };
      Object.entries(tracks).forEach(([key, track]) => step(track, enabled && key === targetKey ? 0.24 : 0));
      if (done && fadeTimer) {
        clearInterval(fadeTimer);
        fadeTimer = 0;
      }
    }, 55);
  }

  function playNote(freq, delaySec, durSec, peakGain, waveType) {
    if (!enabled || IS_QA) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    const now = ac.currentTime + (delaySec || 0);
    const osc = ac.createOscillator();
    const filt = ac.createBiquadFilter();
    const env = ac.createGain();

    osc.type = waveType || "sine";
    osc.frequency.setValueAtTime(freq, now);

    filt.type = "lowpass";
    filt.frequency.setValueAtTime(Math.min(2600, freq * 3.4), now);
    filt.Q.setValueAtTime(0.7, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(Math.max(0.001, peakGain || 0.08), now + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, now + (durSec || 0.32));

    osc.connect(filt);
    filt.connect(env);
    env.connect(masterGain);

    osc.start(now);
    osc.stop(now + (durSec || 0.32) + 0.04);
  }

  function unlockOnGesture() {
    if (unlocked) return;
    unlocked = true;
    if (enabled) {
      ensureContext();
      syncAmbientPlayback();
    }
  }

  if (typeof window !== "undefined") {
    window.addEventListener("pointerdown", unlockOnGesture, { once: true, passive: true });
    window.addEventListener("keydown", unlockOnGesture, { once: true, passive: true });
  }

  window.WhatIfAudioV2 = {
    isEnabled() {
      return Boolean(enabled);
    },
    setEnabled(next) {
      enabled = Boolean(next);
      try {
        if (window.localStorage) {
          window.localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
        }
      } catch (e) {}
      if (enabled) {
        ensureContext();
        playNote(440.0, 0.0, 0.24, 0.075, "triangle");
        playNote(659.25, 0.055, 0.34, 0.065, "sine");
      }
      syncAmbientPlayback();
      return enabled;
    },
    toggle() {
      return this.setEnabled(!enabled);
    },
    setMood(mood) {
      if (mood && typeof mood === "string") {
        curMood = mood;
        if (enabled) syncAmbientPlayback();
      }
    },
    hoverChoice(idx) {
      if (!enabled) return;
      const now = Date.now();
      if (now - lastHoverAt < 85) return;
      lastHoverAt = now;
      const scale = [349.23, 392.00, 440.00, 523.25];
      const f = scale[Math.abs(Number(idx || 0)) % scale.length];
      playNote(f, 0.0, 0.16, 0.045, "sine");
    },
    commitChoice(band) {
      if (!enabled) return;
      if (band === "low" || band === "down") {
        playNote(293.66, 0.0, 0.34, 0.085, "triangle");
        playNote(440.00, 0.065, 0.44, 0.070, "sine");
      } else if (band === "high" || band === "up") {
        playNote(349.23, 0.0, 0.32, 0.085, "triangle");
        playNote(523.25, 0.06, 0.46, 0.080, "sine");
      } else {
        playNote(329.63, 0.0, 0.30, 0.080, "triangle");
        playNote(493.88, 0.06, 0.42, 0.072, "sine");
      }
    },
    sceneTransition(mood) {
      if (mood) this.setMood(mood);
      if (!enabled) return;
      playNote(261.63, 0.0, 0.45, 0.050, "sine");
      playNote(392.00, 0.08, 0.55, 0.045, "sine");
    },
    printReceipt() {
      if (!enabled) return;
      playNote(349.23, 0.00, 0.38, 0.075, "triangle");
      playNote(440.00, 0.09, 0.44, 0.075, "sine");
      playNote(659.25, 0.18, 0.62, 0.080, "sine");
    },
  };
})();
