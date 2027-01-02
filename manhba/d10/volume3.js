import {safe} from './ui.js'
export const volume3={
 11:{name:'Giang Niệm Từ',title:'Người mẹ đã gặp lại con qua ba kiếp',item:'Chén gạo',crest:'M7 19H41Q38 33 24 34Q10 33 7 19ZM17 37H31M16 13L20 9M26 15L29 10M34 13L37 11',
 open:'Con tôi chưa nuốt được hạt nguyên. Chén trẻ con ư? Nó ba mươi bảy rồi mà. Ủa… sao tôi lại nói thế?',
 found:'Bà nghiền gạo bằng đáy chén. Bên ngoài chén có vệt lõm vừa một ngón giữa.',
 allow:'Cứ soi chiếc chén. Để Cừ tự quyết có muốn xem cùng không.',
 need:['child','porter','father','flat','askCu'],
 pending:['Ba lần đổi chỗ của Cừ.','Đặt chén lên mặt phẳng.','Nhờ người giữ kho chuyển lời.'],
 play({step,f,view,take,turn,seen,all,set,fail,ending}){
  if(step===2)return view('Lần đầu · Chén vơi','Từ là mẹ. Cừ mất khi còn bé. Bà sống tiếp bằng cách nấu cháo cho những đứa trẻ hàng xóm.',[take('child','Đặt chén cạnh nôi','Đời một · Mẹ Từ nấu cháo cho Cừ.')])
  if(step===3)return view('Một lần gặp giữa chợ','Người khuân vác đói quá, đưa ngón giữa thử đáy bát. Người phụ nữ phát gạo không nhận ra anh.',[take('porter','Chuyền gạo','Đời hai · Từ phát gạo cho Cừ, hai người lạ chỉ gặp một lần.')])
  if(step===4)return view('Người quên đường về','Cừ tái sinh trước. Lần này ông là cha. Khi ông quên đường về, Từ chăm cha như chăm một đứa trẻ.',[take('father','Nhận chén ở trạm','Đời ba · Cha Cừ mất trước con gái vài năm, gửi chén lại trạm.')])
  if(step===5)return view('Dấu mài bên ngoài',f.test?'Chén nhỏ cứ lắc. Cái chén cha gửi đứng yên. “Ta mới nhớ. Người dạy ta cầm chén là ông ấy.”':'Thử cả hai chén trên cùng một mặt gỗ.',[
   f.test?take('flat','Dò rãnh ngón giữa','Cha đã mài đáy chén khi Từ tập đi.'):turn('balance','Đặt cả hai xuống',()=>set('test',true))])
  if(step===6)return view('Người giữ kho','“Ông ấy chưa muốn xem lại chuyện cũ. Tôi có thể hỏi ông có muốn ăn cháo cùng bà không.”',[
   take('askCu','Chỉ mời dùng bữa','Người giữ kho · Không tự mở ký ức của Cừ.'),fail('force','Đưa gương','Cừ chưa đồng ý xem. Một lời mời ăn cháo là đủ.')])
  ending('Tôi cũng muốn ăn một chén cháo của mình. Nếu Cừ muốn ăn cùng, đừng bắt người nào phải đút cho người nào.')
 },endings:[['Mời hai người nếu cùng thuận','Cừ nhận lời ăn sáng. Hai chén bằng nhau, không chén nào dành riêng cho người được chăm.'],['Dành chén nhỏ cho phòng trẻ','Cừ xin yên tĩnh. Từ chọn cháo trắng. Chiếc chén đứng vững sẽ dùng cho những đứa trẻ lạc.']]},
 12:{name:'Thạch Mân',title:'Đứa con chưa từng được gọi tên',item:'Miếng gỗ nôi',crest:'M10 11H38V35H10ZM15 16H17M31 16H33M16 24H32M16 29H25',
 open:'Thằng bé quay đầu mỗi lần nghe ai gọi tên, bất kể tên gì. Hồi ấy tôi chỉ dám nói “vào ăn đi”.',
 found:'Miếng gỗ nôi khoan hai lỗ. Cạnh sát bếp bị mòn, có hai hàng nét rất nông.',
 allow:'Soi ở đèn thấp. Cầm đã để thư thuận cho xem chuyện bậc cửa. Sau đó hãy hỏi chính con.',
 pending:['Hạ đèn tìm hai tên.','Tờ giấy trắng có phải bị mất chữ?','Chàng trai muốn được gọi thế nào?'],
 need:['names','rice','blank','voice'],
 play({api,step,f,view,say,turn,set,take,choose,stepTo,all,fail,ending,seen}){
  if(step===2)return view('Đèn thấp · Hai hàng chữ',f.low?'An là tên gửi trú lũ. Bình là tên dự phòng để đi học. Ba hòm thư đều để dấu nhận ra ngoài.':'Ánh sáng từ trên cao không lọt vào nét khắc.',[
   f.low?take('names','Đọc hai hàng','Mai An · Tên lúc trú lũ. Thạch Bình · Tên trên giấy đi học.'):turn('lower','Hạ đèn',()=>set('low',true))])
  if(step===3)return view('Bậc cửa tiệm bánh',f.facts.at(-1),[
   choose('rice','Bao gạo','Cao Cầm · Nhà cũ muốn bắt tôi về. Tôi gửi gạo và ký để Mân nuôi con, không đòi nó lại.'),
   choose('blank','Hòm thư','Mân · Tôi sợ kể ra sẽ mất con. Chính tôi từng bị ép đổi tên. Giấy trắng là để nó tự viết.'),
   all('rice','blank')?stepTo('question','Hỏi người con'):''])
  if(step===4){
   const use=name=>take('voice','Xin phép gọi tên','Người con tự chọn cách gọi “'+name+'”.',5,{alias:name})
   return view('Người con · Một tờ để trống','“Cho con thử nghe từng tên. Có thể gọi con là Người làm bánh trong lúc con suy nghĩ không?”',[
    ...['An','Bình','An Bình'].map((k,i)=>turn('alias'+i,k,()=>set('draft',k),false,k===f.draft)),
    turn('writeName','Tự viết',()=>{
     api.modal('Viết trên giấy trắng','<input id="alias" type="text" aria-label="Tên mới" maxlength="22" placeholder="Tên mới">'+turn('useName','Đọc thử',()=>{
      let name=document.getElementById('alias').value.trim()
      if(name)set('draft',name);else api.notify('Giấy vẫn còn trống.')
     }))
    }),turn('laterName','Tạm gọi Người làm bánh',()=>{f.temp='Người làm bánh';api.state.chosen=null;api.state.rev++;api.store();api.end();api.notify('Hồ sơ vẫn mở. Con có thể chọn sau.')}),f.draft?use(safe(f.draft)):''])
  }
  ending('“Mẹ gọi con là '+f.alias+' được không?” Anh gật đầu. Hai người mẹ đều sẵn lòng, anh tự chọn cách kể tiếp.')
 },endings:[['Trao hai thư riêng','Từng người nhận một lá thư. Mân gọi tên con rồi mang bánh vào.'],['Bày bàn cho ba người','Ba người tự kéo ghế. Tờ giấy trắng giờ đã có tên chính anh chọn.']]},
 13:{name:'Lục Bách',title:'Người cha luôn về nhà muộn',item:'Thước gấp',crest:'M9 36L22 8L28 11L16 38ZM22 9L39 32L34 37L21 21M16 21L21 24',
 open:'Tôi xin vay một buổi chiều. Cây thước mua cho con từ năm lên chín. Giờ nó cao hơn tôi cả một đầu rồi.',
 found:'Thước được bọc ba lượt. Giữa mỗi lớp có một con tem xe quanh xưởng.',
 allow:'Xem giờ đổi ca đi. Hà Thắm giữ những tấm vé nó đã dùng tới tìm tôi.',
 pending:['Nối đường từ bến tới xưởng và về nhà.','Hai người nói câu gì trước khi xa nhau?','Chọn giờ mời, không hứa thay người con.'],
 need:['ring','wait','anger','class'],
 play({step,f,view,turn,take,choose,stepTo,all,set,fail,ending}){
  if(step===2){
   let marks=f.route||[],path=['Nhà → Bến','Bến → Xưởng','Xưởng → Nhà']
   return view('Hà Thắm · Ba tem xe',marks.length===3?'Đúng lúc cha sang ca gác để sửa mái, con đổi xe đến xưởng. Hai người cứ đi tìm nhau như thế.':'Nối ba con tem thành vòng, đi từ nhà. Đã nối '+marks.length+' / 3.',[
    ...[1,2,0].map(i=>marks.length===i?turn('stamp'+i,path[i],()=>set('route',[...marks,i])):marks.includes(i)?'':fail('wrong'+i,path[i],'Đầu tem này không liền với trạm vừa đến.')),
    marks.length===3?take('ring','Xem giờ đi','Hà Thắm · Họ tới tìm nhau đúng vào lúc người kia vừa đi.'):''])
  }
  if(step===3)return view('Cột nhà · Vạch đo chiều cao',f.facts.at(-1),[
   choose('anger','Câu của con','Lục Minh · Ba cứ làm hết giờ của ba đi.'),
   choose('wait','Câu nói trước đó','Lục Bách · Đợi nốt mấy hôm. Hóa ra chính tôi đã nói trước.'),
   all('wait','anger')?stepTo('fold','Mở lớp bọc cuối'):''])
  if(step===4)return view('Giờ học của Minh','Minh tự sửa mái. Anh để chiều thứ năm cho học trò. Bách nhớ kiếp xưa từng nhận bộ đồ đo mà người thợ không đến kịp lễ khai nghề.',[take('class','Khoanh chiều thứ năm','Minh dành chiều thứ năm cho học trò đến gặp. Không có lời hứa tha thứ.')])
  ending('Ta nên tới mấy giờ? Ta có thể ngồi đợi từ trước mà.')
 },endings:[['Gửi thước, để Minh chọn giờ','Bách để trống chỗ ghi giờ trên lời mời đến cầu. Thước đã được mở khỏi cả ba lớp giấy.'],['Dự lớp đo gỗ','Chiều thứ năm, Bách đến quán sớm, kéo ghế ngồi nhìn học trò đo vạch đầu tiên.']]},
 14:{name:'Tống Hòa',title:'Người anh trong chiếc bóng',item:'Đơn thi gấp đôi',crest:'M8 14L26 6L37 21L19 33ZM8 14L37 21M26 6L19 33Q15 41 33 41',
 open:'Cho tôi nửa tờ đơn còn lại. Em tôi đã dùng nó lấy cả cuộc đời tôi.',
 found:'Hai tên do một bàn tay viết. Nếp gấp chia tờ đơn thành hai lối vào trường thi.',
 allow:'Kỳ cho mở phần sau công văn. Xin để tôi nhìn trước khi nói thêm.',
 pending:['Ai sửa đơn?','Đi theo tiền đổi ca.','Tống Kỳ muốn học nghề gì?'],
 need:['hand','fund','kite','wish'],
 play({step,f,view,say,turn,set,take,fail,ending}){
  if(step===2)return view('Hai lối vào',f.page?'Hòa tự thay tên em rồi bảo nhà rằng quan thi đã làm. Kỳ thi đỗ mới biết.':'Mực nửa trái hằn vào nửa phải. Trải đơn từ phía người em.',[
   f.page?take('hand','Nhận nét chữ','Hòa · Là tay tôi. Không phải tay quan thi.'):turn('openPage','Trải từ bên phải',()=>set('page',true))])
  if(step===3)return view('Tống Nhược · Đường đi của tiền',f.pass===2?'“Kỳ gửi để anh khỏi làm đêm. Anh trả lại qua tôi. Tôi đã mua gạo cho cả nhà.”':f.pass?'Hòa không chịu nhận, nhờ Nhược trả.':'Lần theo túi tiền từ chỗ người em.',[
   !f.pass?turn('send','Kỳ gửi anh',()=>set('pass',1)):f.pass===1?turn('return','Anh trả qua Nhược',()=>set('pass',2)):take('fund','Xem sổ gạo','Khoản tiền nuôi cả nhà. Tiền kiếp họ từng là thầy trò, câu “nợ ta” vốn chỉ là đùa.')])
  if(step===4)return view('Mặt trái công văn','Trong bóng giấy có hai nan tre. Những năm chép công văn, Kỳ đã vẽ hàng trăm con diều.',[take('kite','Nghiêng tờ giấy','Kỳ từng muốn nghỉ việc, lại sợ phụ phần anh đã nhường.')])
  if(step===5)return say('Em biết ơn anh. Em không muốn phải sống hộ anh.',[take('wish','Hỏi em muốn học gì','Tống Kỳ muốn làm diều.')],'Tống Kỳ')
  ending('Ta cứ nhớ mình đã bỏ cái gì. Ta chưa từng hỏi em muốn học gì.')
 },endings:[['Hòa đăng ký bằng tên mình','Hòa viết tên vào lớp học của quán. Kỳ có thể ghé khi muốn. Việc làm diều mở ở bảng việc.'],['Cất đơn, thử diều','Họ gấp đơn lại. Kỳ mang bản vẽ ra sân. Đến bảng việc để tự ghép diều.']]},
 15:{name:'Lương Mùi',title:'Bữa cơm cuối cùng',item:'Đôi đũa thứ năm',crest:'M13 39L22 8M22 39L28 8M34 39L33 8M7 30H40',
 open:'Cho ta một mâm thôi. Đừng gọi ai trở về. Cái bàn ngày xưa bé đến nỗi khuỷu tay ai cũng chạm nhau.',
 found:'Trợ lý xếp bốn bát. Mùi cất đi một chiếc. Bà nghĩ chỗ cũ đã có người khác.',
 allow:'Con xem cách em ta rang muối đi. Nó giấu một thứ dưới thớt, đừng cười to quá.',
 pending:['Rang muối đến vừa khói.','Nhìn dưới thớt.','Đôi đũa mới của ai?'],
 need:['salt','fish','fifth'],
 play({step,f,view,turn,set,take,fail,ending}){
  if(step===2)return view('Bếp cũ · Hương muối rang',['Chảo còn lạnh.','Khói nhẹ, còn mùi sống.','Đúng mùi bếp gốm nhà bà. Nhấc chảo xuống.','Khét rồi. Rang lại mẻ mới thôi.'][f.smoke||0],[
   f.smoke===2?take('salt','Nhấc chảo','Mùi khói vừa đủ gọi lại một bữa vui.'):fail('taste','Nếm','Chờ hai làn khói nhẹ trước khi nhấc chảo.'),
   turn('roast',f.smoke===3?'Rang mẻ mới':'Thêm lửa',()=>set('smoke',((f.smoke||0)+1)%4))])
  if(step===3)return view('Lương Vị · Chớ nói với chị','Vị đánh rơi cá, úp thớt lên giấu. Sau bữa ấy nhà bị thu hồi. Ba ngả đường, ai cũng ngại viết thư vì ngỡ người khác bán phần mình.',[take('fish','Nhấc thớt','Bữa cuối vẫn đầy tiếng cười. Không có người thân nào bán nhà.')])
  if(step===4)return view('Liễu Tây · Dưới cửa sổ','“Cháu khắc đũa nông quá phải không? Năm nào ông cũng để một đôi cho bà để cả nhà kể chuyện.” Kiếp trước Mùi nấu cho người lạ ở đình, họ cũng từng ngồi thành một nhà.',[take('fifth','Lần vạch nông','Đôi thứ năm do cháu khắc. Gia đình vẫn giữ chỗ cho Mùi.')])
  ending('Đũa của ta để đâu cũng được. Đừng để món rau nguội.')
 },endings:[['Để bà ăn một mình','Mùi tự kéo ghế. Trong khung cửa cũ, gia đình ăn bữa của họ. Quán có canh rau từ mai.'],['Mời khách hôm nay','Bà gật đầu mời những vị khách đang có mặt. Món rau được ghi vào thực đơn từ ngày mai.']]}
}
