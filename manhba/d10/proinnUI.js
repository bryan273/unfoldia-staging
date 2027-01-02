import {readInn,enterInn,playInn} from './proinnBridge.js'
import {innPanel,innView} from './proinnPanel.js'
import {copy} from './proinnWords.js'
import {guests} from './proguests.js'

export const shiftRoom=phase=>({
 garden:'A10',market:'A12',pot:'A15',measure:'A15',taste:'A16',shelf:'A20',hearth:'A15',
 rooms:'A20',trade:'A19',accounts:'A18',summary:'A20',supply:'A11'
})[phase]||'A21'

export function shiftLedger(p,lang){
 const s=readInn(p)?.value
 if(!s)return ''
 const index=['vi','id','en','zh-CN'].indexOf(lang)
 const t=k=>(copy[k]||k).split('|')[index]
 const view=innView(s,lang)
 let html='<h3>'+view.day+' · '+t('accounts')+'</h3><strong>'+view.balances+'</strong>'
 html+='<p>'+s.pantry.map((n,i)=>t('item'+i)+' × '+n).join(' · ')+'</p>'
 if(s.guest>=0){
  const c=guests[s.guest]
  html+='<h3>'+t(c.name)+'</h3>'
  if(s.examined)html+='<p>'+t(c.clue)+'</p>'
  if(s.solved)html+='<p>'+t(c.wish)+'</p>'
 }
 for(const row of s.recaps.slice().reverse()){
  html+='<p>'+row.day+' · '+t(guests[row.guest].name)+' · '+t(row.outcome)+'</p>'
 }
 html+='<div class="transactions">'
 for(const row of s.ledger.slice().reverse()){
  const k=row.kind, i=Number(k.slice(-1))
  const name=k.startsWith('copy')?t('trade')+' · '+t('dish'+i):
   Number.isInteger(i)?t(k.slice(0,-1))+' · '+t('item'+i):t(k)
  const amounts=['cash','merit','stone'].filter(unit=>row[unit]).map(unit=>(row[unit]>0?'+':'')+row[unit]+' '+t(unit))
  html+='<p>'+row.day+' · '+name+' <b>'+amounts.join(' · ')+'</b></p>'
 }
 return html+'</div>'
}

export function innUI({q,layer,options,clear,audio,commit,nav,menu}){
 let rendered=null,language='',last=-Infinity,painted=-Infinity,lastAction=''
 function reset(){rendered=null;language='';last=painted=-Infinity;lastAction=''}
 function update(next,sound){
  if(q.s===next)return false
  const prev=readInn(q.s)?.value
  const state=readInn(next).value
  const changed=!prev||shiftRoom(prev.phase)!==shiftRoom(state.phase)
  if(changed){
   next.x=0;next.d=0;next.yaw=0;next.facing=Math.PI
  }
  if(!commit(next))return false
  clear()
  q.speed=q.velocity=q.turn=q.elapsed=0
  if(changed){q.snap=true;q.pitch=.12}
  last=performance.now();lastAction=sound
  if(['poor','needStone','boundary','again','mismatch','wrongItem','thick','hot','cold'].includes(state.feedback))audio.tone(176,.45,.05)
  else if(state.phase==='clue'||state.phase==='result'&&state.outcome==='served'){
   if(state.guest===0){
    for(const delay of [0,.48]){audio.tone(1120,1.52,.039,delay);audio.tone(1729,.71,.022,delay)}
   }else if(state.guest===1){
    audio.noise(480,1.93,.045,1,-.58);audio.noise(635,1.69,.029,1,.57,.58)
   }else for(let i=0;i<3;i++)audio.tone([415,622,830][i],.86,.048,i*.22)
  }
  else if(sound.startsWith('ingredient')||sound==='stir'||sound==='swirl'||sound==='reset'||sound==='offer'){
   audio.noise(960,.38,.12)
   audio.tone(470+state.turns*30,.24,.025)
  }else if(sound==='listen'||sound==='ask')audio.utter(true)
  else if(sound==='sleep'||sound==='settle'||sound==='open')audio.bell(440,.06)
  else if(sound.startsWith('pick'))audio.noise(1420,.22,.09)
  else audio.tap()
  return true
 }
 function ending(id){
  if(q.s.trip?.key!=='after'||q.s.inn||q.mode!=='play')return
  if(id==='inn')return update(enterInn(q.s),'open')
  if(id==='menu')menu()
 }
 function render(){
  const s=readInn(q.s)?.value
  if(!s||q.mode!=='play')return
  if(rendered===s&&language===options.lang&&layer.querySelector('.n7-shift'))return
  rendered=s;language=options.lang
  layer.innerHTML=nav(s)+'<div class="n7-host"></div>'
  // Asset uploads and scene construction can delay the first paint.
  // Measure the debounce from the visible panel as well as the commit.
  painted=performance.now()
  innPanel(layer.querySelector('.n7-host'),s,language,(id,revision,event)=>{
   const age=performance.now()-painted
   if(event.detail&&lastAction&&age<210)return
   if(event.detail>1&&lastAction!==id&&age<540)return
   if(q.mode!=='play'||layer.hidden||readInn(q.s)?.value!==s||performance.now()-last<220)return
   update(playInn(q.s,id,revision),id)
  })
 }
 function key(k){
  const buttons=layer.querySelectorAll('[data-shift]')
  if(/^[1-9]$/.test(k))buttons[Number(k)-1]?.click()
  if(k==='e'||k===' '){
   if(buttons.length===1)buttons[0].click()
   else buttons[0]?.focus()
  }
 }
 return {reset,render,ending,key}
}
