/* Unfoldia Account V2 Client (China-Safe: Email 6-Digit OTP + Password + Optional Google 2.5s Fallback)
 * Shares session seamlessly with Unfoldia (/ -> pe-session / unfoldia_session) via explainer-account API.
 * Zero em dashes. */
(function () {
  "use strict";

  const ACCOUNT_URL = "https://wzdkroxbfrlqijbeiwpk.supabase.co/functions/v1/explainer-account";
  const TOKEN_KEY = "pe-session";
  const COOKIE_KEY = "unfoldia_session";
  const ME_KEY = "pe-me";
  const ACCTS_KEY = "pe-accounts";
  const DEVICE_KEY = "pe-device";
  const CFG_KEY = "pe-cfg";
  const VISITOR_KEY = "pe-visitor";
  const GID_KEY = "pe-gid";
  const GSI_SRC = "https://accounts.google.com/gsi/client";
  const GSI_TIMEOUT_MS = 2500;
  const TURNSTILE_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  const CHECKED_OPS = new Set(["register", "reset_request", "code_request", "code_resend"]);

  let cfgPromise = null;
  let gsiScriptPromise = null;
  let gsiUnavailable = false;
  let gsiInitedId = null;
  let gsiHandler = null;
  let tsScriptPromise = null;

  function readCookie(name) {
    try {
      const m = document.cookie.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]+)"));
      return m ? decodeURIComponent(m[1]) : "";
    } catch (e) {
      return "";
    }
  }

  function writeCookie(name, val) {
    try {
      const sec = location.protocol === "https:" ? "; Secure" : "";
      if (val) {
        document.cookie = name + "=" + encodeURIComponent(val) + "; path=/; max-age=2592000; SameSite=Lax" + sec;
      } else {
        document.cookie = name + "=; path=/; max-age=0; SameSite=Lax" + sec;
      }
    } catch (e) { /* blocked */ }
  }

  function getVisitorId() {
    try {
      let v = localStorage.getItem(VISITOR_KEY) || localStorage.getItem("wi_visitor") || "";
      if (!v) {
        v = "wi_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        localStorage.setItem(VISITOR_KEY, v);
      }
      return v;
    } catch (e) {
      return "wi_guest";
    }
  }

  function getToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || localStorage.getItem(COOKIE_KEY) || readCookie(COOKIE_KEY) || "";
    } catch (e) {
      return readCookie(COOKIE_KEY) || "";
    }
  }

  function setToken(t) {
    try {
      if (t) {
        localStorage.setItem(TOKEN_KEY, t);
        localStorage.setItem(COOKIE_KEY, t);
        writeCookie(COOKIE_KEY, t);
      } else {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(COOKIE_KEY);
        localStorage.removeItem(ME_KEY);
        writeCookie(COOKIE_KEY, "");
      }
    } catch (e) {
      writeCookie(COOKIE_KEY, t || "");
    }
  }

  function getDevice() {
    try { return localStorage.getItem(DEVICE_KEY) || ""; } catch (e) { return ""; }
  }

  function setDevice(d) {
    try {
      if (d) localStorage.setItem(DEVICE_KEY, d);
      else localStorage.removeItem(DEVICE_KEY);
    } catch (e) { /* private mode */ }
  }

  function getCachedMe() {
    try {
      if (!getToken()) return null;
      const raw = localStorage.getItem(ME_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function setCachedMe(me) {
    try {
      if (me && me.user) localStorage.setItem(ME_KEY, JSON.stringify(me));
      else localStorage.removeItem(ME_KEY);
    } catch (e) { /* private mode */ }
  }

  function savedAccounts() {
    try {
      const list = JSON.parse(localStorage.getItem(ACCTS_KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  function rememberAccount(token, user) {
    if (!token || !user || !user.id) return;
    try {
      const u = { id: user.id, username: user.username, handle: user.handle || null };
      const next = [{ id: u.id, token, user: u }, ...savedAccounts().filter((a) => a && a.id !== u.id)].slice(0, 6);
      localStorage.setItem(ACCTS_KEY, JSON.stringify(next));
    } catch (e) { /* private mode */ }
  }

  function authHeaders() {
    const h = { "x-visitor-id": getVisitorId() };
    const tok = getToken();
    if (tok) h["x-session"] = tok;
    return h;
  }

  function cachedConfig() {
    try { return JSON.parse(localStorage.getItem(CFG_KEY) || "null") || {}; } catch (e) { return {}; }
  }

  function getConfig() {
    if (!cfgPromise) {
      cfgPromise = fetch(ACCOUNT_URL + "?config=1", { headers: authHeaders() })
        .then((r) => r.json())
        .then((c) => {
          try { localStorage.setItem(CFG_KEY, JSON.stringify(c)); } catch (e) { /* ignore */ }
          if (c && c.google_client_id) {
            try { localStorage.setItem(GID_KEY, c.google_client_id); } catch (e) { /* ignore */ }
          }
          return c;
        })
        .catch((err) => {
          cfgPromise = null;
          throw err;
        });
    }
    return cfgPromise;
  }

  function loadTurnstileScript() {
    if (window.turnstile) return Promise.resolve();
    if (!tsScriptPromise) {
      tsScriptPromise = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        const timer = setTimeout(() => { tsScriptPromise = null; s.remove(); reject(new Error("turnstile-timeout")); }, 4000);
        s.src = TURNSTILE_SRC;
        s.async = true;
        s.onload = () => { clearTimeout(timer); resolve(); };
        s.onerror = () => { clearTimeout(timer); tsScriptPromise = null; s.remove(); reject(new Error("turnstile-error")); };
        document.head.appendChild(s);
      });
    }
    return tsScriptPromise;
  }

  async function getTurnstileToken() {
    try {
      const cfg = await getConfig();
      const key = cfg && cfg.turnstile_sitekey;
      if (!key) return "";
      await loadTurnstileScript();
      return await new Promise((resolve, reject) => {
        const box = document.createElement("div");
        box.style.cssText = "display:flex;justify-content:center;margin-top:10px;";
        const host = document.querySelector("[data-wi-auth-modal]");
        if (host) host.appendChild(box);
        else {
          box.style.cssText = "position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99999;";
          document.body.appendChild(box);
        }
        let wid = "";
        const cleanup = () => {
          try { if (wid && window.turnstile) window.turnstile.remove(wid); } catch (e) { /* gone */ }
          box.remove();
        };
        const timer = setTimeout(() => { cleanup(); reject(new Error("Human check timed out")); }, 45000);
        wid = window.turnstile.render(box, {
          sitekey: key,
          appearance: "interaction-only",
          theme: "light",
          callback: (tok) => { clearTimeout(timer); cleanup(); resolve(tok); },
          "error-callback": () => { clearTimeout(timer); cleanup(); reject(new Error("Human check failed")); },
        });
      });
    } catch (e) {
      return "";
    }
  }

  async function accountGet(qs) {
    const r = await fetch(ACCOUNT_URL + "?" + qs, { headers: authHeaders() });
    const out = await r.json().catch(() => ({}));
    if (!r.ok || out.error) {
      const err = new Error(out.error || ("HTTP " + r.status));
      err.code = out.code;
      throw err;
    }
    return out;
  }

  async function accountApi(op, body, retried) {
    body = body || {};
    let cfToken = body.cf_token;
    if (CHECKED_OPS.has(op) && cfToken === undefined) {
      cfToken = await getTurnstileToken().catch(() => "");
    }
    let res;
    try {
      res = await fetch(ACCOUNT_URL, {
        method: "POST",
        headers: Object.assign({ "Content-Type": "application/json" }, authHeaders()),
        body: JSON.stringify(Object.assign({ op, visitor: getVisitorId() }, body, cfToken ? { cf_token: cfToken } : {})),
      });
    } catch (e) {
      const err = new Error("Network unavailable");
      err.code = "network";
      throw err;
    }
    const out = await res.json().catch(() => ({}));
    if (out.code === "need_captcha" && !retried && CHECKED_OPS.has(op)) {
      return accountApi(op, Object.assign({}, body, { cf_token: undefined }), true);
    }
    if (!res.ok || out.error) {
      const err = new Error(out.error || ("HTTP " + res.status));
      err.code = out.code;
      err.email = out.email;
      err.left = out.left;
      throw err;
    }
    return out;
  }

  function isGsiOriginSupported() {
    if (window.__wiAllowLocalGsi) return true;
    const h = String(window.location.hostname || "").toLowerCase();
    const proto = String(window.location.protocol || "").toLowerCase();
    if (proto !== "https:") return false;
    if (!h || h === "localhost" || h === "127.0.0.1" || h === "::1" || h === "[::1]") return false;
    return true;
  }

  function loadGoogleScript() {
    if (!isGsiOriginSupported()) {
      gsiUnavailable = true;
      return Promise.reject(new Error("gsi-unsupported-origin"));
    }
    if (window.google && window.google.accounts && window.google.accounts.id) {
      gsiUnavailable = false;
      return Promise.resolve();
    }
    if (gsiUnavailable) return Promise.reject(new Error("gsi-unavailable"));
    if (!gsiScriptPromise) {
      gsiScriptPromise = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        let settled = false;
        const finish = (err) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (err) {
            gsiUnavailable = true;
            gsiScriptPromise = null;
            s.remove();
            reject(err);
          } else {
            gsiUnavailable = false;
            resolve();
          }
        };
        const timer = setTimeout(() => finish(new Error("gsi-timeout")), GSI_TIMEOUT_MS);
        s.src = GSI_SRC;
        s.async = true;
        s.onload = () => {
          if (window.google && window.google.accounts && window.google.accounts.id) finish();
          else finish(new Error("gsi-empty"));
        };
        s.onerror = () => finish(new Error("gsi-error"));
        document.head.appendChild(s);
      });
    }
    return gsiScriptPromise;
  }

  function preload() {
    // China-safe: warm auth config only; defer Google Sign-In script until user clicks Sign In (mountGoogleButton).
    getConfig().catch(() => undefined);
  }

  async function mountGoogleButton(containerEl, opts) {
    opts = opts || {};
    if (!containerEl || gsiUnavailable || !isGsiOriginSupported()) {
      gsiUnavailable = !isGsiOriginSupported() ? true : gsiUnavailable;
      if (opts.onUnavailable) opts.onUnavailable();
      return;
    }
    let timer = setTimeout(() => {
      gsiUnavailable = true;
      if (opts.onUnavailable) opts.onUnavailable();
    }, GSI_TIMEOUT_MS);
    try {
      const cachedGid = (() => { try { return localStorage.getItem(GID_KEY) || ""; } catch (e) { return ""; } })();
      const [cfg] = await Promise.all([
        cachedGid ? Promise.resolve({ google_client_id: cachedGid }) : getConfig(),
        loadGoogleScript(),
      ]);
      if (cachedGid) getConfig().catch(() => undefined);
      clearTimeout(timer);
      const clientId = cfg && cfg.google_client_id;
      if (!clientId || !window.google || !window.google.accounts || !window.google.accounts.id) {
        if (opts.onUnavailable) opts.onUnavailable();
        return;
      }
      gsiHandler = async (resp) => {
        try {
          let country = opts.country || "";
          if (!country) {
            try {
              const w = await accountGet("whereami=1");
              country = (w && w.country) || "";
            } catch (e) { /* ignore */ }
          }
          const out = await accountApi("google_login", {
            credential: resp.credential,
            country: country || "US",
            lang: opts.lang || "en",
          });
          if (out.token && out.user) {
            setToken(out.token);
            rememberAccount(out.token, out.user);
            const me = await refreshMe().catch(() => ({ user: out.user, quota: out.quota || null }));
            if (opts.onSuccess) opts.onSuccess(me);
          }
        } catch (err) {
          if (opts.onError) opts.onError(err);
        }
      };
      if (gsiInitedId !== clientId) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          ux_mode: "popup",
          auto_select: false,
          use_fedcm_for_button: false,
          callback: (r) => { if (gsiHandler) gsiHandler(r); },
        });
        gsiInitedId = clientId;
      }
      containerEl.innerHTML = "";
      window.google.accounts.id.renderButton(containerEl, {
        theme: "outline",
        size: "large",
        shape: "rectangular",
        width: Math.min(360, Math.max(240, containerEl.clientWidth || 320)),
        text: "continue_with",
      });
      if (opts.onReady) opts.onReady();
    } catch (e) {
      clearTimeout(timer);
      gsiUnavailable = true;
      if (opts.onUnavailable) opts.onUnavailable();
    }
  }

  async function refreshMe() {
    const sent = getToken();
    const me = await accountGet("me=1");
    if (getToken() !== sent) return me;
    if (!me.user && sent) {
      setToken("");
    }
    if (me.user && sent) {
      rememberAccount(sent, me.user);
      setCachedMe(me);
    }
    return me;
  }

  async function loginPassword(username, password, lang) {
    const out = await accountApi("login", {
      username: String(username || "").trim(),
      password: String(password || ""),
      device: getDevice(),
      lang: lang || "en",
    });
    if (out.need_code) {
      return {
        needCode: true,
        challenge: out.challenge,
        sentTo: out.sent_to || null,
        via: "login",
      };
    }
    setToken(out.token);
    rememberAccount(out.token, out.user);
    const me = { user: out.user, quota: out.quota || null };
    setCachedMe(me);
    return { ok: true, me };
  }

  async function registerAccount(opts) {
    const em = String(opts.email || "").trim();
    let country = opts.country || "";
    if (!country) {
      try {
        const w = await accountGet("whereami=1");
        country = (w && w.country) || "CN";
      } catch (e) { country = "CN"; }
    }
    const out = await accountApi("register", {
      username: em,
      email: em,
      handle: String(opts.handle || "").trim().toLowerCase(),
      password: String(opts.password || ""),
      country,
      lang: opts.lang || "en",
      app: "whatif",
    });
    if (out.pending) {
      return { pending: true, email: out.email || em };
    }
    setToken(out.token);
    rememberAccount(out.token, out.user);
    const me = { user: out.user, quota: out.quota || null };
    setCachedMe(me);
    return { ok: true, me };
  }

  async function requestCode(username, lang) {
    const out = await accountApi("code_request", {
      username: String(username || "").trim(),
      lang: lang || "en",
    });
    return {
      challenge: out.challenge,
      sentTo: out.sent_to || null,
      ttlMin: out.ttl_min || 10,
      via: "passwordless",
    };
  }

  async function resendCode(challenge, lang) {
    const out = await accountApi("code_resend", {
      challenge,
      lang: lang || "en",
    });
    return {
      challenge: out.challenge,
      sentTo: out.sent_to || null,
    };
  }

  async function verifyCode(challenge, code, remember) {
    const out = await accountApi("code_verify", {
      challenge,
      code: String(code || "").replace(/\s+/g, ""),
      remember: Boolean(remember),
    });
    if (out.device) setDevice(out.device);
    setToken(out.token);
    rememberAccount(out.token, out.user);
    const me = { user: out.user, quota: out.quota || null };
    setCachedMe(me);
    return me;
  }

  async function resetPassword(username, lang) {
    return accountApi("reset_request", {
      username: String(username || "").trim(),
      lang: lang || "en",
      app: "whatif",
    });
  }

  async function resendVerify(email, lang) {
    return accountApi("resend_verify", {
      username: String(email || "").trim(),
      lang: lang || "en",
      app: "whatif",
    });
  }

  async function signOut() {
    try { await accountApi("logout"); } catch (e) { /* local drop */ }
    setToken("");
  }

  function displayName(user) {
    if (!user) return "";
    return user.handle || (String(user.username || "").split("@")[0]) || "Account";
  }

  window.UnfoldiaAccountV2 = {
    ACCOUNT_URL,
    getToken,
    getVisitorId,
    getCachedMe,
    cachedConfig,
    getConfig,
    refreshMe,
    loginPassword,
    registerAccount,
    requestCode,
    resendCode,
    verifyCode,
    resetPassword,
    resendVerify,
    signOut,
    preload,
    mountGoogleButton,
    isGoogleUnavailable: () => gsiUnavailable,
    displayName,
  };
})();
