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
import { s03Current, s03Lookup } from "./s03_engine.js";
import { s03Allowance, s03Economy } from "./commands.js";
import { s03Bonds } from "./journal.js";
import { s03t, LANG_SHORT, LANG_NAMES, npcFallback } from "./s03_copy.js";
import { sound } from "./audio.js";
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
  ensureCss();
  sheetCss ??= new Promise((ok) => {
    const href = new URL("./s03.css", import.meta.url).href;
    if (document.querySelector('link[href="' + href + '"]')) return ok();
    const link = el("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = link.onerror = () => ok();
    document.head.append(link);
  });
  return sheetCss;
}
export function activeLang(ctx) {
  return s03Lang(ctx?.lang || document.documentElement.lang || "en");
}
const htmlLang = (l) => (l === "zh" ? "zh-CN" : l);

// Localized lookup bundle passed to every surface and modal.
export async function localize(lang, extra = {}) {
  const [locale, en] = await Promise.all([
    loadLocale(lang).catch(() => ({})),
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
      return npc && L.has(npc.nameKey) ? L.text(npc.nameKey) : npcFallback(npcId, lang);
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
  stage.append(bgLayer, spriteLayer);
  stage.setAttribute("aria-hidden", "true");
  toast.setAttribute("aria-live", "polite");

  function dispose() {
    if (signal.aborted) return;
    lifetime.abort();
    clearTimeout(toastTimer);
    modal?.close();
    snowFx?.remove();
    sound.stop();
    root.remove();
  }
  ctx.signal?.addEventListener("abort", dispose, { once: true });
  const exit = () => ctx.navigate("#/dreamlife/story/" + STORY_ID);

  function say(text, kind = "info") {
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
    run = view?.s03?.runs?.[STORY_ID] || null;
  }
  async function boot() {
    try {
      [graph, manifest] = await Promise.all([loadGraph(signal), loadManifest(signal)]);
      if (signal.aborted) return;
      if (!store?.s03) throw Object.assign(Error("store"), { code: "store" });
      view = await store.s03Seed();
      run = view?.s03?.runs?.[STORY_ID] || null;
      L = await localize(lang, { vars: varsFor(run) });
      if (signal.aborted) return;
      sound.setGenre("historical");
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
        await refreshView();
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
    const nextL = await localize(lang, { vars: varsFor(run) });
    if (signal.aborted || lang !== next) return;
    L = nextL;
    L.vars = varsFor(run);
    // Status lines were written in the old language.
    toast.hidden = true;
    paint({ keepModal: true });
    modal?.relang(L);
    if (store?.s03 && run) store.s03(graph, "setLang", { lang }).catch?.(() => {});
  }
  function chooseLang(l) {
    relang(l);
    // Persists through the app profile (localStorage). The router sees an
    // unchanged route and forwards the new language back here, not a remount.
    try { ctx.setLang?.(l); } catch {}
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
    for (const gender of ["female", "male"]) {
      const fs = el("fieldset", null, "s03-mc-group");
      fs.dataset.gender = gender;
      fs.append(el("legend", t(gender === "female" ? "Female" : "Male")));
      const list = el("div", null, "s03-mc-list");
      list.setAttribute("role", "radiogroup");
      list.setAttribute("aria-label", t(gender === "female" ? "Female" : "Male"));
      for (const mc of graph.mcPresets.filter((m) => m.gender === gender)) {
        const label = L.has(mc.nameKey) ? L.text(mc.nameKey) : mc.id;
        const card = btn("", () => {
          selectedMc = mc.id;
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
        if (mc.descKey && L.has(mc.descKey)) card.append(el("small", L.text(mc.descKey), "desc"));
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
      const result = await send("begin", { mcId: selectedMc, name: typedName.trim(), lang });
      if (!result?.ok) return failure(result);
      sound.unlock();
      paint();
    }, "s03-btn primary begin");
    begin.disabled = !selectedMc;
    box.append(
      langSwitch(lang, chooseLang, t("Language")),
      h,
      lead,
      groups,
      nameLabel,
      allowanceLine(),
      note,
      begin,
      btn(t("Back"), exit, "s03-btn ghost"),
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
  function spriteFor(node) {
    const npc = graph.cast.find((c) => c.id === node.speakerId);
    if (!npc) return null;
    const expr = node.spriteExpression || "neutral";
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
    const chapterTitle = cur?.chapter?.titleKey ? L.text(cur.chapter.titleKey) : "";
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
      btn(t("Bonds"), openBonds, "s03-btn ghost bonds"),
      btn(t("Gallery"), openGallery, "s03-btn ghost gallery"),
      btn("Ⅱ", openPause, "s03-btn ghost pause"),
    );
    tools.lastChild.setAttribute("aria-label", t("Pause"));
    hud.append(title, stats, coins, tools);
  }
  function speakerName(node) {
    const id = node.speakerId;
    if (!id || id === "narrator" || id === "narration") return null;
    if (["mc", "player", "MC", "you"].includes(id)) return L.vars.name;
    return L.name(id, graph);
  }
  let lastNodeId = null,
    lastSnow = null;
  function stageFor(cur, fresh) {
    const node = cur.node;
    const bg = art(node.bgId || cur.scene.defaultBgId);
    const bgEl = crossfade(bgLayer, bg, { reduced: reduced() });
    bgEl.dataset.bgId = node.bgId || cur.scene.defaultBgId || "";
    const sprite = node.speakerId && graph.cast.some((c) => c.id === node.speakerId) ? spriteFor(node) : null;
    const sp = crossfade(spriteLayer, sprite, { reduced: reduced() });
    sp.dataset.speaker = node.speakerId || "";
    spriteLayer.hidden = !node.speakerId || !graph.cast.some((c) => c.id === node.speakerId);
    const winter = !!cur.scene.winterExterior;
    if (winter !== lastSnow) {
      snowFx?.remove();
      snowFx = winter ? snow(stage, { reduced }) : null;
      lastSnow = winter;
    }
    root.dataset.winter = String(winter);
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
        .flatMap((n) => [art(n.bgId || map.get(n.nodeId).scene.defaultBgId), n.cgId && art(n.cgId)]),
    );
  }
  function reading(cur) {
    const t = L.t;
    const node = cur.node;
    reader.replaceChildren();
    const who = speakerName(node);
    const speaker = el("h2", who || t("Narration"), "s03-speaker");
    speaker.dataset.kind = who ? (["mc", "player", "MC", "you"].includes(node.speakerId) ? "player" : "npc") : "narration";
    const text = el("p", L.text(node.textKey), "s03-text");
    text.id = "s03-line";
    reader.append(speaker, text);
    if (node.cgId) {
      const cg = el("figure", null, "s03-cg");
      cg.dataset.cg = node.cgId;
      const src = art(node.cgId);
      if (src) {
        const img = el("img");
        img.alt = "";
        img.src = src;
        img.onerror = () => cg.remove();
        cg.append(img);
        reader.prepend(cg);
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
      for (const c of cur.choices) {
        const li = el("li");
        const b = btn("", () => choose(c), "s03-choice");
        b.dataset.choiceId = c.id;
        b.append(el("span", L.text(c.labelKey), "label"));
        if (c.coinCost > 0) {
          b.dataset.coin = String(c.coinCost);
          const badge = el("span", null, "coin");
          badge.append(el("strong", t("{n} coins", { n: c.coinCost })));
          if (c.unlockCgId) badge.append(el("small", t("Unlocks {cg}", { cg: c.unlockCgId })));
          b.append(badge);
        } else b.dataset.free = "true";
        li.append(b);
        list.append(li);
      }
      reader.append(list);
      return;
    }
    reader.append(btn(t("Continue"), advance, "s03-btn primary s03-continue"));
  }
  function chapterEnd() {
    const t = L.t;
    root.dataset.state = run.status;
    reader.replaceChildren();
    const box = el("div", null, "s03-chapter-end");
    if (run.status === "completed") {
      box.append(
        el("h2", t("The end")),
        el("p", t("Route locked", { route: t(run.routeLock || "") }), "route"),
        btn(t("Gallery"), openGallery, "s03-btn"),
        btn(t("Play again"), restart, "s03-btn primary"),
        btn(t("Exit"), exit, "s03-btn ghost"),
      );
      reader.append(box);
      return;
    }
    const n = run.chapter + 1;
    const a = s03Allowance(view, zone(), Date.now());
    const owned = view.s03?.opened?.includes(n);
    box.dataset.next = String(n);
    box.append(el("h2", t("Chapter complete")), el("p", t("Free chapters today: {n} of {m}", { n: a.remaining, m: a.limit }), "s03-allowance"));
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
    if (!run) return selector();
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
    const fresh = lastNodeId !== run.nodeId;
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
    sound.unlock();
    const result = await send("advance");
    if (!result.ok) return failure(result);
    sound.sfx("page");
    paint();
    const d = deltas(result.effects);
    if (d) say(d);
  }
  async function choose(c) {
    sound.unlock();
    if (c.coinCost > 0) return confirmCoin(c);
    const result = await send("choose", { id: c.id });
    if (!result.ok) return failure(result);
    sound.sfx("choice");
    paint();
    const d = deltas(result.effects);
    if (d) say(d);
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
      el("p", t("Spend {n} coins on this choice? Balance after: {after}.", { n: c.coinCost, after: balance - c.coinCost })),
      ...(c.unlockCgId ? [el("p", t("Unlocks {cg}", { cg: c.unlockCgId }), "cg")] : []),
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
    if (result.opened === "coins") say(L.t("Receipt saved", { n: s03Economy.chapterCoins }));
    lastNodeId = null;
    paint();
    const d = deltas(result.effects);
    if (d) say(d);
  }
  async function restart() {
    const result = await send("restart", { mcId: run.mcId, name: run.name, lang });
    if (!result.ok) return failure(result);
    paint();
  }
  function openGameplay(cur) {
    if (modal) return;
    const gp = cur.gameplay;
    const image = art(gp.cgId) || art(gp.mapId) || art(cur.node.bgId || cur.scene.defaultBgId);
    const common = { gameplay: gp, chapter: run.chapter, L };
    modal =
      gp.modalType === "timed_hotspot"
        ? TimedHotspotModal(root, { ...common, image })
        : gp.modalType === "tactical_map"
          ? TacticalMapOverlay(root, { ...common, image: art(gp.mapId) })
          : EvidenceBoardModal(root, { ...common, propArt: (id) => art(id) });
    const mine = modal;
    mine.result.then(async (value) => {
      if (modal === mine) modal = null;
      if (!value || signal.aborted) return;
      const result = await send("gameplay", value);
      if (!result.ok) return failure(result);
      const outcome = run.gameplay[gp.id]?.result;
      sound.sfx(outcome === "success" ? "clue" : "page");
      paint();
      const d = deltas(result.effects);
      say(L.t(outcome === "success" ? "Success" : outcome === "timeout" ? "The moment passes." : "Fail") + (d ? "  ·  " + d : ""), outcome);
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
      chooseLang(l);
      // Repaint the open menu in the new language once the copy is in.
      setTimeout(() => {
        if (d.open) {
          d.close();
          openPause();
        }
      }, 60);
    }, t("Language"));
    d.append(
      h,
      saved,
      el("h3", t("Language")),
      switcher,
      btn(t("Resume"), () => d.close(), "s03-btn primary resume"),
      btn(t("Gallery"), () => (d.close(), openGallery()), "s03-btn gallery"),
      btn(t("Bonds"), () => (d.close(), openBonds()), "s03-btn bonds"),
      btn(t("Exit"), () => (d.close(), exit()), "s03-btn ghost exit"),
    );
    d.onclose = () => d.remove();
    root.append(d);
    d.showModal();
  }
  await boot();
  const api = () => dispose();
  api.relang = relang;
  return api;
}
