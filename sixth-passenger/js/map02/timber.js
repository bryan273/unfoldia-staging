import {byRoom,grade,clamp} from './plan.js';
import {bayLight} from './weather.js';
import {wallSegments} from './navigation.js';
const pi=Math.PI,tau=pi*2,{sin,cos}=Math;
const headings={l:pi/2,r:-pi/2,n:0,s:pi};
const exposed=new Set(['court','jetty','alley']);
// Wall coordinates face into their own room. The two faces have independent trim and weathering.
function pointOn(r,side,u){
  return side==='n'||side==='s'?[u,r[side]]:[r[side],u];
}
function lattice(b,x,y,z,w,h,pattern){
  const {box,beam}=b;
  box('glass',x,y,z,w,h,.036);
  for(const s of [-1,1]){
    box('black',x+s*w*.5,y,z+.07,.104,h+.24,.16);
    box('black',x,y+s*h*.5,z+.07,w+.22,.113,.17);
    box('elm',x,y+s*(h*.5-.146),z+.051,w,.047,.073);
    box('elm',x+s*(w*.5-.127),y,z+.051,.035,h,.071);
  }
  const n=Math.max(2,Math.floor(w/.33)),unit=(w-.24)/n;
  for(let i=0;i<n;i++){
    const a=x-w/2+.12+unit*i,c=a+unit/2,center=y+.035*sin(i*3.2);
    box('black',a,y,z+.049,.037,h-.262,.071);
    if(pattern){
      box('elm',c,center,z+.07,.027,h-.268,.046);
      for(const s of [-1,1]){
        beam('black',[a,center,z+.082],[c,center+s*.283,z+.082],.031);
        beam('black',[c,center+s*.283,z+.082],[a+unit,center,z+.082],.031);
      }
    }else{
      for(const s of [-1,1])box('elm',c,center+s*.376,z+.073,unit,.042,.079);
      box('black',c,y,z+.065,.034,.743,.056);
    }
  }
  box('elm',x,y-h/2-.093,z+.117,w+.41,.091,.351);
}
function wallPanel(k,r,root,b,side,span,j){
  const {frame,box,column,beam}=b;
  const [x,z]=pointOn(r,side,span.mid),a=headings[side],length=span.len;
  const courtyard=exposed.has(r.id),tall=r.high;
  const stone=r.surface==='water',hall=r.id==='hall',suite=r.ch===4&&!stone;
  const sheltered=(side==='n'||side==='l')!==(j%2===1);
  const wallMat=stone?'rock':suite&&r.id!=='dowry'&&!sheltered?'crimson':sheltered?'ochre':'plaster',cap=courtyard?3.44:tall;
  frame(x,r.h,z,a);
  const lower=courtyard?-.56:-.09;
  box(stone?'rock':courtyard?'ash':wallMat,0,(tall+lower)/2,.052,length+.025,tall-lower+.05,.107,0,0,0,courtyard?.73:1);
  for(const [y,h,d,mat] of [[.112,.278,.149,'rock'],[.282,.097,.18,'black'],[cap-.28,.246,.231,'black'],[cap-.41,.044,.231,'reed']]){
    box(mat,0,y,d/2+.007,length+.024,h,d);
  }
  const windows=length>3.7&&(
    r.id==='office'&&['l','s'].includes(side)||r.id==='loft'&&side==='l'||r.id==='workshop'&&side==='s'||
    r.id==='drying'&&side==='n'||r.id==='dyes'&&side==='r'||r.id==='baggage'&&side==='r'||
    r.id==='kitchen'&&side==='n'||r.id==='suite'&&side==='n'||r.id==='porch'&&side==='l'||
    r.id==='waiting'&&side==='s'||r.id==='bindery'&&side==='l'||r.id==='annex'&&side==='n'||r.id==='rigging'&&side==='s'||courtyard||r.id==='quay'&&side==='s');
  const bays=Math.max(1,Math.round(length/(windows?3.7:3.07))),bay=length/bays;
  for(let i=0;i<=bays;i++){
    const u=-length*.5+bay*i;
    if(length<.48)break;
    box(hall||suite?'crimson':'black',u,cap/2,.149,.162,cap,.172);
    box('rock',u,.209,.149,.245,.42,.249);
    if(i===bays)continue;
    const mid=u+bay/2;
    if(windows&&bay>1.41){
      lattice(b,mid,1.866,.145,bay-.62,1.52,(i+j)%2===0);
      bayLight(k,r,root,x+cos(a)*mid,z-sin(a)*mid,side,bay-.338,courtyard,i+j);
      if(courtyard){
        const count=Math.ceil(bay/.205);
        for(let q=0;q<count;q++){
          const v=mid+(q+.5-count*.5)*bay/count;
          box('ash',v,3.14,.59,bay/count,.068,1.24,.294);
          beam('rock',[v,3.37,.051],[v,3.011,1.219],.065,.098);
          column('ash',v,2.951,1.192,.072,.105,8);
        }
        box('black',mid,2.981,1.097,bay,.143,.161);
        for(const s of [-1,1])beam('elm',[mid+s*bay*.36,2.49,.18],[mid+s*bay*.36,3.051,.984],.112);
      }
    }else if(!stone&&bay>.51){
      const height=suite||hall?1.055:.658;
      box('black',mid,.305+height/2,.158,bay-.18,height,.076);
      box('elm',mid,.305+height,.175,bay-.146,.075,.124);
      const n=Math.ceil(bay/.23);
      for(let j=0;j<n;j++)box(j%4?'elm':'black',u+.104+(j+.5)*(bay-.21)/n,.305+height/2,.199,(bay-.21)/n-.007,height-.092,.026,0,0,0,.64);
    }else if(stone){
      const start=(.37*i+.12*j)%1;
      b.cloth('ballast',28,22,(u,v)=>[mid+(u-.5)*bay,v*(tall-.13),.136+.007*sin(u*29+v*11)],bay/3.57,1,.88,start);
      if(bay>1.56)bayLight(k,r,root,x+cos(a)*mid,z-sin(a)*mid,side,bay-.21,true,i);
    }
    if(bay>2.07){
      for(const s of [-1,1]){
        const t=mid+s*(bay*.5-.11);
        beam('elm',[t,cap-1.007,.177],[t-s*.61,cap-.349,.177],.103,.113);
        box('black',t-s*.16,cap-.629,.221,.411,.071,.063);
      }
    }
  }
}
function stair(k,r,root,b){
  const {box,frame,beam}=b;
  const loft=r.id==='stairs',length=loft?r.w:r.d,rise=loft?2.4:-2.4,slope=rise/length,width=loft?r.d:r.w;
  const start=loft?[-16,0,9,-pi/2]:[24.4,0,-8,0];
  frame(...start);
  const steps=16,m=length/steps;
  for(let i=0;i<steps;i++){
    const y=(i+.5)*rise/steps,z=(i+.5)*m;
    box(loft?'elm':'rock',0,y-.133,z,width,.276,m+.003);
    box(loft?'black':'wet',0,y-.021,z-Math.sign(slope)*m*.474,width,.049,.081);
    if(i%3===1)for(const s of [-1,1])box('gilt',s*.788,y+.006,z,.027,.006,.105);
  }
  for(const s of [-1,1]){
    const x=(width*.5-.24)*s;
    for(let i=0;i<=8;i++){
      const t=i/8;
      box('black',x,rise*t+.46,t*length,.083,1.1,.083);
      if(i%4===0)box('gilt',x,rise*t+.95,t*length,.099,.05,.096);
    }
    for(const y of [.16,1])beam('elm',[x,y,0],[x,rise+y,length],.111);
    b.cloth(s<0?'plaster':'ochre',6,4,(u,v)=>[s*(width/2-.078),rise*u-.41+v*3.62,length*u],s*1.381,.972,loft?.81:.67,s*.31,loft?.134:.71);
    for(const y of [.083,2.607])beam('elm',[s*(width/2-.078),y,0],[s*(width/2-.078),rise+y,length],.123);
    beam('black',[s*(width/2-.107),2.82,0],[s*(width/2-.107),rise+2.82,length],.152);
    for(let i=0;i<4;i++){
      const h=rise*(i+.5)/4;
      box('black',s*(width/2-.099),1.26+h,length*(i+.5)/4,.125,3.54,.158);
    }
  }
  beam('rafter',[0,3.115,0],[0,rise+3.115,length],width+.197,.117);
  b.cloth('rafter',2,3,(u,v)=>[(u-.5)*(width+.124),rise*v+3.041,length*v],1.3,2.8);
  for(const t of [0,1]){
    for(const s of [-1,1])box('black',s*(width/2-.104),rise*t+1.46,t*length,width-2.04,3.12,.163);
    box('elm',0,rise*t+2.64,t*length,width,.742,.2);
  }
}
function floor(k,r,root,b){
  const {box,frame,cloth,beam}=b;
  frame(r.x,r.h,r.z);
  if(r.id==='court'){
    cloth('wet',24,36,(u,v)=>{
      const x=(u-.5)*r.w,z=(.5-v)*r.d;
      return [x,grade(r.x+x,r.z+z),z];
    },4,6);
    for(const side of ['l','r','s','n']){
      const horiz=side==='s'||side==='n';
      const length=horiz?r.w:r.d,steps=Math.ceil(length/1.34);
      const [x,z]=pointOn(r,side,horiz?r.x:r.z);
      frame(x,r.h,z,headings[side]);
      for(let i=0;i<steps;i++){
        const u=(i+.5-steps/2)*length/steps;
        box('rock',u,-.08,.255,length/steps-.009,.157,.515);
        box('flag',u,-.156,.758,length/steps-.009,.15,.521);
      }
    }
    return;
  }
  if(r.id==='jetty'){
    frame(0,0,0);
    box('wet',.5,-.652,39,96,.13,46);
    for(let j=0;j<23;j++){
      const z=16.13+j*.244,y=grade(.52,z);
      box(j%6?'plank':'elm',.5,y-.061,z,8.94,.121,.241,0,0,(k.rand()-.5)*.001);
    }
    for(const s of [-1,1]){
      for(let j=0;j<5;j++){
        const x=.5+s*3.426,z=17.47+2.69*j;
        b.column('black',x,-.653,z,.112,4.06,11);
        for(const y of [.08,.12,.16,.2,.24])b.column('cord',x,y,z,.129,.037);
        beam('elm',[x,2.75,z],[x-s*.88,3.878,z],.123);
      }
      box('black',.5+s*3.426,3.41,23,.18,.19,14);
    }
    return;
  }
  const wood=r.surface==='elm',stone=r.surface==='slate';
  box(wood?'black':'rock',0,-.148,0,r.w+.047,.21,r.d+.047,0,0,0,.46);
  if(wood){
    const n=Math.ceil(r.w/.283);
    for(let i=0;i<n;i++){
      const x=(i+.5)*r.w/n-r.w/2;
      const pieces=2+Math.floor(r.d/5),step=r.d/pieces;
      let prev=-r.d/2;
      for(let j=1;j<=pieces;j++){
        const z=j===pieces?r.d/2:j*step-r.d/2+(k.rand()-.5)*.91;
        box(i%9===2?'black':'elm',x,-.041,(z+prev)/2,r.w/n-.006,.082,z-prev-.006,0,0,(k.rand()-.5)*.018,.62+.21*k.rand());
        if(i%3===0)box('patina',x+.071,.001,prev+.068,.016,.003,.016);
        prev=z;
      }
    }
  }else{
    const n=Math.ceil(r.w/1.142),m=Math.ceil(r.d/.86);
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const x=(i+.5-n/2)*r.w/n,z=(j+.5-m/2)*r.d/m;
      box(stone?'flag':'wet',x,-.046,z,r.w/n-.012,.091,r.d/m-.014,0,k.rand()*.003,0,.68+k.rand()*.29);
    }
  }
}
function ceiling(k,r,b){
  const {box,beam,frame}=b;
  frame(r.x,r.h,r.z);
  const roof=exposed.has(r.id),y=r.high;
  if(roof&&r.id!=='jetty'){
    box('ash',0,y+.157,0,r.w+.25,.314,r.d+.25,0,0,0,.48);
    return;
  }
  const peak=r.id==='hall'||r.id==='shrine'||r.id==='workshop'||r.id==='jetty';
  const eave=peak?y-1.41:y-.18;
  if(r.id==='jetty'){
    for(const s of [-1,1]){
      box('black',s*r.w*.25,y-.611,0,r.w*.527,.125,r.d+.13,0,0,-s*.273);
      box('elm',s*3.427,3.718,0,.181,.511,r.d+.048);
      box('black',s*4.344,4.059,0,.29,.32,r.d+.19);
    }
    for(let j=0;j<5;j++){
      const z=-5.53+2.69*j;
      box('black',0,3.872,z,8.973,.191,.159);
      for(const s of [-1,1]){
        beam('elm',[s*4.398,4.063,z],[0,5.355,z],.178);
        beam('elm',[s*3.426,3.318,z],[s*4.427,4.113,z],.153);
        box('black',s*2.09,4.224,z,.132,.814,.144);
      }
      box('black',0,4.56,z,.131,1.482,.151);
    }
    return;
  }
  box('rafter',0,y+.092,0,r.w+.29,.186,r.d+.29);
  const posts=Math.max(2,Math.round(r.d/2.51));
  for(let i=0;i<=posts;i++){
    const z=(i/posts-.5)*r.d;
    box('black',0,eave-.146,z,r.w+.089,.282,.216);
    for(const s of [-1,1]){
      box('elm',s*(r.w/2-.355),eave-.36,z,.643,.158,.264);
      box('black',s*(r.w/2-.211),eave-.544,z,.401,.221,.241);
      beam('elm',[s*(r.w/2-.11),eave-1.01,z],[s*(r.w/2-1.06),eave-.212,z],.161);
      if(peak){
        const x=s*r.w*.266;
        box('elm',x,eave+.159,z,.152,1.03,.145);
        beam('black',[s*r.w/2,eave,z],[0,y-.133,z],.175);
      }
    }
  }
  const n=Math.ceil(r.w/.493);
  for(let i=0;i<n;i++){
    const u=(i+.5)/n-.5;
    box('rafter',u*r.w,y-.108-(peak?Math.abs(u)*2.46:0),0,.103,.182,r.d+.15);
  }
}
function threshold(k,r,root,b,link,doors){
  const {box,frame,beam}=b;
  const {p,side,to}=link,w=p.width,a=headings[side],h=2.42;
  const y=grade(p.x,p.z),timber=r.ch===4?'crimson':'black';
  frame(p.x,y,p.z,a);
  box(timber,0,.021,0,w+.044,.067,.398);
  box(timber,0,(r.high+h)*.5-.014,.049,w+.12,r.high-h+.105,.116);
  for(const s of [-1,1]){
    box(timber,s*(w/2+.021),1.255,0,.155,2.59,.347);
    box('rock',s*(w/2+.013),.193,0,.214,.386,.403);
    box('elm',s*(w/2+.013),2.316,.137,.33,.123,.299);
    box('gilt',s*(w/2+.017),2.123,.181,.137,.025,.012);
    beam(timber,[s*(w/2+.124),2.57,.132],[s*(w/2+.428),2.751,.132],.108);
  }
  box('elm',0,2.457,.163,w+.66,.181,.273);
  box('black',0,2.633,.291,Math.min(w+.06,1.69),.387,.084);
  box('gilt',0,2.477,.341,Math.min(w,1.58),.015,.026);
  k.label(root,byRoom[to].sign,1.196,.283,p.x+.341*sin(a),y+2.641,p.z+.341*cos(a),a);
  if(!p.lock)return;
  const g=k.group(root,p.x,y,p.z,a),bar=k.group(g),panels=[];
  // Each threshold has two finished faces. A gap between panels houses the bolt.
  for(const s of [-1,1]){
    const skin=k.group(g),leaf=k.batch(skin);panels.push(skin);
    leaf.box(timber,s*w/4,1.184,.037,w*.5-.007,2.386,.074);
    leaf.box('elm',s*w/4,1.49,.094,w*.5-.122,1.279,.034);
    leaf.box('black',s*w/4,.447,.091,w*.5-.139,.563,.043);
    for(let j=0;j<6;j++)leaf.box(timber,s*(.067+j*(w*.5-.131)/5),1.514,.126,.034,1.308,.054);
    for(const sy of [.132,.778,.89,1.054,1.934,2.186,2.303])leaf.box(timber,s*w/4,sy,.143,w*.5-.023,.066,.069);
    for(let i=0;i<4;i++){
      const u=s*(.116+(w*.5-.24)*i/3);
      leaf.box('patina',u,.79,.184,.028,.028,.027);
    }
    leaf.end();
  }
  const leaf=k.batch(bar);
  leaf.box('elm',0,1.226,.18,w+.093,.129,.121);
  for(const s of [-1,1])leaf.box('patina',s*.331,1.222,.229,.085,.229,.068);
  if(p.lock==='ribbon'||p.lock==='veil'){
    k.model('binding',bar,0,1.231,.297);
    for(const s of [-1,1]){
      for(const d of [-1,1])leaf.cloth('silk',9,20,(u,v)=>[
        s*(.796*v+.047*(u-.5)),1.234+d*(.418*v-.05*sin(pi*v))-.087*(u-.5),
        .279-.079*v+.049*sin(pi*v)+.011*sin(12*u+v*5)]);
      leaf.cloth('silk',13,29,(u,v)=>[s*(.041+.145*v+.051*cos(3*v))+.083*(u-.5),1.245-.954*v+.023*sin(4*u),.281+.086*sin(4*v)*v+.006*sin(19*u+v*6)]);

    }
  }
  if(p.lock==='boltOffice'||p.lock==='river'){
    k.model('latch',bar,0,1.403,.315);
  }
  leaf.end();
  let stain;
  if(p.lock==='boltOffice'&&r.id==='office'){
    const paint=k.basic('fingerprints',{map:k.load('surfaces/wet-palm',true,false),transparent:true,depthWrite:false,opacity:.972});
    stain=k.group(panels[1],.264,1.616,.164,-.038);
    const hand=k.mesh(stain,new k.T.PlaneGeometry(.335,.465),paint,0,0,0,false);
    hand.rotation.z=-.178;hand.renderOrder=4;
  }
  if(!doors.has(p.lock))doors.set(p.lock,[]);
  doors.get(p.lock).push({g,bar,panels,stain,base:y,side:a,x:p.x,z:p.z,w});
}
export function shell(k,r,root,b,doors){
  if(r.id==='stairs'||r.id==='descent'){stair(k,r,root,b);b.frame();return;}
  floor(k,r,root,b);ceiling(k,r,b);
  for(const side of Object.keys(headings)){
    if(r.id==='jetty'&&side!=='n')continue;
    for(const [j,span] of wallSegments(r,side).entries())wallPanel(k,r,root,b,side,span,j);
  }
  for(const link of r.links)threshold(k,r,root,b,link,doors);
  b.frame();
}
