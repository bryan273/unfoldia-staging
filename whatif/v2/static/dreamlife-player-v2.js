(() => {
  const S = window.DreamlifeSchemas,
    E = window.DreamlifeEpisodes,
    D = window.DreamlifeData;
  const esc = (v) =>
    String(v ?? "").replace(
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
  const label = (v) => v.replaceAll("_", " ");
  const account = () => window.UnfoldiaAccountV2;
  const prefsKey = () => {
    const id = account()?.getCachedMe()?.user?.id;
    return "wi_v2_player_prefs" + (id ? "_" + id : "");
  };
  let _localStaticMode = false;
  async function api(path, options) {
    if (_localStaticMode) return null;
    let response;
    try {
      response = await fetch("/api/dreamlife/" + path, options);
    } catch {
      _localStaticMode = true;
      return null;
    }
    if (
      [404, 405].includes(response.status) ||
      !response.headers.get("content-type")?.includes("application/json")
    ) {
      _localStaticMode = true;
      return null;
    }
    return response;
  }
  async function syncPreferences(token, value) {
    const response = await api("preferences", {
      method: value ? "PUT" : "GET",
      redirect: "error",
      headers: { "x-session": token, "Content-Type": "application/json" },
      body: value ? JSON.stringify(value) : undefined,
    });
    if (!response) return null;
    if (!response.ok) throw Error("Account sync unavailable");
    return (await response.json()).preferences;
  }
  const prefs = () =>
    S.normalize(JSON.parse(localStorage.getItem(prefsKey()) || "{}"));
  const link = (path, title) =>
    '<a href="#/dreamlife' + path + '">' + esc(title) + "</a>";
  const button = (action, title, value = "") =>
    '<button data-act="' +
    action +
    '" value="' +
    esc(value) +
    '">' +
    esc(title) +
    "</button>";
  const image = (src, alt) =>
    '<img loading="lazy" src="' + esc(src) + '" alt="' + esc(alt) + '">';
  class Preferences extends HTMLElement {
    connectedCallback() {
      const token = account()?.getToken(),
        key = prefsKey();
      if (token && !this.loaded && !this.loading) {
        this.loading = true;
        const before = localStorage.getItem(key);
        syncPreferences(token)
          .then((remote) => {
            if (
              remote &&
              token === account()?.getToken() &&
              localStorage.getItem(key) === before &&
              !this.querySelector("details")?.open
            ) {
              localStorage.setItem(key, JSON.stringify(S.normalize(remote)));
              this.loaded = true;
              if (this.isConnected) this.connectedCallback();
            }
          })
          .catch(() => {})
          .finally(() => (this.loading = false));
      }
      const p = prefs();
      this.innerHTML =
        "<details><summary>Edit Gender &amp; Romance Prefs</summary><form><h3>Player Identity &amp; Story Preferences</h3><p>Changes apply to new runs. Active episodes keep their original settings.</p>" +
        Object.entries(S.UserProfilePreferences)
          .map(
            ([key, list]) =>
              "<label>" +
              {
                playerGender: "Player gender",
                interestedGender: "Interested in",
                romancePreference: "Relationship preference",
              }[key] +
              ' <select name="' +
              key +
              '">' +
              list
                .map(
                  (v) =>
                    '<option value="' +
                    v +
                    '" ' +
                    (p[key] === v ? "selected" : "") +
                    ">" +
                    label(v) +
                    "</option>",
                )
                .join("") +
              "</select></label>",
          )
          .join("") +
        "<fieldset><legend>Content boundaries</legend>" +
        ["no_forced_romance", "no_heavy_tragedy", "no_horror", "no_betrayal"]
          .map(
            (v) =>
              '<label><input type="checkbox" name="bounds" value="' +
              v +
              '" ' +
              (p.contentBoundaries.includes(v) ? "checked" : "") +
              "> " +
              label(v) +
              "</label>",
          )
          .join("") +
        '</fieldset><button>Save preferences</button><output role="status"></output></form></details>';
      this.querySelector("form").onsubmit = async (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const value = S.normalize({
          ...Object.fromEntries(f),
          contentBoundaries: f.getAll("bounds"),
        });
        if (key !== prefsKey()) return;
        localStorage.setItem(key, JSON.stringify(value));
        if (token) {
          try {
            await syncPreferences(token, value);
          } catch {
            this.querySelector("output").textContent =
              "Saved on this device. Save again to retry account sync.";
            return;
          }
        }
        this.querySelector("details").open = false;
        this.dispatchEvent(new Event("prefs-saved", { bubbles: true }));
      };
    }
  }
  window.DreamlifePreferences = { read: prefs };
  customElements.define("episode-preferences", Preferences);
  class EpisodeLibrary extends HTMLElement {
    connectedCallback() {
      this.refresh = () => this.render();
      window.addEventListener("hashchange", this.refresh);
      this.oninput = (e) => {
        if (e.target.name === "story-interest") {
          this.interest = e.target.value;
          this.render();
        }
        if (e.target.name === "hero") this.hero = e.target.value;
        if (e.target.name === "portrait") this.portrait = e.target.value;
      };
      this.onclick = (e) => {
        const b = e.target.closest("[data-act]");
        if (b) this.act(b.dataset.act, b.value);
      };
      this.addEventListener("prefs-saved", this.refresh);
      this.render();
      if (account()?.getToken() && !location.hash.includes("/preview/"))
        this.remote({ action: "read" })
          .catch((e) => (this.error = e.message))
          .finally(() => this.render());
    }
    runPrefs() {
      const p = prefs();
      if (p.interestedGender === "per_story" && this.interest)
        p.interestedGender = this.interest;
      return p;
    }
    async remote(command) {
      const token = account()?.getToken();
      const story = this.story;
      const response = await api("episode", {
        method: "POST",
        redirect: "error",
        headers: { "x-session": token, "Content-Type": "application/json" },
        body: JSON.stringify({
          ...command,
          zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });
      if (token !== account()?.getToken())
        throw Error("Account changed. Reopen the episode.");
      if (!response) {
        this.balance = this.owned = undefined;
        if (command.action === "read") return;
        if (story?.id !== command.storyId || this.story?.id !== story.id)
          throw Error("Episode changed. Reopen the episode.");
        if (command.action === "begin") {
          const v = command.value;
          return E.start(this.story, v.chapterId, v.portrait, v.name, v.prefs);
        }
        if (command.action === "dress") return this.localDress(command.value);
        return E.apply(this.story, command.action, command.value);
      }
      if (!response.ok)
        throw Error(
          (await response.json().catch(() => ({}))).error ||
            "Account episode service unavailable. Retry to sync.",
        );
      const result = await response.json();
      const local = E.load();
      for (const [id, run] of Object.entries(local.runs)) {
        if (D.samples.some((sample) => sample.id === id)) continue;
        result.state.runs[id] = run;
        for (const unlock of Object.keys(local.unlocks).filter((k) =>
          k.startsWith(id + ":"),
        )) {
          result.state.unlocks[unlock] = true;
          for (const [date, ids] of Object.entries(
            local.unlockedChaptersToday,
          )) {
            const today = (result.state.unlockedChaptersToday[date] ||= []);
            if (ids.includes(unlock) && !today.includes(unlock))
              today.push(unlock);
          }
        }
      }
      E.save(result.state);
      this.balance = result.balance;
      this.owned = result.owned;
    }
    confirmPurchase(item, run, balance) {
      const dialog = document.createElement("dialog");
      dialog.className = "ep-purchase";
      dialog.setAttribute("aria-label", "Confirm outfit purchase");
      dialog.innerHTML =
        image(
          window.WhatIfAssetsV2.redesign(
            "wardrobes",
            item.id + "_" + run.portrait[0] + ".webp",
          ),
          "Ensemble preview",
        ) +
        "<p>Price: " +
        item.cost +
        " Coins</p><p>Wallet: " +
        balance +
        " Coins</p><form method=dialog><button value=cancel autofocus>Cancel</button><button value=buy>Confirm Purchase</button></form>";
      this.append(dialog);
      dialog.showModal();
      return new Promise(
        (resolve) =>
          (dialog.onclose = () => {
            dialog.remove();
            resolve(dialog.returnValue === "buy");
          }),
      );
    }
    localDress(value) {
      const buy = () => {
        const state = E.load(),
          run = state.runs[this.story.id];
        const item = E.scene(this.story, run).wardrobeOptions?.find(
          (i) => i.id === value,
        );
        if (!item) throw Error("Outfit unavailable.");
        const engine = window.DreamlifeEngine,
          wallet = engine.loadWallet();
        wallet.owned ||= [];
        if (item.cost && !wallet.owned.includes(value)) {
          wallet.owned.push(value);
          if (!engine.debit(wallet, item.cost, "Gala ensemble"))
            throw Error("Insufficient coins.");
        }
        run.outfit = value;
        E.save(state);
      };
      return navigator.locks
        ? navigator.locks.request("wi_v2_gala_wardrobe", buy)
        : buy();
    }
    disconnectedCallback() {
      window.removeEventListener("hashchange", this.refresh);
      this.removeEventListener("prefs-saved", this.refresh);
    }
    async act(action, value) {
      const s = this.story;
      try {
        if (action === "genre") this.filter = value;
        else if (action === "retry") {
          await this.remote({ action: "read" });
        } else if (action === "begin") {
          const old = E.load().runs[s.id];
          const chapterId = value || old?.chapterId || s.chapters[0].chapterId;
          const portrait =
              this.portrait ||
              old?.portrait ||
              s.selectedPortrait ||
              s.portraitOptions[0].id,
            name = this.hero || old?.name || s.defaultName;
          const begin = () =>
            account()?.getToken() &&
            !location.hash.includes("/preview/") &&
            D.samples.some((sample) => sample.id === s.id)
              ? this.remote({
                  action: "begin",
                  storyId: s.id,
                  value: { chapterId, portrait, name, prefs: this.runPrefs() },
                })
              : E.start(s, chapterId, portrait, name, this.runPrefs());
          if (navigator.locks)
            await navigator.locks.request("wi_v2_chapter_unlock", begin);
          else await begin();
          location.hash = "#/dreamlife/play/" + s.id;
        } else if (action === "dress") {
          const state = E.load(),
            r = state.runs[s.id],
            x = E.scene(s, r),
            item = x.wardrobeOptions.find((i) => i.id === value);
          const token = account()?.getToken();
          const wallet = window.DreamlifeEngine.loadWallet();
          const owned = this.owned ?? wallet.owned ?? [];
          if (
            item.cost &&
            !owned.includes(value) &&
            !(await this.confirmPurchase(
              item,
              r,
              this.balance ?? wallet.balance,
            ))
          )
            return;
          if (token !== account()?.getToken() || this.story?.id !== s.id)
            return;
          if (
            account()?.getToken() &&
            !_localStaticMode &&
            D.samples.some((sample) => sample.id === s.id)
          )
            await this.remote({
              action,
              storyId: s.id,
              value,
              expected: [r.chapterId, r.sceneId, r.beatIdx].join(":"),
            });
          else await this.localDress(value);
        } else if (action === "generate") {
          if (this.generating || location.hash.includes("/preview/")) return;
          this.generating = true;
          this.querySelector("output").textContent =
            "Writing the next chapter from your decisions...";
          try {
            await window.DreamlifeProduction.continueChapter(
              s,
              E.load().runs[s.id],
            );
          } finally {
            this.generating = false;
          }
        } else if (
          account()?.getToken() &&
          !location.hash.includes("/preview/") &&
          D.samples.some((sample) => sample.id === s.id)
        ) {
          const r = E.load().runs[s.id];
          await this.remote({
            action,
            storyId: s.id,
            value,
            expected: [r.chapterId, r.sceneId, r.beatIdx].join(":"),
          });
        } else E.apply(s, action, value);
        this.error = "";
      } catch (e) {
        this.error = e.message;
      }
      this.render();
    }
    render() {
      const [, view, id] = location.hash.slice(2).split("/");
      const story = D.packageById(id),
        state = E.load(),
        q = E.quota(state),
        mins = Math.ceil(q.resetMs / 60000);
      const quota =
        "Free Chapters Today: " +
        q.remaining +
        " / " +
        E.PRODUCT_CONFIG.dailyFreeChapters +
        " · Resets in " +
        Math.floor(mins / 60) +
        "h " +
        (mins % 60) +
        "m (Local Time)";
      if (story?.id !== this.story?.id) {
        this.hero = "";
        this.portrait = "";
        this.interest = "";
      }
      this.story = story;
      const g = S.GENRE_TAXONOMY[story?.genre || "historical"];
      Object.entries(g.tokens).forEach(([k, v]) =>
        this.style.setProperty(k, v),
      );
      let run = story && state.runs[id];
      if (view === "preview" && story) {
        const chapter = story.chapters.find(
          (c) => c.chapterId === location.hash.split("/")[4],
        );
        if (chapter && run?.chapterId !== chapter.chapterId)
          run = E.start(
            story,
            chapter.chapterId,
            story.portraitOptions[0].id,
            story.defaultName || "Reader",
            prefs(),
          );
      }
      const nav =
        "<nav>" +
        link("", "Dream Life") +
        link("/library", "Story Library") +
        link("/create", "Create Your Own World") +
        link("/studio", "Content & Manifest Studio") +
        link("/collection", "Collection") +
        "</nav>";
      const chapterNumber = run
        ? story.chapters.findIndex((c) => c.chapterId === run.chapterId) + 1
        : 1;
      const nextChapter = story?.chapters[chapterNumber];
      let html;
      if (["play", "preview"].includes(view) && run && !run.complete)
        html = this.play(story, run);
      else if (["play", "preview"].includes(view) && run)
        html =
          "<header>" +
          image(story.cover, "") +
          "<h1>" +
          esc(run.endingEligibility.at(-1) || story.title) +
          "</h1><p>Chapter complete</p></header><p>" +
          quota +
          "</p>" +
          link("/story/" + id, "Replay chapter for free") +
          (view === "preview"
            ? link("/studio", "Return to Studio")
            : nextChapter
              ? button(
                  "begin",
                  "Begin Chapter " + (chapterNumber + 1),
                  nextChapter.chapterId,
                )
              : story.storyBible && chapterNumber < story.plannedChapters
                ? button(
                    "generate",
                    this.error
                      ? "Retry Generation"
                      : "Generate Chapter " + (chapterNumber + 1),
                  )
                : "") +
          nav;
      else if (story) {
        const group = (g) =>
          "<fieldset><legend>4 " +
          (g === "female" ? "Female" : "Male") +
          '-Presenting Portraits</legend><div class="ep-portraits">' +
          story.portraitOptions
            .filter((p) => p.gender === g)
            .map(
              (p) =>
                "<label>" +
                image(p.src, p.attireNote) +
                '<input type="radio" name="portrait" value="' +
                esc(p.id) +
                '" ' +
                ((this.portrait ||
                  run?.portrait ||
                  story.selectedPortrait ||
                  "f1") === p.id
                  ? "checked"
                  : "") +
                "> " +
                esc(p.label) +
                "</label>",
            )
            .join("") +
          "</div></fieldset>";
        html =
          nav +
          "<header>" +
          image(story.cover, "") +
          "<small>" +
          (story.isSampleDemo ? "ARCHITECTURE SAMPLE · " : "") +
          g.label +
          "</small><h1>" +
          esc(story.title) +
          "</h1><p>" +
          esc(story.premise) +
          (story.isSampleDemo
            ? "</p></header><p>Chapter 1 Playable Sample"
            : "</p></header><p>Playable chapters: " + story.chapters.length) +
          " · " +
          story.plannedChapters +
          "-Chapter Arc Architecture</p><p>Content notes · " +
          esc(story.contentNotes) +
          "</p><episode-preferences></episode-preferences>" +
          (!run && prefs().interestedGender === "per_story"
            ? '<label>Interest for this story <select name="story-interest">' +
              ["per_story", "men", "women", "everyone", "none"]
                .map(
                  (v) =>
                    '<option value="' +
                    v +
                    '" ' +
                    (this.interest === v ? "selected" : "") +
                    ">" +
                    label(v) +
                    "</option>",
                )
                .join("") +
              "</select></label>"
            : "") +
          "<h2>Cast</h2>" +
          story.cast
            .map(
              (n) =>
                "<p>" +
                esc(n.name) +
                " · " +
                (S.activeRouteType(n, run?.prefs || this.runPrefs()) ===
                "romance"
                  ? "Romance Eligible (Matches your preference)"
                  : "Friendship / Rivalry Route") +
                "</p>",
            )
            .join("") +
          group("female") +
          group("male") +
          '<label>Character name <input name="hero" maxlength="24" value="' +
          esc(this.hero || run?.name || story.defaultName) +
          '"></label><p>' +
          quota +
          "</p><p>Starting a new chapter uses one free chapter. Resume and replay use zero.</p>" +
          button(
            "begin",
            run
              ? run.complete
                ? "Replay Chapter " + chapterNumber + " (Free)"
                : "Resume Chapter " + chapterNumber + " (Free)"
              : "Begin Chapter 1",
          );
      } else if (view === "studio") {
        html = nav + "<dreamlife-content-ops></dreamlife-content-ops>";
      } else {
        const active = Object.values(state.runs).filter((r) => !r.complete);
        html =
          nav +
          "<aside>" +
          quota +
          " · " +
          (this.balance ?? window.DreamlifeEngine.loadWallet().balance) +
          " Episode Coins</aside><episode-preferences></episode-preferences>" +
          (!localStorage.getItem(prefsKey())
            ? "<p>Choose the relationships you want to explore, or browse freely.</p>"
            : "") +
          active
            .map((r) => {
              const sample = D.published().find((s) => s.id === r.storyId);
              return sample
                ? "<header>" +
                    image(sample.cover, "") +
                    "<small>Resume Active Episode</small><h2>" +
                    esc(sample.title) +
                    "</h2>" +
                    link("/play/" + sample.id, "Continue episode") +
                    "</header>"
                : "";
            })
            .join("") +
          (view !== "library" && !active.length && D.published().length
            ? "<header>" +
              image(D.published()[0].cover, "") +
              "<small>ARCHITECTURE SAMPLE</small><h2>" +
              esc(D.published()[0].title) +
              "</h2>" +
              link(
                "/story/" + D.published()[0].id,
                "Explore featured episode",
              ) +
              "</header>"
            : "") +
          "<h1>" +
          (view === "library" ? "Story Library" : "Dream Life") +
          "</h1><nav>" +
          button("genre", "All genres") +
          Object.entries(S.GENRE_TAXONOMY)
            .map(([k, g]) => button("genre", g.label, k))
            .join("") +
          '</nav><div class="ep-grid">' +
          D.published()
            .filter((s) => !this.filter || s.genre === this.filter)
            .map(
              (s) =>
                '<a href="#/dreamlife/story/' +
                s.id +
                '">' +
                image(s.cover, "") +
                (s.isSampleDemo ? "<small>ARCHITECTURE SAMPLE</small>" : "") +
                "<h2>" +
                esc(s.title) +
                "</h2><p>" +
                esc(s.premise) +
                "</p></a>",
            )
            .join("") +
          "</div>";
        if (this.filter && !D.published().some((s) => s.genre === this.filter))
          html += "<p>Catalogue Slot · Coming in Content Phase</p>";
      }
      this.innerHTML =
        html +
        '<output role="status">' +
        esc(this.error) +
        "</output>" +
        (this.error && account()?.getToken()
          ? button("retry", "Retry sync")
          : "");
      const video = this.querySelector("video");
      if (video) {
        const x = E.scene(story, run);
        video.ontimeupdate = () => {
          this.querySelector(".ep-caption").textContent =
            x.captions.filter((c) => c.at <= video.currentTime).at(-1)?.text ||
            "";
        };
        video.onended = () => this.act("next");
      }
    }
    play(s, r) {
      const x = E.scene(s, r),
        beat = x.dialogue?.[r.beatIdx],
        a = x.assetManifest,
        n = s.cast.find((c) => c.id === (beat?.speakerId || x.speaker)),
        p = s.portraitOptions.find((p) => p.id === r.portrait);
      const memory = s.storyBible
        ? r.decisions?.at(-1)?.summary || "No shared decisions yet."
        : r.flags.testify
          ? "Guarded respect: remembers you defended the testimony."
          : r.flags.bargain
            ? "Cautious trust: remembers the private hearing."
            : r.flags.accuse
              ? "Rising suspicion: remembers your accusation."
              : r.flags.leave
                ? "Estranged: remembers your departure."
                : "Still weighing your intentions.";
      const bonds = s.cast
        .map((c) => {
          const route = S.activeRouteType(c, r.prefs),
            axes = c.relationshipDimensions.filter(
              (k) =>
                route === "romance" || !["intimacy", "affection"].includes(k),
            );
          return (
            "<p>" +
            esc(c.name) +
            " · " +
            route +
            "<br>" +
            esc(memory) +
            "<br>" +
            axes
              .map(
                (k) =>
                  label(k) +
                  (r.characterState[c.id]?.[k]
                    ? " · changed at the hearing"
                    : " · untested"),
              )
              .join(" / ") +
            "</p>"
          );
        })
        .join("");
      const chapterNumber =
        s.chapters.findIndex((c) => c.chapterId === r.chapterId) + 1;
      const hud =
        "<nav>" +
        link("/story/" + s.id, "← Story") +
        "<strong>Chapter " +
        chapterNumber +
        " · " +
        esc(x.title) +
        "</strong><details><summary>Relationships</summary>" +
        bonds +
        "</details><details><summary>Context Log</summary>" +
        r.log.map((t) => "<p>" + esc(t) + "</p>").join("") +
        "</details>" +
        link("", "Save/Pause") +
        "</nav>";
      const film = x.sceneType === "video_cutscene",
        motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
      const art =
        film && motion
          ? '<video muted autoplay playsinline controls poster="' +
            esc(a.poster) +
            '" src="' +
            esc(a.video) +
            '"></video>'
          : image(a.poster || a.background, "");
      const text = E.beatText(s, r);
      const cast = n
        ? '<aside class="' +
          (x.sceneType === "relationship" ? "ep-closeup" : "ep-medium") +
          '">' +
          image(
            n.portrait.replace(
              "guarded",
              { sorrow: "sad", conflicted: "guarded", warm: "smile" }[
                x.emotion
              ] || x.emotion,
            ),
            n.name,
          ) +
          "<b>" +
          esc(n.name) +
          " · " +
          esc(x.emotion) +
          "</b>" +
          image(
            r.outfit
              ? window.WhatIfAssetsV2.redesign(
                  "wardrobes",
                  r.outfit + "_" + p.id[0] + ".webp",
                )
              : p.src,
            r.name,
          ) +
          "</aside>"
        : "";
      let controls = x.choices
        ? x.choices.map((c) => button("choose", c.label, c.id)).join("")
        : button(
            "next",
            film ? "Skip Cutscene" : x.outcome ? "Finish chapter" : "Continue",
          );
      if (x.clue)
        controls =
          button(
            "inspect",
            r.inventory.includes(x.clue)
              ? "Collected · " + x.clue
              : "Inspect " + x.clue,
          ) + controls;
      if (x.wardrobeOptions && !location.hash.includes("/preview/"))
        controls =
          '<details><summary>Choose gala ensemble</summary><div class="ep-portraits">' +
          x.wardrobeOptions
            .map(
              (i) =>
                "<div>" +
                image(
                  window.WhatIfAssetsV2.redesign(
                    "wardrobes",
                    i.id + "_" + p.id[0] + ".webp",
                  ),
                  "Gala ensemble",
                ) +
                button("dress", i.cost + " Coins", i.id) +
                "</div>",
            )
            .join("") +
          "</div></details>" +
          controls;
      return (
        hud +
        '<div class="ep-stage ' +
        esc(a.motion) +
        " " +
        esc(a.lighting) +
        '">' +
        art +
        cast +
        '</div><article class="ep-reading"><small>' +
        label(x.sceneType) +
        '</small><p class="ep-caption" aria-live="polite">' +
        esc(film ? x.captions[0].text : text) +
        "</p>" +
        (r.outfit && x.wardrobeOptions
          ? "<p>The curator admires the cut of your ensemble.</p>"
          : "") +
        controls +
        "</article>"
      );
    }
  }
  customElements.define("episode-library", EpisodeLibrary);
})();
