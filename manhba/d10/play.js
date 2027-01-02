import {orderedTeam} from './team.js'
import {atWell} from './staffMeal.js'
import {tokens,whenDue} from './tokens.js'
import {menu as inRoom,stopForFood} from './roomMeal.js'
import {design} from './decor.js'
import {ties} from './ties.js'
import {tasks as rites} from './souls.js'
import {laws} from './laws.js'
import {originals} from './guests.js'
import {createView} from './scene.js'
import {Sound} from './audio.js'
import {rooms as venue,gates,locationFor,assignZone,changeRoom,extras,locked as barred,riser,doorPath} from './estate.js'
import {direction} from './directory.js'
import {openRoad,depart,stayAtInn,currentRoad,roadLabel,roadSlots,takeSlot,enterInn,canSkip,notes as personalStory} from './passage.js'
import {knowsInn as canSkipTraining,points,read,normalize,save,prefix,faces,training,lessons,fresh,tick,transact,bySeat,placeName,recipes,regulars,address,mature} from './day.js'
import {legal,nav} from './walk.js'
import {$,btn,gold,row,grid,icon,pouchIcon,token,plant,tr,handlers,setLang,langChoice,safe,fallback} from './ui.js'
import {services,funds,labels,recipeBookView,guestTasksView} from './tasks.js'
import {lesson} from './first.js'
import {files} from './files.js'
import {clamp,PI,cos,sin,mix} from './form.js'
const captureMode=new URLSearchParams(location.search).has('capture')
const sound=new Sound(),config={lang:'vi',master:.58,steps:.7,ambient:.5,effects:.82,size:1,quality:1,low:matchMedia('(prefers-reduced-motion: reduce)').matches}
try{Object.assign(config,JSON.parse(localStorage.getItem(prefix+'prefs')))}catch{}
const ui={mode:'cover',menu:null,spin:-.12,t:0,speed:0,phase:0,walk:false,fx:'',fxTime:0,goal:null,quality:1,low:false}
let s=fresh(0),stage,keys={},joy=[0,0],walkTo=[],dest=null,nearest='',lastUI='',prev=0,standing=0,saveAt=0,popUntil=0,grab=null,stickId=null,gait=0,changeAt=0,delayed=null,deadTime=0
const api={get stage(){return stage},get state(){return s},ui,modal,end,talk,act,notify,route,fx,sound,map,store,give,beginName,recipes:()=>recipeBook(),tasks:()=>guestTasks()}
function wakeSound(init=false){
 try{
  if(init&&!sound.ctx){sound.start(config.master);sound.config=config}
  sound.unlock?.()
 }catch{}
}
function atDoor(){
  focusPoint=null;nearest='';lastUI='';standing=0;ui.cut=true;ui.crossAt=ui.t
 }
 const travel=direction(api,store,halt,atDoor)
 const {work,cook}=services(api);api.cook=cook
const cases=files(api);api.openCase=cases.open;api.journal=journal;const rules=laws(api);api.law=rules.manual;api.board=rules.board;api.meeting=()=>tokens(api,'schedule');api.ties=ties(api);api.design=design(api);api.build=api.design.start
function preferences(){
 setLang(config.lang);document.documentElement.lang=config.lang;document.documentElement.style.setProperty('--fs',config.size)
 ui.quality=config.quality;ui.low=config.low;sound.config=config;sound.volume(config.master)
 try{localStorage.setItem(prefix+'prefs',JSON.stringify(config))}catch{}
}
function notify(text,served=false){$('popup').classList.toggle('serving',served);$('popup').textContent=text;popUntil=ui.t+2.7}
function store(k='auto'){saveAt=ui.t;let ok=save(s,k);if(!ok)notify('Lưu thất bại. Kiểm tra dung lượng trình duyệt.');return ok}
function act(k,v){let ok=transact(s,k,v);if(ok){store();lastUI=''}return ok}
function fx(name,then=null,seconds=1.28){ui.fx=name;ui.fxTime=0;delayed=then;deadTime=seconds}
function locked(){return s.docket.walking||ui.fx&&['roomGive','sip','give','lift','sleep','faint','warm'].includes(ui.fx)}
function give(id,choice){
 if(locked()||s.carry?.id!==id)return
 end();ui.lastDish=s.carry.dish
 fx('give',()=>{
  if(id){if(act('serve',id)){sound.tap();notify('Đã trao canh · Đợi khách ăn xong',true)}return}
  if(act('teach',choice)){
   sound.tap();talk('tray','Hứa Túc',choice===1?'Ta sẽ ngồi đây đợi em kể nốt phần còn lại. Cảm ơn con đã để ghế.':'Chỗ ấy nhìn thấy ngọn đèn trên đê. Ta xin gửi lời hẹn nơi này rồi bước trước.',[gold('stamp','Nhận dấu sen',()=>{end();notify('Một dấu sen Công Đức · Ra đèn vườn')})])
  }
 },id?1.55:1.28)
}
let focusPoint=null,approach=null
function halt(){approach=null;keys={};joy=[0,0];walkTo=[];dest=null;grab=null;stickId=null;ui.speed=0;$('stick').firstChild.style.transform='none'}
function end(){
 ui.menu=null;$('modal').innerHTML='';$('modal').className='';$('bubble').textContent=''
 document.body.classList.remove('dialog');lastUI='';halt()
}
function modal(title,html,opt={}){
 halt();ui.menu={title,...opt};changeAt=performance.now()
 $('modal').className=opt.layout||''
 $('modal').innerHTML=opt.hob?html:`<div class="frame panel"><div class="row"><h2 class="grow">${tr(title)}</h2>${opt.noX?'':btn('dismiss','×',end,'tool')}</div>${html}</div>`
 document.body.classList.add('dialog');$('pins').innerHTML='';$('bubble').textContent=opt.line?shortLine(opt.line):''
}
function talk(who,title,line,choices=[],opt={}){
 if(who==='mentor'&&s.lesson===9)$('popup').textContent=''
 modal(title,`<p>${line}</p>`+row(...choices,btn('later',choices.length?'Để sau':'Đóng',end)),{who,line,layout:'clear',...opt})
}
function setMode(mode){end();ui.mode=mode;document.body.className=mode==="play"?"play":"";lastUI='';renderHUD()}
function cover(){if(ui.mode==='play')store();s=fresh(0);ui.fx='';setMode('cover')}
function resume(v){if(!v)return;focusPoint=null;stayAtInn();s=normalize(v);assignZone(s);ui.goal=target();atDoor();setMode('play');store();if(s.naming)nameBook()}
function beginName(path){if(act('hire',path))nameBook()}
function nameBook(){
 if(!s.naming)return
 const suggest=()=>{
  const names=['Vãn Ninh','Trường An','Tĩnh Dạ','Thanh Hòa','Vân Sinh','Bạch Lộ','Hải Đường'].filter(x=>x!==s.nameDraft)
  $('name').value=names[Math.floor(Math.random()*names.length)]
  draft()
 }
 function commit(){
  if(!act('ink'))return
  end();sound.bell()
  notify((s.quick?'Bàn mai đã có khách, ':'Ra quầy treo thẻ, ')+s.name+'!')
 }
 function draft(){
  s.nameDraft=$('name').value
  $('modal').querySelector('[data-k=ink]').disabled=!/[\p{L}\p{N}]/u.test(s.nameDraft)
  store()
 }
 const line='Từ giờ con là trợ lý nơi Tam Sinh Quán. Tên này để lão thân gọi con mỗi sớm. Khi nào tìm thấy tên cũ, ta lại mở sổ đối chiếu. Con muốn được gọi là gì?'
 modal('Sổ nhận việc',`<div class="promise"><small>Mạnh Bà</small><p>${line}</p></div>
 <label for="name">${tr('Tên mới')}</label><input id="name" type="text" autocomplete="off" enterkeyhint="done" maxlength="24" value="${safe(s.nameDraft)}">
 ${row(btn('random','Gợi ý tên',suggest),btn('ink','Ghi tên',commit,'primary grow',!/[\p{L}\p{N}]/u.test(s.nameDraft)))}`,
 {who:'mentor',noX:true,layout:'register'})
 $('name').addEventListener('input',draft)
 $('name').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();commit()}})
}
function create(){
 focusPoint=null
 s=fresh(0);ui.walk=false;ui.testBowl=false;ui.spin=-.16;setMode('create')
}
function launchRoad(){
 if(!openRoad(s,config))notify('Không thể lưu hành trình. Kiểm tra dung lượng trình duyệt.')
}
function skipRoad(){
 const skip=path=>{if(enterInn(s,true,path))resume(read());else notify('Không thể lưu. Hãy thử lại.')}
 modal('Bỏ qua hành trình đến đình?', '<p>Con sẽ tới thẳng Tam Sinh Quán để nhận danh xưng mới. Hồ sơ cũ vẫn lưu chờ xác minh.</p>'+row(gold('direct','Vào quán học việc',()=>skip('normal')),canSkipTraining()?btn('shift','Vào ca trực',()=>skip('quick')):'',btn('cancel','Quay lại',end)))
}
function choose(){
 let change=i=>{s.classic=false;s.avatar=i;ui.spin=-.13;ui.testBowl=false;ui.walk=false;choose()}
 const styleLore=s.avatar===0?(s.classic?'Y phục cổ điển · Nét vẽ đầu tiên của Tam Sinh Quán':'Lụa đỏ · Trâm hoa mai'):['','Áo xanh Dược Viên · Túi thảo dược và ngọc bội','Thanh bào Thư Các · Mang theo sách và bút mực','Áo dài bến nước · Phong thái lữ khách qua sông'][s.avatar]
 $('hud').innerHTML=`<div class="top">${btn('back','Quay lại',cover)}</div><section class="create frame col"><h2>${tr('Chọn diện mạo')}</h2>${row(...['Nữ','Nam'].map((n,i)=>btn('gender'+i,n,()=>change(i*2),'grow '+(Math.floor(s.avatar/2)===i?'selected':''))))}
 <div class="col">${faces.map((label,i)=>Math.floor(i/2)!==Math.floor(s.avatar/2)?'':btn('avatar'+i,`<b style="--color:${['#a7343b','#54896f','#28495e','#86432d'][i]}">${label}</b>`,()=>change(i),'option '+(s.avatar===i?'selected':''))).join('')}</div>
 ${s.avatar===0?btn('classic',s.classic?'Trở lại Áo mai đỏ':'Khoác áo cổ điển',()=>{s.classic=!s.classic;choose()},'compact'):''}
 <small>${tr(styleLore)}</small>
 ${row(btn('rotate','Xoay',()=>ui.spin+=PI/2,'grow'),btn('walk','Đi thử',()=>{ui.walk=!ui.walk;ui.testBowl=false;choose()},'grow '+(ui.walk?'selected':'')),btn('testBowl','Thử bát',()=>{
 ui.walk=false;ui.testBowl=!ui.testBowl;ui.testStart=ui.t;ui.spin=ui.testBowl?.79:-.13;choose()
 },'grow '+(ui.testBowl?'selected':'')))}
 ${gold('start','Bắt đầu từ nhân gian',launchRoad)}${canSkip()?btn('skipRoad','Đã chơi · Bỏ qua mở đầu',skipRoad,'compact'):''}</section>`
}
function slots(load){
 if(load&&roadSlots().length)return modal('Chọn chỗ lưu',row(btn('innSlots','Sổ ở quán',()=>listSlots(true)),...roadSlots().map(([k,n])=>btn('road'+k,'Đường '+k+' · '+n,()=>takeSlot(k)))))
 return listSlots(load)
}
function listSlots(load){
 const entries=load?['auto','prev',1,2,3]:[1,2,3]
 modal(tr(load?'Tải':'Lưu trò chơi'),entries.map(k=>{
  let data=read(k),title=(k==='auto'?tr('Bản tự lưu'):k==='prev'?tr('Bản dự phòng'):tr('Chỗ lưu')+' '+k)+' · '+(data?safe(data.name||tr('Chưa có tên'))+' / '+tr('Ngày')+' '+data.day:'—')
  const doIt=()=>{if(load)resume(data);else{if(store(k))notify('Đã lưu');end()}}
  return btn('slot'+k,title,()=>{if(!load&&data)modal('Ghi đè chỗ lưu '+k+'?',row(gold('confirm','Xác nhận',doIt),btn('cancel','Hủy',()=>slots(load))));else doIt()},'',load&&!data)
 }).join(''))
}
function settings(){
 modal(tr('Tùy chọn'),row(langChoice(),fallback())+
 [['master','Âm thanh',0,1],['steps','Bước chân',0,1],['ambient','Không gian',0,1],['effects','Hiệu ứng',0,1],['size','Cỡ chữ',.85,1.25],['quality','Chất lượng',.6,1.2]].map(([k,n,a,b])=>`<label class="row"><span class="grow">${tr(n)}</span><input data-pref="${k}" type="range" step=".05" min="${a}" max="${b}" value="${config[k]}"></label>`).join('')+btn('low',(config.low?'✓ ':'')+tr('Giảm chuyển động'),()=>{config.low=!config.low;preferences();settings()})+btn('close','Đóng',end))
}
function shortLine(text){
 const raw=String(text)
 const spoken=raw.match(/«([^»]+)»/)||raw.match(/「([^」]+)」/)
 const src=spoken?spoken[1]:raw.replace(/^<em>[^<]*<\/em>[\s\S]*?(?:<br\s*\/?>\s*)+/i,'')
 const clean=src.replace(/<br\s*\/?>/gi,' ').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim()
 if(/^(Tâm thanh|Inner thought|Batin|心声)\b/i.test(clean))return ''
 const phrase=clean.split(/[.!?…]/)[0]||clean
 if(phrase.length<=53)return phrase
 return phrase.slice(0,53).replace(/\s+\S*$/,'')+'…'
}
function pause(){modal(tr('Nghỉ'),row(gold('resume','Tiếp tục',end),btn('save','Lưu',()=>slots(false)),btn('load','Tải',()=>slots(true)),btn('prefs','Tùy chọn',settings),btn('home','Về bìa',cover))+
 '<p>WASD / ← ↑ ↓ → · đi bộ　 Shift · chạy　 E · tương tác　 Q / R · xoay máy　 C · nhìn thẳng　 M · bản đồ　 J · sổ　 Esc · đóng</p><small>Chạm mục tiêu hoặc chọn nơi trên bản đồ để tự đi tới đó. Nhấn nút bên cạnh nhân vật khi tới gần. Kéo nền để nhìn quanh.</small>')}
function journal(){
 let orders=s.visitors.map(v=>`<div class="card">${plant(v.dish)} <div>${address(s,v.guest)} · ${points['table'+v.seat][2]}<small>${labels[v.state]} · ${recipes[v.dish][0]} · #${v.id}${v.clerk?' · '+v.clerk:''}</small></div></div>`).join('')
 modal(tr('Sổ')+' · '+tr('Ngày')+' '+s.day,(s.name?'<h3>'+tr('Trợ lý')+' · '+safe(s.name)+'</h3>':'')+personalStory(s)+funds(s)+`<p>${s.served} lượt · Thu ${s.paid} / Chi ${s.spent} đồng</p>`+
 (s.assistant?row(s.lesson===13?gold('ties','Sổ Duyên',()=>api.ties.page()):'',s.gifts?.[13]?btn('meeting',whenDue(s)?'Hà Thắm đang đợi':'Thước Hẹn',api.meeting):'',btn('readLaw','Lời giảng',()=>rules.manual()),btn('board','Bảng bảy ngày',()=>rules.board())):'')+
 (s.familiar?'<details><summary>Khách quen · '+Object.keys(s.familiar).length+'</summary>'+Object.entries(s.familiar).map(([i,m])=>'<div class="card">'+plant(m.dish)+'<div>'+address(s,i)+' · '+m.count+' lượt<small>Ngày '+m.day+' · '+recipes[m.dish][0]+'</small></div></div>').join('')+'</details>':'')+
 orders+s.queue.map(v=>'<small>Đang chờ · '+address(s,v.guest)+'</small>').join('')+
 (s.job===1?btn('jobs','Giao hai phần Liên Tâm Âm Giới',()=>route('jobs')):'')+
 '<hr><h3>Hai bát trên cùng một khay</h3>'+s.clues.map(text=>'<small>'+text+'</small>').join('')+
 '<p>'+(s.quick?'Mạnh Bà đã nhận khay của Hứa Túc. Con bắt đầu từ bàn mai.':s.tutorialEnd===1?'Hứa Túc ở lại đợi em.':s.tutorialEnd===2?'Hứa Túc đã đặt lời hẹn ở bệ ký ức.':lessons[s.lesson])+'</p>'+
 cases.record()+s.till.slice(-8).reverse().map(r=>`<small>Ngày ${r.day} · ${r.source}　${r.n>0?'+':''}${r.n} → ${r.after}</small>`).join('')+btn('close','Cất sổ',end))
}
function bag(){
 modal(tr('Túi'),funds(s)+recipes.map(([,name],i)=>`<div class="card">${plant(i)}<div>${tr(name)} × ${s.bag[i]}<small>Giống × ${s.seeds[i]}</small></div></div>`).join('')+btn('close','Đóng',end))
}
function recipeBook(){recipeBookView(api)}
function guestTasks(){guestTasksView(api,ui.goal,hint())}
function map(){
 let ids=s.lesson<13?[target()]:['workshop','plum',...(s.rooms[1].open?['pine']:[]),'review','rest','bridge','gate','tray','pot','mail','table0','table1','desk','mentor','seal','plot0','plot1','wild','market','jade','jobs','bed','closet','guide',...(s.story[26]?.end?['workbench']:[]),...(s.story[25]?.end?[s.story[25].branch===1?'archive':'privateDoor']:[]),...(s.story[17]?.end?['forest']:[]),...(s.story[20]?.branch===1?['bean']:[])]
 if(s.gifts?.[2])ids.push('well')
 if(s.gifts?.[9])ids.push('pair')
 const label=k=>s.pointer?.[k]!=null?['Cá','Đèn'][s.pointer[k]]+' · '+points[k][2]:k==='seal'&&(s.bells&2)?'≋ Chuông cống · Đèn vườn':k==='guide'&&(s.bells&1)?'⌁ Chuông đò · Bến':k==='jobs'&&whenDue(s)?'Hà Thắm · Bảng việc':points[k][2]
 if(!s.extraTable)ids=ids.filter(k=>k!=='table1')
 if(s.lesson===13)ids.push(...Object.keys(extras).filter(key=>!gates[key]&&locationFor(s,key)===s.zoneId))
 modal(tr('Bản đồ'),row(gold('floors7','Sơ đồ ba tầng và bến',travel.roomMap),btn('atlas7','Xem sơ đồ đường đi',()=>travel.guideMap()),'<small>'+venue[s.zoneId].title+'</small>')+(s.gifts?.[28]?btn('inkPath','Vẽ mốc',api.ties.pointer):'')+(s.lesson===13?btn('areas','Khu đặt đồ',()=>api.design.start()):'')+'<small>Chọn điểm để đi bộ. Dùng phím hướng hoặc cần trái để tự điều khiển.</small><div class="map">'+ids.map(k=>btn('go'+k,label(k),()=>route(k),k===ui.goal?'selected':'')).join('')+'</div>'+btn('close','Đóng',end))
}
function target(){
 if(s.lesson===7&&s.recall&&!s.recall.ready)return 'pot'
 if(s.docket.task)return rites[s.docket.task][0]
 if(s.lesson<13)return training[s.lesson]
 if(s.service)return s.carry?.room||(stopForFood(s)?'wild':'pot')
 if(typeof s.carry?.id==='string')return 'well'
 if(s.carry)return 'table'+s.visitors.find(v=>v.id===s.carry.id)?.seat
 const workLunch=orderedTeam(s)
 if(workLunch&&(!s.pot||s.pot.id===workLunch.id))return s.pot?.ingredient||s.bag[workLunch.dish]?'pot':'wild'
 if(s.visitors.some(v=>v.state==='payment'))return 'table'+s.visitors.find(v=>v.state==='payment').seat
 if(s.visitors.some(v=>v.state==='ordered')){
  const d=s.pot?.dish??s.visitors.find(v=>v.state==='ordered').dish
  return s.bag[d]||s.pot?.ingredient?'pot':'wild'
 }
 if(s.visitors.some(v=>v.state==='welcome'))return 'table'+s.visitors.find(v=>v.state==='welcome').seat
 return s.door?'mail':'desk'
}
function name(k){
 let v=k?.startsWith('table')&&bySeat(s,+k.at(-1))
 if(v)return v.state==='ordered'&&v.id===s.carry?.id?tr('Trao canh'):tr(points[k][2])+' · '+tr(labels[v.state])
 if(k&&s.carry?.room===k)return 'Trao '+inRoom[s.service.item].title
 if(k==='well'&&typeof s.carry?.id==='string')return 'Trao cho người đưa thư'
 if(k==='tray'&&s.chosen)return cases.title()
 if(k==='pot'&&s.pot)return 'Nấu tiếp'
 if(k?.startsWith('plot')){
  let i=+k.at(-1),b=s.beds[i]
  if(i&&!s.extraBed)return 'Luống chưa mở'
  return b?mature(s,i)?tr('Thu hoạch'):b.wet==null?tr('Tưới'):'Đang lớn':'Gieo hạt'
 }
 return tr(points[k]?.[2]||'')
}
function hint(){
 const crew=orderedTeam(s)
 if(crew&&!s.docket.task&&!s.service&&(!s.carry||s.carry.id===crew.id)&&(!s.pot||s.pot.id===crew.id))return s.carry?'Trao canh · Giếng vườn':ui.goal==='wild'?'Hái '+recipes[crew.dish][1].toLowerCase()+' cho tổ thợ':'Tổ thợ · '+recipes[crew.dish][0]
 if(s.service){
  const m=inRoom[s.service.item]
  return s.carry?'Trao '+m.title+' · '+points[s.service.zone][2]:stopForFood(s)?'Hái '+recipes[m.ingredient][1].toLowerCase():'Về bếp · '+m.title
 }
 if(s.lesson===7&&s.recall)return s.recall.ready?'Đưa hơi canh về khay':'Nấu Canh Hồi Ảnh';if(s.docket.task)return rites[s.docket.task][1];return s.lesson<13?tr(lessons[s.lesson]):s.carry?tr('Trao canh')+' · '+tr(points[ui.goal][2]):ui.goal==='wild'?tr('Hái thêm nguyên liệu'):ui.goal==='mail'?tr('Xem thư hẹn'):name(ui.goal)}
function route(k,through=false){
 end()
 const to=locationFor(s,k)
 if(to==='mentor'&&!s.invited&&s.zoneId!=='mentor')return travel.walkRoom('mentor')
 if(to&&to!==s.zoneId&&barred(s,to))return notify(barred(s,to))
 walkTo=nav(s,k);dest=k
 if(through&&gates[k])approach=k
 if(!walkTo.length){dest=null;notify('Chưa có lối tới đây.')}
}
function use(k){
 if(s.naming)return nameBook()
 if(ui.menu||!k||locked()||ui.mode!=='play')return
 if(locationFor(s,k)!==s.zoneId)return route(k)
 if(gates[k]){
  const g=gates[k]
  if(Math.hypot(s.pos.x-g.x,s.pos.z-g.z)>1.84)return route(k,true)
  return travel.handle(k)
 }
 if(s.lesson<13&&k!==target()&&!extras[k])return route(target())
 const [x,z]=points[k]
 if(Math.hypot(s.pos.x-x,s.pos.z-z)>1.84)return route(k)
 halt()
 if(extras[k])return travel.handle(k)
 const deliver=k.startsWith('table')&&s.carry?.id&&s.visitors.some(v=>v.id===s.carry.id&&k==='table'+v.seat)
 if(k==='well'&&typeof s.carry?.id==='string'){
  if(Math.hypot(s.pos.x+6.399,s.pos.z-2.255)>.006){route(k);if(dest)approach=k;return}
  s.pos.a=PI
  if(atWell(api))return
 }
 if(s.carry?.room===k){
  if(Math.hypot(s.pos.x-x,s.pos.z-z-1.05)>.006){route(k);if(dest)approach=k;return}
  s.pos.a=PI
 }
 if(deliver||k==='pot'){
  const dz=deliver?.911:.884
  if(Math.hypot(s.pos.x-x-(deliver?0:.253),s.pos.z-z-dz)>.006){
   route(k)
   if(dest)approach=k
   return
  }
  s.pos.a=PI
 }
 if((s.docket.task||s.lesson===13)&&rules.use(k))return
 if(s.lesson<13)return lesson(api)
 if(k==='workshop')return api.design.clock()
 if(k==='plum'||k==='pine')return api.design.door(k)
 if(k==='pot')return cook()
 if(k==='mail'||k==='tray')return cases.open(k)
 if(s.chosen===28&&s.story[28]?.step===3&&['guide','market','desk'].includes(k)&&!s.story[28].seen.includes(k))return sketch(k)
 if(tokens(api,k))return
 if(k==='guide'||k==='seal')return talk(k,k==='guide'?'Người chèo đò':'Đèn sen',k==='guide'?'Hôm nay quán đã có người quen chưa?':'Bấc đèn đượm sáng. Lối ra vườn đang mở.')
 work(k)
}
function sketch(k){
 const site={
  guide:['Người chèo đò','Người đồng hành chẳng thấy lối đã nương theo nét chạm nổi trên bậc thang này để tìm tay vịn.'],
  market:['Cốc · Người bán','Tôi chê Khê vẽ mái nhà không giống. Rồi chính tôi treo nó ở cửa để khách biết chỗ rẽ!'],
  desk:['Tề Sương · Trợ giảng','Tôi đưa bản tô cho trẻ con. Hội vẽ gửi cho tôi, góc dưới vẫn còn chữ Khê.']
 }
 let f=s.story[28]
 const [who,line]=site[k]
 talk(k,who,line,[gold('sketch28','Áp sổ vào cảnh',()=>{
  if(!f.seen.includes(k)){f.seen.push(k);f.facts.push(who+' · '+line);s.rev++;store()}
  const left=Object.keys(site).filter(l=>!f.seen.includes(l))
  talk(k,'Lê Khê',left.length?'Khớp nét rồi. Xem thêm một góc khác nữa chăng?':'Cả ba nơi đều có người dùng bức họa của ta. Về bàn thôi, vẫn còn một bức họa muốn cho trợ lý xem.',[
   ...left.map(l=>btn('link'+l,points[l][2],()=>route(l))),
   gold('back28','Trở lại bàn',()=>route('tray'))])
 }),btn('ordinary','Việc ở đây',()=>k==='guide'?end():work(k))])
}
function renderHUD(){
 const lang=langChoice(),hud=$('hud')
 if(ui.mode==='create')return choose()
 if(ui.mode==='cover'){
  const desk=read()||read('prev'),road=currentRoad(),old=road||desk,slotsOnRoad=roadSlots()
  hud.innerHTML=`<div class="title frame"><div class="titleHead"><em>Tam Sinh Quán</em><h1><i>Trợ lý của</i>Mạnh Bà</h1></div><div class="rule">❖</div><div class="col">${old?gold('continue',road?'Tiếp tục · '+roadLabel(road):'Tiếp tục',()=>road?depart(road):resume(desk)):''}${btn('new','Chơi mới',()=>old?modal('Bắt đầu lại từ nhân gian?', '<p>Hành trình đang đi sẽ đổi khi bắt đầu. Bản tự lưu ở quán vẫn còn đến khi nhận việc. Các ô lưu tay được giữ nguyên.</p>'+row(gold('yes','Xác nhận',create),btn('no','Hủy',end))):create(),old?'':'primary')}${desk||slotsOnRoad.length||[1,2,3].some(k=>read(k))?btn('load','Tải',()=>slots(true)):''}${btn('prefs','Tùy chọn',settings)}${fallback()}</div></div><div class="top right">${lang}</div><div class="portraits">${btn('portraits','Sổ chân dung',()=>location.assign('./khach.html'))}</div>`
  return
 }
 const loc=venue[s.zoneId].title,title=hint()
 let key=[loc,ui.goal,title,nearest,name(nearest),s.rev,!!dest,config.lang,locked(),s.coin,s.lotus,s.stone].join('|')
 if(key===lastUI)return
 lastUI=key
 const tool=(id,t,fn)=>btn(id,t,fn,'tool')
 const navSvg='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#ffd98a" stroke="#84ffe4" stroke-width="1.2" d="M12 2l6.5 16.5L12 14.8l-6.5 3.7z"/></svg>'
 hud.innerHTML=`<div class="hudTop top">
  <div class="hudLeft row">
   <button id="hint" data-k="hint"><span><small>${s.lesson<3?loc:tr('Ngày')+' '+s.day+' · '+loc}</small><strong>${dest?tr('Đang đi')+' · '+tr(points[dest][2]):title}　›</strong></span></button>
   <button id="navArrow" data-k="navArrow" class="tool" hidden>${navSvg}<small></small></button>
  </div>
  <div class="hudRight col">
   <div class="hudTools row">${tool('map','Bản đồ',map)}${tool('bag','Túi',bag)}${tool('recipes','Sổ nấu ăn',recipeBook)}${tool('tasks','Khách & Việc',guestTasks)}${tool('log','Sổ',journal)}${tool('pause','Nghỉ',pause)}</div>
   <button id="wallet" data-k="wallet" class="walletPill" title="${tr('Tiền âm phủ')}">${pouchIcon()}<b>${s.coin}</b><small>${tr('Tiền âm phủ')}</small><span class="wSep">·</span>${token(1)}<b>${s.lotus}</b><span class="wSep">·</span>${token(2)}<b>${s.stone}</b></button>
  </div>
 </div>
 ${nearest&&!dest&&!locked()?`<button id="act" data-k="use" class="primary">E　${gates[nearest]?'Qua cửa · '+name(nearest):s.lesson<13?tr('Tương tác'):name(nearest)}</button>`:''}
 ${s.lesson===13?`<div id="status">${tr(s.door?'Mở cửa':'Ngừng nhận')} · ${s.served} ${tr('lượt')} · ${s.coin} ${tr('đồng')}</div>`:''}`
 handlers.hint=()=>route(ui.goal);handlers.navArrow=()=>route(ui.goal);handlers.wallet=bag;handlers.use=()=>use(nearest)
 updateNavArrow()
}
function updateNavArrow(){
 const el=$('navArrow')
 if(!el)return
 if(ui.mode!=='play'||!ui.goal||ui.menu||locked()){el.hidden=true;return}
 const goalZone=locationFor(s,ui.goal)
 const door=goalZone&&doorPath(s.zoneId,goalZone)?.[0]
 const targetKey=door||ui.goal
 const pt=points[targetKey]
 if(!pt){el.hidden=true;return}
 const dx=pt[0]-s.pos.x,dz=pt[1]-s.pos.z,dist=Math.hypot(dx,dz)
 const yaw=s.pos.yaw||0
 const right=dx*cos(yaw)-dz*sin(yaw)
 const fwd=-dx*sin(yaw)-dz*cos(yaw)
 const deg=dist<.25?0:Math.atan2(right,fwd)*180/PI
 el.hidden=false
 const svg=el.querySelector('svg')
 if(svg)svg.style.transform=`rotate(${deg.toFixed(1)}deg)`
 const distEl=el.querySelector('small')
 if(distEl)distEl.textContent=dist<.8?tr('Gần đây'):Math.round(dist)+'m'
 const lbl=tr(points[targetKey]?.[2]||'')
 el.setAttribute('aria-label',lbl)
 el.title=lbl
}
// Reserve full character silhouettes, central safe zone, and all HUD/touch controls before placing world labels.
function occupied(){
 const boxes=[]
 for(const el of document.querySelectorAll('#hint,#navArrow,.hudTools,#wallet,#hud .top:not(.hudTop),#act,#status,#stick,#popup')){
  const r=el.getBoundingClientRect()
  if(r.width&&r.height)boxes.push(r)
 }
 if(ui.mode==='play'){
  boxes.push({
   left:innerWidth*.36,
   right:innerWidth*.64,
   top:innerHeight*.24,
   bottom:innerHeight*.74
  })
 }
 for(const m of Object.values(stage.models)){
  if(!m.root.visible)continue
  const {x,y,z}=m.head.getWorldPosition(m.head.position.clone())
  const pt=stage.screen(x,y,z),high=stage.screen(x,y+.32,z)
  const root=m.root.position
  const foot=stage.screen(root.x,root.y,root.z)||stage.screen(x,Math.max(0,y-1.45),z)
  if(!pt||!high)continue
  const h=Math.abs(pt[1]-high[1])
  const bot=foot?Math.max(foot[1],pt[1]+h*2.6):pt[1]+h*3.2
  const halfW=Math.max(h*1.15,(bot-(pt[1]-h))*.26)
  boxes.push({left:pt[0]-halfW,right:pt[0]+halfW,top:pt[1]-h,bottom:bot+h*.2})
 }
 return boxes
}
function placePin(pin,pt,boxes,npc){
 const w=pin.offsetWidth*.5,h=pin.offsetHeight*.5,pad=10,gap=8
 const x=clamp(pt[0],w+pad,innerWidth-w-pad),y=clamp(pt[1]-(npc?h+6:0),h+pad,Math.max(h+pad,innerHeight-84))
 const fits=(a,b)=>a-w>=pad&&a+w<=innerWidth-pad&&b-h>=pad&&b+h<=innerHeight-pad&&!boxes.some(r=>r.right+gap>a-w&&r.left-gap<a+w&&r.bottom+gap>b-h&&r.top-gap<b+h)
 const options=[[x,y]]
 const leftRail=Math.max(w+pad,Math.min(innerWidth*.35-w-gap,w+20))
 const rightRail=Math.min(innerWidth-w-pad,Math.max(innerWidth*.65+w+gap,innerWidth-w-20))
 const primaryRail=pt[0]>=innerWidth*.5?rightRail:leftRail
 const secondaryRail=pt[0]>=innerWidth*.5?leftRail:rightRail
 for(const rx of [primaryRail,secondaryRail]){
  for(const dy of [0,36,-36,72,-72,108,-108,144,-144])options.push([rx,clamp(y+dy,h+pad,innerHeight-h-pad)])
 }
 const dockX=innerWidth-w-14
 for(let k=0;k<7;k++)options.push([dockX,innerHeight-96-h-k*44])
 for(let k=0;k<4;k++)options.push([clamp(dockX-w*2-18,w+pad,innerWidth-w-pad),innerHeight-34-h-k*44])
 for(const [bx,by] of [[innerWidth*.5,innerHeight*.79],[innerWidth*.5,innerHeight*.85],[leftRail,innerHeight*.8],[x,innerHeight*.19],[primaryRail,innerHeight*.19]]){
  options.push([clamp(bx,w+pad,innerWidth-w-pad),clamp(by,h+pad,innerHeight-h-pad)])
 }
 for(const r of boxes){
  if(r.right+gap<=x-w||r.left-gap>=x+w||r.bottom+gap<=y-h||r.top-gap>=y+h)continue
  const rx=clamp(r.right+w+gap+2,w+pad,innerWidth-w-pad),lx=clamp(r.left-w-gap-2,w+pad,innerWidth-w-pad)
  options.push([rx,y],[lx,y],[x,r.top-h-gap-2],[x,r.bottom+h+gap+2],[rx,r.bottom+h+gap+2],[lx,r.bottom+h+gap+2],[rx,r.top-h-gap-2],[lx,r.top-h-gap-2])
 }
 for(const [a,b] of options){
  if(!fits(a,b))continue
  boxes.push({left:a-w,right:a+w,top:b-h,bottom:b+h})
  pin.style.left=Math.round(a)+'px'
  pin.style.top=Math.round(b)+'px'
  return true
 }
 return false
}
function xBehind(g,p){return (g.x-p.x)*sin(p.yaw)+(g.z-p.z)*cos(p.yaw)>.12}
function markers(){
 updateNavArrow()
 const layer=$('pins')
 if(ui.menu||ui.mode!=='play'||locked()){
  layer.innerHTML=''
  if(ui.menu?.line){
   let [a,b]=points[ui.menu.who]||[s.pos.x,s.pos.z]
   const mentor=ui.menu.who==='mentor'
   if(mentor&&s.zoneId==='dining'){a=-1.41;b=-4.66}
   if(mentor&&s.zoneId==='kitchen'){a=-4.41;b=-4.78}
   const seated=ui.menu.who==='tray'||ui.menu.who?.startsWith('table')
   const pet=ui.menu.who==='tray'&&[16,18,20].includes(s.chosen)
   const witness=s.chosen===28&&s.story[28]?.step===3
   const pt=pet?[innerWidth*.726,innerHeight*.217]:witness&&ui.menu.who==='market'?stage.screen(7.142,1.907,-.568):witness&&ui.menu.who==='desk'?stage.screen(4.351,1.922,2.133):stage.screen(a,seated?1.5:1.91,b-(seated?.89:0))
   const aside=innerWidth/innerHeight>1.48&&(seated||mentor)&&!pet&&s.chosen!==23
   const speech=$('bubble')
   speech.classList.toggle('aside',aside)
   const bw=speech.offsetWidth,bh=speech.offsetHeight,half=bw/2+12
   const panelRect=$('modal').querySelector('.panel')?.getBoundingClientRect()
   const popRect=$('popup').getBoundingClientRect()
   const rightPanel=panelRect&&panelRect.width&&panelRect.left>innerWidth*.42&&panelRect.height>innerHeight*.45
   const maxRight=rightPanel?Math.max(half,panelRect.left-half):innerWidth-half
   const x=(pt?.[0]||innerWidth/2)+(aside?half+innerHeight*.195:0)
   const cx=clamp(x,half,maxRight)
   const minY=bh*1.17+10
   const bottomLimit=panelRect&&panelRect.height&&!rightPanel&&panelRect.top>minY-bh*.15?panelRect.top-10+bh*.15:innerHeight-12+bh*.15
   const maxY=Math.max(minY,Math.min(innerHeight*.47,bottomLimit))
   let cy=clamp(aside?innerHeight*.374:(pt?.[1]||95),minY,maxY)
   if(popRect.width&&popRect.height){
    const bTop=cy-bh*1.15,bBot=cy-bh*.15+(aside?0:7),bLeft=cx-bw/2,bRight=cx+bw/2
    if(bRight+6>popRect.left&&bLeft-6<popRect.right&&bBot+6>popRect.top&&bTop-6<popRect.bottom){
     const abovePop=popRect.top-10+bh*.15,belowPop=popRect.bottom+10+bh*1.15
     if(abovePop>=minY)cy=abovePop
     else if(belowPop<=maxY)cy=belowPop
    }
   }
   speech.style.left=Math.round(cx)+'px'
   speech.style.top=Math.round(cy)+'px'
  }
  return
 }
 const p=s.pos
 let allowed=s.lesson<13?[target()]:Object.keys(points).filter(k=>(k!=='well'||s.gifts?.[2])&&(k!=='pair'||s.gifts?.[9])&&k!=='water'&&(k!=='pine'||s.rooms[1].open)&&(k!=='workbench'||s.story[26]?.end)&&(k!=='archive'||s.story[25]?.branch===1)&&(k!=='privateDoor'||s.story[25]?.branch===2)&&(k!=='forest'||s.story[17]?.end)&&(k!=='bean'||s.story[20]?.branch===1)&&!(k==='table1'&&!s.extraTable))
 let list=new Set([...allowed,...venue[s.zoneId].doors])
 let rows=[...list].filter(k=>locationFor(s,k)===s.zoneId).map(k=>{
  let [x,z]=points[k],dist=Math.hypot(p.x-x,p.z-z)
  const dot=((x-p.x)*sin(p.a)+(z-p.z)*cos(p.a))/(dist||1)
  return {k,dist,score:dist-.47*dot-(k===ui.goal?.35:0),dot}
 }).sort((a,b)=>a.score-b.score)
 nearest=rows.find(o=>o.k===focusPoint&&o.dist<1.84)?.k||rows.find(o=>o.k===ui.goal&&o.dist<1.21)?.k||rows.find(o=>o.dist<1.84&&(o.dot>-.32||!gates[o.k]&&o.dist<1.23))?.k||''
 const active=[],deferred=[]
 let boxes
 if(!dest)for(let {k,dist,dot} of rows){
  if(gates[k]&&(dot<-.35||(xBehind(gates[k],p)&&dist<2.48)))continue
  if(dist>4.4&&!(k===ui.goal&&dist<8))continue
  let [x,z]=points[k],npc=['mentor','guide','market','jade','tray','table0','table1'].includes(k)
  
  const pt=stage.screen(x,riser(s.zoneId,z)+(npc?2.05:k.startsWith('plot')?1.1:1.48),z-(npc&&k!=='guide'&&k!=='mentor'?.66:0))
  if(!pt||pt[0]<30||pt[0]>innerWidth-30||pt[1]<-65||pt[1]>innerHeight-45)continue
  const id='pin'+k
  let pin=$(id)
  if(!pin){pin=document.createElement('button');pin.id=id;pin.dataset.k=id;layer.append(pin)}
  pin.className='pin'+(k===nearest?' live':'')
  const text=gates[k]?'◈ '+points[k][2]:(npc?'•••  ':'☞  ')+(s.lesson<13?tr(points[k][2]):name(k))
  if(pin.textContent!==text)pin.textContent=text
  handlers[id]=()=>dist<=1.84?use(k):route(k,!!gates[k])
  boxes??=occupied()
  if(!placePin(pin,pt,boxes,npc)){
   pin.style.visibility='hidden';deferred.push(pin);continue
  }
  pin.style.visibility=''
  active.push(pin)
  if(active.length===3)break
 }
 for(let el of [...layer.children])if(!active.includes(el)&&!deferred.includes(el))el.remove()
}
let lastStep=0
function move(dt){
 if(dt<=0)return
 let p=s.pos
 let h=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+joy[0]
 let v=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0)+joy[1]
 p.yaw+=dt*((keys.r?1:0)-(keys.q?1:0))*1.6
 let going=!!(v||h)
 if(going){focusPoint=null;approach=null;walkTo=[];dest=null}
 let dx=h*cos(p.yaw)+v*sin(p.yaw),dz=v*cos(p.yaw)-h*sin(p.yaw)
 let dist=Math.hypot(dx,dz),speed=keys.shift||Math.hypot(...joy)>.91?3.45:2.25
 if(dest){
  speed=3.24
  while(walkTo.length&&!walkTo[0][2]&&Math.hypot(walkTo[0][0]-p.x,walkTo[0][1]-p.z)<(walkTo.length===1?.004:.027))walkTo.shift()
  if(walkTo[0]?.[2]){
   const door=walkTo.shift()[2]
   if(!changeRoom(s,door)){halt();return}
   atDoor();sound.tap();store()
   notify(venue[s.zoneId].title)
   return
  }
  if(walkTo.length){
   dx=walkTo[0][0]-p.x;dz=walkTo[0][1]-p.z;dist=Math.hypot(dx,dz)
   speed=Math.min(speed,dist/dt)
   }else{
   if(['pine','plum'].includes(dest))p.yaw=1.47
   else p.yaw=['bridge','gate'].includes(dest)?PI:0
   p.a=['bridge','gate'].includes(dest)?0:PI;focusPoint=dest;dest=null;store()
   if(approach){
    const k=approach;approach=null
    use(k);return
   }
  }
 }
 let gone=0
 if(dest&&dist>.0001&&walkTo.length&&dist>.53){
  const aim=Math.atan2(-dx,-dz)-p.yaw
  p.yaw+=Math.atan2(sin(aim),cos(aim))*(1-Math.exp(-dt*4))
 }
 if(dist>.0001){
  let x=p.x,z=p.z,xx=x+dx/dist*speed*dt,zz=z+dz/dist*speed*dt
  if(legal(s,xx,zz)){p.x=xx;p.z=zz}
  else if(legal(s,xx,z))p.x=xx
  else if(legal(s,x,zz))p.z=zz
  gone=Math.hypot(p.x-x,p.z-z)
  let turn=Math.atan2(dx,dz)-p.a;p.a+=Math.atan2(sin(turn),cos(turn))*(1-Math.exp(-dt*16))
  if(gone<.0001&&dest){standing+=dt;if(standing>.28){halt();standing=0}}
  else standing=0
 }
 ui.phase+=gone/(1.07+.35*clamp((speed-1.5)/1.5));ui.speed=mix(ui.speed,gone/dt,1-Math.exp(-dt*17))
 if(ui.phase-lastStep>.5){sound.step();lastStep=ui.phase}
}
function stepFrame(dt){
 ui.t+=dt
 if(ui.t>popUntil)$('popup').textContent=''
 if(ui.mode==='play'){
  if(!ui.menu&&!locked()){
   move(dt);const prevTicket=s.latestTicket
   if(tick(s,dt)||ui.t-saveAt>4)store()
   if(s.latestTicket!==prevTicket){
    let v=s.visitors.find(a=>a.id===s.latestTicket)
    if(v)notify('Mẫn Tín · '+points['table'+v.seat][2]+' gọi '+recipes[v.dish][0])
   }
  }
  if(s.docket.walking){
   s.docket.elapsed+=dt
   const centre=s.docket.task==='depart'?-3.59:3.3
   s.pos.x=mix(s.pos.x,centre+.394,clamp(dt*2.5));s.pos.z=Math.min(7.606,s.pos.z+dt*1.38);s.pos.a=0;ui.phase+=dt*1.12
   if(s.docket.elapsed>=7.5){
    const crossing=s.docket.task==='depart'
    if(act('duty',['cross'])){s.pos.z=4.21;s.pos.a=PI;s.pos.yaw=0;store();sound.bell();notify(crossing?'Đã qua cầu · Sổ đã ghi':'Vô Thường đã nhận người · Sổ đã ghi')}
   }else if(ui.t-saveAt>1)store()
  }
  document.body.classList.toggle('escort',!!s.docket.walking||ui.fx==='sip'||ui.fx==='roomGive')
  if(ui.fx){
   ui.fxTime+=dt
   if(ui.fxTime>=deadTime){let done=delayed;ui.fx='';delayed=null;done?.()}
  }
  points.mentor=s.lesson>=3?[-4.41,-4.78,'Mạnh Bà']:[-.94,2.38,'Mạnh Bà'];ui.goal=target()
  ui.route=walkTo;renderHUD()
 }
 $('veil').style.backgroundColor=ui.fx==='faint'?'rgba(13,9,19,'+clamp(1.65-ui.fxTime*.83)+')':ui.fx==='sleep'?'rgba(13,9,19,'+Math.abs(sin(PI*ui.fxTime/deadTime))+')':''
 if(ui.crossAt!==undefined&&ui.t-ui.crossAt<.36)$('veil').style.backgroundColor='rgba(11,12,28,'+(.81*(1-(ui.t-ui.crossAt)/.36))+')'
 stage.update(s,ui,dt);markers()
 if(sound.ctx&&sound.rain&&sound.wind){
  let volume=config.ambient*(ui.menu?.45:1),rain=venue[ui.room||s.zoneId]?.floor===0
  sound.rain.gain.setTargetAtTime(volume*(rain?.081:.017),sound.ctx.currentTime,.24)
  sound.wind.gain.setTargetAtTime(volume*(rain?.162:.06),sound.ctx.currentTime,.26)
 }
}
function loop(stamp){
 let dt=clamp((stamp-prev)/1000,.001,.075);prev=stamp
 stepFrame(dt)
 requestAnimationFrame(loop)
}
addEventListener('resize',()=>ui.menu?.hob?.align())
let lastPress=0
function press(el){
 if(!el||el.disabled||locked()||!stage||performance.now()-lastPress<115)return
 if(ui.menu&&!el.closest('#modal'))return
 wakeSound(true)
 lastPress=performance.now();handlers[el.dataset.k]?.()
}
document.addEventListener('click',e=>press(e.target.closest('button')))
document.addEventListener('change',e=>{
 if(e.target.id==='language'){config.lang=e.target.value;preferences();lastUI='';if(ui.menu)settings();renderHUD()}
})
document.addEventListener('input',e=>{let k=e.target.dataset.pref;if(k){config[k]=+e.target.value;preferences()}})
addEventListener('keydown',e=>{
 if(!stage||locked()||e.target.matches('select,input,textarea'))return
 wakeSound(true)
 const k=e.key.toLowerCase()
 if(k==='escape'){if(s.naming)return;if(ui.menu)end();else if(ui.mode==='play')pause();else if(ui.mode==='create')cover();return}
 if(ui.menu){
  if(ui.menu.build&&['arrowup','arrowdown','arrowleft','arrowright','r'].includes(k)){
   const id={arrowup:'north',arrowdown:'south',arrowleft:'west',arrowright:'east',r:'rotateItem'}[k]
   press($('modal').querySelector('[data-k='+id+']'));e.preventDefault();return
  }
  if(k==='tab'){
   let focus=[...$('modal').querySelectorAll('button:not(:disabled),input,select,textarea')]
   let next=focus.indexOf(document.activeElement)+(e.shiftKey?-1:1);focus[(next+focus.length)%focus.length]?.focus();e.preventDefault()
  }
  if(!e.repeat&&/^[1-9]$/.test(k))press($('modal').querySelectorAll('button:not([data-k="dismiss"]):not(:disabled)')[+k-1])
  return
 }
 if(ui.mode!=='play')return
 keys[k]=true
 if(e.repeat)return
 if(k==='e')press($('act'))
 if(k==='c')s.pos.yaw=0
 if(k==='m')map()
 if(k==='j')journal()
 if(k==='i')bag()
 if(k==='n')recipeBook()
 if(k==='v')guestTasks()
})
addEventListener('keyup',e=>delete keys[e.key.toLowerCase()])
addEventListener('blur',()=>{halt();if(ui.mode==='play')store()})
addEventListener('pagehide',()=>{if(ui.mode==='play')store()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){halt();try{sound.ctx?.suspend?.()?.catch?.(()=>{})}catch{}}else wakeSound(false)})
const world=$('world')
const dropWorld=e=>{
 if(!grab||(e&&e.pointerId!==grab[0]))return
 const id=grab[0];grab=null
 try{if(world.hasPointerCapture?.(id))world.releasePointerCapture(id)}catch{}
}
world.onpointerdown=e=>{
 if(!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return
 wakeSound(true)
 grab=[e.pointerId,e.clientX]
 try{world.setPointerCapture(e.pointerId)}catch{}
}
world.onpointermove=e=>{
 if(!grab||e.pointerId!==grab[0])return
 let dx=e.clientX-grab[1];grab[1]=e.clientX
 if(ui.mode==='create')ui.spin+=dx*.017
 if(ui.mode==='play')s.pos.yaw-=dx*.006
}
world.onpointerup=dropWorld
world.onpointercancel=dropWorld
world.onlostpointercapture=()=>{grab=null}
const stick=$('stick')
const dropStick=e=>{
 if(stickId===null||(e&&e.pointerId!==stickId))return
 const id=stickId;stickId=null;joy=[0,0];stick.firstChild.style.transform='none'
 try{if(stick.hasPointerCapture?.(id))stick.releasePointerCapture(id)}catch{}
}
stick.onpointerdown=e=>{
 if(!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return
 wakeSound(true)
 stickId=e.pointerId
 try{stick.setPointerCapture(e.pointerId)}catch{}
 stick.onpointermove(e)
}
stick.onpointermove=e=>{
 if(stickId===null||e.pointerId!==stickId)return
 let r=stick.getBoundingClientRect()
 if(!r.width||!r.height)return
 let x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2,d=Math.max(Math.hypot(x,y),38)
 joy=[x/d,y/d];stick.firstChild.style.transform=`translate(${joy[0]*33}px,${joy[1]*33}px)`
}
stick.onpointerup=dropStick
stick.onpointercancel=dropStick
stick.onlostpointercapture=()=>{stickId=null;joy=[0,0];stick.firstChild.style.transform='none'}
addEventListener('pointerup',e=>{dropWorld(e);dropStick(e)})
addEventListener('pointercancel',e=>{dropWorld(e);dropStick(e)})
try{
 preferences();stage=await createView($('world'))
 const gl=stage.r.getContext()
 const dbg=gl.getExtension('WEBGL_debug_renderer_info')
 const webglRenderer=String((dbg&&gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))||gl.getParameter(gl.RENDERER)||'')
 const isSwiftShader=/swiftshader/i.test(webglRenderer)
 if(isSwiftShader)console.warn('[WebGL RENDERER]',webglRenderer)
 else console.info('[WebGL RENDERER]',webglRenderer)
 if(location.hash==='#nhan-viec'&&read()?.naming){
  history.replaceState(null,'','./')
  resume(read())
 }else renderHUD()
 window.quan={sample:()=>({...structuredClone(s),mode:ui.mode,lodgers:ui.lodgers,where:ui.room,menu:ui.menu?.title,goal:ui.goal,near:nearest,fx:ui.fx,dest,residentCases:[...stage.visitors.keys()],textures:stage.r.info.memory.textures,triangles:stage.r.info.render.triangles,draws:stage.r.info.render.calls,coins:s.coin,recipesLearned:s.recipesLearned||[],tourDone:!!s.tourDone,webglRenderer,isSwiftShader})}
 if(captureMode){
  stepFrame(0);$('loading').hidden=true
  window.__step=(dt=1/30)=>{stepFrame(clamp(dt,0,.2))}
 }else{
  stepFrame(1/60);prev=performance.now()
  requestAnimationFrame(loop);$('loading').hidden=true
 }
 performance.mark('ready')
}catch(e){$('loadtext').textContent=e.message;throw e}
