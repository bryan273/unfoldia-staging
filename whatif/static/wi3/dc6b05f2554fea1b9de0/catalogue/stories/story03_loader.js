// Story 03, "The Empress's Last Night" (Ch.1-45). Loads the shared story
// contract: one graph, one locale table per language (lazy, cached in memory)
// and an asset manifest. Nothing here mutates the fetched JSON.
export const STORY_ID = "story03";
export const S03_LANGS = Object.freeze(["vi", "en", "zh", "id"]);
export const S03_NPCS = Object.freeze([
  "xiao_jingxuan",
  "huo_xiao",
  "xiao_jingyi",
  "consort_shen",
  "dowager_cining",
  "a_qing",
]);
export const S03_AXES = Object.freeze([
  "Affection",
  "Trust",
  "Suspicion",
  "Respect",
  "Tension",
]);
export const S03_ROUTES = Object.freeze([
  "EMPEROR_CO_RULE",
  "GENERAL_NORTHERN_CAMPAIGN",
  "BECOME_EMPRESS",
]);
export const MODAL_TYPES = Object.freeze([
  "timed_hotspot",
  "tactical_map",
  "evidence_board",
]);
// Ships with the player even before Slice A lands, so the catalogue card,
// Story Hub and hard fallbacks never show raw keys.
export const META = Object.freeze({
  id: STORY_ID,
  genre: "historical",
  totalChapters: 45,
  title: {
    en: "The Empress's Last Night",
    zh: "皇后的最后一夜",
    vi: "Đêm Cuối Của Hoàng Hậu",
    id: "Malam Terakhir Sang Permaisuri",
  },
  premise: {
    en: "Snow falls on the Forbidden Palace the night the Empress dies. You wake in her place with forty-five chapters to find the poisoner, choose your allies and decide who rules at dawn.",
    zh: "皇后殒命的那一夜，紫禁城落满白雪。你在她的身体里醒来，用四十五章揭开毒杀真相、选择盟友，并决定黎明时由谁执掌天下。",
    vi: "Tuyết phủ Tử Cấm Thành vào đêm Hoàng hậu băng hà. Bạn tỉnh lại trong thân xác nàng, có bốn mươi lăm chương để tìm kẻ đầu độc, chọn đồng minh và quyết định ai sẽ trị vì lúc bình minh.",
    id: "Salju menutupi Istana Terlarang pada malam Permaisuri wafat. Kamu terbangun di tubuhnya dan punya empat puluh lima bab untuk menemukan peracun, memilih sekutu, dan menentukan siapa yang berkuasa saat fajar.",
  },
});

export function s03Lang(lang) {
  const l = String(lang || "").slice(0, 2).toLowerCase();
  return S03_LANGS.includes(l) ? l : "en";
}
export const pick = (table, lang) => table[s03Lang(lang)] || table.en;

let base = null;
const cache = { graph: null, manifest: null, locales: new Map() };
// Tests and Slice A previews can point the loader somewhere else.
export function setBase(url) {
  base = url ? new URL(url, document.baseURI) : null;
  cache.graph = cache.manifest = null;
  cache.locales.clear();
}
export function dataBase() {
  return base || new URL("static/data/stories/story03/", document.baseURI);
}
async function json(path, signal) {
  const res = await fetch(new URL(path, dataBase()), {
    cache: "no-cache",
    credentials: "same-origin",
    signal,
  });
  if (!res.ok) throw Object.assign(Error("s03:" + res.status), { status: res.status });
  return res.json();
}

// Returns a list of contract violations. Empty means playable.
export function validateGraph(g) {
  const errors = [];
  const bad = (m) => errors.push(m);
  if (!g || typeof g !== "object") return ["graph"];
  if (g.schemaVersion !== 1) bad("schemaVersion");
  if (g.storyId !== STORY_ID) bad("storyId");
  if (!Array.isArray(g.chapters) || !g.chapters.length) bad("chapters");
  if (!Array.isArray(g.mcPresets) || !g.mcPresets.length) bad("mcPresets");
  if (!Array.isArray(g.cast)) bad("cast");
  const nodes = new Set(),
    gameplay = new Set();
  for (const c of g.chapters || []) {
    if (!Number.isInteger(c.chapter)) bad("chapter number");
    if (!Array.isArray(c.scenes) || !c.scenes.length) bad("ch" + c.chapter + " scenes");
    for (const s of c.scenes || [])
      for (const n of s.nodes || []) {
        if (!n.nodeId || nodes.has(n.nodeId)) bad("node " + n.nodeId);
        nodes.add(n.nodeId);
        if (n.gameplay) {
          if (!MODAL_TYPES.includes(n.gameplay.modalType))
            bad("modal " + n.gameplay.modalType);
          gameplay.add(n.gameplay.id);
        }
        for (const x of n.choices || [])
          if (!x.id) bad("choice in " + n.nodeId);
      }
  }
  const link = (id, where) => id && !nodes.has(id) && bad("link " + id + " in " + where);
  for (const c of g.chapters || [])
    for (const s of c.scenes || [])
      for (const n of s.nodes || []) {
        link(n.nextNodeId, n.nodeId);
        for (const x of n.choices || []) {
          link(x.nextNodeId, x.id);
          for (const o of x.outcomeNodeIds || []) link(o, x.id);
        }
        link(n.gameplay?.timeoutFallback?.nextNodeId, n.nodeId);
      }
  return errors;
}

export async function loadGraph(signal) {
  if (cache.graph) return cache.graph;
  let g = await json("graph_ch01_22.json", signal);
  if (g.continuation === "ch23_45") {
    const second = await json("graph_ch23_45.json", signal);
    const chapters = [...g.chapters, ...second.chapters];
    if (chapters.length !== META.totalChapters || chapters.some((c, i) => c.chapter !== i + 1))
      throw Object.assign(Error("s03:chapters"), { code: "contract" });
    g = { ...g, chapters, campaignAssets: second.campaignAssets, totalChapters: chapters.length, endingRoutes: second.endingRoutes,
      coinChoices: [...g.coinChoices, ...second.coinChoices] };
  }
  const errors = validateGraph(g);
  if (errors.length)
    throw Object.assign(Error("s03:contract " + errors.slice(0, 5).join(", ")), {
      code: "contract",
      errors,
    });
  cache.graph = deepFreeze(g);
  return cache.graph;
}
// Locale tables are flat { key: text } maps, optionally wrapped in { strings }.
export async function loadLocale(lang, signal) {
  const l = s03Lang(lang);
  if (cache.locales.has(l)) return cache.locales.get(l);
  const pending = Promise.all([
    json("locales/" + l + ".json", signal),
    loadGraph(signal).then(g => g.continuation === "ch23_45" ?
      json("locales/" + l + "_ch23_45.json", signal) : {}),
  ]).then(
    ([raw, second]) => Object.freeze({ ...(raw?.strings || raw), ...second }),
    (e) => {
      cache.locales.delete(l);
      throw e;
    },
  );
  cache.locales.set(l, pending);
  return pending;
}
export async function loadManifest(signal) {
  if (cache.manifest) return cache.manifest;
  try {
    const base = await json("asset_manifest.json", signal);
    cache.manifest = deepFreeze({ ...base, assets: withThumbnails(base.assets) });
  } catch {
    // Artwork is optional. Every surface has a stylized fallback.
    cache.manifest = Object.freeze({ assets: [] });
  }
  return cache.manifest;
}
export function cachedLocales() {
  return [...cache.locales.keys()];
}
function deepFreeze(x) {
  if (x && typeof x === "object" && !Object.isFrozen(x)) {
    Object.values(x).forEach(deepFreeze);
    Object.freeze(x);
  }
  return x;
}

// Text lookup: active locale, then English, then a readable form of the key.
export function textOf(locale, fallback, key, vars) {
  if (!key) return "";
  let out = locale?.[key] ?? fallback?.[key];
  if (typeof out !== "string")
    out = String(key)
      .replace(/^.*[.:]/, "")
      .replaceAll("_", " ");
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
  // DOCX prose retains its original punctuation. Chrome uses no em dashes.
  if (/^ch\d+\.s\d+\./.test(key) && !key.endsWith(".00")) return out;
  return out.replaceAll("\u2014", ", ");
}

// Manifest entries may be a map { ID: { src | path } } or a list [{ id, src }].
// The manifest is the presence registry: an asset that is not listed, or not
// generated yet, is never requested, so fallbacks render without 404 noise.
const PENDING = new Set(["pending", "planned", "missing", "todo", "failed", "queued"]);
// Keep the DOCX-generated first-half manifest reproducible. Only the local
// plates in this registry are eligible for full-resolution gallery requests.
function withThumbnails(assets) {
  const folder = "static/assets/story03/cgs/";
  const entries = Array.isArray(assets) ? assets : Object.entries(assets || {}).map(([id, a]) =>
    typeof a === "string" ? { id, src: a } : { ...a, id });
  return entries.map(a => {
    if (a.type === "cg" && a.src?.startsWith(folder))
      return { ...a, thumb: folder + "thumb/" + a.id + ".webp" };
    if (/^static\/assets\/story03\/(mc\/MC_[FM]0[1-4]|npcs\/[a-z_]+_neutral)\.(png|webp)$/.test(a.src))
      return { ...a, thumb: "static/assets/story03/portraits/" + a.id + ".webp" };
    return a;
  });
}
export function assetUrl(manifest, id, explicit, variant = "src") {
  if (!id) return null;
  const list = manifest?.assets;
  const rec = Array.isArray(list)
    ? list.find((a) => a.id === id || a.assetId === id)
    : list?.[id];
  if (!rec || PENDING.has(String(rec.status || "").toLowerCase())) {
    return null;
  }
  const path = typeof rec === "string" ? rec : rec[variant] || rec.src || rec.path || rec.url || explicit;
  if (!path || typeof path !== "string" || path.includes("..")) return null;
  if (path.startsWith("data:image/svg+xml;charset=utf-8,")) return path;
  try {
    const url = /^static\//.test(path)
      ? new URL(path, document.baseURI)
      : new URL(path, dataBase());
    return url.origin === location.origin ? url.href : null;
  } catch {
    return null;
  }
}

// Flattened lookups used by the engine and the player.
export function index(graph) {
  const nodes = new Map(),
    scenes = new Map(),
    chapters = new Map();
  for (const c of graph.chapters) {
    chapters.set(c.chapter, c);
    for (const s of c.scenes) {
      scenes.set(s.sceneId, { ...s, chapter: c.chapter });
      s.nodes.forEach((n, i) => nodes.set(n.nodeId, { node: n, scene: s, chapter: c, i }));
    }
  }
  return { nodes, scenes, chapters };
}

// Flagship banner for the Dream Life lobby and library. Pure DOM, no data
// fetch, so the catalogue renders synchronously.
const BANNER = {
  label: { en: "Flagship story", zh: "旗舰故事", vi: "Truyện chủ lực", id: "Cerita unggulan" },
  meta: { en: "45 chapters · 6 endings", zh: "45 章 · 6 个结局", vi: "45 chương · 6 kết thúc", id: "45 bab · 6 akhir cerita" },
  cta: { en: "Enter the palace", zh: "进入宫殿", vi: "Vào cung", id: "Masuk istana" },
};
export function s03Banner(lang, run) {
  if (!document.querySelector("link[data-s03-banner]")) {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.dataset.s03Banner = "";
    css.href = new URL("./story03_banner.css", import.meta.url).href;
    document.head.append(css);
  }
  const a = document.createElement("a");
  a.className = "s03-flagship";
  a.href = "#/dreamlife/story/" + STORY_ID;
  a.dataset.flagship = STORY_ID;
  const l = s03Lang(lang);
  a.lang = l === "zh" ? "zh-CN" : l;
  const parts = [
    ["small", pick(BANNER.label, l), "badge"],
    ["strong", pick(META.title, l), "title"],
    ["span", pick(META.premise, l), "premise"],
    ["span", pick(BANNER.meta, l), "meta"],
    ["span", run?.status === "completed" && run.flags?.ENDING ? pick({en:"Decision receipt",zh:"抉择回执",vi:"Biên lai quyết định",id:"Catatan keputusan"},l) : run ? pick({en:"Chapter",vi:"Chương",zh:"章节",id:"Bab"},l) + " " + run.chapter + " · " + pick(BANNER.cta,l) : pick(BANNER.cta, l), "cta"],
  ];
  for (const [tag, text, cls] of parts) {
    const n = document.createElement(tag);
    n.className = cls;
    n.textContent = text;
    a.append(n);
  }
  return a;
}
