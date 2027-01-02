import {station} from './hearth.js'
import {preference} from './day.js'
import {isPet,wantsNight} from './hearings.js'
import {crest} from './memoirs.js'
import {btn,gold,row,grid,safe,tr,$} from './ui.js'
import {current,nights,tasks,files,verdict,sealed,occupied} from './souls.js'
const guide=[
 ['Bến Vong Xuyên','Con đã lìa trần. Hắc Bạch Vô Thường dẫn hồn đến Tam Sinh Quán nơi bờ âm giới. Câu Hồn Điệp của con mang ấn son giờ Tý song trống tên, trong khi Sổ Sinh Tử chỉ ghi đủ sáu hồn định kỳ, nên con tạm lưu lại chờ tra xét. Ta là Mạnh Bà; con giúp lão thân đón khách, sắp chỗ nghỉ, chăm bữa ăn, giữ sổ và sắc canh theo phiếu.'],
 ['Bảy dấu trên thẻ','Ngày đến tính là một; khách đến ngày ba thì ngày chín mới tới lượt xét. Đổi phòng hay dùng thêm món vẫn giữ nguyên thẻ cũ. Tiền âm phủ dùng trả bữa ăn và tiền phòng; lưu trú chỉ được gia hạn tối đa 3 ngày (trọn kỳ nghỉ không quá 4 ngày). Người thiếu tiền vẫn có chỗ nghỉ nơi hiên miễn phí.'],
 ['Điều còn thiếu','Phải hỏi phép khách trước khi soi vật chứng; khách từ chối thì lập tức dừng tay. Ghi tách bạch lời kể, nhân chứng và phần đối chiếu. Nếu thiếu chứng cứ, ghi rõ cần tìm gì và nhờ đúng người gửi bản xác minh. Một mảnh ký ức chẳng thể đại diện cho toàn bộ sự thật.'],
 ['Nghiệp và phước','Xem rõ ai đã chọn làm gì, vì duyên cớ nào, ai chịu thiệt hại và đã sửa sai hay chưa. Phước ghi nhận người được nâng đỡ; việc thiện không tự xóa bỏ tổn hại đã gây ra. Kiếp trước chỉ là bối cảnh soi chiếu, tiền âm phủ và Công Đức của trợ lý không mua được phán quyết.'],
 ['Hai đường và một chỗ đợi','Chỉ Phán Quan mới được ký quyết định. Có Phiếu Qua Cầu và khách tự nguyện buông bỏ mới sắc Canh Lãng Quên để đi đầu thai. Người nhận phạt giữ nguyên ký ức, Vô Thường dẫn xuống địa ngục theo đường riêng. Chưa đủ chứng cứ thì tạm lưu nơi hiên chờ xác minh; con có quyền xin kiểm tra thêm.'],
 ['Bếp và cầu','Canh thường để sưởi ấm hồn khí. Canh Hồi Ảnh chỉ nấu khi khách cho phép soi ký ức, hạ lửa rồi mới nhỏ Lệ Bỉ Ngạn. Canh Lãng Quên dùng nước Vong Xuyên đã lắng, một cánh Nguyệt Liên và Tinh Tử tắt ánh. Khách có quyền xin thêm thời gian; trợ lý tự tay tiễn khách ra cầu, chứng kiến qua bờ mới khép dòng sổ.']
]
const exhibit=(k,i)=>{
 const ledger='<path fill="#ffe6ac" d="M18 16L81 9L88 58L21 68Z"/><path d="M31 27L62 23M32 37L71 31M34 47L57 44"/><circle fill="#a33b2e" cx="70" cy="46" r="8"/>'
 const art={
 loom:['<path fill="#b34c4e" d="M22 13H71Q38 40 75 54H29Q6 52 22 13"/><path d="M29 16Q18 48 40 51M23 13L75 13"/><ellipse cx="75" cy="59" rx="8" ry="7" fill="#d49362"/><path fill="#e5ad66" d="M28 54H73V65H28Z"/>','<g stroke="#297771" fill="none" stroke-width="5"><ellipse cx="39" cy="34" rx="20" ry="22"/><ellipse cx="57" cy="34" rx="20" ry="22"/><path d="M25 50L12 64M73 48L91 61"/></g>',ledger],
 tax:['<circle cx="34" cy="21" r="13" fill="none" stroke-width="6"/><path stroke-width="7" d="M41 33L76 63M70 56L79 46M60 47L68 38"/>','<path fill="#6c9083" d="M36 11H64L59 24Q96 68 50 65Q4 68 41 24Z"/><path d="M34 24L70 21"/>',ledger],
 letter:['<path fill="#d89f65" d="M12 16H87V62H12Z"/><path fill="none" d="M12 16L50 48L87 16"/>','<path fill="#905435" d="M10 38Q47 48 91 35L73 56H25Z"/><path d="M27 44L48 20L71 41" fill="#b59159"/>',ledger],
 guest:['<rect x="20" y="14" width="60" height="48" rx="4" fill="#d9c094"/><path d="M28 28H72M28 40H64M28 50H54"/><circle cx="72" cy="48" r="7" fill="#9a372a"/>','<path fill="#3e6460" d="M16 54Q50 20 84 54Z"/><path d="M32 30H68L62 54H38Z" fill="#a8794c"/>',ledger]}
 return `<svg viewBox="0 0 100 76" width="90" height="65" stroke="#754327" stroke-width="2.4" aria-hidden="true">${(art[k]||[ledger,ledger,ledger])[i]}</svg>`
}
const defaultDeduce=(f,decision)=>{
 if(f.deduce)return f.deduce
 if(decision==='penalty')return {q:'Vì sao việc tốt trước đây không miễn trừ phần trách nhiệm trong hồ sơ này?',ok:0,opts:[
  ['Phước và Nghiệp tách bạch; sai phạm đã xác minh chưa khắc phục vẫn phải chuyển phạt.',''],
  ['Chỉ cần có một việc giúp người là đủ xóa mọi hành vi gây hại.','Sai luật âm giới. Việc thiện không tự xóa bỏ tổn hại.'],
  ['Hồ sơ còn thiếu bằng chứng nên chưa thể chuyển Phán Quan.','Ba mốc sự việc đã đối chiếu rõ ràng.']
 ]}
 if(decision==='wait')return {q:'Vì sao hồ sơ này cần lưu lại hiên đợi thay vì kết luận ngay?',ok:1,opts:[
  ['Vì lời kể ban đầu đã đủ kết tội không cần kiểm chứng.','Chưa đủ chứng cứ xác thực; không thể kết án theo suy đoán.'],
  ['Vì còn thiếu liên đối chiếu từ bên thứ ba; cần gửi Thư hẹn xác minh.',''],
  ['Vì có thể dùng tiền âm phủ để khép hồ sơ qua cầu sớm.','Tiền bạc và Công Đức không mua được phán quyết.']
 ]}
 return {q:'Điều gì là căn cứ cốt lõi để trình Phán Quan xét Phiếu Qua Cầu?',ok:2,opts:[
  ['Vì người trong cuộc đã quên sạch quá khứ nên không cần truy cứu.','Không ép buông ký ức khi chưa xét rõ trách nhiệm và sự tự nguyện.'],
  ['Vì chỉ cần làm một việc thiện là xóa được mọi lỗi lầm.','Phước không xóa Nghiệp; cần xem ai chịu thiệt và đã sửa sai hay chưa.'],
  ['Trách nhiệm từng phần đã tách bạch và khắc phục, không gán ghép oan sai.','']
 ]}
}
export function laws(api){
 const {talk,modal,act,route,end,sound,notify,fx}=api
 const S=()=>api.state,D=()=>S().docket
 const papers=(r)=>Array.from({length:7},(_,i)=>`<i class="${nights(S(),r)>i?'stamped':''}">${i+1}</i>`).join('')
 const days=r=>`<div class="stamps">${papers(r)}</div>`
 const go=(k,t='Đi tiếp')=>gold('goDuty',t,()=>route(k))
 const commit=(k,v)=>act('duty',[k,v])
 function manual(i=0){
  modal('Lời Mạnh Bà',`<div class="folio"><div>${guide.map(([t],j)=>btn('law'+j,t,()=>manual(j),j===i?'selected':'')).join('')}</div><article><small>${tr('Điều')} ${i+1} / 6</small><h3>${tr(guide[i][0])}</h3><p>${tr(guide[i][1])}</p></article></div>`+row(btn('backlog','Về Sổ',api.journal),i<5?gold('nextlaw','Lật trang',()=>manual(i+1)):gold('close','Gấp sổ',end)),{layout:'laws'})
 }
 function board(){
  const s=S(),d=D()
  let rows=Object.entries(d.guests).map(([id,g])=>{
   const ready=s.assistant&&s.lesson>=3&&nights(s,g)>=7&&!occupied(s,g)&&!sealed(g)&&(!g.status||g.status==='pass'&&g.deferred)&&!d.task&&!s.carry&&!s.pot&&!s.service&&!wantsNight(s,g)
   const label=g.arrived<1?'Trước ca đầu '+(1-g.arrived)+' ngày':'Vào ngày '+g.arrived
   const details=`<b>${safe(g.call||g.name)}</b><small>${label} · Xét ngày ${g.arrived+6}</small>${days(g)}<small>${g.home||'Đã rời quán'} · ${wantsNight(s,g)?'Nghỉ đến sáng mai':verdict[g.status]||(ready?'Đến lượt xét':occupied(s,g)?'Đang có hẹn hoặc dùng dịch vụ':'Ngày lưu trú '+nights(s,g))}</small>`
   return btn('resident-'+id,details,()=>{
    modal(safe(g.call||g.name),days(g)+(wantsNight(s,g)?'<b>A Mặc chưa sẵn sàng. Ngày mai hãy ghé lại.</b>':'')+`<p>${g.reason||g.correction||'Giữ bản gốc khi chuyển phòng hoặc nhận thêm món.'}</p>`+(g.prior?'<small>Trước đó · '+g.prior+'</small>':'')+row(
     s.gifts?.[12]&&g.profile!=null&&!sealed(g)&&!g.call?btn('askAddress','Hỏi cách xưng hô',()=>{
      const alias=preference(g.profile)
      modal('Thẻ Tên Trắng','<p>«Trên bảng đón khách, xin cứ gọi lão là '+safe(alias)+'. Tên trên chứng từ xin giữ trong sổ riêng.»</p>'+row(gold('recordAddress','Treo thẻ · '+safe(alias),()=>{if(act('address',id))board()}),btn('notYet','Chưa ghi',board)),{layout:'laws'})
     }):g.call?'<small>Đã đổi thẻ ngày '+g.namedDay+'</small>':'',
     g.record?.keys&&g.seen.length===3?btn('readTrace','Xem ba mốc',()=>table(g,true)):'',ready?gold('reviewSoul',g.deferred&&g.status==='pass'?'Hỏi lại ở hiên':'Đưa tới bàn xét',()=>{if(commit('select',id))route(tasks[d.task][0])}):d.active===id?go(tasks[d.task][0],tasks[d.task][1]):g.status==='wait'?go('mail','Tìm liên xác minh'):'',btn('backBoard','Lên bảng',board)),{layout:'laws'})
   },'tagCard')
  })
  modal('Bảng bảy ngày',`<small>Ngày ${s.day} · Mỗi thẻ có ngày đến và ngày xét riêng. Tiền phòng không đổi phán quyết.</small><div class="pegs">${rows.join('')}</div>`+row(btn('readLaw','Lời giảng',()=>manual()),btn('close','Rời bảng',end)),{layout:'board'})
 }
 function arrival(){
  const r={arrived:S().day}
  modal('Thẻ mới · Hứa Túc',`<p>Gắn vào ngày đến. Tính cả hôm nay là một. Đổi phòng hay ăn thêm vẫn giữ thẻ này.</p><div class="pegs">${btn('pinTag','<b>Hứa Túc</b><small>Vào ngày 1 · Xét ngày 7</small>'+days(r)+'Treo lên bảng',()=>{
   if(commit('hang')){sound.tap();talk('mentor','Mạnh Bà','«Bà Dệt đã lưu quán sáu đêm, nay vừa tròn ngày thứ bảy. Con hãy mang hồ sơ của bà ấy qua Bàn xét để đối chiếu.»',[go('review','Đến Bàn xét')])}
  },'tagCard')}<div class="tagCard"><b>Bà Dệt</b><small>Đã qua sáu đêm · Xét hôm nay</small>${days(D().guests.loom)}Đủ bảy dấu</div></div>`,{layout:'board'})
 }
 function submit(g){
  if(!commit('sign'))return
  sound.bell()
  modal(verdict[g.status],'<div class="sealPrint">ĐÃ KÝ</div><small>Phán Quan · '+safe(g.call||g.name)+' · Ngày '+g.signed+'</small><p>'+g.reason+'</p>'+
   row(g.status==='wait'?go('mail','Đến Thư hẹn'):go(tasks[D().task][0],tasks[D().task][1]),btn('later','Cất phiếu',end)),{layout:'laws'})
 }
 function setAside(){
  if(commit('setAside')){end();notify('Đã giữ nguyên vật chứng · Mở lại từ bảng bảy ngày')}
 }
 function deduceHtml(g,ded,errMsg,onSolved){
  if(g.deduced)return `<div class="deduceOk">✓ ${tr('Phỏng đoán chính xác · Có thể trình Phán Quan')}</div>`
  const opts=ded.opts.map(([label],idx)=>btn('deduce-'+idx,label,()=>{
   if(idx===ded.ok){if(commit('deduce')){sound.bell();onSolved()}}
   else onSolved(tr(ded.opts[idx][1]||'Hãy đối chiếu lại ba mảnh chứng cứ vừa lật.'))
  })).join('')
  return `<div class="deduceBox"><h4>${tr('Phỏng đoán · Kết nối manh mối')}</h4><p class="clueLine">${safe(tr(ded.q))}</p><div class="deduceList">${opts}</div>${errMsg?'<small class="deduceErr" role="status">'+safe(tr(errMsg))+'</small>':''}</div>`
 }
 function table(g,reviewOnly=false,miss=-1,dedErr=''){
  const f=g.record,n=g.seen.length,ready=n===3,number=String(g.story).padStart(2,'0')
  const icon=g.story?'<div aria-hidden="true" class="miniFace '+(g.story<=6?'firstSix':'')+'" style="background-image:url(book'+g.story+'.jpg)"></div>':''
  const slots=f.facts.map(([label],i)=>'<li class="'+(i<n?'filed':i===n?'nextSlip':'')+'"><b>'+['I','II','III'][i]+'</b>'+label+'</li>').join('')
  const intro='<div class="benchTop">'+icon+'<div><small>SỔ DUYÊN　/　'+number+'　·　'+safe(g.call||g.name)+'　·　'+(reviewOnly?verdict[g.status]||'Đang xét':'Ngày '+S().day)+'</small><h3>'+f.title+'</h3><ol>'+slots+'</ol></div></div>'
  const index=ready?[0,1,2]:[[2,0,1],[1,2,0],[2,1,0],[1,0,2]][(g.story+g.arrived)%4]
  const cards=index.map(i=>{
   const [title,line]=f.facts[i],locked=i<n
   const badge=g.story?crest(g.story):exhibit('guest',i)
   const html='<div class="row">'+badge+'<div><small>'+(locked?'✓ '+title:'Mảnh chứng cứ '+String.fromCharCode(65+index.indexOf(i)))+'</small>'+safe(line)+'</div></div>'
   if(locked||reviewOnly)return '<div class="slip fixed">'+html+'</div>'
   return btn('trace-'+f.keys[i],html,()=>{
    if(commit('trace',f.keys[i])){sound.tap();table(g)}else table(g,false,i)
   },'slip'+(miss===i?' wrong':''))
  }).join('')
  const instruction=ready?(g.deduced?'Đã kết nối manh mối. Có thể trình lên Phán Quan.':'Kết nối manh mối trước khi trình Phán Quan.'):('Chọn chứng cứ khớp với mốc '+(n+1)+'　·　'+f.questions[n])
  const help=miss<0?'':'<small role="status">Mảnh chứng cứ này thuộc mốc khác. Hãy xem lại phần “'+f.facts[n][0]+'”.</small>'
  const dedBlock=ready&&!reviewOnly?deduceHtml(g,defaultDeduce(f,f.decision),dedErr,err=>table(g,false,-1,err||'')):''
  const coda=ready&&g.story&&S().story[g.story]?'<div class="postscript"><small>Khép trang '+number+' · Ngày '+S().story[g.story].closedDay+'</small>'+safe(f.closing)+'</div>':''
  const attach=g.correction?'<div class="postscript"><small>Liên bổ sung · '+safe(f.paper)+'</small>'+safe(g.correction)+'</div>':''
  const acts=reviewOnly?row(btn('backBoard','Lên bảng',board)):row(btn('setAside','Gác sổ',setAside),g.story?btn('consult','Đọc lại lời kể',()=>api.ties.page(g.story)):'',gold('submit','Trình Phán Quan',()=>submit(g),!ready||!g.deduced))
  modal(reviewOnly?'Lưu án':'Bàn xét',intro+(reviewOnly?'':'<b class="prompt">'+instruction+'</b>')+help+'<div class="proofRack">'+cards+'</div>'+dedBlock+coda+attach+(reviewOnly&&g.reason?'<p>'+safe(g.reason)+'</p>':'')+acts,{layout:'laws book hearing'})
 }

 function ledger(){
  const g=current(S()),f=g.record||files[g.file],j=g.seen.length
  if(f.keys)return table(g)
  const facts=f.facts.map(([title],i)=>btn('proof'+i,`<small>${['I　Nghiệp','II　Phước','III　Đối chiếu'][i]}</small><b>${title}</b>${i<j?'<span>✓ Đã đối chiếu</span>':'<span>Lật vật chứng</span>'}`,()=>{if(i===j&&commit('mark',i)){sound.tap();ledger()}else if(i<j)ledgerView(i)},'proof '+(i===j?'selected':''),i>j)).join('')
  function ledgerView(i,dedErr=''){
   const ded=j===3?deduceHtml(g,defaultDeduce(f,f.decision),dedErr,err=>ledgerView(i,err||'')):''
   const cue=i<0?'Bước 1: Lật lần lượt ba vật chứng bên trái để đối chiếu Nghiệp, Phước và chứng từ. Bước 2: Hoàn tất phần Phỏng đoán rồi trình Phán Quan.':f.facts[i][1]
   modal(g.call||g.name,`<div class="folio"><div>${facts}</div><article>${i>=0?`<div class="exhibitCard">${exhibit(g.file||'guest',i)}<div><small>VẬT CHỨNG ${['I','II','III'][i]}　·　${f.title}</small><h3>${f.facts[i][0]}</h3></div></div>`:`<small>HỒ SƠ　/　${f.title}</small><h3>Xếp lại sự việc</h3>`}<p class="clueLine">${cue}</p>${g.correction?'<p>'+g.correction+'</p>':''}<small>${j} / 3 vật chứng đã mở</small>${ded}</article></div>`+row(D().intro?'':btn('setAside','Gác sổ',()=>{if(commit('setAside')){end();notify('Đã giữ nguyên vật chứng · Mở lại từ bảng bảy ngày')}}),btn('explain','Vì sao xét riêng?',()=>talk('mentor','Mạnh Bà',guide[3][1],[gold('return','Về hồ sơ',ledger)])),gold('submit','Trình Phán Quan',()=>submit(g),j!==3||!g.deduced)),{layout:'laws'})
  }
  ledgerView(j-1)
 }
 function documents(){
  let list=Object.entries(D().guests).filter(([,g])=>g.status==='wait')
  if(!list.length)return false
  const slips=list.map(([id,g])=>{
   const source=g.record?.paper||(g.file==='letter'?'Liên trạm · Sau vỡ đê':'Kho Sổ · Hai dấu khác nhau')
   const clip=S().gifts?.[21]
   function attach(){
    if(commit('document',id))modal('Đã kẹp liên bổ sung','<small>'+safe(g.call||g.name)+'</small><p>'+g.correction+'</p>'+row(go('review','Trở lại Bàn xét')),{layout:'laws'})
   }
   function envelope(inner=false){
    const edge=source.split(' · ')[0]
    const content=inner?'<small>Người nhận · '+safe(g.call||g.name)+'</small><h3>'+safe(source)+'</h3><p>Đối chiếu yêu cầu của Phán Quan</p><p>'+safe(g.reason)+'</p>':'<h3>'+safe(edge)+'</h3><p>Dấu nơi gửi còn nguyên. Tên khách và nội dung nằm dưới lớp giấy niêm.</p>'
    modal('Kẹp Thư Kép',row(btn('outer','Trích công khai',()=>envelope(),inner?'':'selected'),btn('inner','Hồ sơ riêng',()=>envelope(true),inner?'selected':''))+content+
     row(btn('leaveMail','Gác thư',documents),inner?gold('attach','Kẹp vào đúng hồ sơ',attach):''),{layout:'laws'})
   }
   return btn('doc-'+id,clip?'Kẹp thư　·　'+safe(source.split(' · ')[0])+'　·　'+(list.findIndex(a=>a[0]===id)+1):'<b>'+safe(g.call||g.name)+'</b> · '+safe(source),()=>clip?envelope():attach())
  })
  modal('Thư xác minh',slips.join('')+btn('stories','Mở thư khác',()=>api.openCase('mail')),{layout:'laws'})
  return true
 }
 function kettle(){
  const g=current(S()),m=g.mixture
  const key=['water','petal','star','round','round','ladle'][m.stage]
  const fire=m.fire===2||m.stage>0&&m.fire!==1
  const pick=(id,title,code,icon)=>[id,title,()=>{
   if(commit('cook',code)){
    sound.tap()
    if(g.cooked){end();fx('lift',null,.95);notify('Cầm chắc bát · Đi tới hiên')}else kettle()
   }else notify(m.fire===2?'Lửa quá vượng, hãy hạ lửa để vân ánh hiện lại.':'Hãy làm theo đúng thứ tự ghi trên thẻ bếp.')
  },icon,code===key&&!fire]
  const note=m.fire===2?'Vân ánh vỡ tan. Hạ lửa ngay để giữ tinh túy canh.':fire?'Hạ lửa trước khi tiếp tục.':['Rót nước Vong Xuyên đã lắng','Thả một cánh Nguyệt Liên','Thêm Tinh Tử đã tắt ánh','Khuấy thuận vòng 0/2 · Theo chiều kim đồng hồ','Khuấy thuận vòng 1/2 · Chờ vân ký ức tan','Mặt nước đã lặng, múc ra bát'][m.stage]
  station(api,{title:'Canh Lãng Quên',guest:(g.call||g.name)+' · Đã thuận ý',cam:'ritual',hue:'ceremony',note,
   guide:fire?'Hạ lửa rồi làm tiếp':key==='ladle'?'Đã lắng · Múc ra bát':null,turn:key==='round'&&!fire?'circle':null,heat:m.fire,
   stock:[pick('pour','Nước lắng','water','water'),pick('petal','Nguyệt Liên','petal','petal'),pick('star','Tinh Tử','star','star')],
   fire:[pick('lowFire','Lửa nhỏ','low'),pick('hotFire','Lửa lớn','hot')],
   actions:[pick('circle','↻ Khuấy','round'),pick('ladle','Múc canh','ladle')]})

 }
 function use(k){
  const s=S(),d=D(),g=current(s),task=d.task
  if(k==='mail'&&documents())return true
  if(k!==(tasks[task]?.[0])){
   if(k==='review'||k==='rest'||k==='bridge'||k==='gate'){board();return true}
   return false
  }
  if(task==='tag')talk('mentor','Mạnh Bà','«Hứa Túc vừa ghé quán. Con hãy treo thẻ cho ông ấy. Nghỉ nơi hiên luôn miễn phí; bữa ăn và phòng riêng tính bằng tiền âm phủ, giữ tối đa thêm ba đêm.»',[gold('tags','Cầm thẻ',arrival)])
  if(task==='read'){
   if(!g.seen.length&&!g.story)talk('mentor','Mạnh Bà',guide[4][1],[gold('book','Mở sổ xét',ledger)])
   else ledger()
  }
  if(task==='consent'){
   if(isPet(g)){
    const sleep=wantsNight(s,g)
    const postpone=()=>{if(commit('rest')){end();notify(sleep?'A Mặc xin nghỉ đến sáng mai.':'Đã cất phiếu. Hỏi lại khi khách muốn.')}} 
    talk('rest','Mạnh Bà',sleep?'«A Mặc đã quay đầu nằm xuống. Đừng vội sắc canh; hãy để nó nghỉ trọn đêm nay, sáng mai con tới hỏi lại.»':'«Hãy để nó tự bước lại gần. Uống canh là buông ký ức trước lúc qua cầu; hễ nó tránh đi thì con cứ cất phiếu lại.»',[
     sleep?gold('sleepDog','Để A Mặc ngủ',postpone):gold('askSoul','Lùi lại một bước',()=>talk('rest',g.call||g.name,g.record.line,[
      gold('allow','Đón dấu thuận ý',()=>{if(commit('allow'))route('pot')}),btn('waitSoul','Cho nghỉ thêm',postpone)]))
    ])
    return true
   }
   const ask=()=>talk('rest',g.call||g.name,g.deferred?'Tôi đã nghĩ thông suốt, nay xin bước tiếp.':(g.record||files[g.file]).line,[gold('allow','Nghe lời đồng ý',()=>{
    if(commit('allow'))talk('rest',g.call||g.name,'Ta thuận ý uống Canh Lãng Quên để lên đường đầu thai. Xin gửi lại những duyên cũ nơi quán này.',[go('pot','Về bếp')])
   }),btn('waitSoul','Để khách nghỉ thêm',()=>{if(commit('rest')){end();notify('Phiếu vẫn còn · Chưa nấu canh')}})])
   talk('mentor','Mạnh Bà','«Dù đã có Phiếu Qua Cầu, con vẫn phải hỏi ý khách. Uống Canh Lãng Quên là buông bỏ ký ức trước khi đầu thai; khách có quyền ở lại thêm nếu chưa sẵn lòng.»',[gold('askSoul','Hỏi ý khách',ask)])
  }
  if(task==='brew'){
   if(g.mixture.stage)kettle()
   else talk('mentor','Mạnh Bà','«Bát vàng dùng để ấm hồn khí; riêng vân lam chỉ tan trong Canh Lãng Quên. Hãy nhìn tay lão thân hạ lửa rồi thả Nguyệt Liên. Nếu muốn soi ký ức, bắt buộc phải xin phép và sắc riêng Canh Hồi Ảnh.»',[gold('tryBrew','Đứng vào bếp',kettle)],{cam:'demoritual'})
  }
  if(task==='bowl')talk('rest',g.call||g.name,isPet(g)?'Nó tự bước đến sát miệng bát. Đặt xuống thật nhẹ nhàng.':'Ta đã sẵn lòng. Đa tạ đã kiên nhẫn chờ đợi.',[gold('offerSoul','Trao Canh Lãng Quên',()=>{
   end();fx('sip',()=>{if(commit('drink')){sound.bell();notify('Ký ức đã lắng · Cùng khách ra cầu')}},4.2)
  })])
  if(['depart','transfer'].includes(task)){
   const cross=task==='depart'
   talk(k,cross?(g.call||g.name):'Vô Thường',cross&&isPet(g)?'Bốn chân nhỏ đã chạm ván cầu. Cùng bước tới đầu cầu.':cross?'Đường xa mà lòng nhẹ tênh. Xin đi cùng ta tới chân cầu.':'Ta đã tiếp nhận giấy chuyển của Phán Quan. Giữ nguyên ký ức; ta sẽ dẫn người này xuống địa ngục nhận phạt.',[
    gold('escort',cross?'Tiễn qua cầu':'Trao giấy chuyển',()=>{if(commit('walk')){end();sound.bell()}})
   ])
  }
  if(task==='key')talk('mentor','Mạnh Bà','«Con đã tiễn trọn một lượt đúng phép. Đây là chìa khóa quán. Hứa Túc mới đến, bát canh của ông ấy chỉ để sưởi ấm tay. Con hãy cùng lão thân xem khay hai bát.»',[gold('keys','Nhận chìa khóa',()=>{if(commit('keys'))route('pot')})])
  return true
 }
 return {board,manual,use}
}
