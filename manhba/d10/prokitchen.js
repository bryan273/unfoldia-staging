import {T,V,mesh,group,ball,lit,flat,lathe,line,sin,cos,TAU,PI,smooth,batch,clamp,mix} from './proform.js'
import {glow} from './proland.js'
const darkBronze=new T.MeshStandardMaterial({color:0x362a23,metalness:.46,roughness:.48})
const patina=new T.MeshStandardMaterial({color:0x27423e,metalness:.36,roughness:.54})
const edge=new T.MeshStandardMaterial({color:0x7e623f,metalness:.50,roughness:.44})
const char=lit(0x2b2025),ember=flat(0xff7d34,{transparent:true,opacity:.68}),lotus=lit(0xffdfa1),hole=lit(0xcb723e),leaf=lit(0x7d994a),flower=lit(0xef9654)
const ring=(g,m,h,r,b)=>{const f=mesh(g,new T.TorusGeometry(r,b,8,52),m,0,h,0);f.rotation.x=PI/2;return f}
function bronzePot(g){
 lathe(g,char,[[0,.176],[.018,.182],[.052,.146],[.075,.134]],36,12)
 mesh(g,new T.CircleGeometry(.125,28),ember,0,.022,0).rotation.x=-PI/2
 glow(g,0,.042,0,.52,0xff7a30,.52)
 for(let i=0;i<3;i++){
  const a=i*TAU/3+PI/6,sx=sin(a),cz=cos(a)
  line(g,darkBronze,[[.162*sx,.015,.162*cz],[.198*sx,.065,.198*cz],[.195*sx,.128,.195*cz]],.021,12,8)
  ball(g,edge,.162*sx,.016,.162*cz,.026,.016,.026)
  ball(g,edge,.195*sx,.096,.195*cz,.024,.014,.024)
 }
 lathe(g,darkBronze,[[.068,.116],[.106,.192],[.174,.242],[.226,.234],[.252,.212],[.272,.232]],48,18)
 lathe(g,patina,[[.118,.199],[.172,.243],[.215,.238]],48,6)
 for(const [h,r,b] of [[.018,.168,.009],[.088,.168,.007],[.148,.235,.007],[.218,.236,.007],[.25,.214,.008],[.272,.231,.009]])ring(g,edge,h,r,b)
 for(let i=0;i<8;i++){
  const a=i*TAU/8
  const rib=mesh(g,new T.BoxGeometry(.014,.082,.024),edge,.236*cos(a),.184,.236*sin(a))
  rib.rotation.y=-a
 }
 for(let side of [-1,1]){
  line(g,edge,[[.212*side,.244,0],[.304*side,.296,0],[.315*side,.204,0],[.232*side,.165,0]],.018,22,10)
  ball(g,darkBronze,.295*side,.288,0,.021)
 }
 for(let i=0;i<24;i++){
  const a=i*PI/12
  const pearl=ball(g,edge,.239*cos(a),.202,.239*sin(a),.009,.022,.009)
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
 const broth=lit(0x4a948e,{specular:0xbefcf1,shininess:86,emissive:0x1b4e4c,transparent:true,opacity:.91})
 const liquid=ball(stove,broth,0,.247,0,.214,.017,.214)
 const spiritAura=mesh(stove,new T.RingGeometry(.075,.192,48),flat(0x88f4e2,{transparent:true,opacity:.26,depthWrite:false}),0,.262,0)
 spiritAura.rotation.x=-PI/2;spiritAura.userData.live=true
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
 const moteMat=flat(0x9af9e6,{transparent:true,opacity:.72,depthWrite:false}),amberMote=flat(0xffcc7c,{transparent:true,opacity:.72,depthWrite:false})
 const bubbles=Array.from({length:22},(_,i)=>ball(stove,i%3?moteMat:amberMote,.164*sin(i*2.4),.266,.164*cos(i*2.4),.008))
 const steam=Array.from({length:7},(_,i)=>glow(stove,0,.28,0,.24,i%2?0x84f5e4:0xffd8a4,.29))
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
  broth.color.set(q.shift&&stock?[0x7ed4c6,0xc97e3b,0x5f8f6b][q.shift.recipe]:stock?0x58a69e:0x3f5e62)
  broth.emissive.set(q.shift&&stock?[0x205d56,0x733210,0x1d4732][q.shift.recipe]:stock?0x1f5552:0x132629)
  broth.emissiveIntensity=heat+.24
  spiritAura.rotation.z=turn+.28*t
  spiritAura.material.opacity=(stock?.22:.08)+.08*heat+.04*sin(t*3)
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
