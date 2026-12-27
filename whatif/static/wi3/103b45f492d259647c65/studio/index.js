import { el, button, field, dialog, surface } from "../forge/ui.js";
import { draft } from "../forge/repository.js";
import {
  clean,
  requireThat,
  safeId,
  prose,
  canonical,
} from "../forge/contracts.js";
import {
  newPackage,
  revision,
  order,
  diagnostics,
  scene,
  intake,
} from "./revisions.js";
import { graph, drawGraph } from "./graph.js";
import { briefs, references, blockers, reviseAsset } from "./manifest.js";

let pin;
export function mountPreview(host, route, context) {
  return surface(
    host,
    context,
    "studio",
    async ({ root, t, ctx, guard }) => {
      const back = button(t.back, () => ctx.navigate("#/dreamlife/studio"));
      root.append(el("h1", t.preview), back);
      const p = pin,
        id = route.id,
        chapterId = route.chapterId || route.run;
      if (
        !p ||
        p.pkg.id !== id ||
        p.chapter !== chapterId ||
        p.owner !== ctx.identity.snapshot().owner ||
        p.epoch !== ctx.identity.snapshot().epoch
      ) {
        root.append(el("p", t.pending));
        return;
      }
      const model = structuredClone(p.pkg),
        ch = model.chapters.find((c) => c.chapterId === chapterId);
      const api =
        ctx.preview ||
        (await import("../episode/reducer.js").catch(() => null));
      guard();
      if (!api?.previewAdapter && !api?.initialPreview) {
        root.append(el("p", t.pending));
        return;
      }
      const history = [],
        reader = el("article", null, "preview");
      root.append(reader);
      const adapter = api.previewAdapter?.(model, {
        chapterId,
        portraitId: model.portraitOptions[0].id,
        name: model.defaultName || "Reader",
      }, (event) => history.push(event));
      let state = adapter ? adapter.read() : api.initialPreview(model, chapterId);
      function paint() {
        guard();
        const s = ch.scenes.find((s) => s.sceneId === state.sceneId);
        const beat = s.beats.find((b) => b.id === state.beatId);
        root.dataset.mode = "preview";
        root.dataset.sceneId = s.sceneId;
        root.dataset.beatId = beat.id;
        root.dataset.storyId = id;
        reader.replaceChildren(el("h2", ch.chapterTitle), el("p", beat.text));
        const advance = (action) => {
          guard();
          if (adapter) state = adapter.send(action.type, { id: action.choiceId });
          else {
            const next = api.reduceEpisode(model, structuredClone(state), action);
            if (!next?.state || !next.event) return;
            state = next.state;
            history.push(next.event);
          }
          if (state.status === "completed")
            reader.replaceChildren(
              el("p", t.next + " · " + history.length),
              button(t.back, () => ctx.navigate("#/dreamlife/studio")),
            );
          else paint();
        };
        const frame = adapter ? api.current(model, state) : null;
        const last = frame ? !frame.next : s.beats.at(-1) === beat;
        const choices = frame ? frame.choices : s.choices;
        if (last && choices.length) {
          for (const c of choices)
            reader.append(
              button(c.label, () =>
                advance({ type: "choose", choiceId: c.id }),
              ),
            );
        } else
          reader.append(
            button(
              t.next,
              () =>
                advance({
                  type:
                    s.outcome && last
                      ? "complete"
                      : "advance",
                }),
              "primary",
            ),
          );
      }
      paint();
    },
    true,
  );
}

export function mount(host, route, context) {
  if (route.name?.includes("preview") || route.chapterId)
    return mountPreview(host, route, context);
  return surface(
    host,
    context,
    "studio",
    async ({ root, ctx, t, repo, rows, guard }) => {
      const all = rows.filter(
        (d) => !d.discarded && (d.studio.length || d.chapters.length),
      );
      const current = (d) => d.studio.at(-1)?.pkg || d.chapters[0].package;
      const small = matchMedia("(max-width:759px)");
      function addChapter() {
        let id, title, text;
        dialog(root, "Add chapter", [
          field("ID", "", (x) => (id = x)),
          field(t.title, "", (x) => (title = x)),
          field("Opening beat", "", (x) => (text = x), true),
          el("output"),
          button(t.next, () =>
            run(() => {
              requireThat(
                safeId(id) &&
                  pkg.chapters.length < 60 &&
                  !pkg.chapters.some((c) => c.chapterId === id) &&
                  prose(title) &&
                  prose(text),
              );
              const n = scene("start", clean(text), pkg.id);
              const added = {
                chapterId: id,
                chapterTitle: clean(title),
                chapterOrder: pkg.chapters.length + 1,
                startSceneId: n.sceneId,
                scenes: [n],
              };
              order(added);
              added.assets = briefs(pkg, added, []);
              pkg.chapters.push(added);
              pkg.plannedChapters = Math.max(
                pkg.plannedChapters,
                pkg.chapters.length,
              );
              ch = added;
              s = n;
              dirty = true;
              render();
            }),
          ),
        ]);
      }
      let d,
        pkg,
        ch,
        s,
        tab = t.graph,
        zoom = 1,
        output,
        locked = false,
        errors = [],
        dirty = false;
      function pick(row, id, node) {
        d = row;
        pkg = structuredClone(current(d));
        ch = pkg.chapters.find((c) => c.chapterId === id) || pkg.chapters[0];
        s = ch.scenes.find((n) => n.sceneId === node) || ch.scenes[0];
        dirty = false;
        errors = [];
      }
      if (
        pin?.owner === repo.owner &&
        pin.epoch === ctx.identity.snapshot().epoch &&
        all.some((d) => d.id === pin.pkg.id)
      )
        pick(
          all.find((d) => d.id === pin.pkg.id),
          pin.chapter,
          pin.selected,
        );
      else if (all.length) pick(all[0]);
      else tab = t.catalogue;
      pin = null;
      async function run(fn) {
        if (locked) return;
        locked = true;
        try {
          guard();
          await fn();
        } catch (e) {
          if (!ctx.signal.aborted) {
            const msg =
              t.error +
              " · " +
              (/^[a-z_]{1,24}$/.test(e.message) ? e.message : "invalid");
            (root.querySelector("dialog output") || output).textContent = msg;
          }
        } finally {
          locked = false;
        }
      }
      function create(importing) {
        let title, name, line, file, value;
        const fields = [];
        if (importing) {
          file = el("input");
          file.type = "file";
          file.accept = ".json";
          file.setAttribute("aria-label", t.import);
          fields.push(
            file,
            field("JSON", "", (x) => (value = x), true),
          );
        } else
          fields.push(
            field(t.title, "", (x) => (title = x)),
            field("Character", "", (x) => (name = x)),
            field("Opening beat", "", (x) => (line = x), true),
          );
        const modal = dialog(root, importing ? t.import : t.newDraft, [
          ...fields,
          el("output"),
          button(
            t.revision,
            () =>
              run(async () => {
                const row = draft(repo.owner);
                row.editorOnly = true;
                let content;
                if (importing) {
                  const f = file.files[0];
                  requireThat(
                    f ? f.size <= 1000000 : value?.length <= 1000000,
                    "size",
                  );
                  content = intake(
                    JSON.parse(f ? await f.text() : value),
                    repo.owner,
                  );
                  guard();
                  row.id = content.id;
                  requireThat(!(await repo.get(row.id)), "duplicate");
                } else content = newPackage(row, title, name, line);
                await revision(row, content);
                await repo.save(row);
                guard();
                modal.close();
                all.unshift(row);
                pick(row);
                tab = t.graph;
                render();
              }),
            "primary",
          ),
        ]);
      }
      function commit(action) {
        return run(async () => {
          const next = structuredClone(d);
          const result = await revision(next, pkg, action);
          await repo.save(next);
          guard();
          Object.assign(d, next);
          pkg = result;
          pick(d, ch.chapterId, s.sceneId);
          render();
        });
      }
      function select(id) {
        s = ch.scenes.find((x) => x.sceneId === id) || s;
        tab = t.inspector;
        render();
        const heading = root.querySelector(".inspector h3");
        heading.tabIndex = -1;
        heading.focus();
      }
      function edit(title, value, fn, multi = false) {
        return field(
          title,
          value,
          (x) => {
            dirty = true;
            fn(x);
          },
          multi,
        );
      }
      function move(list, i, j) {
        if (j < 0 || j >= list.length) return;
        const item = list.splice(i, 1)[0];
        list.splice(j, 0, item);
        if (list === pkg.chapters)
          list.forEach((chapter, k) => (chapter.chapterOrder = k + 1));
        order(ch);
        dirty = true;
        render();
      }
      function tools(list, index) {
        const nav = el("nav");
        for (const n of [-1, 1]) {
          const b = button(n < 0 ? "↑" : "↓", () =>
            move(list, index, index + n),
          );
          b.setAttribute(
            "aria-label",
            (n < 0 ? "Move up " : "Move down ") + (index + 1),
          );
          nav.append(b);
        }
        return nav;
      }
      function addScene() {
        let id, text;
        dialog(root, "Add scene", [
          field("ID", "", (x) => (id = x)),
          field("Beat", "", (x) => (text = x), true),
          el("output"),
          button(t.next, () =>
            run(() => {
              requireThat(
                safeId(id) && !ch.sceneIds.includes(id) && prose(text),
              );
              const n = scene(id, clean(text), pkg.id);
              if (s.outcome) {
                delete s.outcome;
                s.nextSceneId = id;
              }
              ch.scenes.push(n);
              order(ch);
              ch.assets.push(...briefs(pkg, { ...ch, scenes: [n] }, []));
              dirty = true;
              select(id);
            }),
          ),
        ]);
      }
      function inspector() {
        const view = el("section", null, "inspector"),
          check = el("ul", null, "checks");
        for (const err of errors) {
          const li = el("li");
          li.append(button(err.code, () => select(err.sceneId)));
          check.append(li);
        }
        view.append(
          el("h3", s.sceneId),
          check,
          tools(ch.scenes, ch.scenes.indexOf(s)),
          edit(t.title, pkg.title, (x) => (pkg.title = x)),
          edit(
            "Location",
            s.environment.location,
            (x) => (s.environment.location = x),
          ),
          edit(
            "Time",
            s.environment.timeOfDay,
            (x) => (s.environment.timeOfDay = x),
          ),
        );
        if (
          ch.scenes.filter(
            (n) =>
              n.nextSceneId === s.sceneId ||
              n.choices.some((c) => c.targetSceneId === s.sceneId),
          ).length > 1
        ) {
          view.append(
            edit("Convergence reason", s.merge?.reason, (x) => {
              s.merge = { ...s.merge, reason: x };
            }),
            edit("Callback scene", s.merge?.callbackSceneId, (x) => {
              s.merge = { ...s.merge, callbackSceneId: x };
            }),
          );
        }
        const condition = (item) =>
          edit(
            "Condition",
            item.condition ? JSON.stringify(item.condition) : "",
            (x) => {
              try {
                if (x) item.condition = clean(JSON.parse(x));
                else delete item.condition;
              } catch {
                item.condition = { type: "invalid" };
              }
            },
          );
        for (const [i, b] of s.beats.entries()) {
          view.append(
            edit("Beat " + (i + 1), b.text, (x) => (b.text = x), true),
            tools(s.beats, i),
            edit(
              "Speaker · " + pkg.cast.map((n) => n.id).join(", "),
              b.speakerId,
              (x) => {
                b.speakerId = x || null;
                s.characterPresence = [
                  ...new Set(s.beats.map((b) => b.speakerId).filter(Boolean)),
                ];
              },
            ),
          );
          view.append(condition(b));
        }
        view.append(
          button("Add beat", () => {
            dirty = true;
            s.beats.push({
              id: "b_" + crypto.randomUUID().replaceAll("-", ""),
              text: "",
              speakerId: null,
              emotion: "neutral",
              framing: "wide",
            });
            render();
          }),
        );
        if (!s.choices.length)
          view.append(
            edit("Next scene", s.nextSceneId, (x) => {
              s.nextSceneId = x || null;
              s.outcome = x ? null : "End";
            }),
          );
        for (const c of s.choices) {
          const block = el("section", null, "branch");
          block.append(
            edit(c.id, c.label, (x) => (c.label = x)),
            edit("Target", c.targetSceneId, (x) => (c.targetSceneId = x)),
            condition(c),
            edit("Flags", c.effects?.flags?.join(", "), (x) => {
              const flags = x
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean);
              c.effects = { ...c.effects, flags };
              pkg.flags = [...new Set([...pkg.flags, ...flags.filter(safeId)])];
            }),
          );
          if (c.delayedConsequenceNote)
            block.append(el("p", c.delayedConsequenceNote));
          view.append(block);
        }
        view.append(
          button("Add branch", () => {
            dirty = true;
            s.nextSceneId = null;
            s.outcome = null;
            s.choices.push({
              id: "c_" + crypto.randomUUID().slice(0, 8),
              label: "",
              targetSceneId: "",
              effects: {},
            });
            render();
          }),
        );
        const manifest = el("ul", null, "manifest"),
          refs = references(ch);
        for (const a of ch.assets.filter((a) => a.usage.includes(s.sceneId))) {
          const li = el("li", null, "asset"),
            body = el("div"),
            actions = el("div", null, "actions");
          body.append(
            el("h4", a.type.replaceAll("_", " ") + " · v" + a.version),
            el(
              "p",
              a.disposition === "not_required"
                ? a.justification
                : a.status + " · " + a.size.join(" × "),
              "status",
            ),
            el("p", a.brief || a.lastError || a.assetId),
          );
          const usages = el("p", null, "refs");
          for (const id of refs.assets[a.assetId])
            usages.append(button(id, () => select(id)));
          body.append(
            usages,
            button(
              t.history,
              () =>
                dialog(
                  root,
                  t.history,
                  [...(a.history || []), a].map((v) =>
                    el(
                      "p",
                      [
                        "v" + v.version,
                        v.status,
                        v.note,
                        v.brief,
                        v.fileHash,
                        v.lastError,
                        ...v.artReferences,
                      ]
                        .filter(Boolean)
                        .join(" · "),
                    ),
                  ),
                ),
              "history",
            ),
          );
          actions.append(
            button(t.revise, () => {
              let note,
                brief = a.brief;
              dialog(root, t.revise, [
                field("Brief", brief, (x) => (brief = x), true),
                field(t.note, "", (x) => (note = x)),
                el("output"),
                button(t.next, () =>
                  run(() => {
                    const next = reviseAsset(a, clean(note));
                    next.brief = clean(brief);
                    next.disposition = "generate_new";
                    ch.assets[ch.assets.indexOf(a)] = next;
                    dirty = true;
                    render();
                  }),
                ),
              ]);
            }),
          );
          li.append(
            el("picture", a.type.slice(0, 1).toUpperCase()),
            body,
            actions,
          );
          manifest.append(li);
        }
        view.append(manifest);
        return view;
      }
      function render() {
        guard();
        root.dataset.phase = tab;
        const header = el("header"),
          grid = el("div", null, "studio-grid"),
          side = el("aside", null, "inventory"),
          editor = el("article", null, "editor");
        header.append(
          button(t.lobby, () => ctx.navigate("#/dreamlife")),
          el("h1", t.studio),
          button(t.import, () => create(true)),
          button(t.newDraft, () => create(false), "primary"),
        );
        const tabs = el("nav", null, "tabs");
        tabs.setAttribute("role", "tablist");
        for (const name of [t.catalogue, t.graph, t.inspector]) {
          const b = button(name, () => {
            tab = name;
            render();
          });
          b.setAttribute("role", "tab");
          b.setAttribute("aria-selected", String(name === tab));
          tabs.append(b);
        }
        const table = el("table"),
          tbody = el("tbody");
        table.append(el("caption", t.history), tbody);
        for (const row of all) {
          const tr = el("tr"),
            td = el("td"),
            p = current(row);
          const b = button(p.title, () => {
            pick(row);
            tab = t.graph;
            render();
          });
          b.setAttribute("aria-pressed", String(row === d));
          td.append(
            b,
            el(
              "small",
              p.status + " · " + p.chapters.length + " / " + p.plannedChapters,
            ),
          );
          tr.append(td);
          tbody.append(tr);
        }
        side.append(el("h2", t.catalogue), table, el("p", t.local));
        grid.append(side, editor);
        root.replaceChildren(header, tabs, grid);
        output = el("output");
        output.setAttribute("role", "status");
        if (!pkg) {
          editor.append(el("h2", t.newDraft), el("p", t.blocked));
          return;
        }
        side.hidden = small.matches && tab !== t.catalogue;
        editor.hidden = small.matches && tab === t.catalogue;
        const bar = el("header"),
          nav = el("nav"),
          area = el("section", null, "graph"),
          footer = el("footer");
        area.setAttribute("aria-label", t.graph);
        area.tabIndex = 0;
        bar.append(
          el("h2", pkg.title),
          button(t.history, () =>
            dialog(
              root,
              t.history,
              d.studio.map((r, i) =>
                button(
                  "v" +
                    (i + 1) +
                    " · " +
                    r.pkg.status +
                    " · " +
                    r.hash.slice(0, 10),
                  () => {
                    pkg = structuredClone(r.pkg);
                    ch = pkg.chapters[0];
                    s = ch.scenes[0];
                    dirty = true;
                    render();
                  },
                ),
              ),
            ),
          ),
          button(t.preview, () =>
            run(() => {
              requireThat(
                !dirty &&
                  canonical(pkg) === canonical(current(d)) &&
                  !diagnostics(pkg).length,
                "validation",
              );
              pin = {
                pkg: structuredClone(pkg),
                chapter: ch.chapterId,
                selected: s.sceneId,
                epoch: ctx.identity.snapshot().epoch,
                owner: repo.owner,
              };
              ctx.navigate(
                "#/dreamlife/preview/" + pkg.id + "/" + ch.chapterId,
              );
            }),
          ),
        );
        const model = graph(ch, small.matches);
        function paint() {
          drawGraph(area, model, small.matches, s.sceneId, select, zoom);
        }
        for (const chapter of pkg.chapters)
          nav.append(
            button(chapter.chapterId, () => {
              ch = chapter;
              s = ch.scenes[0];
              render();
            }),
          );
        nav.append(button("Add chapter", addChapter));
        if (pkg.chapters.length > 1)
          nav.append(tools(pkg.chapters, pkg.chapters.indexOf(ch)));
        nav.append(
          button("Add scene", addScene),
          button(t.validate, () => {
            errors = diagnostics(pkg);
            tab = t.inspector;
            render();
            output.textContent = errors.length + " · " + t.validate;
          }),
        );
        for (const label of ["−", "+", "Fit", "Reset"])
          nav.append(
            button(label, () => {
              zoom = Math.max(
                0.5,
                Math.min(
                  2,
                  label === "Fit"
                    ? Math.min(
                        area.clientWidth / model.width,
                        area.clientHeight / model.height,
                      )
                    : label === "Reset"
                      ? 1
                      : zoom + (label === "+" ? 0.25 : -0.25),
                ),
              );
              paint();
            }),
          );
        for (const delta of [-1, 1])
          nav.append(
            button(delta < 0 ? "←" : "→", () =>
              select(
                ch.scenes[
                  (ch.scenes.indexOf(s) + delta + ch.scenes.length) %
                    ch.scenes.length
                ].sceneId,
              ),
            ),
          );
        area.hidden = small.matches && tab !== t.graph;
        const inspect = inspector();
        inspect.hidden = small.matches && tab !== t.inspector;
        const publish = button(t.publish, () => commit("published"));
        publish.disabled = true;
        footer.append(
          output,
          button(t.revision, () => commit("draft"), "primary"),
          button(t.review, () => commit("review")),
          publish,
          button(t.archive, () => commit("archived")),
          el("p", t.blocked + " " + blockers(pkg).join(", ")),
        );
        editor.append(bar, nav, area, inspect, footer);
        paint();
        const buttons = area.querySelectorAll(".node-controls button");
        buttons.forEach((b, i) => {
          b.draggable = true;
          b.ondragstart = (e) =>
            e.dataTransfer.setData("text/plain", String(i));
          b.ondragover = (e) => e.preventDefault();
          b.ondrop = (e) => {
            e.preventDefault();
            const n = Number(e.dataTransfer.getData("text/plain"));
            if (ch.scenes[n]) move(ch.scenes, n, i);
          };
        });
      }
      small.addEventListener("change", render, { signal: ctx.signal });
      render();
    },
  );
}
