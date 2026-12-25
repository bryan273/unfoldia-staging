// Player-facing copy (EN / ZH / VI / ID) for the daily chapter allowance and demo coins.
// Never show raw ISO timestamps. Reset time is formatted in the local zone.
const rows = {
  en: {
    title: "Free chapters today",
    left: (n, limit) => n + " of " + limit + " free chapter openings left today.",
    none: "You have used today's free chapter openings.",
    reset: (at) => "Your allowance refreshes " + at + ".",
    unknown: "Your allowance refreshes at local midnight.",
    free: "Resume and replay are always free. Chapters you already opened stay unlocked.",
    count: "Only opening a new chapter uses the allowance.",
    chip: (n) => n + (n === 1 ? " free chapter today" : " free chapters today"),
    start: (n) => "Uses 1 free chapter. " + n + " left today. Resume and replay are free.",
    blocked: "No free chapters left today.",
    blockedFull: (at) =>
      "No free chapters left today. Your allowance refreshes " +
      at +
      ". Stories you already started stay free to resume and replay.",
    coins: (n) => n + " Demo coins",
    coinsNote:
      "Demo coins are saved on this device only. They preview the wardrobe and cannot be bought, sold or transferred.",
  },
  zh: {
    title: "今日免费章节",
    left: (n, limit) => "今日还可免费开启 " + n + " / " + limit + " 个章节。",
    none: "今日的免费章节已用完。",
    reset: (at) => "额度将于 " + at + " 刷新。",
    unknown: "额度将于当地午夜刷新。",
    free: "继续和重玩始终免费。已开启的章节保持解锁。",
    count: "只有开启新章节才会使用额度。",
    chip: (n) => "今日免费章节 " + n,
    start: (n) => "将使用 1 个免费章节，今日剩余 " + n + " 个。继续和重玩免费。",
    blocked: "今日免费章节已用完。",
    blockedFull: (at) =>
      "今日免费章节已用完。额度将于 " + at + " 刷新。已开始的故事可免费继续和重玩。",
    coins: (n) => n + " 体验币",
    coinsNote: "体验币只保存在此设备上，用于试用衣橱，不能购买、出售或转让。",
  },
  vi: {
    title: "Chương miễn phí hôm nay",
    left: (n, limit) =>
      "Hôm nay còn " + n + " / " + limit + " lượt mở chương miễn phí.",
    none: "Bạn đã dùng hết lượt mở chương miễn phí hôm nay.",
    reset: (at) => "Lượt miễn phí được làm mới lúc " + at + ".",
    unknown: "Lượt miễn phí được làm mới lúc nửa đêm giờ địa phương.",
    free: "Tiếp tục và chơi lại luôn miễn phí. Chương đã mở vẫn được giữ.",
    count: "Chỉ việc mở chương mới mới dùng lượt miễn phí.",
    chip: (n) => n + " chương miễn phí hôm nay",
    start: (n) =>
      "Dùng 1 chương miễn phí. Còn " + n + " hôm nay. Tiếp tục và chơi lại miễn phí.",
    blocked: "Hôm nay đã hết chương miễn phí.",
    blockedFull: (at) =>
      "Hôm nay đã hết chương miễn phí. Lượt miễn phí được làm mới lúc " +
      at +
      ". Truyện đã bắt đầu vẫn tiếp tục và chơi lại miễn phí.",
    coins: (n) => n + " xu thử",
    coinsNote:
      "Xu thử chỉ lưu trên thiết bị này để thử tủ đồ, không thể mua, bán hay chuyển nhượng.",
  },
  id: {
    title: "Bab gratis hari ini",
    left: (n, limit) => "Tersisa " + n + " dari " + limit + " pembukaan bab gratis hari ini.",
    none: "Pembukaan bab gratis hari ini sudah habis.",
    reset: (at) => "Kuota diperbarui " + at + ".",
    unknown: "Kuota diperbarui pada tengah malam waktu setempat.",
    free: "Melanjutkan dan memainkan ulang selalu gratis. Bab yang sudah dibuka tetap terbuka.",
    count: "Hanya membuka bab baru yang memakai kuota.",
    chip: (n) => n + " bab gratis hari ini",
    start: (n) =>
      "Memakai 1 bab gratis. Tersisa " + n + " hari ini. Melanjutkan dan bermain ulang gratis.",
    blocked: "Bab gratis hari ini sudah habis.",
    blockedFull: (at) =>
      "Bab gratis hari ini sudah habis. Kuota diperbarui " +
      at +
      ". Cerita yang sudah dimulai tetap gratis untuk dilanjutkan dan dimainkan ulang.",
    coins: (n) => n + " koin demo",
    coinsNote:
      "Koin demo hanya tersimpan di perangkat ini untuk mencoba lemari pakaian. Tidak bisa dibeli, dijual, atau dipindahkan.",
  },
};
export function lang() {
  const l = (document.documentElement.lang || "en").slice(0, 2);
  return Object.hasOwn(rows, l) ? l : "en";
}
export function words(l = lang()) {
  return rows[l] || rows.en;
}
// "today at 12:00 AM" style label in the player's own zone, or null.
export function formatReset(resetAt, l = lang(), zone) {
  const at = Date.parse(resetAt);
  if (!Number.isFinite(at)) return null;
  const opts = { hour: "numeric", minute: "2-digit" };
  try {
    if (zone) opts.timeZone = zone;
    const time = new Intl.DateTimeFormat(l, opts).format(at);
    const day = new Intl.DateTimeFormat(l, {
      weekday: "long",
      ...(zone && { timeZone: zone }),
    }).format(at);
    return day + " " + time;
  } catch {
    return new Intl.DateTimeFormat(l, opts).format(at);
  }
}
export function allowanceLines({ remaining, limit, resetAt, zone }, l = lang()) {
  const w = words(l),
    at = formatReset(resetAt, l, zone);
  return [
    remaining > 0 ? w.left(remaining, limit || remaining) : w.none,
    at ? w.reset(at) : w.unknown,
    w.count,
    w.free,
  ];
}
