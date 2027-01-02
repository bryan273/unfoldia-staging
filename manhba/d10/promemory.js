import {wardrobe} from './traveller.js'
import {apparition} from "./proapparition.js"
import {T,V,group,box,lathe,lit,flat,mesh,line,canvas,ball,batch,rng,place,PI,sin,cos,TAU,smooth} from './proform.js'
import {spirit,glow,shadow} from './proland.js'
import {pendant,hand} from './figure.js'
export function memory(scene){
 let room=group(scene),set=group(room),oak=lit(0x4e2625),edge=lit(0x99613b),ink=lit(0x1c1a29),page=lit(0xe7c597),china=lit(0x7ca8ab),brass=lit(0xb18455),paper=flat(0x8798ae,{transparent:true,opacity:.39,depthWrite:false}),r=rng()
 for(let i=-12;i<13;i++)box(set,oak,.35*i,-.056,0,.34,.1,6)
 for(let s of [-1,1]){
 box(set,ink,3.6*s,1.4,0,.2,3.8,6)
 for(let i=0;i<4;i++)box(set,oak,s*3.51,.2+i*.81,0,.42,.1,5)
 for(let i=0;i<50;i++)box(set,r()>.6?edge:ink,3.29*s,.34+Math.floor(r()*4)*.81,r()*5-2.5,.31,.21,.18)
 }
 for(let z of [-2.3,2.45]){
 for(let i=-4;i<=4;i++){
 box(set,oak,i*.87,1.5,z,.09,3.3,.1)
 box(set,brass,i*.87,.64,z,.13,.082,.13)
 }
 for(let i=0;i<11;i++)box(set,oak,0,i*.33,z,7,.033,.07)
 for(let i=-8;i<=8;i++)box(set,oak,i*.435,1.5,z,.034,3.3,.07)
 box(set,oak,0,.24,z,7,.5,.08)
 box(set,paper,0,1.68,z,7,3.3,.025)
 }
 box(set,oak,0,.84,.78,2.3,.14,.77)
 for(let s of [-1,1])for(let i of [.51,1.02])box(set,oak,s*.98,.37,i,.093,.82,.093)
 for(let s of [-1,1]){
 box(set,ink,s*.156,.923,.73,.313,.019,.411)
 box(set,page,s*.15,.938,.73,.299,.022,.387)
 let leaf=canvas(768,1024,(c,w,h)=>{
 c.fillStyle='#f8e4bd';c.fillRect(0,0,w,h)
 for(let i=0;i<33000;i++){c.fillStyle='rgba(49,22,8,'+r()*.096+')';c.fillRect(r()*w,r()*h,2+r()*6,r()*3)}
 c.strokeStyle='#996856';c.lineWidth=4;c.strokeRect(42,66,684,887);c.lineWidth=2;c.strokeRect(51,74,666,871)
 c.textAlign='center';c.font='52px STKaiti, KaiTi, Songti SC, serif';c.fillStyle='#453134'
 let verse=s<0?['雨','屋簷下的水珠','落進空茶碗','一聲又一聲','有人踏過石階','在窗前停了下來','我把書翻回昨日','又讀了一遍']:['歸','窗外一枝梅','等了整夜的雨','天亮時忽然開了','門前兩行腳印','一行進屋','一行止於門外','傘還靠在牆邊']
 verse.forEach((col,i)=>{for(let j=0;j<col.length;j++)c.fillText(col[j],662-i*82+r()*3,166+j*74+r()*6)})
 c.fillStyle='#9a3329';c.fillRect(79,818,88,86);c.fillStyle='#f4d799';c.fillText('雨',123,880)
 for(let i=0;i<8;i++){c.strokeStyle='#512b2140';c.beginPath();c.moveTo(704-i*82,74);c.lineTo(704-i*82,943);c.stroke()}
 })
 let surface=mesh(set,new T.PlaneGeometry(.296,.385),lit(0xffffff,{map:leaf}),s*.15,.951,.73)
 surface.rotation.x=-PI/2;surface.rotation.z=PI
 for(let j=1;j<5;j++)box(set,edge,s*.149,.919+j*.006,.73,.302,.0008,.39)
 }
 for(let j=0;j<5;j++)box(set,j%2?ink:page,.84,.937+.038*j,.76,.38,.038,.31).rotation.y=j*.14
 let mug=group(set,-.58,.907,.65);lathe(mug,china,[[0,.041],[.035,.062],[.094,.071],[.101,.073],[.103,.067],[.072,.062]])
 ball(mug,oak,0,.076,0,.062,.003,.062)
 for(let i=0;i<2;i++){let o=box(set,edge,.385,.929,.75+i*.026,.011,.011,.38);o.rotation.y=.19}
 let lamp=group(set,-.91,.91,.68)
 lathe(lamp,brass,[[0,.098],[.056,.064],[.094,.027],[.268,.014],[.29,.095]])
 let wick=ball(lamp,flat(0xffdeb0),0,.331,0,.016,.05,.016)
 glow(room,-.91,1.24,.68,.77,0xff9541)
 let light=place(room,new T.PointLight(0xff9245,3,4),-.77,1.3,.54)
 const silhouette=apparition(room)
 let marker=group(room,.032,.958,.75)
 box(marker,lit(0x801021),0,0,0,.023,.004,.456)
 for(let s of [-1,1])box(marker,brass,.0095*s,.002,0,.001,.001,.454)
 for(let j=0;j<5;j++)box(marker,brass,0,.002,-.14+j*.013,.008,.001,.008).rotation.y=PI*.25
 let token=pendant(room,brass,china)
 token.scale.setScalar(.001);token.rotation.x=-PI/2;token.position.set(.015,.97,.67);token.visible=false
 // First-person insert, articulated with the same joints used on the stone.
 let wrist=group(room),press=hand(wrist,1,lit(wardrobe.skin),lit(wardrobe.nail))
 let cuff=lit(wardrobe.sleeve),gold=lit(0xdaae72)
 wrist.scale.setScalar(.00088)
 for(let [y,r,d,mat] of [[104,36,216,cuff],[7,29,4,gold],[14,30,3,gold],[93,36,6,gold]]){
 mesh(wrist,new T.CylinderGeometry(r+1,r-(mat===cuff?9:0),d,32),mat,0,y,0)
 }
 let touch=shadow(room,.034,.954,.59,.194,.296,.85)
 let ringShade=shadow(room,.015,.955,.68,.12,.13,.81)
 let drops=[],p=new T.BufferGeometry
 for(let i=0;i<1300;i++){
 let x=r()*10-5,y=r()*6-2,z=r()*1.44-4
 drops.push(x,y,z,x+.017,y+.135,z)
 }
 p.setAttribute('position',new T.Float32BufferAttribute(drops,3))
 let rain=place(room,new T.LineSegments(p,flat(0xdbe7fc,{transparent:true,opacity:.47})))
 batch(set);batch(mug);batch(lamp)
 return {room,update(t){
 let a=rain.geometry.attributes.position
 for(let i=0;i<a.count;i+=2){let h=((drops[i*3+1]+100+Math.abs(t-22)*2.4)%6)-1.5;a.setY(i,h);a.setY(i+1,h+.13)}
 a.needsUpdate=true;light.intensity=t>26?.12:2.17+.17*sin(t*11)
 silhouette(t)
 let slide=smooth((t-.78)/2.9),lift=smooth((t-3.62)/1.67)
 marker.position.z=.75+.083*(1-slide)
 wrist.visible=t<5.5;touch.visible=wrist.visible;ringShade.visible=t<5.5||t>=31
 if(wrist.visible){
 let h=.122+.035*(1-slide)+lift*.057
 wrist.position.set(h,.999+.064*lift,.549-slide*.081-lift*.15)
 const axis=V(-.67-.1*slide,-.148,.76).normalize(),side=V().crossVectors(V(0,1,0),axis).normalize()
 wrist.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(axis,side),axis.negate(),side.negate()))
 touch.position.set(h-.073,.954,wrist.position.z+.084)
 touch.material.opacity=.79*(1-lift)
 press(.024+lift*.27)
 }
 
 token.visible=t<5.5||t>=31
 token.position.z=t<5.5?.68:.695+.025*Math.exp(-Math.max(0,t-31)*6)
 token.rotation.z=t<5.5?.14:.48
 }}
}
