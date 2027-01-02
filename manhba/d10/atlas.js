import {gates,rooms,locked,doorPath} from './estate.js'
import {zones,workAt,items} from './property.js'
import {btn,row,safe} from './ui.js'
// Diagram coordinates only. The edges, visibility, labels and walks come from estate.js.
const charts=[
 {wood:[1,0,'Xưởng mộc'],herbs:[2,0,'Dược Các'],jade:[3,0,'Pháp khí'],forest:[0,2,'Rừng'],market:[2,1,'Chợ'],garden:[2,2,'Dược Viên'],hall:[2,3,'Về sảnh'],front:[2,4,'Sân trước'],quay:[2,5,'Bến'],gate:[3,5,'Vô Thường'],pavilion:[1,5,'Đình'],bridge:[1,4,'Luân hồi'],brook:[2,6,'Soi bóng'],stone:[1,6,'Tam Sinh'],span:[0,6,'Nại Hà'],terrace:[0,5,'Vọng Hương']},
 {pantry:[0,0,'Kho'],garden:[1,0,'Sân sau'],parlour:[2,0,'Tiếp riêng'],kitchen:[0,1,'Bếp'],dining:[1,1,'Nhà ăn'],hall:[2,1,'Sảnh'],stair:[3,1,'Lên T2'],lab:[0,2,'Dược phòng'],front:[2,2,'Sân trước']},
 {plum:[1,0,'Phòng Mai'],pine:[2,0,'Phòng Tùng'],rise:[0,1,'Lên T3'],lobby:[1.5,1,'Hành lang'],stair:[3,1,'Thang đông'],hall:[3,2,'Xuống T1']},
 {sealed:[1.5,0,'Phong ấn'],library:[1.5,1,'Kho sổ'],loft:[1.5,2,'Hành lang'],mentor:[3,2,'Mạnh Bà'],office:[0,2,'Trợ lý'],rise:[1.5,3,'Xuống T2']}
]
const names=['Bến & sân','Tầng một','Tầng hai','Tầng ba']
export function floorGuide(api,walkRoom,shortcut){
 const {modal,end}=api
 function page(level=rooms[api.state.zoneId].floor,choice=api.state.zoneId){
  const s=api.state,layout=charts[level],height=Math.max(...Object.values(layout).map(x=>x[1]))+1
  const path=doorPath(s.zoneId,choice)||[]
  const forward=path.map(k=>gates[k].to),closed=locked(s,choice)
  const zone=zones[choice],a=rooms[choice],order=zone&&workAt(s,choice),staying=s.rooms.find(room=>room.zone===choice)?.tenant
  const steps=[s.zoneId,...forward]
  const tabs=row(...names.map((text,i)=>btn('viewLevel'+i,text,()=>page(i,charts[i][s.zoneId]?s.zoneId:['quay','hall','lobby','loft'][i]),i===level?'selected':'')))
  const links=Object.values(gates).filter(g=>g.from<g.to&&layout[g.from]&&layout[g.to]).map(g=>{
   const [x,y]=layout[g.from],[u,v]=layout[g.to]
   const active=steps.some((k,i)=>k===g.to&&steps[i+1]===g.from||k===g.from&&steps[i+1]===g.to)
   return '<path d="M '+(x+.5)*100+' '+(y+.5)*64+' L '+(u+.5)*100+' '+(v+.5)*64+'" stroke="'+(active?'#ffe8b2':'#987550')+'" stroke-width="'+(active?4:2)+'"/>'
  }).join('')
  const diagram='<div class="innchart" style="height:'+(height*4.6)+'em"><svg viewBox="0 0 400 '+height*64+'" preserveAspectRatio="none" aria-hidden="true">'+links+'</svg>'+
  Object.entries(layout).map(([k,[x,y,title]])=>{
    const lock=locked(s,k),mark=k===s.zoneId?'◆ ':lock?'× ':s.seen[k]?'✓ ':''
    return '<div style="left:'+(x*25)+'%;top:'+(y*4.6)+'em">'+btn('site'+k,mark+title+(zones[k]?'<i>✦</i>':''),()=>page(level,k),choice===k?'selected':lock?'shut':s.seen[k]?'known':'')+'</div>'
   }).join('')+'</div>'
  const status=closed|| (order?'Thợ đang lắp':staying?'Khách ở · '+safe(staying.name):choice===s.zoneId?'Đang ở đây':s.seen[choice]?'Đã đi qua':'Chưa đến')
  const info='<div class="routeinfo"><b>'+a.title+'</b>　'+a.width+' × '+(choice==='span'?66:a.depth)+' m · '+a.doors.length+' cửa · '+status+
    (zone?'<small>✦ Vùng đặt đồ '+zone[3]+' × '+zone[4]+' m · '+items(s,choice).length+' món</small>':'')+
    (path.length?'<small>'+steps.map(k=>rooms[k].title).join(' → ')+'</small>':'')+
    row(path.length?btn('follow7',closed&&choice==='mentor'?'Tới gõ cửa':'Đi bộ',()=>walkRoom(choice),'primary',!!closed&&choice!=='mentor'):'',
      s.seen[choice]&&choice!==s.zoneId&&!closed&&!s.docket.walking?btn('fast7','Đến nhanh',()=>shortcut(choice)):'',
      s.lesson===13&&zone&&!closed?btn('arrange7','Xem khu đặt đồ',()=>api.design.start(null,choice)):'',btn('fold7','Gấp lại',end))+'</div>'
  modal('Đường trong quán',tabs+'<div class="folio7">'+diagram+'<div>'+info+'<small>◆ Vị trí　✓ Đã đến　× Hạn chế　✦ Đặt đồ</small></div></div>',{layout:'board directions7'})
 }
 return page
}
