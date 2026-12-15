// EvidenceBoardModal: inspectable props (PROP_S03_*) pinned to a board.
// Covers apothecary and seal inspection (Ch.4, Ch.6), contradiction checks
// (Ch.13), scroll comparison (Ch.16) and courtroom presentation (Ch.19).
// The player selects every piece that proves the point, then presents them.
import { el, button, art, openModal } from "./base.js";

export function EvidenceBoardModal(root, { gameplay: gp, L, propArt }) {
  return openModal(root, { kind: "evidence-board", label: L.text(gp.titleKey) }, (d, done) => {
    const title = el("h2"),
      prompt = el("p", null, "prompt"),
      board = el("ul", null, "board"),
      detail = el("aside", null, "detail"),
      detailTitle = el("h3"),
      detailText = el("p"),
      count = el("output", null, "count"),
      present = button("", () => picks.size && done({ picks: [...picks] }), "s03-btn primary");
    present.disabled = true;
    const picks = new Set();
    let inspected = null;
    const cards = (gp.items || []).map((item) => {
      const li = el("li", null, "prop");
      li.dataset.item = item.id;
      const pic = art(propArt?.(item.propId || item.id), "", "s03-art prop-art");
      const name = el("strong");
      const look = button("", () => inspect(item), "s03-btn ghost inspect");
      const pick = button("", () => toggle(item), "s03-btn select");
      pick.setAttribute("aria-pressed", "false");
      li.append(pic, name, look, pick);
      board.append(li);
      return { li, item, name, look, pick };
    });
    function inspect(item) {
      inspected = item;
      for (const c of cards) c.li.dataset.inspected = String(c.item === item);
      paint(current);
    }
    function toggle(item) {
      if (picks.has(item.id)) picks.delete(item.id);
      else picks.add(item.id);
      for (const c of cards) {
        const on = picks.has(c.item.id);
        c.pick.setAttribute("aria-pressed", String(on));
        c.li.dataset.selected = String(on);
      }
      present.disabled = !picks.size;
      paint(current);
    }
    detail.append(detailTitle, detailText);
    d.append(title, prompt, board, detail, count, present);
    let current = L;
    function paint(Lx) {
      current = Lx;
      title.textContent = Lx.text(gp.titleKey);
      prompt.textContent = gp.promptKey ? Lx.text(gp.promptKey) : Lx.t("Select every piece that proves it.");
      d.setAttribute("aria-label", title.textContent);
      for (const c of cards) {
        c.name.textContent = Lx.text(c.item.labelKey);
        c.look.textContent = Lx.t("Inspect");
        c.pick.textContent = picks.has(c.item.id) ? "✓ " + Lx.t("Selected") : "+";
        c.pick.setAttribute("aria-label", Lx.t("Selected") + ": " + c.name.textContent);
      }
      detailTitle.textContent = inspected ? Lx.text(inspected.labelKey) : "";
      detailText.textContent = inspected?.detailKey ? Lx.text(inspected.detailKey) : "";
      detail.hidden = !inspected;
      count.textContent = picks.size + " · " + Lx.t("Selected");
      present.textContent = Lx.t("Present evidence");
    }
    paint(L);
    return { paint };
  });
}
