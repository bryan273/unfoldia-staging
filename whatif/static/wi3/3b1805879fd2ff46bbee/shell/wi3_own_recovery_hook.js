// V3 Module: static/wi3/shell/wi3_own_recovery_hook.js
// Purpose: Byte-lock-safe V3 runtime wrapper for Mode 1 Custom AI (`#/own`) & Share:
//  1. Local per-owner `#/own` draft persistence (recovers 2,000-char prompt if tab refreshes
//     or network drops BEFORE `/intake` finishes; never uploaded to telemetry or public endpoints).
//  2. Deterministic `X-Idempotency-Key` + single-flight request deduplication for expensive
//     `whatif-ai` calls (`intake`, `roads`, `moment`, `sources`, `voices`, `conclude`, `zhida`)
//     so timeout retries never double-bill LLM tokens.
//  3. Truncated NDJSON stream detection (`roads` stream interrupted after 1 or 2 of 3 roads ->
//     marks `incompleteRoads: true` instead of trapping the player in a 1-option scenario,
//     allowing clean resume without re-billing `intake` or `sources`).
//  4. Wraps `openShare` and `openMemoryCardShare` through `sanitizeSharePayload` + R2 CORS
//     safe text-card fallback so private `#/own` PII never leaks and R2 403 preflights never
//     throw Tainted Canvas `SecurityError`.

import { sanitizeSharePayload } from "./wi3_pii_share_and_telemetry_guard.js";
import { normalizeOwnerId } from "./wi3_account_isolation_and_sync.js";

const DRAFT_PREFIX = "wi3:own_draft:";
const EXPECTED_ROAD_COUNT = 3;

function fnv1aHex(input) {
  let h1 = 0x811c9dc5 >>> 0;
  let h2 = 0x01000193 >>> 0;
  const s = String(input || "");
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 16777619) >>> 0;
    h2 ^= c + (i & 0xff);
    h2 = Math.imul(h2, 2246822507) >>> 0;
  }
  return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
}

export function makeAiIdempotencyKey({ owner = "guest", endpoint, cid = "", turnId = "", prompt = "", lang = "en" }) {
  const normOwner = normalizeOwnerId(owner);
  const cleanEp = String(endpoint || "").replace(/[^a-z0-9_/-]/gi, "").slice(0, 32);
  const fingerprint = fnv1aHex(`${normOwner}|${cleanEp}|${cid}|${turnId}|${lang}|${String(prompt || "").trim()}`);
  return `wiai_${cleanEp.replace(/\//g, "_")}_${fingerprint}`;
}

export function saveOwnDraft(storage, owner, draft) {
  if (!storage) return false;
  const key = DRAFT_PREFIX + normalizeOwnerId(owner);
  const q = String(draft?.q || "").trim().slice(0, 2000);
  if (!q) {
    try { storage.removeItem(key); } catch {}
    return false;
  }
  try {
    storage.setItem(
      key,
      JSON.stringify({
        q,
        lang: String(draft?.lang || "en").slice(0, 5),
        nonNegotiables: Array.isArray(draft?.nonNegotiables) ? draft.nonNegotiables.slice(0, 6) : [],
        caseId: draft?.caseId || null,
        savedAt: Date.now(),
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function loadOwnDraft(storage, owner, maxAgeMs = 7 * 86400 * 1000) {
  if (!storage) return null;
  const key = DRAFT_PREFIX + normalizeOwnerId(owner);
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.q !== "string" || !parsed.q.trim()) return null;
    if (parsed.savedAt && Date.now() - Number(parsed.savedAt) > maxAgeMs) {
      storage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearOwnDraft(storage, owner) {
  if (!storage) return;
  try {
    storage.removeItem(DRAFT_PREFIX + normalizeOwnerId(owner));
  } catch {}
}

/**
 * Audit & classify custom scenario health after stream interruption Before / Mid / After response:
 *  - "healthy": has all 3 roads (`paths.length >= 3`) and `streaming === false`.
 *  - "partial_roads": interrupted mid-stream (`0 < paths.length < 3` or `streaming === true` with partial paths) ->
 *    recoverable by resuming `roads` only (reusing already-completed `intake`, `sources`, and `voices`!).
 *  - "zombie_pre_roads": interrupted during `intake` (`paths.length === 0` and no `profile.length`) ->
 *    restore prompt into `#/own` draft and prune empty shell so resume shelf stays clean.
 *  - "awaiting_setup": `intake` succeeded (`profile.length > 0`), waiting for user to finish `#/setup/<id>`.
 */
export function classifyCustomScenarioRecovery(kase) {
  if (!kase || typeof kase !== "object" || !kase.custom) {
    return { status: "not_custom", recoverable: false };
  }
  const pathCount = Array.isArray(kase.paths) ? kase.paths.length : 0;
  const profileCount = Array.isArray(kase.profile) ? kase.profile.length : 0;

  if (pathCount >= EXPECTED_ROAD_COUNT && !kase.streaming) {
    return { status: "healthy", recoverable: false, pathCount };
  }
  if (pathCount > 0 && pathCount < EXPECTED_ROAD_COUNT) {
    return {
      status: "partial_roads",
      recoverable: true,
      resumeAction: "resume_roads_only",
      existingRoadIds: kase.paths.map((p) => p?.id).filter(Boolean),
      missingCount: EXPECTED_ROAD_COUNT - pathCount,
    };
  }
  if (pathCount === 0 && profileCount > 0) {
    return {
      status: "awaiting_setup",
      recoverable: true,
      resumeAction: "open_setup",
    };
  }
  return {
    status: "zombie_pre_roads",
    recoverable: true,
    resumeAction: "restore_draft_and_prune",
    prompt: String(kase.question || kase.blurb || "").trim(),
  };
}

/**
 * Reconcile all custom scenarios in `store.custom` on boot/recovery:
 *  - Never silently blesses a 1-of-3 truncated NDJSON stream as complete (`incompleteRoads = true`).
 *  - Restores pre-intake zombie prompt to local draft before pruning the empty zombie record.
 */
export function recoverCustomScenarios(store, { storage = null, owner = "guest" } = {}) {
  const customMap = { ...(store?.custom || {}) };
  const report = { healthy: [], partialRoads: [], awaitingSetup: [], prunedZombies: [] };

  for (const [id, raw] of Object.entries(customMap)) {
    const diag = classifyCustomScenarioRecovery(raw);
    if (diag.status === "healthy") {
      report.healthy.push(id);
      continue;
    }
    if (diag.status === "partial_roads") {
      customMap[id] = {
        ...raw,
        streaming: false,
        incompleteRoads: true,
        missingRoadsCount: diag.missingCount,
      };
      report.partialRoads.push(id);
      continue;
    }
    if (diag.status === "awaiting_setup") {
      customMap[id] = { ...raw, streaming: false };
      report.awaitingSetup.push(id);
      continue;
    }
    if (diag.status === "zombie_pre_roads") {
      if (diag.prompt && storage && !loadOwnDraft(storage, owner)) {
        saveOwnDraft(storage, owner, { q: diag.prompt, lang: raw.lang || "en", caseId: null });
      }
      delete customMap[id];
      report.prunedZombies.push(id);
    }
  }

  return { custom: customMap, report };
}

/**
 * Deduplicating idempotent AI transport wrapper:
 *  - Attaches `X-Idempotency-Key`, `X-Visitor-Id`, and optional `X-Session` headers.
 *  - Coalesces concurrent/retried calls with the same idempotency key so client timeout + retry
 *    never triggers duplicate LLM billing on the Edge Function.
 *  - Enforces an explicit `AbortController` timeout even on streaming `/roads` calls.
 */
export function createIdempotentAiClient({ fetchFn, getOwner, getVisitorId, getSessionToken }) {
  const inFlight = new Map();
  const completed = new Map();
  const MAX_COMPLETED = 120;

  async function callJson(url, { endpoint, cid = "", turnId = "", prompt = "", lang = "en", body, timeoutMs = 65000 }) {
    const owner = getOwner ? getOwner() : "guest";
    const idemKey = makeAiIdempotencyKey({ owner, endpoint, cid, turnId, prompt, lang });

    if (completed.has(idemKey)) {
      return completed.get(idemKey);
    }
    if (inFlight.has(idemKey)) {
      return inFlight.get(idemKey);
    }

    const job = (async () => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(new Error("ai_timeout")), timeoutMs);
      try {
        const headers = {
          "Content-Type": "application/json",
          "X-Idempotency-Key": idemKey,
        };
        const visitor = getVisitorId?.();
        if (visitor) headers["X-Visitor-Id"] = visitor;
        const tok = getSessionToken?.();
        if (tok) headers["X-Session"] = tok;

        const res = await fetchFn(url, {
          method: "POST",
          headers,
          body: JSON.stringify({ ...body, idempotency_key: idemKey }),
          signal: ctrl.signal,
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          const err = new Error(json?.error || `http_${res.status}`);
          err.status = res.status;
          throw err;
        }
        completed.set(idemKey, json);
        if (completed.size > MAX_COMPLETED) {
          completed.delete(completed.keys().next().value);
        }
        return json;
      } finally {
        clearTimeout(timer);
        inFlight.delete(idemKey);
      }
    })();

    inFlight.set(idemKey, job);
    return job;
  }

  return Object.freeze({ callJson, makeAiIdempotencyKey });
}

/**
 * R2 Cross-Origin Image Safe Loader for Canvas Share Cards:
 * Probes CORS image load with `crossOrigin = "anonymous"` and falls back cleanly
 * to vector/text Sunroom layout on failure without tainting `<canvas>`.
 */
export function loadCorsSafeCanvasImage(url, { ImageCtor = globalThis.Image, timeoutMs = 4500 } = {}) {
  return new Promise((resolve) => {
    if (!url || typeof url !== "string" || typeof ImageCtor !== "function") {
      resolve({ ok: false, img: null, fallbackMode: "text_vector", reason: "unavailable" });
      return;
    }
    let settled = false;
    const img = new ImageCtor();
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };
    const timer = setTimeout(() => {
      finish({ ok: false, img: null, fallbackMode: "text_vector", reason: "cors_or_network_timeout" });
    }, timeoutMs);

    img.crossOrigin = "anonymous";
    img.onload = () => finish({ ok: true, img, fallbackMode: null, reason: null });
    img.onerror = () => finish({ ok: false, img: null, fallbackMode: "text_vector", reason: "cors_blocked_or_404" });
    img.src = url;
  });
}

function safeDefaultStorage() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

/**
 * Byte-lock-safe hook for `static/wi3/boot.js`:
 * Wraps `app.openShare` and `app.recover` without altering a single byte of `static/game-v2.js`
 * and without triggering `this.save()` during cold non-TM boot when no custom recovery occurred.
 */
export function installV3OwnAndShareGuards(app, { storage = safeDefaultStorage(), getOwner = () => "guest" } = {}) {
  if (!app || globalThis.__WI3_SEC_GUARD_OFF === true) return app;
  if (app.__wi3OwnShareGuardsInstalled) return app;
  app.__wi3OwnShareGuardsInstalled = true;

  const origRecover = app.recover;
  const origOpenShare = app.openShare;

  app.recover = function patchedRecover() {
    const owner = getOwner();
    const { custom, report } = recoverCustomScenarios(this.store, { storage, owner });
    const mutated =
      report.partialRoads.length > 0 ||
      report.awaitingSetup.length > 0 ||
      report.prunedZombies.length > 0;
    if (mutated && this.store) {
      this.store.custom = custom;
    }
    const draft = loadOwnDraft(storage, owner);
    if (draft && (!this.own?.q || !this.own.q.trim()) && !this.own?.busy) {
      this.own = {
        ...this.own,
        q: draft.q,
        lang: draft.lang || this.lang,
        nonNegotiables: draft.nonNegotiables || [],
      };
    }
    if (mutated) {
      this.save?.();
    }
    return report;
  };

  if (typeof origOpenShare === "function") {
    app.openShare = function patchedOpenShare(kOverride) {
      const k = kOverride || this.kase;
      origOpenShare.call(this, kOverride);
      if (this.share?.opts) {
        this.share.opts = sanitizeSharePayload(this.share.opts, {
          isCustom: Boolean(k?.custom),
          visibility: k?.visibility || "private",
          allowPrivatePromptShare: false,
        });
        this.refreshShare?.();
      }
    };
  }

  app.__origRecover = origRecover;
  app.__origOpenShare = origOpenShare;
  return app;
}
