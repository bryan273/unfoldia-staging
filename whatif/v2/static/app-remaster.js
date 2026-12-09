const main=document.querySelector('main'), dialog=document.querySelector('dialog');
const auth=window.UnfoldiaAccountV2;
const timeModes=['past','present','future'], previews=['stories','character','create','surprise'];
const scenarios=['move','career'], stories=['campus','jade','coast','neon'];
const genres=['school_youth','historical_fantasy','dream_lifestyle','scifi_alt'];
let stage, uid='guest', doorIndex=1;
const state=()=>readStore(universeKey(uid));
const esc=value=>stripEmDash(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(route,label,cls='')=>'<a class="'+cls+'" href="#/'+route+'">'+rt(label)+'</a>';
const chips=(route,keys)=>'<div class="chips">'+keys.map(k=>link(route+'/'+k,k)).join('')+'</div>';
function enterHub(){
  saveStore(universeKey(uid),{...state(),introSeen:true});
  location.hash='/hub';
}
function syncUser(){
  const user=auth.getCachedMe()?.user;
  uid=String(user?.id || user?.uid || user?.username || 'guest');
  mergeGuest(uid);
}
function chromeShell(){
  document.documentElement.lang=language;
  document.querySelector('header').innerHTML='<a class="brand" href="#/hub">WHAT IF? <sup>V2</sup></a><nav>'+
    link('hub','explore')+link('universe','universe')+link('wallet','wallet')+'</nav><div class="tools"><a class="balance" href="#/wallet">'+rt('coins',{n:new WalletLedger(uid).balance})+'</a><button id="account">'+esc(auth.displayName(auth.getCachedMe()?.user)||rt('account'))+'</button><select aria-label="Language">'+
    Object.entries(languages).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></div>';
  const select=document.querySelector('header select');
  select.value=language;
  select.onchange=()=>{language=select.value;localStorage.setItem('wi_remaster_language',language);render();};
  document.querySelector('#account').onclick=accountDialog;
  document.querySelector('footer').innerHTML='<span>What If? by Unfoldia Lab · getunfoldia.com</span><nav><a href="../">'+rt('baseline')+'</a><a href="../v1/">'+rt('classic')+'</a></nav>';
}
function accountDialog(){
  let challenge='';
  dialog.innerHTML='<form><div class="tools"><h2>'+rt('account')+'</h2><button type="button" aria-label="×">×</button></div><div class="fields"></div><p role="status"></p><div id="google"></div></form>';
  const form=dialog.querySelector('form'), fields=form.querySelector('.fields'), status=form.querySelector('[role=status]');
  form.querySelector('button').onclick=()=>dialog.close();
  const input=(key,type)=>'<label>'+rt(key)+'<input name="'+key+'" type="'+type+'"></label>';
  const action=key=>'<button value="'+key+'">'+rt(key)+'</button>';
  fields.innerHTML=uid!=='guest'?action('logout'):input('email','email')+input('password','password')+input('handle','text')+'<div class="chips">'+['login','otp','register'].map(action).join('')+'</div>';
  const done=()=>{syncUser();dialog.close();render();};
  form.onsubmit=async event=>{
    event.preventDefault();
    const button=event.submitter;
    if(!button || form.dataset.busy)return;
    form.dataset.busy='1';
    const data=Object.fromEntries(new FormData(form));
    try{
      let result;
      switch(button.value){
        case 'logout': await auth.signOut();break;
        case 'login': result=await auth.loginPassword(data.email,data.password,language);break;
        case 'otp': result=await auth.requestCode(data.email,language);break;
        case 'verify': await auth.verifyCode(challenge,data.otp,false);break;
        case 'register': result=await auth.registerAccount({...data,lang:language});break;
      }
      if(result?.challenge){
        challenge=result.challenge;
        fields.innerHTML='<label>'+rt('otp')+'<input name="otp" autocomplete="one-time-code" inputmode="numeric" required pattern="[0-9]{6}"></label>'+action('verify');
        status.textContent=rt('check');
      }else if(result?.pending){status.textContent=rt('check');}
      else done();
    }catch(error){status.textContent=stripEmDash(error.message);}
    finally{delete form.dataset.busy;}
  };
  dialog.showModal();
  if(uid==='guest')auth.mountGoogleButton(form.querySelector('#google'),{onSuccess:done,onError:e=>status.textContent=stripEmDash(e.message)});
}
function threshold(){
  main.innerHTML='<section class="threshold"><div class="title"><h1>WHAT IF?</h1><strong>'+rt('Every Choice Has a Price.')+'</strong><p>'+rt('invite')+'</p></div><div class="stage"><div class="doorHits">'+['wood','ivory','pearl'].map((k,i)=>'<button><span>0'+(i+1)+' · '+rt(k)+'</span></button>').join('')+'</div></div><div class="tools introTools"><button class="mobileOnly" aria-label="‹">‹</button><button class="skip">'+rt('Enter the worlds')+'</button><button class="mobileOnly" aria-label="›">›</button></div></section>';
  const host=main.querySelector('.stage');
  stage=new ThreeDoorsStage3D(host,enterHub);
  const hits=[...host.querySelectorAll('button')];
  function focus(i){
    doorIndex=(i+3)%3;
    stage.focus(doorIndex);
    hits.forEach((b,n)=>b.classList.toggle('active',n===doorIndex));
  }
  focus(doorIndex);
  hits.forEach((b,i)=>{
    b.onpointerenter=e=>{if(e.pointerType==='mouse')focus(i);};
    b.onfocus=()=>focus(i);
    b.onclick=()=>stage.open(i);
  });
  let startX;
  host.ontouchstart=e=>startX=e.touches[0].clientX;
  host.addEventListener('touchend', e=>{
    const dx=e.changedTouches[0].clientX-startX;
    if(Math.abs(dx)>32){e.preventDefault();focus(doorIndex-Math.sign(dx));}
  },{passive:false});
  const [prev,next]=main.querySelectorAll('.mobileOnly');
  prev.onclick=()=>focus(doorIndex-1);
  next.onclick=()=>focus(doorIndex+1);
  main.querySelector('.skip').onclick=enterHub;
}
function resumeRail(){
  const saved=Object.values(state().runs || {}).filter(Boolean).sort((a,b)=>(b.updatedAt || 0)-(a.updatedAt || 0)).map(r=>{
    const world=r.world==='dreamlife'?'dreamlife':'world1';
    const section=[...stories,...scenarios,...timeModes,...previews].includes(r.section)?'/'+r.section:'';
    return '<a href="#/'+world+section+'">'+esc(r.title || rt(section.slice(1) || world))+'</a>';
  });
  for(const r of legacyRuns())saved.push('<a href="../#/play/'+encodeURIComponent(r.caseId)+'/'+encodeURIComponent(r.id)+'">'+esc(r.title || r.caseId)+'</a>');
  return '<section class="section"><h2>'+rt('resume')+'</h2><div class="chips">'+(saved.join('') || rt('empty'))+'</div></section>';
}
function portal(world,num,desc,keys,theme){
  return '<article class="portal" data-wi-world="'+theme+'"><small>'+rt('world')+' '+num+'</small><h2>'+link(world,world)+'</h2><p>'+rt(desc)+'</p>'+chips(world,keys)+'</article>';
}
function featureList(world,keys){
  return '<div class="features">'+keys.map((k,i)=>'<a class="feature" data-story-genre="'+(world==='dreamlife'?genres[i]:'dream_lifestyle')+'" href="#/'+(world==='world1'?'world1/now/'+(k==='move'?'tier1_home':'career'):world+'/'+k)+'">'+rt(k)+' ↗</a>').join('')+'</div>';
}
function hub(){
  main.innerHTML='<div class="title"><h1>'+rt('headline')+'</h1><p>'+rt('sub')+'</p></div><div class="stage hubStage"></div><div class="wrap"><div class="portals">'+portal('world1','01','timeDesc',timeModes,'w1-past')+portal('dreamlife','02','dreamDesc',previews,'w2-hub')+'</div>'+resumeRail()+['world1','dreamlife'].map((w,i)=>'<section class="section"><h2>'+rt(w)+'</h2>'+featureList(w,i?stories:scenarios)+'</section>').join('')+'<section class="section"><h2>'+rt('how')+'</h2><ol class="steps">'+['choose','decide','return'].map(k=>'<li>'+rt(k)+'</li>').join('')+'</ol></section>'+link('doors','replay','skip')+'</div>';
  stage=new UnifiedWorldHub3D(main.querySelector('.stage'));
  main.onpointermove=e=>stage.pan=e.clientX/innerWidth*2-1;
  main.querySelectorAll('.portal').forEach((p,i)=>p.onpointermove=e=>{e.stopPropagation();stage.pan=i*2-1;});
}
function render(){
  clearDream();stage?.dispose();stage=null;main.onpointermove=null;
  const [route,sub]=location.hash.slice(2).split('/');
  if(!['doors','hub','world1','dreamlife','wallet','universe','admin'].includes(route)){
    location.replace('#/'+(state().introSeen?'hub':'doors'));return;
  }
  chromeShell();
  document.body.dataset.wiWorld=route==='dreamlife'?'w2-hub':'w1-'+(timeModes.includes(sub)?sub:'past');
  if(route==='doors')threshold();
  else if(route==='hub')hub();
  else if(route==='world1') temporalRoute(sub,location.hash.split('/')[3]);
  else {
    let body='';
    if(route==='dreamlife'){
      dreamRoute(sub,...location.hash.split('/').slice(3));scrollTo(0,0);return;
    }else if(route==='universe'){universeHub();return;}
    else if(route==='wallet'){walletStore();return;}
    else body='<a href="../#/admin">'+rt('baseline')+'</a>';
    main.innerHTML='<div class="wrap"><section class="panel">'+link('hub','explore')+'<h1>'+rt(route)+'</h1>'+body+'</section></div>';
  }
  scrollTo(0,0);
}
syncUser();
addEventListener('hashchange',render);
render();
if(auth.getToken())auth.refreshMe().then(()=>{syncUser();render();}).catch(()=>{});
