import { el, btn, sheet } from "./ui.js";
import { decode } from "./media.js";
import { sound } from "./audio.js";
const names = ["Classic", "Evening", "Gilded", "Constellation"];
const KEY = "wi3.look.";
// Wardrobe looks live on the chapter, so the same rack opens from any scene,
// the Pause menu or the Dossier before Chapter 1.
export function wardrobeFor(chapter) {
  for (const s of chapter?.scenes || [])
    if (s.wardrobeOptions?.length) return s.wardrobeOptions;
  return null;
}
// A look picked in the Dossier is worn as soon as the chapter opens.
export function pendingLook(storyId, value) {
  try {
    if (value === undefined) return localStorage.getItem(KEY + storyId);
    if (value) localStorage.setItem(KEY + storyId, value);
    else localStorage.removeItem(KEY + storyId);
  } catch {}
  return null;
}
// Preview and stage use the same stage render, so the look never changes on entry.
async function art(media, portraitId, sku, label) {
  const base = "samples.sample_gala.wardrobe." + portraitId + "." + sku;
  try {
    return (await decode(media, base + "-stage", label)).img;
  } catch {
    return (await decode(media, base, label)).img;
  }
}
/**
 * @param {object} o
 * @param {HTMLElement} o.root dialog host
 * @param {{portraitId:string,outfit:string}} o.r run, or a draft before Chapter 1
 * @param {object[]} o.options wardrobe options for the chapter
 * @param {{owned?:string[],pricing?:object,balance?:number,demo?:boolean}} o.data
 * @param {(action:string,value:object)=>Promise<object>} [o.send] omitted before Chapter 1
 * @param {(sku:string)=>void} [o.onPick] Dossier selection
 */
export function boutique({ root, r, options, data, media, t, send, onPick }) {
  const draft = !send;
  const d = sheet(root, t("Wardrobe"), t, "boutique"),
    looks = el("div", null, "looks"),
    rack = el("section", null, "rack"),
    group = el("div"),
    out = el("output"),
    confirm = el("section", null, "confirm");
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-label", t("Looks"));
  confirm.hidden = true;
  const owned = data.owned || [],
    price = (x) => data.pricing?.prices[x.id] ?? x.cost,
    coins = (n) => n + " " + t(n <= 1 ? "Coin" : "Coins"),
    title = (x) => t(names[options.indexOf(x)] || "Classic");
  let picked,
    busy = false,
    ready = false;
  const act = btn("", review, "action");
  rack.append(group, out, act);
  d.append(looks, rack, confirm);
  function photo(sku, label) {
    const f = el("figure"),
      caption = el("figcaption", label);
    f.append(caption);
    art(media, r.portraitId, sku, label)
      .then((img) => {
        f.prepend(img);
        if (f === looks.lastChild) {
          ready = true;
          act.disabled = false;
        }
      })
      .catch(() => (caption.textContent = t("Preview unavailable")));
    return f;
  }
  function select(i) {
    picked = options[i];
    ready = false;
    act.disabled = true;
    looks.replaceChildren(
      photo(r.outfit, t("Wearing") + " · " + title(options.find((x) => x.id === r.outfit) || options[0])),
      photo(picked.id, t("Preview") + " · " + title(picked)),
    );
    Array.from(group.children).forEach((b, j) => {
      b.setAttribute("aria-checked", j === i);
      b.tabIndex = j === i ? 0 : -1;
    });
    const wear = !picked.cost || owned.includes(picked.id);
    act.textContent = wear ? t("Wear") : t("Review purchase");
    act.hidden =
      !wear && (draft || !data.pricing || data.balance < price(picked));
    out.textContent = draft && !wear
      ? t("Paid looks open from the Pause menu inside the chapter.")
      : !data.pricing
      ? t("Classic is free. Paid looks need a verified service.")
      : (data.demo ? t("Demo coins on this device") : t("Sample balance")) +
        " · " +
        data.balance +
        (act.hidden && !draft
          ? " · " + t("Short by {n}", { n: price(picked) - data.balance })
          : "");
  }
  async function submit(paid) {
    if (!ready || busy) return;
    if (draft) {
      onPick?.(picked.id);
      sound.sfx("ui");
      d.close();
      return;
    }
    busy = true;
    const result = await send(paid ? "confirmPurchase" : "equip", {
      sku: picked.id,
      ...(paid ? { priceVersion: data.pricing.version } : {}),
    });
    busy = false;
    if (!d.open) return;
    if (result.error) {
      confirm.hidden = true;
      rack.hidden = false;
      act.hidden = true;
      out.textContent =
        result.error === "reprice"
          ? t("Price changed. Reopen to review.")
          : t("Not confirmed. Reopen to check your balance.");
      return;
    }
    sound.sfx(paid ? "clue" : "ui");
    if (!paid) {
      d.close();
      return;
    }
    confirm.replaceChildren(
      el("h3", t("Receipt") + " · " + title(picked)),
      el("p", result.receiptId),
      el(
        "p",
        data.balance +
          " → " +
          coins(result.balance) +
          " · " +
          data.pricing.version,
      ),
      btn(t("Done"), () => d.close(), "action"),
    );
  }
  function cancel() {
    confirm.hidden = true;
    rack.hidden = false;
    act.focus();
  }
  function review() {
    if (!picked.cost || owned.includes(picked.id)) return submit(false);
    rack.hidden = true;
    confirm.hidden = false;
    const back = btn(t("Cancel"), cancel);
    confirm.replaceChildren(
      el("h3", title(picked) + " · " + coins(price(picked))),
      el("p", picked.id + " · " + data.pricing.version),
      el("p", data.balance + " → " + coins(data.balance - price(picked))),
      el(
        "p",
        data.demo
          ? t(
              "Paid with demo coins saved on this device. Cosmetic only. Your choices and ending stay the same.",
            )
          : t("Cosmetic only. Your choices and ending stay the same."),
      ),
      back,
      btn(t("Confirm purchase"), () => submit(true), "action"),
    );
    back.focus();
  }
  options.forEach((x, i) => {
    const b = btn(
      title(x) +
        " · " +
        (owned.includes(x.id) && x.cost ? t("Owned") : coins(price(x))),
      () => select(i),
    );
    b.setAttribute("role", "radio");
    b.dataset.sku = x.id;
    b.onkeydown = (e) => {
      if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        const j =
          (i + (/Right|Down/.test(e.key) ? 1 : options.length - 1)) %
          options.length;
        select(j);
        group.children[j].focus();
      }
    };
    group.append(b);
  });
  select(Math.max(0, options.findIndex((x) => x.id === r.outfit)));
  return d;
}
