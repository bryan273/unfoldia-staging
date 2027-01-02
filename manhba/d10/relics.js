import {companion} from './friends.js'
import {miniatures} from './miniatures.js'
import {T,V,C,group,place,mesh,box,ball,line,lit,flat,batch,PI,TAU,cos,sin,smooth,clamp,mix,lathe,rng} from './form.js'
import {tabby,bell} from './tabby.js'
import {shadow,glow} from './land.js'
import {bowl,gold,red,timber,post,lamp,roof,stone,slate,jade,waterInk,ink,bronze,rice,amber,paper,vermillion,sign,tree,silk,moon,rail} from './inn.js'
function trâm(p){
 const g=group(p)
 lathe(g,timber,[[-.164,.001],[-.139,.007],[-.072,.009],[.082,.012],[.12,.018],[.145,.021],[.17,.001]],30,28)
 for(let j=0;j<3;j++)post(g,bronze,0,-.08+j*.049,0,.013,.006)
 for(let y of [.084,.092,.119])post(g,gold,0,y,0,.017,.005)
 for(let j=0;j<5;j++)ball(g,jade,.014*sin(j*TAU/5),.139+.014*cos(j*TAU/5),.014,.012,.011,.005)
 ball(g,gold,0,.14,.018,.006);batch(g);return g
}
function keyring(p){
 const g=group(p)
 mesh(g,new T.TorusGeometry(.046,.01,10,40),gold,-.091,0,0)
 box(g,bronze,.038,0,0,.182,.019,.019)
 for(let i=0;i<4;i++)box(g,i===1?gold:bronze,.061+i*.022,-.017,0,.011,i===1?.024:.049,.022)
 line(g,vermillion,[[-.124,0,0],[-.144,.023,0],[-.175,.052,0]],.0042)
 batch(g);return g
}
function mat(p,x,y,z,w,h){
 const g=group(p,x,y,z)
 box(g,red,0,0,0,w,.012,h)
 for(let i of [-1,1]){
  box(g,gold,i*(w*.5-.032),.007,0,.006,.002,h-.043)
  box(g,gold,0,.007,i*(h*.5-.032),w-.04,.002,.006)
 }
 for(let j=0;j<23;j++)box(g,paper,w*(j/23-.48),-.002,h*.5+.014,.007,.005,.043)
 batch(g);return g
}
export function createRelics(scene){
 const woodshop=group(scene,2.164,0,-7.224)
 box(woodshop,timber,0,.747,0,1.37,.089,.774)
 for(let x of [-1,1])for(let z of [-1,1])post(woodshop,timber,x*.601,.371,z*.294,.039,.741)
 for(let j=0;j<4;j++)post(woodshop,bronze,.423-.144*j,.842,0,.054,.528).rotation.x=PI/2
 lamp(woodshop,-.478,1.074,-.097,true,.122);batch(woodshop)
 const question=group(scene,3.073,.012,3.566)
 post(question,timber,0,.549,0,.054,1.114)
 sign(question,'Chỗ hỏi',0,1.066,0,.873,.287);batch(question)
 const arrow=group(scene,-1.831,.028,3.672)
 for(let k=0;k<2;k++)box(arrow,gold,.184*k,0,.018,.488,.023,.057).rotation.y=k?.821:-.821
 batch(arrow)
 const label=group(scene,4.39,1.117,3.163)
 sign(label,'Ngồi đâu cũng được',0,0,0,1.291,.257);batch(label);label.userData.occluder=true
 const records=group(scene,-.524,.013,-10.225)
 for(let i of [-1,1]){post(records,timber,i*.409,.894,.11,.048,1.815);lamp(records,.41*i,1.383,.131,true,.125)}
 for(let j=0;j<7;j++)box(records,red,(j-3)*.106,.822,0,.103,1.644,.094)
 box(records,bronze,0,.86,.076,.761,.065,.057)
 batch(records)
 const dogDish=bowl(scene);dogDish.scale.setScalar(1.26);dogDish.position.set(-.454,.862,-3.892);dogDish.userData.broth.color.set(0x578a96)
 const dog=companion(scene,'dog'),rabbit=companion(scene,'rabbit')
 const path=group(scene,-11.48,.003,3.02),stoneBean=group(scene),cushion=mat(scene,0,.026,0,1.092,.763)
 for(let j=0;j<8;j++)ball(path,j%2?stone:slate,.29*sin(j),.014,.318-j*.319,.18,.047,.16)
 post(path,timber,0,.469,-.129,.05,.945)
 sign(path,'Lối rừng',0,.893,-.075,.899,.304)
 for(let i=0;i<11;i++)ball(path,jade,.32+.133*sin(i),.155,.117*cos(i),.038,.201,.041).rotation.z=sin(i)*.67
 ball(stoneBean,stone,0,.061,0,.126,.088,.092);ball(stoneBean,rice,.062,.124,.044,.035,.026,.028)
 batch(path);batch(stoneBean)
 const atTray=group(scene,.06,.864,-4.06)
 let pin=trâm(atTray),key=keyring(atTray),loop=bell(atTray,.05,.041,.02,1.8)
 let tab=tabby(scene),rug=mat(scene,1.9,.025,2.81,1.08,.75),homeBell=bell(scene,1.57,.081,2.95,1.65)
 let token=trâm(scene);token.position.set(-2.23,1.07,-9.18);token.rotation.set(PI*.5,0,1.3)
 let plaque=group(scene,2.3,.024,4.1)
 box(plaque,stone,0,.63,0,.77,1.24,.19);box(plaque,ink,0,.1,0,1,.2,.38)
 box(plaque,ink,0,1.25,0,.88,.11,.28)
 sign(plaque,'Tây Môn',0,.969,.11,.65,.16)
 for(let j=0;j<4;j++)box(plaque,gold,.218-j*.144,.581,.101,.027,.422,.008)
 batch(plaque)
 const note=group(scene,3.7,.875,-4.06)
 box(note,paper,-.12,0,.035,.23,.024,.14)
 post(note,vermillion,-.11,.015,.035,.021,.013);batch(note)
 let oldMan=group(scene,2.14,.027,4.04)
 box(oldMan,timber,0,.77,0,.096,1.54,.096);lamp(oldMan,0,1.59,0,true,.156);batch(oldMan)
 const sandals=group(scene,1.31,.045,4.12)
 for(let i of [-1,1]){
  ball(sandals,paper,i*.116,0,0,.072,.019,.23)
  line(sandals,timber,[[i*.116-.068,.017,0],[i*.116,.081,.045],[i*.116+.068,.017,0]],.02)
 }
 batch(sandals)
 const kite=group(scene,2.431,2.716,5.783)
 box(kite,jade,0,0,0,.64,.64,.026).rotation.z=PI*.25
 for(let i of [-1,1])box(kite,gold,0,0,.026,.026,.91,.028).rotation.z=PI*(i+1)*.25
 line(kite,vermillion,[[0,-.41,0],[-.163,-.68,0],[.178,-.91,0]],.015)
 line(kite,rice,[[0,0,0],[.32,-.61,.05],[.62,-2.58,.006]],.004)
 batch(kite)
 function update(s,t){
  kite.visible=!!s.story[14]?.kiteMade;kite.rotation.z=.097*sin(t);kite.rotation.y=.334*sin(t*.766)+.71

  const id=s.chosen,record=s.story[id],van=s.story[1],cat=s.story[16],general=s.story[22]
  const cloth=s.story[31],eighteen=s.story[18],twenty=s.story[20]
  label.visible=!!s.story[29]?.end
  question.visible=s.story[27]?.branch===1;woodshop.visible=!!s.story[26]?.end
  arrow.visible=!!s.story[28]?.end&&(s.story[28].branch===1||s.day>s.story[28].closedDay)
  records.visible=!!s.story[25]?.end
  path.visible=!!s.story[17]?.end
  stoneBean.visible=!!twenty?.end
  if(twenty?.branch===1)stoneBean.position.set(-6.808,.027,2.821)
  else stoneBean.position.set(-1.806,1.068,-9.19)
  const atDoor=eighteen?.branch===1,escort=eighteen?.visit&&s.visitors.concat(s.queue).find(v=>v.id===eighteen.visit)
  dog.root.visible=id===18||s.docket.active!=='story18'&&!s.docket.guests.story18?.finished&&!!eighteen?.end&&(eighteen.closedDay===s.day||!eighteen.visit||!!escort)
  dogDish.visible=id===18
  cushion.visible=dog.root.visible&&id!==18&&!escort
  if(dog.root.visible){
   const a=dog.root
   if(id===18){a.position.set(.065,.864,-4.239);a.rotation.y=-.981;dog.pose(t,record?.step?'sniff':'alert')}
   else if(escort){a.position.set(1.949,.036,3.69);a.rotation.y=-1.6;dog.pose(t,'alert')}
   else {a.position.set(atDoor?-1.66:-4.51,.049,atDoor?4.342:-2.807);cushion.position.set(a.position.x,.023,a.position.z);a.rotation.y=1.364;dog.pose(t,'sleep')}
  }
  rabbit.root.visible=id===20||!!twenty&&!twenty.end&&twenty.gardenStay===s.day
  if(rabbit.root.visible){
   rabbit.root.position.set(...(id===20?[.04,.869,-4.188]:[-7.5,.029,.787]));rabbit.root.rotation.y=-.56
   rabbit.pose(t,id===20?'alert':'sniff')
  }
  pin.visible=id===1;key.visible=id===22;loop.visible=id===16
  key.rotation.set(-.96,record?.step?PI:0,.19)
  pin.rotation.set(-1.45,0,.8+(record?.angle||0)*.605)
  pin.position.y=.044;key.position.y=.05
  rug.visible=!!cat?.end;homeBell.visible=cat?.branch===2
  sandals.visible=cloth?.branch===1
  oldMan.visible=cloth?.branch===2&&general?.branch!==2
  plaque.visible=general?.branch===2
  note.visible=van?.branch===1||general?.branch===1
  token.visible=van?.branch===2
  tab.root.visible=id===16||s.docket.active!=='story16'&&!s.docket.guests.story16?.finished&&cat?.branch===2&&s.day===cat.closedDay
  if(tab.root.visible){
   if(id===16){tab.root.position.set(.04,.857,-4.31);tab.root.rotation.y=-.186;tab.pose(t,record?.step?'sniff':'scratch')}
   else {tab.root.position.set(1.99,.049,2.87);tab.root.rotation.y=1.18;tab.pose(t,'sleep')}
  }
 }
 return {update(s,t){
  update(s,t)
  const inHall=s.zoneId==='hall'
  dogDish.visible&&=s.zoneId==='dining'
  cushion.visible&&=inHall;label.visible&&=inHall;question.visible&&=inHall;arrow.visible&&=inHall
  kite.visible&&=s.zoneId==='front';records.visible&&=s.zoneId==='library'
  path.visible&&=s.zoneId==='forest'
  stoneBean.visible&&=s.zoneId===(s.story[20]?.branch===1?'garden':'office')
  woodshop.visible&&=s.zoneId==='office'
  rug.visible&&=s.zoneId==='hall';homeBell.visible&&=s.zoneId==='hall'
  sandals.visible&&=s.zoneId==='hall';plaque.visible&&=s.zoneId==='hall'
  oldMan.visible&&=s.zoneId==='hall';note.visible&&=s.zoneId==='hall';token.visible&&=s.zoneId==='office'
  dog.root.visible&&=s.zoneId===(s.chosen===18?'dining':'hall')
  rabbit.root.visible&&=s.zoneId===(s.chosen===20?'dining':'garden')
  tab.root.visible&&=s.zoneId===(s.chosen===16?'dining':'hall')
  pin.visible&&=s.zoneId==='dining';key.visible&&=s.zoneId==='dining';loop.visible&&=s.zoneId==='dining'
 }}
}
// Memories are rendered in the same WebGL context, without moving the player's saved transform.
export function theatre(person){
 const s=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.016,75)
 s.background=C(0x534a69);s.fog=new T.FogExp2(0x756789,.066)
 place(s,new T.HemisphereLight(0xf7e3d9,0x8883af,1.6))
 place(s,new T.DirectionalLight(0xffd6ac,2.51),4,7,3)
 place(s,new T.DirectionalLight(0x8caeff,2.74),-6,5,-6)
 place(s,new T.PointLight(0xff9d54,5,6),-2,2,1)
 const dock=group(s),gate=group(s),door=group(s),desk=group(s)
 const workbench=miniatures(s)
 const grps={dock,gate,door,desk,model:workbench.root}
 const backdrop=group(s),rand=rng(33699)
 for(let j=0;j<31;j++){
  let x=rand()*28-14,y=rand()*4+1
  ball(backdrop,slate,x,-2,-9-rand()*6,2.1,y*1.37,1.7)
 }
 ball(backdrop,moon,-3,3,-8,.81);glow(backdrop,-3,3,-7.2,5.8,0xffdbc4,.51)
 for(let i of [-1,1])tree(backdrop,i*4.32,-2.67,163+i,true)
 batch(backdrop)
 // A carved model of the old ferry and its winch.
 box(dock,waterInk,0,-.19,0,18,.31,9)
 for(let j=0;j<67;j++)box(dock,j%4?slate:stone,rand()*8-4,-.03,rand()*5-2.5,.11+rand()*.66,.008,.014)
 for(let i of [-1,1]){
  box(dock,slate,i*3,.128,0,3,.31,5)
  for(let z of [-.96,.94]){
   post(dock,timber,i*1.53,.437,z,.069,1.03)
   post(dock,gold,i*1.53,.88,z,.083,.046)
  }
  lamp(dock,2.11*i,1.537,-.85,true,.156);post(dock,timber,2.11*i,.971,-.93,.031,1.42)
 }
 const deck=group(dock)
 for(let j=0;j<14;j++)box(deck,timber,(j-6.5)*.222,.313,0,.211,.079,1.19)
 for(let i of [-1,1])box(deck,bronze,0,.26,.553*i,3.3,.087,.092)
 batch(deck)
 const boat=group(dock);ball(boat,timber,0,.062,0,.801,.23,.366)
 for(let i=-4;i<=4;i++)box(boat,red,i*.152,.27,0,.148,.037,.424-.012*i*i)
 for(let i of [-1,1])line(boat,bronze,[[-.82,.38,0],[0,.28,.323*i],[.82,.38,0]],.04)
 batch(boat)
 const rope=group(dock)
 line(rope,paper,[[-1.53,.79,.94],[-.89,.53,1.53],[-.34,.29,1.57]],.022)
 line(rope,paper,[[-.07,.29,1.57],[.69,.49,1.49],[1.53,.79,.94]],.022)
 batch(rope)
 const hooks=[-1,1].map(i=>mesh(dock,new T.TorusGeometry(.089,.017,8,25),gold,i*1.53,.78,1))
 batch(dock)
 // One city, one moving convoy and three sight lines.
 box(gate,slate,0,-.094,0,18,.15,14)
 for(let i=-5;i<=5;i++)box(gate,stone,0,.002,i*.51,2.28,.027,.49)
 let leaves=[]
 for(let i of [-1,1]){
  for(let j=0;j<5;j++)for(let k=0;k<6;k++)box(gate,(j+k)%3?slate:stone,i*(1.495+k*.72),j*.435+.208,0,.706,.421,1)
  for(let k=0;k<6;k++)box(gate,stone,i*(1.456+k*.72),2.31,0,.451,.27,.98)
  const leaf=group(gate,i*1.118,0,0)
  for(let j=0;j<7;j++)box(leaf,red,-i*(.08+.16*j),1.06,0,.155,2.12,.134)
  for(let j of [.36,1.1,1.8])box(leaf,bronze,-i*.561,j,.082,1.11,.087,.037)
  for(let j=0;j<4;j++)for(let h=0;h<3;h++)ball(leaf,gold,-i*(.118+j*.272),.65+h*.37,.092,.043)
  batch(leaf);leaves.push(leaf)
  post(gate,red,i*1.27,1.596,.666,.096,3.192)
  lamp(gate,i*1.43,1.81,.886,true,.19)
 }
 box(gate,timber,0,2.44,0,3.3,.626,1.38)
 roof(gate,0,2.84,0,4.62,2.35,.46);sign(gate,'Tây Môn',0,2.46,.725,1.53,.435)
 const flag=group(gate)
 post(flag,timber,0,1.17,0,.032,2.34)
 box(flag,vermillion,.38,1.97,0,.76,.52,.042)
 box(flag,gold,.38,1.97,.023,.14,.142,.013).rotation.z=.74
 batch(flag)
 const cart=group(gate)
 for(let axle of [-1,1]){
  const x=.491*axle
  post(cart,bronze,x,.343,0,.053,.16).rotation.z=PI*.5
  for(let j=0;j<5;j++)box(cart,timber,x,.343,0,.024,.028,.566).rotation.x=PI*j/5
  box(cart,red,axle*.404,.63,.01,.074,.512,1.25)
  box(cart,timber,axle*.411,.428,.855,.053,.067,1.23).rotation.x=-.14
 }
 for(let j=0;j<3;j++)box(cart,bronze,0,.532+j*.099,.545,.944,.059,.039)
 box(cart,timber,0,.41,0,.93,.246,1.29)
 for(let i of [-1,1]){
  mesh(cart,new T.TorusGeometry(.281,.055,8,25),bronze,i*.471,.343,0).rotation.y=PI*.5
  box(cart,paper,i*.183,.675,.16,.357,.288,.573)
 }
 batch(cart)
 const signal=group(gate);post(signal,ink,0,.72,0,.035,1.44);lamp(signal,0,1.53,0,false,.171)
 signal.position.set(-2.21,0,1.06);batch(signal)
 batch(gate)
 // The two bells, the low sill and the stool by the bakery.
 box(door,timber,0,-.064,0,9,.119,5)
 for(let j=0;j<11;j++)box(door,red,0,.004,1.75-j*.318,8,.018,.014)
 for(let i of [-1,1]){
  box(door,timber,i*1.887,1.54,-.62,2.26,3.08,.142)
  for(let j=0;j<12;j++)box(door,gold,i*(.91+j*.157),1.3,-.529,.009,2.56,.012)
 }
 for(let j=0;j<10;j++)box(door,red,-.742+j*.165,1.54,-.596,.16,2.04,.121)
 box(door,bronze,0,.507,-.523,1.711,.067,.116)
 for(let j=0;j<3;j++)box(door,timber,.898,.068+j*.137,.119-j*.211,.523,.136,.238)
 for(let j=0;j<15;j++)ball(door,paper,-1.24+.13*j,.019,.172+.072*sin(j*4),.025,.007,.044)
 mat(door,0,.023,.163,1.149,.696)
 lamp(door,-1.32,1.286,-.285,true,.141)
 bell(door,-.557,.076,.196,2.42)
 box(door,silk,-.762,.039,.384,.411,.039,.205)
 const cat=tabby(door)
 shadow(door,0,.034,.25,.99,.68)
 batch(door)
 box(desk,timber,0,-.064,0,6,.114,4)
 mat(desk,0,.008,0,1.18,.68)
 const pin=trâm(desk),key=keyring(desk)
 const spots=[0,1,2].map(i=>glow(desk,(i-1)*.073,.046,.052,.104,0xffc85b))
 const pact=group(desk)
 box(pact,paper,0,.02,0,.56,.008,.335)
 for(let i=0;i<13;i++)box(pact,bronze,.205-i*.036,.025,-.043,.006,.002,.115+.075*sin(i)**2)
 post(pact,vermillion,.168,.029,.089,.043,.009)
 batch(pact);batch(desk)
 const memo=new Map()
 function actor(role,x,z,angle,t,pose={},y=0,scale=1){
  let m=memo.get(role)
  if(m?.superseded?.()){m.root.removeFromParent();memo.delete(role);m=null}
  if(!m){m=person(s,role);memo.set(role,m)}
  m.root.visible=true;m.root.position.set(x,y,z);m.root.rotation.y=angle;m.root.scale.setScalar(scale)
  m.pose(t,pose);m.wardrobe?.()
 }
 let last='',start=0
 function render(r,menu,t){
  const {set,frame=0,hour=0,id,eye=0,ending=0}=menu
  for(let [key,g] of Object.entries(grps))g.visible=key===set
  for(let m of memo.values())m.root.visible=false
  const k=[set,frame,id,ending].join()
  if(last!==k){last=k;start=t}
  const time=t-start,q=smooth(time/2.2)
  const ratio=innerWidth/innerHeight,small=ratio<.9
  const wide=ratio>=1.7&&innerHeight<=540
  camera.clearViewOffset();camera.aspect=ratio
  function view(pos,at,fov){
   camera.position.set(...pos);camera.lookAt(...at);camera.fov=fov*(small?1.62:wide?1.165:1)
   camera.setViewOffset(innerWidth,innerHeight,wide?innerWidth*.209:0,wide?0:innerHeight*(small?.183:.147),innerWidth,innerHeight)
   camera.updateProjectionMatrix()
  }
  if(set==='model')workbench.render(menu,t,view)
  if(set==='desk'){
   pin.visible=id===1&&frame<3;key.visible=id===22
   pin.position.set(0,.056,.02);pin.rotation.set(-PI*.5,.08,1.56);pin.rotateY(frame*1.83)
   key.position.set(0,.078,0);key.rotation.set(-1.27,0,frame?3.17:.07)
   pact.visible=frame>0&&(id===22||frame>=3)
   spots.forEach((o,i)=>o.visible=pin.visible&&i<frame)
   view([.12,.67,.46],[0,.044,0],35)
  }
  if(set==='dock'){
   boat.visible=frame!==3;boat.position.set(-.13+.13*sin(t),.011*sin(t*2),1.56)
   rope.visible=frame===2;deck.position.x=frame===3?-2.09*q:0
   actor('van',1.98,.42,-1.12,t,{look:-.38,talk:+(frame===3)},.286)
   if(frame===1)actor('scholar',-1.83,.5,1.21,t,{talk:1},.29)
   if(frame===2||frame===0)actor('r0',-.11,1.49,1.41,t,{sew:.81,down:.86},.287)
   if(frame===3)actor('r2',.33,.71,1.32,t,{down:.83,sew:1},-.14,.87)
   view([.3,2.825,6.68],[0,.95,.684],small?46:40)
  }
  if(set==='door'){
   const sleep=frame===5
   cat.root.position.set(frame===2?.911:sleep?.051:frame===3?-.39:-.13,frame===2?.136*(1+2*q):.041,frame===2?.13-.38*q:.231)
   cat.root.rotation.y=frame===2?PI-.88:frame===1?1.31:sleep?-.46:-.67
   cat.pose(t,sleep?'sleep':frame===2?'climb':frame===0?'scratch':'sniff')
   if(frame===3||frame===4)actor('ha',-1.029,.331,1.44,t,{down:1,sew:.51})
   view(frame===4?[.81,1.05,2.49]:[1.09,.734,2.09],frame===4?[-.68,.862,.16]:[frame===2?.81:-.118,frame===2?.52:.28,.147],frame===4?57:39)
  }
  if(set==='gate'){
   const f=hour/100,open=smooth((f-.46)/.17)
   leaves.forEach((o,i)=>o.rotation.y=(i?1:-1)*open*1.33)
   cart.position.set(2.74-4.55*smooth(f/.46),0,1.96);cart.rotation.y=PI*.5
   flag.position.set(.062,0,-2.87+4.23*smooth((f-.52)/.22))
   signal.visible=hour>=82
   actor('general',1.43,1.176,-.992,t,{down:.6,hold:.37})
   actor('scholar',-2.45,.98,1.37,t,{tool:+signal.visible,down:.33})
   actor('r3',cart.position.x+1.262,1.99,-1.54,t,{speed:hour<46?.68:0,phase:t*.92,sew:.8},0,.88)
   const shots=[[[.34,4.79,8.45],[0,1.38,.27],39],[[4.23,2.07,5.87],[.242,1.09,1.06],40],[[-4.78,2.02,3.571],[-1.33,1.04,.98],45]]
   view(...shots[eye])
  }
  r.render(s,camera)
 }
 return {render}
}
