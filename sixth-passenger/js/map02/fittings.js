import {stations} from './set.js';
import {grade} from './plan.js';
const {PI:pi,sin,cos}=Math,tau=pi*2;
const duo=[-1,1];

import {votives} from './votives.js';
export function furnishings(k,r,root,b,moving){
  const {box,column,frame,beam,cloth,lathe}=b,rand=k.rand;
  function jar(x,y,z,h,mat='glaze'){
    const p=[[0,.28],[.037,.29],[.083,.296],[.36,.398],[.62,.411],[.76,.38],[.82,.28],[.91,.164],[.94,.17],[.96,.191],[1,.19],[1,.151],[.97,.142],[.81,.16],[.69,.247],[.66,0]];
    lathe(mat,x,y,z,p.map(([v,t])=>[v*h,t*h]),18);
    for(const t of [.823,.87])column('patina',x,y+h*t,z,h*(.287-(t-.81)*1.4),.011,18);
  }
  function bowl(x,y,z,h,mat='china',full=false){
    lathe(mat,x,y,z,[[0,0],[0,.42],[.075,.421],[.102,.382],[.157,.61],[.311,.832],[.52,.966],[.72,1],[.732,.937],[.49,.87],[.3,.689],[.199,.427],[.191,0]].map(([a,v])=>[a*h,v*h]),20);
    if(full)column('pitch',x,y+h*.51,z,h*.88,.003,18);
  }
  function leg(x,z,h,a,m='black'){
    box(m,x,h*.5,z,a,h,a);
    box('patina',x,h*.061,z,a*1.09,h*.122,a*1.09);
  }
  function board(w,h,d,m){
    for(const s of duo){
      for(const t of duo)leg(s*(w/2-.124),t*(d/2-.101),h-.074,.106);
      box('black',0,h-.154,s*(d/2-.113),w-.113,.126,.051);
      box('elm',s*(w/2-.124),h*.281,0,.071,.082,d-.143);
      for(const t of duo)beam('elm',[s*(w/2-.124),h-.4,t*(d/2-.101)],[s*(w/2-.41),h-.144,t*(d/2-.101)],.058);
    }
    const n=Math.max(2,Math.floor(d/.22));
    for(let i=0;i<n;i++)box(m,0,h-.051,(i+.5-n*.5)*d/n,w,.102,d/n-.003);
    box('reed',0,h-.041,d/2,w-.04,.026,.008,0,0,0,.57);
  }
  function parcel(x,y,z,w,h,d){
    box('cord',x,y+h/2,z,w,h,d);
    for(const s of duo)box('black',x+s*w*.31,y+h/2,z,.018,h+.009,d+.009);
    box('reed',x,y+h/2,z,w+.013,h+.013,.018);
    for(let j=0;j<2;j++)beam('black',[x-(j?-.12:.12),y+h+.01,z-.06],[x,y+h+.039,z+.04],.012);
  }
  function drape(mat,x,y,z,w,h,freq,phase=0,gather=0){
    cloth(mat,32,13,(u,t)=>{
      const n=u-.5,fold=sin(u*freq+phase+.53*t);
      return [x+n*w*(1-gather*sin(t*pi))+.057*sin(t*4+phase)*t,
        y-h*(1-t)+.036*sin(11*u+phase)*(1-t),
        z+.041*fold+.018*sin(u*freq*2+phase)+.043*cos(t*5+phase)+.12*(1-t)**3];
    },w,h);
  }
  function altarSkirt(y){
    for(const s of duo){
      // Two hemmed lengths. Knees and feet remain visible through the cut.
      const shape=(u,t)=>{
        const gap=.153*(1-t)**.71+.046*sin((1-t)*pi);
        const x=s*(gap+u*(1.339-gap));
        return [x,y-.005-.959*(1-t)+.027*cos(u*16+s)*(1-t),.577+.041*sin(u*31+s*.51+.46*t)+.062*(1-t)**3];
      };
      cloth('silk',26,13,shape,1.28,1.04);
      for(let j=0;j<12;j++)beam('gilt',shape(.009,j/12),shape(.009,(j+1)/12),.009);
      for(let j=0;j<22;j++){
        const a=shape((j+.5)/22,.013);
        beam('silk',a,[a[0],Math.max(.004,a[1]-.043),a[2]],.013);
      }
    }
  }
  function mask(g,x,y,z,s,eyes=true){
    const head=k.model('mould',g,x,y,z,eyes?.27*sin(12*x):-.33,s);
    head.rotation.z=.157*sin(10*x);head.rotation.x=.064+.112*cos(x*15);
    return head;
  }
  function print(g,name,w,d,x,y,z,a=-pi/2){
    const {T}=k,tex=k.load('archive/mini/'+name,true,false);
    const mat=k.keep(new T.MeshStandardMaterial({map:tex,roughness:.98,alphaTest:.35,color:0xe1dbc8}));
    const page=k.mesh(g,new T.PlaneGeometry(w,d),mat,x,y,z,false);
    page.rotation.x=a;
    return page;
  }
  function stripes(x,y,z,n,w,depth){
    for(let i=0;i<n;i++){
      box(i%2?'reed':'black',x-w*.5+(i+.5)*w/n,y,z,w/n*.79,.026,depth+.012);
    }
  }
  function ledgers(x,y,z,w,depth,count){
    for(let j=0;j<count;j++){
      const m=['indigo','black','cord','silk'][(j+Math.floor(rand()*3))%4];
      const a=(rand()-.5)*.154;
      box('rice',x,y+.021,z,w,.044,depth,0,a);
      box(m,x,y+.044,z,w+.018,.009,depth+.014,0,a);
      box('joss',x+w*.239,y+.05,z,.064,.003,depth*.666,0,a);
      for(let i=-1;i<=1;i++)box('cord',x-w*.46,y+.023,z+i*depth*.31,.048,.057,.009);
      y+=.053;
    }
  }
  function rack(o,g){
    for(const s of duo){
      leg(s*1.353,0,2.229,.082,'elm');box('black',s*1.353,.052,0,.136,.103,.762);
      beam('elm',[s*1.353,.611,0],[s*1.353,.081,.322],.06);
    }
    box('reed',0,2.14,0,2.94,.063,.076);
    if(o.dress==='bamboo'){
      for(let j=0;j<29;j++){
        const v=(rand()-.5)*2.43,top=1.154+rand()*1.21;
        beam('reed',[v,0,.133],[v*.87,top,-.15],.026+rand()*.041);
      }
      box('cord',0,1.046,.113,2.79,.061,.042);return;
    }
    if(o.dress==='coats'){
      const hood=k.group(g,0,1.836,.316);
      const knot=k.batch(hood);
      knot.column('cord',0,0,0,.008,.298,7);
      knot.end();
      const head=mask(hood,0,-.302,0,1.039);
      head.rotation.x=-.179;
      moving.hood={hood,head};
      for(let j=-1;j<=1;j++){
        const v=j*.823;
        if(j){
          const bunch=k.model('rushes',g,v,1.961,j<0?-.093:.079,j<0?.191:2.672);
          bunch.scale.y=j<0?1.04:.941;
        }else{
          drape('indigo',v,1.927,0,.748,1.44,31,j,.26);
          drape('indigo',v,1.989,.102,.783,.442,32,j);
          for(const s of duo)box('reed',v+s*.173,1.973,.016,.428,.042,.058,0,0,-s*.63);
        }
      }
    }else{
      for(let j=-4;j<=4;j++){
        const x=j*.307,off=.411*rand();
        if(o.dress==='strips'){drape(j%3?'rice':'silk',x,2.107,-.044,.229,1.652-off,10,j);continue;}
        beam('cord',[x,2.141,0],[x,1.722-off,0],.007);
        const face=mask(g,x,1.424-off,0,.87,Math.abs(j)!==1);
        moving.faces.push({face,x:o.x+x,z:o.z,j,yaw:face.rotation.y,tip:face.rotation.x});
        drape('rice',x,1.413-off,-.061,.242,.676,14,j);
      }
    }
  }
  function cabinet(o,g){
    for(const s of duo){
      box('black',s*.746,1.185,0,.104,2.37,.933);
      box('elm',s*.736,1.194,.456,.129,2.388,.106);
    }
    box('black',0,1.216,-.433,1.47,2.393,.074);
    for(const y of [.095,2.259,2.362])box('black',0,y,0,1.629,.116,1.014);
    const leaves=[];
    for(const s of duo){
      const door=k.group(g,s*.676,0,.448),d=k.batch(door);
      for(const offset of [.144,.999,1.415,1.824,2.151])d.box('elm',-s*.338,offset,.028,.673,.082,.085);
      for(const offset of [.036,.635])d.box('elm',-s*offset,1.146,.019,.071,2.082,.118);
      for(const [lo,hi] of [[.181,.97],[1.026,1.38],[1.867,2.144]])d.box('black',-s*.337,(lo+hi)/2,0,.573,hi-lo,.069);
      for(let j=0;j<4;j++)d.box('black',-s*.338,1.468+.092*j,.021,.563,.027,.042,.062);
      d.box('gilt',-s*.57,1.149,.06,.093,.184,.034);
      d.column('patina',-s*.57,1.043,.098,.019,.136);
      d.end();leaves.push(door);
    }
    moving.cabinets.set(o.id,leaves);
  }
  function screen(seed){
    for(let j=-1;j<=1;j++){
      const x=j*.832,a=j*.172;
      if(j)box('rice',x,.98,0,.824,1.75,.036,0,a,0,.73);
      else{
        for(const s of duo)cloth('rice',8,64,(u,v)=>{
          const y=.122+v*1.723;
          const cut=Math.sqrt(Math.max(0,1-((y-1.209)/(.201+.013*sin(seed)))**2));
          const gape=cut*(.116+.03*sin(v*133+s*3.12+seed)+.014*cos(v*452+s*seed))*(1+.172*sin(seed));
          return [s*(gape+(.416-gape)*u),y,-cut*.097*(1-u)**3-.008*cos(52*v)];
        },.57,2.65,.74);
      }
      for(const s of duo){
        box('black',x+s*.399,.971,-j*s*.067,.055,1.949,.076);
        box('black',x,.98+s*.855,0,.862,.119,.069,0,a);
        for(let q=-2;q<=2;q++)box('black',x+q*.144,1.633,-j*q*.025+s*.024,.026,.324,.027,0,a);
        box('elm',x,1.442,s*.023,.834,.076,.051,0,a);
        box('black',x,.326,s*.021,.829,.271,.055,0,a);
      }
      if(!j)continue;
      // The reed silhouettes come from crossed ink strokes on the rice panels.
      for(let q=0;q<3;q++){
        const left=x-.28+q*.224,tip=left+.157-.18*rand();
        const z=(x-left)*a+.036;
        beam('ink',[left,.424,z],[tip,1.32-.24*rand(),(x-tip)*a+.036],.013);
        for(let n=0;n<4;n++){
          const h=.62+.144*n,u=left+(tip-left)*(h-.41);
          beam('ink',[u,h,(x-u)*a+.039],[u+(n%2?-.152:.103),h+.098,(x-u)*a+.051],.018,.009);
        }
      }
    }
  }
  function shelf(o){
    for(const s of duo)box('black',s*1.134,1.216,0,.114,2.432,.58);
    box('black',0,1.22,-.252,2.282,2.44,.07);
    for(let i=0;i<=5;i++){
      const h=.123+i*.458;
      box('elm',0,h,0,2.365,.064,.587);
      if(i===5)break;
      for(let j=0;j<5;j++){
        const v=.429*(j-2);
        if(o.dress==='ticket'){
          box('black',v,h+.216,.042,.408,.367,.458);
          box('elm',v,h+.221,.278,.372,.317,.026);
          box('cord',v,h+.261,.296,.179,.067,.011,0,0,(rand()-.5)*.072);
          box('patina',v,h+.14,.316,.118,.065,.04);
        }else if(o.dress==='jars'||rand()<.39)jar(v,h+.033,0,.254+rand()*.143,j%2?'glaze':'ink');
        else ledgers(v,h+.033,.014,.327,.301,1+Math.floor(rand()*5));
      }
    }
  }
  function bed(o,g){
    const red=o.dress==='wedding',m=red?'damask':'shroud',trim=red?'gilt':'cord';
    board(o.width,.48,o.depth,'elm');
    // Padded seams return just below the quilt, with the first row hanging outside the rail.
    box('ink',0,.547,0,2.283,.134,1.401);
    box('cord',0,.637,0,2.267,.068,1.394,0,0,0,.714);
    for(const s of duo)for(const t of duo){
      leg(s*1.15,t*.69,2.3,.087,'black');
      for(const y of [.497,1.877,2.135])column(trim,s*1.15,y,t*.69,.067,.044,10);
    }
    box('elm',0,2.24,0,2.438,.117,1.504);
    box('black',0,2.24,.761,2.48,.143,.118);
    for(const s of duo)box('patina',0,2.24+s*.054,.825,2.449,.009,.01);
    for(let i=-8;i<=8;i++)box(trim,i*.135,2.24,.825,.049,.049,.01,0,0,pi*.25,.53);
    if(red)k.label(g,'囍',.132,.137,0,2.238,.84,0,'#eeb457','#5d0b04');
    drape(m,0,2.193,-.63,2.29,1.56,46,.42);
    for(const s of duo){
      drape(m,s*1.012,2.179,.69,.411,1.927,27,s,.5);
      for(const y of [1.164,1.203])box(trim,s*1.012,y,.796,.257,.019,.041,0,0,s*.097,.629);
      const knot=[s*.916,1.18,.824];
      beam(trim,[s*1.012,1.17,.79],knot,.034);
      for(const d of duo){
        beam(trim,knot,[s*(.916+d*.053),1.102,.86],.013);
        column(m,s*(.916+d*.053),.956,.86,.029,.148,11,.014);
      }
    }
    drape(m,0,2.196,.706,2.42,.356,55);
    const fabric=k.group(g),p=k.batch(fabric);
    function fold(u,t){
      const top=Math.max(0,(t-.19)/.81),hem=Math.max(0,(.19-t)/.19);
      const swell=sin(pi*u)*sin(pi*top);
      const ripple=sin(21*u+4*top+.83*sin(10*top))+sin(43*u+top*.93)+.35*cos(81*u+top*9);
      const roll=sin(pi*top)**2;
      const y=.681+.023*sin(pi*u)+.058*roll+.028*swell*ripple+.019*swell*cos(33*top-u*6);
      return [-1.085+u*1.737+.026*sin(9*top)*roll,
        Math.max(.677,y)-.282*hem**2+.016*hem*cos(17*u),
        .797-1.393*top+.036*hem+.011*hem*ripple];
    }
    p.cloth(m,58,52,fold,1.73,1.59,.673);
    // Bind the right and left selvedges, then stitch along the hem, following the surface.
    for(const q of [.011,.034,.961,.986]){
      p.cloth(trim,1,52,(u,t)=>{
        const a=fold(q+.005*u,t);a[1]+=.004;a[2]+=Math.max(0,.006-t*.03);return a;
      },.011,1.59,.868);
    }
    for(const q of [.044,.082,.117]){
      p.cloth(trim,58,1,(u,t)=>{
        const a=fold(u,q+.004*t);a[2]+=.004;return a;
      },1.73,.012,.704);
    }
    for(let i=0;i<25;i++){
      const a=fold((i+.52)/25,0);
      p.beam(m,a,[a[0]+.021*cos(i),a[1]-.066-.023*sin(i*7),a[2]+.013],.012);
    }
    p.end();
    // The cover rises from below when warmed. Offset all three layers by the same distance.
    const fibres=fabric.children.map(child=>{
      const geometry=child.geometry,attr=geometry.attributes.position;
      const base=attr.array.slice(),lift=new Float32Array(attr.count);
      for(let i=0;i<attr.count;i++){
        const u=(attr.getX(i)+.138)/.404,v=(attr.getZ(i)-.201)/.286;
        lift[i]=Math.exp(-2.14*(u*u+v*v))*.182;
      }
      return {geometry,attr,base,lift};
    });
    moving.bedding.push({id:red?'trousseau':'nightdress',root,fibres,old:0});
    for(let j=0;j<(red?2:1);j++){
      const z=red?(j?-.268:.256):.051;
      const cover=(u,t)=>{
        const a=tau*u,edge=sin(t*pi)**.31;
        return [.866+(.171+.034*edge)*cos(a),.773+(.083+.021*edge)*sin(a),z+(.5-t)*(red?.485:.875)];
      };
      cloth(red?'crimson':'ink',28,20,cover,.931,.48,.896);
      for(const side of [0,1]){
        cloth(trim,28,1,(u,t)=>{
          const [x,y,z0]=cover(u,side);
          return [.866+(x-.866)*t,.773+(y-.773)*t,z0];
        },.822,.09,.74);
        cloth(trim,28,1,(u,t)=>{
          const [x,y,z0]=cover(u,(side?.917:.067)+t*.019);
          return [.866+(x-.866)*1.019,.773+(y-.773)*1.023,z0];
        },.824,.035,.677);
      }
    }
  }
  // Different working stations share the same obstacle envelope, with all feet on the local floor.
  function haul(o,g){
    if(o.room==='pit'||o.room==='cistern'){
      const deep=o.room==='pit';
      const height=deep?1.282:1.012,n=deep?23:32;
      const radius=t=>deep?.444+.072*sin(t*pi)-.122*t:.525-.309*t+.067*sin(t*5.33);
      const point=(a,t,bias=0)=>{
        const r=radius(t)+bias;
        return [sin(a)*r,.069+height*t,cos(a)*r];
      };
      // Split bamboo ribs, interlaced hoops, twine collar and a flooded catch.
      lathe('black',0,0,0,[[0,0],[0,radius(0)],[.098,radius(0)+.016],[.112,0]],28);
      for(let j=0;j<n;j++){
        const a=tau*j/n,lean=(j%2?1:-1)*(deep?.06:.145);
        for(let l=0;l<6;l++){
          beam(j%3?'reed':'elm',point(a+lean*l/6,l/6),point(a+lean*(l+1)/6,(l+1)/6),deep?.029:.018);
        }
      }
      for(const t of [0,.034,.083,.211,.452,.676,.822,.938,.967,1]){
        const r=radius(t);
        lathe(t>.9?'cord':'elm',0,.069+t*height,0,[[-.013,r-.021],[-.013,r+.014],[.007,r+.018],[.015,r-.021]],n);
      }
      for(let j=0;j<9;j++){
        const a=2.14+j*.25;
        beam('cord',point(a,.79),point(a+.181,.991),.018);
      }
      for(let j=-1;j<=1;j++){
        const a=j*.291;
        cloth(j?'joss':'silk',6,14,(u,t)=>{
          const phase=a+(u-.5)*.209;
          return point(phase,.941-(1-t)*(.311+.094*sin(2*j)),.039+.009*cos(12*u+7*t));
        },.172,.586,.85);
      }
      for(const s of duo)beam('ink',point(pi/2*s,1),[0,.311+height,0],.039);
      if(deep){
        for(const s of duo)beam('silk',point(s*.76,.62),point(pi+s*1.104,.416),.042);
        column('black',0,.083,0,.067,.508);
        const face=mask(g,0,.694,0,1.317,false);
        face.rotation.x=-.367;face.rotation.z=.318;
        moving.basket={face,x:o.x,z:o.z};
      }else{
        for(const s of duo)jar(s*.152,.104,0,.406,s<0?'glaze':'ink');
        for(let j=0;j<6;j++){
          const a=tau*j/6;
          beam('reed',[.084*sin(a),.103,.103*cos(a)],[.119*sin(a),1.172+.141*cos(11*a),.12*cos(a)],.017);
        }
      }
      return;
    }
    if(o.room==='bindery'||o.room==='workshop'){
      const bleached=o.room==='bindery';
      const shade=bleached?'rice':'joss';
      board(1.039,.563,.946,'black');
      for(const s of duo){
        box('elm',s*.427,.854,0,.091,.619,.128);
        beam('black',[s*.426,.571,-.341],[s*.426,.912,-.041],.064);
        box('gilt',s*.427,1.051,0,.116,.132,.164);
      }
      beam('black',[-.536,1.051,0],[.538,1.051,0],.064);
      const width=bleached?.64:.573;
      cloth(shade,48,8,(u,t)=>[(t-.5)*width,1.051+.174*sin(u*tau),.174*cos(u*tau)],1.072,width,.859);
      for(const s of duo)cloth('reed',42,1,(u,t)=>[s*(width/2+.002),1.051+.175*sin(tau*u)*t,.175*cos(tau*u)*t],1.06,1,.843);
      cloth(shade,22,32,(u,t)=>[(u-.5)*width,.58+.471*t,.419-.245*t+.046*(1-t)*sin(3*tau*u+t)],width,.51,.884);
      for(let j=0;j<(bleached?4:2);j++)box(j%2?'ink':'silk',.1*j-.17,.627,.211,.081,.118,.121,.03,.06*j);
      return;
    }
    if(o.room==='rigging'&&o.id!=='P165'){
      const woven=o.id==='P166';
      for(let i=0;i<(woven?2:3);i++){
        parcel(0,i*.365,0,1.013,.365,.89);
        for(const s of duo)box('patina',s*.463,.209+i*.365,.45,.078,.193,.018);
      }
      const cap=woven?.73:1.095;
      if(woven)for(let j=0;j<3;j++)jar(-.322+j*.322,cap,.058*cos(j*14),.369,'glaze');
      else k.label(g,'河运',.449,.216,0,.926,.46,0,'#342219');
      return;
    }
    k.model('capstan',g,0,0,0,sin(o.x*1.92));
  }
  function well(){
    for(let j=0;j<4;j++)for(let i=0;i<16;i++){
      const a=tau*(i+(j%2)*.5)/16;
      box('rock',sin(a)*.821,.118+j*.231,cos(a)*.821,.329,.224,.329,0,a,0,.68+.26*rand());
    }
    column('wet',0,.58,0,.693,.022,28);
    const level=r.props.find(o=>o.type==='well').y;
    const reflection=k.group(root,1.747,level+.363,-.372);
    moving.ripples=[0,1,2].map(i=>{
      const tint=k.basic('ripple'+i,{color:0x8cbdcc,transparent:true,opacity:.15,depthWrite:false});
      const loop=k.mesh(root,new k.T.RingGeometry(.978,1,64),tint,1.945,level+.594,-.33,false);
      loop.rotation.x=-pi/2;return loop;
    });
    const face=k.model('mould',reflection,0,0,0,0,1.333);
    reflection.rotation.order='YXZ';reflection.rotation.y=-pi/2;reflection.rotation.x=-pi/2;
    moving.wellFace=reflection;
    for(const s of duo)leg(s*.869,0,2.042,.114);
    beam('elm',[-1.013,1.979,0],[1.017,1.979,0],.112);
    for(let i=0;i<15;i++)box('cord',-.241+i*.028,1.963,0,.024,.203,.196,.168*i);
    beam('cord',[0,1.962,.093],[0,.568,.093],.034);
  }
  function shrine(){
    box('black',0,1,-.257,1.091,1.999,.107);
    for(const s of duo)leg(.531*s,0,1.97,.097,'crimson');
    for(const y of [.116,.87,1.926,2.023])box('crimson',0,y,0,1.22,.107,.593);
    box('black',0,1.35,0,.423,.89,.164);
    for(const s of duo)column('silk',s*.366,.921,.169,.034,.414,10);
  }

  function details(o,g){
    const h=o.height,m=o.dress;
    const specimen={
      key:['cabinet_key',.529,.018,.11,.61,.21],pin:['cotter',h,0,-.13,.84,.31],
      comb:['comb',.529,0,-.076,.57,.25],chain:['chain',h,0,.135,.86,.77],
      salt:['salt',h,.133,-.14,.49,.47],badge:['tally',h,.034,.18,.57,.53],
      river:['bell',h,.108,-.03,.79,.49],belongings:['belongings',.616,0,.26,.69,.57]
    }[o.use];
    if(specimen){
      const [id,y,z,yaw,w,d]=specimen,stand=k.group(g,0,y,z,yaw);
      k.model(id,stand);
      k.contact(stand,0,.001,0,w,d);
      if(id==='tally'){
        k.label(stand,'沈玉娘',.068,.164,0,.041,0,0,'#fff1ab','',true);
        k.label(stand,'船',.038,.046,.094,.038,.024,0,'#b69e6c','',true);
      }
      if(id==='bell'){
        k.label(stand,'渡',.067,.079,0,.24,.137,0,'#ffe5a0');
        const clapper=k.batch(stand);
        clapper.beam('black',[-.42,.022,.097],[-.562,.028,-.192],.033);
        clapper.column('gilt',-.411,.012,.111,.046,.051,16);
        clapper.end();
      }
      moving.notes.set(o.use,stand);
    }
    if(m==='brass'){
      k.model('lantern',g,-.783,h,-.09,.34,1.22);
      ledgers(.775,h,.017,.436,.384,3);
      for(let i=0;i<5;i++)column('gilt',.351+i*.064,h,.414,.022,.009,13);
    }else if(m==='log'){
      bowl(.456,h,-.023,.109,'ink',true);ledgers(-.425,h,-.029,.304,.333,2);
    }else if(m==='incense'){
      k.model('incense',g,0,h,.041,0,1.17);
      moving.votives=votives(k,g,h);
      for(const s of duo){k.model('lantern',g,s*1.13,h,-.105,0,.86);jar(s*.694,h,-.1,.347);}
    }else if(m==='lost'){
      k.model('belongings',g,-.134,h,.127);
      k.model('comb',g,.637,h,-.047,-.2);
      k.model('tally',g,.856,h,.256,.21);
      jar(-1.14,h,-.15,.338,'ink');
    }else if(m==='bowl'){
      for(let i=0;i<6;i++){
        const x=(i%3-1)*.489,z=(Math.floor(i/3)-.5)*.421;
        bowl(x,h,z,.161,i===5?'glaze':'china',i!==5);
        if(i<5)for(let j=0;j<2;j++)column('gilt',x+.033*j,h+.084+j*.004,z,.031,.005,13);
      }
      jar(-1.194,h,-.068,.365);ledgers(.995,h,-.136,.469,.383,2);
      k.model('scales',g,-1.063,h,.26,.072,.471);
      k.label(g,'水脚簿',.071,.191,1.116,h+.108,-.139,0,'#281d14','',true);
    }else if(m==='abacus'){
      k.model('abacus',g,.79,h,.084,-.138);
      ledgers(-.855,h,.046,.354,.297,4);
      jar(-.54,h,-.163,.235,'ink');
    }else if(m==='invoice'){
      k.model('scales',g,-.91,h,-.013,-.115);
      for(let i=0;i<13;i++){
        const x=.532+rand()*.891;
        beam('reed',[x,h+.023,-.47],[x-.153*rand(),h+.025,.426],.019);
      }
      bowl(.453,h,.202,.144,'ink',true);
    }else if(m==='tablets'){
      k.model('tablets',g,0,h,-.214);
      const names=['先考沈怀德','先妣沈周氏','沈氏历代宗亲','先考沈守义','义渡无名氏'];
      for(let i=-2;i<=2;i++)k.label(g,names[i+2],.151,.642-.11*Math.abs(i),i*.424,h+.554-.049*Math.abs(i),-.142);
      for(let i=-2;i<=2;i++)bowl(i*.434,h,.108,.097);
      for(const s of duo){
        jar(s*1.241,h,-.129,.436,'patina');
        column('crimson',s*1.235,h,.242,.049,.421);column('wick',s*1.235,h+.421,.242,.019,.072,8,.004);
      }
      altarSkirt(h);
    }else if(m==='bowls'){
      for(let i=-2;i<=2;i++)bowl(i*.426+.168,h,-.108,.144,'glaze');
      bowl(-.711,h,.269,.176,'china');
      const token=k.group(g,-.711,h+.023,.269,-.287),seal=k.batch(token);
      seal.column('silk',0,0,0,.099,.018,14);
      seal.column('gilt',0,.018,0,.079,.037,18);
      seal.column('crimson',0,.053,0,.035,.067,16);
      seal.column('gilt',0,.12,0,.049,.016,16);seal.end();
      moving.omens.push({o:token,show:s=>s.flags.mourn});
      altarSkirt(h);
    }else if(m==='food'){
      if(o.type!=='kiln'){
        for(const s of duo){bowl(s*.496,h,.044,.15,'glaze',true);jar(s*.467,h,-.211,.169,'china');}
        if(o.type==='desk')for(let i=0;i<4;i++)jar(-1.036+rand()*.312,h,-.291+i*.196,.129+rand()*.14);
      }
    }else if(m==='cups'){
      for(const x of [-.478,.478])jar(x,h,-.093,.22,'china');
    }else if(m==='doll'){
      mask(g,-.433,h,.01,1.38,false);mask(g,.393,h,-.086,1.089);
    }else if(m==='contract'||m==='seal'&&!specimen){
      ledgers(-.454,h,-.069,.319,.273,3);bowl(.484,h,-.146,.129,'crimson',true);
      for(let i=0;i<5;i++)beam('reed',[.43+i*.019,h+.021,.053],[.44+i*.029,h+.03,.348],.012);
      if(m==='contract'){jar(1.198,h,-.06,.584,'crimson');drape('silk',0,h,.544,2.294,.837,36);}
    }else if(m==='ink'){
      for(let i=-2;i<=2;i++)bowl(.441*i,h,-.26,.156,['china','crimson','ink','indigo','cord'][i+2],true);
    }else if(m==='photo'){
      box('black',0,h+.294,-.191,.855,.585,.047,.061);
      box('joss',0,h+.294,-.159,.766,.527,.018,.061);
      print(g,o.use,.742,.518,0,h+.294,-.146,.061);
      for(const s of duo)column('silk',s*.54,h,-.029,.03,.31,12);
    }else if(m==='tablet'){
      if(o.type==='shrine')k.label(g,'渡口先师',.207,.69,0,1.363,.091);
      else {box('rock',0,1.052,-.161,.691,.739,.208);k.label(g,'水府平安',.193,.532,0,1.109,-.041);}
    }
    if(!specimen&&o.use&&!['incense','lost','bowls'].includes(m)&&!['spindle','pulley','drawerbank','wheel','rack','sedan','well','barge','kiln','shrine','brazier'].includes(o.type)){
      const u=stations[o.use],z=o.depth/2-.23;
      const note=k.group(g,o.use==='tag'?.49:0,u.y-o.y-.022,z,-.092);
      if(o.use==='tag'){
        note.position.y=h+.148;note.position.z=.229;note.rotation.x=.224;
        k.label(note,'陆',.071,.16,0,.015,.031,0,'#3d140b','',true);
      }
      const card=k.batch(note),ticket=o.use==='tag';
      const w=ticket?.122:.391,d=ticket?.277:.314;
      card.box(ticket?'gilt':'black',0,-.012,0,w+.023,.02,d+.023);
      card.box(ticket?'joss':o.use==='contract'?'silk':'rice',0,.003,0,w,.012,d);
      if(!ticket){
        const sheet={breath:'breath',heat:'heat',weft:'weft',oath:'oath',locker:'locker',tow:'tow',ledger:'ledger',invoice:'invoice',stone:'news',pigment:'pigment',rubbing:'rubbing',
          salt:'wages',eyes:'pattern',cups:'offering',rice:'offering',offering:'offering',comb:'comb',
          contract:'contract',restore:'ledger',belongings:'badge',river:'wheel',portrait:'wages',key:'cloak',mirror:'comb',chain:'wheel'}[o.use];
        if(sheet)print(note,sheet,w,d,0,.0104,0);
        else k.label(note,'沈记义渡',.089,.229,0,.011,.002,0,'#39210d','',true);
      }else{
        card.column('patina',0,.008,-d*.39,.013,.008,11);
        if(o.use!=='tag')k.label(note,'陆',.091,.119,0,.011,.002,0,'#231812','',true);
      }
      card.end();moving.notes.set(o.use,note);
    }
  }
  for(const o of r.props){
    const g=k.group(root,o.x,o.y,o.z,o.angle);g.name=o.id;
    const h=o.height,w=o.width,d=o.depth;
    frame(o.x,o.y,o.z,o.angle);
    if(o.type!=='barge')k.contact(g,0,0,0,w*1.45,d*1.66);
    switch(o.type){
      case 'desk':case 'stand':case 'bench':case 'ledge':board(w,h,d,'elm');break;
      case 'stool':board(w,h,d,'black');break;
      case 'wardrobe':cabinet(o,g);break;
      case 'rack':rack(o,g);break;
      case 'jar':jar(0,0,0,h*(.78+rand()*.19),rand()>.5?'glaze':'ink');break;
      case 'effigy':{
        const ret=k.model('retainer',g,0,0,0,.134*sin(o.x*13),.962+.07*cos(o.z*27));
        ret.scale.y*=1.012+.061*sin(o.x*15);
        if(r.id==='drying'&&o.id!==stations.escort.prop)
          moving.flanks.push({ret,start:ret.rotation.y,side:Math.sign(stations.escort.x-o.x)});
        if(r.id==='bindery'){
          const start=ret.rotation.y,end=Math.atan2(-31.43-o.x,-9.11-o.z);
          moving.retinue.push({ret,start,end});
        }
        break;
      }
      case 'well':well();break;
      case 'shrine':shrine();break;
      case 'bed':bed(o,g);break;
      case 'altar':case 'trunk':case 'sedan':k.model(o.type,g);break;
      case 'barge':moving.boat=k.model('sampan',g,0,-.211);break;
      case 'plinth':box('rock',0,.29,0,.87,.58,.67);box('flag',0,.651,0,1.074,.141,.883);break;
      case 'tree':{
        column('black',0,0,0,.382,3.56,12,.192);
        for(let i=0;i<21;i++){
          const x=1.7*cos(i)-.75,z=sin(i)*1.73-.564,y=3.3+rand()*1.354;
          beam('black',[0,1.59+rand()*1.41,0],[x*.63,y*.8,z*.63],.124);
          beam('black',[x*.63,y*.8,z*.63],[x,y,z],.056);
          for(let j=0;j<4;j++)beam('black',[x,y,z],[x+rand()-.56,y+.26+rand()*.71,z+rand()-.46],.019);
          if(i%3===0)drape('silk',x,y,z,.076,1.039,4,i);
        }
        break;
      }
      case 'screen':screen(o.x*1.17+o.z*.41);break;
      case 'shelf':shelf(o);break;
      case 'locker':k.model('freight',g,0,0,0,0);break;
      case 'stack':{
        for(let i=0;i<3;i++){
          parcel(-.298,i*.371,0,.852,.37,.687);
          parcel(.46,i*.324,-.038,.576,.321,.697);
        }break;
      }
      case 'spool':haul(o,g);break;
      case 'post':{
        const cap=r.high-.116;
        column(r.surface==='water'?'black':'crimson',0,0,0,.159,cap+.107,14,.134);
        for(const y of [.111,.329,cap-.629,cap-.188])column(y<1?'rock':'patina',0,y-.098,0,.194,.19);
        box('black',0,cap-.092,0,.583,.193,.465);
        for(const s of duo)beam('elm',[0,cap-.86,0],[s*.874,cap-.066,0],.129);
        break;
      }
      case 'brazier':{
        for(let j=0;j<3;j++)leg(sin(j*tau/3)*.22,cos(j*tau/3)*.22,.39,.067,'patina');
        lathe('patina',0,0,0,[[.239,0],[.259,.304],[.458,.391],[.622,.431],[.65,.407],[.666,.451],[.701,.428],[.7,.382],[.445,.276],[.385,0]],23);
        for(let i=0;i<26;i++)box(i%4?'ash':'redglow',.244*sin(i),.564+.082*rand(),.204*cos(i),.201,.054,.079,rand(),i);
        break;
      }
      case 'basin':bowl(0,.331,0,.58,'rock',true);column('rock',0,0,0,.316,.351,18);break;
      case 'drawerbank':{
        board(1.749,.867,.791,'elm');
        k.model(o.type,g,0,.867,.05);
        for(const [j,row] of ['安舟红','山工客','月水米'].entries())for(const [i,ch] of [...row].entries()){
          k.label(g,ch,.067,.067,(i-1)*.491,2.031-j*.398,i===2&&j===0?.258:.192,0,'#261912');
        }
        break;
      }
      case 'pulley':case 'spindle':k.model(o.type,g);break;
      case 'wheel':k.model('pulley',g,0,0,0,0,.911);break;
      case 'kiln':{
        box('rock',0,.502,0,1.77,1.004,1.19);
        box('pitch',0,.382,.604,.601,.506,.026);
        for(let j=0;j<8;j++)box(j%3?'ash':'redglow',sin(j)*.201,.17+rand()*.115,.642,.172,.07,.046,j,0,.16);
        bowl(0,1.005,0,.523,'black',true);
        column('elm',0,1.394,0,.536,.049,25);
        box('black',0,1.465,0,.279,.042,.037);break;
      }
      case 'debris':k.model('wreck',g,0,0,0,0);break;
    }
    details(o,g);
  }
  frame();
}

