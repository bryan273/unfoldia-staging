// Dialogue uses the episode's AudioContext so mute, tab visibility and teardown
// apply to the same output as ambience. No system speech or remote fallback.
import { recordings } from "./s03_voice_bank.js";
import { sound } from "./audio.js";
import { s03Partner, s03VoiceVariant } from "./s03_engine.js";

const KEY = "wi3.story03.voice";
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
  let enabled = true, current, pending, playing, started, clock, generation = 0;
  try { enabled = localStorage.getItem(KEY) !== "false"; } catch { /* Memory only. */ }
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
      playing.stop();
      playing.disconnect();
      playing = null;
      sound.duckSpeech(false);
    }
    state(enabled ? "idle" : "off");
  }
  function canPlay() {
    return enabled && current && started && !signal.aborted && !document.hidden &&
      !sound.muted && !root.querySelector("dialog[open]");
  }
  async function play() {
    stop();
    if (!canPlay()) return;
    const turn = generation;
    const ctx = bus();
    if (!ctx) return;
    const controller = pending = new AbortController();
    // A stalled read must never silence the score or delay a player tap.
    clock = setTimeout(() => controller.abort(), 12000);
    state("loading");
    try {
      const response = await fetch(current, { signal: controller.signal, mode: "same-origin" });
      if (!response.ok) throw Error("unavailable");
      const bytes = await response.arrayBuffer();
      if (turn !== generation) return;
      const buffer = await ctx.context.decodeAudioData(bytes);
      if (turn !== generation || !canPlay() || controller.signal.aborted) return;
      const src = ctx.context.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.output);
      src.onended = () => {
        src.disconnect();
        if (playing === src) {
          playing = null;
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
  function activate() { started = true; }
  root.addEventListener("pointerdown", activate, { signal, capture: true });
  root.addEventListener("keydown", activate, { signal, capture: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); }, { signal });
  const off = sound.subscribe(() => stop());
  signal.addEventListener("abort", () => { off(); stop(true); }, { once: true });
  return {
    get enabled() { return enabled; },
    toggle() {
      enabled = !enabled;
      try { localStorage.setItem(KEY, String(enabled)); } catch { /* Memory only. */ }
      stop();
      return enabled;
    },
    cue(src) {
      if (src === current) return;
      current = src;
      play();
    },
    replay() { activate(); play(); },
    pause() { stop(); },
    clear() { stop(true); },
  };
}
