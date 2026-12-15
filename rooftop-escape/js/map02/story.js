import {director} from './director.js';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

export function story({G,net,netSend,netBroadcast,barrier=false},house){
  const host=G.host||!G.mp,me=host?'H':G.myId;
  const state={version:3,contentHash:'ferry-t233-3',runID:host?globalThis.crypto.randomUUID?.()??String(Date.now()):'',hostEpoch:1,
    tick:0,revision:0,phase:'office',tag:false,rubbing:false,seal:false,restoredName:false,
    gate:false,boardedIDs:[],doors:{D0:'chained',D1:'locked',D2:'open',D3:'locked',D4:'open',D5:'locked',D6:'locked',D7:'locked',shutter:'locked'},coverOwners:{},
    checkpoint:'O',bits:0,takenAt:null};
  const queue=[],sequences=new Map(),tag={id:'tag',x:-10,y:.986,z:6.6};
  const anchors=[tag,...house.covers.map(({id,x,z,side})=>({id,x:x+.09*side,y:1.42,z,side})),
    {id:'read',phase:'hall',x:-2,y:1.038,z:-11.98,prop:'altar'},
    {id:'seal',phase:'seal',x:12.89,y:1.074,z:-2.117,prop:'sewing'},
    {id:'stamp',phase:'stamp',x:-2,y:1.038,z:-11.98,prop:'altar'},
    {id:'slot',phase:'gate',x:-1.11,y:1.132,z:12.625,prop:'socket'},
    {id:'board',phase:'board',x:0,y:-.18,z:15.36}];
  const roster=()=>['H',...(G.mp&&host?net.remotes.keys():[])];
  let deadline,started=!barrier||!G.mp;
  state.waiting=started?0:1350;
  const owned=id=>house.covers.find(c=>state.coverOwners[c.id]===id);
  const age=()=>state.tag?(state.tick-state.takenAt)/30:-1;
  const opening=()=>ease((age()-1.2)/1.18);
  const panel={x:-12,z:4.112,w:1.61,d:.162,id:'D1'};
  const solids=[...house.walls,panel];
  function blocked(x,z){
    return solids.some(b=>{
      if(b.open)return false;
      const dx=Math.max(0,Math.abs(x-b.x)-b.w/2),dz=Math.max(0,Math.abs(z-b.z)-b.d/2);
      return dx*dx+dz*dz<.09;
    });
  }
  // Intersect the eye-to-handle segment with opaque volumes, including the moving screen.
  function visible(p,a,slit){
    for(const b of solids){
      if(b.open||b.id&&(b.id===a.id||b.id===a.prop)||(a===tag&&b.id==='table'))continue;
      let lo=0,hi=1;
      for(const key of ['x','z']){
        const delta=a[key]-p[key]||1e-9,r=(key==='x'?b.w:b.d)*.5;
        const u=(b[key]-r-p[key])/delta,v=(b[key]+r-p[key])/delta;
        lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
      }
      if(lo>hi)continue;
      const h=t=>(p.y??1.62)+t*((a.y??1.62)-(p.y??1.62));
      if(b.h&&Math.min(h(lo),h(hi))>b.h)continue;
      if(slit&&slit.id===b.id&&(a.x-slit.x)*slit.side>0){
        const t=(slit.x-p.x)/(a.x-p.x);
        const dz=Math.abs(p.z+t*(a.z-p.z)-slit.z);
        if(dz<.62&&(Math.abs(h(t)-1.62)<.012||Math.abs(h(t)-1.562)<.012))continue;
      }
      return false;
    }
    return true;
  }
  function target(p,id=me,previous=null){
    if(state.phase==='aboard'||state.waiting||state.down[id]||state.boardedIDs.includes(id))return null;
    if(owned(id))return 'leave';
    if(state.departAt&&Math.hypot(p.x-1.03,p.z-14.38)<.95&&Math.cos(p.yaw)>.2)return 'stay';
    if(Object.keys(state.down).some(k=>state.down[k]>state.tick&&state.poses[k]&&Math.hypot(p.x-state.poses[k].x,p.z-state.poses[k].z)<1.6&&visible(p,state.poses[k])))return 'revive';
    const cp=Math.cos(p.pitch),fx=-Math.sin(p.yaw)*cp,fy=Math.sin(p.pitch),fz=-Math.cos(p.yaw)*cp;
    let result=null,best=Infinity;
    for(const a of anchors){
      if(a===tag?state.tag:a.phase?state.phase!==a.phase:state.coverOwners[a.id]||(p.x-a.x)*a.side<=0)continue;
      const x=a.x-p.x,y=a.y-1.62,z=a.z-p.z,d=Math.hypot(x,y,z);
      if(a.id==='board'&&(!state.bride.gone||p.z<13.42))continue;
      if(d>(a.id==='board'?3:a.phase?2.28:1.65))continue;
      const dot=(x*fx+y*fy+z*fz)/d;
      const center=dot>0&&d*Math.sqrt(Math.max(0,1-dot*dot))<=.125;
      if(a.id!=='board'&&!center&&dot<Math.cos(a.phase ? .286 : Math.PI/20))continue;
      const score=(center?0:2)+d-(previous===a.id?.15:0);
      if(score<best&&visible(p,a)){best=score;result=a.id;}
    }
    return result;
  }
  const fear=director(state,blocked,visible,owned);
  let seq=0,connected=host,clock=0;
  function updatePose(id,p){
    if(!p||![p.x,p.z,p.pitch,p.yaw].every(Number.isFinite)||Math.abs(p.x)>16||Math.abs(p.z)>19)return;
    const {x,z,pitch,yaw,aspect,fov,seq,focus,use,sprint,pause,ready}=p;
    state.poses[id]={x,z,pitch,yaw,aspect,fov,seq,focus,use,sprint,pause,ready,study:state.poses[id]?.study||0,id,received:state.tick};
  }
  function request(p,action){
    if(!action||!connected)return;
    const msg={t:'ferry',action,seq:++seq,runID:state.runID,hostEpoch:state.hostEpoch,pose:p};
    if(host)queue.push({...msg,id:me});else netSend(msg);
  }
  function receive(d,con){
    if(host){
      const id=con.meta?.id;
      if(!id||!net.remotes.has(id))return;
      if(d.hello)con.send({t:'ferry',snapshot:state});
      else if(d.runID===state.runID&&d.hostEpoch===state.hostEpoch){
        if(typeof d.action==='string'&&d.action)queue.push({...d,id});
        else if(d.pose&&Number.isSafeInteger(d.pose.seq)&&(!state.poses[id]||d.pose.seq>state.poses[id].seq))updatePose(id,d.pose);
      }
    }else if(d.snapshot){
      const s=d.snapshot;
      if(connected&&s.runID===state.runID&&s.tick<(state.lastSync||0))return;
      
      if(s.version!==3||s.contentHash!==state.contentHash||connected&&s.runID===state.runID&&s.revision<state.revision)return;
      const joining=!connected&&s.tick>10;
      Object.assign(state,s);
      if(joining)state.events=[];
      state.lastSync=s.tick;connected=true;
    }
  }
  function disconnect(id){
    const c=owned(id);if(c){delete state.coverOwners[c.id];state.revision++;}
    state.boardedIDs=state.boardedIDs.filter(k=>k!==id);
    if(!state.boardedIDs.length)state.departAt=null;
    delete state.protected[id];state.revision++;
    sequences.delete(id);delete state.poses[id];delete state.down[id];delete state.revive[id];
  }
  function commit({id,action,seq,pose,runID,hostEpoch}){
    if(!pose||![pose.x,pose.z,pose.yaw,pose.pitch].every(Number.isFinite)||!Number.isSafeInteger(seq)||
       seq<=(sequences.get(id)||0)||runID!==state.runID||hostEpoch!==state.hostEpoch)return;
    sequences.set(id,seq);
    if(id!==me){
      const p=state.poses[id];
      if(!p||p.pause||state.tick-p.received>10||Math.hypot(p.x-pose.x,p.z-pose.z)>1.1)return;
    }
    if(action!==target(pose,id)||!action)return;
    if(action!=='leave'&&blocked(pose.x,pose.z))return;
    if(action==='tag'){
      state.stage='unease';state.tag=true;state.phase='west';state.checkpoint='tag';state.takenAt=state.tick;state.bits|=1;
    }else if(action==='leave')delete state.coverOwners[owned(id).id];
    else if(action==='seal'){
      state.seal=true;state.phase='hideBride';state.sealAt=state.tick;state.doors.D5=state.doors.D6='open';fear.warn();
    }else if(action==='stamp'){
      state.restoredName=true;state.phase='gate';state.doors.D7='open';fear.warn(true);
    }else if(action==='slot'){
      state.revive={};state.gate=true;state.gateAt=state.tick;state.phase='board';state.regroup=Object.keys(state.down);state.down={};state.pull=null;fear.emit('bell',pose,'free');
    }else if(action==='board'){
      state.boardedIDs.push(id);
      state.departAt??=state.tick+600;
    }else if(action==='stay'){
      state.departAt=null;
    }else if(action.startsWith('H')){fear.hide(id,pose);state.coverOwners[action]=id;}
    else return;
    state.revision++;
  }
  function tick(pose){
    state.tick++;clock++;
    if(host){
      const rev=state.revision;
      updatePose(me,pose);
      if(!started){
        const ids=roster(),ready=ids.filter(id=>state.poses[id]?.ready);
        if(ready.length)deadline??=state.tick+1350;
        started=ready.length===ids.length||state.tick>=deadline;
        state.waiting=started?0:deadline?deadline-state.tick:1350;
        if(!started){
          queue.length=0;
          if(clock%2===0)netBroadcast({t:'ferry',snapshot:state});
          return;
        }
        state.revision++;
      }
      for(const p of Object.values(state.poses)){
        if(state.tick-p.received>6||p.pause||state.down[p.id])continue;
        if(state.phase==='west'&&p.z<-7.9&&Math.abs(p.x)<7){state.phase='hall';state.stage='evidence';state.revision++;}
        p.study=p.focus&&state.phase==='hall'&&target(p,p.id)==='read'&&!blocked(p.x,p.z)?(p.study||0)+1:0;
        if(p.study===24){
          state.rubbing=true;state.checkpoint='rubbing';state.phase='seal';state.readAt=state.tick;
          state.doors.D3=state.doors.shutter='open';state.revision++;fear.emit('latch',p,'wages');
        }
      }
      queue.sort((a,b)=>a.id.localeCompare(b.id)||a.seq-b.seq);
      for(const msg of queue)if(msg.id===me||net.remotes.has(msg.id))commit(msg);
      queue.length=0;
      if(age()>=1.2&&state.doors.D1==='locked'){state.doors.D1='sliding';state.bits|=2;state.revision++;}
      if(opening()===1&&state.doors.D1==='sliding'){state.doors.D1='open';state.bits|=4;state.revision++;}
      if(state.phase==='board'&&state.boardedIDs.length){
        const ids=roster();
        if(ids.every(id=>state.boardedIDs.includes(id))||state.departAt&&state.tick>=state.departAt){
          state.boardedIDs=ids;state.phase='aboard';state.checkpoint='aboard';state.departAt=null;state.revision++;
        }
      }
      house.sync(state);
      fear.tick();
      // An expired spectator returns on the next safe transition.
      if(state.stage==='release'&&state.phase==='stamp'){
        for(const [id,until] of Object.entries(state.down)){
          if(state.tick<until)continue;
          delete state.down[id];delete state.revive[id];state.protected[id]=state.tick+240;
          state.returned={...state.returned,[id]:state.tick};state.revision++;
        }
      }
      if(G.mp&&(rev!==state.revision||state.tick%2===0))netBroadcast({t:'ferry',snapshot:state});
    }else if(!connected&&clock%15===1)netSend({t:'ferry',hello:true});
    else if(connected&&clock%2===0)netSend({t:'ferry',pose:{...pose,seq:++seq},runID:state.runID,hostEpoch:state.hostEpoch});
    panel.x=-12+1.69*opening();
  }
  return {state,me,fear,visible,tick,target,request,blocked,age,opening,receive,disconnect,cover:()=>owned(me)};
}
