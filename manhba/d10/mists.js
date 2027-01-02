import {T,V,group,box,ball,batch,lit,flat,mesh,line,PI,TAU,smooth,sin,cos,clamp,mix} from './form.js'
import {red,bronze,gold,timber,sign,lamp,post,bowl,slate,silk,paper,jade} from './inn.js'
import {glow} from './land.js'
import {tabby} from './tabby.js'
import {companion} from './friends.js'
import {tintVisitor} from './arrival.js'
import {current} from './souls.js'
import {dishPoint} from './rig.js'
import {emissaryRegalia} from './proregalia.js'
export function crossings(scene){
 const wood=group(scene),pearl=lit(0xcdcbbd),dusk=lit(0x2b3142),verd=lit(0x234343)
 const tags=group(scene),board=group(wood)
 tags.userData.occluder=board.userData.occluder=true
 box(board,timber,4.3,1.67,2.71,2.07,1.21,.13)
 for(let i=0;i<7;i++){
  let x=3.53+i*.25
  post(board,gold,x,1.91,2.79,.038,.075).rotation.x=PI/2
  box(i===0?tags:board,i===0?jade:paper,x,1.63,2.801,.197,.514,.049)
  ball(i===0?tags:board,red,x,1.53,2.838,.042,.042,.01)
 }
 sign(board,'Bảy ngày',4.3,2.111,2.788,1.4,.228)
 batch(board)
 for(let [x,z,c] of [[2.22,-1.86,red],[-3.31,2.74,verd]]){
  for(let k of [-1,1])for(let j of [-1,1])box(wood,timber,x+k*.52,.33,z+j*.255,.102,.67,.09)
  box(wood,c,x,.679,z,1.41,.118,.72);box(wood,gold,x,.739,z,1.437,.023,.74)
  box(wood,timber,x,.766,z,1.459,.045,.761)
  if(x>0){
   for(let a of [-1,1])box(wood,paper,x+a*.15,.813,z,.285,.043,.41).rotation.z=a*.094
   box(wood,red,x+.469,.912,z,.122,.219,.119)
   sign(wood,'Bàn xét',x,.54,z+.381,1.16,.308)
  }else sign(wood,'Hiên đợi',x,.54,z+.381,1.19,.31)
 }
 const portals=[]
 for(let side of [-1,1]){
  const cross=side===-1,x=cross?-3.59:3.3,base=cross?red:dusk,light=cross?0xa8fff6:0xff8854
  const trail=group(scene,x,0,0)
  const arch=z=>.137*sin(PI*clamp((z-9.6)/6))
  for(let j=0;j<39;j++){
   let z=4.81+.34*j
   box(trail,j%4?timber:base,0,arch(z)-.124,z,2.62,.24,.339)
   if(!(j%4))box(trail,bronze,0,arch(z),z,2.32,.008,.017)
  }
  for(let dir of [-1,1]){
   for(let j=0;j<9;j++){
    let z=5.73+1.39*j
    const xx=dir*1.19
    post(trail,base,xx,arch(z)+.416,z,.073,.832)
    post(trail,gold,xx,arch(z)+.83,z,.084,.071)
    if(j%2===0)lamp(trail,xx,arch(z)+1,z,!cross,.154)
    if(j<8)for(let y of [.27,.65])box(trail,base,xx,y+arch(z),z+.70,.084,.096,1.43)
   }
   post(trail,base,dir,1.93,15.31,.107,3.86)
   for(let h of [.16,.32,2.54,3.64])post(trail,gold,dir,h,15.31,.131,.072)
   lamp(trail,dir*.78,2.44,15.27,!cross,.23)
  }
  for(let h of [2.78,3.66])box(trail,base,0,h,15.31,3.28,.162,.28)
  box(trail,timber,0,3.22,15.15,1.58,.5,.05)
  const title=sign(trail,cross?'Luân hồi':'Chuyển phạt',0,3.22,15.11,1.48,.44);title.rotation.y=PI
  const lightwall=glow(trail,0,1.34,15.64,5.3,light,.62)
  const air=group(trail),shimmer=flat(light)
  for(let i=0;i<42;i++)ball(air,shimmer,1.03*sin(i*4.82),.08+(i*.724)%2.3,13.9+(i*.73)%2.43,.012+i%4*.004)
  batch(air);batch(trail);portals.push({lightwall,air,side,trail})
 }
 batch(wood)
 const pets={}
 const sip=bowl(scene);sip.userData.broth.color.set(0x8ff8ed)
 const memory=group(scene),star=flat(0xe2efff)
 for(let i=0;i<26;i++)ball(memory,star,.17*sin(i*3.9),.53*i/26,.16*cos(i*3.9),.014,.024,.013)
 batch(memory)
 const hallMist=group(scene,0,0,8.45)
 const hallGlow=glow(hallMist,0,1.15,0,3.4,0x8ff8ed,.45)
 const hallWisps=Array.from({length:12},(_,i)=>glow(hallMist,.85*sin(i*2.1),.45+(i%5)*.42,.6*cos(i*1.7),.48,i%2?0x84ffe4:0xffc77b,.36))
 hallMist.visible=false
 let hallWalk=null
 return function frame({s,ui,actor,get,costume,hero,carry,pos,target,small,menu,t}){
  const d=s.docket,g=current(s),task=d.task,drinking=ui.fx==='sip',l=ui.fxTime
  const crossing=task==='depart',passing=crossing||task==='transfer',center=crossing?-3.59:3.3
  const time=d.elapsed,progress=clamp(time/7.08)
  let fov=0
  wood.visible=ui.room==='hall';tags.visible=d.tag&&wood.visible;sip.visible=memory.visible=hallMist.visible=false
  for(let {air,side,lightwall,trail} of portals){
   trail.visible=ui.room===(side===-1?'bridge':'gate')
   const active=d.walking&&side===(crossing?-1:1)
   lightwall.material.opacity=(active?.62:.31)+.09*sin(t*2)
   air.visible=active;air.position.y=sin(t*1.54)*.35+.34
  }
  for(const pet of Object.values(pets))pet.root.visible=false
  const inHallExit=ui.mode==='play'&&g&&ui.room==='hall'&&passing&&!d.walking
  if(!inHallExit&&(ui.mode!=='play'||!g||ui.room!==(passing?crossing?'bridge':'gate':'hall'))){
   if(!passing)hallWalk=null
   return fov
  }
  const guide=costume('emissary')
  if(!guide.emissaryStyled){
   guide.emissaryStyled=true
   for(const c of guide.head.children)c.visible=false
   emissaryRegalia(guide)
   const u=guide.sk.material.userData.garment
   if(u){u.tint.value.set(0xe6edf2);u.strength.value=.88;u.hairColor.value.set(0x161822)}
  }
  const guestId=g.story,animal=[16,18,20].includes(guestId)
  let role=g.file==='loom'?'weaver':g.file==='tax'?'coc':d.active==='tray'?'teacher':guestId===1?'van':guestId===22?'general':guestId?'case'+guestId:''
  if(g.style!=null&&!s.visitors.concat(s.queue).some(v=>v.style===g.style))role='r'+g.style
  const lady=animal?(pets[guestId]??=guestId===16?tabby(scene):companion(scene,guestId===18?'dog':'rabbit')):role?costume(role):get('witness','E',1.65,true)
  if(role.startsWith('r'))tintVisitor(lady,{guest:g.profile})
  if(inHallExit){
   const key=d.active+':'+task
   if(!hallWalk||hallWalk.key!==key)hallWalk={key,start:t}
   const el=t-hallWalk.start,u=clamp(el/4.6)
   hallMist.visible=true
   hallGlow.material.color.setHex(crossing?0x8ff8ed:0xff9864)
   hallGlow.material.opacity=(.28+.24*smooth((u-.55)/.35))*(1-.35*smooth((u-.88)/.12))
   hallWisps.forEach((w,i)=>{w.position.y=.4+((i*.27+t*.35)%2.1);w.material.opacity=(.22+.25*sin(t*2+i))*(1-smooth((u-.92)/.08))})
   if(u<.99){
    const startX=crossing?-3.31:1.65,startZ=crossing?2.24:-1.2
    const turn=smooth(u/.26),stride=clamp((u-.26)/.74)
    const gx=u<.26?mix(startX,0,turn):0,gz=u<.26?mix(startZ,2.24,turn):mix(2.24,8.65,stride)
    const yaw=u<.26?Math.atan2(-startX,2.24-startZ):0
    if(animal){
     lady.root.visible=true;lady.root.position.set(gx,.014,gz);lady.root.rotation.y=yaw;lady.pose(t,'walk')
    }else{
     actor(lady,gx,gz,yaw,t,{speed:1.42,phase:el*1.32,down:.15})
    }
    if(!crossing){
     actor(guide,gx+.48,gz-.35,yaw,t,{speed:1.42,phase:el*1.32+.3})
    }
   }
   return fov
  }
  if(animal&&passing&&time<7.08)lady.root.visible=true
  if(task==='read'){
   actor(guide,2.22,-2.39,0,t,{down:.32,sew:.48})
  }
  if(['consent','brew','bowl'].includes(task)){
   const reach=drinking?smooth((l-.68)/.69)*(1-smooth((l-3.42)/.68)):0
   const drink=drinking?smooth((l-1.32)/.76)*(1-smooth((l-2.82)/.57)):0
   if(animal){
    lady.root.visible=true;lady.root.position.set(-3.31,.817,2.63-.086*drink);lady.root.rotation.y=.08;lady.pose(t,drink>.1?'sniff':'alert')
   }
   const guest=animal?lady:actor(lady,-3.31,2.24,0,t,{talk:+(menu?.who==='rest'),carry:reach,drink,down:.31-.22*drink})
   if(drinking){
    const anchor=V(-3.31,.787,2.744)
    const p=dishPoint(hero).lerp(anchor,smooth((l-.594)/.294)).lerp(animal?V(-3.31,.83,2.91):dishPoint(guest),smooth((l-.995)/.364))
    sip.visible=true;sip.position.copy(p);sip.userData.broth.color.set(l>2.68?0x42314b:0x8ff8ed)
    carry.visible=false
    memory.visible=l>1.5&&l<3.94;memory.position.copy(p);memory.position.y+=.141+.34*(l-1.5);memory.rotation.y=t*2.1;memory.scale.setScalar(1.83*smooth((3.94-l)/1.34))
    target.set(-3.31,1.162,2.975);pos.set(-1.28,1.535,3.46);fov=small?80:39
   }
  }
  if(passing){
   const z=5.698+9.716*progress
   let xx=center+(crossing?-.283:.12)
   if(time<7.08){
    if(animal){lady.root.position.set(xx,.014,z);lady.root.rotation.y=d.walking?0:PI;lady.pose(t,d.walking?'walk':'alert')}
    else actor(lady,xx,z,d.walking?0:PI,t,{speed:d.walking?1.37:0,phase:progress*8.11,look:d.walking?0:.32})
    if(!crossing)actor(guide,center-.522,z+.105,d.walking?0:PI,t,{speed:d.walking?1.37:0,phase:progress*8.11+.32})
    if(z>9.6)for(const who of crossing?[lady]:[lady,guide])who.root.position.y=.137*sin(PI*clamp((z-9.6)/6))
   }
   if(d.walking){
    const aim=Math.min(z,14.99)
    pos.set(center-.694,1.628+.41*progress,aim-(small?4.38:3.43))
    target.set(center,animal?.58:1.268,aim+.56);fov=small?63:41
   }
  }
  return fov
 }
}
