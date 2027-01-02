import {offer} from './permission.js'
import {volume6} from './volume6.js'
import {volume5} from './volume5.js'
import {volume4} from './volume4.js'
import {volume3} from './volume3.js'
import {volume2} from './volume2.js'
// Each record owns its investigation and can be suspended between actions.
// A guest can grant access to one object without opening anyone else's memories.
import {btn,gold,row,icon,safe} from './ui.js'
import {volume1} from './volume1.js'
export const volumes={...volume6,...volume5,...volume4,...volume3,...volume2,...volume1}
export const stories=Object.fromEntries(Object.entries(volumes).map(([id,v])=>[id,{title:v.title,name:v.name,item:v.item,book:'Quyển '+['I','II','III','IV','V','VI'][Math.floor((id-1)/5)],role:'case'+id}]))
export const mainKeys=[4,5,21,25]
export function crest(id){
 let art=volumes[id]?.crest||({1:'M9 37L31 15M29 11Q34 2 37 12Q44 14 36 18Q31 19 29 11M23 17L29 23',16:'M9 32Q15 29 14 18A10 10 0 0 1 34 18Q33 29 39 32ZM21 37Q24 42 27 37M24 5V8',22:'M20 20L40 40M31 31L26 36M36 36L31 41M8 14A7 7 0 1 0 22 14A7 7 0 1 0 8 14',31:'M12 10Q5 11 8 34Q11 44 18 34L19 15Q19 9 12 10ZM32 7Q25 9 28 31Q31 41 38 31L39 12Q39 6 32 7ZM8 19L18 17M27 16L38 14'})[id]
 return `<svg class="seal" aria-hidden="true" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#171428" stroke="#8c6951"/><path d="${art}" stroke="#f8cd8c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`
}
export function investigate(ctx){
 const {api,s,f,id,info,note,next,finish,cancel,mark}=ctx
 const v=volumes[id],step=f.step
 const seen=k=>f.seen.includes(k)
 const turn=(key,title,run,disabled=false,selected=false)=>btn(key,title,run,selected?'selected':'',disabled)
 const set=(k,value,at=step)=>{f[k]=value;next(at)}
 function take(k,title,text,to=step+1,patch={}){
  return gold(k,title,()=>{Object.assign(f,patch);note(k,text);next(to)})
 }
 function choose(k,title,text,patch={}){
  return turn(k,(seen(k)?'✓ ':'')+title,()=>{Object.assign(f,patch);note(k,text);next(step)},seen(k))
 }
 const stepTo=(key,title,n=step+1)=>gold(key,title,()=>next(n))
 const all=(...keys)=>keys.every(seen)
 const fail=(key,label,message)=>turn(key,label,()=>{f.error=message;next(step)})
 const view=(title,line,buttons,opts={})=>{
  const e=f.error;delete f.error
  const needTotal=v.need.length,gotCount=v.need.filter(seen).length
  const progress=`<div class="slipMeta"><ol class="stepPills">${Array.from({length:Math.min(3,needTotal)},(_,idx)=>`<li class="${gotCount>Math.floor(idx*needTotal/3)?'filed':''}"><b>${idx+1}</b>${['Vật chứng','Đối chiếu','Kết thúc'][idx]}</li>`).join('')}</ol></div>`
  api.modal(title+'<small>'+info.name+'　·　'+String(id).padStart(2,'0')+'　·　'+gotCount+'/'+needTotal+' dấu</small>',progress+`<p class="clueLine">${e||line}</p>`+row(...buttons,cancel()),{id,layout:'clear evidence',set:'model',frame:step,state:f,trail:!!s.gifts?.[16],...opts})
 }
 const say=(text,buttons,speaker=info.name)=>api.talk('tray',speaker,text,buttons)
 const ending=(line,options=v.endings)=>{
  if(!v.need.every(seen))return view('Dấu còn thiếu',f.pending||'Vẫn còn chỗ chưa khớp.',[stepTo('again','Xem lại từ đầu',2)])
  if(!f.choice)return say(line,options.map(([label],i)=>turn('branch'+(i+1),label,()=>set('choice',i+1))))
  const [label,result,last]=options[f.choice-1]
  return view(label,result,[gold('sealFile','Ghi kết quả',()=>finish(f.choice,last||result)),turn('rethink','Hỏi lại',()=>set('choice',0))],{ending:f.choice})
 }
 if(!step)return say(v.open,[take('object','Xem '+v.item.toLowerCase(),v.found)])
 if(step===1)return view(v.item,v.found,[gold('request','Xin phép xem ký ức',()=>say(v.allow,[gold('permit','Nhận lời',()=>offer(api,info,f,v.allow,()=>{f.consent=true;note('permit',info.name+' · '+v.allow);next(2)}))]))])
 if(!f.consent)return
 const task=v.pending?.[step-2]||'Khách muốn làm gì tiếp theo?'
 if(f.pending!==task){f.pending=task;mark()}
 v.play({api,s,f,step,view,say,seen,all,set,turn,take,choose,stepTo,fail,ending,next,note})
}
