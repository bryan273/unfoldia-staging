// Lane G: Guest Recipient Play-First-Then-Compare Flow.
// Privacy-safe, non-PII challenge tokens and post-choice path comparison.

import { trackWi3Event } from "../shell/telemetry.js";

function ensureReceiptCssLocal() {
  if (typeof document === "undefined" || !document.head) return;
  const href = new URL("./receipt.css", import.meta.url).href;
  if (document.querySelector(`link[data-wi3-receipt-css], link[href="${href}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  link.dataset.wi3ReceiptCss = "1";
  document.head.appendChild(link);
}

export const FRIEND_CHALLENGE_STORAGE_KEY = "wi3:friendChallenge";

const COPY = {
  en: {
    bannerEyebrow: "PLAY WITH FRIENDS",
    bannerBody: "A friend sent you this dilemma. Make your own choice as a guest first - their choice unlocks right after you decide!",
    compareEyebrow: "PATHS COMPARED!",
    sameTitle: "Same Path!",
    sameSubtitle: "You and your friend made the exact same call at this crossroads.",
    divergentTitle: "Divergent Paths!",
    divergentSubtitle: "You and your friend took different roads - every choice has its own price.",
    youChose: "You chose",
    friendChose: "Your friend chose",
    optionFallback: "Option",
    btnContinue: "Continue Playing",
    btnCounter: "Send Counter-Dilemma",
  },
  vi: {
    bannerEyebrow: "CHƠI CÙNG BẠN BÈ",
    bannerBody: "Một người bạn vừa gửi tình huống này cho bạn. Hãy tự chọn với tư cách khách trước - lựa chọn của họ sẽ mở khóa ngay sau khi bạn quyết định!",
    compareEyebrow: "SO SÁNH LỰA CHỌN!",
    sameTitle: "Cùng Một Con Đường!",
    sameSubtitle: "Bạn và người bạn ấy đã đưa ra cùng một quyết định tại ngã rẽ này.",
    divergentTitle: "Hai Ngã Rẽ Khác Nhau!",
    divergentSubtitle: "Bạn và bạn của mình đã chọn hai hướng khác nhau - mỗi lựa chọn đều có cái giá riêng.",
    youChose: "Bạn đã chọn",
    friendChose: "Bạn của bạn đã chọn",
    optionFallback: "Lựa chọn",
    btnContinue: "Tiếp tục chơi",
    btnCounter: "Gửi tình huống đáp trả",
  },
  id: {
    bannerEyebrow: "MAIN BARENG TEMAN",
    bannerBody: "Seorang teman mengirim dilema ini untukmu. Buat pilihanmu sendiri sebagai tamu dulu - pilihan mereka akan terbuka tepat setelah kamu memutuskan!",
    compareEyebrow: "JALAN DIBANDINGKAN!",
    sameTitle: "Jalan yang Sama!",
    sameSubtitle: "Kamu dan temanmu mengambil keputusan yang sama di persimpangan ini.",
    divergentTitle: "Jalan Berbeda!",
    divergentSubtitle: "Kamu dan temanmu menempuh arah berbeda - setiap pilihan punya harganya sendiri.",
    youChose: "Pilihanmu",
    friendChose: "Pilihan temanmu",
    optionFallback: "Pilihan",
    btnContinue: "Lanjut Bermain",
    btnCounter: "Kirim Dilema Balasan",
  },
  zh: {
    bannerEyebrow: "好友同行挑战",
    bannerBody: "有朋友向你发来这道抉择。先以游客身份做出你自己的选择 - 决定后即可解锁对方的路径！",
    compareEyebrow: "路径对比已揭晓！",
    sameTitle: "不谋而合！",
    sameSubtitle: "你和朋友在这个岔路口做出了完全相同的决定。",
    divergentTitle: "分道扬镳！",
    divergentSubtitle: "你和朋友走向了不同的方向 - 每一次选择都有各自的代价。",
    youChose: "你的选择",
    friendChose: "朋友的选择",
    optionFallback: "选项",
    btnContinue: "继续游玩",
    btnCounter: "回发一道抉择",
  },
};

function normLang(lang) {
  const s = String(lang || "en").toLowerCase().slice(0, 2);
  return COPY[s] ? s : "en";
}

function getCopy(lang) {
  return COPY[normLang(lang)];
}

function isSafePublicId(id) {
  if (typeof id !== "string") return false;
  const trimmed = id.trim();
  if (!trimmed || /^own_/i.test(trimmed)) return false;
  return /^[a-zA-Z0-9_-]{1,64}$/.test(trimmed);
}

function toBase64Url(str) {
  let b64;
  if (typeof Buffer !== "undefined") {
    b64 = Buffer.from(str, "utf8").toString("base64");
  } else {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 1) {
      bin += String.fromCharCode(bytes[i]);
    }
    b64 = btoa(bin);
  }
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(token) {
  if (typeof token !== "string" || !/^[A-Za-z0-9_-]{4,512}$/.test(token)) {
    return null;
  }
  const padded = token.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((token.length + 3) % 4);
  try {
    if (typeof Buffer !== "undefined") {
      return Buffer.from(padded, "base64").toString("utf8");
    }
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export function encodeChallengeToken({ mode, storyId, caseId, chapter, nodeId, choiceIndex, optionCount } = {}) {
  const m = mode === "w1" ? "w1" : "w2";
  const rawId = m === "w1" ? (caseId || storyId) : (storyId || caseId);
  if (!isSafePublicId(rawId)) return null;

  const maxOpts = Number.isInteger(optionCount) && optionCount >= 2 && optionCount <= 6 ? optionCount : 6;
  const pick = Number.isInteger(choiceIndex) && choiceIndex >= 0 && choiceIndex < maxOpts ? choiceIndex : 0;

  // Strict non-PII allowlist: ONLY { v, m, id, ch, n, p }
  const payload = {
    v: 1,
    m,
    id: String(rawId).trim(),
    p: pick,
  };

  if (Number.isInteger(chapter) && chapter >= 1 && chapter <= 999) {
    payload.ch = chapter;
  }
  if (typeof nodeId === "string" && /^[a-zA-Z0-9_.:-]{1,64}$/.test(nodeId.trim())) {
    payload.n = nodeId.trim();
  }

  return toBase64Url(JSON.stringify(payload));
}

export function decodeChallengeToken(token) {
  const raw = fromBase64Url(token);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.v !== 1) return null;
    if (parsed.m !== "w1" && parsed.m !== "w2") return null;
    if (!isSafePublicId(parsed.id)) return null;
    if (!Number.isInteger(parsed.p) || parsed.p < 0 || parsed.p > 5) return null;

    const clean = {
      v: 1,
      m: parsed.m,
      id: parsed.id,
      p: parsed.p,
    };
    if (Number.isInteger(parsed.ch) && parsed.ch >= 1 && parsed.ch <= 999) {
      clean.ch = parsed.ch;
    }
    if (typeof parsed.n === "string" && /^[a-zA-Z0-9_.:-]{1,64}$/.test(parsed.n)) {
      clean.n = parsed.n;
    }
    return clean;
  } catch {
    return null;
  }
}

export function buildChallengeUrl({
  baseUrl = "https://unfoldialab.com/whatif/v3/",
  mode = "w2",
  storyId,
  caseId,
  chapter,
  nodeId,
  choiceIndex = 0,
  optionCount,
  lang,
} = {}) {
  const m = mode === "w1" ? "w1" : "w2";
  const id = m === "w1" ? (caseId || storyId) : (storyId || caseId);
  const token = encodeChallengeToken({ mode: m, storyId, caseId, chapter, nodeId, choiceIndex, optionCount });
  if (!token || !isSafePublicId(id)) return null;

  const cleanBase = String(baseUrl || "").split("#")[0].split("?")[0];
  const route = m === "w1" ? `#/scenario/${encodeURIComponent(id)}` : `#/dreamlife/play/${encodeURIComponent(id)}`;
  const params = new URLSearchParams();
  params.set("friend", token);
  if (lang && /^(en|vi|zh|id)$/i.test(String(lang))) {
    params.set("lang", String(lang).toLowerCase());
  }
  return `${cleanBase}${route}?${params.toString()}`;
}

function getStorage(storage) {
  if (storage) return storage;
  try {
    if (typeof sessionStorage !== "undefined") return sessionStorage;
  } catch {
    return null;
  }
  return null;
}

function readStore(storage) {
  const st = getStorage(storage);
  if (!st) return { byId: {}, latestId: null };
  try {
    const raw = st.getItem(FRIEND_CHALLENGE_STORAGE_KEY);
    if (!raw) return { byId: {}, latestId: null };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && parsed.byId && typeof parsed.byId === "object") {
      return parsed;
    }
    return { byId: {}, latestId: null };
  } catch {
    return { byId: {}, latestId: null };
  }
}

function writeStore(store, storage) {
  const st = getStorage(storage);
  if (!st) return;
  try {
    st.setItem(FRIEND_CHALLENGE_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota or sandbox errors.
  }
}

function extractFriendParam(locationObj) {
  if (!locationObj) return null;
  const hash = String(locationObj.hash || "");
  const qIdx = hash.indexOf("?");
  if (qIdx >= 0) {
    const params = new URLSearchParams(hash.slice(qIdx + 1));
    const fromHash = params.get("friend");
    if (fromHash) return fromHash;
  }
  const search = String(locationObj.search || "");
  if (search) {
    const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
    const fromSearch = params.get("friend");
    if (fromSearch) return fromSearch;
  }
  return null;
}

export function captureIncomingFriendChallenge(locationObj = globalThis.location, storage = null) {
  const token = extractFriendParam(locationObj);
  if (!token) return null;
  const decoded = decodeChallengeToken(token);
  if (!decoded) return null;

  const record = {
    ...decoded,
    receivedAt: Date.now(),
    resolved: false,
  };
  const store = readStore(storage);
  store.byId[decoded.id] = record;
  store.latestId = decoded.id;
  writeStore(store, storage);
  return record;
}

export function getActiveFriendChallenge(id = null, storage = null) {
  const store = readStore(storage);
  const targetId = id || store.latestId;
  if (!targetId) return null;
  const rec = store.byId[targetId];
  if (!rec || rec.resolved) return null;
  return rec;
}

export function clearFriendChallenge(id = null, storage = null) {
  const store = readStore(storage);
  if (id) {
    delete store.byId[id];
    if (store.latestId === id) store.latestId = null;
  } else {
    store.byId = {};
    store.latestId = null;
  }
  writeStore(store, storage);
}

export function renderFriendChallengeBanner({ challenge, lang = "en" } = {}) {
  if (typeof document === "undefined" || !challenge) return null;
  ensureReceiptCssLocal();
  const copy = getCopy(lang);
  const banner = document.createElement("aside");
  banner.className = "wi3-friend-banner";
  banner.setAttribute("role", "status");
  banner.setAttribute("aria-live", "polite");
  banner.setAttribute("data-friend-challenge-id", challenge.id);
  // IMPORTANT: Never expose challenge.p in the DOM before the recipient decides!

  banner.innerHTML = `
    <div class="wi3-friend-banner__badge">${copy.bannerEyebrow}</div>
    <p class="wi3-friend-banner__text">${copy.bannerBody}</p>
  `;
  return banner;
}

function formatOptionLabel(index, optionLabels, copy) {
  const letters = ["A", "B", "C", "D", "E", "F"];
  const letter = letters[index] || String(index + 1);
  if (Array.isArray(optionLabels) && typeof optionLabels[index] === "string" && optionLabels[index].trim()) {
    const clean = optionLabels[index].replace(/\u2014/g, " - ").trim();
    return `${copy.optionFallback} ${letter}: ${clean}`;
  }
  return `${copy.optionFallback} ${letter}`;
}

export function resolveFriendComparison({
  id,
  nodeId,
  recipientPickIndex,
  optionLabels = [],
  lang = "en",
  mode,
  challenge: directChallenge = null,
  storage = null,
  onContinue = null,
  onCounterShare = null,
} = {}) {
  const active = directChallenge || getActiveFriendChallenge(id, storage);
  if (!active) return null;
  if (active.n && nodeId && active.n !== nodeId) {
    // Only compare on the matching node when nodeId is pinned on the challenge
    return null;
  }

  const recipientIdx = Number(recipientPickIndex);
  if (!Number.isInteger(recipientIdx) || recipientIdx < 0) return null;

  const senderIdx = Number(active.p);
  const samePath = senderIdx === recipientIdx;
  const resolvedMode = mode || active.m || "w2";
  const copy = getCopy(lang);

  // Mark resolved in storage so banner does not reappear
  const store = readStore(storage);
  if (store.byId[active.id]) {
    store.byId[active.id].resolved = true;
    store.byId[active.id].recipientPickIndex = recipientIdx;
    writeStore(store, storage);
  }

  trackWi3Event("recipient_choice", {
    mode: resolvedMode,
    storyId: resolvedMode === "w2" ? active.id : undefined,
    caseId: resolvedMode === "w1" ? active.id : undefined,
    choiceIndex: recipientIdx,
    lang: normLang(lang),
    source: "friend_link",
  });

  const recipientLabel = formatOptionLabel(recipientIdx, optionLabels, copy);
  const senderLabel = formatOptionLabel(senderIdx, optionLabels, copy);

  let element = null;
  if (typeof document !== "undefined") {
    ensureReceiptCssLocal();
    element = document.createElement("section");
    element.className = `wi3-friend-compare ${samePath ? "is-same" : "is-divergent"}`;
    element.setAttribute("data-compare-result", samePath ? "same" : "divergent");
    element.setAttribute("aria-live", "polite");

    element.innerHTML = `
      <div class="wi3-friend-compare__head">
        <span class="wi3-friend-compare__eyebrow">${copy.compareEyebrow}</span>
        <h3 class="wi3-friend-compare__title">${samePath ? copy.sameTitle : copy.divergentTitle}</h3>
        <p class="wi3-friend-compare__sub">${samePath ? copy.sameSubtitle : copy.divergentSubtitle}</p>
      </div>
      <div class="wi3-friend-compare__grid">
        <div class="wi3-friend-compare__pill wi3-friend-compare__pill--you">
          <span class="wi3-friend-compare__who">${copy.youChose}</span>
          <strong class="wi3-friend-compare__pick"></strong>
        </div>
        <div class="wi3-friend-compare__pill wi3-friend-compare__pill--friend">
          <span class="wi3-friend-compare__who">${copy.friendChose}</span>
          <strong class="wi3-friend-compare__pick"></strong>
        </div>
      </div>
      <div class="wi3-friend-compare__actions">
        <button type="button" class="wi3-receipt-btn wi3-receipt-btn--cobalt" data-compare-action="continue">${copy.btnContinue}</button>
        <button type="button" class="wi3-receipt-btn wi3-receipt-btn--secondary" data-compare-action="counter">${copy.btnCounter}</button>
      </div>
    `;

    const picks = element.querySelectorAll(".wi3-friend-compare__pick");
    if (picks[0]) picks[0].textContent = recipientLabel;
    if (picks[1]) picks[1].textContent = senderLabel;

    const contBtn = element.querySelector('[data-compare-action="continue"]');
    const counterBtn = element.querySelector('[data-compare-action="counter"]');
    if (contBtn && typeof onContinue === "function") {
      contBtn.addEventListener("click", () => onContinue({ samePath, senderIdx, recipientIdx }));
    }
    if (counterBtn && typeof onCounterShare === "function") {
      counterBtn.addEventListener("click", () => onCounterShare({ samePath, senderIdx, recipientIdx }));
    }
  }

  return {
    matched: true,
    samePath,
    senderPickIndex: senderIdx,
    recipientPickIndex: recipientIdx,
    senderLabel,
    recipientLabel,
    challenge: active,
    element,
  };
}
