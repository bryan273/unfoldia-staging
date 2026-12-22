import {langQuick} from "./locale.js";
import {META, pick} from "../catalogue/stories/story03_loader.js";
import {s03t} from "../episode/s03_copy.js";

function featured(lang) {
  const link = document.createElement("a");
  link.className = "court-entry";
  link.href = "#/dreamlife/story/story03";
  const title = document.createElement("strong");
  title.textContent = pick(META.title, lang);
  const label = document.createElement("small");
  label.textContent = s03t(lang)("Featured");
  link.append(label, title);
  return link;
}

export const template=name=>document.getElementById("wi3-"+name).content.firstElementChild.cloneNode(true);
const px=x=>x+"px";
const colors=["210,176,255","255,207,115","135,214,255"];
function fallback(root,boxes,retry,t) {
  const ns="http://www.w3.org/2000/svg";
  root.querySelector(".vaults")?.remove();
  const svg=document.createElementNS(ns,"svg");
  svg.classList.add("vaults");
  svg.setAttribute("aria-hidden","true");
  boxes.forEach(({x,y,w,h},i)=>{
    for(let k=3;k>=0;k--){
      const p=document.createElementNS(ns,"path"), r=w/2+k*4;
      p.setAttribute("d","M"+(x-r)+" "+(y+h)+"V"+(y+w/2)+"a"+r+" "+r+" 0 0 1 "+2*r+" 0V"+(y+h)+"Z");
      p.setAttribute("stroke","rgb("+colors[i]+")");
      p.setAttribute("fill",k?"#100f13":"rgba("+colors[i]+",.13)");
      p.setAttribute("stroke-opacity",1-k*.26);
      svg.append(p);
    }
  });
  root.prepend(svg);
  let btn=root.querySelector(".retry");
  if(!btn){
    btn=document.createElement("button"); btn.className="retry hud";
    btn.textContent=t("retry");root.append(btn);
  }
  btn.onclick=retry;
}

export function sanctuary(host,{t,media,signal,navigate,reduced,lang,setLang}) {
  const root=template("intro"), img=root.querySelector("img"), canvas=root.querySelector("canvas");
  const buttons=[...root.querySelectorAll("[data-intent]")];
  const skip=root.querySelector(".skip-intro");
  host.replaceChildren(root);
  root.querySelector("h1").textContent=t("intent");
  root.querySelector("nav").ariaLabel=t("intent");
  skip.textContent=t("skip");
  const story = featured(lang);
  story.onclick = () => window.wiGate.choose("fiction");
  root.append(story);
  if (setLang) root.append(langQuick(lang, setLang, t("language")));
  let ctx, boxes=[], active=-1, selected=false, src, raf, timeout, failed=false;
  try {ctx=canvas.getContext("2d");} catch {}
  const intensity=[0,0,0];
  function paint(now=0) {
    if (!ctx || signal.aborted || document.hidden) return;
    const d=Math.min(1.5,devicePixelRatio);
    ctx.setTransform(d,0,0,d,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    boxes.forEach(({x,y,w,h},i)=>{
      const base=i===1?.16:.10;
      intensity[i]+=Math.max(-.018,Math.min(.018,(i===active?.26:base)-intensity[i]));
      function glow(cy,rx,ry,a) {
        ctx.save();ctx.translate(x,cy);ctx.scale(rx,ry);
        const g=ctx.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,"rgba("+colors[i]+","+a+")");g.addColorStop(1,"rgba("+colors[i]+",0)");
        ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
      }
      glow(y+.55*h,.575*w,.6*h,intensity[i]);
      glow(y+h,w,.12*h,intensity[i]*(1+.03*Math.sin(now*Math.PI/3000)));
      const count=innerWidth<760?8:innerWidth<1200?16:24;
      ctx.fillStyle="rgba("+colors[i]+",.62)";
      for(let j=i;j<count;j+=3)ctx.fillRect(x+w*.43*Math.sin(j*42),y+h*(1-(j*.357+now/11000)%1),1.4,1.4);
    });
    if (!reduced()) raf=requestAnimationFrame(paint);
  }
  function refresh(){cancelAnimationFrame(raf);paint();}
  function layout(force=false) {
    if(signal.aborted)return;
    const W=root.clientWidth,H=root.clientHeight;
    const family=W/H>.82?"wide":W/H<.59?"phone":"tablet";
    const art=media.resolve("shell.doors-"+family);
    if (src!==art.src || force===true) {
      src=art.src;failed=false;
      img.onerror=()=>{failed=true;img.hidden=true;layout();};
      img.onload=()=>{failed=false;img.hidden=false;root.querySelector(".vaults")?.remove();
        root.querySelector(".retry")?.remove();layout();};
      img.src=src;
    }
    const [sw,sh]=art.size, bounds=["amethyst","gold","sapphire"].map(k=>art.criticalBoxes[k]);
    const cover=Math.max(W/sw,H/sh);
    const heading=root.querySelector("h1");
    const clearTop=Math.max(H*.11,heading.offsetTop+heading.offsetHeight+8);
    const s=Math.min(cover,(W-20)/(sw*(1-2*bounds[0][0])),(H-2*clearTop)/(sh*(1-2*bounds[1][1])));
    const ox=(W-sw*s)/2,oy=(H-sh*s)/2;
    Object.assign(img.style,{width:px(sw*s),height:px(sh*s),left:px(ox),top:px(oy)});
    root.style.backgroundImage=s<cover?"url("+media.resolve("shell.doors-"+family+"-edge").src+")":"";
    boxes=bounds.map(([l,u,r,b])=>({x:ox+(l+r)*sw*s/2,y:oy+u*sh*s,w:(r-l)*sw*s,h:(b-u)*sh*s}));
    const floor=boxes[0].y+boxes[0].h;
    const plaque=Math.max(floor+20,Math.min(H*(family==="wide"?.72:.67),H-(H<540?65:141)));
    buttons.forEach((btn,i)=>{
      const {x,y,w,h}=boxes[i];
      const width=Math.min(W<760?112:W<1200?220:260,2*Math.min(x,W-x,(boxes[1].x-boxes[0].x)/2)-8);
      Object.assign(btn.style,{left:px(x-w/2),top:px(y),width:px(w),height:px(h)});
      Object.assign(btn.lastElementChild.style,{top:px(plaque-y),width:px(width)});
    });
    if(failed)fallback(root,boxes,()=>layout(true),t);
    const d=Math.min(1.5,devicePixelRatio);
    canvas.width=W*d;canvas.height=H*d;refresh();
  }
  function activate(i) {
    if(selected || signal.aborted)return;
    selected=true;active=i;
    const intent=buttons[i]?.dataset.intent||"both";
    let done=false;
    function finish(){
      if (signal.aborted || done || document.documentElement.dataset.world!=="doors")return;
      done=true;window.wiGate.choose(intent);navigate("#/",true);
    }
    if(reduced() || i<0) return finish();
    host.dataset.phase="passing";
    const {x,y,h}=boxes[i];
    root.style.transformOrigin=px(x)+" "+px(y+h/2);
    timeout=setTimeout(finish,710);
    const motion=root.animate([{transform:"scale(1)",opacity:1,offset:0},{transform:"scale(1)",offset:.25},
      {opacity:1,offset:.65625},{transform:"scale(1.14)",offset:.8125},{transform:"scale(1.14)",opacity:0}],
      {duration:640,fill:"forwards"});
    motion.onfinish=finish;
    signal.addEventListener("abort",()=>motion.cancel(),{once:true});
  }
  buttons.forEach((btn,i)=>{
    btn.lastChild.firstChild.textContent=t(btn.dataset.intent);
    btn.querySelector("small").textContent=t(["cost","see","story"][i]);
    for(const name of ["focus","pointerenter"])btn.addEventListener(name,()=>{if(!selected)active=i;});
    for(const name of ["blur","pointerleave"])btn.addEventListener(name,()=>{if(!selected)active=-1;});
    btn.onclick=e=>{
      const target=document.elementFromPoint(e.clientX,e.clientY);
      if (!e.detail || btn.contains(target)) activate(i);
    };
  });
  skip.onclick=()=>activate(-1);
  layout();document.fonts.ready.then(layout);
  for(const source of [window,window.visualViewport].filter(Boolean))source.addEventListener("resize",layout,{signal});
  document.addEventListener("visibilitychange",refresh,{signal});
  signal.addEventListener("abort",()=>{clearTimeout(timeout);cancelAnimationFrame(raf);});
}

function buildS03ResumeHero(palace, lang) {
  if (!palace || typeof palace !== "object" || !Number.isInteger(palace.chapter) || palace.chapter < 1) return null;
  if (!["active", "chapter_end", "completed"].includes(palace.status)) return null;
  const st = s03t(lang);
  const completedEnding = palace.status === "completed" && !!palace.flags?.ENDING;
  const chapterBoundary = !completedEnding && (palace.status === "chapter_end" || (palace.status === "completed" && palace.chapter === 22));
  const eyebrowText = completedEnding
    ? st("The end")
    : chapterBoundary
      ? st("Chapter complete")
      : st("Resume story");
  const ctaText = completedEnding
    ? st("Receipt")
    : chapterBoundary
      ? st("Chapter complete badge", { n: Math.min(45, palace.chapter + 1) })
      : st("Continue Chapter {n}", { n: palace.chapter });

  const card = document.createElement("aside");
  card.className = "s03-resume-hero";
  card.dataset.status = completedEnding ? "completed" : chapterBoundary ? "chapter_end" : "active";
  card.setAttribute("aria-label", eyebrowText);

  const thumb = document.createElement("div");
  thumb.className = "s03-resume-art";
  if (typeof palace.mcId === "string" && /^MC_[FM]0[1-4]$/.test(palace.mcId)) {
    const avatar = document.createElement("img");
    avatar.className = "s03-resume-mc";
    avatar.alt = "";
    avatar.decoding = "async";
    avatar.src = new URL("static/assets/story03/portraits/" + palace.mcId + ".webp", document.baseURI).href;
    avatar.onerror = () => avatar.remove();
    thumb.append(avatar);
  }

  const body = document.createElement("div");
  body.className = "s03-resume-copy";
  const badge = document.createElement("small");
  badge.className = "s03-resume-eyebrow";
  badge.textContent = eyebrowText;
  const title = document.createElement("strong");
  title.className = "s03-resume-title";
  title.textContent = pick(META.title, lang);
  const meta = document.createElement("span");
  meta.className = "s03-resume-meta";
  const parts = [st("Chapter", { n: palace.chapter })];
  if (typeof palace.name === "string" && palace.name.trim()) parts.push(palace.name.trim());
  meta.textContent = parts.join(" · ");
  body.append(badge, title, meta);

  const actions = document.createElement("div");
  actions.className = "s03-resume-actions";
  const primary = document.createElement("a");
  primary.className = "s03-resume-cta";
  primary.href = "#/dreamlife/play/story03";
  primary.textContent = ctaText;
  const hubLink = document.createElement("a");
  hubLink.className = "s03-resume-hub";
  hubLink.href = "#/dreamlife/story/story03";
  hubLink.textContent = st("Story");
  actions.append(primary, hubLink);

  card.append(thumb, body, actions);
  return card;
}

export function landing(host,intent,context,storePromise) {
  const {t,media,signal,openDialog}=context;
  const root=template("home");
  const find=s=>root.querySelector(s);
  root.dataset.intent=intent;
  find("h1").textContent=t("promise");find(".promise p").textContent=t("support");
  root.querySelectorAll(".destinations > article").forEach((el,i)=>{
    for(const [selector,key] of [["h2",i?"dl":"tm"],["p",i?"dream":"real"],["a",i?"stories":"explore"],["button","try"]])
      el.querySelector(selector).textContent=t(key);
    const btn=el.querySelector("button");
    if(i && !context.canPractice){
      const status=document.createElement("small");
      status.textContent=t("unavailable");btn.append(status);
      btn.setAttribute("aria-haspopup","dialog");
    }
    btn.onclick=()=>openDialog("practice",btn.dataset.try,btn);
  });
  if(context.setLang)find(".promise").append(langQuick(context.lang,context.setLang,t("language")));
  const story = featured(context.lang);
  root.append(story);
  const resume=find(".resume"); resume.remove();
  host.replaceChildren(root);
  const promise=find(".promise");
  const worlds=find(".destinations");
  const syncPanorama=()=>{
    root.style.setProperty("--promise-bottom",px(worlds.offsetTop));
    root.style.setProperty("--landscape",px(worlds.offsetHeight));
  };
  storePromise?.then(store=>store?.read()).then(snap=>{
    if(signal.aborted || !snap || !root.isConnected)return;
    const palace = snap.s03?.runs?.story03;
    const s03Hero = buildS03ResumeHero(palace, context.lang);
    if (s03Hero) {
      root.querySelector(".s03-resume-hero")?.remove();
      root.insertBefore(s03Hero, worlds);
      story.hidden = true;
      observer.observe(s03Hero);
      syncPanorama();
    } else if (palace) {
      story.href = "#/dreamlife/play/story03";
      story.querySelector("small").textContent = s03t(context.lang)(palace.status==="completed" && palace.flags?.ENDING ? "Receipt" : "Continue Chapter {n}", {n:palace.chapter});
    }
    const run=snap.runs?.filter(r=>r.status==="active" && /^[a-z0-9_-]+$/i.test(r.storyId) &&
      (snap.active ? snap.active[r.storyId]===r.runId : r.checkpoint))
      .sort((a,b)=>(Date.parse(b.lastSaved)||b.updatedAt)-(Date.parse(a.lastSaved)||a.updatedAt))[0];
    if(!run)return;
    resume.firstChild.textContent=t("resume");resume.lastChild.textContent=t("saves");
    resume.firstChild.href="#/dreamlife/play/"+run.storyId;
    resume.lastChild.onclick=()=>context.navigate("#/dreamlife/collection");
    root.append(resume);
  }).catch(()=>{});
  function resize(){
    const compact=innerWidth<760 || innerWidth/innerHeight<=.82;
    root.classList.toggle("stack",compact);
    for(const side of ["real","dream"]){
      const img=find("."+side+" img");
      const url=media.resolve("shell.landing-"+side+(compact?"-strip":"-side")).src;
      if(img.src!==url)img.src=url;
    }
    const x=(compact?.52:.5)+(intent==="decision"?.04:intent==="fiction"?-.04:0);
    const path=compact?"M0 "+x+"C.22 "+(x+.19)+" .78 "+(x-.19)+" 1 "+x:
      "M"+x+" 0C"+(x+.19)+" .22 "+(x-.19)+" .78 "+x+" 1";
    find("clipPath path").setAttribute("d",path+(compact?"V0H0Z":"H0V0Z"));
    root.querySelectorAll("svg>path").forEach(p=>p.setAttribute("d",path));
  }
  resize();window.addEventListener("resize",resize,{signal});
  const observer=new ResizeObserver(syncPanorama);
  observer.observe(promise);
  observer.observe(worlds);
  signal.addEventListener("abort",()=>observer.disconnect());
}
