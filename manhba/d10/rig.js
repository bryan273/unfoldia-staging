import {articulate} from './expression.js'
import {T,V,C,place,group,lit,lathe,grid,mesh,ball,line,clamp,mix,smooth,TAU,PI,abs,cos,sin,exp} from './form.js'
import {GLTFLoader} from './GLTFLoader.js'
import {pendant,hand} from './figure.js'
const Q=()=>new T.Quaternion,rot=(x=0,y=0,z=0)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ')),up=V(0,1,0),down=V(0,-1,0)
const between=(v,w)=>Q().setFromUnitVectors(v.clone().normalize(),w.clone().normalize())
// Palm and dish share the same wrist frame, evaluated after both arms.
export function dishPoint(m,table=0){
 const [r,l]=m.arms.map(({wrist})=>wrist.localToWorld(V(0,-.058/.00088,0)))
 const p=r.lerp(l,.5)
 // The opposing pair holds its own half of the rim. Undo the local radial wrist
 // offset to recover the centre in world space without a frame of lag.
 const bias=m.root.userData.dishBias
 if(bias)p.add(V(0,0,bias).applyQuaternion(m.root.getWorldQuaternion(Q())))
 p.y=Math.max(table,p.y-.060)
 return p
}
const files={},pending=new Map()
export const loadedBody=name=>!!files[name]
// Keep native 2K colour maps and PBR sheen maps on main cast, assistants, and
// active story guests; retireVisitor still bounds active CaseN residents to <= 3.
const coreCast=new Set(['A','B','C','D','E','JadeBloom','InkCloud','RiverMist','HoHa','KhuongNghi','TaVan','ThoiHanh','ToDao','HaKhang','YenChi','DuocVien2','R4','R5','R6'])
async function fitVisitor(name,model){
 if(coreCast.has(name))return model
 const tasks=[],seen=new Set()
 model.scene.traverse(o=>{
  if(!o.isSkinnedMesh)return
  const mat=o.material
  for(const [tex,max] of [[mat.map,2048],[mat.normalMap,1024],[mat.roughnessMap,1024]]){
   if(!tex||seen.has(tex)||!globalThis.createImageBitmap)continue
   seen.add(tex)
   const src=tex.image
   if(!src?.width||!src?.height)continue
   const ratio=Math.min(1,max/Math.max(src.width,src.height))
   if(ratio>=1)continue
   tasks.push(createImageBitmap(src,{resizeWidth:Math.max(1,Math.round(src.width*ratio)),resizeHeight:Math.max(1,Math.round(src.height*ratio)),resizeQuality:'high',colorSpaceConversion:'none',premultiplyAlpha:'none'}).then(smaller=>{
    tex.image=smaller;tex.needsUpdate=true;src.close?.()
   }).catch(()=>{}))
  }
 })
 await Promise.all(tasks)
 return model
}
// Only CaseN has exclusive ownership. Actors shared with the memory theatre
// or another table live for the whole play session.
export function retireVisitor(m){
 const id=m.kind
 if(!/^Case[0-9]+$/.test(id)||!files[id])return
 m.root.removeFromParent();m.shade.removeFromParent()
 m.shade.geometry.dispose();m.shade.material.dispose()
 m.sk.skeleton.dispose()
 m.sk.geometry.dispose();m.sk.material.dispose()
 for(const texture of new Set([m.base.map,m.base.normalMap,m.base.roughnessMap,m.base.metalnessMap])){
  texture?.dispose();texture?.image?.close?.()
 }
 m.base.dispose()
 files[id].scene.traverse(o=>{if(o.isSkinnedMesh)o.geometry.dispose()})
 delete files[id]
}
function fetchBody(name){
 if(files[name])return
 if(!pending.has(name)){
  const job=new GLTFLoader().loadAsync('./'+name+'.glb')
   .then(model=>fitVisitor(name,model)).then(model=>{files[name]=model}).finally(()=>pending.delete(name))
  pending.set(name,job)
 }
 return pending.get(name)
}
export async function prepare(names){
 // Bound simultaneous texture decodes on small devices.
 for(let i=0;i<names.length;i+=2){
  await Promise.all(names.slice(i,i+2).map(fetchBody))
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
 // The seat supports the femur, which may be well below the root in this export.
 const seatOffset=pelvis.y-(p.thigh_l.y+p.thigh_r.y)*.5
 // Orient each bone by a rotation expressed in standing character space, then convert to its parent's axes.
 function apply(k,aim,parent){
 let o=map[k],rel=parent?parent.clone().invert().multiply(aim):aim
 o.quaternion.copy(locals[k]).multiply(joints[k].clone().invert()).multiply(rel).multiply(joints[k])
 }
 function proxy(name,len=1){
 let a=group(root);a.scale.setScalar(len)
 return a
 }
 // Calibrated per-model face skin tones sampled from native 2K face textures under PBR lighting.
 const defaultSkins={
  A:[0xd8a296,0xecb8aa],
  B:[0xd5a398,0xe8b5ab],
  C:[0xc6a79b,0xdabbb0],
  D:[0xb98d88,0xd1a5a0],
  E:[0xcba89f,0xdfbeb5],
  JadeBloom:[0xd69f8f,0xeeb09f],
  InkCloud:[0xc8998d,0xdfb1a5],
  RiverMist:[0xb98068,0xd79983]
 }
 const [defSkin,defNail]=defaultSkins[name]||[0xcba39a,0xdfb8af]
 const skinCol=C(opt.skin??defSkin),nailCol=C(opt.nail??defNail)
 let skin=new T.MeshStandardMaterial({color:skinCol,roughness:.61,metalness:.025,side:T.DoubleSide})
 let nail=new T.MeshStandardMaterial({color:nailCol,roughness:.36,metalness:.04,side:T.DoubleSide})
 let gold=lit(0xe7b463,{shininess:45,specular:0xeaaa6c}),jade=lit(0x7cf4e2,{shininess:47,specular:0x9fd7bb})
 const male=opt.male??['C','InkCloud','RiverMist','HaKhang','KhuongNghi','ThoiHanh','R4','Case2','Case5','Case13','Case14','Case17','Case19','Case21','Case24','Case25','Case27','Case29','Case30'].includes(name)
 let sides=[-1,1].map(s=>{
 let side=s>0?'_l':'_r',keys=['thigh','calf','foot','upperarm','lowerarm','hand'].map(k=>k+side)
 let [th,cal,ft,a,l,h]=keys.map(k=>p[k])
 let wrist=proxy('',.00088),foot=proxy('',.001),grip=!(opt.hands||name==='B')?null:hand(wrist,s,skin,nail,{male})
 let cuff=proxy('',.00088)
 return {s,side,keys,cuff,wrist,foot,grip,hand:h,dir:h.clone().sub(l).normalize(),lower:l,upper:a,thigh:th,ankle:ft,legs:[cal.distanceTo(th),cal.distanceTo(ft)],arms:[l.distanceTo(a),h.distanceTo(l)],pre: [between(cal.clone().sub(th),down),between(ft.clone().sub(cal),down),between(l.clone().sub(a),down),between(h.clone().sub(l),down)]}
 })
 const talisman=pendant(sides[1].wrist,gold,jade)
 talisman.position.set(-24,-102,0)
 let head=proxy('',.001),base=sk.material,geo=sk.geometry.clone();sk.geometry=geo
 let m=sk.material=base.clone()
 m.roughness=m.roughnessMap?1:Math.min(.52,Math.max(.44,m.roughness??.48))
 m.metalness=m.metalnessMap?.06:.025
 const closeDetail={value:.35};m.userData.closeDetail=closeDetail
 if(m.map)m.map.anisotropy=16
 if(m.normalMap)m.normalMap.anisotropy=16
 if(m.roughnessMap)m.roughnessMap.anisotropy=8
 let excise=new Set()
 let v=geo.attributes.position,rest=new Float32Array(v.count*3)
 for(let i=0;i<v.count;i++){
 let q=sk.applyBoneTransform(i,V().fromBufferAttribute(v,i)).applyMatrix4(sk.matrixWorld)
 rest.set(q.toArray(),i*3)
 const cutStart=name==='D'?-.012:name==='JadeBloom'?.016:-.003
 if(opt.hands||name==='B')for(let arm of sides){
  const rel=q.clone().sub(arm.hand),along=rel.dot(arm.dir)
  if(along>cutStart&&along<.215&&q.x*arm.s>.22){
   const perp=rel.addScaledVector(arm.dir,-along).length()
   if((along<=.002&&perp<.029)||(along>.002&&along<=.032&&perp<.0365)||(along>.032&&perp<.094))excise.add(i)
  }
 }
 }
 // The painted outer sleeve is half a metre deep in the A-pose. Gather its
 // loose lower panels at the elbow before applying the arm rotation.
 if(name==='JadeBloom'){
  const si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight
  const names=sk.skeleton.bones.map(o=>o.name)
  const bindAt=(x,y,z)=>sk.applyBoneTransform(0,V(x,y,z)).applyMatrix4(sk.matrixWorld)
  const origin=bindAt(0,0,0)
  const linear=new T.Matrix4().makeBasis(bindAt(1,0,0).sub(origin),bindAt(0,1,0).sub(origin),bindAt(0,0,1).sub(origin))
  const invBind=new T.Matrix3().setFromMatrix4(linear).invert()
  const local=V()
  for(let i=0;i<v.count;i++){
   let x=abs(rest[3*i]),y=rest[3*i+1],z=rest[3*i+2]
   if(x<.11||x>.45||y>1.215||y<.50)continue
   let wt=0
   for(let a=0;a<4;a++)if(names[si.getComponent(i,a)].includes('arm_'))wt+=sw.getComponent(i,a)
   const blend=smooth((wt-.12)/.66)*smooth((x-.112)/.10)
   const sag=Math.max(0,1.26-.49*(x-.18)-y-.05)
   if(sag<.002||!blend)continue
   const factor=blend*smooth(sag/.136)
   const dy=.806*sag*factor
   const dz=-(z-.014)*.48*factor
   const dx=(.316-x)*.57*factor*Math.sign(rest[3*i])
   local.set(dx,dy,dz).applyMatrix3(invBind)
   v.setXYZ(i,v.getX(i)+local.x,v.getY(i)+local.y,v.getZ(i)+local.z)
   rest[i*3]+=dx;rest[i*3+1]+=dy;rest[i*3+2]+=dz
  }
  geo.computeVertexNormals()
 }
 geo.setAttribute("origin",new T.BufferAttribute(rest,3))
 if(excise.size){
 let indices=geo.index.array,out=[]
 for(let i=0;i<indices.length;i+=3)if(!excise.has(indices[i])&&!excise.has(indices[i+1])&&!excise.has(indices[i+2]))out.push(indices[i],indices[i+1],indices[i+2])
 geo.setIndex(out)
 }
 // The loose triangular train on each red sleeve (and Manh Ba's wide sleeve panel)
 // has forearm weights all the way to its hem. Redistribute that panel toward gravity as hands lift.
 const isD=name==='D',modelScale=(opt.height||1.75)/1.75
 const drape={value:0}, wrists={value:sides.map(a=>a.wrist.position)}, elbows={value:[V(),V()]}
 if(opt.plum||isD){
  const si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight
  const loose=new Float32Array(v.count),bones=sk.skeleton.bones
  for(let i=0;i<v.count;i++){
   if(isD){
    const x=abs(rest[3*i])/modelScale,y=rest[3*i+1]/modelScale
    if(y>1.14||x<.11)continue
    let lowerW=0,handW=0
    for(let a=0;a<4;a++){
     const bn=bones[si.getComponent(i,a)].name
     if(/lowerarm_/.test(bn))lowerW+=sw.getComponent(i,a)
     if(/hand_/.test(bn))handW+=sw.getComponent(i,a)
    }
    const armLineY=1.21-.86*Math.max(0,x-.286)
    const dropBelowArm=armLineY-y
    loose[i]=smooth((lowerW-.22)/.45)*(1-smooth((handW-.04)/.18))*smooth((x-.11)/.05)*smooth((dropBelowArm-.03)/.10)
   }else{
    const x=abs(rest[3*i]),y=rest[3*i+1]
    if(y>1.16||x<.19)continue
    let weight=0
    for(let a=0;a<4;a++)if(/arm_|hand_/.test(bones[si.getComponent(i,a)].name))weight+=sw.getComponent(i,a)
    loose[i]=smooth((weight-.50)/.43)*smooth((x-.20)/.075)*smooth((1.152-y-.57*(x-.30))/.127)
   }
  }
  geo.setAttribute('loose',new T.BufferAttribute(loose,1))
 }
 const face={value:V()},orient={value:new T.Matrix3()}
 const expressive=name==='B'||opt.plum||isD
 if(expressive){articulate(geo,opt.plum?true:isD?'D':false,modelScale);m.side=T.DoubleSide}
 if(name==='RiverMist')m.side=T.FrontSide
 let clock={value:0},walk={value:0},low={value:0},sway={value:1}
 let basis=new T.Matrix3().setFromMatrix4(sk.matrixWorld),inv=basis.clone().invert(),originT=V().setFromMatrixPosition(sk.matrixWorld)
 const stand=originT.clone().sub(center.position)
 const garment={lining:{value:0},temple:{value:p.head.clone()},height:{value:1},hairColor:{value:C(0x251c24)},sunburn:{value:0},tint:{value:C(0xffffff)},strength:{value:0}}
 m.userData.garment=garment
 m.customProgramCacheKey=()=>name==='B'?'craft-close-detail-v2':opt.plum?'craft-plum-base-v2':isD?'craft-d-exp-v2':name==='RiverMist'?'river-silk-v2':'craft-original-v2' 
 m.onBeforeCompile=s=>{
 if(name!=='B'){
  Object.assign(s.uniforms,garment)
  s.fragmentShader='varying vec3 op;uniform vec3 tint,hairColor,temple;uniform float height,strength,sunburn;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 tex=diffuseColor.rgb;
   float y=dot(tex,vec3(.29,.60,.11));
   float skinRegion=smoothstep(.05,.20,tex.r)*(1.-smoothstep(.68,.9,tex.g/max(.01,tex.r)))*smoothstep(.32,.54,tex.g/max(.01,tex.r));
   float trim=smoothstep(.09,.32,tex.r)*smoothstep(.038,.16,tex.g-tex.b);
   float h=op.y/height;
   float mask=strength*(1.-smoothstep(1.29,1.43,h))*(1.-.81*trim)*(1.-.9*skinRegion*smoothstep(1.32,1.42,h));
   float scalp=smoothstep(1.39,1.55,h)*(1.-smoothstep(.021,.071,y));
   vec3 local=(op-temple)/height;
   // Avoid changing eyes and lips along with dark strands.
   float inFace=(1.-smoothstep(.063,.098,abs(local.x)))*smoothstep(.008,.047,local.z)*(1.-smoothstep(.092,.153,local.y));
   scalp*=1.-inFace;
   vec3 c=mix(tex,tint*min(1.2,.073+3.35*y)+tex*.16,mask);
   c=mix(c,hairColor*(.51+min(1.,y*23.))+tex*.22,scalp*strength);
   c*=mix(vec3(1.),vec3(.72,.43,.31),sunburn*skinRegion);
   ${name==='RiverMist'?`
   // The inner and outer hems cross in the source. Match their colours at
   // the back seam in pattern space, with the same weave on either layer.
   float panel=(1.-smoothstep(-.113,-.084,op.z))*smoothstep(.39,.54,op.y)*(1.-smoothstep(.86,.968,op.y));
   float fold=sin(op.x*91.+7.*op.y)+.62*sin(op.x*157.-op.y*11.);
   float thread=1.-smoothstep(.0006,.0024,abs(abs(op.x)-(.057+.031*(.86-op.y))));
   vec3 fabric=vec3(.012,.043,.036)*(.85+.14*fold+.086*sin(op.x*1570.));
   fabric+=vec3(.117,.069,.023)*thread;
   c=mix(c,fabric,panel);
   `:''}
   diffuseColor.rgb=c;
  `)
 }
 if(name==='RiverMist'){
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    // Use the cloth's face normal over the inverted lining at the seam.
    vec3 silkNormal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
    normal=normalize(mix(normal,silkNormal,panel));
  `)
 }
 if(expressive){
 s.vertexShader='attribute float depthPolish;attribute vec4 expression;uniform vec3 face;uniform mat3 orient;varying float wall,dropY;\n'+s.vertexShader
 s.fragmentShader=(name==='B'?'varying vec3 op;':'')+'varying float wall,dropY;uniform vec3 face;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',isD?`
 #include <roughnessmap_fragment>
 vec2 f=vec2(420.+(op.x/${modelScale.toFixed(6)}+.003)*4000.,6580.-(op.y/${modelScale.toFixed(6)})*4000.);
 float skin=smoothstep(.075,.105,op.z/${modelScale.toFixed(6)})*(1.-smoothstep(230.,295.,length((f-vec2(420.,450.))*vec2(1.18,.94))));
 roughnessFactor=clamp(max(roughnessFactor,mix(.44,.66,skin)),.36,.75);
 float lef=step(f.x,420.);
 float u=(f.x-mix(538.,296.,lef))/66.;
 float arc=sqrt(max(.01,1.-u*u));
 float lid=f.y+dropY/${modelScale.toFixed(6)}-380.-mix(-3.,3.,lef)*u;
 float line=mix(-28.*arc-4.,14.*arc,face.x);
 float lash=(1.-smoothstep(1.,4.5,abs(lid-line)))*(1.-smoothstep(.78,1.,abs(u)))*skin*smoothstep(.05,.35,face.x);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.008,.012),lash*.78);
 if(wall>.5)diffuseColor.rgb=mix(vec3(.032,.003,.007),vec3(.126,.025,.029),smoothstep(.65,1.,wall-1.));
 `:`
 #include <roughnessmap_fragment>
 vec2 f=${opt.plum?'vec2(418.+op.x*4320.,(1.63-op.y)*4320.)':'vec2(400.+op.x*4000.,6520.-op.y*4000.)'};
 float skin=smoothstep(.061,.094,op.z)*(1.-smoothstep(290.,357.,length((f-vec2(416.,445.))*vec2(1.12,.96))));
 roughnessFactor=clamp(max(roughnessFactor,mix(.44,.68,skin)),.36,.75);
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
 float lid=f.y+dropY*${opt.plum?'1.08':'1.'}-mix(377.,381.,lef)-mix(-10.,9.,lef)*u;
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

 // Soft sheen floor for non-expressive cast (Manh Ba, Lua, assistants, guests):
 // preserve native roughnessMap variation on silk, hair and gold ornaments while keeping face skin soft.
 if(!expressive)s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
 #include <roughnessmap_fragment>
 float softFace=(1.-smoothstep(.065,.105,abs((op.x-temple.x)/max(.5,height))))*smoothstep(.005,.05,(op.z-temple.z)/max(.5,height))*(1.-smoothstep(.095,.16,abs(op.y-temple.y)/max(.5,height)));
 float goldSheen=smoothstep(.12,.34,diffuseColor.r)*smoothstep(.04,.16,diffuseColor.g-diffuseColor.b);
 roughnessFactor=clamp(max(roughnessFactor,mix(.45,.64,softFace)-.08*goldSheen),.36,.76);
 `)
 // Recover local contrast on faces, eyes, and embroidery when viewed close up.
 s.fragmentShader='uniform float closeDetail;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 #ifdef USE_MAP
 if(closeDetail>0.01){
   vec2 stepUV=1.0/vec2(textureSize(map,0));
   vec2 px=vMapUv/stepUV;
   float span=max(length(dFdx(px)),length(dFdy(px)));
   float mag=1.0-smoothstep(0.65,mix(1.55,2.85,closeDetail),span);
   float strength=max(mag,0.62*closeDetail*(1.0-smoothstep(1.35,3.5,span)));
   if(strength>0.005){
     vec2 offsetUV=mix(1.35,1.05,closeDetail)*stepUV;
     vec3 around=0.25*(textureLod(map,vMapUv+offsetUV,0.).rgb+
        textureLod(map,vMapUv-offsetUV,0.).rgb+
        textureLod(map,vMapUv+vec2(offsetUV.x,-offsetUV.y),0.).rgb+
        textureLod(map,vMapUv-vec2(offsetUV.x,-offsetUV.y),0.).rgb);
     vec3 weights=vec3(.2126,.7152,.0722);
     float L=dot(sampledDiffuseColor.rgb,weights),avg=dot(around,weights);
     float gain=clamp(1.16*(L-avg)/(.026+L+avg),-.30,.28);
     diffuseColor.rgb*=1.+strength*gain;
   }
 }
 #endif`)
 // Cloth border in the skinned garment's original coordinates. It follows the folds.
 s.fragmentShader='uniform float hemLining;\n'+s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 if(hemLining>.5){
  float theta=atan(op.x,op.z+.028);
  float seam=op.y-.426-.028*sin(theta*6.)-.009*cos(theta*23.);
  float belt=(1.-smoothstep(.064,.069,abs(seam)))*smoothstep(.102,.159,length(op.xz));
  float embroidery=1.-smoothstep(.003,.006,min(abs(abs(seam)-.052),abs(seam-.027*cos(22.*theta))));
  vec3 rib=hemLining>1.5?vec3(.58,.121,.028):vec3(.021,.168,.248);
  vec3 thread=hemLining>1.5?vec3(1.,.63,.19):vec3(.52,.87,.88);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(rib,thread,embroidery)*(.73+.16*cos(56.*theta)),belt);
 }
 `)
 Object.assign(s.uniforms,{height:garment.height,hemLining:garment.lining,face,orient,closeDetail,clock,walk,low,sway,basis:{value:basis},originT:{value:originT},inv:{value:inv}})
 s.vertexShader='attribute vec3 origin; varying vec3 op;uniform mat3 inv,basis;uniform vec3 originT;uniform float clock,walk,low,height,sway;\n'+s.vertexShader.replace('#include <skinning_vertex>',`
 #include <skinning_vertex>
 op=origin;
 float oy=op.y/max(.5,height);
 ${expressive?`
 wall=expression.w;
 float shut=expression.x*face.x${isD?'*'+modelScale.toFixed(6):''};
 dropY=shut;float jaw=expression.y*face.y${isD?'*'+modelScale.toFixed(6):''};
 float brow=expression.z*face.z${isD?'*'+modelScale.toFixed(6):''};
 transformed+=inv*orient*vec3(0.,(-shut-jaw+9.*brow)*.00025,(depthPolish+abs(shut)*.11-.17*jaw)*.00025);
 float lock=smoothstep(.044,.067,abs(op.x))*(1.-smoothstep(.098,.118,abs(op.x)))*smoothstep(.013,.066,op.z)*(1.-smoothstep(1.33,1.499,oy))*smoothstep(1.11,1.23,oy);
 transformed+=inv*vec3(.003*sin(clock*2.3+op.y*11.),0.,.0035*sin(clock*1.92+op.y*13.))*lock*(1.+walk)*(1.-low)*sway;
 `:''}
 float trail=smoothstep(.026,.16,oy)*(1.-smoothstep(.3,.99,oy)) * smoothstep(.115,.24,length(op.xz));
 float fringe=(1.-smoothstep(1.13,1.56,oy))*smoothstep(.95,1.12,oy)*(1.-smoothstep(-.18,-.07,op.z));
 transformed+=inv*vec3(((.007+.014*walk)*sin(clock*2.2+op.y*6.+op.x*8.))*sway,(.005*cos(op.x*11.+clock*1.6))*sway,-.084*walk+(.021*sin(clock*3.+op.x*8.))*sway)*(trail+fringe)*(1.-low);
 vec3 a=basis*transformed+originT;
 if (oy<.87&&low>.0001) {
   float skirtMask=1.-smoothstep(.19,.30,abs(op.x))*smoothstep(.52,.82,oy);
   float f=low*(1.-smoothstep(.65,.885,oy))*skirtMask;
   float h=smoothstep(.16,.88,oy);
   vec3 positionLow=vec3(op.x*(1.16-.34*h),.017+.195*h+.024*op.y,op.z*(.83-.1*h)-.17*(1.-h));
   // Back fabric pools on the road. Leave the hands and fronts of the sleeves clear.
   positionLow.z-=max(0.,.44-oy)*.66;
   a=mix(a,positionLow,f);
   if(a.y<.012)a.y=.012+(.012-a.y)*.023;
 }
 if (oy>.85 && op.z<-.145){
   float tail=(1.-smoothstep(.96,1.59,oy))*(1.-smoothstep(-.255,-.145,op.z));
   a.x+=tail*(.019+.04*walk)*sin(clock*3.+op.y*9.)*sway+tail*.039*low;
   a.y-=tail*.088*low;
   a.z-=tail*(.022+.011*walk+.012*low);a.z-=tail*(.012+.017*walk)*sin(clock*1.8+op.y*7.)*sway;
 }
 transformed=inv*(a-originT);`)
 if(opt.plum||isD){
  Object.assign(s.uniforms,{drape,wrists,elbows})
  s.vertexShader='attribute float loose; uniform float drape; uniform vec3 wrists[2],elbows[2];\n'+s.vertexShader.replace('transformed=inv*(a-originT);',isD?`
   if(loose*drape>.0001){
    int sideArm=op.x<0.?0:1;
    float edge=sign(op.x);
    float cx=abs(op.x)/${modelScale.toFixed(6)},cy=op.y/${modelScale.toFixed(6)},cz=op.z/${modelScale.toFixed(6)};
    float alongArm=smoothstep(.90,1.04,cy)*smoothstep(.30,.44,cx);
    vec3 seam=mix(elbows[sideArm],wrists[sideArm],alongArm);
    float fall=max(.02,(1.15-.65*max(0.,cx-.286)-cy)*${modelScale.toFixed(6)});
    float billow=sin(clock*2.15-fall*5.+edge*.5)*sway;
    vec3 panel=seam+vec3(edge*(.012+.020*fall)+.008*sin(clock*2.1-fall*5.)*sway,-.88*fall+.02*cz,.32*cz+.014*fall*billow);
    a=mix(a,panel,loose*drape);
   }
   transformed=inv*(a-originT);`:`
   if(loose*drape>.0001){
    int sideArm=op.x<0.?0:1;
    float edge=sign(op.x);
    float alongArm=clamp((abs(op.x)-.277)/.23,0.,1.);
    vec3 seam=mix(elbows[sideArm],wrists[sideArm],alongArm);
    float fall=max(.025,1.218-.68*(abs(op.x)-.306)-op.y);
    float billow=sin(clock*2.41-fall*6.+edge*.5)*sway;
    vec3 panel=seam+vec3(edge*(.023-.26*op.z+.032*fall),-.81*fall+.055*op.z, .56*op.z+.032*fall*billow);
    a=mix(a,panel,loose*drape);
   }
   transformed=inv*(a-originT);`)
 }

 }
 const arms=sides,legs=sides
 // Local lip height and reach, calibrated from the side view for each customer.
 const sip=({ThoiHanh:[.544,.155],ToDao:[.56,.176],HaKhang:[.544,.161],YenChi:[.534,.155],E:[.538,.145],DuocVien2:[.505,.159],R4:[.53,.148],R5:[.543,.158],R6:[.557,.149]})[name]||[.543,.154]
 const hipOut=Q()
 // opts.slope: signed forward grade dy/d(forward) along +Z (e.g. (riser(z+.05*cos(yaw))-riser(z-.05*cos(yaw)))/.1).
 // opts.step: optional per-foot elevation offset [rightY, leftY] in metres relative to root.position.y.
 // opts.reduced: truthy (or opts.still) suppresses idle sway/bob for reduced motion (ui.low).
 function pose(t,{phase=0,speed=0,turn=0,kneel=0,hold=0,fear=0,look=0,down:tilt=0,talk=0,blink=null,show=false,carry=0,stir=0,tool=0,spin=0,touch=0,offer=0,sew=0,drink=0,sit=0,exchange=0,roomSip=false,slope=0,step=null,reduced=false,still=false}={}){
 let quiet=reduced||still,swayScale=quiet?0:1
 let gait=TAU*phase,weight=clamp(speed/1.08),run=clamp((speed-1.5)/1.5),bob=quiet?0:sin(t*2.45)
 clock.value=t;walk.value=weight;low.value=kneel;sway.value=swayScale
 const grade=clamp(slope,-.75,.75)*(1-sit)*(1-kneel)
 const footTilt=step!=null?0:-Math.atan(grade)
 const cosTilt=Math.cos(footTilt)||1
 const stepAt=s=>step==null?null:typeof step==='number'?step:Array.isArray(step)?step[s<0?0:1]:s<0?step.r:step.l
 let y=mix(pelvis.y-.001-.025*weight-.016*cos(gait*2)*weight-.032*run,.291,kneel),dx=.021*sin(gait-.1)*weight
 const lowerBowl=offer*(1-sit)*(1-weight)
 y=mix(y,.557+seatOffset,sit)-.096*lowerBowl
 center.position.set(dx-ox, y-pelvis.y-b.min.y*sz,-z-.074*kneel+.089*lowerBowl)
 originT.copy(stand).add(center.position)
 let hip=rot(.28*lowerBowl,-.14*weight*sin(gait),-.034*weight*sin(gait)),lean=-.017+.012*bob*(1-.93*kneel)+.152*run+1.318*kneel+.72*offer+.339*sit*carry*(1-drink)
 hipOut.copy(hip)
 let chest=rot(lean,.105*weight*sin(gait-.24)-turn*.12,-.012*swayScale*sin(t*1.3)*(1-.92*kneel)+.023*weight*sin(gait))
 const handoffFocus=Math.max(exchange,offer*.65)
 let aim=rot(lean*.44+.049+.012*bob+.20*tilt+.065*handoffFocus+.05*fear,.041*weight*sin(gait-.4)+.23*look+.39*turn+.017*swayScale*sin(t*1.47)+.026*talk*sin(t*4.1),.014*swayScale*sin(1.61*t)+fear*.069+.024*handoffFocus*sin(t*1.9))
 let cycle=t%9.4
 const pulse=u=>smooth(u/.099)*(1-smooth((u-.13)/.146))
 let shut=blink??Math.max(pulse(cycle-1.22),pulse(cycle-4.95),pulse(cycle-7.66))
 let speech=talk*(.1+.9*Math.pow(.5+.5*sin(20*t+.63*sin(t*6)),1.25))+.09*handoffFocus
 face.value.set(shut,speech+.057*fear,.58*fear+.26*talk+.22*handoffFocus+.09*swayScale*sin(2.1*t)-.3*shut)
 orient.value.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(aim))
 apply('pelvis',hip)
 // The exporter may omit a neck or a thoracic joint. Anchor to the actual parent.
 const chain={pelvis:hip,spine_01:hip.clone().slerp(chest,.54),spine_02:map.spine_03||map.neck_02?hip.clone().slerp(chest,.83):chest,spine_03:chest,head:aim}
 if(map.neck_01)chain.neck_01=map.neck_02?chest:chest.clone().slerp(aim,.47)
 if(map.neck_02)chain.neck_02=chest.clone().slerp(aim,.47)
 for(const k of ['spine_01','spine_02','spine_03','neck_01','neck_02','head']){
  if(map[k])apply(k,chain[k],chain[map[k].parent.name])
 }
 // Set the two targets in the local walk plane after the pelvis turn.
 // Project the hip down just enough for even the shorter leg to reach.
 const plant=Math.max(weight,lowerBowl)*(1-sit)*(1-kneel)
 if(plant>.0001){
  let drop=0
  for(const a of sides){
   const [th,,ft]=a.keys
   const f=(phase+(a.s>0?.5:0))%1, lift=f<.5?0:sin((f-.5)*TAU)
   const reach=(1.07+.35*run)*.25*(f<.5?1-4*f:-cos((f-.5)*TAU))
   const footZ=reach*weight-.016
   const terrain=stepAt(a.s)??grade*footZ
   const dest=V(p[th].x+a.s*.015,p[ft].y/cosTilt+terrain+weight*lift*(.096+.044*run),p[th].z+footZ)
   map[th].updateWorldMatrix(true,false)
   const start=root.worldToLocal(map[th].getWorldPosition(V()))
   const leg=a.legs[0]+a.legs[1]-.0015
   const maxY=Math.sqrt(Math.max(.04,leg*leg-(start.x-dest.x)**2-(start.z-dest.z)**2))
   drop=Math.max(drop,start.y-dest.y-maxY)
   a.delta=dest.sub(start)
  }
  center.position.y-=drop*plant
  originT.copy(stand).add(center.position)
  for(const a of sides)a.delta.y+=drop*plant
 }
 // Both hands must reach the same rigid bowl. Project the centre into both
 // reach spheres before solving elbows, so shorter arms don't pull apart.
 // At the room door, body origins are .86 m apart. Both actors aim at the
 // same midpoint. Turn each wrist around the porcelain, preserving finger radii.
 const handArc=0.792*exchange
 // Open the grip along the radius early during handover release before lowering arms.
 const open=exchange>0?smooth(clamp((1-carry)/.14)**.7):0
 const rim=.1218+0.036*exchange*open
 const gripX=rim*cos(handArc)-.058*sin(handArc)
 const wristBack=rim*sin(handArc)+.058*cos(handArc)
 root.userData.dishBias=rim*sin(handArc)
 const armCarry=exchange>0&&carry>.05?mix(carry,smooth(carry/.82),exchange):carry
 let dishGoal
 if(carry>.001){
  dishGoal=V(0,mix(1.057+.008*bob-.018*weight,.875,offer),mix(.313+.013*bob,.453,offer))
  if(exchange)dishGoal.lerp(V(0,1.097,.43-wristBack),exchange)
  if(sit)dishGoal.set(0,.884,.394)
  if(drink)dishGoal.lerp(V(0,sit?p.head.y-pelvis.y+seatOffset+sip[0]:p.head.y-.026,sit?sip[1]:roomSip?(name==='E'?.143:.148):.171),drink)
  for(const a of sides){
   const sh=map[a.keys[3]]
   sh.updateWorldMatrix(true,false)
   a.shoulder=root.worldToLocal(sh.getWorldPosition(V()))
   const radius=a.arms[0]+a.arms[1]-.002
   const maxZ=Math.sqrt(Math.max(0,radius*radius-(a.shoulder.x-gripX*a.s)**2-(a.shoulder.y-dishGoal.y)**2))
   dishGoal.z=Math.min(dishGoal.z,a.shoulder.z+maxZ)
  }
 }
 for(let data of sides){
 let {s,keys,legs:[a,b],pre,wrist,foot}=data
 let [th,cal,ft,ua,lo,hd]=keys
 let f=(phase+(s>0?.5:0))%1,lift=f<.5?0:sin((f-.5)*TAU),stride=(.266+.09*run)*weight
 let forward=mix(stride*(f<.5?1-4*f:-cos((f-.5)*TAU))-.016,-.245,kneel)
 const terrain=(stepAt(s)??grade*forward)*(1-sit)*(1-kneel)
 let h=y-p[ft].y/cosTilt-terrain+.00285*weight-lift*weight*(.096+.044*run)+.024*kneel
 let d=clamp(Math.hypot(h,forward),abs(a-b)+.001,a+b-.0001)
 let alpha=Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1)),beta=Math.acos(clamp((b*b+d*d-a*a)/(2*b*d),-1,1))
 let dir=-Math.atan2(forward,h)
 let du=rot(dir-alpha,0,s*(.018+.118*kneel)).multiply(pre[0]),dl=rot(dir+beta,0,s*(.018+.087*kneel)).multiply(pre[1])
 if(plant>.0001){
  const axis=data.delta.clone(),distance=clamp(axis.length(),abs(a-b)+.0001,a+b-.00001)
  axis.normalize()
  const along=(a*a+distance*distance-b*b)/(2*distance)
  const front=V(.035*s,0,1)
  front.addScaledVector(axis,-front.dot(axis)).normalize()
  const knee=axis.clone().multiplyScalar(along).addScaledVector(front,Math.sqrt(Math.max(0,a*a-along*along)))
  du.slerp(between(down,knee.clone().normalize()).multiply(pre[0]),plant)
  dl.slerp(between(down,axis.multiplyScalar(distance).sub(knee).normalize()).multiply(pre[1]),plant)
 }
 if(sit){
  const bend=Math.acos(clamp((.557-p[ft].y-b*Math.cos(.135))/a,-.3,.4))
  du.slerp(rot(-bend,0,s*.065).multiply(pre[0]),sit)
  dl.slerp(rot(.135,0,s*.025).multiply(pre[1]),sit)
 }
 let fd=rot(.25*weight*lift+footTilt*(1-.5*lift)*(1-sit)*(1-kneel)-1.23*kneel,0,0)
 apply(th,du,chain[map[th].parent.name]);apply(cal,dl,du);apply(ft,fd,dl)
 let reach=s>0?hold:0,sw=-s*cos(gait-.19)*weight
 let uaQ=rot(mix(.147+sw*(.32+run*.19)+run*.48+.016*bob-.446*reach,.08,kneel),0,s*mix(.228+.075*run+.077*reach,.22,kneel))
 let loQ=rot(mix(-.206+sw*.17-.062*s*cos(gait-.62)*weight-.47*run-2.116*reach,-.231,kneel),0,s*mix(.134-.562*reach,.069,kneel))
 if(sit){
  uaQ.slerp(rot(name==='B'?-.45:-.12,0,s*.40),sit)
  loQ.slerp(rot(name==='B'?-1.91:-1.66,-s*.44,0),sit)
 }
 const contact=s<0?touch:0
 if(sew>0){
  const wave=sin(t*3.6)
  uaQ.slerp(rot(-.19+.091*wave,0,s*.24),sew)
  loQ.slerp(rot(-1.38-s*.19*wave,-s*.58,-s*.08),sew)
 }
 const grasp=Math.max(armCarry,s<0?Math.max(touch,stir):tool)
 if(grasp>0){
  const circle=spin+.045*swayScale*sin(t*2.61)
  uaQ.slerp(rot(-.22-.1*sin(circle)*stir,0,s*(.23+.13*stir*cos(circle))),grasp)
  loQ.slerp(rot(-1.62-.23*armCarry-.16*tool+.12*stir*cos(circle),s*-.39,s*-.12),grasp)
 }
 // Two-bone target in character space keeps the palms on the porcelain during locomotion.
 if(carry>.001||contact>0||stir>.001&&s===-1){
  const scoop=stir>armCarry
  const target=contact>0?V(-.176,1.227,.438):scoop?V(s*(.20+.047*cos(spin)),1.228+.015*cos(spin),.355+.062*sin(spin)):V(s*gripX,dishGoal.y,dishGoal.z)
  map[ua].updateWorldMatrix(true,false)
  const start=root.worldToLocal(map[ua].getWorldPosition(V()))
  const [upper,lower]=data.arms
  const axis=target.sub(start),len=clamp(axis.length(),abs(upper-lower)+.001,upper+lower-.001)
  axis.normalize()
  const along=(upper*upper+len*len-lower*lower)/(2*len)
  const side=V(s*.62,-1.12,-.34)
  side.addScaledVector(axis,-side.dot(axis)).normalize()
  const elbow=axis.clone().multiplyScalar(along).addScaledVector(side,Math.sqrt(Math.max(.00001,upper*upper-along*along)))
  uaQ.slerp(between(down,elbow),grasp)
  loQ.slerp(between(down,axis.multiplyScalar(len).sub(elbow)),grasp)
 }
 let duA=uaQ.clone().multiply(pre[2]),dlA=loQ.clone().multiply(pre[3])
 let wr=loQ.clone().multiply(rot(-.087+.066*s*sin(gait-.55)*weight,s*(.16+.65*reach),-s*.05))
 let ground=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,s,.154*s).normalize(),V(0,.154,-1).normalize(),V(-s,0,0)))
 if(grasp>0)wr.slerp(contact>0?rot(0,-PI/2,PI):carry>.05||armCarry>.05?rot(0,s*handArc,0).multiply(rot(0,0,-s*.174)).multiply(rot(-PI/2,0,0)):rot(-1.54,s*-.31,s*.22*tool),grasp)
 wr.slerp(ground,kneel)
 apply(ua,duA,chain[map['clavicle'+data.side].parent.name]);apply(lo,dlA,duA);apply(hd,wr.clone().multiply(pre[3]),dlA)
 wrist.quaternion.copy(wr)
 data.cuff.quaternion.copy(loQ)
 const carryCurl=carry>.05?mix(.238,.115,exchange*clamp((1-carry)/.18)):0
 if(data.grip)data.grip(mix(mix(.12+.035*swayScale*sin(1.7*t+s)+.07*weight,.015,kneel)+.58*smooth(reach)+grasp*(contact>0?-.069:carry>.05?.134:stir>.05?.59:tool>.05?.68:.76),carryCurl,carry),carry,wr.clone().invert().multiply(loQ))
 foot.quaternion.copy(fd)
 }
 root.updateMatrixWorld(true)
 let inv=root.matrixWorld.clone().invert()
 const pos=(obj,k)=>obj.position.setFromMatrixPosition(map[k].matrixWorld).applyMatrix4(inv)
 for(let {keys,wrist,foot,cuff} of sides){pos(wrist,keys[5]);cuff.position.copy(wrist.position);cuff.position.y+=.006*kneel;pos(foot,keys[2])}
 if(opt.plum||isD){
  drape.value=isD?smooth(Math.max(carry,stir,tool,sew,offer)):smooth(carry)
  for(let i=0;i<2;i++)elbows.value[i].setFromMatrixPosition(map[sides[i].keys[4]].matrixWorld).applyMatrix4(inv)
 }
 pos(head,'head');head.quaternion.copy(aim)
 talisman.visible=show
 if(show){
 talisman.position.set(-29,-83,5)
 talisman.quaternion.copy(rot(.08+.038*swayScale*sin(t*1.63),-1.44,3.22+.041*swayScale*sin(t*2.45)))
 }
 }
 return {root,body,sk,base,map,p,arms,legs,head,talisman,hip:hipOut,pose}
}
