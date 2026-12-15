const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const face=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const body=(x,z,clip,yaw=0)=>({x,z,yaw,clip,at:0,frame:0});
const resetActors=()=>({
  bride:body(13.08,-4.23,'rest'),
  porter:body(8.55,-2.22,'sniff',Math.PI),
  witness:body(9.13,-7.07,'slack',Math.PI)
});

export function director(s,blocked,visible,owned){
  Object.assign(s,resetActors(),{stage:'safe',quiet:0,down:{},protected:{},revive:{},poses:{},events:[],serial:0,restores:0});
  const play=(a,clip)=>{
    if(a.clip!==clip){a.clip=clip;a.at=s.tick;a.frame=0;}
  };
  function emit(sound,a,caption='',delay=0){
    s.events.push({n:++s.serial,at:s.tick,sound,x:a.x,z:a.z,caption,delay});
    if(s.events.length>16)s.events.shift();
  }
  function gaze(p,a,focus=false){
    if(p.pause||s.down[p.id]||p.stale)return false;
    const x=a.x-p.x,z=a.z-p.z,cy=Math.cos(p.yaw),sy=Math.sin(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch);
    const front=-x*sy-z*cy,side=x*cy-z*sy;
    const vf=(p.fov||66)*Math.PI/360,margin=Math.PI/36,hf=Math.atan(Math.tan(vf)*(p.aspect||16/9));
    for(const y of [1.49,1.03,.28]){
      const dy=y-1.62,d=front*cp+dy*sp,up=dy*cp-front*sp;
      if(d<=0||Math.abs(Math.atan2(side,d))>hf+margin||Math.abs(Math.atan2(up,d))>vf+margin)continue;
      if(focus&&(owned(p.id)||Math.hypot(x,z,dy)>7||Math.hypot(up,side)>d*.21))continue;
      if(visible(p,{...a,y},owned(p.id)))return true;
    }
    return false;
  }
  function step(a,p,d){
    const len=dist(a,p)||1,t=Math.min(1,d/len);
    return {x:a.x+(p.x-a.x)*t,z:a.z+(p.z-a.z)*t};
  }
  // Find a free next corner on the same inflated collision volumes used by players.
  function route(a,p){
    function clear(q){
      for(let d=.09;d<dist(a,q)+.09;d+=.09){
        const b=step(a,q,d);
        if(blocked(b.x,b.z))return false;
      }
      return true;
    }
    if(clear(p))return p;
    const q=[a],seen=new Set(),stride=.25;
    for(let i=0;i<q.length&&i<12000;i++){
      const u=q[i];
      if(dist(u,p)<.41){
        let v=u;
        while(v.parent&&v.parent!==a&&!clear(v))v=v.parent;
        return v;
      }
      for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0]]){
        const x=u.x+dx*stride,z=u.z+dz*stride,id=Math.round(x*4)*256+Math.round(z*4);
        if(seen.has(id))continue;
        seen.add(id);
        if(!blocked(x,z))q.push({x,z,parent:u});
      }
    }
    return a;
  }
  const sees=(a,p)=>!owned(p.id)&&dist(a,p)<10&&Math.abs(wrap(face(a,p)-a.yaw))<1.42&&visible({...a,y:1.58},{...p,y:1.28});
  function warn(final=false){
    s.stage='warning';s.start=s.tick;s.breaks=0;s.seen=false;s.pull=null;
    s.checkpoint=final?'stamp':'seal';
    s.last=null;
    s.preHunt={doors:{...s.doors},tag:s.tag,seal:s.seal,rubbing:s.rubbing,restoredName:s.restoredName,
      phase:final?'gate':'stamp',respawn:final?{x:-2,z:-10.5,yaw:Math.PI}:{x:13.24,z:2.58,yaw:Math.PI}};
    if(final){
      s.bride=body(-4.06,-14.11,'listen');emit('bell',{x:0,z:10},'bell');
    }else play(s.bride,'listen');
  }
  function release(){
    s.stage='release';s.quiet=s.tick+750;s.pull=null;s.revision++;
    play(s.bride,'rest');
    if(!s.restoredName)s.phase='stamp';
  }
  function hide(id,p){
    if(s.stage==='pursuit'&&sees(s.bride,p)){
      s.pull={id,until:s.tick+45};play(s.bride,'reach');emit('creak',p,'handle');
    }
  }
  function capture(id,crew){
    if(s.gate||s.protected[id]>s.tick)return;
    s.down[id]=s.tick+750;
    const c=owned(id);if(c)delete s.coverOwners[c.id];
    s.pull=null;
    if(crew.some(p=>!s.down[p.id]&&p.ready!==false)){
      s.bride.wait=s.tick+90;s.bride.corner=null;
      emit('cough',s.poses[id],'help');s.revision++;return;
    }
    s.restores++;s.down={};s.revive={};s.coverOwners={};
    Object.assign(s,resetActors());
    Object.assign(s,structuredClone(s.preHunt));s.last=null;s.snag=null;
    s.stage='release';s.quiet=s.tick+1350;s.revision++;
  }
  function rescue(crew){
    for(const id in s.down){
      if(s.tick>=s.down[id])continue;
      const r=s.revive[id]??={ticks:0,last:0};
      if(crew.some(p=>!owned(p.id)&&p.use&&!p.pause&&!p.stale&&dist(p,s.poses[id])<1.6&&visible(p,s.poses[id]))){
        r.last=s.tick;
        if(++r.ticks>=60){
          delete s.down[id];delete s.revive[id];s.protected[id]=s.tick+240;s.revision++;
        }
      }else if(s.tick-r.last>22)r.ticks=0;
    }
  }
  function paper(crew,players){
    const a=s.witness;
    if(crew.some(p=>p.focus&&gaze(p,a,true)))a.pin=s.tick+75;
    a.frozen=crew.some(p=>gaze(p,a)||p.stale&&s.tick-p.received<=11)||s.tick<=a.pin;
    if(a.frozen||!players.length)return;
    a.frame++;
    const p=nearest(a,players);
    if(dist(a,p)>8)return;
    if(!a.to&&a.steps&&a.frame>=13)play(a,'tension');
    if(a.to){
      const v=step(a,a.to,.05);
      if(crew.some(o=>gaze(o,v)))return;
      if(blocked(v.x,v.z)){a.to=null;return;}
      Object.assign(a,v);if(dist(a,a.to)<.001)a.to=null;
      return;
    }
    if(a.next>s.tick)return;
    const snag=dist(a,p)<1.2&&visible(p,a);
    const dir=snag?{x:2*a.x-p.x,z:2*a.z-p.z}:p;
    const dest=step(a,dir,.65);
    if(blocked(dest.x,dest.z)||crew.some(o=>gaze(o,dest)))return;
    a.yaw=face(a,p);a.to=dest;a.next=s.tick+(snag?120:39);a.steps=(a.steps||0)+1;
    play(a,snag?'recoil':'fold_step');a.frame=0;
    if(snag)s.snag={id:p.id,until:s.tick+18};
    emit(snag?'cry':'scratch',a,snag?'snag':'scratch');
  }
  const nearest=(a,list)=>list.reduce((b,p)=>dist(a,p)<dist(a,b)?p:b);
  function porter(players){
    const a=s.porter;
    const noise=players.find(p=>p.sprint&&dist(a,p)<7&&visible(p,a));
    if(noise){a.until=s.tick+150;a.goal={x:noise.x,z:noise.z};}
    const pair=()=>{
      if(a.pair===undefined||s.tick-a.pair>=42){
        emit('heel',a,'heels');emit('heel',a,'',.22);a.pair=s.tick;
      }
    };
    if(a.clip==='pair_land'){
      const t=(s.tick-a.at)/15;
      const v=step(a.origin,a.landing,1.6*Math.min(1,t));
      if(!blocked(v.x,v.z)&&((v.x>8.17&&v.x<10.22)||v.x<-10.28))Object.assign(a,v);
      if(t>=1){
        play(a,'recover');a.next=s.tick+33;
        pair();
        for(const p of players)if(dist(a,p)<1)s.snag={id:p.id,until:s.tick+21};
      }
    }else if(s.tick<a.next)return;
    else if(a.until>=s.tick&&dist(a,a.goal)>.42){
      a.yaw=face(a,a.goal);
      if(a.clip!=='brace')play(a,'brace');
      else if(s.tick-a.at>=26){a.origin={x:a.x,z:a.z};
        a.landing={x:a.x+1.6*Math.sin(a.yaw),z:a.z+1.6*Math.cos(a.yaw)};play(a,'pair_land');}
    }else if(a.until>=s.tick)play(a,'sniff');
    else{
      play(a,'return');
      if(!a.walk||dist(a,a.walk)<.1)a.walk=a.x<0?{x:-10.93,z:a.z<-6?-7.81:-6.4}:{x:9.38,z:a.z<-.5?2.69:-2.65};
      const v=step(a,a.walk,.023);
      a.yaw=face(a,a.walk);
      if(!blocked(v.x,v.z)){Object.assign(a,v);pair();}
      else a.walk=null;
    }
  }
  function hunt(players,crew){
    const a=s.bride,age=s.tick-s.start;
    if(s.stage==='warning'){
      if(age===60&&!s.restoredName)emit('paper',a,'hush');
      if(age===90)emit('knock',a,'taps');
      if(age===124)emit('breath',a,'inhale');
      if(age<(s.restoredName?150:180))return;
      s.stage='pursuit';s.revision++;
    }
    if(s.pull){
      if(!owned(s.pull.id)){s.pull=null;a.wait=s.tick+22;}
      else if(s.tick>=s.pull.until)capture(s.pull.id,crew);
      return;
    }
    const p=players.length?nearest(a,players):null;
    const seen=p&&sees(a,p);
    if(s.seen&&!seen)s.breaks++;
    s.seen=!!seen;
    if(s.stage==='pursuit'&&(!p||s.breaks>=2||(!seen&&age>30*(s.restoredName?18:14)))){
      s.stage='search';s.end=s.tick+150;play(a,'search');
    }
    if(s.stage==='search'){
      if(s.tick>=s.end)release();
      else if(seen&&s.breaks<2)s.stage='pursuit';
      else if(p&&!seen&&s.last&&dist(a,s.last)>.3){
        const v=step(a,s.last,1.25/30);if(!blocked(v.x,v.z))Object.assign(a,v);
      }
      return;
    }
    if(!p||s.tick<a.wait)return;
    if(seen)s.last={x:p.x,z:p.z};
    if(dist(a,p)<.66&&visible(p,a)&&age>=210){capture(p.id,crew);return;}
    if(!a.corner||dist(a,a.corner)<.11||s.tick%15===0){
      const {x,z}=route(a,p);a.corner={x,z};
    }
    if(dist(a,a.corner)<.01)return;
    const yaw=face(a,a.corner),diff=wrap(yaw-a.yaw);
    a.yaw=yaw;
    if(Math.abs(diff)>.85){a.wait=s.tick+11;play(a,diff>0?'turn_l':'turn_r');return;}
    play(a,seen?'pull':'approach');
    const v=step(a,a.corner,(seen?3.25:1.25)/30);
    if(!blocked(v.x,v.z))Object.assign(a,v);
  }
  function tick(){
    if(!s.rubbing)return;
    if(s.gate){
      s.stage='release';play(s.bride,'collapse');s.witness.gone=s.porter.gone=true;
      if(s.tick-s.bride.at>53)s.bride.gone=true;
      return;
    }
    const crew=Object.values(s.poses).filter(p=>!s.down[p.id]&&p.ready!==false);
    if(!crew.length&&Object.keys(s.down).length&&s.preHunt){
      capture(Object.keys(s.down)[0],[]);return;
    }
    for(const p of crew)p.stale=s.tick-p.received>6;
    rescue(crew);
    const players=crew.filter(p=>!owned(p.id)&&!p.stale&&!p.pause&&!(s.protected[p.id]>s.tick));
    if(['warning','search','pursuit'].includes(s.stage))hunt(players,crew);
    else{
      if(s.seal&&!s.restoredName&&s.porter.x>0){
        const west=body(-10.93,-7.69,'return');
        if(!crew.some(p=>gaze(p,s.porter)||gaze(p,west)))s.porter=west;
      }
      if(s.tick>=s.quiet){paper(crew,players);porter(players);}
    }
  }
  return {tick,warn,hide,gaze,emit};
}
