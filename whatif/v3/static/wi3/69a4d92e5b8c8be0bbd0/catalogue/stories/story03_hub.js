// Story 03 Dossier in the Dream Life catalogue: synopsis, the six court
// figures, the CG Gallery, today's free chapters and the entry to the MC
// Starter Selection. Works before Slice A data lands, using META fallbacks.
import { STORY_ID, META, S03_NPCS, pick, loadGraph, loadManifest, assetUrl } from "./story03_loader.js";
import { s03Css, localize, langSwitch, activeLang, storyArt, memoryImage } from "../../episode/s03_player.js";
import { s03Allowance } from "../../episode/commands.js";
import { npcFallback } from "../../episode/s03_copy.js";
import { confirmRestart } from "../../episode/s03_surfaces.js";
import { CgGallery } from "../../episode/modals/cg_gallery.js";

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function link(text, href, cls) {
  const a = el("a", text, cls);
  a.href = href;
  return a;
}

export async function renderS03Hub(root, ctx, { back } = {}) {
  await s03Css();
  let lang = activeLang(ctx);
  const signal = ctx.signal;
  let graph = null,
    manifest = { assets: {} },
    view = null;
  try {
    [graph, manifest] = await Promise.all([loadGraph(signal), loadManifest(signal)]);
    manifest = storyArt(manifest, graph);
  } catch (error) {
    if (signal?.aborted) return;
    throw error;
  }
  try {
    view = (await ctx.store?.s03Seed?.()) || (await ctx.store?.read?.()) || null;
  } catch {}
  if (signal?.aborted || !root.isConnected) return;
  const L = await localize(lang);
  const t = L.t;
  const run = view?.s03?.runs?.[STORY_ID];
  const page = el("section", null, "s03-hub");
  page.lang = lang === "zh" ? "zh-CN" : lang;
  page.dataset.lang = lang;
  root.dataset.view = "story";
  const hero = el("header", null, "s03-hub-hero");
  const cover = assetUrl(manifest, "COVER_S03") || assetUrl(manifest, "CG_S03_01");
  if (cover) {
    const img = el("img");
    img.alt = "";
    img.src = cover;
    img.onerror = () => img.remove();
    hero.append(img);
  }
  const copy = el("div", null, "copy");
  const title = graph?.titleKey && L.has(graph.titleKey) ? L.text(graph.titleKey) : pick(META.title, lang);
  const premise = graph?.summaryKey && L.has(graph.summaryKey) ? L.text(graph.summaryKey) : pick(META.premise, lang);
  const metaRow = el("div", null, "s03-hub-meta-row");
  metaRow.append(el("p", t("Campaign"), "meta"));
  if (view) {
    const a = s03Allowance(view, view.zone || Intl.DateTimeFormat().resolvedOptions().timeZone, Date.now());
    const allowance = el("p", t("Free chapters today: {n} of {m}", { n: a.remaining, m: a.limit }), "s03-allowance");
    const coins = el("p", t("Balance {n}", { n: view.balance ?? 0 }), "s03-coins amount");
    coins.dataset.balance = String(view.balance ?? 0);
    metaRow.append(allowance, coins);
  }
  copy.append(
    el("small", t("Featured"), "badge"),
    el("h1", title),
    el("p", premise, "s03-hub-premise"),
    metaRow,
  );
  const actions = el("div", null, "actions s03-hub-dock");
  const enter = link(
    run?.status === "completed" && run.flags?.ENDING ? t("Receipt") : run ? t("Continue Chapter {n}", { n: run.chapter }) : t("Enter the palace"),
    "#/dreamlife/play/" + STORY_ID,
    "s03-btn primary s03-enter",
  );
  const gallery = el("button", t("Gallery"), "s03-btn s03-hub-gallery");
  gallery.type = "button";
  gallery.onclick = () =>
    CgGallery(document.body.querySelector(".s03-hub") || root, {
      unlocked: view?.s03?.cgs || [],
      L,
      cgArt: (id, thumb) => memoryImage(manifest, id, thumb, run, view?.s03?.memoryCast),
    });
  actions.append(enter, gallery);
  if (run) {
    const restart = el("button", t("Restart"), "s03-btn ghost restart");
    restart.type = "button";
    restart.onclick = () => confirmRestart(page, L, run, () => enter.click());
    actions.append(restart);
  }
  hero.append(copy);
  const court = el("section", null, "s03-court");
  court.append(el("h2", t("Meet the court")));
  const list = el("ul");
  const cast = graph?.cast?.length ? graph.cast : S03_NPCS.map((id) => ({ id }));
  for (const npc of cast) {
    const li = el("li");
    li.dataset.npc = npc.id;
    const face = el("span", null, "face");
    const portrait = npc.id + "_neutral";
    const full = assetUrl(manifest, portrait) || assetUrl(manifest, (npc.spriteBase || npc.id) + "_neutral") || assetUrl(manifest, npc.spriteBase);
    const src = assetUrl(manifest, portrait, null, "thumb") || full;
    if (src) {
      const img = el("img");
      img.alt = "";
      img.src = src;
      img.onerror = () => {
        if (full && img.src !== full) { img.src = full; return; }
        img.remove();
        face.textContent = Array.from(L.name(npc.id, graph))[0];
      };
      face.append(img);
    } else face.textContent = Array.from(L.name(npc.id, graph) || npcFallback(npc.id, lang))[0];
    li.append(face, el("strong", L.name(npc.id, graph)));
    if (npc.roleKey && L.has(npc.roleKey)) li.append(el("small", L.text(npc.roleKey)));
    list.append(li);
  }
  court.append(list);
  const nav = el("nav", null, "s03-hub-nav");
  nav.append(link(t("Back"), back || "#/dreamlife/library", "s03-btn ghost"));
  nav.append(
    langSwitch(lang, (l) => {
      try {
        ctx.setLang?.(l);
      } catch {}
    }, t("Language")),
  );
  const map = assetUrl(manifest, "MAP_S03_01");
  if (map) {
    const atlas = el("details", null, "s03-atlas");
    const img = el("img");
    img.loading = "lazy";
    img.src = map;
    img.alt = L.text("MAP_S03_01.name");
    atlas.append(el("summary", img.alt), img);
    page.append(nav, hero, court, atlas, actions);
  } else page.append(nav, hero, court, actions);
  root.replaceChildren(page);
  if (page.isConnected) {
    const heading = page.querySelector("h1");
    heading.tabIndex = -1;
    heading.dataset.routeFocus = "true";
    heading.focus({preventScroll:true});
  }
}
