const dreamLocations=Object.values(dreamStories).flatMap(s=>s.chapters.map(c=>c.place)).concat(['Starlit Floating Sanctuary','Crystal Spire']);
let dreamSceneSerial=0;
function dreamScene(book,chapter,reality=book.bible?.reality){
  const [sky,hill,gold,ink]=book.visual.palette, genre=Object.keys(dreamStories).indexOf(book.template||book.id);
  const svg=(layer,art)=>'<svg class="dlLayer layer'+layer+'" viewBox="0 0 1000 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+art+'</svg>';
  const repeat=(n,paint)=>Array.from({length:n},(_,i)=>paint(i)).join('');
  const path=(d,fill,stroke='none',width=1)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const oval=(x,y,rx,ry,fill,opacity=1)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" opacity="${opacity}"/>`;
  const rect=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
  const group=(x,y,scale,art)=>`<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
  const fantasy=genre<0||reality==='Fantasy World';
  const night=fantasy||genre===3;
  const prefix='landscape'+(++dreamSceneSerial);
  const wash=(name,colors)=>`<linearGradient id="${prefix+name}" x2="0" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const paint=name=>'url(#'+prefix+name+')';
  const glazing='<defs>'+wash('lake',[gold,hill,ink])+wash('plaster',['#fff4d3','#e8c4a9','#a78787'])+
    wash('tiles',['#805369','#cc887d','#814e60'])+wash('silk',['#ffd996','#ab6763','#693f59'])+
    wash('mist',['#fff9e9','#f3c8bc'])+wash('nightglass',['#b998ba','#67799b','#34385d'])+'</defs>';
  const clouds=repeat(8,i=>group(i*154-75,95+48*Math.sin(i*3.9),.64+i%3*.2,
    path('M-83 8Q-72-4-49-3Q-42-20-16-15Q-7-37 21-27Q40-29 49-11Q72-16 94 2L139 10Q50 18-83 8Z',paint('mist'),'#fff2d1',1.6)));
  const skyArt=glazing+repeat(12,i=>oval(735,108,120-i*6,120-i*6,gold,.045))+oval(735,108,47,47,night?'#ffd8fa':'#fff3ce')+
    '<g opacity=".53">'+clouds+'</g>'+
    repeat(3,i=>path(`M-100 ${280+i*16} Q70 ${112+i*17} 245 237 T540 226 Q700 ${85+i*24} 815 207 T1100 176 V480H-100Z`,[sky,hill,ink][i])).replaceAll('stroke="none"','opacity=".34" stroke="none"');
  const water=rect(0,299,1000,181,paint('lake'))+repeat(105,i=>oval((i*193)%1000,301+i*1.7,6+i%21,.8,gold,.22+i%5*.08));
  const windows=(cols,rows,x,y,dx,dy,w,h)=>repeat(cols*rows,i=>rect(x+i%cols*dx,y+Math.floor(i/cols)*dy,w,h,i%4?'#ffdf99':'#bad2ce'));
  const blossom=(x,y,size)=>group(x,y,size,path('M-12 1L-8-84 -60-125 -9-101 10-165 5-105 52-144 10-77 12 1Z','#664751')+
    repeat(62,i=>oval(Math.sin(i*79)*(50+i%30),-114+Math.cos(i*33)*28-i%17,12+i%13,7+i%8,['#c98298','#e7a4af','#f6c3c6','#ffe1cc'][i%4])));
  function academy(){
    const wing=rect(148,232,700,110,paint('plaster'))+path('M120 236L175 184H808L868 236Z',paint('tiles'))+repeat(70,i=>path(`M${149+i*10} 233l16-42`,'none','#d49c92',1))+windows(28,2,155,249,25,36,13,21);
    return wing+rect(419,120,85,215,paint('plaster'))+path('M407 125L460 50 515 125Z','#a85f62','#714c5c',3)+
      rect(412,129,98,7,'#c98d76')+oval(461,161,23,23,'#885f60')+oval(461,161,19,19,'#fff1c8')+
      path('M461 145V161L474 168','none',ink,3)+windows(3,3,430,205,23,34,15,23)+blossom(206,364,1.24)+blossom(792,353,.91)+rect(0,365,1000,8,'#d3b7a5')+repeat(46,i=>rect(i*23,372,7,29,'#e9d0b7'));
  }
  function pavilion(){
    return water+repeat(3,i=>group(460,247-i*54,1-i*.17,rect(-86,-32,172,75,paint('silk'))+windows(12,3,-78,-22,13,13,9,10)+
      path('M-145-55Q-93-26 0-96Q76-36 146-56Q125-21 88-19H-93Q-127-27-145-55Z','#30665f','#dcb574',3)))+
      path('M562 312Q690 157 838 305L835 325Q689 189 563 331Z','#cfbca7','#957e74',3)+repeat(12,i=>group(65+i*84,100+Math.sin(i*18)*52,.7,oval(0,0,10,14,'#ffcc7e')+rect(-5,13,10,3,'#b56a53')));
  }
  function atelier(){
    return water+path('M680 302L747 232 842 249 909 186 1000 210V325Z','#a2756f')+repeat(8,i=>group(716+i*34,250-Math.floor(i/3)*18,.7,rect(0,0,48,34,'#ffd4a6')+path('M-5 1L22-18 54 1Z','#bd7059')+windows(3,1,5,9,14,0,8,16)))+
      path('M80 365V171L376 69 668 174V365Z','#ffe1aa44','#806d68',7)+repeat(13,i=>path(`M${83+i*48} 365V${72+Math.abs(i-6)*17}`,'none','#967f72',4))+path('M80 180H669M80 248H669','none','#c6a78b',6)+repeat(95,i=>oval((i*57)%650,80+(i*29)%65+20*Math.sin(i),6,3,'#61866a',.8));
  }
  function harbor(){
    return water+repeat(22,i=>{const h=76+i*43%165;return group(i*48,300-h,1,rect(0,0,44,h,i%2?paint('nightglass'):'#4d5278')+path(`M0 0L13-13H48L44 0Z`,'#75809c')+repeat(Math.floor(h/10),j=>rect(4,4+j*10,j%3?27:36,2,j%4?'#80cfde':'#f09dc7')));})+path('M-20 301Q410 155 1040 233','none','#35405b',20)+path('M-20 294Q410 148 1040 226','none','#72f0eb',3)+repeat(8,i=>path(`M${162+i*20} ${250-i*3}l18-3`,'none','#f9c3f5',5));
  }
  function sanctuary(){
    return path('M-40 126Q225-40 428 94T1040 35','none','#8af2c977',20)+repeat(9,i=>group(i*131-20,241+Math.sin(i*31)*57,.7+i%3*.2,
      path('M-71 0Q-12-28 77-4L28 38 6 89 -39 53Z','#735f85')+oval(1,-3,72,12,'#9fc6bd')+path('M-36-4L-21-72 -9-9 14-101 33-7Z','#bcf0e7','#9ec8ed',3)+path('M18 9l8 1 -4 132 -5-34z','#a9eff2')+path('M-19 18l9 8 -9 8 -8-8z','none',gold,2)));
  }
  const art=fantasy?sanctuary():[academy,pavilion,atelier,harbor][genre]();
  const frame=genre===0?blossom(-28,246,1.8):genre===1?repeat(36,i=>oval(i*7,22+22*Math.sin(i),18,4,'#34594e')):path('M-5 440L1000 394','none',ink,7);
  return '<div class="dlScene" style="background:linear-gradient(165deg,'+hill+','+sky+' 42%,'+gold+' 78%,'+ink+')">'+svg(0,skyArt)+svg(1,group(-chapter%3*11,0,1.015,art))+svg(2,'<g opacity=".23">'+locationDrawing(book.chapters[chapter].place,gold,ink)+'</g>'+frame)+'<canvas aria-hidden="true"></canvas></div>';
}
function sceneMotion(host,book){
  const canvas=host.querySelector('canvas'),ctx=canvas.getContext('2d');
  let frame;const rainy=book.visual.hudChrome==='holo_noir';
  const chrome=book.visual.hudChrome;
  const draw=t=>{
    const w=host.clientWidth,h=host.clientHeight;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    ctx.clearRect(0,0,w,h);
    const glow=ctx.createLinearGradient(0,0,w*.8,h);
    glow.addColorStop(0,'transparent');glow.addColorStop(.44,book.visual.palette[2]);
    glow.addColorStop(.56,'transparent');ctx.globalAlpha=.11;ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    if(chrome==='holo_noir'){
      ctx.fillStyle='#96efff';ctx.globalAlpha=.12;ctx.fillRect(0,t*.025%h,w,2);
    }else if(chrome==='calligraphy_jade'||chrome==='filmic_minimal'){
      ctx.fillStyle=book.visual.palette[2];
      for(let i=0;i<9;i++){
        ctx.globalAlpha=chrome==='calligraphy_jade'?.055:.22;
        ctx.beginPath();ctx.ellipse((i*163+t*.012)%Math.max(w,1),h*(.58+i*.034),chrome==='calligraphy_jade'?110:30,chrome==='calligraphy_jade'?10:1,0,0,Math.PI*2);ctx.fill();
      }
    }
    for(let i=0;i<45;i++){
      const x=(i*159+Math.sin(t/2200+i)*16+w)%Math.max(1,w);
      const y=(i*43+t*(rainy?.16:.018))%Math.max(1,h);
      ctx.fillStyle=chrome==='speech_slice'?'#ffd4e1':book.visual.palette[2];
      ctx.globalAlpha=.35+.25*Math.sin(t*.001+i);
      if(chrome==='calligraphy_jade'&&i%4===0){
        ctx.fillRect(x,h-y,5,8);ctx.fillStyle='#fff3c1';ctx.fillRect(x+1,h-y+2,3,4);
      }else{
        ctx.beginPath();ctx.ellipse(x,y,rainy?1:2+i%4,rainy?10:chrome==='filmic_minimal'?3:1.6,rainy?-.4:Math.sin(t*.001+i),0,Math.PI*2);ctx.fill();
      }
    }
    frame=requestAnimationFrame(draw);
  };
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){draw(0);cancelAnimationFrame(frame);return ()=>{};}
  frame=requestAnimationFrame(draw);host.parentElement.onpointermove=e=>host.style.setProperty('--drift',(e.clientX/innerWidth-.5)*16+'px');
  return ()=>cancelAnimationFrame(frame);
}

function locationDrawing(place,light,dark){
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const post=(x,y,w,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/>';
  const line=(d,w)=>'<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="'+w+'"/>';
  const lamps=repeat(10,i=>'<g transform="translate('+(i*105)+' '+(120+30*Math.sin(i/2))+')"><path d="M0-90v80" stroke="'+dark+'"/><ellipse rx="13" ry="19" fill="'+light+'"/><path d="M0 18v12" stroke="'+light+'"/></g>');
  const windows=repeat(8,i=>post(i*150,0,8,345))+post(0,82,1100,7)+post(0,256,1100,8);
  const leaves=repeat(35,i=>'<ellipse cx="'+(i*29)+'" cy="'+(28+24*Math.sin(i)+i%4*10)+'" rx="24" ry="13" fill="'+light+'"/>');
  const art=[
    leaves+line('M0 100Q90 23 330 50 M1000 75Q900 30 770 42',12),
    windows+repeat(4,i=>'<path d="M'+(i*235)+' 325l140-20 55 9-148 25z"/>'),
    repeat(26,i=>post(i*42,254,3,117))+post(0,252,1000,5)+post(0,334,1000,4),
    repeat(12,i=>line('M'+(i*93)+' '+(349+i%4*12)+'q34 5 63 0',3)),
    lamps,
    line('M-50 340Q450 205 1050 330 M-50 305Q450 170 1050 295',9)+repeat(17,i=>post(i*66,242+Math.pow((i-7)/2,2),4,45)),
    windows+repeat(12,i=>'<polygon points="'+(i*84)+',80 '+(45+i*84)+',180 '+(72+i*84)+',91" fill="'+light+'" opacity=".47"/>'),
    line('M0 268Q420 320 1000 255',7)+repeat(12,i=>post(i*94,268,6,94)),
    lamps+repeat(5,i=>'<g transform="translate('+(i*220)+' 321)"><ellipse rx="54" ry="8"/>'+post(-4,0,8,66)+'</g>'),
    line('M0 420L770 240h230 M0 390l770-154',7),
    repeat(6,i=>'<g transform="translate('+(i*192)+' 94)">'+post(0,0,104,58)+'<path d="M10 14h81m-81 8h38m-38 17h56" stroke="'+light+'"/></g>'),
    '<circle cx="592" cy="154" r="96" fill="none" stroke="'+light+'" stroke-width="3"/>'+line('M180 410Q461 -179 856 313',17),
    repeat(7,i=>'<path d="M'+i*160+' 250l97-10-41 68z"/>'),
    repeat(9,i=>'<path d="M'+i*130+' 390l25-160 28 123 17-45 9 82z"/>')
  ];
  return '<g fill="'+dark+'" color="'+dark+'" opacity=".76">'+(art[dreamLocations.indexOf(place)]||'')+'</g>';
}
function renderDreamLocation(place){
  const book=Object.values(dreamStories).find(b=>b.chapters.some(c=>c.place===place));
  if(book)return dreamScene(book,book.chapters.findIndex(c=>c.place===place));
  if(!dreamLocations.includes(place))throw new Error('Unknown Dreamlife location');
  return dreamScene({id:'sanctuary',visual:{palette:['#B8A9D9','#596094','#F3DB9F','#48436B']},chapters:[{place}]},0);
}
