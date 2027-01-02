import {visitors} from './visitors.js'
import {admit,sealed} from './souls.js'
export const profile=i=>visitors[i-9]
export const person=i=>i<9?'local'+i:'VISITOR-'+String(i-8).padStart(4,'0')
export const guests=visitors.map(([name,job,hour,need,budget,shape,color,prop],i)=>{
 const sentence=({
  'người giữ bến':'Chuyến vừa rồi đông, giờ mới đến lượt tôi nghỉ.',
  'người chở trà':'Trà phơi kịp trước mưa rồi, may quá.',
  'thợ sửa mái':'Trên mái ngói gió lạnh lắm, tôi ghé nhờ bếp.',
  'thợ gốm':'Men lam trong quán làm tôi nhớ lò cũ quá.',
  'người chở thư':'Thư cuối cùng đã tới tay người nhận.',
  'người bán hoa':'Hôm nay tôi để dành một cành cho mình.',
  'người vá giày':'Đôi hài này còn đi được qua mấy mùa đấy.',
  'người giao hạt':'Phiền cất túi hạt lên kệ cao giúp lão.',
  'học viên pháp khí':'Tôi mới luyện xong ấn gỗ, tay còn mỏi rã rời.',
  'khách bộ hành':'Đi qua ba dặm sương, thấy ánh đèn quán là mừng rồi.',
  'người chăm vườn':'Hôm nay hoa trong vườn nở sớm hơn mọi hôm.',
  'người dẫn đường':'Đường bờ sông tối nay sương xuống dày lắm.',
  'thợ nhuộm':'Mẻ chàm mới vừa ngấm màu, tay tôi vẫn còn xanh.',
  'người sắp chữ':'Mỗi con chữ đặt ngược trên khay cũng phải ngay ngắn.',
  'người trồng đèn':'Tôi vừa châm lại dầu cho mấy ngọn đèn đầu cầu.',
  'người chèo đò':'Nước sông đêm nay êm, chỉ hơi lạnh bàn tay.',
  'thợ giấy':'Giấy mới phơi xong, còn thơm mùi vỏ dó.',
  'thợ đan chiếu':'Nan cói đều tay thì nằm mới êm lưng.',
  'người coi kho':'Tôi mới khóa xong kho sổ bên cạnh đình.',
  'thợ gỗ':'Bào xong một thanh mộng, ngồi nghỉ uống bát nước ấm.'
 })[job]||['Mưa vừa tạnh, tôi ghé nghỉ chân.','Tôi ngồi gần cửa được chứ?','Đằng ấy lạnh quá, tôi xin ngồi đây một lát.','Đường từ bến dài ghê, nghe mùi thơm là biết sắp tới.'][prop%4]
 return [name,job,'E',color,budget===5?0:shape%3,sentence,['Cảm ơn đã để tôi thong thả.','Tôi lại thấy ấm rồi.','Lần sau tôi sẽ ghé nữa.','Chén ấm thế này, đi tiếp cũng đỡ ngại gió sương.'][prop%4]]
})
const times=['sáng','trưa','chiều','tối']
export function hourOf(s){return times[s.minutes<660?0:s.minutes<840?1:s.minutes<1080?2:3]}
export function freeVisitor(s,i){
 const id=person(i),g=s.docket.guests[id]
 return !s.visitors.concat(s.queue).some(v=>v.guest===i||i<9&&v.style===i)&&!sealed(g)&&id!==s.docket.active&&!s.rooms?.some(o=>o.tenant?.id===id)
}
function pool(test){return visitors.flatMap((v,i)=>test(...v)?[i+9]:[])}
const soup=pool((n,j,h,need,b)=>need.includes('canh')&&b>=5)
export const house=pool((n,j,h,need,b)=>!need.includes('canh')||b<5)
export function nextVisitor(s,guided){
 const turn=s.turn++,known=s.dogSeen?9:8
 const existing=Array.from({length:known},(_,i)=>(turn+i+s.day-1)%known)
 let id=guided&&freeVisitor(s,8)?8:turn<8||turn%4===0?existing.find(i=>freeVisitor(s,i)):null
 if(id==null){
  const hour=hourOf(s)
  s.byHour??={}
  const start=s.byHour[hour]||0
  for(let k=0;k<soup.length;k++){
   let n=(start+k)%soup.length,i=soup[n]
   if(profile(i)[2]!==hour||!freeVisitor(s,i))continue
   id=i;s.byHour[hour]=(n+1)%soup.length;break
  }
  id??=existing.find(i=>freeVisitor(s,i))??soup.find(i=>freeVisitor(s,i))
 }
 return id
}
export function checkInBook(s,i,name){
 let g=admit(s,person(i),name)
 g.profile=i
 return g
}
export function bodyFor(s,i){
 if(i<9)return i
 let [,,,,,shape]=profile(i),id=shape%8
 let occupied=s.visitors.concat(s.queue).map(x=>x.style??x.guest)
 while(occupied.includes(id))id=(id+1)%8
 return id
}
export function tintVisitor(m,v){
 let entry=profile(v.guest),style=m.sk.material.userData.garment
 if(!style||!m.role||!/^r[0-6]$/.test(m.role)||!m.sk.material.customProgramCacheKey().includes('craft-original'))return
 if(entry){
  style.tint.value.setHSL((entry[6]*.618)%1,.35+entry[7]%4*.07,.175+entry[5]%5*.032)
  style.hairColor.value.setHSL(.04+entry[7]*.057,.2,.055+entry[6]%5*.014)
  style.strength.value=.48
 }else style.strength.value=0
}
