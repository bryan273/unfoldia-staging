/**
 * What If? V3 - Sunroom After Hours Retention UI
 * Renders:
 *  - Hub Showcase Strip (`mountHubRetentionStrip`) for `#/`
 *  - Full Retention Workspace (`mountRetentionPage`) for `#/daily`, `#/passport`, `#/vault`
 *
 * Guarantees:
 *  - Zero `localStorage` writes on cold read/render; survives throwing `localStorage` getter.
 *  - Partitioned per-owner keys (`wi3:daily:owner:<owner>`, `wi3:fav_cast:owner:<owner>`).
 *  - Strict spoiler-safety in Ending Vault: locked endings NEVER render `<img src>`.
 *  - Honest community tally below `MIN_TALLY_THRESHOLD = 20`.
 *  - Full 4-language (`vi`, `id`, `en`, `zh`) support with live `relang(nextLang)`.
 */

import {
  computeDecisionPassport,
  extractUnlockedEndingKeys,
  PRIVACY_MODES,
} from "./passport_engine.js";
import {
  createInitialDailyState,
  evaluateCommunityTally,
  getLocalIsoDate,
  MIN_TALLY_THRESHOLD,
  normalizeDailyDeepLink,
  selectDailyPack,
  submitDailyChoice,
} from "./daily_engine.js";
import { DAILY_PACKS_30 } from "./daily_packs_30_data.js";
import {
  buildEndingVaultView,
  evaluateAchievements,
  MAX_FAVORITE_CAST,
  toggleFavoriteCast,
} from "./vault_engine.js";
import { VAULT_INDEX } from "./vault_index_data.js";
import { getCachedW2Index, isStagingComicFiltered, loadW2Index } from "../catalogue/stories/w2_loader.js";

const CSS_MARKER = "data-wi3-retention-css";
const memoryDaily = new Map();
const memoryFavCast = new Map();
const GUEST_DAILY_PREFIX = "wi3:daily:owner:g:";
const GUEST_FAV_PREFIX = "wi3:fav_cast:owner:g:";
let lastRetentionOwner = null;

export function ensureRetentionStyles() {
  if (typeof document === "undefined") return;
  if (document.querySelector(`link[${CSS_MARKER}]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.setAttribute(CSS_MARKER, "1");
  link.href = new URL("./retention.css", import.meta.url).href;
  document.head.appendChild(link);
}

function safeStorage() {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function resolveOwner(ctx) {
  try {
    const snap = ctx?.identity?.snapshot?.();
    if (snap && snap.status === "verified" && typeof snap.owner === "string" && snap.owner.startsWith("u:")) {
      return snap.owner;
    }
  } catch {}
  try {
    const uaApi = typeof window !== "undefined" ? window.UnfoldiaAccountV2 : null;
    if (uaApi && typeof uaApi.getToken === "function" && uaApi.getToken()) {
      const u = uaApi.cachedUser?.() || uaApi.getUser?.() || uaApi.getCachedMe?.()?.user || ctx?.vm?.ua?.user;
      if (u && u.id) return `u:${u.id}`;
    }
  } catch {}
  if (ctx?.vm?.auth?.token && ctx?.vm?.auth?.user?.id) {
    return `u:${ctx.vm.auth.user.id}`;
  }
  if (ctx?.vm?.ua?.user?.id && ctx?.vm?.auth?.token) {
    return `u:${ctx.vm.ua.user.id}`;
  }
  try {
    const ls = safeStorage();
    const rawPe = ls?.getItem("pe-session");
    if (rawPe) {
      const parsed = JSON.parse(rawPe);
      const uid = parsed?.user?.id || parsed?.id;
      if (parsed?.token && uid) return `u:${uid}`;
    }
  } catch {}
  return "guest";
}

export function dailyStorageKey(owner) {
  return `wi3:daily:owner:${String(owner || "guest")}`;
}

export function favCastStorageKey(owner) {
  return `wi3:fav_cast:owner:${String(owner || "guest")}`;
}

function listStorageKeysWithPrefix(ls, prefix) {
  const keys = [];
  if (!ls) return keys;
  try {
    const len = typeof ls.length === "number" ? ls.length : 0;
    for (let i = 0; i < len; i += 1) {
      const k = typeof ls.key === "function" ? ls.key(i) : null;
      if (typeof k === "string" && k.startsWith(prefix)) keys.push(k);
    }
  } catch {}
  return keys;
}

function hasMeaningfulDailyState(st) {
  if (!st || typeof st !== "object") return false;
  if (Array.isArray(st.completedDates) && st.completedDates.length > 0) return true;
  if (st.choicesByDate && typeof st.choicesByDate === "object" && Object.keys(st.choicesByDate).length > 0) return true;
  if (Number(st.totalCoinsEarned || 0) > 0 || Number(st.currentStreak || 0) > 0) return true;
  return false;
}

export function mergeDailyStates(baseState, incomingState) {
  const base = hasMeaningfulDailyState(baseState) ? baseState : createInitialDailyState();
  const inc = hasMeaningfulDailyState(incomingState) ? incomingState : null;
  if (!inc) return structuredClone(base);

  const choicesByDate = {
    ...(inc.choicesByDate || {}),
    ...(base.choicesByDate || {}),
  };
  const completedDates = [
    ...new Set([
      ...(Array.isArray(base.completedDates) ? base.completedDates : []),
      ...(Array.isArray(inc.completedDates) ? inc.completedDates : []),
      ...Object.keys(choicesByDate),
    ]),
  ].sort();

  const claimedMilestones = [
    ...new Set([
      ...(Array.isArray(base.claimedMilestones) ? base.claimedMilestones : []),
      ...(Array.isArray(inc.claimedMilestones) ? inc.claimedMilestones : []),
    ]),
  ];

  const grantMap = new Map();
  for (const g of [...(base.walletGrants || []), ...(inc.walletGrants || [])]) {
    if (g && g.grantId && !grantMap.has(g.grantId)) grantMap.set(g.grantId, structuredClone(g));
  }
  const walletGrants = [...grantMap.values()];
  const coinsFromGrants = walletGrants.reduce((sum, g) => sum + Number(g.coins || 0), 0);
  const passesFromGrants = walletGrants.reduce((sum, g) => sum + Number(g.freePasses || 0), 0);

  const totalCoinsEarned = Math.max(
    Number(base.totalCoinsEarned || 0),
    Number(inc.totalCoinsEarned || 0),
    coinsFromGrants,
  );
  const totalFreePassesEarned = Math.max(
    Number(base.totalFreePassesEarned || 0),
    Number(inc.totalFreePassesEarned || 0),
    passesFromGrants,
  );

  const currentStreak = Math.max(
    Number(base.currentStreak || 0),
    Number(inc.currentStreak || 0),
    completedDates.length > 0 ? 1 : 0,
  );
  const bestStreak = Math.max(
    Number(base.bestStreak || 0),
    Number(inc.bestStreak || 0),
    currentStreak,
  );
  const lastCompletedDate = completedDates.length
    ? completedDates[completedDates.length - 1]
    : (base.lastCompletedDate || inc.lastCompletedDate || null);

  return {
    schemaVersion: base.schemaVersion || inc.schemaVersion || 1,
    currentStreak,
    bestStreak,
    graceTokens: Math.max(Number(base.graceTokens ?? 1), Number(inc.graceTokens ?? 1)),
    lastCompletedDate,
    completedDates,
    choicesByDate,
    claimedMilestones,
    walletGrants,
    totalCoinsEarned,
    totalFreePassesEarned,
  };
}

function collectGuestRetentionData() {
  let mergedDaily = createInitialDailyState();
  let hasDaily = false;
  const favSet = new Set();
  const ls = safeStorage();

  const dailyKeys = new Set([dailyStorageKey("guest")]);
  for (const k of memoryDaily.keys()) {
    if (k === dailyStorageKey("guest") || k.startsWith(GUEST_DAILY_PREFIX)) dailyKeys.add(k);
  }
  for (const k of listStorageKeysWithPrefix(ls, GUEST_DAILY_PREFIX)) dailyKeys.add(k);

  for (const k of dailyKeys) {
    let st = null;
    if (memoryDaily.has(k)) {
      st = memoryDaily.get(k);
    } else if (ls) {
      try {
        const raw = ls.getItem(k);
        if (raw) st = JSON.parse(raw);
      } catch {}
    }
    if (hasMeaningfulDailyState(st)) {
      mergedDaily = mergeDailyStates(mergedDaily, st);
      hasDaily = true;
    }
  }

  const favKeys = new Set([favCastStorageKey("guest")]);
  for (const k of memoryFavCast.keys()) {
    if (k === favCastStorageKey("guest") || k.startsWith(GUEST_FAV_PREFIX)) favKeys.add(k);
  }
  for (const k of listStorageKeysWithPrefix(ls, GUEST_FAV_PREFIX)) favKeys.add(k);

  for (const k of favKeys) {
    let list = null;
    if (memoryFavCast.has(k)) {
      list = memoryFavCast.get(k);
    } else if (ls) {
      try {
        const raw = ls.getItem(k);
        if (raw) list = JSON.parse(raw);
      } catch {}
    }
    if (Array.isArray(list)) {
      for (const item of list) {
        if (typeof item === "string") favSet.add(item);
      }
    }
  }

  return {
    hasDaily,
    dailyState: mergedDaily,
    favoriteCast: [...favSet],
  };
}

export function clearGuestRetentionData() {
  const ls = safeStorage();
  for (const k of [...memoryDaily.keys()]) {
    if (k === dailyStorageKey("guest") || k.startsWith(GUEST_DAILY_PREFIX)) {
      memoryDaily.delete(k);
    }
  }
  for (const k of [...memoryFavCast.keys()]) {
    if (k === favCastStorageKey("guest") || k.startsWith(GUEST_FAV_PREFIX)) {
      memoryFavCast.delete(k);
    }
  }
  if (ls) {
    try {
      const toRemove = [
        dailyStorageKey("guest"),
        favCastStorageKey("guest"),
        ...listStorageKeysWithPrefix(ls, GUEST_DAILY_PREFIX),
        ...listStorageKeysWithPrefix(ls, GUEST_FAV_PREFIX),
      ];
      for (const k of toRemove) {
        try { ls.removeItem?.(k); } catch {}
      }
    } catch {}
  }
}

export function syncRetentionOwner(ctx) {
  const nextOwner = resolveOwner(ctx);

  // Logout (verified account -> guest): wipe guest buffers/keys so next guest or Account B starts 100% clean
  if (lastRetentionOwner && lastRetentionOwner.startsWith("u:") && nextOwner === "guest") {
    clearGuestRetentionData();
  }

  // Verified user active: promote any unclaimed guest Daily / FavCast into u:<id> ONCE, then wipe guest keys
  if (nextOwner.startsWith("u:")) {
    const guestData = collectGuestRetentionData();
    if (guestData.hasDaily) {
      const existing = readDailyState(nextOwner);
      const promoted = mergeDailyStates(existing, guestData.dailyState);
      writeDailyState(nextOwner, promoted);
    }
    if (guestData.favoriteCast.length > 0) {
      const existingFav = readFavoriteCast(nextOwner);
      const mergedFav = [...new Set([...existingFav, ...guestData.favoriteCast])].slice(0, MAX_FAVORITE_CAST);
      writeFavoriteCast(nextOwner, mergedFav);
    }
    if (guestData.hasDaily || guestData.favoriteCast.length > 0) {
      clearGuestRetentionData();
    }
  }

  lastRetentionOwner = nextOwner;
  return nextOwner;
}

/**
 * Read Daily What If state without EVER writing to storage.
 */
export function readDailyState(owner = "guest") {
  const key = dailyStorageKey(owner);
  if (memoryDaily.has(key)) return structuredClone(memoryDaily.get(key));
  const ls = safeStorage();
  if (ls) {
    try {
      const raw = ls.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch {}
    // Read-only migration fallback for legacy wi3:daily:owner:g:* keys when reading canonical "guest"
    if (owner === "guest") {
      let legacyMerged = createInitialDailyState();
      let found = false;
      for (const lk of listStorageKeysWithPrefix(ls, GUEST_DAILY_PREFIX)) {
        try {
          const raw = ls.getItem(lk);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (hasMeaningfulDailyState(parsed)) {
              legacyMerged = mergeDailyStates(legacyMerged, parsed);
              found = true;
            }
          }
        } catch {}
      }
      if (found) return legacyMerged;
    }
  }
  return createInitialDailyState();
}

/**
 * Write Daily What If state ONLY on active user submission.
 */
export function writeDailyState(owner = "guest", state) {
  const key = dailyStorageKey(owner);
  memoryDaily.set(key, structuredClone(state));
  const ls = safeStorage();
  if (ls) {
    try {
      ls.setItem(key, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Read Favorite Cast keys without EVER writing to storage.
 */
export function readFavoriteCast(owner = "guest") {
  const key = favCastStorageKey(owner);
  if (memoryFavCast.has(key)) return [...memoryFavCast.get(key)];
  const ls = safeStorage();
  if (ls) {
    try {
      const raw = ls.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === "string");
      }
    } catch {}
    if (owner === "guest") {
      const merged = new Set();
      for (const lk of listStorageKeysWithPrefix(ls, GUEST_FAV_PREFIX)) {
        try {
          const raw = ls.getItem(lk);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              for (const x of parsed) if (typeof x === "string") merged.add(x);
            }
          }
        } catch {}
      }
      if (merged.size > 0) return [...merged].slice(0, MAX_FAVORITE_CAST);
    }
  }
  return [];
}

/**
 * Write Favorite Cast keys ONLY on active user pin/unpin.
 */
export function writeFavoriteCast(owner = "guest", keys = []) {
  const key = favCastStorageKey(owner);
  const clean = [...new Set(keys.filter((x) => typeof x === "string"))].slice(0, MAX_FAVORITE_CAST);
  memoryFavCast.set(key, clean);
  const ls = safeStorage();
  if (ls) {
    try {
      ls.setItem(key, JSON.stringify(clean));
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

const COPY = {
  vi: {
    eyebrow: "WHAT IF? · NHẬT KÝ HÀNH TRÌNH",
    heroTitle: "Hộ Chiếu Quyết Định & Kho Kết Cục",
    heroSub: "Câu hỏi 45 giây mỗi ngày, thống kê hành trình trung thực và kho kết cục chống tiết lộ nội dung.",
    tabDaily: "Daily What If?",
    tabPassport: "Hộ Chiếu Quyết Định",
    tabVault: "Kho Kết Cục & Nhân Vật",
    dailyBadge: "45 GIÂY MỖI NGÀY",
    dailySubtitle: "Một ngã rẽ ngắn mỗi ngày. Không ép chuỗi khắc nghiệt, luôn có Ngày ân hạn.",
    streak: "Chuỗi hiện tại",
    bestStreak: "Kỷ lục",
    graceDays: "Ngày ân hạn",
    coinsEarned: "Xu thưởng Daily",
    answeredToday: "Đã ghi nhận lựa chọn hôm nay",
    choosePrompt: "Chọn một hướng để ghi nhận suy ngẫm hôm nay:",
    reflectionLabel: "Câu hỏi soi chiếu",
    openFullStory: "Mở câu chuyện liên kết ->",
    openDailyTab: "Xem tất cả 30 ngày ->",
    openPassportTab: "Mở Hộ Chiếu ->",
    openVaultTab: "Mở Kho Kết Cục ->",
    dayPicker: "Chọn gói câu hỏi (30 ngày)",
    passportEyebrow: "THỐNG KÊ TRUNG THỰC",
    passportTitle: "Hộ Chiếu Quyết Định Của Bạn",
    passportHonesty: "Chỉ đếm dữ liệu thật từ hành trình của bạn. Không gán nhãn tính cách bịa đặt.",
    mLives: "Đời song song đã mở",
    mDecisions: "Quyết định đã chọn",
    mEndings: "Kết cục đã khám phá",
    mCompared: "Nhánh đã so sánh",
    mDaily: "Ngày Daily hoàn thành",
    privacyLocal: "Chế độ Khách nội bộ (Riêng tư trên máy)",
    privacyCloud: "Đồng bộ Đám mây (Tài khoản xác thực)",
    achievementsTitle: "Cột Mốc Hành Trình",
    achUnlocked: "Đã đạt",
    achLocked: "Đang mở",
    vaultEyebrow: "CHỐNG TIẾT LỘ NỘI DUNG",
    vaultTitle: "Kho Kết Cục & Dàn Nhân Vật",
    vaultSub: "Kết cục chưa mở luôn được che tên và hình ảnh để giữ trọn bất ngờ.",
    filterAllStories: "Tất cả truyện",
    filterComicReady: "Truyện đã có tranh",
    filterOnlyUnlocked: "Chỉ hiện đã mở",
    filterAllGenres: "Mọi thể loại",
    lockedTitle: "Kết cục chưa khám phá",
    lockedBadge: "NHÁNH ĐANG KHÓA",
    w1SectionTitle: "Tình huống thực tế (Mode 1)",
    w1Explored: "Đã trải nghiệm",
    w1Unexplored: "Chưa mở",
    collectionsTitle: "Bộ Sưu Tập Tuyển Chọn",
    castTitle: "Dàn Nhân Vật Nổi Bật",
    castPin: "Ghim",
    castPinned: "Đã ghim",
    castCapNote: "Tối đa {n}/{max} nhân vật đã ghim.",
    showMore: "Xem thêm kết cục",
    backHome: "<- Về Trang Chủ",
  },
  id: {
    eyebrow: "WHAT IF? · PASPOR PERJALANAN",
    heroTitle: "Paspor Keputusan & Brankas Akhir",
    heroSub: "Dilema 45 detik harian, statistik perjalanan jujur, dan brankas akhir cerita bebas spoiler.",
    tabDaily: "Daily What If?",
    tabPassport: "Paspor Keputusan",
    tabVault: "Brankas & Tokoh",
    dailyBadge: "45 DETIK HARIAN",
    dailySubtitle: "Satu persimpangan singkat tiap hari. Ada Hari Tenggang agar rentetan tetap sehat.",
    streak: "Rentetan",
    bestStreak: "Terbaik",
    graceDays: "Hari Tenggang",
    coinsEarned: "Koin Daily",
    answeredToday: "Pilihan hari ini sudah tercatat",
    choosePrompt: "Pilih satu arah untuk mencatat refleksi hari ini:",
    reflectionLabel: "Pertanyaan refleksi",
    openFullStory: "Buka cerita terkait ->",
    openDailyTab: "Lihat semua 30 hari ->",
    openPassportTab: "Buka Paspor ->",
    openVaultTab: "Buka Brankas ->",
    dayPicker: "Pilih paket harian (30 hari)",
    passportEyebrow: "STATISTIK JUJUR",
    passportTitle: "Paspor Keputusanmu",
    passportHonesty: "Hanya menghitung aktivitas nyata. Tanpa label kepribadian buatan.",
    mLives: "Hidup Alternatif",
    mDecisions: "Keputusan Dibuat",
    mEndings: "Akhir Terbuka",
    mCompared: "Cabang Dibandingkan",
    mDaily: "Refleksi Harian",
    privacyLocal: "Mode Tamu Lokal (Privat di perangkat)",
    privacyCloud: "Sinkronisasi Cloud (Akun terverifikasi)",
    achievementsTitle: "Pencapaian Perjalanan",
    achUnlocked: "Terbuka",
    achLocked: "Belum terbuka",
    vaultEyebrow: "BEBAS SPOILER",
    vaultTitle: "Brankas Akhir & Tokoh Pilihan",
    vaultSub: "Akhir yang belum terbuka selalu menyembunyikan judul dan gambar agar bebas spoiler.",
    filterAllStories: "Semua Cerita",
    filterComicReady: "Siap Komik",
    filterOnlyUnlocked: "Hanya Terbuka",
    filterAllGenres: "Semua Genre",
    lockedTitle: "Akhir Belum Terungkap",
    lockedBadge: "RUTE TERKUNCI",
    w1SectionTitle: "Simulasi Nyata (Mode 1)",
    w1Explored: "Sudah dijelajahi",
    w1Unexplored: "Belum dibuka",
    collectionsTitle: "Koleksi Kurasi",
    castTitle: "Tokoh Pilihan",
    castPin: "Sematkan",
    castPinned: "Disematkan",
    castCapNote: "{n}/{max} tokoh disematkan.",
    showMore: "Tampilkan lebih banyak",
    backHome: "<- Kembali ke Beranda",
  },
  en: {
    eyebrow: "WHAT IF? · JOURNEY ARCHIVE",
    heroTitle: "Decision Passport & Ending Vault",
    heroSub: "45-second Daily What If? dilemmas, factual cross-mode stats, and a spoiler-safe Ending Vault.",
    tabDaily: "Daily What If?",
    tabPassport: "Decision Passport",
    tabVault: "Ending Vault & Cast",
    dailyBadge: "45-SECOND DAILY",
    dailySubtitle: "One sharp crossroads a day. Non-punitive Grace Days keep your rhythm healthy.",
    streak: "Current Streak",
    bestStreak: "Best",
    graceDays: "Grace Days",
    coinsEarned: "Daily Coins",
    answeredToday: "Today's reflection recorded",
    choosePrompt: "Pick a branch to record today's reflection:",
    reflectionLabel: "Reflection prompt",
    openFullStory: "Play linked full story ->",
    openDailyTab: "Browse all 30 days ->",
    openPassportTab: "Open Passport ->",
    openVaultTab: "Open Ending Vault ->",
    dayPicker: "Browse 30-day pack archive",
    passportEyebrow: "FACTUAL STATS ONLY",
    passportTitle: "Your Decision Passport",
    passportHonesty: "Counts only real activity across Mode 1, Mode 2, and Daily. Zero fabricated archetypes.",
    mLives: "Alternate Lives Explored",
    mDecisions: "Decisions Made",
    mEndings: "Endings Discovered",
    mCompared: "Parallel Lives Compared",
    mDaily: "Daily Reflections",
    privacyLocal: "Local Guest Mode (On-device only)",
    privacyCloud: "Cloud Sync Active (Verified account)",
    achievementsTitle: "Journey Milestones",
    achUnlocked: "Unlocked",
    achLocked: "In progress",
    vaultEyebrow: "SPOILER-SAFE VAULT",
    vaultTitle: "Ending Vault & Featured Cast",
    vaultSub: "Locked endings stay veiled with zero artwork leaks until you earn them.",
    filterAllStories: "All Stories",
    filterComicReady: "Comic-Ready Stories",
    filterOnlyUnlocked: "Unlocked Only",
    filterAllGenres: "All Genres",
    lockedTitle: "Undiscovered Ending",
    lockedBadge: "LOCKED ROUTE",
    w1SectionTitle: "Real-Life Simulations (Mode 1)",
    w1Explored: "Explored",
    w1Unexplored: "Unexplored",
    collectionsTitle: "Curated Story Collections",
    castTitle: "Featured Cast",
    castPin: "Pin",
    castPinned: "Pinned",
    castCapNote: "{n}/{max} characters pinned.",
    showMore: "Show more endings",
    backHome: "<- Back to Hub",
  },
  zh: {
    eyebrow: "WHAT IF? · 抉择档案",
    heroTitle: "抉择护照与结局宝库",
    heroSub: "每日 45 秒微抉择、真实跨模式记录，以及严格防剧透的结局宝库。",
    tabDaily: "每日一问",
    tabPassport: "抉择护照",
    tabVault: "结局宝库与角色",
    dailyBadge: "每日 45 秒",
    dailySubtitle: "每天一个真实分岔口。自带宽限日，温和陪伴不焦虑。",
    streak: "当前连续",
    bestStreak: "最高纪录",
    graceDays: "宽限日",
    coinsEarned: "每日奖励币",
    answeredToday: "今日选择已记录",
    choosePrompt: "选择一个方向，记录今日思考：",
    reflectionLabel: "自我追问",
    openFullStory: "进入关联完整剧情 ->",
    openDailyTab: "浏览全部 30 天 ->",
    openPassportTab: "打开抉择护照 ->",
    openVaultTab: "打开结局宝库 ->",
    dayPicker: "切换 30 天题库",
    passportEyebrow: "真实数据记录",
    passportTitle: "你的抉择护照",
    passportHonesty: "仅统计你在 Mode 1、Mode 2 与每日一问中的真实足迹，绝不伪造人格标签。",
    mLives: "探索平行人生",
    mDecisions: "做出真实抉择",
    mEndings: "解锁结局数",
    mCompared: "对比平行分支",
    mDaily: "完成每日思辨",
    privacyLocal: "本地访客模式（仅存本机）",
    privacyCloud: "云端同步模式（已验证账号）",
    achievementsTitle: "旅程里程碑",
    achUnlocked: "已达成",
    achLocked: "进行中",
    vaultEyebrow: "严格防剧透",
    vaultTitle: "结局宝库与精选角色",
    vaultSub: "未解锁结局一律隐藏标题与画面，绝不提前剧透。",
    filterAllStories: "全部故事",
    filterComicReady: "已上线漫画故事",
    filterOnlyUnlocked: "仅看已解锁",
    filterAllGenres: "全部题材",
    lockedTitle: "未探索结局",
    lockedBadge: "未解锁路线",
    w1SectionTitle: "现实推演情境（Mode 1）",
    w1Explored: "已体验",
    w1Unexplored: "未开启",
    collectionsTitle: "精选主题合集",
    castTitle: "精选角色卡",
    castPin: "收藏",
    castPinned: "已收藏",
    castCapNote: "已收藏 {n}/{max} 位角色。",
    showMore: "查看更多结局",
    backHome: "<- 返回首页",
  },
};

function getCopy(lang) {
  const code = String(lang || "en").slice(0, 2);
  return COPY[code] || COPY.en;
}

function safeLangCode(lang) {
  const code = String(lang || "en").slice(0, 2);
  return ["vi", "id", "en", "zh"].includes(code) ? code : "en";
}

function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}

function computePrivacy(ctx) {
  const owner = resolveOwner(ctx);
  const verified = owner.startsWith("u:");
  return {
    mode: verified ? PRIVACY_MODES.CLOUD_SYNC : PRIVACY_MODES.LOCAL_GUEST,
    owner,
    verified,
    cloudOptIn: verified,
  };
}

function buildLivePassport(ctx, mode2Snap, dailyState) {
  return computeDecisionPassport({
    mode1Runs: ctx?.vm?.store?.runs || {},
    mode1ComparedPairs: [],
    mode2Store: mode2Snap || {},
    dailyState,
    privacy: computePrivacy(ctx),
  });
}

function renderTallyBox(tally, lang) {
  const box = el("div", null, "wi3-ret-tally");
  box.dataset.tallyStatus = tally.status;
  box.append(el("p", tally.message, "wi3-ret-muted"));
  if (tally.canShowPercentages && tally.percentages) {
    const row = el("div", `A: ${tally.percentages.a}% · B: ${tally.percentages.b}%`, "wi3-ret-badge");
    const track = el("div", null, "wi3-ret-bar-track");
    const fill = el("div", null, "wi3-ret-bar-fill");
    fill.style.width = `${tally.percentages.a}%`;
    track.append(fill);
    box.append(row, track);
  }
  return box;
}

/**
 * Mount the compact Sunroom After Hours Daily + Passport Showcase Strip on `#/`.
 * ZERO `localStorage` writes on mount/render!
 */
export function mountHubRetentionStrip(container, ctx, { snap = null } = {}) {
  ensureRetentionStyles();
  let currentLang = safeLangCode(ctx?.lang || ctx?.vm?.lang);
  let currentSnap = snap;
  let activeOwner = syncRetentionOwner(ctx);
  let dailyState = readDailyState(activeOwner);
  let destroyed = false;

  const today = getLocalIsoDate();
  const pack = selectDailyPack(DAILY_PACKS_30.packs, today);

  function refreshFromOwner() {
    if (destroyed) return;
    activeOwner = syncRetentionOwner(ctx);
    dailyState = readDailyState(activeOwner);
    render();
  }

  function render() {
    if (destroyed || !container || !container.isConnected) return;
    activeOwner = syncRetentionOwner(ctx);
    dailyState = readDailyState(activeOwner);
    const c = getCopy(currentLang);
    const loc = pack?.locales?.[currentLang] || pack?.locales?.en;
    const chosen = dailyState.choicesByDate?.[today] || null;
    const passport = buildLivePassport(ctx, currentSnap, dailyState);

    const wrap = el("div", null, "wi3-ret-strip");

    // Left: Daily What If? 45s interactive card
    const dailyCard = el("article", null, "wi3-ret-strip-panel is-daily");
    const dailyTop = el("div", null, "wi3-ret-row");
    dailyTop.append(
      el("span", c.dailyBadge, "wi3-ret-eyebrow"),
      el("span", `${c.streak}: ${dailyState.currentStreak}`, "wi3-ret-badge is-ochre"),
      el("span", `${c.graceDays}: ${dailyState.graceTokens}`, "wi3-ret-badge is-rose"),
    );
    dailyCard.append(dailyTop);

    if (pack && loc) {
      dailyCard.append(
        el("h3", loc.title),
        el("p", loc.hook, "wi3-ret-muted"),
      );
      const optGrid = el("div", null, "wi3-ret-options");
      for (const opt of loc.options || []) {
        const btn = el("button", null, "wi3-ret-option" + (chosen?.optionId === opt.id ? " is-selected" : ""));
        btn.type = "button";
        btn.dataset.dailyOption = opt.id;
        btn.append(el("strong", opt.label), el("span", opt.tradeOff));
        btn.onclick = () => {
          activeOwner = syncRetentionOwner(ctx);
          const current = readDailyState(activeOwner);
          const res = submitDailyChoice(current, {
            packId: pack.id,
            optionId: opt.id,
            dateStr: today,
          });
          dailyState = res.state;
          writeDailyState(activeOwner, dailyState);
          render();
        };
        optGrid.append(btn);
      }
      dailyCard.append(optGrid);

      if (chosen) {
        const tally = evaluateCommunityTally(
          { status: "pending_votes", votesA: chosen.optionId === "a" ? 1 : 0, votesB: chosen.optionId === "b" ? 1 : 0 },
          { threshold: MIN_TALLY_THRESHOLD, lang: currentLang },
        );
        dailyCard.append(renderTallyBox(tally, currentLang));
      }

      const actions = el("div", null, "wi3-ret-row");
      const link = el("a", c.openFullStory, "wi3-ret-btn is-primary");
      link.href = normalizeDailyDeepLink(pack.deepLink);
      const more = el("a", c.openDailyTab, "wi3-ret-btn is-subtle");
      more.href = "#/daily";
      actions.append(link, more);
      dailyCard.append(actions);
    }

    // Right: Decision Passport live factual counters
    const ppCard = el("article", null, "wi3-ret-strip-panel is-passport");
    ppCard.append(
      el("span", c.passportEyebrow, "wi3-ret-eyebrow"),
      el("h3", c.passportTitle),
      el("p", c.passportHonesty, "wi3-ret-muted"),
    );

    const grid = el("div", null, "wi3-ret-metrics");
    const metricItems = [
      [passport.metrics.alternateLivesExplored, c.mLives],
      [passport.metrics.decisionsMade, c.mDecisions],
      [passport.metrics.endingsDiscovered, c.mEndings],
      [passport.metrics.parallelLivesCompared, c.mCompared],
      [passport.breakdown.daily.completedDays, c.mDaily],
    ];
    for (const [val, label] of metricItems) {
      const box = el("div", null, "wi3-ret-metric");
      box.append(el("span", String(val), "wi3-ret-metric-val"), el("span", label, "wi3-ret-metric-label"));
      grid.append(box);
    }
    ppCard.append(grid);

    const ppActions = el("div", null, "wi3-ret-row");
    const openPp = el("a", c.openPassportTab, "wi3-ret-btn is-commit");
    openPp.href = "#/passport";
    const openVault = el("a", c.openVaultTab, "wi3-ret-btn");
    openVault.href = "#/vault";
    ppActions.append(openPp, openVault);
    ppCard.append(ppActions);

    wrap.append(dailyCard, ppCard);
    container.replaceChildren(wrap);
  }

  render();

  const unsubIdentity = typeof ctx?.identity?.subscribe === "function"
    ? ctx.identity.subscribe(() => refreshFromOwner())
    : null;
  const onAccountChange = () => refreshFromOwner();
  const onStorage = (e) => {
    if (!e || !e.key || e.key === "pe-session" || e.key === "unfoldia_session" || e.key.startsWith("wi3:daily:")) {
      refreshFromOwner();
    }
  };
  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("wi:account-change", onAccountChange);
    window.addEventListener("storage", onStorage);
  }

  return {
    update(nextSnap) {
      currentSnap = nextSnap;
      refreshFromOwner();
    },
    relang(nextLang) {
      currentLang = safeLangCode(nextLang);
      render();
    },
    dispose() {
      destroyed = true;
      try { unsubIdentity?.(); } catch {}
      if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
        window.removeEventListener("wi:account-change", onAccountChange);
        window.removeEventListener("storage", onStorage);
      }
    },
  };
}

/**
 * Mount the full Retention Workspace for `#/daily`, `#/passport`, `#/vault`.
 */
export async function mountRetentionPage(slot, { tab = "daily" } = {}, ctx = {}) {
  ensureRetentionStyles();
  let currentTab = ["daily", "passport", "vault"].includes(tab) ? tab : "daily";
  let currentLang = safeLangCode(ctx?.lang || ctx?.vm?.lang);
  let activeOwner = syncRetentionOwner(ctx);
  let dailyState = readDailyState(activeOwner);
  let favoriteCast = readFavoriteCast(activeOwner);
  let mode2Snap = null;
  let disposed = false;

  const today = getLocalIsoDate();
  let selectedPackId = selectDailyPack(DAILY_PACKS_30.packs, today)?.id || DAILY_PACKS_30.packs[0]?.id;

  // Vault filters (defaults to Comic-Ready Stories on staging, with 1-tap toggle to All Stories)
  let vaultComicReadyOnly = isStagingComicFiltered();
  let vaultGenre = "all";
  let vaultOnlyUnlocked = false;
  let vaultLimit = 36;
  let castLimit = 24;

  // Live w2_index comicReady overrides (automatically reflects future Pass 9 completions)
  const liveComicReadyMap = new Map();
  function applyLiveW2Index(idx) {
    let changed = false;
    for (const st of idx?.stories || []) {
      if (st && st.storyId && typeof st.comicReady === "boolean") {
        if (liveComicReadyMap.get(st.storyId) !== st.comicReady) {
          liveComicReadyMap.set(st.storyId, st.comicReady);
          changed = true;
        }
      }
    }
    return changed;
  }
  try {
    const cachedIdx = getCachedW2Index();
    if (cachedIdx) applyLiveW2Index(cachedIdx);
  } catch {}
  if (currentTab === "vault" && liveComicReadyMap.size === 0 && typeof loadW2Index === "function") {
    loadW2Index()
      .then((idx) => {
        if (!disposed && !ctx?.signal?.aborted && idx && applyLiveW2Index(idx)) {
          render();
        }
      })
      .catch(() => {});
  }

  if (ctx?.store?.peek) {
    try { mode2Snap = ctx.store.peek(); } catch {}
  }
  if (!mode2Snap && ctx?.store?.read) {
    try { mode2Snap = await ctx.store.read(); } catch {}
  }
  if (ctx?.signal?.aborted) return () => {};

  const validCastKeys = new Set((VAULT_INDEX.featuredCast || []).map((c) => c.castKey));

  function refreshFromOwner() {
    if (disposed || ctx?.signal?.aborted) return;
    activeOwner = syncRetentionOwner(ctx);
    dailyState = readDailyState(activeOwner);
    favoriteCast = readFavoriteCast(activeOwner);
    render();
  }

  function render() {
    if (disposed || ctx?.signal?.aborted) return;
    activeOwner = syncRetentionOwner(ctx);
    dailyState = readDailyState(activeOwner);
    favoriteCast = readFavoriteCast(activeOwner);
    const c = getCopy(currentLang);
    const passport = buildLivePassport(ctx, mode2Snap, dailyState);
    const unlockedEndings = extractUnlockedEndingKeys(mode2Snap);
    const unlockedW1 = passport.discoveredKeys.mode1CaseIds;

    const root = el("section", null, "wi3-ret-page");
    root.dataset.retTab = currentTab;

    // Header Hero
    const hero = el("header", null, "wi3-ret-hero");
    const heroCopy = el("div", null, "wi3-ret-hero-copy");
    heroCopy.append(
      el("span", c.eyebrow, "wi3-ret-eyebrow"),
      el("h1", c.heroTitle),
      el("p", c.heroSub),
    );
    const backBtn = el("a", c.backHome, "wi3-ret-btn");
    backBtn.href = "#/";
    hero.append(heroCopy, backBtn);

    // Tab Navigation
    const tabs = el("nav", null, "wi3-ret-tabs");
    tabs.setAttribute("role", "tablist");
    for (const [id, label, href] of [
      ["daily", c.tabDaily, "#/daily"],
      ["passport", c.tabPassport, "#/passport"],
      ["vault", c.tabVault, "#/vault"],
    ]) {
      const a = el("a", label, "wi3-ret-tab" + (currentTab === id ? " is-active" : ""));
      a.href = href;
      a.setAttribute("role", "tab");
      a.setAttribute("aria-selected", String(currentTab === id));
      tabs.append(a);
    }

    root.append(hero, tabs);

    if (currentTab === "daily") {
      renderDailyPanel(root, c);
    } else if (currentTab === "passport") {
      renderPassportPanel(root, c, passport);
    } else {
      renderVaultPanel(root, c, unlockedEndings, unlockedW1);
    }

    slot.replaceChildren(root);
  }

  function renderDailyPanel(root, c) {
    const pack = DAILY_PACKS_30.packs.find((p) => p.id === selectedPackId) || DAILY_PACKS_30.packs[0];
    const loc = pack.locales[currentLang] || pack.locales.en;
    const isTodayPack = selectDailyPack(DAILY_PACKS_30.packs, today)?.id === pack.id;
    const dateKey = isTodayPack ? today : `2027-01-${String(pack.dayIndex).padStart(2, "0")}`;
    const chosen = dailyState.choicesByDate?.[dateKey] || null;

    const card = el("section", null, "wi3-ret-card");
    const badges = el("div", null, "wi3-ret-row");
    badges.append(
      el("span", `${c.dailyBadge} · #${pack.dayIndex}/30`, "wi3-ret-eyebrow"),
      el("span", `${c.streak}: ${dailyState.currentStreak}`, "wi3-ret-badge is-ochre"),
      el("span", `${c.bestStreak}: ${dailyState.bestStreak}`, "wi3-ret-badge"),
      el("span", `${c.graceDays}: ${dailyState.graceTokens}`, "wi3-ret-badge is-rose"),
      el("span", `${c.coinsEarned}: ${dailyState.totalCoinsEarned}`, "wi3-ret-badge"),
    );

    card.append(
      badges,
      el("h2", loc.title),
      el("p", loc.hook, "wi3-ret-muted"),
      el("p", loc.dilemma),
    );

    const optGrid = el("div", null, "wi3-ret-options");
    for (const opt of loc.options || []) {
      const btn = el("button", null, "wi3-ret-option" + (chosen?.optionId === opt.id ? " is-selected" : ""));
      btn.type = "button";
      btn.dataset.dailyOption = opt.id;
      btn.append(el("strong", opt.label), el("span", opt.tradeOff));
      btn.onclick = () => {
        activeOwner = syncRetentionOwner(ctx);
        const current = readDailyState(activeOwner);
        const res = submitDailyChoice(current, {
          packId: pack.id,
          optionId: opt.id,
          dateStr: dateKey,
        });
        dailyState = res.state;
        writeDailyState(activeOwner, dailyState);
        render();
      };
      optGrid.append(btn);
    }
    card.append(optGrid);

    const refBox = el("div", null, "wi3-ret-card is-light");
    refBox.append(el("strong", c.reflectionLabel), el("p", loc.reflectionPrompt, "wi3-ret-muted"));
    card.append(refBox);

    if (chosen) {
      const tally = evaluateCommunityTally(
        { status: "pending_votes", votesA: chosen.optionId === "a" ? 1 : 0, votesB: chosen.optionId === "b" ? 1 : 0 },
        { threshold: MIN_TALLY_THRESHOLD, lang: currentLang },
      );
      card.append(renderTallyBox(tally, currentLang));
    }

    const foot = el("div", null, "wi3-ret-row");
    const cta = el("a", `${c.openFullStory}`, "wi3-ret-btn is-primary");
    cta.href = normalizeDailyDeepLink(pack.deepLink);
    const select = el("select", null, "wi3-ret-select");
    select.setAttribute("aria-label", c.dayPicker);
    for (const p of DAILY_PACKS_30.packs) {
      const pLoc = p.locales[currentLang] || p.locales.en;
      const optEl = new Option(`Day ${p.dayIndex}: ${pLoc.title}`, p.id, p.id === pack.id, p.id === pack.id);
      select.append(optEl);
    }
    select.onchange = () => {
      selectedPackId = select.value;
      render();
    };
    foot.append(cta, select);
    card.append(foot);
    root.append(card);
  }

  function renderPassportPanel(root, c, passport) {
    const card = el("section", null, "wi3-ret-card");
    const privacyText = passport.privacy.localOnly ? c.privacyLocal : c.privacyCloud;
    card.append(
      el("span", c.passportEyebrow, "wi3-ret-eyebrow"),
      el("h2", c.passportTitle),
      el("p", c.passportHonesty, "wi3-ret-muted"),
      el("span", privacyText, "wi3-ret-badge"),
    );

    const grid = el("div", null, "wi3-ret-metrics");
    for (const [val, label] of [
      [passport.metrics.alternateLivesExplored, c.mLives],
      [passport.metrics.decisionsMade, c.mDecisions],
      [passport.metrics.endingsDiscovered, c.mEndings],
      [passport.metrics.parallelLivesCompared, c.mCompared],
      [passport.breakdown.daily.completedDays, c.mDaily],
    ]) {
      const box = el("div", null, "wi3-ret-metric");
      box.append(el("span", String(val), "wi3-ret-metric-val"), el("span", label, "wi3-ret-metric-label"));
      grid.append(box);
    }
    card.append(grid);
    root.append(card);

    // Achievements
    const achCard = el("section", null, "wi3-ret-card is-light");
    achCard.append(el("h2", c.achievementsTitle));
    const achs = evaluateAchievements({ passport, dailyState, favoriteCastKeys: favoriteCast }, currentLang);
    const achGrid = el("div", null, "wi3-ret-ach-grid");
    for (const a of achs) {
      const item = el("article", null, "wi3-ret-ach-card" + (a.unlocked ? " is-unlocked" : ""));
      item.append(
        el("span", a.unlocked ? c.achUnlocked : c.achLocked, "wi3-ret-badge" + (a.unlocked ? " is-ochre" : "")),
        el("h3", a.title),
        el("p", a.description, "wi3-ret-muted"),
      );
      achGrid.append(item);
    }
    achCard.append(achGrid);
    root.append(achCard);
  }

  function renderVaultPanel(root, c, unlockedEndings, unlockedW1) {
    const view = buildEndingVaultView(VAULT_INDEX, unlockedEndings, unlockedW1, {
      genre: vaultGenre,
      onlyUnlocked: vaultOnlyUnlocked,
      comicReadyOnly: vaultComicReadyOnly,
      liveComicReadyMap: liveComicReadyMap.size > 0 ? liveComicReadyMap : null,
    });

    const card = el("section", null, "wi3-ret-card");
    const summaryRow = el("div", null, "wi3-ret-row");
    summaryRow.append(
      el("span", c.vaultEyebrow, "wi3-ret-eyebrow"),
      el("span", `W2: ${view.summary.w2EndingsUnlocked}/${view.summary.w2EndingsTotal}`, "wi3-ret-badge is-ochre"),
      el("span", `S03: ${view.summary.flagshipEndingsUnlocked}/${view.summary.flagshipEndingsTotal}`, "wi3-ret-badge is-rose"),
      el("span", `Mode 1: ${view.summary.w1ScenariosExplored}/${view.summary.w1ScenariosTotal}`, "wi3-ret-badge"),
    );

    card.append(summaryRow, el("h2", c.vaultTitle), el("p", c.vaultSub, "wi3-ret-muted"));

    // Filter controls (Staging honesty: All Stories vs Comic-Ready Stories)
    const controls = el("div", null, "wi3-ret-row");
    const allBtn = el("button", `${c.filterAllStories} (${VAULT_INDEX.stories.length})`, "wi3-ret-btn");
    allBtn.type = "button";
    allBtn.setAttribute("aria-pressed", String(!vaultComicReadyOnly));
    allBtn.onclick = () => { vaultComicReadyOnly = false; vaultLimit = 36; render(); };

    const comicBtn = el("button", `${c.filterComicReady} (${view.summary.comicReadyStoriesCount})`, "wi3-ret-btn");
    comicBtn.type = "button";
    comicBtn.setAttribute("aria-pressed", String(vaultComicReadyOnly));
    comicBtn.onclick = () => { vaultComicReadyOnly = true; vaultLimit = 36; render(); };

    const unlBtn = el("button", c.filterOnlyUnlocked, "wi3-ret-btn");
    unlBtn.type = "button";
    unlBtn.setAttribute("aria-pressed", String(vaultOnlyUnlocked));
    unlBtn.onclick = () => { vaultOnlyUnlocked = !vaultOnlyUnlocked; render(); };

    const genres = ["all", ...new Set((VAULT_INDEX.stories || []).map((s) => s.genre).filter(Boolean))];
    const gSelect = el("select", null, "wi3-ret-select");
    gSelect.setAttribute("aria-label", c.filterAllGenres);
    for (const g of genres) {
      gSelect.append(new Option(g === "all" ? c.filterAllGenres : g, g, g === vaultGenre, g === vaultGenre));
    }
    gSelect.onchange = () => { vaultGenre = gSelect.value; vaultLimit = 36; render(); };

    controls.append(allBtn, comicBtn, unlBtn, gSelect);
    card.append(controls);

    // Spoiler-safe endings grid (ZERO locked <img src>!)
    const grid = el("div", null, "wi3-ret-vault-grid");
    const slice = view.endings.slice(0, vaultLimit);
    for (const e of slice) {
      const item = el("article", null, "wi3-ret-vault-card" + (e.unlocked ? "" : " is-locked"));
      item.dataset.endingKey = e.endingKey;
      const art = el("div", null, "wi3-ret-vault-art");
      if (e.unlocked && e.artUrl) {
        const img = document.createElement("img");
        img.src = e.artUrl;
        img.alt = e.displayTitle;
        img.loading = "lazy";
        img.decoding = "async";
        art.append(img);
      } else {
        art.textContent = `${e.storyCode} · ${c.lockedBadge}`;
      }
      const body = el("div", null, "wi3-ret-vault-body");
      body.append(
        el("span", `${e.storyCode} · Ch.${e.chapter}`, "wi3-ret-badge"),
        el("h3", e.unlocked ? e.displayTitle : c.lockedTitle),
        el("p", e.hint, "wi3-ret-muted"),
      );
      item.append(art, body);
      grid.append(item);
    }
    card.append(grid);

    if (view.endings.length > vaultLimit) {
      const moreBtn = el("button", `${c.showMore} (${view.endings.length - vaultLimit})`, "wi3-ret-btn is-subtle");
      moreBtn.type = "button";
      moreBtn.onclick = () => { vaultLimit += 48; render(); };
      card.append(moreBtn);
    }
    root.append(card);

    // Curated Story Collections
    const colCard = el("section", null, "wi3-ret-card is-light");
    colCard.append(el("h2", c.collectionsTitle));
    const colGrid = el("div", null, "wi3-ret-ach-grid");
    for (const col of VAULT_INDEX.curatedCollections || []) {
      const item = el("article", null, "wi3-ret-ach-card");
      item.append(
        el("h3", col.title?.[currentLang] || col.title?.en || col.id),
        el("p", col.description?.[currentLang] || col.description?.en || "", "wi3-ret-muted"),
      );
      const links = el("div", null, "wi3-ret-row");
      for (const it of (col.items || []).slice(0, 3)) {
        const a = el("a", it.id, "wi3-ret-badge");
        a.href = it.mode === "mode1" ? `#/scenario/${it.id}` : `#/dreamlife/story/${it.id}`;
        links.append(a);
      }
      item.append(links);
      colGrid.append(item);
    }
    colCard.append(colGrid);
    root.append(colCard);

    // Featured Cast Pinning
    const castCard = el("section", null, "wi3-ret-card");
    castCard.append(
      el("h2", c.castTitle),
      el("p", c.castCapNote.replace("{n}", String(favoriteCast.length)).replace("{max}", String(MAX_FAVORITE_CAST)), "wi3-ret-muted"),
    );
    const comicStorySet = new Set(
      (VAULT_INDEX.stories || [])
        .filter((s) => (liveComicReadyMap.has(s.storyId) ? liveComicReadyMap.get(s.storyId) : s.comicReady))
        .map((s) => s.storyId),
    );
    const castSource = vaultComicReadyOnly
      ? (VAULT_INDEX.featuredCast || []).filter((ch) => comicStorySet.has(ch.storyId))
      : (VAULT_INDEX.featuredCast || []);
    const castGrid = el("div", null, "wi3-ret-cast-grid");
    for (const ch of castSource.slice(0, castLimit)) {
      const isPinned = favoriteCast.includes(ch.castKey);
      const item = el("article", null, "wi3-ret-cast-card" + (isPinned ? " is-pinned" : ""));
      const thumb = el("div", null, "wi3-ret-cast-thumb");
      if (ch.thumbUrl || ch.portraitUrl) {
        const img = document.createElement("img");
        img.src = ch.thumbUrl || ch.portraitUrl;
        img.alt = ch.name;
        img.loading = "lazy";
        img.decoding = "async";
        img.onerror = () => {
          img.remove();
          thumb.textContent = ch.name.slice(0, 2).toUpperCase();
        };
        thumb.append(img);
      } else {
        thumb.textContent = ch.name.slice(0, 2).toUpperCase();
      }
      const pinBtn = el("button", isPinned ? c.castPinned : c.castPin, "wi3-ret-btn" + (isPinned ? " is-primary" : ""));
      pinBtn.type = "button";
      pinBtn.setAttribute("aria-pressed", String(isPinned));
      pinBtn.onclick = () => {
        activeOwner = syncRetentionOwner(ctx);
        const currentFav = readFavoriteCast(activeOwner);
        const res = toggleFavoriteCast(currentFav, ch.castKey, validCastKeys);
        if (!res.error) {
          favoriteCast = res.keys;
          writeFavoriteCast(activeOwner, favoriteCast);
          render();
        }
      };
      item.append(thumb, el("strong", ch.name), el("span", `${ch.storyCode} · ${ch.title || ch.role || ""}`, "wi3-ret-muted"), pinBtn);
      castGrid.append(item);
    }
    castCard.append(castGrid);
    root.append(castCard);
  }

  render();

  const unsubIdentity = typeof ctx?.identity?.subscribe === "function"
    ? ctx.identity.subscribe(() => refreshFromOwner())
    : null;
  const onAccountChange = () => refreshFromOwner();
  const onStorage = (e) => {
    if (
      !e || !e.key || e.key === "pe-session" || e.key === "unfoldia_session" ||
      e.key.startsWith("wi3:daily:") || e.key.startsWith("wi3:fav_cast:")
    ) {
      refreshFromOwner();
    }
  };
  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("wi:account-change", onAccountChange);
    window.addEventListener("storage", onStorage);
  }

  const dispose = () => {
    disposed = true;
    try { unsubIdentity?.(); } catch {}
    if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
      window.removeEventListener("wi:account-change", onAccountChange);
      window.removeEventListener("storage", onStorage);
    }
  };
  dispose.relang = (nextLang) => {
    currentLang = safeLangCode(nextLang);
    render();
  };
  return dispose;
}
