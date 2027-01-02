// Dedicated W2 Comic Reader helpers: adaptive sentence/word/grapheme pagination,
// editorial choice brief sidecar bridge, deduplicated adaptive R2 panel preload,
// text scale persistence, and read-only transcript/panel drawer.
// Strictly scoped to W2 stories (never used by frozen Story 03).

import { s03History, s03Lookup } from "./s03_engine.js";
import { parseW2ComicQuadrant, fastHashHex } from "./w2_pass5_presentation.js";

const TEXT_SCALE_KEY = "wi3:w2:textScale";
export const W2_READER_MODE_KEY = "wi3:w2:readerMode";

export const W2_READER_MODES = Object.freeze(["story", "cinema", "scroll"]);

export const W2_TEXT_SCALES = Object.freeze({
  normal: 1,
  large: 1.15,
  xlarge: 1.3,
});

const SCALE_ORDER = ["normal", "large", "xlarge"];
const MEMORY_STORAGE_FALLBACK = new Map();

function safeStorageGet(key, storage = null) {
  try {
    const store = storage || globalThis.localStorage;
    if (store && typeof store.getItem === "function") {
      const val = store.getItem(key);
      if (val != null) return val;
    }
  } catch {
    // Fallback to in-memory map when localStorage throws (private mode / denied)
  }
  return MEMORY_STORAGE_FALLBACK.has(key) ? MEMORY_STORAGE_FALLBACK.get(key) : null;
}

function safeStorageSet(key, value, storage = null) {
  MEMORY_STORAGE_FALLBACK.set(key, String(value));
  try {
    const store = storage || globalThis.localStorage;
    if (store && typeof store.setItem === "function") {
      store.setItem(key, String(value));
    }
  } catch {
    // Ignore storage write failures and rely on MEMORY_STORAGE_FALLBACK
  }
}

export function normalizeW2ReaderMode(mode) {
  if (mode === "webtoon") return "scroll";
  return W2_READER_MODES.includes(mode) ? mode : "story";
}

export function loadW2ReaderMode(storage = null) {
  return normalizeW2ReaderMode(safeStorageGet(W2_READER_MODE_KEY, storage));
}

export function saveW2ReaderMode(mode, storage = null) {
  const normalized = normalizeW2ReaderMode(mode);
  safeStorageSet(W2_READER_MODE_KEY, normalized, storage);
  return normalized;
}

const W2_COPY = Object.freeze({
  free: ["Free", "免费", "Miễn phí", "Gratis"],
  fullText: ["Full text", "全文", "Đọc đủ", "Teks penuh"],
  hideText: ["Hide full", "收起", "Thu gọn", "Ringkas"],
  fullChoices: ["Full choices", "完整选项", "Hiện đủ lựa chọn", "Pilihan penuh"],
  shortChoices: ["Short choices", "精简选项", "Thu gọn lựa chọn", "Pilihan ringkas"],
  hideUi: ["Hide UI", "隐藏界面", "Ẩn giao diện", "Sembunyikan UI"],
  showUi: ["Show UI", "显示界面", "Hiện giao diện", "Tampilkan UI"],
  textSize: ["Text size", "字号", "Cỡ chữ", "Ukuran teks"],
  history: ["History", "回顾", "Lịch sử", "Riwayat"],
  prevPage: ["Prev", "上一页", "Trước", "Sebelumnya"],
  nextPage: ["Next", "下一页", "Tiếp", "Berikutnya"],
  auto: ["Auto", "自动", "Tự động", "Otomatis"],
  zoomPanel: ["Zoom panel", "放大画面", "Phóng to tranh", "Perbesar panel"],
  prevPanel: ["Prev panel", "上一格", "Tranh trước", "Panel sebelumnya"],
  nextPanel: ["Next panel", "下一格", "Tranh sau", "Panel berikutnya"],
  noHistory: [
    "No visited scenes yet.",
    "暂无已读记录。",
    "Chưa có đoạn đã đọc.",
    "Belum ada adegan yang dibaca.",
  ],
  readOnlyNotice: [
    "Read-only transcript. Your progress is unchanged.",
    "只读回顾，不会更改当前进度。",
    "Lịch sử chỉ đọc, không thay đổi tiến trình.",
    "Transkrip baca-saja. Progres tidak berubah.",
  ],
  close: ["Close", "关闭", "Đóng", "Tutup"],
  narration: ["Narration", "旁白", "Dẫn truyện", "Narasi"],
  choice: ["Your choice", "你的选择", "Lựa chọn của bạn", "Pilihanmu"],
  readerMode: ["Reader mode", "阅读模式", "Chế độ đọc", "Mode baca"],
  modeStory: ["Story", "故事", "Truyện", "Cerita"],
  modeCinema: ["Cinema", "影院", "Điện ảnh", "Sinema"],
  modeScroll: ["Scroll", "条漫", "Cuộn dọc", "Gulir"],
  panelFallbackBadge: [
    "Panel art unavailable",
    "画面加载失败",
    "Không tải được tranh",
    "Panel tidak tersedia",
  ],
  reloadPanel: ["Retry", "重试", "Thử lại", "Coba lagi"],
  scrollNextBeat: ["Continue", "继续", "Tiếp tục", "Lanjut"],
  scrollOffscreen: [
    "Panel virtualized offscreen",
    "画面已休眠省内存",
    "Tranh tạm ẩn tiết kiệm RAM",
    "Panel divirtualisasi",
  ],
  scrollChoiceGate: ["Decision", "关键抉择", "Lựa chọn", "Keputusan"],
});

const LANG_INDEX = { en: 0, zh: 1, vi: 2, id: 3 };

export function w2ReaderCopy(lang = "en") {
  const idx = LANG_INDEX[lang] ?? 0;
  return (key) => W2_COPY[key]?.[idx] ?? W2_COPY[key]?.[0] ?? key;
}

export function loadW2TextScale() {
  try {
    const raw = globalThis.localStorage?.getItem(TEXT_SCALE_KEY);
    if (raw && Object.hasOwn(W2_TEXT_SCALES, raw)) return raw;
  } catch {
    // Ignore storage failures in private/sandboxed environments
  }
  return "normal";
}

export function saveW2TextScale(scaleKey) {
  const key = Object.hasOwn(W2_TEXT_SCALES, scaleKey) ? scaleKey : "normal";
  try {
    globalThis.localStorage?.setItem(TEXT_SCALE_KEY, key);
  } catch {
    // Ignore storage failures
  }
  return key;
}

export function nextW2TextScale(currentKey) {
  const idx = SCALE_ORDER.indexOf(currentKey);
  return SCALE_ORDER[(idx + 1) % SCALE_ORDER.length];
}

// ---------------- Adaptive Sentence / Word / Grapheme Pagination ----------------

const SENTENCE_END_RE = /[.!?…。！？]/;
const CLAUSE_END_RE = /[,;:，；：、]/;
const CLOSING_PUNCT_RE = /["'”’»）)\]】」』]/;
const WHITESPACE_RE = /[\s\u00a0]/;

function graphemeBoundaries(text, lang = "und") {
  const bounds = [0];
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    const seg = new Intl.Segmenter(lang || "und", { granularity: "grapheme" });
    for (const part of seg.segment(text)) {
      bounds.push(part.index + part.segment.length);
    }
    return bounds;
  }
  // Fallback: code point iteration (never splits surrogate pairs)
  let i = 0;
  for (const ch of text) {
    i += ch.length;
    bounds.push(i);
  }
  return bounds;
}

function snapToGraphemeAtOrBefore(bounds, target, minBound) {
  let lo = 0;
  let hi = bounds.length - 1;
  let best = bounds[0];
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (bounds[mid] <= target) {
      best = bounds[mid];
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  if (best <= minBound) {
    // Advance at least one grapheme so pagination always makes forward progress
    const nextIdx = bounds.findIndex((b) => b > minBound);
    return nextIdx >= 0 ? bounds[nextIdx] : bounds[bounds.length - 1];
  }
  return best;
}

function extendPastClosingAndSpaces(text, pos, limit) {
  let p = pos;
  while (p < limit && CLOSING_PUNCT_RE.test(text[p])) p++;
  while (p < limit && WHITESPACE_RE.test(text[p])) p++;
  return p;
}

/**
 * Compute target character budget per sub-page based on viewport, font scale, and language.
 * Targets 3-5 lines on mobile portrait and 2-3 lines on desktop.
 */
export function computeCharBudget({
  viewportWidth = 390,
  viewportHeight = 844,
  fontScale = 1,
  lang = "vi",
} = {}) {
  const isMobile = viewportWidth <= 759;
  const isCjk = lang === "zh";
  const base = isMobile ? (isCjk ? 92 : 165) : (isCjk ? 128 : 220);
  const scaleFactor = 1 / Math.max(0.85, Math.min(2.0, Number(fontScale) || 1));
  const heightFactor = isMobile && viewportHeight < 680 ? 0.8 : 1;
  const widthFactor = isMobile && viewportWidth <= 340 ? 0.88 : 1;
  const raw = Math.round(base * scaleFactor * heightFactor * widthFactor);
  const minVal = isCjk ? 36 : 64;
  const maxVal = isCjk ? 180 : 280;
  return Math.max(minVal, Math.min(maxVal, raw));
}

/**
 * Paginate a passage into lossless sub-pages with exact source character offsets.
 * Priority: paragraph break -> sentence end -> clause punctuation -> word boundary -> grapheme cluster.
 * Guarantee: pages.map(p => p.text).join("") === fullText.
 *
 * @param {string} fullText
 * @param {number | { budgetChars?: number, measureFn?: (text: string) => boolean }} budgetOrOpts
 * @param {string} lang
 * @returns {Array<{ text: string, startOffset: number, endOffset: number, index: number, total: number }>}
 */
export function paginatePassage(fullText, budgetOrOpts = 165, lang = "vi") {
  const source = typeof fullText === "string" ? fullText : String(fullText ?? "");
  if (!source.length) {
    return [{ text: "", startOffset: 0, endOffset: 0, index: 0, total: 1 }];
  }
  const opts = typeof budgetOrOpts === "number" ? { budgetChars: budgetOrOpts } : (budgetOrOpts || {});
  const budgetChars = Math.max(12, Math.floor(opts.budgetChars || 165));
  const measureFn = typeof opts.measureFn === "function" ? opts.measureFn : null;

  const bounds = graphemeBoundaries(source, lang);
  const pages = [];
  let start = 0;

  while (start < source.length) {
    const remaining = source.length - start;
    if (remaining <= budgetChars && (!measureFn || measureFn(source.slice(start)))) {
      pages.push({ text: source.slice(start), startOffset: start, endOffset: source.length });
      break;
    }

    let limit = snapToGraphemeAtOrBefore(bounds, Math.min(source.length, start + budgetChars), start);

    // If a custom DOM measureFn is supplied, shrink limit via binary search over grapheme bounds until it fits.
    if (measureFn && !measureFn(source.slice(start, limit))) {
      const startBoundIdx = bounds.indexOf(start);
      let lo = Math.max(0, startBoundIdx) + 1;
      let hi = bounds.indexOf(limit);
      if (hi < lo) hi = lo;
      let bestFit = bounds[lo];
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (measureFn(source.slice(start, bounds[mid]))) {
          bestFit = bounds[mid];
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
      limit = bestFit;
    }

    if (limit >= source.length) {
      pages.push({ text: source.slice(start), startOffset: start, endOffset: source.length });
      break;
    }

    const span = limit - start;
    const minEnd = start + Math.max(1, Math.floor(span * 0.42));
    let splitAt = -1;

    // Priority 0: explicit newline break
    for (let i = limit - 1; i >= minEnd; i--) {
      if (source[i] === "\n") {
        let p = i + 1;
        while (p < limit && source[p] === "\n") p++;
        splitAt = p;
        break;
      }
    }

    // Priority 1: sentence boundary (. ! ? ... CJK sentence punctuation)
    if (splitAt === -1) {
      for (let i = limit - 1; i >= minEnd; i--) {
        if (SENTENCE_END_RE.test(source[i])) {
          // Consume repeated punctuation like "..." or "?!"
          let endP = i + 1;
          while (endP < limit && SENTENCE_END_RE.test(source[endP])) endP++;
          const candidate = extendPastClosingAndSpaces(source, endP, limit);
          if (candidate > start && candidate <= limit) {
            splitAt = candidate;
            break;
          }
        }
      }
    }

    // Priority 2: clause punctuation (, ; : CJK comma/semicolon)
    if (splitAt === -1) {
      for (let i = limit - 1; i >= minEnd; i--) {
        if (CLAUSE_END_RE.test(source[i])) {
          const candidate = extendPastClosingAndSpaces(source, i + 1, limit);
          if (candidate > start && candidate <= limit) {
            splitAt = candidate;
            break;
          }
        }
      }
    }

    // Priority 3: whitespace word boundary
    if (splitAt === -1) {
      for (let i = limit - 1; i >= minEnd; i--) {
        if (WHITESPACE_RE.test(source[i])) {
          let p = i + 1;
          while (p < limit && WHITESPACE_RE.test(source[p])) p++;
          if (p > start && p <= limit) {
            splitAt = p;
            break;
          }
        }
      }
    }

    // Priority 4: grapheme boundary fallback (never splits emoji ZWJ, surrogate pairs, or combining marks)
    if (splitAt === -1 || splitAt <= start) {
      splitAt = limit;
    } else {
      splitAt = snapToGraphemeAtOrBefore(bounds, splitAt, start);
    }

    pages.push({ text: source.slice(start, splitAt), startOffset: start, endOffset: splitAt });
    start = splitAt;
  }

  const total = pages.length;
  return pages.map((p, index) => ({ ...p, index, total }));
}

export function findPageForOffset(pages, charOffset = 0) {
  if (!Array.isArray(pages) || !pages.length) return 0;
  const off = Math.max(0, Number(charOffset) || 0);
  for (let i = 0; i < pages.length; i++) {
    if (off >= pages[i].startOffset && off < pages[i].endOffset) return i;
  }
  return pages.length - 1;
}

// ---------------- Editorial Choice Brief Sidecar Bridge ----------------

let editorialModulePromise = null;

export function loadEditorialSidecar() {
  if (editorialModulePromise) return editorialModulePromise;
  editorialModulePromise = import("../editorial/index.js")
    .then((mod) => mod?.default || mod || null)
    .catch(() => null);
  return editorialModulePromise;
}

export function hashChoiceSource(rawText) {
  return fastHashHex(String(rawText ?? ""));
}

/**
 * Synthesize a deterministic 1-2 line choice summary for long choices when no sidecar brief exists.
 * Returns null if the choice is already short enough to scan directly.
 */
export function synthesizeLocalizedChoiceBrief(fullText, lang = "en") {
  const full = String(fullText ?? "").replace(/\s+/g, " ").trim();
  const isZh = lang === "zh";
  const threshold = isZh ? 42 : 90;
  if (!full || full.length <= threshold) return null;

  const maxLead = isZh ? 44 : 96;
  const colonQuote = /^([^:\n：]{16,110})[:：]\s*["'“‘「『]/u.exec(full);
  if (colonQuote) {
    const lead = colonQuote[1].trim().replace(/[,;，；、\s]+$/u, "");
    if (lead.length >= 16 && lead.length <= maxLead && lead.length < full.length) {
      return lead;
    }
  }

  const maxLen = isZh ? 38 : 84;
  const minEnd = Math.max(12, Math.floor(maxLen * 0.45));
  const bounds = graphemeBoundaries(full, lang);
  const limit = snapToGraphemeAtOrBefore(bounds, Math.min(full.length, maxLen), 0);
  let cut = -1;

  for (let i = limit - 1; i >= minEnd; i--) {
    if (SENTENCE_END_RE.test(full[i])) {
      cut = i + 1;
      break;
    }
  }
  if (cut === -1) {
    for (let i = limit - 1; i >= minEnd; i--) {
      if (CLAUSE_END_RE.test(full[i])) {
        cut = i;
        break;
      }
    }
  }
  if (cut === -1 && !isZh) {
    for (let i = limit - 1; i >= minEnd; i--) {
      if (WHITESPACE_RE.test(full[i])) {
        cut = i;
        break;
      }
    }
  }
  if (cut === -1 || cut <= 0) {
    cut = limit;
  } else {
    cut = snapToGraphemeAtOrBefore(bounds, cut, 0);
  }

  const snippet = full
    .slice(0, cut)
    .trim()
    .replace(/[,;:\s，；：、.…]+$/u, "");
  if (!snippet || snippet.length >= full.length) return null;
  return `${snippet}...`;
}

/**
 * Resolve a concise 1-2 line editorial brief for a W2 choice without mutating pack data.
 * Supports:
 *   1. Runtime editorial sidecar (`sidecar` arg, `window.__wi3Editorial`, or lazy `../editorial/index.js`)
 *   2. Locale `choice.briefKey` when present in `L`
 *   3. Deterministic 4-language synthesizer for long choices (>42 chars ZH, >90 chars EN/ID/VI)
 * If no valid brief is needed, returns `{ brief: null, fullText, hasDistinctBrief: false, source: "none" }`.
 */
export function resolveChoiceBrief({
  storyId,
  choice,
  lang = "vi",
  rawText = "",
  nodeId = "",
  L = null,
  sidecar = null,
} = {}) {
  const full = String(rawText ?? "").trim();
  const provider =
    sidecar ||
    (typeof globalThis !== "undefined" && globalThis.window?.__wi3Editorial) ||
    null;

  if (provider && typeof provider.getChoiceBrief === "function" && choice?.id) {
    try {
      const res = provider.getChoiceBrief({
        storyId,
        choiceId: choice.id,
        lang,
        rawText: full,
        nodeId,
      });
      if (typeof res === "string" && res.trim()) {
        const b = res.trim();
        return { brief: b, fullText: full, hasDistinctBrief: b !== full, source: "sidecar" };
      }
      if (res && typeof res === "object" && typeof res.brief === "string" && res.brief.trim()) {
        let valid = res.verified !== false;
        if (valid && res.sourceHash) {
          if (typeof provider.verifySourceHash === "function") {
            valid = Boolean(provider.verifySourceHash(full, res.sourceHash));
          } else if (typeof provider.hashText === "function") {
            valid = provider.hashText(full) === res.sourceHash;
          } else if (/^[a-f0-9]{16}$/i.test(String(res.sourceHash))) {
            valid = hashChoiceSource(full) === String(res.sourceHash).toLowerCase();
          }
        }
        if (valid) {
          const b = res.brief.trim();
          return {
            brief: b,
            fullText: full,
            hasDistinctBrief: b !== full,
            source: "sidecar",
            sourceHash: res.sourceHash || null,
          };
        }
      }
    } catch {
      // Never block choice rendering if sidecar throws
    }
  }

  if (choice?.briefKey && L?.has?.(choice.briefKey)) {
    const locBrief = String(L.text(choice.briefKey) ?? "").trim();
    if (locBrief && locBrief !== full) {
      return { brief: locBrief, fullText: full, hasDistinctBrief: true, source: "locale" };
    }
  }

  const synth = synthesizeLocalizedChoiceBrief(full, lang);
  if (synth && synth !== full) {
    return { brief: synth, fullText: full, hasDistinctBrief: true, source: "synthesized" };
  }

  return { brief: null, fullText: full, hasDistinctBrief: false, source: "none" };
}

// ---------------- Deduplicated Adaptive R2 Preload ----------------

/**
 * Strip #q0..#q3 (or any hash fragment) while preserving the full query string (?h=...&hd=2).
 */
export function stripQuadrantFragment(url) {
  if (typeof url !== "string" || !url) return "";
  const hashIdx = url.indexOf("#");
  return hashIdx >= 0 ? url.slice(0, hashIdx) : url;
}

/**
 * Determine adaptive preload depth: 1 on Save-Data / 2G / low-RAM (<2GB), up to 4 otherwise.
 */
export function getPreloadDepth(nav = globalThis.navigator) {
  try {
    const conn = nav?.connection;
    if (conn?.saveData === true) return 1;
    if (/2g/i.test(String(conn?.effectiveType || ""))) return 1;
    if (typeof nav?.deviceMemory === "number" && nav.deviceMemory < 2) return 1;
  } catch {
    return 1;
  }
  return 4;
}

/**
 * Walk forward linearly from curNode and collect deduplicated sheet URLs.
 * Stops immediately on choice nodes, gameplay nodes, chapterEnd/crossroads, or chapter boundaries.
 */
export function collectW2PreloadUrls({
  graph,
  run,
  curNode,
  lookupMap = null,
  resolveNodeArt,
  s03Test = null,
  maxPanels = null,
} = {}) {
  if (!graph || !curNode || typeof resolveNodeArt !== "function") return [];
  const depth = Math.max(1, Math.min(4, Number(maxPanels ?? getPreloadDepth()) || 1));
  const map = lookupMap || s03Lookup(graph).nodes;
  const startHit = map.get(curNode.nodeId);
  if (!startHit) return [];

  const curChapterNum = startHit.chapter.chapter;
  const seenUrls = new Set();
  const curArt = resolveNodeArt(curNode, startHit.scene);
  if (curArt) {
    const curClean = stripQuadrantFragment(curArt);
    if (curClean) seenUrls.add(curClean);
  }

  const urls = [];
  const visited = new Set([curNode.nodeId]);
  let walkerHit = startHit;

  while (urls.length < depth && walkerHit) {
    const node = walkerHit.node;
    // Stop before crossing choices, paid locks, gameplay modals, or chapter ends
    if (
      (node.choices && node.choices.length > 0) ||
      node.gameplay ||
      node.chapterEnd ||
      node.crossroads
    ) {
      break;
    }

    let nextId = node.nextNodeId || null;
    if (!nextId) {
      const nextInScene = walkerHit.scene.nodes[walkerHit.i + 1];
      if (nextInScene) {
        nextId = nextInScene.nodeId;
      } else {
        const scenes = walkerHit.chapter.scenes || [];
        const sIdx = scenes.indexOf(walkerHit.scene);
        if (sIdx >= 0 && scenes[sIdx + 1]?.nodes?.[0]) {
          nextId = scenes[sIdx + 1].nodes[0].nodeId;
        }
      }
    }

    if (!nextId || visited.has(nextId)) break;
    const nextHit = map.get(nextId);
    if (!nextHit || !nextHit.node) break;
    if (nextHit.chapter.chapter !== curChapterNum) break;

    visited.add(nextId);
    if (s03Test && !s03Test(nextHit.node.conditions, run)) {
      walkerHit = nextHit;
      continue;
    }

    const nextArt = resolveNodeArt(nextHit.node, nextHit.scene);
    if (nextArt) {
      const clean = stripQuadrantFragment(nextArt);
      if (clean && !seenUrls.has(clean)) {
        seenUrls.add(clean);
        urls.push(clean);
      }
    }
    walkerHit = nextHit;
  }

  return urls;
}

export function preloadW2Panels(opts, preloadFn = null) {
  const urls = collectW2PreloadUrls(opts);
  if (!urls.length) return urls;
  if (typeof preloadFn === "function") {
    preloadFn(urls);
    return urls;
  }
  if (typeof Image === "function") {
    for (const u of urls) {
      const img = new Image();
      img.decoding = "async";
      img.src = u;
    }
  }
  return urls;
}

// ---------------- Read-Only Previous Panel / Transcript Drawer ----------------

function domEl(tag, text, cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function buildPanelThumb(src, alt) {
  const { base, quad } = parseW2ComicQuadrant(src || "");
  const frame = domEl("div", null, "w2-transcript-frame");
  if (quad) frame.dataset.quad = quad;
  const img = domEl("img");
  img.src = base || src;
  img.alt = alt || "";
  img.loading = "lazy";
  img.decoding = "async";
  img.onerror = () => {
    img.remove();
    frame.dataset.fallback = "true";
  };
  if (quad) {
    const vp = domEl("span", null, "w2-quad-viewport");
    vp.append(img);
    frame.append(vp);
  } else {
    frame.append(img);
  }
  return frame;
}

/**
 * Open a read-only transcript and previous panel viewer dialog for the current chapter.
 * Never mutates run, store, or IndexedDB.
 */
export function openW2TranscriptDrawer({
  root,
  L,
  graph,
  run,
  speakerName,
  resolveNodeArt,
  lang = "vi",
}) {
  const copy = w2ReaderCopy(lang);
  const d = domEl("dialog", null, "s03-modal w2-transcript-dialog");
  d.setAttribute("aria-label", copy("history"));
  d.onclose = () => d.remove();

  const head = domEl("header", null, "sheet-head");
  const title = domEl("h2", copy("history"));
  const closeBtn = domEl("button", copy("close"), "s03-btn ghost close");
  closeBtn.type = "button";
  closeBtn.onclick = () => d.close();
  head.append(title, closeBtn);

  const notice = domEl("p", copy("readOnlyNotice"), "w2-transcript-notice");

  const nodesMap = s03Lookup(graph).nodes;
  const decisions = new Map((run?.decisions || []).map((x) => [x.nodeId, x.choiceId]));
  const historyRaw = s03History(run);
  const entries = [];
  let lastValidArt = null;

  for (const item of historyRaw) {
    if (item.chapter !== run.chapter) continue;
    const hit = nodesMap.get(item.nodeId);
    const node = hit?.node;
    if (!node || node.chapterEnd) continue;
    const artSrc = resolveNodeArt ? resolveNodeArt(node, hit.scene) : null;
    if (artSrc) lastValidArt = artSrc;
    const effectiveArt = artSrc || lastValidArt;

    const chosenId = decisions.get(item.nodeId);
    const chosenObj = chosenId ? node.choices?.find((c) => c.id === chosenId) : null;
    let line = "";
    let speaker = "";
    if (chosenObj) {
      speaker = copy("choice");
      line = L.text(chosenObj.labelKey);
    } else {
      const key = node.variant && run.flags?.[node.variant.flag] ? node.variant.textKey : node.textKey;
      line = key ? L.text(key) : "";
      speaker =
        speakerName?.(item.speakerId ? { ...node, speakerId: item.speakerId } : node) ||
        copy("narration");
    }
    if (!line) continue;
    entries.push({
      nodeId: item.nodeId,
      speaker,
      line,
      artSrc: effectiveArt,
      type: node.type,
    });
  }

  d.append(head, notice);

  if (!entries.length) {
    d.append(domEl("p", copy("noHistory"), "w2-transcript-empty"));
    root.append(d);
    d.showModal();
    return d;
  }

  let activeIdx = entries.length - 1;
  const viewer = domEl("section", null, "w2-transcript-viewer");
  const viewerStage = domEl("div", null, "w2-transcript-stage");
  const viewerMeta = domEl("div", null, "w2-transcript-meta");
  const viewerSpeaker = domEl("strong", "", "w2-transcript-speaker");
  const viewerText = domEl("p", "", "w2-transcript-text");
  const viewerNav = domEl("div", null, "w2-transcript-nav");
  const prevBtn = domEl("button", copy("prevPanel"), "s03-btn ghost");
  prevBtn.type = "button";
  const counter = domEl("span", "", "w2-transcript-count amount");
  const nextBtn = domEl("button", copy("nextPanel"), "s03-btn ghost");
  nextBtn.type = "button";
  viewerNav.append(prevBtn, counter, nextBtn);
  viewerMeta.append(viewerSpeaker, viewerText, viewerNav);
  viewer.append(viewerStage, viewerMeta);

  const list = domEl("ol", null, "w2-transcript-list");
  const rowButtons = [];

  function selectEntry(idx) {
    activeIdx = Math.max(0, Math.min(entries.length - 1, idx));
    const entry = entries[activeIdx];
    viewerStage.replaceChildren();
    if (entry.artSrc) {
      viewerStage.append(buildPanelThumb(entry.artSrc, entry.line));
    } else {
      const fb = domEl("div", null, "w2-transcript-frame");
      fb.dataset.fallback = "true";
      viewerStage.append(fb);
    }
    viewerSpeaker.textContent = entry.speaker;
    viewerText.textContent = entry.line;
    counter.textContent = `${activeIdx + 1} / ${entries.length}`;
    prevBtn.disabled = activeIdx === 0;
    nextBtn.disabled = activeIdx === entries.length - 1;
    for (let i = 0; i < rowButtons.length; i++) {
      rowButtons[i].setAttribute("aria-current", i === activeIdx ? "true" : "false");
    }
  }

  prevBtn.onclick = () => selectEntry(activeIdx - 1);
  nextBtn.onclick = () => selectEntry(activeIdx + 1);

  entries.forEach((entry, i) => {
    const li = domEl("li");
    const rowBtn = domEl("button", null, "w2-transcript-row");
    rowBtn.type = "button";
    rowBtn.onclick = () => selectEntry(i);
    if (entry.artSrc) {
      const thumbWrap = buildPanelThumb(entry.artSrc, "");
      thumbWrap.classList.add("is-mini");
      rowBtn.append(thumbWrap);
    }
    const copyCol = domEl("div", null, "w2-transcript-copy");
    copyCol.append(domEl("strong", entry.speaker), domEl("p", entry.line));
    rowBtn.append(copyCol);
    li.append(rowBtn);
    list.append(li);
    rowButtons.push(rowBtn);
  });

  selectEntry(entries.length - 1);
  d.append(viewer, list);
  root.append(d);
  d.showModal();
  list.scrollTop = list.scrollHeight;
  return d;
}
