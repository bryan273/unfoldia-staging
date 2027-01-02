import {topping} from './vessel.js'
import {menu as kitchenMenu} from './roomMeal.js'
import {nav} from './walk.js'
import {dishPoint} from './rig.js'
import {bowl} from './inn.js'
import {T,V,box,group,mesh,ball,batch,lit,flat,canvas,lathe,line,PI,TAU,sin,cos,place,clamp,smooth} from './form.js'
import {gold,post,polished,timber,silk,bronze,sign} from './inn.js'
import {glow} from './land.js'
import {bronzePot} from './kitchen.js'
import {zones,wares,size,kind} from './property.js'
const themes=[
 [0x865938,0xecdcb2,0x764a39],[0x291b24,0x264261,0xeac089],[0x722d26,0x962f39,0xf3ca80],[0x562a28,0x266064,0xf5dc9d]
].map(([a,b,c])=>[lit(a),lit(b),lit(c)])
const warm=lit(0xffdd95,{emissive:0xee903c}),cream=lit(0xfef2cb),leaf=lit(0x5b7659),petal=lit(0xe59487)
const models=new Map(),previews=new Map()
let renderer
function build(sku,p){
 const root=group(new T.Group()),[wood,fabric,motif]=themes[p],[,w,d,,,,,,type]=wares[sku]
 const leg=(x,z,h,r=.034)=>{post(root,wood,x,h*.5,z,r,h);for(let y of [.052,h-.061])post(root,gold,x,y,z,r*1.13,.027)}
 const legs=(h,r)=>{for(let a of [-1,1])for(let b of [-1,1])leg(a*(w/2-.083),b*(d/2-.081),h,r)}
 const border=(y)=>{for(let a of [-1,1]){box(root,motif,a*(w/2-.04),y,0,.016,.009,d-.08);box(root,motif,0,y,a*(d/2-.04),w-.08,.009,.016)}}
 const bloom=(x,y,z,r=.041)=>{
  for(let i=0;i<5;i++)ball(root,motif,x+r*sin(TAU*i/5),y,z+r*cos(TAU*i/5),r*.78,.006,r*.78)
  ball(root,gold,x,y+.006,z,r*.35,.009,r*.35)
 }
 if(type==='bed'){
  legs(.52,.062)
  box(root,wood,0,.375,0,w,.251,d);box(root,gold,0,.421,0,w+.007,.025,d+.008)
  box(root,cream,.031,.558,0,w-.183,.162,d-.067)
  box(root,fabric,w*.102,.654,0,w*.668,.085,d-.044)
  for(let a of [-1,1]){
   let h=sku==='bed'?(a<0?1.143:.749):.666
   box(root,wood,a*(w*.5-.042),h-.18,0,.084,.36,d)
   box(root,gold,a*(w*.5-.042),h,0,.093,.035,d)
   box(root,fabric,.102*w,.534,a*(d/2-.022),w*.668,.306,.042)
   box(root,motif,.102*w,.429,a*(d/2-.002),w*.668,.027,.009)
   post(root,gold,-w*.5+.042,h-.162,a*(d/2-.061),.025,.391)
  }
  for(let x of [-.227*w,-.20*w,.4*w,.42*w])box(root,motif,x,.701,0,.018,.011,d-.059)
  const pillow=post(root,fabric,-w*.332,.74,0,.149,d*.772);pillow.rotation.x=PI/2
  for(let a of [-1,1])ball(root,cream,-w*.332,.74,a*d*.386,.144,.143,.013)
  for(let i=0;i<8;i++)bloom(w*.124+.326*cos(i*.786),.699,.322*sin(i*.786),.038)
  if(sku==='bed'){
   for(let i=0;i<9;i++){
    let z=(i-4)*d*.092
    box(root,wood,-w*.5+.04,1.141,z,.084,.32*cos(i*.28-1.12),d*.096)
   }
   for(let i=-2;i<=2;i++)ball(root,gold,-w/2+.094,1.081,i*.198,.012,.041,.041)
  }
 }else if(type==='lamp'){
  const tall=sku==='reed',h=tall?1.27:.953
  post(root,wood,0,.056,0,w*.48,.11)
  post(root,gold,0,.152,0,w*.31,.09)
  post(root,motif,0,.11,0,w*.39,.022)
  post(root,wood,0,h*.42,0,.047,h*.735)
  if(tall)ball(root,warm,0,h-.184,0,.216,.324,.216)
  else box(root,warm,0,h-.183,0,.296,.493,.296)
  for(let i=0;i<(tall?8:4);i++){
   const a=(tall?i:i*2+1)*PI/4
   if(tall)line(root,wood,[[.11*sin(a),h-.479,.11*cos(a)],[.225*sin(a),h-.184,.225*cos(a)],[.105*sin(a),h+.114,.105*cos(a)]],.012)
   else post(root,wood,.215*sin(a),h-.171,.215*cos(a),.019,.55)
  }
  for(let y of [h-.45,h+.084]){if(tall)post(root,wood,0,y,0,.16,.036);else box(root,wood,0,y,0,.39,.05,.39)}
  post(root,gold,0,h+.136,0,.101,.047);ball(root,fabric,0,h+.176,0,.057)
  post(root,motif,0,h-.495,0,.025,.08)
 }else if(type==='screen'){
  for(let i=-1;i<=1;i++){
   const g=group(root,i*w*.31,0,i===0?-.112:.016)
   g.rotation.y=-i*.46
   let h=sku==='screen'?1.68:1.34,u=w*.335
   box(g,wood,0,h*.55,0,u,h,.068)
   box(g,fabric,0,h*.558,0,u-.064,h*.89,.079)
   for(let j of [-1,1])box(g,gold,j*(u*.5-.049),h*.556,.043,.01,h*.845,.01)
   if(sku==='screen'){
    for(let a of [-1,1]){
     let wing=ball(g,motif,.078*a,h*.681,.056,.128,.037,.012)
     wing.rotation.z=a*.646
    }
    ball(g,cream,0,h*.632,.059,.029,.098,.014)
    line(g,motif,[[0,h*.64,.062],[.038,h*.721,.062],[.008,h*.744,.062]],.01)
    for(let k=0;k<5;k++)ball(g,motif,.075*sin(k),.31+.091*k,.053,.054,.019,.008).rotation.z=k*.58
   }else for(let j=0;j<6;j++)for(let a of [-1,1])box(g,wood,0,.32+j*.176,.064,.246,.022,.018).rotation.z=a*.698
   for(let a of [-1,1])post(g,wood,a*(u*.5-.038),.125,0,.028,.25)
   batch(g)
  }
 }else if(type==='table'||type==='seat'){
  let h=type==='seat'?.445:.701
  if(sku==='round'||sku==='stool'){
   post(root,wood,0,.046,0,w*.38,.09);post(root,wood,0,h*.5,0,w*.132,h)
   post(root,gold,0,h-.038,0,w*.48,.064);post(root,fabric,0,h+.019,0,w*.5,.061)
   for(let i=0;i<6;i++)bloom(w*.3*sin(i*PI/3),h+.051,w*.3*cos(i*PI/3),w*.034)
  }else{
   legs(h);box(root,wood,0,h,0,w,.081,d);box(root,fabric,0,h+.056,0,w-.037,.048,d-.037);border(h+.084)
   if(sku==='chair'){
    for(let i=-2;i<=2;i++)post(root,wood,i*.109,.74,-.227,.018,.59)
    box(root,fabric,0,1.014,-.234,.582,.14,.068)
    bloom(0,1.014,-.196,.042)
   }else{
    for(let a of [-1,1])box(root,gold,a*(w*.34),h+.083,0,.018,.008,d-.08)
   }
  }
 }else if(type==='floor'){
  box(root,wood,0,.032,0,w,.039,d)
  box(root,motif,0,.048,0,w-.046,.016,d-.045)
  box(root,fabric,0,.058,0,w-.128,.012,d-.126)
  for(let a of [-1,1]){
   for(let i=-7;i<=7;i++){
    let k=i*.067
    box(root,i%2?gold:motif,k,.066,a*(d/2-.115),.039,.008,.039).rotation.y=.785
   }
   for(let j=-8;j<=8;j++)box(root,j%2?motif:gold,(w/2-.042)*a,.063,j*.045,.05,.011,.012)
  }
  for(let i=0;i<5;i++)bloom(i*.175-.35,.073,.109*sin(i*1.6))
 }else if(type==='plant'){
  lathe(root,fabric,[[0,.11],[.20,.186],[.33,.128],[.41,.071],[.475,.097]])
  post(root,gold,0,.414,0,.092,.037)
  post(root,motif,0,.22,0,.189,.024)
  for(let i=0;i<6;i++){
   let x=.18*sin(i),z=.16*cos(i),h=.66+i*.081
   line(root,wood,[[0,.417,0],[x*.84,h-.188,z],[x,h,z]],.009)
   for(let j=0;j<4;j++)ball(root,petal,x+.026*sin(j*1.57),h+.026*cos(j*1.57),z,.032,.031,.025)
  }
 }else if(type==='stove'){
  box(root,wood,0,.055,0,w*.9,.11,d*.84)
  box(root,motif,0,.12,0,w*.86,.03,d*.8)
  box(root,wood,0,.34,0,.737,.48,.63)
  box(root,warm,0,.32,.318,.42,.23,.014)
  for(let i=-2;i<=2;i++)box(root,gold,i*.078,.32,.329,.014,.22,.012)
  for(let a of [-1,1])for(let b of [-1,1])post(root,gold,a*.33,.34,b*.28,.032,.5)
  const g=group(root,0,.615,0);bronzePot(g);g.scale.setScalar(1.301)
  post(root,fabric,0,.615,0,.31,.045)
  post(root,motif,0,.645,0,.29,.02)
 }else if(type==='shelf'){
  legs(1.612)
  for(let j=0;j<4;j++){
   box(root,wood,0,.19+.427*j,0,w,.047,d)
   box(root,motif,0,.19+.427*j,d*.5-.005,w-.08,.018,.016)
   for(let i=-1;i<=1;i++){
    post(root,fabric,i*.306,.299+.427*j,0,.094,.182)
    ball(root,motif,i*.306,.39+.427*j,0,.099,.024,.099)
    post(root,gold,i*.306,.412+.427*j,0,.028,.024)
   }
  }
 }else if(type==='garden'){
  const soil=lit(0x3a2623),pod=lit(0x88b05e)
  box(root,wood,0,.12,0,w,.22,d)
  box(root,soil,0,.218,0,w-.12,.04,d-.12)
  box(root,motif,0,.232,0,w+.02,.024,d+.02)
  for(let a of [-1,1]){
   const px=a*(w*.5-.08)
   post(root,wood,px,.91,0,.042,1.52)
   for(let y of [.28,1.56])post(root,gold,px,y,0,.052,.038)
   for(let b of [-1,1])box(root,gold,px,.12,b*(d*.5-.01),.09,.23,.032)
  }
  box(root,wood,0,1.65,0,w+.04,.072,.12)
  box(root,motif,0,1.69,0,w+.08,.028,.15)
  for(let i=-2;i<=2;i++)box(root,wood,i*(w*.19),1.71,0,.055,.045,d-.04)
  for(let y of [.52,.88,1.24])box(root,wood,0,y,0,w-.15,.022,.022)
  for(let i=-3;i<=3;i++)box(root,motif,i*(w*.115),.92,0,.018,1.34,.018)
  for(let s of [-1,1]){
   line(root,leaf,[[s*.34,.23,s*.08],[s*.42,.66,-s*.06],[s*.28,1.14,s*.07],[s*.38,1.61,0],[0,1.73,-s*.06]],.016,18)
   for(let k=0;k<7;k++){
    const vx=s*(.42-.05*k),vy=.38+.19*k,vz=.08*sin(k*2.1)
    ball(root,leaf,vx,vy,vz,.095,.058,.082).rotation.z=s*.45
    if(k%2===1){
     ball(root,petal,vx-s*.04,vy+.05,vz+.04,.034,.032,.028)
     ball(root,fabric,vx+s*.03,vy-.06,vz-.03,.022,.072,.018).rotation.z=s*.2
    }else if(k>1){
     ball(root,pod,vx,vy-.08,vz+.03,.019,.068,.019)
    }
   }
  }
  for(let i=-2;i<=2;i++){
   ball(root,leaf,i*.21,1.73,.07*sin(i),.12,.064,.14)
   if(i%2===0)ball(root,petal,i*.21,1.78,.05,.036,.032,.03)
  }
 }else if(type==='roost'){
  box(root,wood,0,.042,0,w*.88,.084,d*.84)
  box(root,motif,0,.095,0,w*.74,.03,d*.68)
  for(let a of [-1,1])for(let b of [-1,1])post(root,gold,a*(w*.36),.016,b*(d*.34),.028,.032)
  post(root,wood,0,.63,0,.038,1.12)
  for(let y of [.14,.56,1.02])post(root,gold,0,y,0,.05,.036)
  line(root,wood,[[-.22,1.17,0],[-.1,1.01,0],[0,.97,0],[.1,1.01,0],[.22,1.17,0]],.016,14)
  const topBar=post(root,wood,0,1.195,0,.022,w*.92);topBar.rotation.z=PI/2
  for(let s of [-1,1]){
   post(root,gold,s*(w*.46),1.195,0,.028,.034).rotation.z=PI/2
   ball(root,motif,s*(w*.34),1.195,0,.028,.028,.028)
  }
  const lowBar=post(root,wood,.09,.82,0,.016,.24);lowBar.rotation.z=PI/2
  post(root,fabric,.19,.845,0,.048,.052)
  post(root,gold,.19,.872,0,.051,.011)
  post(root,motif,-.14,1.09,0,.008,.12)
  ball(root,gold,-.14,1.01,0,.024,.032,.024)
 }else if(type==='kite'){
  box(root,wood,0,.04,0,w*.72,.075,d*.8)
  box(root,motif,0,.085,0,w*.58,.022,d*.62)
  post(root,wood,0,.56,-.06,.028,.98)
  post(root,gold,0,.52,-.06,.036,.032)
  const k=group(root,0,.95,0);k.rotation.x=-.14
  box(k,fabric,0,0,0,.46,.46,.028).rotation.z=PI/4
  for(let s of [-1,1]){
   box(k,motif,s*.16,-.32,0,.11,.34,.022).rotation.z=s*.32
   box(k,gold,s*.12,-.56,.01,.028,.24,.014).rotation.z=s*.18
  }
  box(k,gold,0,0,.02,.022,.66,.014)
  box(k,gold,0,.06,.02,.64,.022,.014)
  ball(k,motif,0,.06,.028,.042,.042,.018)
  batch(k)
 }else{
  box(root,wood,0,.04,0,w*.88,.08,d*.84)
  for(let a of [-1,1])for(let b of [-1,1])post(root,gold,a*(w*.34),.09,b*(d*.32),.022,.028)
  post(root,wood,0,.58,0,.034,1.08)
  post(root,motif,0,.22,0,.044,.04)
  box(root,wood,0,1.22,0,w*.94,.05,.18)
  box(root,wood,0,1.04,0,w*.9,.31,.076)
  box(root,fabric,0,1.04,0,w*.82,.25,.084)
  box(root,gold,0,1.04,.042,w*.76,.014,.012)
  box(root,motif,0,1.04,.045,.13,.13,.014).rotation.z=.785
 }
 batch(root)
 return root
}
export function furniture(q){
 const k=q.sku+q.p
 if(!models.has(k))models.set(k,build(q.sku,q.p))
 return models.get(k).clone()
}
export function thumb(sku,p){
 const k=sku+p
 if(previews.has(k))return previews.get(k)
 renderer??=new T.WebGLRenderer({antialias:true,alpha:true})
 renderer.setSize(256,186)
 const sc=new T.Scene(),m=furniture({sku,p});sc.add(m)
 const box3=new T.Box3().setFromObject(m),mid=box3.getCenter(V()),radius=box3.getSize(V()).length()*.467
 let eye=new T.OrthographicCamera(-1.38*radius,1.38*radius,radius,-radius,.01,24)
 eye.position.copy(mid).add(V(3.1,3.2,5.6));eye.lookAt(mid)
 place(sc,new T.HemisphereLight(0xfff3df,0xc4bed7,1.84));place(sc,new T.DirectionalLight(0xfff2e2,2.19),3,6,4)
 renderer.render(sc,eye)
 const url=renderer.domElement.toDataURL()
 previews.set(k,url);return url
}

// The same cached object supplies the shop, the test placement and the live inn.
import {riser,gates} from './estate.js'
export function wing(scene){
 const routes=new Map(),servings=[bowl(scene),bowl(scene)]
 const landing=group(scene),apartments={},tables=group(scene)
 box(landing,polished,-7.27,-.12,-8.2,1.84,.234,9.86)
 for(let i=0;i<2;i++){
  const zone=i?'pine':'plum',[title,x,z]=zones[zone]
  const base=apartments[zone]=group(scene,x,0,z)
  box(base,polished,0,-.122,0,5.3,.24,4.69)
  const wall=group(base)
  wall.userData.occluder=true
  for(let j=-4;j<=4;j++)box(base,j%2?bronze:gold,0,.013,j*.47,5.22,.008,.012)
  sign(wall,title,0,2.588,-3.745,2.34,.563)
  for(let j of [-1,1]){
   const curtain=i?lit(0x2b5963):lit(0x8a364c)
   for(let n=0;n<10;n++){
    const drape=box(wall,curtain,j*(2.68+.105*n),1.81,-3.65+.064*(n%2),.111,3.59-.02*n,.086)
    drape.rotation.z=j*.04
   }
   box(wall,gold,j*3.11,.958,-3.49,1.14,.047,.044)
   post(wall,timber,j*2.45,1.9,-3.69,.074,3.8)
  }
  batch(wall);batch(base)
 }
 batch(landing)
 const grid=new T.GridHelper(5,20,0xf3cc77,0xf7d9a3);scene.add(grid)
 const overlay=group(scene),stripe=flat(0xbaffdf,{transparent:true,opacity:.36,depthWrite:false})
 const patch=box(overlay,stripe,0,.061,0,1,.015,1)
 const work=group(scene)
 let hash='',selection,prev
 const light=place(scene,new T.PointLight(0xffb554,0,4))
 const finch=group(scene),wings=[]
 ball(finch,timber,0,.062,0,.059,.069,.101)
 ball(finch,cream,0,.103,.07,.053,.053,.053)
 for(let k of [-1,1]){
  ball(finch,timber,.041*k,.116,.095,.007)
  const flap=group(finch,.045*k,.081,0);wings.push(flap)
  ball(flap,bronze,.038*k,0,0,.051,.018,.093)
 }
 ball(finch,gold,0,.1,.125,.016,.014,.033)
 ball(finch,bronze,0,.087,-.114,.031,.019,.088).rotation.x=.27
 const cart=group(scene)
 box(cart,timber,11.58,.34,.689,1.38,.67,.664);box(cart,bronze,11.58,.698,.689,1.52,.07,.738)
 sign(cart,'Xưởng mộc',11.58,.44,1.047,1.27,.343)
 for(let j=0;j<4;j++)box(cart,j%2?timber:gold,11.58,.797+j*.089,.65,1.02,.078,.208)
 batch(cart)
 return ({s,ui,t,pos,target,actor,get,small,hero,carry})=>{
  ui.atDoor={};ui.lodgers=[]
  const roomId=ui.room
  landing.visible=false;cart.visible=roomId==='wood'
  apartments.plum.visible=roomId==='plum'
  let giveShot=0
  const v=ui.menu?.build,q=v?.q,p=s.property
  const perch=kind(s,'garden','roost'),cycle=t%22
  finch.visible=roomId==='garden'&&!!perch&&s.minutes<660&&cycle<16&&!v
  if(finch.visible){
   const [,px,pz]=zones.garden
   const fly=smooth(Math.abs(cycle-8)/2-3)
   finch.position.set(px+perch.x+fly*(cycle>8?3:-3),1.229+2.31*fly+.009*sin(t*4),pz+perch.z+fly)
   finch.rotation.y=.53+.36*sin(t*2)
   wings.forEach((wing,k)=>wing.rotation.z=(k?1:-1)*(.47+1.179*fly*cos(t*36)))
  }
  const version=[roomId,p.ticket,p.deliveries.length,p.items.length,JSON.stringify(q),s.rooms[1].open,JSON.stringify(p.items)].join('|')
  apartments.pine.visible=roomId==='pine'
  if(version!==hash){
   tables.clear();work.clear();hash=version
   for(let a of p.items){
    if(a.zone!==roomId)continue
    if(q&&(q.id===a.id||a.zone===q.zone&&wares[q.sku][8]==='bed'&&wares[a.sku][8]==='bed'))continue
    const o=furniture(a),[,x,z]=zones[a.zone]
    tables.add(o);o.rotation.y=a.r*PI/2;o.position.set(x+a.x,0,z+a.z)
    if(wares[a.sku][8]==='lamp')glow(o,0,.697,0,1.71,0xffab58,.55)
   }
   for(const a of p.orders){
    if(a.zone!==roomId)continue
    const [,x,z]=zones[a.zone],room=a.sku==='room'
    const [w,d]=room?[3,1.9]:size(a)
    box(work,silk,x+(a.x||0),.364,z+(a.z||0),w,.728,d)
    box(work,bronze,x+(a.x||0),.739,z+(a.z||0),.058,.035,d+.06)
    sign(work,'Đang làm',x+(a.x||0),.494,z+(a.z||0)+d*.5+.028,.795,.209)
   }
   if(q){
    selection=furniture(q);tables.add(selection);selection.rotation.y=q.r*PI/2
    selection.position.set(zones[q.zone][1]+q.x,0,zones[q.zone][2]+q.z)
   }
  }
  const lamps=p.items.filter(a=>a.zone===roomId&&wares[a.sku][8]==='lamp'&&a.id!==q?.id)
  const distance=a=>Math.hypot(s.pos.x-zones[a.zone][1]-a.x,s.pos.z-zones[a.zone][2]-a.z)-(a.zone===v?.zone?36:0)
  let lum=q&&wares[q.sku][8]==='lamp'?q:lamps.sort((a,b)=>distance(a)-distance(b))[0]
  light.intensity=lum?3.78+.18*sin(t*3):0
  if(lum)light.position.set(zones[lum.zone][1]+lum.x,.813,zones[lum.zone][2]+lum.z+.341)
  for(let o of servings)o.visible=false
  for(let [i,r] of s.rooms.entries()){
   if(!r.tenant)continue
   const room=zones[r.zone],a=r.tenant,bed=kind(s,r.zone,'bed')
   const dest=[room[1]+bed.x+size(bed)[0]*.5+.265,room[2]+bed.z]
   const key=[a.ticket,...dest].join('/')
   if(!routes.has(key)){
    const start={x:4.04,z:4.02}
    const path=nav({...s,zoneId:'hall',pos:start},r.zone,dest)
    let floor='hall'
    const track=[[start.x,start.z,0,floor]]
    for(const [x,z,door] of path){
     if(door){
      const gate=gates[door],back=gates['door_'+gate.to+'_'+gate.from]
      floor=gate.to
      track.push([...back.spot,track.at(-1)[2],floor]);continue
     }
     const [px,pz,stamp]=track.at(-1)
     const distance=Math.hypot(x-px,z-pz)
     if(distance>.002)track.push([x,z,stamp+distance,floor])
    }
    if(routes.size>4)routes.clear()
    routes.set(key,track)
   }
   const path=routes.get(key),dist=path.at(-1)[2],elapsed=(s.clock-a.since)*1.87
   const length=clamp(elapsed,0,dist),there=length>=dist
   let x=dest[0],z=dest[1],angle=-1.54,area=r.zone
   if(!there){
    const n=path.findIndex(v=>v[2]>length)
    const [x1,z1,l1]=path[n-1],[x2,z2,l2]=path[n];area=path[n][3]
    x=x1+(x2-x1)*(length-l1)/(l2-l1);z=z1+(z2-z1)*(length-l1)/(l2-l1)
    const [ex,ez]=path[n]
    angle=Math.atan2(ex-x1,ez-z1)
   }
   // Walk along the reserved east aisle to meet the assistant at the door.
   const summoned=s.carry?.room===r.zone&&s.service?.ticket===a.ticket
   const handover=summoned&&ui.fx==='roomGive',l=ui.fxTime
   const age=s.clock-(a.servedAtDoor??-1e6)
   const x0=-7.57,z0=room[2]+.19
   const dx=x0-dest[0],dz=z0-dest[1],len=dx+Math.abs(dz)
   const moveOut=1.75*Math.max(0,s.clock-Math.max(s.service?.ready??0,a.since+dist/1.87))
   const travel=summoned?Math.min(len,moveOut):Math.max(0,len-1.75*Math.max(0,age-.85))
   const walking=there&&travel>0&&travel<len
   if(there&&(travel>0||summoned)){
    x=dest[0]+Math.min(dx,travel)
    z=dest[1]+Math.sign(dz)*Math.max(0,travel-dx)
    angle=travel>=len?0:Math.atan2(+(travel<dx),travel>=dx?Math.sign(dz):0)+(summoned?0:PI)
   }
   ui.atDoor[r.zone]=there&&summoned&&travel>=len
   ui.lodgers.push({room:r.zone,area,there,x,z,dist,ticket:a.ticket})
   if(area!==roomId)continue
   let sip=there&&a.lastMeal!=null?Math.min(s.clock-a.lastMeal,(elapsed-dist)/1.87):100
   const reach=handover?smooth((l-.38)/.62)*(1-smooth((l-3.58)/.68)):smooth(sip/.72)*(1-smooth((sip-3.3)/.7))
   const drink=handover?smooth((l-1.56)/.82)*(1-smooth((l-2.91)/.79)):smooth((sip-.79)/.81)*(1-smooth((sip-2.35)/.89))
   const body=get('lodger'+i,a.person%2?'C':'E',a.person%2?1.77:1.68,true)
   const uniform=body.sk.material.userData.garment
   uniform.tint.value.setHSL(a.person*.618%1,.4,.245);uniform.strength.value=.81
   const slope=(riser(area,z+.05*cos(angle))-riser(area,z-.05*cos(angle)))/.1
   const m=actor(body,x,z,angle,t,{phase:(length+travel)/1.2,speed:walking?1.75:there?0:1.87,down:there?.3-.19*drink:0,carry:reach,drink,roomSip:true,exchange:handover?1-smooth((l-1.16)/.42):0,slope})
   m.root.position.y+=riser(area,z);m.shade.position.y+=riser(area,z)
   let dish=servings[i]
   if(handover){
    carry.visible=false;dish.visible=true
    topping(dish,l>2.96?null:s.service.item===3?'tea':s.service.item===5?0:6)
    dish.userData.broth.color.set(l>2.96?0x513739:kitchenMenu[s.service.item].color)
    dish.position.copy(dishPoint(hero)).lerp(dishPoint(m),smooth((l-.88)/.33))
    target.set(x0,1.14,z0+.43);pos.set(x0+1.496,1.425,z0+.455)
    giveShot=small?85:57
    continue
   }
   dish.visible=reach>.26
   if(dish.visible){topping(dish,null);dish.position.copy(dishPoint(m));dish.userData.broth.color.set(a.lastDish===3?0x999cd5:0x92e6f5)}

  }
  grid.visible=overlay.visible=!!v
  if(!v)return giveShot
  const [,x,z,w,d]=zones[v.zone]
  grid.position.set(x,.026,z);grid.scale.set(w/5,1,d/5)
  patch.visible=!!q
  if(q){
   const [a,b]=size(q)
   patch.position.set(x+q.x,.093,z+q.z);patch.scale.set(a,.021,b)
   stripe.color.set(v.error?0xff5d51:0x7fffd4)
  }
  const radius=Math.max(2.25,d,w*.68)*.866
  const shift=small?0:radius*.32*innerWidth/innerHeight
  const tilt=v.view?.77:.27
  const a=v.side*PI/2
  const cx=x+shift*cos(a)+(small?.51*radius*sin(a):0),cz=z-shift*sin(a)+(small?.51*radius*cos(a):0)
  target.set(cx,.43,cz);pos.set(cx+radius*tilt*sin(a),.43+radius*(small?2.92:1.87)*(v.view?.63:1),cz+radius*tilt*cos(a))
  return small?55:47
 }
}

