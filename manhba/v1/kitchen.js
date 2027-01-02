import {T,V,mesh,group,ball,lit,lathe,line,sin,cos,TAU,PI,smooth,batch,clamp,mix} from './form.js'
import {glow} from './land.js'
const glaze=lit(0x24555a,{specular:0x735947,shininess:39}),edge=lit(0xd3934e,{specular:0x7e5837,shininess:29})
const char=lit(0x3c2d35),lotus=lit(0xffdfa1),hole=lit(0xcb723e),leaf=lit(0x7d994a),flower=lit(0xef9654)
const ring=(g,m,h,r,b)=>{const f=mesh(g,new T.TorusGeometry(r,b,8,52),m,0,h,0);f.rotation.x=PI/2;return f}
function bronzePot(g){
 lathe(g,char,[[0,.169],[.016,.173],[.05,.138],[.086,.126]],36,14)
 lathe(g,glaze,[[.071,.111],[.115,.197],[.192,.233],[.249,.212],[.272,.228]],48,18)
 for(const h of [.018,.085,.25,.272])ring(g,edge,h,h<.09?.15:h===.25?.214:.227,.008)
 for(let side of [-1,1]){
  line(g,edge,[[.208*side,.239,0],[.292*side,.281,0],[.31*side,.2,0],[.227*side,.173,0]],.018,20,9)
 }
 for(let i=0;i<24;i++){
  const a=i*PI/12
  const pearl=ball(g,edge,.232*cos(a),.199,.232*sin(a),.009,.024,.009)
  pearl.rotation.x=cos(a)*.55;pearl.rotation.z=sin(a)*.55
 }
 batch(g)
}
function slice(p,x,z){
 const g=group(p,x,0,z)
 ball(g,lotus,0,0,0,.046,.012,.047)
 for(let j=0;j<7;j++){
  const a=j*TAU/7
  ball(g,hole,sin(a)*.027,.008,cos(a)*.027,.006,.003,.008)
 }
 batch(g);return g
}
export function kitchen(env){
 const stove=group(env,.15,.813,-4.95),g=group(stove)
 bronzePot(g)
 const broth=lit(0xefa855,{specular:0xaabadd,shininess:59,emissive:0x8d3712})
 const liquid=ball(stove,broth,0,.247,0,.214,.017,.214)
 const garnish=group(stove,0,.263,0)
 const slices=[slice(garnish,.087,.038),slice(garnish,-.108,.074),slice(garnish,-.038,-.095)]
 for(let i=0;i<18;i++){
  const a=i*2.4,r=.079+.098*sin(.63*i)**2
  ball(garnish,i%3?leaf:flower,r*sin(a),.001,r*cos(a),.011,.005,.023).rotation.y=a
 }
 batch(garnish)
 const variants=[group(stove,0,.263,0),group(stove,0,.263,0),group(stove,0,.263,0)]
 const rind=lit(0xb96d2e),ginger=lit(0xffca65),green=lit(0x355635),stem=lit(0xbacd62)
 for(let j=0;j<14;j++){
  const a=j*2.4,r=.047+.121*Math.sqrt(j/14),x=r*cos(a),z=r*sin(a)
  ball(variants[0],lotus,x,0,z,.019,.014,.016).rotation.y=a
  ball(variants[0],hole,x,.013,z,.004,.002,.004)
  if(j%2){
   ball(variants[1],rind,x,0,z,.044,.01,.024).rotation.y=a
   ball(variants[1],ginger,x,.004,z,.042,.009,.022).rotation.y=a
  }
  ball(variants[2],j%3?green:leaf,x,0,z,.014,.006,.039).rotation.y=a
  ball(variants[2],stem,x,.005,z,.0015,.002,.031).rotation.y=a
 }
 variants.forEach(batch)
 const bubbles=Array.from({length:22},(_,i)=>ball(stove,lotus,.174*sin(i*2.4),.263,.174*cos(i*2.4),.01))
 const steam=Array.from({length:7},()=>glow(stove,0,.28,0,.23,0xffddaf,.27))
 const fire=glow(stove,0,.049,.077,.87,0xff8431,.8)
 const ladle=group(env),wood=lit(0x723b28)
 lathe(ladle,wood,[[-1,.01],[-.31,.009],[.03,.013],[.32,.015],[.37,.011]],16,12)
 for(let i=0;i<3;i++)ring(ladle,edge,.235+i*.042,.015,.007)
 const scoop=group(env)
 lathe(scoop,edge,[[-.026,.021],[-.013,.052],[0,.058]],24,10)
 const drop=ball(scoop,broth,0,-.002,0,.057,.008,.057)
 let turn=0
 const axis=V(0,1,0),dir=V()
 return (q,dt,reading,right,focus,position,narrow)=>{
  const s=q.s.trip,k=s.key,t=q.time
  const here=stove.visible=s.scene==='A15'||s.scene==='H09'
  ladle.visible=scoop.visible=k==='stir'&&reading
  if(!here)return
  const old=s.scene==='H09'
  stove.scale.setScalar(old?1.99:1)
  stove.position.set(old?1.23:.15,.813,old?-5.65:-5.077)
  const heat=old?.63:k==='heat'?q.value*.01:s.heat?.56:.09
  const stock=old||s.pot||k==='stir'
  garnish.visible=stock&&!q.shift
  broth.color.set(q.shift&&stock?[0xffdea4,0xd8702d,0x93ae64][q.shift.recipe]:stock?0xf0b967:0x758b88)
  broth.emissiveIntensity=heat+.13
  fire.material.opacity=clamp(heat*(1.5+.22*sin(7*t)))
  turn=k==='stir'?mix(turn,q.value*PI*.5,1-Math.exp(-dt*8)):0
  liquid.position.y=.247+.002*sin(8*t)
  garnish.rotation.y=turn+.17*sin(t)
  variants.forEach((o,i)=>{o.visible=!!q.shift&&stock&&q.shift.recipe===i;o.rotation.y=garnish.rotation.y})
  slices.forEach((o,i)=>{o.position.y=.004*sin(t*3.5+i);o.rotation.z=.14*sin(t+i)})
  bubbles.forEach((o,i)=>o.scale.setScalar(.012*heat*(1+sin(t*(2+heat*7)+i*2))))
  steam.forEach((o,i)=>{
   const f=(.6*t+i/7)%1
   o.position.set(.083*sin(i+f*3),.274+.36*f,.069*cos(i+f*2))
   o.material.opacity=heat*.55*sin(f*PI)
  })
  if(!reading||old)return
  const serve=k==='stir'&&s.reply?smooth(q.elapsed/1.28):0
  if(k==='stir'){
   scoop.position.copy(stove.position).add(V(.104*cos(turn),.261+.014*sin(turn),.104*sin(turn)))
   scoop.position.lerp(V(-.34,.959,-5.064),serve)
   scoop.position.y+=.21*sin(serve*PI)
   scoop.rotation.z=1.21*smooth((serve-.73)*4)
   drop.visible=serve<.89
   dir.copy(right).sub(scoop.position)
   ladle.position.copy(right);ladle.scale.y=dir.length()
   ladle.quaternion.setFromUnitVectors(axis,dir.normalize())
  }
  focus.set(.084-.31*serve,.955,-5.007)
  position.copy(focus).add(V(narrow?-.48:-.66,narrow?1.19:1.015,-.41))
 }
}
