/**
 * WHAT IF? Dreamlife V3 — Pass 5.1 Reusable W2 Main Character Identity & Wardrobe System.
 *
 * Strictly scoped to W2 stories (never touches frozen Story 03).
 *
 * Principles (Pass 5.1 Section 06):
 *  - Never silently replace a player's selected MC preset with MC_F01 during gameplay.
 *  - Never rewrite frozen narrative text to force an incompatible preset.
 *  - Explicitly report canonical narrative gender/role compatibility in UI & QA surface.
 *  - Support chapter/ending wardrobe progression (e.g. CT-03 high-court/coronation Phoenix regalia)
 *    when matching verified wardrobe assets are present in the story manifest.
 */

const FEMALE_LOCKED_W2_STORIES = Object.freeze({
  w2_ct_03: {
    canonicalGender: "female",
    noteVi: "Lưu ý nguyên tác: Văn bản gốc cố định xưng hô nữ chính (Đích nữ Tạ gia / Vương phi). Mọi hình tượng vẫn giữ nguyên diện mạo bạn chọn xuyên suốt màn chơi.",
    noteEn: "Canonical note: Original script uses fixed female noble titles (Princess Consort). Your chosen appearance is preserved throughout gameplay.",
  },
  w2_w2_018: {
    canonicalGender: "female",
    noteVi: "Lưu ý nguyên tác: Văn bản gốc đặt nhân vật chính trong thân phận nữ sát thủ Hàn Nha.",
    noteEn: "Canonical note: Original script casts the protagonist as female operative Han Nha.",
  },
  w2_s02: {
    canonicalGender: "female",
    noteVi: "Lưu ý nguyên tác: Hợp đồng hôn nhân trong văn bản gốc xưng hô theo vai nữ chính.",
    noteEn: "Canonical note: The marriage contract in the frozen script uses female protagonist terms.",
  },
  w2_w2_043: {
    canonicalGender: "female",
    noteVi: "Lưu ý nguyên tác: Văn bản xuyên sách gốc cố định vai nữ phụ Vương phủ.",
    noteEn: "Canonical note: Original transmigration script uses a female manor protagonist role.",
  },
});

/**
 * Return canonical compatibility metadata for a W2 story + MC preset ID.
 */
export function evaluateW2McCompatibility(storyId, mcId, lang = "vi") {
  const rule = FEMALE_LOCKED_W2_STORIES[storyId] || null;
  const isMalePreset = typeof mcId === "string" && mcId.startsWith("MC_M");
  const isFemalePreset = typeof mcId === "string" && mcId.startsWith("MC_F");
  if (!rule) {
    return {
      compatible: true,
      status: "CANONICAL_COMPATIBLE",
      canonicalGender: "neutral_or_flexible",
      note: "",
    };
  }
  const matches =
    (rule.canonicalGender === "female" && isFemalePreset) ||
    (rule.canonicalGender === "male" && isMalePreset);
  return {
    compatible: matches,
    status: matches ? "CANONICAL_COMPATIBLE" : "NARRATIVE_GENDER_FIXED_VISUAL_PRESERVED",
    canonicalGender: rule.canonicalGender,
    note: matches ? "" : (lang === "vi" ? rule.noteVi : rule.noteEn),
  };
}

/**
 * Resolve the best verified W2 MC asset ID for the player's ACTUAL selected mcId,
 * current chapter/ending wardrobe stage, and emotional expression.
 *
 * Never substitutes MC_F01 when another MC preset is selected!
 */
export function resolveW2McAssetId({ storyId, mcId, expr = "neutral", chapter = 1, ending = null, hasAsset }) {
  if (!mcId || typeof hasAsset !== "function") return null;
  const cleanExpr = expr || "neutral";

  // Story-stage wardrobe progression for CT-03 (court/coronation chapters & endings 1/3)
  if (storyId === "w2_ct_03") {
    const isHighCourt = chapter === 29 || (chapter >= 38 && chapter <= 41 && (!ending || ending === 1 || ending === 3));
    if (isHighCourt) {
      const coronExpr = `${mcId}_coron_${cleanExpr}`;
      if (hasAsset(coronExpr)) return coronExpr;
      const coronBase = `${mcId}_coron`;
      if (hasAsset(coronBase) && (cleanExpr === "neutral" || cleanExpr === "cold")) return coronBase;
    }
  }

  const exactExpr = `${mcId}_${cleanExpr}`;
  if (hasAsset(exactExpr)) return exactExpr;
  const neutralExpr = `${mcId}_neutral`;
  if (hasAsset(neutralExpr)) return neutralExpr;
  if (hasAsset(mcId)) return mcId;
  return null;
}
