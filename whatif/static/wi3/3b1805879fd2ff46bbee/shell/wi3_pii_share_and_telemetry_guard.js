// V3 Module: static/wi3/shell/wi3_pii_share_and_telemetry_guard.js
// Purpose:
//  1. Share Payload PII Sanitizer (`sanitizeSharePayload`, `sanitizeShareUrl`):
//     Strips salary/compensation figures (USD/IDR/CNY/VND/EUR), employer/company names,
//     emails, phone numbers, national IDs, raw private `#/own` prompts, bearer/JWT tokens,
//     and internal save/run/custom IDs before rendering share cards, copying Zhihu posts,
//     or calling `whatif-share` (`create_share`).
//  2. Hardened Non-PII Telemetry Validator (`createSafeTelemetryTracker`, `validateTelemetryPayload`):
//     Masks `buildOwn()` IDs (`u` + base36 timestamp, e.g. `um5f9k2p1`), `own_*`, `cp_*`, `ct_*`,
//     and strictly rejects free-form PII strings instead of turning spaces into underscores.

export const ALLOWED_TELEMETRY_EVENTS = Object.freeze([
  "hub_view",
  "resume_shown",
  "resume_tap",
  "resume_restored",
  "story_start",
  "first_panel_ready",
  "choice_shown",
  "choice_committed",
  "consequence_seen",
  "chapter_complete",
  "receipt_view",
  "share_open",
  "recipient_choice",
]);

export const ALLOWED_TELEMETRY_PROPS = Object.freeze([
  "mode",
  "storyId",
  "caseId",
  "chapter",
  "viewport",
  "lang",
  "hasResume",
  "choiceIndex",
  "isCoin",
  "source",
]);

const EVENT_SET = new Set(ALLOWED_TELEMETRY_EVENTS);
const PROP_SET = new Set(ALLOWED_TELEMETRY_PROPS);

// Matches all private/custom scenario IDs generated across V1/V2/V3:
//  - `own_...` (V3 convention)
//  - `u` + 7..14 base36 chars from `"u" + Date.now().toString(36)` in `game-v2.js`
//  - `cp_...` (`submitCustomPath`)
//  - `ct_...` (`submitContribution`)
export const PRIVATE_CUSTOM_ID_RE = /^(?:own_[a-z0-9_-]+|u[a-z0-9]{7,14}|cp_[a-z0-9_-]+|ct_[a-z0-9_-]+)$/i;

const SENSITIVE_QUERY_KEYS = new Set([
  "token",
  "access_token",
  "id_token",
  "session",
  "pe-session",
  "unfoldia_session",
  "x-session",
  "x-whatif-token",
  "code",
  "authorization_code",
  "state",
  "stagecoins",
  "email",
  "phone",
  "q",
  "prompt",
  "question",
  "run",
  "runid",
  "saveid",
]);

const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,24}\b/gi;
const JWT_OR_TOKEN_RE = /\b(?:eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}|(?:unf|wi|pe|sk|rk|pk|tok|sess)_[A-Za-z0-9_-]{10,}|Bearer\s+[A-Za-z0-9._-]{10,})\b/g;
const INTERNAL_SAVE_ID_RE = /\b(?:g:[0-9a-f-]{8,}|u:[0-9a-z_-]{4,}|own_[a-z0-9_-]{4,}|cp_[a-z0-9_]{6,}|ct_[a-z0-9_]{6,}|r_[a-z0-9_]{6,}|run_[a-z0-9_-]{6,}|u[0-9a-z]{8,11})\b/gi;
const PHONE_OR_NATID_RE = /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)?\b\d{3,4}[\s.-]\d{3,4}[\s.-]\d{3,4}\b|\b\d{10,18}\b/g;

// Multi-currency salary / compensation / net-worth redaction (USD, IDR, CNY/RMB, VND, EUR, GBP, SGD)
const MONEY_PATTERNS = [
  /(?:USD|US\$|S\$|SGD|EUR|GBP|AUD|CAD|RM|IDR|Rp\.?|VND|CNY|RMB)\s*\d[\d.,]*(?:\s*(?:k|m|b|jt|juta|miliar|rb|ribu|tr|triệu|tỷ|万|亿|thousand|million))?\b/gi,
  /[$\u20ac\u00a3\u00a5\u20ab]\s*\d[\d.,]*(?:\s*(?:k|m|b|jt|juta|tr|triệu|万|亿|\/\s*(?:yr|year|mo|month)))?\b/gi,
  /\b\d[\d.,]*\s*(?:k|K|juta|miliar|triệu|tỷ|万|万年薪|万月薪)(?:\s*(?:USD|SGD|IDR|VND|RMB|CNY|\/(?:yr|year|mo|month)|per\s+(?:year|month)))?\b/g,
  /(?:年薪|月薪|薪资|工资|存款|负债|房贷|lương|thu nhập|gaji|tabungan|utang|salary|comp|tc|package|offer)\s*(?:of|is|at|sebesar|là|:)?\s*[$\u00a5]?\s*\d[\d.,]*\s*(?:k|w|万|亿|jt|juta|tr|triệu|USD|IDR|VND|CNY)?/gi,
];

// Explicit company / employer context markers in EN / ID / VI / ZH
const COMPANY_PATTERNS = [
  /\b(?:working\s+at|offer\s+from|employed\s+at|leave|leaving|join|joining|team\s+at|manager\s+at|engineer\s+at|kerja\s+di|tawaran\s+dari|resign\s+dari|làm\s+tại|làm\s+ở|offer\s+từ|nghỉ\s+việc\s+ở)\s+([A-Z][A-Za-z0-9&._-]{1,28}(?:\s+[A-Z][A-Za-z0-9&._-]{1,28}){0,2})/g,
  /(?:在|去|离开|入职|拿到)\s*([A-Za-z0-9\u4e00-\u9fa5]{1,14}?(?:公司|集团|科技|银行|研究院|事务所))/g,
  /\b(?:Google|Meta|ByteDance|TikTok|Alibaba|Tencent|Huawei|Shopee|Sea\s+Group|Grab|GoTo|Gojek|Tokopedia|Traveloka|VNG|FPT|VinGroup|Viettel|OpenAI|Anthropic|Microsoft|Amazon|Apple|Netflix|Stripe)\b/gi,
  /(?:字节跳动|阿里巴巴|腾讯|美团|百度|华为|拼多多|京东|小红书|网易|滴滴|蚂蚁集团|大疆)/g,
];

const NEUTRAL_PRIVATE_TITLES = Object.freeze({
  en: "Personal Life Crossroads",
  id: "Persimpangan Keputusan Pribadi",
  vi: "Ngã Rẽ Quyết Định Cá Nhân",
  zh: "个人抉择分岔口",
});

const NEUTRAL_PRIVATE_PREMISES = Object.freeze({
  en: "Exploring trade-offs, hidden costs, and long-term consequences across branching paths.",
  id: "Menimbang pengorbanan, biaya tak terduga, dan dampak jangka panjang di berbagai jalur.",
  vi: "Cân nhắc sự đánh đổi, cái giá ẩn giấu và hệ quả dài hạn giữa các nhánh lựa chọn.",
  zh: "在多条分支路径之间权衡取舍、隐性代价与长期影响。",
});

export function redactPiiText(rawText) {
  if (rawText == null) return "";
  let s = String(rawText)
    .replace(/\u2014/g, " - ")
    .replace(/\u2013/g, " - ");

  s = s.replace(JWT_OR_TOKEN_RE, "[REDACTED_TOKEN]");
  s = s.replace(EMAIL_RE, "[REDACTED_EMAIL]");
  s = s.replace(INTERNAL_SAVE_ID_RE, "[REDACTED_ID]");
  for (const re of MONEY_PATTERNS) {
    s = s.replace(re, "[REDACTED_AMOUNT]");
  }
  s = s.replace(PHONE_OR_NATID_RE, "[REDACTED_NUMBER]");
  s = s.replace(COMPANY_PATTERNS[0], (full, comp) => full.slice(0, full.length - comp.length) + "[REDACTED_ORG]");
  s = s.replace(COMPANY_PATTERNS[1], (full, comp) => full.replace(comp, "[REDACTED_ORG]"));
  s = s.replace(COMPANY_PATTERNS[2], "[REDACTED_ORG]");
  s = s.replace(COMPANY_PATTERNS[3], "[REDACTED_ORG]");
  return s.replace(/\s+/g, " ").trim();
}

export function sanitizeShareUrl(rawUrl, { isPrivateCustom = false } = {}) {
  const fallback = "https://unfoldialab.com/whatif/";
  if (!rawUrl || typeof rawUrl !== "string") return fallback;
  if (isPrivateCustom) return fallback;
  try {
    const u = new URL(rawUrl, fallback);
    if (u.protocol !== "https:" && u.protocol !== "http:") return fallback;
    for (const key of [...u.searchParams.keys()]) {
      if (SENSITIVE_QUERY_KEYS.has(key.toLowerCase())) {
        u.searchParams.delete(key);
      } else {
        const val = u.searchParams.get(key) || "";
        if (PRIVATE_CUSTOM_ID_RE.test(val) || JWT_OR_TOKEN_RE.test(val) || EMAIL_RE.test(val)) {
          u.searchParams.delete(key);
        }
        JWT_OR_TOKEN_RE.lastIndex = 0;
        EMAIL_RE.lastIndex = 0;
      }
    }
    // Strip private custom IDs or run IDs from hash routes (e.g. #/play/caseId/runId -> #/scenario/caseId or #/)
    const hash = u.hash || "";
    if (hash) {
      const [hashPath, hashQs] = hash.split("?");
      const parts = hashPath.replace(/^#\/?/, "").split("/").filter(Boolean);
      if (parts[1] && PRIVATE_CUSTOM_ID_RE.test(parts[1])) {
        u.hash = "";
      } else if (parts[0] === "play" && parts[1]) {
        // Never leak internal runId (`parts[2]`) in shared URLs
        u.hash = `#/scenario/${encodeURIComponent(parts[1])}`;
      } else if (hashQs) {
        const hp = new URLSearchParams(hashQs);
        for (const k of [...hp.keys()]) {
          if (SENSITIVE_QUERY_KEYS.has(k.toLowerCase())) hp.delete(k);
        }
        const rem = hp.toString();
        u.hash = rem ? `${hashPath}?${rem}` : hashPath;
      }
    }
    return u.toString();
  } catch {
    return fallback;
  }
}

/**
 * Sanitize outbound share options for BOTH `WhatIfShare.renderCard` / `buildZhihuPost`
 * AND `whatif-share` (`openMemoryCardShare` `create_share` payload).
 * When `isPrivateCustom` is true (default for all `#/own` custom scenarios unless explicitly published
 * AND `allowPrivatePromptShare === true`), raw user prompts (`question`, `premise`, raw `caseTitle`)
 * are replaced with neutral localized titles + PII-redacted outcome takeaways.
 */
export function sanitizeSharePayload(rawOpts = {}, {
  isCustom = false,
  visibility = "private",
  allowPrivatePromptShare = false,
} = {}) {
  const lang = String(rawOpts.lang || "en").slice(0, 2);
  const isPrivateCustom = Boolean(
    (isCustom && visibility !== "public") ||
    PRIVATE_CUSTOM_ID_RE.test(String(rawOpts.caseId || ""))
  );
  const hideRawPrompt = isPrivateCustom && !allowPrivatePromptShare;
  const neutralTitle = NEUTRAL_PRIVATE_TITLES[lang] || NEUTRAL_PRIVATE_TITLES.en;
  const neutralPremise = NEUTRAL_PRIVATE_PREMISES[lang] || NEUTRAL_PRIVATE_PREMISES.en;

  const cleanList = (arr) =>
    Array.isArray(arr)
      ? arr.map((item) => {
          if (typeof item === "string") return redactPiiText(item);
          if (item && typeof item === "object") {
            const out = { ...item };
            for (const k of ["label", "name", "item", "title", "text", "est", "estimate", "explanation", "detail"]) {
              if (typeof out[k] === "string") out[k] = redactPiiText(out[k]);
            }
            return out;
          }
          return item;
        })
      : arr;

  const sanitized = { ...rawOpts };
  // Never propagate internal IDs, raw tokens, or raw profile objects into share payloads
  delete sanitized.token;
  delete sanitized.sessionToken;
  delete sanitized.runId;
  delete sanitized.saveId;
  delete sanitized.visitor;
  delete sanitized.profile;
  delete sanitized.decisionProfile;
  if (isPrivateCustom) {
    delete sanitized.caseId;
  }

  sanitized.caseTitle = hideRawPrompt ? neutralTitle : redactPiiText(rawOpts.caseTitle || neutralTitle);
  sanitized.title = hideRawPrompt ? neutralTitle : redactPiiText(rawOpts.title || rawOpts.caseTitle || neutralTitle);
  sanitized.question = hideRawPrompt ? neutralPremise : redactPiiText(rawOpts.question || "");
  sanitized.premise = hideRawPrompt ? neutralPremise : redactPiiText(rawOpts.premise || "");
  sanitized.roadTitle = redactPiiText(rawOpts.roadTitle || "");
  sanitized.endTitle = redactPiiText(rawOpts.endTitle || "");
  sanitized.headline = redactPiiText(rawOpts.headline || "");
  sanitized.insight = redactPiiText(rawOpts.insight || "");
  sanitized.summary = redactPiiText(rawOpts.summary || "");
  sanitized.ending_summary = redactPiiText(rawOpts.ending_summary || "");
  sanitized.unexpectedPrice = redactPiiText(rawOpts.unexpectedPrice || "");
  sanitized.remainsSummary = redactPiiText(rawOpts.remainsSummary || "");
  sanitized.gained = cleanList(rawOpts.gained);
  sanitized.sacrificed = cleanList(rawOpts.sacrificed);
  sanitized.choices = cleanList(rawOpts.choices);
  sanitized.shareUrl = sanitizeShareUrl(rawOpts.shareUrl, { isPrivateCustom });

  if (rawOpts.priceReceipt && typeof rawOpts.priceReceipt === "object") {
    sanitized.priceReceipt = {
      ...rawOpts.priceReceipt,
      headline: redactPiiText(rawOpts.priceReceipt.headline || ""),
      pathTitle: redactPiiText(rawOpts.priceReceipt.pathTitle || ""),
      totalSummary: redactPiiText(rawOpts.priceReceipt.totalSummary || ""),
      gain: cleanList(rawOpts.priceReceipt.gain),
      pay: cleanList(rawOpts.priceReceipt.pay),
      remains: cleanList(rawOpts.priceReceipt.remains),
      unexpectedPrice: rawOpts.priceReceipt.unexpectedPrice
        ? {
            ...rawOpts.priceReceipt.unexpectedPrice,
            title: redactPiiText(rawOpts.priceReceipt.unexpectedPrice.title || ""),
            description: redactPiiText(rawOpts.priceReceipt.unexpectedPrice.description || ""),
          }
        : null,
    };
  }

  return sanitized;
}

// Strict safe identifier regex for telemetry string props: lowercase/uppercase slug tokens ONLY,
// ZERO whitespace, ZERO `@`, ZERO `$`, max 48 chars.
export const SAFE_SLUG_RE = /^[a-zA-Z0-9_.:/-]{1,48}$/;

export function sanitizeTelemetryPropValue(key, raw) {
  if (raw === null || raw === undefined) return undefined;
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : undefined;
  if (typeof raw !== "string") return undefined;

  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  // Mask ALL private custom scenario IDs (`own_*`, `u<base36>` from buildOwn(), `cp_*`, `ct_*`)
  if ((key === "caseId" || key === "storyId") && PRIVATE_CUSTOM_ID_RE.test(trimmed)) {
    return "custom_private";
  }

  // Reject any string with whitespace, email `@`, currency symbols, bearer/JWT tokens,
  // or arbitrary sentences (NEVER convert spaces to underscores and leak PII!).
  if (/\s/.test(trimmed) || /[@$%\u20ac\u00a3\u00a5\u20ab]/.test(trimmed)) {
    return undefined;
  }
  if (!SAFE_SLUG_RE.test(trimmed)) {
    return undefined;
  }
  JWT_OR_TOKEN_RE.lastIndex = 0;
  if (JWT_OR_TOKEN_RE.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

export function validateTelemetryPayload(payload) {
  const errors = [];
  if (!payload || typeof payload !== "object") {
    return { valid: false, errors: ["payload_not_object"] };
  }
  if (typeof payload.id !== "string" || !SAFE_SLUG_RE.test(payload.id)) {
    errors.push("invalid_event_id");
  }
  if (!EVENT_SET.has(payload.event)) {
    errors.push("unapproved_event_name");
  }
  if (!Number.isSafeInteger(payload.ts) || payload.ts <= 0) {
    errors.push("invalid_timestamp");
  }
  const props = payload.props;
  if (!props || typeof props !== "object" || Array.isArray(props)) {
    errors.push("invalid_props_object");
  } else {
    for (const [k, v] of Object.entries(props)) {
      if (!PROP_SET.has(k)) {
        errors.push(`forbidden_prop_key:${k}`);
        continue;
      }
      if (typeof v === "string") {
        if (PRIVATE_CUSTOM_ID_RE.test(v)) errors.push(`unmasked_private_id:${k}`);
        if (!SAFE_SLUG_RE.test(v) || /\s/.test(v) || /[@$]/.test(v)) {
          errors.push(`unsafe_string_value:${k}`);
        }
      } else if (typeof v !== "boolean" && (typeof v !== "number" || !Number.isFinite(v))) {
        errors.push(`invalid_prop_type:${k}`);
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

export function createSafeTelemetryTracker({ maxSeen = 128, maxQueue = 200 } = {}) {
  let seq = 0;
  const seenOrder = [];
  const seenSet = new Set();
  const queue = [];

  function track(eventName, props = {}) {
    if (typeof eventName !== "string" || !EVENT_SET.has(eventName)) return null;
    const rawId = typeof props?.eventId === "string" ? props.eventId.trim() : "";
    const eventId = rawId && SAFE_SLUG_RE.test(rawId)
      ? rawId
      : `wi3_${Date.now().toString(36)}_${(++seq).toString(36)}`;
    if (seenSet.has(eventId)) return null;

    seenOrder.push(eventId);
    seenSet.add(eventId);
    while (seenOrder.length > maxSeen) {
      seenSet.delete(seenOrder.shift());
    }

    const cleanProps = {};
    if (props && typeof props === "object") {
      for (const key of Object.keys(props)) {
        if (!PROP_SET.has(key)) continue;
        const val = sanitizeTelemetryPropValue(key, props[key]);
        if (val !== undefined) cleanProps[key] = val;
      }
    }
    if (!cleanProps.viewport) cleanProps.viewport = "unknown";

    const payload = {
      id: eventId,
      event: eventName,
      ts: Date.now(),
      props: cleanProps,
    };
    const check = validateTelemetryPayload(payload);
    if (!check.valid) return null;

    queue.push(payload);
    while (queue.length > maxQueue) queue.shift();
    return payload;
  }

  return Object.freeze({
    track,
    getQueue: () => queue.slice(),
    clear: () => {
      queue.length = 0;
      seenOrder.length = 0;
      seenSet.clear();
    },
  });
}
