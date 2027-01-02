// TimedHotspotModal: a close-up scene with glowing hotspot zones and an
// Imperial Vermilion countdown (Ch.1 10s, Ch.9 6s, Ch.18 5s). When the bar
// runs out the authored timeoutFallback applies, deterministically.
import { el, button, pct, art, openModal } from "./base.js";
import { sound } from "../audio.js";

export const DEFAULT_SECONDS = { 1: 10, 9: 6, 18: 5 };
// QA hook: tests may shorten wall-clock time without changing the contract.
const scale = () =>
  typeof window !== "undefined" && window.__s03TimeScale > 0 ? window.__s03TimeScale : 1;

export function TimedHotspotModal(root, { gameplay: gp, chapter, L, image }) {
  const seconds = gp.timerSec || DEFAULT_SECONDS[chapter] || 10;
  return openModal(root, { kind: "timed-hotspot", label: L.text(gp.titleKey) }, (d, done, onClose) => {
    d.dataset.sunroomMg = "v3";
    const title = el("h2"),
      prompt = el("p", null, "prompt"),
      scene = art(image, ""),
      zones = el("div", null, "zones"),
      bar = el("div", null, "countdown"),
      fill = el("span", null, "bar"),
      clock = el("output", null, "clock");
    bar.setAttribute("role", "timer");
    bar.append(fill);
    d.dataset.seconds = String(seconds);
    scene.append(zones);
    let picked;
    let urgentHeartbeatFired = false;
    const result = el("p", null, "discovery");
    const proceed = button("", () => {
      sound.tactile?.("waxSealCommit");
      done({ picks: [picked.id] });
    }, "s03-btn primary");
    result.hidden = proceed.hidden = true;
    function reveal(item) {
      sound.tactile?.("fateBranchChime");
      if (!gp.selectionMode) return done({ picks: [item.id] });
      cancelAnimationFrame(raf);
      picked = item;
      for (const [btn, candidate] of spots) {
        btn.disabled = true;
        btn.setAttribute("aria-pressed", String(item === candidate));
      }
      bar.hidden = clock.hidden = true;
      result.hidden = proceed.hidden = false;
      paint(current);
      proceed.focus({ preventScroll: true });
    }
    const spots = (gp.items || []).map((item, i) => {
      const b = button("", () => reveal(item), "hotspot");
      b.dataset.item = item.id;
      b.style.left = pct(item.x, 20 + i * 25);
      b.style.top = pct(item.y, 50);
      b.append(el("span", null, "ring"), el("span", null, "label"));
      zones.append(b);
      return [b, item];
    });
    d.append(title, prompt, bar, clock, scene, result, proceed);
    const total = seconds * 1000 * scale();
    let left = total,
      last = performance.now(),
      raf;
    function tick(now) {
      if (!document.hidden) left -= now - last;
      last = now;
      const ratio = Math.max(0, left / total);
      fill.style.transform = "scaleX(" + ratio + ")";
      const urgent = ratio < 0.34;
      d.dataset.urgent = String(urgent);
      if (urgent && !urgentHeartbeatFired) {
        urgentHeartbeatFired = true;
        sound.tactile?.("heartbeatTension");
      }
      clock.textContent = Math.ceil((ratio * total) / 1000 / scale()) + "s";
      bar.setAttribute("aria-valuenow", String(Math.ceil(ratio * seconds)));
      if (left <= 0) return done({ timeout: true });
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    onClose(() => cancelAnimationFrame(raf));
    let current = L;
    function paint(L) {
      current = L;
      if (picked) {
        result.textContent = L.text(picked.detailKey);
        proceed.textContent = L.t("Continue");
      }
      title.textContent = L.text(gp.titleKey);
      prompt.textContent = gp.promptKey ? L.text(gp.promptKey) : L.t("Choose quickly");
      bar.setAttribute("aria-label", L.t("Time left"));
      d.setAttribute("aria-label", title.textContent);
      for (const [b, item] of spots) {
        const name = L.text(item.labelKey);
        b.lastChild.textContent = name;
        b.setAttribute("aria-label", name);
      }
    }
    paint(L);
    return { paint };
  });
}
