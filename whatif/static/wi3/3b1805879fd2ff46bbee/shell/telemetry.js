// Lightweight privacy-safe non-PII funnel telemetry for What If? V3.
// Strictly strips free-form text, user names, and private custom scenario prompts.

export const ALLOWED_EVENTS = Object.freeze([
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

export const ALLOWED_PROP_KEYS = Object.freeze([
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

const ALLOWED_EVENT_SET = new Set(ALLOWED_EVENTS);
const ALLOWED_PROP_SET = new Set(ALLOWED_PROP_KEYS);
const MAX_SEEN = 128;
const MAX_QUEUE = 200;
const SEEN_STORAGE_KEY = "wi3.telemetry.seen";

let eventSeq = 0;
const memorySeen = [];
const memorySeenSet = new Set();

function loadSessionSeen() {
  try {
    if (typeof sessionStorage === "undefined") return;
    const raw = sessionStorage.getItem(SEEN_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    for (const id of parsed) {
      if (typeof id === "string" && !memorySeenSet.has(id)) {
        memorySeen.push(id);
        memorySeenSet.add(id);
      }
    }
  } catch {
    // Ignore storage errors in private or sandboxed environments.
  }
}

function recordSeen(eventId) {
  if (!eventId) return;
  memorySeen.push(eventId);
  memorySeenSet.add(eventId);
  while (memorySeen.length > MAX_SEEN) {
    const oldest = memorySeen.shift();
    memorySeenSet.delete(oldest);
  }
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(memorySeen));
    }
  } catch {
    // Ignore storage quota or security errors.
  }
}

loadSessionSeen();

const PRIVATE_CUSTOM_ID_RE = /^(?:own_[a-z0-9_-]+|u[a-z0-9]{7,14}|cp_[a-z0-9_-]+|ct_[a-z0-9_-]+)$/i;
const SAFE_SLUG_RE = /^[a-zA-Z0-9_.:/-]{1,48}$/;
const JWT_OR_TOKEN_RE = /\b(?:eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}|(?:unf|wi|pe|sk|rk|pk|tok|sess)_[A-Za-z0-9_-]{10,}|Bearer\s+[A-Za-z0-9._-]{10,})\b/;

function sanitizeValue(key, raw) {
  if (raw === null || raw === undefined) return undefined;
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : undefined;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return undefined;
    if ((key === "caseId" || key === "storyId") && PRIVATE_CUSTOM_ID_RE.test(trimmed)) {
      return "custom_private";
    }
    if (/\s/.test(trimmed) || /[@$%\u20ac\u00a3\u00a5\u20ab]/.test(trimmed)) {
      return undefined;
    }
    if (!SAFE_SLUG_RE.test(trimmed)) {
      return undefined;
    }
    if (JWT_OR_TOKEN_RE.test(trimmed)) {
      return undefined;
    }
    return trimmed;
  }
  return undefined;
}

function sanitizeProps(props) {
  const clean = {};
  if (!props || typeof props !== "object") return clean;
  for (const key of Object.keys(props)) {
    if (!ALLOWED_PROP_SET.has(key)) continue;
    const val = sanitizeValue(key, props[key]);
    if (val !== undefined) clean[key] = val;
  }
  return clean;
}

function currentViewportBucket() {
  try {
    if (typeof window === "undefined") return "unknown";
    const w = window.innerWidth || 0;
    if (w < 480) return "mobile";
    if (w < 960) return "tablet";
    return "desktop";
  } catch {
    return "unknown";
  }
}

function getQueueHost() {
  const g = typeof globalThis !== "undefined" ? globalThis : {};
  if (!Array.isArray(g.__wi3TelemetryQueue)) {
    try {
      g.__wi3TelemetryQueue = [];
    } catch {
      return [];
    }
  }
  return g.__wi3TelemetryQueue;
}

export function getTelemetryQueue() {
  return getQueueHost().slice();
}

export function clearTelemetryQueue() {
  const q = getQueueHost();
  q.length = 0;
  memorySeen.length = 0;
  memorySeenSet.clear();
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem(SEEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors.
  }
}

export function trackWi3Event(eventName, props = {}) {
  if (typeof eventName !== "string" || !ALLOWED_EVENT_SET.has(eventName)) {
    return null;
  }
  const explicitId = typeof props?.eventId === "string" && props.eventId.trim()
    ? props.eventId.trim().slice(0, 96)
    : "";
  const eventId = explicitId || `wi3_${Date.now().toString(36)}_${(++eventSeq).toString(36)}`;
  if (memorySeenSet.has(eventId)) return null;
  recordSeen(eventId);

  const cleanProps = sanitizeProps(props);
  if (!cleanProps.viewport) cleanProps.viewport = currentViewportBucket();

  const payload = {
    id: eventId,
    event: eventName,
    ts: Date.now(),
    props: cleanProps,
  };

  const queue = getQueueHost();
  queue.push(payload);
  while (queue.length > MAX_QUEUE) queue.shift();

  try {
    const endpoint = typeof window !== "undefined" ? window.WHATIF_TELEMETRY_URL : "";
    if (typeof endpoint === "string" && /^https?:\/\//i.test(endpoint)) {
      const body = JSON.stringify(payload);
      if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        navigator.sendBeacon(endpoint, new Blob([body], { type: "application/json" }));
      } else if (typeof fetch === "function") {
        fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
        }).catch(() => {});
      }
    }
  } catch {
    // Never surface telemetry transport failures.
  }

  return payload;
}
