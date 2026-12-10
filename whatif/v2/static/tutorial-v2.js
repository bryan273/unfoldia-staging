(() => {
  "use strict";
  const COPY = {
    en: ["Skip", "Back", "Next"],
    zh: ["跳过", "上一步", "下一步"],
    vi: ["Bỏ qua", "Lùi", "Tiếp"],
    id: ["Lewati", "Kembali", "Lanjut"],
    ja: ["スキップ", "戻る", "次へ"],
    ko: ["건너뛰기", "이전", "다음"],
    es: ["Omitir", "Atrás", "Siguiente"],
    fr: ["Passer", "Retour", "Suite"],
    de: ["Überspringen", "Zurück", "Weiter"],
  };
  const portraits = ["historical", "fantasy", "romance", "lifestyle"];
  const dilemmas = [
    {title:"Leave stable accounting for software engineering?", source: "A former accountant financed five months of training and described the daily work of debugging.", author:"合十遇到知行合一", url:"https://zhuanlan.zhihu.com/p/261083131", options:["Retrain full time","Study after work"], receipts:[
      ["Focused practice","Several months of income","Savings runway"],["A steady salary","Slower progress","Evenings with family"]]},
    {title:"Move cities for a relationship?", source:"One poster described a rushed job search after resigning to move closer to their partner.", author:"不忘初心", url:"https://zhuanlan.zhihu.com/p/290891367", options:["Move together now","Try regular visits"], receipts:[
      ["Everyday closeness","An established local network","Career flexibility"],["Familiar support","Travel costs","Time together"]]}
  ];
  const tracks = ["timemachine","dreamlife"];
  const names = ["Time Machine Demo","Dream Life Demo"];
  let dialog, paused, previous;
  function close() {
    if (!dialog) return;
    dialog.close(); dialog.remove(); dialog = null;
    window.__WI_3D_PAUSED = paused;
    window.dispatchEvent(new Event("wi:3d-pause-check"));
    previous?.focus();
  }
  function open(track, lang) {
    if (dialog) return;
    if (!tracks.includes(track)) { lang = lang || track; track = null; }
    const labels = COPY[lang] || COPY.en;
    const state = { dilemma:0, lens:1, option:0, portrait:0, branch:0 };
    let step = 0;
    previous = document.activeElement;
    paused = window.__WI_3D_PAUSED; window.__WI_3D_PAUSED = true;
    window.dispatchEvent(new Event("wi:3d-pause-check"));
    dialog = document.createElement("dialog"); dialog.className = "sandbox-tour";
    dialog.setAttribute("aria-labelledby","demo-heading");
    document.body.append(dialog);
    function button(label, action, selected) {
      return `<button type="button" data-action="${action}" ${selected === undefined ? "" : 'aria-pressed="'+selected+'"'}>${label}</button>`;
    }
    function choices(key, items) {
      return '<div class="demo-options">'+items.map((v,i)=>button(v,key+"-"+i,state[key]===i)).join("")+'</div>';
    }
    function portrait(name, expression="") {
      return `<img alt="" width="64" height="74" src="static/assets2d/v2/characters/npc_${name}${expression}.webp">`;
    }
    function render(focus) {
      const tm = track === tracks[0], d = dilemmas[state.dilemma], receipt = d.receipts[state.option];
      const lenses = ["Past","Present","Future"];
      let title = "How It Works", content = "";
      if (track && tm) {
        title = ["Pick a crossroads","Test a choice","Price of Choice Receipt"][step];
        if (!step) content = choices("dilemma",dilemmas.map(v=>v.title))+"<h3>Temporal lens</h3>"+choices("lens",lenses);
        if (step===1) content = "<p>"+d.title+"</p>"+choices("option",d.options)+
          '<p aria-live="polite">'+["Looking back","At this crossroads","Looking ahead"][state.lens]+": "+receipt[0]+" comes at a cost. Consider "+receipt[1].toLowerCase()+'.</p><p>'+d.source+' <a target="_blank" rel="noopener" href="'+d.url+'">'+d.author+' · Zhihu</a></p>';
        if (step===2) content = "<p>"+lenses[state.lens]+" · "+d.options[state.option]+"</p><dl>"+["What you gain","What you pay","Boundary strain"].map((label,i)=>"<dt>"+label+"</dt><dd>"+receipt[i]+"</dd>").join("")+"</dl>";
      } else if (track) {
        title = ["Select your story portrait","The broken seal","Relationships & daily chapters"][step];
        if (!step) content = choices("portrait",portraits.map(name=>portrait(name)+name))+'<p aria-live="polite">Portrait selected: '+portraits[state.portrait]+'</p>';
        if (step===1) content = choices("branch",["Confront the envoy with the broken seal","Conceal the seal and observe silently"])+
          '<div class="envoy branch-'+state.branch+'" aria-live="polite">'+portrait("historical",state.branch?"_smile":"_guarded")+
          (state.branch?"Quiet alliance · “Walk with me. The guards have ears.”":"Public challenge · “Who else has seen that seal?”")+"</div>";
        if (step===2) content = "<p>"+(state.branch?"Trust +5 · Suspicion -3 · Quiet confidant":"Trust +8 · Suspicion +6 · Guarded ally")+"</p><p>3 free chapters daily. Cosmetic outfits are optional.</p>";
      }
      dialog.innerHTML = '<nav>'+tracks.map((t,i)=>button(names[i],t,track===t)).join("")+'</nav><small>'+(track?"SANDBOX · "+(step+1)+" / 3":"INTERACTIVE PREVIEW")+'</small><h2 tabindex="-1" id="demo-heading">'+title+'</h2>'+content+
        '<footer>'+button(labels[0],"skip")+(track?button(labels[1],"back")+button(step===2?(tm?"Enter Time Machine Now":"Play Dream Life Now"):labels[2],"next"):"")+"</footer>";
      (dialog.querySelector('[data-action="'+focus+'"]') || dialog.querySelector("h2")).focus();
    }
    dialog.onclick = event => {
      const action = event.target.closest("button")?.dataset.action;
      if (!action) return;
      if (action==="skip") return close();
      if (tracks.includes(action)) { track=action; step=0; }
      else if (action==="back") { if (step) step--; else track=null; }
      else if (action==="next") {
        if (step===2) {
          try { localStorage.setItem(track===tracks[0]?"wi_v2_tut_tm_done":"wi_v2_tut_dl_done","1"); } catch {}
          close(); location.hash = track===tracks[0]?"#/world1":"#/dreamlife"; return;
        }
        step++;
      } else {
        const [key,index] = action.split("-");
        state[key]=Number(index); render(action); return;
      }
      render();
    };
    dialog.oncancel = e => { e.preventDefault(); close(); };
    dialog.showModal(); render();
  }
  window.addEventListener("hashchange", close);
  window.WhatIfTutorialV2 = { open, close };
})();
