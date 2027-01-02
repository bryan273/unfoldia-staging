import {blocks} from './property.js'
import {points} from './day.js'
import {rooms,gates,doorPath,locationFor,extras,locked} from './estate.js'
export function legal(s,x,z){
 const id=s.zoneId,r=rooms[id]
 if(!r||x<r.minX+.3||x>r.maxX-.3||z<r.minZ+.3||z>r.maxZ-.3)return false
 if(id==='span'&&Math.abs(x)>3.073)return false
 if(id==='garden'){
  if(s.lunch?.order&&Math.hypot(x+6.399,z-1.395)<.344)return false
  if(s.gifts?.[2]&&(Math.hypot(x+7.11,z-1.73)<.64||s.lidStep!==3&&Math.hypot(x+7.11,z-2.77)<.58))return false
  if(s.extraBed&&Math.abs(x+10.8)<1.24&&Math.abs(z+.55)<1.04)return false
 }
 if(id==='dining'&&(s.gifts?.[9]&&Math.abs(x+1.48)<1.005&&z>1.034&&z<3.099||s.extraTable&&Math.abs(x-3.35)<1.29&&z<.892&&z>-1.45))return false
 if(id==='office'&&s.story?.[26]?.end&&Math.abs(x-2.164)<.811&&Math.abs(z+7.224)<.565)return false
 if(id==='quay'&&z>6.6&&Math.abs(x)>2.86)return false
 if(id==='bridge'&&z>4.48&&Math.abs(x+3.59)>1.01)return false
 if(s.property&&blocks(s,x,z))return false
 return !r.solid.some(([a,b,w,h])=>Math.abs(x-a)<w&&Math.abs(z-b)<h)
}
export function arrival(s,id){
 if(gates[id])return gates[id].spot
 const [x,z]=points[id],dz=id==='mentor'&&s.lesson>=3?1.69:id==='water'?.87:id.startsWith('table')&&s.carry?.id&&s.visitors.some(v=>v.id===s.carry.id&&id==='table'+v.seat)?.911:id==='pot'?.884:['market','tray','mail','table0','table1','jade'].includes(id)?1.03:['plot0','plot1','bed'].includes(id)?1.34:1.05
 return id==='look7'?[2.21,-21.25]:id==='privateDoor'?[5.51,-6.07]:id==='well'?[-6.399,2.255]:['bridge','gate'].includes(id)?[x+.23,z-.88]:[id==='pot'?x+.253:x,z+dz]
}
export function routeHere(s,id,last){
 const end=last||arrival(s,id)
 if(!legal(s,...end))return []
 const clear=(a,b,c,d)=>{
  const count=Math.ceil(Math.hypot(c-a,d-b)/.105)
  for(let n=1;n<=count;n++)if(!legal(s,a+(c-a)*n/count,b+(d-b)*n/count))return false
  return true
 }
 const [X,Z]=end,here=s.pos
 if(clear(here.x,here.z,X,Z))return [end]
 // A* on a room-local lattice with diagonal clearance, then line of sight.
 const step=.29,open=[],cost=new Map()
 const push=o=>{
  let i=open.length;open.push(o)
  while(i){const parent=(i-1)>>1;if(open[parent].f<=o.f)break;open[i]=open[parent];i=parent}
  open[i]=o
 }
 const pop=()=>{
  let top=open[0],o=open.pop(),i=0
  if(open.length){
   while(i*2+1<open.length){
    let j=i*2+1
    if(j+1<open.length&&open[j+1].f<open[j].f)j++
    if(open[j].f>=o.f)break
    open[i]=open[j];i=j
   }open[i]=o
  }
  return top
 }
 push({a:0,b:0,x:here.x,z:here.z,g:0,f:0});cost.set(0,0)
 while(open.length&&cost.size<55000){
  const node=pop(),{a,b,x,z,g}=node
  if(cost.get(a*1024+b)<g)continue
  if(Math.hypot(x-X,z-Z)<.49&&clear(x,z,X,Z)){
   let path=[end]
   for(let o=node;o;o=o.prev)path.unshift([o.x,o.z])
   let out=[]
   for(let i=0;i<path.length-1;){
    let j=path.length-1
    while(j>i+1&&!clear(...path[i],...path[j]))j--
    out.push(path[j]);i=j
   }
   return out
  }
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
   if(!u&&!v)continue
   const xx=x+step*u,zz=z+step*v,stamp=(a+u)*1024+b+v,w=g+step*(u&&v?1.414214:1)
   if(w>=(cost.get(stamp)??Infinity)-.00001||!legal(s,xx,zz)||!clear(x,z,xx,zz))continue
   cost.set(stamp,w)
   push({a:a+u,b:b+v,x:xx,z:zz,g:w,f:w+Math.hypot(xx-X,zz-Z),prev:node})
  }
 }
 return []
}
export function nav(s,id,last=null){
 const dest=locationFor(s,id),doors=doorPath(s.zoneId,dest)
 if(!doors)return []
 let tmp={...s},path=[]
 for(const gate of doors){
  const g=gates[gate],back=gates['door_'+g.to+'_'+g.from]
  if(locked(s,g.to))return []
  const part=routeHere(tmp,gate)
  if(!part.length)return []
  path.push(...part,[null,null,gate])
  tmp.zoneId=g.to
  tmp.pos={x:back.spot[0],z:back.spot[1]}
 }
 const end=routeHere(tmp,id,last)
 return end.length?[...path,...end]:[]
}
export function doorTransition(fromId,toId,lastDoor){
 const entry=gates['door_'+toId+'_'+fromId]||Object.values(gates).find(g=>g.from===toId&&g.to===fromId)||(lastDoor&&gates[lastDoor]?gates['door_'+gates[lastDoor].to+'_'+gates[lastDoor].from]:null)
 if(!entry)return null
 const startX=entry.x+entry.dx*.18,startZ=entry.z+entry.dz*.18
 const [endX,endZ]=entry.spot
 return {startX,startZ,endX,endZ,dx:entry.dx,dz:entry.dz,angle:entry.angle}
}
