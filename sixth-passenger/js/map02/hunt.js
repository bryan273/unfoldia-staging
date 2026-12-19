// Deterministic host simulation at 30 Hz. No frame-local renderer state enters the search.
import {cell,grade,dist,clamp} from './plan.js';
import {fixtures} from './set.js';
import {visible,blocked,navigatorFor,nearest,slide} from './navigation.js';
import {hiding,viewCone} from './passages.js';

const posts={
  witness:[[-22,-10.76],[-18.48,-7.82],[-13.5,-8.13],[-19.18,-9.24],[-23.21,-5.8],[-22.87,-.511]],
  porter:[[3.3,-3.31],[8.92,-4.9],[6.582,-1.97],[.62,-2.79],[-5.561,-4.38],[-6.069,2.871],[-1.456,3.748]],
  hall:[[-5.84,-9.93],[-6.209,-13.47],[-3.741,-14.04],[2.888,-13.16],[-1.756,-11.27]],
  bride:[[18.43,-12.61],[16.28,-7.49],[18.33,-3.768],[20.32,2.78],[19.23,7.88],[14.429,7.628]],
  flood:[[17.45,8.514],[13.96,7.44],[10.66,8.384],[7.471,5.73],[8.11,2.76],[6.425,7.846]],
  landing:[[3.343,8.456],[-.47,11.753],[-2.271,14.254],[-6.4,11.977],[-8.956,8.144]]
};
const at=([x,z])=>({x,z});
const turn=(a,p)=>{
  const t=Math.atan2(p.x-a.x,p.z-a.z)-a.yaw;
  a.yaw+=clamp(Math.atan2(Math.sin(t),Math.cos(t)),-.139,.139);
};
function sight(a,p,s){
  const d=dist(a,p);
  if(d>(p.focus?14:p.sprint?11:8.46)||!visible(a,p,s.flags))return false;
  return d<1.72||(Math.sin(a.yaw)*(p.x-a.x)+Math.cos(a.yaw)*(p.z-a.z))>d*(p.focus?.062:.397);
}
export function haunted(s,emit,wound){
  let walk=navigatorFor(.339);
  const memory=new Map();
  function clear(){
    memory.clear();s.mobs={};walk=navigatorFor(.339);
  }
  function add(id,kind,point,yaw,sleep=30){
    if(s.mobs[id])return s.mobs[id];
    const p=nearest(at(point),s.flags,.39);
    if(!p)return;
    const a=s.mobs[id]={kind,x:p.x,z:p.z,yaw,active:true,speed:0,clip:'idle',mode:'listen',frozen:false};
    memory.set(id,{post:0,last:null,until:0,wait:0,searchUntil:0,walked:0,create:s.tick+sleep,cool:0,alarm:0,patrol:null,still:0});
    return a;
  }
  function summon(){
    const {flags:f,chapter:c}=s;
    if(c===2&&f.invoice){
      add('scribe','witness',[-21.08,-6.2],.22,37);
      if(f.pigment)add('usher','witness',[-20.39,-1.812],-1.2,21);
    }
    if(c===3&&f.stone)add('porter','porter',[9.376,-4.72],-1.42,30);
    if(c===4&&f.badge&&!f.contract){
      const a=add('shadow','bride',[26.64,-10.92],-1.32);
      if(a)a.mode='omen';
    }
    if(c===4&&f.contract){
      if(s.mobs.shadow)s.mobs.shadow.active=false;
      add('bride','bride',[18.196,-14.27],.598,43);
    }
    if(c===5&&!f.burn){
      add('bride','bride',[16.309,-3.773],.67,87);
      if(f.wheel&&f.boltOffice&&!f.restore)add('porter','porter',[-12.237,8.143],2.688,86);
    }
    if(c===5&&f.burn)for(const a of Object.values(s.mobs))a.active=false;
  }
  function roam(a,m){
    let key=a.kind;
    if(key==='porter'&&s.chapter===5)key='landing';
    else if(key==='porter'&&s.flags.offering)key='hall';
    if(key==='bride'&&s.chapter===5)key=s.flags.wheel?'landing':'flood';
    if(key==='bride'&&s.chapter===4&&!s.flags.contract)return;
    const loop=posts[key];
    if(!m.patrol||dist(a,m.patrol)<.287||m.still>37||m.pathName!==key){
      if(m.patrol&&m.pathName===key)m.post++;
      m.still=0;
      if(m.patrol&&m.pathName===key)m.wait=s.tick+27+m.post*47%95;
      m.pathName=key;
      let p;
      for(let i=0;i<loop.length;i++){
        p=at(loop[m.post%loop.length]);
        if(cell(p.x,p.z)?.id!=='office'||s.flags.boltOffice)break;
        m.post++;
      }
      m.patrol=nearest(p,s.flags,.434);
    }
    return m.patrol;
  }
  function search(a,m,loc){
    const possibilities=fixtures.hiding.filter(c=>dist(loc,{x:c.ex,z:c.ez})<3.91&&cell(loc.x,loc.z)?.id===c.room);
    const cover=possibilities.find(c=>c.id===m.sought)||possibilities.sort((a,b)=>dist(a,loc)-dist(b,loc))[0];
    // Clearance measured in the exported hand animations from sleeve to longest fingernail.
    const stop=cover?.type==='wardrobe'?(a.kind==='bride'?.329:.425):.397;
    m.search=cover?{x:cover.ex+cover.fx*stop,z:cover.ez+cover.fz*stop,id:cover.id,prop:cover.prop}:loc;
    if(blocked(m.search.x,m.search.z,s.flags,.349))m.search=nearest(m.search,s.flags,.39);
    m.look=cover||loc;m.searchUntil=s.tick+163;m.last=null;
    m.inspectStart=0;m.sought=null;
    if(cover&&s.coverOwners[cover.id])emit('search',a,s.coverOwners[cover.id],a.kind);
  }
  function stalk(id,a,m,candidates){
    const t=s.tick,w=a.kind==='witness',b=a.kind==='bride',now=s.tick;
    const was=a.mode;
    a.speed=0;delete a.progress;delete a.inspect;
    if(id==='shadow'||t<m.create){a.clip='idle';return;}
    // Smoke draws the porter into a bow. Speaking her name arrests the bride mid-step.
    const ritual=a.kind==='porter'&&s.chapter===3?'stele':b&&s.chapter===5?'restore':null;
    if(ritual&&s.latches?.[ritual]!=null){
      const age=t-s.latches[ritual];
      if(age<(ritual==='stele'?214:141)){
        m.attack=null;m.last=null;m.searchUntil=0;m.tracking=null;
        a.mode='mourning';a.frozen=false;a.clip='recoil';
        a.progress=clamp(age/42,0,.481);
        return;
      }
    }
    if(s.noise?.decoy&&b&&m.heard!==s.noise.at&&t-s.noise.at<9){
      m.heard=s.noise.at;m.attack=null;m.last=null;m.exposed=null;m.searchUntil=0;
      m.lure={x:s.noise.x,z:s.noise.z-.872,until:t+214,look:s.noise};m.patrol=null;
    }
    if(m.lure&&t<m.lure.until){
      a.mode='lured';
      if(dist(a,m.lure)>.206){
        const step=walk(a,m.lure,s.flags,1/30,2.516,t);
        a.speed=step*30;a.clip=step?'chase':'idle';
      }else{
        turn(a,m.lure.look);a.clip='search';
        if(!m.lure.arrived){m.lure.arrived=true;emit('rattle',a,'',a.kind);}
      }
      return;
    }
    if(w&&s.flags.eyes){
      m.opened??=t;
      if(t-m.opened<153){
        a.frozen=false;a.clip='recoil';a.mode='binding';a.progress=clamp((t-m.opened)/34,0,.88);
        m.attack=null;return;
      }
    }
    const seen=w&&candidates.some(p=>{
      const d=dist(p,a);
      return d<(p.focus?13:6.38)&&viewCone(p,a)>(d<1.75?.489:p.focus?.674:.82)&&visible(p,a,s.flags);
    });
    if(seen){
      if(!a.frozen&&m.alarm<t){emit('snap',a);m.alarm=t+93;}
      if(m.attack){m.attack=null;m.cool=t+22;a.clip='recoil';}
      a.frozen=true;a.mode='pinned';m.unlit=t+6;return;
    }
    if(a.frozen&&t<m.unlit)return;
    a.frozen=false;
    if(m.attack){
      const {person,at:start}=m.attack,delta=t-start,p=s.poses[person];
      a.mode='strike';a.clip='grab';a.progress=delta/31;
      if(p)turn(a,p);
      if(delta===12&&p&&dist(p,a)<1.61&&visible(a,p,s.flags)&&!hiding(s,person)&&!s.down[person]&&!s.boarded.includes(person)){
        wound(person,a);m.last=null;m.cool=t+87;
      }
      if(delta>=31){m.attack=null;m.cool=Math.max(m.cool,t+24);}
      return;
    }
    if(t<m.cool){
      a.mode='recover';a.clip=t<m.cool-38?'recoil':'idle';a.frozen=false;return;
    }
    let lead=null,best=Infinity;
    for(const p of candidates){
      const d=dist(a,p);
      if(d>18)continue;
      const can=w?(d<12&&visible(a,p,s.flags)):sight(a,p,s);
      const audible=p.sprint&&d<10.7||p.moving&&d<2.84||p.focus&&d<4.23;
      if(!can&&!audible)continue;
      const q=d+(can?0:4)-(m.tracking===p.id?.831:0);
      if(q<best){best=q;lead={p,d,can};}
    }
    if(lead){
      const p=lead.p;
      m.tracking=p.id;m.last={x:p.x,z:p.z};
      m.until=t+(lead.can?b?154:95:68);m.searchUntil=0;m.wait=0;
      if(lead.can&&t>=m.alarm&&was!=='chase'){
        emit('alert',a,p.id,a.kind);m.alarm=t+368;
      }
      // Hold the edge of reach while the traveller is still recovering.
      if(lead.can&&lead.d<1.36&&s.grace[p.id]>t){
        turn(a,p);a.mode='watch';a.clip=w?'idle':'search';
        if(lead.d<.926){
          const d=Math.max(.014,lead.d),step=Math.min(.052,.928-lead.d);
          if(slide(a,(a.x-p.x)/d*step,(a.z-p.z)/d*step,s.flags,.339)>.01){
            a.clip='recoil';a.progress=.25+.46*lead.d;
          }
        }
        return;
      }
      if(lead.can&&lead.d<(w?1.046:1.216)&&(!s.grace[p.id]||s.grace[p.id]<=t)){
        m.attack={at:t,person:p.id};a.mode='strike';a.clip='grab';a.progress=0;
        turn(a,p);emit('reach',a,p.id,a.kind);return;
      }
    }else if(s.noise&&t-s.noise.at<38&&m.heard!==s.noise.at&&dist(a,s.noise)<12.343&&!w){
      m.heard=s.noise.at;
      m.last=nearest(s.noise,s.flags,.444);m.until=t+149;m.searchUntil=0;m.wait=0;
    }
    if(m.last&&!lead&&(t>=m.until||dist(a,m.last)<.429||m.still>36)){
      if(!w)search(a,m,m.last);
      else m.last=null;
      m.still=0;
    }
    let dest,rate;
    if(m.last){
      dest=m.last;
      a.mode=lead?.can?'chase':'track';
      rate=w?3.113:lead?.can?b?2.91:2.53:1.538;
      if(w&&(now+(id==='scribe'?0:15))%31>18){a.clip='idle';return;}
    }else if(m.searchUntil>t&&m.search){
      a.mode='search';dest=m.search;rate=.926;
      if(dist(a,dest)<.074){
        a.clip='search';turn(a,m.look);
        const front=m.look.type==='wardrobe';
        if(m.look.id){
          const angle=Math.atan2(m.look.x-a.x,m.look.z-a.z)-a.yaw;
          if(Math.cos(angle)<.9991)return;
          if(!m.inspectStart){
            m.inspectStart=t;m.searchUntil=t+(front?106:78);
            m.patrol=null;
          }
          if(front){
            a.inspect=m.look.prop;a.clip='probe';a.progress=clamp((t-m.inspectStart)/105,0,1);
            if(t===m.inspectStart+41||t===m.inspectStart+76)emit('slat',a,s.coverOwners[m.look.id]||'',a.kind);
          }
        }
        if(m.look.id&&s.coverOwners[m.look.id]&&m.exposed===m.look.id&&s.coverOwners[m.look.id]===m.exposedPerson&&t>=m.searchUntil-24){
          const person=s.coverOwners[m.look.id];delete s.coverOwners[m.look.id];wound(person,a);
          m.exposed=null;m.cool=t+64;
        }
        return;
      }
    }else{
      a.mode='patrol';
      dest=roam(a,m);rate=b?1.19:w?.872:.929;
      if(w&&((t+14)%78>30)||t<m.wait){a.clip='idle';return;}
    }
    if(!dest){a.clip='idle';return;}
    // Resolve competing bodies in the same throat with deterministic priority.
    for(const [otherId,other] of Object.entries(s.mobs)){
      if(otherId>=id||!other.active||other.mode==='pinned')continue;
      const d=dist(a,other);
      if(d<.791&&dist(other,dest)<dist(a,dest)&&m.still<11){m.still++;a.clip='idle';return;}
    }
    const distance=walk(a,dest,s.flags,1/30,rate,t,Object.values(s.mobs));
    a.speed=distance*30;
    if(distance<.0001){m.still++;a.clip='idle';}
    else{m.still=0;a.clip=a.speed>1.9?'chase':'stalk';}
  }
  function tick(){
    summon();
    const candidates=Object.values(s.poses).filter(p=>!s.down[p.id]&&!s.boarded.includes(p.id)&&!hiding(s,p.id)&&!s.reading[p.id]&&(!p.pause||s.tick-p.pausedAt>120));
    for(const [id,a] of Object.entries(s.mobs))if(a.active)stalk(id,a,memory.get(id),candidates);
  }
  function hide(person,c){
    for(const [id,a] of Object.entries(s.mobs)){
      if(!a.active||a.kind==='witness')continue;
      const m=memory.get(id),p=s.poses[person],d=dist(a,p);
      if(d<8.7&&visible(a,p,s.flags)&&m.tracking===person){
        m.exposedPerson=person;m.sought=c.id;
        m.last={x:c.ex,z:c.ez};m.until=s.tick+121;
        m.exposed=d<2.531&&sight(a,p,s)?c.id:null;
        if(m.exposed)emit('alert',a,person,a.kind);
      }else if(d<5.45&&s.tick<m.until+70){
        m.exposedPerson=person;m.sought=c.id;
        m.last={x:c.ex,z:c.ez};m.until=s.tick+104;m.exposed=null;
      }
    }
  }
  return {tick,clear,hide};
}
