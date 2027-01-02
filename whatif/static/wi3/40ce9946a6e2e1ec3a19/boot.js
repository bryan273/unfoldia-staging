// Classic defer is essential here. Alpine captures the app factory at startup.
(() => {
  const factory = window.app;
  if (!factory || !window.wi3Temporal) throw Error("Time Machine dependencies unavailable");
  const {gate, pref} = window.wiGate;
  const router = import("./router.js");
  const cloudMerge = import("./shell/cloud_merge.js");

  const W1_DATA_LANGS = ["en", "zh", "vi"];
  const W1_STORE_KEY = "wi5";

  function resolveApiUrl() {
    try {
      if (typeof AI_URL === "string" && AI_URL) return AI_URL;
    } catch {}
    if (window.WHATIF_AI && window.WHATIF_AI !== "none") {
      return String(window.WHATIF_AI).replace(/\/$/, "");
    }
    return "https://wzdkroxbfrlqijbeiwpk.supabase.co/functions/v1/whatif-ai";
  }

  function resolveRegion() {
    try {
      if (typeof REGION === "string" && REGION) return REGION;
    } catch {}
    return "forceFunctionRegion=ap-southeast-1";
  }

  window.app = function () {
    const app = factory();
    const {parse, init, dispose3d, key, recover, save, loadCases, setLang, sceneFor, catList} = app;
    let generation = 0, loading = 0, mounted, stage, timer;
    let initialized = false, deferred = false, staleCasesLang = false;
    let casesFullLoaded = false, catalogLangLoaded = "", catalogPromise = null;
    const runSignatureCache = new Map();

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

    function stampRunRevisions(store) {
      if (!store || !store.runs || typeof store.runs !== "object" || Array.isArray(store.runs)) return;
      for (const [id, run] of Object.entries(store.runs)) {
        if (!run || typeof run !== "object") continue;
        const histLen = Array.isArray(run.history) ? run.history.length : (Number(run.step) || 0);
        const sig = `${run.status || ""}|${run.eventId || ""}|${histLen}|${run.updatedAt || 0}|${run.endingId || ""}`;
        const prev = runSignatureCache.get(id);
        if (prev !== undefined && prev !== sig) {
          run.rev = (Number(run.rev) || 0) + 1;
          if (!run.updatedAt) run.updatedAt = Date.now();
        } else if (prev === undefined && !Number.isFinite(Number(run.rev))) {
          run.rev = Math.max(1, histLen);
        }
        runSignatureCache.set(id, sig);
      }
    }

    function loadCatalogOnly(vm) {
      const dataLang = W1_DATA_LANGS.includes(vm.lang) ? vm.lang : "en";
      if (catalogLangLoaded === dataLang && Array.isArray(vm.catalog) && vm.catalog.length > 0) {
        vm.ready = true;
        return Promise.resolve();
      }
      if (catalogPromise && catalogLangLoaded === dataLang) return catalogPromise;
      const v = window.WHATIF_V ? "?v=" + window.WHATIF_V : "";
      catalogLangLoaded = dataLang;
      catalogPromise = (async () => {
        try {
          let catR = await fetch(`static/data/${dataLang}/catalog.json${v}`);
          if (!catR.ok && dataLang !== "en") catR = await fetch(`static/data/en/catalog.json${v}`);
          if (catR.ok) {
            const rawCat = await catR.json();
            vm.catalog = Array.isArray(rawCat) ? rawCat.map((item) => {
              if (!item || !item.cat) return item;
              const localizedCat = vm.t("cat_" + item.cat);
              return (localizedCat && localizedCat !== "cat_" + item.cat)
                ? Object.assign({}, item, { category: localizedCat })
                : item;
            }) : [];
          }
        } catch {
          // Offline or blocked /data/: keep graceful degraded catalog.
        } finally {
          vm.ready = true;
          vm.loadErr = false;
          try {
            window.dispatchEvent(new CustomEvent("wi3:w1-catalog-ready"));
          } catch {}
        }
      })();
      return catalogPromise;
    }

    Object.assign(app, window.wi3Temporal(), {
      wiTM: document.documentElement.dataset.world === "tm",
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
        if (initialized || this.wiTM) {
          stampRunRevisions(this.store);
          return save.call(this);
        }
      },
      async syncFromCloud() {
        if (!this.auth || !this.auth.token) return;
        this.auth.syncing = true;
        try {
          const url = `${resolveApiUrl()}/sync/load?${resolveRegion()}`;
          const r = await fetch(url, {
            headers: { "x-whatif-token": this.auth.token },
            cache: "no-store",
          });
          const j = await r.json().catch(() => ({}));
          if (r.status === 401) {
            this.logout();
            return;
          }
          if (j.ok && j.state) {
            const { mergeW1CloudState } = await cloudMerge;
            const merged = mergeW1CloudState(this.store, j.state);
            this.store.custom = merged.custom;
            this.store.runs = merged.runs;
            if (merged.customPaths && typeof merged.customPaths === "object") {
              this.store.customPaths = merged.customPaths;
              this.cpRev++;
            }
            this.store.contributions = merged.contributions;
            stampRunRevisions(this.store);
            try { localStorage.setItem(W1_STORE_KEY, JSON.stringify(this.store)); } catch {}
            this.auth.syncedAt = j.savedAt || new Date().toISOString();
            try {
              window.dispatchEvent(new CustomEvent("wi3:w1-synced", {
                detail: { syncedAt: this.auth.syncedAt },
              }));
            } catch {}
          }
        } catch {
          // Offline or unreachable cloud endpoint.
        }
        this.auth.syncing = false;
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
        casesFullLoaded = false;
        catalogLangLoaded = "";
        loadCatalogOnly(this);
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
      loadCases(forceAll = false) {
        // Route-first boot: defer full W1 scenario JSON fetches on Hub (#/) and Dreamlife (#/dreamlife/*).
        if (!this.wiTM && !forceAll) {
          this.ready = true;
          this.loadErr = false;
          loadCatalogOnly(this);
          return Promise.resolve();
        }
        const stamp = ++loading;
        const hadStaleLang = staleCasesLang;
        const keepLangCases = (!hadStaleLang && this.cases && typeof this.cases === "object")
          ? Object.assign({}, this.cases)
          : {};
        const activeCaseId = this.route?.id || null;
        return loadCases.call(newGuard(this, () => loading===stamp)).then(async () => {
          if (stamp===loading) {
            if (Object.keys(keepLangCases).length > 0) {
              this.cases = Object.assign({}, keepLangCases, this.cases || {});
            }
            if (hadStaleLang && activeCaseId && !this.caseById(activeCaseId)) {
              await this.ensureCase(activeCaseId);
            }
            casesFullLoaded = true;
            if (this.ready && this.wiTM && this.route.name==="world1") this.w1EnsureSel(this.w2.tl);
          }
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
          if (deferred) { deferred = false; recover.call(this); }
          const needsSingleCase = current.id && ["scenario", "setup", "voices", "roads", "play", "compare"].includes(current.name);
          if (needsSingleCase) {
            if (staleCasesLang) {
              staleCasesLang = false;
              casesFullLoaded = false;
              this.cases = {};
            }
            await this.ensureCase(current.id);
            if (current.name === "play" && current.run) {
              const kase = this.caseById(current.id);
              const existingRun = this.store?.runs?.[current.run];
              if (!existingRun) {
                if (kase) {
                  location.hash = "#/scenario/" + encodeURIComponent(current.id);
                  return;
                }
              } else if (kase && (!existingRun.pathId || !existingRun.eventId)) {
                const firstPath = Array.isArray(kase.paths) ? kase.paths[0] : null;
                if (firstPath) {
                  if (!existingRun.pathId) existingRun.pathId = firstPath.id;
                  const pathObj = kase.paths.find(p => p.id === existingRun.pathId) || firstPath;
                  if (!existingRun.eventId) existingRun.eventId = pathObj.start_event;
                  if (!existingRun.vars || typeof existingRun.vars !== "object") {
                    const vars = {};
                    for (const ind of (kase.indicators || [])) {
                      vars[ind.id] = (pathObj.start && pathObj.start[ind.id] !== undefined) ? pathObj.start[ind.id] : (ind.start ?? 50);
                    }
                    existingRun.vars = vars;
                  }
                  if (!existingRun.startVars || typeof existingRun.startVars !== "object") {
                    existingRun.startVars = Object.assign({}, existingRun.vars);
                  }
                  if (!Array.isArray(existingRun.history)) existingRun.history = [];
                  if (!Array.isArray(existingRun.flags)) existingRun.flags = [];
                  if (!existingRun.statusMap || typeof existingRun.statusMap !== "object") existingRun.statusMap = {};
                  if (!Array.isArray(existingRun.delayedQueue)) existingRun.delayedQueue = [];
                }
              }
            }
            if (!casesFullLoaded) this.loadCases(true);
          } else if (staleCasesLang || !casesFullLoaded) {
            staleCasesLang = false;
            await this.loadCases(true);
          }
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
