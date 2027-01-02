// Run before any legacy stylesheet and share the same decision with parse().
(() => {
  let memory;
  const pref = (key, value) => {
    try {
      if (value === undefined) return localStorage.getItem("wi3:" + key);
      localStorage.setItem("wi3:" + key, value);
      return true;
    } catch { return false; }
  };
  function gate(raw = location.hash) {
    const query = new URLSearchParams(location.search);
    let pending = ["share","code","error","error_description","state"].some(k => query.has(k));
    try { pending ||= !!sessionStorage.getItem("wi_pending_own_q"); } catch {}
    const parts = raw.replace(/^#\/?/, "").split("?")[0].split("/").filter(Boolean);
    let name = parts[0] || "home";
    const intent = memory || pref("intent");
    // Default first visit directly to the Unified Game Hub (#/).
    // Only redirect to the 3-Doors intro gate when ?doors=1 is explicitly requested.
    if (name === "home" && query.get("doors") === "1" && !pending && !["both","decision","fiction"].includes(intent)) {
      name = "intro";
      history.replaceState(history.state, "", "#/intro" + raw.slice(raw.split("?")[0].length));
    }
    const world = ({ intro:"doors", home:"landing", account:"account", pricing:"account",
      store:"account", daily:"retention", passport:"retention", vault:"retention",
      dreamlife:parts[1]==="studio" ? "studio" : "dl" })[name] || "tm";
    Object.assign(document.documentElement.dataset, {world, owner:world==="tm"?"tm":"wi3", route:name});
    return {name, id:parts[1]||null, run:parts[2]||null, world, intent:intent||"both"};
  }
  window.wiGate = {gate, pref, choose(value) { memory=value; pref("intent",value); }};
  gate();
})();
