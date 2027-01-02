import * as T from './three.module.min.js'
import {batch,rng} from './proform.js'

// Place the root at the floor under the display. Mount once per room,
// replacing only when the state revision changes. Local +Z faces the guest.
export function innProps(state,room){
 const root=new T.Group(),materials=new Map(),geometries=new Map(),motes=[]
 const random=rng(771)
 const unit=(x,y,z)=>new T.Vector3(x,y,z)
 function mesh(parent,shape,args,c,x,y,z){
  const key=shape+args.join('/')
  if(!geometries.has(key))geometries.set(key,new T[shape](...args))
  if(!materials.has(c)){
   const metal=c===gold||c===brass
   const glow=c===coal||c===steam
   const mat=glow?new T.MeshBasicMaterial({color:c,transparent:true,opacity:c===steam?.28:.88,depthWrite:false}):
    new T.MeshStandardMaterial({color:c,metalness:metal?.31:0,roughness:metal?.32:.72})
   materials.set(c,mat)
  }
  const m=new T.Mesh(geometries.get(key),materials.get(c))
  m.position.set(x,y,z);parent.add(m);return m
 }
 const gold=0xe3b775,brass=0xad683c,bark=0x492527,red=0x802930,leaf=0x477961,
  coal=0xff9144,steam=0xffeace,jade=0x295558,ivory=0xfbe1b3,clay=0x995538
 const box=(x,y,z,w,h,d,c)=>mesh(root,'BoxGeometry',[w,h,d],c,x,y,z)
 const cup=(x,y,z,top,base,h,c)=>mesh(root,'CylinderGeometry',[top,base,h,20],c,x,y,z)
 const ring=(x,y,z,r,tube,c,rx=Math.PI/2)=>{const m=mesh(root,'TorusGeometry',[r,tube,8,28],c,x,y,z);m.rotation.x=rx;return m}
 const vessel=(x,y,z,pts,c)=>{
  const key='Lathe'+pts.map(p=>p.join(',')).join(';')
  if(!geometries.has(key))geometries.set(key,new T.LatheGeometry(pts.map(([a,b])=>new T.Vector2(b,a)),22))
  if(!materials.has(c)){
   const metal=c===gold||c===brass
   materials.set(c,new T.MeshStandardMaterial({color:c,metalness:metal?.35:.04,roughness:metal?.3:.52}))
  }
  const m=new T.Mesh(geometries.get(key),materials.get(c))
  m.position.set(x,y,z);root.add(m);return m
 }
 const oval=(x,y,z,w,h,d,c)=>{
  const m=mesh(root,'SphereGeometry',[1,10,7],c,x,y,z);m.scale.set(w,h,d);return m
 }
 function herb(i,x,y,z){
  const green=i===2?0x658f48:leaf
  for(let k=0;k<5;k++){
   const a=1.256*k+.4,h=.05+random()*.028
   const m=oval(x+Math.sin(a)*.053,y+.04,z+Math.cos(a)*.053,.023,h,.01,k%2?green:0x91ad53)
   m.rotation.order='YXZ';m.rotation.y=a;m.rotation.x=1.04
   const vein=oval(m.position.x+.008*Math.sin(a),y+.054,m.position.z+.008*Math.cos(a),.0016,h*.87,.0016,0xc3cf6a)
   vein.rotation.copy(m.rotation)
  }
  for(let k=-1;k<=1;k++){
   const m=oval(x+k*.038,y+.065,z,.028,.077,.014,i===2?0x648748:leaf)
   m.rotation.z=-k*.72;m.rotation.y=k*.33
  }
  if(i===0){
   for(let j=0;j<9;j++){
    const a=2*Math.PI*j/9
    const m=oval(x+.05*Math.sin(a),y+.13,z+.05*Math.cos(a),.024,.047,.015,j%2?0xdc6d7a:0xff97ab)
    m.rotation.order='YXZ';m.rotation.y=a;m.rotation.x=1.19
   }
   for(let j=0;j<5;j++){
    const a=j*Math.PI*.4
    const m=oval(x+.034*Math.sin(a),y+.15,z+.034*Math.cos(a),.025,.04,.019,0xf1aea4)
    m.rotation.order='YXZ';m.rotation.y=a;m.rotation.x=.82
   }
   oval(x,y+.159,z,.024,.024,.024,0xffbc50)
  }else if(i===1){
   for(let j=0;j<3;j++)oval(x-.033+.036*j,y+.022,z+.034,.035,.025,.021,0xe1a657).rotation.z=j-.6
  }
 }
 function rack(){
  for(const side of [-1,1]){
   box(side*.53,.65,0,.066,1.3,.068,bark)
   box(side*.53,.07,0,.13,.14,.34,brass)
   box(side*.53,1.26,0,.073,.065,.074,gold)
  }
  for(const y of [.29,.73,1.17]){
   box(0,y,0,1.24,.055,.31,red)
   box(0,y+.02,.15,1.21,.014,.02,gold)
  }
  for(let i=0;i<3;i++){
   const x=.34*(i-1),body=i===1?ivory:i===2?clay:jade
   // Lathe-turned cổ trang celadon/porcelain apothecary medicine jar
   const pts=i===2?
    [[0,.056],[.03,.076],[.105,.104],[.165,.088],[.195,.052],[.22,.058],[.235,.046]]:
    [[0,.064],[.025,.082],[.11,.118],[.17,.108],[.205,.062],[.228,.07],[.24,.058]]
   vessel(x,.318,0,pts,body)
   ring(x,.328,0,.068,.007,brass)
   ring(x,.524,0,i===2?.055:.066,.007,gold)
   ring(x,.536,0,i===2?.057:.068,.006,red)
   vessel(x,.546,0,[[0,i===2?.062:.074],[.022,i===2?.056:.068],[.042,.03]],i===1?red:ivory)
   cup(x,.594,0,.018,.02,.02,bark)
   const tagZ=i===2?.104:.118
   box(x,.44,tagZ,.046,.11,.008,ivory)
   box(x,.48,tagZ+.004,.02,.018,.004,red)
   box(x,.425,tagZ+.004,.012,.065,.004,bark)
   // Upper shelf herbal bottles & tied bundles
   vessel(x,1.198,0,[[0,.042],[.06,.068],[.11,.056],[.145,.034],[.17,.04]],i===0?ivory:i===1?clay:jade)
   ring(x,1.345,0,.038,.005,red)
   cup(x,1.375,0,.018,.024,.028,ivory)
   herb(i,x,.77,0)
  }
 }
 let spoon
 if(room==='shelf'&&state.upgrades[0])rack()
 if(room==='garden'||room==='market'){
  const market=room==='market'
  const h=market?.76:.205
  if(!market){
   box(0,.019,0,1.97,.033,.78,bark)
   for(let j=-5;j<=5;j++)box(0,.037,j*.067,1.94,.013,.063,j%2?0x81503b:0x734235)
   for(const side of [-1,1]){
    box(.925*side,.065,0,.038,.071,.75,red)
    box(.925*side,.106,0,.04,.009,.75,gold)
   }
   // Low fence behind the raised beds. Blossoms and pebbles surround the trays.
   for(let j=-13;j<=13;j++){
    const x=j*.103
    cup(x,.148,-.62,.028,.032,.29,j%2?0x5f4930:0x71542e)
    cup(x,.296,-.62,.029,.029,.016,brass)
    for(let t=0;t<3;t++){
     const z=-.45-random()*.11
     oval(x+random()*.035,.033,z,.057,.04,.058,t%2?0x566064:0x817779)
     oval(x,.095,z-.08,.025,.114*random()+.056,.023,t===1?leaf:0x798649).rotation.z=(random()-.5)*1.6
    }
   }
   for(const y of [.09,.242])box(0,y,-.576,2.82,.034,.037,bark)
   for(let j=0;j<65;j++){
    const x=(random()-.5)*2.5,z=.42+random()*.72
    oval(x,.009,z,.014,.005,.031,j%2?0xb45960:0xe4aaa2).rotation.y=random()*6
   }
  }else{
   box(0,.40,0,1.78,.73,.49,bark)
   box(0,.035,0,1.88,.07,.56,brass)
   for(const y of [.13,.53,.59])box(0,y,.251,1.83,.018,.02,gold)
   for(let j=-1;j<=1;j++){
    box(.55*j,.343,.257,.491,.34,.012,red)
    box(.55*j,.343,.269,.19,.19,.012,brass).rotation.z=.785
    box(.55*j,.343,.277,.153,.153,.013,jade).rotation.z=.785
    for(let k=0;k<6;k++){
     let a=k*Math.PI/3
     oval(.55*j+.057*Math.sin(a),.343+.057*Math.cos(a),.287,.016,.037,.006,gold).rotation.z=-a
    }
   }
  }
  for(let i=0;i<3;i++){
   const x=.55*(i-1)
   if(market)box(x,h*.5,0,.41,h,.37,bark)
   box(x,h-.08,0,.51,.16,.44,clay)
   box(x,h-.009,0,.53,.04,.46,brass)
   box(x,h+.013,0,.49,.02,.43,0x31232a)
   for(let j=0;j<34;j++)oval(x+(random()-.5)*.463,h+.021,(random()-.5)*.401,.015,.008,.012,j%2?0x604239:0x503830)
   for(const y of [h-.122,h-.037])box(x,y,.222,.5,.009,.009,gold)
   for(const side of [-1,1]){
    box(x+side*.226,h-.088,.226,.022,.122,.016,bark)
    oval(x+side*.226,h-.076,.241,.008,.008,.006,gold)
   }
   box(x,h-.081,.23,.073,.073,.012,jade).rotation.z=.785
   oval(x,h-.081,.242,.021,.021,.008,gold)

   const full=market?state.stock[i]:!state.plots[i]
   for(const k of [-1,1])for(const j of [-1,1]){
    if(full)herb(i,x+.12*k,h+.025,.097*j)
    else oval(x+.12*k,h+.027,.097*j,.022,.02,.014,leaf)
   }
  }
 }
 if(room==='hearth'){
  const built=state.upgrades[1]
  // Tiered dark hearth pedestal with carved relief collar & glowing ember hearth
  vessel(0,0,0,[[0,.41],[.08,.39],[.52,.35],[.57,.38]],built?jade:bark)
  ring(0,.085,0,.395,.018,built?gold:clay)
  ring(0,.54,0,.365,.018,built?gold:clay)
  if(built){
   for(let i=0;i<10;i++){
    const a=i*Math.PI/5
    box(.367*Math.sin(a),.315,.367*Math.cos(a),.084,.084,.014,gold).rotation.set(0,a,.785,'YXZ')
   }
  }
  const cooking=['pot','taste'].includes(state.phase)
  cup(0,.602,0,.25,.28,.055,cooking?coal:0x2b2025)
  // Three curved bronze tripod legs (đỉnh túc) supporting the cổ trang cauldron
  for(let i=0;i<3;i++){
   const a=i*Math.PI*2/3+Math.PI/6,sx=Math.sin(a),cz=Math.cos(a)
   cup(.215*sx,.64,.215*cz,.024,.032,.11,brass)
   oval(.225*sx,.69,.225*cz,.03,.024,.03,gold)
  }
  // Sculpted dark-bronze cổ trang cauldron belly with relief ring collars & twin ear handles
  vessel(0,.61,0,[[0,.15],[.035,.225],[.125,.31],[.195,.325],[.235,.295],[.265,.322]],0x2f252b)
  for(const [hy,hr] of [[.71,.288],[.79,.326],[.845,.298],[.872,.324]])ring(0,hy,0,hr,.011,brass)
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6
   box(.326*Math.sin(a),.755,.326*Math.cos(a),.016,.07,.022,gold).rotation.y=a
  }
  for(const side of [-1,1]){
   const ear=mesh(root,'TorusGeometry',[.068,.014,8,22],brass,side*.325,.855,0)
   ear.rotation.y=0;ear.rotation.z=side*-.22
   oval(side*.37,.89,0,.02,.024,.02,gold)
  }
  if(built&&!cooking){
   vessel(0,.875,0,[[0,.312],[.035,.295],[.072,.17],[.084,.06]],jade)
   ring(0,.948,0,.172,.011,gold)
   cup(0,.985,0,.064,.044,.048,brass)
   oval(0,1.012,0,.06,.024,.06,gold)
  }
  if(cooking){
   const brothColors=[0x6cd4c2,0xd88842,0x67a379],brothCol=brothColors[state.recipe]||0x6cd4c2
   const brothMat=new T.MeshStandardMaterial({color:brothCol,emissive:brothCol,emissiveIntensity:.42,transparent:true,opacity:.88,roughness:.18,metalness:.08})
   materials.set('brothLive',brothMat)
   if(!geometries.has('brothDisk'))geometries.set('brothDisk',new T.CylinderGeometry(.295,.292,.012,28))
   const liquid=new T.Mesh(geometries.get('brothDisk'),brothMat);liquid.position.set(0,.868,0);root.add(liquid)
   ring(0,.875,0,.19,.005,steam)
   spoon=new T.Group();root.add(spoon)
   mesh(spoon,'CylinderGeometry',[.016,.019,.5,10],bark,.132,.15,0).rotation.z=-.47
   for(let j=0;j<8;j++)motes.push(oval(0,0,0,.026,.048,.026,j%2?jade:steam))
  }
 }
 // Merge static details by material. Keep live particle and spoon transforms.
 for(const o of motes)o.userData.live=true
 batch(root)
 const fused=new Set(root.children.filter(o=>o.isMesh&&!o.userData.live).map(o=>o.geometry))
 function update(t){
  if(spoon)spoon.rotation.y=state.turns*1.92+Math.sin(t*1.5)*.16
  motes.forEach((m,i)=>{
   const f=(i/motes.length+t*.46)%1
   m.position.copy(unit(.14*Math.sin(i*5+f*2),.89+.46*f,.14*Math.cos(i*5+f)))
   m.scale.setScalar(.036*Math.sin(Math.PI*f));m.scale.y*=1.6
  })
 }
 function dispose(){
  root.removeFromParent()
  for(const m of materials.values())m.dispose()
  for(const g of geometries.values())g.dispose()
  for(const g of fused)g.dispose()
 }
 return {root,update,dispose}
}
