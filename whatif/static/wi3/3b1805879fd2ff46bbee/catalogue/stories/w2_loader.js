// Lazy per-story and per-pack loader for W2 Dreamlife full-campaign stories.
// Keeps startup payload tiny (~50 KB index) and loads 15-chapter packs on demand.
import {
  resolveEffectiveSetting,
  synthesizeW2BgUrl,
  synthesizeW2CgUrl,
  synthesizeW2CharacterUrl,
  synthesizeW2MapUrl,
  synthesizeW2CoverUrl,
  synthesizeW2PropUrl,
} from "../../episode/w2_art_director.js";
import {
  isPass5EnabledForStory,
  validateAssetRecord,
  registerStoryPresentation,
  recordFallbackEvent,
} from "../../episode/w2_pass5_presentation.js";
import { assetUrl } from "./story03_loader.js";

// Lazy non-blocking bridge to Lane N editorial modules so isolated catalogue
// fixtures that omit static/wi3/editorial never fail module evaluation.
let cleanW2ViFn = (s) => s;
let isProductionSpecAppendixFn = () => false;
let resolveHarmonizedMcFn = null;
let hasConsequenceOverlayStoryFn = () => false;
let applyConsequenceOverlayToChapterFn = null;
let mergeConsequenceOverlayIntoLocaleFn = null;
let editorialLoadPromise = null;
function ensureEditorialModules() {
  if (!editorialLoadPromise) {
    editorialLoadPromise = Promise.all([
      import("../../editorial/vi_clean.js")
        .then((m) => {
          if (typeof m?.cleanW2VietnameseText === "function") cleanW2ViFn = m.cleanW2VietnameseText;
          if (typeof m?.isProductionSpecAppendixText === "function") {
            isProductionSpecAppendixFn = m.isProductionSpecAppendixText;
          }
        })
        .catch(() => {}),
      import("../../editorial/dossier.js")
        .then((m) => {
          if (typeof m?.resolveHarmonizedMcAsset === "function") resolveHarmonizedMcFn = m.resolveHarmonizedMcAsset;
        })
        .catch(() => {}),
      import("../../editorial/consequence_sidecars.js")
        .then((m) => {
          if (typeof m?.hasConsequenceOverlayStory === "function") {
            hasConsequenceOverlayStoryFn = m.hasConsequenceOverlayStory;
          }
          if (typeof m?.applyConsequenceOverlayToChapter === "function") {
            applyConsequenceOverlayToChapterFn = m.applyConsequenceOverlayToChapter;
          }
          if (typeof m?.mergeConsequenceOverlayIntoLocale === "function") {
            mergeConsequenceOverlayIntoLocaleFn = m.mergeConsequenceOverlayIntoLocale;
          }
        })
        .catch(() => {}),
    ]);
  }
  return editorialLoadPromise;
}
ensureEditorialModules();

const TRUSTED_W2_CDN_ORIGINS = new Set(["https://assets.unfoldialab.com"]);
const STAGING_ALL_SESSION_KEY = "wi3_staging_show_all";
const PENDING_ASSET_STATUSES = new Set(["pending", "planned", "missing", "todo", "failed", "queued"]);

// Runtime non-destructive V3 localization registry (avoids mutating w2_index.json / meta.json on disk).
const FULL_4_LANGS = Object.freeze(["vi", "id", "en", "zh"]);
export const V3_PILOT_STORY_LANGS = Object.freeze({
  w2_ct_02: FULL_4_LANGS,
  w2_ct_03: FULL_4_LANGS,
  w2_s01: FULL_4_LANGS,
  w2_s02: FULL_4_LANGS,
  w2_s05: FULL_4_LANGS,
  w2_s06: FULL_4_LANGS,
  w2_s07: FULL_4_LANGS,
  w2_w2_016: FULL_4_LANGS,
  w2_w2_017: FULL_4_LANGS,
  w2_w2_019: FULL_4_LANGS,
  w2_w2_020: FULL_4_LANGS,
});

function mergeV3PilotLangs(storyId, existing) {
  const base = Array.isArray(existing) && existing.length ? existing : ["vi"];
  const pilot = V3_PILOT_STORY_LANGS[storyId];
  if (!pilot) return base;
  const merged = [...base];
  for (const l of pilot) {
    if (!merged.includes(l)) merged.push(l);
  }
  return merged;
}

export function isStagingComicFiltered() {
  if (typeof window === "undefined" || !window.location) return false;
  const searchParams = new URLSearchParams(window.location.search || "");
  const hashQuery = (window.location.hash || "").split("?")[1] || "";
  const hashParams = new URLSearchParams(hashQuery);

  const allParam = searchParams.get("all") ?? hashParams.get("all");
  if (allParam === "1" || allParam === "true") {
    try {
      window.sessionStorage?.setItem(STAGING_ALL_SESSION_KEY, "1");
    } catch {}
    return false;
  }
  if (allParam === "0" || allParam === "false") {
    try {
      window.sessionStorage?.removeItem(STAGING_ALL_SESSION_KEY);
    } catch {}
  }
  try {
    if (window.sessionStorage?.getItem(STAGING_ALL_SESSION_KEY) === "1") {
      return false;
    }
  } catch {}

  const host = String(window.location.hostname || "").toLowerCase();
  const forceFilter =
    searchParams.get("stagingFilter") === "1" ||
    hashParams.get("stagingFilter") === "1";
  return host === "staging.unfoldialab.com" || forceFilter;
}

function applyStagingFilterToIndex(raw) {
  if (!raw || !isStagingComicFiltered()) return raw;
  const allStories = Array.isArray(raw.stories) ? raw.stories : [];
  const filteredStories = allStories.filter(
    (s) => s && (s.storyId === "story03" || s.comicReady === true),
  );
  const filteredGenres = (Array.isArray(raw.genres) ? raw.genres : [])
    .map((g) => ({
      ...g,
      count: filteredStories.filter((s) => s.tabNum === g.tabNum).length,
    }))
    .filter((g) => g.count > 0);
  const totalChapters = filteredStories.reduce((acc, s) => acc + (s.chapters || 0), 0);
  return {
    ...raw,
    stories: filteredStories,
    genres: filteredGenres,
    totalStories: filteredStories.length,
    totalChapters,
    stagingFiltered: true,
  };
}

export function resolveW2AssetUrl(manifest, id, explicit, variant = "src") {
  if (!id) return null;
  const list = manifest?.assets;
  const rec = Array.isArray(list)
    ? list.find((a) => a.id === id || a.assetId === id)
    : list?.[id];
  if (!rec || PENDING_ASSET_STATUSES.has(String(rec.status || "").toLowerCase())) {
    return null;
  }
  const path = typeof rec === "string" ? rec : rec[variant] || rec.src || rec.path || rec.url || explicit;
  if (!path || typeof path !== "string" || path.includes("..")) return null;
  if (path.startsWith("data:image/svg+xml;charset=utf-8,")) return path;
  if (path.startsWith("https://")) {
    try {
      const url = new URL(path);
      return TRUSTED_W2_CDN_ORIGINS.has(url.origin) ? url.href : null;
    } catch {
      return null;
    }
  }
  return assetUrl(manifest, id, explicit, variant);
}

const VI_DIACRITIC_CHECK_RE = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;
const ASCII_DEV_SLUG_RE = /^(?:\d{2}\s+)?[A-Za-z0-9][A-Za-z0-9 _\-/&:,.']+$/;

/**
 * Clean W2 location caption for VI HUD:
 *  - Suppresses raw English/ASCII developer slugs (e.g. "02 Train Compartment Warm Lamp", "BG_W2042_...")
 *  - Suppresses overly long raw scene-description paragraphs (> 64 chars)
 */
function cleanW2LocationCaption(rawTitle) {
  if (typeof rawTitle !== "string") return "";
  const s = rawTitle.trim();
  if (!s) return "";
  if (/^(?:BG|CG|PROP|MAP)_[A-Z0-9_]+$/i.test(s)) return "";
  if (!VI_DIACRITIC_CHECK_RE.test(s) && ASCII_DEV_SLUG_RE.test(s)) return "";
  if (s.length > 64) return "";
  return s;
}

export function isW2StoryId(id) {
  return typeof id === "string" && /^w2_[a-z0-9_]+$/.test(id);
}

let indexPromise = null;
let indexData = null;
const bundleCache = new Map();

export function getCachedW2Index() {
  return applyStagingFilterToIndex(indexData);
}

const VI_STAT_LABELS = Object.freeze({
  Truth_Progress: "Tiến Độ Chân Tướng",
  Agency_Dignity: "Bản Lĩnh & Phẩm Giá",
  Medical_Mastery: "Y Thuật",
  Court_Trust: "Tín Nhiệm Triều Đình",
  Tactical_Edge: "Ưu Thế Chiến Thuật",
  Poison_Insight: "Thấu Hiểu Độc Dược",
  Patient_Vitality: "Sinh Lực",
  Resolve: "Ý Chí",
  Tactical_Wit: "Mưu Lược",
  Wit_Power: "Trí Lực",
  Regret_Meter: "Dư Âm Nuối Tiếc",
  Merchant_Wit: "Tài Thương Lược",
  Medical_Wit: "Y Lý",
  Frontier_Intel: "Tình Báo Biên Ải",
  Forensic_Wit: "Pháp Y Suy Luận",
  Court_Prestige: "Uy Vọng Triều Đình",
  Neutrality_Balance: "Thế Cân Bằng",
  Business_Acumen: "Nhạy Bén Kinh Doanh",
  Court_Power: "Quyền Lực Triều Đình",
  Suspicion: "Hoài Nghi",
  Desire_Trust: "Rung Động",
  Case_Evidence: "Bằng Chứng Oan Án",
  Memory_Fragments: "Mảnh Ký Ức",
  Court_Reputation: "Thanh Danh Triều Đình",
  Medical_Skill: "Kỹ Năng Y Thuật",
  Cure_Stability: "Ổn Định Trị Liệu",
  Merchant_Power: "Thế Lực Thương Gia",
  countdown_day: "Đếm Ngược",
  blackening: "Hắc Hóa",
  heartbeat: "Nhịp Tim",
  righteous_mask: "Mặt Nạ Chính Đạo",
  dao_heart: "Đạo Tâm",
  demon_qi: "Ma Khí",
  spiritual_power: "Linh Lực",
  heavenly_tribulation: "Thiên Kiếp",
  heart_resonance: "Tâm Linh Tương Thông",
  memory_fragments: "Mảnh Ký Ức",
  beasts_tamed: "Linh Thú Thu Phục",
  cultivation_realm: "Cảnh Giới Tu Vi",
  sword_intent: "Kiếm Ý",
  pill_purity: "Đan Dược Tinh Thuần",
  ghost_market_rep: "Danh Tiếng Quỷ Thị",
  dragon_bond: "Long Duyên",
  seals_broken: "Phong Ấn Đã Giải",
  tide_control: "Khống Thủy",
  dan_dao: "Đan Đạo",
  mind_stability: "Tâm Cảnh Ổn Định",
  town_trust: "Tín Nhiệm Trấn Cổ",
  faction_balance: "Cân Bằng Thế Lực",
  humanity: "Nhân Tính",
  mind_state: "Tâm Trạng",
  wit: "Mưu Trí",
  power: "Quyền Thế",
  suspicion: "Nghi Ngờ",
  Summer_Warmth: "Hơi Ấm Mùa Hạ",
  Town_Preservation: "Giữ Gìn Thị Trấn",
  FiveYear_Closure: "Khép Lại Năm Năm",
  Free_Spirit: "Tâm Hồn Tự Do",
  Heart_Honesty: "Thành Thật Cảm Xúc",
  Bond_Depth: "Gắn Kết Sâu Sắc",
  Business_Authority: "Thương Uy",
  Scheming_Wit: "Tâm Kế",
  True_Affection: "Chân Tình",
  Shareholder_Trust: "Tín Nhiệm Cổ Đông",
  Corporate_Control: "Quyền Kiểm Soát",
  Sanity_Resolve: "Ý Chí Tỉnh Táo",
  Rules_Compliance: "Tuân Thủ Nội Quy",
  Fame: "Danh Tiếng",
  Acting_Skill: "Diễn Xuất",
  Public_Sentiment: "Thiện Cảm Công Chúng",
  Career_Reputation: "Uy Tín Sự Nghiệp",
  Prince_Sight_Will: "Ý Chí Cứu Thị Lực",
  Hidden_Painting_Cipher: "Mật Mã Cổ Họa",
  Restoration_Power: "Phục Chế Quyền Lực",
  Art_Wit: "Mỹ Học Suy Luận",
  Art_Mastery: "Tài Họa Sư",
  Royal_Disguise_Integrity: "Bí Mật Thân Phận",
  Steppe_Sovereignty: "Chủ Quyền Thảo Nguyên",
  Border_Peace_Index: "Hòa Bình Biên Ải",
  Steppe_Prestige: "Uy Danh Thảo Nguyên",
});

export const COMMON_W2_STAT_I18N = Object.freeze({
  Summer_Warmth: { vi: "Hơi Ấm Mùa Hạ", en: "Summer Warmth", id: "Kehangatan Musim Panas", zh: "盛夏暖意" },
  Town_Preservation: { vi: "Giữ Gìn Thị Trấn", en: "Town Preservation", id: "Kelestarian Kota", zh: "小镇守护" },
  FiveYear_Closure: { vi: "Khép Lại Năm Năm", en: "Five-Year Closure", id: "Penutup Lima Tahun", zh: "五年释怀" },
  Free_Spirit: { vi: "Tâm Hồn Tự Do", en: "Free Spirit", id: "Jiwa Bebas", zh: "自由心境" },
  Heart_Honesty: { vi: "Thành Thật Cảm Xúc", en: "Heart Honesty", id: "Kejujuran Hati", zh: "真心坦诚" },
  Bond_Depth: { vi: "Gắn Kết Sâu Sắc", en: "Bond Depth", id: "Kedalaman Ikatan", zh: "羁绊深度" },
  Agency_Dignity: { vi: "Bản Lĩnh & Phẩm Giá", en: "Agency & Dignity", id: "Harga Diri", zh: "风骨与自持" },
  Truth_Progress: { vi: "Tiến Độ Chân Tướng", en: "Truth Progress", id: "Progres Kebenaran", zh: "真相进度" },
  Court_Power: { vi: "Quyền Lực Triều Đình", en: "Court Power", id: "Kuasa Istana", zh: "朝堂权柄" },
  Court_Trust: { vi: "Tín Nhiệm Triều Đình", en: "Court Trust", id: "Kepercayaan Istana", zh: "朝堂信任" },
  Medical_Mastery: { vi: "Y Thuật", en: "Medical Mastery", id: "Keahlian Medis", zh: "医道造诣" },
  Poison_Insight: { vi: "Thấu Hiểu Độc Dược", en: "Poison Insight", id: "Wawasan Racun", zh: "毒理洞察" },
  Patient_Vitality: { vi: "Sinh Lực", en: "Patient Vitality", id: "Vitalitas Pasien", zh: "病患生机" },
  Medical_Skill: { vi: "Kỹ Năng Y Thuật", en: "Medical Skill", id: "Keterampilan Medis", zh: "医术精进" },
  Court_Reputation: { vi: "Thanh Danh Triều Đình", en: "Court Reputation", id: "Reputasi Istana", zh: "朝堂声望" },
  Regret_Meter: { vi: "Dư Âm Nuối Tiếc", en: "Regret Meter", id: "Rasa Penyesalan", zh: "追悔值" },
  Frontier_Intel: { vi: "Tình Báo Biên Ải", en: "Frontier Intel", id: "Intel Perbatasan", zh: "边关情报" },
  Memory_Fragments: { vi: "Mảnh Ký Ức", en: "Memory Fragments", id: "Fragmen Memori", zh: "记忆碎片" },
  Merchant_Power: { vi: "Thế Lực Thương Gia", en: "Merchant Power", id: "Pengaruh Dagang", zh: "商道势力" },
  Business_Authority: { vi: "Thương Uy", en: "Business Authority", id: "Otoritas Bisnis", zh: "商界威望" },
  Scheming_Wit: { vi: "Tâm Kế", en: "Scheming Wit", id: "Kecerdikan", zh: "心计谋略" },
  True_Affection: { vi: "Chân Tình", en: "True Affection", id: "Ketulusan Hati", zh: "真心相付" },
  Shareholder_Trust: { vi: "Tín Nhiệm Cổ Đông", en: "Shareholder Trust", id: "Kepercayaan Pemegang Saham", zh: "股东信任" },
  Corporate_Control: { vi: "Quyền Kiểm Soát", en: "Corporate Control", id: "Kendali Perusahaan", zh: "集团掌控" },
  Sanity_Resolve: { vi: "Ý Chí Tỉnh Táo", en: "Sanity & Resolve", id: "Kewarasan & Tekad", zh: "理智意志" },
  Rules_Compliance: { vi: "Tuân Thủ Nội Quy", en: "Rules Compliance", id: "Kepatuhan Aturan", zh: "规则遵守" },
  Fame: { vi: "Danh Tiếng", en: "Fame", id: "Ketenaran", zh: "星途名气" },
  Acting_Skill: { vi: "Diễn Xuất", en: "Acting Skill", id: "Keahlian Akting", zh: "演技实力" },
  Public_Sentiment: { vi: "Thiện Cảm Công Chúng", en: "Public Sentiment", id: "Opini Publik", zh: "公众口碑" },
  Career_Reputation: { vi: "Uy Tín Sự Nghiệp", en: "Career Reputation", id: "Reputasi Karier", zh: "事业口碑" },
  Prince_Sight_Will: { vi: "Ý Chí Cứu Thị Lực", en: "Prince Sight Will", id: "Tekad Pemulihan", zh: "复明执念" },
  Hidden_Painting_Cipher: { vi: "Mật Mã Cổ Họa", en: "Painting Cipher", id: "Sandi Lukisan", zh: "古画密文" },
  Restoration_Power: { vi: "Phục Chế Quyền Lực", en: "Restoration Power", id: "Daya Restorasi", zh: "修复造诣" },
  Art_Wit: { vi: "Mỹ Học Suy Luận", en: "Art Wit", id: "Naluri Seni", zh: "画道巧思" },
  Art_Mastery: { vi: "Tài Họa Sư", en: "Art Mastery", id: "Keahlian Melukis", zh: "丹青造诣" },
  Royal_Disguise_Integrity: { vi: "Bí Mật Thân Phận", en: "Disguise Integrity", id: "Integritas Samaran", zh: "伪装隐秘" },
  Steppe_Sovereignty: { vi: "Chủ Quyền Thảo Nguyên", en: "Steppe Sovereignty", id: "Kedaulatan Stepa", zh: "草原主权" },
  Border_Peace_Index: { vi: "Hòa Bình Biên Ải", en: "Border Peace", id: "Damai Perbatasan", zh: "边境安宁" },
  Steppe_Prestige: { vi: "Uy Danh Thảo Nguyên", en: "Steppe Prestige", id: "Wibawa Stepa", zh: "草原威望" },
  dao_heart: { vi: "Đạo Tâm", en: "Dao Heart", id: "Hati Dao", zh: "道心" },
  demon_qi: { vi: "Ma Khí", en: "Demon Qi", id: "Aura Iblis", zh: "魔气" },
  spiritual_power: { vi: "Linh Lực", en: "Spiritual Power", id: "Tenaga Spiritual", zh: "灵力" },
  heavenly_tribulation: { vi: "Thiên Kiếp", en: "Heavenly Tribulation", id: "Cobaan Langit", zh: "天劫" },
  Suspicion: { vi: "Hoài Nghi", en: "Suspicion", id: "Kecurigaan", zh: "疑心" },
  Desire_Trust: { vi: "Rung Động", en: "Desire & Trust", id: "Rasa & Percaya", zh: "心动信任" },
  Case_Evidence: { vi: "Bằng Chứng Oan Án", en: "Case Evidence", id: "Bukti Kasus", zh: "案件证据" },
  Tactical_Wit: { vi: "Mưu Lược", en: "Tactical Wit", id: "Kecerdikan Taktis", zh: "战术谋略" },
  Tactical_Edge: { vi: "Ưu Thế Chiến Thuật", en: "Tactical Edge", id: "Keunggulan Taktis", zh: "战术优势" },
  Resolve: { vi: "Ý Chí", en: "Resolve", id: "Tekad", zh: "意志" },
});

const STORY_PRIMARY_STATS_OVERRIDE = Object.freeze({
  w2_s06: ["Summer_Warmth", "Town_Preservation", "FiveYear_Closure", "Free_Spirit"],
  w2_s01: ["Heart_Honesty", "Bond_Depth", "Agency_Dignity"],
});

const THEME_FALLBACK_STATS = Object.freeze({
  "sunlit-campus": ["Summer_Warmth", "Heart_Honesty", "Agency_Dignity"],
  "velvet-spotlight": ["Agency_Dignity", "Resolve", "True_Affection"],
  "occult-folklore": ["Sanity_Resolve", "Truth_Progress", "Resolve"],
  "noir-dossier": ["Case_Evidence", "Truth_Progress", "Resolve"],
  "tactical-ember": ["Tactical_Edge", "Resolve", "Agency_Dignity"],
  "gothic-cathedral": ["Resolve", "Truth_Progress", "Agency_Dignity"],
  "celestial-jade": ["dao_heart", "spiritual_power", "Truth_Progress"],
});

const PINYIN_TO_VI_TOKENS = Object.freeze({
  xiao: ["tieu"],
  shen: ["tham"],
  lu: ["luc", "lo"],
  xie: ["ta"],
  pei: ["bui"],
  gu: ["co"],
  lin: ["lam"],
  su: ["to"],
  chen: ["tran"],
  ji: ["ky"],
  qin: ["tan"],
  fu: ["pho"],
  zhou: ["chu"],
  jiang: ["giang"],
  chu: ["so", "chu"],
  song: ["tong"],
  he: ["ha", "ho"],
  li: ["ly", "le"],
  ye: ["da", "diep"],
  yan: ["yen", "ngon", "nghiem"],
  qing: ["thanh", "tinh"],
  shuang: ["suong"],
  mo: ["mac"],
  xuan: ["huyen", "tuyen"],
  cheng: ["thanh", "trinh", "thua"],
  huai: ["hoai"],
  jing: ["canh", "kinh", "tinh"],
  xun: ["tuan", "tam", "chieu"],
  mi: ["mich", "mi", "mat"],
  yuan: ["uyen", "nguyen", "vien"],
  yu: ["du", "vu", "ngoc"],
  ze: ["trach"],
  zhe: ["triet"],
  han: ["han"],
  an: ["an"],
  yi: ["y", "dat", "nghi", "duc"],
  chi: ["tri"],
  xi: ["khe", "hy"],
});

const MC_THOUGHT_SPEAKERS = new Set([
  "noi_tam_ban",
  "noi_tam_mc",
  "noi_tam_toi",
  "noi_tam",
  "suy_nghi_cua_ban",
  "suy_nghi_mc",
  "suy_nghi_toi",
]);
const MC_DIALOGUE_SPEAKERS = new Set(["ban", "toi", "mc_le_trao_giai", "mc_san_khau"]);
const NARRATION_STAGE_SPEAKERS = new Set([
  "dan_chuyen",
  "nguoi_dan_chuyen",
  "loi_dan",
  "dien_bien",
  "dien_bien_dac_biet",
  "hau_qua",
  "sfx",
  "hanh_dong",
  "loi_thoai",
  "cau_hoi",
  "dat",
  "hoan_hao",
  "that_bai",
  "thao_tac_chuan",
  "thu_tu_ngat_chuan",
  "nhan_vat_duoc_chon",
  "thiet_ke_am_thanh",
  "hai_mini",
  "ba_mini",
  "bon_mini",
  "loa_phat_thanh",
  "loa_phat_thanh_tren_tau",
  "giao_dien_ui",
  "he_thong_thong_bao",
  "thanh_am_bi_an",
  "co_che_mini",
  "ban_biet_ro",
  "toi_gat_dau_dut_khoat",
]);

function stripViAccents(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function titleCaseWords(s) {
  return String(s || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function buildChapterDiacriticIndex(ch) {
  const map = new Map();
  const texts = [...(ch.meta || [])];
  for (const sc of ch.scenes || []) {
    if (sc.title) texts.push(sc.title);
    for (const nd of sc.nodes || []) {
      if (typeof nd.text === "string") texts.push(nd.text);
    }
  }
  const wordRe = /[\p{L}\p{N}]+/gu;
  for (const t of texts) {
    const words = t.match(wordRe);
    if (!words || words.length < 1) continue;
    const stripped = words.map(stripViAccents);
    for (let i = 0; i < words.length; i++) {
      // Only index capitalized phrases or 2..5 word spans to keep index fast and accurate
      const c0 = words[i].charAt(0);
      if (c0 !== c0.toUpperCase()) continue;
      let slug = "";
      let disp = "";
      for (let len = 1; len <= 5 && i + len <= words.length; len++) {
        const w = words[i + len - 1];
        const sw = stripped[i + len - 1];
        if (!sw) break;
        slug = len === 1 ? sw : `${slug}_${sw}`;
        disp = len === 1 ? w : `${disp} ${w}`;
        if (!map.has(slug)) map.set(slug, titleCaseWords(disp));
      }
    }
  }
  return map;
}

function isNonCharacterStageSpeaker(spk, statSlugSet) {
  if (!spk) return false;
  if (/^\d+$/.test(spk)) return true;
  if (NARRATION_STAGE_SPEAKERS.has(spk) || statSlugSet?.has?.(spk)) return true;
  if (
    /^(ket_qua_lua_chon|ket_qua_nhanh|ket_qua_|neu_chon|lua_chon_|tong_ket_|xem_truoc_|thong_so_|cot_moc_|affection_|respect_|trust_|loyalty_|thien_cam_|niem_tin_|toi_|ban_|mc_lap_tuc_|sac_mat_mc_|noi_tam_|khi_doan_tau_|khi_dong_ho_|tai_dung_hien_truong_|ben_trai_la_giong_|mot_tin_nhan_an_danh_|dien_thoai_tren_ban_|anh_mat_|doi_mat_|loa_phat_thanh|thiet_ke_am_thanh|hai_mini|mini_game|gameplay_)/.test(
      spk,
    )
  ) {
    return true;
  }
  if (
    /^(buoc|luot|manh|luong|tang|ca|mui|nhip|don|du_kien|chi_tiet|hang_muc|chuong_ngai|sac_do|nguon|neo|bang|mat_tran|thao_tac|cua_ai|quy_tac_so|an_ky|dung|phong_vip_so)_\d+/.test(
      spk,
    )
  ) {
    return true;
  }
  const parts = spk.split("_");
  if (
    parts.length >= 4 &&
    /_(gat_dau|mim_cuoi|bat_cuoi|nhiu_may|lac_dau|nhuong_may|reo_len|vo_vai|cui_dau|het_vang|het_that_thanh|rung_dong|run_ray|sung_nguoi|goi_khe|bien_doi|hoan_toan|biet_ro|tan_dong|buoc_vao|quay_lai|nhin_thang|khong_noi)_/.test(
      `_${spk}_`,
    )
  ) {
    return true;
  }
  return false;
}

function normalizeCastDisplayName(name, id) {
  let n = String(name || "").replace(/^\*+|\*+$/g, "").trim();
  if (!n) n = titleCaseWords(String(id || "").replaceAll("_", " "));
  const letters = n.replace(/[^\p{L}]/gu, "");
  if (letters.length >= 2 && n === n.toUpperCase()) {
    n = n
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }
  return n;
}

function inferViGender(npc) {
  const id = String(npc?.id || "").toLowerCase();
  const raw = `${npc?.name || ""} ${npc?.role || ""} ${npc?.title || ""}`;
  if (
    /\b(Bà\s|Bà$|Cụ\sBà|Bà\sNgoại|Bà\sNội|Bà\sCố|Mẹ\s|Mẫu\sThân|Hoàng\sHậu|Thái\sHậu|Quý\sPhi|Hiền\sPhi|Thục\sPhi|Đức\sPhi|Tiệp\sDư|Mỹ\sNhân|Tài\sNhân|Thường\sTại|Đáp\sỨng|Công\sChúa|Quận\sChúa|Phu\sNhân|Tiểu\sThư|Cô\sNương|Nữ\sHoàng|Nữ\sĐế|Thánh\sNữ|Sư\sTỷ|Sư\sMuội|Nha\sHoàn|Cung\sNữ|Ma\sMa|Vú\s|Chị\s|Cô\sGiáo|Nữ\sSinh|Nữ\sBác\sSĩ|Bạn\sGái|Quý\sCô|Lady\s|Bạch\sVi)\b/iu.test(
      raw,
    ) ||
    /^(ba_co|ba_ngoai|ba_noi|hoang_hau|ke_hoang_hau|thai_hau|quy_phi|cong_chua|phu_nhan|tieu_thu|ma_ma|mama_|nha_hoan|lady_|bach_vi$|ha_bang$|van_chieu$)/.test(
      id,
    )
  ) {
    return "female";
  }
  if (
    /\b(Thái\sSư|Ngự\sSử|Thái\sGiám|Công\sCông|Hoàng\sĐế|Nhiếp\sChính\sVương|Tướng\sQuân|Thị\sVệ)\b/iu.test(
      raw,
    ) ||
    /^(van_thai_su|ly_cong_cong|thai_giam)/.test(id)
  ) {
    return "male";
  }
  return npc?.gender === "female" ? "female" : "male";
}

const SCRAPED_TABLE_STAT_KEY_RE =
  /^(?:ch_?\d+.*coins?|mg\d*_ch_?\d+|mini_?game_?\d*|coin_?choice.*|total_?coins?|tong_?coins?|bang_?coin.*|luot_?chon_?coin.*|\d+_[a-z0-9_]+|\d+)$/i;
const SCRAPED_TABLE_STAT_LABEL_RE =
  /\b\d+\s*coins?\b|^mini[-\s]?game\b|^ch(?:ương|\.?)\s*\d+\s*[:(-]|^\*?\d+\.\s+/iu;
const REL_PREFIX_STAT_RE =
  /^(?:Affection|Trust|Respect|Rivalry|Fear|Suspicion|Thien_Cam|Niem_Tin)_/i;

export function isScrapedTableStatKey(id, labelVi = "") {
  const sid = String(id || "").trim();
  const lbl = String(labelVi || "").replace(/\*+/g, "").trim();
  if (!sid) return true;
  return SCRAPED_TABLE_STAT_KEY_RE.test(sid) || SCRAPED_TABLE_STAT_LABEL_RE.test(lbl);
}

function canonicalRawNodeSignature(nd) {
  return JSON.stringify({
    text: nd?.text ?? "",
    speakerId: nd?.speakerId ?? null,
    type: nd?.type ?? null,
    nextNodeId: nd?.nextNodeId ?? null,
    chapterEnd: Boolean(nd?.chapterEnd),
    endingId: nd?.endingId ?? null,
    cgId: nd?.cgId ?? null,
    stageCgId: nd?.stageCgId ?? null,
    conditions: nd?.conditions ?? null,
    gameplay: nd?.gameplay ?? null,
    choices: nd?.choices ?? null,
  });
}

const W2_MC_TOKEN_RE =
  /(^|[.!?:;\n"“‘(\[]\s*|[\-\u2013\u2014]\s+)?(?<![\p{L}\p{N}_])(?:MC|mc|Mc)(?![\p{L}\p{N}_])/gu;

export function replaceW2McToken(text, usePlaceholder = false) {
  if (typeof text !== "string" || !text) return text;
  if (!/(?<![\p{L}\p{N}_])(?:MC|mc|Mc)(?![\p{L}\p{N}_])/u.test(text)) return text;
  return text.replace(W2_MC_TOKEN_RE, (match, lead, offset) => {
    const mcStart = offset + (lead ? lead.length : 0);
    const mcEnd = offset + match.length;
    const before = text.slice(0, mcStart);
    const after = text.slice(mcEnd);
    const prevUpperWord = /(?<![\p{L}])[\p{Lu}]{2,}[\s:(\[\-\u2013\u2014]*$/u.test(before);
    const nextUpperWord = /^[\s:\)\]\-\u2013\u2014]*[\p{Lu}]{2,}(?![\p{L}])/u.test(after);
    const lineStart = before.lastIndexOf("\n") + 1;
    const lineEndIdx = text.indexOf("\n", mcEnd);
    const line = text.slice(lineStart, lineEndIdx === -1 ? text.length : lineEndIdx);
    const headerSpan = line.includes(":") ? line.slice(0, line.indexOf(":")) : line;
    const allCapsHeader =
      mcStart - lineStart <= headerSpan.length &&
      /[\p{Lu}].*[\p{Lu}]/u.test(headerSpan) &&
      !/\p{Ll}/u.test(headerSpan);
    if (prevUpperWord || nextUpperWord || allCapsHeader) {
      return (lead || "") + (usePlaceholder ? "{w2_mc_upper}" : "BẠN");
    }
    const isStart = offset === 0 || Boolean(lead);
    const repl = usePlaceholder ? (isStart ? "{w2_mc_cap}" : "{w2_mc}") : (isStart ? "Bạn" : "bạn");
    return (lead || "") + repl;
  });
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeCastCapitalization(text, castList) {
  if (typeof text !== "string" || !text || !Array.isArray(castList) || !castList.length) return text;
  let out = text;
  for (const c of castList) {
    const name = typeof c?.name === "string" ? c.name.trim() : "";
    if (name.length < 4 || !name.includes(" ")) continue;
    const rx = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRegExp(name)}(?![\\p{L}\\p{N}_])`, "giu");
    out = out.replace(rx, (m) => (m === name ? m : name));
  }
  return out;
}

function sanitizeW2MetaInPlace(meta) {
  if (!meta || meta._sanitizedW2Meta) return meta;
  meta._sanitizedW2Meta = true;
  meta.supportedLangs = mergeV3PilotLangs(meta.storyId, meta.supportedLangs);

  // 0. Replace leaked literal MC tokens and apply non-destructive VI hygiene cleaner
  if (meta.title && typeof meta.title.vi === "string") {
    meta.title.vi = cleanW2ViFn(meta.title.vi, { storyId: meta.storyId, key: "title.vi" });
  }
  for (const field of ["premise", "logline", "synopsis", "summary"]) {
    if (typeof meta[field] === "string") {
      meta[field] = cleanW2ViFn(replaceW2McToken(meta[field], false), { storyId: meta.storyId, key: field });
    } else if (meta[field] && typeof meta[field] === "object") {
      for (const [langKey, val] of Object.entries(meta[field])) {
        if (typeof val === "string") {
          const base = replaceW2McToken(val, false);
          meta[field][langKey] = langKey === "vi" ? cleanW2ViFn(base, { storyId: meta.storyId, key: `${field}.vi` }) : base;
        }
      }
    }
  }

  // 1. Clean markdown asterisks and enum prefixes in statsSchema, endingRoutes, chaptersIndex, and BG titles
  if (Array.isArray(meta.statsSchema)) {
    meta.statsSchema = meta.statsSchema
      .filter((s) => s && !isScrapedTableStatKey(s.id, s.labelVi))
      .map((s) => ({
        ...s,
        labelVi: String(s.labelVi || s.id || "")
          .replace(/\*+/g, "")
          .replace(/_/g, " ")
          .trim(),
      }));
  }
  if (meta.initialStats && typeof meta.initialStats === "object") {
    const cleanInit = {};
    for (const [k, v] of Object.entries(meta.initialStats)) {
      if (!isScrapedTableStatKey(k)) cleanInit[k] = v;
    }
    meta.initialStats = cleanInit;
  }
  if (meta.storyId === "w2_s05" && Array.isArray(meta.statsSchema)) {
    // Give Room 404 horror-authentic Vietnamese labels while preserving underlying stat IDs for save compatibility
    meta.statsSchema = meta.statsSchema.map((s) =>
      s.id === "Court_Power"
        ? { ...s, labelVi: "Định Tâm" }
        : s.id === "Truth_Progress"
          ? { ...s, labelVi: "Giải Mã 404" }
          : s,
    );
  }
  if (Array.isArray(meta.endingRoutes)) {
    meta.endingRoutes = meta.endingRoutes.map((er) => ({
      ...er,
      title: cleanW2ViFn(
        String(er.title || "")
          .replace(/\*+/g, "")
          .replace(/^ENDING_\d+[A-Z0-9_]*\s*[-:]\s*/i, "")
          .replace(/\s*\[[^\]]*(?:COIN|MAP_|BG_|CG_)[^\]]*\]/gi, "")
          .trim(),
        { storyId: meta.storyId, key: `ending.${er.id}` },
      ),
      badge: er.badge ? cleanW2ViFn(String(er.badge).replace(/\*+/g, "").trim(), { storyId: meta.storyId }) : er.badge,
    }));
  }
  if (Array.isArray(meta.chaptersIndex)) {
    meta.chaptersIndex = meta.chaptersIndex.map((ci) => ({
      ...ci,
      title: cleanW2ViFn(cleanW2TitleText(ci?.title || ""), { storyId: meta.storyId }),
    }));
  }
  if (Array.isArray(meta.mcPresets)) {
    meta.mcPresets = meta.mcPresets.map((mc) => {
      const stripPrompt = (str) =>
        String(str || "")
          .replace(/(?:\s*·\s*)?\b(?:Anime\s+Cinematic|Semi-realistic\s+2\.5D|2\.5D\/3D|Tears\s+of\s+Themis|Light\s+and\s+Night|SVSSS\s+meets|medium\s+bust-up\s+portrait|bust-up\s+portrait|waist-up\s+portrait)[\s\S]*$/iu, "")
          .replace(/--ar\s+\S+/gi, "")
          .replace(/\s*\(?\s*#[0-9A-Fa-f]{6}\s*\)?(?:\s*[–-]\s*#[0-9A-Fa-f]{6})?/g, "")
          .replace(/\*+/g, "")
          .replace(/\s{2,}/g, " ")
          .replace(/^[\s·,-]+|[\s·,-]+$/g, "")
          .trim();
      let cleanName = stripPrompt(mc?.name || mc?.id || "");
      let cleanDesc = stripPrompt(mc?.desc || "");
      if (cleanName.length > 42 && cleanName.includes(",")) {
        const parts = cleanName.split(",").map((p) => p.trim()).filter(Boolean);
        if (!cleanDesc) cleanDesc = cleanName;
        cleanName = parts[0];
      }
      if (cleanName.length > 64) {
        if (!cleanDesc) cleanDesc = cleanName;
        const cut = cleanName.slice(0, 64);
        const lastSpace = cut.lastIndexOf(" ");
        cleanName = (lastSpace > 24 ? cut.slice(0, lastSpace) : cut).trim();
      }
      if (!cleanDesc && cleanName) {
        cleanDesc = cleanName;
      }
      return {
        ...mc,
        name: cleanW2ViFn(cleanName || mc?.id || "Nhân vật chính", { storyId: meta.storyId }),
        desc: cleanW2ViFn(cleanDesc, { storyId: meta.storyId }),
      };
    });
  }
  if (meta.assetsMeta?.bgs && typeof meta.assetsMeta.bgs === "object") {
    for (const [bgKey, info] of Object.entries(meta.assetsMeta.bgs)) {
      if (info && typeof info === "object") {
        info.setting = resolveEffectiveSetting(meta, info, bgKey);
      }
      if (info && typeof info.title === "string" && /^BG_[A-Z0-9_]+$/i.test(info.title.trim())) {
        const pretty = info.title
          .replace(/^BG_[A-Z0-9]+?\d*_/i, "")
          .replace(/_/g, " ")
          .trim();
        if (pretty && !/^BG\s/i.test(pretty)) {
          info.title = titleCaseWords(pretty.toLowerCase());
        } else {
          info.title = `${meta.title?.vi || meta.code} · Bối cảnh`;
        }
      }
    }
  }

  // 2. Filter non-character stage/choice entries out of meta.cast and fix names/genders/primary status
  const statSlugSet = new Set([
    ...(meta.statsSchema || []).map((s) => stripViAccents(s.id).replace(/[^a-z0-9]+/g, "_")),
    ...Object.keys(VI_STAT_LABELS).map((k) => k.toLowerCase()),
  ]);
  const nonCharNameRe = /^(Nếu\s+chọn|Kết\s+quả|Nội\s+tâm|Lời\s+dẫn|Người\s+dẫn|Diễn\s+biến|Hậu\s+quả|Loa\s+phát\s+thanh|Thiết\s+kế\s+âm\s+thanh|Hai\s+Mini|Mini[\s-]game|Lựa\s+chọn\s+[A-D1-4]|Tôi$|Bạn$)/iu;
  const cleanedCast = [];
  const seenIds = new Set();
  for (const rawNpc of meta.cast || []) {
    const id = String(rawNpc?.id || "").trim();
    if (!id || seenIds.has(id)) continue;
    if (MC_THOUGHT_SPEAKERS.has(id) || MC_DIALOGUE_SPEAKERS.has(id) || isNonCharacterStageSpeaker(id, statSlugSet)) {
      continue;
    }
    const cleanName = normalizeCastDisplayName(rawNpc.name, id);
    const cleanRole = String(rawNpc.role || rawNpc.title || "")
      .replace(/\*+/g, "")
      .replace(/\b(?:BGM|SFX)_[A-Z0-9_\u2013-]+/gi, "")
      .trim();
    if (nonCharNameRe.test(cleanName) || /\b(?:Nhạc\s+Nền|Hiệu\s+Ứng\s*\(SFX)\b/iu.test(cleanRole)) {
      continue;
    }
    seenIds.add(id);
    cleanedCast.push({
      ...rawNpc,
      id,
      name: cleanW2ViFn(cleanName, { storyId: meta.storyId }),
      role: cleanW2ViFn(cleanRole, { storyId: meta.storyId }),
      ...(typeof rawNpc.bio === "string" ? { bio: cleanW2ViFn(rawNpc.bio, { storyId: meta.storyId }) } : {}),
      gender: inferViGender({ ...rawNpc, id, name: cleanName, role: cleanRole }),
    });
  }
  if (cleanedCast.length > 0 && !cleanedCast.some((c) => !c.secondary)) {
    const promoteCount = Math.min(4, cleanedCast.length);
    for (let i = 0; i < promoteCount; i++) {
      cleanedCast[i] = { ...cleanedCast[i], secondary: false };
    }
  }
  meta.cast = cleanedCast;
  return meta;
}

function cleanW2TitleText(raw) {
  if (typeof raw !== "string") return raw;
  return raw
    .replace(/\*+/g, "")
    .replace(/\s*\[[^\]]*(?:COINS?|MAP_|BG_|CG_|SFX_|BGM_)[^\]]*\]/gi, "")
    .replace(/\s*\([^)]*\b\d+\s*COINS?\b[^)]*\)/gi, "")
    .replace(/\s*\((?:MAP|BG|CG|PROP)_[A-Z0-9_]+\)/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function splitCamelOrUnderscore(raw) {
  return String(raw || "")
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .toLowerCase()
    .split("_")
    .filter(Boolean);
}

function matchAliasToCastNpc(aliasRaw, castList) {
  if (!aliasRaw || !castList?.length) return null;
  const primaryCast = castList.filter((c) => !c.secondary);
  const pool = primaryCast.length ? primaryCast : castList;
  const compactAlias = stripViAccents(aliasRaw).replace(/[^a-z0-9]/g, "");

  if (compactAlias.includes("hotelmanager") || compactAlias === "manager") {
    const mgr = castList.find((c) => c.id.includes("quan_ly") || c.id.includes("manager"));
    if (mgr) return mgr;
  }

  for (const c of castList) {
    const cidCompact = c.id.replace(/[^a-z0-9]/g, "");
    if (cidCompact === compactAlias) return c;
  }
  for (const c of pool) {
    const cidTokens = c.id.split("_").filter(Boolean);
    if (cidTokens[0] === compactAlias || cidTokens.join("") === compactAlias) return c;
  }

  // Try Pinyin syllable expansion against Vietnamese cast IDs (e.g. XiaoYan -> tieu_yen, Shen -> tham_thanh_yen)
  let syllables = splitCamelOrUnderscore(aliasRaw);
  if (syllables.length === 1) {
    // Greedy split for lowercase pinyin compounds like luchenzhou / xiaoyan / shensinian
    const knownKeys = Object.keys(PINYIN_TO_VI_TOKENS).sort((a, b) => b.length - a.length);
    const rem = syllables[0];
    const segs = [];
    let pos = 0;
    while (pos < rem.length) {
      const hit = knownKeys.find((k) => rem.startsWith(k, pos));
      if (!hit) break;
      segs.push(hit);
      pos += hit.length;
    }
    if (pos === rem.length && segs.length >= 1) syllables = segs;
  }

  const viCandidatesPerSyllable = syllables.map((s) => PINYIN_TO_VI_TOKENS[s] || [s]);
  let best = null;
  let bestScore = 0;
  for (const c of pool) {
    const cTokens = c.id.split("_").filter(Boolean);
    let score = 0;
    for (let i = 0; i < viCandidatesPerSyllable.length; i++) {
      const opts = viCandidatesPerSyllable[i];
      if (cTokens.some((ct) => opts.includes(ct))) score += i === 0 ? 2 : 3;
    }
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return bestScore >= 2 ? best : null;
}

function dataUrl(relPath) {
  const v =
    typeof window !== "undefined" && typeof window.WHATIF_V === "string" && window.WHATIF_V
      ? (relPath.includes("?") ? "&" : "?") + "v=" + encodeURIComponent(window.WHATIF_V)
      : "";
  return new URL("static/data/stories/" + relPath + v, document.baseURI);
}

function withContentHashUrl(rawUrl, hashHex) {
  if (typeof rawUrl !== "string" || !rawUrl) return rawUrl;
  if (/[?&]h=[a-f0-9]{8,}/i.test(rawUrl)) return rawUrl;
  if (typeof hashHex === "string" && /^[a-f0-9]{12,}/i.test(hashHex)) {
    return `${rawUrl}${rawUrl.includes("?") ? "&" : "?"}h=${hashHex.slice(0, 12)}`;
  }
  return rawUrl;
}

async function fetchJson(relPath, signal) {
  const res = await fetch(dataUrl(relPath), {
    cache: "no-cache",
    credentials: "same-origin",
    signal,
  });
  if (!res.ok) {
    throw Object.assign(new Error("w2:" + res.status), { status: res.status });
  }
  return res.json();
}

export async function loadW2Index() {
  if (indexData) return applyStagingFilterToIndex(indexData);
  if (!indexPromise) {
    indexPromise = Promise.all([fetchJson("w2_index.json"), ensureEditorialModules()])
      .then(([data]) => {
        for (const item of data?.stories || []) {
          item.supportedLangs = mergeV3PilotLangs(item.storyId, item.supportedLangs);
          for (const field of ["premise", "logline", "synopsis", "summary"]) {
            if (typeof item[field] === "string") {
              item[field] = cleanW2ViFn(replaceW2McToken(item[field], false), { storyId: item.storyId });
            } else if (item[field] && typeof item[field] === "object") {
              for (const [langKey, val] of Object.entries(item[field])) {
                if (typeof val === "string") {
                  const base = replaceW2McToken(val, false);
                  item[field][langKey] = langKey === "vi" ? cleanW2ViFn(base, { storyId: item.storyId }) : base;
                }
              }
            }
          }
        }
        indexData = data;
        return data;
      })
      .catch((e) => {
        indexPromise = null;
        throw e;
      });
  }
  const raw = await indexPromise;
  return applyStagingFilterToIndex(raw);
}

const SPRITE_EXPR_MAP = Object.freeze({
  CALM: "neutral",
  NEUTRAL: "neutral",
  SERIOUS: "cold",
  THOUGHTFUL: "neutral",
  CURIOUS: "neutral",
  COLD: "cold",
  STERN: "cold",
  STOIC: "cold",
  GUARDED: "cold",
  MYSTERIOUS: "cold",
  SMIRK: "cold",
  SUSPICIOUS: "cold",
  DETERMINED: "cold",
  FOCUSED: "cold",
  DEFENSIVE: "cold",
  PROTECTIVE: "cold",
  SMILE: "warm",
  WARM: "warm",
  CHEERFUL: "warm",
  GENTLE: "warm",
  HAPPY: "warm",
  SOFT: "warm",
  RELIEVED: "warm",
  RELAXED: "warm",
  PEACEFUL: "warm",
  FAREWELL: "warm",
  LOYAL: "warm",
  TENDER: "warm",
  DEVOTION: "warm",
  ANGRY: "angry",
  FURIOUS: "angry",
  GLARE: "angry",
  HOSTILE: "angry",
  ALERT: "shocked",
  SHOCKED: "shocked",
  SURPRISED: "shocked",
  TENSE: "shocked",
  FEARFUL: "shocked",
  SCARED: "shocked",
  URGENT: "shocked",
  REALIZATION: "shocked",
  SAD: "vulnerable",
  VULNERABLE: "vulnerable",
  HURT: "vulnerable",
  PAIN: "vulnerable",
  WORRIED: "vulnerable",
  PALE: "vulnerable",
  TEARFUL: "vulnerable",
  CRYING: "vulnerable",
  SACRIFICE: "vulnerable",
});

const SPRITE_NON_NAME_MODIFIERS = new Set([
  "LEFT",
  "RIGHT",
  "CENTER",
  "COAT",
  "VEST",
  "JACKET",
  "LANTERN",
  "FLASHLIGHT",
  "TEA",
  "WINDOW",
  "TRUE",
  "FORM",
  "TRANSLUCENT",
  "CATCHING",
  "MC",
  "FIRE",
  "SHADOW",
  "STEWARD",
  "CHOICE",
  "AND",
]);

function parseSingleSpriteTokenGroup(tokens, descText, castList) {
  if (!tokens.length) return null;
  let foundExpr = null;
  // Prefer rightmost recognized emotional token (e.g. ALERT_TENSE -> shocked, MYSTERIOUS_SAD -> vulnerable, FIRE_SMILE_SACRIFICE -> warm/vulnerable)
  for (let idx = tokens.length - 1; idx >= 1; idx--) {
    const up = tokens[idx].toUpperCase();
    if (SPRITE_EXPR_MAP[up]) {
      // If SMILE precedes SACRIFICE, keep warm bittersweet smile
      if (up === "SACRIFICE" && idx >= 1 && SPRITE_EXPR_MAP[tokens[idx - 1].toUpperCase()] === "warm") {
        foundExpr = "warm";
      } else {
        foundExpr = SPRITE_EXPR_MAP[up];
      }
      break;
    }
  }
  const nameTokens = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const up = tokens[idx].toUpperCase();
    if (idx > 0 && (SPRITE_EXPR_MAP[up] || SPRITE_NON_NAME_MODIFIERS.has(up))) break;
    nameTokens.push(tokens[idx]);
  }
  const npc =
    matchAliasToCastNpc(nameTokens.join("_"), castList) ||
    (tokens.length >= 2 ? matchAliasToCastNpc(tokens.slice(0, 2).join("_"), castList) : null) ||
    matchAliasToCastNpc(tokens[0], castList);
  if (!npc) return null;
  const descExpr = descText ? inferW2DialogueExpression(descText) : null;
  return { actor: npc.id, expression: foundExpr || descExpr || "neutral" };
}

const PURE_TAG_RE = /\[(?:BG|CG|SFX|SPRITE|BGM|VFX|CHOICE|GAMEPLAY|MUSIC|AMB)[^\]]*\]/gi;

function inferW2FoleySfxId(cleanText, w2Tab) {
  if (!cleanText || typeof cleanText !== "string") return null;
  const s = cleanText;
  const isHist = [1, 2, 10].includes(Number(w2Tab || 1));
  if (/xiềng\s*xích|xích\s*sắt/iu.test(s)) return "SFX_CHAIN";
  if (/tim\s*đập|nhịp\s*tim|thình\s*thịch/iu.test(s)) return "SFX_HEARTBEAT";
  if (/vó\s*ngựa|ngựa\s*phi/iu.test(s)) return "SFX_GALLOP";
  if (/rượu\s*độc|nhỏ\s*độc|thuốc\s*độc/iu.test(s)) return "SFX_POISON_DROP";
  if (isHist && /rút\s*(?:kiếm|đao|dao\s*găm|chủy\s*thủ)|lưỡi\s*(?:dao|kiếm|đao)|kề\s*(?:cổ|họng)/iu.test(s)) return "SFX_SWORD";
  if (isHist && /thánh\s*chỉ|mở\s*cuộn|chiếu\s*thư/iu.test(s)) return "SFX_EDICT";
  if (isHist && /đóng\s*ấn|hổ\s*phù|ngọc\s*tỷ/iu.test(s)) return "SFX_SEAL_STAMP";
  if (isHist && /rót\s*trà|chén\s*trà/iu.test(s)) return "SFX_TEA_POUR";
  if (isHist && /trâm\s*ngọc|cây\s*trâm/iu.test(s)) return "SFX_HAIRPIN";
  if (/cửa\s*gỗ|kẽo\s*kẹt|đẩy\s*cửa/iu.test(s)) return isHist ? "SFX_LATTICE_CREAK" : "SFX_DOOR_CREAK";
  if (/nến\s*tắt|gió\s*lùa|ngọn\s*nến\s*chao/iu.test(s)) return "SFX_CANDLE_GUST";
  if (/tiếng\s*bước\s*chân|bước\s*chân\s*vang/iu.test(s)) return "SFX_FOOTSTEPS";
  if (/điện\s*thoại\s*rung|tin\s*nhắn\s*đến/iu.test(s)) return "SFX_PHONE_VIBRATE";
  if (/tiếng\s*cười\s*lạnh|đồng\s*hồ\s*tích\s*tắc|kim\s*đồng\s*hồ/iu.test(s)) return "SFX_CLOCK_TICK";
  return null;
}

function inferW2DialogueExpression(cleanText) {
  if (!cleanText || typeof cleanText !== "string") return null;
  const s = cleanText;
  if (/(?:quát|gằn\s+giọng|nổi\s+giận|phẫn\s+nộ|nghiến\s+răng|trừng\s+mắt|đập\s+bàn)/iu.test(s)) return "angry";
  if (/(?:sững\s+người|sững\s+sờ|kinh\s+hãi|kinh\s+ngạc|giật\s+mình|hoảng\s+hốt|chết\s+lặng|chết\s+sững|mở\s+to\s+mắt|mở\s+lớn|đóng\s+sập|khóa\s+chặt|nghẹt\s+thở|bất\s+động)/iu.test(s)) return "shocked";
  if (/(?:nghẹn\s+ngào|rơi\s+lệ|nước\s+mắt|run\s+rẩy|khẽ\s+run|tái\s+nhợt|đau\s+nhói|khản\s+đặc|yếu\s+ớt|xót\s+xa|u\s+buồn|cô\s+độc|dằn\s+vặt)/iu.test(s)) return "vulnerable";
  if (/(?:lạnh\s+lùng|lạnh\s+lẽo|lạnh\s+băng|lạnh\s+nhạt|sắc\s+lạnh|cười\s+lạnh|nhếch\s+môi\s+lạnh|nghiêm\s+trọng|cảnh\s+giác|cảnh\s+báo|chắn\s+trước\s+mặt|đanh\s+lại)/iu.test(s)) return "cold";
  if (/(?:mỉm\s+cười|bật\s+cười|cười\s+rạng\s+rỡ|dịu\s+dàng|ấm\s+áp|khẽ\s+cười|ánh\s+mắt\s+mềm\s+lại|nhẹ\s+nhõm|thanh\s+thản|biết\s+ơn|tự\s+hào|yêu\s+thương|trân\s+trọng)/iu.test(s)) return "warm";
  return null;
}

function sanitizeW2NodeText(rawText, castList) {
  if (typeof rawText !== "string") return { text: rawText, stageCue: null, sfxId: null, hasExplicitSpriteCue: false, isInnerThought: false };
  let s = rawText;
  let stageCue = null;
  let sfxId = null;
  let hasExplicitSpriteCue = false;
  let isInnerThought = false;

  // 0. Strip [INNER THOUGHT - MC] / [INNER THOUGHT] and [SFX: ...] / [BGM: ...] / [CG: ...] colon tags
  if (/\[\s*INNER\s+THOUGHT[^\]]*\]/iu.test(s)) {
    isInnerThought = true;
    s = s.replace(/\[\s*INNER\s+THOUGHT[^\]]*\]\s*[-:]?\s*/giu, "");
  }
  s = s.replace(/\[\s*(?:SFX|BGM|VFX)\s*:[^\]]*\]\s*/giu, "");
  s = s.replace(/\[\s*(?:CG|BG)\s*:\s*([^\]]*)\]/giu, (_, desc) => {
    const clean = String(desc || "").trim();
    return /^[A-Z0-9_]+$/i.test(clean) ? "" : clean;
  });

  // 0b. Clean raw English MINI-GAME: outline headers
  if (/^\s*MINI[-\s]?GAME\s*:/iu.test(s)) {
    const goalMatch = /\bMục\s+tiêu\s*:\s*([\s\S]+)$/iu.exec(s);
    if (goalMatch && goalMatch[1].trim().length >= 8) {
      s = goalMatch[1].trim();
    } else {
      s = s.replace(/^\s*MINI[-\s]?GAME\s*:\s*/iu, "").trim();
    }
  }

  // 1. Preserve atmospheric prose inside `[BG_XXXX_NN: <scene description>]`, `[CG_XXXX_NN - <ending description>]`,
  //    or `[CAPTION: <narrative description>]` (while stripping editorial act-break `[CAPTION: KẾT THÚC HỒI...]`).
  s = s.replace(/\[\s*CAPTION\s*:\s*KẾT\s+THÚC\s+HỒI[^\]]*\]/giu, "");
  s = s.replace(/\[\s*CAPTION\s*:\s*([^\]]+)\]/giu, (_, desc) => String(desc || "").trim());
  s = s.replace(/\[(?:BG|CG)_[A-Z0-9_]+\s*(?::|[-\u2013\u2014]\s+)\s*([^\]]+)\]/gi, (_, desc) => String(desc || "").trim());

  // 2. Extract actor + expression cue(s) from `[SPRITE_NAME_EXPR]` or `[SPRITE_NAME_EXPR - description]` before stripping.
  const parsedSprites = [];
  s = s.replace(/\[\s*SPRITE_([A-Z0-9_]+)(?:\s*[-\u2013\u2014:]\s*([^\]]+))?\]/gi, (_, body, desc) => {
    const rawTokens = String(body || "").split("_").filter(Boolean);
    const andIdx = rawTokens.findIndex((t) => t.toUpperCase() === "AND");
    if (andIdx > 0 && andIdx < rawTokens.length - 1) {
      const first = parseSingleSpriteTokenGroup(rawTokens.slice(0, andIdx), desc, castList);
      const second = parseSingleSpriteTokenGroup(rawTokens.slice(andIdx + 1), desc, castList);
      if (first) parsedSprites.push(first);
      if (second) parsedSprites.push(second);
    } else {
      const one = parseSingleSpriteTokenGroup(rawTokens, desc, castList);
      if (one) parsedSprites.push(one);
    }
    return "";
  });
  if (parsedSprites.length === 1) {
    stageCue = parsedSprites[0];
    hasExplicitSpriteCue = true;
  } else if (parsedSprites.length >= 2) {
    stageCue = {
      actor: parsedSprites[parsedSprites.length - 1].actor,
      expression: parsedSprites[parsedSprites.length - 1].expression,
      partnerActor: parsedSprites[0].actor,
      partnerExpression: parsedSprites[0].expression,
    };
    hasExplicitSpriteCue = true;
  }

  // 3. Extract sound cue from `[SFX_...]` before stripping.
  s = s.replace(/\[SFX_([A-Z0-9_]+)\]/gi, (_, cue) => {
    if (!sfxId && cue) sfxId = `SFX_${cue.toUpperCase()}`;
    return "";
  });

  // 4. Strip remaining bracketed production tags `[BG_...]`, `[BGM_...]`, `[VFX_...]`, branch headers `[Chọn A]:` / `[NHÁNH A]` / `[KẾT THÚC NHÁNH]`, Coin headers, and bracketed stat-delta summaries.
  s = s.replace(PURE_TAG_RE, "");
  s = s.replace(/\[\s*KẾT\s+THÚC\s+NHÁNH\s*\]/giu, "");
  s = s.replace(
    /\[\s*(?:Chọn|Lựa\s+chọn|Phương\s+án|Nhánh)\s+[A-E1-5][^\]]*\]\s*[-:]?\s*/giu,
    "",
  );
  s = s.replace(
    /\[\s*(?:COIN_CHOICE[^\]]*|HIGH-VALUE\s+COIN\s+CHOICE[^\]]*|LỰA\s+CHỌN\s+COIN[^\]]*|COIN\s+CHOICE[^\]]*|FREE\s+CHOICE[^\]]*|LỰA\s+CHỌN\s+MIỄN\s+PHÍ[^\]]*|MIỄN\s+PHÍ|\d+\s*COINS?\b[^\]]*|[+-][^\]]*\d[^\]]*)\]\s*:?\s*/giu,
    "",
  );
  // Strip bracketed Vietnamese stat-delta summaries like `[Manh Mối Phòng 404 +6, Chỉ Số Tỉnh Táo (Sanity) +2]`
  s = s.replace(/\*?\s*\[\s*[^\]\n]{2,80}?[+-]\d+%?(?:\s*[,|]\s*[^\]\n]{2,80}?[+-]\d+%?)*\s*\]/gu, "");
  // Strip parenthetical inline outcome math like `(Kết quả: Chỉ Số Tỉnh Táo +1% | Hảo Cảm Tống Yến -1 | ...)`
  s = s.replace(/\(\s*Kết\s+quả\s*:[^)]*[+-]\d+[^)]*\)/giu, "");

  // 5. Strip unbracketed SFX: headers, DOCX outline/ending UI notes (`Xử lý chi tiết...`, `LỰA CHỌN NHÁNH...`, `[SYSTEM_BADGE_UNLOCKED...]`, `TRẠNG THÁI KẾT THÚC...`, `NÚT QUAY NGƯỢC THỜI GIAN...`), and leaked Flag/Prop/CG codes.
  s = s.replace(/^\s*SFX\s*:\s*$/gim, "");
  s = s.replace(/^\s*SFX\s*:\s*/gim, "");
  s = s.replace(/^\s*(?:DẪN\s+CHUYỆN|LỜI\s+DẪN|Hậu\s+quả)\s*:\s*/giu, "");
  s = s.replace(/^\s*(?:\d+\s*Coins?\s*[-\u2013\u2014]\s*Mở\s*Khóa[^):\n]*|Hoàn\s*hảo\s*[-\u2013\u2014]\s*Giữ\s*trọn[^):\n]*)\)\s*:\s*/giu, "");
  s = s.replace(/^\s*\[?\s*TRẠNG\s+THÁI\s+KẾT\s+THÚC\s*:[^\]\n]*\]?\s*$/giu, "");
  s = s.replace(/^\s*-\s*Nguyên\s+nhân\s*:[^\n]*_[A-Za-z0-9_]+[^\n]*$/giu, "");
  s = s.replace(/^\s*-?\s*\[\s*NÚT\s+QUAY\s+NGƯỢC\s+THỜI\s+GIAN[^\]]*\][^\n]*$/giu, "");
  s = s.replace(/^\s*\[SYSTEM_BADGE_UNLOCKED[^\]]*\]\s*$/giu, "");
  s = s.replace(/\[SYSTEM_BADGE_UNLOCKED[^\]]*\]/giu, "");
  s = s.replace(/^\s*LỰA\s+CHỌN\s+NHÁNH\s+\d+(?:\.\d+)?(?:\s*[-\u2013\u2014:]\s*[^\n]*)?$/giu, "");
  s = s.replace(/^\s*Xử\s+lý\s+chi\s+tiết\s+(?:lựa\s+chọn|high-value\s+coin\s+choice|từng\s+(?:chính\s+sách|phương\s+án|công\s+thức|quyết\s+sách)|các\s+nhánh|khoảnh\s+khắc|cảnh|giai\s+đoạn|màn|toàn\s+bộ)\b[^\n]*$/giu, "");
  s = s.replace(/^\s*\*?\s*(?:\[\s*[^\]\n]+[+-]\d+%?\s*\]\s*)+$/giu, "");
  s = s.replace(/^\s*\(\s*[+-]\d+\s+[^)\n]+\)\s*$/giu, "");
  s = s.replace(/\bGAMEPLAY\s+INTERACTION\s*#?\d*\s*:\s*/gi, "");
  s = s.replace(/\(\s*Hệ\s+thống\s+thông\s+báo\s*:[^)]*\b(?:Prop|CG|BG|MAP)_[A-Z0-9_]+[^)]*\)/giu, "");
  s = s.replace(/\(\s*(?:Prop|CG|BG|MAP)_[A-Z0-9_]+(?:\s*,\s*(?:Prop|CG|BG|MAP)_[A-Z0-9_]+)*\s*\)/gi, "");
  s = s.replace(/\s*\(\s*(?:Ch\.?\s*\d+\s*[-\u2013\u2014:]\s*)?Ending\s*\d+[A-Z0-9_]*\s*(?:CG)?\s*\)/gi, "");
  s = s.replace(/\b(?:Prop|CG|BG|MAP)_[A-Z0-9_]{3,}\b/g, "");
  s = s.replace(/\s*\(\s*(?:Flag\s*:|set_flag)[^)]*\)/gi, "");
  s = s.replace(/\s*(?:->|→)\s*\[[^\]]*\](?:\s*,?\s*Flag\s*:\s*[A-Z0-9_]+\s*=\s*(?:true|false)\.?)?/gi, "");
  s = s.replace(/\s*,?\s*\bFlag\s*:\s*[A-Z0-9_]+\s*=\s*(?:true|false)\.?/gi, "");
  s = s.replace(/\s*,?\s*\b[A-Z][A-Z0-9_]{3,}\s*=\s*(?:true|false)\b\.?/gi, "");
  s = s.replace(/\*+/g, "");
  s = replaceW2McToken(s, true);
  s = normalizeCastCapitalization(s, castList);

  s = s.replace(/\s{2,}/g, " ").trim();
  return { text: s, stageCue, sfxId, hasExplicitSpriteCue, isInnerThought };
}

function detectW2DocxBranchMarker(rawText, rawSpeaker) {
  const spk = String(rawSpeaker || "").trim();
  const spkMatch = /^(?:neu_chon|ket_qua_lua_chon|ket_qua_nhanh|lua_chon|nhanh_chon)_([a-e1-5])\b/i.exec(spk);
  const s = typeof rawText === "string" ? rawText.trim() : "";

  // Case 1: Speaker ID itself encodes the branch (e.g. `neu_chon_b`, `ket_qua_lua_chon_c`)
  if (spkMatch) {
    return {
      branches: [spkMatch[1].toUpperCase()],
      inlineText: s.replace(/^\s*(?:Nếu\s+chọn|Kết\s+quả\s+(?:lựa\s+)?chọn|Nhánh)\s+[A-E1-5][^:]*:\s*/iu, "").trim(),
      isCoinBranch: false,
      isFreeBranch: false,
    };
  }
  if (!s) return null;

  // Case 1b: Bracketed `[NHÁNH A]`, `[NHÁNH A - 6 COINS]`, `[Chọn A]:`, `[Chọn B - 0 Coins (Miễn Phí)]:`
  const brkMatch =
    /^\[\s*(?:NHÁNH|Chọn|Lựa\s+chọn)\s+([A-E1-5])([^\]]*)\]\s*[-:]?\s*([\s\S]*)$/iu.exec(s);
  if (brkMatch) {
    const brLetter = brkMatch[1].toUpperCase();
    const metaPart = brkMatch[2] || "";
    const isCoin = /\b[1-9]\d*\s*COINS?\b/i.test(metaPart);
    return {
      branches: [brLetter],
      inlineText: (brkMatch[3] || "").trim(),
      isCoinBranch: isCoin && brLetter === "A",
      isFreeBranch: false,
    };
  }

  // Case 2: `(Xử lý kết quả nhánh A) <prose>`
  const xlkq = /^\(\s*Xử\s+lý\s+kết\s+quả\s+nhánh\s+([A-E1-5])\s*\)\s*([\s\S]*)$/iu.exec(s);
  if (xlkq) {
    return {
      branches: [xlkq[1].toUpperCase()],
      inlineText: (xlkq[2] || "").trim(),
      isCoinBranch: false,
      isFreeBranch: false,
    };
  }

  // Case 3: `Xử lý chi tiết Nhánh A: <editorial subtitle>` (pure branch header, e.g. CT-03 Ch.23)
  const xlNhanh = /^Xử\s+lý\s+chi\s+tiết\s+Nhánh\s+([A-E1-5])\b[^\n]*$/iu.exec(s);
  if (xlNhanh) {
    return {
      branches: [xlNhanh[1].toUpperCase()],
      inlineText: "",
      isCoinBranch: false,
      isFreeBranch: false,
    };
  }

  // Case 4: `Nếu chọn ...` / `Kết quả Lựa chọn ...`
  const hdr =
    /^(?:Nếu\s+chọn|Kết\s+quả\s+(?:lựa\s+)?chọn)\s+([\s\S]+)$/iu.exec(s);
  if (!hdr) return null;
  const tail = hdr[1].trim();

  // 4a. Coin vs Free branch markers (`Nếu chọn Lựa chọn Cao Cấp...`, `Nếu chọn Mở Khóa [6 Coins]`, `Nếu chọn [HIGH-VALUE COIN CHOICE...]`, `Nếu chọn Nhánh tiêu chuẩn A...`)
  if (/^(?:Lựa\s+chọn\s+Cao\s+Cấp|Mở\s+Khóa\s*\[[^\]]*COIN[^\]]*\]|\[[^\]]*COIN[^\]]*\])/iu.test(tail)) {
    const colonIdx = tail.indexOf(":");
    const afterColon = colonIdx >= 0 ? tail.slice(colonIdx + 1).trim() : "";
    return {
      branches: ["COIN", "A"],
      inlineText: afterColon,
      isCoinBranch: true,
      isFreeBranch: false,
    };
  }
  const stdBranch = /^Nhánh\s+tiêu\s+chuẩn\s+([A-E1-5])\b(?:\s*\([^)]*\))?\s*:?\s*([\s\S]*)$/iu.exec(tail);
  if (stdBranch) {
    return {
      branches: [stdBranch[1].toUpperCase()],
      inlineText: (stdBranch[2] || "").trim(),
      isCoinBranch: false,
      isFreeBranch: true,
    };
  }
  if (/^Lựa\s+chọn\s+Miễn\s+Phí\b/iu.test(tail)) {
    const colonIdx = tail.indexOf(":");
    const afterColon = colonIdx >= 0 ? tail.slice(colonIdx + 1).trim() : "";
    return {
      branches: ["FREE", "B"],
      inlineText: afterColon,
      isCoinBranch: false,
      isFreeBranch: true,
    };
  }

  // 4b. Multi-branch or single-branch letter/number (`Nếu chọn A & B`, `Nếu chọn Điểm A (...)`, `Nếu chọn Công thức 1 (...)`, `Nếu chọn A [35 COINS]: <prose>`)
  const bMatch =
    /^(?:Điểm|Lựa\s+chọn|Chính\s+sách|Công\s+thức|Phương\s+án|Quyết\s+sách|Chiến\s+thuật|Nhánh)?\s*([A-E1-5])(?:\s*(?:&|và|\/|,)\s*([A-E1-5])(?:\s*(?:&|và|\/|,)\s*([A-E1-5]))?)?(?:\s+Miễn\s+Phí)?(?:\s*\[[^\]]*\])*(?:\s*\([^)]*\))*\s*(?::\s*([\s\S]*))?$/iu.exec(
      tail,
    );
  if (bMatch) {
    const branches = [bMatch[1], bMatch[2], bMatch[3]]
      .filter(Boolean)
      .map((x) => x.toUpperCase());
    return {
      branches,
      inlineText: (bMatch[4] || "").trim(),
      isCoinBranch: false,
      isFreeBranch: false,
    };
  }
  return null;
}

function tryPromoteSpeakerPrefixLine(cleanText, castList, localeMap, textKey, nd) {
  if (typeof cleanText !== "string" || !cleanText) return nd;
  if (nd.choices?.length || nd.cgId || nd.stageCgId) return nd;
  const lead = /^([A-ZÀ-ỸĐ][\p{L}\s]{1,28}?)\s*:\s+([\s\S]+)$/u.exec(cleanText);
  if (!lead) return nd;
  const rawName = lead[1].trim();
  const body = lead[2].trim();
  if (!body) return nd;
  if (/^(?:Lời\s+dẫn|Dẫn\s+chuyện)$/iu.test(rawName)) {
    localeMap[textKey] = body;
    return { ...nd, type: "narration", speakerId: null };
  }
  if (/^(?:MC|Bạn|Tôi)$/iu.test(rawName)) {
    localeMap[textKey] = body;
    return { ...nd, type: "dialogue", speakerId: "mc" };
  }
  const npc =
    castList.find((c) => c.name?.toLowerCase() === rawName.toLowerCase()) ||
    matchAliasToCastNpc(rawName, castList);
  if (npc) {
    localeMap[textKey] = body;
    const expr = inferW2DialogueExpression(body) || nd.spriteExpression || "neutral";
    return { ...nd, type: "dialogue", speakerId: npc.id, spriteExpression: expr };
  }
  return nd;
}

function cleanChoiceDisplayText(raw, castList = []) {
  if (typeof raw !== "string") return raw;
  let s = raw;
  // Strip bracketed coin/choice headers while preserving narrative bracketed speech if any
  s = s.replace(
    /^\s*\[\s*(?:LỰA\s+CHỌN\s+COIN[^\]]*|HIGH-VALUE\s+COIN[^\]]*|COIN\s+CHOICE[^\]]*|\d+\s*COINS?[^\]]*|MIỄN\s+PHÍ[^\]]*|FREE[^\]]*)\]\s*[-:]?\s*/giu,
    "",
  );
  s = s.replace(/\[\s*INNER\s+THOUGHT[^\]]*\]\s*[-:]?\s*/giu, "");
  s = s.replace(/\[\s*(?:SFX|BGM|VFX|CG|BG)\s*:[^\]]*\]\s*/giu, "");
  s = s.replace(PURE_TAG_RE, "");
  s = s.replace(/\*?\s*\[\s*[^\]\n]{2,80}?[+-]\d+%?(?:\s*[,|]\s*[^\]\n]{2,80}?[+-]\d+%?)*\s*\]/gu, "");
  // Strip parenthetical stat/flag/prop/requirement formulas at end or inline
  s = s.replace(
    /\s*\((?:[^)]*\b(?:Flag\s*:|set_flag|Prop_|CG_|BG_|MAP_|Yêu\s+cầu\s+[A-Za-z_]+|Affection_|Trust_|Respect_|Suspicion_|Dao_Heart|Spiritual_Power|Demon_Qi|Court_Power|Truth_Progress|[A-Za-z]+_[A-Za-z0-9_]+\s*[+-=><])[^)]*)\)/giu,
    "",
  );
  // Also strip parenthetical pure stat-delta lists with single-word English keys e.g. (Karma +3, Sanity -2)
  s = s.replace(
    /\s*\(\s*(?:[A-Za-z][A-Za-z0-9_]*\s*[+-]\d+%?(?:\s*[,;|]\s*|\s*$))+\)/g,
    "",
  );
  // Strip trailing developer mechanic summary blocks & route spoilers
  s = s.replace(/\s*(?:Giá\s+trị\s+mở\s+khóa|Phần\s+thưởng\s+mở\s+khóa|Hiệu\s+ứng\s+mở\s+khóa)[\s\S]*$/iu, "");
  s = s.replace(/\s*(?:->|→)\s*(?:Kết\s*\d+|Ending\s*\d+|Nhánh\s*Kết)[^.]*$/giu, "");
  s = s.replace(/\(\s*(?:Prop|CG|BG|MAP)_[A-Za-z0-9_,\s]+\)/gi, "");
  s = s.replace(/\b(?:Prop|CG|BG|MAP)_[A-Za-z0-9_]{2,}\b\s*:?\s*/gi, "");
  s = s.replace(/\s*,?\s*\bFlag\s*:\s*[A-Za-z0-9_]+(?:\s*=\s*(?:true|false))?\.?/gi, "");
  s = s.replace(/\s*,?\s*\b[A-Z][A-Z0-9_]{3,}\s*=\s*(?:true|false)\b\.?/gi, "");
  s = cleanDeltaUnderscores(s);
  s = s.replace(/\b([A-Za-z]+(?:_[A-Za-z0-9]+){1,8})\b/g, (tok) => tok.replaceAll("_", " "));
  s = s.replace(/^\*+|\*+$/g, "").replace(/\*+/g, "");
  s = replaceW2McToken(s, true);
  s = normalizeCastCapitalization(s, castList);
  s = s.replace(/^[-\u2013\u2014:\s]+/, "").replace(/\s{2,}/g, " ").trim();
  return s || raw.replaceAll("_", " ").trim();
}

function cleanDeltaUnderscores(s) {
  if (typeof s !== "string" || !s.includes("_")) return s;
  return s.replace(/(\([+-][^)]+\))/g, (grp) => grp.replace(/_/g, " "));
}

function normalizeW2Gameplay(gp, nodeId, localeMap, extraStatLabels) {
  if (!gp || typeof gp !== "object") return gp;
  if (!localeMap["ui.confirm"]) localeMap["ui.confirm"] = "Xác nhận";
  const out = { ...gp };
  if (typeof out.title === "string") {
    out.titleKey = out.titleKey || `${nodeId}.gp.ttl`;
    localeMap[out.titleKey] = out.title;
  }
  if (typeof out.prompt === "string") {
    out.promptKey = out.promptKey || `${nodeId}.gp.prm`;
    localeMap[out.promptKey] = out.prompt;
  }
  if (out.gauges && typeof out.gauges === "object") {
    for (const k of Object.keys(out.gauges)) {
      if (!extraStatLabels[k]) extraStatLabels[k] = VI_STAT_LABELS[k] || k.replaceAll("_", " ");
    }
  }
  if (Array.isArray(out.rounds)) {
    out.rounds = out.rounds.map((r, idx) => {
      const nr = { ...r };
      if (typeof nr.prompt === "string") {
        nr.promptKey = nr.promptKey || `${nodeId}.gp.r${idx + 1}.prm`;
        localeMap[nr.promptKey] = nr.prompt;
      }
      return nr;
    });
  }
  for (const listKey of ["items", "tactics", "exhibits"]) {
    if (Array.isArray(out[listKey])) {
      out[listKey] = out[listKey].map((it, idx) => {
        const nit = { ...it };
        const iid = nit.id || `${listKey}_${idx + 1}`;
        if (typeof nit.label === "string") {
          nit.labelKey = nit.labelKey || `${nodeId}.gp.${iid}.lbl`;
          localeMap[nit.labelKey] = nit.label;
        }
        if (typeof nit.detail === "string") {
          nit.detailKey = nit.detailKey || `${nodeId}.gp.${iid}.dtl`;
          localeMap[nit.detailKey] = nit.detail;
        }
        return nit;
      });
    }
  }
  return out;
}

function normalizeChoiceEffects(c, meta, extraStatLabels, statUsageCounts = null) {
  let sd = c.statDeltas && typeof c.statDeltas === "object" && !Array.isArray(c.statDeltas) ? { ...c.statDeltas } : {};
  let nextRel = c.relDeltas && typeof c.relDeltas === "object" ? { ...c.relDeltas } : {};
  let nextFlags = c.setFlags && typeof c.setFlags === "object" && !Array.isArray(c.setFlags) ? { ...c.setFlags } : null;
  let mutated = false;

  // Recover authored inline [Stat +/-N] & Flag: X=true from raw label before cleanChoiceDisplayText strips them
  if (typeof c.label === "string" && !Object.keys(sd).length && !Object.keys(nextRel).length) {
    const schemaStats = Array.isArray(meta?.statsSchema) ? meta.statsSchema : [];
    for (const m of c.label.matchAll(/\[\s*([^\]\n]{2,64}?)\s*([+-]\d+)%?\s*\]/gu)) {
      const rawName = m[1].trim();
      const val = Number(m[2]);
      if (!Number.isFinite(val) || !val) continue;
      const normRaw = stripViAccents(rawName);
      if (/hao\s*cam|thien\s*cam|tin\s*tuong|niem\s*tin/i.test(normRaw)) {
        const axis = /tin\s*tuong|niem\s*tin/i.test(normRaw) ? "Trust" : "Affection";
        const npc = matchAliasToCastNpc(rawName, meta?.cast || []) || (meta?.cast || [])[0];
        if (npc) {
          nextRel[npc.id] = { ...(nextRel[npc.id] || {}), [axis]: val };
          mutated = true;
          continue;
        }
      }
      const hitStat = schemaStats.find(
        (st) =>
          st?.id &&
          (stripViAccents(st.labelVi || "").includes(normRaw) ||
            normRaw.includes(stripViAccents(st.labelVi || "")) ||
            stripViAccents(st.id).replaceAll("_", " ") === normRaw),
      );
      const targetStat = hitStat?.id || (/tinh\s*tao|sanity/i.test(normRaw) ? (schemaStats[0]?.id || "Court_Power") : (schemaStats[1]?.id || schemaStats[0]?.id || "Truth_Progress"));
      sd[targetStat] = (sd[targetStat] || 0) + val;
      mutated = true;
    }
    for (const fm of c.label.matchAll(/\bFlag\s*:\s*([A-Z][A-Z0-9_]{2,})(?:\s*=\s*(true|false))?/gi)) {
      nextFlags = { ...(nextFlags || {}), [fm[1].toUpperCase()]: (fm[2] || "true").toLowerCase() !== "false" };
      mutated = true;
    }
  }

  let relMutated = false;

  for (const [k, delta] of Object.entries(sd)) {
    if (!Number.isFinite(delta) || !delta) continue;
    const relMatch = /^(Affection|Trust|Respect|Rivalry|Fear|Suspicion|Thien_Cam|Niem_Tin)_(.+)$/i.exec(k);
    if (relMatch) {
      const rawAxis = relMatch[1].toLowerCase();
      const axis =
        rawAxis === "affection" || rawAxis === "thien_cam"
          ? "Affection"
          : rawAxis === "trust" || rawAxis === "niem_tin"
            ? "Trust"
            : rawAxis === "respect"
              ? "Respect"
              : rawAxis === "fear"
                ? "Fear"
                : "Rivalry";
      const npc = matchAliasToCastNpc(relMatch[2], meta?.cast || []);
      if (npc) {
        if (!nextRel[npc.id]?.[axis]) {
          nextRel[npc.id] = { ...(nextRel[npc.id] || {}), [axis]: delta };
          relMutated = true;
        }
        const viAxis =
          axis === "Affection"
            ? "Tình cảm"
            : axis === "Trust"
              ? "Tin tưởng"
              : axis === "Respect"
                ? "Tôn trọng"
                : axis === "Fear"
                  ? "E ngại"
                  : "Căng thẳng";
        extraStatLabels[k] = `${viAxis} · ${npc.name}`;
        continue;
      }
    }
    if (isScrapedTableStatKey(k)) continue;
    if (statUsageCounts && !REL_PREFIX_STAT_RE.test(k)) {
      statUsageCounts.set(k, (statUsageCounts.get(k) || 0) + 1);
    }
    if (!extraStatLabels[k]) {
      extraStatLabels[k] = VI_STAT_LABELS[k] || k.replaceAll("_", " ");
    }
  }

  if (relMutated || mutated) {
    return {
      ...c,
      statDeltas: sd,
      relDeltas: nextRel,
      ...(nextFlags ? { setFlags: nextFlags } : {}),
    };
  }
  return c;
}

function scoreBgLocationText(rawDesc, meta, bgEntries, manifestAssets) {
  const s = stripViAccents(rawDesc || "");
  if (!s) return null;
  if (meta?.storyId === "w2_s05") {
    if ((s.includes("sanh") || s.includes("den chum")) && (s.includes("tat ngam") || s.includes("vut tat") || s.includes("toi om") || s.includes("den bao"))) {
      return manifestAssets?.BG_S05_GRAND_LOBBY_BLACKOUT ? "BG_S05_GRAND_LOBBY_BLACKOUT" : "BG_S05_02";
    }
    if (s.includes("bac them da") || s.includes("ben ngoai cong chinh") || s.includes("nhin tu ben kia duong") || s.includes("buoi sang mua xuan")) {
      return manifestAssets?.BG_S05_EXTERIOR_DAWN ? "BG_S05_EXTERIOR_DAWN" : "BG_S05_20";
    }
    if (
      s.includes("tran ngap anh nang") ||
      s.includes("nang som mai") ||
      s.includes("rang dong") ||
      s.includes("nguong cua phong 404 ruc sang") ||
      s.includes("giao thoa diu em") ||
      (s.includes("404") && (s.includes("binh minh") || s.includes("anh sang dau ngay")))
    ) {
      return "BG_S05_20";
    }
    if (s.includes("lo suoi") || s.includes("tang ham") || s.includes("ham b2") || s.includes("giat la")) return "BG_S05_19";
    if (
      s.includes("am khoi") ||
      s.includes("chay xem") ||
      s.includes("chay do") ||
      s.includes("bong toi dac quanh") ||
      s.includes("day xich oan khi") ||
      s.includes("vong tron quanh chiec dong ho")
    ) {
      return "BG_S05_18";
    }
    if (s.includes("ban cong") || s.includes("san thuong")) return "BG_S05_16";
    if (s.includes("thang may")) return "BG_S05_06";
    if (s.includes("cau thang")) return "BG_S05_08";
    if (s.includes("phong tra") || s.includes("phong 402")) return "BG_S05_10";
    if (s.includes("kho luu tru") || s.includes("van phong quan ly") || s.includes("phong truc") || s.includes("phong toi")) return "BG_S05_14";
    if (s.includes("guong") || s.includes("ba o khoa") || (s.includes("canh cua") && s.includes("404"))) return "BG_S05_12";
    if (s.includes("quay le tan") || s.includes("quay truc dem") || s.includes("bang chia khoa")) {
      if (s.includes("den chum pha le") || s.includes("chu nhan khach san")) return "BG_S05_02";
      return "BG_S05_03";
    }
    if (s.includes("sanh chinh") || s.includes("dai sanh") || s.includes("sanh le tan") || s.includes("lo suoi quay le tan")) return "BG_S05_02";
    if (s.includes("hanh lang tang 4") || s.includes("hanh lang tang bon")) return "BG_S05_09";
    if (s.includes("hanh lang tang 3")) return "BG_S05_05";
    if (s.includes("hanh lang tang 2")) return "BG_S05_04";
  }

  let bestId = null;
  let bestScore = 0;
  for (const [bgId, info] of bgEntries || []) {
    const titleWords = stripViAccents(info?.title || "")
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3 && !["khach", "san", "bach", "tang", "phong", "hanh", "lang"].includes(w));
    let score = 0;
    for (const w of titleWords) {
      if (s.includes(w)) score += w === "404" || w === "1938" ? 5 : 2;
    }
    const rawTitle = stripViAccents(info?.title || "");
    if (rawTitle.includes("404") && s.includes("404")) score += 4;
    if (rawTitle.includes("thang may") && s.includes("thang may")) score += 5;
    if (rawTitle.includes("le tan") && s.includes("le tan")) score += 5;
    if (rawTitle.includes("sanh") && s.includes("sanh")) score += 4;
    if (rawTitle.includes("san thuong") && s.includes("san thuong")) score += 5;
    if (rawTitle.includes("guong") && s.includes("guong")) score += 3;
    if (rawTitle.includes("tang 2") && s.includes("tang 2")) score += 4;
    if (rawTitle.includes("tang 3") && s.includes("tang 3")) score += 4;
    if (rawTitle.includes("tang 4") && s.includes("tang 4")) score += 3;
    if (score > bestScore) {
      bestScore = score;
      bestId = bgId;
    }
  }
  return bestScore >= 3 ? bestId : null;
}

function extractInlineW2BgCue(rawText, chTitle, scTitle, meta, bgEntries, manifestAssets) {
  if (typeof rawText !== "string" || !rawText.includes("[BG_")) return null;
  const m = /\[\s*(BG_[A-Z0-9_]+)(?:\s*(?::|[-\u2013\u2014]\s+)\s*([^\]]+))?\]/i.exec(rawText);
  if (!m) return null;
  const tagId = m[1].toUpperCase();
  const desc = (m[2] || "").trim();
  const isBareNumbered = /^BG_[A-Z0-9]+?\d*_\d{1,2}$/i.test(tagId);

  // 1. Named semantic slug (e.g. `BG_S05_BOILER_ROOM_BURNT`, `BG_S05_03_ELEVATOR_STUCK_FLOOR4`) directly registered in manifest
  if (!isBareNumbered && manifestAssets?.[tagId]) {
    return tagId;
  }
  // 2. Inline prose description inside `[BG_...: <prose>]` overrides chunk-local numbering!
  if (desc) {
    const byDesc = scoreBgLocationText(desc, meta, bgEntries, manifestAssets);
    if (byDesc) return byDesc;
  }
  // 3. Named semantic slug fallback by English/VI slug tokens
  if (!isBareNumbered) {
    const slugText = tagId.replace(/^BG_[A-Z0-9]+?\d*_/i, "").replaceAll("_", " ").toLowerCase();
    const enToViHints = slugText
      .replace(/\blobby\b/g, "sanh chinh")
      .replace(/\bstairwell|stairs\b/g, "cau thang")
      .replace(/\belevator\b/g, "thang may")
      .replace(/\bboiler|basement\b/g, "lo suoi tang ham")
      .replace(/\bdarkroom|archive\b/g, "kho luu tru")
      .replace(/\bkey board|reception\b/g, "quay le tan")
      .replace(/\bmirror|locks|sealed door|frosted glass|distorted\b/g, "canh cua 404 guong")
      .replace(/\bfire memory|interior dim|burnt\b/g, "am khoi chay do")
      .replace(/\bdawn\b/g, "binh minh 404")
      .replace(/\bcorridor|floor4|fourth floor|hallway\b/g, "hanh lang tang 4");
    const bySlug = scoreBgLocationText(enToViHints, meta, bgEntries, manifestAssets);
    if (bySlug) return bySlug;
  }
  // 4. Bare `[BG_CODE_NN]`: check chapter/scene title first if chunk-local numbering diverges, otherwise direct manifest ID
  const byTitle = scoreBgLocationText(`${scTitle || ""} ${chTitle || ""}`, meta, bgEntries, manifestAssets);
  if (byTitle) return byTitle;
  if (manifestAssets?.[tagId]) return tagId;
  return null;
}

function resolveSceneBgOverride(sc, chNum, meta, bgEntries, manifestAssets) {
  if (!bgEntries || bgEntries.length < 4) return null;
  if (chNum === 1 && sc.defaultBgId) return null;
  const firstBgId = bgEntries[0][0];
  const nodes = sc.nodes || [];
  if (!nodes.length) return null;
  const allStuckOnFirst = nodes.every((n) => !n.bgId || n.bgId === firstBgId);
  if (!allStuckOnFirst) return null;

  const sampleText = `${sc.title || ""} ${nodes.slice(0, 5).map((n) => n.text || "").join(" ")}`;
  const hit = scoreBgLocationText(sampleText, meta, bgEntries, manifestAssets);
  if (hit) return hit;
  // Deterministic progression across authored BGs so 36-chapter stories never stay locked on BG_01
  const idx = ((Math.max(1, chNum) - 1) + (sc.sceneIndex || 0)) % bgEntries.length;
  return bgEntries[idx][0];
}

function normalizeChapterIntoLocale(ch, localeMap, meta, extraStatLabels = {}, manifestAssets = null, statUsageCounts = null) {
  const chTitleKey = `ch${String(ch.chapter).padStart(2, "0")}.title`;
  localeMap[chTitleKey] = cleanW2ViFn(cleanW2TitleText(ch.title) || `Chương ${ch.chapter}`, {
    storyId: meta?.storyId,
    key: chTitleKey,
  });
  const castList = meta?.cast || [];
  const castIdSet = new Set([...castList.map((c) => c.id), "mc", "player", "MC", "you", "partner"]);
  const statSlugSet = new Set([
    ...(meta?.statsSchema || []).map((s) => stripViAccents(s.id).replace(/[^a-z0-9]+/g, "_")),
    ...Object.keys(VI_STAT_LABELS).map((k) => k.toLowerCase()),
  ]);
  const diacriticIdx = buildChapterDiacriticIndex(ch);
  const bgEntries = Object.entries(meta?.assetsMeta?.bgs || {});
  const minCrossroadsCh = Math.max(2, (meta?.crossroadsChapter || meta?.totalChapters || 10) - 2);
  const hasPass5Overlay = Boolean(
    manifestAssets && Object.values(manifestAssets).some((rec) => rec && rec.pass5Verified),
  );
  const castMatchers = castList
    .filter(
      (c) =>
        c?.id &&
        typeof c.name === "string" &&
        c.name.trim().length >= 3 &&
        (!hasPass5Overlay || Boolean(manifestAssets?.[`${c.id}_neutral`]?.pass5Verified)),
    )
    .map((c) => ({ id: c.id, name: c.name.trim() }));

  const scenes = (ch.scenes || []).map((rawSc, scIdx) => {
    const sc = { ...rawSc, sceneIndex: scIdx };
    const scTitleKey = `${sc.sceneId}.title`;
    localeMap[scTitleKey] = cleanW2ViFn(cleanW2TitleText(sc.title || ch.title || ""), {
      storyId: meta?.storyId,
      key: scTitleKey,
    });
    const overrideBg = resolveSceneBgOverride(sc, ch.chapter, meta, bgEntries, manifestAssets);
    let effectiveDefaultBg = overrideBg || sc.defaultBgId;

    // For 1-BG stories (e.g. W2-049..052), create chapter-varied atmospheric sub-plates
    if (!overrideBg && bgEntries.length > 0 && bgEntries.length <= 2 && ch.chapter > 1 && manifestAssets) {
      const baseId = effectiveDefaultBg || bgEntries[0][0];
      const baseInfo = meta.assetsMeta?.bgs?.[baseId] || {};
      const times = ["night", "dawn", "day", "dusk"];
      const cycTime = times[(ch.chapter + scIdx) % times.length];
      if (cycTime !== (baseInfo.time || "night")) {
        const varId = `${baseId}_${cycTime}`;
        if (!meta.assetsMeta.bgs[varId]) {
          meta.assetsMeta.bgs[varId] = { ...baseInfo, id: varId, time: cycTime };
        }
        if (!manifestAssets[varId]) {
          manifestAssets[varId] = {
            id: varId,
            type: "bg",
            src: synthesizeW2BgUrl(meta, varId),
          };
        }
        localeMap[`${varId}.name`] = baseInfo.title || localeMap[`${baseId}.name`] || varId;
        effectiveDefaultBg = varId;
      }
    }

    let runningInlineBg = null;
    let prevAuthoredNodeBg = sc.defaultBgId || null;
    const isNamedSpecialEpilogue =
      ch.chapter === meta?.totalChapters &&
      /HẬU\s+TRUYỆN\s+ĐẶC\s+BIỆT/iu.test(String(sc.title || "")) &&
      (meta?.endingRoutes || []).some((er) => er.epilogue === ch.chapter && er.id !== 5);
    const isSharedGoodEpilogue =
      (meta?.storyId === "w2_s05" && sc.sceneId === "ch36.s06") ||
      (meta?.storyId === "w2_ct_03" && sc.sceneId === "ch42.s03") ||
      isNamedSpecialEpilogue;
    const firstNodeRaw = String(sc.nodes?.[0]?.text || "");
    const headRawJoined = (sc.nodes || []).slice(0, 4).map((x) => String(x?.text || "")).join(" ");
    const sceneHasInteractive = (sc.nodes || []).some(
      (x) => (x?.choices && x.choices.length) || x?.gameplay || x?.endingId,
    );
    const isDocxReceiptSpecScene =
      (meta?.storyId === "w2_s05" && sc.sceneId === "ch36.s07") ||
      (meta?.storyId === "w2_ct_03" && sc.sceneId === "ch42.s04") ||
      (!sceneHasInteractive &&
        ch.chapter === meta?.totalChapters &&
        (/HÓA\s+ĐƠN\s+QUYẾT\s+ĐỊNH|DECISION\s+RECEIPT/iu.test(firstNodeRaw) ||
          /HÓA\s+ĐƠN\s+QUYẾT\s+ĐỊNH|DECISION\s+RECEIPT/iu.test(String(sc.title || "")) ||
          /HỒ\s+SƠ\s+THIẾT\s+KẾ\s+HỆ\s+THỐNG\s+GAMEPLAY|MASTER\s+STORY\s+BIBLE/iu.test(headRawJoined)));

    let trailingAppendixStarted = false;
    const nodes = (sc.nodes || []).map((rawNd) => {
      let nd = rawNd;
      if (nd?.statDeltas && typeof nd.statDeltas === "object" && !Array.isArray(nd.statDeltas)) {
        for (const [sk, sv] of Object.entries(nd.statDeltas)) {
          if (!Number.isFinite(sv) || !sv || isScrapedTableStatKey(sk)) continue;
          if (!REL_PREFIX_STAT_RE.test(sk) && statUsageCounts) {
            statUsageCounts.set(sk, (statUsageCounts.get(sk) || 0) + 1);
          }
          if (!extraStatLabels[sk]) {
            extraStatLabels[sk] = VI_STAT_LABELS[sk] || sk.replaceAll("_", " ");
          }
        }
      }
      const isInteractiveOrControl = Boolean(
        nd.gameplay ||
          (nd.choices && nd.choices.length) ||
          nd.chapterEnd ||
          nd.endingId ||
          nd.nextNodeId,
      );
      if (
        !isDocxReceiptSpecScene &&
        !isInteractiveOrControl &&
        ch.chapter === meta?.totalChapters &&
        /^\s*(?:Dự\s+án|DỰ\s+ÁN)\s*:\s*WHAT\s+IF\?|MASTER\s+STORY\s+BIBLE|HỒ\s+SƠ\s+THIẾT\s+KẾ\s+HỆ\s+THỐNG\s+GAMEPLAY/iu.test(
          String(nd.text || ""),
        )
      ) {
        trailingAppendixStarted = true;
      }
      if (
        isDocxReceiptSpecScene ||
        (!isInteractiveOrControl && (trailingAppendixStarted || isProductionSpecAppendixFn(nd.text)))
      ) {
        const specKey = nd.textKey || `${nd.nodeId}.txt`;
        localeMap[specKey] = "";
        return {
          ...nd,
          type: "narration",
          speakerId: null,
          textKey: specKey,
          choices: [],
          conditions: { flag: "__W2_SKIP_DOCX_RECEIPT_SPEC__" },
        };
      } else if (
        isSharedGoodEpilogue &&
        (!nd.conditions ||
          (isNamedSpecialEpilogue &&
            nd.conditions.flag === "ENDING" &&
            nd.conditions.eq === 5))
      ) {
        const goodEndingIds = (meta?.endingRoutes || [])
          .filter((er) => er.epilogue === ch.chapter && er.id !== 5)
          .map((er) => er.id);
        const targetIds = goodEndingIds.length ? goodEndingIds : [1, 2, 3, 4];
        nd = {
          ...nd,
          conditions: {
            any: targetIds.map((id) => ({ flag: "ENDING", eq: id })),
          },
        };
      }
      if (nd.crossroads && ch.chapter < minCrossroadsCh) {
        nd = { ...nd, crossroads: false };
      }
      const rawNodeBg = nd.bgId || null;
      const hasExplicitNodeBg = Boolean(rawNodeBg && rawNodeBg !== prevAuthoredNodeBg);
      if (rawNodeBg) prevAuthoredNodeBg = rawNodeBg;
      const inlineBg = extractInlineW2BgCue(nd.text, ch.title, sc.title, meta, bgEntries, manifestAssets);
      if (hasExplicitNodeBg) {
        runningInlineBg = nd.bgId;
      } else if (inlineBg) {
        runningInlineBg = inlineBg;
      } else if (
        meta?.storyId === "w2_s05" &&
        sc.sceneId === "ch04.s01" &&
        typeof nd.text === "string" &&
        /vụt\s+tắt\s+tối\s+om/iu.test(nd.text) &&
        manifestAssets?.BG_S05_GRAND_LOBBY_BLACKOUT
      ) {
        runningInlineBg = "BG_S05_GRAND_LOBBY_BLACKOUT";
      } else if (
        meta?.storyId === "w2_s05" &&
        sc.sceneId === "ch34.s01" &&
        typeof nd.text === "string" &&
        /CG_S05_07|bừng\s+sáng\s+ánh\s+vàng/iu.test(nd.text)
      ) {
        runningInlineBg = "BG_S05_20";
      }
      if (runningInlineBg) {
        nd = { ...nd, bgId: runningInlineBg, ...(hasExplicitNodeBg ? { _hasAuthoredBg: true } : {}) };
      } else if (effectiveDefaultBg && (!nd.bgId || (bgEntries.length <= 2 && nd.bgId === bgEntries[0]?.[0]) || overrideBg)) {
        nd = { ...nd, bgId: effectiveDefaultBg };
      }
      const spk = nd.speakerId;
      const castPrefixHit =
        spk && !castIdSet.has(spk)
          ? castList.find((c) => spk.startsWith(`${c.id}_`))
          : null;
      const mcPrefixQuoted =
        spk &&
        /^(?:toi|ban|mc)_/.test(spk) &&
        typeof nd.text === "string" &&
        /["“]/.test(nd.text);
      if (spk && MC_THOUGHT_SPEAKERS.has(spk)) {
        nd = { ...nd, type: "thought", speakerId: "mc" };
      } else if (spk && (MC_DIALOGUE_SPEAKERS.has(spk) || mcPrefixQuoted)) {
        const spkExpr = /sung_nguoi|giat_minh|hoang/.test(spk)
          ? "shocked"
          : /mim_cuoi|bat_cuoi/.test(spk)
            ? "warm"
            : /run_ray|nghen/.test(spk)
              ? "vulnerable"
              : nd.spriteExpression;
        nd = {
          ...nd,
          type: nd.type === "narration" ? "dialogue" : nd.type,
          speakerId: "mc",
          ...(spkExpr ? { spriteExpression: spkExpr } : {}),
        };
      } else if (castPrefixHit) {
        const spkExpr = /mim_cuoi|bat_cuoi|tan_dong/.test(spk)
          ? "warm"
          : /sung_nguoi|kinh_ngac/.test(spk)
            ? "shocked"
            : /lanh|nhiu_may/.test(spk)
              ? "cold"
              : nd.spriteExpression;
        nd = {
          ...nd,
          type: nd.type === "narration" ? "dialogue" : nd.type,
          speakerId: castPrefixHit.id,
          ...(spkExpr ? { spriteExpression: spkExpr } : {}),
        };
      } else if (spk && (spk === "loi_dan" || isNonCharacterStageSpeaker(spk, statSlugSet))) {
        nd = { ...nd, type: "narration", speakerId: null };
      } else if (spk && !castIdSet.has(spk)) {
        const dispName = normalizeCastDisplayName(
          diacriticIdx.get(spk) || titleCaseWords(spk.replaceAll("_", " ")),
          spk,
        );
        const nameKey = `${spk}.name`;
        if (!Object.hasOwn(localeMap, nameKey)) {
          localeMap[nameKey] = dispName;
        }
        // Dynamically register recurring named dialogue speaker into cast & virtual manifest so they render a character cutout
        if (manifestAssets && spk !== "mc" && spk !== "player" && spk !== "partner" && dispName.length >= 2) {
          const dynNpc = {
            id: spk,
            name: dispName,
            role: "",
            gender: inferViGender({ id: spk, name: dispName, role: "" }),
            secondary: castList.filter((c) => !c.secondary).length >= 4,
          };
          const existingThumb = manifestAssets[`${spk}_neutral`]?.thumb || manifestAssets[spk]?.thumb;
          if (!hasPass5Overlay || existingThumb) {
            castList.push(dynNpc);
          }
          castIdSet.add(spk);
          if (!hasPass5Overlay) {
            castMatchers.push({ id: spk, name: dispName });
          }
          localeMap[`${spk}.role`] = "";
          const thumb = existingThumb || (hasPass5Overlay ? null : synthesizeW2CharacterUrl(meta, dynNpc, "neutral", true));
          for (const expr of ["neutral", "warm", "cold", "angry", "shocked", "vulnerable"]) {
            const aid = `${spk}_${expr}`;
            if (manifestAssets[aid]?.src) continue;
            manifestAssets[aid] = {
              id: aid,
              type: "npc",
              src: hasPass5Overlay ? null : synthesizeW2CharacterUrl(meta, dynNpc, expr, false),
              thumb,
            };
          }
        }
      }

      const textKey = nd.textKey || `${nd.nodeId}.txt`;
      // Pass 5 / 5.2 Fix: extract authored [CG_...] tag from node text into nd.cgId (gallery CGs) or nd.stageCgId (event/ending CGs in manifest)
      if (!nd.cgId && !nd.stageCgId && typeof nd.text === "string") {
        const cgMatch = nd.text.match(/\[\s*(CG_[A-Z0-9_]+)(?:\s*[:\-–\u2014\]\s])/i);
        if (cgMatch) {
          let candCg = cgMatch[1].toUpperCase();
          if (meta?.storyId === "w2_s05") {
            // Reconcile chunk-local CG numbering in S05 Packs 1-2 with actual scene locations:
            if (sc.sceneId === "ch07.s01" && candCg === "CG_S05_02") {
              candCg = ""; // Ch.07 is outdoor 4F moonlit balcony, not reception desk ledger
            } else if (sc.sceneId === "ch10.s01" && candCg === "CG_S05_03") {
              candCg = "CG_S05_04"; // Ch.10 is 02:15 AM elevator breakdown rescue
            } else if (sc.sceneId === "ch18.s01" && candCg === "CG_S05_04") {
              candCg = manifestAssets?.CG_S05_CH18_BOILER_SAFE ? "CG_S05_CH18_BOILER_SAFE" : "";
            }
          }
          if (candCg) {
            if (meta?.assetsMeta?.cgs && Object.hasOwn(meta.assetsMeta.cgs, candCg)) {
              nd = { ...nd, cgId: candCg };
            } else if (manifestAssets && manifestAssets[candCg]) {
              nd = { ...nd, stageCgId: candCg };
            }
          }
        }
      }
      const sanitized = sanitizeW2NodeText(nd.text, castList);
      let stageCue = nd.stageCue || sanitized.stageCue;
      let sfxId = nd.sfxId || sanitized.sfxId;
      let cleanText = typeof sanitized.text === "string"
        ? cleanW2ViFn(sanitized.text, { storyId: meta?.storyId, key: textKey })
        : sanitized.text;
      if (!nd.speakerId && sanitized.isInnerThought) {
        nd = { ...nd, type: "thought", speakerId: "mc" };
      }
      if (!nd.speakerId && typeof cleanText === "string" && /^\s*(?:Suy\s+nghĩ\s+của\s+bạn|Nội\s+tâm(?:\s+của)?\s+bạn)\s*:\s*/iu.test(cleanText)) {
        cleanText = cleanText.replace(/^\s*(?:Suy\s+nghĩ\s+của\s+bạn|Nội\s+tâm(?:\s+của)?\s+bạn)\s*:\s*/iu, "").trim();
        nd = { ...nd, type: "thought", speakerId: "mc" };
      }
      const inferredExpr = inferW2DialogueExpression(cleanText);
      if (inferredExpr && (!nd.spriteExpression || nd.spriteExpression === "neutral") && (nd.type === "dialogue" || nd.type === "thought")) {
        nd = { ...nd, spriteExpression: inferredExpr };
      }
      if (!sfxId && cleanText) {
        sfxId = inferW2FoleySfxId(cleanText, meta?.tabNum);
      }
      if (typeof cleanText === "string") localeMap[textKey] = cleanText || "...";
      if (nd.type === "narration" && !nd.speakerId && !nd.cgId && !nd.stageCgId && typeof cleanText === "string" && cleanText) {
        if (!stageCue) {
          const hit = castMatchers.find((c) => cleanText.includes(c.name));
          if (hit) {
            stageCue = { actor: hit.id, expression: inferredExpr || nd.spriteExpression || "neutral" };
          }
        } else if (stageCue.actor === "mc" && !stageCue.partnerActor) {
          const hit = castMatchers.find((c) => cleanText.includes(c.name));
          if (hit) {
            stageCue = {
              actor: hit.id,
              expression: inferredExpr || stageCue.expression || "neutral",
              partnerActor: "mc",
              partnerExpression: stageCue.expression || "neutral",
            };
          }
        }
      }
      const choices = (nd.choices || []).map((rawChoice) => {
        const c = normalizeChoiceEffects(rawChoice, meta, extraStatLabels, statUsageCounts);
        const labelKey = c.labelKey || `${c.id}.lbl`;
        const cleanLabel = typeof c.label === "string"
          ? cleanW2ViFn(cleanChoiceDisplayText(c.label, castList), { storyId: meta?.storyId, key: labelKey })
          : c.label;
        if (typeof cleanLabel === "string") localeMap[labelKey] = cleanLabel;
        const cleanBrief = typeof c.brief === "string"
          ? cleanW2ViFn(cleanChoiceDisplayText(c.brief, castList), { storyId: meta?.storyId, key: c.briefKey || `${c.id}.brf` })
          : c.brief;
        const hasBrief = typeof cleanBrief === "string" && cleanBrief.length > 0 && cleanBrief !== cleanLabel;
        const briefKey = hasBrief ? (c.briefKey || `${c.id}.brf`) : undefined;
        if (hasBrief) localeMap[briefKey] = cleanBrief;
        return {
          ...c,
          label: cleanLabel,
          brief: cleanBrief,
          labelKey,
          briefKey,
        };
      });
      const gameplay = nd.gameplay ? normalizeW2Gameplay(nd.gameplay, nd.nodeId, localeMap, extraStatLabels) : undefined;
      return {
        ...nd,
        ...(gameplay ? { gameplay } : {}),
        ...(stageCue ? { stageCue } : {}),
        ...(sfxId ? { sfxId } : {}),
        textKey,
        choices,
        _rawDocxText: nd.text,
        _rawDocxSpeaker: spk,
        _explicitSpriteCue: Boolean(sanitized.hasExplicitSpriteCue),
        _pureStageCue: typeof nd.text === "string" && cleanText === "",
      };
    });
    return {
      ...sc,
      defaultBgId: effectiveDefaultBg || sc.defaultBgId,
      titleKey: scTitleKey,
      nodes,
    };
  });

  // Pass 5.2 DOCX Branch & Consequence Routing Normalizer (100% nodeId-preserving):
  // 1) Synthesize interactive choices where DOCX option bullets (`A. ...`, `B. ...`, `- Lựa chọn Cao Cấp...`)
  //    remained as plain narration nodes without a preceding choice card, or attach missing B/C bullets to a 1-option choice card.
  // 2) Gate unwired DOCX consequence blocks (`Nếu chọn A...`, `Kết quả Lựa chọn B...`, `Xử lý chi tiết Nhánh A...`, `speakerId="neu_chon_b"`)
  //    to their matching `branchOf: { choiceId, optionId }` so players only experience the consequence of the option they actually picked.
  const allNodes = scenes.flatMap((sc) => sc.nodes);
  // Pre-pass: synthesize missing Coin Option A on 1-option `COIN CHOICE #N: <N> COINS - <label>` nodes (e.g. S05 ch34.s01.n007)
  for (const cn of allNodes) {
    if (cn.choices?.length === 1 && !(cn.choices[0].coinCost > 0)) {
      const rawPrompt = String(cn._rawDocxText || localeMap[cn.textKey] || "").trim();
      const coinHdr =
        /^COIN\s+CHOICE\s*#?\d*\s*:\s*(\d+)\s*COINS?\s*[-\u2013\u2014:]\s*([\s\S]+)$/iu.exec(rawPrompt);
      if (coinHdr) {
        const cost = Number(coinHdr[1]) || 6;
        const desc = cleanChoiceDisplayText(
          coinHdr[2].replace(/\bMở\s+khóa\s+bằng\s+\d+\s*Coins?\s*:\s*/iu, " - "),
        );
        const cid = `${cn.nodeId}.c_coin`;
        const lKey = `${cid}.lbl`;
        localeMap[lKey] = desc;
        localeMap[cn.textKey] = "Quyết định then chốt";
        cn.choices.unshift({
          id: cid,
          branch: "A",
          label: desc,
          brief: "",
          labelKey: lKey,
          coinCost: cost,
          unlockCgId: null,
          statDeltas: {},
          relDeltas: {},
          setFlags: {},
          conditions: null,
          outcomeNodeIds: [],
          nextNodeId: null,
        });
      }
    }
  }

  const parseDocxOptionBullet = (rawStr) => {
    if (typeof rawStr !== "string") return null;
    const t = rawStr.trim();
    if (!t) return null;
    // Matches `A. ...`, `- A. ...`, `C.* ...`, `- [A] ...`, `- [A] [6 COINS...] ...`, `- A [6 COINS...]: ...`, `- B [MIỄN PHÍ]: ...`
    const letM =
      /^(?:-\s*)?(?:\[\s*([A-E])\s*\]|([A-E])(?:\.\*?|:\s|\)\s|\s+(?=\[)))\s*(?:\[\s*([^\]]*?)\s*\]\s*:?\s*)?([\s\S]+)$/iu.exec(
        t,
      );
    if (letM) {
      const br = (letM[1] || letM[2] || "A").toUpperCase();
      const bracketMeta = letM[3] || "";
      const coinM = /\b(\d+)\s*Coins?\b/i.exec(bracketMeta);
      const coin = coinM ? Number(coinM[1]) : 0;
      const lbl = cleanChoiceDisplayText(letM[4]);
      if (lbl && lbl.length >= 6) {
        return { branch: br, coinCost: Number.isFinite(coin) ? coin : 0, label: lbl };
      }
    }
    const bulM =
      /^-\s*(?:Lựa\s+chọn\s+(?:Cao\s+Cấp|Coin)(?:\s*\(\s*(\d+)\s*Coins?\s*\))?|Lựa\s+chọn\s+Miễn\s+Phí|Lựa\s+chọn\s+(?:chuẩn|sai)\s*\(\s*\d*([A-E])\s*\)|Nhánh\s+([A-E])(?:\s*\([^)]*\))?)\s*:\s*(?:Mở\s+khóa\s*[-\u2013\u2014]\s*)?([\s\S]+)$/iu.exec(
        t,
      );
    if (bulM) {
      const isPrem = /^-\s*Lựa\s+chọn\s+(?:Cao\s+Cấp|Coin)/iu.test(t);
      const coin = bulM[1] ? Number(bulM[1]) : 0;
      const br = bulM[2]
        ? bulM[2].toUpperCase()
        : bulM[3]
          ? bulM[3].toUpperCase()
          : isPrem
            ? "A"
            : "B";
      const lbl = cleanChoiceDisplayText(bulM[4]);
      if (lbl && lbl.length >= 6) {
        return { branch: br, coinCost: isPrem && coin > 0 ? coin : 0, label: lbl, isPremiumBullet: isPrem };
      }
    }
    return null;
  };

  for (let i = 0; i < allNodes.length; i++) {
    const cur = allNodes[i];
    if (cur.choices?.length || cur.gameplay || cur.chapterEnd || cur._pureStageCue) continue;
    const firstOpt = parseDocxOptionBullet(cur._rawDocxText);
    if (!firstOpt) continue;

    // Case A: Attach orphaned B / C option bullets to a preceding 1- or 2-option choice node (e.g. S05 ch05..07, ch20..25)
    if (firstOpt.branch !== "A") {
      let prevChoiceIdx = -1;
      for (let p = i - 1; p >= Math.max(0, i - 10); p--) {
        if (allNodes[p].chapterEnd) break;
        if (allNodes[p].choices?.length) {
          prevChoiceIdx = p;
          break;
        }
      }
      if (prevChoiceIdx >= 0) {
        const cNode = allNodes[prevChoiceIdx];
        const existingBranches = new Set(cNode.choices.map((c) => String(c.branch || "").toUpperCase()));
        if (!existingBranches.has(firstOpt.branch) && cNode.choices.length < 4) {
          const cid = `${cNode.nodeId}.c_${firstOpt.branch.toLowerCase()}`;
          const labelKey = `${cid}.lbl`;
          localeMap[labelKey] = firstOpt.label;
          // Any intermediate nodes between the previous option and this bullet belong to the previous option's inline outcome!
          const prevChoiceObj = cNode.choices[cNode.choices.length - 1];
          for (let m = prevChoiceIdx + 1; m < i; m++) {
            const mid = allNodes[m];
            if (!mid._pureStageCue && !mid.conditions && !mid._inlineAttached) {
              mid.conditions = { branchOf: { choiceId: cNode.nodeId, optionId: prevChoiceObj.id } };
              mid._inlineAttached = true;
            }
          }
          cNode.choices.push({
            id: cid,
            branch: firstOpt.branch,
            label: firstOpt.label,
            brief: "",
            labelKey,
            coinCost: firstOpt.coinCost || 0,
            unlockCgId: null,
            statDeltas: {},
            relDeltas: {},
            setFlags: {},
            conditions: null,
            outcomeNodeIds: [],
            nextNodeId: null,
          });
          cur._pureStageCue = true;
          localeMap[cur.textKey] = "";
          // Also check if nodes immediately after this bullet (before another bullet or rejoin) are inline outcome of this bullet
          let nextBulOrEnd = i + 1;
          while (
            nextBulOrEnd < Math.min(allNodes.length, i + 4) &&
            !allNodes[nextBulOrEnd].choices?.length &&
            !parseDocxOptionBullet(allNodes[nextBulOrEnd]._rawDocxText) &&
            !detectW2DocxBranchMarker(allNodes[nextBulOrEnd]._rawDocxText, allNodes[nextBulOrEnd]._rawDocxSpeaker) &&
            !/^Dù\s+chọn/iu.test(String(localeMap[allNodes[nextBulOrEnd].textKey] || "")) &&
            allNodes[nextBulOrEnd].conditions?.flag !== "__W2_SKIP_PURE_STAGE_CUE__"
          ) {
            if (!allNodes[nextBulOrEnd].conditions && allNodes[nextBulOrEnd].speakerId && allNodes[nextBulOrEnd].type === "dialogue") {
              allNodes[nextBulOrEnd].conditions = { branchOf: { choiceId: cNode.nodeId, optionId: cid } };
              allNodes[nextBulOrEnd]._inlineAttached = true;
              nextBulOrEnd++;
              break;
            }
            nextBulOrEnd++;
          }
          continue;
        }
      }
      continue;
    }

    // Case B: Consecutive A / B (/ C) option bullets (including inline outcome nodes between A and B, e.g. S05 Ch.22)
    const collected = [{ idx: i, opt: firstOpt, inlineBetween: [] }];
    let cursor = i + 1;
    let gapNodes = [];
    while (cursor < Math.min(allNodes.length, i + 10)) {
      const cand = allNodes[cursor];
      if (cand.choices?.length || cand.gameplay || cand.chapterEnd) break;
      if (cand._pureStageCue) {
        cursor++;
        continue;
      }
      const parsed = parseDocxOptionBullet(cand._rawDocxText);
      if (parsed) {
        if (collected.some((x) => x.opt.branch === parsed.branch)) break;
        collected[collected.length - 1].inlineBetween = gapNodes;
        gapNodes = [];
        collected.push({ idx: cursor, opt: parsed, inlineBetween: [] });
        cursor++;
        continue;
      }
      // Allow up to 2 inline outcome nodes between option bullets (e.g. S05 Ch.22 A. -> n009..010 -> B.)
      if (
        gapNodes.length < 2 &&
        !detectW2DocxBranchMarker(cand._rawDocxText, cand._rawDocxSpeaker)
      ) {
        gapNodes.push(cursor);
        cursor++;
        continue;
      }
      break;
    }
    if (collected.length >= 2 && collected.some((x) => !(x.opt.coinCost > 0))) {
      // Turn the first option bullet node into the interactive choice card (preserving its nodeId!)
      const host = allNodes[collected[0].idx];
      const promptText = "Quyết định của bạn";
      localeMap[host.textKey] = promptText;
      host.type = "choice";
      host.speakerId = "mc";
      host._pureStageCue = false;
      host.choices = collected.map(({ opt }, k) => {
        const br = opt.branch || String.fromCharCode(65 + k);
        const cid = `${host.nodeId}.c_${br.toLowerCase()}`;
        const labelKey = `${cid}.lbl`;
        localeMap[labelKey] = opt.label;
        return {
          id: cid,
          branch: br,
          label: opt.label,
          brief: "",
          labelKey,
          coinCost: opt.coinCost || 0,
          unlockCgId: null,
          statDeltas: {},
          relDeltas: {},
          setFlags: {},
          conditions: null,
          outcomeNodeIds: [],
          nextNodeId: null,
        };
      });
      // If options had inline outcome nodes sandwiched between A. and B., gate them to their respective option!
      const hasSandwichedOutcomes = collected.some((c) => c.inlineBetween.length > 0);
      if (hasSandwichedOutcomes) {
        const lastBulletIdx = collected[collected.length - 1].idx;
        let tailIdx = lastBulletIdx + 1;
        while (
          tailIdx < Math.min(allNodes.length, lastBulletIdx + 3) &&
          !allNodes[tailIdx].choices?.length &&
          !allNodes[tailIdx].chapterEnd &&
          !parseDocxOptionBullet(allNodes[tailIdx]._rawDocxText) &&
          !detectW2DocxBranchMarker(allNodes[tailIdx]._rawDocxText, allNodes[tailIdx]._rawDocxSpeaker) &&
          !/^Dù\s+chọn/iu.test(String(localeMap[allNodes[tailIdx].textKey] || ""))
        ) {
          collected[collected.length - 1].inlineBetween.push(tailIdx);
          tailIdx++;
        }
        collected.forEach((entry, k) => {
          const oid = host.choices[k].id;
          for (const gIdx of entry.inlineBetween) {
            if (!allNodes[gIdx]._pureStageCue && !allNodes[gIdx].conditions) {
              allNodes[gIdx].conditions = { branchOf: { choiceId: host.nodeId, optionId: oid } };
              allNodes[gIdx]._inlineAttached = true;
            }
          }
        });
      }
      for (let k = 1; k < collected.length; k++) {
        const rem = allNodes[collected[k].idx];
        rem._pureStageCue = true;
        localeMap[rem.textKey] = "";
      }
      i = collected[collected.length - 1].idx;
    }
  }

  // Wire DOCX consequence headers (`Nếu chọn A...`, `Kết quả Lựa chọn B...`, `Xử lý chi tiết Nhánh A...`, `neu_chon_b`)
  // to the nearest preceding unwired choice card in the chapter!
  for (let i = 0; i < allNodes.length; i++) {
    const cNode = allNodes[i];
    const choices = cNode.choices || [];
    if (!choices.length) continue;
    const alreadyWired = choices.some((c) => c.nextNodeId || (c.outcomeNodeIds && c.outcomeNodeIds.length));
    // Locate any DOCX branch markers between this choice node and the next top-level choice / chapterEnd
    let nextChoiceIdx = allNodes.length;
    // Allow nested sub-choices inside large multi-scene branch blocks (like CT-03 Ch.23 Nhánh A/B/C) only when `Xử lý chi tiết Nhánh` markers exist
    const hasSceneBranchHeaders = allNodes
      .slice(i + 1, Math.min(allNodes.length, i + 45))
      .some((m) => /^Xử\s+lý\s+chi\s+tiết\s+Nhánh\s+[A-E1-5]\b/iu.test(String(m._rawDocxText || "").trim()));
    for (let j = i + 1; j < allNodes.length; j++) {
      if (allNodes[j].chapterEnd) {
        nextChoiceIdx = j;
        break;
      }
      if (allNodes[j].choices?.length) {
        if (hasSceneBranchHeaders && j - i < 42) {
          // Stop only once we leave the Nhánh A/B/C scenes (e.g. ch23.s04)
          if (allNodes[j].choices.length >= 3 && !allNodes.slice(j + 1, Math.min(allNodes.length, j + 18)).some((m) => /^Xử\s+lý\s+chi\s+tiết\s+Nhánh\b/iu.test(String(m._rawDocxText || "").trim()))) {
            nextChoiceIdx = j;
            break;
          }
          continue;
        }
        nextChoiceIdx = j;
        break;
      }
    }

    const markers = [];
    for (let j = i + 1; j < nextChoiceIdx; j++) {
      const m = detectW2DocxBranchMarker(allNodes[j]._rawDocxText, allNodes[j]._rawDocxSpeaker);
      if (m) markers.push({ idx: j, ...m });
    }
    if (!markers.length) continue;

    // Resolve each marker to matching option IDs on `cNode`
    const matchOptionIds = (mk) => {
      if (mk.isCoinBranch) {
        const coinOpt = choices.find((c) => c.coinCost > 0) || choices[0];
        return coinOpt ? [coinOpt.id] : [];
      }
      if (mk.isFreeBranch && mk.branches.includes("FREE")) {
        const freeOpts = choices.filter((c) => !(c.coinCost > 0));
        return freeOpts.length ? freeOpts.map((c) => c.id) : choices.slice(-1).map((c) => c.id);
      }
      const matched = [];
      for (const b of mk.branches) {
        const idxNum = "ABCDE".indexOf(b) >= 0 ? "ABCDE".indexOf(b) : "12345".indexOf(b);
        const hit =
          choices.find((c) => String(c.branch || "").toUpperCase() === b) ||
          choices.find((c) => String(c.branch || "").toUpperCase().endsWith(b)) ||
          (idxNum >= 0 && idxNum < choices.length ? choices[idxNum] : null);
        if (hit && !matched.includes(hit.id)) matched.push(hit.id);
      }
      return matched;
    };

    // Strip the marker prefix from each marker node (or mark pure header skippable) and compute span end
    const resolvedMarkers = markers
      .map((mk) => ({ ...mk, optionIds: matchOptionIds(mk) }))
      .filter((mk) => mk.optionIds.length > 0);
    if (!resolvedMarkers.length) continue;

    // Safety guard: only gate branches if every playable option on `cNode` is either covered by at least one marker
    // or there is a shared continuation after the marker block so no choice ever hits an empty dead-end.
    for (let mIdx = 0; mIdx < resolvedMarkers.length; mIdx++) {
      const mk = resolvedMarkers[mIdx];
      const mNode = allNodes[mk.idx];
      const sanitizedInline = sanitizeW2NodeText(mk.inlineText || "", castList);
      const cleanedInlineText = typeof sanitizedInline.text === "string"
        ? cleanW2ViFn(sanitizedInline.text, { storyId: meta?.storyId, key: mNode.textKey })
        : "";
      if (!cleanedInlineText) {
        // Pure header node (`Nếu chọn A (...)`, `Nếu chọn A:`, `Xử lý chi tiết Nhánh A...`): mark skippable while preserving stage/CG/SFX cues
        if (sanitizedInline.stageCue && !mNode.stageCue) mNode.stageCue = sanitizedInline.stageCue;
        if (sanitizedInline.sfxId && !mNode.sfxId) mNode.sfxId = sanitizedInline.sfxId;
        localeMap[mNode.textKey] = "";
        mNode._pureStageCue = true;
      } else {
        localeMap[mNode.textKey] = cleanedInlineText;
        mNode._pureStageCue = false;
        const promoted = tryPromoteSpeakerPrefixLine(cleanedInlineText, castList, localeMap, mNode.textKey, mNode);
        Object.assign(mNode, promoted);
      }

      if (alreadyWired) continue;

      // Determine where this branch span ends (either the next marker, or the rejoin point after the last marker!)
      let spanEnd = mIdx + 1 < resolvedMarkers.length ? resolvedMarkers[mIdx + 1].idx : nextChoiceIdx;
      if (mIdx + 1 === resolvedMarkers.length) {
        // For the last branch marker, find where the common narrative rejoins:
        // - If previous markers had average span length L (e.g. 1..3 nodes), don't swallow 15 common nodes at the end of the scene!
        const prevLengths = [];
        for (let p = 0; p < mIdx; p++) {
          prevLengths.push(Math.max(1, resolvedMarkers[p + 1].idx - resolvedMarkers[p].idx - (allNodes[resolvedMarkers[p].idx]._pureStageCue ? 1 : 0)));
        }
        const maxReasonableSpan = hasSceneBranchHeaders
          ? spanEnd - mk.idx
          : prevLengths.length
            ? Math.max(2, Math.max(...prevLengths) + 1)
            : 2;
        const startContent = mk.idx + (mNode._pureStageCue ? 1 : 0);
        let endCursor = startContent;
        // Check if an explicit `[KẾT THÚC NHÁNH]` terminator exists between mk.idx and spanEnd
        let explicitEndIdx = -1;
        for (let eIdx = startContent; eIdx < spanEnd; eIdx++) {
          if (/\[\s*KẾT\s+THÚC\s+NHÁNH\s*\]/iu.test(String(allNodes[eIdx]._rawDocxText || ""))) {
            explicitEndIdx = eIdx;
            break;
          }
        }
        if (explicitEndIdx >= 0) {
          spanEnd = Math.max(mk.idx + 1, explicitEndIdx);
        } else {
          while (endCursor < spanEnd && endCursor - startContent < maxReasonableSpan) {
            const candTxt = String(localeMap[allNodes[endCursor].textKey] || "").trim();
            if (/^(?:Dù\s+chọn|Sau\s+khi\s+khép\s+lại|Đúng\s+khoảnh\s+khắc|Đoàn\s+tàu\s+khẽ\s+rung|Cánh\s+cửa\s+gỗ\s+sồi\s+mang\s+biển\s+số)/iu.test(candTxt)) {
              break;
            }
            // If the previous markers were single inline `neu_chon_x` nodes (prevLengths == [1, 1] and mNode itself had inline prose), stop after 1 visible node!
            if (!mNode._pureStageCue && prevLengths.length && Math.max(...prevLengths) === 1 && endCursor > mk.idx) {
              break;
            }
            endCursor++;
          }
          spanEnd = Math.max(mk.idx + 1, endCursor);
        }
      }

      const branchCond =
        mk.optionIds.length === 1
          ? { branchOf: { choiceId: cNode.nodeId, optionId: mk.optionIds[0] } }
          : { any: mk.optionIds.map((oid) => ({ branchOf: { choiceId: cNode.nodeId, optionId: oid } })) };

      for (let k = mk.idx; k < spanEnd; k++) {
        const target = allNodes[k];
        if (target._pureStageCue) continue;
        if (!target.conditions) {
          target.conditions = branchCond;
        } else {
          target.conditions = { all: [target.conditions, branchCond] };
        }
      }
    }
  }

  // Deterministic Choice Branch Isolation Pass (all 89 W2 stories):
  // Ensure every branch's outcomeNodeIds is gated by branchOf and its tail node jumps cleanly
  // to the chapter mergeNodeId so picking Branch A can NEVER fall through into Branch B or C.
  const nodeIndexById = new Map(allNodes.map((n, idx) => [n.nodeId, idx]));
  const hasBranchOfForChoice = (cond, choiceNodeId) => {
    if (!cond || typeof cond !== "object") return false;
    if (cond.branchOf && cond.branchOf.choiceId === choiceNodeId) return true;
    if (Array.isArray(cond.all)) return cond.all.some((sub) => hasBranchOfForChoice(sub, choiceNodeId));
    if (Array.isArray(cond.any)) return cond.any.some((sub) => hasBranchOfForChoice(sub, choiceNodeId));
    return false;
  };
  for (let i = 0; i < allNodes.length; i++) {
    const cNode = allNodes[i];
    const choices = cNode.choices || [];
    if (!choices.length) continue;
    const outcomeOwners = new Map();
    let maxOutcomeIdx = -1;
    for (const c of choices) {
      for (const oid of c.outcomeNodeIds || []) {
        const idx = nodeIndexById.get(oid);
        if (idx == null || idx <= i) continue;
        if (idx > maxOutcomeIdx) maxOutcomeIdx = idx;
        let set = outcomeOwners.get(oid);
        if (!set) {
          set = new Set();
          outcomeOwners.set(oid, set);
        }
        set.add(c.id);
      }
    }
    if (maxOutcomeIdx <= i) continue;
    let mergeNodeId = null;
    for (let k = maxOutcomeIdx + 1; k < allNodes.length; k++) {
      const cand = allNodes[k];
      const isSkip = cand._pureStageCue || cand.conditions?.flag === "__W2_SKIP_PURE_STAGE_CUE__";
      if (!isSkip) {
        mergeNodeId = cand.nodeId;
        break;
      }
    }
    const mergeIdx = mergeNodeId ? nodeIndexById.get(mergeNodeId) : -1;
    for (const c of choices) {
      const outs = Array.isArray(c.outcomeNodeIds) ? c.outcomeNodeIds : [];
      if (outs.length) {
        for (const oid of outs) {
          const idx = nodeIndexById.get(oid);
          if (idx == null || idx <= i) continue;
          const target = allNodes[idx];
          const owners = [...(outcomeOwners.get(oid) || [])];
          if (owners.length > 0 && owners.length < choices.length && !hasBranchOfForChoice(target.conditions, cNode.nodeId)) {
            const bc =
              owners.length === 1
                ? { branchOf: { choiceId: cNode.nodeId, optionId: owners[0] } }
                : { any: owners.map((optId) => ({ branchOf: { choiceId: cNode.nodeId, optionId: optId } })) };
            target.conditions = target.conditions ? { all: [target.conditions, bc] } : bc;
          }
        }
        const lastOid = outs[outs.length - 1];
        const lastIdx = nodeIndexById.get(lastOid);
        const lastNode = lastIdx != null ? allNodes[lastIdx] : null;
        if (
          lastNode &&
          mergeNodeId &&
          lastIdx < mergeIdx &&
          !lastNode.nextNodeId &&
          !(lastNode.choices && lastNode.choices.length) &&
          !lastNode.gameplay &&
          !lastNode.chapterEnd
        ) {
          lastNode.nextNodeId = mergeNodeId;
        }
      } else if (!c.nextNodeId && mergeNodeId) {
        c.nextNodeId = mergeNodeId;
      }
    }
  }

  // Also promote `Character Name: "..."` lines on narration nodes (e.g. from `(Xử lý kết quả nhánh A) MC: ...` or `Tống Yến (...): "..."`)
  for (let i = 0; i < allNodes.length; i++) {
    const n = allNodes[i];
    if (!n._pureStageCue && n.type === "narration" && !n.speakerId) {
      const curTxt = String(localeMap[n.textKey] || "");
      const promoted = tryPromoteSpeakerPrefixLine(curTxt, castList, localeMap, n.textKey, n);
      if (promoted !== n) Object.assign(n, promoted);
    }
    delete n._rawDocxText;
    delete n._rawDocxSpeaker;
    delete n._inlineAttached;
  }

  // Forward cues from pure stage-direction nodes (`[SFX_...]`, `[SPRITE_...]`, `[BG_...]`)
  // onto the next visible dialogue/narration node in the chapter and mark them skippable via
  // `conditions` while preserving every `nodeId` in the graph for 100% save compatibility.
  let pendingCue = null;
  let pendingExplicitSprite = false;
  let pendingSfx = null;
  let pendingBg = null;
  let pendingCg = null;
  let pendingStageCg = null;
  let pendingFlags = {};
  let pendingStats = {};
  for (let i = 0; i < allNodes.length; i++) {
    const n = allNodes[i];
    const isSkipMeta = n._pureStageCue || n.conditions?.flag === "__W2_SKIP_PURE_STAGE_CUE__";
    const hasLaterVisible = allNodes.slice(i + 1).some((m) => !m._pureStageCue && m.conditions?.flag !== "__W2_SKIP_PURE_STAGE_CUE__");
    const canSkip =
      isSkipMeta &&
      hasLaterVisible &&
      !(n.choices && n.choices.length) &&
      !n.gameplay &&
      !n.chapterEnd &&
      !n.nextNodeId;
    if (canSkip) {
      if (n.stageCue) {
        pendingCue = n.stageCue;
        if (n._explicitSpriteCue) pendingExplicitSprite = true;
      }
      if (n.sfxId) pendingSfx = n.sfxId;
      if (n.bgId) pendingBg = n.bgId;
      if (n.cgId) pendingCg = n.cgId;
      if (n.stageCgId) pendingStageCg = n.stageCgId;
      if (n.setFlags && typeof n.setFlags === "object" && !Array.isArray(n.setFlags)) {
        Object.assign(pendingFlags, n.setFlags);
      }
      if (n.statDeltas && typeof n.statDeltas === "object") {
        for (const [k, v] of Object.entries(n.statDeltas)) {
          pendingStats[k] = (pendingStats[k] || 0) + v;
        }
      }
      n.conditions = { flag: "__W2_SKIP_PURE_STAGE_CUE__" };
    } else {
      const hadExplicitSprite = Boolean(n._explicitSpriteCue || (pendingExplicitSprite && !n.stageCue));
      if (pendingCue && !n.stageCue) n.stageCue = pendingCue;
      if (pendingSfx && !n.sfxId) n.sfxId = pendingSfx;
      if (pendingBg && !n._hasAuthoredBg) n.bgId = pendingBg;
      delete n._hasAuthoredBg;
      if (pendingCg && !n.cgId) n.cgId = pendingCg;
      if (pendingStageCg && !n.stageCgId && !n.cgId) n.stageCgId = pendingStageCg;
      if (Object.keys(pendingFlags).length) {
        n.setFlags = { ...pendingFlags, ...(n.setFlags && !Array.isArray(n.setFlags) ? n.setFlags : {}) };
      }
      if (Object.keys(pendingStats).length) {
        const merged = { ...(n.statDeltas || {}) };
        for (const [k, v] of Object.entries(pendingStats)) merged[k] = (merged[k] || 0) + v;
        n.statDeltas = merged;
      }
      // Promote pure-quote narration nodes (`"..."`) preceded by an explicit `[SPRITE_NPC_EXPR]` cue to spoken NPC dialogue
      if (
        hadExplicitSprite &&
        n.stageCue?.actor &&
        n.type === "narration" &&
        !n.speakerId &&
        !n.cgId &&
        !n.stageCgId &&
        !(n.choices && n.choices.length)
      ) {
        const txtVal = String(localeMap[n.textKey] || "").trim();
        if (/^["“][^"”]+["”]$/.test(txtVal)) {
          n.type = "dialogue";
          n.speakerId = n.stageCue.actor;
          n.spriteExpression = n.stageCue.expression || n.spriteExpression || "neutral";
        }
      }
      pendingCue = pendingSfx = pendingBg = pendingCg = pendingStageCg = null;
      pendingExplicitSprite = false;
      pendingFlags = {};
      pendingStats = {};
    }
    delete n._pureStageCue;
    delete n._explicitSpriteCue;
  }

  return {
    chapter: ch.chapter,
    titleKey: chTitleKey,
    scenes,
  };
}

function buildVirtualManifest(meta, localeMap) {
  const assets = {};
  const coverUrl = synthesizeW2CoverUrl({
    storyId: meta.storyId,
    code: meta.code,
    tabNum: meta.tabNum,
    palette: meta.palette,
    chapters: meta.totalChapters,
    endingsCount: (meta.endingRoutes || []).length,
  });
  assets.COVER_W2 = { id: "COVER_W2", type: "cg", src: coverUrl, thumb: coverUrl };
  assets.COVER_S03 = assets.COVER_W2;

  for (const ci of meta.chaptersIndex || []) {
    if (ci?.chapter && ci?.title) {
      localeMap[`ch${String(ci.chapter).padStart(2, "0")}.title`] = ci.title;
    }
  }

  for (const mc of meta.mcPresets || []) {
    localeMap[`${mc.id}.name`] = mc.name;
    localeMap[`${mc.id}.desc`] = mc.desc || "";
    const full = synthesizeW2CharacterUrl(meta, mc, "neutral", false);
    const thumb = synthesizeW2CharacterUrl(meta, mc, "neutral", true);
    assets[mc.id] = { id: mc.id, type: "mc", src: full, thumb };
    for (const expr of ["neutral", "warm", "cold", "angry", "shocked", "vulnerable"]) {
      const eid = `${mc.id}_${expr}`;
      assets[eid] = {
        id: eid,
        type: "mc",
        src: synthesizeW2CharacterUrl(meta, mc, expr, false),
        thumb,
      };
    }
  }

  for (const npc of meta.cast || []) {
    localeMap[`${npc.id}.name`] = npc.name;
    localeMap[`${npc.id}.role`] = npc.role || npc.title || "";
    const thumb = synthesizeW2CharacterUrl(meta, npc, "neutral", true);
    for (const expr of ["neutral", "warm", "cold", "angry", "shocked", "vulnerable"]) {
      const aid = `${npc.id}_${expr}`;
      assets[aid] = {
        id: aid,
        type: "npc",
        src: synthesizeW2CharacterUrl(meta, npc, expr, false),
        thumb,
      };
    }
  }

  for (const [bgId, info] of Object.entries(meta.assetsMeta?.bgs || {})) {
    const cleanLoc = cleanW2LocationCaption(info?.title || "");
    if (cleanLoc) localeMap[`${bgId}.name`] = cleanLoc;
    const url = synthesizeW2BgUrl(meta, bgId);
    assets[bgId] = { id: bgId, type: "bg", src: url };
  }
  const fallbackBgId = `BG_${meta.storyId.toUpperCase()}_01`;
  if (!assets.BG_S03_01) {
    const firstBg = Object.keys(meta.assetsMeta?.bgs || {})[0] || fallbackBgId;
    assets.BG_S03_01 = { id: "BG_S03_01", type: "bg", src: synthesizeW2BgUrl(meta, firstBg) };
  }

  const cgIds = [];
  for (const [cgId, info] of Object.entries(meta.assetsMeta?.cgs || {})) {
    localeMap[`${cgId}.name`] = info.title || cgId;
    const url = synthesizeW2CgUrl(meta, cgId);
    assets[cgId] = { id: cgId, type: "cg", src: url, thumb: url };
    cgIds.push(cgId);
  }

  for (const [propId, info] of Object.entries(meta.assetsMeta?.props || {})) {
    localeMap[`${propId}.name`] = info.title || propId;
    const url = synthesizeW2PropUrl(meta, propId);
    assets[propId] = { id: propId, type: "prop", src: url, thumb: url };
  }
  assets.PROP_S03_22 = {
    id: "PROP_S03_22",
    type: "prop",
    src: new URL("static/assets/story03/props/PROP_S03_22.webp", document.baseURI).href,
  };

  const mapKeys = Object.keys(meta.assetsMeta?.maps || {});
  const primaryMapId = mapKeys[0] || `MAP_${meta.code}`;
  for (const mapId of mapKeys.length ? mapKeys : [primaryMapId]) {
    const info = meta.assetsMeta?.maps?.[mapId];
    localeMap[`${mapId}.name`] = info?.title || `${meta.title?.vi || meta.code} · Bản đồ`;
    assets[mapId] = { id: mapId, type: "map", src: synthesizeW2MapUrl(meta, mapId) };
  }
  // Alias MAP_S03_01 so shared map modal opens seamlessly
  assets.MAP_S03_01 = assets[primaryMapId];
  localeMap["MAP_S03_01.name"] = localeMap[`${primaryMapId}.name`];

  localeMap["story.title"] = meta.title?.vi || meta.code;
  localeMap["story.subtitle"] = meta.title?.en || "";
  localeMap["receipt.reflection"] = "Mỗi lựa chọn đều có cái giá của nó. Hành trình này được lưu trên thiết bị của bạn.";

  for (const er of meta.endingRoutes || []) {
    localeMap[`ending.${er.id}`] = er.title;
    localeMap[`ending.${er.id}.badge`] = er.badge || `Kết cục ${er.id}`;
  }

  return { manifest: { storyId: meta.storyId, assets, cgIds }, primaryMapId, cgIds };
}

function syncOverlayStatLabels(state, lang) {
  if (!state || !lang || lang === "vi") return;
  const overlay = state.localeOverlays?.[lang];
  if (!overlay || typeof overlay !== "object") return;
  if (!overlay.statLabels || typeof overlay.statLabels !== "object") {
    overlay.statLabels = {};
  }
  const keys = new Set([
    ...(state.graph?.primaryStats || []),
    ...Object.keys(COMMON_W2_STAT_I18N),
  ]);
  for (const k of keys) {
    const existing = overlay.statLabels[k];
    const needsFill =
      !existing ||
      typeof existing !== "string" ||
      !existing.trim() ||
      existing === k ||
      /_/.test(existing);
    if (needsFill) {
      const mapped = COMMON_W2_STAT_I18N[k]?.[lang];
      overlay.statLabels[k] = mapped || String(k).replaceAll("_", " ");
    }
  }
}

function rebuildGraphObject(state) {
  const { meta, chaptersByNum, cgIds, primaryMapId, extraStatLabels, statUsageCounts } = state;
  const chapters = [...chaptersByNum.keys()]
    .sort((a, b) => a - b)
    .map((k) => chaptersByNum.get(k));

  let cleanSchema = (meta.statsSchema || []).filter(
    (s) => s && !isScrapedTableStatKey(s.id, s.labelVi),
  );
  const makeStatEntry = (id) => {
    const mapped =
      VI_STAT_LABELS[id] ||
      VI_STAT_LABELS[String(id).toLowerCase()] ||
      COMMON_W2_STAT_I18N[id]?.vi ||
      extraStatLabels?.[id];
    return {
      id,
      labelVi: (mapped || String(id).replaceAll("_", " ")).replaceAll("_", " "),
      initial: Number(meta.initialStats?.[id] ?? 0),
    };
  };
  const rankedPackStats = statUsageCounts?.size
    ? [...statUsageCounts.entries()]
        .filter(([k]) => !isScrapedTableStatKey(k) && !REL_PREFIX_STAT_RE.test(k))
        .sort((a, b) => {
          const aKnown = Object.hasOwn(VI_STAT_LABELS, a[0]) ? 1 : 0;
          const bKnown = Object.hasOwn(VI_STAT_LABELS, b[0]) ? 1 : 0;
          if (b[1] !== a[1]) return b[1] - a[1];
          return bKnown - aKnown;
        })
    : [];
  const isGenericImperialPlaceholder =
    cleanSchema.length > 0 &&
    cleanSchema.every((s) => s.id === "Court_Power" || s.id === "Truth_Progress");
  const isNonImperialTheme = Boolean(meta.theme) && meta.theme !== "crimson-imperial";
  const schemaZeroPackUsage =
    cleanSchema.length > 0 &&
    rankedPackStats.length > 0 &&
    cleanSchema.every((s) => !(statUsageCounts.get(s.id) > 0));

  if (isGenericImperialPlaceholder && isNonImperialTheme) {
    const nonGenericPack = rankedPackStats.filter(
      ([k]) => k !== "Court_Power" && k !== "Truth_Progress",
    );
    if (nonGenericPack.length > 0) {
      cleanSchema = nonGenericPack.slice(0, 3).map(([k]) => makeStatEntry(k));
    } else if (STORY_PRIMARY_STATS_OVERRIDE[meta.storyId]) {
      cleanSchema = STORY_PRIMARY_STATS_OVERRIDE[meta.storyId].slice(0, 3).map(makeStatEntry);
    } else if (THEME_FALLBACK_STATS[meta.theme]) {
      cleanSchema = THEME_FALLBACK_STATS[meta.theme].slice(0, 3).map(makeStatEntry);
    }
  } else if (schemaZeroPackUsage) {
    cleanSchema = rankedPackStats.slice(0, 3).map(([k]) => makeStatEntry(k));
  }

  const seenStatIds = new Set(cleanSchema.map((s) => s.id));
  const addRecoveredStat = (id) => {
    if (!id || seenStatIds.has(id) || isScrapedTableStatKey(id)) return;
    seenStatIds.add(id);
    cleanSchema.push(makeStatEntry(id));
  };
  if (cleanSchema.length < 3) {
    for (const k of Object.keys(meta.initialStats || {})) {
      if (isNonImperialTheme && isGenericImperialPlaceholder && (k === "Court_Power" || k === "Truth_Progress")) {
        continue;
      }
      if (!REL_PREFIX_STAT_RE.test(k)) addRecoveredStat(k);
    }
  }
  if (cleanSchema.length < 3 && rankedPackStats.length) {
    for (const [k] of rankedPackStats) {
      if (cleanSchema.length >= 4) break;
      addRecoveredStat(k);
    }
  }
  if (cleanSchema.length < 3 && extraStatLabels) {
    for (const k of Object.keys(extraStatLabels)) {
      if (cleanSchema.length >= 4) break;
      if (!REL_PREFIX_STAT_RE.test(k)) addRecoveredStat(k);
    }
  }

  const statsSchema = cleanSchema.length
    ? cleanSchema
    : [
        { id: "Court_Power", labelVi: "Quyền Lực", initial: 15 },
        { id: "Truth_Progress", labelVi: "Chân Tướng", initial: 0 },
      ];
  const statLabels = { ...VI_STAT_LABELS };
  for (const [k, v] of Object.entries(extraStatLabels || {})) {
    if (!isScrapedTableStatKey(k, v)) statLabels[k] = v;
  }
  for (const st of statsSchema) {
    const rawLbl = String(st.labelVi || "").trim();
    const isNumericOrRaw = !rawLbl || /^\d+$/.test(rawLbl) || /^Affection\s/i.test(rawLbl);
    const mapped = VI_STAT_LABELS[st.id] || VI_STAT_LABELS[String(st.id || "").toLowerCase()];
    statLabels[st.id] = isNumericOrRaw
      ? (mapped || String(st.id || "").replaceAll("_", " "))
      : rawLbl.replaceAll("_", " ");
  }

  state.graph = {
    schemaVersion: 1,
    storyId: meta.storyId,
    code: meta.code,
    titleKey: "story.title",
    summaryKey: "story.subtitle",
    totalChapters: meta.totalChapters,
    crossroadsChapter: meta.crossroadsChapter ?? (meta.totalChapters > 2 ? meta.totalChapters - 2 : 1),
    primaryStats: statsSchema.slice(0, 3).map((s) => s.id),
    statLabels,
    initialStats: meta.initialStats || {},
    primaryMapId,
    cgIds,
    mcPresets: (meta.mcPresets || []).map((m) => ({
      id: m.id,
      assetId: m.id,
      gender: m.gender,
      nameKey: `${m.id}.name`,
      descKey: `${m.id}.desc`,
    })),
    cast: (meta.cast || []).map((c) => ({
      id: c.id,
      nameKey: `${c.id}.name`,
      roleKey: `${c.id}.role`,
      gender: c.gender,
      secondary: !!c.secondary,
      expressions: ["neutral", "warm", "cold", "angry", "shocked", "vulnerable"],
    })),
    endingRoutes: (meta.endingRoutes || []).map((er) => ({
      ...er,
      titleKey: `ending.${er.id}`,
      badgeKey: `ending.${er.id}.badge`,
    })),
    coinChoices: meta.coinChoices || [],
    assetsMeta: meta.assetsMeta || {},
    theme: meta.theme || "",
    w2Tab: meta.tab ?? null,
    receiptTraits: meta.receiptTraits || null,
    chapters,
  };
  for (const ovLang of Object.keys(state.localeOverlays || {})) {
    syncOverlayStatLabels(state, ovLang);
  }
  return state.graph;
}

export async function ensureW2PackForChapter(state, chapterNum, signal) {
  if (!chapterNum || state.chaptersByNum.has(chapterNum)) return state.graph;
  const packInfo = (state.meta.packs || []).find(
    (p) => chapterNum >= p.fromChapter && chapterNum <= p.toChapter,
  );
  if (!packInfo || state.loadedPacks.has(packInfo.file)) return state.graph;
  const [packData] = await Promise.all([
    fetchJson(`${state.meta.storyId}/${packInfo.file}`, signal),
    ensureEditorialModules(),
  ]);
  state.loadedPacks.add(packInfo.file);
  if (!state.rawNodesSigById) state.rawNodesSigById = new Map();
  if (!state.statUsageCounts) state.statUsageCounts = new Map();
  for (const ch of packData.chapters || []) {
    const dedupedScenes = [];
    for (const sc of ch.scenes || []) {
      const dedupedNodes = [];
      for (const nd of sc.nodes || []) {
        if (nd?.nodeId) {
          const sig = canonicalRawNodeSignature(nd);
          if (state.rawNodesSigById.has(nd.nodeId)) {
            if (state.rawNodesSigById.get(nd.nodeId) === sig) {
              continue;
            }
            throw new Error(`w2_conflicting_duplicate_node:${state.meta?.storyId}:${nd.nodeId}`);
          }
          state.rawNodesSigById.set(nd.nodeId, sig);
        }
        dedupedNodes.push(nd);
        if (nd.bgId && !state.manifest.assets[nd.bgId]) {
          state.manifest.assets[nd.bgId] = {
            id: nd.bgId,
            type: "bg",
            src: synthesizeW2BgUrl(state.meta, nd.bgId),
          };
        }
        if (nd.cgId && !state.manifest.assets[nd.cgId]) {
          const cgUrl = synthesizeW2CgUrl(state.meta, nd.cgId);
          state.manifest.assets[nd.cgId] = {
            id: nd.cgId,
            type: "cg",
            src: cgUrl,
            thumb: cgUrl,
          };
        }
      }
      dedupedScenes.push({ ...sc, nodes: dedupedNodes });
    }
    const normalizedCh = normalizeChapterIntoLocale(
      { ...ch, scenes: dedupedScenes },
      state.localeMap,
      state.meta,
      state.extraStatLabels,
      state.manifest.assets,
      state.statUsageCounts,
    );
    if (state.consequenceOverlay && typeof applyConsequenceOverlayToChapterFn === "function") {
      applyConsequenceOverlayToChapterFn(normalizedCh, state, {
        cleanViFn: cleanW2ViFn,
        replaceMcFn: replaceW2McToken,
      });
    }
    state.chaptersByNum.set(ch.chapter, normalizedCh);
  }
  return rebuildGraphObject(state);
}

function applyPass5OverlayData(state, overlay) {
  const storyId = state.meta.storyId;
  if (!overlay || overlay.storyId !== storyId || overlay.synthetic === true) return 0;
  let applied = 0;
  const baseHref = typeof document !== "undefined" ? document.baseURI : "http://localhost/whatif/v3/";
  for (const [assetId, rec] of Object.entries(overlay.assets || {})) {
    const check = validateAssetRecord({ ...rec, assetId }, storyId, { allowSynthetic: false });
    if (!check.valid) {
      recordFallbackEvent({
        storyId,
        node: "manifest",
        revision: overlay.version || "p5",
        target: assetId,
        reason: `rejected:${check.errors.join(",")}`,
        fallbackShown: "legacy_procedural",
      });
      continue;
    }
    const versionedUrl = withContentHashUrl(rec.url, rec.contentHash);
    const versionedThumb = rec.thumbUrl
      ? withContentHashUrl(rec.thumbUrl, rec.thumbHash || rec.contentHash)
      : versionedUrl;
    const absSrc = new URL(versionedUrl, baseHref).href;
    const absThumb = new URL(versionedThumb, baseHref).href;
    const harm =
      typeof resolveHarmonizedMcFn === "function" && assetId.startsWith("MC_F02")
        ? resolveHarmonizedMcFn(storyId, assetId, absSrc, state.meta)
        : null;
    const prev = state.manifest.assets[assetId] || { id: assetId, type: rec.type || "bg" };
    state.manifest.assets[assetId] = {
      ...prev,
      id: assetId,
      type: rec.type || prev.type,
      src: absSrc,
      thumb: absThumb,
      ...(harm?.harmonized ? { harmonizedSrc: harm.url, fallbackSrc: absSrc } : {}),
      pass5Verified: true,
      contentHash: rec.contentHash,
      rightsId: rec.rightsId,
    };
    applied++;
  }
  if (applied > 0) {
    // Suppress procedural flat geometric SVG dolls on minor bit-part extras in Pass 5.1 painted stories
    // (their speaker nameplate still renders clearly while camera frames the painted scene).
    for (const rec of Object.values(state.manifest.assets)) {
      if (rec && rec.type === "npc" && !rec.pass5Verified && typeof rec.src === "string" && rec.src.startsWith("data:image/svg+xml")) {
        rec.src = null;
      }
    }
  }
  if (Array.isArray(overlay.entries) && overlay.entries.length) {
    registerStoryPresentation(storyId, overlay);
  }
  state.pass5OverlayVersion = overlay.version || "p5-v1";
  state.pass5AssetsApplied = applied;
  return applied;
}

export async function ensureW2LocaleOverlay(state, lang, signal) {
  if (!state || !lang || lang === "vi") return null;
  if (!state.localeOverlays) state.localeOverlays = {};
  if (Object.hasOwn(state.localeOverlays, lang)) {
    return state.localeOverlays[lang];
  }
  const supported = Array.isArray(state.meta?.supportedLangs) ? state.meta.supportedLangs : [];
  if (!supported.includes(lang)) {
    state.localeOverlays[lang] = null;
    return null;
  }
  try {
    const overlay = await fetchJson(`${state.meta.storyId}/i18n_${lang}.json`, signal);
    if (overlay && typeof overlay === "object" && overlay.strings && typeof overlay.strings === "object") {
      if (state.consequenceOverlay && typeof mergeConsequenceOverlayIntoLocaleFn === "function") {
        mergeConsequenceOverlayIntoLocaleFn(state, lang, overlay, replaceW2McToken);
      }
      state.localeOverlays[lang] = overlay;
      syncOverlayStatLabels(state, lang);
      return overlay;
    }
  } catch {
    // Graceful fallback to base Vietnamese script if locale file is unavailable
  }
  state.localeOverlays[lang] = null;
  return null;
}

export async function loadW2StoryMeta(storyId, signal, lang = null) {
  const pass5On = isPass5EnabledForStory(storyId);
  const cacheKey = `${storyId}:${pass5On ? "p5" : "base"}`;
  let state = bundleCache.get(cacheKey);
  if (!state) {
    await ensureEditorialModules();
    const [rawMeta, p5Overlay, consequenceOverlay] = await Promise.all([
      fetchJson(`${storyId}/meta.json`, signal),
      pass5On
        ? fetchJson(`${storyId}/pass5_presentation.json`, signal).catch(() => {
            recordFallbackEvent({
              storyId,
              node: "manifest",
              revision: "none",
              target: "pass5_presentation.json",
              reason: "overlay_not_found_or_unavailable",
              fallbackShown: "legacy_procedural",
            });
            return null;
          })
        : Promise.resolve(null),
      hasConsequenceOverlayStoryFn(storyId)
        ? fetchJson(`${storyId}/consequence_overlay.json`, signal).catch(() => null)
        : Promise.resolve(null),
    ]);
    const meta = sanitizeW2MetaInPlace(rawMeta);
    const localeMap = {};
    const { manifest, primaryMapId, cgIds } = buildVirtualManifest(meta, localeMap);
    state = {
      meta,
      localeMap,
      localeOverlays: {},
      extraStatLabels: {},
      statUsageCounts: new Map(),
      rawNodesSigById: new Map(),
      manifest,
      primaryMapId,
      cgIds,
      loadedPacks: new Set(),
      chaptersByNum: new Map(),
      graph: null,
      pass5Enabled: pass5On,
      pass5AssetsApplied: 0,
      consequenceOverlay:
        consequenceOverlay && consequenceOverlay.storyId === storyId ? consequenceOverlay : null,
    };
    if (pass5On && p5Overlay) {
      applyPass5OverlayData(state, p5Overlay);
    }
    rebuildGraphObject(state);
    bundleCache.set(cacheKey, state);
  }
  if (lang && lang !== "vi") {
    await ensureW2LocaleOverlay(state, lang, signal);
  }
  if (!state.graph) rebuildGraphObject(state);
  return state;
}

export function prefetchW2Pack1(state) {
  if (!state || state.chaptersByNum.has(1) || state._pack1Prefetch) return;
  state._pack1Prefetch = ensureW2PackForChapter(state, 1)
    .catch(() => {})
    .finally(() => {
      state._pack1Prefetch = null;
    });
}

export async function loadW2StoryBundle(storyId, chapterNum = 1, signal, lang = null) {
  const state = await loadW2StoryMeta(storyId, signal, lang);
  await ensureW2PackForChapter(state, chapterNum || 1, signal);
  // Also warm the final pack if the run is near the ending chapters
  const lastPack = state.meta.packs?.at(-1);
  if (lastPack && chapterNum >= (state.meta.crossroadsChapter || state.meta.totalChapters - 3)) {
    await ensureW2PackForChapter(state, lastPack.toChapter, signal);
  }
  if (!state.graph) rebuildGraphObject(state);
  return state;
}
