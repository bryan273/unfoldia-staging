import { registerCampaignBuilder } from './campaigns.js';

const copy = {
  zone0:'Mortuary cellars|义庄地窖|Hầm nghĩa trang|Ruang jenazah',
  zone1:'Yamen courtyard|衙门天井与药庐|Sân nha môn|Pelataran Yamen',
  zone2:'Bell pavilion|钟楼机关阁|Lầu chuông|Paviliun lonceng',
  zone3:'Blood shrine|封魔祠堂与火器库|Đền máu|Kuil darah',
  zone4:'Pagoda gallery|镇魂阁廊|Hành lang trấn hồn|Galeri pagoda',
  zone5:'Watchtower summit|烽火高阁|Đỉnh tháp canh|Puncak menara',
  lantern:'Take the oil lantern [F]|取竹提灯 [F]|Lấy đèn dầu [F]|Ambil lentera [F]',
  scroll:'Read the night watch order|阅读守夜令|Đọc lệnh tuần đêm|Baca perintah jaga',
  dao:'Take the Bronze Dao [1]|取雁翎刀 [1]|Lấy đao đồng [1]|Ambil Dao [1]',
  lock:'Pry the crypt lock with the Dao|用刀撬开地窖铜锁|Dùng đao cạy khóa hầm|Congkel gembok dengan Dao',
  crossbow:'Take the crossbow at the guard post [2]|取岗亭诸葛连弩 [2]|Lấy nỏ ở trạm gác [2]|Ambil busur silang di pos [2]',
  mirror:'Inspect the spirit mirror|查看照魂镜|Soi gương chiêu hồn|Periksa cermin roh',
  bar:'Lift the dragon bar|抽出龙闩|Mở then rồng|Angkat palang naga',
  astro:'Align the three bronze rings|校准三重阴阳环|Căn chỉnh ba vòng đồng|Sejajarkan tiga cincin',
  bell:'Ring the purification bell|敲响净魂钟|Gióng chuông trừ tà|Bunyikan lonceng suci',
  huochong:'Take the Huochong [3]|取三眼火铳 [3]|Lấy hỏa súng [3]|Ambil Huochong [3]',
  lin:'Find Lin behind the screen|在屏风后找到小林|Tìm Lâm sau bình phong|Temukan Lin di balik sekat',
  jade:'Claim the Summit Jade Seal|取登阁玉印|Lấy ngọc ấn|Ambil stempel giok',
  breaker:'Ignite the ritual brazier|点燃镇魂炉|Châm lư hương|Nyalakan dupa ritual',
  seal:'Open the spirit lock with jade|用玉印开镇魂锁|Dùng ngọc ấn mở khóa|Buka kunci dengan giok',
  beacon:'Light the dragon beacon|点燃龙烽|Thắp lửa hiệu rồng|Nyalakan suar naga',
  hold:'Defend the beacon circle|守住烽火圈|Giữ vòng lửa|Pertahankan lingkaran suar',
  outside:'Return to the circle|返回烽火圈|Trở lại vòng lửa|Kembali ke lingkaran',
  order:'Blood moon! Coffins are breaking. Reach the tower gondola.|血月破棺！速登高阁乘飞索。|Trăng máu phá quan tài! Lên tháp tìm cáp treo.|Bulan darah! Peti terbuka. Naik gondola di menara.',
  toll:'The bell opens the shrine and calls the dead.|钟启祠门，也唤醒亡者。|Chuông mở đền và gọi xác sống.|Lonceng membuka kuil dan memanggil mayat.',
  bite:'Lin hides a bite beneath his sleeve.|小林袖下藏着咬痕。|Lâm giấu vết cắn trong tay áo.|Lin menyembunyikan bekas gigitan.',
  climb:'The bride weeps above the shrine.|阁上传来新娘哭声。|Cô dâu khóc trên lầu.|Pengantin menangis di atas kuil.',
  general:'The Corpse General guards the sky cable.|尸将镇守天机飞索。|Tướng xác sống canh cáp treo.|Jenderal Mayat menjaga gondola.',
  choice:'Lin · [1] Seal & share bolts  [2] Strike down|小林 · [1] 贴符护送  [2] 斩除夺印|Lâm · [1] Dán bùa, chia tên  [2] Hạ sát|Lin · [1] Segel dan bagi panah  [2] Habisi',
  coffin:'Seal the coffin|贴符封棺|Dán bùa phong quan|Segel peti',
  pry:'Pry off the coffin bar|撬开棺木横闩|Cạy then quan tài|Congkel palang peti',
  ward:'Light ward incense|点燃镇魂香|Đốt hương trấn hồn|Nyalakan dupa penangkal',
  oil:'Lamp oil|灯油|Dầu đèn|Minyak',
  bolts:'Bolts|弩箭|Tên nỏ|Panah',
  powder:'Powder|火药|Thuốc súng|Bubuk mesiu',
  salve:'Ginseng salve|参药膏|Cao sâm|Salep ginseng',
  cracker:'Firecrackers|驱邪鞭炮|Pháo trừ tà|Petasan',
  door:'Lattice door|格扇门|Cửa lưới|Pintu kisi',
  press:'Hold|按住|Giữ|Tahan',
  breath:'Hold [Space] · HOLD BREATH|按住 [Space] · 屏息|Giữ [Space] · Nín thở|Tahan [Space] · Tahan napas',
  hide:'[C] Crouch behind a screen · [F] Lantern off|[C] 蹲在屏风后 · [F] 熄灯|[C] Nấp sau bình phong · [F] Tắt đèn|[C] Jongkok di balik sekat · [F] Padamkan lentera',
  stairs:'Tower stairs|阁楼梯|Cầu thang|Tangga menara',
  end:'TO BE CONTINUED|未完待续|CÒN TIẾP|BERSAMBUNG',
  bride:'The bride smothers your light|鬼新娘吹灭了灯火|Cô dâu dập tắt đèn|Pengantin memadamkan lentera',
  drill:'Spirit Drill|镇魂演练|Tập trận trấn hồn|Latihan roh',
  help:'Stuck? Show the way|迷路了？显示路线|Lạc đường? Chỉ lối|Tersesat? Tunjukkan jalan',
};
export const reels = {};
export const chapters = [];
for (const [i,key] of ['order','toll','bite','climb','general'].entries()) {
  const id=i?'js_ch'+(i+1):'js_intro', frames=i?144:336;
  reels[id]={base:'assets/v2/jiangshi_pack/cinema/'+id,frames,captions:[{start:0,end:frames,key:'ming_'+key}]};
  if(i)chapters.push({id,f:i+1,title:'ming_zone'+(i+1)});
}
export function installMingText(i18n){
  ['en','zh','vi','id'].forEach((lang,i)=>{
    const dict=i18n[lang]??={};
    for(const [key,row] of Object.entries(copy))dict['ming_'+key]=row.split('|')[i];
    dict.film_js_intro='Crimson Talisman · '+dict.ming_zone0;
  });
}

const route=[
  ['lantern',0,-26,1],['scroll',0,-25,-1],['dao',0,-13,-4],['lock',0,15.7,1.2,1],
  ['crossbow',1,-20,-11],['mirror',1,-8.6,4],['bar',1,15.7,1.2,1],
  ['astro',2,-12,-3,1.5],['bell',2,1,-2],
  ['huochong',3,-20,-11],['lin',3,-6,5.2],['jade',3,-5,5.2],
  ['breaker',4,-19,0,1.2],['seal',4,15.7,1.2,1],
  ['beacon',5,2,0,1.8],['hold',5,2,0],
];
const gateKeys=['lock','bar','bell','jade','seal'];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const pi=Math.PI;

registerCampaignBuilder('jiangshi',function build(api){
  const {THREE:T,world:w,scene,CFG,ROOF,G,V2,player:p,INV:inv,KEY,net,camera,DoorC,spawnZombie,
    mergeStaticTree,random,$,translate,showPrompt,setBar,showSub,play,burst,roomAt,
    remember,releasePortal,buildHumanoid,upgradeRig,navInvalidate,sightLine,netSend,netBroadcast,
    questCheck,doVictory,refreshHUD,sendPosition,doorPoint,reviveLocal,moveActor,navigate,guide}=api;
  const text=k=>translate('ming_'+k);
  const group=(parent,x=0,y=0,z=0)=>{
    const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o;
  };
  const mesh=(parent,geo,mat,x,y,z)=>{
    const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o;
  };
  const solid=(color,opts={})=>new T.MeshStandardMaterial({color,...opts});
  const glow=color=>new T.MeshBasicMaterial({color});
  // Use the same animated flame program on every pyre. The edge is translucent
  // so individual tongues overlap into a bright core and a much softer corona.
  const flame=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{clock:{value:0}},
    vertexShader:`
      varying vec2 v;
      varying float phase;
      void main(){
        v=uv;
        phase=dot(modelMatrix[3].xz,vec2(1.37,4.31));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec2 v;
      varying float phase;
      void main(){
        float t=clock*4.+phase, y=v.y;
        float x=v.x-.5+y*.06*sin(9.*y-t)+.025*sin(15.*y-1.7*t);
        float height=y*(1.+.17*sin(42.*x+t)+.1*sin(71.*x-2.*t));
        float d=abs(x)*3.5+height;
        float a=(1.-smoothstep(.5,1.,d))*smoothstep(0.,.15,y);
        vec3 c=mix(vec3(1.,.08,.006),vec3(1.,.86,.26),1.-smoothstep(.2,.77,d));
        float halo=exp(-12.*(x*x+(y-.34)*(y-.34)));
        gl_FragColor=vec4(c,a+.18*halo);
      }`
  });
  const flamePlane=new T.PlaneGeometry();
  function pyre(parent,x,y,z,r,h,angle=0){
    const o=mesh(parent,flamePlane,flame,x,y+h*.41,z);
    o.userData.noMerge=true;o.scale.set(r,h,1);o.rotation.y=angle;
    return o;
  }
  const surface=(name,color,n=1)=>{
    const maps=V2.pbrMaps(name,n,n);
    const mat=solid(maps?0xffffff:color,maps||{});
    if(!maps?.normalMap||!maps.roughnessMap)V2.defer(name,()=>{Object.assign(mat,V2.pbrMaps(name,n,n));mat.color.setHex(0xffffff);mat.needsUpdate=true;});
    return mat;
  };
  const brick=surface('ancient_brick_moss',0x585052,4),wood=surface('red_lacquer_timber',0x902e1a),
    stone=surface('courtyard_wet_flagstone',0x444657,12),planks=surface('wood_plank_aged',0x624532,10),
    tiles=surface('curved_clay_tile',0x233044,3),paper=surface('paper_lattice_aged',0xcf9055,3),
    black=surface('coffin_lacquer_scratched',0x191721),bronze=surface('bronze_patina_verdigris',0x60482c),
    gold=glow(0xffbd46),red=glow(0xf12713),iron=solid(0x251c26),fire=glow(0xff590b);
  paper.emissive.setHex(0x562511);
  const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,8);
  function box(parent,mat,x,y,z,a,b,c){
    const o=mesh(parent,cube,mat,x,y,z);o.scale.set(a,b,c);o.receiveShadow=true;return o;
  }
  function slab(root,mat,x,z,width,depth){
    const o=box(root,mat,x,-.12,z,width,.24,depth);
    const geo=o.geometry=cube.clone(),uv=geo.attributes.uv;
    const repeat=mat===brick?4:mat===stone?12:10;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*width/(3*repeat),uv.getY(i)*depth/(3*repeat));
  }
  function orb(parent,mat,x,y,z,r,h=r){
    const o=mesh(parent,sphere,mat,x,y,z);o.scale.set(r,h,r);return o;
  }
  function light(parent,x,y,z,color,power,r=10){
    const l=new T.PointLight(color,power,r,1.65);l.position.set(x,y,z);parent.add(l);return l;
  }
  function lantern(parent,x,y,z,lit=true){
    orb(parent,red,x,y,z,.23,.32);
    for(const sign of [-1,1])orb(parent,gold,x,y+sign*.28,z,.15,.05);
    box(parent,gold,x,y-.47,z,.035,.31,.035);
    box(parent,iron,x,y+.55,z,.024,.55,.024);
    if(lit)light(parent,x,y-.25,z,0xff5421,19);
  }
  function prop(parent,key,x,y,z,part,vm=false,firstPerson=false){
    const root=group(parent,x,y,z);
    function add(){
      const o=vm?V2.vmGltf[key]?.scene.clone():part?V2.kitPart(key,part):V2.cloneProp(key);
      if(!o)return false;
      if(firstPerson)V2.prepareMingView(o);
      if(key==='sky_winch_gondola'&&root.userData.passengers){
        const people=root.userData.passengers;
        root.clear();root.add(o,people);
      }else{root.clear();root.add(o);}
      return true;
    }
    if(!add()){
      root.userData.noMerge=true;
      if(key.startsWith('coffin')){
        box(root,black,0,.32,0,.94,.64,2.1);
        const lid=group(root,0,.65,-1);lid.name='CoffinLid';
        box(lid,bronze,0,0,1,1,.1,2.15);box(lid,gold,0,.06,1,.14,.01,.55);
      }else if(key.startsWith('folding'))box(root,paper,0,1,0,2.2,2,.12);
      else if(key.startsWith('sky_')){
        box(root,wood,0,.1,0,2.6,.18,1.8);
        for(const s of [-1,1])box(root,wood,0,.7,s*.88,2.6,.65,.09);
      }else if(vm){
        box(root,bronze,0,0,0,.06,.07,.45);
        if(key.startsWith('zhuge'))box(root,wood,0,0,-.2,.5,.04,.05);
        if(key.startsWith('dao'))box(root,bronze,0,.25,-.24,.035,.54,.09);
      }else if(key.startsWith('pagoda'))box(root,wood,0,2,0,.46,4,.46);
      else {box(root,bronze,0,.36,0,.55,.72,.55);orb(root,gold,0,.76,0,.14);}
      V2.defer(key,add);
    }
    return root;
  }
  function roof(parent,x,y,z,r,h){
    // Four sloping faces with ridge tips rising towards the corners.
    const vertices=[],uv=[],indices=[];
    for(let i=0;i<4;i++)for(let j=0;j<=12;j++){
      const a=i*pi/2,t=j/6-1,ix=vertices.length/3;
      for(const k of [1,.55,.08]){
        vertices.push(x+r*k*(t*Math.cos(a)+Math.sin(a)),y+h*((1-k)**2+.24*k*t**4),z+r*k*(Math.cos(a)-t*Math.sin(a)));
        uv.push(j/12,k);
      }
      if(j<12)indices.push(ix,ix+3,ix+1,ix+1,ix+3,ix+4,ix+1,ix+4,ix+2,ix+2,ix+4,ix+5);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);geo.computeVertexNormals();tiles.side=T.DoubleSide;mesh(parent,geo,tiles,0,0,0);
    orb(parent,bronze,x,y+h,z,.16,.48);
  }
  const H=CFG.FH,levels=[],screens=[],coffins=[],wards=[],stations=[],gates=[],crowd=[],bars=[],flights=[];
  const state={step:0,loot:[],coffins:[],wards:[0,0],choice:0,lin:'wounded',turn:0,bolts:0,
    hold:0,wave:0,gear:0,shriek:0,shot:0};
  const host=()=>!G.mp||G.host;
  const party=fn=>{
    if(!p.dead&&!p.spec&&!p.down)fn(p.pos,p.floor,'local',p);
    for(const r of net.remotes.values())if(!r.dead&&!r.spec&&!r.down)fn(r,r.f,'r'+r.id,r);
  };
  const at=(f,x,z,a,b,h=H,y=0)=>{
    const c={x0:x-a/2,x1:x+a/2,z0:z-b/2,z1:z+b/2,y0:f*H+y,y1:f*H+y+h,los:true};
    w.cols[f].push(c);return c;
  };
  function wall(f,mat,x,z,a,b,h=H){
    box(levels[f],mat,x,h/2,z,a,h,b);return at(f,x,z,a,b,h);
  }
  function chamber(f,x,side){
    const root=levels[f],z=side*8;
    for(const s of [-1,1]){
      wall(f,wood,x+5*s,side*12,.25,8,4);
      wall(f,paper,x+2.9*s,z,4.2,.22,3.2);
      for(let i=1;i<6;i++)box(root,wood,x+s*(.15+.8*i),1.6,z-side*.13,.08,3.2,.08);
    }
    box(root,wood,x,3.42,z,10,1.03,.3);
    box(root,tiles,x,4,side*11.6,10,.25,9);
    const door=new DoorC(f,x-.8,z,1.6,'x',{swing:side});
    const key=door.room='room'+door.id;
    w.layout[f].rooms.push({x0:x-5,x1:x+5,z0:Math.min(z,16*side),z1:Math.max(z,16*side),key,door,doors:[door]});
    const decor=group(root,x,0,side*13);decor.userData.noMerge=true;
    prop(decor,f===3?'weapon_rack_ancient':'ancestral_altar_kit',0,0,side);
    door.decor=decor;
    lantern(root,x+1.4,2.45,z-side*.55);
    if(!f){door.attachLock();door.lockMesh.visible=true;}
    return door;
  }
  let rain;
  for(let f=0;f<=5;f++){
    const level=group(scene);w.levels.push(level);w.layout.push({rooms:[]});
    const root=levels[f]=group(level,0,f*H);
    const mat=f===0?brick:f===1||f===5?stone:planks;
    // Leave a continuous well through the stacked flights.
    for(const [x,z,a,b] of [[-1,-7.9,62,16.2],[-1,9.1,62,13.8],[-7.5,1.2,49,2],[26.5,1.2,7,2]])
      slab(root,mat,x,z,a,b);
    const height=f===5?1:f===1?2.65:H;
    for(const s of [-1,1]){
      wall(f,brick,-1,s*16,62,.36,height);
      wall(f,brick,-1+s*31,0,.36,32,height);
      wall(f,wood,20,1.2+s*1.06,6,.12,H);
      if(f!==5)for(let x=-28;x<30;x+=6){
        const z=s*(f===1?7:f===4?3:6.6);
        if(f===1||f===2)prop(root,'pagoda_pillar_eave_kit',x,0,z).rotation.y=s>0?pi:0;
        else {
          box(root,f?wood:brick,x,H/2,z,.56,H,.56);
          for(const y of [.3,H-.44])box(root,bronze,x,y,z,.78,.27,.78);
        }
        at(f,x,z,.6,.6);
        lantern(root,x+.55,2.85,z-s*.42);
      }
    }
    if(f===0||f===3){
      box(root,brick,-1,H-.17,0,62,.32,32);
      for(let x=-29;x<16;x+=6)for(let i=-4;i<=4;i++){
        const a=i*.29;
        box(root,f?wood:brick,x,2.5+2.63*Math.cos(a),6.5*Math.sin(a),.58,.36,2.1).rotation.x=-a*.42;
      }
    }
    if(f<5){
      const steps=group(root);steps.userData.noMerge=true;flights.push(steps);
      for(let i=0;i<24;i++)box(steps,brick,17.125+i/4,H*(i+1)/24-.15,1.2,.25,.3,2);
      steps.userData.noMerge=false;mergeStaticTree(steps);steps.userData.noMerge=true;
      const g=group(root,16.85,0,1.2);g.userData.noMerge=true;
      box(g,f===2?brick:wood,0,1.7,0,.23,3.4,2);
      for(const y of [.3,1.4,3.1])box(g,bronze,-.15,y,0,.1,.17,2);
      prop(g,'ancient_pickups_kit',-.29,1.3,0,'AncientPadlock');
      const gate={f,g,col:at(f,16.85,1.2,.28,2),open:false,refreshLamp(){},update(){},
        openQuiet(){if(this.open)return;this.open=this.col.off=true;g.visible=false;G.gatesOpen.add(f);navInvalidate(f);}};
      gates.push(gate);w.gates.push(gate);
      for(const [x,side] of [[-20,-1],[8,1]])chamber(f,x,side);
      for(const [x,z] of [[-17,2.7],[10,-2.6]]){
        const g=prop(root,'coffin_black_lacquer',x,0,z);g.userData.noMerge=true;
        const marker=light(g,0,1.15,0,0xffa621,0,4);
        state.coffins.push(0);coffins.push({x,z,f,g,marker,i:coffins.length,key:'coffin',dur:1});
        at(f,x,z,1,2.18,.82);
      }
      for(const [x,z] of [[-6,4],[6,-4]]){
        prop(root,'folding_screen_bamboo',x,0,z);
        at(f,x,z,2.2,.33,2);screens.push({x,z,f});
      }
    }else wall(f,wood,17,1.2,.2,2,1.4);
    if(f===0){
      for(let x=-28;x<=12;x+=3)for(const z of [-4.6,4.7]){
        if(Math.abs(x+13)<2||Math.abs(x+6)<2||Math.abs(x-6)<2)continue;
        const chest=prop(root,'coffin_black_lacquer',x,0,z);at(f,x,z,1,2.2,.85);
        if(x===-10&&z<0){
          chest.userData.noMerge=true;
          const board=box(chest,wood,0,.91,0,1.23,.14,.24);
          bars.push({x,z,f,key:'pry',i:0,dur:1,board,chest});
        }
      }
      prop(root,'weapon_rack_ancient',-13,0,-5.3);
      light(root,-25,1.8,0,0xffac55,24);
    }
    if(f===1){
      for(const s of [-1,1]){
        for(const x of [-24,-13,-2,9,20,27])roof(root,x,3.85,s*12,5.65,2.65);
        prop(root,'stone_guardian_lion',s*5,0,-2.4);at(f,s*5,-2.4,1,1.3);
        const x=s*11,z=3.2;
        const g=prop(root,'incense_brazier',x,0,z);g.userData.noMerge=true;
        const ring=mesh(g,new T.TorusGeometry(4.5,.025,6,72),gold,0,.04,0);ring.rotation.x=pi/2;
        wards.push({f,x,z,key:'ward',g,ring,l:light(g,0,1.4,0,0xff9c32,0),i:wards.length});
        wall(f,brick,0,s*1.65,7,.25,.63);
        for(let i=-3;i<=3;i++)box(root,brick,i,.45,s*1.65,.28,1,.28);
      }
      box(root,brick,0,.02,0,7,.08,3.2);
      for(let i=0;i<4;i++){
        const r=6-i;
        box(root,wood,-25,2+i*3,0,r*1.36,3.5,r*1.36);
        roof(root,-25,3.4+i*3,0,r,2.45);
        for(let j=-2;j<=2;j++)lantern(root,-25+r*.71,2.55+i*3,j*1.3,false);
      }
      at(f,-25,0,8.2,8.2);
      const drops=[];
      for(let i=0;i<2700;i++){
        const x=random()*60-31,z=random()*30-15,y=random()*10;
        drops.push(x,y,z,x+.05,y-.44,z);
      }
      rain=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(drops,3)),
        new T.LineBasicMaterial({color:0x98c0ee,transparent:true,opacity:.32,depthWrite:false}));
      root.add(rain);
    }
    if(f===1||f===5){
      const moon=glow(0xff633b);moon.fog=false;
      orb(root,moon,-72,23,-23,7);
    }
    if(f===2){
      roof(root,1,5,-2,7.5,4);
      for(const s of [-1,1])box(root,wood,1+s*2,2.4,-2,.36,4.8,.4);
      box(root,wood,1,4.5,-2,5,.5,.6);
      prop(root,'ancestral_altar_kit',-12,0,-4.8);
    }
    if(f===3){
      for(let x=-13;x<16;x+=7)prop(root,'ancestral_altar_kit',x,0,-5.2);
      prop(root,'fallen_nightwatch',4,0,2);
    }
    if(f===4){
      for(const side of [-1,1]){
        for(const x of [-25,-13,-1,11,23]){
          box(root,wood,x,3.85,side*5,12,.35,4);
          box(root,bronze,x,4.79,side*3.15,12,.09,.09);
          for(let j=-5;j<6;j++)box(root,wood,x+j,4.4,side*3.15,.07,.83,.07);
          roof(root,x,6,side*8,6.2,3);
        }
        for(const x of [-14,4,13])wall(f,wood,x,side*4.65,4,3.2,3.8);
      }
      for(let i=-3;i<=3;i++)for(const s of [-1,1]){
        const x=i*4;
        if(i%2===s||i===0)wall(f,wood,x,s*3,3.6,.18,1.1);
        if(i%2===0)prop(root,'pagoda_pillar_eave_kit',x,0,s*5);
      }
      for(const x of [-12,0,12]){
        const z=x===0?-1.6:1.6;
        prop(root,'folding_screen_bamboo',x,0,z);at(f,x,z,2.2,.35,2);screens.push({x,z,f});
      }
    }
  }
  const summit=levels[5],city=group(summit,0,-21,0);
  const cityMoon=glow(0xff5c35);cityMoon.fog=false;
  orb(city,cityMoon,-26,39,-140,10);
  const silhouette=solid(0x210e1a);
  for(let i=-14;i<=14;i++){
    const h=7+random()*16;
    box(city,silhouette,i*7,h/2,-99,7,h,9);
    roof(city,i*7,h,-99,5,3);
    if(i%4===0)for(let j=1;j<=3;j++){
      box(city,silhouette,i*7,h+3*j,-99,6-j,3,6-j);
      roof(city,i*7,h+3*j+1,-99,5-j,2);
    }
  }
  for(const s of [-1,1]){
    for(let x=-30;x<=30;x+=5){
      box(summit,wood,x,.8,s*15.7,.32,1.6,.32);lantern(summit,x,1.8,s*15.7);
    }
    for(let z=-12;z<=12;z+=6)prop(summit,'pagoda_pillar_eave_kit',-1+s*28,0,z);
    for(let i=0;i<3;i++)roof(summit,-16,3+i*3,s*10,6-i,3);
    box(summit,wood,-16,4.4,s*10,6,8.8,6);at(5,-16,s*10,6,6,9);
  }
  for(let i=-6;i<=6;i++)for(let j=-9;j<=4;j++){
    if(!i||Math.abs(i)<4&&Math.abs(j)<3)continue;
    const x=i*10,z=j*10,h=3+random()*5;
    box(city,wood,x,h/2,z,7.6,h,7);roof(city,x,h,z,4.8,3);
    for(let k=-2;k<=2;k++){
      orb(city,red,x+k*1.4,h-.95,z+3.65,.26,.37);
      box(city,gold,x+k*1.4,h-2.25,z+3.57,.72,1,.08);
      box(city,iron,x+k*1.4,h-2.25,z+3.63,.07,1,.05);
      box(city,gold,x-Math.sign(i)*3.86,h-2.2,z+k*1.2,.05,.92,.65);
    }
    if(random()<.55){
      for(let k=0;k<3;k++)pyre(city,x+random()*5-2.5,h+.5,z+random()*4-2,6,4+random()*6,k*.42);
      pyre(city,x,.15,z+3.9,8,h+1);
    }
  }
  box(city,brick,0,-.3,-22,160,.5,160);
  for(const s of [-1,1]){
    box(city,brick,s*37,4,-67,62,8,3);
    for(const x of [9,30,60]){
      box(city,wood,s*x,6,-67,6,12,6);roof(city,s*x,12,-67,5,3);
      pyre(city,s*x,12,-67,9,12);
    }
  }
  for(let i=0;i<88;i++){
    const g=group(city,random()*9-4.5,0,-20-random()*69);g.userData.noMerge=true;
    box(g,iron,0,.78,0,.5,1.56,.4);orb(g,iron,0,1.64,0,.24);
    for(const s of [-1,1])box(g,iron,s*.22,1.23,.4,.13,.14,.8);
    crowd.push(g);
  }
  const gondola=prop(summit,'sky_winch_gondola',2,17,-3);
  const hoist=group(summit,2,0,-3);hoist.userData.noMerge=true;
  for(const s of [-1,1])box(hoist,iron,s*.12,.5,0,.052,1,.052);
  function winch(y){
    gondola.position.y=y;
    hoist.position.y=y+3.3;hoist.scale.y=Math.max(.001,20.5-hoist.position.y);
  }
  winch(17);
  gondola.userData.noMerge=true;
  for(const s of [-1,1]){
    const cable=box(summit,iron,2+s*.037,25.88,-42,.068,.068,145);
    cable.rotation.x=.137;
  }
  const ring=mesh(summit,new T.TorusGeometry(ROOF.RADIUS,.055,8,96),gold,2,.09,0);ring.rotation.x=pi/2;
  const beacon=group(summit,2,1.1,0);beacon.userData.noMerge=true;
  for(let i=0;i<6;i++)pyre(beacon,random()-.5,0,random()-.5,2.6,3+random()*2,i*pi/6);
  const blaze=light(summit,2,3,0,0xff6821,0,18);
  w.extract={x:2,y:H*5,z:0,ring};w.heli={g:gondola};
  const loot=[['oil',0,-20,-10],['salve',1,8,12],['bolts',1,-18,-11],['oil',1,-2,5],
    ['bolts',2,-7,-3],['cracker',2,8,10],['powder',3,-18,-11],['salve',3,8,10],
    ['powder',4,5,2],['powder',4,-15,-2],['powder',5,8,2],['salve',5,5,1]];
  const props={bell:'purification_bell',astro:'yinyang_astrolabe_lock',mirror:'yinyang_astrolabe_lock',
    beacon:'dragon_beacon_cauldron',breaker:'incense_brazier'};
  const parts={oil:'LampOilFlask',powder:'PowderHorn',bolts:'BoltQuiver',jade:'JadeSealToken'};
  const weapons={lantern:'lantern_bamboo_fp',dao:'dao_sword_fp',crossbow:'zhuge_crossbow_fp',
    huochong:'huochong_cannon_fp',salve:'ginseng_salve_fp',cracker:'firecracker_ward_fp'};
  for(const [i,[key,f,x,z,dur]] of [...route,...loot].entries()){
    const g=group(levels[f],x,0,z);g.userData.noMerge=true;
    const obj={key,f,x,z,dur,i,g};
    stations.push(obj);
    if(key==='hold'||key==='lin')continue;
    if(weapons[key]){
      box(g,wood,0,.43,0,1.25,.86,.7);
      obj.item=prop(g,weapons[key],0,1.18,0,null,true);obj.item.scale.setScalar(1.42);
      if(key!=='lantern')obj.item.rotation.y=pi/2;
    }else if(props[key])prop(g,props[key],0,['astro','mirror'].includes(key)?.78:0,0);
    else if(parts[key])obj.item=prop(g,'ancient_pickups_kit',0,.8,0,parts[key]);
    else if(key==='scroll'){
      box(g,wood,0,.38,0,1,.76,.7);obj.item=box(g,paper,0,.82,0,.53,.05,.63);
      for(let i=-2;i<=2;i++)box(obj.item,iron,i*.16,.6,0,.04,.1,.68);
    }
    obj.mark=mesh(g,new T.OctahedronGeometry(.105),gold,0,1.78,0);
    obj.l=light(g,0,1.72,.49,0xffaa43,7,5);
  }
  for(const root of levels)mergeStaticTree(root);
  // Drill mode has a friendly guide alongside its clockwork opponents.
  const guideBot=G.gameMode==='lite'?buildHumanoid({robot:true,cloth:0x60cecc}):null;
  if(guideBot){
    w.levels[0].add(guideBot.g);
    guideBot.g.scale.setScalar(.5);
    upgradeRig(guideBot,{robot:true});
    orb(guideBot.g,gold,0,2.25,0,.14);
  }
  const lin=buildHumanoid({look:'lin',cloth:0x8f6022});levels[3].add(lin.g);
  lin.g.position.set(-6,0,5.2);lin.g.rotation.y=pi;
  upgradeRig(lin,{look:'lin'});
  const spawn=(f,x,z,type,angry=false)=>{
    const a=spawnZombie(f,x,z,type);
    if(angry){
      let target=p.pos;
      party((b,n)=>{if(n===f)target=b;});
      a.state='chase';a.lastPX=target.x;a.lastPZ=target.z;
    }
    return a;
  };
  for(const [f,x,z,type] of [[0,-3,0,'shambler'],[0,9,3,'crawler'],[1,12,-3,'runner'],[1,-8,0,'shambler'],
    [1,-18,5,'crawler'],[2,10,2,'shambler'],[3,4,2,'crawler'],[3,-13,0,'runner'],[3,10,-2,'shambler'],
    [4,8,0,'screamer'],[4,-9,-1,'brute'],[4,-17,2,'runner'],[4,13,-2,'crawler']]){
    const a=spawn(f,x,z,type);
    if(f===3&&type==='crawler'){a.feedPhase=1;a.feedStart=0;}
  }
  const owned=new Set();
  function award(key){
    if(key==='lantern'){inv.flashlight=p.on=true;p.battery=inv.battery=100;}
    if(key==='dao'){inv.crowbar=inv.dao=true;p.weapon='dao';}
    if(key==='crossbow'){inv.pistol=inv.crossbow=true;inv.ammo+=30;p.weapon=key;}
    if(key==='huochong'){inv.huochong=true;inv.powder+=12;p.weapon=key;}
    if(key==='coffin'||key==='bolts')inv.ammo+=key==='bolts'?12:4;
    if(key==='coffin'||key==='oil')inv.battery=p.battery=Math.min(100,p.battery+(key==='oil'?45:15));
    if(key==='powder')inv.powder+=6;
    if(key==='salve')inv.medkit++;
    if(key==='cracker')inv.flare++;
    if(key==='lin')inv.ammo=Math.max(0,inv.ammo-4);
    refreshHUD();
  }
  function reconcile(silent=false){
    const once=(id,key)=>{
      if(owned.has(id))return;
      owned.add(id);if(!silent)award(key);
    };
    for(const obj of stations){
      const done=obj.i<state.step||state.loot.includes(obj.i);
      if(done&&obj.key!=='lin')once(obj.i,obj.key);
      if(obj.item)obj.item.visible=!done&&(obj.key!=='jade'||obj.i===state.step);
      if(obj.mark){
        obj.mark.visible=!done&&(obj.i===state.step||obj.i>=route.length);
        obj.l.intensity=obj.mark.visible?8:0;
      }
    }
    if(state.lin==='ally'||state.lin==='turn'||state.lin==='lost')once('share','lin');
    state.coffins.forEach((v,i)=>{if(v===-1)once('coffin'+i,'coffin');});
    gateKeys.forEach((key,i)=>{
      if(state.step>route.findIndex(r=>r[0]===key))gates[i].openQuiet();
    });
    if(gates[0].open)for(const d of w.doors)if(!d.f)d.releaseLock(true);
    if(state.pried){
      once('barred','bolts');
      for(const b of bars){
        b.board.visible=false;
        const lid=b.chest.getObjectByName('CoffinLid');if(lid)lid.rotation.x=-1.12;
      }
    }
    G.flags.flareLit=state.step===route.length-1;
    G.flags.finale=G.flags.flareLit;
    api.progress(state.step,state.hold/ROOF.HOLD);
    questCheck();
  }
  const guestEvent=(kind,data={})=>{sendPosition();netSend({t:'ev',k:'ming',kind,run:G.seed,...data});};
  const wave=(f,types,x,z)=>{
    types.forEach((type,i)=>spawn(f,x-i*1.3,z+(i%2)*1.6,type,true));
  };
  function effect(key){
    if(key==='bell'){play('bell_toll_giant');p.shakeT=.58;}
    else if(key==='scroll')showSub(text('order'),5);
    else if(key==='kill')play('bride_shriek');
    else if(key==='coffin'||key==='trust'||key==='astro')play('talisman_seal');
    else play('pickup');
  }
  function commit(o,choice){
    if(o.key==='pry'){
      if(state.pried||state.step<3)return;
      state.pried=true;
    }else if(o.key==='ward'){
      if(state.wards[o.i]>0)return;
      state.wards[o.i]=35;
    }else if(o.key==='coffin'){
      if(state.coffins[o.i]<=0)return;
      state.coffins[o.i]=-1;
    }else if(o.i>=route.length){
      if(state.loot.includes(o.i))return;
      state.loot.push(o.i);
    }else{
      if(o.i!==state.step||o.key==='hold')return;
      if(o.key==='lin'){
        if(!state.choice){state.choice=7;return;}
        if(!['trust','kill'].includes(choice))return;
        state.choice=0;
        state.lin=choice==='trust'?'ally':'dead';
        if(choice==='kill')wave(3,['screamer','runner','shambler','crawler'],1,3);
        else state.bolts=12;
      }
      if(o.key==='bell'){
        // The pack crests the flight on the upper landing.
        for(const [i,kind] of ['shambler','screamer','runner','shambler'].entries())
          spawn(2,23.65+i*.66,1.2+(i%2)*1.1,kind,true);
      }
      if(o.key==='astro'){
        burst(new T.Vector3(o.x,2*H+1.4,o.z),0xffbb33,28,2,.09);
      }
      if(o.key==='beacon')wave(5,['shambler','crawler','screamer'],13,-4);
      state.gear=0;state.step++;
    }
    effect(choice||o.key);reconcile();
  }
  function use(o,choice){
    if(host())commit(o,choice);
    else guestEvent('use',{key:o.key,i:o.i,choice});
  }
  const canReach=(a,f,b)=>b&&b.f===f&&distance(a,b)<2.35&&sightLine(a,b,f);
  function nearest(){
    const q=stations[state.step];
    if(canReach(p.pos,p.floor,q)&&q.key!=='hold')return q;
    for(const d of w.doors){
      if(d.f===p.floor&&!d.broken&&!d.padlocked&&distance(p.pos,doorPoint(d))<1.85)return {key:'door',d};
    }
    return [...(inv.dao&&!state.pried?bars:[]),...coffins.filter(o=>state.coffins[o.i]>0),...wards.filter(o=>state.wards[o.i]<=0),
      ...stations.slice(route.length).filter(o=>!state.loot.includes(o.i))].find(o=>canReach(p.pos,p.floor,o));
  }
  let previousE=false,working=null,time=0;
  function interact(dt){
    const pressed=KEY.KeyE&&!previousE;previousE=!!KEY.KeyE;
    if(p.dead||p.down||G.uiLock||G.chatOpen){showPrompt([]);setBar(-1);working=null;return;}
    const o=nearest();
    let label='',bar=-1;
    if(state.choice>0)label=text('choice')+' · '+Math.ceil(state.choice);
    else if(o){
      label=(o.dur?text('press')+' [Q] '+o.dur.toFixed(1)+'s · ':'[E] ')+text(o.key);
      if(pressed&&!o.dur){if(o.d)o.d.use();else use(o);}
    }else if(G.flags.flareLit&&p.floor===5){
      label=text(distance(p.pos,w.extract)<=ROOF.RADIUS?'hold':'outside')+' · '+Math.ceil(ROOF.HOLD-state.hold)+'s';
      bar=state.hold/ROOF.HOLD;
    }
    if(o?.dur&&KEY.KeyQ&&!state.choice){
      if(working!==o){working=o;time=0;}
      time+=dt;bar=Math.min(1,time/o.dur);
      if(o.key==='astro'){
        if(host())state.gear=bar;
        else if(Math.floor(time*10)!==Math.floor((time-dt)*10))guestEvent('gear',{value:bar});
      }
      if(time+1e-7>=o.dur){use(o);working=null;}
    }else{
      if(working?.key==='astro'){if(host())state.gear=0;else guestEvent('gear',{value:0});}
      working=null;
    }
    showPrompt(label?[{label}]:[]);setBar(bar);
  }
  function heal(id){
    if(id===G.myId||host()&&id==='H'){
      if(p.down)reviveLocal();
      p.hp=Math.min(100,p.hp+60);p.medkitT=.85;
    }
  }
  function key(code){
    if(p.down||p.dead||G.uiLock)return false;
    const num=Number(code.replace(/^(Digit|Numpad)/,''));
    if(state.choice&&[1,2].includes(num)){
      if(canReach(p.pos,p.floor,stations[state.step]))use(stations[state.step],num===1?'trust':'kill');
      return true;
    }
    if([0,1,2,3].includes(num)){
      const weapon=['fists','dao','crossbow','huochong'][num];
      if(!num||inv[weapon])p.weapon=weapon;
      refreshHUD();return true;
    }
    if(code==='KeyH'){
      const r=[...net.remotes.values()].find(r=>!r.dead&&!r.spec&&(r.down||r.hp<100)&&canReach(p.pos,p.floor,r));
      if(inv.medkit>0&&(r||p.hp<100)){
        inv.medkit--;p.medkitT=.85;
        if(r){
          if(host())netBroadcast({t:'ev',k:'ming',kind:'heal',id:r.id,run:G.seed});
          else guestEvent('heal',{id:r.id});
        }else heal(G.myId);
        play('paper');refreshHUD();
      }
      return true;
    }
    if(code==='KeyC'){p.crouch=!p.crouch;return true;}
    if(code==='KeyF'&&(!inv.flashlight||p.snuff>0||p.battery<=0))return true;
    return false;
  }
  function shriek(){
    const s=state.shriek;
    if(s.f!==p.floor||distance(s,p.pos)>12)return;
    play('bride_shriek');p.shakeT=.36;
    p.relight=p.on;p.snuff=2.2;p.on=false;showSub(text('bride'),2.2);
  }
  function scream(a){
    state.shriek={x:a.g.position.x,z:a.g.position.z,f:a.f,t:G.time};
    shriek();
  }
  const hidden=(a,f,flags)=>{
    if(flags&1)return false;
    const room=roomAt(f,a);
    return room&&!room.door.open||!!(flags&2)&&screens.some(b=>b.f===f&&distance(a,b)<1.72);
  };
  function repel(a,source){
    releasePortal(a);a.evidence=null;a.windup=-1;a.state='investigate';a.investT=3;
    const pos=a.g.position,d=distance(pos,source)||1;
    a.invest={x:pos.x+5*(pos.x-source.x)/d,z:pos.z+5*(pos.z-source.z)/d};
  }
  function breathe(a,f,id,owner,holding,dt){
    const flags=id==='local'?(p.on?1:0)|(p.crouch?2:0):owner.fl;
    const near=w.zombies.filter(z=>z.f===f&&!z.dead&&distance(z.g.position,a)<7);
    const ready=near.length&&hidden(a,f,flags);
    const prev=owner.holding;
    owner.qi??=6;
    if(!holding)owner.gasp=false;
    owner.holding=!!(ready&&holding&&!owner.gasp&&owner.qi>dt);
    owner.qi=clamp(owner.qi+(owner.holding?-dt:dt*.72),0,6);
    if(prev&&!owner.holding&&near.length){
      owner.gasp=true;
      if(id==='local')play('breath');
      if(host())for(const z of near)remember(z,id,a,'entry',roomAt(f,a)?.door);
    }else if(owner.holding&&host()){
      for(const z of near)if(!z.evidence||z.evidence.target===id)repel(z,a);
    }
    if(id==='local'){
      const el=$('breathWrap');
      el.hidden=!near.length||!ready&&!screens.some(b=>b.f===f&&distance(a,b)<3)&&!roomAt(f,a);
      if(near.length){
        $('breathLabel').textContent=text(ready?'breath':'hide');
        $('breathFill').style.width=owner.qi/6*100+'%';
        if(owner.holding&&(p.beat??0)<G.time){play('heart');p.beat=G.time+.68;}
      }
    }
    return !!ready||owner.gasp&&holding;
  }
  function beforeMove(dt){
    if(p.snuff>0&&(p.snuff-=dt)<=0)p.on=p.relight&&p.battery>0;
    p.canHold=breathe(p.pos,p.floor,'local',p,KEY.Space&&!p.dead&&!p.down&&!G.uiLock,dt);
    if(host())for(const r of net.remotes.values())breathe(r,r.f,'r'+r.id,r,!!(r.fl&2048),dt);
  }
  function warded(a){
    return wards.find(o=>o.f===a.f&&state.wards[o.i]>0&&distance(o,a.g.position)<4.55);
  }
  function hop(a,dt){
    if(!['runner','shambler','lin'].includes(a.type))return 1;
    const last=a.hopPhase||0;
    a.hopPhase=(last+dt*(a.state==='chase'?6.8:4.3))%pi;
    if(last>a.hopPhase&&a.f===p.floor)play('jiangshi_hop_0'+(1+a.id%3),{pos:a.g.position,ref:1});
    a.lift=.22*Math.abs(Math.sin(a.hopPhase));
    return a.lift<.05?0:a.lift*7.35;
  }
  function animateLin(dt){
    const pos=lin.g.position;
    if(state.lin==='dead'||state.lin==='lost'){lin.g.visible=false;return;}
    if(state.lin==='wounded'){
      lin.playClip?.(state.choice?'wounded_talk':'wounded_floor',.2);lin.mixer?.update(dt);return;
    }
    if(!lin.agent){
      lin.agent={f:3,parts:lin,setFloor(f){this.f=f;}};
      w.levels[3].attach(lin.g);
      V2.attachSurvivorGear(lin,{weapon:'crossbow',mapId:'jiangshi'});
      lin.g.visible=true;
    }
    if(!lin.brand){
      const brand=lin.brand=box(lin.g,gold,-.25,1.24,-.22,.11,.24,.013);
      brand.rotation.z=.33;
    }
    lin.brand.material=state.lin==='turn'?black:gold;
    const a=lin.agent;
    if(host()&&state.lin==='ally'){
      let lead=p.pos,f=p.floor;
      party((b,n)=>{if(n>f){lead=b;f=n;}});
      if(f===5){
        releasePortal(a);state.lin='turn';a.f=5;pos.set(21.5,5*H,-1.3);play('talisman_seal');
      }else{
        let foe=null;
        for(const z of w.zombies)if(!z.dead&&z.f===a.f&&distance(z.g.position,pos)<12&&sightLine(pos,z.g.position,a.f)){foe=z;break;}
        if(foe&&state.bolts>0&&G.time>=(a.reload||0)){
          foe.hit(5);state.bolts--;a.reload=G.time+1.45;
          play('crossbow_shot',{pos,ref:1});burst(pos.clone().add(new T.Vector3(0,1.4,0)),0xffbd46,6,2,.05);
        }
        if(distance(pos,lead)>2.2||a.f!==f){
          const step=navigate(a,pos,lead,f,.3,dt,true);
          if(step)moveActor(a,pos,step,.3,4.9,dt,true);
        }
        const goal=foe?.g.position||lead;lin.g.rotation.y=Math.atan2(pos.x-goal.x,pos.z-goal.z);
      }
      state.pose=[...pos.toArray(),lin.g.rotation.y,a.f];
    }else if(state.pose){pos.fromArray(state.pose);lin.g.rotation.y=state.pose[3];a.f=state.pose[4];}
    if(lin.g.parent!==w.levels[a.f])w.levels[a.f].add(lin.g);
    lin.g.visible=true;
    if(state.lin==='turn'){
      if(host())state.turn+=dt;
      // Sample both exported rigs at the same absolute time. Swap inside
      // the turn clip so joining late or dropping a frame cannot restart it.
      if(state.turn>=1.6&&lin.charKey==='taoist_lin'){
        const changed=V2.spawnCharacter({zombie:true,ztype:'lin'});
        if(changed?.actions.turn){
          const g=lin.g;
          g.remove(lin.model);g.add(changed.model);
          Object.assign(lin,changed,{g});
        }
      }
      if(lin.actions?.turn)lin.samplePose('turn',state.turn);
      if(!lin.burn){lin.burn=true;burst(pos.clone().add(new T.Vector3(0,1.25,0)),0xff7226,22,2,.07);}
      if(lin.gear)lin.gear.grip.visible=false;
      if(host()&&state.turn>=3.2){
        const z=spawn(5,pos.x,pos.z,'lin',true);z.yaw=z.g.rotation.y=lin.g.rotation.y;
        state.lin='lost';lin.g.visible=false;
      }
    }else{
      lin.playClip?.(state.bolts?'aim_smg':'walk',.15);lin.mixer?.update(dt);
    }
  }
  function tick(dt){
    const t=G.time;
    if(guideBot){
      const g=guideBot.g;
      if(g.parent!==w.levels[p.floor])w.levels[p.floor].add(g);
      const aim=target(),d=Math.max(1,distance(aim,p.pos));
      const x=p.pos.x+(aim.x-p.pos.x)*1.9/d,z=p.pos.z+(aim.z-p.pos.z)*1.9/d;
      g.visible=G.helpOpen&&d>2.4&&sightLine(p.pos,{x,z},p.floor);
      g.position.set(x,p.pos.y+.68+.09*Math.sin(t*3),z);
      g.rotation.y=Math.atan2(x-p.pos.x,z-p.pos.z);
      guideBot.mixer?.update(dt);
    }
    for(const d of w.doors)d.decor.visible=d.open||d.f===p.floor&&roomAt(p.floor,p.pos)?.door===d;
    if(t>=(w.retryAt??4)){
      w.retryAt=t+5;V2.streamRemaining('jiangshi');api.audio();
    }
    if(host()){
      if(state.choice>0&&(state.choice-=dt)<=0){
        state.choice=.01;commit(stations[state.step],'kill');
      }
      for(const c of coffins){
        let v=state.coffins[c.i];
        if(v<0)continue;
        party((a,f,id,owner)=>{
          if(f!==c.f)return;
          const d=distance(c,a);
          if(!v&&d<5.2)v=5.2;
          if(v&&d<3.6&&(owner.running||owner.fl&256||G.time-owner.loudAt<.28))v=.01;
        });
        if(v&&(v-=dt)<=0){v=-2;spawn(c.f,c.x,c.z+1.72,c.i%2?'crawler':'shambler',true);}
        state.coffins[c.i]=v;
      }
      for(const b of wards)state.wards[b.i]=Math.max(0,state.wards[b.i]-dt);
      if(G.flags.flareLit){
        let inside=false;
        party((a,f)=>{if(f===5&&distance(a,w.extract)<=ROOF.RADIUS)inside=true;});
        if(inside)state.hold=Math.min(ROOF.HOLD,state.hold+dt);
        if(state.wave<5&&state.hold>=3+state.wave*4.5){
          const n=state.wave++;
          wave(5,n===1?['boss','shambler']:n===2?['brute','crawler']:['runner',n%2?'screamer':'shambler'],n%2?-11:14,n%2?-3:4);
        }
        api.progress(state.step,state.hold/ROOF.HOLD);
        if(state.hold>=ROOF.HOLD-1e-6){state.hold=ROOF.HOLD;doVictory();return;}
      }
    }
    animateLin(dt);
    for(const c of coffins){
      const v=state.coffins[c.i],lid=c.g.getObjectByName('CoffinLid');
      if(v>0&&!(c.last>0)&&p.floor===c.f)play('coffin_rattle');
      const talisman=c.g.getObjectByName('YellowTalisman');
      if(talisman)talisman.visible=v===-1;
      c.last=v;
      if(lid)lid.rotation.x=v>0?-.065*(1+Math.sin(t*49)):v===-2?-1.94:0;
      c.marker.intensity=v>0?5+Math.sin(t*25)*3:v===-1?1.2:0;
    }
    for(const b of wards){
      b.ring.visible=state.wards[b.i]>0;b.l.intensity=b.ring.visible?32+Math.sin(t*20)*3:0;
    }
    const astro=stations.find(o=>o.key==='astro');
    for(const [i,name] of ['RingInner','RingMid','RingOuter'].entries()){
      const gear=astro.g.getObjectByName(name);
      if(gear)gear.rotation.z=state.step>astro.i?0:(1-state.gear)*(i===1?-8:5+i);
    }
    if(state.step>astro.i)astro.l.intensity=16;
    for(const o of stations)if(o.mark?.visible){o.mark.rotation.y=t*2;o.mark.position.y=1.8+.1*Math.sin(t*3);}
    if(p.floor===1){
      const a=rain.geometry.attributes.position;
      for(let i=0;i<a.count;i+=2){const y=(a.getY(i)+10-dt*13)%10;a.setY(i,y);a.setY(i+1,y-.44);}
      a.needsUpdate=true;
    }
    if(p.floor===5||G.flags.flareLit){
      cityTick(t);
      beacon.visible=G.flags.flareLit;blaze.intensity=beacon.visible?98+Math.sin(t*18)*8:0;
      beacon.rotation.y=t*.6;
      winch(17*(1-state.hold/ROOF.HOLD));
    }
    if(t>=(w.ambience??0)){
      w.ambience=t+11;
      play(p.floor===4?(Math.floor(t/11)%2?'chain_drag':'bride_weep'):p.floor===0?'bangzi_nightwatch':'jiangshi_hiss_0'+(1+Math.floor(t/11)%2),{vol:.4});
    }
  }
  function cityTick(t){
    flame.uniforms.clock.value=t;
    crowd.forEach((o,i)=>{o.position.y=Math.abs(Math.sin(t*5+i))*.36;o.position.z=-19-(i*7.3+t*2)%70;});
  }
  function floor(f){
    // The bottom half of the flight stays underfoot after crossing the floor midpoint.
    for(const [i,flight] of flights.entries()){
      const parent=levels[i===f-1?f:i];
      if(flight.parent!==parent)parent.attach(flight);
    }
    w.levels.forEach((g,i)=>g.visible=i===f);
    $('floorLbl').textContent='0'+f+' · '+text('zone'+f);
    scene.background.setHex(f===1?0x2e2036:f===5?0x551d22:0x130f18);
    scene.fog.color.copy(scene.background);
    scene.fog.density=f===5?.011:f===1?.021:.036;
    w.hemi.color.setHex(0xffe5d0);w.hemi.groundColor.setHex(0x787599);
    w.hemi.intensity=G.gameMode==='lite'?2.25:[.78,1.48,1.15,.58,1.04,1.78][f];
    if(!G.floorsSeen.has(f)){
      G.floorsSeen.add(f);
      if(f===2){play('crossbow_shot');burst(new T.Vector3(15,H*2+1,0),0xffbd46,24,4,.08);}
      if(f===4)play('bride_weep');
    }
    questCheck();
  }
  function target(){
    const q=stations[state.step];
    if(q.f!==p.floor)return guide({x:q.f>p.floor?16.6:23.2,z:1.2,up:true,down:q.f<p.floor,floor:q.f});
    const room=roomAt(q.f,q),here=roomAt(q.f,p.pos);
    if(room!==here&&(room||here)){
      const d=(here||room).door;
      if(!d.open||Math.abs(p.pos.x-doorPoint(d).x)>1.2)return guide({...doorPoint(d),floor:q.f});
    }
    return guide({x:q.x,z:q.z,floor:q.f});
  }
  function hud(){
    for(const [id,k,label,n] of [['Crowbar','dao','[1] DAO',inv.dao?'刀':'✊'],['Ammo','crossbow','[2] CROSSBOW',inv.ammo],
      ['Cannon','huochong','[3] HUOCHONG',inv.powder],['Flare','flare','[G] '+text('cracker'),inv.flare],['Med','medkit','[H] '+text('salve'),inv.medkit]]){
      const el=$('slot'+id);el.classList.toggle('off',!inv[k]);
      el.style.borderColor=p.weapon===k?'#ffbd46':'#754531';
      el.querySelector('.n').textContent=n;$('slot'+id+'L').textContent=label;
    }
    $('missionTag').textContent=G.gameMode==='lite'?text('drill'):'Crimson Talisman';
    $('icoBt').textContent=text('oil');
    $('hintKey').textContent='[F] '+text('oil')+' · '+text('bolts')+' '+inv.ammo+' · '+text('powder')+' '+inv.powder;
  }
  function receive(d,from){
    if(d.run!==G.seed)return;
    if(!host()){if(d.kind==='heal')heal(d.id);return;}
    const r=net.remotes.get(from?.meta?.id);
    if(!r||r.down||r.dead||r.spec)return;
    if(d.kind==='heal'){
      const target=d.id==='H'?{...p.pos,f:p.floor}:net.remotes.get(d.id);
      if(canReach(r,r.f,target)){heal(d.id);netBroadcast(d);}
      return;
    }
    if(d.kind==='gear'&&stations[state.step].key==='astro'&&canReach(r,r.f,stations[state.step])){
      state.gear=clamp(+d.value||0,0,1);return;
    }
    if(d.kind!=='use')return;
    const o=(d.key==='ward'?wards:d.key==='pry'?bars:d.key==='coffin'?coffins:stations)[d.i];
    if(o?.key===d.key&&canReach(r,r.f,o))commit(o,o.key==='lin'?d.choice:undefined);
  }
  function restore(next,silent=false){
    if(!next)return;
    const previous=state.step,shout=state.shriek?.t;
    const dirty=silent||previous!==next.step||state.loot.length!==next.loot.length||state.pried!==next.pried||
      state.coffins.some((v,i)=>v!==-1&&next.coffins[i]===-1);
    if(!silent&&next.step>previous)effect(stations[previous].key==='lin'?(next.lin==='dead'?'kill':'trust'):stations[previous].key);
    Object.assign(state,next,{loot:[...next.loot],wards:[...next.wards],coffins:[...next.coffins]});
    if(!silent&&state.shriek&&state.shriek.t!==shout)shriek();
    if(dirty)reconcile(silent);
    else api.progress(state.step,state.hold/ROOF.HOLD);
  }
  function board(body,model){
    floor(5);winch(0);body.g.visible=false;model.visible=false;lin.g.visible=false;
    if(guideBot)guideBot.g.visible=false;
    for(const r of net.remotes.values())if(r.vis)r.vis.parts.g.visible=false;
    const people=[...(!p.dead&&!p.spec?[G.myId]:[]),...[...net.remotes.values()].filter(r=>!r.dead&&!r.spec).map(r=>r.id)].sort();
    const passengers=gondola.userData.passengers=group(gondola);
    passengers.name='Rescued survivors';
    people.forEach((id,i)=>{
      const b=api.survivorBody(id);
      passengers.add(b.g);b.g.position.set((i-(people.length-1)/2)*.56,.2,0);b.g.rotation.y=pi;
      for(const m of b.flashMats||[]){
        m.emissiveMap=m.map;
        m.emissive?.setHex(0xffb66a);m.emissiveIntensity=.56;
      }
      b.playClip?.('crouch_idle',0);b.mixer?.update(.2);
    });
    showPrompt([]);setBar(-1);$('breathWrap').hidden=true;
    return {boarded:true,t:0,from:camera.position.clone(),fog:scene.fog.density};
  }
  function ending(e,dt){
    const t=e.t+=dt,k=Math.min(1,t/11),u=k*k*(3-2*k);
    cityTick(G.time+t);
    scene.fog.density=e.fog+(.0055-e.fog)*Math.min(1,t/3);
    const y=7*Math.min(1,t/2)+8*u;
    gondola.position.set(2,y,-3-58*u);
    hoist.position.set(2,y+3.3,gondola.position.z);
    hoist.scale.y=17.2-7*Math.min(1,t/2);
    const pos=gondola.getWorldPosition(new T.Vector3());
    camera.position.copy(e.from).lerp(pos.clone().add(new T.Vector3(3,1.8+u*3,5)),Math.min(1,t/1.6));
    camera.lookAt(pos.x,pos.y+.9-u*2,pos.z-1.5);
    if(t>7){$('subtitle').style.opacity='1';$('subtitle').textContent=text('end');}
    if(t>=11)api.showVictory();
  }
  function view(){
    const root=group(camera);
    const models={};
    for(const [key,name] of Object.entries(weapons))models[key]=prop(root,name,0,0,0,null,true,true);
    for(const name of ['RightHandGrip','RightHandFist','LeftHandFist']){
      const hand=group(root);models[name]=hand;
      const add=()=>{const node=V2.vmGltf.fp_hands_ming?.scene.getObjectByName(name);
        if(node){hand.clear();hand.add(V2.prepareMingView(node.clone(),true));return true;}};
      if(!add()){orb(hand,bronze,0,0,0,.066);V2.defer('fp_hands_ming',add);}
    }
    root.update=(dt,t)=>{
      root.visible=!p.third&&!p.dead&&!p.down;
      p.medkitT=Math.max(0,p.medkitT-dt);p.punchT=Math.max(0,(p.punchT||0)-dt);
      const active=p.medkitT?'salve':p.throwT?'cracker':p.weapon;
      for(const [key,o] of Object.entries(models))o.visible=key===active;
      const reload=clamp(((p.reloadUntil||0)-G.time)/1.95,0,1);
      const armed=active!=='fists',swing=Math.sin(pi*p.swingT/.3);
      const punch=Math.sin(pi*p.punchT/.24);
      models.RightHandGrip.visible=armed;
      models.RightHandGrip.position.set(active==='dao'?-.19:0,-.07,.14);
      models.RightHandFist.visible=!armed;
      models.LeftHandFist.visible=!armed||p.on;
      models.LeftHandFist.position.set(-.49,0,.02);
      models.lantern.visible=p.on;models.lantern.position.set(-.49,-.1,-.04);

      root.position.set(.24-.26*swing,-.21+.009*Math.sin(p.bobT)+.09*punch,-.49-.24*punch+.085*(p.fireKick||0));
      root.rotation.set(.09+.13*(p.fireKick||0),-.06+1.32*swing,.05-.42*swing-.85*Math.sin(pi*reload));
      p.fireKick=(p.fireKick||0)*Math.exp(-dt*10);
    };
    return root;
  }
  return {state,coffins,wards,stations,screens,lin,gondola,tick,floor,key,interact,nearest,beforeMove,
    warded,repel,hop,scream,view,target,text,hud,receive,restore,board,ending,
    quests:stations.slice(0,route.length).map(o=>({k:'ming_'+o.key,at:o,done:()=>state.step>o.i}))};
});
