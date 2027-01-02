import {btn,row,gold,safe} from './ui.js'
// The recipient can pause without granting access. Return to the same physical object.
export function offer(api,info,f,line,admit){
 const s=api.state
 if(!s.gifts?.[24]||f.consent)return admit()
 const close=()=>{
  f.permissionPaused=true
  s.rev++;api.store();api.end();api.notify('Đã cất gương. Vật chứng vẫn ở bàn.')
 }
 const consent=()=>{
  if(f.consent||f.end||s.story[s.chosen]!==f)return
  delete f.permissionPaused
  f.permissionScope={day:s.day,item:info.item,terms:line}
  admit()
 }
 api.modal('Thẻ Hỏi Trước','<small>'+safe(info.name)+'　·　'+safe(info.item)+'</small><div class="postscript">'+safe(line)+'</div><p>Chỉ soi phần khách vừa cho phép. Dừng ở đây vẫn giữ nguyên chỗ nghỉ và ngày xét. Muốn nghe người khác, phải hỏi riêng.</p>'+row(btn('hideMirror','Cất gương',close),gold('scope','Giữ đúng lời hẹn',consent)),{layout:'laws'})
}

