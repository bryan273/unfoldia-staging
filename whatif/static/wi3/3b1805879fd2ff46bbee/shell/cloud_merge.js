// Pure, deterministic revision- and conflict-aware cloud merge for World 01 (Time Machine).
// Safe to run in browser ES modules and Node.js unit tests (zero DOM or network dependencies).

export function parseTimestamp(val) {
  if (typeof val === "number") {
    return Number.isFinite(val) && val > 0 ? val : 0;
  }
  if (typeof val === "string") {
    const s = val.trim();
    if (!s) return 0;
    if (/^\d+(\.\d+)?$/.test(s)) {
      const n = Number(s);
      return Number.isFinite(n) && n > 0 ? n : 0;
    }
    const parsed = Date.parse(s);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }
  return 0;
}

export function getRunHistory(run) {
  if (!run || typeof run !== "object") return [];
  if (Array.isArray(run.history)) return run.history;
  if (Array.isArray(run.hist)) return run.hist;
  if (Array.isArray(run.choices)) return run.choices;
  if (Array.isArray(run.log)) return run.log;
  return [];
}

function stepSignature(entry, idx) {
  if (entry === null || entry === undefined) return `s${idx}:null`;
  if (typeof entry === "string" || typeof entry === "number") return `s${idx}:${entry}`;
  const ev = entry.eventId || entry.ev || "";
  const ch = entry.choiceId || entry.cid || entry.choice || entry.id || entry.label || "";
  return `${ev}::${ch}`;
}

function historySignatures(run) {
  return getRunHistory(run).map((entry, idx) => stepSignature(entry, idx));
}

function shortHash(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(36).padStart(6, "0").slice(0, 6);
}

function cloneObj(obj) {
  if (obj === null || typeof obj !== "object") return obj;
  try {
    return structuredClone(obj);
  } catch {
    return JSON.parse(JSON.stringify(obj));
  }
}

export function scoreW1Run(run) {
  if (!run || typeof run !== "object") return 0;
  const ended = run.status === "ended" ? 1 : 0;
  const histLen = getRunHistory(run).length;
  const stepNum = Number.isFinite(Number(run.step)) ? Math.max(0, Number(run.step)) : 0;
  const steps = Math.max(histLen, stepNum);
  const rev = Number.isFinite(Number(run.rev)) ? Math.max(0, Math.floor(Number(run.rev))) : 0;
  return ended * 1000000 + steps * 1000 + Math.min(999, rev);
}

function normalizeRunsMap(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  if (Array.isArray(raw)) {
    for (const r of raw) {
      if (r && typeof r === "object" && typeof r.id === "string" && r.id.trim()) {
        out[r.id] = r;
      }
    }
    return out;
  }
  for (const [k, r] of Object.entries(raw)) {
    if (!r || typeof r !== "object") continue;
    const id = (typeof r.id === "string" && r.id.trim()) ? r.id : k;
    if (!id) continue;
    out[id] = r.id === id ? r : { ...r, id };
  }
  return out;
}

function compareLineage(localRun, cloudRun) {
  const localPath = localRun.pathId || "";
  const cloudPath = cloudRun.pathId || "";
  if (localPath && cloudPath && localPath !== cloudPath) {
    return "divergent";
  }
  const sigL = historySignatures(localRun);
  const sigC = historySignatures(cloudRun);
  const minLen = Math.min(sigL.length, sigC.length);
  for (let i = 0; i < minLen; i++) {
    if (sigL[i] !== sigC[i]) return "divergent";
  }
  if (sigL.length === sigC.length) return "equal";
  return sigL.length < sigC.length ? "local_prefix" : "cloud_prefix";
}

function canonicalBaseId(id, run) {
  if (run && typeof run.forkedFrom === "string" && run.forkedFrom.trim()) {
    return run.forkedFrom.trim().replace(/_fork_[a-z0-9]+(?:_\d+)?$/i, "");
  }
  return String(id || "").replace(/_fork_[a-z0-9]+(?:_\d+)?$/i, "");
}

function makeForkKey(baseId, run, existingKeys) {
  const sigs = historySignatures(run);
  const seed = `${run.pathId || ""}|${sigs.join(">")}|${run.endingId || ""}`;
  let key = `${baseId}_fork_${shortHash(seed)}`;
  let suffix = 2;
  while (existingKeys.has(key)) {
    key = `${baseId}_fork_${shortHash(seed)}_${suffix++}`;
  }
  return key;
}

function pickHigherRun(existingRun, incomingRun, relation) {
  if (relation === "local_prefix") return incomingRun;
  if (relation === "cloud_prefix") return existingRun;
  const scoreE = scoreW1Run(existingRun);
  const scoreI = scoreW1Run(incomingRun);
  if (scoreI > scoreE) return incomingRun;
  if (scoreE > scoreI) return existingRun;
  const tsE = parseTimestamp(existingRun.updatedAt) || parseTimestamp(existingRun.createdAt);
  const tsI = parseTimestamp(incomingRun.updatedAt) || parseTimestamp(incomingRun.createdAt);
  return tsI > tsE ? incomingRun : existingRun;
}

export function mergeW1Runs(localRuns, cloudRuns) {
  const localMap = normalizeRunsMap(localRuns);
  const cloudMap = normalizeRunsMap(cloudRuns);
  const merged = {};
  const allIds = new Set([...Object.keys(localMap), ...Object.keys(cloudMap)]);
  const pendingForks = [];

  for (const id of allIds) {
    const loc = localMap[id];
    const cld = cloudMap[id];
    if (loc && !cld) {
      merged[id] = cloneObj(loc);
      continue;
    }
    if (cld && !loc) {
      merged[id] = cloneObj(cld);
      continue;
    }

    const relation = compareLineage(loc, cld);
    if (relation === "local_prefix") {
      // Cloud has strictly more progress along the exact same choice prefix.
      merged[id] = cloneObj(cld);
      continue;
    }
    if (relation === "cloud_prefix") {
      // Local has strictly more progress along the exact same choice prefix.
      merged[id] = cloneObj(loc);
      continue;
    }
    if (relation === "equal") {
      const scoreL = scoreW1Run(loc);
      const scoreC = scoreW1Run(cld);
      if (scoreC > scoreL) {
        merged[id] = cloneObj(cld);
      } else if (scoreL > scoreC) {
        merged[id] = cloneObj(loc);
      } else {
        const tsL = parseTimestamp(loc.updatedAt) || parseTimestamp(loc.createdAt);
        const tsC = parseTimestamp(cld.updatedAt) || parseTimestamp(cld.createdAt);
        merged[id] = cloneObj(tsC > tsL ? cld : loc);
      }
      continue;
    }

    // Divergent choice histories for the same runId: preserve BOTH runs!
    const scoreL = scoreW1Run(loc);
    const scoreC = scoreW1Run(cld);
    let primary = cld;
    let secondary = loc;
    if (scoreL > scoreC) {
      primary = loc;
      secondary = cld;
    } else if (scoreL === scoreC) {
      const tsL = parseTimestamp(loc.updatedAt) || parseTimestamp(loc.createdAt);
      const tsC = parseTimestamp(cld.updatedAt) || parseTimestamp(cld.createdAt);
      if (tsL > tsC) {
        primary = loc;
        secondary = cld;
      }
    }
    merged[id] = cloneObj(primary);
    pendingForks.push({ baseId: id, run: secondary });
  }

  const usedKeys = new Set(Object.keys(merged));
  for (const { baseId, run } of pendingForks) {
    const rootBase = canonicalBaseId(baseId, run);
    let matchedKey = null;
    let matchedRelation = null;

    for (const [existingKey, existingRun] of Object.entries(merged)) {
      if (!existingRun || typeof existingRun !== "object") continue;
      const isSameFamily =
        existingKey === rootBase ||
        existingKey === baseId ||
        existingKey.startsWith(`${rootBase}_fork_`) ||
        canonicalBaseId(existingKey, existingRun) === rootBase;
      if (!isSameFamily) continue;
      const rel = compareLineage(existingRun, run);
      if (rel === "equal" || rel === "local_prefix" || rel === "cloud_prefix") {
        matchedKey = existingKey;
        matchedRelation = rel;
        break;
      }
    }

    if (matchedKey) {
      const existingRun = merged[matchedKey];
      const winner = cloneObj(pickHigherRun(existingRun, run, matchedRelation));
      winner.id = matchedKey;
      if (matchedKey !== rootBase || existingRun.forkedFrom) {
        winner.forkedFrom = existingRun.forkedFrom || rootBase;
      }
      merged[matchedKey] = winner;
      continue;
    }

    const forkId = makeForkKey(rootBase, run, usedKeys);
    usedKeys.add(forkId);
    const forked = cloneObj(run);
    forked.id = forkId;
    forked.forkedFrom = rootBase;
    merged[forkId] = forked;
  }

  // Deduplicate any redundant prefix/equal forks within the same run family
  // (e.g. when a previously forked branch overtakes the primary slot in score).
  const byFamily = new Map();
  for (const [key, run] of Object.entries(merged)) {
    if (!run || typeof run !== "object") continue;
    const rootBase = canonicalBaseId(key, run);
    if (!byFamily.has(rootBase)) byFamily.set(rootBase, []);
    byFamily.get(rootBase).push(key);
  }
  for (const [rootBase, keys] of byFamily.entries()) {
    if (keys.length < 2) continue;
    // Put primary rootBase first so forks fold into primary when their lineages align.
    keys.sort((a, b) => (a === rootBase ? -1 : b === rootBase ? 1 : a.localeCompare(b)));
    const kept = [];
    for (const key of keys) {
      const candidate = merged[key];
      let folded = false;
      for (const keptKey of kept) {
        const existing = merged[keptKey];
        const rel = compareLineage(existing, candidate);
        if (rel === "equal" || rel === "local_prefix" || rel === "cloud_prefix") {
          const winner = cloneObj(pickHigherRun(existing, candidate, rel));
          winner.id = keptKey;
          if (keptKey !== rootBase || existing.forkedFrom) {
            winner.forkedFrom = existing.forkedFrom || rootBase;
          } else {
            delete winner.forkedFrom;
          }
          merged[keptKey] = winner;
          delete merged[key];
          folded = true;
          break;
        }
      }
      if (!folded) kept.push(key);
    }
  }

  return merged;
}

function isCustomComplete(k) {
  if (!k || typeof k !== "object") return false;
  if (k.streaming) return false;
  const hasPaths = Array.isArray(k.paths) && k.paths.length > 0;
  const hasEvents = k.events && typeof k.events === "object" && Object.keys(k.events).length > 0;
  return hasPaths || hasEvents;
}

function pickBetterCustom(loc, cld) {
  const locDone = isCustomComplete(loc);
  const cldDone = isCustomComplete(cld);
  if (locDone && !cldDone) return loc;
  if (cldDone && !locDone) return cld;
  const revL = Number(loc?.rev) || 0;
  const revC = Number(cld?.rev) || 0;
  if (revC !== revL) return revC > revL ? cld : loc;
  const tsL = parseTimestamp(loc?.updatedAt) || parseTimestamp(loc?.createdAt);
  const tsC = parseTimestamp(cld?.updatedAt) || parseTimestamp(cld?.createdAt);
  if (tsC !== tsL) return tsC > tsL ? cld : loc;
  const pathsL = Array.isArray(loc?.paths) ? loc.paths.length : 0;
  const pathsC = Array.isArray(cld?.paths) ? cld.paths.length : 0;
  return pathsC > pathsL ? cld : loc;
}

function mergeKeyedRecords(localObj, cloudObj, picker) {
  const l = (localObj && typeof localObj === "object" && !Array.isArray(localObj)) ? localObj : {};
  const c = (cloudObj && typeof cloudObj === "object" && !Array.isArray(cloudObj)) ? cloudObj : {};
  const out = {};
  const keys = new Set([...Object.keys(l), ...Object.keys(c)]);
  for (const k of keys) {
    if (l[k] && !c[k]) out[k] = cloneObj(l[k]);
    else if (c[k] && !l[k]) out[k] = cloneObj(c[k]);
    else if (l[k] && c[k]) out[k] = cloneObj(picker(l[k], c[k]));
  }
  return out;
}

function pickBetterCustomPath(loc, cld) {
  const evL = loc?.events && typeof loc.events === "object" ? Object.keys(loc.events).length : 0;
  const evC = cld?.events && typeof cld.events === "object" ? Object.keys(cld.events).length : 0;
  if (evL > 0 && evC === 0) return loc;
  if (evC > 0 && evL === 0) return cld;
  const revL = Number(loc?.rev) || 0;
  const revC = Number(cld?.rev) || 0;
  if (revC !== revL) return revC > revL ? cld : loc;
  const tsL = parseTimestamp(loc?.updatedAt) || parseTimestamp(loc?.createdAt);
  const tsC = parseTimestamp(cld?.updatedAt) || parseTimestamp(cld?.createdAt);
  if (tsC !== tsL) return tsC > tsL ? cld : loc;
  return evC > evL ? cld : loc;
}

function mergeContributions(localList, cloudList) {
  const lArr = Array.isArray(localList) ? localList : [];
  const cArr = Array.isArray(cloudList) ? cloudList : [];
  const byId = new Map();
  const order = [];
  for (const item of lArr) {
    if (!item || !item.id) continue;
    byId.set(item.id, cloneObj(item));
    order.push(item.id);
  }
  for (const item of cArr) {
    if (!item || !item.id) continue;
    if (!byId.has(item.id)) {
      byId.set(item.id, cloneObj(item));
      order.push(item.id);
    } else {
      const existing = byId.get(item.id);
      const tsE = parseTimestamp(existing.updatedAt) || parseTimestamp(existing.createdAt);
      const tsC = parseTimestamp(item.updatedAt) || parseTimestamp(item.createdAt);
      if (tsC > tsE) byId.set(item.id, cloneObj(item));
    }
  }
  return order.map(id => byId.get(id));
}

export function mergeW1CloudState(localStore, cloudState) {
  const local = (localStore && typeof localStore === "object") ? localStore : {};
  const cloud = (cloudState && typeof cloudState === "object") ? cloudState : {};

  return {
    ...cloneObj(local),
    runs: mergeW1Runs(local.runs, cloud.runs),
    custom: mergeKeyedRecords(local.custom, cloud.custom, pickBetterCustom),
    customPaths: mergeKeyedRecords(local.customPaths, cloud.customPaths, pickBetterCustomPath),
    contributions: mergeContributions(local.contributions, cloud.contributions),
  };
}
