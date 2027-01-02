import {pages} from './visitors.js'
import {admit} from './souls.js'
import {stories,investigate,mainKeys,crest} from './memoirs.js'
import {firstCases,chapter} from './chapters.js'
import {btn,gold,grid,row,icon,token,safe} from './ui.js'
// The letter, the person and the record have different lives. A closed record can only be read.
export const cases={...firstCases,...stories,
 31:{name:'Lâm Tri Hạ',title:'Đôi dép bên cửa',item:'Dép cỏ',book:'Hiên mưa',actor:'E',tone:0x426068}
}
export const storyGuest=s=>cases[s.chosen]
export function files(api){
 const {modal,end,talk,route,sound,notify}=api
 const get=()=>api.state
 function mark(){get().rev++;api.store()}
 const cancel=()=>btn('defer','Để sau',end)
 function mail(volume=0){
  const s=get()
  if(s.carry)return notify('Hãy trao bát đang bưng trước.')
  const active=[],newOnes=[]
  for(const [k,info] of Object.entries(cases)){
   if(volume&&Math.ceil(Number(k)/5)!==volume)continue
   const f=s.story[k]
   if(f?.end||f?.rest===s.day||!f&&s.day%2===0)continue
   const a=btn('file'+k,`${crest(k)}<span><small>${f?'Đang tìm · '+f.facts.length+' dấu':info.book}</small>${f||+k===31?info.title:pages[k][0]+' · '+pages[k][3]}　›</span>`,()=>{
    if(+k<31)api.ties.clue(+k)
    modal(f||+k===31?info.title:'Dấu '+pages[k][0],`<p>${f?.temp||(f||+k===31?info.name:'???')} · ${info.item}</p><small>${f?'Trở lại đúng đoạn đang tra xét.':'Mời tới bàn bên cửa. Có thể tạm gác hồ sơ để xử lý việc khác trước.'}</small>`+
    row(gold('invite',f?'Tiếp tục':'Mời khách',()=>{
     s.chosen=+k
     if(+k<31){let g=admit(s,'story'+k,info.name);g.story=+k}
     s.story[k]??={start:s.day,facts:[],seen:[],step:0,consent:false}
     mark();route('tray')
    }),cancel()))
   },'option')
   ;(f?active:newOnes).push(a)
  }
  const tabs=row(...['Tất cả','I','II','III','IV','V','VI','Hiên'].map((l,i)=>btn('vol'+i,l,()=>mail(i),volume===i?'selected':'')))
  modal('Thư hẹn',tabs+`<small>${s.day%2===0?'Hôm nay chỉ tiếp khách vãng lai. Các hẹn cũ vẫn giữ nguyên trong sổ.':'Thư được giữ lại cho tới khi con sẵn lòng.'}</small>`+active.join('')+newOnes.join('')+(!active.length&&!newOnes.length?'<p>Chưa có thư mới.</p>':'')+cancel())
 }
 function record(){
  let s=get()
  const chain=mainKeys.filter(k=>s.story[k]?.end)
  let outline=chain.length?'<hr><h3>Kho địa phủ · '+chain.length+' / 4</h3>'+chain.map(k=>'<small>'+cases[k].name+' · '+(s.story[k].facts.find(v=>v.startsWith('Kho địa phủ'))||s.story[k].facts.at(-1))+'</small>').join(''):''
  return outline+Object.entries(s.story).map(([k,f])=>{
   let info=cases[k]
   return '<hr><h3>'+info.title+'</h3>'+`<div class="card">${crest(k)}<div>${f?.temp||(f||+k===31?info.name:'???')} · ${info.item}<small>${f.end?'Khép hồ sơ · Ngày '+f.closedDay:'Đang điều tra'}</small></div></div>`+
   f.facts.map(fact=>`<p>${fact}</p>`).join('')+(f.end?`<p class="hot">${f.end}</p>`:
    '<small>Chưa rõ · '+(f.pending||'Khách muốn làm gì tiếp theo?')+'</small>'+(f.rest===s.day?'<small>Đang nghỉ</small>':btn('resume'+k,'Trở lại bàn khách',()=>{s.chosen=+k;mark();route('tray')})))
  }).join('')
 }
 function scene(){
  const s=get(),id=s.chosen,f=s.story[id],info=cases[id]
  if(!f||f.end)return mail()
  const note=(key,line)=>{
   if(!f.seen.includes(key)){f.facts.push(line);f.seen.push(key);mark()}
  }
  const next=(v=f.step+1)=>{f.step=v;mark();scene()}
  const finish=(choice,line)=>{
   if(f.end||s.chosen!==id)return
   if(id<=30){s.gifts??={};s.gifts[id]??={day:s.day,branch:choice}}
   f.end=line;f.branch=choice;f.closedDay=s.day;s.chosen=null;s.lotus++;mark();sound.bell()
   modal(info.title,(id===31?picture(choice===1?0:2):'')+`<p>${line}</p>`+row(token(1),'+1 Công Đức',id<31?btn('myGift',pages[id][5],()=>api.ties.page(id)):'',gold('closeFile','Cất sổ',end)))
  }
  function picture(frame,pins=''){
   return `<div class="memory frame${frame}"><img alt="${['Tri Hạ đặt dép bên cửa','Đôi dép và bức thư cạnh bát úp','Ngọn đèn trong nhà'][frame]}" src="doi-dep.png">${pins}</div>`
  }
  const pin=(key,x,y,title,fn)=>`<span class="hotspot" style="left:${x}%;top:${y}%">${btn(key,f.seen.includes(key)?'✓':title,fn)}</span>`
  if(stories[id])return investigate({api,s,id,f,info,note,mark,next,finish,scene,cancel})
  if(firstCases[id])return chapter({api,s,id,f,info,note,mark,next,finish,scene,cancel})
  if(id===31){
   if(!f.step){
    const touch=()=>{
     note('sandal','Tri Hạ · Bà chèn dép vào cửa. Con trai bà chưa về ăn cơm.')
     f.pending='Đêm ấy ai đã đến hiên?';mark()
     talk('tray',info.name,'Con ta đi đã lâu. Ta cứ sợ nó trở về lại ngỡ cửa đã khép.',[
      gold('ask','Xin phép nhìn lại đêm mưa',()=>talk('tray',info.name,'Chỉ đêm ấy thôi. Ta muốn tự nhìn thấy nó đã để gì ở cửa.',[gold('consent','Đưa gương đến chiếc dép',()=>{f.consent=true;next()})]))])
    }
    return modal(info.name,picture(0,pin('sandal',76,78,'Dép',touch))+'<p>“Nó mà về, cứ bảo cửa vẫn hé.”</p>'+cancel())
   }
   if(!f.consent)return
   let last=f.facts.at(-1)
   const clue=(k,text)=>{note(k,text);f.pending=f.seen.includes('letter')?'Cỡ dép nào ở bên cửa?':'Có gì dưới bát úp?';mark();scene()}
   let done=f.seen.includes('pair')&&f.seen.includes('letter')
   modal('Đêm mưa · Bên kia cửa',picture(1,
    pin('letter',54,81,'Thư',()=>clue('letter','Con trai · “Trời tối rồi. Sáng mai con ghé.” Vệt mưa còn ở mép thư dưới bát.'))+
    pin('pair',75,66,'Dép',()=>clue('pair','Tri Hạ · “Đôi dép người lớn. Nó đã về đến tận cửa.”')))+
    `<p>${last}</p>`+(done?row(gold('wait','Để cửa hé',()=>finish(1,'“Sáng mai ta tự xuống xem.” Bà để dép bên cửa, lên phòng nghỉ.')),btn('light','Thắp đèn',()=>finish(2,'“Về thì cứ vào, con.” Tri Hạ đặt dép vào trong và thắp đèn.'))):'<small>Tìm đôi dép và bức thư.</small>')+cancel())
   return
  }
 }
 return {record,title:()=>cases[get().chosen]?.name,open:k=>k==='mail'?mail():scene()}
}
