import {T,place,V} from './form.js'
import {bowl} from './inn.js'
import {dress,prepare,dishPoint} from './rig.js'
import {sculpt,looks,initialModels,originals,roleModel} from './guests.js'
const groupID=new URLSearchParams(location.search).get('cast')
let names=['A','B','C','D','E'];await prepare(initialModels(groupID?.split(',')||['previous']))
let scene=new T.Scene(),camera=new T.PerspectiveCamera(28,1,.01,60),canvas=document.querySelector('canvas'),r=new T.WebGLRenderer({canvas,antialias:true})
scene.background=new T.Color(0x373042)
place(scene,new T.HemisphereLight(0xfff6f3,0xf5cfcc,1.7));place(scene,new T.DirectionalLight(0xffeee5,1.65),3,5,4);place(scene,new T.DirectionalLight(0xb6cbff,2.4),-3,4,-4)
const cast=groupID?groupID.split(','):null
const people=cast?cast.map(id=>{
 if(id==='previous')return dress(scene,'B')
 let [n,h]=roleModel(id),m=dress(scene,n,{height:h,hands:true,plum:id==='red',skin:originals[id]?.[2],nail:originals[id]?.[3]})
 m.kind=n
 sculpt(m,id)
 return m
}):names.map(n=>dress(scene,n))
const porcelain=bowl(scene)
function render(a=0,close=false,carry=0,sit=0,drink=0){
 r.setPixelRatio(Math.min(2,devicePixelRatio));r.setSize(innerWidth,innerHeight,false);r.setScissorTest(true)
 people.forEach((actor,i)=>{
 if(actor.sk?.material?.userData?.closeDetail)actor.sk.material.userData.closeDetail.value=close?1:.65
 const w=innerWidth/people.length
 r.setViewport(i*w,0,w,innerHeight);r.setScissor(i*w,0,w,innerHeight)
 camera.aspect=w/innerHeight;camera.updateProjectionMatrix()
 people.forEach(p=>p.root.visible=actor===p)
 actor.pose(2,{carry,sit,drink,down:sit*(.58-.55*drink)});actor.wardrobe?.()
 actor.root.rotation.y=a;actor.root.updateMatrixWorld(true)
 porcelain.visible=!!carry
 if(carry)porcelain.position.copy(dishPoint(actor))
 const [x,y,z,d]=close===3?[0,actor.head.position.y-.047,.161,.91]:close===2?[0,1.08,.38,1.23]:close?[0,actor.p.head.y+.047,0,1.35]:[0,.914,0,4.11]
 camera.position.set(z*Math.sin(a),y,d+z*Math.cos(a));camera.lookAt(z*Math.sin(a),y,z*Math.cos(a))
 r.render(scene,camera)
 })
}
render()
window.inspection={render,people,porcelain}
