import {river} from './river.js';

export function compound(k,kit){
  const {T,scene,box,cyl,mesh,group,cord,contact,writing,tint,standard,basic,lime,wood,paper,iron,slate,brass,dark,red}=k;
  const {walls,block,wardrobe,curtain,lattice,parcel,d6,glow,cloth,black,sack}=kit;
  const sin=Math.sin,tau=Math.PI*2,pi=Math.PI, rock=tint(slate,0x96a6ae,.55),jade=tint(slate,0x538684,.31),blue=tint(wood,0x3678bd,.52);
  blue.emissive.set(0x073f88);blue.emissiveMap=null;blue.color.set(0x3984ef);
  const bone=tint(paper,0xe4c691),wax=tint(paper,0xc79255),soot=tint(wood,0x333038);
  const gates={D6:d6},sources=[];
  let seed=232;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  function solid(x,z,w,d,h,m=lime,id,y=0){
    const o=box(x,y+h/2,z,w,h,d,m,undefined,.003);
    walls.push({x,z,w,d,id,h:y+h});return o;
  }
  function room(x1,x2,z1,z2,h,floor=slate){
    const x=(x1+x2)/2,z=(z1+z2)/2,w=x2-x1,d=z2-z1;
    box(x,h+.135,z,w+.26,.27,d+.26,dark,undefined,0);
    if(floor)box(x,-.126,z,w,.25,d,floor,undefined,0);
    for(let j=z1+.26;j<z2;j+=1.75)box(x,h-.115,j,w,.24,.161,wood);
  }
  // Wall with a pocket door. Lintels remain occluders above the clear opening.
  function portal(east,v,a,b,c,h,id,w=1.65){
    function part(u,y,len,height,m,stop){
      const x=east?v:u,z=east?u:v,d=east?len:.22,l=east?.22:len;
      if(stop)solid(x,z,l,d,height,m);else box(x,y,z,l,height,d,m);
    }
    const l=c-w/2,r=c+w/2;
    if(l>a)part((a+l)/2,0,l-a,h,lime,true);
    if(r<b)part((b+r)/2,0,b-r,h,lime,true);
    part(c,(h+2.32)/2,w+.01,h-2.32,wood);
    part(c,.031,w,.062,wood);
    const p=group(east?v:c,0,east?c:v);
    if(east)p.rotation.y=pi/2;
    for(const s of [-1,1]){
      box(s*(w/2+.074),1.183,0,.148,2.366,.36,red,p);
      box(0,2.32,s*.137,w+.52,.13,.116,dark,p);
      box(s*(w/2+.074),.18,0,.227,.36,.425,rock,p);
    }
    if(id){
      const door=gates[id]=group(p.position.x,0,p.position.z,scene);door.rotation.y=p.rotation.y;
      lattice(door,w,2.32,false);
      for(const s of [-1,1])box(0,1.118,.161*s,w+.22,.122,.09,wood,door);
      block(p.position.x,p.position.z,east?.37:w,east?w:.37,id);
    }
    return p;
  }
  const light=(x,y,z,power=8,color=0xffab63,range=5)=>sources.push({x,y,z,power,color,range});
  function lamp(x,y,z,ceiling,power=8){
    const g=group(x,y,z);
    cyl(0,(ceiling-y+.26)/2,0,.009,.009,ceiling-y-.26,iron,g,8);
    const body=mesh(new T.SphereGeometry(.185,24,14),glow,0,0,0,g);body.scale.y=1.45;body.castShadow=false;
    for(let i=-4;i<=4;i++){
      const r=.187*Math.sqrt(1-(i/5)**2);
      cyl(0,.053*i,0,r,r,.009,dark,g);
    }
    for(const s of [-1,1])cyl(0,s*.245,0,.112,.112,.052,brass,g);
    cyl(0,-.378,0,.012,.033,.216,cloth,g);
    light(x,y-.19,z,power);
  }
  function bench(x,z,w,d,h,m=wood,id){
    solid(x,z,w,d,h*.12,m,id,h*.88);
    for(const s of [-1,1]){
      for(const t of [-1,1])box(x+s*(w/2-.092),h*.44,z+t*(d/2-.09),.109,h*.89,.109,m);
      box(x,h*.786,z+s*(d/2-.084),w-.15,.18,.058,dark);
    }
    contact(x,0,z,w*1.64,d*1.83);
  }
  function pot(x,y,z,size,m){
    const path=[[0,0],[.34,0],[.51,.43],[.49,.71],[.29,.86],[.28,.94],[.33,.96],[.32,1],[.25,1],[.23,.84],[.4,.68],[.37,.31],[0,.14]];
    mesh(new T.LatheGeometry(path.map(([a,b])=>new T.Vector2(a*size,b*size)),28),m,x,y,z);
    contact(x,y,z,size*1.65,size*1.65);
  }
  // Boundary and stepped roof returns.
  for(const s of [-1,1]){
    solid(15.87*s,0,.26,38,10,rock,undefined,-1);
    solid(0,18.87*s,32,.26,10,rock,undefined,-1);
  }
  box(0,9,0,32,.3,38,basic(0x14202d));
  box(0,-1,0,32,.16,38,dark);
  room(-9.74,-6.88,-8.15,-6.3,2.75);
  solid(-8.37,-8.23,2.75,.22,3);solid(-8.37,-6.22,2.76,.22,3);
  room(-7,7,-8,-5,3.18);room(-7,-5,-5,4,3.18);room(5,7,-5,5,3.18);
  room(-5.71,7,5,10,3.18);room(-5.71,-5,3.9,5,3.18);
  solid(-7.06,-1.06,.23,10.32,6.8);solid(-6.46,3.86,1.26,.28,5);
  solid(7.05,-.95,.22,14.32,6.2);
  solid(-5.85,6.3,.28,4.8,4,lime,undefined,2.75);
  box(-5.85,4.67,9.36,.3,3.85,3,wood);
  portal(true,7.05,6.2,10,8,3.18,'D5');
  portal(false,10.08,-5.88,7.2,0,4,'D7',1.92);
  for(const [id,x,z] of [['H3',-6.05,-4.52],['H4',-6.05,1.75],['H5',6.06,-1.2]])wardrobe(id,x,z,x>0?-1:1);
  // North shutter and hall.
  portal(false,-5.17,-4.95,4.95,0,3.18,'shutter',2.43);
  portal(false,-8.065,-7,7,-2,4.81,null,1.87);
  room(-7,7,-16,-8,4.8,black);
  solid(-7.07,-12,.23,8.18,4.84);solid(0,-16.1,14.34,.24,4.86);
  portal(true,7.06,-16,-8,-11.19,4.88,'D3');
  for(const s of [-1,1]){
    room(s<0?-7:4.7,s<0?-4.7:7,-15.98,-8.22,3.1,null);
    for(let j=0;j<3;j++){
      const x=s*4.69,z=-9-j*3;
      solid(x,z,.316,.316,4.8,red);cyl(x,.23,z,.271,.295,.46,rock);
      box(x,3.11,z,.74,.29,.51,dark);
    }
    wardrobe(s<0?'H6':'H7',s*6.03,-14.13,-s);
    lamp(s*4.14,2.46,-11.06,4.8,13);
    box(s*3.47,4.592,-14.71,1.79,.094,.119,red);
    for(const x of [2.71,4.23])box(s*x,4.71,-14.71,.062,.241,.075,dark);
    for(let i=0;i<3;i++)curtain(s*(3.95-i*.48),3.18,-14.71,.63,2.83,cloth,i);
  }
  bench(0,-12.32,6.48,1.61,.925,wood,'altar');
  bench(0,-15.22,8.04,1.06,1.14,red);
  box(0,2.57,-15.88,8.81,3.62,.16,soot);
  for(let j=0;j<3;j++){
    const y=1.14+.247*j,z=-14.91-.331*j;
    box(0,y+.12,z,7.89,.242,.34,dark);
    for(let i=-9;i<=9;i++){
      const h=.448+rand()*.23,x=.408*i;
      box(x,y+.32,z,.33,.17,.191,wood);
      box(x,y+.4+h/2,z,.228,h,.091,black).rotation.z=.049*sin(i*18);
      box(x,y+.39+h,z,.194,.063,.106,brass);
      for(let n=0;n<5;n++)box(x+.016*sin(i+n),y+.45+n*.081,z+.054,.052,.042,.012,brass);
    }
  }
  box(0,3.69,-15.797,3.26,.91,.066,brass);
  writing('慎終追遠',3.07,.74,0,3.69,-15.76,undefined,'#e4b467','#301710');
  for(let i=0;i<16;i++){
    const x=(i<8?-1:1)*(.55+(i%8)*.29),z=-12.63+rand()*.25,h=.09+rand()*.32;
    cyl(x,.948,z,.102,.134,.044,wax);cyl(x,.95+h/2,z,.048,.055,h,cloth);
    for(let j=0;j<4;j++)cyl(x+.043*sin(j*2),.94+h*.64,z+.04*Math.cos(j*2),.011,.017,h*.72,wax);
    cyl(x,.99+h,z,.001,.019,.088,glow);
  }
  pot(0,.926,-12.38,.553,brass);
  for(let i=-3;i<=3;i++)cyl(.039*i,1.65,-12.38,.005,.005,.63,red).rotation.z=-i*.053;
  mesh(new T.LatheGeometry([[.24,0],[.255,.055],[.19,.096],[.154,.32],[.104,.383],[.01,.4]].map(a=>new T.Vector2(...a)),32),brass,0,2.68,-12.37);
  cord([[0,3.07,-12.37],[0,4.8,-12.37]],.021,iron);
  lamp(-2.82,2.17,-12.12,4.8,9);
  light(0,2.77,-13.95,24,0xff8536,6);light(-1,3,-9.66,12,0xa3bfd6,7);
  const book=group(-2,.926,-11.987);
  box(0,.029,0,1.153,.058,.805,red,book);
  for(const s of [-1,1])for(let j=0;j<7;j++)box(s*.272,.06+j*.006,0,.526,.005,.741-j*.003,j%2?bone:sack,book).rotation.y=.015*s;
  function pageLayer(revealed){
    const map=k.canvas(1024,640,(c,w,h)=>{
      c.strokeStyle='#72290f89';c.lineWidth=2;
      for(let j=0;j<22;j++){c.beginPath();c.moveTo(14+j*47,26);c.lineTo(14+j*47,h-26);c.stroke();}
      c.fillStyle='#391f12';c.font='36px KaiTi,serif';
      for(let j=0;j<6;j++)Array.from(['民國廿三年五月','渡船客五人','收船工錢','雨大水漲','新婦運費未付','沈記渡口'][j]).forEach((v,i)=>c.fillText(v,958-j*48,74+i*47));
      c.font='bold 39px Georgia';c.fillText('新婦運費未付',48,119);
      for(let j=0;j<11;j++){c.beginPath();c.moveTo(568,61+j*31);c.lineTo(690,48+j*31);c.stroke();}
      if(revealed){
        c.fillStyle='#1d2e37';c.beginPath();c.moveTo(61,317);c.quadraticCurveTo(238,384,448,285);c.lineTo(385,379);c.quadraticCurveTo(262,419,128,396);c.fill();
        c.strokeStyle='#283132';c.lineWidth=12;c.beginPath();c.arc(252,333,110,pi,tau);c.stroke();
        for(let j=0;j<5;j++){c.beginPath();c.moveTo(126+j*59,475);c.lineTo(108+j*59,559);c.stroke();}
      }
    });
    const o=mesh(new T.PlaneGeometry(1.061,.704),standard(0xffffff,{map,transparent:true,alphaTest:.25}),-2,1.038,-11.987,scene);o.rotation.x=-pi/2;return o;
  }
  const raw=pageLayer(false),rubbing=pageLayer(true);
  const stamp=writing('沈玉娘',.23,.104,-1.71,1.043,-11.73,scene,'#a01709','#f3ce88');stamp.rotation.x=-pi/2;
  for(let i=0;i<5;i++)box(-.95,.931+i*.011,-11.99,.44,.011,.59,bone).rotation.y=rand()*.31;
  // Rain well. The four planes meet at the stone drain.
  for(let i=0;i<4;i++){
    const g=group(0,0,0);g.rotation.y=pi*i/2;
    box(0,3.35,5.22,10.77,.39,.98,rock,g).rotation.x=-.22;
    box(0,3.008,5.11,10.43,.206,.214,red,g);
    box(0,4.95,7.35,14.95,3.62,.29,black,g);
    box(0,6.34,7,15,.21,1.61,rock,g).rotation.x=-.31;
    for(let j=-24;j<=24;j++){
      const x=j*.21;
      cyl(x,3.432,5.144,.085,.085,1.17,rock,g,10).rotation.x=pi/2-.22;
      if(j%4===0)box(x,3.12,5.13,.104,.149,.88,wood,g);
      if(j%2===0)box(x,4.98,7.16,.064,2.43,.114,wood,g);
    }
    for(let j=-3;j<=3;j++)box(0,4.94+j*.383,7.13,14.65,.052,.11,dark,g);
    for(const s of [-1,1]){
      box(4.77*s,1.5,5.04,.22,3,.22,red,g);
      block(i%2?(i===1?5.04:-5.04):4.77*s,i%2?4.77*s:(i===0?5.04:-5.04),.22,.22);
    }
  }
  
  for(let i=0;i<20;i++)for(let j=0;j<20;j++){
    const x=i*.5-4.75,z=j*.5-4.75;
    const tile=box(x,-.11+.01*Math.max(Math.abs(x),Math.abs(z)),z,.498,.12,.498,rock);
    if(Math.abs(x)>Math.abs(z))tile.rotation.z=.01*Math.sign(x);else tile.rotation.x=-.01*Math.sign(z);
  }
  box(0,-.052,0,1,.028,1,soot);
  for(let i=-5;i<=5;i++)box(i*.088,-.024,0,.049,.035,.951,iron);
  for(const s of [-1,1]){
    for(let i=0;i<50;i++){
      const o=mesh(new T.TorusGeometry(.052,.012,6,14),brass,3.54*s,.08+i*.063,4.794*s);o.rotation.y=i%2?pi/2:0;
    }
    pot(3.54*s,0,4.794*s,.421,rock);
    for(let i=0;i<49;i++){
      const link=mesh(new T.TorusGeometry(.054,.012,6,14),brass,4.75*s,.085+i*.064,-2.94*s);
      link.rotation.y=i%2?pi/2:0;
    }
    lamp(-4.09*s,2.36,4.99*s,3.3,14);
  }
  light(-1.31,3.42,.71,108,0x92b4d5,12);
  light(3,2.17,4.44,12,0x95b7d2,6);
  for(const s of [-1,1]){
    for(const z of [-3,0,3]){
      const g=group(6.86*s,.34,z);g.rotation.y=-s*pi/2;
      lattice(g,2.67,2.37,false);
      box(0,.124,.184,2.69,.103,.42,wood,g);
    }
  }
  solid(3.78,.56,.38,3.21,1.61,rock).rotation.z=.066;
  for(let i=0;i<13;i++)box(3.71,1.66,.56+(i-6)*.26,.624,.135,.26,dark).rotation.z=.06;
  cord([[3.79,1.64,1],[3.4,2.71,.72],[3.5,3.32,.31],[2.8,3.77,-.3],[2.02,3.88,-.43],[1.12,4.26,-.67]],.073,wood);
  const leaves=tint(paper,0x527048);
  for(let i=0;i<14;i++){
    const x=3.54-rand()*3.9,y=3.65+rand()*1.54,z=rand()*3.67-2;
    cord([[3.5,3.31,.31],[2.85,3.77,-.25],[x+.323,y-.38,z-.31],[x,y,z]],.017+rand()*.018,dark);
    for(let j=0;j<12;j++){
      const X=x+.36*(rand()-.5),Y=y+.244*(rand()-.5),Z=z+.43*(rand()-.5);
      cord([[x,y,z],[X,Y,Z]],.006,dark,undefined,2);
      const o=mesh(new T.OctahedronGeometry(1),leaves,X,Y,Z);
      o.scale.set(.053,.013,.142);o.rotation.set(rand(),rand()*pi,rand());
    }
  }
  for(const x of [-4.17,-1.95])solid(x,-1.9,.083,.083,1.91,wood);
  box(-3.06,1.87,-1.9,2.46,.079,.093,wood);
  for(let j=0;j<3;j++)curtain(-3.83+j*.75,1.23,-1.91,.835,1.29,j?bone:cloth,j);
  block(-3.06,-1.9,2.32,.14);
  pot(-3.68,-.009,-1.51,.622,jade);
  const rain=group(0,0,0,scene),rays=[];
  for(let i=0;i<1100;i++){
    const x=rand()*9.55-4.77,z=rand()*9.55-4.77,y=rand()*6;
    rays.push(x,y,z,x+.026,y+.17,z);
  }
  const lines=k.keep(new T.BufferGeometry());lines.setAttribute('position',new T.Float32BufferAttribute(rays,3));
  rain.add(new T.LineSegments(lines,k.keep(new T.LineBasicMaterial({color:0xc8ddea,transparent:true,opacity:.32}))));

  // Brick lane, pantry and bridal chamber.
  room(7.15,10.54,-13,6,3.12);
  solid(8.49,3.25,.86,2.89,3.14,rock);
  solid(8.88,-13.04,3.54,.22,3.19);solid(7.53,-5.9,.91,8.76,3.2);
  solid(7.47,2,.86,7.99,3.21);solid(8.88,6,3.6,.25,3.6);
  portal(true,10.51,-13,6,-4.14,3.21);
  wardrobe('H8',9.57,-8.69,-1);
  for(let j=0;j<21;j++)for(let i=0;i<18;i++){
    const z=-10.03+i*.456+.227*(j%2);
    box(7.995,.073+j*.146,z,.08+rand()*.039,.139,.45,j%5?rock:black,undefined,.006);
  }
  solid(8.34,-5.99,.73,1.74,1.08,dark);
  pot(8.38,1.08,-6.41,.463,iron);pot(8.29,1.08,-5.61,.59,jade);
  for(let j=0;j<5;j++)box(9.95,.046+j*.089,-2.31,.93,.087,1.58,sack,undefined,.026);
  solid(10,-2.36,.84,1.57,.44,dark);
  for(let i=0;i<4;i++)cord([[10.39,1.46+i*.031,-6],[10.39,1.31+i*.04,-6.31],[10.39,1.5+i*.021,-6.84]],.009,sack);
  lamp(8.44,2.27,-11.94,3.12);lamp(9.79,2.16,-5.97,3.12);
  light(8.89,2.3,-3.22,7,0x89a4c5);
  room(10.56,15.5,-6,4,3.15,wood);
  solid(13,-6.09,5.11,.22,3.21);solid(15.6,-1,.23,10.3,3.26);
  portal(false,4.04,10.5,15.57,13.34,3.21,null);
  wardrobe('H9',14.51,-4.74,-1,true);wardrobe('H10',11.53,.67,1,true);
  wardrobe('H11',14.5,2.86,-1);wardrobe('H12',11.53,2.59);
  // Recessed alcove with a carved return, corded bedding and two tied drapes.
  solid(14.83,.31,1.25,3.47,.527,dark);
  box(14.84,.616,.31,1.22,.181,3.44,sack,undefined,.056);
  for(const z of [-1.38,1.99]){
    solid(14.85,z,1.25,.126,2.68,wood);
    curtain(14.16,1.54,z+(z<0?.39:-.39),.97,2.13,cloth,z).rotation.y=-pi/2;
  }
  box(14.69,2.695,.31,1.6,.184,3.58,red);
  for(let j=0;j<9;j++)box(14.04,2.51,-1.15+j*.377,.102,.301,.269,dark);
  box(14.85,.793,1.51,.84,.173,.41,bone,undefined,.047);
  // A split screen slides off the veil as the lid rises.
  const screen=group(13.08,0,-3.02,scene);
  lattice(screen,1.51,2.23,true);block(13.08,-3.02,1.51,.172,'screen');
  for(const s of [-1,1]){
    const x=13.08+s*.91;
    curtain(x,1.6,-3.33,.67,3,cloth,s);
    cord([[x-.17,1.14,-3.24],[x,1.06,-3.12],[x+.21,1.12,-3.22]],.018,brass);
    block(x,-3.32,.39,.22);
  }
  box(13.08,3.04,-3.29,3.09,.163,.166,red);
  curtain(13.19,1.58,-5.89,1.88,2.59,black);
  curtain(13.31,1.79,-5.71,1.67,2.08,cloth);
  box(13.19,2.07,-5.633,.762,.816,.27,red);
  writing('囍',.69,.73,13.19,2.07,-5.49,undefined,'#e7b35d');
  bench(12.64,-2.14,1.86,.754,.82,wood,'sewing');
  // A thin coat of indigo over elm. Rubbed rails expose the wood at the corners.
  const lacquer=standard(0x1d2d42,{normalMap:wood.normalMap,roughnessMap:wood.roughnessMap,
    normalScale:new T.Vector2(.41,.41),roughness:.56,emissive:0x141f2e,emissiveMap:wood.map});
  lacquer.userData.size=.86;
  const rub=tint(wood,0xb49b75,.71),patina=tint(brass,0xb38953,.74);
  box(12.89,.973,-2.117,.58,.298,.432,lacquer,undefined,.012);
  box(12.89,1.117,-2.117,.584,.012,.434,soot);
  box(12.89,1.123,-2.117,.56,.006,.408,lacquer);
  box(12.89,1.127,-2.117,.515,.004,.364,dark);
  const lid=group(12.89,1.122,-2.34,scene);
  box(0,.036,.227,.6,.084,.464,lacquer,lid,.012);
  box(0,-.007,.227,.575,.006,.439,rub,lid);
  box(0,-.011,.227,.557,.009,.42,lacquer,lid);
  for(const s of [-1,1]){
    const x=12.89+.228*s;
    box(x,.974,-2.117,.028,.304,.441,patina);
    box(.228*s,.036,.227,.029,.09,.47,patina,lid);
    box(.175*s,-.017,.041,.057,.008,.074,patina,lid);
    cyl(12.89+.175*s,1.122,-2.34,.012,.012,.075,patina).rotation.z=pi/2;
    for(const y of [.863,1.08])cyl(x,y,-1.895,.005,.006,.007,brass).rotation.x=pi/2;
    for(let i=0;i<7;i++){
      const len=.008+.048*rand();
      box(12.89+s*(.278-len/2),1.109-.039*rand(),-1.9007,len,.001+rand()*.002,.001,rub);
    }
  }
  box(0,.011,.461,.068,.102,.017,patina,lid);
  box(12.89,1.074,-1.895,.077,.059,.012,patina);
  cyl(12.89,1.075,-1.876,.011,.014,.033,brass).rotation.x=pi/2;
  box(12.89,.963,-1.898,.237,.069,.005,tint(paper,0xc9ac7e)).rotation.z=-.024;
  writing('沈玉娘',.189,.054,12.89,.963,-1.894,undefined,'#412c20').rotation.z=-.024;
  const seal=group(12.89,1.12,-2.1,scene);
  const liftCord=group(12.89,1.289,-2.1,scene);
  cyl(0,.5,0,.005,.006,1,cloth,liftCord,8);
  box(0,.036,0,.164,.075,.132,jade,seal);cyl(0,.114,0,.044,.051,.094,brass,seal);
  const dyes=[0x978874,0x783937,0x898661,0x535e69,0x926448];
  const floss=k.canvas(128,512,(ctx,w,h)=>{
    for(let y=0;y<h;y++){
      const v=Math.round(207+33*sin(tau*y/8)+12*rand());
      ctx.fillStyle='rgb('+v+','+v+','+v+')';
      ctx.fillRect(0,y,w,1);
    }
  });
  dyes.forEach((color,j)=>{
    const x=11.91+j*.124,z=-2.29+.026*sin(4*j),h=.157+.013*sin(2*j);
    const dye=standard(color,{map:floss,roughness:.91}),wrap=[];
    cyl(x,.82+h/2+.012,z,.027,.027,h+.024,rub);
    for(const y of [.827,.837+h])cyl(x,y,z,.048,.048,.013,rub);
    cyl(x,.845+h,z,.011,.011,.003,soot);
    for(let i=0;i<=80;i++){
      const t=i/80,r=.038+.004*sin(pi*t)+.0006*sin(17*t+j)-.00038*Math.cos(pi*i/2);
      wrap.push(new T.Vector2(r,h*t));
    }
    mesh(new T.LatheGeometry(wrap,28),dye,x,.832,z);
    cord([[x-.033,.848,z+.022],[x,.83+h*.44,z+.042],[x+.037,.817+h,z+.016]],.0014,dye);
    contact(x,.82,z,.154,.154);
  });
  box(12.17,.84,-1.961,.376,.04,.057,sack);
  for(let j=0;j<20;j++)box(12.01+j*.017,.832,-2.022,.009,.019,.089,bone);
  cyl(12.45,.833,-2.09,.007,.009,.293,brass).rotation.z=1.22;
  const mirror=mesh(new T.CircleGeometry(.344,48),tint(slate,0xb5beae,.13),14.122,1.61,-2.32);
  mirror.rotation.y=-.74;
  mesh(new T.TorusGeometry(.348,.035,9,42),brass,0,0,0,mirror);
  box(14.12,1.16,-2.36,.074,2.32,.063,dark);
  const rack=group(10.684,1.46,-1.16);
  box(0,0,0,.14,1.21,1.61,wood,rack);
  for(let i=0;i<7;i++)cord([[.064,.48,-.63+i*.193],[.12,-.02,-.51+i*.188],[.10,-.32,-.60+i*.194]],.011,i%2?red:sack,rack);
  lamp(11.97,2.22,-1.87,3.15,6);lamp(13.91,2.21,3.31,3.15,7);
  light(13.53,1.94,-3.21,6,0xffb894,3.4);light(13.24,2.55,-5.34,7,0xff4321,3.4);
  light(13.46,2.54,.82,6,0x87acbd,5);
  // Crooked alley behind the pantry.
  room(7.13,15.55,4.15,12,3.48);
  solid(15.57,8,.28,8.35,4);solid(8.004,11.98,2.07,.31,4);solid(12.856,11.98,5.63,.31,4);
  solid(9.54,11.98,1.01,.31,.75,rock);
  box(9.54,3.22,11.98,1.01,1.56,.31,rock);
  box(9.54,1.935,11.98,1.01,.52,.31,rock);
  for(const x of [9.209,9.427,9.66,9.877])box(x,1.232,11.97,.037,1,.06,iron);
  box(8.07,2.56,13.8,6.38,.25,3.96,dark);
  box(8.29,-.758,14.33,6.67,.36,5.04,rock);
  box(8.11,1,16.26,6.34,4,.41,rock);
  box(11.14,1,14.07,.31,4,4.18,rock);solid(7.04,11,.26,2.17,4);
  solid(11.01,5.43,.91,2.66,3.51);solid(12.03,6.21,1.28,1.11,3.54);
  for(let i=0;i<8;i++)box(11.86,.156+i*.319,8.61-i*.243,1.57,.316+i*.638,.251,rock);
  block(11.86,7.78,1.57,1.95);
  solid(13.69,10.71,3.54,.34,3.48,rock).rotation.y=.094;
  wardrobe('H13',14.54,6.01,-1);wardrobe('H14',8.09,10.81);
  for(const x of [9.33,10.36]){
    solid(x,6.86,.95,.91,.91,dark);parcel(x,.91,6.86,.88,.72,.51);
    for(const d of [-.34,.34])box(x+d,.451,7.331,.076,.94,.063,wood);
    writing('渡',.19,.249,x,.54,7.329,undefined,'#34231a','#d5ac68').rotation.z=x;
    cord([[x+.27,.91,7.326],[x+.19,.68,7.33],[x+.25,.53,7.33],[x+.183,.27,7.33]],.008,soot);
  }
  cyl(8.01,2.34,6.4,.092,.098,2.37,iron);
  for(let i=0;i<6;i++)box(8.03,.05+i*.097,6.41,.64,.094,.6,rock);
  // Arched opening cut through the inner alley return.
  for(const s of [-1,1])box(9.54+s*.616,.69,11.76,.217,1.38,.52,rock);
  for(let j=0;j<13;j++){
    const a=j*Math.PI/12;
    box(9.54+.617*Math.cos(a),1.36+.617*Math.sin(a),11.76,.242,.194,.54,rock).rotation.z=a;
  }
  lamp(13.92,2.31,8.85,3.48);lamp(7.66,2.28,7.23,3.48);
  light(10.18,2.66,9.32,9,0x879fae);
  lamp(-4.94,2.2,8.38,3.18);lamp(-6.24,2.12,-7.41,3.18);
  lamp(1.34,2.26,9.13,3.18);
  const sluice=river(k,{solid,room,rock,light,lamp,block,soot,glow});
  const flood=group(0,0,0,scene),wet=tint(slate,0x32424d,.17);
  wet.transparent=true;wet.opacity=.49;wet.depthWrite=false;
  for(const [x,z,w,d] of [[-10,8,8,8],[-11.5,-2.5,3,13],[-8.5,-7.25,3,1.72],[-3.5,-6.58,7,2.78]])
    box(x,-.005,z,w,.01,d,wet,flood);
  cord([[-10.025,0,1.42],[-10.025,.457,1.38],[-10.114,1.302,1.5]],.012,blue);
  // A returning seam follows the shutter jamb.
  const thread=group(13.08,1.19,-3.45,scene);
  cord([[-.98,0,0],[0,-.53,.03],[.99,0,0]],.009,red,thread);
  const beads=group(0,0,0,scene);
  for(let j=0;j<9;j++)mesh(new T.SphereGeometry(.013,8,6),basic(0x7aacc5),-10.155,0,1.4,beads).scale.y=2;
  // Fixed light budget to avoid shader churn when crossing cells.
  const pool=Array.from({length:7},()=>{const l=new T.PointLight();scene.add(l);return l;});
  function sync(s){
    for(const b of walls)if(b.id in gates)b.open=s.doors[b.id]==='open';
    for(const [key,g] of Object.entries(gates))g.visible=s.doors[key]!=='open';
    const t=(s.tick-s.sealAt)/30;
    screen.position.x=13.08+(s.seal?Math.min(1,t*2)*1.66:0);
    walls.find(b=>b.id==='screen').x=screen.position.x;
    const leaf=walls.find(b=>b.id==='sluice');
    leaf.x=-.415-(s.gate?2.14*Math.min(1,(s.tick-s.gateAt)/36):0);
  }
  function present(s,p,t){
    sync(s);
    const age=s.seal?(s.tick-s.sealAt)/30:0;
    thread.visible=age>2&&age<6;thread.scale.y=Math.max(.01,1-(age-3)/2.9);
    raw.visible=!s.rubbing;rubbing.visible=s.rubbing;stamp.visible=s.restoredName;
    liftCord.visible=seal.visible=age>0&&age<2;
    seal.position.x=12.89-Math.min(age,.64)*.54;
    seal.position.y=1.121+Math.min(age,.64)*.34+Math.max(0,age-1.46)*3.2;
    liftCord.position.copy(seal.position);liftCord.position.y+=.155;
    liftCord.scale.y=3.16-liftCord.position.y;
    lid.rotation.x=-2.93*Math.min(1,age*3);
    flood.position.y=s.rubbing?.02*Math.min(1,(s.tick-s.readAt)/90):-.06;
    beads.visible=s.seal;beads.children.forEach((b,i)=>b.position.y=(t*.46+i*.153)%1.28);
    rain.position.y=-(t*6%1);
    sluice(s,t);
    for(const l of sources)l.dist=Math.hypot(l.x-p.x,l.z-p.z);
    sources.sort((a,b)=>a.dist-b.dist);
    pool.forEach((l,i)=>{
      const a=sources[i];l.position.set(a.x,a.y,a.z);l.color.set(a.color);
      l.intensity=a.power*(1+.026*sin(13*t+a.x));l.distance=a.range;
    });
  }
  return {sync,present};
}
