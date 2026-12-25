// Audited 4ef40ed:whatif/dreamlife_shapes.json
export default {
  plan: {
    needsFollowUp: "boolean",
    followUpQuestions: ["string"],
    concept: {
      title: "string",
      genre: "string",
      tone: "string",
      premise: "string",
      centralConflict: "string",
      majorThemes: ["string"],
      plannedChapters: "number",
      contentNotes: ["string"],
      endingArchetypes: [
        {
          id: "string",
          title: "string",
          tone: "string",
          conditionSummary: "string",
        },
      ],
    },
    storyBible: {
      version: "number",
      worldRules: ["string"],
      setting: {
        era: "string",
        primaryLocations: ["string"],
        atmosphere: "string",
      },
      timelineStart: "string",
      cast: [
        {
          id: "string",
          name: "string",
          gender: "string",
          role: "string",
          personality: "string",
          goal: "string",
          secret: "string",
          flaw: "string",
          romanceEligible: "boolean",
          routeType: "romance|friendship|rivalry|mentor",
          relationshipDimensions: ["string"],
          initialState: "numberMap",
          visualSpec: {
            ageRange: "string",
            hair: "string",
            attire: "string",
            signatureDetail: "string",
            palette: "string",
          },
        },
      ],
      actOutline: [
        {
          act: "number",
          title: "string",
          chapterRange: "string",
          summary: "string",
          keyTurningPoint: "string",
        },
      ],
      chapterOutlines: [
        {
          chapter: "number",
          title: "string",
          summary: "string",
          primaryLocation: "string",
          focusCharacters: ["string"],
        },
      ],
      canonicalFacts: ["string"],
      safetyBoundariesHonored: ["string"],
    },
  },
  chapter: {
    chapter: {
      chapterId: "string",
      chapterOrder: "number",
      chapterTitle: "string",
      chapterSummary: "string",
      startSceneId: "string",
      scenes: [
        {
          sceneId: "string",
          sceneType:
            "narrative|dialogue|major_decision|cinematic_cg|exploration|relationship|motion|transition",
          environment: {
            location: "string",
            timeOfDay: "string",
            weather: "string",
            mood: "string",
            cameraMove: "string",
          },
          characterPresence: ["string"],
          beats: [
            {
              speakerId: "string",
              emotion:
                "neutral|guarded|warm|conflicted|surprised|sorrow|determined|blush",
              text: "string",
              framing: "wide|medium|closeup|ots",
            },
          ],
          choices: [
            {
              choiceId: "string",
              label: "string",
              targetSceneId: "string",
              delayedConsequenceNote: "string",
              stateEffects: {
                flagsAdd: ["string"],
                cluesAdd: ["string"],
                relationshipDeltas: "nestedNumberMap",
              },
            },
          ],
          nextSceneId: "string",
          isChapterEnd: "boolean",
        },
      ],
    },
    assetManifest: [
      {
        assetId: "string",
        assetType:
          "background|character_expression|key_cg|motion|video_cutscene",
        sceneId: "string",
        characterIds: ["string"],
        disposition: "generate_new|reuse_existing|variant",
        aspectRatio: "string",
        promptBrief: "string",
        status: "prompt_ready",
      },
    ],
    continuityReport: {
      passed: "boolean",
      factsReferenced: ["string"],
      stateUpdatesApplied: ["string"],
      warnings: ["string"],
    },
  },
};
