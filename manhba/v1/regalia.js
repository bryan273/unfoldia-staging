import {T,V,C,group,mesh,ball,box,lit,lathe,line,TAU,cos,sin,batch} from './form.js'
const gold=lit(0xc99956,{shininess:38,specular:0x765335}),silver=lit(0xd1bd93),ink=lit(0x211d29)
const cinnabar=lit(0x9e2924),jade=lit(0x39716c),enamel=lit(0x152939),ivory=lit(0xeedeb7)
function horn(g,s){
 const tube=new T.CatmullRomCurve3([V(.066*s,.012,0),V(.154*s,.032,0),V(.207*s,.103,-.018),V(.186*s,.207,-.062)])
 const horn=mesh(g,new T.TubeGeometry(tube,32,.044,12,false),ink)
 const attr=horn.geometry.attributes.position
 for(let j=0;j<attr.count;j++){
  const f=Math.floor(j/13)/32
  const p=V().fromBufferAttribute(attr,j).lerp(tube.getPointAt(f),f**1.38)
  attr.setXYZ(j,p.x,p.y,p.z)
 }
 horn.geometry.computeVertexNormals()
 for(let j=0;j<4;j++){
  const t=.11+j*.094
  const ring=mesh(g,new T.TorusGeometry(.044*(1-t**1.38),j?.0028:.006,7,24),gold)
  ring.position.copy(tube.getPointAt(t))
  ring.quaternion.setFromUnitVectors(V(0,0,1),tube.getTangentAt(t))
 }
}
function crown(actor){
 const g=group(actor.head,0,119,0)
 g.scale.setScalar(1000)
 lathe(g,enamel,[[-.019,.106,.105],[.021,.105,.106],[.054,.081,.098]],28,8)
 for(const s of [-1,1]){
  horn(g,s)
  line(g,gold,[[s*.1,.033,0],[s*.068,.036,.089],[0,-.017,.113]],.008)
 }
 const jewel=mesh(g,new T.OctahedronGeometry(.023),cinnabar,0,.012,.114)
 jewel.scale.y=1.5
 batch(g)
 return g
}
function judge(actor){
 const g=group(actor.head,0,132,0)
 g.scale.setScalar(1000)
 lathe(g,ink,[[-.047,.105,.112],[.018,.122,.119],[.121,.098,.116],[.133,.064,.081],[.134,.001]],36,19)
 for(const s of [-1,1]){
  box(g,ink,.19*s,.015,-.064,.26,.026,.025)
  ball(g,ink,.309*s,.015,-.064,.087,.033,.012)
  line(g,gold,[[.103*s,.005,-.051],[.08*s,-.012,.087],[0,-.014,.121]],.005)
  line(g,gold,[[.056*s,.124,.081],[.035*s,.072,.114],[.029*s,-.012,.119]],.003)
 }
 ball(g,jade,0,.013,.119,.021,.025,.007)
 batch(g)
 return g
}
function pin(actor){
 const g=group(actor.head,-84,145,22)
 g.scale.setScalar(1000)
 for(let j=0;j<5;j++){
  const a=j*TAU/5
  const o=ball(g,ivory,.021*cos(a),.021*sin(a),0,.021,.013,.014)
  o.rotation.z=a
 }
 ball(g,gold,0,0,.009,.014)
 line(g,silver,[[-.021,0,0],[-.036,-.041,.002],[-.041,-.086,.003]],.002)
 ball(g,jade,-.042,-.094,.003,.008,.014,.008)
 batch(g)
 return g
}
export function costume(cast){
 const guard=crown(cast.C),magistrate=judge(cast.C),bloom=pin(cast.A)
 let prev=''
 return id=>{
  if(id===prev)return
  prev=id
  guard.visible=id==='H02'
  magistrate.visible=id==='H04'
  bloom.visible=id.startsWith('A')&&id!=='A12'&&id!=='A19'
  for(const [actor,color,factor] of [
    [cast.C,id==='H04'?0xb34236:id==='H02'?0x335a79:0x77768f,.9],
    [cast.A,bloom.visible?0x44858b:id==='H02'?0x806996:0xc97239,.87],
    [cast.E,['H02','H03','H09','A07'].includes(id)?0xddedfb:0x806854,.81]
   ]){
    const uniforms=actor.sk.material.userData.garment
    uniforms.tint.value.set(color);uniforms.strength.value=factor
   }
 }
}
