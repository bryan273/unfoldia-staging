import {readInn} from './proinnBridge.js'
import {shiftRoom} from './proinnUI.js'
import {innProps} from './proinnProps.js'
import {V,PI,sin,cos} from './proform.js'

// A transient scene projection leaves the replayable ending unchanged.
export function project(q){
 const n=readInn(q.s)?.value
 if(!n)return q
 const phase=n.phase,id=shiftRoom(phase)
 const gave=n.outcome==='served'&&phase==='result'
 const key=phase==='pot'?'stir':phase==='taste'?'serve':gave?'rest':
  phase==='clue'?(n.guest===1?'light':'focus'):'after'
 const free=phase==='morning'
 const trip={...q.s.trip,scene:id,key,reply:gave,bowl:Number(phase==='taste'||phase==='refusal'),pot:phase==='pot',heat:true,
  outcome:n.day===1?q.s.trip.outcome:'fly',renovated:['A20','A21','A16'].includes(id),warm:id==='A20'||id==='A21'}
 const p={...q.s,trip,scene:id}
 if(!free)Object.assign(p,{x:0,d:id==='A10'?2.8:id==='A12'?4.25:4,facing:PI,yaw:0})
 return {...q,s:p,shift:n,value:key==='stir'?4*n.turns:68}
}
export function workshops(env){
 let stamp='',items=[]
 return (n,t)=>{
  const k=n?.phase
  const visual=n?[k,n.plots.join(''),n.stock.join(''),n.upgrades.join('')].join('/'):''
  if(stamp!==visual){
   stamp=visual
   items.forEach(m=>m.dispose());items=[]
   function add(kind,x,z,y=0){
    const m=innProps(n,kind)
    m.root.position.set(x,y,z);env.add(m.root);items.push(m)
   }
   if(k==='garden')add('garden',0,-4.45)
   if(k==='market')add('market',.08,-5.27)
   if(k==='morning'||k==='rooms'||k==='summary'||k==='shelf'||k==='hearth'){
    if(n.upgrades[0]||k==='shelf')add('shelf',-1.03,-5.71)
    if(n.upgrades[1]||k==='hearth')add('hearth',.48,-5.68)
   }
  }
  items.forEach(m=>m.update(t))
 }
}
export function shiftCamera(q,focus,pos,narrow,angle){
 const n=q.shift,k=n.phase,t=q.time
 const drift=q.low?0:.04*sin(t*.72)
 if(k==='pot'||k==='measure'){
  if(narrow){focus.x+=.06;focus.z-=.04}
  return narrow?61:46
 }
 if(k==='morning')return angle
 if(k==='market'){
  pos.set(-.56,1.83,narrow?-1.8:-3.38);focus.set(.08,.88,-5.27);return narrow?69:49
 }
 if(k==='garden'){
  pos.set(-.5,narrow?2.34:1.57,narrow?-1.4:-2.86);focus.set(0,.23,-4.45);return narrow?67:51
 }
 if(['rooms','shelf','hearth','summary'].includes(k)){
  const rack=n.upgrades[0]||k==='shelf',fire=n.upgrades[1]||k==='hearth'
  const cx=rack&&fire?-.42:rack?-1.03:fire?.48:-.29
  pos.set(cx-.75,1.64,narrow?-1.02:-2.68);focus.set(cx,.74,-5.73);return narrow?66:48
 }
 if(['accounts','trade','supply'].includes(k)){
  pos.set(-1.71,1.76,-3.32);focus.set(.02,1.09,-5.25);return narrow?57:41
 }
 if(k==='choose'){
  pos.set(-.37,1.49,narrow?-.68:-2.64);focus.set(.02,1.1,-5.56);return narrow?71:52
 }
 if(k==='taste'||k==='refusal'||k==='result'){
  pos.set((narrow?-3.04:-2.22)+drift,1.38,-4.54);focus.set(0,1.14,-4.52);return narrow?65:42
 }
 if(k==='clue'){
  pos.set(narrow?-2.54:-1.37,1.49,narrow?-2.82:-3.47);focus.set(.01,1.24,-4.58);return narrow?62:44
 }
 pos.set(-.79+drift,1.45,-3.87);focus.set(.36,1.31,-5.36)
 return narrow?54:39
}
