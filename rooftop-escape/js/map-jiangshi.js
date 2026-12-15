import { registerCampaignBuilder } from './campaigns.js';

// Keep the evidence index stable across languages, save files and peers.
const copy = {
  names0: 'Market|集市|Chợ|Pasar',
  names1: 'Corpse Inn|赶尸客栈|Quán dẫn thi|Penginapan Mayat',
  names2: 'Paper Workshop|纸扎铺|Xưởng giấy|Bengkel Kertas',
  names3: 'Clan Hall|沈氏祠堂|Từ đường|Balai Leluhur',
  names4: 'Ghost Opera|鬼戏台|Hí đài ma|Opera Hantu',
  names5: 'Dragon-King Pier|龙王渡口|Bến Long Vương|Dermaga Naga',
  names6: 'Ancestral Crypt|祖墓|Mộ tổ|Makam Leluhur',
  acts0: 'The Ferry Refuses to Depart|渡口无归|Đò không rời bến|Perahu Tak Berangkat',
  acts1: 'Five Households, Five Lies|五行锁魂|Năm nhà, năm lời dối|Lima Keluarga, Lima Dusta',
  acts2: 'The Century-Old Red Sedan|百年红轿|Kiệu đỏ trăm năm|Tandu Merah Seabad',
  acts3: 'Paper Sedan Crossing|纸轿渡|Kiệu giấy qua sông|Tandu Menyeberang',
  proof1: 'The bell register lists six travelers. Only five bodies returned.|铃册记六人，只回五尸。|Sổ ghi sáu người, chỉ năm thi thể về.|Enam penumpang, hanya lima jasad kembali.',
  proof2: 'Inside the sedan, Yuniang wrote “I choose the ferryman.”|轿内写着“我选船夫”。|Trong kiệu ghi “Ta chọn người lái đò”.|Di tandu tertulis “Kupilih tukang perahu”.',
  proof3: 'The clan erased Shen Yuniang’s name after she drowned rescuing villagers.|沈玉娘救人溺亡，族长刮去了她的名字。|Ngọc Nương chết đuối khi cứu dân làng. Tộc trưởng xóa tên nàng.|Shen Yuniang tewas menolong warga. Klan menghapus namanya.',
  proof4: 'The groom was dead before the wedding.|新郎婚前已死。|Chú rể đã chết trước lễ cưới.|Pengantin pria mati sebelum menikah.',
  proof5: 'A stone tied to her veil bears Luo Sheng’s seal.|面纱坠石刻着罗生印。|Đá buộc khăn có dấu La Sinh.|Batu di kerudung bercap Luo Sheng.',
  endNames0: '落叶归根 · Return Home|落叶归根|Lá rụng về cội|Pulang',
  endNames1: '替嫁 · The Substitute|替嫁|Thế thân|Pengganti',
  endNames2: '无名渡 · Nameless Crossing|无名渡|Bến vô danh|Penyeberangan Tanpa Nama',
  duty:'You escort the dead home. Here, every house is dressed for the same wedding.|你送亡者归乡，家家却为同一场婚礼挂起红灯。|Bạn đưa người chết về quê. Cả làng treo đèn cho cùng một đám cưới.|Kau mengantar arwah pulang. Setiap rumah berhias untuk pesta nikah yang sama.',
  absent:'The ferryman’s daughter saved them from the flood. Why is her seat empty?|船夫之女救了一村人。她的座位为何空着？|Con gái lái đò cứu cả làng khỏi lũ. Sao chỗ nàng lại trống?|Putri pendayung menyelamatkan desa dari banjir. Mengapa kursinya kosong?',
  controls:'[WASD] Move · [Shift] Run · [E] Interact · [Q] Revive · [Y] Give|[WASD] 移动 · [Shift] 跑 · [E] 互动 · [Q] 救人 · [Y] 赠送|[WASD] Đi · [Shift] Chạy · [E] Tương tác · [Q] Cứu · [Y] Tặng|[WASD] Jalan · [Shift] Lari · [E] Interaksi · [Q] Tolong · [Y] Beri',
  arrival:'Luo Sheng waits beside the covered bridge.|罗生在风雨桥边等你。|La Sinh chờ bên cầu mái.|Luo Sheng menunggu di jembatan beratap.',
  intro:'One person still hasn’t returned.|还有一位没回来。|Còn một người chưa về.|Masih ada satu orang yang belum pulang.',
  bowl:'Sixth bowl|第六只碗|Bát thứ sáu|Mangkuk keenam',
  quiet:'[F] Lantern off · Hold [Space] still as they pass|[F] 熄灯 · 尸队经过时静立按住 [Space] 屏息|[F] Tắt đèn · Đứng yên giữ [Space] khi đoàn đi qua|[F] Padamkan lampu · Diam dan tahan [Space] saat arak-arakan lewat',
  roam:'Break the seals in any order|任选一地破印|Phá ấn theo thứ tự tùy ý|Pecahkan segel dalam urutan bebas',
  ledger:'Evidence ledger|证据簿|Sổ chứng cứ|Buku bukti',
  village:'Xiangxi|湘西|Tương Tây|Xiangxi',
  compass:'[R] Luopan · [Q/E] Align gold with red, stand still|[R] 罗盘 · [Q/E] 金针对准红针，站稳|[R] La bàn · [Q/E] Căn kim vàng với kim đỏ, đứng yên|[R] Luopan · [Q/E] Sejajarkan jarum emas dan merah, diam',
  inn:'Hold [Space] · [B] on each ● · 80 BPM|按住 [Space] · 每逢 ● 按 [B] · 80 BPM|Giữ [Space] · [B] vào mỗi ● · 80 BPM|Tahan [Space] · [B] tiap ● · 80 BPM',
  miss:'They heard you. Start again.|他们听见了，再来。|Chúng nghe thấy rồi. Thử lại.|Mereka mendengarmu. Ulangi.',
  opera:'[Q/E] Slide the light · Bride beside boatman|[Q/E] 移灯 · 新娘靠船夫|[Q/E] Dời đèn · Cô dâu bên lái đò|[Q/E] Geser lampu · Pengantin di sisi pendayung',
  verse:'Order the verses · [B] Drum ×3|依次选唱词 · [B] 击鼓三次|Xếp lời hát · [B] Đánh trống ×3|Susun bait · [B] Tabuh drum ×3',
  v0:'Red veil turns|红盖转|Khăn đỏ xoay|Kerudung berputar',
  v1:'Oar takes home|一桨归|Mái chèo đưa về|Dayung membawa pulang',
  v2:'Groom cold|郎身冷|Chú rể lạnh|Mempelai pria membeku',
  rotate:'[E] Turn bamboo screen|[E] 转动竹屏|[E] Xoay bình phong|[E] Putar sekat bambu',
  paper:'Turn both screens. Let them walk in darkness, light them on the rings.|转两扇屏，熄灯引路，入圈点灯。|Xoay hai bình phong. Tắt đèn cho chúng đi, rọi khi vào vòng.|Putar kedua sekat. Biarkan mereka berjalan dalam gelap, sorot saat di lingkaran.',
  ramp:'Take the east ramp to the crypt|沿东坡下祖墓|Xuống dốc phía đông đến mộ tổ|Turuni lereng timur ke makam',
  cycle:'Which phase controls Earth?|何者克土？|Hành nào khắc Thổ?|Unsur apa mengendalikan Tanah?',
  trace:'Trace each red stroke with the arrow keys|按方向键描红|Dùng phím mũi tên tô từng nét đỏ|Ikuti goresan merah dengan tombol panah',
  scatter:'[E] Scatter rice between the two stones|[E] 在两石间撒糯米|[E] Rắc gạo nếp giữa hai đá|[E] Tabur ketan di antara dua batu',
  provoke:'[B] Call the dead from behind the rice line|退至米线后按 [B] 唤尸|Lùi sau vạch gạo rồi nhấn [B] gọi xác|Di belakang garis beras tekan [B] untuk memanggil mayat',
  luo:'[E] Luo Sheng|[E] 罗生|[E] La Sinh|[E] Luo Sheng',
  lie:'They paid me to change her destination. She wanted to go home.|他们给我钱改了路。她只想回家。|Họ trả tiền để tôi đổi đường. Nàng chỉ muốn về nhà.|Mereka membayarku untuk mengubah tujuannya. Ia hanya ingin pulang.',
  judge:'Meet Luo Sheng at Dragon-King Pier|龙王渡口见罗生|Gặp La Sinh ở bến Long Vương|Temui Luo Sheng di Dermaga Naga',
  vote:'Choose together · Majority decides · Revote on a tie|共同投票 · 过半决定 · 平票重选|Bỏ phiếu · Quá nửa thắng · Hòa thì chọn lại|Pilih bersama · Mayoritas menang · Seri pilih ulang',
  choice0:'Restore her name · Hear Luo Sheng confess|还玉娘真名，听罗生认罪|Trả tên nàng, nghe La Sinh thú tội|Pulihkan nama Yuniang, dengar pengakuan Luo Sheng',
  choice1:'Transfer the contract to Luo Sheng|罗生替嫁|Chuyển hôn ước sang La Sinh|Alihkan janji nikah ke Luo Sheng',
  choice2:'Burn the ledger|焚毁族谱|Đốt gia phả|Bakar silsilah',
  escort:'Escort the sedan from the covered bridge to the pier|从风雨桥护送花轿至渡口|Hộ tống kiệu từ cầu mái đến bến|Kawal tandu dari jembatan beratap ke dermaga',
  board:'[E] Board the ferry together|[E] 全员登上乌篷船|[E] Cùng lên đò|[E] Naik perahu bersama',
  result0:'Luo Sheng confesses. Shen Yuniang returns home under her own name.|罗生认罪，沈玉娘以本名归乡。|La Sinh thú tội. Thẩm Ngọc Nương về quê với tên thật.|Luo Sheng mengaku. Shen Yuniang pulang dengan nama aslinya.',
  result1:'Luo Sheng takes her place. The village awaits another wedding.|罗生替嫁。村里又在等下一场婚礼。|La Sinh thế thân. Làng chờ đám cưới kế tiếp.|Luo Sheng menggantikannya. Desa menunggu pernikahan berikutnya.',
  result2:'The ledger burns. At dawn nobody remembers her name.|族谱成灰，天亮无人记得她的姓名。|Gia phả cháy. Bình minh không ai nhớ tên nàng.|Silsilah terbakar. Saat fajar tak seorang pun ingat namanya.',
  kit:'Bamboo lantern · [B] Bell · [R] Luopan · [4] Rice|竹灯 · [B] 摄魂铃 · [R] 罗盘 · [4] 糯米|Đèn tre · [B] Chuông · [R] La bàn · [4] Gạo nếp|Lentera bambu · [B] Lonceng · [R] Luopan · [4] Ketan',
  dao:'Dao|刀|Đao|Dao',crossbow:'Zhuge crossbow|诸葛连弩|Nỏ Gia Cát|Busur Zhuge',huochong:'Huochong|火铳|Hỏa đồng|Huochong',
  cracker:'Firecracker|爆竹|Pháo|Petasan',salve:'Ginseng salve|参膏|Cao sâm|Salep ginseng',
  powder:'Powder|火药|Thuốc súng|Mesiu',bolts:'Bolts|弩箭|Tên|Anak panah',oil:'Oil|灯油|Dầu|Minyak',
};
export const reels={js_intro:{base:'assets/v2/jiangshi_pack/cinema/js_intro',frames:264,
  captions:[{start:0,end:101,key:'ming_duty'},{start:101,end:205,key:'ming_absent'},
    {start:205,end:264,key:'ming_intro'}]}};
export const chapters=[];
export function installMingText(i18n){
  ['en','zh','vi','id'].forEach((lang,i)=>{
    const dict=i18n[lang]??={};
    for(const [k,row] of Object.entries(copy))dict['ming_'+k]=row.split('|')[i];
    dict.film_js_intro=['Ghost Wedding at Paper Sedan Ferry','湘西夜渡 · 纸轿冥婚','Đêm Minh Hôn Bến Kiệu Giấy','Pernikahan Arwah di Dermaga Tandu Kertas'][i];
  });
}

const pi=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const point=(x,z)=>({x,z}), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const districts=[point(0,0),point(-39,-20),point(39,-18),point(0,-38),point(-28,40),point(48,22),point(11,-49)];
const elements=['','金','木','土','火','水'], shrines=[point(44,13),point(54,13)];
const pattern=[1,1,0,1,0,0], strokes=['Right','Down','Left','Down'];
const gear={lantern:'lantern_bamboo_fp',dao:'dao_sword_fp',crossbow:'zhuge_crossbow_fp',huochong:'huochong_cannon_fp',
  salve:'ginseng_salve_fp',cracker:'firecracker_ward_fp',rice:'rice_pouch_fp',bell:'corpse_bell_fp',luopan:'luopan_compass_fp'};
const rings=[-2,-1,1,2].map(x=>point(39+x*1.35,-18));
const screens=[point(35,-15),point(43,-15)];

registerCampaignBuilder('jiangshi',function build(api){
  const {THREE:T,world,terrain:t,registry,scene,V2,player:p,INV:inv,KEY,G,net,camera,$,play,showSub}=api;
  const {SupportType:S,PlacementAnchor,buildSupportedStructure,attachHangingLantern,groundMultiPoint}=api.villageGrounding;
  const level=world.levels[0], host=()=>!G.mp||G.host, me=()=>G.myId||'H';
  const text=k=>api.translate('ming_'+(k==='end'?'endNames'+state.endingChoice:k));
  const y=(x,z)=>t.sample(x,z).y, vec=(...a)=>new T.Vector3(...a);
  const state={version:2,revision:0,act:1,seals:0,proofs:[],quiet:0,clock:0,shot:0,loot:{},checkpoint:null,
    luopanLocks:[false,false],bellRedirect:false,beat:null,turn:null,operaSolved:false,slider:15,order:[],drums:0,crowd:0,
    screens:[false,false],paperFixed:0,dolls:rings.map(r=>({...r,z:-23,dark:0})),cryptStage:0,stroke:0,lunge:0,
    redSedanPos:point(0,6),waypoint:0,endingChoice:null,votes:{},boarded:[],passengers:[]};
  const solved=i=>!!(state.seals&(1<<(i-1))), count=()=>state.proofs.length;
  Object.assign(inv,{flashlight:true,lantern:true,bell:true,luopan:true,rice:true,battery:100,ammo:0,medkit:0,flare:0});
  Object.assign(p,{on:true,battery:100,canHold:true,qi:10});
  scene.background.setHex(0x293c43);
  scene.fog.color.copy(scene.background);
  scene.fog.density=.029;
  world.hemi.color.setHex(0xc1d6ef);
  world.hemi.groundColor.setHex(0x887679);
  world.hemi.intensity=G.gameMode==='lite'?2.35:1.48;
  const moon=new T.DirectionalLight(0xc0e1ff,1.35);
  moon.position.set(-24,28,-13);
  level.add(moon);
  const material=(color,key)=>new T.MeshStandardMaterial({color,...(key?V2.pbrMaps(key):{})});
  const wood=material(0xbc7356,'red_lacquer_timber'),stone=material(0xadaca2,'ancient_brick_moss');
  const tiles=material(0x81969c,'curved_clay_tile'),gold=material(0xfcc477),ink=material(0x302220);
  const glow=color=>new T.MeshBasicMaterial({color});
  const amber=glow(0xffca76),red=glow(0xffffff);
  const silk=document.createElement('canvas');silk.width=256;silk.height=128;
  const brush=silk.getContext('2d'),gradient=brush.createLinearGradient(0,0,0,128);
  for(const [at,color] of [[0,'#6b1611'],[.31,'#d53114'],[.5,'#ff8134'],[.69,'#d53114'],[1,'#6b1611']])gradient.addColorStop(at,color);
  brush.fillStyle=gradient;brush.fillRect(0,0,256,128);
  brush.fillStyle='#650d0b66';
  for(let i=0;i<256;i+=16)brush.fillRect(i,0,1,128);
  brush.fillStyle='#81100b';brush.textAlign='center';brush.font='bold 38px serif';
  for(let i=32;i<256;i+=64)brush.fillText('囍',i,78);
  red.map=new T.CanvasTexture(silk);red.map.colorSpace=T.SRGBColorSpace;
  const land=level.getObjectByName('terrain'),water=level.getObjectByName('water');
  const current=document.createElement('canvas');current.width=512;current.height=128;
  const ctx=current.getContext('2d');
  ctx.fillStyle='#a8bfcb';ctx.fillRect(0,0,512,128);
  for(let i=0;i<370;i++){
    ctx.fillStyle=i%3?'#55718166':'#e2fffdaa';
    ctx.fillRect(api.random()*512,api.random()*128,4+api.random()*50,api.random()*1.6);
  }
  const ripple=new T.CanvasTexture(current);
  ripple.wrapS=ripple.wrapT=T.RepeatWrapping;
  ripple.repeat.set(.19,.6);
  water.material.map=ripple;water.material.roughness=.34;
  // Tint the existing half-metre mesh. Paths inherit exactly the same steps and slopes as NAV.
  const paths=[[-42,-2,39,-2],[-42,-2,-42,-20],[39,-2,39,-18],[-39,-20,39,-20],
    [0,-2,0,32],[0,-20,0,-38],[11,-20,11,-28],[-32,-2,-32,32],[32,-2,32,32],
    [-32,32,48,32],[48,32,48,22],[32,9,54,9],[54,9,54,13],[44,9,44,13]];
  const pos=land.geometry.attributes.position,colors=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i);
    let d=4;
    for(const [a,b,u,v] of paths){
      const dx=x-clamp(x,Math.min(a,u),Math.max(a,u)),dz=z-clamp(z,Math.min(b,v),Math.max(b,v));
      d=Math.min(d,dx*dx+dz*dz);
    }
    const road=clamp(2.8-d+api.random()*.35,0,1);
    colors.set([.46+road*1.12,.62+road*.86,.62+road*.62],i*3);
  }
  land.geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  for(const mat of land.material)mat.vertexColors=true;
  Object.assign(land.material[0],V2.pbrMaps('ancient_brick_moss'));
  Object.assign(land.material[1],V2.pbrMaps('courtyard_wet_flagstone'));
  const mesh=(geo,mat)=>new T.Mesh(geo,mat);
  function box(w,h,d,m=wood){return mesh(new T.BoxGeometry(w,h,d),m);}
  function solid(x,z,width,depth,height=3,yaw=0){
    const y0=y(x,z), c=api.villageCollider({x,z,width,depth,y0,y1:y0+height,yaw});
    world.cols[0].push(c);
    return c;
  }
  // The slot owns only the replaceable GLB. Independent fixtures keep their contracts.
  function anchor(role,x,z,model,sample=t.sample,type=S.GROUND,yaw=0){
    const a=new PlacementAnchor(T,{role,type,sample},registry);
    a.name=role;a.visualSlot.name=role+' visual';
    const base=sample(x,z);
    a.position.set(x,base.y??base,z);
    a.rotation.y=yaw;
    level.add(a);
    a.replaceVisual(model);
    return a;
  }
  function prop(key,x,z,yaw=0,sample=t.sample,type=S.GROUND,scale=1){
    const get=()=>gear[key]?V2.vmGltf[gear[key]]?.scene.clone():V2.cloneProp(key);
    const model=get(), a=anchor(key,x,z,model||box(.45,.65,.45,gold),sample,type,yaw);
    function fit(o){a.replaceVisual(o,m=>m.scale.setScalar(scale));}
    if(model&&scale!==1)fit(model);
    if(!model)V2.defer(gear[key]||key,()=>fit(get()));
    return a;
  }
  function place(a,q){a.position.set(q.x,y(q.x,q.z),q.z);}
  function lettering(label,width,height,color='#ffdd99'){
    const c=document.createElement('canvas');c.width=512;c.height=128;
    const ctx=c.getContext('2d');ctx.fillStyle='#411811';ctx.fillRect(0,0,512,128);
    ctx.fillStyle=color;ctx.font='bold 82px serif';ctx.textAlign='center';ctx.fillText(label,256,94,490);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    return mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
  }
  const lanterns=[],distantDetails=[];
  // Use world distances in the fixed village fog. Keep structural joints intact.
  function detail(node,x,z,range){
    distantDetails.push({node,x,z,limit:range*range});
  }
  // Batch the fixed trim once. Each lantern keeps its own suspension and lit color.
  const lampTemplate=mesh(new T.SphereGeometry(.24,12,8).scale(1,1.32,1),red);
  const cap=new T.Object3D();cap.name='SuspensionTop';cap.position.y=.317;lampTemplate.add(cap);
  for(const s of [-1,1]){
    const band=mesh(new T.CylinderGeometry(.145,.145,.055,12),gold);
    band.position.y=.29*s;lampTemplate.add(band);
  }
  const tail=mesh(new T.CylinderGeometry(.025,.064,.24,8),gold);
  tail.position.y=-.425;lampTemplate.add(tail);
  api.mergeStaticTree(lampTemplate);
  function lightHouse(house){
    for(const hook of house.hooks)for(const side of [-1,1]){
      const socket=side===1?hook:hook.clone();
      if(side===-1){socket.position.x*=-1;hook.parent.add(socket);}
      const lamp=lampTemplate.clone();
      lamp.material=red.clone();
      attachHangingLantern(socket,.41,lamp,T,registry);
      const at=lamp.getWorldPosition(vec());
      detail(lamp.children.find(child=>child.isMesh),at.x,at.z,33);
      lanterns.push(lamp);
    }
  }
  lightHouse(level.cover);
  function house(name,x,z,width,depth,bays=2,back=0,h=3.2){
    const g=buildSupportedStructure({name,x,z,width,depth,bays,columnHeight:h},t,T,{timber:wood,stone,tile:tiles},registry);
    level.add(g);lightHouse(g);
    detail(g,x,z,72+Math.hypot(width,depth)/2);
    for(const col of g.columns)solid(col.position.x,col.position.z,.56,.56,h+.5);
    if(back){
      const wallZ=z+back*depth/2;
      anchor('Wall',x,wallZ,box(width,h+.47,.17,ink));
      solid(x,wallZ,width,.17,h+.47);
      for(let i=0;i<width-1;i++){
        const px=x-width/2+i+1;
        detail(anchor('Lattice',px,wallZ-.11*back,box(.065,h+.47,.06)),px,wallZ,44);
      }
    }
    return g;
  }
  house('Market',0,0,8,7,1);
  house('Apothecary',-1,-7,11,4,1,-1);
  house('Corpse Inn',-39,-20,14,14,3,-1);
  house('Paper Workshop',39,-18,15,15,3,-1);
  house('Clan Hall',-4,-38,13,14,3,-1,4);
  house('Ancestral Crypt',11,-49,10,8,2,-1,2.35);
  house('Ghost Opera',-28,40,14,12,3,1,4);
  house('Dragon King',48,22,6,2,1,0,2.6);
  for(const x of [-20,20])for(const z of (x<0?[-10,7]:[-10,7,39]))house('Riverside',x,z,7,4,1,-1);
  for(const x of [-32,32])house('Tea house',x,5,6,4,1,-1);
  for(const x of [-11,11])house('Shrine',x,6,4,5,1,-1);
  for(const q of shrines){
    house('Water shrine',q.x,q.z-1.5,3,2,1,0,2.25);
    prop('incense_brazier',q.x,q.z-1.5);solid(q.x,q.z-1.5,.75,.75,1);
  }
  for(const [x,z] of [[0,0],[-39,-20],[39,-18],[-28,40],[11,-49],[48,22],[0,20]]){
    const light=new T.PointLight(0xff7939,10,9,1.7);
    light.position.set(x,y(x,z)+2.4,z);level.add(light);
  }

  const offering=prop('offering_table_6bowls',0,0,-pi/2);
  solid(0,0,.88,1.83,1);
  const nameTag=lettering((G.myName||'客').slice(0,16),.31,.095);
  anchor('Sixth bowl',-.428,.72,nameTag,()=>.709,S.SURFACE,-pi/2);
  const rack=['dao','crossbow','huochong','cracker','salve'].map((key,i)=>({key,x:-5+i*2,z:-6}));
  for(const it of rack){
    const table=new T.Group(),feet=[];
    for(const x of [-.75,.75])for(const z of [-.36,.36]){
      const leg=box(.09,.8,.09);leg.position.set(x,.4,z);table.add(leg);feet.push(vec(x,0,z));
    }
    const board=box(1.96,.08,1);
    board.position.y=.84;table.add(board);
    table.position.set(it.x,0,it.z);level.add(table);
    groundMultiPoint(table,feet,t.sample,T);
    registry.register(table,{type:S.GROUND,role:'table',subtree:true,points:feet,sample:t.sample});
    solid(it.x,it.z,1.96,1,.88);
    const top=(x,z)=>{
      const b=new T.Box3().setFromObject(board,true);
      return x>=b.min.x&&x<=b.max.x&&z>=b.min.z&&z<=b.max.z?b.max.y:NaN;
    };
    it.model=prop(it.key,it.x,it.z,pi/2,top,S.SURFACE);
  }
  for(const x of [-44,-34,8]){
    const z=x===8?-50:-23;
    prop('coffin_black_lacquer',x,z);solid(x,z,1.1,2.3,1.2);
  }
  prop('purification_bell',-39,-23);solid(-39,-23,1.35,1.35);
  prop('fallen_nightwatch',-9,-5);
  for(const x of [-6,1]){
    prop('stone_guardian_lion',x,-30);solid(x,-30,1.32,1.42,2);
  }
  const altar=prop('ancestral_tablet_altar',11,-52);
  solid(11,-52,2.42,.96,2);
  const names=['沈','玉','娘','罗','生'].map((s,i)=>
    anchor('Inscription',11+(i-2)*.437,-51.523,lettering(s,.24,.24),()=>y(11,-52)+.37,S.SURFACE));
  const stage=prop('opera_shadow_stage',-28,38);
  solid(-28,38,4.45,2.18,3.15);
  const audience=Array.from({length:6},(_,i)=>{
    const x=-33+2*i;
    anchor('Audience bench',x,44,box(1.65,.43,.65,ink));solid(x,44,1.65,.65,.43);
    return prop('paper_attendant',x,43.25,pi);
  });
  const panels=screens.map(({x,z})=>({model:prop('folding_screen_bamboo',x,z),
    across:solid(x,z,2.25,.2,2),along:solid(x,z,.2,2.25,2)}));
  const dolls=rings.map(({x,z},i)=>{
    const ring=mesh(new T.RingGeometry(.49,.56,40),amber.clone());
    ring.rotation.x=-pi/2;
    ring.material.polygonOffset=true;ring.material.polygonOffsetFactor=-2;
    anchor('Ring',x,z,ring);
    const glyph=lettering(i<2?'囍':'祖',.59,.59);glyph.rotation.x=-pi/2;
    glyph.material.polygonOffset=true;glyph.material.polygonOffsetFactor=-2;
    anchor('Vow',x,z,glyph);
    return {ring,model:prop('paper_attendant',x,-23)};
  });
  for(const x of [9.5,12.5]){
    anchor('Threshold',x,-47,box(.28,.55,.28,stone));solid(x,-47,.28,.28,.55);
  }
  const grains=new T.InstancedMesh(new T.SphereGeometry(.021,5,4),glow(0xfff2d6),154);
  for(let i=0;i<grains.count;i++)
    grains.setMatrixAt(i,new T.Matrix4().makeTranslation(3*i/grains.count-1.5,0,.12*Math.sin(i*7)));
  grains.computeBoundingBox();
  const rice=anchor('Rice line',11,-47,grains);
  const seal=anchor('Water seal',49,18,lettering('水',.8,.65),()=>t.waterY,S.BUOYANT,pi);
  const boatScale=1.9,deck=t.waterY+.32*boatScale;
  const ferry=prop('wu_peng_ferry',48,t.riverCenterZ(48),pi/2,()=>t.waterY,S.BUOYANT,boatScale);
  const cabinLight=new T.PointLight(0xffb05c,0,7,1.6);
  cabinLight.position.set(0,2.4,1.8);ferry.add(cabinLight);
  let aboard=false;
  const sedan=prop('red_bridal_sedan',0,6,0,(x,z)=>aboard?deck:t.sample(x,z),S.ANIMATED);
  function actor(opts,q){
    const body=api.buildHumanoid(opts),a=new T.Group();
    a.position.set(q.x,y(q.x,q.z),q.z);
    a.name=opts.look||'Processional Jiangshi';
    level.add(a);a.add(body.g);api.upgradeRig(body,opts);
    registry.register(a,{type:S.ANIMATED,role:'spirit',subtree:true,
      measure:()=>a.position.y-y(a.position.x,a.position.z)});
    return a;
  }
  const luo=actor({look:'lin'},point(2,8));
  const coffinSpirit=actor({zombie:true},point(8,-48.6));
  const train=Array.from({length:6},(_,i)=>actor(i?{zombie:true,ztype:'shambler'}:{look:'survivor'},point(-3,2)));
  const bearer=mesh(new T.CylinderGeometry(.11,.13,.31,10),amber);
  bearer.position.set(.33,.85,.27);train[0].children[0].add(bearer);
  const handle=box(.025,.49,.025);handle.position.y=.24;bearer.add(handle);
  // Stalks and leaves share a single draw per material. Each culm follows the actual hillside.
  const bamboo=new T.InstancedMesh(new T.CylinderGeometry(.04,.093,1,6),material(0x405f43),620);
  const leaves=new T.InstancedMesh(new T.ConeGeometry(.76,2.6,6),material(0x203d36),bamboo.count);
  const roots=[];
  for(let i=0;i<bamboo.count;i++){
    const x=api.random()*124-62,z=api.random()*124-62;
    const q=Math.abs(x)>55||z< -55||z>53||x< -19&&z< -34?point(x,z):point(x,55+api.random()*7);
    if(!t.sample(q.x,q.z).walkable||t.riverDistance(q.x,q.z)<8)q.z=-59;
    const h=3+api.random()*6,base=y(q.x,q.z);
    roots.push(q);
    bamboo.setMatrixAt(i,new T.Matrix4().makeScale(1,h,1).setPosition(q.x,base+h/2,q.z));
    leaves.setMatrixAt(i,new T.Matrix4().makeTranslation(q.x,base+h,q.z));
  }
  const grove=new T.Group();grove.add(bamboo,leaves);level.add(grove);
  registry.register(grove,{type:S.GROUND,role:'bamboo',subtree:true,measure:()=>roots.map((q,i)=>{
    const m=new T.Matrix4();bamboo.getMatrixAt(i,m);
    const v=vec(0,-.5,0).applyMatrix4(m).applyMatrix4(bamboo.matrixWorld);
    return v.y-y(v.x,v.z);
  })});
  const lectern=anchor('Ferry register stand',46.35,21.75,box(.82,.84,.6,ink));
  solid(46.35,21.75,.82,.6,.84);
  const register=anchor('Passenger register',46.35,21.75,box(.6,.065,.42,material(0xf2d693)),
    ()=>new T.Box3().setFromObject(lectern,true).max.y,S.SURFACE);
  const gate=anchor('Spirit gate',-39,-25,box(6,2.6,.16,wood));
  const gateRect={x0:-42,x1:-36,z0:-25.08,z1:-24.92};
  function barrier(id,rect,closed){
    if(t.barriers.has(id)!==closed)t.setBarrier(id,closed?rect:null);
  }
  function boundaries(){
    for(const s of [-1,1]){
      barrier('mistX'+s,{x0:s*12-.1,x1:s*12+.1,z0:-10,z1:10},state.act===1);
      barrier('mistZ'+s,{x0:-12,x1:12,z0:s*10-.1,z1:s*10+.1},state.act===1);
    }
    gate.visible=!state.bellRedirect;
    barrier('spirit',gateRect,gate.visible);
  }
  boundaries();
  for(const [x,z] of [[-47,1],[23,-34],[12,43],[-49,37]])api.spawnZombie(0,x,z,'shambler');
  const roster=()=>[
    {id:me(),...point(p.pos.x,p.pos.z),yaw:p.yaw,on:p.on,holding:p.holding,running:p.running,moving:p.speed>.15,dead:p.dead,down:p.down,spec:p.spec},
    ...[...net.remotes.values()].map(r=>({...point(r.x,r.z),id:r.id,yaw:r.yaw,on:!!(r.fl&1),holding:!!(r.fl&2048),
      running:!!(r.fl&256),down:r.down,dead:r.dead,spec:r.spec}))
  ].filter(a=>!a.dead&&!a.spec&&Number.isFinite(a.x+a.z));
  const near=(a,b,r)=>dist(a,b)<=r&&Math.abs(y(a.x,a.z)-y(b.x,b.z))<.8;
  const reach=(a,b,r)=>near(a,b,r)&&api.losClear(a.x,a.z,b.x,b.z,0);
  const inInn=a=>near(a,districts[1],5);
  const inOpera=a=>near(a,point(-28,41),3.65)&&a.z>39;
  const inCrypt=a=>near(a,districts[6],4.65)&&y(a.x,a.z)<-3;
  const onPier=a=>near(a,districts[5],3.3)&&t.sample(a.x,a.z).kind==='pier';
  const shrineAt=a=>shrines.findIndex(q=>near(a,q,1.65));
  const actions=new Map(),seq=new Map();
  let serial=0,dialSent=-1,dial=0,raised=false,ringTime=0,traceDir=null,traceProgress=0,dirty=true;
  const active=()=>roster().filter(a=>!a.down);
  function reveal(i){
    if(state.act<2||solved(i))return;
    state.seals|=1<<(i-1);state.proofs.push(i);
    state.act=count()===5?4:count()>=3?3:2;
    state.revision++;
    dirty=true;
  }
  function miss(a){
    state.beat=null;state.turn={...point(a.x,a.z),until:state.clock+3};
    play('jiangshi_hiss_01');showSub(text('miss'),1.8);
  }
  function strike(a){
    if(state.beat&&state.beat.owner!==a.id)return;
    if(!a.holding)return miss(a);
    const beat=state.beat??={owner:a.id,start:state.clock,hits:0};
    const n=Math.round((state.clock-beat.start)/.75);
    if(n<0||n>=12||!pattern[n%6]||beat.hits&(1<<n)||Math.abs(state.clock-beat.start-n*.75)>.25)return miss(a);
    beat.hits|=1<<n;
    state.turn=null;
  }
  function judge(){
    const group=roster(),ids=group.map(a=>a.id);
    if(!ids.length)return;
    for(const id of Object.keys(state.votes))if(!ids.includes(id))delete state.votes[id];
    if(state.endingChoice===null){
      for(let i=0;i<3;i++)if(ids.filter(id=>state.votes[id]===i).length>ids.length/2){
        state.endingChoice=i;state.revision++;dirty=true;break;
      }
    }else{
      state.boarded=state.boarded.filter(id=>group.some(a=>a.id===id&&onPier(a)));
      if(group.every(a=>state.boarded.includes(a.id))){
        state.passengers=ids;api.doVictory();
      }
    }
  }
  const ready=()=>state.endingChoice!==null&&(state.endingChoice!==0||state.waypoint===3);
  function apply(a,kind,v){
    if(!a||a.down||G.flags.victory||typeof kind!=='string')return;
    if(kind==='take'){
      if(!Number.isInteger(v))return;
      const it=rack[v];
      if(!it||!near(a,it,2.3)||state.loot[it.key])return;
      state.loot[it.key]=a.id;
    }else if(state.act===1){
      if(kind==='divert'&&state.loot.cracker===a.id&&near(a,districts[0],9)&&state.clock>=1){
        state.turn={x:a.x,z:a.z,until:state.clock+2};
        state.diversion??=state.clock+2;
      }else return;
    }else if(kind==='dial'&&!solved(5)){
      if(v===null)actions.delete(a.id);
      else if(shrineAt(a)>=0&&Number.isFinite(v))actions.set(a.id,{dial:v,stable:0,...point(a.x,a.z)});
      return;
    }else if(kind==='bell'&&inInn(a)&&!solved(1))strike(a);
    else if(kind==='screen'&&[0,1].includes(v)&&near(a,screens[v],2.6)&&!solved(2)){
      if(active().some(b=>Math.abs(b.x-screens[v].x)<.55&&Math.abs(b.z+15)<1.6))return;
      state.screens[v]=!state.screens[v];
    }else if(inOpera(a)&&!solved(4)){
      if(kind==='slide'&&Math.abs(v)===1)state.slider=clamp(state.slider+v,0,100);
      else if(kind==='verse'&&[0,1,2].includes(v)&&!state.order.includes(v))state.order.push(v);
      else if(kind==='drum'){
        if(Math.abs(state.slider-72)>4||state.order.join('')!=='201'){
          state.crowd=Math.min(6,state.crowd+1);state.order=[];state.drums=0;
        }else if(++state.drums===3){state.operaSolved=true;reveal(4);}
      }else return;
    }else if(inCrypt(a)&&!solved(3)){
      if(kind==='phase'&&!state.cryptStage){
        if(v===2)state.cryptStage=1;
        else play('coffin_rattle');
      }else if(kind==='trace'&&state.cryptStage===1&&v===strokes[state.stroke]){
        if(++state.stroke===4)state.cryptStage=2;
      }else if(kind==='rice'&&state.cryptStage===2&&near(a,point(11,-47),2.3))state.cryptStage=3;
      else if(kind==='provoke'&&state.cryptStage===3&&a.z> -47){state.cryptStage=4;state.lunge=0;}
      else return;
    }else if(state.act===4&&onPier(a)){
      if(kind==='vote'&&state.endingChoice===null&&[0,1,2].includes(v))state.votes[a.id]=v;
      else if(kind==='board'&&ready()&&!state.boarded.includes(a.id))state.boarded.push(a.id);
      else return;
    }else return;
    state.revision++;dirty=true;
  }
  function intent(kind,value){
    if(host())apply(active().find(a=>a.id===me()),kind,value);
    else{
      api.sendPosition();
      api.netSend({t:'ev',k:'ming',kind,value,run:G.seed,version:2,seq:++serial});
    }
  }
  function receive(d,from){
    if(!host()||d.version!==2||d.run!==G.seed||!Number.isSafeInteger(d.seq))return;
    const id=from?.meta?.id,a=active().find(b=>b.id===id);
    if(!a||d.seq<=(seq.get(id)||0))return;
    seq.set(id,d.seq);apply(a,d.kind,d.value);
  }

  function bearing(a){return (Math.atan2(49-a.x,a.z-18)*180/pi+360)%360;}
  function error(a,v){return Math.abs((v-bearing(a)+540)%360-180);}
  const lit=(a,b)=>{
    const d=dist(a,b);
    return a.on&&d<=11&&(-Math.sin(a.yaw)*(b.x-a.x)-Math.cos(a.yaw)*(b.z-a.z))>Math.cos(pi/7.5)*d&&reach(a,b,11);
  };
  function advance(q,to,speed){
    const d=dist(q,to),u=d?Math.min(1,speed/d):1;
    q.x+=(to.x-q.x)*u;q.z+=(to.z-q.z)*u;
    return u===1;
  }
  const road=[point(0,32),point(48,32),point(48,21)];
  function simulate(dt){
    const people=active();
    state.clock+=dt;
    if(state.turn?.until<state.clock)state.turn=null;
    if(state.act===1){
      const heard=people.find(a=>!a.holding||a.on||a.running||a.moving);
      if(heard&&!state.diversion)state.turn={...point(heard.x,heard.z),until:state.clock+.4};
      const silent=people.length&&!heard&&people.every(a=>near(a,districts[0],10));
      state.quiet=silent?state.quiet+dt:0;
      if(state.quiet>=2||state.diversion&&state.clock>=state.diversion){
        state.leaveMarket=junction(market,travel());
        state.act=2;state.revision++;dirty=true;
      }
      return;
    }
    if(!solved(5))for(const [id,b] of actions){
      const a=people.find(o=>o.id===id),i=a?shrineAt(a):-1;
      if(i<0||state.luopanLocks[i]){actions.delete(id);continue;}
      if(dist(a,b)>.065||a.moving||error(a,b.dial)>6)b.stable=0;
      else b.stable+=dt;
      if(!b.stable){b.x=a.x;b.z=a.z;}
      const other=state.luopanLocks[1-i];
      if(b.stable>=1.15&&(!other||dist(other,a)>=8)){
        state.luopanLocks[i]=point(a.x,a.z);state.revision++;dirty=true;
        if(other)reveal(5);
      }
    }
    if(state.beat){
      const b=state.beat,a=people.find(o=>o.id===b.owner);
      const u=state.clock-b.start;
      if(!a||!inInn(a)||!a.holding||Array.from({length:12},(_,i)=>i).some(i=>
        pattern[i%6]&&u>i*.75+.25&&!(b.hits&(1<<i))))miss(a||districts[1]);
      else if(u>=8.75){
        state.leaveInn=junction(inn,Math.max(0,travel()-state.leaveMarket-lane.length/2));
        state.bellRedirect=true;state.beat=null;reveal(1);
      }
    }
    if(!solved(2)&&people.some(a=>near(a,districts[2],11))){
      for(const [i,d] of state.dolls.entries()){
        if(state.paperFixed&(1<<i))continue;
        if(people.some(a=>lit(a,d))){
          d.dark=0;
          if(dist(d,rings[i])<.43)state.paperFixed|=1<<i;
          continue;
        }
        d.dark+=dt;
        if(d.dark<.35)continue;
        // Screens funnel the two lanes on each side toward their matching rings.
        const side=i<2?0:1,goal=state.screens[side]?rings[i]:point(d.x,-20);
        if(dist(d,goal)>.01&&t.canTraverse(d,goal,.21,'paper'))advance(d,goal,dt*.86);
      }
      if(state.paperFixed===15)reveal(2);
    }
    if(state.cryptStage===4){
      state.lunge+=dt;
      if(state.lunge>=1.65){state.cryptStage=5;reveal(3);}
    }
    if(count()>=2&&state.waypoint<3){
      const q=state.redSedanPos;
      if(state.waypoint===0||state.endingChoice===0&&people.some(a=>dist(a,q)<6)){
        if(advance(q,road[state.waypoint],dt*2.6)){state.waypoint++;dirty=true;}
      }
    }
    if(state.act===4)judge();
  }

  // The tail still follows the previous leg when the bearer turns at a junction.
  function path(coords){
    const pts=coords.map(([x,z])=>point(x,z));
    const lengths=pts.slice(1).map((q,i)=>dist(q,pts[i]));
    const length=lengths.reduce((a,b)=>a+b,0);
    return {length,at(u,out){
      u=(u%length+length)%length;
      let i=0;
      while(u>lengths[i])u-=lengths[i++];
      out.q.x=pts[i].x;out.q.z=pts[i].z;out.next=pts[i+1];
      advance(out.q,out.next,u);
      return out;
    }};
  }
  const market=path([[-3,-2],[-8,-2],[-8,5],[-3,5],[-3,-2]]);
  const lane=path([[-3,-2],[-42,-2],[-42,-16]]);
  const inn=path([[-42,-16],[-42,-24],[-36,-24],[-36,-16],[-42,-16]]);
  const ford=path([[-42,-16],[-42,0],[-37,0],[-37,9],[-32,9],[-32,28],[-32,9],[-37,9],[-37,0],[-42,0],[-42,-16]]);
  const travel=()=>{
    const beat=state.clock/.75;
    return market.length-5+(Math.floor(beat)+Math.min(1,(beat%1)*1.6))*1.55;
  };
  const junction=(path,u)=>Math.ceil(u/path.length)*path.length;
  const marchStep={q:point(0,0),next:null};
  function march(u){
    if(state.leaveMarket==null||u<state.leaveMarket)return market.at(u,marchStep);
    u-=state.leaveMarket;
    // The procession quickens on the long road out of the market.
    if(u<lane.length/2)return lane.at(2*u,marchStep);
    u-=lane.length/2;
    return state.leaveInn==null||u<state.leaveInn?inn.at(u,marchStep):ford.at(u-state.leaveInn,marchStep);
  }
  function parade(){
    const phase=(state.clock/.75)%1;
    const distance=travel();
    train.forEach((a,i)=>{
      const {q,next}=march(distance-i*1.28);
      place(a,q);
      a.visible=dist(q,p.pos)<60;
      const to=state.turn||next;
      a.rotation.y=Math.atan2(to.x-q.x,to.z-q.z);
      a.children[0].position.y=i?.26*Math.sin(pi*Math.min(1,phase*1.6)):0;
    });
  }
  const awards=new Set();
  let lastSeals=0,lastAct=1,lastChoice=null;
  function sync(silent=false){
    boundaries();
    panels.forEach(({model,across,along},i)=>{
      const open=state.screens[i];
      if(across.off!==open){
        across.off=open;along.off=!open;model.rotation.y=open?pi/2:0;api.navInvalidate(0);
      }
    });
    for(const it of rack){
      const owner=state.loot[it.key];it.model.visible=!owner;
      if(owner===me()&&!awards.has(it.key)){
        awards.add(it.key);
        if(!silent){
          if(it.key==='salve')inv.medkit+=2;
          else if(it.key==='cracker')inv.flare+=3;
          else{
            inv[it.key]=true;p.weapon=it.key;
            if(it.key==='dao')inv.crowbar=true;
            if(it.key==='crossbow')inv.ammo+=18;
            if(it.key==='huochong')inv.powder+=9;
          }
          play('pickup');
        }
      }
    }
    if(!silent){
      if(lastAct===1&&state.act>1)showSub(text('roam'));
      for(let i=1;i<=5;i++)if(solved(i)&&!(lastSeals&(1<<(i-1)))){
        play('talisman_seal');showSub(text('proof'+i));
      }
      if(count()===2&&lastSeals!==state.seals)showSub(text('arrival'));
      if(lastChoice!==state.endingChoice&&state.endingChoice===0)showSub(text('lie'));
    }
    lastAct=state.act;lastSeals=state.seals;lastChoice=state.endingChoice;
    rice.visible=state.cryptStage>=3;seal.visible=solved(5);
    if(state.endingChoice===2){
      const paper=register.visualSlot.children[0].material;
      paper.color.setHex(0x22150f);paper.emissive.setHex(0xf04609);
    }
    names.forEach((o,i)=>o.visible=i<count());
    audience.forEach((o,i)=>o.visible=i<state.crowd);
    luo.visible=count()>=2&&state.endingChoice!==1;
    place(luo,state.act===4?point(49.5,21.75):point(2,8));
    sedan.visible=count()>=2;
    dolls.forEach(({ring},i)=>ring.material.color.setHex(state.paperFixed&(1<<i)?0x66d49b:0xffca76));
    api.progress(count(),count()/5);
    hud();renderObjective();
    if(ledgerOpen)toggleGoals(true);
    dirty=false;
  }
  function restore(next,silent=false){
    if(!next||next.version!==2||!silent&&next.revision<state.revision)return;
    if(next!==state){
      dirty||=next.revision!==state.revision||next.paperFixed!==state.paperFixed||next.waypoint!==state.waypoint;
      Object.assign(state,structuredClone(next));
    }
    if(silent&&host()){
      state.beat=null;state.boarded=[];
      if(state.checkpoint)p.on=state.checkpoint.on;
    }
    if(silent||dirty)sync(silent);
    visuals();
  }
  let played=false,rustle=0,ambient=0,lastHop=-1;
  // Intersect the light ray through the bride with the rice paper at local z=0.
  function projection(){
    const light=(50-state.slider)*.032;
    const ratio=.633/(.633-.28);
    const shadow=light+(-.04-light)*ratio;
    return {light,shadow:clamp(shadow,-1.23,1.23)};
  }
  function visuals(){
    for(let i=0;i<distantDetails.length;i++){
      const item=distantDetails[i],dx=p.pos.x-item.x,dz=p.pos.z-item.z;
      item.node.visible=dx*dx+dz*dz<item.limit;
    }
    parade();
    if(!aboard){
      place(sedan,state.redSedanPos);
      sedan.rotation.y=[0,pi/2,pi,pi][state.waypoint];
    }
    dolls.forEach(({model},i)=>place(model,state.dolls[i]));
    for(const o of audience)if(o.visible)o.rotation.y=Math.atan2(p.pos.x-o.position.x,p.pos.z-o.position.z);
    coffinSpirit.visible=state.cryptStage===4;
    const recoil=Math.sin(pi*Math.min(1,state.lunge/1.65));
    place(coffinSpirit,point(8+recoil*3,-48.55+recoil*1.25));
    coffinSpirit.children[0].position.y=.37*Math.abs(Math.sin(2*pi*state.lunge/1.65));
    const track=stage.getObjectByName('TrackLantern'),bride=stage.getObjectByName('Puppet_Bride');
    if(track&&bride){
      track.matrixAutoUpdate=bride.matrixAutoUpdate=true;
      const {light,shadow}=projection();
      track.position.x=light;
      bride.position.x=shadow;
      bride.rotation.y=state.slider>50?.5:-.5;
    }
    const flow=1-count()/5;
    water.material.color.setRGB(.033,.105+.012*flow*Math.sin(3*state.clock),.125);
    ripple.offset.x=state.clock*.13*(.08+flow);
  }
  function tick(dt){
    if(host()){
      if(!G.mp&&!p.dead&&!p.down)state.checkpoint={...point(p.pos.x,p.pos.z),yaw:p.yaw,on:p.on};
      simulate(dt);
    }
    if(G.flags.victory)return;
    if(dirty)sync();
    visuals();
    if(!played){played=true;play('boatman_call');showSub(text('intro'),3);}
    if((ambient-=dt)<=0){
      ambient=.3;
      api.villageMix(1-count()/5,Math.max(0,1-t.riverDistance(p.pos.x,p.pos.z)/24));
    }
    const step=Math.floor(state.clock/.75);
    if(lastHop!==step){
      lastHop=step;
      if(train.some(a=>dist(a.position,p.pos)<14))play('jiangshi_hop_01',{pos:train[2].position,ref:3});
    }
    if((rustle-=dt)<=0&&state.dolls.some((d,i)=>d.dark>.35&&!(state.paperFixed&(1<<i))&&dist(d,p.pos)<9)){
      rustle=1.2;play('paper_rustle');
    }
    if(ledgerOpen)drawLedger();
    if(raised&&(shrineAt(p.pos)<0||state.luopanLocks[shrineAt(p.pos)])){
      raised=false;play('talisman_seal');intent('dial',null);
    }
  }
  function beforeMove(dt){
    p.canHold=true;
    const holding=KEY.Space&&!p.dead&&!p.down&&!G.uiLock&&!G.chatOpen;
    if(!holding)p.gasp=false;
    p.holding=!!holding&&!p.gasp;
    p.qi=clamp(p.qi+dt*(p.holding?-1:2.25),0,10);
    if(!p.qi){p.holding=false;p.gasp=true;}
    if(!p.on)p.battery=Math.min(100,p.battery+dt*4);
    $('breathWrap').hidden=!p.holding&&p.qi>=10;
    $('breathLabel').textContent='[Space] · '+p.qi.toFixed(1)+'s';
    $('breathFill').style.width=p.qi*10+'%';
    ringTime=Math.max(0,ringTime-dt);
    if(!G.uiLock&&!G.chatOpen&&!p.dead&&!p.down&&inCrypt(p.pos)&&state.cryptStage===1){
      const dir=strokes[state.stroke];
      if(KEY['Arrow'+dir]){
        traceDir=dir;traceProgress+=dt*2.7;
        if(traceProgress>=1){traceProgress=0;play('cinnabar_brush');intent('trace',dir);}
      }else traceProgress=0;
    }else{traceDir=null;traceProgress=0;}
    if(G.uiLock||G.chatOpen||p.dead||p.down)return;
    const delta=Number(!!KEY.KeyE)-Number(!!KEY.KeyQ);
    if(raised&&delta){
      dial=(dial+delta*dt*84+360)%360;
      if(state.clock-dialSent>=.08){intent('dial',dial);dialSent=state.clock;}
    }
    if(raised&&!delta&&dialSent>=0){intent('dial',dial);dialSent=-1;}
    if(inOpera(p.pos)&&!solved(4)&&delta){
      slideTime-=dt;
      if(slideTime<=0){slideTime=.035;intent('slide',delta);}
    }else slideTime=0;
  }
  function key(code){
    if(p.dead||p.down||G.uiLock)return false;
    const n=Number(code.replace(/^(Digit|Numpad)/,''));
    if(n>=0&&n<=5){
      if(state.act===4&&onPier(p.pos)&&state.endingChoice===null&&n>=1&&n<=3)intent('vote',n-1);
      else if(inOpera(p.pos)&&!solved(4)&&n>=1&&n<=3)intent('verse',n-1);
      else if(inCrypt(p.pos)&&!state.cryptStage&&n)intent('phase',n);
      else{
        const item=['fists','dao','crossbow','huochong','rice','bell'][n];
        if(!n||inv[item])p.weapon=item;
      }
      hud();return true;
    }
    if(code==='KeyR'){
      p.weapon='luopan';raised=!raised&&shrineAt(p.pos)>=0&&state.act>1&&!solved(5);
      intent('dial',raised?dial:null);hud();return true;
    }
    if(code==='KeyB'){
      if(inOpera(p.pos)&&!solved(4)){play('opera_drum_hit');intent('drum');}
      else{
        p.weapon='bell';ringTime=.45;play('bell_cadence_80bpm');
        if(inInn(p.pos))intent('bell');
        else if(inCrypt(p.pos))intent('provoke');
        else api.emitNoise(p.pos.x,p.pos.z,0,12);
      }
      return true;
    }
    if(code==='KeyG'&&state.act===1&&inv.flare)intent('divert');
    return false;
  }

  let previousE=false,slideTime=0,ledgerOpen=false;
  const canvas=document.createElement('canvas');
  canvas.width=720;canvas.height=264;
  canvas.style.cssText='display:none;position:fixed;pointer-events:none;left:50%;bottom:19%;transform:translateX(-50%);width:min(600px,76vw,94vh);background:#120f0bec;border:1px solid #b78547;box-shadow:0 8px 40px #0009';
  $('hud').appendChild(canvas);
  const c=canvas.getContext('2d');
  function label(s,x,z,size=21,color='#f4dfb7',w=680){
    c.fillStyle=color;c.textAlign='center';c.font=size+'px Georgia,serif';c.fillText(s,x,z,w);
  }
  function line(x,z,u,v,color,width=4){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,z);c.lineTo(u,v);c.stroke();
  }
  function ritual(){
    if(state.act===1)return '';
    if(onPier(p.pos)&&state.act===4&&state.endingChoice===null)return 'vote';
    if(shrineAt(p.pos)>=0&&!solved(5))return 'compass';
    if(inInn(p.pos)&&!solved(1))return 'inn';
    if(inOpera(p.pos)&&!solved(4))return 'opera';
    if(inCrypt(p.pos)&&!solved(3))return ['cycle','trace','scatter','provoke'][state.cryptStage]||'';
    if(near(p.pos,districts[2],10)&&!solved(2))return 'paper';
    return '';
  }
  function draw(k){
    c.clearRect(0,0,720,264);
    const gold='#ffca66',red='#f04b3c';
    if(k==='compass'){
      const target=bearing(p.pos),err=error(p.pos,dial);
      const needle=(a,r,color,w)=>{
        const angle=a*pi/180;line(360,127,360+Math.sin(angle)*r,127-Math.cos(angle)*r,color,w);
      };
      c.strokeStyle='#9f6b30';c.lineWidth=2;c.beginPath();c.arc(360,127,92,0,2*pi);c.stroke();
      [...'壬子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥'].forEach((s,i)=>{
        const a=(i-1)*pi/12;label(s,360+Math.sin(a)*109,132-Math.cos(a)*109,16);
      });
      needle(dial,88,gold,6);needle(target+Math.sin(G.time*23)*Math.min(11,err*.29),77,red,3);
      label(Math.round(dial)+'°',124,136,32,gold);
      label(state.luopanLocks.filter(Boolean).length+' / 2',588,136,30);
    }else if(k==='inn'){
      const b=state.beat,u=b?(state.clock-b.start)/.75:0;
      for(let i=0;i<12;i++){
        const x=85+50*(i%6),z=97+76*Math.floor(i/6);
        label(pattern[i%6]?'●':'·',x,z,35,b?.hits&(1<<i)?gold:'#e3d5c1');
        if(Math.round(u)===i)line(x-17,z+15,x+17,z+15,red);
      }
      label('80 BPM',535,129,42,gold);
      line(60,225,60+Math.min(600,u*50),225,red);
      label(text('inn'),360,38);
    }else if(k==='opera'){
      const {slider,order,drums}=state,ok=Math.abs(slider-72)<=4;
      label(text('opera'),360,31);
      line(90,58,630,58,'#a98657');
      label('●',630-5.4*slider,66,26,red);
      label('亡',178,126,45);label('舟',543,126,45);
      label('囍'+(slider>=50?' ›':' ‹'),360+projection().shadow*175,126,42,ok?gold:red);
      label([2,0,1].map(i=>'['+(i+1)+'] '+text('v'+i)).join('    '),360,166,21);
      label(order.map(i=>text('v'+i)).join('   ›   ')+'     '+'●'.repeat(drums),360,203,19,gold);
      label(text('verse'),360,242,18);
    }else if(k==='trace'){
      label(text(k),360,32);
      const pts=[[253,61],[464,61],[464,134],[360,134],[360,220]];
      strokes.forEach((s,i)=>{
        const [x,z]=pts[i],[u,v]=pts[i+1],f=i<state.stroke?1:i===state.stroke&&traceDir===s?traceProgress:0;
        line(x,z,u,v,i===state.stroke?'#ac4937':'#614939',9);
        if(f)line(x,z,x+(u-x)*f,z+(v-z)*f,red,10);
      });
      label(['→','↓','←','↓'][state.stroke],123,155,62,gold);
      label((state.stroke+1)+' / 4',592,151,26);
    }else if(k==='cycle'){
      label(text(k),360,67,28);
      label('木 → 土 → 水 → 火 → 金 → 木',360,133,30,gold);
      label(elements.slice(1).map((s,i)=>'['+(i+1)+'] '+s).join('     '),360,204,24);
    }else if(k==='vote'){
      label(text('vote'),360,40,21,gold);
      for(let i=0;i<3;i++){
        const n=Object.values(state.votes).filter(v=>v===i).length;
        label('['+(i+1)+'] '+text('choice'+i)+'   '+(n?'●'.repeat(n):''),360,96+58*i,23,state.votes[me()]===i?gold:'#ffefdc');
      }
    }
  }
  function nearest(){
    return rack.filter(o=>o.model.visible&&near(p.pos,o,2.3)).sort((a,b)=>dist(p.pos,a)-dist(p.pos,b))[0];
  }
  function interact(){
    const hit=KEY.KeyE&&!previousE;previousE=!!KEY.KeyE;
    const k=ritual(),it=nearest(),screen=screens.findIndex(s=>near(p.pos,s,2.6));
    const hidden=p.dead||p.down||G.uiLock||G.chatOpen||ledgerOpen;
    const panel=!hidden&&(['inn','opera','trace','cycle','vote'].includes(k)||raised&&k==='compass');
    if(panel)draw(k);
    canvas.style.display=panel?'block':'none';
    let msg='',bar=-1;
    if(!hidden){
      if(it){
        msg='[E] '+text(it.key);
        if(hit)intent('take',rack.indexOf(it));
      }else if(state.act===1){
        msg=text('bowl')+' · '+(G.myName||'客');bar=state.quiet/2;
      }else if(k==='paper'&&screen>=0){
        msg=text('rotate');if(hit)intent('screen',screen);
      }else if(k==='scatter'){
        msg=text(k);
        if(hit&&near(p.pos,point(11,-47),2.3)){p.weapon='rice';play('rice_scatter');intent('rice');}
      }else if(k==='compass'||k==='paper'||k==='provoke')msg=text(k);
      else if(state.act===4&&onPier(p.pos)&&ready()){
        msg=text('board')+' · '+state.boarded.length+'/'+roster().length;
        if(hit)intent('board');
      }else if(luo.visible&&near(p.pos,luo.position,2.6)&&!k){
        msg=text('luo');if(hit)showSub(text('lie'));
      }else if(!k&&near(p.pos,districts[3],13))msg=text('ramp');
      else if(near(p.pos,districts[0],3))msg=text('bowl')+' · '+G.myName;
    }
    api.showPrompt(msg?[{label:msg}]:[]);api.setBar(bar);
  }
  function objective(){
    return state.act===1?'quiet':state.act<4?'roam':state.endingChoice===null?'judge':ready()?'board':'escort';
  }
  function renderObjective(){
    const title=text('acts'+(state.act-1)),task=text(objective());
    $('missionTag').textContent=title;
    $('obj').textContent=task+' · '+elements.slice(1).map((s,i)=>s+(solved(i+1)?'✓':'')).join(' ');
    $('mwTag').textContent=title;
    $('mwTxt').textContent=task+' · [Tab] '+text('ledger');
  }
  function hud(){
    for(const [id,k,hot,n] of [['Crowbar','dao','1',inv.dao?'刀':'✊'],['Ammo','crossbow','2',inv.ammo],
      ['Cannon','huochong','3',inv.powder],['Flare','cracker','G',inv.flare],['Med','salve','H',inv.medkit]]){
      const el=$('slot'+id);
      el.classList.toggle('off',!(k==='cracker'||k==='salve'?n:inv[k]));
      el.style.borderColor=p.weapon===k?'#ffbd46':'#754531';
      el.querySelector('.n').textContent=n;$('slot'+id+'L').textContent='['+hot+'] '+text(k);
    }
    $('icoBt').textContent=text('oil');
    $('ctrlList').textContent=[text('controls'),'[F] '+text('kit'),text('quiet'),'[Tab] '+text('ledger'),
      '[1] '+text('dao')+' · [2] '+text('crossbow')+' · [3] '+text('huochong'),
      '[G] '+text('cracker')+' · [H] '+text('salve')].join(' · ');
    $('hintKey').textContent='[F] '+text('kit')+' · [Tab] '+text('ledger')+(G.mp?' · [Y] ⇄':'');
  }
  const chart=document.createElement('canvas');
  chart.width=chart.height=344;
  chart.style.cssText='float:left;width:min(30vw,34vh);margin:0 20px 10px 0';
  const map=chart.getContext('2d');
  function drawLedger(){
    map.fillStyle='#201d19';map.fillRect(0,0,344,344);
    map.save();map.translate(172,172);map.scale(2.6,2.6);
    map.beginPath();
    for(let x=-66;x<=66;x++)map.lineTo(x,t.riverCenterZ(x));
    map.strokeStyle='#245059';map.lineWidth=10;map.stroke();
    map.strokeStyle='#8e7452';map.lineWidth=1;
    for(const [x,z,u,v] of paths){
      map.beginPath();map.moveTo(x,z);map.lineTo(u,v);map.stroke();
    }
    map.textAlign='center';map.font='bold 8px serif';
    districts.forEach(({x,z},i)=>{
      map.fillStyle=i===0||i===6?'#e1bf86':solved(i)?'#8acca2':'#ff7354';
      map.fillText(elements[i]||(!i?'市':'墓'),x,z+2);
    });
    shrines.forEach(({x,z},i)=>{
      map.fillStyle=state.luopanLocks[i]?'#8acca2':'#ffdf86';map.fillRect(x-1,z-1,2,2);
    });
    if(sedan.visible){map.fillStyle='#ff311d';map.fillRect(state.redSedanPos.x-1,state.redSedanPos.z-1,2,2);}
    for(const a of roster()){
      map.save();map.translate(a.x,a.z);map.rotate(-a.yaw);
      map.fillStyle=a.id===me()?'#fff':'#80caff';map.beginPath();
      map.moveTo(0,-4);map.lineTo(2,2);map.lineTo(-2,2);map.fill();map.restore();
    }
    map.restore();
  }
  function toggleGoals(show){
    ledgerOpen=show;
    $('goals').style.display=show?'block':'none';
    if(!show)return;
    $('goalsTitle').textContent=text('ledger')+' · '+count()+'/5';
    const items=$('goalsList');items.replaceChildren(chart);drawLedger();
    for(const i of [1,2,3,4,5]){
      const el=document.createElement('div'),q=districts[i];
      el.className='q';el.style.color=solved(i)?'#96c5a0':'#f4dfb7';
      el.textContent=elements[i]+' · '+text('names'+i)+'  ('+q.x+', '+q.z+')  '+(solved(i)?'✓ '+text('proof'+i):
        text(['','inn','paper','ramp','opera','compass'][i])+(i===5?' (44, 13) · (54, 13)':i===3?' (11, -28)':''));
      items.appendChild(el);
    }
    const coords=document.createElement('div');
    coords.className='q';coords.style.color='#ffc069';coords.textContent=text(objective());
    items.appendChild(coords);
  }
  function onDistrictChange(id){
    const i=['market','inn','workshop','hall','opera','pier','crypt'].indexOf(id);
    $('floorLbl').textContent=i<0?text('village'):text('names'+i);
    renderObjective();
  }
  function view(){
    const root=new T.Group(),models={};camera.add(root);
    for(const [key,name] of Object.entries({...gear,RightHandGrip:'fp_hands_ming',RightHandFist:'fp_hands_ming',LeftHandFist:'fp_hands_ming'})){
      const g=models[key]=new T.Group();root.add(g);
      const load=()=>{
        const model=V2.vmGltf[name]?.scene,hand=name==='fp_hands_ming';
        const node=hand?model?.getObjectByName(key):model;
        if(node)g.clear().add(V2.prepareMingView(node.clone(),hand));
        return !!node;
      };
      if(!load())V2.defer(name,load);
    }
    root.update=dt=>{
      root.visible=!p.third&&!p.dead&&!p.down;
      p.medkitT=Math.max(0,(p.medkitT||0)-dt);p.punchT=Math.max(0,(p.punchT||0)-dt);
      const active=p.medkitT?'salve':p.throwT?'cracker':raised?'luopan':p.weapon;
      for(const [k,o] of Object.entries(models))o.visible=k===active;
      const swing=Math.sin(pi*p.swingT/.3),punch=Math.sin(pi*p.punchT/.24);
      models.RightHandGrip.visible=active!=='fists';
      models.RightHandGrip.position.set(active==='dao'?-.19:0,active==='luopan'?-.049:-.07,.14);
      models.RightHandFist.visible=active==='fists';
      models.LeftHandFist.visible=active==='fists'||p.on;
      models.LeftHandFist.position.set(-.49,0,.02);
      models.lantern.visible=p.on;models.lantern.position.set(-.49,-.1,-.04);
      root.position.set(.24-.26*swing,-.21+.009*Math.sin(p.bobT)+.09*punch,-.49-.24*punch+.085*(p.fireKick||0));
      root.rotation.set(.09+.13*(p.fireKick||0)+.53*Math.sin(pi*ringTime/.45),-.06+1.32*swing,.05-.42*swing);
      p.fireKick=(p.fireKick||0)*Math.exp(-dt*10);
    };
    return root;
  }
  function board(body,vm){
    vm.visible=body.g.visible=false;
    canvas.style.display='none';toggleGoals(false);api.showPrompt([]);
    api.villageMix(0,.6);
    for(const a of net.remotes.values())if(a.vis)a.vis.parts.g.visible=false;
    const passengers=state.passengers.length?state.passengers:[me()];
    passengers.forEach((id,i)=>{
      const model=api.survivorBody(id).g;
      model.position.set(i%2?.42:-.42,deck-t.waterY,-1.4+1.43*Math.floor(i/2));
      ferry.add(model);
      registry.register(model,{type:S.ANIMATED,role:'passenger',subtree:true,
        measure:()=>model.getWorldPosition(vec()).y-deck});
    });
    if(state.endingChoice===0){
      aboard=true;ferry.add(sedan);sedan.position.set(0,deck-t.waterY,3.25);sedan.rotation.y=0;
    }
    if(state.endingChoice===1){
      place(luo,state.redSedanPos);luo.visible=true;
    }
    play('boatman_call',{force:true});
    cabinLight.intensity=8;
    // The last network interpolation tick must keep the shore avatars hidden.
    return {t:0,fog:scene.fog.density,boarded:true};
  }
  function ending(e,dt){
    e.t+=dt;
    const u=Math.min(1,e.t/11),x=48+11.8*u*u,z=t.riverCenterZ(x);
    ferry.position.set(x,t.waterY,z);ferry.rotation.y=pi/2-Math.atan(3*pi/32*Math.cos(pi*x/32));
    if(state.endingChoice===2){
      register.visualSlot.children[0].material.emissiveIntensity=Math.max(0,2-e.t);
      register.visible=e.t<2;
    }
    // Look back upriver from beyond the bow. Stay clear of both shrine roofs.
    const pull=1-Math.exp(-e.t*.42);
    camera.position.set(x+6.4+3.6*pull,1.5+2.2*pull,z+2.4+1.6*pull);
    camera.lookAt(x+.6,.67,z);
    scene.fog.density=e.fog+.043*u*u;
    while(lanterns.length&&lanterns.length>Math.round((1-u)*lampCount))lanterns.pop().material.color.setHex(0x201715);
    if(u>=1){api.villageMix(0,0);api.showVictory(text('result'+state.endingChoice));}
  }
  const lampCount=lanterns.length;
  function dispose(){api.villageMix(0,0);canvas.remove();$('goals').style.display='none';}
  function spawnPoint({resume,slot}){
    return resume&&state.checkpoint||{x:-6,z:slot*.85,yaw:-pi/2};
  }
  function hop(a,dt){
    a.hopPhase=((a.hopPhase||0)+dt*5)%pi;
    a.lift=.2*Math.sin(a.hopPhase);return a.lift*7.85;
  }
  return {state,key,interact,nearest,beforeMove,tick,restore,receive,renderObjective,view,board,ending,hud,
    onDistrictChange,spawnPoint,toggleGoals,dispose,text,hop,tracing:()=>state.cryptStage===1&&inCrypt(p.pos),
    target:()=>state.act===4?(objective()==='escort'?state.redSedanPos:districts[5]):null,
    activeThreat:a=>state.act>1&&state.act<4&&active().some(b=>dist(a.g.position,b)<19),
    patrolRoute:a=>a.districtRoute??=[point(a.g.position.x-3,a.g.position.z),point(a.g.position.x+3,a.g.position.z)],
    debug:{districts,shrines,screens,rings,ritual,ferry,sedan,train,altar,offering,lanterns}};
});
