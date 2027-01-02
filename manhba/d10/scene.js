import {portraitReflection} from './reflection.js'
import {locationFor,riser,rooms,gates,doorPath} from './estate.js'
import {doorTransition} from './walk.js'
import {messenger} from './courier.js'
import {topping} from './vessel.js'
import {signs} from './signs.js'
import {clearView} from './sight.js'
import {menu as kitchenMenu} from './roomMeal.js'
import {wing} from './atelier.js'
import {tintVisitor} from './arrival.js'
import {crossings} from './mists.js'
import {createRelics,theatre} from './relics.js'
import {T,V,C,group,place,mesh,box,ball,line,lit,flat,batch,PI,TAU,cos,sin,smooth,clamp,mix} from './form.js'
import {looks,sculpt,roleModel,initialModels,originals} from './guests.js'
import {court,colors} from './court.js'
import {dress,prepare,dishPoint,retireVisitor,loadedBody} from './rig.js'
import {shadow,glow} from './land.js'
import {bowl,loadTools,loaded,gold,jade,red,timber,post,stool,table,lamp as lanternProp} from './inn.js'
import {bronzePot} from './kitchen.js'
import {storyGuest} from './files.js'
import {regulars,points} from './day.js'

export async function createView(canvas){
 const r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.09,195)
 const fog=scene.fog=new T.FogExp2(0x534863,.012)
 place(scene,new T.HemisphereLight(0xffeee6,0xc9adcb,1.45))
 const sun=place(scene,new T.DirectionalLight(0xffe0ba,1.95),4,8,4)
 place(scene,new T.DirectionalLight(0xa1caff,2.65),-5,4,-6)
 place(scene,new T.PointLight(0xffad62,9,7),0,3.2,-2)
 place(scene,new T.PointLight(0xff8b52,6,5),8,2.8,0)
 const portraitKey=place(scene,new T.DirectionalLight(0xfff5ef,.84),-1,2.2,4)
 const display=group(scene),shelf=group(display),bench=group(display)
 table(shelf,0,0,.95);shelf.scale.z=.46;shelf.position.z=.614
 stool(bench,0,0);bench.scale.set(.84,1,.72);bench.position.z=-.166
 batch(shelf);batch(bench)
 const testDish=bowl(scene)
 const reflect=portraitReflection(scene,r)
 const env=court(scene),cross=crossings(scene),decor=wing(scene)
 await Promise.all([prepare(initialModels()),loadTools()])
 const relics=createRelics(scene),sight=clearView(scene),signFrame=signs(scene)
 let memories
 const models={},clothes=[0x326956,0x435276,0x743b34]
 const get=(id,kind,height=1.75,hands=false,skin,nail)=>{
  let key=id+kind
  if(!models[key]){
   let m=models[key]=dress(scene,kind,{height,hands,skin,nail,plum:id==='guest-red'})
   m.shade=shadow(scene,0,.025,0,1.24,.73,1)
   m.kind=kind
   m.addons=group(m.root)
   m.cloak=group(m.root)
   const trim=lit(0x744635)
   box(m.cloak,trim,-.217,.85,.107,.169,.204,.076)
   box(m.cloak,gold,-.217,.896,.151,.173,.018,.014)
   ball(m.cloak,jade,-.219,.836,.164,.026,.045,.017)
   for(let side of [-1,1])line(m.cloak,gold,[[side*.08,1.06,.135],[side*.158,.986,.161],[side*.21,.916,.12]],.005)
   batch(m.cloak);m.cloak.visible=false
  }
  return models[key]
 }
 function dye(m,c,f=.84){
  const a=m.sk.material.userData.garment
  a.tint.value.set(c);a.strength.value=f
 }
 const requested=new Set(),visitors=new Map()
 function wardrobe(id){
  const a=originals[id]
  if(a&&!loadedBody(a[0])){
   if(!requested.has(id)){
    requested.add(id)
    prepare([a[0]]).catch(err=>console.warn('Trang phục dự phòng',id,err.message))
   }
   return looks[id]
  }
  return roleModel(id)
 }
 const costume=(id)=>{
  const spec=wardrobe(id),[kind,height,skin,nail]=spec
  const m=spec===originals[id]?get('guest-'+id,kind,height,true,skin,nail):get('guest-'+id,kind,height,true)
  if(!m.role)sculpt(m,id)
  if(/^Case[0-9]+$/.test(kind)){
   visitors.delete(id);visitors.set(id,m)
   if(visitors.size>3){
    for(let [old,visitor] of visitors){
     if(old===id||visitor.root.visible)continue
     retireVisitor(visitor)
     visitors.delete(old);requested.delete(old)
     delete models['guest-'+old+visitor.kind]
     break
    }
   }
  }
  return m
 }
 const heroModels=['red','herbal','scholar','pier'].map(costume)
 const guide=get('guide','C',1.83),mentor=get('mentor','D',1.79,true),tuc=costume('teacher')
 dye(guide,0x394866)
 const boatman=get('boatman','C',1.74,true)
 dye(boatman,0x273549,.86)
 {
  const straw=lit(0x9a7d4a),rim=lit(0x634926),wood=lit(0x523727)
  // Conical bamboo hat (non la) & wooden oar for nguoi lai do at Ben Vong Xuyen
  const non=group(boatman.head,0,118,-4);non.scale.setScalar(1000)
  mesh(non,new T.ConeGeometry(.245,.115,24,1,true),straw,0,.055,0)
  const hatRim=mesh(non,new T.TorusGeometry(.242,.007,6,28),rim,0,-.002,0);hatRim.rotation.x=PI/2
  batch(non)
  const oar=group(boatman.arms[0].wrist)
  line(oar,wood,[[10,-320,90],[4,60,20],[-4,460,-50],[-10,780,-100]],13,10,6)
  box(oar,straw,-10,820,-108,76,220,10)
  batch(oar)
 }
 const letterCarrier=messenger(scene)
 const meals=[bowl(scene),bowl(scene)]
 const diningMist=group(scene,12.95,0,0)
 const diningGlow=glow(diningMist,0,1.15,0,3.8,0x9ef8ed,.45)
 const diningWisps=Array.from({length:8},(_,i)=>glow(diningMist,.28*sin(i*1.9),.4+(i%4)*.45,.55*cos(i*2.1),.44,0xffe4b3,.34))
 diningMist.visible=false
 const saucer=group(scene)
 post(saucer,gold,0,0,0,.139,.011);post(saucer,red,0,.008,0,.131,.009)
 batch(saucer)
 const slideGlow=glow(saucer,0,.014,0,.622,0xf4c779,.34)
 const carry=bowl(scene),soul=glow(scene,0,0,0,.67,0xfdd687)
 // 3D golden-jade directional arrow + trailing wisp motes pointing toward active door/target
 const thread=group(scene)
 const arrowGold=lit(0xf5cf78,{emissive:0xc88a2e,emissiveIntensity:.72}),arrowJade=flat(0x84ffe4,{transparent:true,opacity:.88})
 const threadArrow=group(thread)
 const chevron=new T.ConeGeometry(.14,.34,4)
 const headMesh=mesh(threadArrow,chevron,arrowGold,0,0,.12)
 headMesh.rotation.x=PI/2;headMesh.scale.set(1.15,1,.42)
 const halo=mesh(threadArrow,new T.TorusGeometry(.21,.018,8,28),arrowJade,0,0,-.02)
 halo.rotation.x=PI/2
 const arrowGlow=glow(threadArrow,0,0,.06,.92,0xf5cf78,.72)
 const threadMotes=Array.from({length:5},(_,i)=>glow(scene,0,1,0,.36-.04*i,i%2?0x84ffe4:0xf5cf78,.75))
 // Soft semi-transparent drifting spirit mist veils (ambient underworld atmosphere, no solid cones/pawns)
 const spirits=Array.from({length:3},(_,idx)=>{
  const sg=group(scene)
  glow(sg,0,.55,0,1.45,0x8fd6cc,.16)
  glow(sg,.18*(idx%2?1:-1),1.05,.12,1.15,idx%2?0x9be0d6:0xe5d2a4,.14)
  glow(sg,-.14*(idx%2?1:-1),1.48,-.1,.72,0xa7ebe0,.12)
  sg.visible=false;return sg
 })
 const worldWisps=Array.from({length:14},(_,i)=>glow(scene,0,1,0,.52+(i%3)*.14,i%3?0x84ffe4:0xffc77b,.36))
 const spoon=group(scene);post(spoon,timber,0,.24,0,.011,.48)
 ball(spoon,gold,0,0,0,.056,.016,.06)
 const lid=group(carry),aura=group(carry)
 ball(lid,jade,0,.097,0,.108,.019,.108);post(lid,gold,0,.118,0,.016,.022)
 for(let i=0;i<11;i++)ball(aura,flat(i%2?0xf36386:0xf6ad80),.074*sin(4*i),.084+.021*i,.072*cos(4*i),.007,.012,.007)
 batch(aura);batch(lid)
 const mirror=group(scene),lamp=group(scene)
 mirror.add(loaded.Mirror);lamp.add(loaded.Lamp)
 const coverStage=group(scene)
 post(coverStage,timber,.06,.33,1.07,.31,.66)
 post(coverStage,gold,.06,.67,1.07,.34,.04)
 const coverPot=group(coverStage,.06,.69,1.07);bronzePot(coverPot);coverPot.scale.setScalar(1.25)
 post(coverPot,flat(0x7be9de,{transparent:true,opacity:.86}),0,.248,0,.205,.012)
 const coverBrothGlow=glow(coverPot,0,.38,0,1.65,0x7fffe4,.36)
 glow(coverPot,0,.06,0,1.45,0xff8a3c,.58)
 for(const [lx,lz] of [[-1.05,.92],[.96,.52]]){
  post(coverStage,timber,lx,.62,lz,.055,1.24)
  lanternProp(coverStage,lx,1.28,lz,true,.21)
 }
 place(coverStage,new T.PointLight(0x9eead8,1.15,3.5,2),.06,1.22,1.07)
 const coverWisps=Array.from({length:9},()=>glow(coverStage,.06,1,1.07,.38,0x84ffe4,.5))
 coverStage.visible=false
 let snap=true,last='',hero,approach=0,travel=0,prevRoom='',doorTrans=null
 let quality,reduced=false
 function resize(q){
  quality=q;camera.aspect=innerWidth/innerHeight
  const cap=reduced?3800000:5600000
  r.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(cap/(innerWidth*innerHeight)))*q)
  r.setSize(innerWidth,innerHeight,false);snap=true
 }
 addEventListener('resize',()=>resize(quality||1))
 const focused=V(),detailProbe=V()
 function actor(m,x,z,a,t,pose={},sitting=false){
  m.root.visible=m.shade.visible=true;m.root.position.set(x,0,z);m.root.rotation.y=a
  m.pose(t,{sit:+sitting,reduced,...pose});m.root.updateMatrixWorld(true);m.wardrobe?.();m.shade.position.set(x,.022,z)
  return m
 }
 function screen(x,y,z){
  let a=V(x,y,z).project(camera)
  if(a.z>1||a.z<0)return null
  return [(a.x*.5+.5)*innerWidth,(-a.y*.5+.5)*innerHeight]
 }
 function update(s,ui,dt){
  let {t,mode,spin,menu,speed,phase,fx,fxTime}=ui,p=s.pos,small=innerWidth/innerHeight<.84
  const nextReduced=!!ui.low
  const tourRoom={tour0:'hall',tour1:'dining',tour2:'kitchen',tour3:'garden',tour4:'quay'}[menu?.cam]
  const id=ui.room=mode==='play'?(tourRoom||menu?.build?.zone||s.zoneId||'hall'):'hall'
  const outdoor=rooms[id].floor===0
  fog.density=outdoor?id==='span'?.018:.014:.012
  fog.color.set(outdoor?0x454864:0x594059)
  const visible=k=>id===locationFor(s,k)
  if(quality!==ui.quality||reduced!==nextReduced){reduced=nextReduced;resize(ui.quality)}
  if(s.chosen===16)wardrobe('ha')
  if(s.chosen===1){wardrobe('r0');wardrobe('r2')}
  if(s.chosen===22)wardrobe('r3')
  if(menu?.set){
   memories??=theatre((sc,id)=>{
    const spec=wardrobe(id),[kind,height]=spec,custom=spec===originals[id],m=dress(sc,kind,{height,hands:true,plum:id==='red',skin:custom?spec[2]:undefined,nail:custom?spec[3]:undefined})
    m.kind=kind
    if(originals[id]&&!custom)m.superseded=()=>loadedBody(originals[id][0])
    sculpt(m,id);return m
   })
   memories.render(r,menu,t);return
  }
  for(let m of Object.values(models))m.root.visible=m.shade.visible=false
  let hands=m=>m.arms.map((arm,i)=>arm.wrist.localToWorld(V((i?-1:1)*19,-76,0)))
  for(const meal of meals)meal.visible=false
  const cover=mode==='cover',preview=mode==='create',free=mode==='play'
  hero=s.avatar===0&&s.classic?get('classic','B',1.75,true):heroModels[s.avatar]
  hero.sk.material.userData.garment.lining.value=free?s.lining||0:0
  hero.cloak.visible=!!s.cloak||(!originals[hero.role]&&(s.avatar===1||s.avatar===3))
  hero.cloak.scale.setScalar(s.cloak===2?1.16:1)
  let x=p.x,z=p.z,yaw=p.a
  let pos=V(),target=V(),fov=small?57:47,cam=menu?.cam||''
  let walk=speed,carryWeight=Number(!!s.carry||fx==="warm"),offer=0
  let who=menu?.who,seatedHeight=1.12
  const kneel=s.lesson===0?1:0
  portraitKey.visible=cover||preview
  const test=preview&&ui.testBowl
  testDish.visible=display.visible=!!test
  let sitTest=0
  const moment=(ui.t-(ui.testStart||0))%10
  const curve=(a,b)=>smooth((moment-a)/(b-a))
  if(test){
   sitTest=curve(6.05,7.25)*(1-curve(8.63,9.86))
   carryWeight=curve(.39,1.37)*(1-curve(4.92,5.89))
   offer=curve(.38,1.42)*(1-curve(1.5,2.61))+curve(3.74,4.77)*(1-curve(4.85,5.88))
  }
  if(cover){
   coverStage.visible=true
   actor(mentor,.45,0.96,-.78,t+.27,{stir:1,spin:t*1.85,down:.34,look:.18*sin(t*.55),sew:.22})
   coverBrothGlow.material.opacity=.26+.08*sin(t*2.6)
   coverWisps.forEach((w,i)=>{
    const u=(t*.38+i*.17)%1
    w.position.set(.06+.14*sin(t*1.4+i*1.7),1.02+1.4*u,1.07+.14*cos(t*1.3+i*1.9))
    w.material.opacity=.32*sin(PI*u)
   })
   if(small){pos.set(.22,1.82,6.25);target.set(.18,1.12,-2.0);fov=54}
   else{pos.set(-1.12,1.54,5.55);target.set(-1.38,2.08,-2.0);fov=44}
  }else if(preview){
   coverStage.visible=false
   x=0;z=2.75;yaw=spin
   walk=ui.walk?1.34:0
   const d=small?4.63:3.49
   pos.set(0,1.11,z+d)
   target.set(small?0:.71,small?-.015:.91,z)
   fov=small?51:35
  }else{
   coverStage.visible=false
   const demonstration=cam==='demo'||cam==='demoritual'
   const doorway=s.lesson<3
   const tourMentor=cam==='tour1'?[-1.25,-4.25]:cam==='tour2'?[-4.41,-4.78]:cam==='tour3'?[-6.2,-2.2]:cam==='tour4'?[.4,8.6]:[id==='hall'?-.94:id==='dining'?-1.41:-4.41,id==='hall'?2.38:id==='dining'?-4.66:-4.78]
   const m=actor(mentor,tourMentor[0],tourMentor[1],doorway?.19:.58,t+.27,{talk:+(who==='mentor'),stir:+demonstration,spin:t*3,tool:+(cam==='mirrorDemo'),down:demonstration?.78:.33,sew:cam?.startsWith('tour')?.36:0})
   mentor.root.visible=mentor.shade.visible=(!!tourRoom||id==='hall'&&(doorway||['tag','read','consent','bowl'].includes(s.docket.task))||id==='kitchen'&&!doorway||id==='dining'&&s.lesson>=4&&s.lesson<=9)
   if(id==='mentor'){
    const night=s.minutes>=1080
    actor(mentor,night?-.17:1.06,-2.57,night?.37:-.42,t,{talk:+(cam==='tea7'),sit:night?.63:0,sew:night?0:.44})
   }
   if(id==='quay'){
    actor(guide,1.14,9.45,.68,t,{look:.65,talk:+(who==='guide'),hold:s.lesson===1?.31:0})
    actor(boatman,-3.55,8.95,.72,t+.4,{look:.32*sin(t*.7),sew:.24,talk:+(who==='guide')})
    boatman.root.position.y=-.07+.015*sin(t*1.6);boatman.shade.visible=false
   }else{boatman.root.visible=boatman.shade.visible=false}
   if(id==='dining'&&s.lesson>=4&&(s.lesson<12||s.tutorialEnd===1)&&s.docket.active!=='tray'&&!s.docket.guests.tray?.finished&&!s.chosen){
    actor(tuc,.23,-5.01,-.17,t,{talk:+(who==='tray'),down:.63,sew:s.lesson===5?.58:0},true)
   }
   if(id==='dining'&&storyGuest(s)&&![16,18,20].includes(s.chosen)){
    let {actor:kind,tone,role}=storyGuest(s),guest=role?costume(role):get('principal',kind,1.68)
    if(!role)dye(guest,tone,.92)
    const seat=s.chosen===23&&s.story[23].privateSeat
    if(s.chosen===23&&seat!=='lan')actor(costume('man23'),seat?.09:.593,-5.038,seat?-.12:.675,t+.784,{talk:+(seat==='man'&&who==='tray'),look:seat?.05:-.616,down:.371,sew:.387},true)
    seatedHeight=.557+guest.p.head.y-(guest.p.thigh_l.y+guest.p.thigh_r.y)*.5
    if(seat!=='man')actor(guest,s.chosen===23&&!seat?-.447:.09,-5.07,s.chosen===23&&!seat?-.57:-.12,t,{talk:+(who==='tray'),look:.23*sin(1.54*t),down:.35},true)
   }
   if(s.lesson>=12){
    if(id==='herbs')actor(roleModel('shop')?costume('shop'):get('shop','E',1.67),8.16,-2.49,.14,t,{talk:+(who==='market'),sew:.42})
    if(id==='jade')actor(roleModel('smith')?costume('smith'):get('smith','A',1.71),11.37,-2.56,-.12,t,{talk:+(who==='jade')})
   }
   if(s.chosen===28&&s.story[28]?.step===3){
    if(id==='hall')actor(costume('frost'),4.351,2.133,-.303,t,{talk:+(who==='desk'),sew:.228})
    if(id==='herbs')actor(costume('coc'),7.142,-.568,.841,t,{talk:+(who==='market'),sew:.431})
   }
   if(id==='hall'&&s.story[30]?.end&&s.helper){
    const lean=s.pos.x< -6.1
    actor(costume('tin'),3.84,2.038,lean?-.78:.3,t,{down:lean?.487:.213,sew:lean?.76:.25})
   }
   if(id==='hall'&&s.story[29]?.branch===2&&s.story[29].closedDay===s.day)actor(costume('case29'),4.928,2.095,-1.16,t,{sew:.43})
   diningMist.visible=id==='dining'&&s.visitors.some(v=>v.state==='leaving')
   if(diningMist.visible){
    diningGlow.material.opacity=.28+.14*sin(t*3)
    diningWisps.forEach((w,i)=>{w.position.y=.35+((i*.23+t*.45)%1.9);w.material.opacity=.22+.18*sin(t*2.4+i)})
   }
   if(id==='dining')for(let v of [...s.visitors,...s.queue]){
    let d=s.clock-v.since,seat=v.seat??1,at=points['table'+seat],side=seat?1:-1
    const m=costume('r'+(v.style??v.guest)),moving=['arrival','leaving'].includes(v.state),q=v.state==='queue'
    tintVisitor(m,v)
    if(v.state==='leaving'){
     const leaveU=clamp(d/3.95),seatX=side*3.35,seatZ=-.89
     const stepOut=smooth(leaveU/.22),walkOut=clamp((leaveU-.22)/.78)
     const lx=leaveU<.22?seatX:mix(seatX,13.95,walkOut)
     const lz=leaveU<.22?mix(seatZ,1.25,stepOut):mix(1.25,0,smooth(walkOut/.58))
     const facing=leaveU<.22?0:Math.atan2(13.95-seatX,-1.25)
     const sitOut=1-smooth(leaveU/.16)
     actor(m,lx,lz,facing,t+v.guest*.289,{phase:leaveU*12.4,speed:leaveU<.06?0:1.65,look:.18*sin(t+v.guest),down:.15},sitOut)
     if(lx>13.15)m.shade.visible=false
     if(lx>=13.8)m.root.visible=false
     continue
    }
    const guided=v.fromQuay&&v.state==='arrival'
    let progress=moving?clamp(d/(guided?6.87:v.short&&v.state==='arrival'?2.92:3.95)):1
    const sit=q?0:smooth((progress-.867)/.133),walk=clamp(progress/.85)
    // Curve round the table at the same pace as the straight aisle.
    const from=guided?7.379:v.short&&v.state==='arrival'?1.547:3
    const radius=.53,straight=from+.89-radius,corner=radius*PI/2
    const distance=straight+corner+1.98-radius,travel=walk*distance
    const arc=clamp((travel-straight)/corner)*PI/2
    const bend=!seat&&s.gifts?.[9]
    const lane=bend?-.135:side*1.37
    const cut=clamp((1.105-(from-Math.min(travel,straight)))/1.465)
    const shift=bend?(-1.37-lane)*smooth(cut):0
    const X=q?2.42:(guided?mix(.61,lane,smooth((travel-.51)/3.41)):lane)+shift+side*(radius*(1-cos(arc))+Math.max(0,travel-straight-corner))
    const Z=q?3:from-Math.min(travel,straight)-radius*sin(arc)
    const sweep=clamp((travel-.51)/3.41)
    const tangent=(guided?(lane-.61)*6*sweep*(1-sweep)/3.41:0)+(bend?(-1.37-lane)*6*cut*(1-cut)/1.465:0)
    const angle=PI-side*(arc+PI*.5*smooth((walk-.905)/.095))-Math.atan(tangent)
    const pace=distance/((guided?6.87:v.short?2.92:3.95)*.85)
    const stride=travel+(bend?.505*smooth(cut):0)+(guided?(lane-.61)**2*.16*smooth(sweep):0)
    const footPhase=stride/(1.07+.35*clamp((pace-1.5)/1.5))
    if(!q&&who==='table'+seat)seatedHeight=.557+m.p.head.y-(m.p.thigh_l.y+m.p.thigh_r.y)*.5
    const eating=v.state==='eating'
    const reach=eating?smooth(d/.56)*(1-smooth((d-3.05)/.55)):0
    const drink=eating?smooth((d-.56)/.87)*(1-smooth((d-2.17)/.87)):0
    actor(m,X,Z,q?-.78:angle,t+v.guest*.289,
    {phase:footPhase,speed:q?0:(1-smooth((progress-.788)/.074))*pace,look:.31*sin((1+v.guest*.1)*t+v.guest),talk:+(!q&&who==='table'+seat),down:eating?.58-.55*drink:.12,drink,carry:reach,sew:v.guest%2&&!eating?.21:0},sit)
    if(eating||v.state==='payment'){
     const dish=meals[seat]
     dish.visible=true;dish.userData.broth.color.set(colors[v.dish]);topping(dish,v.dish)
     dish.position.set(X,.824,Z+.452)
     if(eating&&reach>.999){
      const dest=dishPoint(m,.824)
      dish.position.copy(dest)
     }
    }
   }
   if(fx==='give'){carryWeight=1-smooth((fxTime-.765)/.385);offer=smooth(fxTime/.76)*(1-smooth((fxTime-.947)/.532))}
   if(fx==='lift'){carryWeight=smooth(fxTime/.44);offer=1-smooth((fxTime-.44)/.59)}
   let dist=small?4.55:4.35
   target.set(x,.97,z)
   pos.set(x+sin(p.yaw)*dist,small?3.31:3.02,z+cos(p.yaw)*dist)
   if(outdoor&&!menu&&id!=='span'&&!s.docket.walking){
    const reach=small?4.41:4.32
    target.set(x,small?1.34:1.23,z)
    pos.set(x+sin(p.yaw)*reach,small?2.81:2.43,z+cos(p.yaw)*reach)
    fov=small?56:48
   }
   if(id==='market'){
    for(let n=0;n<4;n++){
     const side=n%2?1:-1,zz=n<2?9.98:-4.96
     if(Math.hypot(side*5.08-x,zz-z)>16)continue
     const vid='vendor'+n
     const vendor=roleModel(vid)?costume(vid):(()=>{const v=get(vid,['A','E','C','D'][n],1.63+n*.035);dye(v,[0x8e3d54,0x5e4278,0x38585a,0x793d3d][n],.79);return v})()
     actor(vendor,side*5.16,zz,-side*PI/2,t+n,{look:.42*sin(t*.8+n),sew:.29+.22*cos(t*1.21),down:.22})
    }
   }
   if(s.lesson===0){
    target.set(0,.47,13.33);pos.set(-1.68,1.09,11.66);fov=small?61:41
   }
   if(who&&points[who]&&!cam){
    let [a,b]=points[who];let deep=who==='tray'||who.startsWith('table')||who==='market'||who==='jade'
    target.set(a,deep?1.11:1.36,b-(deep?.74:0))
    pos.copy(target).add(V(-1.01,.26,small?2.49:2.17));fov=small?54:40
   }
   if(who==='mentor'&&!cam){
    mentor.root.visible=mentor.shade.visible=true
    const ledger=menu.layout==='register'
    const shift=ledger&&!small?Math.min(.74,innerWidth/innerHeight*.37):0
    const dx=m.root.position.x,dz=m.root.position.z
    const yaw=doorway?.48:.73
    target.set(dx+shift*cos(yaw),small?.96:ledger?1.39:1.21,dz-shift*sin(yaw))
    pos.set(dx+1.88*sin(yaw),1.57,dz+1.88*cos(yaw))
    fov=small?56:39
   }
   if(s.chosen===28&&s.story[28]?.step===3){
    if(who==='desk'){target.set(4.346,1.323,2.154);pos.set(3.86,1.617,3.967);fov=small?51:39}
    if(who==='market'){target.set(7.144,1.3,-.579);pos.set(8.694,1.56,.501);fov=small?52:39}
   }
   const watch=id==='dining'&&s.visitors.find(v=>v.state==='eating'&&Math.hypot(x-points['table'+v.seat][0],z-.05)<1.46&&!menu&&walk<.22)
   if(watch||who?.startsWith('table')||who==='tray'&&!cam){
    let seat=watch?.seat??+(who?.at(-1)||0)
    let [a,b]=points[watch?'table'+seat:who],side=seat?-1:1
    target.set(a,1.012+clamp(seatedHeight-1.12,-.18,.065),b-.89);pos.copy(target).add(V(side*.623,.33,small?1.99:1.63));fov=small?54:39
    if(s.chosen===23&&!s.story[23].privateSeat&&who==='tray'){target.set(0,1.064,-4.97);pos.set(.092,1.32,-2.809);fov=small?64:41}
    if([16,18,20].includes(s.chosen)&&who==='tray'){
     if(s.chosen===16){target.set(0,.993,-4.23);pos.set(.451,1.19,-3.361);fov=small?58:44}
     else {
      const dog=s.chosen===18
      target.set(-.041,dog?.966:.889,-4.154)
      pos.set(dog?-.869:-.536,dog?1.733:1.42,dog?-2.859:-3.233)
      fov=small?61:dog?48:44
     }
    }
   }
   if(['tray','mirrorDemo','reflect'].includes(cam)){
    target.set(0,.76,-4.1);pos.set(-.37,small?3.0:2.42,-3.54);fov=small?64:44
   }
   if(['cook','demo','demoritual','ritual','memoryPot'].includes(cam)){
    target.set(-3.7,1,-4.13)
    pos.set(-2.87,small?2.41:1.89,-3.73);fov=small?56:41
    if((cam==='ritual'||cam==='memoryPot')){target.set(-3.595,1.052,-4.092);pos.set(-3.613,1.953,-3.55);fov=small?68:39}
    if(cam==='demo'||cam==='demoritual'){target.set(-4.04,small?.85:.90,-4.47);pos.set(-2.15,1.89,-3.19);fov=small?59:46}
   }
   if(fx==='give'||fx==='lift'||fx==='warm'){
    target.set(x,1.06,z-.4);pos.set(x+1.27,1.25,z-.26);fov=small?56:38
    if(fx==='give'&&s.carry?.id){
     target.set(x,.989,z-.86);pos.set(x+1.926,1.564,z-.437);fov=small?72:45
    }
   }
  }
  if(s.docket.task==='bowl')carryWeight=1
  if(s.lesson===7&&s.recall?.ready)carryWeight=1
  if(fx==='roomGive'){
   carryWeight=1-smooth((fxTime-1.09)/.5)
   offer=.17*smooth(fxTime/.76)*(1-smooth((fxTime-1.18)/.58))
  }
  if(fx==='sip'){offer=smooth(fxTime/.69)*(1-smooth((fxTime-.86)/.63));carryWeight=1-smooth((fxTime-.732)/.417)}
  if(s.docket.walking){yaw=0;walk=s.docket.elapsed<2.41?1.38:0}
  const hob=menu?.hob
  if(hob){
   // Use the full viewport for the world and shift its optical centre to
   // the active pot. Sizing only depends on the measured, unobscured area.
   target.set(-3.7,1.074,-4.1);pos.set(-3.7,2.107,-3.667)
   fov=2*Math.atan(.203*innerHeight/(2*hob.r*pos.distanceTo(target)))*180/PI
   camera.setViewOffset(innerWidth,innerHeight,innerWidth*.5-hob.cx,innerHeight*.5-hob.cy,innerWidth,innerHeight)
   const sweep=ui.sweep
   if(sweep){
    const a=clamp((t-sweep.at)/.66)
    ui.spoonAngle=sweep.from+TAU*sweep.sign*smooth(a)
    if(a===1)ui.sweep=null
   }
  }else if(camera.view?.enabled){camera.clearViewOffset();snap=true}
  const swirl=hob?ui.spoonAngle:t*3
  const stirring=hob?!!hob.turn||!!ui.sweep:cam==='cook'&&(s.pot?.ingredient||s.service?.step>1&&s.service?.item!==3&&s.service?.step<6)||(cam==='ritual'||cam==='memoryPot')
  const garden=fx==='sow'||fx==='wet'||fx==='reap'
  const slope=free?(riser(id,z+.05*cos(yaw))-riser(id,z-.05*cos(yaw)))/.1:0
  actor(hero,x,z,yaw,t,{sit:sitTest,phase:walk&&preview?t*1.06:phase,speed:walk,carry:carryWeight,offer,exchange:fx==='roomGive'?smooth(fxTime/.75):0,stir:+!!stirring,spin:hob?PI+swirl:t*3,
   tool:+(cam==='reflect'&&!s.recall?.ready||fx==='light'),kneel:free?kneel:0,down:cover?.06:kneel||stirring?.7:.11,
   sew:garden?.95:0,talk:+(who==='you'),look:cover?.48:.16*sin(t),slope})
  // At this distance the actor at the tray sits between the two-shot lens and the sisters.
  if(cover||who==='tray'&&s.chosen===23||s.chosen===28&&['desk','market','guide'].includes(who)||tourRoom&&tourRoom!==(s.zoneId||'hall'))hero.root.visible=hero.shade.visible=false
  // Obstruction checks use this frame’s final camera.
  relics.update(s,t)
  if(free){
   const y=riser(id,z)
   if(y){
    hero.root.position.y+=y;hero.shade.position.y+=y
    hero.root.updateMatrixWorld(true);pos.y+=y;target.y+=y
   }
   if(id==='span'){
    if(!menu){pos.y-=.56;target.y+=.48}
    for(let i=0;i<3;i++){
     const rid='return'+i
     const body=roleModel(rid)?costume(rid):get(rid,['C','E','A'][i],1.67,false)
     const zz=1-((t*1.38+i*22.9)%69)
     const rSlope=(riser(id,zz-.05)-riser(id,zz+.05))/.1
     actor(body,-1.85+.26*sin(i+.1*zz),zz,PI,t,{speed:1.38,phase:t*1.24+i,slope:rSlope})
     body.root.position.y=body.shade.position.y=riser(id,zz)
    }
   }
   if(cam==='look7'){pos.set(1.62,y+1.58,z-2.56);target.set(0,y+.79,z+6);fov=54}
   if(cam==='home7'){pos.set(-1.63,1.69,-2.64);target.set(.15,1.51,-12.54);fov=43}
   if(cam==='stone7'){pos.set(2.24,1.92,3.56);target.set(.02,1.45,-.64);fov=52}
   if(cam==='still7'){pos.set(.75,4.28,1.52);target.set(0,.1,-.41);fov=49}
   if(cam==='tea7'){target.set(.64,1.11,-2.39);pos.set(-.83,1.56,.076);fov=small?61:43}
   if(cam==='mirror7'){target.set(3.86,1.12,-3.12);pos.set(2.64,1.66,-1.64);fov=44}
   if(cam==='tour0'){target.set(1.5,1.65,.2);pos.set(-3.2+sin(t*.42)*.9,2.85,7.4);fov=small?62:48}
   if(cam==='tour1'){target.set(0,1.05,-3.6);pos.set(2.8+sin(t*.42)*1.1,2.65,4.2);fov=small?62:49}
   if(cam==='tour2'){target.set(-3.4,1.15,-4.0);pos.set(1.4+sin(t*.42)*.8,2.55,1.4);fov=small?60:47}
   if(cam==='tour3'){target.set(-6.5,.9,1.2);pos.set(1.2+sin(t*.42)*1.1,3.25,7.6);fov=small?62:50}
   if(cam==='tour4'){target.set(-1.8,1.0,10.0);pos.set(3.6+sin(t*.42)*.9,2.75,4.6);fov=small?62:49}
  }
  if(free&&!menu?.build&&!s.docket.walking&&prevRoom&&prevRoom!==id&&!tourRoom){
   const tr=doorTransition(prevRoom,id,s.lastDoor)
   if(tr&&!ui.low){
    doorTrans={...tr,elapsed:0,dur:.5};ui.cut=false;snap=false
   }
  }
  prevRoom=free&&!tourRoom?id:''
  if(doorTrans){
   doorTrans.elapsed+=dt
   const k=smooth(doorTrans.elapsed/doorTrans.dur)
   const hx=mix(doorTrans.startX,doorTrans.endX,k),hz=mix(doorTrans.startZ,doorTrans.endZ,k)
   actor(hero,hx,hz,doorTrans.angle,t,{phase:ui.t*1.45,speed:1.55*(1-k*.35),carry:carryWeight,offer,down:.1,look:.06*sin(t)})
   const hy=riser(id,hz)
   if(hy){hero.root.position.y+=hy;hero.shade.position.y+=hy}
   if(doorTrans.elapsed>=doorTrans.dur)doorTrans=null
  }

  const [right,left]=hands(hero)
  const sliding=fx==='give'&&s.carry?.id>0
  saucer.visible=!!sliding
  carry.visible=!test&&(carryWeight>.34||sliding||fx==='lift')
  if(test){
   display.position.set(x,0,z);display.rotation.y=yaw;display.updateMatrixWorld(true)
   const placed=display.localToWorld(V(0,.815,.511))
   const grip=curve(1.36,1.42)*(1-curve(4.79,4.89))
   testDish.position.copy(placed).lerp(dishPoint(hero,.815),grip)
  }
  lid.visible=!!(s.lesson===7&&s.recall?.ready&&cam!=='reflect')
  aura.visible=!!(s.lesson===7&&s.recall?.ready&&cam==='reflect')
  if(aura.visible){aura.rotation.y=t*2;aura.position.y=.027+.026*sin(t*3)}
  if(carry.visible){
   carry.position.copy(dishPoint(hero))
   if(fx==='lift'&&fxTime<.44)carry.position.set(-3.447,.815,-4.2+.373)
   if(sliding){
    const seat=s.visitors.find(v=>v.id===s.carry.id).seat
    const [a,z]=points['table'+seat]
    const progress=smooth((fxTime-.819)/.645)
    const base=V(a,.824-.009*(1-progress),mix(z+.4,z-.488,progress))
    carry.position.lerp(base,smooth((fxTime-.728)/.034))
    saucer.position.set(base.x,base.y-.008,base.z)
    const k=smooth(fxTime/.354)*(1-smooth((fxTime-1.363)/.16))
    saucer.scale.setScalar(k);slideGlow.material.opacity=.32+.21*sin(10*fxTime)
   }
   const serving=s.carry?.room?(s.service.item===3?'tea':s.service.item===5?0:6):s.carry?.dish
   topping(carry,serving??null)
   carry.userData.broth.color.set(s.carry?.room?kitchenMenu[s.service.item].color:s.lesson===7&&s.recall?.ready?0xe05360:s.docket.task==='bowl'?0x92e9fe:colors[s.carry?.dish??ui.lastDish??0])
  }
  spoon.visible=cover||!!stirring||cam==='demo'||cam==='demoritual'
  if(spoon.visible){
   let hand=stirring?right:hands(mentor)[0]
   if(cover)spoon.position.set(.06+.055*cos(t*1.85),1.0,1.07+.055*sin(t*1.85))
   else spoon.position.set(-3.7+.098*cos(swirl),1.081,-4.1+.098*sin(swirl))
   let d=hand.sub(spoon.position)
   spoon.scale.y=d.length()/.356
   spoon.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())
  }
  mirror.visible=cam==='reflect'&&!s.recall?.ready||cam==='mirrorDemo'
  if(mirror.visible){mirror.position.copy(cam==='reflect'?left:hands(mentor)[1]);mirror.position.y+=.103;mirror.rotation.set(0,1.4+yaw,-.04)}
  lamp.visible=fx==='light'
  if(lamp.visible){lamp.position.copy(left);lamp.position.y-=.182}
  soul.visible=free&&id==='dining'&&s.lesson>4&&s.lesson<9
  soul.position.set(.37,1.35,-4.85);soul.scale.setScalar(.52+.18*sin(4*t))
  thread.visible=free&&!!ui.goal&&!tourRoom&&!menu
  if(thread.visible){
   const goal=locationFor(s,ui.goal)
   const door=goal&&doorPath(id,goal)?.[0]
   let [a,b]=points[door||ui.goal],dx=a-x,dz=b-z,distTo=Math.hypot(dx,dz)
   const lead=Math.min(1.45,Math.max(.55,distTo*.45))
   const ax=distTo>.05?x+dx/distTo*lead:a,az=distTo>.05?z+dz/distTo*lead:b
   const ay=riser(id,az)+.54+.08*sin(t*3.2)
   threadArrow.position.set(ax,ay,az)
   threadArrow.rotation.y=distTo>.05?Math.atan2(dx,dz):yaw
   halo.rotation.z=t*1.8
   arrowGlow.material.opacity=.55+.2*sin(t*4)
   threadMotes.forEach((m,i)=>{
    const f=((t*.52+i*.2)%1)
    m.visible=true
    m.position.set(mix(x,a,f),riser(id,mix(z,b,f))+.38+.36*sin(PI*f),mix(z,b,f))
    m.material.opacity=sin(PI*f)*.85
   })
  }else{for(const m of threadMotes)m.visible=false}
  const spiritSpots={
   front:[[-3.8,4.8],[3.8,7.4],[-3.9,-3.8]],
   quay:[[-4.4,-4.8],[4.4,-.4],[-4.4,1.6]],
   hall:[[-7.8,6.2],[7.8,6.2],[-7.8,-2.4]]
  }[id]
  spirits.forEach((sg,i)=>{
   const sp=free&&!menu?.build&&spiritSpots?.[i]
   sg.visible=!!sp
   if(sp){sg.position.set(sp[0]+.16*sin(t*.45+i*2),.04+.09*sin(t*.9+i),sp[1]+.14*cos(t*.38+i))}
  })
  worldWisps.forEach((w,i)=>{
   w.visible=free&&outdoor
   if(w.visible){
    const r=rooms[id],ang=t*.22+i*1.9
    w.position.set(r.cx+sin(ang)*Math.min(14,r.width*.44),.65+1.8*(.5+.5*sin(t*.7+i)),r.cz+cos(ang*.8)*Math.min(14,r.depth*.44))
    w.material.opacity=.22+.18*sin(t*2.1+i)
   }
  })
  fov=cross({s,ui,actor,get,costume,hero,carry,pos,target,small,menu,t})||fov
  fov=decor({s,ui,t,pos,target,actor,get,small,costume,hero,carry})||fov
  fov=signFrame({s,ui,t,cam,pos,target,small,hero,actor,get})||fov
  fov=letterCarrier({s,ui,t,cam,hero,actor,get,target,pos,carry,small})||fov
  if(menu?.build){hero.root.visible=hero.shade.visible=false;cam='build'}
  if(ui.cut){snap=true;ui.cut=false}
  let shot=id+(menu?.build?.zone||'')+mode+'-'+cam+'-'+!!s.docket.walking+'-'+(fx==='sip'||fx==='roomGive')+'-'+(who||'')+'-'+(s.lesson===0)
  let f=hob||snap||ui.low||(last!==shot&&!doorTrans&&!tourRoom)?1:1-Math.exp(-dt*(doorTrans?8.5:tourRoom?4.5:11))
  snap=false;last=shot
  camera.position.lerp(pos,f);focused.lerp(target,f);camera.fov=mix(camera.fov,fov,f)
  camera.lookAt(focused);camera.updateProjectionMatrix()
  const closeMode=cover||preview||!!who||fx==='give'||fx==='roomGive'||fx==='sip'
  for(const m of Object.values(models)){
   if(!m.root.visible)continue
   const cd=m.sk.material.userData.closeDetail
   if(!cd)continue
   const d=camera.position.distanceTo(detailProbe.set(m.root.position.x,m.root.position.y+1.25,m.root.position.z))
   cd.value=closeMode&&d<3.2?1:mix(.25,1,1-smooth((d-1.8)/2.6))
  }
  env.update(s,t,camera,cam,ui)
  sight(camera,focused,free&&!menu?.build&&!s.docket.walking)
  reflect(hero,cam,t,id)
  r.render(scene,camera)
 }
 return {update,screen,env,scene,camera,r,visitors,get hero(){return hero},carry,models}
}
