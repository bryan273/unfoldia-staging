import { s03Current, s03NextChapter, s03Resume, memoryPartner } from "./s03_engine.js";
import { check, reduceEpisode, validateRevision } from "./reducer.js";
import { getStory, normalizePreferences } from "../catalogue/packages.js";
import { debitChoiceOnce } from "./wi3_coin_idempotency_guard.js";

export const fields = {
  begin: ["portraitId", "name", "prefs"],
  advance: ["offset"],
  inspect: ["id"],
  choose: ["id"],
  equip: ["sku"],
  confirmPurchase: ["sku", "priceVersion"],
  complete: [],
  pause: [],
  fork: ["fromSeq"],
  archive: ["confirm"],
  deleteSession: ["confirm"],
  updatePreferences: ["prefs"],
};
export const canonical = (x) =>
  JSON.stringify(x, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v,
  );
export function empty(owner) {
  return {
    schema: 1,
    owner,
    revision: 0,
    cursor: 0,
    profile: { preferences: normalizePreferences(), overrides: {} },
    runs: [],
    active: {},
    packages: [],
    events: [],
    unlocked: {},
    unlocks: [],
    days: {},
    owned: [],
    ledger: [],
    balance: null,
    tombstones: [],
  };
}
// Service authority keeps 3. A device profile covers every built-in sample Ch1.
export const dailyLimit = { service: 3, device: 4 };
// Device mode previews the cosmetic economy with demo coins kept on this device.
// They are never synced, sold or converted. Service mode stays authoritative.
export const demo = Object.freeze({
  balance: 50,
  pricing: Object.freeze({
    version: "demo1",
    prices: Object.freeze({
      gala_outfit_tier5: 5,
      gala_outfit_tier10: 10,
      gala_outfit_tier20: 20,
    }),
  }),
});
export function seedDemo(d, time) {
  if (d.balance != null) return false;
  d.balance = demo.balance;
  d.ledger.push({
    receiptId: "demo-starter",
    amount: demo.balance,
    before: 0,
    after: demo.balance,
    currency: "Coin",
    priceVersion: demo.pricing.version,
    reason: "demo_starter",
    time,
  });
  return true;
}
export function calendar(d, zone, now, limit = dailyLimit.service) {
  let fmt;
  try {
    fmt = new Intl.DateTimeFormat("sv-SE", {
      timeZone: d.zone || zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  } catch {
    check(false, "zone");
  }
  d.zone = fmt.resolvedOptions().timeZone;
  const today = fmt.format(now);
  let low = now,
    high = now + 36 * 3600000;
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    if (fmt.format(mid) === today) low = mid;
    else high = mid;
  }
  d.resetAt = new Date(high).toISOString();
  d.limit = limit;
  d.remaining = Math.max(0, limit - (d.days[today]?.ids.length || 0));
  return today;
}
function shape(o, keys) {
  check(
    o &&
      typeof o === "object" &&
      !Array.isArray(o) &&
      Object.keys(o).every((k) => keys.includes(k)),
    "fields",
    400,
  );
}
export function validateCommand(q) {
  shape(q, [
    "action",
    "commandId",
    "runId",
    "storyId",
    "packageVersion",
    "expectedRevision",
    "chapterId",
    "sceneId",
    "beatId",
    "value",
    "zone",
  ]);
  check(
    typeof q.commandId === "string" &&
      /^[\w-]{1,100}$/.test(q.commandId) &&
      typeof q.action === "string" &&
      Object.hasOwn(fields, q.action) &&
      Number.isSafeInteger(q.expectedRevision),
    "command",
    400,
  );
  shape(q.value, fields[q.action]);
  if (q.zone != null)
    check(
      typeof q.zone === "string" &&
        /^[A-Za-z][A-Za-z0-9_+/-]{0,79}$/.test(q.zone),
      "zone",
    );
  if (q.action === "advance" && q.value.offset !== undefined)
    check(Number.isSafeInteger(q.value.offset), "offset");
  check(
    q.storyId == null ||
      (typeof q.storyId === "string" &&
        /^[\w-]+$/.test(q.storyId) &&
        !(q.storyId in Object.prototype)),
    "story",
  );
  if (q.action === "begin" || q.action === "updatePreferences") {
    shape(q.value.prefs || {}, Object.keys(normalizePreferences()));
    check(
      q.value.name == null ||
        (typeof q.value.name === "string" && q.value.name.length <= 500),
      "name",
    );
  }
}
export function storyFor(d, id, version) {
  const p = getStory(id, version, { id: d.owner, packages: d.packages });
  check(p && p.packageVersion === version, "missing", 404);
  return validateRevision(p);
}
export function promote(d, record) {
  check(
    record?.owner === d.owner &&
      record.visibility === "private" &&
      record.status === "published",
    "private",
    403,
  );
  validateRevision(record);
  check(
    !d.packages.some(
      (x) => x.id === record.id && x.packageVersion === record.packageVersion,
    ),
    "immutable",
    409,
  );
  d.packages.push(structuredClone(record));
  d.cursor = ++d.revision;
}
// Only the host supplies clock, UUID, approved package readiness and pricing.
export function execute(
  d,
  q,
  { now, uuid, pricing, frameReady, limit = dailyLimit.service },
) {
  validateCommand(q);
  const { action, storyId: id, packageVersion, chapterId, value: v } = q;
  check(q.expectedRevision === d.revision, "stale", 409);
  const date = calendar(d, q.zone, now, limit),
    time = new Date(now).toISOString();
  let run = d.runs.find((x) => x.runId === q.runId),
    receiptId;
  const append = (p, prev, cmd) => {
    const { event, state } = reduceEpisode(p, prev, cmd);
    const next = { ...state, lastSaved: time };
    d.events.push({
      ...event,
      time,
      stateDigest: checksum(state),
      previousRevision: d.revision,
      offset: cmd.value.offset,
      sku: cmd.value.sku,
    });
    d.runs = d.runs.filter((x) => x.runId !== next.runId);
    d.runs.unshift(next);
    return next;
  };
  if (action === "updatePreferences") {
    const prefs = normalizePreferences(v.prefs);
    if (id) {
      check(
        getStory(id, null, { id: d.owner, packages: d.packages }),
        "missing",
        404,
      );
      d.profile.overrides[id] = prefs;
    } else d.profile.preferences = prefs;
    for (const x of [...d.runs])
      if (x.status === "active" && (!id || x.storyId === id)) {
        append(storyFor(d, x.storyId, x.packageVersion), x, {
          ...q,
          commandId: q.commandId + "-" + x.runId,
          value: { prefs },
        });
      }
    run = null;
  } else if (action === "deleteSession") {
    check(run && run.storyId === id, "missing", 404);
    check(v.confirm === true, "confirm");
    d.runs = d.runs.filter((x) => x !== run);
    d.events = d.events.filter((x) => x.runId !== q.runId);
    if (d.active[id] === q.runId) delete d.active[id];
    d.tombstones.push({ runId: q.runId, time });
    run = null;
  } else {
    const p = storyFor(d, id, packageVersion);
    if (action === "begin") {
      const c = p.chapters.find((x) => x.chapterId === chapterId);
      check(c && frameReady?.(p, c), "frame");
      check(
        p.chapters
          .filter((x) => x.order < c.order)
          .every((x) =>
            d.runs.some(
              (r) => r.storyId === id && r.completed.includes(x.chapterId),
            ),
          ),
        "prerequisite",
      );
      check(!q.runId, "run");
      const bank = (d.unlocked[id] ??= []);
      if (!bank.includes(chapterId)) {
        if (!d.remaining)
          throw Object.assign(new Error("exhausted"), {
            status: 429,
            code: "exhausted",
            resetAt: d.resetAt,
          });
        const day = (d.days[date] ??= {
          zone: d.zone,
          limit,
          policy: 1,
          ids: [],
        });
        day.ids.push([id, chapterId]);
        bank.push(chapterId);
        d.remaining--;
        d.unlocks.push({
          storyId: id,
          chapterId,
          date,
          zone: d.zone,
          eventId: q.commandId,
          time,
        });
      }
      run = append(p, null, { ...q, runId: uuid() });
    } else {
      check(run && run.storyId === id, "missing", 404);
      check(
        run.packageVersion === packageVersion &&
          run.chapterId === chapterId &&
          run.sceneId === q.sceneId &&
          run.beatId === q.beatId,
        "stale",
        409,
      );
      if (action === "archive") check(v.confirm === true, "confirm");
      if (action === "equip" || action === "confirmPurchase") {
        const item = p.chapters
          .find((c) => c.chapterId === chapterId)
          .scenes.flatMap((x) => x.wardrobeOptions || [])
          .find((x) => x.id === v.sku);
        check(id === "sample_gala" && item, "wardrobe");
        const owned = d.owned.includes(item.id);
        if (action === "equip")
          check(!item.cost || (pricing && owned), "unowned", 403);
        else {
          check(pricing && item.cost > 0, "disabled", 403);
          check(!owned, "owned", 409);
          check(v.priceVersion === pricing.version, "reprice", 409);
          const cost = pricing.prices[item.id];
          check(
            Number.isSafeInteger(cost) && cost > 0 && d.balance >= cost,
            "insufficient",
          );
          receiptId = uuid();
          d.ledger.push({
            receiptId,
            storyId: id,
            sku: item.id,
            amount: -cost,
            before: d.balance,
            after: d.balance - cost,
            currency: "Coin",
            priceVersion: pricing.version,
            reason: "cosmetic",
            time,
          });
          d.balance -= cost;
          d.owned.push(item.id);
        }
      }
      if (action === "fork" && v.fromSeq != null && v.fromSeq !== run.seq) {
        // Replay only transitions from this owner's immutable event stream.
        const rows = d.events.filter(
          (e) => e.runId === run.runId && e.seq <= v.fromSeq,
        );
        check(
          Number.isSafeInteger(v.fromSeq) &&
            rows.length === v.fromSeq &&
            rows[0]?.action === "begin",
          "checkpoint",
        );
        let saved = null;
        for (const e of rows) {
          const ignored = [
            "confirmPurchase",
            "equip",
            "updatePreferences",
            "archive",
          ].includes(e.action);
          saved = reduceEpisode(p, saved, {
            action: ignored ? "pause" : e.action,
            commandId: e.eventId,
            runId: run.runId,
            chapterId: run.chapterId,
            value:
              e.action === "begin"
                ? {
                    portraitId: run.portraitId,
                    name: run.name,
                    prefs: run.prefs,
                  }
                : { id: e.id, offset: e.offset },
          }).state;
        }
        run = { ...saved, routes: run.routes, outfit: run.outfit };
      }
      run = append(p, run, {
        ...q,
        newRunId: action === "fork" ? uuid() : undefined,
      });
    }
    if (action === "archive") {
      if (d.active[id] === run.runId) delete d.active[id];
    } else d.active[id] = run.runId;
  }
  d.cursor = ++d.revision;
  return {
    revision: d.revision,
    cursor: d.cursor,
    checkpoint: run || null,
    runId: run?.runId,
    remaining: d.remaining,
    resetAt: d.resetAt,
    balance: d.balance,
    owned: [...d.owned],
    receiptId,
  };
}

// Detect accidental corruption synchronously inside the IDB transaction.
// The service independently computes SHA-256. This checksum grants no authority.
export function checksum(value) {
  let h = 2166136261;
  for (const c of canonical(value))
    h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return (h >>> 0).toString(16);
}

// ---------------------------------------------------------------------------
// Story 03 economy. Three free chapter openings per local day, counted per
// chapter, plus a coin unlock to read ahead. Coin choices are optional and
// every one of them keeps a free sibling. Replays and resumes never charge.
// ---------------------------------------------------------------------------
export const s03Economy = Object.freeze({
  freePerDay: 3,
  chapterCoins: 20,
  starterDemo: 70,
  priceVersion: "s03demo1",
  coinChoices: Object.freeze({ 4: 30, 8: 25, 12: 30, 21: 35, 25: 30, 30: 30, 35: 35, 40: 40 }),
});
export function s03Empty() {
  return { runs: {}, active: null, opened: [], days: {}, cgs: [], purchases: [], starter: false };
}
// Device mode tops the demo wallet up once so every Story 03 coin path can be tried.
export function seedS03(d, time) {
  d.s03 ??= s03Empty();
  if (d.s03.starter || d.balance == null) return false;
  d.s03.starter = true;
  const amount = s03Economy.starterDemo;
  d.ledger.push({
    receiptId: "demo-starter-s03",
    storyId: "story03",
    amount,
    before: d.balance,
    after: d.balance + amount,
    currency: "Coin",
    priceVersion: s03Economy.priceVersion,
    reason: "demo_starter",
    time,
  });
  d.balance += amount;
  return true;
}
export function s03Day(zone, now) {
  let fmt;
  try {
    fmt = new Intl.DateTimeFormat("sv-SE", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  } catch {
    check(false, "zone");
  }
  return fmt.format(now);
}
export function s03Allowance(d, zone, now) {
  const s = d.s03 || s03Empty();
  const day = s03Day(d.zone || zone, now);
  const used = s.days[day]?.length || 0;
  return {
    day,
    used,
    limit: s03Economy.freePerDay,
    remaining: Math.max(0, s03Economy.freePerDay - used),
  };
}
function s03Slot(s, storyId) {
  if (!storyId || storyId === "story03") return s;
  s.byStory ??= {};
  s.byStory[storyId] ??= { opened: [], cgs: [], endings: [] };
  return s.byStory[storyId];
}
function s03Charge(d, amount, sku, time, uuid, storyId = "story03") {
  check(Number.isSafeInteger(amount) && amount > 0, "price");
  check(d.balance != null && d.balance >= amount, "insufficient", 402);
  const receiptId = uuid();
  d.ledger.push({
    receiptId,
    storyId,
    sku,
    amount: -amount,
    before: d.balance,
    after: d.balance - costOr(amount),
    currency: "Coin",
    priceVersion: s03Economy.priceVersion,
    reason: sku.includes("_chapter_") ? "chapter_unlock" : "coin_choice",
    time,
  });
  d.balance -= amount;
  d.s03.purchases.push({ storyId, sku, amount, receiptId, time });
  return receiptId;
}
function costOr(n) { return n; }
// Opening a chapter the first time uses one free opening, or coins when the
// player chose to read ahead. Opened chapters stay open for good per story.
function s03Open(d, n, { zone, now, time, uuid, useCoins, storyId = "story03" }) {
  const s = d.s03;
  const slot = s03Slot(s, storyId);
  if (slot.opened.includes(n)) return { via: "owned" };
  const a = s03Allowance(d, zone, now);
  const dayToken = storyId === "story03" ? n : `${storyId}:${n}`;
  if (a.remaining > 0 && !useCoins) {
    (s.days[a.day] ??= []).push(dayToken);
    slot.opened.push(n);
    return { via: "free" };
  }
  if (!useCoins)
    throw Object.assign(new Error("exhausted"), {
      status: 429,
      code: "exhausted",
      resetAt: d.resetAt,
    });
  const prefix = storyId === "story03" ? "s03" : storyId;
  const receiptId = s03Charge(d, s03Economy.chapterCoins, prefix + "_chapter_" + n, time, uuid, storyId);
  slot.opened.push(n);
  return { via: "coins", receiptId };
}
/**
 * Executes one Story 03 command against the profile data `d`.
 * Actions: begin, advance, choose, gameplay, nextChapter, unlockChapter, restart.
 * `graph` is the validated Slice A graph and `reduce` the reduceS03 reducer.
 */
export function executeS03(d, q, { graph, reduce, now, uuid, zone }) {
  check(q && typeof q.action === "string", "command", 400);
  d.s03 ??= s03Empty();
  const s = d.s03,
    v = q.value || {},
    time = new Date(now).toISOString();
  const storyId = graph.storyId;
  const slot = s03Slot(s, storyId);
  let run = s03Resume(graph, s.runs[storyId]) || null,
    receiptId,
    opened;
  const env = { zone, now, time, uuid, useCoins: v.useCoins === true, storyId };
  const commit = (out) => {
    const previous = run;
    run = { ...out.state, lastSaved: time };
    s.runs[storyId] = run;
    s.active = run.runId;
    if (run.status === "completed" && run.flags.ENDING) {
      slot.endings ??= [];
      if (!slot.endings.includes(run.flags.ENDING)) slot.endings.push(run.flags.ENDING);
    }
    for (const cg of run.cgs) if (!slot.cgs.includes(cg)) slot.cgs.push(cg);
    // Remember the cast when the actual scene unlocks. A legacy run may be
    // replaced on restart, so take its route snapshot before it disappears.
    if (storyId === "story03") {
      for (const cg of ["CG_S03_10", "CG_S03_17"]) {
        if (!s.cgs.includes(cg)) continue;
        const unlocked = run.cgs.includes(cg) && !previous?.cgs.includes(cg);
        if (unlocked || !s.memoryCast?.[cg]) {
          const owner = unlocked || run.cgs.includes(cg) ? run : previous;
          if (owner?.cgs.includes(cg)) (s.memoryCast ??= {})[cg] = memoryPartner(cg, owner);
        }
      }
    }
    return out;
  };
  let out;
  switch (q.action) {
    case "begin":
    case "restart": {
      if (q.action === "begin") check(!run || run.status === "archived", "run", 409);
      delete slot.crossroads;
      delete slot.vow;
      opened = s03Open(d, 1, env);
      if (opened.receiptId) receiptId = opened.receiptId;
      out = commit(
        reduce(graph, null, {
          action: "begin",
          runId: uuid(),
          value: { mcId: v.mcId, name: v.name, lang: v.lang },
        }),
      );
      break;
    }
    case "unlockChapter": {
      check(run, "missing", 404);
      const n = v.chapter ?? s03NextChapter(graph, run);
      check(Number.isInteger(n) && graph.chapters.some((c) => c.chapter === n), "chapter");
      opened = s03Open(d, n, env);
      receiptId = opened.receiptId;
      break;
    }
    case "nextChapter": {
      check(run, "missing", 404);
      const n = s03NextChapter(graph, run);
      check(graph.chapters.some((c) => c.chapter === n), "chapter");
      opened = s03Open(d, n, env);
      receiptId = opened.receiptId;
      out = commit(reduce(graph, run, { action: "nextChapter" }));
      if (storyId === "story03" && n === 37) slot.vow = run;
      break;
    }
    case "choose": {
      check(run, "missing", 404);
      const node = graph.chapters
        .flatMap((c) => c.scenes)
        .flatMap((x) => x.nodes)
        .find((n) => n.nodeId === run.nodeId);
      const c = node?.choices?.find((x) => x.id === v.id);
      check(c, "unavailable");
      if (node.crossroads) slot.crossroads = run;
      const debit = debitChoiceOnce(d, {
        storyId,
        nodeId: node.nodeId,
        choice: c,
        confirm: v.confirm === true,
        time,
        uuid,
      });
      const paid = debit.paid;
      if (debit.receiptId) receiptId = debit.receiptId;
      out = commit(reduce(graph, run, { action: "choose", value: { id: c.id, paid } }));
      break;
    }
    case "advance":
    case "gameplay":
    case "pause": {
      check(run, "missing", 404);
      out = commit(reduce(graph, run, { action: q.action, value: v }));
      break;
    }
    case "revisitVow": {
      // Only a run caught between the authored thresholds can revisit the
      // last partner choice. Buying the Ch.40 seal already opens all six.
      check(run?.status === "active" && slot.vow?.runId === run.runId && slot.vow.chapter === 37, "unavailable");
      const cur = s03Current(graph, run);
      check(cur.node.crossroads && !cur.choices.length && v.confirm === true, "unavailable");
      out = commit({ state: { ...slot.vow, name: run.name, lang: run.lang, seq: run.seq + 1 } });
      break;
    }
    case "crossroads": {
      check(run?.status === "completed" && slot.crossroads?.runId === run.runId, "unfinished");
      // Restore narrative state only. Receipts, permanent unlocks and today's
      // allowance remain in the profile. Rewind does not consume an opening.
      out = commit({ state: { ...slot.crossroads, name: run.name, lang: run.lang, seq: run.seq + 1 } });
      break;
    }
    case "setLang": {
      // The reading language travels with the profile, never with progress.
      check(["vi", "en", "zh", "id"].includes(v.lang), "lang");
      s.lang = v.lang;
      if (run) run = s.runs[storyId] = { ...run, lang: v.lang };
      break;
    }
    case "setName": {
      check(run, "missing", 404);
      const name = String(v.name ?? "").trim();
      check(!/[\p{Cc}\u2014]/u.test(name) && Array.from(name).length <= 24, "name");
      run = s.runs[storyId] = { ...run, name, lastSaved: time };
      break;
    }
    default:
      check(false, "action", 400);
  }
  d.cursor = ++d.revision;
  const allowance = s03Allowance(d, zone, now);
  return {
    ok: true,
    revision: d.revision,
    checkpoint: run,
    effects: out?.effects || [],
    receiptId,
    opened: opened?.via,
    balance: d.balance,
    remaining: allowance.remaining,
    limit: allowance.limit,
  };
}
