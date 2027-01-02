import {floorGuide} from './atlas.js'
import {gates,rooms,locked,changeRoom,extras,locationFor,doorPath} from './estate.js'
import {btn,gold,row,safe} from './ui.js'
import {points,recipes} from './day.js'
export function direction(api,store,halt,onDoor){
 const {modal,notify,route,end,sound}=api
 const guideMap=floorGuide(api,walkRoom,shortcut)
 const roomMap=()=>{
  const s=api.state
  const link=k=>{
   const r=rooms[k],closed=locked(s,k),seen=s.seen[k]
   return '<div class="way">'+btn('visit'+k,(s.zoneId===k?'◆ ':seen?'✓ ':'')+r.title,()=>walkRoom(k),s.zoneId===k?'selected':'',s.zoneId===k)+
   (closed?'<small>'+closed+'</small>':seen&&k!==s.zoneId&&!s.docket.walking?btn('short'+k,'Đến nhanh',()=>shortcut(k),'compact'):'')+'</div>'
  }
  modal('Sơ đồ quán · '+rooms[s.zoneId].title, row(gold('atlas7','Xem đường nối và khu đặt đồ',()=>guideMap()),btn('dirRecipes','Sổ nấu ăn',()=>api.recipes?.()),btn('dirTasks','Khách & Việc',()=>api.tasks?.()))+[1,2,3,0].map(i=>'<h3>'+['Sân và bến','Tầng một','Tầng hai','Tầng ba'][i]+'</h3><div class="routes">'+Object.keys(rooms).filter(id=>rooms[id].floor===i).map(link).join('')+'</div>').join('')+btn('doneMap','Gấp lại',end))
 }
 function walkRoom(k){
  const s=api.state,path=doorPath(s.zoneId,k)
  if(!path?.length)return end()
  const door=path.at(-1)
  if(locked(s,k)&&k!=='mentor')return notify(locked(s,k))
  route(door,true)
 }
 function shortcut(k){
  const s=api.state
  if(!s.seen[k]||locked(s,k)||s.docket.walking||k===s.zoneId)return
  const back=doorPath(k,s.zoneId)[0],g=gates[back]
  end();halt()
  s.zoneId=k;s.roomId=['pine','plum'].includes(k)?k:null;s.lastDoor=back
  s.pos={x:g.spot[0],z:g.spot[1],a:g.angle,yaw:g.angle-Math.PI}
  s.rev++;store();onDoor();notify(rooms[k].title)
 }
 function pass(k){
  const s=api.state,g=gates[k]
  if(!g||s.zoneId!==g.from)return
  const enter=()=>{
   end();halt()
   if(changeRoom(s,k)){onDoor();sound.tap();store();notify(rooms[g.to].title)}
   else notify(locked(s,g.to))
  }
  if(g.to==='mentor'&&!s.invited){
   sound.tap()
   return modal('Phía sau rèm trúc','<p>Đèn trà vẫn sáng. Từ trong phòng vọng ra tiếng đặt chén.</p>'+row(gold('knock','Gõ cửa',()=>{sound.tap()
    modal('Mạnh Bà','<p>“'+safe(s.name||'Con')+' đấy à? Vào đi. Ngồi cạnh ta một lát.”</p>'+row(gold('invited','Vén rèm',()=>{s.invited=true;enter()}),btn('later','Lần sau vậy',end)))
   }),btn('leave','Lui lại',end)))
  }
  return enter()
 }
 function handle(k){
  const s=api.state
  if(gates[k])return pass(k)
  const title=points[k][2]
  const inventory=()=>recipes.map((r,i)=>'<p>'+r[1]+'　× '+s.bag[i]+'</p>').join('')
  const back=btn('later7','Đứng dậy',end)
  if(['still7','stone7','look7','home7'].includes(k)){
   const key={still7:'Đêm ấy, dưới sông là gương mặt của một người không tên. Bây giờ, con biết ta gọi con là gì rồi.',stone7:'Ba nét sáng hiện rồi tắt. Tên mới trong sổ quán vẫn chưa khớp với một đời nào trên đá.',look7:'Từ đây nhìn lại, con có nhận ra ngọn đèn khi xưa dẫn cả đoàn đi không?',home7:'Lần này mưa rơi xuống. Trong gian nhà ấy vẫn có một người chừa cửa cho con.'}[k]
   const gazing=k==='look7'
   s.returns??={};s.returns[k]=s.day;s.rev++;store();sound.bell()
   return modal(title,'<p>'+safe(s.name)+' · '+key+'</p>'+row(btn('again7','Đọc sổ',()=>api.journal()),back),{cam:k,layout:'clear'})
  }
  if(k==='board7')return modal(title,'<p>Kiểm phần ăn trước khi nhóm lửa.</p>'+inventory()+row(gold('cook7','Tới lò',()=>route('pot')),back))
  if(k==='bin7'){
   const count=s.pantry??[0,0,0,0]
   const move=(i,n)=>{
    const total=count.reduce((a,b)=>a+b,0)
    if(n===1&&(total>=16||!s.bag[i])||n===-1&&!count[i])return
    s.pantry=count;count[i]+=n;s.bag[i]-=n;s.rev++;store();handle(k)
   }
   return modal(title+' · '+count.reduce((a,b)=>a+b,0)+' / 16',recipes.map(([name,r],i)=>row('<span class="grow">'+r+' · Kho '+count[i]+' · Túi '+s.bag[i]+'</span>',btn('stock7'+i,'Cất',()=>move(i,1),'',!s.bag[i]||count.reduce((a,b)=>a+b,0)>=16),btn('take7'+i,'Lấy',()=>move(i,-1),'',!count[i]))).join('')+back)
  }
  if(k==='herb7')return modal(title,'<p>Nguyệt Liên nở khi hạ lửa. Lệ Bỉ Ngạn chỉ dùng để soi điều khách đã cho phép.</p>'+row(btn('manual7','Xem lời giảng',()=>api.law()),gold('stove7','Tới bếp',()=>route('pot')),back))
  if(k==='tea7'){
   let later=s.minutes>=1080,stamp=s.teaDay===s.day
   return modal('Mạnh Bà · '+(later?'Chén trà đêm':'Bên bếp trà'),'<p>'+(stamp?'«Ngày mai lại ngồi uống trà cùng lão thân. Ta muốn nghe thêm chuyện nơi bến nước.»':later?'«Chớ đọc sổ tới sáng. Đôi mắt mỏi có khi nhìn lầm cả một đời người.»':'«Hồi mới đến đây ta cũng nghe tiếng gõ ngoài hiên, cứ ngỡ người nhà tới đón.»')+'</p>'+row(!stamp?gold('sip7','Ngồi nghe bà kể',()=>{s.teaDay=s.day;s.teaTalks=(s.teaTalks||0)+1;s.rev++;store();sound.bell();handle(k)}):'',btn('rules7','Hỏi lại về luật',()=>api.law()),back),{cam:'tea7',layout:'clear'})
  }
  if(k==='mirror7')return modal(title,'<p>'+safe(s.name)+' · Xem áo trong gương.</p>'+row(btn('turn7','Xoay người',()=>{s.pos.a+=Math.PI*.5;store()}),gold('suit7','Đến tủ áo',()=>route('closet')),back),{cam:'mirror7',layout:'clear'})
  if(k==='linen7')return modal(title,'<p>'+s.rooms.filter(r=>r.open).map(r=>rooms[r.zone].title+(r.tenant?' · Có khách':' · Còn trống')).join('</p><p>')+'</p>'+row(gold('desk7','Về quầy',()=>route('desk')),back))
  if(k==='pavilion7'||k==='box7')return modal(title,'<p>Ngọc bội vẫn ở đây. Mở sổ để đối chiếu những điều đã ghi nhận.</p>'+row(gold('see7','Xem sổ',()=>api.journal()),back))
  if(k==='quiet7')return modal(title,'<p>Qua cánh cửa này, chỉ mình con đọc được sổ.</p>'+row(gold('read7','Mở Sổ Duyên',()=>api.ties.page()),back))
 }
 return {roomMap,handle,walkRoom,guideMap}
}
