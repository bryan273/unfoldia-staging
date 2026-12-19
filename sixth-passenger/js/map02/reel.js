const cues={
  opening:[[.52,4.27,'where'],[5.236,8.73,'film01'],[9.498,12.9,'film02'],[13.46,16.872,'film03'],
    [17.718,21.133,'film04'],[22.71,26.884,'film05'],[30.39,34.291,'title'],[35.667,39.83,'film06']],
  workshop:[[.3,3.72,'film11'],[4.14,7.551,'film12']],
  storm:[[.61,4.49,'film21'],[5.17,8.263,'film22']],
  silk:[[.57,4.31,'film31'],[4.843,8.472,'film32']],
  flood:[[.417,4.251,'film41'],[4.579,8.397,'film42']],
  release:[[.61,3.91,'film51'],[5.217,8.216,'film52'],[15.841,20.366,'film53']],
  debt:[[.52,4.062,'film61'],[9.724,13.03,'film62'],[15.438,18.217,'film63']]
};
export const durations={opening:42,workshop:8,storm:9,silk:9,flood:9,release:23,debt:20};
const prefix='assets/map02/film/';
export function projection(api,text,release,sound,send){
  const q=new URLSearchParams(location.search),fast=q.has('qa')&&q.get('fast')==='1';
  const lead=window.ferryLead;delete window.ferryLead;
  if(lead){clearTimeout(lead.timer);if(lead.skipEarly)removeEventListener('keydown',lead.skipEarly);}
  const root=document.createElement('section');
  root.id='ferryFilm';root.hidden=true;
  root.innerHTML=`<style>
    #ferryFilm{position:fixed;inset:0;z-index:30;background:#0b0909 center/cover no-repeat;color:#f4e6cb;cursor:auto;text-align:center;font:clamp(17px,1.58vw,34px)/1.45 Georgia,serif}
    #ferryFilm:lang(vi){font-family:"Segoe UI",sans-serif}
    #ferryFilm[hidden],#ferryFilm [hidden]{display:none!important}
    #ferryFilm video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#090707}
    #ferryFilm output{position:absolute;left:50%;bottom:12%;transform:translateX(-50%);width:max-content;max-width:84%;white-space:pre-line;text-wrap:balance;letter-spacing:.018em;text-shadow:0 1px 4px #000,0 0 13px #060303}
    #ferryFilm output:not(:empty){padding:.3em 1.12em;background:linear-gradient(90deg,transparent,#100d0cd6 11% 89%,transparent)}
    #ferryFilm[data-show=results]:before,#ferryFilm[data-show=recap]:before,#ferryFilm[data-show=wait]:before{content:'';position:absolute;inset:0;background:radial-gradient(#1a0f0f91,#030304e2)}
    #ferryFilm[data-show=results] output,#ferryFilm[data-show=recap] output,#ferryFilm[data-show=wait] output{bottom:42%;max-width:min(78vw,850px);font-size:1.14em;line-height:1.67}
    #ferryFilm h2{font:normal clamp(26px,4.8vw,84px)/1.1 Georgia,serif;letter-spacing:.037em;margin-bottom:.52em}
    #ferryFilm footer{position:absolute;bottom:3%;right:3%;display:flex;gap:.94em}
    #ferryFilm button{padding:.6em 1.01em;border:1px solid #ae885f70;background:#140f0ed9;color:#eddac0;border-radius:0;font:500 clamp(13px,1.03vw,22px)/1.4 system-ui,sans-serif;cursor:pointer}
    #ferryFilm button:hover{border-color:#d9bd8e}
  </style><output></output><footer><button></button><button></button></footer>`;
  document.body.append(root);
  const out=root.querySelector('output'),[audio,skip]=root.querySelectorAll('button');
  const stats={first:lead?.first||0,plays:[],fallbacks:[]};
  let current=null,stage='',mode='',last=0,lastTime=-1,serial=0,stopped=false,used=false,ending='',token='';
  function remove(){
    const v=current;current=null;
    if(v){v.onended=v.onerror=v.onplaying=null;v.pause();v.remove();}
    root.style.opacity='';
  }
  function set(next){
    mode=next;root.hidden=!next;root.dataset.show=next;
    out.replaceChildren();skip.hidden=next==='wait';audio.hidden=true;
    skip.textContent=next==='results'?text('menu'):'[E]  '+text('skip');
    release();
    if(next&&document.pointerLockElement)document.exitPointerLock?.();
    sound.silence(!!next);
  }
  function finish(){
    if(!mode||mode==='wait')return;
    if(mode==='results'){api.menu();return;}
    remove();set('wait');out.textContent=text('wait');send('seen',stage);
  }
  function recap(){
    remove();set('recap');
    const list=cues[stage]||[];
    out.textContent=list.filter((_,i)=>stage!=='opening'||[1,3,4,7].includes(i)).map(row=>text(row[2])).join('\n');
    stats.fallbacks.push(stage);
  }
  function results(){
    set('results');
    const title=document.createElement('h2');title.textContent=text(ending);
    out.append(title,text(ending+'End'));
  }
  function enable(){
    sound.wake();
    if(!current)return;
    current.muted=false;audio.hidden=true;
    current.play().catch(()=>{if(current)audio.hidden=false;});
  }
  function load(video,format,retry=false){
    const id=++serial;
    current=video;last=performance.now();lastTime=-1;
    video.removeAttribute('style');video.id='ferryReel';
    video.playsInline=true;video.disablePictureInPicture=true;video.preload='auto';
    video.poster=prefix+stage+'.jpg';video.volume=Math.min(1,api.SET.vol);
    if(!video.getAttribute('src'))video.src=prefix+stage+'.'+format;
    root.prepend(video);audio.hidden=!video.muted;
    video.onended=()=>{if(video===current)finish();};
    video.onerror=()=>{
      if(stopped||video!==current||id!==serial)return;
      if(retry)return recap();
      remove();load(document.createElement('video'),format==='webm'?'mp4':'webm',true);
    };
    const first=()=>{
      if(video===current&&!stats.first)stats.first=performance.now();
    };
    if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(first);
    else video.onplaying=first;
    audio.textContent=text('sound');
    if(video.ended)return finish();
    video.play().catch(err=>{
      if(stopped||video!==current||id!==serial)return;
      if(err.name==='NotAllowedError'){
        video.muted=true;audio.hidden=false;
        video.play().catch(()=>{if(current===video)recap();});
      }else if(err.name!=='AbortError')video.onerror?.();
    });
  }
  function begin(name){
    stage=name;remove();set('film');
    stats.plays.push(name);
    root.style.backgroundImage='url("'+prefix+name+'.jpg")';
    const early=name==='opening'&&!used&&lead;
    used=true;
    if(fast||early?.skip)return finish();
    if(navigator.connection?.saveData)return recap();
    const v=early?.v||document.createElement('video');
    const type=early?.format||(v.canPlayType('video/mp4; codecs="avc1.42E01E"')?'mp4':'webm');
    load(v,type);
  }
  function update(s,me){
    if(stopped)return;
    const movie=s.movie;
    if(movie&&token!==movie.token){
      token=movie.token;
      if(!movie.seen[me])begin(movie.name);
      else{remove();set('wait');out.textContent=text('wait');}
    }else if(!movie&&s.ending){
      if(!ending){ending=s.ending;remove();results();}
    }else if(!movie&&mode&&mode!=='results'){remove();set('');stage='';}
    if(mode!=='film'||!current)return;
    const v=current,t=v.currentTime;
    if(t>lastTime){lastTime=t;last=performance.now();}
    else if(!document.hidden&&performance.now()-last>6100){recap();return;}
    const cue=cues[stage]?.find(q=>t>=q[0]&&t<q[1]);
    const line=cue?text(cue[2]):'';
    if(out.textContent!==line)out.textContent=line;
    if(stage==='opening'&&t>41.41)root.style.opacity=String(Math.max(0,(42-t)/.59));
    if(v.ended)finish();
  }
  function dispose(){
    stopped=true;remove();lead?.v?.pause();lead?.v?.remove();root.remove();
  }
  audio.onclick=enable;skip.onclick=finish;
  return {stats,update,dispose,finish,get mode(){return mode;},get video(){return current;},get stage(){return stage;},get time(){return current?.currentTime||0;}};
}
