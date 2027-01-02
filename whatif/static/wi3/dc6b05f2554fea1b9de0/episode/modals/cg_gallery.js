// CG Gallery (CG_S03_01..18) plus the Story 03 stage FX: winter snowfall for
// winterExterior scenes, background and sprite cross-fades, screen shake and
// flash on dramatic SFX, and a next-scene asset preloader.
import { el, button, art, openModal, ensureCss } from "./base.js";

export const CG_IDS = Object.freeze(
  Array.from({ length: 18 }, (_, i) => "CG_S03_" + String(i + 1).padStart(2, "0")),
);

const CG_QUAD_RE = /#(q[0-3])$/i;
function parseCgQuad(url) {
  if (typeof url !== "string" || !url) return { base: url || "", quad: null };
  const m = CG_QUAD_RE.exec(url);
  if (!m) return { base: url, quad: null };
  return { base: url.slice(0, m.index), quad: m[1].toLowerCase() };
}

const CG_EXTRA_CSS = `
.cg-filter-bar{display:flex;flex-wrap:wrap;gap:.5rem;margin:.35rem 0 .85rem}
.cg-filter-pill{min-height:38px;padding:.35rem .85rem;border-radius:999px;border:1px solid rgba(248,244,238,.24);background:rgba(255,255,255,.06);color:#f8f4ee;font-size:.82rem;cursor:pointer}
.cg-filter-pill[aria-pressed="true"]{background:rgba(212,175,55,.26);border-color:rgba(212,175,55,.78);color:#fffaf2;font-weight:700}
.cg-empty-note{padding:1rem;border-radius:14px;background:rgba(255,255,255,.06);border:1px solid rgba(248,244,238,.16);margin:.5rem 0 1rem;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.75rem;font-size:.88rem;color:rgba(248,244,238,.86)}
.cg-quad-wrap{position:relative;overflow:hidden;width:100%;height:100%;aspect-ratio:16/9}
.cg-quad-wrap img{position:absolute;top:0;left:0;width:200% !important;height:200% !important;max-width:none !important;max-height:none !important;object-fit:cover !important}
.cg-quad-wrap[data-quad="q0"] img{transform:translate(0%,0%)}
.cg-quad-wrap[data-quad="q1"] img{transform:translate(-50%,0%)}
.cg-quad-wrap[data-quad="q2"] img{transform:translate(0%,-50%)}
.cg-quad-wrap[data-quad="q3"] img{transform:translate(-50%,-50%)}
`;

let cgExtraCssInjected = false;
function ensureCgExtraCss() {
  if (typeof document === "undefined") return;
  if (cgExtraCssInjected || document.querySelector("[data-cg-extra-css]")) {
    cgExtraCssInjected = true;
    return;
  }
  const s = document.createElement("style");
  s.dataset.cgExtraCss = "";
  s.textContent = CG_EXTRA_CSS;
  document.head.append(s);
  cgExtraCssInjected = true;
}

const CG_FILTER_COPY = Object.freeze({
  unlocked: {
    vi: "Đã mở khóa ({n})",
    en: "Unlocked ({n})",
    zh: "已解锁 ({n})",
    id: "Terbuka ({n})",
  },
  all: {
    vi: "Tất cả ({m})",
    en: "All ({m})",
    zh: "全部 ({m})",
    id: "Semua ({m})",
  },
  empty: {
    vi: "Chưa mở khóa khoảnh khắc nào. Đọc tiếp chương đầu để thu thập khung tranh đầu tiên!",
    en: "No unlocked moments yet. Read Chapter 1 to collect your first illustrated moment!",
    zh: "暂未解锁精彩瞬间。阅读第 1 章即可收集首张插画！",
    id: "Belum ada momen terbuka. Baca Bab 1 untuk mengoleksi panel ilustrasimu yang pertama!",
  },
  viewAll: {
    vi: "Xem tất cả ({m})",
    en: "View all ({m})",
    zh: "查看全部 ({m})",
    id: "Lihat semua ({m})",
  },
});

function cgCopy(key, lang, vars) {
  const l = ["vi", "en", "zh", "id"].includes(lang) ? lang : "en";
  let s = CG_FILTER_COPY[key]?.[l] || CG_FILTER_COPY[key]?.en || key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
  return s;
}

function renderCgArt(rawUrl, alt, cls = "s03-art") {
  const { base, quad } = parseCgQuad(rawUrl);
  if (!quad) return art(base, alt, cls);
  const fig = el("div", null, cls + " cg-quad-wrap");
  fig.dataset.quad = quad;
  const img = el("img");
  img.alt = alt || "";
  img.decoding = "async";
  img.src = base;
  img.onerror = () => {
    img.remove();
    fig.dataset.fallback = "true";
  };
  fig.append(img);
  return fig;
}

export function CgGallery(root, { unlocked, ids, L, cgArt, enableFilter = false, titles = null }) {
  if (enableFilter) ensureCgExtraCss();
  const cgList = Array.isArray(ids) && ids.length ? ids : CG_IDS;
  return openModal(root, { kind: "cg-gallery", label: L.t("Gallery") }, (d, done) => {
    const title = el("h2"),
      count = el("p", null, "count"),
      grid = el("ul", null, "cg-grid"),
      view = el("figure", null, "cg-view"),
      close = button("", () => done(null), "s03-btn ghost close");
    view.hidden = true;
    const have = new Set(unlocked);
    const unlockedCount = cgList.filter((id) => have.has(id)).length;
    let unlockedOnly = Boolean(enableFilter && unlockedCount > 0);
    const filterBar = enableFilter ? el("div", null, "cg-filter-bar") : null;
    const unlockedPill = enableFilter ? button("", () => { unlockedOnly = true; syncFilter(); }, "cg-filter-pill") : null;
    const allPill = enableFilter ? button("", () => { unlockedOnly = false; syncFilter(); }, "cg-filter-pill") : null;
    if (unlockedPill && allPill && filterBar) {
      unlockedPill.dataset.cgFilter = "unlocked";
      allPill.dataset.cgFilter = "all";
      filterBar.append(unlockedPill, allPill);
    }
    const emptyNote = enableFilter ? el("div", null, "cg-empty-note") : null;
    if (emptyNote) emptyNote.hidden = true;

    const tiles = cgList.map((id, i) => {
      const li = el("li", null, "cg");
      const open = have.has(id);
      li.dataset.cg = id;
      li.dataset.locked = String(!open);
      const b = button("", () => open && show(id), "cg-tile");
      b.disabled = !open;
      b.append(open ? renderCgArt(cgArt(id, true), "", "s03-art") : el("span", null, "veil"));
      const thumbnail = b.querySelector("img");
      if (thumbnail) {
        const missing = thumbnail.onerror;
        thumbnail.onerror = () => {
          thumbnail.onerror = missing;
          const fullInfo = parseCgQuad(cgArt(id));
          if (fullInfo.base) thumbnail.src = fullInfo.base;
        };
      }
      b.append(el("span", String(i + 1).padStart(2, "0"), "no"), el("span", null, "state"));
      li.append(b);
      grid.append(li);
      return { li, b, open };
    });

    function syncFilter() {
      if (!enableFilter) return;
      unlockedPill?.setAttribute("aria-pressed", String(unlockedOnly));
      allPill?.setAttribute("aria-pressed", String(!unlockedOnly));
      let visibleCount = 0;
      for (const x of tiles) {
        const hide = unlockedOnly && !x.open;
        x.li.hidden = hide;
        if (!hide) visibleCount++;
      }
      if (emptyNote) {
        emptyNote.hidden = !(unlockedOnly && visibleCount === 0);
      }
    }

    let active;
    function hide() {
      view.hidden = true;
      grid.inert = false;
      close.inert = false;
      active?.focus();
    }
    function show(id) {
      active = tiles.find((x) => x.li.dataset.cg === id).b;
      grid.inert = true;
      close.inert = true;
      const pan = el("div", null, "zoom-pan");
      const label = L.has?.(id + ".name")
        ? L.text(id + ".name")
        : (titles?.[id] || active.getAttribute("aria-label"));
      const fullRaw = cgArt(id);
      const picture = renderCgArt(fullRaw, label);
      const zoom = button("+", toggle, "s03-btn ghost magnify");
      zoom.setAttribute("aria-label", L.t("Zoom"));
      zoom.setAttribute("aria-pressed", "false");
      function toggle() {
        const enlarged = pan.classList.toggle("enlarged");
        zoom.setAttribute("aria-pressed", String(enlarged));
        zoom.textContent = enlarged ? "−" : "+";
        pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) / 2;
        pan.scrollTop = (pan.scrollHeight - pan.clientHeight) / 2;
      }
      picture.onclick = toggle;
      pan.append(picture);
      const image = picture.querySelector("img");
      const save = el("a", L.t("Save illustration"), "s03-btn ghost save-illustration");
      save.hidden = true;
      if (image) {
        const full = image.src;
        const fallback = image.onerror;
        image.onload = () => {
          if (image.src !== full || !full.includes("/cgs/")) return;
          save.href = full;
          save.download = full.split("/").pop().split("?")[0];
          save.hidden = false;
        };
        image.onerror = () => {
          const small = parseCgQuad(cgArt(id, true)).base;
          image.onerror = () => {
            fallback();
            zoom.hidden = true;
            picture.onclick = null;
            picture.textContent = label;
          };
          if (small && small !== full) image.src = small;
          else image.onerror();
        };
      }
      view.replaceChildren(pan, save, zoom, button("×", hide, "s03-btn ghost"));
      view.hidden = false;
      view.lastChild.setAttribute("aria-label", L.t("Close"));
      view.lastChild.focus();
    }
    d.append(title, close, count, ...(filterBar ? [filterBar] : []), ...(emptyNote ? [emptyNote] : []), grid, view);
    function paint(Lx) {
      title.textContent = Lx.t("Gallery");
      close.textContent = Lx.t("Close");
      const openN = tiles.filter((x) => x.open).length;
      count.textContent = Lx.t("{n} of {m} unlocked", { n: openN, m: cgList.length });
      if (enableFilter) {
        const curLang = Lx.lang || "en";
        if (unlockedPill) unlockedPill.textContent = cgCopy("unlocked", curLang, { n: openN });
        if (allPill) allPill.textContent = cgCopy("all", curLang, { m: cgList.length });
        if (emptyNote) {
          emptyNote.replaceChildren(
            el("span", cgCopy("empty", curLang)),
            button(cgCopy("viewAll", curLang, { m: cgList.length }), () => {
              unlockedOnly = false;
              syncFilter();
            }, "s03-btn ghost"),
          );
        }
        syncFilter();
      }
      for (const x of tiles) {
        const id = x.li.dataset.cg;
        const name = id + ".name";
        const label = x.open
          ? (Lx.has?.(name) ? Lx.text(name) : (titles?.[id] || ""))
          : "";
        x.b.lastChild.textContent = x.open ? "" : Lx.t("Locked");
        x.b.setAttribute("aria-label", ["CG " + x.b.querySelector(".no").textContent, label,
          Lx.t(x.open ? "Zoom" : "Locked")].filter(Boolean).join(" · "));
      }
    }
    paint(L);
    // A second native close request can bypass cancel after opening several
    // pictures in a row. Resolve one layer per keypress and keep the grid alive.
    d.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      if (!view.hidden) hide();
      else done(null);
    });
    d.oncancel = (e) => {
      e.preventDefault();
      if (!view.hidden && e.cancelable) hide();
      else done(null);
    };
    d.onclose = () => done(null);
    return { paint };
  });
}

// Gentle falling snow. Canvas when motion is allowed, nothing otherwise.
export function snow(host, { reduced = () => false, embers = false, petals = null } = {}) {
  ensureCss();
  const canvas = el("canvas", null, "s03-snow");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.embers = String(embers);
  host.append(canvas);
  if (reduced()) {
    canvas.dataset.still = "true";
    return { remove: () => canvas.remove(), canvas };
  }
  const ctx = canvas.getContext?.("2d");
  let raf,
    flakes = [];
  function size() {
    const d = Math.min(1.5, devicePixelRatio || 1);
    canvas.width = Math.max(1, canvas.clientWidth * d);
    canvas.height = Math.max(1, canvas.clientHeight * d);
    const n = petals ? (canvas.clientWidth < 600 ? 14 : 32) : (canvas.clientWidth < 600 ? 40 : 90);
    flakes = Array.from({ length: n }, (_, i) => ({
      x: (i * 97.13) % 1,
      y: (i * 53.71) % 1,
      r: 0.6 + ((i * 7) % 5) * 0.45,
      v: 0.00025 + ((i * 13) % 7) * 0.00006,
      w: (i % 9) / 9,
    }));
  }
  let previous = performance.now();
  function paint(now) {
    if (!ctx) return;
    if (reduced()) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.dataset.still = "true";
      return;
    }
    if (document.hidden || host.dataset.paused === "true" || host.parentElement?.querySelector("dialog[open]")) {
      previous = now;
      raf = requestAnimationFrame(paint);
      return;
    }
    const { width: W, height: H } = canvas;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = embers ? "rgba(255,180,75,.85)" : "rgba(244,246,248,.78)";
    const delta = Math.min(48, now - previous);
    previous = now;
    for (const f of flakes) {
      f.y = (1 + f.y + f.v * delta * (embers ? -1 : 1)) % 1;
      const x = (f.x + 0.012 * Math.sin(now / 1800 + f.w * 6)) * W;
      ctx.beginPath();
      const radius = f.r * (W / canvas.clientWidth || 1);
      if (petals) {
        const turn = now * .0014 + f.w * 11;
        const width = (3 + radius) * (.28 + Math.abs(Math.cos(turn)));
        ctx.fillStyle = petals === "plum" ? "rgba(242,114,124,.82)" : "rgba(255,250,228,.88)";
        ctx.ellipse(x + 18 * Math.sin(turn), f.y * H, width, radius + 1, turn, 0, Math.PI * 2);
      } else ctx.arc(x, f.y * H, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    raf = requestAnimationFrame(paint);
  }
  size();
  addEventListener("resize", size);
  raf = requestAnimationFrame(paint);
  return {
    canvas,
    remove() {
      cancelAnimationFrame(raf);
      removeEventListener("resize", size);
      canvas.remove();
    },
  };
}

// Two stacked layers; the incoming one fades in over the outgoing one.
export function crossfade(host, src, { cls = "layer", reduced = false, fallback, instant = false } = {}) {
  const prev = host.querySelector("." + cls + "[data-live=true]");
  if (prev?.dataset.src === (src || "")) return prev;
  const next = el("div", null, cls);
  next.dataset.src = src || "";
  next.dataset.live = "true";
  if (instant) next.style.transition = "opacity .12s ease";
  if (src) {
    const img = el("img");
    img.alt = "";
    img.decoding = "async";
    img.src = src;
    img.onerror = () => {
      if (fallback && fallback !== src && !next.dataset.neutral) {
        next.dataset.neutral = "true";
        img.src = fallback;
        return;
      }
      img.remove();
      next.dataset.fallback = "true";
    };
    next.append(img);
  } else next.dataset.fallback = "true";
  host.append(next);
  if (prev) prev.dataset.live = "false";
  // Cap lingering outgoing layers during rapid skipping so decoded bitmaps never accumulate.
  const stale = [...host.querySelectorAll("." + cls + "[data-live=false]")];
  while (stale.length > (instant ? 0 : 1)) stale.shift()?.remove();
  const reveal = () => {
    if (next.dataset.live !== "true") return;
    next.dataset.shown = "true";
    for (const old of host.querySelectorAll("." + cls + "[data-live=false]")) {
      old.dataset.shown = "false";
      if (reduced || instant) old.remove();
      else setTimeout(() => old.remove(), 630);
    }
  };
  const img = next.querySelector("img");
  if (reduced || !img || (instant && img.complete && img.naturalWidth > 0)) {
    reveal();
  } else if (instant) {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      reveal();
    };
    const fallbackTimer = setTimeout(done, 260);
    img.decode().catch(() => {}).then(() => {
      clearTimeout(fallbackTimer);
      done();
    });
  } else {
    img.decode().catch(() => {}).then(() => requestAnimationFrame(reveal));
  }
  return next;
}

const DRAMATIC = /thunder|crash|slam|strike|gong|shatter|scream|clash|impact|drum|explo|blade|sword|arrow|poison|fire|flame/i;
export const isDramatic = (sfxId) => !!sfxId && DRAMATIC.test(sfxId);
export function shake(stage, { reduced = false } = {}) {
  if (reduced || !stage.animate) return;
  stage.animate(
    [
      { transform: "translate(0,0)" },
      { transform: "translate(-6px,2px)" },
      { transform: "translate(5px,-3px)" },
      { transform: "translate(-3px,1px)" },
      { transform: "translate(0,0)" },
    ],
    { duration: 360, easing: "ease-out" },
  );
}
export function flash(stage, { reduced = false } = {}) {
  if (reduced) return;
  const f = el("div", null, "s03-flash");
  f.setAttribute("aria-hidden", "true");
  stage.append(f);
  setTimeout(() => f.remove(), 520);
}
// Warms the browser cache for the scene that comes next (bounded LRU set).
const warmed = new Set();
const MAX_WARMED = 64;
export function preload(urls) {
  for (const url of urls) {
    if (!url || warmed.has(url)) continue;
    if (warmed.size >= MAX_WARMED) {
      const oldest = warmed.values().next().value;
      if (oldest) warmed.delete(oldest);
    }
    warmed.add(url);
    const img = new Image();
    img.decoding = "async";
    img.onload = img.onerror = () => {
      img.onload = img.onerror = null;
    };
    img.src = url;
  }
  return warmed.size;
}
