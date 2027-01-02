// Lane N: Honest Canonical Character Dossier, W2 Unlocked Comic-Moment Collector,
// and Harmonized MC_F02 Portrait Resolver.
// Strictly non-destructive and localized in VI, EN, ZH, ID with zero em dashes.

import { evaluateW2McCompatibility } from "../episode/w2_mc_system.js";
import { isPass5EnabledForStory, getPass5LibraryCoverUrl } from "../episode/w2_pass5_presentation.js";

const HISTORICAL_TABS = new Set([1, 2, 10]);
const HISTORICAL_STORY_PREFIX_RE = /^w2_(?:ct_|w2_01[6-9]$)/i;
const MISMATCHED_MC_F02_URL_RE = /(?:^|\/)(?:w2_ct_03|w2_w2_042)\/MC_F02_/i;
const HARMONIZED_MC_F02_HISTORICAL = "static/assets/w2_pass5/shared_mc/MC_F02_historical.webp";
const HARMONIZED_MC_F02_MODERN = "static/assets/w2_pass5/shared_mc/MC_F02_modern.webp";

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

const DOSSIER_CSS = `
.w2-canonical-dossier{margin:0 0 1.15rem;padding:1rem 1.1rem;border-radius:16px;background:linear-gradient(155deg,rgba(18,23,36,.92),rgba(28,34,50,.88));border:1px solid rgba(var(--w2-accent-rgb,212,175,55),.36);color:#f8f4ee;box-shadow:0 12px 28px rgba(0,0,0,.22)}
.w2-canonical-dossier.is-compact{margin:.65rem 0 .95rem;padding:.75rem .9rem}
.w2-canonical-dossier summary{cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:.65rem;font-weight:700;font-size:.92rem;color:var(--w2-accent,#f7c96b)}
.w2-canonical-dossier summary::-webkit-details-marker{display:none}
.w2-dossier-head{display:grid;grid-template-columns:84px minmax(0,1fr);gap:.9rem;align-items:center;margin-bottom:.8rem}
.w2-canonical-dossier.is-compact .w2-dossier-head{grid-template-columns:60px minmax(0,1fr);gap:.7rem;margin:.6rem 0 .65rem}
.w2-dossier-thumb{position:relative;aspect-ratio:16/10;border-radius:10px;overflow:hidden;background:rgba(10,13,20,.75);border:1px solid rgba(255,255,255,.16)}
.w2-dossier-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.w2-dossier-badge{display:inline-flex;align-items:center;padding:.18rem .56rem;border-radius:999px;font-size:.72rem;font-weight:700;letter-spacing:.02em;background:rgba(var(--w2-accent-rgb,212,175,55),.2);color:var(--w2-accent,#f7c96b);border:1px solid rgba(var(--w2-accent-rgb,212,175,55),.45);margin-bottom:.3rem}
.w2-dossier-title{margin:0;font-size:1rem;line-height:1.3;color:#fffaf2}
.w2-dossier-role{margin:.2rem 0 0;font-size:.82rem;line-height:1.42;color:rgba(248,244,238,.8)}
.w2-dossier-pills{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:.55rem}
.w2-dossier-pill{padding:.6rem .72rem;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);display:flex;flex-direction:column;gap:.2rem}
.w2-dossier-pill strong{font-size:.8rem;color:var(--w2-accent,#f7c96b);letter-spacing:.01em}
.w2-dossier-pill span{font-size:.79rem;line-height:1.42;color:rgba(248,244,238,.84)}
.w2-dossier-pronoun-note{margin:.6rem 0 0;padding:.48rem .68rem;border-radius:10px;background:rgba(247,201,107,.1);border:1px solid rgba(247,201,107,.32);font-size:.78rem;line-height:1.42;color:#f8ebd0}
`;

let dossierCssInjected = false;
export function ensureDossierCss() {
  if (typeof document === "undefined") return;
  if (dossierCssInjected || document.querySelector("[data-w2-dossier-css]")) {
    dossierCssInjected = true;
    return;
  }
  const style = document.createElement("style");
  style.dataset.w2DossierCss = "";
  style.textContent = DOSSIER_CSS;
  document.head.append(style);
  dossierCssInjected = true;
}

const DOSSIER_COPY = Object.freeze({
  badgeComic: {
    vi: "Hồ sơ nguyên tác · Truyện tranh 1:1",
    en: "Canonical Dossier · 1:1 Comic Panels",
    zh: "原作设定档案 · 1:1 漫画分镜",
    id: "Profil Kanonik · Panel Komik 1:1",
  },
  badgeStory: {
    vi: "Hồ sơ nhân vật nguyên tác",
    en: "Canonical Character Dossier",
    zh: "原作主角档案",
    id: "Profil Tokoh Kanonik",
  },
  summaryToggle: {
    vi: "Hồ sơ nhân vật nguyên tác: điều gì thay đổi khi bạn chọn MC?",
    en: "Canonical Character Dossier: what changes with your MC choice?",
    zh: "原作主角说明：选择形象会影响哪些内容？",
    id: "Profil Kanonik: apa yang berubah saat kamu memilih MC?",
  },
  heading: {
    vi: "Nhân vật nguyên tác & Vai diễn của bạn",
    en: "Canonical Protagonist & Your Role",
    zh: "原作主角与你的化身",
    id: "Tokoh Utama Kanonik & Peranmu",
  },
  pillPanelsTitle: {
    vi: "Khung tranh 16:9",
    en: "Comic Panels",
    zh: "16:9 漫画画面",
    id: "Panel Komik",
  },
  pillPanelsBody: {
    vi: "Hiển thị nhân vật chính và dàn diễn viên nguyên tác được vẽ riêng cho bộ truyện này.",
    en: "Shows the canonical illustrated protagonist and cast painted for this story.",
    zh: "16:9 分镜呈现为本作专门绘制的原作主角与角色群像。",
    id: "Menampilkan tokoh utama kanonik dan para pemeran yang digambar khusus untuk cerita ini.",
  },
  pillAvatarTitle: {
    vi: "Avatar & Tên của bạn",
    en: "Your Avatar & Name",
    zh: "你的头像与姓名",
    id: "Avatar & Namamu",
  },
  pillAvatarBody: {
    vi: "Cập nhật ảnh đại diện khung thoại HUD, bảng tên cá nhân và thẻ tổng kết cuối truyện.",
    en: "Updates your HUD speaker portrait, custom nameplates, and ending receipt.",
    zh: "同步更新对话栏 HUD 头像徽章、自定义称呼与结局纪念卡。",
    id: "Memperbarui potret dialog HUD, nama kustom, dan kartu hasil akhir.",
  },
  pillChoicesTitle: {
    vi: "Lựa chọn & Chỉ số",
    en: "Choices & Stats",
    zh: "抉择与数值",
    id: "Pilihan & Statistik",
  },
  pillChoicesBody: {
    vi: "Mọi quyết định đều thay đổi chỉ số trực tiếp, thiện cảm nhân vật và kết cục mở khóa.",
    en: "Every decision changes live stats, character bonds, and unlocked endings.",
    zh: "每次决定都会实时影响属性、人物羁绊与解锁结局。",
    id: "Setiap keputusan mengubah statistik langsung, hubungan tokoh, dan akhir yang terbuka.",
  },
  fixedPronounFallback: {
    vi: "Lưu ý xưng hô: Lời thoại gốc theo vai nhân vật nguyên tác; lựa chọn và chỉ số hoàn toàn thuộc về bạn.",
    en: "Script pronoun note: Authored dialogue follows the canonical protagonist role while all choices and stats are yours.",
    zh: "称谓说明：剧本对白沿用原作角色身份，但所有选择与数值均由你决定。",
    id: "Catatan sapaan: Dialog naskah mengikuti peran kanonik, sementara semua pilihan dan statistik tetap milikmu.",
  },
});

function dtext(key, lang) {
  const l = ["vi", "en", "zh", "id"].includes(lang) ? lang : "en";
  return DOSSIER_COPY[key]?.[l] || DOSSIER_COPY[key]?.en || key;
}

/**
 * Resolve a harmonized painterly MC_F02 portrait asset when the story's current URL
 * points to a mismatched white-background cartoon MC_F02 asset (w2_ct_03 / w2_w2_042).
 *
 * Always returns both `url` and `fallbackUrl` so callers can attach graceful `onerror` fallback.
 */
export function resolveHarmonizedMcAsset(storyId, assetId, currentUrl, meta = null) {
  if (typeof assetId !== "string" || !assetId.startsWith("MC_F02")) {
    return { url: currentUrl || null, fallbackUrl: currentUrl || null, harmonized: false };
  }
  const urlStr = typeof currentUrl === "string" ? currentUrl : "";
  const isMismatchedUrl = MISMATCHED_MC_F02_URL_RE.test(urlStr);
  const isTargetStory = storyId === "w2_ct_03" || storyId === "w2_w2_042";
  if (!isMismatchedUrl && !isTargetStory) {
    return { url: currentUrl || null, fallbackUrl: currentUrl || null, harmonized: false };
  }
  const tabNum = Number(meta?.tabNum ?? meta?.tab ?? 0);
  const isHistorical =
    tabNum > 0
      ? HISTORICAL_TABS.has(tabNum)
      : HISTORICAL_STORY_PREFIX_RE.test(String(storyId || ""));
  const targetRel = isHistorical ? HARMONIZED_MC_F02_HISTORICAL : HARMONIZED_MC_F02_MODERN;
  const resolved =
    typeof document !== "undefined" && document.baseURI
      ? new URL(targetRel, document.baseURI).href
      : targetRel;
  return {
    url: resolved,
    fallbackUrl: currentUrl || null,
    harmonized: true,
    variant: isHistorical ? "historical" : "modern",
  };
}

/**
 * Render the Honest Canonical Character Dossier card explaining what stays canonical
 * (16:9 comic panels & authored script role) versus what customizes (HUD avatar badge,
 * protagonist display name, personal dossier identity, live stats, bonds, and endings).
 */
export function renderCanonicalDossierCard({
  storyId,
  meta,
  manifest,
  lang = "vi",
  run = null,
  compact = false,
  localizedPremise = "",
} = {}) {
  ensureDossierCss();
  const isComic = Boolean(meta?.comicReady || isPass5EnabledForStory(storyId));
  const tag = compact ? "details" : "section";
  const card = el(tag, null, "w2-canonical-dossier" + (compact ? " is-compact" : ""));
  card.dataset.storyId = storyId || meta?.storyId || "";
  card.dataset.comic = String(isComic);
  card.dataset.lang = lang;
  if (compact) {
    card.open = true;
    card.append(el("summary", dtext("summaryToggle", lang)));
  }

  const head = el("div", null, "w2-dossier-head");
  const thumbWrap = el("div", null, "w2-dossier-thumb");
  const coverRec = manifest?.assets?.COVER_W2 || manifest?.assets?.COVER_S03;
  const coverSrc =
    (typeof coverRec === "string" ? coverRec : coverRec?.thumb || coverRec?.src) ||
    (isComic ? getPass5LibraryCoverUrl(storyId) : null);
  if (coverSrc) {
    const img = el("img");
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.src = coverSrc;
    img.onerror = () => {
      img.remove();
    };
    thumbWrap.append(img);
  }

  const info = el("div", null, "w2-dossier-info");
  info.append(
    el("span", dtext(isComic ? "badgeComic" : "badgeStory", lang), "w2-dossier-badge"),
    el("h3", dtext("heading", lang), "w2-dossier-title"),
  );
  const roleSummary =
    (typeof localizedPremise === "string" && localizedPremise.trim()) ||
    (lang === "vi"
      ? meta?.premise?.vi || meta?.trope
      : lang === "id"
        ? meta?.premise?.id || meta?.title?.id || meta?.title?.en || meta?.trope
        : meta?.premise?.[lang] || meta?.title?.[lang] || meta?.title?.en || meta?.trope) ||
    meta?.premise?.vi ||
    meta?.title?.vi ||
    "";
  if (roleSummary) {
    const clipped = roleSummary.length > 130 ? roleSummary.slice(0, 127).trimEnd() + "..." : roleSummary;
    info.append(el("p", clipped, "w2-dossier-role"));
  }
  head.append(thumbWrap, info);

  const pills = el("ul", null, "w2-dossier-pills");
  const items = [
    ["panels", dtext("pillPanelsTitle", lang), dtext("pillPanelsBody", lang)],
    ["avatar", dtext("pillAvatarTitle", lang), dtext("pillAvatarBody", lang)],
    ["choices", dtext("pillChoicesTitle", lang), dtext("pillChoicesBody", lang)],
  ];
  for (const [key, title, body] of items) {
    const li = el("li", null, "w2-dossier-pill");
    li.dataset.dossierPill = key;
    li.append(el("strong", title), el("span", body));
    pills.append(li);
  }

  card.append(head, pills);

  // Check if story script has fixed canonical gender pronouns
  const compatProbe = evaluateW2McCompatibility(storyId, run?.mcId || "MC_M01", lang);
  if (compatProbe && compatProbe.canonicalGender !== "neutral_or_flexible") {
    const noteText =
      lang === "vi" || lang === "en"
        ? (compatProbe.note || dtext("fixedPronounFallback", lang))
        : dtext("fixedPronounFallback", lang);
    const pronounNote = el("p", noteText, "w2-dossier-pronoun-note");
    pronounNote.dataset.canonicalGender = compatProbe.canonicalGender;
    card.append(pronounNote);
  }

  return card;
}

/**
 * Collect real unlocked + locked illustrated moments for a W2 story gallery.
 * Combines traditional graph.cgIds and 1 highlight comic panel per chapter in meta.totalChapters.
 */
export function collectW2GalleryMoments({
  storyId,
  meta,
  manifest,
  graph,
  storySlot = {},
  run = null,
} = {}) {
  const unlockedCgs = new Set([
    ...(Array.isArray(storySlot?.cgs) ? storySlot.cgs : []),
    ...(Array.isArray(run?.cgs) ? run.cgs : []),
  ]);
  const openedChapters = new Set(
    (Array.isArray(storySlot?.opened) ? storySlot.opened : [])
      .map((n) => Number(n))
      .filter((n) => Number.isFinite(n) && n > 0),
  );
  const currentChapter = Number(run?.chapter || 0);
  if (currentChapter > 0) {
    for (let c = 1; c <= currentChapter; c++) openedChapters.add(c);
  }

  const assetsObj = manifest?.assets && !Array.isArray(manifest.assets) ? manifest.assets : {};
  const assetEntries = Object.entries(assetsObj);

  // Index first highlight comic panel per chapter from manifest assets
  const panelByChapter = new Map();
  const chRe = /_CH0?(\d{1,2})(?:_|$)/i;
  for (const [aid, rec] of assetEntries) {
    if (!rec || typeof rec !== "object") continue;
    const src = rec.src || rec.url;
    if (!src || typeof src !== "string" || src.startsWith("data:image/svg")) continue;
    if (rec.type && rec.type !== "cg" && rec.type !== "bg") continue;
    const m = chRe.exec(aid);
    if (!m) continue;
    const chNum = Number(m[1]);
    if (!Number.isFinite(chNum) || chNum <= 0) continue;
    const prev = panelByChapter.get(chNum);
    const isNativeP = /_P\d+$/i.test(aid);
    const isSheet = /_S\d+$/i.test(aid) && !isNativeP;
    const score = (rec.type === "cg" ? 4 : 1) + (rec.pass5Verified ? 2 : 0) + (isNativeP ? 2 : isSheet ? 1 : 0);
    if (!prev || score > prev.score) {
      const thumb = rec.thumb || src;
      const quadSuffix = isSheet && !src.includes("#q") ? "#q0" : "";
      panelByChapter.set(chNum, {
        assetId: aid,
        src: src + quadSuffix,
        thumb: thumb + quadSuffix,
        isQuad: Boolean(quadSuffix || src.includes("#q")),
        score,
      });
    }
  }

  const items = [];
  const seenIds = new Set();
  const artMap = {};
  const thumbMap = {};
  const titles = {};

  // 1. Traditional graph.cgIds (if any)
  for (const cgId of Array.isArray(graph?.cgIds) ? graph.cgIds : []) {
    if (!cgId || seenIds.has(cgId)) continue;
    const rec = assetsObj[cgId];
    const src = typeof rec === "string" ? rec : rec?.src || rec?.url || null;
    const thumb = typeof rec === "string" ? rec : rec?.thumb || src;
    seenIds.add(cgId);
    const open = unlockedCgs.has(cgId);
    if (src) artMap[cgId] = src;
    if (thumb) thumbMap[cgId] = thumb;
    items.push({
      id: cgId,
      storyId: storyId || meta?.storyId || "",
      chapter: null,
      title: meta?.assetsMeta?.cgs?.[cgId]?.title || cgId,
      url: src,
      thumbUrl: thumb,
      unlocked: open,
      isQuad: Boolean(src && src.includes("#q")),
    });
    titles[cgId] = meta?.assetsMeta?.cgs?.[cgId]?.title || cgId;
  }

  // 2. Chapter comic moments (1 highlight per chapter in meta.totalChapters)
  const totalChapters = Number(meta?.totalChapters || graph?.totalChapters || 0);
  const chaptersIndex = Array.isArray(meta?.chaptersIndex) ? meta.chaptersIndex : [];
  const coverRec = assetsObj.COVER_W2 || assetsObj.COVER_S03;
  const coverSrc = typeof coverRec === "string" ? coverRec : coverRec?.src || coverRec?.url || null;
  const coverThumb = typeof coverRec === "string" ? coverRec : coverRec?.thumb || coverSrc;

  for (let ch = 1; ch <= totalChapters; ch++) {
    const panel = panelByChapter.get(ch);
    const useCover = !panel && ch === 1 && coverSrc && !coverSrc.startsWith("data:image/svg");
    if (!panel && !useCover) continue;
    const id = panel ? panel.assetId : "COVER_W2";
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    const chMeta = chaptersIndex.find((c) => Number(c?.chapter) === ch);
    const chTitle = chMeta?.title ? `Ch. ${String(ch).padStart(2, "0")} · ${chMeta.title}` : `Ch. ${String(ch).padStart(2, "0")}`;
    const open = openedChapters.has(ch) || unlockedCgs.has(id);
    const src = panel ? panel.src : coverSrc;
    const thumb = panel ? panel.thumb : coverThumb;
    artMap[id] = src;
    thumbMap[id] = thumb;
    titles[id] = chTitle;
    items.push({
      id,
      storyId: storyId || meta?.storyId || "",
      chapter: ch,
      title: chTitle,
      url: src,
      thumbUrl: thumb,
      unlocked: open,
      isQuad: Boolean(panel?.isQuad),
    });
  }

  const ids = items.map((it) => it.id);
  const unlockedIds = items.filter((it) => it.unlocked).map((it) => it.id);
  return {
    items,
    ids,
    unlockedIds,
    titles,
    cgArt: (id, wantThumb = false) => (wantThumb ? thumbMap[id] || artMap[id] : artMap[id] || thumbMap[id]) || null,
  };
}
