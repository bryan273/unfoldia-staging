/**
 * What If? V3 - Daily What If? (30-90 Second Micro-Dilemma Engine)
 *
 * Features:
 *  - Deterministic daily pack selection by local calendar date (`YYYY-MM-DD`)
 *  - Route normalization: ensures Mode 1 links use `#/scenario/<id>` (never `#/case/<id>`)
 *  - Honest Community Tally schema: NEVER fakes percentages before real votes reach
 *    `MIN_TALLY_THRESHOLD`. Explicitly returns `pending_votes` / `unseeded` state.
 *  - Healthy, non-punitive Streak & Reward math:
 *      - Automatic Grace Days (earn 1 grace token per 5 completed days, max 2)
 *      - Missing 1 day consumes a grace token instead of harshly zeroing the streak
 *      - Capped, idempotent Coin & Free Chapter Pass rewards (double-submit safe)
 */

export const DAILY_SCHEMA_VERSION = 1;
export const MIN_TALLY_THRESHOLD = 20;
export const MAX_GRACE_TOKENS = 2;
export const DAYS_PER_GRACE_TOKEN = 5;

export const STREAK_MILESTONES = Object.freeze([
  { id: "day_1", days: 1, coins: 2, freePasses: 0 },
  { id: "day_3", days: 3, coins: 5, freePasses: 0 },
  { id: "day_7", days: 7, coins: 10, freePasses: 1 },
  { id: "day_14", days: 14, coins: 15, freePasses: 1 },
  { id: "day_30", days: 30, coins: 25, freePasses: 2 },
]);

export const TALLY_COPY = Object.freeze({
  pending: {
    vi: "Đang gom phiếu thật từ cộng đồng ({n}/{min}). Lựa chọn của bạn đã được ghi nhận!",
    id: "Mengumpulkan suara nyata komunitas ({n}/{min}). Pilihanmu sudah tercatat!",
    en: "Gathering real community votes ({n}/{min}). Your choice has been recorded!",
    zh: "正在收集真实玩家投票（{n}/{min}）。你的选择已记录！",
  },
  unseeded: {
    vi: "Chưa có thống kê cộng đồng cho câu hỏi hôm nay. Lựa chọn của bạn là một trong những phiếu đầu tiên.",
    id: "Belum ada statistik komunitas untuk dilema hari ini. Pilihanmu termasuk suara pertama.",
    en: "Community tally is not seeded yet for today's dilemma. Your choice is among the first recorded.",
    zh: "今日议题尚未开启统计，你的选择是首批真实记录之一。",
  },
  ready: {
    vi: "Dựa trên {n} lựa chọn thật từ người chơi.",
    id: "Berdasarkan {n} pilihan nyata dari pemain.",
    en: "Based on {n} real player choices.",
    zh: "基于 {n} 位玩家的真实选择。",
  },
});

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Normalize Mode 1 deep-link routes from legacy `#/case/<id>` to V3 `#/scenario/<id>`.
 */
export function normalizeDailyDeepLink(deepLink) {
  const raw = String(deepLink || "").trim();
  if (!raw) return "#/";
  return raw.replace(/^#\/case\//, "#/scenario/");
}

/**
 * Return local calendar date string `YYYY-MM-DD`.
 */
export function getLocalIsoDate(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Compute day difference between two YYYY-MM-DD dates in UTC (calendar-day safe).
 */
export function diffCalendarDays(earlierDateStr, laterDateStr) {
  if (!ISO_DATE_RE.test(String(earlierDateStr || "")) || !ISO_DATE_RE.test(String(laterDateStr || ""))) {
    return null;
  }
  const [y1, m1, d1] = earlierDateStr.split("-").map(Number);
  const [y2, m2, d2] = laterDateStr.split("-").map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

/**
 * Deterministic daily pack picker for a YYYY-MM-DD calendar date.
 */
export function selectDailyPack(packs, dateStr = "2027-01-02") {
  if (!Array.isArray(packs) || packs.length === 0) return null;
  const epochDiff = diffCalendarDays("2027-01-01", dateStr);
  const idx = epochDiff === null ? 0 : ((epochDiff % packs.length) + packs.length) % packs.length;
  const pack = packs[idx];
  if (!pack || typeof pack !== "object") return pack;
  if (typeof pack.deepLink === "string" && pack.deepLink.startsWith("#/case/")) {
    return { ...pack, deepLink: normalizeDailyDeepLink(pack.deepLink) };
  }
  return pack;
}

/**
 * Create a clean initial Daily What If player state.
 */
export function createInitialDailyState() {
  return {
    schemaVersion: DAILY_SCHEMA_VERSION,
    currentStreak: 0,
    bestStreak: 0,
    graceTokens: 1, // Start new players with 1 healthy grace day
    lastCompletedDate: null,
    completedDates: [],
    choicesByDate: {}, // { [dateStr]: { packId, optionId, decidedAt } }
    claimedMilestones: [],
    walletGrants: [], // Idempotent ledger: [{ grantId, dateStr, reason, coins, freePasses }]
    totalCoinsEarned: 0,
    totalFreePassesEarned: 0,
  };
}

/**
 * Evaluate honest community tally.
 * NEVER fabricates percentages when `totalVotes < threshold` or `seeded === false`.
 */
export function evaluateCommunityTally(rawTally, { threshold = MIN_TALLY_THRESHOLD, lang = "en" } = {}) {
  const safeLang = ["vi", "id", "en", "zh"].includes(lang) ? lang : "en";
  if (!rawTally || typeof rawTally !== "object" || rawTally.status === "unseeded") {
    return {
      status: "unseeded",
      canShowPercentages: false,
      totalVotes: 0,
      threshold,
      remainingForReveal: threshold,
      percentages: null,
      message: TALLY_COPY.unseeded[safeLang],
    };
  }

  const votesA = Math.max(0, Math.floor(Number(rawTally.votesA || 0)));
  const votesB = Math.max(0, Math.floor(Number(rawTally.votesB || 0)));
  const totalVotes = votesA + votesB;

  if (totalVotes < threshold) {
    const msg = TALLY_COPY.pending[safeLang]
      .replace("{n}", String(totalVotes))
      .replace("{min}", String(threshold));
    return {
      status: "pending_votes",
      canShowPercentages: false,
      totalVotes,
      threshold,
      remainingForReveal: Math.max(0, threshold - totalVotes),
      percentages: null,
      message: msg,
    };
  }

  const pctA = Math.round((votesA / totalVotes) * 100);
  const pctB = 100 - pctA;
  return {
    status: "ready",
    canShowPercentages: true,
    totalVotes,
    threshold,
    remainingForReveal: 0,
    percentages: { a: pctA, b: pctB },
    message: TALLY_COPY.ready[safeLang].replace("{n}", String(totalVotes)),
  };
}

/**
 * Record a player's Daily What If choice for `dateStr` (`YYYY-MM-DD`).
 * Strictly idempotent for the same dateStr: re-submitting returns `alreadyCompleted: true`
 * and grants ZERO duplicate coins or streak increments.
 */
export function submitDailyChoice(prevState, { packId, optionId, dateStr, decidedAt = new Date().toISOString() }) {
  if (!ISO_DATE_RE.test(String(dateStr || ""))) {
    throw new Error("invalid_date_format");
  }
  if (!packId || !["a", "b"].includes(String(optionId))) {
    throw new Error("invalid_choice_payload");
  }

  const state = structuredClone(prevState || createInitialDailyState());
  state.completedDates = Array.isArray(state.completedDates) ? state.completedDates : [];
  state.choicesByDate = state.choicesByDate && typeof state.choicesByDate === "object" ? state.choicesByDate : {};
  state.claimedMilestones = Array.isArray(state.claimedMilestones) ? state.claimedMilestones : [];
  state.walletGrants = Array.isArray(state.walletGrants) ? state.walletGrants : [];

  // Idempotency guard: if this calendar date is already completed, do NOT double-credit or inflate streak.
  if (state.choicesByDate[dateStr] || state.completedDates.includes(dateStr)) {
    return {
      state,
      alreadyCompleted: true,
      graceUsed: false,
      newGrants: [],
    };
  }

  let graceUsed = false;
  if (!state.lastCompletedDate) {
    state.currentStreak = 1;
  } else {
    const gap = diffCalendarDays(state.lastCompletedDate, dateStr);
    if (gap <= 0) {
      // Backdated or out-of-order date: record completion without breaking active streak
      state.currentStreak = Math.max(1, state.currentStreak);
    } else if (gap === 1) {
      state.currentStreak += 1;
    } else if (gap === 2 && Number(state.graceTokens || 0) >= 1) {
      // Healthy non-punitive grace day: 1 missed day preserves streak!
      state.graceTokens -= 1;
      state.currentStreak += 1;
      graceUsed = true;
    } else {
      // Gentle reset to 1 (never negative, bestStreak always preserved)
      state.currentStreak = 1;
    }
  }

  state.bestStreak = Math.max(Number(state.bestStreak || 0), state.currentStreak);
  if (!state.lastCompletedDate || diffCalendarDays(state.lastCompletedDate, dateStr) > 0) {
    state.lastCompletedDate = dateStr;
  }
  state.completedDates.push(dateStr);
  state.completedDates.sort();
  state.choicesByDate[dateStr] = { packId, optionId, decidedAt };

  // Earn 1 grace token every DAYS_PER_GRACE_TOKEN completions (capped at MAX_GRACE_TOKENS)
  if (state.completedDates.length % DAYS_PER_GRACE_TOKEN === 0) {
    state.graceTokens = Math.min(MAX_GRACE_TOKENS, Number(state.graceTokens || 0) + 1);
  }

  // Evaluate capped, idempotent streak milestone rewards
  const newGrants = [];
  for (const ms of STREAK_MILESTONES) {
    if (state.currentStreak >= ms.days && !state.claimedMilestones.includes(ms.id)) {
      const grantId = `daily_ms:${ms.id}`;
      state.claimedMilestones.push(ms.id);
      const grant = {
        grantId,
        dateStr,
        reason: `daily_streak_${ms.days}`,
        coins: ms.coins,
        freePasses: ms.freePasses,
      };
      state.walletGrants.push(grant);
      state.totalCoinsEarned = Number(state.totalCoinsEarned || 0) + ms.coins;
      state.totalFreePassesEarned = Number(state.totalFreePassesEarned || 0) + ms.freePasses;
      newGrants.push(grant);
    }
  }

  return {
    state,
    alreadyCompleted: false,
    graceUsed,
    newGrants,
  };
}
