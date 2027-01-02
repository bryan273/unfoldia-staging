export const volume2={
 6:{name:'Cao Nghi',title:'Hai chiếc khăn tay',item:'Khăn đỏ và khăn nhuộm',crest:'M7 14L30 6L40 32L15 39ZM14 12L23 36M13 31L36 23',
 open:'Cho tôi hai bát. Một ghế đủ rồi. Khăn đỏ của người sống với tôi ba mươi năm, khăn xanh của người tôi từng định đi cùng.',
 found:'Nghi để khăn cưới bên phải. Mép khăn xanh cháy sém, còn vết rách hình chiếc lá.',
 allow:'Mở phòng của tôi trước. Vãn và Dung có gửi lời riêng dưới hai chiếc khăn, chỉ đọc phần họ để lại thôi.',
 pending:['Ba căn phòng kể gì?','Hai mép vải vốn thuộc về vật nào?','Hỏi riêng mỗi người muốn nghe gì.'],
 need:['own','salt','loan','join','van','dung'],
 play({step,f,view,say,all,seen,take,turn,set,choose,stepTo,ending}){
  if(step===2)return view('Ba căn phòng',f.room?f.facts.at(-1):'Nghi đẩy tấm rèm sang bên. Một tay nàng cầm bút, trên bàn còn hai chén trà.',[
   choose('own','Phòng ký khế','Nghi · Tôi đã hẹn bỏ đi với Dung, rồi chính tay tôi ký khế cưới.',{room:1}),
   seen('own')?choose('salt','Bếp nhà Vãn','Vãn · Nàng mất vị giác. Tôi ăn mặn suốt mùa. Tôi cũng cần nàng chăm mẹ.',{room:2}):'',
   seen('own')?choose('loan','Cửa tiệm Dung','Dung · Tôi không chịu đứng sau rèm nữa. Tôi về trả nửa khăn để trừ tiền nàng vay.',{room:3}):'',
   all('own','loan','salt')?stepTo('compare','Ghép hoa văn'):''])
  if(step===3)return view('Vết rách hình lá',f.edge?'Hai khăn từng bọc một quyển sổ cứu tế. Vãn muốn giữ nhà nuôi trẻ, Dung muốn đưa trẻ đi ngay. Mỗi người đều quyết thay người kia.':'Lật khăn xanh để đặt hai mép cháy cạnh nhau.',[
   turn('edge','Trở khăn xanh',()=>set('edge',!f.edge)),f.edge?take('join','Mở sổ cứu tế','Kiếp trước · Vãn và Dung cùng nuôi trẻ. Không ai hỏi người kia muốn gì.'):''])
  if(step===4)return view('Xếp ghế',f.ask?f.facts.at(-1):'Từng người tự quyết định có ngồi chung hay không.',[
   choose('van','Hỏi riêng Vãn','Vãn · Ta muốn nghe lời xin lỗi. Sau đó xin để ta tự rời bàn.',{ask:1}),
   choose('dung','Hỏi riêng Dung','Dung · Ta chỉ nhận khăn nếu nàng nhận đó là quyết định của mình.',{ask:2}),
   all('van','dung')?stepTo('sit','Nói với Nghi'):''])
  ending('Hôm ấy ta đã chọn. Ta xin lỗi vì bắt hai người sống trong lựa chọn đó mà không được biết.')
 },endings:[['Bày ba chỗ nếu cùng thuận','Hai người gật đầu. Giữa ba chỗ ngồi có một khoảng lặng. Dung nhận khăn, Vãn đứng lên trước.'],['Gửi từng người một thư','Vãn cất đi chiếc ghế. Dung nhận khăn cùng lá thư không còn giấu sau rèm.']]},
 7:{name:'Bùi Tảo',title:'Cô dâu của nhà bên kia',item:'Huy hiệu móc ngược',crest:'M8 20L18 8L28 20L18 32ZM18 26L29 14L40 26L29 38ZM18 20L29 26',
 open:'Tôi xin trả huy hiệu. Ông ấy vừa trả cả hai và sang bàn khác. Hồi đó chúng tôi cưới để hai nhà thôi đánh nhau vì con đèo.',
 found:'Hai huy hiệu móc trái chiều. Bên dưới là sơ đồ đường xe có một nếp gấp sâu.',
 allow:'Soi đêm tôi thấy Ngạn đóng dấu. Ông ấy cho xem cả bản trong kho lương.',
 need:['dressing','store','fold','driver'],
 pending:['Điều hai người đã tận mắt thấy.','Vết gấp che mất con đường nào?','Ai không nhận được lời báo?'],
 play({step,f,all,view,choose,stepTo,set,turn,take,say,ending}){
  if(step===2)return view('Đêm vượt đèo',f.side?f.facts.at(-1):'Cùng tờ giấy. Cùng một đêm. Hai lời kể từ hai phòng.',[
   choose('dressing','Phòng thay áo','Bùi Tảo · Tôi thấy chồng đóng dấu lên đường đi của đoàn xe nhà mình.',{side:1}),
   choose('store','Kho lương','Trình Ngạn · Quản kho đã đánh tráo dấu. Tôi chấm đường khác ở mặt sau.',{side:2}),
   all('dressing','store')?stepTo('overlay','Soi chồng hai bản'):''])
  if(step===3)return view('Khung đèn · Xoay bản trên',f.turns===2?'Mương đá nối dài dưới nếp gấp. Dấu chấm chỉ chỗ đổi xe cho Tảo.':'Xoay để chấm son trên tờ trong chạm vạch ở mép trái.',[
   turn('rotateMap','Xoay một góc',()=>set('turns',((f.turns||0)+1)%4)),
   f.turns===2?take('fold','Miết phẳng nếp gấp','Tảo đã được đổi đường sang mương đá. Người em họ không được báo.'):''])
  if(step===4)return say('Ngạn chịu tiếng phản bội để bà chạy. Ông sợ bà quay lại vì cậu em bị bắt. Kiếp trước bà từng giao ông dẫn qua bão. Lần này ai giao?',[
   take('driver','Giữ lời khai','Trình Vị · Ngạn tự quyết thay Tảo. Người em đã bị bỏ lại.')],'Trình Vị')
  ending('Ông có thể đã cứu tôi. Vậy sao tôi vẫn phải nghe cuộc đời mình từ miệng người khác?')
 },endings:[['Cùng gửi hộp đồ','Hai huy hiệu đặt cạnh hộp đồ cho gia đình người em. Cả hai xác nhận lời người đánh xe, chưa ai hứa nối lại hôn nhân.'],['Để Tảo đi trước','Bà mang bản gốc qua sân. Ngạn ở lại viết lời nhận trách nhiệm vào mặt sau sơ đồ.']]},
 8:{name:'Đường Tố',title:'Đám cưới không có chú rể',item:'Mũ cưới thiếu ngọc',crest:'M8 31L6 14L17 21L24 8L31 21L42 14L40 31ZM10 36H38M15 32V41M33 32V41',
 open:'Cho tiểu nữ qua cửa hông. Nhà chồng không thích người đi cổng lớn. Sao sổ lại không ghi ngày cưới của tiểu nữ?',
 found:'Giày đã dính bụi trước khi Tố ra bậc. Hai ngàm mũ còn vết chỉ mới tháo.',
 allow:'Xem chiếc mũ đi. Có lẽ người ta đợi ở cửa bên vẫn còn giữ cái thứ hai.',
 need:['thread','medicine','second','knot'],
 pending:['Ai đã tháo dây ngọc?','Xe chở ai tới cửa hông?','Hai người nhận ra nhau bằng dấu gì?'],
 play({step,f,view,all,set,turn,choose,take,stepTo,ending}){
  if(step===2)return view('Kho áo · Hai ngàm trống',f.lift?'Tố mất vì bệnh trước lễ. Đạt mất tích đã lâu. Hai nhà dùng bài vị giữ quyền thừa kế cảng.':'Nâng tấm vải phủ bên dưới mũ để tìm tờ kê lễ.',[
   f.lift?take('thread','Lần vết chỉ','Tề Nhung tháo hai dây ngọc đổi thuốc trước lễ cưới bằng bài vị.'):turn('uncover','Nâng vải',()=>set('lift',1))])
  if(step===3)return view('Chuyến xe cửa hông',f.facts.at(-1),[
   choose('medicine','Mở gói mang theo','Người đánh xe · Người lên xe ôm gói thuốc, ngón tay đeo đê may. Đó là Tề Nhung.'),
   choose('second','Nhìn mũ thứ hai','Nhung · Nếu em khỏe, mình mặc áo mới và tự chọn ngày đi cùng nhau.'),
   all('medicine','second')?stepTo('knotLook','So nút vải'):''])
  if(step===4)return view('Hai thợ may cùng chuyến đò',f.loop===2?'Mối gút hai vòng trùng khít. Tố chờ Nhung ở cửa hông để cùng bỏ lễ.':'Quấn hai vòng như đường chỉ trên bộ áo mới. Lời hẹn đời này do họ tự nói.',[
   f.loop===2?take('knot','Thắt gút','Tố · Người tôi yêu và muốn gặp là Nhung.'):turn('wrap','Quấn một vòng · '+(f.loop||0)+'/2',()=>set('loop',(f.loop||0)+1))])
  ending('Ta không cần cái lễ ấy. Ta muốn tự chọn hôm nay mặc gì và ra bằng cửa nào.')
 },endings:[['Gỡ bài vị, giữ áo','Tố cất áo Nhung may, chọn đi cổng lớn. Cửa đủ rộng cho cả một người tự bước.'],['Trả hỷ phục hai nhà','Tố đặt vải gút hai vòng ở cửa hông. Khi Nhung đến, cô sẽ nhận ra.']]},
 9:{name:'Phó Nhàn',title:'Hai người yêu một người ở hai kiếp',item:'Đĩa hạt dưa',crest:'M6 22Q24 37 42 22Q36 42 12 35ZM16 17Q10 8 20 8Q25 15 16 17ZM27 19Q25 9 36 12Q36 20 27 19Z',
 open:'Tôi vẫn bưng hai bát như ngày ở cùng Bân. Tùng cứ đòi thêm đĩa hạt dưa. Đá Tam Sinh có biết ai đúng duyên không?',
 found:'Hai bát bằng nhau. Đĩa hạt dưa có vết gõ đều đặn quanh vành. Bân hiện vẫn đang sống.',
 allow:'Tôi cho xem chuyện trong xưởng. Phần sân hát phải hỏi Tùng.',
 need:['soup','permission','seeds','letter','seam'],
 pending:['Hỏi riêng hai người.','Bân hôm nay có muốn gặp họ?','Đường khâu này từng thuộc áo ai?'],
 play({step,view,say,seen,take,fail,ending}){
  if(step===2)return view('Bên xưởng', '“Hồi ấy Bân thích canh ngọt, chịu ở cạnh xưởng cùng tôi.” Nhàn đặt chiếc bát nhỏ bên trái.',[take('soup','Đặt bát ngọt','Nhàn · Bân thích canh ngọt, từng chọn ở xưởng cùng tôi.')])
  if(step===3)return say('Ta đồng ý. Chỉ nhìn lúc Bân gõ nhịp lên đĩa rồi lên đường đi diễn thôi.',[take('permission','Cảm ơn Tùng','Tùng đồng ý cho xem sân hát.')],'Thiên Tùng')
  if(step===4)return view('Hạt dưa còn lại','Tùng gõ theo nhịp Bân từng gõ lên thành đĩa. Sau buổi ấy họ rời xưởng đi diễn.',[take('seeds','Để đĩa cạnh bát','Tùng · Bân gõ nhịp lên đĩa hạt dưa rồi cùng tôi chọn sân hát.')])
  if(step===5)return view('Thư hồi âm','“Xin đừng cho tôi xem ký ức. Tôi đang học gốm, không ăn ngọt nữa và đã có người muốn hẹn.” Hai bộ áo cũ đều không vừa.',[
   take('letter','Gấp thư lại','Bân hôm nay từ chối xem. Hai ký ức đều có thật.'),fail('call','Đặt chỗ thứ ba','Bân đã từ chối. Cất chỗ trống để giữ lời với người sống.')])
  if(step===6)return view('Đường khâu ở đáy túi','Một người lạ từng khâu áo để Bân kịp đến gặp Nhàn. Cùng mũi chỉ trên chiếc túi của Tùng.',[take('seam','So hai đường chỉ','Người giúp họ gặp nhau năm ấy chính là Tùng ở kiếp khác.')])
  ending('Chén ngọt của tôi vẫn là chén ngọt. Anh Tùng muốn kể cho tôi nghe một buổi diễn không?')
 },endings:[['Cùng chia hạt dưa','Tùng mở đĩa. Nhàn giữ bát. Bên hai chỗ ngồi, mỗi người lần lượt kể một chuyện.'],['Dành hai phòng riêng','Hai người giữ lời riêng ở hai phòng. Không ai phải xem ký ức của người kia.']]},
 10:{name:'Đoàn Yên',title:'Người đã cưới nhầm định mệnh',item:'Dây gút bên trái',crest:'M7 11H41V36H7ZM13 12V35M19 12V35M25 12V35M31 12V35M37 12V35M7 28Q16 17 24 27T41 25',
 open:'Tơ trong hộp cưới lại dẫn đến người gác đê. Chồng tôi đan chiếu. Chúng tôi đã cưới nhầm sao?',
 found:'Nửa sợi có sáp, nửa kia là nút cứu hộ. Một mép chiếu mòn hơn mép còn lại.',
 allow:'Soi hai nửa dưới hai đèn khác nhau. Ta muốn nhìn cho hết.',
 need:['wax','rescue','band','stay','leave'],
 pending:['Nút gút cứu hộ là của ai?','Sợi bị cắt trong đám cưới vì sao?','Không gộp hai tấm chiếu.'],
 play({step,f,all,view,choose,stepTo,say,take,turn,set,ending}){
  if(step===2)return view('Hai đầu sợi tơ',f.light?f.facts.at(-1):'Nguyệt Lão xoay hộp cưới, chừa hai phía dưới đèn.',[
   choose('wax','Đèn sáp','Lý Thương đã cắt chỉ ngay trong lễ cưới.',{light:1}),choose('rescue','Đèn bờ đê','Nguyệt Lão · Mai Phi từng dùng dây cứu bà khỏi nước, nên còn một nút nối.',{light:2}),
   all('wax','rescue')?stepTo('knot','Xem nút ngày cưới'):''])
  if(step===3)return say('Tôi cắt tơ băng tay cho một đứa trẻ. Xin đừng tháo ra chỉ để làm lễ. Người gác đê đã đưa nó tới chỗ an toàn.',[take('band','Giữ băng nguyên','Chỉ đỏ dùng để băng tay, không phải một cuộc hôn nhân bị ghi sai.')],'Lý Thương')
  if(step===4)return view('Mùa ngủ riêng',f.facts.at(-1),[
   choose('leave','Mép mòn','Yên · Chúng tôi cãi nhau vì tiền. Ta từng gói đồ định đi.'),
   choose('stay','Mép có lót','Yên · Ta ở lại. Ông ấy lót thêm lớp chiếu để ta đỡ đau lưng.'),
   all('leave','stay')?stepTo('line','Đặt hai mép song song'):''])
  ending('Nếu gặp lại, tôi muốn hỏi ông ấy chuyện đan chiếu trước. Đi cùng hay không, để lúc ấy chúng tôi quyết.')
 },endings:[['Viền chiếu cho quán','Yên dệt đường viền cho chiếu ở phòng nghỉ. Hai mép nằm song song.'],['Giữ chỉ trong hộp','Nguyệt Lão ghi bên dây “Mai Phi cứu người ở đê”. Chiếc hộp được trả về đúng tay bà.']]}
}
