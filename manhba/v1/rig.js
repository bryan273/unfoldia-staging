import {articulate} from './expression.js'
import {T,V,C,place,group,lit,grid,mesh,ball,line,clamp,mix,smooth,TAU,PI,abs,cos,sin,exp} from './form.js'
import {GLTFLoader} from './GLTFLoader.js'
import {pendant,hand} from './figure.js'
const Q=()=>new T.Quaternion,rot=(x=0,y=0,z=0)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ')),up=V(0,1,0),down=V(0,-1,0)
const between=(v,w)=>Q().setFromUnitVectors(v.clone().normalize(),w.clone().normalize())
const files={}
export async function prepare(names){
 // Bound simultaneous texture decodes on small devices.
 for(let i=0;i<names.length;i+=2){
  await Promise.all(names.slice(i,i+2).map(async name=>{
   files[name]=await new GLTFLoader().loadAsync('./'+name+'.glb')
  }))
 }
}
export function copySkin(source){
 const clone=source.clone(true),all=new Map()
 function pair(x,y){all.set(x,y);x.children.forEach((o,i)=>pair(o,y.children[i]))}
 pair(source,clone)
 for(let [a,b] of all)if(a.isSkinnedMesh){
 b.skeleton=a.skeleton.clone()
 b.skeleton.bones=a.skeleton.bones.map(o=>all.get(o))
 b.bind(b.skeleton,a.bindMatrix);b.frustumCulled=false
 }
 return clone
}
export function dress(scene,name,opt={}){
 const root=group(scene),body=copySkin(files[name].scene),map={},joints={},locals={},p={},center=group(root)
 center.add(body)
 let sk
 body.traverse(o=>{if(o.isBone)map[o.name]=o;if(o.isSkinnedMesh)sk=o})
 let b=new T.Box3().setFromObject(body,true),sz=(opt.height||1.75)/(b.max.y-b.min.y)
 let front=map.upperarm_l.getWorldPosition(V()).sub(map.upperarm_r.getWorldPosition(V()))
 center.rotation.y=Math.atan2(front.z,front.x)
 center.scale.setScalar(sz);center.position.y=-b.min.y*sz
 let z=map.head.getWorldPosition(V()).z
 let ox=map.head.getWorldPosition(V()).x;center.position.x=-ox;center.position.z=-z
 root.updateMatrixWorld(true)
 for(let [k,o] of Object.entries(map)){
 p[k]=o.getWorldPosition(V())
 joints[k]=o.getWorldQuaternion(Q())
 locals[k]=o.quaternion.clone()
 }
 const pelvis=p.pelvis
 // Orient each bone by a rotation expressed in standing character space, then convert to its parent's axes.
 function apply(k,aim,parent){
 let o=map[k],rel=parent?parent.clone().invert().multiply(aim):aim
 o.quaternion.copy(locals[k]).multiply(joints[k].clone().invert()).multiply(rel).multiply(joints[k])
 }
 function proxy(name,len=1){
 let a=group(root);a.scale.setScalar(len)
 return a
 }
 let skin=lit(0xd19e97,{specular:0x100708}),nail=lit(0xd99b99),gold=lit(0xe7b463,{shininess:45,specular:0xeaaa6c}),jade=lit(0x7cf4e2,{shininess:47,specular:0x9fd7bb})
 let sides=[-1,1].map(s=>{
 let side=s>0?'_l':'_r',keys=['thigh','calf','foot','upperarm','lowerarm','hand'].map(k=>k+side)
 let [th,cal,ft,a,l,h]=keys.map(k=>p[k])
 let wrist=proxy('',.00088),foot=proxy('',.001),grip=name!=='B'?null:hand(wrist,s,skin,nail)
 let cuff=proxy('',.00088)
 if(grip)ball(wrist,skin,0,5,0,21,30,23)
 if(grip){
 let wood=lit(0x36242d)
 for(let [h,r1,r2,d,mat] of [[39,37,27,94,wood],[3,29,29,3,gold],[-7,28,28,3,gold],[40,34,34,2,wood]])mesh(cuff,new T.CylinderGeometry(r1,r2,d,20),mat,0,h,0).scale.x=.84
 }
 return {s,side,keys,cuff,wrist,foot,grip,hand:h,dir:h.clone().sub(l).normalize(),lower:l,upper:a,thigh:th,ankle:ft,legs:[cal.distanceTo(th),cal.distanceTo(ft)],arms:[l.distanceTo(a),h.distanceTo(l)],pre: [between(cal.clone().sub(th),down),between(ft.clone().sub(cal),down),between(l.clone().sub(a),down),between(h.clone().sub(l),down)]}
 })
 const talisman=pendant(sides[1].wrist,gold,jade)
 talisman.position.set(-24,-102,0)
 let head=proxy('',.001),base=sk.material,geo=sk.geometry.clone();sk.geometry=geo
 let m=sk.material=base.clone(); const closeDetail={value:0};m.userData.closeDetail=closeDetail
 m.map.anisotropy=8
 let excise=new Set()
 let v=geo.attributes.position,rest=new Float32Array(v.count*3)
 for(let i=0;i<v.count;i++){
 let q=sk.applyBoneTransform(i,V().fromBufferAttribute(v,i)).applyMatrix4(sk.matrixWorld)
 rest.set(q.toArray(),i*3)
 if(name==='B')for(let arm of sides){
 if(q.clone().sub(arm.hand).dot(arm.dir)>-.009&&q.distanceTo(arm.hand)<.246&&abs(q.x)>abs(arm.hand.x)-.034)excise.add(i)
 }
 }
 geo.setAttribute("origin",new T.BufferAttribute(rest,3))
 if(excise.size){
 let indices=geo.index.array,out=[]
 for(let i=0;i<indices.length;i+=3)if(!excise.has(indices[i])&&!excise.has(indices[i+1])&&!excise.has(indices[i+2]))out.push(indices[i],indices[i+1],indices[i+2])
 geo.setIndex(out)
 }
 const face={value:V()},orient={value:new T.Matrix3()}
 if(name==='B'){articulate(geo);m.side=T.DoubleSide}
 let clock={value:0},walk={value:0},low={value:0}
 let basis=new T.Matrix3().setFromMatrix4(sk.matrixWorld),inv=basis.clone().invert(),originT=V().setFromMatrixPosition(sk.matrixWorld)
 const stand=originT.clone().sub(center.position)
 const garment={tint:{value:C(0xffffff)},strength:{value:0}}
 m.userData.garment=garment
 m.customProgramCacheKey=()=>name==='B'?'craft-close-detail':'craft-original' 
 m.onBeforeCompile=s=>{
 if(name!=='B'){
  Object.assign(s.uniforms,garment)
  s.fragmentShader='varying vec3 op;uniform vec3 tint;uniform float strength;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 tex=diffuseColor.rgb;
   float y=dot(tex,vec3(.29,.60,.11));
   float skin=smoothstep(.05,.20,tex.r)*(1.-smoothstep(.68,.9,tex.g/max(.01,tex.r)))*smoothstep(.32,.54,tex.g/max(.01,tex.r));
   float trim=smoothstep(.09,.32,tex.r)*smoothstep(.038,.16,tex.g-tex.b);
   float mask=strength*(1.-smoothstep(1.25,1.425,op.y))*(1.-max(trim,skin))*smoothstep(.003,.024,y);
   diffuseColor.rgb=mix(tex,tint*min(1.,.082+2.65*y)+tex*.09,mask);
  `)
 }
 if(name==='B'){
 s.vertexShader='attribute float depthPolish;attribute vec4 expression;uniform vec3 face;uniform mat3 orient;varying float wall,dropY;\n'+s.vertexShader
 s.fragmentShader='varying vec3 op;varying float wall,dropY;uniform vec3 face;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
 #include <roughnessmap_fragment>
 vec2 f=vec2(400.-0.+op.x*4000.,6520.-op.y*4000.);
 float skin=smoothstep(.061,.094,op.z)*(1.-smoothstep(290.,357.,length((f-vec2(416.,445.))*vec2(1.12,.96))));
 roughnessFactor=max(roughnessFactor,mix(.37,.73,skin));
 vec2 eye=f.x<418.?vec2(269.,383.):vec2(566.,379.);
 vec2 de=f-eye;
 float iris=(1.-smoothstep(20.,31.,length(de*vec2(1.,1.23))))*skin*(1.-smoothstep(.03,.6,face.x));
 float rad=length(de);
 float ring=smoothstep(9.,14.,rad)*(1.-smoothstep(21.,26.,rad));
 float filament=.78+.22*cos(atan(de.y,de.x+.0001)*39.+rad*.28);
 diffuseColor.rgb*=1.+iris*vec3(.34,.18,.05);
 diffuseColor.rgb+=iris*ring*filament*vec3(.085,.037,.018)*smoothstep(-10.,18.,de.y);
 float lef=step(f.x,420.);
 float u=(f.x-mix(581.,257.,lef))/77.;
 float arc=sqrt(max(.01,1.-u*u));
 float lid=f.y+dropY-mix(377.,381.,lef)-mix(-10.,9.,lef)*u;
 float line=mix(-29.*arc-4.,16.*arc,face.x);
 float lash=(1.-smoothstep(1.,5.,abs(lid-line)))*(1.-smoothstep(.79,1.,abs(u)))*skin;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.013,.004,.007),lash*(.32+.59*face.x));
 float hair=smoothstep(1.54,1.61,op.y)*(1.-skin)*smoothstep(1.36,1.55,op.y)*(1.-smoothstep(.046,.11,dot(diffuseColor.rgb,vec3(.3,.6,.1))));
 float flow=f.x+.086*f.y+12.*sin(f.y*.014+f.x*.006);
 diffuseColor.rgb*=1.+hair*(.049*sin(flow*.66)+.035*sin(flow*1.42));
 diffuseColor.rgb+=iris*(vec3(.44,.38,.32)*(1.-smoothstep(1.,5.,length(de+vec2(9.,9.))))+.075*(1.-smoothstep(0.,3.,length(de-vec2(11.,7.)))));
 if(wall>.5)diffuseColor.rgb=mix(vec3(.032,.003,.007),vec3(.126,.025,.029),smoothstep(.65,1.,wall-1.));
 `).replace('#include <normal_fragment_maps>',`
 vec3 originalN=normal;
 #include <normal_fragment_maps>
 normal=normalize(mix(normal,originalN,.7*skin));
 `)
 }

 // Only recover local contrast when texels are magnified. Preserve hue and limit halos.
 if(name==='B')s.fragmentShader='uniform float closeDetail;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 #ifdef USE_MAP
 vec2 stepUV=1.0/vec2(textureSize(map,0));
 vec2 px=vMapUv/stepUV;
 float span=max(length(dFdx(px)),length(dFdy(px)));
 float strength=1.0-smoothstep(0.65,1.55,span);
 if(strength>0.0){
   vec2 offsetUV=1.35*stepUV;
   vec3 around=0.25*(textureLod(map,vMapUv+offsetUV,0.).rgb+
      textureLod(map,vMapUv-offsetUV,0.).rgb+
      textureLod(map,vMapUv+vec2(offsetUV.x,-offsetUV.y),0.).rgb+
      textureLod(map,vMapUv-vec2(offsetUV.x,-offsetUV.y),0.).rgb);
   vec3 weights=vec3(.2126,.7152,.0722);
   float L=dot(sampledDiffuseColor.rgb,weights),avg=dot(around,weights);
   float gain=clamp(1.12*(L-avg)/(.026+L+avg),-.32,.28);
   diffuseColor.rgb*=1.+strength*gain;
 }
 #endif`)
 Object.assign(s.uniforms,{face,orient,closeDetail,clock,walk,low,basis:{value:basis},originT:{value:originT},inv:{value:inv}})
 s.vertexShader='attribute vec3 origin; varying vec3 op;uniform mat3 inv,basis;uniform vec3 originT;uniform float clock,walk,low;\n'+s.vertexShader.replace('#include <skinning_vertex>',`
 #include <skinning_vertex>
 op=origin;
 ${name==='B'?`
 wall=expression.w;
 float shut=expression.x*face.x;
 dropY=shut;float jaw=expression.y*face.y;
 float brow=expression.z*face.z;
 transformed+=inv*orient*vec3(0.,(-shut-jaw+9.*brow)*.00025,(depthPolish+abs(shut)*.11-.17*jaw)*.00025);
 float lock=smoothstep(.044,.067,abs(op.x))*(1.-smoothstep(.098,.118,abs(op.x)))*smoothstep(.013,.066,op.z)*(1.-smoothstep(1.33,1.499,op.y))*smoothstep(1.11,1.23,op.y);
 transformed+=inv*vec3(.003*sin(clock*2.3+op.y*11.),0.,.0035*sin(clock*1.92+op.y*13.))*lock*(1.+walk)*(1.-low);
 `:''}
 float trail=smoothstep(.026,.16,op.y)*(1.-smoothstep(.3,.99,op.y)) * smoothstep(.115,.24,length(op.xz));
 float fringe=(1.-smoothstep(1.13,1.56,op.y))*smoothstep(.95,1.12,op.y)*(1.-smoothstep(-.18,-.07,op.z));
 transformed+=inv*vec3((.007+.014*walk)*sin(clock*2.2+op.y*6.+op.x*8.),.005*cos(op.x*11.+clock*1.6),-.084*walk+.021*sin(clock*3.+op.x*8.))*(trail+fringe)*(1.-low);
 vec3 a=basis*transformed+originT;
 if (op.y<.87&&low>.0001) {
   float f=low*(1.-smoothstep(.65,.885,op.y));
   float h=smoothstep(.16,.88,op.y);
   vec3 positionLow=vec3(op.x*(1.16-.34*h),.017+.195*h+.024*op.y,op.z*(.83-.1*h)-.17*(1.-h));
   // Back fabric pools on the road. Leave the hands and fronts of the sleeves clear.
   positionLow.z-=max(0.,.44-op.y)*.66;
   a=mix(a,positionLow,f);
   if(a.y<.012)a.y=.012+(.012-a.y)*.023;
 }
 if (op.y>.85 && op.z<-.145){
   float tail=(1.-smoothstep(.96,1.59,op.y))*(1.-smoothstep(-.255,-.145,op.z));
   a.x+=tail*(.019+.04*walk)*sin(clock*3.+op.y*9.)+tail*.039*low;
   a.y-=tail*.088*low;
   a.z-=tail*(.022+.011*walk+.012*low);a.z-=tail*(.012+.017*walk)*sin(clock*1.8+op.y*7.);
 }
 transformed=inv*(a-originT);`)
 }
 const arms=sides,legs=sides
 function pose(t,{phase=0,speed=0,turn=0,kneel=0,hold=0,fear=0,look=0,down:tilt=0,talk=0,blink=null,show=false,carry=0,stir=0,tool=0,spin=0,touch=0,offer=0,sew=0,drink=0}={}){
 let gait=TAU*phase,weight=clamp(speed/1.08),run=clamp((speed-1.5)/1.5),bob=sin(t*2.45)
 clock.value=t;walk.value=weight;low.value=kneel
 let y=mix(pelvis.y-.001-.025*weight-.016*cos(gait*2)*weight-.032*run,.291,kneel),dx=.021*sin(gait-.1)*weight
 center.position.set(dx-ox, y-pelvis.y-b.min.y*sz,-z-.074*kneel)
 originT.copy(stand).add(center.position)
 let hip=rot(0,-.14*weight*sin(gait),-.034*weight*sin(gait)),lean=-.017+.012*bob*(1-.93*kneel)+.152*run+1.318*kneel
 let chest=rot(lean,.105*weight*sin(gait-.24)-turn*.12,-.012*sin(t*1.3)*(1-.92*kneel)+.023*weight*sin(gait))
 let aim=rot(lean*.44+.049+.012*bob+.20*tilt+.05*fear,.041*weight*sin(gait-.4)+.23*look+.39*turn+.017*sin(t*1.47)+.026*talk*sin(t*4.1),.014*sin(1.61*t)+fear*.069)
 let cycle=t%9.4
 const pulse=u=>smooth(u/.099)*(1-smooth((u-.13)/.146))
 let shut=blink??Math.max(pulse(cycle-1.22),pulse(cycle-4.95),pulse(cycle-7.66))
 let speech=talk*(.1+.9*Math.pow(.5+.5*sin(20*t+.63*sin(t*6)),1.25))
 face.value.set(shut,speech+.057*fear,.58*fear+.26*talk+.09*sin(2.1*t)-.3*shut)
 orient.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(aim))
 apply('pelvis',hip)
 let prev=hip
 for(let [k,f] of [['spine_01',.54],['spine_02',.83],[map.spine_03?'spine_03':'neck_01',1],[map.spine_03?'neck_01':'neck_02',1],['head',1]]){
 let target=k==='head'?aim:k===(map.spine_03?'neck_01':'neck_02')?chest.clone().slerp(aim,.47):hip.clone().slerp(chest,f)
 apply(k,target,prev);prev=target
 }
 for(let data of sides){
 let {s,keys,legs:[a,b],pre,wrist,foot}=data
 let [th,cal,ft,ua,lo,hd]=keys
 let f=(phase+(s>0?.5:0))%1,lift=f<.5?0:sin((f-.5)*TAU),stride=(.266+.09*run)*weight
 let forward=mix(stride*(f<.5?1-4*f:-cos((f-.5)*TAU))-.016,-.245,kneel)
 let h=y-p[ft].y+.00285*weight-lift*weight*(.096+.044*run)+.024*kneel
 let d=clamp(Math.hypot(h,forward),abs(a-b)+.001,a+b-.0001)
 let alpha=Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1)),beta=Math.acos(clamp((b*b+d*d-a*a)/(2*b*d),-1,1))
 let dir=-Math.atan2(forward,h)
 let du=rot(dir-alpha,0,s*(.018+.118*kneel)).multiply(pre[0]),dl=rot(dir+beta,0,s*(.018+.087*kneel)).multiply(pre[1])
 let fd=rot(.25*weight*lift-1.23*kneel,0,0)
 apply(th,du,map[th].parent===map.pelvis?hip:hip.clone().slerp(chest,.54));apply(cal,dl,du);apply(ft,fd,dl)
 let reach=s>0?hold:0,sw=-s*cos(gait-.19)*weight
 let uaQ=rot(mix(.147+sw*(.32+run*.19)+run*.48+.016*bob-.446*reach,.08,kneel),0,s*mix(.228+.075*run+.077*reach,.22,kneel))
 let loQ=rot(mix(-.206+sw*.17-.062*s*cos(gait-.62)*weight-.47*run-2.116*reach,-.231,kneel),0,s*mix(.134-.562*reach,.069,kneel))
 const contact=s<0?touch:0
 if(sew>0){
  const wave=sin(t*3.6)
  uaQ.slerp(rot(-.19+.091*wave,0,s*.24),sew)
  loQ.slerp(rot(-1.38-s*.19*wave,-s*.58,-s*.08),sew)
 }
 const grasp=Math.max(carry,s<0?Math.max(touch,stir):tool)
 if(grasp>0){
  const circle=spin+.045*sin(t*2.61)
  uaQ.slerp(rot(-.22-.1*sin(circle)*stir,0,s*(.23+.13*stir*cos(circle))),grasp)
  loQ.slerp(rot(-1.62-.23*carry-.16*tool+.12*stir*cos(circle),s*-.39,s*-.12),grasp)
 }
 // Two-bone target in character space keeps the palms on the porcelain during locomotion.
 if(carry>.001||contact>0||stir>.001&&s===-1){
  const scoop=stir>carry
  const target=contact>0?V(-.176,1.227,.438):scoop?V(s*(.20+.047*cos(spin)),1.228+.015*cos(spin),.355+.062*sin(spin)):V(s*.108,1.057+.008*bob-.018*weight+.041*offer,.313+.013*bob+.107*offer)
  if(drink)target.lerp(V(s*.108,1.452,.125),drink)
  map[ua].updateWorldMatrix(true,false)
  const start=root.worldToLocal(map[ua].getWorldPosition(V()))
  const [upper,lower]=data.arms
  const axis=target.sub(start),len=clamp(axis.length(),abs(upper-lower)+.001,upper+lower-.001)
  axis.normalize()
  const along=(upper*upper+len*len-lower*lower)/(2*len)
  const side=V(s*.75,-1,-.33)
  side.addScaledVector(axis,-side.dot(axis)).normalize()
  const elbow=axis.clone().multiplyScalar(along).addScaledVector(side,Math.sqrt(Math.max(.00001,upper*upper-along*along)))
  uaQ.slerp(between(down,elbow),grasp)
  loQ.slerp(between(down,axis.multiplyScalar(len).sub(elbow)),grasp)
 }
 let duA=uaQ.clone().multiply(pre[2]),dlA=loQ.clone().multiply(pre[3])
 let wr=loQ.clone().multiply(rot(-.087+.066*s*sin(gait-.55)*weight,s*(.16+.65*reach),-s*.05))
 let ground=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,s,.154*s).normalize(),V(0,.154,-1).normalize(),V(-s,0,0)))
 if(grasp>0)wr.slerp(contact>0?rot(0,-PI/2,PI):carry>.05?rot(0,0,-s*.56).multiply(rot(-PI/2,0,0)):rot(-1.54,s*-.31,s*.22*tool),grasp)
 wr.slerp(ground,kneel)
 apply(ua,duA,map['clavicle'+data.side].parent===map.neck_01?chest.clone().slerp(aim,.47):chest);apply(lo,dlA,duA);apply(hd,wr.clone().multiply(pre[3]),dlA)
 wrist.quaternion.copy(wr)
 data.cuff.quaternion.copy(loQ)
 if(data.grip)data.grip(mix(.12+.035*sin(1.7*t+s)+.07*weight,.015,kneel)+.58*smooth(reach)+grasp*(contact>0?-.069:carry>.05?.171:.76))
 foot.quaternion.copy(fd)
 }
 root.updateMatrixWorld(true)
 let inv=root.matrixWorld.clone().invert()
 const pos=(obj,k)=>obj.position.setFromMatrixPosition(map[k].matrixWorld).applyMatrix4(inv)
 for(let {keys,wrist,foot,cuff} of sides){pos(wrist,keys[5]);cuff.position.copy(wrist.position);cuff.position.y+=.006*kneel;pos(foot,keys[2])}
 pos(head,'head');head.quaternion.copy(aim)
 talisman.visible=show
 if(show){
 talisman.position.set(-29,-83,5)
 talisman.quaternion.copy(rot(.08+.038*sin(t*1.63),-1.44,3.22+.041*sin(t*2.45)))
 }
 }
 return {root,body,sk,base,map,p,arms,legs,head,talisman,pose}
}
