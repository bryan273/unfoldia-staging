// Lazy per-story and per-pack loader for W2 Dreamlife full-campaign stories.
// Keeps startup payload tiny (~50 KB index) and loads 15-chapter packs on demand.
import {
  resolveEffectiveSetting,
  synthesizeW2BgUrl,
  synthesizeW2CgUrl,
  synthesizeW2CharacterUrl,
  synthesizeW2MapUrl,
  synthesizeW2CoverUrl,
} from "../../episode/w2_art_director.js";

export function isW2StoryId(id) {
  return typeof id === "string" && /^w2_[a-z0-9_]+$/.test(id);
}

let indexPromise = null;
const bundleCache = new Map();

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
  yi: ["y", "dat", "nghi"],
  chi: ["tri"],
  xi: ["khe", "hy"],
});

const MC_THOUGHT_SPEAKERS = new Set(["noi_tam_ban", "noi_tam_mc", "noi_tam_toi"]);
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
    /\b(Bà\s|Bà$|Cụ\sBà|Bà\sNgoại|Bà\sNội|Bà\sCố|Mẹ\s|Mẫu\sThân|Hoàng\sHậu|Thái\sHậu|Quý\sPhi|Hiền\sPhi|Thục\sPhi|Đức\sPhi|Tiệp\sDư|Mỹ\sNhân|Tài\sNhân|Thường\sTại|Đáp\sỨng|Công\sChúa|Quận\sChúa|Phu\sNhân|Tiểu\sThư|Cô\sNương|Nữ\sHoàng|Nữ\sĐế|Thánh\sNữ|Sư\sTỷ|Sư\sMuội|Nha\sHoàn|Cung\sNữ|Ma\sMa|Vú\s|Chị\s|Cô\sGiáo|Nữ\sSinh|Nữ\s Bác\sSĩ|Bạn\sGái)\b/iu.test(
      raw,
    ) ||
    /^(ba_co|ba_ngoai|ba_noi|hoang_hau|ke_hoang_hau|thai_hau|quy_phi|cong_chua|phu_nhan|tieu_thu|ma_ma|mama_|nha_hoan)/.test(
      id,
    )
  ) {
    return "female";
  }
  return npc?.gender === "female" ? "female" : "male";
}

function sanitizeW2MetaInPlace(meta) {
  if (!meta || meta._sanitizedW2Meta) return meta;
  meta._sanitizedW2Meta = true;

  // 1. Clean markdown asterisks and enum prefixes in statsSchema, endingRoutes, chaptersIndex, and BG titles
  if (Array.isArray(meta.statsSchema)) {
    meta.statsSchema = meta.statsSchema.map((s) => ({
      ...s,
      labelVi: String(s.labelVi || s.id || "")
        .replace(/\*+/g, "")
        .replace(/_/g, " ")
        .trim(),
    }));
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
      title: String(er.title || "")
        .replace(/\*+/g, "")
        .replace(/^ENDING_\d+[A-Z0-9_]*\s*[-:]\s*/i, "")
        .replace(/\s*\[[^\]]*(?:COIN|MAP_|BG_|CG_)[^\]]*\]/gi, "")
        .trim(),
      badge: er.badge ? String(er.badge).replace(/\*+/g, "").trim() : er.badge,
    }));
  }
  if (Array.isArray(meta.chaptersIndex)) {
    meta.chaptersIndex = meta.chaptersIndex.map((ci) => ({
      ...ci,
      title: cleanW2TitleText(ci?.title || ""),
    }));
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
      name: cleanName,
      role: cleanRole,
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
  return new URL("static/data/stories/" + relPath, document.baseURI);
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
  if (!indexPromise) {
    indexPromise = fetchJson("w2_index.json").catch((e) => {
      indexPromise = null;
      throw e;
    });
  }
  return indexPromise;
}

const SPRITE_EXPR_MAP = Object.freeze({
  CALM: "neutral",
  NEUTRAL: "neutral",
  SERIOUS: "neutral",
  THOUGHTFUL: "neutral",
  COLD: "cold",
  STERN: "cold",
  STOIC: "cold",
  GUARDED: "cold",
  SMILE: "warm",
  WARM: "warm",
  CHEERFUL: "warm",
  GENTLE: "warm",
  HAPPY: "warm",
  SOFT: "warm",
  ANGRY: "angry",
  FURIOUS: "angry",
  GLARE: "angry",
  HOSTILE: "angry",
  ALERT: "shocked",
  SHOCKED: "shocked",
  SURPRISED: "shocked",
  TENSE: "shocked",
  SAD: "vulnerable",
  VULNERABLE: "vulnerable",
  HURT: "vulnerable",
  WORRIED: "vulnerable",
  PALE: "vulnerable",
});

const PURE_TAG_RE = /\[(?:BG|CG|SFX|SPRITE|BGM|VFX|CHOICE|GAMEPLAY|MUSIC|AMB)[^\]]*\]/gi;

function sanitizeW2NodeText(rawText, castList) {
  if (typeof rawText !== "string") return { text: rawText, stageCue: null, sfxId: null };
  let s = rawText;
  let stageCue = null;
  let sfxId = null;

  // 1. Preserve atmospheric prose inside `[BG_XXXX_NN: <scene description>]` while stripping the raw tag prefix.
  s = s.replace(/\[(?:BG|CG)_[A-Z0-9_]+\s*:\s*([^\]]+)\]/gi, (_, desc) => String(desc || "").trim());

  // 2. Extract actor + expression cue from `[SPRITE_NAME_EXPR]` before stripping.
  s = s.replace(/\[SPRITE_([A-Z0-9_]+)\]/gi, (_, body) => {
    const tokens = String(body || "").split("_").filter(Boolean);
    if (tokens.length >= 2) {
      const exprRaw = tokens[tokens.length - 1].toUpperCase();
      const expr = SPRITE_EXPR_MAP[exprRaw] || "neutral";
      const nameAlias = tokens.slice(0, -1).join("_");
      const npc = matchAliasToCastNpc(nameAlias, castList);
      if (npc) stageCue = { actor: npc.id, expression: expr };
    }
    return "";
  });

  // 3. Extract sound cue from `[SFX_...]` before stripping.
  s = s.replace(/\[SFX_([A-Z0-9_]+)\]/gi, (_, cue) => {
    if (!sfxId && cue) sfxId = `SFX_${cue.toUpperCase()}`;
    return "";
  });

  // 4. Strip any remaining bracketed production tags `[BG_...]`, `[BGM_...]`, `[VFX_...]`, Coin headers, etc.
  s = s.replace(PURE_TAG_RE, "");
  s = s.replace(
    /\[\s*(?:HIGH-VALUE\s+COIN\s+CHOICE|LỰA\s+CHỌN\s+COIN|COIN\s+CHOICE|FREE\s+CHOICE|LỰA\s+CHỌN\s+MIỄN\s+PHÍ|MIỄN\s+PHÍ|\d+\s*COINS?\b|[+-][^\]]*\d)[^\]]*\]\s*:?\s*/giu,
    "",
  );

  // 5. Strip unbracketed SFX: headers, GAMEPLAY INTERACTION / UI doc annotations, and leaked Flag/Prop/CG codes.
  s = s.replace(/^\s*SFX\s*:\s*$/gim, "");
  s = s.replace(/^\s*SFX\s*:\s*/gim, "");
  s = s.replace(/\bGAMEPLAY\s+INTERACTION\s*#?\d*\s*:\s*/gi, "");
  s = s.replace(/\(\s*Hệ\s+thống\s+thông\s+báo\s*:[^)]*\b(?:Prop|CG|BG|MAP)_[A-Z0-9_]+[^)]*\)/giu, "");
  s = s.replace(/\(\s*(?:Prop|CG|BG|MAP)_[A-Z0-9_]+(?:\s*,\s*(?:Prop|CG|BG|MAP)_[A-Z0-9_]+)*\s*\)/gi, "");
  s = s.replace(/\b(?:Prop|CG|BG|MAP)_[A-Z0-9_]{3,}\b/g, "");
  s = s.replace(/\s*\(\s*(?:Flag\s*:|set_flag)[^)]*\)/gi, "");
  s = s.replace(/\s*(?:->|→)\s*\[[^\]]*\](?:\s*,?\s*Flag\s*:\s*[A-Z0-9_]+\s*=\s*(?:true|false)\.?)?/gi, "");
  s = s.replace(/\s*,?\s*\bFlag\s*:\s*[A-Z0-9_]+\s*=\s*(?:true|false)\.?/gi, "");
  s = s.replace(/\s*,?\s*\b[A-Z][A-Z0-9_]{3,}\s*=\s*(?:true|false)\b\.?/gi, "");
  s = s.replace(/\*+/g, "");

  s = s.replace(/\s{2,}/g, " ").trim();
  return { text: s, stageCue, sfxId };
}

function cleanChoiceDisplayText(raw) {
  if (typeof raw !== "string") return raw;
  let s = raw;
  // Strip bracketed coin/choice headers while preserving narrative bracketed speech if any
  s = s.replace(
    /^\s*\[\s*(?:LỰA\s+CHỌN\s+COIN[^\]]*|HIGH-VALUE\s+COIN[^\]]*|COIN\s+CHOICE[^\]]*|\d+\s*COINS?[^\]]*|MIỄN\s+PHÍ[^\]]*|FREE[^\]]*)\]\s*[-:]?\s*/giu,
    "",
  );
  s = s.replace(PURE_TAG_RE, "");
  // Strip parenthetical stat/flag/prop/requirement formulas at end or inline
  s = s.replace(
    /\s*\((?:[^)]*\b(?:Flag\s*:|set_flag|Prop_|CG_|BG_|MAP_|Yêu\s+cầu\s+[A-Za-z_]+|Affection_|Trust_|Respect_|Suspicion_|Court_Power|Truth_Progress|[A-Za-z]+_[A-Za-z0-9_]+\s*[+-=><])[^)]*)\)/giu,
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
  s = s.replace(/^[-\u2013\u2014:\s]+/, "").replace(/\s{2,}/g, " ").trim();
  return s || raw.replaceAll("_", " ").trim();
}

function cleanDeltaUnderscores(s) {
  if (typeof s !== "string" || !s.includes("_")) return s;
  return s.replace(/(\([+-][^)]+\))/g, (grp) => grp.replace(/_/g, " "));
}

function normalizeChoiceEffects(c, meta, extraStatLabels) {
  const sd = c.statDeltas;
  if (!sd || typeof sd !== "object" || Array.isArray(sd)) return c;
  let nextRel = c.relDeltas && typeof c.relDeltas === "object" ? { ...c.relDeltas } : {};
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
    if (!extraStatLabels[k]) {
      extraStatLabels[k] = VI_STAT_LABELS[k] || k.replaceAll("_", " ");
    }
  }

  return relMutated ? { ...c, relDeltas: nextRel } : c;
}

function resolveSceneBgOverride(sc, chNum, meta, bgEntries) {
  if (!bgEntries || bgEntries.length < 4) return null;
  const firstBgId = bgEntries[0][0];
  const nodes = sc.nodes || [];
  if (!nodes.length) return null;
  const allStuckOnFirst = nodes.every((n) => !n.bgId || n.bgId === firstBgId);
  if (!allStuckOnFirst) return null;

  const sampleText = stripViAccents(
    `${sc.title || ""} ${nodes.slice(0, 5).map((n) => n.text || "").join(" ")}`,
  );
  let bestId = null;
  let bestScore = 0;
  for (const [bgId, info] of bgEntries) {
    const titleWords = stripViAccents(info?.title || "")
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3 && !["khach", "san", "bach", "tang", "phong", "hanh", "lang"].includes(w));
    let score = 0;
    for (const w of titleWords) {
      if (sampleText.includes(w)) score += w === "404" || w === "1938" ? 5 : 2;
    }
    const rawTitle = stripViAccents(info?.title || "");
    if (rawTitle.includes("404") && sampleText.includes("404")) score += 4;
    if (rawTitle.includes("thang may") && sampleText.includes("thang may")) score += 5;
    if (rawTitle.includes("le tan") && sampleText.includes("le tan")) score += 5;
    if (rawTitle.includes("sanh") && sampleText.includes("sanh")) score += 4;
    if (rawTitle.includes("san thuong") && sampleText.includes("san thuong")) score += 5;
    if (rawTitle.includes("guong") && sampleText.includes("guong")) score += 3;
    if (rawTitle.includes("tang 2") && sampleText.includes("tang 2")) score += 4;
    if (rawTitle.includes("tang 3") && sampleText.includes("tang 3")) score += 4;
    if (rawTitle.includes("tang 4") && sampleText.includes("tang 4")) score += 3;
    if (score > bestScore) {
      bestScore = score;
      bestId = bgId;
    }
  }
  if (bestId && bestScore >= 3) return bestId;
  // Deterministic progression across authored BGs so 36-chapter stories never stay locked on BG_01
  const idx = ((Math.max(1, chNum) - 1) + (sc.sceneIndex || 0)) % bgEntries.length;
  return bgEntries[idx][0];
}

function normalizeChapterIntoLocale(ch, localeMap, meta, extraStatLabels = {}, manifestAssets = null) {
  const chTitleKey = `ch${String(ch.chapter).padStart(2, "0")}.title`;
  localeMap[chTitleKey] = cleanW2TitleText(ch.title) || `Chương ${ch.chapter}`;
  const castList = meta?.cast || [];
  const castIdSet = new Set([...castList.map((c) => c.id), "mc", "player", "MC", "you", "partner"]);
  const statSlugSet = new Set([
    ...(meta?.statsSchema || []).map((s) => stripViAccents(s.id).replace(/[^a-z0-9]+/g, "_")),
    ...Object.keys(VI_STAT_LABELS).map((k) => k.toLowerCase()),
  ]);
  const diacriticIdx = buildChapterDiacriticIndex(ch);
  const bgEntries = Object.entries(meta?.assetsMeta?.bgs || {});
  const minCrossroadsCh = Math.max(2, (meta?.crossroadsChapter || meta?.totalChapters || 10) - 2);
  const castMatchers = castList
    .filter((c) => c?.id && typeof c.name === "string" && c.name.trim().length >= 3)
    .map((c) => ({ id: c.id, name: c.name.trim() }));

  const scenes = (ch.scenes || []).map((rawSc, scIdx) => {
    const sc = { ...rawSc, sceneIndex: scIdx };
    const scTitleKey = `${sc.sceneId}.title`;
    localeMap[scTitleKey] = cleanW2TitleText(sc.title || ch.title || "");
    const overrideBg = resolveSceneBgOverride(sc, ch.chapter, meta, bgEntries);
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

    const nodes = (sc.nodes || []).map((rawNd) => {
      let nd = rawNd;
      if (nd.crossroads && ch.chapter < minCrossroadsCh) {
        nd = { ...nd, crossroads: false };
      }
      if (effectiveDefaultBg && (!nd.bgId || (bgEntries.length <= 2 && nd.bgId === bgEntries[0]?.[0]) || overrideBg)) {
        nd = { ...nd, bgId: effectiveDefaultBg };
      }
      const spk = nd.speakerId;
      if (spk && MC_THOUGHT_SPEAKERS.has(spk)) {
        nd = { ...nd, type: "thought", speakerId: "mc" };
      } else if (spk && MC_DIALOGUE_SPEAKERS.has(spk)) {
        nd = { ...nd, type: nd.type === "narration" ? "dialogue" : nd.type, speakerId: "mc" };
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
          castList.push(dynNpc);
          castIdSet.add(spk);
          castMatchers.push({ id: spk, name: dispName });
          localeMap[`${spk}.role`] = "";
          const thumb = synthesizeW2CharacterUrl(meta, dynNpc, "neutral", true);
          for (const expr of ["neutral", "warm", "cold", "angry", "shocked", "vulnerable"]) {
            const aid = `${spk}_${expr}`;
            manifestAssets[aid] = {
              id: aid,
              type: "npc",
              src: synthesizeW2CharacterUrl(meta, dynNpc, expr, false),
              thumb,
            };
          }
        }
      }

      const textKey = nd.textKey || `${nd.nodeId}.txt`;
      const sanitized = sanitizeW2NodeText(nd.text, castList);
      let stageCue = nd.stageCue || sanitized.stageCue;
      let sfxId = nd.sfxId || sanitized.sfxId;
      const cleanText = sanitized.text;
      if (typeof cleanText === "string") localeMap[textKey] = cleanText || "...";
      if (!stageCue && nd.type === "narration" && !nd.speakerId && !nd.cgId && typeof cleanText === "string" && cleanText) {
        const hit = castMatchers.find((c) => cleanText.includes(c.name));
        if (hit) {
          stageCue = { actor: hit.id, expression: nd.spriteExpression || "neutral" };
        }
      }
      const choices = (nd.choices || []).map((rawChoice) => {
        const c = normalizeChoiceEffects(rawChoice, meta, extraStatLabels);
        const labelKey = c.labelKey || `${c.id}.lbl`;
        const cleanLabel = typeof c.label === "string" ? cleanChoiceDisplayText(c.label) : c.label;
        if (typeof cleanLabel === "string") localeMap[labelKey] = cleanLabel;
        const cleanBrief = typeof c.brief === "string" ? cleanChoiceDisplayText(c.brief) : c.brief;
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
      return {
        ...nd,
        ...(stageCue ? { stageCue } : {}),
        ...(sfxId ? { sfxId } : {}),
        textKey,
        choices,
        _pureStageCue: typeof nd.text === "string" && nd.text.trim().length > 0 && cleanText === "",
      };
    });
    return {
      ...sc,
      defaultBgId: effectiveDefaultBg || sc.defaultBgId,
      titleKey: scTitleKey,
      nodes,
    };
  });

  // Forward cues from pure stage-direction nodes (`[SFX_...]`, `[SPRITE_...]`, `[BG_...]`)
  // onto the next visible dialogue/narration node in the chapter and mark them skippable via
  // `conditions` while preserving every `nodeId` in the graph for 100% save compatibility.
  const allNodes = scenes.flatMap((sc) => sc.nodes);
  let pendingCue = null;
  let pendingSfx = null;
  let pendingBg = null;
  let pendingCg = null;
  let pendingFlags = {};
  let pendingStats = {};
  for (let i = 0; i < allNodes.length; i++) {
    const n = allNodes[i];
    const hasLaterVisible = allNodes.slice(i + 1).some((m) => !m._pureStageCue);
    const canSkip =
      n._pureStageCue &&
      hasLaterVisible &&
      !(n.choices && n.choices.length) &&
      !n.gameplay &&
      !n.chapterEnd &&
      !n.nextNodeId;
    if (canSkip) {
      if (n.stageCue) pendingCue = n.stageCue;
      if (n.sfxId) pendingSfx = n.sfxId;
      if (n.bgId) pendingBg = n.bgId;
      if (n.cgId) pendingCg = n.cgId;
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
      if (pendingCue && !n.stageCue) n.stageCue = pendingCue;
      if (pendingSfx && !n.sfxId) n.sfxId = pendingSfx;
      if (pendingBg && !n.bgId) n.bgId = pendingBg;
      if (pendingCg && !n.cgId) n.cgId = pendingCg;
      if (Object.keys(pendingFlags).length) {
        n.setFlags = { ...pendingFlags, ...(n.setFlags && !Array.isArray(n.setFlags) ? n.setFlags : {}) };
      }
      if (Object.keys(pendingStats).length) {
        const merged = { ...(n.statDeltas || {}) };
        for (const [k, v] of Object.entries(pendingStats)) merged[k] = (merged[k] || 0) + v;
        n.statDeltas = merged;
      }
      pendingCue = pendingSfx = pendingBg = pendingCg = null;
      pendingFlags = {};
      pendingStats = {};
    }
    delete n._pureStageCue;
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
    localeMap[`${bgId}.name`] = info.title || bgId;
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
    const url = synthesizeW2BgUrl(meta, propId);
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

function rebuildGraphObject(state) {
  const { meta, chaptersByNum, cgIds, primaryMapId, extraStatLabels } = state;
  const chapters = [...chaptersByNum.keys()]
    .sort((a, b) => a - b)
    .map((k) => chaptersByNum.get(k));

  const statsSchema = meta.statsSchema?.length
    ? meta.statsSchema
    : [
        { id: "Court_Power", labelVi: "Quyền Lực", initial: 15 },
        { id: "Truth_Progress", labelVi: "Chân Tướng", initial: 0 },
      ];
  const statLabels = { ...VI_STAT_LABELS, ...(extraStatLabels || {}) };
  for (const st of statsSchema) statLabels[st.id] = String(st.labelVi || st.id).replaceAll("_", " ");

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
    chapters,
  };
  return state.graph;
}

export async function ensureW2PackForChapter(state, chapterNum, signal) {
  if (!chapterNum || state.chaptersByNum.has(chapterNum)) return state.graph;
  const packInfo = (state.meta.packs || []).find(
    (p) => chapterNum >= p.fromChapter && chapterNum <= p.toChapter,
  );
  if (!packInfo || state.loadedPacks.has(packInfo.file)) return state.graph;
  const packData = await fetchJson(`${state.meta.storyId}/${packInfo.file}`, signal);
  state.loadedPacks.add(packInfo.file);
  for (const ch of packData.chapters || []) {
    // Dynamically register any bgId / cgId not yet in manifest
    for (const sc of ch.scenes || []) {
      for (const nd of sc.nodes || []) {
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
    }
    state.chaptersByNum.set(
      ch.chapter,
      normalizeChapterIntoLocale(ch, state.localeMap, state.meta, state.extraStatLabels, state.manifest.assets),
    );
  }
  return rebuildGraphObject(state);
}

export async function loadW2StoryBundle(storyId, chapterNum = 1, signal) {
  let state = bundleCache.get(storyId);
  if (!state) {
    const meta = sanitizeW2MetaInPlace(await fetchJson(`${storyId}/meta.json`, signal));
    const localeMap = {};
    const { manifest, primaryMapId, cgIds } = buildVirtualManifest(meta, localeMap);
    state = {
      meta,
      localeMap,
      extraStatLabels: {},
      manifest,
      primaryMapId,
      cgIds,
      loadedPacks: new Set(),
      chaptersByNum: new Map(),
      graph: null,
    };
    bundleCache.set(storyId, state);
  }
  await ensureW2PackForChapter(state, chapterNum || 1, signal);
  // Also warm the final pack if the run is near the ending chapters
  const lastPack = state.meta.packs?.at(-1);
  if (lastPack && chapterNum >= (state.meta.crossroadsChapter || state.meta.totalChapters - 3)) {
    await ensureW2PackForChapter(state, lastPack.toChapter, signal);
  }
  if (!state.graph) rebuildGraphObject(state);
  return state;
}
