import {ordered} from './hearings.js'
import {bookMeal,validOrder} from './roomMeal.js'
import {visitors} from './visitors.js'
import {house,profile,person,checkInBook,freeVisitor,hourOf} from './arrival.js'
// x,z centre, usable dimensions, class. The unpainted margin is the walkway.
export const zones={
 plum:['Phòng Mai',-10.46,-6,4.48,3.46,'room'],
 pine:['Phòng Tùng',-10.46,-10.69,4.48,3.46,'room'],
 hall:['Sảnh',4.73,-2.11,1.56,1.72,'public'],
 garden:['Vườn',-11.34,2.74,1.92,2.9,'out'],
 kitchen:['Bếp',-4.86,-2.03,1.42,1.5,'cook'],
 market:['Chợ và xưởng',11.63,2.66,2.3,3.1,'public'],
 office:['Phòng trợ lý',-2.42,-7.17,1.31,2.12,'private'],
 quay:['Bến',1.49,7.69,.66,2.02,'shore'],
 dining:['Nhà ăn',5.73,5.12,3.11,2.42,'public'],
 front:['Sân trước',-7.22,10.47,4,2.75,'out'],
 parlour:['Phòng tiếp riêng',-3.06,1.72,2.24,2.12,'public'],
 pantry:['Kho khô',3.46,2.15,2.43,1.86,'cook'],
 lab:['Dược phòng',3.17,2.33,2.86,2.78,'cook'],
 lobby:['Hiên nhìn sông',13.94,-.26,2.62,4.76,'public'],
 library:['Góc đọc',-6.62,-10.82,3.28,2.41,'private'],
 mentor:['Góc tặng trà',4.23,-2.35,2.67,1.81,'guestTea'],
 gate:['Trạm Vô Thường',1.09,1.88,1.3,2.1,'monument'],
 forest:['Đèn giữ lối',-12,5.94,1.45,2.2,'monument'],
 bridge:['Bia đầu cầu',-5.7,2.81,.51,1.29,'monument']
}
const rooms=['room'],general=['room','public','private','cook','out'],light=[...general,'shore','monument','guestTea']
export const wares={
 straw:['Giường tre · Nệm mây',2.24,1.29,12,180,3,75,rooms,'bed','Mở phòng 8 đồng'],
 bed:['Giường Bạch Quả',2.52,1.44,22,360,6,180,rooms,'bed','Giá phòng +3'],
 lamp:['Đèn đồng Bạch Quả',.49,.49,6,60,2,20,light,'lamp','Rọi sáng · Trong phòng +1'],
 reed:['Đèn lụa hoa đăng',.46,.46,5,45,2,15,light,'lamp','Rọi sáng · Trong phòng +1'],
 screen:['Bình phong Hạc',1.48,.37,12,180,3,60,['public','room','out'],'screen','Riêng tư · Trong phòng +3'],
 lattice:['Vách trúc mắt cáo',1.17,.31,9,120,3,45,general,'screen','Riêng tư · Trong phòng +3'],
 round:['Trà bàn nguyệt',1.11,1.11,8,60,2,20,general,'table','Dùng trà ở phòng'],
 table:['Bàn gụ dài',1.38,.67,9,80,2,30,general,'table','Dùng trà ở phòng'],
 chair:['Ghế tựa song mây',.61,.59,6,60,2,20,general,'seat','Góc đọc'],
 stool:['Đôn hoa mai',.43,.43,3,0,0,0,general,'seat','Góc nghỉ'],
 carpet:['Chiếu cỏ viền thêu',1.25,.9,4,0,0,0,general,'floor','Lớp phủ sàn'],
 vase:['Mai trong vò ngọc',.52,.52,4,0,0,0,[...general,'shore','guestTea'],'plant','Hoa theo gió'],
 shelf:['Kệ trà và sổ',1.17,.56,8,90,2,30,general,'shelf','Lưu trữ'],
 cauldron:['Vạc đồng men lam',.88,.88,14,110,4,40,['cook'],'stove','Giữ lửa nhỏ khi mở nồi'],
 trellis:['Giàn hoa đậu',1.17,.62,7,75,2,30,['out'],'garden','Thêm một phần mỗi lần hái luống'],
 plaque:['Biển chỉ đường',.49,.35,5,30,1,10,light,'plaque','Cột mốc'],
 kite:['Diều én giấy',.85,.48,5,0,0,0,general,'kite','Kỷ vật'],
 perch:['Cầu đậu mái',.58,.47,6,30,2,12,['out'],'roost','Chim đậu lúc sáng']
}
export const gifts={10:'carpet',14:'kite',18:'carpet',19:'perch',23:'round',26:'stool',27:'plaque',29:'plaque'}
export const palettes=['Ngà và trúc','Gỗ mun và chàm','Sơn đỏ và đồng','Ngọc lam và mây']
export const now=s=>(s.day-1)*1440+Math.floor(s.minutes)
export const fmt=n=>'Ngày '+(1+Math.floor(n/1440))+' · '+String(Math.floor(n%1440/60)).padStart(2,'0')+'h'+String(Math.floor(n%60)).padStart(2,'0')
export const blank=()=>({property:{seq:2,items:[
 {id:1,sku:'straw',zone:'plum',x:-.68,z:-.63,r:0,p:0},
 {id:2,sku:'carpet',zone:'plum',x:.08,z:.78,r:0,p:2}
 ],store:[],orders:[],deliveries:[],ticket:0,boards:0,silk:0,prospect:0,receipts:[],redeemed:{}},
 rooms:[{zone:'plum',open:true},{zone:'pine',open:false}]})
export const size=q=>{let [,w,d]=wares[q.sku];return q.r%2?[d,w]:[w,d]}
export const items=(s,z)=>s.property.items.filter(q=>q.zone===z)
export const kind=(s,z,k)=>items(s,z).find(q=>wares[q.sku][8]===k)
export const price=(s,z)=>8+3*Number(kind(s,z,'bed')?.sku==='bed')+Number(!!kind(s,z,'lamp'))+3*Number(!!kind(s,z,'screen'))
export const workAt=(s,z)=>s.property.orders.find(o=>o.zone===z)
export function blocks(s,x,z){
 return s.property?.items.some(q=>{
  if((s.zoneId&&s.zoneId!==q.zone)||wares[q.sku][8]==='floor')return false
  const [,a,b]=zones[q.zone],[w,h]=size(q)
  return Math.abs(x-a-q.x)<w*.5+.16&&Math.abs(z-b-q.z)<h*.5+.16
 })
}
export function check(s,q){
 const zone=zones[q.zone],w=wares[q.sku],room=s.rooms.find(r=>r.zone===q.zone),prop=s.property
 if(!zone||!w||![q.x,q.z].every(Number.isFinite)||![0,1,2,3].includes(q.p)||![0,1,2,3].includes(q.r))return 'Chưa chọn món'
 if(q.zone==='forest'&&!s.story[17]?.end)return 'Còn đợi Hòa mở lối'
 if(q.zone==='mentor'&&(!s.invited||!['lamp','reed','vase'].includes(q.sku)))return 'Bà chỉ nhận đèn và bình hoa sau lời mời'
 if(!w[7].includes(zone[5]))return 'Không đúng khu'
 if(room&&(!room.open||room.tenant))return 'Phòng đóng hoặc đang có khách'
 if(workAt(s,q.zone))return 'Đang có thợ'
 const [a,b]=size(q)
 if(Math.abs(q.x)+a/2>zone[3]*.5+.002||Math.abs(q.z)+b/2>zone[4]*.5+.002)return 'Chắn cửa hoặc ra ngoài ô'
 if(q.zone==='garden'&&w[8]!=='floor'&&Math.abs(q.x+.14)<a*.5+.26&&Math.abs(q.z-1.33)<b*.5+.26)return 'Chắn lối vào rừng'
 if(q.id&&!prop.store.concat(prop.items).some(x=>x.id===q.id&&x.sku===q.sku))return 'Không có trong kho'
 if(q.id&&prop.items.some(x=>x.id===q.id&&x.zone!==q.zone))return 'Cất kho trước khi chuyển khu'
 if((!s.zoneId||s.zoneId===q.zone)&&w[8]!=='floor'&&Math.abs(s.pos.x-zone[1]-q.x)<a/2+.18&&Math.abs(s.pos.z-zone[2]-q.z)<b/2+.18)return 'Hãy bước ra khỏi ô này'
 const rest=items(s,q.zone).filter(x=>x.id!==q.id&&!(w[8]==='bed'&&wares[x.sku][8]==='bed'))
 for(let x of rest){
  if((wares[x.sku][8]==='floor')!==(w[8]==='floor'))continue
  let [c,d]=size(x)
  if(Math.abs(x.x-q.x)<(a+c)/2+.045&&Math.abs(x.z-q.z)<(b+d)/2+.045)return 'Trùng với '+wares[x.sku][0]
 }
 // The east aisle runs the full length of both chambers. Reserve an uninterrupted path to the bed.
 let all=[...rest,q],bed=all.find(o=>wares[o.sku][8]==='bed')
 if(bed&&all.some(o=>o!==bed&&wares[o.sku][8]!=='floor'&&o.x+size(o)[0]/2>bed.x+size(bed)[0]/2&&Math.abs(o.z-bed.z)<.39+size(o)[1]/2))return 'Chặn đường tới giường'
 return ''
}
export function quote(q){
 let w=wares[q.sku],instant=q.id||q.gift
 return instant?[0,0]:[w[3]+(q.rush?w[5]:0),q.rush?w[6]:w[4]]
}
function install(s,q){
 const p=s.property
 let old=kind(s,q.zone,'bed')
 if(wares[q.sku][8]==='bed'&&old&&old.id!==q.id){
  p.store.push(old);p.items=p.items.filter(v=>v!==old)
 }
 p.items=p.items.filter(v=>v.id!==q.id);p.store=p.store.filter(v=>v.id!==q.id)
 const present=q.gift||q.keepsake
 p.items.push({...(present?{keepsake:present}:{}),id:q.id||++p.seq,sku:q.sku,zone:q.zone,x:q.x,z:q.z,r:q.r,p:q.p})
}
export function deliver(s){
 const p=s.property
 let changed=false
 for(const o of p.orders.slice()){
  if(o.due>now(s))continue
  if(o.sku==='room')s.rooms[1].open=true
  else install(s,o)
  p.orders.splice(p.orders.indexOf(o),1);p.deliveries.push({ticket:o.ticket,day:s.day,sku:o.sku});changed=true
 }
 return changed
}
export function offers(s){
 const h=hourOf(s),offset=s.property.prospect,rows=[]
 for(let j=0;j<house.length&&rows.length<6;j++){
  const i=house[(offset+j)%house.length]
  if(!freeVisitor(s,i)||profile(i)[2]!==h||s.docket.guests[person(i)]?.servedOn===s.day)continue
  rows.push(i)
 }
 return rows
}
export function propertyAction(s,[cmd,q,key],money){
 const p=s.property
 if(cmd==='order'){
  if(key!==p.ticket||check(s,q))return false
  if(q.gift&&(p.redeemed[q.gift]||!s.gifts?.[q.gift]||q.sku!==gifts[q.gift]))return false
  if(q.id){
   const from=p.items.concat(p.store).find(a=>a.id===q.id)
   if(q.gift||q.keepsake!==from.keepsake)return false
  }else if(q.keepsake)return false
  const [cost,time]=quote(q)
  if(cost>s.coin)return false
  if(cost)money(s,-cost,wares[q.sku][0],p.ticket+1)
  if(q.gift)p.redeemed[q.gift]=true
  p.ticket++
  if(time)p.orders.push({...q,ticket:p.ticket,due:now(s)+time,cost})
  else install(s,q)
 }else if(cmd==='stash'){
  const x=p.items.find(x=>x.id===q)
  if(!x||s.rooms.some(r=>r.zone===x.zone&&r.tenant)||workAt(s,x.zone))return false
  p.items.splice(p.items.indexOf(x),1);p.store.push(x)
 }else if(cmd==='sell'){
  const i=p.store.findIndex(x=>x.id===q)
  if(i<0)return false
  money(s,Math.floor(wares[p.store[i].sku][3]/2),'Thu mua đồ cũ');p.store.splice(i,1)
 }else if(cmd==='expand'){
  let cost=q?52:42
  if(p.boards<4||p.silk<2||s.coin<cost||workAt(s,'pine')||s.rooms[1].open)return false
  p.boards-=4;p.silk-=2;money(s,-cost,'Mở phòng Tùng')
  p.orders.push({sku:'room',zone:'pine',due:now(s)+(q?720:1440),ticket:++p.ticket,cost})
 }else if(cmd==='salvage'){
  if(p.salvaged===s.day)return false
  p.salvaged=s.day;p.boards+=2;p.silk++
 }else if(cmd==='shift'){
  if(key!==now(s)||![20,60,180].includes(q)||s.minutes+q>=1440)return false
  s.minutes+=q;deliver(s)
 }else if(cmd==='more'){
  p.prospect=(p.prospect+6)%house.length
 }else if(cmd==='rent'){
  const i=q.i,r=s.rooms.find(v=>v.zone===q.zone),rate=price(s,q.zone)
  if(!r?.open||r.tenant||!offers(s).includes(i)||rate!==key||!kind(s,r.zone,'bed')||workAt(s,r.zone))return false
  const [name,,,need,budget]=profile(i)
  if(!need.includes('phòng')||need==='phòng tiện nghi'&&rate<11||budget<rate)return false
  const guest=checkInBook(s,i,name);guest.home=zones[r.zone][0];guest.servedOn=s.day
  r.tenant={person:i,id:person(i),name,rate,day:s.day,nights:1,budget,since:s.clock,meals:[],ticket:++p.ticket}
 }else if(cmd==='shelter'){
  if(key!==p.ticket||!offers(s).includes(q))return false
  const g=checkInBook(s,q,profile(q)[0]);g.servedOn=s.day;g.home='Hiên miễn phí'
  p.prospect=(house.indexOf(q)+1)%house.length
 }else if(cmd==='tea'){
  if(!offers(s).includes(q)||profile(q)[4]<3||key!==p.ticket)return false
  const g=checkInBook(s,q,profile(q)[0])
  g.servedOn=s.day
  p.receipts.push({id:person(q),name:g.name,ticket:++p.ticket,day:s.day,rows:[['Trà Tinh Lộ',3]],sum:3})
  money(s,3,g.name+' · Trà',p.ticket);p.prospect=(house.indexOf(q)+1)%house.length
 }else if(['meal','extend','checkout','withdraw','prepare','receive'].includes(cmd)){
  let r=s.rooms.find(v=>v.tenant?.ticket===key),a=r?.tenant
  if(!a)return false
  const bill=invoice(s,a)
  if(cmd==='extend'){
   if(s.service?.ticket===key||s.day>=a.day+a.nights||a.nights>=4||bill.sum+a.rate>a.budget)return false
   a.nights++
  }else if(cmd!=='checkout'){
   return bookMeal(s,r,cmd,q,bill.sum)
  }else{
   if(s.service?.ticket===key)return false
   if(s.day<a.day+a.nights)return false
   for(const [what,n] of bill.rows)money(s,n,a.name+' · '+what,a.ticket)
   p.receipts.push(bill);p.prospect=(house.indexOf(a.person)+1)%house.length;s.docket.guests[a.id].home='Hiên miễn phí';delete r.tenant
  }
 }else return false
 return true
}
export function coherent(s,natural){
 const p=s.property,d=s.docket
 if(!p||!d||!d.guests||!Array.isArray(d.archive)||!natural(p.ticket)||!natural(p.seq)||!Array.isArray(s.rooms)||s.rooms.length!==2||!Number.isFinite(s.minutes))return false
 if(![p.items,p.orders,p.store,p.receipts,p.deliveries].every(Array.isArray))return false
 const entries=[...p.items,...p.store]
 if(new Set(entries.map(o=>o.id)).size!==entries.length||!entries.every(o=>natural(o.id)&&o.id<=p.seq&&wares[o.sku]&&zones[o.zone]&&Number.isFinite(o.x)&&Number.isFinite(o.z)&&palettes[o.p]&&[0,1,2,3].includes(o.r)))return false
 if(!p.orders.every(o=>zones[o.zone]&&(wares[o.sku]||o.sku==='room')&&natural(o.due)))return false
 const open=s.rooms.filter(r=>r.tenant).map(r=>r.tenant)
 if(!open.every(a=>a.id===person(a.person)&&d.guests[a.id]&&a.nights>0&&natural(a.nights)&&a.nights<=100&&natural(a.rate)&&a.rate>=8&&Array.isArray(a.meals)&&invoice(s,a).sum<=a.budget))return false
 if(!validOrder(s,a=>invoice(s,a).sum))return false
 const tickets=[...p.orders,...p.receipts,...open,...p.deliveries].map(t=>t.ticket)
 if(new Set(tickets).size!==tickets.length||!tickets.every(t=>natural(t)&&t<=p.ticket))return false
 if(new Set(d.archive).size!==d.archive.length||!d.archive.every(id=>['reborn','sent'].includes(d.guests[id]?.status)))return false
 if(d.active&&!d.guests[d.active]||d.walking&&!['depart','transfer'].includes(d.task))return false
 if(d.task==='bowl'&&(!d.guests[d.active]?.consent||!d.guests[d.active]?.cooked))return false
 return Object.values(d.guests).every(g=>Number.isInteger(g.arrived)&&Array.isArray(g.seen)&&g.seen.length<=3&&ordered(g)&&
  (!g.record?.keys||g.story&&g.record.keys.length===3&&g.record.keys.every(k=>s.story[g.story]?.seen.includes(k))&&(!g.status||g.seen.length===3))&&
  (!g.drank||g.consent&&g.cooked&&['pass','reborn'].includes(g.status)))
}
export function invoice(s,a){
 const rows=Array.from({length:a.nights},(_,i)=>[['Đêm '+(a.day+i),a.rate],...a.meals.filter(v=>v[2]===a.day+i)]).flat()
 return {name:a.name,day:s.day,ticket:a.ticket,rows,sum:rows.reduce((n,row)=>n+row[1],0)}
}
