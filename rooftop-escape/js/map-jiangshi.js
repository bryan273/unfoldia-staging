import {registerCampaignBuilder} from './campaigns.js';
import {estate,firstLight} from './map02/estate.js';
import {company} from './map02/cast.js';
import {listening} from './map02/listening.js';
import {voyage} from './map02/voyage.js';
import {display} from './map02/display.js?v=gulungan1';
import {projection} from './map02/reel.js';
import {casebook} from './map02/casebook.js';
import {target,bearing,hiding,pages,watches,goal,order} from './map02/passages.js';
import {cell,grade,dist,clamp,rooms} from './map02/plan.js';
import {fixtures,stations} from './map02/set.js';
import {slide,visible,route} from './map02/navigation.js';
export {installMingText} from './map02/words.js?v=gulungan1';

export const reels={js_intro:{base:'assets/map02/film/opening',frames:1008}};
export const chapters=[];
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const ease=t=>t*t*(3-2*t);
const {sin,cos}=Math;

registerCampaignBuilder('jiangshi',api=>{
  const {THREE:T,renderer,player:p,KEY,mouse,G,SET}=api,qa=new URLSearchParams(location.search).has('qa');
  const text=key=>api.T('ming_'+key);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,innerWidth/innerHeight,.038,78);
  const exposure=renderer.toneMappingExposure,auto=renderer.shadowMap.autoUpdate,dpr=renderer.getPixelRatio(),shadowType=renderer.shadowMap.type;
  const before={pos:p.pos.clone(),yaw:p.yaw,pitch:p.pitch,weapon:p.weapon,on:p.on,dead:p.dead,down:p.down};
  function release(){
    for(const key in KEY)KEY[key]=false;
    mouse.dx=mouse.dy=0;mouse.lmb=false;
  }
  const telemetry={frames:0,times:[],entered:performance.now(),firstFrame:0,primed:0,firstLive:0,loaded:[],events:[]};
  let dead=false,acc=0,seconds=0,readyFrame=false,warm=false;
  let foot=0,stamina=1,winded=false,noise=0,event=0,aim,lastRoom,guideTick=0,guide,round=-1,checkpoint=-1,corrected=0;
  let cover=null,leaving=false,hiddenYaw=0,turning=0,tip=0,hurtAt=-10,ready;
  let sound,house,cast,ui,film,study,sim,s,preview,compiling=false,fullLight=false;
  const view={focus:0,walk:0,run:0,stride:0,stress:0,travel:0,cover:null,pace:0,near:false,hurt:0};
  const pending=new Set(),previews=new Map();
  const onGesture=()=>sound?.wake();
  const visibleLock=()=>!!(film?.mode||study?.id||s?.decision);
  const activate=()=>{if(!dead)sound.wake();};
  const self=()=>({id:sim.me,x:p.pos.x,z:p.pos.z,yaw:p.yaw,pitch:p.pitch,focus:mouse.lmb&&!visibleLock()&&!ui?.mapOpen(),use:!!KEY.KeyE&&!visibleLock()&&!ui?.mapOpen(),
    pause:!!G.uiLock,sprint:view.run>.5,moving:view.walk>.45});
  function dispose(){
    if(dead)return;
    dead=true;release();
    for(const timer of pending)clearTimeout(timer);
    pending.clear();previews.clear();
    preview?.dispose();film?.dispose();study?.dispose();cast?.dispose();sound?.dispose();house?.dispose();ui?.remove();
    renderer.renderLists.dispose();renderer.shadowMap.autoUpdate=auto;renderer.shadowMap.type=shadowType;
    if(renderer.getPixelRatio()!==dpr)renderer.setPixelRatio(dpr);
    renderer.toneMappingExposure=exposure;
    p.pos.copy(before.pos);const {pos,...rest}=before;Object.assign(p,rest);
  }
  function later(fn,delay){
    const timer=setTimeout(()=>{pending.delete(timer);if(!dead)fn();},delay);
    pending.add(timer);
  }
  function prime(name){
    if(previews.has(name))return;
    const image=new Image();image.decoding='async';image.fetchPriority='low';
    image.src='assets/map02/archive/'+name+'.webp';previews.set(name,image);
  }
  function prepare(ch){
    if(telemetry.loaded.includes(ch))return;
    telemetry.loaded.push(ch);
    const names=watches[ch-1].map(id=>pages[id]).filter(Boolean);
    if(ch===5)names.push('burn','restore','contract');
    names.forEach((name,i)=>later(()=>prime(name),i*360));
    const type=['','witness','porter','bride','bride'][ch-1];
    if(type)cast.load(type);
    if(G.mp)cast.load('boatman');
    if(ch===5)later(()=>cast.load('porter'),456);
    sound.stage(ch);
    // Build one sector between frames. Entry geometry always wins over background work.
    const batch=rooms.filter(r=>r.ch===ch).map(r=>r.id);
    function sector(){
      if(!batch.length)return;
      if(!document.hidden&&house.k.bytesPending<6){
        const id=batch.shift();if(!house.sectors.has(id))house.construct(id);
      }
      later(sector,346);
    }
    later(sector,476);
  }
  function key(code,repeat,trusted){
    if(trusted&&!repeat)activate();
    if(!sim.connected)return;
    if(s.decision){
      if(!repeat&&(code==='KeyE'||code==='Space'))sim.decide(code==='KeyE');return;
    }
    if(visibleLock()){
      if(!repeat&&(code==='KeyE'||code==='Space')){
        if(film.mode)film.finish();else study.quit();
      }
      return;
    }
    if(G.uiLock||s.movie||s.ending||s.lost)return;
    if(ui.key(code,repeat)||ui.mapOpen())return;
    KEY[code]=true;
    if(repeat||code!=='KeyE')return;
    const item=target(s,self());
    if(!item){ui.missedUse();return;}
    if(item.id==='locked'||item.id==='revive'||view.travel>0&&view.travel<1)return;
    sim.command('use',item.id);
  }
  function movement(dt){
    const me=sim.me;
    const locked=G.paused||G.uiLock||!sim.connected||s.decision||s.lost||s.movie||s.ending||s.boarded.includes(me)||s.down[me]||s.reading[me]||visibleLock()||ui?.mapOpen();
    const inside=hiding(s,me);
    if(inside&&inside!==cover){
      cover=inside;view.cover=inside;hiddenYaw=Math.atan2(-inside.fx,-inside.fz);
      p.pos.x=inside.ex;p.pos.z=inside.ez;
      turning=wrap(p.yaw-hiddenYaw);
      p.yaw=hiddenYaw;p.pitch=inside.type==='altar'?.033:-.046;
      release();
    }
    if(cover){
      leaving=!inside;
      view.travel=clamp(view.travel+(leaving?-1:1)*dt/.554,0,1);
      if(!view.travel&&leaving){cover=view.cover=null;leaving=false;}
    }
    if(!locked){
      const sens=SET.sens*.00162;
      const turn=dt*2.131;
      p.yaw+=(Number(!!KEY.ArrowLeft)-Number(!!KEY.ArrowRight))*turn-mouse.dx*sens;
      const tilt=(Number(!!KEY.ArrowUp)-Number(!!KEY.ArrowDown))*turn*.7;
      p.pitch=clamp(p.pitch+tilt-mouse.dy*sens,-1.218,1.181);
      if(cover){
        const diff=wrap(p.yaw-hiddenYaw);
        p.yaw=hiddenYaw+clamp(diff,-1.012,1.012);
        p.pitch=clamp(p.pitch,-.459,.451);
      }
    }
    mouse.dx=mouse.dy=0;
    const mobile=!locked&&!cover;
    const f=mobile?(KEY.KeyW?1:0)-(KEY.KeyS?1:0):0;
    const side=mobile?(KEY.KeyD?1:0)-(KEY.KeyA?1:0):0;
    const heading=Math.hypot(f,side);
    const sprint=!!(heading&&f>=0&&!winded&&(KEY.ShiftLeft||KEY.ShiftRight));
    const focus=mobile&&mouse.lmb;
    view.focus=clamp(view.focus+(focus?1:-1)*dt*5.32,0,1);
    let distance=0;
    if(heading){
      const velocity=(sprint?3.72:1.793)*(1-.238*view.focus)*(f<0?.77:1)*dt/heading;
      const x=p.pos.x,z=p.pos.z;
      slide(p.pos,(cos(p.yaw)*side-sin(p.yaw)*f)*velocity,(-cos(p.yaw)*f-sin(p.yaw)*side)*velocity,s.flags,.31);
      distance=Math.hypot(p.pos.x-x,p.pos.z-z);
      p.pos.y=grade(p.pos.x,p.pos.z);
    }
    const walking=distance>.001;
    const running=walking&&sprint;
    stamina=clamp(stamina+(running?-dt/7.3:dt/10),0,1);
    if(!stamina)winded=true;else if(stamina>.28)winded=false;
    const damp=1-Math.exp(-dt*9.55);
    view.walk+=((walking?1:0)-view.walk)*damp;
    view.run+=((running?1:0)-view.run)*damp;
    view.stride+=distance*(running?3.66:4.851);
    foot+=distance/(running?.877:.647);
    if(foot>=1){view.pace=1;foot%=1;}
  }
  function notes(){
    for(const e of s.events){
      if(e.seq<=event)continue;
      event=e.seq;
      if(qa)telemetry.events.push(e);
      const me=e.id===sim.me,local=me?null:e;
      if(e.type==='kindle')sound.cue('fold',e,.182,.81);
      if(e.type==='weigh'){
        if(e.detail==='pay'){
          sound.cue('iron',local,.18,1.16);
          later(()=>sound.cue('ink',local,.27,.74),610);
          later(()=>sound.cue('ear',e,.17,.87),1340);
        }else if(e.detail==='fare')sound.cue('bowl',local,.213,.89);
        else sound.cue('fold',local,.205);
      }
      if(e.type==='take'){
        const id=e.detail;
        const cue={mourn:'bowl',knock:'bar',ribbon:'silk',heat:'fold',drawer:'iron',binding:'bamboo',stele:'gong',gather:'fold',gatework:'iron',tag:'bowl',portrait:'fold',key:'iron',cloak:'bar',eyes:'ear',offering:'bowl',rubbing:'gong',badge:'iron',
          mirror:'ear',contract:'breach',chain:'iron',wheel:'hull',river:'gong',burn:'burn'}[id]||((stations[id]?.bolt||s.noise?.at===e.at)?'bar':'ink');
        sound.cue(cue,local,.32);
        if(stations[id]?.wick){
          ui.say('d_'+id,4.75);
          const reply={ledgerCopy:'bar',nightdress:'silk',lampblack:'bamboo',escort:'ear',unmarked:'bell',
            ashes:'bowl',trousseau:'silk',sisters:'ear',unmoor:'bamboo',manifest:'hull'}[id];
          later(()=>sound.cue(reply,e,.232,.85),487);
        }
        if(['salt','rice','cups','pin','beam','chain','belongings'].includes(id))ui.say('d_'+id,4.1);
        if(id==='restore'||id==='stele'){
          later(()=>ui.say(id==='restore'?'nameAloud':'smokeThree',4.517),634);
          later(()=>sound.cue(id==='stele'?'bell':'silk',e,.219,.802),362);
        }
        if(id==='knock'){
          const tap={x:-3.87,z:12.1,h:1.36};
          later(()=>sound.cue('bar',tap,.426,.824),292);
          later(()=>sound.cue('bar',tap,.358,.942),604);
          later(()=>sound.cue('bamboo',{x:-13.23,z:6,h:1.522},.322,.876),901);
          ui.say('d_knock',4.37);
        }
        if(id==='rope')later(()=>sound.cue('drip',{x:1.98,z:-.17,h:.43},.404,.729),791);
        if(id==='pattern'){
          later(()=>sound.cue('fold',e,.301,.744),152);
          later(()=>sound.cue('fold',{x:e.x-.76,z:e.z},.21,1.09),370);
        }
        if(id==='gather')for(const i of [0,3,6])later(()=>sound.cue('wet'+(i/3),{x:40.34-i*.946,z:5.79,h:.79},.239,.842+.029*i),i*196);
        if(id==='gather'){
          const cage={x:37.63,z:1.9,h:.948};
          later(()=>sound.cue('bamboo',cage,.254,.74),542);
          later(()=>sound.cue('ear',cage,.216,.849),807);
        }
        if(id==='mourn'){
          ui.say('d_mourn',4.26);
          later(()=>sound.cue('bowl',e,.371,.746),831);
        }
        if(id==='ribbon')ui.say('d_ribbon',2.619);
        if(id==='key')ui.say('shift');
        if(id==='invoice')ui.say('watcher',5.1);
        if(id==='stone')ui.say('porter',5);
        if(id==='contract')ui.say('bride',4.68);
        if(id==='thread')ui.say('quiet');
      }else if(e.type==='hurt'){
        sound.cue(e.seq%2?'gasp':'gasp2',local,.29);if(me){hurtAt=seconds;noise=1;}
      }else if(e.type==='alert'&&me){
        if(e.detail!=='witness')ui.say(e.detail,3.37);
        sound.cue(e.detail==='porter'?'bell':e.detail==='bride'?'silk':'ear',e,.31);
      }else if(e.type==='search'&&me)sound.cue(e.detail==='bride'?'silk':'bamboo',e,.34);
      else if(e.type==='rattle')sound.cue('bowl',e,.393,.657);
      else if(e.type==='slat')sound.cue('bamboo',e,me?.321:.166,e.detail==='bride'?1.149:.718);
      else if(e.type==='trace'&&me)sound.cue(e.detail==='wheel'?'iron':'ink',null,.15);
      else if(e.type==='wrong'&&me)study.wrong();
      else if(e.type==='in'||e.type==='out')sound.cue('bamboo',local,.186);
      else if(e.type==='snap')sound.cue('snap',e,.194);
      else if(e.type==='retry')ui.say('retry');
      else if(e.type==='board')sound.cue('hull',local,.29);
      else if(e.type==='reach')sound.cue('snap',e,.271);
    }
  }
  let catchlight;
  function sync(){
    const me=sim.me,my=s.poses[me];
    if(!my)return;
    if(round!==s.round||checkpoint!==s.reunited[me]||corrected!==(s.corrections[me]||0)){
      p.pos.set(my.x,grade(my.x,my.z),my.z);
      if(round!==s.round||checkpoint!==s.reunited[me]){
        p.pitch=my.pitch;p.yaw=my.yaw;cover=view.cover=null;
        view.travel=view.run=view.walk=view.focus=0;stamina=1;winded=false;noise=0;
        release();warm=false;guideTick=-1;lastRoom='';tip=0;
        if(round>0)prepare(s.chapter);
      }
      corrected=s.corrections[me]||0;round=s.round;checkpoint=s.reunited[me];
    }
    if(sim.connected){
      film.update(s,me);
      study.update(s,s.reading[me]||'');
    }
  }
  function environment(dt){
    const me=sim.me,o=self(),room=cell(o.x,o.z)||rooms[0];
    const active=Object.values(s.mobs).filter(a=>a.active);
    let nearest=25;
    for(const a of active)nearest=Math.min(nearest,dist(a,o));
    view.stress+=(clamp(1-(nearest-.31)/8.4,0,1)-view.stress)*(1-Math.exp(-dt*4.31));
    view.hurt=clamp(1-(seconds-hurtAt)/.88,0,1);noise=Math.max(0,noise-dt*1.79);
    const down=s.down[me],onboard=s.boarded.includes(me);
    const fov=SET.fov===72?66:clamp(SET.fov,55,81);
    const angle=fov-4.531*view.focus+3.71*view.run;
    if(camera.aspect!==innerWidth/innerHeight||Math.abs(camera.fov-angle)>.004){
      camera.aspect=innerWidth/innerHeight;camera.fov=angle;camera.updateProjectionMatrix();
    }
    const yaw=p.yaw,phase=view.stride,anim=view.walk*(1-view.travel);
    const sway=.012*anim*sin(phase)+view.run*.013*cos(phase);
    const y=grade(o.x,o.z)+(down?.398:1.62)+.016*anim*sin(phase*2)+.019*view.run*cos(phase*2)+.0048*sin(seconds*1.371);
    const tension=noise*.051+view.stress*view.stress*.00171;
    camera.position.set(o.x+sway*cos(yaw),y,o.z-sway*sin(yaw));
    camera.rotation.set(p.pitch+tension*sin(seconds*84)+.008*view.run*sin(phase*2),yaw,
      sway*.261+view.run*.012*sin(phase)+tension*cos(seconds*54)+(down?.369:0),'YXZ');
    if(cover){
      const t=ease(view.travel),offset=cover.type==='screen'?-.415:cover.type==='altar'?.108:.052;
      const eye=cover.type==='wardrobe'?1.608:cover.type==='screen'?1.222:.374;
      const lean=cover.type==='wardrobe'?-.304+.106*sin(wrap(p.yaw-hiddenYaw)):0;
      camera.position.x+=(cover.x+cover.fx*offset+cover.fz*lean-camera.position.x)*t;
      camera.position.z+=(cover.z+cover.fz*offset-cover.fx*lean-camera.position.z)*t;
      camera.position.y+=(cover.y+eye-camera.position.y)*t;
      if(!leaving)camera.rotation.y+=turning*(1-t);
    }
    if(onboard){
      camera.position.set(.53,.615,23.243);camera.lookAt(.459,.732,28.117);
    }
    if(room.id!==lastRoom||seconds>guideTick){
      lastRoom=room.id;guideTick=seconds+.35;guide=bearing(s,o);
    }
    const item=target(s,o);
    const nearby=guide?dist(guide,o):32;
    view.near=!!item&&item.id!=='locked'||nearby<1.696;
    view.noHand=!!down||onboard;
    house.update(s,o,seconds,dt,view);
    cast.update(s,me,dt);
    catchlight.intensity=0;
    if(guide&&!cover&&nearby<14){
      const dy=guide.y??grade(guide.x,guide.z)+1.19;
      catchlight.position.set(guide.x,dy+.288,guide.z);
      if(guide.turn!==undefined){
        catchlight.position.x+=.199*Math.sin(guide.turn*Math.PI/2);
        catchlight.position.z+=.199*Math.cos(guide.turn*Math.PI/2);
      }
      catchlight.intensity=(guide.id?.startsWith('bolt')?.69:guide.prop?.324:1.281)*(.854+.146*sin(seconds*2.3));
      if(nearby<.86)catchlight.intensity*=.55;
    }
    sound.follow(s,camera,o,dt,view);
    ui.update(s,o,item,view,!!(G.uiLock||film.mode||study.id),dt);
    if(qa)telemetry.target=item;
  }
  function advance(dt){
    if(dead)return;
    sync();
    const paused=!!G.uiLock||G.paused;
    sound.silence(!!film.mode||paused||!!s.decision);
    if(paused&&!G.mp){ui.update(s,self(),null,view,true,0);release();return;}
    seconds+=dt;G.time+=dt;view.pace=0;
    let left=dt;
    while(left>1e-8){
      const span=Math.min(1/60,left);left-=span;acc+=span;
      movement(span);
      if(acc+1e-8>=1/30){
        acc-=1/30;sim.step(self());sync();
      }
    }
    if(s.chapter>1||seconds>2.96)prepare(s.chapter);
    if(seconds>8&&s.chapter<5&&!navigator.connection?.saveData&&!s.movie)prepare(s.chapter+1);
    if(s.chapter===1&&s.age>127&&!s.flags.tag&&!tip&&!study.id){tip=1;ui.say('focus',3.854);}
    if(!sim.connected||!film.mode||!warm||film.time>40||!readyFrame){
      environment(dt);
    }
    notes();
  }
  try{
    release();G.paused=false;G.uiLock=null;
    renderer.shadowMap.autoUpdate=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.toneMappingExposure=1.1;renderer.setPixelRatio(Math.min(dpr,1.25));
    p.pos.set(-10.4,0,14.1);
    Object.assign(p,{yaw:0,pitch:-.18,weapon:null,on:true,dead:false,down:false});
    sim=voyage(api);s=sim.state;
    sound=listening({volume:()=>SET.vol});
    ui=display(api,sim,text);
    study=casebook(text,sim.command,release,sound);
    film=projection(api,text,release,sound,sim.command);
    house=estate(T,scene,camera,renderer,true);cast=company(house);
    catchlight=new T.PointLight(0xffb562,0,2.23,1.78);scene.add(catchlight);
    advance(0);
    preview=firstLight(T,scene,camera,renderer,house);
    function develop(){
      if(dead||compiling)return;
      compiling=true;
      renderer.compileAsync(scene,camera).then(()=>{
        if(dead)return;
        telemetry.compiled=performance.now();fullLight=true;warm=false;
      });
    }
    ready=house.ready().then(()=>{
      if(dead)return;
      readyFrame=true;telemetry.primed=performance.now();
      later(()=>{house.k.refine().then(()=>{telemetry.refined=performance.now();}).catch(err=>{if(!dead)console.error(err);});},1550);
      // Compile after the first interactive draw so an immediate skip remains responsive.
      later(develop,1150);
      if(qa||navigator.userActivation?.hasBeenActive)sound.wake();
      sound.stage(s.chapter);
      prepare(s.chapter);
    });
    return {scene,camera,spot:house.core,state:s,release,up(){},get inCinema(){return visibleLock();},activate,key,
      receive:sim.receive,disconnect:sim.disconnect,ready,advance,dispose,
      ...(qa?{sim,telemetry,cast,house,film,study,sound,view,
        audit:{stations,fixtures,watches,lightPass:()=>preview.render(),order:()=>order(s),goal:()=>goal(s),target:()=>target(s,self()),
          route:to=>route(self(),to,s.flags,.324),cell:()=>cell(p.pos.x,p.pos.z)?.id,grade,
          inspect:on=>house.inspect(on),wake:()=>sound.wake()}}:{}),
      frame(dt){
        advance(dt);
        if(dead)return;
        const filmFront=film.mode&&film.time<40.637;
        const show=!filmFront||!warm&&readyFrame&&(film.stats.first>0||film.time>.53);
        if(show&&!G.uiLock){
          if(!fullLight&&s.chapter===1){
            preview.render();
            if(readyFrame&&!compiling&&!warm)later(develop,46);
          }else{
            renderer.render(scene,camera);
            if(!telemetry.compiledAll)telemetry.compiledAll=performance.now();
          }
          if(readyFrame)warm=true;
          if(!telemetry.firstFrame)telemetry.firstFrame=performance.now();
          if(!film.mode&&!telemetry.firstLive)telemetry.firstLive=performance.now();
        }
        telemetry.frames++;telemetry.times.push(dt*1000);
        if(telemetry.times.length>300)telemetry.times.shift();
        telemetry.calls=renderer.info.render.calls;telemetry.triangles=renderer.info.render.triangles;
      }};
  }catch(error){dispose();throw error;}
});

