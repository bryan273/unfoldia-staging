import { genres } from "../catalogue/dreamlife-schemas.js";
import { openPreferences, portraitPicker } from "../catalogue/index.js";
import { draft } from "./repository.js";
import {
  concepts,
  canonical,
  requireThat,
  chapterBody,
  clean,
} from "./contracts.js";
import { requestPlan, requestChapter, approve, invalidate } from "./jobs.js";
import { surface, el, field, button, dialog, radio } from "./ui.js";

function artwork(ctx, id, variant) {
  const p = el("picture");
  Promise.resolve(ctx.media?.resolve("genres." + id, variant))
    .then(async (a) => {
      const src = typeof a === "string" ? a : a?.src || a?.url;
      if (!src || /\.\.|%2e|%5c|\\/i.test(src)) return;
      const url = new URL(src, document.baseURI);
      if (
        url.origin !== location.origin ||
        !url.pathname.endsWith(
          "/genres/" + id + (variant === "sm" ? "-sm" : "") + ".webp",
        )
      )
        return;
      const img = el("img");
      img.alt = "";
      img.src = url.href;
      await img.decode();
      if (!ctx.signal.aborted) p.replaceChildren(img);
    })
    .catch(() => {});
  return p;
}
function changes(a, b, path = "", out = []) {
  if (canonical(a) === canonical(b)) return out;
  if (a && b && typeof a === "object" && typeof b === "object") {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)]))
      if (!["version", "secret", "knowledge"].includes(k))
        changes(a[k], b[k], path + " " + k, out);
  } else out.push([path, a, b]);
  return out;
}
export { requestPlan, requestChapter, promoteChapter } from "./jobs.js";
export { validateContinuity } from "./continuity.js";
export function mount(host, route, context) {
  return surface(
    host,
    context,
    "forge",
    async ({ root, ctx, t, repo, rows, guard }) => {
      const d =
        rows.find((r) => !r.discarded && !r.editorOnly) ||
        draft(
          repo.owner,
          repo.snap.profile?.preferences,
          document.documentElement.lang || "en",
        );
      let job = d.job ? await repo.job(d.job) : null,
        busy = false,
        controller,
        output,
        status,
        compare,
        consent;
      guard();
      const go = (path) => ctx.navigate("#/dreamlife" + path);
      async function act(fn) {
        if (busy) return;
        busy = true;
        try {
          guard();
          await fn();
        } catch (e) {
          if (!ctx.signal.aborted) {
            job = d.job ? await repo.job(d.job) : null;
            guard();
            render();
            output.textContent =
              t.error +
              " · " +
              (/^[a-z0-9_]{1,32}$/i.test(e.message) ? e.message : "invalid");
          }
        } finally {
          busy = false;
        }
      }
      async function save(step = d.step) {
        d.step = step;
        await repo.save(d);
        guard();
      }
      function goto(step) {
        return act(async () => {
          await save(step);
          render();
          root.querySelector("h2")?.focus();
        });
      }
      function send(stage, revisionNote) {
        return act(async () => {
          requireThat(consent.checked, "consent");
          const retry = job && !["ready", "needs_review"].includes(job.status);
          controller = new AbortController();
          const signal = AbortSignal.any([controller.signal, ctx.signal]);
          const form = root.querySelector("form");
          for (const control of root.querySelectorAll("button,input,textarea"))
            control.disabled = true;
          const cancel = button(t.cancel, () => controller.abort());
          form.lastChild.append(cancel);
          try {
            job = await (stage === "plan" ? requestPlan : requestChapter)(
              repo,
              d,
              {
                signal,
                consent: true,
                revisionNote,
                retry,
                progress: (s) => {
                  output.textContent = s;
                  if (status) status.textContent = s;
                },
              },
            );
            guard();
            render();
          } finally {
            controller = null;
          }
        });
      }
      function render() {
        guard();
        const step = d.step,
          v = d.versions.at(-1),
          f = d.form,
          approved = v && v.hash === d.approved;
        root.dataset.phase = String(step);
        root.dataset.genre = f.genre;
        const head = el("header"),
          steps = el("ol", null, "steps"),
          form = el("form", null, "forge-step"),
          work = el("section", null, "workbench"),
          proof = el("aside", null, "proof"),
          footer = el("footer");
        work.setAttribute("aria-labelledby", "step-title");
        proof.setAttribute("aria-label", t.private);
        const changed = () => {
          if (v && canonical(v.form) !== canonical(f) && d.approved) {
            invalidate(d);
            job = null;
          }
        };
        const leave = (path) =>
          act(async () => {
            changed();
            await save();
            go(path);
          });
        head.append(
          button(t.lobby, () => leave("")),
          el("h1", t.forge),
          button(t.save, () => leave("")),
        );
        steps.setAttribute("aria-label", t.forge);
        t.steps.split("|").forEach((name, i) => {
          const li = el("li"),
            b = button(name, () => {
              changed();
              if (i && (!v || canonical(v.form) !== canonical(f))) return;
              goto(i + 1);
            });
          if (i + 1 === step) b.setAttribute("aria-current", "step");
          b.disabled =
            (i === 1 && !v) ||
            (i >= 2 && !approved) ||
            (i === 3 && !d.portrait);
          li.append(b);
          steps.append(li);
        });
        const title = el(
          "h2",
          [t.idea, v?.data.concept.title, t.portrait, t.chapter][step - 1],
        );
        title.id = "step-title";
        title.tabIndex = -1;
        const submit = el(
          "button",
          [t.send, t.approve, t.next, t.generate][step - 1],
          "primary",
        );
        submit.type = "submit";
        output = el("output");
        output.setAttribute("role", "status");
        status = null;
        consent = el("input");
        consent.type = "checkbox";
        const disclosure = el("label", null, "consent");
        disclosure.append(consent, t.consent);
        const failed = job && !["ready", "needs_review"].includes(job.status);
        if (failed) {
          work.append(el("p", t.retry, "notice"));
          output.textContent = [
            job.status,
            job.error,
            job.retryAt > Date.now()
              ? new Date(job.retryAt).toLocaleString()
              : "",
          ].join(" ");
        }
        let submitAction;
        if (step === 1) {
          const idea = field(
            t.steps.split("|")[0],
            f.idea,
            (x) => {
              f.idea = x;
            },
            true,
          );
          idea.className = "idea";
          idea.lastChild.maxLength = 1200;
          const figure = el("figure");
          function show(id) {
            f.genre = id;
            root.dataset.genre = id;
            figure.replaceChildren(
              artwork(ctx, id),
              el("figcaption", t.art + " · " + id.replaceAll("_", " ")),
            );
          }
          show(f.genre);
          const rail = radio(
            t.genre,
            genres.map((id) => [id, id.replaceAll("_", " ")]),
            f.genre,
            show,
            "genre-rail",
          );
          genres.forEach((id, i) =>
            rail.children[i].prepend(artwork(ctx, id, "sm")),
          );
          const nav = el("nav");
          nav.append(el("strong", t.genre));
          for (const dir of [-1, 1]) {
            const b = button(dir < 0 ? "←" : "→", () =>
              rail.scrollBy({ left: dir * rail.clientWidth * 0.8 }),
            );
            b.setAttribute("aria-label", t.genre + " " + b.textContent);
            nav.append(b);
          }
          const prefs = button(
            t.prefs,
            () =>
              openPreferences(ctx, f.prefs, {
                host: root,
                returnEl: prefs,
                onSave: (x) => {
                  f.prefs = x;
                  bounds.textContent = x.boundaries.join(", ");
                },
              }),
            "identity",
          );
          const bounds = el("div", f.prefs.boundaries.join(", "), "boundaries");
          work.append(
            title,
            idea,
            nav,
            rail,
            el("strong", t.mood),
            radio(
              t.mood,
              ["warm", "mysterious", "dramatic", "hopeful"].map((id, i) => [
                id,
                t.tones.split("|")[i],
              ]),
              f.tone,
              (id) => (f.tone = id),
              "mood",
            ),
            el("strong", t.length),
            radio(
              t.length,
              [30, 40, 60].map((n) => [n, n]),
              f.chapterTarget,
              (n) => (f.chapterTarget = n),
              "length",
            ),
            bounds,
            prefs,
            disclosure,
          );
          proof.append(
            figure,
            field(t.role, f.role, (x) => (f.role = x)),
          );
          d.questions?.forEach((q, i) =>
            work.append(field(q, f.answers[i], (x) => (f.answers[i] = x))),
          );
          submitAction = () => {
            if (v && canonical(v.form) === canonical(f) && !d.questions) {
              goto(2);
              return;
            }
            changed();
            send("plan");
          };
        } else if (step === 2) {
          const { concept: c, storyBible: b } = v.data,
            header = el("header"),
            folio = el("article", null, "folio");
          header.append(
            title,
            el("span", "v" + d.versions.length, "version"),
            button(t.history, () =>
              dialog(
                root,
                t.history,
                d.versions.map((item, i) =>
                  button("v" + (i + 1) + " · " + item.hash.slice(0, 12), () => {
                    compare = item;
                    render();
                  }),
                ),
              ),
            ),
          );
          const cast = el("ul", null, "cast"),
            acts = el("ol", null, "acts");
          for (const n of b.cast) {
            const li = el("li");
            li.append(el("strong", n.name + " · " + n.role), el("p", n.goal));
            cast.append(li);
          }
          for (const a of b.actOutline)
            acts.append(el("li", a.chapterRange + " · " + a.title));
          folio.append(
            el("section", c.premise, "premise"),
            el("p", c.centralConflict),
            el("h3", t.rules + " · " + c.tone),
            el("section", b.worldRules.join(" "), "rules"),
            el("p", b.timelineStart),
            cast,
            acts,
          );
          const revise = el("div", null, "revise");
          revise.append(
            field(t.note, d.note, (x) => (d.note = x)),
            button(t.revise, () => send("plan", d.note || ""), "revise"),
          );
          work.append(header, folio, revise, disclosure);
          const before =
            compare && compare.hash !== v.hash
              ? d.versions.find((x) => x.hash === compare.hash)
              : d.versions.at(-2);
          proof.append(el("h3", before ? t.changes : t.art));
          if (before) {
            proof.append(
              el(
                "strong",
                "v" +
                  (d.versions.indexOf(before) + 1) +
                  " → v" +
                  d.versions.length,
              ),
            );
            for (const [key, a, z] of changes(before.data, v.data)) {
              const line = el("section", null, "diff");
              line.append(
                el("small", key.replace(/([A-Z])/g, " $1")),
                el("del", typeof a === "object" ? "…" : (a ?? "∅")),
                el("ins", typeof z === "object" ? "…" : (z ?? "∅")),
              );
              proof.append(line);
            }
          } else proof.append(artwork(ctx, f.genre));
          proof.append(
            el("p", c.contentNotes.join(" ")),
            button(t.private, () =>
              dialog(
                root,
                t.private,
                [
                  ...b.canonicalFacts,
                  ...b.cast.map((n) => n.name + " · " + n.secret),
                  ...b.actOutline.map((a) => a.summary),
                ].map((x) => el("p", x)),
              ),
            ),
          );
          submitAction = () =>
            act(async () => {
              await approve(d, v.hash);
              await save(3);
              render();
            });
        } else if (step === 3) {
          const options = concepts(d);
          function show(id) {
            if (id !== d.portrait && d.chapters.length) {
              const approved = d.approved;
              invalidate(d);
              d.approved = approved;
              job = null;
            }
            d.portrait = id;
            proof.replaceChildren(
              el("h3", v.data.concept.title),
              el("p", options.find((o) => o.id === id)?.brief),
              el("p", t.brief),
            );
          }
          const picker = portraitPicker(
            { portraitOptions: options },
            d.portrait,
            show,
            { signal: ctx.signal },
          );
          picker.setAttribute("aria-label", t.portrait);
          for (const [i, b] of Array.from(picker.children).entries()) {
            b.firstChild.replaceWith(el("span", options[i].brief, "concept"));
          }
          show(d.portrait);
          work.append(
            title,
            el("p", t.brief),
            picker,
            field(t.name, d.name, (x) => (d.name = x)),
            el(
              "output",
              v.prefs.romancePreference.replaceAll("_", " "),
              "compatibility",
            ),
          );
          submitAction = () =>
            act(async () => {
              d.name = clean(d.name);
              if (d.chapters.length && d.name !== d.generatedName) {
                const hash = d.approved;
                invalidate(d);
                d.approved = hash;
                d.portrait = picker.querySelector(
                  "[aria-checked=true]",
                )?.dataset.portrait;
                job = null;
              }
              if (!d.chapters.length) chapterBody(d);
              await save(4);
              render();
            });
        } else {
          const pkg = d.chapters[0]?.package,
            stages = el("ol", null, "job-stages"),
            manifest = el("ul", null, "scene-manifest");
          status = el(
            "output",
            job?.stage === "chapter" ? job.status : t.generate,
          );
          status.setAttribute("role", "status");
          stages.append(
            el("li", "v" + d.versions.length + " · " + v.hash.slice(0, 12)),
            el("li", d.portrait + " · " + d.name),
          );
          work.append(title, stages, status, manifest);
          proof.append(
            el("h3", v.data.concept.title),
            el("p", t.brief, "continuity"),
          );
          if (pkg) {
            for (const s of pkg.chapters[0].scenes)
              manifest.append(
                el(
                  "li",
                  s.sceneId +
                    " · " +
                    s.environment.location +
                    " · " +
                    pkg.chapters[0].assets.find(
                      (a) => a.sceneId === s.sceneId && a.type === "background",
                    ).status,
                ),
              );
            proof.append(
              el("figure", pkg.chapters[0].chapterSummary, "preview"),
            );
            submit.textContent = t.private;
            submitAction = () =>
              dialog(root, t.private, [
                el("h3", pkg.title),
                el("p", pkg.premise),
                el("p", t.brief),
                button(t.studio, () => go("/studio")),
              ]);
          } else {
            work.append(disclosure);
            submitAction = () => send("chapter");
          }
        }
        const recovery = el("div", null, "recovery");
        recovery.append(
          button(t.studio, () => leave("/studio")),
          button(t.discard, () => {
            dialog(root, t.discard, [
              button(t.cancel, (e) => e.target.closest("dialog").close()),
              button(t.discard, () =>
                act(async () => {
                  d.discarded = true;
                  await save();
                  go("");
                }),
              ),
            ]);
          }),
        );
        proof.append(el("small", t.local), recovery);
        footer.append(
          button(t.back, () => (step === 1 ? leave("") : goto(step - 1))),
          output,
          submit,
        );
        form.onsubmit = (e) => {
          e.preventDefault();
          submitAction();
        };
        form.append(work, proof, footer);
        root.replaceChildren(head, steps, form);
      }
      render();
    },
  );
}
