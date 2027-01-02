import {T,V,C,group,mesh,ball,box,lit,flat,lathe,line,canvas,TAU,PI,cos,sin,batch} from './proform.js'
const gold=lit(0xc99956,{shininess:38,specular:0x765335}),silver=lit(0xd1bd93),ink=lit(0x211d29)
const cinnabar=lit(0x9e2924),jade=lit(0x39716c),enamel=lit(0x152939),ivory=lit(0xeedeb7)
const oxHideTex=canvas(256,256,(c,w,h)=>{
 c.fillStyle='#2a2422';c.fillRect(0,0,w,h)
 for(let i=0;i<1600;i++){
  const x=(i*73)%w,y=(i*139)%h,len=4+(i%8)
  c.fillStyle=i%3?'rgba(62,52,48,.34)':'rgba(18,14,14,.42)'
  c.fillRect(x,y,2,len)
 }
})
const oxHide=lit(0x2d2725,{map:oxHideTex,bumpMap:oxHideTex,bumpScale:.018,shininess:4,specular:0x221d1b})
const oxSnout=lit(0x3a312d,{map:oxHideTex,shininess:5,specular:0x2b2422})
const oxNose=lit(0x1f1a19,{shininess:9,specular:0x2a2322})
const oxHornMat=lit(0x282320,{shininess:14,specular:0x4b4238})
const oxEyeMat=lit(0x9a5c24,{emissive:0x452208,emissiveIntensity:.48,shininess:18})
const iron=lit(0x323640,{shininess:55,specular:0x7a8296})
function horn(g,s){
 const tube=new T.CatmullRomCurve3([V(.078*s,.118,.018),V(.185*s,.112,.036),V(.278*s,.165,.088),V(.285*s,.268,.126),V(.215*s,.345,.118)])
 const h=mesh(g,new T.TubeGeometry(tube,36,.052,14,false),oxHornMat)
 const attr=h.geometry.attributes.position
 for(let j=0;j<attr.count;j++){
  const f=Math.floor(j/15)/36
  const p=V().fromBufferAttribute(attr,j).lerp(tube.getPointAt(f),f**1.22)
  attr.setXYZ(j,p.x,p.y,p.z)
 }
 h.geometry.computeVertexNormals()
 for(let j=0;j<4;j++){
  const t=.08+j*.092
  const ring=mesh(g,new T.TorusGeometry(.052*(1-t**1.22),j?.0036:.0075,8,24),gold)
  ring.position.copy(tube.getPointAt(t))
  ring.quaternion.setFromUnitVectors(V(0,0,1),tube.getTangentAt(t))
 }
}
export function oxHead(actor){
 // Sculpted 3D buffalo/ox head cleanly enclosing C.glb's human head & face (H02 Nguu Dau)
 const g=group(actor.head,0,48,0)
 g.scale.setScalar(1000)
 // Tapered dark armor neck collar + rear mane/cape shroud hiding human hair completely
 lathe(g,enamel,[[-.135,.104,.118],[-.092,.116,.132],[-.046,.122,.138]],32,8)
 // Rear dark hide mane & armored cape shroud covering C.glb's ponytail behind neck/shoulders
 for(let j=0;j<5;j++){
  const sx=(j-2)*.048,sy=-.155-Math.abs(j-2)*.018,sz=-.102-Math.abs(j-2)*.008
  const lock=ball(g,oxHide,sx,sy,sz,.052,.135,.046)
  lock.rotation.x=.22
 }
 const cape=mesh(g,new T.CylinderGeometry(.112,.178,.28,20,1,false,-PI*.82,PI*1.64),enamel,0,-.22,-.025)
 cape.rotation.y=PI
 const collarRim=mesh(g,new T.TorusGeometry(.116,.0065,8,32),gold,0,-.122,-.005)
 collarRim.rotation.x=PI/2;collarRim.scale.set(.94,1.06,1)
 lathe(g,oxHide,[[-.078,.108,.140,-.012],[-.018,.122,.156,-.010],[.055,.124,.160,-.012],[.128,.114,.148,-.016],[.195,.082,.106,-.022],[.218,.001,.001,-.025]],40,20)
 // Sculpted cheekbones & forward nasal bridge
 ball(g,oxHide,0,.028,.124,.068,.062,.072)
 // Broad snout, fleshy muzzle & strong bovine lower jaw
 ball(g,oxHide,0,-.006,.152,.072,.054,.092)
 ball(g,oxSnout,0,-.028,.208,.066,.042,.048)
 ball(g,oxNose,0,-.019,.244,.044,.024,.020)
 ball(g,oxSnout,0,-.066,.158,.052,.028,.076)
 box(g,ink,0,-.047,.202,.072,.009,.044)
 // Bronze septum nose ring
 const noseRing=mesh(g,new T.TorusGeometry(.026,.0055,8,28),gold,0,-.048,.248)
 noseRing.rotation.x=.28
 // Forehead guard crest & brow band
 line(g,gold,[[-.104,.096,.052],[-.068,.098,.122],[0,.084,.148],[.068,.098,.122],[.104,.096,.052]],.0075)
 const jewel=mesh(g,new T.OctahedronGeometry(.020),cinnabar,0,.114,.142)
 jewel.scale.y=1.4
 for(const s of [-1,1]){
  horn(g,s)
  // Sculpted zygomatic cheek ridge
  const cheek=ball(g,oxHide,s*.076,.008,.112,.038,.032,.052)
  cheek.rotation.y=s*.32
  // Flaring nostrils
  ball(g,oxSnout,s*.038,-.018,.238,.022,.020,.024)
  ball(g,ink,s*.032,-.019,.253,.011,.014,.009)
  // Heavy supraorbital brow ridge & solemn deep amber-bronze bovine eyes
  const brow=ball(g,oxHide,s*.062,.068,.138,.052,.024,.044)
  brow.rotation.z=-s*.34;brow.rotation.y=s*.36
  ball(g,ink,s*.064,.041,.142,.026,.018,.022)
  ball(g,oxEyeMat,s*.066,.041,.151,.014,.010,.011)
  // Lateral leaf-shaped bovine ears visible below the horns
  const ear=ball(g,oxHide,s*.162,.052,-.018,.072,.026,.030)
  ear.rotation.z=-s*.28;ear.rotation.y=-s*.22
  const innerEar=ball(g,oxSnout,s*.165,.046,-.003,.052,.015,.014)
  innerEar.rotation.z=-s*.28;innerEar.rotation.y=-s*.22
 }
 batch(g)
 return g
}
const crown=oxHead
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
let envoyBannerTex=null
function getEnvoyBanner(){
 if(envoyBannerTex)return envoyBannerTex
 envoyBannerTex=canvas(128,512,(c,w,h)=>{
  c.fillStyle='#f6efd9'
  c.fillRect(0,0,w,h)
  c.strokeStyle='#9e2924'
  c.lineWidth=6
  c.strokeRect(8,10,w-16,h-20)
  c.lineWidth=2
  c.strokeRect(16,18,w-32,h-36)
  c.fillStyle='#19141d'
  c.textAlign='center'
  c.textBaseline='middle'
  c.font='bold 78px STKaiti, KaiTi, Songti SC, serif'
  const chars=['一','見','發','財']
  chars.forEach((ch,i)=>c.fillText(ch,w/2,92+i*108))
 })
 envoyBannerTex.wrapS=envoyBannerTex.wrapT=T.ClampToEdgeWrapping
 return envoyBannerTex
}
export function tallHat(actor){
 // Authentic Bach Vo Thuong (Ta Tat An) tall white hat with vertical "一見發財" plaque, crimson sash & spectral hair locks
 const g=group(actor.head,0,112,2)
 g.scale.setScalar(1000)
 const whiteHat=lit(0xf1ead8,{shininess:8}),hairMat=lit(0x181720,{shininess:6})
 lathe(g,whiteHat,[[-.014,.124,.128],[.042,.118,.122],[.14,.104,.106],[.24,.090,.092],[.285,.084,.086],[.295,.001,.001]],32,16)
 lathe(g,ink,[[-.018,.127,.132],[.026,.124,.128]],28,4)
 lathe(g,cinnabar,[[.026,.122,.126],[.050,.119,.123]],28,4)
 // Vertical "一見發財" calligraphy banner along the front of the tall white hat
 const bannerMat=lit(0xffffff,{map:getEnvoyBanner(),shininess:6})
 const banner=mesh(g,new T.PlaneGeometry(.068,.212),bannerMat,0,.156,.113)
 banner.rotation.x=-.115
 // Crimson silk ribbon knot & hanging side tassels
 for(const s of [-1,1]){
  line(g,cinnabar,[[s*.104,.038,.01],[s*.124,-.045,-.015],[s*.132,-.165,-.025]],.0065)
  ball(g,cinnabar,s*.132,-.175,-.025,.011,.022,.011)
  // Long gaunt disheveled spectral hair locks tucked behind temples & neck
  line(g,hairMat,[[s*.096,-.014,-.028],[s*.104,-.11,-.042],[s*.092,-.23,-.052]],.0085,10)
  line(g,hairMat,[[s*.074,-.025,-.090],[s*.082,-.15,-.114],[s*.070,-.28,-.128]],.011,10)
 }
 batch(g)
 return g
}
export function emissaryAccessories(actor){
 // Mourning staff (khoc tang bong) & white spirit fan on right hand + iron spirit chain (xich sat) on left wrist
 const right=group(actor.arms[0].wrist),left=group(actor.arms[1].wrist)
 // Mourning staff & spirit fan in right hand (wrist local mm space, scale = .00088)
 const staffPole=lit(0xd9ccb0),fanPaper=lit(0xf5efe0),chainMat=iron
 line(right,staffPole,[[12,-280,140],[8,-20,40],[2,280,-30],[-4,560,-90]],12,12,8)
 for(const [y,z] of [[240,-20],[360,-46],[480,-72]])lathe(right,ivory,[[y,16,16,z],[y+34,17,17,z-6]],18,3)
 line(right,cinnabar,[[-2,480,-72],[24,380,-42],[30,270,-18]],4.5,8)
 // Compact white spirit fan held at the right palm
 const fan=group(right,-14,-58,24)
 fan.rotation.set(.25,.15,.35)
 for(let i=-3;i<=3;i++){
  const ang=i*.13
  const blade=box(fan,fanPaper,sin(ang)*58,-cos(ang)*58,i*.8,16,110,2.5)
  blade.rotation.z=ang
 }
 batch(right)
 // Iron spirit chain loop (xich sat) from left wrist
 for(let i=0;i<9;i++){
  const a=i/8*PI,y=-26-sin(a)*155,z=(i/8-.5)*85
  const link=mesh(left,new T.TorusGeometry(18,4.2,7,18),chainMat,0,y,z)
  link.rotation.y=i%2?0:PI/2
 }
 // Hanging underworld tally tag on chain
 box(left,ink,0,-192,42,26,54,7)
 box(left,cinnabar,0,-192,47,14,36,3)
 batch(left)
 return {
  set visible(v){right.visible=left.visible=v}
 }
}
export function emissaryRegalia(actor){
 const hat=tallHat(actor),props=emissaryAccessories(actor)
 return {
  hat,props,
  set visible(v){hat.visible=v;props.visible=v}
 }
}
function matronPin(actor){
 const g=group(actor.head,68,149,-18)
 g.scale.setScalar(1000)
 line(g,silver,[[-.055,-.012,0],[.064,.014,0]],.003)
 ball(g,jade,.068,.016,0,.017,.015,.014)
 ball(g,gold,.044,.011,0,.011,.011,.011)
 line(g,jade,[[.064,.014,0],[.073,-.046,.004]],.002)
 ball(g,ivory,.074,-.054,.004,.007,.01,.007)
 batch(g)
 return g
}
export function costume(cast){
 const guard=oxHead(cast.C),magistrate=judge(cast.C),bloom=pin(cast.A)
 const envoyActor=cast.envoy||cast.E
 const envoyRegalia=emissaryRegalia(envoyActor),poPin=cast.D?matronPin(cast.D):null
 let prev=''
 return id=>{
  if(id===prev)return
  prev=id
  guard.visible=id==='H02'
  magistrate.visible=id==='H04'
  bloom.visible=id.startsWith('A')&&id!=='A12'&&id!=='A19'
  envoyRegalia.visible=['H02','H03','H07','H09','A07'].includes(id)
  if(poPin)poPin.visible=id==='H09'||id.startsWith('A')
  const pairs=[
    [cast.C,id==='H04'?0xb34236:id==='H02'?0x2a455e:0x77768f,.9],
    [cast.A,bloom.visible?0x44858b:id==='H02'?0x806996:0xc97239,.87],
    [cast.E,cast.envoy?0x806854:['H02','H03','H09','A07'].includes(id)?0xe8eff5:0x806854,.84]
  ]
  if(cast.envoy){
   const u=cast.envoy.sk.material.userData.garment
   u.tint.value.set(0xe8eff5);u.strength.value=.88;u.hairColor.value.set(0x161822)
  }
  if(cast.D)pairs.push([cast.D,0x5f3848,.76])
  if(cast.R5)pairs.push([cast.R5,0x6e8596,.82])
  for(const [actor,color,factor] of pairs){
    const uniforms=actor.sk.material.userData.garment
    uniforms.tint.value.set(color);uniforms.strength.value=factor
   }
 }
}
