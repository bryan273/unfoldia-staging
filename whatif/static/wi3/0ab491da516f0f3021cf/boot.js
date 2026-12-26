// Classic defer is essential here. Alpine captures the app factory at startup.
(() => {
  const factory = window.app;
  if (!factory || !window.wi3Temporal) throw Error("Time Machine dependencies unavailable");
  const {gate, pref} = window.wiGate;
  const router = import("./router.js");
  window.app = function () {
    const app = factory();
    const {parse, init, dispose3d, key, recover, save, loadCases, setLang, sceneFor, catList} = app;
    let generation = 0, loading = 0, mounted, stage, timer, initialized = false, deferred = false, staleCasesLang = false;
    function draw(vm, route) {
      const hash = location.hash;
      const stamp = generation;
      router.then(api => {
        if (generation !== stamp) return;
        mounted = api.route(vm, route, hash);
      }).catch(() => {
        document.getElementById("wi3-outlet").textContent = "Unable to load What If? Reload to retry.";
      });
    }
    function temporal(vm, stamp) {
      if (window.WhatIfAudioV2) window.WhatIfAudioV2.setMood(vm.w2.tl);
      vm.w1EnsureSel(vm.w2.tl);
      const go = () => {
        if (stage || stamp !== generation || vm.route.name !== "world1") return;
        const el = document.getElementById("w1stage3d");
        if (!el) return;
        const fallback=()=>el.parentElement?.classList.add("wi-daylight");
        if (!vm.has3d || localOff() || matchMedia("(prefers-reduced-motion: reduce)").matches) return fallback();
        const mount = (api) => {
          if (stage || stamp !== generation || vm.route.name !== "world1") return;
          if (!api?.available() || !api.mountTemporal) return fallback();
          try {
            stage = api.mountTemporal(el, {dimension:vm.w2.tl, onContextLost:()=>{vm.has3d=false;}});
            if (!stage) fallback();
          } catch { vm.has3d=false; }
        };
        if (window.WhatIfWorld3D) return mount(window.WhatIfWorld3D);
        if (window.WILazy3D) {
          window.WILazy3D.ensureWorld3D().then(mount).catch(fallback);
          return;
        }
        return fallback();
      };
      vm.$nextTick(() => { go(); timer=setTimeout(go,30); });
    }
    function localOff() {
      try { return localStorage.getItem("wi_v2_3d_off")==="1" || pref("motion")==="off"; }
      catch { return false; }
    }
    Object.assign(app, window.wi3Temporal(), {
      wiTM:document.documentElement.dataset.world === "tm",
      init() {
        const initial = gate();
        const result = init.call(this);
        initialized = true;
        if (!this.wiTM) this.parse();
        else draw(this, initial);
        return result;
      },
      recover() {
        if (this.wiTM) return recover.call(this);
        deferred = true;
      },
      save() {
        if (initialized || this.wiTM) return save.call(this);
      },
      setLang(l) {
        if (this.wiTM) return setLang.call(this, l);
        if (!l || this.lang === l) return;
        this.lang = l;
        if (this.store && typeof this.store === "object") this.store.lang = l;
        try { localStorage.setItem("wi_lang", l); } catch {}
        document.documentElement.lang = l === "zh" ? "zh-Hans" : l;
        this.save();
        staleCasesLang = true;
        this.parse();
      },
      sceneFor(k, which, keyName, extra) {
        if (which === "cover" && k && k.id && Array.isArray(window.WI_W1_COVERS_PRESENT)
            && window.WI_W1_COVERS_PRESENT.includes(k.id + ".webp")) {
          const safeId = encodeURIComponent(k.id);
          return '<img src="static/assets2d/w1_covers/' + safeId + '.webp" alt="" loading="lazy" decoding="async" style="width:100%;height:100%;object-fit:cover;display:block">';
        }
        return sceneFor ? sceneFor.call(this, k, which, keyName, extra) : "";
      },
      catList() {
        const list = catList ? catList.call(this) : [];
        if (this.catalog && this.catalog.length > 0 && typeof this.catCount === "function") {
          return list.filter(slug => this.catCount(slug) > 0);
        }
        return list;
      },
      loadCases() {
        const stamp = ++loading;
        return loadCases.call(newGuard(this, () => loading===stamp)).then(() => {
          if (stamp===loading && this.ready && this.wiTM && this.route.name==="world1") this.w1EnsureSel(this.w2.tl);
        });
      },
      key(e) {
        if (this.wiTM && !this.ua.open && !e.target.closest?.(".wi3, input, textarea, select, [contenteditable=true]")
            && !document.querySelector("dialog[open]")) return key.call(this,e);
      },
      openTutorial() { mounted?.openDialog("practice"); },
      replayIntro() { this.go("#/intro"); },
      dispose3d() {
        clearTimeout(timer);
        try { stage?.dispose(); } finally { stage = null; }
        return dispose3d.call(this);
      },
      async parse(override) {
        const current = gate(typeof override==="string" ? override : location.hash);
        const stamp = ++generation;
        if (this.ua.open) this.closeUaModal();
        this.wiTM = current.world==="tm";
        if (this.wiTM) {
          if (staleCasesLang) { staleCasesLang = false; this.loadCases(); }
          if (deferred) { deferred = false; recover.call(this); }
          if (current.name==="world1" && ["past","present","future"].includes(current.id))
            this.w2.tl=current.id;
          document.documentElement.dataset.timeline=this.w2.tl;
        } else {
          delete document.documentElement.dataset.timeline;
          this.dispose3d();
          this.route={name:current.name,id:current.id,run:current.run};
          this.menu=this.ask.open=this.causal.open=this.evidenceDrawer.open=false;
          if (this.customPath) this.customPath.open=false;
        }
        draw(this,current);
        if (!this.wiTM) return;
        const result = await parse.call(newGuard(this, () => stamp===generation), override);
        if (stamp===generation && current.name==="world1") temporal(this,stamp);
        return result;
      }
    });
    return app;
  };
  // Stale case fetches may finish, but must not re-enter an old route.
  function newGuard(vm, live) {
    return new Proxy(vm, {
      set(target,k,v) { if (live()) target[k]=v; return true; },
      get(target,k) {
        const value=target[k];
        if (typeof value!=="function") return value;
        return (...args)=> live() ? value.apply(target,args) : undefined;
      }
    });
  }
})();
