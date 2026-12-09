const PRICING_TABLE = Object.freeze({core_choice:0, premium_dialogue:6, private_npc_scene:12, portrait_variant:8, custom_chapter_next:15, chapter_unlock:20, custom_world_create:40});
const universeKey = uid => 'wi_v2_remaster_v1:' + uid;
const walletKey = uid => 'wi_v2_wallet_v1:' + uid;
function readStore(key) {
  try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
}
function saveStore(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
class WalletLedger {
  constructor(uid) { this.key = walletKey(uid);
    if(localStorage.getItem(this.key) == null){
      saveStore(this.key,{starter:{item:'Starter Sandbox Grant',status:'grant',cost:-120,amount:'+120',balance:'0 -> 120',before:0,after:120,world:'Sandbox',time:Date.now()}});
    } }
  get entries() { return readStore(this.key); }
  get balance() { const entries=this.entries; return (entries.starter?0:120) + Object.values(entries).reduce((sum, x) => sum - x.cost, 0); }
  isCommitted(key,item){return Object.entries(this.entries).some(([k,v])=>(k===key||k.startsWith(key+'/retry/'))&&v.item===item&&(v.status??'committed')==='committed');}
  record(id,item,cost,status,world) {
    const entries=this.entries;
    const before=this.balance;
    if(Object.hasOwn(entries,id)){
      if(entries[id].status==='refunded' && entries[id].item===item){
        let attempt=1;
        while(entries[id+'/retry/'+attempt]?.status==='refunded')attempt++;
        return this.record(id+'/retry/'+attempt,item,cost,status,world);
      }
      return entries[id].item===item;
    }
    if(cost>before)return false;
    saveStore(this.key,{...entries,[id]:{item,cost,status,world,before,after:before-cost,time:Date.now()}});
    return true;
  }
  purchase(id,item,world='Dreamlife') {
    return !!id && Object.hasOwn(PRICING_TABLE,item) && this.record(id,item,PRICING_TABLE[item],'committed',world);
  }
  grant(daily){
    return this.record(daily?'daily/'+new Date().toISOString().slice(0,10):crypto.randomUUID(),daily?'Daily reflection':'Starter refill',daily?-30:-100,'grant','Sandbox');
  }
  refund(id){
    const attempts=Object.keys(this.entries).filter(k=>k.startsWith(id+'/retry/')&&this.entries[k].status==='committed');
    if(attempts.length)id=attempts.at(-1);
    const entry=this.entries[id];
    if(!entry||entry.status!=='committed')return;
    const entries=this.entries;
    entries[id]={...entry,status:'refunded'};
    const before=this.balance;
    entries[id+'/refund']={...entry,cost:-entry.cost,before,after:before+entry.cost,status:'refunded',time:Date.now()};
    saveStore(this.key,entries);
  }
}
function mergeGuest(uid) {
  if (uid === 'guest') return;
  const guest = readStore(universeKey('guest')), account = readStore(universeKey(uid));
  saveStore(universeKey(uid), {...guest,...account,introSeen:!!(guest.introSeen || account.introSeen), runs:{...guest.runs,...account.runs}, ...Object.fromEntries(['timelines','memories','bookmarks','dreamRuns','dreamSaves','characters'].map(k=>[k,{...guest[k],...account[k]}]))});
  if(localStorage.getItem(walletKey('guest'))!==null)saveStore(walletKey(uid), {...readStore(walletKey('guest')),...readStore(walletKey(uid))});
  localStorage.removeItem(walletKey('guest'));
  localStorage.removeItem(universeKey('guest'));
}
function legacyRuns() { return Object.values(readStore('wi5').runs || {}).filter(r => r && r.id && r.caseId); }
function temporalSave(uid,section,id,record){
  const key=universeKey(uid),data=readStore(key);
  const entries={...data[section]};
  if(record)entries[id]=record;else delete entries[id];
  saveStore(key,{...data,[section]:entries});
}
function walletStore(){
  const ledger=new WalletLedger(uid),panel=archivePanel();
  T(panel,'h1',rt('wallet'));T(panel,'strong',rt('coins',{n:ledger.balance}));
  const prices=T(panel,'dl');prices.className='walletPrices';
  for(const [item,cost] of Object.entries(PRICING_TABLE)){
    const pair=T(prices,'div');
    if(item==='core_choice')T(pair,'dt',rt('Core Narrative Choices: FREE (0 Coins)'));
    else {T(pair,'dt',rt(item));T(pair,'dd',rt('coinPrice',{n:cost}));}
  }
  for(const [label,daily] of [['Claim Daily Reflection Bonus +30 Coins',true],['Sandbox Starter Refill +100 Coins',false]])action(panel,label,()=>{ledger.grant(daily);render();});
  const scroll=T(panel,'div');scroll.className='walletLedgerScroll';
  const table=T(scroll,'table'),head=T(T(table,'thead'),'tr');
  for(const col of ['Timestamp','World','Item','Amount','Balance Before -> After','Status'])T(head,'th',col);
  const body=T(table,'tbody');
  if(!Object.keys(ledger.entries).length)T(T(body,'tr'),'td',rt('Your coin history starts here.'),{colSpan:6});
  let balance=ledger.entries.starter?0:120;
  for(const v of Object.values(ledger.entries).sort((a,b)=>(a.time||0)-(b.time||0))){
    const row=T(body,'tr'),before=balance;balance-=v.cost;
    for(const cell of [v.time?new Date(v.time).toLocaleString():'Legacy',v.world||'Dreamlife',rt(v.item),v.cost<0?'+'+(-v.cost):-v.cost,(v.before??before)+' -> '+(v.after??balance)])T(row,'td',String(cell));
    const status=v.status||'committed';
    const pill=T(T(row,'td'),'span',rt(status));pill.className='ledgerStatus '+status;
  }
}
function archivePanel(){main.innerHTML='<section class="wrap panel w4"></section>';return main.firstChild;}
function parseUniverseBackup(json){
  const backup=JSON.parse(json);
  const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  if(backup.version!==1||!record(backup.universe)||!record(backup.wallet))throw Error('Invalid backup');
  const data=backup.universe;
  for(const [key,value] of Object.entries(data)){
    if(['dreamRuns','dreamSaves','runs','characters','bookmarks','timelines','memories'].includes(key)&&
       (!record(value)||!Object.values(value).every(record)))throw Error('Invalid collection');
  }
  for(const v of Object.values(backup.wallet))if(!record(v)||!Number.isSafeInteger(v.cost))throw Error('Invalid transaction');
  for(const v of [...Object.values(data.dreamRuns||{}),...Object.values(data.dreamSaves||{})]){
    const book=v.foundation||dreamStories[v.book];
    if(!book||!Array.isArray(book.cast)||book.cast.length!==3||!Array.isArray(book.chapters)||
       !Number.isInteger(v.chapter)||!book.chapters[v.chapter]||!Number.isInteger(v.beat)||v.beat<0||v.beat>6||
       ![v.history,v.flags,v.bonds].every(Array.isArray)||v.bonds.length!==3||
       !v.bonds.every(b=>b&&Array.isArray(b.memories)&&Array.isArray(b.meters)&&b.meters.length===4&&b.meters.every(Number.isFinite)))throw Error('Invalid dream');
    if(v.foundation){
      if(!Object.hasOwn(dreamStories,book.template))throw Error('Invalid genre');
      book.visual=structuredClone(dreamStories[book.template].visual);
    }
  }
  return backup;
}
function universeHub(tab='timelines',onlyMarked=false){
  const panel=archivePanel(),data=state();T(panel,'h1',rt('universe'));
  action(panel,'Export JSON Backup',()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,universe:data,wallet:new WalletLedger(uid).entries})],{type:'application/json'}));
    const a=T(panel,'a',null,{download:'whatif-universe.json',href:url});a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  const file=T(panel,'input',null,{type:'file',accept:'.json',hidden:true});
  action(panel,'Import JSON Backup',()=>file.click());file.onchange=async()=>{
    try{
      const backup=parseUniverseBackup(await file.files[0].text());
      dreamSheet('Import JSON Backup','<p>'+rt('Replace this profile with your backup?')+'</p><button data-import>'+rt('Confirm')+'</button>');
      dialog.querySelector('[data-import]').onclick=()=>{saveStore(universeKey(uid),backup.universe);saveStore(walletKey(uid),backup.wallet);dialog.close();render();};
    }catch{T(panel,'p','Invalid backup');}
  };
  const tabs={timelines:'My Timelines',dreamRuns:'My Dreamlife',characters:'My Characters',memories:'My Memories'};
  const nav=T(panel,'nav');for(const k of Object.keys(tabs))action(nav,rt(k+'Tab'),()=>universeHub(k));
  T(panel,'h2',rt(tab+'Tab'));
  if(tab==='timelines')action(panel,onlyMarked?'Show all':'Bookmarks',()=>universeHub(tab,!onlyMarked));
  const records=Object.entries(data[tab]||{}).reverse();
  if(tab==='memories'){
    for(const [id,v] of Object.entries(data.timelines||{}))records.push([id,{...v,title:rt('Price of Choice Receipt')+' · '+v.title}]);
    for(const r of Object.values(data.dreamRuns||{}))r.bonds.forEach((b,i)=>{const npc=(r.foundation||dreamStories[r.book]).cast[i];for(const t of b.memories)records.push([r.id,{title:npc.name,text:t,updatedAt:r.updatedAt}]);});
    records.sort((a,b)=>b[1].updatedAt-a[1].updatedAt);
  }
  const hasBookmark=v=>Object.values(data.bookmarks||{}).some(x=>x.id===v.id);
  if(!records.some(([,v])=>!onlyMarked||hasBookmark(v)) && !(tab==='timelines'&&!onlyMarked&&legacyRuns().length)){
    const [message,label,route]={
      timelines:['Your first choice begins a timeline.','Explore World 01','world1'],
      dreamRuns:['A new chapter is waiting for you.','Enter Dreamlife','dreamlife'],
      characters:['Give your first character a face and a name.','Open Character Room','dreamlife/characters'],
      memories:['Meet the cast to collect your first memory.','Enter Dreamlife','dreamlife']
    }[tab];
    const empty=T(panel,'section');empty.className='universeEmpty';
    T(empty,'p',rt(message));T(empty,'a',rt(label),{href:'#/'+route});
  }
  for(const [id,v] of records){
    if(tab==='timelines'&&onlyMarked&&!Object.values(data.bookmarks||{}).some(x=>x.id===v.id))continue;
    const card=T(panel,'article');
    if(tab==='dreamRuns'){
      const b=v.foundation||dreamStories[v.book];if(!b)continue;T(card,'h3',b.title);T(card,'p',rt(b.kind||'Curated')+' · '+rt('Chapter {n}',{n:v.chapter+1})+(v.beat===6?' · '+dreamEnding(v,b):''));
      T(card,'a',rt('dlResume'),{href:'#/dreamlife/play/'+encodeURIComponent(v.book)+'/'+encodeURIComponent(id)});
    }else if(tab==='characters'){
      T(card,'span').innerHTML=portrait(v);T(card,'strong',v.name);
      const activate=()=>saveStore(universeKey(uid),{...state(),protagonist:v});
      action(card,'Set Active',()=>{activate();universeHub(tab);}).disabled=v.id===data.protagonist?.id;action(card,'Edit in Character Room',()=>{activate();location.hash='/dreamlife/characters';});
    }else{
      T(card,'h3',v.kind?rt(v.kind)+' · '+v.title:v.title);if(tab==='timelines')T(card,'small',rt(temporalModes[v.mode]||v.mode));if(tab==='timelines'){T(card,'a','Reopen',{href:worldUrl(v.mode,v.id)});action(card,'View Receipt',()=>dreamSheet(v.title,'<p>'+esc(v.text)+'</p>'));}else T(card,'p',v.text);
    }
    if(tab==='characters'||tab==='timelines')action(card,'Delete',()=>{if(confirm(rt('Delete {name}?',{name:v.name||v.title}))){temporalSave(uid,tab,id,null);if(tab==='characters'&&v.id===state().protagonist?.id){const updated=state();delete updated.protagonist;saveStore(universeKey(uid),updated);}universeHub(tab);}});
  }
  if(tab==='timelines'&&!onlyMarked)for(const v of legacyRuns()){
    const card=T(panel,'details');T(card,'summary',rt('Legacy')+' · '+(v.title||v.caseId));T(card,'pre',JSON.stringify(v,null,2));
  }
}
