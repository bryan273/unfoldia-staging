// Story 03 boards share a visual language, but each has its own submission rules.
import { el, button, art, openModal } from "./base.js";
import { s03Gauges } from "../s03_engine.js";
import { sound } from "../audio.js";

export function EvidenceBoardModal(root, { gameplay: gp, L, propArt, image, zoom }) {
  return openModal(root, { kind: "evidence-board", label: L.text(gp.titleKey) }, (d, done) => {
    d.dataset.sunroomMg = "v3";
    const mode = gp.selectionMode || "multi";
    const rounds = gp.rounds || [];
    const choices = gp.tactics || gp.items;
    const plan = gp.mapId ? art(image, "", "s03-art route-plan") : null;
    if (plan) {
      d.dataset.mapId = gp.mapId;
      plan.setAttribute("role", "group");
    }
    const title = el("h2"), prompt = el("p", null, "prompt");
    const statusPill = el("div", null, "s03-mg-status");
    statusPill.setAttribute("aria-live", "polite");
    const scene = el("p", null, "round-line"), gauges = el("div", null, "gauges");
    const board = el("ul", null, "board"), exhibits = el("ul", null, "board exhibits");
    const detail = el("aside", null, "detail"), heading = el("h3"), body = el("p");
    const count = el("output", null, "count");
    const present = button("", submit, "s03-btn primary");
    const previous = button("", () => changeRound(-1), "s03-btn ghost previous");
    const selected = new Set();
    let current = L, inspected, round = 0;
    d.dataset.selection = mode;
    if (mode !== "multi") board.setAttribute("role", "radiogroup");
    if (gp.tactics) board.classList.add("tactics");
    const hero = gp.cgId && image ? button("", () => zoom?.(gp.cgId), "scene-preview") : null;
    if (hero) {
      hero.dataset.cg = gp.cgId;
      hero.append(art(image, ""));
      d.append(hero);
    }
    function inspect(item, silent = false) {
      inspected = item;
      body.scrollTop = 0;
      if (!silent && item) sound.tactile?.("paperTurn");
      paint(current);
    }
    function choose(item) {
      if (mode === "multi") {
        if (!selected.delete(item.id)) selected.add(item.id);
      } else {
        if (rounds.length) {
          if (!rounds[round].options.includes(item.id)) return;
          for (const id of rounds[round].options) selected.delete(id);
        } else selected.clear();
        selected.add(item.id);
      }
      sound.tactile?.("paperTurn");
      inspect(item, true);
    }
    function card(item, evidence) {
      const li = el("li", null, "prop");
      li.dataset.item = item.id;
      const pic = art(propArt?.(item.propId || item.id), "", "s03-art prop-art");
      const name = el("strong");
      const look = button("", () => inspect(item), "s03-btn ghost inspect");
      const pick = button("", () => choose(item), "s03-btn select");
      if (mode !== "multi") {
        li.setAttribute("role", "none");
        pick.setAttribute("role", "radio");
      }
      li.append(pic, name);
      if (!rounds.length && (evidence || !gp.tactics)) li.append(look);
      if (!evidence) li.append(pick);
      (evidence ? exhibits : board).append(li);
      return { li, item, name, look, pick, evidence };
    }
    const cards = [
      ...(gp.exhibits || []).map(item => card(item, true)),
      ...choices.map(item => card(item, false)),
    ];
    function changeRound(offset) {
      round += offset;
      d.scrollTop = 0;
      sound.tactile?.("fateBranchChime");
      inspect(choices.find(x => selected.has(x.id) && rounds[round].options.includes(x.id)), true);
      board.querySelector(".prop:not([hidden]) .select")?.focus({ preventScroll: true });
    }
    function submit() {
      if (round < rounds.length - 1) return changeRound(1);
      if (selected.size) {
        sound.tactile?.("waxSealCommit");
        done({ picks: choices.filter(x => selected.has(x.id)).map(x => x.id) });
      }
    }
    detail.append(heading, body);
    d.append(title, prompt, statusPill);
    if (rounds.length) d.append(gauges, scene);
    if (plan) d.append(plan);
    if (gp.exhibits) d.append(exhibits);
    d.append(board, detail);
    if (mode === "multi") d.append(count);
    if (rounds.length) d.append(previous);
    d.append(present);
    function paint(Lx) {
      current = Lx;
      const t = Lx.t, turn = rounds[round];
      d.dataset.round = String(round + 1);
      title.textContent = Lx.text(gp.titleKey);
      prompt.textContent = turn ? t("Round", { n: round + 1 }) :
        gp.promptKey ? Lx.text(gp.promptKey) : mode === "single" ? t("Choose") : t("Select every piece that proves it.");
      d.setAttribute("aria-label", title.textContent);
      board.setAttribute("aria-label", prompt.textContent);
      if (hero) hero.setAttribute("aria-label", t("Zoom"));
      if (plan) {
        plan.setAttribute("aria-label", title.textContent);
        const visible = choices.filter(item => !turn || turn.options.includes(item.id));
        // Pins and cards invoke the same choice. Moving among rounds changes
        // the labels and pressed state without refetching the background.
        if (plan.dataset.round !== d.dataset.round) {
          plan.querySelectorAll("button").forEach(b => b.remove());
          plan.dataset.round = d.dataset.round;
          visible.forEach((item, i) => {
            const b = button(String(i + 1), () => choose(item), "route-pin");
            b.style.left = item.x + "%";
            b.style.top = item.y + "%";
            b.dataset.route = item.id;
            plan.append(b);
          });
        }
        plan.querySelectorAll("button").forEach((b, i) => {
          b.title = Lx.text(visible[i].labelKey);
          b.setAttribute("aria-label", (i + 1) + " · " + b.title);
          b.setAttribute("aria-pressed", String(selected.has(visible[i].id)));
        });
      }
      for (const { li, item, name, look, pick, evidence } of cards) {
        const on = selected.has(item.id);
        li.hidden = !!turn && !turn.options.includes(item.id);
        li.dataset.inspected = String(item === inspected);
        li.dataset.selected = String(on);
        name.textContent = Lx.text(item.labelKey);
        if (plan && !li.hidden) {
          const number = turn ? turn.options.indexOf(item.id) : choices.indexOf(item);
          name.dataset.pin = String(number + 1);
        }
        look.textContent = t("Inspect");
        look.setAttribute("aria-label", t("Inspect") + ": " + name.textContent);
        if (evidence) continue;
        pick.setAttribute(mode === "multi" ? "aria-pressed" : "aria-checked", String(on));
        pick.textContent = on ? "✓" : t("Choose");
        pick.setAttribute("aria-label", t(on ? "Selected" : "Choose") + ": " + name.textContent);
      }
      heading.textContent = inspected ? Lx.text(inspected.labelKey) : "";
      body.textContent = inspected?.detailKey ? Lx.text(inspected.detailKey) : "";
      detail.hidden = !inspected;
      count.textContent = selected.size + (gp.requireAll ? " / " + choices.length : "") + " · " + t("Selected");
      previous.hidden = round === 0;
      previous.textContent = t("Previous round");
      if (turn) {
        scene.textContent = Lx.text(turn.promptKey);
        gauges.replaceChildren();
        const picks = choices.filter(item => selected.has(item.id));
        for (const { stat, goal, value } of s03Gauges(gp, picks)) {
          const label = el("label", t(stat) + " " + value + "%");
          const bar = el("meter");
          bar.max = 100;
          bar.low = goal;
          bar.optimum = 100;
          bar.value = value;
          bar.dataset.stat = stat;
          label.append(bar);
          gauges.append(label);
        }
      }
      const canSubmit = !(turn ? !turn.options.some(id => selected.has(id)) : gp.requireAll ? selected.size !== choices.length : !selected.size);
      present.disabled = !canSubmit;
      statusPill.dataset.mgReady = String(canSubmit);
      statusPill.textContent = turn
        ? `${t("Round", { n: round + 1 })} (${round + 1}/${rounds.length})`
        : mode === "multi"
          ? `${selected.size}${gp.requireAll ? " / " + choices.length : ""} ${t("Selected")}`
          : canSubmit
            ? t("Selected")
            : t("Choose");
      present.textContent = round < rounds.length - 1 ? t("Next round")
        : mode === "multi" ? t("Present evidence") : Lx.text("ui.confirm");
    }
    paint(L);
    return { paint };
  });
}
