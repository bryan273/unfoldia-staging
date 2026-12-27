// Shared shell for Story 03 gameplay modals. Each modal resolves once with
// { picks: [...] } or { timeout: true } and can re-render its text live when
// the language changes (relang). Escape never skips a decision.
export function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
export function button(text, fn, cls = "s03-btn") {
  const b = el("button", text, cls);
  b.type = "button";
  b.onclick = fn;
  return b;
}
let css;
export function ensureCss() {
  if (css || typeof document === "undefined") return css;
  const href = new URL("./modals.css", import.meta.url).href;
  css = new Promise((ok) => {
    if (document.querySelector('link[href="' + href + '"]')) return ok();
    const link = el("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = link.onerror = () => ok();
    document.head.append(link);
  });
  return css;
}
// Coordinates may be 0..1 fractions or 0..100 percentages.
export const pct = (v, d = 50) =>
  !Number.isFinite(v) ? d + "%" : (v <= 1 ? v * 100 : v) + "%";
export function art(src, alt, cls = "s03-art") {
  const fig = el("div", null, cls);
  if (src) {
    const img = el("img");
    img.alt = alt || "";
    img.decoding = "async";
    img.src = src;
    img.onerror = () => {
      img.remove();
      fig.dataset.fallback = "true";
    };
    fig.append(img);
  } else fig.dataset.fallback = "true";
  return fig;
}
/**
 * Opens a modal dialog inside `root`. `build(dialog, done)` paints content and
 * returns { paint(L) } for live language switches. Resolves with the result.
 */
export function openModal(root, { kind, label }, build) {
  ensureCss();
  const d = el("dialog", null, "s03-modal " + kind);
  d.dataset.modal = kind;
  d.setAttribute("aria-label", label || kind);
  let settle,
    finished = false;
  const result = new Promise((ok) => (settle = ok));
  const cleanups = [];
  function done(value) {
    if (finished) return;
    finished = true;
    cleanups.forEach((fn) => fn());
    if (d.open) d.close();
    d.remove();
    settle(value);
  }
  // A decision modal cannot be dismissed without a result.
  d.oncancel = (e) => e.preventDefault();
  const api = build(d, done, (fn) => cleanups.push(fn)) || {};
  root.append(d);
  d.showModal();
  return {
    result,
    dialog: d,
    relang: (L) => !finished && api.paint?.(L),
    close: () => done(null),
  };
}
