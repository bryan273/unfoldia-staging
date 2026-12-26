import { validateChapterRules } from "./rules.js";
export const genres = [
  "historical",
  "fantasy",
  "romance",
  "school",
  "mystery",
  "scifi",
  "career",
  "survival",
  "family",
  "slice_of_life",
];
export const portraits = ["f1", "f2", "f3", "f4", "m1", "m2", "m3", "m4"];
export const sampleIds = [
  "sample_palace",
  "sample_gala",
  "sample_harbor",
  "sample_mystery",
];
// The 45s Dream Life trial is a standalone prelude. It borrows approved sample art
// (assetStory) and the shared dream landing plate, never a sample's plot.
export const trialIds = ["trial_prelude"];
const types = [
  "narrative",
  "dialogue",
  "major_decision",
  "cinematic_cg",
  "exploration",
  "relationship",
  "motion",
  "video_cutscene",
  "transition",
];
const id = (x) => typeof x === "string" && /^[a-z][a-z0-9_]{0,79}$/.test(x);
export function validateStoryPackage(s) {
  const errors = [];
  const check = (valid, path) => {
    if (!valid) errors.push({ path });
  };
  const unique = (arr, key) =>
    Array.isArray(arr) &&
    arr.length > 0 &&
    arr.every((x) => id(x?.[key])) &&
    new Set(arr.map((x) => x[key])).size === arr.length;
  try {
    check(
      id(s.id) &&
        !!s.title?.trim() &&
        genres.includes(s.genre) &&
        !!s.packageVersion,
      "metadata",
    );
    check(
      sampleIds.includes(s.id) || trialIds.includes(s.id)
        ? s.isSampleDemo === true && s.visibility === "public" && !s.owner
        : !s.isSampleDemo && s.visibility === "private" && !!s.owner,
      "namespace",
    );
    check(
      ["draft", "review", "published", "archived"].includes(s.status),
      "status",
    );
    check(
      s.portraitOptions.map((p) => p.id).join() === portraits.join() &&
        new Set(s.portraitOptions.map((p) => p.src)).size === 8,
      "portraits",
    );
    check(
      unique(s.cast, "id") &&
        s.cast.every(
          (n) =>
            n.name &&
            n.portrait &&
            Array.isArray(n.supportedRoutes) &&
            Array.isArray(n.relationshipDimensions),
        ),
      "cast",
    );
    const mediaId = (key) =>
      typeof key === "string" && /^([a-z0-9_-]+\.)+[a-z0-9_-]+$/.test(key);
    const trial = trialIds.includes(s.id);
    if (trial) check(sampleIds.includes(s.assetStory), "trial.assets");
    const prefix =
      (s.isSampleDemo ? "samples." : "private.") +
      (trial ? s.assetStory : s.id) +
      ".";
    const owned = (key) =>
      mediaId(key) &&
      (key.startsWith(prefix) || (trial && key.startsWith("shell.landing-")));
    for (const key of [
      s.cover,
      s.hero,
      s.heroTall,
      s.back,
      ...s.cast.map((n) => n.portrait),
      ...s.portraitOptions.map((p) => p.src),
    ]) {
      check(owned(key), "media");
    }
    check(
      new Set(s.cast.map((n) => n.portrait)).size === s.cast.length,
      "cast.portraits",
    );
    if (s.isSampleDemo) {
      check(
        s.chapters.length === 1 && s.chapters[0].chapterId === "ch1",
        "sample.chapters",
      );
      check(
        s.cast.map((n) => n.id).join() === "witness0,witness1",
        "sample.cast",
      );
    }
    check(
      unique(s.chapters, "chapterId") &&
        Number.isSafeInteger(s.plannedChapters) &&
        s.plannedChapters >= s.chapters.length,
      "chapters",
    );
    for (const ch of s.chapters) {
      check(unique(ch.scenes, "sceneId"), "scenes");
      const map = new Map(ch.scenes.map((n) => [n.sceneId, n]));
      check(
        ch.sceneIds?.join() === ch.scenes.map((n) => n.sceneId).join(),
        "scene order",
      );
      check(
        ch.completionRule?.type === "confirmFinalBeat" &&
          ch.completionRule.terminals.join() ===
            ch.scenes
              .filter((n) => n.outcome)
              .map((n) => n.sceneId)
              .join(),
        "completion",
      );
      const incoming = new Map();
      for (const scene of ch.scenes) {
        for (const target of [
          scene.nextSceneId,
          ...(scene.choices || []).map((c) => c.targetSceneId),
        ].filter(Boolean)) {
          incoming.set(target, (incoming.get(target) || 0) + 1);
        }
      }
      for (const [target, count] of incoming) {
        if (count > 1)
          check(
            map.get(target)?.merge?.reason?.trim() &&
              map.has(map.get(target)?.merge?.callbackSceneId),
            target + ".merge",
          );
      }
      const seen = new Set(),
        active = new Set(),
        beats = new Set();
      function walk(key) {
        const n = map.get(key);
        if (!n || active.has(key)) {
          check(false, "target." + key);
          return;
        }
        if (seen.has(key)) return;
        seen.add(key);
        active.add(key);
        check(
          types.includes(n.sceneType) &&
            unique(n.beats, "id") &&
            !!n.assetManifest?.background,
          key,
        );
        for (const beat of n.beats) {
          check(
            !beats.has(beat.id) &&
              !!beat.text?.trim() &&
              (!beat.speakerId ||
                beat.speakerId === "player" ||
                s.cast.some((a) => a.id === beat.speakerId)),
            beat.id,
          );
          beats.add(beat.id);
        }
        const manifest = n.assetManifest;
        for (const asset of [
          manifest.background,
          manifest.backgroundTall,
          manifest.illustration,
          ...(manifest.portraits || []),
        ].filter(Boolean)) {
          check(owned(asset), key + ".asset");
        }
        if (n.sceneType === "video_cutscene") {
          const stem = {
            sample_gala: "video.cutscene_gala_entrance",
            sample_palace: "video.cutscene_palace_lanterns",
          }[s.id];
          check(
            s.isSampleDemo
              ? !!stem && manifest.video === stem
              : mediaId(manifest.video) && manifest.video.startsWith(prefix),
            key + ".video",
          );
        }
        const choices = n.choices || [];
        check(
          Number(!!n.nextSceneId) +
            Number(!!choices.length) +
            Number(!!n.outcome) ===
            1,
          key + ".exits",
        );
        if (choices.length)
          check(
            unique(choices, "id") &&
              new Set(choices.map((c) => c.targetSceneId)).size ===
                choices.length,
            key + ".choices",
          );
        for (const c of choices) {
          for (const [actor, deltas] of Object.entries(
            c.effects?.relationships || {},
          )) {
            check(
              Object.entries(deltas).every(
                ([axis, d]) =>
                  s.cast
                    .find((a) => a.id === actor)
                    ?.relationshipDimensions.includes(axis) &&
                  Number.isSafeInteger(d) &&
                  Math.abs(d) <= 100,
              ),
              key + ".effects",
            );
          }
          walk(c.targetSceneId);
        }
        if (n.nextSceneId) walk(n.nextSceneId);
        active.delete(key);
      }
      validateChapterRules(s, ch, check);
      walk(ch.startSceneId);
      check(seen.size === map.size, "unreachable");
    }
  } catch {
    check(false, "structure");
  }
  return errors;
}
