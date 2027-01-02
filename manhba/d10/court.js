import {architecture} from './wings.js'
import {menu as kitchenMenu} from './roomMeal.js'
import {T,V,C,group,place,grid,mesh,box,ball,lit,flat,lathe,line,canvas,batch,rng,clamp,mix,smooth,PI,TAU,cos,sin} from './form.js'
import {shadow,glow,sky} from './land.js'
import {distance,post,sign,lamp,column,roof,house,rail,pool,tree,stool,table,cabinet,polished,timber,red,lacquer,silk,gold,bronze,ink,bark,slate,stone,jade,rice,waterInk,moon,amber,vermillion,paper,bowl} from './inn.js'
import {porcelain,topping} from './vessel.js'
import {bronzePot,slice} from './kitchen.js'
import {points,mature,bySeat} from './day.js'
export const colors=[0xffd88e,0xd77b31,0x996442,0x7baa5a]
const teal=lit(0x29575a),indigo=lit(0x29273e),soil=lit(0x482b31),pearl=lit(0xf4d9bb)
function spray(p,x,y,z,seed){
 const rand=rng(seed),petals=[lit(0xffd0cd),lit(0xe39597),lit(0xac414e)],petal=new T.IcosahedronGeometry(.034,0)
 for(let n=0;n<8;n++){
  let a=n*2.399,b=.3+rand()*.6,h=.52+rand()*.82
  const pos=f=>[x+sin(a)*b*f*f,y+f*h,z+cos(a)*b*f]
  line(p,bronze,[pos(0),pos(.45),pos(.72),pos(1)],.009,8,4)
  for(let i=0;i<9;i++){
   let [xx,yy,zz]=pos(.5+.5*rand()),j=rand()*.13
   for(let k=0;k<5;k++){
    const o=mesh(p,petal,petals[i%3],xx+j+.03*sin(1.257*k),yy+.03*cos(1.257*k),zz)
    o.scale.z=.48;o.rotation.y=rand()*PI
   }
  }
 }
}
function vase(p,x,y,z,seed){
 const o=group(p,x,y,z);o.userData.flowers=true
 lathe(o,teal,[[0,.109],[.19,.22],[.33,.18],[.45,.079],[.5,.095]])
 for(let h of [.09,.365,.47])post(o,gold,0,h,0,h===.09?.182:h===.365?.161:.097,.016)
 spray(o,0,.42,0,seed);batch(o)
}
export function court(scene){
 const p=group(scene),rand=rng(98),atm=sky(scene),lake=group(p),water=pool(lake,false)
 distance(p,true,rand)
 const rooms={};for(let id of ['hall','kitchen','dining','quay','garden','office','market','herbs','jade'])rooms[id]=group(p)
 const {hall,kitchen,dining,quay,garden,office,market}=rooms
 const build=architecture(p)
 const rafters=group(p)
  for(let x of [8.15,11.35]){
  const p=x<9?rooms.herbs:rooms.jade
   cabinet(p,x,-3.23);table(p,x,-1.65,2.78)
  sign(p,x<9?'Dược Các':'Pháp khí',x,2.77,-2.77,2.2,.56)
  for(let i=0;i<5;i++){
   let xx=x-.96+i*.48
   if(x<9){
    post(p,bronze,xx,.854,-1.52,.17,.08)
    for(let j=0;j<9;j++)ball(p,[rice,gold,vermillion,jade,bronze][i],xx+.091*sin(j),.92+rand()*.048,-1.52+.098*cos(j),.046,.049,.073)
   }else{
    mesh(p,new T.OctahedronGeometry(.13),jade,xx,.96,-1.54).rotation.z=i*.53
    if(i%2===0)glow(p,xx,.98,-1.54,.72,0x82f0e4,.32)
   }
  }
  lamp(p,x-.96,2.21,-1.89,true,.17)
  lamp(p,x+.96,2.21,-1.89,x<9,.17)
 }
 sign(market,'Việc trong ngày',8.55,1.43,3.4,1.79,.5)
 for(let x of [7.9,9.2])post(market,timber,x,.76,3.38,.046,1.51)
 const counter=group(hall);counter.userData.occluder=true
 table(counter,4.3,3,1.64);sign(counter,'Đón khách',4.3,1.067,3,1.24,.39);batch(counter)
 for(let x of [-2.73,2.73])lamp(office,x,2,-10,true,.23)
 box(office,silk,0,2.26,-11,7,4.53,.25)
 for(let k=-6;k<=6;k++)box(office,timber,.53*k,2.32,-10.85,.062,4.66,.13)
 box(office,timber,-2,1.12,-9.4,1.69,2.24,.68)
 for(let i of [-1,1]){
  box(office,red,-2+i*.4,1.12,-9.04,.73,2.1,.04)
  ball(office,gold,-2+i*.16,1.17,-9,.051)
 }
 box(office,red,1.2,.29,-9.3,2.36,.58,1.55);box(office,silk,1.2,.63,-9.3,2.3,.15,1.48)
 ball(office,pearl,2,.75,-9.3,.27,.1,.51);box(office,teal,.97,.716,-9.3,1.32,.05,1.43)
 const tableSet=[0,1].map(i=>{
  const g=group(dining,points['table'+i][0],0,.05)
  table(g,0,0,1.99);stool(g,0,-.94)
  const runnerMat=teal.clone();runnerMat.polygonOffset=true;runnerMat.polygonOffsetFactor=-2;runnerMat.polygonOffsetUnits=-2
  const runnerGold=gold.clone();runnerGold.polygonOffset=true;runnerGold.polygonOffsetFactor=-3;runnerGold.polygonOffsetUnits=-3
  box(g,runnerMat,0,.82,0,.68,.014,.99)
  for(let a of [-1,1])box(g,runnerGold,a*.302,.83,0,.012,.007,.99)
  vase(g,i?.73:-.73,.813,-.18,31+i)
  batch(g)
  const food=bowl(g);food.position.set(0,.836,-.06)
  return {g,food}
 })
 table(dining,0,-4.2,2.53);stool(dining,.08,-5.12);stool(dining,-.82,-5.12)
 const tray=group(dining,0,.82,-4.1)
 box(tray,red,0,0,0,1.19,.034,.53)
 for(const a of [-1,1]){
  for(let i=0;i<2;i++)box(tray,a<0?bronze:vermillion,a*.27,.024,.17+i*.027,.32,.013,.013)
  box(tray,gold,a*.59,.026,0,.016,.05,.54)
 }
 batch(tray)
 let pairs=[-1,1].map(i=>{const o=bowl(tray);o.position.set(i*.27,.019,-.036);return o})
 // Water collecting between planks at the raised pier landing. Surface ripples on touch.
 const ripple=group(quay,0,.064,13.22)
 ball(ripple,lit(0x345b73,{shininess:104,specular:0xb7e9ff,polygonOffset:true,polygonOffsetFactor:-2}),0,0,0,.81,.006,.66)
 const rings=[0,1,2].map(i=>{
  const o=mesh(ripple,new T.TorusGeometry(1,.009,5,49),flat(0x8bceea,{transparent:true,opacity:.43}),0,.008,0)
  o.rotation.x=PI/2
  return o
 })
 const seal=group(hall,-5.45,0,2.4);post(seal,slate,0,.44,0,.16,.89)
 const fire=group(seal);lamp(fire,0,1.26,0,true,.26)
 post(seal,bronze,0,1.09,0,.18,.41);post(seal,gold,0,1.31,0,.22,.042)
 const foliage=[lit(0x729151),lit(0x4a8165),lit(0x93ad64)]
 const plots=[0,1].map(i=>{
  const g=group(garden,points['plot'+i][0],0,-.55)
  const dirt=box(g,soil.clone(),0,.14,0,2,.24,1.57)
  for(let s of [1,-1]){
   box(g,timber,s*1.02,.21,0,.094,.35,1.79)
   box(g,timber,0,.21,s*.828,2.12,.35,.095)
  }
  let plants=group(g,0,.262,0),blooms=group(plants),wet=group(g)
  for(let k=0;k<9;k++){
   const x=(k%3-1)*.66,z=(Math.floor(k/3)-1)*.46
   post(plants,foliage[1],x,.25,z,.014,.49)
   for(let l=0;l<6;l++)ball(plants,foliage[l%3],x+.108*sin(l*2.4),l*.072,z+.09*cos(l*2.4),.1,.038,.143).rotation.z=.63*cos(l*2.4)
   for(let l=0;l<7;l++)ball(blooms,l?pearl:gold,x+sin(l)*.077,.52,z+cos(l)*.077,.075,.094,.059).rotation.z=-.71*sin(l)
   ball(wet,flat(0x6eafba),x,.268,z,.056,.009,.12)
  }
  batch(plants);batch(blooms);batch(wet);return {g,dirt,plants,blooms,wet}
 })
 riverBank(garden)
 const stove=group(kitchen,-3.7,.817,-4.1);bronzePot(stove)
 const soupSurface=porcelain(stove)
 let broth=lit(0xb1b7bd,{shininess:69}),liquid=post(stove,broth,0,.248,0,.203,.012)
 let garnish=group(stove,0,.266,0)
 for(let i=0;i<4;i++)slice(garnish,.105*sin(i*1.71),.105*cos(i*1.71))
 const teaLeaf=group(stove,0,.256,0),congee=group(stove,0,.256,0),lid=group(stove,0,.273,0)
 const moss=lit(0x517644),bud=lit(0x92a549),cap=lit(0x94512e),stalk=lit(0xffdfa3)
 for(let j=0;j<10;j++){
  let a=j*2.399,r=.035+.0136*j
  let node=group(teaLeaf,sin(a)*r,.001,cos(a)*r);node.rotation.y=a+.73
  ball(node,j%2?moss:bud,0,0,0,.014,.004,.032)
  ball(node,stalk,.002,.004,-.005,.001,.001,.033)
 }
 for(let j=0;j<44;j++){
  const a=j*2.399,r=.020+.0036*j
  ball(congee,j%6?rice:bud,r*cos(a),.003,r*sin(a),.005,.004,.014).rotation.y=a*4
 }
 for(let k=0;k<3;k++){
  const a=k*2.094,g=group(congee,.116*sin(a),0,.116*cos(a))
  ball(g,stalk,0,0,0,.024,.015,.026)
  ball(g,cap,0,.013,0,.042,.017,.038)
  for(let j of [-1,1])ball(g,stalk,0,.029,0,.002,.0016,.019).rotation.y=j*.8
 }
 ball(lid,teal,0,0,0,.226,.052,.226);post(lid,gold,0,.056,0,.03,.018)
 for(let j=0;j<16;j++)ball(lid,gold,.183*cos(j*.3927),.03,.183*sin(j*.3927),.008,.006,.008)
 batch(teaLeaf);batch(congee);batch(lid)
 const ritual=group(stove,0,.26,0),mist=lit(0x87e1ff,{emissive:0x246aa7,shininess:67}),shine=flat(0xffe7ac)
 const flower=group(ritual)
 for(let j=0;j<7;j++){
  const a=j*TAU/7
  const petal=ball(flower,mist,.065*sin(a),.012,.065*cos(a),.034,.011,.077)
  petal.rotation.y=a;petal.rotation.x=-.19
 }
 const echo=group(ritual)
 for(let j=0;j<3;j++){
  let ring=mesh(echo,new T.TorusGeometry(.08+.047*j,.002,6,45),flat(j===1?0x95fbff:0xecc990),0,.01,0)
  ring.rotation.x=PI/2;ring.scale.y=.81
 }
 for(let j=0;j<14;j++)ball(echo,shine,.151*sin(j*1.12),.026+.029*sin(j),.151*cos(j*1.12),.004)
 batch(echo);batch(flower)
 const drops=group(stove,0,.266,0),ruby=lit(0xdc2d55,{emissive:0x8d0d25,shininess:90})
 for(let j=0;j<12;j++){
  let a=TAU*j/12
  ball(drops,j%2?shine:ruby,.122*cos(a),.013,.122*sin(a),.009,.009,.048).rotation.y=-a+.46
 }
 const bead=ball(stove,ruby,0,.31,0,.039,.052,.039)
 batch(drops)
 const steam=Array.from({length:9},()=>glow(stove,0,.28,0,.28,0xffeaca,.35))
 let ember=glow(stove,0,.035,.148,.8,0xff6028,.78)
 const warm=bowl(kitchen);warm.position.set(-3.21,.819,-3.96)
 const page=box(hall,paper,3.7,.836,-4.08,.56,.041,.392)
 box(hall,vermillion,3.7,.865,-4.08,.082,.018,.395)
 for(const g of Object.values(rooms))batch(g)
  const motes=new T.BufferGeometry,positions=[]
 for(let i=0;i<590;i++)positions.push(rand()*26-13,rand()*7,rand()*26-10)
 motes.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 let sparks=place(p,new T.Points(motes,new T.PointsMaterial({color:0xffd89b,size:.037,transparent:true,opacity:.64,depthWrite:false})))
 batch(p)
 return {p,update(s,t,camera,fx,ui){
  const id=ui?.room||s.zoneId||'hall'
  for(const [key,part] of Object.entries(rooms))part.visible=key===id
  lake.position.y=['lobby','stair','plum','pine'].includes(id)?-5.18:['office','mentor','library','sealed','rise','loft'].includes(id)?-9.15:0
  lake.position.z=id==='span'?-27:0
  build(id,camera,s,t,ui?.menu)
   rafters.visible=fx!=='build';atm(t,camera);water.value=t
  rings.forEach((o,i)=>{let f=(t*.46+i/3)%1;o.scale.setScalar(.63*f);o.material.opacity=.68*(1-f)})
  sparks.position.y=.4*sin(t*.53);sparks.rotation.y=t*.024
  tableSet.forEach(({g,food},i)=>{
   g.visible=!i||s.extraTable;let v=bySeat(s,i);food.visible=false
   if(v)food.userData.broth.color.set(colors[v.dish])
  })
  fire.visible=s.lamp
  plots.forEach(({g,dirt,plants,blooms,wet},i)=>{
   g.visible=!i||s.extraBed
   let b=s.beds[i];plants.visible=!!b;wet.visible=b?.wet!=null
   dirt.material.color.set(wet.visible?0x2e2028:0x664734)
   if(!b)return
   blooms.visible=mature(s,i)
   plants.scale.y=blooms.visible?1:wet.visible?.28+.7*clamp((s.clock-b.wet)/18):.2
  })
  tray.rotation.y=s.lesson>=6?PI:0
  pairs[0].visible=!s.chosen&&!!s.tutorialEnd;pairs[1].visible=!s.chosen&&s.tutorialEnd===1
  warm.visible=s.lesson<4||fx==='demo'
  let pot=s.pot,heat=pot?.heat||0
  broth.color.set(pot?.ingredient?colors[pot.dish]:fx==='demo'?colors[0]:0x929998)
  garnish.visible=!!pot?.ingredient||fx==='demo'
  garnish.rotation.y=(pot?.turns||0)*1.9+.15*t
  teaLeaf.visible=congee.visible=lid.visible=false
  if(s.service){
   const {step,item}=s.service
   const tea=item===3,food=kitchenMenu[item]
   heat=step>=3&&!s.carry?1:0
   broth.color.set(step>=2?food.color:step?0x8caac0:0x929998)
   teaLeaf.visible=tea&&step>=2&&!s.carry
   teaLeaf.rotation.y=.21*t+step*.4
   congee.visible=item===6&&step>=2&&!s.carry
   congee.rotation.y=step*1.23+.18*t
   lid.visible=item===6&&step===6
   garnish.visible=item===5&&step>=2&&!s.carry
   garnish.rotation.y=step*1.81+t*.16
  }
  ritual.visible=['brew','bowl'].includes(s.docket.task)
  if(ritual.visible){
   let trial=s.docket.guests[s.docket.active].mixture,show=fx==='demoritual'
   let n=show?Math.floor(t*1.13)%6:trial.stage
   heat=show?1:trial.fire
   broth.color.set(heat===2?0x974b63:[0x729abe,0x3877c7,0x51a8db,0x46339e,0x6187d5,0x93f8ed,0x9dcdd7][n])
   warm.visible=show;warm.userData.broth.color.set(0xffca66)
   garnish.visible=false;flower.visible=n>=2&&n<5;flower.rotation.y=t*.62
   flower.scale.setScalar(heat===2?.41:1);echo.visible=n>=3&&n<5||heat===2
   echo.rotation.y=t*(heat===2?3.21:.94);echo.position.y=.008*sin(5*t)
   echo.scale.y=heat===2?4:1
  }
  drops.visible=bead.visible=false
  if(s.lesson===7&&s.recall&&!s.recall.ready){
   let n=s.recall.step;heat=n===1?2:n?1:0
   broth.color.set([0x738897,0x888c96,0xf9d9bb,0xc02347,0xf25d59][n])
   bead.visible=n===3;bead.position.y=.309+.018*sin(4*t)
   drops.visible=n>=3;drops.rotation.y=-t*(n===3?.45:1.38)
  }
  const wake=soupSurface(s,t,ui?.menu?.hob?ui:null,broth.color,heat)
  if(pot?.ingredient)garnish.visible=false
  const meal=topping(stove,pot?.ingredient?pot.dish:null,true)
  if(meal)meal.rotation.y=wake+.1*t
  if(ui?.menu?.hob){
   garnish.rotation.y=congee.rotation.y=wake+.11*t
   echo.rotation.y+=wake;flower.rotation.y+=wake;drops.rotation.y+=wake
   if(ritual.visible){
    const n=s.docket.guests[s.docket.active].mixture.stage
    flower.scale.setScalar(heat===2?.27:n===4?.44:.65)
    echo.visible=n>2&&n<5
   }
  }
  ember.material.opacity=.32+heat*.17+.13*sin(12*t)
  steam.forEach((o,i)=>{let f=(t*.5+i/9)%1;o.position.set(.103*sin(i+f*3),.26+.46*f,.092*cos(i+f*2));o.material.opacity=(.22+.14*heat)*sin(f*PI)})
  p.traverse(g=>{
   if(g.userData.obstacle||g.userData.flowers){
    let pt=g.getWorldPosition(V());pt.y=camera.position.y
    const dx=camera.position.x-s.pos.x,dz=camera.position.z-s.pos.z
    const rx=pt.x-s.pos.x,rz=pt.z-s.pos.z
    let k=clamp((dx*rx+dz*rz)/(dx*dx+dz*dz+.001))
    g.visible=(k===0||Math.hypot(rx-k*dx,rz-k*dz)>(g.userData.flowers?1.18:.66))&&pt.distanceTo(camera.position)>(g.userData.flowers?2.45:1.41)
   }
  })
 }}
}

// Nở ở bờ vườn. All blades, petals and caps share vertex palettes, with a clear gap at the landing.
function riverBank(parent){
 const bank=group(parent,-8.72,.014,3.61),rand=rng(548)
 const paint=lit(0xffffff,{vertexColors:true,shininess:8})
 const chalk=lit(0xffc877,{emissive:0x70311a}),rock=lit(0x636276),moss=lit(0x365349)
 const pebble=new T.IcosahedronGeometry(1,0)
 for(let j=0;j<50;j++){
  const x=rand()*2.96-1.53,z=rand()*.8-.34
  if(z>.18&&Math.abs(x)<.48)continue
  const o=mesh(bank,pebble,j%5?moss:rock,x,.006,z)
  o.scale.set(.208+rand()*.211,.066+rand()*.042,.131+rand()*.173)
  o.rotation.y=j*2.4
 }
 const shoots=[0x648742,0x447854,0x35716a,0x608b62,0x92a657]
 for(let n=0;n<41;n++){
  const x=(n/40-.5)*2.93,z=.145*sin(n*.432)+rand()*.584-.28
  if(Math.abs(x)<.416&&z>.08)continue
  const tilt=rand()-.5,h=.302+.26*rand()+.109*cos(n*1.09)
  for(let j=0;j<9;j++){
   const a=j*2.401+n,d=.185+rand()*.21,m=.106+h*rand()*.65
   const c=C(shoots[(n+j)%shoots.length]),tip=C(0xd2dc8c)
   const w=.024+.039*rand()
   mesh(bank,grid(2,4,(u,v)=>{
    const f=2*u-1,s=.08*v+d*v*v,b=f*w*(.04+sin(PI*v)**.65)
    return [x+cos(a)*s-b*sin(a),.034+m*sin(v*2.06)+.022*(1-f*f)*sin(PI*v),z+sin(a)*s+b*cos(a),c.clone().lerp(tip,v**3*.29).multiplyScalar((.4+.62*v)*(1.18-.19*f*f))]
   }),paint)
  }
  if(n%4===1)continue
  const top=[x+.136*tilt,h,z+.063*cos(n)]
  line(bank,moss,[[x,.04,z],[x+.03*tilt,.46*h,z],top],.008,5,4)
  const warm=n%3!==0,base=C(warm?0xaf2240:0xf39169),edge=C(warm?0xff7e76:0xfff3bc)
  for(let j=0;j<10;j++){
   const a=j*TAU/5+(j<5?0:.57),d=j<5?.119:.081,l=j<5?.079:.102
   mesh(bank,grid(3,4,(u,v)=>{
    const f=2*u-1,s=v*d,b=.044*f*(.017+sin(v*PI)**.66)
    return [top[0]+s*cos(a)-b*sin(a),h+v*v*l+.023*sin(v*PI)+f*f*.011+sin(n+j)*v*.017,top[2]+s*sin(a)+b*cos(a),base.clone().lerp(edge,.087+v*.906)]
   }),paint)
  }
  const heart=mesh(bank,pebble,chalk,top[0],h+.05,top[2]);heart.scale.set(.031,.028,.031)
 }
 batch(bank)
}