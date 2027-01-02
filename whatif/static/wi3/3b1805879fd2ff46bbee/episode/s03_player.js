// Story 03 player: MC Starter Selection, the node reader with 5-axis bonds,
// gameplay modals, coin choices, daily chapter openings, CG Gallery and a live
// VI / EN / ZH / ID switch that never resets progress, flags or stats.
import {
  STORY_ID,
  S03_LANGS,
  META,
  s03Lang,
  pick,
  loadGraph,
  loadLocale,
  loadManifest,
  textOf,
  assetUrl,
} from "../catalogue/stories/story03_loader.js";
import { s03Current, s03History, s03Lookup, s03Test, s03Partner, s03Line, memoryPartner, s03Resume, s03NextChapter } from "./s03_engine.js";
import { s03Allowance, s03Economy } from "./commands.js";
import { s03Bonds } from "./journal.js";
import { s03t, LANG_SHORT, LANG_NAMES, npcFallback } from "./s03_copy.js";
import { sound } from "./audio.js";
import { narration, voiceFile } from "./s03_voice.js";
import { audition } from "./s03_voice_bank.js";
import { storySound, effectFor } from "./s03_audio.js";
import {
  confirmRestart, takeCasting, muteButton, storyLog, palaceMap, zoomArt, grandRoutes, finale,
} from "./s03_surfaces.js";
import { ensureCss } from "./modals/base.js";
import { TimedHotspotModal } from "./modals/timed_hotspot.js";
import { TacticalMapOverlay } from "./modals/tactical_map.js";
import { EvidenceBoardModal } from "./modals/evidence_board.js";
import { CgGallery, snow, crossfade, isDramatic, shake, flash, preload } from "./modals/cg_gallery.js";
import { DIRECTOR_CUES, resolveComposition, applyLayerCalibration } from "./s03_director.js";
import { EXTRA_S03_ASSETS, NODE_EXPRESSION_CUES, resolveMcExpressionAsset } from "./s03_expressions.js";
import { createCinematicStage } from "./s03_cinematic_media.js";
import { isW2StoryId, loadW2StoryBundle, ensureW2PackForChapter, ensureW2LocaleOverlay, resolveW2AssetUrl } from "../catalogue/stories/w2_loader.js";
import { ensureW2CatalogueCss } from "../catalogue/stories/w2_hub.js";
import { applyStoryVisualIdentity } from "./w2_art_director.js";
import { createW2PerformanceDirector } from "./w2_character_performance.js";
import { evaluateW2McCompatibility, resolveW2McAssetId } from "./w2_mc_system.js";
import { parseW2ComicQuadrant } from "./w2_pass5_presentation.js";
import { createS03CommandSingleFlight } from "./wi3_coin_idempotency_guard.js";
import {
  W2_READER_MODES,
  W2_TEXT_SCALES,
  loadW2TextScale,
  saveW2TextScale,
  nextW2TextScale,
  loadW2ReaderMode,
  saveW2ReaderMode,
  w2ReaderCopy,
  computeCharBudget,
  paginatePassage,
  findPageForOffset,
  loadEditorialSidecar,
  resolveChoiceBrief,
  preloadW2Panels,
  openW2TranscriptDrawer,
} from "./w2_reader.js";
import {
  createW2WebtoonScrollController,
  buildW2ModeSwitcher,
} from "./w2_webtoon_scroll.js";

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function btn(text, fn, cls = "s03-btn") {
  const b = el("button", text, cls);
  b.type = "button";
  b.onclick = fn;
  return b;
}
let sheetCss;
export function s03Css() {
  sheetCss ??= Promise.all([ensureCss(), ...["s03.css", "s03_polish.css"].map((name) => new Promise((ok) => {
    const href = new URL(name, import.meta.url).href;
    if (document.querySelector('link[href="' + href + '"]')) return ok();
    const link = el("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = link.onerror = () => ok();
    document.head.append(link);
  }))]);
  return sheetCss;
}
export function activeLang(ctx) {
  return s03Lang(ctx?.lang || document.documentElement.lang || "en");
}
const htmlLang = (l) => (l === "zh" ? "zh-CN" : l);
const playerSpeakers = new Set(["mc", "player", "MC", "you"]);
// A narrator may describe a subject without
// becoming that speaker. Dialogue expressions still come from the script.
const cup = { shot: "insert", prop: "PROP_S03_01" };
const grief = { shot: "reaction", actor: "xiao_jingxuan", expression: "vulnerable", pose: "lower" };
const storyShots = Object.freeze({
  "ch03.s01.n001": { shot: "insert", prop: "PROP_S03_03", pose: "reveal" },
  "ch06.s01.n003": { shot: "insert", prop: "PROP_S03_08", pose: "reveal" },
  "ch08.s02.n012": { shot: "insert", prop: "PROP_S03_03", pose: "reveal" },
  "ch12.s02.n001": { shot: "insert", prop: "PROP_S03_10", pose: "reveal" },
  "ch13.s04.n003": { shot: "insert", prop: "PROP_S03_03", pose: "reveal" },
  "ch15.s03.n001": { shot: "insert", prop: "PROP_S03_10", pose: "reveal" },
  "ch18.s01.n004": { shot: "medium", actor: "consort_shen", expression: "cold", pose: "enter" },
  "ch20.s01.n000": cup,
  "ch22.s01.n001": { shot: "medium", actor: "dowager_cining", expression: "cold", pose: "lower" },
  "ch22.s02.n009": { shot: "insert", prop: "PROP_S03_02B", pose: "reveal" },
  "ch22.s03.n002": { shot: "insert", prop: "PROP_S03_02B", pose: "reveal" },
  "ch01.s01.n000": { shot: "wide", snow: true },
  "ch01.s01.n001": { ...cup, pose: "reveal" },
  "ch01.s01.n002": { shot: "medium", actor: "xiao_jingxuan", expression: "cold", pose: "enter", snow: true },
  "ch01.s01.n004": { shot: "close", pose: "inhale" },
  "ch01.s01.n005": { ...cup, pose: "omen" },
  "ch01.s01.n006": cup,
  "ch01.s01.n007": cup,
  "ch01.s01.n008": { shot: "reaction", pose: "lower" },
  "ch01.s01.n009": { shot: "reaction", pose: "reach" },
  "ch01.s01.n010": grief,
  "ch01.s01.n011": grief,
  "ch01.s02.n000": { shot: "wide", captionKey: "BG_S03_02.name" },
  "ch01.s02.n005": { shot: "medium", actor: "mc", expression: "cold", pose: "inhale" },
  "ch01.s03.n000": { shot: "wide", captionKey: "BG_S03_04.name" },
  "ch01.s03.n001": { shot: "medium", actor: "huo_xiao", expression: "shocked", pose: "enter" },
  "ch01.s03.n007": { shot: "reaction", pose: "lower" },
  "ch01.s03.n008": { shot: "reaction", pose: "reach" },
  "ch01.s03.n009": { shot: "reaction", pose: "speak" },
});

// Act I has no facial directions on spoken MC lines. Key these performances
// by the original beat, so translations and alternate names share the pose.
export const mcEmotions = Object.freeze({
  "ch01.s02.n002": "vulnerable",
  "ch01.s02.n007": "cold",
  "ch01.s02.n010": "cold",
  "ch01.s02.n012": "cold",
  "ch02.s02.n003": "warm",
  "ch02.s03.n006": "cold",
  "ch03.s01.n009": "cold",
  "ch03.s01.n012": "cold",
  "ch03.s02.n003": "cold",
  "ch03.s02.n005": "cold",
  "ch04.s01.n005": "cold",
  "ch04.s03.n007": "cold",
  "ch05.s01.n005": "cold",
  "ch05.s01.n013": "cold",
  "ch05.s03.n002": "cold",
  "ch05.s04.n003": "vulnerable",
  "ch05.s04.n008": "cold",
  "ch05.s04.n010": "cold",
  "ch05.s04.n012": "cold",
  "ch05.s05.n002": "warm",
  "ch05.s05.n007": "cold",
  "ch06.s02.n015": "cold",
  "ch06.s05.n005": "cold",
  "ch07.s02.n008": "cold",
  "ch07.s03.n006": "cold",
  "ch07.s04.n002": "cold",
  "ch07.s05.n002": "cold",
  "ch08.s01.n012": "cold",
  "ch08.s02.n008": "cold",
  "ch08.s02.n019": "warm",
  "ch08.s03.n006": "cold",
  "ch09.s01.n004": "warm",
  "ch09.s02.n010": "cold",
  "ch09.s03.n008": "cold",
  "ch10.s01.n005": "warm",
  "ch10.s01.n009": "vulnerable",
  "ch10.s02.n008": "warm",
  "ch10.s02.n014": "cold",
  "ch10.s04.n009": "cold",
  "ch10.s04.n015": "cold",
  "ch11.s01.n014": "cold",
  "ch11.s02.n004": "cold",
  "ch11.s02.n011": "cold",
  "ch11.s03.n002": "cold",
  "ch12.s01.n006": "cold",
  "ch12.s01.n009": "cold",
  "ch12.s01.n013": "warm",
  "ch12.s02.n009": "cold",
  "ch12.s02.n017": "cold",
  "ch12.s02.n025": "cold",
  "ch12.s03.n017": "warm",
  "ch12.s03.n019": "cold",
  "ch12.s03.n023": "cold",
  "ch13.s01.n011": "cold",
  "ch13.s02.n004": "cold",
  "ch13.s03.n009": "cold",
  "ch13.s04.n009": "cold",
  "ch14.s03.n008": "cold",
  "ch14.s03.n011": "cold",
  "ch14.s04.n008": "warm",
  "ch15.s01.n007": "warm",
  "ch15.s01.n011": "cold",
  "ch15.s02.n003": "vulnerable",
  "ch15.s04.n005": "cold",
  "ch15.s04.n009": "warm",
  "ch16.s01.n006": "cold",
  "ch16.s02.n006": "cold",
  "ch16.s03.n009": "cold",
  "ch17.s02.n007": "cold",
  "ch17.s04.n008": "cold",
  "ch17.s04.n009": "cold",
  "ch18.s01.n009": "warm",
  "ch18.s03.n002": "warm",
  "ch18.s03.n005": "warm",
  "ch18.s04.n004": "cold",
  "ch19.s01.n009": "cold",
  "ch19.s02.n004": "cold",
  "ch19.s03.n006": "vulnerable",
  "ch20.s05.n009": "vulnerable",
  "ch21.s01.n007": "cold",
  "ch21.s02.n006": "cold",
  "ch21.s02.n012": "cold",
  "ch22.s02.n005": "vulnerable",
  "ch22.s04.n002": "warm",
  "ch22.s04.n006": "warm",
  "ch22.s04.n010": "cold",
});

function portraitBeat(node) {
  const expression = mcEmotions[node.nodeId];
  if (node.speakerId !== "mc" || !expression) return null;
  if (expression === "vulnerable") return { expression, shot: "close", pose: "lower" };
  if (expression === "warm") return { expression, shot: "medium", pose: "inhale" };
  return { expression, shot: "reaction", pose: "reach" };
}

// Scene costumes are alternate poses of the selected portrait. Keep the
// original facial expression as a static fallback if the cutout is missing.
export function wardrobe(node, actor, preset, ending, emotion) {
  const chapter = node.chapter;
  if (actor === "mc") {
    emotion = mcEmotions[node.nodeId] || emotion;
    if ((chapter >= 26 && chapter <= 35) || (chapter === 42 && ending === 2)) return preset + "_camp";
    if (chapter >= 42 && [1, 3, 4].includes(ending)) return preset + "_coron";
    if (emotion === "vulnerable" || (ending === 5 && chapter === 44)) return preset + "_grief";
    if (emotion === "warm") return preset + "_warm";
    if (node.type === "thought" || ["cold", "angry", "shocked"].includes(emotion)) return preset + "_resolve";
  }
  if (actor === "xiao_jingxuan") {
    if (chapter === 30 && node.sceneId === "ch30.s03") return "VAR_XJX_PROMISE";
    const strongBeat = ["tearful", "vulnerable", "hurt", "shocked", "angry", "controlled_anger"].includes(emotion);
    if (chapter >= 26 && chapter <= 34 && !strongBeat) return "VAR_XJX_01";
    if ((chapter === 41 || (chapter >= 42 && ending === 1)) && !strongBeat) return "VAR_XJX_02";
  }
  if (actor === "huo_xiao") {
    if (chapter === 30 && node.sceneId === "ch30.s03") return "VAR_HX_PROMISE";
    const strongBeat = ["tearful", "vulnerable", "hurt", "shocked", "angry", "controlled_anger"].includes(emotion);
    if (chapter >= 28 && chapter <= 35 && !strongBeat) return "VAR_HX_01";
    if (chapter >= 42 && ending === 2 && !strongBeat) return "VAR_HX_02";
  }
  if (actor === "xiao_jingyi" && chapter >= 31 && chapter <= 35)
    return chapter === 35 && ["shocked", "vulnerable", "tearful", "angry"].includes(emotion) ? "VAR_XJY_FALL" : "VAR_XJY_01";
  if (actor === "consort_shen" && chapter >= 32 && chapter <= 38) {
    if (!["tearful", "vulnerable", "shocked", "angry"].includes(emotion)) return "VAR_SHEN_01";
  }
  if (actor === "a_qing" && ((chapter >= 36 && chapter <= 41) || chapter === 45)) {
    if (!["tearful", "vulnerable", "shocked", "fearful"].includes(emotion)) return "VAR_AQ_01";
  }
  return null;
}

function svgEl(paths, cls = "") {
  const ns = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(ns, "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  if (cls) icon.setAttribute("class", cls);
  for (const d of [].concat(paths)) {
    const stroke = document.createElementNS(ns, "path");
    stroke.setAttribute("d", d);
    icon.append(stroke);
  }
  return icon;
}

function imperialIcon(kind) {
  if (kind === "Court_Power")
    return svgEl(["M5 4H19V20H5Z", "M8 8H16M12 8V16M8 16H16", "M9 4V2H15V4"], "s03-emblem");
  if (kind === "Truth_Progress")
    return svgEl(["M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18Z", "M12 8L15.5 12L12 16L8.5 12Z"], "s03-emblem");
  return svgEl(["M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18Z", "M9.2 9.2H14.8V14.8H9.2Z"], "s03-emblem");
}

function toolButton(label, fn, cls, path) {
  const b = btn("", fn, "s03-btn ghost " + cls);
  b.title = label;
  b.setAttribute("aria-label", label);
  b.append(svgEl(path), el("span", label));
  return b;
}

// Localized lookup bundle passed to every surface and modal.
export async function localize(lang, extra = {}) {
  const [locale, en] = await Promise.all([
    loadLocale(lang),
    lang === "en" ? null : loadLocale("en").catch(() => ({})),
  ]);
  const t = s03t(lang);
  const L = {
    lang,
    t,
    vars: extra.vars || {},
    text: (key, vars) => s03Line(key, textOf(locale, en, key, { ...L.vars, ...vars }), extra.flags?.()),
    has: (key) => !!key && (typeof locale[key] === "string" || typeof en?.[key] === "string"),
    name(npcId, graph) {
      const npc = graph?.cast.find((c) => c.id === npcId);
      const key = npc?.nameKey || (npc ? `${npcId}.name` : `speaker.${npcId}.name`);
      return L.has(key) ? L.text(key) : npcFallback(npcId, lang).replaceAll("_", " ");
    },
  };
  return L;
}
// A segmented VI / EN / ZH / ID control used on the hub, selector and pause menu.
export function langSwitch(current, onPick, label = "Language") {
  const nav = el("nav", null, "s03-lang");
  nav.setAttribute("aria-label", label);
  for (const l of S03_LANGS) {
    const b = btn(LANG_SHORT[l], () => onPick(l), "s03-lang-option");
    b.dataset.langOption = l;
    b.lang = htmlLang(l);
    b.title = LANG_NAMES[l];
    b.setAttribute("aria-pressed", String(l === current));
    nav.append(b);
  }
  return nav;
}
export function mcArt(graph, manifest, mc) {
  return assetUrl(manifest, mc.assetId, mc.src);
}
function fallbackCard(label, gender) {
  const f = el("span", null, "s03-monogram");
  f.dataset.gender = gender;
  f.textContent = Array.from(label || "?")[0];
  f.setAttribute("aria-hidden", "true");
  return f;
}

export function storyArt(manifest, graph) {
  const baseAssets = manifest?.assets || [];
  const campaign = graph?.campaignAssets || [];
  return { ...manifest, assets: [...EXTRA_S03_ASSETS, ...campaign, ...baseAssets] };
}

export function memoryImage(manifest, id, thumb, run, savedCast) {
  const actor = savedCast?.[id] || memoryPartner(id, run);
  const variant = actor === "huo_xiao" ? (thumb ? "generalThumb" : "general") : (thumb ? "thumb" : "src");
  return assetUrl(manifest, id, null, variant);
}

const W2_MC_PRONOUNS = Object.freeze({
  vi: { low: "bạn", cap: "Bạn", up: "BẠN" },
  id: { low: "kamu", cap: "Kamu", up: "KAMU" },
  zh: { low: "你", cap: "你", up: "你" },
  en: { low: "you", cap: "You", up: "YOU" },
});

export function promoteUpperCaseBan(str, customName = "") {
  if (customName || typeof str !== "string") return str;
  return str
    .replace(/(?<=[\p{Lu}]{2,}\s+)[Bb]ạn(?=\s|$|[:!\]).,?])/gu, "BẠN")
    .replace(/(^|[\s(\["“‘])[Bb]ạn(?=\s+[\p{Lu}]{2,})/gu, "$1BẠN");
}

export function formatW2LocalizedText(template, { lang = "en", customName = "", baseVars = null, vars = null } = {}) {
  if (typeof template !== "string") return template;
  const cleanName = customName ? String(customName).trim() : "";
  const activeLang = W2_MC_PRONOUNS[lang] ? lang : "en";
  const def = W2_MC_PRONOUNS[activeLang];
  const mcVars = {
    w2_mc: cleanName || def.low,
    w2_mc_cap: cleanName || def.cap,
    w2_mc_upper: cleanName
      ? cleanName.toLocaleUpperCase(activeLang === "vi" ? "vi-VN" : undefined)
      : def.up,
  };
  const merged = { ...(baseVars || {}), ...mcVars, ...(vars || {}) };
  let out = template.replace(/\{(\w+)\}/g, (m, k) => merged[k] ?? m);
  if (/(?<![\p{L}\p{N}_])(?:MC|mc|Mc)(?![\p{L}\p{N}_])/u.test(out)) {
    out = out.replace(
      /(^|[.!?:;\n"“‘(\[]\s*)?(?<![\p{L}\p{N}_])(?:MC|mc|Mc)(?![\p{L}\p{N}_])/gu,
      (_, lead, offset) => (lead || "") + (offset === 0 || lead ? mcVars.w2_mc_cap : mcVars.w2_mc),
    );
  }
  if (activeLang === "vi" && !cleanName) {
    out = promoteUpperCaseBan(out, cleanName);
    if (/^\s*(?:["“‘(\[]\s*)?\{w2_mc\}/.test(template)) {
      out = out.replace(/^(\s*(?:["“‘(\[]\s*)?)bạn\b/u, "$1Bạn");
    }
  }
  if (activeLang === "id" && !cleanName && /^\s*(?:["“‘(\[]\s*)?\{w2_mc\}/.test(template)) {
    out = out.replace(/^(\s*(?:["“‘(\[]\s*)?)kamu\b/u, "$1Kamu");
  }
  if (activeLang === "en" && !cleanName) {
    out = out
      .replace(/\byou['’]s\b/g, "your")
      .replace(/\bYou['’]s\b/g, "Your")
      .replace(/\bYOU['’][Ss]\b/g, "YOUR");
    if (/^\s*(?:["“‘(\[]\s*)?\{w2_mc\}/.test(template)) {
      out = out.replace(/^(\s*(?:["“‘(\[]\s*)?)you(r)?\b/, (_, lead, r) => lead + "You" + (r || ""));
    }
  }
  return out;
}

export async function mountS03(host, route, ctx) {
  await s03Css();
  const lifetime = new AbortController(),
    { signal } = lifetime;
  const store = ctx.store;
  const audio = storySound(signal);
  let recasting = false;
  const activeStoryId = route?.id && isW2StoryId(route.id) ? route.id : STORY_ID;
  const isW2 = activeStoryId !== STORY_ID;
  const reduced = () => ctx.reduced?.() || matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lang = activeLang(ctx);
  const root = el("section", null, "wi3 s03-episode");
  root.lang = htmlLang(lang);
  root.dataset.lang = lang;
  root.dataset.storyId = activeStoryId;
  root.dataset.w2 = String(isW2);
  const voice = narration(root, signal, audio.voiceBus);
  function voiceSwitch(t) {
    const b = btn("", () => { voice.toggle(); update(); }, "s03-btn ghost s03-voice-toggle");
    function update() {
      b.textContent = t(audition ? "AI voice samples" : "AI voices") + " · " + t(voice.enabled ? "Voice on" : "Voice off");
      b.setAttribute("aria-pressed", String(voice.enabled));
    }
    update();
    return b;
  }
  host.dataset.view = "play";
  host.replaceChildren(root);
  let graph, manifest, L, view, run, modal, snowFx, busy = false, toastTimer, w2State = null;
  const storySlot = () => (isW2 ? view?.s03?.byStory?.[activeStoryId] || {} : view?.s03 || {});
  function wrapL(baseL) {
    if (!w2State) return baseL;
    const ov = w2State.localeOverlays?.[baseL.lang] || null;
    const ovStrings = ov?.strings || null;
    const ovStats = ov?.statLabels || null;
    return {
      ...baseL,
      statLabel(key) {
        if (key && ovStats && Object.hasOwn(ovStats, key)) return ovStats[key];
        if (key && baseL.lang === "vi" && graph?.statLabels && Object.hasOwn(graph.statLabels, key)) {
          return graph.statLabels[key];
        }
        const fromCopy = baseL.t(key);
        if (fromCopy && fromCopy !== key) return fromCopy;
        if (key && graph?.statLabels && Object.hasOwn(graph.statLabels, key)) {
          return graph.statLabels[key];
        }
        return fromCopy;
      },
      t(key, vars) {
        if (key && !vars) {
          if (ovStats && Object.hasOwn(ovStats, key)) return ovStats[key];
          if (baseL.lang === "vi" && graph?.statLabels && Object.hasOwn(graph.statLabels, key)) {
            return graph.statLabels[key];
          }
        }
        const out = baseL.t(key, vars);
        if (!vars && out === key && graph?.statLabels && Object.hasOwn(graph.statLabels, key)) {
          return graph.statLabels[key];
        }
        return out;
      },
      text(key, vars) {
        const customName = run?.name ? String(run.name).trim() : "";
        if (key && ovStrings && Object.hasOwn(ovStrings, key)) {
          return formatW2LocalizedText(ovStrings[key], {
            lang: baseL.lang,
            customName,
            baseVars: baseL.vars,
            vars,
          });
        }
        if (key && Object.hasOwn(w2State.localeMap, key)) {
          return formatW2LocalizedText(w2State.localeMap[key], {
            lang: baseL.lang,
            customName,
            baseVars: baseL.vars,
            vars,
          });
        }
        return baseL.text(key, vars);
      },
      has(key) {
        return (
          (!!key && !!ovStrings && Object.hasOwn(ovStrings, key)) ||
          (!!key && Object.hasOwn(w2State.localeMap, key)) ||
          baseL.has(key)
        );
      },
      name(npcId, g) {
        const k = `${npcId}.name`;
        if (ovStrings && Object.hasOwn(ovStrings, k)) return ovStrings[k];
        return Object.hasOwn(w2State.localeMap, k) ? w2State.localeMap[k] : baseL.name(npcId, g);
      },
    };
  }
  const zone = () => view?.zone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  // QA surface: read-only access to the live run and snapshot.
  let cine = null,
    w2Perf = null;
  // W2 Comic Reader state (strictly unused when isW2 === false so story03 is 100% frozen).
  let w2LastValidCg = null;
  let w2SubPages = [];
  let w2SubPageIndex = 0;
  let w2ActiveCharOffset = 0;
  let w2FullPassageText = "";
  let w2CurrentNodeRef = null;
  let w2AutoActive = false;
  let w2AutoTimer = null;
  let w2UiHidden = false;
  let w2TextScaleKey = isW2 ? loadW2TextScale() : "normal";
  let w2ReaderMode = isW2 ? loadW2ReaderMode() : "story";
  let w2EditorialSidecar = null;
  let w2DossierMod = null;
  let w2FateMod = null;
  let w2ReceiptMod = null;
  let w2LastChoiceContext = null;
  const w2DossierReady = isW2
    ? Promise.all([
        import("../editorial/dossier.js")
          .then((mod) => {
            if (mod && !signal.aborted) w2DossierMod = mod;
            return mod;
          })
          .catch(() => null),
        import("../fate/index.js")
          .then((mod) => {
            if (mod && !signal.aborted) w2FateMod = mod;
            return mod;
          })
          .catch(() => null),
        import("../receipt/index.js")
          .then((mod) => {
            if (mod && !signal.aborted) w2ReceiptMod = mod;
            return mod;
          })
          .catch(() => null),
      ])
    : Promise.resolve(null);
  function w2Wave2Label(key) {
    const table = {
      fateMap: {
        vi: "Bản đồ định mệnh",
        en: "Fate Map",
        zh: "命运图谱",
        id: "Peta Takdir",
      },
      shareFriends: {
        vi: "Chơi cùng bạn",
        en: "Play With Friends",
        zh: "和朋友一起玩",
        id: "Main Bareng",
      },
    };
    return table[key]?.[lang] || table[key]?.en || key;
  }
  async function openW2FateMap(triggerEl = null) {
    if (!isW2 || !w2FateMod?.openFateMapModal || !graph) return;
    sound.tactile?.("fateBranchChime");
    stopW2Auto();
    voice.pause();
    if (w2State && run) {
      const chs = new Set([run.chapter]);
      for (const d of run.decisions || []) {
        if (d?.chapter) chs.add(Number(d.chapter));
      }
      for (const chNum of chs) {
        if (chNum > 0 && !w2State.chaptersByNum.has(chNum)) {
          try {
            graph = await ensureW2PackForChapter(w2State, chNum, signal);
          } catch {}
        }
      }
    }
    w2FateMod.openFateMapModal({
      root,
      storyId: activeStoryId,
      meta: w2State?.meta,
      graph,
      run,
      storySlot: storySlot(),
      L,
      lang,
      triggerEl,
    });
  }
  function buildW2ShareSpec({ node = null, choiceViews = null, includeOutcome = false, source = "w2_decision" } = {}) {
    const storyTitle = L?.text?.(graph?.titleKey) || w2State?.meta?.title?.[lang] || w2State?.meta?.title?.vi || activeStoryId;
    const artUrl =
      (w2LastValidCg?.quad && w2LastValidCg?.sheetSrc
        ? `${w2LastValidCg.sheetSrc}#${w2LastValidCg.quad}`
        : w2LastValidCg?.src) ||
      assetUrl(manifest, "COVER_W2") ||
      "";
    let promptText = node?.textKey ? L.text(node.textKey) : "";
    let optionsList = Array.isArray(choiceViews) ? choiceViews.map((v) => v.brief || v.rawText).filter(Boolean) : [];
    let resolvedNodeId = node?.nodeId || run?.nodeId || undefined;
    let chosenIdx = 0;
    let outcomeObj = null;

    const lastDec = Array.isArray(run?.decisions) && run.decisions.length ? run.decisions.at(-1) : null;
    if (!optionsList.length && lastDec && graph) {
      const decHit = s03Lookup(graph).nodes.get(lastDec.nodeId);
      const decNode = decHit?.node;
      if (decNode) {
        resolvedNodeId = decNode.nodeId;
        if (!promptText && decNode.textKey) promptText = L.text(decNode.textKey);
        const views = (decNode.choices || []).map((c) => {
          const rawText = L.text(c.labelKey);
          const r = resolveChoiceBrief({
            storyId: activeStoryId,
            choice: c,
            lang,
            rawText,
            nodeId: decNode.nodeId,
            L,
            sidecar: w2EditorialSidecar,
          });
          return r.brief || rawText;
        });
        optionsList = views.filter(Boolean);
        const idx = (decNode.choices || []).findIndex((c) => c.id === lastDec.choiceId);
        if (idx >= 0) chosenIdx = idx;
      }
    }
    if (!promptText) {
      promptText =
        w2State?.localeOverlays?.[lang]?.meta?.premise ||
        w2State?.meta?.premise?.[lang] ||
        w2State?.meta?.premise?.vi ||
        storyTitle;
    }
    if (optionsList.length < 2) {
      optionsList =
        lang === "vi"
          ? ["Bước tiếp theo lý trí", "Đánh cược theo trực giác"]
          : lang === "id"
            ? ["Melangkah dengan logika", "Bertaruh pada kata hati"]
            : lang === "zh"
              ? ["理性权衡步步为营", "顺应直觉孤注一掷"]
              : ["Follow cold strategy", "Risk everything on instinct"];
    }

    if (includeOutcome && run) {
      const endId = run.flags?.ENDING;
      const endTitle = endId && L?.has?.(`ending.${endId}`) ? L.text(`ending.${endId}`) : "";
      const chosenOptionText = optionsList[chosenIdx] || "";
      if (run.status === "completed" || lastDec) {
        outcomeObj = {
          chosenIndex: chosenIdx,
          endingBadge: endTitle || chosenOptionText || `${L.t("Chapter", { n: run.chapter })}`,
          summary:
            endTitle && chosenOptionText
              ? `${chosenOptionText} -> ${endTitle}`
              : endTitle || chosenOptionText || storyTitle,
        };
      }
    }

    return {
      mode: "w2",
      storyId: activeStoryId,
      chapter: run?.chapter || 1,
      nodeId: resolvedNodeId,
      choiceIndex: chosenIdx,
      title: storyTitle,
      prompt: promptText,
      artUrl,
      palette: w2State?.meta?.palette || null,
      options: optionsList.slice(0, 4),
      ...(outcomeObj ? { outcome: outcomeObj } : {}),
      lang,
      source,
    };
  }
  function openW2ShareModal(opts = {}) {
    if (!isW2 || !w2ReceiptMod?.openPlayWithFriendsModal) return;
    stopW2Auto();
    voice.pause();
    const spec = buildW2ShareSpec(opts);
    w2ReceiptMod.openPlayWithFriendsModal(root, spec);
  }
  function maybeShowW2FriendComparison(pickedChoiceId) {
    if (!isW2 || !w2ReceiptMod?.resolveFriendComparison || !w2LastChoiceContext) return;
    const ctxSnap = w2LastChoiceContext;
    const pickIdx = ctxSnap.choiceIds.indexOf(pickedChoiceId);
    if (pickIdx < 0) return;
    const activeChallenge = w2ReceiptMod.getActiveFriendChallenge?.(activeStoryId);
    if (!activeChallenge) return;
    if (activeChallenge.n && activeChallenge.n !== ctxSnap.nodeId) return;
    let modalWrap = null;
    const closeWrap = () => {
      if (modalWrap) {
        modalWrap.remove();
        modalWrap = null;
      }
    };
    const res = w2ReceiptMod.resolveFriendComparison({
      id: activeStoryId,
      nodeId: ctxSnap.nodeId,
      recipientPickIndex: pickIdx,
      optionLabels: ctxSnap.optionLabels,
      lang,
      mode: "w2",
      onContinue: closeWrap,
      onCounterShare: () => {
        closeWrap();
        openW2ShareModal({ includeOutcome: true, source: "w2_friend_counter" });
      },
    });
    if (res?.element) {
      modalWrap = el("div", null, "wi3-receipt-modal-backdrop");
      modalWrap.dataset.w2FriendCompareModal = "1";
      modalWrap.addEventListener("click", (ev) => {
        if (ev.target === modalWrap) closeWrap();
      });
      modalWrap.append(res.element);
      root.append(modalWrap);
    }
  }
  function resolveW2McPortraitWithFallback(assetId, rawUrl) {
    if (!isW2 || !rawUrl || !w2DossierMod?.resolveHarmonizedMcAsset) {
      return { url: rawUrl, fallbackUrl: rawUrl, harmonized: false };
    }
    return w2DossierMod.resolveHarmonizedMcAsset(activeStoryId, assetId, rawUrl, w2State?.meta);
  }
  function computeW2ChapterProgress(cur) {
    if (!isW2 || !cur?.chapter || !cur?.node) return null;
    const visible = [];
    for (const sc of cur.chapter.scenes || []) {
      for (const nd of sc.nodes || []) {
        const flg = nd.conditions?.flag;
        if (flg === "__W2_SKIP_PURE_STAGE_CUE__" || flg === "__W2_SKIP_DOCX_RECEIPT_SPEC__") continue;
        visible.push(nd);
      }
    }
    if (!visible.length) return null;
    const idx = visible.findIndex((n) => n.nodeId === cur.node.nodeId);
    const beat = idx >= 0 ? idx + 1 : 1;
    let upcomingChoice = false;
    if (idx >= 0) {
      for (let k = idx + 1; k <= Math.min(visible.length - 1, idx + 3); k++) {
        if (visible[k].choices?.length) {
          upcomingChoice = true;
          break;
        }
      }
    }
    return { beat, total: visible.length, upcomingChoice };
  }
  if (isW2) {
    root.style.setProperty("--w2-font-scale", String(W2_TEXT_SCALES[w2TextScaleKey] || 1));
    root.dataset.textScale = w2TextScaleKey;
    root.dataset.w2Mode = w2ReaderMode;
    root.dataset.uiHidden = "false";
    root.dataset.w2Auto = "false";
    loadEditorialSidecar().then((mod) => {
      if (mod && !signal.aborted) {
        w2EditorialSidecar = mod;
        if (root.dataset.state === "decision" && run && graph) paint({ keepModal: true });
      }
    });
  }
  Object.defineProperty(root, "__s03", {
    value: Object.freeze({
      get run() { return run; },
      get history() { return run ? s03History(run) : []; },
      get view() { return view; },
      get lang() { return lang; },
      get graph() { return graph; },
      get cine() { return cine; },
      get w2Perf() { return w2Perf; },
      get audio() { return audio; },
      get sharedSound() { return sound; },
      get w2Reader() {
        if (!isW2) return null;
        const scrollState = w2ScrollCtrl?.getState?.() || null;
        return {
          mode: w2ReaderMode,
          subPageIndex: w2SubPageIndex,
          subPageTotal: w2SubPages.length,
          activeCharOffset: w2ActiveCharOffset,
          uiHidden: w2UiHidden,
          autoActive: w2AutoActive,
          textScale: w2TextScaleKey,
          lastValidCg: w2LastValidCg,
          scrollMountedCount: scrollState ? scrollState.mountedCount : 0,
          scrollPanelIndex: scrollState ? scrollState.panelIndex : 0,
        };
      },
    }),
  });

  const stage = el("div", null, "s03-stage"),
    bgLayer = el("div", null, "s03-bg"),
    spriteLayer = el("div", null, "s03-sprite"),
    hud = el("header", null, "s03-hud"),
    reader = el("section", null, "s03-reader"),
    w2ScrollHost = isW2 ? el("section", null, "w2-scroll-host") : null,
    toast = el("output", null, "s03-toast");
  let w2ScrollCtrl = null;
  root.dataset.w2 = isW2 ? "true" : "false";
  const ensemble = el("div", null, "s03-ensemble");
  const wings = ["left", "right"].map(side => el("div", null, side));
  const place = el("div", null, "s03-place");
  ensemble.append(...wings);
  stage.append(bgLayer, ensemble, spriteLayer, place);
  cine = createCinematicStage({ root, stage, bgLayer, place, signal, reduced });
  if (isW2) {
    w2Perf = createW2PerformanceDirector({
      root,
      stage,
      bgLayer,
      spriteLayer,
      ensemble,
      wings,
      signal,
      reduced,
      hasAsset: (id) => Boolean(manifest?.assets?.[id]?.src),
    });
  }
  const stateObs = new MutationObserver(() => {
    const talking = root.dataset.voice === "talking";
    audio.setVoiceDuck(talking);
    const hasOpenDialog = Boolean(root.querySelector("dialog[open]"));
    audio.setModalPaused(hasOpenDialog);
    sound.soundscape?.setDucked?.(talking || hasOpenDialog, hasOpenDialog ? "modal" : "dialogue");
    if (isW2 && hasOpenDialog && w2AutoActive) stopW2Auto();
  });
  stateObs.observe(root, { attributes: true, attributeFilter: ["data-voice"], childList: true, subtree: true });
  signal.addEventListener("abort", () => stateObs.disconnect(), { once: true });
  stage.setAttribute("aria-hidden", "true");
  const syncVisibility = () => {
    stage.dataset.paused = String(document.hidden);
    if (isW2 && document.hidden && w2AutoActive) stopW2Auto();
  };
  document.addEventListener("visibilitychange", syncVisibility, { signal });
  syncVisibility();
  toast.setAttribute("aria-live", "polite");

  // W2 Reader control helpers (strictly gated to isW2).
  const w2UiRestoreBtn = isW2 ? btn("", (e) => {
    e.stopPropagation();
    setW2UiHidden(false);
  }, "s03-btn ghost w2-ui-restore") : null;
  if (w2UiRestoreBtn) {
    w2UiRestoreBtn.setAttribute("aria-label", w2ReaderCopy(lang)("showUi"));
    w2UiRestoreBtn.append(
      svgEl(["M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z", "M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z"]),
      el("span", w2ReaderCopy(lang)("showUi")),
    );
  }
  function stopW2Auto() {
    if (w2AutoTimer) {
      clearTimeout(w2AutoTimer);
      w2AutoTimer = null;
    }
    w2AutoActive = false;
    if (isW2) {
      root.dataset.w2Auto = "false";
      const autoBtn = reader.querySelector(".w2-auto-btn");
      if (autoBtn) autoBtn.setAttribute("aria-pressed", "false");
    }
  }
  function scheduleW2Auto() {
    if (!isW2 || !w2AutoActive || signal.aborted) return;
    if (w2AutoTimer) clearTimeout(w2AutoTimer);
    if (document.hidden || root.dataset.state !== "reading" || root.querySelector("dialog[open]") || !run || run.status !== "active") {
      stopW2Auto();
      return;
    }
    const curText = w2SubPages[w2SubPageIndex]?.text || "";
    const delayMs = Math.max(1600, Math.min(5400, 1200 + curText.length * 24));
    w2AutoTimer = setTimeout(() => {
      w2AutoTimer = null;
      if (!w2AutoActive || signal.aborted || document.hidden || root.dataset.state !== "reading" || root.querySelector("dialog[open]")) {
        stopW2Auto();
        return;
      }
      advance();
    }, delayMs);
  }
  function toggleW2Auto() {
    if (!isW2) return;
    if (w2AutoActive) {
      stopW2Auto();
    } else if (root.dataset.state === "reading" && !document.hidden && !root.querySelector("dialog[open]")) {
      w2AutoActive = true;
      root.dataset.w2Auto = "true";
      const autoBtn = reader.querySelector(".w2-auto-btn");
      if (autoBtn) autoBtn.setAttribute("aria-pressed", "true");
      scheduleW2Auto();
    }
  }
  function setW2UiHidden(hidden) {
    if (!isW2) return;
    w2UiHidden = Boolean(hidden);
    root.dataset.uiHidden = String(w2UiHidden);
    if (w2UiHidden && w2AutoActive) stopW2Auto();
    const eyeBtn = hud.querySelector(".w2-hud-hide");
    if (eyeBtn) eyeBtn.setAttribute("aria-pressed", String(w2UiHidden));
  }
  function setW2ReaderMode(nextMode) {
    if (!isW2) return;
    const saved = saveW2ReaderMode(nextMode);
    if (saved === w2ReaderMode && root.dataset.w2Mode === saved) return;
    w2ReaderMode = saved;
    root.dataset.w2Mode = w2ReaderMode;
    if (w2ReaderMode === "scroll") {
      stopW2Auto();
      if (w2UiHidden) setW2UiHidden(false);
    } else {
      w2ScrollCtrl?.destroy();
    }
    for (const b of root.querySelectorAll("[data-w2-mode-btn]")) {
      const sel = b.dataset.w2ModeBtn === w2ReaderMode;
      b.setAttribute("aria-selected", String(sel));
      b.setAttribute("aria-pressed", String(sel));
    }
    const modeCopy = w2ReaderCopy(lang);
    const modeLbl = w2ModeLabel(w2ReaderMode, modeCopy);
    for (const mb of root.querySelectorAll(".w2-mobile-mode-btn")) {
      mb.dataset.w2MobileMode = w2ReaderMode;
      mb.textContent = modeLbl;
      mb.setAttribute("aria-label", `${modeCopy("readerMode")}: ${modeLbl}`);
    }
    if (run && graph && !recasting) {
      paint({ keepModal: true });
    }
  }
  function w2ModeLabel(mode, copy = w2ReaderCopy(lang)) {
    return mode === "cinema"
      ? copy("modeCinema")
      : mode === "scroll"
        ? copy("modeScroll")
        : copy("modeStory");
  }
  function buildW2MobileModeBtn(copy = w2ReaderCopy(lang)) {
    const curLabel = w2ModeLabel(w2ReaderMode, copy);
    const b = btn(curLabel, (e) => {
      e.stopPropagation();
      const idx = W2_READER_MODES.indexOf(w2ReaderMode);
      const next = W2_READER_MODES[(idx + 1) % W2_READER_MODES.length];
      setW2ReaderMode(next);
    }, "s03-btn ghost w2-mobile-mode-btn");
    b.dataset.w2MobileMode = w2ReaderMode;
    b.setAttribute("aria-label", `${copy("readerMode")}: ${curLabel}`);
    return b;
  }
  function renderW2ScrollStage(cur) {
    if (!isW2 || !w2ScrollHost || !graph || !run) return;
    if (!w2ScrollCtrl) {
      w2ScrollCtrl = createW2WebtoonScrollController({
        host: w2ScrollHost,
        onAdvance: (e) => advance(e),
        onChoose: (c, e) => choose(c, e),
        onOpenGameplay: (c) => openGameplay(c),
        onSelectMode: (m) => setW2ReaderMode(m),
        onNextChapter: (useCoins) => nextChapter(useCoins),
        onExit: () => exit(),
        onOpenFateMap: (btnEl) => openW2FateMap(btnEl),
        onShare: () => openW2ShareModal({ includeOutcome: true, source: "w2_scroll_end" }),
      });
    }
    const nextChNum = run.status === "chapter_end" ? s03NextChapter(graph, run) : null;
    const allowance = s03Allowance(view || {}, zone(), Date.now());
    const ownedNext = nextChNum != null && Boolean(storySlot().opened?.includes(nextChNum));
    const storyTitle =
      L?.text?.(graph?.titleKey) ||
      w2State?.meta?.title?.[lang] ||
      w2State?.meta?.title?.vi ||
      activeStoryId;
    w2ScrollCtrl.render({
      graph,
      run,
      cur,
      L,
      lang,
      storyId: activeStoryId,
      storyTitle,
      genre: w2State?.meta?.genre || "default",
      speakerName,
      resolveNodeArt: (n, sc) =>
        illustration(n) || (n.stageCgId ? art(n.stageCgId) : null) || art(n.bgId || sc?.defaultBgId),
      sidecar: w2EditorialSidecar,
      canOpenFreeChapter: ownedNext || allowance.remaining > 0,
      chapterCost: s03Economy.chapterCoins,
      canAffordChapter: (view?.balance ?? 0) >= s03Economy.chapterCoins,
      hasFateMap: Boolean(w2FateMod?.openFateMapModal),
      hasShare: Boolean(w2ReceiptMod?.openPlayWithFriendsModal),
      fateMapLabel: w2Wave2Label("fateMap"),
      shareLabel: w2Wave2Label("shareFriends"),
    });
  }
  function renderW2PageTextInto(textEl, node, pageText) {
    const cleanText = String(pageText || "").replace(/^\n+/, "");
    textEl.textContent = cleanText;
    if (node?.type === "dialogue") {
      const parts = cleanText.split(/^(\s*[（(][^（）()]{6,}[）)])/u);
      if (parts.length > 1) {
        textEl.replaceChildren(...parts.map((part, i) => (
          i % 2 ? el("span", part.trim(), "s03-direction") : part
        )));
      }
    }
  }
  function updateW2SubPageDom() {
    if (!isW2 || !w2SubPages.length) return;
    const textEl = reader.querySelector(".s03-text");
    const pageObj = w2SubPages[w2SubPageIndex] || w2SubPages[0];
    if (textEl && pageObj) {
      renderW2PageTextInto(textEl, w2CurrentNodeRef, pageObj.text);
      const bodyEl = reader.querySelector(".w2-reader-body");
      if (bodyEl) bodyEl.scrollTop = 0;
    }
    const ind = reader.querySelector(".w2-page-indicator");
    if (ind) {
      ind.textContent = `${w2SubPageIndex + 1}/${w2SubPages.length}`;
      ind.dataset.page = String(w2SubPageIndex + 1);
      ind.dataset.total = String(w2SubPages.length);
      ind.hidden = w2SubPages.length <= 1;
    }
    const prevBtn = reader.querySelector(".w2-prev-btn");
    if (prevBtn) {
      const copy = w2ReaderCopy(lang);
      const lbl = w2SubPageIndex > 0 ? copy("prevPage") : copy("history");
      prevBtn.title = lbl;
      prevBtn.setAttribute("aria-label", lbl);
      const span = prevBtn.querySelector("span");
      if (span) span.textContent = lbl;
    }
    syncReaderScrollCue();
  }
  function recomputeW2Pagination() {
    if (!isW2 || root.dataset.state !== "reading" || !w2FullPassageText) return;
    const budget = computeCharBudget({
      viewportWidth: window.innerWidth || 390,
      viewportHeight: window.innerHeight || 844,
      fontScale: W2_TEXT_SCALES[w2TextScaleKey] || 1,
      lang,
    });
    w2SubPages = paginatePassage(w2FullPassageText, budget, lang);
    w2SubPageIndex = findPageForOffset(w2SubPages, w2ActiveCharOffset);
    updateW2SubPageDom();
  }
  function cycleW2TextScale() {
    if (!isW2) return;
    w2TextScaleKey = saveW2TextScale(nextW2TextScale(w2TextScaleKey));
    const scaleVal = W2_TEXT_SCALES[w2TextScaleKey] || 1;
    root.style.setProperty("--w2-font-scale", String(scaleVal));
    root.dataset.textScale = w2TextScaleKey;
    const sizeBtn = hud.querySelector(".w2-hud-textsize");
    if (sizeBtn) sizeBtn.dataset.scale = w2TextScaleKey;
    recomputeW2Pagination();
  }
  async function openW2History() {
    if (!isW2 || !graph || !run) return;
    stopW2Auto();
    voice.pause();
    openW2TranscriptDrawer({
      root,
      L,
      graph,
      run,
      speakerName,
      resolveNodeArt: (n) => illustration(n) || (n.stageCgId ? art(n.stageCgId) : null),
      lang,
    });
  }
  if (isW2) {
    let w2ResizeRaf = 0;
    const onW2Resize = () => {
      if (w2ResizeRaf) cancelAnimationFrame(w2ResizeRaf);
      w2ResizeRaf = requestAnimationFrame(() => {
        w2ResizeRaf = 0;
        recomputeW2Pagination();
      });
    };
    window.addEventListener("resize", onW2Resize, { signal });
    document.fonts?.ready?.then(() => {
      if (!signal.aborted) recomputeW2Pagination();
    }).catch(() => {});
  }
  let lastHudH = -1,
    lastReaderH = -1;
  function syncStageBounds() {
    const hh = Math.round(hud.offsetHeight);
    const rh = Math.round(reader.offsetHeight + (parseFloat(getComputedStyle(reader).marginBottom) || 0));
    if (hh > 0 && hh !== lastHudH) {
      lastHudH = hh;
      root.style.setProperty("--s03-hud-height", hh + "px");
    }
    if (rh > 0 && rh !== lastReaderH) {
      lastReaderH = rh;
      root.style.setProperty("--s03-reader-height", rh + "px");
    }
  }
  function syncReaderScrollCue() {
    const lineEl = reader.dataset.type !== "cg" && root.dataset.state === "reading"
      ? reader.querySelector(".s03-text")
      : null;
    const scroller = lineEl && getComputedStyle(lineEl).overflowY !== "visible" && lineEl.scrollHeight > lineEl.clientHeight + 3
      ? lineEl
      : reader;
    const scrollable = scroller.scrollHeight > scroller.clientHeight + 3;
    reader.dataset.scrollable = String(scrollable);
    reader.dataset.atBottom = String(!scrollable || scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 4);
  }
  reader.addEventListener("scroll", syncReaderScrollCue, { passive: true, signal });
  reader.addEventListener("scroll", (e) => {
    if (e.target !== reader) syncReaderScrollCue();
  }, { passive: true, capture: true, signal });
  const stageBounds = new ResizeObserver(() => {
    syncStageBounds();
    syncReaderScrollCue();
  });
  stageBounds.observe(hud);
  stageBounds.observe(reader);

  function dispose() {
    if (signal.aborted) return;
    stopW2Auto();
    w2ScrollCtrl?.destroy();
    lifetime.abort();
    stageBounds.disconnect();
    clearTimeout(toastTimer);
    modal?.close();
    snowFx?.remove();
    root.removeAttribute("data-mood");
    root.remove();
  }
  ctx.signal?.addEventListener("abort", dispose, { once: true });
  const exit = () => {
    const targetHub = "#/dreamlife/story/" + activeStoryId;
    const prev = ctx.prevHash || "";
    if ((prev === targetHub || prev === "#/" || prev === "#/dreamlife/library") && history.length > 1) {
      history.back();
      return;
    }
    ctx.navigate(targetHub);
  };

  function say(text, kind = "info") {
    root.style.setProperty("--s03-hud-height", hud.offsetHeight + "px");
    toast.textContent = text;
    toast.dataset.kind = kind;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.hidden = true), 3200);
  }
  function unavailable(detail) {
    const box = el("div", null, "s03-unavailable");
    box.append(
      el("h1", w2State?.localeOverlays?.[lang]?.meta?.title || w2State?.meta?.title?.[lang] || w2State?.meta?.title?.vi || pick(META.title, lang)),
      el("p", s03t(lang)("Story data unavailable")),
      ...(detail ? [el("small", detail)] : []),
      btn(s03t(lang)("Retry"), () => boot(), "s03-btn primary"),
      btn(s03t(lang)("Back"), () => ctx.navigate("#/dreamlife/library"), "s03-btn ghost"),
    );
    root.dataset.state = "unavailable";
    root.replaceChildren(box);
  }

  async function refreshView() {
    view = await store.read();
    run = s03Resume(graph, view?.s03?.runs?.[activeStoryId]) || null;
  }
  function preloadActiveMcPortraits(mcId) {
    if (!mcId || isW2) return;
    const urls = [
      assetUrl(manifest, mcId, null, "thumb"),
      art(mcId),
      art(mcId + "_resolve"),
      art(mcId + "_warm"),
      art(mcId + "_grief"),
    ].filter(Boolean);
    for (const u of new Set(urls)) {
      const pre = new Image();
      pre.decoding = "async";
      pre.src = u;
    }
  }

  async function boot() {
    try {
      if (!store?.s03) throw Object.assign(Error("store"), { code: "store" });
      const fastView = store.peek?.();
      view = fastView?.s03?.runs ? fastView : await store.s03Seed();
      if (signal.aborted) return;
      if (isW2) {
        ensureW2CatalogueCss();
        const savedCh = view?.s03?.runs?.[activeStoryId]?.chapter || 1;
        [w2State] = await Promise.all([
          loadW2StoryBundle(activeStoryId, savedCh, signal, lang),
          w2DossierReady,
        ]);
        if (signal.aborted) return;
        w2ReceiptMod?.captureIncomingFriendChallenge?.(window.location);
        graph = w2State.graph;
        manifest = w2State.manifest;
        applyStoryVisualIdentity(root, w2State.meta);
      } else {
        [graph, manifest] = await Promise.all([loadGraph(signal), loadManifest(signal)]);
        if (signal.aborted) return;
        manifest = storyArt(manifest, graph);
      }
      run = s03Resume(graph, view?.s03?.runs?.[activeStoryId]) || null;
      if (isW2 && run?.chapter) {
        graph = await ensureW2PackForChapter(w2State, run.chapter, signal);
        if (run.status === "completed" || run.decisions?.length) {
          const decChs = new Set();
          for (const d of run.decisions || []) {
            if (d?.chapter) decChs.add(Number(d.chapter));
            else if (typeof d?.nodeId === "string") {
              const m = /^ch(\d+)\./.exec(d.nodeId);
              if (m) decChs.add(Number(m[1]));
            }
          }
          for (const chNum of decChs) {
            if (chNum > 0) graph = await ensureW2PackForChapter(w2State, chNum, signal);
          }
        }
      }
      if (run?.mcId) preloadActiveMcPortraits(run.mcId);
      L = wrapL(await localize(lang, { vars: varsFor(run), flags: () => run?.flags }));
      if (signal.aborted) return;
      recasting = takeCasting(run);
      paint();
    } catch (e) {
      if (!signal.aborted) unavailable(e?.code === "contract" ? e.message : "");
    }
  }
  function varsFor(r, loc = L) {
    const mc = graph?.mcPresets.find((m) => m.id === r?.mcId);
    const activeLocLang = loc?.lang || lang;
    const fallback = isW2
      ? (activeLocLang === "vi" ? "Bạn" : activeLocLang === "id" ? "Kamu" : activeLocLang === "zh" ? "你" : "You")
      : (mc && loc?.has(mc.nameKey) ? loc.text(mc.nameKey) : s03t(lang)("You"));
    const name = r?.name || fallback;
    return { name, mcName: name, player: name, MC: name };
  }
  let relangTask = null,
    langSeq = 0,
    lastAdvanceTap = null;
  const sendSingleFlight = createS03CommandSingleFlight((g, act, val, meta) =>
    store.s03(g, act, val, meta),
  );
  async function send(action, value = {}) {
    if (relangTask) {
      try { await relangTask; } catch {}
    }
    if (busy) return { ok: false, error: "busy" };
    busy = true;
    root.dataset.busy = "true";
    try {
      const result = await sendSingleFlight(graph, action, value, run);
      if (signal.aborted) return result;
      if (result?.ok) {
        // The committed checkpoint already contains the next line. Avoid a
        // second read of the entire save journal on every tap. Re-read at
        // chapter boundaries, wallet/collection changes and other-tab edits.
        const next = result.checkpoint;
        if (action === "advance" && next?.status === "active" &&
            view.revision + 1 === result.revision && next.cgs.length === run.cgs.length) {
          run = next;
          const runs = { ...view.s03.runs, [activeStoryId]: run };
          view = { ...view, revision: result.revision, cursor: result.revision,
            balance: result.balance, s03: { ...view.s03, runs } };
        } else await refreshView();
        L.vars = varsFor(run);
      }
      return result;
    } finally {
      busy = false;
      delete root.dataset.busy;
    }
  }

  // Live language switch: text re-renders in place, progress is untouched.
  function relang(next) {
    next = s03Lang(next);
    if (next === lang || signal.aborted) return relangTask || Promise.resolve();
    voice.clear();
    lang = next;
    root.lang = htmlLang(lang);
    root.dataset.lang = lang;
    for (const opt of root.querySelectorAll("[data-lang-option]")) {
      opt.setAttribute("aria-pressed", String(opt.dataset.langOption === next));
    }
    if (!graph) return boot();
    const seq = ++langSeq;
    const task = (async () => {
      let nextL;
      try {
        if (isW2 && w2State) {
          await ensureW2LocaleOverlay(w2State, next, signal);
        }
        nextL = wrapL(await localize(next, { vars: {}, flags: () => run?.flags }));
      } catch {
        if (signal.aborted || seq !== langSeq) return;
        if (modal) {
          modal.close();
          modal = null;
        }
        unavailable();
        return;
      }
      if (signal.aborted || seq !== langSeq) return;
      nextL.vars = varsFor(run, nextL);
      L = nextL;
      // Status lines were written in the old language.
      toast.hidden = true;
      if (!(busy && (!run || recasting))) {
        const hadFocusName = document.activeElement?.id === "s03-name";
        const selStart = hadFocusName ? document.activeElement.selectionStart : null;
        const selEnd = hadFocusName ? document.activeElement.selectionEnd : null;
        paint({ keepModal: true });
        if (hadFocusName) {
          const nextInput = root.querySelector("#s03-name");
          if (nextInput) {
            nextInput.focus({ preventScroll: true });
            try {
              if (selStart !== null) nextInput.setSelectionRange(selStart, selEnd ?? selStart);
            } catch {}
          }
        }
      }
      modal?.relang(L);
      const header = modal?.dialog.querySelector(".s03-modal-head");
      if (header) header.replaceWith(modalHeader(s03Current(graph, run).gameplay.modalType));
      if (store?.s03 && run && run.lang !== next && !busy) {
        const previous = run;
        const saved = await store.s03(graph, "setLang", { lang: next });
        if (saved?.checkpoint && !signal.aborted && seq === langSeq && run === previous) {
          run = s03Resume(graph, saved.checkpoint);
          if (typeof saved.revision === "number" && view) {
            const runs = { ...view.s03?.runs, [activeStoryId]: run };
            view = { ...view, revision: saved.revision, cursor: saved.revision, balance: saved.balance ?? view.balance, s03: { ...view.s03, runs } };
          }
        }
      }
    })();
    relangTask = task.finally(() => {
      if (relangTask === task) relangTask = null;
    });
    return relangTask;
  }
  function chooseLang(l) {
    const changed = relang(l);
    // Persists through the app profile (localStorage). The router sees an
    // unchanged route and forwards the new language back here, not a remount.
    try { ctx.setLang?.(l); } catch {}
    return changed;
  }

  // ---------------- MC Starter Selection ----------------
  let selectedMc = null,
    typedName = "",
    preselectedInit = false;
  function selector() {
    const t = L.t;
    if (isW2) {
      stopW2Auto();
      w2ScrollCtrl?.destroy();
      setW2UiHidden(false);
      w2LastValidCg = null;
    }
    voice.clear();
    cine?.clear();
    root.dataset.state = "select";
    if (!preselectedInit && !run && !recasting && !selectedMc && graph?.mcPresets?.length) {
      preselectedInit = true;
      selectedMc = graph.mcPresets[0].id;
    }
    const box = el("section", null, "s03-select");
    box.setAttribute("aria-labelledby", "s03-select-title");
    const resolvedW2SelectTitle = isW2
      ? (w2State?.localeOverlays?.[lang]?.meta?.title ||
          (graph?.titleKey && L.has(graph.titleKey) ? L.text(graph.titleKey) : "") ||
          w2State?.meta?.title?.[lang] ||
          w2State?.meta?.title?.en ||
          w2State?.meta?.title?.vi ||
          t("Who wakes in the palace?"))
      : t("Who wakes in the palace?");
    const h = el("h1", resolvedW2SelectTitle);
    h.id = "s03-select-title";
    const w2LeadByLang = {
      vi: "Chọn hình tượng nhân vật chính (8 preset độc lập với dàn nhân vật đa tuyến).",
      en: "Choose your protagonist look (8 presets independent from the multi-route cast).",
      zh: "选择你的主角形象（8 款立绘预设，与多线剧情角色独立搭配）。",
      id: "Pilih tampilan protagonis Anda (8 preset independen dari jajaran tokoh lintas rute).",
    };
    const lead = el(
      "p",
      isW2 ? (w2LeadByLang[lang] || w2LeadByLang.en) : t("Choose your look. The six court figures keep their own routes."),
      "lead",
    );
    const groups = el("div", null, "s03-mc-groups");
    groups.setAttribute("role", "radiogroup");
    groups.setAttribute("aria-labelledby", "s03-select-title");
    const description = el("p", null, "s03-profile");
    description.setAttribute("aria-live", "polite");
    const compatNote = isW2 ? el("p", null, "s03-mc-compat") : null;
    if (compatNote) compatNote.setAttribute("aria-live", "polite");
    function syncMcCompat(id) {
      if (!compatNote) return;
      const ev = evaluateW2McCompatibility(activeStoryId, id, lang);
      compatNote.dataset.compatStatus = ev.status;
      compatNote.textContent = ev.note || "";
      compatNote.hidden = !ev.note;
    }
    const firstId = graph.mcPresets[0]?.id;
    const ch1Owned = Boolean(storySlot().opened?.includes(1));
    const aNow = s03Allowance(view || {}, zone(), Date.now());
    const needCoinsForCh1 = !ch1Owned && aNow.remaining <= 0;
    const canAffordCh1 = !needCoinsForCh1 || (view?.balance ?? 0) >= s03Economy.chapterCoins;
    function pickMc(id, bio, focusCard = false) {
      selectedMc = id;
      description.textContent = bio;
      syncMcCompat(id);
      for (const c of groups.querySelectorAll(".s03-mc")) {
        const active = c.dataset.mc === id;
        c.setAttribute("aria-checked", String(active));
        c.tabIndex = active ? 0 : -1;
        if (active && focusCard) c.focus({ preventScroll: false });
      }
      begin.disabled = !canAffordCh1;
      note.textContent = canAffordCh1 ? "" : t("Not enough coins.");
    }
    for (const gender of ["female", "male"]) {
      const fs = el("fieldset", null, "s03-mc-group");
      fs.dataset.gender = gender;
      fs.append(el("legend", t(gender === "female" ? "Female" : "Male")));
      const list = el("div", null, "s03-mc-list");
      for (const mc of graph.mcPresets.filter((m) => m.gender === gender)) {
        const label = L.has(mc.nameKey) ? L.text(mc.nameKey) : mc.id;
        const bio = mc.descKey && L.has(mc.descKey) ? L.text(mc.descKey) : "";
        if (selectedMc === mc.id) description.textContent = bio;
        const card = btn("", () => pickMc(mc.id, bio), "s03-mc");
        card.setAttribute("role", "radio");
        const isChecked = selectedMc === mc.id;
        card.setAttribute("aria-checked", String(isChecked));
        card.tabIndex = isChecked || (!selectedMc && mc.id === firstId) ? 0 : -1;
        card.dataset.mc = mc.id;
        card.dataset.bio = bio;
        const fig = el("span", null, "portrait");
        const rawSrc = assetUrl(manifest, mc.assetId, mc.src, "thumb");
        const harm = isW2 ? resolveW2McPortraitWithFallback(mc.assetId, rawSrc) : { url: rawSrc, fallbackUrl: rawSrc, harmonized: false };
        const src = harm.url;
        const mono = fallbackCard(label, gender);
        if (src) {
          const img = el("img");
          img.alt = "";
          img.src = src;
          img.onerror = () => {
            if (harm.harmonized && harm.fallbackUrl && img.src !== harm.fallbackUrl) {
              img.src = harm.fallbackUrl;
              return;
            }
            const full = mcArt(graph, manifest, mc);
            if (full && img.src !== full) { img.src = full; return; }
            img.remove();
            fig.dataset.fallback = "true";
            fig.append(mono, el("small", t("Portrait coming soon"), "soon"));
          };
          fig.append(img);
        } else {
          fig.dataset.fallback = "true";
          fig.append(mono, el("small", t("Portrait coming soon"), "soon"));
        }
        card.append(fig, el("strong", label));
        card.setAttribute("aria-label", label);
        list.append(card);
      }
      fs.append(list);
      groups.append(fs);
    }
    groups.addEventListener("keydown", (e) => {
      if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) return;
      const cards = [...groups.querySelectorAll(".s03-mc")];
      if (!cards.length) return;
      const curIdx = Math.max(0, cards.findIndex((c) => c === document.activeElement || c.dataset.mc === selectedMc));
      const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
      const nextCard = cards[(curIdx + step + cards.length) % cards.length];
      e.preventDefault();
      pickMc(nextCard.dataset.mc, nextCard.dataset.bio || "", true);
    });
    const nameLabel = el("label", null, "s03-name");
    const input = el("input");
    input.id = "s03-name";
    input.maxLength = 24;
    input.autocomplete = "off";
    input.value = typedName;
    input.oninput = () => (typedName = input.value);
    nameLabel.append(el("span", t("Your name (optional)")), input);
    const note = el("p", null, "note");
    note.setAttribute("role", "status");
    const beginLabel = needCoinsForCh1
      ? t("Unlock now for {n} coins", { n: s03Economy.chapterCoins })
      : t("Begin Chapter 1");
    const begin = btn(beginLabel, async () => {
      if (busy) return;
      if (relangTask) {
        begin.disabled = true;
        try { await relangTask; } catch {}
      }
      if (!selectedMc) {
        begin.disabled = false;
        note.textContent = t("Choose a look to begin.");
        return;
      }
      begin.disabled = true;
      preloadActiveMcPortraits(selectedMc);
      const payload = { mcId: selectedMc, name: typedName.trim(), lang };
      if (needCoinsForCh1) payload.useCoins = true;
      const result = await send(recasting ? "restart" : "begin", payload);
      if (!result?.ok) {
        begin.disabled = !selectedMc || !canAffordCh1;
        return failure(result);
      }
      recasting = false;
      audio.unlock();
      paint();
      if (result.opened === "coins") say(t("Receipt saved", { n: s03Economy.chapterCoins }));
    }, "s03-btn primary begin");
    begin.disabled = !selectedMc || busy || !canAffordCh1;
    if (!canAffordCh1) note.textContent = t("Not enough coins.");
    const backBtn = btn(t("Back"), () => {
      if (!recasting) return exit();
      recasting = false;
      paint();
    }, "s03-btn ghost s03-select-back");
    const dock = el("div", null, "s03-select-dock");
    dock.append(note, begin, backBtn);
    const dossierCallout = isW2
      ? w2DossierMod?.renderCanonicalDossierCard?.({
          storyId: activeStoryId,
          meta: w2State?.meta,
          manifest,
          lang,
          run,
          compact: true,
          localizedPremise: w2State?.localeOverlays?.[lang]?.meta?.premise || "",
        })
      : null;
    if (selectedMc) syncMcCompat(selectedMc);
    box.append(
      langSwitch(lang, chooseLang, t("Language")),
      h,
      lead,
      ...(dossierCallout ? [dossierCallout] : []),
      groups,
      description,
      ...(compatNote ? [compatNote] : []),
      nameLabel,
      allowanceLine(),
      ...(isW2 ? [] : [voiceSwitch(t)]),
      dock,
    );
    root.replaceChildren(box, toast);
  }
  function allowanceLine() {
    const a = s03Allowance(view || {}, zone(), Date.now());
    const p = el("p", L.t("Free chapters today: {n} of {m}", { n: a.remaining, m: a.limit }), "s03-allowance");
    p.dataset.remaining = String(a.remaining);
    return p;
  }

  // ---------------- Reader ----------------
  function memoryArt(id, thumb = false, gallery = false) {
    return memoryImage(manifest, id, thumb, run, gallery && view?.s03?.memoryCast);
  }
  const resolveAsset = (id, explicit, variant = "src") =>
    isW2 ? resolveW2AssetUrl(manifest, id, explicit, variant) : assetUrl(manifest, id, explicit, variant);
  function art(id, explicit) {
    if (id === "CG_S03_10" || id === "CG_S03_17") return memoryArt(id);
    if (isW2 && typeof id === "string" && id.includes("#q")) {
      const { base, quad } = parseW2ComicQuadrant(id);
      if (quad) {
        const resolved = resolveAsset(base, explicit);
        return resolved ? (resolved.includes("#") ? resolved : `${resolved}#${quad}`) : resolved;
      }
    }
    return resolveAsset(id, explicit);
  }
  const hasW2Asset = (aid) => Boolean(aid && manifest?.assets?.[aid]?.src);
  function resolveActiveW2McStem(expr = "neutral", chapterNum = null) {
    if (!isW2 || !run?.mcId) return null;
    return resolveW2McAssetId({
      storyId: activeStoryId,
      mcId: run.mcId,
      expr,
      chapter: chapterNum ?? run.chapter ?? 1,
      ending: run.flags?.ENDING ?? null,
      hasAsset: hasW2Asset,
    });
  }
  function spriteFor(id, expr = "neutral") {
    if (playerSpeakers.has(id)) {
      if (isW2 && run?.mcId) {
        const w2Stem = resolveActiveW2McStem(expr);
        if (w2Stem) {
          const hit = art(w2Stem);
          if (hit) return hit;
        }
      }
      const preset = graph.mcPresets.find((m) => m.id === run.mcId);
      return preset ? mcArt(graph, manifest, preset) : null;
    }
    if (id === "duke_of_zhenguo") return art("duke_of_zhenguo_" + expr) || art("duke_of_zhenguo_neutral");
    const npc = graph.cast.find((c) => c.id === id);
    if (!npc) return art(id + "_" + expr) || art(id + "_neutral") || null;
    const ex = npc.expressions;
    if (ex && !Array.isArray(ex) && typeof ex === "object" && ex[expr])
      return art(ex[expr], /\.(webp|png|jpg)$/i.test(ex[expr]) ? ex[expr] : undefined);
    return (
      art(npc.id + "_" + expr) ||
      art(npc.id + "_neutral") ||
      art((npc.spriteBase || npc.id) + "_" + expr) ||
      art(npc.spriteBase)
    );
  }
  function chapterHeading(cur) {
    const t = L.t;
    const ending = graph.endingRoutes?.find((e) => e.id === run.flags.ENDING && e.chapter === run.chapter);
    const chapterTitle = ending ? L.text(ending.titleKey) : cur?.chapter?.titleKey ? L.text(cur.chapter.titleKey) : "";
    const label = t("Chapter", { n: run.chapter });
    const same = chapterTitle.replace(/\s/g, "") === label.replace(/\s/g, "");
    return {
      label,
      detail: chapterTitle && !same ? chapterTitle : "",
      full: label + (chapterTitle && !same ? " · " + chapterTitle : ""),
    };
  }
  function hudBar(cur) {
    const t = L.t;
    hud.replaceChildren();
    const heading = chapterHeading(cur);
    const backBtn = toolButton(t("Back"), exit, "s03-hud-back", "M15 18L9 12L15 6");
    const title = el("h1", heading.label, "s03-title");
    title.id = "s03-chapter";
    title.title = heading.full;
    if (heading.detail) title.dataset.chapterTitle = heading.detail;
    let w2BeatPill = null;
    if (isW2) {
      const prog = computeW2ChapterProgress(cur);
      if (prog) {
        w2BeatPill = el("span", `${prog.beat}/${prog.total}`, "w2-beat-progress amount");
        w2BeatPill.dataset.beat = String(prog.beat);
        w2BeatPill.dataset.total = String(prog.total);
        w2BeatPill.dataset.upcomingChoice = String(prog.upcomingChoice);
        w2BeatPill.title = `${heading.label} · ${prog.beat}/${prog.total}`;
      }
    }
    const coins = el("span", null, "s03-coins amount");
    coins.dataset.balance = String(view?.balance ?? 0);
    if (isW2) {
      coins.append(
        imperialIcon("coin"),
        el("span", t("Balance {n}", { n: view?.balance ?? 0 }), "s03-coins-text"),
        el("span", String(view?.balance ?? 0), "s03-coins-short"),
      );
    } else {
      coins.append(imperialIcon("coin"), el("span", t("Balance {n}", { n: view?.balance ?? 0 }), "s03-coins-text"));
    }
    const tools = el("nav", null, "s03-tools");
    tools.setAttribute("aria-label", t("Menu"));
    if (isW2) {
      const copy = w2ReaderCopy(lang);
      const sizeBtn = btn("Aa", cycleW2TextScale, "s03-btn ghost w2-hud-btn w2-hud-textsize");
      sizeBtn.title = copy("textSize");
      sizeBtn.setAttribute("aria-label", copy("textSize"));
      sizeBtn.dataset.scale = w2TextScaleKey;
      const histBtn = toolButton(
        copy("history"),
        openW2History,
        "w2-hud-btn w2-hud-history",
        ["M12 8v4l3 2", "M3.5 12a8.5 8.5 0 1 0 2.5-6L3 9", "M3 4v5h5"],
      );
      const hideBtn = toolButton(
        copy("hideUi"),
        () => setW2UiHidden(!w2UiHidden),
        "w2-hud-btn w2-hud-hide",
        ["M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z", "M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z"],
      );
      hideBtn.setAttribute("aria-pressed", String(w2UiHidden));
      if (w2UiRestoreBtn) {
        w2UiRestoreBtn.setAttribute("aria-label", copy("showUi"));
        const rSpan = w2UiRestoreBtn.querySelector("span");
        if (rSpan) rSpan.textContent = copy("showUi");
      }
      const modeSwitch = buildW2ModeSwitcher({
        currentMode: w2ReaderMode,
        lang,
        onSelect: setW2ReaderMode,
        compact: true,
      });
      tools.append(
        modeSwitch,
        sizeBtn,
        histBtn,
        hideBtn,
        muteButton(L, audio, true),
        toolButton(t("Menu"), openPause, "pause s03-menu-btn", ["M4 7H20", "M4 12H20", "M4 17H20"]),
      );
    } else {
      tools.append(
        muteButton(L, audio, true),
        toolButton(t("Menu"), openPause, "pause s03-menu-btn", ["M4 7H20", "M4 12H20", "M4 17H20"]),
      );
    }
    hud.append(backBtn, title, ...(w2BeatPill ? [w2BeatPill] : []), coins, tools);
  }
  function actorFor(id) {
    return id === "partner" ? s03Partner(run) : id;
  }
  function speakerName(node) {
    const id = actorFor(node.speakerId);
    if (id === "both") return ["xiao_jingxuan","huo_xiao"].map(k => L.name(k, graph)).join(" & ");
    if (!id || id === "narrator" || id === "narration") return null;
    if (playerSpeakers.has(id)) return L.vars.name;
    return L.name(id, graph);
  }
  let lastNodeId = null,
    lastSnow = null;
  function illustration(node) {
    if (node.fullScene) {
      if (!isW2 && node.bgId === "BG_S03_17" && run?.mcId?.startsWith("MC_M")) {
        return art("VAULT_S03_15_altar") || resolveAsset(node.bgId, null, "sceneSrc");
      }
      return resolveAsset(node.bgId, null, "sceneSrc");
    }
    return art(node.cgId);
  }
  function camera(node) {
    if (!isW2 && node.speakerId === "both") {
      if (node.nodeId === "ch33.s04.n006") {
        return { actor: "mc", shot: "medium", expression: "warm", flank: ["xiao_jingxuan", "huo_xiao"], pose: "toast" };
      }
      return { shot: "wide", expression: "controlled_anger", flank: ["xiao_jingxuan", "huo_xiao"], pose: "reach" };
    }
    const dirOverride = !isW2 ? DIRECTOR_CUES[node.nodeId] : null;
    if (dirOverride?.prop) {
      return { ...(node.stageCue || {}), prop: dirOverride.prop, shot: dirOverride.shot || "insert", pose: dirOverride.pose || "reveal" };
    }
    const cue = isW2 ? node.stageCue : (node.stageCue || storyShots[node.nodeId] || portraitBeat(node));
    if (cue || (!isW2 && node.chapter === 1)) return cue;
    const last = run.decisions.at(-1);
    const offer = last && s03Lookup(graph).nodes.get(last.nodeId)?.node.choices.find(c => c.id === last.choiceId);
    if (offer?.outcomeNodeIds?.[0] === node.nodeId && node.speakerId)
      return { shot:"reaction", pose:node.spriteExpression === "vulnerable" ? "lower" : "reach" };
    if (node.type === "thought") return { shot:"close", pose:"inhale" };
    if (node.type === "choice") return { actor:"mc", shot:"medium", pose:"inhale" };
    if (node.spriteExpression === "shocked" || node.spriteExpression === "angry")
      return { shot:"close", pose:"reach" };
    if (node.spriteExpression === "warm") return { shot:"medium", pose:"inhale" };
  }
  function stageSubject(node) {
    const cue = camera(node);
    const actor = actorFor(cue?.actor || node.speakerId);
    const expr = (!isW2 && NODE_EXPRESSION_CUES[node.nodeId]) || cue?.expression || node.spriteExpression || "neutral";
    const isMc = playerSpeakers.has(actor);
    const outfit = !cue?.prop && (
      isW2
        ? (isMc ? resolveActiveW2McStem(expr, node.chapter) : null)
        : isMc
          ? (resolveMcExpressionAsset(run.mcId, expr, node.chapter, run.flags.ENDING, node.type) ||
             wardrobe(node, "mc", run.mcId, run.flags.ENDING, expr))
          : wardrobe(node, actor, run.mcId, run.flags.ENDING, expr)
    );
    const standard = spriteFor(actor, expr);
    const src = cue?.prop ? art(cue.prop) : (outfit && art(outfit)) || standard;
    const shot = cue?.shot || (isMc ? "close" : "medium");
    const fallback = outfit ? standard : expr !== "neutral" ? spriteFor(actor) : null;
    return { src, shot: src ? shot : "wide", pose: cue?.pose, fallback, actor: src ? actor : "" };
  }
  function stageFor(cur, fresh) {
    const node = cur.node;
    const featured = node.cgId || node.stageCgId || node.gameplay?.cgId;
    const fullArt = illustration(node) || art(featured);
    const effectiveBgId = (!isW2 && DIRECTOR_CUES[node.nodeId]?.bgId) || node.bgId || cur.scene.defaultBgId;
    const bg = fullArt || art(effectiveBgId);
    const still = reduced();
    stage.dataset.still = String(still);
    const wasCg = bgLayer.dataset.hasCg === "true";
    const isCg = Boolean(fullArt);
    bgLayer.dataset.hasCg = String(isCg);
    const bgEl = crossfade(bgLayer, bg, {
      reduced: still, instant: wasCg !== isCg, fallback: fullArt ? art(effectiveBgId) : art("BG_S03_01"),
    });
    bgEl.dataset.bgId = effectiveBgId || "";
    bgEl.dataset.stageCg = featured || "";
    const rawSubject = fullArt ? { src: null, shot: "wide" } : stageSubject(node);
    const cue = camera(node);
    const compWardrobe = isW2
      ? (nd, actor, preset, ending, emotion) =>
          actor === "mc"
            ? resolveW2McAssetId({
                storyId: activeStoryId,
                mcId: preset,
                expr: emotion || nd?.spriteExpression || "neutral",
                chapter: nd?.chapter || run?.chapter || 1,
                ending,
                hasAsset: hasW2Asset,
              })
            : null
      : wardrobe;
    const compMcEmotions = isW2 ? {} : mcEmotions;
    const comp = resolveComposition({
      cur,
      graph,
      run,
      cue,
      fullArt,
      subject: rawSubject,
      actorFor,
      wardrobe: compWardrobe,
      spriteFor,
      art,
      playerSpeakers,
      mcEmotions: compMcEmotions,
      s03Test,
    });
    stage.dataset.shot = comp.shot;
    stage.dataset.composition = comp.composition;
    stage.dataset.insertSurface = comp.insertSurface;
    stage.dataset.focusSide = comp.focusSide;
    stage.dataset.look = comp.look;
    stage.dataset.bondTier = comp.bondTier || "";
    stage.dataset.bgPan = comp.bgPan || "";
    stage.dataset.bgArrival = String(Boolean(fresh && comp.bgArrival));
    stage.dataset.group = comp.flankMode ? (comp.main.src ? "three" : "two") : "";
    const mainActorGroup = comp.main.src ? (comp.main.actor || (comp.main.isProp ? "prop" : "actor")) : "";
    const cutMain = spriteLayer.dataset.actorGroup !== mainActorGroup;
    spriteLayer.dataset.actorGroup = mainActorGroup;
    const sp = crossfade(spriteLayer, comp.main.src, { reduced: still, fallback: comp.main.fallback, instant: cutMain || isW2 });
    sp.dataset.speaker = actorFor(node.speakerId) || "";
    sp.dataset.shot = comp.shot;
    sp.dataset.pose = comp.main.pose || "";
    sp.dataset.focus = comp.composition === "dialogue-two"
      ? (comp.focusSide === "right" ? "active" : "listening")
      : "";
    applyLayerCalibration(sp, comp.main.src, comp.main.isProp);
    const captionKey = cue?.captionKey || comp.autoCaptionKey || "";
    place.textContent = captionKey && L.has(captionKey) ? L.text(captionKey) : "";
    const needEnsemble = comp.flankMode || Boolean(comp.wings[0] || comp.wings[1]);
    let activeWingLayer = null;
    if (needEnsemble || ensemble.dataset.active === "true") {
      ensemble.dataset.active = String(needEnsemble);
      for (const [i, host] of wings.entries()) {
        const w = comp.wings[i];
        const wingGroup = w?.src ? (w.actor || (w.isProp ? "prop" : "wing")) : "";
        const cutWing = host.dataset.actorGroup !== wingGroup;
        host.dataset.actorGroup = wingGroup;
        const wl = crossfade(host, w ? w.src : null, {
          reduced: still, fallback: w ? w.fallback : null, instant: cutWing || isW2,
        });
        wl.dataset.focus = comp.composition === "dialogue-two" && i === 0
          ? (comp.focusSide === "left" ? "active" : "listening")
          : (w?.role || "");
        wl.dataset.pose = w?.pose || "";
        applyLayerCalibration(wl, w ? w.src : null, Boolean(w?.isProp));
        if (i === 0 && wl.dataset.focus === "active") activeWingLayer = wl;
      }
    }
    if (fresh && !still) {
      const targetLayer = comp.composition === "dialogue-two"
        ? (comp.focusSide === "left" ? activeWingLayer : sp)
        : (comp.main.src ? sp : null);
      const activePose = targetLayer?.dataset.pose || "";
      const isReactionBeat = comp.shot === "reaction";
      const gazeDir = comp.composition === "dialogue-two" ? (comp.focusSide === "left" ? 3 : -3) : 0;
      if (targetLayer?.animate) {
        const frames = activePose === "reach"
          ? [
              { transform: `translate3d(${-gazeDir * 1.4}px, 6px, 0) scale(0.985)` },
              { transform: `translate3d(${gazeDir}px, -3px, 0) scale(1.014)`, offset: 0.58 },
              { transform: "translate3d(0, 0, 0) scale(1)" },
            ]
          : activePose === "lower"
            ? [
                { transform: "translate3d(0, -2px, 0)" },
                { transform: `translate3d(${-gazeDir * 0.8}px, 5px, 0)`, offset: 0.65 },
                { transform: "translate3d(0, 0, 0)" },
              ]
            : activePose === "reveal" || activePose === "omen"
              ? [
                  { transform: "translate3d(0, 8px, 0) scale(0.965)" },
                  { transform: "translate3d(0, 0, 0) scale(1)" },
                ]
              : [
                  { transform: `translate3d(${gazeDir * 0.6}px, 4px, 0)` },
                  { transform: "translate3d(0, 0, 0)" },
                ];
        targetLayer.animate(frames, {
          delay: isReactionBeat ? 55 : 0,
          duration: activePose === "reveal" || activePose === "omen" ? 480 : isReactionBeat ? 410 : 340,
          easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
          fill: "backwards",
        });
      }
    }
    const bgWeather = isW2 ? graph?.assetsMeta?.bgs?.[effectiveBgId]?.weather : null;
    const winter = isW2
      ? false
      : ["BG_S03_09", "BG_S03_30", "BG_S03_47"].includes(effectiveBgId) || bgWeather === "embers" ? "embers" :
        effectiveBgId === "BG_S03_37" || bgWeather === "petals" ? "plum" : effectiveBgId === "BG_S03_pear" ? "pear" :
        effectiveBgId === "BG_S03_46" ? true :
        cue?.snow ?? (bgWeather === "snow" || !!cur.scene.winterExterior);
    if (winter !== lastSnow) {
      snowFx?.remove();
      snowFx = winter ? snow(stage, { reduced, embers: winter === "embers", petals: winter === "pear" || winter === "plum" ? winter : null }) : null;
      lastSnow = winter;
    }
    root.dataset.winter = String(winter);
    cine.update({ node, run, lang });
    if (isW2 && w2Perf) {
      if (run.status === "completed") {
        w2Perf.clear();
      } else {
        w2Perf.update({
          storyId: activeStoryId,
          node,
          comp,
          bgId: effectiveBgId,
          bgMeta: graph?.assetsMeta?.bgs?.[effectiveBgId] || null,
          w2Tab: w2State?.meta?.tabNum,
          fresh,
        });
      }
    }
    const curBgId = effectiveBgId;
    audio.scene(node.bgmId, fresh ? node.sfxId : null, node.nodeId, {
      bgId: curBgId,
      bgMeta: isW2 ? graph?.assetsMeta?.bgs?.[curBgId] : null,
      w2Tab: isW2 ? w2State?.meta?.tabNum : null,
      w2Theme: isW2 ? w2State?.meta?.theme : null,
      isW2,
      fresh,
    });
    root.dataset.mood = audio.mood;
    root.dataset.effect = node.sfxId ? effectFor(node.sfxId) : "";
    if (fresh && isDramatic(node.sfxId)) {
      shake(root, { reduced: reduced() });
      flash(stage, { reduced: reduced() });
    }
    // Warm the cache for whatever can come next.
    const map = s03Lookup(graph).nodes;
    if (isW2) {
      preloadW2Panels(
        {
          graph,
          run,
          curNode: node,
          lookupMap: map,
          resolveNodeArt: (n, sc) =>
            illustration(n) || (n.stageCgId ? art(n.stageCgId) : null) || art(n.bgId || sc?.defaultBgId),
          s03Test,
        },
        preload,
      );
      return;
    }
    const next = [node.nextNodeId, ...(node.choices || []).flatMap((c) => [c.nextNodeId, ...(c.outcomeNodeIds || [])])];
    const hit = map.get(node.nodeId);
    const after = hit?.scene.nodes[hit.i + 1];
    if (after) next.push(after.nodeId);
    const nextHits = next
      .map((id) => map.get(id))
      .filter((h) => h?.node && (!h.node.cgId || run.cgs.includes(h.node.cgId)) && s03Test(h.node.conditions, run));
    if (!isW2) voice.prefetch(nextHits.map((h) => voiceFile(lang, h.node, run)).filter(Boolean));
    preload(
      nextHits
        .flatMap((h) => {
          const n = h.node;
          const nextFull = illustration(n);
          const nextSub = nextFull ? { src: null, shot: "wide" } : stageSubject(n);
          const nextComp = resolveComposition({
            cur: { node: n, scene: h.scene, chapter: h.chapter },
            graph,
            run,
            cue: camera(n),
            fullArt: nextFull,
            subject: nextSub,
            actorFor,
            wardrobe: compWardrobe,
            spriteFor,
            art,
            playerSpeakers,
            mcEmotions: compMcEmotions,
            s03Test,
          });
          return [
            art((!isW2 && DIRECTOR_CUES[n.nodeId]?.bgId) || n.bgId || h.scene.defaultBgId),
            nextFull,
            nextComp.main.src,
            nextComp.wings[0]?.src,
            nextComp.wings[1]?.src,
            art(n.gameplay?.mapId),
            art(n.gameplay?.cgId),
            resolveAsset(n.gameplay?.bgId, null, "hotspotSrc"),
          ];
        }),
    );
  }
  function reading(cur) {
    const t = L.t;
    const node = cur.node;
    reader.replaceChildren();
    reader.scrollTop = 0;
    const who = speakerName(node);
    reader.dataset.type = node.type;
    const speaker = el("h2", who || t("Narration"), "s03-speaker");
    speaker.id = "s03-speaker";
    const playerSpeaking = playerSpeakers.has(node.speakerId);
    speaker.dataset.kind = playerSpeaking ? "player" : who ? "npc" : "narration";
    const source = isW2 ? null : voiceFile(lang, node, run);
    if (source) {
      const replay = toolButton(t("Replay voice"), () => { voice.replay(); cine.replay(); }, "s03-replay",
        "M3 10H6L11 6V18L6 14H3ZM15 8Q19 12 15 16M18 5Q25 12 18 19");
      replay.querySelector("span").textContent = "AI";
      replay.disabled = !voice.enabled || sound.muted;
      replay.dataset.playing = String(root.dataset.voice === "talking");
      speaker.append(replay);
    }
    voice.cue(source);
    const line = node.variant && run.flags[node.variant.flag] ? node.variant.textKey : node.textKey;
    const text = el("p", L.text(line), "s03-text");
    // Reveal narrative consequences after commitment, never in button text.
    // If the player already inspected this exact free path, show it only once.
    const decision = run.decisions.at(-1);
    if (decision && node.type !== "cg") {
      const map = s03Lookup(graph).nodes;
      const offer = map.get(decision.nodeId)?.node.choices.find((c) => c.id === decision.choiceId);
      if (offer?.resultKey && offer.outcomeNodeIds.find((id) => {
        const beat = map.get(id)?.node;
        return beat && !beat.cgId && s03Test(beat.conditions, run);
      }) === node.nodeId) {
        const gp = cur.scene.nodes.find((n) => n.gameplay)?.gameplay;
        const previewed = gp?.items.find((item) => item.detailKey === offer.resultKey);
        if (!previewed || !run.gameplay[gp.id]?.picks.includes(previewed.id))
          reader.append(el("p", L.text(offer.resultKey), "s03-bonus"));
      }
    }
    text.id = "s03-line";
    // Keep the whole line in its original order. Long performance notes can
    // be unfolded while the spoken words stay visible on a small screen.
    if (node.type === "dialogue") {
      const parts = isW2
        ? text.textContent.split(/^(\s*[（(][^（）()]{6,}[）)])/u)
        : text.textContent.split(/([（(][^（）()]+[）)])/u);
      const directions = [];
      if (parts.length > 1) {
        text.replaceChildren(...parts.map((part, i) => {
          if (!(i % 2)) return part;
          const action = el("span", part.trim(), "s03-direction");
          directions.push(action);
          return action;
        }));
      }
      if (source && voice.enabled && !sound.muted && parts.filter((_, i) => i % 2).join("").length > 65) {
        const notes = btn("", () => setExpanded(directions[0].hidden), "s03-notes");
        function setExpanded(open) {
          for (const action of directions) action.hidden = !open;
          notes.setAttribute("aria-expanded", String(open));
          notes.textContent = t(open ? "Dialogue only" : "Full scene");
          text.scrollTop = 0;
        }
        setExpanded(false);
        notes.setAttribute("aria-controls", text.id);
        text.append(notes);
      }
    }
    if (playerSpeaking) {
      const expression = (!isW2 && NODE_EXPRESSION_CUES[node.nodeId]) || (isW2 ? node.spriteExpression : camera(node)?.expression || node.spriteExpression || mcEmotions[node.nodeId]) || "neutral";
      const mcStem = isW2
        ? (resolveActiveW2McStem(expression, node.chapter) || `${run.mcId}_${expression}`)
        : (resolveMcExpressionAsset(run.mcId, expression, node.chapter, run.flags.ENDING, node.type) ||
           wardrobe(node, "mc", run.mcId, run.flags.ENDING, expression));
      const targetRaw = art(mcStem) || spriteFor(node.speakerId);
      const cachedRaw = (!isW2 && assetUrl(manifest, run.mcId, null, "thumb")) || spriteFor(node.speakerId);
      const harmTarget = isW2 ? resolveW2McPortraitWithFallback(mcStem || run.mcId, targetRaw) : { url: targetRaw, fallbackUrl: targetRaw, harmonized: false };
      const harmInitial = isW2 ? resolveW2McPortraitWithFallback(run.mcId, cachedRaw || targetRaw) : { url: cachedRaw || targetRaw, fallbackUrl: cachedRaw || targetRaw, harmonized: false };
      const targetSrc = harmTarget.url;
      const cachedThumb = cachedRaw;
      const initialSrc = harmInitial.url;
      if (initialSrc) {
        const ring = el("span", null, "s03-avatar-ring");
        const isPortraitCrop = Boolean(cachedThumb && initialSrc === cachedThumb && !isW2);
        ring.dataset.crop = isPortraitCrop ? "portrait" : "cutout";
        const portrait = el("img", null, "avatar");
        portrait.src = initialSrc;
        portrait.alt = "";
        portrait.onerror = () => {
          if (harmInitial.harmonized && harmInitial.fallbackUrl && portrait.src !== harmInitial.fallbackUrl) {
            portrait.src = harmInitial.fallbackUrl;
            return;
          }
          const full = cachedThumb || spriteFor(node.speakerId);
          if (full && portrait.src !== full) {
            ring.dataset.crop = (!isW2 && full === cachedThumb) ? "portrait" : "cutout";
            portrait.src = full;
            return;
          }
          ring.remove();
        };
        if (targetSrc && targetSrc !== initialSrc) {
          const hi = new Image();
          hi.decoding = "async";
          hi.src = targetSrc;
          hi.decode().then(() => {
            if (portrait.isConnected) {
              ring.dataset.crop = "cutout";
              portrait.src = targetSrc;
            }
          }).catch(() => {});
        }
        ring.append(portrait);
        speaker.prepend(ring);
      }
    }
    const ownCgId = node.cgId || (isW2 ? node.stageCgId : null);
    const ownCgSource = illustration(node) || (isW2 && node.stageCgId ? art(node.stageCgId) : null);
    let cgIdEffective = ownCgId;
    let cgSource = ownCgSource;
    if (isW2) {
      if (ownCgSource) {
        const pId = parseW2ComicQuadrant(ownCgId || "");
        const pSrc = parseW2ComicQuadrant(ownCgSource);
        const q = pSrc.quad || pId.quad || null;
        w2LastValidCg = {
          id: ownCgId || node.bgId || "panel",
          src: ownCgSource,
          quad: q,
          sheetSrc: q ? pSrc.base : ownCgSource,
          chapter: run.chapter,
        };
      } else if (w2LastValidCg && w2LastValidCg.chapter === run.chapter) {
        cgIdEffective = w2LastValidCg.id;
        cgSource = w2LastValidCg.src;
      }
    }
    const isW2ReadingFlow = isW2 && !cur.gameplay && !cur.choices.length && !node.crossroads;
    const textHost = isW2ReadingFlow ? el("div", null, "w2-reader-body") : reader;
    if (isW2ReadingFlow) {
      w2CurrentNodeRef = node;
      w2FullPassageText = L.text(line);
      const budget = computeCharBudget({
        viewportWidth: window.innerWidth || 390,
        viewportHeight: window.innerHeight || 844,
        fontScale: W2_TEXT_SCALES[w2TextScaleKey] || 1,
        lang,
      });
      w2SubPages = paginatePassage(w2FullPassageText, budget, lang);
      w2SubPageIndex = findPageForOffset(w2SubPages, w2ActiveCharOffset);
      renderW2PageTextInto(text, node, w2SubPages[w2SubPageIndex]?.text ?? w2FullPassageText);
    }
    if (playerSpeaking || (isW2 && cgSource && who) || (!cgSource && !cur.choices.length && !cur.gameplay)) textHost.append(speaker);
    // The opening slates are visual, so include the place in the spoken text alternative.
    if (node.stageCue?.captionKey) speaker.setAttribute("aria-label", L.text(node.stageCue.captionKey));
    if (node.stageCue?.look && ["Jade","Teacups","WinterAir","SpringAir","Promise","DistantBell"].includes(node.sfxId))
      speaker.append(el("small", t(node.sfxId), "s03-caption"));
    // Anchor the immediate relationship change to the speaking character. It
    // remains readable through a reload and never covers the reaction shot.
    let renderedResponseChip = false;
    if (camera(node)?.shot === "reaction" && decision && who) {
      const choice = s03Lookup(graph).nodes.get(decision.nodeId)?.node.choices.find(c => c.id === decision.choiceId);
      const firstResponse = choice?.outcomeNodeIds.find(id => {
        const response = s03Lookup(graph).nodes.get(id)?.node;
        return response?.speakerId === node.speakerId && s03Test(response.conditions, run);
      });
      const changes = firstResponse === node.nodeId && (choice.relDeltas?.[actorFor(node.speakerId)] || choice.relDeltas?.[node.speakerId]);
      if (changes) {
        const response = el("output", null, "s03-response");
        for (const [axis, amount] of Object.entries(changes))
          response.append(el("span", t(axis) + " " + (amount > 0 ? "+" : "") + amount));
        textHost.append(response);
        renderedResponseChip = true;
      }
    }
    // W2 Consequence Visibility: surface stat & bond deltas on the first visible outcome beat
    // even when W2 chapters omit camera.shot === "reaction".
    if (isW2 && decision && !renderedResponseChip && !cur.choices.length) {
      const map = s03Lookup(graph).nodes;
      const offer = map.get(decision.nodeId)?.node.choices?.find((c) => c.id === decision.choiceId);
      if (offer) {
        const firstVisibleOutcome = (offer.outcomeNodeIds || []).find((id) => {
          const beat = map.get(id)?.node;
          return beat && s03Test(beat.conditions, run);
        });
        const isFirstOutcome =
          firstVisibleOutcome === node.nodeId ||
          (!firstVisibleOutcome && offer.nextNodeId === node.nodeId);
        if (isFirstOutcome) {
          const chips = [];
          for (const [k, v] of Object.entries(offer.statDeltas || {})) {
            if (!v) continue;
            const lbl = L.statLabel ? L.statLabel(k) : (graph?.statLabels?.[k] || t(k));
            chips.push(`${lbl} ${v > 0 ? "+" : ""}${v}`);
          }
          for (const [npc, axes] of Object.entries(offer.relDeltas || {})) {
            for (const [axis, v] of Object.entries(axes || {})) {
              if (!v) continue;
              chips.push(`${L.name(npc, graph)} · ${t(axis)} ${v > 0 ? "+" : ""}${v}`);
            }
          }
          if (chips.length) {
            const response = el("output", null, "s03-response w2-consequence-chip");
            for (const labelText of chips.slice(0, 4)) {
              response.append(el("span", labelText));
            }
            textHost.append(response);
          }
        }
      }
    }
    textHost.append(text);
    if (isW2ReadingFlow) reader.append(textHost);
    if (cgSource || isW2) {
      // The art occupies the stage; only its caption and control live in the reader.
      if (node.fullScene || (isW2 && (cgIdEffective || cgSource))) reader.dataset.type = cur.choices.length ? "choice" : "cg";
      const parsedIdQuad = isW2 ? parseW2ComicQuadrant(cgIdEffective || "") : { base: cgIdEffective || "", quad: null };
      const parsedSrcQuad = isW2 && cgSource ? parseW2ComicQuadrant(cgSource) : { base: cgSource || "", quad: null };
      const quad = isW2 ? (parsedSrcQuad.quad || parsedIdQuad.quad) : null;
      const sheetSrc = quad ? parsedSrcQuad.base : cgSource;
      const existingCg = isW2 ? root.querySelector(":scope > .s03-cg") : null;
      const reuseSameSheet = Boolean(
        isW2 &&
        existingCg &&
        sheetSrc &&
        quad &&
        existingCg.dataset.cgSheet === sheetSrc &&
        existingCg.dataset.fallback !== "true",
      );
      const reuseCg = Boolean(
        existingCg &&
        sheetSrc &&
        cgIdEffective &&
        !quad &&
        existingCg.dataset.cg === cgIdEffective &&
        existingCg.dataset.fallback !== "true",
      );
      if (reuseSameSheet) {
        existingCg.dataset.cg = cgIdEffective;
        existingCg.dataset.quad = quad;
        const existingImg = existingCg.querySelector("img");
        if (existingImg) existingImg.alt = L.text(node.textKey);
      } else if (reuseCg) {
        const existingImg = existingCg.querySelector("img");
        if (existingImg) existingImg.alt = L.text(node.textKey);
      } else {
        existingCg?.remove();
        const cg = btn(
          "",
          () => {
            if (isW2) {
              if (w2UiHidden) {
                setW2UiHidden(false);
                return;
              }
              if (canAct() && root.dataset.state === "reading") advance();
              return;
            }
            zoomArt(root, L, () => img.src, cgIdEffective || node.bgId);
          },
          "s03-cg",
        );
        if (node.fullScene) cg.dataset.scene = node.bgId;
        else if (cgIdEffective) cg.dataset.cg = cgIdEffective;
        if (quad) {
          cg.dataset.quad = quad;
          cg.dataset.cgSheet = sheetSrc;
        }
        cg.setAttribute("aria-label", isW2 ? t("Continue") : t("Zoom"));
        let img = null;
        if (sheetSrc) {
          img = el("img");
          img.onerror = () => {
            if (isW2) {
              if (w2LastValidCg && w2LastValidCg.sheetSrc && w2LastValidCg.sheetSrc !== sheetSrc) {
                const prevSheet = w2LastValidCg.sheetSrc;
                img.onerror = () => {
                  img.remove();
                  cg.dataset.fallback = "true";
                };
                img.src = prevSheet;
                return;
              }
              img.remove();
              cg.dataset.fallback = "true";
              return;
            }
            const fallback = node.cgId && memoryArt(parsedIdQuad.base || node.cgId, true);
            img.onerror = () => { if (cg.isConnected) { cg.remove(); root.dataset.cg = "false"; } };
            if (fallback && fallback !== sheetSrc) img.src = fallback;
            else img.onerror();
          };
          img.src = sheetSrc;
          img.alt = L.text(node.textKey);
          if (quad) {
            const viewport = el("span", null, "w2-quad-viewport");
            viewport.append(img);
            cg.append(viewport);
          } else {
            cg.append(img);
          }
          if (isW2) {
            const copy = w2ReaderCopy(lang);
            const zoomBtn = btn("", (e) => {
              e.stopPropagation();
              if (w2UiHidden) {
                setW2UiHidden(false);
                return;
              }
              zoomArt(root, L, () => img.src, cgIdEffective || node.bgId || "panel");
            }, "s03-btn ghost w2-zoom-btn");
            zoomBtn.title = copy("zoomPanel");
            zoomBtn.setAttribute("aria-label", copy("zoomPanel"));
            zoomBtn.append(svgEl(["M4 9V4h5", "M15 4h5v5", "M20 15v5h-5", "M9 20H4v-5"]));
            cg.append(zoomBtn);
          }
        } else if (isW2) {
          cg.dataset.fallback = "true";
        }
        if (!isW2 && node.previewActor && !manifest.assets?.some?.(a => a.id === cgIdEffective && a.src)) {
          cg.classList.add("s03-location");
          const character = spriteFor(actorFor(node.previewActor), node.spriteExpression);
          if (character) {
            const actor = el("img", null, "scene-actor");
            actor.src = character;
            actor.alt = "";
            actor.onerror = () => actor.remove();
            cg.append(actor);
          }
          cg.append(el("span", t("Location art"), "legend"));
        }
        root.insertBefore(cg, reader);
      }
    }
    if (cur.gameplay) {
      reader.append(
        btn(L.text(cur.gameplay.titleKey), () => openGameplay(cur), "s03-btn primary s03-gameplay"),
      );
      return;
    }
    if (cur.choices.length) {
      const list = el("ul", null, "s03-choices");
      if (node.type === "split" && graph.routeSplits?.ch22?.length) {
        const mc = graph.mcPresets.find(m => m.id === run.mcId);
        grandRoutes(list, cur.choices, { L, graph, run, art, mc: mcArt(graph, manifest, mc), choose });
        reader.append(list);
        return;
      }
      const metaRow = el("div", null, "s03-decision-meta");
      const pubStats = el("dl", null, "s03-decision-stats");
      const statKeys = (graph.primaryStats || ["Court_Power", "Truth_Progress"]).slice(0, 2);
      for (const k of statKeys) {
        const wrap = el("div", null, "s03-stat-pill");
        const dt = el("dt", null);
        dt.append(imperialIcon(k), el("span", L.statLabel ? L.statLabel(k) : (graph.statLabels?.[k] || t(k))));
        const dd = el("dd", String(run.stats[k] ?? 0), "amount");
        dd.dataset.stat = k;
        wrap.append(dt, dd);
        pubStats.append(wrap);
      }
      metaRow.append(pubStats);
      if (isW2) {
        const copy = w2ReaderCopy(lang);
        const choiceViews = cur.choices.map((c) => {
          const rawText = L.text(c.labelKey);
          const resolved = resolveChoiceBrief({
            storyId: activeStoryId,
            choice: c,
            lang,
            rawText,
            nodeId: node.nodeId,
            L,
            sidecar: w2EditorialSidecar,
          });
          return { choice: c, rawText, brief: resolved.brief };
        });
        w2LastChoiceContext = {
          nodeId: node.nodeId,
          choiceIds: cur.choices.map((c) => c.id),
          optionLabels: choiceViews.map((v) => v.brief || v.rawText),
        };
        const activeChallenge = w2ReceiptMod?.getActiveFriendChallenge?.(activeStoryId);
        if (activeChallenge && (!activeChallenge.n || activeChallenge.n === node.nodeId)) {
          const friendBanner = w2ReceiptMod?.renderFriendChallengeBanner?.({
            challenge: activeChallenge,
            lang,
          });
          if (friendBanner) reader.append(friendBanner);
        }
        const anyBrief = choiceViews.some((v) => Boolean(v.brief));
        if (anyBrief) {
          list.id = "s03-options";
          const toggle = btn(copy("fullChoices"), () => {
            const expand = toggle.getAttribute("aria-expanded") !== "true";
            toggle.setAttribute("aria-expanded", String(expand));
            toggle.textContent = copy(expand ? "shortChoices" : "fullChoices");
            for (const item of list.querySelectorAll(".w2-choice-item")) {
              const expBtn = item.querySelector(".w2-choice-expand");
              const fullBox = item.querySelector(".w2-choice-full");
              if (expBtn && fullBox) {
                expBtn.setAttribute("aria-expanded", String(expand));
                expBtn.textContent = copy(expand ? "hideText" : "fullText");
                fullBox.hidden = !expand;
              }
            }
          }, "s03-btn ghost s03-expand");
          toggle.setAttribute("aria-controls", list.id);
          toggle.setAttribute("aria-expanded", "false");
          metaRow.append(toggle);
        }
        if (w2ReceiptMod?.openPlayWithFriendsModal) {
          const shareBtn = btn(
            w2Wave2Label("shareFriends"),
            (e) => {
              e.stopPropagation();
              openW2ShareModal({
                node,
                choiceViews,
                includeOutcome: false,
                source: "w2_decision",
              });
            },
            "s03-btn ghost w2-share-dilemma-btn",
          );
          shareBtn.dataset.w2ShareDilemma = node.nodeId;
          metaRow.append(shareBtn);
        }
        metaRow.append(buildW2MobileModeBtn(copy));
        reader.append(metaRow);
        for (const [index, cv] of choiceViews.entries()) {
          const c = cv.choice;
          const li = el("li", null, "w2-choice-item");
          const b = btn("", (e) => choose(c, e), "s03-choice");
          b.dataset.choiceId = c.id;
          b.dataset.key = String(index + 1);
          b.setAttribute("aria-keyshortcuts", b.dataset.key);
          b.append(el("span", cv.brief || cv.rawText, "label"));
          if (c.coinCost > 0) {
            b.dataset.coin = String(c.coinCost);
            const badge = el("span", null, "coin");
            badge.append(el("strong", t("{n} coins", { n: c.coinCost })));
            if (c.unlockCgId) badge.append(el("small", t("Scene art")));
            b.append(badge);
          } else {
            b.dataset.free = "true";
            b.append(el("span", copy("free"), "w2-free-badge"));
          }
          li.append(b);
          if (cv.brief) {
            const fullBox = el("p", cv.rawText, "w2-choice-full");
            fullBox.hidden = true;
            const expBtn = btn(copy("fullText"), (e) => {
              e.stopPropagation();
              const nextOpen = expBtn.getAttribute("aria-expanded") !== "true";
              expBtn.setAttribute("aria-expanded", String(nextOpen));
              expBtn.textContent = copy(nextOpen ? "hideText" : "fullText");
              fullBox.hidden = !nextOpen;
            }, "s03-btn ghost w2-choice-expand");
            expBtn.setAttribute("aria-expanded", "false");
            li.append(expBtn, fullBox);
          }
          list.append(li);
        }
        reader.append(list);
        return;
      }
      const brief = cur.choices.every(c => c.briefKey && L.has(c.briefKey));
      if (brief) {
        list.id = "s03-options";
        const toggle = btn(t("Full choices"), () => {
          const expand = toggle.getAttribute("aria-expanded") !== "true";
          toggle.setAttribute("aria-expanded", String(expand));
          toggle.textContent = t(expand ? "Short choices" : "Full choices");
          for (const [i, c] of cur.choices.entries())
            list.children[i].querySelector(".label").textContent = L.text(expand ? c.labelKey : c.briefKey);
        }, "s03-btn ghost s03-expand");
        toggle.setAttribute("aria-controls", list.id);
        toggle.setAttribute("aria-expanded", "false");
        metaRow.append(toggle);
      }
      reader.append(metaRow);
      for (const [index, c] of cur.choices.entries()) {
        const li = el("li");
        const b = btn("", (e) => choose(c, e), "s03-choice");
        b.dataset.choiceId = c.id;
        b.dataset.key = String(index + 1);
        b.setAttribute("aria-keyshortcuts", b.dataset.key);
        b.append(el("span", L.text(brief ? c.briefKey : c.labelKey), "label"));
        if (c.coinCost > 0) {
          b.dataset.coin = String(c.coinCost);
          const badge = el("span", null, "coin");
          badge.append(el("strong", t("{n} coins", { n: c.coinCost })));
          if (c.unlockCgId) badge.append(el("small", isW2 || c.resultKey ? t("Scene art") : t("Unlocks {cg}", { cg: c.unlockCgId })));
          b.append(badge);
        } else b.dataset.free = "true";
        li.append(b);
        list.append(li);
      }
      reader.append(list);
      return;
    }
    if (node.crossroads) {
      root.dataset.state = "decision";
      reader.replaceChildren(el("p", t("No ending"), "s03-text"));
      if (storySlot().vow?.runId === run.runId)
        reader.append(btn(t("Revisit vow"), confirmVow, "s03-btn primary revisit"));
      reader.append(btn(t("Bonds"), openBonds), btn(t("Exit"), exit, "s03-btn ghost"));
      return;
    }
    if (isW2) {
      const copy = w2ReaderCopy(lang);
      const bar = el("div", null, "w2-action-bar");
      const prevBtn = toolButton(
        w2SubPageIndex > 0 ? copy("prevPage") : copy("history"),
        (e) => {
          e.stopPropagation();
          if (w2SubPageIndex > 0) {
            w2SubPageIndex -= 1;
            w2ActiveCharOffset = w2SubPages[w2SubPageIndex]?.startOffset || 0;
            sound.sfx("page");
            updateW2SubPageDom();
            if (w2AutoActive) scheduleW2Auto();
          } else {
            openW2History();
          }
        },
        "w2-prev-btn",
        "M15 18L9 12L15 6",
      );
      const pageInd = el("span", `${w2SubPageIndex + 1}/${w2SubPages.length}`, "w2-page-indicator amount");
      pageInd.dataset.page = String(w2SubPageIndex + 1);
      pageInd.dataset.total = String(w2SubPages.length);
      pageInd.hidden = w2SubPages.length <= 1;
      const mobileModeBtn = buildW2MobileModeBtn(copy);
      const autoBtn = btn(copy("auto"), (e) => {
        e.stopPropagation();
        toggleW2Auto();
      }, "s03-btn ghost w2-auto-btn");
      autoBtn.setAttribute("aria-pressed", String(w2AutoActive));
      const contBtn = btn(t("Continue"), (e) => {
        e.stopPropagation();
        advance(e);
      }, "s03-btn primary s03-continue");
      bar.append(prevBtn, pageInd, mobileModeBtn, autoBtn, contBtn);
      reader.append(bar);
      return;
    }
    reader.append(btn(t("Continue"), advance, "s03-btn primary s03-continue"));
  }
  function chapterEnd() {
    const t = L.t;
    const slot = storySlot();
    root.dataset.state = run.status;
    reader.dataset.type = run.status;
    reader.replaceChildren();
    reader.scrollTop = 0;
    const box = el("div", null, "s03-chapter-end");
    const appendW2EndExtras = (sourceTag) => {
      if (!isW2) return;
      w2ReceiptMod?.recordReceiptView?.({
        mode: "w2",
        storyId: activeStoryId,
        lang,
        source: sourceTag,
      });
      const extrasRow = el("div", null, "w2-end-actions");
      if (w2FateMod?.openFateMapModal) {
        const fateBtn = btn(w2Wave2Label("fateMap"), () => openW2FateMap(fateBtn), "s03-btn ghost w2-fatemap-btn");
        fateBtn.dataset.fateMapOpen = activeStoryId;
        extrasRow.append(fateBtn);
      }
      if (w2ReceiptMod?.openPlayWithFriendsModal) {
        const shareBtn = btn(
          w2Wave2Label("shareFriends"),
          () => openW2ShareModal({ includeOutcome: true, source: sourceTag }),
          "s03-btn ghost w2-share-receipt-btn",
        );
        shareBtn.dataset.w2ShareReceipt = activeStoryId;
        extrasRow.append(shareBtn);
      }
      if (extrasRow.childElementCount > 0) box.append(extrasRow);
      const crossShelf = w2ReceiptMod?.renderCrossModeShelf?.({
        fromMode: "w2",
        storyId: activeStoryId,
        tabNum: w2State?.meta?.tabNum,
        lang,
      });
      if (crossShelf) box.append(crossShelf);
    };
    if (run.status === "completed") {
      sound.sfx("receipt");
      const mcThumb = isW2 ? manifest?.assets?.[run?.mcId]?.thumb : null;
      const thumbFor = isW2 ? (id) => manifest?.assets?.[id]?.thumb || null : null;
      finale(box, { L, graph, run, art, thumbFor, portrait: mcThumb || spriteFor("mc"), gallery: openGallery, restart, exit, unlocked: slot.cgs || run.cgs,
        endings: slot.endings || [], crossroads: slot.crossroads ? crossroads : null, crossroadsChapter: slot.crossroads?.chapter || 41 });
      appendW2EndExtras("w2_finale");
      reader.append(box);
      return;
    }
    sound.sfx("chapterEnd");
    const n = s03NextChapter(graph, run);
    const target = s03Lookup(graph).chapters.get(n);

    const a = s03Allowance(view, zone(), Date.now());
    const owned = slot.opened?.includes(n);
    box.dataset.next = String(n);
    box.append(el("small", t("Chapter complete"), "s03-coming"));
    const fallbackChKey = isW2 ? `ch${String(n).padStart(2, "0")}.title` : "";
    const titleKey = (!isW2 && run.chapter === 41)
      ? "ending." + run.flags.ENDING
      : (target?.titleKey || (fallbackChKey && L.has(fallbackChKey) ? fallbackChKey : ""));
    box.append(el("h2", t("Chapter", { n }) + (titleKey ? " · " + L.text(titleKey) : "")),
      el("p", t("Free chapters today: {n} of {m}", { n: a.remaining, m: a.limit }), "s03-allowance"));
    if (owned || a.remaining > 0) {
      box.append(
        btn(owned ? t("Next chapter") : t("Open free", { m: a.limit }), () => nextChapter(false), "s03-btn primary s03-next"),
      );
    } else {
      const cost = s03Economy.chapterCoins;
      const can = (view.balance ?? 0) >= cost;
      const unlock = btn(t("Unlock now for {n} coins", { n: cost }), () => nextChapter(true), "s03-btn primary s03-unlock");
      unlock.disabled = !can;
      box.append(el("p", t("Today's free chapters are used. Come back after midnight or read ahead with coins.")), unlock);
      if (!can) box.append(el("p", t("Not enough coins."), "warn"));
      box.append(el("small", t("Demo coins stay on this device."), "note"));
    }
    box.append(btn(t("Exit"), exit, "s03-btn ghost"));
    appendW2EndExtras("w2_chapter_end");
    reader.append(box);
  }
  function paint({ keepModal = false } = {}) {
    if (signal.aborted) return;
    if (!run || recasting) return selector();
    if (isW2 && w2LastValidCg && w2LastValidCg.chapter !== run.chapter) {
      w2LastValidCg = null;
    }
    const cur = s03Current(graph, run);
    const ownCgId = run.status === "active" ? (cur.node.cgId || (isW2 ? cur.node.stageCgId : null)) : null;
    const ownCgSource = run.status === "active"
      ? (illustration(cur.node) || (isW2 && cur.node.stageCgId ? art(cur.node.stageCgId) : null))
      : null;
    const nextCgId = ownCgId || (isW2 && run.status === "active" && w2LastValidCg ? w2LastValidCg.id : null);
    const nextCgSource = ownCgSource || (isW2 && run.status === "active" && w2LastValidCg ? w2LastValidCg.src : null);
    const hasCgArt = Boolean(nextCgSource || (isW2 && run.status === "active"));
    const nextQuadInfo = isW2 && nextCgSource ? parseW2ComicQuadrant(nextCgSource) : { base: "", quad: null };
    const existingCg = root.querySelector(":scope > .s03-cg");
    const keepSameQuadSheet = Boolean(
      isW2 &&
      existingCg &&
      nextCgSource &&
      nextQuadInfo.quad &&
      existingCg.dataset.cgSheet === nextQuadInfo.base &&
      existingCg.dataset.fallback !== "true",
    );
    if (existingCg && !keepSameQuadSheet && !(isW2 && nextCgSource && nextCgId && !nextQuadInfo.quad && existingCg.dataset.cg === nextCgId && existingCg.dataset.fallback !== "true")) {
      existingCg.remove();
    }
    if (!keepModal && modal) {
      modal.close();
      modal = null;
    }
    hudBar(cur);
    root.dataset.chapter = String(run.chapter);
    root.dataset.nodeId = run.nodeId;
    root.dataset.sceneId = run.sceneId;
    root.dataset.routeLock = run.routeLock || "";
    if (root.firstChild !== stage) {
      root.replaceChildren(
        stage,
        hud,
        reader,
        ...(w2ScrollHost ? [w2ScrollHost] : []),
        toast,
        ...(w2UiRestoreBtn ? [w2UiRestoreBtn] : []),
      );
    }
    root.style.setProperty("--s03-hud-height", hud.offsetHeight + "px");
    const fresh = lastNodeId !== run.nodeId;
    root.dataset.cg = String(hasCgArt);
    if (fresh) {
      toast.hidden = true;
      if (isW2) {
        w2SubPageIndex = 0;
        w2ActiveCharOffset = 0;
      }
    }
    lastNodeId = run.nodeId;
    if (run.status !== "active") {
      if (isW2) {
        stopW2Auto();
        setW2UiHidden(false);
      }
      voice.clear();
      cine.clear();
      chapterEnd();
      if (isW2 && w2ReaderMode === "scroll" && w2ScrollHost) {
        renderW2ScrollStage(cur);
      } else {
        w2ScrollCtrl?.destroy();
      }
      syncStageBounds();
      syncReaderScrollCue();
      stageFor(cur, fresh);
      return;
    }
    const nextState = cur.gameplay ? "gameplay" : cur.choices.length ? "decision" : "reading";
    if (isW2 && nextState !== "reading") stopW2Auto();
    if (isW2 && root.dataset.state !== nextState && typeof window !== "undefined" && window.scrollY > 0) {
      window.scrollTo(0, 0);
    }
    root.dataset.state = nextState;
    reading(cur);
    if (isW2 && w2ReaderMode === "scroll" && w2ScrollHost) {
      renderW2ScrollStage(cur);
    } else {
      w2ScrollCtrl?.destroy();
    }
    syncStageBounds();
    syncReaderScrollCue();
    stageFor(cur, fresh);
    if (isW2 && nextState === "reading" && w2AutoActive) scheduleW2Auto();
    if (fresh && !reduced()) {
      const respEl = reader.querySelector(".s03-response");
      if (respEl?.animate) {
        respEl.animate(
          [
            { opacity: 0, transform: "translateY(4px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 260, easing: "ease-out" },
        );
      }
    }
    if (fresh && cur.gameplay && !keepModal) openGameplay(cur);
  }
  function deltas(effects) {
    const parts = [];
    for (const e of effects || []) {
      for (const [k, v] of Object.entries(e.stats || {})) parts.push((L.statLabel ? L.statLabel(k) : (graph?.statLabels?.[k] || L.t(k))) + " " + (v > 0 ? "+" : "") + v);
      for (const [npc, axes] of Object.entries(e.rels || {}))
        for (const [axis, v] of Object.entries(axes))
          parts.push(L.name(npc, graph) + " · " + L.t(axis) + " " + (v > 0 ? "+" : "") + v);
      if (e.flags?.ROUTE_LOCK) parts.push(L.t("Route locked", { route: L.t(e.flags.ROUTE_LOCK) }));
    }
    return parts.slice(0, 4).join("  ·  ");
  }
  function failure(result) {
    const t = L.t;
    const code = result?.error;
    say(code === "insufficient" ? t("Not enough coins.") : code === "exhausted"
      ? t("Today's free chapters are used. Come back after midnight or read ahead with coins.")
      : t("Could not save"), "warn");
  }
  async function advance(e) {
    if (isW2 && w2UiHidden) {
      setW2UiHidden(false);
      return;
    }
    if (busy) return;
    lastAdvanceTap = e?.isTrusted && (e.clientX || e.clientY)
      ? { t: performance.now(), x: e.clientX, y: e.clientY }
      : null;
    audio.unlock();
    sound.unlock(e);
    if (isW2 && w2ReaderMode !== "scroll" && root.dataset.state === "reading" && w2SubPages.length > 1 && w2SubPageIndex < w2SubPages.length - 1) {
      w2SubPageIndex += 1;
      w2ActiveCharOffset = w2SubPages[w2SubPageIndex]?.startOffset || 0;
      sound.sfx("page");
      sound.tactile?.("paperTurn");
      updateW2SubPageDom();
      if (w2AutoActive) scheduleW2Auto();
      return;
    }
    const result = await send("advance");
    if (!result.ok) {
      if (isW2) stopW2Auto();
      return failure(result);
    }
    sound.sfx("page");
    if (isW2) sound.tactile?.("paperTurn");
    paint();
    const d = deltas(result.effects);
    if (d) say(d);
  }
  async function choose(c, e) {
    const bleedTap = Boolean(
      e?.isTrusted &&
      lastAdvanceTap &&
      performance.now() - lastAdvanceTap.t < 180 &&
      (e.detail >= 2 || Math.hypot(e.clientX - lastAdvanceTap.x, e.clientY - lastAdvanceTap.y) < 28)
    );
    if (busy || bleedTap) return;
    lastAdvanceTap = null;
    audio.unlock();
    sound.unlock(e);
    if (c.coinCost > 0) return confirmCoin(c);
    const result = await send("choose", { id: c.id });
    if (!result.ok) return failure(result);
    sound.sfx("choice");
    sound.tactile?.("waxSealCommit");
    paint();
    if (isW2) maybeShowW2FriendComparison(c.id);
    const d = deltas(result.effects);
    if (d && !reader.querySelector(".s03-response")) say(d);
  }
  function confirmCoin(c) {
    if (isW2) stopW2Auto();
    const t = L.t;
    const balance = view?.balance ?? 0;
    const d = el("dialog", null, "s03-modal s03-confirm");
    d.dataset.choiceId = c.id;
    const enough = balance >= c.coinCost;
    const spend = btn(t("Spend {n} coins", { n: c.coinCost }), async () => {
      spend.disabled = true;
      const result = await send("choose", { id: c.id, confirm: true });
      d.close();
      if (!result.ok) return failure(result);
      sound.sfx("clue");
      sound.tactile?.("waxSealCommit");
      paint();
      if (isW2) maybeShowW2FriendComparison(c.id);
      say(t("Receipt saved", { n: c.coinCost }) + (result.effects?.length ? "  ·  " + deltas(result.effects) : ""));
    }, "s03-btn primary spend");
    spend.disabled = !enough;
    d.append(
      el("h2", t("Confirm coin choice")),
      el("p", L.text(c.labelKey), "label"),
      el("p", enough
        ? t("Spend {n} coins on this choice? Balance after: {after}.", { n: c.coinCost, after: balance - c.coinCost })
        : t("Balance {n}", { n: balance })),
      ...(c.unlockCgId ? [el("p", (isW2 || c.resultKey) ? t("Scene art") : t("Unlocks {cg}", { cg: c.unlockCgId }), "cg")] : []),
      ...(enough ? [] : [el("p", t("Not enough coins."), "warn")]),
      el("small", t("The free paths stay open and lead to a full ending.")),
      el("small", t("Demo coins stay on this device.")),
      spend,
      btn(t("Cancel"), () => d.close(), "s03-btn ghost cancel"),
    );
    d.onclose = () => d.remove();
    root.append(d);
    d.showModal();
  }
  async function nextChapter(useCoins) {
    if (busy) return;
    if (isW2 && w2State) {
      const targetCh = s03NextChapter(graph, run);
      if (targetCh && !w2State.chaptersByNum.has(targetCh)) {
        root.dataset.busy = "true";
        try {
          graph = await ensureW2PackForChapter(w2State, targetCh, signal);
        } finally {
          if (!busy) delete root.dataset.busy;
        }
      }
    }
    const result = await send("nextChapter", useCoins ? { useCoins: true } : {});
    if (!result.ok) return failure(result);
    sound.tactile?.("fateBranchChime");
    lastNodeId = null;
    paint();
    if (result.opened === "coins") say(L.t("Receipt saved", { n: s03Economy.chapterCoins }));
    const d = deltas(result.effects);
    if (d) say(d);
  }
  function confirmVow() {
    const d = el("dialog", null, "s03-modal s03-confirm");
    const t = L.t;
    d.append(el("h2", t("Revisit vow")), el("p", t("Revisit warning")),
      btn(t("Cancel"), () => d.close(), "s03-btn ghost cancel"),
      btn(t("Revisit vow"), async () => {
        d.close();
        const result = await send("revisitVow", { confirm: true });
        if (!result.ok) return failure(result);
        lastNodeId = null;
        paint();
        reader.querySelector("button")?.focus();
      }, "s03-btn primary confirm"));
    d.onclose = () => d.remove();
    root.append(d);
    d.showModal();
  }
  async function crossroads() {
    if (busy) return;
    if (isW2 && w2State) {
      const crCh = storySlot().crossroads?.chapter;
      if (crCh && !w2State.chaptersByNum.has(crCh)) {
        root.dataset.busy = "true";
        try {
          graph = await ensureW2PackForChapter(w2State, crCh, signal);
        } finally {
          if (!busy) delete root.dataset.busy;
        }
      }
    }
    const result = await send("crossroads");
    if (!result.ok) return failure(result);
    lastNodeId = null;
    paint();
    reader.querySelector(".s03-choice")?.focus();
  }
  function restart() {
    confirmRestart(root, L, run, () => {
      recasting = takeCasting(run);
      selectedMc = null;
      typedName = "";
      lastNodeId = null;
      toast.hidden = true;
      selector();
    });
  }
  const log = async () => {
    voice.pause();
    if (isW2 && w2State && run) {
      const seenChs = new Set([run.chapter]);
      for (const h of s03History(run)) {
        const m = /^ch(\d+)\./.exec(h || "");
        if (m) seenChs.add(Number(m[1]));
      }
      for (const chNum of seenChs) {
        if (chNum > 0) graph = await ensureW2PackForChapter(w2State, chNum, signal);
      }
    }
    storyLog(root, L, graph, run, speakerName);
  };
  const overview = () => palaceMap(root, L, art, s03Current(graph, run), reduced);
  function modalHeader(kind) {
    const header = el("div", null, "s03-modal-head");
    if (kind === "evidence_board" || kind === "tactical_map") {
      header.append(btn(L.t("Log"), log, "s03-btn ghost log"));
    }
    header.append(langSwitch(lang, chooseLang, L.t("Language")));
    return header;
  }
  function openGameplay(cur) {
    if (modal) return;
    const gp = cur.gameplay;
    const image = art(gp.cgId) || art(gp.mapId) ||
      resolveAsset(gp.bgId || cur.node.bgId || cur.scene.defaultBgId, null, "hotspotSrc");
    const common = { gameplay: gp, chapter: run.chapter, L };
    modal =
      gp.modalType === "timed_hotspot"
        ? TimedHotspotModal(root, { ...common, image })
        : gp.modalType === "tactical_map"
          ? TacticalMapOverlay(root, { ...common, image: art(gp.mapId) })
          : EvidenceBoardModal(root, { ...common, image, zoom: (id) => zoomArt(root, L, art, id), propArt: art });
    const mine = modal;
    mine.dialog.prepend(modalHeader(gp.modalType));
    mine.result.then(async (value) => {
      if (modal === mine) modal = null;
      if (!value || signal.aborted) return;
      const result = await send("gameplay", value);
      if (!result.ok) return failure(result);
      const outcome = run.gameplay[gp.id]?.result;
      sound.sfx(outcome === "success" ? "clue" : "page");
      paint();
      const d = deltas(result.effects);
      if (outcome === "success" && !d && gp.selectionMode) return;
      const message = { success: "Success", partial: "Partial", timeout: "The moment passes.", fail: "Fail" }[outcome];
      say(L.t(message) + (d ? "  ·  " + d : ""), outcome);
    });
  }
  function openGallery() {
    voice.pause();
    const slot = storySlot();
    let g;
    if (isW2) {
      const moments = w2DossierMod?.collectW2GalleryMoments?.({
        storyId: activeStoryId,
        meta: w2State?.meta,
        manifest,
        graph,
        storySlot: slot,
        run,
      });
      const showcaseSpec = {
        coverUrl: resolveAsset("COVER_W2", null, "thumb") || resolveAsset("COVER_W2") || "",
        storyTitle: L.text(graph?.titleKey) || w2State?.meta?.title?.[lang] || activeStoryId,
      };
      if (moments && moments.ids.length) {
        g = CgGallery(root, {
          unlocked: moments.unlockedIds,
          ids: moments.ids,
          titles: moments.titles,
          enableFilter: true,
          showcase: showcaseSpec,
          L,
          cgArt: (id, thumb) => moments.cgArt(id, thumb) || resolveAsset(id, null, thumb ? "thumb" : "src"),
        });
      } else {
        g = CgGallery(root, {
          unlocked: slot.cgs || run?.cgs || [],
          ids: graph?.cgIds,
          enableFilter: true,
          showcase: showcaseSpec,
          L,
          cgArt: (id, thumb) => resolveAsset(id, null, thumb ? "thumb" : "src"),
        });
      }
    } else {
      g = CgGallery(root, { unlocked: slot.cgs || run?.cgs || [], ids: graph?.cgIds, L, cgArt: (id, thumb) => memoryArt(id, thumb, true) });
    }
    const prev = modal;
    if (!prev) modal = g;
    g.result.then(() => {
      if (modal === g) modal = null;
    });
  }
  function openBonds() {
    voice.pause();
    const t = L.t;
    const d = el("dialog", null, "s03-modal s03-bonds-sheet");
    d.append(el("h2", t("Bonds")), btn(t("Close"), () => d.close(), "s03-btn ghost close"));
    s03Bonds(d, {
      cast: graph.cast,
      state: run,
      t,
      name: (id) => L.name(id, graph),
      portrait: (id) => {
        if (id === "duke_of_zhenguo") return art("duke_of_zhenguo_portrait") || art("duke_of_zhenguo_neutral");
        const npc = graph.cast.find((c) => c.id === id);
        return npc
          ? art(npc.id + "_neutral") ||
              art((npc.spriteBase || id) + "_neutral") ||
              art(npc.spriteBase)
          : null;
      },
    });
    d.onclose = () => d.remove();
    root.append(d);
    d.showModal();
  }
  function openPause() {
    voice.pause();
    const t = L.t;
    const cur = run ? s03Current(graph, run) : null;
    const heading = run ? chapterHeading(cur) : { label: "", detail: "", full: "" };
    const d = el("dialog", null, "s03-modal s03-pause");
    d.setAttribute("aria-label", t("Menu"));

    const top = el("header", null, "s03-pause-head");
    const titles = el("div", null, "s03-pause-titles");
    const h = el("h2", t("Menu"));
    const chapLine = el("p", heading.full, "s03-pause-chapter");
    const saved = el("p", t("Saved"), "saved");
    titles.append(h, ...(heading.full ? [chapLine] : []), saved);
    const resumeBtn = btn(t("Resume"), () => d.close(), "s03-btn primary resume");
    top.append(titles, resumeBtn);

    const statusBox = el("section", null, "s03-pause-section");
    statusBox.append(el("h3", t("Status")));
    const stats = el("dl", null, "s03-chips s03-menu-stats");
    const menuStatKeys = (graph?.primaryStats || ["Court_Power", "Truth_Progress"]).slice(0, 2);
    for (const k of menuStatKeys) {
      const card = el("div", null, "s03-menu-stat");
      const dt = el("dt", null);
      dt.append(imperialIcon(k), el("span", L.statLabel ? L.statLabel(k) : (graph?.statLabels?.[k] || t(k))));
      const dd = el("dd", String(run?.stats?.[k] ?? 0), "amount");
      dd.dataset.stat = k;
      card.append(dt, dd);
      stats.append(card);
    }
    const coinCard = el("div", null, "s03-menu-stat");
    const coinDt = el("dt", null);
    coinDt.append(imperialIcon("coin"), el("span", t("Coin choice")));
    const coinDd = el("dd", t("Balance {n}", { n: view?.balance ?? 0 }), "amount");
    coinDd.dataset.balance = String(view?.balance ?? 0);
    coinCard.append(coinDt, coinDd);
    stats.append(coinCard);
    statusBox.append(stats);

    const archiveBox = el("section", null, "s03-pause-section");
    archiveBox.append(el("h3", t("Archive")));
    const grid = el("div", null, "s03-menu-grid");
    grid.append(
      toolButton(t("Bonds"), () => (d.close(), openBonds()), "bonds", "M12 21 3.5 12.5C-2 6.5 6 .5 12 6.8 18 .5 26 6.5 20.5 12.5Z"),
      toolButton(t("Gallery"), () => (d.close(), openGallery()), "gallery", ["M3 4H21V20H3Z", "M3 17L9 11L14 16L17 13L21 17", "M16 8a1 1 0 1 0 2 0 1 1 0 1 0-2 0"]),
      toolButton(t("Log"), () => (d.close(), log()), "log", "M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20"),
      isW2 && w2FateMod?.openFateMapModal
        ? toolButton(w2Wave2Label("fateMap"), () => (d.close(), openW2FateMap()), "map fatemap", ["M3 6L9 3L15 6L21 3V18L15 21L9 18L3 21Z", "M9 3V18", "M15 6V21"])
        : toolButton(t("Palace map"), () => (d.close(), overview()), "map", ["M3 6L9 3L15 6L21 3V18L15 21L9 18L3 21Z", "M9 3V18", "M15 6V21"]),
      ...(isW2 && w2ReceiptMod?.openPlayWithFriendsModal
        ? [
            toolButton(
              w2Wave2Label("shareFriends"),
              () => (
                d.close(),
                openW2ShareModal({
                  includeOutcome: Boolean(run?.decisions?.length || run?.status === "completed"),
                  source: "w2_pause_menu",
                })
              ),
              "share",
              ["M18 8a3 3 0 1 0-2.83-4H15a3 3 0 0 0 .17 1L8.59 8.84a3 3 0 1 0 0 6.32l6.58 3.84A3 3 0 1 0 16 18l-6.58-3.84a3.05 3.05 0 0 0 0-4.32L16 6"],
            ),
          ]
        : []),
    );
    archiveBox.append(grid);

    const prefsBox = el("section", null, "s03-pause-section");
    prefsBox.append(el("h3", t("Language")));
    const switcher = langSwitch(root.dataset.lang, (l) => {
      chooseLang(l).then(() => {
        if (d.open) {
          d.close();
          openPause();
        }
      });
    }, t("Language"));
    const audioRow = el("div", null, "s03-menu-audio");
    audioRow.append(muteButton(L, audio), ...(isW2 ? [] : [voiceSwitch(t)]));
    const slidersBox = el("div", null, "s03-audio-sliders");
    function makeSlider(labelKey, initial, onInput, dataAttr) {
      const wrap = el("label", null, "s03-audio-slider");
      const titleSpan = el("span", t(labelKey));
      const pct = el("output", Math.round(initial * 100) + "%");
      const range = el("input");
      range.type = "range";
      range.min = "0";
      range.max = "100";
      range.step = "5";
      range.value = String(Math.round(initial * 100));
      range.dataset.slider = dataAttr;
      range.setAttribute("aria-label", t(labelKey));
      range.oninput = () => {
        const v = Number(range.value) / 100;
        pct.textContent = Math.round(v * 100) + "%";
        sound.tactile?.("sliderTick", v);
        onInput(v);
      };
      wrap.append(titleSpan, pct, range);
      return wrap;
    }
    slidersBox.append(
      ...(isW2 ? [] : [makeSlider("Voice volume", voice.volume, (v) => voice.setVolume(v), "voice")]),
      makeSlider("Music & ambience", audio.ambientVolume, (v) => audio.setAmbientVolume(v), "ambient"),
    );
    prefsBox.append(switcher, audioRow, slidersBox);

    let readerModeBox = null;
    if (isW2) {
      const copy = w2ReaderCopy(lang);
      readerModeBox = el("section", null, "s03-pause-section w2-pause-reader-mode");
      readerModeBox.append(
        el("h3", copy("readerMode")),
        buildW2ModeSwitcher({
          currentMode: w2ReaderMode,
          lang,
          onSelect: (mode) => {
            setW2ReaderMode(mode);
            if (d.open) d.close();
          },
        }),
      );
      const quickTools = el("div", null, "w2-pause-quick-tools");
      quickTools.append(
        btn(`${copy("textSize")} (Aa)`, () => {
          cycleW2TextScale();
        }, "s03-btn ghost"),
        btn(copy("history"), () => {
          d.close();
          openW2History();
        }, "s03-btn ghost"),
        btn(copy(w2UiHidden ? "showUi" : "hideUi"), () => {
          d.close();
          setW2UiHidden(!w2UiHidden);
        }, "s03-btn ghost"),
      );
      readerModeBox.append(quickTools);
    }

    const foot = el("footer", null, "s03-menu-foot");
    foot.append(
      btn(t("Restart"), () => (d.close(), restart()), "s03-btn ghost restart"),
      btn(t("Exit"), () => (d.close(), exit()), "s03-btn ghost exit"),
    );

    d.append(top, statusBox, ...(readerModeBox ? [readerModeBox] : []), archiveBox, prefsBox, foot);
    d.onclose = () => d.remove();
    root.append(d);
    d.showModal();
  }
  const off = sound.subscribe(() => {
    for (const b of root.querySelectorAll("button.sound")) {
      const next = muteButton(L, audio, !!b.closest(".s03-tools"));
      b.replaceWith(next);
      next.focus({ preventScroll: true });
    }
  });
  signal.addEventListener("abort", off, { once: true });
  root.addEventListener("pointerdown", (e) => {
    audio.unlock();
    sound.unlock(e);
  }, { signal });
  const canAct = () => run && !recasting && !busy && !root.querySelector("dialog[open]");
  let tapStart = null;
  reader.addEventListener("pointerdown", (e) => {
    const lineEl = reader.querySelector(".s03-text");
    tapStart = {
      x: e.clientX,
      y: e.clientY,
      rTop: reader.scrollTop,
      lTop: lineEl ? lineEl.scrollTop : 0,
    };
  }, { signal });
  reader.addEventListener("click", (e) => {
    if (
      e.target.closest("button,a,input,textarea,select,summary,details,[contenteditable],[role=button],[role=radio],[role=tab]") ||
      window.getSelection()?.toString()
    ) return;
    if (tapStart) {
      const lineEl = reader.querySelector(".s03-text");
      const moved = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) > 14;
      const scrolled = Math.abs(reader.scrollTop - tapStart.rTop) > 3 ||
        (lineEl && Math.abs(lineEl.scrollTop - tapStart.lTop) > 3);
      tapStart = null;
      if (moved || scrolled) return;
    }
    if (canAct() && root.dataset.state === "reading") advance();
  }, { signal });
  if (isW2) {
    root.addEventListener("click", (e) => {
      if (!w2UiHidden) return;
      if (e.target.closest(".w2-ui-restore")) return;
      e.preventDefault();
      e.stopPropagation();
      setW2UiHidden(false);
    }, { capture: true, signal });
  }
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey ||
        e.target.closest?.("input,textarea,select,[contenteditable]")) return;
    if (isW2 && w2UiHidden && (e.key === "h" || e.key === "H" || e.key === "Escape")) {
      e.preventDefault();
      setW2UiHidden(false);
      return;
    }
    if (!canAct()) return;
    if (isW2 && (e.key === "h" || e.key === "H") && root.dataset.state !== "select") {
      e.preventDefault();
      setW2UiHidden(!w2UiHidden);
      return;
    }
    if (isW2 && e.key === "ArrowLeft" && root.dataset.state === "reading") {
      e.preventDefault();
      if (w2SubPageIndex > 0) {
        w2SubPageIndex -= 1;
        w2ActiveCharOffset = w2SubPages[w2SubPageIndex]?.startOffset || 0;
        sound.sfx("page");
        sound.tactile?.("paperTurn");
        updateW2SubPageDom();
      } else {
        openW2History();
      }
      return;
    }
    if (isW2 && e.key === "ArrowRight" && root.dataset.state === "reading") {
      e.preventDefault();
      advance();
      return;
    }
    if ((e.key === " " || e.key === "Enter") && root.dataset.state === "reading") {
      if (e.target.closest?.("button,a") && !e.target.closest(".s03-continue")) return;
      e.preventDefault();
      advance();
    } else if (/^[1-6]$/.test(e.key) && root.dataset.state === "decision") {
      const action = reader.querySelectorAll(".s03-choice")[Number(e.key) - 1];
      if (action) { e.preventDefault(); action.click(); }
    }
  }, { signal });
  await boot();
  const api = () => dispose();
  api.relang = relang;
  return api;
}
