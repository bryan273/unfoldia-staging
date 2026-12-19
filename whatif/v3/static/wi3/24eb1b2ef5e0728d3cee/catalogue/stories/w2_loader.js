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

function normalizeChapterIntoLocale(ch, localeMap, meta) {
  const chTitleKey = `ch${String(ch.chapter).padStart(2, "0")}.title`;
  localeMap[chTitleKey] = ch.title || `Chương ${ch.chapter}`;
  const castMatchers = (meta?.cast || [])
    .filter((c) => c?.id && typeof c.name === "string" && c.name.trim().length >= 3)
    .map((c) => ({ id: c.id, name: c.name.trim() }));
  const scenes = (ch.scenes || []).map((sc) => {
    const scTitleKey = `${sc.sceneId}.title`;
    localeMap[scTitleKey] = sc.title || ch.title || "";
    const nodes = (sc.nodes || []).map((nd) => {
      const textKey = nd.textKey || `${nd.nodeId}.txt`;
      if (typeof nd.text === "string") localeMap[textKey] = nd.text;
      let stageCue = nd.stageCue;
      if (!stageCue && nd.type === "narration" && !nd.speakerId && !nd.cgId && typeof nd.text === "string") {
        const hit = castMatchers.find((c) => nd.text.includes(c.name));
        if (hit) {
          stageCue = { actor: hit.id, expression: nd.spriteExpression || "neutral" };
        }
      }
      const choices = (nd.choices || []).map((c) => {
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
  const { meta, chaptersByNum, cgIds, primaryMapId } = state;
  const chapters = [...chaptersByNum.keys()]
    .sort((a, b) => a - b)
    .map((k) => chaptersByNum.get(k));

  const statsSchema = meta.statsSchema?.length
    ? meta.statsSchema
    : [
        { id: "Court_Power", labelVi: "Quyền Lực", initial: 15 },
        { id: "Truth_Progress", labelVi: "Chân Tướng", initial: 0 },
      ];
  const statLabels = {};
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
      normalizeChapterIntoLocale(ch, state.localeMap, state.meta),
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
