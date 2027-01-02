// Lane G: 1080x1920 "Play With Friends" Dilemma & Spoiler-Gated Fate Receipt.
// Sunroom After Hours visual identity with CORS-safe R2 image loading and offline art fallback.

import { trackWi3Event } from "../shell/telemetry.js";
import { buildChallengeUrl } from "./recipient_flow.js";

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;
export const SAFE_MARGIN = 80;
export const INNER_WIDTH = CARD_WIDTH - SAFE_MARGIN * 2; // 920
export const ART_WIDTH = INNER_WIDTH; // 920
export const ART_HEIGHT = 518; // 16:9

let receiptCssInjected = false;
export function ensureReceiptCss() {
  if (typeof document === "undefined" || !document.head) return;
  const href = new URL("./receipt.css", import.meta.url).href;
  if (receiptCssInjected || document.querySelector(`link[data-wi3-receipt-css], link[href="${href}"]`)) {
    receiptCssInjected = true;
    return;
  }
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.wi3ReceiptCss = "1";
  document.head.appendChild(link);
  receiptCssInjected = true;
}

export const SUNROOM_PALETTE = Object.freeze({
  zhihuBlue: "#1772F6",
  cobaltBlue: "#2878E8",
  persimmon: "#E98770",
  roseMauve: "#D9A6B8",
  softOchre: "#D9B96F",
  sageMist: "#A6B8B0",
  sunroom: "#F3E9DC",
  afterglow: "#E9DDE4",
  inkPlum: "#303342",
  inkMuted: "#5B5F72",
  cloudIvory: "#F8F4EE",
  nightSlate: "#182230",
});

export const SIGNATURE_OMBRES = Object.freeze({
  cobalt: ["#1772F6", "#6C91E8", "#D9A6B8"],
  golden: ["#E98770", "#E8B28B", "#E9D4A5"],
  afterHours: ["#7775B9", "#A58BBE", "#D9A6B8"],
  worldTransition: ["#A6B8B0", "#7BA9BD", "#2878E8"],
});

const COPY = {
  en: {
    brand: "WHAT IF? · UNFOLDIA LAB",
    eyebrowW2: "INTERACTIVE COMIC DILEMMA",
    eyebrowW1: "TIME MACHINE LIFE DECISION",
    dilemmaCta: "Which path would you choose?",
    outcomeBadge: "MY CHOSEN PATH · SPOILER RECEIPT",
    outcomePriceLabel: "THE PRICE & OUTCOME",
    optionBadgePrefix: "OPTION",
    modalTitle: "Play With Friends",
    modalSubtitle: "Share this dilemma without spoiling your path, or opt in to reveal your receipt.",
    spoilerToggleLabel: "Include my outcome & price receipt (contains spoilers)",
    spoilerOffNote: "Spoiler-free dilemma card active. Your friend decides first.",
    spoilerOnNote: "Spoiler receipt active. Shows your chosen path and outcome.",
    btnShare: "Share Card",
    btnDownload: "Download 1080x1920 PNG",
    btnCopyLink: "Copy Play-With-Friends Link",
    copiedStatus: "Copied!",
    copyFailedStatus: "Copy unavailable - use the link below.",
    privateLinkDisabled: "Private custom scenario: share the dilemma card image instead of a public link.",
    closeLabel: "Close",
    artBadgeW2: "DREAMLIFE CHAPTER FRAME",
    artBadgeW1: "TIME MACHINE CROSSROADS",
  },
  vi: {
    brand: "WHAT IF? · UNFOLDIA LAB",
    eyebrowW2: "TÌNH HUỐNG TRUYỆN TƯƠNG TÁC",
    eyebrowW1: "QUYẾT ĐỊNH CỖ MÁY THỜI GIAN",
    dilemmaCta: "Bạn sẽ chọn con đường nào?",
    outcomeBadge: "LỰA CHỌN CỦA TÔI · HÓA ĐƠN KẾT CỤC",
    outcomePriceLabel: "CÁI GIÁ & KẾT CỤC",
    optionBadgePrefix: "LỰA CHỌN",
    modalTitle: "Chơi cùng bạn bè",
    modalSubtitle: "Gửi thẻ tình huống chưa tiết lộ kết cục, hoặc bật tùy chọn để chia sẻ lựa chọn của bạn.",
    spoilerToggleLabel: "Kèm kết cục và cái giá của tôi (có tiết lộ nội dung)",
    spoilerOffNote: "Đang ở chế độ không spoiler. Bạn của bạn sẽ tự chọn trước.",
    spoilerOnNote: "Đang hiển thị hóa đơn kết cục và lựa chọn của bạn.",
    btnShare: "Chia sẻ thẻ",
    btnDownload: "Tải ảnh PNG 1080x1920",
    btnCopyLink: "Sao chép link chơi cùng bạn",
    copiedStatus: "Đã sao chép!",
    copyFailedStatus: "Không thể sao chép tự động.",
    privateLinkDisabled: "Kịch bản tự tạo riêng tư: hãy chia sẻ ảnh thẻ thay vì link công khai.",
    closeLabel: "Đóng",
    artBadgeW2: "KHUNG HÌNH CHƯƠNG TRUYỆN",
    artBadgeW1: "NGÃ RẼ THỜI GIAN",
  },
  id: {
    brand: "WHAT IF? · UNFOLDIA LAB",
    eyebrowW2: "DILEMA KOMIK INTERAKTIF",
    eyebrowW1: "KEPUTUSAN MESIN WAKTU",
    dilemmaCta: "Kamu pilih jalan yang mana?",
    outcomeBadge: "JALAN PILIHANKU · RESI TAKDIR",
    outcomePriceLabel: "HARGA & HASIL",
    optionBadgePrefix: "PILIHAN",
    modalTitle: "Main Bareng Teman",
    modalSubtitle: "Bagikan dilema tanpa spoiler dulu, atau aktifkan resi hasil jika ingin membukanya.",
    spoilerToggleLabel: "Sertakan hasil & harga pilihanku (mengandung spoiler)",
    spoilerOffNote: "Kartu bebas spoiler aktif. Temanmu memilih dulu.",
    spoilerOnNote: "Resi spoiler aktif. Menampilkan pilihan dan hasilmu.",
    btnShare: "Bagikan Kartu",
    btnDownload: "Unduh PNG 1080x1920",
    btnCopyLink: "Salin Tautan Main Bareng",
    copiedStatus: "Tersalin!",
    copyFailedStatus: "Salin otomatis tidak tersedia.",
    privateLinkDisabled: "Skenario kustom privat: bagikan gambar kartu dilema alih-alih tautan publik.",
    closeLabel: "Tutup",
    artBadgeW2: "BINGKAI BAB DREAMLIFE",
    artBadgeW1: "PERSIMPANGAN MESIN WAKTU",
  },
  zh: {
    brand: "WHAT IF? · UNFOLDIA LAB",
    eyebrowW2: "互动漫画抉择",
    eyebrowW1: "时光机人生抉择",
    dilemmaCta: "换作是你，你会怎么选？",
    outcomeBadge: "我的选择 · 命运回执（含剧透）",
    outcomePriceLabel: "代价与结果",
    optionBadgePrefix: "选项",
    modalTitle: "和朋友一起玩",
    modalSubtitle: "默认分享无剧透抉择卡，让朋友先选；如需展示结果请手动开启剧透开关。",
    spoilerToggleLabel: "附带我的结果与代价回执（包含剧透）",
    spoilerOffNote: "当前为无剧透抉择卡，朋友将先做出自己的选择。",
    spoilerOnNote: "当前为剧透回执，将展示你的选择与结果。",
    btnShare: "分享卡片",
    btnDownload: "下载 1080x1920 PNG",
    btnCopyLink: "复制好友挑战链接",
    copiedStatus: "已复制！",
    copyFailedStatus: "无法自动复制。",
    privateLinkDisabled: "私人自定义剧本：请直接分享图片卡片而非公开链接。",
    closeLabel: "关闭",
    artBadgeW2: "漫剧章节画面",
    artBadgeW1: "人生岔路口",
  },
};

function normLang(lang) {
  const s = String(lang || "en").toLowerCase().slice(0, 2);
  return COPY[s] ? s : "en";
}

function getCopy(lang) {
  return COPY[normLang(lang)];
}

function cleanCardText(text, maxLen = 220) {
  if (typeof text !== "string") return "";
  const cleaned = text
    .replace(/\u2014/g, " - ")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, Math.max(1, maxLen - 3)).trim()}...`;
}

export function parseArtSource(artUrl) {
  if (typeof artUrl !== "string" || !artUrl.trim()) {
    return { src: "", quadrant: null };
  }
  const trimmed = artUrl.trim();
  const match = trimmed.match(/^(.*)#q([0-3])$/i);
  if (match) {
    return { src: match[1], quadrant: Number(match[2]) };
  }
  return { src: trimmed, quadrant: null };
}

function loadShareImage(url, timeoutMs = 3500) {
  return new Promise((resolve) => {
    if (!url || typeof Image === "undefined") {
      resolve(null);
      return;
    }
    let settled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      resolve(result);
    };

    const timer = setTimeout(() => finish(null), Math.max(100, Number(timeoutMs) || 3500));
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        finish(img);
      } else {
        finish(null);
      }
    };
    img.onerror = () => finish(null);

    try {
      img.src = url;
    } catch {
      finish(null);
    }
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(ctx, text, maxWidth, maxLines) {
  const raw = cleanCardText(text, 400);
  if (!raw) return [];
  const hasSpaces = /\s/.test(raw);
  const tokens = hasSpaces ? raw.split(/\s+/) : Array.from(raw);
  const lines = [];
  let current = "";

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const candidate = current ? (hasSpaces ? `${current} ${token}` : `${current}${token}`) : token;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else if (!current) {
      // Single long word: slice characters to fit
      let chunk = "";
      for (const ch of Array.from(token)) {
        if (ctx.measureText(chunk + ch).width > maxWidth && chunk) break;
        chunk += ch;
      }
      lines.push(chunk);
      current = token.slice(chunk.length);
    } else {
      lines.push(current);
      current = token;
    }
    if (lines.length >= maxLines) {
      break;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  // Ellipsize last line if overflowed
  if (lines.length === maxLines) {
    const joined = hasSpaces ? lines.join(" ") : lines.join("");
    if (joined.length < raw.length) {
      let last = lines[maxLines - 1];
      while (last.length > 1 && ctx.measureText(`${last}...`).width > maxWidth) {
        last = last.slice(0, -1).trimEnd();
      }
      lines[maxLines - 1] = `${last}...`;
    }
  }

  return lines;
}

function drawEditorialFallbackPlate(ctx, rect, spec, copy) {
  const { x, y, w, h } = rect;
  const pal = spec.palette || {};
  const primary = pal.primary || (spec.mode === "w1" ? SUNROOM_PALETTE.cobaltBlue : SUNROOM_PALETTE.persimmon);
  const accent = pal.accent || SUNROOM_PALETTE.softOchre;
  const deep = pal.deep || SUNROOM_PALETTE.inkPlum;

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 28);
  ctx.clip();

  // Warm atmospheric sunroom backdrop
  const bgGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  bgGrad.addColorStop(0, deep);
  bgGrad.addColorStop(0.55, primary);
  bgGrad.addColorStop(1, accent);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(x, y, w, h);

  // Subtle architectural sunroom arches
  ctx.strokeStyle = "rgba(248, 244, 238, 0.22)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    const rx = x + w * 0.78;
    const ry = y + h * 0.56;
    ctx.beginPath();
    ctx.arc(rx, ry, 110 + i * 74, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Sunlit horizon glow
  const glow = ctx.createRadialGradient(x + w * 0.8, y + h * 0.28, 12, x + w * 0.8, y + h * 0.28, 340);
  glow.addColorStop(0, "rgba(248, 244, 238, 0.42)");
  glow.addColorStop(1, "rgba(248, 244, 238, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);

  // Subtle bottom readability scrim
  const scrim = ctx.createLinearGradient(x, y + h * 0.35, x, y + h);
  scrim.addColorStop(0, "rgba(24, 34, 48, 0.08)");
  scrim.addColorStop(1, "rgba(24, 34, 48, 0.72)");
  ctx.fillStyle = scrim;
  ctx.fillRect(x, y, w, h);

  // Chapter or mode emblem pill
  const emblemText = cleanCardText(
    spec.chapterLabel || (spec.chapter ? `CH. ${spec.chapter}` : (spec.mode === "w1" ? copy.artBadgeW1 : copy.artBadgeW2)),
    36
  ).toUpperCase();

  ctx.font = '700 22px "IBM Plex Mono", ui-monospace, monospace';
  const pillW = Math.min(w - 80, ctx.measureText(emblemText).width + 44);
  drawRoundedRect(ctx, x + 40, y + 36, pillW, 44, 22);
  ctx.fillStyle = "rgba(248, 244, 238, 0.2)";
  ctx.fill();
  ctx.strokeStyle = "rgba(248, 244, 238, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = SUNROOM_PALETTE.cloudIvory;
  ctx.textBaseline = "middle";
  ctx.fillText(emblemText, x + 62, y + 58);

  // Editorial pull quote inside the plate
  const pullQuote = cleanCardText(spec.pullQuote || spec.prompt || spec.title || "Every Choice Has a Price.", 110);
  ctx.font = '700 38px "Space Grotesk", "Be Vietnam Pro", "PingFang SC", sans-serif';
  ctx.fillStyle = SUNROOM_PALETTE.cloudIvory;
  ctx.textBaseline = "top";
  const quoteLines = wrapTextLines(ctx, `"${pullQuote}"`, w - 88, 3);
  let qy = y + h - 46 - quoteLines.length * 50;
  for (const line of quoteLines) {
    ctx.fillText(line, x + 44, qy);
    qy += 50;
  }

  ctx.restore();
}

function drawArtImage(ctx, rect, img, quadrant) {
  const { x, y, w, h } = rect;
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  if (!nw || !nh) return false;

  let sx = 0;
  let sy = 0;
  let sw = nw;
  let sh = nh;

  if (quadrant !== null && quadrant >= 0 && quadrant <= 3) {
    sw = nw / 2;
    sh = nh / 2;
    sx = (quadrant % 2) * sw;
    sy = Math.floor(quadrant / 2) * sh;
  }

  // Cover-crop source rect to 16:9 target rect
  const srcRatio = sw / sh;
  const dstRatio = w / h;
  if (srcRatio > dstRatio) {
    const newSw = sh * dstRatio;
    sx += (sw - newSw) / 2;
    sw = newSw;
  } else if (srcRatio < dstRatio) {
    const newSh = sw / dstRatio;
    sy += (sh - newSh) / 2;
    sh = newSh;
  }

  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 28);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);

  // Subtle editorial border sheen
  ctx.strokeStyle = "rgba(48, 51, 66, 0.14)";
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, x + 1, y + 1, w - 2, h - 2, 27);
  ctx.stroke();
  ctx.restore();
  return true;
}

function pickOmbreColors(spec) {
  if (spec.ombre && SIGNATURE_OMBRES[spec.ombre]) {
    return SIGNATURE_OMBRES[spec.ombre];
  }
  return spec.mode === "w1" ? SIGNATURE_OMBRES.cobalt : SIGNATURE_OMBRES.golden;
}

function paintCard(canvas, spec, artImage, quadrant, forceFallback) {
  const ctx = canvas.getContext("2d");
  const lang = normLang(spec.lang);
  const copy = getCopy(lang);
  const variant = spec.variant === "outcome" && spec.outcome ? "outcome" : "dilemma";
  const ombre = pickOmbreColors(spec);

  // 1. Full 1080x1920 Signature Ombre Frame
  const bg = ctx.createLinearGradient(0, 0, CARD_WIDTH, CARD_HEIGHT);
  bg.addColorStop(0, ombre[0]);
  bg.addColorStop(0.52, ombre[1]);
  bg.addColorStop(1, ombre[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Soft sunroom light bloom in top-right
  const bloom = ctx.createRadialGradient(CARD_WIDTH * 0.85, 160, 20, CARD_WIDTH * 0.85, 160, 520);
  bloom.addColorStop(0, "rgba(248, 244, 238, 0.34)");
  bloom.addColorStop(1, "rgba(248, 244, 238, 0)");
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // 2. Main Cloud Ivory Card Surface inside safe frame (36px outer bezel, 80px content safe margin)
  const cardPad = 36;
  drawRoundedRect(ctx, cardPad, cardPad, CARD_WIDTH - cardPad * 2, CARD_HEIGHT - cardPad * 2, 44);
  ctx.fillStyle = SUNROOM_PALETTE.cloudIvory;
  ctx.fill();
  ctx.strokeStyle = "rgba(48, 51, 66, 0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const x = SAFE_MARGIN; // 80px
  const w = INNER_WIDTH; // 920px
  let y = 92;

  // 3. Header: Brand + Mode Eyebrow
  ctx.textBaseline = "top";
  ctx.font = '700 24px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = SUNROOM_PALETTE.cobaltBlue;
  ctx.fillText(copy.brand, x, y);

  const eyebrow = cleanCardText(
    spec.eyebrow || (spec.mode === "w1" ? copy.eyebrowW1 : copy.eyebrowW2),
    42
  ).toUpperCase();
  ctx.font = '700 21px "Space Grotesk", "Inter", sans-serif';
  const ebW = ctx.measureText(eyebrow).width + 32;
  drawRoundedRect(ctx, x + w - ebW, y - 6, ebW, 40, 20);
  ctx.fillStyle = SUNROOM_PALETTE.sunroom;
  ctx.fill();
  ctx.fillStyle = SUNROOM_PALETTE.inkPlum;
  ctx.fillText(eyebrow, x + w - ebW + 16, y + 3);

  y += 58;

  // Thin gradient divider
  const divGrad = ctx.createLinearGradient(x, y, x + w, y);
  divGrad.addColorStop(0, ombre[0]);
  divGrad.addColorStop(1, ombre[2]);
  ctx.fillStyle = divGrad;
  ctx.fillRect(x, y, w, 4);

  y += 28;

  // 4. Short Wrapped Story/Scenario Title
  const titleText = cleanCardText(spec.title || "What If?", 96);
  ctx.font = '800 50px "Space Grotesk", "Be Vietnam Pro", "PingFang SC", sans-serif';
  ctx.fillStyle = SUNROOM_PALETTE.inkPlum;
  const titleLines = wrapTextLines(ctx, titleText, w, 2);
  for (const line of titleLines) {
    ctx.fillText(line, x, y);
    y += 62;
  }

  y += 18;

  // 5. 16:9 Shareable Visual Frame (920 x 518)
  const artRect = { x, y, w: ART_WIDTH, h: ART_HEIGHT };
  let usedFallback = true;
  if (!forceFallback && artImage) {
    usedFallback = !drawArtImage(ctx, artRect, artImage, quadrant);
  }
  if (usedFallback) {
    drawEditorialFallbackPlate(ctx, artRect, spec, copy);
  }

  y += ART_HEIGHT + 34;

  // 6. Dilemma Prompt
  const promptText = cleanCardText(spec.prompt || "", 200);
  ctx.font = '600 32px "Be Vietnam Pro", "Inter", "PingFang SC", sans-serif';
  ctx.fillStyle = SUNROOM_PALETTE.inkPlum;
  const promptLines = wrapTextLines(ctx, promptText, w, 3);
  for (const line of promptLines) {
    ctx.fillText(line, x, y);
    y += 44;
  }

  y += 26;

  // 7. Options (2 to 3 concise option cards, zero spoilers in dilemma variant)
  const rawOptions = Array.isArray(spec.options) ? spec.options.slice(0, 3) : [];
  const options = rawOptions.length >= 2
    ? rawOptions
    : [
        { label: "Path A" },
        { label: "Path B" },
      ];

  const badgeColors = [SUNROOM_PALETTE.persimmon, SUNROOM_PALETTE.cobaltBlue, SUNROOM_PALETTE.softOchre];
  const letters = ["A", "B", "C"];
  const chosenIdx = variant === "outcome" && Number.isInteger(spec.outcome?.chosenIndex)
    ? spec.outcome.chosenIndex
    : -1;
  const optionCardH = options.length === 3 ? 128 : 154;
  const optionGap = 20;

  options.forEach((opt, idx) => {
    const label = cleanCardText(
      typeof opt === "string" ? opt : (opt.brief || opt.label || `${copy.optionBadgePrefix} ${letters[idx]}`),
      115
    );
    const isChosen = variant === "outcome" && idx === chosenIdx;

    drawRoundedRect(ctx, x, y, w, optionCardH, 24);
    ctx.fillStyle = isChosen ? "#FFFDF9" : SUNROOM_PALETTE.sunroom;
    ctx.fill();
    ctx.strokeStyle = isChosen ? badgeColors[idx % badgeColors.length] : "rgba(48, 51, 66, 0.12)";
    ctx.lineWidth = isChosen ? 4 : 2;
    ctx.stroke();

    // Option Letter Badge
    const badgeSize = 54;
    drawRoundedRect(ctx, x + 24, y + (optionCardH - badgeSize) / 2, badgeSize, badgeSize, 16);
    ctx.fillStyle = badgeColors[idx % badgeColors.length];
    ctx.fill();

    ctx.font = '800 28px "Space Grotesk", "Inter", sans-serif';
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(letters[idx] || String(idx + 1), x + 24 + badgeSize / 2, y + optionCardH / 2 + 1);

    // Option text
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = '600 27px "Be Vietnam Pro", "Inter", "PingFang SC", sans-serif';
    ctx.fillStyle = SUNROOM_PALETTE.inkPlum;
    const textX = x + 98;
    const textMaxW = w - 126;
    const lines = wrapTextLines(ctx, label, textMaxW, 2);
    const blockH = lines.length * 36;
    let ty = y + (optionCardH - blockH) / 2;
    for (const ln of lines) {
      ctx.fillText(ln, textX, ty);
      ty += 36;
    }

    y += optionCardH + optionGap;
  });

  // 8. Spoiler-Gated Outcome / Fate Receipt Box (ONLY when variant === "outcome")
  if (variant === "outcome" && spec.outcome) {
    const headline = cleanCardText(
      spec.outcome.endingBadge || spec.outcome.headline || spec.outcome.summary || copy.outcomePriceLabel,
      96
    );
    ctx.font = '700 28px "Space Grotesk", "Be Vietnam Pro", "PingFang SC", sans-serif';
    const hLines = wrapTextLines(ctx, headline, w - 56, 2);
    const boxH = hLines.length > 1 ? 216 : 196;
    const boxY = Math.min(y + 8, CARD_HEIGHT - (196 + boxH));
    drawRoundedRect(ctx, x, boxY, w, boxH, 24);
    ctx.fillStyle = SUNROOM_PALETTE.inkPlum;
    ctx.fill();

    ctx.font = '700 20px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillStyle = SUNROOM_PALETTE.softOchre;
    ctx.textBaseline = "top";
    ctx.fillText(copy.outcomeBadge, x + 28, boxY + 20);

    ctx.font = '700 28px "Space Grotesk", "Be Vietnam Pro", "PingFang SC", sans-serif';
    ctx.fillStyle = SUNROOM_PALETTE.cloudIvory;
    let hy = boxY + 52;
    for (const hLn of hLines) {
      ctx.fillText(hLn, x + 28, hy);
      hy += 34;
    }

    const detailParts = [];
    if (spec.outcome.gain) detailParts.push(`+ ${cleanCardText(spec.outcome.gain, 42)}`);
    if (spec.outcome.cost) detailParts.push(`- ${cleanCardText(spec.outcome.cost, 42)}`);
    if (!detailParts.length && spec.outcome.summary) {
      detailParts.push(cleanCardText(spec.outcome.summary, 96));
    }
    const detailText = detailParts.join("  |  ");
    ctx.font = '500 22px "Be Vietnam Pro", "Inter", "PingFang SC", sans-serif';
    ctx.fillStyle = "#E9DDE4";
    const dLines = wrapTextLines(ctx, detailText, w - 56, 2);
    let dy = hy + 8;
    for (const ln of dLines) {
      ctx.fillText(ln, x + 28, dy);
      dy += 30;
    }
  }

  // 9. Bold Footer CTA Banner
  const footerH = 132;
  const footerY = CARD_HEIGHT - cardPad - 44 - footerH;
  drawRoundedRect(ctx, x, footerY, w, footerH, 28);
  const ctaGrad = ctx.createLinearGradient(x, footerY, x + w, footerY + footerH);
  ctaGrad.addColorStop(0, SUNROOM_PALETTE.cobaltBlue);
  ctaGrad.addColorStop(1, "#1D4FA8");
  ctx.fillStyle = ctaGrad;
  ctx.fill();

  const ctaText = cleanCardText(spec.ctaText || copy.dilemmaCta, 64);
  ctx.font = '800 38px "Space Grotesk", "Be Vietnam Pro", "PingFang SC", sans-serif';
  ctx.fillStyle = "#FFFFFF";
  ctx.textBaseline = "middle";
  ctx.fillText(ctaText, x + 36, footerY + 50);

  ctx.font = '600 21px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = "rgba(248, 244, 238, 0.86)";
  ctx.fillText("unfoldialab.com  ·  Every Choice Has a Price.", x + 36, footerY + 98);

  return { usedArtFallback: usedFallback, variant };
}

function canvasToBlobSafe(canvas) {
  return new Promise((resolve, reject) => {
    try {
      if (typeof canvas.toBlob === "function") {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("canvas_to_blob_empty"));
        }, "image/png");
      } else {
        const dataUrl = canvas.toDataURL("image/png");
        resolve(dataUrlToBlob(dataUrl));
      }
    } catch (err) {
      reject(err);
    }
  });
}

function dataUrlToBlob(dataUrl) {
  const parts = dataUrl.split(",");
  const bin = atob(parts[1] || "");
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new Blob([bytes], { type: "image/png" });
}

export async function renderShareCardCanvas(spec = {}) {
  if (typeof document === "undefined") {
    throw new Error("renderShareCardCanvas requires a browser DOM canvas");
  }
  const canvas = document.createElement("canvas");
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;

  const { src, quadrant } = parseArtSource(spec.artUrl || "");
  const loadedImage = src ? await loadShareImage(src, spec.imageTimeoutMs ?? 3500) : null;

  let { usedArtFallback, variant } = paintCard(canvas, spec, loadedImage, quadrant, !loadedImage);

  let dataUrl = "";
  let blob = null;
  try {
    dataUrl = canvas.toDataURL("image/png");
    blob = await canvasToBlobSafe(canvas);
  } catch {
    // Tainted canvas (SecurityError) or export failure: re-render with Sunroom geometric art plate.
    const cleanCanvas = document.createElement("canvas");
    cleanCanvas.width = CARD_WIDTH;
    cleanCanvas.height = CARD_HEIGHT;
    const retry = paintCard(cleanCanvas, spec, null, null, true);
    usedArtFallback = true;
    variant = retry.variant;
    dataUrl = cleanCanvas.toDataURL("image/png");
    blob = await canvasToBlobSafe(cleanCanvas);
    return {
      canvas: cleanCanvas,
      blob,
      dataUrl,
      usedArtFallback,
      variant,
      dimensions: { width: CARD_WIDTH, height: CARD_HEIGHT },
    };
  }

  return {
    canvas,
    blob,
    dataUrl,
    usedArtFallback,
    variant,
    dimensions: { width: CARD_WIDTH, height: CARD_HEIGHT },
  };
}

export function openPlayWithFriendsModal(host, spec = {}) {
  ensureReceiptCss();
  const mount = host || document.body;
  const lang = normLang(spec.lang);
  const copy = getCopy(lang);
  const hasOutcome = Boolean(spec.outcome && typeof spec.outcome === "object");

  let currentVariant = "dilemma"; // Always spoiler-free by default!
  let lastRender = null;
  let closed = false;

  trackWi3Event("share_open", {
    mode: spec.mode || "w2",
    storyId: spec.storyId,
    caseId: spec.caseId,
    lang,
    source: spec.source || "play_with_friends_modal",
  });

  const challengeUrl = buildChallengeUrl({
    baseUrl: spec.baseUrl || (typeof window !== "undefined" ? `${window.location.origin}${window.location.pathname}` : "https://unfoldialab.com/whatif/v3/"),
    mode: spec.mode || "w2",
    storyId: spec.storyId,
    caseId: spec.caseId,
    chapter: spec.chapter,
    nodeId: spec.nodeId,
    choiceIndex: Number.isInteger(spec.outcome?.chosenIndex) ? spec.outcome.chosenIndex : spec.choiceIndex,
    optionCount: Array.isArray(spec.options) ? spec.options.length : 2,
    lang,
  });

  const overlay = document.createElement("div");
  overlay.className = "wi3-receipt-modal-backdrop";
  overlay.setAttribute("data-wi3-receipt-modal", "true");

  const dialog = document.createElement("div");
  dialog.className = "wi3-receipt-modal";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-label", copy.modalTitle);

  dialog.innerHTML = `
    <div class="wi3-receipt-modal__head">
      <div>
        <p class="wi3-receipt-modal__eyebrow">${copy.brand}</p>
        <h2 class="wi3-receipt-modal__title">${copy.modalTitle}</h2>
        <p class="wi3-receipt-modal__subtitle">${copy.modalSubtitle}</p>
      </div>
      <button type="button" class="wi3-receipt-modal__close" aria-label="${copy.closeLabel}">&times;</button>
    </div>
    <div class="wi3-receipt-modal__body">
      <div class="wi3-receipt-preview-wrap">
        <img class="wi3-receipt-preview-img" alt="${cleanCardText(spec.title || copy.modalTitle, 80)}" />
      </div>
      <div class="wi3-receipt-controls">
        ${hasOutcome ? `
          <div class="wi3-spoiler-box">
            <button
              type="button"
              class="wi3-spoiler-switch"
              role="switch"
              aria-checked="false"
              data-spoiler-toggle="true"
            >
              <span class="wi3-spoiler-switch__track" aria-hidden="true"><span class="wi3-spoiler-switch__thumb"></span></span>
              <span class="wi3-spoiler-switch__label">${copy.spoilerToggleLabel}</span>
            </button>
            <p class="wi3-spoiler-note" data-spoiler-note="true">${copy.spoilerOffNote}</p>
          </div>
        ` : ""}
        <div class="wi3-receipt-actions">
          <button type="button" class="wi3-receipt-btn wi3-receipt-btn--primary" data-action="web-share" hidden>${copy.btnShare}</button>
          <button type="button" class="wi3-receipt-btn wi3-receipt-btn--secondary" data-action="download-png">${copy.btnDownload}</button>
          <button type="button" class="wi3-receipt-btn wi3-receipt-btn--cobalt" data-action="copy-link" ${challengeUrl ? "" : "disabled"}>${copy.btnCopyLink}</button>
        </div>
        ${!challengeUrl ? `<p class="wi3-receipt-private-note">${copy.privateLinkDisabled}</p>` : ""}
        <p class="wi3-receipt-status" role="status" aria-live="polite" data-receipt-status="true"></p>
      </div>
    </div>
  `;

  overlay.appendChild(dialog);
  mount.appendChild(overlay);

  const previewImg = dialog.querySelector(".wi3-receipt-preview-img");
  const closeBtn = dialog.querySelector(".wi3-receipt-modal__close");
  const shareBtn = dialog.querySelector('[data-action="web-share"]');
  const downloadBtn = dialog.querySelector('[data-action="download-png"]');
  const copyBtn = dialog.querySelector('[data-action="copy-link"]');
  const statusEl = dialog.querySelector('[data-receipt-status="true"]');
  const spoilerBtn = dialog.querySelector('[data-spoiler-toggle="true"]');
  const spoilerNote = dialog.querySelector('[data-spoiler-note="true"]');

  function buildPngFile(blob) {
    const slug = (spec.storyId || spec.caseId || "dilemma").replace(/[^a-zA-Z0-9_-]/g, "_");
    const filename = `whatif_${slug}_${currentVariant}_1080x1920.png`;
    if (typeof File === "function") {
      try {
        return new File([blob], filename, { type: "image/png" });
      } catch {
        return null;
      }
    }
    return null;
  }

  async function refreshRender() {
    const rendered = await renderShareCardCanvas({
      ...spec,
      lang,
      variant: currentVariant,
    });
    if (closed) return rendered;
    lastRender = rendered;
    previewImg.src = rendered.dataUrl;
    previewImg.setAttribute("data-variant", rendered.variant);
    previewImg.setAttribute("data-fallback", String(rendered.usedArtFallback));

    const pngFile = buildPngFile(rendered.blob);
    const canNativeShare = Boolean(
      pngFile &&
      typeof navigator !== "undefined" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [pngFile] })
    );
    shareBtn.hidden = !canNativeShare;
    return rendered;
  }

  async function setVariant(nextVariant) {
    if (nextVariant === "outcome" && hasOutcome) {
      currentVariant = "outcome";
    } else {
      currentVariant = "dilemma";
    }
    if (spoilerBtn) {
      spoilerBtn.setAttribute("aria-checked", currentVariant === "outcome" ? "true" : "false");
    }
    if (spoilerNote) {
      spoilerNote.textContent = currentVariant === "outcome" ? copy.spoilerOnNote : copy.spoilerOffNote;
    }
    return refreshRender();
  }

  if (spoilerBtn) {
    spoilerBtn.addEventListener("click", () => {
      const next = currentVariant === "outcome" ? "dilemma" : "outcome";
      setVariant(next);
    });
  }

  shareBtn.addEventListener("click", async () => {
    const rendered = lastRender || (await refreshRender());
    const pngFile = buildPngFile(rendered.blob);
    if (!pngFile || typeof navigator.share !== "function") return;
    try {
      await navigator.share({
        files: [pngFile],
        title: cleanCardText(spec.title || "What If?", 80),
        text: copy.dilemmaCta,
        url: challengeUrl || undefined,
      });
    } catch {
      // User dismissed share sheet; ignore silently.
    }
  });

  downloadBtn.addEventListener("click", async () => {
    const rendered = lastRender || (await refreshRender());
    const slug = (spec.storyId || spec.caseId || "dilemma").replace(/[^a-zA-Z0-9_-]/g, "_");
    const a = document.createElement("a");
    a.href = rendered.dataUrl;
    a.download = `whatif_${slug}_${rendered.variant}_1080x1920.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  });

  copyBtn.addEventListener("click", async () => {
    if (!challengeUrl) return;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(challengeUrl);
      } else {
        const ta = document.createElement("textarea");
        ta.value = challengeUrl;
        ta.setAttribute("readonly", "true");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      statusEl.textContent = copy.copiedStatus;
    } catch {
      statusEl.textContent = copy.copyFailedStatus;
    }
  });

  function onKeyDown(ev) {
    if (ev.key === "Escape") close();
  }

  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener("keydown", onKeyDown);
    overlay.remove();
    if (typeof spec.onClose === "function") spec.onClose();
  }

  closeBtn.addEventListener("click", close);
  overlay.addEventListener("click", (ev) => {
    if (ev.target === overlay) close();
  });
  document.addEventListener("keydown", onKeyDown);

  const initialRenderPromise = refreshRender();

  return {
    el: overlay,
    dialog,
    challengeUrl,
    ready: initialRenderPromise,
    close,
    setVariant,
    getVariant: () => currentVariant,
    getLastRender: () => lastRender,
  };
}
