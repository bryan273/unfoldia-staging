import {row,btn,gold,plant,safe,tr} from './ui.js'
import {recipes} from './day.js'
import {forTeam,orderedTeam,nextLunch} from './team.js'
export function lunchSlip(api){
 const {state:s,modal,route,end,act,notify,sound}=api
 if(!forTeam(s))return ''
 const job=nextLunch(s),pending=orderedTeam(s),paid=s.lunch?.history.at(-1)
 const sold=paid?.day===s.day
 const carrying=s.carry?.id===job.id,started=s.pot?.id===job.id
 const item=recipes[job.dish]
 const blocked=!!(s.carry||s.service||s.docket.task||s.pot)
 const details=()=>{
  const records=(s.lunch?.history||[]).slice().reverse().map(r=>`<div class="tagCard"><em>Ngày ${r.day} · ${safe(r.place)}</em><b>${r.price} ${tr('đồng')}</b><small>${safe(r.reply)}</small></div>`).join('')
  const go=s.bag[job.dish]||started&&s.pot.ingredient?'pot':'wild'
  const phase=sold?3:carrying?2:pending?1:0
  const steps=['Nhận thẻ','Nấu canh','Giao giếng'].map((label,idx)=>`<li class="${idx<phase?'filed':idx===phase?'nextSlip':''}"><b>${idx+1}</b>${label}</li>`).join('')
  const tasks=sold?gold('tomorrow','Xem giếng vườn',()=>route('well')):pending?
   carrying?gold('toTeam','Giao bên giếng vườn',()=>route('well')):
   row(gold('toTeam',go==='pot'?'Đến bếp':'Hái '+tr(item[1]),()=>route(go),blocked&&!started),
    btn('stopTeam','Trả thẻ',()=>{if(act('lunch',['withdraw',job.id])){end();notify('Đã trả thẻ. Chưa thu tiền.')}},'',!!started)):
   gold('takeTeam','Nhận đơn · '+job.price+' đồng',()=>{
    if(act('lunch',['book',job.id])){sound.tap();route(go)}
   },blocked)
  modal('Thẻ cơm thợ',
   `<div class="slipMeta"><small>Tổ sửa giếng · Tần Nhài</small><h3>${safe(sold?paid.place:job.place)}</h3><ol class="stepPills">${steps}</ol></div>`+
   (sold?`<div class="postscript"><p>${safe(paid.reply)}</p><small>Đã ghi ${paid.price} đồng. Ngày mai có thẻ mới.</small></div>`:
   `<div class="postscript"><p>“${job.ask}”</p></div><div class="card apothecaryPick">${plant(job.dish)}<div class="grow"><b>${tr(item[0])} · ${job.price} ${tr('đồng')}</b><small>${tr(item[1])} ×1 · Trong túi ${s.bag[job.dish]}</small></div></div><small>`+
   (blocked&&!started&&!carrying?'Bếp còn vướng việc. Hãy làm xong trước.':started?'Đang nấu. Cất nguyên liệu ở bếp nếu cần trả thẻ.':'Trao tận tay người đưa thư bên giếng vườn. Mỗi ngày tối đa một suất cho đội. Có thể để sang ngày sau.')+'</small>')+
   row(tasks,btn('later','Để sau',end))+
   (records?'<h3>Liên đã nhận</h3><div class="pegs">'+records+'</div>':''),{layout:'board'})
 }
 return btn('team','<b>Tổ sửa giếng</b> · '+(sold?'Đã giao · Xem thư':pending?'Đã nhận · '+item[0]:item[0]+' · '+job.price+' đồng'),details,'',false)
}
export function atWell(api){
 const {state:s,act,fx,end,notify,sound}=api
 const entry=orderedTeam(s)
 if(!entry||entry.id!==s.carry?.id)return false
 end()
 fx('roomGive',()=>{
  if(!act('lunch',['receive',entry.id]))return
  sound.tap()
  const reply=s.lunch.history.at(-1)
  api.talk('well','Người đưa thư của đội thợ','Cảm ơn bát canh. '+reply.reply,[
   gold('teamPaid','Đã nhận '+reply.price+' đồng',()=>{end();notify('Đã ghi sổ · '+reply.place)})],{cam:'postman'})
 },4.35)
 return true
}

