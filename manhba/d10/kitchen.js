import {T,V,mesh,group,ball,lit,flat,lathe,line,sin,cos,TAU,PI,smooth,batch,clamp,mix} from './form.js'
import {glow} from './land.js'
const darkBronze=lit(0x3a2b25,{specular:0xa67a4e,shininess:48}),patina=lit(0x254848,{specular:0x7eb8ab,shininess:42}),edge=lit(0xd3934e,{specular:0x9c7444,shininess:36})
const char=lit(0x2b2025),ember=flat(0xff7d34,{transparent:true,opacity:.68}),lotus=lit(0xffdfa1),hole=lit(0xcb723e),leaf=lit(0x7d994a),flower=lit(0xef9654)
const ring=(g,m,h,r,b)=>{const f=mesh(g,new T.TorusGeometry(r,b,8,52),m,0,h,0);f.rotation.x=PI/2;return f}
function bronzePot(g){
 // Charcoal brazier ring & warm ember core beneath the tripod cauldron
 lathe(g,char,[[0,.176],[.018,.182],[.052,.146],[.075,.134]],36,12)
 mesh(g,new T.CircleGeometry(.125,28),ember,0,.022,0).rotation.x=-PI/2
 glow(g,0,.042,0,.52,0xff7a30,.52)
 // Three sculpted cổ trang tripod cauldron legs (đỉnh túc)
 for(let i=0;i<3;i++){
  const a=i*TAU/3+PI/6,sx=sin(a),cz=cos(a)
  line(g,darkBronze,[[.162*sx,.015,.162*cz],[.198*sx,.065,.198*cz],[.195*sx,.128,.195*cz]],.021,12,8)
  ball(g,edge,.162*sx,.016,.162*cz,.026,.016,.026)
  ball(g,edge,.195*sx,.096,.195*cz,.024,.014,.024)
 }
 // Sculpted dark-bronze cauldron belly with patina sheen & flanged rim
 lathe(g,darkBronze,[[.068,.116],[.106,.192],[.174,.242],[.226,.234],[.252,.212],[.272,.232]],48,18)
 lathe(g,patina,[[.118,.199],[.172,.243],[.215,.238]],48,6)
 for(const [h,r,b] of [[.018,.168,.009],[.088,.168,.007],[.148,.235,.007],[.218,.236,.007],[.25,.214,.008],[.272,.231,.009]])ring(g,edge,h,r,b)
 // Vertical relief flanges & boss studs around cauldron waist
 for(let i=0;i<8;i++){
  const a=i*TAU/8
  const rib=mesh(g,new T.BoxGeometry(.014,.082,.024),edge,.236*cos(a),.184,.236*sin(a))
  rib.rotation.y=-a
 }
 for(let side of [-1,1]){
  line(g,edge,[[.212*side,.244,0],[.304*side,.296,0],[.315*side,.204,0],[.232*side,.165,0]],.018,22,10)
  ball(g,darkBronze,.295*side,.288,0,.021)
 }
 for(let i=0;i<24;i++){
  const a=i*PI/12
  const pearl=ball(g,edge,.239*cos(a),.202,.239*sin(a),.009,.022,.009)
  pearl.rotation.x=cos(a)*.55;pearl.rotation.z=sin(a)*.55
 }
 batch(g)
}
function slice(p,x,z){
 const g=group(p,x,0,z)
 ball(g,lotus,0,0,0,.046,.012,.047)
 for(let j=0;j<7;j++){
  const a=j*TAU/7
  ball(g,hole,sin(a)*.027,.008,cos(a)*.027,.006,.003,.008)
 }
 batch(g);return g
}

const elixirMeta=[
 {effect:'An thần định phách, dẫn lối vong hồn hồi tâm trước khi bước tiếp.',areas:'Bếp canh · Sân sau · Dược Viên',go:'pot',alt:'wild'},
 {effect:'Ôn ấm hồn khí, xua tan hàn sương bến Vong Xuyên.',areas:'Kho nguyên liệu · Dược phòng',go:'bin7',alt:'herb7'},
 {effect:'Thanh tâm minh mục, soi tỏ những mảnh ký ức mờ sương.',areas:'Dược Các · Chợ Linh Giới',go:'market',alt:'jobs'},
 {effect:'Dẫn mộng an hồn, khơi mở khi mối duyên ghế thứ năm đã khép.',areas:'Rừng Linh Hồn · Phòng tiếp riêng',go:'forest',alt:'quiet7'}
]
const ritualMeta=[
 {name:'Canh Hồi Ảnh',cue:'Nước sương · Hạ lửa · Lệ Bỉ Ngạn · Đảo ngược chiều kim đồng hồ'},
 {name:'Canh Lãng Quên',cue:'Nước lắng · Nguyệt Liên · Tinh Tử · Lửa nhỏ · Khuấy thuận chiều'}
]

export {bronzePot,slice,elixirMeta,ritualMeta}
