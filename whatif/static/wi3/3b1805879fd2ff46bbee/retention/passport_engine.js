/**
 * What If? V3 - Decision Passport & Unified Journey Collection Engine
 *
 * Reads cleanly from BOTH:
 *  - Mode 1 (`vm.store.runs` object map `{ [runId]: run }` or legacy array `[run]`)
 *  - Mode 2 (`wi3/episode/store.js` IndexedDB schema `{ runs[], active{}, unlocks[], s03: { runs{}, byStory{}, endings[], opened[], cgs[] } }`)
 *  - Daily What If state (`completedDates`, `choicesByDate`)
 *
 * Strict Honesty Contract:
 *  - Computes ONLY factual, verifiable counts and activity summaries.
 *  - ZERO fabricated pop-psychology archetypes, Myers-Briggs labels, or invented personality scores.
 *  - Supports local-only guest privacy mode (`local_guest`) and deterministic Cloud Sync (`cloud_sync`).
 */

export const PASSPORT_SCHEMA_VERSION = 1;

export const PRIVACY_MODES = Object.freeze({
  LOCAL_GUEST: "local_guest",
  CLOUD_SYNC: "cloud_sync",
});

/**
 * Canonicalize a Mode 2 ending identifier to match `vault_index_data.js` `endingKey`:
 *  - Flagship `story03` uses `"m2:story03:end_1"` .. `"m2:story03:end_6"`
 *  - W2 stories use `"m2:<storyId>:<endingId>"` (e.g. `"m2:w2_ct_03:1"`)
 */
export function normalizeStoryEndingKey(storyId, rawEndId) {
  const sid = String(storyId || "").trim();
  if (!sid || rawEndId == null) return null;
  let end = String(rawEndId).trim();
  if (!end) return null;

  // Strip already-prefixed forms if passed directly
  if (end.startsWith(`m2:${sid}:`)) {
    end = end.slice(`m2:${sid}:`.length);
  } else if (end.startsWith(`${sid}:ending:`)) {
    end = end.slice(`${sid}:ending:`.length);
  } else if (end.startsWith(`${sid}:`)) {
    end = end.slice(`${sid}:`.length);
  }

  if (sid === "story03") {
    const numMatch = end.match(/^(?:end_?|ending_?)?(\d+)$/i);
    if (numMatch) {
      return `m2:story03:end_${numMatch[1]}`;
    }
    return `m2:story03:${end}`;
  }

  return `m2:${sid}:${end}`;
}

/**
 * Normalize Mode 1 runs from either an object map `{ [runId]: run }` (current vm.store.runs)
 * or a legacy array `[run]`, filtering out null/invalid entries.
 */
export function normalizeMode1Runs(rawRuns) {
  if (!rawRuns) return [];
  const list = Array.isArray(rawRuns)
    ? rawRuns
    : typeof rawRuns === "object"
      ? Object.entries(rawRuns).map(([k, v]) => (v && typeof v === "object" ? { id: v.id || k, ...v } : null))
      : [];
  return list.filter((r) => r && typeof r === "object" && (r.id || r.runId) && (r.caseId || r.scenarioId));
}

/**
 * Normalize Mode 2 runs from `wi3/episode/store.js` snapshot:
 *  - `storeSnap.runs` (array of generic episode runs)
 *  - `storeSnap.s03.runs` (object map keyed by storyId for S03 & W2 campaigns)
 *  - `storeSnap.s03.endings` (root array for flagship `story03` endings 1..6)
 *  - `storeSnap.s03.byStory` (per-W2-story `{ opened, cgs, endings }`)
 */
export function normalizeMode2State(storeSnap) {
  const snap = storeSnap && typeof storeSnap === "object" ? storeSnap : {};
  const genericRuns = Array.isArray(snap.runs) ? snap.runs.filter((r) => r && typeof r === "object") : [];
  const s03 = snap.s03 && typeof snap.s03 === "object" ? snap.s03 : {};
  const s03RunsMap = s03.runs && typeof s03.runs === "object" ? s03.runs : {};
  const s03Runs = Object.entries(s03RunsMap)
    .filter(([, r]) => r && typeof r === "object")
    .map(([sid, r]) => ({ storyId: r.storyId || sid, ...r }));
  const byStory = s03.byStory && typeof s03.byStory === "object" ? s03.byStory : {};
  const rootEndings = Array.isArray(s03.endings) ? s03.endings : [];
  const rootCgs = Array.isArray(s03.cgs) ? s03.cgs : [];
  const rootOpened = Array.isArray(s03.opened) ? s03.opened : [];
  const events = Array.isArray(snap.events) ? snap.events : [];
  const unlocks = Array.isArray(snap.unlocks) ? snap.unlocks : [];
  return { genericRuns, s03Runs, byStory, rootEndings, rootCgs, rootOpened, events, unlocks };
}

/**
 * Extract all unlocked Mode 2 ending keys (canonical `m2:<storyId>:<endingId>`,
 * including flagship `story03` root `s03.endings` -> `m2:story03:end_<n>`,
 * `s03.byStory[sid].endings`, `genericRuns[].endingId`, and completed `s03.runs[sid]`
 * with `endingId` or `flags.ENDING`).
 */
export function extractUnlockedEndingKeys(mode2Store) {
  const m2 = normalizeMode2State(mode2Store);
  const keys = new Set();

  const addKey = (storyId, rawEndId) => {
    const k = normalizeStoryEndingKey(storyId, rawEndId);
    if (k) keys.add(k);
  };

  // 1. Flagship story03 root endings (`snap.s03.endings`)
  for (const endId of m2.rootEndings) {
    addKey("story03", endId);
  }

  // 2. Per-story W2 endings (`snap.s03.byStory[sid].endings`)
  for (const [sid, slot] of Object.entries(m2.byStory)) {
    if (!slot || typeof slot !== "object") continue;
    if (Array.isArray(slot.endings)) {
      for (const endId of slot.endings) {
        addKey(sid, endId);
      }
    }
  }

  // 3. Generic episode runs (`snap.runs`)
  for (const r of m2.genericRuns) {
    const sid = String(r.storyId || "").trim();
    if (!sid) continue;
    if (r.endingId != null) addKey(sid, r.endingId);
    if (r.status === "completed" && r.flags && r.flags.ENDING != null) {
      addKey(sid, r.flags.ENDING);
    }
  }

  // 4. Active / completed S03 & W2 runs (`snap.s03.runs[sid]`)
  for (const r of m2.s03Runs) {
    const sid = String(r.storyId || "story03").trim();
    if (r.endingId != null) addKey(sid, r.endingId);
    if (r.status === "completed" && r.flags && r.flags.ENDING != null) {
      addKey(sid, r.flags.ENDING);
    }
  }

  return [...keys].sort();
}

function countMode1Decisions(run) {
  if (Array.isArray(run.history) && run.history.length > 0) return run.history.length;
  if (Array.isArray(run.choices) && run.choices.length > 0) return run.choices.length;
  if (Array.isArray(run.steps) && run.steps.length > 0) return run.steps.length;
  if (Number.isFinite(Number(run.decisionCount)) && Number(run.decisionCount) > 0) {
    return Math.floor(Number(run.decisionCount));
  }
  return 0;
}

function countMode2Decisions(run) {
  if (Array.isArray(run.decisions) && run.decisions.length > 0) return run.decisions.length;
  if (Array.isArray(run.s03History) && run.s03History.length > 0) {
    const choiceEntries = run.s03History.filter(
      (h) => h && (h.kind === "choice" || h.type === "choice" || h.choiceId || h.optionId),
    );
    return choiceEntries.length || run.s03History.length;
  }
  if (Array.isArray(run.choices) && run.choices.length > 0) return run.choices.length;
  if (Number.isFinite(Number(run.decisionsCount)) && Number(run.decisionsCount) > 0) {
    return Math.floor(Number(run.decisionsCount));
  }
  return 0;
}

function isMode1Ended(run) {
  return Boolean(
    run.status === "ended" ||
      run.status === "completed" ||
      run.ended === true ||
      run.endingId ||
      run.outcomeId ||
      run.receipt,
  );
}

/**
 * Compute the factual, unified Decision Passport across Mode 1, Mode 2, and Daily What If.
 *
 * @param {object} sources
 * @param {object|Array} [sources.mode1Runs] - `vm.store.runs` object map or array
 * @param {Array} [sources.mode1ComparedPairs] - explicit compare records `[{ caseId, runA, runB }]`
 * @param {object} [sources.mode2Store] - `wi3/episode/store.js` snapshot
 * @param {object} [sources.dailyState] - Daily What If state snapshot
 * @param {object} [sources.privacy] - `{ mode, owner, verified, cloudOptIn }`
 */
export function computeDecisionPassport({
  mode1Runs = {},
  mode1ComparedPairs = [],
  mode2Store = {},
  dailyState = {},
  privacy = {},
} = {}) {
  const m1Runs = normalizeMode1Runs(mode1Runs);
  const m2 = normalizeMode2State(mode2Store);

  // 1. Mode 1 factual metrics
  const mode1CaseIds = new Set();
  const mode1RunsByCase = new Map();
  let mode1Decisions = 0;
  const mode1Endings = new Set();
  const mode1Receipts = new Set();

  for (const run of m1Runs) {
    const cid = String(run.caseId || run.scenarioId);
    const rid = String(run.id || run.runId);
    mode1CaseIds.add(cid);
    if (!mode1RunsByCase.has(cid)) mode1RunsByCase.set(cid, new Set());
    mode1RunsByCase.get(cid).add(rid);
    mode1Decisions += countMode1Decisions(run);
    if (isMode1Ended(run)) {
      const endKey = `m1:${cid}:${run.endingId || run.outcomeId || run.roadId || rid}`;
      mode1Endings.add(endKey);
      mode1Receipts.add(`receipt:${cid}:${rid}`);
    }
  }

  // 2. Mode 2 factual metrics (including flagship story03 root slot)
  const mode2StoryIds = new Set();
  const mode2RunsByStory = new Map();
  let mode2Decisions = 0;
  const mode2Endings = new Set(extractUnlockedEndingKeys(mode2Store));
  const mode2Moments = new Set();

  for (const r of m2.genericRuns) {
    const sid = String(r.storyId || "");
    if (!sid) continue;
    mode2StoryIds.add(sid);
    if (!mode2RunsByStory.has(sid)) mode2RunsByStory.set(sid, new Set());
    mode2RunsByStory.get(sid).add(String(r.runId || sid));
    mode2Decisions += countMode2Decisions(r);
  }

  for (const r of m2.s03Runs) {
    const sid = String(r.storyId || "story03");
    mode2StoryIds.add(sid);
    if (!mode2RunsByStory.has(sid)) mode2RunsByStory.set(sid, new Set());
    mode2RunsByStory.get(sid).add(String(r.runId || `${sid}:active`));
    mode2Decisions += countMode2Decisions(r);
  }

  // Add event-level choices if generic runs had no embedded decisions array
  if (m2.events.length > 0) {
    const eventChoiceCount = m2.events.filter((e) => e && e.action === "choose").length;
    if (eventChoiceCount > mode2Decisions) {
      mode2Decisions = eventChoiceCount;
    }
  }

  // Collect activity and CG moments from `s03.byStory`
  for (const [sid, slot] of Object.entries(m2.byStory)) {
    if (!slot || typeof slot !== "object") continue;
    const hasActivity =
      (Array.isArray(slot.opened) && slot.opened.length > 0) ||
      (Array.isArray(slot.cgs) && slot.cgs.length > 0) ||
      (Array.isArray(slot.endings) && slot.endings.length > 0);
    if (hasActivity) mode2StoryIds.add(sid);

    if (Array.isArray(slot.cgs)) {
      for (const cgId of slot.cgs) {
        if (cgId != null && String(cgId).trim()) {
          mode2Moments.add(`cg:${sid}:${String(cgId).trim()}`);
        }
      }
    }
  }

  // Flagship story03 root slot (`s03.opened`, `s03.cgs`, `s03.endings`)
  if (m2.rootOpened.length > 0 || m2.rootCgs.length > 0 || m2.rootEndings.length > 0) {
    mode2StoryIds.add("story03");
  }
  for (const cgId of m2.rootCgs) {
    if (cgId != null && String(cgId).trim()) {
      mode2Moments.add(`cg:story03:${String(cgId).trim()}`);
    }
  }

  // Daily What If factual contributions
  const completedDailyDates = Array.isArray(dailyState?.completedDates)
    ? [...new Set(dailyState.completedDates.filter(Boolean))]
    : [];
  const dailyDecisions = completedDailyDates.length;

  // Parallel Lives Compared:
  // Explicit compare pairs + Mode 1 cases with >= 2 distinct runs + Mode 2 stories with >= 2 endings or runs
  const comparedKeys = new Set();
  for (const pair of Array.isArray(mode1ComparedPairs) ? mode1ComparedPairs : []) {
    if (pair && pair.caseId) {
      const a = String(pair.runA || "a");
      const b = String(pair.runB || "b");
      const ordered = [a, b].sort().join("|");
      comparedKeys.add(`pair:${pair.caseId}:${ordered}`);
    }
  }
  for (const [cid, runSet] of mode1RunsByCase.entries()) {
    if (runSet.size >= 2) comparedKeys.add(`m1_branch:${cid}`);
  }
  for (const sid of mode2StoryIds) {
    const runSet = mode2RunsByStory.get(sid);
    const storyEndingCount = [...mode2Endings].filter((k) => k.startsWith(`m2:${sid}:`)).length;
    if ((runSet && runSet.size >= 2) || storyEndingCount >= 2) {
      comparedKeys.add(`m2_branch:${sid}`);
    }
  }

  const alternateLivesExplored = mode1CaseIds.size + mode2StoryIds.size;
  const decisionsMade = mode1Decisions + mode2Decisions + dailyDecisions;
  const endingsDiscovered = mode1Endings.size + mode2Endings.size;
  const parallelLivesCompared = comparedKeys.size;
  const unlockedMoments = mode2Moments.size + mode1Receipts.size;

  const owner = String(privacy.owner || "g:local");
  const isVerifiedAccount = Boolean(privacy.verified === true && owner.startsWith("u:"));
  const requestedCloud = privacy.mode === PRIVACY_MODES.CLOUD_SYNC || privacy.cloudOptIn === true;
  const effectivePrivacyMode =
    requestedCloud && isVerifiedAccount ? PRIVACY_MODES.CLOUD_SYNC : PRIVACY_MODES.LOCAL_GUEST;

  return {
    schemaVersion: PASSPORT_SCHEMA_VERSION,
    metrics: {
      alternateLivesExplored,
      decisionsMade,
      endingsDiscovered,
      parallelLivesCompared,
      unlockedMoments,
    },
    breakdown: {
      mode1: {
        casesExplored: mode1CaseIds.size,
        totalRuns: m1Runs.length,
        decisions: mode1Decisions,
        endings: mode1Endings.size,
        receipts: mode1Receipts.size,
      },
      mode2: {
        storiesExplored: mode2StoryIds.size,
        totalRuns: m2.genericRuns.length + m2.s03Runs.length,
        decisions: mode2Decisions,
        endings: mode2Endings.size,
        cgsUnlocked: mode2Moments.size,
      },
      daily: {
        completedDays: dailyDecisions,
        currentStreak: Number(dailyState?.currentStreak || 0),
        bestStreak: Number(dailyState?.bestStreak || 0),
      },
    },
    discoveredKeys: {
      mode1CaseIds: [...mode1CaseIds].sort(),
      mode2StoryIds: [...mode2StoryIds].sort(),
      endings: [...mode1Endings, ...mode2Endings].sort(),
      moments: [...mode2Moments, ...mode1Receipts].sort(),
    },
    privacy: {
      mode: effectivePrivacyMode,
      owner,
      localOnly: effectivePrivacyMode === PRIVACY_MODES.LOCAL_GUEST,
      cloudSyncEligible: isVerifiedAccount,
      containsPii: false,
      fabricatedArchetypes: false,
    },
  };
}

/**
 * Create a Cloud Sync compatible envelope for the Decision Passport + Retention state
 * matching `wi3/episode/store.js` revision/cursor conventions.
 */
export function createPassportSyncEnvelope(passport, { revision = 1, updatedAt = new Date().toISOString() } = {}) {
  const rev = Math.max(1, Math.floor(Number(revision) || 1));
  return {
    schemaVersion: PASSPORT_SCHEMA_VERSION,
    owner: passport?.privacy?.owner || "g:local",
    privacyMode: passport?.privacy?.mode || PRIVACY_MODES.LOCAL_GUEST,
    revision: rev,
    cursor: rev,
    updatedAt,
    metrics: structuredClone(passport.metrics),
    discoveredKeys: structuredClone(passport.discoveredKeys),
  };
}

/**
 * Deterministically merge local and remote Decision Passport envelopes without losing
 * any discovered endings, unlocked moments, or explored stories from either device.
 */
export function mergePassportEnvelopes(localEnv, remoteEnv) {
  if (!remoteEnv || typeof remoteEnv !== "object") return structuredClone(localEnv);
  if (!localEnv || typeof localEnv !== "object") return structuredClone(remoteEnv);
  if (localEnv.owner !== remoteEnv.owner) {
    throw new Error("passport_owner_mismatch");
  }
  const unionSorted = (a = [], b = []) => [...new Set([...a, ...b])].sort();
  const lKeys = localEnv.discoveredKeys || {};
  const rKeys = remoteEnv.discoveredKeys || {};
  const mergedKeys = {
    mode1CaseIds: unionSorted(lKeys.mode1CaseIds, rKeys.mode1CaseIds),
    mode2StoryIds: unionSorted(lKeys.mode2StoryIds, rKeys.mode2StoryIds),
    endings: unionSorted(lKeys.endings, rKeys.endings),
    moments: unionSorted(lKeys.moments, rKeys.moments),
  };
  const nextRev = Math.max(Number(localEnv.revision || 0), Number(remoteEnv.revision || 0)) + 1;
  return {
    schemaVersion: PASSPORT_SCHEMA_VERSION,
    owner: localEnv.owner,
    privacyMode:
      localEnv.privacyMode === PRIVACY_MODES.CLOUD_SYNC || remoteEnv.privacyMode === PRIVACY_MODES.CLOUD_SYNC
        ? PRIVACY_MODES.CLOUD_SYNC
        : PRIVACY_MODES.LOCAL_GUEST,
    revision: nextRev,
    cursor: Math.max(Number(localEnv.cursor || 0), Number(remoteEnv.cursor || 0), nextRev),
    updatedAt: new Date().toISOString(),
    metrics: {
      alternateLivesExplored: mergedKeys.mode1CaseIds.length + mergedKeys.mode2StoryIds.length,
      decisionsMade: Math.max(
        Number(localEnv.metrics?.decisionsMade || 0),
        Number(remoteEnv.metrics?.decisionsMade || 0),
      ),
      endingsDiscovered: mergedKeys.endings.length,
      parallelLivesCompared: Math.max(
        Number(localEnv.metrics?.parallelLivesCompared || 0),
        Number(remoteEnv.metrics?.parallelLivesCompared || 0),
      ),
      unlockedMoments: mergedKeys.moments.length,
    },
    discoveredKeys: mergedKeys,
  };
}
