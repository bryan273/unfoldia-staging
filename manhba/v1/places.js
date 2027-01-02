import {project,workshops,shiftCamera} from './shiftWorld.js'
import {T,V,C,group,place,grid,mesh,box,ball,lit,flat,lathe,line,canvas,batch,rng,clamp,mix,smooth,PI,TAU,cos,sin} from './form.js'
import {gateShape,shadow,glow,radial,marble} from './land.js'
import {costume} from './regalia.js'
import {kitchen} from './kitchen.js'
import {keepsakes} from './keepsakes.js'
import {hand} from './figure.js'
import {dress} from './rig.js'
import {beats,near,aligned} from './journey.js'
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
    ball(p,[rice,jade,bronze][(k+i)%3],xx,y+.21,z+.34,.142,.18,.142)
    post(p,ink,xx,y+.39,z+.34,.085,.08)
   }
  }
 }
}
export function bowl(p){
 const o=group(p)
 lathe(o,rice,[[0,.044],[.014,.054],[.037,.084],[.081,.105],[.09,.109],[.094,.104]],36,15)
 const edge=mesh(o,new T.TorusGeometry(.106,.0025,7,56),gold,0,.093,0)
 edge.rotation.x=PI/2
 const soup=o.userData.broth=lit(0x9f532b,{shininess:93,specular:0xffd449})
 ball(o,soup,0,.083,0,.105,.003,.105)
 for(let i=0;i<3;i++){
  const petal=ball(o,rice,.032+.014*i,.086,.012*sin(i*2),.008,.0015,.017)
  petal.rotation.y=.6-i*.76
 }
 for(let i=0;i<7;i++)ball(o,gold,-.076+i*.007,.086,.046*sin(i*2.11),.0028,.001,.003)
 for(let i=0;i<9;i++)ball(o,waterInk,.096*sin(i*.698),.062,.096*cos(i*.698),.006,.012,.006)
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
function innFront(p){
 const garden=group(p,0,0,-9.34)
 const vista=panorama.clone()
 vista.repeat.set(1,1);vista.offset.set(0,0);vista.needsUpdate=true
 const scenery=flat(0xe2bacf,{map:vista,fog:false})
 mesh(garden,new T.PlaneGeometry(29,11.4),scenery,0,2.07,-7.9)
 mesh(garden,new T.PlaneGeometry(39,14.4),scenery,0,2.54,18.85)
 const seed=rng(51)
 const petals=[lit(0xbd5162),lit(0xed8583),lit(0xe8a6a3),lit(0x932b45)]
 const blossom=new T.IcosahedronGeometry(.055,0)
 box(garden,polished,0,-.082,-1.09,6,.147,2.18)
 box(garden,red,0,4.67,0,10.6,2.29,.29)
 box(garden,timber,0,3.46,.14,10.5,.26,.73)
 for(const s of [-1,1]){
  box(garden,red,3.72*s,1.78,0,3.3,3.53,.25)
  column(garden,s*2.09,.27,3.54,true,.12)
  for(let j=0;j<11;j++){
   post(garden,red,s*(.08+j*.19),.38,-1.86,.025,.77)
   post(garden,gold,s*(.08+j*.19),.56,-1.86,.036,.15)
  }
  lamp(garden,s*1.64,2.66,.21,true,.181)
  lamp(garden,s*1.74,.95,-1.88,true,.133)
  for(let j=0;j<12;j++){
   const z=-4.17+s*.69*sin(j)
   const x=s*(2.46+1.19*cos(j*.87))
   const y=2.15+.92*sin(j*.92)
   line(garden,bark,[[2.6*s,1.04,-3.84],[2.3*s,1.86,-3.96],[(x+.33*s),y-.32,z],[x,y,z]],.029,12)
   for(let n=0;n<39;n++){
    const o=mesh(garden,blossom,petals[n%4],x+seed()*.94-.47,y+seed()*.47-.235,z+seed()*.58-.29)
    o.scale.set(1.52,.64,.92);o.rotation.z=seed()-.51
   }
  }
  line(garden,bark,[[s*2.7,-1,-4],[s*2.52,1.44,-3.8],[s*2,2.64,-4]],.108)
  for(const z of [1.84,7.79]){
   const offset=z<3?1.026:1.11
   const silkCurtain=mesh(garden,grid(34,28,(u,v)=>{
    const gather=sin(v*PI*.89)
    const x=2.08+.93*gather+(1.12-.78*gather)*u
    return [(x+offset)*s,3.64-3.46*v,.013+z+.086*sin(u*31)-gather*.25]
   }),silk)
   silkCurtain.geometry.computeVertexNormals()
   line(garden,gold,[[(2.99+offset)*s,1.84,z-.16],[(3.22+offset)*s,1.78,z-.11],[(3.45+offset)*s,1.83,z-.22]],.028)
  }
 }
 box(garden,timber,0,.764,-1.86,4.66,.082,.121)
 box(garden,gold,0,.804,-1.86,4.66,.017,.127)
 for(let i=0;i<=34;i++)post(garden,red,(i-17)*.252,3.95,.56,.034,.73)
 for(const y of [3.61,4.29]){
  box(garden,red,0,y,.55,9.16,.092,.127)
  box(garden,gold,0,y+.047,.55,9.16,.014,.13)
 }
 glow(garden,0,1.48,-2.8,5.1,0xffb775,.38)
 batch(garden)
}
function chamber(p,archive=false,garden=false){
 for(const side of [-1,1]){
  for(let i=0;i<4;i++){
   const z=1-i*3.28
   column(p,side*4.72,z,5.75,!archive,.21)
   if(!garden){
    box(p,archive?slate:silk,side*5.09,2.44,z-1.58,.14,5,3.24)
    for(let j=0;j<7;j++)box(p,timber,side*4.95,2.3,z-j*.46,.09,4.6,.083)
    box(p,red,side*4.96,1.36,z-1.58,.14,.11,3.21)
   }
   lamp(p,side*4.22,2.73,z,!archive,.25)
  }
  if(!garden){
   if(archive||side<0)cabinet(p,side*3.34,-8.91,archive)
   if(archive)cabinet(p,side*1.14,-8.91,true)
   box(p,timber,side*4.2,4.1,-3.88,1.6,.22,11.6)
   box(p,gold,side*3.41,4.04,-3.88,.07,.063,11.6)
   for(let i=0;i<25;i++)post(p,red,side*3.47,4.47,1.1-i*.41,.043,.65)
   box(p,red,side*3.46,4.8,-3.9,.1,.09,10.7)
  }
 }
 if(!garden){
  for(let i=0;i<6;i++)box(p,red,0,5.32,1-i*2,10.6,.25,.29)
  box(p,timber,0,5.84,-3.87,10.7,.23,13)
  if(archive)box(p,slate,0,2.88,-9.45,10.7,5.76,.23)
  else innFront(p)
  sign(p,archive?'判 官 殿':'三 生 客 栈',0,4.47,-9.25,3.27,.89)
  for(const side of [-1,1]){
   box(p,red,side*1.51,.009,-4,.18,.012,9.6)
   box(p,gold,side*1.38,.012,-4,.038,.012,9.6)
  }
 }
}
function finishing(p){
 const rand=rng(321),pink=lit(0xf49a92),white=lit(0xffe4c5)
 // Silk runner with a brocade edge and alternating plum-blossom medallions.
 const rug=canvas(512,1024,c=>{
  c.fillStyle='#752c33';c.fillRect(0,0,512,1024)
  for(let i=0;i<3800;i++){
   c.fillStyle=i%2?'#ffaf8020':'#1a0a262d'
   c.fillRect(512*rand(),1024*rand(),rand()*11+1,2)
  }
  for(const d of [8,14,31,43]){
   c.strokeStyle=d===31?'#bc6945':'#cf9c60';c.lineWidth=d===31?9:2
   c.strokeRect(d,d,512-2*d,1024-2*d)
  }
  for(let y=0;y<2;y++){
   c.save();c.translate(256,256+512*y)
   for(let i=0;i<8;i++){
    c.rotate(PI/4)
    for(const side of [-1,1]){
     c.strokeStyle='#cd9358';c.lineWidth=2;c.beginPath();c.moveTo(0,22)
     c.bezierCurveTo(24*side,73,68*side,106,0,183)
     c.bezierCurveTo(53*side,100,0,91,0,45);c.stroke()
     c.fillStyle='#c78852';c.beginPath();c.ellipse(0,192,4,9,0,0,TAU);c.fill()
    }
    c.beginPath();c.ellipse(0,32,11,24,0,0,TAU);c.fill()
   }
   c.restore()
  }
 })
 rug.colorSpace=T.SRGBColorSpace;rug.anisotropy=4;rug.wrapT=T.RepeatWrapping;rug.repeat.y=2
 mesh(p,new T.PlaneGeometry(2.5,10),lit(0xffffff,{map:rug,shininess:4}),0,.007,-3.6).rotation.x=-PI/2
 // Reception desk and the paper account books.
 table(p,3.67,-2.02,1.72)
 box(p,red,3.67,.4,-1.54,1.62,.74,.057)
 for(const y of [.12,.64])box(p,gold,3.67,y,-1.502,1.6,.02,.02)
 for(let i=0;i<3;i++){
  box(p,ink,3.09,.82+.049*i,-1.93,.36,.049,.43).rotation.y=i*.09
  box(p,paper,3.09,.82+.049*i,-1.93,.364,.036,.433).rotation.y=i*.09
 }
 for(const side of [-1,1]){
  // All hall scenes share the same cached mesh. Only the reception
  // desk gets flowers. Keep the entire tea table clear from the start.
  if(side===1){
   const x=3.95,z=-2.06
   post(p,bronze,x,.85,z,.17,.07)
   ball(p,jade,x,1.01,z,.138,.213,.138)
   post(p,jade,x,1.19,z,.073,.146)
   post(p,gold,x,1.266,z,.085,.021)
   for(let i=0;i<6;i++){
    const dx=side*(rand()-.66)*.94,h=.35+rand()*.59,dz=rand()*.42-.21
    const end=V(x+dx,1.2+h,z+dz)
    line(p,bark,[[x,1.21,z],[x+dx*.36,1.26+h*.46,z+dz*.42],end.toArray()],.009,7,5)
    for(let j=0;j<6;j++){
     const u=.49+.1*j,a=j*2.4
     const bx=x+dx*u+.04*cos(a),by=1.24+u*h,bz=z+dz*u+.03*sin(a)
     const bud=mesh(p,new T.IcosahedronGeometry(.039+rand()*.022,0),i%3===1?white:pink,bx,by,bz)
     bud.scale.y=.72;bud.rotation.z=a
    }
   }
  }
  lamp(p,side*2.86,2.72,-4.28,true,.215)
  post(p,bronze,side*2.86,3.57,-4.28,.014,1.08)
  lamp(p,side*2.37,2.91,-7.58,true,.175)
 }
}

function landscape(p,id){
 const city=id==='H03',bridge=id==='H07',gate=id==='H02',river=id==='H05',archive=id==='H04'
 const warm=id==='H09'||id.startsWith('A'),garden=id==='A10',market=id==='A12'
 const inside=archive||id.startsWith('A')&&!garden&&!market
 const rand=rng(8131)
 const depth=bridge?25:city?22:gate?23:14,w=bridge?4.05:river?5:11
 const ground=group(p,0,0,0)
 for(let i=0;i<depth;i++){
  const count=bridge?3:inside?5:7
  for(let k=0;k<count;k++){
   const tile=box(ground,inside&&!archive?polished:(rand()<.82?slate:stone),((k+.5)/count-.5)*w,-.095,2.5-i,w/count-.009,.19,.991)
   if((i+k)%2)tile.rotation.y=PI
  }
 }
 batch(ground)
 let clock
 if(!inside){
  clock=pool(p,river)
  distance(p,warm,rand)
  for(let i=0;i<22;i++){
   const a=rand()*TAU,r=31+rand()*22
   const o=mesh(p,new T.IcosahedronGeometry(1,1),slate,r*cos(a),-3,r*sin(a)-5)
   o.scale.set(3+rand()*5,5+rand()*11,3+rand()*5)
   o.rotation.z=(rand()-.5)*.41
  }
  for(let i=0;i<9;i++){
   const side=i%2?1:-1
   house(p,side*(11+rand()*17),-3-rand()*31,4.8+rand()*5,1+Math.floor(rand()*4),warm)
  }
  if(!gate&&!city)for(let i=0;i<2;i++)tree(p,(i?1:-1)*(bridge?7.6:5),i?-8:-3,312+i,warm)
 }
 if(gate){
  gateShape(group(p,0,0,-12.6),true)
  for(const side of [-1,1]){
   tree(p,side*5.33,-5.22,442+side)
   for(let i=0;i<5;i++)lamp(p,side*3.14,1.63+i*.58,-8.26,false,.15)
   house(p,side*5,-24,6,3)
  }
 }
 if(city){
  for(const side of [-1,1])for(let i=0;i<4;i++)house(p,side*9,-i*5,6,2+i%2)
  for(let i=0;i<4;i++)box(p,i%2?bronze:slate,0,.13+i*.24,-8.5,2.49-.16*i,.24,4.48-.23*i)
  for(const side of [-1,1])for(let j=0;j<4;j++)lamp(p,side*1.15,1.21,-7-j*.99,false,.13)
  tree(p,0,-8.55,671)
  house(p,0,-20,10,3);sign(p,'判 官 殿',0,3.5,-15.91,3.3,.91)
 }
 if(bridge||gate||river||city||id==='H08'){
  for(const side of [-1,1]){
   if(river&&side>0)continue
   const length=bridge?22:city?16:10
   const x=bridge?1.97:river?2.36:4.72
   rail(p,side*x,1-length*.5,length)
   for(let i=0;i<length/4;i++){
    const z=-i*4
    column(p,side*x,z,bridge?1.84:2.18,false,.126)
    lamp(p,side*x,bridge?2.09:2.47,z,false,.205)
   }
  }
  if(bridge){
   house(p,0,-27,9,4)
   for(const side of [-1,1]){
    for(let j=0;j<21;j++){
     const x=side*1.956,z=.8-j
     line(p,bronze,[[x,.245,z],[x,.62,z-.48],[x,.245,z-.96]],.028,7,6)
     box(p,gold,x,.959,z,.096,.025,1)
    }
   }
  }
 }
 if(id==='H06'){
  const rock=mesh(p,new T.IcosahedronGeometry(1,2),jade,0,1.17,-6.08)
  rock.scale.set(1.24,2.07,.72);rock.rotation.z=.124
  for(let i=0;i<3;i++)post(p,slate,0,i*.14,-6.07,1.92-i*.21,.16)
  const plaque=sign(p,'三 生 石',0,1.97,-5.39,1.02,.34)
  plaque.rotation.z=.1
 }
 if(id==='H08'){
  const memory=group(p,-12,0,-10)
  memory.rotation.y=1.05
  house(memory,0,0,5,1,true)
  box(memory,timber,0,.142,2.31,5.5,.284,1.31)
  for(const side of [-1,1]){
   lamp(memory,side*1.64,1.99,2.2,true,.235)
   column(memory,side*2.22,2.16,3.33,true,.128)
   for(let i=0;i<9;i++){
    const x=side*(i*.31+.28)
    post(memory,red,x,.48,2.89,.034,.58)
   }
   box(memory,timber,side*1.46,.8,2.89,2.42,.051,.067)
  }
  glow(memory,0,1.33,2.33,5.58,0xff9544,.66)
  batch(memory)
  const edge=group(p,0,0,-5.32);rail(edge,0,0,10);edge.rotation.y=PI/2;batch(edge)
 }
 if(id==='H09'||market||garden){
  chamber(p,false,true)
  if(!garden)roof(p,0,4.28,-5.9,11.8,9.5,1.5)
  if(garden)for(const side of [-1,1]){
   for(let j=0;j<14;j++){
    const x=side*(1.25+rand()*2.7),z=-4.7-rand()*3.26
    post(p,jade,x,.39,z,.017,.78)
    for(let a=0;a<3;a++)ball(p,stone,x+.16*sin(a*2.1),.64,z+.16*cos(a*2.1),.128,.051,.11)
    for(let a=0;a<6;a++)ball(p,side===1?rice:vermillion,x+.119*sin(a*1.05),.84,z+.119*cos(a*1.05),.069,.12,.073)
   }
  }
  if(market)for(const side of [-1,1])cabinet(p,side*3.3,-7.8)
 }
 if(inside)chamber(p,archive)
 if(archive||market||id==='H09'||['A11','A13','A14','A15','A18','A19'].includes(id)){
  const z=archive?-5.39:market?-6.1:id==='H09'?-5.65:-5.27
  table(p,0,z,3.82)
  if(archive||id==='A18'){
   for(let k=0;k<4;k++)box(p,paper,0,.83+k*.018,z,.87,.018,.58)
   post(p,vermillion,.72,.91,z,.074,.18)
   for(let i=0;i<8;i++)box(p,ink,-.31+i*.082,.899,z,.018,.006,.34)
  }else{
   if(id==='A15')bowl(p).position.set(-.34,.818,-5.064)
   else for(let i=0;i<(id==='H09'?4:5);i++)bowl(p).position.set(i*.43-.86,.82,z+.21)
  }
 }else if(inside){
  finishing(p)
  stool(p,-2.68,-6.17)
  table(p,-3.17,-2.66,1.8)
  const approach=group(p)
  const kettle=group(approach,-3.71,.82,-2.66)
  lathe(kettle,jade,[[0,.062],[.031,.115],[.087,.123],[.136,.086],[.155,.068]],36,12)
  post(kettle,gold,0,.156,0,.076,.008)
  ball(kettle,jade,0,.17,0,.029,.028,.029)
  line(kettle,jade,[[0,.105,-.083],[0,.072,-.178],[0,.159,-.196]],.023,12)
  line(kettle,bronze,[[0,.116,.09],[0,.233,.098],[0,.268,-.03],[0,.116,-.09]],.009,18)
  batch(kettle)
  box(approach,silk,-3.55,.817,-2.66,.56,.009,.865)
  line(approach,bronze,[[-3.71,.839,-2.37],[-3.55,.84,-2.42],[-3.34,.838,-2.49]],.011)
  batch(approach)
  box(p,timber,3.14,.36,-8.6,2.61,.72,.94)
  box(p,rice,3.14,.796,-8.6,2.46,.17,.94)
  box(p,red,3.6,.913,-8.6,1.3,.09,.94)
  for(const side of [-1,1])column(p,3.1+side*1.35,-8.1,3.18,true,.085)
  box(p,red,3.1,3.16,-8.13,3,.32,.24)
 }
 batch(p)
 return clock
}

export function places(scene,hero,camera,hemi,light,rim,fill){
 const env=group(scene),set=group(env),actors=group(env),cache=new Map()
 const cast={}
 for(const [name,h] of Object.entries({A:1.67,C:1.84,D:1.75,E:1.78})){
  const actor=cast[name]=dress(actors,name,{height:h})
  actor.shade=shadow(actors,0,.014,0,1.42,1.01)
 }
 const attire=costume(cast)
 const details=keepsakes(env)
 const tools={}
 for(const name of ['Lamp','Mirror']){
  const anchor=tools[name]=group(env)
  anchor.add(loaded[name].clone())
 }
 const diorama=group(env)
 const iso=new T.OrthographicCamera(-5,5,4,-4,.1,65)
 const display=group(diorama)
 box(display,timber,0,-.13,0,5.6,.26,4)
 box(display,gold,0,-.12,0,5.65,.038,4.05)
 box(display,red,0,1.39,-1.99,5.6,2.78,.1)
 box(display,silk,-2.75,1.39,0,.12,2.78,4)
 for(let k=-2;k<=2;k++){
  column(display,k*1.31,-1.83,2.79,true,.071)
  column(display,-2.6,k*.92,2.79,true,.071)
 }
 box(display,ink,1.31,1.62,-1.81,2.28,1.86,.11)
 for(const x of [.3,.69,1.02,1.64,2.14])box(display,timber,x,1.61,-1.69,.046,1.8,.09).rotation.z=x===1.02?.36:0
 box(display,timber,1.28,.32,-1.16,2.62,.64,1.17)
 box(display,rice,1.28,.69,-1.16,2.59,.12,1.16)
 box(display,red,1.66,.82,-1.16,1.66,.15,1.16)
 table(display,-1.27,-.86,1.72);stool(display,-1.16,.12)
 bowl(display).position.set(-1.24,.81,-.85)
 box(display,red,-.37,.015,.91,2.42,.027,1.56)
 for(const i of [-1,1])box(display,gold,-.37,.033,.91+i*.68,2.35,.01,.026)
 batch(display)
 const restored=group(diorama)
 box(restored,silk,1.31,1.62,-1.62,2.3,1.86,.12)
 for(let i=0;i<7;i++)box(restored,timber,.27+i*.349,1.58,-1.55,.051,1.92,.06)
 lamp(restored,.08,2.1,-1.37,true,.23)
 post(restored,bronze,1.99,.35,.84,.3,.7);post(restored,gold,1.99,.67,.84,.336,.065)
 ball(restored,amber,1.99,.69,.84,.234,.103,.234)
 glow(restored,1.99,.74,.84,1.45,0xff9742,.92)
 batch(restored)
 const room=group(env)
 box(room,silk,3.11,2.19,-9.19,2.71,2.68,.09)
 for(let i=0;i<7;i++)box(room,timber,1.94+i*.39,2.19,-9.1,.044,2.68,.096)
 post(room,bronze,3.7,.36,-6.2,.3,.72);post(room,gold,3.7,.69,-6.2,.33,.076)
 lamp(room,2,2.27,-7.89,true,.24);batch(room)
 const heat=glow(env,3.7,.88,-6.2,1.95,0xff8a2d,1)

 const marker=group(env),spark=glow(marker,0,0,0,1.01,0xffcb77,.86)
 ball(marker,amber,0,0,0,.041)
 const cue=mesh(marker,new T.OctahedronGeometry(.074),gold,0,-.16,0)
 const ring=mesh(env,new T.RingGeometry(.39,.408,52),flat(0xffdf92,{transparent:true,opacity:.72}))
 ring.rotation.x=-PI/2
 const trail=group(env)
 for(let j=0;j<33;j++){
  const u=j/32,x=u<.5?-5*u:-2.5+(u-.5)*10.4
  glow(trail,x,.23+sin(u*PI*5)*.082,-4-3*u,.28,0x5ef4e0,.91)
 }
 const glints=group(env),dust=[],rand=rng(290)
 for(let j=0;j<64;j++)dust.push([glow(glints,rand()*13-6.5,rand()*4,-rand()*13,rand()*.106+.028,0xffce95,.63),rand()*5])
 const rings=[0,1,2].map(i=>{
  const o=mesh(env,new T.TorusGeometry(.37+i*.22,.013,8,72),moon,0,1.32,-5.29)
  return o
 })
 const beam=glow(env,0,1.29,-5.1,2.7,0x65e8ff,.47)
 const serving=bowl(env),cook=kitchen(env),ritualBowl=bowl(env)
 const wisp=glow(env,0,0,0,1.04,0xffde97,.84)
 const threadLine=mesh(env,new T.CylinderGeometry(.003,.003,1,6),moon)
 const hands=group(serving)
 const palmSkin=lit(0xd19e97),nail=lit(0xd99b99)
 const grips=[-1,1].map(side=>{
  const wrist=group(hands,-side*.109,.017,.082)
  wrist.scale.setScalar(.00088)
  wrist.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(-1,0,0),V(0,0,1),V(0,1,0)))
  wrist.rotateZ(side*-.041)
  const grip=hand(wrist,side,palmSkin,nail)
  post(wrist,ink,0,71,0,29,142)
  for(const y of [5,14,73])post(wrist,gold,0,y,0,30,4)
  post(wrist,red,0,151,0,48,121)
  return grip
 })

 const footprints=shadow(env,0,.018,0,1.22,.9)
 const waterSoul=dress(env,'B')
 waterSoul.root.scale.y=-1
 const reflection=waterSoul.sk.material
 reflection.transparent=true;reflection.opacity=.95;reflection.color.set(0xb6d6ff);reflection.emissive.set(0x081523)
 const core=group(env)
 for(let i=0;i<2;i++){
  glow(core,(i-.5)*.106,0,0,.4,0x7feaff,.8)
  ball(core,moon,(i-.5)*.106,0,0,.027)
 }
 const lampAura=glow(env,0,0,0,.91,0xffa749,.67)
 const lampLight=place(env,new T.PointLight(0xffae6f,3,6,2),0,2,-5.4)
 const focus=V(),position=V(),eye=V(),target=V()
 let current=null,fov=46,hold=0,tool=0,swirl=0,spin=0
 function stage(id){
  const roomId=['A01','A02','A03','A04','A05','A06','A07','A08','A09','A16','A17','A20','A21'].includes(id)?'inn':
   ['A11','A13','A14','A19'].includes(id)?'workshop':id
  if(current?.id===roomId)return
  if(current)current.node.visible=false
  if(!cache.has(roomId)){
   const node=group(set)
   cache.set(roomId,{id:roomId,node,clock:landscape(node,id)})
  }
  current=cache.get(roomId);current.node.visible=true
 }
 function actor(name,x,d,t,yaw=0,speed=0,down=0,carry=0,offer=0,sew=0,drink=0){
  const a=cast[name]
  a.shade.visible=a.root.visible=true
  a.root.position.set(x,0,-d);a.root.rotation.y=yaw;a.shade.position.set(x,.018,-d)
  a.pose(t,{speed,carry,offer,sew,drink,phase:(t*.95)%1,look:.38*sin(.76*t),down})
  return a
 }
 const props=workshops(env)
 function update(q,dt){
  q=project(q)
  const n=q.shift,phase=n?.phase,guest=['A','C','E'][n?.guest]
  props(n,q.time)
  const p=q.s,s=p.trip,id=p.scene,key=s.key,b=beats[key],t=q.time,e=q.elapsed
  const warm=id.startsWith('A')||id==='H09',inside=warm&&!['H09','A10','A12'].includes(id)
  const narrow=camera.aspect<.81,reading=n?phase!=='morning':s.reply||near(p,b)&&aligned(p.yaw,b)
  stage(id)
  attire(id)
  if(current.clock)current.clock.value=t
  scene.fog.color.set(warm?0x695266:0x363956)
  scene.fog.density=inside?.031:id==='H07'?.039:.048
  hemi.intensity=warm?1.24:1.36;fill.intensity=warm?.49:.34
  hemi.color.set(warm?0xffeddd:0xb0d5ff)
  light.position.set(-3,5,3);light.intensity=warm?1.42:1.25
  rim.position.set(3,4,-4);rim.intensity=warm?1.69:2.47
  lampLight.visible=warm;lampLight.position.set(1.8,2.3,-Math.max(3,p.d+.95))
  lampLight.intensity=warm?3.2+.12*sin(t*4.4):0
  if(n){
   const evening=['accounts','trade','summary','rooms','hearth','shelf'].includes(phase)
   hemi.color.set(evening?0xe3c3c6:phase==='morning'?0xfff3e5:0xffddd2)
   light.intensity=evening?1.11:phase==='morning'?1.72:1.44
   rim.intensity=evening?2.03:1.66
   lampLight.intensity+=evening?1.85:0
  }
  room.visible=!!s.renovated||key==='plan'&&q.preview
  heat.visible=!!s.warm
  heat.material.opacity=.74+.08*sin(4*t)
  marker.visible=ring.visible=!reading&&key!=='after'
  marker.position.set(b.x,1.39+.089*sin(2.7*t),-b.d)
  cue.rotation.y=t*1.44;ring.position.set(b.x,.021,-b.d)
  spark.material.opacity=.8+.16*sin(t*2.1)
  trail.visible=!!s.lamp&&!s.coat
  trail.position.y=.064*sin(3*t)+.21*clamp(1-(t-q.recall))
  glints.position.z=-Math.max(0,p.d-5)
  for(const [o,phase] of dust)o.position.y=(phase+t*.088)%4.6
  for(const a of Object.values(cast))a.shade.visible=a.root.visible=false
  const receiving=key==='rest'&&s.reply,send=receiving?smooth(e/.82):0
  const withdraw=receiving?smooth((e-.88)/.88):0
  const stitch=id==='A03'&&['lesson','watch'].includes(key)
  threadLine.visible=ritualBowl.visible=wisp.visible=false
  if(id==='A02'){
   actor('A',-2.22,3.65,t,-.18,0,.64,0,0,.9)
   actor('E',3.29,2.89,t,-.38,0,.29)
   actor('D',1.64,7.44,t,.07)
  }
  if(n&&['A16','A21','A20'].includes(id)){
   if(phase==='choose'){
    actor('A',-.89,5.67,t,.34,0,.25,0,0,1)
    actor('C',0,5.96,t,.08)
    actor('E',.84,5.59,t,-.31,0,.33)
   }else if(phase==='morning'){
    actor('D',-1.88,5.1,t,.82)
    if(s.outcome==='stay')actor('C',2.43,7.61,t,-.29)
   }else if(guest&&id!=='A20'){
    const close=['taste','refusal','result'].includes(phase)
    const down=phase==='refusal'?.76:phase==='listen'?.42:.16
    actor(guest,close?.012:.36,close?5.01:5.36,t,close?0:-.24,0,down,send,send-withdraw,+(n.guest===0&&phase==='listen'))
   }
  }else if(id==='H02'){
   actor('C',.93,6.12,t,-.35)
   actor('E',-1.44,6.12,t,.33)
   const walk=s.witnessed?key==='queue'?smooth(e/2):1:0
   if(walk<1)actor('A',-.37,4.63+walk*4.31,t,PI,walk>0?1.96:0)
  }else if(id==='H03'){
   let route=s.route||0
   const called=q.recall&&t-q.recall<3
   let d=called?p.d+1.48:Math.min(b.d+1.8,Math.max(p.d+2.35,4.2))
   actor('E',route*2.57*smooth((d-4)/2)*(1-smooth((d-11)/2))+.39,d,t,called?0:PI,q.speed)
  }else if(id==='H04')actor('C',.24,6.38,t,0,0,.44)
  else if(id==='H06'&&key==='stone')actor('E',-.56,4.99,t,2.42,0,.38)
  else if(id==='H07'&&!s.alone)actor('E',-.49,Math.max(-1,1-e*.18),t)
  else if(id==='H09'){
   actor('D',-.47,6.57,t)
   if(key==='ritual'){
    const pass=s.ritual?smooth((e-1.36)/1.74):0,drink=s.ritual?smooth(e/.86)*(1-smooth((e-1.13)/.58)):0
    const other=actor('E',-.95+pass*4.1,4.61,t,PI-pass*1.54,pass>0&&pass<1?1.75:0,.31,1-pass,0,0,drink)
    other.root.updateMatrixWorld(true)
    ritualBowl.visible=pass<.53
    ritualBowl.position.copy(other.arms[0].wrist.localToWorld(V(0,-74,0))).lerp(other.arms[1].wrist.localToWorld(V(0,-74,0)),.5)
    ritualBowl.position.y-=.043
    ritualBowl.rotation.x=drink*.72
    wisp.visible=pass>0
    wisp.position.set(-.95+pass*4.6,1.32+pass*1.9,-4.61-pass*6.1)
   }
   if(key==='explain')actor('E',1.93,4.98,t,-1.4)
  }else if(id==='A21'){
   if(!s.outcome||s.outcome==='stay')actor('C',s.outcome?2.43:.68,s.outcome?7.61:4.5,t,-.29)
  }else if(id==='A12'||id==='A19')actor('A',.51,id==='A12'?7.13:6.28,t)
  else if(id==='A17'||id==='A18')actor('E',.62,id==='A18'?6.33:5.13,t)
  else if(['A03','A04','A05','A06','A07','A08','A09','A16'].includes(id)){
   if(!s.released||receiving){
    const meet=id==='A16'&&reading
    const soul=actor('A',meet?p.x+.012:.52,meet?p.d+1.01:5.19,t,meet?0:-.43,0,.59,send,send-withdraw,+stitch)
    if(stitch){
     soul.root.updateMatrixWorld(true)
     const a=soul.arms[0].wrist.localToWorld(V(0,-54,0)),b=soul.arms[1].wrist.localToWorld(V(0,-54,0))
     threadLine.visible=true;threadLine.position.copy(a).lerp(b,.5)
     threadLine.scale.y=a.distanceTo(b)
     threadLine.quaternion.setFromUnitVectors(V(0,1,0),a.sub(b).normalize())
    }
   }
   if(id==='A07')actor('E',-2.39,4.02,t)
  }
  if(['A01','A03','A05','A08','A12','A14','A17','A18'].includes(id))actor('D',-1.27,id==='A01'?1.58:id==='A12'?3:5.26,t,.59)
  for(let i=0;i<3;i++){
   rings[i].visible=id==='H06'&&!!s.rings&&(!s.fragment||i===0)
   rings[i].scale.setScalar(.9+.15*sin(t*2+i))
  }
  beam.visible=id==='H06'&&!!s.rings;beam.material.opacity=.47
  core.visible=id==='A04'&&key==='focus'
  core.position.set(.46,1.32,-4.92)
  core.scale.setScalar((1+.24*sin(6*t))*(1.42-clamp(Math.abs(q.value-68)/50)))
  const touching=key==='touch'&&reading
  const handOn=touching&&s.reply?smooth(e/.69):0
  const sip=key==='sip',carrying=sip||key==='consent'&&s.reply||s.bowl&&id!=='A15'
  const toolName=key==='focus'?'Mirror':key==='light'||id==='A06'?'Lamp':''
  hold=mix(hold,receiving?1-withdraw:+!!carrying,1-Math.exp(-dt*6))
  tool=mix(tool,+!!toolName,1-Math.exp(-dt*7))
  swirl=mix(swirl,+(key==='stir'&&reading),1-Math.exp(-dt*7))
  spin=mix(spin,key==='stir'?q.value*PI*.5:0,1-Math.exp(-dt*8))
  const root=hero.root
  root.position.set(mix(p.x,-.065,swirl),0,-mix(p.d,4.42,swirl))
  if(touching)root.position.lerp(V(-.18,0,-4.929),handOn)
  root.rotation.y=touching?PI:reading&&['focus','light','stir','serve','rest','pair'].includes(key)?PI:p.facing
  hero.pose(t,{speed:q.speed,phase:q.phase,turn:q.turn,look:.25*sin(t),fear:warm?.05:.31,down:reading?.33:.12,carry:hold,offer:send-withdraw,tool,stir:swirl,spin,touch:handOn,talk:s.reply&&e<1.62?.36:0})
  root.updateMatrixWorld(true)
  footprints.position.copy(root.position);footprints.position.y=.02
  const left=hero.arms[1].wrist.localToWorld(V(-28,-79,0)),right=hero.arms[0].wrist.localToWorld(V(28,-79,0))
  serving.userData.broth.color.set(n&&n.recipe>=0?[0xf4cd8f,0xbc5b21,0x697f37][n.recipe]:0x9f532b)
  serving.visible=hold>.06
  serving.position.copy(left).lerp(right,.5);serving.position.y-=.056
  if(key==='pair'&&reading){
   serving.visible=!!s.reply
   serving.position.set(-3.01,.817+.175*(1-smooth(e/.62)),-2.92)
  }
  if(receiving){
   serving.visible=true
   const receiver=cast[guest||"A"]
   receiver.root.updateMatrixWorld(true)
   const taken=receiver.arms[0].wrist.localToWorld(V(0,-81,0)).lerp(receiver.arms[1].wrist.localToWorld(V(0,-81,0)),.5)
   taken.y-=.044
   serving.position.lerp(taken,smooth((e-.57)/.39))
  }
  for(const [name,o] of Object.entries(tools)){
   o.visible=toolName===name
   if(o.visible){
    o.position.copy(left);o.position.y+=name==='Mirror'?.09:-.208
    o.rotation.set(.1,root.rotation.y+(name==='Mirror'?1.27:0),.06*sin(t*2))
   }
  }

  lampAura.visible=toolName==='Lamp'&&s.lamp&&!reading||key==='light'&&(s.reply||phase==='clue')
  lampAura.position.copy(tools.Lamp.position).add(V(-.07,0,-.07))
  lampAura.material.opacity=.73+.11*sin(t*3.56)
  waterSoul.root.visible=id==='H05'
  if(id==='H05'){
   waterSoul.root.position.set(5.36,-.39,-4.04)
   waterSoul.root.rotation.set(.02,-1.53,.092,'YXZ')
   waterSoul.pose(t-.66,{look:.6*sin(t-1),down:1.53,hold:s.reflection?smooth((e-.55)/.7):0})
  }
  const yaw=p.yaw,dist=narrow?3.94:3.87
  let zoom=dist
  if(inside||id==='H04'){
   if(cos(yaw)<0)zoom=Math.min(zoom,Math.max(.85,(8.06-p.d)/-cos(yaw)))
   if(Math.abs(sin(yaw))>.01)zoom=Math.min(zoom,Math.max(.92,(4.51-Math.sign(sin(yaw))*p.x)/Math.abs(sin(yaw))))
  }
  position.set(p.x+sin(yaw)*zoom,Math.max(.63,1.53+q.pitch*zoom),-p.d+cos(yaw)*zoom)
  focus.set(p.x-.28*cos(yaw),1.37,-p.d+.23*sin(yaw))
  let angle=narrow?54:46
  if(reading&&['guard','guide','po','soul','guest','judge','seller'].includes(b.focus)){
   const a=cast[({guard:'C',guide:'E',judge:'C',guest:'C',seller:'A',soul:'A',po:'D'})[b.focus]]
   if(a?.root.visible){
    focus.copy(a.root.position);focus.y=narrow?1.14:1.35
    position.copy(focus).add(V(.63,.21,narrow?2.32:1.97));angle=41
   }
  }
  if(key==='queue'&&reading||key==='ritual'&&reading){
   position.set(-2.01,1.69,-2.94);focus.set(.18,1.15,-5.46);angle=narrow?63:45
  }
  if(key==='ritual'&&reading&&s.ritual){
   position.set(-2.19,1.52,-5.12);focus.set(-.55+smooth((e-1)/2)*2.1,1.29,-4.98);angle=narrow?65:46
  }
  if(key==='light'&&reading||key==='serve'&&reading||key==='rest'&&reading){
   position.set(p.x-1.29,1.42,-p.d-1.16);focus.set(p.x-.16,1.155,-p.d-.32);angle=narrow?58:49
  }
  if(key==='rest'&&reading){
   position.set(p.x-1.98,1.32,-p.d-.52);focus.set(p.x,1.15,-p.d-.52);angle=narrow?71:46
  }
  if(stitch&&reading){
   position.set(-.63,1.38,-3.614);focus.set(.47,1.10,-5.11);angle=44
  }
  if(key==='plan'&&reading){
   position.set(-.93,3.8,-3.73);focus.set(2.76,.68,-7.5);angle=42
  }
  if(key==='focus'&&reading){
   position.set(-1.23,1.42,-3.33);focus.set(.12,1.29,-4.67);angle=narrow?53:43
  }
  if(key==='home'&&reading){position.set(-.88,2.1,-4.21);focus.set(-11,1.35,-9.52);angle=narrow?45:33}
  if(id==='H05'&&near(p,b)&&b.focus==='reflect'&&reading){
   position.set(2.72,.15,-3.92);focus.set(5.16,-1.97,-4.03);angle=narrow?32:23
  }
  if(touching){
   position.set(-1.17,1.55,-4.19);focus.set(.012,1.12,-5.36);angle=narrow?60:47
   beam.material.opacity=.27+.63*handOn
  }
  hands.visible=sip
  if(sip){
   position.set(p.x,1.52,-p.d-(narrow?.06:.17));focus.set(p.x,1.02,-p.d-1.45);angle=narrow?69:58
   const lower=s.reply?smooth((e-1.56)/1.01):0
   const drink=s.reply?smooth(e/1.31)*(1-lower):0
   for(const grip of grips)grip(.379+.046*drink)
   serving.position.set(p.x,1.28+drink*.108-lower*.048,-p.d-.57+drink*(narrow?.059:.139)-lower*.011)
   serving.rotation.x=drink*.56
   focus.y+=lower*.266
  }else serving.rotation.x=0
  q.aspect=camera.aspect
  details(q,reading,focus,position)
  cook(q,dt,reading,right,focus,position,narrow)
  if(n)angle=shiftCamera(q,focus,position,narrow,angle)
  const insert=reading&&['thread','coat','string','seal','writ','proof','harvest','pair'].includes(key)||key==='decision'&&s.reply
  const dialogue=reading&&['guide','po','soul','guest','judge','seller','guard'].includes(b.focus)&&!['queue','ritual'].includes(key)
  const eyeLine=focus.clone().sub(position),cameraToHero=root.position.clone().add(V(0,1.38,0)).sub(position)
  const ahead=cameraToHero.dot(eyeLine)/Math.max(.0001,eyeLine.lengthSq())
  const blocks=dialogue&&ahead>-.21&&ahead<1.04&&cameraToHero.addScaledVector(eyeLine,-ahead).length()<(narrow?.46:.51)
  root.visible=!sip&&!insert&&!blocks&&(!n||["morning","clue","taste","refusal","result","pot"].includes(phase))
  footprints.visible=root.visible
  if(insert)tools.Lamp.visible=false
  if(q.snap){eye.copy(position);target.copy(focus);fov=angle;q.snap=false}
  const ease=1-Math.exp(-dt*(q.low?19:6.9))
  eye.lerp(position,ease);target.lerp(focus,ease);fov=mix(fov,angle,ease)
  camera.position.copy(eye);camera.lookAt(target);camera.fov=fov;camera.setViewOffset(innerWidth,innerHeight,
    n&&!narrow?Math.min(innerWidth*.223,270):0,n&&narrow?Math.min(innerHeight*.166,152):0,innerWidth,innerHeight)
  camera.updateProjectionMatrix()
  const isoMode=key==='plan'&&reading
  diorama.visible=isoMode
  set.visible=actors.visible=glints.visible=!isoMode
  if(isoMode){
   root.visible=footprints.visible=room.visible=false
   restored.visible=!!q.preview||!!s.renovated
   const radius=Math.max(3.8,4.1/camera.aspect)
   iso.left=-radius*camera.aspect;iso.right=-iso.left
   iso.top=radius;iso.bottom=-radius
   iso.position.set(9,9.4,9);iso.lookAt(0,-.23,0);iso.updateProjectionMatrix()
  }
  return sip&&s.reply?smooth((e-.94)/.68)*(1-smooth((e-2.26)/1.08)):0
 }
 return {env,update,get lens(){return diorama.visible?iso:camera}}
}
