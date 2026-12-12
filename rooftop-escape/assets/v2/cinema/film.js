// Shot durations and sound offsets in seconds. Only the active reel owns decoded images.
function reel(plates,cast,list){
  let duration=0;
  const shots=list.map(([name,length,cues,clock])=>{
    const start=duration;
    duration+=length;
    return {name,start,end:duration,cues,clock};
  });
  return {plates,cast,shots,duration};
}
const school='prologue_1',lab='prologue_2',hall='prologue_4',dark='ch_f3_labs';
const roof='ch_f7_rooftop',security='ch_f2_cctv',breach='ch_f5_quarantine';
const steps=Array.from({length:10},(_,i)=>[.28*i,'pstepRun',.25+i%2*.17]);
export const REELS={
  night:reel([school,lab,hall,dark],['park','run','duck','girl','walk','flight'],[
    ['chain',4,[[0,'thunder',.36],[1.7,'clang',.52],[2.5,'clunk',.4]],'22:00'],
    ['park',3.6,[[0,'alarm',.28],[.66,'scream',.48,.85]],'23:12'],
    ['rush',3.4,steps,'23:20'],
    ['black',3.3,[[.45,'rumble',.45],[1.2,'clunk',.65],[2,'heart',.43]],'23:36'],
    ['wake',3.7,[[0,'breath',.65],[1,'heart',.45],[2.4,'pstepSneak',.52]]],
    ['call',4,[[0,'radio',.66],[1,'buzz',.12]] ,'JI-WOO'],
    ['brief',4,[[0,'chopper',.46],[2,'thunder',.26]],'00:00'],
  ]),
  day:reel([],['bot','run'],[
    ['spill',4,[[0,'ding',.5],[1,'pop',.48],[2,'happyAlarm',.35]]],
    ['bots',3.6,[[0,'servo',.45],[.8,'boing',.5],[2,'beep',.46]]],
    ['drone',4.6,[[0,'radio',.45],[1,'whir',.4],[2.6,'ding',.52]]]
  ]),
  c2:reel([security,dark],['push','girl','run'],[
    ['security',2.8,[[0,'creak',.5],[.9,'clunk',.48],[1.6,'buzz',.28]]],
    ['tape',3,[[0,'radio',.35],...steps.slice(1)]],
    ['card',3.5,[[0,'buzz',.25],[.65,'click',.55],[1.65,'clunk',.44]]]
  ]),
  c3:reel([dark],['walk'],[
    ['lever',2.6,[[.55,'creak',.42],[1.28,'clunk',.6],[1.4,'pickup',.29]]],
    ['gate',3.1,[[0,'rumble',.55],[.5,'clang',.5],[1.1,'clang',.35],[2.2,'pstepWalk',.4]]],
    ['torch',3.5,[[.25,'click',.6],[1.6,'pstepSneak',.4],[2.4,'breath',.32]]]
  ]),
  c4:reel([breach,lab],['fall','hide'],[
    ['glass',3,[[.75,'glass',.6],[1,'clang',.25,1.9],[1.4,'glass',.26,1.4]]],
    ['fold',3.4,[[0,'zstep',.6,.7],[.7,'alarm',.3],[1.9,'clunk',.45]]],
    ['hide',3.6,[[0,'breath',.6],[1.6,'heart',.6],[2.65,'heart',.48]]]
  ]),
  c5:reel([roof,school],['push','flight'],[
    ['roof',2.9,[[0,'clunk',.42],[.45,'creak',.38],[.7,'wind',.63],[1,'thunder',.32]]],
    ['flight',3,[[0,'chopper',.68],[1.2,'rumble',.28]]],
    ['beam',3.9,[[0,'chopper',.35],[.35,'radio',.65]]]
  ])
};
const unit=x=>Math.min(1,Math.max(x,0));
const ease=x=>unit(x)**2*(3-2*unit(x));
const tau=Math.PI*2;

// Each WebP holds twenty poses baked from the school's GLB rigs in five columns.
// Coordinates are in picture space, with the actor origin at ground level.
export function paintFilm(canvas,images,name,t,p){
  const c=canvas.getContext('2d'),sin=Math.sin,cos=Math.cos;
  const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  function oval(x,y,w,h,col){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=col;c.fill();
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    rect(x-r,y-r,2*r,2*r,g);
  }
  function line(x,y,u,v,width,col){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=width;c.strokeStyle=col;c.stroke();
  }
  function metal(x,y,w,h,light='#6e797c',shade='#171c21'){
    const g=c.createLinearGradient(x,y,x,y+h);
    g.addColorStop(0,light);g.addColorStop(.16,'#364348');g.addColorStop(1,shade);
    rect(x,y,w,h,g);
  }
  function room(day=false){
    rect(0,0,960,540,day?'#b9e4ed':'#29404b');
    for(let i=0;i<9;i++){
      rect(i*122-40,60,109,216,day?'#f6fff2':'#14232b');
      rect(i*122-40,115,110,5,day?'#89bfca':'#11191e');
      line(480,285,i*245-480,540,2,'#1b333c65');
    }
    glow(470,150,470,day?'#fff9ca':'#bc957455');
  }
  function plate(key,z=1.05,x=.5,y=.5){
    const im=images[key];
    if(!im){room();return;}
    const scale=Math.max(960/im.width,540/im.height)*z;
    const w=im.width*scale,h=im.height*scale;
    c.drawImage(im,(960-w)*x,(540-h)*y,w,h);
  }
  function silhouette(phase){
    const stride=sin(phase*tau)*.14;
    oval(0,-.82,.077,.1,'#101720');
    line(0,-.73,0,-.41,.18,'#101720');
    for(const d of [-1,1]){
      line(0,-.45,d*(.06+stride),-.04,.077,'#101720');
      line(d*.08,-.7,d*(.12-stride),-.38,.055,'#101720');
    }
  }
  function actor(key,x,y,h,phase,angle=0,flip=1){
    const im=images[key],f=Math.floor(unit(phase)*19.999),air=key==='flight';
    c.save();c.translate(x,y);c.rotate(angle);c.scale(flip,1);
    if(!air)oval(0,-h*.047,h*.23,h*.035,'#01050980');
    if(im){
      const w=im.width/5,b=im.height/4,a=h*w/b;
      c.drawImage(im,f%5*w,Math.floor(f/5)*b,w,b,-a/2,-h,a,h);
    }else if(!air){
      c.scale(h,h);silhouette(phase);
    }else{
      oval(0,-h*.4,h*.44,h*.15,'#111b20');line(-h*.8,-h*.5,0,-h*.4,h*.07,'#111b20');
      line(-h*.6,-h*.63,h*.6,-h*.63,3,'#111b20');
    }
    c.restore();
  }
  function rain(){
    for(let i=0;i<145;i++){
      const x=(i*251+2000-270*t)%1050,y=(i*43+t*(640+i%5*65))%620;
      line(x,y,x-9,y+25,1+i%2,'#b3dfff30');
    }
  }
  function crowd(){
    for(let i=0;i<6;i++){
      const h=240+52*i,phase=t*1.44+i*.27;
      actor(i%2?'girl':'run',1120-((t*(465+i*49)+i*381)%1460),357+i*47,h,phase%1,0,-1);
    }
  }
  function searchlight(x,y,u,v,w){
    const g=c.createLinearGradient(x,y,u,v);
    g.addColorStop(0,'#fffde5df');g.addColorStop(1,'#fffbd945');
    c.beginPath();c.moveTo(x,y);c.lineTo(u-w,v);c.lineTo(u+w,v);c.closePath();c.fillStyle=g;c.fill();
    oval(u,v,w,w*.23,'#fffcd77a');glow(u,v,w*1.7,'#ffefbf96');glow(x,y,66,'#fffcd8');
  }
  const day=['spill','bots','drone'].includes(name);
  c.save();
  rect(0,0,960,540,'#090e12');
  switch(name){
    case 'chain':{
      plate(school,1.22-.16*p,.52,.52);
      actor('walk',170+265*p,474,224,t%1);
      for(let i=0;i<8;i++)metal(149*i-65*p,-10,19,570,'#222832','#05090c');
      const drop=100*ease(t/1.75);
      for(let i=0;i<37;i++){
        const x=i*30-45-45*p,y=230+drop*sin(x/960*Math.PI);
        c.strokeStyle=i%2?'#14181c':'#424348';c.lineWidth=8;
        c.beginPath();c.ellipse(x,y,25,i%2?5:12,.27*cos(x/960*Math.PI),0,tau);c.stroke();
      }
      const y=drop+225;
      c.strokeStyle='#8a8580';c.lineWidth=12;c.beginPath();c.arc(461,y,24,Math.PI,2*Math.PI);c.stroke();
      metal(419,y,84,70,'#d9b473','#503823');oval(461,y+30,7,9,'#0a0b0e');rect(457,y+31,8,17,'#0a0b0e');
      rain();break;
    }
    case 'park':
      plate(lab,1.21+.18*p,.25+.32*p);
      actor('park',364-54*p,1000+110*p,990+117*p,ease((t-.45)/2.8));
      glow(654,94,300,'#fb30264a');break;
    case 'rush':
      plate(hall,1.63,.32+p*.36,.1);
      crowd();
      actor('duck',649,682,662,ease((t-.24)/1.75));
      actor('run',1510-1210*t,864,977,t*1.6%1,0,-1);
      break;
    case 'black':{
      plate(hall,1.3-.21*p);
      const y=584*ease(t/1.25);
      for(let i=0;i<15;i++)metal(0,y-44*(i+1),960,42);
      rect(0,0,960,540,'rgba(0,0,0,'+(.82*ease((t-1.1)*6))+')');
      glow(480,175,290+40*sin(6*t),'#c2292360');rect(457,164,46,9,'#fe564a');break;
    }
    case 'wake':{
      plate(dark,1.53-.45*p,.76,.99);
      actor('walk',700-485*p,520,649,t*.75%1,0,-1);
      const lid=270*(1-.98*ease(t/1.4)+.78*Math.exp(-(((t-1.8)*6)**2)));
      rect(0,0,960,lid,'#030507');rect(0,540-lid,960,lid,'#030507');break;
    }
    case 'call':
      plate(hall,1.75,.65,p*.18);rect(0,0,960,540,'#08162388');
      c.translate(470+12*sin(t*2),273+7*cos(t*3));c.rotate(-.15);
      metal(-128,-410,26,310);metal(-164,-158,328,475);
      for(let i=0;i<2;i++){
        metal(29+i*66,-190,50,34);
        for(let j=0;j<6;j++)rect(33+i*66+j*8,-190,3,30,'#10161c');
      }
      rect(-130,-114,260,95,'#0d2429');
      for(let i=0;i<58;i++){
        const a=3+36*Math.abs(sin(i*19+t*14)*cos(i*.2-t*5));
        rect(-115+4*i,-67-a,2,a*2,'#92f7c2');
      }
      for(let j=0;j<12;j++)rect(-115,30+j*16,230,7,'#080c10');
      glow(124,-138,35,'#ff3821');break;
    case 'brief':case 'flight':{
      plate(school,name==='brief'?2.85:4.5,.48+.21*p,0);
      rect(0,0,960,540,'#0b1b3360');
      const h=name==='brief'?185+138*p:316+149*p;
      actor('flight',232+441*p,365+33*sin(t*1.6),h,t*2.8%1,.2*cos(p*4));
      for(let j=0;j<5;j++)glow((j*433+1700-t*177)%1420-240,340+95*sin(j),260,'#bdd9ed38');
      rain();break;
    }
    case 'roof':{
      const d=ease((t-.4)/1.7);
      plate(roof,1.2+.19*d,.92,.46);
      rain();
      for(const side of [-1,1]){
        c.save();c.translate(480+side*(6+424*d),0);c.scale(side,1);
        metal(0,0,490,540,'#8795a4','#101e2b');
        for(const slope of [-1,1]){
          line(29,270,393,270+247*slope,37,'#101b25');
          line(29,270,393,270+247*slope,25,'#3b4b56');
        }
        metal(0,0,16,540);metal(18,262,387,45);
        c.restore();
      }
      glow(480,185,125+390*d,'#bfddff66');
      actor('push',340+122*d,797-273*d,790-331*d,t%1,.05);
      break;
    }
    case 'security':{
      const d=ease((t-.23)/1.93);
      plate(security,1.35-.32*d);
      const w=960-915*d;
      metal(-1,0,w,540,'#718085','#091117');
      rect(w-270,58,218,152,'#10171e');rect(w-258,70,194,128,'#435450');
      metal(w-384,288,331,39);rect(w-390,321,340,14,'#0c151b');
      actor('push',560-410*d,682-178*d,652-276*d,(t*.96)%1,-.1,-1);
      glow(514,318,241,'#abffce45');
      break;
    }
    case 'tape':
      plate(dark,1.22,.25,.1);crowd();rect(0,0,960,540,'#2dc78f38');
      for(let i=0;i<540;i+=4)rect(0,i,960,2,'#01141160');
      rect(0,(t*277)%540,960,15,'#b7fff01c');
      oval(61,52,9,9,sin(t*8)>0?'#ff4837':'#781e1e');c.fillStyle='#e4fff2';c.font='22px monospace';
      c.fillText('02   23:20:0'+Math.floor(t),85,60);break;
    case 'card':
      plate(security,1.69+.38*p,.53,.81);
      actor('run',461-523*p,755,720,t*1.3%1,0,-1);
      glow(577,191,408,'rgba(173,255,216,'+(.23+.12*sin(27*t))+')');
      metal(0,403-58*p,960,210,'#738884','#0e151a');
      c.translate(671-139*ease(t*1.7),462-58*p);c.rotate(-.32+.2*ease(t*1.7));
      c.scale(1+.22*p,.65+.18*p);
      rect(-133,-57,270,135,'#040609ab');rect(-135,-65,270,130,'#bc2024');rect(-135,-41,270,29,'#310b0c');
      rect(-112,3,54,42,'#ffbe70');
      for(let i=0;i<3;i++)rect(-112,11+i*12,54,2,'#a77733');
      for(let i=0;i<23;i++)rect(4+i*5,14,1+i%3,26,'#fff7db');break;
    case 'lever':{
      plate(dark,1.4,.14+p*.24);metal(255,12,438,524);
      const a=ease((t-.47)/.85),col=a>.95?'#52ff99':'#ff3b20';
      for(let j=0;j<4;j++)oval(283+j%2*381,47+Math.floor(j/2)*457,10,10,'#181e22');
      oval(599,121,59,59,'#111820');oval(599,121,45,45,col);glow(599,121,146,col);
      rect(357,89,84,372,'#0b0f12');line(400,288,407,127+285*a,31,'#94a0a4');
      metal(308,104+285*a,198,55,'#d85042','#6a110d');break;
    }
    case 'gate':
      plate(dark,1.1,.5,.82);
      actor('walk',291+327*p,535,1100,t*.82%1);
      for(let i=0;i<12;i++)metal(0,553-526*ease(t/2.88)-52*(i+1),960,51);
      glow(470,494,360,'#94e5cc42');break;
    case 'torch':{
      plate(dark,1.08+.65*p,.39,.47);
      const x=533+166*sin(t*1.55),y=234+64*sin(4*t);
      const g=c.createRadialGradient(x,y,44,x,y,249);
      g.addColorStop(0,'#fffac537');g.addColorStop(.59,'#d7edfa19');g.addColorStop(1,'#01030af5');
      rect(0,0,960,540,g);
      const u=440+80*sin(t*1.55),v=445+22*sin(t*4);
      const beam=c.createLinearGradient(u,v,x,y);
      beam.addColorStop(0,'#fffbe38a');beam.addColorStop(1,'transparent');
      c.beginPath();c.moveTo(u,v);c.lineTo(x-120,y-100);c.lineTo(x+135,y+80);c.closePath();c.fillStyle=beam;c.fill();
      line(u-145,v+140,u,v,57,'#10141a');line(u-54,v+54,u,v,82,'#20282f');
      line(u-42,v+66,u+13,v+10,6,'#748188');glow(u,v,62,'#fffcd9b8');break;
    }
    case 'glass':{
      plate(lab,1.46,.65,.42);metal(0,383,960,163);
      const d=Math.max(0,t-.75);
      for(const x of [249,475,701]){
        if(!d||x!==475){
          rect(x-65,176,130,202,'#cceeff48');rect(x-62,236,124,134,'#43968d8a');
          rect(x-52,182,9,157,'#eeffff88');metal(x-70,145,140,38);
        }else for(let j=0;j<50;j++){
          const u=x+sin(j*35)*d*411,v=259-432*d*cos(j)+386*d*d;
          line(u,v,u+20*sin(j+t*9),v+22*cos(j+t*9),5,'#d9fffcc0');
        }
      }
      break;
    }
    case 'fold':
      plate(breach,1.25,.66-.3*p);actor('fall',486,522,506,ease((t-.24)/2.6));
      glow(495,108,529,'rgba(255,26,5,'+(.32+.18*sin(t*7))+')');break;
    case 'hide':{
      plate(lab,1.75,.74,.55);const d=ease((t-.48)/.7);
      actor('hide',483+121*d,795,1090,(t*.7)%1,.075*d);
      metal(30-p*96,0,194,540);metal(0,0,960,54);metal(0,468+26*p,960,120);
      metal(843-p*94,0,165,540);glow(204,142,497,'#fa282441');break;
    }
    case 'beam':{
      plate(roof,1.52-.22*p,1,.63);
      actor('flight',265+214*p,190,160,t*2.6%1,.055*sin(t));
      searchlight(320+214*p,143,190+414*ease(t/2.8),420,121);
      rain();break;
    }
    case 'spill':
      room(true);actor('bot',660,522,486,t*.7%1);metal(0,380,960,178);
      oval(330,420,175*ease(t/2),36*ease(t/2),'#e28124');c.translate(311,336);c.rotate(ease(t)*1.7);
      rect(-44,-116,88,157,'#f9942c');rect(-44,-57,88,48,'#fff7b7');break;
    case 'bots':
      room(true);actor('run',338+801*p,496,425,t*1.4%1);
      actor('bot',96+702*p,515,405,t*1.4%1);actor('bot',-251+558*p,622,538,t*1.6%1);break;
    case 'drone':
      room(true);actor('bot',118+212*p,536,356,t%1);
      c.translate(532+144*p,152+38*sin(t*4));metal(-91,0,182,94);rect(-158,0,316,12,'#df582b');
      for(const d of [-1,1])oval(d*155,-7,92*Math.abs(cos(t*33)),7,'#142f4b');break;
  }
  c.restore();
  const vignette=c.createRadialGradient(480,260,135,480,260,567);
  vignette.addColorStop(0,'transparent');vignette.addColorStop(1,day?'#23344255':'#02030ada');
  rect(0,0,960,540,vignette);
}

