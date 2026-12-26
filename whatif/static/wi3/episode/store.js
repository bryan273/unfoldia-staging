import {
  calendar,
  checksum,
  canonical,
  dailyLimit,
  demo,
  empty,
  execute,
  fields,
  promote,
  seedDemo,
  storyFor,
  executeS03,
  seedS03,
} from "./commands.js";
import { check, freeze, reduceEpisode } from "./reducer.js";
import { reduceS03 } from "./s03_engine.js";
import { firstFrame } from "./media.js";

const tables =
  "profile packages runs active events unlocks days ledger owned bibles jobs assets outbox meta".split(
    " ",
  );
const uuid = () => crypto.randomUUID();
function database() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("wi3", 1);
    req.onupgradeneeded = () =>
      tables.forEach((t) => req.result.createObjectStore(t));
    req.onerror = req.onblocked = () => reject(Error("storage"));
    req.onsuccess = () => resolve(req.result);
  });
}
// All reads and writes inside the callback are synchronous. Resolve only on commit.
function transaction(db, key, work, signal) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(tables, "readwrite"),
      store = (t) => tx.objectStore(t);
    const req = store("meta").get(key),
      backup = store("meta").get([...key, "verified"]);
    let result, error;
    const abort = () => {
      try {
        tx.abort();
      } catch {}
    };
    signal?.addEventListener("abort", abort, { once: true });
    const end = () => signal?.removeEventListener("abort", abort);
    backup.onsuccess = () => {
      try {
        check(!signal?.aborted, "session", 401);
        let value = req.result;
        if (value?.checksum && value.checksum !== checksum(value.data)) {
          const copy = backup.result;
          check(
            copy?.checksum && copy.checksum === checksum(copy.data),
            "corrupt",
          );
          store("meta").put({ at: Date.now(), checksum: value.checksum }, [
            ...key,
            "quarantine",
          ]);
          value = copy;
          store("meta").put(copy, key);
        }
        result = work(value, store);
      } catch (e) {
        error = e;
        abort();
      }
    };
    tx.oncomplete = () => {
      end();
      resolve(result);
    };
    tx.onabort = () => {
      end();
      reject(error || Error("storage"));
    };
  });
}
export async function guestOwner() {
  const db = await database();
  try {
    return await transaction(db, ["origin", "guest"], (id, s) => {
      if (!id) {
        id = "g:" + uuid();
        s("meta").put(id, ["origin", "guest"]);
      }
      return id;
    });
  } finally {
    db.close();
  }
}
function mirror(s, k, d, old) {
  const put = (t, x, ...id) => s(t).put(x, k.concat(id));
  put("profile", d.profile);
  for (const r of old?.runs || [])
    if (!d.runs.some((x) => x.runId === r.runId)) {
      s("runs").delete(k.concat(r.storyId, r.runId));
      for (const e of old.events.filter((x) => x.runId === r.runId))
        s("events").delete(k.concat(e.runId, e.seq));
    }
  for (const id of Object.keys(old?.active || {}))
    if (!d.active[id]) s("active").delete(k.concat(id));
  for (const sku of old?.owned || [])
    if (!d.owned.includes(sku)) s("owned").delete(k.concat("sample_gala", sku));
  for (const r of d.runs) put("runs", r, r.storyId, r.runId);
  for (const p of d.packages) put("packages", p, p.id, p.packageVersion);
  for (const t of ["days", "active"])
    for (const [id, x] of Object.entries(d[t])) put(t, x, id);
  for (const e of d.events) put("events", e, e.runId, e.seq);
  for (const x of d.unlocks) put("unlocks", x, x.storyId, x.chapterId);
  for (const x of d.ledger) put("ledger", x, x.receiptId);
  for (const sku of d.owned) put("owned", sku, "sample_gala", sku);
}
const hash = async (x) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(canonical(x)),
      ),
    ),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
export function openStore(identity, config) {
  const { mode, media, commandBase } = config;
  const me = identity.snapshot(),
    owner = me.owner || me.id,
    local = mode === "device";
  const zone = config.zone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  check(local || mode === "service", "mode");
  const loopback =
    location.hostname === "127.0.0.1" &&
    /^http:\/\/127\.0\.0\.1:\d+$/.test(commandBase);
  // No production host has been provisioned. Never send a live session to a fixture.
  if (!local)
    check(
      loopback &&
        config.fixtureSession &&
        me.verified &&
        owner.startsWith("u:"),
      "unprovisioned",
      503,
    );
  const token = () =>
    !local ? config.fixtureSession() : window.UnfoldiaAccountV2?.getToken();
  const initial = token();
  const ns =
    location.hostname === "staging.unfoldialab.com"
      ? "stage"
      : location.hostname === "unfoldialab.com"
        ? "prod"
        : new URL(".", document.baseURI).href;
  const k = [ns, owner, local ? "device" : commandBase];
  const abort = new AbortController(),
    { signal } = abort;
  const listeners = new Set(),
    channel =
      typeof BroadcastChannel === "function"
        ? new BroadcastChannel("wi3")
        : null;
  let view, db, timer, off, cloudTimer = null, cloudPulled = false, cloudDirty = false, cloudInFlight = false;
  const cloudConfig = () => {
    const api = window.UnfoldiaAccountV2;
    if (!api) return null;
    const enabled =
      window.__wiCloudSyncEnabled === true ||
      Boolean(api.cachedConfig?.()?.whatif_cloud_sync === true);
    if (!enabled || !api.ACCOUNT_URL) return null;
    return api;
  };
  const canCloudSync = () =>
    Boolean(
      local &&
        owner.startsWith("u:") &&
        me.verified === true &&
        navigator.onLine &&
        cloudConfig(),
    );
  async function cloudApi(op, payload, keepalive = false) {
    const api = cloudConfig();
    const tok = token();
    if (!api || !tok) return null;
    const visitor = api.getVisitorId ? api.getVisitorId() : "wi_user";
    const res = await fetch(api.ACCOUNT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-visitor-id": visitor,
        "x-session": tok,
      },
      body: JSON.stringify({ op, visitor, namespace: ns, ...payload }),
      keepalive: Boolean(keepalive),
      cache: "no-store",
      credentials: "omit",
    });
    if (!res.ok) return null;
    return res.json().catch(() => null);
  }
  function runProgressScore(r) {
    if (!r || typeof r !== "object") return 0;
    const ch = Number(r.chapter || 0);
    const comp = Array.isArray(r.completed) ? r.completed.length : 0;
    const seq = Number(r.seq || 0);
    return ch * 10000 + comp * 1000 + seq;
  }
  function mergeCloudData(localData, cloudData) {
    if (!cloudData || typeof cloudData !== "object") return null;
    if (cloudData.owner !== localData.owner) return null;
    const merged = structuredClone(localData);
    const localRev = Number(localData.revision || 0);
    const cloudRev = Number(cloudData.revision || 0);
    const cloudWinsMeta = cloudRev > localRev;
    let changed = false;

    // Union runs by runId, preferring higher progress score
    const runMap = new Map();
    for (const r of merged.runs || []) runMap.set(r.runId, r);
    for (const cr of cloudData.runs || []) {
      if (!cr?.runId) continue;
      const lr = runMap.get(cr.runId);
      if (!lr || runProgressScore(cr) > runProgressScore(lr)) {
        runMap.set(cr.runId, structuredClone(cr));
        changed = true;
      }
    }
    if (changed) merged.runs = Array.from(runMap.values());

    // Merge active map per storyId
    merged.active = { ...(merged.active || {}) };
    for (const [sid, rid] of Object.entries(cloudData.active || {})) {
      if (!merged.active[sid] || cloudWinsMeta) {
        if (merged.active[sid] !== rid && runMap.has(rid)) {
          merged.active[sid] = rid;
          changed = true;
        }
      }
    }

    // Union unlocks by storyId + chapterId
    const unlockKeys = new Set((merged.unlocks || []).map((u) => `${u.storyId}:${u.chapterId}`));
    for (const u of cloudData.unlocks || []) {
      const uk = `${u.storyId}:${u.chapterId}`;
      if (!unlockKeys.has(uk)) {
        merged.unlocks.push(structuredClone(u));
        unlockKeys.add(uk);
        changed = true;
      }
    }

    // Union owned SKUs
    const ownedSet = new Set(merged.owned || []);
    for (const sku of cloudData.owned || []) {
      if (!ownedSet.has(sku)) {
        merged.owned.push(sku);
        ownedSet.add(sku);
        changed = true;
      }
    }

    // Union ledger receipts
    const receiptIds = new Set((merged.ledger || []).map((x) => x.receiptId));
    for (const entry of cloudData.ledger || []) {
      if (entry?.receiptId && !receiptIds.has(entry.receiptId)) {
        merged.ledger.push(structuredClone(entry));
        receiptIds.add(entry.receiptId);
        changed = true;
      }
    }

    // Merge s03 state (runs, opened, cgs, purchases, days, byStory)
    if (cloudData.s03 && typeof cloudData.s03 === "object") {
      const cs = cloudData.s03;
      const ls = (merged.s03 =
        merged.s03 && typeof merged.s03 === "object"
          ? merged.s03
          : { runs: {}, active: null, opened: [], days: {}, cgs: [], purchases: [], starter: false });
      ls.runs = ls.runs && typeof ls.runs === "object" ? ls.runs : {};
      for (const [sid, cRun] of Object.entries(cs.runs || {})) {
        if (cRun && runProgressScore(cRun) > runProgressScore(ls.runs[sid])) {
          ls.runs[sid] = structuredClone(cRun);
          changed = true;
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
        const pIds = new Set(ls.purchases.map((p) => p?.receiptId));
        for (const p of cs.purchases) {
          if (p?.receiptId && !pIds.has(p.receiptId)) {
            ls.purchases.push(structuredClone(p));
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
            lSlot.vow = structuredClone(cSlot.vow);
            changed = true;
          }
        }
      }
      if (cs.starter && !ls.starter) {
        ls.starter = true;
        changed = true;
      }
    }

    if (cloudWinsMeta) {
      if (typeof cloudData.balance === "number" && cloudData.balance !== merged.balance) {
        merged.balance = cloudData.balance;
        changed = true;
      }
      if (cloudData.profile && typeof cloudData.profile === "object") {
        merged.profile = { ...(merged.profile || {}), ...cloudData.profile };
        changed = true;
      }
    }

    if (!changed) return null;
    merged.revision = Math.max(localRev, cloudRev) + 1;
    merged.cursor = Math.max(Number(merged.cursor || 0), Number(cloudData.cursor || 0), merged.revision);
    return merged;
  }
  async function pullCloudOnce() {
    if (cloudPulled || !canCloudSync()) return;
    cloudPulled = true;
    try {
      const out = await cloudApi("whatif_state_get", {});
      const remote = out && out.state ? out.state : null;
      if (!remote || signal.aborted) return;
      const updated = await tx((box, s, save) => {
        const merged = mergeCloudData(box.data, remote);
        if (!merged) return null;
        save(merged);
        return merged;
      });
      if (updated && !signal.aborted) {
        publish(updated, []);
        emit();
      }
    } catch {
      // Graceful offline / unprovisioned fallback to IndexedDB
    }
  }
  async function flushCloudPush(keepalive = false) {
    if (!cloudDirty || !canCloudSync() || (cloudInFlight && !keepalive)) return;
    clearTimeout(cloudTimer);
    cloudTimer = null;
    cloudDirty = false;
    cloudInFlight = true;
    try {
      const snap = await tx((box) => structuredClone(box.data));
      if (!snap || signal.aborted) return;
      await cloudApi("whatif_state_put", { state: snap }, keepalive);
    } catch {
      cloudDirty = true;
    } finally {
      cloudInFlight = false;
    }
  }
  function scheduleCloudPush() {
    if (!canCloudSync()) return;
    cloudDirty = true;
    clearTimeout(cloudTimer);
    cloudTimer = setTimeout(() => {
      flushCloudPush(false);
    }, 1500);
  }
  function emit() {
    for (const fn of listeners) fn(view);
  }
  function close() {
    if (signal.aborted) return;
    if (cloudDirty) flushCloudPush(true);
    view = null;
    abort.abort();
    db?.close();
    channel?.close();
    clearTimeout(timer);
    clearTimeout(cloudTimer);
    off?.();
    emit();
    listeners.clear();
  }
  function guard() {
    const x = identity.snapshot();
    check(
      !signal.aborted &&
        owner === (x.owner || x.id) &&
        me.epoch === x.epoch &&
        token() === initial &&
        !x.pending &&
        (owner.startsWith("g:")
          ? local
          : owner.startsWith("u:") && x.verified === true && initial),
      "session",
      401,
    );
  }
  const ready = (async () => {
    guard();
    if (owner.startsWith("g:"))
      check((await guestOwner()) === owner, "guest", 401);
    guard();
    db = await database();
    if (signal.aborted) db.close();
    guard();
  })();
  ready.catch(() => {});
  const tx = async (fn) => {
    await ready;
    guard();
    const out = await transaction(
      db,
      k,
      (box, s) => {
        guard();
        box ??= { data: empty(owner), pending: [], acks: [] };
        check(box.data.owner === owner, "partition", 403);
        const save = (d = box.data) => {
          if (d.owner !== owner || d.cursor < box.data.cursor)
            check(false, "stale", 409);
          mirror(s, k, d, box.data);
          box.data = d;
          box.checksum = checksum(d);
          s("meta").put(box, k);
          s("meta").put(box, k.concat("verified"));
        };
        return fn(box, s, save);
      },
      signal,
    );
    guard();
    return out;
  };
  function publish(data, pending, offline = false) {
    guard();
    if (view && view.cursor > data.cursor) return view;
    const looks = {};
    for (const r of data.runs)
      looks[r.storyId] ??= { portraitId: r.portraitId, name: r.name };
    view = freeze({
      ...data,
      runs: data.runs.map((r) => ({
        ...r,
        availableActions: [
          "history",
          "fork",
          "restart",
          "archive",
          "export",
          "delete",
        ],
      })),
      looks,
      mode,
      ...(local && { pricing: demo.pricing, demo: true }),
      pending: pending.length,
      offline,
    });
    clearTimeout(timer);
    const delay = Date.parse(data.resetAt) - Date.now();
    if (delay > 0) timer = setTimeout(refresh, delay + 100);
    return view;
  }
  async function request(path, q) {
    guard();
    const res = await fetch(commandBase + path, {
      method: q ? "POST" : "GET",
      body: q ? JSON.stringify(q) : undefined,
      headers: {
        "x-session": token(),
        ...(q ? { "Content-Type": "application/json" } : {}),
      },
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.any([
        signal,
        AbortSignal.timeout(config.timeout || 12000),
      ]),
    });
    guard();
    const json = await res.json();
    guard();
    check(res.ok, json.error || "service", res.status);
    check(
      Number.isSafeInteger(json.cursor) &&
        json.revision === json.cursor &&
        (!q
          ? json.owner === owner && Array.isArray(json.runs)
          : Object.hasOwn(json, "checkpoint")),
      "response",
      503,
    );
    return json;
  }
  function seedStageGrant(d, time) {
    if (ns !== "stage" || d.balance == null) return false;
    const who = `${me.username || ""} ${me.name || ""}`.toLowerCase();
    const qs = new URLSearchParams(location.search);
    const wanted =
      (me.verified &&
        (who.includes("phngocanh") || who.includes("phnngocanh"))) ||
      qs.get("stageCoins") === "100000";
    if (!wanted) return false;
    if (d.ledger.some((x) => x.receiptId === "stage-qa-grant-100k"))
      return false;
    const amount = 100000;
    d.ledger.push({
      receiptId: "stage-qa-grant-100k",
      amount,
      before: d.balance,
      after: d.balance + amount,
      currency: "Coin",
      priceVersion: "stage-qa",
      reason: "stage_qa_grant",
      time,
    });
    d.balance += amount;
    return true;
  }
  async function read() {
    if (local || !navigator.onLine) {
      const snap = await tx((box, s, save) => {
        const { data, pending } = box;
        if (local) {
          calendar(data, zone, Date.now(), dailyLimit.device);
          const nowIso = new Date().toISOString();
          const a = seedDemo(data, nowIso);
          const g = seedStageGrant(data, nowIso);
          if (a || g) save();
        }
        return { data, pending };
      });
      const out = publish(snap.data, snap.pending, !local);
      if (local && canCloudSync() && !cloudPulled) {
        pullCloudOnce().catch(() => {});
      }
      return out;
    }
    const d = await request(
      "/snapshot?after=" +
        (view?.cursor || 0) +
        "&zone=" +
        encodeURIComponent(zone),
    );
    const pending = await tx((b, s, save) => {
      save(d);
      return b.pending;
    });
    return publish(d, pending);
  }
  function notify() {
    channel?.postMessage({ revision: view.revision });
    emit();
  }
  async function refresh() {
    try {
      const before = view;
      await read();
      if (
        view.revision !== before?.revision ||
        view.resetAt !== before?.resetAt ||
        view.offline !== before?.offline
      )
        emit();
    } catch (e) {
      if (e.status === 401) close();
    }
  }
  function remember(b, s, q, digest, result) {
    if (q.action === "deleteSession")
      for (const x of b.acks)
        if (x.result?.runId === q.runId) {
          delete x.result;
          x.deleted = true;
        }
    b.acks.push({ id: q.commandId, digest, result });
    b.pending = b.pending.filter((x) => x.q.commandId !== q.commandId);
    s("outbox").delete(k.concat(q.commandId));
  }
  async function transmit({ q, digest }) {
    let result;
    try {
      result = await request("/commands", q);
    } catch (e) {
      if (e.status === 401) close();
      else if ([400, 403, 404, 409, 422, 429].includes(e.status)) {
        await tx((b, s, save) => {
          b.pending = b.pending.filter((x) => x.q.commandId !== q.commandId);
          s("outbox").delete(k.concat(q.commandId));
          save();
        });
        await refresh();
      }
      throw e;
    }
    const d = await request(
      "/snapshot?after=" + result.cursor + "&zone=" + encodeURIComponent(zone),
    );
    check(d.cursor >= result.cursor, "stale", 409);
    const pending = await tx((b, s, save) => {
      if (!b.acks.some((x) => x.id === q.commandId))
        remember(b, s, q, digest, result);
      save(d);
      return b.pending;
    });
    publish(d, pending);
    notify();
    return freeze(result);
  }
  async function resume() {
    await read();
    const pending = await tx((b) => b.pending);
    for (const intent of pending) await transmit(intent);
    return view;
  }
  async function command(action, input = {}) {
    try {
      guard();
      const data = view || (await read());
      const commandId = input.commandId || uuid();
      const digest = await hash({ action, ...input, commandId });
      const hit = await tx(
        (b) =>
          b.acks.find((x) => x.id === commandId) ||
          b.pending.find((x) => x.q.commandId === commandId),
      );
      if (hit) {
        check(hit.digest === digest, "reused", 409);
        check(!hit.deleted, "deleted", 409);
        return hit.result ? freeze(hit.result) : await transmit(hit);
      }
      const r = ["begin", "updatePreferences"].includes(action)
        ? null
        : data.runs.find(
            (x) => x.runId === (input.runId || data.active[input.storyId]),
          );
      const q = {
        action,
        commandId,
        expectedRevision: input.expectedRevision ?? data.revision,
        zone,
        storyId: input.storyId ?? r?.storyId,
        runId: r?.runId,
        packageVersion: input.packageVersion ?? r?.packageVersion,
        chapterId: input.chapterId ?? r?.chapterId,
        sceneId: r?.sceneId,
        beatId: r?.beatId,
        value: Object.fromEntries(
          fields[action]
            .filter((f) => input[f] !== undefined)
            .map((f) => [f, input[f]]),
        ),
      };
      if (action === "begin")
        await firstFrame(
          media,
          storyFor(data, q.storyId, q.packageVersion),
          q.chapterId,
        );
      guard();
      if (!local)
        check(
          navigator.onLine || (action === "advance" && q.value.offset),
          "offline",
          503,
        );
      const intent = { q, digest, created: Date.now() };
      const commit = await tx((b, s, save) => {
        const prior = b.acks.find((x) => x.id === commandId);
        if (prior) {
          check(prior.digest === digest, "reused", 409);
          check(!prior.deleted, "deleted", 409);
          return { result: prior.result };
        }
        check(!b.pending.length, "pending", 409);
        check(b.data.revision === q.expectedRevision, "stale", 409);
        if (!local) {
          b.pending.push(intent);
          s("outbox").put(intent, k.concat(commandId));
          save();
          return null;
        }
        const d = structuredClone(b.data);
        seedDemo(d, new Date().toISOString());
        const result = execute(d, q, {
          now: Date.now(),
          uuid,
          pricing: demo.pricing,
          limit: dailyLimit.device,
          frameReady: () => true,
        });
        remember(b, s, q, digest, result);
        save(d);
        return { result, d };
      });
      if (!local && !commit) {
        check(navigator.onLine, "pending", 503);
        return await transmit(intent);
      }
      if (commit.d) {
        publish(commit.d, []);
        notify();
        scheduleCloudPush();
      }
      return freeze(commit.result);
    } catch (e) {
      if (e.status === 409) await refresh();
      return {
        ok: false,
        error: e.status ? e.code : "unavailable",
        status: e.status || 503,
        resetAt: view?.resetAt,
      };
    }
  }
  async function importLegacy({ consent, storyId }) {
    guard();
    check(local && consent === true, "consent", 403);
    const scope = owner.startsWith("g:") ? "guest" : owner.slice(2);
    const key = "wi_v2_episodes_" + scope;
    const old = JSON.parse(localStorage.getItem(key) || "{}")?.runs?.[storyId];
    check(old?.storyId === storyId, "missing", 404);
    // A reviewed mapping pins every visited stable ID and the source checksum.
    // Legacy beat indices alone cannot establish equivalence.
    const source = await hash(old),
      mapping = config.legacyMappings?.[source];
    guard();
    if (!mapping) return { ok: false, error: "incompatible", href: "../v2/" };
    const d = await tx((box, s, save) => {
      const d = structuredClone(box.data);
      d.imports ??= {};
      if (d.imports[source]) return d;
      const p = storyFor(d, storyId, mapping.packageVersion);
      check(
        mapping.chapterId === old.chapterId &&
          mapping.portraitId === old.portrait,
        "mapping",
      );
      const runId = uuid();
      let state = null;
      for (const step of mapping.steps) {
        check(
          ["begin", "inspect", "advance", "choose", "complete"].includes(
            step.action,
          ),
          "migration",
        );
        const out = reduceEpisode(p, state, {
          action: step.action,
          commandId: uuid(),
          runId,
          chapterId: old.chapterId,
          value:
            step.action === "begin"
              ? { name: old.name, portraitId: old.portrait, prefs: old.prefs }
              : { id: step.id },
        });
        state = out.state;
        check(
          state.sceneId === step.sceneId && state.beatId === step.beatId,
          "mapping",
        );
        d.events.push({
          ...out.event,
          previousRevision: d.revision,
          time: new Date().toISOString(),
          stateDigest: checksum(state),
        });
      }
      check(
        state?.sceneId === old.sceneId &&
          mapping.beatIndex === old.beatIdx &&
          !!old.complete === (state.status === "completed"),
        "mapping",
      );
      d.imports[source] = { runId, source: key };
      d.runs.unshift({ ...state, lastSaved: new Date().toISOString() });
      d.active[storyId] = runId;
      d.cursor = ++d.revision;
      save(d);
      return d;
    });
    publish(d, []);
    notify();
    return { runId: d.imports[source].runId };
  }
  async function promoteChapter(p) {
    check(local, "service review required", 503);
    const d = await tx((b, s, save) => {
      const next = structuredClone(b.data);
      promote(next, p);
      save(next);
      return next;
    });
    publish(d, []);
    notify();
  }
  // Story 03 keeps its run, chapter openings, CGs and receipts inside the same
  // owner partition, so it saves and resumes with everything else in IDB wi3.
  async function s03(graph, action, value = {}, input = {}) {
    try {
      guard();
      check(local, "service review required", 503);
      check(
        typeof graph?.storyId === "string" &&
          (graph.storyId === "story03" || /^w2_[a-z0-9_]+$/.test(graph.storyId)),
        "story",
        400,
      );
      const commandId = input.commandId || uuid();
      const commit = await tx((b, s, save) => {
        const prior = b.acks.find((x) => x.id === commandId);
        if (prior) return { result: prior.s03Json ? JSON.parse(prior.s03Json) : prior.result };
        const d = structuredClone(b.data);
        calendar(d, zone, Date.now(), dailyLimit.device);
        const nowIso = new Date().toISOString();
        seedDemo(d, nowIso);
        seedS03(d, nowIso);
        seedStageGrant(d, nowIso);
        const result = executeS03(
          d,
          { action, value },
          { graph, reduce: reduceS03, now: Date.now(), uuid, zone },
        );
        // Keep existing replayable replies, including those written before
        // Act II. Encode legacy objects once to reduce structured cloning.
        for (const ack of b.acks) {
          if (ack.result?.checkpoint?.schema !== "s03") continue;
          ack.s03Json = JSON.stringify(ack.result);
          delete ack.result;
        }
        // Only caller-supplied keys can be retried. A local tap's generated
        // UUID never leaves the transaction. Keep its receipt and revision
        // in the same 400-entry window, not a second copy of the whole run.
        const ack = { id: commandId, digest: action };
        if (input.commandId) ack.s03Json = JSON.stringify(result);
        else ack.result = { ok: true, revision: result.revision, balance: result.balance,
          receiptId: result.receiptId };
        b.acks.push(ack);
        if (b.acks.length > 400) b.acks.splice(0, b.acks.length - 400);
        save(d);
        return { result, d };
      });
      if (commit.d) {
        publish(commit.d, []);
        notify();
        scheduleCloudPush();
      }
      return freeze(commit.result);
    } catch (e) {
      return {
        ok: false,
        error: e.status ? e.code : e.code || "unavailable",
        status: e.status || 503,
        resetAt: view?.resetAt,
      };
    }
  }
  // Seeds the Story 03 demo wallet on first visit, without any other change.
  async function s03Seed() {
    guard();
    if (!local) return read();
    const d = await tx((b, s, save) => {
      const next = structuredClone(b.data);
      calendar(next, zone, Date.now(), dailyLimit.device);
      const nowIso = new Date().toISOString();
      const a = seedDemo(next, nowIso);
      const c = seedS03(next, nowIso);
      const g = seedStageGrant(next, nowIso);
      if (a || c || g) save(next);
      return b.data;
    });
    return publish(d, []);
  }
  off = identity.subscribe(close);
  if (channel) channel.onmessage = () => refresh();
  window.addEventListener("wi:account-change", close, { signal });
  window.addEventListener(
    "storage",
    (e) => {
      if (!e.key || ["pe-session", "unfoldia_session"].includes(e.key)) close();
    },
    { signal },
  );
  window.addEventListener(
    "online",
    () =>
      resume()
        .then(emit)
        .catch(() => {}),
    { signal },
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) flushCloudPush(true);
      else refresh();
    },
    { signal },
  );
  window.addEventListener(
    "pagehide",
    () => {
      flushCloudPush(true);
    },
    { signal },
  );
  window.addEventListener(
    "focus",
    () => {
      try {
        guard();
      } catch {
        close();
      }
    },
    { signal },
  );
  function peek() {
    if (!view || signal.aborted) return null;
    if (view.resetAt && Date.now() >= Date.parse(view.resetAt)) return null;
    return view;
  }
  config.signal?.addEventListener("abort", close, { once: true });
  return Object.freeze({
    peek,
    read,
    close,
    resume,
    importLegacy,
    promoteChapter,
    s03,
    s03Seed,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    ...Object.fromEntries(
      Object.keys(fields).map((action) => [action, (x) => command(action, x)]),
    ),
  });
}
