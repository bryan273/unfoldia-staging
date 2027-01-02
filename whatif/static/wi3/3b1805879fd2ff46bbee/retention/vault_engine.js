/**
 * What If? V3 - Spoiler-Safe Ending Vault, Favorite Cast Pinning,
 * Curated Story Collections & Factual Milestone Achievements Engine
 */

import { normalizeStoryEndingKey } from "./passport_engine.js";

export const MAX_FAVORITE_CAST = 12;

export const ACHIEVEMENT_DEFS = Object.freeze([
  {
    id: "first_fork",
    category: "exploration",
    locales: {
      vi: { title: "Ngã Rẽ Đầu Tiên", desc: "Hoàn thành ít nhất 1 quyết định trong What If?." },
      id: { title: "Persimpangan Pertama", desc: "Selesaikan minimal 1 keputusan di What If?." },
      en: { title: "First Fork", desc: "Make at least 1 recorded decision in What If?." },
      zh: { title: "初次分岔", desc: "在 What If? 中做出至少 1 次真实抉择。" },
    },
    check: ({ passport }) => (passport?.metrics?.decisionsMade || 0) >= 1,
  },
  {
    id: "cross_world_traveler",
    category: "exploration",
    locales: {
      vi: { title: "Người Du Hành Hai Thế Giới", desc: "Trải nghiệm cả Mode 1 (Tình huống thực tế) và Mode 2 (Truyện tranh tương tác)." },
      id: { title: "Penjelajah Dua Dunia", desc: "Jelajahi Mode 1 (Simulasi Nyata) dan Mode 2 (Komik Interaktif)." },
      en: { title: "Cross-World Traveler", desc: "Explore both a Mode 1 real-life simulation and a Mode 2 comic story." },
      zh: { title: "双界旅人", desc: "同时体验 Mode 1 现实推演与 Mode 2 互动漫画剧场。" },
    },
    check: ({ passport }) =>
      (passport?.breakdown?.mode1?.casesExplored || 0) >= 1 &&
      (passport?.breakdown?.mode2?.storiesExplored || 0) >= 1,
  },
  {
    id: "five_endings",
    category: "vault",
    locales: {
      vi: { title: "Nhà Sưu Tầm 5 Kết Cục", desc: "Mở khóa 5 kết cục khác nhau trong Kho Kết Cục." },
      id: { title: "Kolektor 5 Akhir Cerita", desc: "Buka 5 akhir cerita berbeda di Brankas Akhir." },
      en: { title: "Five Endings Collector", desc: "Unlock 5 distinct endings across the Ending Vault." },
      zh: { title: "五重结局收藏家", desc: "在结局宝库中解锁 5 个不同结局。" },
    },
    check: ({ passport }) => (passport?.metrics?.endingsDiscovered || 0) >= 5,
  },
  {
    id: "parallel_comparator",
    category: "reflection",
    locales: {
      vi: { title: "Soi Chiếu Đời Song Song", desc: "So sánh ít nhất 2 nhánh đời song song khác nhau." },
      id: { title: "Pembanding Hidup Paralel", desc: "Bandingkan minimal 2 cabang kehidupan paralel." },
      en: { title: "Parallel Comparator", desc: "Compare at least 2 parallel life branches." },
      zh: { title: "平行人生对照者", desc: "对比至少 2 条平行人生分支。" },
    },
    check: ({ passport }) => (passport?.metrics?.parallelLivesCompared || 0) >= 2,
  },
  {
    id: "daily_thinker_7",
    category: "daily",
    locales: {
      vi: { title: "Nhịp Điệu 7 Ngày", desc: "Đạt chuỗi 7 ngày liên tiếp trong Daily What If?." },
      id: { title: "Ritme 7 Hari", desc: "Capai rentetan 7 hari di Daily What If?." },
      en: { title: "7-Day Daily Thinker", desc: "Reach a 7-day streak in Daily What If?." },
      zh: { title: "七日思辨者", desc: "在每日一问中达成 7 天连续记录。" },
    },
    check: ({ dailyState }) => Math.max(Number(dailyState?.currentStreak || 0), Number(dailyState?.bestStreak || 0)) >= 7,
  },
  {
    id: "cast_curator",
    category: "cast",
    locales: {
      vi: { title: "Ghim Dàn Nhân Vật Yêu Thích", desc: "Ghim ít nhất 3 nhân vật nổi bật vào hồ sơ của bạn." },
      id: { title: "Kurator Tokoh Favorit", desc: "Sematkan minimal 3 tokoh pilihan ke profilmu." },
      en: { title: "Cast Curator", desc: "Pin at least 3 Featured Cast characters to your profile." },
      zh: { title: "角色收藏官", desc: "在个人档案中收藏至少 3 位精选角色。" },
    },
    check: ({ favoriteCastKeys }) => Array.isArray(favoriteCastKeys) && favoriteCastKeys.length >= 3,
  },
]);

/**
 * Normalize any incoming ending key alias (e.g. `story03:ending:1`, `m2:story03:1`, `m2:story03:end_1`)
 * into canonical vault key format.
 */
export function normalizeVaultEndingKey(rawKey) {
  const s = String(rawKey || "").trim();
  if (!s) return null;
  if (s.startsWith("m2:")) {
    const parts = s.split(":");
    if (parts.length >= 3) {
      return normalizeStoryEndingKey(parts[1], parts.slice(2).join(":"));
    }
    return s;
  }
  const s03Match = s.match(/^story03:(?:ending:)?(.+)$/i);
  if (s03Match) {
    return normalizeStoryEndingKey("story03", s03Match[1]);
  }
  return s;
}

/**
 * Project an Ending Vault entry in strict spoiler-safe mode.
 * Undiscovered endings NEVER expose their real title, badge, or CG artwork URL;
 * they return a silhouette state + spoiler-free unlock hint.
 */
export function projectEndingEntry(entry, unlockedEndingKeysSet, storyMeta = null) {
  const unlocked = unlockedEndingKeysSet.has(entry.endingKey);
  const comicReady = Boolean(storyMeta?.comicReady);
  const storyTitle = storyMeta?.title || null;
  if (!unlocked) {
    return {
      endingKey: entry.endingKey,
      storyId: entry.storyId,
      storyCode: entry.storyCode,
      storyTitle,
      comicReady,
      genre: entry.genre,
      endingId: entry.endingId,
      chapter: entry.chapter,
      unlocked: false,
      displayTitle: "Undiscovered Ending",
      displayBadge: "LOCKED ROUTE",
      hint: entry.spoilerFreeHint,
      artUrl: null,
      silhouette: true,
    };
  }
  return {
    endingKey: entry.endingKey,
    storyId: entry.storyId,
    storyCode: entry.storyCode,
    storyTitle,
    comicReady,
    genre: entry.genre,
    endingId: entry.endingId,
    chapter: entry.chapter,
    unlocked: true,
    displayTitle: entry.title,
    displayBadge: entry.badge,
    hint: entry.spoilerFreeHint,
    artUrl: entry.artUrl,
    silhouette: false,
  };
}

/**
 * Build a spoiler-safe view of the full Ending Vault (all 459 W2 endings + 6 flagship + 34 W1 scenarios).
 * Supports `filters.comicReadyOnly` and `filters.allowedStoryIds` for staging honesty while keeping
 * full catalog totals transparent and queryable.
 */
export function buildEndingVaultView(vaultIndex, unlockedEndingKeys = [], unlockedW1CaseIds = [], filters = {}) {
  const unlockedSet = new Set();
  for (const k of Array.isArray(unlockedEndingKeys) ? unlockedEndingKeys : []) {
    const norm = normalizeVaultEndingKey(k);
    if (norm) unlockedSet.add(norm);
  }
  const w1Set = new Set(unlockedW1CaseIds);
  const genreFilter = filters.genre && filters.genre !== "all" ? String(filters.genre) : null;
  const storyFilter = filters.storyId && filters.storyId !== "all" ? String(filters.storyId) : null;
  const onlyUnlocked = Boolean(filters.onlyUnlocked);
  const comicReadyOnly = Boolean(filters.comicReadyOnly);
  const allowedStoryIds = filters.allowedStoryIds ? new Set(filters.allowedStoryIds) : null;

  const liveOverride = new Map();
  if (filters.liveComicReadyMap instanceof Map) {
    for (const [sid, val] of filters.liveComicReadyMap.entries()) {
      liveOverride.set(String(sid), Boolean(val));
    }
  } else if (filters.liveComicReadyMap && typeof filters.liveComicReadyMap === "object") {
    for (const [sid, val] of Object.entries(filters.liveComicReadyMap)) {
      liveOverride.set(String(sid), Boolean(val));
    }
  }
  if (Array.isArray(filters.liveW2Stories)) {
    for (const st of filters.liveW2Stories) {
      if (st && st.storyId && typeof st.comicReady === "boolean") {
        liveOverride.set(String(st.storyId), st.comicReady);
      }
    }
  }

  const storyMap = new Map();
  for (const s of vaultIndex?.stories || []) {
    if (s && s.storyId) {
      const hasLive = liveOverride.has(s.storyId);
      storyMap.set(
        s.storyId,
        hasLive ? { ...s, comicReady: liveOverride.get(s.storyId) } : s,
      );
    }
  }

  const allW2 = [...(vaultIndex?.flagshipEndings || []), ...(vaultIndex?.w2Endings || [])];
  const projectedW2 = allW2
    .map((e) => projectEndingEntry(e, unlockedSet, storyMap.get(e.storyId)))
    .filter((e) => (!genreFilter || e.genre === genreFilter) && (!storyFilter || e.storyId === storyFilter))
    .filter((e) => (!onlyUnlocked || e.unlocked))
    .filter((e) => {
      if (!comicReadyOnly) return true;
      if (allowedStoryIds) return allowedStoryIds.has(e.storyId);
      return e.comicReady === true;
    });

  const projectedW1 = (vaultIndex?.w1Scenarios || []).map((sc) => ({
    ...sc,
    deepLink: typeof sc.deepLink === "string" ? sc.deepLink.replace(/^#\/case\//, "#/scenario/") : `#/scenario/${sc.caseId}`,
    explored: w1Set.has(sc.caseId) || w1Set.has(sc.scenarioKey),
  }));

  const w2OnlyTotal = (vaultIndex?.w2Endings || []).length;
  const w2OnlyUnlocked = (vaultIndex?.w2Endings || []).filter((e) => unlockedSet.has(e.endingKey)).length;
  const flagshipTotal = (vaultIndex?.flagshipEndings || []).length;
  const flagshipUnlocked = (vaultIndex?.flagshipEndings || []).filter((e) => unlockedSet.has(e.endingKey)).length;
  const comicReadyStoriesCount = [...storyMap.values()].filter((s) => s.comicReady).length;

  return {
    summary: {
      w2EndingsTotal: w2OnlyTotal,
      w2EndingsUnlocked: w2OnlyUnlocked,
      flagshipEndingsTotal: flagshipTotal,
      flagshipEndingsUnlocked: flagshipUnlocked,
      w1ScenariosTotal: projectedW1.length,
      w1ScenariosExplored: projectedW1.filter((s) => s.explored).length,
      comicReadyStoriesCount,
      filteredEndingsCount: projectedW2.length,
    },
    endings: projectedW2,
    w1Scenarios: projectedW1,
  };
}

/**
 * Toggle pinning a Featured Cast character with deterministic cap (`MAX_FAVORITE_CAST`).
 */
export function toggleFavoriteCast(currentKeys = [], castKey, validCastKeysSet = null) {
  const key = String(castKey || "").trim();
  if (!key) return { keys: [...currentKeys], pinned: false, error: "invalid_key" };
  if (validCastKeysSet && !validCastKeysSet.has(key)) {
    return { keys: [...currentKeys], pinned: false, error: "unknown_cast_key" };
  }
  const unique = [...new Set(currentKeys)];
  if (unique.includes(key)) {
    return { keys: unique.filter((k) => k !== key), pinned: false, error: null };
  }
  if (unique.length >= MAX_FAVORITE_CAST) {
    return { keys: unique, pinned: false, error: "max_favorites_reached" };
  }
  return { keys: [...unique, key], pinned: true, error: null };
}

/**
 * Evaluate all factual milestone achievements.
 */
export function evaluateAchievements({ passport, dailyState, favoriteCastKeys = [] }, lang = "en") {
  const safeLang = ["vi", "id", "en", "zh"].includes(lang) ? lang : "en";
  return ACHIEVEMENT_DEFS.map((def) => {
    const unlocked = Boolean(def.check({ passport, dailyState, favoriteCastKeys }));
    const loc = def.locales[safeLang] || def.locales.en;
    return {
      id: def.id,
      category: def.category,
      title: loc.title,
      description: loc.desc,
      unlocked,
    };
  });
}
