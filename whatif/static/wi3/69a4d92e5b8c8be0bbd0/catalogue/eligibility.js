export const groups = {
  playerGender: ["female", "male", "non_binary", "undisclosed"],
  interestedGender: ["men", "women", "everyone", "none", "per_story"],
  romancePreference: ["romance", "friendship", "both", "no_romance"],
};
export const boundaries = ["violence", "horror", "sexual_themes", "grief"];
export function normalizePreferences(input = {}) {
  const result = {};
  for (const [key, values] of Object.entries(groups)) {
    result[key] = values.includes(input?.[key]) ? input[key] : values.at(-1);
  }
  result.boundaries = boundaries.filter(
    (b) => Array.isArray(input?.boundaries) && input.boundaries.includes(b),
  );
  result.customBoundary =
    typeof input?.customBoundary === "string"
      ? input.customBoundary.trim().slice(0, 500)
      : "";
  return result;
}
export function computeRouteCompatibility(story, prefs, overrides = {}) {
  const p = normalizePreferences({ ...prefs, ...overrides });
  return Object.fromEntries(
    story.cast.map((npc) => {
      const interest = p.interestedGender;
      const match =
        interest === "everyone" ||
        (interest === "men" && npc.gender === "male") ||
        (interest === "women" && npc.gender === "female");
      const reason =
        story.permitsRomance !== true ||
        npc.adult !== true ||
        npc.romanceEligible !== true ||
        !npc.supportedRoutes.includes("romance")
          ? "unavailable"
          : p.customBoundary ||
              p.boundaries.some((b) =>
                [...(story.tags || []), ...(npc.tags || [])].includes(b),
              )
            ? "boundary"
            : !["romance", "both"].includes(p.romancePreference)
              ? "mode"
              : !match
                ? "interest"
                : "compatible";
      const eligible = reason === "compatible";
      const routes = npc.supportedRoutes.filter(
        (r) => eligible || r !== "romance",
      );
      return [
        npc.id,
        {
          eligible,
          routes: routes.length ? routes : ["neutral"],
          axes: npc.relationshipDimensions.filter(
            (a) => eligible || !["affection", "intimacy"].includes(a),
          ),
          reason,
        },
      ];
    }),
  );
}
