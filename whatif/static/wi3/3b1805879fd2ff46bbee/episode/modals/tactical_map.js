// TacticalMapOverlay: MAP_S03_01..04 with interactive pins and route lines
// (Ch.5 Black Wind Gorge, Ch.8/15 Underground Vault, Ch.20 Three-Gate Siege).
// Picking a pin shows its briefing; committing resolves the overlay.
import { el, button, pct, art, openModal } from "./base.js";
import { sound } from "../audio.js";

const NS = "http://www.w3.org/2000/svg";
const num = (v, d) => (!Number.isFinite(v) ? d : v <= 1 ? v * 100 : v);

export function TacticalMapOverlay(root, { gameplay: gp, L, image }) {
  return openModal(root, { kind: "tactical-map", label: L.text(gp.titleKey) }, (d, done) => {
    d.dataset.sunroomMg = "v3";
    const deduce = gp.selectionMode === "deduction";
    const title = el("h2"),
      prompt = el("p", null, "prompt"),
      board = art(image, ""),
      brief = el("aside", null, "brief"),
      statusPill = el("div", null, "s03-mg-status"),
      briefTitle = el("h3"),
      briefText = el("p"),
      commit = button("", () => {
        if (!selected) return;
        sound.tactile?.("waxSealCommit");
        done({ picks: deduce ? [...seen] : [selected.id] });
      }, "s03-btn primary");
    statusPill.setAttribute("aria-live", "polite");
    const details = el("div", null, "brief-details");
    details.setAttribute("aria-live", "polite");
    details.append(briefTitle, briefText);
    d.dataset.mapId = gp.mapId || "";
    board.classList.add("map");
    commit.disabled = true;
    // Route lines join the pins in authored order, from the first staging point.
    const items = gp.items || [];
    const pts = items.map((x, i) => [num(x.x, 15 + (70 * i) / Math.max(1, items.length - 1)), num(x.y, 50)]);
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.classList.add("routes");
    svg.setAttribute("aria-hidden", "true");
    const lines = [];
    for (let i = 1; i < pts.length; i++) {
      const line = document.createElementNS(NS, "path");
      const [x0, y0] = pts[i - 1],
        [x1, y1] = pts[i];
      line.setAttribute("d", `M${x0} ${y0} Q${(x0 + x1) / 2} ${Math.min(y0, y1) - 8} ${x1} ${y1}`);
      line.setAttribute("vector-effect", "non-scaling-stroke");
      line.dataset.to = items[i].id;
      svg.append(line);
      lines.push(line);
    }
    board.append(svg);
    let selected = null;
    const seen = new Set();
    const progress = el("output", null, "progress");
    const pins = items.map((item, i) => {
      const b = button("", () => select(item), "pin");
      b.dataset.item = item.id;
      b.disabled = deduce && i === items.length - 1;
      b.style.left = pct(pts[i][0]);
      b.style.top = pct(pts[i][1]);
      b.setAttribute("aria-pressed", "false");
      b.append(el("span", String(i + 1), "dot"), el("span", null, "label"));
      board.append(b);
      return [b, item];
    });
    function select(item) {
      selected = item;
      for (const [b, x] of pins) b.setAttribute("aria-pressed", String(x === item));
      for (const l of lines) l.dataset.active = String(l.dataset.to === item.id);
      let unlockedFinal = false;
      if (deduce) {
        const wasLocked = pins.at(-1)[0].disabled;
        seen.add(item.id);
        pins.find(([, x]) => x === item)[0].dataset.seen = "true";
        pins.at(-1)[0].disabled = seen.size < items.length - 1;
        unlockedFinal = wasLocked && !pins.at(-1)[0].disabled;
      }
      sound.tactile?.(unlockedFinal ? "fateBranchChime" : "paperTurn");
      commit.disabled = deduce && item !== items.at(-1);
      paint(current);
    }
    if (deduce) brief.append(progress);
    brief.append(statusPill, details, commit);
    d.append(title, prompt, board, brief);
    let current = L;
    function paint(Lx) {
      current = Lx;
      title.textContent = Lx.text(gp.titleKey);
      if (deduce) progress.textContent = Lx.t("Relics", { n: Math.min(seen.size, items.length - 1) });
      prompt.textContent = gp.promptKey ? Lx.text(gp.promptKey) : "";
      prompt.hidden = !gp.promptKey;
      d.setAttribute("aria-label", title.textContent);
      for (const [b, item] of pins) {
        b.lastChild.textContent = Lx.text(item.labelKey);
        b.setAttribute("aria-label", Lx.text(item.labelKey));
      }
      briefTitle.textContent = selected ? Lx.text(selected.labelKey) : "";
      briefText.textContent = selected?.detailKey ? Lx.text(selected.detailKey) : Lx.t("Choose a position on the map.");
      briefText.scrollTop = 0;
      briefText.hidden = !briefText.textContent;
      briefTitle.hidden = !selected;
      const ready = !commit.disabled;
      statusPill.dataset.mgReady = String(ready);
      statusPill.textContent = deduce
        ? `${Math.min(seen.size, items.length)} / ${items.length}`
        : selected
          ? Lx.text(selected.labelKey)
          : Lx.t("Choose");
      commit.textContent = deduce ? Lx.text("ui.confirm") : Lx.t("Commit route");
    }
    paint(L);
    return { paint };
  });
}
