import {
  listStories,
  getStory,
  normalizePreferences,
  computeRouteCompatibility,
  validateStoryPackage,
} from "./packages.js";
import { genres } from "./dreamlife-schemas.js";
import { groups, boundaries } from "./eligibility.js";
import * as dictionaries from "./locales.js";
import { words, formatReset, lang } from "./quota.js";
import { tr, genreLabel } from "./copy.js";
import { boutique, wardrobeFor, pendingLook } from "../episode/boutique.js";
import { translate } from "../episode/ui.js";
import { s03Banner, STORY_ID as S03 } from "./stories/story03_loader.js";
import { isW2StoryId } from "./stories/w2_loader.js";
import { mountW2CampaignShelf, renderW2Hub } from "./stories/w2_hub.js";
import { CG_IDS } from "../episode/modals/cg_gallery.js";
import { getPass5LibraryCoverUrl, isPass5EnabledForStory } from "../episode/w2_pass5_presentation.js";

const CG_COL_COPY = Object.freeze({
  cgTabLabel: { vi: "Thư viện tranh", en: "CG Gallery", zh: "插画廊", id: "Galeri CG" },
  cgGalleryHeading: { vi: "Khoảnh khắc đã mở khóa", en: "Unlocked Moments", zh: "已解锁瞬间", id: "Momen Terbuka" },
  cgUnlocked: { vi: "{n}/{m} đã mở", en: "{n} of {m} unlocked", zh: "已解锁 {n}/{m}", id: "{n} dari {m} terbuka" },
  cgTryS03: { vi: "Mở Story 03", en: "Open Story 03", zh: "进入 Story 03", id: "Buka Story 03" },
  cgUnlockedOnly: { vi: "Đã mở ({n})", en: "Unlocked ({n})", zh: "已解锁 ({n})", id: "Terbuka ({n})" },
  cgAllMoments: { vi: "Tất cả ({m})", en: "All ({m})", zh: "全部 ({m})", id: "Semua ({m})" },
  cgAllStories: { vi: "Tất cả truyện", en: "All stories", zh: "全部故事", id: "Semua cerita" },
  cgStory03: { vi: "Story 03 · Trường An", en: "Story 03", zh: "Story 03", id: "Story 03" },
  cgLocked: { vi: "Chưa mở khóa", en: "Locked", zh: "未解锁", id: "Terkunci" },
  cgEmptyUnlocked: {
    vi: "Mỗi chương truyện và lựa chọn quan trọng sẽ mở khóa khung tranh lưu niệm trong bộ sưu tập của bạn. Khám phá bản xem trước Chương 1 không tiết lộ nội dung bên dưới!",
    en: "Choices and chapter milestones unlock keepsake illustrations for your collection. Explore spoiler-free Chapter 1 previews below and collect your first moment!",
    zh: "关键选择与章节进度将解锁专属珍藏插画。浏览下方无剧透的第 1 章预览，收集你的首张插画！",
    id: "Pilihan penting dan pencapaian bab membuka ilustrasi kenangan di koleksimu. Jelajahi pratinjau Bab 1 bebas spoiler di bawah untuk mulai mengoleksi!",
  },
  cgShowcaseBadge: {
    vi: "Phòng trưng bày tuyển chọn",
    en: "Sunroom Curated Showcase",
    zh: "日光室精选展廊",
    id: "Galeri Kurasi Sunroom",
  },
  cgShowcaseTitle: {
    vi: "Khởi đầu bộ sưu tập tranh lưu niệm",
    en: "Welcome to Your Keepsake CG Gallery",
    zh: "欢迎来到珍藏插画廊",
    id: "Selamat Datang di Galeri Ilustrasi Kenangan",
  },
  cgShowcaseTag: {
    vi: "Chương 1 · Không tiết lộ",
    en: "Ch. 1 · Spoiler-Free",
    zh: "第 1 章 · 无剧透",
    id: "Bab 1 · Bebas Spoiler",
  },
  cgReadCh1: {
    vi: "Đọc Chương 1",
    en: "Read Chapter 1",
    zh: "阅读第 1 章",
    id: "Baca Bab 1",
  },
  cgShowAllBtn: { vi: "Xem tất cả các ô ({m})", en: "Browse All Slots ({m})", zh: "浏览全部栏位 ({m})", id: "Lihat Semua Slot ({m})" },
});

function cgColText(langCode, key, vars) {
  const l = ["vi", "en", "zh", "id"].includes(langCode) ? langCode : "en";
  let s = CG_COL_COPY[key]?.[l] || CG_COL_COPY[key]?.en || key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
  return s;
}

const CG_COL_CSS = `
.w3-cg-controls{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.65rem;margin:.75rem 0 1rem}
.w3-cg-filter-group{display:flex;flex-wrap:wrap;gap:.45rem;align-items:center}
.w3-cg-filter-btn{min-height:38px;padding:.35rem .85rem;border-radius:999px;font-size:.82rem;cursor:pointer}
.w3-cg-filter-btn[aria-pressed="true"]{background:#303342 !important;color:#fffaf2 !important;font-weight:700}
.w3-cg-story-select{min-height:38px;padding:.35rem .75rem;border-radius:999px;border:1px solid #30334233;background:#fffaf2;color:#303342;font:inherit;font-size:.82rem}
.w3-cg-col-grid{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,185px),1fr));gap:.85rem}
.w3-cg-col-card{border-radius:14px;overflow:hidden;background:#fffaf2;border:1px solid #30334222}
.w3-cg-col-card a{display:flex;flex-direction:column;text-decoration:none;color:inherit;height:100%}
.w3-cg-col-thumb{position:relative;aspect-ratio:16/10;background:linear-gradient(145deg,#252836,#3a3346);overflow:hidden;display:flex;align-items:center;justify-content:center}
.w3-cg-col-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.w3-cg-locked-placeholder{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.35rem;background:radial-gradient(circle at 50% 35%,rgba(247,201,107,.16),transparent 65%),linear-gradient(150deg,#232634,#352b3f);color:#f3e9dc}
.w3-cg-veil{padding:.22rem .62rem;border-radius:999px;font-size:.72rem;font-weight:700;letter-spacing:.05em;background:rgba(16,18,28,.72);color:#f7c96b;border:1px solid rgba(247,201,107,.35)}
.w3-cg-col-card strong{padding:.55rem .7rem .2rem;font-size:.84rem;line-height:1.3}
.w3-cg-col-card small{padding:0 .7rem .6rem;font-size:.74rem;color:#5a5d70}
.w3-cg-empty{padding:1.2rem;border-radius:18px;background:linear-gradient(155deg,#fffaf2 0%,#f9efe2 58%,#f2e8eb 100%);border:1px solid #d4af3766;display:grid;gap:1rem;margin:.5rem 0 1rem;box-shadow:0 10px 28px rgba(48,51,66,.08)}
.w3-cg-showcase-head{display:grid;gap:.4rem}
.w3-cg-showcase-badge{justify-self:start;padding:.24rem .72rem;border-radius:999px;font-size:.74rem;font-weight:700;letter-spacing:.04em;background:#303342;color:#fffaf2}
.w3-cg-showcase-head h3{margin:0;font-size:1.12rem;color:#232634}
.w3-cg-showcase-head p{margin:0;font-size:.9rem;line-height:1.5;color:#4a4d5e;max-width:66ch}
.w3-cg-showcase-grid{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:.85rem}
.w3-cg-showcase-card{border-radius:14px;overflow:hidden;background:#fff;border:1px solid #3033421f;box-shadow:0 6px 18px rgba(48,51,66,.07)}
.w3-cg-showcase-card a{display:flex;flex-direction:column;text-decoration:none;color:inherit;height:100%}
.w3-cg-showcase-thumb{position:relative;aspect-ratio:16/10;background:linear-gradient(145deg,#252836,#3a3346);overflow:hidden}
.w3-cg-showcase-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.w3-cg-showcase-tag{position:absolute;left:8px;bottom:8px;padding:.18rem .56rem;border-radius:999px;font-size:.7rem;font-weight:700;background:rgba(18,22,31,.82);color:#f7d894;border:1px solid rgba(212,175,55,.45)}
.w3-cg-showcase-card strong{padding:.55rem .75rem .18rem;font-size:.88rem;color:#232634}
.w3-cg-showcase-card small{padding:0 .75rem .65rem;font-size:.76rem;color:#5a5d70}
.w3-cg-showcase-actions{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center}
.w3-cg-showcase-actions :is(a,button){min-height:44px;display:inline-flex;align-items:center;justify-content:center;padding:.5rem 1.05rem;border-radius:999px;font-weight:600;text-decoration:none}
.w3-cg-showcase-cta-primary{background:#a4243b !important;color:#fffaf2 !important;border:1px solid #d4af3799 !important}
`;

let cgColCssInjected = false;
function ensureCgColCss() {
  if (typeof document === "undefined") return;
  if (cgColCssInjected || document.querySelector("[data-w3-cg-col-css]")) {
    cgColCssInjected = true;
    return;
  }
  const s = document.createElement("style");
  s.dataset.w3CgColCss = "";
  s.textContent = CG_COL_CSS;
  document.head.append(s);
  cgColCssInjected = true;
}

let cgFilterMode = "unlocked";
let cgStoryFilter = "all";
export {
  listStories,
  getStory,
  normalizePreferences,
  computeRouteCompatibility,
  validateStoryPackage,
};
const base = "#/dreamlife";
const css = new URL("./catalogue.css", import.meta.url).href;
const positions = new Map();
// VI / EN / ZH / ID are first-class in the Story Hub bar. Other app languages
// stay available in Settings.
const HUB_LANGS = { vi: "VI", en: "EN", zh: "中文", id: "ID" };
const docLang = () => (document.documentElement.lang || "en").slice(0, 2);
function langBar(ctx) {
  const nav = el("nav", null, "lang-switch");
  nav.setAttribute("aria-label", tr("Language"));
  for (const [id, label] of Object.entries(HUB_LANGS)) {
    const b = btn(label, () => ctx.setLang(id));
    b.dataset.langOption = id;
    b.lang = id === "zh" ? "zh-CN" : id;
    b.setAttribute("aria-pressed", String(docLang() === id));
    nav.append(b);
  }
  return nav;
}
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function btn(label, fn) {
  const node = el("button", label);
  node.type = "button";
  node.onclick = fn;
  return node;
}
function link(label, path) {
  const node = el("a", label);
  node.href = path;
  return node;
}
function picture(ctx, key, alt, variant) {
  const p = el("picture");
  Promise.resolve()
    .then(() => ctx.media?.resolve(key, variant))
    .then((record) => {
      if (ctx.signal?.aborted) return;
      const url =
        typeof record === "string" ? record : record?.src || record?.url;
      if (
        !url ||
        /(?:^|[\\/])\.\.(?:[\\/]|$)|%2e|%5c/i.test(url) ||
        new URL(url, document.baseURI).origin !== location.origin
      )
        throw Error();
      const img = el("img");
      img.alt = alt;
      img.src = url;
      p.append(img);
      img.onerror = () =>
        p.replaceChildren(el("span", tr("Artwork unavailable")));
    })
    .catch(() => p.replaceChildren(el("span", tr("Artwork unavailable"))));
  return p;
}
function railControls(rail, title) {
  const controls = el("nav");
  controls.setAttribute("aria-label", title);
  for (const [label, dir] of [
    [tr("Previous"), -1],
    [tr("Next"), 1],
  ]) {
    const b = btn(label, () =>
      rail.scrollBy({
        left: dir * rail.clientWidth * 0.8,
        behavior: "instant",
      }),
    );
    b.setAttribute("aria-label", label + " " + title);
    controls.append(b);
  }
  return controls;
}
function radioGroup(labels, selected, onChange, title) {
  const box = el("div");
  box.setAttribute("role", "radiogroup");
  box.setAttribute("aria-label", title);
  function mark(id) {
    for (const [i, b] of [...box.children].entries()) {
      b.setAttribute("aria-checked", String(labels[i][0] === id));
      b.tabIndex = (id ? labels[i][0] === id : i === 0) ? 0 : -1;
    }
  }
  for (const [i, [id, label]] of labels.entries()) {
    const b = btn(label, () => {
      mark(id);
      onChange(id);
    });
    b.setAttribute("role", "radio");
    b.setAttribute("aria-label", label);
    b.onkeydown = (e) => {
      const delta = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[
        e.key
      ];
      if (!delta) return;
      e.preventDefault();
      const next = box.children[(i + delta + labels.length) % labels.length];
      next.focus();
      next.click();
    };
    box.append(b);
  }
  mark(selected);
  return box;
}
export function portraitPicker(story, selected, onChange, ctx) {
  const box = radioGroup(
    story.portraitOptions.map((p) => [p.id, p.label]),
    selected,
    onChange,
    tr("Who will you be?"),
  );
  box.className = "portraits";
  story.portraitOptions.forEach((p, i) => {
    const b = box.children[i];
    b.dataset.portrait = p.id;
    b.prepend(picture(ctx, p.src, p.label, "sm"));
  });
  return box;
}
export function openPreferences(
  ctx,
  input,
  { story, onSave, returnEl, host = document.body } = {},
) {
  const draft = normalizePreferences(input);
  const dict = {
    ...dictionaries.en,
    ...dictionaries[document.documentElement.lang],
  };
  const d = el("dialog", null, "w3-prefs");
  d.setAttribute("aria-label", tr("Identity & romance"));
  const out = el("output");
  out.setAttribute("aria-live", "polite");
  function explain() {
    const n = story
      ? Object.values(computeRouteCompatibility(story, draft)).filter(
          (x) => x.eligible,
        ).length
      : 0;
    if (
      !story &&
      ["both", "romance"].includes(draft.romancePreference) &&
      !["none", "per_story"].includes(draft.interestedGender)
    ) {
      out.textContent = tr(
        "Each story checks its cast against these preferences.",
      );
      return;
    }
    if (
      draft.interestedGender === "per_story" &&
      ["both", "romance"].includes(draft.romancePreference)
    ) {
      out.textContent = tr(
        "Choose an interest in the story preferences to enable a compatible route.",
      );
      return;
    }
    out.textContent = n
      ? tr("{n} compatible romance routes.", { n })
      : tr("Romance is off. You can still build trust and rivalries.");
  }
  const header = el("header"),
    body = el("section"),
    footer = el("footer");
  const close = btn(tr("Close"), () => d.close());
  header.append(
    el("h2", tr(story ? "Story preferences" : "Identity & romance")),
    close,
  );
  d.append(header, body, footer);
  for (const [key, values] of Object.entries(groups)) {
    body.append(
      el("h3", dict[key]),
      radioGroup(
        values.map((v) => [v, dict[v]]),
        draft[key],
        (v) => {
          draft[key] = v;
          explain();
        },
        dict[key],
      ),
    );
  }
  body.append(el("h3", tr("Content boundaries")));
  for (const key of boundaries) {
    const b = btn(dict[key], () => {
      draft.boundaries = draft.boundaries.includes(key)
        ? draft.boundaries.filter((v) => v !== key)
        : [...draft.boundaries, key];
      b.setAttribute("aria-pressed", draft.boundaries.includes(key));
      explain();
    });
    b.setAttribute("aria-pressed", draft.boundaries.includes(key));
    body.append(b);
  }
  const label = el("label", tr("Private boundary"));
  const field = el("textarea");
  field.value = draft.customBoundary;
  field.maxLength = 500;
  field.oninput = () => {
    draft.customBoundary = field.value;
    explain();
  };
  label.append(field);
  const save = btn(tr("Save preferences"), async () => {
    save.disabled = true;
    try {
      await onSave(normalizePreferences(draft));
      d.close();
    } catch {
      out.textContent = tr("Preferences could not be saved. Retry.");
    } finally {
      save.disabled = false;
    }
  });
  body.append(label, out);
  footer.append(
    el("p", tr("Defaults apply to future runs.")),
    btn(tr("Cancel"), () => d.close()),
    save,
  );
  host.append(d);
  d.onclose = () => {
    d.remove();
    if (returnEl?.isConnected) returnEl.focus();
    else
      [...host.querySelectorAll("button")]
        .find((b) => b.textContent === returnEl?.textContent)
        ?.focus();
  };
  ctx.signal?.addEventListener("abort", () => d.remove(), { once: true });
  explain();
  d.showModal();
  return d;
}
export function mount(host, route, ctx) {
  if (!document.querySelector('link[href="' + css + '"]')) {
    const sheet = el("link");
    sheet.rel = "stylesheet";
    sheet.href = css;
    document.head.append(sheet);
  }
  const root = el("section", null, "wi3 w3-cat");
  host.replaceChildren(root);
  const sourceHash = location.hash;
  const path = sourceHash.split("?")[0],
    query = new URLSearchParams(location.hash.split("?")[1]);
  const identity = ctx.identity.snapshot(),
    ownerId = identity.owner || identity.id;
  let partitionReady = false;
  let beginning = false;
  let snap = {},
    disposed = false,
    feature = 0,
    tab = query.get("tab") === "cg" ? "cg" : path.endsWith("/character") ? "looks" : "active",
    focusStory,
    selection,
    quickFocus = null,
    quickNote = "",
    name = "";
  const alive = () =>
    !disposed &&
    !ctx.signal?.aborted &&
    (ctx.identity.snapshot().owner || ctx.identity.snapshot().id) === ownerId;
  const badge = (s) =>
    el("small", tr(s.isSampleDemo ? "Sample Story" : "Private story"), "badge");
  // Inline Dossier preferences: three compact rows that update the cast cards
  // at once. The full Story preferences sheet stays one tap away.
  function quickPrefs(s, effective) {
    const dict = {
      ...dictionaries.en,
      ...dictionaries[lang()],
    };
    const box = el("section", null, "quick-prefs");
    box.setAttribute("aria-label", tr("Quick preferences"));
    for (const [key, label] of [
      ["playerGender", "I am"],
      ["interestedGender", "Interested in"],
      ["romancePreference", "Mode"],
    ]) {
      const row = el("div", null, "quick-row");
      row.dataset.pref = key;
      row.append(
        el("span", tr(label), "quick-label"),
        radioGroup(
          groups[key].map((v) => [v, dict[v]]),
          effective[key],
          (v) => savePref(s, effective, key, v),
          tr(label),
        ),
      );
      box.append(row);
    }
    const out = el("output", quickNote);
    out.setAttribute("aria-live", "polite");
    box.append(out);
    return box;
  }
  async function savePref(s, effective, key, value) {
    if (effective[key] === value || !alive()) return;
    const next = normalizePreferences({ ...effective, [key]: value });
    const before = snap.profile;
    // Show the effect immediately; the store confirms or the view reverts.
    snap = {
      ...snap,
      profile: {
        ...(before || {}),
        overrides: { ...(before?.overrides || {}), [s.id]: next },
      },
    };
    quickFocus = key;
    quickNote = "";
    render();
    try {
      if (!partitionReady || !ctx.store?.updatePreferences) throw Error();
      const result = await ctx.store.updatePreferences({
        storyId: s.id,
        prefs: next,
      });
      if (result?.error || result?.ok === false) throw Error();
      quickNote = tr("Saved for this story.");
    } catch {
      if (!alive()) return;
      snap = { ...snap, profile: before };
      quickNote = tr("Preferences could not be saved. Retry.");
    }
    if (!alive()) return;
    quickFocus = key;
    render();
  }
  // Wardrobe before Chapter 1: preview every look on the chosen portrait.
  let lookStyle;
  function lookbook(s, portrait) {
    const options = wardrobeFor(s.chapters[0]);
    if (!options || s.id !== "sample_gala") return null;
    const box = el("div", null, "lookbook"),
      host = el("div", null, "episode lookbook-host"),
      open = btn(tr("Wardrobe"), show),
      note = el("small");
    open.className = "wardrobe";
    box.append(open, note, host);
    const lookName = (sku) =>
      ["Classic", "Evening", "Gilded", "Constellation"][
        Math.max(0, options.findIndex((x) => x.id === sku))
      ];
    function sync() {
      open.disabled = !portrait();
      const t = translate(lang());
      note.textContent = tr("Look for Chapter 1: {look}", {
        look: t(lookName(pendingLook(s.id) || "gala_outfit_free")),
      });
    }
    function show() {
      if (!portrait()) return;
      lookStyle ??= (() => {
        const sheet = el("link");
        sheet.rel = "stylesheet";
        sheet.href = new URL("../episode/stage.css", import.meta.url).href;
        document.head.append(sheet);
        return new Promise((ok) => {
          sheet.onload = sheet.onerror = ok;
        });
      })();
      lookStyle.then(() => {
        if (!alive() || !box.isConnected) return;
        boutique({
          root: host,
          r: {
            portraitId: portrait(),
            outfit: pendingLook(s.id) || "gala_outfit_free",
          },
          options,
          data: {
            owned: snap.owned || [],
            pricing: snap.pricing,
            balance: snap.balance,
            demo: snap.demo,
          },
          media: ctx.media,
          t: translate(lang()),
          onPick: (sku) => {
            pendingLook(s.id, sku === "gala_outfit_free" ? null : sku);
            sync();
          },
        });
      });
    }
    sync();
    return { box, sync };
  }
  function render() {
    root.replaceChildren();
    if (!alive()) return;
    const owner = { id: ownerId, packages: snap.packages },
      prefs = normalizePreferences(snap.profile?.preferences);
    const rows = listStories({}, owner),
      runs = snap.runs || [];
    function preferences(story) {
      const b = btn(tr(story ? "Story preferences" : "Identity & romance"), () =>
        openPreferences(
          ctx,
          story ? snap.profile?.overrides?.[story.id] || prefs : prefs,
          {
            host: root,
            story,
            returnEl: b,
            onSave: async (value) => {
              if (!alive() || !partitionReady || !ctx.store?.updatePreferences)
                throw Error();
              const result = await ctx.store.updatePreferences({
                storyId: story?.id || null,
                prefs: value,
              });
              if (result?.error || result?.ok === false || !alive())
                throw Error();
              await refresh();
            },
          },
        ),
      );
      return b;
    }
    const bar = el("header", null, "game-bar");
    bar.append(
      link("What If?", "#/"),
      btn(
        snap.remaining == null
          ? tr("Allowance unavailable")
          : words().chip(snap.remaining),
        () =>
          ctx.openDialog(
            "allowance",
            {
              remaining: snap.remaining,
              limit: snap.limit,
              resetAt: snap.resetAt,
              zone: snap.zone,
            },
            document.activeElement,
          ),
      ),
      preferences(),
      btn(
        snap.balance == null
          ? tr("Coins unavailable")
          : snap.demo
            ? words().coins(snap.balance)
            : tr("Coins {n}", { n: snap.balance }),
        () => ctx.navigate("#/store"),
      ),
    );
    if (typeof ctx.setLang === "function") bar.append(langBar(ctx));
    const dock = el("nav", null, "game-dock");
    for (const [label, suffix] of [
      ["Lobby", ""],
      ["Library", "/library"],
      ["Create", "/create"],
      ["My stories", "/collection"],
    ])
      dock.append(link(tr(label), base + suffix));
    for (const a of dock.children) {
      if (a.hash === path) a.setAttribute("aria-current", "page");
    }
    const palace = snap.s03?.runs?.[S03];
    const card = (s, rail = false) => {
      const li = el("li"),
        a = link("", base + "/story/" + s.id);
      a.dataset.story = s.id;
      a.onclick = () => {
        focusStory = s.id;
      };
      a.append(
        picture(ctx, rail ? s.hero : s.cover, s.title, rail ? "rail" : "sm"),
        badge(s),
        el("h2", s.title),
        el("p", s.premise),
        el(
          "p",
          tr("{n} playable chapter · {m} planned", {
            n: s.playable,
            m: s.plannedChapters,
          }),
        ),
      );
      li.append(a);
      return li;
    };
    if (path.includes("/story/") && isW2StoryId(path.split("/").at(-1))) {
      const targetId = path.split("/").at(-1);
      root.dataset.view = "story";
      const back = positions.get(ownerId + "|source") || base + "/library";
      const loading = el("p", ctx.t("dl") + "…", "route-loading");
      loading.setAttribute("role", "status");
      root.append(loading);
      renderW2Hub(root, targetId, ctx, { back }).catch(() => {
        if (alive()) root.replaceChildren(el("h1", tr("Story unavailable")), btn(tr("Retry"), render), link(tr("Back to library"), base + "/library"));
      });
      return;
    }
    if (path.includes("/story/") && path.split("/").at(-1) === S03) {
      // The flagship story keeps its own Dossier with MC presets and CG Gallery.
      root.dataset.view = "story";
      const back = positions.get(ownerId + "|source") || base + "/library";
      const loading = el("p", ctx.t("dl") + "…", "route-loading");
      loading.setAttribute("role", "status");
      root.append(loading);
      import("./stories/story03_hub.js")
        .then((m) => alive() && m.renderS03Hub(root, ctx, { back }))
        .catch(() => {
          if (alive()) root.replaceChildren(el("h1", tr("Story unavailable")), btn(tr("Retry"), render), link(tr("Back to library"), base + "/library"));
        });
      return;
    }
    if (path.includes("/story/")) {
      const s = getStory(route.id || path.split("/").at(-1), null, owner);
      root.dataset.view = "story";
      root.append(
        link(
          tr("Back to library"),
          positions.get(ownerId + "|source") || base + "/library",
        ),
      );
      if (!s) {
        root.append(el("h1", tr("Story unavailable")));
        return;
      }
      const savedLook = snap.looks?.[s.id];
      if (
        selection === undefined &&
        savedLook &&
        s.portraitOptions.some((p) => p.id === savedLook.portraitId)
      ) {
        selection = savedLook.portraitId;
        name = savedLook.name || "";
      }
      const effective = normalizePreferences(
        snap.profile?.overrides?.[s.id] || prefs,
      );
      root.append(preferences(s));
      const back = picture(ctx, s.back, "");
      back.className = "soft-back";
      back.setAttribute("aria-hidden", "true");
      root.prepend(back);
      const wrap = el("div", null, "dossier-layout"),
        left = el("article", null, "synopsis"),
        right = el("section", null, "casting");
      const summary = el("div");
      summary.append(
        badge(s),
        el("h1", s.title),
        el("p", s.premise),
        el(
          "p",
          tr("{n} playable chapter · {m} planned", {
            n: s.chapters.length,
            m: s.plannedChapters,
          }),
        ),
        el("p", s.contentNotes),
      );
      left.append(
        picture(ctx, s.cover, s.title),
        summary,
        quickPrefs(s, effective),
        el("h2", tr("Meet the cast")),
      );
      const compat = computeRouteCompatibility(s, effective),
        cast = el("ul", null, "cast");
      for (const npc of s.cast) {
        const li = el("li");
        li.dataset.actor = npc.id;
        li.dataset.route = compat[npc.id].reason;
        li.append(
          picture(ctx, npc.portrait, npc.name),
          el("strong", npc.name),
          el("span", compat[npc.id].routes.map((x) => tr(x)).join(" / ")),
          el(
            "small",
            tr(
              {
                mode: "Your relationship mode keeps this route platonic.",
                interest: "Your interest setting keeps this route platonic.",
                boundary: "Your boundaries keep this route platonic.",
                unavailable: "This character supports platonic paths.",
                compatible: "Romance Route Eligible",
              }[compat[npc.id].reason],
            ),
          ),
        );
        cast.append(li);
      }
      left.append(cast);
      const field = el("input");
      field.value = name;
      field.autocomplete = "off";
      const label = el("label", tr("Your name"));
      label.append(field);
      const note = el("output");
      const start = btn(tr("Start chapter 1"), async () => {
        if (start.disabled || beginning || !alive()) return;
        beginning = true;
        start.disabled = true;
        try {
          const result = await ctx.store.begin({
            commandId: crypto.randomUUID(),
            storyId: s.id,
            packageVersion: s.packageVersion,
            chapterId: s.chapters[0].chapterId,
            portraitId: selection,
            name: name.trim(),
            prefs: effective,
          });
          if (!alive()) return;
          if (result?.error === "exhausted") {
            exhausted = true;
            note.textContent = blockedNote(result.resetAt || snap.resetAt);
            return;
          }
          if (
            result?.error ||
            result?.ok === false ||
            !result?.runId ||
            result.revision == null ||
            !result.checkpoint
          )
            throw Error();
          ctx.navigate(base + "/play/" + s.id);
        } catch {
          note.textContent = tr(
            "Chapter could not be opened. Check your connection and try again. Your allowance was not used.",
          );
        } finally {
          beginning = false;
          check();
        }
      });
      const unlocked = !!snap.unlocked?.[s.id]?.includes("ch1");
      let exhausted = !unlocked && snap.remaining === 0;
      const blockedNote = (at) => {
        const when = formatReset(at, undefined, snap.zone);
        return when ? words().blockedFull(when) : words().blocked;
      };
      function check() {
        start.textContent = exhausted
          ? words().blocked
          : tr("Start chapter 1");
        start.disabled =
          beginning ||
          exhausted ||
          !partitionReady ||
          !ctx.store?.begin ||
          !selection ||
          !name.trim() ||
          /[\x00-\x1f\x7f]/.test(name) ||
          [...new Intl.Segmenter().segment(name.trim())].length > 24;
      }
      field.oninput = () => {
        name = field.value;
        check();
      };
      const looks = lookbook(s, () => selection);
      right.append(
        el("h2", tr("Who will you be?")),
        portraitPicker(
          s,
          selection,
          (id) => {
            selection = id;
            check();
            looks?.sync();
          },
          ctx,
        ),
        ...(looks ? [looks.box] : []),
        label,
        note,
        start,
      );
      note.textContent =
        partitionReady && ctx.store?.begin
          ? unlocked
            ? tr("Already unlocked. Resume free.")
            : exhausted
              ? blockedNote(snap.resetAt)
              : snap.remaining != null
                ? words().start(snap.remaining)
                : tr("Check allowance before starting.")
          : tr("Chapter service unavailable.");
      check();
      wrap.append(left, right);
      root.append(wrap);
      if (quickFocus) {
        root
          .querySelector(
            '[data-pref="' + quickFocus + '"] [aria-checked="true"]',
          )
          ?.focus({ preventScroll: true });
        quickFocus = null;
      }
      return;
    }
    root.append(bar);
    if (path.endsWith("/library")) {
      root.dataset.view = "library";
      const g = query.get("genre"),
        sort = query.get("sort");
      const filter = (genre, order) => {
        const q = new URLSearchParams();
        if (genres.includes(genre)) q.set("genre", genre);
        if (order === "recent") q.set("sort", "recent");
        ctx.navigate(base + "/library" + (q.size ? "?" + q : ""));
      };
      root.append(
        el("h1", tr("Library")),
        s03Banner(docLang(), palace),
        mountW2CampaignShelf(docLang(), snap, ctx.signal),
        btn(tr(sort === "recent" ? "Recent" : "Catalogue order"), () =>
          filter(g, sort === "recent" ? null : "recent"),
        ),
      );
      const rail = el("nav", null, "genres");
      for (const v of ["", ...genres]) {
        const b = btn(genreLabel(v), () => filter(v, sort));
        b.dataset.genre = v || "all";
        b.setAttribute("aria-pressed", (g || "") === v);
        rail.append(b);
      }
      const found = listStories(
          { genre: genres.includes(g) ? g : null, sort },
          owner,
        ),
        grid = el("ul", null, "posters");
      for (const s of found) grid.append(card(s));
      const status = el("p", tr("{n} stories", { n: found.length }));
      const noteFilter = el("div");
      const notes = [
        ...new Set(
          found
            .map((row) => row.contentNotes)
            .filter((note) => typeof note === "string" && note.length),
        ),
      ];
      for (const note of notes) {
        const b = btn(tr("Hide stories with {note}", { note }), () => {
          const excluded = b.getAttribute("aria-pressed") !== "true";
          b.setAttribute("aria-pressed", excluded);
          for (const [i, li] of [...grid.children].entries())
            if (found[i].contentNotes === note) li.hidden = excluded;
          status.textContent = tr("{n} stories", {
            n: [...grid.children].filter((li) => !li.hidden).length,
          });
        });
        b.setAttribute("aria-pressed", "false");
        noteFilter.append(b);
      }
      status.setAttribute("role", "status");
      root.append(railControls(rail, "genres"), rail, noteFilter, status, grid);
      if (!found.length)
        root.append(
          btn(tr("Clear filters"), () => filter(null, null)),
          link(tr("Create"), base + "/create"),
        );
    } else if (path.endsWith("/collection") || path.endsWith("/character")) {
      root.dataset.view = "collection";
      const curLang = docLang();
      const h = (k, vars) => cgColText(curLang, k, vars);
      root.append(el("h1", tab === "cg" ? h("cgTabLabel") : tr("My stories")));
      const tabBar = el("div", null, "w3-col-tabs");
      for (const v of ["active", "completed", "archived", "looks", "cg"]) {
        const b = btn(v === "cg" ? h("cgTabLabel") : tr(v), () => {
          tab = v;
          render();
        });
        b.setAttribute("aria-pressed", v === tab);
        tabBar.append(b);
      }
      root.append(tabBar);
      if (tab === "cg") {
        ensureCgColCss();
        const unlockedS03 = new Set(Array.isArray(snap.s03?.cgs) ? snap.s03.cgs : []);
        const moments = [];
        const storyOptions = [{ id: "all", label: h("cgAllStories") }, { id: S03, label: h("cgStory03") }];

        // 1. Story 03 moments (NEVER leak locked image src URLs!)
        CG_IDS.forEach((cid, i) => {
          const open = unlockedS03.has(cid);
          moments.push({
            id: cid,
            storyId: S03,
            storyLabel: h("cgStory03"),
            title: `CG ${String(i + 1).padStart(2, "0")}`,
            open,
            href: base + "/story/" + S03,
            thumbSrc: open ? "static/assets/story03/cgs/thumb/" + cid + ".webp" : null,
            fullSrc: open ? "static/assets/story03/cgs/" + cid + ".webp" : null,
          });
        });

        // 2. W2 story moments from snap.s03.runs and snap.s03.byStory
        const w2StoryIds = new Set([
          ...Object.keys(snap.s03?.runs || {}).filter((sid) => isW2StoryId(sid)),
          ...Object.keys(snap.s03?.byStory || {}).filter((sid) => isW2StoryId(sid)),
        ]);
        for (const sid of [...w2StoryIds].sort()) {
          const wRun = snap.s03?.runs?.[sid] || null;
          const wSlot = snap.s03?.byStory?.[sid] || {};
          const codeLabel = sid.replace(/^w2_/, "").toUpperCase().replaceAll("_", "-");
          storyOptions.push({ id: sid, label: codeLabel });
          const coverUrl = isPass5EnabledForStory(sid) ? getPass5LibraryCoverUrl(sid) : null;
          const openedChs = new Set(
            [
              ...(Array.isArray(wSlot.opened) ? wSlot.opened : []),
              ...(wRun?.chapter ? Array.from({ length: Number(wRun.chapter) }, (_, k) => k + 1) : []),
            ]
              .map(Number)
              .filter((n) => Number.isFinite(n) && n > 0),
          );
          const wCgs = new Set([...(Array.isArray(wSlot.cgs) ? wSlot.cgs : []), ...(Array.isArray(wRun?.cgs) ? wRun.cgs : [])]);
          const hasAnyUnlock = openedChs.size > 0 || wCgs.size > 0;
          if (hasAnyUnlock) {
            const maxCh = openedChs.size ? Math.max(...openedChs) : 1;
            moments.push({
              id: `${sid}:cover`,
              storyId: sid,
              storyLabel: codeLabel,
              title: `${codeLabel} · Ch. ${String(maxCh).padStart(2, "0")}`,
              open: true,
              href: base + "/story/" + encodeURIComponent(sid),
              thumbSrc: coverUrl,
              fullSrc: coverUrl,
            });
          } else {
            moments.push({
              id: `${sid}:locked`,
              storyId: sid,
              storyLabel: codeLabel,
              title: `${codeLabel} · Ch. 01`,
              open: false,
              href: base + "/story/" + encodeURIComponent(sid),
              thumbSrc: null,
              fullSrc: null,
            });
          }
        }

        if (!storyOptions.some((o) => o.id === cgStoryFilter)) cgStoryFilter = "all";
        const storyScoped = cgStoryFilter === "all" ? moments : moments.filter((m) => m.storyId === cgStoryFilter);
        const totalUnlocked = storyScoped.filter((m) => m.open).length;
        const effectiveMode = cgFilterMode;
        const visibleMoments = effectiveMode === "unlocked" ? storyScoped.filter((m) => m.open) : storyScoped;

        const cgSec = el("section", null, "w3-cg-collection");
        const cgHead = el("header", null, "w3-cg-col-head");
        cgHead.append(
          el("h2", h("cgGalleryHeading")),
          el("span", h("cgUnlocked", { n: totalUnlocked, m: storyScoped.length }), "badge"),
          link(h("cgTryS03"), base + "/story/" + S03),
        );

        const controls = el("div", null, "w3-cg-controls");
        const modeGroup = el("div", null, "w3-cg-filter-group");
        const unlockedBtn = btn(h("cgUnlockedOnly", { n: totalUnlocked }), () => {
          cgFilterMode = "unlocked";
          render();
        });
        unlockedBtn.className = "w3-cg-filter-btn";
        unlockedBtn.dataset.cgMode = "unlocked";
        unlockedBtn.setAttribute("aria-pressed", String(effectiveMode === "unlocked"));

        const allBtn = btn(h("cgAllMoments", { m: storyScoped.length }), () => {
          cgFilterMode = "all";
          render();
        });
        allBtn.className = "w3-cg-filter-btn";
        allBtn.dataset.cgMode = "all";
        allBtn.setAttribute("aria-pressed", String(effectiveMode === "all"));
        modeGroup.append(unlockedBtn, allBtn);

        const storySelect = el("select", null, "w3-cg-story-select");
        storySelect.setAttribute("aria-label", h("cgAllStories"));
        for (const opt of storyOptions) {
          const o = el("option", opt.label);
          o.value = opt.id;
          o.selected = opt.id === cgStoryFilter;
          storySelect.append(o);
        }
        storySelect.onchange = () => {
          cgStoryFilter = storySelect.value;
          render();
        };
        controls.append(modeGroup, storySelect);

        const cgList = el("ul", null, "w3-cg-col-grid");
        for (const m of visibleMoments) {
          const li = el("li", null, "w3-cg-col-card" + (m.open ? " is-open" : " is-locked"));
          li.dataset.cgId = m.id;
          li.dataset.storyId = m.storyId;
          li.dataset.locked = String(!m.open);
          const a = link("", m.href);
          const thumb = el("div", null, "w3-cg-col-thumb");
          if (m.open && m.thumbSrc) {
            const img = el("img");
            img.src = m.thumbSrc;
            img.alt = m.title;
            img.loading = "lazy";
            img.decoding = "async";
            img.onerror = () => {
              img.onerror = null;
              if (m.fullSrc && img.src !== m.fullSrc) img.src = m.fullSrc;
              else img.remove();
            };
            thumb.append(img);
          } else {
            // Strictly no <img> or locked spoiler URL when !m.open
            const ph = el("div", null, "w3-cg-locked-placeholder");
            ph.append(el("span", m.open ? m.storyLabel : h("cgLocked"), "w3-cg-veil"));
            thumb.append(ph);
          }
          a.append(thumb, el("strong", m.title), el("small", m.storyLabel));
          li.append(a);
          cgList.append(li);
        }

        cgSec.append(cgHead, controls);
        if (!visibleMoments.length) {
          const empty = el("section", null, "w3-cg-empty w3-cg-showcase");
          empty.dataset.cgShowcase = "true";
          const head = el("div", null, "w3-cg-showcase-head");
          head.append(
            el("span", h("cgShowcaseBadge"), "w3-cg-showcase-badge"),
            el("h3", h("cgShowcaseTitle")),
            el("p", h("cgEmptyUnlocked")),
          );

          // Public, non-spoiler Chapter 1 cover previews already shown on Homepage/Library.
          // Never renders any locked late-chapter CG from cgList.
          const showcaseItems = [
            {
              storyId: S03,
              title: h("cgStory03"),
              subtitle: h("cgReadCh1"),
              href: base + "/story/" + S03,
              coverSrc: "static/assets/story03/cgs/thumb/CG_S03_01.webp",
            },
            {
              storyId: "w2_ct_01",
              title: "CT-01",
              subtitle: h("cgReadCh1"),
              href: base + "/story/w2_ct_01",
              coverSrc: isPass5EnabledForStory("w2_ct_01") ? getPass5LibraryCoverUrl("w2_ct_01") : null,
            },
            {
              storyId: "w2_ct_02",
              title: "CT-02",
              subtitle: h("cgReadCh1"),
              href: base + "/story/w2_ct_02",
              coverSrc: isPass5EnabledForStory("w2_ct_02") ? getPass5LibraryCoverUrl("w2_ct_02") : null,
            },
          ].filter((item) => cgStoryFilter === "all" || item.storyId === cgStoryFilter);

          const previewGrid = el("ul", null, "w3-cg-showcase-grid");
          for (const item of showcaseItems) {
            const cardEl = el("li", null, "w3-cg-showcase-card");
            cardEl.dataset.showcasePreview = "true";
            cardEl.dataset.storyId = item.storyId;
            const a = link("", item.href);
            const thumb = el("div", null, "w3-cg-showcase-thumb");
            if (item.coverSrc) {
              const img = el("img");
              img.src = item.coverSrc;
              img.alt = item.title;
              img.loading = "lazy";
              img.decoding = "async";
              img.onerror = () => {
                img.onerror = null;
                img.remove();
              };
              thumb.append(img);
            }
            thumb.append(el("span", h("cgShowcaseTag"), "w3-cg-showcase-tag"));
            a.append(thumb, el("strong", item.title), el("small", item.subtitle));
            cardEl.append(a);
            previewGrid.append(cardEl);
          }

          const actions = el("div", null, "w3-cg-showcase-actions");
          const readTarget = cgStoryFilter === "all" ? S03 : cgStoryFilter;
          const readCta = link(h("cgReadCh1"), base + "/story/" + encodeURIComponent(readTarget));
          readCta.className = "w3-cg-showcase-cta-primary";
          readCta.dataset.cgCta = "read-ch1";
          const browseAllBtn = btn(h("cgShowAllBtn", { m: storyScoped.length }), () => {
            cgFilterMode = "all";
            render();
          });
          browseAllBtn.dataset.cgCta = "browse-all";
          actions.append(readCta, browseAllBtn);

          empty.append(head, previewGrid, actions);
          cgSec.append(empty);
        } else {
          cgSec.append(cgList);
        }
        root.append(cgSec);
      } else {
      const subset = runs.filter((r) =>
        tab === "looks" ? r.portraitId : r.status === tab,
      );
      const w2Runs = Object.entries(snap.s03?.runs || {})
        .filter(([sid, r]) => isW2StoryId(sid) && r)
        .filter(([, r]) =>
          tab === "looks"
            ? !!r.mcId
            : (r.status === "completed" && r.flags?.ENDING ? "completed" : "active") === tab,
        );
      const hasPalaceHere =
        palace &&
        tab === (palace.status === "completed" && palace.flags?.ENDING ? "completed" : "active");
      if (hasPalaceHere) root.append(s03Banner(docLang(), palace));
      for (const [sid, wr] of w2Runs) {
        const item = el("article", null, "saved-run w2-saved-run");
        item.append(
          el("h2", sid.replace(/^w2_/, "").toUpperCase().replaceAll("_", "-")),
          el("p", ["Ch. " + wr.chapter, wr.mcId, wr.lastSaved].filter(Boolean).join(" · ")),
          link(
            tr(tab === "active" ? "Continue" : "View story"),
            base + (tab === "active" ? "/play/" : "/story/") + encodeURIComponent(sid),
          ),
        );
        root.append(item);
      }
      if (!hasPalaceHere && !w2Runs.length && !subset.length)
        root.append(
          el("p", tr("No saved {tab} yet.", { tab: tr(tab) })),
          link(tr("Browse library"), base + "/library"),
        );
      for (const r of subset) {
        const item = el("article", null, "saved-run");
        item.append(
          el("h2", r.title),
          el(
            "p",
            [r.chapterId, r.sceneId, r.lastSaved]
              .filter(Boolean)
              .join(" \u00b7 "),
          ),
        );
        if (r.legacy) {
          item.append(link(tr("Open legacy six-chapter story"), "../v2/"));
          root.append(item);
          continue;
        }
        if (tab === "looks") item.append(el("p", r.portraitId));
        if (r.status === "completed" && r.storyId.startsWith("sample_"))
          item.append(el("p", tr("End of playable sample")));
        item.append(
          link(
            tr(tab === "active" ? "Continue" : "View story"),
            base +
              (tab === "active" ? "/play/" : "/story/") +
              encodeURIComponent(r.storyId),
          ),
        );
        if (Array.isArray(r.availableActions) && r.availableActions.length) {
          const actions = btn(tr("Story actions"), () =>
            ctx.openDialog(
              "runActions",
              {
                runId: r.runId,
                actions: r.availableActions.filter((a) =>
                  [
                    "history",
                    "fork",
                    "rename",
                    "restart",
                    "archive",
                    "export",
                    "delete",
                  ].includes(a),
                ),
              },
              actions,
            ),
          );
          item.append(actions);
        }
        root.append(item);
      }
      }
    } else {
      root.dataset.view = "lobby";
      const featured = rows.filter((story) => story.isSampleDemo);
      const s = featured[feature],
        hero = el("section", null, "spotlight"),
        copy = el("div", null, "feature");
      copy.append(
        badge(s),
        el("h1", s.title),
        el("p", s.premise),
        link(tr("View episode"), base + "/story/" + s.id),
      );
      for (const [label, d] of [
        [tr("Previous"), -1],
        [tr("Next"), 1],
      ])
        copy.append(
          btn(label, () => {
            feature = (feature + d + featured.length) % featured.length;
            render();
          }),
        );
      hero.append(
        picture(
          ctx,
          matchMedia("(max-width:759px)").matches ? s.heroTall : s.hero,
          "",
        ),
        copy,
      );
      const rail = el("ul", null, "rail"),
        active = runs.filter((r) => r.status === "active");
      if (active.length)
        for (const r of active) {
          const li = el("li");
          li.append(
            link(
              r.title + " · " + r.sceneId,
              base + "/play/" + encodeURIComponent(r.storyId),
            ),
          );
          rail.append(li);
        }
      else for (const row of rows) rail.append(card(row, true));
      root.append(
        s03Banner(docLang(), palace),
        mountW2CampaignShelf(docLang(), snap, ctx.signal),
        hero,
        el("h2", tr(active.length ? "Continue" : "Explore stories")),
        railControls(rail, "stories"),
        rail,
      );
    }
    root.append(dock);
    if (!navigator.onLine) root.prepend(el("p", tr("Offline")));
  }
  let epoch = 0;
  let renderedInitial = false;
  const fastSnap = ctx.store?.peek?.();
  if (fastSnap && ownerId && fastSnap.owner === ownerId) {
    partitionReady = true;
    snap = fastSnap;
    renderedInitial = true;
    render();
  }
  async function refresh() {
    const token = ++epoch;
    try {
      const data = await ctx.store?.read();
      if (alive() && token === epoch) {
        const nextReady = !!data && !!ownerId && data.owner === ownerId;
        const nextSnap = nextReady ? data : {};
        const unchanged =
          renderedInitial &&
          partitionReady === nextReady &&
          nextReady &&
          snap?.revision != null &&
          snap.revision === nextSnap.revision;
        partitionReady = nextReady;
        snap = nextSnap;
        renderedInitial = true;
        if (!unchanged) render();
      }
    } catch {
      if (alive() && token === epoch && !renderedInitial)
        root.replaceChildren(
          el("h1", tr("Catalogue unavailable")),
          btn(tr("Retry"), refresh),
        );
    }
  }
  window.addEventListener("online", render);
  window.addEventListener("offline", render);
  const off = ctx.store?.subscribe(refresh),
    identityOff = ctx.identity.subscribe(() => {
      if (!alive()) {
        disposed = true;
        root.replaceChildren();
      }
    });
  refresh().then(() => {
    if (!alive()) return;
    const saved = positions.get(ownerId + "|" + sourceHash);
    if (saved) {
      [...root.querySelectorAll("[data-story]")]
        .find((a) => a.dataset.story === saved.focus)
        ?.focus({ preventScroll: true });
      window.scrollTo(0, saved.y);
    }
  });
  return () => {
    if (alive() && !path.includes("/story/")) {
      positions.set(ownerId + "|" + sourceHash, {
        y: scrollY,
        focus: focusStory,
      });
      positions.set(ownerId + "|source", sourceHash);
    }
    disposed = true;
    window.removeEventListener("online", render);
    window.removeEventListener("offline", render);
    off?.();
    identityOff?.();
    root.remove();
  };
}
