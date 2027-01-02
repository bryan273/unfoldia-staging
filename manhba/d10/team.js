// Tần Nhài's team stays in the village. The inn serves their courier.
// These meals pay the inn and never change a soul's record or day of arrival.
export const forTeam=s=>!!(s.lesson===13&&s.gifts?.[2]&&s.story[2]?.end&&s.story[2].branch===2&&s.day>s.story[2].closedDay)
export function nextLunch(s){
 const n=s.lunch?.count||0
 const offers=[
  [1,7,'Bên giếng cũ','Chúng tôi đã đo lại ba miệng giếng. Trời lạnh quá, cầm cây thước mà đầu ngón cứ run. Cho xin bát Khương Hồn Huyết nóng.','Tần Nhài gửi lại số đo. Hai nắp vừa khít. Còn một giếng, gờ đá đã mẻ.'],
  [2,6,'Gờ đá','Tôi giữ đầu dây cho bác đẽo đá từ sớm. Có chén trà Nấm Dạ Quang nào cho người vừa hết ca không?','Gờ đá đã thay. Có tiếng trẻ con hỏi, lúc nào mới được tới vẽ? Nhài bảo, chờ người lớn thử nắp đã.'],
  [0,6,'Dấu sơn','Cái nêm ấy phải chèn sao cho bàn tay nhỏ cũng không tự nhấc được. Mời tôi bát Liên Tâm Vong Xuyên rồi tôi về đóng nốt.','Đứa nhỏ đã khỏe, tự chọn vẽ một cánh sen bên dấu kiểm. Tần Nhài gửi cho giếng vườn một tấm thẻ giống hệt.'],
  [2,6,'Sau cơn mưa','Mưa suốt từ đêm. Tôi theo đội rà lại những chỗ nước tràn bờ. Cho xin chén trà Nấm Dạ Quang ấm nóng.','Đã thay chốt ngấm nước. Vạch sơn còn nguyên.'],
  [1,7,'Đường núi','Vừa từ giếng trên dốc về. Ấm tay một chút cho dễ cầm bút, cho xin bát Khương Hồn Huyết.','Ba chốt còn bền. Đội để lại thêm một nêm dự phòng.'],
  [0,6,'Qua xóm nhỏ','Bên giếng làng vừa dựng ghế nghỉ. Cho xin bát Liên Tâm Vong Xuyên, tôi mang lời cảm ơn về cho cô thợ.','Ai cũng biết nhìn vạch sơn trước khi múc nước. Hôm nay chẳng có gì phải sửa.']
 ]
 const [dish,price,place,ask,reply]=offers[n<3?n:3+(n-3)%3]
 return {id:'tho-'+(n+1),dish,price,place,ask,reply}
}
export const orderedTeam=s=>s.lunch?.order&&forTeam(s)?nextLunch(s):null
export function lunchAction(s,command,id,pay){
 if(!forTeam(s))return false
 const entry=nextLunch(s),log=s.lunch||{count:0,history:[]}
 if(id!==entry.id||log.history.at(-1)?.day===s.day)return false
 if(command==='book'){
  if(log.order||s.carry||s.pot||s.service||s.docket.task)return false
  log.order={id,day:s.day};s.lunch=log
 }else if(command==='withdraw'){
  if(log.order?.id!==id||s.pot?.id===id||s.carry?.id===id)return false
  delete log.order
 }else if(command==='receive'){
  if(log.order?.id!==id||s.carry?.id!==id||s.carry.dish!==entry.dish||s.pot||s.service||s.docket.task)return false
  log.history.push({day:s.day,id,price:entry.price,place:entry.place,reply:entry.reply})
  log.history=log.history.slice(-7);log.count++;delete log.order
  s.carry=null;pay(s,entry.price,'Tổ thợ · '+entry.place)
  s.minutes=Math.min(1439,s.minutes+25)
 }else return false
 return true
}
export function lunchValid(s){
 const t=s.lunch
 const items=[s.pot,s.carry].filter(x=>typeof x?.id==='string')
 if(!t)return items.length===0
 if(!forTeam(s)||!Number.isSafeInteger(t.count)||t.count<0||t.count>s.day-s.story[2].closedDay||!Array.isArray(t.history)||t.history.length!==Math.min(7,t.count))return false
 let prev=s.story[2].closedDay
 for(let [j,k] of t.history.entries()){
  const entry=nextLunch({lunch:{count:t.count-t.history.length+j}})
  if(!k||k.id!==entry.id||k.price!==entry.price||k.place!==entry.place||k.reply!==entry.reply||!Number.isInteger(k.day)||k.day<=prev||k.day>s.day)return false
  prev=k.day
 }
 if(!t.order)return !items.length
 const entry=nextLunch(s)
 if(t.order.id!==entry.id||!Number.isInteger(t.order.day)||t.order.day<=prev||t.order.day>s.day)return false
 return !items.length||items.length===1&&!s.service&&!s.docket.task&&items[0].id===entry.id&&items[0].dish===entry.dish
}

