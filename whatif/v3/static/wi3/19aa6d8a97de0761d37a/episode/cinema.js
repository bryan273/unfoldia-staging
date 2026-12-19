import { resolve } from "./media.js";
import { el, btn } from "./ui.js";
export async function cinema(root, scene, media, lang, t, done, signal) {
  const key = scene.assetManifest.video;
  let ended = false;
  const layer = el("section", null, "cinema"),
    v = el("video"),
    caption = el("p", null, "caption"),
    controls = el("nav");
  const finish = () => {
    if (!ended && !signal.aborted) {
      ended = true;
      v.pause();
      done();
    }
  };
  const pause = btn(t("Pause"), () => {
    if (v.paused)
      v.play().catch((e) => {
        if (e.name !== "AbortError") poster();
      });
    else v.pause();
  });
  const skip = btn(t("Skip Cutscene"), finish),
    transcript = el("article");
  let text = scene.beats[0].text;
  function poster() {
    v.pause();
    v.hidden = true;
    caption.hidden = true;
    transcript.replaceChildren(
      el("h2", t("Transcript")),
      el("p", text),
      btn(t("Continue"), finish, "action"),
    );
    transcript.hidden = false;
    controls.hidden = true;
  }
  const language = ["zh", "vi"].includes(lang) ? lang : "en";
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  v.muted = true;
  v.playsInline = true;
  v.preload = "none";
  layer.append(v, caption, controls, transcript);
  transcript.hidden = true;
  controls.append(pause, btn(t("Transcript"), poster), skip);
  signal.addEventListener(
    "abort",
    () => {
      v.pause();
      v.replaceChildren();
      v.removeAttribute("src");
      v.load();
      layer.remove();
    },
    { once: true },
  );
  try {
    if (
      ![
        "video.cutscene_palace_lanterns",
        "video.cutscene_gala_entrance",
      ].includes(key)
    )
      throw Error();
    const [art, lines] = await Promise.all([
      resolve(media, scene.assetManifest.poster),
      resolve(media, key + ".transcript"),
    ]);
    const response = await fetch(lines.url, { signal });
    text = (await response.json())[language].join(" ");
    layer.style.backgroundImage = "url(" + JSON.stringify(art.url) + ")";
    if (motion.matches) poster();
    else {
      v.poster = art.url;
      for (const codec of ["webm", "mp4"]) {
        const source = el("source");
        source.type = "video/" + codec;
        source.src = (await resolve(media, key, codec)).url;
        v.append(source);
      }
      const track = el("track");
      track.kind = "captions";
      track.srclang = language;
      track.src = (await resolve(media, key + "." + language)).url;
      // Cue timing comes from the .vtt file itself. An empty track falls back
      // to the transcript so the caption never goes silent.
      track.onload = () => {
        if (!track.track.cues?.length) return poster();
        update();
      };
      const update = () =>
        (caption.textContent = track.track.activeCues?.[0]?.text || "");
      track.onerror = poster;
      v.append(track);
      track.track.mode = "hidden";
      track.track.oncuechange = update;
      v.onended = finish;
      v.onerror = finish;
      v.onpause = () => (pause.textContent = t("Resume"));
      v.onplay = () => (pause.textContent = t("Pause"));
      document.addEventListener(
        "visibilitychange",
        () => {
          if (document.hidden) v.pause();
        },
        { signal },
      );
      motion.addEventListener("change", poster, { signal });
    }
  } catch {
    poster();
  }
  if (signal.aborted) return;
  root.append(layer);
  if (!v.hidden) {
    skip.focus();
    v.play().catch((e) => {
      if (e.name !== "AbortError") poster();
    });
  } else transcript.querySelector("button").focus();
}
