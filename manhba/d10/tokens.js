import {lunchSlip} from './staffMeal.js'
import {row,btn,gold,grid,safe} from './ui.js'
import {now,fmt} from './property.js'
const stops=['guide','seal']
const chimes=['Chuông đò','Chuông cống']
const hours=[480,780,1020]
const available=(s,t)=>hours.includes(t%1440)&&t>now(s)&&t<=now(s)+1440
export function keepsake(s,[k,n]){
 const gift=i=>s.gifts?.[i]&&s.story[i]?.end
 if(k==='point'&&gift(28)&&Array.isArray(n)&&['desk','guide','market'].includes(n[0])&&[0,1,2].includes(n[1])){
  const [key,t]=n
  if((s.pointer?.[key]??2)===t)return false
  s.pointer??={}
  if(t===2)delete s.pointer[key]
  else s.pointer[key]=t
 }else if(k==='cover'&&gift(2)&&n===(s.lidStep||0)&&n<3)s.lidStep=n+1
 else if(k==='ring'&&gift(3)&&[0,1].includes(n)&&!((s.bells||0)&(1<<n)))s.bells=(s.bells||0)|(1<<n)
 else if(k==='knot'&&gift(4)&&!s.lanternKnot)s.lanternKnot=true
 else if(k==='lining'&&gift(8)&&[0,1,2].includes(n)&&n!==s.lining)s.lining=n
 else if(k==='pair'&&gift(9)&&!s.carry&&!s.pot&&n===(s.supperStep||0)&&n<3)s.supperStep=(n+1)%3
 else if(k==='date'&&gift(13)&&available(s,n)&&s.appointment?.time!==n&&!s.appointment?.attended){
  s.appointment={time:n,agent:'Hà Thắm',at:'jobs',day:s.day,changed:(s.appointment?.changed||0)+Number(!!s.appointment)}
 }else if(k==='attend'&&gift(13)&&s.appointment&&!s.appointment.attended&&now(s)>=s.appointment.time&&now(s)<s.appointment.time+90){
  s.appointment.attended=s.day
 }else if(k==='follow'&&gift(20)&&!s.littleGuest)s.littleGuest=s.day
 else return false
 return true
}
export function tokens(api,k){
 const {modal,act,route,end,notify,sound}=api,s=api.state
 const change=(key,n)=>act('keepsake',[key,n])
 const back=()=>btn('close','Đóng',end)
 const here=()=>tokens(api,k)
 const action=(id,title,n)=>gold(id,title,()=>{if(change(id,n)){sound.tap();here()}})
 if(k==='well'&&s.gifts?.[2]){
  const n=s.lidStep||0
  modal('Dưỡng Mộng Gỗ','<small>Tần Nhài · '+n+' / 3</small><p>'+['Miệng giếng vườn rộng hơn tấm nắp cũ. Ướm lớp ngang lên vòng đá.','Còn một đường sáng ngay giữa. Đổi thớ tấm thứ hai để chặn khe.','Nắp đã khít. Khóa chốt đỏ rồi mới mở lại lối sát giếng.','Nêm chạm vạch đỏ. Lối ven giếng đã chắc, có thể đi thẳng qua chỗ lún.'][n]+'</p>'+
   lunchSlip(api)+row(n<3?action('cover',['Gác hai ván ngang','Xếp lớp dọc','Đóng nêm đỏ'][n],n):gold('crossWell','Qua lối vừa sửa',()=>route('wild')),back()),{layout:'clear',cam:'well'})
  return true
 }
 if(k==='guide'||k==='seal'){
  const i=stops.indexOf(k),marked=!!((s.bells||0)&(1<<i))
  if(!s.gifts?.[3]&&!(i&&s.gifts?.[4]))return false
  const ring=()=>{if(!marked)change('ring',i);sound.bell();here()}
  modal(i?'Đèn Chung':'Bến đò','<p>'+(i?'Đèn sáng bên lối ra vườn.':'Người chèo đò đang đợi tín hiệu lên thuyền.')+'</p>'+
   (s.gifts?.[3]?row(gold('ring',marked?'Nghe lại · '+chimes[i]:'Gióng chuông, ghi vị trí',ring),marked?'<b>'+(i?'≋　Mở cống':'⌁　Đò rời bến')+'</b>':''):'')+
   (i&&s.gifts?.[4]?s.lanternKnot?'<p>Ba sợi đỏ dẫn về những nhà có người chưa lên tiếng. Chỉ được tới cửa, không tự mở ký ức.</p>'+row(...['Cửa khăn','Cửa ấm','Cửa tro'].map((t,j)=>btn('door'+j,t,()=>door(j)))):action('knot','Buộc Nút Dây Đỏ',1):'')+back(),{layout:'clear',cam:i?'knot':'ferryBell'})
  return true
 }
 function door(i){
  const lines=['Dư Bằng nhấc khăn khỏi cửa sổ. «Khi bọn trẻ ngủ, ta muốn tự đến hiên một lần.»','Dư Từ lắc đầu. «Ta đang đợi nước sôi. Xin hẹn lần khác.»','Tro bếp vẫn rơi. Không có tiếng trả lời. Trợ lý đứng lại bên ngoài.']
  modal(['Cửa khăn','Cửa ấm','Cửa tro'][i],'<p>'+lines[i]+'</p>'+row(btn('backDoor','Về đèn',here),back()),{set:'model',frame:2,id:4,state:{door:i+1,shade:true,seen:i===0?['towel']:[]},layout:'clear evidence'})
 }
 if(k==='closet'){
  const fitting=()=>modal('Gấu áo hai mặt','<p>Nhung để lại hai lớp lụa. Lật mặt thêu để thử viền khác. Xoay người bằng hai mũi tên.</p>'+
   row(...['Gấu cũ','Mây lam','Quế vàng'].map((name,j)=>btn('lining'+j,name,()=>{if(change('lining',j))sound.tap();fitting()},(s.lining||0)===j?'selected':'')))+
   row(btn('turnLeft','↶',()=>{api.ui.mirrorYaw-=.79}),btn('turnRight','↷',()=>{api.ui.mirrorYaw+=.79}),gold('wear','Mặc bộ này',end)),{layout:'clear',cam:'fitting'})
  const closet=()=>row(...['Áo thường','Túi gấm','Túi rộng'].map((label,i)=>btn('coat'+i,label,()=>{s.cloak=i;s.rev++;api.store();end()},s.cloak===i?'selected':'')))
  modal('Tủ đồ',closet()+row(s.gifts?.[8]?btn('lining','Gấu áo hai mặt',()=>{api.ui.mirrorYaw=0;fitting()}):'',s.gifts?.[20]&&s.story[20].branch===2?btn('stoneBox','Hạt đậu đá',little):'',back()),{layout:'clear'})
  return true
 }
 function little(){
  if(!s.littleGuest)change('follow')
  const outside=s.story[20].branch===1
  modal(outside?'Khe cửa dưới lá':'Hộp ký ức', '<p>'+(outside?'Một chú thỏ nhỏ chui qua khe, ngửi hạt đậu và tự chạy trở ra. Đá vẫn chặn cửa cho lần tới.':'Trong hộc gỗ có hình một vết chân cạnh đôi guốc. Vết nhỏ nhất nằm sát mép gỗ. Không có gì bảo rằng đó là một người từng quen.')+'</p>'+back(),{layout:'clear',cam:outside?'smallGuest':'littleBox'})
 }
 if(k==='bean'&&s.gifts?.[20]){little();return true}
 if(k==='pair'&&s.gifts?.[9]){
  const n=s.supperStep||0
  modal('Bát Đĩa Hai Chỗ','<p>'+['Khay ở hiên còn trống. Dọn một chỗ cho người thích canh ngọt.','Tùng nhớ tiếng Bân gõ nhịp lên vành đĩa. Để đĩa hạt dưa ở chỗ đối diện.','Hai phần mời của Nhàn và Tùng đặt chung bàn. Mỗi người có thể ngồi ở bên mình thích.'][n]+'</p>'+
   row(s.carry||s.pot?'<small>Hãy cất bát ở bếp trước.</small>':action('pair',['Đặt canh ngọt','Bày đĩa hạt dưa','Dọn khay'][n],n),back()),{layout:'clear',cam:'supper'})
  return true
 }
 if(k==='schedule'&&s.gifts?.[13]){
  const a=s.appointment,clock=now(s),due=a&&clock>=a.time&&clock<a.time+90
  const options=hours.map(t=>t+(s.day-1)*1440+(t<=s.minutes?1440:0))
  const propose=n=>{
   const send=()=>{if(change('date',n)){sound.tap();here()}}
   modal('Hà Thắm · Người đưa thư','<p>«Tại hạ sẽ gặp trợ lý ở Bảng việc vào '+fmt(n)+'. Đợi được một giờ rưỡi, quá giờ đành đi giao thư.»</p>'+row(gold('confirmDate','Ghi lời xác nhận',send),btn('laterDate','Xem giờ khác',here)),{layout:'laws'})
  }
  const status=!a?'Chọn một giờ Hà Thắm có thể ghé.':a.attended?'Đã gặp ở Bảng việc ngày '+a.attended+'. Thư đã đến tay.':fmt(a.time)+' · Bảng việc · Hà Thắm đã nhận lời'+(due?' · Đang đợi':clock>a.time?' · Đã lỡ, có thể hẹn lại':'')
  modal('Thước Hẹn','<small>'+fmt(clock)+'</small><p>'+status+'</p>'+(!a?.attended?row(...options.map((t,i)=>btn('timeSlot'+i,fmt(t),()=>propose(t),'',a?.time===t))):'')+row(due&&!a.attended?gold('meet','Đến Bảng việc',()=>route('jobs')):'',back()),{layout:'laws'})
  return true
 }
 if(k==='meet'&&change('attend')){
  api.talk('jobs','Hà Thắm','Lần đầu tôi tới đúng lúc cả người nhận và người gửi đều có mặt. Này, thư của Minh. “Cha ơi, tuần này con để trống chiều thứ năm.”',[])
  return true
 }
 return false
}
export const whenDue=s=>s.appointment&&!s.appointment.attended&&now(s)>=s.appointment.time&&now(s)<s.appointment.time+90

