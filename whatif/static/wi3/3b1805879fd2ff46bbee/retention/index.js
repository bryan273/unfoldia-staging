/**
 * What If? V3 - Retention Module Public Entry Point
 * Unifies Decision Passport, 30 Daily What If? Packs, and Spoiler-Safe Ending Vault.
 */

export {
  PASSPORT_SCHEMA_VERSION,
  PRIVACY_MODES,
  normalizeStoryEndingKey,
  normalizeMode1Runs,
  normalizeMode2State,
  extractUnlockedEndingKeys,
  computeDecisionPassport,
  createPassportSyncEnvelope,
  mergePassportEnvelopes,
} from "./passport_engine.js";

export {
  DAILY_SCHEMA_VERSION,
  MIN_TALLY_THRESHOLD,
  MAX_GRACE_TOKENS,
  DAYS_PER_GRACE_TOKEN,
  STREAK_MILESTONES,
  TALLY_COPY,
  normalizeDailyDeepLink,
  getLocalIsoDate,
  diffCalendarDays,
  selectDailyPack,
  createInitialDailyState,
  evaluateCommunityTally,
  submitDailyChoice,
} from "./daily_engine.js";

export { DAILY_PACKS_30, DAILY_PACKS } from "./daily_packs_30_data.js";

export {
  MAX_FAVORITE_CAST,
  ACHIEVEMENT_DEFS,
  normalizeVaultEndingKey,
  projectEndingEntry,
  buildEndingVaultView,
  toggleFavoriteCast,
  evaluateAchievements,
} from "./vault_engine.js";

export { VAULT_INDEX } from "./vault_index_data.js";

export {
  ensureRetentionStyles,
  resolveOwner,
  syncRetentionOwner,
  clearGuestRetentionData,
  mergeDailyStates,
  dailyStorageKey,
  favCastStorageKey,
  readDailyState,
  writeDailyState,
  readFavoriteCast,
  writeFavoriteCast,
  mountHubRetentionStrip,
  mountRetentionPage,
} from "./retention_ui.js";

import { mountRetentionPage } from "./retention_ui.js";

/**
 * Router entry point for `#/daily`, `#/passport`, `#/vault`.
 */
export async function mount(slot, routeInfo, ctx) {
  return mountRetentionPage(slot, routeInfo, ctx);
}
