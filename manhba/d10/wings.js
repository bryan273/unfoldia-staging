import {T,group,place,box,ball,mesh,lit,flat,lathe,line,batch,rng,clamp,PI,TAU,cos,sin} from './form.js'
import {shadow,glow} from './land.js'
import {post,sign,lamp,column,roof,house,rail,tree,stool,table,cabinet,polished,timber,red,lacquer,silk,gold,bronze,ink,bark,slate,stone,jade,rice,waterInk,moon,amber,vermillion,paper,bowl} from './inn.js'
import {rooms,gates,riser} from './estate.js'
const pine=lit(0x215050),honey=lit(0x98623c),plum=lit(0x7a2444),pale=lit(0xdcc6b1),aqua=lit(0x4d8376),teal=lit(0x193541)
const decal=m=>{const c=m.clone();c.polygonOffset=true;c.polygonOffsetFactor=-2;c.polygonOffsetUnits=-2;return c}
const seamBronze=decal(bronze),seamSlate=decal(slate),seamGold=decal(gold),seamHoney=decal(honey)
const sets={
 hall:[red,0xffbe78,1.18],dining:[plum,0xffb060,1.18],kitchen:[teal,0xff9760,1.12],
 pantry:[honey,0xf2c28c,1.08],lab:[pine,0xa8d9cc,1.1],parlour:[plum,0xffbf8c,1.1],
 stair:[red,0xffbe7e,1.12],lobby:[red,0xffc48e,1.14],plum:[plum,0xffcfa4,1.17],pine:[pine,0x96cde6,1.14],
 rise:[red,0xffc288,1.12],loft:[plum,0xffc694,1.1],office:[plum,0xffce92,1.2],mentor:[pine,0x99ceda,1.24],library:[teal,0xf8cc89,1.04],sealed:[ink,0x9aa4cf,.92],
 front:[red,0xffcca2,1.16],quay:[slate,0x9fd3ea,1.1],garden:[pine,0xffdbab,1.16],market:[honey,0xffc688,1.14],
 wood:[honey,0xffc684,1.15],herbs:[pine,0xa3dbc0,1.12],jade:[teal,0x9ee8e0,1.12],
 forest:[pine,0x98d6c5,.96],pavilion:[plum,0xffcb90,1.18],bridge:[slate,0x8dbdff,1.02],gate:[ink,0xf87e48,.88],
 brook:[teal,0x89d6ee,1.06],stone:[jade,0x9fe6d9,1.08],span:[slate,0x9ec2ea,1.1],terrace:[plum,0xffb67e,1.15]
}
const circular=(p,m,x,y,z,r,d=.028)=>mesh(p,new T.TorusGeometry(r,d,8,48),m,x,y,z)
function carpet(p,x,z,w,d,tone){
 box(p,decal(tone),x,.02,z,w,.016,d)
 for(const side of [-1,1])for(const edge of [.07,.14]){
  box(p,seamGold,x+side*(w/2-edge),.031,z,.021,.006,d-edge*2)
  box(p,seamGold,x,.031,z+side*(d/2-edge),w-edge*2,.006,.022)
 }
 for(let i=0;i<9;i++){
  const a=i*TAU/9,sz=Math.min(w,d)*.113
  ball(p,seamHoney,x+sz*sin(a),.035,z+sz*cos(a),sz*.224,.003,sz*.81).rotation.y=a
 }
}
function jar(p,x,y,z,mat,size=.38){
 const o=group(p,x,y,z);o.scale.setScalar(size)
 lathe(o,mat,[[0,.32],[.38,.55],[.71,.48],[.92,.23],[1,.29]],18,7)
 post(o,gold,0,.97,0,.296,.05);post(o,timber,0,1.051,0,.24,.12)
 post(o,bronze,0,1.14,0,.08,.09);batch(o)
}
function border(parent,r,edge,tone,height,outdoor){
 const axis='NS'.includes(edge),width=axis?r.width:r.depth
 const x=edge==='W'?r.minX:edge==='E'?r.maxX:r.cx,z=edge==='N'?r.minZ:edge==='S'?r.maxZ:r.cz
 const yaw={N:0,S:PI,W:PI/2,E:-PI/2}[edge]
 const wall=group(parent,x,0,z)
 wall.rotation.y=yaw
 const railY=riser(r.id,z)
 const openings=r.doors.map(k=>gates[k]).filter(g=>g.edge===edge).map(g=>({g,u:(g.x-x)*cos(yaw)-(g.z-z)*sin(yaw)})).sort((a,b)=>a.u-b.u)
 const stair=['stair','rise'].includes(r.id)
 function panel(a,b){
  const span=b-a
  if(span<.08)return
  const n=Math.max(1,Math.ceil(span/2.64))
  for(let i=0;i<n;i++){
   const w=span/n,c=a+(i+.5)*w,y=stair?riser(r.id,z-c*sin(yaw)):railY
   if(outdoor||r.id==='lobby'||stair){
    for(let h of [.28,.84])box(wall,timber,c,y+h,0,w+.016,.112,.168).rotation.z=stair&&axis===false?sin(yaw)*.465:0
    for(const dx of [-.47,0,.47])post(wall,red,c+dx*w,stair?riser(r.id,z-(c+dx*w)*sin(yaw))+.51:y+.51,0,.076,1.02)
    if(i%4===0)lamp(wall,c,y+1.22,0,true,.139)
    continue
   }
   box(wall,timber,c,.39,0,w,.78,.149)
   box(wall,tone,c,height-.69,0,w,1.38,.158)
   const window=(i%3!==2||r.id==='dining')&&r.id!=='sealed'
   if(!window)box(wall,silk,c,height*.423,0,w,height-.83,.133)
   for(let k=-3;k<=3;k++){
    const u=c+k*w/7
    box(wall,k===0?gold:timber,u,1.97,.041,.04,2.54,.062)
    if(k%2){
     box(wall,bronze,u,2.71,.09,.34,.34,.054).rotation.z=PI*.25
     box(wall,gold,u,2.71,.126,.17,.17,.023).rotation.z=PI*.25
    }
   }
   for(let h of [.26,.72,.84,1.15,2.47,2.94,3.08])box(wall,h===.84?gold:timber,c,h,.081,w,.067,.087)
   for(const u of [c-w*.5,c+w*.5]){
    box(wall,tone,u,height*.5,.04,.144,height,.217)
    box(wall,gold,u,.9,.052,.172,.058,.24)
   }
   if(w>1.65&&i%2===1)lamp(wall,c,3.04,.255,true,.138)
  }
 }
 let start=-width/2
 const portals=[]
 for(const {g,u} of openings){
  const y=railY
  panel(start,u-1.19);start=u+1.19
  const gate=group(wall,u,y,0),to=rooms[g.to]
  const colH=outdoor?3.74:3.52
  for(const side of [-1,1]){
   column(gate,side*1.205,0,colH,true,.12)
   lamp(gate,side*1.168,2.21,.279,true,.173)
   for(let j=0;j<3;j++)box(gate,j===1?gold:tone,side*1.22,(outdoor?2.96:2.87)+j*.132,0,.63+j*.18,.13,.535)
  }
  box(gate,tone,0,outdoor?2.88:2.96,0,3.05,.35,.33)
  box(gate,gold,0,outdoor?2.66:2.737,0,3.37,.054,.354)
  if(outdoor){
   for(const side of [-.86,.86])box(gate,timber,side,2.74,.55,.11,.13,1.08)
   box(gate,timber,0,2.74,1.09,2.18,.48,.06)
   sign(gate,to.title,0,2.74,1.14,2.08,.42)
   roof(gate,0,3.76,0,4.9,2.46,.76)
   box(gate,slate,0,.018,.34,2.88,.036,1.08)
  }else{
   box(gate,timber,0,2.86,.30,1.94,.46,.04)
   sign(gate,to.title,0,2.86,.33,1.86,.40)
  }
  box(gate,timber,0,.044,0,2.45,.07,.45)
  if(['dining','hall'].includes(g.to)&&['hall','dining'].includes(g.from)){
   circular(gate,pine,0,1.28,.012,1.51,.148)
   circular(gate,gold,0,1.28,.101,1.48,.042)
  }
  const leaf=[]
  for(let side of [-1,1]){
   const l=group(gate,side*.54,0,-.104)
   box(l,tone,0,1.396,0,1.077,2.73,.1)
   box(l,silk,0,1.57,.06,.865,1.766,.056)
   for(let j=-2;j<=2;j++)box(l,timber,j*.172,1.58,.102,.036,1.86,.038)
   for(let y of [.15,.66,1.96,2.28,2.47,2.64])box(l,timber,0,y,.126,1.08,.068,.048)
   ball(l,gold,-side*.321,1.06,.19,.07)
   batch(l);leaf.push(l)
  }
  batch(gate)
  portals.push({g,leaf})
 }
 panel(start,width/2);batch(wall)
 return {wall,x,z,dx:sin(yaw),dz:cos(yaw),portals}
}
function hall(base,r,tone,rand){
 const {id,cx:x,cz:z,width:w,depth:d}=r
 if(id==='hall'){
  carpet(base,0,2,2.78,13,plum)
  for(let side of [-1,1]){
   const balcony=group(base,side*9.83,0,0)
   box(balcony,timber,0,4.38,0,4.37,.29,17.98);rail(balcony,-side*2.11,0,17.5)
   for(const child of balcony.children)if(child.position.y<3)child.position.y+=4.51
   for(let i=-2;i<=2;i++){
    const c=group(balcony,-side*2.13,0,i*3.77);column(c,0,0,4.46,true,.184)
    lamp(c,0,3.16,.29,true,.218);batch(c);c.userData.obstacle=true
   }
   batch(balcony)
  }
  for(let c of [-7.8,7.7]){
   table(base,c,-4,2.21)
   for(let j=0;j<4;j++){
    box(base,j%2?jade:timber,c-.61+.39*j,.997,-4,.386,.36,.54)
    box(base,gold,c-.61+.39*j,1.18,-4,.061,.042,.55)
   }
  }
  table(base,3.7,-4.2,2.84)
  cabinet(base,3.7,-6.46,true)
  sign(base,'THƯ HẸN',3.7,2.67,-6.17,2.23,.52)
  for(let i=0;i<12;i++){
   let a=3.09+(i%6)*.431,b=1.657+Math.floor(i/6)*.215
   box(base,timber,a,b,1.91,.38,.17,.036);post(base,gold,a,b,1.934,.026,.13)
  }
  sign(base,'三 生 客 棧',0,4.12,-8.95,4.16,1.11)
 }
 if(id==='dining'){
  carpet(base,0,4.51,3.37,6.44,teal)
  for(const a of [-9,9])for(const b of [-5.5,5.6]){
   table(base,a,b,2.76)
   for(let side of [-1,1])for(let i of [-1,1]){
    stool(base,a+i*.73,b+side*.99)
    bowl(base).position.set(a+i*.73,.818,b+side*.291)
   }
   lamp(base,a,2.78,b,true,.218)
  }
  cabinet(base,0,-8.98)
  sign(base,'MAI　·　TRÚC',0,2.902,-8.43,2.95,.693)
 }
 if(id==='kitchen'){
  for(let a of [-5.46,-1.8,2.78,6.4])cabinet(base,a,-6.55)
  for(const [a,b,c] of [[-3.7,-4.2,3.1],[2.9,-3.67,3.03],[-1.4,1.36,3.69]])table(base,a,b,c)
  for(let i=0;i<7;i++){
   jar(base,-2.87+.481*i,.813,1.36,[teal,honey,red][i%3],.34)
   ball(base,rand()<.5?amber:jade,2.11+i*.247,.9,-3.71,.146,.096,.118)
  }
  post(base,stone,6.6,.47,3.7,.74,.94)
  post(base,jade,6.6,.953,3.7,.63,.019)
  for(let j=0;j<6;j++)post(base,bronze,-3.69+Math.cos(j*1.05)*.68,.29,-4.2+Math.sin(j*1.05)*.56,.29,.62)
  glow(base,-3.7,.4,-3.53,1.81,0xff8239,.73)
  sign(base,'Bếp canh',-3.7,2.63,-5.82,2.04,.46)
  sign(base,'Sơ chế',2.9,1.81,-4.27,1.22,.33)
 }
 if(id==='pantry'||id==='lab'){
  for(let a of [-3.92,3.92]){
   cabinet(base,a,-4.25)
   for(let j=0;j<6;j++)jar(base,a+sin(j)*.78,0,-3.44+rand()*.47,rand()<.6?pine:plum,.35+rand()*.72)
  }
  for(const [a,b] of r.solid){
   table(base,a,b,2.54)
   for(let j=-2;j<=2;j++)jar(base,a+.41*j,.83,b,j%2?jade:rice,.351)
  }
 }
 if(id==='stair'||id==='rise'){
  for(let side of [-1,1]){
   const face=group(base,side*2.61,0,0)
   face.rotation.y=side<0?PI/2:-PI/2
   // A stepped timber dado under the lattice windows, clear of the stair rail.
   for(let i=-2;i<=2;i++){
    const v=i*2,y=riser(id,side*v)
    box(face,red,v,(y-2)/2,0,2.01,4+y,.29)
    for(let j=-3;j<=3;j++)box(face,timber,v+j*.266,y+2.44,0,.039,3.51,.087)
    for(let j of [1.1,1.37,3.63,3.84])box(face,j===1.37?gold:timber,v,y+j,0,2,.069,.126)
    box(face,teal,v,y+4.41,0,2,1.07,.2)
    box(face,red,v-.94,2.08,0,.16,13.39,.17)
    box(face,gold,v-.94,y+1.17,.016,.194,.078,.23)
   }
   batch(face)
   house(base,side*13,-6.61,7.7,3,side>0)
  }
  box(base,plum,0,9.5,0,6.22,.24,11.31).rotation.x=.456
  box(base,timber,0,1.99,-5.22,5.9,4,.32)
  for(let n=0;n<22;n++){
   let zz=3.78-.36*n,height=.18*(n+1)
   box(base,timber,0,height-.15,zz,4.52,.295,.374)
   box(base,bronze,0,height,zz+.151,4.49,.018,.045)
   box(base,plum,0,height+.005,zz,1.74,.018,.36)
  }
  box(base,polished,0,3.862,-4.49,4.59,.2,1.08)
  for(let side of [-1,1])for(let n=0;n<5;n++){
   let zz=4.35-n*2.18
   lamp(base,side*1.96,1.31+riser(id,zz),zz,true,.143)
  }
 }
 if(id==='lobby'){
  for(let a of [-10.12,10.12])rail(base,a,0,11)
  for(let b of [-5.54,5.54]){
   const g=group(base,0,0,b);rail(g,0,0,20);g.rotation.y=PI/2;batch(g)
  }
  box(base,plum,0,-4.483,0,2.77,.05,11)
  box(base,polished,0,-4.595,0,20,.178,11)
  for(let a of [-8,-4,4,8]){
   column(base,a,-3.7,7,true,.13)
   lamp(base,a,2.95,-3.4,true,.29)
  }
  const below=group(base,0,-4.49,0)
  for(let a of [-3.75,1.8])table(below,a,-2,1.8)
  for(let a of [-8,-4,4,8])for(let z of [-3.7,3.7]){
   column(below,a,z,5.91,true,.16)
   lamp(below,a,2.84,z+.3,true,.29)
  }
  for(let d of [-1,1]){
   box(below,red,d*10.21,2.36,0,.23,4.78,11.58)
   box(below,timber,0,2.36,d*5.62,20.52,4.77,.21)
   for(let i=-4;i<=4;i++){
    box(below,silk,i*2,2.38,d*5.43,1.716,2.68,.133)
    for(let j=-2;j<=2;j++)box(below,bronze,i*2+j*.364,2.38,d*5.317,.041,2.7,.085)
    if(i%2===0)lamp(below,i*2,3.38,d*5.02,true,.17)
   }
  }
  batch(below)
  const lobbyRoof=group(base);lobbyRoof.userData.occluder=true
  for(let side of [-1,1]){
   for(let v=-3;v<=3;v++){
    const xx=side*16.83,zz=3*v
    column(base,xx,zz,4.39,true,.126)
    box(base,red,xx,3.68,zz,.26,1.05,3.08)
    if(!(v%2))lamp(base,xx-side*.09,2.57,zz+.29,true,.22)
   }
   box(lobbyRoof,timber,side*13.54,4.27,0,7.03,.32,22)
   box(lobbyRoof,gold,side*10.1,3.98,0,.31,.16,22)
   box(lobbyRoof,timber,0,4.29,side*8.25,20.18,.36,5.54)
   house(base,side*25,0,9.55,4,true)
   for(let a of [-11,0,11])house(base,a,side*18,7.75,3,a===0)
  }
  batch(lobbyRoof)
  cabinet(base,-11.91,5.37)
 }
 if(id==='loft')carpet(base,0,0,20,2.2,teal)
 if(id==='plum'||id==='pine'){
  for(let side of [-1,1])lamp(base,x+side*3.46,2.11,z-3.14,id==='plum',.207)
  carpet(base,x,z+2.698,4.3,1.09,tone)
  const screen=group(base,x-3.96,0,z-.27)
  screen.rotation.y=PI/2;cabinet(screen,.01,0,true);batch(screen)
  const alcove=group(base,x,0,z-3.21)
  if(id==='pine'){
   table(alcove,-.88,0,2.38);jar(alcove,-1.27,.818,0,teal,.44)
   bowl(alcove).position.set(-.36,.816,0)
  }else{
   table(alcove,.47,0,1.83);jar(alcove,.13,.82,0,pine,.53)
   for(let i=-2;i<=2;i++){
    const x=.117+i*.21,y=1.92-.16*Math.abs(i)
    line(alcove,timber,[[.13,1.32,0],[x*.52+.1,1.61,.06],[x,y,.073]],.012,5)
    for(let j=0;j<6;j++)ball(alcove,vermillion,x+.061*sin(j),y+.061*cos(j),.073,.047)
   }
  }
  batch(alcove)
 }
 if(id==='office'){
  carpet(base,0,-4.91,3.6,3.55,plum)
  table(base,3.9,-3.1,1.86)
  const mirror=post(base,gold,3.9,1.38,-3.22,.566,.086);mirror.rotation.x=PI/2
  const mm=post(base,waterInk,3.9,1.38,-3.163,.525,.048);mm.rotation.x=PI/2
  box(base,ink,3.26,.825,-2.95,.22,.03,.16);box(base,paper,3.54,.815,-2.94,.34,.012,.24)
  lamp(base,2.69,1.882,-9.76,true,.17)
  cabinet(base,4.23,-11.16)
 }
 if(['mentor','parlour','pavilion','sealed'].includes(id)){
  const [a,b]=r.solid[0]
  carpet(base,a,b,5.64,4.75,tone);table(base,a,b,2.41)
  for(let i of [-1,1]){stool(base,a+i*.58,b+.92);bowl(base).position.set(a+i*.45,.831,b)}
  if(id==='parlour'){
   box(base,timber,0,1.9,-4.35,1.2,1.9,.05);box(base,silk,0,1.9,-4.31,.96,1.62,.02)
   box(base,gold,0,.95,-4.29,1.16,.04,.04);lamp(base,-3.6,2.1,-3.8,true,.18)
  }
  if(id==='mentor'){
   box(base,timber,-4.21,.382,-2.6,3.43,.762,2.47)
   box(base,teal,-4.21,.815,-2.6,3.33,.16,2.33)
   ball(base,silk,-5.29,.99,-2.6,.27,.12,.79);jar(base,0,.82,-1.64,teal,.36)
   for(let k of [-1,1])cabinet(base,k*3.51,-5.44)
   circular(base,gold,0,1.76,-5.51,1.62,.074)
   glow(base,0,1.76,-5.54,3.56,0xffcc96,.6)
  }
  if(id==='sealed'){
   box(base,red,0,1.108,-2.11,1.12,.53,.56)
   box(base,gold,0,1.111,-1.828,.143,.54,.022)
   for(const s of [-1,1]){
    box(base,amber,s*1.5,1.95,-4.7,.34,1.35,.03);box(base,vermillion,s*1.5,2.1,-4.68,.18,.6,.02)
    cabinet(base,s*3.4,-4.55,true)
   }
  }
 }
 if(id==='library'){
  for(const a of [-7,-3.6,3.6,7])for(const b of [-5.27,-2.74]){
   const g=group(base,a,0,b);g.rotation.y=a>0?-PI/2:PI/2;cabinet(g,0,0,true);batch(g)
  }
  const ladder=group(base,2.85,0,-4.1);ladder.rotation.z=-.18
  for(const s of [-1,1])box(ladder,timber,0,1.75,s*.24,.06,3.5,.06)
  for(let j=0;j<9;j++)box(ladder,gold,0,.32+j*.36,0,.04,.04,.46)
  batch(ladder)
  table(base,0,-10.225,3.25);table(base,6.44,-7,2.1)
  lamp(base,-1.2,1.15,-10.225,true,.16);lamp(base,6.44,1.15,-6.6,true,.15)
  sign(base,'Kho Sổ',-.27,1.27,-10.6,1.49,.41)
  sign(base,'Tra riêng',6.44,1.29,-7.38,1.52,.41)
 }
}

const arch=d=>3.55*sin(PI*clamp(d/66))
function crossing(p,rand){
 const body=group(p)
 for(let i=-3;i<70;i++){
  const d=i+.5,h=arch(d),angle=Math.atan(arch(i+1)-arch(i))
  const tile=group(body,0,h,-d)
  tile.rotation.x=angle
  for(let j=0;j<7;j++){
   const x=j-3
   const slab=box(tile,rand()<.77?slate:stone,x,-.14,0,.988,.28,.985)
   if((i+j)%2)slab.rotation.y=PI
   if(j===1||j===5)box(tile,seamBronze,x,.008,0,.022,.008,.985)
  }
  for(const side of [-1,1]){
   const x=side*3.38
   for(const y of [.17,.84])box(tile,stone,x,y,0,.184,.13,.992)
   box(tile,gold,x,.924,0,.139,.023,.992)
   for(const k of [-1,1]){
    const bar=box(tile,bronze,x,.5,k*.236,.051,.063,.754)
    bar.rotation.x=k*.87
   }
   if(i%2===0){
    const X=side*3.38
    post(body,slate,X,arch(i)+.56,-i,.126,1.12)
    ball(body,stone,X,arch(i)+1.19,-i,.15)
    post(body,gold,X,arch(i)+1.083,-i,.15,.043)
   }
   if(i%6===0||i===22){
    const pole=group(body,side*3.38,arch(i),-i)
    column(pole,0,0,2.45,false,.164)
    lamp(pole,0,2.63,0,i>=60,.226)
    if(i%12===0)box(body,slate,x,(h-1.7)/2,-i,.74,h+1.35,1.84)
   }
  }
  for(const child of tile.children){child.updateMatrix();child.applyMatrix4(new T.Matrix4().makeRotationX(angle));child.position.add(tile.position)}
  body.add(...tile.children.slice());body.remove(tile)
 }
 batch(body)
 house(p,0,-77,11,3,true)
 for(const side of [-1,1]){
  for(let i=0;i<6;i++){
   const x=side*(11+rand()*22),z=-31-rand()*57
   house(p,x,z,6+rand()*3,1+Math.floor(rand()*4),i>3)
  }
  for(let i=0;i<40;i++){
   const x=side*(4+rand()*11),z=-rand()*71
   ball(p,bronze,x,-.21,z,.22,.047,.22)
   ball(p,amber,x,-.137,z,.102,.14,.102)
   if(i%3===0)glow(p,x,-.054,z,1.22,0xff9a5e,.59)
  }
 }
}

function exterior(p,r,rand){
 if(r.id==='span'){
  crossing(p,rng(8131))
  const board=sign(p,'Ngoảnh lại',2.79,1.16+arch(22),-22,1.06,.35);board.material.side=T.FrontSide
 }
 if(r.id==='brook'){
  box(p,slate,0,.025,-1.35,5.42,.024,3.76)
  box(p,waterInk,0,.085,-1.35,5.28,.032,3.62)
  for(let x of [-2.9,2.9]){box(p,slate,x,.14,-1.35,.36,.28,4.28);lamp(p,x,.46,.47,false,.24)}
  for(let z of [-3.32,.62])box(p,slate,0,.14,z,5.66,.28,.24)
  for(let i=1;i<5;i++){let ring=circular(p,aqua,0,.122,-.96,.34*i,.008);ring.rotation.x=PI/2}
  for(let x of [-5,5])tree(p,x,-5,418+x)
 }
 if(r.id==='stone'){
  const stele=group(p,0,0,-1.56)
  for(let i=0;i<3;i++)post(stele,i===1?bronze:slate,0,.1+i*.13,0,1.76-i*.24,.13)
  const rock=mesh(stele,new T.DodecahedronGeometry(1.18,1),jade,0,1.52,0)
  rock.scale.set(1.12,1.58,.54);rock.rotation.set(.06,0,.09)
  const shardL=mesh(stele,new T.DodecahedronGeometry(.62,0),slate,-.96,1.16,-.14)
  shardL.scale.set(.74,1.35,.58);shardL.rotation.z=.28
  const shardR=mesh(stele,new T.DodecahedronGeometry(.54,0),slate,.98,1.04,.08)
  shardR.scale.set(.68,1.22,.52);shardR.rotation.z=-.31
  const rune=circular(stele,aqua,0,1.58,-.05,1.38,.026);rune.rotation.y=.12
  box(stele,slate,0,1.88,.54,1.18,.48,.12)
  box(stele,gold,0,1.88,.58,1.12,.42,.06)
  sign(stele,'三 生 石',0,1.88,.62,1.02,.34)
  glow(stele,0,1.98,.72,3.45,0x83ded8,.36)
  for(let i=0;i<14;i++){
   const a=i*TAU/14,rr=1.65+(i%2)*.35
   ball(stele,i%3?vermillion:gold,rr*sin(a),.18,rr*cos(a),.07,.16,.07)
  }
  batch(stele)
  for(let x of [-5.8,5.8])tree(p,x,-3,Math.floor(76+x),true)
 }
 if(r.id==='terrace'){
  const view=group(p,0,0,-14.83)
  house(view,0,0,5,1,true);box(view,timber,0,.142,2.31,5.5,.284,1.31)
  for(let side of [-1,1]){
   column(view,side*2.22,2.16,3.33,true,.128)
   lamp(view,side*1.64,1.99,2.2,true,.235)
   for(let i=0;i<9;i++)post(view,red,side*(i*.31+.28),.48,2.89,.034,.58)
   lamp(p,side*2.1,1.01,-4.93,true,.25)
  }
  glow(view,0,1.33,2.33,5.58,0xff9544,.66)
  batch(view)
 }

 const {id,cx,cz}=r
 const borderStone=(x,z,d,w=3.56)=>{
  for(let a of [-1,1]){
   box(p,seamBronze,x+a*w*.5,.022,z,.127,.026,d)
   box(p,seamGold,x+a*(w*.5-.16),.026,z,.038,.022,d)
  }
  for(let j=-d*.5+1.43;j<d*.5-.27;j+=3.07){
   const s=box(p,seamSlate,x,.036,z+j,.66,.032,.66);s.rotation.y=PI/4
   box(p,seamBronze,x,.056,z+j,.314,.012,.314).rotation.y=PI/4
  }
 }
 const postLamp=(x,z,high=2.92)=>{
  column(p,x,z,high,true,.103)
  const sign=x>0?-1:1
  box(p,red,x+.18*sign,high-.25,z,.88,.092,.09)
  lamp(p,x+sign*.5,high-.66,z,true,.192)
  box(p,gold,x,high+.037,z,.193,.071,.193)
 }
 if(id==='pavilion'){
  const alcove=group(p,-5.19,0,-3.85)
  post(alcove,slate,0,.21,0,1.26,.42)
  post(alcove,bronze,0,.53,0,.94,.34)
  lathe(alcove,ink,[[.47,.41],[.73,.86],[1.08,.97],[1.33,.88],[1.41,1.04]],32,9)
  post(alcove,gold,0,1.41,0,1.07,.082)
  post(alcove,jade,0,1.46,0,.948,.038)
  glow(alcove,0,1.46,0,2.83,0x69e6f6,.83)
  for(let j=0;j<9;j++)ball(alcove,paper,.68*sin(j*2.4),1.485,.68*cos(j*2.4),.12,.051,.054)
  batch(alcove)
  table(p,5.48,-4.47,2.4)
  for(let i=0;i<4;i++)bowl(p).position.set(4.682+.521*i,.821,-4.47)
  for(let a of [-1,1]){
   cabinet(p,a*2.33,-7.51);column(p,a*2,-4.67,4,true,.18);lamp(p,a*2,2.96,-4.28,true,.283)
  }
  sign(p,'ĐÌNH MẠNH BÀ',0,3.28,-4.69,3.37,.649)
 }
 if(id==='quay'){
  for(let k of [-1,1]){
   for(let z of [-6.44,-1.84]){
    const bench=group(p,k*4.7,0,z)
    box(bench,red,0,.478,0,3.2,.152,.76)
    for(let i of [-1,1])box(bench,timber,1.24*i,.223,0,.12,.45,.59)
    for(let j=0;j<2;j++){
     box(bench,j?pine:plum,k*(j*.82+.17),.811,0,.744,.52,.59)
     box(bench,gold,k*(j*.82+.17),.814,.009,.132,.55,.61)
    }
    batch(bench)
   }
   for(let z of [-13,-8,-4,2,5])postLamp(k*2.55,z)
  }
  borderStone(0,-4.69,22.52)

  box(p,stone,0,.022,6.52,6.08,.044,.42)
  box(p,polished,0,-.075,11.4,6,.24,9.8)
  for(let j=6.8;j<16.1;j+=.4)box(p,timber,0,.052,j,6.04,.014,.365)
  for(let a of [-2.74,2.74])for(let j of [7,10,13,15.5]){
   post(p,red,a,.74,j,.1,1.4);lamp(p,a,1.55,j,true,.149)
  }
  // Sturdy wooden gangplank & mooring post connecting the west pier to the active ferry boat
  const gang=group(p,-3.18,.082,11.2);gang.rotation.z=-.08
  for(let k=-2;k<=2;k++)box(gang,timber,0,0,k*.24,1.32,.045,.21)
  for(const z of [-.52,.52])box(gang,bronze,0,.025,z,1.34,.03,.05)
  batch(gang)
  post(p,timber,-2.72,.42,10.3,.12,.84);post(p,gold,-2.72,.78,10.3,.14,.06)
  for(let i of [-1,1]){
   const boat=group(p,i<0?-3.55:5.6,-.22,i<0?11.1:12)
   for(let k=-10;k<=10;k++){
    const w=1.7-k*k*.012
    box(boat,timber,0,.041,k*.39,w,.215,.368)
    for(let x of [-1,1])box(boat,red,x*w*.51,.24+.002*k*k,k*.39,.09,.52,.368)
   }
   roof(boat,0,1.59,.175,2.27,3.085,.57)
   for(let x of [-1,1])for(let z of [-1,1])column(boat,x*.69,z*1.27,1.6,true,.048)
   if(i<0){
    // Active ferry bow lantern & oar
    line(boat,timber,[[0,.45,-3.65],[0,.95,-3.95],[0,1.18,-4.15]],.032,8)
    lamp(boat,0,1.02,-4.18,true,.19)
    line(boat,timber,[[.62,.52,-.2],[.82,.35,1.4],[.92,.14,2.85]],.028,8)
    box(boat,honey,.94,.12,3.02,.04,.18,.62).rotation.x=.32
   }
   batch(boat)
  }
  for(let j of [-1,1])for(let i of [-1,1])house(p,j*13,i*5-5,5,2,true)
 }
 if(id==='front'||id==='garden'){
  for(const [x,z,a,b] of r.solid.filter(e=>e[2]>3)){
   box(p,slate,x,.022,z,a*1.92,.024,b*1.94)
   box(p,waterInk,x,.085,z,a*1.86,.032,b*1.88)
   for(const side of [-1,1]){
    box(p,slate,x+side*(a-.22),.13,z,.32,.26,2*b-.33)
    box(p,slate,x,.13,z+side*(b-.22),2*a-.33,.26,.32)
   }
   for(let i=0;i<24;i++){
    const u=x+(rand()-.5)*a*1.51,v=z+(rand()-.5)*b*1.49
    post(p,pine,u,.112,v,.26+rand()*.261,.014)
    if(i%3===0)for(let j=0;j<7;j++){const a=j*TAU/7;ball(p,silk,u+.107*cos(a),.172,v+.107*sin(a),.144,.065,.072).rotation.y=-a}
   }
  }
  for(let x of [-15.2,15.2])for(let z of [-12,-4,5,11])tree(p,x,z,Math.floor(rand()*10000),true)
  if(id==='front'){
   borderStone(0,0,29)
   for(let j=-1;j<=1;j++){
    const z=j*6.8
    for(let d of [-1,1]){
     column(p,d*1.97,z,4.86,true,.173)
     lamp(p,d*1.67,3.34,z,true,.265)
     box(p,red,d*1.97,4.612,z,.234,.283,6.96)
    }
    box(p,red,0,4.375,z,4.94,.24,.422)
    box(p,gold,0,4.22,z,4.69,.045,.328)
    roof(p,0,4.87,z,5.31,6.82,.62)
   }
   for(let k of [-1,1]){
    house(p,k*7.82,-16.46,10.63,2,true)
    for(let z of [-7.8,9.2])postLamp(k*3.28,z,2.33)
   }

   for(let a of [-1,1])column(p,a*2.2,-12.3,5.74,true,.231)
   roof(p,0,5.76,-12.3,9,4.4,1.14)
   box(p,timber,0,4.16,-11.45,4.04,.84,.08)
   sign(p,'TAM SINH QUÁN',0,4.16,-11.37,3.92,.76)
   for(let a of [-1,1])lamp(p,a*1.82,3.62,-11.5,true,.34)
  }
  if(id==='garden'){
   borderStone(0,0,29,2.91)
   for(let k of [-1,1])for(let z of [12.7,6.7,-4.2,-10.8])postLamp(k*1.86,z,2.29)
   for(let a of [-1,1])for(let k=0;k<4;k++)column(p,-13.9+4.34*k,-8.65+a*2.57,3.41,true,.1)
   const glass=lit(0x7aada7,{transparent:true,opacity:.28,depthWrite:false})
   for(let side of [-1,1]){
    box(p,glass,-7.43,3.93,-8.65+side*1.43,13.63,.051,3.17).rotation.x=side*.357
    for(let x=-14;x<-.24;x+=1.36)box(p,honey,x,3.94,-8.65+side*1.43,.071,.085,3.2).rotation.x=side*.357
    box(p,timber,-7.43,3.34,-8.65+side*2.68,13.61,.185,.151)
    column(p,-4.71+side*1.33,8.32,2.06,true,.092)
   }
   box(p,red,-4.71,1.95,8.32,3.17,.09,.09)
   for(let j=0;j<7;j++){
    const x=-5.82+j*.36
    post(p,gold,x,1.72,8.32,.017,.461)
    for(let i=0;i<8;i++)ball(p,i%2?jade:pine,x+sin(i)*.06,1.24+rand()*.26,8.3+cos(i)*.09,.064,.244,.047).rotation.z=.54*sin(i)
    box(p,plum,x,1.61,8.32,.18,.082,.18)
   }
   table(p,9.52,-10.87,4.19)
   for(let j=-3;j<=3;j++)jar(p,9.5+j*.547,.81,-10.87,j%2?honey:jade,.43)
   tree(p,9.1,8.12,48,true);tree(p,-9.76,10.41,52,true)

   for(let z of [-10.1,-7.2])for(let j=0;j<6;j++){
    let x=-13.21+j*2.27
    box(p,red,x,.203,z,2.13,.366,1.46)
    for(let k=0;k<24;k++)ball(p,k%3?jade:pine,x+(rand()-.5)*1.9,.48,z+(rand()-.5)*1.296,.109,.18,.139)
   }
  }
 }
 if(id==='market'){
  borderStone(0,0,34.44,5.69)
  for(let side of [-1,1]){
   for(let z of [10,-5]){
    const stand=group(p,side*4.76,0,z)
    stand.rotation.y=side<0?PI/2:-PI/2
    const hue=z>0?side>0?plum:teal:side>0?honey:pine
    table(stand,0,.51,3.64)
    for(let x of [-1.82,1.82]){
     column(stand,x,.16,3.26,true,.091)
     lamp(stand,x,2.06,.65,true,.16)
    }
    for(let j=-5;j<=5;j++){
     const tone=j%2===0?hue:silk
     box(stand,tone,j*.384,2.87,.34,.395,.069,2.9).rotation.x=.31
     box(stand,tone,j*.384,2.29,1.714,.397,.33,.052)
     box(stand,gold,j*.384,2.115,1.714,.393,.026,.069)
    }
    for(let k=-2;k<=2;k++){
     if(z<0)jar(stand,k*.63,.82,.6,k%2?bronze:teal,.48)
     else{
      post(stand,honey,k*.62,.884,.62,.306,.137)
      for(let i=0;i<16;i++)ball(stand,side===1?i%2?plum:vermillion:i%2?jade:amber,k*.62+sin(i)*.193,.964+rand()*.138,.61+cos(i)*.197,.073)
     }
    }
    batch(stand)
   }
   for(let j=0;j<4;j++)postLamp(side*8.55,13.68-7.06*j)
   table(p,side*9,-9.92,2.26)
  }
  for(let z of [10,-5]){
   line(p,bronze,[[-5,4.68,z],[0,3.61,z],[5,4.68,z]],.027)
   for(let i=-3;i<=3;i++)lamp(p,i,3.34+.043*i*i,z,i%3!==0,.172)
  }

  for(const x of [-11,0,11]){
   roof(p,x,4.76,-16.48,9.53,4.61)
   for(let k of [-1,1]){
    column(p,x+2.67*k,-15.58,4.86,true,.168)
    box(p,x<0?honey:x>0?jade:pine,x+2.67*k,2.8,-15.32,.26,1.1,.04)
   }
  }
  for(let i=0;i<8;i++)for(let side of [-1,1]){
   const x=side*(17+4*rand()),z=-14.1+i*4.42
   house(p,x,z,5+2*rand(),1+i%3,true)
   lamp(p,side*14,1.76,z,true,.275)
  }
 }
 if(id==='herbs'){
  for(const s of [-1,1]){
   const rx=8.15+s*4.3
   post(p,timber,rx,1.1,-4.2,.06,2.2);box(p,honey,rx,1.7,-4.2,1.9,.08,.36)
   for(let j=-2;j<=2;j++){
    jar(p,rx+j*.38,1.74,-4.2,j%2?jade:amber,.28)
    ball(p,j%2?pine:plum,rx+j*.36,1.18,-4.15,.11,.28,.08)
   }
   lamp(p,rx,2.45,-4.05,true,.16)
  }
 }
 if(id==='jade'){
  for(const s of [-1,1]){
   const jx=11.35+s*4.5
   box(p,slate,jx,.42,-4.1,1.1,.84,.72);box(p,gold,jx,.86,-4.1,1.14,.04,.76)
   mesh(p,new T.OctahedronGeometry(.21),jade,jx,1.12,-4.1).rotation.y=s*.5
   glow(p,jx,1.16,-4.1,1.8,0x7cefe4,.45)
   lamp(p,jx,2.4,-4.05,false,.17)
  }
 }
 if(id==='wood'){
  sign(p,'Ghép mộng · Đánh bóng',11.58,2.36,-4.15,3.29,.481)
  for(let i=0;i<6;i++){
   box(p,timber,9.24+i*.943,1.79,-4.69,.73,3.58,.184)
   box(p,gold,9.24+i*.943,2.95,-4.53,.48,.051,.064)
  }
  for(let x of [8.03,15.1]){
   table(p,x,-1.22,2.62)
   for(let z of [1.2,2.6])stool(p,x,z)
   for(let j=-2;j<3;j++){
    const tool=group(p,x+.411*j,.84,-1.22)
    box(tool,honey,0,.037,0,.084,.07,.6)
    box(tool,slate,0,.09,-.24,.239,.17,.124)
    tool.rotation.y=.29*j;batch(tool)
   }
  }
  for(let i=0;i<5;i++)box(p,i%2?timber:honey,8.33,.139+i*.205,-2.71,3.88,.202,.61)
 }
 if(id==='gate'||id==='bridge'){
  const center=id==='bridge'?-3.59:3.3
  const close=id==='bridge'
  for(let d of [-1,1]){
   let x=center+d*(close?2.42:4.17)
   for(let j=0;j<3;j++){
    const z=close?.08+j*1.05:-6.1+j*3.9
    column(p,x,z,close?2.54:4.7,close,.157)
    lamp(p,x,(close?1.57:3.61),z+.22,close,.192)
   }
   if(!close){
    for(let j=0;j<5;j++){
     const x=center+d*(6.7+j*2.28)
     box(p,slate,x,.46,-2.41,1.6,.92,2.11)
     post(p,ink,x,1.68,-2.41,.42,2.43)
     lamp(p,x,3.16,-2.41,false,.28)
    }
    house(p,center+d*11,-12,6.6,2,false)
   }
  }
  carpet(p,center,close?1.43:-2.14,1.86,close?4.87:13.53,close?teal:plum)
 }
 if(id==='forest'){
  for(let i=0;i<35;i++){
   let x=(4.2+rand()*23)*(i%2?1:-1),z=(rand()-.5)*47
   if(Math.abs(x+12)<2.4&&Math.abs(z-5.94)<2.6)continue
   if(x>28&&Math.abs(z-3)<4)continue
   if(Math.abs(z-3)>2)tree(p,x,z,i*152,i%3===0)
  }
  for(let j=-8;j<=10;j++){
   const pz=3+.72*sin(j)
   box(p,slate,j*2,.008,pz,2.1,.028,2.76)
   if(j%4===0){
    const lx=j*2,lz=pz+(j%8===0?-1.85:1.85)
    post(p,stone,lx,.42,lz,.12,.84);lamp(p,lx,.95,lz,false,.15)
   }
  }
 }
}
export function architecture(p){
 const cache=new Map()
 let current
 const light=place(p,new T.PointLight(0xffceb3,19,11,2),0,3,0)
 const fill=place(p,new T.DirectionalLight(0xffeadb,.55),-3,5,4)
 const make=r=>{
  const {id,cx:x,cz:z,width:w,depth:d}=r
  const base=group(p),rand=rng(251+id.charCodeAt(1))
  const [tone,hue,strength]=sets[id]||[red,0xffc590,1.04]
  const out=['front','quay','market','garden','forest','bridge','gate','span','terrace','brook','stone'].includes(id)
  const h=id==='hall'?7.19:id==='library'?5.54:4.06
  const walls=['N','S','E','W'].filter(e=>!(id==='span'&&'EW'.includes(e))&&!(e==='S'&&['gate','bridge'].includes(id))).map(edge=>border(base,r,edge,tone,h,out))
  const floor=(a,b,u,v,m=out?stone:polished)=>{
   box(base,m,a,-.105,b,u,.21,v)
   for(let z=-v/2+.66;z<v/2;z+=out?1.47:.68)box(base,out?seamSlate:seamBronze,a,.008,b+z,u,.006,.012)
   for(let x=-u/2+1;x<u/2;x+=out?1.53:2.68)box(base,out?seamSlate:seamBronze,a+x,.011,b,.009,.004,v)
  }
  const surroundings=()=>{
   if(!out)return
   const sx=r.cx,sz=r.cz,sw=r.width,sd=r.depth
   if(id!=='span'){
    // Continuous stone riverbank embankment coping & stepped water-edge masonry with non-overlapping butt-jointed corners
    for(const side of [-1,1]){
     box(base,slate,sx+side*(sw*.5+.65),-.18,sz,1.3,.32,sd+2.6)
     box(base,stone,sx+side*(sw*.5+1.75),-.26,sz,.9,.24,sd+4.4)
     box(base,slate,sx,-.18,sz+side*(sd*.5+.65),sw,.32,1.3)
     box(base,stone,sx,-.26,sz+side*(sd*.5+1.75),sw+2.6,.24,.9)
    }
   }
   // Atmospheric spirit lanterns, spider-lily silhouettes and distant mist stones along outdoor riverbanks
   const pts=id==='span'?[-58,-44,-30,-16,-4].flatMap(zz=>[[-5.8,zz],[5.8,zz]]):[
    [sx-sw*.5-1.1,sz-sd*.35],[sx+sw*.5+1.1,sz-sd*.35],
    [sx-sw*.5-1.1,sz+sd*.35],[sx+sw*.5+1.1,sz+sd*.35],
    [sx-sw*.28,sz-sd*.5-1.1],[sx+sw*.28,sz-sd*.5-1.1]
   ]
   pts.forEach(([lx,lz],idx)=>{
    post(base,slate,lx,.46,lz,.11,1.18)
    lamp(base,lx,1.15,lz,idx%2===0,.17)
    for(let k=0;k<5;k++){
     const ox=lx+sin(k*1.3+idx)*.55,oz=lz+cos(k*1.3+idx)*.55
     ball(base,k%2?vermillion:pine,ox,.06,oz,.08,.18,.08)
    }
    if(idx%2===0)tree(base,lx+(lx<sx?-2.4:2.4),lz+(lz<sz?-1.8:1.8),310+idx*19+id.charCodeAt(0),false)
   })
  }
  if(id==='lobby'){
   floor(0,-8.25,34,5.5);floor(0,8.25,34,5.5)
   for(let s of [-1,1])floor(s*13.5,0,7,11)
  }else if(id==='quay')floor(x,-4.71,w,22.55)
  else if(id!=='span')floor(x,z,w,d)
  surroundings()
  if(!out&&!['stair','rise','lobby'].includes(id)){
   const frame=group(base);frame.userData.occluder=true
   for(let i=-1;i<=1;i++){
    box(frame,tone,x,h-.26,z+i*d*.32,w,.41,.32)
    box(frame,gold,x,h-.479,z+i*d*.32,w,.044,.258)
    for(let a of [-1,1])lamp(frame,x+a*w*.26,h-.947,z+i*d*.32,true,.206)
   }
   for(let a of [-1,1])box(frame,timber,x+a*w*.323,h-.071,z,.23,.24,d)
   box(frame,lacquer,x,h+.17,z,w,.25,d);batch(frame)
   for(let a of [-1,1])for(let b of [-1,1])house(base,x+a*(w*.5+11),z+b*(d*.5+8),6.37,2,a>0)
  }
  hall(base,r,tone,rand);exterior(base,r,rand);batch(base)
  const roofs=base.children.filter(obj=>obj.userData.occluder)
  return {id,base,walls,hue,strength,roofs}
 }
 return (id,camera,s,t,menu)=>{
  if(id!==current?.id){
   if(current)current.base.visible=false
   if(!cache.has(id))cache.set(id,make(rooms[id]))
   current=cache.get(id);current.base.visible=true
  }
  for(const roof of current.roofs)roof.visible=!menu?.build
  const p=s.pos
  fill.color.set(current.hue);fill.intensity=current.strength*.56
  light.color.set(current.hue);light.intensity=5.6+.257*sin(t*3)
  light.position.set(p.x+.94,2.87+riser(id,p.z),p.z-1.38)
  for(let {wall,x,z,dx,dz,portals} of current.walls){
   wall.visible=((camera.position.x-x)*dx+(camera.position.z-z)*dz)>.184
   for(const {g,leaf} of portals){
    const slide=1-clamp((Math.hypot(g.x-p.x,g.z-p.z)-1.16)/1.48)
    leaf[0].position.x=-.54-slide*1.08;leaf[1].position.x=.54+slide*1.08
   }
  }
 }
}
