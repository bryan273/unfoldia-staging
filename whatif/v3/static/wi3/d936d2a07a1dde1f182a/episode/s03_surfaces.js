// Story-only overlays and route presentation. Native dialogs keep keyboard
// focus inside the topmost surface and return it when Escape closes it.
import { el, button } from "./modals/base.js";
import { s03Affinity, s03History, s03Lookup, s03Route } from "./s03_engine.js";
import { CG_IDS } from "./modals/cg_gallery.js";
import { sound } from "./audio.js";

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
export function palaceMap(root, L, art, current) {
  const id = "MAP_S03_01";
  const d = sheet(root, L, "s03-palace", L.text(id + ".name"));
  const view = button("", () => zoomArt(root, L, art, id), "palace-art");
  view.dataset.mapId = id;
  view.append(image(art(id), L.t("Zoom")));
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
  for (const { nodeId, chapter } of s03History(run)) {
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
    const who = choice ? L.t("Your path") : gp ? L.text(gp.titleKey) : speakerName(node) || L.t("Narration");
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
export function finale(box, { L, graph, run, art, gallery, restart, exit, unlocked }) {
  const t = L.t, route = graph.routeSplits?.ch22?.find?.(r => r.routeId === run.routeLock);
  const score = id => {
    const rel = run.relationships[id];
    return rel.Affection + rel.Trust;
  };
  const best = graph.cast.reduce((a, b) => score(a.id) >= score(b.id) ? a : b);
  box.classList.add("s03-finale");
  box.dataset.route = run.routeLock;
  box.append(el("small", t("First half")), el("h2", route ? L.text(route.titleKey) : t("The end"), "route"));
  if (route) box.append(el("p", L.text(route.unlockChapterKey), "teaser"));
  const stats = el("dl"), bond = el("div", null, "best-bond");
  for (const [key, value] of [["Court_Power", run.stats.Court_Power], ["Truth_Progress", run.stats.Truth_Progress],
    ["Gallery", unlocked.length + " / " + CG_IDS.length]]) {
    const stat = el("div");
    stat.append(el("dt", t(key)), el("dd", String(value)));
    stats.append(stat);
  }
  const src = art(best.id + "_warm");
  if (src) bond.append(image(src, ""));
  bond.append(el("small", t("Highest bond")), el("strong", L.name(best.id, graph)));
  const actions = el("div", null, "actions");
  actions.append(button(t("Gallery"), gallery, "s03-btn gallery"), button(t("Play again"), restart, "s03-btn primary restart"),
    button(t("Exit"), exit, "s03-btn ghost exit"));
  box.append(stats, bond, actions);
}
