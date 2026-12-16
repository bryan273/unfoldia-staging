import {cell,grade,dist,clamp} from './plan.js';
import {visible} from './navigation.js';
import {stations} from './set.js';

const bank=[
 'tiles wind eaves elm0 elm1 elm2 pant pant2 pant3 held2 gasp2 elm3 fold ink gong bowl drip bar bamboo pulse held gasp storm',
 'ear snap bell stone0 stone1 stone2 stone3',
 'heavy heavy2 wet0 wet1 wet2 wet3',
 'silk kujia breach water drag0 drag1 drag2',
 'iron hull burn under scull'
].map(row=>row.split(' '));
const pick=(lo,hi)=>lo+Math.random()*(hi-lo);
const floorStep=(p)=>({elm:'elm',dock:'elm',water:'wet',slate:'stone'}[cell(p.x,p.z)?.surface]||'stone');
export function listening(options){
  let ctx,master,duck,room,verb,verbSend,mute=false,dead=false,listener,lastPos,flags,now=0;
  const slots=new Map(),buffers=new Map(),jobs=new Map(),oneShots=new Set(),beds=new Map();
  const errors=[],stats={voices:0,occluded:0,cuts:0,errors};
  let pantIndex=0,heldIndex=0,dragIndex=0,first=true,chapter=0,steps=0,close=false,song,nextSong=0,nextHeart=0,nextBreath=0,nextWhisper=0,nextHouse=5,nextStorm=21;
  function level(param,v,speed=.071){
    if(Math.abs(param.value-v)>.00001)param.setTargetAtTime(v,ctx.currentTime,speed);
  }
  function request(name){
    if(jobs.has(name))return jobs.get(name);
    const load=fetch('assets/map02/foley/'+name+'.mp3').then(res=>{
      if(!res.ok)throw Error(name+' '+res.status);
      return res.arrayBuffer();
    }).then(raw=>!dead&&ctx.decodeAudioData(raw)).then(b=>{if(b&&!dead)buffers.set(name,b);return b;}).catch(error=>{
      if(!dead){errors.push(String(error));console.error(error);}
    });
    jobs.set(name,load);return load;
  }
  function stage(ch){
    if(!ctx||dead)return;
    if(ch>chapter){
      for(let i=chapter;i<ch;i++)for(const name of bank[i])request(name);
      chapter=ch;
    }
  }
  function connect(){
    if(dead||ctx)return;
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    ctx=new AC({sampleRate:48000,latencyHint:'interactive'});
    listener=ctx.listener;
    master=ctx.createGain();master.gain.value=0;
    duck=ctx.createDynamicsCompressor();
    duck.threshold.value=-14;duck.knee.value=9;duck.ratio.value=4.2;duck.attack.value=.008;duck.release.value=.212;
    room=ctx.createBiquadFilter();room.type='lowpass';room.frequency.value=15600;room.Q.value=.27;
    room.connect(duck).connect(master).connect(ctx.destination);
    // Early reflections and the long damp plaster tail use a separate send.
    const ir=ctx.createBuffer(2,Math.round(ctx.sampleRate*1.316),ctx.sampleRate);
    for(let ch=0;ch<2;ch++){
      const a=ir.getChannelData(ch);
      for(let i=0;i<a.length;i++)a[i]=i<611?0:(Math.random()-.5)*.179*Math.exp(-i/11252);
      for(const j of [871,1668,2041,2617,3411,5141])a[j+ch*52]=.61;
    }
    verb=ctx.createConvolver();verb.buffer=ir;verbSend=ctx.createGain();verbSend.gain.value=.171;
    verb.connect(verbSend).connect(room);
    stage(1);
  }
  function wake(){
    connect();
    if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
  }
  function point(obj,x,y,z){
    if(obj.positionX){obj.positionX.value=x;obj.positionY.value=y;obj.positionZ.value=z;}
    else obj.setPosition(x,y,z);
  }
  function at(entry,p,initial=false){
    if(!p||!entry.pan)return;
    const y=p.y??grade(p.x,p.z)+(p.h??.81);
    point(entry.pan,p.x,y,p.z);
    if(!lastPos)return;
    const blocked=!visible(lastPos,p,flags||{},1.48,y);
    if(initial&&blocked)stats.occluded++;
    const cutoff=blocked?594:13900;
    if(initial)entry.filter.frequency.value=cutoff;else level(entry.filter.frequency,cutoff);
    level(entry.occlusion.gain,blocked?.286:1);
  }
  function voice(name,volume=1,p=null,speed=1,loop=false,dry=false){
    const buffer=buffers.get(name);
    if(!ctx||dead||!buffer||mute&&!loop||oneShots.size>=22)return null;
    const node=ctx.createBufferSource(),amp=ctx.createGain();
    node.buffer=buffer;node.loop=loop;node.playbackRate.value=speed;
    amp.gain.value=volume;
    const entry={node,amp,name,ended:false,stop(){
      if(entry.ended)return;
      try{node.stop();}catch{}
    }};
    if(p){
      const pan=ctx.createPanner(),filter=ctx.createBiquadFilter(),occlusion=ctx.createGain();
      Object.assign(entry,{pan,filter,occlusion});
      pan.panningModel='HRTF';pan.distanceModel='inverse';pan.refDistance=2.4;pan.rolloffFactor=.86;pan.maxDistance=34;
      filter.type='lowpass';filter.Q.value=.32;
      node.connect(filter).connect(occlusion).connect(pan).connect(amp);
      at(entry,p,true);
    }else node.connect(amp);
    amp.connect(room);
    if(!loop&&!dry)amp.connect(verb);
    if(!loop)oneShots.add(entry);
    node.onended=()=>{
      entry.ended=true;oneShots.delete(entry);
      for(const o of [node,amp,entry.pan,entry.filter,entry.occlusion])o?.disconnect();
    };
    node.start(0,loop?pick(.1,buffer.duration*.9):0);
    stats.voices++;return entry;
  }
  function cue(name,p,volume=.39,speed=pick(.927,1.051)){
    if(!name||dead||!ctx||mute)return;
    if(!buffers.has(name)){request(name);return;}
    return voice(name,volume,p,speed);
  }
  function bed(name,volume){
    if(!beds.has(name)&&buffers.has(name))beds.set(name,voice(name,0,null,1,true));
    const b=beds.get(name);if(b)level(b.amp.gain,volume,.74);
  }
  function stopSong(){
    if(!song)return;
    if(!song.ended){song.stop();stats.cuts++;}
    song=null;
  }
  function silence(on){
    mute=on;
    if(on)stopSong();
    if(master)level(master.gain,on?0:options.volume(),on?.028:.38);
  }
  function foot(pos,run,foley=false){
    const s=floorStep(pos)+(steps++%4);
    cue(s,foley?{x:pos.x,z:pos.z,h:.11}:null,foley?.28:run?.276:.183,pick(.857,1.084));
  }
  function follow(s,cam,me,dt,{stress=0,run=0,travel=0,walk=0,pace=0}={}){
    if(dead||!ctx||mute)return;
    stage(s.chapter);
    flags=s.flags;lastPos=me;now+=dt;
    const p=cam.position,L=listener;
    point(L,p.x,p.y,p.z);
    const yaw=me.yaw||0,pitch=me.pitch||0;
    const dx=-Math.sin(yaw),dz=-Math.cos(yaw);
    if(L.forwardX){L.forwardX.value=dx*Math.cos(pitch);L.forwardY.value=Math.sin(pitch);L.forwardZ.value=dz*Math.cos(pitch);}
    else L.setOrientation(dx,0,dz,0,1,0);
    const here=cell(p.x,p.z),id=here?.id;
    const open=['jetty','alley','court','porch'].includes(id),wet=['quay','jetty','cistern','pit','descent'].includes(id);
    const dim=1-travel*.56;
    level(master.gain,options.volume(),.127);
    level(room.frequency,travel>.63?1381:15700,.194);
    level(verbSend.gain,wet?.338:open?.12:id==='hall'?.303:.171);
    bed('tiles',dim*(open?.072:wet?.041:.106));bed('wind',dim*(open?.113:.061));
    bed('eaves',dim*(open?.124:.023));bed('water',dim*(wet?.171:open?.034:0));
    if(first){nextHouse=now+5;first=false;}
    if(walk>.39&&pace>=1)foot(me,run>.5);
    if(now>nextHeart&&(travel>.45||stress>.37)){
      voice('pulse',.1+stress*.204+travel*.083,null,.97+stress*.22,false,true);
      nextHeart=now+1.06-.41*stress;
    }
    if(now>nextBreath&&(travel>.61||run>.27||stress>.536)){
      const sprint=run>.27&&travel<.12;
      voice(sprint?['pant','pant2','pant3'][pantIndex++%3]:['held','held2'][heldIndex++%2],.072+run*.077+stress*.061+travel*.046,null,pick(.91,1.081),false,true);
      nextBreath=now+(sprint?pick(1.92,2.49):pick(4.17,6.43));
    }
    if(now>nextHouse){
      nextHouse=now+pick(8,19);
      const a=pick(-Math.PI,Math.PI);
      cue(id==='jetty'?(Math.random()<.62?'hull':'scull'):Math.random()>.47?'drip':'bamboo',{x:me.x+Math.sin(a)*3,z:me.z+Math.cos(a)*3,h:1.9},.102);
    }
    if(now>nextStorm){
      nextStorm=now+pick(33,64);voice('storm',open?.209:.12,null,pick(.82,1.017));
    }
    for(const [name,a] of Object.entries(s.mobs)){
      if(!a.active)continue;
      if(!slots.has(name))slots.set(name,{at:0,next:0,prev:false,tread:0,x:a.x,z:a.z});
      const slot=slots.get(name),d=dist(me,a),who=a.kind;
      const step=dist(slot,a);
      if(!a.frozen&&step<.53)slot.tread+=step;
      slot.x=a.x;slot.z=a.z;
      if(d>19)continue;
      if(who==='witness'){
        if(slot.prev&&!a.frozen&&d<7&&now>nextWhisper){
          const near={x:me.x-.47*dx+dz*.37,z:me.z-.47*dz-dx*.37,h:1.53};
          cue('ear',near,.221);nextWhisper=now+pick(6.3,11);
        }
        slot.prev=a.frozen;
      }
      if(!a.frozen&&slot.tread>(who==='porter'?.881:who==='bride'?.96:1.139)&&now>slot.at){
        slot.tread=0;slot.at=now+(who==='porter'?.409:who==='bride'?1.769:.933);
        const feet={x:a.x,z:a.z,h:.14};
        cue(who==='porter'?(Math.random()<.5?'heavy':'heavy2'):who==='witness'?'fold':['silk','drag1','drag0','drag2'][dragIndex++%4],feet,who==='porter'?.46:.313);
        if(now>slot.next){
          slot.next=now+pick(7.7,16);
          cue(who==='porter'?'bell':who==='witness'?'bamboo':'snap',a,.237);
        }
      }
    }
    for(const [id,a] of Object.entries(s.poses)){
      if(id===me.id||s.down[id]||Object.values(s.coverOwners).includes(id))continue;
      const k='ally'+id;
      if(!slots.has(k))slots.set(k,{x:a.x,z:a.z,tread:0});
      const slot=slots.get(k),delta=dist(slot,a);
      if(delta<1.27)slot.tread+=delta;
      slot.x=a.x;slot.z=a.z;
      if(slot.tread>.874){foot(a,false,true);slot.tread=0;}
    }
    const source=s.mobs.bride?.active?s.mobs.bride:stations.thread;
    const canSing=s.chapter===4&&!s.flags.contract&&dist(me,source)>3.18;
    if(!canSing){stopSong();if(close)nextSong=now+pick(18,26);}
    else if(song&&!song.ended)at(song,source);
    else if(now>nextSong&&buffers.has('kujia')){
      song=voice('kujia',.668,source,pick(.951,1.039),false,true);nextSong=now+pick(29,53);
    }
    close=canSing;
  }
  function dispose(){
    dead=true;stopSong();
    for(const e of [...oneShots,...beds.values()])e?.stop();
    oneShots.clear();buffers.clear();jobs.clear();beds.clear();slots.clear();
    if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
  }
  return {wake,connect,stage,silence,cue,follow,dispose,stats,ready:()=>Promise.all([...jobs.values()]),get count(){return buffers.size;}};
}

