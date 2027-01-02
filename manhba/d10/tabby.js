import {T,V,C,grid,group,lathe,lit,mesh,line,ball,PI,sin,cos,clamp,smooth,batch} from './form.js'
import {gold,red} from './inn.js'
export function bell(p,x,y,z,r=1){
 let g=group(p,x,y,z),dark=lit(0x472530)
 g.scale.setScalar(r)
 ball(g,gold,0,0,0,.022,.021,.022)
 mesh(g,new T.TorusGeometry(.023,.0017,6,26),gold).rotation.x=PI/2
 mesh(g,new T.TorusGeometry(.005,.0023,6,22),gold,0,.022,0)
 line(g,dark,[[-.011,-.013,.014],[0,-.011,.019],[.012,-.013,.014]],.0016)
 for(let s of [-1,1])ball(g,dark,s*.012,-.012,.014,.0029)
 batch(g);return g
}
// Articulated cat in metres. Tail joints follow the moving rump, paws
// and lower jaw can move without changing the scale of the entire animal.
export function tabby(parent){
 const root=group(parent),body=group(root,0,.205,0),back=group(body,0,0,-.11),neck=group(body,0,.032,.153)
 const fur=lit(0x857b78),cream=lit(0xf5deb9),dark=lit(0x392f36),eye=lit(0x9aa959),nose=lit(0xb86869),pink=lit(0xdf9e91)
 const head=group(neck,0,.047,.049),jaw=group(head,0,-.041,.041),ears=[],paws=[],tail=[],lids=[]
 const coat=lit(0xffffff,{vertexColors:true,shininess:10})
 const torso=mesh(body,grid(64,96,(u,v)=>{
  const a=2*PI*u,z=.235*cos(PI*v)-.014,k=Math.pow(sin(PI*v),.69)*(.92+.13*cos(PI*v*3))
  const wrap=cos(a),curve=sin(a),y=wrap*.119*k+.021*cos(v*PI*2)
  const stripes=Math.pow(.5+.5*cos(14*PI*v+wrap*2+.18*cos(11*a)),4)
  const tint=C(0x968782).lerp(C(0x403946),.83*stripes*smooth((wrap+.27)/.97))
  tint.lerp(C(0xf3d9b0),smooth((-wrap-.35)/.55))
  return [.105*curve*k,y,z,tint]
 },true),coat)
 torso.userData.live=true
 const neutral=torso.geometry.attributes.position.array.slice()
 ball(body,cream,0,.011,.115,.081,.093,.075)
 ball(head,fur,0,.005,0,.11,.091,.09)
 ball(jaw,cream,0,0,.018,.045,.023,.033)
 const ring=mesh(neck,new T.TorusGeometry(.069,.011,8,34),red,0,-.01,.006)
 ring.rotation.x=1.03
 const charm=bell(neck,0,-.069,.079,.92)
 for(let s of [-1,1]){
  const ear=group(head,s*.072,.067,0);ears.push(ear)
  lathe(ear,fur,[[0,.043,.03],[.053,.02,.014],[s>0?.066:.087,.003,.005]],16,6)
  lathe(ear,pink,[[.002,.029,.018,.016],[s>0?.048:.063,.003,.003,.006]],12,7)
  ball(head,dark,s*.043,.006,.077,.021,.022,.012)
  ball(head,eye,s*.043,.006,.08,.018,.019,.011)
  ball(head,dark,s*.043,.006,.086,.006,.017,.007)
  ball(head,cream,s*.039,.013,.093,.0037)
  const lid=ball(head,fur,s*.043,.024,.091,.023,.023,.005);lids.push(lid)
  ball(head,cream,s*.022,-.028,.079,.031,.023,.022)
  for(let j=0;j<3;j++){
   line(head,dark,[[s*.097,.025-j*.018,.042],[s*.085,.022-j*.018,.057],[s*.069,.015-j*.018,.068]],.0045)
   line(head,cream,[[s*.031,-.024-j*.005,.099],[s*.088,-.018-j*.012,.11],[s*.132,-.018-j*.02,.099]],.00084)
   line(head,dark,[[s*(.007+.015*j),.045+.01*j,.082-.006*j],[s*(.016+.014*j),.078,.048],[s*.035,.092,.005]],.0042)
  }
  for(let f of [1,-1]){
   const hip=group(body,s*.066,-.003,f*.123),ankle=group(hip,0,-.099,f<0?.035:0)
   ball(hip,fur,0,-.042,0,.037,f<0?.089:.069,f<0?.058:.042)
   ball(ankle,fur,0,-.041,0,.026,.055,.03)
   ball(ankle,cream,0,-.087,.01,.031,.022,.042)
   paws.push({hip,ankle,s,f})
   batch(ankle);batch(hip)
  }
  batch(ear)
 }
 ball(head,nose,0,-.016,.099,.013,.009,.008)
 const segments=Array.from({length:29},()=>V())
 const tailMesh=mesh(back,grid(12,28,(u,v)=>[0,0,0,C(0x857b78).lerp(C(0x41343b),.92*Math.pow(.5+.5*cos(v*PI*9),1.95))]),coat)
 tailMesh.frustumCulled=false;tailMesh.userData.live=true
 function curveTail(t,nap){
  let p=segments[0].set(0,.022,-.095),tangent=V(),a=V(),b=V(),up=V(0,1,0),pt=V()
  const geo=tailMesh.geometry,verts=geo.attributes.position
  for(let j=0;j<29;j++){
   const f=j/28,twist=nap?-3.98*f:.31*sin(2.2*t-4*f)
   let h=nap?-.19+.31*sin(f*PI*2):.28+.48*sin(f*3.9+.73*sin(t))
   tangent.set(sin(twist)*cos(h),sin(h),-cos(twist)*cos(h))
   if(j){p=segments[j].copy(p).addScaledVector(tangent,.0137)}
   a.crossVectors(up,tangent).normalize();b.crossVectors(tangent,a)
   for(let i=0;i<13;i++){
    const u=PI*i/6,r=(.026-.008*f)*Math.sqrt(clamp((1-f)*14))
    pt.copy(p).addScaledVector(a,r*sin(u)).addScaledVector(b,r*cos(u))
    verts.setXYZ(j*13+i,pt.x,pt.y,pt.z)
   }
  }
  verts.needsUpdate=true;geo.computeVertexNormals()
  const v=torso.geometry.attributes.position
  for(let i=0;i<v.count;i++){
   let x=neutral[3*i],y=neutral[3*i+1],z=neutral[3*i+2]
   v.setXYZ(i,x+smooth(-z/.21)*back.rotation.y*.059,y*(1+.019*sin(t*3)),z)
  }
  v.needsUpdate=true
 }
 // Keep eyelids independently animatable after merging static fur.
 for(let l of lids)l.userData.live=true
 for(let g of [head,back,body])batch(g)
 function pose(t,mode){
  const nap=mode==='sleep',sniff=mode==='sniff',scratch=mode==='scratch',climb=mode==='climb'
  const walk=mode==='walk'||climb,beat=t*10
  body.position.y=(nap?.108:.206)+.003*sin(3*t)+(walk?.008*cos(beat*2):0)
  body.rotation.x=climb?-.31:sniff?.167:nap?.11:.018*sin(t*3)
  back.rotation.y=nap?-.53:.04*sin(t*3)
  head.rotation.y=nap?.52:.22*sin(t*1.68)
  neck.rotation.x=nap?.83:sniff?.92+.08*sin(t*9):scratch?.28:-.08+.07*sin(t*3)
  jaw.rotation.x=sniff?.17+.09*sin(6*t):.02
  charm.rotation.z=.31*sin(beat)*(scratch?1:.45)
  ears.forEach((e,i)=>{e.rotation.z=(i?-1:1)*(.34+.18*Math.pow(Math.max(0,cos(3*t+i)),12));e.rotation.x=nap?.66:.01})
  lids.forEach(l=>{l.scale.y=.024*(nap?1:Math.pow(Math.max(0,cos(1.93*t)),64));l.position.y=.026-l.scale.y*.78;l.visible=l.scale.y>.001})
  curveTail(t,nap)
  for(let {hip,ankle,s,f} of paws){
   let beat2=beat+(s*f>0?PI:0),scratchTime=t%4
   hip.rotation.x=nap?-1.23:walk?.53*sin(beat2):scratch&&s>0&&f>0&&scratchTime<1.8?-1.26-.41*sin(scratchTime*PI*10/3):sniff?-.16:0
   ankle.rotation.x=nap?1.51:walk?.56*Math.max(0,cos(beat2)):0
  }
 }
 return {root,pose}
}
