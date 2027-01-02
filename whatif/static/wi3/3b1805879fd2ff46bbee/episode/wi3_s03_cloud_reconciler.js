// V3 Module: static/wi3/episode/wi3_s03_cloud_reconciler.js
// Purpose: Hardened Mode 2 (Dreamlife / Story 03 / W2) cloud state reconciler:
//  1. Divergent branch preservation (Device A rev 5 Ch 12 vs Device B stale rev 3 Ch 4
//     with offline divergent choices -> primary wins active slot, offline branch saved
//     into s03.branchedRuns[forkKey], zero silent overwrite).
//  2. Paid-choice protection on equal chapter progress (never overwrite a paid-choice
//     run with a free run that merely has 2 extra advance beats).
//  3. Ledger-derived coin balance reconciliation (prevents stale coin balance resurrection
//     caused by `if (cloudWinsMeta) merged.balance = cloudData.balance`).
//  4. Namespace isolation guard (blocks stage-qa-grant-100k receipts in prod namespace).
//  5. Optimistic concurrency (CAS expectedRevision) + automatic pull-merge-retry on 409
//     and Guest (g:<uuid>) -> Verified (u:<id>) Mode 2 state promotion.

const STAGE_GRANT_RECEIPT_ID = "stage-qa-grant-100k";

function cloneData(value) {
  if (value === null || typeof value !== "object") return value;
  try {
    return structuredClone(value);
  } catch {
    return JSON.parse(JSON.stringify(value));
  }
}

function shortForkHash(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(36).padStart(6, "0").slice(0, 6);
}

export function s03DecisionLineage(run) {
  if (!run || !Array.isArray(run.decisions)) return [];
  return run.decisions.map((d, i) => {
    if (!d || typeof d !== "object") return `d${i}:${String(d)}`;
    return `${d.chapter || 0}:${d.nodeId || ""}:${d.choiceId || ""}`;
  });
}

export function compareS03Lineage(runA, runB) {
  if (!runA || !runB) return "disjoint";
  if (runA.mcId && runB.mcId && runA.mcId !== runB.mcId) return "divergent";
  const linA = s03DecisionLineage(runA);
  const linB = s03DecisionLineage(runB);
  const minLen = Math.min(linA.length, linB.length);
  for (let i = 0; i < minLen; i++) {
    if (linA[i] !== linB[i]) return "divergent";
  }
  if (runA.runId && runB.runId && runA.runId !== runB.runId) {
    if (minLen === 0 && (linA.length > 0 || linB.length > 0 || runA.chapter !== runB.chapter)) {
      return "divergent";
    }
  }
  if (linA.length === linB.length) return "equal_decisions";
  return linA.length < linB.length ? "a_prefix" : "b_prefix";
}

export function scoreS03Run(r) {
  if (!r || typeof r !== "object") return 0;
  const completedFlag = r.status === "completed" ? 1 : 0;
  const ch = Math.max(0, Number(r.chapter || 0));
  const comp = Array.isArray(r.completed) ? r.completed.length : 0;
  const paidCoins = Array.isArray(r.decisions)
    ? r.decisions.reduce((acc, d) => acc + Math.max(0, Number(d?.coin || 0)), 0)
    : 0;
  const decisionsCount = Array.isArray(r.decisions) ? r.decisions.length : 0;
  const seq = Math.max(0, Number(r.seq || 0));
  return (
    completedFlag * 1000000000 +
    ch * 1000000 +
    comp * 10000 +
    Math.min(99, Math.floor(paidCoins)) * 100 +
    Math.min(99, decisionsCount) * 10 +
    Math.min(9, Math.floor(seq / 10))
  );
}

export function computeLedgerBalance(ledger, namespace = "prod") {
  if (!Array.isArray(ledger) || ledger.length === 0) return null;
  let sum = 0;
  const seen = new Set();
  for (const entry of ledger) {
    if (!entry || typeof entry !== "object" || !entry.receiptId) continue;
    if (seen.has(entry.receiptId)) continue;
    if (namespace === "prod" && entry.receiptId === STAGE_GRANT_RECEIPT_ID) continue;
    const amt = Number(entry.amount);
    if (!Number.isFinite(amt)) continue;
    seen.add(entry.receiptId);
    sum += amt;
  }
  return Math.max(0, Math.trunc(sum));
}

function makeS03ForkKey(storyId, run, existingMap) {
  const lin = s03DecisionLineage(run).join(">");
  const seed = `${storyId}|${run.runId || ""}|ch${run.chapter || 1}|${run.nodeId || ""}|${lin}`;
  let key = `${storyId}__fork_${shortForkHash(seed)}`;
  let n = 2;
  while (Object.hasOwn(existingMap, key)) {
    key = `${storyId}__fork_${shortForkHash(seed)}_${n++}`;
  }
  return key;
}

function isSameArchivedFork(existing, candidate) {
  if (!existing || !candidate) return false;
  return (
    existing.storyId === candidate.storyId &&
    existing.chapter === candidate.chapter &&
    existing.nodeId === candidate.nodeId &&
    s03DecisionLineage(existing).join(">") === s03DecisionLineage(candidate).join(">")
  );
}

/**
 * Hardened replacement for `mergeCloudData(localData, cloudData, opts)` in `episode/store.js`.
 */
export function reconcileMode2CloudData(localData, cloudData, { namespace = "prod" } = {}) {
  if (!localData || !cloudData || typeof cloudData !== "object") return null;
  if (!localData.owner || cloudData.owner !== localData.owner) return null;

  const merged = cloneData(localData);
  const localRev = Number(localData.revision || 0);
  const cloudRev = Number(cloudData.revision || 0);
  const cloudWinsMeta = cloudRev > localRev;
  let changed = false;

  // 1. Union Episode runs by runId (preserving divergent runs as separate runIds)
  const runMap = new Map();
  for (const r of merged.runs || []) {
    if (r?.runId) runMap.set(r.runId, r);
  }
  for (const cr of cloudData.runs || []) {
    if (!cr?.runId) continue;
    const lr = runMap.get(cr.runId);
    if (!lr) {
      runMap.set(cr.runId, cloneData(cr));
      changed = true;
      continue;
    }
    const decL = Array.isArray(lr.decisions) ? lr.decisions.join(">") : "";
    const decC = Array.isArray(cr.decisions) ? cr.decisions.join(">") : "";
    const isPrefix = decL.startsWith(decC) || decC.startsWith(decL);
    if (!isPrefix && decL && decC) {
      const cloudHigher = scoreS03Run(cr) >= scoreS03Run(lr);
      const winner = cloudHigher ? cr : lr;
      const loser = cloudHigher ? lr : cr;
      runMap.set(cr.runId, cloneData(winner));
      const forkRunId = `${cr.runId}_fork_${shortForkHash(JSON.stringify(loser.decisions))}`;
      if (!runMap.has(forkRunId)) {
        runMap.set(forkRunId, { ...cloneData(loser), runId: forkRunId, forkedFrom: cr.runId });
      }
      changed = true;
    } else if (scoreS03Run(cr) > scoreS03Run(lr)) {
      runMap.set(cr.runId, cloneData(cr));
      changed = true;
    }
  }
  merged.runs = Array.from(runMap.values());

  // 2. Merge active map per storyId
  merged.active = { ...(merged.active || {}) };
  for (const [sid, rid] of Object.entries(cloudData.active || {})) {
    if (!merged.active[sid] || cloudWinsMeta) {
      if (merged.active[sid] !== rid && runMap.has(rid)) {
        merged.active[sid] = rid;
        changed = true;
      }
    }
  }

  // 3. Union unlocks, owned SKUs, and tombstones
  merged.unlocks = Array.isArray(merged.unlocks) ? merged.unlocks : [];
  const unlockKeys = new Set(merged.unlocks.map((u) => `${u.storyId}:${u.chapterId}`));
  for (const u of cloudData.unlocks || []) {
    if (!u?.storyId || !u?.chapterId) continue;
    const uk = `${u.storyId}:${u.chapterId}`;
    if (!unlockKeys.has(uk)) {
      merged.unlocks.push(cloneData(u));
      unlockKeys.add(uk);
      changed = true;
    }
  }

  merged.owned = Array.isArray(merged.owned) ? merged.owned : [];
  const ownedSet = new Set(merged.owned);
  for (const sku of cloudData.owned || []) {
    if (sku && !ownedSet.has(sku)) {
      merged.owned.push(sku);
      ownedSet.add(sku);
      changed = true;
    }
  }

  // 4. Union ledger receipts (filtering out staging grants in prod) & derive true balance
  const hadStageGrant =
    namespace === "prod" &&
    Array.isArray(merged.ledger) &&
    merged.ledger.some((x) => x?.receiptId === STAGE_GRANT_RECEIPT_ID);
  merged.ledger = Array.isArray(merged.ledger)
    ? merged.ledger.filter((x) => !(namespace === "prod" && x?.receiptId === STAGE_GRANT_RECEIPT_ID))
    : [];
  if (hadStageGrant) changed = true;

  const receiptIds = new Set(merged.ledger.map((x) => x?.receiptId).filter(Boolean));
  for (const entry of cloudData.ledger || []) {
    if (!entry?.receiptId || receiptIds.has(entry.receiptId)) continue;
    if (namespace === "prod" && entry.receiptId === STAGE_GRANT_RECEIPT_ID) continue;
    merged.ledger.push(cloneData(entry));
    receiptIds.add(entry.receiptId);
    changed = true;
  }

  // Recompute balance from unioned ledger so stale cloudRev never resurrects spent coins
  const derivedBalance = computeLedgerBalance(merged.ledger, namespace);
  if (derivedBalance !== null && derivedBalance !== merged.balance) {
    merged.balance = derivedBalance;
    changed = true;
  }

  // 5. Reconcile s03 / W2 state with divergent offline branch preservation
  if (cloudData.s03 && typeof cloudData.s03 === "object") {
    const cs = cloudData.s03;
    const ls = (merged.s03 =
      merged.s03 && typeof merged.s03 === "object"
        ? merged.s03
        : { runs: {}, branchedRuns: {}, active: null, opened: [], days: {}, cgs: [], purchases: [], starter: false });
    ls.runs = ls.runs && typeof ls.runs === "object" ? ls.runs : {};
    ls.branchedRuns = ls.branchedRuns && typeof ls.branchedRuns === "object" ? ls.branchedRuns : {};

    for (const [fk, fRun] of Object.entries(cs.branchedRuns || {})) {
      if (fRun && !ls.branchedRuns[fk]) {
        ls.branchedRuns[fk] = cloneData(fRun);
        changed = true;
      }
    }

    for (const [sid, cRun] of Object.entries(cs.runs || {})) {
      if (!cRun || typeof cRun !== "object") continue;
      const lRun = ls.runs[sid];
      if (!lRun) {
        ls.runs[sid] = cloneData(cRun);
        changed = true;
        continue;
      }

      const rel = compareS03Lineage(lRun, cRun);
      const scoreL = scoreS03Run(lRun);
      const scoreC = scoreS03Run(cRun);

      if (rel === "a_prefix") {
        if (scoreC >= scoreL) {
          ls.runs[sid] = cloneData(cRun);
          changed = true;
        }
      } else if (rel === "b_prefix") {
        // Local is ahead along same branch; preserve local.
      } else if (rel === "equal_decisions") {
        if (scoreC > scoreL || (scoreC === scoreL && Number(cRun.seq || 0) > Number(lRun.seq || 0))) {
          ls.runs[sid] = cloneData(cRun);
          changed = true;
        }
      } else if (rel === "divergent") {
        const cloudWinsPrimary = scoreC > scoreL || (scoreC === scoreL && cloudWinsMeta);
        const primary = cloudWinsPrimary ? cRun : lRun;
        const secondary = cloudWinsPrimary ? lRun : cRun;

        if (cloudWinsPrimary) {
          ls.runs[sid] = cloneData(primary);
          changed = true;
        }
        const alreadyArchived = Object.values(ls.branchedRuns).some((ar) => isSameArchivedFork(ar, secondary));
        if (!alreadyArchived) {
          const forkKey = makeS03ForkKey(sid, secondary, ls.branchedRuns);
          ls.branchedRuns[forkKey] = {
            ...cloneData(secondary),
            forkKey,
            forkedFromRunId: primary.runId || null,
            archivedReason: "divergent_cloud_merge",
          };
          changed = true;
        }
      }
    }

    if (cs.active && (!ls.active || cloudWinsMeta)) {
      if (ls.active !== cs.active) {
        ls.active = cs.active;
        changed = true;
      }
    }
    for (const key of ["opened", "cgs"]) {
      if (Array.isArray(cs[key])) {
        ls[key] = Array.isArray(ls[key]) ? ls[key] : [];
        for (const item of cs[key]) {
          if (!ls[key].includes(item)) {
            ls[key].push(item);
            changed = true;
          }
        }
      }
    }
    if (Array.isArray(cs.purchases)) {
      ls.purchases = Array.isArray(ls.purchases) ? ls.purchases : [];
      const pIds = new Set(ls.purchases.map((p) => p?.receiptId).filter(Boolean));
      for (const p of cs.purchases) {
        if (p?.receiptId && !pIds.has(p.receiptId)) {
          ls.purchases.push(cloneData(p));
          pIds.add(p.receiptId);
          changed = true;
        }
      }
    }
    if (cs.days && typeof cs.days === "object") {
      ls.days = ls.days && typeof ls.days === "object" ? ls.days : {};
      for (const [day, toks] of Object.entries(cs.days)) {
        if (!Array.isArray(toks)) continue;
        ls.days[day] = Array.isArray(ls.days[day]) ? ls.days[day] : [];
        for (const tok of toks) {
          if (!ls.days[day].includes(tok)) {
            ls.days[day].push(tok);
            changed = true;
          }
        }
      }
    }
    if (cs.byStory && typeof cs.byStory === "object") {
      ls.byStory = ls.byStory && typeof ls.byStory === "object" ? ls.byStory : {};
      for (const [sid, cSlot] of Object.entries(cs.byStory)) {
        if (!cSlot || typeof cSlot !== "object") continue;
        const lSlot = (ls.byStory[sid] ??= { opened: [], cgs: [], endings: [] });
        for (const key of ["opened", "cgs", "endings"]) {
          if (Array.isArray(cSlot[key])) {
            lSlot[key] = Array.isArray(lSlot[key]) ? lSlot[key] : [];
            for (const item of cSlot[key]) {
              if (!lSlot[key].includes(item)) {
                lSlot[key].push(item);
                changed = true;
              }
            }
          }
        }
        if (cSlot.vow && !lSlot.vow) {
          lSlot.vow = cloneData(cSlot.vow);
          changed = true;
        }
      }
    }
    if (cs.starter && !ls.starter) {
      ls.starter = true;
      changed = true;
    }
  }

  if (cloudWinsMeta && cloudData.profile && typeof cloudData.profile === "object") {
    merged.profile = { ...(merged.profile || {}), ...cloneData(cloudData.profile) };
    changed = true;
  }

  if (!changed) return null;
  merged.revision = Math.max(localRev, cloudRev) + 1;
  merged.cursor = Math.max(Number(merged.cursor || 0), Number(cloudData.cursor || 0), merged.revision);
  return merged;
}

/**
 * Promote Guest Mode 2 data (`g:<uuid>`) into Verified Account (`u:<id>`) once on Sign-In,
 * deduplicating starter grants by receiptId so Guest -> Auth never inflates coin balances.
 */
export function promoteGuestMode2ToUser(userData, guestData, { namespace = "prod" } = {}) {
  if (!userData || !guestData || typeof guestData !== "object") return null;
  if (!String(guestData.owner || "").startsWith("g:")) return null;
  if (!String(userData.owner || "").startsWith("u:")) return null;

  const retaggedGuest = cloneData(guestData);
  retaggedGuest.owner = userData.owner;
  return reconcileMode2CloudData(userData, retaggedGuest, { namespace });
}

/**
 * CAS-protected cloud push with automatic 409 Conflict pull-reconcile-retry loop
 * for 2-tab concurrent play and multi-device online play.
 */
export async function pushMode2StateWithCas({
  readLocalSnapshot,
  writeLocalSnapshot,
  cloudGet,
  cloudPut,
  namespace = "prod",
  maxRetries = 3,
}) {
  let baseRemoteRev = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const localSnap = await readLocalSnapshot();
    if (!localSnap) return { ok: false, reason: "empty_local" };
    const expectedRevision = baseRemoteRev ?? Number(localSnap.lastSyncedCloudRev ?? localSnap.revision ?? 0);
    const res = await cloudPut({
      state: localSnap,
      expectedRevision,
      namespace,
    });
    if (res && res.ok) {
      return { ok: true, revision: res.revision ?? localSnap.revision, attempts: attempt + 1 };
    }
    if (res && res.status === 409) {
      const remote = res.state || (await cloudGet({ namespace }))?.state || null;
      if (!remote) return { ok: false, reason: "conflict_without_remote", attempts: attempt + 1 };
      baseRemoteRev = Number(remote.revision || 0);
      const reconciled = reconcileMode2CloudData(localSnap, remote, { namespace });
      if (reconciled) {
        reconciled.lastSyncedCloudRev = baseRemoteRev;
        await writeLocalSnapshot(reconciled);
      } else {
        const tagged = { ...cloneData(localSnap), lastSyncedCloudRev: baseRemoteRev };
        await writeLocalSnapshot(tagged);
        return { ok: true, revision: baseRemoteRev, attempts: attempt + 1, alreadySynced: true };
      }
      continue;
    }
    return { ok: false, reason: res?.error || "network_error", attempts: attempt + 1 };
  }
  return { ok: false, reason: "cas_max_retries_exceeded", attempts: maxRetries + 1 };
}
