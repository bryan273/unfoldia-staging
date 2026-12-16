import {grade,dist,cell,clamp} from './plan.js';
import {clear,navigatorFor} from './navigation.js';


const files={bride:'false_bride',porter:'jiangshi_porter',witness:'paper_witness',boatman:'crew_boatman'};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const single=new Set(['grab','recoil','fall','revive','probe']);
export function company(world){
  const k=world.k,{T}=k,cache=new Map(),live=new Map(),waiting=new Map(),walk=navigatorFor(.286);
  const pending=new Set(),errors=[];
  let tools,dead=false;
  function track(p){
    pending.add(p);
    p.catch(e=>{if(!dead){errors.push(e);console.error('Ferry cast',e);}}).finally(()=>pending.delete(p));return p;
  }
  function ownAsset(body){
    const owned=new Set();
    body.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=o.receiveShadow=true;
      o.frustumCulled=false;
      // A player may share a spawn or pass a downed partner in a narrow aisle.
      // Dissolve only the fragments that would otherwise cover the near plane.
      o.material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
          #include <clipping_planes_fragment>
          if(length(vViewPosition)<.264){
            float h=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
            if(smoothstep(.159,.264,length(vViewPosition))<h)discard;
          }`);
      };
      o.material.customProgramCacheKey=()=> 'ferry-near-1';
      owned.add(o.geometry);owned.add(o.material);
      if(o.skeleton)owned.add(o.skeleton);
      for(const value of Object.values(o.material))if(value?.isTexture)owned.add(value);
    });
    owned.forEach(k.keep);
  }
  function load(kind){
    if(!cache.has(kind)){
      tools??=Promise.all([import('../vendor/addons/loaders/GLTFLoader.js'),import('../vendor/addons/utils/SkeletonUtils.js')]);
      cache.set(kind,track(tools.then(async([{GLTFLoader},{clone}])=>{
        const source=await new GLTFLoader().loadAsync('assets/map02/models/'+files[kind]+'.glb');
        ownAsset(source.scene);
        return {source,clone};
      })));
    }
    return cache.get(kind);
  }
  function ensure(id,kind){
    const have=live.get(id);if(have)return have;
    if(waiting.has(id))return;
    const p=load(kind).then(({source,clone})=>{
      waiting.delete(id);
      if(dead)return;
      const body=clone(source.scene),root=k.group(),mixer=new T.AnimationMixer(body);
      const clips=Object.fromEntries(source.animations.map(a=>[a.name,a]));
      root.name=id;root.add(body);root.visible=false;
      const isCrew=kind==='boatman',clothes=new Map();
      body.traverse(o=>{
        if(o.isSkinnedMesh)k.keep(o.skeleton);
        if(isCrew&&o.isMesh&&o.material.name==='Jade'){
          if(!clothes.has(o.material)){
            const m=k.keep(o.material.clone()),slot=Array.from(id).reduce((a,c)=>a+c.charCodeAt(0),0)%4;
            m.onBeforeCompile=o.material.onBeforeCompile;m.customProgramCacheKey=o.material.customProgramCacheKey;
            m.color.setHex([0x83ccbb,0xcc9168,0xa1afdb,0xc4ca7d][slot]);clothes.set(o.material,m);
          }
          o.material=clothes.get(o.material);
        }
      });
      const shadow=k.contact(root,0,.005,0,.933,.665);
      live.set(id,{root,body,mixer,kind,clips,shadow,x:0,z:0,yaw:0,clip:'',blend:0,hidden:true,initial:false});
    });
    waiting.set(id,track(p));
  }
  async function ready(){
    while(pending.size)await Promise.all([...pending]);
    if(errors.length)throw errors[0];
  }
  function animate(entry,clip,dt,speed,frozen,progress){
    const {mixer,clips}=entry;
    if(!clips[clip])clip='idle';
    if(entry.clip!==clip){
      const prev=entry.action,action=mixer.clipAction(clips[clip]);
      const leg=prev&&(entry.clip==='chase'||entry.clip==='stalk')&&['chase','stalk'].includes(clip);
      const phase=leg?prev.time/prev.getClip().duration:0;
      if(prev)prev.fadeOut(.167);
      action.reset();action.clampWhenFinished=single.has(clip);
      action.setLoop(action.clampWhenFinished?T.LoopOnce:T.LoopRepeat,action.clampWhenFinished?1:Infinity);
      if(prev)action.fadeIn(clip==='recoil'?.068:.156);
      action.time=phase*action.getClip().duration;
      action.play();
      entry.action=action;entry.clip=clip;
    }
    const stride=entry.kind==='bride'?.81:entry.kind==='porter'?.88:1;
    entry.action.timeScale=clip==='stalk'?clamp(speed/(.84*stride),.45,2.09):clip==='chase'?clamp(speed/(2.62*stride),.7,1.61):1;
    // Seek the authoritative action while allowing crossfades to finish on the mixer clock.
    const directed=progress!==undefined&&single.has(clip);
    if(directed)entry.action.time=clamp(progress,0,.999)*entry.action.getClip().duration;
    if(frozen)return;
    entry.action.paused=directed;
    mixer.update(dt);
  }
  function place(id,kind,target,dt,s,options={}){
    const entry=ensure(id,kind);
    if(!entry)return;
    const {root,shadow}=entry;
    const hidden=options.hidden;
    if(hidden){root.visible=false;entry.hidden=true;entry.initial=false;return;}
    let moved=0;
    if(!entry.initial){
      entry.x=target.x;entry.z=target.z;entry.yaw=target.yaw||0;entry.initial=true;
    }else if(!target.frozen){
      const dx=target.x-entry.x,dz=target.z-entry.z,gap=Math.hypot(dx,dz);
      if(gap>11||options.relocate){
        // Only checkpoint restores or an off-screen relocation can discontinuously reset interpolation.
        if(options.relocate||!root.visible){entry.x=target.x;entry.z=target.z;}
      }
      if(gap>.001&&dt>0){
        const alpha=1-Math.exp(-dt*(options.ally?16:23));
        const next={x:entry.x+(target.x-entry.x)*alpha,z:entry.z+(target.z-entry.z)*alpha};
        if(clear(entry,next,s.flags,.28)){
          moved=dist(entry,next);entry.x=next.x;entry.z=next.z;
        }else moved=walk(entry,target,s.flags,dt,Math.min(5.4,gap*19),s.tick);
      }
      entry.yaw+=wrap(target.yaw-entry.yaw)*(1-Math.exp(-dt*17));
    }
    const here=cell(entry.x,entry.z);
    root.visible=!!here&&!!world.sectors.get(here.id)?.visible;
    if(!root.visible)return;
    entry.hidden=false;
    const gradeY=grade(entry.x,entry.z);
    root.position.set(entry.x,gradeY+.003,entry.z);
    root.rotation.y=entry.yaw;
    shadow.visible=!['stairs','descent'].includes(here.id);
    const speed=target.speed??(dt>0?moved/dt:0);
    entry.blend+=clamp(dt*9,0,1)*(speed-entry.blend);
    const clip=target.clip||(entry.blend>.14?entry.blend>2.13?'chase':'stalk':'idle');
    animate(entry,clip,dt,entry.blend,!!target.frozen,options.progress);
  }
  let checkpoint;
  function update(s,me,dt){
    const reset=checkpoint!==s.restores;checkpoint=s.restores;
    const ids=new Set();
    for(const [id,a] of Object.entries(s.mobs)){
      if(!a.active)continue;
      ids.add(id);
      place(id,a.kind,a,dt,s,{relocate:reset||a.warp===s.tick,progress:a.progress});
    }
    for(const p of Object.values(s.poses)){
      if(p.id===me||s.boarded.includes(p.id))continue;
      const id='peer-'+p.id;
      ids.add(id);
      const hide=Object.values(s.coverOwners).includes(p.id);
      const raising=Object.values(s.reviving).find(t=>t.by===p.id);
      const down=s.down[p.id];
      const a={x:p.x,z:p.z,yaw:p.yaw+Math.PI,clip:down?'fall':raising?'revive':null};
      place(id,'boatman',a,dt,s,{hidden:hide,ally:true,relocate:reset||s.reunited?.[p.id]===s.tick,
        progress:down?clamp((s.tick-down.since)/39,0,1):raising?raising.frames/57:undefined});
    }
    for(const [id,e] of live)if(!ids.has(id)){e.root.visible=false;e.initial=false;}
  }
  function dispose(){
    dead=true;
    for(const entry of live.values()){
      entry.mixer.stopAllAction();entry.mixer.uncacheRoot(entry.body);entry.root.removeFromParent();
    }
    live.clear();cache.clear();waiting.clear();
  }
  return {live,ready,load,update,ensure,dispose};
}
