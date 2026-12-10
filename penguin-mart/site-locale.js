// Run before the game module reads its language preference.
(() => {
  try {
    const site = localStorage.getItem('suite-lang');
    const tag = site || navigator.languages[0] || navigator.language;
    const base = tag.toLowerCase().split('-')[0];
    const language = ['zh', 'id', 'vi'].includes(base) ? base : 'en';
    document.documentElement.lang = language;
    localStorage.setItem('pm_lang_v4', language);
  } catch { /* Storage can be disabled by the browser. */ }
})();
