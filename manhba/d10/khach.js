import {T,V,place,group,PI} from './form.js'
import {regulars,faces,recipes} from './day.js'
import {cases} from './files.js'
import {prepare,dress,dishPoint} from './rig.js'
import {originals,roleModel,sculpt} from './guests.js'
import {bowl,lamp} from './inn.js'
import {tabby} from './tabby.js'
import {companion} from './friends.js'
import {shadow} from './land.js'
const $=id=>document.getElementById(id)
const records=regulars.slice(0,9).map(([name,job,,,dish],i)=>['r'+i,name,job+' · '+recipes[dish][0]])
records.push(...['red','herbal','scholar','pier'].map((k,i)=>[k,faces[i],'Trợ lý của Mạnh Bà']))
for(let i=1;i<=30;i++){
 const {role,name,title}=cases[i]
 records.push([({16:'cat',18:'dog',20:'rabbit'})[i]||role,name,String(i).padStart(2,'0')+' · '+title])
}
records.push(['ha','Hồ Hạ','Tiệm bánh · Ca 16'],['teacher','Hứa Túc','Hai bát trên cùng một khay'])
const params=new URLSearchParams(location.search)
const index=Math.max(0,records.findIndex(r=>r[0]===params.get('vai')))
const [id,name,subtitle]=records[index]
const animal=['cat','dog','rabbit'].includes(id)
const views=[...document.querySelectorAll('nav button')]
let view='full',angle=-.13,paused=true
$('person').textContent=name
$('bio').textContent=subtitle
$('source').textContent=animal?'Linh thú đồng hành tại Tam Sinh Quán':id==='red'?'Trợ lý Áo mai đỏ · Trâm hoa mai':id==='r8'?'Vị khách quen nơi phố chợ · Giang Châu':originals[id]?'Nhân vật tạo hình riêng của Tam Sinh Quán':'Khách qua bến Tam Sinh Quán'
for(const [i,v] of records.entries())$('list').add(new Option(v[1],String(i),false,i===index))
function go(i){
 let next=records[(i+records.length)%records.length]
 location.replace('./khach.html?vai='+next[0]+'&goc='+view)
}
$('list').onchange=()=>go(+$('list').value)
$('prev').onclick=()=>go(index-1);$('next').onclick=()=>go(index+1)
onkeydown=e=>{if(e.target===$('list')||e.repeat)return
 if(e.key==='ArrowLeft')go(index-1)
 if(e.key==='ArrowRight')go(index+1)}
const canvas=document.querySelector('canvas')
let drag
canvas.onpointerdown=e=>{if(!e.isPrimary||e.pointerType==='mouse'&&e.button!==0)return;drag={x:e.clientX,a:angle};try{canvas.setPointerCapture(e.pointerId)}catch{}}
canvas.onpointermove=e=>{if(drag)angle=drag.a+(e.clientX-drag.x)*.012}
canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=()=>{drag=null}
function choose(v){
 view=views.some(b=>b.dataset.view===v&&!b.disabled)?v:'full'
 for(let b of views)b.setAttribute('aria-pressed',b.dataset.view===view)
 angle=({side:PI/2,back:PI,sip:1.28,carry:.49,face:.04})[view]??-.14
}
for(let b of views){
 let v=b.dataset.view
 b.disabled=(animal&&['sip','carry'].includes(v))||v==='sip'&&!/^r\d+$/.test(id)
 b.onclick=()=>choose(v)
}
choose(params.get('goc'))
async function start(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.01,30)
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
 const pivot=group(scene),dish=bowl(pivot)
 place(scene,new T.HemisphereLight(0xfff6f3,0xf5cfcc,1.7))
 place(scene,new T.DirectionalLight(0xffeee5,1.65),3,5,4)
 place(scene,new T.DirectionalLight(0xb6cbff,2.4),-3,4,-4)
 for(let s of [-1,1])lamp(scene,s*1.02,s>0?1.43:1.12,-1.7,s>0,.135)
 shadow(pivot,0,0,0,1.05,.79)
 let actor,height=1.75
 if(animal){
  actor=id==='cat'?tabby(pivot):companion(pivot,id)
  const box=new T.Box3().setFromObject(actor.root)
  height=box.max.y-box.min.y
 }else{
  const spec=roleModel(id)
  height=spec[1]
  await prepare([spec[0]])
  actor=dress(pivot,spec[0],{height,hands:true,plum:id==='red',skin:originals[id]?.[2],nail:originals[id]?.[3]})
  actor.kind=spec[0]
  sculpt(actor,id)
 }
 let last=0
 function frame(ms){
  if(ms-last<29)return
  last=ms
  const t=ms/1000,w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  if(renderer.userDataSize!==w+'/'+h){renderer.userDataSize=w+'/'+h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
  let sip=+(view==='sip'),carry=+(view==='carry'||sip),close=view==='face'||view==='side'
  pivot.rotation.y=angle
  if(animal)actor.pose(t,'idle')
  else{
   actor.pose(t,{carry,sit:sip,drink:sip,down:.03*sip})
   actor.wardrobe?.()
   actor.root.updateMatrixWorld(true)
  }
  dish.visible=!!carry
  if(carry)dish.position.copy(pivot.worldToLocal(dishPoint(actor)))
  const span=animal?height*(close?1.28:1.83):sip?.61:carry?.69:close?.6:height*1.15
  const y=animal?height*.53:sip||close?actor.head.position.y+(sip?-.064:.018):carry?1.035:height*.5
  const z=animal?(close?.15:0):sip?.163:carry?.363:0
  const center=V(Math.sin(angle)*z,y,Math.cos(angle)*z)
  camera.position.copy(center).add(V(0,0,span*1.94*Math.max(1,(animal?1.5:close||carry?.97:.55)/camera.aspect)))
  camera.lookAt(center)
  renderer.render(scene,camera)
  if(paused){paused=false;$('load').textContent='';document.body.dataset.ready=id}
 }
 renderer.setAnimationLoop(frame)
}
start().catch(e=>{$('load').textContent='Không thể mở mẫu. Hãy thử lại bằng Chrome có WebGL 2.';console.error(e)})
