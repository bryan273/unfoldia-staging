import {readInn} from './innBridge.js'
import {shiftRoom} from './innUI.js'
import {innView} from './innPanel.js'
import {campaign} from './campaign.js'
import {missions,local} from './journey.js'
import {renderer} from './view.js'
import {Sound} from './audio.js'
import {languages,translate} from './words.js'
import {read,write,prefs,latest,fresh,valid,safe,access} from './progress.js'
import {PI,sin,cos,clamp,smooth,mix,abs} from './form.js'
const $=k=>document.getElementById(k),hud=$('ui'),modal=$('dialog'),caption=$('caption'),stick=$('stick'),audio=new Sound()
let options={lang:'vi',volume:.8,size:1,quality:1,contrast:false,low:matchMedia('(prefers-reduced-motion: reduce)').matches,sense:1,...prefs()}
if(!languages.includes(options.lang))options.lang='id'
for(let [key,def,min,max] of [['volume',.8,0,1],['sense',1,.35,2],['size',1,.85,1.3],['quality',1,.65,1.2]])options[key]=Number.isFinite(options[key])?clamp(options[key],min,max):def
options.low=!!options.low
let q={quality:options.quality,mode:'title',time:0,s:fresh(0),elapsed:0,speed:0,phase:0,turn:0,lead:0,pitch:.12,snap:true,low:options.low,rotation:.11,zoom:false}
let view
try{view=renderer($('screen'))}catch(e){$('boot').textContent='WebGL 2 · '+e.message;throw e}
let dialog='',confirmAction='',keys={},joy=[0,0],pointer=null,drag=null,trav=0,prev=performance.now(),saved=0,toast='',until=0,old='',touch=matchMedia('(pointer:coarse)').matches,frames=[],frame=0
const tr=k=>translate(k,options.lang)
function button(id,k,css='',custom=''){return '<button data-do="'+id+'" class="'+css+'" aria-label="'+tr(k)+'">'+(custom||tr(k))+'</button>'}
const lang=()=>'<select id="lang" aria-label="Language">'+languages.map((s,i)=>'<option value="'+s+'" '+(s===options.lang?'selected':'')+'>'+['Indonesia','Tiếng Việt','English','简体中文'][i]+'</option>').join('')+'</select>'
const row=s=>'<div class="row">'+s+'</div>',icon=(k,v)=>button(k,k,'icon',v),primary=(a,b=a)=>button(a,b,'primary')
function applyText(){
 document.body.style.setProperty('--type',options.size)
 document.body.classList.toggle('contrast',!!options.contrast)
}
applyText()
function clear(){keys={};drag=null;pointer=null;joy=[0,0];stick.firstChild.style.transform='none'}
function say(key,d=2.2){toast=key;until=q.time+d}
function store(k='auto'){let ok=write(k,q.s);saved=q.time;if(!ok)say('failed');return ok}
const trip=campaign({q,options,audio,store,clear,open:panel,tr,menu:()=>doAction("main")})
function panel(k=''){
 clear();dialog=k;old=''
 if(dialog&&audio.ctx)audio.ctx.suspend()
 if(!dialog){modal.innerHTML='';if(audio.ctx)audio.ctx.resume();old='';return}
 let content=''
 if(k==='confirm')content='<h2>'+tr(confirmAction==='new'?'overwrite':'replace')+'</h2>'+row(button('no','no')+primary('yes'))
 if(k==='controls')content='<h2>'+tr('controls')+'</h2><p>'+tr('guidebook')+'</p>'+primary('back')
 if(k==='pause'){
 content='<h2>'+tr('pause')+'</h2>'+primary('resume')+button('setting','setting')
 if(q.mode==='play')content+=row(button('save','save')+button('load','load'))+button('checkpoint','checkpoint')+button(q.s.trip?'notes':'note','note')
 content+=button('controls','controls')+button('main','main')
 }
 if(k==='notes'||k==='map')content=button('back','back')+(k==='map'?trip.map():trip.journal())
 if(k==='note'){
 content='<h2>'+tr('note')+'</h2>'
 for(let i=0;i<q.s.step;i++)content+='<small>✓ '+tr(i)+'</small>'
 for(let j of [q.s.step>=3?'q3':'',q.s.step>=5?'q5':'',q.s.side?'side':'',q.s.step>=6?'answer':''])if(j)content+='<p>'+tr(j)+'</p>'
 content+=button('back','back')
 }
 if(k==='save'||k==='load'){
 content='<h2>'+tr(k)+'</h2>'
 for(let i of ['1','2','3',...(k==='load'?['previous']:[])]){
 let v=read(i)
 if(!v&&k==='load')continue
 content+=button(k+i,k,'',(i==='previous'?tr('previous'):tr('slot')+' '+i)+'　·　'+(v?(v.inn?innView(readInn(v).value,options.lang).day:v.trip?v.scene+' · '+local(missions[v.scene].place,options.lang):v.step<0?tr('sub'):tr(v.step)):'—'))
 }
 content+=button('back','back')
 }
 if(k==='setting'){
 if(q.mode==='title')hud.querySelector('#lang')?.remove()
 let slider=(key,id)=>'<label>'+tr(key)+'<input aria-label="'+tr(key)+'" type="range" id="'+id+'" step=".05" min="'+({sense:.35,size:.85,quality:.65}[id]||0)+'" max="'+({sense:2,size:1.3,quality:1.2}[id]||1)+'" value="'+options[id]+'"></label>'
 content='<h2>'+tr('setting')+'</h2>'+lang()+slider('sound','volume')+slider('sense','sense')+slider('size','size')+slider('quality','quality')+'<label>'+tr('contrast')+'<input id="contrast" type="checkbox" '+(options.contrast?'checked':'')+'></label>'+ '<label>'+tr('motion')+'<input id="low" type="checkbox" '+(q.low?'checked':'')+'></label>'+primary('back')
 }
 modal.innerHTML='<div class="sheet">'+content+'</div>'
 hud.inert=true;document.getElementById('journey').inert=true
}
function close(){panel();hud.inert=false;document.getElementById('journey').inert=false}
function hint(){
 let {step:k,d,x}=q.s
 if(k===0&&q.elapsed>=6.5||k===2)return String(k)
 if(k===4&&Math.hypot(d-10.55,x+1.22)<2.58)return 'flower'
 if(k===5&&Math.hypot(d-30,x-.63)<2.38)return 'spirit'
 return ''
}
const conversation=['call','soul','deny','nameAsk','nameless','orders','whatif','answer']
function render(){
 let {mode:m,elapsed:e,s}=q,k=s.step,b=hint(),help='',sub='',act='',action='',end=k===7&&m==='play'
 document.documentElement.lang=options.lang
 trip.render(touch,dialog)
 if(s.trip&&m==='play'){
  if(old!=='trip'){hud.innerHTML='';old='trip';document.body.dataset.mode='play';document.body.dataset.focus='0';document.body.style.setProperty('--blink','0')}
  caption.textContent=q.time<until?tr(toast):''
  if(dialog)stick.style.display='none'
  return
 }
 
 if(m==='film'){
 sub=e>1.7&&e<5?'rain':e>10.5&&e<12?'sound2':e>12.6&&e<16?'who':e>23&&e<26.8?'strange':e>27.2&&e<30.45?'faint':e>30.45&&e<32?'sound2':''
 }
 if(m==='play'){
 sub=k===0&&e>1&&e<3.65?'q0':k===0&&e>=3.65&&e<6.4?'lost':k===1&&e<2?'q1':k===2&&e<2?'q2':k===3&&e<3.65?'q3':k===4&&e<2.45?'q4':k===5&&e<3.31?'q5':k===6&&e<24?conversation[Math.floor(e/3)]:''
 help=k===1?'turn':k===3||k===6?(touch?'stick':'walk'):k===4?'near':k===5&&s.d>12&&s.d<18?'branch':k===5&&e>9&&!touch?'north':''
 if(e>6&&k===3&&s.d<2&&!touch)help='north'
 if(b)help=''
 if(k===0&&e<6.5||k===1&&e<1.51||k===3&&e<4.28||k===5&&e<3.59||k===6&&e<24.9)act='lock'
 }
 document.body.dataset.focus=act||m==='film'?'1':'0'
 if(q.time<until)sub=toast
 caption.textContent=dialog?'':sub?tr(sub):''
 document.body.dataset.mode=m
 caption.dataset.voice=m==='play'&&k===6&&e<24?(Math.floor(e/3)%2?'spirit':'player'):''
 const closing=m==='film'?smooth((e-27.5)/3.7):m==='play'&&k===0?1-smooth(e/1.34):0
 document.body.style.setProperty('--blink',Math.min(1,closing*8))
 document.body.style.setProperty('--eye',closing*52+'%')
 let signature=[m,k,touch,q.zoom,s.style,options.lang,act,help,b,end,dialog].join('_')
 if(signature===old)return
 old=signature
 stick.style.display=(!dialog&&m==='play'&&k>=3&&!act&&!end&&touch)?'grid':'none'
 let html=''
 if(m==='title'){
 html=(dialog?'':lang())+'<div class="title"><h1><i>Trợ lý của</i>Mạnh Bà</h1><div class="thread"><b>✧</b></div>'+primary('new')+(latest()?button('continue','continue'):'')+(['1','2','3'].some(k=>read(k))?button('load','load'):'')+button('setting','setting')+'</div>'
 }else if(m==='look'){
 html='<div class="top">'+icon('back','‹')+'<div class="over">'+tr('look')+'</div></div><div class="bottom">'+button('ornament','ornament',s.style?'active':'',tr('ornament')+' · '+tr(['bare','jadeCuff','ruby'][s.style]))+icon('rotate','↻')+button('zoom',q.zoom?'body':'zoom')+primary('start')+'</div>'
 }else{
 html='<div class="right">'+(m==='film'?button('skip','skip'):!end&&!act&&k>1?icon('reset','⌖'):'')+icon('pause','Ⅱ')+'</div>'
 if(m==='play'&&!act&&!end){
 html+='<div class="objective"><div><div class="over">'+tr('road')+'　'+(k+1)+' / 7</div><strong>'+tr(k)+'</strong>'+(help?'<small>'+tr(help)+'</small>':'')+'</div></div>'
 if(b)html+='<div class="action">'+button('act',b,'primary',(touch?'':'E　')+tr(b))+'</div>'
 }
 if(end)html+='<div class="finish"><div class="over">'+tr('end')+'</div><h2>'+tr('gate')+'</h2><p>'+tr('endline')+'</p>'+row(button('note','note')+primary('enter'))+'</div>'
 }
 hud.innerHTML=html
}
function enter(m){
 close();q.mode=m;q.velocity=0;q.elapsed=0;q.speed=0;q.turn=0;q.pitch=.12;q.snap=true;q.phase=0;trav=0;until=0;old='';q.lead=q.s.step>=6?Math.max(0,q.s.d-28):0
}
function step(n){
 if(q.s.step!==n-1)return
 q.s.step=n;q.elapsed=0;trav=0;if(n!==4)clear()
 if(n===0){audio.gasp();q.s.scene='H01';enter('play');audio.bell(148)}
 if(n===1)audio.noise(1150,.8,.076)
 if(n===2)audio.whisper()
 if(n===3){q.s.yaw=0;audio.tap()}
 if(n===4)audio.bell(398)
 if(n===5)audio.whisper()
 if(n===6){q.s.yaw=0;audio.tone(181,1.7,.045)}
 if(n===7){q.s.x=clamp(q.s.x,-1.1,1.1);q.s.yaw=0;q.pitch=.12;audio.bell(91,.15)}
 store()
}
function restore(v,checkpoint=false){
 if(!valid(v))return
 q.s=v
 if(v.trip){enter('play');trip.init(checkpoint);return}
 if(checkpoint&&v.step>=0){v.x=0;v.d=safe[v.step];v.yaw=0;v.facing=PI}
 enter(v.step<0?'film':'play')
 if(v.step>=0)q.elapsed=v.step===6?0:7
 store()
}
function doAction(k,confirmed=false){
 if(!k)return
 audio.start(options.volume)
 if(k==='enter'&&q.mode==='play'&&q.s.step===7&&!q.s.trip){trip.init();render();return}
 if(k==='pause')return panel(k)
 if(k==='new'&&latest()&&!confirmed||k.startsWith('save')&&k.length>4&&read(k.slice(4))&&!confirmed){confirmAction=k;return panel('confirm')}
 if(k==='yes'){close();return doAction(confirmAction,true)}
 if(k==='no')return q.mode==='title'?close():panel('save')
 if(k==='new'){q.s=fresh(0);q.zoom=false;q.rotation=.15;enter('look')}
 else if(k==='back'){
 if(dialog)return ['pause','notes','map'].includes(dialog)||q.mode==='title'||dialog==='note'&&q.s.step===7?close():panel('pause')
 enter('title')
 }
 else if(k==='continue')restore(latest())
 else if(k==='main'){if(q.mode==='play')store();q.s=fresh(0);enter('title')}
 else if(k==='resume')close()
 else if(['setting','load','save','note','notes','controls'].includes(k))return panel(k)
 else if(k.startsWith('save')){if(store(k.slice(4)))say('clear');close()}
 else if(k.startsWith('load'))restore(read(k.slice(4)))
 else if(k==='checkpoint')restore({...q.s},true)
 else if(k==='ornament'&&q.mode==='look')q.s.style=(q.s.style+1)%3
 else if(k==='zoom')q.zoom=!q.zoom
 else if(k==='rotate')q.rotation+=PI*.5
 else if(k==='start'&&q.mode==='look'){enter('film');store()}
 else if(k==='skip'&&q.mode==='film')step(0)
 else if(k==='reset'){q.s.yaw=0;q.pitch=.12}
 else if(k==='act'&&q.mode==='play'&&hint())step(q.s.step+1)
 render()
}
document.addEventListener('click',e=>{let k=e.target.closest('button')?.dataset.do;if(dialog==='map'&&e.target.dataset.trip)trip.action(e.target.dataset.trip);if(k)doAction(k)})
document.addEventListener('input',e=>{
 let {id,value,checked}=e.target
 if(id==='lang'&&languages.includes(value)){options.lang=value;render();if(dialog)panel(dialog)}
 if(id==='volume'){options.volume=Number(value);audio.volume(options.volume)}
 if(id==='sense')options.sense=Number(value)
 if(id==='contrast'||id==='size'){
  options[id]=id==='contrast'?checked:Number(value);applyText()
 }
 if(id==='quality'){q.quality=options.quality=Number(value);view.resize()}
 if(id==='low')q.low=options.low=checked
 prefs(options)
})
window.addEventListener('keydown',e=>{
 if((e.target.tagName==='SELECT'||e.target.tagName==='INPUT')&&e.key!=='Escape')return
 let k=e.key.toLowerCase()
 if(k==='escape'&&!e.repeat){
 if(dialog)doAction(dialog==='confirm'?'no':'back')
 else if(q.mode==='film'||q.mode==='play')doAction('pause')
 else if(q.mode==='look')doAction('back')
 return
 }
 if(dialog||q.mode!=='play')return
 if(q.s.trip){
  if(e.target.tagName==='BUTTON'&&[' ','enter'].includes(k))return
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault()
  keys[k]=true
  if(!e.repeat)trip.shortcut(k)
  return
 }
 if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault()
 keys[k]=true
 if(!e.repeat&&['e',' '].includes(k))doAction('act')
 if(k==='c')doAction('reset')
})
window.addEventListener('keyup',e=>delete keys[e.key.toLowerCase()])
window.addEventListener('blur',clear)
document.addEventListener('visibilitychange',()=>{if(document.hidden){
 if(q.mode==='play')store()
 if(!dialog&&['play','film'].includes(q.mode))panel('pause')
}})
window.addEventListener('pagehide',()=>{if(q.mode==='play')store()})
document.addEventListener('pointerdown',e=>{touch=e.pointerType!=='mouse'})
function turn(d,h=0){
 if(q.mode==='look'){q.rotation+=d;return}
 if(q.mode!=='play'||q.s.step<1||(q.s.trip?q.s.trip.reply:q.s.step===7))return
 q.s.yaw+=d;q.pitch=clamp(q.pitch+h,-.21,.66)
 if(q.s.step===1&&q.elapsed>=1.51){trav+=abs(d)+abs(h);if(trav>.48)step(2)}
}
$('screen').onpointerdown=e=>{drag=[e.pointerId,e.clientX,e.clientY];e.target.setPointerCapture(e.pointerId)}
$('screen').onpointermove=e=>{
 if(drag&&drag[0]===e.pointerId){let [,x,y]=drag;drag[1]=e.clientX;drag[2]=e.clientY;turn((x-e.clientX)*.006*options.sense,(e.clientY-y)*.003*options.sense)}
}
$('screen').onlostpointercapture=()=>drag=null
stick.onpointerdown=e=>{pointer=e.pointerId;stick.setPointerCapture(pointer);stick.onpointermove(e)}
stick.onpointermove=e=>{
 if(pointer!==e.pointerId)return
 let b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,n=Math.max(33,Math.hypot(x,y))
 joy=[x/n,-y/n];stick.firstChild.style.transform='translate('+joy[0]*33+'px,'+(-joy[1]*33)+'px)'
}
stick.onlostpointercapture=()=>{joy=[0,0];pointer=null;stick.firstChild.style.transform='none'}
function update(dt){
 let {s,elapsed:last}=q
 q.time+=dt;q.elapsed+=dt
 const e=q.elapsed,k=s.step
 if(q.mode==='film'){
 if(last<1.78&&e>=1.78)audio.noise(2180,1.6,.058,.48)
 if(last<10.5&&e>=10.5||last<30&&e>=30)audio.tap()
 if(last<22&&e>=22)audio.whisper()
 if(last<26&&e>=26)audio.collapse()
 if(e>=34)step(0)
 }
 audio.update(q.time,q.mode==='film'?1-smooth((e-29)/5):0,q.mode==='film'&&e>26||q.mode==='play'&&k===6&&e<5)
 if(q.mode!=='play')return
 let on=(...codes)=>codes.some(k=>keys[k])?1:0
 if(keys.q||keys.r)turn(dt*(on('r')-on('q'))*1.46*options.sense)
 if(s.trip){
  const shift=readInn(s)?.value
  audio.room(q.time,shift?shiftRoom(shift.phase):s.scene,shift?.phase||s.trip.key,s.trip.reply)
  const x=on('arrowright','d')-on('arrowleft','a')+joy[0]
  const f=on('arrowup','w')-on('arrowdown','s')+joy[1]
  trip.move(dt,x,f,keys.shift||Math.hypot(...joy)>.94?3.15:1.85)
  return
 }
 if(k===6&&Math.floor(e/3)>Math.floor(last/3)&&e<24)audio.utter(Math.floor(e/3)%2)
 if(k<3||k===7||k===3&&e<4.3||k===5&&e<3.6||k===6&&e<24.9){
 q.speed=0;q.turn=0
 if(k===6&&last<2.46&&e>=2.46)audio.whisper()
 return
 }
 let x=on('arrowright','d')-on('arrowleft','a')+joy[0],f=on('arrowup','w')-on('arrowdown','s')+joy[1],len=Math.hypot(x,f)
 let dx=cos(s.yaw)*x-sin(s.yaw)*f,dd=cos(s.yaw)*f+sin(s.yaw)*x
 const rate=keys.shift||Math.hypot(...joy)>.94?2.97:1.57
 let speed=rate*clamp(len)
 q.velocity=mix(q.velocity||0,speed,1-Math.exp(-dt*14))
 let angle=len?Math.atan2(dx,-dd):s.facing,diff=angle-s.facing,turning=Math.atan2(sin(diff),cos(diff))
 q.turn=mix(q.turn,clamp(turning,-1,1),1-Math.exp(-dt*8))
 s.facing+=clamp(turning,-7.2*dt,7.2*dt)
 let ox=s.x,od=s.d
 if(len>.04){
 let dist=dt*q.velocity/len*clamp(1-abs(turning)*.28,.28,1)
 s.d=clamp(s.d+dd*dist,0,[0,0,0,8.4,12.5,30.7,42][k])
 s.x=clamp(s.x+dx*dist,-1.97,s.d>14&&s.d<31?4.92:1.97)
 for(let [x,z,r] of view.land.posts){
 let a=s.x-x,b=s.d+z,l=Math.hypot(a,b)
 if(l<r&&l>0){s.x=x+a/l*r;s.d=-z+b/l*r}
 }
 if(s.d>17.1&&s.d<26.1&&s.x>1.23&&s.x<3.64){
 if(od<=17.1||od>=26.1)s.d=od
 else s.x=ox<2?1.23:3.64
 }
 if(s.x>2&&s.d>29)s.x=Math.min(s.x,1.97+(31-s.d)*1.46)
 if(s.x>2&&s.d<16)s.x=Math.min(s.x,1.97+(s.d-14)*1.46)
 if(!s.side&&s.x>3.56&&s.d>=20.5&&s.d<26){s.side=true;audio.tap();say('side',3);store()}
 }
 let moved=Math.hypot(s.x-ox,s.d-od)
 q.speed=mix(q.speed,moved/dt,1-Math.exp(-dt*11))
 let phase=q.phase;q.phase=(q.phase+moved/(1.064+.36*clamp((q.speed-1.5)/1.5)))%1
 if(Math.floor(phase*2)!==Math.floor(q.phase*2))audio.step()
 if(k===3&&s.d>=6.73)step(4)
 if(k===6){
 q.lead=Math.min(16,q.lead+dt*1.67,Math.max(q.lead,s.d-26.5))
 if(s.d>=41.95)step(7)
 }
 if(q.time-saved>1.45&&moved>0)store()
}
function loop(now){
 let gap=now-prev,dt=clamp(gap/1000,.001,.1);prev=now
 if(!dialog){update(dt);$('fade').style.opacity=String(view.film(q,dt));frame++;if(gap>0){frames.push(gap);if(frames.length>600)frames.shift()}}
 render()
 if(frame===1){$('boot').hidden=true;performance.mark('first-game-frame')}
 requestAnimationFrame(loop)
}
window.road={sample:()=>{
 let a=view.hero,gl=view.r.getContext(),v=new Float32Array(1024)
 if(audio.meter)audio.meter.getFloatTimeDomainData(v)
 return {...q.s,shift:readInn(q.s)?.value,mode:q.mode,valid:valid(q.s),time:q.time,e:q.elapsed,dialog,action:hint(),touch,lang:options.lang,phase:q.phase,frame,dt:frames.slice(-1)[0],speed:q.speed,render:view.r.info.render,webgl:gl.getParameter(gl.VERSION),rms:Math.sqrt(v.reduce((a,x)=>a+x*x,0)/v.length),access:access(q.s),wrist:a.arms[1].wrist.getWorldPosition(new (a.root.position.constructor)).toArray()}
},frames:()=>frames.slice()}
requestAnimationFrame(loop)
