import { samplesFor, getLang } from "./samples.js";
import { validateStoryPackage, sampleIds } from "./dreamlife-schemas.js";
export { validateStoryPackage };
export * from "./eligibility.js";
// Story 03 is the flagship node-graph story. It keeps its own loader and is
// listed beside the sample packages, never inside listStories().
export { META as story03, STORY_ID as story03Id } from "./stories/story03_loader.js";
import { META as S03_META } from "./stories/story03_loader.js";
export function featuredStories(lang = "en") {
  const l = ["vi", "en", "zh", "id"].includes(lang) ? lang : "en";
  return [{ id: S03_META.id, genre: S03_META.genre, title: S03_META.title[l],
    premise: S03_META.premise[l], plannedChapters: S03_META.totalChapters, flagship: true }];
}
function records(owner) {
  const privateRecords =
    owner?.id && Array.isArray(owner.packages)
      ? owner.packages.filter(
          (s) =>
            s?.owner === owner.id &&
            !sampleIds.includes(s.id) &&
            !validateStoryPackage(s).length,
        )
      : [];
  // Built-in samples follow the active app language; IDs and versions never change.
  return samplesFor(getLang()).concat(privateRecords);
}
export function listStories(query = {}, owner) {
  const latest = new Map();
  for (const s of records(owner)) {
    if (s.status !== "published" || (query.genre && query.genre !== s.genre))
      continue;
    latest.set(s.id, {
      id: s.id,
      title: s.title,
      genre: s.genre,
      premise: s.premise,
      cover: s.cover,
      hero: s.hero,
      heroTall: s.heroTall,
      contentNotes: s.contentNotes,
      plannedChapters: s.plannedChapters,
      playable: s.chapters.length,
      isSampleDemo: s.isSampleDemo,
      updatedAt: s.updatedAt || "",
    });
  }
  const rows = [...latest.values()];
  return query.sort === "recent"
    ? rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    : rows;
}
export function getStory(id, revision, owner) {
  const story = records(owner).findLast(
    (s) =>
      s.id === id &&
      (!revision || s.packageVersion === revision) &&
      s.status === "published",
  );
  return story ? structuredClone(story) : null;
}
