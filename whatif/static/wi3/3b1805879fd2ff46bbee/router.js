import {createIdentity} from "./identity.js";
import {translate, hubCopy} from "./shell/locale.js";
import {mast, syncMast, account, info} from "./shell/account.js";
import {landing,sanctuary} from "./shell/scenes.js";
import {mountPractice} from "./sandbox.js";

const config=JSON.parse(document.getElementById("wi3-registry").textContent);
const host=document.getElementById("wi3-outlet");
const header=document.getElementById("wi3-header");
const has=name=>config.ports.includes(name);
const media=Object.freeze({
  resolve(id,variant) {
    let key=id;
    if(variant==="poster") key=id+"_poster";
    else if(variant==="vtt" && !/\.(en|zh|vi)$/.test(id)){
      const lang=current?.ctx.lang?.split("-")[0];
      key=id+"."+ (["zh","vi"].includes(lang)?lang:"en");
    } else if(variant && Object.hasOwn(config.media,id+"-"+variant)) key=id+"-"+variant;
    if(!Object.hasOwn(config.media,key)) throw Error("Unavailable media");
    let record=config.media[key];
    if(variant==="webm" || variant==="mp4"){
      const source=record.sources?.find(item=>item.path.endsWith("."+variant));
      if(!source)throw Error("Unavailable film source");
      record={...record,...source};
    }
    if(variant==="vtt" && !record.path.endsWith(".vtt")) throw Error("Unavailable captions");
    const path=record.path;
    if(!path || !/^[a-z0-9_./-]+$/.test(path) || path.includes("..") || path.startsWith("/"))
      throw Error("Invalid media path");
    const url=new URL("static/assets2d/v3/3b1805879fd2ff46bbee/"+path,document.baseURI);
    if(url.origin!==location.origin)throw Error("Invalid media origin");
    return {...structuredClone(record),src:url.href};
  }
});
function importWithRetry(spec) {
  return import(spec).catch(async () => {
    await new Promise(r => setTimeout(r, 240));
    const sep = spec.includes("?") ? "&" : "?";
    return import(spec + sep + "retry=1");
  });
}
const loaders={
  catalogue:()=>importWithRetry("./catalogue/index.js"),episode:()=>importWithRetry("./episode/index.js"),
  forge:()=>importWithRetry("./forge/index.js"),studio:()=>importWithRetry("./studio/index.js"),
  retention:()=>importWithRetry("./retention/index.js")
};
const screens={library:"library",story:"story",character:"collection",collection:"collection",
  play:"play",preview:"preview",create:"create",studio:"studio"};
let identity,current,storePromise,previousHash="",prefetched=false;
let mastController=null,mastKey="";

const motionQuery=typeof matchMedia==="function"?matchMedia("(prefers-reduced-motion: reduce)"):null;
motionQuery?.addEventListener?.("change",()=>{
  const isOff=motionQuery.matches || window.wiGate?.pref?.("motion")==="off";
  document.documentElement.dataset.motion=isOff?"off":"on";
});
function navigate(hash,replace=false) {
  if(!/^#\//.test(hash))throw Error("Expected internal route");
  if(!replace){location.hash=hash;return;}
  const query=location.hash.split("?")[1];
  history.replaceState(history.state,"",hash+(query && hash==="#/"?"?"+query:""));
  return current.vm.parse();
}
function renderRouteSkeleton(view, t, lang) {
  const h = hubCopy(lang);
  const section = document.createElement("section");
  section.className = "wi3 route-skeleton";
  section.dataset.skeletonView = view || "library";
  section.setAttribute("role", "status");
  section.setAttribute("aria-live", "polite");
  section.setAttribute("aria-busy", "true");

  const bar = document.createElement("div");
  bar.className = "sk-brand-bar";
  const word = document.createElement("strong");
  word.className = "sk-wordmark";
  word.textContent = "WHAT IF?";
  const label = document.createElement("span");
  label.className = "sk-label";
  label.textContent = `${t("dl")} · ${h("skeletonLoading")}`;
  bar.append(word, label);

  const stage = document.createElement("div");
  stage.className = "sk-body";
  if (view === "play" || view === "preview") {
    stage.innerHTML =
      '<div class="sk-stage-16x9 sk-shimmer"></div>' +
      '<div class="sk-caption-box">' +
      '<div class="sk-line sk-line-lg sk-shimmer"></div>' +
      '<div class="sk-line sk-line-md sk-shimmer"></div>' +
      '<div class="sk-actions"><span class="sk-pill sk-shimmer"></span><span class="sk-pill sk-shimmer"></span></div>' +
      '</div>';
  } else if (view === "story") {
    stage.innerHTML =
      '<div class="sk-dossier">' +
      '<div class="sk-dossier-art sk-shimmer"></div>' +
      '<div class="sk-dossier-copy">' +
      '<div class="sk-line sk-line-sm sk-shimmer"></div>' +
      '<div class="sk-line sk-line-lg sk-shimmer"></div>' +
      '<div class="sk-line sk-line-md sk-shimmer"></div>' +
      '<div class="sk-pill sk-shimmer"></div>' +
      '</div></div>';
  } else {
    stage.innerHTML =
      '<div class="sk-grid">' +
      '<div class="sk-card sk-shimmer"></div>'.repeat(6) +
      '</div>';
  }

  section.append(bar, stage);
  return section;
}

function unavailable(ctx, message) {
  host.dataset.phase="unavailable";
  const section=document.createElement("section"), title=document.createElement("h1");
  const back=document.createElement("a"),detail=document.createElement("p");
  section.className="wi3 unavailable";
  title.textContent=ctx.t("unavailable");detail.textContent=message;
  back.href="#/";back.textContent="What If?";back.className="action";
  section.append(title,detail,back);host.replaceChildren(section);
}
function clearMast() {
  mastController?.abort();
  mastController=null;
  mastKey="";
  header.replaceChildren();
}
function closePage() {
  current?.dispose?.();
  current?.controller.abort();
  host.replaceChildren();
}
function scheduleIdlePrefetch() {
  if (prefetched) return;
  prefetched = true;
  const run = () => {
    loaders.catalogue().catch(() => {});
    import("./catalogue/stories/w2_loader.js").then(m => m.loadW2Index?.()).catch(() => {});
  };
  if (typeof requestIdleCallback === "function") requestIdleCallback(run, { timeout: 1200 });
  else setTimeout(run, 150);
}
export function route(vm,r,hash) {
  if(!identity) {
    identity=createIdentity(vm);
    identity.subscribe(()=>{
      storePromise=null;
      if(!current || current.r.name==="intro")return;
      if(vm.ua.open)vm.closeUaModal();
      route(vm,current.r,current.hash);
    });
  }
  const snapId = identity.snapshot();
  const key=[r.name,r.id,r.run,hash,vm.lang,snapId.epoch,snapId.status].join("|");
  if(current?.key===key)return current.ctx;
  // Pages that can re-render text in place (Story 03) keep their progress
  // when only the language changed.
  const sameRouteIgnoreLang=current && current.key.split("|").filter((_,i)=>i!==4).join("|")===key.split("|").filter((_,i)=>i!==4).join("|");
  if(sameRouteIgnoreLang && current?.relang){
    current.key=key;current.relang(vm.lang);return current.ctx;
  }
  if(sameRouteIgnoreLang && current?.mounting){
    current.key=key;current.pendingLang=vm.lang;return current.ctx;
  }
  if(current?.hash && current.hash!==hash) previousHash=current.hash;
  closePage();
  const controller=new AbortController(),signal=controller.signal;
  const page=current={vm,r,hash,key,controller,mounting:true,pendingLang:null};
  const t=translate(vm);
  const view=r.name==="dreamlife" ? screens[r.id]||"lobby" :
    r.world==="tm"?"tm":r.name==="store"?"pricing":r.name;
  host.dataset.view=view;
  host.dataset.phase="loading";
  host.hidden=r.world==="tm";
  if(!host.hidden) window.scrollTo(0,0);
  const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches || window.wiGate.pref("motion")==="off";
  document.documentElement.dataset.motion=reduced()?"off":"on";
  function openDialog(kind,payload,returnEl=document.activeElement) {
    if(signal.aborted || document.querySelector("dialog[open]") || vm.ua.open)return;
    if(kind==="practice" && payload && (payload==="tm" || ctx.canPractice)) {
      return mountPractice(document.body,payload,Object.freeze({...ctx,returnEl,store:undefined}));
    }
    info(ctx,kind,payload,returnEl);
  }
  const ctx=page.ctx=Object.freeze({identity,media,t,signal,navigate,openDialog,reduced,vm,
    canPractice:has("episode/reducer") && has("catalogue/packages"), lang:vm.lang,
    get prevHash(){return previousHash;},
    setLang:l=>vm.setLang(l)});

  // Open IndexedDB store eagerly when identity is ready (non-blocking for Home)
  if(has("episode/store") && ["guest","verified"].includes(snapId.status)
      && !["intro","practice"].includes(view) && r.id!=="preview"){
    const epoch=snapId.epoch;
    storePromise??=import("./episode/store.js").then(m=>{
      if(epoch!==identity.snapshot().epoch)return null;
      return m.openStore(identity,{mode:"device",media});
    });
  }

  // Persistent #wi3-header across Hub, World 01, Account, and Dreamlife Catalogue views.
  const showMast = view !== "intro" && !["play","studio","preview"].includes(view);
  if (!showMast) {
    clearMast();
  } else {
    const nextMastKey = [vm.lang, snapId.epoch, snapId.status, snapId.name || ""].join("|");
    if (mastKey !== nextMastKey || !header.querySelector(".wi3.mast")) {
      clearMast();
      mastController = new AbortController();
      mastKey = nextMastKey;
      const mastCtx = Object.freeze({ ...ctx, signal: mastController.signal });
      mast(header, vm, mastCtx, storePromise);
    } else {
      syncMast(header, hash, vm, storePromise);
    }
  }

  async function mount() {
    let context=ctx;
    if (!["intro","tm","home"].includes(view) && identity.snapshot().pending) {
      host.replaceChildren(renderRouteSkeleton(view, t, vm.lang));
      return;
    }
    if (r.name === "dreamlife") {
      host.replaceChildren(renderRouteSkeleton(view, t, vm.lang));
    }
    if(storePromise && view!=="home" && view!=="intro" && view!=="tm" && r.id!=="preview"){
      const store=await storePromise.catch(()=>null);
      if(signal.aborted)return;
      context=Object.freeze({...ctx,store});
    }
    if(view==="intro")sanctuary(host,ctx);
    else if(view==="home"){
      landing(host,r.intent,ctx,storePromise);
      scheduleIdlePrefetch();
    }
    else if(r.world==="account")account(host,vm,r,context);
    else if(r.world==="retention") {
      host.replaceChildren(renderRouteSkeleton(view, t, vm.lang));
      const mod=await loaders.retention();
      if(signal.aborted)return;
      const slot=document.createElement("div");host.replaceChildren(slot);
      const dispose=await mod.mount(slot,{tab:view,id:r.id,run:r.run},context);
      if(signal.aborted){dispose?.();return;}
      page.dispose=dispose;
      if(typeof dispose?.relang==="function"){
        page.relang=dispose.relang;
        if(page.pendingLang){
          const pl=page.pendingLang;
          page.pendingLang=null;
          page.relang(pl);
        }
      }
    }
    else if(r.name==="dreamlife") {
      const module=({play:"episode",create:"forge",studio:"studio",preview:"studio"})[view]||"catalogue";
      if(!has(module+"/index") || (r.id && !Object.hasOwn(screens,r.id)))
        return unavailable(ctx,t("dl")+" · "+t("unavailable"));
      const mod=await loaders[module]();
      if(signal.aborted)return;
      const slot=document.createElement("div");host.replaceChildren(slot);
      const chapterId=view==="preview"?hash.split("?")[0].split("/")[4]:null;
      const dispose=await mod.mount(slot,{name:view,id:r.run,chapterId},context);
      if(signal.aborted){dispose?.();return;}
      page.dispose=dispose;
      if(typeof dispose?.relang==="function"){
        page.relang=dispose.relang;
        if(page.pendingLang){
          const pl=page.pendingLang;
          page.pendingLang=null;
          page.relang(pl);
        }
      }
    }
    page.mounting=false;
    // Mark ready immediately without blocking on image.decode() or font loading.
    if(!signal.aborted && host.dataset.phase==="loading")host.dataset.phase="ready";
  }
  mount().catch(()=>{if(!signal.aborted) unavailable(ctx,t("retry"));});
  return ctx;
}
