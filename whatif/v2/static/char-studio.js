const expressions=['neutral','smiling','surprised','thoughtful','blushing','guarded','sad','determined'];
const outfits=['School Blazer','Jade Hanfu','Coastal Atelier Linen','Cyber-Noir Coat','Fantasy Mantle','Dream Lounge'];
const skins=['#FFE2CA','#F4C6A2','#DDA37B','#BB805F','#915E4C','#68453F'];
const hairColors=['#44364A','#89544E','#CAA36D','#475977','#6A526D','#53736F','#B86564','#D4C5BA'];
const colorNames={hair:['Midnight Ink','Chestnut','Golden Honey','Slate Blue','Rosewood','Forest Sage','Auburn','Silver Mist'],skin:['Ivory Porcelain','Warm Peach','Honey Sand','Caramel','Deep Amber','Espresso']};
const voices=['Warm & Candid','Witty & Sharp','Poetic & Reflective','Bold & Direct'];
const accessories=['None','Glasses','Hairpin','Headphones','Scarf','Earrings'];
function portrait(p={},mood='neutral',full=false){
  p={...p,...p.avatarSpec};
  const iris=/^#[0-9a-f]{6}$/i.test(p.eye)?p.eye:'#54858A';
  const gradient='iris'+iris.slice(1);
  const e=Math.max(0,expressions.indexOf(mood)),s=Number.isInteger(p.style)&&p.style>=0?p.style%8:0,o=Number.isInteger(p.outfit)&&p.outfit>=0?p.outfit%6:0;
  const skin=skins[p.skin]||skins[s%6],hair=hairColors[p.hair]||hairColors[s%8],cloth=['#394E76','#559188','#E7BA8D','#475478','#756185','#B77C82'][o];
  const toneId='tone'+skin.slice(1),hairId='silk'+hair.slice(1),clothId='fabric'+cloth.slice(1);
  const paint=(id)=>'url(#'+id+')';
  const ramp=(id,stops)=>'<linearGradient id="'+id+'" x1="0" y1="0" x2=".82" y2="1">'+stops.map(([at,color,alpha])=>'<stop offset="'+at+'" stop-color="'+color+'" stop-opacity="'+(alpha??1)+'"/>').join('')+'</linearGradient>';
  const materials=ramp(toneId,[[0,skin],[.53,skin],[1,'#AB776E']])+ramp(hairId,[[0,'#30303E'],[.26,hair],[.48,hair],[.79,'#383546'],[1,hair]])+ramp(clothId,[[0,cloth],[.43,cloth],[1,'#393646']]);
  const path=(d,c,extra='')=>'<path d="'+d+'" fill="'+c+'" '+extra+'/>';
  const locks=[
    'M25 42q-9 35 1 52l13-7-5-37z',
    'M29 38q-16 13-6 29t-6 25q20 0 16-16t3-33z',
    'M24 44q2 52-9 89 22-8 21-50l-2-41z',
    'M29 41q-16 14-3 23-13 9-3 18-12 9-4 17l-7 15 12-4q11-12 5-17 12-9 4-17 10-11 0-17z',
    'M28 34l-9 15 8-1-5 12 12-8z',
    'M88 25q17 31 4 55l-9-17q8-15-5-29z',
    'M25 35l-4 25-6 16 11-5-5 18 15-12 3-35z',
    'M57 21q-6 31-32 45 7-22 4-33z'
  ];
  const eye=[5.8,3.2,7.2,4.6,4.2,4.1,4.8,4.6][e],tilt=[0,1,-2,3,1,-4,4,-3][e],len=78+s%4*12;
  return '<svg class="dlPortrait" role="img" aria-label="'+esc((p.name||'Traveler')+', '+mood)+'" viewBox="0 0 120 '+(full?166:100)+'"><defs>'+materials+'<linearGradient id="'+gradient+'" x2="0" y2="1"><stop stop-color="#292638"/><stop offset=".55" stop-color="'+iris+'"/><stop offset="1" stop-color="#C2E4DA"/></linearGradient></defs><ellipse cx="60" cy="70" rx="50" ry="48" fill="'+['#FFE3A5','#FFDA99','#C3DAF3','#CFC1E1','#FFB9AB','#A8BCCF','#ADC8DC','#F4C398'][e]+'" opacity=".42"/>'+
    path('M26 55 Q20 3 60 9 Q97 5 96 62 L103 '+len+' Q77 112 62 91 Q44 116 19 '+len+'Z',paint(hairId))+
    path('M42 180h16l-3 79H42z M63 180h16l3 79H68z','#464559')+
    path('M48 88 Q32 89 23 99 L8 168l11 4 18-48 -5 67 Q61 202 89 191l-8-67 19 46 10-5-18-64 Q84 91 72 88Z',paint(clothId))+
    path(['M36 96l22 39 7-23 17-18-23 12z','M35 95l35 39-29 51h9l30-55-37-38z','M43 92l17 22 17-22-5 39-13-10-11 10z','M33 97l17-8 12 30 16-31 8 10-22 39z','M29 100q30-30 63 0l11 49-40-22-42 24z','M36 102q23 18 48 0l-4 9q-20 13-41 0z'][o],'#F4DFC0')+
    [
      path('M40 96l12 3 8 14-8-3 4 10-16-16z M80 96l-13 3-7 14 8-3-4 10 15-16z','#677C9B')+path('M53 102l7 3 8-4-1 8-7-2-6 4z','#AB6179')+path('M70 125h12v2H70z','#DBC39B'),
      path('M35 96q19 22 36 35l-20 37 M82 98l-38 69','none','stroke="#EBC883" stroke-width="1.6"')+path('M37 136q22 5 47-1l1 8q-24 7-49 0z','#994E5B')+path('M74 143q2 9 10 16l-2 8-12-22z','#DEAD69')+path('M34 118q10 4 12 13-9-2-12-13m4 4q-1-8 4-9 2 7-4 9','#DDBE83'),
      path('M35 102l10-7 8 37-13-14 3-6z M80 98l7 7-9 9 2 4-13 14z','#C59679')+path('M43 94q15 9 34-1l-3 9-12 2-9 31-7-5 9-27-12-3z','#77948D'),
      path('M36 98l13-9 8 22-7 8z M83 96l-11-8-8 22 7 7z','#273747')+path('M37 110l11 9h7 M83 109l-12 13h-5 M78 137l-11 4','none','stroke="#8BE9E1" stroke-width="1.8"')+path('M63 116l-3 49','none','stroke="#C3CEDF"'),
      path('M28 112q28 18 63-1 M27 116q31 19 66-1','none','stroke="#E2BF81"')+path('M59 108l5 4-4 7-6-6z','#63AC9C'),
      path('M37 116q22 11 46-1 M37 121q22 11 46-1 M37 126q22 11 46-1 M37 131q22 11 46-1','none','stroke="#D5999A" stroke-width="2"')
    ][o]+
    path('M51 75v17q9 14 18 0V75z',skin)+path('M51 77l18-1v8l-17 5z','#B67F74')+
    '<g fill="'+skin+'"><ellipse cx="31" cy="57" rx="6" ry="10"/><ellipse cx="89" cy="57" rx="6" ry="10"/></g>'+
    path('M31 45C30 27 44 17 60 17C81 17 91 31 89 51C88 65 84 73 77 78C71 83 65 85 61 88Q59 89 56 86C43 81 35 73 33 64Z',paint(toneId))+
    [44,76].map((x,i)=>'<ellipse cx="'+x+'" cy="56" rx="8" ry="'+eye+'" fill="ivory"/><ellipse cx="'+x+'" cy="56" rx="4.4" ry="'+eye+'" fill="'+'url(#'+gradient+')'+'"/><ellipse cx="'+x+'" cy="55.8" rx="2" ry="'+eye*.72+'" fill="#292338"/><circle cx="'+(x+2)+'" cy="57" r=".9" fill="white"/>'+path('M'+(x-9)+' 56q7 -'+(eye*1.9)+' 18 -1','none','stroke="#453041" stroke-width="1.7"')+path('M'+(x-8)+' 48q8 -4 16 '+(i?-tilt:tilt),'none','stroke="'+hair+'" stroke-width="2.6"')+'<circle cx="'+(x-1)+'" cy="54" r="1.4" fill="white"/>').join('')+
    '<g fill="#D57878" opacity="'+(e===4?.75:.18)+'"><ellipse cx="40" cy="66" rx="7" ry="3"/><ellipse cx="80" cy="66" rx="7" ry="3"/></g>'+
    path('M53 76q7 5 13 0-6 2-13 0z','#C18182','opacity=".54"')+path('M60 61q-3 5-1 6l3 0','none','stroke="#BC8780" stroke-width="1"')+path('M53 74q7 '+[1,8,9,0,4,-1,-5,2][e]+' 14 -1',e===2?'#965F64':'none','stroke="#995F61" stroke-width="1.2" stroke-linecap="round"')+
    path('M27 55Q19 11 57 6Q93 4 96 53L82 39l-1 8-10-19Q65 '+(45+s*2)+' '+(42-s)+' 48q8-10 8-17Q40 49 27 55Z',paint(hairId))+
    path(locks[s%8],paint(hairId))+path('M32 33Q49 3 78 17Q53 12 32 33ZM69 14q18 3 23 19-10-12-23-19z','#fff','opacity=".22"') +
    path('M31 43C35 26 48 20 56 14Q39 18 31 34Z M41 35Q53 19 68 17Q51 17 41 30Z M75 19Q84 24 91 37Q88 23 75 19Z','#EADCE0','opacity=".16"')+
    path('M36 40q5-15 17-21 M46 39q11-16 20-19 M69 22q6 1 14 14 M29 59q-1 15-4 23','none','stroke="#E3D2C0" stroke-width=".48" opacity=".48"')+
    path('M34 46q9-4 14-11-3 9-13 14z M74 32l7 11-1 4z','#393042','opacity=".16"')+
    path('M32 107q-1 19-8 39l6-12 M84 108q0 12 8 28l-7-7 M42 142q10 7 16 7 M67 155q11-3 15-8','none','stroke="#3C3848" stroke-width=".85" opacity=".4"')
+(['','<g fill="none" stroke="#59495B" stroke-width="2"><circle cx="44" cy="56" r="10"/><circle cx="76" cy="56" r="10"/><path d="M54 54h12"/></g>',path('M80 31l10 9-2 3-11-9z','#F4C879'),path('M25 61Q12 -9 73 8Q102 15 95 63','none','stroke="#8099B8" stroke-width="6"'),path('M42 89q20 12 36 0l-4 13-12-1-12 35-9-5 12-32z','#B65F72'),'<g fill="#FAD88D"><circle cx="29" cy="69" r="3"/><circle cx="91" cy="69" r="3"/></g>'][p.accessory||0])+'</svg>';
}
function characterRoom(){
  let p={name:'Ari',pronouns:'they/them',role:'Traveler',traits:['Curious'],voice:voices[0],style:0,skin:0,hair:0,outfit:0,accessory:0,...state().protagonist},mood='neutral';
  function draw(){
    const fields={style:['Bob','Waves','Long layers','Braids','Pixie','Side sweep','Wolf cut','Curtain bangs'],hair:hairColors,skin:skins,outfit:outfits,accessory:accessories,voice:voices};
    main.innerHTML='<section class="wrap dlRoom"><a href="#/dreamlife">Dream Realm</a><h1>Character Room</h1><div class="dlStudio"><figure>'+portrait(p,mood,true)+'</figure><section><h2>'+rt('Expressions')+'</h2>'+expressions.map(x=>'<button aria-pressed="'+(mood===x)+'" data-expression="'+x+'">'+x+'</button>').join('')+'<h2>Identity</h2><div class="studioFields">'+['name','pronouns','role'].map(k=>'<label>'+k+' <input maxlength="60" data-field="'+k+'" value="'+esc(p[k])+'"></label>').join('')+Object.entries(fields).map(([k,opts])=>'<label>'+k+(colorNames[k]?'<i class="colorChip" style="background:'+opts[p[k]]+'"></i>':'')+' <select data-field="'+k+'">'+opts.map((v,i)=>'<option value="'+(k==='voice'?v:i)+'" '+((k==='voice'?v:i)===p[k]?'selected':'')+'>'+(colorNames[k]?rt(colorNames[k][i]):v)+'</option>').join('')+'</select></label>').join('')+'</div><p>Personality (up to three)</p>'+['Curious','Loyal','Brave','Patient','Playful','Reserved'].map(x=>'<button aria-pressed="'+p.traits.includes(x)+'" data-trait="'+x+'">'+x+'</button>').join('')+'<h2>Presets</h2>'+outfits.slice(0,4).map((x,i)=>'<button data-preset="'+i+'">'+x+'</button>').join('')+'<p><button id="shuffle">Randomize</button> <button id="keep">Save to My Characters</button></p><output></output></section></div></section>';
    main.querySelectorAll('[data-field]').forEach(el=>el.oninput=()=>{let k=el.dataset.field;p[k]=fields[k]&&k!=='voice'?Number(el.value):el.value;if(colorNames[k])el.previousElementSibling.style.background=fields[k][p[k]];main.querySelector('figure').innerHTML=portrait(p,mood,true);});
    main.querySelectorAll('[data-expression]').forEach(el=>el.onclick=()=>{mood=el.dataset.expression;draw();});
    main.querySelectorAll('[data-trait]').forEach(el=>el.onclick=()=>{let x=el.dataset.trait;if(p.traits.includes(x))p.traits=p.traits.filter(t=>t!==x);else if(p.traits.length<3)p.traits.push(x);draw();});
    main.querySelectorAll('[data-preset]').forEach(el=>el.onclick=()=>{let i=Number(el.dataset.preset);Object.assign(p,{outfit:i,style:i*2,hair:i,skin:i,accessory:i});draw();});
    main.querySelector('#shuffle').onclick=()=>{for(const k of ['skin','style','hair','outfit','accessory'])p[k]=Math.floor(Math.random()*fields[k].length);draw();};
    main.querySelector('#keep').onclick=()=>{if(!p.id||state().characters?.[p.id]?.name!==p.name)p.id=crypto.randomUUID();const data=state();saveStore(universeKey(uid),{...data,protagonist:p,characters:{...data.characters,[p.id]:p}});main.querySelector('output').textContent='Saved to My Characters';};
  }draw();
}
