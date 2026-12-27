// Player portrait roles, localized like the rest of the sample copy.
const ROLES = [
  ["Observer", "观察者", "Người quan sát"],
  ["Keeper", "守护者", "Người canh giữ"],
  ["Messenger", "信使", "Sứ giả"],
  ["Delegate", "使节", "Đại diện"],
];
// Built-in sample Chapter 1s. Each story module is hand-authored in EN, ZH and VI;
// this file only supplies the shared branch topology, effects and asset slots.
import palace from "./stories/palace.js";
import gala from "./stories/gala.js";
import harbor from "./stories/harbor.js";
import mystery from "./stories/mystery.js";

export const LANGS = ["en", "zh", "vi"];
export const scripts = [palace, gala, harbor, mystery];
export function getLang() {
  const lang = (globalThis.document?.documentElement?.lang || "en")
    .split("-")[0]
    .toLowerCase();
  return LANGS.includes(lang) ? lang : "en";
}

const W0 = "witness0",
  W1 = "witness1";
const ENDINGS = ["testify", "bargain", "leave", "accuse"];
const SPEAKERS = { n: null, p: "player", w0: W0, w1: W1 };
// Media is reviewed per legacy scene slot. New scenes reuse an approved slot so the
// registry bindings stay valid and no new artwork is requested.
const SLOTS = {
  arrival: [1],
  film: [2],
  search: [2],
  witness: [3, W0, "guarded"],
  counterpart: [2, W1, "conflicted"],
  passage: [3],
  threshold: [4],
  hearing: [4],
  testify: [1, W0, "determined"],
  bargain: [2, W0, "conflicted"],
  leave: [3, W0, "sorrow"],
  accuse: [4, W0, "guarded"],
};
const flags = [
  ...ENDINGS,
  "approach_firm",
  "approach_warm",
  "approach_sharp",
  "confide",
  "withhold",
  "dig",
  "watch",
];
// Choice semantics are shared so every story honors the same delayed consequences.
const EFFECTS = {
  approach_firm: { flags: ["approach_firm"], relationships: { [W0]: { respect: 1 } } },
  approach_warm: { flags: ["approach_warm"], relationships: { [W0]: { trust: 1 } } },
  approach_sharp: { flags: ["approach_sharp"], relationships: { [W0]: { suspicion: 1 } } },
  confide: { flags: ["confide"], relationships: { [W1]: { trust: 1 } } },
  withhold: { flags: ["withhold"], relationships: { [W1]: { respect: 1 } } },
  dig: { flags: ["dig"], items: ["lead"], knowledge: { [W1]: ["lead"] } },
  watch: { flags: ["watch"], relationships: { [W0]: { loyalty: 1 } } },
};
const DELAYED = {
  approach_sharp: {
    id: "sharp_unproven",
    sceneId: "hearing",
    condition: { type: "not", child: { type: "hasItem", id: "clue" } },
    effects: { relationships: { [W0]: { suspicion: 1 } } },
  },
  confide: {
    id: "confide_rewarded",
    sceneId: "hearing",
    condition: { type: "hasItem", id: "clue" },
    effects: { relationships: { [W1]: { trust: 1 } } },
  },
  withhold: {
    id: "withhold_noticed",
    sceneId: "threshold",
    condition: {
      type: "all",
      children: [
        { type: "hasFlag", id: "withhold" },
        { type: "hasItem", id: "lead" },
      ],
    },
    effects: { relationships: { [W1]: { conflict: 1 } } },
  },
};
const ENDING_EFFECTS = {
  testify: [{ trust: 1 }, { trust: 2, respect: 1 }],
  bargain: [{ respect: 1 }, { respect: 1, conflict: 1 }],
  leave: [{ suspicion: 1 }, { conflict: 2 }],
  accuse: [{ suspicion: 2 }, { conflict: 2 }],
};

// Compact predicate grammar used by the story modules, joined with "&".
function predicate(spec) {
  const one = (s) => {
    const [k, a, b, c] = s.split(":");
    switch (k) {
      case "item":
        return { type: "hasItem", id: a };
      case "flag":
        return { type: "hasFlag", id: a };
      case "romance":
      case "alliance":
        return { type: "routeIs", actor: a, route: k };
      case "at":
        return { type: "axisAtLeast", actor: a, axis: b, value: Number(c) };
      case "gender":
        return a === "other"
          ? {
              type: "not",
              child: {
                type: "any",
                children: ["female", "male"].map((gender) => ({
                  type: "playerIs",
                  gender,
                })),
              },
            }
          : { type: "playerIs", gender: a };
      case "proof":
        return {
          type: "all",
          children: [
            { type: "hasItem", id: "clue" },
            { type: "hasFlag", id: "testify" },
            { type: "axisAtLeast", actor: W1, axis: "trust", value: 2 },
          ],
        };
    }
    throw Error("predicate " + s);
  };
  if (!spec) return undefined;
  const parts = spec.split("&").map(one);
  return parts.length === 1 ? parts[0] : { type: "all", children: parts };
}

function build(S, lang) {
  const L = LANGS.indexOf(lang);
  const pick = (t) => t[L] || t[0];
  const id = "sample_" + S.key;
  const media = "samples." + id + ".";
  const plate = (i) => media + "scenes.sc" + i + "-wide";
  const cast = S.cast.map((c, i) => ({
    id: "witness" + i,
    name: pick(c.name),
    role: pick(c.role),
    gender: i ? "female" : "male",
    adult: S.key !== "mystery",
    romanceEligible: S.key !== "mystery",
    supportedRoutes: ["romance", "friendship", "alliance", "rivalry"],
    relationshipDimensions: i
      ? ["trust", "affection", "respect", "conflict"]
      : ["trust", "respect", "suspicion", "loyalty", "affection"],
    portrait: media + "npc.witness" + i + ".neutral",
  }));
  const portraitOptions = ["f", "m"].flatMap((group) =>
    [1, 2, 3, 4].map((n) => ({
      id: group + n,
      label:
        (group === "f" ? "F" : "M") +
        n +
        " · " +
        pick(ROLES[n - 1]),
      src: media + "player." + group + n + ".portrait",
      attireNote: S.attire,
    })),
  );
  const chapterTitle = pick(S.chapter);
  function beats(sceneId, slotEmotion) {
    let auto = 0;
    return S.beats[sceneId].map(([who, ...rest]) => {
      const o = typeof rest[3] === "object" ? rest[3] : {};
      const speakerId = SPEAKERS[who];
      const beat = {
        id: o.id || sceneId + "_" + ++auto,
        text: pick(rest.slice(0, 3)),
        speakerId,
        expression: o.e || (speakerId && speakerId !== "player" && slotEmotion) || "neutral",
      };
      if (o.if) beat.condition = predicate(o.if);
      if (o.fx) beat.effects = { relationships: o.fx };
      return beat;
    });
  }
  function scene(sceneId, sceneType, extra = {}) {
    const slot = extra.slot || sceneId;
    const [index, speaker, emotion] = SLOTS[slot] || [4];
    const n = {
      sceneId,
      sceneType,
      title: S.titles[sceneId] ? pick(S.titles[sceneId]) : chapterTitle,
      beats: beats(sceneId, emotion),
      assetManifest: {
        background: plate(index),
        lighting: ["dawn", "day", "dusk", "night"][index - 1],
        motion: ["pan-slow", "push-in", "parallax-drift", "pan-slow"][index - 1],
        portraits: speaker ? [media + "npc." + speaker + "." + emotion] : [],
      },
    };
    if (slot !== sceneId) n.assetSlot = slot;
    if (speaker) Object.assign(n, { speaker, emotion });
    if (extra.next) n.nextSceneId = extra.next;
    if (extra.merge)
      n.merge = { reason: pick(extra.merge[1]), callbackSceneId: extra.merge[0] };
    if (extra.choices)
      n.choices = extra.choices.map((c) => {
        const x = {
          id: c,
          label: pick(S.choices[c]),
          targetSceneId: c,
          effects: structuredClone(EFFECTS[c] || { flags: [c] }),
        };
        if (DELAYED[c]) x.delayed = structuredClone(DELAYED[c]);
        return x;
      });
    return n;
  }
  const merge = {
    approach: [
      "Every approach still leads to the same conversation, and the counterpart remembers how it began.",
      "无论怎样开场，都会走到同一场谈话，而对方记得它是怎么开始的。",
      "Mọi cách mở đầu đều dẫn tới cùng một cuộc trò chuyện, và người kia nhớ nó đã bắt đầu thế nào.",
    ],
    trust: [
      "Whether you confided or not, you cross the same courtyard, and the next room notices which.",
      "不管你是否吐露实情，都要穿过同一处庭院，而下一个房间会察觉其中的差别。",
      "Dù bạn có tâm sự hay không, bạn vẫn đi qua cùng một khoảng sân, và căn phòng kế tiếp sẽ nhận ra điều đó.",
    ],
    tactic: [
      "Both errands end at the same table, carrying different evidence.",
      "两条路都通向同一张桌子，只是带来的证据不同。",
      "Cả hai việc đều dẫn đến cùng một chiếc bàn, nhưng mang theo những chứng cứ khác nhau.",
    ],
  };
  const scenes = [
    scene("arrival", "narrative", { next: S.film ? "film" : "search" }),
  ];
  if (S.film) {
    const x = scene("film", "video_cutscene", { next: "search" });
    Object.assign(x.assetManifest, {
      video: "video." + S.film,
      poster: "video." + S.film + "_poster",
    });
    scenes.push(x);
  }
  const search = scene("search", "exploration", { next: "approach" });
  search.clue = pick(S.clue.label);
  search.hotspots = [
    {
      id: "inspect",
      label: pick(S.clue.label),
      text: pick(S.clue.text),
      asset: media + "clue",
      once: true,
      effects: { items: ["clue"], knowledge: { [W0]: ["clue"] } },
    },
  ];
  scenes.push(
    search,
    scene("approach", "dialogue", {
      slot: "witness",
      choices: ["approach_firm", "approach_warm", "approach_sharp"],
    }),
    ...["approach_firm", "approach_warm", "approach_sharp"].map((x) =>
      scene(x, "dialogue", { slot: "witness", next: "witness" }),
    ),
    scene("witness", "dialogue", {
      next: "counterpart",
      merge: ["counterpart", merge.approach],
    }),
    scene("counterpart", "dialogue", { choices: ["confide", "withhold"] }),
    scene("confide", "dialogue", { slot: "counterpart", next: "passage" }),
    scene("withhold", "dialogue", { slot: "counterpart", next: "passage" }),
    scene("passage", "motion", {
      choices: ["dig", "watch"],
      merge: ["threshold", merge.trust],
    }),
    scene("dig", "exploration", { slot: "search", next: "threshold" }),
    scene("watch", "motion", { slot: "passage", next: "threshold" }),
    scene("threshold", "transition", {
      next: "hearing",
      merge: ["hearing", merge.tactic],
    }),
    scene("hearing", "major_decision", { choices: ENDINGS }),
  );
  if (S.key === "gala")
    scenes.find((s) => s.sceneId === "witness").wardrobeOptions = [0, 5, 10, 20].map(
      (cost) => ({
        cost,
        id: "gala_outfit_" + (cost ? "tier" + cost : "free"),
      }),
    );
  const hearing = scenes.at(-1);
  for (const c of hearing.choices) {
    const [a, b] = ENDING_EFFECTS[c.id];
    c.effects.relationships = { [W0]: a, [W1]: b };
    c.outcome = pick(S.outcomes[c.id]);
  }
  for (const end of ENDINGS) {
    scenes.push(scene(end, "relationship", { next: "end_" + end }));
    const x = scene("end_" + end, "cinematic_cg");
    x.title = x.outcome = pick(S.outcomes[end]);
    x.assetManifest.illustration = media + "cg.end_" + end + "-wide";
    scenes.push(x);
  }
  const chapter = {
    chapterId: "ch1",
    title: chapterTitle,
    order: 1,
    summary: pick(S.premise),
    startSceneId: "arrival",
    sceneIds: scenes.map((s) => s.sceneId),
    scenes,
    continuity: { clue: pick(S.clue.label), witnessIds: [W0, W1] },
    completionRule: {
      type: "confirmFinalBeat",
      terminals: scenes.filter((s) => s.outcome).map((s) => s.sceneId),
    },
    // Recap copy: outcome summary comes from each terminal scene's first beat.
    recap: {
      clues: { clue: pick(S.clue.label), lead: pick(S.lead) },
      missed: { clue: pick(S.missed.clue), lead: pick(S.missed.lead) },
      hooks: Object.fromEntries(ENDINGS.map((e) => [e, pick(S.hooks[e])])),
    },
  };
  for (const s of scenes) {
    s.location = pick(S.title);
    s.time = s.assetManifest.lighting;
    s.weather = S.weather;
    s.mood = s.emotion || "watchful";
    s.camera = s.speaker ? "medium" : "wide";
    s.presence = s.speaker ? [s.speaker] : [];
    s.assetManifest.backgroundTall = s.assetManifest.background.replace(
      /-wide$/,
      "-tall",
    );
    for (const beat of s.beats) {
      beat.delivery = beat.speakerId ? "spoken" : "narration";
      beat.shot = beat.speakerId === "player" ? "over-shoulder" : s.camera;
    }
  }
  return {
    id,
    title: pick(S.title),
    genre: S.genre,
    defaultName: S.defaultName,
    plannedChapters: S.plannedChapters,
    premise: pick(S.premise),
    contentNotes: pick(S.notes),
    cover: media + "cover",
    hero: media + "hero-wide",
    heroTall: media + "hero-tall",
    back: media + "scenes.sc1-wide-soft",
    packageVersion: "1",
    visibility: "public",
    permitsRomance: true,
    isSampleDemo: true,
    status: "published",
    lang,
    flags,
    items: ["clue", "lead"],
    facts: ["clue", "lead"],
    cast,
    portraitOptions,
    chapters: [chapter],
  };
}

const cache = new Map();
export function samplesFor(lang = getLang()) {
  const key = LANGS.includes(lang) ? lang : "en";
  if (!cache.has(key))
    cache.set(
      key,
      scripts.map((s) => build(s, key)),
    );
  return cache.get(key);
}
export const samples = samplesFor("en");
// The flagship Story 03 graph loads through stories/story03_loader.js.
export { STORY_ID as FLAGSHIP_STORY_ID } from "./stories/story03_loader.js";
