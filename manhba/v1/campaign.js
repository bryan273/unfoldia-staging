import {innUI,shiftLedger} from './innUI.js'
import {readInn} from './innBridge.js'
import {folio} from './folio.js'
import {missions,beats,initial,choose,advance,local,names,alias,nameOK,cleanName,near,aligned,angleFor,people,flavors} from './journey.js'
import {clamp,PI,sin,cos,mix} from './form.js'
const ui={
 next:'Tiếp|Continue|Lanjut|继续',map:'Bản đồ|Map|Peta|地图',journal:'Sổ tay|Journal|Jurnal|手记',
 move:'Theo đốm sáng|Follow the wisp|Ikuti cahaya|跟随光点',turn:'Kéo để xoay · Q / R|Drag to turn · Q / R|Geser untuk menoleh · Q / R|拖动转向 · Q / R',
 random:'Đổi tên|Shuffle|Acak|换一个',custom:'Tự đặt tên|Type a name|Ketik nama|自取名字',reset:'Đặt lại|Reset|Ulang|重置',
 confirm:'Xem lại|Review|Tinjau|查看',fact:'Sự thật · Chưa tìm thấy tên khớp|Fact · No match found|Fakta · Belum ada yang cocok|事实 · 暂未匹配',
 idea:'Giả thuyết · Vết mực đã nhòe?|Theory · Smeared ink?|Dugaan · Tinta luntur?|推测 · 字迹洇开？',
 hypothesis:'Giả thuyết · Lời đáp chưa nói|Theory · Unspoken reply|Dugaan · Jawaban tertahan|推测 · 未说的回答',
 badname:'Nhập tên từ 1 đến 24 ký tự.|Use 1–24 letters.|Masukkan nama 1–24 huruf.|请输入一至二十四字的名字。',
 focus:'Chỉnh cho hai vòng trùng nhau.|Bring the rings together.|Sejajarkan lingkarannya.|让双环重合。',
 dose:'Hai cánh cho một lần chiết. Thử lại.|Two petals per infusion. Try again.|Dua kelopak tiap racikan. Coba lagi.|每次两瓣。再试试。',
 practice:'Một người uống, một cánh.|One guest, one petal.|Satu tamu, satu kelopak.|一位客人，一瓣。',
 heat:'Giữ giữa 43 và 60.|Keep between 43 and 60.|Jaga antara 43 dan 60.|保持在43至60之间。',
 stir:'Xoay trong nồi hoặc bấm từng nhịp.|Circle the pot or tap in steps.|Putar dalam panci atau ketuk bertahap.|绕锅画圈或逐次点击。',
 lap:'Khuấy ¼ vòng|Stir ¼ turn|Aduk ¼ putaran|搅四分之一圈',
 plan:'Phòng cũ|Old room|Kamar lama|旧房',preview:'Xem thay đổi|Preview work|Lihat perubahan|预览改建',
 coins:'Tiền âm phủ|Underworld coins|Uang alam baka|冥钱',merit:'Công Đức|Merit|Jasa|功德',stone:'Linh Thạch|Spirit Stone|Batu Roh|灵石',
 result:'Sổ khách|Guest book|Buku tamu|客簿',stay:'Khách nghỉ lại · có người ở|Guest stayed · occupied|Tamu menginap · terisi|客人留宿 · 有人',
 fly:'Khách đã đi · còn phòng|Guest left · vacant|Tamu pergi · kosong|客人离开 · 空房',
 recall:'Gọi sứ giả|Call envoy|Panggil utusan|呼唤使者',relight:'Thắp lại|Relight|Nyalakan lagi|重新点亮',
 check:'Xem lại dấu vết|Review traces|Periksa jejak|回看线索',petals:'Cánh hoa|Petals|Kelopak|花瓣',root:'Củ sen|Lotus root|Akar teratai|莲藕',extract:'Dịch chiết|Infusion|Sari|药液',bowl:'Bát|Bowl|Mangkuk|碗',
 assistant:'Trợ lý|Assistant|Asisten|助手',tooFar:'Đi tới gần hơn|Move closer|Mendekatlah|再靠近些',
 enter:'Tương tác|Interact|Interaksi|互动',return:'Quay về|Return|Kembali|返回',skip:'Bỏ qua|Skip|Lewati|跳过'
}
const wrap=(id,label,css='')=>'<button class="'+css+'" data-trip="'+id+'">'+label+'</button>'
const directions=['↑','↗','→','↘','↓','↙','←','↖']
const places=[['H02',20,19],['H03',45,25],['H04',41,41],['H05',86,60],['H06',89,37],['H07',67,38],['H08',57,13],['H09',59,60],['A02',26,56],['A10',81,17],['A12',79,78]]
const keyForGuide=(s,here)=>s.key!=='after'||!here
const labelFor=(s,lang)=>local(missions[s.scene]?.place,lang)
export function campaign({q,options,audio,store,clear,open,tr,menu}){
 const layer=document.createElement('section')
 layer.id='journey'
 document.querySelector('#ui').after(layer)
 const stick=document.getElementById('stick')
 const l=v=>local(v,options.lang)
 const txt=k=>l(ui[k])
 const line=v=>l(v).replaceAll('{name}',()=>alias(q.s.trip.alias,options.lang)||'')
 const point=()=>beats[q.s.trip.key]
 let signature='',notice='',lastTap=-1000,dragAngle=null,viewing=''
 const inn=innUI({q,layer,options,clear,audio,menu,
  commit(next){
   const old=q.s
   q.s=next
   if(store())return true
   q.s=old
   return false
  },
  nav:()=>'<div class="travelTop n7-nav"><nav>'+wrap('notes','冊 '+txt('journal'))+wrap('pause','Ⅱ','icon')+'</nav></div>'
 })
 function reset(){
  inn.reset()
  const key=q.s.trip.key
  q.value=({focus:25,alias:0,heat:16,dose:1,practice:2,stir:0})[key]??null
  if(q.s.trip.reply)q.value=q.s.trip.history.at(-1)[3]
  q.preview=key==='plan'&&q.s.trip.reply;notice='';viewing='';signature='';dragAngle=null
 }
 function init(recover=false){
  const s=q.s
  if(!s.trip){s.trip=initial();s.scene=s.trip.scene;s.x=0;s.d=0;s.yaw=0;s.facing=PI}
  const b=point()
  if(recover&&s.inn){s.x=s.d=s.yaw=0;s.facing=PI}
  else if(recover){
   s.x=b.x;s.d=Math.max(0,b.d-.93);s.facing=PI;s.yaw=0
   if(s.scene==='H07')s.d=s.trip.pillar?7:0
   if(s.scene==='H02'&&!s.trip.witnessed)s.d=0
  }
  q.velocity=q.speed=q.turn=0;q.pitch=.12;q.snap=true;q.elapsed=0;q.recall=0
  reset();clear();store()
 }
 function credits(s){
  let result=[]
  if(s.ledger.length)result.push(['coins','◉'])
  if(s.ledger.some(e=>e.currency==='merit'))result.push(['merit','✽'])
  if(s.ledger.some(e=>e.currency==='stone'))result.push(['stone','◆'])
  return result.map(([k,i])=>i+' '+txt(k)+' '+s[k]).join('　')
 }
 function journal(){
  const s=q.s.trip
  let html='<h2>'+txt('journal')+'</h2><strong>'+labelFor(q.s,options.lang)+'</strong>'
  if(s.accepted)html+='<small>'+txt('assistant')+'　'+(alias(s.alias,options.lang)||'')+'</small>'
  if(q.s.inn)html+=shiftLedger(q.s,options.lang)
  if(s.outcome)html+='<h3>'+txt('result')+'</h3>'+txt(s.outcome)
  if(s.journal)html+='<p>'+txt('fact')+'</p><p>'+txt('idea')+'</p>'
  if(s.theory)html+='<p>'+txt('hypothesis')+'</p>'
  if(s.harvest)html+='<small>'+['petals','root','extract','bowl'].filter(k=>s[k]).map(k=>txt(k)+' × '+s[k]).join('　')+'</small>'
  html+='<small>'+credits(s)+'</small>'
  if(s.ledger.length){
   html+='<div class="transactions">'
   for(const t of s.ledger){
    const k=({purse:'money',root:'market','two-bowls':'merit','tea-copy':'trade','room-wood':'plan','room-labour':'plan','room-core':'plan'})[t.id]||'finish'
    html+='<p>'+l(beats[k].chapter.title)+' <b>'+(t.amount>0?'+':'')+t.amount+' '+txt(t.currency)+'</b></p>'
   }
   html+='</div>'
  }
  for(const [id,key,i] of s.history.slice().reverse()){
   const c=beats[key].choices[i]
   html+='<div class="record"><small>'+id+' · '+l(c.title)+'</small><p>'+line(c.line)+'</p></div>'
  }
  return html
 }
 function map(){
  const s=q.s.trip,visited=new Set(s.history.map(a=>a[0]).concat(s.scene))
  const pins=places.filter(([id])=>visited.has(id))
  const room=s.room?'　·　'+txt('plan'):''
  return '<h2>'+txt('map')+'</h2><div class="atlas">'+pins.map(([id,x,y])=>'<button data-trip="pin-'+id+'" style="left:'+x+'%;top:'+y+'%" aria-label="'+l(missions[id].place)+'">'+(id===s.scene?'◆':'✧')+'</button>').join('')+'</div><strong id="region">'+labelFor(q.s,options.lang)+room+'</strong><small>'+l(missions[s.scene].title)+'</small>'
 }
 function active(){
  return near(q.s,point())&&aligned(q.s.yaw,point())
 }
 function activity(b){
  const value=q.value
  if(b.key==='alias')return '<div class="naming"><input id="alias" autocomplete="off" maxlength="32" aria-label="'+txt('custom')+'" value="'+(typeof value==='string'?value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;'):alias(value,options.lang))+'">'+wrap('random','↻ '+txt('random'))+wrap('custom',txt('custom'))+wrap('undo',txt('reset'))+'</div>'
  if(['heat','focus'].includes(b.key)){
   const focus=b.key==='focus'
   return '<div class="gauge">'+(focus?'<div class="lens"><i></i></div>':'<div class="temp"></div>')+'<input type="range" aria-label="'+txt(b.key)+'" id="tune" value="'+value+'" min="0" max="100"><output>'+value+'</output></div>'
  }
  if(b.focus==='dose')return '<div class="measure">'+wrap('minus','−')+'<strong>✿　'+value+'</strong>'+wrap('plus','＋')+'</div>'
  if(b.focus==='stir')return '<div class="measure">'+wrap('circle',txt('lap'))+'<strong>'+value+' / 8</strong></div>'
  if(b.focus==='plan')return wrap('preview',q.preview?txt('plan'):txt('preview'),'toggle')
  return ''
 }
 function render(touch,dialog){
  const p=q.s,s=p.trip
  if(!s||q.mode!=='play'||dialog){
   layer.hidden=true;signature='';return
  }
  layer.hidden=false
  if(p.inn){
   stick.style.display=touch&&readInn(p).value.phase==='morning'?'grid':'none'
   return inn.render()
  }
  const b=point(),ready=active(),here=near(p,b),reply=s.reply
  const reading=reply||ready&&s.key!=='after'
  const dx=b.x-p.x,dd=b.d-p.d,dist=Math.hypot(dx,dd)
  const a=here?(p.yaw-(angleFor[b.focus]||0)):Math.atan2(dx,dd)+p.yaw
  const arrow=directions[(Math.round(a/PI*4)%8+8)%8]
  const distance=Math.ceil(dist)
  const sig=[s.key,reply,touch,ready,here,reading?'':distance,reading?'':arrow,options.lang,notice,q.preview,s.tastes].join('/')
  if(signature===sig)return
  signature=sig
  stick.style.display=touch&&!reply?'grid':'none'
  const title=l(b.chapter.place)
  let html='<div class="travelTop"><div class="where"><small>'+p.scene+'　·　'+title+'</small><strong>'+l(b.chapter.title)+'</strong></div><nav>'
  if(p.scene==='H03')html+=wrap('recall','◌ '+txt('recall'))
  if(s.lamp&&!s.coat)html+=wrap('lamp','✦ '+txt('relight'))
  html+=wrap('map','◇','icon')+wrap('notes','冊','icon')+wrap('reset','⌖','icon')+wrap('pause','Ⅱ','icon')+'</nav></div>'
  if(!reading){
   const guide=here?txt('turn'):txt('move')+' · '+distance+' m'
   if(keyForGuide(s,here))html+='<div class="compass"><span>'+arrow+'</span><div>'+line(b.prompt)+'<small>'+guide+'</small></div></div>'
   if(s.key==='after')html+='<section class="n7-shift n7-ending"><small>Trợ lý của Mạnh Bà · '+l('Hết phần học việc|End of the apprenticeship|Akhir masa magang|学徒篇完')+'</small><h2>'+txt(s.outcome)+'</h2><p>'+l('Ý tưởng|Concept|Gagasan|创意')+' · Bryan &amp; Mia<br>Craft 05 · Three.js · N7</p><div class="n7-actions">'+wrap('inn',l('Tiếp tục tại Tam Sinh Quán|Continue at the inn|Lanjut di penginapan|留在三生客栈'),'primary')+wrap('menu',tr('main'))+wrap('notes',txt('journal'))+'</div></section>'
  }else{
   const item=reply?s.history.at(-1):null
   const text=reply?line(b.choices[item[2]].line):line(b.prompt)
   const speaker=s.key==='apprentice'?'Ôn Thư Mặc|Wen Shumo|Wen Shumo|温书墨':people[b.focus]||(['serve','rest','listen','permission'].includes(s.key)?soulName():'')
   html+=folio(s,l)
   html+='<article class="speech" data-kind="'+b.focus+'">'
   if(speaker)html+='<small>'+l(speaker)+'</small>'
   html+='<p>'+text+'</p>'
   if(reply)html+=wrap('next',txt('next')+'　›','primary')
   else{
    html+=activity(b)
    html+='<div class="answers">'
    for(const [i,c] of b.choices.entries()){
     const tasted=b.key==='taste'&&Boolean(s.tastes&(1<<i))
     html+=wrap('pick'+i,(tasted?'✓ ':'')+l(c.title),b.choices.length===1?'primary':'')
    }
    html+='</div>'
   }
   if(notice)html+='<div class="notice" role="status">'+notice+'</div>'
   html+='</article>'
   if(b.focus==='dose'||b.focus==='stir'&&!reply)html+='<div id="cauldron" class="'+b.focus+'"><i></i><b></b></div>'
  }
  const cash=credits(s)
  if(cash&&['A12','A18','A19','A20','A21'].includes(p.scene))html+='<div class="credits">'+cash+'</div>'
  layer.innerHTML=html
  function soulName(){return people.soul}
  for(const [id,title] of [['map',txt('map')],['notes',txt('journal')],['reset',tr('reset')],['pause',tr('pause')]]){
   layer.querySelector('[data-trip="'+id+'"]')?.setAttribute('aria-label',title)
  }
  paint()
 }
 function paint(){
  if(point().focus==='dose'){
   layer.style.setProperty('--mix',q.s.trip.reply?'#1aab93ed':'#9e603f77')
   layer.style.setProperty('--petal',q.value&&!q.s.trip.reply?'.9':'0')
   layer.style.setProperty('--more',q.value===3?'-1.25em .52em #ffe7bc,1.25em -.51em #faf2c6':q.value===2?'1.55em .46em #fff5cb':'none')
  }
  layer.style.setProperty('--meter',(q.value||0)+'%')
  layer.style.setProperty('--ring',(.32+(q.value||0)*.01))
  layer.style.setProperty('--ladle',(q.value||0)*90+'deg')
  const out=layer.querySelector('output')||layer.querySelector('.measure strong')
  if(out)out.textContent=point().key==='stir'?q.value+' / 8':point().focus==='dose'?'✿　'+q.value:String(q.value)
 }
 function action(id){
  const p=q.s,s=p.trip,b=point()
  if(!s||q.mode!=='play')return
  if(id.startsWith('pin-')){
   const area=missions[id.slice(4)]
   document.querySelector('#region').textContent=l(area.place)+' · '+l(area.title);return
  }
  if(id==='inn'||id==='menu')return inn.ending(id)
  if(id==='notes'||id==='map'||id==='pause')return open(id)
  if(id==='reset'){p.yaw=0;q.pitch=.12;return}
  if(id==='recall'||id==='lamp'){q.recall=q.time;audio.bell(311);return}
  if(id==='next'&&s.reply){
   if(performance.now()-lastTap<310)return
   advance(s)
   const change=p.scene!==s.scene
   if(change){
    const keep=['A03','A04','A05','A06','A07','A08','A09','A15','A16','A17','A18','A19','A20'].includes(s.scene)&&labelFor(p,'vi')===lPlace(s.scene)
    if(!keep){p.d=0;p.x=0}
    p.scene=s.scene;q.snap=true;p.facing=PI
    audio.bell(p.scene[0]==='H'?162:329,.055)
   }
   p.yaw=0;q.pitch=.12;q.elapsed=0
   clear();reset();store();lastTap=performance.now();return
  }
  function lPlace(id){return local(missions[id].place,'vi')}
  if(s.reply||!active())return
  if(id==='random'||id==='custom'||id==='undo'){
   const input=layer.querySelector('#alias')
   if(id==='random')q.value=(Number.isInteger(q.value)?q.value+1+Math.floor(Math.random()*16):Math.floor(Math.random()*17))%17
   else q.value=id==='custom'?'':0
   input.value=alias(q.value,options.lang);input.focus();input.select();return
  }
  if(id==='plus'||id==='minus'||id==='circle'){
   q.value=clamp(q.value+(id==='minus'?-1:1),0,id==='circle'?8:3)
   audio.noise(810,.24,.12);paint();return
  }
  if(id==='preview'){q.preview=!q.preview;notice='';return}
  if(!id.startsWith('pick')||performance.now()-lastTap<260)return
  const i=Number(id.slice(4)),c=b.choices[i]
  if(!c)return
  lastTap=performance.now()
  if(c.retry){reset();notice=line(c.line);audio.tone(160,.54,.05);return}
  if(b.key==='alias'&&typeof q.value==='string')q.value=cleanName(q.value)
  if(b.key==='plan'&&!q.preview){q.preview=true;notice=txt('preview');return}
  if(!choose(s,i,q.value)){
   notice=b.key==='taste'?l(flavors[i][1]):txt(b.key==='alias'?'badname':b.key)
   if(b.key==='alias')q.value=0
   audio.tone(160,.54,.05);signature='';return
  }
  clear();q.speed=q.velocity=0;q.elapsed=0;notice=''
  if(['merit','trade','market','plan'].includes(b.key))audio.bell(636,.063)
  else if(['sip','serve','stir','dose','heat'].includes(b.key)){audio.noise(1120,.8,.22);audio.tone(742,.8,.04)}
  else if(['touch','home'].includes(b.key))audio.tap()
  else audio.utter(true)
  if(b.key==='sip'){
   audio.noise(2640,1.7,.113,.49,0,1.21)
   for(const when of [1.51,1.98]){audio.tone(123,.22,.083,when);audio.noise(453,.086,.19,.96,-.28,when)}
  }
  store()
 }
 function shortcut(k){
  if(k==='j')return open('notes')
  if(k==='m')return open('map')
  if(k==='c')return action('reset')
  if(q.s.inn)return inn.key(k)
  if(k==='e'||k===' '){
   if(q.s.trip.reply)return action('next')
   if(point().choices.length===1)return action('pick0')
   layer.querySelector('.answers button')?.focus()
  }
  if(/^[1-5]$/.test(k))action('pick'+(Number(k)-1))
 }
 layer.addEventListener('click',event=>{
  const id=event.target.closest('[data-trip]')?.dataset.trip
  if(id)action(id)
 })
 layer.addEventListener('input',e=>{
  if(e.target.id==='alias')q.value=e.target.value
  if(e.target.id==='tune'){q.value=Number(e.target.value);paint()}
 })
 layer.onpointerdown=e=>{
  const pot=e.target.closest('#cauldron.stir')
  if(!pot)return
  const r=pot.getBoundingClientRect()
  const angle=ev=>Math.atan2(ev.clientY-r.y-r.height/2,ev.clientX-r.x-r.width/2)
  dragAngle=angle(e);pot.setPointerCapture(e.pointerId)
  pot.onpointermove=ev=>{
   const a=angle(ev)
   if(Math.abs(Math.atan2(sin(a-dragAngle),cos(a-dragAngle)))>=1.5){action('circle');dragAngle=a}
  }
  pot.onlostpointercapture=()=>pot.onpointermove=null
 }
 function move(dt,x,f,rate){
  const p=q.s,s=p.trip,b=point(),ox=p.x,od=p.d
  if(s.reply||p.inn&&readInn(p).value.phase!=='morning')return
  const len=Math.hypot(x,f)
  const dx=cos(p.yaw)*x-sin(p.yaw)*f,dd=cos(p.yaw)*f+sin(p.yaw)*x
  q.velocity=mix(q.velocity||0,rate*clamp(len),1-Math.exp(-dt*13))
  if(len>.05){
   const angle=Math.atan2(dx,-dd)-p.facing
   const turn=Math.atan2(sin(angle),cos(angle))
   p.facing+=clamp(turn,-dt*7,dt*7)
   q.turn=mix(q.turn,clamp(turn,-1,1),dt*8)
   const dist=q.velocity*dt/len*clamp(1-Math.abs(turn)*.29,.26,1)
   const limit={H02:s.witnessed?5.6:2.5,H03:15,H04:4.5,H05:4.5,H06:s.rings?5:2.6,H07:s.alone?19:7.5,H08:4.5,H09:s.ritual?5:2.6,A12:5.6}
   const width={H07:1.67,H05:1.8,H08:2.35}[p.scene]||4.1
   p.x=clamp(ox+dx*dist,-width,width)
   p.d=clamp(od+dd*dist,0,limit[p.scene]||7.6)
   if(p.scene==='H03'&&p.d>6&&p.d<11&&Math.abs(p.x)<1.46){
    if(od<=6||od>=11)p.d=od
    else p.x=Math.sign(ox)*1.46
   }
   if(p.scene==='A12'&&p.d>5.26&&Math.abs(p.x)<2.1)p.d=5.26
   if(['A11','A13','A14','A15','A18','A19'].includes(p.scene)&&p.d>4.53&&p.d<6.07&&Math.abs(p.x)<2.16){
    if(od<=4.53||od>=6.07)p.d=od
    else p.x=ox
   }
   if(p.scene==='H09'&&p.d>4.88&&Math.abs(p.x)<2.1)p.d=4.88
   if(p.scene==='H06'&&p.d>4.76&&Math.abs(p.x)<1.11)p.d=4.76
   if(s.renovated&&Math.hypot(p.x-3.7,p.d-6.2)<.61){p.x=ox;p.d=od}
  }else q.turn*=Math.exp(-dt*9)
  const moved=Math.hypot(p.x-ox,p.d-od),phase=q.phase
  q.speed=mix(q.speed,moved/dt,1-Math.exp(-dt*11))
  q.phase=(phase+moved/(1.064+.36*clamp((q.speed-1.5)/1.5)))%1
  if(Math.floor(phase*2)!==Math.floor(q.phase*2)){
   audio.step()
   if(p.scene==='H07')audio.tone(138,.88,.048,.24)
   if(s.accepted)audio.noise(380,.092,.12)
  }
  if(moved>0&&q.time-(q.saveTime||0)>.8){q.saveTime=q.time;store()}
 }
 return {init,render,move,action,shortcut,journal,map}
}
