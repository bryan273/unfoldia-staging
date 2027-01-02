import {template} from "./scenes.js";
import {words,allowanceLines} from "../catalogue/quota.js";
import {firstClass,languageNames,langQuick,hubCopy} from "./locale.js";
import {getCachedW2Index,loadW2Index} from "../catalogue/stories/w2_loader.js";

function formatNavDl(h, idx) {
  const base = h("navDl");
  const count = Array.isArray(idx?.stories) ? idx.stories.length : 0;
  if (count > 0 && idx?.stagingFiltered) {
    return String(base).replace(/\b90\b/g, String(count));
  }
  return base;
}

function applyNavDl(bar, h, idx) {
  const label = formatNavDl(h, idx);
  for (const node of bar.querySelectorAll('[data-nav="dreamlife"], [data-nav-dl]')) {
    node.textContent = label;
  }
}

function el(tag,text) {
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  return node;
}
function action(label,to) {
  const node=el(typeof to==="string"?"a":"button",label);
  if(typeof to==="string")node.href=to;
  else node.onclick=to;
  return node;
}
function settings(vm,ctx) {
  const {t}=ctx;
  const label=el("label",t("language")),lang=el("select");
  lang.id="lang";
  // VI / EN / ZH / ID first, then the other interface languages.
  const main=document.createElement("optgroup"),more=document.createElement("optgroup");
  main.label=t("language");more.label="+";
  for(const id of firstClass)main.append(new Option(languageNames[id],id));
  for(const id of Object.keys(languageNames).filter(id=>!firstClass.includes(id)))
    more.append(new Option(languageNames[id],id));
  lang.append(main,more);
  lang.value=vm.lang;
  lang.onchange=()=>vm.setLang(lang.value);
  label.append(lang);
  const toggle=(name,get,set)=>{
    const b=action(name,()=>{set(!get());render();});
    function render(){b.ariaPressed=String(get());b.textContent=(get()?"✓ ":"")+name;}
    render();return b;
  };
  const {pref}=window.wiGate;
  return [label,toggle(t("sound"),()=>vm.soundOn,()=>vm.toggleSound()),
    toggle(t("motion"),ctx.reduced,value=>{
      pref("motion",value?"off":"on");document.documentElement.dataset.motion=ctx.reduced()?"off":"on";
    }),toggle("3D",()=>{try{return localStorage.getItem("wi_v2_3d_off")!=="1";}catch{return false;}},
      value=>{try{localStorage.setItem("wi_v2_3d_off",value?"0":"1");}catch{}})];
}
function sign(vm,ctx) {
  const state=ctx.identity.snapshot();
  if(state.status==="unavailable")return action(ctx.t("retry"),ctx.identity.verify);
  if(state.status==="pending")return el("span",ctx.t("account")+" ...");
  if(state.status==="verified")return action(vm.vt("ua_signout"),ctx.identity.signOut);
  const b=action(ctx.t("sign"),()=>vm.openUaModal());
  b.dataset.wiSigninBtn="";
  return b;
}

function retentionNavLabel(lang) {
  const code = String(lang || "en").slice(0, 2);
  if (code === "vi") return "Daily & Kho";
  if (code === "id") return "Daily & Brankas";
  if (code === "zh") return "每日与宝库";
  return "Daily & Vault";
}

function passportNavLabel(lang) {
  const code = String(lang || "en").slice(0, 2);
  if (code === "vi") return "Hộ Chiếu Quyết Định";
  if (code === "id") return "Paspor Keputusan";
  if (code === "zh") return "抉择护照";
  return "Decision Passport";
}

export function syncMast(host, hash, vm, storePromise) {
  const bar = host?.querySelector(".wi3.mast");
  if (!bar) return;
  const h = hubCopy(vm?.lang || document.documentElement.lang || "en");
  const clean = (hash || "#/").split("?")[0];
  const isCg = (hash || "").includes("tab=cg");
  let active = "home";
  if (isCg) active = "cg";
  else if (clean.startsWith("#/daily") || clean.startsWith("#/passport") || clean.startsWith("#/vault")) active = "retention";
  else if (clean.startsWith("#/world1") || clean.startsWith("#/scenario") || clean.startsWith("#/play") || clean.startsWith("#/saves")) active = "world1";
  else if (clean.startsWith("#/explore") || clean.startsWith("#/category") || clean.startsWith("#/own")) active = "explore";
  else if (clean.startsWith("#/dreamlife")) active = "dreamlife";
  else if (clean === "#/" || clean === "#" || clean === "") active = "home";
  else active = "";

  for (const a of bar.querySelectorAll(".mast-rail a[data-nav]")) {
    if (a.dataset.nav === active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }

  const cachedW2 = getCachedW2Index();
  applyNavDl(bar, h, cachedW2);
  loadW2Index().then(idx => {
    if (!bar.isConnected) return;
    applyNavDl(bar, h, idx);
  }).catch(() => {});

  const coinsEl = bar.querySelector("[data-mast-coins]");
  if (coinsEl) {
    if (!coinsEl.textContent) coinsEl.textContent = h("navCoins");
    storePromise?.then(store => store?.peek?.() || store?.read?.()).then(snap => {
      if (!coinsEl.isConnected || snap?.balance == null) return;
      coinsEl.textContent = `${snap.balance} ${h("navCoins")}`;
    }).catch(() => {});
  }
}

export function mast(host,vm,ctx,storePromise) {
  const {t,signal,identity}=ctx;
  const h=hubCopy(vm.lang);
  const bar=template("mast"),find=s=>bar.querySelector(s);
  host.replaceChildren(bar);
  const burger=find(".burger"),profile=find("[data-profile-menu]"),panel=find("#profile-panel");
  const mobile=find("#mobile-nav"),help=find("[data-tutorial-btn]");
  const name=identity.snapshot().name;

  find(".brand-sub").textContent=h("brandSub");
  find('[data-nav="home"]').textContent=h("navHome");
  find('[data-nav="world1"]').textContent=h("navTm");
  find('[data-nav="dreamlife"]').textContent=h("navDl");
  find('[data-nav="cg"]').textContent=h("navCg");
  find('[data-nav="explore"]').textContent=h("navExplore");
  const rail = find(".mast-rail");
  if (rail && !rail.querySelector('[data-nav="retention"]')) {
    const retLink = action(retentionNavLabel(vm.lang), "#/daily");
    retLink.dataset.nav = "retention";
    rail.append(retLink);
  }

  profile.ariaLabel=t("account");
  profile.textContent=name?Array.from(name)[0].toUpperCase():"";
  burger.ariaLabel=t("menu");mobile.ariaLabel=t("menu");panel.ariaLabel=t("account");
  help.textContent=h("navTour");
  help.onclick=()=>ctx.openDialog("practice",null,help);

  const langSlot=find(".mast-lang-slot");
  if(langSlot) langSlot.append(langQuick(vm.lang,l=>vm.setLang(l),t("language")));

  const mobileDl = action(formatNavDl(h, getCachedW2Index()), "#/dreamlife/library");
  mobileDl.dataset.navDl = "";
  mobile.append(
    action(h("navHome"),"#/"),
    action(h("navTm"),"#/world1"),
    mobileDl,
    action(h("navCg"),"#/dreamlife/collection?tab=cg"),
    action(retentionNavLabel(vm.lang),"#/daily"),
    action(passportNavLabel(vm.lang),"#/passport"),
    action(h("navExplore"),"#/explore"),
    el("hr"),
    action(h("navDoors"),"#/intro"),
    action(t("settings"),"#/account/settings"),
    langQuick(vm.lang,l=>vm.setLang(l),t("language")),
  );

  const toggle3d = () => {
    const get = () => { try { return localStorage.getItem("wi_v2_3d_off") !== "1"; } catch { return false; } };
    const b = action("", () => {
      try { localStorage.setItem("wi_v2_3d_off", get() ? "1" : "0"); } catch {}
      paint();
      location.reload();
    });
    const paint = () => {
      const on = get();
      b.ariaPressed = String(on);
      b.textContent = (on ? "✓ " : "") + h("nav3dToggle");
    };
    paint();
    return b;
  };

  const panelDl = action(formatNavDl(h, getCachedW2Index()), "#/dreamlife/library");
  panelDl.dataset.navDl = "";
  panel.append(
    action(name||t("account"),"#/account"),
    sign(vm,ctx),
    el("hr"),
    panelDl,
    action(h("navSavedCg"),"#/dreamlife/collection?tab=cg"),
    action(retentionNavLabel(vm.lang),"#/daily"),
    action(passportNavLabel(vm.lang),"#/passport"),
    action(t("timelines"),"#/saves"),
    action(t("pricing"),"#/pricing"),
    el("hr"),
    toggle3d(),
    action(t("settings"),"#/account/settings"),
    action(h("navTour"),()=>ctx.openDialog("practice",null,profile)),
    action(h("navDoors"),"#/intro"),
    action(t("knowledge"),()=>ctx.openDialog("knowledge",null,profile)),
    langQuick(vm.lang,l=>vm.setLang(l),t("language")),
  );

  let opener;
  function close(focus=false) {
    panel.hidden=mobile.hidden=true;
    profile.ariaExpanded=burger.ariaExpanded="false";
    if(focus)opener?.focus();
    opener=null;
  }
  for(const [button,menu] of [[profile,panel],[burger,mobile]]){
    button.onclick=()=>{
      const show=menu.hidden;close();
      if(show){opener=button;menu.hidden=false;button.ariaExpanded="true";menu.querySelector("a,button")?.focus();}
    };
    menu.addEventListener("click",e=>{if(e.target.closest("a,button"))close();},true);
  }
  document.addEventListener("click",e=>{if(!bar.contains(e.target))close();},{signal});
  document.addEventListener("focusin",e=>{if(!bar.contains(e.target))close();},{signal});
  document.addEventListener("keydown",e=>{if(e.key==="Escape" && opener){e.preventDefault();close(true);}},{signal});
  const stop=vm.$watch("ua.open",open=>{
    for(const el of [host,document.getElementById("main"),document.querySelector(".foot"),document.querySelector("body>.skip")])
      if(el)el.inert=open;
    if(open) {
      vm.$nextTick(()=>document.querySelector("[data-wi-auth-modal] button")?.focus());
    } else profile.focus();
  });
  signal.addEventListener("abort",()=>{
    stop?.();
    for(const el of document.querySelectorAll("#wi3-header,main,.foot,body>.skip"))el.inert=false;
  });
  syncMast(host, location.hash, vm, storePromise);
}
export function account(host,vm,r,ctx) {
  const {t,identity}=ctx;
  const page=el("section"),head=el("header"),nav=el("nav"),section=el("section");
  page.className="wi3 account";
  const title=r.name==="account"?t("account"):t("pricing");
  head.append(el("h1",title),sign(vm,ctx));
  nav.ariaLabel=t("account");
  for(const [key,url] of Object.entries({account:"account",settings:"account/settings",pricing:"pricing",
    timelines:"saves",saved:"dreamlife/collection",help:"account/help"}))nav.append(action(t(key),"#/"+url));
  const activity=el("ul"),actions=el("div"),heading=el("h2");
  heading.id="section-title";activity.className="activity";actions.className="actions";
  section.setAttribute("aria-labelledby",heading.id);
  const row=text=>activity.append(el("li",text));
  if(r.id==="settings"){
    heading.textContent=t("settings");
    actions.append(...settings(vm,ctx));
  } else if (r.name!=="account" || r.id==="coins"){
    heading.textContent="Dream Life";
    const fallback=()=>{
      row("Sample access only. Purchases and account entitlements are unavailable.");
      row("Practice is free. Only a first chapter opening can count toward a daily limit. A local allowance resets at local midnight.");
      row("Wallet and receipts are unavailable on this device.");
    };
    if(ctx.store?.read){
      ctx.store.read().then(v=>{
        if(ctx.signal.aborted)return;
        if(!v?.demo || v.balance==null)return fallback();
        const w=words();
        row(w.coins(v.balance)+". "+w.coinsNote);
        row("Wardrobe looks cost 5, 10 or 20 Demo coins. Looks are cosmetic. Your choices and ending stay the same.");
        for(const line of allowanceLines(v))row(line);
        const receipts=el("ul");receipts.className="receipts";
        for(const x of [...(v.ledger||[])].reverse().slice(0,10)){
          const when=new Date(x.time);
          receipts.append(el("li",(x.amount>0?"+":"")+x.amount+" · "+(x.reason==="demo_starter"?"Starter demo coins":
            x.reason==="stage_qa_grant"?"Staging tester coins":
            ({gala_outfit_tier5:"Evening look",gala_outfit_tier10:"Gilded look",gala_outfit_tier20:"Constellation look"})[x.sku]||"Wardrobe look")
            +" · "+x.after+" left"+(isNaN(when)?"":" · "+when.toLocaleString(document.documentElement.lang||"en"))));
        }
        if(receipts.children.length)section.insertBefore(receipts,actions);
      },fallback);
    } else fallback();
    actions.append(action("Legacy store and codes · V2","../v2/#/store"));
  } else {
    heading.textContent=identity.snapshot().name || t("account");
    row("Time Machine saves belong to this browser. Other people using it may see them.");
    row("Switch accounts by signing out, then signing in again.");
    actions.append(action("Legacy gallery · V2","../v2/#/account/gallery"),
      action("Legacy profile and codes · V2","../v2/#/account"),
      action(t("knowledge"),()=>ctx.openDialog("knowledge")));
  }
  actions.append(action(t("replay"),()=>ctx.openDialog("practice")),action(t("change"),"#/intro"),
    action("whatif@unfoldialab.com","mailto:whatif@unfoldialab.com"));
  section.append(heading,activity,actions);
  page.append(head,nav,section);host.replaceChildren(page);
}
export function show(dialog,ctx,returnEl,dispose=()=>{}) {
  const y=window.scrollY;
  function close(){
    if(dialog.open)dialog.close();
    if(!dialog.isConnected)return;
    dialog.remove();dispose();ctx.signal.removeEventListener("abort",close);
    if(!ctx.signal.aborted){window.scrollTo(0,y);returnEl?.focus({preventScroll:true});}
    window.__WI_3D_PAUSED=false;window.wiRefresh3dPause?.();
  }
  dialog.oncancel=e=>{e.preventDefault();close();};
  dialog.onclose=close;
  dialog.addEventListener("click",e=>{
    if(e.target!==dialog)return;
    const b=dialog.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close();
  });
  ctx.signal.addEventListener("abort",close,{once:true});
  window.__WI_3D_PAUSED=true;window.wiRefresh3dPause?.();
  dialog.showModal();
  return close;
}
export function info(ctx,kind,payload,returnEl) {
  const {t}=ctx, dialog=el("dialog"),heading=el("h2");
  dialog.className="wi3 guide";heading.id="guide-title";dialog.setAttribute("aria-labelledby",heading.id);
  dialog.append(heading);
  if(kind==="knowledge"){
    heading.textContent=t("knowledge");
    dialog.append(el("p","Sourced experiences link to their authors on Zhihu. AI synthesis summarizes patterns. Reasoned bridges connect those patterns to a choice. Hypothetical scenarios use simulation indices. They cannot predict your result."));
  } else if(kind==="allowance" && payload && Number.isSafeInteger(payload.remaining)){
    heading.textContent=words().title;
    for(const line of allowanceLines(payload))dialog.append(el("p",line));
  } else if(kind==="practice" && !payload){
    heading.textContent=t("help");
    for(const track of ["tm","dl"])dialog.append(action(t(track),()=>{
      close();ctx.openDialog("practice",track,returnEl);
    }));
  } else {
    heading.textContent=t("unavailable");
    dialog.append(el("p",kind==="practice"?"Dream Life practice needs the episode engine. You can browse the stories now.":"This action requires a connected story store."));
    if(kind==="practice")dialog.append(action(t("stories"),"#/dreamlife"));
  }
  dialog.append(action(t("close"),()=>close()));
  document.body.append(dialog);
  const close=show(dialog,ctx,returnEl);
}
