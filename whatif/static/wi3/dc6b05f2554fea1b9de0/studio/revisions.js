import {
  validateStoryPackage,
  portraits,
} from "../catalogue/dreamlife-schemas.js";
import { branchChecks } from "../forge/continuity.js";
import {
  clean,
  digest,
  keys,
  prose,
  safeId,
  requireThat,
  axes,
  canonical,
} from "../forge/contracts.js";
import { blockers, briefs } from "./manifest.js";

export function scene(id, text, storyId) {
  return {
    sceneId: id,
    sceneType: "narrative",
    environment: {
      location: "",
      timeOfDay: "",
      weather: "",
      cameraMove: "",
      mood: "",
    },
    characterPresence: [],
    beats: [
      {
        id: "beat_" + id,
        text,
        speakerId: null,
        emotion: "neutral",
        framing: "wide",
      },
    ],
    choices: [],
    nextSceneId: null,
    outcome: "End",
    assetManifest: {
      background: "private." + storyId + "." + id + ".background",
    },
  };
}
export function order(ch) {
  ch.sceneIds = ch.scenes.map((s) => s.sceneId);
  ch.completionRule = {
    type: "confirmFinalBeat",
    terminals: ch.scenes.filter((s) => s.outcome).map((s) => s.sceneId),
  };
}
export function newPackage(d, title, name, text) {
  requireThat([title, name, text].every((x) => prose(x)));
  const prefix = "private." + d.id + ".";
  const ch = {
    chapterId: "ch1",
    chapterOrder: 1,
    chapterTitle: title,
    startSceneId: "start",
    scenes: [scene("start", text, d.id)],
  };
  const pkg = {
    id: d.id,
    owner: d.owner,
    title,
    genre: "historical",
    status: "draft",
    visibility: "private",
    packageVersion: "initial",
    cover: prefix + "cover",
    hero: prefix + "hero",
    heroTall: prefix + "tall",
    back: prefix + "back",
    plannedChapters: 1,
    portraitOptions: portraits.map((id) => ({
      id,
      src: prefix + "player." + id,
    })),
    cast: [
      {
        id: "actor",
        name,
        portrait: prefix + "actor",
        supportedRoutes: ["friendship"],
        relationshipDimensions: ["trust"],
      },
    ],
    flags: [],
    items: [],
    facts: [],
    chapters: [ch],
  };
  order(ch);
  ch.assets = briefs(pkg, ch, []);
  return clean(pkg);
}
export function diagnostics(pkg) {
  const out = validateStoryPackage(pkg).map(({ path }) => ({ code: path }));
  for (const ch of pkg.chapters) {
    out.push(
      ...branchChecks(ch, {
        relationships: Object.fromEntries(
          pkg.cast.map((a) => [a.id, a.initialState || {}]),
        ),
        routes: Object.fromEntries(
          pkg.cast.map((a) => [a.id, a.supportedRoutes]),
        ),
      }),
    );
    for (const s of ch.scenes) {
      if (
        !s.characterPresence.every(
          (id) => id === "player" || pkg.cast.some((a) => a.id === id),
        ) ||
        s.beats.some(
          (b) => b.speakerId && !s.characterPresence.includes(b.speakerId),
        )
      )
        out.push({ code: "presence", sceneId: s.sceneId });
      if (
        s.merge &&
        !ch.scenes
          .find((n) => n.sceneId === s.merge.callbackSceneId)
          ?.beats.some((b) => b.condition)
      )
        out.push({ code: "callback", sceneId: s.sceneId });
    }
  }
  return out;
}
export function intake(value, owner) {
  const p = clean(value);
  requireThat(
    p.owner === owner &&
      /^d_[a-f0-9]{32}$/.test(p.id) &&
      p.status === "draft" &&
      !validateStoryPackage(p).length,
    "import",
  );
  keys(p, [
    "owner",
    "visibility",
    "id",
    "status",
    "genre",
    "title",
    "premise",
    "packageVersion",
    "plannedChapters",
    "contentNotes",
    "cover",
    "hero",
    "heroTall",
    "back",
    "portraitOptions",
    "cast",
    "flags",
    "facts",
    "items",
    "chapters",
    "permitsRomance",
    "continuityPassed",
  ]);
  requireThat(
    prose(p.title, 200) &&
      p.chapters.length <= 60 &&
      [p.flags, p.items, p.facts].every(
        (list) => Array.isArray(list) && list.every(safeId),
      ),
  );
  for (const a of p.cast) {
    keys(a, [
      "id",
      "name",
      "gender",
      "role",
      "portrait",
      "supportedRoutes",
      "initialState",
      "relationshipDimensions",
      "adult",
      "romanceEligible",
    ]);
    requireThat(
      prose(a.name, 120) &&
        a.relationshipDimensions.every((x) => axes.includes(x)) &&
        a.supportedRoutes.every((x) =>
          ["friendship", "rivalry", "neutral", "mentor", "alliance"].includes(
            x,
          ),
        ) &&
        !a.romanceEligible &&
        !a.relationshipDimensions.some((x) =>
          ["affection", "intimacy"].includes(x),
        ),
      "route",
    );
  }
  for (const portrait of p.portraitOptions)
    keys(portrait, ["id", "src", "label", "brief", "status"]);
  for (const ch of p.chapters) {
    keys(ch, [
      "chapterId",
      "chapterTitle",
      "chapterSummary",
      "chapterOrder",
      "startSceneId",
      "scenes",
      "sceneIds",
      "completionRule",
      "assets",
    ]);
    requireThat(ch.scenes.length <= 120 && prose(ch.chapterTitle));
    for (const s of ch.scenes) {
      keys(s, [
        "sceneId",
        "sceneType",
        "environment",
        "characterPresence",
        "beats",
        "choices",
        "nextSceneId",
        "outcome",
        "assetManifest",
        "merge",
        "isChapterEnd",
      ]);
      keys(s.environment, [
        "timeOfDay",
        "location",
        "weather",
        "mood",
        "cameraMove",
      ]);
      keys(s.assetManifest, [
        "background",
        "backgroundTall",
        "illustration",
        "portraits",
      ]);
      requireThat(
        Array.isArray(s.characterPresence) &&
          Array.isArray(s.choices) &&
          Object.values(s.environment).every((v) => typeof v === "string"),
      );
      for (const b of s.beats) {
        keys(b, [
          "id",
          "speakerId",
          "emotion",
          "text",
          "framing",
          "condition",
          "shot",
          "expression",
          "voice",
        ]);
        requireThat(
          prose(b.text) &&
            [
              "neutral",
              "guarded",
              "warm",
              "conflicted",
              "surprised",
              "sorrow",
              "determined",
              "blush",
            ].includes(b.emotion),
        );
      }
      for (const c of s.choices) {
        keys(c, [
          "choiceId",
          "id",
          "label",
          "targetSceneId",
          "effects",
          "condition",
          "delayed",
          "delayedConsequenceNote",
          "stateEffects",
        ]);
        requireThat(
          prose(c.label, 500) &&
            (!c.choiceId || c.choiceId === c.id) &&
            !c.stateEffects,
          "effects",
        );
        delete c.stateEffects;
      }
    }
    // Imported provider claims are never evidence. Rebuild a fresh, unapproved brief set.
    ch.assets = briefs(p, ch, []);
  }
  p.continuityPassed = false;
  requireThat(!diagnostics(p).length, "import");
  return p;
}
export async function revision(d, input, action = "draft", authority) {
  const pkg = clean(input),
    prev = d.studio.at(-1);
  requireThat(
    pkg.owner === d.owner && pkg.id === d.id && pkg.visibility === "private",
    "owner",
  );
  const before = prev?.pkg;
  if (action === "review") {
    requireThat(
      before?.status === "draft" &&
        canonical(pkg) === canonical(before) &&
        !diagnostics(pkg).length,
      "validation",
    );
  } else if (action === "published") {
    requireThat(
      before?.status === "review" &&
        canonical(pkg) === canonical(before) &&
        !diagnostics(pkg).length &&
        !blockers(pkg).length,
      "blocked",
    );
    const receipt = await authority?.publish?.({
      hash: prev.hash,
      version: pkg.packageVersion,
    });
    requireThat(
      receipt?.hash === prev.hash &&
        receipt.human === true &&
        receipt.authorized === true &&
        prose(receipt.id),
      "authority",
    );
    d.releases = [
      ...(d.releases || []),
      { hash: prev.hash, receipt: structuredClone(receipt) },
    ];
    d.published = prev.hash;
  } else if (action === "archived") {
    requireThat(before && canonical(before) === canonical(pkg), "stale");
  } else {
    requireThat(action === "draft", "state");
    pkg.continuityPassed = false;
  }
  pkg.status = action;
  const parent = prev?.hash || null;
  const chapterHashes = await Promise.all(pkg.chapters.map((ch) => digest(ch)));
  const orderHash = await digest(
    pkg.chapters.map((ch) => [ch.chapterId, ch.sceneIds]),
  );
  const hash = await digest({ parent, pkg });
  pkg.packageVersion = hash;
  d.studio.push({
    hash,
    parent,
    pkg: structuredClone(pkg),
    chapterHashes,
    orderHash,
  });
  return pkg;
}
export async function rollback(d, hash, authority) {
  requireThat(
    d.releases?.some((r) => r.hash === hash),
    "release",
  );
  const result = await authority?.rollback?.({ hash, expected: d.published });
  requireThat(result?.authorized === true && result.hash === hash, "authority");
  d.published = hash;
}
