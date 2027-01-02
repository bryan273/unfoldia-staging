import {T,V,group,mesh,box,ball,lit,flat,line,lathe,batch,canvas,TAU,PI,sin,cos,smooth} from './proform.js'
import {glow,shadow} from './proland.js'

const gilt=lit(0xbd9756),paper=lit(0xe4cda0),linen=lit(0x63839a),silk=lit(0x366080)
const blue=lit(0x86d6df),lace=lit(0xe6d1a1),peach=lit(0xef9b68)
const green=lit(0x438478),ivory=lit(0xc2e1de),cherry=lit(0xaf3b45),dark=lit(0x473039)
function knots(p,x,y,z){
 const g=group(p,x,y,z)
 for(const i of [-1,1]){
  const loop=mesh(g,new T.TorusGeometry(.021,.005,7,24),blue,.023*i,0,0)
  loop.scale.y=.69
  line(g,blue,[[0,0,0],[i*.017,-.028,0],[i*.013,-.065,.004]],.0035)
 }
 ball(g,gilt,0,0,.001,.009)
 batch(g)
}
function coat(p){
 const g=group(p)
 box(g,linen,0,-.12,0,.31,.37,.026)
 for(const side of [-1,1]){
  const arm=group(g,.143*side,.013,0)
  arm.rotation.z=side*-.24
  box(arm,linen,side*.114,0,0,.235,.115,.026)
  if(side===1)box(arm,silk,.214,0,0,.036,.125,.031)
  else for(let j=0;j<6;j++)line(arm,blue,[[-.21,.035-j*.014,.019],[-.24,.023-j*.014,.025],[-.25,.011-j*.014,.026]],.002)
  batch(arm)
 }
 box(g,silk,0,-.287,0,.314,.04,.031)
 line(g,lace,[[-.091,.066,.021],[.097,-.064,.021],[.119,-.288,.021]],.011)
 line(g,lace,[[.078,.063,.023],[0,.009,.022]],.008)
 knots(g,.245,-.018,.041)
 batch(g)
}
function paperKite(g){
 const bamboo=lit(0xb99255)
 for(let side of [-1,1]){
  const panel=new T.BufferGeometry()
  panel.setAttribute('position',new T.Float32BufferAttribute([0,.218,.003,.245*side,.026,0,0,-.204,.003],3))
  panel.computeVertexNormals()
  mesh(g,panel,side<0?paper:peach)
  const tip=.237*side
  line(g,bamboo,[[tip,0,.01],[0,.026,.028],[-tip,0,.01]],.005)
  ball(g,cherry,.106*side,.057,.012,.045,.058,.004)
  ball(g,gilt,.106*side,.057,.017,.021,.025,.003)
  line(g,cherry,[[0,-.15,0],[side*.066,-.29,.036],[side*.036,-.408,.018],[side*.11,-.54,.053]],.01)
 }
 box(g,dark,0,0,.012,.01,.433,.012)
 box(g,paper,0,-.094,.021,.14,.096,.018)
 ball(g,cherry,0,-.094,.031,.014,.014,.002)
 batch(g)
}
function herb(p,side){
 const g=group(p,side*.68,.38,-5.01)
 lathe(g,green,[[-.38,.134],[-.27,.165],[-.07,.19],[.01,.223],[.043,.204]])
 box(g,dark,0,.001,0,.283,.064,.283)
 line(g,green,[[0,0,0],[-.04,.21,0],[0,.43,0]],.012)
 for(let i=0;i<3;i++){
  const a=TAU*i/3+.96
  const leaf=ball(g,ivory,.096*sin(a),.19+i*.064,.096*cos(a),.049,.016,.142)
  leaf.rotation.order='YXZ'
  leaf.rotation.set(-.45,a,0)
 }
 const flower=group(g,0,.468,0)
 for(let i=0;i<12;i++){
  const a=i*TAU/12
  const petal=ball(flower,side===1?paper:cherry,sin(a)*.07,0,cos(a)*.07,.037,.022,.083)
  petal.rotation.order='YXZ'
  petal.rotation.set(side===1?-.23:-1.25,a,0)
 }
 ball(flower,gilt,0,.018,0,.048)
 batch(g);batch(flower)
 return flower
}
function sealPage(){
 return canvas(400,570,c=>{
  c.fillStyle='#e2ca95';c.fillRect(0,0,400,570)
  c.fillStyle='#442a21';c.textAlign='center';c.font='48px STKaiti,serif'
  c.fillText('拘 魂 牒',200,92)
  c.lineWidth=3;c.strokeStyle='#97573b';c.strokeRect(25,25,350,520)
  c.font='32px STKaiti,serif';c.fillText('姓 名',105,211)
  c.fillRect(155,225,169,2);c.fillText('時 辰',105,334);c.fillText('子 時',228,334)
  c.strokeStyle=c.fillStyle='#aa3f30';c.lineWidth=7
  c.strokeRect(243,406,87,87);c.fillText('印',286,461)
 })
}
export function keepsakes(p){
 const cord=group(p,-2.59,.53,-5.97)
 for(let i=0;i<12;i++){
  const loop=mesh(cord,new T.TorusGeometry(.065,.004,6,28),blue,0,i*.005,0)
  loop.rotation.x=PI/2;loop.rotation.y=i*.024
 }
 line(cord,blue,[[0,.036,.01],[.12,0,.11],[.149,-.05,.109],[.165,-.177,.104]],.0035)
 knots(cord,.161,-.161,.114);batch(cord)
 const jacket=group(p,2.74,1.47,-7.91)
 box(jacket,dark,0,.091,0,.9,.027,.03)
 box(jacket,dark,-.434,-.66,-.015,.034,1.53,.04)
 box(jacket,dark,.434,-.66,-.015,.034,1.53,.04)
 coat(jacket);batch(jacket)
 const tea=group(p,-2.58,.5,-6.12)
 lathe(tea,paper,[[0,.063],[.03,.117],[.084,.15],[.1,.148]],32,12,([x,y,z],a)=>[x,y-.041*smooth(1-Math.abs(a-.47)/.25)*smooth(y/.09),z])
 line(tea,silk,[[-.114,.035,.036],[0,.034,.111],[.112,.036,.047]],.006)
 const base=mesh(tea,new T.CircleGeometry(.064,42),linen)
 base.rotation.x=-PI/2
 const seal=canvas(180,180,c=>{
  c.fillStyle='#d8c192';c.fillRect(0,0,180,180)
  c.fillStyle='#2e4756';c.font='118px STKaiti,serif';c.textAlign='center'
  c.fillText('兄',90,133)
  c.lineWidth=7;c.strokeStyle='#6d4c36';c.beginPath();c.arc(90,90,80,0,TAU);c.stroke()
 })
 const mark=mesh(tea,new T.CircleGeometry(.063,42),flat(0xffffff,{map:seal}),0,-.001,0)
 mark.rotation.x=PI/2
 const kite=group(p,-2.49,1.14,-6.09)
 paperKite(kite)
 const garden=group(p)
 herb(garden,-1)
 const flower=herb(garden,1)
 const writ=group(p,.07,1.25,-5.66)
 box(writ,paper,0,0,0,.31,.445,.008)
 mesh(writ,new T.PlaneGeometry(.31,.445),flat(0xffffff,{map:sealPage()}),0,0,.005)
 for(const sign of [-1,1])box(writ,gilt,0,sign*.222,0,.36,.014,.012)
 batch(writ)
 const star=glow(p,0,0,0,.53,0x63ecff,.58)
 const chips=group(p)
 for(let i=0;i<3;i++){
  const coin=group(chips,.12*i-.12,.911,-5.81)
  for(let n=0;n<=i;n++)mesh(coin,new T.TorusGeometry(.04,.013,6,24),gilt,0,n*.018,0).rotation.x=PI/2
  batch(coin)
 }
 return (q,reading,focus,position)=>{
  const s=q.s.trip,k=s.key,t=q.time
  cord.visible=s.scene==='A06'&&(!s.thread||k==='thread')
  jacket.visible=['A06','A07','A08'].includes(s.scene)
  garden.visible=s.scene==='A10';flower.visible=!s.harvest
  flower.rotation.y=t*.48
  chips.visible=s.scene==='A12'&&s.coins>0
  tea.visible=s.scene==='A17'
  tea.position.set(-2.58,.495,-6.12)
  if(k==='proof'){
   tea.rotation.x=-1.64*smooth(q.elapsed/.71)*Number(s.reply)
   tea.position.y+=.143*smooth(q.elapsed/.61)*Number(s.reply)
  }else if(k==='pair'){
   tea.rotation.x=0;tea.position.set(-3.04,.815,-2.485)
  }else tea.rotation.x=0
  kite.visible=s.scene==='A21'&&(!s.outcome||s.outcome==='stay')
  const depart=k==='decision'&&s.outcome==='fly'
  kite.visible||=depart
  if(depart){
   const f=smooth(q.elapsed/3.41)
   kite.position.set(.27-.45*f,1.31+f*1.74,-4.14+7.79*f)
   kite.rotation.y=PI+.24*sin(t*2.88)
   kite.rotation.z=.2+.14*sin(t*2.3)
  }else{
   kite.position.set(s.outcome==='stay'?3.66:-2.49,s.outcome==='stay'?1.6:1.14,s.outcome==='stay'?-6.56:-6.09)
   kite.rotation.z=0
  }
  kite.rotation.y=.18*sin(t*.69)
  writ.visible=k==='writ'||k==='seal'
  writ.position.set(k==='writ'?-.63:.01,1.24+.019*sin(t*2),k==='writ'?-5.78:-5.39)
  writ.rotation.y=.15
  const object=({thread:cord,coat:jacket,proof:tea,string:kite,seal:writ,writ})[k]
  star.visible=!!object&&object.visible&&k!=='seal'&&k!=='writ'
  if(!reading&&!star.visible)return
  if(star.visible)star.position.copy(object.position).add(V(0,.081,.02))
  if(!reading)return
  if(k==='pair'){
   // Keep the outer rims in frame on tall phones, including 9:20.
   const narrow=q.aspect<.81
   focus.set(-3.17,.76,-2.70)
   position.set(narrow?-3.17+Math.max(1.36,.89/q.aspect):-2.24,narrow?1.85:1.52,-2.70)
  }
  if(k==='decision'&&s.outcome==='stay'){
   focus.set(3.15,1.03,-7.32);position.set(2.91,1.53,-4.68)
  }
  if(depart){
   focus.copy(kite.position);focus.y-=.23
   position.copy(focus).add(V(.45,.02,-1.65))
  }
  if(k==='harvest'){
   position.set(.03,1.47,q.aspect<.81?-.41:-2.46);focus.set(.02,.38,-5.04)
  }
  if(object?.visible){
   focus.copy(object.position)
   const dist=k==='thread'||k==='proof'?.69:1.47
   position.copy(focus).add(V(.19,dist*.36,dist*(q.aspect<.81?1.31:1)))
   focus.y-=dist*.14
  }
 }
}
