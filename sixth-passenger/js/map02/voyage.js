import {grade,dist,cell,spawn,clamp} from './plan.js';
import {clear,blocked,nearest,visible} from './navigation.js';
import {fixtures,stations} from './set.js';
import {watches,thresholds,movies,order,jobs,shown,progress,hiding,accessible,target,canReach,secretEnding} from './passages.js';
import {haunted} from './hunt.js';
import {weigh} from './testimony.js';
import {durations} from './reel.js';

const saveKey='nightfall.ferry.watch.six';
const fingerprint='shen-1934.6.3';
const version=6;
const epoch=()=>Math.random().toString(36).slice(2,12);
const pos=(x,z)=>({x,z});
function readCheckpoint(){
  try{
    const v=JSON.parse(localStorage.getItem(saveKey));
    if(v?.fingerprint!==fingerprint||!Number.isInteger(v.chapter)||v.chapter<2||v.chapter>5)return;
    const restored={};
    for(const id of watches.slice(0,v.chapter-1).flat())restored[id]=true;
    for(const a of Object.keys(stations))if(a.startsWith('bolt')&&v.flags?.[a])restored[a]=true;
    // Optional evidence survives a chapter checkpoint only if its source
    // documents precede that chapter. Never infer a verdict from cleared jobs.
    if(v.chapter>=4&&restored.wages&&v.flags?.witnessPaid===true){
      restored.witnessPaid=true;
      if(v.flags?.witnessMistake===true)restored.witnessMistake=true;
    }
    return {chapter:v.chapter,flags:restored};
  }catch{}
}
function writeCheckpoint(s){
  try{localStorage.setItem(saveKey,JSON.stringify({fingerprint,chapter:s.chapter,flags:s.flags}));}catch{}
}
const erase=()=>{try{localStorage.removeItem(saveKey);}catch{}};
function placement(s,slot){
  const [x,z,yaw]=spawn[s.chapter-1],off=[0,.66,-.66,0][slot]||0,side=slot===3?.75:0;
  const p=nearest({x:x+Math.cos(yaw)*off+Math.sin(yaw)*side,z:z-Math.sin(yaw)*off+Math.cos(yaw)*side},s.flags,.337);
  return {...(p||pos(x,z)),yaw,pitch:-.18};
}
export function voyage(api){
  const {net,G,netBroadcast,netSend}=api;
  const host=!G.mp||G.host,me=host?'H':G.myId,params=new URLSearchParams(location.search);
  const saved=!G.mp&&(!params.has('qa')||params.has('restore'))&&readCheckpoint();
  const s={version,fingerprint,run:epoch(),chapter:1,flags:{},latches:{},tick:0,age:0,rev:0,restores:0,round:0,event:0,events:[],
    poses:{},mobs:{},damage:{},grace:{},down:{},reading:{},trials:{},boarded:[],coverOwners:{},reunited:{},reviving:{},
    movie:null,ending:'',lost:0,noise:null,decision:saved?.chapter||0,corrections:{},unlocked:0};
  const peers=new Map(),queue=[],history=[],telemetry={sent:0,received:0,dropped:0};
  let connected=host,frame=0,serial=0,seenRev=-1,checkpoint={},opening=true;
  function emit(type,p={},id='',detail=''){
    s.events.push({seq:++s.event,type,x:p.x,z:p.z,id,detail,at:s.tick});
    if(s.events.length>16)s.events.shift();
    s.rev++;
  }
  function wound(id,attacker){
    if(s.grace[id]>s.tick||s.down[id]||s.boarded.includes(id)||!s.poses[id])return;
    const p=s.poses[id];delete s.reading[id];delete s.reviving[id];
    s.damage[id]=(s.damage[id]||0)+1;
    s.grace[id]=s.tick+106;
    emit('hurt',p,id,attacker.kind);
    if(s.damage[id]>=(G.gameMode==='lite'?3:2)){
      s.down[id]={since:s.tick};emit('down',p,id);
    }
  }
  const hunt=haunted(s,emit,wound);
  function add(id,slot,late=false){
    if(s.poses[id])return;
    const initial=placement(s,slot);
    if(late){
      const anchor=Object.values(s.poses).find(p=>!s.down[p.id]&&!s.boarded.includes(p.id)&&!hiding(s,p.id));
      if(anchor){
        const near=nearest({x:anchor.x+.72*Math.cos(anchor.yaw),z:anchor.z-.72*Math.sin(anchor.yaw)},s.flags,.366);
        if(near&&cell(anchor.x,anchor.z)===cell(near.x,near.z))Object.assign(initial,near,{yaw:anchor.yaw});
        else Object.assign(initial,{x:anchor.x,z:anchor.z,yaw:anchor.yaw});
      }
    }
    s.poses[id]={id,slot,...initial};s.grace[id]=s.tick+184;s.reunited[id]=s.tick;
    peers.set(id,{seq:-1,credit:.45,last:frame,heard:frame});
    s.rev++;
  }
  function film(name){
    s.movie={name,token:s.round+'-'+name+'-'+s.tick,seen:{},frame:0};
    s.reading={};s.coverOwners={};s.rev++;
  }
  function reset(ch,flags,cut=true,restoring=false){
    hunt.clear();
    Object.assign(s,{chapter:ch,flags:{...flags},latches:{},unlocked:s.tick,age:0,grace:{},damage:{},down:{},coverOwners:{},
      reading:{},trials:{},reviving:{},boarded:[],lost:0,noise:null,movie:null,ending:'',decision:0,events:[],corrections:{},
      round:s.round+1,restores:s.restores+1,rev:s.rev+1});
    checkpoint={...s.flags};
    for(const p of Object.values(s.poses)){
      Object.assign(p,placement(s,p.slot),{pause:false,focus:false,moving:false,sprint:false,use:false});
      s.reunited[p.id]=s.tick;s.grace[p.id]=s.tick+156;
    }
    queue.length=0;
    if(cut)film(movies[ch-1]);
    if(!restoring&&ch>1&&!G.mp)writeCheckpoint(s);
    if(restoring)emit('retry');
  }
  if(host){
    add('H',0);
    if(G.mp)for(const [id,p] of net.remotes)add(id,p.slot||1);
    if(!s.decision)reset(1,{});
  }
  function disconnect(id){
    if(!host||id==='H'||!s.poses[id])return;
    const h=hiding(s,id);if(h)delete s.coverOwners[h.id];
    for(const key of ['poses','down','reading','grace','damage','reviving','reunited','corrections'])delete s[key][id];
    for(const [other,o] of Object.entries(s.reviving))if(o.by===id)delete s.reviving[other];
    s.boarded=s.boarded.filter(i=>i!==id);peers.delete(id);s.rev++;
  }
  function decide(keep){
    if(!host||!s.decision)return;
    if(!keep)erase();
    reset(keep?saved.chapter:1,keep?saved.flags:{},true);
  }
  function snapshot(){
    // The connection carries poses, compact events and solved moves. Never send meshes or media.
    return {t:'ferry',snapshot:s,frame};
  }
  function receive(d,con){
    if(d?.t!=='ferry')return;
    telemetry.received++;
    if(host){
      const id=con?.meta?.id;
      if(!id||!net.remotes.has(id)||id==='H')return;
      if(!s.poses[id])add(id,net.remotes.get(id).slot||1,true);
      const peer=peers.get(id);peer.heard=frame;
      if(d.hello){con.send(snapshot());return;}
      if(d.run!==s.run||d.round!==s.round||!Number.isSafeInteger(d.seq)||d.seq<=peer.seq)return;
      peer.seq=d.seq;
      if(d.pose)apply(id,d.pose,false);
      if(typeof d.cmd==='string'&&typeof d.key==='string'&&typeof d.value==='string'&&d.key.length<=32&&d.value.length<=24&&queue.length<64)
        queue.push({id,cmd:d.cmd,key:d.key,value:d.value,round:d.round});
      return;
    }
    const next=d.snapshot;
    if(!next||next.fingerprint!==fingerprint||next.version!==version||!next.poses[me]||net.con&&con&&net.con!==con)return;
    if(connected&&(next.run!==s.run||next.round<s.round||next.rev<s.rev||next.tick<s.tick||d.frame<(s.clock||0))){
      telemetry.dropped++;return;
    }
    const join=!connected;
    Object.assign(s,next);s.clock=d.frame;
    if(join&&s.tick>5)s.events=[];
    connected=true;
  }
  function command(cmd,key='',value=''){
    if(!connected)return;
    const msg={cmd,key,value,round:s.round};
    if(host)queue.push({...msg,id:me});
    else transmit(msg);
  }
  function transmit(extra){
    netSend({t:'ferry',run:s.run,round:s.round,seq:++serial,...extra});telemetry.sent++;
  }
  function apply(id,o,local){
    const p=s.poses[id];
    if(!p||![o?.x,o?.z,o?.yaw,o?.pitch].every(Number.isFinite))return;
    if(s.down[id]||s.boarded.includes(id)||s.movie||s.decision||s.lost||s.ending)return;
    if(!p.pause&&o.pause)p.pausedAt=s.tick;
    const locked=!!hiding(s,id)||!!s.reading[id];
    Object.assign(p,{pitch:clamp(o.pitch,-1.39,1.39),yaw:o.yaw%(Math.PI*2),focus:!locked&&!!o.focus,sprint:!locked&&!!o.sprint,
      use:!locked&&!!o.use,moving:!locked&&!!o.moving,pause:!!o.pause});
    if(locked)return;
    if(!local){
      const peer=peers.get(id);
      peer.credit=Math.min(1.82,peer.credit+(frame-peer.last)*.148);peer.last=frame;
      const d=dist(p,o);
      if(d>peer.credit+.036||d>2||!clear(p,o,s.flags,.293)){
        s.corrections[id]=(s.corrections[id]||0)+1;telemetry.dropped++;return;
      }
      peer.credit=Math.max(0,peer.credit-d);
    }else if(blocked(o.x,o.z,s.flags,.291))return;
    p.x=o.x;p.z=o.z;
  }
  function solved(id,key){
    const p=s.poses[id],spot=stations[key]||p;
    if(key==='board'){
      if(!s.boarded.includes(id))s.boarded.push(id);
      delete s.reading[id];emit('board',spot,id);s.departAt=s.tick+531;return;
    }
    if(s.flags[key])return;
    s.flags[key]=true;s.latches[key]=s.tick;
    if(s.flags.river&&!s.flags.burn&&key==='restore')delete s.flags.river;
    if(stations[key]?.bolt||['ledger','cloak','eyes','offering','rubbing','contract','wheel','river'].includes(key))
      s.noise={x:spot.x,z:spot.z,at:s.tick};
    if(key==='mourn')s.noise={x:spot.x,z:spot.z,at:s.tick,decoy:true};
    emit('take',spot,id,key);
    if(p)s.grace[id]=Math.max(s.grace[id]||0,s.tick+51);
  }
  function handle({id,cmd,key,value,round}){
    const p=s.poses[id];if(!p||round!==s.round)return;
    if(cmd==='seen'){
      if(s.movie&&s.movie.name===key&&!s.movie.seen[id]){s.movie.seen[id]=true;s.rev++;}
      return;
    }
    if(s.movie||s.decision||s.lost||s.ending||s.boarded.includes(id)||s.down[id])return;
    if(cmd==='weigh'){
      if(s.reading[id]===key&&(key==='wages'||key==='badge')&&canReach(p,stations[key],s,2.445,.27)&&weigh(s,key,value)){
        emit('weigh',stations[key],id,value);
        s.grace[id]=Math.max(s.grace[id]||0,s.tick+51);
      }
      return;
    }
    if(cmd==='close'&&s.reading[id]===key){
      if(!jobs[key]&&accessible(s,key))solved(id,key);
      delete s.reading[id];s.grace[id]=Math.max(s.grace[id]||0,s.tick+44);s.rev++;return;
    }
    if(cmd==='mark'&&s.reading[id]===key&&accessible(s,key)&&canReach(p,stations[key],s,key==='board'?3:2.445,.27)){
      const result=progress(s,key,value);
      if(result==='done')solved(id,key);
      else if(result==='wrong')emit('wrong',p,id);
      else if(result==='next')emit('trace',p,id,key);
      return;
    }
    if(cmd!=='use'||s.reading[id])return;
    const item=target(s,p);if(!item||item.id!==key)return;
    if(key==='leave'){
      const h=hiding(s,id);if(!h)return;
      delete s.coverOwners[h.id];emit('out',h,id,h.id);return;
    }
    if(key.startsWith('hide')){
      const c=fixtures.hiding.find(o=>o.id===key);if(!c||s.coverOwners[key])return;
      hunt.hide(id,c);s.coverOwners[key]=id;
      Object.assign(p,{x:c.ex,z:c.ez,sprint:false,moving:false,focus:false});
      emit('in',c,id,key);return;
    }
    if(!accessible(s,key)||stations[key]?.wick)return;
    if(shown(key,s)){s.reading[id]=key;s.rev++;return;}
    solved(id,key);
  }
  function kindle(people){
    // The host integrates continuous focus. Aim can overlap, but a use packet cannot open a fold.
    for(const key of order(s)){
      const spot=stations[key];
      if(!spot?.wick)continue;
      const readers=people.filter(p=>p.focus&&!p.pause&&!s.down[p.id]&&!s.reading[p.id]&&!s.boarded.includes(p.id)
        &&!hiding(s,p.id)&&cell(p.x,p.z)?.id===spot.room&&canReach(p,spot,s,2.28,.912));
      if(!readers.length&&!s.trials[key])continue;
      const fold=s.trials[key]??={charge:0,rev:0};
      if(!readers.length){fold.charge=Math.max(0,fold.charge-1.35);continue;}
      if(!fold.touched){
        fold.touched=true;emit('kindle',spot,readers[0].id,key);
        for(const p of readers)s.grace[p.id]=Math.max(s.grace[p.id]||0,s.tick+55);
      }
      fold.charge=Math.min(42,fold.charge+1+.55*(readers.length-1));
      if(fold.charge===42)solved(readers[0].id,key);
    }
  }
  function revive(){
    const used=new Set();
    for(const id of Object.keys(s.down)){
      let helper;
      for(const p of Object.values(s.poses)){
        if(!p.use||used.has(p.id)||s.down[p.id]||!s.poses[id]||s.boarded.includes(p.id)||hiding(s,p.id))continue;
        if(dist(p,s.poses[id])<2.17&&visible(p,s.poses[id],s.flags,1.57,grade(s.poses[id].x,s.poses[id].z)+.44)){
          helper=p;break;
        }
      }
      if(!helper){delete s.reviving[id];continue;}
      used.add(helper.id);
      if(s.reviving[id]?.by!==helper.id)s.reviving[id]={by:helper.id,frames:0};
      if(++s.reviving[id].frames>=57){
        delete s.down[id];delete s.reviving[id];s.damage[id]=0;s.grace[id]=s.tick+167;
        emit('revived',s.poses[id],id);
      }
    }
  }
  function advance(){
    if(s.movie){
      s.movie.frame++;
      const ready=Object.keys(s.poses).every(id=>s.movie.seen[id]);
      if(ready||s.movie.frame>(durations[s.movie.name]+14)*30){
        const name=s.movie.name;
        if(name==='debt'||name==='release'){
          s.ending=name;if(!G.mp)erase();
        }
        s.movie=null;s.rev++;
      }
      return;
    }
    if(s.ending||s.decision)return;
    if(s.lost){if(--s.lost===0)reset(s.chapter,checkpoint,false,true);return;}
    if(!G.mp&&(s.reading[me]||G.paused||G.uiLock))return;
    s.tick++;s.age++;
    if(!s.flags.contract&&s.chapter===4)s.omen=!!s.flags.badge;
    const people=Object.values(s.poses);
    if(s.chapter<5&&!order(s).length&&people.some(p=>!s.down[p.id]&&cell(p.x,p.z)?.id===thresholds[s.chapter])){
      history.push({ch:s.chapter,ticks:s.age});reset(s.chapter+1,s.flags);return;
    }
    if(s.boarded.length&&(s.boarded.length===people.length||s.tick>s.departAt)){
      history.push({ch:5,ticks:s.age});film(secretEnding(s)?'release':'debt');return;
    }
    if(!people.some(p=>!s.down[p.id])){s.lost=82;emit('lost');return;}
    revive();kindle(people);hunt.tick();
    for(const p of people)if((s.damage[p.id]||0)>0&&!s.down[p.id]&&s.tick>(s.grace[p.id]||0)+728){
      s.damage[p.id]=0;s.grace[p.id]=s.tick;
    }
  }
  function step(pose){
    frame++;
    if(host){
      if(G.mp)for(const [id,r] of net.remotes)if(!s.poses[id])add(id,r.slot||1,true);
      apply(me,pose,true);
      for(const item of queue)handle(item);
      queue.length=0;
      advance();
      if(G.mp&&(s.rev!==seenRev||frame%(s.movie?9:2)===0)){
        seenRev=s.rev;netBroadcast(snapshot());telemetry.sent++;
      }
    }else if(!connected){
      if(frame%12===1)netSend({t:'ferry',hello:true});
    }else if(frame%2===0)transmit({pose});
  }
  return {state:s,me,host,history,step,command,receive,disconnect,decide,telemetry,get connected(){return connected;},
    ...(params.has('qa')?{wound,apply,reset,snapshot,checkpoint:()=>checkpoint}:{} )};
}
