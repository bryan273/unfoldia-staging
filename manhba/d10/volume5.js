export const volume5={
 21:{name:'Triệu Thư',title:'Những lá thư sau bát canh',item:'Túi thư bị cạo tên',crest:'M7 14H41V35H7ZM8 15L24 26L40 15M9 34L19 23M29 23L39 34M21 7L30 7',
 open:'Tay tôi tự tìm được nếp gấp. Nhưng tôi chưa từng viết những lá thư này. Tôi nhớ mình uống canh rồi mà?',
 found:'Mặt giấy không rách. Chỉ riêng tên người nhận bị cạo. Dưới đáy túi có một lớp lót khâu lại.',
 allow:'Ông xem kho đã cho tôi đối chiếu hai dấu nhà giấy. Tôi đồng ý mở túi, còn tên người khác xin để kín.',
 need:['old','new','scrape','double','privacy','fold'],
 pending:['So sáp nguội với giấy mới.','Tìm vật dùng cạo tên.','Kho giữ giấy theo điều kiện nào?','Gỡ thông tin đời hiện tại.','Gấp theo dấu ở mặt trong.'],
 play({step,f,view,all,choose,turn,set,take,stepTo,ending,fail,s}){
  if(step===2)return view('Xếp theo tuổi giấy',f.facts.at(-1),[
   choose('old','Sáp lạnh · Triện cũ','Triệu Thư đời trước đổi tên tác giả Hạ Lạc thành tên nhà in. Ông viết lời xin lỗi nhưng không gửi.'),
   choose('new','Sáp mềm · Giấy mới','Thư đời này sửa kho, gặp ván khắc cũ rồi tự lần ra chuyện. Các lá sau được viết lại bằng nét gấp quen.'),
   all('old','new')?stepTo('stack','Chồng hai nếp gấp'):''])
  if(step===3)return view('Vết cạo hình trăng',f.spoon?'Khớp miệng thìa. Sau cán có lời nhắn của Hạ Lạc.':'Vệt rộng, mép tròn. Thử áp cạnh vật vào chỗ trống.',[
   fail('knife','Lưỡi dao','Lưỡi thẳng sẽ làm đứt cả giấy.'),
   f.spoon?take('scrape','Đọc sau cán','Hạ Lạc đời cũ · Tôi tự cạo tên. Trả tên cho sách, xin đừng tìm đời sau của tôi.'):turn('spoon','Miệng thìa',()=>set('spoon',true))])
  if(step===4)return view('Vương Khiết · Lớp giấy lót',f.peel?'Kho tự giữ bản gốc, chuyển nhầm kho và để người đời sau chạm ván khắc. Mạnh Bà bảo chính vật cũ gợi nhớ. Canh không làm thời gian chảy ngược.':'Mép niêm vướng sợi chỉ. Gỡ chỉ trước khi tách lớp.',[
   f.peel?take('double','Đối dấu kho','Kho địa phủ · Dấu bấm đôi của khế làng, khóa nhà in và túi thư cùng một kho. Đã đối được '+[4,5].filter(i=>s.story[i]?.end).length+' hồ sơ khi mở niêm.'):turn('peel','Gỡ chỉ viền',()=>set('peel',true))])
  if(step===5)return view('Lược thông tin','Ván khắc đủ xác nhận ai đã viết sách. Hạ Lạc đời này chỉ nhận ra một cụm từ. Nên giữ gì trong bản chuyển đi?',[
   fail('reveal','Gửi cả túi','Thư bị giữ lại. Chỗ ở và tên hiện tại không thuộc bản ghi công.'),
   take('privacy','Chỉ giữ tên tác giả cũ','Đã bọc kín thư riêng và địa chỉ. Chỉ bản khắc có tên tác giả cũ được đưa ra.')])
  if(step===6)return view('Không ghi người nhận',f.folded?'Nếp gập của thư đầu và thư cuối trùng nhau.':'Gập mép trên che địa chỉ rồi ép sáp.',[
   f.folded?take('fold','Ép sáp','Thư đã gấp, bản gốc để lại trong kho riêng.'):turn('crease','Gập mép trên',()=>set('folded',true))])
  ending('Có thể sửa lại trang đầu sách ngay. Lời xin lỗi này, nếu người nhận chưa muốn đọc thì hãy để yên trong kho.')
 },endings:[['Sửa trang ghi công','Hạ Lạc trở lại trang đầu. Không có đường nào từ sách dẫn tới nơi ở của người đời này.'],['Để lại một lời hỏi','Vương Khiết chuyển một lời hỏi duy nhất qua kho thư. Hạ Lạc có thể từ chối nhận. Phong thư còn nguyên sáp.']]},
 23:{name:'Tất Lan',title:'Người xin lỗi muộn nhất',item:'Dây buộc thuốc',crest:'M9 15H39L36 37H12ZM22 15C4 9 18 3 24 15C29 4 44 8 26 15M24 16V36M10 21H38',
 open:'Mận ngồi ngay bên cạnh tôi đấy. Nhờ con đưa gói này qua cửa sau. Cứ bảo là nhặt được.',
 found:'Tất Mận giữ cả ba dây thuốc. Hai chị em có hai tờ khế ghi ngày khác nhau. Lan nghĩ em bán ruộng, Mận nghĩ chị giữ tiền.',
 allow:'Lan và Mận cùng cho xem khế. Xin đưa lại mỗi người một tờ để tự đọc.',
 need:['match','lan','man','third','courier'],
 pending:['Ghép hai nửa vòng nước.','Trả giấy cho cả hai người.','Ai đã nhận ra nút thắt?','Hỏi Cửu An đã nhận lời gì.'],
 play({s,step,f,view,say,seen,turn,set,take,choose,all,stepTo,ending,fail}){
  if(step===2)return view('Dấu nước của phòng khế',f.fit===1?'Hai nửa khít nhau. Khế cầm và biên nhận viện phí là một giao dịch.':'Vệt nước ở góc giấy bên phải thấp hơn nửa còn lại một hàng.',[
   turn('raise','Nâng một hàng',()=>set('fit',(f.fit||0)+1),f.fit===2),
   turn('drop','Hạ một hàng',()=>set('fit',(f.fit||0)-1),!f.fit),
   f.fit===1?take('match','Ghép khế','Ruộng được cầm để chữa bệnh cho mẹ. Hai lá thư môi giới chỉ kể mỗi bên một nửa.'):fail('join','Ghép thử','Vẫn còn một khoảng hở giữa hai nửa vòng.')])
  if(step===3&&f.privateSeat){
   const sister=f.privateSeat==='lan'
   return say(sister?'Xin cho tôi nói riêng. Nếu em ngồi đây, chắc tôi lại chỉ gói thuốc. Tôi đã đọc nhầm. Mận chưa hề bán ruộng.':'Tôi đã thấy phiếu của mẹ. Chị không lấy tiền. Để tôi tự quyết hôm nay có ngồi cạnh chị không.',[
    take(f.privateSeat,'Cất lời riêng',sister?'Lan · Mận không bán ruộng. Tôi đã để em nghe lời đồn.':'Mận · Tôi đọc phiếu rồi. Chị không lấy tiền. Hôm nay để tôi tự chọn chỗ.',3,{privateSeat:'',separate:true})
   ],sister?'Tất Lan':'Tất Mận')
  }
  if(step===3&&f.separate)return view('Lời giữ riêng','Khép tờ đang đọc trước khi mời người kia. Mỗi người chỉ đọc phần giấy của mình.',[
   ...['lan','man'].map((k,i)=>turn('alone'+i,(seen(k)?'✓ ':'')+(i?'Mời Mận':'Mời Lan'),()=>set('privateSeat',k),seen(k))),
   all('lan','man')?stepTo('packages','Gỡ từng gói'):''])
  if(step===3)return view('Để họ tự đọc',f.facts.at(-1),[
   s.gifts?.[6]&&!seen('lan')&&!seen('man')?turn('separate','Hỏi Riêng · Tách hai buổi',()=>set('separate',true)):'',
   choose('lan','Đưa Lan tờ cầm','Lan · Em chưa hề bán ruộng. Chị để em nghe chuyện từ người khác.'),
   choose('man','Đưa Mận phiếu chi','Mận · Chị không lấy tiền ấy. Nhưng sao chị cứ tránh em?'),
   all('lan','man')?stepTo('packages','Gỡ từng gói'):''])
  if(step===4){
   const i=f.packet||0
   return view('Gói thứ '+(i+1),['Nút một vòng. Mận cất sợi dây đầu tiên.','Một đầu thừa được cuốn vào trong. Mận mở tiếp gói sau.','Mận · Đầu dây giấu ngược như quai yếm mẹ thắt cho chị. Từ gói thứ ba em đã biết.'][i],[
    i===2?take('third','Lật chiếc khăn','Mận gửi khăn thêu lại vì muốn gặp Lan, cũng không cho nói tên.'):turn('unwind','Gỡ nút tiếp',()=>set('packet',i+1))])
  }
  if(step===5)return view('Cửu An · Cửa sau','“Họ đều dặn đừng nói. Tôi chỉ làm đúng lời.” Ở kiếp mở nhà trọ, cả hai cũng đã nhờ người nói hộ đến ba lần.',[
   take('courier','Thôi nhờ chuyển lời','Cửu An trả lại dây. Mận vẫn có quyền chọn có muốn nghe chị mình hay không.')])
  ending('Chị xin lỗi vì đã bảo em bán ruộng mà chẳng hỏi em. Có muốn ngồi cùng chị một lúc không?')
 },endings:[['Đợi Mận trả lời','Mận đặt ấm ở giữa, chưa rót. “Hôm nay ngồi được mười phút.” Hai chị em cùng nhìn xuống làn hơi.'],['Trả riêng mỗi gói','Mận xin về trước. Lan gửi thuốc về chỗ đã hẹn, không nhờ ai mở cửa nhà em.']]},
 24:{name:'Dương Thực',title:'Người đã đổi một mạng lấy mười mạng',item:'Chiếc bát úp',crest:'M8 30Q9 11 24 11T40 30ZM7 35H41M18 10V7H30V10M23 20V25M20 22H26',
 open:'Tôi hỏi Sơn có nhường cho mười người không. Anh ấy gật. Chị anh ấy muốn biết trong phòng còn những ai.',
 found:'Trên mâm có mười bát và một bát úp để riêng. Sổ còn nét mực ở hàng của người vận chuyển Nhị Sơn.',
 allow:'Cho xem vị trí người chứng kiến. An Vị muốn nhận thư em trước khi quyết định có gặp tôi không.',
 need:['hall','room','oanh','gap','shirt','returnLetter'],
 pending:['Đứng ở ba vị trí để nghe lại.','Điều gì Sơn đáng được biết?','Kiểm tra chiếc bát úp.','Trao thư tận tay chị Sơn.'],
 play({step,f,view,all,choose,stepTo,fail,take,turn,set,ending}){
  if(step===2)return view('Lời nói ở hai phía cửa',f.ear?f.facts.at(-1):'Qua lại giữa hành lang, phòng bệnh và chỗ Ninh Oanh đứng. Đường tiếng có đi qua cánh cửa?',[
   choose('hall','Hành lang','An Vị · Mười người đều sống. Có người không hề biết thuốc từ đâu đến.',{ear:1}),
   choose('room','Trong phòng','Nhị Sơn · Tôi biết họ đang chờ. Tôi nhường. Tôi còn kịp về không?',{ear:2}),
   choose('oanh','Góc pha thuốc','Ninh Oanh · Tôi sợ có người tranh giành. Cửa đóng trước khi ông nói anh ấy vẫn còn hy vọng.',{ear:3}),
   all('hall','room','oanh')?stepTo('ears','Đặt ba lời cạnh nhau'):''])
  if(step===3)return view('Điều chưa nghe','Sơn đồng ý nhường khi biết có mười người đợi. Cửa đã đóng. Câu nào không tới được tai anh?',[
   fail('ten','Có mười người chờ','Sơn nhắc lại chính con số ấy.'),
   take('gap','Anh vẫn có cơ hội sống','Dương Thực · Tôi chưa nói cho Sơn cơ hội của chính anh ấy. Anh ấy không được nghe đủ.')])
  if(step===4)return view('Bát để riêng',f.flip?'“Chị đừng hỏi vì sao em tin ông ấy. Hỏi ông ấy đã nói cho em những gì.” Bên dưới là lời nhờ gửi áo.':'Nhấc bát khỏi mâm, xem mặt lõm.',[
   f.flip?take('shirt','Gói áo cùng lá thư','Thực giấu thư vì sợ nó bị coi là biên nhận. Đời trước Sơn nhờ một phần lương vô danh mà sống.'):turn('up','Lật bát',()=>set('flip',true))])
  if(step===5)return view('An Vị · Ghế của em','“Trả lá thư cho tôi trước. Rồi tôi sẽ nói có muốn ngồi đây không.”',[
   take('returnLetter','Trao áo và thư cho chị','An Vị đã nhận lại kỷ vật. Ghế của Sơn vẫn trống.')])
  ending('Tôi đã đặt bát riêng ra rồi. Hôm ấy tôi đứng chỗ này. Chị muốn nghe Oanh kể trước không?')
 },endings:[['Chị mời Oanh ngồi','Oanh ngồi cạnh cửa và kể lúc nó khép. Thực nhận điều ông đã giữ lại. Ghế Sơn vẫn để trống.'],['Chị giữ thư và ra về','An Vị ôm áo ra cửa. Hồ sơ chuyên môn lược tên người bệnh, giữ nguyên việc họ chưa nói đủ.']]},
 25:{name:'Lương Hựu',title:'Người chết thay một dòng tên',item:'Thẻ trực cầu',crest:'M16 6H32L36 13V40H12V13ZM22 13A2 2 0 1 0 26 13A2 2 0 1 0 22 13M18 24H30M18 30H25',
 open:'Họ đuổi tôi về. Trên thẻ chỉ có Sầm Nghĩa. Vậy ai dầm mưa trên cầu sáng nay?',
 found:'Mạnh Bà kéo ghế lại. “Đừng để cái sổ đi trước người.” Bà gạch dấu chờ xác minh, giữ thẻ gốc.',
 allow:'Cứ đặt lịch trực cạnh phiếu cảnh báo. Tôi muốn biết anh ta đã thấy tờ kia trước hay sau lúc đổi ca.',
 need:['load','shift','seal','pages','oldSign','own'],
 pending:['Xếp ba sự việc trước khi cầu gãy.','Đọc hàng gốc dưới dấu sửa.','Có mấy dấu trên hai trang?','Cấp lại thẻ cho ai?'],
 play({step,s,f,view,take,turn,set,fail,ending,seen,choose,stepTo}){
  if(step===2){
   const i=(f.rows||[]).length
   const order=['load','shift','seal']
   return view('Trước giờ cầu gãy',i?f.facts.at(-1):'Xếp từ lúc mở trạm. Cảnh báo có trước lịch sửa. Dụ Cẩn căn cứ trên tờ nào?',[
    ...[['shift','Đổi lịch trực','Sầm Nghĩa sửa lịch để Hựu đứng ca của mình sau khi đã đọc cảnh báo.'],['seal','Dấu địa phủ','Dụ Cẩn ghi việc thay ca là hợp lệ rồi định đóng dòng gốc.'],['load','Nhận cảnh báo','Phiếu đầu ngày báo cầu không chịu nổi tải. Tên người ký nhận là Nghĩa.']].map(([k,l,v])=>seen(k)?turn('done'+k,'✓ '+l,()=>{},true):order[i]===k?take(k,l,v,2,{rows:[...(f.rows||[]),k]}):fail(k,l,'Dấu này còn đè lên nét chữ trước. Tìm tờ được viết sớm hơn.')),
    i===3?stepTo('layer','Soi lớp mực dưới'):''])
  }
  if(step===3)return view('Sổ trực bị ép trang',f.split?'Hựu · Hôm ấy ta nhận ca. Ta không nhận chết thay ngươi. Kiếp ta cứu ngươi ở cổng giam đã qua rồi.':'Hai trang dính ở mép gáy. Phía dưới có một vết bấm kép.',[
   f.split?take('pages','Trả từng trang đúng tên','Nghĩa lấy chuyện được cứu kiếp trước để biện hộ. Hai trang ghép sai đã khiến ký ức lẫn sang tên khác.'):turn('split','Tách gáy',()=>set('split',true))])
  if(step===4)return view('Vô Thường · Dấu còn sót','“Ta tìm ra đủ hai người. Vậy dấu trên trang thứ ba của ai?” '+(s.story[5]?.end?'Dấu khóa giống hệt ở nhà in của Từ Nham.':'Có thể đối lại dấu khóa ở nhà in sau.'),[
   take('oldSign','Áp dấu trợ lý','Kho địa phủ · Trên trang thứ ba còn dấu cũ của chính trợ lý.')])
  if(step===5)return view('Ghế đã có người',f.card?'Thẻ Lương Hựu có ngày trực và tên riêng. Thẻ cũ còn nguyên để làm chứng.':'Đừng viết đè thẻ của người khác. Còn một thẻ trắng ở bên phải.',[
   fail('erase','Cạo tên Sầm Nghĩa','Dòng gốc là chứng cứ. Không xóa tên bất kỳ ai.'),
   f.card?take('own','Đặt thẻ cạnh bát','Hựu đã nhận lại thẻ riêng. Ông tự chọn khi nào sang bến.'):turn('card','Khắc thẻ trắng',()=>set('card',true))])
  ending('Tôi muốn giữ tấm thẻ này thêm một lúc. Con để bát ở đó. Tôi còn chuyện phải nói.')
 },endings:[['Chuyển chứng cứ lên Phán Quan','Hựu chọn ở lại uống hết bát canh. Đèn lối vào Kho Sổ đã hiện trên bản đồ.'],['Đối diện Nghĩa ở cửa riêng','Hựu yêu cầu gặp Nghĩa. Vô Thường giữ kín thẻ và chỉ cửa riêng sau quán. Hựu vẫn có quyền đi trước.']]}
}
