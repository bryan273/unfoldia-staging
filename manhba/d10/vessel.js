import {T,V,C,mesh,ball,group,grid,lathe,lit,batch,line,cos,sin,PI,TAU,clamp} from './form.js'
// A shallow moving surface. Pigment swirls with the ladle. Lantern reflections
// remain in the room's frame instead of spinning with the soup.
export function porcelain(stove){
 const u={clock:{value:0},spin:{value:0},pigment:{value:C(0x6bd4c4)},mystery:{value:0},boil:{value:0},pulse:{value:1},reverse:{value:1},origin:{value:new T.Vector2()}}
 const foam=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:`
 varying vec2 st;
 void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 varying vec2 st;
 uniform vec3 pigment;
 uniform float clock,spin,mystery,boil,pulse,reverse;
 uniform vec2 origin;
 float rnd(vec2 p){
   vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
   a+=dot(a,a.yzx+19.19);
   return fract((a.x+a.y)*a.z);
 }
 float silk(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+vec2(1.)),f.x),f.y);
 }
 mat2 twirl(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 void main(){
  vec2 p=vec2(st.x,-st.y);
  float r=length(p);
  float t=clock*.29;
  float ripple=length(p-origin);
  float wave=cos(35.*ripple-28.*pulse)*exp(-20.*abs(ripple-pulse*1.75))*(1.-pulse);
  float curl=reverse*(r*4.28+.34*sin(5.*r+t)+t*.32)+spin;
  vec2 v=twirl(-curl)*p;
  float n=silk(v*3.2+vec2(t*.1,0.));
  float veins=silk(v*vec2(3.2,7.4)+n*3.3+vec2(.0,t*.53));
  float mist=silk(v*vec2(6.,15.)+veins*1.76-t*.43);
  float w=mix(veins,mist,.34);
  float fil=1.-smoothstep(.006,.038,abs(w-.53));
  float edge=smoothstep(.62,1.,r);
  vec3 gold=vec3(1.,.76,.43);
  vec3 jadeMist=vec3(.36,.94,.86);
  vec3 foam=reverse>0.?jadeMist:vec3(1.,.53,.45);
  vec3 night=reverse>0.?vec3(.028,.085,.14):vec3(.24,.009,.061);
  vec3 deepBase=mix(vec3(.08,.24,.23),pigment,.66);
  vec3 soup=deepBase*(.52+.46*w+.24*n+.24*boil);
  soup+=mix(jadeMist,vec3(1.,.82,.52),.45)*(.14+.32*boil)*pow(max(w,.0),3.2)+fil*.085;
  vec3 clouds=mix(night,deepBase,.24+.48*veins+.14*mist);
  clouds=mix(clouds,foam,clamp(.74*smoothstep(.3,.88,w)+.2*fil+.2*mist-.12,0.,.86));
  float spiritBlend=max(mystery,.44);
  vec3 c=mix(soup,clouds,spiritBlend);
  c*=1.-.46*edge;
  vec2 shine=p+.035*(mist-.46)+.031*vec2(wave,veins);
  float lamp=exp(-dot(pow(abs((shine-vec2(-.28,-.49))*vec2(3.,9.)),vec2(2.)),vec2(1.)));
  lamp+=.77*exp(-dot(pow(abs((shine-vec2(.55,-.47))*vec2(10.,3.)),vec2(2.)),vec2(1.)));
  float contour=abs(r-.976+.009*sin(21.*r+t+veins*3.));
  float mote=smoothstep(.76,.95,mist)*smoothstep(.25,.75,veins);
  vec3 moteCol=mix(jadeMist,gold,rnd(floor(v*5.)));
  c+=gold*(.16+.26*mist)*lamp+gold*.62*exp(-124.*contour);
  c+=foam*(.12+.2*spiritBlend)*wave;
  c+=moteCol*mote*(.42+.28*boil);
  c+=vec3(.78,.97,1.)*smoothstep(.84,.96,mist)*.38;
  float alpha=clamp(.80+.14*edge+.14*fil+.08*boil,0.,.96);
  gl_FragColor=vec4(max(c,vec3(.004)),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
 `})
 const surface=mesh(stove,new T.CircleGeometry(.210,88),foam,0,.2551,0)
 surface.rotation.x=-PI/2
 const ceramic=lit(0x172a48,{specular:0x96b1c9,shininess:69}),rim=lit(0xc78136,{specular:0xffd689,shininess:42}),pearl=lit(0xffdd9a)
 const border=group(stove)
 lathe(border,ceramic,[[.253,.209],[.264,.214],[.271,.218],[.276,.225]],96,7)
 for(let r of [.212,.219,.227])mesh(border,new T.TorusGeometry(r,r===.227?.0028:.0014,7,88),rim,0,r===.212?.261:.276,0).rotation.x=PI/2
 for(let j=0;j<36;j++){
  let a=j*TAU/36
  ball(border,j%3?rim:pearl,.222*sin(a),.277,.222*cos(a),.0018,.002,j%3?.0018:.0045).rotation.y=a
 }
 batch(border)
 const spoonWake=group(stove)
 const jadeMote=lit(0x88f7e6,{emissive:0x2bb8a5,transparent:true,opacity:.72,depthWrite:false,specular:0xffffff})
 const amberMote=lit(0xffd284,{emissive:0xc97b28,transparent:true,opacity:.7,depthWrite:false,specular:0xffffff})
 const bubbles=Array.from({length:21},(_,i)=>{
  const a=i*2.399
  return ball(spoonWake,i%3?jadeMote:amberMote,(.17-.023*sin(i*1.7))*cos(a),.257,(.17-.023*sin(i*1.7))*sin(a),.005)
 })
 const jewels=group(stove),star=lit(0xe0e9ff,{emissive:0x824cef,shininess:81})
 for(let i=0;i<9;i++){
  const a=i*2.399,r=.063+.012*i
  mesh(jewels,new T.OctahedronGeometry(i?.005:.016),i?pearl:star,r*sin(a),.279,r*cos(a))
 }
 batch(jewels)
 let previous,swirl=0
 return (s,t,ui,base,heat,rite)=>{
  const visible=!!ui
  surface.visible=border.visible=visible
  jewels.visible=spoonWake.visible=false
  if(!visible){previous=null;swirl=0;return 0}
  const trial=s.docket.guests[s.docket.active]?.mixture
  const memory=ui.menu.cam==='memoryPot',ceremony=ui.menu.cam==='ritual'
  const alpha=ui.spoonAngle??0
  if(previous!=null)swirl+=Math.atan2(sin(alpha-previous),cos(alpha-previous))
  previous=alpha
  u.mystery.value=ceremony?(trial.stage===5?.5:heat===2?.41:trial.stage?1:.16):memory&&s.recall.step>=3?.85:.36
  u.reverse.value=memory?-1:1
  u.clock.value=ui.low?0:t
  u.spin.value=.66*swirl
  u.boil.value=heat/3
  u.pigment.value.copy(base)
  if(s.service?.item===3&&s.service.step<3)u.pigment.value.set(0x467a7c)
  if(!ceremony&&!memory)u.pigment.value.multiplyScalar(.84)
  u.pulse.value=ui.dropped&&!ui.low?clamp((t-ui.dropped.at)*1.27):1
  u.origin.value.set(.35,-.07)
  spoonWake.visible=!ui.low
  if(spoonWake.visible)bubbles.forEach((p,j)=>{
   const life=(t*(.68+heat*.26)+j*.38)%1
   const q=(.0022+.0014*heat)*sin(PI*life)*(1.28+.52*cos(j))
   p.scale.set(q,q*.74,q)
   p.position.y=.257+.006*life
  })
  jewels.visible=ceremony&&trial.stage>=3&&trial.stage<5&&heat!==2
  jewels.rotation.y=-swirl-.12*t;jewels.position.y=.003*sin(t*2)
  return -swirl*.81
 }
}


const recipes=new Map()
const root=lit(0xfcc976),saffron=lit(0xbd6031),velvet=lit(0x934532),cap=lit(0x592c26),ivory=lit(0xffe4ae),fresh=lit(0x568235),mint=lit(0x9abe55)
function style(id){
 if(recipes.has(id))return recipes.get(id)
 const g=new T.Group()
 for(let j=0;j<({0:4,1:10,2:4,3:6,tea:5,6:3})[id];j++){
  const a=j*2.399,r=.04+.024*(j%5),x=cos(a)*r,z=sin(a)*r
  const place=(m,y,w,h,d,b=0)=>{const f=ball(g,m,x,y,z,w,h,d);f.rotation.y=a+b;return f}
  if(id===1){
   place(saffron,.001,.009,.004,.046)
   place(root,.004,.008,.003,.043)
   for(let k=0;k<2;k++){
    const q=place(ivory,.006,.0008,.001,.03)
    q.position.x+=.003*(k?1:-1)*cos(a);q.position.z-=.003*(k?1:-1)*sin(a)
   }
  }else if(id===2||id===6){
   place(cap,.001,.045,.012,.04)
   place(velvet,.008,.042,.012,.038)
   for(let side of [-1,1])place(ivory,.019,.003,.0027,.022,side*.73)
  }else if(id===3||id==='tea'){
   const q=id==='tea'?.55:1
   place(j%2?mint:fresh,.003,.024*q,.006,.052*q)
   place(id==='tea'?fresh:ivory,.008,.0024*q,.002,.05*q)
   for(let k of [-1,1]){
    const vein=place(mint,.008,.0015,.001,.014*q,k*.7)
    vein.position.x+=k*.008*q*cos(a);vein.position.z-=k*.008*q*sin(a)
   }
  }else{
   place(root,.002,.038,.006,.038)
   place(ivory,.006,.037,.006,.037)
   for(let k=0;k<7;k++)ball(g,saffron,x+.024*cos(k*TAU/7),.010,z+.024*sin(k*TAU/7),.004,.0015,.005)
  }
 }
 const extras=id===6?42:id==='tea'?0:9
 for(let i=0;i<extras;i++){
  const a=i*2.4,r=.056+.107*(i%9)/9
  ball(g,id===6?ivory:mint,r*cos(a),.004,r*sin(a),.004,.003,.009).rotation.y=a
 }
 batch(g);recipes.set(id,g)
 return g
}
// Share the batched geometry across pot, travelling bowl and table settings.
const plates=new WeakMap()
export function topping(parent,kind,pot=false){
 const active=plates.get(parent)
 if(active&&active.kind===kind)return active.node
 if(active){parent.remove(active.node);plates.delete(parent)}
 if(kind==null)return null
 const node=style(kind).clone()
 node.position.y=pot?.257:.086
 if(!pot)node.scale.set(.48,.34,.48)
 parent.add(node);plates.set(parent,{node,kind})
 return node
}

