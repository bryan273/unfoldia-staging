// Story 03 extends the shared score, UI tones and mute preference with a
// percussion layer and short synthesized scene cues. No media downloads.
import { sound } from "./audio.js";

export function moodFor(id = "") {
  if (/CHARGE|COUP|BATTLE|CRISIS|URGEN|COMBAT|DEFENSE|LAST_STAND|AVALANCHE|HUNT|CLASH|WRATH|MARCH|DUNGEON/.test(id)) return "siege";
  if (/INTIMATE|EMOTIONAL|CANDLELIGHT|HEARTBREAK|PROMISE|WARM|SORROW|MIDNIGHT_OATH|VULNERABLE|REUNION|BOND/.test(id)) return "tender";
  if (/MYSTERY|WHISPER|STEALTH|POISON|SECRET|TRUTH|REVE|INTERROGATION|HOURGLASS|INVESTIGATION|SILK|AMBUSH|PROPHECY|VAULT|DEDUCTION/.test(id)) return "suspense";
  return "court";
}

export function effectFor(cue) {
  if (/shatter|porcelain|glass/i.test(cue)) return "shatter";
  if (/arrow|whizz|whoosh/i.test(cue)) return "arrow";
  if (/blade|sword|clash|metal/i.test(cue)) return "steel";
  if (/gong|bell/i.test(cue)) return "gong";
  if (/thunder|crash|explos|drum|slam|impact|strike/i.test(cue)) return "impact";
  if (/fire|flame|crackle/i.test(cue)) return "fire";
  if (/poison|venom/i.test(cue)) return "poison";
  return "page";
}

export function storySound(signal) {
  let ctx, master, pulse, mood, step = 0;
  const active = () => !sound.muted && !document.hidden && ctx?.state === "running";
  function note(from, to, duration, level, offset = 0, type = "sine") {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    const at = ctx.currentTime + offset;
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + duration);
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.exponentialRampToValueAtTime(level, at + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    osc.connect(gain).connect(master);
    osc.start(at);
    osc.stop(at + duration + .01);
  }
  function beat() {
    if (!active()) return;
    note(120, 48, .55, step++ % 4 ? .038 : .09);
    if (step % 4 === 0) note(160, 66, .24, .045, .24);
  }
  function refresh() {
    clearInterval(pulse);
    if (master) master.gain.setTargetAtTime(sound.muted || document.hidden ? 0 : 1, ctx.currentTime, .035);
    if (mood === "siege" && ctx && !sound.muted && !document.hidden) {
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
        refresh();
      }
      if (ctx?.state === "suspended") ctx.resume().catch(() => {});
    } catch { /* Browsers without usable audio still support silent reading. */ }
  }
  function scene(bgmId, sfxId) {
    const next = moodFor(bgmId);
    if (next !== mood) {
      mood = next;
      sound.setGenre({ court: "historical", tender: "romance", suspense: "mystery", siege: "historical" }[mood]);
      refresh();
    }
    if (!sfxId || !active()) return;
    switch (effectFor(sfxId)) {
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
  const off = sound.subscribe(refresh);
  document.addEventListener("visibilitychange", refresh, { signal });
  signal.addEventListener("abort", () => {
    off();
    clearInterval(pulse);
    ctx?.close().catch(() => {});
    sound.stop();
  }, { once: true });
  return { unlock, scene, toggle() { sound.toggle(); unlock(); }, get mood() { return mood; } };
}
