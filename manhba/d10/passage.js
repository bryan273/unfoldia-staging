// One checkpoint for the road, a separate ledger for the inn. Crossing
// writes the hire first. A failed write always leaves H09 resumable.
import {prefix,save,read as inn,fresh as arrival,transact,knowsInn} from './day.js'
import {fresh,write,read,latest,prefs} from './proprogress.js'
import {missions,local} from './projourney.js'
const active=prefix+'road-active',seen=prefix+'entered-inn'
export const currentRoad=()=>{try{
 const v=latest()
 if(!v||localStorage.getItem(active)!==v.runId||inn()?.origin?.runId===v.runId)return null
 return v
}catch{return null}}
export const roadLabel=s=>s.scene==='MAP00'?'Nhân gian':s.scene==='H01'?'Hoàng Tuyền Lộ':local(missions[s.scene]?.place,'vi')
export const roadSlots=()=>['1','2','3'].filter(k=>read(k)).map(k=>[k,roadLabel(read(k))])
export const canSkip=()=>{try{return localStorage.getItem(seen)==='yes'||knowsInn()||!!inn()?.assistant}catch{return false}}
export function openRoad(s,settings){
 const v=fresh(0)
 v.avatar=s.avatar;v.classic=!!s.classic
 v.runId=crypto.randomUUID()
 prefs({...prefs(),lang:settings.lang,volume:settings.master,size:settings.size,quality:settings.quality,low:settings.low})
 return depart(v)
}
export function depart(v){
 if(!v)return false
 if(inn()?.origin?.runId===v.runId)v={...v,runId:crypto.randomUUID()}
 if(!write('auto',v))return false
 try{localStorage.setItem(active,v.runId)}catch{return false}
 location.replace('./road.html')
 return true
}
export const takeSlot=k=>depart(read(k))
export function stayAtInn(){try{localStorage.removeItem(active)}catch{}}
export function enterInn(v,skip=false,path='normal'){
 if(skip?!canSkip():!(v.trip?.accepted&&v.trip.reply&&v.trip.key==='offer'&&v.scene==='H09'))return false
 const s=arrival(v.avatar)
 s.classic=!!v.classic;s.lesson=2;s.pos={x:0,z:2.98,a:-2.21,yaw:0}
 s.origin={skip,runId:v.runId||crypto.randomUUID(),side:!!v.side,history:skip?[]:v.trip.history}
 // Never let returning from another tab silently displace an existing inn game.
 if(!skip&&currentRoad()?.runId!==v.runId)return false
 const old=inn()
 if(old&&!save(old,'prev'))return false
 if(!transact(s,'hire',path)||!save(s))return false
 stayAtInn()
 try{if(!skip)localStorage.setItem(seen,'yes')}catch{}
 if(!skip)location.replace('./#nhan-viec')
 return true
}
export function notes(s){
 if(!s.origin)return ''
 const t=s.origin
 if(t.skip)return '<details><summary>Thân phận của ta</summary><p>Đã bỏ qua hành trình. Tên ở quán là tên mới. Phán Quan vẫn giữ hồ sơ chờ xác minh.</p></details>'
 const answer=t.history.find(h=>h[1]==='search')?.[2]?'mưa ngược':'hai tiếng gõ'
 return '<details><summary>Thân phận của ta · Hồ sơ chưa khép</summary><p>Ta kể cho Thôi Phán Quan về '+answer+'. Ấn giờ Tý có thật. Sổ Sinh Tử ghi sáu người, chưa tên nào khớp với ta.</p>'+
 '<p>Ngọc bội, vệt trên đá và ô cửa sáng đèn. '+(t.side?'Trong ngõ sương, tiếng gõ lại vang lên. ':'')+'Có người chờ ta về chăng? Chưa thể kết luận.</p>'+
 '<p>Bát thử vẫn để lại ký ức. Mạnh Bà chưa thấy Hồn Quang hay chấp niệm. Tên trong sổ nhận việc chỉ dùng tại quán, hồ sơ cũ vẫn chờ xác minh.</p></details>'
}
