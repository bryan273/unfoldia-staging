import {T,mesh,clamp} from './form.js'
// A live portrait layer of the same skinned avatar, with a small ripple at the brook, lotus pools and quay.
// The inspection camera faces the water or mirror. No secondary copy of the avatar.
export function portraitReflection(scene,renderer){
 const eye=new T.PerspectiveCamera(37,1,.035,8)
 eye.layers.set(2)
 let buffer,screen
 const make=()=>{
  buffer=new T.WebGLRenderTarget(384,384,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  const m=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:{portrait:{value:buffer.texture},time:{value:0},water:{value:0},strength:{value:1}},
   vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 uv0;uniform float time,water,strength;uniform sampler2D portrait;
    void main(){
     vec2 p=uv0;
     float d=length(p-.5);
     p.x=1.-p.x+water*(.005*sin(110.*p.y+time*2.75)+.012*sin(39.*d-2.*time));
     p.y=mix(p.y,1.-p.y,water);
     vec4 image=texture2D(portrait,p);
     vec3 tint=mix(vec3(1.,.92,.78),vec3(.67,.84,1.),water);
     gl_FragColor=vec4(image.rgb*tint*1.17,image.a*strength*mix(.95,.8,water)*(1.-smoothstep(.41,.495,d)));
     #include <colorspace_fragment>
    }`
  })
  screen=mesh(scene,new T.PlaneGeometry(1,1),m)
  screen.rotation.order='YXZ'
  screen.renderOrder=4
 }
 const waterSpot=(zone,x,z)=>{
  if(zone==='brook'&&z>=-3.5&&z<=3.2&&Math.abs(x)<=3.5){
   return {wx:clamp(x,-1.35,1.35),wy:.148,wz:-.91,sx:2.4,sy:2.4,strength:.58}
  }
  if(zone==='front'){
   const px=x>=0?8:-8,pz=1
   const dx=Math.max(0,Math.abs(x-px)-5.45),dz=Math.max(0,Math.abs(z-pz)-6.25),dist=Math.hypot(dx,dz)
   if(dist<2.6)return {wx:clamp(x,px-4,px+4),wy:.088,wz:clamp(z,pz-4.8,pz+4.8),sx:2.2,sy:2.2,strength:.54*(1-dist/2.8)}
  }
  if(zone==='quay'){
   if(Math.hypot(x,z-13.22)<1.8&&Math.abs(x)<1.6)return {wx:0,wy:.017,wz:13.22,sx:1.4,sy:1.4,strength:.48}
   if(z>=6.4&&(Math.abs(x)>=1.25||z>=14)){
    const end=z>=14.4&&Math.abs(x)<2.1
    const wx=end?x:(x>=0?1:-1)*Math.max(3.65,Math.abs(x)+1.25),wz=end?Math.max(z+1.25,16.85):z
    return {wx,wy:-.232,wz,sx:2.35,sy:2.35,strength:.52}
   }
  }
  return null
 }
 return (hero,cam,t,zone='')=>{
  if(screen)screen.visible=false
  if(!hero?.root?.visible)return
  const inspect=cam==='still7'||cam==='mirror7'
  const spot=cam==='still7'?{wx:0,wy:.151,wz:-.91,sx:2.57,sy:2.53,strength:1}:cam==='mirror7'?null:waterSpot(zone,hero.root.position.x,hero.root.position.z)
  const water=cam==='still7'||!!spot
  if(!inspect&&!spot)return
  if(!buffer)make()
  const center=hero.root.position
  hero.root.traverse(o=>o.layers.enable(2))
  scene.traverseVisible(o=>{if(o.isLight)o.layers.enable(2)})
  const height=water?1.32:1.44
  let yaw=0
  if(spot&&cam!=='still7'){
   const vx=spot.wx-center.x,vz=spot.wz-center.z,len=Math.hypot(vx,vz)||1
   const dx=vx/len,dz=vz/len
   eye.position.set(center.x+dx*1.88,height-.14,center.z+dz*1.88)
   yaw=Math.atan2(-dx,-dz)
  }else{
   eye.position.set(center.x,height-.14,center.z-(water?1.88:1.59))
  }
  eye.lookAt(center.x,height,center.z)
  const color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
  const old=renderer.getRenderTarget(),bg=scene.background
  try{
   scene.background=null
   renderer.setClearColor(0x000000,0);renderer.setRenderTarget(buffer);renderer.clear();renderer.render(scene,eye)
  }finally{
   hero.root.traverse(o=>o.layers.disable(2))
   renderer.setRenderTarget(old);renderer.setClearColor(color,alpha);scene.background=bg
  }
  screen.material.uniforms.time.value=t
  screen.material.uniforms.water.value=Number(water)
  screen.material.uniforms.strength.value=spot?spot.strength:1
  if(spot){
   screen.rotation.set(-Math.PI/2,yaw,0)
   screen.position.set(spot.wx,spot.wy,spot.wz)
   screen.scale.set(spot.sx,spot.sy,1)
  }else{
   screen.rotation.set(0,0,0)
   screen.position.set(3.9,1.38,-3.107)
   screen.scale.setScalar(1.041)
  }
  screen.visible=true
 }
}
