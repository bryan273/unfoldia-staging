// A shared clearance model for the lantern bearer, searchers and interpolated peers.
import {rooms,byRoom,grade,cell,portals,open,dist,clamp} from './plan.js';
import {fixtures} from './set.js';

const rect=(x,z,w,d,h,id,base=0)=>({x,z,w,d,h,id,base,left:x-w/2,right:x+w/2,top:z-d/2,bottom:z+d/2});
export const walls=[];
export function wallSegments(r,side){
  const horiz=side==='n'||side==='s',lo=horiz?r.l:r.n,hi=horiz?r.r:r.s;
  const cuts=r.links.filter(link=>link.side===side).map(e=>e.p).sort((a,b)=>a.u-b.u);
  const result=[];
  for(let i=0;i<=cuts.length;i++){
    const u=i===0?lo:cuts[i-1].u+cuts[i-1].width/2;
    const v=i===cuts.length?hi:cuts[i].u-cuts[i].width/2;
    if(v>u+.00001)result.push({u,v,mid:(u+v)*.5,len:v-u,horiz});
  }
  return result;
}
for(const r of rooms)for(const side of ['l','r','n','s']){
  for(const {mid,len,horiz} of wallSegments(r,side)){
    const x=horiz?mid:r[side],z=horiz?r[side]:mid;
    walls.push(rect(x,z,horiz?len+.14:.22,horiz?.22:len+.14,12,null,-4));
  }
}
const panels=portals.filter(p=>p.lock).map(p=>rect(p.x,p.z,p.east?.32:p.width,p.east?p.width:.32,6,p.lock,-3));
const furniture=fixtures.props.map(o=>rect(o.x,o.z,o.w,o.d,o.height,o.id,o.y));
const solids=walls.concat(furniture,panels);
// In the covered dock the central walkway widens into the landing, then ends at water.
for(const s of [-1,1])solids.push(rect(.54+s*2.95,25.83,3.44,8.34,.3,'water',-.3));
const bins=new Map();
const bin=(x,z)=>Math.floor(x/3)+Math.floor(z/3)*128;
for(const b of solids){
  for(let i=Math.floor((b.left-.68)/3);i<=Math.floor((b.right+.68)/3);i++)
    for(let j=Math.floor((b.top-.68)/3);j<=Math.floor((b.bottom+.68)/3);j++){
      const index=i+128*j;
      if(!bins.has(index))bins.set(index,[]);
      bins.get(index).push(b);
    }
}
const closed=(b,flags)=>!(b.id&&flags[b.id]);
function touches(b,x,z,r){
  const dx=Math.max(b.left-x,x-b.right,0),dz=Math.max(b.top-z,z-b.bottom,0);
  return dx*dx+dz*dz<r*r;
}
export function blocked(x,z,flags,r=.31,ignore=null){
  if(!cell(x,z))return true;
  const candidates=bins.get(bin(x,z));
  if(candidates)for(const b of candidates){
    if(ignore&&b.id===ignore)continue;
    if(closed(b,flags)&&touches(b,x,z,r))return true;
  }
  return false;
}
export function visible(a,b,flags,height=1.57,end=b.y??(grade(b.x,b.z)+1.21)){
  const y=grade(a.x,a.z)+height,dx=b.x-a.x,dz=b.z-a.z,dy=end-y;
  const minX=Math.min(a.x,b.x),minZ=Math.min(a.z,b.z),maxX=Math.max(a.x,b.x),maxZ=Math.max(a.z,b.z);
  for(const solid of solids){
    if(solid.right<minX||solid.left>maxX||solid.bottom<minZ||solid.top>maxZ)continue;
    if(!closed(solid,flags)||b.prop&&b.prop===solid.id||a.prop&&a.prop===solid.id)continue;
    const t1=(solid.left-a.x)/(dx||1e-9),t2=(solid.right-a.x)/(dx||1e-9);
    const t3=(solid.top-a.z)/(dz||1e-9),t4=(solid.bottom-a.z)/(dz||1e-9);
    const lo=Math.max(.001,Math.min(t1,t2),Math.min(t3,t4)),hi=Math.min(.999,Math.max(t1,t2),Math.max(t3,t4));
    if(lo<=hi&&Math.min(y+dy*lo,y+dy*hi)<solid.base+solid.h&&Math.max(y+dy*lo,y+dy*hi)>solid.base)return false;
  }
  return true;
}
export function clear(a,b,flags,r=.33){
  const n=Math.max(1,Math.ceil(dist(a,b)/.093));
  for(let i=1;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,flags,r))return false;
  return true;
}
// A* on cells with explicit corner checks. Reuse typed arrays and smooth only the chosen path.
// Additional clearance in the cost field favours the centre of each doorway.
const stride=512,area=stride*312,step=.25;
const key=(x,z)=>Math.round((x+46)/step)+stride*Math.round((z+38)/step);
const point=k=>({x:(k%stride)*step-46,z:(k>>9)*step-38});
const costs=new Float32Array(area),prev=new Int32Array(area),visit=new Int32Array(area),seen=new Int32Array(area);
const scope=new Int32Array(area),sideCost=new Float32Array(area);
let stamp=0;
function push(q,v){
  let i=q.length;q.push(v);
  while(i>0){
    const j=(i-1)>>1;
    if(q[j].f<=v.f)break;
    q[i]=q[j];i=j;
  }
  q[i]=v;
}
function pop(q){
  const root=q[0],v=q.pop();
  if(q.length){
    let i=0;
    while(2*i+1<q.length){
      let j=2*i+1;
      if(j+1<q.length&&q[j+1].f<q[j].f)j++;
      if(q[j].f>=v.f)break;
      q[i]=q[j];i=j;
    }
    q[i]=v;
  }
  return root.k;
}
export function nearest(p,flags,r=.36,max=2){
  if(!blocked(p.x,p.z,flags,r))return {x:p.x,z:p.z};
  for(let j=.1;j<=max;j+=.1)for(let i=0;i<24;i++){
    const x=p.x+j*Math.sin(i*Math.PI/12),z=p.z+j*Math.cos(i*Math.PI/12);
    if(!blocked(x,z,flags,r)&&cell(x,z)===cell(p.x,p.z))return {x,z};
  }
}
function snap(p,flags,r){
  const c=key(p.x,p.z);
  let choice=-1,d=Infinity;
  for(const offset of [0,1,-1,stride,-stride,stride+1,stride-1,1-stride,-stride-1]){
    const i=c+offset,t=point(i);
    if(dist(p,t)<d&&clear(p,t,flags,r)){choice=i;d=dist(p,t);}
  }
  return choice;
}
const directions=[-1,1,-stride,stride,-stride-1,-stride+1,stride-1,stride+1];
export function route(start,goal,flags,r=.34){
  const target=nearest(goal,flags,r);
  if(!target||blocked(start.x,start.z,flags,r))return [];
  if(clear(start,target,flags,r))return [target];
  const source=snap(start,flags,r),dest=snap(target,flags,r);
  if(source<0||dest<0)return [];
  const queue=[];stamp++;
  function cost(i){
    if(scope[i]!==stamp){
      const p=point(i);
      scope[i]=stamp;
      sideCost[i]=blocked(p.x,p.z,flags,r)?Infinity:blocked(p.x,p.z,flags,r+.145)?.46:0;
    }
    return sideCost[i];
  }
  const dx=dest%stride,dz=dest>>9;
  push(queue,{k:source,f:0});costs[source]=0;seen[source]=stamp;
  while(queue.length){
    const k=pop(queue);
    if(visit[k]===stamp)continue;
    visit[k]=stamp;
    if(k===dest){
      const back=[target];
      for(let i=k;i!==source;i=prev[i])back.push(point(i));
      back.push(point(source));
      const path=[];
      let cursor=start;
      for(let i=back.length-1;i>=0;){
        let j=i;
        while(j>0&&clear(cursor,back[j-1],flags,r+.026))j--;
        if(!clear(cursor,back[j],flags,r))return [];
        path.push(cursor=back[j]);i=j-1;
      }
      return path;
    }
    for(const stepID of directions){
      const i=k+stepID;
      if(visit[i]===stamp)continue;
      const diag=Math.abs(stepID)!==stride&&Math.abs(stepID)!==1;
      const value=costs[k]+(diag?1.4142:1)+cost(i);
      if(!Number.isFinite(value)||seen[i]===stamp&&value>=costs[i]-1e-5)continue;
      if(diag){
        const x=stepID===stride+1||stepID===1-stride?1:-1;
        if(cost(k+x)===Infinity||cost(i-x)===Infinity)continue;
      }
      if(!clear(point(k),point(i),flags,r))continue;
      const a=Math.abs(i%stride-dx),b=Math.abs((i>>9)-dz);
      costs[i]=value;prev[i]=k;seen[i]=stamp;
      push(queue,{k:i,f:value+Math.max(a,b)+.4142*Math.min(a,b)});
    }
  }
  return [];
}
export function slide(p,dx,dz,flags,r=.31){
  let moved=0;
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.084));
  for(let j=0;j<n;j++){
    if(dx&&!blocked(p.x+dx/n,p.z,flags,r)){p.x+=dx/n;moved+=Math.abs(dx/n);}
    if(dz&&!blocked(p.x,p.z+dz/n,flags,r)){p.z+=dz/n;moved+=Math.abs(dz/n);}
  }
  return moved;
}
// Give opposing searchers a shoulder-width lane when their paths share a threshold.
function crossing(actor,path,others,flags,r){
  if(!others?.length||!path.length)return;
  for(const gate of cell(actor.x,actor.z)?.links||[]){
    const {p,d}=gate;
    if(!open(p,{flags})||dist(p,actor)>2.49)continue;
    const nx=p.dx*d,nz=p.dz*d;
    const depth=q=>nx*(q.x-p.x)+nz*(q.z-p.z);
    const lateral=q=>nz*(q.x-p.x)-nx*(q.z-p.z);
    if(depth(actor)>0||!path.some(q=>depth(q)>.25&&Math.abs(lateral(q))<p.width*.8))continue;
    const ahead=others.some(o=>o.active!==false&&o!==actor&&depth(o)>=0&&depth(o)<2.65&&Math.abs(lateral(o))<p.width*.64);
    if(!ahead)continue;
    const clearance=Math.min(.38,p.width*.5-.124-r);
    if(clearance<r*.93)continue;
    const side=t=>({x:p.x+nx*t+nz*clearance,z:p.z+nz*t-nx*clearance});
    const out=side(.564),inside=side(Math.max(-.52,depth(actor)+.012));
    if(!clear(actor,inside,flags,r)||!clear(inside,out,flags,r))continue;
    let j=0;
    while(j<path.length&&depth(path[j])<.37)j++;
    if(j<path.length&&clear(out,path[j],flags,r)){
      path.splice(0,j,inside,out);
      return true;
    }
  }
}
// A shared steering controller. Never warp an actor through a blocked segment on path failure.
export function navigatorFor(radius=.34){
  const paths=new WeakMap();
  return function walk(actor,target,flags,dt,speed,tick,others){
    let guide=paths.get(actor);
    if(!guide){guide={path:[],next:0,stuck:0};paths.set(actor,guide);}
    if(dist(actor,target)<.055)return 0;
    if(tick>=guide.next&&(!guide.path.length||dist(guide.goal,target)>.46||guide.stuck>.38)){
      guide.goal={x:target.x,z:target.z};
      guide.path=route(actor,target,flags,radius);
      guide.next=tick+(guide.path.length?9:18);
    }
    if(others&&tick>=(guide.laneUntil||0)&&crossing(actor,guide.path,others,flags,radius))guide.laneUntil=tick+23;
    let remaining=dt*speed,travelled=0;
    while(guide.path.length&&remaining>0){
      const p=guide.path[0],distance=dist(actor,p);
      if(distance<.0001){guide.path.shift();continue;}
      const step=Math.min(distance,remaining);
      const dx=(p.x-actor.x)*step/distance,dz=(p.z-actor.z)*step/distance;
      if(blocked(actor.x+dx,actor.z+dz,flags,radius)){guide.path.length=0;break;}
      actor.x+=dx;actor.z+=dz;travelled+=step;remaining-=step;
      const yaw=Math.atan2(dx,dz),angle=yaw-actor.yaw;
      actor.yaw+=clamp(Math.atan2(Math.sin(angle),Math.cos(angle)),-dt*6.3,dt*6.3);
      if(step>=distance)guide.path.shift();
    }
    guide.stuck=travelled<.001?guide.stuck+dt:0;
    if(guide.stuck>.85){
      guide.stuck=0;
      const fallback=nearest(target,flags,radius+.13);
      guide.path=fallback?route(actor,fallback,flags,radius):[];
      guide.next=tick+9;
    }
    return travelled;
  };
}

