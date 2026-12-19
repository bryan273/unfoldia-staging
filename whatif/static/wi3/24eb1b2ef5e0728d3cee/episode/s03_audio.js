// Story 03 extends the shared score, UI tones and mute preference with a
// percussion layer and short synthesized scene cues. No media downloads.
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

const AMBIENT_VOL_KEY = "wi3.story03.ambientVolume";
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

export function storySound(signal) {
  let ctx, master, ambientBus, pulse, mood, step = 0, ambientVolume = storedAmbientVolume();
  sound.setBgmVolume?.(ambientVolume);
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
    osc.connect(gain).connect(ambientBus || master);
    osc.start(at);
    osc.stop(at + duration + .01);
  }
  // The first phrase leans on the ninth of the romance score. The reply
  // resolves to C. Let the strings ring on a quick tap without retriggering.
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
  function refresh() {
    clearInterval(pulse);
    if (master) master.gain.setTargetAtTime(sound.muted || document.hidden ? 0 : 1, ctx.currentTime, .035);
    if (ambientBus) ambientBus.gain.setTargetAtTime(ambientVolume, ctx.currentTime, .04);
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
        ambientBus = ctx.createGain();
        ambientBus.gain.value = ambientVolume;
        ambientBus.connect(master);
        refresh();
      }
      if (ctx?.state === "suspended") ctx.resume().catch(() => {});
    } catch { /* Browsers without usable audio still support silent reading. */ }
  }
  function scene(bgmId, sfxId, nodeId) {
    const next = moodFor(bgmId);
    if (next !== mood) {
      mood = next;
      sound.setGenre({ court: "historical", tender: "romance", suspense: "mystery", siege: "historical" }[mood]);
      refresh();
    }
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
        // A short, filtered breath of wind. The same bus follows mute and tab visibility.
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
  const off = sound.subscribe(refresh);
  document.addEventListener("visibilitychange", refresh, { signal });
  signal.addEventListener("abort", () => {
    off();
    clearInterval(pulse);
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
    get ambientVolume() { return ambientVolume; },
    toggle() { sound.toggle(); unlock(); },
    get mood() { return mood; },
  };
}
