(() => {
  const P = window.DreamlifeProduction,
    S = window.DreamlifeSchemas,
    h = P.escape;
  const stages = [
    "planned",
    "prompt_ready",
    "generating",
    "generated",
    "review",
    "approved",
    "published",
  ];
  function manifest(story, chapter, number) {
    const rows = structuredClone(story.chapterAssetManifests?.[number] || []);
    for (const sc of chapter.scenes) {
      const types = ["background", "motion"];
      if (sc.speaker || sc.characterPresence?.length)
        types.push("character_portrait", "expression_sheet");
      if (["cinematic_cg", "major_decision"].includes(sc.sceneType))
        types.push("key_cg");
      if (sc.sceneType === "video_cutscene") types.push("video_cutscene");
      for (const type of types) {
        if (
          rows.some(
            (a) =>
              a.sceneId === sc.sceneId &&
              (a.assetType === type ||
                (type === "expression_sheet" &&
                  a.assetType === "character_expression")),
          )
        )
          continue;
        rows.push({
          assetId: [story.id, chapter.chapterId, sc.sceneId, type].join("."),
          sceneId: sc.sceneId,
          assetType: type,
          aspectRatio: type.includes("portrait") ? "2:3" : "16:9",
          disposition: type === "key_cg" ? "generate_new" : "reuse_existing",
          status: "prompt_ready",
        });
      }
    }
    for (const a of rows) {
      const scene = chapter.scenes.find((x) => x.sceneId === a.sceneId);
      if (!scene) throw Error("Manifest references missing scene");
      const ids = a.characterIds || scene.characterPresence || [scene.speaker];
      a.targetResolution ||=
        a.aspectRatio === "2:3" ? "1024x1536" : "1920x1080";
      a.prompt ||= {
        brief: a.promptBrief || scene.title,
        asset: a.assetType,
        world: story.storyBible?.setting || story.genre,
        rules: story.storyBible?.worldRules || [],
        environment: scene.environment || {
          location: scene.title,
          lighting: scene.assetManifest.lighting,
        },
        characters: story.cast
          .filter((c) => ids.includes(c.id))
          .map((c) => ({
            name: c.name,
            reference: c.visualSpec || c.portrait,
          })),
        format: [a.aspectRatio, a.targetResolution],
      };
    }
    if (
      new Set(rows.map((a) => a.assetId)).size !== rows.length ||
      rows.some(
        (a) =>
          !a.assetId ||
          ![...stages, "failed", "archived"].includes(a.status) ||
          !["reuse_existing", "variant", "generate_new"].includes(
            a.disposition,
          ),
      )
    )
      throw Error("Invalid asset ID, disposition or lifecycle status.");
    return rows;
  }
  function branchGraph(chapter) {
    const incoming = new Map();
    const edges = chapter.scenes.map((scene) => {
      const exits =
        scene.choices?.map((c) => ({
          label: c.label,
          target: c.targetSceneId,
          callback: c.delayedConsequenceNote || c.outcome,
        })) ||
        (scene.nextSceneId
          ? [{ label: "Continue", target: scene.nextSceneId }]
          : []);
      for (const exit of exits)
        incoming.set(exit.target, (incoming.get(exit.target) || 0) + 1);
      return { scene, exits };
    });
    return (
      '<ol class="ep-graph" aria-label="Scene and choice branch graph">' +
      edges
        .map(
          ({ scene, exits }) =>
            "<li><strong>" +
            h(scene.sceneId) +
            "</strong> <small>" +
            h(scene.sceneType) +
            "</small>" +
            (incoming.get(scene.sceneId) > 1
              ? "<span>Convergence</span>"
              : "") +
            "<ul>" +
            exits
              .map(
                (e) =>
                  "<li>" +
                  h(e.label) +
                  " &#8594; " +
                  h(e.target) +
                  (e.callback ? " / " + h(e.callback) : "") +
                  "</li>",
              )
              .join("") +
            "</ul></li>",
        )
        .join("") +
      "</ol>"
    );
  }
  function advance(asset, status, note) {
    if (status === "regenerate") {
      if (!note?.trim()) throw Error("Describe the requested revision.");
      (asset.versions ||= []).push({
        prompt: structuredClone(asset.prompt),
        status: asset.status,
      });
      asset.prompt = { ...asset.prompt, revision: note };
      asset.status = "prompt_ready";
      return;
    }
    if (
      ![
        stages[stages.indexOf(asset.status) + 1],
        "failed",
        "archived",
      ].includes(status)
    )
      throw Error("Invalid asset status transition.");
    asset.status = status;
  }
  function validateImport(record) {
    const errors = S.validateStoryPackage(record);
    if (errors.length) throw Error(errors.join(". "));
    if (
      !/^[a-z0-9_-]+$/i.test(record.id) ||
      ["constructor", "prototype", "__proto__"].includes(record.id)
    )
      throw Error("Invalid story ID");
    function inspect(v, key) {
      if (["constructor", "prototype", "__proto__"].includes(key))
        throw Error("Invalid package key");
      if (v && typeof v === "object")
        Object.entries(v).forEach(([k, x]) => inspect(x, k));
      if (typeof v !== "string") return;
      if (/[<>]/.test(v)) throw Error("Markup is not supported in story text.");
      if (
        ["src", "portrait", "cover", "poster", "video", "background"].includes(
          key,
        ) &&
        !/^static\/assets2d\/[\w/.-]+$/.test(v)
      )
        throw Error("Use a local asset reference.");
      if (
        ["id", "motion", "lighting", "emotion"].includes(key) &&
        !/^[\w -]+$/.test(v)
      )
        throw Error("Invalid asset or character identifier.");
    }
    inspect(record, "");
    record.chapters.forEach((c, i) => manifest(record, c, i + 1));
  }
  window.DreamlifeContentOps = { manifest, advance, validateImport };
  class Studio extends HTMLElement {
    connectedCallback() {
      this.onclick = (e) => {
        const b = e.target.closest("[data-op]");
        if (b) this.act(b);
      };
      this.render();
    }
    act(b) {
      try {
        const all = P.catalogue(),
          s = structuredClone(all.find((x) => x.id === this.id) || all[0]);
        const op = b.dataset.op;
        if (op === "inspect") this.id = b.value;
        if (op === "import") {
          const record = JSON.parse(this.querySelector("textarea").value);
          validateImport(record);
          if (all.some((x) => x.id === record.id))
            throw Error("A story already uses this ID.");
          record.status = "draft";
          P.save(record);
          this.id = record.id;
        }
        if (op === "status") {
          s.status = this.querySelector("[name=status]").value;
          P.save(s);
        }
        if (op === "export") {
          s.chapterAssetManifests = Object.fromEntries(
            s.chapters.map((c, i) => [i + 1, manifest(s, c, i + 1)]),
          );
          const a = document.createElement("a");
          a.href = URL.createObjectURL(
            new Blob([JSON.stringify(s, null, 2)], {
              type: "application/json",
            }),
          );
          a.download = s.id + ".json";
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        }
        if (op === "asset") {
          const el = b.closest("fieldset"),
            n = Number(el.dataset.chapter),
            rows = manifest(s, s.chapters[n - 1], n);
          advance(
            rows[Number(el.dataset.index)],
            el.querySelector("select").value,
            el.querySelector("input").value,
          );
          (s.chapterAssetManifests ||= {})[n] = rows;
          P.save(s);
        }
        this.render();
      } catch (e) {
        this.querySelector("output").textContent = e.message;
      }
    }
    render() {
      const all = P.catalogue(),
        s = all.find((x) => x.id === this.id) || all[0];
      this.id = s.id;
      const opts = (values, current) =>
        values
          .filter(Boolean)
          .map(
            (v) =>
              "<option " +
              (v === current ? "selected" : "") +
              ">" +
              h(v) +
              "</option>",
          )
          .join("");
      const errors = S.validateStoryPackage(s);
      this.innerHTML =
        '<h1>Content &amp; Manifest Studio</h1><label>Story draft JSON<textarea rows="3"></textarea></label><button data-op="import">Import / Validate Story Draft JSON</button><output role="status"></output>' +
        all
          .map(
            (x) =>
              "<article><strong>" +
              h(x.title) +
              "</strong> " +
              h(x.status) +
              " / " +
              h(x.genre) +
              " / " +
              x.plannedChapters +
              " chapters / " +
              (S.validateStoryPackage(x).some((v) => v.includes("portrait"))
                ? "Check portraits"
                : "4F + 4M OK") +
              ' <button data-op="inspect" value="' +
              h(x.id) +
              '">Inspect</button></article>',
          )
          .join("") +
        "<h2>" +
        h(s.title) +
        '</h2><select name="status" aria-label="Story status">' +
        opts(["draft", "review", "published", "archived"], s.status) +
        '</select><button data-op="status">Save status</button><a href="#/dreamlife/story/' +
        h(s.id) +
        '">Story details</a><button data-op="export">Export Story JSON Package</button><p>' +
        h(
          errors.join(". ") ||
            "0 unreachable scenes / 0 duplicate major-decision targets / 4F+4M portraits verified / complete scene manifest",
        ) +
        "</p>" +
        s.chapters
          .map(
            (c, i) =>
              "<h3>" +
              h(c.chapterTitle || c.chapterId) +
              '</h3><a href="#/dreamlife/preview/' +
              h(s.id) +
              "/" +
              h(c.chapterId) +
              '">Preview Chapter as Player</a>' +
              branchGraph(c) +
              c.scenes
                .map(
                  (x) =>
                    "<details><summary>" +
                    h(x.sceneId) +
                    " / " +
                    h(x.sceneType) +
                    "</summary>" +
                    P.describe({
                      choices: x.choices?.map((v) => ({
                        choice: v.label,
                        target: v.targetSceneId,
                        stateEffects: v.stateEffects || v.effects,
                        callback: v.delayedConsequenceNote || v.outcome,
                      })),
                      next: x.nextSceneId || x.outcome,
                    }) +
                    "</details>",
                )
                .join("") +
              manifest(s, c, i + 1)
                .map(
                  (a, j) =>
                    "<details><summary>" +
                    h(a.assetId) +
                    " / " +
                    h(a.status) +
                    "</summary>" +
                    P.describe(a) +
                    '<fieldset data-chapter="' +
                    (i + 1) +
                    '" data-index="' +
                    j +
                    '"><select aria-label="Asset action">' +
                    opts([
                      stages[stages.indexOf(a.status) + 1],
                      "regenerate",
                      "failed",
                      "archived",
                    ]) +
                    '</select><input aria-label="Regeneration brief" placeholder="Revision brief"><button data-op="asset">Apply</button></fieldset></details>',
                )
                .join(""),
          )
          .join("");
    }
  }
  customElements.define("dreamlife-content-ops", Studio);
})();
