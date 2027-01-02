// V3 Module: static/wi3/episode/wi3_coin_idempotency_guard.js
// Purpose:
//  1. Collision-free synchronous FIPS 180-4 SHA-256 deterministic `commandId` derivation
//     for Story 03 & W2 paid choices and chapter unlocks so double-taps, keyboard 1-6 races,
//     and network timeout retries hit `store.js` `b.acks` without tail-truncation collisions.
//  2. Single-flight async action lock preventing concurrent modal/shortcut dispatch.
//  3. Permanent Choice-SKU Entitlement check across rewinds (`crossroads`, `revisitVow`),
//     `restart`, and Wave 2 Timeline Forks so an already-purchased choice SKU is NEVER
//     charged a second time while maintaining 100% SKU compatibility with frozen `story03`.

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function utf8Bytes(str) {
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(str);
  }
  const out = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code < 0x80) {
      out.push(code);
    } else if (code < 0x800) {
      out.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const next = str.charCodeAt(++i);
      const cp = 0x10000 + (((code & 0x3ff) << 10) | (next & 0x3ff));
      out.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f),
        0x80 | (cp & 0x3f),
      );
    } else {
      out.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return new Uint8Array(out);
}

/**
 * Synchronous pure-JS FIPS 180-4 SHA-256 hex digest (64 lowercase hex chars).
 */
export function sha256Hex(input) {
  const bytes = utf8Bytes(String(input ?? ""));
  const bitLenHi = Math.floor((bytes.length * 8) / 0x100000000) >>> 0;
  const bitLenLo = (bytes.length * 8) >>> 0;

  const paddedLen = (((bytes.length + 9 + 63) >> 6) << 6);
  const msg = new Uint8Array(paddedLen);
  msg.set(bytes);
  msg[bytes.length] = 0x80;
  const view = new DataView(msg.buffer);
  view.setUint32(paddedLen - 8, bitLenHi, false);
  view.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const w15 = w[i - 15];
      const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
      const w2 = w[i - 2];
      const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, "0"))
    .join("");
}

export function buildChoiceEntitlementSku(storyId, nodeId, choiceId) {
  if (!storyId || storyId === "story03") {
    return `s03_choice_${choiceId}`;
  }
  const cid = String(choiceId || "");
  const nid = String(nodeId || "");
  if (!nid || cid.startsWith(`${nid}.`)) {
    return `${storyId}_choice_${cid}`;
  }
  return `${storyId}_choice_${nid}_${cid}`;
}

export function buildLegacyChoiceSku(storyId, choiceId) {
  const prefix = !storyId || storyId === "story03" ? "s03" : storyId;
  return `${prefix}_choice_${choiceId}`;
}

export function buildChapterEntitlementSku(storyId, chapterNum) {
  const prefix = !storyId || storyId === "story03" ? "s03" : storyId;
  return `${prefix}_chapter_${chapterNum}`;
}

/**
 * Collision-free deterministic commandId using full-tuple SHA-256 hex digest.
 * Format: `s03cmd-${safeShortAction}-${sha256Hex}` (<= 91 chars, matches `/^[\w-]{1,100}$/`).
 */
export function makeDeterministicS03CommandId({
  storyId,
  runId,
  action,
  chapter = 0,
  nodeId = "",
  choiceId = "",
  seq = 0,
  useCoins = false,
}) {
  const safeShortAction =
    String(action || "cmd").replace(/[^a-zA-Z0-9_]/g, "").slice(0, 19) || "cmd";
  const canonicalTuple = JSON.stringify([
    String(storyId || "story03"),
    String(runId || "init"),
    String(action || ""),
    Number(chapter) || 0,
    Number(seq) || 0,
    String(nodeId || ""),
    String(choiceId || ""),
    Boolean(useCoins),
  ]);
  return `s03cmd-${safeShortAction}-${sha256Hex(canonicalTuple)}`;
}

/**
 * Check whether the player already permanently owns a paid choice SKU
 * (checks exact SKU, legacy SKU, node-qualified SKU, and tuple match in `s03.purchases` and `ledger`).
 */
export function hasOwnedChoiceEntitlement(profileData, storyId, nodeId, choiceId) {
  if (!profileData || typeof profileData !== "object") return { owned: false, receiptId: null };
  const normStory = storyId || "story03";
  const prefix = normStory === "story03" ? "s03" : normStory;
  const exactSku = buildChoiceEntitlementSku(normStory, nodeId, choiceId);
  const legacySku = buildLegacyChoiceSku(normStory, choiceId);
  const nodeQualSku = nodeId ? `${prefix}_choice_${nodeId}_${choiceId}` : exactSku;
  const matchSkus = new Set([exactSku, legacySku, nodeQualSku]);

  const purchases = profileData.s03?.purchases || [];
  for (const p of purchases) {
    if (!p) continue;
    const storyMatch = !p.storyId || p.storyId === normStory;
    if (storyMatch && (matchSkus.has(p.sku) || (nodeId && p.nodeId === nodeId && p.choiceId === choiceId))) {
      return { owned: true, receiptId: p.receiptId || "owned-purchase", sku: p.sku || exactSku };
    }
  }
  const ledger = profileData.ledger || [];
  for (const entry of ledger) {
    if (entry && entry.amount < 0 && matchSkus.has(entry.sku)) {
      const reversed = ledger.some((r) => r && r.reversalOf === entry.receiptId);
      if (!reversed) {
        return { owned: true, receiptId: entry.receiptId || "owned-ledger", sku: entry.sku };
      }
    }
  }
  return { owned: false, receiptId: null };
}

/**
 * Single-flight coordinator for player coin & command actions:
 *  - Coalesces identical concurrent `commandId` calls (e.g. double-tap or slow-network retry)
 *    onto the exact same in-flight Promise.
 *  - Rejects conflicting parallel actions while a debit is in flight (`{ ok: false, error: "busy" }`).
 */
export function createS03CommandSingleFlight(dispatchFn) {
  let activeKey = null;
  let activePromise = null;
  const completedCache = new Map();
  const MAX_CACHE = 256;

  return async function sendIdempotent(graph, action, value = {}, runSnapshot = null) {
    const storyId = graph?.storyId || "story03";
    const commandId = makeDeterministicS03CommandId({
      storyId,
      runId: runSnapshot?.runId || "norun",
      action,
      chapter: value?.chapter ?? runSnapshot?.chapter ?? 0,
      nodeId: runSnapshot?.nodeId || "",
      choiceId: value?.id || "",
      seq: runSnapshot?.seq ?? 0,
      useCoins: Boolean(value?.useCoins || value?.confirm),
    });

    if (completedCache.has(commandId)) {
      return completedCache.get(commandId);
    }
    if (activePromise) {
      if (activeKey === commandId) {
        return activePromise;
      }
      return { ok: false, error: "busy", status: 409 };
    }

    activeKey = commandId;
    activePromise = (async () => {
      try {
        const res = await dispatchFn(graph, action, value, { commandId });
        if (res && res.ok) {
          completedCache.set(commandId, res);
          if (completedCache.size > MAX_CACHE) {
            const oldest = completedCache.keys().next().value;
            completedCache.delete(oldest);
          }
        }
        return res;
      } finally {
        activeKey = null;
        activePromise = null;
      }
    })();

    return activePromise;
  };
}

/**
 * Idempotent & Fork-Safe Coin Choice Executor for `commands.js` (`executeS03` `case "choose"`
 * and Wave 2 Timeline Fork):
 *  - Never double-charges if `commandId` was already acknowledged OR if the choice SKU
 *    is already in `d.s03.purchases` / `d.ledger` (rewind, restart, crossroads, Timeline Fork).
 *  - Preserves all permanent entitlements (`opened`, `purchases`, `cgs`, `ledger`) across forks.
 */
export function debitChoiceOnce(d, {
  storyId = "story03",
  nodeId,
  choice,
  confirm = false,
  time,
  uuid,
}) {
  if (!choice || !(choice.coinCost > 0)) {
    return { paid: false, charged: false, receiptId: undefined, via: "free" };
  }

  const prior = hasOwnedChoiceEntitlement(d, storyId, nodeId, choice.id);
  if (prior.owned) {
    return { paid: true, charged: false, receiptId: prior.receiptId, via: "owned_entitlement" };
  }

  if (confirm !== true) {
    const err = new Error("confirm");
    err.code = "confirm";
    err.status = 422;
    throw err;
  }

  const amount = choice.coinCost;
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    const err = new Error("price");
    err.code = "price";
    err.status = 422;
    throw err;
  }
  if (d.balance == null || d.balance < amount) {
    const err = new Error("insufficient");
    err.code = "insufficient";
    err.status = 402;
    throw err;
  }

  const sku = buildChoiceEntitlementSku(storyId, nodeId, choice.id);
  const receiptId = uuid();
  d.ledger ??= [];
  d.s03 ??= { runs: {}, active: null, opened: [], days: {}, cgs: [], purchases: [], starter: false };
  d.s03.purchases ??= [];

  d.ledger.push({
    receiptId,
    storyId,
    sku,
    amount: -amount,
    before: d.balance,
    after: d.balance - amount,
    currency: "Coin",
    priceVersion: "s03demo1",
    reason: "coin_choice",
    time,
  });
  d.balance -= amount;
  d.s03.purchases.push({ storyId, sku, nodeId, choiceId: choice.id, amount, receiptId, time });
  return { paid: true, charged: true, receiptId, via: "coins" };
}

/**
 * Safe Timeline Fork helper for Wave 2 Fate Map branching:
 * Clones narrative checkpoint at a valid checkpoint boundary while strictly preserving
 * all wallet balances, ledger receipts, chapter openings, CG unlocks, and paid choice SKUs.
 */
export function forkS03TimelineSafely(d, { storyId, fromCheckpoint, newRunId, time }) {
  if (!d?.s03 || !fromCheckpoint || fromCheckpoint.storyId !== storyId) {
    const err = new Error("checkpoint");
    err.code = "checkpoint";
    err.status = 422;
    throw err;
  }
  const currentRun = d.s03.runs?.[storyId];
  d.s03.branchedRuns ??= {};
  if (currentRun && currentRun.runId) {
    d.s03.branchedRuns[`${storyId}__pre_fork_${currentRun.runId}_s${currentRun.seq || 0}`] = structuredClone(currentRun);
  }
  const forkedRun = {
    ...structuredClone(fromCheckpoint),
    runId: newRunId,
    parentRunId: fromCheckpoint.runId,
    seq: (Number(fromCheckpoint.seq) || 0) + 1,
    lastSaved: time,
  };
  d.s03.runs[storyId] = forkedRun;
  d.s03.active = newRunId;
  d.cursor = ++d.revision;
  return forkedRun;
}
