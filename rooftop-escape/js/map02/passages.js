import {stations,fixtures} from './set.js';
import {byRoom,dist,grade,cell,open,spawn} from './plan.js';
import {visible,nearest,route} from './navigation.js';

export const watches=[
 ['tag','breath','heat','portrait','key','drawer','ledger','ledgerCopy','nightdress','knock','cloak'],
 ['invoice','weft','pattern','pigment','lampblack','escort','binding','eyes'],
 ['stone','rope','salt','rice','offering','wages','oath','unmarked','stele','ashes','rubbing'],
 ['cups','comb','mirror','trousseau','veil','thread','belongings','locker','gather','badge','sisters','contract','mourn','ribbon'],
 ['beam','unmoor','pin','chain','tow','gatework','wheel','river','manifest','board']
];
export const movies=['opening','workshop','storm','silk','flood'];
export const thresholds=['','workshop','porch','inner','alley'];
export const pages={
 tag:'tag',portrait:'portrait',ledger:'ledger',cloak:'cloak',invoice:'invoice',pattern:'pattern',
 pigment:'pigment',eyes:'eyes',stone:'news',rope:'rope',offering:'offering',wages:'wages',rubbing:'rubbing',
 comb:'comb',mirror:'mirror',veil:'veil',badge:'badge',contract:'contract',wheel:'flywheel',river:'toll',
 breath:'breath',heat:'heat',drawer:'drawer',weft:'weft',binding:'binding',oath:'oath',stele:'stele',
 locker:'locker',gather:'gather',tow:'tow',gatework:'gatework',
 restore:'ledger',burn:'contract',board:'contract'
};
export const jobs={
 breath:['expose','key seal'],pattern:['expose','lamp mouth curtain'],rope:['expose','hand strip'],
 wages:['expose','pan chest thumb'],comb:['expose','drop teeth'],badge:['expose','face loop name'],
 tow:['expose','pin hub bell'],
 tag:['pick','6'],portrait:['pick','pilot'],ledger:['wipe','0123456789'],cloak:['pull','blue'],
 invoice:['swap','abcde'],pigment:['items','soot water oil','oil red soot water'],eyes:['dot','left right'],
 offering:['items','salt rice','rice salt'],rubbing:['wipe','0123456789'],
 mirror:['pick','sixth'],veil:['knots','west east'],contract:['pull','seal'],
 heat:['wipe','0123456789'],drawer:['touch','月 舟 工'],binding:['touch','lf rf ls rs lc rc'],
 stele:['touch','long middle short'],gather:['touch','shoe beads comb'],gatework:['touch','pin axle'],
 wheel:['turn','0 1 2 3 4 5 6 7'],river:['touch','bell'],restore:['items','沈 玉 娘','玉 沈 工 娘'],
 burn:['hold','ash'],board:['choice','debt']
};
export const secretEnding=s=>s.flags.restore&&s.flags.burn;
export const shown=(id,s)=>pages[id]&&!(id==='board'&&secretEnding(s));
export function progress(s,id,move){
  const task=jobs[id];
  if(!task)return move==='read'?'done':'ignore';
  const [method,answer]=task;
  const record=s.trials[id]??={order:'dbeac',trace:[],rev:0};
  if(method==='swap'){
    if(!/^[0-4][0-4]$/.test(move)||move[0]===move[1])return 'ignore';
    const [i,j]=[...move].map(Number),a=record.order.split('');
    [a[i],a[j]]=[a[j],a[i]];record.order=a.join('');record.rev++;
    return record.order===answer?'done':'next';
  }
  if(method==='wipe'){
    if(!/^[0-9]$/.test(move)||record.trace.includes(move))return 'ignore';
    record.trace.push(move);record.rev++;
    return record.trace.length>=8?'done':'next';
  }
  const sequence=answer.split(' ');
  if(move!==sequence[record.trace.length]){
    if(method==='expose'){
      // A second reader may have identified this detail in the same network frame.
      if(record.trace.includes(move))return 'ignore';
      record.misses=(record.misses||0)+1;record.rev++;return 'wrong';
    }
    record.trace=[];record.misses=(record.misses||0)+1;record.rev++;return 'wrong';
  }
  record.trace.push(move);record.rev++;
  return record.trace.length===sequence.length?'done':'next';
}
export function order(s){
  const ids=watches[s.chapter-1],f=s.flags;
  if(s.chapter===3&&f.rope&&(!f.salt||!f.rice))return ['salt','rice'].filter(id=>!f[id]);
  if(s.chapter===1&&f.ledger&&(!f.ledgerCopy||!f.nightdress))return ['ledgerCopy','nightdress'].filter(k=>!f[k]);
  if(s.chapter===2&&f.pigment&&(!f.lampblack||!f.escort))return ['lampblack','escort'].filter(k=>!f[k]);
  const next=ids.find(id=>!f[id]);
  if(s.chapter===5&&f.wheel){
    if(!f.river){
      if(f.restore&&!f.burn)return ['burn','river'];
      if(!f.restore)return [f.boltOffice?'restore':'boltOffice','river'];
      return ['river'];
    }
    if(!f.manifest)return ['manifest',...(!f.restore?[f.boltOffice?'restore':'boltOffice']:!f.burn?['burn']:[])];
    if(!f.burn)return ['board',f.restore?'burn':f.boltOffice?'restore':'boltOffice'];
    return ['board'];
  }
  return next?[next]:[];
}
export function goal(s){
  const choices=order(s),target=choices[0],c=s.chapter;
  if(!target&&c<=4)return {key:'go'+c,to:thresholds[c]};
  if(target==='boltOffice')return {key:'o_choice',id:target};
  return {key:'o_'+target,id:target};
}
export function viewCone(a,b){
  const d=dist(a,b),dx=b.x-a.x,dz=b.z-a.z;
  const dy=(b.y??grade(b.x,b.z)+1.4)-(grade(a.x,a.z)+1.62);
  const h=-(Math.sin(a.yaw)*dx+Math.cos(a.yaw)*dz);
  return (h*Math.cos(a.pitch)+dy*Math.sin(a.pitch))/(Math.hypot(d,dy)||1);
}
export function canReach(a,b,s,range=2.21,min=.762){
  const d=dist(a,b);
  if(d>range||Math.abs((b.y??grade(b.x,b.z)+1.4)-(grade(a.x,a.z)+1.62))>2.03)return false;
  if(b.bolt&&cell(a.x,a.z)?.id!==b.room)return false;
  if(d>.5&&viewCone(a,b)<min)return false;
  return visible(a,b,s.flags);
}
export function hiding(s,id){
  return fixtures.hiding.find(c=>s.coverOwners[c.id]===id);
}
export function accessible(s,id){
  return (id?.startsWith('bolt')||order(s).includes(id))&&!s.flags[id];
}
export function target(s,p){
  if(!p||s.down[p.id]||s.boarded.includes(p.id)||s.movie||s.ending||s.lost)return;
  const cover=hiding(s,p.id);
  if(cover)return {id:'leave',text:'leave'};
  for(const id of Object.keys(s.down)){
    const a=s.poses[id];
    if(a&&id!==p.id&&dist(a,p)<2.17&&visible(p,a,s.flags,1.57,grade(a.x,a.z)+.44))
      return {id:'revive',text:'revive',who:id};
  }
  const room=cell(p.x,p.z);
  if(!room)return;
  let best,score=Infinity;
  const prefer=(obj,weight)=>{
    if(weight<score){score=weight;best=obj;}
  };
  const active=order(s);
  for(const o of room.spots){
    const id=o.id;
    if(s.flags[id]||!accessible(s,id)||!canReach(p,o,s,id==='board'?2.79:2.28,.656))continue;
    const d=dist(o,p);
    prefer({id,wick:o.wick,text:id.startsWith('bolt')?'bar':'a_'+id},d+(1-viewCone(p,o))*.93-(active.includes(id)?1.4:0));
  }
  for(const c of room.hides){
    if(s.coverOwners[c.id])continue;
    const ref={x:c.ex,z:c.ez,y:c.y+1.18,prop:c.prop};
    if(dist(ref,p)>1.51||!visible(p,ref,s.flags))continue;
    if(viewCone(p,{x:c.x,z:c.z,y:c.y+1.09})<.452&&dist(ref,p)>.711)continue;
    const text={wardrobe:'hideWardrobe',screen:'hideScreen',altar:'hideAltar'}[c.type];
    prefer({id:c.id,text},dist(ref,p)+.972);
  }
  if(best)return best;
  for(const {p:door,d} of room.links){
    if(open(door,s)||dist(door,p)>1.66||viewCone(p,door)<.812)continue;
    return {id:'locked',text:d<0&&door.lock?.startsWith('bolt')?'otherSide':'barred'};
  }
}
// Route the wick towards a real threshold, then towards a usable spot in that room.
export function bearing(s,p){
  const here=cell(p.x,p.z);
  if(!here)return;
  const g=goal(s),mark=stations[g.id],room=g.to||mark?.room;
  if(!room)return;
  const queue=[{id:here.id}],visited=new Set([here.id]);
  for(const item of queue){
    if(item.id===room){
      if(item.door)return {...item.door,y:grade(item.door.x,item.door.z)+1.29};
      return mark;
    }
    for(const {to,p:door} of byRoom[item.id].links){
      if(!open(door,s)||visited.has(to))continue;
      visited.add(to);queue.push({id:to,door:item.door||door});
    }
  }
}
export function spotFor(id,flags,radius=.32){
  const obj=stations[id],a=obj.turn*Math.PI/2;
  return nearest({x:obj.x+Math.sin(a)*1.26,z:obj.z+Math.cos(a)*1.26},flags,radius);
}
export function testRoute(ids){
  const flags={},results=[];
  let last={x:spawn[0][0],z:spawn[0][1]};
  for(const id of ids){
    const next=spotFor(id,flags),path=route(last,next,flags);
    results.push({id,ok:path.length>0,length:path.reduce((n,o,i)=>n+dist(o,path[i-1]||last),0)});
    last=next;flags[id]=true;
  }
  return results;
}
