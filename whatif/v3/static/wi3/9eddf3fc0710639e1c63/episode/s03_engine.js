// Story 03 engine. A node graph with 5-axis relationships, story stats,
// persistent flags, interactive gameplay and the Ch.22 hard split. Pure and
// deterministic: the same graph, state and action always give the same result.
// Re-exported from reducer.js so every reducer lives behind one import.
import {
  S03_AXES,
  S03_ROUTES,
  index as s03Index,
} from "../catalogue/stories/story03_loader.js";
export { S03_AXES, S03_ROUTES };

function check(ok, code = "invalid", status = 422) {
  if (!ok) throw Object.assign(new Error(code), { code, status });
}
function freeze(x) {
  if (x && typeof x === "object" && !Object.isFrozen(x)) {
    Object.values(x).forEach(freeze);
    Object.freeze(x);
  }
  return x;
}
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const letters = (text) => Array.from(segmenter.segment(text), (x) => x.segment);

const indexes = new WeakMap();
export function s03Lookup(g) {
  let x = indexes.get(g);
  if (!x) indexes.set(g, (x = s03Index(g)));
  return x;
}
const STAT_RANGE = [0, 100],
  AXIS_RANGE = [-100, 100],
  HISTORY_LIMIT = 400;
const clamp = (n, [lo, hi]) => Math.max(lo, Math.min(hi, n));
const OPS = {
  gte: (a, b) => a >= b,
  min: (a, b) => a >= b,
  gt: (a, b) => a > b,
  lte: (a, b) => a <= b,
  max: (a, b) => a <= b,
  lt: (a, b) => a < b,
  eq: (a, b) => a === b,
  ne: (a, b) => a !== b,
};
function resolveBound(b, r) {
  if (typeof b === "string" && b.includes(".") && r) {
    const [npc, axis] = b.split(".");
    if (r.relationships?.[npc] && axis in r.relationships[npc])
      return r.relationships[npc][axis];
    if (npc === "stats" && r.stats && axis in r.stats) return r.stats[axis];
  }
  return b;
}
function compare(v, c, r) {
  if (c == null) return !!v;
  if (typeof c !== "object") {
    const rhs = resolveBound(c, r);
    return typeof rhs === "number" ? v >= rhs : v === rhs;
  }
  const keys = Object.keys(c).filter((k) => OPS[k]);
  return keys.length > 0 && keys.every((k) => OPS[k](v, resolveBound(c[k], r)));
}
function bounds(q) {
  const out = {};
  for (const k of Object.keys(OPS)) if (k in q) out[k] = q[k];
  return Object.keys(out).length ? out : q.value;
}
// Resolve the partner at this point in the story, including the selected
// climber, the northern vow and the final vigil. Never create a phantom NPC.
export function s03Partner(r) {
  const f = r.flags;
  const xiao = "xiao_jingxuan", huo = "huo_xiao";
  for (const [a, b] of [
    ["FINALE_PATH_EMPEROR", "FINALE_PATH_GENERAL"],
    ["CH37_EVE_WITH_XIAO", "CH37_EVE_WITH_HUO"],
    ["CH30_FOCUS_XIAO", "CH30_FOCUS_HUO"],
    ["CLIMB_WITH_XIAO", "CLIMB_WITH_HUO"],
    ["MARCH_WITH_EMPEROR", "MARCH_WITH_GENERAL"],
  ]) {
    if (f[a] || f[b]) return f[a] ? xiao : huo;
  }
  if (r.routeLock === S03_ROUTES[1]) return huo;
  if (r.routeLock === S03_ROUTES[0]) return xiao;
  return r.relationships[huo]?.Affection > r.relationships[xiao]?.Affection ? huo : xiao;
}

// These forms follow the companion in the original chapter, even when a
// later choice has changed the active partner. This also keeps the log stable.
const addressByCompanion = new Set([
  "ch10.s02.game10.out.C.02", "ch10.s03.choice1.out.C.02",
  "act2.647", "act2.649", "act2.669.2", "act2.687",
]);
export function s03AddressHuo(key, flags) {
  if (key.startsWith("ch10.")) return !!flags.SHELTER_WITH_HUO;
  if (key.startsWith("ch30.") || key === "act2.756" || key === "act2.758") {
    if (flags.CH30_FOCUS_XIAO || flags.CH30_FOCUS_HUO) return !!flags.CH30_FOCUS_HUO;
  }
  return !!flags.CLIMB_WITH_HUO;
}

export function s03VoiceVariant(lang, node, flags) {
  if (lang !== "vi" || node.speakerId !== "mc" || !addressByCompanion.has(node.textKey)) return "";
  return s03AddressHuo(node.textKey, flags) ? ".huo" : ".xiao";
}

export function s03Line(key, text, flags = {}) {
  if (!key || !text.includes("/")) return text;
  // Preserve the locked Act I source. The translated speaker tag belongs
  // to the following line, whose portrait already supplies the name.
  if (key.startsWith("ch10.s03.choice2.out.") && text.endsWith(" /"))
    return text.replace(/\s+Kaisar Xiao Jingxuan \/$/, "");
  const huo = s03AddressHuo(key, flags);
  return text.replace(/(chàng)\/(anh|huynh)|(ngươi)\/(em)|(em)\/(ngươi)/giu,
    (_, ch, general, formal, close, closeFirst, formalLast) =>
      huo ? general || close || closeFirst : ch || formal || formalLast);
}

// Reconstruct legacy memories from the flags that existed at the time
// of the scene. A later vigil or finale can select a different partner.
export function memoryPartner(id, run) {
  if (!run) return null;
  if (id === "CG_S03_17") return s03Partner(run);
  if (id !== "CG_S03_10") return null;
  const flags = { ...run.flags };
  for (const key of ["FINALE_PATH_EMPEROR", "FINALE_PATH_GENERAL", "CH37_EVE_WITH_XIAO", "CH37_EVE_WITH_HUO"])
    delete flags[key];
  return s03Partner({ ...run, flags });
}

// A completed first-half save can use its existing checkpoint and wallet.
// Do not write to the player's profile just because the story was opened.
// Also migrates legacy save queues (and retired/skippable editorial nodeIds)
// cleanly on resume without ever masking graph target errors during active moves.
const SKIPPABLE_META_FLAGS = new Set([
  "__W2_SKIP_PURE_STAGE_CUE__",
  "__W2_SKIP_DOCX_RECEIPT_SPEC__",
]);
function isSkippableMetaNode(node) {
  const f = node?.conditions?.flag;
  return typeof f === "string" && SKIPPABLE_META_FLAGS.has(f);
}
export function s03Resume(g, r) {
  if (!r || typeof r !== "object") return r;
  let out = r;
  if (out.chapter === 22 && out.status === "completed" && g.endingRoutes &&
      out.completed.includes(22)) {
    out = { ...out, status: "chapter_end" };
  }
  const lookup = g?.chapters?.length ? s03Lookup(g) : null;
  const map = lookup?.nodes;
  if (!map || !map.size) return out;
  if (Array.isArray(out.queue) && out.queue.length) {
    const cleanQueue = out.queue.filter((id) => {
      const hit = map.get(id);
      return Boolean(hit && hit.chapter.chapter === out.chapter && !isSkippableMetaNode(hit.node));
    });
    if (cleanQueue.length !== out.queue.length) {
      out = { ...out, queue: cleanQueue };
    }
  }
  if (out.status === "active" && typeof out.nodeId === "string") {
    const curHit = map.get(out.nodeId);
    if (!curHit || isSkippableMetaNode(curHit.node)) {
      const clone = structuredClone(out);
      let nextId = clone.queue.length ? clone.queue.shift() : null;
      if (!nextId && curHit) {
        nextId = after(g, clone, curHit);
      } else if (!nextId && !curHit) {
        const chObj = lookup.chapters.get(clone.chapter);
        if (chObj) {
          const prefix = clone.nodeId.includes(".n") ? clone.nodeId.split(".n")[0] : clone.sceneId;
          const oldNum = Number(clone.nodeId.split(".n")[1]);
          const scObj = chObj.scenes.find((s) => s.sceneId === prefix) || chObj.scenes[0];
          if (scObj) {
            const later = Number.isFinite(oldNum)
              ? scObj.nodes.find((n) => Number(n.nodeId.split(".n")[1]) > oldNum && !isSkippableMetaNode(n) && s03Test(n.conditions, clone))
              : scObj.nodes.find((n) => !isSkippableMetaNode(n) && s03Test(n.conditions, clone));
            if (later) nextId = later.nodeId;
            else {
              const scIdx = chObj.scenes.indexOf(scObj);
              for (const s of chObj.scenes.slice(scIdx + 1)) {
                const n = s.nodes.find((x) => !isSkippableMetaNode(x) && s03Test(x.conditions, clone));
                if (n) { nextId = n.nodeId; break; }
              }
            }
          }
        }
      }
      if (nextId && map.has(nextId) && map.get(nextId).chapter.chapter === clone.chapter && !map.get(nextId).node.chapterEnd) {
        const h = map.get(nextId);
        clone.nodeId = h.node.nodeId;
        clone.sceneId = h.scene.sceneId;
      } else {
        clone.status = s03NextChapter(g, clone) == null ? "completed" : "chapter_end";
        if (!clone.completed.includes(clone.chapter)) clone.completed.push(clone.chapter);
      }
      out = clone;
    }
  }
  return out;
}

export function s03NextChapter(g, r) {
  const ending = g.endingRoutes?.find(e => e.id === r.flags?.ENDING);
  const cr = g.crossroadsChapter ?? 41;
  if (ending && r.chapter === cr) return ending.chapter;
  if (ending && r.chapter === ending.chapter) return ending.epilogue || null;
  const maxChapter = Math.max(g.totalChapters || 0, g.chapters.at(-1)?.chapter || 0);
  return r.chapter < maxChapter ? r.chapter + 1 : null;
}

// Conditions accept arrays (all), strings (flag, "!flag") and objects such as
// { flag }, { stat, gte }, { npc, axis, gte }, { routeLock }, { all | any | not }.
export function s03Test(q, r, depth = 0) {
  check(depth < 12, "predicate");
  if (q == null) return true;
  if (Array.isArray(q)) return q.every((x) => s03Test(x, r, depth + 1));
  if (typeof q === "string")
    return q.startsWith("!") ? !r.flags[q.slice(1)] : !!r.flags[q];
  if (typeof q !== "object") return !!q;
  const tests = [];
  const sub = (x) => s03Test(x, r, depth + 1);
  const all = q.all ?? q.and,
    any = q.any ?? q.or;
  if (all) tests.push(() => [].concat(all).every(sub));
  if (any) tests.push(() => [].concat(any).some(sub));
  if (q.not) tests.push(() => !sub(q.not));
  if (q.type === "hasFlag") tests.push(() => !!r.flags[q.id]);
  if (typeof q.flag === "string") {
    const want = q.value ?? q.eq;
    tests.push(() =>
      want === undefined || want === true
        ? !!r.flags[q.flag]
        : want === false
          ? !r.flags[q.flag]
          : r.flags[q.flag] === want,
    );
  }
  if (typeof q.stat === "string")
    tests.push(() => compare(r.stats[q.stat] ?? 0, bounds(q)));
  const who = q.npc ?? q.npcId ?? q.rel ?? q.actor ?? q.character;
  if (typeof who === "string" && typeof q.axis === "string")
    tests.push(() => compare(r.relationships[who]?.[q.axis] ?? 0, bounds(q)));
  const route = q.routeLock ?? q.route;
  if (route !== undefined)
    tests.push(() =>
      Array.isArray(route) ? route.includes(r.routeLock) : r.routeLock === route,
    );
  const cg = q.cg ?? q.hasCg;
  if (typeof cg === "string") tests.push(() => r.cgs.includes(cg));
  const chose = q.choice ?? q.chose;
  if (typeof chose === "string")
    tests.push(() => r.decisions.some((d) => d.choiceId === chose));
  if (q.partner) tests.push(() => s03Partner(r) === q.partner);
  if (typeof q.gameplay === "string")
    tests.push(() => {
      const g = r.gameplay[q.gameplay];
      if (q.pick) return !!g?.picks.includes(q.pick);
      return q.result ? g?.result === q.result : !!g;
    });
  if (q.chapter && typeof q.chapter === "object")
    tests.push(() => compare(r.chapter, q.chapter));
  if (q.stats && typeof q.stats === "object")
    for (const [k, c] of Object.entries(q.stats))
      tests.push(() => compare(r.stats[k] ?? 0, c, r));
  if (Array.isArray(q.flags))
    tests.push(() => q.flags.every((f) => !!r.flags[f]));
  else if (q.flags && typeof q.flags === "object")
    for (const [k, v] of Object.entries(q.flags))
      tests.push(() =>
        v === false ? !r.flags[k] : v === true ? !!r.flags[k] : r.flags[k] === v,
      );
  if (Array.isArray(q.notFlags))
    tests.push(() => q.notFlags.every((f) => !r.flags[f]));
  if (q.branchOf && typeof q.branchOf === "object") {
    const { choiceId, optionId } = q.branchOf;
    tests.push(() =>
      r.decisions.some(
        (d) =>
          d.choiceId === optionId && (!choiceId || d.nodeId === choiceId),
      ),
    );
  }
  for (const relObj of [q.relationships, typeof q.rel === "object" ? q.rel : null])
    if (relObj && typeof relObj === "object")
      for (const [npc, axes] of Object.entries(relObj))
        for (const [axis, c] of Object.entries(axes || {}))
          tests.push(() => compare(r.relationships[npc]?.[axis] ?? 0, c, r));
  // A condition with no recognized test never opens content by accident.
  return tests.length > 0 && tests.every((t) => t());
}
function statList(d) {
  if (!d) return [];
  return Array.isArray(d)
    ? d.map((x) => [x.stat ?? x.id, x.delta ?? x.value])
    : Object.entries(d);
}
function relList(d) {
  if (!d) return [];
  if (Array.isArray(d))
    return d.map((x) => [x.npc ?? x.npcId ?? x.id, x.axis, x.delta ?? x.value]);
  const out = [];
  for (const [npc, axes] of Object.entries(d))
    for (const [axis, n] of Object.entries(axes || {})) out.push([npc, axis, n]);
  return out;
}
function flagList(set) {
  if (!set) return [];
  if (typeof set === "string") return [[set, true]];
  if (Array.isArray(set))
    return set.map((f) =>
      typeof f === "string" ? [f, true] : [f.flag ?? f.id, f.value ?? true],
    );
  return Object.entries(set);
}
// Applies one effect bundle and returns its receipt for the journal.
export function s03Apply(r, x, source) {
  if (!x) return null;
  const out = { source, stats: {}, rels: {}, flags: {} };
  for (const [k, d] of statList(x.statDeltas)) {
    if (typeof k !== "string" || !Number.isFinite(d) || !d) continue;
    r.stats[k] = clamp((r.stats[k] ?? 0) + d, STAT_RANGE);
    out.stats[k] = (out.stats[k] || 0) + d;
  }
  for (const [target, axis, d] of relList(x.relDeltas)) {
    const npc = target === "partner" ? s03Partner(r) : target;
    if (typeof npc !== "string" || !S03_AXES.includes(axis) || !Number.isFinite(d) || !d)
      continue;
    const row = (r.relationships[npc] ??= Object.fromEntries(S03_AXES.map((a) => [a, 0])));
    row[axis] = clamp((row[axis] ?? 0) + d, AXIS_RANGE);
    const sum = (out.rels[npc] ??= {});
    sum[axis] = (sum[axis] || 0) + d;
  }
  // The neutral climb option resolves once. Later changes in Affection do
  // not move the other character onto the cliff when the game is resumed.
  if (x.autoClimb) {
    const diff = r.relationships.huo_xiao.Affection - r.relationships.xiao_jingxuan.Affection;
    const huo = diff > 0 || (diff === 0 && s03Partner(r) === "huo_xiao");
    const key = huo ? "CLIMB_WITH_HUO" : "CLIMB_WITH_XIAO";
    out.flags[key] = r.flags[key] = true;
  }
  // ROUTE_LOCK belongs to the Ch.22 split alone.
  for (const [k, v] of flagList(x.setFlags))
    if (typeof k === "string" && k !== "ROUTE_LOCK") {
      r.flags[k] = v;
      out.flags[k] = v;
    }
  if ((out.flags.ACCEPTED_NORTHERN_VOW || out.flags.AURORA_SOULMATE_VOW ||
       out.flags.EQUAL_PARTNERS_VOW || out.flags.VOW_AFTER_VICTORY) && s03Partner(r) === "huo_xiao")
    out.flags.HUO_NORTHERN_VOW = r.flags.HUO_NORTHERN_VOW = true;
  const empty = ["stats", "rels", "flags"].every((k) => !Object.keys(out[k]).length);
  return empty ? null : out;
}
// Recommendation only. A strong personal alliance or the player's standing
// at court can lead, and a tie follows the order of the authored routes.
export function s03Affinity(r) {
  const bond = (id) => {
    const rel = r.relationships?.[id] || {};
    return clamp((rel.Affection || 0) + (rel.Trust || 0), STAT_RANGE);
  };
  return {
    EMPEROR_CO_RULE: bond("xiao_jingxuan"),
    GENERAL_NORTHERN_CAMPAIGN: bond("huo_xiao"),
    BECOME_EMPRESS: Math.round(((r.stats?.Court_Power || 0) + (r.stats?.Truth_Progress || 0)) / 2),
  };
}
export function s03Route(g, r) {
  const split = g.routeSplits?.ch22;
  const routes = Array.isArray(split)
    ? split
    : Array.isArray(split?.routes)
      ? split.routes
      : Object.entries(split || {}).map(([id, x]) => ({ id, ...x }));
  const id = (x) => x.routeId ?? x.id ?? x.route;
  if (routes.length && routes.every((x) => !x.default && !Object.keys(x.conditions || {}).length)) {
    const affinity = s03Affinity(r);
    const route = routes.reduce((best, next) => affinity[id(next)] > affinity[id(best)] ? next : best);
    return { id: id(route), route };
  }
  // Older graph versions have conditional, automatic routes instead of a choice.
  const hit = routes.find((x) => !x.default && x.conditions != null && s03Test(x.conditions, r));
  const out = hit || routes.find((x) => x.default) || routes.at(-1);
  return out ? { id: id(out), route: out } : { id: S03_ROUTES[0], route: null };
}
export function s03Choices(g, r, node) {
  node ??= s03Lookup(g).nodes.get(r.nodeId)?.node;
  return (node?.choices || []).filter((c) => s03Test(c.conditions, r));
}
// Everything the player can do at the current node.
export function s03Current(g, r) {
  const hit = s03Lookup(g).nodes.get(r.nodeId);
  check(hit, "content");
  const { node, scene, chapter } = hit;
  const gameplay =
    node.gameplay && !r.gameplay[node.gameplay.id] ? node.gameplay : null;
  const choices = gameplay ? [] : s03Choices(g, r, node);
  return {
    node,
    scene,
    chapter,
    gameplay,
    choices,
    // Every coin choice keeps at least one dignified free sibling.
    freeChoices: choices.filter((c) => !(c.coinCost > 0)),
    ended: r.status !== "active",
  };
}
function after(g, r, hit) {
  const { node, scene, chapter, i } = hit;
  if (node.nextNodeId) return node.nextNodeId;
  for (const n of scene.nodes.slice(i + 1)) if (s03Test(n.conditions, r)) return n.nodeId;
  for (const s of chapter.scenes.slice(chapter.scenes.indexOf(scene) + 1)) {
    const n = s.nodes.find((x) => s03Test(x.conditions, r));
    if (n) return n.nodeId;
  }
  return null;
}
function enter(g, r, id, log) {
  const map = s03Lookup(g).nodes;
  for (let guard = 0; id; guard++) {
    check(guard < 500, "loop");
    const hit = map.get(id);
    check(hit, "content");
    // Graph edges also join chapters. Only nextChapter can spend an opening.
    if (hit.chapter.chapter !== r.chapter || hit.node.chapterEnd) break;
    // Nodes whose conditions fail are passed over, deterministically.
    if (!s03Test(hit.node.conditions, r)) {
      id = r.queue.length ? r.queue.shift() : after(g, r, hit);
      continue;
    }
    const { node, scene } = hit;
    r.nodeId = node.nodeId;
    r.sceneId = scene.sceneId;
    r.chapter = hit.chapter.chapter;
    const fx = s03Apply(r, node, node.nodeId);
    if (fx) log.push(fx);
    // The player sees the artwork on entry, even when the timer expires.
    for (const cg of [node.cgId, node.stageCgId, node.gameplay?.cgId])
      if (cg && !r.cgs.includes(cg)) r.cgs.push(cg);
    const entry = { nodeId: node.nodeId, chapter: r.chapter };
    if (node.speakerId === "partner") entry.speakerId = s03Partner(r);
    r.history.push(entry);
    if (r.history.length > HISTORY_LIMIT)
      r.history.splice(0, r.history.length - HISTORY_LIMIT);
    return;
  }
  // Nothing left in this chapter.
  r.status = s03NextChapter(g, r) == null ? "completed" : "chapter_end";
  if (!r.completed.includes(r.chapter)) r.completed.push(r.chapter);
}
function move(g, r, hit, log, explicit) {
  const next = r.queue.length ? r.queue.shift() : explicit || after(g, r, hit);
  enter(g, r, next, log);
}
// Each persisted command retains a checkpoint. Keep the current chapter
// directly usable, but avoid cloning hundreds of tiny objects for each old
// chapter on every tap. Legacy saves have only the history array.
export function s03History(r) {
  const previous = r.previousHistory ? JSON.parse(r.previousHistory) : [];
  return [...previous, ...r.history].slice(-HISTORY_LIMIT);
}
function startChapter(g, r, n, log) {
  const c = s03Lookup(g).chapters.get(n);
  check(c, "chapter");
  if (r.history.length) {
    r.previousHistory = JSON.stringify(s03History(r));
    r.history = [];
  }
  r.chapter = n;
  r.status = "active";
  r.queue = [];
  let entry = null;
  const manual = c.scenes.some((s) => s.nodes.some((x) => x.type === "split"));
  if (!manual && (n === 22 || (n < 22 && n === g.chapters.at(-1).chapter && g.routeSplits?.ch22))) {
    const { id, route } = s03Route(g, r);
    r.routeLock = id;
    r.flags.ROUTE_LOCK = id;
    log.push({ source: "ROUTE_LOCK", stats: {}, rels: {}, flags: { ROUTE_LOCK: id } });
    entry = route?.entryNodeId || route?.startNodeId || route?.nodeId || null;
    if (!entry && route?.sceneId)
      entry =
        c.scenes.find((s) => s.sceneId === route.sceneId)?.nodes[0]?.nodeId || null;
  }
  if (!entry)
    for (const s of c.scenes) {
      const first = s.nodes.find((x) => s03Test(x.conditions, r));
      if (first) {
        entry = first.nodeId;
        break;
      }
    }
  check(entry, "content");
  enter(g, r, entry, log);
}
export function s03Initial(g, { runId, mcId, name, lang } = {}) {
  const mc = g.mcPresets.find((m) => m.id === mcId);
  check(mc, "casting");
  const clean = String(name ?? "").trim();
  check(!/[\p{Cc}\u2014]/u.test(clean) && letters(clean).length <= 24, "name");
  const relationships = {};
  for (const npc of g.cast) {
    const init = g.initialRelationships?.[npc.id] || {};
    relationships[npc.id] = Object.fromEntries(S03_AXES.map((a) => [a, init[a] ?? 0]));
  }
  return {
    schema: "s03",
    storyId: g.storyId,
    runId: runId || "s03-run",
    mcId,
    gender: mc.gender,
    name: clean,
    lang: lang || null,
    chapter: 1,
    sceneId: null,
    nodeId: null,
    queue: [],
    stats: { Court_Power: 10, Truth_Progress: 0, ...(g.initialStats || {}) },
    relationships,
    flags: {},
    routeLock: null,
    cgs: [],
    decisions: [],
    gameplay: {},
    history: [],
    completed: [],
    status: "active",
    seq: 0,
  };
}
// Preview and submission use the same thresholds, including mixed rounds.
export function s03Gauges(gp, selected) {
  return Object.entries(gp.gauges || {}).map(([stat, { initial, goal }]) => {
    const total = selected.reduce((sum, item) => sum + (item.statDeltas?.[stat] || 0), initial);
    return { stat, goal, value: clamp(total, STAT_RANGE) };
  });
}

// Grades a modal submission. Evidence boards compare the full selected set;
// hotspots and maps take one pick. A timeout resolves to the authored fallback.
export function s03Grade(gp, value = {}) {
  const items = gp.tactics || gp.items || [];
  if (value.timeout) {
    if (gp.selectionMode) check(gp.modalType === "timed_hotspot", "timeout");
    return { result: "timeout", picks: [], selected: [] };
  }
  const picks = [...new Set([].concat(value.picks ?? value.id ?? []))];
  check(picks.length && picks.every((p) => items.some((i) => i.id === p)), "picks");
  const mode = gp.selectionMode || (gp.modalType === "evidence_board" ? "multi" : "single");
  if (gp.requireAll) check(picks.length === items.length, "picks");
  if (mode === "single" || mode === "trial") check(picks.length === 1, "picks");
  if (mode === "rounds") {
    check(picks.length === gp.rounds.length, "round");
    for (const [i, round] of gp.rounds.entries()) check(round.options.includes(picks[i]), "round");
  }
  if (mode === "deduction") {
    check(picks.length === items.length && picks.at(-1) === items.at(-1).id, "deduction");
  }
  const selected = items.filter((i) => picks.includes(i.id));
  const correct = items.filter((i) => i.correct).map((i) => i.id);
  let ok;
  if (gp.integrity) {
    const total = selected.reduce((n, item) => n - (item.loss || 0), 100);
    ok = total >= gp.integrity && selected.at(-1).correct;
  } else if (gp.gauges) {
    const meters = s03Gauges(gp, selected);
    ok = meters.every(({ value, goal }) => value >= goal);
    if (!ok && meters.find(m => m.stat === "Credibility")?.value >= 50)
      return { result: "partial", picks, selected };
  } else if (!correct.length) ok = true;
  else if (gp.modalType === "evidence_board")
    ok = correct.length === picks.length && correct.every((c) => picks.includes(c));
  else ok = correct.includes(picks[0]);
  return { result: ok ? "success" : "fail", picks, selected };
}
/** @param {object} g graph @param {object|null} state @param {{action:'begin'|'advance'|'choose'|'gameplay'|'nextChapter'|'unlockCg'|'pause',value?:object,runId?:string}} a */
export function reduceS03(g, state, a) {
  const { action, value: v = {} } = a;
  const log = [];
  let r;
  if (action === "begin") {
    check(!state, "run");
    r = s03Initial(g, { runId: a.runId, mcId: v.mcId, name: v.name, lang: v.lang });
    startChapter(g, r, v.chapter || g.chapters[0].chapter, log);
  } else {
    check(state?.schema === "s03" && state.storyId === g.storyId, "version", 409);
    r = structuredClone(s03Resume(g, state));
    const hit = s03Lookup(g).nodes.get(r.nodeId);
    check(hit, "content");
    const cur = s03Current(g, r);
    // A pre-fix save may have entered chapter 22 with an automatic lock.
    if (r.chapter === 22 && r.routeLock && !r.decisions.some((d) => S03_ROUTES.includes(d.choiceId)) &&
        hit.chapter.scenes.some((s) => s.nodes.some((n) => n.type === "split"))) {
      r.routeLock = null;
      delete r.flags.ROUTE_LOCK;
    }
    if (action === "advance") {
      check(r.status === "active", "closed", 409);
      check(!cur.gameplay, "gameplay");
      check(!cur.choices.length && !cur.node.crossroads, "decision");
      move(g, r, hit, log);
    } else if (action === "choose") {
      check(r.status === "active", "closed", 409);
      const c = cur.choices.find((x) => x.id === v.id);
      check(c, "unavailable");
      const premium = c.coinCost > 0;
      check(!premium || v.paid === true, "coins", 402);
      const fx = s03Apply(r, c, c.id);
      if (fx) log.push(fx);
      if (cur.node.type === "split" || S03_ROUTES.includes(c.id)) {
        r.routeLock = c.id;
        r.flags.ROUTE_LOCK = c.id;
        log.push({ source: "ROUTE_LOCK", stats: {}, rels: {}, flags: { ROUTE_LOCK: c.id } });
      }
      if (premium && c.unlockCgId && !r.cgs.includes(c.unlockCgId))
        r.cgs.push(c.unlockCgId);
      r.decisions.push({
        chapter: r.chapter,
        nodeId: r.nodeId,
        choiceId: c.id,
        branch: c.branch ?? null,
        coin: premium ? c.coinCost : 0,
      });
      r.queue = [...(c.outcomeNodeIds || [])];
      move(g, r, hit, log, c.nextNodeId);
    } else if (action === "gameplay") {
      check(r.status === "active" && cur.gameplay, "gameplay");
      const gp = cur.gameplay;
      const graded = s03Grade(gp, v);
      if (graded.result === "timeout") {
        const fx = s03Apply(r, gp.timeoutFallback, gp.id + ":timeout");
        if (fx) log.push(fx);
      } else
        for (const item of graded.selected) {
          const fx = s03Apply(r, item, gp.id + ":" + item.id);
          if (fx) log.push(fx);
        }
      const bonus = s03Apply(r, gp[graded.result + "Effects"], gp.id + ":" + graded.result);
      if (bonus) log.push(bonus);
      // Also support resuming a checkpoint created before gallery-on-entry.
      if (gp.cgId && !r.cgs.includes(gp.cgId)) r.cgs.push(gp.cgId);
      r.gameplay[gp.id] = {
        result: graded.result,
        picks: graded.picks,
        chapter: r.chapter,
      };
      // Choices on the same node still wait for the player.
      if (!s03Choices(g, r, cur.node).length)
        move(
          g,
          r,
          hit,
          log,
          graded.result === "timeout" ? gp.timeoutFallback?.nextNodeId : undefined,
        );
    } else if (action === "nextChapter") {
      check(r.status === "chapter_end", "unfinished");
      startChapter(g, r, s03NextChapter(g, r), log);
    } else check(action === "pause", "action");
  }
  r.seq = (r.seq || 0) + 1;
  return freeze({ state: r, effects: log });
}
