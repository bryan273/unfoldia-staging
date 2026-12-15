import {ferryText} from './i18n-extra.js';
import {registerCampaignBuilder} from './campaigns.js';
import {actors} from './map02/actors.js';
import {workshop} from './map02/workshop.js';
import {buildHouse} from './map02/house.js';
import {story,ease} from './map02/story.js';
import {houseAudio,room} from './map02/audio.js';

import {crew} from './map02/crew.js';
import {cinema} from './map02/cinema.js';
export const reels={js_intro:{base:'assets/map02/media/m02_intro',frames:864}};
export const chapters=[];
export function installMingText(dict){
  ['en','zh','id','vi'].forEach((lang,i)=>{
    for(const [name,row] of Object.entries(ferryText))(dict[lang]??={})['ming_'+name]=row.split('|')[i];
    dict[lang].film_js_intro=dict[lang].ming_title;
  });
}

function hud(text){
  const root=document.createElement('div');
  root.id='ferryHUD';
  root.innerHTML=`<style>
    #ferryHUD{position:fixed;inset:0;z-index:18;pointer-events:none;color:#ffedcf;
      text-shadow:0 2px 5px #000,0 0 9px #000;font:500 17px/1.45 Georgia,"SimSun",serif;letter-spacing:.025em}
    #ferryHUD div{position:absolute}
    #ferryObjective{top:5%;left:3.5%;padding-left:14px;border-left:2px solid #bb7b49;transition:opacity .6s}
    #ferryPrompt,#ferryCaption{left:50%;transform:translateX(-50%);text-align:center}
    #ferryPrompt{top:63%;font:500 15px/1.6 system-ui,sans-serif}
    #ferryPrompt:not(:empty),#ferryCaption:not(:empty){background:#100b08af;padding:4px 11px;border-radius:2px}
    #ferryCaption{bottom:9%;font-style:italic}
    #ferryHUD:lang(vi),#ferryPrompt:lang(vi),#ferryCinema:lang(vi){
      font-family:"Segoe UI","Noto Sans",Arial,sans-serif;letter-spacing:normal}
    body:has(#ferryHUD) :is(#vig,#grain,#lockHint,#hud){display:none!important}
    body:has(#ferryHUD) #c{cursor:none}
  </style><div id="ferryObjective"></div><div id="ferryPrompt"></div><div id="ferryCaption" aria-live="polite"></div>`;
  document.body.append(root);
  const [line,prompt,cap]=root.querySelectorAll('div'),controls=document.getElementById('ctrlList');
  const previous=controls.innerHTML;controls.textContent=text('controls');
  let changed=0,until=0;
  return {
    caption(t,name,dir,detail=''){cap.textContent=dir+'  '+text(name)+detail;until=t+2.15;},
    update(t,name,action,paused,suffix='',progress=''){
      const obj=text(name)+suffix;
      if(line.textContent!==obj){line.textContent=obj;changed=t;}
      line.style.opacity=t-changed>6?'.65':'1';
      const verb=action?(action==='read'?'['+text('mouse')+'] ':'[E] ')+text(action.startsWith('H')?'hide':action)+progress:'';
      if(prompt.textContent!==verb)prompt.textContent=verb;
      if(t>until&&cap.textContent)cap.textContent='';
      root.hidden=paused;
    },
    remove(){controls.innerHTML=previous;root.remove();}
  };
}

registerCampaignBuilder('jiangshi',api=>{
  const {THREE:T,renderer,player:p,KEY,mouse,G,SET,mergeGeometries}=api;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,innerWidth/innerHeight,.055,65);
  scene.background=new T.Color(0x070707);scene.fog=new T.FogExp2(0x070707,.012);
  scene.add(new T.AmbientLight(0xffebd6,.058));
  const kit=workshop(T,scene,mergeGeometries),sound=houseAudio();
  const exposure=renderer.toneMappingExposure,auto=renderer.shadowMap.autoUpdate;
  const before={pos:p.pos.clone(),yaw:p.yaw,pitch:p.pitch,weapon:p.weapon,on:p.on,dead:p.dead,down:p.down};
  function release(){
    for(const key in KEY)KEY[key]=false;
    mouse.dx=mouse.dy=0;mouse.lmb=false;
  }
  let ui,cast,film,compiled=false,warmed=false;
  const tier=new URLSearchParams(location.search).get('tier')==='low'?'low':'high';
  const telemetry={tier,frames:0,times:[]};
  const dpr=renderer.getPixelRatio();
  function dispose(){
    release();film?.dispose();cast?.dispose();sound.dispose();kit.dispose();ui?.remove();
    renderer.renderLists.dispose();if(renderer.getPixelRatio()!==dpr)renderer.setPixelRatio(dpr);
    renderer.toneMappingExposure=exposure;renderer.shadowMap.autoUpdate=auto;
    p.pos.copy(before.pos);const {pos,...rest}=before;Object.assign(p,rest);
  }
  try{
    renderer.toneMappingExposure=.90;renderer.shadowMap.autoUpdate=true;
    const house=buildHouse(kit),sim=story({...api,barrier:true},house),{state}=sim;
    cast=actors(kit);
    const allies=crew(kit,mergeGeometries);
    const low=tier==='low';
    if(low)renderer.setPixelRatio(Math.min(.8,dpr));
    const size=low?512:1024;
    const spot=new T.SpotLight(0xffcb97,22,7,33*Math.PI/180,.55,2);
    spot.castShadow=true;spot.shadow.mapSize.set(size,size);
    spot.shadow.camera.near=.12;spot.shadow.camera.far=8;spot.shadow.bias=-.00015;spot.shadow.normalBias=.012;
    scene.add(spot,spot.target);
    const text=key=>api.T('ming_'+key);
    ui=hud(text);
    film=cinema(api,text,release,sound.activate);
    release();
    p.pos.set(-10,0,9.5);
    Object.assign(p,{yaw:0,pitch:-.222,weapon:null,on:true,dead:false,down:false});
    const clamp=T.MathUtils.clamp,dir=new T.Vector3(),lerp=T.MathUtils.lerp;
    let focus=0,stride=0,acc=0,prevAge=-1,cover=null,entry=null,travel=0,leaving=false,insideTime=0;
    let target=null,lastSeen=0,align=0,alignmentTime=0;
    let returned=0,heard=false,hushed=false,air=false,lastEvent=0,restores=0,regrouped=false;
    const pose=()=>({x:p.pos.x,z:p.pos.z,yaw:p.yaw,pitch:p.pitch,fov:camera.fov,aspect:camera.aspect,
      ready:film.ready,focus:mouse.lmb&&!cover&&film.ready,use:!!KEY.KeyE&&film.ready,pause:!!G.uiLock||!!film.mode,
      sprint:!!((KEY.ShiftLeft||KEY.ShiftRight)&&(KEY.KeyW||KEY.KeyS||KEY.KeyA||KEY.KeyD))});
    function key(code,repeat,trusted){
      if(trusted&&!repeat)sound.activate();
      if(film.key(code,repeat))return;
      if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','KeyE'].includes(code))KEY[code]=true;
      if(code==='KeyE'&&!repeat&&!leaving&&(!cover||travel===1))sim.request(pose(),sim.target(pose()));
    }
    function cue(name,caption,x,y,z,detail=''){
      if(name)sound.cue(name,x,y,z);
      const angle=Math.atan2(x-p.pos.x,p.pos.z-z)+p.yaw;
      ui.caption(G.time,caption,Math.abs(Math.sin(angle))>.45?(Math.sin(angle)>0?'→':'←'):(Math.cos(angle)>0?'↑':'↓'),detail);
    }
    function tick(){
      sim.tick(pose());
      if(film.mode)return;
      if(state.returned?.[sim.me]>returned){
        returned=state.returned[sim.me];release();p.pos.set(13.24,0,2.58);
      }
      if(state.regroup?.includes(sim.me)&&!regrouped){
        p.pos.set(0,0,11.7);p.yaw=Math.PI;p.pitch=0;regrouped=true;
      }
      if(state.restores!==restores){
        restores=state.restores;cover=entry=target=null;align=travel=insideTime=0;leaving=false;
        release();p.pos.set(state.respawn.x,0,state.respawn.z);p.yaw=state.respawn.yaw;p.pitch=0;
      }
      for(const e of state.events)if(e.n>lastEvent){
        lastEvent=e.n;
        if(state.tick-e.at>10)continue;
        if(G.mp&&['wages','bell','free'].includes(e.caption)&&Math.hypot(e.x-p.pos.x,e.z-p.pos.z)>7)sound.ack();
        if(e.caption)cue(e.sound,e.caption,e.x,.51,e.z,e.caption==='help'?' · '+text('room_'+room(e)):'');
        else sound.cue(e.sound,e.x,.08,e.z,e.delay);
      }
      const curtain=p.pos.x>11.67&&p.pos.z<-3;
      const singing=p.pos.x>9&&p.pos.z<0&&p.pos.z>-5.6&&state.rubbing&&!state.seal&&!curtain;
      if(curtain&&heard&&!state.seal&&!hushed){hushed=true;cue(null,'hush',13,1.6,-4);}
      if(singing&&!heard){heard=true;cue(null,'voice',13,1.6,-4);}
      sound.sing(singing);
      if(state.rubbing&&!air&&p.pos.x<7&&state.tick-state.readAt>=72){air=true;cue('suona_call_far','tune',6,2,-11);}
      if(state.tick%541===0&&state.stage==='safe')sound.cue('creak',-11,2.4,5);
      const age=sim.age();
      if(prevAge<0&&age>=0&&age<.2)sound.cue('paper',-10,.94,6.6);
      if(prevAge<.35&&age>=.35&&age<.7)cue('bowl_wet_pair','knock',-10,.54,6.6);
      if(prevAge<.8&&age>=.8&&age<1.15)cue(null,'second',p.pos.x+.25,1.2,p.pos.z);
      if(prevAge<1.2&&age>=1.2&&age<1.6){
        cue('latch','latch',-11.4,1.09,4.18);sound.cue('creak',-12,.16,4.09);
      }
      prevAge=age;
      if(state.tick%49===0)sound.cue('drip',-10.3,2.4,1.1);
    }
    function movement(dt){
      const desired=sim.cover();
      if(desired&&!cover){
        entry=pose();cover=desired;insideTime=0;
        alignmentTime=Math.min(.4,Math.hypot(entry.x-cover.x-cover.side*.30,entry.z-cover.z)/2.9);
        align=0;
        sound.cue('creak',cover.x,1.4,cover.z);
      }
      if(cover){
        leaving=!desired;
        // Align with the handles before sliding 45 cm through the opening.
        if(!leaving&&align<alignmentTime)align=Math.min(alignmentTime,align+dt);
        else if(leaving&&travel===0)align=Math.max(0,align-dt);
        else travel=clamp(travel+(leaving?-dt:dt)/.32,0,1);
        const t=ease(travel),a=alignmentTime?ease(align/alignmentTime):1;
        const openness=Math.sin(t*Math.PI);
        cover.doors.forEach((d,i)=>{
          if(cover.hinge)d.rotation.y=(i?1:-1)*1.36*openness;
          else d.position.x=(i?1:-1)*(.313+.48*openness);
        });
        p.pos.x=lerp(entry.x,cover.x+.30*cover.side,a)-.45*t*cover.side;p.pos.z=lerp(entry.z,cover.z,a);
        const facing=-cover.side*Math.PI/2;
        if(travel<1){
          const delta=facing-entry.yaw;
          p.yaw=entry.yaw+t*Math.atan2(Math.sin(delta),Math.cos(delta));
          p.pitch=entry.pitch*(1-t);
        }else{
          if(!insideTime){p.yaw=facing;p.pitch=0;}
          p.yaw=clamp(p.yaw,facing-.663225,facing+.663225);
          p.pitch=clamp(p.pitch,-.418879,.418879);
          if(insideTime<.96&&insideTime+dt>=.96)cue('creak','steps',cover.x+1.4,.08,cover.z+.79);
          insideTime+=dt;
        }
        if(leaving&&!travel&&!align){cover=null;leaving=false;}
        return;
      }
      if(state.down[sim.me]||state.boardedIDs.includes(sim.me))return;
      const fb=+!!KEY.KeyW-+!!KEY.KeyS,lr=+!!KEY.KeyD-+!!KEY.KeyA;
      const speed=(state.snag?.id===sim.me&&state.snag.until>state.tick ? .26 : 1)*(KEY.ShiftLeft||KEY.ShiftRight?4.1:1.65)*dt/(Math.hypot(fb,lr)||1);
      const dx=speed*(lr*Math.cos(p.yaw)-fb*Math.sin(p.yaw)),dz=-speed*(fb*Math.cos(p.yaw)+lr*Math.sin(p.yaw));
      if(!sim.blocked(p.pos.x+dx,p.pos.z)){p.pos.x+=dx;stride+=Math.abs(dx);}
      if(!sim.blocked(p.pos.x,p.pos.z+dz)){p.pos.z+=dz;stride+=Math.abs(dz);}
      if(stride>.8){sound.cue('step',p.pos.x,.04,p.pos.z);stride=0;}

    }
    function advance(seconds){
      const secondsElapsed=seconds;
      film.update(state);
      const locked=!!film.mode;
      if(locked&&!G.mp)seconds=0;
      if(!G.uiLock&&!locked){
        p.yaw-=mouse.dx*.002*SET.sens;p.pitch=clamp(p.pitch-mouse.dy*.002*SET.sens,-1.47,1.47);
      }
      mouse.dx=mouse.dy=0;
      while(seconds>1e-7&&!G.paused){
        const dt=Math.min(1/60,seconds);seconds-=dt;G.time+=dt;acc+=dt;
        if(acc>=1/30-1e-9){acc-=1/30;tick();}
        if(locked||state.waiting)continue;
        movement(dt);focus=clamp(focus+(mouse.lmb&&!cover?dt:-dt)/.18,0,1);
      }
      const fov=locked||SET.fov===72?66:clamp(SET.fov,55,80);
      if(camera.aspect!==innerWidth/innerHeight||camera.fov!==fov){
        camera.aspect=innerWidth/innerHeight;camera.fov=fov;camera.updateProjectionMatrix();
      }
      camera.position.copy(p.pos);
      const follow=state.down[sim.me]<=state.tick&&Object.values(state.poses).find(o=>!state.down[o.id]);
      if(follow)camera.position.set(follow.x,0,follow.z);
      if(state.boardedIDs.includes(sim.me))camera.position.set(-.32,0,16.02);
      const eye=state.down[sim.me]&&!follow ? .58 : 1.62;
      const steps=Math.abs(camera.position.x)<5?clamp((camera.position.z-13.18)*.36,0,.25):0;
      camera.position.y=state.boardedIDs.includes(sim.me)?1.23:eye-steps;
      camera.rotation.set(follow?follow.pitch:p.pitch,follow?follow.yaw:p.yaw,0,'YXZ');
      if(state.boardedIDs.includes(sim.me))camera.lookAt(-.29,.49,15.29);
      camera.getWorldDirection(dir);
      spot.position.copy(camera.position);spot.position.y-=.115;
      spot.target.position.copy(camera.position).addScaledVector(dir,2.45);
      spot.angle=(33-18*focus)*Math.PI/180;
      // Shield the wick at arm's length so the white ticket remains readable.
      const close=clamp(Math.min(Math.hypot(p.pos.x+10,p.pos.z-6.6)/1.95,
        Math.hypot(p.pos.x+2,p.pos.z+11.98)/3.4,Math.hypot(p.pos.x-12.89,p.pos.z+2.1)/2.41),.16,1);
      spot.intensity=(22+26*focus)*(1-ease(travel))*close*close;
      house.animate(G.time,sim.age(),sim.opening(),cover,insideTime);
      house.present(state,p.pos,G.time);cast.animate(state);
      allies.update(state,sim.me,camera,secondsElapsed);
      sound.update(camera,dir,G.uiLock||locked?0:SET.vol,!!cover,state,pose().sprint);
      const current=sim.target(pose(),undefined,target);
      if(current){target=current;lastSeen=G.time;}
      else if(target==='read'&&state.rubbing||G.time-lastSeen>.15||state.tag&&target==='tag'||!cover&&target==='leave')target=null;
      const down=state.down[sim.me],timer=down||state.departAt;
      const rescue=target==='revive'&&Object.entries(state.down).find(([k,until])=>{
        const o=state.poses[k];return o&&until>state.tick&&Math.hypot(o.x-p.pos.x,o.z-p.pos.z)<1.6;
      });
      const progress=rescue?' · '+Math.floor((state.revive[rescue[0]]?.ticks||0)*100/60)+'%':'';
      const objective=down?follow?'follow':'down':state.departAt?'regroup':state.boardedIDs.includes(sim.me)?'aboard':state.tag?state.phase:'intro';
      ui.update(G.time,objective,leaving||cover&&travel<1?null:target,!!G.uiLock||locked,
        timer>state.tick?' · '+Math.ceil((timer-state.tick)/30):'',progress);
    }
    advance(0);
    return {scene,camera,spot,state,release,up:film.up,get inCinema(){return !!film.mode},activate:sound.activate,key,receive:sim.receive,
      disconnect:sim.disconnect,ready:Promise.all([kit.ready,cast.ready]),...(new URLSearchParams(location.search).has('qa')?{sim,cast,house,sound,film,allies,telemetry,audit:kit.audit}:{}),dispose,advance,
      frame(dt){
        advance(dt);
        // Let the decoder present its first frame before submitting the scene's shaders.
        // Prime the live canvas behind the opaque reel well before the dissolve.
        if(film.opaque&&!compiled&&film.time>.2){
          renderer.compile(scene,camera);compiled=true;
        }
        if(!film.loading&&(!film.opaque||!warmed&&film.time>4)){
          renderer.render(scene,camera);warmed=true;
        }
        telemetry.frames++;telemetry.times.push(dt*1000);
        if(telemetry.times.length>300)telemetry.times.shift();
        Object.assign(telemetry,renderer.info.memory,{calls:renderer.info.render.calls});
      }};
  }catch(error){dispose();throw error;}
});
