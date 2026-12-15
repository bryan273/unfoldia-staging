export function ticketTable(kit){
  const {T,scene,mesh,group,wood,dark,iron,brass,red,slate,paper,standard,tint,box,cyl,cord,canvas,contact,writing}=kit;
  const top=.84,table=group(-10,top,6.34);
  const oak=tint(wood,0xb4bbc0,.81),ink=tint(paper,0x352c23),thread=tint(paper,0x952b19);
  for(let i=-2;i<=2;i++)box(0,-.037,i*.211,2.78,.074,.21,oak,table);
  for(const side of [-1,1]){
    box(0,-.151,side*.445,2.52,.16,.065,dark,table);
    box(0,-.156,side*.48,2.46,.087,.018,wood,table);
    box(side*1.19,-.5,0,.075,.075,.96,oak,table);
    for(const end of [-1,1]){
      box(side*1.19,-.45,end*.412,.126,.78,.126,oak,table,.01);
      box(side*1.19,-.79,end*.412,.133,.08,.133,iron,table);
      contact(side*1.19,-top,end*.412,.55,.5,table);
      box(side*1.03,-.235,end*.406,.32,.075,.07,dark,table).rotation.z=side*.74;
    }
  }
  contact(0,-top,0,4.2,1.95,table);
  const crack=standard(0x27455a),gold=tint(slate,0xe5bc72,.61);
  const profile=[[0,0],[.047,0],[.05,.002],[.05,.014],[.057,.016],[.066,.019],[.081,.026],
    [.098,.039],[.112,.057],[.122,.078],[.128,.096],[.13,.099],[.13,.102],[.129,.104],
    [.126,.105],[.123,.103],[.122,.1],[.12,.094],[.115,.077],[.106,.059],[.094,.045],
    [.08,.034],[.066,.028],[.058,.026],[.045,.025],[.02,.025],[0,.025]];
  function glaze(i){
    const paint=['#785041','#3e5d62','#86503f','#314967','#44504c','#163e70'][i];
    const map=canvas(1024,512,(c,w,h)=>{
      c.fillStyle=['#c8b998','#afbaa6','#cdb795','#dbd6be','#98a69b','#eee9da'][i];
      c.fillRect(0,0,w,h);
      c.strokeStyle=paint;c.fillStyle=paint;
      for(const y of [58,75,428,452,476])c.fillRect(0,y,w,y===452?12:4);
      for(let a=0;a<12;a++){
        c.save();c.translate((a+.5)*w/12,345);c.rotate(.27*Math.sin(a));
        c.lineWidth=3;
        c.beginPath();c.moveTo(-40,36);c.quadraticCurveTo(3,-58,45,-26);c.stroke();
        for(let k=0;k<7;k++){
          c.rotate(Math.PI*2/7);c.beginPath();c.ellipse(0,19,5+i*.7,14,0,0,Math.PI*2);c.fill();
        }
        c.restore();
      }
      for(let j=0;j<1200;j++){
        c.globalAlpha=.13;c.lineWidth=.75;
        const x=(j*751)%1024,y=(j*179)%512;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+12,y+Math.sin(j)*18);c.lineTo(x+16,y+Math.cos(j)*24);c.stroke();
      }
    });
    return standard(i===5?0xc5d5ed:0xbec8cc,{map,roughness:.36,normalMap:paper.normalMap,normalScale:new T.Vector2(.14,.14)});
  }
  const bowls=[[-.576,.044,.87],[-.294,-.189,1.02],[.175,-.221,.86],[.518,-.028,.98],[-.321,.288,.92],[0,.26,1.11]];
  for(const [i,[x,z,s]] of bowls.entries()){
    const b=group(x,0,z,table);b.scale.set(s,s*(i===1?1.14:1),s);
    const geo=new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),96);
    const {position,uv}=geo.attributes;
    for(let j=0;j<position.count;j++){
      const a=uv.getX(j)*Math.PI*2;
      const nick=i===5?Math.max(0,1-Math.abs(a-.53)*10):0;
      const h=position.getY(j);
      position.setY(j,h+(Math.sin(7*a+i)*.001-.004*nick)*Math.pow(h/.105,5));
      uv.setY(j,h*9.3);
    }
    geo.computeVertexNormals();mesh(geo,glaze(i),0,0,0,b);
    contact(0,0,0,.405,.36,b);contact(0,0,0,.198,.174,b);
    if(i!==5){
      const coin=group(.019*Math.sin(i),.028,0,b);
      coin.name='fare'+i;
      cyl(0,0,0,.034,.034,.004,brass,coin,48);
      mesh(new T.TorusGeometry(.031,.0014,6,36),gold,0,.002,0,coin).rotation.x=Math.PI/2;
      box(0,.002,0,.013,.001,.013,iron,coin);
      for(let a=0;a<4;a++)box(.02*Math.sin(a*1.57),.003,.02*Math.cos(a*1.57),.007,.001,.006,gold,coin);
    }else{
      cord([[.065,.101,.113],[.064,.084,.106],[.049,.075,.111],[.05,.059,.102],[.032,.044,.097],[.042,.034,.081]],.00165,crack,b);
    }
  }
  // Bent ticket stock rests across the near lip. Animate the free end around its fold.
  const tag=group(-10,.964,6.60,scene);
  tag.name='ticket';tag.rotation.order='YXZ';tag.rotation.y=-.21;tag.rotation.x=.178;
  const outline=[[-.165,-.012],[-.095,-.054],[.106,-.054],[.17,.045],[.068,.029],[0,.057],[-.092,.033],[-.172,.052]];
  const shape=new T.Shape(outline.map(a=>new T.Vector2(...a)));
  const stock=new T.ExtrudeGeometry(shape,{depth:.002,bevelSize:.0008,bevelThickness:.0006,bevelSegments:2});
  const card=mesh(stock,tint(paper,0xebece9),0,0,0,tag);card.rotation.x=-Math.PI/2;
  const mark=writing('渡',.061,.061,.065,.004,0,tag,'#fff1ca','#9d2314');mark.rotation.x=-Math.PI/2;
  writing('船工',.081,.043,-.034,.004,0,tag).rotation.x=-Math.PI/2;
  cyl(-.112,.004,.008,.01,.01,.003,brass,tag);
  cyl(-.112,.006,.008,.006,.006,.002,ink,tag);
  cord([[-.112,.008,.008],[-.139,.026,.019],[-.18,-.018,.079],[-.224,-.092,.133],[-.222,-.095,.161],[-.163,-.092,.123],[-.148,.017,.012],[-.112,.009,.008]],.0026,thread,tag,48);
  const imprint=writing('渡',.062,.062,0,.027,.26,table,'#8c211a');imprint.rotation.x=-Math.PI/2;
  imprint.visible=false;
  const original=stock.attributes.position.clone();
  function lift(age){
    tag.visible=age<.79;imprint.visible=age>.19;
    if(!tag.visible||age<0)return;
    const p=stock.attributes.position;
    for(let j=0;j<p.count;j++){
      const x=Math.max(0,original.getX(j)-.094),a=24*x*Math.min(1,age*4);
      p.setZ(j,original.getZ(j)+x*Math.sin(a));
    }
    p.needsUpdate=true;stock.computeVertexNormals();
    tag.position.set(-10,.964+.26*age,6.6+.4*age);tag.rotation.x=.178+age*1.2;
    tag.scale.setScalar(Math.min(1,(.79-age)*4));
  }
  const abacus=group(.897,.023,.214,table);abacus.rotation.y=-.32;
  for(const s of [-1,1]){
    box(0,0,s*.128,.52,.046,.024,dark,abacus);
    box(s*.248,0,0,.025,.046,.25,dark,abacus);
  }
  box(0,0,-.034,.5,.04,.013,oak,abacus);
  for(let j=-5;j<=5;j++){
    if(j===-3){cord([[-.126,0,.12],[-.124,.009,.046],[-.118,.051,.021]],.002,iron,abacus);continue;}
    box(j*.042,0,0,.004,.004,.24,brass,abacus);
    for(let k=0;k<7;k++)cyl(j*.042,0,k<2?-.091+.024*k:.097-.023*(k-2)-(j%3===1?.031:0),.019,.018,.017,k===1?red:wood,abacus,12).rotation.x=1.57;
  }
  box(-1.03,.145,-.182,.52,.29,.39,dark,table);
  box(-1.03,.31,-.18,.542,.057,.406,oak,table).rotation.y=.056;
  box(-1.028,.237,.019,.116,.102,.017,brass,table);
  writing('工錢',.172,.076,-1.03,.34,-.14,table,'#21110a','#ad9263').rotation.x=-Math.PI/2;
  for(let i=0;i<4;i++){
    const slip=group(-.989+i*.018,.003+.004*i,.242,table);slip.rotation.y=.12*i;
    box(0,0,0,.327,.004,.151,paper,slip);
    writing('沈記渡口　壹人',.25,.062,0,.0025,0,slip).rotation.x=-Math.PI/2;
  }
  cord([[-1.26,.006,.05],[-1.31,.004,.27],[-1.268,.008,.526],[-1.19,-.289,.56],[-1.02,-.224,.562],[-1.025,.008,.516],[-.74,.005,.395]],.007,ink,table,60);
  for(let i=0;i<6;i++)cyl(-1.23+i*.031,-.262-.041*Math.sin(i*.84),.56,.012,.012,.028,brass,table).rotation.z=1.57;
  return lift;
}
