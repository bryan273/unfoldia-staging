// Stage 1 Read-Only Fate Map Graph & Timeline Analyzer (Lane F).
// Pure, deterministic, zero-mutation model builder for What If? V3 stories
// (W2 Dreamlife campaigns & Story 03).
// Zero em dashes (U+2014).

import { s03History, s03Lookup } from "../episode/s03_engine.js";
import { getChoiceBrief as defaultGetChoiceBrief } from "../editorial/index.js";

export const FATE_MAP_STAGE = "stage1_readonly";
export const FATE_SUPPORTED_LANGS = Object.freeze(["vi", "en", "zh", "id"]);

const COPY = Object.freeze({
  chapterLabel: {
    vi: "Chương {n}",
    en: "Chapter {n}",
    zh: "第 {n} 章",
    id: "Bab {n}",
  },
  lockedEnding: {
    vi: "Kết cục ẩn #{i}",
    en: "Locked Ending #{i}",
    zh: "未解锁结局 #{i}",
    id: "Akhir Terkunci #{i}",
  },
  unexploredFree: {
    vi: "Nhánh chưa mở (Miễn phí)",
    en: "Unexplored path (Free)",
    zh: "未探索分支（免费）",
    id: "Jalur belum dijelajahi (Gratis)",
  },
  unexploredPremium: {
    vi: "Nhánh cao cấp ({n} xu)",
    en: "Premium branch ({n} coins)",
    zh: "付费分支（{n} 金币）",
    id: "Cabang premium ({n} koin)",
  },
  convergenceLabel: {
    vi: "Điểm hội tụ ({n} nhánh)",
    en: "Convergence point ({n} paths)",
    zh: "剧情汇合点（{n} 条分支）",
    id: "Titik konvergensi ({n} jalur)",
  },
  decisionLabel: {
    vi: "Ngã rẽ chương {n}",
    en: "Chapter {n} decision",
    zh: "第 {n} 章抉择",
    id: "Pilihan Bab {n}",
  },
  upcomingChapter: {
    vi: "Chương sắp tới (Chưa tải gói)",
    en: "Upcoming chapter (Pack not loaded)",
    zh: "后续章节（尚未加载）",
    id: "Bab berikutnya (Paket belum dimuat)",
  },
  lockReqStatGte: {
    vi: "Yêu cầu {label} >= {n}",
    en: "Requires {label} >= {n}",
    zh: "需要 {label} >= {n}",
    id: "Membutuhkan {label} >= {n}",
  },
  lockReqStatLte: {
    vi: "Yêu cầu {label} <= {n}",
    en: "Requires {label} <= {n}",
    zh: "需要 {label} <= {n}",
    id: "Membutuhkan {label} <= {n}",
  },
  lockPremiumChoice: {
    vi: "Lựa chọn cao cấp ({n} xu)",
    en: "Premium choice ({n} Coins)",
    zh: "付费选项（{n} 金币）",
    id: "Pilihan premium ({n} Koin)",
  },
  lockUnexploredChapter: {
    vi: "Nhánh chưa khám phá từ Chương {n}",
    en: "Unexplored branch from Chapter {n}",
    zh: "第 {n} 章尚未探索的分支",
    id: "Cabang belum dijelajahi dari Bab {n}",
  },
  lockEndingDefault: {
    vi: "Thử các lựa chọn khác ở lượt chơi sau để mở khóa kết cục này",
    en: "Explore alternative choices to unlock this ending",
    zh: "探索其他抉择分支以解锁此结局",
    id: "Jelajahi pilihan lain untuk membuka akhir cerita ini",
  },
  tierStrong: {
    vi: "Gắn kết cao",
    en: "Strong",
    zh: "深厚",
    id: "Kuat",
  },
  tierRising: {
    vi: "Đang tăng",
    en: "Rising",
    zh: "上升",
    id: "Meningkat",
  },
  tierNeutral: {
    vi: "Trung lập",
    en: "Neutral",
    zh: "中立",
    id: "Netral",
  },
  tierStrained: {
    vi: "Căng thẳng",
    en: "Strained",
    zh: "紧张",
    id: "Tegang",
  },
});

export function normalizeLang(lang) {
  const code = String(lang || "vi").slice(0, 2).toLowerCase();
  return FATE_SUPPORTED_LANGS.includes(code) ? code : "vi";
}

function stripEmDash(text) {
  return String(text ?? "").replaceAll("\u2014", " - ");
}

function copyText(key, lang, vars) {
  const l = normalizeLang(lang);
  let out = COPY[key]?.[l] || COPY[key]?.en || key;
  if (vars) {
    out = out.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m));
  }
  return stripEmDash(out);
}

export function resolveLocalizedText(L, key, fallback = "") {
  if (!key) return stripEmDash(fallback);
  let val = null;
  if (L && typeof L.text === "function") {
    try {
      val = L.text(key);
    } catch {
      val = null;
    }
  } else if (L && typeof L.t === "function") {
    try {
      val = L.t(key);
    } catch {
      val = null;
    }
  } else if (L && typeof L === "object" && typeof L[key] === "string") {
    val = L[key];
  }
  if (typeof val === "string" && val.trim()) {
    const trimmed = val.trim();
    const cleanedKey = String(key).replace(/^.*[.:]/, "").replaceAll("_", " ").trim();
    if (fallback && (trimmed === key || trimmed === cleanedKey)) {
      return stripEmDash(fallback);
    }
    return stripEmDash(trimmed);
  }
  return stripEmDash(fallback || String(key).replace(/^.*[.:]/, "").replaceAll("_", " "));
}

function readRunHistory(run) {
  if (!run || typeof run !== "object") return [];
  const safeRun = {
    previousHistory: typeof run.previousHistory === "string" ? run.previousHistory : "",
    history: Array.isArray(run.history) ? run.history : [],
  };
  try {
    return s03History(safeRun);
  } catch {
    return Array.isArray(run.history) ? [...run.history] : [];
  }
}

function isSkippableMetaNode(node) {
  const f = node?.conditions?.flag;
  return (
    f === "__W2_SKIP_PURE_STAGE_CUE__" ||
    f === "__W2_SKIP_DOCX_RECEIPT_SPEC__"
  );
}

function hasBranchOfForChoice(cond, choiceNodeId) {
  if (!cond || typeof cond !== "object") return false;
  if (cond.branchOf && cond.branchOf.choiceId === choiceNodeId) return true;
  if (Array.isArray(cond.all)) return cond.all.some((sub) => hasBranchOfForChoice(sub, choiceNodeId));
  if (Array.isArray(cond.any)) return cond.any.some((sub) => hasBranchOfForChoice(sub, choiceNodeId));
  return false;
}

function buildStatLabelMap(graph, meta, L) {
  const map = new Map();
  if (graph?.statLabels && typeof graph.statLabels === "object") {
    for (const [k, v] of Object.entries(graph.statLabels)) {
      const ovLbl = typeof L?.statLabel === "function" ? L.statLabel(k) : "";
      if (typeof ovLbl === "string" && ovLbl.trim() && ovLbl !== k) {
        map.set(k, stripEmDash(ovLbl.trim()));
      } else if (typeof v === "string" && v.trim()) {
        map.set(k, stripEmDash(v.trim()));
      }
    }
  }
  if (Array.isArray(meta?.statsSchema)) {
    for (const st of meta.statsSchema) {
      if (st?.id && !map.has(st.id)) {
        const ovLbl = typeof L?.statLabel === "function" ? L.statLabel(st.id) : "";
        const lbl =
          typeof ovLbl === "string" && ovLbl.trim() && ovLbl !== st.id
            ? ovLbl
            : String(st.labelVi || st.label || st.id).replaceAll("_", " ");
        map.set(st.id, stripEmDash(lbl.trim()));
      }
    }
  }
  return map;
}

function buildCastLabelMap(graph, meta, L) {
  const map = new Map();
  for (const c of graph?.cast || []) {
    if (!c?.id) continue;
    const label = c.nameKey ? resolveLocalizedText(L, c.nameKey, c.name || c.id) : stripEmDash(c.name || c.id);
    map.set(c.id, label);
  }
  for (const c of meta?.cast || []) {
    if (!c?.id || map.has(c.id)) continue;
    map.set(c.id, stripEmDash(c.name || c.id));
  }
  return map;
}

export function formatEffectChips(choice, statLabelMap, castLabelMap) {
  const chips = [];
  if (!choice || typeof choice !== "object") return chips;

  const statEntries = Array.isArray(choice.statDeltas)
    ? choice.statDeltas.map((x) => [x?.stat ?? x?.id, x?.delta ?? x?.value])
    : choice.statDeltas && typeof choice.statDeltas === "object"
      ? Object.entries(choice.statDeltas)
      : [];

  for (const [statId, delta] of statEntries) {
    if (typeof statId !== "string" || !Number.isFinite(delta) || delta === 0) continue;
    const label = statLabelMap.get(statId) || stripEmDash(statId.replaceAll("_", " "));
    chips.push({
      kind: "stat",
      id: statId,
      label,
      delta,
      sign: delta > 0 ? "+" : "-",
      text: `${delta > 0 ? "+" : ""}${delta} ${label}`,
    });
  }

  const relEntries = [];
  if (Array.isArray(choice.relDeltas)) {
    for (const x of choice.relDeltas) {
      relEntries.push([x?.npc ?? x?.npcId ?? x?.id, x?.axis, x?.delta ?? x?.value]);
    }
  } else if (choice.relDeltas && typeof choice.relDeltas === "object") {
    for (const [npcId, axes] of Object.entries(choice.relDeltas)) {
      if (!axes || typeof axes !== "object") continue;
      for (const [axis, delta] of Object.entries(axes)) {
        relEntries.push([npcId, axis, delta]);
      }
    }
  }

  for (const [npcId, axis, delta] of relEntries) {
    if (typeof npcId !== "string" || !Number.isFinite(delta) || delta === 0) continue;
    const npcLabel = castLabelMap.get(npcId) || stripEmDash(npcId.replaceAll("_", " "));
    const axisPart = axis ? ` (${stripEmDash(axis)})` : "";
    chips.push({
      kind: "rel",
      id: `${npcId}:${axis || ""}`,
      npcId,
      axis: axis || null,
      label: `${npcLabel}${axisPart}`,
      delta,
      sign: delta > 0 ? "+" : "-",
      text: `${delta > 0 ? "+" : ""}${delta} ${npcLabel}${axisPart}`,
    });
  }

  return chips;
}

function resolveOptionBrief({ storyId, nodeId, choice, lang, fullLabel, L, sidecar }) {
  const briefFn =
    typeof sidecar === "function"
      ? sidecar
      : typeof sidecar?.getChoiceBrief === "function"
        ? sidecar.getChoiceBrief.bind(sidecar)
        : defaultGetChoiceBrief;

  if (typeof briefFn === "function") {
    try {
      const hit = briefFn({
        storyId,
        choiceId: choice.id,
        nodeId,
        lang,
        rawText: fullLabel,
      });
      if (hit && typeof hit.brief === "string" && hit.brief.trim()) {
        return stripEmDash(hit.brief.trim());
      }
    } catch {
      // Ignore sidecar errors and fall back cleanly
    }
  }
  if (choice.briefKey) {
    const fromKey = resolveLocalizedText(L, choice.briefKey, "");
    if (fromKey && fromKey !== choice.briefKey) return fromKey;
  }
  if (typeof choice.brief === "string" && choice.brief.trim()) {
    return stripEmDash(choice.brief.trim());
  }
  return "";
}

function conciseNonSpoilerStem(text, maxLen = 48) {
  const clean = stripEmDash(String(text || "").replace(/\s+/g, " ").trim());
  if (!clean) return "";
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 18 ? cut.slice(0, lastSpace) : cut).trim() + "...";
}

function extractNumericThreshold(boundObj) {
  if (typeof boundObj === "number" && Number.isFinite(boundObj)) {
    return { op: "gte", value: boundObj };
  }
  if (!boundObj || typeof boundObj !== "object") return null;
  if (Number.isFinite(boundObj.gte)) return { op: "gte", value: boundObj.gte };
  if (Number.isFinite(boundObj.min)) return { op: "gte", value: boundObj.min };
  if (Number.isFinite(boundObj.gt)) return { op: "gte", value: boundObj.gt + 1 };
  if (Number.isFinite(boundObj.lte)) return { op: "lte", value: boundObj.lte };
  if (Number.isFinite(boundObj.max)) return { op: "lte", value: boundObj.max };
  return null;
}

function extractConditionHints(cond, statLabelMap, castLabelMap, lang, out = []) {
  if (!cond || typeof cond !== "object" || out.length >= 2) return out;

  if (typeof cond.stat === "string") {
    const thr = extractNumericThreshold(cond);
    if (thr) {
      const label = statLabelMap.get(cond.stat) || stripEmDash(cond.stat.replaceAll("_", " "));
      out.push(copyText(thr.op === "lte" ? "lockReqStatLte" : "lockReqStatGte", lang, { label, n: thr.value }));
    }
  }
  if (cond.stats && typeof cond.stats === "object") {
    for (const [statId, bound] of Object.entries(cond.stats)) {
      if (out.length >= 2) break;
      const thr = extractNumericThreshold(bound);
      if (!thr) continue;
      const label = statLabelMap.get(statId) || stripEmDash(statId.replaceAll("_", " "));
      out.push(copyText(thr.op === "lte" ? "lockReqStatLte" : "lockReqStatGte", lang, { label, n: thr.value }));
    }
  }
  for (const relObj of [cond.relationships, typeof cond.rel === "object" ? cond.rel : null]) {
    if (!relObj || typeof relObj !== "object") continue;
    for (const [npcId, axes] of Object.entries(relObj)) {
      if (!axes || typeof axes !== "object") continue;
      const npcLabel = castLabelMap.get(npcId) || stripEmDash(npcId.replaceAll("_", " "));
      for (const [axis, bound] of Object.entries(axes)) {
        if (out.length >= 2) break;
        const thr = extractNumericThreshold(bound);
        if (!thr) continue;
        const label = axis ? `${npcLabel} (${stripEmDash(axis)})` : npcLabel;
        out.push(copyText(thr.op === "lte" ? "lockReqStatLte" : "lockReqStatGte", lang, { label, n: thr.value }));
      }
    }
  }
  if (Array.isArray(cond.all)) {
    for (const sub of cond.all) extractConditionHints(sub, statLabelMap, castLabelMap, lang, out);
  }
  if (Array.isArray(cond.any) && out.length === 0) {
    extractConditionHints(cond.any[0], statLabelMap, castLabelMap, lang, out);
  }
  return out;
}

function buildBranchLockReason({ choice, chapter, isPremium, coinCost, statLabelMap, castLabelMap, lang }) {
  const parts = [];
  const condHints = extractConditionHints(choice?.conditions, statLabelMap, castLabelMap, lang, []);
  if (condHints.length) parts.push(...condHints);
  if (isPremium && coinCost > 0) {
    parts.push(copyText("lockPremiumChoice", lang, { n: coinCost }));
  }
  if (parts.length === 0 || (parts.length === 1 && isPremium)) {
    parts.push(copyText("lockUnexploredChapter", lang, { n: chapter }));
  }
  return stripEmDash(parts.join(" · "));
}

function buildEndingLockReason({ endingRoute, statLabelMap, castLabelMap, lang }) {
  const condHints = extractConditionHints(endingRoute?.conditions, statLabelMap, castLabelMap, lang, []);
  if (condHints.length) {
    return stripEmDash(condHints.join(" · "));
  }
  return copyText("lockEndingDefault", lang);
}

function standingTier(value, shifted, lang) {
  if (!shifted) return copyText("tierNeutral", lang);
  if (value >= 60) return copyText("tierStrong", lang);
  if (value > 0) return copyText("tierRising", lang);
  if (value < 0) return copyText("tierStrained", lang);
  return copyText("tierNeutral", lang);
}

function clampPercent(val) {
  if (!Number.isFinite(val)) return 50;
  if (val < 0) return Math.max(4, Math.min(100, 50 + val));
  return Math.max(0, Math.min(100, Math.round(val)));
}

function buildAffinityMeters({ run, graph, meta, statLabelMap, castLabelMap, lang }) {
  const meters = [];
  const relSource =
    run?.relationships && typeof run.relationships === "object"
      ? run.relationships
      : run?.rels && typeof run.rels === "object"
        ? run.rels
        : null;

  const relEntries = [];
  if (relSource) {
    for (const [npcId, axes] of Object.entries(relSource)) {
      if (!axes || typeof axes !== "object") continue;
      const numericAxes = Object.entries(axes).filter(([, v]) => Number.isFinite(v));
      if (!numericAxes.length) continue;
      // Pick strongest non-zero axis first, otherwise Affection/Trust/first axis
      const nonZero = [...numericAxes].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
      const preferred =
        (nonZero[0] && nonZero[0][1] !== 0 ? nonZero[0] : null) ||
        numericAxes.find(([a]) => a === "Affection" || a === "Trust") ||
        numericAxes[0];
      const [axis, value] = preferred;
      const shifted = value !== 0;
      relEntries.push({
        id: `rel:${npcId}:${axis}`,
        kind: "relationship",
        name: castLabelMap.get(npcId) || stripEmDash(npcId.replaceAll("_", " ")),
        axis: stripEmDash(axis),
        value: Math.round(value),
        percent: shifted ? clampPercent(value) : 50,
        tone: value < 0 ? "persimmon" : "rose",
        tierLabel: standingTier(value, shifted, lang),
        shifted,
      });
    }
    relEntries.sort((a, b) => Number(b.shifted) - Number(a.shifted) || Math.abs(b.value) - Math.abs(a.value));
    meters.push(...relEntries.slice(0, 4));
  }

  const statSource = run?.stats && typeof run.stats === "object" ? run.stats : null;
  if (statSource) {
    const statTones = ["cobalt", "ochre", "sage", "persimmon"];
    const statEntries = [];
    for (const [statId, value] of Object.entries(statSource)) {
      if (!Number.isFinite(value)) continue;
      const shifted = value !== 0;
      statEntries.push({
        id: `stat:${statId}`,
        kind: "stat",
        name: statLabelMap.get(statId) || stripEmDash(statId.replaceAll("_", " ")),
        axis: null,
        value: Math.round(value),
        percent: clampPercent(value),
        tone: statTones[statEntries.length % statTones.length],
        tierLabel: standingTier(value, shifted, lang),
        shifted,
      });
    }
    statEntries.sort((a, b) => Number(b.shifted) - Number(a.shifted) || Math.abs(b.value) - Math.abs(a.value));
    meters.push(...statEntries.slice(0, 4));
  }

  // Graceful neutral initial standing fallback when run has no relationships/stats yet
  if (meters.length === 0 && castLabelMap.size > 0) {
    let count = 0;
    for (const [npcId, npcName] of castLabelMap.entries()) {
      if (count >= 3) break;
      meters.push({
        id: `rel:${npcId}:initial`,
        kind: "relationship",
        name: npcName,
        axis: null,
        value: 0,
        percent: 50,
        tone: "sage",
        tierLabel: copyText("tierNeutral", lang),
        shifted: false,
      });
      count++;
    }
  }

  return meters;
}

function resolveChoiceContinuationTarget(cNode, cIdx, choice, allNodes, nodeIndexById) {
  const outs = Array.isArray(choice.outcomeNodeIds) ? choice.outcomeNodeIds : [];
  if (outs.length > 0) {
    const lastOid = outs[outs.length - 1];
    const lastIdx = nodeIndexById.get(lastOid);
    const lastNode = lastIdx != null ? allNodes[lastIdx]?.node : null;
    if (lastNode?.nextNodeId) return lastNode.nextNodeId;
  }
  if (choice.nextNodeId) return choice.nextNodeId;

  // Fallback: find first non-skippable node after all outcomeNodeIds of this choice node
  let maxOutcomeIdx = cIdx;
  for (const ch of cNode.choices || []) {
    for (const oid of ch.outcomeNodeIds || []) {
      const idx = nodeIndexById.get(oid);
      if (idx != null && idx > maxOutcomeIdx) maxOutcomeIdx = idx;
    }
  }
  for (let k = maxOutcomeIdx + 1; k < allNodes.length; k++) {
    const cand = allNodes[k].node;
    if (isSkippableMetaNode(cand)) continue;
    if (hasBranchOfForChoice(cand.conditions, cNode.nodeId)) continue;
    return cand.nodeId;
  }
  return null;
}

function detectChapterConvergences(allNodes, nodeIndexById) {
  // Returns Map<choiceNodeId, { mergeNodeId, branchCount, choiceIds }>
  // plus a Set of all convergence nodeIds (including in-degree >= 2 nextNodeId targets).
  const byChoiceNode = new Map();
  const convergenceNodeIds = new Set();
  const incomingByTarget = new Map();

  for (let i = 0; i < allNodes.length; i++) {
    const { node } = allNodes[i];
    if (node.nextNodeId && nodeIndexById.has(node.nextNodeId)) {
      let set = incomingByTarget.get(node.nextNodeId);
      if (!set) {
        set = new Set();
        incomingByTarget.set(node.nextNodeId, set);
      }
      set.add(node.nodeId);
    }
  }
  for (const [targetId, sources] of incomingByTarget.entries()) {
    if (sources.size >= 2) convergenceNodeIds.add(targetId);
  }

  for (let i = 0; i < allNodes.length; i++) {
    const { node } = allNodes[i];
    const choices = Array.isArray(node.choices) ? node.choices : [];
    if (choices.length < 2) continue;

    const targetCounts = new Map();
    for (const c of choices) {
      const targetId = resolveChoiceContinuationTarget(node, i, c, allNodes, nodeIndexById);
      if (!targetId) continue;
      let list = targetCounts.get(targetId);
      if (!list) {
        list = [];
        targetCounts.set(targetId, list);
      }
      list.push(c.id);
    }

    let bestTarget = null;
    let bestChoices = [];
    for (const [targetId, cIds] of targetCounts.entries()) {
      if (cIds.length >= 2 && cIds.length > bestChoices.length) {
        bestTarget = targetId;
        bestChoices = cIds;
      }
    }
    if (bestTarget) {
      convergenceNodeIds.add(bestTarget);
      byChoiceNode.set(node.nodeId, {
        mergeNodeId: bestTarget,
        branchCount: bestChoices.length,
        choiceIds: [...bestChoices],
      });
    }
  }

  return { byChoiceNode, convergenceNodeIds };
}

function resolveStoryTitle(storyId, graph, meta, L, lang) {
  if (graph?.titleKey) {
    const t = resolveLocalizedText(L, graph.titleKey, "");
    if (t && t !== graph.titleKey) return t;
  }
  if (meta?.title && typeof meta.title === "object") {
    const pick = meta.title[lang] || meta.title.vi || meta.title.en || Object.values(meta.title)[0];
    if (typeof pick === "string" && pick.trim()) return stripEmDash(pick.trim());
  }
  if (typeof meta?.title === "string" && meta.title.trim()) {
    return stripEmDash(meta.title.trim());
  }
  return stripEmDash(storyId);
}

/**
 * Pure, deterministic, read-only Fate Map model builder (Stage 1).
 * NEVER mutates run, storySlot, graph, meta, or any external store.
 */
export function buildFateMapModel({
  storyId,
  graph = null,
  meta = null,
  run = null,
  storySlot = null,
  L = null,
  lang = "vi",
  sidecar = null,
} = {}) {
  const normLang = normalizeLang(lang);
  const resolvedStoryId = String(storyId || graph?.storyId || meta?.storyId || run?.storyId || "unknown");
  const lookup = graph && Array.isArray(graph.chapters) && graph.chapters.length ? s03Lookup(graph) : null;

  const history = readRunHistory(run);
  const visitedNodeIds = new Set();
  const visitedChaptersFromHistory = new Set();
  for (const h of history) {
    if (h?.nodeId) visitedNodeIds.add(String(h.nodeId));
    if (Number.isInteger(h?.chapter)) visitedChaptersFromHistory.add(h.chapter);
  }
  if (run?.nodeId) visitedNodeIds.add(String(run.nodeId));

  const decisions = Array.isArray(run?.decisions) ? run.decisions : [];
  const decisionsByNodeId = new Map();
  const decisionsByChoiceId = new Map();
  const decisionChapters = new Set();
  for (const d of decisions) {
    if (!d || typeof d !== "object") continue;
    if (d.nodeId) decisionsByNodeId.set(String(d.nodeId), d);
    if (d.choiceId) decisionsByChoiceId.set(String(d.choiceId), d);
    if (Number.isInteger(d.chapter)) decisionChapters.add(d.chapter);
    if (d.nodeId) visitedNodeIds.add(String(d.nodeId));
  }

  const openedChapters = new Set();
  for (const chNum of storySlot?.opened || []) {
    if (Number.isInteger(chNum)) openedChapters.add(chNum);
  }
  for (const chNum of run?.completed || []) {
    if (Number.isInteger(chNum)) openedChapters.add(chNum);
  }
  for (const chNum of visitedChaptersFromHistory) openedChapters.add(chNum);
  for (const chNum of decisionChapters) openedChapters.add(chNum);

  const currentChapter = Number.isInteger(run?.chapter) ? run.chapter : null;
  if (currentChapter != null && currentChapter > 0) {
    for (let c = 1; c <= currentChapter; c++) openedChapters.add(c);
  }

  const completedSet = new Set(Array.isArray(run?.completed) ? run.completed.filter(Number.isInteger) : []);

  const chaptersIndexMap = new Map();
  for (const ci of meta?.chaptersIndex || []) {
    if (ci && Number.isInteger(ci.chapter)) chaptersIndexMap.set(ci.chapter, ci);
  }

  const maxLoadedChapter = (graph?.chapters || []).reduce(
    (mx, ch) => (Number.isInteger(ch?.chapter) && ch.chapter > mx ? ch.chapter : mx),
    0,
  );
  const maxIndexChapter = [...chaptersIndexMap.keys()].reduce((mx, n) => (n > mx ? n : mx), 0);
  const maxOpenedChapter = [...openedChapters].reduce((mx, n) => (n > mx ? n : mx), 0);
  const totalChapters = Math.max(
    Number(graph?.totalChapters || 0),
    Number(meta?.totalChapters || 0),
    maxLoadedChapter,
    maxIndexChapter,
    maxOpenedChapter,
    currentChapter || 0,
  );

  const statLabelMap = buildStatLabelMap(graph, meta, L);
  const castLabelMap = buildCastLabelMap(graph, meta, L);
  const crossroadsChapter = graph?.crossroadsChapter ?? meta?.crossroadsChapter ?? null;

  const chapters = [];
  const convergences = [];
  const treeNodes = [];
  const treeEdges = [];
  let columnCursor = 0;
  let totalDecisionsMade = 0;
  let totalLockedBranches = 0;
  let visitedChapterCount = 0;

  for (let chNum = 1; chNum <= totalChapters; chNum++) {
    const chObj = lookup?.chapters?.get(chNum) || null;
    const idxMeta = chaptersIndexMap.get(chNum) || null;
    const isLoaded = Boolean(chObj);
    const isCurrent = currentChapter === chNum;
    const isCompleted =
      completedSet.has(chNum) ||
      (currentChapter != null && chNum < currentChapter) ||
      (run?.status === "completed" && currentChapter != null && chNum <= currentChapter);
    const isVisited = isCurrent || isCompleted || openedChapters.has(chNum);
    if (isVisited) visitedChapterCount++;

    const status = isCurrent ? "current" : isCompleted ? "completed" : isVisited ? "visited" : "locked";
    const fallbackChTitle = copyText("chapterLabel", normLang, { n: chNum });
    const probedChKey = chObj?.titleKey || `ch${String(chNum).padStart(2, "0")}.title`;
    const localizedChTitle = resolveLocalizedText(L, probedChKey, "");
    const chapterTitle =
      (localizedChTitle && localizedChTitle !== probedChKey && localizedChTitle !== `ch${String(chNum).padStart(2, "0")} title`
        ? localizedChTitle
        : "") ||
      (idxMeta?.title && stripEmDash(idxMeta.title)) ||
      fallbackChTitle;

    const chTreeNodeId = `ch:${chNum}`;
    const chCol = columnCursor++;
    treeNodes.push({
      id: chTreeNodeId,
      kind: "chapter",
      chapter: chNum,
      status,
      isCurrent,
      isVisited,
      isLoaded,
      isConvergence: false,
      isCrossroads: crossroadsChapter === chNum,
      column: chCol,
      lane: 0,
      title: chapterTitle,
      subtitle: !isLoaded && !isVisited ? copyText("upcomingChapter", normLang) : fallbackChTitle,
      detail: {
        chapter: chNum,
        chapterTitle,
        status,
        isLoaded,
        isCrossroads: crossroadsChapter === chNum,
      },
    });

    // Connect previous spine node to this chapter node
    if (chNum > 1) {
      const prevSpine = [...treeNodes]
        .reverse()
        .find((n) => n.id !== chTreeNodeId && n.lane === 0 && n.kind !== "ending");
      if (prevSpine) {
        treeEdges.push({
          from: prevSpine.id,
          to: chTreeNodeId,
          kind: isVisited ? "visited" : "locked",
        });
      }
    }

    const chapterDecisions = [];
    const chapterConvergences = [];
    let visitedNodesInChapter = 0;
    let totalNodesInChapter = 0;
    let hiddenFutureDecisionCount = 0;

    if (chObj && Array.isArray(chObj.scenes)) {
      const allNodes = [];
      for (const sc of chObj.scenes) {
        for (const nd of sc.nodes || []) {
          allNodes.push({ node: nd, scene: sc });
          if (!isSkippableMetaNode(nd)) {
            totalNodesInChapter++;
            if (visitedNodeIds.has(nd.nodeId)) visitedNodesInChapter++;
          }
        }
      }
      const nodeIndexById = new Map(allNodes.map((entry, idx) => [entry.node.nodeId, idx]));
      const { byChoiceNode } = detectChapterConvergences(allNodes, nodeIndexById);

      let lastSpineNodeId = chTreeNodeId;

      for (const { node, scene } of allNodes) {
        const choices = Array.isArray(node.choices) ? node.choices : [];
        if (!choices.length) continue;

        const decRec =
          decisionsByNodeId.get(node.nodeId) ||
          choices.map((c) => decisionsByChoiceId.get(c.id)).find(Boolean) ||
          null;
        const isCurrentDecision = Boolean(isCurrent && run?.nodeId === node.nodeId);
        const isReached = Boolean(decRec || visitedNodeIds.has(node.nodeId) || isCurrentDecision);

        if (!isReached) {
          hiddenFutureDecisionCount++;
          continue;
        }

        const promptRaw = node.textKey ? resolveLocalizedText(L, node.textKey, "") : "";
        const promptPreview = conciseNonSpoilerStem(promptRaw, 120);
        const convInfo = byChoiceNode.get(node.nodeId) || null;

        let chosenOption = null;
        const lockedSiblings = [];
        const optionsModel = [];

        for (const c of choices) {
          const isChosen = Boolean(decRec && String(decRec.choiceId) === String(c.id));
          const coinCost = Number(c.coinCost || 0);
          const isPremium = coinCost > 0;
          const fullLabel = resolveLocalizedText(L, c.labelKey, c.label || c.id);
          const brief = resolveOptionBrief({
            storyId: resolvedStoryId,
            nodeId: node.nodeId,
            choice: c,
            lang: normLang,
            fullLabel,
            L,
            sidecar,
          });
          const effects = isChosen || isCurrentDecision ? formatEffectChips(c, statLabelMap, castLabelMap) : [];

          if (isChosen) {
            totalDecisionsMade++;
            const optObj = {
              id: c.id,
              isChosen: true,
              isLocked: false,
              isPremium,
              coinCost,
              brief: brief || conciseNonSpoilerStem(fullLabel, 84),
              label: brief || fullLabel,
              fullLabel,
              effects,
            };
            chosenOption = optObj;
            optionsModel.push(optObj);
          } else if (isCurrentDecision && !decRec) {
            const optObj = {
              id: c.id,
              isChosen: false,
              isLocked: false,
              isPending: true,
              isPremium,
              coinCost,
              brief: brief || conciseNonSpoilerStem(fullLabel, 84),
              label: brief || fullLabel,
              fullLabel,
              effects,
            };
            optionsModel.push(optObj);
          } else {
            totalLockedBranches++;
            const veiledLabel = isPremium
              ? copyText("unexploredPremium", normLang, { n: coinCost })
              : copyText("unexploredFree", normLang);
            const optionStem = brief ? conciseNonSpoilerStem(brief, 48) : "";
            const lockReason = buildBranchLockReason({
              choice: c,
              chapter: chNum,
              isPremium,
              coinCost,
              statLabelMap,
              castLabelMap,
              lang: normLang,
            });
            const optObj = {
              id: c.id,
              isChosen: false,
              isLocked: true,
              isPremium,
              coinCost,
              veiledLabel,
              optionStem,
              lockReason,
              label: veiledLabel,
              effects: [],
            };
            lockedSiblings.push(optObj);
            optionsModel.push(optObj);
          }
        }

        const decObj = {
          nodeId: node.nodeId,
          sceneId: scene.sceneId,
          chapter: chNum,
          status: chosenOption ? "decided" : "pending",
          promptPreview,
          chosen: chosenOption,
          lockedSiblings,
          lockedCount: lockedSiblings.length,
          options: optionsModel,
          mergeNodeId: convInfo?.mergeNodeId || null,
          hasConvergence: Boolean(convInfo),
          convergenceBranchCount: convInfo?.branchCount || 0,
        };
        chapterDecisions.push(decObj);

        // Add decision fork node to tree
        const decTreeId = `dec:${node.nodeId}`;
        const decCol = columnCursor++;
        treeNodes.push({
          id: decTreeId,
          kind: "decision",
          chapter: chNum,
          nodeId: node.nodeId,
          status: chosenOption ? "visited" : "current",
          isConvergence: false,
          column: decCol,
          lane: 0,
          title: chosenOption ? chosenOption.label : copyText("decisionLabel", normLang, { n: chNum }),
          subtitle: promptPreview || chapterTitle,
          detail: {
            chapter: chNum,
            chapterTitle,
            nodeId: node.nodeId,
            promptPreview,
            chosen: chosenOption,
            lockedCount: lockedSiblings.length,
            hasConvergence: Boolean(convInfo),
            mergeNodeId: convInfo?.mergeNodeId || null,
          },
        });
        treeEdges.push({
          from: lastSpineNodeId,
          to: decTreeId,
          kind: "visited",
        });

        // Add branch lane nodes (chosen on lane 0, locked siblings on lanes 1..k)
        const branchCol = columnCursor++;
        const branchTreeIds = [];
        const orderedOpts = [
          ...optionsModel.filter((o) => o.isChosen),
          ...optionsModel.filter((o) => !o.isChosen),
        ];
        orderedOpts.forEach((opt, laneIdx) => {
          const bId = `branch:${node.nodeId}:${opt.id}`;
          branchTreeIds.push({ id: bId, isChosen: opt.isChosen });
          treeNodes.push({
            id: bId,
            kind: opt.isChosen ? "branch_chosen" : "branch_locked",
            chapter: chNum,
            nodeId: node.nodeId,
            choiceId: opt.id,
            status: opt.isChosen ? "chosen" : opt.isPending ? "current" : "locked",
            isConvergence: false,
            column: branchCol,
            lane: laneIdx,
            title: opt.isChosen ? opt.label : opt.veiledLabel || opt.label,
            subtitle: opt.isChosen
              ? opt.effects.map((e) => e.text).join(" · ")
              : opt.optionStem || "",
            detail: {
              chapter: chNum,
              chapterTitle,
              isChosen: Boolean(opt.isChosen),
              isLocked: Boolean(opt.isLocked),
              isPremium: Boolean(opt.isPremium),
              coinCost: opt.coinCost || 0,
              label: opt.label,
              fullLabel: opt.isChosen || opt.isPending ? opt.fullLabel : null,
              veiledLabel: opt.veiledLabel || null,
              optionStem: opt.optionStem || "",
              lockReason: opt.lockReason || null,
              effects: opt.effects || [],
            },
          });
          treeEdges.push({
            from: decTreeId,
            to: bId,
            kind: opt.isChosen ? "chosen" : "locked",
          });
        });

        // Add explicit convergence node if multiple branches merge
        if (convInfo) {
          const convId = `conv:${node.nodeId}->${convInfo.mergeNodeId}`;
          const convCol = columnCursor++;
          const convVisited = visitedNodeIds.has(convInfo.mergeNodeId) || isCompleted;
          const convRecord = {
            id: convId,
            nodeId: convInfo.mergeNodeId,
            fromDecisionNodeId: node.nodeId,
            chapter: chNum,
            branchCount: convInfo.branchCount,
            isConvergence: true,
            visited: convVisited,
            label: copyText("convergenceLabel", normLang, { n: convInfo.branchCount }),
          };
          chapterConvergences.push(convRecord);
          convergences.push(convRecord);

          treeNodes.push({
            id: convId,
            kind: "convergence",
            chapter: chNum,
            nodeId: convInfo.mergeNodeId,
            status: convVisited ? "visited" : "locked",
            isConvergence: true,
            column: convCol,
            lane: 0,
            title: convRecord.label,
            subtitle: chapterTitle,
            detail: {
              chapter: chNum,
              chapterTitle,
              mergeNodeId: convInfo.mergeNodeId,
              fromDecisionNodeId: node.nodeId,
              branchCount: convInfo.branchCount,
              isConvergence: true,
              visited: convVisited,
            },
          });
          for (const bRef of branchTreeIds) {
            treeEdges.push({
              from: bRef.id,
              to: convId,
              kind: bRef.isChosen ? "convergence_active" : "convergence_locked",
            });
          }
          lastSpineNodeId = convId;
        } else {
          lastSpineNodeId = branchTreeIds.find((b) => b.isChosen)?.id || decTreeId;
        }
      }
    }

    chapters.push({
      chapter: chNum,
      title: chapterTitle,
      status,
      isCurrent,
      isCompleted,
      isVisited,
      isLoaded,
      isCrossroads: crossroadsChapter === chNum,
      activeNodeId: isCurrent ? run?.nodeId || null : null,
      visitedNodesCount: visitedNodesInChapter,
      totalNodesCount: totalNodesInChapter,
      decisions: chapterDecisions,
      convergences: chapterConvergences,
      hiddenFutureDecisionCount,
    });
  }

  // Endings Shelf: strictly hide locked ending titles!
  const rawEndings =
    (Array.isArray(graph?.endingRoutes) && graph.endingRoutes.length
      ? graph.endingRoutes
      : Array.isArray(meta?.endingRoutes)
        ? meta.endingRoutes
        : []) || [];

  const unlockedEndingIds = new Set();
  for (const e of storySlot?.endings || []) {
    if (typeof e === "string" || typeof e === "number") {
      unlockedEndingIds.add(String(e));
    } else if (e && typeof e === "object" && e.id != null) {
      unlockedEndingIds.add(String(e.id));
    }
  }
  if (run?.status === "completed" && run?.flags?.ENDING != null) {
    unlockedEndingIds.add(String(run.flags.ENDING));
  }

  const endings = rawEndings.map((er, i) => {
    const idx = i + 1;
    const id = String(er?.id ?? idx);
    const unlocked =
      unlockedEndingIds.has(id) ||
      (er?.titleKey ? unlockedEndingIds.has(String(er.titleKey)) : false);

    if (unlocked) {
      const titleKey = er?.titleKey || `ending.${id}`;
      const badgeKey = er?.badgeKey || `ending.${id}.badge`;
      const title = resolveLocalizedText(L, titleKey, er?.title || `Ending #${idx}`);
      const badge = resolveLocalizedText(L, badgeKey, er?.badge || "");
      return {
        id,
        index: idx,
        unlocked: true,
        title,
        badge,
        chapter: er?.chapter ?? null,
      };
    }
    // Locked ending: ZERO spoiler leaks! Never include raw title, badge, or CG.
    return {
      id,
      index: idx,
      unlocked: false,
      title: copyText("lockedEnding", normLang, { i: idx }),
      badge: "",
      chapter: null,
      lockReason: buildEndingLockReason({
        endingRoute: er,
        statLabelMap,
        castLabelMap,
        lang: normLang,
      }),
    };
  });

  // Add ending gates at the tail of the desktop tree
  if (endings.length > 0) {
    const tailSpine = [...treeNodes].reverse().find((n) => n.lane === 0) || null;
    const endCol = columnCursor++;
    endings.forEach((endObj, laneIdx) => {
      const endNodeId = `ending:${endObj.id}`;
      treeNodes.push({
        id: endNodeId,
        kind: "ending",
        chapter: endObj.chapter,
        endingId: endObj.id,
        status: endObj.unlocked ? "unlocked" : "locked",
        isConvergence: false,
        column: endCol,
        lane: laneIdx,
        title: endObj.title,
        subtitle: endObj.unlocked ? endObj.badge : "",
        detail: {
          endingId: endObj.id,
          index: endObj.index,
          unlocked: endObj.unlocked,
          title: endObj.title,
          badge: endObj.badge,
          lockReason: endObj.unlocked ? null : endObj.lockReason || null,
        },
      });
      if (tailSpine) {
        treeEdges.push({
          from: tailSpine.id,
          to: endNodeId,
          kind: endObj.unlocked ? "ending_unlocked" : "locked",
        });
      }
    });
  }

  const unlockedEndingsCount = endings.filter((e) => e.unlocked).length;
  const affinities = buildAffinityMeters({
    run,
    graph,
    meta,
    statLabelMap,
    castLabelMap,
    lang: normLang,
  });

  return {
    stage: FATE_MAP_STAGE,
    readOnly: true,
    storyId: resolvedStoryId,
    storyTitle: resolveStoryTitle(resolvedStoryId, graph, meta, L, normLang),
    lang: normLang,
    totalChapters,
    currentChapter,
    currentNodeId: run?.nodeId || null,
    runStatus: run?.status || "not_started",
    routeLock: run?.routeLock || null,
    crossroadsChapter,
    visitedNodeIds: [...visitedNodeIds],
    summary: {
      visitedChapters: visitedChapterCount,
      totalChapters,
      decisionsMade: totalDecisionsMade,
      lockedBranches: totalLockedBranches,
      convergencesCount: convergences.length,
      unlockedEndings: unlockedEndingsCount,
      totalEndings: endings.length,
    },
    affinities,
    chapters,
    convergences,
    endings,
    tree: {
      nodes: treeNodes,
      edges: treeEdges,
      columns: columnCursor,
    },
  };
}
