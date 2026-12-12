import { el, btn, sheet } from "./ui.js";
import { decode } from "./media.js";
export function journal(root, p, r, media, t, log = false) {
  const d = sheet(root, t(log ? "Story Log" : "Bonds"), t);
  if (log) {
    const list = el("ol");
    r.history.forEach((x, i) => {
      const li = el("li");
      li.append(
        el("time", String(i + 1).padStart(2, "0")),
        el("strong", p.cast.find((a) => a.id === x.speaker)?.name || p.title),
        el("p", x.text),
      );
      list.append(li);
    });
    d.append(list);
    return;
  }
  const nav = el("nav"),
    body = el("article");
  nav.setAttribute("aria-label", "Characters");
  d.append(nav, body);
  function select(n) {
    for (const b of nav.children)
      b.setAttribute("aria-pressed", b.textContent === n.name);
    const changes = r.history.filter((x) =>
      x.effects?.some((e) => e.relationships?.[n.id]),
    );
    const rel = r.relationships[n.id],
      axes = el("dl", null, "axes"),
      history = el("ol", null, "history");
    const image = el("figure");
    decode(media, n.portrait, n.name)
      .then(({ img }) => image.append(img))
      .catch(() => image.remove());
    body.replaceChildren(
      image,
      el("h3", n.name),
      el(
        "p",
        rel.trust
          ? "Stood together"
          : rel.suspicion
            ? "Trust in question"
            : rel.conflict
              ? "At odds"
              : rel.respect
                ? "Mutual respect"
                : "First meeting",
        "milestone",
      ),
      axes,
    );
    for (const axis of [
      "trust",
      "affection",
      "respect",
      "suspicion",
      "loyalty",
      "conflict",
    ]) {
      if (!r.routes[n.id].axes.includes(axis)) continue;
      const v = rel[axis] || 0,
        bar = el("meter"),
        label = el("dt", axis),
        row = el("dd");
      bar.min = Math.min(-2, v);
      bar.max = Math.max(4, v);
      bar.value = v;
      bar.setAttribute("aria-label", axis);
      bar.setAttribute("aria-valuetext", String(v));
      row.append(
        bar,
        el(
          "span",
          v === 0
            ? "Unchanged"
            : v < 0
              ? "Weaker"
              : v === 1
                ? "Growing"
                : "Strong",
        ),
      );
      axes.append(label, row);
    }
    for (const x of changes) history.append(el("li", x.text));
    if (changes.length) {
      history.hidden = true;
      body.append(
        btn("Why", () => (history.hidden = !history.hidden)),
        history,
      );
    }
  }
  for (const n of p.cast) nav.append(btn(n.name, () => select(n)));
  select(p.cast.find((n) => n.id === r.history.at(-1).speaker) || p.cast[0]);
}
