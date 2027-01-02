import {pages} from './visitors.js'
import {$,btn,gold,row,grid,safe} from './ui.js'
import {crest} from './memoirs.js'
const stops=['','tray','jobs','guide','seal','archive','rest','review','closet','rest','bench','pot','desk','desk','bench','pot','guide','forest','bench','bench','bean','mail','review','rest','review','archive','workbench','bench','market','desk','desk']
const align=[1,5,7,21,22,25]
const fit=[10,14,18,19,23,26,27,29]
export function ties(api){
 const {modal,route,store,notify,sound}=api
 const S=()=>api.state
 function clue(i){
  const s=S()
  if(s.story[i]||s.hints?.[i])return
  s.hints??={};s.hints[i]={day:s.day,where:'Thư hẹn'};s.rev++;store()
 }
 function page(i=1){
  const s=S(),[n,guest,title,hint,take,gift,kind]=pages[i],f=s.story[i],trace=s.hints?.[i],leaf=Math.floor((i-1)/5)
  const stamp=f?.end?'Đã ghi sổ':f?'Đang lần theo':trace?'Có manh mối':'Chưa gặp'
  const rail=Array.from({length:5},(_,j)=>{
   const k=leaf*5+j+1,r=s.story[k]
   return btn('leaf'+k,`<span class="${r?'':'faded'}">${crest(k)}</span>${pages[k][0]}　${r?pages[k][1]:'???'}${r?.end?'　✓':''}`,()=>page(k),k===i?'selected':'')
  }).join('')
  const body=`<article class="leaf">${f?`<div role="img" aria-label="${guest}" class="miniFace ${i<7?'firstSix':''}" style="background-image:url(book${i}.jpg)"></div>`:''}
   <small>${n} / 30　·　${stamp}</small><h3>${f?title:'???'}</h3>
   <p>${f?guest+' · '+f.facts.length+' dấu':hint}</p>${trace?'<small>Ngày '+trace.day+' · '+trace.where+'</small>':''}
   ${f?'<small>'+(f.permissionScope?'Thẻ Hỏi Trước · '+safe(f.permissionScope.item)+' · Ngày '+f.permissionScope.day:f.permissionPaused?'Đã cất gương · Chưa mở ký ức':f.consent?'Đã cho phép soi vật chứng':'Chỉ xem phần đã chia sẻ')+'</small>'+f.facts.map(q=>'<p>'+safe(q)+'</p>').join(''):''}
   ${f?.end?`<hr><p>${safe(f.end)}</p><p><b>${take}</b></p>${btn('gift'+i,kind+' · '+gift,()=>giftPage(i))}`:f?'<p>'+(f.pending||'Trở lại bàn tìm lời kể tiếp theo.')+'</p>':''}
   <label for="mynote">Lời của ${safe(s.name)}</label><textarea id="mynote" rows="2" maxlength="280" placeholder="Điều mình muốn nhớ…">${safe(s.notes?.[i]||'')}</textarea></article>`
  modal('Sổ Duyên',row(...['I','II','III','IV','V','VI'].map((v,j)=>btn('booklet'+j,v,()=>page(5*j+1),leaf===j?'selected':'')),btn('keepsakes','Kỷ vật',gifts))+
   '<div class="folio"><div>'+rail+'</div>'+body+'</div>'+row(btn('previousPage','‹',()=>page(i===1?30:i-1)),btn('following','›',()=>page(i%30+1)),btn('notes','Về Sổ',api.journal),
   f?.end?'':f&&f.rest!==s.day?gold('continueCase','Trở lại bàn',()=>{s.chosen=i;s.rev++;store();route('tray')}):btn('atMail','Đến Thư hẹn',()=>route('mail'))),{layout:'laws book'})
  $('mynote').addEventListener('input',e=>{s.notes??={};s.notes[i]=e.target.value;store()})
 }
 function gifts(){
  const s=S(),ids=Object.keys(s.gifts||{}).map(Number)
  modal('Kỷ vật · '+ids.length+' / 30',ids.length?grid(...ids.map(i=>btn('gift'+i,crest(i)+pages[i][5],()=>giftPage(i)))):'<p>Kỷ vật hiện sau khi khép một trang. Mỗi trang chỉ để lại một món.</p>',{layout:'laws'})
 }
 // The two impressions stay under a mask. Only the binding mark may be shared.
 function readInk(mark=0){
  const steps=['Che hai dòng tên trước khi trải thẻ.','Đặt dấu của Từ Nham lên bản in.','Thêm dấu của Phù Sinh, giữ nguyên lớp mực đen.','Không khớp. Nét hở nằm dưới phần mực nào?',S().story[5].branch===1?'Một xoáy kín, một xoáy hở. Chỉ hai người giữ tên mới được đọc bản nối.':'Đã tách lớp mực sửa. Chỉ gửi dấu khóa tới Phán Quan, không công khai tên.']
  const next=['Phủ dải lụa','In dấu son','In dấu đen','Nhấc lớp mực sửa']
  const seen=['mask','thumb','host','bar'].slice(0,mark)
  modal('Hai lớp mực · '+mark+' / 4','<p>'+steps[mark]+'</p>'+row(mark<4?gold('layer',next[mark],()=>{sound.tap();readInk(mark+1)}):gold('againInk','Trải lại thẻ',()=>readInk()),btn('inkBook','Về kỷ vật',()=>giftPage(5))),{set:'model',id:5,state:{seen,tint:mark===4},frame:4,layout:'clear evidence'})
 }
 // The route card is also available from the map. Three strokes come from Khê's lesson.
 function pointer(){
  const s=S(),learn=s.story[28],pass=learn.branch===1||s.day>learn.closedDay
  const labels=[['desk','Quầy'],['market','Dược Các'],['guide','Bến']]
  const routeKeys=['desk','market','guide'],color=['#9b392c','#23545b','#7f5928']
  const active=s.pointer||{},d=(k,x,y)=>'<g transform="translate('+x+' '+y+')" fill="none" stroke="'+color[routeKeys.indexOf(k)]+'" stroke-width="2.8" stroke-linecap="round">'+
   (active[k]===0?'<path d="M-19 0Q-5-20 13 0Q-5 20-19 0M12 0L24-9V9ZM-10-2h1"/>':active[k]===1?'<path d="M-12-10H12M-7-10Q-20 2-7 10H7Q20 2 7-10M0 10V18M-8 10H8M0-16V-10"/>':'<circle r="7" stroke-dasharray="3 4"/>')+'</g>'
  const school=learn.branch===2
  const sheet='<svg role="img" aria-label="Bến, sảnh và chợ" viewBox="0 0 325 127" style="display:block;width:min(100%,440px);max-height:27vh;margin:auto;background:#f8e4bb;border:3px double #a2744d">'+
   '<path d="M1 14H121V61H212V5H322 M72 14V80H155V123" stroke="#af8c61" stroke-width="16" fill="none" opacity=".3"/><path d="M6 98Q33 83 60 98T114 98M6 104Q33 89 60 104T114 104" stroke="#569393" fill="none" stroke-width="2"/>'+
   '<path d="M145 94L145 33H242V55H285" stroke="#835838" stroke-dasharray="4 4" stroke-width="2.5" fill="none"/>'+
   (pass&&active.desk!=null&&active.market!=null?'<path d="M166 37L261 54" stroke="#b03527" stroke-width="3"/>':'')+
   d('guide',145,94)+d('desk',145,33)+d('market',285,55)+'<g font-size="13" font-weight="bold" fill="#563825"><text x="89" y="35">Quầy</text><text x="265" y="94">Chợ</text><text x="179" y="100">Bến</text></g></svg>'
  const trail=pass&&active.desk!=null&&active.market!=null
  const draw=(k,n)=>{if(api.act('keepsake',['point',[k,n]]))sound.tap();pointer()}
  const nearMarket=s.zoneId==='herbs'&&Math.hypot(s.pos.x-8.15,s.pos.z+.62)<2.2
  modal('Ba Nét Chỉ Đường',sheet+'<small>'+(school?'Bản học trò ghi tiếp · ':'Bản treo ở quầy · ')+(!pass?'Ngày mai học trò sẽ nối nét giữa quầy và chợ.':trail?'Vệt son nối quầy với Dược Các. Chọn lối tắt để đi bộ.':'Đặt dấu ở quầy và chợ để nối đường.')+'</small>'+
   labels.map(([k,txt])=>row('<b style="min-width:80px">'+txt+'</b>',...['Cá','Đèn','Xóa'].map((x,j)=>btn('point'+k+j,x,()=>draw(k,j),active[k]===j?'selected':'',active[k]===j||active[k]==null&&j===2)))).join('')+
   row(trail?gold('takeTrail',nearMarket?'Về quầy qua sân':'Qua sân tới chợ',()=>route(nearMarket?'desk':'market')):'',btn('backMap','Bản đồ',api.map)),{layout:'laws'})
 }
 function giftPage(i){
  const s=S(),f=s.story[i],[n,guest,title,hint,take,gift,kind,use]=pages[i]
  if(!f?.end||!s.gifts?.[i])return
  let k=stops[i]
  if(i===2)k='well'
  if(i===9)k='pair'
  if([6,21,24].includes(i))k='mail'
  if(i===11||i===12)k='desk'
  if(i===20&&f.branch!==1)k='closet'
  if(i===25&&f.branch===2)k='privateDoor'
  if(i===5&&!s.story[25]?.end)k='review'
  const compare=align.includes(i)
  const canPlace=fit.includes(i)&&api.build
  const partial={5:'Thử trên bản sao đã che tên. Dữ liệu gốc vẫn ở hồ sơ riêng.',16:'Dấu chân hiện khi xem ký ức A Mặc sau khi đã nhận chuông.',18:'Chiếu được đặt trong sảnh hoặc bếp theo nhánh. Có mèo con ghé nằm buổi sáng.',20:'Ở nhánh gửi hộp, có hình dấu chân trong hộp.',23:'Đặt ở vườn sẽ có người ghé mười phút đầu mỗi giờ.',26:'Quà bài học là chiếc đôn. Đơn chim gỗ tại bàn mộc kiếm được tiền.',28:'Ghi ký hiệu bên cạnh địa điểm. Vào Bản đồ để vẽ lại hoặc đi theo vệt son.'}
  function foldMap(turns=0){
   api.modal('Khung Soi Vết Gấp','<p>'+(turns===2?'Đường chấm vàng dẫn qua mương đá. Tảo đã được đổi đường. Em họ bà chưa từng được báo.':'Xoay để đưa chấm son vào vòng tròn bên trái. Đường bị khuất nằm ở đâu?')+'</p>'+row(btn('spinFrame','Xoay tờ trên',()=>foldMap((turns+1)%4)),btn('keepFrame','Về kỷ vật',()=>giftPage(7))),{set:'model',id:7,state:{turns,seen:[]},frame:3,layout:'clear evidence'})
  }
  const directions={2:'Đi tới giếng vườn, thử đủ hai lớp ván và đóng nêm.',3:'Gặp người chèo đò và tới đèn vườn. Mỗi chuông được đánh dấu riêng trên bản đồ.',4:'Tới đèn vườn. Sau khi buộc nút, nhìn từng cửa và nghe lời người ở đó.',8:'Đến tủ đồ rồi mở Gấu áo hai mặt để thử trong gương.',9:'Bàn nghỉ ở hiên nhận một phần canh và một đĩa hạt của hai vị khách.',13:'Hẹn người đưa thư tại Bảng việc. Hẹn lại nếu lỡ giờ.',6:'Khi mở khế của hai chị em Tất Lan và Tất Mận, có thể hỏi từng người ở bàn riêng.',12:'Mở Bảng bảy ngày, chọn một khách ăn ở quán rồi hỏi cách xưng hô. Thẻ treo ngoài quầy sẽ dùng cách gọi họ chọn.',21:'Khi có thư xác minh, chạm kẹp bên người gửi để kiểm dấu ngoài bì. Chỉ hồ sơ riêng mới nhận nội dung.',24:'Từ lần soi vật chứng tiếp theo, có thể cất gương trước khi mở. Hãy trở lại bàn khi khách muốn kể tiếp.'}
  modal(gift,'<small>'+kind+' · '+n+' · '+guest+' · Ngày '+s.gifts[i].day+'</small><p>' +use+'</p>'+(directions[i]?'<p>'+directions[i]+'</p>':'')+
   (compare?'<div class="timeline">'+f.facts.filter(x=>x.length>3).map((x,j)=>'<div><b>'+(j+1)+'</b><p>'+safe(x)+'</p></div>').join('')+'</div>':'')+
   (partial[i]?'<small>'+partial[i]+'</small>':'')+
   row(btn('returnPage','Về trang '+n,()=>page(i)),i===5?gold('matchInk','Đối chiếu dấu',()=>readInk()):i===28?gold('sketchRoute','Vẽ mốc',pointer):i===7?gold('foldMap','Chồng hai tờ',()=>foldMap()):i===13?gold('meetTime','Chọn giờ',()=>api.meeting()):canPlace?gold('installGift','Đặt trong quán',()=>api.build(i)):k!=='bench'?gold('findUse','Đi tới nơi dùng',()=>route(k)):''),{layout:'laws'})
 }
 return {page,gifts,clue,pointer}
}

