import {T,V,C,group,place,grid,mesh,box,ball,lit,flat,lathe,line,canvas,batch,rng,clamp,mix,smooth,PI,TAU,cos,sin} from './form.js'
import {shadow,glow,radial,marble} from './land.js'
import {GLTFLoader} from './GLTFLoader.js'

const [atlas,panorama]=await Promise.all(['wood3','sky3'].map(name=>new T.TextureLoader().loadAsync('./'+name+'.png')))
atlas.colorSpace=T.SRGBColorSpace
function paint(x,y,color=0xffffff){
 const map=atlas.clone()
 map.repeat.set(.494,.494);map.offset.set(x*.5+.003,y*.5+.003)
 map.anisotropy=4
 return lit(color,{map,shininess:11})
}
const timber=paint(0,1,0x996b55),red=paint(0,0,0xb68370),lacquer=paint(1,0,0x68829b),silk=paint(1,1,0xf5d6b8)
const gold=lit(0xbd8e55,{shininess:54,specular:0x917153}),bronze=lit(0x705346),ink=lit(0x282135),bark=lit(0x40232d)
const grain=marble()
const rockSurface={map:grain,bumpMap:grain,bumpScale:.023,specular:0x304560,shininess:36}
const slate=lit(0x465474,rockSurface),stone=lit(0x64748f,rockSurface),jade=lit(0x367773),rice=lit(0xede3c7),waterInk=lit(0x304860)
const moon=flat(0xb6e8ff),amber=flat(0xffc77b),vermillion=lit(0xb63640),paper=lit(0xd4b685)

panorama.colorSpace=T.SRGBColorSpace
panorama.wrapS=T.RepeatWrapping
panorama.repeat.set(3,1)
function distance(p,warm,rand){
 const mat=flat(warm?0xe8d6dc:0x779ccd,{map:panorama,fog:false,transparent:true,opacity:warm?.81:.56,side:T.BackSide,depthWrite:false})
 mat.customProgramCacheKey=()=> 'panorama-feather'
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float u=fract(vMapUv.x);
   float seam=smoothstep(0.,.052,min(u,1.-u));
   diffuseColor.a*=smoothstep(.0,.14,vMapUv.y)*(1.-smoothstep(.79,.999,vMapUv.y))*seam;
  `)
 }
 const far=mesh(p,new T.CylinderGeometry(55,55,35,96,1,true),mat,0,1,-4)
 far.renderOrder=-5;far.userData.live=true
 for(let i=0;i<32;i++){
  const angle=rand()*TAU
  const mist=place(p,new T.Sprite(new T.SpriteMaterial({map:radial,color:warm?0xa589ad:0x82accc,opacity:.28,transparent:true,depthWrite:false})),(11+14*rand())*sin(angle),rand()*2.9-.7,(11+rand()*14)*cos(angle)-7)
  mist.scale.set(17,3.41,1)
 }
}
const loaded={}
export async function loadTools(){
 for(const id of ['Mirror','Lamp']){
  const asset=await new GLTFLoader().loadAsync('./'+id+'.glb')
  const bounds=new T.Box3().setFromObject(asset.scene)
  const size=bounds.getSize(V())
  const pivot=new T.Group()
  pivot.add(asset.scene)
  asset.scene.position.sub(bounds.getCenter(V()))
  pivot.scale.setScalar((id==='Lamp'?.49:.35)/size.y)
  loaded[id]=pivot
 }
}
const cylinder=new T.CylinderGeometry(1,1,1,16)
function post(p,m,x,y,z,r,h){
 const o=mesh(p,cylinder,m,x,y,z)
 o.scale.set(r,h,r);return o
}
function sign(p,text,x,y,z,w,h){
 const t=canvas(768,208,c=>{
  c.fillStyle='#201927';c.fillRect(0,0,768,208)
  c.strokeStyle='#d5a972';c.lineWidth=3;c.strokeRect(9,9,750,190)
  c.fillStyle='#ffda96';c.font='130px STKaiti,serif';c.textAlign='center'
  c.fillText(text,384,149,690)
 })
 return mesh(p,new T.PlaneGeometry(w,h),flat(0xffffff,{map:t}),x,y,z)
}
function lamp(p,x,y,z,warm=true,r=.22){
 const m=warm?amber:moon
 ball(p,m,x,y,z,r,r*1.53,r)
 for(const s of [-1,1])post(p,gold,x,y+s*r*1.39,z,r*.72,r*.25)
 for(let j=0;j<6;j++){
  const a=j*PI/3
  post(p,bronze,x+cos(a)*r*.94,y,z+sin(a)*r*.94,.009,r*2.18)
 }
 post(p,vermillion,x,y-r*2.28,z,r*.07,r*1.6)
 glow(p,x,y,z+.03,r*6.8,warm?0xff8536:0x72b4f8,.58)
}
function column(p,x,z,height,warm,r=.17){
 post(p,warm?red:slate,x,height/2,z,r,height)
 for(const y of [.14,.45,height-.6,height-.22])post(p,gold,x,y,z,r*1.24,.065)
 box(p,stone,x,.11,z,r*3,.22,r*3)
}
function roof(p,x,h,z,w,d,scale=1){
 const rise=(u,v)=>h+scale*(1.12*(1-Math.pow(Math.abs(v),.69))+.56*Math.pow(Math.abs(u),5)*(.5+.5*Math.abs(v)))
 const o=mesh(p,grid(30,14,(a,b)=>[x+(a-.5)*w,rise(2*a-1,2*b-1),z+(b-.5)*d]),lacquer)
 o.geometry.computeVertexNormals()
 for(const side of [-1,1]){
  const pts=[]
  for(let i=0;i<=12;i++){
   const u=i/6-1
   pts.push([x+u*w*.5,rise(u,side),z+side*d*.5])
  }
  line(p,bronze,pts,.081*scale,28)
  line(p,gold,pts.map(([a,b,c])=>[a,b+.07*scale,c+.028*side]),.024*scale,28)
 }
 box(p,ink,x,h-.06,z,w*.89,.16,d*.84)
 box(p,red,x,h-.2,z,w*.85,.21,d*.8)
 box(p,gold,x,h-.32,z,w*.84,.032,d*.79)
}
function house(p,x,z,w,levels,warm=false){
 for(let i=0;i<levels;i++){
  const h=i*3.25
  box(p,ink,x,h+1.6,z,w,3.2,w*.75)
  box(p,warm?silk:waterInk,x,h+1.58,z+w*.38,w*.89,1.76,.085)
  for(let j=-6;j<=6;j++)box(p,j%3?bronze:timber,x+j*w*.074,h+1.65,z+w*.39,.084,2.8,.16)
  for(const y of [.64,1,2.11,2.46])box(p,timber,x,h+y,z+w*.39,w,.088,.19)
  roof(p,x,h+3.1,z,w*1.25,w*.98,.87)
 }
}
function rail(p,x,z,d,h=.84){
 for(const y of [.23,h])box(p,slate,x,y,z,.145,.13,d)
 for(let i=0;i<=Math.floor(d/2);i++){
  const zz=z+d/2-i*2
  box(p,stone,x,h*.6,zz,.205,h*1.27,.205)
  box(p,gold,x,h*1.19,zz,.243,.042,.243)
  ball(p,stone,x,h*1.36,zz,.139,.15,.139)
 }
}
function pool(p,mirror){
 const material=new T.ShaderMaterial({
  uniforms:{time:{value:0}},side:T.DoubleSide,transparent:mirror,depthWrite:!mirror,
  vertexShader:'varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 P;uniform float time;
   void main(){
    vec2 a=P.xy;
    float wave=sin(a.x*3.+a.y*13.+time)*.075+sin(a.y*33.+time*.85+sin(a.x*5.))*.058;
    float w=abs(sin(a.x*.81+sin(a.y*.32)*.15+wave*2.3));
    float detail=sin(a.y*67.+time+sin(a.x*1.34+a.y*.11)*3.)*sin(a.x*6.+sin(a.y*7.3)+time*.53);
    vec3 c=mix(vec3(.013,.035,.074),vec3(.065,.17,.21),.5+wave);
    c+=vec3(.14,.32,.52)*max(0.,.9-w*5.)*max(0.,detail+wave);
    c+=vec3(.2,.33,.47)*pow(max(0.,detail),9.)*.24;
    c+=vec3(.13,.11,.15)*smoothstep(.104,.129,wave)*max(0.,detail);
    gl_FragColor=vec4(mix(c*.73,vec3(.082,.092,.161),smoothstep(9.,39.,length(a))),${mirror?'.46':'1.'});
    #include <colorspace_fragment>
   }`
 })
 const surface=mesh(p,new T.PlaneGeometry(136,136),material,0,-.26,-6)
 surface.rotation.x=-PI/2
 surface.userData.live=true;surface.renderOrder=2
 return material.uniforms.time
}
function tree(p,x,z,seed,warm=false){
 const rand=rng(seed)
 const shades=warm?[lit(0xa13642),lit(0xb75152),lit(0x762435)]:[lit(0x604260),lit(0x3c385b),lit(0x74415c)]
 const start=[x,0,z]
 for(let i=0;i<8;i++){
  const a=i*2.38,r=1.23+rand()*2.3,y=3+rand()*2.4
  const end=[x+r*sin(a),y,z+r*cos(a)]
  line(p,bark,[start,[x+.26,1.4,z-.18],[x-.23,2.42,z],[x+r*sin(a)*.72,y-.66,z+r*cos(a)*.7],end],i===0?.21:.103,11)
  for(let k=0;k<29;k++){
   const dx=(rand()-.5)*2,dz=(rand()-.5)*2
   const leaf=mesh(p,new T.IcosahedronGeometry(.52),shades[k%3],end[0]+dx,end[1]+rand()*.7-.36,end[2]+dz)
   leaf.scale.set(.91,.34,.86);leaf.rotation.z=rand()-.5
  }
 }
}
function stool(p,x,z,m=timber){
 box(p,m,x,.45,z,.85,.085,.56)
 for(const a of [-1,1])for(const b of [-1,1])box(p,m,x+a*.32,.21,z+b*.2,.06,.42,.06)
}
function table(p,x,z,w=2){
 box(p,timber,x,.75,z,w,.122,1)
 box(p,gold,x,.686,z,w*.99,.026,.96)
 for(const a of [-1,1])for(const b of [-1,1]){
  box(p,timber,x+a*(w*.5-.12),.345,z+b*.39,.11,.69,.11)
  box(p,gold,x+a*(w*.5-.12),.125,z+b*.39,.13,.05,.13)
 }
}
function cabinet(p,x,z,archive=false){
 box(p,timber,x,1.88,z,2.48,3.76,.4)
 for(let i=0;i<6;i++){
  const y=.17+i*.57
  box(p,bronze,x,y,z+.24,2.57,.077,.58)
  for(let k=0;k<6;k++){
   const xx=x+(k-2.5)*.384
   if(archive){
    box(p,(k+i)%3?slate:bronze,xx,y+.26,z+.26,.35,.43,.38)
    box(p,paper,xx,y+.27,z+.46,.12,.26,.012)
    box(p,ink,xx,y+.29,z+.47,.04,.13,.013)
   }else{
    const style=(k+i)%4,zz=z+.34
    const bodyMat=[jade,rice,bronze,red][style]
    const profile=style===2?
     [[.038,.062],[.11,.124],[.19,.102],[.245,.052],[.31,.086],[.36,.048],[.385,.058]]:
     style===3?
     [[.038,.084],[.15,.114],[.28,.112],[.31,.095]]:
     [[.038,.074],[.09,.122],[.21,.146],[.29,.132],[.345,.074],[.38,.082],[.395,.072]]
    lathe(p,bodyMat,profile,14,7,([a,b,c])=>[a+xx,b+y,c+zz])
    post(p,gold,xx,y+.046,zz,.078,.016)
    const neckY=style===3?y+.315:y+.355,neckR=style===2?.054:style===3?.096:.074
    post(p,gold,xx,neckY,zz,neckR,.018)
    post(p,vermillion,xx,neckY+.016,zz,neckR*1.04,.014)
    const capY=style===3?y+.348:y+.402
    lathe(p,style===1?vermillion:paper,[[0,neckR*1.12],[.028,neckR*1.06],[.052,.044]],10,4,([a,b,c])=>[a+xx,b+capY,c+zz])
    post(p,ink,xx,capY+.048,zz,.024,.018)
    const tagZ=zz+(style===2?.116:style===3?.116:.146)
    box(p,paper,xx,y+.21,tagZ,.058,.155,.009)
    box(p,vermillion,xx,y+.268,tagZ+.005,.026,.024,.005)
    box(p,ink,xx,y+.188,tagZ+.005,.014,.095,.005)
   }
  }
 }
}
export function bowl(p){
 const o=group(p)
 lathe(o,rice,[[0,.042],[.012,.048],[.028,.076],[.064,.104],[.088,.111],[.095,.106]],36,15)
 const foot=mesh(o,new T.TorusGeometry(.044,.0035,6,32),gold,0,.004,0)
 foot.rotation.x=PI/2
 const edge=mesh(o,new T.TorusGeometry(.108,.0028,7,56),gold,0,.095,0)
 edge.rotation.x=PI/2
 const soup=o.userData.broth=lit(0x9f532b,{shininess:96,specular:0xc8fff0,emissive:0x1b3430,emissiveIntensity:.24})
 ball(o,soup,0,.083,0,.103,.0035,.103)
 const auraMat=flat(0x9bf5e4,{transparent:true,opacity:.26,depthWrite:false})
 const aura=mesh(o,new T.RingGeometry(.048,.094,32),auraMat,0,.0875,0)
 aura.rotation.x=-PI/2
 for(let i=0;i<5;i++){
  const a=i*TAU/5
  ball(o,moon,.056*sin(a),.088,.056*cos(a),.0032,.0016,.0032)
 }
 for(let i=0;i<10;i++){
  const a=i*TAU/10
  ball(o,jade,.098*sin(a),.054,.098*cos(a),.011,.018,.005).rotation.y=a
 }
 batch(o);return o
}
// Gloss of the lacquered planks. Reflections are analytic streaks under each light.
const polished=paint(0,1,0xd3a184)
polished.shininess=32
polished.specular.set(0x322320)
polished.customProgramCacheKey=()=> 'inn-lacquer'
polished.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 floorPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n floorPoint=(modelMatrix*vec4(position,1.)).xyz;')
 s.fragmentShader='varying vec3 floorPoint;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 viewRay=normalize(cameraPosition-floorPoint);
 vec2 hit=floorPoint.xz-viewRay.xz*2.72/max(.07,viewRay.y);
 vec2 pt=floorPoint.xz;
 float grain=sin(pt.y*225.+4.*sin(pt.x*11.))*.044+sin(pt.y*66.+pt.x*5.1)*.041;
 float fall=exp(-.24*pow(max(abs(pt.x)-4.,0.),2.));
 float streak=0.;
 for(int i=0;i<4;i++){
  vec2 delta=vec2(abs(hit.x)-4.22+grain,hit.y-1.+float(i)*3.28);
  streak+=.49*exp(-dot(delta*vec2(1.49,.46),delta*vec2(1.49,.46)));
  delta=vec2(abs(pt.x)-3.36+grain,pt.y-1.+float(i)*3.28);
  streak+=.32*exp(-dot(delta*vec2(1.68,.96),delta*vec2(1.68,.96)));
 }
 float x2=(abs(pt.x)-1.71+grain)*1.98;
 float sheen=exp(-x2*x2)*exp(-.085*(pt.y+7.)*(pt.y+7.));
 float center=exp(-pt.x*pt.x*.36)*(.11+.15*max(0.,-pt.y/9.));
 outgoingLight=outgoingLight*.84+fall*(vec3(1.,.42,.11)*(streak+.48*sheen)+vec3(.86,.47,.41)*center)*(.95+grain);
 #include <opaque_fragment>`)
}
export {distance,post,sign,lamp,column,roof,house,rail,pool,tree,stool,table,cabinet,polished,timber,red,lacquer,silk,gold,bronze,ink,bark,slate,stone,jade,rice,waterInk,moon,amber,vermillion,paper,loaded}
