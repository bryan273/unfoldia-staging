import {$,btn,safe,tr} from './ui.js'
import {clamp,PI,TAU} from './form.js'

// The controls and the 3D camera read the very same rim in CSS pixels.
const paths={
 water:'<path d="M26 3 C22 13 10 21 10 32A16 16 0 0 0 42 32C42 21 30 13 26 3"/><path d="M16 29q-2 8 7 12" fill="none" stroke="white" stroke-width="3"/>',
 petal:'<path d="M28 45Q4 42 3 16Q27 18 28 45"/><path d="M25 45Q25 19 50 14Q48 41 25 45"/><path d="M26 45Q7 31 26 4Q46 26 26 45"/><path d="M26 44V18" stroke="#fff"/>',
 star:'<path d="M26 1L30 19L44 9L34 23L51 26L34 30L43 43L30 34L26 51L22 34L8 43L18 30L1 26L18 23L8 8L22 19Z"/><circle cx="26" cy="26" r="5" fill="#fff"/>',
 leaf:'<path d="M9 44Q4 13 47 6Q46 43 9 44"/><path d="M4 49L38 15M18 35L17 24M23 30L35 29M25 28L24 19" fill="none" stroke="#e3f5ba" stroke-width="2"/>',
 rice:'<ellipse cx="26" cy="28" rx="22" ry="13"/><path d="M4 27Q25 39 48 27Q43 47 26 47Q9 47 4 27" fill="#d08355"/><path d="M8 24Q26 -2 44 24Z" fill="#fff4da"/>',
 seed:'<circle cx="26" cy="26" r="21"/>'+Array.from({length:7},(_,k)=>'<ellipse transform="rotate('+k*360/7+' 26 26)" cx="26" cy="13" rx="3" ry="4.8" fill="#8b5128"/>').join('')+'<circle cx="26" cy="26" r="3" fill="#ae7641"/>',
 ginger:'<path d="M6 29Q5 17 15 20L24 23L19 12Q18 4 25 5Q34 2 34 13L34 19L43 16Q52 17 47 27L33 33L39 41Q38 53 27 45L22 35L11 41Q1 42 6 29Z"/><path d="M22 17L33 13M11 24L15 35M23 35L32 31" stroke="#aa5f32" fill="none" stroke-width="2"/>',
 herb:'<path d="M20 25Q19 42 14 44Q27 51 39 44Q32 35 33 23" fill="#ffe9bd"/><path d="M2 26Q5 4 26 4T50 26Q33 35 2 26"/><path d="M16 12L35 22M34 10L15 23" stroke="#ffe8ba" stroke-width="3"/>',
 cup:'<path d="M4 21H48Q44 42 31 42L32 46H20L21 42Q8 40 4 21"/><ellipse cx="26" cy="21" rx="22" ry="6" fill="#a5723c"/><path d="M19 14Q24 11 19 4M28 13Q35 11 31 3" fill="none" stroke="#fff" stroke-width="2"/>'
}
const paint={water:['#d3ffff','#4aa7e6'],petal:['#f2ffff','#7bc8dd'],star:['#fff7e1','#9574ed'],tear:['#ffe8d5','#df294a'],ginger:['#ffe989','#cf762e'],leaf:['#e4ef92','#439463'],herb:['#eab888','#943830']}
function medallion(k,id){
 const [l,d]=paint[k]||['#fff8d6','#dbad78']
 const ref='color-'+id
 return `<svg viewBox="-9 -9 70 70" aria-hidden="true"><defs><linearGradient id="${ref}" x2="0.35" y2="1"><stop stop-color="${l}"/><stop offset="1" stop-color="${d}"/></linearGradient></defs><circle cx="26" cy="26" r="33" stroke="#b18754" fill="#151427"/><circle cx="26" cy="26" r="29" fill="none" stroke="#865f4155"/><g fill="url(#${ref})" stroke="${l}" stroke-width="1.1">${paths[k==='tear'?'water':k]}</g></svg>`
}
export function station(api,o){
 const {ui,modal,end}=api
 const {cam,title,guest,note,stock=[],fire=[],actions=[],tail='',turn,reverse=false,heat=0,mark=0,hue='warm'}=o
 const prior=ui.menu?.hob
 const dragIds=new Set(), degrees=[]
 const control=([key,label,run,icon,on,disabled])=>{
  if(icon)dragIds.add(key)
  return btn(key,(icon?medallion(icon,key):'')+'<span>'+tr(label)+'</span>',()=>{
   const old=api.state.rev
   run()
   if(old===api.state.rev)return
   if(icon)ui.dropped={at:ui.t,icon}
   if(turn===key&&ui.menu?.hob&&!hob.manual)ui.sweep={at:ui.t,from:ui.spoonAngle||0,sign:reverse?-1:1}
  },(on?'recommended ':'')+(icon?'measure':''),!!disabled)
 }
 const hob={cam,turn,reverse,dragIds,degrees,manual:false}
 const sides=stock.map(control).join('')
 const flame=fire.map((row,i)=>{degrees.push(row[0]);return control([...row.slice(0,3),null,heat===i+1,row[5]])}).join('')
 const guide=tr(o.guide||(turn?(reverse?'↺ Đảo ngược một vòng':'↻ Khuấy tròn một vòng'):sides?'Kéo vào vạc hoặc chạm linh thảo':'Chọn thao tác trên khay'))
 const html=`<div class="worktop">
  <div id="vat" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" pathLength="100"/></svg></div>
  <div class="motionNote" aria-live="polite">${safe(guide)}</div>
 </div>
 <div class="leaflet">
  <header><div><small>${safe(guest)}</small><h2>${tr(title)}</h2></div>${btn('dismiss','×',end,'tool')}</header>
  <div class="kitchenCue" aria-live="polite">${safe(note)}</div>
  ${sides?'<div class="portions">'+sides+'</div>':''}
  ${flame?`<div class="hearthHeat"><div class="cinders" style="--power:${100*heat/fire.length}%"><i></i></div><div class="heatSteps">${flame}</div></div>`:''}
  ${actions.length?'<div class="kitchenTools">'+actions.map(control).join('')+'</div>':''}
  ${tail?'<footer>'+tail+'</footer>':''}
 </div>`
 modal(title,html,{layout:'hearth '+hue,cam,hob})
 const host=$('modal'), vat=$('vat'),status=host.querySelector('.motionNote'),rack=host.querySelector('.heatSteps')
 if(!prior){ui.spoonAngle=-.9;ui.sweep=null;ui.dropped=null}
 host.querySelector('[data-k="dismiss"]').setAttribute('aria-label',tr('Để sau'))
 function align(){
  const r=vat.getBoundingClientRect()
  hob.cx=r.x+r.width/2;hob.cy=r.y+r.height/2;hob.r=r.width/2
 }
 align()
 hob.align=align
 const pick=k=>host.querySelector('[data-k="'+k+'"]')
 let moving=null,ghost=null
 function clear(){
  if(moving?.area){try{if(moving.area.hasPointerCapture?.(moving.pointer))moving.area.releasePointerCapture(moving.pointer)}catch{}}
  moving=null;ghost?.remove();ghost=null
  vat.className='';vat.style.setProperty('--arc',0)
  host.querySelectorAll('.heatHover').forEach(el=>el.classList.remove('heatHover'))
 }
 function stop(){clear();status.textContent=guide}
 function move(e){
  const a=moving
  if(!a||e.pointerId!==a.pointer)return
  const x=e.clientX,y=e.clientY
  if(Math.hypot(x-a.x,y-a.y)>7)a.drag=true
  if(!a.drag)return
  const r=Math.hypot(x-hob.cx,(y-hob.cy)/.92)/hob.r
  if(a.icon){
   if(!ghost){
    ghost=document.createElement('div');ghost.className='spiceGhost'
    const clone=pick(a.key).querySelector('svg').cloneNode(true)
    const grad=clone.querySelector('linearGradient');grad.id+='-float'
    clone.querySelector('g').setAttribute('fill','url(#'+grad.id+')')
    ghost.append(clone);host.append(ghost)
   }
   ghost.style.left=x+'px';ghost.style.top=y+'px'
   a.in=r<=1.07
   vat.className=a.in?'drop':''
   status.textContent=tr(a.in?'Thả vào nồi':'Đưa tới mặt nước')
  }else if(a.heat){
   const b=rack.getBoundingClientRect()
   a.target=x>=b.left-12&&x<=b.right+12&&y>=b.top-28&&y<=b.bottom+28?degrees[clamp(Math.floor((x-b.x)/b.width*degrees.length),0,degrees.length-1)]:null
   for(const id of degrees)pick(id).classList.toggle('heatHover',id===a.target)
   status.textContent=a.target?pick(a.target).textContent:guide
  }else{
   if(r<.22||r>1.19){a.last=null;a.progress=0}
   else{
    const angle=Math.atan2((y-hob.cy)/.92,x-hob.cx)
    if(a.last!=null){
     const delta=Math.atan2(Math.sin(angle-a.last),Math.cos(angle-a.last))*(reverse?-1:1)
     if(Math.abs(delta)<PI*.55)a.progress=Math.max(0,a.progress+delta)
     else a.progress=0
    }
    ui.spoonAngle=a.last=angle;ui.sweep=null
   }
   a.in=a.progress>=TAU*.78
   vat.className='swirl'+(a.in?' drop':'')
   vat.style.setProperty('--arc',a.in?100:Math.floor(a.progress/(TAU*.78)*100))
   status.textContent=a.in?tr('Nhấc tay để tính một vòng'):guide+' · '+Math.floor(a.progress/(TAU*.78)*100)+'%'
  }
 }
 const bed=host.querySelector('.worktop'), shelf=host.querySelector('.leaflet')
 function begin(e){
  if(!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)||moving)return
  align()
  const b=e.target.closest('button')
  if(b?.disabled)return
  const key=b?.dataset.k,icon=dragIds.has(key),heat=degrees.includes(key)
  let area=b
  if(!icon&&!heat){
   if(!turn||!vat.contains(e.target)||pick(turn)?.disabled)return
   area=vat
  }
  try{area.setPointerCapture(e.pointerId)}catch{}
  moving={pointer:e.pointerId,area,key,x:e.clientX,y:e.clientY,icon,heat,progress:0,last:area===vat?Math.atan2((e.clientY-hob.cy)/.92,e.clientX-hob.cx):null}
 }
 function finish(e){
  if(!moving||e.pointerId!==moving.pointer)return
  move(e)
  const a=moving;stop()
  if(!a.drag)return
  // A drag release can produce a second native click on the captured button.
  const suppress=ev=>{if(ev.detail!==0){ev.preventDefault();ev.stopImmediatePropagation()}}
  e.currentTarget.addEventListener('click',suppress,{capture:true,once:true})
  const target=e.currentTarget
  setTimeout(()=>target.removeEventListener('click',suppress,true),370)
  const k=a.icon?(a.in?a.key:null):a.heat?a.target:(a.in?turn:null)
  if(k&&ui.menu?.hob===hob){hob.manual=true;pick(k)?.click();hob.manual=false}
  else status.textContent=tr(a.icon?'Chưa thả vào nồi':a.heat?guide:'Chưa đủ một vòng · Thử lại')
 }
 for(let el of [shelf,bed]){
  el.addEventListener('pointerdown',begin);el.addEventListener('pointermove',move)
  el.addEventListener('pointerup',finish)
  for(const event of ['pointercancel','lostpointercapture'])el.addEventListener(event,e=>{if(e.pointerId===moving?.pointer)stop()})
 }
}

