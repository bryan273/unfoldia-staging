import { el, btn, sheet, translate } from "./ui.js";
import { current, letters, previewAdapter } from "./reducer.js";
import { storyFor } from "./commands.js";
import { decode, performer, plate } from "./media.js";
import { boutique, wardrobeFor, pendingLook } from "./boutique.js";
import { journal, AXES } from "./journal.js";
import { cinema } from "./cinema.js";
import { sound } from "./audio.js";
import { words, formatReset } from "../catalogue/quota.js";
export { openStore, guestOwner } from "./store.js";
export { previewAdapter, practiceAdapter, reduceEpisode } from "./reducer.js";

// Visual-novel pacing. Auto waits for reading time; Skip only moves through
// narrative beats and always stops at choices, clues and endings.
const AUTO = { base: 1600, perLetter: 38, min: 2200, max: 9000 };
const SKIP_MS = 140;
const REWIND_LIMIT = 12;
const cjk = /[぀-ヿ㐀-鿿가-힯]/;
// Expected beats still ahead: the mean over branches of each remaining route.
export function remaining(chapter, scene, beat) {
  const byId = new Map(chapter.scenes.map((s) => [s.sceneId, s])),
    memo = new Map();
  const exits = (s) =>
    [s.nextSceneId, ...(s.choices || []).map((c) => c.targetSceneId)].filter(
      (id) => id && byId.has(id),
    );
  function rest(id, seen) {
    if (memo.has(id)) return memo.get(id);
    if (seen.has(id)) return 0;
    const s = byId.get(id),
      out = exits(s);
    seen.add(id);
    const v =
      s.beats.length +
      (out.length
        ? out.reduce((n, x) => n + rest(x, seen), 0) / out.length
        : 0);
    seen.delete(id);
    memo.set(id, v);
    return v;
  }
  const out = exits(scene),
    after = Math.max(0, scene.beats.length - scene.beats.indexOf(beat) - 1);
  return (
    after +
    (out.length
      ? out.reduce((n, x) => n + rest(x, new Set([scene.sceneId])), 0) /
        out.length
      : 0)
  );
}
// Beat entries since the last committed choice or clue, excluding the live beat.
// Rewinding never crosses a commit, so choices and receipts stay untouched.
export function rewindable(p, r) {
  const chapter = p.chapters.find((c) => c.chapterId === r.chapterId);
  const out = [];
  let live = false;
  for (let i = r.history.length - 1; i >= 0; i--) {
    const x = r.history[i];
    if (x.id) break;
    if (!live && x.beatId === r.beatId && x.sceneId === r.sceneId) {
      live = true;
      continue;
    }
    const scene = chapter?.scenes.find((s) => s.sceneId === x.sceneId);
    if (!x.beatId || !scene || scene.sceneType === "video_cutscene") continue;
    out.unshift(i);
    if (out.length >= REWIND_LIMIT) break;
  }
  return out;
}
const floors = new Map();
let style;
function css() {
  return (style ??= new Promise((ok, fail) => {
    const link = el("link");
    link.rel = "stylesheet";
    link.href = new URL("./stage.css", import.meta.url);
    link.onload = ok;
    link.onerror = fail;
    document.head.append(link);
  }));
}
export function fit(pane, line, beat, start) {
  const chars = letters(beat.text),
    tail = chars.slice(start);
  function fits(n) {
    line.textContent = tail.slice(0, n).join("");
    return pane.scrollHeight <= pane.clientHeight + 1;
  }
  if (fits(tail.length)) return;
  let lo = 0,
    hi = tail.length;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  const prefix = tail.slice(0, lo).join("");
  const sentence = prefix.match(
    /^.*[.!?。！？](?:\s+|(?=[^\x00-\x7F]))/su,
  )?.[0];
  const word = prefix.match(/^.*\s+/su)?.[0];
  const part = sentence || word || prefix || tail[0];
  line.textContent = part;
  return start + letters(part).length;
}
export function mount(host, route, ctx) {
  // Story 03 and W2 Dreamlife campaigns run the node-graph player, loaded on demand.
  if ((route.id === "story03" || /^w2_[a-z0-9_]+$/.test(route.id || "")) && route.name === "play")
    return import("./s03_player.js").then((m) => m.mountS03(host, route, ctx));
  const lifetime = new AbortController(),
    { signal } = lifetime;
  const lang = (ctx.lang || document.documentElement.lang || "en").split(
      "-",
    )[0],
    t = translate(lang);
  const id = route.id,
    preview = route.name === "preview" || route.name === "dreamlife-preview";
  const store = preview ? null : ctx.store,
    media = ctx.media;
  const root = el("section", null, "wi3 episode"),
    env = el("div", null, "environment"),
    actors = el("div", null, "actors"),
    hud = el("header", null, "scene-hud"),
    reader = el("section", null, "reader"),
    passage = el("div", null, "passage"),
    footer = el("footer"),
    position = el("span", null, "position"),
    status = el("output", null, "save-status");
  root.setAttribute("aria-labelledby", "chapter");
  env.setAttribute("aria-hidden", "true");
  const buffers = ["a", "b"].map((x) => {
    const b = el("picture");
    b.dataset.buffer = x;
    env.append(b);
    return b;
  });
  env.append(el("div", null, "grade"));
  const title = el("h1", null, "hud"),
    tools = el("nav"),
    progress = el("progress");
  progress.setAttribute("aria-label", t("Chapter progress"));
  title.id = "chapter";
  tools.setAttribute("aria-label", t("Episode tools"));
  reader.setAttribute("aria-label", t("Current passage"));
  const narrow = matchMedia("(max-width: 759px)");
  const exit = btn("", saveExit),
    bonds = btn(t("Bonds"), () => {
      stopSkip();
      journal(root, p, r, media, t);
    }),
    log = btn(t("Story Log"), () => {
      stopSkip();
      journal(root, p, r, media, t, true, {
        indices: rewindable(p, r),
        open: (i) => {
          setPace(null);
          rewind = i;
          redraw();
        },
      });
    }),
    mute = btn(
      "♪",
      () => {
        sound.setMuted(!sound.muted);
        if (!sound.muted) sound.sfx("ui");
      },
      "hud sound",
    ),
    pause = btn("Ⅱ", pauseMenu);
  // The label follows rotation and resizing, not just the size at mount.
  const exitLabel = () =>
    (exit.textContent = t(narrow.matches ? "Save" : "Exit & Save"));
  exitLabel();
  narrow.addEventListener("change", exitLabel, { signal });
  exit.setAttribute("aria-label", t("Exit & Save"));
  pause.setAttribute("aria-label", t("Pause"));
  mute.setAttribute("aria-label", t("Sound"));
  function paintSound(muted = sound.muted) {
    mute.dataset.muted = String(muted);
    mute.setAttribute("aria-pressed", String(!muted));
    mute.title = t(muted ? "Sound off" : "Sound on");
  }
  paintSound();
  const soundOff = sound.subscribe(paintSound);
  tools.append(bonds, log, mute, pause);
  hud.append(exit, title, tools);
  const go = btn(t("Continue"), proceed, "action");
  // Back, Auto and Skip sit beside Continue, like any visual novel reader.
  const controls = el("nav", null, "vn"),
    control = (glyph, label, fn) => {
      const b = btn("", fn, "vn-control");
      b.append(el("span", glyph, "glyph"), el("span", t(label), "label"));
      b.setAttribute("aria-label", t(label));
      b.title = t(label);
      b.dataset.control = label.toLowerCase();
      return b;
    };
  const backBtn = control("‹", "Back", stepBack),
    autoBtn = control("▷", "Auto", () => setPace(auto ? null : "auto")),
    skipBtn = control("»", "Skip", () => setPace(skip ? null : "skip"));
  controls.setAttribute("aria-label", t("Reader controls"));
  autoBtn.setAttribute("aria-pressed", "false");
  skipBtn.setAttribute("aria-pressed", "false");
  controls.append(backBtn, autoBtn, skipBtn);
  footer.append(controls, position, go);
  reader.append(passage, footer);
  root.append(env, actors, hud, reader, status);
  host.dataset.view = "play";
  host.replaceChildren(root);
  let p,
    r,
    data,
    adapter,
    offset,
    terminal,
    buffer = 0,
    generation = 0,
    busy = false,
    layout = () => {},
    film,
    off,
    unsubscribe,
    // VN reader state. `rewind` is a history index shown read-only.
    rewind = null,
    auto = false,
    skip = false,
    tick = 0,
    pace = {},
    line = null;
  let loaded = false;
  hud.hidden = reader.hidden = true;
  function dispose() {
    if (signal.aborted) return;
    lifetime.abort();
    clearTimeout(tick);
    film?.abort();
    off?.();
    unsubscribe?.();
    soundOff();
    sound.stop();
    root.remove();
  }
  ctx.signal?.addEventListener("abort", dispose, { once: true });
  unsubscribe = ctx.identity.subscribe(dispose);
  const back = () =>
    preview
      ? ctx.returnToNode?.(route)
      : ctx.navigate("#/dreamlife/story/" + id);
  function failure(reason) {
    if (signal.aborted) return;
    film?.abort();
    const existing = root.querySelector("dialog");
    if (existing) existing.close();
    stopSkip();
    const d = sheet(
      root,
      t(reason === "stale" ? "Progress changed" : "Could not continue"),
      t,
    );
    d.append(
      el(
        "p",
        {
          exhausted: (() => {
            const at = formatReset(data?.resetAt, undefined, data?.zone);
            return at ? words().blockedFull(at) : words().blocked;
          })(),
          offline: t("Offline. Reconnect to save decisions."),
          stale: t("Another session saved a new checkpoint."),
          asset: t("Artwork needs review. Your place is saved."),
          pending: t("Save pending. Reconnect to retry."),
          storage: t("This session cannot be saved."),
        }[reason] ||
          t("No change confirmed. Check your connection and try again."),
      ),
      btn(
        t(reason === "stale" ? "Resume current" : "Retry"),
        async () => {
          d.close();
          try {
            if (!preview) await store.resume();
            await load();
          } catch {
            failure("storage");
          }
        },
        "action",
      ),
      btn(t("Return to story"), back),
    );
    if (reason === "stale" && r && !r.parent) {
      const saved = r;
      d.append(
        btn(t("Fork from saved checkpoint"), async () => {
          d.close();
          try {
            busy = true;
            const latest = await store.read();
            const result = await store.fork({
              commandId: crypto.randomUUID(),
              storyId: id,
              runId: saved.runId,
              expectedRevision: latest.revision,
              fromSeq: saved.seq,
            });
            if (result.error) failure(result.error);
            else await load();
          } catch {
            failure("storage");
          } finally {
            busy = false;
          }
        }),
      );
    }
  }
  async function send(action, value = {}) {
    if (busy || signal.aborted) return { error: "busy" };
    busy = true;
    clearTimeout(tick);
    rewind = null;
    const cosmetic = ["confirmPurchase", "equip"].includes(action);
    try {
      let result;
      if (preview) {
        const checkpoint =
          action === "begin" ? adapter.replay() : adapter.send(action, value);
        result = { checkpoint };
      } else {
        result = await store[action]({
          commandId: crypto.randomUUID(),
          storyId: id,
          expectedRevision: data.revision,
          ...(action === "begin"
            ? {
                packageVersion: r.packageVersion,
                chapterId: r.chapterId,
                portraitId: r.portraitId,
                name: r.name,
                prefs: r.prefs,
              }
            : { runId: r.runId }),
          ...value,
        });
      }
      if (signal.aborted) return { error: "session" };
      if (result.error) {
        if (!cosmetic) failure(result.error);
        return result;
      }
      if (action !== "pause") await load();
      return result;
    } catch {
      failure("storage");
      return { error: "storage" };
    } finally {
      busy = false;
    }
  }
  async function saveExit() {
    if (preview) return back();
    const result = await send("pause");
    if (!result.error && !signal.aborted) back();
  }
  function openWardrobe() {
    const options = wardrobeFor(current(p, r).chapter);
    if (!options) return;
    stopSkip();
    boutique({ root, r, options, data, media, t, send });
  }
  const dressable = () =>
    !preview &&
    p?.id === "sample_gala" &&
    r?.status === "active" &&
    !!wardrobeFor(current(p, r).chapter);
  function pauseMenu() {
    if (!r || busy) return;
    stopSkip();
    const d = sheet(root, t("Pause"), t);
    const soundToggle = btn(t(sound.muted ? "Sound off" : "Sound on"), () => {
      sound.setMuted(!sound.muted);
      soundToggle.textContent = t(sound.muted ? "Sound off" : "Sound on");
      soundToggle.setAttribute("aria-pressed", String(!sound.muted));
    });
    soundToggle.classList.add("sound");
    soundToggle.setAttribute("aria-pressed", String(!sound.muted));
    d.append(
      el(
        "p",
        preview
          ? t("Private preview")
          : data.mode === "device"
            ? t(
                "Saved on this device. Clearing browser data removes these saves. No cross-device sync.",
              )
            : t("Integration session"),
      ),
      btn(t("Resume"), () => d.close(), "action"),
      soundToggle,
      btn(t("Large type"), () => {
        root.dataset.large = String(root.dataset.large !== "true");
        d.close();
        layout();
      }),
      ...(dressable()
        ? [
            btn(t("Wardrobe"), () => {
              d.close();
              openWardrobe();
            }),
          ]
        : []),
      btn(t("Restart"), () => {
        const confirm = el("section");
        confirm.append(
          el("p", t("Start a new free run and keep this one?")),
          btn(t("Cancel"), () => confirm.remove()),
          btn(
            t("Replay free"),
            () => {
              d.close();
              send("begin");
            },
            "action",
          ),
        );
        d.append(confirm);
        confirm.querySelector("button").focus();
      }),
      btn(t("Exit & Save"), () => {
        d.close();
        saveExit();
      }),
    );
  }
  async function load() {
    const seq = ++generation;
    try {
      await css();
      await document.fonts.ready;
      if (signal.aborted) return;
      let snapshot;
      if (preview) {
        if (!adapter) {
          const draft = await ctx.getPreview?.(route);
          if (
            !draft ||
            draft.revision.id !== id ||
            draft.revision.owner !==
              (ctx.identity.snapshot().owner || ctx.identity.snapshot().id)
          )
            throw Error();
          adapter = previewAdapter(
            draft.revision,
            draft.options,
            draft.onEvent,
          );
        }
        snapshot = { runs: [adapter.read()], active: { [id]: "preview" } };
      } else snapshot = await store.read();
      if (signal.aborted || seq !== generation) return;
      const run = snapshot.runs.find(
        (x) =>
          x.runId === snapshot.active[id] &&
          x.storyId === id &&
          x.status !== "archived",
      );
      if (!preview && snapshot.pending && !snapshot.offline) {
        await store.resume();
        return load();
      }
      if (!run) return back();
      data = snapshot;
      if (r && (r.runId !== run.runId || r.seq !== run.seq)) rewind = null;
      r = run;
      p = preview ? adapter.revision : storyFor(data, id, r.packageVersion);
      await draw(seq);
      wearPending();
    } catch {
      if (seq === generation) failure("storage");
    }
  }
  // A look chosen in the Dossier is worn once the chapter has opened.
  function wearPending() {
    if (!dressable()) return;
    const sku = pendingLook(id);
    if (!sku) return;
    pendingLook(id, null);
    const item = wardrobeFor(current(p, r).chapter).find((x) => x.id === sku);
    if (item && sku !== r.outfit && (!item.cost || data.owned?.includes(sku)))
      setTimeout(() => send("equip", { sku }));
  }
  function inspect(x) {
    const d = sheet(root, x.label, t),
      body = el("figure");
    d.append(
      body,
      el("p", x.text),
      btn(
        t("Collect"),
        () => {
          d.close();
          sound.sfx("clue");
          send("inspect", { id: x.id });
        },
        "action",
      ),
    );
    decode(media, x.asset, x.label)
      .then(({ img }) => body.append(img))
      .catch(() => (body.textContent = t("Illustration under review")));
  }
  async function draw(seq) {
    if (rewind != null && !r.history[rewind]) rewind = null;
    const past = rewind != null ? r.history[rewind] : null;
    // Rewind shows an earlier beat read-only; the saved run never moves.
    const view = past
      ? { ...r, sceneId: past.sceneId, beatId: past.beatId, offset: 0, page: 0 }
      : r;
    const live = current(p, view);
    const { chapter, scene, beat, next } = live;
    const choices = past ? [] : live.choices,
      hotspots = past ? [] : live.hotspots;
    const finished = !past && r.status === "completed",
      decision = !finished && choices.length > 0,
      video = !past && scene.sceneType === "video_cutscene";
    terminal = !past && !!scene.outcome && !next;
    // The player speaks under their chosen name; narration has no badge.
    const speaker =
      beat.speakerId === "player"
        ? { id: "player", name: r.name, role: t("You") }
        : p.cast.find((a) => a.id === beat.speakerId);
    const key = plate(scene);
    const cast =
      finished || scene.assetManifest.illustration
        ? []
        : [
            ...new Set(
              [
                beat.speakerId,
                ...scene.presence,
                // Narration inside a one-on-one scene keeps both people on stage.
                ...(scene.presence.length === 1 ? ["player"] : []),
              ].filter(Boolean),
            ),
          ].slice(0, 2);
    let plateImage, figures;
    try {
      [plateImage, figures] = await Promise.all([
        decode(media, key),
        Promise.all(
          cast.map(async (a, i) => {
            const f = el("figure"),
              speaking = a === beat.speakerId;
            f.dataset.slot = i ? "right" : "left";
            f.dataset.speaking = String(speaking);
            f.dataset.actor = a;
            f.append(
              await performer(
                media,
                p,
                r,
                a,
                speaking ? beat.expression : "neutral",
              ),
            );
            return f;
          }),
        ),
      ]);
    } catch {
      if (seq === generation) failure("asset");
      return;
    }
    if (signal.aborted || seq !== generation) return;
    film?.abort();
    const { img, boxes } = plateImage;
    if (buffers[buffer].firstChild?.dataset.asset !== key) {
      buffers[buffer].classList.remove("lit");
      buffer = 1 - buffer;
      buffers[buffer].replaceChildren(img);
      buffers[buffer].classList.add("lit");
    }
    actors.replaceChildren(...figures);
    const mode = finished
      ? "recap"
      : decision
        ? "decision"
        : speaker
          ? "dialogue"
          : scene.sceneType;
    Object.assign(root.dataset, {
      storyId: id,
      sceneId: view.sceneId,
      beatId: view.beatId,
      rewind: String(!!past),
      mode,
      genre: p.genre,
      light: scene.time,
      shot: beat.shot,
      phase: "ready",
    });
    reader.hidden = hud.hidden = video;
    sound.setGenre(p.genre);
    title.textContent =
      t("Ch. {n}", { n: chapter.order }) + " · " + chapter.title;
    // Progress follows beats read against the expected beats still ahead,
    // and never slides backwards inside one run.
    const at = current(p, r),
      read = r.history.filter((x) => !x.id).length,
      ahead = remaining(chapter, at.scene, at.beat),
      runKey = r.runId + "|" + r.chapterId;
    const ratio = finished
      ? 1
      : Math.max(floors.get(runKey) || 0, read / Math.max(1, read + ahead));
    floors.set(runKey, ratio);
    progress.max = 100;
    progress.value = Math.round(ratio * 100);
    title.append(progress);
    status.textContent = preview
      ? t("Private preview")
      : data.offline
        ? t("Offline")
        : data.mode === "device"
            ? t("Saved on this device")
            : t("Integration session");
    root.querySelector(".hotspots")?.remove();
    passage.replaceChildren();
    passage.scrollTop = 0;
    offset = null;
    layout = () => {};
    footer.hidden = decision || finished;
    footer.prepend(controls);
    position.replaceChildren();
    go.disabled = false;
    line = null;
    const back = rewindable(p, r);
    backBtn.disabled = !(past ? back.indexOf(rewind) > 0 : back.length);
    pace = {
      decision,
      finished,
      video,
      terminal,
      clue: hotspots.length > 0,
      ending: !!scene.outcome,
      rewinding: !!past,
    };
    if (video) {
      // Films halt Auto and end Skip before playback, like choices do.
      schedule();
      film = new AbortController();
      await cinema(
        root,
        scene,
        media,
        lang,
        t,
        () => send("advance"),
        film.signal,
      );
      return;
    }
    if (finished) {
      passage.append(recap(chapter, scene));
    } else if (decision) {
      const a = el("section", null, "decision"),
        ol = el("ol"),
        head = el("header");
      head.append(el("h2", beat.text));
      // Back stays reachable at a decision so the player can reread first.
      if (back.length) head.append(controls);
      a.append(head, ol);
      choices.forEach((x, i) => {
        const li = el("li"),
          b = btn(
            "",
            () => {
              sound.sfx("choice");
              send("choose", { id: x.id });
            },
            "option",
          );
        b.dataset.choice = x.id;
        b.append(
          el("span", i + 1, "index"),
          el("span", x.label, "choice-text"),
          el("span", x.hint || "", "hint"),
        );
        li.append(b);
        ol.append(li);
      });
      passage.append(a);
    } else {
      line = el("p");
      let a;
      if (speaker) {
        a = el("article", null, "speech");
        const head = el("header");
        head.append(
          el("strong", speaker.name, "speaker"),
          el("span", speaker.role || "", "role"),
          el(
            "span",
            r.relationships[speaker.id]?.trust ? t("Trust growing") : "",
            "bond",
          ),
        );
        a.append(head);
        line.className = "line";
      } else if (scene.sceneType === "exploration") {
        a = el("section", null, "search");
        a.append(el("h2", scene.title));
      } else if (
        ["transition", "motion", "cinematic_cg"].includes(scene.sceneType)
      ) {
        a = el("figure", null, "insert");
        line = el("figcaption");
      } else a = el("article", null, "narration");
      a.append(line);
      passage.append(a);
      for (const x of hotspots)
        a.append(
          btn(t("Inspect") + " · " + x.label, () => inspect(x), "inspect-list"),
        );
      if (scene.wardrobeOptions && !past && dressable())
        position.append(btn(t("Wardrobe"), openWardrobe));
      const hot = el("div", null, "hotspots");
      if (hotspots.length && boxes?.clue && !cast.length) {
        const ring = btn("", () => inspect(hotspots[0]), "ring");
        ring.setAttribute("aria-label", hotspots[0].label);
        hot.append(ring);
        root.append(hot);
      }
      layout = () => {
        root.dataset.side = String(
          innerHeight < 540 ||
            parseFloat(getComputedStyle(document.documentElement).fontSize) >=
              26,
        );
        const top = hud.getBoundingClientRect().bottom + 10;
        root.style.setProperty("--clear", top + "px");
        if (hot.firstChild) {
          const [x, y, u, v] = boxes.clue,
            w = innerWidth,
            h = innerHeight,
            s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
          const left =
            (x + u) * 0.5 * s * img.naturalWidth +
            (w - s * img.naturalWidth) * 0.5;
          const cy =
            (y + v) * 0.5 * s * img.naturalHeight +
            (h - s * img.naturalHeight) * 0.45;
          hot.style.left = left + "px";
          hot.style.top = cy + "px";
          hot.hidden =
            cy < top + 25 ||
            cy + 25 > reader.getBoundingClientRect().top ||
            left > w - 26 ||
            left < 26;
        }
        if (past) {
          // Rewound beats are shown whole; the passage scrolls if needed.
          line.textContent = beat.text;
          offset = null;
          const later = back.indexOf(rewind) + 1;
          go.textContent = t(later < back.length ? "Forward" : "Back to now");
          position.textContent = t("Looking back");
          return;
        }
        offset = fit(passage, line, beat, r.offset);
        go.textContent = t(
          offset
            ? "Next page"
            : terminal
              ? "Finish chapter"
              : hotspots.length
                ? "Move on"
                : "Continue",
        );
        if (!scene.wardrobeOptions || !dressable())
          position.textContent =
            r.page || offset ? t("Page {n}", { n: r.page + 1 }) : "";
      };
    }
    root.dataset.side = String(
      innerHeight < 540 ||
        parseFloat(getComputedStyle(document.documentElement).fontSize) >= 26,
    );
    layout();
    root.style.setProperty(
      "--clear",
      hud.getBoundingClientRect().bottom + 10 + "px",
    );
    passage.setAttribute("aria-live", "polite");
    if (!root.querySelector("dialog[open]") && loaded)
      (decision || finished
        ? passage.querySelector(".option") || passage.querySelector("nav button")
        : go
      )?.focus({
        preventScroll: true,
      });
    loaded = true;
    schedule();
  }
  // Continue, Next page, Finish chapter, or Forward while rewinding.
  function proceed() {
    if (rewind != null) {
      const back = rewindable(p, r),
        later = back[back.indexOf(rewind) + 1];
      rewind = later ?? null;
      return redraw();
    }
    if (!skip) sound.sfx(offset ? "page" : "ui");
    return send(
      offset ? "advance" : terminal ? "complete" : "advance",
      offset ? { offset } : {},
    );
  }
  function stepBack() {
    const back = rewindable(p, r);
    if (!back.length) return;
    setPace(null);
    const at = rewind == null ? back.length : back.indexOf(rewind);
    if (at <= 0) return;
    rewind = back[at - 1];
    sound.sfx("page");
    redraw();
  }
  function redraw() {
    if (!r || signal.aborted) return;
    draw(++generation);
  }
  function setPace(mode) {
    auto = mode === "auto";
    skip = mode === "skip";
    autoBtn.setAttribute("aria-pressed", String(auto));
    skipBtn.setAttribute("aria-pressed", String(skip));
    root.dataset.pace = mode || "off";
    if (skip && rewind != null) {
      rewind = null;
      return redraw();
    }
    schedule();
  }
  function stopSkip() {
    if (skip) setPace(null);
    else clearTimeout(tick);
  }
  function readingTime() {
    const text = line?.textContent || "";
    const n = letters(text).length * (cjk.test(text) ? 2.2 : 1);
    return Math.min(
      AUTO.max,
      Math.max(AUTO.min, AUTO.base + n * AUTO.perLetter),
    );
  }
  // Auto pauses at choices, clues, films and open sheets, then resumes.
  // Skip ends itself there, and at endings, so nothing is chosen for the player.
  function schedule() {
    clearTimeout(tick);
    if (!(auto || skip) || signal.aborted || !r) return;
    const halt =
      pace.decision ||
      pace.finished ||
      pace.video ||
      pace.clue ||
      (skip && pace.ending && !pace.rewinding) ||
      (auto && pace.terminal && !offset);
    if (halt) {
      if (skip) setPace(null);
      return;
    }
    tick = setTimeout(
      function fire() {
        if (signal.aborted || !(auto || skip)) return;
        if (busy || root.querySelector("dialog[open]") || reader.hidden) {
          tick = setTimeout(fire, 500);
          return;
        }
        proceed();
      },
      skip ? SKIP_MS : readingTime(),
    );
  }
  // End-of-chapter recap: outcome, bond deltas, clues, untaken paths and the hook.
  function recap(chapter, scene) {
    const a = el("article", null, "recap"),
      notes = chapter.recap || {},
      ending = scene.sceneId.replace(/^end_/, "");
    const section = (title, cls) => {
      const box = el("section", null, cls);
      box.append(el("h3", t(title)));
      a.append(box);
      return box;
    };
    a.append(
      el(
        "small",
        p.isSampleDemo ? t("End of playable sample") : t("Chapter complete"),
      ),
      el("h2", scene.outcome || r.outcome),
      el("p", scene.beats[0]?.text || "", "summary"),
    );
    const bonds = el("ul", null, "bonds");
    for (const n of p.cast) {
      const chips = Object.entries(r.relationships[n.id] || {}).filter(
        ([axis, v]) => v && r.routes[n.id].axes.includes(axis),
      );
      if (!chips.length) continue;
      const li = el("li");
      li.append(el("strong", n.name));
      for (const [axis, v] of chips) {
        const chip = el(
          "span",
          (v > 0 ? "+" : "") + v + " " + t(AXES[axis] || axis),
          "chip",
        );
        chip.dataset.axis = axis;
        chip.dataset.tone = v > 0 ? "up" : "down";
        li.append(chip);
      }
      bonds.append(li);
    }
    if (bonds.children.length) section("Bonds", "recap-bonds").append(bonds);
    const found = el("ul", null, "clues"),
      missed = [];
    for (const [item, label] of Object.entries(notes.clues || {}))
      if (r.inventory.includes(item)) found.append(el("li", label));
      else if (notes.missed?.[item]) missed.push(notes.missed[item]);
    if (found.children.length || missed.length) {
      const box = section("Clues", "recap-clues");
      if (found.children.length) box.append(found);
      // One gentle hint, never the whole answer.
      if (missed.length) box.append(el("p", missed[0], "missed"));
    }
    const final = chapter.scenes.find((s) =>
      (s.choices || []).some((c) => c.id === ending),
    );
    const others = (final?.choices || []).filter((c) => c.id !== ending);
    if (others.length) {
      const box = section("Paths not taken", "recap-paths"),
        list = el("ul");
      for (const c of others) list.append(el("li", c.label));
      box.append(list);
    }
    if (notes.hooks?.[ending])
      section("Next chapter", "recap-hook").append(el("p", notes.hooks[ending]));
    const list = el("ol", null, "visited");
    for (const x of r.history.filter((x) => x.id)) list.append(el("li", x.text));
    if (list.children.length) section("Your choices", "recap-choices").append(list);
    const nav = el("nav");
    nav.append(
      btn(t("Return to story"), back),
      btn(t("Try another path"), () => send("begin")),
      btn(t("Replay free"), () => send("begin"), "action"),
    );
    a.append(nav);
    return a;
  }
  let frame;
  window.addEventListener(
    "resize",
    () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!signal.aborted && r) {
          if (
            plate(current(p, r).scene) !==
            buffers[buffer].firstChild?.dataset.asset
          )
            load();
          else layout();
        }
      });
    },
    { signal },
  );
  root.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && !root.querySelector("dialog[open],.cinema"))
        pauseMenu();
    },
    { signal },
  );
  // Audio may only start after a real gesture; headless or muted stays silent.
  for (const type of ["pointerdown", "keydown"])
    root.addEventListener(type, () => sound.unlock(), { signal });
  off = store?.subscribe((snapshot) => {
    if (!snapshot) return dispose();
    if (data && !busy && snapshot.revision > data.revision) failure("stale");
  });
  load();
  return dispose;
}
