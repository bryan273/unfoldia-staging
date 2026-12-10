(() => {
  const D = window.DreamlifeData,
    S = window.DreamlifeSchemas,
    engine = window.DreamlifeEngine;
  const escape = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  function describe(value) {
    if (!value || typeof value !== "object") return escape(value);
    if (Array.isArray(value))
      return (
        "<ul>" +
        value.map((v) => "<li>" + describe(v) + "</li>").join("") +
        "</ul>"
      );
    return (
      "<dl>" +
      Object.entries(value)
        .map(
          ([k, v]) =>
            "<dt>" +
            escape(k.replace(/([A-Z])/g, " $1")) +
            "</dt><dd>" +
            describe(v) +
            "</dd>",
        )
        .join("") +
      "</dl>"
    );
  }
  function libraryKey() {
    const id = window.UnfoldiaAccountV2?.getCachedMe?.()?.user?.id;
    return id ? engine.STATE_KEY + "_" + id : engine.STATE_KEY;
  }
  function library() {
    return JSON.parse(localStorage.getItem(libraryKey()) || '{"custom":{}}');
  }
  function catalogue() {
    const custom = library().custom || {};
    return [
      ...D.samples.map((s) => custom[s.id] || s),
      ...Object.values(custom).filter(
        (s) =>
          Array.isArray(s.chapters) && !D.samples.some((x) => x.id === s.id),
      ),
    ];
  }
  D.published = () => catalogue().filter((s) => s.status === "published");
  D.packageById = (id) => catalogue().find((s) => s.id === id);
  function save(record) {
    const errors = S.validateStoryPackage(record);
    if (errors.length) throw Error(errors.join(". "));
    const state = library();
    state.custom ||= {};
    state.custom[record.id] = record;
    localStorage.setItem(libraryKey(), JSON.stringify(state));
  }
  async function request(module, payload) {
    const base =
      window.WI_AI_BASE ||
      "https://wzdkroxbfrlqijbeiwpk.supabase.co/functions/v1/whatif-ai";
    const root = base.replace(/\/$/, "");
    const url = root.endsWith("/api/dreamlife")
      ? root + "/" + module
      : root + "/dreamlife-" + module;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(150000),
    });
    if (!res.ok) throw Error("Generation service returned HTTP " + res.status);
    const result = await res.json();
    if (!result.data) throw Error("Incomplete generation response");
    return JSON.parse(JSON.stringify(result.data), (key, value) => {
      if (["__proto__", "constructor", "prototype"].includes(key))
        throw Error("Invalid generation fields.");
      return typeof value === "string"
        ? value.replace(/\u2014/g, " - ")
        : value;
    });
  }
  const artSource = (genre) =>
    D.samples.find((s) => s.genre === genre) ||
    D.samples[
      /fantasy|survival/.test(genre) ? 0 : /school/.test(genre) ? 3 : 1
    ];
  function appendChapter(story, data, number) {
    if (
      !data.chapter?.scenes?.length ||
      !data.assetManifest?.length ||
      !data.continuityReport?.passed
    )
      throw Error("Chapter or continuity review incomplete.");
    const sample = artSource(story.genre);
    const scenes = data.chapter.scenes.map((sc) => {
      const env = sc.environment,
        period = env.timeOfDay.toLowerCase();
      const plate = /night|midnight/.test(period)
        ? 4
        : /evening|dusk|sunset/.test(period)
          ? 3
          : /dawn|sunrise/.test(period)
            ? 1
            : 2;
      return {
        ...sc,
        title: env.location,
        speaker: sc.characterPresence.find((id) => id !== "player"),
        emotion: sc.beats[0].emotion,
        dialogue: sc.beats,
        beats: sc.beats.map((b) => b.text),
        outcome: sc.isChapterEnd ? data.chapter.chapterTitle : null,
        nextSceneId:
          sc.nextSceneId === "CHAPTER_COMPLETE" ? null : sc.nextSceneId,
        choices: sc.choices.length
          ? sc.choices.map((c) => ({
              ...c,
              id: c.choiceId,
              effects: {
                flags: c.stateEffects.flagsAdd,
                relationships: c.stateEffects.relationshipDeltas,
              },
            }))
          : null,
        assetManifest: {
          background: sample.cover.replace("_sc1.", "_sc" + plate + "."),
          lighting: ["dawn", "day", "dusk", "night"][plate - 1],
          motion: "pan-slow",
          portraits: [],
        },
      };
    });
    return {
      ...story,
      chapters: [...story.chapters, { ...data.chapter, scenes }],
      chapterAssetManifests: {
        ...story.chapterAssetManifests,
        [number]: data.assetManifest,
      },
      continuityReports: {
        ...story.continuityReports,
        [number]: data.continuityReport,
      },
    };
  }
  async function generate(story, number, run = {}, progress = () => {}) {
    const owner = libraryKey();
    const portrait = story.portraitOptions.find(
      (p) => p.id === (run.portrait || story.selectedPortrait),
    );
    const data = await request("chapter", {
      lang: story.lang,
      chapterNumber: number,
      storyBible: story.storyBible,
      playerPortrait: {
        ...portrait,
        displayName: run.name || story.defaultName,
      },
      playerPrefs: run.prefs || story.playerPrefs,
      playerState: {
        flags: Object.keys(run.flags || {}).filter((k) => run.flags[k]),
        decisions: run.decisions || [],
        relationships: run.characterState || {},
        inventory: run.inventory || [],
        knowledge: run.knowledge || [],
        recentEvents: (run.log || []).slice(-20),
      },
    });
    if (owner !== libraryKey())
      throw Error("Account changed during generation.");
    progress(
      "Branch / State Resolver: checking choices, continuity and chapter assets",
    );
    const latest = D.packageById(story.id) || story;
    if (latest.chapters.length === number - 1) {
      const record = appendChapter(latest, data, number);
      record.chapterAssetManifests[number] =
        window.DreamlifeContentOps.manifest(
          record,
          record.chapters[number - 1],
          number,
        );
      save(record);
    }
  }
  function version(bible, history, revisionNote) {
    return {
      ...bible,
      version: history.length + 1,
      revisionNote: revisionNote || "",
      createdAt: new Date().toISOString(),
    };
  }
  window.DreamlifeProduction = {
    escape,
    describe,
    catalogue,
    save,
    version,
    appendChapter,
    continueChapter: (s, r) => generate(s, s.chapters.length + 1, r),
  };
  const options = (pairs, current) =>
    pairs
      .map(
        ([v, title]) =>
          '<option value="' +
          escape(v) +
          '" ' +
          (String(current) === String(v) ? "selected" : "") +
          ">" +
          escape(title) +
          "</option>",
      )
      .join("");
  class Workflow extends HTMLElement {
    connectedCallback() {
      this.key =
        "wi_v2_story_draft_" +
        (window.UnfoldiaAccountV2?.getCachedMe?.()?.user?.id || "guest");
      this.d = JSON.parse(
        localStorage.getItem(this.key) ||
          '{"step":1,"versions":[],"genre":"historical","chapterTarget":30,"tone":"warm","portrait":"f1"}',
      );
      this.oninput = (e) => {
        if (e.target.dataset.field) {
          this.d[e.target.dataset.field] = e.target.value;
          this.persist();
        }
      };
      this.onclick = (e) => {
        if (e.target.dataset.job && !this.busy) this.act(e.target.dataset.job);
      };
      this.render();
    }
    persist() {
      localStorage.setItem(this.key, JSON.stringify(this.d));
    }
    async act(job) {
      const d = this.d;
      this.busy = true;
      this.error = "";
      this.offline = false;
      try {
        if (job === "restart") {
          this.d = {
            step: 1,
            versions: [],
            genre: "historical",
            tone: "warm",
            chapterTarget: 30,
            portrait: "f1",
          };
        } else if (job === "approve") d.step = 3;
        else if (job === "chapter") {
          if (!d.name?.trim()) throw Error("Enter your protagonist name.");
          this.render(
            "Chapter Writer / Dialogue Writer / Visual Scene Planner / Asset Prompt Builder / Continuity Validator",
          );
          const sample = artSource(d.genre),
            bible = d.versions.at(-1);
          const cast = bible.cast.map((n) => ({
            ...n,
            gender: ["female", "male"].includes(n.gender)
              ? n.gender
              : "non_binary",
            supportedRoutes: n.romanceEligible
              ? ["romance", "friendship"]
              : ["friendship"],
            relationshipDimensions: [
              ...new Set([
                "trust",
                "respect",
                ...(n.romanceEligible ? ["affection"] : []),
                ...n.relationshipDimensions.filter((axis) =>
                  ["loyalty", "conflict", "suspicion", "intimacy"].includes(
                    axis,
                  ),
                ),
              ]),
            ],
            portrait: sample.cast[n.gender === "female" ? 1 : 0].portrait,
          }));
          d.id ||= "custom_" + crypto.randomUUID();
          this.persist();
          await generate(
            {
              id: d.id,
              lang: d.lang,
              status: "published",
              genre: d.genre,
              title: d.concept.title,
              premise: d.concept.premise,
              contentNotes: d.concept.contentNotes?.join(", "),
              cover: sample.cover,
              plannedChapters: Number(d.chapterTarget),
              cast,
              portraitOptions: sample.portraitOptions,
              defaultName: d.name,
              selectedPortrait: d.portrait,
              playerPrefs: d.playerPrefs,
              storyBible: bible,
              storyBibleVersions: d.versions,
              chapters: [],
            },
            1,
            {},
            (message) => this.render(message),
          );
          d.step = 4;
          location.hash = "#/dreamlife/story/" + d.id;
        } else {
          if (!d.idea?.trim() || (job === "revise" && !d.note?.trim()))
            throw Error("Enter your premise or revision.");
          d.playerPrefs = window.DreamlifePreferences.read();
          d.lang = document.documentElement.lang || "en";
          this.render(
            "Story Planner / Story Bible Manager / Character Spec Generator / Safety & Preference Check",
          );
          const result = await request("plan", {
            idea: [d.idea, d.answer].filter(Boolean).join("\n"),
            genre: d.genre,
            tone: d.tone,
            role: d.role || "",
            lang: d.lang,
            chapterTarget: Number(d.chapterTarget),
            playerPrefs: d.playerPrefs,
            ...(job === "revise"
              ? { revisionNote: d.note, previousBible: d.versions.at(-1) }
              : {}),
          });
          this.render(
            "Story Bible Manager: checking cast, continuity and follow-up questions",
          );
          if (result.needsFollowUp) {
            d.questions = result.followUpQuestions.slice(0, 3);
            d.step = 1;
          } else {
            if (!result.concept?.title || !result.storyBible?.cast?.length)
              throw Error("Incomplete story proposal.");
            d.versions.push(version(result.storyBible, d.versions, d.note));
            d.concept = result.concept;
            d.step = 2;
            d.note = "";
            d.questions = [];
          }
          d.provider = "Live AI Story Planner";
        }
      } catch (e) {
        this.error = e.message;
        this.retry = job;
        if (
          (e instanceof TypeError && /fetch|network/i.test(e.message)) ||
          e.name === "TimeoutError" ||
          !navigator.onLine
        )
          this.offline = true;
      } finally {
        this.busy = false;
        this.persist();
        this.render();
      }
    }
    render(progress = "") {
      const d = this.d,
        btn = (job, title) =>
          '<button data-job="' + job + '">' + escape(title) + "</button>";
      const field = (key, title) =>
        "<label>" +
        escape(title) +
        '<input data-field="' +
        key +
        '" value="' +
        escape(d[key]) +
        '"></label>';
      const select = (key, title, pairs) =>
        "<label>" +
        title +
        '<select data-field="' +
        key +
        '">' +
        options(pairs, d[key]) +
        "</select></label>";
      let html =
        '<a href="#/dreamlife">Dream Life</a><h1>Create Your Own World</h1>';
      if (d.provider && !this.offline)
        html += "<small>" + escape(d.provider) + "</small>";
      if (d.step === 1)
        html +=
          '<h2>Premise &amp; boundaries</h2><label>What life would you like to explore?<textarea maxlength="1050" rows="4" data-field="idea">' +
          escape(d.idea) +
          "</textarea></label>" +
          field("role", "Your role") +
          select(
            "genre",
            "Genre",
            Object.entries(S.GENRE_TAXONOMY).map(([v, g]) => [v, g.label]),
          ) +
          select(
            "tone",
            "Tone",
            [
              "warm",
              "dramatic",
              "suspenseful",
              "melancholic",
              "adventurous",
              "grounded",
            ].map((v) => [v, v]),
          ) +
          select(
            "chapterTarget",
            "Planned chapters",
            [30, 40, 60].map((v) => [v, v]),
          ) +
          "<episode-preferences></episode-preferences>" +
          (d.questions?.length
            ? describe(d.questions) + field("answer", "Your answers")
            : "") +
          btn("plan", "Develop Proposal");
      if (d.step === 2)
        html +=
          "<h2>Concept proposal</h2>" +
          describe(d.concept) +
          "<h3>Cast routes</h3>" +
          d.versions
            .at(-1)
            .cast.map((n) => {
              const route = S.activeRouteType(
                {
                  ...n,
                  supportedRoutes: n.romanceEligible
                    ? ["romance", "friendship"]
                    : ["friendship"],
                },
                d.playerPrefs,
              );
              return (
                "<article><strong>" +
                escape(n.name) +
                '</strong> <span class="ep-route">' +
                escape(route) +
                "</span><p>" +
                escape(n.role) +
                "</p></article>"
              );
            })
            .join("") +
          d.versions
            .map(
              (b) =>
                "<details " +
                (b === d.versions.at(-1) ? "open" : "") +
                "><summary>Story Bible v" +
                b.version +
                "</summary>" +
                describe(b) +
                "</details>",
            )
            .join("") +
          field("note", "Revision request") +
          btn("revise", "Revise Proposal") +
          btn("approve", "Approve Story Bible");
      if (d.step === 3)
        html +=
          '<h2>Choose your protagonist</h2><div class="ep-portraits">' +
          artSource(d.genre)
            .portraitOptions.map(
              (p) =>
                '<label><img src="' +
                p.src +
                '" alt="' +
                escape(p.attireNote) +
                '"><input type="radio" data-field="portrait" name="portrait" value="' +
                p.id +
                '" ' +
                (p.id === d.portrait ? "checked" : "") +
                ">" +
                p.gender +
                " / " +
                p.label +
                "</label>",
            )
            .join("") +
          "</div>" +
          field("name", "Protagonist name") +
          btn("chapter", "Generate Chapter 1");
      if (d.step === 4)
        html +=
          '<a href="#/dreamlife/story/' +
          escape(d.id) +
          '">Open your episode</a>' +
          btn("restart", "Create another world");
      if (this.offline && this.error)
        html +=
          "<h3>Offline Structured Preview Fallback</h3>" +
          describe({
            premise: d.idea,
            genre: d.genre,
            plannedChapters: d.chapterTarget,
          });
      this.innerHTML =
        html +
        '<output role="status">' +
        escape(progress || this.error) +
        "</output>" +
        (this.error ? btn(this.retry, "Retry Generation") : "");
      if (progress)
        this.querySelectorAll("button,input,textarea,select").forEach(
          (el) => (el.disabled = true),
        );
    }
  }
  customElements.define("dreamlife-ai-workflow", Workflow);
})();
