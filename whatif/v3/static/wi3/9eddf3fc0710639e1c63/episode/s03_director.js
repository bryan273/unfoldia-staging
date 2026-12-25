// Story 03 Director & Scene Composition Resolver (Editorial-to-Cinema V2).
// Pure, deterministic, backward-independent stage composition and alpha-measured
// sprite headroom calibration. Never mutates engine state, save schema or prose.

import {
  EXTRA_SPRITE_CALIBRATION,
  NODE_EXPRESSION_CUES,
  resolveMcExpressionAsset,
} from "./s03_expressions.js";

// Measured locally from transparent source cutouts (Pillow RGBA alpha >= 16).
// Each variant's scale (s) and horizontal head-center offset (x, in %) are
// calibrated relative to that character's own neutral/base reference cutout,
// preserving natural inter-character height differences (e.g. A-Qing vs Emperor).
// Never mirrors cutouts horizontally so right-over-left yoren collars, hairpins
// and sword hilts stay historically accurate.
export const SPRITE_CALIBRATION = Object.freeze({
  ...EXTRA_SPRITE_CALIBRATION,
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
  if (typeof src === "string" && src.includes("/w2_pass5/")) return DEFAULT_CAL;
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
  "ch01.s01.n002": { family: "close-up", look: "frost" },
  "ch01.s01.n003": {
    family: "two-shot",
    shot: "medium",
    npc: "xiao_jingxuan",
    npcExpr: "controlled_anger",
    mcExpr: "cold",
    focusSide: "right",
    npcPose: "speak",
    look: "lamplight",
  },
  "ch01.s01.n004": {
    family: "over-shoulder",
    shot: "close",
    backdropActor: "xiao_jingxuan",
    backdropExpr: "controlled_anger",
    look: "frost",
  },
  "ch01.s01.n005": {
    family: "prop-insert",
    look: "omen",
    insertSurface: "crimson-omen",
    backdropActor: "xiao_jingxuan",
    backdropExpr: "controlled_anger",
  },
  "ch01.s01.n006": { family: "prop-insert", look: "omen", insertSurface: "rosewood" },
  "ch01.s01.n007": {
    family: "two-shot",
    shot: "medium",
    npc: "xiao_jingxuan",
    npcExpr: "controlled_anger",
    mcExpr: "suspicious",
    focusSide: "left",
    mcPose: "inhale",
    look: "lamplight",
  },
  "ch01.s01.n008": {
    family: "two-shot",
    shot: "reaction",
    npc: "xiao_jingxuan",
    npcExpr: "hurt",
    mcExpr: "cold",
    focusSide: "right",
    npcPose: "lower",
    look: "frost",
  },
  "ch01.s01.n009": {
    family: "two-shot",
    shot: "reaction",
    npc: "xiao_jingxuan",
    npcExpr: "shocked",
    mcExpr: "cold",
    focusSide: "right",
    npcPose: "reach",
    look: "omen",
  },
  "ch01.s01.n010": { family: "close-up", look: "omen" },
  "ch01.s01.n011": { family: "close-up", look: "frost" },
  "ch01.s02.n000": { family: "establishing", look: "lamplight" },
  "ch01.s02.n001": {
    family: "two-shot",
    shot: "medium",
    npc: "a_qing",
    npcExpr: "tearful",
    mcExpr: "shocked",
    focusSide: "right",
    npcPose: "enter",
    look: "lamplight",
  },
  "ch01.s02.n002": {
    family: "two-shot",
    shot: "medium",
    npc: "a_qing",
    npcExpr: "tearful",
    mcExpr: "shocked",
    focusSide: "left",
    mcPose: "reach",
    look: "lamplight",
  },
  "ch01.s02.n003": {
    family: "two-shot",
    shot: "medium",
    npc: "a_qing",
    npcExpr: "confused",
    mcExpr: "vulnerable",
    focusSide: "right",
    npcPose: "speak",
    look: "lamplight",
  },
  "ch01.s02.n004": {
    family: "over-shoulder",
    shot: "close",
    backdropActor: "a_qing",
    backdropExpr: "confused",
    look: "lamplight",
  },
  "ch01.s02.n005": {
    family: "mirror-relic",
    shot: "medium",
    propRelic: "PROP_S03_02A",
    look: "gilt",
  },
  "ch01.s02.n006": {
    family: "two-shot",
    shot: "medium",
    npc: "a_qing",
    npcExpr: "fearful",
    mcExpr: "cold",
    focusSide: "left",
    mcPose: "inhale",
    look: "lamplight",
  },
  "ch01.s02.n007": {
    family: "two-shot",
    shot: "medium",
    npc: "a_qing",
    npcExpr: "confused",
    mcExpr: "suspicious",
    focusSide: "left",
    mcPose: "speak",
    look: "lamplight",
  },
  "ch01.s02.n008": {
    family: "two-shot",
    shot: "medium",
    npc: "a_qing",
    npcExpr: "fearful",
    mcExpr: "cold",
    focusSide: "right",
    npcPose: "lower",
    look: "lamplight",
  },
  "ch01.s02.n009": {
    family: "two-shot",
    shot: "medium",
    npc: "a_qing",
    npcExpr: "fearful",
    mcExpr: "cold",
    focusSide: "left",
    mcPose: "inhale",
    look: "lamplight",
  },
  "ch01.s02.n010": {
    family: "two-shot",
    shot: "medium",
    npc: "a_qing",
    npcExpr: "gentle",
    mcExpr: "cold",
    focusSide: "left",
    mcPose: "speak",
    look: "gilt",
  },
  "ch01.s02.n011": {
    family: "two-shot",
    shot: "medium",
    npc: "a_qing",
    npcExpr: "relieved",
    mcExpr: "warm",
    focusSide: "right",
    npcPose: "speak",
    look: "gilt",
  },
  "ch01.s02.n012": {
    family: "two-shot",
    shot: "medium",
    npc: "a_qing",
    npcExpr: "fearful",
    mcExpr: "controlled_anger",
    focusSide: "left",
    mcPose: "speak",
    look: "lamplight",
  },
  "ch01.s02.n013": {
    family: "two-shot",
    shot: "medium",
    npc: "a_qing",
    npcExpr: "fearful",
    mcExpr: "cold",
    focusSide: "right",
    npcPose: "lower",
    look: "lamplight",
  },
  "ch01.s02.n014": {
    family: "over-shoulder",
    shot: "close",
    backdropActor: "a_qing",
    backdropExpr: "fearful",
    look: "omen",
  },
  "ch01.s03.n000": { family: "establishing", look: "frost" },
  "ch01.s03.n001": { family: "close-up", look: "frost" },
  "ch01.s03.n002": {
    family: "two-shot",
    shot: "medium",
    npc: "huo_xiao",
    npcExpr: "worried",
    mcExpr: "resolve",
    focusSide: "right",
    npcPose: "speak",
    look: "frost",
  },
  "ch01.s03.n003": {
    family: "two-shot",
    shot: "medium",
    npc: "huo_xiao",
    npcExpr: "worried",
    mcExpr: "resolve",
    focusSide: "right",
    look: "frost",
  },
  "ch01.s03.n004": {
    family: "over-shoulder",
    shot: "close",
    backdropActor: "huo_xiao",
    backdropExpr: "worried",
    look: "frost",
  },
  "ch01.s03.n005": {
    family: "two-shot",
    shot: "medium",
    npc: "huo_xiao",
    npcExpr: "determined",
    mcExpr: "resolve",
    focusSide: "right",
    npcPose: "reach",
    look: "frost",
  },
  "ch01.s03.n006": {
    family: "two-shot",
    shot: "medium",
    npc: "huo_xiao",
    npcExpr: "determined",
    mcExpr: "resolve",
    focusSide: "left",
    mcPose: "inhale",
    look: "frost",
  },
  "ch01.s03.n007": {
    family: "two-shot",
    shot: "reaction",
    npc: "huo_xiao",
    npcExpr: "controlled_anger",
    mcExpr: "resolve",
    focusSide: "right",
    npcPose: "lower",
    look: "frost",
  },
  "ch01.s03.n008": {
    family: "two-shot",
    shot: "reaction",
    npc: "huo_xiao",
    npcExpr: "gentle",
    mcExpr: "tearful",
    focusSide: "right",
    npcPose: "reach",
    look: "frost",
  },
  "ch01.s03.n009": {
    family: "two-shot",
    shot: "reaction",
    npc: "huo_xiao",
    npcExpr: "relieved",
    mcExpr: "warm",
    focusSide: "right",
    npcPose: "speak",
    look: "frost",
  },
  // Ch.09 White Pine Valley Avalanche dynamic staging (breaks all >=8 static stretches)
  "ch09.s01.n026": {
    family: "two-shot",
    shot: "reaction",
    npc: "consort_shen",
    npcExpr: "relieved",
    mcExpr: "gentle",
    focusSide: "right",
    npcPose: "lower",
    look: "frost",
  },
  "ch09.s02.n016": {
    family: "two-shot",
    shot: "reaction",
    npc: "xiao_jingxuan",
    npcExpr: "hurt",
    mcExpr: "shocked",
    focusSide: "right",
    npcPose: "reach",
    look: "frost",
  },
  "ch09.s03.n002": {
    family: "two-shot",
    shot: "medium",
    npc: "xiao_jingxuan",
    npcExpr: "controlled_anger",
    mcExpr: "determined",
    focusSide: "right",
    npcPose: "speak",
    look: "frost",
  },
  "ch09.s03.n005": {
    family: "over-shoulder",
    shot: "close",
    backdropActor: "huo_xiao",
    backdropExpr: "determined",
    look: "omen",
  },
  "ch09.s03.n013": {
    family: "two-shot",
    shot: "medium",
    npc: "huo_xiao",
    npcExpr: "determined",
    mcExpr: "determined",
    focusSide: "left",
    mcPose: "reach",
    look: "frost",
  },
  "ch09.s03.n017": {
    family: "over-shoulder",
    shot: "close",
    backdropActor: "huo_xiao",
    backdropExpr: "determined",
    look: "frost",
  },
  "ch09.s04.n001": {
    family: "two-shot",
    shot: "reaction",
    npc: "huo_xiao",
    npcExpr: "shocked",
    mcExpr: "shocked",
    focusSide: "right",
    npcPose: "reach",
    look: "frost",
  },
  "ch09.s04.n004": {
    family: "two-shot",
    shot: "reaction",
    npc: "xiao_jingxuan",
    npcExpr: "hurt",
    mcExpr: "shocked",
    focusSide: "right",
    npcPose: "reach",
    look: "omen",
  },
  "ch09.s04.n005": {
    family: "two-shot",
    shot: "reaction",
    npc: "huo_xiao",
    npcExpr: "determined",
    mcExpr: "shocked",
    focusSide: "right",
    npcPose: "reach",
    look: "frost",
  },
  // Ch.18 Banquet Confrontation dynamic staging (breaks 10-node static stretch)
  "ch18.s04.n006": {
    family: "two-shot",
    shot: "medium",
    npc: "xiao_jingxuan",
    npcExpr: "controlled_anger",
    mcExpr: "cold",
    focusSide: "right",
    npcPose: "speak",
    look: "gilt",
  },
  "ch18.s04.n008": {
    family: "two-shot",
    shot: "reaction",
    npc: "consort_shen",
    npcExpr: "fearful",
    mcExpr: "cold",
    focusSide: "right",
    npcPose: "lower",
    look: "omen",
  },
  "ch18.s05.n001": {
    family: "two-shot",
    shot: "medium",
    npc: "xiao_jingyi",
    npcExpr: "deceptive",
    mcExpr: "suspicious",
    focusSide: "right",
    npcPose: "enter",
    look: "omen",
  },
  "ch18.s05.n003": {
    family: "two-shot",
    shot: "reaction",
    npc: "duke_of_zhenguo",
    npcExpr: "controlled_anger",
    mcExpr: "shocked",
    focusSide: "right",
    npcPose: "reach",
    look: "gilt",
  },
  "ch18.s05.n004": {
    family: "two-shot",
    shot: "medium",
    npc: "dowager_cining",
    npcExpr: "threatening",
    mcExpr: "controlled_anger",
    focusSide: "right",
    npcPose: "speak",
    look: "omen",
  },
  // Ch.20 Golden Throne Hall Siege & Turncoat Ambush (breaks 8-node static stretch)
  "ch20.s03.n003": {
    family: "close-up",
    look: "omen",
  },
  "ch20.s03.n005": {
    family: "two-shot",
    shot: "medium",
    npc: "xiao_jingxuan",
    npcExpr: "gentle",
    mcExpr: "determined",
    focusSide: "right",
    npcPose: "speak",
    look: "gilt",
  },
  "ch20.s04.n001": {
    family: "two-shot",
    shot: "reaction",
    npc: "xiao_jingxuan",
    npcExpr: "shocked",
    mcExpr: "shocked",
    focusSide: "left",
    mcPose: "reach",
    look: "omen",
  },
  "ch20.s04.n006": {
    family: "two-shot",
    shot: "reaction",
    npc: "xiao_jingxuan",
    npcExpr: "hurt",
    mcExpr: "vulnerable",
    focusSide: "right",
    npcPose: "reach",
    look: "gilt",
  },
  // Ch.45 Epilogue: keep Shen Jingyi (consort_shen) warmly visible when her brother Shen Yunqing greets her
  "ch45.s01.n003": {
    family: "listener-focus",
    shot: "medium",
    listenerActor: "consort_shen",
    listenerExpr: "warm",
    look: "spring",
  },
  // Off-screen / 1-line messenger & crowd reactions: keep active on-stage counterpart visible so stage never drops blank
  "ch02.s03.n000": { family: "listener-focus", shot: "medium", listenerActor: "a_qing", listenerExpr: "fearful", look: "gilt" },
  "ch04.s01.n002": { family: "listener-focus", shot: "medium", listenerActor: "xiao_jingxuan", listenerExpr: "controlled_anger", look: "omen" },
  "ch05.s01.n003": { family: "listener-focus", shot: "medium", listenerActor: "xiao_jingxuan", listenerExpr: "suspicious", look: "lamplight" },
  "ch05.s01.n012": { family: "listener-focus", shot: "medium", listenerActor: "xiao_jingxuan", listenerExpr: "determined", look: "lamplight" },
  "ch05.s02.n011": { family: "listener-focus", shot: "medium", listenerActor: "huo_xiao", listenerExpr: "determined", look: "frost" },
  "ch05.s04.n006": { family: "listener-focus", shot: "medium", listenerActor: "huo_xiao", listenerExpr: "controlled_anger", look: "frost" },
  "ch06.s02.n005": { family: "listener-focus", shot: "medium", listenerActor: "xiao_jingyi", listenerExpr: "deceptive", look: "lamplight" },
  "ch06.s02.n012": { family: "listener-focus", shot: "medium", listenerActor: "dowager_cining", listenerExpr: "controlled_anger", look: "lamplight" },
  "ch08.s02.n002": { family: "listener-focus", shot: "medium", listenerActor: "a_qing", listenerExpr: "fearful", look: "lamplight" },
  "ch08.s02.n014": { family: "listener-focus", shot: "medium", listenerActor: "xiao_jingxuan", listenerExpr: "controlled_anger", look: "lamplight" },
  "ch08.s04.n001": { family: "listener-focus", shot: "medium", listenerActor: "a_qing", listenerExpr: "fearful", look: "lamplight" },
  "ch11.s01.n004": { family: "listener-focus", shot: "medium", listenerActor: "concubine_li", listenerExpr: "neutral", look: "frost" },
  "ch13.s03.n007": { family: "listener-focus", shot: "medium", listenerActor: "huo_xiao", listenerExpr: "cold", look: "frost" },
  "ch19.s01.n004": { family: "listener-focus", shot: "medium", listenerActor: "dowager_cining", listenerExpr: "threatening", look: "lamplight" },
  "ch20.s02.n002": { family: "listener-focus", shot: "medium", listenerActor: "huo_xiao", listenerExpr: "determined", look: "frost" },
  "ch21.s02.n010": { family: "listener-focus", shot: "medium", listenerActor: "huo_xiao", listenerExpr: "determined", look: "lamplight" },
  "ch25.s04.n001": { family: "listener-focus", shot: "medium", listenerActor: "xiao_jingxuan", listenerExpr: "controlled_anger", look: "lamplight" },
  "ch26.s01.n001": { family: "listener-focus", shot: "medium", listenerActor: "huo_xiao", listenerExpr: "determined", look: "lamplight" },
  "ch26.s01.n005": { family: "listener-focus", shot: "medium", listenerActor: "xiao_jingxuan", listenerExpr: "cold", look: "lamplight" },
  "ch26.s01.n008": { family: "listener-focus", shot: "medium", listenerActor: "huo_xiao", listenerExpr: "cold", look: "lamplight" },
  "ch27.s02.n004": { family: "listener-focus", shot: "medium", listenerActor: "huo_xiao", listenerExpr: "determined", look: "frost" },
  "ch28.s01.n007": { family: "listener-focus", shot: "medium", listenerActor: "huo_xiao", listenerExpr: "worried", look: "frost" },
  "ch30.s04.n001": { family: "listener-focus", shot: "medium", listenerActor: "huo_xiao", listenerExpr: "determined", look: "frost" },
  "ch39.s02.n002": { family: "listener-focus", shot: "medium", listenerActor: "xiao_jingxuan", listenerExpr: "controlled_anger", look: "gilt" },
  "ch42.s01.n005": { family: "listener-focus", shot: "medium", listenerActor: "xiao_jingxuan", listenerExpr: "gentle", look: "gilt" },
  "ch42.s01.n010": { family: "listener-focus", shot: "medium", listenerActor: "xiao_jingxuan", listenerExpr: "warm", look: "gilt" },
  "ch43.s02.n006": { family: "listener-focus", shot: "medium", listenerActor: "huo_xiao", listenerExpr: "genuine_happiness", look: "gilt" },
  "ch44.s05.n003": { family: "listener-focus", shot: "close", listenerActor: "mc", listenerExpr: "shocked", look: "omen" },
  // Ch.29 Xueling Peak Ice-Cliff Precipice (BG_S03_46) & Carved Jade Casket Lotus (PROP_S03_26)
  "ch29.s02.n000": { bgId: "BG_S03_46", look: "frost" },
  "ch29.s02.n001": { bgId: "BG_S03_46", look: "frost", insertSurface: "stone-plinth" },
  "ch29.s02.n002": { bgId: "BG_S03_46", look: "frost" },
  "ch29.s02.n003": { bgId: "BG_S03_46", look: "frost" },
  "ch29.s02.n004": { bgId: "BG_S03_46", look: "omen" },
  "ch29.s02.n005": { bgId: "BG_S03_46", look: "omen" },
  "ch29.s02.n006": { bgId: "BG_S03_46", look: "omen" },
  "ch29.s02.n007": { bgId: "BG_S03_46", look: "omen" },
  "ch29.s02.n008": { bgId: "BG_S03_46", look: "omen" },
  "ch29.s02.n009": { bgId: "BG_S03_46", look: "frost" },
  "ch29.s02.n010": { bgId: "BG_S03_46", look: "frost" },
  "ch29.s02.n011": { bgId: "BG_S03_46", look: "frost" },
  "ch29.s02.n012": { bgId: "BG_S03_46", look: "frost" },
  "ch29.s02.n013": { bgId: "BG_S03_46", look: "frost" },
  "ch29.s02.n014": { bgId: "BG_S03_46", look: "omen" },
  "ch29.s04.n000": { prop: "PROP_S03_26", shot: "insert", pose: "reveal", insertSurface: "camp-table", look: "lamplight" },
  "ch29.s04.n001": { family: "mirror-relic", shot: "medium", propRelic: "PROP_S03_26", look: "lamplight" },
  // Ch.35 Great Wall Bronze Wolf Spy Cylinder Popped Open in Snow (PROP_S03_27)
  "ch35.s02.n007": { prop: "PROP_S03_27", shot: "insert", pose: "reveal", insertSurface: "stone-plinth", look: "frost", backdropActor: "xiao_jingyi", backdropExpr: "shocked" },
  // Ch.43.s05 Ending 4: Purged Ashen Throne Hall (BG_S03_47)
  "ch43.s05.n000": { bgId: "BG_S03_47", look: "omen" },
  "ch43.s05.n001": { bgId: "BG_S03_47", look: "omen" },
  "ch43.s05.n002": { bgId: "BG_S03_47", look: "omen" },
  "ch43.s05.n003": { bgId: "BG_S03_47", look: "omen" },
  "ch43.s05.n004": { bgId: "BG_S03_47", look: "omen" },
  "ch43.s05.n005": { bgId: "BG_S03_47", look: "omen" },
  "ch43.s05.n006": { bgId: "BG_S03_47", look: "omen" },
  "ch43.s05.n007": { bgId: "BG_S03_47", look: "omen" },
  "ch43.s05.n008": { bgId: "BG_S03_47", look: "omen" },
  "ch43.s05.n009": { bgId: "BG_S03_47", look: "omen" },
});

const ROSEWOOD_BGS = new Set([
  "BG_S03_01", "BG_S03_02", "BG_S03_03", "BG_S03_06", "BG_S03_07",
  "BG_S03_08", "BG_S03_11", "BG_S03_12", "BG_S03_18", "BG_S03_20",
  "BG_S03_21", "BG_S03_36", "BG_S03_38", "BG_S03_39", "BG_S03_47",
]);
const CAMP_TABLE_BGS = new Set([
  "BG_S03_10", "BG_S03_14", "BG_S03_23", "BG_S03_26",
  "BG_S03_28", "BG_S03_29", "BG_S03_31", "BG_S03_34",
]);
const STONE_PLINTH_BGS = new Set([
  "BG_S03_04", "BG_S03_05", "BG_S03_09", "BG_S03_13", "BG_S03_15",
  "BG_S03_16", "BG_S03_17", "BG_S03_19", "BG_S03_24", "BG_S03_25",
  "BG_S03_27", "BG_S03_30", "BG_S03_32", "BG_S03_35", "BG_S03_46",
]);

function resolveDefaultLook(bgId, winterExterior, graph) {
  if (!bgId) return "";
  const isW2 = Boolean(graph?.storyId && graph.storyId !== "story03");
  const bgMeta = graph?.assetsMeta?.bgs?.[bgId];
  if (bgMeta?.look) return bgMeta.look;
  if (isW2) {
    const combined = `${bgId} ${bgMeta?.title || ""}`;
    if (/BLACKOUT|TỐI OM|TẮT NGẤM|MẤT ĐIỆN/iu.test(combined)) return "blackout";
    if (/DISTORTED|RED_TINT|NIGHTMARE|MÉO MÓ|SHADOW_CORRIDOR|GƯƠNG VỠ/iu.test(combined)) return "nightmare";
    if (/BOILER|CHARRED|FIRE_MEMORY|1938|CHÁY|LÒ SƯỞI|TRO BỤI|BG_S05_18|BG_S05_19/iu.test(combined)) return "boiler";
    if (/DAWN|STEPS_DAWN|EXTERIOR_DAWN|BG_S05_20|BÌNH MINH|RẠNG ĐÔNG|06:00/iu.test(combined) || bgMeta?.time === "dawn") return "dawn";
    if (graph?.storyId === "w2_s05") {
      if (/LOBBY|RECEPTION|TEA_ROOM|FIREPLACE|SẢNH CHÍNH|QUẦY LỄ TÂN|PHÒNG TRÀ|BG_S05_02|BG_S05_03|BG_S05_10/iu.test(combined)) {
        return "lamplight";
      }
      return "eerie";
    }
  }
  if (["BG_S03_04", "BG_S03_05", "BG_S03_13", "BG_S03_15", "BG_S03_19", "BG_S03_24", "BG_S03_25", "BG_S03_27", "BG_S03_32", "BG_S03_35", "BG_S03_46"].includes(bgId) || winterExterior) {
    return "frost";
  }
  if (["BG_S03_02", "BG_S03_06", "BG_S03_07", "BG_S03_11", "BG_S03_12", "BG_S03_18", "BG_S03_21", "BG_S03_38"].includes(bgId)) {
    return "lamplight";
  }
  if (["BG_S03_01", "BG_S03_03", "BG_S03_20", "BG_S03_36", "BG_S03_39"].includes(bgId)) {
    return "gilt";
  }
  if (["BG_S03_09", "BG_S03_17", "BG_S03_30", "BG_S03_47"].includes(bgId)) {
    return "omen";
  }
  if (["BG_S03_37", "BG_S03_pear"].includes(bgId)) {
    return "spring";
  }
  if (bgMeta) {
    if (bgMeta.weather === "embers") return "omen";
    if (bgMeta.weather === "snow" || bgMeta.weather === "rain") return "frost";
    if (bgMeta.setting === "bridal" || bgMeta.setting === "study") return "lamplight";
    if (bgMeta.weather === "petals" || bgMeta.setting === "palace" || bgMeta.setting === "cathedral" || bgMeta.time === "dawn" || bgMeta.time === "dusk" || bgMeta.time === "day") return "gilt";
  }
  return "";
}

function detectIntraSceneBgTransition(cur) {
  const nodes = cur?.scene?.nodes || [];
  const node = cur?.node;
  if (!node || node.cgId || node.fullScene) return { transitioned: false, autoCaptionKey: "" };
  const idx = nodes.findIndex((n) => n.nodeId === node.nodeId);
  const curBg = node.bgId || cur?.scene?.defaultBgId || "";
  if (!curBg) return { transitioned: false, autoCaptionKey: "" };
  if (idx === 0) return { transitioned: true, autoCaptionKey: "" };
  if (idx > 0) {
    const prev = nodes[idx - 1];
    const prevBg = prev.bgId || cur?.scene?.defaultBgId || "";
    if (prevBg && prevBg !== curBg) {
      return {
        transitioned: true,
        autoCaptionKey: node.type === "narration" ? curBg + ".name" : "",
      };
    }
  }
  return { transitioned: false, autoCaptionKey: "" };
}

function resolveInsertSurface(bgId, explicit) {
  if (explicit) return explicit;
  if (ROSEWOOD_BGS.has(bgId)) return "rosewood";
  if (CAMP_TABLE_BGS.has(bgId)) return "camp-table";
  if (STONE_PLINTH_BGS.has(bgId)) return "stone-plinth";
  return "macro";
}

function resolveBondTier(run, npcId) {
  const rel = npcId && run?.relationships?.[npcId];
  if (!rel) return "";
  const warm = (rel.Affection || 0) + (rel.Trust || 0);
  const tense = (rel.Suspicion || 0) + (rel.Tension || 0);
  if (tense >= 25 && tense > warm) return "tense";
  if (warm >= 25) return "close";
  return "";
}

function resolveNarrationPan(cur) {
  const nodes = cur?.scene?.nodes || [];
  const node = cur?.node;
  if (!node || node.type !== "narration" || node.chapterEnd) return "";
  const idx = nodes.findIndex((n) => n.nodeId === node.nodeId);
  if (idx <= 0) return "";
  const curBg = node.bgId || cur.scene.defaultBgId || "";
  let streak = 0;
  for (let j = idx - 1; j >= 0; j--) {
    const pn = nodes[j];
    const pBg = pn.bgId || cur.scene.defaultBgId || "";
    if (pBg !== curBg || pn.type !== "narration" || pn.cgId || pn.fullScene || pn.stageCue) break;
    streak++;
  }
  return streak >= 1 ? (streak % 2 === 1 ? "left" : "right") : "";
}

const RENDERABLE_EXTRA_NPCS = new Set([
  "duke_of_zhenguo",
  "lian_er",
  "chief_eunuch_wang",
  "grand_director",
  "little_fuzi",
  "military_physician",
  "concubine_li",
  "ma_kui",
  "mama_zhou",
]);

function isRenderableNpc(id, graph) {
  if (!id) return false;
  if (RENDERABLE_EXTRA_NPCS.has(id)) return true;
  return !!graph?.cast?.some((c) => c.id === id);
}

// Pure scene-local scan up to cur.node (and up to 6 same-room beats ahead)
// so reload/resume reconstructs the exact same actor presence without DOM memory.
function scanSceneConversation({ cur, graph, run, actorFor, playerSpeakers, mcEmotions, s03Test, isS03 }) {
  const nodes = cur?.scene?.nodes || [];
  const idx = nodes.findIndex((n) => n.nodeId === cur.node.nodeId);
  if (idx < 0) return { npc: null, npcExpr: "neutral", mcSpoke: false, mcParticipates: false, mcExpr: "neutral" };
  const curBg = cur.node.bgId || cur.scene.defaultBgId || "";
  const s03Expr = (nid) => (isS03 ? NODE_EXPRESSION_CUES[nid] : null);
  let npc = null;
  let npcExpr = "neutral";
  let mcSpoke = false;
  let mcParticipates = false;
  let mcExpr = s03Expr(cur.node.nodeId) || mcEmotions[cur.node.nodeId] || "neutral";

  for (let j = idx - 1; j >= 0; j--) {
    const pn = nodes[j];
    const pBg = pn.bgId || cur.scene.defaultBgId || "";
    if (pBg !== curBg || pn.cgId || pn.fullScene) break;
    if (!isS03 && (pn.stageCue?.solo || pn.stageCue?.establishing || pn.stageCue?.exitNpc)) break;
    if (pn.conditions && !s03Test(pn.conditions, run)) continue;
    const rawSpk = actorFor(pn.speakerId);
    const rawCueActor = actorFor(pn.stageCue?.actor || pn.speakerId);
    if (playerSpeakers.has(rawSpk) && pn.type === "dialogue") {
      if (!mcSpoke) {
        mcSpoke = true;
        mcExpr =
          s03Expr(pn.nodeId) ||
          mcEmotions[pn.nodeId] ||
          pn.stageCue?.expression ||
          pn.spriteExpression ||
          mcExpr;
      }
    } else if (!npc && isRenderableNpc(rawCueActor, graph)) {
      npc = rawCueActor;
      npcExpr = s03Expr(pn.nodeId) || pn.stageCue?.expression || pn.spriteExpression || "neutral";
    }
  }

  // Look ahead up to 6 beats in the same room/bg to maintain two-actor continuity
  // across opening exchanges before MC's first spoken reply or choice.
  for (let k = idx + 1, seen = 0; k < nodes.length && seen < 6; k++) {
    const nn = nodes[k];
    const nBg = nn.bgId || cur.scene.defaultBgId || "";
    if (nBg !== curBg || nn.cgId || nn.fullScene) break;
    if (!isS03 && (nn.stageCue?.solo || nn.stageCue?.establishing || nn.stageCue?.exitNpc)) break;
    if (nn.conditions && !s03Test(nn.conditions, run)) continue;
    seen++;
    const nSpk = actorFor(nn.speakerId);
    const nActor = actorFor(nn.stageCue?.actor || nn.speakerId);
    if (
      (playerSpeakers.has(nSpk) && nn.type === "dialogue") ||
      (nn.type === "choice" && !nn.crossroads && (!isS03 || nn.chapter !== 22))
    ) {
      mcParticipates = true;
    }
    if (!npc && isRenderableNpc(nActor, graph)) {
      npc = nActor;
      npcExpr = s03Expr(nn.nodeId) || nn.stageCue?.expression || nn.spriteExpression || "neutral";
    }
  }
  return { npc, npcExpr, mcSpoke, mcParticipates, mcExpr };
}

function resolveActorMedia({ node, actor, expr, run, wardrobe, spriteFor, art, playerSpeakers, isS03 = true }) {
  if (!actor) return { src: null, fallback: null, actor: "" };
  if (actor === "mc" || playerSpeakers?.has(actor)) {
    const mcStem =
      (isS03 && resolveMcExpressionAsset(run.mcId, expr, node.chapter, run.flags.ENDING, node.type)) ||
      wardrobe(node, "mc", run.mcId, run.flags.ENDING, expr);
    const standard = spriteFor("mc", expr);
    const src = (mcStem && art(mcStem)) || standard;
    const fallback = mcStem ? standard : null;
    return { src, fallback, actor: "mc" };
  }
  const outfit = wardrobe(node, actor, run.mcId, run.flags.ENDING, expr);
  const standard = spriteFor(actor, expr);
  const src = (outfit && art(outfit)) || standard;
  const fallback = outfit ? standard : expr !== "neutral" ? spriteFor(actor) : null;
  return { src, fallback, actor };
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
  const isS03 = !graph?.storyId || graph.storyId === "story03";
  const dir = isS03 ? (DIRECTOR_CUES[node.nodeId] || null) : null;
  const bgId = dir?.bgId || node.bgId || cur.scene?.defaultBgId || "";
  const bgShift = detectIntraSceneBgTransition(cur);
  const look = cue?.look || dir?.look || resolveDefaultLook(bgId, cur.scene?.winterExterior, graph);
  const bgArrival = bgShift.transitioned;
  const autoCaptionKey = cue?.captionKey || bgShift.autoCaptionKey || "";

  // 1. Full-scene illustration or CG: preserve authoritative M3 presentation.
  if (fullArt) {
    return {
      family: "establishing",
      composition: "",
      shot: "wide",
      look,
      insertSurface: "",
      focusSide: "",
      bondTier: "",
      bgPan: "",
      bgArrival,
      autoCaptionKey,
      main: { src: null, fallback: null, pose: "", isProp: false },
      flankMode: false,
      wings: [null, null],
    };
  }

  // 2. Authored multi-actor flank cues (e.g. Ch.37 three-actor scenes & W2 trio scenes): preserve 1:1 on S03,
  //    and on W2 promote any speaking non-player flank NPC to center foreground so active speakers never hide behind silent centers.
  if (cue?.flank) {
    const rawFlanks = [cue.flank[0], cue.flank[1]];
    const wingExprs = Array.isArray(cue.flankExpressions) ? [...cue.flankExpressions] : [];
    let centerActor = actorFor(cue.actor || node.speakerId) || "";
    let centerExpr = cue.expression || node.spriteExpression || "neutral";
    if (!isS03 && node?.speakerId && !playerSpeakers.has(node.speakerId)) {
      const spActor = actorFor(node.speakerId);
      const flankIdx = spActor ? rawFlanks.findIndex((fid) => actorFor(fid) === spActor) : -1;
      if (flankIdx !== -1 && spActor !== centerActor) {
        const prevCenter = centerActor;
        const prevCenterExpr = cue.expression || "neutral";
        centerActor = spActor;
        centerExpr = node.spriteExpression || wingExprs[flankIdx] || prevCenterExpr;
        rawFlanks[flankIdx] = prevCenter;
        wingExprs[flankIdx] = prevCenterExpr;
      }
    }
    const wingMedia = [0, 1].map((i) => {
      const rawId = rawFlanks[i];
      const id = actorFor(rawId);
      if (!id) return null;
      return resolveActorMedia({
        node,
        actor: id,
        expr: wingExprs[i] || cue.expression || "neutral",
        run,
        wardrobe,
        spriteFor,
        art,
        playerSpeakers,
        isS03,
      });
    });
    const centerMedia =
      !isS03 && centerActor
        ? resolveActorMedia({
            node,
            actor: centerActor,
            expr: centerExpr,
            run,
            wardrobe,
            spriteFor,
            art,
            playerSpeakers,
            isS03,
          })
        : subject;
    return {
      family: "two-shot",
      composition: "",
      shot: centerMedia.shot || subject.shot || "medium",
      look,
      insertSurface: "",
      focusSide: cue.focusSide || "",
      bondTier: "",
      bgPan: "",
      bgArrival,
      autoCaptionKey,
      main: {
        src: centerMedia.src,
        fallback: centerMedia.fallback,
        pose: subject.pose || cue.pose || "",
        isProp: false,
        actor: centerActor,
      },
      flankMode: true,
      wings: wingMedia,
    };
  }

  // 2a. W2 explicit wide establishing shot or solo character beat (prevents ghost partner lingering on stage).
  if (!isS03 && cue?.establishing) {
    return {
      family: "establishing",
      composition: "establishing",
      shot: "wide",
      look,
      insertSurface: "",
      focusSide: "",
      bondTier: "",
      bgPan: cue.bgPan || resolveNarrationPan(cur) || "left",
      bgArrival,
      autoCaptionKey,
      main: { src: null, fallback: null, pose: "", isProp: false, actor: "" },
      flankMode: false,
      wings: [null, null],
    };
  }
  if (!isS03 && cue?.solo) {
    const soloActor = actorFor(cue.actor || node.speakerId || "mc");
    const soloExpr = cue.expression || node.spriteExpression || "neutral";
    const sMedia = resolveActorMedia({
      node,
      actor: soloActor,
      expr: soloExpr,
      run,
      wardrobe,
      spriteFor,
      art,
      playerSpeakers,
      isS03,
    });
    return {
      family: sMedia.src ? "close-up" : "establishing",
      composition: sMedia.src ? "single-focus" : "establishing",
      shot: cue.shot || (playerSpeakers.has(soloActor) ? "close" : "medium"),
      look,
      insertSurface: "",
      focusSide: "",
      bondTier: "",
      bgPan: sMedia.src ? "" : resolveNarrationPan(cur),
      bgArrival,
      autoCaptionKey,
      main: {
        src: sMedia.src,
        fallback: sMedia.fallback,
        pose: cue.pose || subject.pose || "",
        isProp: false,
        actor: soloActor,
      },
      flankMode: false,
      wings: [null, null],
    };
  }
  if (!isS03 && cue?.family === "listener-focus" && cue.listenerActor) {
    const lActor = actorFor(cue.listenerActor);
    const lMedia = resolveActorMedia({
      node,
      actor: lActor,
      expr: cue.listenerExpr || "shocked",
      run,
      wardrobe,
      spriteFor,
      art,
      playerSpeakers,
      isS03,
    });
    if (lMedia.src) {
      return {
        family: "close-up",
        composition: "single-focus",
        shot: cue.shot || "close",
        look,
        insertSurface: "",
        focusSide: "left",
        bondTier: "",
        bgPan: "",
        bgArrival,
        autoCaptionKey,
        main: { ...lMedia, pose: cue.pose || "", isProp: false },
        flankMode: false,
        wings: [null, null],
      };
    }
  }

  // 2b. W2 explicit dual-actor stage cue (e.g. `[SPRITE_TONG_YEN_SERIOUS_LEFT] [SPRITE_LAM_DUC_TENSE_RIGHT]` or `SPRITE_LINYI_AND_SONGYAN_CHOICE`).
  if (!isS03 && cue?.partnerActor) {
    const pId = actorFor(cue.partnerActor);
    const mId = actorFor(cue.actor || node.speakerId);
    const pMedia = pId
      ? resolveActorMedia({
          node,
          actor: pId,
          expr: cue.partnerExpression || "neutral",
          run,
          wardrobe,
          spriteFor,
          art,
          playerSpeakers,
          isS03,
        })
      : null;
    const mMedia = mId
      ? resolveActorMedia({
          node,
          actor: mId,
          expr: cue.expression || node.spriteExpression || "neutral",
          run,
          wardrobe,
          spriteFor,
          art,
          playerSpeakers,
          isS03,
        })
      : subject;
    if (pMedia?.src && mMedia?.src && pId !== mId) {
      return {
        family: "two-shot",
        composition: "dialogue-two",
        shot: "medium",
        look,
        insertSurface: "",
        focusSide: "right",
        bondTier: resolveBondTier(run, mId),
        bgPan: "",
        bgArrival,
        autoCaptionKey,
        main: { src: mMedia.src, fallback: mMedia.fallback, pose: subject.pose || "", isProp: false, actor: mId },
        flankMode: false,
        wings: [{ ...pMedia, pose: "", isProp: false }, null],
      };
    }
  }

  // 3. Framed Prop Insert (authoritative cue.prop or shot === "insert").
  const isPropInsert = dir?.family !== "two-shot" && !!(cue?.prop || subject.shot === "insert");
  if (isPropInsert) {
    const surface = resolveInsertSurface(bgId, dir?.insertSurface);
    let backdropWing = null;
    if (dir?.backdropActor) {
      const bActor = actorFor(dir.backdropActor);
      const bMedia = resolveActorMedia({
        node,
        actor: bActor,
        expr: dir.backdropExpr || "neutral",
        run,
        wardrobe,
        spriteFor,
        art,
        playerSpeakers,
      });
      if (bMedia.src) backdropWing = { ...bMedia, isProp: false, role: "backdrop" };
    }
    return {
      family: "prop-insert",
      composition: backdropWing ? "insert-omen" : "insert-detail",
      shot: "insert",
      look,
      insertSurface: surface,
      focusSide: "",
      bondTier: "",
      bgPan: "",
      bgArrival,
      autoCaptionKey,
      main: { src: subject.src, fallback: subject.fallback, pose: subject.pose || "", isProp: true },
      flankMode: false,
      wings: [null, backdropWing],
    };
  }

  // 3b. Over-the-Shoulder Inner Thought: keeps MC close-up in main spriteLayer
  // while preserving the scene counterpart as an out-of-focus depth silhouette
  // in wings[1] (zero actor duplication, zero abrupt counterpart disappearance).
  if (dir?.family === "over-shoulder" && dir.backdropActor && subject.src) {
    const bActor = actorFor(dir.backdropActor);
    const bMedia = resolveActorMedia({
      node,
      actor: bActor,
      expr: dir.backdropExpr || "neutral",
      run,
      wardrobe,
      spriteFor,
      art,
      playerSpeakers,
    });
    return {
      family: "close-up",
      composition: bMedia.src ? "thought-over-shoulder" : "single-focus",
      shot: dir.shot || subject.shot || "close",
      look,
      insertSurface: "",
      focusSide: "left",
      bondTier: "",
      bgPan: "",
      bgArrival,
      autoCaptionKey,
      main: { src: subject.src, fallback: subject.fallback, pose: subject.pose || "", isProp: false },
      flankMode: false,
      wings: [null, bMedia.src ? { ...bMedia, isProp: false, role: "backdrop" } : null],
    };
  }

  // 3c. Mirror & Relic Staging (e.g. Ch.1 s02.n005 MC before the bronze mirror
  // beside the intact pure-gold Phoenix Seal).
  if (dir?.family === "mirror-relic" && subject.src) {
    const relicSrc = dir.propRelic ? art(dir.propRelic) : null;
    return {
      family: "close-up",
      composition: relicSrc ? "mirror-relic" : "single-focus",
      shot: dir.shot || subject.shot || "medium",
      look,
      insertSurface: "",
      focusSide: "left",
      bondTier: "",
      bgPan: "",
      bgArrival,
      autoCaptionKey,
      main: { src: subject.src, fallback: subject.fallback, pose: subject.pose || "", isProp: false },
      flankMode: false,
      wings: [null, relicSrc ? { src: relicSrc, fallback: null, pose: "reveal", isProp: true, role: "relic" } : null],
    };
  }

  // 3d. Off-stage minor speaker addressing an on-stage major listener (e.g. Ch.45 Shen Yunqing greeting Shen Jingyi).
  if (dir?.family === "listener-focus" && dir.listenerActor) {
    const lActor = actorFor(dir.listenerActor);
    const lMedia = resolveActorMedia({
      node,
      actor: lActor,
      expr: dir.listenerExpr || "warm",
      run,
      wardrobe,
      spriteFor,
      art,
      playerSpeakers,
    });
    if (lMedia.src) {
      return {
        family: "close-up",
        composition: "single-focus",
        shot: dir.shot || "medium",
        look,
        insertSurface: "",
        focusSide: "right",
        bondTier: resolveBondTier(run, lActor),
        bgPan: "",
        bgArrival,
        autoCaptionKey,
        main: { ...lMedia, pose: dir.pose || "", isProp: false },
        flankMode: false,
        wings: [null, null],
      };
    }
  }

  // 4. Explicit node-keyed Two-Shot cue (e.g. Ch.1 confrontations, spoken MC beats, choices & reactions).
  if (dir?.family === "two-shot" && dir.npc) {
    const npcId = actorFor(dir.npc);
    const npcMedia = resolveActorMedia({
      node,
      actor: npcId,
      expr: dir.npcExpr || NODE_EXPRESSION_CUES[node.nodeId] || node.spriteExpression || "neutral",
      run,
      wardrobe,
      spriteFor,
      art,
      playerSpeakers,
    });
    const mcMedia = resolveActorMedia({
      node,
      actor: "mc",
      expr: dir.mcExpr || NODE_EXPRESSION_CUES[node.nodeId] || mcEmotions[node.nodeId] || "neutral",
      run,
      wardrobe,
      spriteFor,
      art,
      playerSpeakers,
    });
    if (npcMedia.src && mcMedia.src && npcId !== "mc") {
      return {
        family: "two-shot",
        composition: "dialogue-two",
        shot: dir.shot || "medium",
        look,
        insertSurface: "",
        focusSide: dir.focusSide || "right",
        bondTier: resolveBondTier(run, npcId),
        bgPan: "",
        bgArrival,
        autoCaptionKey,
        main: {
          src: npcMedia.src,
          fallback: npcMedia.fallback,
          pose: dir.npcPose || cue?.pose || "",
          isProp: false,
          actor: npcId,
        },
        flankMode: false,
        wings: [{ ...mcMedia, pose: dir.mcPose || "", isProp: false }, null],
      };
    }
  }

  // 5. Campaign-wide Scene-Local Continuity across Ch.1-45:
  // - Spoken MC <-> NPC exchanges (including opening lines & post-choice reactions)
  // - Conversational decision beats
  // - Over-the-shoulder inner thoughts when a scene counterpart is in the room
  // Keeps MC stable on left (wings[0]) and NPC stable on right (spriteLayer)
  // with zero left/right slot swapping and zero blind mirroring.
  const authoredShot = node.stageCue?.shot || "";
  const hasNonMediumAuthoredShot = Boolean(authoredShot && authoredShot !== "medium");
  const activeActor = actorFor(cue?.actor || node.speakerId);
  const mcSpeakingDialogue =
    node.type === "dialogue" &&
    playerSpeakers.has(activeActor) &&
    !hasNonMediumAuthoredShot;
  const npcPostChoiceReaction =
    node.type === "dialogue" &&
    isRenderableNpc(activeActor, graph) &&
    !authoredShot &&
    subject.shot === "reaction";
  const npcSpeakingDialogue =
    node.type === "dialogue" &&
    isRenderableNpc(activeActor, graph) &&
    !hasNonMediumAuthoredShot &&
    cue?.pose !== "enter" &&
    (subject.shot !== "reaction" || npcPostChoiceReaction) &&
    cue?.shot !== "close";
  const conversationalChoice =
    node.type === "choice" &&
    !node.stageCue &&
    !node.crossroads &&
    (!isS03 || node.chapter !== 22);
  const overShoulderThought =
    node.type === "thought" &&
    !dir &&
    Boolean(subject.src) &&
    !cue?.prop &&
    (!authoredShot || authoredShot === "close");
  const w2McNarrationBeat =
    !isS03 &&
    node.type === "narration" &&
    playerSpeakers.has(activeActor) &&
    !hasNonMediumAuthoredShot &&
    !cue?.prop;
  const w2NpcNarrationBeat =
    !isS03 &&
    node.type === "narration" &&
    isRenderableNpc(activeActor, graph) &&
    !hasNonMediumAuthoredShot &&
    !cue?.prop;
  const w2RoomContinuityBeat =
    !isS03 &&
    node.type === "narration" &&
    !subject.src &&
    !node.cgId &&
    !node.stageCgId &&
    !cue?.prop;

  if (
    mcSpeakingDialogue ||
    w2McNarrationBeat ||
    npcSpeakingDialogue ||
    conversationalChoice ||
    overShoulderThought ||
    w2NpcNarrationBeat ||
    w2RoomContinuityBeat
  ) {
    const ctxScan = scanSceneConversation({
      cur,
      graph,
      run,
      actorFor,
      playerSpeakers,
      mcEmotions,
      s03Test,
      isS03,
    });
    const w2SceneHasMc =
      !isS03 &&
      (ctxScan.mcSpoke ||
        ctxScan.mcParticipates ||
        Boolean(
          cur?.scene?.nodes?.some(
            (sn) => playerSpeakers.has(actorFor(sn.speakerId)) || sn.type === "choice",
          ),
        ));

    if (overShoulderThought && ctxScan.npc) {
      const bMedia = resolveActorMedia({
        node,
        actor: ctxScan.npc,
        expr: ctxScan.npcExpr,
        run,
        wardrobe,
        spriteFor,
        art,
        playerSpeakers,
        isS03,
      });
      if (bMedia.src) {
        return {
          family: "close-up",
          composition: "thought-over-shoulder",
          shot: subject.shot || "close",
          look,
          insertSurface: "",
          focusSide: "left",
          bondTier: "",
          bgPan: "",
          bgArrival,
          autoCaptionKey,
          main: { src: subject.src, fallback: subject.fallback, pose: subject.pose || "", isProp: false, actor: "mc" },
          flankMode: false,
          wings: [null, { ...bMedia, isProp: false, role: "backdrop" }],
        };
      }
    }

    if ((mcSpeakingDialogue || w2McNarrationBeat) && ctxScan.npc) {
      const npcMedia = resolveActorMedia({
        node,
        actor: ctxScan.npc,
        expr: ctxScan.npcExpr,
        run,
        wardrobe,
        spriteFor,
        art,
        playerSpeakers,
        isS03,
      });
      const mcExpr =
        (isS03 && NODE_EXPRESSION_CUES[node.nodeId]) ||
        mcEmotions[node.nodeId] ||
        cue?.expression ||
        node.spriteExpression ||
        "neutral";
      const mcMedia = resolveActorMedia({
        node,
        actor: "mc",
        expr: mcExpr,
        run,
        wardrobe,
        spriteFor,
        art,
        playerSpeakers,
        isS03,
      });
      if (npcMedia.src && mcMedia.src) {
        return {
          family: "two-shot",
          composition: "dialogue-two",
          shot: "medium",
          look,
          insertSurface: "",
          focusSide: "left",
          bondTier: resolveBondTier(run, ctxScan.npc),
          bgPan: "",
          bgArrival,
          autoCaptionKey,
          main: { src: npcMedia.src, fallback: npcMedia.fallback, pose: "", isProp: false, actor: ctxScan.npc },
          flankMode: false,
          wings: [{ ...mcMedia, pose: subject.pose || "speak", isProp: false }, null],
        };
      }
    }

    const hasMcForTwoShot = !isS03 ? w2SceneHasMc : (ctxScan.mcSpoke || ctxScan.mcParticipates);
    if ((npcSpeakingDialogue && hasMcForTwoShot) || (w2NpcNarrationBeat && w2SceneHasMc)) {
      const mcMedia = resolveActorMedia({
        node,
        actor: "mc",
        expr: ctxScan.mcExpr,
        run,
        wardrobe,
        spriteFor,
        art,
        playerSpeakers,
        isS03,
      });
      if (subject.src && mcMedia.src) {
        return {
          family: "two-shot",
          composition: "dialogue-two",
          shot: subject.shot || "medium",
          look,
          insertSurface: "",
          focusSide: "right",
          bondTier: resolveBondTier(run, activeActor),
          bgPan: "",
          bgArrival,
          autoCaptionKey,
          main: { src: subject.src, fallback: subject.fallback, pose: subject.pose || "", isProp: false, actor: activeActor },
          flankMode: false,
          wings: [mcMedia, null],
        };
      }
    }

    if (w2RoomContinuityBeat && ctxScan.npc && hasMcForTwoShot) {
      const npcMedia = resolveActorMedia({
        node,
        actor: ctxScan.npc,
        expr: ctxScan.npcExpr,
        run,
        wardrobe,
        spriteFor,
        art,
        playerSpeakers,
        isS03,
      });
      const mcMedia = resolveActorMedia({
        node,
        actor: "mc",
        expr: ctxScan.mcExpr,
        run,
        wardrobe,
        spriteFor,
        art,
        playerSpeakers,
        isS03,
      });
      if (npcMedia.src && mcMedia.src) {
        return {
          family: "two-shot",
          composition: "dialogue-two",
          shot: "medium",
          look,
          insertSurface: "",
          focusSide: "right",
          bondTier: resolveBondTier(run, ctxScan.npc),
          bgPan: "",
          bgArrival,
          autoCaptionKey,
          main: { src: npcMedia.src, fallback: npcMedia.fallback, pose: "", isProp: false, actor: ctxScan.npc },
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
        playerSpeakers,
        isS03,
      });
      const mcMedia = resolveActorMedia({
        node,
        actor: "mc",
        expr: ctxScan.mcExpr || "cold",
        run,
        wardrobe,
        spriteFor,
        art,
        playerSpeakers,
        isS03,
      });
      if (npcMedia.src && mcMedia.src) {
        return {
          family: "two-shot",
          composition: "dialogue-two",
          shot: "medium",
          look,
          insertSurface: "",
          focusSide: "left",
          bondTier: resolveBondTier(run, ctxScan.npc),
          bgPan: "",
          bgArrival,
          autoCaptionKey,
          main: { src: npcMedia.src, fallback: npcMedia.fallback, pose: "", isProp: false, actor: ctxScan.npc },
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
    bondTier: "",
    bgPan: !subject.src ? resolveNarrationPan(cur) : "",
    bgArrival,
    autoCaptionKey,
    main: { src: subject.src, fallback: subject.fallback, pose: subject.pose || "", isProp: false, actor: subject.actor || activeActor || "" },
    flankMode: false,
    wings: [null, null],
  };
}
