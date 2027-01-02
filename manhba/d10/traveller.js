import {dress} from './rig.js'
import {roleModel,sculpt} from './guests.js'
import {latest} from './proprogress.js'
const save=latest()
export const role=save?.classic?'classic':['red','herbal','scholar','pier'][save?.avatar||0]
const [kind,height,skin=0xd19e97,nail=0xd99b99]=role==='classic'?['B',1.75]:roleModel(role)
export const female=!['C','InkCloud','RiverMist'].includes(kind)
export const wardrobe={kind,skin,nail,female,sleeve:[0x8b1732,0x55785f,0x294561,0x784337][save?.avatar||0]}
export function traveller(scene){
 const m=dress(scene,kind,{height,hands:true,skin,nail,plum:role==='red',male:!female})
 m.kind=kind
 if(role!=='classic')sculpt(m,role)
 return m
}
