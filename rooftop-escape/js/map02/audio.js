// Each edge carries the actual threshold and its acoustic treatment.
const edges=[
  ['office','west',-12,4.11,'D1'],['west','gallery',-7,-7.2],['gallery','hall',-2,-8],
  ['hall','lane',7,-11.19,'D3'],['lane','chamber',10.51,-4.14,'cloth'],
  ['chamber','alcove',13,-3.02,'cloth'],['chamber','alley',13.34,4.04],
  ['alley','gallery',7,8,'D5'],['gallery','office',-6.14,9.5,'D6'],
  ['gallery','gate',0,10.08,'D7'],['gate','jetty',0,13.21,'gate']
];
export function room({x,z}){
  if(x<-7)return z>=4.11?'office':'west';
  if(x>7){
    if(z>4.04)return 'alley';
    if(x<10.51)return 'lane';
    return z<-3&&x>11.7?'alcove':'chamber';
  }
  return z<-8?'hall':z>13.21?'jetty':z>10.08?'gate':'gallery';
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function path(listener,source,s){
  const end=room(source),q=[{cell:room(listener),at:listener,seen:[],length:0,db:0,hz:19000,doors:0}];
  let best;
  while(q.length){
    const r=q.pop();
    if(r.cell===end){
      const length=r.length+distance(r.at,source),cost=length-r.db;
      if(!best||cost<best.cost)best={...r,length,cost,point:r.first||source};
      continue;
    }
    for(const [a,b,x,z,key] of edges){
      if(r.cell!==a&&r.cell!==b)continue;
      const next=r.cell===a?b:a;
      if(r.seen.includes(next))continue;
      const cloth=key==='cloth',closed=key&&!cloth&&(key==='gate'?!s.gate:s.doors[key]!=='open');
      const at={x,z,y:1.4};
      q.push({cell:next,at,first:r.first||at,seen:[...r.seen,r.cell],length:r.length+distance(r.at,at),
        db:r.db-(closed?12:cloth?4:0),hz:Math.min(r.hz,closed?1400:cloth?4500:19000),doors:r.doors+(closed?1:0)});
    }
  }
  return best;
}
const clips={bell:'ferry_bell',scratch:'fibre_taut',heel:'heel_pair',cry:'paper_snag',breath:'veil_inhale',
  cough:'ally_cough',knock:'bride_knock_three',step:'step_board',latch:'bolt_lift',creak:'joist',paper:'paper_snag'};
export function houseAudio(){
  let ctx,master,send,ir,position,state,inside,prev='',last=-1,singing=false,sung=false;
  const voices=new Set(),buffers=new Map(),loops=new Map(),stats={};
  function load(key){
    if(!buffers.has(key)){
      const owner=ctx;
      buffers.set(key,fetch('assets/map02/audio/'+key+'.mp3').then(r=>r.arrayBuffer())
        .then(data=>owner.decodeAudioData(data)).catch(()=>null));
    }
    return buffers.get(key);
  }
  function activate(){
    if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return;}
    if(!window.AudioContext)return;
    ctx=new AudioContext();
    master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
    send=ctx.createGain();send.input=ctx.createGain();send.gain.value=.21;send.connect(master);
    for(const k of ['bowl_wet_pair','bride_knock_three','heel_pair','bolt_lift','fibre_taut','singer_phrase_cut','joist'])load(k);
  }
  function spatial(v){
    if(!position||!v.point)return;
    const r=path(position,v.point,state),{x,y,z}=r.point,t=ctx.currentTime;
    v.p.positionX.value=x;v.p.positionY.value=y;v.p.positionZ.value=z;
    v.filter.frequency.setTargetAtTime(inside?860:r.hz,t,.04);
    const gain=r.length>22||r.doors>1?0:10**(r.db/20)*Math.min(1,(distance(position,r.point)+1)/(r.length+1));
    v.gain.gain.setTargetAtTime(gain*v.level,t,.04);
    if(!v.started){v.gain.gain.value=gain*v.level;v.started=true;}
    stats[v.key]={hz:r.hz,db:r.db,model:v.p.panningModel,x,z};
  }
  function play(key,point,level,loop=false){
    if(!ctx||voices.size>=32||point&&[...voices].filter(v=>v.point).length>=16)return;
    const v={key,point,level,nodes:[]};voices.add(v);
    function clean(){voices.delete(v);for(const n of v.nodes)n.disconnect();}
    v.stop=()=>{if(v.src)v.src.stop();clean();};
    load(key).then(buf=>{
      if(!voices.has(v)||!ctx)return;
      if(!buf){clean();return;}
      const src=v.src=ctx.createBufferSource(),g=v.gain=ctx.createGain();
      src.loop=loop;src.buffer=buf;src.onended=clean;v.nodes.push(src,g);
      g.gain.value=point||loop?0:level;
      if(point){
        const p=v.p=ctx.createPanner(),f=v.filter=ctx.createBiquadFilter();
        p.panningModel=[...voices].filter(a=>a.p?.panningModel==='HRTF').length<8?'HRTF':'equalpower';
        p.refDistance=1.2;p.rolloffFactor=1.1;
        v.nodes.push(f,p);src.connect(f).connect(g).connect(p);p.connect(master);p.connect(send.input);
        spatial(v);
      }else src.connect(g).connect(master);
      src.start();
    });
    return v;
  }
  function cue(kind,x,y,z,delay=0){
    if(!ctx||kind==='heel'&&delay)return; // Second foot is in the recording.
    play(clips[kind]||kind,{x,y,z},kind==='drip'?.069:kind==='step'?.18:.76);
  }
  let singer;
  function sing(on){
    if(!on&&singing){singer?.stop();singing=false;}
    if(on&&!sung&&ctx){singer=play('singer_phrase_cut',{x:13,y:1.57,z:-4},.74);singing=sung=true;}
  }
  function update(camera,dir,volume,hidden,s,moving){
    if(!ctx)return;
    const l=ctx.listener,t=ctx.currentTime;
    position=camera.position;state=s;inside=hidden;
    for(const a of ['X','Y','Z']){
      l['position'+a].value=position[a.toLowerCase()];
      l['forward'+a].value=dir[a.toLowerCase()];
    }
    master.gain.setTargetAtTime(volume,t,.035);
    const cell=room(position),zone=inside?'cabinet':['office','hall','gate'].includes(cell)?cell:cell==='jetty'?'gate':'gallery';
    const key=zone+':'+s.revision;
    if(t-last<.1&&prev===key)return;
    prev=key;last=t;
    if(zone!==stats.room){
      stats.room=zone;
      load('ir_'+zone).then(buf=>{
        if(!ctx||stats.room!==zone||!buf)return;
        ir?.disconnect();send.input.disconnect();ir=ctx.createConvolver();ir.buffer=buf;
        send.input.connect(ir).connect(send);
      });
    }
    const hunt=s.stage==='pursuit',bed=inside?.026:hunt||s.stage==='warning'?.055:.137;
    const levels={rain_tile_in:cell==='office'||cell==='west'?bed:0,rain_jetty:zone==='gate'?bed:0,
      rain_court:!['office','west','gate','jetty'].includes(cell)?bed:0,
      breath_rest:!moving&&!hidden?.023:0,breath_run:moving&&!hidden?.078:0,breath_hide:hidden?.083:0,
      heart_near:hunt?.17:0,heart_soft:hidden&&!hunt?.089:0};
    for(const [k,v] of Object.entries(levels)){
      if(v&&!loops.get(k))loops.set(k,play(k,null,0,true));
      loops.get(k)?.gain?.gain.setTargetAtTime(v,t,.21);
    }
    for(const v of voices)if(v.p)spatial(v);
  }
  return {activate,sing,update,cue,stats,ack:()=>play('ally_ack',null,.14),get count(){return voices.size},dispose(){
    if(!ctx)return;
    for(const v of voices)v.stop();
    ir?.disconnect();send.input.disconnect();send.disconnect();master.disconnect();
    loops.clear();buffers.clear();ctx.close();ctx=null;
  }};
}