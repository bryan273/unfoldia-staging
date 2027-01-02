// Stage 1 Read-Only Fate Map UI, Modal & Hub Card (Lane F).
// Responsive dual-layout:
// - Mobile Portrait (<= 759px): vertical chapter timeline list + Endings grid
// - Desktop (>= 760px): interactive Merge Tree with SVG connectors, full keyboard
//   navigation (Arrows/Home/End/Enter/Space/Escape), and live Node Inspector Dock.
// Zero em dashes (U+2014). Zero save mutations.

import {
  buildFateMapModel,
  FATE_MAP_STAGE,
  normalizeLang,
} from "./fate_map.js";

export { buildFateMapModel, FATE_MAP_STAGE };

const UI_COPY = Object.freeze({
  modalTitle: {
    vi: "Bản đồ định mệnh",
    en: "Fate Map",
    zh: "命运图谱",
    id: "Peta Takdir",
  },
  readOnlyBadge: {
    vi: "Bản đồ chỉ xem · Tiến độ hiện tại của bạn được giữ an toàn",
    en: "Read-Only Fate Map · Your current progress is safe",
    zh: "只读命运图谱 · 您的当前进度安全无损",
    id: "Peta Takdir Baca Saja · Progres Anda saat ini tetap aman",
  },
  close: {
    vi: "Đóng",
    en: "Close",
    zh: "关闭",
    id: "Tutup",
  },
  openBtn: {
    vi: "Mở Bản đồ định mệnh",
    en: "Open Fate Map",
    zh: "打开命运图谱",
    id: "Buka Peta Takdir",
  },
  chaptersStat: {
    vi: "Chương: {v}/{t}",
    en: "Chapters: {v}/{t}",
    zh: "章节: {v}/{t}",
    id: "Bab: {v}/{t}",
  },
  decisionsStat: {
    vi: "Quyết định: {n}",
    en: "Decisions: {n}",
    zh: "抉择: {n}",
    id: "Keputusan: {n}",
  },
  endingsStat: {
    vi: "Kết cục đã mở: {u}/{t}",
    en: "Unlocked {u}/{t}",
    zh: "已解锁结局 {u}/{t}",
    id: "Terbuka {u}/{t}",
  },
  endingsHeading: {
    vi: "Kệ kết cục",
    en: "Endings Shelf",
    zh: "结局陈列架",
    id: "Rak Akhir Cerita",
  },
  legendVisited: {
    vi: "Đường đã đi",
    en: "Visited path",
    zh: "已走路径",
    id: "Jalur dilalui",
  },
  legendDecision: {
    vi: "Lựa chọn đã chốt",
    en: "Key decision",
    zh: "关键抉择",
    id: "Pilihan utama",
  },
  legendConvergence: {
    vi: "Điểm hội tụ",
    en: "Convergence",
    zh: "剧情汇合点",
    id: "Konvergensi",
  },
  legendEnding: {
    vi: "Kết cục đã mở",
    en: "Unlocked ending",
    zh: "已解锁结局",
    id: "Akhir terbuka",
  },
  legendLocked: {
    vi: "Nhánh ẩn / Chưa mở",
    en: "Locked branch",
    zh: "未解锁分支",
    id: "Cabang terkunci",
  },
  statusCurrent: {
    vi: "Đang đọc",
    en: "Current",
    zh: "当前位置",
    id: "Sedang dibaca",
  },
  statusCompleted: {
    vi: "Hoàn thành",
    en: "Completed",
    zh: "已完成",
    id: "Selesai",
  },
  statusVisited: {
    vi: "Đã mở",
    en: "Visited",
    zh: "已开启",
    id: "Dibuka",
  },
  statusLocked: {
    vi: "Chưa mở",
    en: "Locked",
    zh: "未解锁",
    id: "Terkunci",
  },
  lockedSiblingsSummary: {
    vi: "{n} nhánh chưa khám phá",
    en: "{n} unexplored branch(es)",
    zh: "{n} 条未探索分支",
    id: "{n} cabang belum dijelajahi",
  },
  coinCost: {
    vi: "{n} xu",
    en: "{n} coins",
    zh: "{n} 金币",
    id: "{n} koin",
  },
  inspectorNote: {
    vi: "Chế độ chỉ xem (Giai đoạn 1). Không thay đổi bản lưu hay trừ xu.",
    en: "Stage 1 Read-Only view. No saves are modified and no coins are spent.",
    zh: "第一阶段只读视图。不会修改存档或消耗金币。",
    id: "Mode Baca Saja Tahap 1. Tidak ada save yang diubah atau koin terpakai.",
  },
  kbdHint: {
    vi: "Phím mũi tên: di chuyển · Enter/Space: xem chi tiết · Home/End: đầu/hiện tại · Esc: đóng",
    en: "Arrows: navigate · Enter/Space: inspect · Home/End: start/current · Esc: close",
    zh: "方向键: 导航 · Enter/Space: 查看详情 · Home/End: 起点/当前 · Esc: 关闭",
    id: "Panah: navigasi · Enter/Space: lihat detail · Home/End: awal/saat ini · Esc: tutup",
  },
  kindChapter: {
    vi: "Chương",
    en: "Chapter",
    zh: "章节",
    id: "Bab",
  },
  kindDecision: {
    vi: "Ngã rẽ",
    en: "Decision",
    zh: "抉择点",
    id: "Pilihan",
  },
  kindChosen: {
    vi: "Đã chọn",
    en: "Chosen",
    zh: "已选分支",
    id: "Dipilih",
  },
  kindLockedBranch: {
    vi: "Nhánh ẩn",
    en: "Unexplored",
    zh: "未探索",
    id: "Terkunci",
  },
  kindConvergence: {
    vi: "Hội tụ",
    en: "Merge",
    zh: "汇合点",
    id: "Konvergensi",
  },
  kindEnding: {
    vi: "Kết cục",
    en: "Ending",
    zh: "结局",
    id: "Akhir",
  },
  veiledDetail: {
    vi: "Nhánh này chưa được khám phá trong lượt chơi hiện tại. Nội dung chi tiết và hậu quả được giữ kín để tránh lộ cốt truyện.",
    en: "This branch has not been explored in your current run. Downstream outcomes remain veiled to prevent spoilers.",
    zh: "当前周目尚未探索此分支。后续剧情与结果已隐藏以避免剧透。",
    id: "Cabang ini belum dijelajahi pada permainan saat ini. Dampak lanjutan disembunyikan agar tidak membocorkan cerita.",
  },
  lockedEndingDetail: {
    vi: "Tiếp tục hành trình hoặc thử lựa chọn khác ở các lượt chơi sau để mở khóa kết cục này.",
    en: "Continue your journey to discover and unlock this ending.",
    zh: "继续旅程以解锁此结局。",
    id: "Lanjutkan perjalanan Anda untuk menemukan dan membuka akhir cerita ini.",
  },
  convergenceDetail: {
    vi: "{n} nhánh lựa chọn hội tụ lại tại đây trước khi câu chuyện tiếp diễn.",
    en: "{n} decision paths reconverge here before the story continues.",
    zh: "{n} 条分支在此重新汇合，故事继续推进。",
    id: "{n} jalur pilihan bertemu kembali di sini sebelum cerita berlanjut.",
  },
  unloadedNote: {
    vi: "Gói chương này sẽ tự tải khi bạn đọc tới gần.",
    en: "This chapter pack will load automatically as you progress.",
    zh: "随着进度推进，该章节包将自动加载。",
    id: "Paket bab ini akan dimuat otomatis saat progres Anda mendekat.",
  },
  affinityHeading: {
    vi: "Quan hệ & Vị thế",
    en: "Relationship & Standing",
    zh: "关系与声望",
    id: "Hubungan & Reputasi",
  },
  affinityNeutralNote: {
    vi: "Khởi đầu trung lập · Chỉ số sẽ thay đổi theo lựa chọn của bạn",
    en: "Initial standing · Bonds shift as you make choices",
    zh: "初始中立状态 · 随你的选择实时变化",
    id: "Status awal netral · Berubah mengikuti pilihanmu",
  },
  lockConditionLabel: {
    vi: "Điều kiện mở nhánh",
    en: "Branch Lock",
    zh: "分支解锁条件",
    id: "Syarat Buka Cabang",
  },
  convergenceCalloutLabel: {
    vi: "Điểm hội tụ cốt truyện",
    en: "Story Convergence",
    zh: "剧情汇合点",
    id: "Konvergensi Cerita",
  },
  chBadge: {
    vi: "Ch.{n}",
    en: "Ch.{n}",
    zh: "第{n}章",
    id: "Bab {n}",
  },
});

function t(key, lang, vars) {
  const l = normalizeLang(lang);
  let str = UI_COPY[key]?.[l] || UI_COPY[key]?.en || key;
  if (vars) {
    str = str.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m));
  }
  return str;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

let cssInjected = false;
export function ensureFateMapCss() {
  if (typeof document === "undefined") return;
  const href = new URL("./fate_map.css", import.meta.url).href;
  if (cssInjected || document.querySelector(`link[data-wi3-fate-css], link[href="${href}"]`)) {
    cssInjected = true;
    return;
  }
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.wi3FateCss = "1";
  document.head.append(link);
  cssInjected = true;
}

function statusLabel(status, lang) {
  if (status === "current") return t("statusCurrent", lang);
  if (status === "completed") return t("statusCompleted", lang);
  if (status === "visited") return t("statusVisited", lang);
  return t("statusLocked", lang);
}

function kindLabel(kind, lang) {
  switch (kind) {
    case "chapter": return t("kindChapter", lang);
    case "decision": return t("kindDecision", lang);
    case "branch_chosen": return t("kindChosen", lang);
    case "branch_locked": return t("kindLockedBranch", lang);
    case "convergence": return t("kindConvergence", lang);
    case "ending": return t("kindEnding", lang);
    default: return kind;
  }
}

function renderEndingsShelf(model) {
  const lang = model.lang;
  const shelf = el("section", "wi3-fate-endings-shelf");
  shelf.dataset.fateEndings = "1";

  const head = el("div", "wi3-fate-endings-head");
  head.append(
    el("h3", "wi3-fate-endings-title", t("endingsHeading", lang)),
    el(
      "span",
      "wi3-fate-stat-pill",
      t("endingsStat", lang, {
        u: model.summary.unlockedEndings,
        t: model.summary.totalEndings,
      }),
    ),
  );
  shelf.append(head);

  const grid = el("ul", "wi3-fate-endings-grid");
  for (const endObj of model.endings) {
    const li = el("li", "wi3-fate-ending-card");
    li.dataset.endingId = endObj.id;
    li.dataset.unlocked = String(Boolean(endObj.unlocked));
    li.append(el("span", "wi3-fate-ending-name", endObj.title));
    if (endObj.unlocked && endObj.badge) {
      li.append(el("span", "wi3-fate-ending-badge", endObj.badge));
    }
    grid.append(li);
  }
  shelf.append(grid);
  return shelf;
}

function renderAffinityPanel(model, { collapsible = false } = {}) {
  const affinities = Array.isArray(model.affinities) ? model.affinities : [];
  if (!affinities.length) return null;
  const lang = model.lang;
  const hasAnyShifted = affinities.some((m) => m.shifted);

  const list = el("div", "wi3-fate-affinity-list");
  for (const m of affinities) {
    const row = el("div", "wi3-fate-meter-row");
    row.dataset.affinityId = m.id;
    row.dataset.affinityKind = m.kind;

    const head = el("div", "wi3-fate-meter-head");
    const nameLabel = m.axis ? `${m.name} (${m.axis})` : m.name;
    head.append(
      el("span", "wi3-fate-meter-name", nameLabel),
      el("span", "wi3-fate-meter-val", `${m.value} · ${m.tierLabel}`),
    );

    const track = el("div", "wi3-fate-meter-track");
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-label", nameLabel);
    track.setAttribute("aria-valuenow", String(m.value));
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    const fill = el("span", `wi3-fate-meter-fill wi3-fate-meter-fill--${m.tone || "cobalt"}`);
    fill.style.width = `${Math.max(0, Math.min(100, Number(m.percent || 0)))}%`;
    track.append(fill);

    row.append(head, track);
    list.append(row);
  }

  if (collapsible) {
    const det = el("details", "wi3-fate-affinity-panel wi3-fate-affinity-panel--mobile");
    det.dataset.fateAffinity = "1";
    if (hasAnyShifted) det.open = true;
    const sum = el("summary", "wi3-fate-affinity-summary", `${t("affinityHeading", lang)} (${affinities.length})`);
    det.append(sum);
    if (!hasAnyShifted) {
      det.append(el("p", "wi3-fate-affinity-note", t("affinityNeutralNote", lang)));
    }
    det.append(list);
    return det;
  }

  const panel = el("section", "wi3-fate-affinity-panel");
  panel.dataset.fateAffinity = "1";
  panel.setAttribute("aria-label", t("affinityHeading", lang));
  panel.append(el("h3", "wi3-fate-affinity-title", t("affinityHeading", lang)));
  if (!hasAnyShifted) {
    panel.append(el("p", "wi3-fate-affinity-note", t("affinityNeutralNote", lang)));
  }
  panel.append(list);
  return panel;
}

function renderMobileTimeline(model) {
  const lang = model.lang;
  const wrap = el("div", "wi3-fate-mobile-shell");
  const mobileAffinity = renderAffinityPanel(model, { collapsible: true });
  if (mobileAffinity) wrap.append(mobileAffinity);
  const list = el("ol", "wi3-fate-mobile-list");

  for (const ch of model.chapters) {
    const li = el("li", "wi3-fate-ch-card");
    li.dataset.chapter = String(ch.chapter);
    li.dataset.status = ch.status;
    li.dataset.loaded = String(Boolean(ch.isLoaded));

    const head = el("div", "wi3-fate-ch-head");
    const statusTag = el("span", "wi3-fate-status-tag", statusLabel(ch.status, lang));
    statusTag.dataset.status = ch.status;
    head.append(
      el("h3", "wi3-fate-ch-title", `${ch.chapter}. ${ch.title}`),
      statusTag,
    );
    li.append(head);

    if (!ch.isLoaded && !ch.isVisited) {
      li.append(el("p", "wi3-fate-card-meta", t("unloadedNote", lang)));
    }

    for (const dec of ch.decisions) {
      const box = el("div", "wi3-fate-decision-box");
      box.dataset.decisionNode = dec.nodeId;

      if (dec.chosen) {
        box.append(el("div", "wi3-fate-decision-chosen", dec.chosen.label));
        const fxRow = el("div", "wi3-fate-effects");
        if (dec.chosen.isPremium) {
          fxRow.append(
            el("span", "wi3-fate-chip wi3-fate-chip--coin", t("coinCost", lang, { n: dec.chosen.coinCost })),
          );
        }
        for (const fx of dec.chosen.effects || []) {
          fxRow.append(el("span", "wi3-fate-chip", fx.text));
        }
        if (fxRow.childElementCount > 0) box.append(fxRow);
      }

      if (dec.lockedSiblings.length > 0) {
        const det = el("details", "wi3-fate-details");
        det.append(
          el("summary", null, t("lockedSiblingsSummary", lang, { n: dec.lockedSiblings.length })),
        );
        const ul = el("ul", "wi3-fate-locked-list");
        for (const sib of dec.lockedSiblings) {
          const item = el("li", "wi3-fate-locked-item");
          const sibText = sib.optionStem ? `${sib.veiledLabel}: ${sib.optionStem}` : sib.veiledLabel;
          item.append(el("span", "wi3-fate-locked-title", sibText));
          if (sib.lockReason) {
            item.append(el("span", "wi3-fate-lock-reason", sib.lockReason));
          }
          ul.append(item);
        }
        det.append(ul);
        box.append(det);
      }

      if (dec.hasConvergence) {
        box.append(
          el(
            "span",
            "wi3-fate-conv-pill",
            `${t("legendConvergence", lang)} (${dec.convergenceBranchCount})`,
          ),
        );
      }

      li.append(box);
    }

    list.append(li);
  }

  wrap.append(list);
  return wrap;
}

function renderDesktopMergeTree(model) {
  const lang = model.lang;
  const shell = el("div", "wi3-fate-desktop-shell");
  const leftCol = el("div", "wi3-fate-desktop-main");
  const viewport = el("div", "wi3-fate-tree-viewport");
  const tree = el("div", "wi3-fate-desktop-tree");
  tree.setAttribute("role", "tree");
  tree.setAttribute("aria-label", `${t("modalTitle", lang)}: ${model.storyTitle}`);

  const COL_W = 216;
  const ROW_H = 88;
  const NODE_W = 180;
  const NODE_H = 66;
  const PAD_X = 20;
  const PAD_Y = 20;

  const nodes = model.tree.nodes || [];
  const edges = model.tree.edges || [];

  const maxCol = nodes.reduce((m, n) => Math.max(m, n.column || 0), 0);
  const maxLane = nodes.reduce((m, n) => Math.max(m, n.lane || 0), 0);
  const canvasW = Math.max(560, PAD_X * 2 + (maxCol + 1) * COL_W);
  const canvasH = Math.max(240, PAD_Y * 2 + (maxLane + 1) * ROW_H);

  tree.style.width = `${canvasW}px`;
  tree.style.height = `${canvasH}px`;

  const posById = new Map();
  for (const n of nodes) {
    const x = PAD_X + (n.column || 0) * COL_W;
    const y = PAD_Y + (n.lane || 0) * ROW_H;
    posById.set(n.id, { x, y, cx: x + NODE_W / 2, cy: y + NODE_H / 2 });
  }

  // Crisp SVG bezier connectors
  const SVG_NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "wi3-fate-svg");
  svg.setAttribute("viewBox", `0 0 ${canvasW} ${canvasH}`);
  svg.setAttribute("aria-hidden", "true");

  for (const edge of edges) {
    const a = posById.get(edge.from);
    const b = posById.get(edge.to);
    if (!a || !b) continue;
    const x1 = a.x + NODE_W;
    const y1 = a.cy;
    const x2 = b.x;
    const y2 = b.cy;
    const midX = (x1 + x2) / 2;
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`);
    path.setAttribute("class", `wi3-fate-edge wi3-fate-edge--${edge.kind || "locked"}`);
    path.dataset.edgeKind = edge.kind || "locked";
    svg.append(path);
  }
  tree.append(svg);

  // Live Inspector Panel
  const inspector = el("aside", "wi3-fate-inspector");
  inspector.setAttribute("role", "region");
  inspector.setAttribute("aria-live", "polite");
  inspector.setAttribute("aria-label", "Node Inspector");

  const insKicker = el("div", "wi3-fate-inspector-kicker");
  const insTitle = el("h3", "wi3-fate-inspector-title");
  const insBody = el("p", "wi3-fate-inspector-body");
  const insLockCallout = el("div", "wi3-fate-lock-callout");
  insLockCallout.setAttribute("role", "note");
  insLockCallout.dataset.lockCallout = "1";
  insLockCallout.hidden = true;
  const insEffects = el("div", "wi3-fate-effects");
  const insNote = el("p", "wi3-fate-inspector-note", t("inspectorNote", lang));
  inspector.append(insKicker, insTitle, insBody, insLockCallout, insEffects, insNote);

  const buttons = [];
  const btnById = new Map();

  let activeIndex = nodes.findIndex((n) => n.isCurrent || n.status === "current");
  if (activeIndex < 0) activeIndex = 0;

  function renderInspectorFor(nodeObj) {
    if (!nodeObj) return;
    const d = nodeObj.detail || {};
    const chTag = nodeObj.chapter != null ? ` · ${t("kindChapter", lang)} ${nodeObj.chapter}` : "";
    insKicker.textContent = `${kindLabel(nodeObj.kind, lang)}${chTag}`;
    insTitle.textContent = nodeObj.title;
    insEffects.innerHTML = "";
    insLockCallout.innerHTML = "";
    insLockCallout.hidden = true;
    insLockCallout.removeAttribute("data-callout-tone");

    if (nodeObj.kind === "branch_chosen") {
      insBody.textContent = d.fullLabel || nodeObj.title;
      if (d.isPremium) {
        insEffects.append(
          el("span", "wi3-fate-chip wi3-fate-chip--coin", t("coinCost", lang, { n: d.coinCost })),
        );
      }
      for (const fx of d.effects || []) {
        insEffects.append(el("span", "wi3-fate-chip", fx.text));
      }
    } else if (nodeObj.kind === "branch_locked") {
      insBody.textContent = d.optionStem
        ? `${d.veiledLabel || nodeObj.title}: ${d.optionStem}. ${t("veiledDetail", lang)}`
        : t("veiledDetail", lang);
      if (d.lockReason) {
        insLockCallout.hidden = false;
        insLockCallout.dataset.calloutTone = "locked";
        insLockCallout.append(
          el("strong", "wi3-fate-lock-callout-label", `${t("lockConditionLabel", lang)}: `),
          el("span", null, d.lockReason),
        );
      }
      if (d.isPremium) {
        insEffects.append(
          el("span", "wi3-fate-chip wi3-fate-chip--coin", t("coinCost", lang, { n: d.coinCost })),
        );
      }
    } else if (nodeObj.kind === "convergence") {
      insBody.textContent = t("convergenceDetail", lang, { n: d.branchCount || 2 });
      insLockCallout.hidden = false;
      insLockCallout.dataset.calloutTone = "convergence";
      insLockCallout.append(
        el("strong", "wi3-fate-lock-callout-label", `${t("convergenceCalloutLabel", lang)}: `),
        el("span", null, t("convergenceDetail", lang, { n: d.branchCount || 2 })),
      );
    } else if (nodeObj.kind === "ending") {
      insBody.textContent = d.unlocked
        ? d.badge || nodeObj.title
        : t("lockedEndingDetail", lang);
      if (!d.unlocked && d.lockReason) {
        insLockCallout.hidden = false;
        insLockCallout.dataset.calloutTone = "locked";
        insLockCallout.append(
          el("strong", "wi3-fate-lock-callout-label", `${t("lockConditionLabel", lang)}: `),
          el("span", null, d.lockReason),
        );
      }
    } else if (nodeObj.kind === "decision") {
      insBody.textContent = d.chosen?.fullLabel || d.promptPreview || nodeObj.subtitle || nodeObj.title;
    } else {
      insBody.textContent = !d.isLoaded && nodeObj.status === "locked"
        ? t("unloadedNote", lang)
        : `${statusLabel(nodeObj.status, lang)} · ${d.chapterTitle || nodeObj.title}`;
    }
  }

  function setSelected(idx, shouldFocus = false) {
    if (idx < 0 || idx >= buttons.length) return;
    activeIndex = idx;
    buttons.forEach((b, i) => {
      const sel = i === idx;
      b.tabIndex = sel ? 0 : -1;
      b.setAttribute("aria-selected", sel ? "true" : "false");
      b.dataset.selected = sel ? "true" : "false";
    });
    renderInspectorFor(nodes[idx]);
    if (shouldFocus) {
      buttons[idx].focus();
      if (typeof buttons[idx].scrollIntoView === "function") {
        buttons[idx].scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    }
  }

  nodes.forEach((n, idx) => {
    const pos = posById.get(n.id);
    const btn = el("button", "wi3-fate-node-btn");
    btn.type = "button";
    btn.setAttribute("role", "treeitem");
    btn.dataset.nodeId = n.id;
    btn.dataset.nodeKind = n.kind;
    btn.dataset.status = n.status;
    if (n.isConvergence) btn.dataset.convergence = "true";
    btn.style.left = `${pos.x}px`;
    btn.style.top = `${pos.y}px`;
    btn.tabIndex = idx === activeIndex ? 0 : -1;
    btn.setAttribute("aria-selected", idx === activeIndex ? "true" : "false");
    btn.dataset.selected = idx === activeIndex ? "true" : "false";

    const headRow = el("span", "wi3-fate-node-head");
    headRow.append(el("span", "wi3-fate-node-kicker", kindLabel(n.kind, lang)));
    if (n.chapter != null) {
      headRow.append(el("span", "wi3-fate-ch-badge", t("chBadge", lang, { n: n.chapter })));
    }
    btn.append(
      headRow,
      el("span", "wi3-fate-node-label", n.title),
    );
    if (n.detail?.lockReason) {
      btn.title = n.detail.lockReason;
    }
    btn.addEventListener("click", () => setSelected(idx, true));
    buttons.push(btn);
    btnById.set(n.id, idx);
    tree.append(btn);
  });

  // Keyboard navigation for desktop merge tree
  tree.addEventListener("keydown", (e) => {
    if (!nodes.length) return;
    const curIdx = buttons.indexOf(document.activeElement);
    const idx = curIdx >= 0 ? curIdx : activeIndex;
    const cur = nodes[idx];
    if (!cur) return;

    let nextIdx = -1;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      // Prefer next column, same lane or lane 0
      const nextCol = (cur.column || 0) + 1;
      const inNextCol = nodes
        .map((n, i) => ({ n, i }))
        .filter(({ n }) => n.column === nextCol);
      if (inNextCol.length) {
        const sameLane = inNextCol.find(({ n }) => n.lane === cur.lane);
        nextIdx = sameLane ? sameLane.i : inNextCol[0].i;
      } else if (idx + 1 < nodes.length) {
        nextIdx = idx + 1;
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prevCol = (cur.column || 0) - 1;
      const inPrevCol = nodes
        .map((n, i) => ({ n, i }))
        .filter(({ n }) => n.column === prevCol);
      if (inPrevCol.length) {
        const sameLane = inPrevCol.find(({ n }) => n.lane === cur.lane);
        nextIdx = sameLane ? sameLane.i : inPrevCol[0].i;
      } else if (idx - 1 >= 0) {
        nextIdx = idx - 1;
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const inSameCol = nodes
        .map((n, i) => ({ n, i }))
        .filter(({ n }) => n.column === cur.column && n.lane > cur.lane);
      if (inSameCol.length) {
        nextIdx = inSameCol[0].i;
      } else if (idx + 1 < nodes.length) {
        nextIdx = idx + 1;
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const inSameCol = nodes
        .map((n, i) => ({ n, i }))
        .filter(({ n }) => n.column === cur.column && n.lane < cur.lane);
      if (inSameCol.length) {
        nextIdx = inSameCol[inSameCol.length - 1].i;
      } else if (idx - 1 >= 0) {
        nextIdx = idx - 1;
      }
    } else if (e.key === "Home") {
      e.preventDefault();
      nextIdx = 0;
    } else if (e.key === "End") {
      e.preventDefault();
      const curNodeIdx = nodes.findIndex((n) => n.isCurrent || n.status === "current");
      nextIdx = curNodeIdx >= 0 ? curNodeIdx : nodes.length - 1;
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setSelected(idx, false);
      return;
    }

    if (nextIdx >= 0 && nextIdx !== idx) {
      setSelected(nextIdx, true);
    }
  });

  if (nodes.length > 0) {
    renderInspectorFor(nodes[activeIndex]);
  }

  viewport.append(tree);
  leftCol.append(viewport, el("p", "wi3-fate-kbd-hint", t("kbdHint", lang)));
  const dock = el("div", "wi3-fate-desktop-dock");
  dock.append(inspector);
  const desktopAffinity = renderAffinityPanel(model, { collapsible: false });
  if (desktopAffinity) dock.append(desktopAffinity);
  shell.append(leftCol, dock);
  return { shell, focusInitial: () => buttons[activeIndex]?.focus?.() };
}

/**
 * Render the complete responsive Stage 1 Read-Only Fate Map view into `container`.
 */
export function renderFateMapView(container, options = {}) {
  ensureFateMapCss();
  const model = options.model || buildFateMapModel(options);
  const lang = model.lang;

  const view = el("section", "wi3-fate-root wi3-fate-view");
  view.dataset.fateStage = FATE_MAP_STAGE;
  view.dataset.storyId = model.storyId;

  const header = el("header", "wi3-fate-header");
  const titleEl = el("h2", "wi3-fate-title", `${t("modalTitle", lang)}: ${model.storyTitle}`);
  const badge = el("div", "wi3-fate-readonly-badge", t("readOnlyBadge", lang));
  badge.dataset.readonlyBadge = "1";

  const statsRow = el("div", "wi3-fate-stats-row");
  statsRow.append(
    el(
      "span",
      "wi3-fate-stat-pill",
      t("chaptersStat", lang, {
        v: model.summary.visitedChapters,
        t: model.summary.totalChapters,
      }),
    ),
    el("span", "wi3-fate-stat-pill", t("decisionsStat", lang, { n: model.summary.decisionsMade })),
    el(
      "span",
      "wi3-fate-stat-pill",
      t("endingsStat", lang, {
        u: model.summary.unlockedEndings,
        t: model.summary.totalEndings,
      }),
    ),
  );

  const legend = el("div", "wi3-fate-legend");
  for (const [dotCls, key] of [
    ["visited", "legendVisited"],
    ["decision", "legendDecision"],
    ["convergence", "legendConvergence"],
    ["ending", "legendEnding"],
    ["locked", "legendLocked"],
  ]) {
    const item = el("span", "wi3-fate-legend-item");
    item.append(el("span", `wi3-fate-dot wi3-fate-dot--${dotCls}`), document.createTextNode(t(key, lang)));
    legend.append(item);
  }

  header.append(titleEl, badge, statsRow, legend);
  view.append(header);

  const mobileShell = renderMobileTimeline(model);
  const { shell: desktopShell, focusInitial } = renderDesktopMergeTree(model);
  view.append(mobileShell, desktopShell);
  if (model.endings.length > 0) {
    view.append(renderEndingsShelf(model));
  }

  if (container) {
    container.innerHTML = "";
    container.append(view);
  }

  return { view, model, focusInitial };
}

/**
 * Open the Stage 1 Read-Only Fate Map modal overlay.
 * Escape closes cleanly and restores focus to `triggerEl` (or previous activeElement).
 */
export function openFateMapModal(options = {}) {
  ensureFateMapCss();
  const rawRoot = options.root || (typeof document !== "undefined" ? document.body : null);
  const root =
    rawRoot && typeof document !== "undefined" && document.body && rawRoot.closest?.("#wi3-outlet")
      ? document.body
      : rawRoot;
  if (!root) return null;

  const prevFocus = options.triggerEl || (typeof document !== "undefined" ? document.activeElement : null);
  const model = options.model || buildFateMapModel(options);
  const lang = model.lang;

  const backdrop = el("div", "wi3-fate-modal-backdrop");
  backdrop.dataset.fateModal = "1";

  const dialog = el("div", "wi3-fate-modal");
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-label", `${t("modalTitle", lang)}: ${model.storyTitle}`);

  const bar = el("div", "wi3-fate-modal-bar");
  const barLeft = el("div", "wi3-fate-header");
  const barBadge = el("div", "wi3-fate-readonly-badge", t("readOnlyBadge", lang));
  barBadge.dataset.readonlyBadge = "1";
  barLeft.append(
    el("h2", "wi3-fate-title", `${t("modalTitle", lang)}: ${model.storyTitle}`),
    barBadge,
  );

  const closeBtn = el("button", "wi3-fate-modal-close", t("close", lang));
  closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", t("close", lang));
  bar.append(barLeft, closeBtn);

  const body = el("div", "wi3-fate-modal-body");
  const { focusInitial } = renderFateMapView(body, { ...options, model });
  // Avoid duplicating the main title/badge inside modal body since top bar shows them
  const innerTitle = body.querySelector(".wi3-fate-title");
  const innerBadge = body.querySelector(".wi3-fate-readonly-badge");
  if (innerTitle) innerTitle.remove();
  if (innerBadge) innerBadge.remove();

  dialog.append(bar, body);
  backdrop.append(dialog);
  root.append(backdrop);

  let closed = false;
  function onKeyDown(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  }

  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener("keydown", onKeyDown, true);
    backdrop.remove();
    if (prevFocus && typeof prevFocus.focus === "function") {
      try {
        prevFocus.focus();
      } catch {}
    }
    if (typeof options.onClose === "function") {
      options.onClose(model);
    }
  }

  closeBtn.addEventListener("click", close);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener("keydown", onKeyDown, true);

  // Move focus inside dialog (desktop active tree node if visible, else close button)
  const isDesktop = typeof window !== "undefined" && window.innerWidth >= 760;
  if (isDesktop && typeof focusInitial === "function") {
    focusInitial();
  } else {
    closeBtn.focus();
  }

  return { close, destroy: close, dialog, backdrop, model };
}

/**
 * Compact Stage 1 Read-Only Fate Map launcher card for w2_hub.js & s03_player.js.
 */
export function renderFateMapCard(options = {}) {
  ensureFateMapCss();
  const model = options.model || buildFateMapModel(options);
  const lang = model.lang;

  const card = el("section", "wi3-fate-card");
  card.dataset.fateCard = model.storyId;
  card.dataset.fateStage = FATE_MAP_STAGE;

  const info = el("div", "wi3-fate-card-info");
  info.append(
    el("h3", "wi3-fate-card-title", t("modalTitle", lang)),
    el(
      "p",
      "wi3-fate-card-meta",
      `${t("chaptersStat", lang, {
        v: model.summary.visitedChapters,
        t: model.summary.totalChapters,
      })} · ${t("decisionsStat", lang, { n: model.summary.decisionsMade })} · ${t("endingsStat", lang, {
        u: model.summary.unlockedEndings,
        t: model.summary.totalEndings,
      })}`,
    ),
  );

  const btn = el("button", "wi3-fate-card-btn", t("openBtn", lang));
  btn.type = "button";
  btn.addEventListener("click", () => {
    if (typeof options.onOpen === "function") {
      options.onOpen(model, btn);
    } else {
      openFateMapModal({ ...options, model, triggerEl: btn });
    }
  });

  card.append(info, btn);
  return card;
}
