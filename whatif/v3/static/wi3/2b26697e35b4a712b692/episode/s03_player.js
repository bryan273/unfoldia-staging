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
import { s03Current, s03History, s03Lookup, s03Test, s03Partner, s03Resume, s03NextChapter } from "./s03_engine.js";
import { s03Allowance, s03Economy } from "./commands.js";
import { s03Bonds } from "./journal.js";
import { s03t, LANG_SHORT, LANG_NAMES, npcFallback } from "./s03_copy.js";
import { sound } from "./audio.js";
import { storySound, effectFor } from "./s03_audio.js";
import {
  confirmRestart, takeCasting, muteButton, storyLog, palaceMap, zoomArt, grandRoutes, finale,
} from "./s03_surfaces.js";
import { ensureCss } from "./modals/base.js";
import { TimedHotspotModal } from "./modals/timed_hotspot.js";
import { TacticalMapOverlay } from "./modals/tactical_map.js";
import { EvidenceBoardModal } from "./modals/evidence_board.js";
import { CgGallery, snow, crossfade, isDramatic, shake, flash, preload } from "./modals/cg_gallery.js";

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
  "ch01.s01.n001": { ...cup, pose: "reveal" },
  "ch01.s01.n002": { shot: "medium", actor: "xiao_jingxuan", pose: "enter" },
  "ch01.s01.n004": { shot: "close", pose: "inhale" },
  "ch01.s01.n005": cup,
  "ch01.s01.n006": cup,
  "ch01.s01.n007": cup,
  "ch01.s01.n008": { shot: "reaction", pose: "lower" },
  "ch01.s01.n009": { shot: "reaction", pose: "reach" },
  "ch01.s01.n010": grief,
  "ch01.s01.n011": grief,
});

function toolButton(label, fn, cls, path) {
  const b = btn("", fn, "s03-btn ghost " + cls);
  b.title = label;
  b.setAttribute("aria-label", label);
  const ns = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(ns, "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  const stroke = document.createElementNS(ns, "path");
  stroke.setAttribute("d", path);
  icon.append(stroke);
  b.append(icon, el("span", label));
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
    text: (key, vars) => textOf(locale, en, key, { ...L.vars, ...vars }),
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

export async function mountS03(host, route, ctx) {
  await s03Css();
  const lifetime = new AbortController(),
    { signal } = lifetime;
  const store = ctx.store;
  const audio = storySound(signal);
  let recasting = false;
  const reduced = () => ctx.reduced?.() || matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lang = activeLang(ctx);
  const root = el("section", null, "wi3 s03-episode");
  root.lang = htmlLang(lang);
  root.dataset.lang = lang;
  root.dataset.storyId = STORY_ID;
  host.dataset.view = "play";
  host.replaceChildren(root);
  let graph, manifest, L, view, run, modal, snowFx, busy = false, toastTimer;
  const zone = () => view?.zone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  // QA surface: read-only access to the live run and snapshot.
  Object.defineProperty(root, "__s03", {
    value: Object.freeze({
      get run() { return run; },
      get history() { return run ? s03History(run) : []; },
      get view() { return view; },
      get lang() { return lang; },
      get graph() { return graph; },
    }),
  });

  const stage = el("div", null, "s03-stage"),
    bgLayer = el("div", null, "s03-bg"),
    spriteLayer = el("div", null, "s03-sprite"),
    hud = el("header", null, "s03-hud"),
    reader = el("section", null, "s03-reader"),
    toast = el("output", null, "s03-toast");
  const ensemble = el("div", null, "s03-ensemble");
  const wings = ["left", "right"].map(side => el("div", null, side));
  const place = el("div", null, "s03-place");
  ensemble.append(...wings);
  stage.append(bgLayer, ensemble, spriteLayer, place);
  stage.setAttribute("aria-hidden", "true");
  const syncVisibility = () => { stage.dataset.paused = String(document.hidden); };
  document.addEventListener("visibilitychange", syncVisibility, { signal });
  syncVisibility();
  toast.setAttribute("aria-live", "polite");
  const stageBounds = new ResizeObserver(() => {
    root.style.setProperty("--s03-hud-height", hud.offsetHeight + "px");
    root.style.setProperty("--s03-reader-height", reader.offsetHeight + parseFloat(getComputedStyle(reader).marginBottom) + "px");
  });
  stageBounds.observe(hud);
  stageBounds.observe(reader);

  function dispose() {
    if (signal.aborted) return;
    lifetime.abort();
    stageBounds.disconnect();
    clearTimeout(toastTimer);
    modal?.close();
    snowFx?.remove();
    root.removeAttribute("data-mood");
    root.remove();
  }
  ctx.signal?.addEventListener("abort", dispose, { once: true });
  const exit = () => ctx.navigate("#/dreamlife/story/" + STORY_ID);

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
      el("h1", pick(META.title, lang)),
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
    run = s03Resume(graph, view?.s03?.runs?.[STORY_ID]) || null;
  }
  async function boot() {
    try {
      [graph, manifest] = await Promise.all([loadGraph(signal), loadManifest(signal)]);
      if (signal.aborted) return;
      if (!store?.s03) throw Object.assign(Error("store"), { code: "store" });
      view = await store.s03Seed();
      run = s03Resume(graph, view?.s03?.runs?.[STORY_ID]) || null;
      L = await localize(lang, { vars: varsFor(run) });
      if (signal.aborted) return;
      recasting = takeCasting(run);
      paint();
    } catch (e) {
      if (!signal.aborted) unavailable(e?.code === "contract" ? e.message : "");
    }
  }
  function varsFor(r) {
    const mc = graph?.mcPresets.find((m) => m.id === r?.mcId);
    const fallback = mc && L?.has(mc.nameKey) ? L.text(mc.nameKey) : s03t(lang)("You");
    const name = r?.name || fallback;
    return { name, mcName: name, player: name, MC: name };
  }
  async function send(action, value = {}) {
    if (busy) return { ok: false, error: "busy" };
    busy = true;
    root.dataset.busy = "true";
    try {
      const result = await store.s03(graph, action, value);
      if (signal.aborted) return result;
      if (result?.ok) {
        // The committed checkpoint already contains the next line. Avoid a
        // second read of the entire save journal on every tap. Re-read at
        // chapter boundaries, wallet/collection changes and other-tab edits.
        const next = result.checkpoint;
        if (action === "advance" && next?.status === "active" &&
            view.revision + 1 === result.revision && next.cgs.length === run.cgs.length) {
          run = next;
          const runs = { ...view.s03.runs, [STORY_ID]: run };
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
  async function relang(next) {
    next = s03Lang(next);
    if (next === lang || signal.aborted) return;
    lang = next;
    root.lang = htmlLang(lang);
    root.dataset.lang = lang;
    if (!graph) return boot();
    let nextL;
    try {
      nextL = await localize(lang, { vars: varsFor(run) });
    } catch {
      if (signal.aborted || lang !== next) return;
      if (modal) {
        modal.close();
        modal = null;
      }
      unavailable();
      return;
    }
    if (signal.aborted || lang !== next) return;
    L = nextL;
    L.vars = varsFor(run);
    // Status lines were written in the old language.
    toast.hidden = true;
    paint({ keepModal: true });
    modal?.relang(L);
    const header = modal?.dialog.querySelector(".s03-modal-head");
    if (header) header.replaceWith(modalHeader(s03Current(graph, run).gameplay.modalType));
    if (store?.s03 && run) {
      const previous = run;
      const saved = await store.s03(graph, "setLang", { lang: next });
      if (saved?.checkpoint && !signal.aborted && lang === next && run === previous)
        run = s03Resume(graph, saved.checkpoint);
    }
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
    typedName = "";
  function selector() {
    const t = L.t;
    root.dataset.state = "select";
    const box = el("section", null, "s03-select");
    box.setAttribute("aria-labelledby", "s03-select-title");
    const h = el("h1", t("Who wakes in the palace?"));
    h.id = "s03-select-title";
    const lead = el("p", t("Choose your look. The six court figures keep their own routes."), "lead");
    const groups = el("div", null, "s03-mc-groups");
    const description = el("p", null, "s03-profile");
    description.setAttribute("aria-live", "polite");
    for (const gender of ["female", "male"]) {
      const fs = el("fieldset", null, "s03-mc-group");
      fs.dataset.gender = gender;
      fs.append(el("legend", t(gender === "female" ? "Female" : "Male")));
      const list = el("div", null, "s03-mc-list");
      list.setAttribute("role", "radiogroup");
      list.setAttribute("aria-label", t(gender === "female" ? "Female" : "Male"));
      for (const mc of graph.mcPresets.filter((m) => m.gender === gender)) {
        const label = L.has(mc.nameKey) ? L.text(mc.nameKey) : mc.id;
        const bio = mc.descKey && L.has(mc.descKey) ? L.text(mc.descKey) : "";
        if (selectedMc === mc.id) description.textContent = bio;
        const card = btn("", () => {
          selectedMc = mc.id;
          description.textContent = bio;
          for (const c of groups.querySelectorAll(".s03-mc"))
            c.setAttribute("aria-checked", String(c.dataset.mc === mc.id));
          begin.disabled = false;
          note.textContent = "";
        }, "s03-mc");
        card.setAttribute("role", "radio");
        card.setAttribute("aria-checked", String(selectedMc === mc.id));
        card.dataset.mc = mc.id;
        const fig = el("span", null, "portrait");
        const src = mcArt(graph, manifest, mc);
        const mono = fallbackCard(label, gender);
        if (src) {
          const img = el("img");
          img.alt = "";
          img.src = src;
          img.onerror = () => {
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
    const begin = btn(t("Begin Chapter 1"), async () => {
      if (!selectedMc) {
        note.textContent = t("Choose a look to begin.");
        return;
      }
      const result = await send(recasting ? "restart" : "begin", { mcId: selectedMc, name: typedName.trim(), lang });
      if (!result?.ok) return failure(result);
      recasting = false;
      audio.unlock();
      paint();
    }, "s03-btn primary begin");
    begin.disabled = !selectedMc;
    box.append(
      langSwitch(lang, chooseLang, t("Language")),
      h,
      lead,
      groups,
      description,
      nameLabel,
      allowanceLine(),
      note,
      begin,
      btn(t("Back"), () => {
        if (!recasting) return exit();
        recasting = false;
        paint();
      }, "s03-btn ghost"),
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
  function art(id, explicit) {
    return assetUrl(manifest, id, explicit);
  }
  function spriteFor(id, expr = "neutral") {
    if (playerSpeakers.has(id)) {
      const preset = graph.mcPresets.find((m) => m.id === run.mcId);
      return preset ? mcArt(graph, manifest, preset) : null;
    }
    const npc = graph.cast.find((c) => c.id === id);
    if (!npc) return null;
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
  function hudBar(cur) {
    const t = L.t;
    hud.replaceChildren();
    const ending = graph.endingRoutes?.find(e => e.id === run.flags.ENDING && e.chapter === run.chapter);
    const chapterTitle = ending ? L.text(ending.titleKey) : cur?.chapter?.titleKey ? L.text(cur.chapter.titleKey) : "";
    const label = t("Chapter", { n: run.chapter });
    const same = chapterTitle.replace(/\s/g, "") === label.replace(/\s/g, "");
    const title = el("h1", label + (chapterTitle && !same ? " · " + chapterTitle : ""), "s03-title");
    title.id = "s03-chapter";
    const stats = el("dl", null, "s03-chips");
    for (const k of ["Court_Power", "Truth_Progress"]) {
      const dd = el("dd", String(run.stats[k] ?? 0), "amount");
      dd.dataset.stat = k;
      stats.append(el("dt", t(k)), dd);
    }
    const coins = el("span", t("Balance {n}", { n: view?.balance ?? 0 }), "s03-coins amount");
    coins.dataset.balance = String(view?.balance ?? 0);
    const tools = el("nav", null, "s03-tools");
    tools.setAttribute("aria-label", t("Settings"));
    tools.append(
      toolButton(t("Bonds"), openBonds, "bonds", "M12 21 3.5 12.5C-2 6.5 6 .5 12 6.8 18 .5 26 6.5 20.5 12.5Z"),
      toolButton(t("Gallery"), openGallery, "gallery", "M3 4H21V20H3ZM3 17 9 11 14 16 17 13 21 17M16 8a1 1 0 1 0 2 0 1 1 0 1 0-2 0"),
      toolButton(t("Log"), log, "log", "M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20"),
      muteButton(L, audio, true),
      toolButton(t("Pause"), openPause, "pause", "M8 5V19M16 5V19"),
    );
    hud.append(title, stats, coins, tools);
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
    return node.fullScene ? assetUrl(manifest, node.bgId, null, "sceneSrc") : art(node.cgId);
  }
  function camera(node) {
    const cue = node.stageCue || storyShots[node.nodeId];
    if (cue || node.chapter === 1) return cue;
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
    const expr = cue?.expression || node.spriteExpression || "neutral";
    const src = cue?.prop ? art(cue.prop) : spriteFor(actor, expr);
    const shot = cue?.shot || (playerSpeakers.has(actor) ? "close" : "medium");
    const fallback = expr !== "neutral" ? spriteFor(actor) : null;
    return { src, shot: src ? shot : "wide", pose: cue?.pose, fallback };
  }
  function stageFor(cur, fresh) {
    const node = cur.node;
    const featured = node.cgId || node.stageCgId || node.gameplay?.cgId;
    const fullArt = illustration(node) || art(featured);
    const bg = fullArt || art(node.bgId || cur.scene.defaultBgId);
    const still = reduced();
    stage.dataset.still = String(still);
    const bgEl = crossfade(bgLayer, bg, { reduced: still });
    bgEl.dataset.bgId = node.bgId || cur.scene.defaultBgId || "";
    bgEl.dataset.stageCg = featured || "";
    const subject = fullArt ? { src: null, shot: "wide" } : stageSubject(node);
    stage.dataset.shot = subject.shot;
    const sp = crossfade(spriteLayer, subject.src, { reduced: still, fallback: subject.fallback });
    sp.dataset.speaker = actorFor(node.speakerId) || "";
    sp.dataset.shot = subject.shot;
    sp.dataset.pose = subject.pose || "";
    const cue = camera(node);
    stage.dataset.look = cue?.look || "";
    stage.dataset.group = cue?.flank ? (subject.src ? "three" : "two") : "";
    place.textContent = cue?.captionKey ? L.text(cue.captionKey) : "";
    if (cue?.flank || ensemble.dataset.active === "true") {
      ensemble.dataset.active = String(!!cue?.flank);
      for (const [i, host] of wings.entries()) {
        const id = cue?.flank?.[i];
        crossfade(host, id ? spriteFor(id, cue.expression) : null, {
          reduced: still, fallback: id ? spriteFor(id) : null,
        });
      }
    }
    const winter = node.bgId === "BG_S03_09" ? "embers" : cue?.snow ?? !!cur.scene.winterExterior;
    if (winter !== lastSnow) {
      snowFx?.remove();
      snowFx = winter ? snow(stage, { reduced, embers: winter === "embers" }) : null;
      lastSnow = winter;
    }
    root.dataset.winter = String(winter);
    audio.scene(node.bgmId, fresh ? node.sfxId : null);
    root.dataset.mood = audio.mood;
    root.dataset.effect = node.sfxId ? effectFor(node.sfxId) : "";
    if (fresh && isDramatic(node.sfxId)) {
      shake(root, { reduced: reduced() });
      flash(stage, { reduced: reduced() });
    }
    // Warm the cache for whatever can come next.
    const map = s03Lookup(graph).nodes;
    const next = [node.nextNodeId, ...(node.choices || []).flatMap((c) => [c.nextNodeId, ...(c.outcomeNodeIds || [])])];
    const hit = map.get(node.nodeId);
    const after = hit?.scene.nodes[hit.i + 1];
    if (after) next.push(after.nodeId);
    preload(
      next
        .map((id) => map.get(id)?.node)
        .filter(Boolean)
        .flatMap((n) => [art(n.bgId || map.get(n.nodeId).scene.defaultBgId), illustration(n), stageSubject(n).src, art(n.gameplay?.mapId), art(n.gameplay?.cgId),
          assetUrl(manifest, n.gameplay?.bgId, null, "hotspotSrc")]),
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
    // Keep stage directions distinct from speech without changing the line or log.
    const direction = node.type === "dialogue" && text.textContent.match(/^[（(][^）)]+[）)]\s*/);
    if (direction) {
      text.replaceChildren(el("span", direction[0], "s03-direction"), text.textContent.slice(direction[0].length));
    }
    if (playerSpeaking) {
      const src = spriteFor(node.speakerId);
      if (src) {
        const portrait = el("img", null, "avatar");
        portrait.src = src;
        portrait.alt = "";
        portrait.onerror = () => portrait.remove();
        speaker.prepend(portrait);
      }
    }
    const cgSource = illustration(node);
    if (playerSpeaking || (!cgSource && !cur.choices.length && !cur.gameplay)) reader.append(speaker);
    // The opening slates are visual, so include the place in the spoken text alternative.
    if (node.stageCue?.captionKey) speaker.setAttribute("aria-label", L.text(node.stageCue.captionKey));
    if (node.stageCue?.look && ["Jade","Teacups","WinterAir","SpringAir","Promise","DistantBell"].includes(node.sfxId))
      speaker.append(el("small", t(node.sfxId), "s03-caption"));
    // Anchor the immediate relationship change to the speaking character. It
    // remains readable through a reload and never covers the reaction shot.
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
        reader.append(response);
      }
    }
    reader.append(text);
    if (cgSource) {
      // The art occupies the stage; only its caption and control live in the reader.
      if (node.fullScene) reader.dataset.type = "cg";
      const cg = btn("", () => zoomArt(root, L, () => cgSource, node.cgId || node.bgId), "s03-cg");
      if (node.fullScene) cg.dataset.scene = node.bgId;
      else cg.dataset.cg = node.cgId;
      cg.setAttribute("aria-label", t("Zoom"));
      const img = el("img");
      img.src = cgSource;
      img.alt = L.text(node.textKey);
      cg.append(img);
      if (node.previewActor && !manifest.assets?.some?.(a => a.id === node.cgId && a.src)) {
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
        reader.append(toggle);
      }
      for (const [index, c] of cur.choices.entries()) {
        const li = el("li");
        const b = btn("", () => choose(c), "s03-choice");
        b.dataset.choiceId = c.id;
        b.dataset.key = String(index + 1);
        b.setAttribute("aria-keyshortcuts", b.dataset.key);
        b.append(el("span", L.text(brief ? c.briefKey : c.labelKey), "label"));
        if (c.coinCost > 0) {
          b.dataset.coin = String(c.coinCost);
          const badge = el("span", null, "coin");
          badge.append(el("strong", t("{n} coins", { n: c.coinCost })));
          if (c.unlockCgId) badge.append(el("small", c.resultKey ? t("Scene art") : t("Unlocks {cg}", { cg: c.unlockCgId })));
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
      if (view.s03.vow?.runId === run.runId)
        reader.append(btn(t("Revisit vow"), confirmVow, "s03-btn primary revisit"));
      reader.append(btn(t("Bonds"), openBonds), btn(t("Exit"), exit, "s03-btn ghost"));
      return;
    }
    reader.append(btn(t("Continue"), advance, "s03-btn primary s03-continue"));
  }
  function chapterEnd() {
    const t = L.t;
    root.dataset.state = run.status;
    reader.dataset.type = run.status;
    reader.replaceChildren();
    reader.scrollTop = 0;
    const box = el("div", null, "s03-chapter-end");
    if (run.status === "completed") {
      finale(box, { L, graph, run, art, portrait: spriteFor("mc"), gallery: openGallery, restart, exit, unlocked: view.s03.cgs || run.cgs,
        endings: view.s03.endings || [], crossroads: view.s03.crossroads ? crossroads : null });
      reader.append(box);
      return;
    }
    const n = s03NextChapter(graph, run);
    const target = s03Lookup(graph).chapters.get(n);

    const a = s03Allowance(view, zone(), Date.now());
    const owned = view.s03?.opened?.includes(n);
    box.dataset.next = String(n);
    box.append(el("small", t("Chapter complete"), "s03-coming"));
    const titleKey = run.chapter === 41 ? "ending." + run.flags.ENDING : target?.titleKey;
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
    reader.append(box);
  }
  function paint({ keepModal = false } = {}) {
    if (signal.aborted) return;
    if (!run || recasting) return selector();
    root.querySelector(":scope > .s03-cg")?.remove();
    if (!keepModal && modal) {
      modal.close();
      modal = null;
    }
    const cur = s03Current(graph, run);
    hudBar(cur);
    root.dataset.chapter = String(run.chapter);
    root.dataset.nodeId = run.nodeId;
    root.dataset.sceneId = run.sceneId;
    root.dataset.routeLock = run.routeLock || "";
    if (root.firstChild !== stage) root.replaceChildren(stage, hud, reader, toast);
    root.style.setProperty("--s03-hud-height", hud.offsetHeight + "px");
    const fresh = lastNodeId !== run.nodeId;
    if (fresh) {
      toast.hidden = true;
      root.dataset.cg = String(!!illustration(cur.node));
    }
    lastNodeId = run.nodeId;
    stageFor(cur, fresh);
    if (run.status !== "active") return chapterEnd();
    root.dataset.state = cur.gameplay ? "gameplay" : cur.choices.length ? "decision" : "reading";
    reading(cur);
    if (fresh && cur.gameplay && !keepModal) openGameplay(cur);
  }
  function deltas(effects) {
    const parts = [];
    for (const e of effects || []) {
      for (const [k, v] of Object.entries(e.stats || {})) parts.push(L.t(k) + " " + (v > 0 ? "+" : "") + v);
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
  async function advance() {
    audio.unlock();
    const result = await send("advance");
    if (!result.ok) return failure(result);
    sound.sfx("page");
    paint();
    const d = deltas(result.effects);
    if (d) say(d);
  }
  async function choose(c) {
    if (busy) return;
    audio.unlock();
    if (c.coinCost > 0) return confirmCoin(c);
    const result = await send("choose", { id: c.id });
    if (!result.ok) return failure(result);
    sound.sfx("choice");
    paint();
    const d = deltas(result.effects);
    if (d && !reader.querySelector(".s03-response")) say(d);
  }
  function confirmCoin(c) {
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
      paint();
      say(t("Receipt saved", { n: c.coinCost }) + (result.effects?.length ? "  ·  " + deltas(result.effects) : ""));
    }, "s03-btn primary spend");
    spend.disabled = !enough;
    d.append(
      el("h2", t("Confirm coin choice")),
      el("p", L.text(c.labelKey), "label"),
      el("p", enough
        ? t("Spend {n} coins on this choice? Balance after: {after}.", { n: c.coinCost, after: balance - c.coinCost })
        : t("Balance {n}", { n: balance })),
      ...(c.unlockCgId ? [el("p", c.resultKey ? t("Scene art") : t("Unlocks {cg}", { cg: c.unlockCgId }), "cg")] : []),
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
    const result = await send("nextChapter", useCoins ? { useCoins: true } : {});
    if (!result.ok) return failure(result);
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
  const log = () => storyLog(root, L, graph, run, speakerName);
  const overview = () => palaceMap(root, L, art, s03Current(graph, run));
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
      assetUrl(manifest, gp.bgId || cur.node.bgId || cur.scene.defaultBgId, null, "hotspotSrc");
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
    const g = CgGallery(root, { unlocked: view?.s03?.cgs || run?.cgs || [], L, cgArt: (id) => art(id) });
    const prev = modal;
    if (!prev) modal = g;
    g.result.then(() => {
      if (modal === g) modal = null;
    });
  }
  function openBonds() {
    const t = L.t;
    const d = el("dialog", null, "s03-modal s03-bonds-sheet");
    d.append(el("h2", t("Bonds")), btn(t("Close"), () => d.close(), "s03-btn ghost close"));
    s03Bonds(d, {
      cast: graph.cast,
      state: run,
      t,
      name: (id) => L.name(id, graph),
      portrait: (id) => {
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
    const t = L.t;
    const d = el("dialog", null, "s03-modal s03-pause");
    const h = el("h2", t("Pause"));
    const saved = el("p", t("Saved"), "saved");
    const switcher = langSwitch(root.dataset.lang, (l) => {
      chooseLang(l).then(() => {
        if (d.open) {
          d.close();
          openPause();
        }
      });
    }, t("Language"));
    d.append(
      h,
      saved,
      el("h3", t("Language")),
      switcher,
      btn(t("Resume"), () => d.close(), "s03-btn primary resume"),
      muteButton(L, audio),
      btn(t("Log"), () => (d.close(), log()), "s03-btn log"),
      btn(t("Palace map"), () => (d.close(), overview()), "s03-btn map"),
      btn(t("Gallery"), () => (d.close(), openGallery()), "s03-btn gallery"),
      btn(t("Bonds"), () => (d.close(), openBonds()), "s03-btn bonds"),
      btn(t("Restart"), () => (d.close(), restart()), "s03-btn ghost restart"),
      btn(t("Exit"), () => (d.close(), exit()), "s03-btn ghost exit"),
    );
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
  root.addEventListener("pointerdown", audio.unlock, { signal });
  const canAct = () => run && !recasting && !busy && !root.querySelector("dialog[open]");
  reader.addEventListener("click", (e) => {
    if (e.target.closest("button,a,input,summary") || window.getSelection()?.toString()) return;
    if (canAct() && root.dataset.state === "reading") advance();
  }, { signal });
  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || !canAct() ||
        e.target.closest?.("input,textarea,select,[contenteditable]")) return;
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
