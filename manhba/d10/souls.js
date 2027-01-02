import {hearing,ordered,wantsNight} from './hearings.js'
import {personalFile} from './accounts.js'
// Residence is independent of the table ticket, the shared till and the story outcome.
export const nights=(s,g)=>s.day-g.arrived+1
export const freshDocket=()=>({
 guests:{
  loom:{name:'Bà Dệt',arrived:-5,file:'loom',seen:[],home:'Hiên trúc'},
  tax:{name:'Đào Cẩn',arrived:-5,file:'tax',seen:[],home:'Hiên phía đông'},
  letter:{name:'An Thạch',arrived:-5,file:'letter',seen:[],home:'Hiên phía tây'}
 },active:'',task:'',intro:false,tag:false,elapsed:0,archive:[]
})
export const files={
 loom:{line:'Hễ nghe tiếng mưa rơi, lão thân lại nhớ nhịp thoi đưa. Xin nán lại lắng nghe thêm một khắc rồi sẽ lên đường.',decision:'pass',title:'Người giữ khung cửi',
 facts:[
 ['Cuộn lụa · Lời kể','Đêm lũ lớn, bà cắt dọc tấm lụa đã nhận tiền cọc, khiến cô dâu bị mất áo cưới.'],
 ['Dây cứu người · Nhân chứng','Dải dây bện từ lụa mang đúng đường chỉ xanh của bà đã kéo ba người thoát khỏi dòng nước xiết.'],
 ['Sổ trả cọc · Đối chiếu','Dấu tay cô dâu và sổ thợ xác nhận bà đã hoàn trả đủ tiền cọc và dệt đền áo cưới mới miễn phí.']],
 deduce:{q:'Việc cứu ba người có tự xóa bỏ tổn hại mất áo cưới hay không?',ok:1,opts:[
  ['Việc thiện tự động xóa sạch mọi tổn thất đã gây ra.','Không đúng. Phước không thể lấy phép trừ để xóa Nghiệp.'],
  ['Không, nhưng bà đã tự hoàn tiền cọc và dệt đền áo mới trọn vẹn.',''],
  ['Tiền âm phủ trong quán đủ để bù cho tấm áo cưới ấy.','Không đúng. Tiền bạc và Công Đức của trợ lý không đổi được phán quyết.']
 ]},
 reason:'Gặp tai biến bất ngờ, bà cắt lụa cứu người và đã tự mình đền bù trọn vẹn cho chủ áo. Nay ký Phiếu Qua Cầu; chính bà tự định giờ buông ký ức.'},
 tax:{title:'Biên lai kho lương',decision:'penalty',facts:[
 ['Khóa kho · Lời khai','Cẩn thừa nhận đã giữ chìa khóa kho, chặn dân đói nhận thóc để đem bán lại kiếm lời.'],
 ['Túi thuốc · Nhân chứng','Thầy thuốc xác nhận ông từng bỏ tiền cứu giúp một đứa trẻ qua cơn bạo bệnh.'],
 ['Hai biên lai · Kho Sổ','Hai bản đối chiếu cùng dấu tay và lời người mua chứng thực ông cố ý ém thóc, đến nay chưa hề hoàn trả.']],
 deduce:{q:'Khoản tiền thuốc cứu trẻ có xóa được tội ém lương cứu đói chăng?',ok:0,opts:[
  ['Không. Hai việc tách bạch; tội cố ý ém thóc chưa đền bù vẫn phải nhận phạt.',''],
  ['Có. Cứu được một đứa trẻ thì phần thóc bị ém tự khắc được xóa bỏ.','Sai luật âm giới. Phước và Nghiệp không bù trừ cho nhau.'],
  ['Hồ sơ chưa rõ, cần hoãn vô thời hạn để chờ lời khai thêm.','Chứng cứ đã đủ hai biên lai cùng dấu tay xác nhận.']
 ]},
 reason:'Cố ý chiếm đoạt lương thực cứu đói khiến ba hộ mất phần. Việc bỏ tiền mua thuốc vẫn được ghi nhận riêng. Chuyển xuống địa ngục nhận phạt và hoàn trả, giữ nguyên ký ức.'},
 letter:{title:'Phong thư rách dấu',decision:'wait',facts:[
 ['Thư trễ · Lời kể','Có lời tố rằng An Thạch cố tình vứt bỏ thư báo lũ để mặc xóm dưới.'],
 ['Lời chủ đò · Nhân chứng','Chủ đò làm chứng đêm ấy Thạch đã liều mình kéo một người ngã khỏi mạn thuyền.'],
 ['Dấu vỡ · Chưa xác nhận','Trên phong thư chưa ghi giờ trạm tiếp nhận; buộc phải tìm liên lưu còn lại từ trạm.']],
 deduce:{q:'Vì sao chưa thể định tội hay cho qua cầu ngay lúc này?',ok:2,opts:[
  ['Vì lời chủ đò đã đủ chứng minh Thạch vô tội hoàn toàn.','Việc cứu người được ghi nhận, song giờ nhận thư vẫn chưa có đối chiếu.'],
  ['Vì lời tố cáo ban đầu đủ để chuyển phạt ngay lập tức.','Chưa có vật chứng xác thực giờ giao thư; không được kết tội suy đoán.'],
  ['Vì thiếu liên đối chiếu giờ nhận thư của trạm; phải chờ Thư hẹn xác minh.','']
 ]},
 reason:'Chưa xác định được giờ giao thư. Nhờ người giữ trạm gửi liên thứ hai qua Thư hẹn để đối chiếu; trong lúc chờ, Thạch tạm nghỉ nơi hiên quán.'},
 guest:{title:'Dọc đường về',decision:'wait',facts:[
 ['Thẻ đến · Lời kể','Vong hồn tới bến sau khi lìa trần; người dẫn đường đã ghi lại đúng khắc đến.'],
 ['Sổ hiên · Nhân chứng','Người giữ hiên xác nhận vị khách này từng nhường chỗ trú mưa cho người đến sau.'],
 ['Tờ giao nhận · Chưa rõ','Trong sổ có một đơn khiếu nại trùng họ tên; cần đối chiếu dấu tay trước khi quy trách nhiệm.']],
 deduce:{q:'Bước xử lý đúng phép khi gặp khiếu nại trùng họ tên là gì?',ok:1,opts:[
  ['Lập tức ghép tội theo họ tên trùng khớp để kịp giờ xét.','Trùng họ tên không phải chứng cứ; tuyệt đối không quy tội vội.'],
  ['Giữ khách nghỉ nơi hiên, xin bản sao dấu tay từ Kho Sổ qua Thư hẹn.',''],
  ['Dùng quyền trợ lý xóa bỏ dòng khiếu nại để khách qua cầu.','Trợ lý không có quyền tự xóa hồ sơ hay ký phán quyết.']
 ]},
 reason:'Thiếu bản đối chiếu dấu tay. Xin trích sao từ Kho Sổ qua Thư hẹn; trong lúc chờ làm rõ, khách vẫn có chỗ nghỉ miễn phí.'}
}
export const current=s=>s.docket.guests[s.docket.active]
export const tasks={tag:['desk','Treo thẻ ngày đầu'],read:['review','Lật ba vật chứng'],consent:['rest','Hỏi ý khách'],brew:['pot','Nấu Canh Lãng Quên'],bowl:['rest','Trao bát cho khách'],depart:['bridge','Cùng khách ra cầu'],transfer:['gate','Gặp Vô Thường'],key:['desk','Nhận chìa khóa quán']}
export function occupied(s,g){
 return g.profile!=null&&(s.visitors.concat(s.queue).some(v=>v.guest===g.profile)||s.rooms?.some(r=>r.tenant?.person===g.profile))||g.story!=null&&!s.story[g.story]?.end
}
export const sealed=g=>['reborn','sent'].includes(g?.status)
export const verdict={pass:'Phiếu Qua Cầu',penalty:'Giấy chuyển phạt',wait:'Đợi xác minh',reborn:'Đã qua cầu đầu thai',sent:'Đã chuyển nhận phạt'}
export function admit(s,id,name,home='Hiên miễn phí'){
 return s.docket.guests[id]??={name,home,arrived:s.day,file:'guest',seen:[]}
}
export function duty(s,k,v){
 const d=s.docket,g=current(s),task=d.task
 if(k==='hang'&&task==='tag'&&!d.tag){
  d.tag=true;admit(s,'tray','Hứa Túc');d.active='loom';d.task='read'
 }else if(k==='select'&&s.assistant&&s.lesson>=3&&!d.intro&&!['brew','bowl','depart','transfer'].includes(task)){
  const r=d.guests[v]
  if(task||!r||wantsNight(s,r)||occupied(s,r)||nights(s,r)<7||sealed(r)||r.status==='wait'||s.carry||s.pot)return false
  if(!r.record&&!r.seen.length&&!r.status&&!r.documented){
   const account=personalFile(s,v)
   if(account)r.record=account
  }
  if(!r.record&&r.story!=null){
   r.record=hearing(r.story,s.story[r.story])
   if(!r.record)return false
  }
  d.active=v;d.task=r.status==='pass'?'consent':r.status==='penalty'?'transfer':'read'
 }else if(k==='setAside'&&task==='read'&&!d.intro&&!g.status){
  d.active='';d.task=''
 }else if(k==='trace'&&task==='read'&&g.record?.keys&&g.seen.length<3&&ordered(g)&&v===g.record.keys[g.seen.length]&&!g.status){
  g.seen.push(v)
 }else if(k==='mark'&&task==='read'&&!g.record?.keys&&v===g.seen.length&&v<3){g.seen.push(v)}
 else if(k==='deduce'&&task==='read'&&g.seen.length===3&&ordered(g)&&!g.status){g.deduced=true}
 else if(k==='sign'&&task==='read'&&g.seen.length===3&&ordered(g)&&nights(s,g)>=7&&!g.status){
  const f=g.record||files[g.file]
  g.status=g.documented?(f.after||'pass'):f.decision
  g.signed=s.day;g.reason=g.documented?(f.judgment||g.correction):f.reason
  g.stamp=d.active+'-'+s.day+'-'+g.status
  d.task=g.status==='pass'?'consent':g.status==='penalty'?'transfer':''
  if(!d.task){g.waitDay=s.day;g.home='Hiên đợi miễn phí';d.active=''}
 }else if(k==='document'&&d.guests[v]?.status==='wait'&&!d.guests[v].documented&&!occupied(s,d.guests[v])){
  let r=d.guests[v]
  r.documented=true;r.status=null;r.correction=r.record?.reply?r.record.reply:r.story?'Kho Sổ xác nhận ngày đến và vật chứng của '+r.name+' khớp bản lưu. Phán Quan xem cả hai bản, không còn khiếu nại chờ xử. Đủ điều kiện qua cầu.':r.file==='letter'?'Liên trạm ghi thư được giao sau lúc đê vỡ. Thạch không thể chuyển sớm hơn. Ta ký Phiếu Qua Cầu.':'Dấu tay thuộc về người khác. Lời khiếu nại đã tách riêng, hồ sơ còn lại đủ điều kiện qua cầu.'
  r.priorStamp=r.stamp;r.prior=r.reason;r.reason=null
 }else if(k==='rest'&&task==='consent'){
  g.deferred=true
  if(!d.intro){d.active='';d.task=''}
 }else if(k==='allow'&&task==='consent'&&g.status==='pass'&&!wantsNight(s,g)&&!s.pot&&!s.carry){
  g.consent=true;g.mixture={stage:0,fire:0};d.task='brew'
 }else if(k==='cook'&&task==='brew'&&g.consent&&g.status==='pass'){
  let m=g.mixture
  if(v==='low'||v==='hot')m.fire=v==='low'?1:2
  else if(m.fire===2||['water','petal','star','round','round','ladle'][m.stage]!==v||m.stage>0&&m.fire!==1)return false
  else if(++m.stage===6){g.cooked=true;d.task='bowl'}
 }else if(k==='drink'&&task==='bowl'&&g.cooked&&g.consent&&g.status==='pass'&&!g.drank){
  g.drank=true;d.task='depart'
 }else if(k==='walk'&&((task==='depart'&&g.drank&&g.status==='pass')||(task==='transfer'&&!g.drank&&g.status==='penalty'))&&!d.walking){
  d.walking=true;d.elapsed=0
 }else if(k==='cross'&&d.walking&&d.elapsed>=7.5&&!sealed(g)&&((task==='depart'&&g.status==='pass'&&g.drank&&g.cooked&&g.consent)||(task==='transfer'&&g.status==='penalty'&&!g.drank))){
  g.status=task==='depart'?'reborn':'sent';g.finished=s.day;g.home='';d.archive.push(d.active)
  d.active='';d.walking=false;d.elapsed=0;d.task=d.intro?'key':''
 }else if(k==='keys'&&task==='key'&&d.intro){
  d.intro=false;d.task='';d.keys=true
 }else return false
 return true
}
