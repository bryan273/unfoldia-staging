// V3 Module: static/wi3/shell/wi3_account_isolation_and_sync.js
// Purpose: Partition Mode 1 (Time Machine) local storage by identity owner,
// enforce one-time Guest -> Auth merge, guarantee Account A -> Logout -> Account B
// isolation on shared browsers, scrub logged-out bearer tokens from pe-accounts,
// and preserve cold-boot empty storage invariants for guest sessions.
// Byte-lock safe: hooks via static/wi3/boot.js without modifying static/game-v2.js.

export const LEGACY_W1_KEY = "wi5";
export const PARTITION_PREFIX = "wi5:owner:";
export const GUEST_OWNER_KEY = "guest";
export const PE_ACCOUNTS_KEY = "pe-accounts";

export function emptyW1Store(lang = null, owner = GUEST_OWNER_KEY) {
  return {
    owner,
    rev: 0,
    profiles: {},
    baseProfile: null,
    runs: {},
    custom: {},
    customPaths: {},
    contributions: [],
    lang,
    quests: {},
    savedIds: [],
  };
}

function cloneJson(value) {
  if (value === null || typeof value !== "object") return value;
  try {
    return structuredClone(value);
  } catch {
    return JSON.parse(JSON.stringify(value));
  }
}

export function normalizeOwnerId(rawOwner) {
  const s = String(rawOwner || "").trim();
  if (!s || s === "guest" || s.startsWith("g:")) return GUEST_OWNER_KEY;
  if (s.startsWith("u:")) return s;
  return `u:${s}`;
}

export function partitionStorageKey(rawOwner) {
  return `${PARTITION_PREFIX}${normalizeOwnerId(rawOwner)}`;
}

export function hasMeaningfulW1Data(store) {
  if (!store || typeof store !== "object") return false;
  const runsCount = store.runs && typeof store.runs === "object" ? Object.keys(store.runs).length : 0;
  const customCount = store.custom && typeof store.custom === "object" ? Object.keys(store.custom).length : 0;
  const cpCount = store.customPaths && typeof store.customPaths === "object" ? Object.keys(store.customPaths).length : 0;
  const ctCount = Array.isArray(store.contributions) ? store.contributions.length : 0;
  return runsCount + customCount + cpCount + ctCount > 0;
}

function stampStoreOwner(store, owner) {
  const norm = normalizeOwnerId(owner);
  const next = {
    ...emptyW1Store(store?.lang || null, norm),
    ...cloneJson(store || {}),
    owner: norm,
  };
  for (const r of Object.values(next.runs || {})) {
    if (r && typeof r === "object" && !r.owner) r.owner = norm;
  }
  for (const c of Object.values(next.custom || {})) {
    if (c && typeof c === "object" && !c.owner) c.owner = norm;
  }
  return next;
}

function defaultMergeW1(targetStore, incomingStore) {
  const out = cloneJson(targetStore);
  out.runs = { ...(incomingStore.runs || {}), ...(out.runs || {}) };
  for (const [id, r] of Object.entries(incomingStore.runs || {})) {
    const cur = out.runs[id];
    const curLen = Array.isArray(cur?.history) ? cur.history.length : 0;
    const incLen = Array.isArray(r?.history) ? r.history.length : 0;
    if (!cur || incLen > curLen || (r?.status === "ended" && cur?.status !== "ended")) {
      out.runs[id] = cloneJson(r);
    }
  }
  out.custom = { ...(incomingStore.custom || {}), ...(out.custom || {}) };
  out.customPaths = { ...(incomingStore.customPaths || {}), ...(out.customPaths || {}) };
  const seenCt = new Set((out.contributions || []).map((x) => x?.id).filter(Boolean));
  for (const ct of incomingStore.contributions || []) {
    if (ct?.id && !seenCt.has(ct.id)) {
      out.contributions.push(cloneJson(ct));
      seenCt.add(ct.id);
    }
  }
  out.profiles = { ...(incomingStore.profiles || {}), ...(out.profiles || {}) };
  if (!out.baseProfile && incomingStore.baseProfile) {
    out.baseProfile = cloneJson(incomingStore.baseProfile);
  }
  const saved = new Set([...(out.savedIds || []), ...(incomingStore.savedIds || [])]);
  out.savedIds = Array.from(saved);
  out.rev = Math.max(Number(out.rev || 0), Number(incomingStore.rev || 0)) + 1;
  return out;
}

function readJson(storage, key) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(storage, key, val) {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(val));
  } catch {
    // Storage quota or private browsing restriction.
  }
}

function removeKey(storage, key) {
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage removal errors.
  }
}

/**
 * Scrub a signed-out user or revoked token from localStorage["pe-accounts"]
 * so another user on a shared browser cannot 1-click switch back into Account A.
 */
export function scrubSignedOutAccountCache(storage, { userId = null, token = null, clearAll = false } = {}) {
  if (!storage) return [];
  if (clearAll) {
    removeKey(storage, PE_ACCOUNTS_KEY);
    return [];
  }
  const list = readJson(storage, PE_ACCOUNTS_KEY);
  if (!Array.isArray(list)) return [];
  const filtered = list.filter((entry) => {
    if (!entry || typeof entry !== "object") return false;
    if (userId && String(entry.id) === String(userId)) return false;
    if (token && entry.token === token) return false;
    // Never persist raw bearer tokens in shared-browser account hints.
    return false;
  });
  if (filtered.length) writeJson(storage, PE_ACCOUNTS_KEY, filtered);
  else removeKey(storage, PE_ACCOUNTS_KEY);
  return filtered;
}

/**
 * Stateful partition controller for Mode 1 (W1) saves across identity transitions:
 *  - Cold-boot invariant: when neither `wi5` nor `wi5:owner:<norm>` exists and
 *    `currentMemoryStore` has no meaningful W1 data, `bootstrap()` writes ZERO keys
 *    to `localStorage` so guest/practice isolation tests see an untouched storage.
 *  - Guest -> Verified Account A: merges guest saves into `wi5:owner:u:A` ONCE, then resets
 *    `wi5:owner:guest` so a subsequent Account B login on the same browser never inherits them.
 *  - Account A -> Logout -> Guest: flushes Account A to `wi5:owner:u:A`, resets active `wi5` and
 *    in-memory `vm.store` to clean `guest` partition, and scrubs `pe-accounts` bearer tokens.
 *  - Account A -> Switch -> Account B: flushes Account A to `wi5:owner:u:A` and loads ONLY
 *    `wi5:owner:u:B` (zero cross-account bleed of runs, profiles, or private #/own prompts).
 */
export function createW1PartitionManager({ storage, mergeFn = null } = {}) {
  let activeOwner = null;

  function mergeStores(targetStore, guestStore) {
    if (typeof mergeFn === "function") {
      const mergedCore = mergeFn(targetStore, guestStore);
      return {
        ...defaultMergeW1(targetStore, guestStore),
        ...mergedCore,
      };
    }
    return defaultMergeW1(targetStore, guestStore);
  }

  function loadPartition(owner, fallbackLang = "en") {
    const norm = normalizeOwnerId(owner);
    const key = partitionStorageKey(norm);
    const stored = readJson(storage, key);
    if (stored && typeof stored === "object") {
      return stampStoreOwner(stored, norm);
    }
    return emptyW1Store(fallbackLang, norm);
  }

  function saveActiveStore(currentStore) {
    const norm = activeOwner || normalizeOwnerId(currentStore?.owner);
    activeOwner = norm;
    const stamped = stampStoreOwner(currentStore, norm);
    writeJson(storage, partitionStorageKey(norm), stamped);
    writeJson(storage, LEGACY_W1_KEY, stamped);
    return stamped;
  }

  function bootstrap(initialOwner, currentMemoryStore = null) {
    const norm = normalizeOwnerId(initialOwner);
    const legacyStored = readJson(storage, LEGACY_W1_KEY);
    const existingPart = readJson(storage, partitionStorageKey(norm));

    // Cold-boot invariant: never write empty keys into localStorage when neither
    // legacy `wi5` nor owner partition exists and in-memory store is empty.
    if (!legacyStored && !existingPart && !hasMeaningfulW1Data(currentMemoryStore)) {
      activeOwner = norm;
      return emptyW1Store(currentMemoryStore?.lang || null, norm);
    }

    const legacy = legacyStored || currentMemoryStore;

    if (legacy && hasMeaningfulW1Data(legacy)) {
      const legacyOwner = legacy.owner ? normalizeOwnerId(legacy.owner) : null;
      if (!legacyOwner) {
        // Unowned pre-patch wi5 data belongs to the initial active owner on upgrade.
        const migrated = existingPart
          ? stampStoreOwner(mergeStores(existingPart, legacy), norm)
          : stampStoreOwner(legacy, norm);
        activeOwner = norm;
        writeJson(storage, partitionStorageKey(norm), migrated);
        writeJson(storage, LEGACY_W1_KEY, migrated);
        return migrated;
      }
      if (legacyOwner === norm) {
        const merged = existingPart
          ? stampStoreOwner(mergeStores(existingPart, legacy), norm)
          : stampStoreOwner(legacy, norm);
        activeOwner = norm;
        writeJson(storage, partitionStorageKey(norm), merged);
        writeJson(storage, LEGACY_W1_KEY, merged);
        return merged;
      }
      // Legacy slot belonged to a DIFFERENT owner: flush it safely into its own partition
      // and NEVER expose it to `norm`!
      const foreignPart = readJson(storage, partitionStorageKey(legacyOwner));
      const preservedForeign = foreignPart
        ? stampStoreOwner(mergeStores(foreignPart, legacy), legacyOwner)
        : stampStoreOwner(legacy, legacyOwner);
      writeJson(storage, partitionStorageKey(legacyOwner), preservedForeign);
    }

    activeOwner = norm;
    const clean = loadPartition(norm, legacy?.lang || "en");
    writeJson(storage, partitionStorageKey(norm), clean);
    writeJson(storage, LEGACY_W1_KEY, clean);
    return clean;
  }

  function transitionTo(nextOwner, liveMemoryStore = null, { mergeGuestOnLogin = true } = {}) {
    const prevOwner = activeOwner;
    const targetOwner = normalizeOwnerId(nextOwner);
    const preservedLang = liveMemoryStore?.lang || readJson(storage, LEGACY_W1_KEY)?.lang || "en";

    if (
      prevOwner === targetOwner &&
      !hasMeaningfulW1Data(liveMemoryStore) &&
      !readJson(storage, LEGACY_W1_KEY) &&
      !readJson(storage, partitionStorageKey(targetOwner))
    ) {
      return emptyW1Store(preservedLang, targetOwner);
    }

    // 1. Persist outgoing owner's live state into its own isolated partition ONLY
    //    if liveMemoryStore has no owner mismatch against prevOwner.
    if (prevOwner && liveMemoryStore && typeof liveMemoryStore === "object") {
      const storeOwner = liveMemoryStore.owner ? normalizeOwnerId(liveMemoryStore.owner) : prevOwner;
      if (storeOwner === prevOwner) {
        writeJson(storage, partitionStorageKey(prevOwner), stampStoreOwner(liveMemoryStore, prevOwner));
      }
    }

    // 2. Load target owner's isolated partition.
    let nextStore = loadPartition(targetOwner, preservedLang);
    nextStore.lang = preservedLang;

    // 3. One-time Guest -> Authenticated User promotion:
    //    Only triggers when transitioning FROM guest TO u:<id> and guest partition has data
    //    whose items have never been claimed by another authenticated user.
    if (
      mergeGuestOnLogin &&
      (!prevOwner || prevOwner === GUEST_OWNER_KEY) &&
      targetOwner !== GUEST_OWNER_KEY
    ) {
      const guestPart = loadPartition(GUEST_OWNER_KEY, preservedLang);
      const guestIsPure = !guestPart.owner || guestPart.owner === GUEST_OWNER_KEY;
      if (guestIsPure && hasMeaningfulW1Data(guestPart)) {
        nextStore = stampStoreOwner(mergeStores(nextStore, guestPart), targetOwner);
        // Wipe guest staging partition after claim so Account B on the same browser
        // can NEVER re-claim Guest/Account A progress!
        const emptyGuest = emptyW1Store(preservedLang, GUEST_OWNER_KEY);
        writeJson(storage, partitionStorageKey(GUEST_OWNER_KEY), emptyGuest);
      }
    }

    // 4. On Logout (u:<id> -> guest), scrub bearer tokens from pe-accounts cache.
    if (prevOwner && prevOwner.startsWith("u:") && targetOwner === GUEST_OWNER_KEY) {
      scrubSignedOutAccountCache(storage, { userId: prevOwner.slice(2) });
    }

    activeOwner = targetOwner;
    nextStore = stampStoreOwner(nextStore, targetOwner);
    writeJson(storage, partitionStorageKey(targetOwner), nextStore);
    writeJson(storage, LEGACY_W1_KEY, nextStore);
    return nextStore;
  }

  return Object.freeze({
    getActiveOwner: () => activeOwner,
    bootstrap,
    transitionTo,
    saveActiveStore,
    loadPartition,
  });
}
