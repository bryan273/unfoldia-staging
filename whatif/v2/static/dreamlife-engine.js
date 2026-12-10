/* What If? V2 - Dreamlife Engine (World 02).
 * Pure-ish state logic, no DOM. Persists to localStorage:
 *   wi_v2_dreamlife : { characters, activeCharId, runs, custom, achievements }
 *   wi_v2_wallet    : { balance, ledger[], lastDaily }   (Sandbox Preview Wallet, no real money)
 *
 * Ethics rules enforced here:
 *  - Free choices always exist in every choice set and always reach an ending.
 *  - Premium choices carry an exact coin cost; purchase() never runs without an explicit confirm by the UI.
 *  - NPC starting attitudes come from the authored cast, never auto-adoring.
 */
(function () {
  "use strict";

  const STATE_KEY = "wi_v2_dreamlife";
  const WALLET_KEY = "wi_v2_wallet";
  const STARTER_COINS = 120;
  const DAILY_COINS = 15;
  const TOPUP_COINS = 100;
  const GENERATION_COST = 5;
  const STATS = ["trust", "affection", "tension", "respect"];

  const D = () => window.DreamlifeData || { STORIES: [], GENRES: {}, ARCHETYPES: [] };
  const ART = () => window.DreamlifeArt;

  function now() { return Date.now(); }
  function clamp(v) { return Math.max(-100, Math.min(100, Math.round(v))); }
  function uid(prefix) { return (prefix || "id") + "_" + now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function today() { return new Date().toISOString().slice(0, 10); }
  function safeGet(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
  function hash(s) { return ART() ? ART().hash(s) : String(s).length; }
  function rng(seed) { return ART() ? ART().rng(seed) : Math.random; }

  // ---------- State ----------
  function loadState() {
    const s = safeGet(STATE_KEY) || {};
    const characters = Array.isArray(s.characters) ? s.characters : [];
    for (const story of D().STORIES) {
      if (story.legacyId && s.runs?.[story.legacyId] && !s.runs[story.id]) {
        s.runs[story.id] = s.runs[story.legacyId];
        s.runs[story.id].storyId = story.id;
        delete s.runs[story.legacyId];
      }
    }
    const protagonists = Object.values(s.runs || {}).map(run => run?.protagonist);
    for (const c of characters.concat(protagonists)) {
      if (!c || c.artVariantId) continue;
      const preset = D().ARCHETYPES.find(a => a.id === c.archetype);
      c.customLook = !preset || Object.entries(preset.look).some(([k, v]) => c.look?.[k] !== v);
      c.artVariantId = preset?.artVariantId || "protagonist_f";
      c.palette = preset?.palette || "base";
    }
    return {
      unlockedCgs: Array.isArray(s.unlockedCgs) ? s.unlockedCgs : [],
      unlockedWardrobes: Array.isArray(s.unlockedWardrobes) ? s.unlockedWardrobes : [],
      characters,
      activeCharId: s.activeCharId || "",
      runs: s.runs && typeof s.runs === "object" ? s.runs : {},
      custom: s.custom && typeof s.custom === "object" ? s.custom : {},
      achievements: Array.isArray(s.achievements) ? s.achievements : [],
    };
  }
  function saveState(st) { safeSet(STATE_KEY, st); }

  // ---------- Wallet (Sandbox Preview Wallet) ----------
  function walletKey() {
    const id = window.UnfoldiaAccountV2?.getCachedMe?.()?.user?.id;
    return id ? WALLET_KEY + "_" + id : WALLET_KEY;
  }
  function loadWallet() {
    const key = walletKey();
    let w = safeGet(key);
    if (!w && key !== WALLET_KEY) {
      const id = window.UnfoldiaAccountV2.getCachedMe().user.id, legacy = safeGet(WALLET_KEY);
      const account = safeGet("wi_v2_account_" + id);
      w = legacy?.owner === "wi_v2_account_" + id ? legacy : account?.wallet;
      if (!w && Number.isFinite(account?.balance)) w = {balance: account.balance, ledger: []};
      if (w) safeSet(key,w);
    }
    if (!w || typeof w.balance !== "number") {
      w = { balance: STARTER_COINS, ledger: [{ ts: now(), type: "starter", amount: STARTER_COINS, label: "Starter coins", balanceAfter: STARTER_COINS }], lastDaily: "" };
      safeSet(walletKey(), w);
    }
    if (!Array.isArray(w.ledger)) w.ledger = [];
    return w;
  }
  function saveWallet(w) { safeSet(walletKey(), w); }
  function credit(w, amount, type, label) {
    if (type === "daily") w.freeBalance = (w.freeBalance || 0) + amount;
    w.balance += amount;
    w.ledger.unshift({ ts: now(), type, amount, label, balanceAfter: w.balance });
    if (w.ledger.length > 80) w.ledger.length = 80;
    saveWallet(w);
    return w;
  }
  function canAfford(w, cost) { return (w.balance || 0) >= (cost || 0); }
  function debit(w, cost, label) {
    if (!canAfford(w, cost)) return false;
    w.freeBalance = Math.max(0, (w.freeBalance || 0) - cost);
    w.balance -= cost;
    w.ledger.unshift({ ts: now(), type: "spend", amount: -cost, label, balanceAfter: w.balance });
    if (w.ledger.length > 80) w.ledger.length = 80;
    saveWallet(w);
    return true;
  }
  function dailyAvailable(w) { return w.lastDaily !== today(); }
  function claimDaily(w) {
    if (!dailyAvailable(w)) return false;
    w.lastDaily = today();
    credit(w, DAILY_COINS, "daily", "Daily sandbox bonus");
    return true;
  }
  function sandboxTopUp(w, amount = TOPUP_COINS) { return credit(w, amount, "topup", "Sandbox top-up (free preview)"); }

  // ---------- Characters ----------
  function newCharacter(seedLook) {
    const look = ART() ? ART().normalizeLook(seedLook || {}) : (seedLook || {});
    return {
      id: uid("ch"), name: "Rin", pronouns: "they/them", archetype: "dreamer",
      artVariantId: "protagonist_f", palette: "base", look, personality: "Hopeful, imaginative, easily moved", voice: "Soft and bright", createdAt: now(),
    };
  }
  function upsertCharacter(st, ch) {
    const i = st.characters.findIndex((c) => c.id === ch.id);
    const copy = JSON.parse(JSON.stringify(ch));
    if (i >= 0) st.characters[i] = copy; else st.characters.unshift(copy);
    if (st.characters.length > 24) st.characters.length = 24;
    st.activeCharId = copy.id;
    saveState(st);
    return copy;
  }
  function activeCharacter(st) {
    return st.characters.find((c) => c.id === st.activeCharId) || st.characters[0] || null;
  }

  // ---------- Stories ----------
  function allStories(st) {
    return D().STORIES.concat(Object.values((st && st.custom) || {}).filter(s => !Array.isArray(s.chapters)));
  }
  function getStory(st, id) { return allStories(st).find((s) => s.id === id || s.legacyId === id) || null; }
  function genreOf(story) { return (D().GENRES[story && story.genre]) || D().GENRES.fantasy || {}; }

  function stageOf(rel) {
    if (!rel) return "stranger";
    const a = rel.affection || 0, t = rel.trust || 0, x = rel.tension || 0, r = rel.respect || 0;
    if (a >= 40 && t >= 30) return "partner";
    if (x >= 34 && r >= 18 && x > a) return "rival";
    if (a >= 24) return "crush";
    if (t >= 22) return "friend";
    if (t >= 10 || a >= 10 || r >= 16) return "acquaintance";
    return "stranger";
  }

  function startRun(st, story, character, opts) {
    opts = opts || {};
    const rel = {};
    (story.cast || []).forEach((c) => {
      const base = Object.assign({ trust: 0, affection: 0, tension: 0, respect: 0 }, c.rel || {});
      rel[c.id] = Object.assign({}, base, { stage: stageOf(base), memory: [], agendaKnown: false, secretKnown: false });
    });
    const ch = character || activeCharacter(st) || newCharacter();
    const run = {
      id: uid("run"), storyId: story.id, sceneId: story.start, beatIdx: 0, chapter: 1,
      protagonist: { id: ch.id, name: (opts.name || ch.name || "Rin").slice(0, 24), pronouns: ch.pronouns, look: Object.assign({}, ch.look), artVariantId: ch.artVariantId, palette: ch.palette, customLook: ch.customLook, archetype: ch.archetype },
      checkpoints: [], rel, flags: [], clues: [], journal: [], purchases: [], twist: null, status: "playing", endingId: "",
      seed: opts.seed || uid("seed"), startedAt: now(), updatedAt: now(),
    };
    st.runs[story.id] = run;
    saveState(st);
    return run;
  }

  function fill(text, run) {
    return String(text || "").replace(/\{name\}/g, (run && run.protagonist && run.protagonist.name) || "you");
  }

  function sceneOf(story, run) { return (story.scenes || {})[run.sceneId] || null; }

  function beatsOf(story, run) {
    const sc = sceneOf(story, run);
    if (!sc) return [];
    if (sc.blindbox) {
      const tw = (sc.twists || []).find((t) => t.id === run.twist) || null;
      return tw ? [{ who: "narrator", text: "Blind Box: " + tw.label + "." }].concat(tw.beats || []) : [];
    }
    return sc.beats || [];
  }

  function currentBeat(story, run) {
    const b = beatsOf(story, run);
    return b[Math.min(run.beatIdx, b.length - 1)] || null;
  }

  function atChoices(story, run) {
    const b = beatsOf(story, run);
    return run.beatIdx >= b.length - 1;
  }

  function choicesOf(story, run) {
    const sc = sceneOf(story, run);
    if (!sc) return [];
    if (sc.blindbox) return [{ text: "Continue", to: sc.then, free: true, continueOnly: true }];
    return (sc.choices || []).map((c, i) => Object.assign({ idx: i }, c));
  }

  function logBeat(run, story, beat) {
    if (!beat) return;
    const npc = (story.cast || []).find((c) => c.id === beat.who);
    run.journal.push({ who: beat.who === "you" ? run.protagonist.name : (npc ? npc.name : ""), text: fill(beat.text, run), sceneId: run.sceneId, ts: now() });
    if (run.journal.length > 200) run.journal.shift();
  }

  function advance(st, story, run) {
    const b = beatsOf(story, run);
    if (run.beatIdx < b.length - 1) {
      run.beatIdx += 1;
      logBeat(run, story, b[run.beatIdx]);
      run.updatedAt = now();
      saveState(st);
      return true;
    }
    return false;
  }

  function applyFx(story, run, fx) {
    Object.keys(fx || {}).forEach((npcId) => {
      const r = run.rel[npcId];
      if (!r) return;
      STATS.forEach((k) => { if (fx[npcId][k]) r[k] = clamp((r[k] || 0) + fx[npcId][k]); });
      r.stage = stageOf(r);
    });
  }

  function rollTwist(story, run, sc) {
    const twists = sc.twists || [];
    if (!twists.length) return null;
    const r = rng(run.seed + "|" + story.id + "|" + run.sceneId)();
    return twists[Math.floor(r * twists.length) % twists.length];
  }

  function enterScene(st, story, run, sceneId) {
    run.sceneId = sceneId;
    run.beatIdx = 0;
    const sc = sceneOf(story, run);
    if (!sc) return;
    if (sc.premiumScene && (sc.unlocksCg || sc.revealsSecret)) {
      const id = sc.unlocksCg || "cg_" + (story.custom ? ({school:"sakura_rooftop", romance:"twilight_florist", fantasy:"floating_ruins", scifi:"sky_harbor", historical:"jade_pavilion", lifestyle:"cliffside_summer"}[story.genre] || "sakura_rooftop") : story.id);
      if (!st.unlockedCgs.includes(id)) st.unlockedCgs.push(id);
      if (run.rel[sc.revealsSecret]) run.rel[sc.revealsSecret].secretKnown = true;
    }
    if (sc.ending) {
      const end = resolveEnding(story, run);
      run.status = "ended";
      run.endingId = end ? end.id : "";
      run.journal.push({ who: "", text: "Ending: " + (end ? end.title : ""), sceneId, ts: now() });
      if (end && st.achievements.indexOf(story.id + ":" + end.id) < 0) st.achievements.push(story.id + ":" + end.id);
      return;
    }
    run.chapter = sc.chapter || run.chapter;
    if (sc.blindbox) {
      const tw = rollTwist(story, run, sc);
      run.twist = tw ? tw.id : null;
      if (tw) {
        applyFx(story, run, tw.fx);
        if (tw.clue && run.clues.indexOf(tw.clue) < 0) run.clues.push(tw.clue);
      }
    }
    const b = beatsOf(story, run);
    logBeat(run, story, b[0]);
  }

  /** Apply a choice. Premium choices must already be paid (UI confirm sheet). */
  function choose(st, story, run, choice) {
    if (!choice || run.status !== "playing") return false;
    if (choice.premium && run.purchases.indexOf(run.sceneId + ":" + choice.idx) < 0) return false;
    run.checkpoints ||= [];
    run.checkpoints.push(JSON.parse(JSON.stringify({
      sceneId: run.sceneId, chapter: run.chapter, title: sceneOf(story, run).title,
      rel: run.rel, flags: run.flags, clues: run.clues, beatIdx: run.beatIdx,
      twist: run.twist, journalLength: run.journal.length
    })));
    if (run.checkpoints.length > 20) run.checkpoints.shift();
    applyFx(story, run, choice.fx);
    if (choice.flag && run.flags.indexOf(choice.flag) < 0) run.flags.push(choice.flag);
    if (choice.clue && run.clues.indexOf(choice.clue) < 0) run.clues.push(choice.clue);
    if (choice.memory) {
      Object.keys(choice.fx || {}).forEach((npcId) => { if (run.rel[npcId]) run.rel[npcId].memory.push(choice.memory); });
      if (!choice.fx) Object.values(run.rel).forEach((r) => r.memory.push(choice.memory));
    }
    if (!choice.continueOnly) run.journal.push({ who: run.protagonist.name, text: "> " + fill(choice.text, run), sceneId: run.sceneId, ts: now(), choice: true });
    enterScene(st, story, run, choice.to);
    run.updatedAt = now();
    saveState(st);
    return true;
  }

  /** Purchase a premium choice: debit wallet, record purchase. Returns {ok, reason}. */
  function purchase(st, wallet, story, run, choice) {
    const key = run.sceneId + ":" + choice.idx;
    if (run.purchases.indexOf(key) >= 0) return { ok: true };
    if (!canAfford(wallet, choice.cost)) return { ok: false, reason: "insufficient" };
    debit(wallet, choice.cost, story.title + ": " + choice.text);
    run.purchases.push(key);
    saveState(st);
    return { ok: true };
  }

  function resolveEnding(story, run) {
    const ends = story.endings || [];
    for (const e of ends) {
      const w = e.when;
      if (!w) continue;
      if (w.flag && run.flags.indexOf(w.flag) >= 0) return e;
      if (w.npc && run.rel[w.npc] && (run.rel[w.npc][w.stat] || 0) >= (w.min || 0)) return e;
    }
    return ends.find((e) => !e.when) || ends[ends.length - 1] || null;
  }

  function progressOf(story, run) {
    if (!run) return 0;
    if (run.status === "ended") return 100;
    return Math.min(95, Math.round(((run.chapter - 1) / Math.max(1, story.chapters || 4)) * 100 + 8));
  }

  // ---------- Create My Dreamlife: world bible + 7-point visual system ----------
  const REALITY_TO_GENRE = { realistic: "lifestyle", fantasy: "fantasy", lifestyle: "lifestyle", romance: "romance", youth: "school", historical: "historical", scifi: "scifi", scratch: "fantasy" };

  const MOOD_LIGHT = {
    hopeful: "Bright morning key light, soft bounce, clear skies.",
    tender: "Golden-hour rim light, warm bokeh, gentle bloom.",
    mysterious: "Low sun through haze, glowing practicals, deep but colorful shadows.",
    adventurous: "High sun with crisp shadows, wind-blown particles, dynamic sky.",
    bittersweet: "Late-afternoon amber light fading to lilac dusk.",
  };

  function worldBible(brief) {
    const g = D().GENRES[REALITY_TO_GENRE[brief.reality] || brief.genre || "fantasy"] || D().GENRES.fantasy;
    const setting = (brief.setting || "").trim() || "a place between waking and dreaming";
    const role = (brief.role || "").trim() || "a newcomer with something to prove";
    const conflict = (brief.conflict || "").trim() || "a choice between belonging and freedom";
    return {
      title: (brief.title || "").trim() || titleFrom(brief, g.key),
      genre: g.key,
      logline: `You are ${role} in ${setting}, caught in ${conflict}.`,
      setting, role, conflict,
      mood: brief.mood || "hopeful",
      intensity: brief.intensity || "twists",
      ending: brief.ending || "earned",
      rules: [
        "Choices change relationships, not just the next line.",
        "NPCs keep their own goals and secrets; nobody adores the protagonist by default.",
        "Free choices always reach a complete ending.",
        "All events are imaginative fiction (Hypothetical Scenario).",
      ],
    };
  }

  function titleFrom(brief, genre) {
    const r = rng(JSON.stringify(brief) + genre);
    const A = { school: ["Spring", "Rooftop", "After School", "Festival"], romance: ["Twilight", "Letters", "Rosewater", "Second Spring"], historical: ["Jade", "Lantern", "Silk", "Crimson"], fantasy: ["Starfall", "Ring", "Crystal", "Aether"], scifi: ["Signal", "Orbit", "Neon Tide", "Parallel"], lifestyle: ["Summer", "Glass", "Coastline", "Golden"] }[genre] || ["Dream"];
    const B = ["Promise", "Hours", "Accord", "Horizon", "Garden", "Harbor", "Season", "Door"];
    return "The " + A[Math.floor(r() * A.length)] + " " + B[Math.floor(r() * B.length)];
  }

  function visualSystem(brief) {
    const gk = REALITY_TO_GENRE[brief.reality] || brief.genre || "fantasy";
    const g = D().GENRES[gk] || D().GENRES.fantasy;
    const mood = brief.mood || "hopeful";
    const setting = (brief.setting || "").trim();
    return {
      genre: g.key,
      palette: g.palette.slice(0, 6),
      points: [
        { key: "palette", value: g.visual.palette },
        { key: "environment", value: setting ? `${g.visual.environment} Adapted to: ${setting}.` : g.visual.environment },
        { key: "characters", value: g.visual.characters },
        { key: "lighting", value: `${g.visual.lighting} ${MOOD_LIGHT[mood] || ""}`.trim() },
        { key: "materials", value: g.visual.materials },
        { key: "camera", value: g.visual.camera },
        { key: "effects", value: g.visual.effects },
      ],
      stage: g.stage,
    };
  }

  // ---------- Sandbox AI Story Generator (deterministic, offline, clearly labelled) ----------
  const NPC_ROLE_ATTITUDE = {
    love: { trust: 6, affection: 10, tension: 10, respect: 8 },
    rival: { trust: 2, affection: 2, tension: 26, respect: 14 },
    friend: { trust: 26, affection: 14, tension: 6, respect: 12 },
    mentor: { trust: 14, affection: 4, tension: 8, respect: 24 },
    stranger: { trust: 0, affection: 8, tension: 16, respect: 6 },
  };
  const NPC_NAMES = ["Haru", "Lina", "Soren", "Mei", "Theo", "Yuna", "Cass", "Ivo", "Noor", "Kian", "Ari", "Lio"];

  function surpriseNpc(seed) {
    const r = rng(seed);
    const roles = Object.keys(NPC_ROLE_ATTITUDE);
    const role = roles[Math.floor(r() * roles.length)];
    return {
      name: NPC_NAMES[Math.floor(r() * NPC_NAMES.length)], role,
      motivation: ["protect a sibling", "win back a lost title", "pay an old debt", "find a missing map", "keep a promise to a mentor"][Math.floor(r() * 5)],
      flaw: ["proud", "secretive", "impulsive", "too loyal", "afraid of being ordinary"][Math.floor(r() * 5)],
      secret: ["knows how this story ends", "was here before you", "is working for the other side", "wrote the letter that brought you here"][Math.floor(r() * 4)],
      look: ART() ? ART().randomLook(seed + "look") : {},
      surprise: true,
    };
  }

  function sandboxStory(brief, cast, protagonist) {
    const bible = worldBible(brief);
    const vs = visualSystem(brief);
    const seed = "sbx|" + JSON.stringify(brief) + "|" + (cast || []).map((c) => c.name).join(",");
    const r = rng(seed);
    const npcs = (cast && cast.length ? cast : [surpriseNpc(seed + "a"), surpriseNpc(seed + "b")]).slice(0, 4).map((c, i) => ({
      id: "npc" + i, name: c.name || NPC_NAMES[i], role: c.role || "stranger", archetype: c.role || "stranger",
      look: c.look || (ART() ? ART().randomLook(seed + i) : {}),
      agenda: c.motivation ? `Wants to ${c.motivation}.` : "Has a goal of their own.",
      secret: c.secret ? `Secretly ${c.secret}.` : "Hides something important.",
      flaw: c.flaw || "stubborn",
      rel: Object.assign({}, NPC_ROLE_ATTITUDE[c.role] || NPC_ROLE_ATTITUDE.stranger),
    }));
    const a = npcs[0], b = npcs[1] || npcs[0];
    const twistsByIntensity = {
      gentle: [{ id: "gift", label: "An unexpected kindness", beats: [{ who: "narrator", text: `Someone in ${bible.setting} leaves a small gift and a note: keep going.` }], fx: { [a.id]: { trust: 6 } } }],
      twists: [
        { id: "secret", label: `${a.name}'s secret`, beats: [{ who: a.id, expr: "guarded", text: `${a.secret} I was going to tell you. Eventually.` }], fx: { [a.id]: { tension: 8, trust: 4 } }, clue: a.secret },
        { id: "turn", label: "The tables turn", beats: [{ who: b.id, expr: "surprised", text: `It was never about ${bible.conflict}. It was about who gets to decide.` }], fx: { [b.id]: { respect: 8 } } },
      ],
      anything: [
        { id: "swap", label: "The world flips", beats: [{ who: "narrator", text: `Overnight ${bible.setting} rearranges itself. Doors open onto different rooms. Only you remember yesterday.` }], fx: { [a.id]: { tension: 6 }, [b.id]: { tension: 6 } } },
        { id: "ally", label: "An enemy becomes an ally", beats: [{ who: b.id, expr: "determined", text: "I was against you from the start. Now I need you more than I want to admit." }], fx: { [b.id]: { trust: 10, tension: -6 } } },
        { id: "secret", label: `${a.name}'s secret`, beats: [{ who: a.id, expr: "melancholy", text: `${a.secret}` }], fx: { [a.id]: { trust: 6 } }, clue: a.secret },
      ],
    };
    const twists = twistsByIntensity[bible.intensity] || twistsByIntensity.twists;
    const pick = (arr) => arr[Math.floor(r() * arr.length) % arr.length];
    const opener = pick(["The first thing you notice is the light.", "Nobody here expected you, and it shows.", "You arrive with one bag and too many questions.", "It starts, as these things do, with a door left open."]);
    const id = "custom_" + hash(seed).toString(36);
    const story = {
      id, custom: true, sandbox: true, genre: vs.genre, chapters: 6, minutes: 18,
      title: bible.title, tagline: bible.logline, premise: bible.logline,
      bible, visualSystem: vs, cast: npcs, start: "s1",
      scenes: {
        s1: { chapter: 1, title: "Arrival", setting: bible.setting,
          beats: [
            { who: "narrator", text: `${opener} ${bible.setting.charAt(0).toUpperCase() + bible.setting.slice(1)} feels like a place that remembers everyone who leaves.` },
            { who: a.id, expr: "guarded", text: `You are the new one. ${a.agenda.replace("Wants to", "I need to")} Do not get in my way, {name}.` },
          ],
          choices: [
            { text: `Ask ${a.name} what they need`, to: "s2", fx: { [a.id]: { trust: 6, respect: 4 } } },
            { text: "Hold your ground", to: "s2", fx: { [a.id]: { respect: 8, tension: 6 } } },
            { text: "Make a joke to break the tension", to: "s2", fx: { [a.id]: { affection: 6 } } },
          ] },
        s2: { chapter: 2, title: "Crossroads", setting: bible.setting,
          beats: [
            { who: b.id, expr: "smile", text: `So you met ${a.name}. Careful. Around here, everyone is part of ${bible.conflict}.` },
            { who: "you", expr: "determined", text: "Then I would rather choose my side than have it chosen for me." },
          ],
          choices: [
            { text: `Side with ${a.name}`, to: "bb", fx: { [a.id]: { trust: 8 }, [b.id]: { tension: 6 } }, flag: "side_a" },
            { text: `Side with ${b.name}`, to: "bb", fx: { [b.id]: { trust: 8 }, [a.id]: { tension: 6 } }, flag: "side_b" },
            { text: "Look for a third way", to: "bb", fx: { [a.id]: { respect: 6 }, [b.id]: { respect: 6 } }, flag: "third" },
            { text: `Premium scene: a quiet moment with ${a.name}`, to: "p1", cost: 3, premium: true, fx: { [a.id]: { affection: 10, trust: 6 } } },
          ] },
        p1: { chapter: 2, title: `Private Scene: ${a.name}`, setting: bible.setting, premiumScene: true,
          beats: [{ who: a.id, expr: "blush", text: `Nobody asks me how I am. You did. That is... unexpected.` }],
          choices: [{ text: "Stay a little longer", to: "bb", memory: `You stayed with ${a.name} when nobody else did.` }] },
        bb: { chapter: 3, title: "Blind Box", setting: bible.setting, blindbox: true, twists, then: "s4" },
        s4: { chapter: 4, title: "The Choice", setting: bible.setting,
          beats: [{ who: "narrator", text: `Everything in ${bible.setting} narrows to one moment, and it is yours.` }],
          choices: [
            { text: "Choose the people over the prize", to: "end", fx: { [a.id]: { trust: 8 }, [b.id]: { trust: 8 } }, flag: "people" },
            { text: "Choose your own freedom", to: "end", fx: { [a.id]: { respect: 6 } }, flag: "freedom" },
            { text: "Premium expression: a grand gesture everyone remembers", to: "end", cost: 3, premium: true, fx: { [a.id]: { affection: 12 }, [b.id]: { respect: 10 } }, flag: "grand" },
          ] },
        end: { ending: true },
      },
      endings: [
        { id: "together", title: "Found Family", tone: "warm", when: { flag: "people" }, text: `The conflict does not vanish, but you no longer face it alone. ${a.name} and ${b.name} argue about who gets to thank you first.` },
        { id: "heart", title: "Closer Than Before", tone: "romantic", when: { npc: a.id, stat: "affection", min: 24 }, text: `${a.name} finds you at the edge of ${bible.setting} and, for once, says exactly what they mean.` },
        { id: "free", title: "Your Own Horizon", tone: "bittersweet", text: `You leave ${bible.setting} lighter than you arrived. Some doors close. The right ones stay open.` },
      ],
      generatedBy: "sandbox",
      createdAt: now(),
      protagonistId: protagonist && protagonist.id,
    };
    const episodes = [
      ["The unopened letter", "A folded letter catches beneath the door.", "I recognize that handwriting.", "Somebody meant us to find it.", "The envelope bears yesterday's date.", "Open it here. I want a witness.", "Inside is a map with one unmarked street."],
      ["A line on the map", "Rain has blurred the last turn.", "This street used to have a different name.", "What did people call it?", "A shopkeeper draws a little bird in the margin.", "Follow the bird. The old signs still have it.", "At the corner, a brass bird swings above a shutter."],
      ["After closing", "A chair holds the shutter open.", "Someone left in a hurry.", "Or wanted to come back.", "A ledger lies open beside two cold cups.", "Look at the dates before you blame anyone.", "One entry is dated tomorrow."],
      ["Tomorrow's debt", "The page names a debt nobody remembers.", "That signature is mine.", "Do you remember signing?", "A thumbprint smears the wet ink.", "I remember what I wanted to protect.", "Outside, a bicycle bell rings twice."],
      ["The messenger", "A cyclist waits under the awning.", "They sent me for the ledger.", "Who sent you?", "The cyclist unfolds a photograph of the shop.", "Look in the window. See who is missing?", "A familiar face is cut out of the print."],
      ["Negative space", "Light shines through the missing face.", "Someone wanted to be forgotten.", "Maybe someone needed to disappear.", "The cyclist slides a key across the counter.", "You can still ask them yourself.", "Across the street a lamp switches on."],
      ["A light upstairs", "The key fits a narrow blue door.", "I thought this room was empty.", "Listen. Someone is upstairs.", "A floorboard creaks above the landing.", "Come up, but leave the ledger there.", "You set the book down and climb."],
      ["An open window", "The window looks out over the whole street.", "I kept the duplicates. Every single page.", "Then everyone can see what happened.", "A stack of carbon copies flutters in the breeze.", "What happens after that is up to you.", "You carry the pages back into the light."]
    ];
    story.scenes.bb.then = "extra0";
    episodes.forEach(([title,...lines], i) => {
      story.scenes["extra"+i] = {title, chapter: 3 + Math.floor(i/3), setting:bible.setting,
        beats:lines.map((text,j) => ({text,who:["narrator",a.id,"you","narrator",b.id,"narrator"][j]})),
        choices:[{text:"Share what you noticed",fx:{[a.id]:{trust:2}},to:i===7?"s4":"extra"+(i+1)},
          {text:"Keep the detail to yourself",fx:{[a.id]:{tension:2}},to:i===7?"s4":"extra"+(i+1)}]};
    });
    story.scenes.s4.chapter = 6;
    story.scenes.p1.revealsSecret = a.id;
    const addDialogue = (scene, lines) => {
      for (const [who, text] of lines) scene.beats.push({who, text});
    };
    addDialogue(story.scenes.s1, [
      ["narrator", "A bell rings inside the empty shop."], [a.id, "That bell should be disconnected."],
      ["you", "Then someone wants us to hear it."], ["narrator", "A shadow moves behind the frosted glass."]
    ]);
    addDialogue(story.scenes.s2, [
      [b.id, "The last person who tried that left town."], ["you", "Did they leave anything behind?"],
      ["narrator", "Two people reach for the same envelope."], [a.id, "Decide whose hand you trust."]
    ]);
    addDialogue(story.scenes.s4, [
      [b.id, "If we publish these, everyone will know."], [a.id, "Including the people who signed in confidence."],
      ["you", "We could give them back their own pages."], ["narrator", "A breeze lifts a loose corner of the stack."],
      [b.id, "The courier is downstairs. Decide what goes in the bag."]
    ]);
    addDialogue(story.scenes.p1, [
      ["narrator", "Behind the shop a little lamp glows over a workbench."], [a.id, "I wrote the first entry here."],
      ["you", "Before anyone asked you to?"], [a.id, "Before I understood who might read it."],
      ["narrator", "A scrap of carbon paper still clings to the wood."], [a.id, a.secret],
      ["you", "Do you want me to keep that to myself?"], [a.id, "For tonight. Tomorrow, ask me again."],
      ["narrator", "For a moment neither of you reaches to put out the lamp."]
    ]);
    for (const twist of twists) addDialogue(twist, [
      ["you", "When did you know?"], [a.id, "Just before the bell."],
      ["narrator", "Across the square a shutter rattles closed."], [b.id, "We should go before the rain."]
    ]);
    return story;
  }

  /** Continuity validation for AI or sandbox chapters. Returns list of problems. */
  function validateStory(story) {
    const problems = [];
    if (!story || !story.scenes || !story.scenes[story.start]) problems.push("missing start scene");
    const castIds = new Set((story.cast || []).map((c) => c.id).concat(["you", "narrator"]));
    Object.entries(story.scenes || {}).forEach(([sid, sc]) => {
      if (sc.ending) return;
      (sc.beats || []).forEach((b) => { if (!castIds.has(b.who)) problems.push(`${sid}: unknown speaker ${b.who}`); });
      const next = sc.blindbox ? [sc.then] : (sc.choices || []).map((c) => c.to);
      next.forEach((to) => { if (!story.scenes[to]) problems.push(`${sid}: dangling link ${to}`); });
      if (!sc.blindbox && sc.choices && sc.choices.length && !sc.choices.some((c) => !c.premium)) problems.push(`${sid}: no free choice`);
    });
    if (!story.endings || story.endings.length < 2) problems.push("needs 2+ endings");
    return problems;
  }

  /**
   * Sequential per-chapter generation through AI_URL when the backend advertises the
   * `dreamlife` capability. Any failure (network, quota, invalid JSON, continuity) falls back to
   * the deterministic Sandbox generator for that chapter, so a custom Dreamlife is always playable.
   */
  async function generateStory(opts) {
    const { brief, cast, protagonist, aiUrl, region, aiCapable, onProgress } = opts;
    const base = sandboxStory(brief, cast, protagonist);
    if (!aiCapable || !aiUrl || typeof fetch !== "function") {
      if (onProgress) onProgress(4, 4, "sandbox");
      return base;
    }
    let aiChapters = 0;
    const chapterScenes = ["s1", "s2", "s4"];
    for (let i = 0; i < chapterScenes.length; i++) {
      if (onProgress) onProgress(i + 1, chapterScenes.length + 1, "ai");
      try {
        const ctrl = new AbortController();
        const tm = setTimeout(() => ctrl.abort(), 20000);
        const r = await fetch(`${aiUrl}/dreamlife_chapter?${region || ""}`, {
          method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal,
          body: JSON.stringify({ bible: base.bible, visual: base.visualSystem, cast: base.cast.map((c) => ({ id: c.id, name: c.name, role: c.role, agenda: c.agenda, secret: c.secret, flaw: c.flaw })), sceneId: chapterScenes[i], chapter: i + 1, scaffold: base.scenes[chapterScenes[i]] }),
        });
        clearTimeout(tm);
        const j = await r.json().catch(() => ({}));
        const sc = j && j.data && j.data.scene;
        if (r.ok && sc && Array.isArray(sc.beats) && sc.beats.length) {
          const merged = Object.assign({}, base.scenes[chapterScenes[i]], { beats: sc.beats.slice(0, 6).map((b) => ({ who: b.who, expr: b.expr, text: String(b.text || "").slice(0, 400) })) });
          const trial = Object.assign({}, base, { scenes: Object.assign({}, base.scenes, { [chapterScenes[i]]: merged }) });
          if (!validateStory(trial).length) { base.scenes[chapterScenes[i]] = merged; aiChapters++; }
        }
      } catch (e) { /* fall back to sandbox chapter */ }
    }
    base.generatedBy = aiChapters ? "ai" : "sandbox";
    if (onProgress) onProgress(4, 4, base.generatedBy);
    return base;
  }

  function saveCustomStory(st, story) {
    st.custom[story.id] = story;
    const ids = Object.keys(st.custom);
    if (ids.length > 12) delete st.custom[ids[0]];
    saveState(st);
  }

  function blindBoxPick(st, seed) {
    const list = D().STORIES;
    const r = rng(seed || String(now()));
    return list[Math.floor(r() * list.length) % list.length];
  }

  window.DreamlifeEngine = {
    STATE_KEY, WALLET_KEY, STARTER_COINS, DAILY_COINS, TOPUP_COINS, GENERATION_COST, STATS,
    loadState, saveState, loadWallet, saveWallet, credit, debit, canAfford, dailyAvailable, claimDaily, sandboxTopUp,
    newCharacter, upsertCharacter, activeCharacter,
    allStories, getStory, genreOf, stageOf, startRun, fill, sceneOf, beatsOf, currentBeat, atChoices, choicesOf,
    advance, choose, purchase, resolveEnding, progressOf,
    worldBible, visualSystem, sandboxStory, validateStory, generateStory, saveCustomStory, surpriseNpc, blindBoxPick,
  };
})();

(() => {
  const PRODUCT_CONFIG = { dailyFreeChapters: 3 };
  function key() {
    const me = window.UnfoldiaAccountV2?.getCachedMe?.();
    return "wi_v2_episodes_" + (me?.id || me?.user?.id || "guest");
  }
  function preview() {
    return typeof location !== "undefined" && location.hash.startsWith("#/dreamlife/preview/");
  }
  function storage() { return preview() ? sessionStorage : localStorage; }
  function load() {
    return JSON.parse(
      storage().getItem(key()) ||
        '{"runs":{},"unlocks":{},"unlockedChaptersToday":{}}',
    );
  }
  function save(s) {
    storage().setItem(key(), JSON.stringify(s));
  }
  function quota(state, date = new Date()) {
    const localDateString = [
      date.getFullYear(),
      date.getMonth() + 1,
      date.getDate(),
    ].join("-");
    const midnight = new Date(date);
    midnight.setHours(24, 0, 0, 0);
    return {
      localDateString,
      remaining: Math.max(
        0,
        PRODUCT_CONFIG.dailyFreeChapters -
          (state.unlockedChaptersToday[localDateString] || []).length,
      ),
      resetMs: midnight - date,
    };
  }
  function start(story, chapterId, portrait, name, prefs, date = new Date()) {
    const state = load(),
      id = story.id + ":" + chapterId,
      c = story.chapters.find((c) => c.chapterId === chapterId);
    if (!c || !story.portraitOptions.some((p) => p.id === portrait))
      throw Error("Choose an available chapter and portrait.");
    const old = state.runs[story.id];
    if (old?.chapterId === chapterId && !old.complete) return old;
    const chapterIndex = story.chapters.indexOf(c);
    if (
      chapterIndex > 0 && !preview() &&
      !state.unlocks[id] &&
      !(
        old?.complete &&
        old.chapterId === story.chapters[chapterIndex - 1].chapterId
      )
    )
      throw Error("Finish the previous chapter first.");
    const continuing =
      chapterIndex > 0 &&
      old?.complete &&
      old.chapterId === story.chapters[chapterIndex - 1].chapterId;
    const q = quota(state, date);
    if (!state.unlocks[id] && !preview()) {
      if (!q.remaining)
        throw Error(
          "Daily allowance used. Resume an unlocked chapter or return after midnight.",
        );
      (state.unlockedChaptersToday[q.localDateString] ||= []).push(id);
      state.unlocks[id] = true;
    }
    const run = {
      storyId: story.id,
      chapterId,
      sceneId: c.startSceneId,
      beatIdx: 0,
      portrait,
      name: name.trim().slice(0, 24) || story.defaultName,
      prefs,
      flags: {},
      characterState: {},
      inventory: [],
      knowledge: [],
      endingEligibility: [],
      log: [],
      complete: false,
    };
    if (continuing) {
      for (const k of [
        "name",
        "portrait",
        "prefs",
        "inventory",
        "knowledge",
        "decisions",
        "flags",
        "characterState",
        "endingEligibility",
        "outfit",
      ])
        if (k in old) run[k] = old[k];
    }
    state.runs[story.id] = run;
    save(state);
    return run;
  }
  function scene(story, r) {
    return story.chapters
      .find((c) => c.chapterId === r.chapterId)
      .scenes.find((x) => x.sceneId === r.sceneId);
  }
  function beatText(s, r) {
    const x = scene(s, r),
      n = s.cast.find((c) => c.id === x.speaker);
    let text = x.beats[r.beatIdx];
    if (s.storyBible) return text;
    if (
      n &&
      n.id === s.cast[1]?.id &&
      window.DreamlifeSchemas.activeRouteType(n, r.prefs) === "romance"
    )
      text += " When this is over, I would like to see you again.";
    if (n && r.flags.testify && r.characterState[n.id]?.trust)
      text += " I remember who stood beside me.";
    if (
      n &&
      window.DreamlifeSchemas.activeRouteType(n, r.prefs) === "romance" &&
      r.flags.testify
    )
      text += " Take my hand?";
    return text;
  }
  function apply(story, action, value) {
    const state = load(),
      r = state.runs[story.id],
      x = scene(story, r);
    if (r.complete) return;
    if (action === "inspect" && x.clue) {
      if (!r.inventory.includes(x.clue)) {
        r.inventory.push(x.clue);
        r.knowledge.push(x.beats[0]);
        r.log.push(x.clue);
      }
    } else if (action === "choose") {
      const choice = x.choices?.find((c) => c.id === value);
      if (!choice) throw Error("Unavailable choice");
      for (const flag of choice.effects?.flags || []) r.flags[flag] = true;
      for (const [npc, deltas] of Object.entries(
        choice.effects?.relationships || {},
      )) {
        const axes = (r.characterState[npc] ||= {});
        for (const [axis, change] of Object.entries(deltas))
          axes[axis] = (axes[axis] || 0) + change;
      }
      const bond =
        choice.bondOutcome &&
        r.knowledge.length &&
        story.cast.some(
          (n) =>
            window.DreamlifeSchemas.activeRouteType(n, r.prefs) === "romance",
        );
      if (choice.outcome)
        r.endingEligibility.push(bond ? choice.bondOutcome : choice.outcome);
      (r.decisions ||= []).push({chapter: story.chapters.findIndex(c => c.chapterId === r.chapterId) + 1, sceneId: r.sceneId, choiceId: choice.id, summary: choice.label});
      for (const clue of choice.stateEffects?.cluesAdd || []) if (!r.knowledge.includes(clue)) r.knowledge.push(clue);
      r.log.push(choice.label);
      r.sceneId = choice.targetSceneId;
      r.beatIdx = 0;
    } else if (action === "next" && !x.choices) {
      r.log.push(beatText(story, r));
      if (r.beatIdx + 1 < x.beats.length) r.beatIdx++;
      else if (x.outcome) r.complete = true;
      else {
        r.sceneId = x.nextSceneId;
        r.beatIdx = 0;
      }
    }
    save(state);
    return r;
  }
  window.DreamlifeEpisodes = {
    PRODUCT_CONFIG,
    beatText,
    load,
    quota,
    start,
    scene,
    apply,
    save,
  };
})();
