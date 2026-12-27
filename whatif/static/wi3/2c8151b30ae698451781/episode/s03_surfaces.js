// Story-only overlays and route presentation. Native dialogs keep keyboard
// focus inside the topmost surface and return it when Escape closes it.
import { el, button } from "./modals/base.js";
import { s03Affinity, s03History, s03Lookup, s03Route } from "./s03_engine.js";
import { CG_IDS } from "./modals/cg_gallery.js";
import { sound } from "./audio.js";
import { attachPalaceMapVideo } from "./s03_cinematic_media.js";

function sheet(root, L, name, label) {
  const d = el("dialog", null, "s03-modal " + name);
  d.setAttribute("aria-label", label);
  d.onclose = () => d.remove();
  const head = el("header", null, "sheet-head");
  head.append(el("h2", label), button(L.t("Close"), () => d.close(), "s03-btn close"));
  d.append(head);
  root.append(d);
  return d;
}
function image(src, alt) {
  const img = el("img");
  img.alt = alt;
  img.src = src;
  return img;
}
export function zoomArt(root, L, art, id) {
  const d = sheet(root, L, "s03-zoom", L.text(id + ".name"));
  const full = image(art(id), L.text(id + ".name"));
  const pan = el("div", null, "zoom-pan");
  pan.tabIndex = 0;
  function magnify() {
    pan.classList.toggle("enlarged");
    pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) / 2;
    pan.scrollTop = (pan.scrollHeight - pan.clientHeight) / 2;
  }
  full.onclick = magnify;
  pan.onkeydown = (event) => {
    if (event.key === "Enter") magnify();
  };
  pan.append(full);
  d.append(pan);
  d.showModal();
  if (matchMedia("(orientation: portrait)").matches) magnify();
}
export function palaceMap(root, L, art, current, reduced) {
  const id = "MAP_S03_01";
  const d = sheet(root, L, "s03-palace", L.text(id + ".name"));
  const view = button("", () => zoomArt(root, L, art, id), "palace-art");
  view.dataset.mapId = id;
  view.append(image(art(id), L.t("Zoom")));
  const detachVideo = attachPalaceMapVideo(view, { reduced });
  const prevClose = d.onclose;
  d.onclose = (ev) => {
    detachVideo();
    prevClose?.(ev);
  };
  const { chapter, node } = current;
  const location = L.has(node.bgId + ".name") ? L.text(node.bgId + ".name") : L.text(chapter.titleKey);
  d.append(el("p", L.t("Chapter", { n: chapter.chapter }) + " · " + location), view);
  d.showModal();
}
export function storyLog(root, L, graph, run, speakerName) {
  const d = sheet(root, L, "s03-log", L.t("Log"));
  const list = el("ol");
  const nodes = s03Lookup(graph).nodes;
  const decisions = new Map(run.decisions.map(x => [x.nodeId, x.choiceId]));
  const discoveries = new Set();
  let last;
  for (const { nodeId, chapter, speakerId } of s03History(run)) {
    const node = nodes.get(nodeId)?.node;
    if (!node || node.chapterEnd) continue;
    const choice = node.choices.find(x => x.id === decisions.get(nodeId));
    const gp = node.gameplay;
    const result = run.gameplay[gp?.id];
    let line;
    if (gp) {
      if (!result) continue;
      const selected = [...(gp.items || gp.tactics)].filter(x => result.picks.includes(x.id));
      if (result.result !== "timeout") selected.forEach(item => discoveries.add(item.detailKey));
      line = result.result === "timeout" ? L.t("The moment passes.") :
        selected.map(x => L.text(x.detailKey)).join("\n");
    } else if (node.choices.length) {
      if (!choice) continue;
      line = L.text(choice.labelKey);
      if (choice.resultKey && !discoveries.has(choice.resultKey)) line += "\n" + L.text(choice.resultKey);
    } else {
      line = L.text(node.variant && run.flags[node.variant.flag] ? node.variant.textKey : node.textKey);
    }
    if (!line) continue;
    if (last !== chapter) {
      const marker = el("li", L.t("Chapter", { n: chapter }), "chapter");
      list.append(marker);
      last = chapter;
    }
    const entry = el("li");
    entry.dataset.type = node.type;
    const who = choice ? L.t("Your path") : gp ? L.text(gp.titleKey) : speakerName(speakerId ? { ...node, speakerId } : node) || L.t("Narration");
    entry.append(el("strong", who), el("p", line));
    list.append(entry);
  }
  d.append(list);
  d.showModal();
  list.scrollTop = list.scrollHeight;
}
export function muteButton(L, audio, compact = false) {
  const b = button("", () => audio.toggle(), "s03-btn ghost sound");
  const label = L.t(sound.muted ? "Unmute" : "Mute");
  b.title = label;
  b.setAttribute("aria-label", label);
  b.setAttribute("aria-pressed", String(sound.muted));
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M3 9H7L12 5V19L7 15H3Z " +
    (sound.muted ? "M16 10L21 15M21 10L16 15" : "M15 9Q18 12 15 15M18 6Q24 12 18 18"));
  svg.append(path);
  b.append(svg);
  if (!compact) b.append(label);
  return b;
}

// A new casting is tentative. The saved run is replaced only by pressing Begin.
let pending;
export function confirmRestart(root, L, run, start) {
  const d = sheet(root, L, "s03-confirm s03-restart", L.t("Restart"));
  d.append(el("p", L.t("Restart warning")),
    button(L.t("New lead"), () => {
      d.close();
      pending = run.runId;
      start();
    }, "s03-btn primary confirm"),
    button(L.t("Cancel"), () => d.close(), "s03-btn ghost cancel"));
  d.showModal();
}
export function takeCasting(run) {
  const requested = !!pending && pending === run?.runId;
  pending = null;
  return requested;
}

export function grandRoutes(list, choices, { L, graph, run, art, mc, choose }) {
  const expected = s03Route(graph, run).id;
  const affinity = s03Affinity(run);
  const portraits = {
    EMPEROR_CO_RULE: art("xiao_jingxuan_warm"),
    GENERAL_NORTHERN_CAMPAIGN: art("huo_xiao_warm"),
    BECOME_EMPRESS: mc,
  };
  list.classList.add("grand-routes");
  for (const [i, choice] of choices.entries()) {
    const route = graph.routeSplits.ch22.find(r => r.routeId === choice.id);
    const li = el("li", null, "grand-route");
    li.dataset.recommended = String(choice.id === expected);
    const top = el("div", null, "route-heading");
    const name = el("h3", L.text(route.titleKey));
    const badge = el("small", L.t("Affinity") + " " + affinity[choice.id] + "%", "affinity");
    if (choice.id === expected) badge.prepend(L.t("Recommended") + " · ");
    if (portraits[choice.id]) top.append(image(portraits[choice.id], ""));
    top.append(name, badge);
    const pick = button((i + 1) + " · " + L.t("Choose"), () => choose(choice), "s03-choice");
    pick.dataset.choiceId = choice.id;
    pick.dataset.free = "true";
    pick.setAttribute("aria-label", L.t("Choose") + " " + name.textContent);
    li.append(top, el("p", L.text(route.descKey), "description"),
      el("p", L.text(route.unlockChapterKey), "teaser"), pick);
    list.append(li);
  }
}
// Save locally. The receipt contains no account identifiers or remote links.
function saveCard(title, heading, lines, codeLabel = "03") {
  const canvas = el("canvas");
  canvas.width = 1080;
  canvas.height = 1320;
  const ctx = canvas.getContext("2d");
  const bg = ctx.createLinearGradient(0, 0, 800, 1320);
  bg.addColorStop(0, "#20395a");
  bg.addColorStop(1, "#121520");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d2ae69";
  ctx.lineWidth = 2;
  ctx.strokeRect(40,40,1000,1240);
  ctx.textAlign = "center";
  function line(text, y, size, color = "#fff1d4") {
    ctx.fillStyle = color;
    ctx.font = size + "px Georgia, serif";
    ctx.fillText(text, 540, y, 892);
  }
  line("WHAT IF?    /    " + codeLabel,160,34,"#f3c67a");
  line(title,260,44);
  line("✦",386,52,"#f3c67a");
  line(heading,505,64,"#f3c67a");
  lines.forEach((value,i) => line(value,604+i*79,36));
  line("UNFOLDIA   LAB",1200,24,"#f3c67a");
  canvas.toBlob(blob => {
    if (!blob) return;
    const a = el("a");
    a.href = URL.createObjectURL(blob);
    a.download = "what-if-" + String(codeLabel).toLowerCase() + ".png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  });
}

function recordedChoice(L, graph, d) {
  const choice = d && s03Lookup(graph).nodes.get(d.nodeId)?.node.choices.find(c => c.id === d.choiceId);
  if (!choice) return "";
  const key = choice.briefKey || choice.labelKey;
  return key ? L.text(key) : "";
}

function decisionLog(L, graph, run) {
  const ledger = el("details", null, "s03-ledger");
  const coins = run.decisions.reduce((sum,d) => sum + d.coin, 0);
  ledger.append(el("summary", L.t("Choices made", { n:run.decisions.length }) +
    " · " + L.t("Coins spent", {n:coins})));
  const lines = el("ol");
  if (graph.storyId === "story03") {
    for (const n of [1, 4, 5, 7, 8]) {
      const scene = s03Lookup(graph).chapters.get(n);
      const game = scene?.scenes.flatMap(s => s.nodes).find(node => node.gameplay)?.gameplay;
      if (!game) continue;
      const result = run.gameplay[game.id];
      const premium = run.decisions.find(d => d.chapter === n && d.coin);
      const choice = premium && s03Lookup(graph).nodes.get(premium.nodeId)?.node.choices.find(c => c.id === premium.choiceId);
      const items = game.items || game.tactics || [];
      const labels = items.filter(i => result?.picks.includes(i.id)).map(i => L.text(i.labelKey));
      if (choice) labels.push(L.text(choice.labelKey) + " · " + L.t("{n} coins", {n:premium.coin}));
      if (!labels.length && result?.result === "timeout") labels.push(L.text("ui.timeout"));
      const row = el("li");
      row.append(el("b", L.t("Chapter", {n})), el("span", labels.join(" · ")));
      lines.append(row);
    }
    for (const d of run.decisions.filter(d => d.chapter > 22 &&
        (d.coin || [23,37,40,41,42,43,44,45].includes(d.chapter)))) {
      const label = recordedChoice(L,graph,d);
      if (!label) continue;
      const row = el("li");
      row.append(el("b", L.t("Chapter", {n:d.chapter})),
        el("span",label + (d.coin ? " · " + L.t("{n} coins", {n:d.coin}) : "")));
      lines.append(row);
    }
  }
  const bondLeads = graph.storyId === "story03"
    ? ["xiao_jingxuan", "huo_xiao"]
    : (graph.cast || []).filter(c => !c.secondary).slice(0, 2).map(c => c.id);
  if (graph.storyId !== "story03") {
    for (const d of run.decisions.filter(x => x.coin || x.chapter >= Math.max(1, (graph.totalChapters || 40) - 4)).slice(-6)) {
      const label = recordedChoice(L, graph, d);
      if (!label) continue;
      const row = el("li");
      row.append(el("b", L.t("Chapter", { n: d.chapter })),
        el("span", label + (d.coin ? " · " + L.t("{n} coins", { n: d.coin }) : "")));
      lines.append(row);
    }
  }
  for (const id of bondLeads) {
    if (!run.relationships[id]) continue;
    const row = el("li");
    row.append(el("b", L.name(id, graph)), el("span", ["Affection","Trust"]
      .map(axis => L.t(axis) + " " + (run.relationships[id][axis] ?? 0)).join(" · ")));
    lines.append(row);
  }
  ledger.append(lines, el("p", L.text("receipt.reflection")));
  return ledger;
}

export function finale(box, { L, graph, run, art, thumbFor, portrait, gallery, restart, exit, unlocked, endings, crossroads, crossroadsChapter }) {
  const t = L.t, route = graph.routeSplits?.ch22?.find?.(r => r.routeId === run.routeLock);
  const score = id => {
    const rel = run.relationships[id] || {};
    return (rel.Affection || 0) + (rel.Trust || 0);
  };
  const best = graph.cast?.length ? graph.cast.reduce((a, b) => score(a.id) >= score(b.id) ? a : b) : { id: "mc" };
  box.classList.add("s03-finale");
  box.dataset.route = run.routeLock || "";
  const ending = graph.endingRoutes?.find(e => e.id === run.flags.ENDING);
  if (ending) {
    box.dataset.ending = String(ending.id);
    const wax = art("PROP_S03_22");
    if (wax) {
      const seal = image(wax, "");
      seal.className = "receipt-seal";
      seal.onerror = () => seal.remove();
      box.append(seal);
    }
    const totalEndings = graph.endingRoutes?.length || 6;
    const endingCountText = totalEndings === 6
      ? t("Ending count", { n: endings.length })
      : t("Ending count {m}", { n: endings.length, m: totalEndings });
    box.append(el("small", t("Receipt") + " · " + endingCountText),
      el("h2", L.text(ending.titleKey), "route"), el("p", L.text(ending.badgeKey), "badge"));
  } else {
    box.append(el("small", t("First half")), el("h2", route ? L.text(route.titleKey) : t("The end"), "route"));
    if (route) box.append(el("p", L.text(route.unlockChapterKey), "teaser"));
  }
  const stats = el("dl"), bond = el("div", null, "best-bond");
  const statKeys = (graph.primaryStats || ["Court_Power", "Truth_Progress"]).slice(0, 2);
  const totalCgs = graph.cgIds?.length || CG_IDS.length;
  const isW2Story = Boolean(graph.storyId && graph.storyId !== "story03");
  const galleryUnlockedCount = isW2Story && Array.isArray(graph.cgIds) && graph.cgIds.length > 0
    ? new Set((unlocked || []).filter((id) => graph.cgIds.includes(id))).size
    : unlocked.length;
  const statEntries = [
    ...statKeys.map(k => [L.statLabel ? L.statLabel(k) : (graph.statLabels?.[k] || t(k)), run.stats?.[k] ?? 0, true]),
    [t("Gallery"), galleryUnlockedCount + " / " + totalCgs, true],
  ];
  for (const [labelText, value] of statEntries) {
    const stat = el("div");
    stat.append(el("dt", labelText), el("dd", String(value)));
    stats.append(stat);
  }
  const src = (isW2Story && thumbFor?.(best.id)) || art(best.id + "_warm");
  if (src) bond.append(image(src, ""));
  bond.append(el("small", t("Highest bond")), el("strong", L.name(best.id, graph)));
  const actions = el("div", null, "actions");
  actions.append(button(t("Gallery"), gallery, "s03-btn gallery"), button(t("Play again"), restart, "s03-btn primary restart"),
    button(t("Exit"), exit, "s03-btn ghost exit"));
  box.append(stats, bond);
  if (ending) {
    let trait;
    if (!isW2Story) {
      trait = ending.id === 4 ? "Ambition" : ending.id === 3 ? "Authority" :
        score(best.id) >= 165 ? "Devotion" : "Intellect";
    } else if (graph.receiptTraits && (graph.receiptTraits[String(ending.id)] || graph.receiptTraits.default)) {
      trait = graph.receiptTraits[String(ending.id)] || graph.receiptTraits.default;
    } else if (![1, 2, 10].includes(Number(graph.w2Tab || 1))) {
      trait = ending.id === 3 ? "Independence" : ending.id === 4 ? "Serenity" : ending.id === 5 ? "Wistful" :
        score(best.id) >= 18 ? "Sincerity" : "Nostalgia";
    } else {
      trait = ending.id === 4 ? "Ambition" : ending.id === 3 ? "Authority" :
        score(best.id) >= 18 ? "Devotion" : "Intellect";
    }
    const mc = L.vars.name + " · " + t(trait);
    const lead = el("div", null, "receipt-lead");
    if (portrait) {
      const player = image(portrait, "");
      player.onerror = () => player.remove();
      lead.append(player);
    }
    lead.append(el("small", t(trait)), el("strong", L.vars.name));
    const cast = el("div", null, "receipt-cast");
    cast.append(lead, bond);
    const lastCh = graph.totalChapters || 45;
    const last = run.decisions.findLast(d => d.chapter === lastCh) || run.decisions.at(-1);
    const answer = recordedChoice(L,graph,last);
    const summary = [mc, ...[...stats.children].map(row => row.firstChild.textContent + "   " + row.lastChild.textContent),
      t("Highest bond") + " · " + L.name(best.id, graph), t("Choices made", { n:run.decisions.length })];
    const memory = el("div", null, "receipt-memory");
    if (answer && last) {
      const line = t("Chapter",{n:last.chapter}) + " · " + answer;
      memory.append(el("p", line));
      summary.push(line);
    }
    box.append(cast, memory, decisionLog(L, graph, run));
    actions.prepend(button(t("Save receipt"), () => saveCard(t("Receipt"), L.text(ending.titleKey), summary, graph.code || "03"), "s03-btn download"));
    if (crossroads) {
      const crLabel = (!crossroadsChapter || crossroadsChapter === 41)
        ? t("Crossroads")
        : t("Crossroads {n}", { n: crossroadsChapter });
      actions.prepend(button(crLabel, crossroads, "s03-btn primary crossroads"));
    }
  }
  box.append(actions);
}
