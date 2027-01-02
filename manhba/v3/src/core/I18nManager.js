/**
 * I18nManager
 * Four-language 3-tier dictionary loader (vi, zh-CN, en, id) backed by
 * assets/data/glossary_4lang.json and assets/data/locales/{locale}.json.
 */

export const SUPPORTED_LOCALES = Object.freeze(['vi', 'zh-CN', 'en', 'id']);
export const LANGUAGE_TIERS = Object.freeze(['nar', 'gp', 'sys']);

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/core/I18nManager',
  phase: 'VS-M1 / VS-M6',
  responsibility: 'Load and query 4-language glossary + 3-tier locale bundles with live switching',
});

export class I18nManager {
  constructor({ locale = 'vi', entries = {}, localeBundles = {}, eventBus = null } = {}) {
    this.locale = SUPPORTED_LOCALES.includes(locale) ? locale : 'vi';
    this.entries = { ...entries };
    this.localeBundles = {
      vi: { ...(localeBundles.vi || {}) },
      'zh-CN': { ...(localeBundles['zh-CN'] || {}) },
      en: { ...(localeBundles.en || {}) },
      id: { ...(localeBundles.id || {}) },
    };
    this.eventBus = eventBus || null;
    this.loaded = false;
    this.localesLoaded = false;
    this._listeners = new Set();
  }

  attachEventBus(eventBus) {
    this.eventBus = eventBus || null;
    return this;
  }

  onLocaleChange(fn) {
    if (typeof fn !== 'function') return () => {};
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  ingestLocaleBundle(localeCode, bundle) {
    if (!SUPPORTED_LOCALES.includes(localeCode) || !bundle || typeof bundle !== 'object') {
      return this;
    }
    const src = bundle.strings && typeof bundle.strings === 'object' ? bundle.strings : bundle;
    const target = this.localeBundles[localeCode] || {};
    for (const [k, v] of Object.entries(src)) {
      if (typeof v === 'string') {
        target[k] = v;
      }
    }
    this.localeBundles[localeCode] = target;
    return this;
  }

  async loadGlossary(url = './assets/data/glossary_4lang.json') {
    if (typeof fetch !== 'function') return this;
    try {
      const resp = await fetch(url, { cache: 'no-store' });
      if (!resp.ok) return this;
      const payload = await resp.json();
      if (payload && typeof payload.entries === 'object') {
        this.entries = { ...this.entries, ...payload.entries };
        this.loaded = true;
      }
    } catch {
      // Non-fatal during bootstrap or offline Node tests
    }
    return this;
  }

  async loadLocales(baseDir = './assets/data/locales') {
    if (typeof fetch !== 'function') return this;
    try {
      const results = await Promise.all(
        SUPPORTED_LOCALES.map(async (code) => {
          const resp = await fetch(`${baseDir}/${code}.json`, { cache: 'no-store' });
          if (!resp.ok) return [code, null];
          const data = await resp.json();
          return [code, data];
        })
      );
      let loadedCount = 0;
      for (const [code, data] of results) {
        if (data) {
          this.ingestLocaleBundle(code, data);
          loadedCount++;
        }
      }
      if (loadedCount > 0) {
        this.localesLoaded = true;
      }
    } catch {
      // Non-fatal in headless mock environments without fetch server
    }
    return this;
  }

  async loadAll({
    glossaryUrl = './assets/data/glossary_4lang.json',
    localesBaseDir = './assets/data/locales',
  } = {}) {
    await Promise.all([
      this.loadGlossary(glossaryUrl),
      this.loadLocales(localesBaseDir),
    ]);
    return this;
  }

  setLocale(locale) {
    if (SUPPORTED_LOCALES.includes(locale) && locale !== this.locale) {
      const previousLocale = this.locale;
      this.locale = locale;
      const evt = { locale, previousLocale };
      this.eventBus?.emit?.('i18n:locale-changed', evt);
      for (const fn of [...this._listeners]) {
        try {
          fn(evt);
        } catch {
          // Ignore listener error
        }
      }
    } else if (SUPPORTED_LOCALES.includes(locale)) {
      this.locale = locale;
    }
    return this.locale;
  }

  getTierOfKey(key) {
    if (typeof key !== 'string') return null;
    if (key.startsWith('nar.')) return 'nar';
    if (key.startsWith('gp.')) return 'gp';
    if (key.startsWith('sys.')) return 'sys';
    return this.entries[key]?.tier || null;
  }

  t(key, fallback = null, params = null) {
    if (typeof key !== 'string' || key.length === 0) {
      return fallback ?? '';
    }
    let resolved = null;
    const bundle = this.localeBundles[this.locale];
    if (bundle && typeof bundle[key] === 'string') {
      resolved = bundle[key];
    } else {
      const entry = this.entries[key];
      if (entry && typeof entry === 'object') {
        resolved = entry[this.locale] || entry.vi || entry.en || null;
      }
    }
    if (resolved === null) {
      resolved = this.localeBundles.vi?.[key]
        || this.localeBundles.en?.[key]
        || fallback
        || key;
    }
    if (params && typeof params === 'object' && typeof resolved === 'string') {
      for (const [pk, pv] of Object.entries(params)) {
        resolved = resolved.replaceAll(`{${pk}}`, String(pv));
      }
    }
    return resolved;
  }
}
