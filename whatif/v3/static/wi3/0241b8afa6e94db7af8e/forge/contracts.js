import shapes from "./shapes.js";
import { genres, portraits } from "../catalogue/dreamlife-schemas.js";
import {
  normalizePreferences,
  computeRouteCompatibility,
} from "../catalogue/eligibility.js";

export const liveBase =
  "https://wzdkroxbfrlqijbeiwpk.supabase.co/functions/v1/whatif-ai";
export const axes = [
  "trust",
  "respect",
  "loyalty",
  "suspicion",
  "conflict",
  "affection",
  "intimacy",
];
export function requireThat(ok, code = "invalid") {
  if (!ok) throw new Error(code);
}
export const record = (x) =>
  x !== null &&
  typeof x === "object" &&
  !Array.isArray(x) &&
  Object.getPrototypeOf(x) === Object.prototype;
export const safeId = (x) =>
  typeof x === "string" &&
  /^[a-z][a-z0-9_]{0,79}$/.test(x) &&
  !(x in Object.prototype);
export const prose = (x, n = 8000) =>
  typeof x === "string" && !!x.trim() && x.length <= n;
export function keys(o, names) {
  requireThat(
    record(o) && Object.keys(o).every((k) => names.includes(k)),
    "fields",
  );
}
export function clean(x, depth = 0) {
  requireThat(depth <= 30, "depth");
  if (typeof x === "string") {
    requireThat(
      x.length <= 16000 &&
        !/[<>\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e\u2066-\u2069]|(?:javascript|vbscript|data|file|https?):|\/\/|\.\.[/\\]|%2e|%5c/i.test(
          x,
        ),
      "unsafe",
    );
    return x.replace(/\u2014/g, " - ").trim();
  }
  if (Array.isArray(x)) {
    requireThat(x.length <= 1000);
    return x.map((v) => clean(v, depth + 1));
  }
  if (record(x))
    return Object.fromEntries(
      Object.entries(x).map(([k, v]) => {
        requireThat(
          /^[\w-]{1,100}$/.test(k) &&
            !(k in Object.prototype) &&
            !/^(token|session|password|authorization|wallet|quota|balance|coins|credits|apiKey)$/i.test(
              k,
            ),
          "fields",
        );
        return [k, clean(v, depth + 1)];
      }),
    );
  requireThat(x === null || typeof x === "boolean" || Number.isSafeInteger(x));
  return x;
}
export function canonical(x) {
  if (Array.isArray(x)) return "[" + x.map(canonical).join(",") + "]";
  if (record(x))
    return (
      "{" +
      Object.keys(x)
        .sort()
        .map((k) => JSON.stringify(k) + ":" + canonical(x[k]))
        .join(",") +
      "}"
    );
  return JSON.stringify(x);
}
export async function digest(x) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(canonical(x)),
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
function shape(value, rule, path = "") {
  if (Array.isArray(rule)) {
    requireThat(Array.isArray(value), "array");
    for (const item of value) shape(item, rule[0], path + "[]");
  } else if (record(rule)) {
    const schema =
      path.endsWith(".cast[]") && value?.knowledge !== undefined
        ? { ...rule, knowledge: ["string"] }
        : rule;
    keys(value, Object.keys(schema));
    for (const [key, sub] of Object.entries(schema)) {
      if (key === "nextSceneId" && value[key] === null) continue;
      if (key === "delayedConsequenceNote" && value[key] == null) continue;
      shape(value[key], sub, path + "." + key);
    }
  } else if (rule.endsWith("Map")) {
    requireThat(record(value));
    for (const [k, v] of Object.entries(value)) {
      requireThat(safeId(k));
      if (rule === "numberMap")
        requireThat(
          axes.includes(k) && Number.isSafeInteger(v) && Math.abs(v) <= 100,
          "axis",
        );
      else shape(v, "numberMap");
    }
  } else if (rule === "prompt_ready") requireThat(value === rule, "status");
  else if (rule.includes("|"))
    requireThat(rule.split("|").includes(value), "enum");
  else requireThat(typeof value === rule, "type");
}
export function wire(kind, input) {
  const data = clean(input);
  if (kind === "plan" && data.needsFollowUp === true) {
    keys(data, Object.keys(shapes.plan));
    requireThat(
      Array.isArray(data.followUpQuestions) &&
        data.followUpQuestions.length >= 1 &&
        data.followUpQuestions.length <= 3 &&
        data.followUpQuestions.every((q) => prose(q, 500)),
      "questions",
    );
    return { needsFollowUp: true, followUpQuestions: data.followUpQuestions };
  }
  if (kind === "plan") data.followUpQuestions ??= [];
  shape(data, shapes[kind]);
  return data;
}
export function checkBoundaries(text, prefs) {
  const filter = {
    violence: /\b(violence|murder|bloodshed)\b|暴力|bạo lực/i,
    horror: /\bhorror\b|恐怖|kinh dị/i,
    sexual_themes: /\b(sexual|erotic)\b|色情|tình dục/i,
    grief: /\b(grief|bereavement)\b|丧亲|đau buồn/i,
  };
  requireThat(
    !prefs.boundaries.some((b) => filter[b].test(text)) &&
      (!prefs.customBoundary ||
        !text.toLowerCase().includes(prefs.customBoundary.toLowerCase())),
    "boundary",
  );
}
export function validatePlan(input, prefs) {
  const data = wire("plan", input);
  if (data.needsFollowUp) return data;
  const { concept: c, storyBible: b } = data;
  requireThat(
    [
      c.title,
      c.genre,
      c.tone,
      c.premise,
      c.centralConflict,
      b.timelineStart,
      b.setting.era,
      b.setting.atmosphere,
    ].every((x) => prose(x)) &&
      c.plannedChapters > 0 &&
      c.plannedChapters <= 60 &&
      b.version > 0,
    "concept",
  );
  requireThat(
    [
      c.majorThemes,
      c.endingArchetypes,
      b.cast,
      b.actOutline,
      b.chapterOutlines,
      b.setting.primaryLocations,
      b.worldRules,
      b.canonicalFacts,
    ].every((a) => a.length) &&
      b.actOutline.every(
        (a) => a.act > 0 && prose(a.chapterRange) && prose(a.summary),
      ),
    "outline",
  );
  const ids = new Set(b.cast.map((n) => n.id));
  requireThat(
    ids.size === b.cast.length &&
      b.chapterOutlines.every(
        (ch) =>
          ch.chapter > 0 &&
          ch.chapter <= c.plannedChapters &&
          ch.focusCharacters.every((id) => ids.has(id)),
      ),
    "cast",
  );
  for (const n of b.cast) {
    requireThat(
      safeId(n.id) &&
        !["player", "narrator"].includes(n.id) &&
        [
          n.role,
          n.gender,
          n.name,
          n.goal,
          n.personality,
          n.flaw,
          ...Object.values(n.visualSpec),
        ].every((x) => prose(x, 1000)) &&
        n.relationshipDimensions.every((x) => axes.includes(x)) &&
        Object.keys(n.initialState).every((x) =>
          n.relationshipDimensions.includes(x),
        ),
      "cast",
    );
    // Keep optional knowledge absent when the service did not supply it.
    n.adult = Number(n.visualSpec.ageRange.match(/\d+/)?.[0]) >= 18;
    n.supportedRoutes = [n.routeType];
  }
  const routes = computeRouteCompatibility(
    { cast: b.cast, permitsRomance: true },
    prefs,
  );
  for (const n of b.cast) {
    requireThat(
      routes[n.id].eligible ||
        (!n.romanceEligible &&
          n.routeType !== "romance" &&
          routes[n.id].axes.length === n.relationshipDimensions.length),
      "route",
    );
    delete n.adult;
    delete n.supportedRoutes;
  }
  checkBoundaries(
    JSON.stringify([
      c.premise,
      c.centralConflict,
      c.contentNotes,
      b.cast,
      b.chapterOutlines,
    ]),
    prefs,
  );
  return data;
}
// Server-accepted literals (whatif-ai dreamlife-plan). Keep in lockstep.
export const tones = [
  "dramatic",
  "warm",
  "suspenseful",
  "melancholic",
  "adventurous",
  "grounded",
];
const legacyTones = { mysterious: "suspenseful", hopeful: "warm" };
export const toneOf = (x) =>
  tones.includes(x) ? x : legacyTones[x] || "warm";
// The service reads contentBoundaries: string[]; local validators keep the
// boundaries/customBoundary pair, so both travel together.
export function wirePrefs(input) {
  const p = normalizePreferences(input);
  return {
    ...p,
    contentBoundaries: [...p.boundaries, p.customBoundary].filter(
      (x) => typeof x === "string" && x.trim(),
    ),
  };
}
const genderOf = { female: "female", male: "male", non_binary: "nonbinary" };
export function knowledgeMap(x) {
  if (!Array.isArray(x)) return record(x) ? x : {};
  const out = {};
  for (const line of x) {
    const [actor, fact] = String(line).split(".");
    if (actor && fact) (out[actor] ??= []).push(fact);
  }
  return out;
}
export function planBody(d, revisionNote) {
  const { idea, genre, role, lang, chapterTarget, answers = [] } = d.form;
  const tone = toneOf(d.form.tone);
  requireThat(
    prose(idea, 4000) &&
      genres.includes(genre) &&
      [30, 40, 60].includes(chapterTarget) &&
      answers.length <= 3 &&
      answers.every((x) => prose(x, 500)),
    "idea",
  );
  const body = {
    idea: [idea, ...answers].join("\n"),
    genre,
    tone,
    role,
    lang,
    chapterTarget,
    playerPrefs: wirePrefs(d.form.prefs),
  };
  if (revisionNote !== undefined) {
    requireThat(prose(revisionNote, 800) && d.versions.length, "note");
    Object.assign(body, {
      revisionNote,
      previousBible: d.versions.at(-1).data.storyBible,
    });
  }
  requireThat(
    prose(body.idea, 1200) &&
      typeof role === "string" &&
      role.length <= 300 &&
      /^[a-z]{2}(-[a-zA-Z]{2})?$/.test(lang),
    "idea",
  );
  return clean(body);
}
export function concepts(d) {
  const v = d.versions.at(-1);
  requireThat(v && v.hash === d.approved, "approval");
  return portraits.map((id, i) => ({
    id,
    src: "private." + d.id + ".v" + d.versions.length + "." + id,
    label: id.toUpperCase() + " · " + v.data.concept.tone,
    brief: [
      v.data.storyBible.setting.era,
      d.form.role || "Player",
      ["ochre", "sage", "cobalt", "rose"][i % 4],
      i < 4 ? "F" : "M",
    ].join(" · "),
    status: "brief",
  }));
}
export function chapterBody(d) {
  const v = d.versions.at(-1),
    player = concepts(d).find((x) => x.id === d.portrait);
  requireThat(
    player &&
      prose(d.name, 120) &&
      Array.from(new Intl.Segmenter().segment(d.name.trim())).length <= 24,
    "portrait",
  );
  const number = d.chapters.length + 1;
  requireThat(number <= v.data.concept.plannedChapters, "chapter");
  const state = d.continuity || {};
  if (number > 1)
    requireThat(
      state.completed === d.chapters.at(-1).hash && state.decisions?.length,
      "checkpoint",
    );
  if (number > 1) {
    const ch = d.chapters.at(-1).chapter;
    requireThat(
      state.decisions.every((m) =>
        ch.scenes
          .find((s) => s.sceneId === m.sceneId)
          ?.choices.some((c) => c.id === m.choiceId),
      ),
      "decision",
    );
    const ids = new Set(v.data.storyBible.cast.map((a) => a.id));
    requireThat(
      [...(state.flags || []), ...(state.inventory || [])].every(safeId) &&
        record(state.knowledge || {}) &&
        record(state.relationships || {}),
      "state",
    );
    for (const [actor, items] of Object.entries(state.knowledge || {}))
      requireThat(
        ids.has(actor) && Array.isArray(items) && items.every(safeId),
        "knowledge",
      );
    for (const [actor, rel] of Object.entries(state.relationships || {})) {
      const npc = v.data.storyBible.cast.find((a) => a.id === actor);
      requireThat(
        npc &&
          record(rel) &&
          Object.entries(rel).every(
            ([axis, value]) =>
              npc.relationshipDimensions.includes(axis) &&
              Number.isSafeInteger(value) &&
              Math.abs(value) <= 100,
          ),
        "axis",
      );
    }
    requireThat(
      (state.recentEvents || []).every(
        (e) => safeId(e.sceneId) && safeId(e.beatId),
      ),
      "events",
    );
  }
  const playerState = {
    flags: state.flags || [],
    inventory: state.inventory || [],
    relationships:
      state.relationships ||
      Object.fromEntries(
        v.data.storyBible.cast.map((a) => [a.id, a.initialState]),
      ),
    knowledge: Object.entries(knowledgeMap(state.knowledge)).flatMap(
      ([actor, items]) => items.map((id) => actor + "." + id),
    ),
    decisions: (state.decisions || []).map(({ sceneId, choiceId }) => ({
      chapter: number - 1,
      sceneId,
      choiceId,
      summary:
        d.chapters
          .at(-1)
          ?.chapter.scenes.find((s) => s.sceneId === sceneId)
          ?.choices.find((c) => c.id === choiceId)
          ?.label?.trim() || sceneId + "." + choiceId,
    })),
    recentEvents: (state.recentEvents || [])
      .slice(-20)
      .map(({ sceneId, beatId }) => sceneId + "." + beatId),
  };
  return clean({
    lang: d.form.lang,
    chapterNumber: number,
    storyBible: v.data.storyBible,
    playerPortrait: {
      id: player.id,
      label: player.label,
      gender:
        genderOf[v.prefs?.playerGender] ||
        (player.brief.endsWith("· M") ? "male" : "female"),
      brief: player.brief,
      displayName: d.name,
    },
    playerPrefs: wirePrefs(v.prefs),
    playerState,
  });
}
export async function transport(kind, body, signal, base = liveBase) {
  requireThat(
    ["plan", "chapter", "health"].includes(kind) &&
      (base === liveBase ||
        /^http:\/\/(127\.0\.0\.1|localhost):\d+\/api\/dreamlife$/.test(base)),
    "endpoint",
  );
  const health = kind === "health";
  const response = await fetch(
    base + (health || base !== liveBase ? "/" : "/dreamlife-") + kind,
    {
      signal: AbortSignal.any([signal, AbortSignal.timeout(150000)]),
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      ...(!health && {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    },
  );
  if (!response.ok) {
    const retry = response.headers.get("Retry-After");
    throw Object.assign(Error("http" + response.status), {
      retryAt: retry
        ? isFinite(+retry)
          ? Date.now() + Number(retry) * 1000
          : Date.parse(retry)
        : 0,
    });
  }
  const text = await response.text();
  requireThat(
    text.length <= 1000000 &&
      response.headers.get("content-type")?.includes("application/json"),
    "json",
  );
  const value = JSON.parse(text);
  if (health) {
    requireThat(value.ok === true && value.dreamlife === true, "health");
    return {
      ok: true,
      dreamlife: true,
      dreamlife_v2:
        value.dreamlife_v2 === true ||
        (Array.isArray(value.features) &&
          value.features.includes("dreamlife_v2")),
    };
  }
  requireThat(record(value.data), "json");
  return value.data;
}
