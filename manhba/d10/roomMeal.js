// One hot serving in transit, bound to a specific stay and date. The room
// tab changes only when the guest receives it. Keys here are menu IDs.
export const menu={
 3:{title:'Trà Minh Hà',price:3,color:0x52c4b0,ingredient:null,
    line:'Cho ta xin chén trà ấm. Hương lá thanh tao gợi nhớ mái hiên xưa.',
    steps:['Tráng chén ngọc','Thả lá Minh Hà','Rót nước sương','Ủ hương trà','Rót ra chén'],order:['cup','leaf','water','steep','pour']},
 5:{title:'Canh Nguyệt Lộ',price:5,color:0x7cebd4,ingredient:0,
    line:'Đường trần đã dứt, bước chân rã rời. Xin cho một bát Canh Nguyệt Lộ thanh tâm.',
    steps:['Rót nước Vong Xuyên','Thả Liên Tâm Âm Giới','Giữ lửa nhỏ','Khuấy thuận vòng','Khuấy lắng hương','Múc ra bát'],order:['water','seed','low','turn','turn','pour']},
 6:{title:'Cháo U Lan',price:4,color:0xd8caf8,ingredient:2,
    line:'Tay lão hơi run. Chiếc chén đáy mài ấy giúp cầm cho vững.',
    steps:['Vo gạo sương','Thả Nấm Dạ Quang','Giữ lửa nhỏ','Đảo đều tay','Ủ hương U Lan','Đậy nắp gốm','Múc vào chén'],order:['rice','herb','low','turn','turn','lid','pour']}
}
export const canOrder=(s,a,id,amount)=>{
 const item=menu[id]
 return item&&(id!==6||s.gifts?.[11])&&s.day<a.day+a.nights&&amount+item.price<=a.budget&&
  !a.meals.some(o=>o[0]===item.title&&o[2]===s.day)
}
export function stopForFood(s){
 const t=s.service,id=t&&menu[t.item]?.ingredient
 return t&&id!=null&&!t.used&&!s.bag[id]
}
export function bookMeal(s,r,cmd,q,amount){
 const a=r.tenant,t=s.service
 if(cmd==='meal'){
  if(t||s.docket.task||s.carry||s.pot||!canOrder(s,a,q,amount))return false
  s.service={item:q,ticket:a.ticket,zone:r.zone,day:s.day,step:0,used:false}
  return true
 }
 if(!t||a.ticket!==t.ticket||t.day!==s.day||r.zone!==t.zone)return false
 const m=menu[t.item]
 if(cmd==='withdraw'){
  if(t.used)s.bag[m.ingredient]++
  if(s.carry?.room)s.carry=null
  s.service=null
  return true
 }
 if(cmd==='prepare'){
  if(t.step>=m.order.length||q!==m.order[t.step]||s.carry||s.pot)return false
  if(t.step===1&&m.ingredient!=null){
   if(s.bag[m.ingredient]<1||t.used)return false
   s.bag[m.ingredient]--;t.used=true
  }
  if(++t.step===m.order.length){
   s.carry={room:r.zone,dish:t.item,id:-a.ticket}
   t.ready=s.clock
  }
  return true
 }
 if(cmd!=='receive'||q!==t.zone||!canOrder(s,a,t.item,amount)||s.carry?.id!==-a.ticket||
    s.carry.room!==r.zone||s.carry.dish!==t.item||t.step!==m.order.length)return false
 a.meals.push([m.title,m.price,s.day])
 a.lastDish=t.item;a.servedAtDoor=s.clock;a.lastMeal=null
 s.carry=s.service=null
 return true
}
export function validOrder(s,amount){
 const t=s.service
 if(!t)return !s.carry?.room
 const a=s.rooms.find(r=>r.zone===t.zone)?.tenant,m=menu[t.item]
 if(!a||a.ticket!==t.ticket||t.day!==s.day||s.pot||s.docket.task||!canOrder(s,a,t.item,amount(a))||
    !Number.isInteger(t.step)||t.step<0||t.step>m.order.length||t.used!==(m.ingredient!=null&&t.step>=2))return false
 if(t.step<m.order.length)return !s.carry
 return Number.isFinite(t.ready)&&s.carry?.id===-t.ticket&&s.carry.room===t.zone&&s.carry.dish===t.item
}

