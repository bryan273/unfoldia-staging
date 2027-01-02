// Dedicated W2 Vertical Webtoon Scroll Mode & 3-Way Reader Mode Switcher.
// Strictly scoped to live W2 runtime stories (never loaded or used by frozen Story 03).
//
// Features:
//  - Renders the current chapter's visited beats up to and including run.nodeId
//    (never leaks unvisited future panels past an uncommitted choice or unread beat).
//  - Supports BOTH 2x2 quadrant comic sheets (#q0..#q3 at 206% / -1.5% / -104.5% zero-bleed crop)
//    AND native 1344x756 16:9 panels, plus graceful Sunroom 16:9 fallback card with Retry.
//  - Floating glass narration/dialogue ribbons with localized speaker badges.
//  - Inline sticky choice gate with editorial brief, non-committing Full text toggle,
//    explicit Free / Coin badges, and single-flight commit bridge.
//  - IntersectionObserver dehydration window (Section 3.3 fix): syncs state.panelIndex
//    on intersection and dehydrates any panel with Math.abs(panelIdx - state.panelIndex) > 4
//    into an aspect-locked 16:9 placeholder so active decoded <img> nodes stay <= 9.

import { s03History, s03Lookup } from "./s03_engine.js";
import { parseW2ComicQuadrant } from "./w2_pass5_presentation.js";
import { W2_READER_MODES, w2ReaderCopy, resolveChoiceBrief } from "./w2_reader.js";

export const DEHYDRATION_RADIUS = 4;

export function parseQuadrantUrl(ref) {
  const { base, quad } = parseW2ComicQuadrant(ref);
  return { url: base || "", quad: quad || null };
}

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

/**
 * Pure dehydration window check (Section 3.3 fix).
 * Returns sorted indices from hydratedIndices that fall outside [activeIndex - radius, activeIndex + radius].
 */
export function reconcileDehydrationWindow({
  hydratedIndices,
  activeIndex = 0,
  radius = DEHYDRATION_RADIUS,
} = {}) {
  const toDehydrate = [];
  if (!hydratedIndices) return toDehydrate;
  const center = Math.max(0, Number(activeIndex) || 0);
  const maxDist = Math.max(1, Number(radius) || DEHYDRATION_RADIUS);
  for (const panelIdx of hydratedIndices) {
    if (Math.abs(panelIdx - center) > maxDist) {
      toDehydrate.push(panelIdx);
    }
  }
  toDehydrate.sort((a, b) => a - b);
  return toDehydrate;
}

/**
 * Build a reusable 3-way Reader Mode segmented switcher (Story | Cinema | Scroll).
 */
export function buildW2ModeSwitcher({
  currentMode = "story",
  lang = "en",
  onSelect = null,
  compact = false,
} = {}) {
  const copy = w2ReaderCopy(lang);
  const bar = el("div", null, "w2-mode-switcher" + (compact ? " is-compact" : ""));
  bar.setAttribute("role", "tablist");
  bar.setAttribute("aria-label", copy("readerMode"));

  const labels = {
    story: copy("modeStory"),
    cinema: copy("modeCinema"),
    scroll: copy("modeScroll"),
  };

  for (const mode of W2_READER_MODES) {
    const b = el("button", labels[mode], "w2-mode-btn");
    b.type = "button";
    b.setAttribute("role", "tab");
    b.dataset.w2ModeBtn = mode;
    const selected = mode === currentMode;
    b.setAttribute("aria-selected", String(selected));
    b.setAttribute("aria-pressed", String(selected));
    b.onclick = (e) => {
      e.stopPropagation();
      if (typeof onSelect === "function") onSelect(mode);
    };
    bar.append(b);
  }
  return bar;
}

/**
 * Graceful Sunroom 16:9 Fallback Card when an R2 panel image fails to decode.
 */
export function createSunroomPanelFallbackCard({
  panelId = "PANEL",
  storyTitle = "",
  caption = "",
  genreTone = "default",
  lang = "en",
  onRetryImage = null,
} = {}) {
  const copy = w2ReaderCopy(lang);
  const card = el("figure", null, "w2-r2-fallback-card");
  card.dataset.fallback = "true";
  card.dataset.genre = genreTone || "default";
  card.dataset.panelId = String(panelId || "panel");

  const artBox = el("div", null, "w2-r2-fallback-art");
  const badge = el("span", copy("panelFallbackBadge"), "w2-r2-fallback-badge");
  const center = el("div", null, "w2-r2-fallback-center");
  const code = el("span", String(panelId || ""), "w2-r2-fallback-code");
  const story = el("strong", String(storyTitle || ""), "w2-r2-fallback-story");
  const snippet = String(caption || "").trim();
  const cap = el(
    "p",
    snippet.length > 120 ? snippet.slice(0, 117) + "..." : snippet,
    "w2-r2-fallback-caption",
  );
  const retryBtn = el("button", copy("reloadPanel"), "s03-btn ghost w2-r2-retry-btn");
  retryBtn.type = "button";
  retryBtn.dataset.action = "retry-panel";
  retryBtn.onclick = (e) => {
    e.stopPropagation();
    if (typeof onRetryImage === "function") {
      onRetryImage(card);
    }
  };

  center.append(code, ...(storyTitle ? [story] : []), ...(snippet ? [cap] : []), retryBtn);
  artBox.append(badge, center);
  card.append(artBox);
  return card;
}

/**
 * Render a 16:9 scroll panel supporting BOTH native 1344x756 panels AND 2x2 #q0..#q3 sheets,
 * with automatic Sunroom 16:9 fallback card on image load error.
 */
export function mountScrollPanelMedia(
  container,
  { ref, alt, panelId, storyTitle, caption, genre, lang = "en", eager = false } = {},
) {
  const { url, quad } = parseQuadrantUrl(ref);
  container.replaceChildren();

  if (!url) {
    const fb = createSunroomPanelFallbackCard({
      panelId,
      storyTitle,
      caption,
      genreTone: genre,
      lang,
      onRetryImage: null,
    });
    container.append(fb);
    return fb;
  }

  const frame = el("div", null, "w2-scroll-frame");
  if (quad) frame.dataset.quad = quad;

  const img = el("img");
  img.alt = alt || caption || panelId || "";
  img.decoding = "async";
  img.loading = eager ? "eager" : "lazy";
  if (!quad) img.className = "w2-scroll-native";

  img.onerror = () => {
    container.replaceChildren();
    container.append(
      createSunroomPanelFallbackCard({
        panelId,
        storyTitle,
        caption,
        genreTone: genre,
        lang,
        onRetryImage: () =>
          mountScrollPanelMedia(container, {
            ref,
            alt,
            panelId,
            storyTitle,
            caption,
            genre,
            lang,
            eager: true,
          }),
      }),
    );
  };
  img.src = url;

  if (quad) {
    const vp = el("span", null, "w2-scroll-quad-viewport");
    vp.append(img);
    frame.append(vp);
  } else {
    frame.append(img);
  }

  container.append(frame);
  return frame;
}

/**
 * Collect visited beats in the current chapter up to and including run.nodeId.
 * Strictly stops at run.nodeId so unvisited future panels or uncommitted branches never leak.
 */
export function collectChapterScrollBeats({
  graph,
  run,
  L,
  speakerName,
  resolveNodeArt,
  lang = "en",
} = {}) {
  if (!graph || !run) return [];
  const copy = w2ReaderCopy(lang);
  const nodesMap = s03Lookup(graph).nodes;
  const decisions = new Map((run.decisions || []).map((d) => [d.nodeId, d.choiceId]));
  const historyRaw = s03History(run);

  const visitedIds = [];
  for (const item of historyRaw) {
    if (item.chapter !== run.chapter) continue;
    if (!item.nodeId) continue;
    if (visitedIds[visitedIds.length - 1] !== item.nodeId) {
      visitedIds.push(item.nodeId);
    }
    // Hard stop once we hit the active nodeId so we never leak beyond current position
    if (item.nodeId === run.nodeId) break;
  }

  if (run.nodeId && visitedIds[visitedIds.length - 1] !== run.nodeId) {
    const curHit = nodesMap.get(run.nodeId);
    if (curHit && curHit.chapter?.chapter === run.chapter) {
      visitedIds.push(run.nodeId);
    }
  }

  const beats = [];
  let lastValidArt = null;

  for (const nodeId of visitedIds) {
    const hit = nodesMap.get(nodeId);
    const node = hit?.node;
    if (!node) continue;
    if (node.chapterEnd && nodeId !== run.nodeId) continue;

    const artSrc = resolveNodeArt ? resolveNodeArt(node, hit.scene) : null;
    if (artSrc) lastValidArt = artSrc;
    const effectiveArt = artSrc || lastValidArt;

    const isActive = nodeId === run.nodeId;
    const chosenId = !isActive ? decisions.get(nodeId) : null;
    const chosenObj = chosenId ? node.choices?.find((c) => c.id === chosenId) : null;

    let speaker = "";
    let text = "";
    let tone = "narration";

    if (chosenObj) {
      speaker = copy("choice");
      text = L.text(chosenObj.labelKey);
      tone = "choice";
    } else {
      const key =
        node.variant && run.flags?.[node.variant.flag]
          ? node.variant.textKey
          : node.textKey;
      text = key ? L.text(key) : "";
      const who = speakerName ? speakerName(node) : null;
      speaker = who || copy("narration");
      tone = node.type === "thought" ? "thought" : who ? "dialogue" : "narration";
    }

    if (!text && !effectiveArt && !isActive) continue;

    beats.push({
      index: beats.length,
      nodeId,
      chapter: run.chapter,
      panelId: node.cgId || node.stageCgId || node.bgId || nodeId,
      speaker,
      tone,
      text,
      artSrc: effectiveArt,
      isActive,
      hasChoices: Boolean(isActive && node.choices?.length),
      hasGameplay: Boolean(isActive && node.gameplay),
    });
  }

  return beats;
}

/**
 * Create the live W2 Vertical Webtoon Scroll controller bound to a host container.
 */
export function createW2WebtoonScrollController({
  host,
  onAdvance,
  onChoose,
  onOpenGameplay,
  onSelectMode,
  onNextChapter,
  onExit,
  onOpenFateMap,
  onShare,
} = {}) {
  const state = {
    panelIndex: 0,
    hydratedIndices: new Set(),
    observer: null,
    slots: [],
    beats: [],
    expandedChoiceIds: new Set(),
    lastActiveNodeId: null,
    lastChapter: null,
    lastLang: null,
  };

  function disconnectObserver() {
    if (state.observer) {
      state.observer.disconnect();
      state.observer = null;
    }
    state.hydratedIndices.clear();
  }

  function destroy() {
    disconnectObserver();
    state.slots = [];
    state.beats = [];
    state.lastActiveNodeId = null;
    state.lastChapter = null;
    if (host) host.replaceChildren();
  }

  function buildPlaceholder(beat, lang) {
    const copy = w2ReaderCopy(lang);
    const ph = el("div", null, "w2-scroll-placeholder");
    ph.dataset.placeholder = "true";
    ph.append(el("span", `${beat.index + 1} · ${copy("scrollOffscreen")}`, "w2-scroll-ph-label"));
    return ph;
  }

  function hydrateSlot(slot, beat, meta) {
    if (!slot || slot.dataset.hydrated === "true") return;
    slot.dataset.hydrated = "true";
    state.hydratedIndices.add(beat.index);
    const mediaHost = slot.querySelector('[data-role="media"]');
    if (!mediaHost) return;
    mountScrollPanelMedia(mediaHost, {
      ref: beat.artSrc,
      alt: beat.text || beat.panelId,
      panelId: beat.panelId,
      storyTitle: meta.storyTitle,
      caption: beat.text,
      genre: meta.genre,
      lang: meta.lang,
      eager: Math.abs(beat.index - state.panelIndex) <= 2,
    });
  }

  function dehydrateSlot(slot, beat, lang) {
    if (!slot || slot.dataset.hydrated !== "true") return;
    slot.dataset.hydrated = "false";
    state.hydratedIndices.delete(beat.index);
    const mediaHost = slot.querySelector('[data-role="media"]');
    if (mediaHost) {
      mediaHost.replaceChildren(buildPlaceholder(beat, lang));
    }
  }

  function runDehydrationSweep(lang) {
    const toDrop = reconcileDehydrationWindow({
      hydratedIndices: state.hydratedIndices,
      activeIndex: state.panelIndex,
      radius: DEHYDRATION_RADIUS,
    });
    for (const idx of toDrop) {
      const slot = state.slots[idx];
      const beat = state.beats[idx];
      if (slot && beat) dehydrateSlot(slot, beat, lang);
    }
  }

  function buildChoiceGate({ cur, graph, run, L, lang, storyId, sidecar }) {
    const copy = w2ReaderCopy(lang);
    const t = L.t;
    const node = cur.node;
    const gate = el("section", null, "w2-scroll-choice-gate");
    gate.setAttribute("aria-label", copy("scrollChoiceGate"));

    const head = el("div", null, "w2-scroll-gate-head");
    head.append(el("span", copy("scrollChoiceGate"), "w2-scroll-gate-badge"));

    const statKeys = (graph.primaryStats || ["Court_Power", "Truth_Progress"]).slice(0, 2);
    const statRow = el("div", null, "w2-scroll-gate-stats");
    for (const k of statKeys) {
      const lbl = L.statLabel ? L.statLabel(k) : (graph.statLabels?.[k] || t(k));
      statRow.append(el("span", `${lbl}: ${run.stats?.[k] ?? 0}`, "w2-scroll-stat-pill"));
    }
    head.append(statRow);
    gate.append(head);

    if (node.textKey) {
      gate.append(el("p", L.text(node.textKey), "w2-scroll-gate-prompt"));
    }

    const list = el("ul", null, "s03-choices w2-scroll-choice-list");
    for (const [index, c] of cur.choices.entries()) {
      const rawText = L.text(c.labelKey);
      const resolved = resolveChoiceBrief({
        storyId,
        choice: c,
        lang,
        rawText,
        nodeId: node.nodeId,
        L,
        sidecar,
      });

      const li = el("li", null, "w2-choice-item");
      const btnEl = el("button", null, "s03-choice");
      btnEl.type = "button";
      btnEl.dataset.choiceId = c.id;
      btnEl.dataset.key = String(index + 1);
      btnEl.setAttribute("aria-keyshortcuts", btnEl.dataset.key);
      btnEl.append(el("span", resolved.brief || rawText, "label"));

      if (c.coinCost > 0) {
        btnEl.dataset.coin = String(c.coinCost);
        const badge = el("span", null, "coin");
        badge.append(el("strong", t("{n} coins", { n: c.coinCost })));
        if (c.unlockCgId) badge.append(el("small", t("Scene art")));
        btnEl.append(badge);
      } else {
        btnEl.dataset.free = "true";
        btnEl.append(el("span", copy("free"), "w2-free-badge"));
      }

      btnEl.onclick = (e) => {
        e.stopPropagation();
        if (typeof onChoose === "function") onChoose(c, e);
      };
      li.append(btnEl);

      if (resolved.brief) {
        const expanded = state.expandedChoiceIds.has(c.id);
        const fullBox = el("p", rawText, "w2-choice-full");
        fullBox.hidden = !expanded;
        const expBtn = el("button", copy(expanded ? "hideText" : "fullText"), "s03-btn ghost w2-choice-expand");
        expBtn.type = "button";
        expBtn.setAttribute("aria-expanded", String(expanded));
        expBtn.onclick = (e) => {
          e.stopPropagation();
          const nextOpen = expBtn.getAttribute("aria-expanded") !== "true";
          if (nextOpen) state.expandedChoiceIds.add(c.id);
          else state.expandedChoiceIds.delete(c.id);
          expBtn.setAttribute("aria-expanded", String(nextOpen));
          expBtn.textContent = copy(nextOpen ? "hideText" : "fullText");
          fullBox.hidden = !nextOpen;
        };
        li.append(expBtn, fullBox);
      }

      list.append(li);
    }

    gate.append(list);
    return gate;
  }

  function render({
    graph,
    run,
    cur,
    L,
    lang = "en",
    storyId = "",
    storyTitle = "",
    genre = "default",
    speakerName,
    resolveNodeArt,
    sidecar = null,
    canOpenFreeChapter = false,
    chapterCost = 0,
    canAffordChapter = false,
    hasFateMap = false,
    hasShare = false,
    fateMapLabel = "",
    shareLabel = "",
  } = {}) {
    if (!host || !graph || !run) return;
    disconnectObserver();

    const copy = w2ReaderCopy(lang);
    const t = L.t;
    const beats = collectChapterScrollBeats({
      graph,
      run,
      L,
      speakerName,
      resolveNodeArt,
      lang,
    });

    const nodeChanged = state.lastActiveNodeId !== run.nodeId || state.lastChapter !== run.chapter;
    state.beats = beats;
    state.slots = [];
    state.panelIndex = Math.max(0, beats.length - 1);
    state.lastActiveNodeId = run.nodeId;
    state.lastChapter = run.chapter;
    state.lastLang = lang;

    const meta = { storyTitle, genre, lang };
    const stream = el("div", null, "w2-scroll-stream");
    stream.setAttribute("role", "feed");
    stream.setAttribute("aria-label", copy("modeScroll"));

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              let bestIdx = -1;
              let bestRatio = -1;
              for (const entry of entries) {
                const idx = Number(entry.target.dataset.vindex);
                const beat = state.beats[idx];
                if (!beat) continue;
                if (entry.isIntersecting) {
                  hydrateSlot(entry.target, beat, meta);
                  if (entry.intersectionRatio >= bestRatio) {
                    bestRatio = entry.intersectionRatio;
                    bestIdx = idx;
                  }
                }
              }
              // Section 3.3 fix: sync state.panelIndex to active viewport panel and dehydrate
              // any panel outside radius > 4 (including initial panels 0..3 once past panel 7).
              if (bestIdx >= 0) {
                state.panelIndex = bestIdx;
              }
              runDehydrationSweep(lang);
            },
            { root: host, rootMargin: "240px 0px 240px 0px", threshold: 0.05 },
          )
        : null;
    state.observer = io;

    for (const beat of beats) {
      const slot = el("article", null, "w2-scroll-panel" + (beat.isActive ? " is-active" : ""));
      slot.dataset.vindex = String(beat.index);
      slot.dataset.nodeId = beat.nodeId;
      slot.dataset.hydrated = "false";

      const head = el("div", null, "w2-scroll-panel-head");
      head.append(el("span", `#${beat.index + 1}`, "w2-scroll-beat-num"));
      const qInfo = parseQuadrantUrl(beat.artSrc);
      if (qInfo.quad) {
        head.append(el("span", qInfo.quad.toUpperCase(), "w2-scroll-format-tag"));
      }

      const media = el("div", null, "w2-scroll-media");
      media.dataset.role = "media";
      media.append(buildPlaceholder(beat, lang));

      const ribbon = el("div", null, `w2-scroll-ribbon w2-ribbon-${beat.tone}`);
      ribbon.append(el("span", beat.speaker, "w2-ribbon-speaker"));
      if (beat.text) {
        ribbon.append(el("p", beat.text, "w2-ribbon-text"));
      }

      slot.append(head, media, ribbon);
      stream.append(slot);
      state.slots.push(slot);

      // Hydrate only within DEHYDRATION_RADIUS of current active panel (strictly <= 9 panels!)
      if (Math.abs(beat.index - state.panelIndex) <= DEHYDRATION_RADIUS) {
        hydrateSlot(slot, beat, meta);
      }
      if (io) io.observe(slot);
    }

    // Bottom interactive gate / continuation CTA
    const footer = el("div", null, "w2-scroll-footer");
    if (run.status !== "active") {
      const endCard = el("section", null, "w2-scroll-end-card");
      endCard.append(el("h3", t("Chapter complete")));
      const actions = el("div", null, "w2-scroll-end-actions");
      if (run.status === "chapter_end") {
        if (canOpenFreeChapter) {
          const nextBtn = el("button", t("Next chapter"), "s03-btn primary");
          nextBtn.type = "button";
          nextBtn.onclick = () => onNextChapter?.(false);
          actions.append(nextBtn);
        } else {
          const unlockBtn = el("button", t("Unlock now for {n} coins", { n: chapterCost }), "s03-btn primary");
          unlockBtn.type = "button";
          unlockBtn.disabled = !canAffordChapter;
          unlockBtn.onclick = () => onNextChapter?.(true);
          actions.append(unlockBtn);
        }
      }
      if (hasFateMap) {
        const fmBtn = el("button", fateMapLabel, "s03-btn ghost");
        fmBtn.type = "button";
        fmBtn.onclick = () => onOpenFateMap?.(fmBtn);
        actions.append(fmBtn);
      }
      if (hasShare) {
        const shBtn = el("button", shareLabel, "s03-btn ghost");
        shBtn.type = "button";
        shBtn.onclick = () => onShare?.();
        actions.append(shBtn);
      }
      const exitBtn = el("button", t("Exit"), "s03-btn ghost");
      exitBtn.type = "button";
      exitBtn.onclick = () => onExit?.();
      actions.append(exitBtn);
      endCard.append(actions);
      footer.append(endCard);
    } else if (cur?.gameplay) {
      const gpBtn = el("button", L.text(cur.gameplay.titleKey), "s03-btn primary w2-scroll-continue");
      gpBtn.type = "button";
      gpBtn.onclick = () => onOpenGameplay?.(cur);
      footer.append(gpBtn);
    } else if (cur?.choices?.length) {
      footer.append(buildChoiceGate({ cur, graph, run, L, lang, storyId, sidecar }));
    } else {
      const contRow = el("div", null, "w2-scroll-continue-row");
      const modeBackBtn = el("button", copy("modeStory"), "s03-btn ghost w2-scroll-mode-pill");
      modeBackBtn.type = "button";
      modeBackBtn.onclick = () => onSelectMode?.("story");
      const contBtn = el("button", copy("scrollNextBeat"), "s03-btn primary w2-scroll-continue");
      contBtn.type = "button";
      contBtn.onclick = (e) => {
        e.stopPropagation();
        onAdvance?.(e);
      };
      contRow.append(modeBackBtn, contBtn);
      footer.append(contRow);
    }

    stream.append(footer);
    host.replaceChildren(stream);

    // Keep the active beat / decision gate scrolled into view on new beat arrival
    if (nodeChanged && state.slots.length > 0) {
      const target = footer.firstElementChild || state.slots[state.slots.length - 1];
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => {
          if (target?.scrollIntoView) {
            target.scrollIntoView({ block: "end", behavior: "auto" });
          } else {
            host.scrollTop = host.scrollHeight;
          }
        });
      }
    }
  }

  return {
    render,
    destroy,
    getState: () => ({
      panelIndex: state.panelIndex,
      mountedCount: state.hydratedIndices.size,
      totalBeats: state.beats.length,
      hydratedIndices: [...state.hydratedIndices].sort((a, b) => a - b),
    }),
  };
}
