import { el, btn, sheet, translate } from "./ui.js";
import { current, letters, previewAdapter } from "./reducer.js";
import { storyFor } from "./commands.js";
import { decode, performer, plate } from "./media.js";
import { boutique } from "./boutique.js";
import { journal } from "./journal.js";
import { cinema } from "./cinema.js";
export { openStore, guestOwner } from "./store.js";
export { previewAdapter, practiceAdapter, reduceEpisode } from "./reducer.js";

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
  progress.setAttribute("aria-label", "Chapter progress");
  title.id = "chapter";
  tools.setAttribute("aria-label", "Episode tools");
  reader.setAttribute("aria-label", "Current passage");
  const exit = btn(t(innerWidth < 760 ? "Save" : "Exit & Save"), saveExit),
    bonds = btn(t("Bonds"), () => journal(root, p, r, media, t)),
    log = btn(t("Story Log"), () => journal(root, p, r, media, t, true)),
    pause = btn("Ⅱ", pauseMenu);
  exit.setAttribute("aria-label", t("Exit & Save"));
  pause.setAttribute("aria-label", t("Pause"));
  tools.append(bonds, log, pause);
  hud.append(exit, title, tools);
  const go = btn(
    t("Continue"),
    () =>
      send(
        offset ? "advance" : terminal ? "complete" : "advance",
        offset ? { offset } : {},
      ),
    "action",
  );
  footer.append(position, go);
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
    unsubscribe;
  let loaded = false;
  hud.hidden = reader.hidden = true;
  function dispose() {
    if (signal.aborted) return;
    lifetime.abort();
    film?.abort();
    off?.();
    unsubscribe?.();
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
    const d = sheet(
      root,
      reason === "stale" ? "Progress changed" : "Could not continue",
      t,
    );
    d.append(
      el(
        "p",
        {
          exhausted:
            "No free chapters left. Replay unlocked chapters until " +
            data?.resetAt,
          offline: "Offline. Reconnect to save decisions.",
          stale: "Another session saved a new checkpoint.",
          asset: "Artwork needs review. Your place is saved.",
          pending: "Save pending. Reconnect to retry.",
          storage: "This session cannot be saved.",
        }[reason] ||
          "No change confirmed. Check your connection and try again.",
      ),
      btn(
        reason === "stale" ? "Resume current" : t("Retry"),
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
        btn("Fork from saved checkpoint", async () => {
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
  function pauseMenu() {
    if (!r || busy) return;
    const d = sheet(root, t("Pause"), t);
    d.append(
      el(
        "p",
        preview
          ? "Private preview"
          : data.mode === "device"
            ? t("Saved on this device") +
              ". Clearing browser data removes these saves. No cross-device sync."
            : "Integration session",
      ),
      btn(t("Resume"), () => d.close(), "action"),
      btn(t("Large type"), () => {
        root.dataset.large = String(root.dataset.large !== "true");
        d.close();
        layout();
      }),
      btn(t("Restart"), () => {
        const confirm = el("section");
        confirm.append(
          el("p", "Start a new free run and keep this one?"),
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
      r = run;
      p = preview ? adapter.revision : storyFor(data, id, r.packageVersion);
      await draw(seq);
    } catch {
      if (seq === generation) failure("storage");
    }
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
          send("inspect", { id: x.id });
        },
        "action",
      ),
    );
    decode(media, x.asset, x.label)
      .then(({ img }) => body.append(img))
      .catch(() => (body.textContent = "Illustration under review"));
  }
  async function draw(seq) {
    const { chapter, scene, beat, next, choices, hotspots } = current(p, r);
    const finished = r.status === "completed",
      decision = !finished && choices.length > 0,
      video = scene.sceneType === "video_cutscene";
    terminal = !!scene.outcome && !next;
    const speaker = p.cast.find((a) => a.id === beat.speakerId);
    const key = plate(scene);
    const cast =
      finished || scene.assetManifest.illustration
        ? []
        : [
            ...new Set(
              [
                beat.speakerId,
                ...scene.presence,
                ...(speaker && scene.presence.length === 1 ? ["player"] : []),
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
      sceneId: r.sceneId,
      beatId: r.beatId,
      mode,
      genre: p.genre,
      light: scene.time,
      shot: beat.shot,
      phase: "ready",
    });
    reader.hidden = hud.hidden = video;
    title.textContent = "Ch. " + chapter.order + " · " + chapter.title;
    progress.max = chapter.scenes.length;
    progress.value = finished
      ? progress.max
      : new Set(r.history.map((x) => x.sceneId)).size;
    title.append(progress);
    status.textContent = preview
      ? "Private preview"
      : data.offline
        ? "Offline"
        : actors.querySelector("[data-review]")
          ? "Expression under review"
          : data.mode === "device"
            ? t("Saved on this device")
            : "Integration session";
    root.querySelector(".hotspots")?.remove();
    passage.replaceChildren();
    passage.scrollTop = 0;
    offset = null;
    layout = () => {};
    footer.hidden = decision || finished;
    position.replaceChildren();
    go.disabled = false;
    if (video) {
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
      const a = el("article", null, "recap"),
        list = el("ul", null, "visited"),
        nav = el("nav");
      for (const x of r.history.filter((x) => x.id))
        list.append(el("li", x.text));
      nav.append(
        btn(t("Return to story"), back),
        btn(t("Replay free"), () => send("begin"), "action"),
      );
      a.append(
        el("h2", r.outcome),
        el(
          "p",
          p.isSampleDemo ? t("End of playable sample") : "Chapter complete",
        ),
        list,
        nav,
      );
      passage.append(a);
    } else if (decision) {
      const a = el("section", null, "decision"),
        ol = el("ol");
      a.append(el("h2", beat.text), ol);
      choices.forEach((x, i) => {
        const li = el("li"),
          b = btn("", () => send("choose", { id: x.id }), "option");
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
      let line = el("p"),
        a;
      if (speaker) {
        a = el("article", null, "speech");
        const head = el("header");
        head.append(
          el("strong", speaker.name, "speaker"),
          el("span", speaker.role || "", "role"),
          el(
            "span",
            r.relationships[speaker.id].trust ? "Trust growing" : "",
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
      if (scene.wardrobeOptions && !preview)
        position.append(
          btn(t("Wardrobe"), () =>
            boutique(root, r, scene, data, media, t, send),
          ),
        );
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
        if (!scene.wardrobeOptions)
          position.textContent = r.page || offset ? "Page " + (r.page + 1) : "";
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
      (decision || finished ? passage.querySelector("button") : go)?.focus({
        preventScroll: true,
      });
    loaded = true;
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
  off = store?.subscribe((snapshot) => {
    if (!snapshot) return dispose();
    if (data && !busy && snapshot.revision > data.revision) failure("stale");
  });
  load();
  return dispose;
}
