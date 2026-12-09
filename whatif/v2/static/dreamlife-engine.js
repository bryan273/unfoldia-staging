const dreamAxes=['Trust','Affection','Tension','Respect'];
let dreamTimer,dreamStop,dreamAuto=false;
function clearDream(){clearTimeout(dreamTimer);dreamStop?.();dreamStop=null;dreamAuto=false;if(dialog.open)dialog.close();}
function dreamSheet(title,html){clearTimeout(dreamTimer);dreamAuto=false;dialog.innerHTML='<h2>'+esc(rt(title))+'</h2>'+html+'<button data-close>'+rt('Close')+'</button>';if(!dialog.open)dialog.showModal();dialog.querySelector('[data-close]').onclick=()=>dialog.close();}
function newDreamRun(book){
  return {id:crypto.randomUUID(),book:book.id,hero:state().protagonist||{name:'Ari'},chapter:0,beat:0,flags:[],history:[],decisions:[],bonds:book.cast.map(()=>({meters:[35,25,20,35],memories:[],met:false}))};
}
function dreamOptions(c){return [c.offer,c.challenge,'Tell them what this costs you','Stay for a private conversation'];}
function decideDream(run,book,index){
  const bond=run.bonds[run.chapter%book.cast.length],line=dreamOptions(book.chapters[run.chapter])[index];
  const delta=[[16,12,-7,9],[5,4,12,16],[11,14,-5,6],[12,10,-3,9]][index];
  (run.decisions??=[]).push({chapter:run.chapter,npc:book.cast[run.chapter%book.cast.length].name,choice:line,promise:book.kind==='Custom AI'&&index===0,delta:delta.map((v,i)=>Math.max(0,Math.min(100,bond.meters[i]+v))-bond.meters[i]),time:Date.now()});
  bond.meters=bond.meters.map((v,i)=>Math.max(0,Math.min(100,v+delta[i])));bond.memories.push(line);run.lastChoice=index;run.flags.push(index===1?'public':'personal');run.history.push(run.hero.name+' · '+line);run.beat=4;
}
function dreamEnding(r,b){return b.endings[r.flags.filter(f=>f==='personal').length>=2&&r.bonds.some(x=>x.meters[0]>=45)?0:1];}
function latestDream(book){return Object.values(state().dreamRuns||{}).filter(r=>r.book===book.id).sort((a,b)=>b.updatedAt-a.updatedAt)[0];}
function dreamStart(book){const previous=latestDream(book);const r=previous&&previous.beat!==6?previous:newDreamRun(book);temporalSave(uid,'dreamRuns',r.id,r);location.hash='/dreamlife/play/'+book.id+'/'+r.id;}
function dreamRoster(b,r,selected=0,mood='neutral'){
  const p=b.cast[selected],bond=r?.bonds[selected],met=bond?.met;
  dreamSheet('Relationships','<div class="dlRoster"><aside>'+b.cast.map((n,i)=>'<button data-npc="'+i+'">'+(r?.bonds[i].met?portrait(n)+esc(n.name):'◈ Undiscovered')+'</button>').join('')+'</aside><figure>'+(met?portrait(p,mood,true)+'<figcaption>'+expressions.map(x=>'<button data-mood="'+x+'">'+x+'</button>').join('')+'</figcaption>':'◇')+'</figure><article><h3>'+(met?esc(p.name):'Undiscovered')+'</h3>'+(met?'<p>'+esc(p.job)+' · '+esc(p.role)+' · '+(bond.meters[0]>=45?'Trusted':'Acquaintance')+'</p><p>'+esc(p.agenda)+'</p>'+dreamAxes.map((x,i)=>'<label>'+x+' <meter max="100" value="'+bond.meters[i]+'"></meter> '+bond.meters[i]+'</label>').join('')+'<p>Preference · '+esc(p.boundary)+'</p>'+(bond.memories.length?'<p>Secret · '+esc(p.secret)+'</p>':'')+'<h4>Remembered promises / choices</h4>'+bond.memories.map(esc).join('<br>'):'Meet this character in the story.')+'</article></div>');
  dialog.querySelectorAll('[data-npc]').forEach(el=>el.onclick=()=>dreamRoster(b,r,+el.dataset.npc));dialog.querySelectorAll('[data-mood]').forEach(el=>el.onclick=()=>dreamRoster(b,r,selected,el.dataset.mood));
}
function dreamRoute(sub,id,runId){
  if(sub==='create')return createJourney();
  if(sub==='blindbox'||sub==='surprise')return blindBox();
  if(sub==='characters'||sub==='character'){characterRoom();return;}
  const book=state().dreamRuns?.[runId]?.foundation||dreamStories[id]||Object.values(dreamStories)[stories.indexOf(sub)];
  if(book&&sub==='play'){const r=state().dreamRuns?.[runId];if(r?.book===id){playDream(book,r);return;}}
  const books=book?[book]:Object.values(dreamStories);
  const moods=['Tender ? low intensity','Intrigue ? high intensity','Intimate ? low intensity','Suspense ? high intensity'];
  main.innerHTML='<div class="title"><h1>'+(book?book.title:rt('dreamRealm'))+'</h1><div class="dlHubLinks"><a href="#/dreamlife/create">'+rt('create')+'</a><a href="#/dreamlife/blindbox">'+rt('surprise')+'</a><a href="#/dreamlife/characters">'+rt('charRoom')+'</a></div></div>'+(!book?'<div class="stage dlRealm"></div>':'')+'<div class="dlShelf wrap">'+books.map(b=>{const r=latestDream(b);return '<article style="--accent:'+b.visual.palette[1]+'">'+dreamScene(b,0)+'<section><small class="genreBadge">'+esc(b.genre)+'</small> <small>CHAPTER '+(r?r.chapter+1:'ONE')+'</small><h2><a href="#/dreamlife/story/'+b.id+'">'+b.title+'</a></h2><p>'+esc(b.chapters[0].opening)+'</p><small>FEATURING</small><div class="dlCast">'+b.cast.map(n=>'<span>'+portrait(n)+esc(n.name)+'</span>').join('')+'</div><button data-play="'+b.id+'">'+rt(r&&r.beat!==6?'dlResume':'dlPlay')+'</button> <button data-bonds="'+b.id+'">'+rt('dlRelationships')+'</button></section></article>';}).join('')+'</div>';
  if(!book)stage=new DreamRealmHub3D(main.querySelector('.stage'));
  main.querySelectorAll('[data-play]').forEach((el,i)=>{el.onclick=()=>dreamStart(dreamStories[el.dataset.play]);el.closest('article').onpointerenter=()=>{if(stage){stage.pan=i-1.5;stage.hoverPortal=i;}};});
  main.querySelectorAll('[data-bonds]').forEach(el=>el.onclick=()=>dreamRoster(dreamStories[el.dataset.bonds],latestDream(dreamStories[el.dataset.bonds])));
}
function playDream(b,r){
  clearTimeout(dreamTimer);dreamStop?.();
  const c=b.chapters[r.chapter],npc=b.cast[r.chapter%b.cast.length],bond=r.bonds[r.chapter%b.cast.length],finished=r.beat===6;
  const reply=(b.responses||dreamResponses[b.template||b.id])[r.chapter%b.cast.length][r.lastChoice||0];
  const ending=dreamEnding(r,b);
  const line=[c.opening,c.line,c.reveal,c.line,reply,c.cliff,ending+'. '+(b.epilogues||dreamEpilogues[b.template||b.id])[b.endings.indexOf(ending)]][r.beat];
  if(r.beat>=1)bond.met=true;
  const key=r.chapter+'/'+r.beat;
  if(r.last!==key){r.history.push((r.beat===1||r.beat===4?npc.name:c.place)+' · '+line);r.last=key;}
  function persist(){r.updatedAt=Date.now();temporalSave(uid,'dreamRuns',r.id,r);}persist();
  const utility=x=>'<button data-util="'+x+'">'+rt('dl'+x)+(x==='Auto'&&dreamAuto?' ●':'')+'</button>';
  const secondary=['Save','Load','Skip','Auto'].map(utility).join('');
  const controls=utility('Backlog')+utility('Relationships')+'<button class="vnTools" aria-expanded="false">'+rt('Tools')+'</button><span class="vnSecondary">'+secondary+'</span>';
  main.innerHTML='<section class="dlPlay '+b.visual.hudChrome+'" style="--accent:'+b.visual.palette[1]+'">'+dreamScene(b,r.chapter)+'<nav>'+controls+'<small>Chapter '+(r.chapter+1)+(b.kind==='Custom AI'?'':'/3')+' · '+rt('coins',{n:new WalletLedger(uid).balance})+'</small></nav><figure>'+portrait(r.beat===3?r.hero:npc,['thoughtful','guarded','surprised','determined','blushing','smiling','smiling'][r.beat],true)+'</figure><section class="dlFrame"><small>'+(['Scene',npc.name,'Unknown Moment / Blind Box',r.hero.name,npc.name,'Chapter Recap · Cliffhanger','Ending'][r.beat]||'').toString().replace(/[<>&]/g,'')+'</small><h3>'+esc(c.place)+'</h3><p>'+esc(line)+'</p>'+(r.verified?'<small>'+rt('Continuity Verified · Remembers Chapter {n}',{n:r.chapter})+'</small>':'')+(r.beat===5?'<p>'+esc(bond.memories.join(' · '))+'</p>':'')+(r.beat===3?dreamOptions(c).map((x,i)=>'<button data-choice="'+i+'">'+(i<2?rt('dlFree'):'Premium · '+(i===2?6:12)+' Coins')+' · '+esc(x)+'</button>').join(''):finished?'<a href="#/dreamlife">Return to Dream Realm</a>':'<button data-next>'+(r.beat===5&&b.kind==='Custom AI'?rt('Generate Chapter {n}',{n:r.chapter+2})+' ('+rt('coinPrice',{n:PRICING_TABLE.custom_chapter_next})+')':rt(r.beat===5?'dlFinish':'dlContinue'))+'</button>')+(r.beat===5&&b.kind==='Custom AI'?'<button data-end>'+rt('Finish story')+'</button>':'')+'</section></section>';
  dreamStop=sceneMotion(main.querySelector('.dlScene'),b);
  function next(){if(r.beat===3||finished)return;if(r.beat===5&&b.kind==='Custom AI'){generateNext(b,r);return;}if(r.beat===5&&r.chapter<2){r.chapter++;r.beat=0;}else r.beat++;playDream(b,r);}
  main.querySelector('[data-end]')?.addEventListener('click',()=>{r.beat=6;playDream(b,r);});
  main.querySelector('[data-next]')?.addEventListener('click',next);
  const tools=main.querySelector('.vnTools');tools.onclick=()=>tools.setAttribute('aria-expanded',tools.getAttribute('aria-expanded')==='false');
  main.querySelectorAll('[data-util]').forEach(el=>el.onclick=()=>{switch(el.dataset.util){
    case 'Backlog':dreamSheet('Backlog',r.history.map(x=>'<p>'+esc(x)+'</p>').join(''));break;
    case 'Relationships':dreamRoster(b,r,r.chapter%b.cast.length);break;
    case 'Save':temporalSave(uid,'dreamSaves',r.id,r);dreamSheet('Quick Save','<p>Saved to My Dreamlife.</p>');break;
    case 'Load':{const saved=state().dreamSaves?.[r.id];if(saved)playDream(b,saved);else dreamSheet('Quick Load','<p>No quick save yet.</p>');break;}
    case 'Skip':if(r.beat<3){while(r.beat<3){r.beat++;if(r.beat<3)r.history.push((r.beat===1?npc.name:c.place)+' ? '+[c.opening,c.line,c.reveal][r.beat]);}playDream(b,r);}else next();break;
    case 'Auto':dreamAuto=!dreamAuto;playDream(b,r);break;
  }});
  main.querySelectorAll('[data-choice]').forEach(el=>el.onclick=()=>{let i=+el.dataset.choice;const apply=()=>{decideDream(r,b,i);playDream(b,r);};if(i<2){apply();return;}const item=i===2?'premium_dialogue':'private_npc_scene',ledger=new WalletLedger(uid),cost=PRICING_TABLE[item];
    confirmDream(item,r.id+'/'+r.chapter+'/'+item,dreamOptions(c)[i],apply);});

  if(dreamAuto&&r.beat!==3&&r.beat!==5&&!finished)dreamTimer=setTimeout(next,2600);
}

function confirmDream(item,key,label,generate,prepare){
  const ledger=new WalletLedger(uid),cost=PRICING_TABLE[item];
  if(ledger.balance<cost&&!ledger.isCommitted(key,item)){
    dreamSheet('Insufficient Balance','<p>'+rt('Sandbox Coins')+' · '+esc(label)+' · '+rt('coinPrice',{n:cost})+'</p><button data-refill>'+rt('Sandbox Starter Refill +100 Coins')+'</button>');
    dialog.querySelector('[data-close]').textContent=rt('Return to free options');
    dialog.querySelector('[data-refill]').onclick=()=>{ledger.grant(false);chromeShell();confirmDream(item,key,label,generate,prepare);};return;
  }
  dreamSheet('Confirm Purchase','<p>'+rt('Sandbox Coins')+' · '+esc(label)+'</p><p>'+rt('coinPrice',{n:cost})+' · '+rt('Balance after purchase')+' · '+(ledger.balance-cost)+'</p><button data-buy>'+rt('Confirm')+'</button>');
  dialog.querySelector('[data-close]').textContent=rt('Cancel');
  dialog.querySelector('[data-buy]').onclick=async event=>{
    event.currentTarget.disabled=true;
    const cancel=dialog.querySelector('[data-close]');
    async function completePurchase(){
      if(!dialog.open||!cancel.isConnected)return;
      let enrichment;
      if(prepare){
        try{enrichment=await prepare();}catch{dreamSheet('Generation paused','<p>'+rt('No coins deducted.')+'</p>');return;}
        if(!dialog.open||!cancel.isConnected)return;
        if(enrichment?.halt||enrichment?.answer&&CRISIS_AND_GOVERNANCE_GUARD.test(enrichment.answer)){
          dreamSheet('Story paused','<p>'+esc(crisisSupport[language])+'</p>');return;
        }
      }
      if(!ledger.purchase(key,item)){confirmDream(item,key,label,generate,prepare);return;}
      dialog.close();
      try{await generate(enrichment);}catch{
        ledger.refund(key);
        dreamSheet('Generation paused','<p>'+rt('Your coins were returned. Your saved scene is available.')+'</p>');
      }
      chromeShell();
    }
    if(navigator.locks)await navigator.locks.request(ledger.key,completePurchase);
    else await completePurchase();
  };
}
const realities=['Realistic Life','Fantasy World','Dream Lifestyle','Romance & Youth','Historical / Alt-History','Create from Scratch'];
function templateFor(reality){return Object.values(dreamStories)[[2,1,2,0,1,3][realities.indexOf(reality)]??0];}
function launchFoundation(d,kind,enrichment){
  const source=templateFor(d.reality),book=structuredClone(source);
  book.id=kind==='Custom AI'?d.id:crypto.randomUUID();book.template=source.id;book.kind=kind;book.title=d.setting||source.title;
  book.bible=structuredClone(d);book.StoryVisualSystem=visualSystem(book.visual);book.cast=structuredClone(d.cast);


  if(kind==='Blind Box'&&d.seededTwist)book.chapters[0].reveal=d.seededTwist;
  if(kind==='Custom AI'){
    book.chapters=book.chapters.map((chapter,i)=>{
      const npc=book.cast[i],place=i?chapter.place:d.setting,thread=d.themes[i%d.themes.length]||d.stakes;
      const lead=rt('{name} puts a folded note into your hand.',{name:npc.name})+' '+npc.motivation+'.';
      const atmosphere=d.conflict==='High'?rt('Two signatures are missing. The council meets at sunset.'):rt('There is time to read it together.');
      const opening=[d.premise,rt('Your role')+': '+d.role+'.',enrichment?.answer||lead,atmosphere].filter(Boolean).join(' ');
      return {...chapter,place,opening:i?lead:opening,
        line:npc.name+': '+npc.motivation+'. '+npc.boundary+'.',
        offer:rt('Promise {name} to help: {goal}',{name:npc.name,goal:npc.agenda}),
        challenge:rt('Ask {name} to explain the cost of {theme}',{name:npc.name,theme:localTimeText(thread)}),
        reveal:d.surpriseLevel==='Anything Can Happen'?rt('A second note arrives, bearing your own handwriting.')+' '+npc.secret:d.surpriseLevel==='Gentle Journey'?npc.motivation:npc.secret,cliff:rt('{name} leaves you a note about {stakes}.',{name:npc.name,stakes:d.stakes})};
    });
    book.epilogues=[rt('Together, you mark the first task on the note.'),rt('The ledger opens to a page bearing both signatures.')];
    book.endings=[d.themes[0]||d.stakes,d.setting];
    book.responses=book.cast.map(npc=>[rt('Together, you mark the first task on the note.'),rt('The ledger opens to a page bearing both signatures.'),d.romance==='High'?rt('You ask for another evening together. They smile and say yes.'):rt('You sit together until the room is quiet.'),npc.secret]);
  }
  if(d.avoid&&d.forbiddenContradictions.some(t=>JSON.stringify(book.chapters[0]).toLowerCase().includes(t.toLowerCase())))throw Error('Content bounds');
  const existing=kind==='Custom AI'&&latestDream(book);
  if(existing){location.hash='/dreamlife/play/'+book.id+'/'+existing.id;return;}
  const run=newDreamRun(book);run.foundation=book;run.hero={...d.hero,role:d.role};run.updatedAt=Date.now();
  temporalSave(uid,'dreamRuns',run.id,run);location.hash='/dreamlife/play/'+book.id+'/'+run.id;
}
function MemoryManager(r){
  const bond=r.bonds[r.chapter%r.bonds.length];
  const decision=r.decisions?.findLast(d=>d.chapter===r.chapter);
  return {choices:decision?[decision.choice]:[...bond.memories],promises:(r.decisions||[]).filter(d=>d.promise).map(d=>d.choice),flags:[...r.flags],deltas:decision?.delta||bond.meters.map((v,i)=>v-[35,25,20,35][i])};
}
function ContinuityChecker(book,chapter,memory){
  const former=dreamStories[book.template]?.cast||[];
  const text=Object.values(chapter).join(' ');
  if(former.some((npc,i)=>npc.name!==book.cast[i]?.name&&text.includes(npc.name)&&!book.cast.some(n=>n.name===npc.name)))return false;
  return memory.choices.some(c=>chapter.opening.includes(c))&&book.cast.some(n=>n.name===chapter.speaker)&&!(book.bible.forbiddenContradictions||[]).some(c=>c&&JSON.stringify(chapter).toLowerCase().includes(c.toLowerCase()));
}
function generateNext(book,r){
  const memory=MemoryManager(r),next=r.chapter+1;
  confirmDream('custom_chapter_next',r.id+'/chapter/'+next,'Chapter '+(next+1),()=>{
    const chapter={...book.chapters[next%book.cast.length],speaker:book.cast[next%book.cast.length].name};
    chapter.opening=rt('{speaker} waits with the note. {name} remembers your choice: "{choice}".',{speaker:chapter.speaker,name:book.cast[r.chapter%book.cast.length].name,choice:memory.choices.at(-1)})+' '+chapter.line;
    if(!ContinuityChecker(book,chapter,memory))throw Error('continuity');
    book.chapters[next]=chapter;r.chapter=next;r.beat=0;r.verified=true;r.memory=memory;r.foundation=book;playDream(book,r);
  });
}
function visualSystem(visual){
  const {hudChrome,...system}=visual;return system;
}
function draftLife(reality){
  const source=templateFor(reality);
  return {id:crypto.randomUUID(),reality,setting:source.chapters[0].place,role:'Traveler',themes:[],mood:'Hopeful',stakes:'Keep a promise',surpriseLevel:'Gentle Journey',romance:'Low',conflict:'Low',avoid:'',premise:'',forbiddenContradictions:[],hero:structuredClone(state().protagonist||{name:'Ari',traits:[]}),cast:source.cast.map(n=>({...structuredClone(n),motivation:n.agenda}))};
}
function generateCast(d){
  const source=templateFor(d.reality);
  const index=Object.values(dreamStories).indexOf(source);
  const names=[['Akira','Aoi','Hinata','Rei','Yuna','Riku'],['Xinyi','Qiao','Zhen','Ming','Shuang','Wen'],['Ines','Luca','Noor','Elio','Mara','Leon'],['Nyx','Iris','Ash','Echo','Lux','Vale']][index];
  const offset=Math.floor(Math.random()*names.length);
  d.cast=source.cast.map((npc,i)=>({...structuredClone(npc),name:names[(offset+i)%names.length],motivation:npc.agenda,
    avatarSpec:{...npc.avatarSpec,style:(offset+i*3)%8,hair:(offset+i*2)%8,skin:(offset+i)%6}}));
}
function createJourney(){
  const key='dreamDraft/'+uid,saved=readStore(key);
  let step=saved.step||1,d=saved.d||draftLife(realities[0]),mood='neutral';
  d.id??=crypto.randomUUID();
  const save=()=>saveStore(key,{step,d});
  const field=(title,k,obj=d,options,host=panel)=>{
    const label=T(host,'label',rt(title)+' ');
    const input=T(label,options?'select':k==='premise'?'textarea':'input');if(options)options.forEach(v=>T(input,'option',v,{value:v}));
    input.value=obj[k]??'';input.oninput=()=>{obj[k]=input.value;save();};return input;
  };
  let panel;
  function draw(){
    main.innerHTML='<section class="wrap panel w4"></section>';panel=main.firstChild;
    T(panel,'small',rt('Sandbox Coins')+' · '+step+' / 5');T(panel,'h1',['Choose Reality','Define the Life','Build Protagonist','Create Cast','Foundation & Cost Preview'][step-1]);
    if(step===1){
      const grid=T(panel,'div',null,{className:'realityGrid'});
      realities.forEach(x=>{
        const card=action(grid,'',()=>{if(d.reality!==x)d=draftLife(x);if(!d.castGenerated){generateCast(d);d.castGenerated=true;}step++;save();draw();});
        card.innerHTML=dreamScene(templateFor(x),0,x);T(card,'strong',x);
      });
      T(panel,'a',rt('surprise')+' ('+rt('coinPrice',{n:0})+')',{href:'#/dreamlife/blindbox'});return;
    }
    if(step===2){
      for(const k of ['setting','role','mood','stakes','premise','avoid'])field(k,k);
      for(const x of ['Friendship','Belonging','Discovery','Ambition'])action(panel,x,()=>{d.themes=d.themes.includes(x)?d.themes.filter(t=>t!==x):[...d.themes,x];save();draw();}).setAttribute('aria-pressed',d.themes.includes(x));
      field('Surprise Level','surpriseLevel',d,['Gentle Journey','Unexpected Twists','Anything Can Happen']);
      for(const k of ['romance','conflict'])field(k+' intensity',k,d,['Low','Medium','High']);
    }
    if(step===2){const inspect=T(panel,'details');T(inspect,'summary','WorldBible · StoryVisualSystem');inspect.ontoggle=()=>{if(inspect.open){inspect.querySelector('pre')?.remove();T(inspect,'pre',JSON.stringify({WorldBible:d,StoryVisualSystem:visualSystem(templateFor(d.reality).visual)},null,2));}};}
    if(step===3){
      for(const p of Object.values(state().characters||{}))action(panel,p.name,()=>{d.hero=structuredClone(p);save();draw();});
      field('name','name',d.hero);const preview=T(panel,'figure');preview.innerHTML=portrait(d.hero,mood,true);
      for(const [k,opts] of Object.entries({style:['Bob','Waves','Long layers','Braids','Pixie','Side sweep','Wolf cut','Curtain bangs'],outfit:outfits,hair:hairColors,skin:skins,accessory:accessories})){
        const label=T(panel,'label',localTimeText(k)+' '),select=T(label,'select');
        opts.forEach((v,i)=>T(select,'option',colorNames[k]?.[i]||v,{value:i}));select.value=d.hero[k]||0;
        select.onchange=()=>{d.hero[k]=Number(select.value);save();preview.innerHTML=portrait(d.hero,mood,true);};
      }
      expressions.forEach(x=>action(panel,x,()=>{mood=x;draw();}));
    }
    if(step===4){
      action(panel,'Regenerate cast',()=>{generateCast(d);save();draw();});
      d.cast.forEach(n=>{
        const card=T(panel,'section',null,{className:'castEditor'});
        const figure=T(card,'figure');figure.innerHTML=portrait(n,'neutral',true);
        T(card,'strong',n.role);expressions.forEach(x=>action(card,x,()=>{figure.innerHTML=portrait(n,x,true);}));
        for(const k of ['name','role','agenda','secret','boundary','motivation'])field(k,k,n,null,card);});
    }
    if(step===5){
      if(d.cast.some(n=>!n.name.trim())||new Set(d.cast.map(n=>n.name.trim().toLowerCase())).size!==3){
        T(panel,'p',rt('Give each character a distinct name.'));action(panel,'Back',()=>{step--;save();draw();});return;
      }
      T(panel,'h2',d.setting);for(const n of [d.hero,...d.cast])T(panel,'span').innerHTML=portrait(n);
      T(panel,'pre',JSON.stringify({WorldBible:d,StoryVisualSystem:visualSystem(templateFor(d.reality).visual)},null,2));
      action(panel,rt('Create & Begin Chapter 1')+' ('+rt('coinPrice',{n:PRICING_TABLE.custom_world_create})+')',()=>{
        if(CRISIS_AND_GOVERNANCE_GUARD.test(JSON.stringify(d))){dreamSheet('Story paused','<p>'+esc(crisisSupport[language])+'</p>');return;}
        confirmDream('custom_world_create',d.id,d.setting,enrichment=>{launchFoundation(d,'Custom AI',enrichment);localStorage.removeItem(key);},()=>temporalAI('ask',{lang:language,scene:d.setting,question:JSON.stringify({task:'Write one short fictional opening paragraph within these bounds.',WorldBible:d}),sources:[]}));
      });
    }
    action(panel,'Back',()=>{step--;save();draw();});if(step<5)action(panel,rt('dlContinue'),()=>{d.forbiddenContradictions=d.avoid.split(',').map(x=>x.trim()).filter(Boolean);step++;save();draw();});
  }draw();
}
function blindBox(){
  const key='dreamBox/'+uid;
  let box=JSON.parse(sessionStorage.getItem(key)||'null');
  function roll(left){
    const list=realities.filter(x=>!box||templateFor(x).id!==templateFor(box.d.reality).id);const d=draftLife(list[Math.floor(Math.random()*list.length)]);
    d.hero={name:['Ari','Mika','Sol','Luca'][Math.floor(Math.random()*4)],...castLook(d.cast[0].avatarSpec.outfit,2)};
    d.twistIndex=Math.floor(Math.random()*3);d.seededTwist=templateFor(d.reality).chapters[d.twistIndex].reveal;
    box={left,d};sessionStorage.setItem(key,JSON.stringify(box));
  }
  if(!box)roll(3);
  const d=box.d,b=templateFor(d.reality);
  main.innerHTML='<section class="wrap panel w4"><h1>'+rt('surprise')+' · '+rt('coinPrice',{n:0})+'</h1>'+dreamScene(b,0,d.reality)+'<h2>'+esc(d.setting)+'</h2>'+portrait(d.hero)+portrait(d.cast[0])+'</section>';
  const panel=main.firstChild;T(panel,'p',[rt(d.reality),d.hero.name,b.chapters[0].opening,d.cast[0].name,d.cast[0].agenda].join(' · '));
  const details=T(panel,'details');T(details,'summary',rt('Art Direction'));T(details,'pre',JSON.stringify(visualSystem(b.visual),null,2));
  action(panel,rt('Reroll ({n}/3 left) · 0 Coins',{n:box.left}),()=>{if(box.left){roll(box.left-1);blindBox();}}).disabled=!box.left;
  action(panel,'Play This Dreamlife Now (0 Coins)',()=>launchFoundation(d,'Blind Box'));
}
