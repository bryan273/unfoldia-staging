import { el, btn, sheet } from "./ui.js";
import { decode } from "./media.js";
const names = ["Classic", "Evening", "Gilded", "Constellation"];
export function boutique(root, r, scene, data, media, t, send) {
  const d = sheet(root, t("Wardrobe"), t, "boutique"),
    looks = el("div", null, "looks"),
    rack = el("section", null, "rack"),
    group = el("div"),
    out = el("output"),
    confirm = el("section", null, "confirm");
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-label", "Looks");
  confirm.hidden = true;
  const options = scene.wardrobeOptions,
    price = (x) => data.pricing?.prices[x.id] ?? x.cost;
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
    decode(
      media,
      "samples.sample_gala.wardrobe." + r.portraitId + "." + sku,
      label,
    )
      .then(({ img }) => {
        f.prepend(img);
        if (f === looks.lastChild) {
          ready = true;
          act.disabled = false;
        }
      })
      .catch(() => (caption.textContent = "Preview unavailable"));
    return f;
  }
  function select(i) {
    picked = options[i];
    ready = false;
    act.disabled = true;
    looks.replaceChildren(
      photo(r.outfit, "Wearing"),
      photo(picked.id, "Preview"),
    );
    Array.from(group.children).forEach((b, j) => {
      b.setAttribute("aria-checked", j === i);
      b.tabIndex = j === i ? 0 : -1;
    });
    const wear = !picked.cost || data.owned.includes(picked.id);
    act.textContent = wear ? t("Wear") : "Review purchase";
    act.hidden = !wear && (!data.pricing || data.balance < price(picked));
    out.textContent = !data.pricing
      ? "Classic is free. Paid looks need a verified service."
      : "Sample balance · " +
        data.balance +
        (act.hidden ? " · Short by " + (price(picked) - data.balance) : "");
  }
  async function submit(paid) {
    if (!ready || busy) return;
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
          ? "Price changed. Reopen to review."
          : "Not confirmed. Reopen to check your balance.";
      return;
    }
    if (!paid) {
      d.close();
      return;
    }
    confirm.replaceChildren(
      el("h3", "Receipt · " + names[options.indexOf(picked)]),
      el("p", result.receiptId),
      el(
        "p",
        data.balance +
          " → " +
          result.balance +
          " Coins · " +
          data.pricing.version,
      ),
      btn("Done", () => d.close(), "action"),
    );
  }
  function cancel() {
    confirm.hidden = true;
    rack.hidden = false;
    act.focus();
  }
  function review() {
    if (!picked.cost || data.owned.includes(picked.id)) return submit(false);
    rack.hidden = true;
    confirm.hidden = false;
    const back = btn(t("Cancel"), cancel);
    confirm.replaceChildren(
      el(
        "h3",
        names[options.indexOf(picked)] + " · " + price(picked) + " Coins",
      ),
      el("p", picked.id + " · " + data.pricing.version),
      el("p", data.balance + " → " + (data.balance - price(picked)) + " Coins"),
      el("p", "Cosmetic only. Your choices and ending stay the same."),
      back,
      btn("Confirm purchase", () => submit(true), "action"),
    );
    back.focus();
  }
  options.forEach((x, i) => {
    const b = btn(
      names[i] + " · " + price(x) + (price(x) <= 1 ? " Coin" : " Coins"),
      () => select(i),
    );
    b.setAttribute("role", "radio");
    b.onkeydown = (e) => {
      if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        const j = (i + (/Right|Down/.test(e.key) ? 1 : 3)) % 4;
        select(j);
        group.children[j].focus();
      }
    };
    group.append(b);
  });
  select(options.findIndex((x) => x.id === r.outfit));
}
