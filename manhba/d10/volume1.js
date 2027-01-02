export const volume1={
 2:{name:'Phàn Thất',title:'Món nợ đổi mạng',item:'Nút áo sứt',crest:'M12 12A17 17 0 1 0 40 21L32 23L31 12L23 8ZM19 20h2M27 20h2M19 28h2M27 28h2',
 open:'Trước khi rời giếng, tôi nghe tiếng đứa nhỏ khóc. Tôi không biết nó tên gì. Người ta đã thay nắp giếng chưa?',
 found:'Trong lòng bàn tay là nút áo. Dưới móng còn vệt sơn đỏ cùng màu chiếc thang gãy.',
 allow:'Được. Xem cả chiếc nêm gỗ. Ta đã từng nắm nó trong một bàn tay khác.',
 pending:['Đồ nào dùng đánh dấu đường ra?','Nắp Tần Nhài đặt làm dày bao nhiêu?','Thử lắp nắp và khóa nêm.'],
 need:['coat','tag','wedge','lid','lock'],
 play({step,view,say,seen,all,f,set,turn,take,choose,stepTo,fail,ending}){
  if(step===2){
   const clues=[['coat','Nút áo','Hầm tối · Người thợ để áo ở ngã rẽ giúp Phàn thoát ra.'],['tag','Thẻ tên','Xưởng cũ · Đời sau người thợ là con ông. Nó tưởng cha đuổi vì mình vụng.'],['wedge','Nêm gỗ','Trong xưởng · Cha thấy nêm lỏng, đuổi con ra để tránh mái sập.']]
   return view('Ba vật trong giếng',f.focus?f.facts.at(-1):'Hãy đặt nút áo, thẻ tên và nêm lên mặt giếng. Có vật từng chỉ đường thoát.',[
    ...clues.map(([k,l,t],i)=>choose(k,l,t,{focus:i+1})),all('coat','tag','wedge')?stepTo('carpenter','Hỏi người đóng nắp'):''])
  }
  if(step===3)return say('Tôi đặt nắp hai lớp. Làng thay bằng tấm mỏng để bớt tiền. Đứa nhỏ còn sống, đâu cần nó trả món nợ nào cho người lớn.',[take('lid','Đo bề dày','Tần Nhài · Gờ giếng cần nắp hai lớp, chốt cài ở trong.')],'Tần Nhài')
  if(step===4)return view('Thử nắp trên giếng trống',f.fit?'Gờ đã phẳng. Chèn nêm trước khi tháo dây đỡ.':'Miệng giếng rộng bằng hai tấm. Vành còn dấu nắp kép.',[
   f.fit?take('lock','Chèn nêm','Nắp kép đã được thử và khóa an toàn.'):turn('thick','Đặt nắp hai lớp',()=>set('fit',true)),
   fail('thin',f.fit?'Tháo dây trước':'Đặt nắp mỏng','Còn khe hở bên phải. Dây đỡ vẫn giữ nắp. Thử lại.')])
  ending('Nếu có kiếp sau, tôi muốn đi ngang một cái giếng mà khỏi phải nhảy xuống. Ta gửi gì cho cô thợ mộc đây?')
 },
 endings:[['Gửi số đo','Nhài nhận tờ đo. Chốt cài khép kín, nét sơn đỏ nối liền hai miếng nắp.','Tần Nhài đã lắp nắp kép theo số đo.'],['Kiểm giếng cả làng','«Khi nào khỏe tay, con vẽ giúp cô dấu đã kiểm.» Nhài treo việc ở quán từ ngày mai.','Từ ngày mai, bảng việc nhận đơn canh cho tổ thợ mộc.']]},
 3:{name:'Lạc Tịnh',title:'Người không được chờ đợi',item:'Thư nằm úp',crest:'M8 13H40V35H8ZM8 13L24 26L40 13M8 35L19 23M40 35L29 23',
 open:'Tôi không gọi canh. Tôi chỉ hỏi… Lý Hành đã bao giờ đặt chân đến bến chưa?',
 found:'Lời hẹn ghi “khi chuông thứ hai vang”. Mực còn nguyên. Chỉ lưng thư bị nước ăn.',
 allow:'Xin soi mặt sau. Tôi không muốn đánh thức người bên kia.',
 need:['rain','sluice','ferry','receipt'],
 pending:['Vết nước đã in từ đâu?','Chuông nào vang ở mỗi đầu bến?','Ai đã dời cột?'],
 play({step,view,f,seen,all,turn,set,take,choose,fail,stepTo,ending}){
  if(step===2)return view('Mặt giấy khô',f.flipped?'Hai đường ẩm song song trùng thớ gỗ.':'Đặt thư nằm như khi tìm thấy, rồi nhìn chiều thấm.',[
   turn('flip','Lật thư',()=>set('flipped',!f.flipped)),f.flipped?take('rain','Áp vào cột','Lưng thư hút nước từ cột. Người cầm không đứng dưới mưa.'):fail('drip','So vệt mưa','Nếu ướt do mưa, mực mặt trước cũng phải nhòe.')])
  if(step===3)return view('Cùng một khắc · Hai đầu bến',f.side?f.facts.at(-1):'Đứng ở hai nơi vào đúng khắc thứ hai. Mỗi chỗ chỉ nghe được một tiếng.',[
   choose('sluice','Qua cống','Hành · Nghe chuông cống, tôi chạy đi gọi người cứu xóm ngập.',{side:1}),
   choose('ferry','Sang bến đò','Tịnh · Tôi nghe chuông đò. Kiếp trước chính tôi đã lỡ hẹn để cứu người.',{side:2}),
   all('sluice','ferry')?stepTo('post','Tìm cột cũ'):''])
  if(step===4)return view('Mai Chi · Bến dời về phía đông',f.east?'Trong khe cột có biên nhận. Hành trở lại sáng sau, để bức thư vào đây. Thư của Tịnh cũng chưa từng gửi.':'“Người ta tháo cả cột chuông mang qua bến mới. Ông ấy đang chăm người bệnh, xin đừng mở ký ức ông.”',[
   f.east?take('receipt','Đọc ngày nhận','Mai Chi · Hành trở lại sáng hôm sau. Không có ai biết hết câu chuyện.'):turn('east','Dời sang đông',()=>set('east',true)),
   fail('west','Dò phía tây','Chỉ có móng cột trống. Mai Chi nói bến mới ở phía đông.')])
  ending('Cả hai đều viết “Ta biết ngươi sẽ hiểu”. Ta muốn thôi chờ một lời mà mình chưa từng hỏi.')
 },
 endings:[['Hỏi trước khi gửi','Mai Chi cất thư vào túi khô. “Khi nào Hành muốn nhận, tôi mới trao.”'],['Đọc thư cho mình','Tịnh tự đọc dưới mái hiên. Hai chuông ở lại, không còn phải điểm cùng một khắc.']]},
 4:{name:'Dư Lan',title:'Ngôi làng của người sinh ra để trả nghiệp',item:'Dây đỏ buộc đất',crest:'M7 32L19 16L32 33L41 18M11 35Q5 12 18 13T33 32Q37 41 40 25',
 open:'Mỗi lần nhà có chuyện họ lại buộc dây đỏ cho tôi. Trong sổ làng chỉ có ngày sinh. Người chết đi đâu rồi?',
 found:'Dưới nút dây là đất ẩm. Tờ khai sinh bồi bằng một tờ khế cũ.',
 allow:'Soi khế đi. Xin che bớt đèn, bà tôi sợ ánh sáng.',
 need:['ash','kettle','towel','land','press'],
 pending:['Sau từng cửa có người nào?','Ai đã dời mốc đất?','Mặt sau giấy bồi còn dấu gì?'],
 play({step,f,view,all,turn,set,choose,stepTo,take,fail,ending}){
  if(step===2)return view('Đêm sau nạn lở đất',!f.shade?'Ánh đèn quá gắt. Ba cánh cửa chỉ in bóng người đứng soi.':f.door?f.facts.at(-1):'Một người vuốt khăn. Một người nhấc ấm. Một người rắc tro. Họ cứ lặp lại như thế.',!f.shade?[turn('shade','Che đèn',()=>set('shade',true))]:[
   choose('towel','Cửa khăn','Dư Bằng · Sau trận lở, trẻ nhỏ không còn người chăm.',{door:1}),
   choose('kettle','Cửa ấm','Dư Từ · Trưởng họ giữ chúng ta trong vách. Chúng ta chẳng già thêm.',{door:2}),
   choose('ash','Cửa tro','Bóng người · Không ai hỏi chúng tôi có muốn đi không.',{door:3}),
   all('ash','towel','kettle')?stepTo('deed','Mở khế'):''])
  if(step===3)return view('Ranh đất ba đời',f.offset===2?'Cọc trùng bờ cũ. Ông cho mượn đất. Bà mở cửa cho người mất ruộng, rồi bị ghi là người mang họa.':'Mốc nhà lớn lệch hai khoảnh về phía sông so với hàng cây trên khế.',[
   turn('backland','Lùi một khoảnh',()=>set('offset',Math.min(3,1+(f.offset||0)))),
   turn('toward','Sang phía sông',()=>set('offset',Math.max(0,(f.offset||0)-1))),
   f.offset===2?take('land','Đóng lại mốc','Bản khế · Nhà lớn đã dời cọc, bà ngoại giúp người mất đất.'):fail('fix','Đối chiếu','Chưa khớp. Tìm hàng cây chạy dọc bờ thật.')])
  if(step===4)return view('Giấy bồi dưới bàn thờ','Một mép giấy có hai vết bấm lệch. Dấu này cũng có trong sổ của trợ lý.',[take('press','Dập dấu lên giấy','Kho địa phủ · Dấu bấm đôi xuất hiện dưới khế. So nó với hồ sơ người thợ in.')])
  ending('Ta muốn dùng sợi dây này buộc một gói lương. Người còn chờ được ở lại. Những người muốn đi thì sao?')
 },
 endings:[['Mở cửa, dựng nhà trú','Lan gửi gạo vào nhà trú. Những ai đã thuận mới bước ra. Trưởng họ ở lại trả lời dân làng.'],['Gõ cửa từng nhà','Lan tháo dây cổ tay, để ngọn đèn chung sáng ở sân. Mỗi nhà có quyền tự chọn thời điểm.']]},
 5:{name:'Từ Nham',title:'Hai người sống dưới một cái tên',item:'Thẻ dấu tay',crest:'M10 21Q16 2 32 12Q44 18 34 37M13 32Q10 17 22 15Q37 13 30 37M18 37Q15 19 23 20Q30 21 24 35',
 open:'Tôi tên Phù Sinh. Sao cứ mỗi lần giở sổ, người đối diện quay đi là quên mặt tôi? Ở phòng trong cũng có người tên ấy ư?',
 found:'Hai dòng trùng tên. Dấu ngón cái in trên thẻ và dấu cạnh tờ phát chè khác nhau.',
 allow:'Soi bàn in thì được. Che tên hai đứa nhỏ trước đã.',
 need:['mask','thumb','host','ink','bar'],
 pending:['Che tên hai đứa nhỏ trước khi xem.','Dấu nào thuộc người phát chè?','Có mấy lần người ta sửa sổ?'],
 play({step,f,view,all,set,turn,take,choose,stepTo,fail,ending}){
  if(step===2)return view('Nhà in mùa lũ','Hai tên trẻ ở lề sổ sơ tán. Che phần ấy trước khi lật bản khắc.',[take('mask','Phủ dải lụa','Từ Nham đưa hai đứa trẻ qua chốt bằng giấy mang tên Phù Sinh.')])
  if(step===3)return view('Hai ngón tay',f.print?f.facts.at(-1):'Lăn từng ngón qua mực. Một xoáy kín, một đường hở.',[
   choose('thumb','In ngón người thợ','Từ Nham · Tôi mượn tên để đưa hai trẻ ra. Tôi sợ bà ấy đòi lại hết.',{print:1}),
   choose('host','In ngón người phát chè','Phù Sinh · Tôi đồng ý để anh giữ giấy nuôi trẻ. Quán tôi đã bị tịch thu.',{print:2}),
   all('thumb','host')?stepTo('peel','Tách lớp mực'):''])
  if(step===4)return view('Phù Sinh · “Tôi đâu có cho họ quyền xóa anh.”',f.tint?'Dưới lớp mực mới là tên Từ Nham. Nét sửa của quản sổ che cả lệnh giữ trẻ.':'Mực son thấm trước. Mực đen nằm trên, chắn mất tên gốc.',[
   f.tint?take('ink','So nét khắc','Kỷ Tắc xóa tên gốc để che việc giữ trẻ, sau lần cho mượn tên.'):turn('black','Nhấc mực đen',()=>set('tint',true)),
   fail('red','Tẩy lớp son','Nét son là lời đồng ý của Phù Sinh. Giữ nguyên phần ấy.')])
  if(step===5)return view('Góc trang in','Một dấu khóa còn nguyên. Cũng có dấu ấy trong hồ sơ của trợ lý, song chưa đủ để biết lai lịch thật.',[take('bar','Lưu dấu khóa','Kho địa phủ · Hai bản ghi có chung dấu khóa.')])
  ending('Tôi xin dùng lại tên mình, và giữ quãng đời đã sống. Bà Phù Sinh đồng ý cho nối hồ sơ nếu người ngoài không thấy tên trẻ.')
 },
 endings:[['Nối kín hai mục','Hai người cùng in dấu. Trang liên kết chỉ mở cho người có tên trong sổ. Khi ngoảnh lại, gương mặt Nham vẫn rõ.'],['Gửi Phán Quan','Bản che tên trẻ được chuyển đến Phán Quan. Công bố dấu sửa sổ. Nham quay đi rồi trở lại, quán vẫn nhận ra ông.']]}
}

