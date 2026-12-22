import { openRepository, session } from "./repository.js";
import { labels } from "./locales.js";
export const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};
export function button(text, fn, cls) {
  const b = el("button", text, cls);
  b.type = "button";
  b.onclick = fn;
  return b;
}
export function field(title, value, oninput, multi = false) {
  const label = el("label", title);
  const input = el(multi ? "textarea" : "input");
  input.autocomplete = "off";
  input.value = value ?? "";
  input.oninput = () => oninput(input.value);
  label.append(input);
  return label;
}
export function dialog(root, title, children) {
  const opener = document.activeElement,
    d = el("dialog"),
    h = el("h2", title);
  d.setAttribute("aria-label", title);
  d.append(
    h,
    ...children,
    button("×", () => d.close(), "dismiss"),
  );
  d.lastChild.setAttribute("aria-label", labels().close);
  d.onclose = () => {
    d.remove();
    if (opener.isConnected) opener.focus();
  };
  root.append(d);
  d.showModal();
  return d;
}
export function radio(key, values, selected, fn, cls) {
  const group = el("div", null, cls);
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-label", key);
  function mark(i) {
    for (const [j, b] of Array.from(group.children).entries()) {
      b.setAttribute("aria-checked", String(i === j));
      b.tabIndex = i === j ? 0 : -1;
    }
  }
  values.forEach(([id, label], i) => {
    const b = button(label, () => {
      mark(i);
      fn(id);
    });
    b.setAttribute("role", "radio");
    b.onkeydown = (e) => {
      const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[
        e.key
      ];
      if (step) {
        e.preventDefault();
        const next = group.children[(i + step + values.length) % values.length];
        next.focus();
        next.click();
      }
    };
    group.append(b);
  });
  mark(values.findIndex(([id]) => id === selected));
  return group;
}
function css(path) {
  const href = new URL(path, import.meta.url).href;
  let link = document.querySelector('link[href="' + href + '"]');
  if (link?.sheet) return;
  return new Promise((resolve, reject) => {
    if (!link) {
      link = el("link");
      link.rel = "stylesheet";
      link.href = href;
      document.head.append(link);
    }
    link.addEventListener("load", resolve, { once: true });
    link.addEventListener("error", reject, { once: true });
  });
}
export function surface(host, context, name, run, preview = false) {
  const root = el("section", null, "wi3 w5 " + name);
  const t = labels(),
    life = new AbortController(),
    ctx = { ...context, signal: life.signal };
  host.replaceChildren(root);
  let unsubscribe;
  const dispose = () => {
    life.abort();
    unsubscribe?.();
    root.remove();
  };
  if (context.signal?.aborted) {
    dispose();
    return dispose;
  }
  context.signal?.addEventListener("abort", dispose, { once: true });
  async function start() {
    await Promise.all([
      css("ui.css"),
      css("../catalogue/catalogue.css"),
      css("../" + name + "/style.css"),
    ]);
    await document.fonts.ready;
    const { guard } = session(ctx);
    unsubscribe = ctx.identity.subscribe?.(() => {
      try {
        guard();
      } catch {
        dispose();
      }
    });
    const repo = preview ? null : await openRepository(ctx);
    guard();
    const rows = preview ? [] : await repo.list();
    guard();
    await run({
      root,
      ctx,
      t,
      repo,
      rows: rows.sort((a, b) => b.updated - a.updated),
      guard,
    });
  }
  start().catch((e) => {
    if (!ctx.signal.aborted)
      root.replaceChildren(
        el("h1", t[name]),
        el("p", e.message === "pending" ? t.pending : t.storage),
        button(t.lobby, () => ctx.navigate("#/dreamlife")),
      );
  });
  return dispose;
}
