// Lazy per-story and per-pack loader for W2 Dreamlife full-campaign stories.
// Keeps startup payload tiny (~50 KB index) and loads 15-chapter packs on demand.
import {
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
  mi: ["멱", "mi", "mat"],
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
  if (NARRATION_STAGE_SPEAKERS.has(spk) || statSlugSet.has(spk)) return true;
  if (
    /^(ket_qua_lua_chon|ket_qua_nhanh|neu_chon|tong_ket_|xem_truoc_|thong_so_|cot_moc_|affection_|thien_cam_|niem_tin_|toi_|ban_|mc_lap_tuc_|khi_doan_tau_|khi_dong_ho_|tai_dung_hien_truong_|ben_trai_la_giong_|mot_tin_nhan_an_danh_|dien_thoai_tren_ban_|anh_mat_|doi_mat_)/.test(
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
    parts.length >= 5 &&
    /_(gat_dau|mim_cuoi|bat_cuoi|nhiu_may|lac_dau|nhuong_may|reo_len|vo_vai|cui_dau|het_vang|het_that_thanh|rung_dong|run_ray)_/.test(
      `_${spk}_`,
    )
  ) {
    return true;
  }
  return false;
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

function normalizeChapterIntoLocale(ch, localeMap, meta, extraStatLabels = {}) {
  const chTitleKey = `ch${String(ch.chapter).padStart(2, "0")}.title`;
  localeMap[chTitleKey] = ch.title || `Chương ${ch.chapter}`;
  const castList = meta?.cast || [];
  const castIdSet = new Set([...castList.map((c) => c.id), "mc", "player", "MC", "you", "partner"]);
  const statSlugSet = new Set([
    ...(meta?.statsSchema || []).map((s) => stripViAccents(s.id).replace(/[^a-z0-9]+/g, "_")),
    ...Object.keys(VI_STAT_LABELS).map((k) => k.toLowerCase()),
  ]);
  const diacriticIdx = buildChapterDiacriticIndex(ch);
  const castMatchers = castList
    .filter((c) => c?.id && typeof c.name === "string" && c.name.trim().length >= 3)
    .map((c) => ({ id: c.id, name: c.name.trim() }));

  const scenes = (ch.scenes || []).map((sc) => {
    const scTitleKey = `${sc.sceneId}.title`;
    localeMap[scTitleKey] = sc.title || ch.title || "";
    const nodes = (sc.nodes || []).map((rawNd) => {
      let nd = rawNd;
      const spk = nd.speakerId;
      if (spk && !castIdSet.has(spk)) {
        if (MC_THOUGHT_SPEAKERS.has(spk)) {
          nd = { ...nd, type: "thought", speakerId: "mc" };
        } else if (MC_DIALOGUE_SPEAKERS.has(spk)) {
          nd = { ...nd, type: nd.type === "narration" ? "dialogue" : nd.type, speakerId: "mc" };
        } else if (isNonCharacterStageSpeaker(spk, statSlugSet)) {
          nd = { ...nd, type: "narration", speakerId: null };
        } else {
          const nameKey = `${spk}.name`;
          if (!Object.hasOwn(localeMap, nameKey)) {
            localeMap[nameKey] = diacriticIdx.get(spk) || titleCaseWords(spk.replaceAll("_", " "));
          }
        }
      } else if (spk === "loi_dan") {
        nd = { ...nd, type: "narration", speakerId: null };
      }

      const textKey = nd.textKey || `${nd.nodeId}.txt`;
      if (typeof nd.text === "string") localeMap[textKey] = nd.text;
      let stageCue = nd.stageCue;
      if (!stageCue && nd.type === "narration" && !nd.speakerId && !nd.cgId && typeof nd.text === "string") {
        const hit = castMatchers.find((c) => nd.text.includes(c.name));
        if (hit) {
          stageCue = { actor: hit.id, expression: nd.spriteExpression || "neutral" };
        }
      }
      const choices = (nd.choices || []).map((rawChoice) => {
        const c = normalizeChoiceEffects(rawChoice, meta, extraStatLabels);
        const labelKey = c.labelKey || `${c.id}.lbl`;
        const cleanLabel = typeof c.label === "string" ? cleanDeltaUnderscores(c.label) : c.label;
        if (typeof cleanLabel === "string") localeMap[labelKey] = cleanLabel;
        const cleanBrief = typeof c.brief === "string" ? cleanDeltaUnderscores(c.brief) : c.brief;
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
        textKey,
        choices,
      };
    });
    return {
      ...sc,
      titleKey: scTitleKey,
      nodes,
    };
  });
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
      normalizeChapterIntoLocale(ch, state.localeMap, state.meta, state.extraStatLabels),
    );
  }
  return rebuildGraphObject(state);
}

export async function loadW2StoryBundle(storyId, chapterNum = 1, signal) {
  let state = bundleCache.get(storyId);
  if (!state) {
    const meta = await fetchJson(`${storyId}/meta.json`, signal);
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
