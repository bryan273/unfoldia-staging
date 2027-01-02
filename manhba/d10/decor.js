import {rooms as building,locked as sealed} from './estate.js'
import {station} from './hearth.js'
import {menu,canOrder,stopForFood} from './roomMeal.js'
import {T} from './form.js'
import {btn,gold,row,grid,$,safe} from './ui.js'
import {thumb} from './atelier.js'
import {zones,wares,check,size,fmt,price,quote,workAt,now,kind,items,offers,gifts,palettes,invoice} from './property.js'
import {profile,hourOf} from './arrival.js'
export function design(api){
 const {act,notify,route,modal,sound,end}=api
 const S=()=>api.state,go=(...args)=>act('house',args)
 let v
 const photo=(sku,p)=>`<img class="thing" src="${thumb(sku,p)}" alt="${wares[sku][0]} · ${palettes[p]}">`
 const priceLabel=q=>{let [cost,dur]=quote(q);return cost+' đồng · '+(dur?'Xong '+fmt(now(S())+dur):'Đặt ngay')}
 function start(gift,zone='plum'){
  if(!gift&&arguments.length===0&&zones[S().zoneId])zone=S().zoneId
  const sku=gifts[gift]
  if(gift&&S().property.redeemed[gift])return notify('Đã dùng kỷ vật · Xem món đã đặt hoặc trong kho')
  if(gift===18)zone=S().story[18].branch===2?'kitchen':'hall'
  if(gift===23)zone='garden'
  if(gift===19)zone='garden'
  if(gift===27)zone='quay'
  if(gift===29)zone='hall'
  v={zone,side:0,view:false,p:gift===10?(S().story[10].branch===1?3:2):3,shelf:'buy',q:null}
  if(sku)choose(sku,{},gift)
  else draw()
 }
 function choose(sku,old={},gift){
  v.q={sku,x:sku==='bed'||sku==='straw'?-.62:0,z:sku==='bed'||sku==='straw'?-.56:0,r:0,p:v.p,rush:false,gift,...old,zone:v.zone}
  v.error=check(S(),v.q)
  if(v.error&&(!old.id||v.shelf==='stored')){
   const [,, ,w,d]=zones[v.zone]
   outer:for(let y=-Math.floor(d*2);y<=Math.floor(d*2);y++)for(let x=-Math.floor(w*2);x<=Math.floor(w*2);x++){
    const draft={...v.q,x:x*.25,z:y*.25}
    if(!check(S(),draft)){v.q=draft;break outer}
   }
  }
  draw()
 }
 function draw(){
  const s=S(),p=s.property,q=v.q,[name,cx,cz,w,d,group]=zones[v.zone],room=s.rooms.find(r=>r.zone===v.zone)
  v.error=q?check(s,q):''
  const change=props=>{Object.assign(q,props);draw()}
  const tabs=row(...['Mua','Đã đặt','Kho'].map((n,i)=>btn('catalog'+i,n,()=>{v.shelf=['buy','have','stored'][i];v.q=null;draw()},v.shelf===['buy','have','stored'][i]?'selected':'')))
  const palette=`<div class="swatch">${['#e1c795','#2d475e','#913536','#2a7576'].map((c,j)=>btn('tone'+j,`<i style="background:${c}"></i>${palettes[j]}`,()=>{v.p=j;if(q)q.p=j;draw()},(q?.p??v.p)===j?'selected':'')).join('')}</div>`
  let html=`<small>${fmt(now(s))} · ${s.coin} đồng${room?' · '+price(s,v.zone)+' / đêm':''}</small>`
  html+=row(btn('zone','Đổi khu',map),btn('side','Xoay máy',()=>{v.side=(v.side+1)%4;draw()}),btn('angle',v.view?'Lưới':'Nhìn gần',()=>{v.view=!v.view;draw()}))
  const o=workAt(s,v.zone)
  if(o)html+='<p>Đang lắp · '+(wares[o.sku]?.[0]||name)+' · '+fmt(o.due)+'</p>'+btn('timer','Xem tiến độ',clock)
  else if(room?.tenant)html+='<p>Phòng có khách. Có thể sửa khi khách trả phòng.</p>'
  else if(room&&!room.open)html+=btn('permit','Xem vật liệu mở phòng',clock)
  if(!q){
   html+=tabs
   if(v.shelf==='buy'){
    html+=palette+'<div class="stock">'+Object.entries(wares).filter(([,a])=>a[7].includes(group)).map(([k,a])=>btn('sku-'+k,photo(k,v.p)+`<b>${a[0]}</b><small>${a[1]} × ${a[2]} m · ${a[3]} đồng<br>${a[9]} · ${a[4]?fmt(now(s)+a[4]):'Có sẵn'}</small>`,()=>choose(k))).join('')+'</div>'
   }else{
    const list=v.shelf==='stored'?p.store:items(s,v.zone)
    html+=list.length?list.map(a=>row(btn('edit'+a.id,photo(a.sku,a.p)+wares[a.sku][0],()=>choose(a.sku,a),'grow'),v.shelf==='stored'?btn('sell'+a.id,'Bán '+Math.floor(wares[a.sku][3]/2),()=>modal('Bán món này?',(a.keepsake?'<p>Đây là kỷ vật chỉ nhận một lần. Sau khi bán, con không thể lấy lại món này từ Sổ Duyên.</p>':'')+row(gold('sellIt','Đồng ý',()=>{go('sell',a.id);draw()}),btn('cancel','Hủy',draw)))):btn('stash'+a.id,'Cất',()=>{if(!go('stash',a.id))notify('Khu đang dùng');draw()}))).join(''):'<p>Chưa có món nào.</p>'
   }
  }else{
   const a=wares[q.sku],ticket=p.ticket
   const step=(x,z)=>()=>change({x:Math.round((q.x+x*.25)*100)/100,z:Math.round((q.z+z*.25)*100)/100})
   html+=`<div class="sample">${photo(q.sku,q.p)}<div>${a[0]}<small>${size(q).join(' × ')} m · ${q.r*90}° · ${a[9]}</small></div></div>`+palette+
   row(btn('west','←',step(-1,0)),btn('north','↑',step(0,-1)),btn('south','↓',step(0,1)),btn('east','→',step(1,0)),btn('rotateItem','Xoay',()=>change({r:(q.r+1)%4})))+
   '<small>'+(v.error||'Chạm vào ô để đặt thử. '+(a[8]==='bed'&&kind(s,v.zone,'bed')?.id!==q.id?'Giường cũ sẽ vào kho.':''))+'</small>'+
   (a[4]&&!q.id&&!q.gift?btn('rush',(q.rush?'✓ ':'')+'Gấp +'+a[5]+' · '+a[6]+' phút',()=>change({rush:!q.rush})):'')+
   `<p class="estimate">${priceLabel(q)}</p>`+
   row(btn('reject','Hủy thử',()=>{v.q=null;draw()}),gold('accept',q.id?'Lưu vị trí':q.gift?'Đặt quà':'Chốt mua',()=>{
    if(go('order',{...q},ticket)){v.q=null;v.shelf='have';draw();sound.tap();notify('Đã ghi vào sổ xưởng')}
   },!!v.error||quote(q)[0]>s.coin))
  }
  modal(name,html,{layout:'construct',build:v,cam:'build'})
  $('modal').onpointerup=pick
 }
 function pick(e){
  if(e.target!==$('modal')||!api.ui.menu?.build||e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0))return
  const ray=new T.Raycaster(),camera=api.stage.camera
  ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera)
  const u=ray.ray.at((.047-ray.ray.origin.y)/ray.ray.direction.y,new T.Vector3())
  const [,x,z]=zones[v.zone]
  if(v.q){v.q.x=Math.round((u.x-x)*4)/4;v.q.z=Math.round((u.z-z)*4)/4;draw()}
  else for(let a of items(S(),v.zone)){
   const [w,h]=size(a)
   if(Math.abs(u.x-x-a.x)<w/2+.1&&Math.abs(u.z-z-a.z)<h/2+.1)return choose(a.sku,a)
  }
 }
 function map(){
  const s=S()
  const floors=[1,2,3,0].map(level=>{
   let list=Object.keys(zones).filter(k=>building[k].floor===level)
   return '<h3>'+['Sân và bến','Tầng một','Tầng hai','Tầng ba'][level]+'</h3><div class="routes">'+list.map(z=>{
    const [name,,,w,d]=zones[z],warning=sealed(s,z),order=workAt(s,z),staying=s.rooms.find(r=>r.zone===z)?.tenant
    return btn('zone-'+z,name+'<small>'+(warning||(order?'Đang lắp · '+fmt(order.due):staying?'Đang ở · '+safe(staying.name):w+' × '+d+' m · '+items(s,z).length+' món'))+'</small>',()=>{v.zone=z;v.q=null;v.shelf='buy';v.side=0;draw()},v.zone===z?'selected':'',!!warning&&z!=='pine')
   }).join('')+'</div>'
  }).join('')
  modal('Khu đặt đồ','<small>Chọn khu để xem lưới. Chỉ vùng kẻ ô được đặt đồ. Chừa cửa, lối bưng món và đường tới giường.</small>'+floors+btn('backBuild','Quay lại',draw),{layout:'board'})
 }
 function clock(){
  const s=S(),p=s.property
  const shift=q=>{const t=now(s);return btn('shift'+q,'+'+q+' phút',()=>{if(go('shift',q,t))clock()},'',s.minutes+q>=1440)}
  modal('Sổ xưởng',`<p>${fmt(now(s))} · ${s.coin} đồng · ${p.boards} ván · ${p.silk} vải</p>`+
   p.orders.map(o=>'<p>'+zones[o.zone][0]+' · '+(wares[o.sku]?.[0]||'Mở phòng')+' · '+fmt(o.due)+'</p>').join('')+
   row(shift(20),shift(60),shift(180))+`<small>Đợi thợ theo giờ quán. Qua ngày khi tự chọn ngủ. Mỗi ngày tận dụng gỗ vải cũ một lần.</small>`+
   row(btn('salvage','Thu 2 ván và 1 vải',()=>{go('salvage');clock()},'',p.salvaged===s.day),btn('shopItems','Xem nội thất',()=>start()))+
   (!s.rooms[1].open&&!workAt(s,'pine')?'<p>Phòng Tùng · Cần 4 ván, 2 vải, sau đó đặt giường.</p>'+row(...[0,1].map(i=>btn('expand'+i,(i?'Gấp · 52':'42')+' đồng · '+fmt(now(s)+(i?720:1440)),()=>{if(go('expand',i))clock()},'',p.boards<4||p.silk<2||s.coin<(i?52:42)))):'')+
   btn('close','Rời xưởng',end))
 }
 function reception(){
  const s=S(),p=s.property,group=offers(s)
  modal('Sổ phòng',`<small>${fmt(now(s))} · ${hourOf(s)} · ${s.coin} đồng · Hiên miễn phí luôn mở</small><div class="floorPlan">${s.rooms.map(r=>{
   const a=r.tenant,b=kind(s,r.zone,'bed')
   return btn('room-'+r.zone,`<b>${zones[r.zone][0]} · ${a?.rate||price(s,r.zone)} đồng</b>${b?photo(b.sku,b.p):''}<small>${a?a.name:workAt(s,r.zone)?'Thi công':!r.open?'Chưa mở':b?'Còn chỗ':'Thiếu giường'}</small>`,()=>a?bill(r):start(null,r.zone))
  }).join('')}</div>`+row(btn('more','Nhóm tiếp',()=>{go('more');reception()}),btn('receipts','Hóa đơn',receipts),btn('time','Giờ quán',clock))+
  grid(...group.map(i=>{
   let [n,j,,need,b]=profile(i)
   return btn('offer'+i,`<div>${n} · ${b} đồng<small>${j} · ${need}</small></div>`,()=>offer(i),'tagCard')
  })),{layout:'board'})
 }
 function offer(i){
  const s=S(),p=s.property,[name,job,,need,budget]=profile(i),ticket=p.ticket
  modal(name,`<p>${job} · Muốn ${need}. Còn ${budget} đồng.</p><small>Chốt một đêm. Thanh toán riêng từng món và tiền phòng sau khi ngủ. Khách thiếu tiền được nghỉ ở hiên.</small>`+
   grid(...s.rooms.map(r=>{
    const rate=price(s,r.zone)
    const reason=!need.includes('phòng')?'Chỉ uống trà':!r.open?'Chưa mở':r.tenant?'Có khách':workAt(s,r.zone)?'Thi công':!kind(s,r.zone,'bed')?'Thiếu giường':budget<rate?'Vượt ngân sách':need==='phòng tiện nghi'&&rate<11?'Muốn tiện nghi hơn':''
    return gold('rent-'+r.zone,zones[r.zone][0]+' · '+rate+' đồng'+(reason?' · '+reason:''),()=>{if(go('rent',{i,zone:r.zone},rate)){sound.bell();bill(r)}},!!reason)
   }))+row(btn('tea','Chỉ dùng trà · 3 đồng',()=>{if(go('tea',i,ticket))receipts()},'',budget<3),btn('shelter','Mời ra hiên miễn phí',()=>{if(go('shelter',i,ticket)){notify(name+' đang nghỉ miễn phí ở hiên');reception()}}),btn('backRooms','Về quầy',reception)),{layout:'laws'})
 }
 function bill(r,location=false){
  const s=S(),a=r.tenant,b=invoice(s,a),active=s.day<a.day+a.nights,t=s.service
  const mine=t?.ticket===a.ticket,block=s.docket.task||s.carry||s.pot
  const confirm=id=>{
   const m=menu[id]
   modal(m.title,`<div class="promise"><small>${a.name} · ${zones[r.zone][0]}</small><p>${m.line}</p></div>
   <p>${m.price} đồng · Sau khi giao món, hóa đơn là ${b.sum+m.price} / ${a.budget} đồng.</p><small>${m.ingredient==null?'Quán có sẵn trà và nước.':m.ingredient===0?'Cần một phần Liên Tâm Âm Giới.':'Cần một phần Nấm Dạ Quang.'} Chỉ ghi vào sổ khi khách đã nhận.</small>`+
   row(btn('neverMind','Để sau',()=>bill(r,location)),gold('agreeMeal','Nhận làm',()=>{
    if(go('meal',id,a.ticket)){sound.tap();route(stopForFood(s)?'wild':'pot')}
   })),{layout:'laws'})
  }
  const maxed=a.nights>=4,ext=Math.max(0,a.nights-1),stayCap=ext<=3?`gia hạn +${ext}/3 · tối đa +3 ngày`:`gia hạn +${ext} · tối đa +3 ngày`
  const onward=mine?(s.carry?r.zone:stopForFood(s)?'wild':'pot'):''
  modal(zones[r.zone][0]+' · '+a.name,`<small>Ngân sách ${a.budget} đồng · Hẹn trả phòng ngày ${a.day+a.nights} · ${a.nights} đêm (${stayCap})</small>${billLines(b)}`+
   (mine?`<p>Đang làm · ${menu[t.item].title} · Chưa ghi tiền</p>`+
    row(gold('nextMeal',s.carry?'Mang tới cửa phòng':stopForFood(s)?'Đi hái nguyên liệu':'Về bếp',()=>route(onward)),btn('stopMeal','Trả nguyên liệu và hủy',()=>{if(go('withdraw',null,a.ticket))bill(r,location)})):
    active?row(...[3,5,...(s.gifts?.[11]?[6]:[])].map(n=>btn('meal'+n,menu[n].title+' · '+menu[n].price,()=>confirm(n),'',!!t||!!block||!canOrder(s,a,n,b.sum))))+
    (block||t?'<small>Hoàn thành việc đang làm trước khi nấu món khác.</small>':''):'')+
   (active?row(btn('extend',maxed?'Đã gia hạn tối đa (+3 ngày)':'Thêm một đêm · '+a.rate,()=>{if(go('extend',null,a.ticket))bill(r,location)},'',mine||maxed||b.sum+a.rate>a.budget)):'')+
   (location?row(btn('seeRoom','Nhìn vào phòng',()=>start(null,r.zone)),btn('toDesk','Sang quầy',()=>route('desk')),btn('close','Đóng',end)):
    row(btn('visitRoom','Tới cửa',()=>route(r.zone)),!active?gold('cashRoom','Thu tiền và trả phòng',()=>{if(go('checkout',null,a.ticket)){sound.bell();receipts()}}):'',btn('backRooms','Về quầy',reception))),{layout:'laws'})
 }
 function cookRoom(wrong=''){
  const s=S(),t=s.service,m=menu[t.item],a=s.rooms.find(r=>r.zone===t.zone).tenant
  const expected=m.order[t.step],missing=stopForFood(s),label=m.ingredient===0?'Liên Tâm Âm Giới':'Nấm Dạ Quang'
  const supplies=['water','herb','seed','cup','leaf','rice']
  const controls=[...new Set(m.order)].map(id=>['make-'+id,m.steps[m.order.indexOf(id)],()=>{
   if(!go('prepare',id,t.ticket))return cookRoom('Khoan đã, hãy '+m.steps[t.step]+' trước đã.')
   sound.tap()
   if(s.carry){end();api.fx('lift');notify('Bưng đến '+zones[t.zone][0]+' · '+a.name)}
   else cookRoom()
  },supplies.includes(id)?id:null,id===expected,missing&&t.step===1&&id===expected])
  station(api,{title:m.title,guest:zones[t.zone][0]+' · '+a.name,cam:'cook',note:(t.step+1)+'/'+m.order.length+' · '+(wrong||m.steps[t.step])+(missing?' · Cần '+label+' ở bờ cỏ.':''),
   stock:controls.filter(v=>v[3]),fire:controls.filter(v=>v[0]==='make-low'),heat:t.step>2?1:0,
   guide:['pour','lid','low','steep'].includes(expected)?m.steps[t.step]:null,turn:expected==='turn'?'make-turn':null,
   actions:controls.filter(v=>!v[3]&&v[0]!=='make-low'),
   tail:(missing?gold('findHerb','Đi hái',()=>route('wild')):'')+btn('stopMeal','Hủy và cất lại',()=>{if(go('withdraw',null,t.ticket)){end();notify('Đã hủy món · Chưa ghi tiền')}})+btn('later','Để sau',end)})

 }
 function door(k){
  const s=S(),r=s.rooms.find(r=>r.zone===k)
  if(!r?.tenant)return start(null,k)
  if(s.carry?.room!==k)return bill(r,true)
  const t=s.service,a=r.tenant
  if(!api.ui.atDoor?.[k])return notify(a.name+' đang tiến ra cửa, hãy đợi một lát rồi trao.')
  api.fx('roomGive',()=>{
   if(go('receive',k,t.ticket)){
    sound.tap();notify(a.name+' nhận '+menu[t.item].title+' · Hóa đơn '+invoice(s,a).sum+' đồng')
   }
  },4.35)
 }
 const billLines=b=>b.rows.map(([n,c])=>`<div class="lineCharge"><span>${n}</span><b>${c} đồng</b></div>`).join('')+`<h3>Tổng ${b.sum} đồng</h3>`
 function receipts(){
  const p=S().property
  modal('Hóa đơn',p.receipts.slice(-14).reverse().map(b=>`<h3>#${b.ticket} · ${b.name} · Ngày ${b.day}</h3>${billLines(b)}`).join('')+btn('backRooms','Về quầy',reception),{layout:'laws'})
 }
 return {start,reception,clock,map,door,cookRoom}
}
