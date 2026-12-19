import { check } from "./reducer.js";

export async function resolve(media, key, variant) {
  check(/^[a-z0-9_-]+(?:\.[a-z0-9_-]+)+$/.test(key), "asset");
  const record = await media?.resolve(key, variant);
  const src = typeof record === "string" ? record : record?.src || record?.url;
  check(
    src &&
      (!record.status || ["approved", "published"].includes(record.status)) &&
      !/(?:^|[\\/])\.\.|%2e|%5c|%2f|\\/i.test(src),
    "asset",
  );
  const url = new URL(src, document.baseURI);
  check(
    url.origin === location.origin &&
      /^https?:$/.test(url.protocol) &&
      !url.username &&
      !url.password,
    "asset",
  );
  return { url: url.href, boxes: record.criticalBoxes };
}
export async function decode(media, key, alt = "") {
  const { url, boxes } = await resolve(media, key);
  const img = new Image();
  img.alt = alt;
  img.dataset.asset = key;
  img.src = url;
  await img.decode();
  check(img.naturalWidth, "asset");
  return { img, boxes };
}
export function plate(scene) {
  const m = scene.assetManifest;
  const tall = matchMedia("(max-aspect-ratio: 82/100)").matches;
  return m.illustration
    ? tall
      ? m.illustrationTall || m.illustration.replace(/-wide$/, "-tall")
      : m.illustration
    : (tall && m.backgroundTall) || m.background;
}
export async function firstFrame(media, p, chapterId) {
  const c = p.chapters.find((c) => c.chapterId === chapterId);
  const s = c?.scenes.find((s) => s.sceneId === c.startSceneId);
  check(s, "frame");
  await decode(media, plate(s));
}
export async function performer(media, p, r, id, emotion) {
  const player = id === "player";
  const prefix =
    (p.isSampleDemo ? "samples." : "private.") + (p.assetStory || p.id) + ".";
  const base = prefix + (player ? "player." + r.portraitId : "npc." + id);
  const neutral =
    player && p.id === "sample_gala"
      ? prefix + "wardrobe." + r.portraitId + "." + r.outfit + "-stage"
      : base + ".neutral";
  const key =
    emotion === "neutral"
      ? neutral
      : player && p.id === "sample_gala"
        ? neutral + "-" + emotion
        : base + "." + emotion;
  const name = player ? r.name : p.cast.find((n) => n.id === id).name;
  try {
    return (await decode(media, key, name)).img;
  } catch {}
  // Missing art falls back silently to the closest approved expression.
  // data-review is a QA/telemetry hook only and is never shown to players.
  for (const near of nearest[emotion] || []) {
    const alt =
      player && p.id === "sample_gala" ? neutral + "-" + near : base + "." + near;
    try {
      const { img } = await decode(media, alt, name);
      img.dataset.review = emotion;
      return img;
    } catch {}
  }
  const { img } = await decode(media, neutral, name);
  img.dataset.review = emotion;
  console.debug("wi3: expression fallback", id, emotion);
  return img;
}
const nearest = {
  surprised: ["conflicted", "guarded"],
  blush: ["warm"],
  sorrow: ["guarded", "conflicted"],
  determined: ["guarded"],
  conflicted: ["guarded"],
};
