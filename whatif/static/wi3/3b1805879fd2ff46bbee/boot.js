// Classic defer is essential here. Alpine captures the app factory at startup.
(() => {
  const factory = window.app;
  if (!factory || !window.wi3Temporal) throw Error("Time Machine dependencies unavailable");
  const {gate, pref} = window.wiGate;
  const router = import("./router.js");
  const cloudMerge = import("./shell/cloud_merge.js");
  const accountIsoMod = import("./shell/wi3_account_isolation_and_sync.js").catch(() => null);
  const ownRecoveryMod = import("./shell/wi3_own_recovery_hook.js").catch(() => null);
  const piiGuardMod = import("./shell/wi3_pii_share_and_telemetry_guard.js").catch(() => null);
  const tmModernMod = import("./time/index.js").catch(() => null);
  const receiptMod = import("./receipt/index.js").catch(() => null);

  const W1_DATA_LANGS = ["en", "zh", "vi", "id"];
  const W1_STARTER_CASE_IDS = ["brick_cafe", "startup", "career"];
  const W1_VI_V3_PILOTS = new Set(["ai_pivot", "ldr_move", "buy_rent"]);
  const W1_STORE_KEY = "wi5";

  function resolveBootW1Urls(lang, name, v) {
    const l = W1_DATA_LANGS.includes(lang) ? lang : "en";
    if (l === "id") {
      return [`static/data/id/${name}.json${v}`, `static/data/en/${name}.json${v}`];
    }
    if (l === "vi") {
      return W1_VI_V3_PILOTS.has(name)
        ? [`static/data/vi_v3/${name}.json${v}`, `static/data/vi/${name}.json${v}`, `static/data/en/${name}.json${v}`]
        : [`static/data/vi/${name}.json${v}`, `static/data/en/${name}.json${v}`];
    }
    if (l === "zh") {
      return [`static/data/zh/${name}.json${v}`, `static/data/en/${name}.json${v}`];
    }
    return [`static/data/en/${name}.json${v}`];
  }

  async function fetchBootW1Json(lang, name, v) {
    for (const url of resolveBootW1Urls(lang, name, v)) {
      try {
        const r = await fetch(url);
        if (r && r.ok) return await r.json();
      } catch {
        // Try fallback URL
      }
    }
    return null;
  }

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

  function safeLocalStorage() {
    try {
      return window.localStorage || null;
    } catch {
      return null;
    }
  }

  function installColdBootZeroStorageAuthGuard() {
    const ua = window.UnfoldiaAccountV2;
    if (!ua || ua.__wi3ColdBootGuarded) return;
    ua.__wi3ColdBootGuarded = true;

    const origGetVisitorId = typeof ua.getVisitorId === "function" ? ua.getVisitorId.bind(ua) : null;
    const origCachedConfig = typeof ua.cachedConfig === "function" ? ua.cachedConfig.bind(ua) : null;
    const origGetConfig = typeof ua.getConfig === "function" ? ua.getConfig.bind(ua) : null;
    const origPreload = typeof ua.preload === "function" ? ua.preload.bind(ua) : null;
    const origRefreshMe = typeof ua.refreshMe === "function" ? ua.refreshMe.bind(ua) : null;

    let userInteracted = false;
    let memVisitor = "";
    let memCfg = null;
    let memCfgPromise = null;

    const markInteracted = () => {
      userInteracted = true;
    };

    try {
      for (const ev of ["pointerdown", "keydown", "touchstart"]) {
        window.addEventListener(ev, markInteracted, { once: true, passive: true, capture: true });
      }
    } catch {}

    function hasSessionToken() {
      try {
        if (typeof ua.getToken === "function" && ua.getToken()) return true;
      } catch {}
      const ls = safeLocalStorage();
      if (!ls) return false;
      try {
        return Boolean(ls.getItem("pe-session") || ls.getItem("unfoldia_session"));
      } catch {
        return false;
      }
    }

    function hasExistingAuthOrVisitor() {
      if (hasSessionToken()) return true;
      const ls = safeLocalStorage();
      if (!ls) return false;
      try {
        return Boolean(
          ls.getItem("pe-visitor") ||
          ls.getItem("wi_visitor")
        );
      } catch {
        return false;
      }
    }

    function hasExistingCfg() {
      const ls = safeLocalStorage();
      if (!ls) return false;
      try {
        return Boolean(ls.getItem("pe-cfg"));
      } catch {
        return false;
      }
    }

    for (const mName of [
      "setToken", "login", "loginPassword", "register", "registerAccount",
      "codeRequest", "requestCode", "verifyCode", "mountGoogleButton",
    ]) {
      if (typeof ua[mName] === "function") {
        const origFn = ua[mName].bind(ua);
        ua[mName] = (...args) => {
          userInteracted = true;
          return origFn(...args);
        };
      }
    }

    if (origGetVisitorId) {
      ua.getVisitorId = () => {
        if (userInteracted || hasExistingAuthOrVisitor()) {
          return origGetVisitorId();
        }
        if (!memVisitor) {
          memVisitor = "wi_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        }
        return memVisitor;
      };
    }

    if (origCachedConfig) {
      ua.cachedConfig = () => {
        const stored = origCachedConfig();
        if (stored && typeof stored === "object" && Object.keys(stored).length > 0) {
          return stored;
        }
        return memCfg ? Object.assign({}, memCfg) : {};
      };
    }

    if (origGetConfig) {
      ua.getConfig = () => {
        if (userInteracted || hasExistingAuthOrVisitor() || hasExistingCfg()) {
          return origGetConfig();
        }
        if (memCfg) return Promise.resolve(memCfg);
        if (!memCfgPromise) {
          const url = String(ua.ACCOUNT_URL || "") + "?config=1";
          const vid = typeof ua.getVisitorId === "function" ? ua.getVisitorId() : "wi_guest";
          memCfgPromise = fetch(url, { headers: { "x-visitor-id": vid } })
            .then((r) => r.json())
            .then((c) => {
              memCfg = c && typeof c === "object" ? c : {};
              return memCfg;
            })
            .catch((err) => {
              memCfgPromise = null;
              throw err;
            });
        }
        return memCfgPromise;
      };
    }

    if (origPreload) {
      ua.preload = () => {
        if (userInteracted || hasExistingAuthOrVisitor() || hasExistingCfg()) {
          return origPreload();
        }
        if (typeof ua.getConfig === "function") {
          ua.getConfig().catch(() => undefined);
        }
      };
    }

    if (origRefreshMe) {
      ua.refreshMe = () => {
        if (userInteracted || hasSessionToken()) {
          return origRefreshMe();
        }
        return Promise.resolve({ ok: false, user: null, quota: null });
      };
    }
  }

  installColdBootZeroStorageAuthGuard();

  window.app = function () {
    const app = factory();
    const {parse, init, dispose3d, key, recover, save, setLang, sceneFor, catList, logout} = app;
    let generation = 0, loading = 0, mounted, stage, timer;
    let initialized = false, deferred = false, staleCasesLang = false;
    let casesFullLoaded = false, catalogLangLoaded = "", catalogPromise = null;
    let tmModernMounted = false;
    let partitionMgr = null;
    let accountListenersBound = false;
    const runSignatureCache = new Map();

    function resolveCurrentW1Owner(vm) {
      try {
        const uaApi = window.UnfoldiaAccountV2;
        if (uaApi && typeof uaApi.getToken === "function" && uaApi.getToken()) {
          const u = uaApi.cachedUser?.() || uaApi.getUser?.() || vm?.ua?.user;
          if (u && u.id) return `u:${u.id}`;
        }
      } catch {}
      if (vm?.auth?.token && vm?.auth?.user?.id) {
        return `u:${vm.auth.user.id}`;
      }
      if (vm?.ua?.user?.id && (window.UnfoldiaAccountV2?.getToken?.() || vm?.auth?.token)) {
        return `u:${vm.ua.user.id}`;
      }
      try {
        const rawPe = safeLocalStorage()?.getItem("pe-session");
        if (rawPe) {
          const parsed = JSON.parse(rawPe);
          const uid = parsed?.user?.id || parsed?.id;
          if (parsed?.token && uid) return `u:${uid}`;
        }
      } catch {}
      return "guest";
    }

    function applyPartitionStore(vm, nextStore) {
      if (!vm || !nextStore || typeof nextStore !== "object") return;
      const keepLang = vm.lang || nextStore.lang || "en";
      vm.store = Object.assign({}, nextStore, { lang: keepLang });
      if (typeof vm.cpRev === "number") vm.cpRev++;
    }

    async function initSecurityAndPartition(vm) {
      const [isoApi, ownApi, mergeApi] = await Promise.all([
        accountIsoMod,
        ownRecoveryMod,
        cloudMerge.catch(() => null),
        piiGuardMod,
      ]);
      if (isoApi?.createW1PartitionManager && !partitionMgr) {
        const storageRef = safeLocalStorage();
        partitionMgr = isoApi.createW1PartitionManager({
          storage: storageRef,
          mergeFn: mergeApi?.mergeW1CloudState || null,
        });
        const initialOwner = resolveCurrentW1Owner(vm);
        const hadStoredWi5 = (() => {
          try { return Boolean(storageRef?.getItem(W1_STORE_KEY)); } catch { return false; }
        })();
        const bootstrapped = partitionMgr.bootstrap(initialOwner, vm.store);
        if (hadStoredWi5 || isoApi.hasMeaningfulW1Data?.(bootstrapped)) {
          applyPartitionStore(vm, bootstrapped);
        }
        if (!accountListenersBound) {
          accountListenersBound = true;
          const handleOwnerChange = () => {
            if (!partitionMgr) return;
            const nextOwner = resolveCurrentW1Owner(vm);
            const activeOwner = partitionMgr.getActiveOwner();
            if (nextOwner === activeOwner) return;
            const swapped = partitionMgr.transitionTo(nextOwner, vm.store);
            applyPartitionStore(vm, swapped);
            if (nextOwner === "guest") {
              isoApi.scrubSignedOutAccountCache?.(safeLocalStorage(), { clearAll: true });
            }
          };
          window.addEventListener("wi:account-change", handleOwnerChange);
          window.addEventListener("storage", (e) => {
            if (!e || !e.key || e.key === "pe-session" || e.key === "unfoldia_session") {
              handleOwnerChange();
            }
          });
        }
      }
      if (ownApi?.installV3OwnAndShareGuards) {
        ownApi.installV3OwnAndShareGuards(vm, {
          storage: safeLocalStorage(),
          getOwner: () => resolveCurrentW1Owner(vm),
        });
      }
    }

    async function ensureTmModernMounted(vm) {
      const [tmApi, rcApi] = await Promise.all([tmModernMod, receiptMod]);
      rcApi?.captureIncomingFriendChallenge?.(window.location);
      if (!vm.wiTM) return;
      if (!tmModernMounted && tmApi?.initTimeMachineModernizer) {
        tmModernMounted = true;
        tmApi.initTimeMachineModernizer(vm, {
          onOpenShareCard({ kase, run, model }) {
            if (!rcApi?.openPlayWithFriendsModal || !kase) return;
            const pathList = Array.isArray(kase.paths) ? kase.paths : [];
            const chosenIdx = Math.max(0, pathList.findIndex((p) => p.id === run?.pathId));
            const coverArt =
              Array.isArray(window.WI_W1_COVERS_PRESENT) && window.WI_W1_COVERS_PRESENT.includes(`${kase.id}.webp`)
                ? `static/assets2d/w1_covers/${encodeURIComponent(kase.id)}.webp`
                : "";
            const stakes = tmApi.getQuestionFirstStakes
              ? tmApi.getQuestionFirstStakes(kase.id, vm.lang, kase)
              : null;
            const gainItem = model?.pillars?.find((p) => p.key === "gained")?.items?.[0] || "";
            const costItem = model?.pillars?.find((p) => p.key === "paid")?.items?.[0] || "";
            rcApi.openPlayWithFriendsModal(document.body, {
              mode: "w1",
              caseId: kase.id,
              choiceIndex: chosenIdx,
              title: kase.title || kase.id,
              prompt: stakes?.question || kase.blurb || kase.title,
              artUrl: coverArt,
              options: pathList.slice(0, 4).map((p) => p.title || p.label || p.id),
              outcome: run
                ? {
                    chosenIndex: chosenIdx,
                    endingBadge: pathList[chosenIdx]?.title || model?.signatureHeader || "Decision Receipt",
                    gain: gainItem,
                    cost: costItem,
                    summary: stakes?.sacrifice || kase.blurb || "",
                  }
                : undefined,
              lang: kase.custom ? kase.lang || vm.lang : vm.lang,
              source: "w1_receipt",
            });
          },
          renderCrossModeSlot(slot, { kase, lang }) {
            if (!rcApi?.renderCrossModeShelf || !slot || !kase) return;
            rcApi.recordReceiptView?.({
              mode: "w1",
              caseId: kase.id,
              lang,
              source: "w1_receipt",
            });
            const shelf = rcApi.renderCrossModeShelf({
              fromMode: "w1",
              caseId: kase.id,
              cat: kase.cat || "",
              lang,
            });
            if (shelf) slot.appendChild(shelf);
          },
        });
      }
      // W1 Guest Friend-Challenge Play-First Banner & Post-Path Comparison
      if (rcApi && vm.route?.id) {
        const caseId = vm.route.id;
        const activeChallenge = rcApi.getActiveFriendChallenge?.(caseId);
        if (activeChallenge && ["scenario", "setup", "roads"].includes(vm.route.name)) {
          requestAnimationFrame(() => {
            const host =
              document.querySelector(".ed-detail-hero .wrap") ||
              document.querySelector(".roads-wrap") ||
              document.querySelector("main .wrap:not(.wi3-create)");
            if (host && !host.querySelector("[data-friend-challenge-id]")) {
              const banner = rcApi.renderFriendChallengeBanner?.({
                challenge: activeChallenge,
                lang: vm.lang,
              });
              if (banner) host.prepend(banner);
            }
          });
        } else if (activeChallenge && vm.route.name === "play" && vm.route.run) {
          const kase = vm.caseById?.(caseId);
          const curRun = vm.store?.runs?.[vm.route.run];
          if (kase && curRun?.pathId && Array.isArray(kase.paths)) {
            const pickIdx = kase.paths.findIndex((p) => p.id === curRun.pathId);
            if (pickIdx >= 0) {
              let wrap = null;
              const closeWrap = () => {
                if (wrap) {
                  wrap.remove();
                  wrap = null;
                }
              };
              const cmp = rcApi.resolveFriendComparison?.({
                id: caseId,
                recipientPickIndex: pickIdx,
                optionLabels: kase.paths.map((p) => p.title || p.id),
                lang: vm.lang,
                mode: "w1",
                onContinue: closeWrap,
                onCounterShare: () => {
                  closeWrap();
                  rcApi.openPlayWithFriendsModal?.(document.body, {
                    mode: "w1",
                    caseId,
                    choiceIndex: pickIdx,
                    title: kase.title || caseId,
                    prompt: kase.blurb || kase.title || caseId,
                    options: kase.paths.slice(0, 4).map((p) => p.title || p.id),
                    lang: vm.lang,
                    source: "w1_friend_counter",
                  });
                },
              });
              if (cmp?.element) {
                wrap = document.createElement("div");
                wrap.className = "wi3-receipt-modal-backdrop";
                wrap.dataset.w1FriendCompareModal = "1";
                wrap.addEventListener("click", (ev) => {
                  if (ev.target === wrap) closeWrap();
                });
                wrap.appendChild(cmp.element);
                document.body.appendChild(wrap);
              }
            }
          }
        }
      }
    }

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
      try { return safeLocalStorage()?.getItem("wi_v2_3d_off")==="1" || pref("motion")==="off"; }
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
          const rawCat = await fetchBootW1Json(dataLang, "catalog", v);
          if (Array.isArray(rawCat)) {
            vm.catalog = rawCat.map((item) => {
              if (!item || !item.cat) return item;
              const localizedCat = vm.t("cat_" + item.cat);
              return (localizedCat && localizedCat !== "cat_" + item.cat)
                ? Object.assign({}, item, { category: localizedCat })
                : item;
            });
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
        initSecurityAndPartition(this);
        ensureTmModernMounted(this);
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
          if (partitionMgr) {
            partitionMgr.saveActiveStore(this.store);
          }
          return save.call(this);
        }
      },
      logout(...args) {
        const out = typeof logout === "function" ? logout.apply(this, args) : undefined;
        if (partitionMgr) {
          const nextStore = partitionMgr.transitionTo("guest", this.store);
          applyPartitionStore(this, nextStore);
        }
        accountIsoMod.then((isoApi) => {
          isoApi?.scrubSignedOutAccountCache?.(safeLocalStorage(), { clearAll: true });
        });
        return out;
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
            if (partitionMgr) {
              partitionMgr.saveActiveStore(this.store);
            } else {
              try { safeLocalStorage()?.setItem(W1_STORE_KEY, JSON.stringify(this.store)); } catch {}
            }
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
        if (!l || this.lang === l) {
          if (this.wiTM) return setLang.call(this, l);
          return;
        }
        const next = String(l).trim().toLowerCase().slice(0, 2) || "en";
        this.lang = next;
        if (this.store && typeof this.store === "object") this.store.lang = next;
        if (this.own && !this.own.busy && !String(this.own.q || "").trim()) this.own.lang = next;
        try { safeLocalStorage()?.setItem("wi_lang", next); } catch {}
        document.documentElement.lang = next === "zh" ? "zh-Hans" : next;
        this.save();
        staleCasesLang = true;
        casesFullLoaded = false;
        catalogLangLoaded = "";
        if (this.wiTM) {
          return this.loadCases(true).then(() => this.parse());
        }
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
      async ensureCase(id) {
        if (!id) return false;
        if (!staleCasesLang && this.caseById(id)) return true;
        const v = window.WHATIF_V ? "?v=" + window.WHATIF_V : "";
        const dataLang = W1_DATA_LANGS.includes(this.lang) ? this.lang : "en";
        const data = await fetchBootW1Json(dataLang, id, v);
        if (!data) return false;
        this.cases = Object.assign({}, this.cases, { [id]: data });
        return true;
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
        staleCasesLang = false;
        const keepLangCases = (!hadStaleLang && this.cases && typeof this.cases === "object")
          ? Object.assign({}, this.cases)
          : {};
        const activeCaseId = this.route?.id || null;
        const dataLang = W1_DATA_LANGS.includes(this.lang) ? this.lang : "en";
        const v = window.WHATIF_V ? "?v=" + window.WHATIF_V : "";
        this.ready = false;
        this.loadErr = false;
        return (async () => {
          try {
            const [rawCat, starterPairs] = await Promise.all([
              fetchBootW1Json(dataLang, "catalog", v),
              Promise.all(W1_STARTER_CASE_IDS.map(async (cid) => [cid, await fetchBootW1Json(dataLang, cid, v)])),
            ]);
            if (stamp !== loading) return;
            if (Array.isArray(rawCat)) {
              catalogLangLoaded = dataLang;
              this.catalog = rawCat.map((item) => {
                if (!item || !item.cat) return item;
                const localizedCat = this.t("cat_" + item.cat);
                return (localizedCat && localizedCat !== "cat_" + item.cat)
                  ? Object.assign({}, item, { category: localizedCat })
                  : item;
              });
            }
            const out = {};
            for (const [cid, cData] of starterPairs) {
              if (!cData) throw new Error(cid);
              out[cid] = cData;
            }
            this.cases = Object.keys(keepLangCases).length > 0
              ? Object.assign({}, keepLangCases, out)
              : out;
            if (hadStaleLang && activeCaseId && !this.caseById(activeCaseId)) {
              await this.ensureCase(activeCaseId);
            }
            this.ready = true;
            this.loadErr = false;
            casesFullLoaded = true;
            if (this.wiTM && this.route.name === "world1") this.w1EnsureSel(this.w2.tl);
          } catch {
            if (stamp === loading) {
              this.loadErr = true;
            }
          }
        })();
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
        if (stamp===generation) {
          ensureTmModernMounted(this);
          if (current.name==="world1") temporal(this,stamp);
        }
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
