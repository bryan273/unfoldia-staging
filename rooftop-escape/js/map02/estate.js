import {floodedFloor} from './inundation.js';
import {traces,squall} from './weather.js';
import {riverNight} from './river-night.js';
import {rooms,portals,byRoom,cell,grade,dist,open,clamp} from './plan.js';
import {fixtures,stations} from './set.js';
import {atelier} from './atelier.js';
import {shell} from './timber.js';
import {furnishings} from './fittings.js';
const {cos,sin,PI:pi}=Math,TAU=2*pi;
const cold=['cistern','pit','court','jetty','alley','descent'];
function atmosphere(k,r,root,b,moving){
  const {box,frame,beam,column,cloth,lathe}=b;
  const outside=['court','jetty','alley'].includes(r.id);
  const dark=r.ch===4;
  for(const l of r.lamps){
    const red=l.shade==='red',blue=l.shade==='blue',offset=l.y;
    frame(l.x,offset,l.z);
    const ceiling=r.h+r.high-(r.id==='stairs'||r.id==='descent'?-grade(l.x,l.z):.047);
    const pole=ceiling-offset-.289;
    if(r.id==='jetty'){
      const joist=17.47+2.69*Math.round((l.z-17.47)/2.69);
      beam('black',[0,3.87-offset,joist-l.z],[0,3.87-offset,0],.083);
      beam('cord',[0,3.87-offset,0],[0,.303,0],.019);
    }else if(outside||r.id==='court'){
      const d=l.z>r.z?-1:1;
      const z=d>0?r.s-l.z-.08:r.n-l.z+.08;
      beam('black',[0,.574,z],[0,.611,-.184*d],.079);
      beam('cord',[0,.593,0],[0,.307,0],.014);
    }else column('black',0,.27,0,.012,Math.max(.081,pole+.03),6);
    const shade=red?'redglow':blue?'glass':'shade';
    const p=red?[[0,.103],[.05,.174],[.157,.234],[.27,.251],[.39,.227],[.48,.171],[.53,.101]]:
      [[0,.121],[.041,.157],[.49,.157],[.53,.123]];
    lathe(shade,0,-.265,0,p,20);
    for(let i=0;i<10;i++){
      const y=i*.053-.239,rad=red?.252*Math.sqrt(Math.max(.1,1-y*y/.079)):.161;
      column(red?'silk':'cord',0,y,0,rad,.006,20);
    }
    for(const s of [-1,1]){
      column('black',0,.288*s-.037,0,.136,.072,18);
      column('gilt',0,.326*s-.013,0,.089,.023,18);
    }
    if(!red)for(let i=0;i<6;i++)column('black',.159*cos(i*TAU/6),-.261,.159*sin(i*TAU/6),.008,.522,6);
    column('silk',0,-.529,0,.031,.218,9,.011);
    column('gilt',0,-.397,0,.032,.021,10);
    if(red){
      for(const sign of [0,pi])k.label(root,'囍',.205,.284,l.x,offset,l.z+.256*cos(sign),sign,'#5c1a0f');
    }
  }
  frame();
  if(r.id==='jetty'){
    moving.river=riverNight(k,root);
    // Oiled paper escorts stand in the shallows. They sink only after the register is put right.
    for(let i=0;i<5;i++){
      const side=i%2?1:-1,x=.42+side*(4.24+.507*i),z=24.14+i*.631;
      const escort=k.group(root,x,-1.183-.23*sin(28*i),z,Math.atan2(.54-x,21.97-z));
      k.model('retainer',escort,0,0,0,0,1.16);
      moving.ford.push({escort,i,depth:escort.position.y});
    }
    // A covered wharf open on three sides, with staggered silhouettes beyond the channel.
    for(let i=0;i<3;i++){
      const radius=23+i*8,curve=u=>(u-.5)*pi*1.024;
      cloth(i===0?'ash':'rock',256,1,(u,t)=>{
        const a=curve(u),h=1.3+i*1.31+2.23*sin(39*u+i*1.21)+1.14*sin(23*u)+.48*cos(u*104)+.283*cos(289*u)+.089*sin(u*537);
        return [.5+sin(a)*radius,-.62+t*(2.653+h),20+cos(a)*radius];
      },19,5,.52);
    }
    for(let j=0;j<13;j++){
      const x=-19+j*3.47,z=43.5+2.62*sin(j*35.123),h=1.752+.77*cos(j*8.4);
      frame(x,-.514,z,.484*cos(j));
      box('ash',0,h/2,0,3.407,h,3.086);
      for(const s of [-1,1]){
        box('black',0,h+.35,.983*s,3.99,.111,2.35,s*.372);
        const pane=j%3===1||s<0&&j%2?'shade':'black';
        box(pane,s*.793,h*.587,-1.566,.551,.536,.031);
        for(let t=-2;t<=2;t++)box('black',s*.793+.14*t,h*.587,-1.596,.031,.559,.024);
        for(const y of [-.254,.069,.254])box('elm',s*.793,h*.587+y,-1.606,.623,.033,.021);
        for(let j=0;j<4;j++)box('black',0,h+.8-j*.198,s*(.143+.524*j),4.118,.065,.078,s*.371);
        column('black',1.288*s,-.052,-1.661,.096,h+.09,8);
        column('black',1.571*s,-.146,-2.203,.114,.657,7);
      }
      box('elm',0,.23,-1.93,3.659,.233,.992);
      box('black',0,h+.887,0,4.173,.113,.204);
    }
    frame();
    for(const s of [-1,1]){
      beam('cord',[.49+s*.26,.326,21.789],[.5+s*1.436,.146,21.214],.036);
      column('elm',.5+s*1.436,-.551,21.214,.083,.883);
      for(let i=0;i<4;i++)column('cord',.5+s*1.436,.016+i*.044,21.214,.109,.038);
      for(let j=0;j<3;j++){
        const z=23.286+j*2.673;
        beam('black',[.5+s*3.426,3.296,z],[.5+s*3.426,3.913,z],.174);
      }
    }
  }
  if(r.id==='office'){
    box('black',-10.41,2.928,6.333,3.39,.714,.171);
    for(const s of [-1,1]){
      box('gilt',-10.41,2.928+s*.292,6.431,3.231,.022,.023);
      box('gilt',-10.41+s*1.607,2.928,6.431,.022,.601,.023);
    }
    k.label(root,'沈记义渡',2.11,.48,-10.41,2.937,6.432);
    for(const [x,t] of [[-14.51,'夜雨孤舟渡'],[-11.94,'归人莫问名']])k.label(root,t,.201,1.593,x,1.446,6.261,0,'#1e1209','#922419');
    const drowned=k.group(root,-10.348,.869,10.74),p=k.batch(drowned);
    for(let i=0;i<5;i++)p.column('redglow',(i%3-1)*.489,.115,(Math.floor(i/3)-.5)*.421,.126,.002,18);
    p.end();moving.omens.push({o:drowned,show:s=>s.flags.key&&!s.flags.ledger});
  }
  if(r.id==='hall'){
    frame(-1.89,0,-17.73);
    box('black',0,3.36,0,5.48,.884,.16);
    for(const s of [-1,1]){
      box('gilt',0,3.36+s*.36,.09,5.312,.024,.018);
      box('gilt',s*2.65,3.36,.09,.024,.748,.019);
      cloth('silk',43,19,(u,v)=>[s*(2.95+1.1*u+.31*sin(v*pi)),.108+v*4.28,.531+.112*cos(u*39+v*3)]);
      k.label(root,s<0?'水有源兮木有本':'人知返兮魂知归',.237,2.1,-1.89+s*2.231,1.623,-17.596,0,'#e4b56a','#40110c');
    }
    k.label(root,'慎终追远',3.33,.59,-1.89,3.371,-17.632);
    for(let i=-2;i<=2;i++){
      box('crimson',i*.77,1.437,.021,.662,2.48,.077);
      k.label(root,['福','禄','寿','世','昌'][i+2],.39,.39,-1.89+i*.77,2.363,-17.636);
    }
  }
  if(r.id==='suite'||r.id==='inner'||r.id==='shrine'){
    for(let i=-1;i<=1;i++){
      frame(r.x,r.h+r.high-.33,r.z+i*2.54);
      cloth('silk',41,8,(u,v)=>[(u-.5)*(r.w-.11),-.801*sin(pi*u)+.059*cos(19*u+v*9),.78*(v-.5)]);
      for(const s of [-1,1])column('gilt',s*(r.w/2-.18),-.319,0,.053,.488,12);
    }
    frame();
    k.label(root,'囍',1.01,1.01,r.x,2.235,r.n+.264,0,'#ac291b');
  }
  if(r.id==='workshop'){
    for(let i=0;i<6;i++){
      const x=-17.37-i*1.311;
      beam('cord',[x,3.93,-2.3],[x,2.71,-2.3],.009);
      for(let j=0;j<7;j++){
        const a=j*TAU/7;
        beam('reed',[x+.22*sin(a),2.49,-2.3+.19*cos(a)],[x+.101*sin(a),2.749,-2.3+.094*cos(a)],.021);
        beam('reed',[x+.22*sin(a),2.49,-2.3+.19*cos(a)],[x+.12*sin(a),2.216,-2.3+.098*cos(a)],.017);
      }
      column('rice',x,2.196,-2.3,.116,.022);
    }
  }
  frame();
  // Damp paper catches in the lee of each sill. No debris on the stair gradient.
  if(!['stairs','descent','jetty','cistern','pit','court'].includes(r.id)){
    for(let i=0;i<24;i++){
      const x=r.l+.39+(r.w-.78)*k.rand(),z=r.n+.459+(r.d-.99)*(i%2?k.rand()*.15:1-k.rand()*.19);
      const u=k.rand()*2.4;
      box(i%5?'joss':'silk',x,r.h+.006,z,.072,.003,.147,0,u);
      box('ink',x,r.h+.008,z,.03,.001,.037,0,u);
    }
    for(let i=0;i<3;i++){
      const x=r.x+(k.rand()-.5)*r.w*.79,z=r.z+(k.rand()-.5)*r.d*.74;
      k.contact(root,x,r.h+.004,z,1.644+k.rand(),.73+k.rand(),i?'mud':'soot');
    }
  }
  if(r.id==='pit'){
    // The prints climb out of the water towards the chain on the exit.
    const print=k.basic('drowned-fingers',{map:k.load('surfaces/wet-palm',true,false),transparent:true,opacity:.87,depthWrite:false});
    for(let j=0;j<7;j++){
      const x=40.342-j*.946,h=.684+.166*j+.123*cos(j*26);
      const mark=k.mesh(root,new k.T.PlaneGeometry(.288,.367),print,x,r.h+h,5.829,false);
      mark.rotation.set(0,pi,-1.043+.43*sin(27*j),'YXZ');mark.scale.x=j%2?-1:1;
      moving.omens.push({o:mark,show:s=>s.flags.gather&&(s.tick||0)-(s.latches?.gather??-100)>j*6});
    }
  }
  if(r.surface==='water'){
    // A drowned sash caught under a corner of the trough traces the way through the water.
    const rope=r.id==='cistern'?[[31.14,.633,3.41],[31.21,.748,3.03],[31.38,.247,2.71],[31.95,.241,2.32],[32.98,.239,1.86]]:
      [[33.02,.238,1.86],[34.52,.237,1.67],[35.89,.241,.724],[36.28,.237,-.75],[36.34,.81,-1.351],[36.39,.849,-1.521]];
    for(let i=1;i<rope.length;i++){
      const [x,h,z]=rope[i-1],[u,v,w]=rope[i],a=Math.atan2(u-x,w-z);
      cloth('indigo',3,17,(f,t)=>[x+(u-x)*t+cos(a)*((f-.5)*.074+.076*sin(t*6.28)),r.h+h+t*(v-h)+.006*cos(11*t+f*2),z+(w-z)*t-sin(a)*((f-.5)*.074+.076*sin(t*6.28))]);
    }
    for(let i=0;i<4;i++){
      const x=r.l+.9+i*1.44,z=r.n+.271;
      const h=1.13+.29*sin(i*13.84);
      beam('cord',[x,r.h+r.high-.02,z],[x,r.h+h,z],.012);
      for(let j=0;j<4;j++)column('cord',x,r.h+h+j*.023,z,.039,.021,9);
      cloth('indigo',8,21,(f,t)=>[x+(.5-f)*(.036+.127*t),r.h+h+.029-.497*t,z+.028*sin(t*9+f*4)]);
    }
  }
  if(outside||r.surface==='water'){
    const base=r.id==='court'?-.206:r.id==='jetty'?-.536:r.surface==='water'?-2.162:.009;
    if(r.id!=='alley'&&r.id!=='jetty'){
      moving.waters.push(floodedFloor(k,r,root,base));
    }
    if(outside){
      for(let i=0;i<(r.id==='alley'?5:0);i++){
        const x=r.x+(k.rand()-.5)*(r.w-3),z=r.z+(k.rand()-.5)*(r.d-3);
        k.contact(root,x,grade(x,z)+.013,z,1.93+k.rand(),1.49+k.rand(),'pool');
      }
      const count=r.id==='jetty'?1272:878,array=new Float32Array(count*6);
      for(let i=0;i<count;i++){
        let x=r.l+k.rand()*r.w,z=r.n+k.rand()*r.d;
        const y=k.rand()*8;
        if(r.id==='jetty'){
          if(i%2)x=.5+(i%4===1?-1:1)*(4.55+k.rand()*3.938);
          else {x=.5+(x-.5)*2.9;z=30.26+k.rand()*8.54;}
        }
        array.set([x,y,z,x-.014,y+.071+k.rand()*.115,z-.028],6*i);
      }
      const geo=k.keep(new k.T.BufferGeometry());geo.setAttribute('position',new k.T.BufferAttribute(array,3));
      const lines=new k.T.LineSegments(geo,k.keep(new k.T.LineBasicMaterial({color:0xb5daef,transparent:true,opacity:.187,depthWrite:false})));
      root.add(lines);moving.rain.push(lines);
    }
  }
}

export function estate(T,scene,camera,renderer,quick=false){
  const k=atelier(T,scene,renderer,quick),sectors=new Map(),doors=new Map(),diagnostics=new Map();
  const moving={ford:[],faces:[],retinue:[],omens:[],waters:[],rain:[],notes:new Map(),cabinets:new Map()};
  const color=new T.Color(0x111b23);
  scene.background=color;scene.fog=new T.FogExp2(color,.043);
  const mist=scene.fog,hemi=new T.HemisphereLight(0xb9d4f9,0xbc795e,.57);
  scene.add(hemi);
  const lamps=Array.from({length:4},()=>{const light=new T.PointLight(0xffb36e,0,6.9,2);scene.add(light);return light;});
  const core=new T.SpotLight(0xffce93,17,9.45,.53,.96,1.8);
  core.castShadow=true;core.shadow.mapSize.set(768,768);core.shadow.camera.near=.13;
  core.shadow.camera.far=10;core.shadow.bias=-.00028;core.shadow.normalBias=.013;
  const halo=new T.PointLight(0xffb77d,4.6,6.35,1.76);
  const moon=new T.PointLight(0x99c4f3,7,11,2);
  scene.add(core,core.target,halo,moon,camera);
  const pointer=new T.Vector3(),swing=k.group(camera);
  // The wick is attached below the grip, so sprint pitch rotates the entire frame.
  const lantern=k.model('lantern',swing,0,-.465,0,.16,1,true);
  k.model('grip',swing,0,-.465,0,.16,1,true);
  const seen=new Set();
  function construct(id){
    if(sectors.has(id))return sectors.get(id);
    const r=byRoom[id],root=k.group();root.name=id;root.visible=false;
    k.zone(id);
    const b=k.batch(root);
    shell(k,r,root,b,doors);furnishings(k,r,root,b,moving);atmosphere(k,r,root,b,moving);b.end();traces(k,r,root,moving);
    sectors.set(id,root);
    return root;
  }
  let current,adjacent=[],diagnostic=false,lastKey='',pulse=0;
  function reveal(here,flags){
    const key=here.id+'|'+Object.keys(flags).filter(q=>flags[q]).join(',');
    if(lastKey===key)return;
    lastKey=key;seen.clear();seen.add(here.id);
    let ring=[here.id];
    for(let i=0;i<3;i++){
      const next=[];
      for(const id of ring)for(const {to,p} of byRoom[id].links){
        if(!seen.has(to)&&open(p,{flags})){next.push(to);seen.add(to);}
      }
      ring=next;
    }
    for(const id of seen)construct(id);
    adjacent=fixtures.sconces.filter(l=>seen.has(l.room));
    current=here;
  }
  function inspect(enable){
    if(enable===diagnostic)return;
    diagnostic=enable;scene.fog=enable?null:mist;
    scene.traverse(o=>{
      if(!(o.isMesh||o.isSkinnedMesh)||o.material.isMeshBasicMaterial&&!o.userData.normalMaterial)return;
      if(enable){
        const m=o.material;
        o.userData.normalMaterial=m;
        if(!diagnostics.has(m))diagnostics.set(m,k.keep(new T.MeshBasicMaterial({
          color:m.color||(m.isShaderMaterial?0x335264:0xffffff),map:m.map||null,vertexColors:m.vertexColors,side:m.side,transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest
        })));
        o.material=diagnostics.get(m);
      }else if(o.userData.normalMaterial){o.material=o.userData.normalMaterial;delete o.userData.normalMaterial;}
    });
  }
  function update(s,pos,time,dt,view={}){
    const flags=s.flags,here=cell(pos.x,pos.z)||byRoom.office;
    reveal(here,flags);
    camera.getWorldDirection(pointer);
    // Clip around actual open portals. Include the next room when standing in its sill.
    const visible=new Set([here.id]);
    for(const id of visible)for(const {p,to} of byRoom[id].links){
      if(!seen.has(to)||visible.has(to)||!open(p,s))continue;
      const dx=p.x-camera.position.x,dz=p.z-camera.position.z;
      const near=Math.hypot(dx,dz)<1.74;
      if(near||dx*pointer.x+dz*pointer.z>-.6*p.width)visible.add(to);
    }
    for(const [id,root] of sectors)root.visible=visible.has(id);
    for(const [name,parts] of doors){
      const age=(s.tick||0)-(s.latches?.[name]??-1000);
      const shake=(s.tick||0)-(s.latches?.knock??-1000);
      for(const {g,base,bar,w,panels,stain} of parts){
        const fly=!!flags[name],t=fly?clamp(age/14,0,1):0;
        if(stain){
          stain.visible=!!flags.knock;
          const grow=clamp((shake-6)/7,.012,1);
          stain.scale.set(.38+.62*grow,grow,1);
        }
        g.visible=t<1;
        if(!g.visible)continue;
        const hit=stain&&shake<26?sin(1.718*shake)*.034*Math.exp(-.132*shake):0;
        const lift=clamp(t*3.5,0,1);
        bar.rotation.z=-.128*lift+hit*.311;
        bar.position.y=.281*lift;bar.visible=t<.27;
        g.position.y=base+hit*.34;
        const span=clamp((t-.116)/.884,0,1);
        const move=.5-.5*cos(pi*span);
        for(let i=0;i<2;i++){
          const door=panels[i];door.position.x=(i?1:-1)*w*.522*move;
          door.position.z=hit-.11*move;
          door.rotation.y=(i?1:-1)*hit*.62;
        }
      }
    }
    for(const o of moving.omens)o.o.visible=!!o.show(s);
    for(const {escort,i,depth} of moving.ford){
      escort.visible=!!flags.river&&!flags.burn;
      escort.position.y=depth+.047*sin(time*1.534+i);
      escort.rotation.z=.049*sin(time+i);
    }
    if(moving.hood){
      const {hood,head}=moving.hood;
      hood.visible=!!flags.knock&&!flags.cloak;
      const proximity=clamp(3.69-Math.hypot(pos.x+9.77,pos.z-2.56),0,1);
      const angle=.54*clamp((pos.z-2.56)*.52,-1,1);
      head.rotation.y=.321*(1-proximity)+angle*proximity;
      head.rotation.x=-.23+.389*proximity;
      hood.rotation.z=.041*sin(time*2.86);
    }
    moving.votives?.(s,time);
    if(moving.wellFace){
      const head=moving.wellFace,dt=(s.tick||0)-(s.latches?.rope??-100);
      const peek=flags.stone&&!flags.rope&&dist(pos,stations.rope)<1.914;
      const beat=peek?.57:!flags.rope?0:dt<25?clamp(.62+dt*.053,0,1):clamp(1-(dt-25)*.054,0,1);
      head.visible=beat>0;
      head.position.y=grade(1.98,-.17)+.379+.203*beat+.007*sin(time*4.39);
      moving.ripples.forEach((mesh,i)=>{
        const phase=(time*.533+i/3)%1;
        mesh.visible=beat>.13||flags.rope&&dt<73;
        mesh.scale.setScalar(.123+phase*.348);
        mesh.material.opacity=.16*(1-phase);
      });
      head.rotation.z=.116*sin(time*2.377);
    }
    for(const {face,x,z,j,yaw,tip} of moving.faces){
      if(!face.parent.parent.visible)continue;
      const t=clamp(((s.tick||0)-(s.latches?.pattern??1e7)-Math.abs(j)*2.19)/4.37,0,1);
      face.rotation.y=yaw*(1-t)+t*clamp(Math.atan2(pos.x-x,pos.z-z),-1.24,1.24);
      face.rotation.x=tip*(1-t)-t*(.11+.077*sin(time*.73+j));
    }
    const tension=flags.binding?1:(s.trials?.binding?.trace?.length||0)/6;
    for(const {ret,start,end} of moving.retinue)ret.rotation.y=start+tension*(end-start);
    for(const [id,o] of moving.notes)o.visible=!flags[id]||['ledger','invoice','portrait','mirror','contract','rubbing','river','restore'].includes(id);
    for(const [id,doors] of moving.cabinets){
      const travel=view.cover?.prop===id?view.travel:0;
      const contact=travel>.95&&Object.values(s.mobs).find(a=>a.active&&a.inspect===id);
      const rap=contact?Math.exp(-(((contact.progress-.4)*28)**2))+Math.exp(-(((contact.progress-.738)*31)**2)):0;
      const spread=sin(pi*travel)+.038*rap;
      doors[0].rotation.y=-spread*1.19;doors[1].rotation.y=spread*1.19;
    }
    for(const lines of moving.rain)if(lines.parent.visible)lines.position.y=-.246-(time*5.44%1.87);
    for(const animate of moving.waters)animate(time,pos,view.walk||0);
    if(moving.boat){
      moving.boat.position.y=-.437+.028*sin(time*1.25);
      moving.boat.rotation.z=.024*sin(time*1.633);
    }
    const outdoor=cold.includes(here.id);
    color.setHex(here.id==='jetty'?0x304257:outdoor?0x182839:0x101821);
    const window=sectors.get(here.id).userData.window;
    const flash=squall(time),lightning=flash*(outdoor?1:window?.43:.084);
    for(const [patch,alpha] of k.projections)patch.opacity=(alpha+flash*.384)*(diagnostic?0:1);
    if(moving.river)moving.river(time,lightning);
    const stair=here.id==='descent'||here.id==='stairs';
    if(window)moon.position.set(window.x,window.y,window.z);
    else moon.position.set(here.x,stair?grade(here.x,here.z)+1.77:here.h+Math.min(here.high-.94,3.68),here.z+.32);
    moon.intensity=(stair?3.3:window?15.2:outdoor?31.8:5.62)+62*lightning;
    if(here.id==='jetty'){moon.position.set(-1.15,3.17,25.39);moon.intensity=23+71*lightning;}
    hemi.intensity=(outdoor?.85:.579)+lightning*1.13;
    const sources=adjacent;
    for(const l of sources)l.distance=dist(l,pos)+(l.room===here.id?0:2.74);
    sources.sort((a,b)=>a.distance-b.distance);
    for(let j=0;j<lamps.length;j++){
      const l=lamps[j],src=sources[j];
      if(!src){l.intensity=0;continue;}
      const f=src.shade==='blue'?0x97c9fa:src.shade==='red'?0xff612d:0xffb775;
      l.position.set(src.x,src.y-.349,src.z);l.color.setHex(f);
      l.intensity=(src.shade==='blue'?.81:.64)*src.power*(.976+.026*sin(time*13.71+src.x)+.014*sin(time*23+src.z))*(here.id===src.room?1:.4);
    }
    const focus=view.focus||0,run=view.run||0,travel=view.travel||0,stress=view.stress||0;
    pulse+=dt*7.91;
    const walk=view.walk||0,bob=sin(view.stride||0)*walk;
    const flutter=.988+.019*sin(pulse*1.8)+stress*.165*sin(pulse*4.7)*sin(pulse*1.6);
    const tremble=stress*sin(pulse*2.77);
    core.position.copy(camera.position);core.position.y-=.125;
    core.target.position.copy(camera.position).addScaledVector(pointer,2.66);
    core.angle=.737-.322*focus;core.penumbra=.977;
    const study=view.near? .39:1;
    core.intensity=(11.7+21.2*focus)*flutter*(1-travel)*study;
    halo.position.copy(camera.position).addScaledVector(pointer,.07);halo.position.y-=.253;
    const probing=travel&&Object.values(s.mobs).some(a=>a.active&&a.inspect===view.cover?.prop);
    if(probing){
      halo.position.addScaledVector(pointer,.461);
      halo.position.y+=.084;
    }
    halo.intensity=3.53*flutter*(1-.45*focus)*(1-(probing?.948:.975)*travel);
    const halfFov=Math.tan(pi*camera.fov/360);
    const left=Math.min(.401,.325*camera.aspect)*halfFov/.65;
    swing.position.set(left+.014*bob+.005*tremble,-.114-.064*run+.012*sin(pulse*.58)+.017*walk*cos(2*view.stride||0)-.482*travel,-.538);
    swing.rotation.set(.089+.139*run+.034*sin(pulse*.62),-.24+.079*bob,-.054-.048*bob+.021*tremble);
    swing.scale.setScalar(.488);swing.visible=!view.noHand&&!diagnostic&&travel<.995;
  }
  function dispose(){core.shadow.dispose();k.dispose();}
  return {k,core,doors,sectors,moving,lantern,swing,construct,update,inspect,dispose,ready:k.ready,
    get room(){return current?.id},get diagnostic(){return diagnostic}};
}
