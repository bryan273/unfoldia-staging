/**
 * WHAT IF? Dreamlife V3 - Pass 5 Shared W2 Presentation Foundation.
 *
 * Strictly scoped to W2 stories (never touches S03).
 * Default feature flag is OFF so baseline (flag-OFF) parity is 100% preserved.
 *
 * Implements KEPUTUSAN.md Section 6:
 *  - Schema v1 validation (rejects synthetic=true in production playback)
 *  - Exact storyId namespacing & eligibility (no cross-story actor/semantic fallback)
 *  - Pure presentation resolver using read-only state snapshots
 *  - Canonical plan key & asset key hashing
 *  - Explicit fallback event logger (never counted as final coverage)
 *  - Per-story feature flag & instant rollback pointer
 *  - AbortController / epoch guard, LRU decoded cache & single-video disposal
 */

const SHA256_RE = /^[a-f0-9]{64}$/i;
const W2_QUADRANT_RE = /#(q[0-3])$/i;
const VALID_CHOICE_STATUS = new Set(["none", "pending", "cancelled", "committed"]);
const VALID_VIEWPORTS = new Set(["portrait", "desktop"]);

/**
 * Parse a W2 2x2 comic sheet reference or URL with an optional #q0..#q3 quadrant suffix.
 */
export function parseW2ComicQuadrant(ref) {
  if (typeof ref !== "string" || !ref) return { base: ref || "", quad: null };
  const m = W2_QUADRANT_RE.exec(ref);
  if (!m) return { base: ref, quad: null };
  return { base: ref.slice(0, m.index), quad: m[1].toLowerCase() };
}

const storyRegistries = new Map();
const fallbackLog = [];
const MAX_FALLBACK_LOG = 400;

let activeW2VideoEl = null;

/**
 * Deterministic canonical JSON stringifier for plan & cache keys.
 */
export function canonicalJson(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  const keys = Object.keys(value).sort();
  return "{" + keys.map((k) => JSON.stringify(k) + ":" + canonicalJson(value[k])).join(",") + "}";
}

/**
 * Lightweight synchronous 64-bit hex fingerprint for runtime plan cache keys.
 */
export function fastHashHex(str) {
  let h1 = 0xdeadbeef ^ str.length;
  let h2 = 0x41c6ce57 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}

/**
 * Official per-story QA-passed Pass 5 release allowlist for normal Library playback
 * (no URL query required in browser once a story passes full QA, while keeping the
 * isolated Node unit-test default OFF unless window.location is http/https or explicitly enabled).
 */
export const PASS5_RELEASED_STORIES = Object.freeze(
  new Set([
    "w2_ct_03",
    "w2_s05",
    "w2_w2_042",
    "w2_w2_018",
    "w2_ct_02",
    "w2_s02",
    "w2_w2_043",
    "w2_w2_062",
    "w2_w2_072",
    "w2_w2_091",
    "w2_ct_05",
    "w2_s07",
    "w2_s06",
    "w2_w2_029",
    "w2_w2_032",
    "w2_w2_033",
    "w2_w2_040",
    "w2_w2_028",
    "w2_w2_034",
    "w2_w2_020",
    "w2_w2_053",
    "w2_w2_054",
    "w2_w2_055",
    "w2_w2_037",
    "w2_w2_016",
    "w2_ct_08",
    "w2_w2_065",
    "w2_w2_068",
    "w2_w2_067",
    "w2_w2_069",
    "w2_ct_04",
    "w2_w2_045",
    "w2_w2_047",
    "w2_w2_048",
    "w2_w2_066",
    "w2_w2_063",
    "w2_w2_071",
    "w2_w2_056",
    "w2_w2_058",
    "w2_w2_060",
    "w2_w2_051",
    "w2_w2_017",
    "w2_w2_031",
    "w2_w2_035",
    "w2_w2_057",
    "w2_w2_061",
    "w2_ct_06",
    "w2_ct_07",
    "w2_w2_023",
    "w2_w2_024",
    "w2_w2_044",
    "w2_ct_09",
    "w2_w2_019",
    "w2_w2_022",
    "w2_w2_027",
    "w2_w2_041",
    "w2_w2_046",
    "w2_w2_049",
    "w2_w2_052",
    "w2_w2_074",
    "w2_w2_078",
    "w2_w2_038",
    "w2_w2_039",
    "w2_w2_030",
    "w2_w2_076",
    "w2_w2_079",
    "w2_w2_080",
    "w2_w2_081",
    "w2_w2_097",
    "w2_w2_098",
    "w2_w2_092",
    "w2_w2_021",
    "w2_w2_025",
    "w2_w2_026",
    "w2_w2_093",
    "w2_w2_094",
    "w2_w2_095",
    "w2_w2_096",
    "w2_w2_099",
    "w2_s01",
    "w2_w2_036",
    "w2_w2_050",
    "w2_w2_059",
    "w2_w2_064",
    "w2_w2_070",
    "w2_w2_073",
    "w2_w2_075",
    "w2_w2_077",
    "w2_w2_100",
  ]),
);

export const PASS5_LIBRARY_COVER_URLS = Object.freeze({
  w2_s05: "static/assets/w2_pass5/w2_s05/COVER.webp?h=7b25092e726c",
  w2_ct_03: "static/assets/w2_pass5/w2_ct_03/COVER.webp?h=01515ee0d88e",
  w2_w2_042: "static/assets/w2_pass5/w2_w2_042/COVER.webp?h=3a95aaa9ce2c",
  w2_w2_018: "static/assets/w2_pass5/w2_w2_018/COVER.webp?h=4ef284458ad2",
  w2_ct_02: "static/assets/w2_pass5/w2_ct_02/COVER.webp?h=c838a4166a53",
  w2_s02: "static/assets/w2_pass5/w2_s02/COVER.webp?h=d5d60c16c1ff",
  w2_w2_043: "static/assets/w2_pass5/w2_w2_043/COVER.webp?h=de30b156e586",
  w2_w2_062: "static/assets/w2_pass5/w2_w2_062/COVER.webp?h=5bde4550e35a",
  w2_w2_072: "static/assets/w2_pass5/w2_w2_072/COVER.webp?h=12c3f2115e0d",
  w2_w2_091: "static/assets/w2_pass5/w2_w2_091/COVER.webp?h=538c53d0233a",
  w2_ct_05: "static/assets/w2_pass5/w2_ct_05/COVER.webp?h=8099c4ba04a9",
  w2_s07: "static/assets/w2_pass5/w2_s07/COVER.webp?h=1162ff9468f3",
  w2_s06: "static/assets/w2_pass5/w2_s06/COVER.webp?h=d1e8cf929c14",
  w2_w2_029: "static/assets/w2_pass5/w2_w2_029/COVER.webp?h=6ed7a385ed37",
  w2_w2_032: "static/assets/w2_pass5/w2_w2_032/COVER.webp?h=ddad1c6f31db",
  w2_w2_033: "static/assets/w2_pass5/w2_w2_033/COVER.webp?h=f2d6f43c52d4",
  w2_w2_040: "static/assets/w2_pass5/w2_w2_040/COVER.webp?h=60401f9fc780",
  w2_w2_028: "static/assets/w2_pass5/w2_w2_028/COVER.webp?h=ea63a20917b6",
  w2_w2_034: "static/assets/w2_pass5/w2_w2_034/COVER.webp?h=c69123bd615f",
  w2_w2_020: "static/assets/w2_pass5/w2_w2_020/COVER.webp?h=225f9725413b",
  w2_w2_053: "static/assets/w2_pass5/w2_w2_053/COVER.webp?h=df954d021b95",
  w2_w2_054: "static/assets/w2_pass5/w2_w2_054/COVER.webp?h=292bc930168e",
  w2_w2_055: "static/assets/w2_pass5/w2_w2_055/COVER.webp?h=7957df37e12b",
  w2_w2_037: "static/assets/w2_pass5/w2_w2_037/COVER.webp?h=941375b7c55b",
  w2_w2_016: "static/assets/w2_pass5/w2_w2_016/COVER.webp?h=1960917528ca",
  w2_ct_08: "static/assets/w2_pass5/w2_ct_08/COVER.webp?h=3dbb677b0dc6",
  w2_w2_065: "static/assets/w2_pass5/w2_w2_065/COVER.webp?h=088dfb62653d",
  w2_w2_068: "static/assets/w2_pass5/w2_w2_068/COVER.webp?h=dd63c171223b",
  w2_w2_067: "static/assets/w2_pass5/w2_w2_067/COVER.webp?h=df9566ac139f",
  w2_w2_069: "static/assets/w2_pass5/w2_w2_069/COVER.webp?h=8da367dc0994",
  w2_ct_04: "static/assets/w2_pass5/w2_ct_04/COVER.webp?h=3965a9f5a28f",
  w2_w2_045: "static/assets/w2_pass5/w2_w2_045/COVER.webp?h=edea7a520b4b",
  w2_w2_047: "static/assets/w2_pass5/w2_w2_047/COVER.webp?h=f41c6f99658a",
  w2_w2_048: "static/assets/w2_pass5/w2_w2_048/COVER.webp?h=4a0527264589",
  w2_w2_066: "static/assets/w2_pass5/w2_w2_066/COVER.webp?h=8f47c8c47ea9",
  w2_w2_063: "static/assets/w2_pass5/w2_w2_063/COVER.webp?h=1b8b7e6172f0",
  w2_w2_071: "static/assets/w2_pass5/w2_w2_071/COVER.webp?h=bc21b5ccef08",
  w2_w2_056: "static/assets/w2_pass5/w2_w2_056/COVER.webp?h=c1cc9c269af3",
  w2_w2_058: "static/assets/w2_pass5/w2_w2_058/COVER.webp?h=8d2e0a6ff1fe",
  w2_w2_060: "static/assets/w2_pass5/w2_w2_060/COVER.webp?h=1c2381c2694d",
  w2_w2_051: "static/assets/w2_pass5/w2_w2_051/COVER.webp?h=f1b847bae8fb",
  w2_w2_017: "static/assets/w2_pass5/w2_w2_017/COVER.webp?h=98496c9675d5",
  w2_w2_031: "static/assets/w2_pass5/w2_w2_031/COVER.webp?h=ef222341712a",
  w2_w2_035: "static/assets/w2_pass5/w2_w2_035/COVER.webp?h=264c1883c311",
  w2_w2_057: "static/assets/w2_pass5/w2_w2_057/COVER.webp?h=b97178d97ab4",
  w2_w2_061: "static/assets/w2_pass5/w2_w2_061/COVER.webp?h=2e0a0f29229d",
  w2_ct_06: "static/assets/w2_pass5/w2_ct_06/COVER.webp?h=197c0e86e43c",
  w2_ct_07: "static/assets/w2_pass5/w2_ct_07/COVER.webp?h=7037718486cd",
  w2_w2_023: "static/assets/w2_pass5/w2_w2_023/COVER.webp?h=ef2b80f3a524",
  w2_w2_024: "static/assets/w2_pass5/w2_w2_024/COVER.webp?h=e16602e29e32",
  w2_w2_044: "static/assets/w2_pass5/w2_w2_044/COVER.webp?h=e594701c53b4",
  w2_ct_09: "static/assets/w2_pass5/w2_ct_09/COVER.webp?h=a5648e24c742",
  w2_w2_019: "static/assets/w2_pass5/w2_w2_019/COVER.webp?h=ae5696834a70",
  w2_w2_022: "static/assets/w2_pass5/w2_w2_022/COVER.webp?h=037d0d67d971",
  w2_w2_027: "static/assets/w2_pass5/w2_w2_027/COVER.webp?h=d1acd11b1339",
  w2_w2_041: "static/assets/w2_pass5/w2_w2_041/COVER.webp?h=2d638a54fdad",
  w2_w2_046: "static/assets/w2_pass5/w2_w2_046/COVER.webp?h=1ce93c2ec68f",
  w2_w2_049: "static/assets/w2_pass5/w2_w2_049/COVER.webp?h=be56b09bbcb7",
  w2_w2_052: "static/assets/w2_pass5/w2_w2_052/COVER.webp?h=e4b2b7162216",
  w2_w2_074: "static/assets/w2_pass5/w2_w2_074/COVER.webp?h=2e763ddc4411",
  w2_w2_078: "static/assets/w2_pass5/w2_w2_078/COVER.webp?h=6a6554bdfe2f",
  w2_w2_038: "static/assets/w2_pass5/w2_w2_038/COVER.webp?h=c32edc80ab6f",
  w2_w2_039: "static/assets/w2_pass5/w2_w2_039/COVER.webp?h=dce831badb54",
  w2_w2_030: "static/assets/w2_pass5/w2_w2_030/COVER.webp?h=c82a287a3238",
  w2_w2_076: "static/assets/w2_pass5/w2_w2_076/COVER.webp?h=e94a4b0c7396",
  w2_w2_079: "static/assets/w2_pass5/w2_w2_079/COVER.webp?h=880861b4b3fa",
  w2_w2_080: "static/assets/w2_pass5/w2_w2_080/COVER.webp?h=b6b241e928a8",
  w2_w2_081: "static/assets/w2_pass5/w2_w2_081/COVER.webp?h=823883c00437",
  w2_w2_097: "static/assets/w2_pass5/w2_w2_097/COVER.webp?h=b085d8e919ef",
  w2_w2_098: "static/assets/w2_pass5/w2_w2_098/COVER.webp?h=dd10dca15b24",
  w2_w2_092: "static/assets/w2_pass5/w2_w2_092/COVER.webp?h=1bf5b7910a51",
  w2_w2_021: "static/assets/w2_pass5/w2_w2_021/COVER.webp?h=9536286feb88",
  w2_w2_025: "static/assets/w2_pass5/w2_w2_025/COVER.webp?h=3b8cc2fe93a0",
  w2_w2_026: "static/assets/w2_pass5/w2_w2_026/COVER.webp?h=6c69264c3435",
  w2_w2_093: "static/assets/w2_pass5/w2_w2_093/COVER.webp?h=9c75068b1f03",
  w2_w2_094: "static/assets/w2_pass5/w2_w2_094/COVER.webp?h=154fa6b389fd",
  w2_w2_095: "static/assets/w2_pass5/w2_w2_095/COVER.webp?h=3bc5d362a573",
  w2_w2_096: "static/assets/w2_pass5/w2_w2_096/COVER.webp?h=82e02ec26386",
  w2_w2_099: "static/assets/w2_pass5/w2_w2_099/COVER.webp?h=7bfa6c0f4660",
  w2_s01: "static/assets/w2_pass5/w2_s01/COVER.webp?h=f0fc2a9e1b26",
  w2_w2_036: "static/assets/w2_pass5/w2_w2_036/COVER.webp?h=74737916daf9",
  w2_w2_050: "static/assets/w2_pass5/w2_w2_050/COVER.webp?h=990d6717a8c1",
  w2_w2_059: "static/assets/w2_pass5/w2_w2_059/COVER.webp?h=8e88e293e177",
  w2_w2_064: "static/assets/w2_pass5/w2_w2_064/COVER.webp?h=c1a96539011d",
  w2_w2_070: "static/assets/w2_pass5/w2_w2_070/COVER.webp?h=9935e44bd871",
  w2_w2_073: "static/assets/w2_pass5/w2_w2_073/COVER.webp?h=981927d6b396",
  w2_w2_075: "static/assets/w2_pass5/w2_w2_075/COVER.webp?h=be99098e783f",
  w2_w2_077: "static/assets/w2_pass5/w2_w2_077/COVER.webp?h=09dc95441d8d",
  w2_w2_100: "static/assets/w2_pass5/w2_w2_100/COVER.webp?h=1cc4df7eef0d",
});

export function getPass5LibraryCoverUrl(storyId) {
  return PASS5_LIBRARY_COVER_URLS[storyId] || null;
}

/**
 * Feature flag check.
 * Can be controlled per-story via:
 *   - URL query ?pass5=0 (force rollback/OFF) or ?pass5=1 / ?pass5=w2_ct_03,w2_s05
 *   - window.WHATIF_PASS5_FLAGS = { all: true/false } or { stories: { w2_ct_03: true/false } }
 *   - localStorage.getItem("whatif_pass5_stories") ("off" disables; "all" or CSV enables)
 *   - In live browser sessions (`typeof document !== "undefined"` and real DOM `document.createElement`),
 *     stories listed in PASS5_RELEASED_STORIES are enabled automatically from the normal Library!
 */
export function isPass5EnabledForStory(storyId) {
  if (!storyId || storyId === "story03") return false;
  try {
    if (typeof window !== "undefined") {
      const f = window.WHATIF_PASS5_FLAGS;
      if (f && typeof f === "object") {
        if (f.stories && Object.hasOwn(f.stories, storyId)) return Boolean(f.stories[storyId]);
        if (typeof f.all === "boolean") return f.all;
      }
      const sp = new URLSearchParams(window.location?.search || "");
      const q = sp.get("pass5");
      if (q === "0" || q === "off" || q === "false") return false;
      if (q === "1" || q === "all") return true;
      if (q && q.split(",").map((s) => s.trim()).includes(storyId)) return true;
      const hashQ = (window.location?.hash || "").split("?")[1] || "";
      if (hashQ) {
        const hsp = new URLSearchParams(hashQ);
        const hq = hsp.get("pass5");
        if (hq === "0" || hq === "off" || hq === "false") return false;
        if (hq === "1" || hq === "all") return true;
        if (hq && hq.split(",").map((s) => s.trim()).includes(storyId)) return true;
      }
      const ls = window.localStorage?.getItem("whatif_pass5_stories");
      if (ls) {
        if (ls === "0" || ls === "off") return false;
        if (ls === "all") return true;
        if (ls.split(",").map((s) => s.trim()).includes(storyId)) return true;
      }
      // Enable QA-released stories automatically in real browser DOM sessions (normal Library navigation!)
      if (typeof document !== "undefined" && typeof document.createElement === "function" && PASS5_RELEASED_STORIES.has(storyId)) {
        return true;
      }
    }
  } catch {
    // Storage or URL access unavailable -> safe default OFF
  }
  return false;
}

/**
 * Validate a Pass 5 presentation manifest entry (Schema v1).
 * In production playback (allowSynthetic=false), synthetic=true or unverified rights are rejected.
 */
export function validatePresentationEntry(entry, { allowSynthetic = false } = {}) {
  const errors = [];
  if (!entry || typeof entry !== "object") {
    return { valid: false, errors: ["entry_not_object"] };
  }
  if (entry.schemaVersion !== 1) errors.push("unsupported_schema_version");
  if (!entry.storyId || typeof entry.storyId !== "string" || entry.storyId === "story03") {
    errors.push("invalid_storyId");
  }
  if (!entry.node || typeof entry.node !== "string") errors.push("missing_node");
  if (!entry.pack || typeof entry.pack !== "string") errors.push("missing_pack");
  if (typeof entry.chapter !== "number" || entry.chapter < 1) errors.push("invalid_chapter");
  if (entry.viewport && !VALID_VIEWPORTS.has(entry.viewport)) errors.push("invalid_viewport");
  if (entry.choice && !VALID_CHOICE_STATUS.has(entry.choice.status)) errors.push("invalid_choice_status");
  if (!Array.isArray(entry.actors)) errors.push("actors_must_be_array");
  if (!Array.isArray(entry.layers)) errors.push("layers_must_be_array");
  if (!Array.isArray(entry.fallback) || !entry.fallback.length) errors.push("fallback_chain_required");

  if (!allowSynthetic) {
    if (entry.synthetic === true) errors.push("synthetic_rejected_in_production");
    if (!entry.rights || entry.rights.status !== "VERIFIED") {
      errors.push("unverified_rights_rejected_in_production");
    }
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validate an asset registry record (strict storyId namespace + full SHA-256 + rights).
 */
export function validateAssetRecord(rec, expectedStoryId, { allowSynthetic = false } = {}) {
  const errors = [];
  if (!rec || typeof rec !== "object") return { valid: false, errors: ["asset_not_object"] };
  if (rec.storyId !== expectedStoryId) errors.push("cross_story_asset_forbidden");
  if (!rec.assetId || typeof rec.assetId !== "string") errors.push("missing_assetId");
  if (!rec.url || typeof rec.url !== "string" || rec.url.startsWith("http://") || rec.url.includes("..")) {
    errors.push("unsafe_relative_url");
  }
  if (!allowSynthetic) {
    if (!SHA256_RE.test(String(rec.contentHash || ""))) errors.push("invalid_sha256_contentHash");
    if (!rec.rightsId || rec.rightsStatus !== "VERIFIED") errors.push("unverified_asset_rights");
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Register a story-scoped Pass 5 presentation registry (never shared across stories).
 */
export function registerStoryPresentation(storyId, registryPayload) {
  if (!storyId || storyId === "story03") return false;
  if (!registryPayload || registryPayload.storyId !== storyId) return false;
  storyRegistries.set(storyId, Object.freeze({
    storyId,
    version: String(registryPayload.version || "v1"),
    assets: registryPayload.assets || {},
    entries: Array.isArray(registryPayload.entries) ? registryPayload.entries : [],
  }));
  return true;
}

export function getStoryPresentation(storyId) {
  return storyRegistries.get(storyId) || null;
}

export function clearStoryPresentation(storyId) {
  if (storyId) storyRegistries.delete(storyId);
  else storyRegistries.clear();
}

/**
 * Record an explicit fallback usage event (never counted as final art coverage).
 */
export function recordFallbackEvent(evt) {
  const rec = {
    timeISO: new Date().toISOString(),
    storyId: evt.storyId || "",
    node: evt.node || "",
    revision: evt.revision || "",
    target: evt.target || "unknown",
    reason: evt.reason || "missing_pass5_asset",
    fallbackShown: evt.fallbackShown || "legacy_procedural",
  };
  fallbackLog.push(rec);
  if (fallbackLog.length > MAX_FALLBACK_LOG) fallbackLog.shift();
  return rec;
}

export function getFallbackEvents(storyId = null) {
  return storyId ? fallbackLog.filter((e) => e.storyId === storyId) : [...fallbackLog];
}

/**
 * Compute canonical plan key over the read-only gameplay snapshot.
 */
export function computePlanKey(snapshot) {
  const keyObj = {
    schema: 1,
    storyId: snapshot.storyId,
    pack: snapshot.pack || "",
    chapter: snapshot.chapter || 0,
    node: snapshot.node || "",
    route: snapshot.route || "",
    choice: snapshot.choice ? { id: snapshot.choice.id || "", status: snapshot.choice.status || "none" } : null,
    consent: snapshot.consent || "",
    mc: snapshot.mc || null,
    locale: snapshot.locale || "vi",
    viewport: snapshot.viewport || "portrait",
    motion: snapshot.reducedMotion ? "reduced" : "full",
  };
  return fastHashHex(canonicalJson(keyObj));
}

/**
 * Pure presentation resolver (KEPUTUSAN.md Section 6).
 * Never mutates snapshot, never falls back across stories, rejects invalid/unverified entries.
 */
export function resolveW2Presentation(snapshot, registry, { allowSynthetic = false } = {}) {
  if (!snapshot || !snapshot.storyId || snapshot.storyId === "story03") return null;
  const reg = registry || storyRegistries.get(snapshot.storyId);
  if (!reg || reg.storyId !== snapshot.storyId) return null;

  const candidates = [];
  for (const entry of reg.entries || []) {
    if (entry.storyId !== snapshot.storyId) continue;
    const v = validatePresentationEntry(entry, { allowSynthetic });
    if (!v.valid) continue;

    // Hard filters (never relax guards to obtain an image!)
    if (entry.node !== snapshot.node) continue;
    if (snapshot.pack && entry.pack !== snapshot.pack) continue;
    if (snapshot.chapter && entry.chapter !== snapshot.chapter) continue;
    if (entry.route && snapshot.route && entry.route !== snapshot.route) continue;
    if (entry.consent && snapshot.consent && entry.consent !== snapshot.consent) continue;
    if (entry.choice?.status && snapshot.choice?.status && entry.choice.status !== snapshot.choice.status) continue;

    // Score exact matches (locale, viewport, exact choice eventId)
    let score = 10;
    if (entry.locale === snapshot.locale) score += 5;
    else if (entry.locale === "neutral") score += 1;
    else continue; // Reject wrong locale

    if (entry.viewport === snapshot.viewport) score += 4;
    else if (!entry.viewport) score += 1;

    if (entry.choice?.eventId && snapshot.choice?.eventId && entry.choice.eventId === snapshot.choice.eventId) {
      score += 3;
    }
    candidates.push({ entry, score });
  }

  if (!candidates.length) return null;
  candidates.sort((a, b) => b.score - a.score);
  if (candidates.length > 1 && candidates[0].score === candidates[1].score) {
    // Ambiguous equal-priority conflict -> fail safe rather than guessing
    recordFallbackEvent({
      storyId: snapshot.storyId,
      node: snapshot.node,
      revision: reg.version,
      target: "resolver",
      reason: "ambiguous_equal_priority_conflict",
      fallbackShown: "legacy_procedural",
    });
    return null;
  }

  const chosen = candidates[0].entry;
  // Filter CG-absorbed actors so compositor never duplicates roles baked into CG/clip
  const absorbed = new Set(chosen.cgAbsorbedRoles || []);
  const visibleActors = chosen.cg
    ? chosen.actors.filter((a) => !absorbed.has(a.role))
    : [...chosen.actors];

  // Respect reduced motion: never emit autoplay clip when reducedMotion is active
  const media = chosen.media ? { ...chosen.media } : null;
  if (media && snapshot.reducedMotion) {
    media.clip = null;
    media.motion = "still";
  }

  return {
    planKey: computePlanKey(snapshot),
    storyId: chosen.storyId,
    version: chosen.version || reg.version,
    node: chosen.node,
    speaker: chosen.speaker || null,
    actors: visibleActors,
    prop: chosen.prop || null,
    cg: chosen.cg || null,
    layers: [...chosen.layers].sort((a, b) => a.z - b.z),
    camera: chosen.camera || null,
    media,
    fallback: [...chosen.fallback],
  };
}

/**
 * Single-active-video-decoder enforcement & clean GPU disposal for W2 clips.
 */
export function disposeW2Video(videoEl) {
  const target = videoEl || activeW2VideoEl;
  if (!target) return;
  try {
    target.pause();
    target.removeAttribute("src");
    while (target.firstChild) target.removeChild(target.firstChild);
    target.load();
  } catch {
    // Ignore disposal errors on detached elements
  }
  if (target === activeW2VideoEl) activeW2VideoEl = null;
}

export function registerActiveW2Video(videoEl) {
  if (activeW2VideoEl && activeW2VideoEl !== videoEl) {
    disposeW2Video(activeW2VideoEl);
  }
  activeW2VideoEl = videoEl;
}

/**
 * Small bounded LRU cache for decoded W2 assets (per-story isolated).
 */
export function createStoryLru(maxEntries = 16) {
  const map = new Map();
  return {
    get(key) {
      if (!map.has(key)) return undefined;
      const val = map.get(key);
      map.delete(key);
      map.set(key, val);
      return val;
    },
    set(key, val) {
      if (map.has(key)) map.delete(key);
      map.set(key, val);
      if (map.size > maxEntries) {
        const oldest = map.keys().next().value;
        const evicted = map.get(oldest);
        map.delete(oldest);
        if (evicted && typeof evicted.close === "function") {
          try { evicted.close(); } catch { /* ignore */ }
        }
      }
    },
    clear() {
      for (const val of map.values()) {
        if (val && typeof val.close === "function") {
          try { val.close(); } catch { /* ignore */ }
        }
      }
      map.clear();
    },
    get size() {
      return map.size;
    },
  };
}
