import {offer} from './permission.js'
import {btn,gold,row,token} from './ui.js'
export const firstCases={
 1:{name:'Tạ Vân',title:'Người đã chờ đợi ba kiếp',book:'Quyển I',item:'Trâm gỗ ba vết',role:'van'},
 16:{name:'Mèo Vằn',title:'Chiếc chuông của chú mèo',book:'Quyển IV',item:'Chuông mẻ',role:'cat'},
 22:{name:'Khương Nghị',title:'Kẻ phản bội cứu cả một thành trì',book:'Quyển V',item:'Chìa cổng trong',role:'general'}
}
export function chapter({api,s,id,f,info,note,mark,next,finish,scene,cancel}){
 const {modal,talk,sound,end}=api
 const got=k=>f.seen.includes(k),step=f.step
 function show(set,frame,title,line,buttons,opt={}){
  modal(title,'<p>'+line+'</p>'+row(...buttons,cancel()),{layout:'clear evidence',id,set,frame,...opt})
 }
 const say=(line,buttons,actor=info.name)=>talk('tray',actor,line,buttons)
 const take=(key,label,clue,to=step+1)=>gold(key,label,()=>{note(key==='observe'?['flag','cart','late'][f.eye||0]:key,clue);next(to)})
 const ask=(line,actor=info.name)=>say(line,[gold('consent','Chỉ soi vật này',()=>offer(api,info,f,line,()=>{f.consent=true;note('permission',actor+' · '+line);next()}))],actor)
 function guide(text){
  if(f.pending!==text){f.pending=text;mark()}
 }
 if(id===1){
  if(step===0){
   guide('Ba rãnh trên thân trâm khớp với gì?')
   return say('Chừa cho Tử Dư một chỗ bên cửa. Lạ thật, cả đời ta chưa nghe ai gọi cái tên ấy.',[take('pin','Nhìn trâm gỗ','Tạ Vân · Bà biết tên Tử Dư nhưng chưa từng nghe ai gọi.')])
  }
  if(step===1){
   const n=f.angle||0
   return show('desk',n,'Trâm gỗ · '+n+' / 3',['Xoay trâm để đưa từng rãnh về phía đèn.','Sóng nước. Vết cắt đã nhẵn vì có người miết ngón tay qua nhiều lần.','Một vòng dây đò. Bên dưới còn một đường ngắn hơn.','Một tấm ván. Cả ba vết cùng khớp với Tam Sinh Thạch.'][n],
    [n===3?take('marks','Hỏi Tạ Vân','Tam Sinh Thạch · Ba vết cùng một trâm, ba lần gặp.'):gold('turn','Xoay trâm',()=>{f.angle=n+1;sound.tap();next(1)})])
  }
  if(step===2)return ask('Soi ba vết ấy đi. Ta muốn biết đã có ai chờ ta ở bến không.')
  if(!f.consent)return
  if(step===3){
   guide('Vì sao sổ làng ghi Dư bỏ ngũ?')
   return show('dock',1,'Kiếp đầu · Đê vỡ','Dư hứa trở về trước mùa nước. Sổ làng chép hai chữ “bỏ ngũ”. Dưới mái nhà bị nước vây, có tiếng trẻ gọi.',[take('levee','Nhìn phía hạ lưu','Trên đê · Dư rời đơn vị để đưa một nhóm trẻ ra khỏi vùng nước vỡ.')])
  }
  if(step===4){
   guide('Tìm cách giữ thuyền đứng yên giữa hai bờ.')
   const both=got('left')&&got('right')
   const hook=(k,title)=>btn(k,got(k)?'✓ '+title:title,()=>{note(k,'Bến đò · '+title+' đã chịu lực.');sound.tap();next(4)},'',got(k))
   return show('dock',both?2:0,'Kiếp thứ hai · Dây cứu người',both?'Con đò đứng giữa dòng. Người lái kéo cả ta lẫn chồng ta lên. Thấy cách ta quấn dây, ông chỉ trả trâm rồi đi.':f.slip?'Một đầu trượt khỏi móc. Thử buộc vào cả hai bờ trước khi kéo.':'Đò trôi ngang. Tìm hai móc phía ngoài lan can để neo dây cứu cả hai người.',
   [hook('left','Móc bờ trái'),hook('right','Móc bờ phải'),both?take('boat','Kéo cả hai lên','Vân · Người lái đò cứu cả hai vợ chồng, trả trâm rồi đi.'):btn('pull','Kéo dây',()=>{f.slip=true;next(4)})])
  }
  if(step===5){
   guide('Ai có quyền hoãn lệnh rút cầu?')
   return show('dock',3,'Kiếp cuối · Dưới cầu','Vân ra lệnh rút cầu chặn hàng lậu. Phía dưới vẫn còn thợ đang gỡ dây cứu người. Một tấm phiếu rơi ở chân tời.',[
    btn('under',got('under')?'✓ Người thợ là Dư':'Nhìn xuống gầm',()=>{note('under','Dư vẫn đang cứu người bên dưới khi cầu bị rút.');next(5)},'',got('under')),
    btn('shift',got('shift')?'✓ Vân có thể hoãn':'Lật phiếu giao ca',()=>{note('shift','Phiếu giao ca · Vân có quyền dừng lệnh. Bà không hỏi đội dưới cầu.');next(5)},'',got('shift')),
    got('under')&&got('shift')?gold('register','Đối chiếu sổ quán',()=>next()):''])
  }
  if(step===6)return show('desk',3,'Dấu tự nguyện · Trước ngày Vân đến','Dư ký ở đây. “Xin cho tôi quên. Tôi muốn gặp người sau bằng chính mắt mình, đừng qua lời hẹn cũ nữa.”',[take('seal','Đọc dấu son','Dư · Tự nguyện uống canh trước khi Vân đến. Đời mới của ông thuộc về ông.')])
  if(!['under','shift','levee','boat','seal'].every(got))return
  if(step===7){
   guide('Bà muốn nghe phần nào trước?')
   return say(f.rest?'Ngủ một giấc rồi ta mới dám hỏi. Nếu ông không đợi nữa, ta còn có thể làm gì?':'Ông ấy có đợi tôi lần nào không?',[take('first','Kể về lần ông quay lại đê','Tạ Vân nghe chuyện đê vỡ trước.',8),take('last','Đọc cho bà lời cuối của Dư','Tạ Vân nghe lời Dư trước.',8),
   f.rest?'':btn('rest','Để bà nghỉ một đêm',()=>{f.rest=s.day;f.pending='Sau một đêm, mời bà trở lại bàn.';s.chosen=null;mark();end();api.notify('Đã dành phòng cho Tạ Vân.')})])
  }
  if(step===8)return say((got('first')?'Thì ra lúc ta chờ, ông đang cứu người.':'Ông đã xin được quên. Ta nghe rõ rồi.')+' Còn cái lệnh rút cầu… Lần ấy ta đã có thể hỏi. Bây giờ đừng tìm ông trong đời mới nữa.',[
   gold('thank','Gửi lời cảm ơn vô danh',()=>finish(1,'Vân để phong thư trên bàn hẹn. «Gửi người từng qua đê. Chúc gia quyến mùa sau yên nước.»')),
   btn('cross','Cất trâm, tiễn bà về hiên',()=>finish(2,'“Ta sẽ tự đi đoạn còn lại.” Vân gửi trâm vào tủ lưu niệm rồi về hiên đợi ngày xét.'))])
 }
 if(id===16){
  if(step===0){
   guide('Vì sao Mèo Vằn bỏ qua bát nước?')
   return say('Cào… cào… cào. Chiếc chuông trên cổ chỉ kêu nửa tiếng. Nó ngửi tay áo ướt của con rồi ngoảnh ra hiên.',[take('sleeve','Hạ tay cho mèo ngửi','Bên cửa · Vằn nhận ra mùi bột bánh trên ống tay.')])
  }
  if(step===1)return ask('Lão thân giữ gương ở đây thôi. Nó chạm mũi vào chiếc chuông rồi. Con hãy để nó dẫn đường.','Mạnh Bà')
  if(!f.consent)return
  if(step===2){
   guide('Hai đường mùi đi qua những cửa khác nhau.')
   return show('door',0,'Tiệm bánh · Ba tiếng cào','Bột vương dưới khe cửa. Một vệt sát sàn, một vệt vòng ra bậc gỗ.',[
    take('flour','Theo vệt bột','Dấu chân · Vằn vẫn ra vào được dù cửa chính khóa.')])
  }
  if(step===3){
   const enough=got('sill')&&got('ladder')
   return show('door',f.path||1,'Nhà cũ · Hai lối vào',enough?'Hạ nhặt Vằn về khi còn bé. Cô buộc hai chuông rồi tháo một chiếc giữ riêng để tìm nhau khi mưa.':f.path===2?'Nhìn từ bậc cao chỉ thấy then cửa chính cài kín.':f.path===1?'Vết khuyết trên bậu còn nguyên. Một con mèo có thể chui lọt.':'Hạ thấy cánh cửa nào khi quay về?',
   [['sill','Bậu thấp'],['ladder','Thang gỗ']].map(([key,label],i)=>btn(key,(got(key)?'✓ ':'')+label,()=>{f.path=i+1;note(key,i?'Hạ tưởng nhà bỏ hoang vì thấy then cửa chính.':'Bậu thấp · Cửa mèo vẫn để ngỏ.');next(3)})).concat(enough?gold('match','Đặt hai chuông cạnh nhau',()=>{sound.bell();next()}):''))
  }
  if(step===4){
   guide('Hạ có nhận ra vật chính tay bà đã mài?')
   return show('door',3,'Chiếc khăn của người thợ bánh',got('scarf')?'Hạ đặt một chiếc chuông xuống bậu. “Tai ta kém rồi. Chiếc kia có một bên bị mài phẳng, để nó đỡ đau cổ.”':'Vằn mất trước ngày bà về chỉ vài hôm. Hạ tưởng nó theo chủ khác. Khăn cũ vẫn còn mùi quen.',[
    got('scarf')?take('worn','Chạm cạnh chuông mẻ','Hồ Hạ · Cạnh chuông phẳng do chính tay bà mài. Bà đã về.'):take('scarf','Đưa khăn cho Vằn','Vằn nhận mùi khăn của Hạ trước khi bà nhận ra tiếng mèo.',4)])
  }
  if(!['sill','ladder','worn','scarf'].every(got))return
  if(step===5)return show('door',4,'Hồ Hạ · Một nửa tiếng chuông','“Đúng đồ của ta. Con cứ hỏi xem ta có muốn giữ chuông ở cửa hay không. Đừng cho ta nhìn lại đêm nó mất.”',[
   gold('homeBell','Xin phép đặt bên cửa nhà',()=>{f.home=true;next()}),btn('innBell','Đề nghị giữ ở hiên quán',()=>{f.home=false;next()})])
  if(step===6)return show('door',5,f.home?'Thảm bên cửa nhà':'Thảm ở hiên quán',f.home?'“Ừ, cứ đặt ở đây.” Vằn ngửi tay bà, tự đi đến tấm thảm rồi cuộn mình lại.':'“Cho ta giữ lại tiếng chuông ngày nó còn nhỏ thôi.” Vằn tự tìm tới bên chuông thứ hai ở hiên quán.',[
   gold('nap','Để Vằn ngủ',()=>finish(f.home?1:2,f.home?'Hạ để cửa nhỏ mở. Vằn đã chọn một đêm ở nhà. Quán trải thảm đón những con mèo khác.':'Vằn ngủ ở hiên quán đến sáng. Khi nó đi, chuông và thảm vẫn ở lại.'))])
 }
 if(id===22){
  if(step===0)return say('Ta mở cổng. Trong thành người ta gọi ta là phản bội. Lính hầu lại bảo ta cứu người. Đừng chép lời nào vội.',[take('key','Nhận chìa','Khương Nghị · Chính ông mở cổng.')])
  if(step===1)return show('desk',0,'Chìa cổng · Nấc mòn','Có một răng mòn sát gốc. Đặt răng mòn lên ổ khóa trong thành.',[take('tooth','Lật sang mặt trong','Chìa mòn một phía · Cổng chỉ mở từ bên trong.')])
  if(step===2)return ask('Ta đồng ý. Xin giữ cả ba phía trong gương. Giờ trên đèn của lính cũng quan trọng như giờ trên tường.')
  if(!f.consent)return
  if(step===3){
   guide('Đối chiếu xe chạy, lúc cờ vào và giờ đèn sáng.')
   const eye=f.eye||0,hour=f.hour||0
   const views=['Tường thành','Khu dân','Lính giữ hầm'],slots=['flag','cart','late']
   const seen=[hour>=65,hour>=22&&hour<=46,hour>=82][eye]
   const text=['Cờ quân ngoài đã vào sau khi cổng mở.','Quyên · Xe của dân qua hầm phụ trước khi cổng mở.','Đinh Quý · Đèn trễ vì tổ phía tây vẫn chưa ra.'][eye]
   const seek=n=>{f.hour=n;next(3)}
   const marks=[28,71,95].map((n,i)=>btn('time'+i,['Trước khi mở','Lúc cờ vào','Đèn muộn'][i],()=>seek(n),'',n===hour))
   const range=`<input type="range" min="0" max="100" value="${hour}" aria-label="Giờ trên bản đồ" id="hour">`
   show('gate',0,views[eye]+' · Khắc '+hour,(seen?text:['Tìm lúc cờ qua cổng.','Lùi về lúc xe đi qua hầm bên.','Đợi ánh đèn xanh ngoài hầm phía tây.'][eye])+resetLine(range,marks),[
    ...views.map((v,i)=>btn('view'+i,(got(slots[i])?'✓ ':'')+v,()=>{f.eye=i;next(3)},i===eye?'selected':'')),
    seen&&!got(slots[eye])?take('observe','Ghi lời chứng',text,3):'',
    slots.every(got)?gold('pact','Xem hiệp ước',()=>next()):''],{hour,eye})
   const slider=document.getElementById('hour')
   slider.oninput=()=>{api.ui.menu.hour=+slider.value;document.querySelector('#modal h2').textContent=views[eye]+' · Khắc '+slider.value;document.querySelector('[data-k=observe]')?.setAttribute('disabled','')}
   slider.onchange=()=>seek(+slider.value)
   return
   function resetLine(range,marks){return '</p>'+row(range,...marks)+'<p hidden>'}
  }
  if(step===4)return show('desk',1,'Dấu dưới chìa khóa','“Mở Tây Môn, đổi lấy lối ra cho dân trước khi giếng cạn.” Bản sao sau đó thiếu hẳn tên lính giữ hầm.',[take('names','Soi dòng bị xóa','Dấu niêm · Tướng biết đội phía tây còn mắc kẹt. Danh sách chép lại đã bỏ tên họ.')])
  if(step===5)return say('Kiếp trước ta cũng là đứa trẻ được đưa qua một cánh cổng. Ta chưa từng biết tên lính gác. Lần này ta biết. Ta vẫn ra lệnh.',[take('witness','Xin ý kiến hai nhân chứng','Quyên chỉ đồng ý nếu giấu tên dân sơ tán. Quý xin tự đọc tên đồng đội.')])
  if(step===6&&['flag','cart','late','names','witness'].every(got))return say('Quyên đồng ý nếu giấu tên các gia đình. Tôi sẽ tự đọc tên anh em ở trang đầu, không đứng cạnh tướng.',[
   gold('public','Lưu đủ ba lời chứng',()=>finish(1,'Tướng nhường trang đầu cho tổ giữ hầm. Bản niêm ở bàn hẹn chép cả lối thoát lẫn những người bị bỏ lại.')),
   btn('private','Dựng bia, giữ hồ sơ riêng',()=>finish(2,'Bia Tây Môn được đặt ở sân đèn. Quý giữ bản dành riêng cho thân nhân. Tên dân sơ tán được giữ kín.'))],'Đinh Quý')
 }
}

