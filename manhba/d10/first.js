import {station} from './hearth.js'
import {knowsInn} from './day.js'
import {btn,gold,row,grid,token,safe,tr} from './ui.js'
export function lesson(api){
 const {modal,end,talk,act,notify,route,fx,sound}=api
 let s=api.state,n=s.lesson
 const next=()=>{if(act('next')){end();sound.tap()}}
 const go=(label,callback=next)=>gold('next',label,callback)
 function tour(step=0,onDone=()=>api.beginName('normal')){
  const stops=[
   ['Sảnh tiếp linh','tour0','Đây là Sảnh tiếp linh. Phía trước là Quầy đón khách cùng Bảng bảy ngày ghi dấu kỳ lưu trú của từng vong hồn; bên hữu là Bàn xét, còn lối nam thông ra Nại Hà Kiều và Trạm Vô Thường.'],
   ['Nhà ăn · Lầu Mai','tour1','Bên tây sảnh là Nhà ăn Lầu Mai. Khách vãng lai ngồi dùng linh canh ấm tại các bàn mai, trúc; riêng khay hai bát đặt cho những mối duyên còn vương.'],
   ['Bếp canh','tour2','Đây là Bếp canh. Vạc đồng giữa gian dùng sắc canh thường cho khách qua đường, Canh Hồi Ảnh khi được phép soi ký ức, và Canh Lãng Quên chỉ nấu lúc đã có Phiếu Qua Cầu.'],
   ['Dược Viên','tour3','Sau bếp là Dược Viên với hai luống đất gieo linh thảo, giếng đá cổ và bờ cỏ ven sông để hái thêm thảo dược mỗi ngày.'],
   ['Bến Vong Xuyên','tour4','Ngoài cổng nam là Bến Vong Xuyên, nơi thuyền đò đưa linh hồn mới lìa trần men theo hàng đèn bước vào Tam Sinh Quán. Nay con đã tường tận đường đi lối lại trong quán.']
  ]
  const [roomTitle,cam,desc]=stops[step]
  const finish=()=>{s.tourDone=true;s.rev++;api.store();sound.tap();onDone()}
  const doneLabel=s.name?'Hoàn tất tham quan':'Ghi sổ nhận việc'
  talk('mentor',tr('Mạnh Bà')+' · '+tr(roomTitle),tr(desc),[
   step<stops.length-1?gold('tourNext',tr('Xem gian tiếp · ')+tr(stops[step+1][0]),()=>{sound.tap();tour(step+1,onDone)}):gold('tourDone',doneLabel,finish),
   step<stops.length-1?btn('skipTour','Bỏ qua tham quan',finish):''
  ],{cam,layout:'clear'})
 }
 function ask(answer='<em>Tâm thanh ·</em> Ngỡ rằng Mạnh Bà nơi âm giới là bậc lão phụ dữ dằn đáng sợ, nào hay trước mắt lại là bậc trưởng giả điềm tĩnh dưới ánh đèn dầu.<br><br>«Ta là Mạnh Bà. Con đã lìa trần thế, hiện đang ở Tam Sinh Quán bên bờ âm giới. Trên Câu Hồn Điệp của con mang ấn son giờ Tý nhưng cột tên bỏ trống, trong khi Sổ Sinh Tử chỉ ghi đủ sáu hồn đã định kỳ. Vì vậy con tạm lưu lại đây chờ kiểm chứng theo phép.»'){
  talk('mentor','Mạnh Bà',tr(answer),[
   btn('death','Vì sao trên Câu Hồn Điệp lại trống tên?',()=>ask('«Sổ Sinh Tử đêm nay ghi đủ sáu vị khách theo lệnh câu hồn, song giấy điệp mang ấn son giờ Tý của con lại không lưu danh tánh. Trước khi Phán Quan tra rõ nguyên do, chớ vội tin lời đồn hay nhận ký ức của kẻ khác làm của mình.»')),
   btn('soup','Con có phải uống Canh Lãng Quên chăng?',()=>ask('«Lão thân không bao giờ ép hồn uống canh. Chỉ khi Phán Quan ký Phiếu Qua Cầu và chính vong hồn tự nguyện buông bỏ, ta mới sắc Canh Lãng Quên.»')),
   btn('lawsRule','Luật 7 ngày & ba đường',()=>ask('«Mỗi vong hồn có thẻ tính riêng bảy ngày kể từ hôm nhập quán; đổi phòng hay dùng bữa không đặt lại số ngày. Lưu trú tối đa gia hạn 3 ngày (trọn kỳ nghỉ không quá 4 ngày). Chỉ Phán Quan mới được ký: Đầu thai (Canh Lãng Quên và qua Nại Hà Kiều), Chuyển phạt (Lối Vô Thường, giữ nguyên ký ức), hoặc Chờ xác minh nơi hiên miễn phí. Việc thiện không tự xóa tội lỗi; tiền âm phủ và Công Đức của trợ lý không mua được phán quyết.»')),
   go('Con có thể giúp gì nơi quán?',()=>talk('mentor','Mạnh Bà',tr('«Trong lúc chờ tra xét danh tánh, con hãy làm trợ lý cho lão thân: đón khách, sắp chỗ nghỉ, giữ sổ bảy ngày, hỏi phép trước khi soi vật chứng và sắc canh theo phiếu. Khách có quyền từ chối. Con được phép xin tra thêm chứng cứ, còn quyền phán quyết chỉ thuộc về Phán Quan.»'),[
    go('Con nhận việc',()=>s.tourDone?api.beginName('normal'):tour(0,()=>api.beginName('normal'))),
    btn('tour','Tham quan các gian trước',()=>tour(0,()=>ask())),
    btn('again','Hỏi lại',()=>ask())])),
   knowsInn()?btn('quick','Con đã biết việc',()=>talk('mentor','Mạnh Bà',tr('«Nếu đã thạo lệ quán, vậy hãy nhận chức trợ lý giúp lão thân. Ta lo khay của Hứa Túc và thắp đèn vườn; con ra bàn mai đón khách.»'),[
    gold('beginShift','Con nhận việc',()=>{s.tourDone=true;api.beginName('quick')}),
    btn('repeat','Học lại cùng bà',()=>ask())])):''])
 }
 function scrollArt(side){
  return `<div class="flood ${side}" aria-hidden="true"><svg class="floodSvg" viewBox="0 0 420 190" preserveAspectRatio="xMidYMid slice">
   <defs>
    <linearGradient id="skyWash" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#232c3d"/><stop offset="55%" stop-color="#48566a"/><stop offset="100%" stop-color="#1e2736"/></linearGradient>
    <linearGradient id="waterWash" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#192330"/><stop offset="50%" stop-color="#2e4456"/><stop offset="100%" stop-color="#18212d"/></linearGradient>
    <radialGradient id="beaconGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffe7a8" stop-opacity=".95"/><stop offset="38%" stop-color="#f2973d" stop-opacity=".58"/><stop offset="100%" stop-color="#f2973d" stop-opacity="0"/></radialGradient>
   </defs>
   <rect width="420" height="190" fill="url(#skyWash)"/>
   <path d="M0 98 Q75 62 150 86 T295 72 T420 92 L420 190 L0 190 Z" fill="#212a36" opacity=".65"/>
   <path d="M0 112 Q85 95 165 104 Q245 78 330 85 L420 100 L420 190 L0 190 Z" fill="#18212b"/>
   <g class="inkMist" fill="#c9d6df" opacity=".18">
    <ellipse cx="120" cy="96" rx="110" ry="13"/><ellipse cx="305" cy="84" rx="95" ry="11"/>
   </g>
   <g class="inkRain" stroke="#b9cbdb" stroke-width="1" stroke-linecap="round" opacity=".32">
    <path d="M40 12 L25 58 M95 8 L78 55 M160 18 L142 66 M220 10 L204 56 M285 16 L268 62 M345 9 L330 58 M395 18 L378 65"/>
   </g>
   <g class="shelterGroup">
    <path d="M276 82 L308 56 L342 82 Z" fill="#3a2822" stroke="#181210" stroke-width="2"/>
    <path d="M272 82 Q308 75 346 82" fill="none" stroke="#856144" stroke-width="2.5"/>
    <rect x="284" y="82" width="48" height="28" fill="#4f372d" stroke="#1a1210" stroke-width="1.5"/>
    <rect x="301" y="88" width="14" height="22" fill="#251814"/>
    <circle class="lanternPulse" cx="308" cy="96" r="24" fill="url(#beaconGlow)"/>
    <circle class="lanternCore" cx="308" cy="96" r="4.2" fill="#fff0be"/>
    <path class="smokeWisp" d="M308 58 Q298 44 278 34 Q256 26 232 24" fill="none" stroke="#d9d5c8" stroke-width="2.2" stroke-dasharray="4 3" opacity=".55"/>
   </g>
   <path d="M0 122 Q105 110 210 123 T420 118 L420 190 L0 190 Z" fill="url(#waterWash)"/>
   <g class="waveLines" fill="none" stroke="#85a6ba" stroke-width="1.4" opacity=".48">
    <path d="M12 138 Q56 130 98 138 T188 136 T282 139 T376 135"/>
    <path d="M34 156 Q84 146 134 156 T232 153 T330 158 T410 152"/>
    <path d="M-10 172 Q48 164 106 173 T212 170 T318 175 T420 169"/>
   </g>
   <g class="houseGate">
    <path d="M16 128 L16 62 L138 62 L138 128 Z" fill="#2b1e1b" stroke="#160f0d" stroke-width="2"/>
    <path d="M6 62 Q78 34 148 62 Z" fill="#201819" stroke="#6d4f38" stroke-width="2"/>
    <rect x="64" y="76" width="54" height="52" fill="#4d3227" stroke="#221510" stroke-width="2"/>
    <line x1="91" y1="76" x2="91" y2="128" stroke="#1d110d" stroke-width="2"/>
    <rect class="doorBolt" x="68" y="99" width="46" height="6" rx="2" fill="#9a6e47" stroke="#2d1c13" stroke-width="1.2"/>
    <path d="M22 126 Q78 118 144 128" fill="none" stroke="#86adc2" stroke-width="2.6" opacity=".68"/>
   </g>
   <rect x="382" y="16" width="22" height="36" rx="2" fill="#9e3328" opacity=".88"/>
   <text x="393" y="39" text-anchor="middle" fill="#f7e4bc" font-size="13" font-family="Georgia,serif">許</text>
  </svg></div>`
 }
 if(n===0)return talk('you','Tâm thanh · Người vừa tỉnh',tr('Đây là… dung mạo của ta sao? Lồng ngực chẳng còn nhịp đập, trong tâm trí chỉ vọng lại hai tiếng gõ cửa. Nơi tay áo giữ một tờ Câu Hồn Điệp đóng ấn son giờ Tý, nhưng cột tên lại bỏ trống…'),[go('Rút tay khỏi mặt nước')])
 if(n===1)return talk('guide','Người chèo đò',tr('«Đây là bến Vong Xuyên nơi bờ âm giới. Kẻ mới lìa trần dầu chưa nhớ được tên mình cũng chớ hoảng. Cứ men theo hàng đèn kia, Mạnh Bà đang đợi trước cửa Tam Sinh Quán.»'),[go('Đứng dậy đi tiếp')])
 if(n===2)return ask()
 if(n===3)return talk('mentor','Mạnh Bà',tr('«Bát này là canh thường để sưởi ấm tay chân, khác hẳn Canh Lãng Quên con vừa dùng tiễn bà Dệt. Hãy giúp lão thân chào vị khách đang giữ khay, rồi hỏi xem ông ấy đang đợi ai.»'),[go('Nhận bát ấm',()=>{next();fx('warm')}),!s.tourDone?btn('tourView','Tham quan các gian trước ca trực',()=>tour(0,()=>lesson(api))):''],{cam:'demo'})
 if(n===4)return talk('tray','Hứa Túc',tr('«Phiền lấy giúp lão hai bát trên cùng một khay. Em gái ta quen cầm đũa tay trái. Chớ dọn chiếc ghế trống ấy đi, nhỡ nó về muộn lại không có chỗ ngồi.»'),[go('Để ghế cạnh ông')])
 if(n===5)return modal('Hai vệt đũa son','<p>'+tr('Một vệt đã mòn tới tận thớ gỗ, một vệt vẫn giữ nguyên sắc son. Xoay khay về phía ánh đèn để nhìn rõ thói quen của hai anh em.')+'</p>'+row(go('Xoay khay',()=>{next();notify(tr('Vệt bên trái đã mòn tới tận gỗ.'))})),{cam:'tray',who:'tray',layout:'clear'})
 if(n===6)return talk('tray','Hứa Túc',tr('«Đêm ấy đê vỡ. Ta đã vội cài then cửa trước khi em gái về tới nhà. Giá như khi ấy ta chịu nán lại thêm một khắc…»'),[
  go('Xin phép soi khay',()=>talk('tray','Hứa Túc',tr('«Được. Song chỉ soi chuyện đêm vỡ đê thôi.»'),[go('Nhận lời',()=>{next();fx('mirror')})])),
  btn('wait','Ngồi đợi thêm',end)])
 if(n===7){
  if(s.recall&&!s.recall.ready){
   const n=s.recall.step
   const key=['base','low','tear','slow','mist'][n]
   function pick(k,title,icon){
    return ['memory-'+k,title,()=>{
     if(!act('mist',k))return notify(tr('Hãy làm theo đúng thứ tự ghi trên thẻ bếp.'))
     sound.tap()
     if(s.recall.ready){notify(tr('Đã đậy bát · Mở hơi trên khay'));route('tray')}
     else lesson(api)
    },icon,k===key]
   }
   return station(api,{title:'Canh Hồi Ảnh',guest:tr('Hứa Túc · Đã cho phép soi đêm vỡ đê'),hue:'echo',cam:'memoryPot',
    note:tr(['Rót nước sương, chờ sôi.','Hạ lửa để giữ nguyên giọt lệ.','Thêm một giọt Lệ Bỉ Ngạn.','Đảo ngược chiều kim đồng hồ một vòng.','Vân đỏ đã nổi. Hứng hơi dưới nắp.'][n]),
    stock:[pick('base','Nước sương','water'),pick('tear','Lệ Bỉ Ngạn','tear')],
    guide:key==='mist'?'Đậy bát để giữ hơi':key==='low'?'Hạ lửa để giữ giọt lệ':null,turn:key==='slow'?'memory-slow':null,reverse:true,heat:n>1?1:0,fire:[pick('low','Hạ lửa')],
    actions:[pick('slow','↺ Đảo một vòng'),pick('mist','Đậy bát')]})
  }
  const see=side=>{
   const found=side==='gate'?'Hứa Túc đóng then cửa để ngăn nước lũ tràn vào nhà.':'Em gái nhóm lửa phía lán cao để anh nhìn thấy lối sang bờ.'
   if(!s.clues.includes(found)){s.clues.push(found);s.rev++;api.store()}
   const art=scrollArt(side)
   modal(side==='gate'?'Hứa Túc · Trong nhà':'Em gái · Lán bên kia đê',art+(s.recall?.ready?'<small>'+tr('Nhìn qua hơi canh')+' · '+tr(side==='gate'?'Nước đã dâng ngang bậu cửa.':'Làn khói nghiêng về phía mái nhà cũ.')+'</small>':'')+`<p>${tr(found)}</p>`+row(btn('other',side==='gate'?'Sang bờ đối diện':'Nhìn từ trong nhà',()=>see(side==='gate'?'fire':'gate')),s.clues.length>=2?go('Khép gương'):''))
  }
  if(s.recall?.ready)return talk('mentor','Mạnh Bà',tr('«Con hãy mở nắp, để làn hơi men theo vệt đũa. Chỉ soi đúng đêm ông ấy đã ưng thuận; bát canh này tuyệt đối không dùng để đầu thai.»'),[go('Mở hơi trên khay',()=>see('gate'))],{cam:'reflect'})
  return talk('mentor','Mạnh Bà',tr('«Ta nghiêng gương trên khoảng trống. Con thấy vệt sáng chứ? Có thể soi thẳng qua gương, hoặc dùng hơi Canh Hồi Ảnh để thấy rõ đường nước đêm ấy.»'),[go('Soi vệt đũa',()=>see('gate')),btn('brewMemory','Xin nấu Canh Hồi Ảnh',()=>talk('tray','Hứa Túc',tr('«Ta thuận ý dùng hơi canh. Nhưng chỉ soi đêm ấy thôi.»'),[gold('acceptMemory','Nhận lời và đến bếp',()=>{if(act('mist','begin'))route('pot')}),btn('noMemory','Thôi, dùng gương',()=>lesson(api))]))],{cam:'reflect'})
 }
 if(n===8)return talk('tray','Hứa Túc',tr('«Nó đã nhóm lửa ở lán bên kia ư? Vậy mà suốt ngần ấy năm ta cứ ngỡ đêm ấy nó còn đứng ngoài cửa.»'),[
  go('Kể ông nghe về lối lên cao',()=>talk('mentor','Mạnh Bà',tr('«Hai người kiếp trước từng là khách lạ trú mưa chung một mái hiên, đến đời này vẫn chừa nửa chỗ cho nhau. Con mang biếu ông một bát Canh Liên Tâm Vong Xuyên.»'),[go('Con theo bà vào bếp')])),
  btn('retry','Xem lại đêm vỡ đê',()=>{s.lesson=7;api.store();lesson(api)})])
 if(n===9)return talk('mentor','Mạnh Bà',safe(s.name)+tr(', hãy nhìn tay lão thân. Trước bỏ một phần Liên Tâm Âm Giới vào vạc, khuấy thuận một vòng cho linh khí hòa tan, rồi giữ lửa nhỏ cho dậy hương thanh. Đây là canh thường để dưỡng tâm an thần, khác hẳn Canh Lãng Quên. Con thử tự tay sắc một bát xem.'),[go('Để con nấu',()=>{next();api.cook()}),btn('again','Xem lại',()=>lesson(api))],{cam:'demo'})
 if(n===10)return api.cook()
 if(n===11)return talk('tray','Hứa Túc',tr('«Ta muốn để lại một bát cho em gái. Nên đặt ở đâu để lời hẹn này không níu bước chân nó?»'),[
  gold('stay','Đặt bên cạnh ông',()=>api.give(0,1)),btn('send','Đặt ở bệ ký ức',()=>api.give(0,2))])
 if(n===12)return modal('Đèn dẫn ra vườn',row(token(1),tr('Một dấu sen Công Đức vừa in vào sổ.'))+'<p>'+tr('Đặt dấu sen vào bấc đèn để mở lối ra Dược Viên, Chợ Linh Giới và bàn mai. Từ đây con tự đón khách, theo dõi bảng 7 ngày, bài trí quán hoặc về phòng nghỉ ngơi.')+'</p>'+row(go('Thắp đèn · Mở quán',()=>{next();fx('light');sound.bell();notify(tr('Vườn đã mở · Khách đang đến bàn mai'))})),{cam:'',layout:'clear'})
}
