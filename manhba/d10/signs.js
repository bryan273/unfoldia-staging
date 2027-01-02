import {T,V,group,lit,flat,box,lathe,mesh,batch,line,ball,PI,TAU,sin,cos,clamp,smooth} from './form.js'
import {rice,ink,timber,slate,stone,gold,bronze,silk,lacquer,red,jade,paper,vermillion,post,table,stool,bowl} from './inn.js'
import {zones} from './property.js'
import {sign} from './inn.js'
import {bell,tabby} from './tabby.js'
import {companion} from './friends.js'
import {whenDue} from './tokens.js'

export function signs(scene){
 const well=group(scene,-7.11,0,1.73)
 const blue=lit(0x336686,{specular:0xe4ffff,shininess:100})
 for(let i=0;i<2;i++)for(let j=0;j<12;j++){
  const a=(j+.5*i)*PI/6
  box(well,(j+i)%3?stone:slate,.38*sin(a),.10+.199*i,.38*cos(a),.205,.19,.133).rotation.y=a
 }
 post(well,blue,0,.29,0,.329,.011)
 const planks=[0,1].map(layer=>{
  const g=group(well,0,.431+layer*.067,0)
  for(let j=-2;j<=2;j++){
   const w=.951-j*j*.053
   box(g,layer?timber:lacquer,0,0,j*.163,w,.06,.158)
   for(let k of [-1,1])post(g,gold,k*(w/2-.05),.032,j*.163,.012,.008)
  }
  g.rotation.y=layer*PI/2
  batch(g);return g
 })
 const wedge=group(well)
 box(wedge,red,0,.572,0,.707,.083,.133)
 for(let j of [-1,1])box(wedge,gold,.284*j,.542,0,.039,.117,.157)
 batch(wedge);batch(well)
 const crater=group(scene,-7.11,.019,2.77)
 ball(crater,lit(0x473d4d),0,0,0,.52,.021,.43)
 for(let i=0;i<17;i++)ball(crater,i%2?bronze:stone,.46*cos(i*TAU/17),.03,.375*sin(i*TAU/17),.111,.084,.088)
 batch(crater)
 const paving=group(scene,-7.11,.026,2.77)
 for(let i of [-1,0,1])box(paving,slate,0,.001,.246*i,.873,.032,.231).rotation.y=.079*i
 batch(paving)
 const chimes=[[1.8,9.72],[-5.45,2.4]].map(([x,z],i)=>{
  const o=group(scene,x,0,z)
  if(!i)post(o,red,0,1.059,0,.051,2.116)
  box(o,timber,0,2.04,0,.637,.055,.058)
  const hang=group(o,-.215,2.04,0)
  post(hang,bronze,0,-.175,0,.009,.356)
  bell(hang,0,-.465,0,4.45)
  box(hang,i?jade:paper,0,-.682,0,.082,.271,.011)
  for(let j=0;j<=i;j++)box(hang,red,0,-.625-.062*j,.008,.061,.021,.009)
  batch(hang);batch(o)
  return {o,hang}
 })
 const knot=group(scene,-5.45,1.064,2.629),string=lit(0xff3b34,{emissive:0x751a24})
 for(let a of [-1,1]){
  line(knot,string,[[0,0,0],[a*.16,.142,0],[a*.26,.03,0],[a*.186,-.048,.02],[0,.01,.015],[a*.129,-.12,.035],[a*.083,-.29,0]],.014,30)
  post(knot,gold,.083*a,-.31,0,.026,.056)
  for(let j=-2;j<=2;j++)post(knot,string,.083*a+j*.011,-.405,0,.006,.141)
 }
 ball(knot,jade,0,0,.046,.051);batch(knot)
 const two=group(scene,-1.48,0,2.369)
 table(two,0,0,1.32)
 for(let k of [-1,1]){
  box(two,k===1?silk:lacquer,k*.334,.822,0,.55,.017,.464)
  stool(two,k*.386,-.879,.41)
 }
 const sweet=bowl(two);sweet.position.set(-.336,.834,-.01);sweet.userData.broth.color.setHex(0xf5a376)
 const melon=group(two,.319,.836,0)
 lathe(melon,rice,[[0,.097],[.011,.133],[.037,.173],[.042,.168],[.023,.116],[.018,.001]])
 for(let j=0;j<29;j++){
  const a=j*2.4,r=.024*Math.sqrt(j)
  ball(melon,ink,r*cos(a),.057-.021*j/29,r*sin(a),.008,.005,.02).rotation.y=a
 }
 batch(melon);batch(two)
 const pet=companion(scene,'rabbit');pet.root.scale.multiplyScalar(.827)
 // Only open the keepsake drawer while inspecting it, clear of the wardrobe front.
 const boxLid=group(scene,-1.755,.849,-8.793)
 box(boxLid,timber,0,-.068,-.023,.57,.077,.482)
 box(boxLid,lacquer,0,-.014,0,.506,.087,.389)
 box(boxLid,silk,0,.031,0,.455,.012,.337)
 for(const i of [-1,1]){
  box(boxLid,gold,.239*i,.033,0,.014,.025,.391)
  box(boxLid,gold,0,.033,.179*i,.464,.025,.009)
  box(boxLid,bronze,i*.171,-.025,.198,.021,.081,.011)
 }
 box(boxLid,gold,0,-.013,.204,.068,.056,.014)
 ball(boxLid,ink,0,-.008,.218,.008)
 const lid=group(boxLid,0,.028,-.191)
 lid.rotation.x=-.106
 box(lid,lacquer,0,.172,0,.504,.339,.022)
 box(lid,gold,0,.169,.016,.446,.289,.009)
 box(lid,paper,0,.169,.023,.429,.271,.008)
 for(const side of [-1,1]){
  // Two miniature clogs and woven straps.
  const sole=group(boxLid,-.095+.052*side,.052,.018+side*.018)
  sole.rotation.y=-side*.133
  for(const z of [-1,1])box(sole,timber,0,-.007,z*.052,.075,.019,.017)
  box(sole,bronze,0,.009,0,.079,.012,.176)
  box(sole,timber,0,.017,0,.08,.008,.171)
  for(let i of [-1,1])line(sole,vermillion,[[0,.032,-.057],[i*.022,.056,-.021],[i*.031,.022,.014]],.006)
  batch(sole)
 }
 const pad=(o,a,b,r)=>{
  ball(o,ink,a,.004,b,.024*r,.006,.028*r)
  for(let j=-1;j<=1;j++)ball(o,bronze,a+.018*j*r,.004,b-(.039-.009*Math.abs(j))*r,.008*r,.006,.012*r)
 }
 const steps=group(boxLid,.104,.049,.015)
 steps.rotation.y=.273
 pad(steps,-.031,.061,.78);pad(steps,.023,-.024,.66);pad(steps,-.033,-.09,.49);batch(steps)
 const wash=group(lid,0,.158,.031)
 wash.rotation.x=PI*.5
 pad(wash,.029,.012,1.648);pad(wash,-.096,-.041,.807)
 for(let j=0;j<13;j++)ball(wash,vermillion,.113+.04*cos(j*1.713),.006,.049+.024*sin(j*1.33),.008,.002,.006)
 batch(wash);batch(lid);batch(boxLid)
 const plates=[sign(scene,'Hỏi lối',0,0,0,.445,.219),sign(scene,'Tự chọn bàn',0,0,0,.458,.197)]
 const kitten=tabby(scene)
 kitten.root.scale.multiplyScalar(.76)
 const set=group(scene),pot=group(set)
 lathe(pot,jade,[[0,.061],[.052,.109],[.12,.096],[.15,.065]])
 post(pot,gold,0,.147,0,.077,.007)
 ball(pot,red,0,.164,0,.021)
 line(pot,jade,[[.073,.044,0],[.142,.087,0],[.183,.153,0]],.019,16)
 line(pot,bronze,[[-.075,.123,0],[-.157,.117,0],[-.162,.058,0],[-.077,.04,0]],.012,16)
 for(let k of [-1,1]){
  post(set,rice,k*.254,.034,.139,.055,.067)
  post(set,bronze,k*.254,.069,.139,.043,.003)
 }
 batch(pot);batch(set)
 const chair=group(scene)
 post(chair,timber,0,.226,0,.164,.452);post(chair,silk,0,.468,0,.197,.051)
 batch(chair)
 const waypoint=['market','desk','guide'].map((k,j)=>{
  const [x,z]=[[7.084,-.486],[5.364,3.765],[.53,8.72]][j]
  const pin=group(scene,x,.284,z)
  const fish=group(pin),wick=group(pin)
  ball(fish,vermillion,0,0,0,.147,.094,.066)
  for(const i of [-1,1])ball(fish,gold,.141,i*.051,0,.084,.032,.016).rotation.z=i*.71
  ball(fish,ink,-.089,.014,.056,.019)
  ball(wick,paper,0,0,0,.082,.121,.082)
  for(const i of [-1,1])post(wick,red,0,.099*i,0,.072,.022)
  post(wick,gold,0,-.147,0,.011,.114)
  batch(fish);batch(wick)
  return {k,pin,fish,wick}
 })
 const trail=group(scene)
 for(let j=0;j<18;j++){
  const u=j/17,x=6.224+.562*u+.14*sin(u*PI),z=3.46-3.49*u
  const step=ball(trail,j%4?vermillion:gold,x,.044,z,.053,.014,.086);step.rotation.y=-.21
 }
 for(let i=0;i<6;i++)ball(trail,vermillion,5.008+.184*i,.038,3.915-.493*smooth(i/4),.081,.012,.052)
 batch(trail)
 let first=0
 return ({s,ui,t,cam,pos,target,small,hero,actor,get})=>{
  const b=s.gifts||{},n=s.lidStep||0
  for(const {k,pin,fish,wick} of waypoint){
   const m=s.pointer?.[k]
   pin.visible=m!=null&&ui.room===(k==='market'?'herbs':'hall');fish.visible=m===0;wick.visible=m===1
   pin.position.y=.26+.061*sin(2.89*t);pin.rotation.y=.37*cos(t)
  }
  trail.visible=ui.room==='hall'&&s.pointer?.market!=null&&s.pointer?.desk!=null&&(s.story[28]?.branch===1||s.story[28]?.closedDay<s.day)
  const spot=id=>{
   const q=s.property.items.find(a=>a.keepsake===id)
   if(!q||q.zone!==ui.room)return
   const [,x,z]=zones[q.zone]
   return [x+q.x,z+q.z,q.r*PI/2]
  }
  for(let [i,o] of plates.entries()){
   const site=spot(i?29:27);o.visible=!!site
   if(!site)continue
   const [x,z,a]=site;o.position.set(x+.05*sin(a),1.202,z+.05*cos(a));o.rotation.y=a
  }
  const mat=spot(18)
  kitten.root.visible=!!mat&&!ui.menu?.build&&s.minutes<690
  if(kitten.root.visible){
   kitten.root.position.set(mat[0],.089,mat[1]);kitten.root.rotation.y=mat[2]+.64
   kitten.pose(t,'sleep')
  }
  const tea=spot(23)
  set.visible=!!tea;chair.visible=false
  if(tea){
   const [x,z,angle]=tea
   set.position.set(x,.752,z);set.rotation.y=angle
   const minute=s.minutes%60
   if(!ui.menu?.build&&minute<10&&x< -10&&z>1){
    const ease=smooth(Math.min(minute,10-minute)*.95)
    chair.visible=true;chair.position.set(x,.016,z-.796)
    const reader=get('teaGuest','C',1.76,true)
    reader.sk.material.userData.garment.tint.value.set(0x31505b)
    reader.sk.material.userData.garment.strength.value=.73
    actor(reader,x+.293*(1-ease),z-.794,-.203,t,{sit:ease,sew:.28,down:.216},false)
   }
  }
  well.visible=ui.room==='garden'&&!!b[2];planks.forEach((g,i)=>g.visible=n>i)
  wedge.visible=n===3;crater.visible=well.visible&&!wedge.visible;paving.visible=well.visible&&wedge.visible
  chimes.forEach(({o,hang},i)=>{o.visible=ui.room===(i?'hall':'quay')&&!!b[3];hang.rotation.z=sin(t*(i?2.54:3.04))*(cam===(i?'knot':'ferryBell')?.26:.048)})
  knot.visible=ui.room==='hall'&&!!s.lanternKnot;knot.rotation.z=sin(2.4*t)*.077
  two.visible=ui.room==='dining'&&!!b[9];sweet.visible=s.supperStep>0;melon.visible=s.supperStep===2
  pet.root.visible=cam==='smallGuest'
  if(pet.root.visible){
   first||=t
   const d=clamp((t-first)/7)
   pet.root.position.set(-6.842+.73*Math.abs(d*2-1),.018+.034*Math.abs(sin(d*PI*8)),2.906+.16*cos(2*PI*d))
   pet.root.rotation.y=d<.5?-1.62:1.422
   pet.pose(t,d>.36&&d<.64?'sniff':'walk')
  }else first=0
  boxLid.visible=cam==='littleBox'
  if(ui.room==='market'&&whenDue(s)&&ui.mode==='play')actor(get('carrierTham','E',1.65,true),7.594,3.144,.64,t,{talk:+(ui.menu?.who==='jobs'),look:.291})
  const views={
   well:[[-7.11,.218,2.124],[-5.786,2.139,2.781],49],
   knot:[[-5.514,.936,2.524],[-5.141,1.185,4.485],52],
   ferryBell:[[1.589,1.228,9.59],[.326,1.983,11.009],53],
   supper:[[-1.48,.64,2.366],[-.575,1.992,3.116],53],
   smallGuest:[[-6.573,.054,2.889],[-6.29,.756,4.014],47],
   littleBox:[[-1.752,.877,-8.812],[-1.493,1.471,-8.164],51]
  }
  if(cam==='fitting'){
   hero.root.rotation.y=ui.mirrorYaw||0
   const {x,z}=s.pos
   target.set(x,.47,z);pos.set(x,1.04,z+(small?3.834:3.02))
   return small?53:49
  }
  if(!views[cam])return 0
  hero.root.visible=hero.shade.visible=false
  const [focus,eye,lens]=views[cam];target.set(...focus);pos.set(...eye)
  return small?lens+22:lens
 }
}

