import { el, btn, sheet } from "./ui.js";
import { decode } from "./media.js";
export const AXES = {
  trust: "Trust",
  affection: "Warmth",
  respect: "Respect",
  suspicion: "Suspicion",
  loyalty: "Loyalty",
  conflict: "Friction",
  intimacy: "Intimacy",
};
// Sunroom After Hours semantics: cobalt for trust and respect, persimmon for
// conflict and suspicion, rose and ochre for warmth.
export const TONE = {
  trust: "cobalt",
  respect: "cobalt",
  loyalty: "cobalt",
  suspicion: "persimmon",
  conflict: "persimmon",
  affection: "rose",
  intimacy: "rose",
};
const SCALE = 4;
const initials = (name) =>
  Array.from(String(name || "").trim())
    .filter((c) => /\p{L}/u.test(c))
    .slice(0, /[㐀-鿿]/.test(name) ? 1 : 2)
    .join("")
    .toUpperCase() || "·";
function badge(kind, label) {
  // Narration, choices and clues carry a mark; people carry their initials.
  const mark = { narration: "", choice: "!", clue: "?" }[kind];
  const b = el("span", mark ?? initials(label), "badge");
  b.dataset.kind = kind;
  b.setAttribute("aria-hidden", "true");
  return b;
}
// The chapter log: every beat with a speaker badge, choices and clues highlighted.
// `onRewind(index)` reopens a recent beat read-only, if the rewind window allows it.
function storyLog(d, p, r, t, rewindable, onRewind) {
  const list = el("ol", null, "log");
  r.history.forEach((x, i) => {
    const li = el("li"),
      head = el("header"),
      body = el("p", x.text);
    if (x.id) {
      const clue = r.inspected.includes(x.id);
      li.className = clue ? "clue" : "choice";
      head.append(
        badge(clue ? "clue" : "choice"),
        el("strong", t(clue ? "Clue collected" : "Your choice")),
      );
    } else {
      const player = x.speaker === "player",
        npc = !player && p.cast.find((a) => a.id === x.speaker),
        name = player ? r.name : npc ? npc.name : t("Narration");
      li.dataset.speaker = player ? "player" : npc ? "npc" : "narration";
      head.append(
        badge(li.dataset.speaker, name),
        el("strong", name),
        npc?.role ? el("small", npc.role) : "",
      );
    }
    head.prepend(el("time", String(i + 1).padStart(2, "0")));
    li.append(head, body);
    if (rewindable.includes(i))
      li.append(
        btn(t("Read again"), () => {
          d.close();
          onRewind(i);
        }),
      );
    list.append(li);
  });
  d.append(list);
  requestAnimationFrame(() => list.lastElementChild?.scrollIntoView({ block: "end" }));
}
export function journal(root, p, r, media, t, log = false, rewind = {}) {
  const d = sheet(root, t(log ? "Story Log" : "Bonds"), t);
  if (log) return storyLog(d, p, r, t, rewind.indices || [], rewind.open || (() => {}));
  const nav = el("nav"),
    body = el("article");
  nav.setAttribute("aria-label", t("Characters"));
  d.append(nav, body);
  function select(n) {
    for (const b of nav.children)
      b.setAttribute("aria-pressed", b.dataset.actor === n.id);
    const changes = r.history.filter((x) =>
      x.effects?.some((e) => e.relationships?.[n.id]),
    );
    const rel = r.relationships[n.id] || {},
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
        t(
          rel.trust > 0
            ? "Stood together"
            : rel.suspicion > 0
              ? "Trust in question"
              : rel.conflict > 0
                ? "At odds"
                : rel.affection > 0
                  ? "A spark"
                  : rel.respect > 0
                    ? "Mutual respect"
                    : "First meeting",
        ),
        "milestone",
      ),
      el("small", t("This chapter"), "scope"),
      axes,
    );
    for (const axis of Object.keys(AXES)) {
      if (!r.routes[n.id]?.axes.includes(axis)) continue;
      const v = rel[axis] || 0,
        name = t(AXES[axis]),
        label = el("dt"),
        row = el("dd"),
        track = el("span", null, "track"),
        fill = el("span", null, "fill");
      label.append(el("span", name, "axis"));
      if (v) {
        const delta = el("span", (v > 0 ? "+" : "") + v, "delta");
        delta.dataset.sign = v > 0 ? "up" : "down";
        label.append(delta);
      }
      row.dataset.axis = axis;
      row.dataset.tone = TONE[axis];
      // Unchanged reads as empty, never as a partly filled bar.
      fill.style.width = (Math.min(SCALE, Math.abs(v)) / SCALE) * 100 + "%";
      if (v < 0) fill.dataset.sign = "down";
      track.append(fill);
      track.setAttribute("role", "meter");
      track.setAttribute("aria-label", name);
      track.setAttribute("aria-valuemin", "0");
      track.setAttribute("aria-valuemax", String(SCALE));
      track.setAttribute("aria-valuenow", String(Math.min(SCALE, Math.abs(v))));
      track.setAttribute("aria-valuetext", (v > 0 ? "+" : "") + v);
      row.append(
        track,
        el(
          "span",
          t(v === 0 ? "Unchanged" : v < 0 ? "Weaker" : v === 1 ? "Growing" : "Strong"),
          "state",
        ),
      );
      axes.append(label, row);
    }
    for (const x of changes) history.append(el("li", x.text));
    if (changes.length) {
      history.hidden = true;
      body.append(
        btn(t("Why"), () => (history.hidden = !history.hidden)),
        history,
      );
    }
  }
  for (const n of p.cast) {
    const b = btn(n.name, () => select(n));
    b.dataset.actor = n.id;
    nav.append(b);
  }
  select(p.cast.find((n) => n.id === r.history.at(-1)?.speaker) || p.cast[0]);
}

// Story 03 bonds: all 5 axes for each of the 6 court figures, plus story stats
// and the locked Ch.22 route. `L` supplies localized names and chrome.
export const S03_TONE = {
  Affection: "rose",
  Trust: "cobalt",
  Respect: "gold",
  Suspicion: "vermilion",
  Tension: "vermilion",
};
export function s03Bonds(host, { cast, state, t, name, portrait, close }) {
  const wrap = el("section", null, "s03-bonds");
  const stats = el("dl", null, "s03-stats");
  for (const [k, v] of Object.entries(state.stats)) {
    const dd = el("dd", String(v), "amount");
    dd.dataset.stat = k;
    stats.append(el("dt", t(k)), dd);
  }
  if (state.routeLock) {
    const dd = el("dd", t(state.routeLock));
    dd.dataset.stat = "ROUTE_LOCK";
    stats.append(el("dt", t("Route")), dd);
  }
  const nav = el("nav"),
    body = el("article");
  nav.setAttribute("aria-label", t("Bonds"));
  function select(id) {
    for (const b of nav.children) b.setAttribute("aria-pressed", String(b.dataset.npc === id));
    const rel = state.relationships[id] || {},
      axes = el("dl", null, "s03-axes");
    axes.dataset.npc = id;
    for (const axis of ["Affection", "Trust", "Suspicion", "Respect", "Tension"]) {
      const v = rel[axis] || 0,
        dd = el("dd"),
        track = el("span", null, "track"),
        fill = el("span", null, "fill");
      dd.dataset.axis = axis;
      dd.dataset.tone = S03_TONE[axis];
      dd.dataset.value = String(v);
      fill.style.width = Math.min(100, Math.abs(v)) + "%";
      if (v < 0) fill.dataset.sign = "down";
      track.append(fill);
      track.setAttribute("role", "meter");
      track.setAttribute("aria-label", t(axis));
      track.setAttribute("aria-valuemin", "-100");
      track.setAttribute("aria-valuemax", "100");
      track.setAttribute("aria-valuenow", String(v));
      dd.append(track, el("span", (v > 0 ? "+" : "") + v, "amount"));
      axes.append(el("dt", t(axis)), dd);
    }
    const fig = el("figure");
    const src = portrait?.(id);
    if (src) {
      const img = el("img");
      img.alt = "";
      img.src = src;
      img.onerror = () => img.remove();
      fig.append(img);
    }
    fig.append(el("figcaption", name(id)));
    body.replaceChildren(fig, axes);
  }
  for (const npc of cast) {
    const b = btn(name(npc.id), () => select(npc.id));
    b.dataset.npc = npc.id;
    nav.append(b);
  }
  wrap.append(stats, nav, body);
  host.append(wrap);
  if (cast[0]) select(cast[0].id);
  return wrap;
}
