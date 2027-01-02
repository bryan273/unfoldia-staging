import {lunchValid,orderedTeam,nextLunch,lunchAction} from './team.js'
import {keepsake} from './tokens.js'
import {coherent,blank,deliver,propertyAction,kind} from './property.js'
import {person,nextVisitor,guests,profile,bodyFor,checkInBook} from './arrival.js'
import {freshDocket,duty,admit} from './souls.js'
// Independent world, visit, wallet and file states. Day changes only at the bed.
import {extras,rooms as venue} from './estate.js'
export const prefix='TSQ-24-12/d2/'
export const recipes=[
 ['Canh Liên Tâm Vong Xuyên','Liên Tâm Âm Giới',1,1,5],['Canh Khương Hồn Huyết','Rễ Khương Hồn',1,3,6],['Trà Nấm Dạ Quang','Nấm Dạ Quang',1,2,5],['Canh Thảo Dẫn Mộng','Lá Dẫn Mộng',1,2,6]
]
export const faces=['Áo mai đỏ','Dược Viên','Thư Các','Bến Vong Xuyên']
export const regulars=[
 ['Thôi Hành','Người chèo đò','C',0x273750,1,'Gió bến lùa suốt chuyến đò. Cho lão xin một bát thật ấm.','Ấm tận mấy đầu ngón tay rồi!'],
 ['Tô Đào','Bà bán hoa','E',0x883b4e,0,'Liên Tâm vừa hé nhụy sáng nay. Ở quán hôm nay có sắc Canh Liên Tâm chăng?','Thơm như đầm tháng sáu.'],
 ['Hạ Khang','Thợ gốm','C',0x814731,2,'Tôi gửi cái bát ở lò rồi. Cho xin mượn một chiếc.','Tôi trả bát đây. Men đẹp lắm.'],
 ['Yến Chi','Người coi vườn','E',0x27654f,0,'Nhổ cỏ hết một buổi, giờ mới thấy đói.','Tôi mang hạt về gieo được rồi.'],
 ['Chu Vũ','Người gác cổng','C',0x593333,1,'Còn kịp ăn một bát trước lúc thay ca chứ?','Vừa kịp giờ. Đa tạ.'],
 ['Kha Lam','Thợ nhuộm','A',0x294762,2,'Tay còn vương sắc chàm. Xin cho ngồi cạnh khung cửa sổ.','Ngày mai ta sẽ mang tấm lụa mới qua.'],
 ['An Du','Khách lữ hành','E',0x713f4a,1,'Đường qua đèo xa diệu vợi. Xin cho ngồi nghỉ một khắc.','Lại đi được rồi.'],
 ['Từ Hạ','Người xếp sách','A',0x505357,0,'Xin món thanh thôi. Tôi còn cần tỉnh để đọc.','Tôi để tiền dưới chén, kẻo gió thổi.'],
 ['Giang Châu','Người vá giày','A',0x825239,1,'A Mặc dẫn tôi qua bậc cửa. Tôi mang đôi giày đến vá đây.','Từ nay tôi nhớ đường rồi. Gót giày đã được nẹp lại.']
].concat(guests)
// Only the public name changes. The existing guest ID, ticket and dates remain stable.
export function address(s,i){return s.docket.guests[person(+i)]?.call||regulars[i][0]}
export function preference(i){
 const [name,job]=regulars[i]
 return ['Khách chèo đò','Cô bán hoa','Bác thợ gốm','Cô giữ vườn','Chú gác cổng','Chị thợ nhuộm','Khách qua đèo','Người giữ sách','Chị vá giày'][i]||job[0].toUpperCase()+job.slice(1)+' · '+name.split(' ').pop()
}
// A return only counts after payment. A departing guest, an unfilled ticket
// and an unsettled visit carried into tomorrow do not create another memory.
const memories=[
 ['Chiếc đò đã buộc dây. Hôm nay tôi có thể ngồi tới khi canh nguội.', 'Tôi vừa dạy cậu học việc buộc nút dây. Cậu ấy đang trông đò giúp tôi.'],
 ['Mấy hạt sen rơi hôm nọ đã lên hai lá mầm rồi.', 'Hôm nay có người mua hoa về tặng chính mình. Tôi cũng dành lại một bông.'],
 ['Tôi đã thử tráng men màu trời như cái bát ở đây.', 'Mẻ bát mới hơi lệch miệng. Tôi giữ lại chiếc lệch nhất để trồng cây.'],
 ['Ở vườn vừa nở một bông trái mùa. Ta để nó mọc tiếp.', 'Ta chừa hẳn một khoảnh cỏ cho đom đóm về tụ. Đêm nay nhớ ghé xem.'],
 ['Tôi tan ca rồi. Lần này không phải nghe ngóng tiếng chuông nữa.', 'Đêm qua có con mèo xin qua cổng. Tôi đành cúi xuống hỏi tên.'],
 ['Tấm lụa đã khô, màu nhạt hơn tôi tưởng. Giống hệt sương bên bến.', 'Tôi thử nhuộm một dải vải bằng vỏ hành. Vàng như ánh đèn trong quán.'],
 ['Tôi nhận ra mái quán từ bên kia cầu. Đường về ngắn đi một chút.', 'Lần trước tôi ngồi viết thư ở đây. Hôm nay tôi đến đọc thư hồi âm.'],
 ['Tôi tìm thấy một cánh hoa giữa hai trang sách. Có người đã đánh dấu mùa xuân.', 'Hôm nay ta đọc trọn cuốn cuối trên giá. Mai sẽ đổi chỗ vài quyển.'],
 ['Đôi giày A Mặc tha tới đã có người nhận. Họ nghe tiếng móng chân là nhận ra ngay.', 'Tôi để một tấm thảm dưới hiên cho A Mặc nằm chờ khách.']
]
export function welcome(s,v){
 const [, , , , ,first]=regulars[v.guest],m=s.familiar?.[v.guest]
 if(!m)return v.guest===1&&v.dish!==0?'Tôi vừa mang lẵng hoa cuối cùng qua cầu.':first
 const line=(memories[v.guest]||['Ta vẫn nhớ chỗ ngồi này, hôm nay trời lại đổ mưa.','Thật an lòng khi lại gặp người quen nơi quán cũ.'])[(m.count-1)%2]
 return (m.day===s.day?'Tôi lại ghé đây. ':'')+line
}
export const points={...extras,
 well:[-7.11,1.73,'Giếng vườn'],pair:[-1.48,2.369,'Bàn nghỉ'],
 workshop:[11.58,.689,'Xưởng mộc'],plum:[-7.57,-6,'Phòng Mai'],pine:[-7.57,-10.69,'Phòng Tùng'],
 review:[2.22,-1.86,'Bàn xét'],rest:[-3.31,2.74,'Hiên đợi'],bridge:[-3.59,5.1,'Cầu luân hồi'],gate:[3.3,5.1,'Lối Vô Thường'],
 archive:[-.524,-10.225,'Kho Sổ'],privateDoor:[6.44,-7,'Cửa riêng'],
 workbench:[2.164,-7.224,'Bàn mộc'],
 forest:[-11.48,3.02,'Đường vòng của Hòa'],bean:[-6.808,2.821,'Hạt đậu đá'],
 water:[0,12.8,'Bóng nước'],guide:[1.14,9.45,'Người chèo đò'],mentor:[-.94,2.38,'Mạnh Bà'],
 tray:[0,-4.2,'Khay hai bát'],pot:[-3.7,-4.2,'Bếp canh'],mail:[3.7,-4.2,'Thư hẹn'],
 table0:[-3.35,.05,'Bàn mai'],table1:[3.35,.05,'Bàn trúc'],
 seal:[-5.45,2.4,'Đèn vườn'],plot0:[-8,-.55,'Luống Liên Tâm'],plot1:[-10.8,-.55,'Luống trúc'],wild:[-8.7,3.4,'Hái ven bờ'],
 market:[8.15,-1.65,'Dược Các'],jade:[11.35,-1.65,'Quầy pháp khí'],jobs:[8.55,3.4,'Bảng việc'],
 bed:[1.2,-9.3,'Giường ngủ'],closet:[-2,-9.4,'Tủ đồ'],desk:[4.3,3,'Quầy đón khách']
}
export const training=['water','guide','mentor','pot','tray','tray','tray','tray','tray','pot','pot','tray','seal']
export const lessons=['Chạm bóng nước ở bến','Hỏi người chèo đò','Theo đèn đến gặp Mạnh Bà','Nhận bát ấm từ Mạnh Bà','Chào Hứa Túc','Xoay khay, tìm dấu đũa','Xin phép mở ký ức','Soi hai phía bờ đê','Hỏi về chiếc ghế trống','Xem Mạnh Bà khuấy mẫu','Tự nấu Canh Liên Tâm Vong Xuyên','Mang bát đến Hứa Túc','Thắp đèn để mở vườn']
export const cap=s=>s.extraTable?2:1
export const placeName=p=>p.x< -6&&p.z< -3.46?'Dãy phòng nghỉ':p.z>5&&p.x< -2?'Cầu luân hồi':p.z>5&&p.x>2?'Lối Vô Thường':p.z>5?'Bến Vong Xuyên':p.x>6?'Chợ Linh Giới':p.x< -6?'Vườn thuốc':p.z< -6?'Phòng trợ lý':p.z>3?'Sân đèn':p.z< -2&&p.x< -2?'Bếp canh':'Tam Sinh Quán'
export const mature=(s,i)=>{let b=s.beds[i];return b?.wet!=null&&(s.day>b.day||s.clock-b.wet>=18)}
export function learnRecipe(s,idx){
 if(!s||!recipes[idx])return false
 s.recipesLearned??=[]
 if(s.recipesLearned.includes(idx))return false
 s.recipesLearned.push(idx)
 s.recipesLearned.sort((a,b)=>a-b)
 s.rev++
 return true
}
export function normalize(s){
 if(!s)return null
 if(s.recipesLearned===undefined)s.recipesLearned=s.lesson>=11?[0]:[]
 if(s.tourDone===undefined)s.tourDone=s.lesson>=3
 return s
}
export function fresh(avatar){
 return {...blank(),version:1,docket:freshDocket(),name:'',assistant:false,naming:null,nameDraft:'',avatar,cloak:0,rev:0,lesson:0,day:1,clock:0,minutes:420,
 pos:{x:0,z:13.65,a:Math.PI,yaw:0},door:false,coin:6,lotus:0,stone:0,lamp:false,lens:false,
 seeds:[0,0,0,0],bag:[1,0,0,0],beds:[null,null],stock:[5,5,5,5],sales:[0,0,0,0],extraTable:false,extraBed:false,job:0,
 visitors:[],queue:[],serial:0,turn:0,till:[],served:0,paid:0,spent:0,days:[],pot:null,carry:null,story:{},chosen:null,clues:[],tutorialEnd:null,recipesLearned:[],tourDone:false}
}
export const available=(s,i)=>i<3||!!s.story[15]?.end&&s.story[15].closedDay<s.day
export function save(s,slot='auto'){
 try{
  const json=JSON.stringify(s)
  if(!valid(s))throw Error('Dữ liệu không hợp lệ')
  if(slot==='auto'){
   let prev=read(slot)
   if(prev&&prev.rev!==s.rev)localStorage.setItem(prefix+'prev',JSON.stringify(prev))
  }
  localStorage.setItem(prefix+slot,json)
  if(s.lesson===13&&s.tutorialEnd&&!knowsInn()){
   try{localStorage.setItem(prefix+'lesson','done')}catch{}
  }
  return true
 }catch{return false}
}
// A completed lesson unlocks a shorter route for later playthroughs on this origin.
export function knowsInn(){
 try{return localStorage.getItem(prefix+'lesson')==='done'}catch{return false}
}
export function read(slot='auto'){
 try{let s=JSON.parse(localStorage.getItem(prefix+slot));return valid(s)?normalize(s):null}catch{return null}
}
function valid(s){
 let natural=v=>Number.isSafeInteger(v)&&v>=0
 if(!s||s.version!==1||!faces[s.avatar]||typeof s.name!=='string'||!s.story||!s.pos||
 ![s.pos.x,s.pos.z,s.pos.yaw,s.pos.a,s.clock].every(Number.isFinite)||s.day<1||s.lesson>13||
 ![s.day,s.rev,s.coin,s.lotus,s.stone,s.serial,s.lesson,s.served].every(natural))return false
 if(s.zoneId!==undefined&&(!Object.hasOwn(venue,s.zoneId)||!s.seen||typeof s.seen!=='object'||s.roomId!==(['pine','plum'].includes(s.zoneId)?s.zoneId:null)))return false
 if(s.pantry&&(!Array.isArray(s.pantry)||s.pantry.length!==4||!s.pantry.every(natural)||s.pantry.reduce((a,b)=>a+b,0)>16))return false
 if(s.recipesLearned!==undefined&&(!Array.isArray(s.recipesLearned)||new Set(s.recipesLearned).size!==s.recipesLearned.length||!s.recipesLearned.every(i=>natural(i)&&recipes[i])))return false
 if(s.tourDone!==undefined&&typeof s.tourDone!=='boolean')return false
 if(!coherent(s,natural)||!lunchValid(s))return false
 if(typeof s.nameDraft!=='string'||s.nameDraft.length>24||s.name.length>24||s.assistant!==(s.lesson>=3||!!s.naming))return false
 if(s.naming&&(s.naming!==(s.lesson===2&&['normal','quick'].includes(s.naming)?s.naming:null)||s.name))return false
 if(!s.naming&&s.nameDraft||!!s.name!==(s.lesson>=3))return false
 if(![s.seeds,s.bag,s.stock,s.sales].every(a=>Array.isArray(a)&&a.length===4&&a.every(natural)))return false
 if(s.familiar!=null&&(!s.familiar||typeof s.familiar!=='object'||Array.isArray(s.familiar)||
  !Object.entries(s.familiar).every(([i,m])=>/^[0-9]{1,3}$/.test(i)&&regulars[+i]&&m&&natural(m.count)&&m.count>0&&natural(m.day)&&m.day>=1&&m.day<=s.day&&natural(m.dish)&&recipes[m.dish])))return false
 const all=[...s.visitors,...s.queue]
 return all.every(v=>regulars[v.guest]&&recipes[v.dish]&&v.id<=s.serial)&&new Set(all.map(v=>v.guest)).size===all.length&&new Set(all.map(v=>v.id)).size===all.length&&new Set(s.visitors.map(v=>v.seat)).size===s.visitors.length&&s.visitors.length<=cap(s)&&s.queue.length<=1&&s.beds.length===2&&Array.isArray(s.till)
}
function money(s,n,source,id=0){
 if(n+s.coin<0)throw Error('Thiếu tiền')
 s.coin+=n;s.paid+=Math.max(n,0);s.spent+=Math.max(0,-n)
 s.till.push({day:s.day,source,id,n,after:s.coin});s.till=s.till.slice(-80)
}
export function seats(s){
 if(s.lesson!==13)return
 const choice=s.property.items.some(a=>a.keepsake===29&&a.zone==='hall')
 const guided=s.property.items.some(a=>a.keepsake===27&&a.zone==='quay')
 const order=Array.from({length:cap(s)},(_,i)=>i)
 if(choice&&order.length>1&&!s.visitors.length){
  if(!s.queue.length&&s.door)arrive(s)
  if(s.queue.length&&s.queue[0].id%2)order.reverse()
 }
 for(let i of order){
  if(s.visitors.some(v=>v.seat===i))continue
  if(!s.queue.length&&s.door)arrive(s)
  if(s.queue.length)s.visitors.push({...s.queue.shift(),seat:i,state:'arrival',since:s.clock,freeSeat:choice&&cap(s)>1&&!s.visitors.length,fromQuay:guided,short:s.story[28]?.branch===1})
 }
 if(!s.queue.length&&s.door)arrive(s)
}
function arrive(s){
 let dog=s.story[18],guided=!s.docket.guests.story18?.finished&&s.docket.active!=='story18'&&dog?.end&&s.day>dog.closedDay&&!dog.visit
 const guest=nextVisitor(s,guided)
 if(guest==null)return
 const style=bodyFor(s,guest)
 if(guided&&guest===8){dog.visit=s.serial+1;s.dogSeen=true}
 checkInBook(s,guest,regulars[guest][0]).style=style
 let dish=regulars[guest][4]
 const last=s.familiar?.[guest]
 if(last)dish=(last.dish+1+(guest%2))%3
 if(s.serial%4===3&&available(s,3)&&last?.dish!==3)dish=3
 if(profile(guest)?.[4]===5&&recipes[dish][4]>5)dish=last?.dish===0?2:0
 s.queue.push({id:++s.serial,guest,style,dish,day:s.day,state:'queue',since:s.clock})
}
export const bySeat=(s,seat)=>s.visitors.find(v=>v.seat===seat)
export const dishFor=(s,id)=>typeof id==='string'&&orderedTeam(s)?.id===id?nextLunch(s).dish:id===0&&s.lesson===10?0:s.visitors.find(v=>v.id===id&&v.state==='ordered')?.dish
export function tick(s,dt){
 s.clock+=dt
 if(s.lesson===13)s.minutes=Math.min(1439,s.minutes+dt*.85)
 let changed=deliver(s)
 for(let v of s.visitors.slice()){
  let d=s.clock-v.since
  const advance=state=>{v.state=state;v.since=s.clock;changed=true}
  if(v.state==='arrival'&&d>=(v.fromQuay?6.87:v.short?2.92:3.95))advance('welcome')
  if(v.state==='welcome'&&s.helper&&s.zoneId!=='hall'&&s.zoneId!=='dining'&&s.story[30]?.end&&s.clock-v.since>1.21){
   v.clerk='Mẫn Tín';s.latestTicket=v.id;advance('ordered')
  }
  if(v.state==='eating'&&d>=3.6)advance('payment')
  if(v.state==='leaving'&&d>=3.95){s.visitors.splice(s.visitors.indexOf(v),1);seats(s);changed=true}
 }
 if(changed)s.rev++
 return changed
}
export function transact(s,command,value,rev=s.rev){
 if(s.service&&(command==='sleep'||command==='start'||command==='duty'))return false
 if(s.rev!==rev||s.naming&&command!=='ink')return false
 let v=s.visitors.find(v=>v.id===value),k=s.pot,ok=false
 switch(command){
 case 'mist':if(s.lesson===7&&s.mirrorConsent&&!s.pot&&!s.carry){
  const a=s.recall
  if(value==='begin'&&!a){s.recall={step:0};ok=true}
  else if(a&&!a.ready&&value===['base','low','tear','slow','mist'][a.step]){
   if(++a.step===5){a.ready=true;s.recallBrews=(s.recallBrews||0)+1}
   ok=true
  }
 }break
 case 'keepsake':if(s.lesson===13)ok=keepsake(s,value);break
 case 'address':{
  let g=s.docket.guests[value]
  if(s.gifts?.[12]&&g?.profile!=null&&!g.call&&!g.finished&&person(g.profile)===value){
   g.call=preference(g.profile);g.namedDay=s.day;ok=true
  }
 }break
 case 'house':if(s.lesson===13)ok=propertyAction(s,value,money);break
 case 'duty':ok=duty(s,...value);break
 case 'hire':if(!s.assistant&&(s.lesson===2&&value==='normal'||s.lesson===2&&value==='quick'&&knowsInn()&&s.bag[0]===1&&!s.pot&&!s.carry)){
  s.assistant=true;s.naming=value;ok=true
 }break
 case 'ink':{
  const title=s.nameDraft.trim().normalize('NFC')
  if(!s.assistant||!s.naming||title.length>24||!/[\p{L}\p{N}]/u.test(title))break
  if(s.naming==='quick'){
   s.bag[0]--;s.lesson=13;s.quick=true;s.docket.tag=true;s.docket.keys=true;admit(s,'tray','Hứa Túc');s.lamp=true;s.door=true;s.tourDone=true;learnRecipe(s,0);seats(s)
  }else {s.lesson=3;s.docket.intro=true;s.docket.task='tag'}
  s.name=title;s.nameDraft='';s.naming=null;ok=true
 }break
 case 'next':if(s.lesson<10&&!s.docket.task&&!(s.lesson===7&&s.recall&&!s.recall.ready)||s.lesson===12&&s.lotus>0){
  if(s.lesson===6)s.mirrorConsent=true
  if(s.lesson===9)learnRecipe(s,0)
  if(s.lesson===12){s.lamp=true;s.lotus--;s.door=true}
  s.lesson++;seats(s);ok=true
 }break
 case 'doors':if(s.lesson===13){s.door=!s.door;seats(s);ok=true}break
 case 'order':if(v?.state==='welcome'){v.state='ordered';ok=true}break
 case 'start':{
  if(s.docket.task||s.service)break
  const dish=dishFor(s,value)
  if(!s.carry&&!k&&dish!=null){s.pot={id:value,dish,ingredient:false,turns:0,heat:kind(s,'kitchen','stove')?1:0};learnRecipe(s,dish);ok=true}
 }break
 case 'add':if(k&&!k.ingredient&&value===k.dish&&s.bag[value]){s.bag[value]--;k.ingredient=true;ok=true}break
 case 'stir':if(k?.ingredient&&k.turns<5){k.turns++;ok=true}break
 case 'water':if(k?.ingredient){k.turns=0;k.heat=0;ok=true}break
 case 'heat':if(k?.ingredient&&[1,2,3].includes(value)){k.heat=value;ok=true}break
 case 'cancel':if(k){if(k.ingredient)s.bag[k.dish]++;s.pot=null;ok=true}break
 case 'lift':if(k?.ingredient&&k.turns>=recipes[k.dish][2]&&recipes[k.dish][3]===k.heat&&dishFor(s,k.id)===k.dish){
  s.carry={id:k.id,dish:k.dish};learnRecipe(s,k.dish);s.pot=null;if(!k.id)s.lesson=11;ok=true
 }break
 case 'serve':if(v?.state==='ordered'&&s.carry?.id===value&&s.carry.dish===v.dish){
  s.carry=null;v.state='eating';v.since=s.clock;ok=true
 }break
 case 'teach':if(s.carry?.id===0&&s.lesson===11&&[1,2].includes(value)){
  s.carry=null;s.tutorialEnd=value;s.lotus++;s.lesson=12;learnRecipe(s,0);ok=true
 }break
 case 'pay':if(v?.state==='payment'){
  money(s,recipes[v.dish][4],address(s,v.guest),v.id)
  s.familiar??={}
  s.familiar[v.guest]={day:s.day,count:(s.familiar[v.guest]?.count||0)+1,dish:v.dish}
  v.state='leaving';v.since=s.clock;s.served++;s.minutes=Math.min(1439,s.minutes+35);ok=true
 }break
 case 'trade':{
  const [i,n,type]=value
  if(!Number.isInteger(i)||!available(s,i)||!Number.isInteger(n)||n<1||n>9)break
  if(type==='sell'&&s.bag[i]>=n&&s.sales[i]+n<=6){s.bag[i]-=n;s.sales[i]+=n;money(s,n*2,'Bán '+recipes[i][1]);ok=true}
  if(['buy','seed'].includes(type)&&s.stock[i]>=n){
   let price=n*(type==='seed'?2:3)
   if(price<=s.coin){s.stock[i]-=n;s[type==='seed'?'seeds':'bag'][i]+=n;money(s,-price,recipes[i][1]);ok=true}
  }
 }break
 case 'sow':{
  const [i,seed]=value
  if(s.lamp&&(!i||s.extraBed)&&!s.beds[i]&&s.seeds[seed]>0){
   s.seeds[seed]--;s.beds[i]={seed,day:s.day,wet:null};ok=true
  }
 }break
 case 'wet':if(s.beds[value]?.wet===null){s.beds[value].wet=s.clock;ok=true}break
 case 'reap':if(mature(s,value)){s.bag[s.beds[value].seed]+=kind(s,'garden','garden')?4:3;s.beds[value]=null;ok=true}break
 case 'gather':if(s.lamp&&available(s,value)&&s.bag[value]<2){s.bag[value]++;ok=true}break
 case 'helper':if(s.story[30]?.end){s.helper=!s.helper;ok=true}break
 case 'workshop':{
  const f=s.story[26]
  if(f?.end&&f.workDay!==s.day&&value===(f.wood||0)){
   f.wood=value+1;ok=true
   if(f.wood===3){f.wood=0;f.workDay=s.day;money(s,3,'Chim gỗ nhỏ')}
  }
 }break
 case 'herbs':{
  let f=s.story[17]
  if(f?.end&&f.picked!==s.day){s.bag[1]+=2;f.picked=s.day;ok=true}
 }break
 case 'kite':{
  const f=s.story[14]
  if(f?.end&&!f.kiteMade&&value===(f.built||0)){f.built=value+1;ok=true
   if(value===2){f.kiteMade=true;money(s,4,'Làm diều ở sân')}
  }
 }break
 case 'wood':{
  const f=s.story[2]
  if(f?.branch===2&&s.day>f.closedDay&&!f.delivered&&s.bag[1]>=2){
   f.delivered=true;s.bag[1]-=2;money(s,7,'Thợ mộc · Hai phần Khương Hồn');ok=true
  }
 }break
 case 'lunch':if(Array.isArray(value))ok=lunchAction(s,value[0],value[1],money);break
 case 'job':if(!s.job){s.job=1;ok=true}
 else if(s.job===1&&s.bag[0]>=2){s.bag[0]-=2;s.job=2;s.extraBed=true;money(s,5,'Giao Liên Tâm');ok=true}break
 case 'table':if(!s.extraTable&&s.coin>=9){money(s,-9,'Bàn trúc');s.extraTable=true;seats(s);ok=true}break
 case 'stone':if(!s.stone&&!s.lens){s.stone++;ok=true}break
 case 'socket':if(!s.lens&&s.stone){s.lens=true;s.stone--;ok=true}break
 case 'sleep':if(s.lesson===13&&!s.carry&&!s.pot&&!['bowl','brew','depart','transfer'].includes(s.docket.task)){
  s.days.push({day:s.day,in:s.paid,out:s.spent,count:s.served});s.days=s.days.slice(-30)
  s.day++;s.minutes=420;s.paid=s.spent=s.served=0;s.stock.fill(5);s.sales.fill(0)
  s.door=false;s.queue=[];s.visitors=s.visitors.filter(v=>['ordered','payment','eating'].includes(v.state))
  ok=true
 }break
 default:break
 }
 if(ok){deliver(s);s.rev++}
 return ok
}
