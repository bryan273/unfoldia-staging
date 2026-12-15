// All times are media seconds. No dependency on the other campaign's frame rate.
const cues={
  intro:[[.54,1.97,'wet'],[2.23,3.91,'call'],[4.77,8.34,'relief'],[10.34,11.75,'taps'],
    [11.76,13.98,'chained'],[14.53,19.68,'warning'],[20.7,25.8,'promise'],[26.38,29.51,'intro'],[29.55,30.98,'tune']],
  ending:[[1.2,3.93,'five'],[4.53,8.97,'reply'],[14,17.94,'song'],[18,19.54,'oar']]
};
export function cinema({SET,net,G,menu},text,release,activate){
  const params=new URLSearchParams(location.search);
  const enabled=params.get('qa')!=='1'||params.get('film')==='1';
  const root=document.createElement('section');
  root.id='ferryCinema';
  root.innerHTML=`<style>
    #ferryCinema{position:fixed;inset:0;z-index:24;color:#fff0d3;font:20px/1.6 Georgia,serif;text-align:center}
    #ferryCinema video{width:100%;height:100%;object-fit:cover;display:block;background:black}
    #ferryCinema output{position:absolute;bottom:12%;left:50%;width:max-content;max-width:93%;transform:translateX(-50%);white-space:pre-line;text-shadow:0 2px 5px black}
    #ferryCinema output:not(:empty){padding:6px 18px;background:#090706be;border-left:2px solid #cea56b}
    #ferryCinema footer{position:absolute;bottom:4%;right:3%}
    #ferryCinema button{background:#170f0ced;border:1px solid #a58157;padding:9px 18px;margin:4px;color:inherit;cursor:pointer}
    #ferryCinema[data-mode="results"]{background:radial-gradient(#26150f,#060505)}
    #ferryCinema[data-mode="results"] output{bottom:46%;font-size:25px}
  </style><output aria-live="polite"></output><footer><button></button><button></button></footer>`;
  document.body.append(root);
  const out=root.querySelector('output'),[play,skip]=root.querySelectorAll('button');
  let video,kind,mode='',since=0,last=0,lastTime=0,held=false,finished=false,disposed=false;
  const stats={};
  function set(value){
    mode=root.dataset.mode=value;root.hidden=!value;since=performance.now();out.textContent='';
    play.hidden=true;skip.hidden=!value||value==='wait';
    skip.textContent=value==='results'?text('menu'):'[E] '+text('skip');
    release();
  }
  function clear(){
    const v=video;video=null;
    if(v){v.onended=v.onerror=v.onplaying=null;v.pause();v.removeAttribute('src');v.load();v.remove();}
  }
  function finish(){
    clear();
    if(kind==='ending'){finished=true;set('results');out.textContent=text('results')+'\n'+text('aboard');}
    else set('');
  }
  function recap(){
    clear();set('recap');
    out.textContent=(kind==='ending'?['five','reply']:['recapA','recapB']).map(text).join('\n');
  }
  function attempt(v){
    last=performance.now();play.hidden=true;play.onclick=()=>{activate();attempt(v);};
    v.play().catch(err=>{
      if(video!==v||disposed)return;
      if(err.name==='NotAllowedError'){set('blocked');play.hidden=false;play.textContent=text('play');}
      else if(err.name!=='AbortError')v.onerror?.();
    });
  }
  function start(reel){
    kind=reel;set('film');
    if(document.pointerLockElement)document.exitPointerLock?.();
    stats.firstPicture=null;
    if(navigator.connection?.saveData||reel==='intro'&&G.mp&&!G.host&&net.start?.mid)return recap();
    const types=['mp4','webm'];
    if(!document.createElement('video').canPlayType('video/mp4; codecs="avc1.64001f, mp4a.40.2"'))types.reverse();
    function load(){
      clear();if(!types.length)return recap();
      const v=video=document.createElement('video');
      root.prepend(v);v.style.opacity=0;v.playsInline=true;v.volume=SET.vol;v.muted=!SET.vol;
      stats.variant=types.shift();v.src='assets/map02/media/m02_'+kind+'.'+stats.variant;
      lastTime=0;v.onerror=()=>{if(video===v)load()};v.onended=finish;
      v.onplaying=()=>{if(video===v){if(mode==='blocked')set('film');stats.firstPicture??=performance.now()-since;last=performance.now();v.style.opacity=1;}};
      attempt(v);
    }
    load();
  }
  skip.onclick=()=>{activate();if(mode==='results')menu();else finish();};
  set('');if(enabled)start('intro');
  function update(state){
    if(state.phase==='aboard'&&!finished&&kind!=='ending'){
      try{localStorage.setItem('ferry.completed.v3',state.runID);}catch{}
      if(enabled)start('ending');else finished=true;
    }
    const now=performance.now();
    if(mode==='recap'&&now-since>5500)finish();
    if(mode==='film'&&video){
      const t=video.currentTime;
      video.volume=SET.vol;video.muted=!SET.vol;
      if(t!==lastTime){lastTime=t;last=now;play.hidden=true;}
      const stalled=now-last;
      if(stalled>=8000)return recap();
      if(stalled>=4000){play.hidden=false;play.textContent=text('stall');play.onclick=recap;}
      const cue=cues[kind].find(([a,b])=>a<=t&&t<b);
      out.textContent=cue?text(cue[2]):'';
      if(video.readyState>=2)video.style.opacity=kind==='intro'?Math.min(1,Math.max(0,(36-t)*3)):Math.min(1,t*6);
    }
    if(mode===''&&state.waiting)set('wait');
    if(mode==='wait'){
      if(!state.waiting)set('');
      else out.textContent=text('wait')+' · '+Math.ceil(state.waiting/30);
    }
  }
  return {update,stats,get loading(){return mode==='film'&&kind==='intro'&&video?.readyState<2},
    get opaque(){return mode==='film'&&video?.style.opacity==='1'},
    get time(){return video?.currentTime||0},get mode(){return mode},get ready(){return !mode||mode==='wait'},
    key(code,repeat){
      if(!mode)return code==='KeyE'&&held;
      if(code==='KeyE'&&!repeat&&!held&&!skip.hidden){held=true;skip.click();}
      return true;
    },up(code){if(code==='KeyE')held=false;},
    dispose(){disposed=true;clear();root.remove();}};
}