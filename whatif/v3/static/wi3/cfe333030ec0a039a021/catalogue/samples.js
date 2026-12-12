const briefs = [
  [
    "palace",
    "The Second Impression",
    "historical",
    36,
    "Imperial Envoy",
    "Seal Keeper",
    "imperial silk robes",
    "cracked jade seal",
    "The court has ordered the west gate closed. Beneath the order, the imperial seal bears a fracture that was absent yesterday.",
    "Two impressions overlap in the wax. Someone signed after the clay had already cooled.",
    "Lantern bearers stop beneath the gate. Behind them wait the families whose passes will expire at dawn.",
    "Jun",
  ],
  [
    "gala",
    "A Place Under Glass",
    "romance",
    40,
    "Gala Host",
    "Conservatory Curator",
    "evening attire",
    "guest ledger",
    "Rain ticks against the conservatory roof. A table stands empty beneath the orange trees, though every place on the seating plan is taken.",
    "The ledger opens flat at a page where an entire table of names has been pasted over.",
    "When the quartet puts down its bows, the invited gardeners are still waiting by the service entrance.",
    "Ren",
  ],
  [
    "harbor",
    "The Unanswered Beacon",
    "scifi",
    52,
    "Harbor Pilot",
    "Signal Chief",
    "sky-harbor techwear",
    "harbor transponder",
    "Above the cloud line, the harbor turns its landing lights off one pier at a time. One beacon keeps answering from a berth marked empty.",
    "Beneath the transponder cover, a second crystal pulses in time with the rescue channel.",
    "A ferry emerges below the docking rail. Someone has overwritten its clearance with a cargo permit.",
    "Kai",
  ],
  [
    "mystery",
    "After the Last Bell",
    "mystery",
    30,
    "Archive Prefect",
    "Night Archivist",
    "academy coats",
    "archive slip",
    "Classes ended hours ago. From the shut archive comes the soft scrape of a chair, then the bell that calls a witness.",
    "Under the slip, carbon paper holds the signature that vanished from the original.",
    "The corridor lamps go out floor by floor. The only student still waiting outside has been blamed for the missing register.",
    "Ash",
  ],
];
function build([
  key,
  title,
  genre,
  plannedChapters,
  male,
  female,
  attire,
  clue,
  opening,
  discovery,
  pressure,
  defaultName,
]) {
  const id = "sample_" + key;
  const media = "samples." + id + ".";
  const plate = (i) => media + "scenes.sc" + i + "-wide";
  const cast = [male, female].map((name, i) => ({
    id: "witness" + i,
    name,
    gender: i ? "female" : "male",
    adult: key !== "mystery",
    romanceEligible: key !== "mystery",
    supportedRoutes: ["romance", "friendship", "alliance", "rivalry"],
    relationshipDimensions: i
      ? ["trust", "affection", "respect", "conflict"]
      : ["trust", "respect", "suspicion", "loyalty"],
    portrait: media + "npc.witness" + i + ".neutral",
  }));
  const portraitOptions = ["f", "m"].flatMap((group) =>
    [1, 2, 3, 4].map((n) => ({
      id: group + n,
      label:
        (group === "f" ? "F" : "M") +
        n +
        " \u00b7 " +
        ["Observer", "Keeper", "Messenger", "Delegate"][n - 1],
      src: media + "player." + group + n + ".portrait",
      attireNote: attire,
    })),
  );
  const passages = {
    palace: [
      "A porter has been holding a sleeping child so long that the edge of the gate token has left a red half-moon in his palm. He holds it up when he sees your robe. You have to tell him that you carry the writing case, not the key.",
      "At the scribe's desk there is still tea in a white bowl. You set the order beside it. A moth bumps the paper window, once and then again. No one reaches for the latch.",
    ],
    gala: [
      "In the cloakroom, someone has lined the muddy boots in pairs beneath the evening coats. Each pair has a paper tag tied to the laces. The handwriting is the same as the lettering on the invitations.",
      "Inside the glasshouse the orange trees smell of wet soil. You recognize the woman who grafted them by the strip of linen around her thumb. She has come through the kitchen because the doorman could not find her name.",
    ],
    harbor: [
      "You count the lights through a thumbprint on the observation glass. Four white, one red, then darkness. A mechanic beside you keeps a finger on the intercom switch long after the tower says the channel is closed.",
      "A tin mug rolls under the bench when the ferry changes course below you. Nobody moves to catch it. The pilot has taken off one glove and is writing down every pulse by hand.",
    ],
    mystery: [
      "On the noticeboard, the corners of a scholarship photograph have begun to curl. You used to pass it without looking. Tonight a line of pencil beneath one face points toward the archive stairs.",
      "Someone has put a clean saucer beneath a leak in the ceiling. Each drop strikes just after the second hand moves. You stand there listening until you can tell the sound of the water from the footsteps beyond the door.",
    ],
  }[key];
  const clip = {
    palace: "cutscene_palace_lanterns",
    gala: "cutscene_gala_entrance",
  }[key];
  function scene(
    sceneId,
    sceneType,
    index,
    heading,
    beats,
    nextSceneId,
    extra = {},
  ) {
    return {
      sceneId,
      sceneType,
      title: heading,
      beats: beats.map((text, i) => ({
        id: sceneId + "_" + (i + 1),
        text,
        speakerId: extra.speaker || null,
        expression: extra.emotion || "neutral",
      })),
      nextSceneId,
      assetManifest: {
        background: plate(index),
        lighting: ["dawn", "day", "dusk", "night"][index - 1],
        motion: ["pan-slow", "push-in", "parallax-drift", "pan-slow"][
          index - 1
        ],
        portraits: extra.speaker
          ? [cast[extra.speaker === cast[0].id ? 0 : 1].portrait]
          : [],
      },
      ...extra,
    };
  }
  const endings = [
    [
      "testify",
      "Read the evidence aloud",
      "Strategic Alliance",
      "The witness steps forward beside you. Together you put both copies into the public record.",
      "trust",
      "determined",
    ],
    [
      "bargain",
      "Negotiate a private hearing",
      "Bittersweet Compromise",
      "Behind a closed door you win one concession. The original entry stays sealed, and the witness asks who will speak for the others.",
      "respect",
      "conflicted",
    ],
    [
      "leave",
      "Return the evidence and leave",
      "Estranged Outcome",
      "At the far end of the corridor the witness waits for you to turn around. By morning their chair is empty.",
      "suspicion",
      "sorrow",
    ],
    [
      "accuse",
      "Accuse the witness without proof",
      "Exposed Outcome",
      "The inquiry turns toward you. When the clerk asks for a second signature, nobody offers one.",
      "suspicion",
      "guarded",
    ],
  ];
  const aftermath = {
    palace: [
      "By sunrise the gate is unbarred. The seal keeper leaves a second key in your palm.",
      "Six families pass before dawn. Beside the seventh name, the clerk leaves a space that no one will sign.",
      "The guards fold the last petition into the brazier. From across the river a lantern answers, then goes dark.",
      "A master impression arrives from the mint. The fracture predates the envoy, and your allegation enters the archive beside it.",
    ],
    gala: [
      "The gardeners bring their chairs into the ballroom. The curator gives the first toast to the hands that built the glasshouse.",
      "Two extra places appear at the central table. The rest of the crew eat together outside, still dressed for the occasion.",
      "At closing time a tray of untouched desserts goes back through the service door. The curator takes another way home.",
      "Under the lamp, the ledger reveals a different hand. The quartet watches as the host asks you to return your invitation.",
    ],
    harbor: [
      "At first light the ferry docks on the rescue channel. Its captain leaves both crystals with the harbor pilot for the inquiry.",
      "A cargo tug tows half the passengers ashore. The pilot stays at the receiver until another berth becomes available.",
      "The beacon dims below the fog. Next shift, your calls to the pilot go unanswered.",
      "The tower replays its recording. Clearance changed before the pilot arrived, and the inquiry grounds your console.",
    ],
    mystery: [
      "Morning assembly takes place in the archive. The student reads the restored entry aloud, with the prefect standing witness.",
      "The registrar restores the missing mark behind closed doors. The student's name disappears from the charge sheet without an explanation.",
      "At the next bell, a clean square in the dust marks where the student's bag used to sit.",
      "The duplicate register returns from binding. Its date clears the prefect, and your statement must be read aloud at assembly.",
    ],
  }[key];
  const scenes = [
    scene(
      "arrival",
      "narrative",
      1,
      title,
      [opening + "\n\n" + passages[0], passages[1]],
      clip ? "film" : "search",
    ),
  ];
  if (clip) {
    const x = scene(
      "film",
      "video_cutscene",
      2,
      "At the threshold",
      ["Movement at the entrance breaks the silence."],
      "search",
    );
    Object.assign(x.assetManifest, {
      video: "video." + clip,
      poster: "video." + clip + "_poster",
    });
    scenes.push(x);
  }
  scenes.push(
    scene("search", "exploration", 2, "A closer look", [discovery], "witness", {
      clue,
    }),
    scene(
      "witness",
      "dialogue",
      3,
      "The witness",
      [pressure, "If you take this outside, I will have to answer for it."],
      "hearing",
      { speaker: cast[0].id, emotion: "guarded" },
    ),
  );
  if (key === "gala")
    scenes[scenes.length - 1].wardrobeOptions = [0, 5, 10, 20].map((cost) => ({
      cost,
      id: "gala_outfit_" + (cost ? "tier" + cost : "free"),
    }));
  const witnessScene = scenes[scenes.length - 1];
  witnessScene.nextSceneId = "counterpart";
  scenes.push(
    scene(
      "counterpart",
      "dialogue",
      2,
      female,
      ["Someone will ask where you were standing. Tell them I was here, too."],
      "passage",
      { speaker: cast[1].id, emotion: "conflicted" },
    ),
    scene("passage", "motion", 3, "On the way", [pressure], "threshold"),
    scene(
      "threshold",
      "transition",
      4,
      "Within earshot",
      [
        "The room falls quiet. You have time for one statement before the record closes.",
      ],
      "hearing",
    ),
  );
  scenes.push(
    scene(
      "hearing",
      "major_decision",
      4,
      "Before the record closes",
      [pressure],
      null,
      {
        choices: endings.map(([id, label, outcome, line, dimension]) => ({
          id,
          label,
          targetSceneId: id,
          effects: {
            flags: [id],
            relationships: {
              [cast[0].id]: { [dimension]: id === "accuse" ? 2 : 1 },
              [cast[1].id]:
                id === "testify"
                  ? { trust: 2, respect: 1 }
                  : id === "bargain"
                    ? { respect: 1, conflict: 1 }
                    : { conflict: 2 },
            },
          },

          outcome,
        })),
      },
    ),
  );
  for (const [id, label, outcome, line, dim, emotion] of endings)
    scenes.push(
      scene(
        id,
        "relationship",
        1 + endings.findIndex((e) => e[0] === id),
        label,
        [line],
        "end_" + id,
        { speaker: cast[0].id, emotion },
      ),
      scene(
        "end_" + id,
        "cinematic_cg",
        4,
        outcome,
        [aftermath[endings.findIndex((e) => e[0] === id)]],
        null,
        { outcome },
      ),
    );
  for (const scene of scenes) {
    if (scene.speaker)
      scene.assetManifest.portraits = [
        media + "npc." + scene.speaker + "." + scene.emotion,
      ];
    if (scene.outcome)
      scene.assetManifest.illustration =
        media + "cg." + scene.sceneId + "-wide";
  }
  const search = scenes.find((scene) => scene.sceneId === "search");
  search.beats[0].text = "Among the papers, you notice the " + clue + ".";
  search.hotspots = [
    {
      id: "inspect",
      label: clue,
      text: discovery,
      asset: media + "clue",
      once: true,
      effects: { items: ["clue"], knowledge: { witness0: ["clue"] } },
    },
  ];
  witnessScene.beats.unshift({
    id: "recognized_clue",
    condition: { type: "hasItem", id: "clue" },
    text: "You found the " + clue + ".",
    speakerId: "witness0",
    expression: "surprised",
  });
  const hearing = scenes.find((s) => s.sceneId === "hearing");
  hearing.beats.push({
    id: "hearing_evidence",
    condition: { type: "hasItem", id: "clue" },
    text: "The " + clue + " lies beside the record.",
  });
  const testimony = scenes.find((s) => s.sceneId === "end_testify");
  for (const route of cast[1].romanceEligible
    ? ["alliance", "romance"]
    : ["alliance"]) {
    testimony.beats.push({
      id: "proof_" + route,
      condition: {
        type: "all",
        children: [
          { type: "hasItem", id: "clue" },
          { type: "hasFlag", id: "testify" },
          { type: "axisAtLeast", actor: "witness1", axis: "trust", value: 2 },
          { type: "routeIs", actor: "witness1", route },
        ],
      },
      text:
        route === "alliance"
          ? "We can stand by this account together."
          : "If you would like to meet again, I would welcome it.",
    });
  }
  const chapter = {
    chapterId: "ch1",
    title: "A closer look",
    order: 1,
    summary: opening,
    startSceneId: "arrival",
    sceneIds: scenes.map((scene) => scene.sceneId),
    scenes,
    continuity: { clue, witnessIds: cast.map((actor) => actor.id) },
    completionRule: {
      type: "confirmFinalBeat",
      terminals: scenes
        .filter((scene) => scene.outcome)
        .map((scene) => scene.sceneId),
    },
  };
  for (const scene of scenes) {
    scene.location = title;
    scene.time = scene.assetManifest.lighting;
    scene.weather = {
      palace: "haze",
      gala: "rain",
      harbor: "cloud",
      mystery: "clear",
    }[key];
    scene.mood = scene.emotion || "watchful";
    scene.camera = scene.speaker ? "medium" : "wide";
    scene.presence = scene.speaker ? [scene.speaker] : [];
    scene.assetManifest.backgroundTall = scene.assetManifest.background.replace(
      /-wide$/,
      "-tall",
    );
    for (const beat of scene.beats) {
      beat.speakerId ??= null;
      beat.expression ??= scene.emotion || "neutral";
      beat.delivery = beat.speakerId ? "spoken" : "narration";
      beat.shot = scene.camera;
    }
  }
  return {
    id,
    title,
    genre,
    defaultName,
    plannedChapters,
    premise: opening,
    contentNotes: "Public pressure and contested testimony",
    cover: media + "cover",
    hero: media + "hero-wide",
    heroTall: media + "hero-tall",
    back: media + "scenes.sc1-wide-soft",
    packageVersion: "1",
    visibility: "public",
    permitsRomance: true,
    isSampleDemo: true,
    status: "published",
    flags: endings.map((e) => e[0]),
    items: ["clue"],
    facts: ["clue"],
    cast,
    portraitOptions,
    chapters: [chapter],
  };
}
export const samples = briefs.map(build);
