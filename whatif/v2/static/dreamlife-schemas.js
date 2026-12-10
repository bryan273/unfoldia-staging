(() => {
  const genres = [
    [
      "historical",
      "Historical / Ancient",
      "antique gold",
      "court",
      "#e8ca89",
      "#211b18",
      "#382c26",
      "#b88952",
    ],
    [
      "fantasy",
      "Fantasy / Mythology",
      "wonder",
      "temple",
      "#dcb6fa",
      "#21192d",
      "#3a3044",
      "#9877aa",
    ],
    [
      "romance",
      "Modern Romance",
      "tender",
      "conservatory",
      "#ffaed2",
      "#281922",
      "#44313c",
      "#bc7595",
    ],
    [
      "school",
      "School / Youth",
      "hopeful",
      "campus",
      "#b4e0bb",
      "#152722",
      "#294239",
      "#64967a",
    ],
    [
      "mystery",
      "Mystery / Thriller",
      "uneasy",
      "academy",
      "#bfc9ec",
      "#191d2b",
      "#303749",
      "#737eaf",
    ],
    [
      "scifi",
      "Sci-Fi / Future",
      "electric",
      "sky harbor",
      "#96def2",
      "#132431",
      "#283e50",
      "#508eac",
    ],
    [
      "career",
      "Career / Ambition",
      "driven",
      "office",
      "#ffccaa",
      "#302019",
      "#48372e",
      "#a67f62",
    ],
    [
      "survival",
      "Survival / Adventure",
      "urgent",
      "highlands",
      "#e8df91",
      "#252519",
      "#40412d",
      "#969755",
    ],
    [
      "family",
      "Family / Drama",
      "reflective",
      "home",
      "#eebcaa",
      "#302022",
      "#493238",
      "#ab7569",
    ],
    [
      "slice_of_life",
      "Slice of Life",
      "quiet",
      "neighborhood",
      "#b8dddb",
      "#192828",
      "#314342",
      "#76a4a3",
    ],
  ];
  const GENRE_TAXONOMY = Object.fromEntries(
    genres.map(([id, label, mood, setting, accent, bg, surface, glow]) => [
      id,
      {
        label,
        moodTags: [mood],
        settingTags: [setting],
        tokens: {
          "--dl-accent": accent,
          "--dl-bg": bg,
          "--dl-surface": surface,
          "--dl-glow": glow,
        },
      },
    ]),
  );
  const UserProfilePreferences = {
    playerGender: ["undisclosed", "female", "male", "non_binary"],
    interestedGender: ["per_story", "men", "women", "everyone", "none"],
    romancePreference: ["both", "romance", "friendship", "no_romance"],
  };
  function normalize(p = {}) {
    const values = Object.fromEntries(
      Object.entries(UserProfilePreferences).map(([k, list]) => [
        k,
        list.includes(p[k]) ? p[k] : list[0],
      ]),
    );
    return {
      ...values,
      contentBoundaries: Array.isArray(p.contentBoundaries)
        ? p.contentBoundaries.filter((x) => typeof x === "string")
        : [],
    };
  }
  function activeRouteType(npc, p) {
    const interested =
      p.interestedGender === "everyone" ||
      { men: "male", women: "female" }[p.interestedGender] === npc.gender;
    if (
      interested &&
      ["romance", "both"].includes(p.romancePreference) &&
      npc.supportedRoutes.includes("romance")
    )
      return "romance";
    return npc.supportedRoutes.find((x) => x !== "romance") || "neutral";
  }
  function computeRouteCompatibility(story, prefs) {
    return Object.fromEntries(
      story.cast.map((n) => [n.id, activeRouteType(n, prefs)]),
    );
  }
  const types =
    "narrative dialogue major_decision cinematic_cg exploration relationship motion video_cutscene transition".split(
      " ",
    );
  const dimensions =
    "trust affection respect intimacy conflict loyalty suspicion".split(" ");
  function validateStoryPackage(s) {
    const errors = [];
    if (!s || typeof s !== "object") return ["Missing story"];
    if (
      !Array.isArray(s.chapters) ||
      !Array.isArray(s.portraitOptions) ||
      !Array.isArray(s.cast)
    )
      return ["Invalid package structure"];
    if (
      !s?.id ||
      !GENRE_TAXONOMY[s.genre] ||
      !["draft", "review", "published", "archived"].includes(s.status)
    )
      errors.push("Invalid story metadata");
    const portraits = s.portraitOptions;
    if (
      portraits.some((p) => !p || !["female", "male"].includes(p.gender)) ||
      new Set(portraits.map((p) => p?.id)).size !== portraits.length
    )
      return ["Invalid portrait IDs"];
    if (
      !Number.isInteger(s.plannedChapters) ||
      s.plannedChapters < s.chapters.length
    )
      errors.push("Invalid planned length");
    if (new Set(s.chapters.map((c) => c?.chapterId)).size !== s.chapters.length)
      errors.push("Duplicate chapter IDs");
    if (
      ["female", "male"].some(
        (g) => portraits.filter((p) => p.gender === g).length < 4,
      ) ||
      new Set(portraits.map((p) => p.src)).size !== portraits.length ||
      portraits.some(
        (p) => !p.id || !p.label || !p.subtitle || !p.src || !p.attireNote,
      )
    )
      errors.push("Invalid portrait options");
    if (
      !s.cast?.length ||
      s.cast.some(
        (n) =>
          !n?.id ||
          !["male", "female", "non_binary"].includes(n.gender) ||
          !Array.isArray(n.supportedRoutes) ||
          !n.supportedRoutes.length ||
          n.supportedRoutes.some(
            (x) =>
              !["romance", "friendship", "rivalry", "alliance"].includes(x),
          ) ||
          !Array.isArray(n.relationshipDimensions) ||
          !n.relationshipDimensions.length ||
          n.relationshipDimensions.some((x) => !dimensions.includes(x)),
      )
    )
      errors.push("Invalid cast");
    if (!s.chapters?.length) errors.push("Missing chapters");
    for (const c of s.chapters || []) {
      if (
        !c?.chapterId ||
        !Array.isArray(c.scenes) ||
        !c.scenes.length ||
        c.scenes.some((x) => !x || !Array.isArray(x.beats) || !x.beats.length)
      ) {
        errors.push("Invalid chapter");
        continue;
      }
      const scenes = new Map(c.scenes.map((x) => [x.sceneId, x])),
        seen = new Set(),
        pending = [c.startSceneId];
      if (scenes.size !== c.scenes.length) errors.push("Duplicate scene IDs");
      for (const x of c.scenes) {
        if (
          x.wardrobeOptions &&
          (!Array.isArray(x.wardrobeOptions) ||
            !x.wardrobeOptions.every(
              (item) => item?.id && [0, 5, 10, 20].includes(item.cost),
            ) ||
            !x.wardrobeOptions.some((item) => item.cost === 0))
        )
          errors.push("Invalid wardrobe options");
        const choices = Array.isArray(x.choices) ? x.choices : [];
        if (
          x.choices &&
          (!Array.isArray(x.choices) ||
            choices.some((v) => !v?.id || !v.label) ||
            new Set(choices.map((v) => v?.id)).size !== choices.length)
        )
          errors.push("Invalid choices");
        const targets = choices.map((v) => v?.targetSceneId),
          manifest = x.assetManifest;
        if (
          !x.sceneId ||
          !types.includes(x.sceneType) ||
          !manifest?.background ||
          !manifest.motion ||
          !manifest.lighting ||
          !Array.isArray(manifest.portraits) ||
          (x.sceneType === "video_cutscene" &&
            (!manifest.video || !manifest.poster || !x.captions?.length))
        )
          errors.push("Invalid scene " + x.sceneId);
        if (
          x.sceneType === "major_decision" &&
          new Set(targets).size !== targets.length
        )
          errors.push("Duplicate major-decision targets in " + x.sceneId);
        if (
          x.sceneType === "major_decision" &&
          (x.nextSceneId ||
            targets.length < 2 ||
            new Set(targets).size !== targets.length)
        )
          errors.push("Invalid decision " + x.sceneId);
        if (
          (!x.outcome && !targets.length && !x.nextSceneId) ||
          [...targets, ...(x.nextSceneId ? [x.nextSceneId] : [])].some(
            (id) => !scenes.has(id),
          )
        )
          errors.push("Invalid target " + x.sceneId);
      }
      while (pending.length) {
        const id = pending.pop(),
          x = scenes.get(id);
        if (!x || seen.has(id)) continue;
        seen.add(id);
        pending.push(
          x.nextSceneId,
          ...(Array.isArray(x.choices) ? x.choices : []).map(
            (v) => v?.targetSceneId,
          ),
        );
      }
      if (seen.size !== scenes.size) errors.push("Unreachable scenes");
      const visiting = new Set(),
        finished = new Set();
      function cycle(id) {
        if (!scenes.has(id) || finished.has(id)) return false;
        if (visiting.has(id)) return true;
        visiting.add(id);
        const x = scenes.get(id);
        const targets = Array.isArray(x.choices)
          ? x.choices.map((v) => v?.targetSceneId)
          : [x.nextSceneId];
        if (targets.some(cycle)) return true;
        visiting.delete(id);
        finished.add(id);
        return false;
      }
      if (cycle(c.startSceneId)) errors.push("Chapter contains a branch cycle");
    }
    return errors;
  }
  window.DreamlifeSchemas = {
    GENRE_TAXONOMY,
    UserProfilePreferences,
    normalize,
    activeRouteType,
    computeRouteCompatibility,
    validateStoryPackage,
  };
})();
