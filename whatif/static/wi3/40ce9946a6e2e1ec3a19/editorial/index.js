// Editorial Sidecar Registry for What If? V3 (Wave 1B Lane N).
// Non-destructively supplies runtime-verified 1-2 line choice briefs, Vietnamese
// joined-word / CJK-leak cleanup, Honest Canonical Character Dossier, and W2
// unlocked comic-moment gallery helpers without mutating pack JSONs or Story 03.
// Zero em dashes (U+2014).

import { fastHashHex } from "../episode/w2_pass5_presentation.js";
import { CHOICE_BRIEFS_BY_STORY, CHOICE_BRIEFS_SCHEMA_VERSION } from "./choice_briefs_data.js";
import { cleanW2VietnameseText, VI_TYPO_TOKEN_FIXES } from "./vi_clean.js";
import {
  renderCanonicalDossierCard,
  resolveHarmonizedMcAsset,
  collectW2GalleryMoments,
} from "./dossier.js";

export {
  CHOICE_BRIEFS_BY_STORY,
  CHOICE_BRIEFS_SCHEMA_VERSION,
  cleanW2VietnameseText,
  VI_TYPO_TOKEN_FIXES,
  renderCanonicalDossierCard,
  resolveHarmonizedMcAsset,
  collectW2GalleryMoments,
};

export function hashText(rawText) {
  return fastHashHex(String(rawText ?? "").trim());
}

export function verifySourceHash(rawText, expectedHashOrList) {
  if (!expectedHashOrList) return true;
  const actual = hashText(rawText);
  const cleaned = hashText(cleanW2VietnameseText(String(rawText ?? "")));
  if (Array.isArray(expectedHashOrList)) {
    return expectedHashOrList.includes(actual) || expectedHashOrList.includes(cleaned);
  }
  const target = String(expectedHashOrList);
  return actual === target || cleaned === target;
}

/**
 * Look up a verified 1-2 line editorial choice brief for a W2 story option.
 * Returns { brief, sourceHash, verified } or null when unavailable or language/hash mismatches.
 */
export function getChoiceBrief(args = {}) {
  const { storyId, choiceId, lang = "vi", rawText = "", nodeId = "" } = args;
  const custom =
    typeof globalThis !== "undefined" &&
    globalThis.window?.__wi3Editorial &&
    globalThis.window.__wi3Editorial !== editorialApi
      ? globalThis.window.__wi3Editorial
      : null;
  if (custom && typeof custom.getChoiceBrief === "function") {
    const customRes = custom.getChoiceBrief(args);
    if (customRes) return customRes;
  }
  if (!storyId || !choiceId) return null;
  const storyMap = CHOICE_BRIEFS_BY_STORY[storyId];
  if (!storyMap) return null;
  const compKey = nodeId ? `${nodeId}::${choiceId}` : "";
  const rec = (compKey && storyMap[compKey]) || storyMap[choiceId] || null;
  if (!rec) return null;

  const normLang = String(lang || "vi").slice(0, 2).toLowerCase();
  let candidate = null;
  if (normLang === "id" && rec.id) {
    candidate = rec.id;
  } else if (normLang === "en" && rec.en) {
    candidate = rec.en;
  } else if (normLang === "zh" && rec.zh) {
    candidate = rec.zh;
  } else if (normLang === "vi") {
    candidate = rec.vi || null;
  } else {
    // When a story has no locale overlay for normLang, w2_loader falls back to Vietnamese text.
    // Verify hash against rawText: if rawText is still the Vietnamese source string, use rec.vi!
    if (rawText && Array.isArray(rec.h) && verifySourceHash(rawText, rec.h)) {
      candidate = rec.vi || null;
    }
  }

  if (!candidate || typeof candidate !== "string") return null;
  const full = String(rawText ?? "").trim();
  if (full && Array.isArray(rec.h) && rec.h.length > 0) {
    if (!verifySourceHash(full, rec.h)) {
      return null;
    }
  }
  if (full && candidate.trim() === full) return null;

  return {
    brief: candidate.trim(),
    sourceHash: rec.h || rec.sha12 || null,
    verified: true,
  };
}

const editorialApi = Object.freeze({
  schemaVersion: CHOICE_BRIEFS_SCHEMA_VERSION,
  getChoiceBrief,
  verifySourceHash,
  hashText,
  cleanW2VietnameseText,
  renderCanonicalDossierCard,
  resolveHarmonizedMcAsset,
  collectW2GalleryMoments,
});

if (typeof globalThis !== "undefined" && globalThis.window && !globalThis.window.__wi3Editorial) {
  globalThis.window.__wi3Editorial = editorialApi;
}

export default editorialApi;
