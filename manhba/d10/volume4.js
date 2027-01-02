export const volume4={
 17:{name:'Nghiêm Tùng',title:'Người thợ săn và con cáo trắng',item:'Cọc lều có vết răng',crest:'M9 11L19 16Q24 12 29 16L39 11L34 25L24 37L14 25ZM17 21L20 23M31 21L28 23',
 open:'Tôi dời nhà mỗi năm. Con cáo vẫn cứ đứng ngoài rừng nhìn tôi. Gỡ lời rủa này rồi cho tôi sang cầu được không?',
 found:'Cọc lều có vết răng. Vệt chân trắng dừng bên ngoài viên đá trước cổng.',
 allow:'Xem hai mùa săn. Kể cả lần tôi muốn giấu.',
 need:['spring','snow','scent','child'],
 pending:['Đừng nhập hai mùa thành một.','Đổi vị trí chiếc bao, quan sát vệt chân.','Xem bản đồ Hòa để lại.'],
 play({step,f,all,view,choose,stepTo,turn,set,take,fail,ending}){
  if(step===2)return view('Rừng trước cổng',f.season?f.facts.at(-1):'Hai lớp chân chồng lên một đoạn. Tách từng mùa trước khi theo.',[
   choose('spring','Mùa chồi non','Nghiêm Tùng · Tôi mở bẫy cho cáo mẹ.',{season:1}),
   choose('snow','Mùa tuyết','Nghiêm Tùng · Cái bẫy mới của tôi làm một con cáo con chết.',{season:2}),
   all('snow','spring')?stepTo('trail','Dò ngược dấu'):''])
  if(step===3)return view('Chiếc bao có mùi lều',f.bag?'Cáo rẽ theo mùi bao rồi dừng ở viên đá. Bao đã mất mùi, nó vẫn trở về lối cuối cùng còn nhớ.':'Thử mang bao sang mé trái. Xem cáo tìm người hay tìm dấu.',[
   f.bag?take('scent','Đánh dấu nơi dừng','Dấu chân không hề vượt qua đá trước cổng.'):turn('moveBag','Dời bao',()=>set('bag',true))])
  if(step===4)return view('Bạch Hòa · Lối tránh hố','Cáo mất trước khi ông cưu mang Hòa. Cô mang hồn nó, không mang ký ức. “Tôi hay lạc. Tôi vẽ đường vòng để trẻ khác tìm được lối.”',[
   take('child','Theo đường vòng','Hòa vẽ con đường vì cô từng lạc. Không có món nợ tiền kiếp.'),fail('shortcut','Qua hố','Hòa đã đánh dấu chỗ đất lún. Đi đường vòng.')])
  ending('Ta cứ tưởng nó tới nhìn ta. Cả thời gian đó nó chỉ đang tìm con.')
 },endings:[['Hỏi Hòa có nhận thư','Hòa nhận thư. Tùng nhận trách nhiệm về bẫy, không gọi cô bằng tên con cáo. Lối rừng sau vườn đã mở.'],['Tháo cọc, trao bản đồ','Ông nhổ cọc, để Hòa chọn lối mới. Có thể đi qua rừng sau vườn để lấy gừng.']]},
 18:{name:'A Mặc',title:'Con chó không chịu đầu thai',item:'Bát xanh bị mẻ',crest:'M10 22Q24 31 38 22Q38 38 24 38Q10 38 10 22M9 16L18 9L24 14L32 9L40 16L34 20L32 15M17 12L14 20',
 open:'Cộp… cạch. A Mặc vừa nằm đã ngẩng đầu. Bát xanh bên chân vẫn đầy. Có một bên gót giày chạm đất muộn hơn.',
 found:'Chiếc bát mẻ ở bậc cũ. Dấu chân cứ quay về đúng chỗ này.',
 allow:'A Mặc tự đẩy bát về phía gương. Ta chỉ xem dấu ở bậc cửa và bức thư Yên để lại.',
 need:['shoe','rug','waitDog','reincarnated'],
 pending:['Chỗ đặt bát có trong thư không?','Để nó tự đến gần thảm.','Dấu mòn có chỉ thuộc về một người?'],
 play({step,f,view,all,turn,set,take,choose,stepTo,fail,ending}){
  if(step===2)return view('Bước lệch ở cửa',f.facts.at(-1),[
   choose('shoe','Xem guốc','Thiệu Yên · Tôi để một gót lệch cho A Mặc biết tôi về. Nếu không về, xin bà Nhàn đón nó.'),
   choose('rug','Lấy thảm','Lục Nhàn · Tối nào tôi cũng ra gọi. Không ai nói bát nó ở bậc cũ.'),
   all('shoe','rug')?stepTo('quiet','Tìm góc yên'):''])
  if(step===3)return view('Cách chiếc bát một bước',f.mat?'Tấm thảm đã ở đó. Hãy lùi lại, cho nó khoảng trống để tự ngửi.':'Đừng kéo cổ áo. Đặt thảm xuống đất trước.',[
   !f.mat?turn('place','Trải thảm',()=>set('mat',true)):!f.waited?turn('back','Lùi lại',()=>set('waited',true)):take('waitDog','Đợi nó tự ngửi','A Mặc tự ngửi mép thảm, không cần kéo.'),
   fail('reach','Chìa tay','Nó lùi lại một bước. Hãy giữ khoảng cách cho nó.')])
  if(step===4)return view('Hai gót giày · Một nhịp','Thiệu Yên đã tái sinh trước khi A Mặc mất. Gót bà Nhàn cũng mòn lệch. Một người ở chợ đứng giống anh lính không có nghĩa phải nhận chiếc bát.',[
   take('reincarnated','Đặt hai dấu cạnh nhau','Mạnh Bà · Không thể nhận ra một người chỉ bằng tiếng giày.')])
  ending('Tai A Mặc khẽ xoay. Nó vẫn nhìn thảm. Có thể mang bát lại gần rồi để nó tự chọn.')
 },endings:[['Mang bát ra bậc cửa','A Mặc ngủ một đêm ở bậc cửa. Sáng mai nó dẫn một khách mới đến quán.'],['Trải thảm cạnh bếp','Trợ lý lui ra. A Mặc gối đầu bên nồi ấm, ngực nâng chậm. Mai nó sẽ dẫn một người tới.']]},
 19:{name:'Từ Dự',title:'Người nuôi chim và bầu trời bị khóa',item:'Lồng trống',crest:'M9 36V23A15 15 0 0 1 39 23V36ZM16 35V15M31 35V15M24 35V10M9 28H39',
 open:'Ta chữa cánh cho chim hơn nửa đời. Sao chẳng con nào muốn ở lại?',
 found:'Khóa ở mặt ngoài. Có một móc phía trong được mài tròn để không làm vướng móng.',
 allow:'Mở chiếc khóa nhỏ trước. Ta cho con xem cả lúc mình còn đặt bẫy.',
 need:['hook','in','out','visits'],
 pending:['Mở khóa rồi nhấc cửa.','Đặt cả hai cầu đậu.','Bưởi đã ghé chỗ nào?'],
 play({step,f,view,seen,all,turn,set,choose,take,stepTo,fail,ending}){
  if(step===2)return view('Hai bản lề',f.open?'Đầu móc có vết mài. Bưởi từng vướng cánh ngay tại đây.':'Khăn đã cất. Tìm khóa ở mặt ngoài.',[
   f.open?take('hook','Nhấc cửa','Móc tròn · Dự từng đặt bẫy con non rồi mới sửa lồng.'):turn('unlock','Rút chốt ngoài',()=>set('open',true))])
  if(step===3)return view('Cánh chim bình phục',all('in','out')?'Bưởi chọn cầu trên mái trước, rồi tự cất cánh. Dáng sải cánh trùng với con chim non năm xưa.':'Một cầu trong lồng. Một cầu ngoài mái. Để Bưởi chọn.',[
   choose('in','Cầu trong','Cầu trong lồng không có vết cỏ.'),
   choose('out','Cầu mái','Cầu ngoài mái có những vụn cỏ cũ.'),
   all('in','out')?stepTo('count','Xem sổ học việc'):''])
  if(step===4)return view('Đinh Kê · Vệt cỏ','“Thầy chỉ đếm lần vào lồng. Nhìn hàng bên kia.” Hồi nhỏ, ông từng cố giữ một con chim khi người lớn khóa cửa nhà.',[
   fail('cage','Đếm trong lồng','Không có dấu nào. Đếm những mùa có cỏ ngoài mái.'),
   take('visits','Đếm dưới mái','Bưởi đem cỏ về bảy mùa. Ghé thăm rồi đi vẫn là trở về.')])
  ending('Kê hỏi ta có chịu làm một chỗ chim muốn tới mà cũng tự rời được không. Ta chịu rồi.')
 },endings:[['Tháo cửa dưới mái','Mái lồng thành chỗ nghỉ. Chim đậu một lúc rồi bay, cửa đã tháo hẳn.'],['Trao hiện vật cho Kê','Kê ghi đủ năm ông đặt bẫy và năm ông sửa móc. Bưởi rời mái mà không bị giữ.']]},
 20:{name:'Thỏ xám',title:'Kiếp sau, ta làm người chăng?',item:'Hạt đậu đá',crest:'M14 24Q3 3 14 6Q22 9 21 23M26 22Q28 6 37 9Q41 17 31 25M14 23Q1 39 24 40Q44 39 32 23M20 32H21M27 32H28',
 open:'Hạt đá lăn tới đôi guốc nhỏ rồi dừng. Thỏ bỏ giường cạnh bếp, nằm ở chỗ khách đang học tên mới.',
 found:'Hồn Quang sáng quanh hạt đậu. Mạnh Bà chỉ gọi đó là một mong muốn.',
 allow:'Nó đẩy hạt về bên này rồi. Chỉ nhìn cánh cửa cũ thôi, đừng hứa trước đời sau.',
 need:['door','garden','human','two'],
 pending:['Hạt đá từng chặn vật gì?','Hai khả năng đều chưa thành thật.','Mong muốn khác một lời hứa ra sao?'],
 play({step,f,view,set,all,turn,take,choose,stepTo,ending,api}){
  if(step===2)return view('Cửa chuồng của Lê Hạ',f.stone?'«Nếu mày là người, cùng tao đi học.» Hạ dùng đá để cửa luôn mở. Khi lớn, cô trồng đậu nhớ nó rồi đi trọn đời mình.':'Đẩy hạt đá theo hướng chân thỏ, đến sát mép cửa.',[
   f.stone?take('door','Giữ cửa mở','Hạt đậu là vật dằn cửa. Hạ ở đời mới thích nghề mộc và đang chăm một con vật khác.'):turn('roll','Lăn hạt đá',()=>set('stone',true))])
  if(step===3)return view('Tam Sinh Thạch · Hai điều có thể',f.dream?f.facts.at(-1):'Cả hai cảnh chỉ là giả định. Chưa có đời sau được định sẵn.',[
   choose('garden','Nhìn bìa vườn','Một con thỏ tự tìm lối đi trong cỏ.',{dream:1}),choose('human','Nhìn con đường','Một người lạ đi học nghề. Không có cuộc gặp chắc chắn.',{dream:2}),
   all('garden','human')?stepTo('dream','Khép hai cảnh'):''])
  if(step===4)return view('Tự chọn đường đi','Hạ không nợ nó một cuộc gặp. Có lẽ nó chỉ muốn một lối đi cùng trợ lý. Nó vẫn có thể dạo ở vườn thêm.',[
   take('two','Đưa hai chỗ đặt hạt','Trợ lý · Chọn nơi đặt hạt, không quyết định thân phận của thỏ.'),
   turn('gardenRest','Cho nghỉ ở vườn',()=>{f.gardenStay=f.rest=api.state.day;api.state.chosen=null;api.state.rev++;api.store();api.end();api.notify('Thỏ xám sẽ dạo ở vườn đến hết hôm nay.')})])
  ending('Thỏ ngẩng tai về phía cửa. Đặt hạt đá ở đâu?')
 },endings:[['Chặn cửa vườn','Hạt đá giữ lối mở. Thỏ bước qua theo nhịp riêng, để lại một vật cho khách nhỏ tìm.'],['Gửi hộp ký ức','Thỏ đi tới bến. Hạt đá ở lại quán, không buộc nó phải nhớ đời nào.']]}
}
