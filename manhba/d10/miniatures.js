import {T,V,C,group,place,mesh,box,ball,line,lit,flat,batch,PI,TAU,cos,sin,smooth,clamp,mix,lathe,rng,canvas} from './form.js'
import {gold,red,timber,post,lamp,roof,stone,slate,jade,waterInk,ink,bronze,rice,amber,paper,vermillion,sign,tree,silk,moon,rail,bowl} from './inn.js'
import {glow,shadow} from './land.js'
import {companion,bird} from './friends.js'
import {bell} from './tabby.js'
// Memory table in a shallow perspective. Use real relief, lit surfaces, joints, moving evidence.
export function miniatures(parent){
 const root=group(parent),sets=new Map()
 const tea=lit(0xd3a46f),grey=lit(0x9897ad),rose=lit(0xa45660),pine=lit(0x365551),lilac=lit(0x756189)
 box(root,timber,0,-.196,0,9,.33,7)
 box(root,pine,0,-.03,0,6.9,.06,4.42)
 for(let i of [-1,1])for(let j of [0,.064]){
  box(root,gold,0,.006,i*(2.05-j),6.67,.012,j?.013:.031)
  box(root,gold,i*(3.29-j),.006,0,j?.013:.031,.012,4.18)
 }
 for(let i of [-1,1]){
  lamp(root,2.85*i,.61,-1.59,true,.274)
  post(root,bronze,2.85*i,.073,-1.59,.33,.134)
  glow(root,2.85*i,.153,-1.3,1.62,0xffa668,.23)
 }
 batch(root)
 function sheet(g,x,y,z,w=1.6,d=1.58,m=paper){
  const q=group(g,x,y,z)
  box(q,m,0,0,0,w,.052,d)
  for(let i of [-1,1]){
   box(q,bronze,0,.031,i*(d*.5-.067),w-.1,.009,.014)
   box(q,bronze,i*(w*.5-.067),.031,0,.017,.008,d-.09)
  }
  batch(q);return q
 }
 function letter(g,x,y,z,shade=paper){
  let p=sheet(g,x,y,z,1.58,.96,shade)
  line(p,bronze,[[-.78,.034,-.47],[0,.036,.013],[.78,.034,-.47]],.013,18)
  post(p,vermillion,0,.048,.013,.117,.034)
  post(p,gold,0,.066,.013,.063,.008)
  batch(p);return p
 }
 function cord(g,m,...points){return line(g,m,points,.023,26)}
 function print(g,x,y,z,m,hole=false){
  let o=group(g,x,y,z)
  for(let i=0;i<10;i++){
   const pts=[]
   for(let j=0;j<=27;j++){
    const u=j/27*(hole?5:6.2)+.45+i*.04,r=(.05+i*.024)
    pts.push([r*sin(u)+.048*cos(u),0,r*1.44*cos(u)])
   }
   line(o,m,pts,.007,37,4)
  }
  batch(o);return o
 }
 function make(n){
  const g=group(root)
  let animate=()=>{}
  if(n===2){
   post(g,ink,0,.112,-.214,.793,.217)
   for(let j=0;j<2;j++)for(let i=0;i<18;i++){
    const a=(i+.5*j)*TAU/18
    box(g,j?stone:slate,.93*sin(a),.139+j*.27,-.214+.93*cos(a),.314,.256,.29).rotation.y=a
   }
   const lid=group(g)
   for(let i=-3;i<=3;i++)box(lid,timber,.259*i,0,0,.254,.131,2*Math.sqrt(1.01-(i*.267)**2))
   for(let s of [-1,1])box(lid,red,0,.092,.386*s,1.72,.112,.103)
   batch(lid)
   const lock=box(g,gold,0,.759,-.22,.195,.103,.795);lock.userData.live=true
   const items=[-1,0,1].map((i,j)=>{
    const o=group(g,i*1.187,.14,1.224)
    if(!j){
     post(o,rice,0,0,0,.237,.096)
     for(let d of [-1,1])post(o,bronze,d*.078,.049,0,.036,.008)
     cord(o,vermillion,[-.077,.057,0],[0,.071,.013],[.077,.057,0])
    }else if(j===1){
     box(o,tea,0,0,0,.35,.078,.576)
     post(o,vermillion,0,.04,.104,.071,.013)
     for(let i of [-1,1])box(o,bronze,i*.071,.041,-.106,.032,.019,.16)
    }else box(o,red,0,0,0,.225,.17,.529).rotation.x=.195
    shadow(o,0,-.084,0,.82,.71);batch(o);return o
   })
   animate=({state:f,ending},t)=>{
    items.forEach((o,i)=>{let placed=f.seen.includes(['coat','tag','wedge'][i]);o.position.y=placed?.58+.027*sin(3*t+i):.141;o.rotation.y=placed?.82:0})
    lid.position.set(f.fit?0:1.886,.615,-.214);lid.rotation.y=f.fit?0:.34
    lock.visible=f.seen.includes('lock')
    if(ending===2)lid.position.x=-.21+.13*sin(t)
   }
  }else if(n===3){
   const a=group(g),note=letter(a,0,0,0)
   for(let i of [-1,1])box(a,waterInk,i*.172,-.03,.006,.063,.009,.904)
   const bells=[]
   for(let i of [-1,1]){
    const b=bell(g,1.63*i,.73,0,12)
    bells.push(b);post(g,timber,i*1.63,.664,-.49,.082,1.34)
    box(g,red,i*1.63,1.33,-.24,.15,.135,.717)
    post(g,gold,i*1.63,1.16,0,.021,.35)
   }
   const receipt=sheet(g,.55,.061,.816,.536,.781)
   for(let i=0;i<5;i++)box(receipt,ink,0,.032,.154-i*.089,.268,.01,.018)
   batch(a)
   animate=({state:f,ending},t)=>{
    a.position.set(f.east?.66:0,.25,ending===1?-.73:.382);a.rotation.x=f.flipped?PI+.33:.32
    bells.forEach((o,i)=>o.rotation.z=i===f.side-1?.48*sin(t*6):0)
    receipt.visible=!!f.east
    a.visible=ending!==2
   }
  }else if(n===4){
   let doors=[]
   for(let i of [-1,0,1]){
    const house=group(g,i*1.452,0,-.369)
    box(house,ink,0,.501,-.1,1.235,1.028,1.051);roof(house,0,1.119,-.135,1.61,1.47,.327)
    const hinged=group(house,-.454,0,.478)
    box(hinged,red,.444,.491,0,.893,.987,.041)
    for(let j=0;j<6;j++)box(hinged,bronze,.038+j*.156,.482,.025,.019,.92,.015)
    let light=group(house,0,.538,.434)
    box(light,amber,0,0,0,.816,.89,.024);glow(light,0,0,.102,1.29,0xffba63,.41)
    ball(light,ink,0,.151,.036,.129,.139,.074)
    ball(light,ink,0,-.175,.036,.208,.235,.082)
    doors.push([hinged,light])
    batch(light);batch(hinged);batch(house)
   }
   for(let i=-3;i<=3;i++){
    post(g,bronze,i*.58,.22,1.277,.04,.441);ball(g,jade,i*.58,.49,1.277,.168,.21,.164)
   }
   const marker=group(g)
   post(marker,vermillion,0,.236,.848,.072,.51);post(marker,vermillion,0,.236,1.696,.072,.51)
   cord(marker,vermillion,[0,.416,.848],[0,.33,1.288],[0,.416,1.696]);batch(marker)
   const shine=glow(g,0,.856,1,5,0xffc788,.84)
   animate=({state:f,ending},t)=>{
    marker.position.x=1.16-(f.offset||0)*.58
    shine.material.opacity=ending===2?.46:f.shade?.03:.85
    doors.forEach(([o,l],i)=>{o.rotation.y=f.seen.includes(['towel','kettle','ash'][i])?-1.52:0;l.position.y=.511+.034*sin(t*2+i);l.visible=ending!==1||i===1})
   }
  }else if(n===5){
   for(let i of [-1,1]){
    sheet(g,i*.906,.074,.064,1.75,2.186)
    for(let j=0;j<11;j++)box(g,bronze,i*.906,.11,-.8+.04*j,1.137-j*.036,.021,.014)
   }
   const a=print(g,-.926,.12,.239,vermillion),b=print(g,.926,.12,.239,ink,true)
   const cover=box(g,lilac,0,.132,-.588,3.86,.046,.471);cover.userData.live=true
   const block=group(g)
   for(let j=0;j<9;j++)box(block,ink,.518+.095*j,.166,.381,.06,.034,.415)
   const bar=mesh(g,new T.TorusGeometry(.15,.034,8,32),gold,0,.235,.371);bar.userData.live=true;bar.rotation.x=PI*.5
   batch(block)
   animate=({state:f,ending})=>{
    cover.visible=f.seen.includes('mask');a.visible=f.seen.includes('thumb');b.visible=f.seen.includes('host')
    block.position.x=f.tint?1.02:0;block.rotation.y=f.tint?-.55:0;bar.visible=f.seen.includes('bar');bar.position.x=ending===2?1.73:0
   }
  }
  if(n===6){
   const guests=[-1,0,1].map((i,j)=>{
    const o=group(g,i*1.35,0,.867)
    box(o,red,0,.193,0,.753,.366,.576)
    box(o,[slate,vermillion,jade][j],0,.404,0,.68,.07,.505)
    for(let k of [-1,1])box(o,gold,.329*k,.391,0,.032,.052,.526)
    batch(o);return o
   })
   const fabric=[-1,1].map((i,j)=>{
    const o=sheet(g,i,.094,-.344,1.37,1.43,j?waterInk:rose)
    for(let k=0;k<9;k++)line(o,j?rice:gold,[[-.48+.115*k,.04,-.533],[-.37+.115*k,.041,-.187],[-.48+.115*k,.04,.224]],.009)
    for(let k=0;k<14;k++)ball(o,bronze,-.657*i,.047,k*.072-.42,.025+.018*sin(k*6),.008,.037)
    batch(o);return o
   })
   const envelope=letter(g,0,.143,.625)
   animate=({state:f,ending,frame},t)=>{
    fabric.forEach((o,i)=>{o.position.x=(i?1:-1)*(f.edge?.689:1.198);o.rotation.y=i&&f.edge?PI:0;o.position.y=f.room===i+2?.208+.032*sin(t):.099})
    guests.forEach((o,i)=>o.visible=ending===1||!ending&&(i===1||f.seen.includes(i?'dung':'van')))
    envelope.visible=ending===2
   }
  }else if(n===7){
   // Lower sheet carries the pass. A raised tracing pane has the remaining half of the route.
   const plan=sheet(g,0,.081,0,2.34,2.31)
   const wash=lit(0x417584),clay=lit(0xb0754c),hills=lit(0x668069)
   for(let j=0;j<5;j++){
    const x=.15+j*.175,z=-.79+.26*sin(j*.88)
    const h=.08+.074*(1+sin(j*2.71))
    lathe(plan,hills,[[.036,.181],[h*.54,.135],[h+.042,.015]],12,5,([a,b,c])=>[a+x,b,c+z])
    ball(plan,rice,x,h+.024,z,.046,.026,.042)
   }
   for(let j=0;j<7;j++){
    const x=-.94+(j%4)*.181,z=.483+.277*Math.floor(j/4)
    box(plan,clay,x,.038,z,.128,.008,.193)
    for(let k=-1;k<=1;k++)box(plan,gold,x+k*.033,.045,z,.009,.005,.143)
   }
   line(plan,wash,[[-1.083,.042,-.137],[-.701,.042,-.551],[-.367,.042,-.184],[.062,.042,.127],[.328,.042,.654],[.323,.042,1.04]],.035,40)
   line(plan,ink,[[-1.039,.056,.071],[-.687,.056,-.312],[-.371,.056,-.195],[.026,.056,.067]],.026)
   for(const [x,z] of [[-.68,-.733],[.833,.678]]){
    box(plan,rice,x,.099,z,.246,.123,.191)
    box(plan,timber,x,.108,z+.095,.078,.114,.013)
    for(const i of [-1,1])box(plan,vermillion,x,.196,z+i*.069,.316,.028,.181).rotation.x=i*.47
   }
   const frame=group(g,0,.155,0)
   const overlay=lit(0xffefc8,{transparent:true,opacity:.135,depthWrite:false})
   box(frame,overlay,0,-.008,0,2.038,.007,2.043)
   for(let i of [-1,1]){
    box(frame,gold,1.012*i,0,0,.019,.025,2.042);box(frame,gold,0,0,1.012*i,2.042,.025,.019)
    for(let j=-4;j<=4;j++)box(frame,bronze,j*.2,.012,i*.992,.012,.009,j%2?.044:.077)
   }
   line(frame,vermillion,[[-.026,.044,-.067],[-.385,.044,-.179],[-.668,.044,-.283],[-.833,.044,-.638]],.028)
   post(frame,vermillion,.999,.055,-.071,.076,.037)
   const marker=mesh(plan,new T.TorusGeometry(.108,.026,9,28),red)
   marker.position.set(-.999,.095,.071);marker.rotation.x=PI*.5
   const found=group(g)
   const ochre=lit(0xfdd473,{emissive:0xc56f1d})
   for(const [x,z] of [[-.999,.071],[-.687,-.312],[-.371,-.195],[.026,.067],[.385,.179],[.668,.283],[.833,.638]]){
    post(found,ochre,x,.222,z,.04,.027)
   }
   for(let j=-2;j<=2;j++)box(found,timber,-.12+.053*j,.171,-.015+.031*j,.049,.043,.303).rotation.y=-.484
   batch(found)
   const emblems=[-1,1].map((s,j)=>{
    const a=group(g,s*1.67,.186,.067)
    const ring=mesh(a,new T.TorusGeometry(.29,.049,8,j?4:26),gold);ring.rotation.x=PI*.5
    post(a,j?slate:red,0,0,0,.213,.078)
    cord(a,vermillion,[0,0,.224],[.26,0,.565],[0,0,.704])
    batch(a);return a
   })
   batch(plan);batch(frame)
   animate=({state:f,ending},t)=>{
    frame.rotation.y=(f.turns||0)*PI*.5
    found.visible=f.turns===2||!!ending
    emblems.forEach((o,i)=>{o.position.x=(i?1:-1)*(ending===1?.412:1.67);o.rotation.y=(f.side===i+1?1.51:0)+(ending===2&&i?PI:0);o.position.y=ending?.291:.186})
   }
  }else if(n===8){
   const tiara=(x,m)=>{
    const q=group(g,x,.091,-.371)
    lathe(q,m,[[0,.56],[.29,.577],[.54,.46],[.598,.013]],31,9)
    for(let j=-4;j<=4;j++){
     const h=.78+.16*cos(j*.75)
     let x=.57*sin(j*.422),z=.57*cos(j*.422)
     post(q,gold,x,h*.47,z,.023,h)
     ball(q,amber,x,h,z,.061)
     if(Math.abs(j)!==2)for(let k=1;k<=5;k++)ball(q,rice,x,.39-k*.072,z+.084,.035)
     else mesh(q,new T.TorusGeometry(.061,.013,6,20),gold,x,.3,z+.071)
    }
    batch(q);return q
   }
   let a=tiara(-.866,vermillion),b=tiara(.91,lilac)
   const cloth=sheet(g,.86,.759,-.31,1.5,1.42,rose)
   const loops=[0,1].map(i=>mesh(g,new T.TorusGeometry(.249,.031,7,34),gold,i*.386-.193,.189,1.032))
   loops.forEach(o=>{o.userData.live=true;o.rotation.x=PI*.5})
   const name=group(g,-1.77,0,.41);box(name,ink,0,.492,0,.4,.941,.135)
   box(name,gold,0,.502,.078,.086,.643,.019);batch(name)
   animate=({state:f,ending},t)=>{
    a.visible=ending!==2;b.visible=!!f.lift;cloth.visible=!f.lift||ending===2;cloth.position.y=ending?.081:.759
    name.visible=!ending;loops.forEach((o,i)=>o.visible=(f.loop||0)>i)
   }
  }else if(n===9){
   const vessels=[-1,1].map(i=>{
    const b=bowl(g);b.position.set(i*.976,.073,-.292);b.scale.setScalar(5.45)
    b.userData.broth.color.set(i<0?0x72c8ba:0xd49654)
    glow(b,0,.11,0,.22,i<0?0x78f0dc:0xffcc88,.36)
    return b
   })
   const seeds=group(g,0,0,.905)
   post(seeds,rice,0,.067,0,.608,.094)
   for(let j=0;j<24;j++){
    const r=.103+.363*(j/24)
    ball(seeds,j%3?ink:paper,r*cos(2.4*j),.147,r*sin(2.4*j),.033,.026,.077).rotation.y=j*2.4
   }
   batch(seeds)
   const note=letter(g,0,.476,.074),seam=sheet(g,0,.131,.87,2.52,.851,slate)
   for(let j=0;j<23;j++)box(seam,gold,j*.099-1.09,.052,0,.061,.027,.017).rotation.y=j%2?.548:-.548
   batch(seam)
   animate=({frame,ending},t)=>{
    vessels.forEach((o,i)=>o.position.x=(i?1:-1)*(ending===2?1.89:.943))
    seeds.rotation.y=frame===4?.097*sin(t*6):0;seeds.visible=frame!==6&&ending!==2
    note.visible=frame===5;seam.visible=frame===6
   }
  }else if(n===10){
   const mats=[-1,1].map((side,j)=>{
    let o=group(g,side*1.174,.168,.2)
    for(let i=-7;i<8;i++){
     const a=post(o,i%2?paper:tea,.102*i,.037*sin(i*1.19),0,.059,2.066);a.rotation.x=PI*.5
    }
    for(let i of [-1,1])box(o,j?rose:pine,0,.106,.833*i,1.53,.044,.033)
    batch(o);return o
   })
   let knot=group(g,0,.321,0)
   line(knot,vermillion,[[-2,0,.832],[-.76,.066,-.081],[.315,.095,-.48],[.132,.136,.28],[-.257,.134,-.27],[.331,.05,-.12],[2,0,-.9]],.029,56)
   ball(knot,amber,-1.31,.043,.246,.117,.067,.091)
   const boxG=group(g,0,.236,0);box(boxG,red,0,0,0,1.2,.31,.899);box(boxG,gold,0,.141,0,1.25,.041,.941)
   batch(boxG);batch(knot)
   animate=({state:f,frame,ending},t)=>{
    mats.forEach((o,i)=>{o.rotation.y=frame>=5?0:(i?1:-1)*.153;o.position.y=f.seen.includes(i?'leave':'stay')&&frame===4?.259:.152})
    boxG.visible=ending===2;knot.rotation.y=f.light===1?PI:0;knot.position.z=ending===1?.648:0;knot.scale.setScalar(ending===2?.26:1);knot.position.y=ending===2?.424:.29
   }
  }

  if(n===11||n===15){
   const plates=[-1,1,-1,1].map((i,j)=>{
    const a=bowl(g);a.position.set(i*.893,.054,j<2?-.786:.65);a.scale.setScalar(4.57)
    a.userData.broth.color.set(n===11?0x7ecbb8:0x6e9e72)
    glow(a,0,.11,0,.18,n===11?0x84f4df:0xb2e89d,.28)
    return a
   })
   const low=group(g)
   post(low,bronze,0,.04,.09,.46,.064)
   for(let i=0;i<33;i++)ball(low,paper,.041*(i%7)-.117,.083,.047*Math.floor(i/7),.028,.018,.043)
   batch(low)
   const tray=sheet(g,0,.113,.19,1.364,.884,timber)
   const fish=group(g,-.085,.131,.139)
   ball(fish,slate,0,0,0,.302,.097,.128);ball(fish,ink,.202,.084,.025,.032)
   for(let k of [-1,1])ball(fish,stone,-.273,0,k*.032,.128,.04,.037).rotation.y=k*.413
   batch(fish)
   const chop=group(g,-1.771,.131,.13)
   for(let j=0;j<2;j++)box(chop,j?tea:gold,j*.116,.014,0,.053,.043,1.395)
   for(let j=0;j<3;j++)box(chop,ink,.11,.04,-.36+.071*j,.047,.018,.014)
   batch(chop)
   const haze=[0,1,2].map(i=>glow(g,0,.383,.123,.525,0xffdbc4,.53))
   animate=({state:f,ending,frame},t)=>{
    plates.forEach((p,i)=>{
     p.visible=n===11?i<Math.min(3,frame-1):i<3
     if(ending)p.visible=i<(ending===2?(n===11?1:4):n===11?2:1)
     p.rotation.z=n===11&&!i&&f.test&&!ending?.189*sin(7*t):0
     p.position.y=p.rotation.z?.093:.054
     p.position.z=ending&&n===11?.061:i<2?-.786:.685
     p.scale.setScalar(n===11&&i===0&&!ending?3.41:4.57)
    })
    tray.visible=n===15&&frame===3;tray.position.y=.277
    fish.visible=n===15&&frame>=4&&!ending
    chop.visible=n===15&&frame>=4;chop.rotation.y=ending?.61:0
    low.visible=n===11&&!ending||n===15&&frame<=2
    haze.forEach((p,i)=>{p.visible=n===15&&frame===2&&i<f.smoke;p.position.set(.117*sin(t+i),.399+.26*i+.085*sin(t*2),.14)})
   }
  }else if(n===12){
   const board=sheet(g,0,.15,.02,2.584,1.248,timber)
   for(let s of [-1,1])post(board,ink,s*.981,.015,-.346,.096,.06)
   const names=['An','Bình'].map((k,i)=>{
    const o=sign(g,k,0,.194,i*.479-.194,1.282,.394);o.rotation.x=-PI*.5;o.userData.live=true;return o
   })
   const crates=[-1,0,1].map(i=>{
    let o=group(g,i*1.16,0,-1.099);box(o,red,0,.261,0,.896,.46,.524)
    box(o,ink,0,.329,.269,.61,.053,.028);post(o,gold,0,.51,0,.127,.057)
    batch(o);return o
   })
   const lampG=group(g,-1.968,1.491,.435);lamp(lampG,0,0,0,true,.242);batch(lampG)
   let note=sheet(g,0,.078,.921,1.787,.696),last,label
   animate=({state:f,frame,ending},t)=>{
    lampG.position.y=f.low?.638:1.762
    names.forEach(o=>o.visible=!!f.low&&!ending)
    crates.forEach(o=>o.visible=frame>2);board.visible=!ending
    note.visible=f.seen.includes('blank')
    if(f.draft!==last){
     if(label){g.remove(label);label.geometry.dispose();label.material.map.dispose();label.material.dispose()}
     last=f.draft
     label=sign(g,last,0,.126,.93,1.558,.398);label.rotation.x=-PI*.5
    }
   }
  }else if(n===13){
   const pivots=[]
   for(let i=0;i<3;i++){
    let p=group(i?pivots[i-1]:g,i?1.14:-1.74,.105+i*.021,i?0:-.148)
    box(p,tea,.567,0,0,1.191,.05,.185);post(p,bronze,0,.043,0,.068,.034)
    for(let j=0;j<13;j++)box(p,ink,.122+j*.076,.031,.036,.015,.011,j%4?.049:.096)
    batch(p);pivots.push(p)
   }
   const stamps=[-1,0,1].map((i,j)=>{
    let o=sheet(g,i*.804,.049,1.107,.619,.544,[slate,rose,jade][j])
    mesh(o,new T.TorusGeometry(.135,.014,8,26),gold,0,.041,0).rotation.x=PI*.5;batch(o)
    return o
   })
   const envelope=letter(g,.03,.119,-.982)
   animate=({state:f,frame,ending})=>{
    pivots.forEach((p,i)=>p.rotation.y=!i?0:frame>=4?0:i===1?.55:-1.22)
    stamps.forEach((o,i)=>o.position.z=f.route?.includes(i)?.591:1.107)
    envelope.visible=ending===1
   }
  }else if(n===14){
   let pages=[-1,1].map(i=>sheet(g,i*.671,.071,.128,1.288,1.96))
   const kite=group(g,0,.228,.166)
   box(kite,jade,0,0,0,1.26,.038,1.26).rotation.y=.785
   for(let j=0;j<2;j++)box(kite,bronze,0,.031,0,.046,.048,1.826).rotation.y=j*PI*.5
   cord(kite,vermillion,[0,0,.826],[.375,0,1.113],[.813,0,1.22])
   batch(kite)
   const bag=group(g,.972,.157,.532);ball(bag,red,0,.101,0,.246,.267,.235);post(bag,gold,0,.328,0,.151,.062);batch(bag)
   animate=({state:f,frame,ending},t)=>{
    pages[1].rotation.z=f.page?0:PI;pages[1].position.x=f.page?.671:-.671
    pages.forEach(p=>p.visible=ending!==2)
    bag.visible=frame===3;bag.position.x=(1-(f.pass||0))*1.129
    kite.visible=frame>=4;kite.position.y=ending===2?.901+.247*sin(t):.228
    kite.rotation.z=ending===2?.224*sin(t*2):0
   }
  }

  if(n===17){
   const fox=companion(g,'fox');fox.root.scale.setScalar(1.79)
   const path=group(g),paw=group(g),sack=group(g),rock=group(g,.111,0,-.711)
   for(let j=0;j<19;j++){
    const x=j*.217-1.958,z=.521+.469*sin(PI*j/18)
    ball(path,stone,x,.049,z,.148,.051,.164)
    let a=1.653-.12*j,b=-1.51+.084*j
    ball(paw,tea,a,.031,b,.049,.027,.057)
    for(let k=-1;k<2;k++)ball(paw,paper,a+.025*k,.033,b+.06,.012)
   }
   for(let i of [-1,1]){
    post(g,timber,1.992*i,.548,-.976,.083,1.083)
    for(let j=0;j<4;j++)ball(g,pine,1.992*i+.23*sin(j*2),1+j*.134,-.976,.386,.275,.315)
   }
   ball(rock,grey,0,.211,0,.334,.284,.327)
   lathe(sack,timber,[[0,.147],[.104,.246],[.414,.167],[.478,.093],[.551,.141]],27,15)
   post(sack,red,0,.473,0,.111,.041)
   for(let o of [path,paw,sack,rock])batch(o)
   let targetX=1
   animate=({state:f,frame,ending},t)=>{
    paw.visible=frame>=2&&!ending;path.visible=frame>=4
    paw.rotation.y=f.season===2?.51:-.047
    sack.visible=frame<4;sack.position.set(f.bag?-1.279:1.235,.017,.567)
    const x=f.bag?-.768:.899
    targetX=mix(targetX,x,.046)
    fox.root.position.set(targetX,.011,.129)
    fox.root.rotation.y=f.bag?-.81:.54
    fox.pose(t,ending===2?'rest':Math.abs(targetX-x)>.114?'walk':frame===3?'sniff':'idle')
    rock.visible=ending!==2
   }
  }else if(n===18){
   const dog=companion(g,'dog');dog.root.scale.setScalar(1.875)
   const trace=group(g)
   for(let j=0;j<6;j++){
    let x=-1.406+j*.413,z=.584+.125*sin(2.86*j)
    ball(trace,gold,x,.089,z,.071,.006,.079)
    for(let k=-1;k<=1;k++)ball(trace,gold,x+.109-.018*Math.abs(k),.09,z+k*.065,.031,.006,.027)
   }
   batch(trace)
   const carpet=sheet(g,.669,.041,.329,1.92,1.789,rose)
   const ware=bowl(g);ware.scale.setScalar(3.08)
   ware.userData.broth.color.set(0x496883)
   const shoes=[-1,1].map(i=>{
    const o=group(g,-1.661,0,i*.377)
    ball(o,timber,0,.089,0,.408,.08,.14)
    post(o,bronze,-.237,.039,0,.083,.087)
    cord(o,gold,[.11,.143,.127],[.14,.245,0],[.11,.143,-.127])
    batch(o);return o
   })
   box(g,timber,0,.135,-1.471,4.51,.257,.514)
   for(let x of [-1.865,1.865])post(g,red,x,.643,-1.47,.146,1.282)
   let x=-.741
   animate=({state:f,frame,ending,trail},t)=>{
    trace.visible=!!trail&&frame>=2&&frame<=4
    const target=f.waited?.568:-.639
    x=mix(x,target,.055)
    dog.root.position.set(x,.087,-.082)
    dog.root.rotation.y=f.waited?.399:.778
    dog.pose(t,ending?'sleep':Math.abs(x-target)>.15?'walk':f.waited?'sniff':'alert')
    carpet.visible=!!f.mat
    carpet.position.x=ending===1?.22:.65
    ware.position.set(f.waited?1.096:.046,.093,1.11)
    shoes.forEach((o,i)=>{o.visible=i===0||frame>3;o.rotation.y=f.seen.includes('shoe')?.24:0})
   }
  }else if(n===19){
   let cage=group(g,-.85,.038,-.274),door=group(cage,-.412,.038,.677)
   post(cage,timber,0,.049,0,.821,.085)
   for(let j=2;j<17;j++){
    let a=TAU*j/18
    cord(cage,tea,[.747*sin(a),.082,.747*cos(a)],[.736*sin(a),1.11,.736*cos(a)],[0,1.644,0])
   }
   for(let h of [.175,1.13])mesh(cage,new T.TorusGeometry(.747,.024,8,36),bronze,0,h,0).rotation.x=PI*.5
   for(let i=0;i<6;i++)box(door,tea,i*.163,.613,0,.044,1.072,.042)
   for(let i of [.117,1.076])box(door,timber,.412,i,0,.869,.059,.054)
   const lock=group(door,.744,.478,.057)
   box(lock,bronze,0,0,0,.217,.196,.094)
   mesh(lock,new T.TorusGeometry(.069,.023,8,21),gold,0,.112,0)
   for(let o of [door,lock,cage])batch(o)
   let branches=[-.85,1.205].map((x,i)=>{
    const o=group(g,x,i?.711:.45,-.15)
    post(o,timber,0,0,0,.037,1.286).rotation.z=PI*.5
    if(i)post(o,timber,.38,-.353,0,.053,.741)
    batch(o);return o
   })
   let marks=Array.from({length:7},(_,i)=>{
    const o=group(g,.586+i*.191,0,.744+.11*sin(i))
    for(let j of [-1,1])ball(o,jade,j*.036,.033,0,.023,.041,.153).rotation.y=j*.426
    batch(o);return o
   })
   let oriole=bird(g);oriole.root.scale.setScalar(1.9)
   animate=({state:f,frame,ending},t)=>{
    let outside=f.seen.includes('out'),fly=ending===2
    cage.visible=!fly;lock.visible=!f.open;door.visible=!ending
    door.rotation.y=frame>=3?-1.455:0
    branches.forEach((o,i)=>o.visible=f.seen.includes(i?'out':'in'))
    oriole.root.visible=frame>=2
    oriole.root.position.set(fly?.815*sin(t*1.5):outside?1.15:-.877,fly?1.206+.24*sin(t*3):outside?.753:branches[0].visible?.492:.141,-.149)
    oriole.root.rotation.y=fly?cos(t*1.5)*1.186:outside?-.533:.511;oriole.pose(t,fly)
    marks.forEach(o=>o.visible=frame>=4)
   }
  }else if(n===20){
   let rabbit=companion(g,'rabbit');rabbit.root.scale.setScalar(2.913)
   const gate=group(g,-.197,0,-.548)
   for(let i=0;i<7;i++)box(gate,timber,.093+.189*i,.519,0,.154,1.054,.076)
   box(gate,bronze,.663,.439,0,1.392,.08,.119)
   post(g,timber,-.188,.663,-.544,.106,1.35)
   const grass=group(g,-1.23,0,-.909)
   for(let i=0;i<36;i++)ball(grass,i%2?jade:pine,.714*sin(4*i),.146,.314*cos(i),.053,.304,.072).rotation.z=sin(i)*.456
   const bean=group(g);ball(bean,grey,0,.109,0,.18,.129,.126);ball(bean,rice,.106,.177,.062,.048,.031,.029)
   const coffer=group(g,1.456,0,.672);box(coffer,timber,0,.19,0,.747,.368,.561);box(coffer,gold,0,.356,0,.768,.046,.587)
   for(let o of [gate,grass,bean,coffer])batch(o)
   let x=-.175
   animate=({state:f,frame,ending},t)=>{
    const target=f.stone?1.028:-.175
    x=mix(x,target,.081)
    gate.rotation.y=f.stone?1.46:0
    grass.visible=f.dream!==2||ending===1
    bean.position.set(ending===2?1.399:x,ending===2?.398:.02,ending===2?.678:.542-.723*x);bean.rotation.z=0
    coffer.visible=ending===2
    rabbit.root.position.set(ending?.433:-.893,.014,ending?-.176:.293)
    rabbit.root.rotation.y=ending?PI+.33:1.227
    rabbit.pose(t,ending?'walk':f.stone?'alert':'push')
   }
  }

  if(n===21){
   const pages=[-1,1].map((i,j)=>{
    let a=letter(g,i*.946,.106,.513,i>0?paper:tea)
    box(a,j?slate:red,.36,.031,.264,.589,.022,.067)
    batch(a);return a
   })
   const spoon=group(g)
   ball(spoon,bronze,0,0,0,.157,.041,.236);box(spoon,tea,0,.009,-.567,.106,.049,.931)
   batch(spoon)
   const lining=sheet(g,0,.046,.138,2.33,1.29,pine)
   for(let i of [-1,1])post(lining,vermillion,.129*i,.033,.131,.077,.026)
   const fold=sheet(g,0,.181,-.251,1.976,.754)
   let label=sign(g,'Hạ Lạc',0,.216,.49,1.38,.374);label.rotation.x=-PI/2;label.userData.live=true
   let p=0
   animate=({state:f,frame,ending},t)=>{
    const stack=frame>=3
    pages.forEach((o,i)=>{
     o.visible=frame<6||i===1
     o.position.set(stack?0:(i?1:-1)*.945,.104+i*.081,stack?.242+(f.peel&&frame===4?1.02:0):f.seen.includes(i?'new':'old')?-.587:.591)
     o.rotation.y=stack?.06*i:i?.132:-.093
    })
    lining.visible=frame===4
    spoon.visible=frame===3
    spoon.rotation.y=f.spoon?-1.29:-.294
    spoon.position.set(f.spoon?-.283:1.415,.289,f.spoon?.242:.395)
    fold.visible=frame>=6;p=mix(p,f.folded?PI:0,.082)
    fold.position.set(0,.239+.366*sin(p),.134-.376*cos(p));fold.rotation.x=p
    label.visible=ending===1
    label.position.y=.325
   }
  }else if(n===23){
   const papers=[-1,1].map((i,j)=>{
    let o=sheet(g,.563*i,.051,0,1.121,1.606)
    for(let k=0;k<13;k++)ball(o,tea,-i*.547+i*.398*sin(k*PI/12),.033,.407*cos(k*PI/12),.045,.009,.061)
    box(o,j?jade:rose,0,.052,-.617,.746,.019,.057);batch(o)
    return o
   })
   const packets=[-1,0,1].map((i,j)=>{
    let o=group(g,i*1.166,.015,.381)
    box(o,tea,0,.217,0,.848,.406,.617)
    for(let k of [-1,1])box(o,jade,.184*k,.221,0,.061,.431,.653)
    for(let k of [-1,1])cord(o,rose,[0,.413,0],[k*.211,.594,.125],[.019,.428,.05],[.112*k,.397,.377])
    batch(o);return o
   })
   let pot=group(g)
   lathe(pot,jade,[[0,.237],[.228,.413],[.441,.296],[.471,.243]],32,17)
   mesh(pot,new T.TorusGeometry(.246,.016,7,32),gold,0,.47,0).rotation.x=PI*.5
   mesh(pot,new T.TorusGeometry(.238,.014,7,32),gold,0,.02,0).rotation.x=PI*.5
   cord(pot,bronze,[-.34,.19,0],[-.579,.623,0],[0,.94,0],[.572,.63,0],[.342,.179,0])
   line(pot,jade,[[.349,.176,0],[.604,.286,0],[.713,.488,0]],.076)
   post(pot,bronze,0,.483,0,.278,.044);ball(pot,jade,0,.563,0,.105);batch(pot)
   let cloth=sheet(g,0,.066,-.418,1.26,1.23,rose)
   animate=({state:f,frame,ending})=>{
    papers.forEach((o,i)=>{
     o.visible=frame<4;o.position.x=(i?1:-1)*(f.seen.includes(i?'man':'lan')?1.438:.563)
     o.position.z=i?.536*(1-(f.fit||0)):0
    })
    packets.forEach((o,i)=>{
     o.visible=frame===4||ending===2;o.position.z=ending===2?0:i<(f.packet||0)?-.78:.455
     o.rotation.y=ending===2?(i-1)*.557:0
    })
    cloth.visible=frame>=5&&ending!==2
    pot.visible=ending===1;pot.position.set(0,.116,-.188)
   }
  }else if(n===24){
   const ten=Array.from({length:10},(_,i)=>{
    let o=bowl(g);o.scale.setScalar(2.35)
    o.position.set(.119+(i%5)*.575-1.312,.041,i<5?-.816:-.176)
    return o
   })
   const single=bowl(g);single.scale.setScalar(4.13)
   const letterHome=letter(g,0,.116,.775)
   const door=group(g,-.908,.008,-.149)
   for(let i=0;i<7;i++)box(door,timber,.157*i,.577,0,.143,1.144,.057)
   box(door,bronze,.478,.352,0,1.091,.073,.071);batch(door)
   const light=glow(g,0,.367,.21,1.14,0xffcb84,.84)
   const shirt=sheet(g,.034,.044,.803,1.895,1.15,slate)
   for(let i of [-1,1])box(shirt,paper,.307*i,.033,-.267,.081,.022,1.038).rotation.y=-i*.872
   batch( shirt )
   animate=({state:f,frame,ending})=>{
    ten.forEach(o=>o.visible=frame<4||ending===1)
    door.visible=frame===2;door.rotation.y=f.ear===3?0:.925
    light.visible=frame===2;light.position.set([0,1.624,-1.411,.956][f.ear||0],.32,[0,.216,.717,-.84][f.ear||0])
    single.position.set(f.flip?-1.607:0,f.flip?.06:.486,.709);single.rotation.z=f.flip?0:PI
    letterHome.visible=!!f.flip;shirt.visible=!!f.flip
    letterHome.position.x=shirt.position.x=ending===2?1.037:0
   }
  }else if(n===25){
   let pages=['Cảnh báo','Đổi trực','Địa phủ'].map((k,i)=>{
    let o=sheet(g,(i-1)*1.347,.073,.071,1.287,1.69)
    sign(o,k,0,.036,-.548,1.116,.349).rotation.x=-PI/2
    for(let j=0;j<4;j++)box(o,tea,0,.039,-.175+j*.132,.7+.173*cos(j),.008,.031)
    for(let s of [-1,1])post(o,vermillion,.089*s,.042,.522,.057,.015)
    batch(o);return o
   })
   const cards=['Sầm Nghĩa','Lương Hựu'].map((k,i)=>{
    let o=sheet(g,(i?1:-1)*.761,.071,.238,1.347,.891,timber)
    const label=sign(o,k,0,.04,0,1.163,.419);label.rotation.x=-PI/2
    return {o,label}
   })
   const dish=bowl(g);dish.scale.setScalar(3.56);dish.position.set(.851,.026,-.812)
   animate=({state:f,frame,ending})=>{
    pages.forEach((o,i)=>{
     o.visible=frame<5&&(frame!==3||i<2)
     o.position.set(frame===3&&!f.split?0:(i-1)*1.347,.062+i*.077,frame===2&&f.rows?.length>i?-.572:.297)
    })
    cards.forEach(({o,label},i)=>{
     o.visible=frame>=5;label.visible=!i||!!f.card
     o.rotation.y=i&&ending===2?.771:0
    })
    dish.visible=!!f.card
   }
  }

  if(n===26){
   const gifts=[-1,0,1,2].map((i,j)=>{
    const o=group(g,j===3?0:i*1.333,0,j===3?.784:-.736)
    box(o,timber,0,.266,0,1.121,.474,.86)
    const lid=group(o,0,.532,-.427)
    box(lid,[slate,red,rose,jade][j],0,0,.43,1.16,.107,.904)
    box(lid,gold,0,.052,.435,.076,.041,.913)
    for(let s of [-1,1])cord(lid,gold,[0,.075,.43],[.202*s,.242,.387],[0,.101,.411])
    if(j===3)o.scale.setScalar(.786)
    batch(lid);batch(o);return {o,lid}
   })
   const wood=group(g,0,.12,.12)
   ball(wood,tea,0,.369,0,.642,.377,.369)
   ball(wood,tea,.475,.682,.033,.281,.299,.263)
   ball(wood,ink,.583,.761,.261,.041)
   const bits=[group(wood),group(wood),group(wood)]
   ball(bits[0],bronze,.81,.676,.047,.22,.08,.104)
   for(let s of [-1,1])for(let i=0;i<6;i++){
    ball(bits[1],i%2?bronze:tea,-.387-i*.074,.516+.057*i,s*(.275+.105*i),.511,.077,.139).rotation.z=-.375
   }
   mesh(bits[2],new T.TorusGeometry(.163,.067,7,28),timber,.071,.023,.087)
   for(let o of [wood,...bits])batch(o)
   const bench=sheet(g,0,.073,0,3.311,1.865,timber)
   animate=({state:f,frame,ending},t)=>{
    gifts.forEach(({o,lid},i)=>{o.visible=frame<3;lid.rotation.x=f.peek===i+1?-1.319:0})
    wood.visible=frame>=3;wood.rotation.y=ending?.43*sin(t):.096
    wood.position.x=ending===2?-.663:0
    bits.forEach((o,i)=>o.visible=f.carve>i)
    bench.visible=frame>=3
   }
  }else if(n===27){
   const tags=['Nhà','Vườn','Ngã rẽ'].map((v,i)=>{
    const o=sheet(g,(i-1)*1.21,.066,1,1.137,.703,[slate,rose,tea][i])
    sign(o,v,0,.033,0,1.021,.324).rotation.x=-PI/2
    return o
   })
   let board=group(g,1.404,0,-.644)
   post(board,timber,0,.48,0,.072,1)
   sign(board,'Chỗ hỏi',0,1.076,.111,1.087,.414)
   let wagon=group(g,0,.219,-.524)
   box(wagon,timber,0,.146,0,1.132,.349,.663)
   for(let j of [-1,1])for(let i of [-1,1])post(wagon,ink,i*.334,0,j*.323,.227,.067).rotation.x=PI/2
   const greens=group(g,0,0,-.6)
   for(let j=0;j<18;j++)ball(greens,j%2?jade:pine,(j%6)*.285-.71,.111,.23*Math.floor(j/6),.083,.253,.103).rotation.z=sin(j)*.368
   const e=letter(g,0,.087,-.527)
   batch(greens);batch(wagon);batch(board)
   animate=({state:f,frame,ending})=>{
    tags.forEach((o,i)=>o.position.z=f.card===i+1?.474:1.114)
    board.visible=ending?ending===1:f.card!==3
    wagon.visible=frame<=2;wagon.position.x=f.road===1?-1.357:.137
    greens.visible=f.card===2;e.visible=ending===2
   }
  }else if(n===28){
   const pages=group(g,0,.117,.906)
   for(let i of [-1,1])sheet(pages,i*.849,0,-.953,1.657,1.898)
   const marks=group(pages)
   for(let i=0;i<6;i++)box(marks,slate,-1.424+i*.224,.043,-.911,.074,.026,.584+.211*sin(i))
   cord(marks,ink,[-1.482,.057,-1.314],[-.927,.055,-1.478],[-.223,.067,-1.139])
   for(let i of [-1,1])ball(marks,timber,1.079+i*.195,.057,-1.163,.163,.034,.365).rotation.y=i*.217
   for(let j=0;j<5;j++)ball(marks,slate,.326+j*.083,.061,-.613,.041,.029,.109+.071*sin(.8*j))
   const frameG=group(g,0,.813,-.34)
   box(frameG,timber,0,0,0,3.344,1.538,.105)
   box(frameG,paper,0,0,.059,3.19,1.403,.019)
   const strokes=[]
   for(let j=0;j<6;j++){
    let o=group(frameG)
    if(j<2){
     if(j===0)mesh(o,new T.TorusGeometry(.303,.048,6,30),red,-1.107,.144,.101)
     else cord(o,red,[-1.424,.166,.101],[-1.082,.511,.101],[-.717,.144,.101])
    }else if(j<4){
     cord(o,pine,[-1.151,-.257,.109],[-.557,j===2?-.217:.226,.109],[.049,-.281,.109],[.706,.006,.109])
    }else if(j===4){
     ball(o,vermillion,.969,.176,.116,.288,.132,.054);ball(o,ink,1.115,.209,.174,.029)
     for(let s of [-1,1])ball(o,vermillion,.641,.179+s*.061,.131,.159,.058,.033).rotation.z=-s*.563
    }else lamp(o,.846,.103,.189,true,.198)
    batch(o);strokes.push(o)
   }
   batch(marks);batch(frameG)
   const flame=group(g,-2.076,.693,.579);lamp(flame,0,0,0,true,.228)
   let rot=PI
   animate=({state:f,frame,ending},t)=>{
    pages.visible=frame<4;pages.rotation.x=(f.light||0)*.174
    marks.visible=!!f.seen.includes('light')||f.light===2
    frameG.visible=frame>=4
    rot=mix(rot,f.flipped?0:PI,.081)
    frameG.rotation.y=rot;frameG.rotation.x=ending===2?-1.04:-.427
    strokes.forEach((o,i)=>o.visible=frame===4?i%2===0:f.strokes?.[Math.floor(i/2)]===i%2)
   }
  }
  if(n===29){
   const pool=group(g)
   post(pool,jade,0,.18,0,.507,.316);post(pool,waterInk,0,.341,0,.472,.012)
   mesh(pool,new T.TorusGeometry(.469,.041,9,36),gold,0,.361,0).rotation.x=PI*.5
   const fish=group(pool,0,.353,0)
   ball(fish,vermillion,0,0,.162,.178,.048,.062)
   for(let i of [-1,1])ball(fish,gold,.166,0,.162+i*.026,.091,.031,.029).rotation.y=-i*.51
   const card=sheet(g,0,.09,.09,.819,1.167,tea)
   sign(card,'Thẻ lớp',0,.047,-.112,.741,.243).rotation.x=-PI/2
   const board=group(g)
   post(board,timber,0,.374,0,.067,.714)
   let label=sign(board,'Bánh',0,.722,0,1.211,.377)
   let newSign=sign(board,'Ngồi đâu cũng được',0,.741,0,2.11,.393)
   const string=group(g)
   for(let i=0;i<3;i++){
    const p=sheet(string,i*.201-.211,.063+i*.061,.091,1.16,1.63)
    p.rotation.y=(i-1)*.466
   }
   const loops=group(g)
   for(let s of [-1,1])cord(loops,vermillion,[s*.891,.292,.832],[0,.317,.091],[s*.511,.369,-.477],[s*.625,.347,.09],[0,.325,.091])
   const path=group(g),bend=group(g)
   cord(path,gold,[-2,.024,.063],[0,.024,.063],[2,.024,.063])
   cord(bend,gold,[-2,.024,.063],[-.819,.024,.991],[.819,.024,.991],[2,.024,.063])
   const teaSet=group(g,0,.047,.029)
   lathe(teaSet,jade,[[0,.21],[.214,.427],[.542,.234]],28,11)
   post(teaSet,tea,0,.561,0,.246,.056);ball(teaSet,bronze,0,.616,0,.096)
   line(teaSet,jade,[[.29,.276,0],[.521,.327,0],[.691,.511,0]],.071)
   cord(teaSet,bronze,[-.31,.34,0],[-.574,.76,0],[0,.991,0],[.391,.433,0])
   for(let o of [fish,pool,board,loops,path,bend,teaSet])batch(o)
   animate=({state:f,frame,ending},t)=>{
    let count=['fish','class','shop'].filter(k=>f.seen.includes(k)).length
    ;[pool,card,board].forEach((o,i)=>{
     o.visible=frame===2||!!ending&&i===2
     o.position.set(ending?0:(i-1)*1.297,.074,ending?-.238:i===count&&f.put?.071:i<count?-1.045:.91)
    })
    newSign.visible=!!ending;label.visible=!ending
    fish.rotation.y=t
    loops.visible=string.visible=frame===1||frame===3;loops.scale.x=f.knot?1.765:1
    path.visible=frame===2&&!f.put;bend.visible=frame===2&&f.put
    teaSet.visible=frame===4||ending===2;teaSet.position.x=ending?1.512:0
   }
  }else if(n===30){
   const piles=Array.from({length:12},(_,i)=>{
    const o=group(g,(Math.floor(i/4)-1)*1.208,.216+i%4*.396,-.179)
    box(o,i%2?tea:timber,0,0,0,.972,.365,.747)
    for(let s of [-1,1])box(o,bronze,s*.301,0,0,.049,.393,.764)
    box(o,paper,.031,.021,.381,.424,.216,.017);batch(o)
    return o
   })
   const ship=group(g);box(ship,waterInk,0,.014,0,4.191,.03,2.84)
   for(let j=0;j<9;j++)box(ship,timber,0,.067,-1.19+j*.304,1.383,.045,.28)
   for(let s of [-1,1])post(ship,timber,s*.689,.469,.851,.063,.953)
   batch(ship)
   let page=group(g)
   sheet(page,0,0,0,2.379,1.761)
   for(let i=0;i<3;i++)box(page,ink,0,.042,-.444+i*.363,1.869,.019,.026)
   sign(page,'Đa tạ thầy',0,-.044,0,1.976,.518).rotation.x=PI/2
   let seal=post(page,vermillion,.683,.051,.617,.116,.039)
   seal.userData.live=true
   const dish=bowl(g);dish.scale.setScalar(4.078);dish.position.set(.075,.05,.083)
   let chop=group(g,1,.072,0)
   for(let j=0;j<2;j++)box(chop,tea,j*.115,0,0,.056,.049,1.373)
   batch(chop)
   let a=0
   animate=({state:f,frame,ending})=>{
    const layers=[[2,4,3],[3,3,3],[4,1,4],[3,3,3]][f.stack||0]
    piles.forEach((o,i)=>{
     o.visible=frame<=3&&!(frame===2&&f.shift)&&i%4<layers[Math.floor(i/4)]
     o.rotation.y=f.stack===3?(i%2?-.39:.39):0
    })
    page.visible=frame===4||frame===5||!!ending
    a=mix(a,ending?0:f.back?PI:0,.121)
    page.rotation.z=a;page.position.y=.084+1.188*sin(a)
    page.scale.x=ending===2?.183:1;seal.visible=ending===1
    ship.visible=frame===2&&!!f.shift
    dish.visible=chop.visible=frame>=6&&!ending
   }
  }

  batch(g);return {g,animate}
 }
 return {root,render(menu,t,view){
  if(!sets.has(menu.id))sets.set(menu.id,make(menu.id))
  for(const [id,item] of sets)item.g.visible=id===menu.id
  sets.get(menu.id).animate(menu,t)
  view([.365,4.205,4.316],[0,.483,.017],46)
 }}
}
