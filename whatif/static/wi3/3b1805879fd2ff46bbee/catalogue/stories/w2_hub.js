// W2 Dreamlife 9-Genre Full Campaign Directory & Per-Story Dossier Hub.
// Renders alongside s03Banner without mutating listStories() or ul.posters.
import { loadW2Index, getCachedW2Index, loadW2StoryMeta, prefetchW2Pack1, resolveW2AssetUrl } from "./w2_loader.js";
import { STORY_ID as S03_ID, assetUrl } from "./story03_loader.js";
import { s03Css, localize, langSwitch, activeLang } from "../../episode/s03_player.js";
import { s03Allowance } from "../../episode/commands.js";
import { confirmRestart } from "../../episode/s03_surfaces.js";
import { CgGallery } from "../../episode/modals/cg_gallery.js";
import { applyStoryVisualIdentity, synthesizeW2CoverUrl } from "../../episode/w2_art_director.js";
import { getPass5LibraryCoverUrl, isPass5EnabledForStory } from "../../episode/w2_pass5_presentation.js";

let dossierModPromise = null;
function loadDossierMod() {
  if (!dossierModPromise) {
    dossierModPromise = import("../../editorial/dossier.js").catch(() => null);
  }
  return dossierModPromise;
}

let fateModPromise = null;
function loadFateMod() {
  if (!fateModPromise) {
    fateModPromise = import("../../fate/index.js").catch(() => null);
  }
  return fateModPromise;
}

let receiptModPromise = null;
function loadReceiptMod() {
  if (!receiptModPromise) {
    receiptModPromise = import("../../receipt/index.js").catch(() => null);
  }
  return receiptModPromise;
}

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

const W2_CAT_CSS = `
.w3-cat:has(.w2-campaign-shelf){padding-bottom:6.5rem}
.w2-campaign-shelf{margin:1.75rem 0 5.5rem;padding:1.35rem;border-radius:18px;background:linear-gradient(155deg,rgba(16,20,30,.92),rgba(24,30,44,.86));border:1px solid rgba(212,175,55,.24);box-shadow:0 18px 42px rgba(0,0,0,.28)}
.s03-hub.w2-hub{padding-bottom:6.5rem}
.s03-hub.w2-hub .s03-hub-dock{position:static;margin:0 0 1.25rem;border-radius:14px;border-bottom:1px solid rgba(212,175,55,.45)}
.s03-hub.w2-hub .s03-court{margin-bottom:1rem}
.s03-hub.w2-hub .s03-atlas{margin-bottom:2rem}
.wi3.s03-episode[data-w2-theme] > .s03-cg[data-cg]{align-self:stretch;justify-self:stretch;width:100%;height:100%}
.w2-shelf-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:1rem;margin-bottom:1rem}
.w3-cat .w2-shelf-titles h2,.w2-shelf-titles h2{margin:0;font-size:clamp(1.2rem,2.2vw,1.55rem);color:#f8f4ee;letter-spacing:.01em}
.w2-shelf-sub{margin:.25rem 0 0;font-size:.9rem;color:rgba(248,244,238,.72)}
.w2-shelf-search{min-width:min(100%,270px);min-height:44px;padding:.58rem .95rem;border-radius:999px;border:1px solid rgba(248,244,238,.22);background:rgba(10,13,20,.75);color:#f8f4ee;font-size:1rem}
.w2-genre-pills{display:flex;flex-wrap:wrap;gap:.45rem;margin-bottom:1.15rem}
.w2-genre-pill{min-height:44px;display:inline-flex;align-items:center;padding:.48rem .88rem;border-radius:999px;border:1px solid rgba(248,244,238,.18);background:rgba(255,255,255,.05);color:rgba(248,244,238,.86);font-size:.82rem;cursor:pointer;transition:background 160ms ease,border-color 160ms ease,color 160ms ease}
.w2-genre-pill[aria-pressed="true"],.w2-genre-pill:hover{background:rgba(212,175,55,.22);border-color:rgba(212,175,55,.68);color:#fff9eb}
.w2-story-grid{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,268px),1fr));gap:1rem}
.w2-story-card{display:flex;flex-direction:column;height:100%;border-radius:14px;overflow:hidden;text-decoration:none;color:#f8f4ee;background:linear-gradient(170deg,var(--w2-dark,#14161d),var(--w2-deep,#1b2a4a));border:1px solid rgba(var(--w2-accent-rgb,212,175,55),.34);transition:transform 170ms ease,box-shadow 170ms ease,border-color 170ms ease}
.w2-story-card:hover,.w2-story-card:focus-visible{transform:translateY(-2px);border-color:var(--w2-accent,#d4af37);box-shadow:0 12px 28px rgba(0,0,0,.38)}
.w2-card-art{position:relative;aspect-ratio:3/2;background:var(--w2-dark,#14161d);overflow:hidden}
.w2-card-art img{width:100%;height:100%;object-fit:cover;display:block}
.w2-code-badge,.w2-lang-badge{position:absolute;top:.55rem;padding:.2rem .52rem;border-radius:999px;font-size:.72rem;font-weight:600;backdrop-filter:blur(8px)}
.w2-code-badge{left:.55rem;background:rgba(12,14,22,.82);color:var(--w2-accent,#d4af37);border:1px solid rgba(var(--w2-accent-rgb,212,175,55),.45)}
.w2-lang-badge{right:.55rem;background:rgba(12,14,22,.78);color:#f5f0e6}
.w2-card-body{display:flex;flex-direction:column;flex:1;padding:.85rem .95rem .95rem;gap:.35rem}
.w3-cat .w2-card-body h3,.w2-card-body h3{margin:0;font-size:1rem;line-height:1.32;color:var(--w2-light,#f8f4ee)}
.w2-card-sub{margin:0;font-size:.78rem;color:var(--w2-accent,#d4af37);opacity:.92}
.w2-card-premise{margin:.15rem 0 .35rem;font-size:.82rem;line-height:1.45;color:rgba(248,244,238,.78);flex:1}
.w2-card-foot{display:flex;align-items:center;justify-content:space-between;gap:.5rem;padding-top:.5rem;border-top:1px solid rgba(255,255,255,.09);font-size:.76rem}
.w2-card-meta{color:rgba(248,244,238,.68)}
.w2-card-cta{color:var(--w2-accent,#d4af37);font-weight:600}
.w2-card-cta.active{color:#86efac}
.w2-hub-en-title{margin:-.25rem 0 .45rem;font-size:1rem;color:var(--w2-accent,#d4af37)}
.w2-hub-lang-note{margin:.35rem 0;font-size:.83rem;color:rgba(248,244,238,.76)}
.w2-palette-bar{display:flex;gap:.4rem;margin:.4rem 0 .6rem}
.w2-swatch{width:22px;height:10px;border-radius:999px;border:1px solid rgba(255,255,255,.25)}
.s03-episode[data-w2-theme] .s03-btn.primary{background:linear-gradient(135deg,var(--w2-primary,#a4243b),rgba(var(--w2-primary-rgb,164,36,59),.84));border-color:rgba(var(--w2-accent-rgb,212,175,55),.62)}
.s03-episode[data-w2-theme] .s03-reader{border-top-color:rgba(var(--w2-accent-rgb,212,175,55),.38)}
.s03-episode[data-w2-theme] .s03-speaker{color:var(--w2-accent,#d4af37)}
.s03-episode[data-w2-theme="system-chronicle"] .s03-speaker,.s03-episode[data-w2-theme="noir-dossier"] .s03-decision-stats{font-family:"IBM Plex Mono",ui-monospace,monospace;letter-spacing:.03em}
.s03-episode[data-w2-theme="crimson-imperial"] .s03-title,.s03-episode[data-w2-theme="celestial-jade"] .s03-title,.s03-episode[data-w2-theme="gothic-cathedral"] .s03-title{font-family:Georgia,"Noto Serif",serif}
`;

let w2CssLoaded = false;
export function ensureW2CatalogueCss() {
  if (w2CssLoaded || document.querySelector("[data-w2-cat-css]")) {
    w2CssLoaded = true;
    return;
  }
  const styleEl = document.createElement("style");
  styleEl.dataset.w2CatCss = "";
  styleEl.textContent = W2_CAT_CSS;
  document.head.append(styleEl);
  w2CssLoaded = true;
}

const COPY = {
  heading: {
    vi: "Kho Chiến Dịch W2 · 9 Thể Loại",
    en: "W2 Campaign Vault · 9 Genres",
    zh: "W2 长篇剧场 · 九大题材",
    id: "Katalog Kampanye W2 · 9 Genre",
  },
  sub: {
    vi: "{s} truyện hoàn chỉnh · {c} chương tương tác đa nhánh",
    en: "{s} full interactive campaigns · {c} branching chapters",
    zh: "{s} 部完整互动长篇 · {c} 章多线剧情",
    id: "{s} cerita kampanye penuh · {c} bab bercabang",
  },
  all: { vi: "Tất cả (90)", en: "All (90)", zh: "全部 (90)", id: "Semua (90)" },
  searchPlaceholder: {
    vi: "Tìm mã truyện, tên truyện, trope...",
    en: "Search code, title, trope...",
    zh: "搜索编号、标题、设定...",
    id: "Cari kode, judul, tema...",
  },
  chaptersMeta: {
    vi: "{ch} chương · {end} kết cục",
    en: "{ch} ch · {end} endings",
    zh: "{ch} 章 · {end} 结局",
    id: "{ch} bab · {end} akhir",
  },
  viBadge: {
    vi: "Bản tiếng Việt đầy đủ",
    en: "Full Vietnamese script",
    zh: "完整越南语剧本",
    id: "Naskah lengkap Bahasa Vietnam",
  },
  viIdBadge: {
    vi: "VI · ID đầy đủ",
    en: "VI · ID full script",
    zh: "越语 · 印尼语完整版",
    id: "Naskah lengkap ID · VI",
  },
  quadBadge: {
    vi: "VI · EN · ZH · ID",
    en: "VI · EN · ZH · ID",
    zh: "VI · EN · ZH · ID",
    id: "VI · EN · ZH · ID",
  },
  quadVoicedBadge: {
    vi: "VI · EN · ZH · ID + Giọng đọc",
    en: "VI · EN · ZH · ID + Voiced",
    zh: "四语完整版 + 语音",
    id: "VI · EN · ZH · ID + Suara",
  },
  continueCh: {
    vi: "Tiếp tục Chương {n}",
    en: "Continue Ch. {n}",
    zh: "继续第 {n} 章",
    id: "Lanjut Bab {n}",
  },
  openDossier: {
    vi: "Mở hồ sơ & chọn MC",
    en: "Open dossier & cast MC",
    zh: "查看档案并选角",
    id: "Buka profil & pilih MC",
  },
  castHeading: {
    vi: "Dàn nhân vật chính",
    en: "Featured cast",
    zh: "核心人物",
    id: "Tokoh utama",
  },
  fateMapBtn: {
    vi: "Bản đồ định mệnh",
    en: "Fate Map",
    zh: "命运图谱",
    id: "Peta Takdir",
  },
};

function ctext(key, lang, vars) {
  const l = ["vi", "en", "zh", "id"].includes(lang) ? lang : "en";
  let s = COPY[key]?.[l] || COPY[key]?.en || key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
  return s;
}

let activeTabFilter = 0;
let activeSearch = "";

export function mountW2CampaignShelf(lang, snap, signal) {
  const host = el("section", null, "w2-campaign-shelf");
  ensureW2CatalogueCss();
  const cachedIdx = getCachedW2Index();
  if (cachedIdx) {
    renderShelf(host, cachedIdx, lang, snap);
    return host;
  }
  host.dataset.loading = "true";
  loadW2Index(signal)
    .then((idx) => {
      if (signal?.aborted || !host.isConnected) return;
      delete host.dataset.loading;
      renderShelf(host, idx, lang, snap);
    })
    .catch(() => {
      if (!signal?.aborted && host.isConnected) host.remove();
    });

  return host;
}

function renderShelf(host, idx, lang, snap) {
  host.replaceChildren();
  const stories = idx?.stories || [];
  if (!stories.length) return;
  if (activeTabFilter && !(idx.genres || []).some((g) => g.tabNum === activeTabFilter)) {
    activeTabFilter = 0;
  }
  const totalChapters = stories.reduce((acc, s) => acc + (s.chapters || 0), 0);

  const head = el("header", null, "w2-shelf-head");
  const titleWrap = el("div", null, "w2-shelf-titles");
  titleWrap.append(
    el("h2", ctext("heading", lang)),
    el("p", ctext("sub", lang, { s: stories.length, c: totalChapters }), "w2-shelf-sub"),
  );

  const searchInput = el("input", null, "w2-shelf-search");
  searchInput.type = "search";
  searchInput.placeholder = ctext("searchPlaceholder", lang);
  searchInput.setAttribute("aria-label", ctext("searchPlaceholder", lang));
  searchInput.value = activeSearch;
  head.append(titleWrap, searchInput);

  const tabs = el("nav", null, "w2-genre-pills");
  tabs.setAttribute("aria-label", "W2 Genres");
  const allBtn = el("button", `${ctext("all", lang).replace(/\(\d+\)/, `(${stories.length})`)}`, "w2-genre-pill");
  allBtn.type = "button";
  allBtn.dataset.w2Tab = "0";
  allBtn.setAttribute("aria-pressed", String(activeTabFilter === 0));
  allBtn.onclick = () => {
    activeTabFilter = 0;
    renderShelf(host, idx, lang, snap);
  };
  tabs.append(allBtn);

  for (const [gIdx, g] of (idx.genres || []).entries()) {
    const label = lang === "vi" ? g.labelVi : lang === "id" ? (g.labelId || g.labelEn) : g.labelEn;
    const b = el("button", `${gIdx + 1}. ${label} (${g.count})`, "w2-genre-pill");
    b.type = "button";
    b.dataset.w2Tab = String(g.tabNum);
    b.setAttribute("aria-pressed", String(activeTabFilter === g.tabNum));
    b.onclick = () => {
      activeTabFilter = g.tabNum;
      renderShelf(host, idx, lang, snap);
    };
    tabs.append(b);
  }

  const grid = el("ul", null, "w2-story-grid");
  const runsMap = snap?.s03?.runs || {};

  function populateGrid() {
    grid.replaceChildren();
    const q = activeSearch.trim().toLowerCase();
    const filtered = stories.filter((s) => {
      if (activeTabFilter && s.tabNum !== activeTabFilter) return false;
      if (!q) return true;
      const hay = `${s.code} ${s.title?.vi || ""} ${s.title?.en || ""} ${s.title?.id || ""} ${s.trope || ""} ${s.premise?.vi || ""} ${s.premise?.id || ""}`.toLowerCase();
      return hay.includes(q);
    });

    for (const s of filtered) {
      const li = el("li", null, "w2-story-item");
      const a = link("", `#/dreamlife/story/${s.storyId}`, "w2-story-card");
      a.dataset.w2Story = s.storyId;
      a.dataset.code = s.code;
      applyStoryVisualIdentity(a, s);

      const artWrap = el("div", null, "w2-card-art");
      const img = el("img");
      img.loading = "lazy";
      img.alt = "";
      const p5CoverUrl = isPass5EnabledForStory(s.storyId) ? getPass5LibraryCoverUrl(s.storyId) : null;
      if (s.storyId === S03_ID) {
        img.src = "static/assets/story03/cgs/thumb/CG_S03_01.webp";
        img.onerror = () => {
          img.onerror = null;
          img.src = synthesizeW2CoverUrl(s);
        };
      } else if (p5CoverUrl) {
        img.src = p5CoverUrl;
        img.onerror = () => {
          img.onerror = null;
          img.src = synthesizeW2CoverUrl(s);
        };
      } else {
        img.src = synthesizeW2CoverUrl(s);
      }
      artWrap.append(img);

      const codeBadge = el("span", s.code, "w2-code-badge");
      const isVoiced = s.voiced === true || s.storyId === S03_ID;
      const langBadge = el(
        "span",
        s.supportedLangs?.length >= 4
          ? ctext(isVoiced ? "quadVoicedBadge" : "quadBadge", lang)
          : s.supportedLangs?.includes("id")
            ? ctext("viIdBadge", lang)
            : ctext("viBadge", lang),
        "w2-lang-badge",
      );
      artWrap.append(codeBadge, langBadge);

      const body = el("div", null, "w2-card-body");
      const primaryTitle =
        lang === "vi"
          ? (s.title?.vi || s.title?.en)
          : lang === "id"
            ? (s.title?.id || s.title?.en || s.title?.vi)
            : lang === "zh"
              ? (s.title?.zh || s.title?.en || s.title?.vi)
              : (s.title?.en || s.title?.vi);
      const subTitle =
        lang === "vi"
          ? s.title?.en
          : lang === "id"
            ? (s.title?.en || s.title?.vi)
            : s.title?.vi;
      body.append(el("h3", primaryTitle));
      if (subTitle && subTitle !== primaryTitle) {
        body.append(el("p", subTitle, "w2-card-sub"));
      }
      const desc =
        (lang === "vi"
          ? (s.premise?.vi || s.trope || "")
          : lang === "id"
            ? (s.premise?.id || s.premise?.en || "")
            : lang === "zh"
              ? (s.premise?.zh || s.premise?.en || "")
              : (s.premise?.en || "")) || "";
      if (desc) body.append(el("p", desc.slice(0, 145) + (desc.length > 145 ? "..." : ""), "w2-card-premise"));

      const foot = el("div", null, "w2-card-foot");
      foot.append(
        el("span", ctext("chaptersMeta", lang, { ch: s.chapters, end: s.endingsCount }), "w2-card-meta"),
      );
      const savedRun = runsMap[s.storyId];
      const ctaText = savedRun
        ? ctext("continueCh", lang, { n: savedRun.chapter })
        : ctext("openDossier", lang);
      foot.append(el("span", ctaText, savedRun ? "w2-card-cta active" : "w2-card-cta"));
      body.append(foot);

      a.append(artWrap, body);
      li.append(a);
      grid.append(li);
    }
  }

  searchInput.oninput = () => {
    activeSearch = searchInput.value;
    populateGrid();
  };

  populateGrid();
  host.append(head, tabs, grid);
}

async function readStoreFast(store) {
  const cached = store?.peek?.();
  if (cached) return cached;
  try {
    return (await store?.s03Seed?.()) || (await store?.read?.()) || null;
  } catch {
    return null;
  }
}

export async function renderW2Hub(root, storyId, ctx, { back } = {}) {
  ensureW2CatalogueCss();
  const lang = activeLang(ctx);
  const signal = ctx.signal;
  const [, baseL, bundle, view, dossierMod, fateMod, receiptMod] = await Promise.all([
    s03Css(),
    localize(lang),
    loadW2StoryMeta(storyId, signal, lang),
    readStoreFast(ctx.store),
    loadDossierMod(),
    loadFateMod(),
    loadReceiptMod(),
  ]);
  if (signal?.aborted || !root.isConnected) return;

  const { meta, graph, manifest, localeMap } = bundle;
  const ov = bundle.localeOverlays?.[lang] || null;
  const ovStrings = ov?.strings || null;

  const t = baseL.t;
  const ovStats = ov?.statLabels || null;
  const L = {
    ...baseL,
    statLabel: (k) => (ovStats && Object.hasOwn(ovStats, k) ? ovStats[k] : graph?.statLabels?.[k] || baseL.t(k)),
    text: (k) => (ovStrings && Object.hasOwn(ovStrings, k) ? ovStrings[k] : localeMap[k] ?? baseL.text(k)),
    has: (k) => (!!ovStrings && Object.hasOwn(ovStrings, k)) || k in localeMap || baseL.has(k),
    name: (npcId) => (ovStrings && Object.hasOwn(ovStrings, `${npcId}.name`) ? ovStrings[`${npcId}.name`] : localeMap[`${npcId}.name`] || npcId),
  };

  const run = view?.s03?.runs?.[storyId];
  const storySlot = view?.s03?.byStory?.[storyId] || {};
  const page = el("section", null, "s03-hub w2-hub");
  page.lang = lang === "zh" ? "zh-CN" : lang;
  page.dataset.lang = lang;
  page.dataset.storyId = storyId;
  applyStoryVisualIdentity(page, meta);
  root.dataset.view = "story";

  const hero = el("header", null, "s03-hub-hero");
  const cover = assetUrl(manifest, "COVER_W2");
  if (cover) {
    const img = el("img");
    img.alt = "";
    img.src = cover;
    hero.append(img);
  }

  const copy = el("div", null, "copy");
  const metaRow = el("div", null, "s03-hub-meta-row");
  const genreLabel = ov?.meta?.genre || (lang === "vi" ? meta.genreVi : meta.genreEn);
  metaRow.append(
    el("p", `${meta.code} · ${genreLabel} · ${meta.totalChapters} ${lang === "id" ? "bab" : "ch"}`, "meta"),
  );
  if (view) {
    const a = s03Allowance(view, view.zone || Intl.DateTimeFormat().resolvedOptions().timeZone, Date.now());
    metaRow.append(
      el("p", t("Free chapters today: {n} of {m}", { n: a.remaining, m: a.limit }), "s03-allowance"),
      el("p", t("Balance {n}", { n: view.balance ?? 0 }), "s03-coins amount"),
    );
  }

  const endTotal = (meta.endingRoutes || []).length || 5;
  const langNote = el(
    "p",
    lang === "vi"
      ? `Kịch bản gốc tiếng Việt đầy đủ (${meta.totalChapters} chương, đa nhánh & ${endTotal} kết cục).`
      : lang === "id" && ov
        ? `Naskah lengkap Bahasa Indonesia (${meta.totalChapters} bab bercabang & ${endTotal} akhir).`
        : lang === "en" && ov
          ? `Full localized English script (${meta.totalChapters} branching chapters & ${endTotal} endings).`
          : lang === "zh" && ov
            ? `完整中文本地化剧本（${meta.totalChapters} 章多线剧情 · ${endTotal} 种结局）。`
            : `Authored in Vietnamese (${meta.totalChapters}-chapter branching script, ${endTotal} endings); HUD & controls follow your chosen language.`,
    "w2-hub-lang-note",
  );

  // Color palette swatches strip
  const swatchBar = el("div", null, "w2-palette-bar");
  for (const hex of [meta.palette?.primary, meta.palette?.accent, meta.palette?.deep, meta.palette?.light].filter(Boolean)) {
    const sw = el("span", null, "w2-swatch");
    sw.style.background = hex;
    sw.title = hex;
    swatchBar.append(sw);
  }

  const chWord = lang === "vi" ? "chương" : lang === "id" ? "bab" : "chapters";
  const cleanStyleBadge = `${genreLabel} · ${meta.totalChapters} ${chWord}`;
  const hubTitle = ov?.meta?.title || (lang === "id" ? meta.title?.id : null) || meta.title?.vi || meta.code;
  const hubSubTitle = ov?.meta?.subtitle || meta.title?.en || "";
  const hubPremise = ov?.meta?.premise || (lang === "id" ? meta.premise?.id : null) || meta.premise?.vi || meta.trope || "";
  copy.append(
    el("small", cleanStyleBadge, "badge"),
    el("h1", hubTitle),
    ...(hubSubTitle && hubSubTitle !== hubTitle ? [el("p", hubSubTitle, "w2-hub-en-title")] : []),
    el("p", hubPremise, "s03-hub-premise"),
    langNote,
    swatchBar,
    metaRow,
  );
  hero.append(copy);

  const actions = el("div", null, "actions s03-hub-dock");
  const enter = link(
    run?.status === "completed" && run.flags?.ENDING
      ? t("Receipt")
      : run
        ? t("Continue Chapter {n}", { n: run.chapter })
        : t("Begin Chapter 1"),
    "#/dreamlife/play/" + storyId,
    "s03-btn primary s03-enter",
  );
  const gallery = el("button", t("Gallery"), "s03-btn s03-hub-gallery");
  gallery.type = "button";
  gallery.onclick = () => {
    const moments = dossierMod?.collectW2GalleryMoments?.({
      storyId,
      meta,
      manifest,
      graph,
      storySlot,
      run,
    });
    if (moments && moments.ids.length) {
      CgGallery(page, {
        unlocked: moments.unlockedIds,
        ids: moments.ids,
        titles: moments.titles,
        enableFilter: true,
        L,
        cgArt: (id, thumb) =>
          moments.cgArt(id, thumb) || resolveW2AssetUrl(manifest, id, null, thumb ? "thumb" : "src"),
      });
      return;
    }
    CgGallery(page, {
      unlocked: storySlot.cgs || run?.cgs || [],
      ids: graph.cgIds,
      enableFilter: true,
      L,
      cgArt: (id) => resolveW2AssetUrl(manifest, id),
    });
  };
  actions.append(enter, gallery);
  if (fateMod?.openFateMapModal) {
    const fateBtn = el("button", ctext("fateMapBtn", lang), "s03-btn s03-hub-fatemap");
    fateBtn.type = "button";
    fateBtn.dataset.fateMapOpen = storyId;
    fateBtn.onclick = () => {
      fateMod.openFateMapModal({
        root: typeof document !== "undefined" && document.body ? document.body : page,
        storyId,
        meta,
        graph,
        run,
        storySlot,
        L,
        lang,
        triggerEl: fateBtn,
      });
    };
    actions.append(fateBtn);
  }
  if (run) {
    const restart = el("button", t("Restart"), "s03-btn ghost restart");
    restart.type = "button";
    restart.onclick = () => confirmRestart(page, L, run, () => enter.click());
    actions.append(restart);
  }

  const primaryCast = (meta.cast || []).filter((c) => !c.secondary);
  const displayCast = isPass5EnabledForStory(storyId)
    ? (meta.cast || []).slice(0, 6)
    : (primaryCast.length ? primaryCast : (meta.cast || [])).slice(0, 6);
  let court = null;
  if (displayCast.length > 0) {
    court = el("section", null, "s03-court");
    const courtTitle = [1, 8].includes(meta.tabNum) ? t("Meet the court") : ctext("castHeading", lang);
    court.append(el("h2", courtTitle));
    const list = el("ul");
    for (const npc of displayCast) {
      const li = el("li");
      li.dataset.npc = npc.id;
      const face = el("span", null, "face");
      const src = assetUrl(manifest, `${npc.id}_neutral`, null, "thumb");
      const npcName = L.name(npc.id);
      const npcRole = L.has(`${npc.id}.role`) ? L.text(`${npc.id}.role`) : (npc.role || npc.title || "");
      if (src) {
        const img = el("img");
        img.alt = "";
        img.src = src;
        face.append(img);
      } else {
        face.textContent = Array.from(npcName || "?")[0];
      }
      li.append(face, el("strong", npcName));
      if (npcRole) li.append(el("small", npcRole));
      list.append(li);
    }
    court.append(list);
  }

  const nav = el("nav", null, "s03-hub-nav");
  nav.append(
    link(t("Back"), back || "#/dreamlife/library", "s03-btn ghost"),
    langSwitch(lang, (l) => {
      try { ctx.setLang?.(l); } catch {}
    }, t("Language")),
  );

  const rawMapSrc = assetUrl(manifest, "MAP_S03_01");
  const mapSrc =
    isPass5EnabledForStory(storyId) && String(rawMapSrc || "").startsWith("data:image/svg")
      ? null
      : rawMapSrc;
  let atlas = null;
  if (mapSrc) {
    atlas = el("details", null, "s03-atlas");
    const img = el("img");
    img.loading = "lazy";
    img.src = mapSrc;
    img.alt = L.text("MAP_S03_01.name");
    atlas.append(el("summary", img.alt), img);
  }
  const dossierCard = dossierMod?.renderCanonicalDossierCard?.({
    storyId,
    meta,
    manifest,
    lang,
    run,
    compact: false,
    localizedPremise: ov?.meta?.premise || "",
  });
  const fateMapCard = fateMod?.renderFateMapCard?.({
    root: typeof document !== "undefined" && document.body ? document.body : page,
    storyId,
    meta,
    graph,
    run,
    storySlot,
    L,
    lang,
  });
  const crossModeShelf = receiptMod?.renderCrossModeShelf?.({
    fromMode: "w2",
    storyId,
    tabNum: meta.tabNum,
    lang,
  });
  page.append(
    nav,
    hero,
    actions,
    ...(dossierCard ? [dossierCard] : []),
    ...(fateMapCard ? [fateMapCard] : []),
    ...(court ? [court] : []),
    ...(atlas ? [atlas] : []),
    ...(crossModeShelf ? [crossModeShelf] : []),
  );

  root.replaceChildren(page);
  const heading = page.querySelector("h1");
  if (heading) {
    heading.tabIndex = -1;
    heading.dataset.routeFocus = "true";
    heading.focus({ preventScroll: true });
  }
  // Warm pack_01 in background after Hub renders so tapping Begin/Continue is instant.
  setTimeout(() => {
    if (!signal?.aborted) prefetchW2Pack1(bundle);
  }, 60);
}
