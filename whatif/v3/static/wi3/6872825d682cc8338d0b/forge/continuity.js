import {
  wire,
  requireThat,
  safeId,
  prose,
  checkBoundaries,
  knowledgeMap,
  concepts,
} from "./contracts.js";
import { validateStoryPackage } from "../catalogue/dreamlife-schemas.js";
import { graph } from "../studio/graph.js";
import { briefs } from "../studio/manifest.js";

function clock(text) {
  const time = text.toLowerCase();
  const hour = time.match(/^(\d\d?):\d\d/);
  if (hour) return +hour[1];
  return {
    dawn: 5,
    morning: 9,
    noon: 12,
    afternoon: 14,
    sunset: 17,
    dusk: 18,
    evening: 19,
    night: 21,
  }[time];
}
function predicate(p, state) {
  if (!p) return true;
  switch (p.type) {
    case "all":
      return p.children.every((x) => predicate(x, state));
    case "any":
      return p.children.some((x) => predicate(x, state));
    case "not":
      return !predicate(p.child, state);
    case "hasFlag":
      return state.flags.includes(p.id);
    case "hasItem":
      return state.inventory.includes(p.id);
    case "knows":
      return state.knowledge[p.actor]?.includes(p.id);
    case "axisAtLeast":
      return (state.relationships[p.actor]?.[p.axis] || 0) >= p.value;
    case "routeIs":
      return state.routes?.[p.actor]?.includes(p.route);
    default:
      return false;
  }
}
export function branchChecks(ch, initial = {}) {
  const model = graph(ch),
    errors = [...model.errors];
  if (errors.length) return errors;
  const reached = new Set(),
    activated = new Set();
  let budget = 4096;
  function walk(n, state, last, mood) {
    const nextMood = n.environment.mood.toLowerCase();
    if (
      mood &&
      n.sceneType !== "transition" &&
      [
        ["calm", "panic"],
        ["joyful", "despair"],
      ].some(
        (pair) =>
          pair.includes(mood) && pair.includes(nextMood) && mood !== nextMood,
      )
    )
      errors.push({ sceneId: n.sceneId, code: "mood" });
    if (--budget < 0) throw Error("complexity");
    reached.add(n);
    const time = clock(n.environment.timeOfDay);
    if (time != null && last != null && time < last)
      errors.push({ sceneId: n.sceneId, code: "timeline" });
    for (const beat of n.beats) {
      if (!predicate(beat.condition, state)) continue;
      for (const [, item] of beat.text.matchAll(/\[(?:hasItem|clue):(\w+)\]/g))
        if (!state.inventory.includes(item))
          errors.push({ sceneId: n.sceneId, code: "inventory" });
      for (const [, actor, fact] of beat.text.matchAll(
        /\[knows:(\w+):(\w+)\]/g,
      ))
        if (!state.knowledge[actor]?.includes(fact))
          errors.push({ sceneId: n.sceneId, code: "knowledge" });
    }
    let count = 0;
    for (const [i, edge] of n.edges.entries()) {
      const c = n.choices?.[i];
      if (!predicate(c?.condition, state)) continue;
      activated.add(edge);
      count++;
      const next = structuredClone(state),
        fx = c?.effects || {};
      next.flags.push(...(fx.flags || []));
      next.inventory.push(...(fx.items || []));
      for (const [id, delta] of Object.entries(fx.relationships || {}))
        for (const [axis, d] of Object.entries(delta)) {
          const rel = (next.relationships[id] ??= {});
          rel[axis] = (rel[axis] || 0) + d;
        }
      walk(edge.to, next, time ?? last, nextMood);
    }
    if (n.edges.length && !count)
      errors.push({ sceneId: n.sceneId, code: "dead" });
  }
  try {
    walk(
      model.nodes.find((n) => n.sceneId === ch.startSceneId),
      structuredClone({
        flags: [],
        inventory: [],
        knowledge: {},
        relationships: {},
        ...initial,
      }),
    );
  } catch {
    errors.push({ code: "complexity" });
  }
  for (const edge of model.edges)
    if (!activated.has(edge))
      errors.push({ sceneId: edge.from.sceneId, code: "condition" });
  return errors;
}
export function validateContinuity(input, body) {
  const data = wire("chapter", input);
  const { chapter: ch, continuityReport: r } = data,
    { storyBible: b } = body,
    state = {
      ...body.playerState,
      knowledge: knowledgeMap(body.playerState.knowledge),
    };
  requireThat(
    r.passed &&
      !r.warnings.length &&
      ch.chapterOrder === body.chapterNumber &&
      safeId(ch.chapterId) &&
      ch.scenes.length >= 2 &&
      ch.scenes.length <= 120 &&
      data.assetManifest.length &&
      prose(ch.chapterTitle) &&
      prose(ch.chapterSummary),
    "continuity",
  );
  requireThat(
    r.factsReferenced.every((f) => b.canonicalFacts.includes(f)),
    "fact",
  );
  const ids = b.cast.map((a) => a.id);
  const lines = new Set(),
    choices = new Set();
  const storyText = JSON.stringify(ch);
  for (const fact of b.canonicalFacts) {
    const m = fact.match(/^(.{1,120}?)\s*(?:=|:|\bis\b)\s*([^.!?\n]+)[.!?]?$/i);
    if (!m) continue;
    const subject = m[1].trim().toLowerCase();
    const value = m[2].trim().toLowerCase();
    for (const s of ch.scenes)
      for (const beat of s.beats) {
        const line = beat.text.toLowerCase();
        for (const op of [" is ", ": ", "="]) {
          const prefix = subject + op;
          if (line.includes(prefix))
            requireThat(
              line
                .split(prefix)
                .slice(1)
                .every(
                  (t) =>
                    t
                      .trim()
                      .split(/[.!?\n]/)[0]
                      .trim() === value,
                ),
              "fact",
            );
        }
      }
  }
  checkBoundaries(storyText, body.playerPrefs);
  if (!b.cast.some((a) => a.romanceEligible))
    requireThat(
      !/\b(kiss(?:ed)?|romantic|flirt(?:ed)?)\b|亲吻|hôn nhau/i.test(storyText),
      "route",
    );
  for (const a of b.cast)
    if (prose(a.secret) && a.secret.length >= 6)
      requireThat(!storyText.includes(a.secret), "secret");
  for (const s of ch.scenes) {
    requireThat(
      safeId(s.sceneId) &&
        s.beats.length &&
        Object.values(s.environment).every((v) => prose(v, 300)),
      "scene",
    );
    requireThat(
      b.setting.primaryLocations.includes(s.environment.location) ||
        b.chapterOutlines.some(
          (o) =>
            o.chapter === ch.chapterOrder &&
            o.primaryLocation === s.environment.location,
        ),
      "location",
    );
    requireThat(
      s.characterPresence.every((x) => ids.includes(x) || x === "player"),
      "cast",
    );
    requireThat(
      s.isChapterEnd
        ? !s.choices.length &&
            (!s.nextSceneId || s.nextSceneId === "CHAPTER_COMPLETE")
        : s.nextSceneId !== "CHAPTER_COMPLETE",
      "terminal",
    );
    if (s.isChapterEnd) {
      s.outcome = ch.chapterTitle;
      s.nextSceneId = null;
    }
    for (const [i, beat] of s.beats.entries()) {
      const line = beat.text.toLowerCase().replace(/\s+/g, " ");
      requireThat(prose(beat.text) && !lines.has(line), "repeat");
      lines.add(line);
      requireThat(
        ["", "narrator", "player"].includes(beat.speakerId) ||
          s.characterPresence.includes(beat.speakerId),
        "speaker",
      );
      requireThat(
        !/new secret:|contradicts:|previously unknown secret/i.test(line),
        "secret",
      );
      if (beat.emotion === "blush")
        requireThat(
          b.cast.find((a) => a.id === beat.speakerId)?.romanceEligible,
          "route",
        );
      beat.id = "b" + ch.scenes.indexOf(s) + "_" + i;
      beat.expression = beat.emotion;
      beat.shot = beat.framing;
    }
    for (const c of s.choices) {
      const fx = c.stateEffects;
      requireThat(
        fx.cluesAdd.every(
          (id) =>
            b.canonicalFacts.includes("item:" + id) ||
            state.inventory.includes(id),
        ),
        "grant",
      );
      requireThat(
        prose(c.label) &&
          safeId(c.choiceId) &&
          !choices.has(c.choiceId) &&
          [...fx.flagsAdd, ...fx.cluesAdd].every(safeId),
        "choice",
      );
      choices.add(c.choiceId);
      for (const [actor, deltas] of Object.entries(fx.relationshipDeltas)) {
        const a = b.cast.find((x) => x.id === actor);
        requireThat(
          a &&
            Object.keys(deltas).every((k) =>
              a.relationshipDimensions.includes(k),
            ),
          "axis",
        );
      }
      c.id = c.choiceId;
      c.effects = {
        flags: fx.flagsAdd,
        items: fx.cluesAdd,
        relationships: fx.relationshipDeltas,
      };
      delete c.stateEffects;
    }
  }
  const errors = branchChecks(ch, state);
  requireThat(!errors.length, errors[0]?.code);
  const order = ch.scenes.map((s) => s.sceneId);
  requireThat(
    order[0] === ch.startSceneId &&
      ch.scenes.every((s, i) =>
        [s.nextSceneId, ...s.choices.map((c) => c.targetSceneId)]
          .filter(Boolean)
          .every((t) => order.indexOf(t) > i),
      ),
    "order",
  );
  return data;
}

export function buildPackage(d, data, hash) {
  const { concept: c, storyBible: b } = d.versions.at(-1).data;
  const prefix = "private." + d.id + ".",
    ch = structuredClone(data.chapter);
  const pkg = {
    id: d.id,
    owner: d.owner,
    packageVersion: hash,
    visibility: "private",
    status: "draft",
    title: c.title,
    premise: c.premise,
    genre: d.form.genre,
    plannedChapters: c.plannedChapters,
    contentNotes: c.contentNotes,
    cover: prefix + "cover",
    hero: prefix + "hero",
    heroTall: prefix + "tall",
    back: prefix + "back",
    portraitOptions: concepts(d),
    permitsRomance: b.cast.some((a) => a.romanceEligible),
    cast: b.cast.map((a) => ({
      id: a.id,
      name: a.name,
      gender: a.gender,
      role: a.role,
      portrait: prefix + a.id + ".portrait",
      supportedRoutes: [a.routeType],
      adult: Number(a.visualSpec.ageRange.match(/\d+/)?.[0]) >= 18,
      romanceEligible: a.romanceEligible,
      relationshipDimensions: a.relationshipDimensions,
      initialState: a.initialState,
    })),
    chapters: [...d.chapters.map((x) => x.chapter), ch],
    facts: [],
    continuityPassed: true,
  };
  ch.assets = briefs(pkg, ch, data.assetManifest);
  ch.sceneIds = ch.scenes.map((s) => s.sceneId);
  ch.completionRule = {
    type: "confirmFinalBeat",
    terminals: ch.scenes.filter((s) => s.outcome).map((s) => s.sceneId),
  };
  for (const s of ch.scenes) {
    const media = ch.assets.filter((a) => a.sceneId === s.sceneId);
    s.assetManifest = {
      background:
        prefix +
        ch.chapterId +
        "." +
        media.find((a) => a.type === "background").assetId,
    };
    for (const beat of s.beats)
      if (["narrator", "player", ""].includes(beat.speakerId)) {
        beat.voice = beat.speakerId;
        beat.speakerId = null;
      }
  }
  const options = pkg.chapters.flatMap((ch) =>
    ch.scenes.flatMap((s) => s.choices),
  );
  pkg.flags = [...new Set(options.flatMap((c) => c.effects.flags))];
  pkg.items = [...new Set(options.flatMap((c) => c.effects.items))];
  requireThat(!validateStoryPackage(pkg).length, "package");
  return pkg;
}
