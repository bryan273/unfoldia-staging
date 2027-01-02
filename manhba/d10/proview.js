import {T,V,C,group,lit,ball,mesh,clamp,mix,smooth,PI,TAU,sin,cos,abs,place} from './proform.js'
import {traveller,wardrobe} from './traveller.js'
import {dress,prepare} from './rig.js'
import {places,loadTools} from './proplaces.js'
await Promise.all([prepare([...new Set([wardrobe.kind,'E','C','A','D','R5'])]),loadTools()])
import {world,sky,shadow} from './proland.js'
import {memory} from './promemory.js'
export function renderer(canvas){
 const r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}),scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.08,190)
 let closeView=false,resolution=1
 function resize(){camera.aspect=innerWidth/innerHeight;r.setPixelRatio(resolution*Math.min(closeView?Math.max(1.5,devicePixelRatio):devicePixelRatio,closeView?2.25:2,Math.sqrt((closeView?6400000:5600000)/(innerWidth*innerHeight))));r.setSize(innerWidth,innerHeight,false)}
 resize();window.addEventListener('resize',resize)
 let fog=scene.fog=new T.FogExp2(0x423f61,.026)
 let hemi=place(scene,new T.HemisphereLight(0xd4e7ff,0xe5b9c5,1.33)),light=place(scene,new T.DirectionalLight(0xffebdd,1.67),3,5,4),rim=place(scene,new T.DirectionalLight(0x9bcfff,3.1),-3,5,-5)
 const fill=place(scene,new T.AmbientLight(0xfff4ef,0))
 let atm=sky(scene),land=world(scene),past=memory(scene),hero=traveller(scene)
 let palmShade=shadow(scene,0,.009,0,.167,.265,1),shade=shadow(scene,0,.012,0,1.6,1.19),soles=[-1,1].map(()=>shadow(scene,0,.016,0,.29,.52,.91))
 const jewelry=group(hero.arms[0].wrist,0,24,0)
 const beads=[lit(0x438d83),lit(0xad3c45)]
 for(let j=0;j<16;j++){
  const a=j*PI/8
  ball(jewelry,beads[0],27*sin(a),0,32*cos(a),6.4)
 }
 ball(jewelry,lit(0xd3a461),0,0,36,9,9,7)
 const journey=places(scene,hero,camera,hemi,light,rim,fill)
 let prev=0,yaw=0,pitch=0
 const angle=(a,b)=>Math.atan2(sin(b-a),cos(b-a))
 function film(q,dt){
 const {time:t,mode:m,s,elapsed:e,low}=q,st=s.step,small=camera.aspect<.8
 const intro=m==='film',select=m==='look',start=m==='title',play=m==='play',end=play&&st===7
 jewelry.visible=!!s.style
 if(jewelry.visible)for(const o of jewelry.children.slice(0,16))o.material=beads[s.style-1]
 if(resolution!==q.quality){resolution=q.quality;resize()}
 journey.env.visible=!!s.trip&&play
 if(journey.env.visible){
  past.room.visible=land.env.visible=shade.visible=palmShade.visible=false
  for(const sole of soles)sole.visible=false
  if(camera.near!==.08){camera.near=.08;camera.updateProjectionMatrix()}
  const darkness=journey.update(q,dt)
  if(s.trip.key==='sip'&&s.trip.reply&&e>1.34&&e<2.51){
   const u=e-1.34
   journey.env.visible=false;past.room.visible=true;hero.root.visible=false
   past.update(22.8+u)
   camera.position.set(-1.15+.08*u,1.46,-1.41)
   camera.lookAt(-1.05,1.39,-3.38)
   camera.fov=small?53:41;camera.updateProjectionMatrix()
   atm(t,camera);r.render(scene,camera)
   return Math.max(1-smooth(u/.21),smooth((u-.88)/.29))
  }
  atm(t,journey.lens,true);r.render(scene,journey.lens)
  return darkness
 }
 if(camera.view?.enabled)camera.clearViewOffset()
 hemi.color.set(0xd4e7ff)
 if(closeView!==(select&&q.zoom)){closeView=select&&q.zoom;resize()}
 const mem=play&&st===3&&e<4.3,inspect=play&&st===5&&e<3.6,converse=play&&st===6&&e<24.9
 let pose={},pos=V(),target=V(),fov=45,fade=0,root=hero.root
 fill.intensity=select?1.64:start?1.05:intro?.29:.43;land.fall.visible=play
 root.visible=true
 root.position.set(play?s.x:0,0,play?-s.d:0);root.rotation.y=play?s.facing:0

 past.room.visible=intro;land.env.visible=!intro
 shade.visible=!intro
 let rev=st<6?0:smooth((s.d-31)/10)
 if(!intro)land.animate(t,s.d,st,rev,q.lead,e,play)
 fog.color.set(intro?0x677085:0x423f61);fog.density=intro?.052:select?.024:start?.028:mix(.032,.014,rev)
 hemi.intensity=intro?.77:select?2.36:1.18
 light.position.set(3*sin(t*.24)+2,4,intro?3:select?4:-3)
 light.intensity=intro?.57:select?1.55:1.34
 rim.position.set(-3,3,intro?-3:select?-5:4);rim.intensity=intro?1.36:select?1.48:1.84
 if(start){
 let a=low?0:sin(.12*t)*.27
 root.rotation.y=-.48+a*.26
 pose={look:.22*sin(t*.52),fear:.1,down:.22}
 pos.set(0,1.48,small?2.62:1.94)
 target.set(small?-.09:-.58,small?.94:1.24,0)
 fov=small?43:36
 light.position.set(-2,2,2);light.intensity=1.64
 rim.position.set(2,3,-2);rim.intensity=3.15
 }else if(select){
 let z=q.zoom?(small?1.1:.92):(small?3.49:3.16)
 root.rotation.y=q.rotation;pose={look:.16*sin(t*.77),fear:.16,talk:.82*smooth(((e%8)-1.8)/.32)*(1-smooth(((e%8)-3.55)/.36))}
 pos.set(0,q.zoom?1.555:1.13,z);target.set(0,q.zoom?1.524:.827,0);fov=q.zoom?35:43
 }else if(intro){
 past.update(e)
 let a=low?0:e,h=smooth((e-4.2)/3)*(1-smooth((e-26)/4))
 pose={show:e>5.49&&e<30.99,hold:h,look:.2-.98*smooth((e-11)/2),fear:smooth((e-11)/3),down:.9-smooth((e-11)/2)*.92,talk:e>13&&e<14?.8:0}
 root.rotation.y=-smooth((e-13)/6)*1.17
 if(e<5.5){root.visible=false;pos.set(.01+a*.015,1.48,.24);target.set(.023,.954,.671);fov=small?45:36}
 else if(e<11.5){pos.set(.76-.018*a,1.56,1.31);target.set(.053,1.35,.18);fov=small?42:35}
 else if(e<17){pos.set(.05-(a-11)*.06,1.57,.89);target.set(0,1.54,0);fov=31}
 else if(e<22){pos.set(.89,1.6,.85);target.set(-.4,1.21,-2.44);fov=44}
 else if(e<27){pos.set(-1.16+(a-22)*.084,1.43,-1.45);target.set(-1.05,1.41,-3.33);fov=54}
 else if(e<31){pos.set(-.8,1.49,.16);target.set(-.032,1.57,0);fov=30;pose.blink=smooth((e-28.5)/1.76)}
 else {pos.set(.25,1.24,1.19);target.set(.016,.95,.685);fov=32}
 if(e>27){
 const fall=smooth((e-27)/4)
 pose.down=fall*1.3
 root.position.y-=.29*fall
 target.y-=.22*fall
 if(!low){pos.y-=fall*.34;fov+=fall*9}
 }
 fade=Math.max(1-smooth(e/1.2),smooth((e-31.4)/2.3))
 }else if(play){
 let up=st===0?0:st===1?smooth(e/1.53):1
 let raise=mem?smooth(e/.84)*(1-smooth((e-3.35)/.84)):0
 pose={kneel:1-up,phase:q.phase,speed:q.speed,turn:q.turn,hold:raise,show:mem,down:(1-up)*.72+raise*.92+(inspect?.58:0),fear:st<3?.8:raise,look:converse?-.58+.09*sin(e*1.8):mem?.21:.2*sin(t*1.8),talk:converse&&e<24&&Math.floor(e/3)%2===0?.56:0}
 let ease=1-expDecay(dt,low?21:8.2)
 if(q.snap){yaw=s.yaw;pitch=q.pitch;q.snap=false}
 yaw+=angle(yaw,s.yaw)*ease;pitch=mix(pitch,q.pitch,ease)
 let dist=(small?4.35:4.08)+rev*(small?4.68:3.98)
 let zoom=dist
 for(let [x,z,w] of land.posts){
 let dx=x-s.x,dz=z+s.d,dot=dx*sin(yaw)+dz*cos(yaw),cross=abs(dx*cos(yaw)-dz*sin(yaw))
 if(dot>0&&cross<w+.25)zoom=Math.min(zoom,mix(Math.max(1.14,dot-w-.27),dist,smooth((cross-w+.1)/.35)))
 }
 if(s.d>15&&s.d<29)for(let k=0;k<20;k++){
 let delta=zoom*(k+1)/20
 if(abs(s.x+sin(yaw)*delta-2.46)<1.09&&abs(s.d-cos(yaw)*delta-21.6)<4.6){zoom=Math.max(1,delta-.42);break}
 }
 let y=mix(1.64+pitch*zoom,1.86,rev)
 pos.set(s.x+sin(yaw)*zoom,Math.max(.37,y),-s.d+cos(yaw)*zoom)
 target.set(s.x-.19*cos(yaw),1.17+rev*(small?2.94:2.51),-s.d+.19*sin(yaw))
 fov=(small?54:47)+(low?0:q.speed*.68)+rev*(small?13:15)
 if(mem){
 let focus=V(s.x-.095,1.4,-s.d-.17)
 let u=low?+(e>.32&&e<3.82):raise
 let a=yaw+angle(yaw,-2.629)*u,r=mix(zoom,1.182,u)
 pos.set(s.x+sin(a)*r,mix(pos.y,1.54,u),-s.d+cos(a)*r);target.lerp(focus,u);fov=mix(fov,small?48:42,u)
 }
 if(inspect){
 let f=smooth(e/.75)*(1-smooth((e-2.8)/.8))
 pos.lerp(V(-.42,.68,-9.48),f);target.lerp(V(-1.33,.53,-10.63),f)
 }
 if(converse){
 let f=smooth(e/.83)*(1-smooth((e-23.9)/1))
 pos.lerp(V(1.22,1.48,-27.52),f);target.lerp(V(.46,1.27,-29.98),f)
 }
 if(st===0){
  fade=1-smooth(e/1.02)
  pose.look=.65*sin(e*3.8)*smooth((e-1.5)/1.6)
  pose.down=.79-.61*smooth((e-2.5)/2.8)
  pose.talk=e>1&&e<2.55||e>3.72&&e<5.11?.57:0
 }
 if(end){root.rotation.y=PI}
 }
 hero.pose(t,pose);root.updateMatrixWorld(true)
 let wrist=hero.arms[1].wrist.localToWorld(V(0,-77,0))
 if(pose.show){
  const a=hero.talisman
  // Anchor the cord just outside the palm. Let the ring hang toward the floor.
  const anchor=hero.arms[1].wrist.localToWorld(V(-22,-83,17))
  const r=pos.clone().sub(anchor);r.y=0;r.normalize()
  a.position.copy(a.parent.worldToLocal(anchor.clone().addScaledVector(r,.024).add(V(0,-.033,0))))
  a.quaternion.copy(a.parent.getWorldQuaternion(new T.Quaternion()).invert())
   .multiply(new T.Quaternion().setFromEuler(new T.Euler(0,Math.atan2(r.x,r.z),.099*sin(2.2*t),'YXZ')))
 }
 palmShade.visible=play&&st===0
 palmShade.position.set(wrist.x,.009,wrist.z-.019)
 if(play&&st===0){
 let a=smooth((e-1.55)/3.4)
 if(low)a=e<2?0:1
 pos.lerp(wrist.clone().add(small?V(-.296,.222,-.165):V(-.255,.183,-.12)),1-a)
 pos.x-=sin(PI*a)*.93;pos.y+=sin(PI*a)*.43
 target.lerp(wrist.clone().add(V(0,0,-.017)),1-a)
 }
 shade.position.set(root.position.x,.012,root.position.z)
 for(let i=0;i<2;i++){
 let foot=hero.legs[i].foot.localToWorld(V(0,-73,62))
 soles[i].visible=shade.visible;soles[i].position.set(foot.x,.016,foot.z)
 soles[i].rotation.z=root.rotation.y;soles[i].material.opacity=clamp(1-foot.y*5)
 }
 const targetNear=play&&st===0&&e<5?.025:.08
 if(camera.near!==targetNear)camera.near=targetNear
 camera.fov=fov;camera.updateProjectionMatrix();camera.position.copy(pos);camera.lookAt(target)
 if(hero.sk?.material?.userData?.closeDetail){
  const hd=pos.distanceTo(V(root.position.x,root.position.y+1.25,root.position.z))
  hero.sk.material.userData.closeDetail.value=closeView?1:mix(.25,1,1-smooth((hd-1.8)/2.6))
 }
 if(intro&&!low)camera.rotateZ(-.24*smooth((e-27)/4))
 atm(t,camera);r.render(scene,camera)
 return fade
 }
 return {film,r,camera,hero,land,scene,resize}
}
const expDecay=(dt,k)=>Math.exp(-dt*k)
