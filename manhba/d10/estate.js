// Coordinates are local to one room. The registry is shared by renderer,
// navigation, save migration, furniture, guests and the floor directory.
export const rooms={},gates={},station={}
export const home={hall:'hall',office:'office',plum:'plum',pine:'pine',market:'market',bridge:'bridge',garden:'garden',quay:'quay',kitchen:'kitchen'}
function room(id,title,floor,cx,cz,width,depth,keys=[],solid=[]){
 rooms[id]={id,title,floor,cx,cz,width,depth,minX:cx-width/2,maxX:cx+width/2,minZ:cz-depth/2,maxZ:cz+depth/2,keys,solid,doors:[]}
 for(const key of keys)station[key]=id
}
room('hall','Sảnh tiếp linh',1,0,0,24,18,['desk','review','rest','mail','seal'],[
 [4.3,3,1.15,.82],[2.22,-1.86,.94,.69],[-3.31,2.74,1.02,.69],[3.7,-4.2,1.61,.79],[-5.45,2.4,.51,.51],[-7.8,-4.1,1.55,.86],[7.7,-3.9,1.62,.88],[3.7,-6.46,1.91,.65],...[-7.7,7.7].flatMap(x=>[-7.54,-3.77,0,3.77,7.54].map(z=>[x,z,.45,.45]))
])
room('dining','Nhà ăn · Lầu Mai',1,0,0,26,19,['tray','table0','table1','pair'],[
 [0,-4.2,1.58,.83],[-3.35,.05,1.29,.842],[-3.35,-.91,.52,.49],[-.09,-5.13,1.25,.45],
 ...[-9,9].flatMap(x=>[-5.5,5.6].map(z=>[x,z,1.8,1.67]))
])
room('kitchen','Bếp canh',1,0,0,18,14,['pot','board7'],[[-3.7,-4.2,1.61,.8],[2.9,-3.67,1.86,.85],[-1.4,1.36,2.19,.89],[6.6,3.7,1.19,1.14]])
room('pantry','Kho nguyên liệu',1,0,0,12,10,['bin7'],[[-2.66,-1.61,1.53,.76],[2.61,-1.61,1.45,.81]])
room('lab','Dược phòng',1,0,0,14,12,['herb7'],[[0,-2.1,1.63,.87]])
room('parlour','Phòng tiếp riêng',1,0,0,11,9,['quiet7'],[[0,-1.24,1.38,.84]])
room('stair','Thang đông · Tầng hai',2,0,0,4.6,10)
room('lobby','Hành lang khách',2,0,0,34,22,['linen7'],[[0,0,10.42,5.72],[-11.91,5.37,1.69,.632]])
room('plum','Phòng Mai',2,-10.46,-6,9,8,['plum'],[[-14.26,-6.27,.79,1.59],[-9.99,-9.21,1.15,.73]])
room('pine','Phòng Tùng',2,-10.46,-10.69,9,8,['pine'],[[-14.26,-10.96,.79,1.59],[-11.34,-13.90,1.48,.73]])
room('rise','Thang trong · Tầng ba',3,0,0,4.6,10)
room('loft','Hành lang trong',3,0,0,23,8)
room('office','Phòng trợ lý',3,0,-6.2,13,11,['bed','closet','workbench','mirror7'],[[1.2,-9.3,1.46,1.04],[-2,-9.4,1.11,.65],[3.9,-3.1,1.28,.77]])
room('mentor','Phòng Mạnh Bà',3,0,0,16,12,['tea7'],[[0,-1.66,1.48,.83],[-4.2,-2.6,1.96,1.55]])
room('library','Tàng Thư Các',3,0,-6.2,22,16,['archive','privateDoor'],[[0,-10.225,1.95,.74],[6.44,-7,1.19,.72],...[-7,-3.6,3.6,7].map(x=>[x,-4,1.04,2.36])])
room('sealed','Phòng phong ấn',3,0,0,12,10,['box7'],[[0,-2.1,1.4,.72]])
room('front','Sân trước',0,0,0,38,30,[],[[-8,1,5.77,6.62],[8,1,5.77,6.62]])
room('quay','Bến Vong Xuyên',0,0,0,52,32,['guide','water'],[[1.14,9.45,.45,.47],...[-1,1].flatMap(k=>[[k*13,-10,2.79,2.12],[k*13,0,2.79,2.12],[k*4.7,-6.44,2.04,.92],[k*4.7,-1.84,2.04,.92]])])
room('garden','Sân sau · Dược Viên',0,0,0,38,30,['plot0','plot1','wild','well','bean'],[[-8,-.55,1.32,1.13],[-8.7,3.4,1.1,.62],[6,3,4.01,5.51],[-7.41,-8.65,6.98,2.61],[-4.71,8.32,1.69,.89],[9.52,-10.87,2.56,1.08]])
room('market','Chợ Linh Giới',0,0,0,56,36,['jobs'],[[8.55,3.4,1.02,.58],...[-1,1].flatMap(k=>[[k*4.76,10,1.35,2.26],[k*4.76,-5,1.35,2.26],[k*19.2,1.56,5.24,17.17],[k*9,-9.92,1.4,.85]])])
room('wood','Xưởng mộc',0,11.58,0,12,10,['workshop'],[[11.58,.689,1.29,.67],[8.03,-1.22,1.55,.73],[15.1,-1.22,1.55,.73],[8.33,-2.71,2.14,.47]])
room('herbs','Dược Các',0,8.15,0,12,10,['market'],[[8.15,-1.65,1.79,.84]])
room('jade','Xưởng pháp khí',0,11.35,0,12,10,['jade'],[[11.35,-1.65,1.79,.84]])
room('forest','Rừng Linh Hồn',0,0,0,70,50,['forest'])
room('pavilion','Đình Mạnh Bà',0,0,0,20,16,['pavilion7'],[[0,-2.1,1.63,.8],[-5.19,-3.85,1.77,1.56],[5.48,-4.47,1.56,.89]])
room('bridge','Lối luân hồi',0,-3.59,2,7,6.2,['bridge'])
room('gate','Trạm Vô Thường',0,3.3,-3.2,36,16.9,['gate'],[[-8.01,-2.41,5.67,1.31],[14.61,-2.41,5.67,1.31]])
room('brook','Bờ soi bóng',0,0,0,14,18,['still7'],[[0,-1.35,2.95,2.08]])
room('stone','Tam Sinh Thạch',0,0,0,18,16,['stone7'],[[0,-1.56,1.95,1.85]])
room('span','Nại Hà Kiều',0,0,-33,7,68.22,['look7'])
room('terrace','Vọng Hương Đài',0,0,0,16,13,['home7'])
export const extras={
 still7:[0,.43,'Soi bóng'],stone7:[0,-.42,'Chạm đá'],look7:[2.79,-22,'Nhìn lại'],home7:[0,-4.6,'Nhìn về nhà'],
 board7:[2.9,-3.67,'Bàn sơ chế'],bin7:[-2.66,-1.61,'Kho khô'],herb7:[0,-2.1,'Bàn thảo dược'],quiet7:[0,-1.24,'Bàn tâm sự'],linen7:[-11.91,6.41,'Kệ khăn'],mirror7:[3.9,-3.1,'Gương đồng'],tea7:[0,-1.66,'Ngồi với Mạnh Bà'],box7:[0,-2.1,'Tráp cũ'],pavilion7:[0,-2.1,'Bàn kỷ vật']
}
function connect(a,sa,k,b,sb,l){
 const add=(from,edge,offset,to)=>{
  const r=rooms[from],axis='NS'.includes(edge)
  const x=axis?offset:edge==='W'?r.minX:r.maxX
  const z=!axis?offset:edge==='N'?r.minZ:r.maxZ
  const id='door_'+from+'_'+to
  let dx=edge==='W'?1:edge==='E'?-1:0,dz=edge==='N'?1:edge==='S'?-1:0
  r.doors.push(id);station[id]=from
  gates[id]={from,to,x,z,dx,dz,id,edge,angle:Math.atan2(dx,dz),spot:[x+dx*1.11,z+dz*1.11]}
  extras[id]=[x,z,rooms[to].title]
 }
 add(a,sa,k,b);add(b,sb,l,a)
}
connect('quay','N',0,'front','S',0)
connect('front','N',0,'hall','S',0)
connect('hall','W',0,'dining','E',0)
connect('hall','E',0,'stair','S',0)
connect('hall','N',0,'garden','S',0)
connect('hall','W',-6.35,'parlour','E',0)
connect('dining','W',-.86,'kitchen','E',-.86)
connect('kitchen','N',.15,'pantry','S',0)
connect('kitchen','S',-3.46,'lab','N',0)
connect('kitchen','W',.14,'garden','E',-5.44)
connect('lab','W',0,'garden','E',9)
connect('garden','N',0,'market','S',0)
connect('garden','W',6.7,'forest','E',3)
connect('market','N',-11,'wood','S',11.58)
connect('market','N',0,'herbs','S',8.15)
connect('market','N',11,'jade','S',11.35)
connect('stair','N',0,'lobby','S',13)
connect('lobby','N',-8,'plum','E',-6)
connect('lobby','N',8,'pine','E',-10.69)
connect('lobby','W',0,'rise','S',0)
connect('rise','N',0,'loft','S',0)
connect('loft','W',0,'office','S',0)
connect('loft','E',0,'mentor','S',0)
connect('loft','N',0,'library','S',0)
connect('library','N',0,'sealed','S',0)
connect('quay','W',3,'pavilion','E',0)
connect('pavilion','S',0,'bridge','N',-3.59)
connect('quay','E',-8,'gate','N',3.3)
connect('quay','W',-9,'brook','S',0)
connect('brook','N',0,'stone','S',0)
connect('stone','N',0,'span','S',0)
connect('span','N',0,'terrace','S',0)
connect('terrace','E',0,'pavilion','W',0)
export const riser=(id,z)=>id==='span'?3.55*Math.sin(Math.PI*Math.max(0,Math.min(1,-z/66))):['stair','rise'].includes(id)?Math.max(0,Math.min(3.96,(3.96-z)*.5)):0
export const locationFor=(s,k)=>k==='mentor'?s.lesson<3?'hall':'kitchen':station[k]
export function locked(s,id){
 if(id==='pine'&&!s.rooms[1].open)return 'Cánh Tùng chưa mở'
 if(id==='forest'&&!s.story[17]?.end)return 'Đợi dấu chân cáo · Ca 17'
 if(id==='sealed'&&![4,5,21,25].every(i=>s.story[i]?.end))return 'Còn thiếu dấu ở hồ sơ 04, 05, 21 hoặc 25'
 if(id==='mentor'&&!s.invited)return 'Gõ cửa phòng Mạnh Bà'
 // Preserve no-softlock invariant for s.lesson === 13 and s.quick === true saves while supporting recipe-linked unlocks.
 if(s?.lesson!==13&&!s?.quick&&Array.isArray(s?.recipesLearned)){
  const learned=i=>s.recipesLearned.includes(i)
  if(['pantry','lab'].includes(id)&&!learned(1))return 'Cần học thêm công thức trong Sổ nấu ăn'
  if(['market','herbs'].includes(id)&&!learned(2))return 'Cần học thêm công thức trong Sổ nấu ăn'
  if(id==='parlour'&&!learned(3))return 'Cần học công thức thứ tư trong Sổ nấu ăn'
 }
 return ''
}
export function changeRoom(s,door){
 const g=gates[door],r=gates['door_'+g.to+'_'+g.from]
 if(s.zoneId!==g.from||locked(s,g.to))return false
 s.zoneId=g.to;s.roomId=['pine','plum'].includes(g.to)?g.to:null
 s.pos={x:r.spot[0],z:r.spot[1],a:r.angle,yaw:r.angle-Math.PI}
 s.seen[g.to]=true;s.entered=(s.entered||0)+1;s.lastDoor=door;s.rev++
 return true
}
export function assignZone(s){
 if(!s.seen)s.seen={}
 if(!rooms[s.zoneId]){
  let p=s.pos
  s.zoneId=s.docket?.walking?s.docket.task==='depart'?'bridge':'gate':s.lesson<2?'quay':s.lesson===2?'hall':
   p.z>=5&&p.x< -2?'bridge':p.z>=5&&p.x>2?'gate':p.z>=5?'quay':
   p.x< -6&&p.z< -3.4?(p.z< -8&&s.rooms[1].open?'pine':'plum'):p.x< -6?'garden':
   p.x>6?'market':p.z< -6?'office':p.z< -3&&p.x< -2?'kitchen':Math.abs(p.z)<1.51||p.z< -3&&Math.abs(p.x)<2?'dining':'hall'
  if(s.naming)s.zoneId='hall'
  if(!s.docket.walking&&s.lesson>1){
   const r=rooms[s.zoneId],entry=gates[r.doors[0]]
   if(!s.naming)s.pos={x:entry.spot[0],z:entry.spot[1],yaw:entry.angle-Math.PI,a:entry.angle}
  }
 }
 s.roomId=['plum','pine'].includes(s.zoneId)?s.zoneId:null
 s.seen[s.zoneId]=true
}
export function doorPath(src,to){
 let queue=[[src,[]]],seen=new Set([src])
 for(let [room,path] of queue){
  if(room===to)return path
  for(const k of rooms[room].doors){
   const dest=gates[k].to
   if(!seen.has(dest))queue.push([dest,[...path,k]])
   seen.add(dest)
  }
 }
 return null
}
