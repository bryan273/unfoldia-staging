import {orderedTeam} from './team.js'
import {lunchSlip} from './staffMeal.js'
import {station} from './hearth.js'
import {whenDue,tokens} from './tokens.js'
import {address,welcome,recipes,points,bySeat,regulars,available,mature} from './day.js'
import {elixirMeta,ritualMeta} from './kitchen.js'
import {zones} from './property.js'
import {rooms as venue,locationFor,locked as zoneLocked} from './estate.js'
import {tasks as rites,nights,verdict,sealed,occupied} from './souls.js'
import {menu as inRoom} from './roomMeal.js'
import {btn,gold,row,grid,plant,icon,counter,token,tr,safe} from './ui.js'
export const labels={welcome:'Chờ gọi món',arrival:'Đang đến',ordered:'Đã gọi món',eating:'Đang ăn',payment:'Chờ trả tiền',leaving:'Đã trả tiền'}
export const funds=s=>`<div class="fundsBar">${row(counter(0,s.coin,tr('Tiền âm phủ')),counter(1,s.lotus,tr('Công Đức')),counter(2,s.stone,tr('Linh Thạch')))}</div>`
const pct=(n,m)=>Math.max(0,Math.min(100,Math.round(100*n/(m||1))))
const meter=(n,m,tone='')=>`<span class="gaugeBar ${tone}"><i style="width:${pct(n,m)}%"></i></span>`
export function services(api){
 const {modal,end,talk,act,notify,route,fx,sound}=api
 const get=()=>api.state
 function back(){return btn('close','Đóng',end)}
 function shop(type='seed',i=0,n=1){
  const s=get(),sell=type==='sell',seed=type==='seed',price=sell||seed?2:3
  const count=sell?Math.min(s.bag[i],6-s.sales[i]):s.stock[i]
  const capCount=sell?6:5
  const heading={seed:'Hạt giống',buy:'Nguyên liệu',sell:'Thu mua'}
  function commit(){
   if(n>count||(!sell&&price*n>s.coin))return
   modal('Dược Các',`<div class="card apothecaryPick">${plant(i)}<div><b>${sell?'Bán':'Mua'} ${n} × ${seed?'gói giống ':''}${tr(recipes[i][1])}</b><small>${n*price} ${tr('đồng')}</small></div></div>`+
    row(gold('confirm','Xác nhận',()=>{if(act('trade',[i,n,type])){sound.tap();notify((sell?'Đã bán ':'Đã mua ')+n+' × '+recipes[i][1]);shop(type,i)}}),btn('cancel','Hủy',()=>shop(type,i,n))),{who:'market',layout:'laws shopBoard'})
  }
  const drawer=recipes.map(([dish,name],j)=>{
   if(!available(s,j))return ''
   const avail=sell?s.bag[j]:s.stock[j]
   const unit=sell?Math.min(s.bag[j],6-s.sales[j]):s.stock[j]
   return btn('item'+j,plant(j)+`<span class="drawerMeta"><b>${tr(name)}</b><small>${seed?'Hạt · ':''}${price} ${tr('đồng')} · ${sell?'Có':'Còn'} ${unit}</small>${meter(avail,capCount,unit?'':'empty')}</span>`,()=>shop(type,j),'drawerCard '+(i===j?'selected':''))
  }).join('')
  modal('Dược Các',
   `<div class="shopHead">${counter(0,s.coin,tr('đồng'))}${back()}</div>`+
   `<div class="shopTabs">${row(...['seed','buy','sell'].map((k,j)=>btn(k,['Mua hạt','Mua nguyên liệu','Bán'][j],()=>shop(k,i),type===k?'selected':'')))}</div>`+
   `<div class="grid shopGrid">${drawer}</div>`+
   `<div class="card apothecaryPick">${plant(i)}<div class="grow"><b>${tr(heading[type])} · ${tr(recipes[i][1])}</b><small>${seed?'Gieo rồi tưới, mỗi luống cho ba phần.':sell?'Nhận tối đa 6 phần mỗi loại mỗi ngày.':'Dùng ngay trong bếp.'} ${sell?'Có thể bán':'Còn'} ${count}</small>${meter(count,capCount,count?'':'empty')}</div></div>`+
   `<div class="shopQty">${row(btn('minus','−',()=>shop(type,i,n-1),'',n<=1),'<span class="qtyPill">× '+n+'</span>',btn('plus','+',()=>shop(type,i,n+1),'',n>=count),gold('checkout',`${tr(sell?'Bán':'Mua')} · ${price*n} ${tr('đồng')}`,commit,n>count||(!sell&&s.coin<price*n)))}</div>`+
   (n>count?'<small>Đã hết hàng hoặc chạm giới hạn thu mua.</small>':!sell&&s.coin<price*n?'<small>Chưa đủ tiền. Có thể hái miễn phí ven bờ vườn.</small>':''),
   {who:'market',layout:'laws shopBoard'})
 }
 function work(k){
  const s=get()
  if(k==='market')return talk(k,'Diệp Chi','Hạt giống rẻ hơn một đồng. Mua xong nhớ về luống đất phía tây, gieo rồi tưới một lượt.',[gold('browse','Xem hàng',()=>shop())])
  if(k==='jade')return talk(k,'Lục Nghiên',s.lens?'Gương đã sáng. Mỗi lần tìm vật chứng, hãy nhìn theo vệt ngọc mà đi.':s.stone?'Cạnh ngọc vừa khít rãnh trên gương. Con thử tự tay lắp vào xem.':'Ta còn giữ một mảnh Linh Thạch. Lắp vào gương sẽ soi tỏ những sợi duyên mờ nơi xa.',s.lens?[]:[
   gold('gem',token(2)+(s.stone?' Lắp Linh Thạch':' Nhận Linh Thạch'),()=>{const use=!!s.stone;act(use?'socket':'stone');if(use){end();sound.bell();notify('Gương đã soi được vật ở xa')}else work(k)})])
  if((k==='archive'||k==='privateDoor')&&s.story[25]?.end){
   const keys=[4,5,21,25],entries=['Khế làng · Dấu bấm đôi','Nhà in · Dấu khóa','Túi thư · Chuyển sai kho','Lịch trực · Dấu cũ của trợ lý']
   const count=keys.filter(id=>s.story[id]?.end).length
   function open(index=-1){
    let f=s.story[keys[index]]
    let evidence=f?.facts.find(v=>v.startsWith('Kho địa phủ'))
    modal(points[k][2]+' · '+count+' / 4','<p>'+(k==='archive'?'Phán Quan đã nhận chứng cứ gốc.':'Vô Thường đã đóng cửa ngoài. Chỉ đọc bản lược tên.')+'</p>'+
     meter(count,4)+
     grid(...keys.map((id,i)=>btn('key'+id, s.story[id]?.end?entries[i]:'Chưa mở · '+id,()=>open(i),i===index?'selected':'',!s.story[id]?.end)))+
     (evidence?'<div class="postscript">'+safe(evidence)+'</div>':'')+
     (count===4?(s.crossChecked?'<div class="postscript">Mạnh Bà · Dấu là của con. Nhưng người dùng nó hôm ấy có phải con không? Hãy để trống dòng kết luận cho đến khi biết.</div>':gold('cross','So bốn dấu',()=>{s.crossChecked=true;s.rev++;api.store();sound.bell();open()})):'<small>Xem các thư của Dư Lan, Từ Nham, Triệu Thư và Lương Hựu vào ngày lẻ.</small>')+back(),{layout:'laws'})
   }
   return open()
  }
  if(k==='forest'&&s.story[17]?.end)return modal('Lối rừng sau vườn',`<div class="card">${plant(1)}<div><b>Rễ Khương Hồn trên sườn khô</b><small>Men theo những dấu đá Hòa đã đặt. Đào hai rễ Khương Hồn nơi sườn khô, chừa lại mầm cho ngày mai.</small></div></div>`+row(gold('herbs',s.story[17].picked===s.day?'Đã hái hôm nay':'Rễ Khương Hồn · +2',()=>{if(act('herbs')){fx('reap');end();notify('Đã cất hai phần Rễ Khương Hồn vào túi')}},s.story[17].picked===s.day),back()))
  if(k==='bean')return modal('Hạt đậu đá','<p>Hạt vẫn giữ cánh cửa mở. Mặt đá đã mòn đi một chút vì những bàn chân qua lại.</p>'+back())
  if(k==='wild')return modal('Bờ cỏ sau vườn','<small>Hái đủ để nấu, chừa lại cây non. Tối đa 2 phần mỗi loại từ bãi này.</small>'+
   `<div class="grid shopGrid">${recipes.map((r,i)=>available(s,i)?btn('gather'+i,plant(i)+`<span class="drawerMeta"><b>${tr(r[1])}</b><small>Trong túi ${s.bag[i]} / 2</small>${meter(Math.min(2,s.bag[i]),2,s.bag[i]>=2?'full':'')}</span>`,()=>{if(act('gather',i)){fx('reap');notify('+1 '+r[1]);work(k)}},'drawerCard',s.bag[i]>=2):'').join('')}</div>`+back(),{layout:'board'})
  if(k.startsWith('plot')){
   const i=+k.at(-1),b=s.beds[i]
   if(i&&!s.extraBed)return notify('Giao hai phần Liên Tâm Âm Giới ở bảng việc để mở luống này.')
   const garden=(key,value,text)=>{if(act(key,value)){fx(key);end();notify(text)}}
   const elapsed=b?.wet!=null?Math.min(18,Math.max(0,Math.floor(s.clock-b.wet))):0
   return modal(points[k][2],!b?'<small>Chọn một gói hạt trong túi. Mua hạt ở Dược Các bên kia sân.</small>'+
    `<div class="grid shopGrid">${recipes.map((r,j)=>available(s,j)?btn('sow'+j,plant(j)+`<span class="drawerMeta"><b>${tr('Gieo')} ${tr(r[1])}</b><small>${s.seeds[j]} gói</small></span>`,()=>garden('sow',[i,j],'Hạt đã xuống đất. Tưới một lần để nảy mầm.'),'drawerCard',!s.seeds[j]):'').join('')}</div>`+
    row(btn('walkMarket','Tới Dược Các',()=>route('market')),back()):
    `<div class="card apothecaryPick">${plant(b.seed)}<div class="grow"><b>${tr(recipes[b.seed][1])}</b><small>${mature(s,i)?'Đã chín · Sẵn sàng thu hoạch':b.wet==null?'Đất còn khô · Cần tưới nước':'Cây đang lớn · '+Math.ceil(18-elapsed)+' giây'}</small>${b.wet!=null?meter(elapsed,18,mature(s,i)?'full':''):''}</div></div>`+
    row(mature(s,i)?gold('reap','Thu hoạch',()=>garden('reap',i,'+3 '+recipes[b.seed][1])):b.wet==null?gold('wet','Tưới',()=>garden('wet',i,'Đất đã ẩm. Cây chín sau 18 giây trong quán.')):'',back()),{layout:'clear'})
  }
  if(k==='jobs'){
   const lotusSlip=`<div class="tagCard"><em>Dược Các · Mùa Liên Tâm</em><b>Giao 2 phần Liên Tâm Âm Giới</b><small>Nhận 5 đồng và mở luống trúc phía tây.</small><div class="card">${plant(0)}<div class="grow"><b>${s.job===2?'Đã giao · Luống trúc đã mở':s.bag[0]+' / 2 phần'}</b>${meter(s.job===2?2:Math.min(2,s.bag[0]),2)}</div></div>${s.job===2?'':gold('job',s.job?'Giao Liên Tâm':'Nhận việc',()=>{if(act('job')){end();notify(s.job===1?'Đã ghi vào sổ':'Đã mở luống trúc · +5 đồng')}},s.job===1&&s.bag[0]<2)}</div>`
   const crewCard=lunchSlip(api)?`<div class="tagCard"><em>Tổ sửa giếng · Tần Nhài</em>${lunchSlip(api)}</div>`:''
   const kiteCard=s.story[14]?.end?`<div class="tagCard"><em>Sân trước · Tống Kỳ</em><b>Diều giấy</b><small>${s.story[14].kiteMade?'Diều đã lên gió. Nhìn về phía cổng.':'Ghép 3 bước rồi thả diều nhận 4 đồng.'}</small>${meter(s.story[14].kiteMade?3:(s.story[14].built||0),3)}${s.story[14].kiteMade?'':gold('kite',['Gác hai nan chéo','Bồi giấy lên khung','Buộc đuôi, thả diều · +4 đồng'][s.story[14].built||0],()=>{if(act('kite',s.story[14].built||0)){sound.tap();work('jobs')}})}</div>`:''
   const woodCard=s.story[2]?.branch===2&&s.day>s.story[2].closedDay&&!s.story[2].delivered?`<div class="tagCard"><em>Tần Nhài · Đội sửa giếng</em><b>Hai phần Rễ Khương Hồn · +7 đồng</b>${meter(Math.min(2,s.bag[1]),2)}${gold('wood','Giao hai phần Rễ Khương Hồn · +7 đồng',()=>{if(act('wood')){end();notify('Tổ thợ đã nhận Rễ Khương Hồn.')}} ,s.bag[1]<2)}</div>`:''
   const meetCard=(whenDue(s)||s.gifts?.[13])?`<div class="tagCard"><em>Thư &amp; Hẹn</em><b>Hà Thắm · Người đưa thư</b>${whenDue(s)?gold('attend','Gặp Hà Thắm',()=>tokens(api,'meet')):btn('date','Thước Hẹn',api.meeting)}</div>`:''
   return modal('Bảng việc · Mùa Liên Tâm',`<small>Ngày ${s.day} · Ghim thẻ việc cần làm và theo dõi tiến độ từng mối.</small><div class="pegs">${lotusSlip}${crewCard}${kiteCard}${woodCard}${meetCard}</div>${row(back())}`,{layout:'board jobBoard'})
  }
  if(k==='workbench'&&s.story[26]?.end){
   const f=s.story[26],i=f.wood||0
   return modal('Bàn mộc · '+(f.branch===1?'Mượn xưởng':'Lớp của Nghi'),
    '<p>'+ (f.workDay===s.day?'Chim gỗ đã có người nhận. Hẹn ngày mai.':'Một món mỗi ngày. Ghép đủ ba phần rồi mang ra quầy nhận ba đồng.')+'</p>'+
    meter(f.workDay===s.day?3:i,3)+
    row(f.workDay===s.day?'':gold('carve',['Chọn thân','Ghép cánh','Lắp chỗ tựa · +3 đồng'][i],()=>{if(act('workshop',i)){sound.tap();work(k)}}),back()),
    {id:26,set:'model',state:{carve:f.workDay===s.day?3:i},frame:4,layout:'clear evidence'})
  }
  if(k==='desk'){
   const seats=[0,...(s.extraTable?[1]:[])].map(idx=>{
    const v=bySeat(s,idx)
    if(!v)return `<div class="tagCard"><b>${tr(points['table'+idx][2])}</b><small>Trống · Chờ khách ngồi</small></div>`
    const [n]=regulars[v.guest],d=recipes[v.dish]
    return `<div class="tagCard"><b>${tr(points['table'+idx][2])} · ${safe(address(s,v.guest)||n)}</b><small>${tr(labels[v.state])} · ${tr(d[0])}</small></div>`
   }).join('')
   return modal('Quầy đón khách',
    row(btn('showBoard','Bảng bảy ngày',api.board),gold('rooms','Sổ phòng',api.design.reception),btn('decor','Nội thất',()=>api.design.start()))+
    funds(s)+
    `<div class="deskSign ${s.door?'open':'shut'}"><b>${s.door?tr('Mở cửa'):tr('Ngừng nhận')}</b><span>${s.visitors.length} bàn có khách · ${s.queue.length} người chờ</span></div>`+
    `<div class="pegs deskTables">${seats}</div>`+
    `<small>Ngừng nhận khách vẫn giữ những người đã đến.</small>`+
    (s.story[30]?.end?`<div class="card"><div><b>Mẫn Tín · Trợ bàn</b><small>Tín chỉ nhận đơn lúc con ra vườn. Bếp lửa, trao bát và sổ tiền vẫn do con tự lo.</small></div>${btn('helper',s.helper?'Để Tín nghỉ':'Nhờ Tín nhận đơn khi ra vườn',()=>{if(act('helper')){work('desk');notify(s.helper?'Đã nhờ Tín trông bàn khi ra vườn.':'Đã cho Tín nghỉ.')}},s.helper?'selected':'')}</div>`:'')+
    (s.story[28]?.branch===2&&s.story[28].closedDay<s.day?'<small>Học trò của Khê đã vẽ thêm nét rẽ ngắn từ chợ. Chữ ký của cô vẫn ở góc.</small>':'')+
    row(gold('doors',s.door?'Ngừng nhận khách':'Mở cửa đón khách',()=>{act('doors');end()}),s.extraTable?'<span class="badgeDone">Bàn trúc đã mở</span>':btn('upgrade','Mở bàn trúc · 9 đồng',()=>{if(act('table')){end();notify('Đã có thể đón hai bàn cùng lúc')}},'',s.coin<9),back()),
    {layout:'board deskBoard'})
  }
  if(k==='bed')return modal('Đêm ở Tam Sinh Quán',funds(s)+`<div class="card"><div><b>${tr('Ngày')} ${s.day}</b><small>Đã phục vụ ${s.served} ${tr('lượt')}. Thu ${s.paid} ${tr('đồng')}, chi ${s.spent} ${tr('đồng')}.</small></div></div><small>${s.service?'Giao món tận phòng hoặc hủy ở sổ phòng trước khi ngủ.':s.pot||s.carry?'Hãy giao bát hoặc cất nguyên liệu ở bếp trước khi nghỉ.':'Giữ lại đơn đã nhận và ca đang làm. Sáng mai con tự mở quầy.'}</small>`+
   row(gold('sleep','Ngủ',()=>{if(act('sleep')){end();fx('sleep');notify('Ngày '+s.day+' · Mở quầy khi đã sẵn lòng.')}},!!s.service||!!s.pot||!!s.carry||['bowl','brew','depart','transfer'].includes(s.docket.task)),back()))
  if(k==='mentor')return talk('mentor','Mạnh Bà',safe(s.name)+', hễ thiếu thảo dược thì sang bờ cỏ sau vườn; nếu mệt mỏi thì về phòng sau quán nghỉ ngơi.',[gold('askMap','Bản đồ',api.map),btn('againLaw','Lặp lại lời giảng',()=>api.law())])
  if(k.startsWith('table')){
   let v=bySeat(s,+k.at(-1))
   if(!v)return notify('Bàn trống. Mở cửa ở quầy đón khách.')
   let [name,job,,,,,thanks]=regulars[v.guest],dish=recipes[v.dish]
   name=address(s,v.guest)
   if(v.state==='welcome')return talk(k,name+' · '+job,(v.freeSeat?'Tại hạ tự chọn '+points[k][2]+'. ':'')+welcome(s,v)+' '+(s.familiar?.[v.guest]?'Lần này xin dùng ':'Cho ta một phần ')+dish[0]+'.',[gold('order','Nhận đơn',()=>{act('order',v.id);end();notify(points[k][2]+' · '+dish[0])})])
   if(v.state==='ordered'&&s.carry?.id===v.id){api.give(v.id);return}
   if(v.state==='ordered')return talk(k,name,'Tôi gọi '+dish[0].toLowerCase()+'. '+(s.carry?'Hình như bát này là của bàn bên.':'Cứ thong thả.'),[btn('goCook','Tới bếp',()=>route('pot'))])
   if(v.state==='payment')return talk(k,name,thanks,[gold('pay',tr('Thu tiền')+' · '+dish[4],()=>{if(act('pay',v.id)){end();sound.tap();notify('+'+dish[4]+' đồng · '+name)}})])
   return notify(labels[v.state])
  }
 }
 function cook(message=''){
  const s=get(),k=s.pot
  if(s.service&&!s.carry)return api.design.cookRoom()
  if(s.carry)return notify(orderedTeam(s)?.id===s.carry.id?'Mang canh tới giếng vườn.':'Đang bưng bát canh, hãy trao đúng bàn trước.')
  if(!k){
   const orders=s.lesson===10?[{id:0,seat:-1,dish:0}]:s.visitors.filter(v=>v.state==='ordered')
   const t=orderedTeam(s);if(t)orders.push({...t,team:true})
   const cards=orders.map(v=>{
    const [dName,ingName,turns,heat]=recipes[v.dish]
    const who=v.team?'Tổ sửa giếng':v.id?tr(points['table'+v.seat][2]):'Hứa Túc'
    const have=s.bag[v.dish]
    return btn('cook'+v.id,plant(v.dish)+`<span class="drawerMeta"><b>${who} · ${tr(dName)}</b><small>${tr(ingName)} ×1 · ${turns} ${tr('vòng')} · ${tr(['Lửa nhỏ','Lửa vừa','Lửa lớn'][heat-1])}</small>${meter(Math.min(1,have),1,have?'full':'empty')}<small>${have?'Có '+have+' phần sẵn sàng':'Cần hái hoặc mua thêm'}</small></span>`,()=>{if(act('start',v.id))cook()},'orderCard '+(have?'ready':'need'))
   }).join('')
   return modal('Bếp canh',(!orders.length?'<div class="card"><div><b>Bếp chưa có đơn</b><small>Hỏi khách ở bàn để biết họ muốn ăn gì, hoặc kiểm tra Bảng việc.</small></div></div>':`<div class="col orderList">${cards}</div>`)+row(btn('openRecipes','Sổ nấu ăn',()=>api.recipes?.()),back()),{layout:'side',cam:'cook'})
  }
  let [name,ingredient,turns,heat]=recipes[k.dish],ready=k.ingredient&&k.turns>=turns&&k.heat===heat
  let heatLabels=['Lửa nhỏ','Lửa vừa','Lửa lớn']
  function move(key,v){if(act(key,v)){sound.tap();cook()}else cook('Chưa đúng linh thảo hoặc thứ tự. Hãy thử lại.')}
  let note=!k.ingredient?'Đong một phần '+ingredient:k.turns<turns?'Khuấy thuận một vòng cho linh khí hòa tan':!k.heat?'Đã hòa tan · Điều lửa thích hợp':!ready?(k.heat>heat?'Lửa quá vượng, hạ bớt ngọn lửa':'Chưa đủ độ ấm, tăng thêm lửa'):'Linh canh đã viên mãn'
  const need=k.ingredient&&k.turns<turns
  const who=typeof k.id==='string'?'Tổ sửa giếng':k.id?points['table'+s.visitors.find(v=>v.id===k.id).seat][2]:'Hứa Túc'
  const noteText=k.ingredient?(Math.min(k.turns,turns)+'/'+turns+' vòng · '+tr(heatLabels[heat-1])+' · '+note):note+' · '+turns+' vòng · '+tr(heatLabels[heat-1])
  const stock=!k.ingredient?recipes.flatMap((r,i)=>available(s,i)?[['add'+i,tr(r[1])+' ×'+s.bag[i],()=>move('add',i),['seed','ginger','herb','leaf'][i],i===k.dish,!s.bag[i]]]:[]):[]
  station(api,{title:name,cam:'cook',guest:tr(who)+' · Bếp quán',note:message||noteText,
   stock,heat:k.heat,guide:ready?'Canh đã viên mãn · Múc ra bát':need?'↻ Khuấy một vòng':'Chọn '+heatLabels[heat-1].toLowerCase(),turn:need?'stir':null,
   fire:k.ingredient?heatLabels.map((h,i)=>['heat'+(i+1),h,()=>move('heat',i+1)]):[],
   actions:k.ingredient?[
    ['stir','↻ Khuấy',()=>move('stir'),null,need,k.turns>=turns],
    ['reset','Thêm nước',()=>move('water'),null,false],
    ['lift','Múc canh',()=>{if(act('lift')){end();fx('lift');sound.tap()}},null,ready,!ready]]:[],
   tail:btn('openRecipes','Sổ nấu ăn',()=>api.recipes?.())+btn('undo','Cất nguyên liệu',()=>{act('cancel');end()})+back()})

 }
 return {work,cook}
}
export function recipeBookView(api){
 const s=api.state,{modal,end,route}=api
 const learned=Array.isArray(s.recipesLearned)?s.recipesLearned:(s.lesson>=11?[0]:[])
 const heatNames=['Lửa nhỏ','Lửa vừa','Lửa lớn']
 const cards=recipes.map(([dishName,ingName,turns,heat,price],i)=>{
  const meta=elixirMeta[i]||elixirMeta[0]
  const isLearned=learned.includes(i)||(s.lesson>=11&&i===0)
  const isOpen=available(s,i)
  const badge=isLearned?tr('Đã ghi sổ'):s.lesson===13&&isOpen?tr('Có thể nấu'):tr('Chưa mở khóa')
  const badgeCls=isLearned?'learned':s.lesson===13&&isOpen?'ready':'locked'
  const goZone=locationFor(s,meta.go)
  const destKey=(goZone&&!zoneLocked(s,goZone))?meta.go:'pot'
  const canGo=(s.lesson===13||isLearned)&&isOpen
  return `<div class="card recipeCard">${plant(i)}<div class="grow"><div class="row"><b>${tr(dishName)}</b><span class="recipeBadge ${badgeCls}">${badge}</span></div><small>${tr(ingName)} ×1 · ${turns} ${tr('vòng')} · ${tr(heatNames[heat-1])} · ${price} ${tr('đồng')}</small><small><strong>${tr('Công dụng linh thức')}:</strong> ${tr(meta.effect)}</small><small><strong>${tr('Khu vực mở thông')}:</strong> ${tr(meta.areas)}</small>${canGo?row(btn('rGo'+i,tr('Đi tới')+' · '+tr(points[destKey]?.[2]||venue[goZone]?.title||'Bếp canh'),()=>route(destKey),'compact'),btn('rPot'+i,tr('Tới bếp'),()=>route('pot'),'compact')):''}</div></div>`
 }).join('')
 const rituals=ritualMeta.map(r=>`<div class="card"><div><b>${tr(r.name)}</b><small>${tr(r.cue)}</small></div></div>`).join('')
 modal('Sổ nấu ăn',funds(s)+`<small>${tr('Đã ghi sổ nhận biết từ Mạnh Bà và bếp quán.')}</small><h3>${tr('Canh thường trong quán')}</h3><div class="col">${cards}</div><hr><h3>${tr('Canh nghi lễ của Mạnh Bà')}</h3><div class="col">${rituals}</div><small>${tr('Canh Hồi Ảnh chỉ nấu khi khách cho phép soi ký ức. Canh Lãng Quên chỉ nấu khi có Phiếu Qua Cầu và khách tự nguyện.')}</small>`+row(btn('toKitchen','Tới bếp',()=>route('pot')),btn('toJournal','Sổ',()=>api.journal()),gold('closeRecipes','Đóng',end)),{layout:'notebook'})
}
export function guestTasksView(api,goalKey,hintText){
 const s=api.state,{modal,end,route,board}=api
 const goalCard=goalKey?`<div class="card"><div class="grow"><b>${safe(hintText)}</b><small>${tr(points[goalKey]?.[2]||'')}</small></div>${gold('taskGoal',tr('Đi tới'),()=>route(goalKey))}</div>`:''
 const diningRows=s.visitors.map(v=>`<div class="card">${plant(v.dish)}<div class="grow"><b>${safe(address(s,v.guest))}</b><small>${tr(points['table'+v.seat][2])} · ${tr(labels[v.state])} · ${tr(recipes[v.dish][0])}</small></div>${btn('goSeat'+v.seat,tr('Đi tới'),()=>route('table'+v.seat))}</div>`).join('')
 const queueRows=s.queue.map(v=>`<div class="card"><div class="grow"><b>${safe(address(s,v.guest))}</b><small>${tr('Khách đang chờ')} · ${tr(recipes[v.dish][0])}</small></div>${btn('goDeskQ',tr('Đi tới'),()=>route('desk'))}</div>`).join('')
 const roomRows=s.rooms.filter(r=>r.open).map(r=>{
  const a=r.tenant,meal=a&&s.service?.zone===r.zone?inRoom[s.service.item]:null
  const sub=a?`${safe(a.name)} · ${tr('Ngày')} ${s.day-a.day+1}/${a.nights}${meal?' · '+meal.title:''}`:tr('Còn trống')
  return `<div class="card"><div class="grow"><b>${tr(zones[r.zone][0])}</b><small>${sub}</small></div>${btn('goRoom'+r.zone,tr('Đi tới'),()=>route(r.zone))}</div>`
 }).join('')
 const canServe=!!s.assistant&&s.lesson>=3
 const docketRows=canServe?Object.entries(s.docket.guests).filter(([,g])=>!sealed(g)).map(([id,g])=>{
  const ready=nights(s,g)>=7&&!occupied(s,g)&&!sealed(g)&&(!g.status||g.status==='pass'&&g.deferred)
  const activeTask=s.docket.active===id&&s.docket.task
  const statusText=activeTask?tr(rites[s.docket.task][1]):g.status?tr(verdict[g.status]):ready?tr('Sẵn sàng xét'):`${tr('Ngày')} ${nights(s,g)} / 7`
  const goKey=activeTask?rites[s.docket.task][0]:g.status==='wait'?'mail':ready?'review':'desk'
  return `<div class="card"><div class="grow"><b>${safe(g.call||g.name)}</b><small>${statusText} · ${safe(g.home||'Tam Sinh Quán')}</small></div>${btn('goDock'+id,tr('Đi tới'),()=>route(goKey))}</div>`
 }).join(''):`<small>${tr('Hoàn tất sổ nhận việc trước.')}</small>`
 const taskItems=[]
 if(s.docket.task)taskItems.push([rites[s.docket.task][1],rites[s.docket.task][0],'taskDocket'])
 if(s.service){
  const m=inRoom[s.service.item],dest=s.carry?.room||(s.bag[m.ingredient]===0&&m.ingredient!=null&&!s.service.used?'wild':'pot')
  taskItems.push([`${m.title} · ${zones[s.service.zone][0]}`,dest,'taskRoomMeal'])
 }
 const crew=orderedTeam(s)
 if(crew)taskItems.push([`Tổ sửa giếng · ${crew.place}`,s.carry?.id===crew.id?'well':s.bag[crew.dish]||s.pot?.id===crew.id?'pot':'wild','taskCrew'])
 if(s.job===1)taskItems.push(['Giao hai phần Liên Tâm Âm Giới',s.bag[0]>=2?'jobs':'wild','taskLotus'])
 if(whenDue(s))taskItems.push(['Hà Thắm đang đợi','jobs','taskTham'])
 for(const [k,f] of Object.entries(s.story)){
  if(!f.end)taskItems.push([`${f.temp||'Hồ sơ '+k} · ${f.facts.length} dấu`,'tray','taskStory'+k])
 }
 const taskRows=taskItems.map(([label,dest,id])=>`<div class="card"><div class="grow"><b>${safe(tr(label))}</b></div>${btn(id,tr('Đi tới'),()=>route(dest))}</div>`).join('')
 modal('Khách & Việc',
  `<h3>${tr('Mục tiêu hiện tại')}</h3>${goalCard}`+
  `<h3>${tr('Khách đang ngồi bàn')}</h3><div class="col">${diningRows||queueRows||`<small>${tr('Chưa có khách ngồi bàn.')}</small>`}</div>${diningRows&&queueRows?`<div class="col">${queueRows}</div>`:''}`+
  `<h3>${tr('Khách lưu trú')}</h3><div class="col">${roomRows||`<small>${tr('Chưa có khách lưu trú.')}</small>`}</div>`+
  `<h3>${tr('Sổ bảy ngày')}</h3><div class="col">${docketRows}</div>`+
  `<h3>${tr('Việc cần làm')}</h3><div class="col">${taskRows||`<small>${tr('Không có việc tồn đọng.')}</small>`}</div>`+
  row(canServe?btn('openBoard2','Bảng bảy ngày',board):'',btn('openMap2','Bản đồ',()=>api.map()),gold('closeTasks','Đóng',end)),
  {layout:'notebook'})
}
