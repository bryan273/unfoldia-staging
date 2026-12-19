// Story 03 Director & Scene Composition Resolver (Editorial-to-Cinema V2).
// Pure, deterministic, backward-independent stage composition and alpha-measured
// sprite headroom calibration. Never mutates engine state, save schema or prose.

// Measured locally from transparent source cutouts (Pillow RGBA alpha >= 16).
// Each variant's scale (s) and horizontal head-center offset (x, in %) are
// calibrated relative to that character's own neutral/base reference cutout,
// preserving natural inter-character height differences (e.g. A-Qing vs Emperor).
export const SPRITE_CALIBRATION = Object.freeze({
  "MC_F01": { s: 1.0, x: 0.0, y: 0.0, h: 0.0617 },
  "MC_F01_camp": { s: 0.9428, x: 0.54, y: 0.0, h: 0.0048 },
  "MC_F01_coron": { s: 0.9451, x: 0.07, y: 0.0, h: 0.0072 },
  "MC_F01_grief": { s: 0.9391, x: 2.27, y: 0.0, h: 0.0008 },
  "MC_F01_resolve": { s: 0.9647, x: 1.16, y: 0.0, h: 0.0274 },
  "MC_F01_warm": { s: 0.9383, x: 2.18, y: 0.0, h: 0.0 },
  "MC_F02": { s: 1.0, x: 0.0, y: 0.0, h: 0.0809 },
  "MC_F02_camp": { s: 0.9258, x: 1.24, y: 0.0, h: 0.0072 },
  "MC_F02_coron": { s: 0.9228, x: -0.09, y: 0.0, h: 0.004 },
  "MC_F02_grief": { s: 0.9577, x: 1.79, y: 0.0, h: 0.0403 },
  "MC_F02_resolve": { s: 0.9258, x: 0.62, y: 0.0, h: 0.0072 },
  "MC_F02_warm": { s: 0.9341, x: 1.24, y: 0.0, h: 0.0161 },
  "MC_F03": { s: 1.0, x: 0.0, y: 0.0, h: 0.0601 },
  "MC_F03_camp": { s: 0.9452, x: 1.34, y: 0.0, h: 0.0056 },
  "MC_F03_coron": { s: 0.9414, x: 0.01, y: 0.0, h: 0.0016 },
  "MC_F03_grief": { s: 0.9632, x: -2.82, y: 0.0, h: 0.0242 },
  "MC_F03_resolve": { s: 0.9452, x: 0.32, y: 0.0, h: 0.0056 },
  "MC_F03_warm": { s: 0.9476, x: 1.42, y: 0.0, h: 0.0081 },
  "MC_F04": { s: 1.0, x: 0.0, y: 0.0, h: 0.0345 },
  "MC_F04_camp": { s: 0.9686, x: 1.64, y: 0.0, h: 0.0032 },
  "MC_F04_coron": { s: 0.9686, x: 1.01, y: 0.0, h: 0.0032 },
  "MC_F04_grief": { s: 0.9734, x: 3.76, y: 0.0, h: 0.0081 },
  "MC_F04_resolve": { s: 0.9694, x: 0.46, y: 0.0, h: 0.004 },
  "MC_F04_warm": { s: 0.9678, x: -0.17, y: 0.0, h: 0.0024 },
  "MC_M01": { s: 1.0, x: 0.0, y: 0.0, h: 0.0457 },
  "MC_M01_camp": { s: 0.9589, x: 0.08, y: 0.0, h: 0.0048 },
  "MC_M01_coron": { s: 0.9604, x: 0.55, y: 0.0, h: 0.0064 },
  "MC_M01_grief": { s: 0.9604, x: -2.27, y: 0.0, h: 0.0064 },
  "MC_M01_resolve": { s: 0.9581, x: -1.57, y: 0.0, h: 0.004 },
  "MC_M01_warm": { s: 0.9589, x: -0.08, y: 0.0, h: 0.0048 },
  "MC_M02": { s: 1.0, x: 0.0, y: 0.0, h: 0.0817 },
  "MC_M02_camp": { s: 0.9303, x: 0.47, y: 0.0, h: 0.0129 },
  "MC_M02_coron": { s: 0.919, x: 1.96, y: 0.0, h: 0.0008 },
  "MC_M02_grief": { s: 0.9326, x: -1.96, y: 0.0, h: 0.0153 },
  "MC_M02_resolve": { s: 0.9481, x: -0.4, y: 0.0, h: 0.0314 },
  "MC_M02_warm": { s: 0.9457, x: 0.39, y: 0.0, h: 0.029 },
  "MC_M03": { s: 1.0, x: 0.0, y: 0.0, h: 0.0529 },
  "MC_M03_camp": { s: 0.9524, x: 1.25, y: 0.0, h: 0.0056 },
  "MC_M03_coron": { s: 0.9494, x: 0.31, y: 0.0, h: 0.0024 },
  "MC_M03_grief": { s: 0.9517, x: 2.12, y: 0.0, h: 0.0048 },
  "MC_M03_resolve": { s: 0.9524, x: -0.47, y: 0.0, h: 0.0056 },
  "MC_M03_warm": { s: 0.9524, x: 3.14, y: 0.0, h: 0.0056 },
  "MC_M04": { s: 1.0, x: 0.0, y: 0.0, h: 0.0409 },
  "MC_M04_camp": { s: 0.9677, x: -1.42, y: 0.0, h: 0.0089 },
  "MC_M04_coron": { s: 0.963, x: -1.57, y: 0.0, h: 0.004 },
  "MC_M04_grief": { s: 0.9732, x: 3.37, y: 0.0, h: 0.0145 },
  "MC_M04_resolve": { s: 0.9591, x: 0.38, y: 0.0, h: 0.0 },
  "MC_M04_warm": { s: 0.9677, x: -1.5, y: 0.0, h: 0.0089 },
  "VAR_AQ_01": { s: 0.9084, x: 1.18, y: 0.0, h: 0.0209 },
  "VAR_HX_01": { s: 0.9466, x: -0.94, y: 0.0, h: 0.0113 },
  "VAR_HX_02": { s: 0.9443, x: -0.55, y: 0.0, h: 0.0089 },
  "VAR_HX_PROMISE": { s: 0.9412, x: -0.4, y: 0.0, h: 0.0056 },
  "VAR_SHEN_01": { s: 0.9618, x: 0.64, y: 0.0, h: 0.0161 },
  "VAR_XJX_01": { s: 0.9741, x: 1.18, y: 0.0, h: 0.0072 },
  "VAR_XJX_02": { s: 0.975, x: 0.23, y: 0.0, h: 0.0081 },
  "VAR_XJX_PROMISE": { s: 0.9725, x: 0.94, y: 0.0, h: 0.0056 },
  "VAR_XJY_01": { s: 0.9607, x: 1.09, y: 0.0, h: 0.0 },
  "VAR_XJY_FALL": { s: 0.9638, x: -0.95, y: 0.0, h: 0.0032 },
  "a_qing_angry": { s: 1.0, x: 0.0, y: 0.0, h: 0.1106 },
  "a_qing_cold": { s: 1.0, x: 0.0, y: 0.0, h: 0.1106 },
  "a_qing_neutral": { s: 1.0, x: 0.0, y: 0.0, h: 0.1106 },
  "a_qing_shocked": { s: 1.0, x: 0.0, y: 0.0, h: 0.1106 },
  "a_qing_vulnerable": { s: 1.0, x: 0.0, y: 0.0, h: 0.1106 },
  "a_qing_warm": { s: 1.0, x: 0.0, y: 0.0, h: 0.1106 },
  "consort_shen_angry": { s: 1.0, x: 0.0, y: 0.0, h: 0.0537 },
  "consort_shen_cold": { s: 1.0, x: 0.0, y: 0.0, h: 0.0537 },
  "consort_shen_neutral": { s: 1.0, x: 0.0, y: 0.0, h: 0.0537 },
  "consort_shen_shocked": { s: 1.0, x: 0.0, y: 0.0, h: 0.0537 },
  "consort_shen_vulnerable": { s: 1.0, x: 0.0, y: 0.0, h: 0.0537 },
  "consort_shen_warm": { s: 1.0, x: 0.0, y: 0.0, h: 0.0537 },
  "dowager_cining_angry": { s: 1.0008, x: 0.0, y: 0.0, h: 0.0345 },
  "dowager_cining_cold": { s: 1.0008, x: 0.0, y: 0.0, h: 0.0345 },
  "dowager_cining_neutral": { s: 1.0, x: 0.0, y: 0.0, h: 0.0337 },
  "dowager_cining_shocked": { s: 1.0008, x: 0.0, y: 0.0, h: 0.0345 },
  "dowager_cining_vulnerable": { s: 1.0008, x: 0.0, y: 0.0, h: 0.0345 },
  "dowager_cining_warm": { s: 1.0008, x: 0.0, y: 0.0, h: 0.0345 },
  "duke_of_zhenguo_neutral": { s: 1.0, x: 0.0, y: 0.0, h: 0.0125 },
  "huo_xiao_angry": { s: 1.0, x: 0.0, y: 0.0, h: 0.0641 },
  "huo_xiao_cold": { s: 1.0, x: 0.0, y: 0.0, h: 0.0641 },
  "huo_xiao_neutral": { s: 1.0, x: 0.0, y: 0.0, h: 0.0641 },
  "huo_xiao_shocked": { s: 1.0, x: 0.0, y: 0.0, h: 0.0641 },
  "huo_xiao_vulnerable": { s: 1.0, x: 0.0, y: 0.0, h: 0.0641 },
  "huo_xiao_warm": { s: 1.0, x: 0.0, y: 0.0, h: 0.0641 },
  "xiao_jingxuan_angry": { s: 1.0, x: 0.08, y: 0.0, h: 0.0329 },
  "xiao_jingxuan_cold": { s: 1.0, x: 0.08, y: 0.0, h: 0.0329 },
  "xiao_jingxuan_neutral": { s: 1.0, x: 0.0, y: 0.0, h: 0.0329 },
  "xiao_jingxuan_shocked": { s: 1.0, x: 0.08, y: 0.0, h: 0.0329 },
  "xiao_jingxuan_vulnerable": { s: 1.0, x: 0.08, y: 0.0, h: 0.0329 },
  "xiao_jingxuan_warm": { s: 1.0, x: 0.08, y: 0.0, h: 0.0329 },
  "xiao_jingyi_angry": { s: 1.0008, x: 0.0, y: 0.0, h: 0.0401 },
  "xiao_jingyi_cold": { s: 1.0008, x: 0.0, y: 0.0, h: 0.0401 },
  "xiao_jingyi_neutral": { s: 1.0, x: 0.0, y: 0.0, h: 0.0393 },
  "xiao_jingyi_shocked": { s: 1.0008, x: 0.0, y: 0.0, h: 0.0401 },
  "xiao_jingyi_vulnerable": { s: 1.0008, x: 0.0, y: 0.0, h: 0.0401 },
  "xiao_jingyi_warm": { s: 1.0008, x: 0.0, y: 0.0, h: 0.0401 },
});

const DEFAULT_CAL = Object.freeze({ s: 1, x: 0, y: 0, h: 0.05 });

export function stemFromSrc(src) {
  if (!src || typeof src !== "string") return "";
  const file = src.split("?")[0].split("/").pop() || "";
  return file.replace(/\.(webp|png|jpe?g)$/i, "");
}

export function calibrationFor(src) {
  const stem = stemFromSrc(src);
  return SPRITE_CALIBRATION[stem] || DEFAULT_CAL;
}

export function applyLayerCalibration(layerEl, src, isProp = false) {
  if (!layerEl) return;
  const cal = isProp ? DEFAULT_CAL : calibrationFor(src);
  layerEl.style.setProperty("--s03-norm-scale", String(cal.s));
  layerEl.style.setProperty("--s03-norm-x", cal.x + "%");
  layerEl.style.setProperty("--s03-norm-y", cal.y + "%");
}

// Selected Chapter 1 benchmark & key dramatic presentation annotations, keyed
// strictly by stable nodeId. Never alters narrative order, speaker or choices.
export const DIRECTOR_CUES = Object.freeze({
  "ch01.s01.n000": { family: "establishing", look: "frost" },
  "ch01.s01.n001": { family: "prop-insert", look: "lamplight", insertSurface: "rosewood" },
  "ch01.s01.n003": {
    family: "two-shot",
    shot: "medium",
    npc: "xiao_jingxuan",
    npcExpr: "cold",
    mcExpr: "cold",
    focusSide: "right",
    look: "lamplight",
  },
  "ch01.s01.n005": { family: "prop-insert", look: "lamplight", insertSurface: "rosewood" },
  "ch01.s01.n006": { family: "prop-insert", look: "lamplight", insertSurface: "rosewood" },
  "ch01.s01.n007": {
    family: "two-shot",
    shot: "medium",
    npc: "xiao_jingxuan",
    npcExpr: "cold",
    mcExpr: "cold",
    focusSide: "left",
    look: "lamplight",
  },
  "ch01.s02.n000": { family: "establishing", look: "lamplight" },
  "ch01.s02.n001": {
    family: "two-shot",
    shot: "medium",
    npc: "a_qing",
    npcExpr: "shocked",
    mcExpr: "vulnerable",
    focusSide: "right",
    look: "lamplight",
  },
  "ch01.s03.n005": {
    family: "two-shot",
    shot: "medium",
    npc: "huo_xiao",
    npcExpr: "vulnerable",
    mcExpr: "cold",
    focusSide: "right",
    look: "frost",
  },
  "ch01.s03.n006": {
    family: "two-shot",
    shot: "medium",
    npc: "huo_xiao",
    npcExpr: "vulnerable",
    mcExpr: "cold",
    focusSide: "left",
    look: "frost",
  },
});

function isRenderableNpc(id, graph) {
  if (!id) return false;
  if (id === "duke_of_zhenguo") return true;
  return !!graph?.cast?.some((c) => c.id === id);
}

// Pure scene-local scan up to cur.node (and 1 verified unconditional reply ahead)
// so reload/resume reconstructs the exact same actor presence without DOM memory.
function scanSceneConversation({ cur, graph, run, actorFor, playerSpeakers, mcEmotions, s03Test }) {
  const nodes = cur?.scene?.nodes || [];
  const idx = nodes.findIndex((n) => n.nodeId === cur.node.nodeId);
  if (idx < 0) return { npc: null, npcExpr: "neutral", mcSpoke: false, mcExpr: "neutral" };
  const curBg = cur.node.bgId || cur.scene.defaultBgId || "";
  let npc = null;
  let npcExpr = "neutral";
  let mcSpoke = false;
  let mcExpr = mcEmotions[cur.node.nodeId] || "neutral";

  for (let j = idx - 1; j >= 0; j--) {
    const pn = nodes[j];
    const pBg = pn.bgId || cur.scene.defaultBgId || "";
    if (pBg !== curBg || pn.cgId || pn.fullScene) break;
    if (pn.conditions && !s03Test(pn.conditions, run)) continue;
    const rawSpk = actorFor(pn.speakerId);
    const rawCueActor = actorFor(pn.stageCue?.actor || pn.speakerId);
    if (playerSpeakers.has(rawSpk) && pn.type === "dialogue") {
      if (!mcSpoke) {
        mcSpoke = true;
        mcExpr = mcEmotions[pn.nodeId] || pn.stageCue?.expression || pn.spriteExpression || mcExpr;
      }
    } else if (!npc && isRenderableNpc(rawCueActor, graph)) {
      npc = rawCueActor;
      npcExpr = pn.stageCue?.expression || pn.spriteExpression || "neutral";
    }
  }

  // If MC speaks first in a fresh scene/bg before the NPC's first line, check
  // the immediate next node in the same scene/bg when its condition is satisfied.
  if (!npc && idx + 1 < nodes.length) {
    const nn = nodes[idx + 1];
    const nBg = nn.bgId || cur.scene.defaultBgId || "";
    if (nBg === curBg && !nn.cgId && !nn.fullScene && (!nn.conditions || s03Test(nn.conditions, run))) {
      const nActor = actorFor(nn.stageCue?.actor || nn.speakerId);
      if (isRenderableNpc(nActor, graph)) {
        npc = nActor;
        npcExpr = nn.stageCue?.expression || nn.spriteExpression || "neutral";
      }
    }
  }
  return { npc, npcExpr, mcSpoke, mcExpr };
}

function resolveActorMedia({ node, actor, expr, run, wardrobe, spriteFor, art }) {
  if (!actor) return { src: null, fallback: null };
  const outfit = wardrobe(node, actor, run.mcId, run.flags.ENDING, expr);
  const standard = spriteFor(actor, expr);
  const src = (outfit && art(outfit)) || standard;
  const fallback = outfit ? standard : expr !== "neutral" ? spriteFor(actor) : null;
  return { src, fallback };
}

export function resolveComposition({
  cur,
  graph,
  run,
  cue,
  fullArt,
  subject,
  actorFor,
  wardrobe,
  spriteFor,
  art,
  playerSpeakers,
  mcEmotions,
  s03Test,
}) {
  const node = cur.node;
  const bgId = node.bgId || cur.scene?.defaultBgId || "";
  const dir = DIRECTOR_CUES[node.nodeId] || null;
  const look = cue?.look || dir?.look || "";

  // 1. Full-scene illustration or CG: preserve authoritative M3 presentation.
  if (fullArt) {
    return {
      family: "establishing",
      composition: "",
      shot: "wide",
      look,
      insertSurface: "",
      focusSide: "",
      main: { src: null, fallback: null, pose: "", isProp: false },
      flankMode: false,
      wings: [null, null],
    };
  }

  // 2. Authored multi-actor flank cues (e.g. Ch.37 three-actor scenes): preserve 1:1.
  if (cue?.flank) {
    const wingMedia = [0, 1].map((i) => {
      const rawId = cue.flank[i];
      const id = actorFor(rawId);
      if (!id) return null;
      return resolveActorMedia({
        node,
        actor: id,
        expr: cue.expression || "neutral",
        run,
        wardrobe,
        spriteFor,
        art,
      });
    });
    return {
      family: "two-shot",
      composition: "",
      shot: subject.shot,
      look,
      insertSurface: "",
      focusSide: "",
      main: { src: subject.src, fallback: subject.fallback, pose: subject.pose || "", isProp: false },
      flankMode: true,
      wings: wingMedia,
    };
  }

  // 3. Framed Prop Insert (authoritative cue.prop or shot === "insert").
  const isPropInsert = dir?.family !== "two-shot" && !!(cue?.prop || subject.shot === "insert");
  if (isPropInsert) {
    const surface = dir?.insertSurface || (bgId === "BG_S03_01" ? "rosewood" : "macro");
    return {
      family: "prop-insert",
      composition: "insert-detail",
      shot: "insert",
      look,
      insertSurface: surface,
      focusSide: "",
      main: { src: subject.src, fallback: subject.fallback, pose: subject.pose || "", isProp: true },
      flankMode: false,
      wings: [null, null],
    };
  }

  // 4. Explicit node-keyed Two-Shot cue (e.g. Ch.1 edict confrontation & choices).
  if (dir?.family === "two-shot" && dir.npc) {
    const npcId = actorFor(dir.npc);
    const npcMedia = resolveActorMedia({
      node,
      actor: npcId,
      expr: dir.npcExpr || node.spriteExpression || "neutral",
      run,
      wardrobe,
      spriteFor,
      art,
    });
    const mcMedia = resolveActorMedia({
      node,
      actor: "mc",
      expr: dir.mcExpr || mcEmotions[node.nodeId] || "neutral",
      run,
      wardrobe,
      spriteFor,
      art,
    });
    if (npcMedia.src && mcMedia.src) {
      return {
        family: "two-shot",
        composition: "dialogue-two",
        shot: dir.shot || "medium",
        look,
        insertSurface: "",
        focusSide: dir.focusSide || "right",
        main: { src: npcMedia.src, fallback: npcMedia.fallback, pose: cue?.pose || "", isProp: false },
        flankMode: false,
        wings: [mcMedia, null],
      };
    }
  }

  // 5. Verified scene-local Two-Shot Dim-Shift for spoken MC <-> NPC exchanges
  // and conversational choices, keeping MC stable on left (wings[0]) and NPC
  // stable on right (spriteLayer) with zero left/right slot swapping.
  // Keep inner thoughts (node.type === "thought") and dramatic reaction beats
  // (shot === "reaction" when an NPC or solo beat reacts) as single close/reaction shots.
  const authoredShot = node.stageCue?.shot || "";
  const hasNonMediumAuthoredShot = Boolean(authoredShot && authoredShot !== "medium");
  const activeActor = actorFor(cue?.actor || node.speakerId);
  const mcSpeakingDialogue =
    node.type === "dialogue" &&
    playerSpeakers.has(activeActor) &&
    !hasNonMediumAuthoredShot;
  const npcSpeakingDialogue =
    node.type === "dialogue" &&
    isRenderableNpc(activeActor, graph) &&
    !hasNonMediumAuthoredShot &&
    subject.shot !== "reaction" &&
    cue?.shot !== "close";
  const conversationalChoice =
    node.type === "choice" &&
    !node.stageCue &&
    !node.crossroads &&
    node.chapter !== 22;

  if (mcSpeakingDialogue || npcSpeakingDialogue || conversationalChoice) {
    const ctxScan = scanSceneConversation({
      cur,
      graph,
      run,
      actorFor,
      playerSpeakers,
      mcEmotions,
      s03Test,
    });

    if (mcSpeakingDialogue && ctxScan.npc) {
      const npcMedia = resolveActorMedia({
        node,
        actor: ctxScan.npc,
        expr: ctxScan.npcExpr,
        run,
        wardrobe,
        spriteFor,
        art,
      });
      const mcExpr = mcEmotions[node.nodeId] || cue?.expression || node.spriteExpression || "neutral";
      const mcMedia = resolveActorMedia({
        node,
        actor: "mc",
        expr: mcExpr,
        run,
        wardrobe,
        spriteFor,
        art,
      });
      if (npcMedia.src && mcMedia.src) {
        return {
          family: "two-shot",
          composition: "dialogue-two",
          shot: "medium",
          look,
          insertSurface: "",
          focusSide: "left",
          main: { src: npcMedia.src, fallback: npcMedia.fallback, pose: "", isProp: false },
          flankMode: false,
          wings: [mcMedia, null],
        };
      }
    }

    if (npcSpeakingDialogue && ctxScan.mcSpoke) {
      const mcMedia = resolveActorMedia({
        node,
        actor: "mc",
        expr: ctxScan.mcExpr,
        run,
        wardrobe,
        spriteFor,
        art,
      });
      if (subject.src && mcMedia.src) {
        return {
          family: "two-shot",
          composition: "dialogue-two",
          shot: subject.shot,
          look,
          insertSurface: "",
          focusSide: "right",
          main: { src: subject.src, fallback: subject.fallback, pose: subject.pose || "", isProp: false },
          flankMode: false,
          wings: [mcMedia, null],
        };
      }
    }

    if (conversationalChoice && ctxScan.npc) {
      const npcMedia = resolveActorMedia({
        node,
        actor: ctxScan.npc,
        expr: ctxScan.npcExpr,
        run,
        wardrobe,
        spriteFor,
        art,
      });
      const mcMedia = resolveActorMedia({
        node,
        actor: "mc",
        expr: ctxScan.mcExpr || "cold",
        run,
        wardrobe,
        spriteFor,
        art,
      });
      if (npcMedia.src && mcMedia.src) {
        return {
          family: "two-shot",
          composition: "dialogue-two",
          shot: "medium",
          look,
          insertSurface: "",
          focusSide: "left",
          main: { src: npcMedia.src, fallback: npcMedia.fallback, pose: "", isProp: false },
          flankMode: false,
          wings: [mcMedia, null],
        };
      }
    }
  }

  // 6. Default single-subject or wide establishing fallback (100% M3 compatible).
  const family = !subject.src || subject.shot === "wide" ? "establishing" : "close-up";
  return {
    family,
    composition: subject.src ? "single-focus" : "establishing",
    shot: subject.shot,
    look,
    insertSurface: "",
    focusSide: "",
    main: { src: subject.src, fallback: subject.fallback, pose: subject.pose || "", isProp: false },
    flankMode: false,
    wings: [null, null],
  };
}
