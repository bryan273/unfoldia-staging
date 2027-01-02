import {langQuick, hubCopy} from "./locale.js";
import {META, STORY_ID as S03_ID, pick} from "../catalogue/stories/story03_loader.js";
import {loadW2Index, getCachedW2Index, isW2StoryId} from "../catalogue/stories/w2_loader.js";
import {applyStoryVisualIdentity, synthesizeW2CoverUrl} from "../episode/w2_art_director.js";
import {getPass5LibraryCoverUrl, isPass5EnabledForStory} from "../episode/w2_pass5_presentation.js";
import {s03t} from "../episode/s03_copy.js";
import {parseTimestamp, getRunHistory} from "./cloud_merge.js";
import {trackWi3Event} from "./telemetry.js";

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

// Sequential 3D script loader for the Twin-World Hub:
// Always loads three.min.js -> GLTFLoader.js -> stage-runtime.js -> dreamlife3d.js in exact order
// so hub_two_worlds.glb and WebGL never break on hard refresh.
const scriptCache = new Map();
function loadClassicScript(relPath) {
  const href = new URL(relPath, document.baseURI).href;
  if (scriptCache.has(href)) return scriptCache.get(href);
  const existing = [...document.scripts].find(s => s.src === href);
  if (existing && existing.dataset.wiLoaded === "1") {
    const ok = Promise.resolve();
    scriptCache.set(href, ok);
    return ok;
  }
  const p = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = href;
    s.async = false;
    s.onload = () => { s.dataset.wiLoaded = "1"; resolve(); };
    s.onerror = () => { scriptCache.delete(href); reject(new Error("Failed to load " + relPath)); };
    document.head.appendChild(s);
  });
  scriptCache.set(href, p);
  return p;
}

let twinHubLoaderPromise = null;
function ensureTwinHub3D() {
  if (window.Dreamlife3D && typeof window.Dreamlife3D.mountTwinHub === "function") {
    return Promise.resolve(window.Dreamlife3D);
  }
  if (!twinHubLoaderPromise) {
    twinHubLoaderPromise = loadClassicScript("static/vendor/three.min.js")
      .then(() => loadClassicScript("static/vendor/GLTFLoader.js"))
      .then(() => loadClassicScript("static/stage-runtime.js"))
      .then(() => loadClassicScript("static/dreamlife3d.js"))
      .then(() => window.Dreamlife3D || null)
      .catch(() => { twinHubLoaderPromise = null; return null; });
  }
  return twinHubLoaderPromise;
}

function is3DOff(reduced) {
  if (reduced?.()) return true;
  try { return localStorage.getItem("wi_v2_3d_off") === "1"; } catch { return false; }
}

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

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

function storyCoverFor(s) {
  if (!s) return "static/assets/story03/cgs/thumb/CG_S03_01.webp";
  if (s.storyId === S03_ID) return "static/assets/story03/cgs/thumb/CG_S03_01.webp";
  const p5 = isPass5EnabledForStory(s.storyId) ? getPass5LibraryCoverUrl(s.storyId) : null;
  return p5 || synthesizeW2CoverUrl(s);
}

function pickTitle(obj, lang) {
  if (!obj) return "";
  if (typeof obj === "string") return obj;
  const l = String(lang || "en").slice(0, 2);
  return obj[l] || obj.vi || obj.en || Object.values(obj)[0] || "";
}

const TIMELINE_QUICK = [
  {
    key: "past",
    cover: "static/assets2d/v2/covers/cover_w1_past.webp",
    titleKey: "tlPast",
    descKey: "tlPastDesc",
    accent: "past",
    picks: [
      { id: "ex_return", vi: "Người cũ quay lại", en: "When an Ex Returns", zh: "前任回头", idText: "Mantan Kembali" },
      { id: "grad_school_offer", vi: "Học bổng sau đại học", en: "The Grad School Offer", zh: "名校读研机会", idText: "Beasiswa Pascasarjana" },
      { id: "abroad_return", vi: "Về nước hay ở lại", en: "Stay Abroad or Return", zh: "留洋还是回国", idText: "Pulang atau Menetap" },
    ],
  },
  {
    key: "present",
    cover: "static/assets2d/v2/covers/cover_w1_present.webp",
    titleKey: "tlPresent",
    descKey: "tlPresentDesc",
    accent: "present",
    picks: [
      { id: "accounting_to_dev", vi: "Kế toán rẽ hướng IT", en: "Accounting to Dev Pivot", zh: "会计转行程序员", idText: "Akuntansi ke Developer" },
      { id: "brick_cafe", vi: "Mở quán cà phê riêng", en: "Opening a Brick Cafe", zh: "开一家独立咖啡馆", idText: "Buka Kedai Kopi" },
      { id: "startup", vi: "Nghỉ việc khởi nghiệp", en: "Quit to Build a Startup", zh: "辞职创业", idText: "Resign dan Rintis Startup" },
    ],
  },
  {
    key: "future",
    cover: "static/assets2d/v2/covers/cover_w1_future.webp",
    titleKey: "tlFuture",
    descKey: "tlFutureDesc",
    accent: "future",
    picks: [
      { id: "ai_pivot", vi: "Đón sóng kỷ nguyên AI", en: "The AI Career Pivot", zh: "AI 时代职业转型", idText: "Pivot Karier Era AI" },
      { id: "buy_house_now", vi: "Mua nhà sớm hay đầu tư", en: "Buy a Home or Invest", zh: "现在买房还是投资", idText: "Beli Rumah atau Investasi" },
      { id: "child_or_dink", vi: "Sinh con hay sống DINK", en: "Kids or DINK Life", zh: "生育还是丁克", idText: "Punya Anak atau DINK" },
    ],
  },
];

const MC_PRESETS = [
  { id: "MC_F01", label: { vi: "Thanh Nhã", en: "Grace", zh: "清雅", id: "Anggun" } },
  { id: "MC_F02", label: { vi: "Kiên Nghị", en: "Resolve", zh: "坚毅", id: "Tegas" } },
  { id: "MC_F03", label: { vi: "Sắc Sảo", en: "Poise", zh: "敏锐", id: "Cerdas" } },
  { id: "MC_F04", label: { vi: "Lãng Du", en: "Dreamer", zh: "灵动", id: "Bebas" } },
  { id: "MC_M01", label: { vi: "Trầm Tĩnh", en: "Composed", zh: "沉稳", id: "Tenang" } },
  { id: "MC_M02", label: { vi: "Quả Cảm", en: "Bold", zh: "果敢", id: "Berani" } },
  { id: "MC_M03", label: { vi: "Mưu Lược", en: "Tactician", zh: "谋略", id: "Strategis" } },
  { id: "MC_M04", label: { vi: "Phong Nhã", en: "Refined", zh: "温润", id: "Elegan" } },
];

const CG_HIGHLIGHTS = [
  { cgId: "CG_S03_01", vi: "Đêm Tuyết Tử Cấm Thành", en: "Snowfall in the Palace", zh: "紫禁城雪夜", id: "Salju Istana Terlarang" },
  { cgId: "CG_S03_03", vi: "Ánh Đèn Trong Ngự Thư Phòng", en: "Lanterns in the Study", zh: "御书房灯影", id: "Lentera Ruang Kerja" },
  { cgId: "CG_S03_05", vi: "Lời Thề Dưới Cổng Bắc", en: "Oath at the North Gate", zh: "北门誓约", id: "Sumpah Gerbang Utara" },
  { cgId: "CG_S03_08", vi: "Bình Minh Quyết Định", en: "Dawn of Reckoning", zh: "决断黎明", id: "Fajar Penentuan" },
];

export function extractW1ResumeRuns(rawW1) {
  const w1List = Array.isArray(rawW1)
    ? rawW1
    : (rawW1 && typeof rawW1 === "object" ? Object.values(rawW1) : []);
  const active = w1List.filter(
    r => r && r.status === "active"
      && typeof r.id === "string" && r.id.trim() !== ""
      && typeof r.caseId === "string" && r.caseId.trim() !== ""
  );
  active.sort((a, b) => {
    const tsA = parseTimestamp(a.updatedAt) || parseTimestamp(a.createdAt) || 0;
    const tsB = parseTimestamp(b.updatedAt) || parseTimestamp(b.createdAt) || 0;
    if (tsB !== tsA) return tsB - tsA;
    const stepDiff = getRunHistory(b).length - getRunHistory(a).length;
    if (stepDiff !== 0) return stepDiff;
    return (Number(b.rev) || 0) - (Number(a.rev) || 0);
  });
  return active;
}

export function buildResumeItems({ snap, w2Idx, vm, lang, h, coversPresent }) {
  const items = [];
  const storyMap = new Map((w2Idx?.stories || []).map(s => [s.storyId, s]));
  const covers = Array.isArray(coversPresent)
    ? coversPresent
    : (typeof window !== "undefined" && Array.isArray(window.WI_W1_COVERS_PRESENT) ? window.WI_W1_COVERS_PRESENT : []);

  // 1. Story 03 active/completed run (undated fallback = 1, never Date.now())
  const palace = snap?.s03?.runs?.[S03_ID];
  if (palace && Number.isInteger(palace.chapter) && palace.chapter >= 1) {
    items.push({
      key: `s03:${S03_ID}`,
      mode: "w2",
      storyId: S03_ID,
      chapter: palace.chapter,
      href: "#/dreamlife/play/" + S03_ID,
      title: pick(META.title, lang),
      meta: h("resumeCh", { n: palace.chapter }),
      badge: "S03 · 45 CH",
      cover: "static/assets/story03/cgs/thumb/CG_S03_01.webp",
      ts: parseTimestamp(palace.lastSaved) || parseTimestamp(palace.updatedAt) || 1,
    });
  }

  // 2. Active W2 campaign runs
  for (const [sid, wr] of Object.entries(snap?.s03?.runs || {})) {
    if (!isW2StoryId(sid) || !wr || !Number.isInteger(wr.chapter)) continue;
    const s = storyMap.get(sid);
    items.push({
      key: `w2:${sid}`,
      mode: "w2",
      storyId: sid,
      chapter: wr.chapter,
      href: "#/dreamlife/play/" + encodeURIComponent(sid),
      title: s ? pickTitle(s.title, lang) : sid.replace(/^w2_/, "").toUpperCase().replaceAll("_", "-"),
      meta: h("resumeCh", { n: wr.chapter }),
      badge: s ? s.code : "W2",
      cover: s ? storyCoverFor(s) : "static/assets/story03/cgs/thumb/CG_S03_01.webp",
      ts: parseTimestamp(wr.lastSaved) || parseTimestamp(wr.updatedAt) || 0,
    });
  }

  // 3. World 01 active runs (object-map or legacy array, filtered BEFORE sort & slice)
  const activeW1 = extractW1ResumeRuns(vm?.store?.runs);
  const caseCounts = new Map();
  for (const r of activeW1) {
    caseCounts.set(r.caseId, (caseCounts.get(r.caseId) || 0) + 1);
  }
  const caseSeen = new Map();

  for (const r of activeW1) {
    const customObj = vm?.store?.custom?.[r.caseId];
    const isPrivateCustom = r.caseId.startsWith("own_") || (!!customObj && customObj.visibility !== "public");
    const cat = vm?.catalogItem?.(r.caseId);
    const liveCase = !isPrivateCustom ? vm?.caseById?.(r.caseId) : null;
    const resolvedTitle = isPrivateCustom
      ? (customObj?.title || h("resumeCustomTitle"))
      : (cat?.title || liveCase?.title || r.title || r.caseId);

    const hasW1Cover = !isPrivateCustom && covers.includes(r.caseId + ".webp");
    const cover = hasW1Cover
      ? "static/assets2d/w1_covers/" + encodeURIComponent(r.caseId) + ".webp"
      : "static/assets2d/v2/covers/cover_w1_present.webp";

    const steps = getRunHistory(r).length || (Number(r.step) || 0);
    const dupCount = caseCounts.get(r.caseId) || 1;
    const slotNum = (caseSeen.get(r.caseId) || 0) + 1;
    caseSeen.set(r.caseId, slotNum);

    let progressMeta = h("resumeW1");
    if (r.pathId && steps > 0) {
      progressMeta = h("resumeW1PathStep", { path: r.pathId, step: steps });
    } else if (steps > 0) {
      progressMeta = h("resumeW1Step", { step: steps });
    } else if (r.pathId) {
      progressMeta = h("resumeW1PathStep", { path: r.pathId, step: 1 });
    }
    if (dupCount > 1) {
      progressMeta = `#${slotNum} · ${progressMeta}`;
    }

    items.push({
      key: `w1:${r.caseId}:${r.id}`,
      mode: "w1",
      caseId: r.caseId,
      runId: r.id,
      isPrivateCustom,
      href: "#/play/" + encodeURIComponent(r.caseId) + "/" + encodeURIComponent(r.id),
      title: resolvedTitle,
      meta: progressMeta,
      badge: "WORLD 01",
      cover,
      ts: parseTimestamp(r.updatedAt) || parseTimestamp(r.createdAt) || 0,
    });
  }

  items.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  return items;
}

function renderResumeShelf(shelf, snap, w2Idx, vm, lang, h, root, state) {
  const items = buildResumeItems({ snap, w2Idx, vm, lang, h });

  if (root) {
    root.dataset.hubState = items.length > 0 ? "returning" : "new";
  }

  // Preserve focus inside the shelf across async store / cloud sync updates.
  const activeEl = typeof document !== "undefined" ? document.activeElement : null;
  const focusedKey = activeEl && shelf.contains(activeEl)
    ? (activeEl.dataset?.resumeKey || activeEl.getAttribute("href") || "")
    : "";

  if (!items.length) {
    shelf.hidden = true;
    shelf.replaceChildren();
    return false;
  }
  shelf.hidden = false;
  shelf.replaceChildren();

  const head = el("header", null, "hub-shelf-head");
  const headText = el("div");
  headText.append(el("h2", h("resumeTitle")), el("p", h("resumeSub")));
  const allLink = el("a", h("resumeAll"), "hub-shelf-link");
  allLink.href = "#/dreamlife/collection";
  allLink.dataset.resumeKey = "__all__";
  head.append(headText, allLink);

  function bindResumeCard(a, it) {
    a.href = it.href;
    a.dataset.resumeKey = it.key;
    a.dataset.resumeMode = it.mode;
    a.onclick = () => {
      if (it.mode === "w1" && it.caseId) {
        try { vm?.ensureCase?.(it.caseId); } catch {}
      }
      trackWi3Event("resume_tap", {
        mode: it.mode,
        storyId: it.mode === "w2" ? it.storyId : undefined,
        caseId: it.mode === "w1" ? (it.isPrivateCustom ? "custom_private" : it.caseId) : undefined,
        chapter: it.chapter,
        lang,
        hasResume: true,
      });
    };
  }

  // Primary Resume Hero Card (items[0]) promoted above the fold
  const primary = items[0];
  const heroCard = el("a", null, "hub-resume-hero");
  bindResumeCard(heroCard, primary);
  const heroArt = el("div", null, "hub-resume-hero-art");
  const heroImg = el("img");
  heroImg.src = primary.cover;
  heroImg.alt = "";
  heroImg.loading = "eager";
  heroImg.decoding = "async";
  heroArt.append(heroImg);

  const heroBody = el("div", null, "hub-resume-hero-body");
  const heroBadges = el("div", null, "hub-resume-hero-badges");
  heroBadges.append(
    el("span", h("resumePrimaryBadge"), "hub-pill-badge is-primary"),
    el("span", primary.badge, "hub-pill-badge"),
  );
  heroBody.append(
    heroBadges,
    el("strong", primary.title, "hub-resume-hero-title"),
    el("span", primary.meta, "hub-resume-hero-meta"),
    el("span", h("resumeContinueCta"), "hub-resume-hero-cta"),
  );
  heroCard.append(heroArt, heroBody);

  const frag = document.createDocumentFragment();
  frag.append(head, heroCard);

  // Secondary active runs (items[1..5])
  const secondary = items.slice(1, 6);
  if (secondary.length) {
    const row = el("div", null, "hub-resume-grid");
    for (const it of secondary) {
      const a = el("a", null, "hub-resume-card");
      bindResumeCard(a, it);
      const art = el("div", null, "hub-resume-art");
      const img = el("img");
      img.src = it.cover;
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      art.append(img);
      const body = el("div", null, "hub-resume-body");
      body.append(
        el("span", it.badge, "hub-pill-badge"),
        el("strong", it.title, "hub-resume-title"),
        el("span", it.meta, "hub-resume-cta"),
      );
      a.append(art, body);
      row.append(a);
    }
    frag.append(row);
  }

  shelf.append(frag);

  if (focusedKey) {
    const restored = [...shelf.querySelectorAll("[data-resume-key], a[href]")].find(
      n => n.dataset?.resumeKey === focusedKey || n.getAttribute("href") === focusedKey
    );
    restored?.focus?.({ preventScroll: true });
  }

  if (state && !state.resumeTracked) {
    state.resumeTracked = true;
    trackWi3Event("resume_shown", {
      mode: primary.mode,
      storyId: primary.mode === "w2" ? primary.storyId : undefined,
      caseId: primary.mode === "w1" ? (primary.isPrivateCustom ? "custom_private" : primary.caseId) : undefined,
      lang,
      hasResume: true,
    });
  }
  return true;
}

function renderVaultShelf(shelf, w2Idx, snap, lang, h) {
  shelf.replaceChildren();
  const stories = w2Idx?.stories || [];
  const countLabel = w2Idx?.stagingFiltered ? String(stories.length) : null;
  const withCount = (str) => (countLabel ? String(str).replace(/\b90\b/g, countLabel) : str);
  const head = el("header", null, "hub-shelf-head");
  const headText = el("div");
  headText.append(el("h2", withCount(h("vaultTitle"))), el("p", h("vaultSub")));
  const seeAll = el("a", withCount(h("vaultSeeAll")), "hub-shelf-link");
  seeAll.href = "#/dreamlife/library";
  head.append(headText, seeAll);

  // Flagship Story 03 spotlight banner
  const spotlight = el("a", null, "hub-s03-spotlight");
  spotlight.href = "#/dreamlife/story/" + S03_ID;
  const spotArt = el("div", null, "hub-s03-art");
  const spotImg = el("img");
  spotImg.src = "static/assets/story03/cgs/thumb/CG_S03_01.webp";
  spotImg.alt = "";
  spotImg.loading = "lazy";
  spotImg.decoding = "async";
  spotArt.append(spotImg);
  const spotCopy = el("div", null, "hub-s03-copy");
  spotCopy.append(
    el("span", h("vaultFeaturedBadge"), "hub-s03-badge"),
    el("h3", pick(META.title, lang)),
    el("p", pick(META.premise, lang)),
    el("span", h("vaultFeaturedCta"), "hub-s03-cta"),
  );
  spotlight.append(spotArt, spotCopy);

  // Controls: genre pills + live search
  let activeTab = 0;
  let query = "";
  const controls = el("div", null, "hub-vault-controls");
  const pills = el("div", null, "hub-genre-pills");
  pills.setAttribute("role", "group");
  pills.setAttribute("aria-label", h("vaultTitle"));
  const search = el("input", null, "hub-vault-search");
  search.type = "search";
  search.placeholder = h("vaultSearch");
  search.setAttribute("aria-label", h("vaultSearch"));
  controls.append(pills, search);

  const grid = el("ul", null, "hub-vault-grid");
  const runsMap = snap?.s03?.runs || {};

  function drawCards() {
    grid.replaceChildren();
    const q = query.trim().toLowerCase();
    const filtered = stories.filter(s => {
      if (activeTab && s.tabNum !== activeTab) return false;
      if (!q) return true;
      const hay = `${s.code} ${s.title?.vi || ""} ${s.title?.en || ""} ${s.title?.id || ""} ${s.trope || ""} ${s.premise?.vi || ""}`.toLowerCase();
      return hay.includes(q);
    });
    const list = (!activeTab && !q) ? filtered.slice(0, 12) : filtered;
    for (const s of list) {
      const li = el("li", null, "hub-vault-item");
      const card = el("a", null, "hub-story-card");
      card.href = "#/dreamlife/story/" + s.storyId;
      card.dataset.w2Story = s.storyId;
      applyStoryVisualIdentity(card, s);

      const artWrap = el("div", null, "hub-story-art");
      const img = el("img");
      img.loading = "lazy";
      img.decoding = "async";
      img.alt = "";
      img.src = storyCoverFor(s);
      img.onerror = () => {
        img.onerror = null;
        img.src = synthesizeW2CoverUrl(s);
      };
      artWrap.append(img, el("span", s.code, "hub-code-badge"));

      const body = el("div", null, "hub-story-body");
      const title = pickTitle(s.title, lang);
      const premise = pickTitle(s.premise, lang);
      const run = runsMap[s.storyId];
      const ctaText = run?.chapter ? h("resumeCh", { n: run.chapter }) : h("vaultOpen");
      body.append(
        el("h3", title),
        el("p", premise, "hub-story-premise"),
        (() => {
          const foot = el("div", null, "hub-story-foot");
          foot.append(
            el("span", h("vaultChapters", { ch: s.chapters || 30, end: s.endings || 3 }), "hub-story-meta"),
            el("span", ctaText, "hub-story-cta" + (run?.chapter ? " is-active" : "")),
          );
          return foot;
        })(),
      );
      card.append(artWrap, body);
      li.append(card);
      grid.append(li);
    }
  }

  function drawPills() {
    pills.replaceChildren();
    const allBtn = el("button", h("vaultAll").replace(/\(\d+\)/, `(${stories.length || 90})`), "hub-genre-pill");
    allBtn.type = "button";
    allBtn.setAttribute("aria-pressed", String(activeTab === 0));
    allBtn.onclick = () => { activeTab = 0; drawPills(); drawCards(); };
    pills.append(allBtn);

    for (const g of (w2Idx?.genres || [])) {
      const lbl = lang === "vi" ? g.labelVi : lang === "id" ? (g.labelId || g.labelEn) : g.labelEn;
      const b = el("button", `${lbl} (${g.count})`, "hub-genre-pill");
      b.type = "button";
      b.setAttribute("aria-pressed", String(activeTab === g.tabNum));
      b.onclick = () => { activeTab = g.tabNum; drawPills(); drawCards(); };
      pills.append(b);
    }
  }

  search.oninput = () => { query = search.value; drawCards(); };
  drawPills();
  drawCards();

  const footWrap = el("div", null, "hub-vault-footer");
  const allBtn = el("a", withCount(h("vaultSeeAll")), "action hub-vault-all");
  allBtn.href = "#/dreamlife/library";
  footWrap.append(allBtn);

  shelf.append(head, spotlight, controls, grid, footWrap);
}

function renderTimelinesShelf(shelf, vm, lang, h) {
  shelf.replaceChildren();
  const l = String(lang || "en").slice(0, 2);
  const head = el("header", null, "hub-shelf-head");
  const headText = el("div");
  headText.append(el("h2", h("tlTitle")), el("p", h("tlSub")));
  const expLink = el("a", h("navExplore") + " ->", "hub-shelf-link");
  expLink.href = "#/explore";
  head.append(headText, expLink);

  const grid = el("div", null, "hub-tl-grid");
  for (const tl of TIMELINE_QUICK) {
    const card = el("article", null, "hub-tl-card tl-" + tl.accent);
    const media = el("div", null, "hub-tl-art");
    const img = el("img");
    img.src = tl.cover;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    media.append(img);

    const body = el("div", null, "hub-tl-body");
    body.append(el("h3", h(tl.titleKey)), el("p", h(tl.descKey), "hub-tl-desc"));

    const ul = el("ul", null, "hub-tl-picks");
    for (const p of tl.picks) {
      const li = el("li");
      const a = el("a");
      a.href = "#/scenario/" + p.id;
      const liveTitle = vm?.catalogItem?.(p.id)?.title;
      a.textContent = liveTitle || (l === "vi" ? p.vi : l === "zh" ? p.zh : l === "id" ? p.idText : p.en);
      li.append(a);
      ul.append(li);
    }

    const enter = el("a", h("tlEnter"), "hub-tl-cta");
    enter.href = "#/world1/" + tl.key;
    body.append(ul, enter);
    card.append(media, body);
    grid.append(card);
  }
  shelf.append(head, grid);
}

function renderGalleryShelf(shelf, snap, lang, h) {
  shelf.replaceChildren();
  const l = String(lang || "en").slice(0, 2);
  const head = el("header", null, "hub-shelf-head");
  const headText = el("div");
  headText.append(el("h2", h("cgTitle")), el("p", h("cgSub")));
  const openCg = el("a", h("cgOpenGallery"), "hub-shelf-link");
  openCg.href = "#/dreamlife/collection?tab=cg";
  head.append(headText, openCg);

  const layout = el("div", null, "hub-cg-layout");

  // Left: 8-MC Protagonist Portrait Casting Showcase
  const mcPanel = el("div", null, "hub-mc-panel");
  const mcHead = el("div", null, "hub-panel-head");
  mcHead.append(el("h3", h("cgMcHeading")));
  const mcGrid = el("div", null, "hub-mc-grid");
  for (const mc of MC_PRESETS) {
    const a = el("a", null, "hub-mc-tile");
    a.href = "#/dreamlife/story/" + S03_ID;
    const img = el("img");
    img.src = "static/assets/story03/portraits/" + mc.id + ".webp";
    img.alt = mc.label[l] || mc.label.en;
    img.loading = "lazy";
    img.decoding = "async";
    const cap = el("span", mc.label[l] || mc.label.en);
    a.append(img, cap);
    mcGrid.append(a);
  }
  const mcCta = el("a", h("cgTryS03"), "hub-panel-cta");
  mcCta.href = "#/dreamlife/story/" + S03_ID;
  mcPanel.append(mcHead, mcGrid, mcCta);

  // Right: Event CG Highlights
  const cgPanel = el("div", null, "hub-cg-panel");
  const unlockedCount = Array.isArray(snap?.s03?.cgs) ? snap.s03.cgs.length : 0;
  const cgHead = el("div", null, "hub-panel-head");
  cgHead.append(
    el("h3", h("cgGalleryHeading")),
    el("span", h("cgUnlocked", { n: unlockedCount, m: 18 }), "hub-pill-badge"),
  );
  const cgGrid = el("div", null, "hub-cg-grid");
  for (const cg of CG_HIGHLIGHTS) {
    const a = el("a", null, "hub-cg-tile");
    a.href = "#/dreamlife/collection?tab=cg";
    const img = el("img");
    img.src = "static/assets/story03/cgs/thumb/" + cg.cgId + ".webp";
    img.alt = cg[l] || cg.en;
    img.loading = "lazy";
    img.decoding = "async";
    img.onerror = () => {
      img.onerror = null;
      img.src = "static/assets/story03/cgs/" + cg.cgId + ".webp";
    };
    const cap = el("span", cg[l] || cg.en);
    a.append(img, cap);
    cgGrid.append(a);
  }
  const cgCta = el("a", h("cgOpenGallery"), "hub-panel-cta");
  cgCta.href = "#/dreamlife/collection?tab=cg";
  cgPanel.append(cgHead, cgGrid, cgCta);

  layout.append(mcPanel, cgPanel);
  shelf.append(head, layout);
}

export function landing(host, intent, context, storePromise) {
  const {t, signal, openDialog, reduced, lang, navigate, vm} = context;
  const h = hubCopy(lang);
  const root = template("home");
  const find = s => root.querySelector(s);
  root.dataset.intent = intent || "both";

  // Localize Hero
  find(".hub-eyebrow").textContent = h("heroEyebrow");
  find(".hub-hero-copy h1").textContent = h("heroTitle");
  find(".hub-sub").textContent = h("heroSub");
  find(".hub-cta-primary").textContent = h("ctaVault");
  find(".hub-cta-secondary").textContent = h("ctaTm");
  const tourBtn = find("[data-hub-tour]");
  tourBtn.textContent = h("ctaTour");
  tourBtn.onclick = () => openDialog("practice", "tm", tourBtn);
  find(".hub-stage-hint").textContent = h("stageHint");
  find(".chip-w1").textContent = h("w1Title");
  find(".chip-w2").textContent = h("w2Title");

  // Localize the 2 World Cards + Sample Dilemma Hooks
  const cards = [...root.querySelectorAll(".destinations > article")];
  const cardSpecs = [
    {
      eyebrow: h("w1Eyebrow"), meta: h("w1Meta"), title: h("w1Title"), desc: h("w1Desc"),
      cta: h("w1Cta"), dilemmaTag: h("w1DilemmaTag"), dilemmaText: h("w1DilemmaText"), side: "w1",
    },
    {
      eyebrow: h("w2Eyebrow"), meta: h("w2Meta"), title: h("w2Title"), desc: h("w2Desc"),
      cta: h("w2Cta"), dilemmaTag: h("w2DilemmaTag"), dilemmaText: h("w2DilemmaText"), side: "w2",
    },
  ];
  cards.forEach((card, i) => {
    const spec = cardSpecs[i];
    card.querySelector(".world-eyebrow").textContent = spec.eyebrow;
    card.querySelector(".world-meta").textContent = spec.meta;
    card.querySelector("h2").textContent = spec.title;
    card.querySelector("p").textContent = spec.desc;
    card.querySelector(".action").textContent = spec.cta;
    const hookBtn = card.querySelector(".world-dilemma-hook");
    if (hookBtn) {
      const tagEl = hookBtn.querySelector(".world-dilemma-tag");
      const textEl = hookBtn.querySelector(".world-dilemma-text");
      if (tagEl) tagEl.textContent = spec.dilemmaTag;
      if (textEl) textEl.textContent = spec.dilemmaText;
      hookBtn.onclick = () => {
        const cid = hookBtn.dataset.dilemmaCase;
        const href = hookBtn.dataset.dilemmaHref || (i === 0 ? "#/scenario/ai_pivot" : "#/dreamlife/story/story03");
        if (cid) {
          try { vm?.ensureCase?.(cid); } catch {}
        }
        navigate(href);
      };
    }
    const tryBtn = card.querySelector("[data-try]");
    tryBtn.textContent = h("try45");
    if (i && !context.canPractice) {
      const status = document.createElement("small");
      status.textContent = t("unavailable");
      tryBtn.append(status);
      tryBtn.setAttribute("aria-haspopup", "dialog");
    }
    tryBtn.onclick = () => openDialog("practice", tryBtn.dataset.try, tryBtn);
  });

  // Mount DOM immediately for instant first paint
  host.replaceChildren(root);

  // Mount shelves immediately with cached data so there is zero blank delay
  const resumeShelf = find(".hub-shelf-resume");
  const vaultShelf = find(".hub-shelf-vault");
  const tlShelf = find(".hub-shelf-timelines");
  const galleryShelf = find(".hub-shelf-gallery");
  const shelvesWrap = find(".hub-shelves");
  const retentionShelf = document.createElement("section");
  retentionShelf.className = "hub-shelf hub-shelf-retention";
  retentionShelf.setAttribute("aria-label", "Daily What If and Decision Passport");
  if (shelvesWrap) shelvesWrap.prepend(retentionShelf);

  let latestSnap = null;
  let latestW2Idx = getCachedW2Index();
  let retentionStrip = null;
  const telemetryState = { resumeTracked: false };

  import("../retention/index.js").then((mod) => {
    if (signal.aborted || !retentionShelf.isConnected) return;
    retentionStrip = mod.mountHubRetentionStrip(retentionShelf, context, { snap: latestSnap });
  }).catch(() => {});

  function syncStagingCounts(idx) {
    if (!idx) return;
    // Ensure Mode 2 dilemma hook points to w2_w2_020 if present, otherwise flagship story03.
    const w2Hook = root.querySelector('[data-side="fiction"] .world-dilemma-hook');
    if (w2Hook && Array.isArray(idx.stories)) {
      const has020 = idx.stories.some(s => s.storyId === "w2_w2_020");
      w2Hook.dataset.dilemmaHref = has020 ? "#/dreamlife/story/w2_w2_020" : "#/dreamlife/story/" + S03_ID;
    }
    if (!idx.stagingFiltered) return;
    const n = String((idx.stories || []).length);
    const gCount = String((idx.genres || []).length || 1);
    const swap90 = (str) => String(str).replace(/\b90\b/g, n);
    find(".hub-sub").textContent = swap90(h("heroSub"));
    find(".hub-cta-primary").textContent = swap90(h("ctaVault"));
    if (cards[1]) {
      cards[1].querySelector(".world-meta").textContent = swap90(h("w2Meta")).replace(/\b9\b/, gCount);
      cards[1].querySelector("p").textContent = swap90(h("w2Desc"));
    }
    const navDlEl = document.querySelector('[data-nav="dreamlife"]');
    if (navDlEl) navDlEl.textContent = swap90(h("navDl"));
  }

  renderTimelinesShelf(tlShelf, vm, lang, h);
  renderGalleryShelf(galleryShelf, latestSnap, lang, h);
  if (latestW2Idx) {
    syncStagingCounts(latestW2Idx);
    renderVaultShelf(vaultShelf, latestW2Idx, latestSnap, lang, h);
  } else {
    renderVaultShelf(vaultShelf, { stories: [], genres: [] }, latestSnap, lang, h);
  }
  const hasResumeNow = renderResumeShelf(resumeShelf, latestSnap, latestW2Idx, vm, lang, h, root, telemetryState);
  trackWi3Event("hub_view", { lang, hasResume: hasResumeNow, source: intent || "both" });

  // Re-render resume shelf live when W1 cloud sync or deferred catalog finishes (focus-safe).
  window.addEventListener("wi3:w1-synced", () => {
    if (signal.aborted || !root.isConnected) return;
    renderResumeShelf(resumeShelf, latestSnap, latestW2Idx, vm, lang, h, root, telemetryState);
    retentionStrip?.update?.(latestSnap);
  }, { signal });

  window.addEventListener("wi3:w1-catalog-ready", () => {
    if (signal.aborted || !root.isConnected) return;
    renderResumeShelf(resumeShelf, latestSnap, latestW2Idx, vm, lang, h, root, telemetryState);
    renderTimelinesShelf(tlShelf, vm, lang, h);
  }, { signal });

  // Async non-blocking hydration for 90-story index and IndexedDB store
  loadW2Index().then(idx => {
    if (signal.aborted || !root.isConnected) return;
    latestW2Idx = idx;
    syncStagingCounts(idx);
    renderVaultShelf(vaultShelf, idx, latestSnap, lang, h);
    renderResumeShelf(resumeShelf, latestSnap, idx, vm, lang, h, root, telemetryState);
  }).catch(() => {});

  storePromise?.then(store => store?.peek?.() || store?.read?.()).then(snap => {
    if (signal.aborted || !snap || !root.isConnected) return;
    latestSnap = snap;
    renderResumeShelf(resumeShelf, snap, latestW2Idx, vm, lang, h, root, telemetryState);
    renderGalleryShelf(galleryShelf, snap, lang, h);
    if (latestW2Idx) renderVaultShelf(vaultShelf, latestW2Idx, snap, lang, h);
    retentionStrip?.update?.(snap);
  }).catch(() => {});

  // Reliable 3D Twin-World Hero Mount (fixes refresh disappearance bug):
  // Loads three.min.js -> GLTFLoader.js -> stage-runtime.js -> dreamlife3d.js,
  // guards against detached DOM and 0x0 size via ResizeObserver, and disposes on abort.
  const stageWrap = find(".hub-hero-stage");
  const hub3dEl = find("#wi3-hub3d");
  let hub3d = null;
  let mountStarted = false;
  let ro = null;

  function focus3d(side) {
    try { hub3d?.focus?.(side); } catch {}
  }
  cards.forEach((card, i) => {
    const side = i === 0 ? "w1" : "w2";
    card.addEventListener("pointerenter", () => focus3d(side), { signal });
    card.addEventListener("focusin", () => focus3d(side), { signal });
    card.addEventListener("pointerleave", () => focus3d(null), { signal });
  });

  function tryMount3D() {
    if (mountStarted || signal.aborted || !hub3dEl?.isConnected) return;
    if (is3DOff(reduced) || window.innerWidth < 760) return;
    if (hub3dEl.clientWidth < 40 || hub3dEl.clientHeight < 40) return;
    mountStarted = true;
    ro?.disconnect();
    ro = null;
    ensureTwinHub3D().then(api => {
      if (signal.aborted || !hub3dEl.isConnected) return;
      if (!api?.available?.() || typeof api.mountTwinHub !== "function") return;
      try {
        hub3d = api.mountTwinHub(hub3dEl, {
          onSelect: key => navigate(key === "w1" ? "#/world1" : "#/dreamlife/library"),
          onHover: () => {},
        });
        if (hub3d && hub3dEl.querySelector("canvas")) {
          stageWrap.classList.add("has-canvas");
        }
      } catch {}
    }).catch(() => {});
  }

  if (!is3DOff(reduced) && hub3dEl) {
    if (window.ResizeObserver) {
      ro = new ResizeObserver(() => tryMount3D());
      ro.observe(hub3dEl);
    }
    requestAnimationFrame(() => tryMount3D());
  }

  signal.addEventListener("abort", () => {
    ro?.disconnect();
    ro = null;
    try { retentionStrip?.dispose?.(); } catch {}
    retentionStrip = null;
    try { hub3d?.dispose?.(); } catch {}
    hub3d = null;
  }, { once: true });
}
