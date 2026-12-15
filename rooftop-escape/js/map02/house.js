import {compound} from './compound.js';
import {ticketTable} from './table.js';

export function buildHouse(k){
  const {T,scene,group,mesh,box,cyl,cord,contact,writing,standard,basic,tint,wood,red,lime,slate,dark,brass,iron,paper}=k;
  const walls=[],covers=[],lights=[],pi=Math.PI;
  const block=(x,z,w,d,id)=>walls.push({x,z,w,d,id});
  const plaster=tint(lime,0x9bafbd),cloth=tint(paper,0x78251b),sack=tint(paper,0xa98659),black=tint(wood,0x475461);
  const flame=basic(0xffdd91),glow=standard(0xffb45d,{map:paper.map,emissive:0xff8127,emissiveMap:paper.map,emissiveIntensity:1.8});
  function wall(x,z,w,d,m=lime){
    box(x,1.375,z,w,2.75,d,m,undefined,0);block(x,z,w,d);
  }
  function point(x,y,z,power,color=0xffb774,end=3.8){
    const l=new T.PointLight(color,power,end,2);scene.add(l);l.position.set(x,y,z);
    lights.push([l,power]);return l;
  }
  function lantern(x,y,z,power){
    const g=group(x,y,z);
    cyl(0,(2.75-y+.25)/2,0,.009,.009,2.75-y-.25,iron,g);
    cyl(0,0,0,.143,.143,.413,glow,g,40).castShadow=false;
    for(let i=-5;i<=5;i++)cyl(0,i*.041,0,.145,.145,.005,sack,g,40);
    for(const a of [-1,1]){
      cyl(0,a*.226,0,.148,.148,.045,dark,g);
      cyl(0,a*.254,0,.097,.097,.024,brass,g);
    }
    for(let i=0;i<8;i++)cyl(.144*Math.cos(i*pi/4),0,.144*Math.sin(i*pi/4),.006,.006,.42,dark,g);
    cyl(0,-.349,0,.016,.027,.166,cloth,g);
    writing('渡',.139,.161,0,.001,.149,g);
    return point(x,y-.12,z,power);
  }
  function parcel(x,y,z,w,d,h,parent){
    box(x,y+h/2,z,w,h,d,sack,parent,.036);
    for(const a of [-1,1])box(x+w*.29*a,y+h/2,z,.013,h+.008,d+.008,black,parent);
    box(x,y+h/2,z,w+.006,h+.011,.012,dark,parent);
    cord([[x-.04,y+h,z],[x-.08,y+h+.036,z+.022],[x,y+h,z],[x+.061,y+h+.018,z-.026]],.006,dark,parent);
  }
  function curtain(x,y,z,w,h,m,phase=0){
    const geo=new T.PlaneGeometry(w,h,44,18),p=geo.attributes.position;
    for(let j=0;j<p.count;j++){
      const t=p.getY(j)/h+.5,f=p.getX(j)/w;
      p.setXYZ(j,p.getX(j)*(1-.29*t)+.045*Math.sin(6*t+phase),
        p.getY(j)+.024*Math.sin(f*24+phase),.029*Math.sin(26*f+phase+2*t)+.011*Math.sin(63*f)+.07*(1-t));
    }
    m.side=T.DoubleSide;geo.computeVertexNormals();return mesh(geo,m,x,y,z);
  }
  function wardrobe(id,x,z,side=1,hinge=false){
    // Front faces east. Two 24 mm clear slots between the sliding leaves.
    const body=group(x,0,z);body.rotation.y=side*pi/2;
    box(0,1.15,-.802,1.46,2.3,.08,black,body);
    for(const s of [-1,1]){
      box(s*.701,1.15,-.41,.094,2.3,.84,dark,body);
      box(s*.67,1.15,0,.088,2.3,.1,wood,body);
    }
    for(const y of [.082,2.24,2.35])box(0,y,-.395,1.57,.108,.94,dark,body);
    contact(0,0,-.32,2.4,1.97,body);
    const doors=[];
    for(const side of [-1,1]){
      const leaf=group(x,0,z,scene);leaf.rotation.y=body.rotation.y;
      const pivot=group(hinge?side*.626:0,0,0,leaf);
      const panel=group(side*(hinge?-.313:.313),0,0,pivot);doors.push(hinge?pivot:panel);
      for(const [lo,hi] of [[.14,1.55],[1.574,1.608],[1.632,2.19]]){
        box(0,(lo+hi)/2,0,.626,hi-lo,.048,dark,panel);
      }
      for(const a of [-1,1]){
        box(a*.275,.847,.038,.042,1.39,.045,wood,panel);
        box(a*.275,1.91,.038,.042,.55,.045,wood,panel);
      }
      for(const y of [.2,.58,1.49,1.69,2.14])box(0,y,.039,.55,.05,.04,wood,panel);
      cyl(-side*.19,1.24,.064,.073,.073,.017,brass,panel).rotation.x=pi/2;
      mesh(new T.TorusGeometry(.047,.008,8,24),brass,-side*.189,1.178,.093,panel);
    }
    covers.push({id,x,z,doors,side,hinge});block(x-side*.395,z,.92,1.5,id);
  }
  function lattice(g,w,h,screen){
    const face=screen?tint(paper,0xa98564):black;
    if(screen){face.emissive.set(0x612706);face.emissiveMap=paper.map;}
    box(0,h/2,0,w,h,.044,face,g);
    for(const a of [-1,1]){
      box(a*(w/2-.035),h/2,0,.075,h,.134,dark,g);
      for(let i=1;i<8;i++)box(w*(i/8-.5),h*.639,a*.046,.023,h*.68,.038,dark,g);
      for(let i=0;i<7;i++)box(0,h*(.32+i*.107),a*.047,w,.027,.038,dark,g);
      box(0,h*.154,a*.048,w,.64,.06,dark,g);
      box(0,h*.153,a*.083,w-.23,.42,.022,wood,g);
      for(const y of [.075,h-.052,h*.3])box(0,y,a*.065,w,.074,.072,wood,g);
    }
  }
  // Office envelope and an overlapping head over the only open portal.
  wall(-14.15,8,.3,8.6);wall(-5.85,6.2,.3,5);wall(-5.85,11.3,.3,2);box(-5.85,2.54,9.5,.3,.43,1.61,dark);wall(-10,12.15,8,.3);
  wall(-13.4,3.85,1.2,.3);wall(-8.6,3.85,5.2,.3);
  box(-12,2.54,3.85,1.61,.43,.3,wood);
  box(-10,2.86,8,8.56,.22,8.5,dark);
  box(-10,-.135,8,8.4,.24,8.5,black);
  for(let j=0;j<34;j++){
    const x=-14+(j+.5)*8/34;
    box(x,-.04,8,.233,.08,8.04,j%5?dark:wood);
    if(j%5===1)box(x,2.65,8,.135,.2,8.06,dark);
    for(const z of [4.34,7.5,11.65])cyl(x,.0005,z,.008,.008,.002,iron,undefined,8);
  }
  for(const z of [4.16,7.43,10.9])box(-10,2.47,z,8,.23,.196,dark);
  for(const x of [-12.86,-11.14,-6.16])box(x,1.25,4.014,.14,2.5,.13,dark);
  const screen=group(-12,0,4.112,scene);lattice(screen,1.61,2.316,true);
  box(.608,1.119,.085,.062,.274,.048,brass,screen);
  const track=tint(iron,0x645449,.86);
  track.roughnessMap=null;
  for(const y of [.024,2.34]){
    box(-11.18,y,4.11,3.418,.044,.194,track);
    for(const x of [-12.88,-9.48])box(x,y+.034,4.112,.08,.138,.21,brass);
  }
  box(-12,.014,3.93,1.62,.068,.58,wood);
  for(const x of [-12.98,-11.017])writing(x<-12?'夜雨孤舟渡':'歸人莫問名',.156,1.34,x,1.46,4.024,undefined,'#28150f','#862d1d');
  // Ticket window, counter, hinged return flap and bundles left on the stair.
  const window=group(-8.95,.62,4.315);lattice(window,2.63,1.55,false);
  box(0,.576,.12,2.25,.466,.1,black,window);
  box(0,.349,.247,2.88,.077,.53,wood,window);
  const flap=group(-8.95,1.38,4.428,scene);
  box(0,0,.181,2.39,.067,.42,oak(),flap);
  for(const x of [-10.17,-7.73]){
    box(x,.49,4.51,.098,.98,.124,dark);
    box(x,1.23,4.305,.105,2.46,.145,wood);
    box(x,1.9,4.158,.107,.109,.316,dark);
  }
  box(0,1.576,.089,1.83,.32,.12,dark,window);
  writing('沈記渡口',1.42,.26,0,1.566,.154,window,'#d1ac69');
  function oak(){return tint(wood,0x8795a5);}
  block(-8.95,4.44,2.83,.83);
  for(let i=0;i<7;i++)box(-6.74,.14*i+.075,7.52-.39*i,1.37,.15+i*.28,.4,dark);
  block(-6.74,6.28,1.44,2.96);
  parcel(-6.7,.43,7.13,.88,.37,.52);
  parcel(-6.89,.71,6.74,.66,.36,.7);
  for(let j=0;j<3;j++)parcel(-6.73,1.83+j*.254,5.19,1.13,.38,.247);
  for(const x of [-9.54,-10.46]){
    const d=group(x,0,11.88);d.rotation.y=pi;lattice(d,.92,2.39,false);
  }
  block(-10,11.87,1.92,.28,'D0');
  // Fasten the end links to the two leaves of the locked office door.
  for(const x of [-10.56,-9.435]){
    box(x,1.28,11.81,.71,.137,.104,wood);
    cyl(x,1.28,11.73,.024,.024,.16,iron).rotation.x=pi/2;
    cyl(x,1.28,11.648,.061,.061,.016,brass).rotation.x=pi/2;
  }
  for(let j=0;j<26;j++){
    const link=mesh(new T.TorusGeometry(.047,.009,6,16),iron,-10.56+j*.045,1.28-.22*Math.sin(j*pi/25),11.684);
    link.rotation.x=j%2?1.24:0;
  }
  const d6=group(-6.14,0,9.5,scene);d6.rotation.y=-pi/2;lattice(d6,1.47,2.31,false);
  box(0,1.18,.145,1.81,.126,.127,wood,d6);block(-6.14,9.5,.43,1.83,'D6');
  wardrobe('H1',-13.08,6.45);
  for(const z of [5.43,7.46])curtain(-12.98,1.31,z,.585,2.29,cloth,z).rotation.y=pi/2;
  // Battered storage bench and wall notices.
  block(-13.56,9.7,.84,3);
  box(-13.57,.42,9.7,.82,.84,2.95,dark);
  for(let j=0;j<4;j++)parcel(-13.52,.84,8.75+j*.63,.566,.51,.27+.12*(j%3));
  for(let j=0;j<4;j++)writing(['渡船','夜渡加錢','五月','水漲停航'][j],.169,.47,-10.873+j*.194,1.69-j*.07,4.019+j*.001,undefined,'#371911','#b69b66').rotation.z=.065*Math.sin(j*8);
  block(-10,6.34,2.78,1.055,'table');
  const lift=ticketTable(k);
  const lamp=lantern(-10.96,1.966,6.09,5.9);
  const pool=new T.SpotLight(0xffbf80,4.8,3.15,1.17,.65,2);
  pool.position.set(-10.93,1.67,6.09);pool.target.position.set(-10,.84,6.5);
  pool.castShadow=true;pool.shadow.mapSize.set(512,512);pool.shadow.normalBias=.004;
  pool.shadow.bias=-.00022;pool.shadow.camera.near=.09;scene.add(pool,pool.target);
  point(-7.2,2.04,8.24,2.17,0xa5bacc,5.9);
  point(-12.84,1.95,8.34,1.65,0x89a2bf,5.3);
  point(-7.96,1.42,4.768,1.04);
  for(const [x,h] of [[-7.84,.26],[-8.01,.185],[-8.145,.282]]){
    cyl(x,1.01+h/2,4.759,.039,.042,h,cloth);
    cyl(x,1.032+h,4.759,.002,.015,.052,flame);
  }
  // West run, full masonry behind recessed rain shutters.
  for(const x of [-13.15,-9.85]){
    if(x>-10){
      wall(x,-8.65,.3,.8,plaster);wall(x,-6.26,.3,.685,plaster);
      box(x,2.54,-7.42,.3,.44,1.67,wood);
    }else wall(x,-7.42,.3,3.25,plaster);
    for(const z of [-4.17,-.92,2.33])wall(x,z,.3,3.25,plaster);
  }wall(-11.5,-9.15,3,.3);
  box(-11.5,2.85,-2.5,3.48,.21,13.6,dark);box(-11.5,-.122,-2.5,3.48,.22,13.6,black);
  for(let j=0;j<24;j++){
    const z=3.72-j*.55;
    for(let i=0;i<3;i++)box(-12.5+i,-.041,z,.998,.081,.546,slate,undefined,.006);
    if(j%3===0)box(-11.5,2.61,z,3,.28,.154,dark);
  }
  wardrobe('H2',-12.11,1.853);
  function shelf(x,z,w,d){
    block(x,z,w,d);
    for(const side of [-1,1]){
      box(x,1.19,z+side*(d/2-.036),w,2.38,.072,dark);
      box(x+(x<-11.5?1:-1)*(w/2-.03),1.19,z+side*(d/2-.05),.072,2.38,.103,wood);
    }
    box(x+(x<-11.5?-.33:.33),1.184,z,w-.66,2.368,d-.06,dark);
    const edge=x<-11.5?1:-1;
    for(let j=0;j<5;j++){
      const y=.13+j*.49;
      box(x,y,z,w,.064,d,wood);
      if(j===3){
        const jar=tint(slate,0x769196,.54);
        for(let a=-1;a<=1;a++){
          const xj=x+edge*(w/2-.334),zj=z+a*.344;
          const profile=[[0,0],[.082,0],[.13,.123],[.128,.206],[.108,.25],[.07,.268],[.069,.286],[.077,.29],[.077,.306],[.064,.31],[.058,.27],[.096,.23],[.082,.06],[0,.044]];
          mesh(new T.LatheGeometry(profile.map(pt=>new T.Vector2(...pt)),32),jar,xj,y+.032,zj);
          contact(xj,y+.032,zj,.42,.39);
          if(a!==1)cyl(xj,y+.341,zj,.069,.065,.038,dark);
        }
      }
      if(j%2===0)for(let a=-1;a<=1;a++)parcel(x+edge*(w/2-.34),y+.032,z+a*d*.287,.49,d*.221,.305+a*.061);
    }
  }
  shelf(-12.325,-.315,1.35,1.59);
  shelf(-10.675,-3.65,1.35,2.48);
  shelf(-12.325,-7.42,1.35,1.84);
  // Scroll the rain in the direction of the drops, behind both sets of slats.
  const rain=k.canvas(1024,512,(c,w,h)=>{
    c.fillStyle='#0b1014';c.fillRect(0,0,w,h);
    let seed=231;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    for(let i=0;i<780;i++){
      const x=random()*w,y=random()*h,len=8+random()*31;
      c.strokeStyle=i%7?'#5c839e44':'#9ab4c969';
      c.beginPath();c.moveTo(x,y);c.lineTo(x-len*.25,y+len);c.stroke();
    }
  });
  rain.wrapS=rain.wrapT=T.RepeatWrapping;
  const seam=basic(0xffffff,{map:rain,toneMapped:false});
  const sill=tint(wood,0x83939c,.67);
  const rim=basic(0x56758b,{transparent:true,depthWrite:false,map:k.canvas(8,128,(c,w,h)=>{
    const glint=c.createLinearGradient(0,0,0,h);
    glint.addColorStop(0,'#fff0');glint.addColorStop(.74,'#fffb');glint.addColorStop(1,'#fff0');
    c.fillStyle=glint;c.fillRect(0,0,w,h);
  })});
  for(const z of [1.13,-5.98]){
    const shutter=group(-10.052,1.581,z);shutter.rotation.y=-pi/2;
    box(0,0,0,2.48,1.34,.064,black,shutter);
    for(const y of [-.69,.69])box(0,y,.061,2.57,.088,.194,y<0?sill:wood,shutter);
    mesh(new T.PlaneGeometry(2.42,1.32),seam,0,0,.041,shutter);
    for(let j=-11;j<=11;j++){
      const width=.09+.004*Math.sin(j*17);
      const slat=box(j*.105,0,.082,width,1.32,.036,dark,shutter);
      slat.rotation.y=.102*Math.sin(j*3.71);slat.rotation.z=.004*Math.sin(j*5);
      // Broken, cool reflections on the lower bevel where rain gathers.
      const length=.28+.17*Math.cos(j*13.7);
      mesh(new T.PlaneGeometry(.0026,length),rim,-width/2+.003,-.64+length/2,.0182,slat);
    }
    for(const a of [-1,1]){
      box(a*1.219,0,.081,.072,1.37,.121,wood,shutter);
      box(0,a*.416,.135,2.46,.055,.039,dark,shutter);
      for(let j=-4;j<=4;j++)cyl(j*.244,a*.416,.157,.009,.009,.011,iron,shutter).rotation.x=pi/2;
    }
    const charm=writing('平安',.102,.236,-.65,.01,.132,shutter,'#661e12','#bf9866');
    charm.rotation.z=-.16;
    point(-9.78,1.24,z,1.15,0xa3bcd2,3.55);
  }
  const rainLight=point(-11.67,1.83,-2.37,2.1,0xa7becb,3.25);
  lantern(-10.87,2.02,3.19,5.2);
  lantern(-12.54,2.02,-4.43,4.2);
  lantern(-10.83,1.9,-8.37,3.7);
  for(let j=0;j<6;j++){
    const stick=cyl(-12.84+j*.052,1.13,-5.44-j*.172,.024,.035,2.29,wood);
    stick.rotation.x=.17;stick.rotation.z=.082;
  }
  block(-12.785,-5.93,.424,1.37);
  cord([[-13,2.34,-2.35],[-12.45,2.17,-2.22],[-11.63,2.138,-2.23],[-10,2.4,-2.35]],.012,black);
  for(let j=0;j<2;j++){
    const x=-10.43-j*.64,y=1.514-j*.096;
    const m=tint(paper,j?0x7c6744:0x514941,.61);
    curtain(x,y,-2.304,.66,1.4,m,j);
    curtain(x,y+.426,-2.207,.79,.485,m,j);
    box(x+.12,y-.27,-2.174,.147,.216,.014,sack).rotation.z=.14;
  }
  block(-10.81,-2.27,1.58,.26);
  writing('水府平安',.146,.61,-11.333,1.62,-2.101,undefined,'#852410','#ca9639').rotation.z=-.15;
  const end=group(-11.43,0,-8.89);lattice(end,1.79,2.43,false);block(-11.43,-8.89,1.85,.24);
  box(0,1.23,.13,2.08,.131,.128,dark,end);
  // Low reflected light on the inside edge of the eye slots.
  const bounce=point(-13.48,1.56,6.42,.186,0xe6ad86,.92);
  const wing=compound(k,{walls,block,wardrobe,curtain,lattice,parcel,d6,glow,cloth,black,sack});
  k.batch();
  function animate(t,age,openness,cover,hiddenTime){
    const response=cover&&hiddenTime>.96?Math.sin((hiddenTime-.96)*15)*Math.exp(-3*(hiddenTime-.96)):0;
    flap.rotation.x=-.31-.37*response;
    if(cover)bounce.position.set(cover.x-.44,1.52,cover.z-.23);
    rain.offset.set(t*.102,t*.75);
    screen.position.x=-12+1.69*openness;lift(age);
    for(const [i,[l,p]] of lights.entries()){
      const pulse=1+.022*Math.sin(t*8+i*2.3)+.018*Math.sin(t*14+i*7);
      l.intensity=p*pulse*(l===lamp?1-.09*Math.max(0,1-Math.abs(age-1.2)*4):1);
    }
    pool.intensity=lamp.intensity*.814;
    rainLight.intensity=2.1+.04*Math.sin(t*6);
  }
  return {walls,covers,animate,screen,...wing};
}
