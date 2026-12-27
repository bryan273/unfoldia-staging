import { requireThat, prose, safeId, digest } from "../forge/contracts.js";
export const types = [
  "background",
  "character_expression",
  "key_cg",
  "motion",
  "video_cutscene",
];
export function briefs(pkg, ch, assets) {
  const ids = new Set(),
    result = [];
  for (const a of assets) {
    const s = ch.scenes.find((x) => x.sceneId === a.sceneId);
    requireThat(
      s &&
        safeId(a.assetId) &&
        !ids.has(a.assetId) &&
        a.characterIds.every((id) => s.characterPresence.includes(id)) &&
        prose(a.promptBrief) &&
        /^\d+:\d+$/.test(a.aspectRatio),
      "asset",
    );
    ids.add(a.assetId);
    requireThat(a.disposition === "generate_new", "reference");
    result.push(makeAsset(pkg, ch, s, a.assetType, a));
  }
  for (const s of ch.scenes)
    for (const type of types) {
      const found = result.filter(
        (a) => a.sceneId === s.sceneId && a.type === type,
      );
      if (!found.length) result.push(makeAsset(pkg, ch, s, type));
    }
  return result;
}
function makeAsset(pkg, ch, s, type, a) {
  const required =
    type === "background" ||
    type === s.sceneType ||
    (type === "key_cg" && s.sceneType === "cinematic_cg") ||
    (type === "character_expression" && s.characterPresence.length > 0);
  const time = new Date().toISOString();
  return {
    assetId: a?.assetId || type + "_" + s.sceneId,
    version: 1,
    type,
    storyId: pkg.id,
    chapterId: ch.chapterId,
    sceneId: s.sceneId,
    owner: pkg.owner,
    characterIds: a?.characterIds || [],
    environment: s.environment,
    brief: a?.promptBrief || "",
    artReferences: [],
    camera: s.environment.cameraMove,
    aspect: a?.aspectRatio || "16:9",
    size: type === "character_expression" ? [900, 1200] : [1920, 1080],
    lighting: s.environment.timeOfDay,
    motion: s.environment.cameraMove,
    disposition: a?.disposition || (required ? "generate_new" : "not_required"),
    justification: required || a ? "" : "No " + type + " cue in scene",
    provider: null,
    params: {},
    createdAt: time,
    updatedAt: time,
    promptVersion: 1,
    fileHash: null,
    usage: [s.sceneId],
    accessibility: { alt: "", captions: [] },
    reviewTrail: [],
    status: a ? "prompt_ready" : "planned",
  };
}
export function references(ch) {
  const scenes = {},
    assets = {};
  for (const a of ch.assets || [])
    for (const id of a.usage) {
      (assets[a.assetId] ??= []).push(id);
      (scenes[id] ??= []).push(a.assetId);
    }
  return { scenes, assets };
}
export function blockers(pkg) {
  const errors = new Set();
  if (!pkg.continuityPassed) errors.add("continuity");
  if (
    pkg.portraitOptions.length !== 8 ||
    pkg.portraitOptions.some((p) => !p.reviewReceipt)
  )
    errors.add("portraits");
  for (const ch of pkg.chapters) {
    const ids = new Set(),
      ref = references(ch);
    for (const s of ch.scenes) {
      for (const type of types) {
        const matches = ch.assets.filter(
          (a) => a.type === type && a.usage.includes(s.sceneId),
        );
        if (!matches.length) errors.add("coverage");
        if (
          type === "character_expression" &&
          s.characterPresence.some(
            (id) =>
              !matches.some(
                (a) =>
                  a.characterIds.includes(id) &&
                  a.expressions?.includes(
                    s.beats.find((b) => b.speakerId === id)?.emotion ||
                      "neutral",
                  ),
              ),
          )
        )
          errors.add("expression");
        if (
          (type === "background" ||
            type === s.sceneType ||
            (type === "key_cg" && s.sceneType === "cinematic_cg")) &&
          !matches.some((a) => a.disposition !== "not_required")
        )
          errors.add("required");
      }
    }
    for (const a of ch.assets) {
      if (
        ids.has(a.assetId) ||
        a.owner !== pkg.owner ||
        a.storyId !== pkg.id ||
        a.chapterId !== ch.chapterId ||
        !ref.assets[a.assetId]?.includes(a.sceneId) ||
        a.usage.some((id) => !ch.sceneIds.includes(id))
      )
        errors.add("reference");
      ids.add(a.assetId);
      if (a.disposition === "not_required") {
        if (!prose(a.justification)) errors.add("reason");
        continue;
      }
      if (
        !["approved", "published"].includes(a.status) ||
        !a.reviewTrail.at(-1)?.receipt ||
        !a.provider ||
        !a.bytes ||
        !a.promptVersion ||
        !a.version ||
        !a.fileHash?.match(/^[a-f0-9]{64}$/) ||
        !a.accessibility.alt
      )
        errors.add("art");
      if (a.disposition !== "generate_new" && !a.artReferences.length)
        errors.add("source");
      if (
        a.type === "video_cutscene" &&
        !["en", "zh", "vi"].every((l) => a.accessibility.captions.includes(l))
      )
        errors.add("captions");
    }
  }
  return [...errors];
}
export function reviseAsset(asset, note) {
  requireThat(prose(note, 500), "note");
  const { history = [], ...old } = asset;
  return {
    ...old,
    version: old.version + 1,
    promptVersion: old.promptVersion + 1,
    status: "planned",
    provider: null,
    fileHash: null,
    bytes: 0,
    reviewTrail: [],
    history: [...history, structuredClone(old)],
    note,
    updatedAt: new Date().toISOString(),
  };
}
export async function transition(a, status, authority) {
  const next = {
    planned: "prompt_ready",
    prompt_ready: "generating",
    generating: "generated",
    generated: "review",
    review: "approved",
    approved: "published",
  };
  requireThat(
    next[a.status] === status ||
      status === "archived" ||
      (status === "failed" && a.status === "generating"),
    "lifecycle",
  );
  const out = structuredClone(a);
  if (status === "prompt_ready") requireThat(prose(a.brief));
  if (["generating", "generated", "approved", "published"].includes(status)) {
    const hash = await digest(a);
    const proof = await authority?.verify?.(hash, status);
    requireThat(
      proof?.digest === hash && prose(proof.receipt) && proof.status === status,
      "authority",
    );
    if (status === "generated") {
      requireThat(
        proof.bytes > 0 &&
          /^[a-f0-9]{64}$/.test(proof.fileHash) &&
          proof.provider,
        "provider",
      );
      Object.assign(out, {
        bytes: proof.bytes,
        fileHash: proof.fileHash,
        provider: proof.provider,
      });
    }
    if (status === "approved")
      requireThat(proof.human === true && proof.reviewer, "human");
    out.reviewTrail.push(proof);
  }
  return { ...out, status, updatedAt: new Date().toISOString() };
}
