export const volume6={
 26:{name:'Từ Vân Nguyệt',title:'Người có mọi thứ trừ một buổi chiều',item:'Hộp gỗ nhỏ',crest:'M6 18H42V38H6ZM6 24H42M24 19V38M15 14Q7 1 23 13Q36 1 34 13M23 13V18',
 open:'Có chỗ nào chưa ai biết tôi từng làm gì không? Cho tôi một buổi chiều. Lần này tôi tự chọn việc.',
 found:'Ba hộp quà cùng cỡ. Hộp thứ tư nhỏ hơn, đựng dao gọt gỗ và mẩu cây.',
 allow:'Cứ nhìn cả xưởng của Nghi. Chị ấy đã cho mượn chìa khóa rồi, cứ vào từ cửa trong.',
 need:['family','bench','winter','grip','son'],
 pending:['Có hộp nào bà tự gấp?','Mặt trong xưởng có gì?','Ghép ba vết gọt.','Chỗ lõm vừa tay ai?'],
 play({step,f,view,choose,all,take,stepTo,fail,turn,set,ending}){
  if(step===2)return view('Hộp của ai?',f.peek?['Nhận chức. Mẹ chọn ngày.','Thành thân. Cha chọn nhà.','Đặt tên con. Ông chọn chữ.'][f.peek-1]:'Ba hộp buộc dây cùng màu, hộp nhỏ có sợi gỗ thừa. Mở chiếc do Nguyệt chọn.',[
   ...['Nhận chức','Cưới','Đặt tên'].map((l,i)=>turn('gift'+i,l,()=>set('peek',i+1))),
   take('family','Hộp tự gấp','Nguyệt tự chọn một chiều làm đồ chơi cho con, rồi cất đi khi nghe chê phí sức.')])
  if(step===3)return view('Xưởng Bạch Nghi',f.facts.at(-1),[
   choose('bench','Bên bàn gọt','Nghi · Kiếp trước cùng học một thầy. Tôi xin giữ xưởng. Nguyệt xin một lịch đều.'),
   choose('winter','Gác ngủ','Nghi · Mùa đông nợ tiền thuê ta ngủ ở kho. Ta từng muốn đổi với bà một mùa để chăm người ốm.'),
   all('bench','winter')?stepTo('wood','Xem con chim gỗ'):''])
  if(step===4){
   const i=f.carve||0
   return view('Ba vết gọt · '+i+' / 3',['Khối thô có một rãnh nhọn ở đầu. Ghép mỏ trước.','Còn vệt chéo ở lưng. Cánh phải hướng lên.','Mép bụng sờn nhẵn. Ghép miếng lót tay.','Chỗ lõm ở bụng có vệt mòn nhỏ bằng một đầu ngón tay.'][i],[
    ...['Mỏ','Tựa tay','Cánh'].map((l,j)=>{let k=[0,2,1][j];return k===i?turn('carve'+k,l,()=>set('carve',k+1)):k<i?'':fail('wrong'+k,l,'Thử theo rãnh liền với vết vừa gọt.')}),
    i===3?take('grip','Ướm chỗ bấu','Mẫu chim cuối có chỗ bấu vừa khít tay trẻ. Nguyệt đã tự thêm chi tiết đó.'):''])
  }
  if(step===5)return view('Từ Đạt · Trong túi áo','“Mẹ bảo không ai cần nó. Thế sao mẹ biết phải khoét chỗ cho con cầm? Con đã giữ nó hơn hai mươi năm.”',[
   take('son','Trả chim cho Đạt','Đạt giữ chim, xin đến nghe mẹ kể khi bà muốn. Bà tự chọn giờ mở xưởng.')])
  ending('Chiều nay để ta tự sắp đặt. Có thể để ta yên một lát hoặc nhắn Nghi mang thêm ghế.')
 },endings:[['Một chiều làm một mình','Bàn mộc sau quán đã mở. Bà treo thẻ không nhận khách và làm một con chim cho mình.'],['Cùng Nghi mở lớp','Bàn mộc sau quán đã mở. Bà dành từng buổi ngắn cho người chỉ xin được một chút thời gian.']]},
 27:{name:'Khúc Ninh',title:'Người luôn chọn sai và đứa trẻ ở kiếp sau',item:'Vé xe xé góc',crest:'M9 14L34 6L40 30L15 39L12 30Q17 27 10 24ZM25 12L26 17M27 20L28 23M29 26L30 30',
 open:'Tôi đã thấy đứa trẻ sẽ là tôi. Xin chỉ cho nó chuyến xe cần bắt, kẻo nó cũng đi nhầm hết như tôi.',
 found:'Giữa vé lỡ và đơn trễ có bản chiếu một đứa trẻ. Góc đồng hồ kho mang dấu “nếu”.',
 allow:'Xem vé chuyến ven sông trước. Nếu nghe cha gọi, cho tôi nghe cùng.',
 need:['flood','father','move','garden','sign','if'],
 pending:['Cùng một chuyến có hai hậu quả.','Thay đổi cả ba hoàn cảnh.','Đứa trẻ đã sống thật chưa?'],
 play({step,f,view,choose,all,stepTo,take,ending,fail}){
  if(step===2)return view('Chiếc xe hàng đi nhầm',f.facts.at(-1),[
   choose('flood','Theo xe tới sông','Người ven sông · Cuốn sổ hình anh đưa giúp tôi cài then đúng lúc lũ tràn.',{road:1}),
   choose('father','Nhìn lại ga cũ','Khúc Ninh · Tối đó cha muốn gặp. Lúc tôi về, người đã mất.',{road:2}),
   all('flood','father')?stepTo('project','Xem đồng hồ kho'):''])
  if(step===3)return view('Phí Lộ · Bản chiếu có điều kiện',f.card?f.facts.at(-1):'Đổi từng thẻ, xem ngã rẽ nào biến mất.',[
   choose('move','Chuyển nhà','Nhà đổi bờ. Chuyến xe biến mất.',{card:1}),
   choose('garden','Thích làm vườn','Một vườn rau thay chỗ bảng tên trường.',{card:2}),
   choose('sign','Biển chưa xây xong','Chưa dựng biển thì không có lối rẽ mang tên ấy.',{card:3}),
   all('move','garden','sign')?stepTo('stop','Dừng bản chiếu'):''])
  if(step===4)return view('Chỉ một chữ “nếu”','Phí Lộ · Còn điều nào giữ nguyên khi rút thẻ?',[
   fail('fix','Ấn định đường đi','Chỉ cần đứa trẻ chuyển nhà là đoạn đường đã khác.'),
   take('if','Đây chỉ là một khả năng','Phí Lộ chưa thấy một đứa trẻ nào đang sống trong cảnh. Người sau có quyền chọn một đường khác.')])
  ending('Tôi vẫn nhớ cha. Cho tôi ngồi gần cửa sổ thêm một lát. Tôi có thể để lại vật gì cho người lỡ chuyến không?')
 },endings:[['Dựng biển chỗ hỏi','Một người lỡ chuyến rẽ theo biển tới quầy. Ninh ngồi xuống, kể về giọng cha ở bến.'],['Gửi lời không đề tên','Bên vé cũ có lời nhắn “Cứ hỏi người cùng đường”. Không có tên đứa trẻ hay chuyến xe phải đi.']]},
 28:{name:'Lê Khê',title:'Người đã quên mất ước mơ',item:'Sổ giấy trắng',crest:'M11 8H37V39H11ZM15 31L22 24L29 28L34 18M19 14L22 14M9 13H14M9 21H14M9 29H14',
 open:'Đổi một tờ giấy lấy bát canh được chứ? Mọi trang đều còn sạch. Tôi chưa từng vẽ được bức nào ra hồn.',
 found:'Bột than dính ở gáy và mặt lưng. Trong trang trắng còn những nét hằn không bắt màu.',
 allow:'Có thể nghiêng cuốn sổ về phía đèn. Xin giữ nó khô khi đi ra bến.',
 need:['light','guide','market','desk','wall','sign'],
 pending:['Thử đưa ánh sáng ngang giấy.','Tìm ba góc vẽ ở bến, chợ và sảnh.','Ai từng dùng bức tranh quay vào tường?','Nối ba nét đủ chỉ đường.'],
 play({step,f,view,turn,set,take,seen,all,stepTo,fail,ending,api}){
  if(step===2)return view('Trang giấy hằn nét chì',f.light===2?'Ánh đèn đi sát giấy. Một tay vịn cầu, bàn tay già và đôi giày chờ.':'Nhìn vào bề dày giấy. Đổi góc chiếu cho tới lúc thấy ba nét nổi lên.',[
   turn('tilt','Nghiêng sổ',()=>set('light',((f.light||0)+1)%4)),
   f.light===2?take('light','Mang sổ theo','Dưới đèn nghiêng có ba hình từng bị xóa. Đi theo dấu than để tìm nơi đã vẽ.'):''])
  if(step===3)return view('Ba vị trí trong quán',f.facts.at(-1),[
   ...[['guide','Tay vịn · Bến'],['market','Giày · Chợ'],['desk','Tay già · Sảnh']].map(([k,title])=>turn('trace'+k,(seen(k)?'✓ ':'')+title,()=>api.route(k),seen(k))),
   all('guide','market','desk')?stepTo('gallery','Đi tới bức lớn'):''])
  if(step===4)return view('Bức lớn quay vào tường',f.flipped?'Khê · Tôi tự úp nó khi thầy chê bố cục. Người qua đường vẫn tì tay tìm ngã rẽ. Kiếp còn chưa biết đọc, tôi cũng nhớ đường nhờ hình cá.':'Nâng cạnh phải và xoay bức tranh về phía đèn.',[
   f.flipped?take('wall','Lần theo dấu tay','Bức vẽ từng là bản đồ. Chính Khê dùng thước đo của thầy để chê nó.'):turn('turnArt','Lật tranh',()=>set('flipped',true))])
  if(step===5){
   const n=f.strokes?.length||0
   return view('Biển đường · '+n+' / 3',['Bắt đầu từ cửa quán.','Nối đến chỗ rẽ.','Thêm dấu ai cũng có thể nhận ra.','Lối ra đã liền nét. Khê nhìn thấy hình mình vẽ trong tay trợ lý.'][n],
    n===3?[take('sign','Cho Khê xem','Ba nét chỉ đường do Khê và trợ lý cùng vẽ. Nét cuối dành cho người chưa biết chữ.')]:
    [['Cổng tròn','Cửa mái'],['Bậc đá','Đường lượn'],['Con cá','Ngọn đèn']][n].map((label,i)=>turn('pen'+i,label,()=>set('strokes',[...(f.strokes||[]),i]))))
  }
  ending('Tôi vẽ cho người cần tìm đường. Chừng ấy đã đủ cho hôm nay. Treo ở đây hay cho mấy đứa nhỏ vẽ tiếp nhỉ?')
 },endings:[['Treo biển cạnh quầy','Khách lỡ đường đi thẳng qua sân. Thử đón lượt mới, họ đã tìm ra đường ngắn hơn.'],['Để cuốn sổ ở lớp','Khê để tờ cuối mở. Hãy xem lại biển quầy vào ngày mai, khi học trò đã vẽ thêm đường.']]},
 29:{name:'Bành Trác',title:'Đơn kiện Nguyệt Lão',item:'Ba đơn chỉ đỏ',crest:'M8 34Q26 16 38 21C43 34 18 42 19 23C20 6 10 7 9 15T29 24Q32 23 40 10',
 open:'Cho tôi một số thứ tự. Phí nộp đơn là một chiếc bánh phải không? Khoan, sao quán không có biển “ngồi đúng bàn”?',
 found:'Mạnh Bà bảo chỗ nào trống cứ ngồi. Trác tự viết một tấm biển rồi bày ba đơn ràng chung một sợi đỏ.',
 allow:'Được, xem cả ba đơn. Ba lần tôi đều làm đúng điều họ cần. Phải không?',
 need:['fish','class','shop','knot','ask'],
 pending:['Đặt vật theo Trác, rồi để chủ nhân tự dời.','Kéo từng đầu dây thay vì cắt đứt.','Thử hỏi trước khi dời ấm.'],
 play({step,f,view,take,seen,turn,set,fail,ending}){
  if(step===2){
   let items=[
    ['fish','Bể cá','Tống Mẫn','Ông kê bể ngoài nắng, chắn cả lối tưới hoa.','Mẫn tự kéo bể vào hiên mát.'],
    ['class','Thẻ lớp','Vệ Hạ','Tôi muốn học nhạc, ông lại đặt lớp người quen. Tôi phải đi vòng qua phố.','Hạ trả thẻ và chọn lại lớp.'],
    ['shop','Biển tiệm','La Nhu','Ông in cả tên mình. Khách đến lấy bánh đều đòi gặp ông.','Nhu treo biển của riêng mình.']]
   let i=items.findIndex(([k])=>!seen(k))
   let [k,item,owner,reply,result]=items[i]
   return view(item+' · '+owner,f.put?reply:'Trác chỉ chỗ ông cho là thích hợp. Dời thử rồi nhìn đường đi của người trong nhà.',[
    f.put?take(k,'Để '+owner+' tự chọn',owner+' · '+result,i===2?3:2,{put:false}):turn('put', 'Theo ý Trác',()=>set('put',true))])
  }
  if(step===3)return view('Nguyệt Lão xoay kéo đi',f.knot?'Trác · Vậy tôi kiện vì ông không đứng quầy đổi trả à? … Cho tôi tự gỡ.':'Ở ba kiếp ông từng giúp họ đúng lúc. Không ai ủy quyền cho ông sắp xếp cả đời. Sợi đỏ có một đầu lỏng.',[
   fail('cut','Dùng kéo','Nguyệt Lão giấu kéo sau lưng. Thử nhả phần dây đang căng.'),
   f.knot?take('knot','Rút đầu dây lỏng','Trác tự tháo nút. Ba người vẫn có quyền chọn việc tiếp theo.'):turn('slack','Nới vòng ngoài',()=>set('knot',true))])
  if(step===4)return view('Khách đổi ghế','Một người vừa chuyển qua ghế cửa sổ. Ấm vẫn ở giữa bàn.',[
   fail('follow','Dời ấm theo','Khách lắc đầu. Có lẽ nên hỏi trước.'),
   take('ask','Hỏi khách','Trác · Có cần tôi dời ấm theo không? Khách lắc đầu. Ông để nguyên ấm.')])
  ending('Tôi còn mặt sau của đơn. Thử xem có ích hơn mặt trước không.')
 },endings:[['Viết ba lời hỏi','Ông để ba lời hỏi trong phong bì riêng. Bảng “Ngồi đâu cũng được” được dựng cạnh quầy.'],['Trực quầy một lượt','Trác lật mặt đơn thành biển “Ngồi đâu cũng được”. Ông chờ khách tự chọn chỗ.']]},
 30:{name:'Tống Điền',title:'Người chết vẫn nghĩ mình đang đi làm',item:'Sổ vận chuyển',crest:'M8 12H40V38H8ZM15 12V38M20 18H35M20 24H27M20 31H32M11 7V14M18 7V14M25 7V14M32 7V14',
 open:'Ba bát, hai khăn. Kia là kệ lưu hàng phải không? Để tôi ghi số bàn rồi chạy về ký sổ cuối ca.',
 found:'Tống Điền ghi bát như đếm kiện. Mặt sau tờ báo cáo của Mẫn Tín có nét mực hình bàn tay.',
 allow:'Mở cửa kho cho tôi xem một chuyến. Tín còn mới, nhỡ thằng bé ký sai thì sao?',
 need:['bank','piles','team','back','finish'],
 pending:['Xem cửa kho dẫn về đâu.','Để Tín tự xếp, rồi nhìn cả ba cột.','Ai được ký tên?','Mặt sau tờ báo cáo có gì?'],
 play({step,f,view,turn,set,take,fail,ending}){
  if(step===2)return view('Đếm lại từ chỗ trống',f.shift?'Cửa kho mở lần nữa. Bên kia vẫn là nước Vong Xuyên. “Tôi đã… hết ca rồi à?”':'Tìm chỗ bắt đầu vòng đếm. Cửa kho ở sau chồng kiện.',[
   f.shift?take('bank','Mở cửa lần nữa','Mỗi lần khép vòng đếm, cửa đều dẫn về Vong Xuyên. Điền đã mất.'):turn('rack','Thử xếp kiện',()=>set('shift',1)),
   !f.shift?turn('chair','Chỉ ghế trống',()=>set('shift',2)):''])
  if(step===3){
   const i=f.stack||0
   return view('Ba cột kho · '+['2 / 4 / 3','3 / 3 / 3','4 / 1 / 4','3 / 3 / 3'][i],
   ['Tín viết sai ba chữ. Điền vẫn giành việc vì đời trước ông từng bị phạt khi mới học.','Cả ba cột đã đều. Hãy nhìn chuyện xảy ra khi lô sau tới.','Điền sửa một chồng, hai bên ùn lại. Tín xin ghép kiện nhẹ với kiện cồng kềnh.','Tín hỏi Hạ Tịch về một cân lượng mình chưa biết. Cả tổ chia lại kho theo cặp.'][i],[
    !i?turn('help','Điền xếp giúp',()=>set('stack',1)):i===1?turn('more','Nhận lô mới',()=>set('stack',2)):i===2?turn('tin','Để Tín tự thử',()=>set('stack',3)):take('piles','Xem cách xếp mới','Tín chậm hơn một chút, tự tìm cách xếp và nhờ người kiểm cân.'),
    i===2?fail('again','Điền làm thay','Hai cột lại ùn. Thử để Tín tự nhận việc.'):''])
  }
  if(step===4)return view('Hạ Tịch · Dòng trống','“Không ai đuổi Tín vì viết sai một chữ. Mấy tháng qua chỉ mình ông chưa để cậu ký.”',[
   take('team','Đẩy bút về phía Tín','Mẫn Tín ký nhật trình và tự hỏi lại việc còn thiếu.')])
  if(step===5)return view('Tờ giấy dùng lại',f.back?'“Đa tạ thầy. Từ ngày mai, để con.” Mặt báo cáo thực ra đã cũ.':'Vết mực ở mặt này ngược chiều. Thử lật tờ báo cáo.',[
   f.back?take('back','Đọc lời chào','Tờ báo cáo cũ đến vì Tín dùng nó viết lời từ biệt. Ca đã kết thúc.'):turn('flip','Trở mặt giấy',()=>set('back',true))])
  if(step===6)return view('Một bát vừa nguội','Điền nhấc đũa. Một… Ông chợt cười rồi đặt đũa xuống.',[
    take('finish','Cất sổ đếm bát','Điền đã chịu ngồi ăn. Tín giữ quyền sửa lời dặn.')])
  ending('Tôi có thể để trống dòng dưới. Để cậu ấy viết cách của cậu ấy.')
 },endings:[['Thư giới thiệu','Điền ký tên mình, dòng sau để trống. Tại quầy, trợ lý có thể nhờ Tín nhận đơn giúp khi ra vườn.'],['Ghi ba chú giải','Nhận, hỏi, ký. Điền khép sổ. Tại quầy, trợ lý có thể nhờ Tín nhận đơn giúp khi ra vườn.']]}
}
