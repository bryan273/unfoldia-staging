import {T,V,group,lit,mesh,box,line,ball,batch,sin,cos,smooth} from './form.js'
import {jade,gold,silk,bowl,paper,post,sign} from './inn.js'
import {dishPoint} from './rig.js'
import {orderedTeam} from './team.js'
import {topping} from './vessel.js'
export function messenger(scene){
 const meal=bowl(scene),frame=group(scene,-7.484,0,1.485)
 const lacquer=lit(0x693530),ivory=lit(0xffdaa4),plum=lit(0xbc4545)
 post(frame,lacquer,0,.55,0,.025,1.1)
 box(frame,lacquer,0,.9,0,.38,.29,.043)
 box(frame,ivory,0,.9,.024,.336,.246,.011)
 line(frame,plum,[[-.144,.823,.033],[0,.829,.035],[.142,.818,.033]],.006,12)
 for(const s of [-1,0,1])ball(frame,s===0?plum:jade,s*.047,.932,.034,.029,.063,.005).rotation.z=-s*.67
 batch(frame)
 return ({s,ui,t,cam,hero,actor,get,target,pos,carry,small})=>{
  const ready=orderedTeam(s),receipt=cam==='postman'
  frame.visible=ui.room==='garden'&&s.lunch?.count>=3
  meal.visible=false
  if(ui.room!=='garden'||ui.mode!=='play'||!ready&&!receipt)return 0
  const body=get('wellCourier','E',1.68,true)
  if(!body.letterSet){
   body.letterSet=true
   const dye=body.sk.material.userData.garment
   dye.tint.value.set(0x374f4d);dye.strength.value=.81
   const pack=group(body.root)
   const leather=lit(0x623425)
   box(pack,leather,-.179,.89,.102,.166,.185,.081)
   for(let j=0;j<3;j++)box(pack,paper,-.214+j*.037,.98,.107+j*.015,.061,.112,.018).rotation.z=.16-j*.14
   box(pack,gold,-.179,.906,.148,.15,.014,.006)
   ball(pack,plum,-.178,.91,.155,.023,.026,.008)
   line(pack,leather,[[-.179,.966,.112],[-.024,1.145,.151],[.14,1.347,.012],[.135,1.312,-.124]],.013)
   batch(pack)
  }
  const give=ready&&s.carry?.id===ready.id&&ui.fx==='roomGive'
  const elapsed=give?ui.fxTime:0
  const reach=smooth((elapsed-.38)/.62)*(1-smooth((elapsed-3.58)/.68))
  const sip=smooth((elapsed-1.56)/.82)*(1-smooth((elapsed-2.91)/.79))
  const m=actor(body,-6.399,1.395,0,t,{talk:+receipt,look:.13*sin(t),carry:reach,drink:sip,roomSip:true,down:.3-.19*sip,exchange:give?1-smooth((elapsed-1.16)/.42):0})
  if(!give&&!receipt)return 0
  if(give){
   carry.visible=false;meal.visible=true
   topping(meal,elapsed>2.96?null:ready.dish)
   meal.userData.broth.color.set(elapsed>2.96?0x513739:[0x5ed6c2,0xd96142,0x8c7cf0][ready.dish])
   meal.position.copy(dishPoint(hero)).lerp(dishPoint(m),smooth((elapsed-.88)/.33))
  }
  if(receipt){
   target.set(-6.399,1.24,1.395)
   pos.set(-7.794,1.618,2.156)
   return small?69:55
  }
  target.set(-6.399,1.14,1.825);pos.set(-7.985,1.44,1.82)
  return small?83:54
 }
}
