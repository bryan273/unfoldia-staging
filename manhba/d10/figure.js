import {T,V,C,grid,mesh,group,ball,box,lathe,lit,flat,canvas,batch,rows,clamp,mix,smooth,TAU,PI,exp,abs,pow,sqrt,sin,cos,line,rng} from './form.js'
export function pendant(p,gold,jade){
 let g=group(p)
 mesh(g,new T.TorusGeometry(26,8,12,48),jade)
 mesh(g,new T.TorusGeometry(33,1.2,8,48),gold)
 for(let s of [-1,1]){
 line(g,gold,[[s*6,28,9],[s*6,35,0],[s*4,31,-9],[s*4,14,-3],[s*6,28,9]],1.7)
 ball(g,gold,0,s*32,0,6)
 }
 let cord=lit(0x9e192c)
 ball(g,cord,0,34,0,6,8,7)
 line(g,cord,[[0,-30,0],[0,-45,1],[2,-53,0]],2)
 ball(g,gold,1,-47,1,4)
 lathe(g,cord,[[-87,7,6],[-65,5,4],[-49,2,2]],12,8)
 batch(g);return g
}
export function cuffSleeve(parent,sleeveMat,goldMat,inkMat){
 const g=group(parent)
 const inner=inkMat||lit(0x16121c)
 const trim=goldMat||lit(0xdaae72,{shininess:42,specular:0xeaaa6c})
 const outer=sleeveMat||lit(0x8b1732)
 // Tapered inner dark silk sleeve rising gently out of the wrist
 lathe(g,inner,[
  [2,21.5,19.5],
  [18,24.8,22.4],
  [44,27.0,24.2],
  [74,28.8,26.0]
 ],36,12,([x,y,z],a,v)=>{
  const pleat=.45*sin(6*a+v*1.4)
  return [x+pleat*sin(a),y,z+pleat*cos(a)]
 })
 // Delicate gold brocade trim rings
 for(const [y,r,t] of [[6,22.4,2.2],[14,24.2,1.6],[73,29.6,2.8]]){
  const ring=mesh(g,new T.TorusGeometry(r,t,8,36),trim,0,y,0)
  ring.rotation.x=PI*.5;ring.scale.y=.91
 }
 // Tapered pleated outer robe cuff matching rig.js garment silhouette
 lathe(g,outer,[
  [66,27.8,25.2],
  [82,33.5,30.2],
  [112,41.5,37.8],
  [154,50.5,46.0],
  [208,58.5,53.5],
  [234,54.0,49.5]
 ],40,18,([x,y,z],a,v)=>{
  const fold=(1.1+1.5*v)*sin(6*a-v*1.8)
  return [x+fold*sin(a),y,z+fold*cos(a)]
 })
 // Gold cuff hem piping on the outer sleeve mouth
 const hem=mesh(g,new T.TorusGeometry(28.4,2.1,8,36),trim,0,70,0)
 hem.rotation.x=PI*.5;hem.scale.y=.91
 batch(g)
 return g
}
export function hand(w,s,skin,nail,opt={}){
 let palm=group(w)
 palm.name="palm"
 const male=!!opt.male
 const baseCol=(skin?.color?skin.color.clone():C(skin??0xd19e97))
 const nailCol=(nail?.color?nail.color.clone():C(nail??0xe2aba1))
 let flesh=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.61,metalness:.025,side:T.DoubleSide})
 let nailMat=new T.MeshStandardMaterial({color:nailCol,roughness:.36,metalness:.04,side:T.DoubleSide})
 let lunulaMat=new T.MeshStandardMaterial({color:baseCol.clone().lerp(C(0xf5ded8),.48),roughness:.38,metalness:.03,side:T.DoubleSide})
 let pink=baseCol.clone().lerp(C(0xc1787b),.34),peach=baseCol.clone(),deepSleeve=C(0x150f18)
 // Continuous one-piece anatomical palm + wrist + lower-forearm mesh (y=-80 knuckles through y=0 wrist up to y=+102 inside sleeve).
 const palmProfile=male?[
  [-80,.2,.2,-1.0],
  [-77,6.0,27.6,-.8],
  [-71,8.5,32.4,-.4],
  [-58,10.1,32.6,.2],
  [-42,11.4,29.8,1.2],
  [-22,12.4,25.4,1.3],
  [-6,12.9,21.2,.5],
  [8,13.0,18.2,0],
  [26,13.6,17.8,0],
  [52,14.2,17.4,0],
  [78,14.4,17.0,0],
  [98,13.6,16.0,0],
  [104,.2,.2,0]
 ]:[
  [-80,.2,.2,-.9],
  [-77,4.9,23.2,-.7],
  [-71,6.9,27.4,-.35],
  [-58,8.2,27.6,.15],
  [-42,9.3,25.2,1.0],
  [-22,10.1,21.6,1.1],
  [-6,10.6,18.1,.4],
  [8,10.8,15.8,0],
  [26,11.4,15.5,0],
  [52,12.0,15.2,0],
  [78,12.2,14.8,0],
  [98,11.6,14.0,0],
  [104,.2,.2,0]
 ]
 let palmMesh=lathe(palm,flesh,palmProfile,48,68,([x,y,z],a,v)=>{
  const palmSide=clamp(-s*sin(a))
  const inHand=1-smooth((y+4)/20)
  const arch=1-.14*palmSide*inHand*smooth((1-abs(z)/(male?34:29)))*smooth((-y-18)/46)*(1-smooth((-y-70)/12))
  const swellZ=male?20.5:17.4,swellAmp=male?3.2:2.25
  const thumbSwell=exp(-(((z-swellZ)/(male?10.5:9.2))**2+((y+43)/21)**2))*(palmSide*.35+.65)*swellAmp
  const xx=x*arch-s*thumbSwell*(.35+.65*palmSide)+s*(male?1.15:.95)*inHand+s*.14*inHand*sin(4*a)*sin(v*PI)
  const zz=z+(z>0?thumbSwell*(male?.82:.74):0)
  const wristFade=smooth((-y+4)/24)
  const tone=.08+wristFade*(.15*palmSide+.10*smooth((-y-52)/28))
  const shadowBlend=smooth((y-40)/58)
  const col=peach.clone().lerp(pink,tone).lerp(deepSleeve,shadowBlend*.9)
  return [xx,y,zz,col]
 })
 palmMesh.frustumCulled=false;palmMesh.userData.live=true
 const palmOrig=palmMesh.geometry.attributes.position.array.slice()
 let fingers=[]
 for(let i=0;i<5;i++){
 let thumb=i===4,z=thumb?(male?23.2:19.6):(1.5-i)*(male?17.4:14.7)
 let archX=thumb?-s*(male?1.2:.9):s*((male?.25:.2)+abs(i-1.35)*(male?.55:.48))
 let g=group(palm,archX,thumb?-36:-76.8+Math.max(0,i-1)*4.2+(i===0?1.5:0),z)
 let len=male?[72,79,74,60,58][i]:[70,77,72,59,55][i]
 let r=male?[7.85,8.2,7.8,6.75,9.0][i]:[6.45,6.75,6.40,5.55,7.25][i]
 // Continuous skin across the three phalanges with rounded proximal knuckle blend and delicate fingertip taper.
 let n=16,m=26
 let o=mesh(g,grid(n,m,(u,v)=>{
 let a=u*TAU,h=v*1.18-.16,q=clamp(h)
 let taper=1-(male?.34:.41)*q+(male?.12:.09)*exp(-(((h-.02)/.20)**2))+(male?.045:.038)*exp(-(((h-.44)/.09)**2))+(male?.04:.034)*exp(-(((h-.75)/.08)**2))
 let rootCap=sqrt(clamp(1-(Math.max(0,-.02-h)/.145)**2))
 let tipCap=sqrt(clamp(1-(Math.max(0,h-.89)/.135)**2))
 let radius=r*taper*rootCap*tipCap
 let red=.08+smooth((h+.12)/.22)*(.04+.20*q+.07*clamp(-s*sin(a))+.08*exp(-(((h-.44)/.07)**2)))
 return [radius*sin(a),-len*h,(male?.88:.85)*radius*cos(a),peach.clone().lerp(pink,red)]
 },true),flesh)
 o.frustumCulled=false
 let orig=o.geometry.attributes.position.array.slice()
 g.name="finger"+i
 let tip=group(g),nailTop=ball(tip,nailMat,s*r*(male?.56:.54),-len*.135,0,male?1.02:.96,r*(male?.64:.60),r*(male?.46:.40))
 nailTop.rotation.z=-s*.032
 ball(tip,lunulaMat,s*r*(male?.57:.55),-len*.195,0,male?.84:.80,r*.10,r*(male?.33:.29))
 batch(tip)
 fingers.push({g,o,orig,tip,i,thumb,len})
 }
 batch(palm)
 let previous=-1,prevCup=-1,prevQ=new T.Quaternion(0,0,0,9)
 const idQ=new T.Quaternion(),workQ=new T.Quaternion(),workV=V()
 return (amount,cup=0,relQ=null)=>{
 if(relQ&&(abs(prevQ.x-relQ.x)+abs(prevQ.y-relQ.y)+abs(prevQ.z-relQ.z)+abs(prevQ.w-relQ.w))>.0015){
  prevQ.copy(relQ)
  const pAttr=palmMesh.geometry.attributes.position
  for(let j=0;j<pAttr.count;j++){
   const x=palmOrig[j*3],y=palmOrig[j*3+1],z=palmOrig[j*3+2]
   const wF=smooth((y+26)/72)
   if(wF<=.0001){pAttr.setXYZ(j,x,y,z);continue}
   workQ.copy(idQ).slerp(relQ,wF)
   workV.set(x,y,z).applyQuaternion(workQ)
   pAttr.setXYZ(j,workV.x,workV.y,workV.z)
  }
  pAttr.needsUpdate=true;palmMesh.geometry.computeVertexNormals()
 }
 if(abs(previous-amount)<.0012&&abs(prevCup-cup)<.0012)return
 previous=amount;prevCup=cup
 for(let {g,o,orig,tip,i,thumb,len} of fingers){
 let curl=amount
 amount=thumb?curl:clamp(curl*(.84+i*.085)+.026*i+cup*[.115,.038,.006,.044][i])
 let a0=thumb?(male?.12:.10)+.26*amount+.08*cup:(male?.055:.075)+(male?.68:.66)*amount+i*(male?.022:.032)
 let a1=thumb?-.06+.38*amount+.14*cup:(male?.145:.165)+(male?.04+1:.02+1)*amount+i*(male?.021:.028)
 let a2=thumb?.16*amount+.12*cup:(male?.095:.11)+(male?.54:.52)*amount+i*(male?.022:.024)
 g.rotation.set(thumb?(male?-.56:-.50)+.34*amount+.22*cup:(i-1.45)*(.074-.018*cup),thumb?s*(.62-.14*cup):0,-s*a0)
 let data=o.geometry.attributes.position
 let t1=.442*len,t2=.753*len,b=-s*a1,c=-s*a2
 let pivotX=sin(b)*(t2-t1),pivotY=-t1-cos(b)*(t2-t1)
 tip.position.set(pivotX,pivotY,0);tip.rotation.z=b+c
 for(let j=0;j<data.count;j++){
 let x=orig[j*3],y=orig[j*3+1],z=orig[j*3+2]
 let d=smooth((-y-t1+6)/12),e=smooth((-y-t2+5)/10)
 let ax=x*cos(b)-(y+t1)*sin(b),ay=x*sin(b)+(y+t1)*cos(b)-t1
 let bx=x*cos(b+c)-(y+t2)*sin(b+c)+pivotX,by=x*sin(b+c)+(y+t2)*cos(b+c)+pivotY
 data.setXYZ(j,mix(mix(x,ax,d),bx,e),mix(mix(y,ay,d),by,e),z)
 }
 amount=curl;data.needsUpdate=true;o.geometry.computeVertexNormals()
 }
 }
}
