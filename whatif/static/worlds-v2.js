/* What If? V2 - Worlds layer: Three Doors intro, Unified World Hub, World 01 timelines, World 02 Dreamlife.
 * Extends the existing Alpine `app()` from game-v2.js without changing its contracts:
 *   - wraps parse() to add the first-visit doors gate and mount the new 3D stages
 *   - wraps dispose3d() so every route change disposes the new stages too
 *   - wraps init() to load Dreamlife state + Sandbox wallet
 * Routes added: #/intro, #/ (hub), #/world1[/past|present|future], #/dreamlife[/library|character|create|collection|play/:id], #/store, #/title (classic V2 title screen)
 */
(function () {
  "use strict";

  const DOORS_KEY = "wi_v2_doors_seen";
  const DIMS = ["past", "present", "future"];
  const TIMELINE_OF = {
    ex_return: "past", emotional_gap: "past", late_bloom: "past", gap_reset: "past", accounting_to_dev: "past", double_major: "past",
    masters: "past", civil_exam: "past", phd_work: "past", cofounder_split: "past", family_support: "past",
    sam_board_coup: "present", toxic_boss: "present", love_money: "present", inlaw_boundary: "present", debt_payoff: "present",
    roommate_solo: "present", buy_rent: "present", aging_parents: "present", elan_split_bet: "present", tier1_home: "present",
    manager_ic: "present", jaycent_elyssa: "present",
    career: "future", startup: "future", ai_pivot: "future", ldr_move: "future", parttime_mba: "future", freelance_leap: "future",
    join_early: "future", brick_cafe: "future", bootstrap_vc: "future", childfree_kids: "future", digital_nomad: "future",
  };
  const REALM_ROUTES = { plaza: "#/dreamlife/library", atelier: "#/dreamlife/character", forge: "#/dreamlife/create", shrine: "", sanctuary: "#/dreamlife/collection" };
  const REALITIES = ["realistic", "fantasy", "lifestyle", "romance", "historical", "scifi", "scratch", "surprise"];
  const REALITY_GENRE = { realistic: "lifestyle", fantasy: "fantasy", lifestyle: "lifestyle", romance: "romance", historical: "historical", scifi: "scifi", scratch: "fantasy", surprise: "fantasy" };

  let _s3d = null; // active new-world 3D stage

  function qp() { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(""); } }
  function doorsBypass() {
    const q = qp();
    if (q.get("doors") === "1") return false;
    if (q.get("skipDoors") === "1") return true;
    if (typeof navigator !== "undefined" && navigator.webdriver) return true;
    try { return localStorage.getItem(DOORS_KEY) === "1"; } catch (e) { return true; }
  }
  const DE = () => window.DreamlifeEngine;
  const DD = () => window.DreamlifeData || { STORIES: [], GENRES: {}, ARCHETYPES: [] };
  const ART = () => window.DreamlifeArt;
  const REG = () => window.WhatIfAssetsV2;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function worldsMixin() {
    return {
      w2: {
        doorHover: -1, doorEntering: false, hubHover: null,
        tl: "present", tlFilter: "all", sel: { past: "", present: "", future: "" }, scrub: 1, horizon: 5, must: {},
        dl: {
          st: null, wallet: null, realmFocus: "plaza", libIdx: 0, rolling: false,
          chTab: "identity", draft: null, expr: "neutral", savedFlash: false,
          cr: { stage: 1, reality: "", brief: { setting: "", role: "", conflict: "", mood: "hopeful", intensity: "twists", ending: "earned", text: "", title: "" }, cast: [], busy: false, prog: 0, mode: "", err: "" },
          play: { prologue: false, name: "", auto: false, drawer: "", confirm: null, toast: "", rev: 0 },
        },
      },

      // ---------- i18n ----------
      w2t(k, v) {
        const W = window.W2_STRINGS || {};
        let s = (W[this.lang] && W[this.lang][k]) || (W.en && W.en[k]) || k;
        if (v) for (const x in v) s = s.split("{" + x + "}").join(v[x]);
        return s;
      },

      // ---------- lifecycle ----------
      coverFor(key) {
        const story = key?.startsWith("custom_") && DE().getStory(this.w2.dl.st, key);
        return REG().coverFor(story?.genre || key);
      },
      cgFor(key) { return REG().cgFor(key); },
      realmVibe(key) {
        return {realistic:"Everyday lives and turning points", fantasy:"Floating islands and ancient magic",
          lifestyle:"Slow summers by the sea", romance:"Late nights and unexpected company",
          historical:"Palace intrigue and hidden letters", scifi:"A signal beyond the clouds",
          scratch:"Build a world from a blank page", surprise:"Let chance choose your setting"}[key];
      },
      openTutorial() { window.WhatIfTutorialV2.open(this.lang); },
      previewFx(choice) {
        return Object.entries(choice.fx || {}).map(([id, stats]) =>
          (this.dlStory().cast.find(n => n.id === id)?.name || id) + ": " +
          Object.entries(stats).map(([k,v]) => k + " " + (v > 0 ? "+" : "") + v).join(", ")
        ).join(" · ");
      },
      buyPreview() {
        const r = this.dlRun();
        if (!r.previewPaid && !DE().debit(this.w2.dl.wallet, 1, "Butterfly Effect Preview")) return;
        r.previewPaid = true;
        r.previewOn = !r.previewOn;
        DE().saveState(this.w2.dl.st);
      },
      rewindTo(i) {
        const run = this.dlRun(), point = run.checkpoints[i];
        const cost = window.WhatIfAccountPricingV2.state().plan === "free" ? 1 : 0;
        if (!point || !confirm("Rewind for " + cost + " Coins?")) return;
        if (cost && !DE().debit(this.w2.dl.wallet, cost, "Destiny Rewind")) return;
        Object.assign(run, JSON.parse(JSON.stringify(point)), {status:"playing", endingId:""});
        run.journal.length = point.journalLength;
        run.checkpoints.splice(i);
        this.w2.dl.play.drawer = "";
        DE().saveState(this.w2.dl.st);
      },
      w2Init() {
        window.addEventListener("wi:account-change", () => { this.w2.dl.wallet = DE().loadWallet(); });
        window.addEventListener("wi:preference", e => {
          if (e.detail.key === "battery") { this.w2Dispose(); this.w2Mount(); }
          if (e.detail.key === "sound") this.soundOn = window.WhatIfAudioV2.isEnabled();
        });
        const refreshPause = () => {
          window.__WI_3D_PAUSED = Boolean(this.w2.dl.play.drawer || this.w2.dl.play.confirm);
          window.wiRefresh3dPause?.();
        };
        if (this.$watch) {
          this.$watch("ua.user", () => window.WhatIfAccountPricingV2.balance());
          this.$watch("w2.dl.play.drawer", refreshPause);
          this.$watch("w2.dl.play.confirm", refreshPause);
        }
        if (DE()) {
          this.w2.dl.st = DE().loadState();
          this.w2.dl.wallet = DE().loadWallet();
          window.WhatIfAccountPricingV2.balance();
        }
        if (typeof window.addEventListener === "function") window.addEventListener("keydown", (e) => this.w2Key(e));
      },
      w2Gate(rawHash) {
        const h = typeof rawHash === "string" ? rawHash : (location.hash || "#/");
        const name = h.replace(/^#\/?/, "").split("?")[0].split("/")[0] || "home";
        if (name === "home" && !doorsBypass()) {
          try { location.replace(location.pathname + location.search + "#/intro"); } catch (e) { location.hash = "#/intro"; }
          return true;
        }
        return false;
      },
      w2AfterParse() {
        const n = this.route.name, id = this.route.id;
        const world = n === "dreamlife" || n === "store" ? "w2" : (n === "home" || n === "intro" ? "hub" : "w1");
        try {
          document.documentElement.setAttribute("data-world", world);
          if (n === "world1" && DIMS.indexOf(id) >= 0) this.w2.tl = id;
          if (world === "w1") document.documentElement.setAttribute("data-timeline", this.w2.tl);
          else document.documentElement.removeAttribute("data-timeline");
          const story = n === "dreamlife" && id === "play" ? this.dlStory() : null;
          if (story) document.documentElement.setAttribute("data-story-genre", story.genre); else document.documentElement.removeAttribute("data-story-genre");
        } catch (e) { /* no DOM */ }
        if (n === "world1") this.w1EnsureSel(this.w2.tl);
        if (n === "dreamlife") this.dlEnter();
        if (n === "store" && DE()) this.w2.dl.wallet = DE().loadWallet();
        this.w2Mount();
      },
      w2Dispose() {
        this.w2.dl.play.drawer = "";
        this.w2.dl.play.confirm = null;
        if (_s3d) { try { _s3d.dispose(); } catch (e) { /* already gone */ } _s3d = null; }
        if (this.w2.dl.play._autoTm) { clearInterval(this.w2.dl.play._autoTm); this.w2.dl.play._autoTm = null; this.w2.dl.play.auto = false; }
      },
      w2Can3d() {
        if (localStorage.getItem("wi_v2_3d_off") === "1" || !this.has3d) return false;
        if (window.Dreamlife3D) return window.Dreamlife3D.available();
        return !!(window.WILazy3D && window.WILazy3D.canWebGL());
      },
      w2Mount() {
        const n = this.route.name, id = this.route.id;
        if (window.WhatIfAudioV2 && ["world1", "dreamlife"].includes(n))
          window.WhatIfAudioV2.setMood(n === "dreamlife" ? n : this.w2.tl);
        const go = () => {
          if (_s3d || this.route.name !== n || this.route.id !== id) return;
          const lost = () => { this.has3d = false; };
          if (n === "dreamlife" && id === "character") return;
          if (!this.w2Can3d()) return;
          const el = (x) => document.getElementById(x);
          if (n === "world1" && el("w1stage3d")) {
            if (!window.WhatIfWorld3D && window.WILazy3D) {
              window.WILazy3D.ensureWorld3D().then(() => { if (!_s3d && this.route.name === n) go(); });
              return;
            }
            if (window.WhatIfWorld3D && window.WhatIfWorld3D.mountTemporal) {
              _s3d = window.WhatIfWorld3D.mountTemporal(el("w1stage3d"), { dimension: this.w2.tl, onContextLost: lost });
            }
            return;
          }
          const needsDream3d = (n === "intro" && el("doors3d")) || (n === "home" && el("hub3d")) ||
            (n === "dreamlife" && !id && el("realm3d")) || (n === "dreamlife" && id === "library" && el("portals3d")) ||
            (n === "dreamlife" && id === "play" && el("story3d"));
          if (!needsDream3d) return;
          if (!window.Dreamlife3D && window.WILazy3D) {
            window.WILazy3D.ensureDreamlife3D().then(() => { if (!_s3d && this.route.name === n && this.route.id === id) go(); });
            return;
          }
          const D3 = window.Dreamlife3D;
          if (!D3 || !D3.available()) return;
          if (n === "intro" && el("doors3d")) {
            _s3d = D3.mountDoors(el("doors3d"), { onEnter: (i) => this.doorFinish(i), onHover: (i) => { this.w2.doorHover = i; }, onContextLost: lost });
          } else if (n === "home" && el("hub3d")) {
            _s3d = D3.mountTwinHub(el("hub3d"), { onSelect: (k) => this.hubSelect(k), onHover: (k) => { this.w2.hubHover = k; }, onContextLost: lost });
            if (window.WhatIfAudioV2) window.WhatIfAudioV2.setMood("dawn");
          } else if (n === "dreamlife" && !id && el("realm3d")) {
            _s3d = D3.mountRealm(el("realm3d"), { focus: this.w2.dl.realmFocus, onSelect: (k) => { this.w2.dl.realmFocus = k; }, onContextLost: lost });
          } else if (n === "dreamlife" && id === "library" && el("portals3d")) {
            _s3d = D3.mountPortals(el("portals3d"), { stories: this.dlStories(), genres: DD().GENRES, active: this.w2.dl.libIdx, onSelect: (i) => { this.w2.dl.libIdx = i; }, onEnter: (i) => this.libEnter(i), onContextLost: lost });
          } else if (n === "dreamlife" && id === "play" && el("story3d")) {
            const s = this.dlStory();
            const reg = REG();
            const overlay = !!(reg && reg.backgroundFor(s ? s.genre : ""));
            el("story3d").classList.toggle("ambient-particles", overlay);
            if (s && !overlay) _s3d = D3.mountStoryStage(el("story3d"), { genre: s.genre, stage: this.dlStage(s), overlay, onContextLost: lost });
          }
        };
        if (this.$nextTick) this.$nextTick(() => { go(); setTimeout(go, 30); });
        else go();
      },
      w2Key(e) {
        if (this.route.name !== "dreamlife" || this.route.id !== "play") return;
        const tag = (e.target && e.target.tagName) || "";
        if (/INPUT|TEXTAREA|SELECT|BUTTON|A/.test(tag)) return;
        if (e.key === " " || e.key === "Enter") { e.preventDefault(); this.dlAdvance(); }
      },

      // ---------- Three Doors ----------
      doorEnter(i) {
        if (this.w2.doorEntering) return;
        this.w2.doorEntering = true;
        if (_s3d && _s3d.enter) {
          _s3d.enter(i);
          // Safety net for slow GPUs: never leave the player stuck mid-animation.
          setTimeout(() => { if (this.route.name === "intro") this.doorFinish(i); }, 2200);
        } else setTimeout(() => this.doorFinish(i), 380);
      },
      doorFinish() {
        try { localStorage.setItem(DOORS_KEY, "1"); } catch (e) { /* storage blocked */ }
        this.w2.doorEntering = false;
        if (this.route.name === "intro") this.go("#/");
      },
      doorHoverSet(i) {
        this.w2.doorHover = i;
        if (_s3d && _s3d.hover) _s3d.hover(i);
      },
      skipIntro() { this.doorFinish(-1); },
      replayIntro() { this.menu = false; this.go("#/intro"); },

      // ---------- Hub ----------
      hubFocus(k) {
        this.w2.hubHover = k;
        if (_s3d && _s3d.focus) _s3d.focus(k);
      },
      hubSelect(k) { this.go(k === "w2" ? "#/dreamlife" : "#/world1"); },
      continueItems() {
        const out = [];
        (this.activeRuns ? this.activeRuns() : []).slice(0, 3).forEach((r) => {
          const k = this.caseById(r.caseId);
          if (!k) return;
          out.push({ key: "w1:" + r.id, world: "w1", tl: TIMELINE_OF[r.caseId] || "present", title: this.displayTitle(k), sub: this.w2t("w1_title"), href: "#/play/" + r.caseId + "/" + r.id });
        });
        const st = this.w2.dl.st;
        if (st && DE()) Object.values(st.runs || {}).filter((r) => r.status === "playing").sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 3).forEach((r) => {
          const s = this.localizedStory(DE().getStory(st, r.storyId));
          if (!s) return;
          out.push({ key: "dl:" + r.id, world: "w2", tl: "", title: s.title, sub: this.w2t("w2_title") + " · " + this.w2t("hud_chapter", { n: r.chapter, m: s.chapters }), href: "#/dreamlife/play/" + s.id });
        });
        return out;
      },

      // ---------- World 01 ----------
      timelineOf(id) { return TIMELINE_OF[id] || "present"; },
      tlItems(dim) { return (this.catalog || []).filter((x) => dim === "all" || this.timelineOf(x.id) === dim); },
      tlCount(dim) { return this.tlItems(dim).length; },
      setTl(d) {
        if (DIMS.indexOf(d) < 0) return;
        this.w2.tl = d;
        if (window.WhatIfWorld3D && window.WhatIfWorld3D.setTemporalDimension) window.WhatIfWorld3D.setTemporalDimension(d);
        try { document.documentElement.setAttribute("data-timeline", d); } catch (e) { /* no DOM */ }
        this.w1EnsureSel(d);
      },
      async w1EnsureSel(d) {
        if (!this.w2.sel[d]) {
          const items = this.tlItems(d);
          const pick = items.find((x) => x.featured) || items[0];
          if (pick) this.w2.sel[d] = pick.id;
        }
        const id = this.w2.sel[d];
        if (id && !this.caseById(id) && this.ensureCase) await this.ensureCase(id);
        this.w2.must = {};
      },
      w1Pick(id) { this.w2.sel[this.w2.tl] = id; this.w1EnsureSel(this.w2.tl); },
      w1Case() { return this.caseById(this.w2.sel[this.w2.tl]) || null; },
      w1Paths() { const k = this.w1Case(); return (k && k.paths ? k.paths.slice(0, 3) : []); },
      w1Indicators() { const k = this.w1Case(); return (k && k.indicators ? k.indicators.slice(0, 5) : []); },
      w1Letter() {
        const p = this.w1Paths();
        if (p.length < 2) return "";
        const alt = p[1];
        return this.w2t("rw_letter_body", { name: (this.ua && this.ua.user && this.uaDisplayName && this.uaDisplayName()) || this.w2t("tl_past"), alt: alt.title, gain: String((alt.best || [""])[0]).toLowerCase(), cost: String((alt.costs || [""])[0]).toLowerCase() });
      },
      w1MustAll() { const p = this.w1Paths(); return (p[0] && p[0].assumptions ? p[0].assumptions.slice(0, 4) : []); },
      w1Confidence(pathIdx) {
        // Illustrative only: wider band at longer horizons, narrower when the user marks assumptions as verified.
        const checked = Object.values(this.w2.must).filter(Boolean).length;
        const base = { 1: 14, 5: 26, 10: 38 }[this.w2.horizon] || 26;
        return Math.max(6, base - checked * 4 + pathIdx * 2);
      },
      w1Band(ind, pathIdx) {
        const mid = Math.max(8, Math.min(92, (ind.start || 50) + (pathIdx === 0 ? 6 : pathIdx === 1 ? -4 : 2) * (this.w2.horizon / 5)));
        const w = this.w1Confidence(pathIdx) / 2;
        return { lo: Math.max(0, Math.round(mid - w)), hi: Math.min(100, Math.round(mid + w)), mid: Math.round(mid) };
      },
      w1FutureMessage() {
        const p = this.w1Paths()[0];
        if (!p) return "";
        return this.w2t("ff_message_body", { n: this.w2.horizon, path: p.title, cond: String((p.assumptions || [""])[0]).replace(/\s*\(.*?\)\s*/g, " ").trim().toLowerCase() });
      },

      // ---------- World 02: shared ----------
      localizedStory(story) {
        const fields = story?.localized?.[this.lang];
        return fields ? Object.assign({}, story, fields) : story;
      },
      dlStories() { return (DE() && this.w2.dl.st ? DE().allStories(this.w2.dl.st) : DD().STORIES).map(s => this.localizedStory(s)); },
      dlGenre(s) { return (DD().GENRES[s && s.genre]) || {}; },
      dlStage(s) { return (s && s.visualSystem && s.visualSystem.stage) || this.dlGenre(s).stage || {}; },
      dlRunOf(id) { const st = this.w2.dl.st; return st && st.runs ? st.runs[id] || null : null; },
      dlProgress(s) { return DE() ? DE().progressOf(s, this.dlRunOf(s.id)) : 0; },
      dlEndingsCount(s) { return (s.endings || []).length; },
      dlHasPremium(s) { return Object.values(s.scenes || {}).some((sc) => (sc.choices || []).some((c) => c.premium)); },
      chArt(c) {
        if (!c || c.customLook) return "";
        return c.artVariantId || "";
      },
      dlPortrait(look, expr, label, charId, glow) {
        return window.WhatIfChar2D.renderHtml(look || {}, {
          expression: expr, label, glow, charId: typeof charId === "string" ? charId : charId?.artVariantId
        });
      },
      dlEnter() {
        const id = this.route.id;
        if (id === "library") {
          const n = this.dlStories().length;
          if (this.w2.dl.libIdx >= n) this.w2.dl.libIdx = 0;
        }
        if (id === "character") this.chDraft();
        if (id === "play") this.dlPrepare();
      },
      realmGo(k) {
        this.w2.dl.realmFocus = k;
        if (_s3d && _s3d.flyTo) _s3d.flyTo(k);
      },
      realmEnter(k) {
        k = k || this.w2.dl.realmFocus;
        if (k === "shrine") return this.blindBox();
        this.go(REALM_ROUTES[k] || "#/dreamlife/library");
      },
      blindBox() {
        if (this.w2.dl.rolling) return;
        this.w2.dl.rolling = true;
        const s = DE() ? DE().blindBoxPick(this.w2.dl.st, String(Date.now())) : DD().STORIES[0];
        setTimeout(() => { this.w2.dl.rolling = false; this.go("#/dreamlife/play/" + s.id); }, 900);
      },

      // ---------- Library ----------
      libStory() { return this.dlStories()[this.w2.dl.libIdx] || null; },
      libSet(i) {
        const n = this.dlStories().length;
        this.w2.dl.libIdx = ((i % n) + n) % n;
        if (_s3d && _s3d.setActive) _s3d.setActive(this.w2.dl.libIdx);
      },
      libEnter(i) {
        const s = this.dlStories()[typeof i === "number" ? i : this.w2.dl.libIdx];
        if (s) this.go("#/dreamlife/play/" + s.id);
      },

      // ---------- Character Room ----------
      chDraft() {
        if (!this.w2.dl.draft) {
          const st = this.w2.dl.st;
          const act = st && DE() ? DE().activeCharacter(st) : null;
          this.w2.dl.draft = act ? JSON.parse(JSON.stringify(act)) : (DE() ? DE().newCharacter((DD().ARCHETYPES[0] || {}).look) : { look: {} });
        }
        return this.w2.dl.draft;
      },
      chSet(k, v) {
        const d = this.chDraft();
        if (k === "outfit" && window.WhatIfChar2D.WARDROBES.includes(v) && !this.w2.dl.st.unlockedWardrobes.includes(v)) {
          if (!window.WhatIfAccountPricingV2.state().wardrobes.includes(v) && (!confirm("Unlock this wardrobe for 2 Coins?") || !DE().debit(this.w2.dl.wallet, 2, v))) return;
          this.w2.dl.st.unlockedWardrobes.push(v);
          DE().saveState(this.w2.dl.st);
        }
        if (k === "hairStyle" || k === "silhouette") {
          d.artVariantId = "protagonist_" + v[0];
          d.look = {...d.look, silhouette: v, bodyType: v};
        }
        d.customLook = true;
        d.look = Object.assign({}, d.look, { [k]: v });
        if (_s3d && _s3d.setLook) _s3d.setLook(d.look, this.chArt(d));
      },
      chPreset(a) {
        const d = this.chDraft();
        d.customLook = false;
        d.artVariantId = this.chArt(a);
        d.palette = a.palette;
        d.archetype = a.id; d.look = Object.assign({}, a.look); d.personality = a.personality; d.voice = a.voice;
        if (_s3d && _s3d.setLook) _s3d.setLook(d.look, this.chArt(d));
      },
      chRandom() {
        const d = this.chDraft();
        d.customLook = true;
        d.look = ART() ? ART().randomLook(String(Date.now())) : d.look;
        if (_s3d && _s3d.setLook) _s3d.setLook(d.look, this.chArt(d));
      },
      chSave() {
        if (!DE()) return;
        const saved = DE().upsertCharacter(this.w2.dl.st, this.chDraft());
        this.w2.dl.draft = JSON.parse(JSON.stringify(saved));
        this.w2.dl.savedFlash = true;
        setTimeout(() => { this.w2.dl.savedFlash = false; }, 1600);
      },
      chUse(c) {
        this.w2.dl.draft = JSON.parse(JSON.stringify(c));
        this.w2.dl.st.activeCharId = c.id;
        DE().saveState(this.w2.dl.st);
        if (_s3d && _s3d.setLook) _s3d.setLook(c.look, this.chArt(c));
      },
      chOptions(kind) {
        if (kind === "hairStyle") return ["feminine", "masculine", "neutral"];
        if (kind === "eyeShape") return [];
        return window.WhatIfChar2D.OPTIONS[kind] || [];
      },
      chSwatch(kind, v) {
        return window.WhatIfChar2D.SWATCHES[kind]?.[v] || "#fff";
      },

      // ---------- Create My Dreamlife ----------
      crReality(r) {
        const cr = this.w2.dl.cr;
        if (r === "surprise") {
          const rr = ART() ? ART().rng(String(Date.now())) : Math.random;
          const pick = (a) => a[Math.floor(rr() * a.length)];
          cr.reality = pick(["fantasy", "romance", "historical", "scifi", "lifestyle", "realistic"]);
          cr.brief = Object.assign({}, cr.brief, {
            setting: pick(["a lighthouse city floating on clouds", "a night market that only opens in the rain", "a mountain academy for dream cartographers", "a seaside town where letters arrive from the future"]),
            role: pick(["the newest apprentice", "a returning champion", "a courier with a secret", "the heir nobody expected"]),
            conflict: pick(["a promise that cannot be kept", "a rivalry that hides a friendship", "a door that must stay closed", "a festival that might be the last"]),
            mood: pick(["hopeful", "tender", "mysterious", "adventurous"]), intensity: "anything",
          });
          cr.cast = [this.crSurpriseNpc(), this.crSurpriseNpc()];
          cr.stage = 5;
          return;
        }
        cr.reality = r;
        cr.stage = 2;
      },
      crGenreOf() { return REALITY_GENRE[this.w2.dl.cr.reality] || "fantasy"; },
      crNext() { const cr = this.w2.dl.cr; if (cr.stage < 5) cr.stage += 1; if (cr.stage === 4 && !cr.cast.length) this.crAdd("rival"); },
      crBack() { const cr = this.w2.dl.cr; if (cr.stage > 1) cr.stage -= 1; },
      crAdd(role) {
        const cr = this.w2.dl.cr;
        if (cr.cast.length >= 4) return;
        cr.cast.push({ name: "", role: role || "friend", motivation: "", flaw: "", secret: "", look: ART() ? ART().randomLook(String(Date.now()) + cr.cast.length) : {} });
      },
      crSurpriseNpc() { return DE() ? DE().surpriseNpc(String(Date.now()) + Math.random()) : { name: "Ari", role: "stranger" }; },
      crAddSurprise() { const cr = this.w2.dl.cr; if (cr.cast.length < 4) cr.cast.push(this.crSurpriseNpc()); },
      crRemove(i) { this.w2.dl.cr.cast.splice(i, 1); },
      crBriefObj() {
        const cr = this.w2.dl.cr;
        const b = Object.assign({}, cr.brief, { reality: cr.reality || "fantasy" });
        if (b.text && !b.setting) b.setting = b.text.slice(0, 80);
        return b;
      },
      crBible() { return DE() ? DE().worldBible(this.crBriefObj()) : null; },
      crVisual() { return DE() ? DE().visualSystem(this.crBriefObj()) : null; },
      crAiCapable() {
        return Boolean(window.WI_DREAMLIFE_AI === true || (this.ai && this.ai.dreamlife)) && !(qp().get("qa") === "1");
      },
      crRequestGenerate() {
        const cost = DE().GENERATION_COST;
        this.w2.dl.play.confirm = { kind: "gen", title: this.w2t("cr_h") + ": " + ((this.crBible() || {}).title || ""), cost };
      },
      async crGenerate() {
        const cr = this.w2.dl.cr;
        if (cr.busy) return;
        cr.busy = true; cr.err = ""; cr.prog = 0;
        try {
          const st = this.w2.dl.st;
          const ch = DE().activeCharacter(st) || this.chDraft();
          const aiUrl = typeof AI_URL !== "undefined" ? AI_URL : "";
          const region = typeof REGION !== "undefined" ? REGION : "";
          const story = await DE().generateStory({
            brief: this.crBriefObj(), cast: cr.cast.filter((c) => c.name || c.surprise), protagonist: ch,
            aiUrl, region, aiCapable: this.crAiCapable(),
            onProgress: (i, n, mode) => { cr.prog = Math.round((i / n) * 100); cr.mode = mode; },
          });
          DE().saveCustomStory(st, story);
          cr.busy = false; cr.stage = 1;
          this.go("#/dreamlife/play/" + story.id);
        } catch (e) {
          cr.busy = false; cr.err = String((e && e.message) || e);
        }
      },

      // ---------- Story gameplay ----------
      dlStory() {
        const sid = this.route.run;
        return sid && DE() && this.w2.dl.st ? this.localizedStory(DE().getStory(this.w2.dl.st, sid)) : null;
      },
      dlRun() { const s = this.dlStory(); return s ? this.dlRunOf(s.id) : null; },
      dlPrepare() {
        const s = this.dlStory();
        const p = this.w2.dl.play;
        p.drawer = ""; p.confirm = null; p.toast = "";
        if (!s) return;
        const run = this.dlRunOf(s.id);
        p.prologue = !run;
        const ch = DE().activeCharacter(this.w2.dl.st);
        p.name = (ch && ch.name) || "Rin";
      },
      dlStart(fresh) {
        const s = this.dlStory();
        if (!s) return;
        const st = this.w2.dl.st;
        const ch = DE().activeCharacter(st) || this.chDraft();
        const run = DE().startRun(st, s, ch, { name: this.w2.dl.play.name || ch.name });
        const first = DE().beatsOf(s, run)[0];
        if (first) run.journal.push({ who: "", text: DE().fill(first.text, run), sceneId: run.sceneId, ts: Date.now() });
        DE().saveState(st);
        this.w2.dl.play.prologue = false;
        this.w2.dl.play.rev++;
        if (fresh && _s3d && _s3d.pulse) _s3d.pulse("twist");
      },
      dlScene() { const s = this.dlStory(), r = this.dlRun(); return s && r ? DE().sceneOf(s, r) : null; },
      dlBeat() { const s = this.dlStory(), r = this.dlRun(); return s && r ? DE().currentBeat(s, r) : null; },
      dlAtChoices() { const s = this.dlStory(), r = this.dlRun(); return !!(s && r && r.status === "playing" && DE().atChoices(s, r)); },
      dlChoices() { const s = this.dlStory(), r = this.dlRun(); return s && r ? DE().choicesOf(s, r) : []; },
      dlText(t) { return DE().fill(t, this.dlRun()); },
      dlNpc(id) { const s = this.dlStory(); return s ? (s.cast || []).find((c) => c.id === id) || null : null; },
      dlSpeaker() {
        const b = this.dlBeat(), r = this.dlRun();
        if (!b || !r) return { name: "", kind: "narrator" };
        if (b.who === "you") return { name: r.protagonist.name, kind: "you" };
        const npc = this.dlNpc(b.who);
        return npc ? { name: npc.name, kind: "npc", role: npc.role } : { name: "", kind: "narrator" };
      },
      dlActiveNpc() {
        const s = this.dlStory(), r = this.dlRun();
        if (!s || !r) return null;
        const beats = DE().beatsOf(s, r).slice(0, r.beatIdx + 1).reverse();
        const b = beats.find((x) => x.who !== "you" && x.who !== "narrator");
        return (b && this.dlNpc(b.who)) || (s.cast || [])[0] || null;
      },
      dlNpcExpr() { const b = this.dlBeat(), n = this.dlActiveNpc(); return b && n && b.who === n.id ? (b.expr || "neutral") : "neutral"; },
      dlYouExpr() {
        const b = this.dlBeat();
        if (!b) return "neutral";
        if (b.who === "you") return b.expr || "neutral";
        const map = { joy: "smile", blush: "smile", surprised: "surprised", melancholy: "melancholy", guarded: "guarded", determined: "determined" };
        return map[b.expr] || "neutral";
      },
      dlAdvance() {
        const s = this.dlStory(), r = this.dlRun();
        if (!s || !r || r.status !== "playing" || this.w2.dl.play.confirm) return;
        if (DE().advance(this.w2.dl.st, s, r)) { this.w2.dl.play.rev++; if (_s3d && _s3d.pulse) _s3d.pulse("beat"); }
      },
      dlSkip() {
        const s = this.dlStory(), r = this.dlRun();
        if (!s || !r) return;
        while (DE().advance(this.w2.dl.st, s, r)) { /* fast-forward to choices */ }
        this.w2.dl.play.rev++;
      },
      dlToggleAuto() {
        const p = this.w2.dl.play;
        p.auto = !p.auto;
        if (p._autoTm) { clearInterval(p._autoTm); p._autoTm = null; }
        if (p.auto) p._autoTm = setInterval(() => { if (this.dlAtChoices()) return; this.dlAdvance(); }, ({slow:3800,fast:1500})[localStorage.getItem("wi_v2_speed")] || 2600);
      },
      dlSave() {
        DE().saveState(this.w2.dl.st);
        this.w2.dl.play.toast = this.w2t("saved_toast");
        setTimeout(() => { this.w2.dl.play.toast = ""; }, 1600);
      },
      dlIsPaid(c) { const r = this.dlRun(); return !!(r && c.premium && r.purchases.indexOf(r.sceneId + ":" + c.idx) >= 0); },
      dlChoose(c) {
        const s = this.dlStory(), r = this.dlRun();
        if (!s || !r) return;
        if (c.premium && !this.dlIsPaid(c)) {
          this.w2.dl.play.confirm = { kind: "choice", choice: c, title: this.dlText(c.text), cost: c.cost };
          return;
        }
        DE().choose(this.w2.dl.st, s, r, c);
        this.w2.dl.play.rev++;
        const next = DE().sceneOf(s, r);
        if (_s3d && _s3d.pulse) _s3d.pulse(next && next.blindbox ? "twist" : "choice");
        if (window.WhatIfAudioV2 && window.WhatIfAudioV2.hoverChoice) window.WhatIfAudioV2.hoverChoice(c.idx || 0);
      },
      dlConfirm() {
        const cf = this.w2.dl.play.confirm;
        if (!cf) return;
        const w = this.w2.dl.wallet;
        if (!DE().canAfford(w, cf.cost)) return;
        if (cf.kind === "gen") {
          DE().debit(w, cf.cost, cf.title);
          this.w2.dl.play.confirm = null;
          this.crGenerate();
          return;
        }
        const s = this.dlStory(), r = this.dlRun();
        const res = DE().purchase(this.w2.dl.st, w, s, r, cf.choice);
        if (!res.ok) return;
        this.w2.dl.play.confirm = null;
        this.dlChoose(cf.choice);
      },
      dlCancel() { this.w2.dl.play.confirm = null; },
      cfCost() { const c = this.w2.dl.play.confirm; return c ? c.cost || 0 : 0; },
      cfTitle() { const c = this.w2.dl.play.confirm; return c ? c.title || "" : ""; },
      dlTopUp() { DE().sandboxTopUp(this.w2.dl.wallet, 25); this.w2.dl.play.rev++; },
      dlEnding() { const s = this.dlStory(), r = this.dlRun(); return s && r && r.status === "ended" ? (s.endings || []).find((e) => e.id === r.endingId) || null : null; },
      dlRel() {
        const s = this.dlStory(), r = this.dlRun();
        if (!s || !r) return [];
        return (s.cast || []).map((c) => Object.assign({ npc: c }, r.rel[c.id] || {}));
      },
      dlSecretKnown(rel) {
        const r = this.dlRun();
        return !!(r && (rel.secretKnown || r.status === "ended" || (rel.trust || 0) >= 30));
      },
      dlStatPct(v) { return Math.max(0, Math.min(100, Math.round(((v || 0) + 20) / 80 * 100))); },
      dlPct() { const s = this.dlStory(), r = this.dlRun(); return s && r ? DE().progressOf(s, r) : 0; },
      dlBg(s) {
        const st = this.dlStage(s || this.dlStory());
        const sky = st.sky || ["#BFE3FA", "#FFE7EE", "#FFF6E8"];
        const reg = REG();
        const img = reg && s ? reg.backgroundFor(s.genre) : "";
        return (img ? `url('${img}') center/cover no-repeat, ` : "") + `linear-gradient(180deg, ${sky[0]} 0%, ${sky[1]} 55%, ${sky[2]} 100%)`;
      },
      dlStageVars(s) {
        const g = this.dlGenre(s);
        return `--story-accent:${g.accent || "#F28E75"};--story-glow:${g.glow || "#FFE1D6"}`;
      },

      // ---------- Wallet / Store ----------
      walletBal() { return this.w2.dl.wallet ? this.w2.dl.wallet.balance : 0; },
      walletDaily() {
        if (DE() && DE().claimDaily(this.w2.dl.wallet)) this.w2.dl.play.rev++;
      },
      walletTopUp() { DE().sandboxTopUp(this.w2.dl.wallet, 25); this.w2.dl.play.rev++; },
      walletDailyAvail() { return !!(DE() && this.w2.dl.wallet && DE().dailyAvailable(this.w2.dl.wallet)); },
      fmtTs(ts) { try { return new Date(ts).toLocaleString(this.lang === "zh" ? "zh-CN" : this.lang); } catch (e) { return ""; } },
      dlMyRuns() {
        const st = this.w2.dl.st;
        if (!st || !DE()) return [];
        return Object.values(st.runs || {}).sort((a, b) => b.updatedAt - a.updatedAt).map((r) => ({ run: r, story: this.localizedStory(DE().getStory(st, r.storyId)) })).filter((x) => x.story);
      },
      dlAchievements() {
        const st = this.w2.dl.st;
        if (!st || !DE()) return [];
        return (st.achievements || []).map((a) => {
          const [sid, eid] = a.split(":");
          const s = this.localizedStory(DE().getStory(st, sid));
          const e = s && (s.endings || []).find((x) => x.id === eid);
          return s && e ? { key: a, story: s.title, ending: e.title, tone: e.tone } : null;
        }).filter(Boolean);
      },
    };
  }

  const baseApp = window.app;
  if (typeof baseApp !== "function") return;
  window.app = function () {
    const o = baseApp();
    const ext = worldsMixin();
    Object.defineProperties(o, Object.getOwnPropertyDescriptors(ext));
    const origParse = o.parse, origDispose = o.dispose3d, origInit = o.init;
    o.parse = async function (hashOverride) {
      if (this.w2Gate(hashOverride)) return;
      await origParse.call(this, hashOverride);
      this.w2AfterParse();
    };
    o.dispose3d = function () { origDispose.call(this); this.w2Dispose(); };
    o.init = async function () { this.w2Init(); return origInit.call(this); };
    return o;
  };
  window.WhatIfWorldsV2 = { TIMELINE_OF, DIMS, REALITIES, doorsBypass, DOORS_KEY };
})();
