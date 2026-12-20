import {
  validateStoryPackage,
  normalizePreferences,
  computeRouteCompatibility,
} from "../catalogue/packages.js";
// Story 03 runs a node graph with 5-axis bonds. Same reducer surface.
export {
  reduceS03,
  s03Current,
  s03Choices,
  s03Route,
  s03Test,
  s03Grade,
  s03Initial,
  s03Lookup,
  S03_AXES,
  S03_ROUTES,
} from "./s03_engine.js";

export function check(ok, code = "invalid", status = 422) {
  if (!ok) throw Object.assign(new Error(code), { code, status });
}
export function freeze(x) {
  if (x && typeof x === "object" && !Object.isFrozen(x)) {
    Object.values(x).forEach(freeze);
    Object.freeze(x);
  }
  return x;
}
const unique = (a) => [...new Set(a)];
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
export const letters = (text) =>
  Array.from(segmenter.segment(text), (x) => x.segment);
const safe = (id) =>
  typeof id === "string" && /^[\w-]+$/.test(id) && !(id in Object.prototype);

export function validateRevision(p) {
  check(!validateStoryPackage(p).length, "content");
  check([p.id, ...p.cast.map((n) => n.id)].every(safe), "subject");
  for (const c of p.chapters) {
    const ids = new Set(),
      flags = new Set(),
      items = new Set(),
      rules = new Set();
    const scenes = new Map(c.scenes.map((s) => [s.sceneId, s]));
    for (const s of c.scenes) {
      check(safe(s.sceneId) && s.beats.length, "scene");
      const signatures = new Set();
      for (const x of [
        ...s.beats,
        ...(s.choices || []),
        ...(s.hotspots || []),
      ]) {
        check(safe(x.id) && !ids.has(x.id), "duplicate");
        ids.add(x.id);
        if (x.delayed) {
          check(safe(x.delayed.id) && !rules.has(x.delayed.id), "rule");
          rules.add(x.delayed.id);
        }
        for (const e of [x.effects, x.delayed?.effects]) {
          e?.flags?.forEach((a) => flags.add(a));
          e?.items?.forEach((a) => items.add(a));
          for (const d of Object.values(e?.relationships || {}))
            check(
              Object.keys(d).every((a) =>
                [
                  "trust",
                  "respect",
                  "loyalty",
                  "conflict",
                  "suspicion",
                  "affection",
                  "intimacy",
                ].includes(a),
              ),
              "axis",
            );
        }
      }
      for (const x of s.choices || []) {
        const dest = scenes.get(x.targetSceneId);
        const sig = JSON.stringify(dest.beats.map((b) => b.text.trim()));
        check(!signatures.has(sig) && x.label?.trim(), "convergence");
        signatures.add(sig);
      }
    }
    function possible(q) {
      if (!q) return true;
      if (q.type === "hasFlag") return flags.has(q.id);
      if (q.type === "hasItem") return items.has(q.id);
      if (q.type === "all") return q.children.every(possible);
      if (q.type === "any") return q.children.some(possible);
      return true;
    }
    for (const s of c.scenes) {
      for (const x of s.choices || []) check(possible(x.condition), "dead");
      if (s.merge)
        check(
          scenes.get(s.merge.callbackSceneId).beats.some((b) => b.condition),
          "callback",
        );
    }
  }
  return p;
}

export function matches(q, r, depth = 1) {
  if (q === undefined) return true;
  check(depth <= 8 && q, "predicate");
  const test = (x) => matches(x, r, depth + 1);
  switch (q.type) {
    case "all":
      return q.children.every(test);
    case "any":
      return q.children.some(test);
    case "not":
      return !test(q.child);
    case "hasFlag":
      return r.flags.includes(q.id);
    case "hasItem":
      return r.inventory.includes(q.id);
    case "knows":
      return r.knowledge[q.actor].includes(q.id);
    case "routeIs":
      return r.routes[q.actor].routes.includes(q.route);
    case "playerIs":
      return r.prefs?.playerGender === q.gender;
    case "axisAtLeast":
      return (
        r.routes[q.actor].axes.includes(q.axis) &&
        (r.relationships[q.actor][q.axis] || 0) >= q.value
      );
    default:
      check(false, "predicate");
  }
}
const allowed = (x, r) =>
  matches(x.condition, r) &&
  Object.entries(x.effects?.relationships || {}).every(([id, d]) =>
    Object.keys(d).every((k) => r.routes[id].axes.includes(k)),
  );
export function current(p, r) {
  const chapter = p.chapters.find((c) => c.chapterId === r.chapterId);
  const scene = chapter?.scenes.find((s) => s.sceneId === r.sceneId);
  const beat = scene?.beats.find((b) => b.id === r.beatId);
  check(beat, "content");
  const next = scene.beats
    .slice(scene.beats.indexOf(beat) + 1)
    .find((b) => allowed(b, r));
  const choices = next
    ? []
    : (scene.choices || []).filter((x) => allowed(x, r));
  const hotspots = (scene.hotspots || []).filter(
    (x) => allowed(x, r) && !r.inspected.includes(x.id),
  );
  return { chapter, scene, beat, next, choices, hotspots };
}

/** @typedef {{action:'begin'|'advance'|'inspect'|'choose'|'complete'|'pause'|'fork'|'equip'|'confirmPurchase'|'archive'|'updatePreferences',commandId:string,runId?:string,value?:object}} Action */
/** @param {object} p @param {object|null} snapshot @param {Action} a */
export function reduceEpisode(p, snapshot, a) {
  validateRevision(p);
  const { action, commandId, value: v = {} } = a;
  const effects = [];
  let r = structuredClone(snapshot);
  const at = () =>
    r && {
      chapterId: r.chapterId,
      sceneId: r.sceneId,
      beatId: r.beatId,
      offset: r.offset,
    };
  const from = at();
  function apply(e) {
    if (!e) return;
    effects.push(structuredClone(e));
    r.flags = unique(r.flags.concat(e.flags || []));
    r.inventory = unique(r.inventory.concat(e.items || []));
    for (const [id, facts] of Object.entries(e.knowledge || {}))
      r.knowledge[id] = unique(r.knowledge[id].concat(facts));
    for (const [id, deltas] of Object.entries(e.relationships || {}))
      for (const [axis, d] of Object.entries(deltas)) {
        check(r.routes[id].axes.includes(axis), "ineligible");
        const n = (r.relationships[id][axis] || 0) + d;
        check(Number.isSafeInteger(n) && Math.abs(n) <= 100, "limit");
        r.relationships[id][axis] = n;
      }
  }
  function execute(x) {
    apply(x.effects);
    if (x.delayed) r.pending.push(structuredClone(x.delayed));
  }
  function enterBeat(b) {
    check(b, "content");
    r.beatId = b.id;
    r.offset = r.page = r.paragraph = 0;
    execute(b);
    r.history.push({
      sceneId: r.sceneId,
      beatId: b.id,
      speaker: b.speakerId,
      text: b.text,
      eventId: commandId,
    });
  }
  function visit(id) {
    const s = p.chapters
      .find((c) => c.chapterId === r.chapterId)
      ?.scenes.find((n) => n.sceneId === id);
    check(s, "content");
    r.sceneId = id;
    const due = r.pending
      .filter((x) => x.sceneId === id)
      .sort((a, b) => (a.id < b.id ? -1 : 1));
    r.pending = r.pending.filter((x) => x.sceneId !== id);
    for (const rule of due) if (matches(rule.condition, r)) apply(rule.effects);
    enterBeat(s.beats.find((b) => allowed(b, r)));
  }
  if (action === "begin") {
    const c = p.chapters.find((c) => c.chapterId === a.chapterId);
    check(
      !r && c && p.portraitOptions.some((x) => x.id === v.portraitId),
      "casting",
    );
    const name = v.name?.trim() || p.defaultName;
    check(
      name && !/[\p{Cc}\u2014]/u.test(name) && letters(name).length <= 24,
      "name",
    );
    const prefs = normalizePreferences(v.prefs);
    r = {
      storyId: p.id,
      title: p.title,
      packageVersion: p.packageVersion,
      chapterId: c.chapterId,
      runId: a.runId,
      portraitId: v.portraitId,
      name,
      prefs,
      routes: computeRouteCompatibility(p, prefs),
      relationships: {},
      knowledge: {},
      flags: [],
      inventory: [],
      decisions: [],
      history: [],
      inspected: [],
      completed: [],
      pending: [],
      status: "active",
      seq: 0,
      outfit: "gala_outfit_free",
    };
    for (const n of p.cast) {
      r.relationships[n.id] = {};
      r.knowledge[n.id] = [];
    }
    visit(c.startSceneId);
  } else {
    check(
      r && r.storyId === p.id && r.packageVersion === p.packageVersion,
      "version",
      409,
    );
    check(
      r.status === "active" || ["fork", "archive"].includes(action),
      "closed",
      409,
    );
    const { chapter, beat, scene, next, hotspots, choices } = current(p, r);
    if (action === "choose" || action === "inspect") {
      const x = (action === "choose" ? choices : hotspots).find(
        (x) => x.id === v.id,
      );
      check(x, "unavailable");
      execute(x);
      r.history.push({
        sceneId: r.sceneId,
        eventId: commandId,
        text: x.label,
        id: x.id,
        effects: structuredClone(effects),
      });
      if (action === "inspect") r.inspected.push(x.id);
      else {
        r.decisions.push(x.id);
        visit(x.targetSceneId);
      }
    } else if (action === "advance") {
      if (v.offset !== undefined) {
        const chars = letters(beat.text);
        check(
          Number.isInteger(v.offset) &&
            v.offset > r.offset &&
            v.offset < chars.length,
          "page",
        );
        r.offset = v.offset;
        r.page++;
        r.paragraph =
          chars.slice(0, v.offset).join("").split("\n\n").length - 1;
      } else if (next) enterBeat(next);
      else {
        check(scene.nextSceneId, "decision");
        visit(scene.nextSceneId);
      }
    } else if (action === "complete") {
      check(!next && scene.outcome, "unfinished");
      r.status = "completed";
      r.completed.push(r.chapterId);
      r.outcome = scene.outcome;
    } else if (action === "fork") {
      r.parent = { runId: r.runId, seq: r.seq };
      r.runId = a.newRunId;
      r.seq = 0;
      r.status = "active";
    } else if (action === "archive") r.status = "archived";
    else if (action === "updatePreferences") {
      const limits = computeRouteCompatibility(p, v.prefs);
      for (const [id, x] of Object.entries(r.routes)) {
        if (!limits[id].eligible && x.eligible) r.routes[id] = limits[id];
      }
    } else if (["equip", "confirmPurchase"].includes(action)) {
      check(
        p.id === "sample_gala" &&
          // Looks belong to the chapter: any scene, the Pause menu or the Dossier.
          chapter.scenes.some((s) =>
            s.wardrobeOptions?.some((x) => x.id === v.sku),
          ),
        "wardrobe",
      );
      r.outfit = v.sku;
    } else check(action === "pause", "action");
  }
  const event = {
    eventId: commandId,
    runId: r.runId,
    seq: ++r.seq,
    action,
    from,
    to: at(),
    id: v.id,
    effects,
  };
  return freeze({ state: r, event, effects });
}

// Practice and Studio have independent, disposable histories. Neither opens a store.
export function previewAdapter(revision, options = {}, sink = () => {}) {
  const p = freeze(validateRevision(structuredClone(revision)));
  const stack = [];
  let seq = 0;
  const send = (action, value = {}) => {
    check(!["confirmPurchase", "equip"].includes(action), "preview");
    const out = reduceEpisode(p, stack.at(-1) || null, {
      action,
      value,
      chapterId: options.chapterId || p.chapters[0].chapterId,
      commandId: "preview-" + ++seq,
      runId: "preview",
    });
    stack.push(out.state);
    sink(out.event);
    return out.state;
  };
  function replay() {
    seq = 0;
    stack.length = 0;
    return send("begin", options);
  }
  replay();
  // Studio supplies an explicit path to the selected node, never a guessed index.
  for (const step of options.path || []) send(step.action, step.value);
  if (options.sceneId)
    check(stack.at(-1).sceneId === options.sceneId, "preview path");
  return {
    revision: p,
    read: () => stack.at(-1),
    send,
    replay,
    back() {
      if (stack.length > 1) stack.pop();
      return stack.at(-1);
    },
  };
}
export function practiceAdapter(p, options, sink) {
  const a = previewAdapter(p, options, sink);
  const checkpoints = [];
  function step(choice) {
    const start = a.read();
    function advanceTo(sceneId) {
      while (a.read().sceneId !== sceneId) a.send("advance");
    }
    check(p.id === "trial_prelude", "practice");
    switch (start.sceneId) {
      case "arrival":
        advanceTo("search");
        break;
      case "search":
        check(["inspect", "move"].includes(choice));
        if (choice === "inspect") a.send("inspect", { id: "inspect" });
        advanceTo("witness");
        break;
      case "witness":
        advanceTo("hearing");
        while (!current(p, a.read()).choices.length) a.send("advance");
        break;
      case "hearing":
        check(["testify", "bargain"].includes(choice));
        a.send("choose", { id: choice });
        break;
      default:
        check(false, "finished");
    }
    checkpoints.push(start);
    return a.read();
  }
  return {
    ...a,
    step,
    previous() {
      const target = checkpoints.pop();
      while (target && a.read().seq > target.seq) a.back();
      return a.read();
    },
    replay() {
      checkpoints.length = 0;
      return a.replay();
    },
  };
}
