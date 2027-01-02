import {dress} from './rig.js'
import {T,V,C,grid,mesh,group,ball,box,lathe,lit,flat,canvas,batch,rows,clamp,mix,smooth,TAU,PI,exp,abs,pow,sqrt,sin,cos,line,rng,place} from './proform.js'
const rand=rng(927),R=(a,b)=>mix(a,b,rand()),PI2=PI*.5
export function marble(){
 return canvas(512,512,(c,w,h)=>{
 c.fillStyle='#bebeca';c.fillRect(0,0,w,h)
 for(let n=1;n<512;n*=2){
 let img=c.createImageData(n,n)
 for(let i=0;i<img.data.length;i+=4){let x=R(30,253);img.data.set([x,x,x,50],i)}
 let s=document.createElement('canvas');s.width=s.height=n;s.getContext('2d').putImageData(img,0,0)
 c.drawImage(s,0,0,w,h)
 }
 for(let j=0;j<37;j++){
 c.lineWidth=R(.5,2);c.strokeStyle='rgba(33,42,48,.26)';c.beginPath()
 let x=R(0,512),y=R(0,512);c.moveTo(x,y)
 for(let i=0;i<12;i++){x+=R(-16,10);y+=R(1,14);c.lineTo(x,y)}
 c.stroke()
 }
 for(let n=0;n<23;n++){c.strokeStyle='rgba(20,25,30,.036)';c.strokeRect(n,n,w-n*2,h-n*2)}
 })
}
export const radial=canvas(128,128,c=>{
 let g=c.createRadialGradient(64,64,0,64,64,64)
 for(let [a,b] of [[0,1],[.16,.7],[.43,.22],[1,0]])g.addColorStop(a,'rgba(255,255,255,'+b+')')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
export function glow(p,x,y,z,size,color=0x9bfaff,opacity=.7){
 let o=place(p,new T.Sprite(new T.SpriteMaterial({map:radial,color,opacity,transparent:true,depthWrite:false,blending:T.AdditiveBlending})),x,y,z);o.scale.setScalar(size);return o
}
export function shadow(p,x,y,z,w,d,opacity=.86){
 let o=mesh(p,new T.PlaneGeometry(w,d),flat(0x040510,{transparent:true,map:radial,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),x,y,z);o.rotation.x=-PI2;return o
}
export function sky(scene){
 let sphere=mesh(scene,new T.SphereGeometry(166,40,28),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{clock:{value:0},distant:{value:0}},
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform float clock,distant;
 float hash(vec2 p){return fract(sin(dot(p,vec2(11.382,71.641)))*12343.324);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);}
 void main(){
 vec3 n=normalize(v);float h=max(0.,n.y);vec2 uv=n.xz/(h+.125)*1.5+vec2(clock*.003,0.);
 float f=0.,a=.52;for(int i=0;i<6;i++){f+=noise(uv)*a;uv=mat2(1.72,1.22,-1.22,1.72)*uv;a*=.49;}
 vec3 color=mix(vec3(.176,.302,.48),vec3(.003,.006,.022),smoothstep(-.09,.42,h+f*.22-.075));
 float d=distance(n,normalize(vec3(-.335,.344,-1.)))+distant;
 float clouds=smoothstep(.22,.74,f);
 color+=vec3(.3,.49,.63)*(.62*exp(-d*5.)+exp(-d*13.));
 color+=vec3(.7,.9,1.)*(1.-smoothstep(.098,.100,d))*(1.3-f*.58);
 color=mix(color,vec3(.012,.022,.064)+.08*exp(-d*4.),clouds*.85*smoothstep(.0,.19,h));
 float star=hash(floor(n.xz*820.));color+=smoothstep(.9985,1.,star)*smoothstep(.08,.6,h)*.65;
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`
 }))
 sphere.renderOrder=-10
 return (t,c,distant=false)=>{sphere.material.uniforms.distant.value=+distant;sphere.position.copy(c.position);sphere.material.uniforms.clock.value=t}
}
function repeat(p,g,m,arr){
 const o=new T.InstancedMesh(g,m,arr.length),dummy=new T.Object3D()
 arr.forEach(([x,y,z,a,b,c,u=0,v=0,w=0,col],i)=>{
 dummy.position.set(x,y,z);dummy.rotation.set(u,v,w);dummy.scale.set(a,b,c);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)
 if(col)o.setColorAt(i,C(col))
 });p.add(o);return o
}
function flower(p,near=false){
 const m=lit(0xffffff,{vertexColors:true,shininess:9,specular:0x130706})
 for(let i=0;i<6;i++){
 let a=i*2.4
 for(let j=0;j<5;j++){
 let b=j*TAU/5
 mesh(p,grid(near?7:2,near?19:6,(u,v)=>{
 let w=(u-.5)*.014*pow(sin(PI*v),.55),l=.064*sin(v*2.72),h=.125*v-.131*pow(v,2.6)+.0023*cos(u*TAU+v*12)
 let x=.026+l*cos(b)+h*.6-w*sin(b),z=l*sin(b)+w*cos(b)
 return [x*cos(a)-z*sin(a),.44+h-l*cos(b)*.5+i*.006,z*cos(a)+x*sin(a),C(0x92041a).lerp(C(0xff455c),v*.8+u*.18)]
 }),m)
 mesh(p,grid(1,near?12:4,(u,v)=>{
 let x=.023+.066*v+.026*v*sin(b),z=.056*cos(b)*v+.0018*u
 return [x*cos(a)-z*sin(a),.439+i*.006+.139*v-.055*v*v+.026*v*sin(b),x*sin(a)+z*cos(a),C(0xff6a51)]
 }),m)
 }
 }
 batch(p)
}
export function spirit(p,seed){
 let ghost=group(p),m=lit([0x8095aa,0x718196,0xadb3bd][seed%3],{transparent:true,opacity:.68,depthWrite:true,side:T.FrontSide}),dark=lit(0x34465e),edge=flat(0xaccddc)
 lathe(ghost,m,[[0,.21,.16],[.33,.196,.175],[.81,.15,.134],[1.08,.13,.1],[1.34,.208,.128],[1.43,.177,.104],[1.48,.066,.055]],24,15,([x,y,z],a)=>[x+.012*sin(7*a),y,z+.018*sin(9*a)])
 ball(ghost,m,0,1.55,0,.087,.116,.096);ball(ghost,dark,0,1.59,-.023,.094,.093,.1)
 ball(ghost,dark,0,1.68,-.06,.049,.057,.052)
 let hair=lit(0x364157,{transparent:true,opacity:.78})
 if(seed%3!==2){
 let back=lathe(ghost,hair,[[.94,.036,.024,-.177],[1.25,.077,.05,-.164],[1.42,.092,.052,-.093],[1.55,.089,.055,-.064]])
 }
 for(let s of [-1,1]){
 line(ghost,dark,[[.019*s,1.559,.093],[.041*s,1.557,.085],[.052*s,1.558,.075]],.0034,6)
 line(ghost,edge,[[.044*s,1.448,.059],[.096*s,1.358,.116],[-.062*s,1.121,.105]],.005)
 }
 if(seed===0){
 let shawl=lit(0x5d7889,{transparent:true,opacity:.79})
 lathe(ghost,shawl,[[1.14,.287,.168],[1.32,.26,.167],[1.397,.214,.158],[1.45,.109,.1],[1.472,.08,.07]],32,9,([x,y,z],a,v)=>[x,y+.043*cos(a*3)*(1-v),z+.005*sin(a*13)])
 line(ghost,brushed(),[[-.124,1.641,-.059],[.111,1.679,-.062]],.007,4)
 }
 function brushed(){return lit(0xaf9667)}
 lathe(ghost,dark,[[1.012,.15,.123],[1.085,.15,.122]])
 for(let s of [-1,1]){
 let o=lathe(ghost,m,[[.68,.098,.116],[.97,.071,.084],[1.35,.079,.081],[1.43,.031,.05]],15,9);o.position.x=s*.213
 line(ghost,edge,[[.053*s,1.44,-.066],[.14*s,1.408,-.082],[.188*s,1.303,-.09]],.004)
 }
 batch(ghost);ghost.scale.setScalar(.92+seed%4*.04)
 return ghost
}
export function gateShape(p,open=false){
 let stone=lit(0x203048,{map:marble()}),trim=lit(0x875c3a),tile=lit(0x172338),roof=lit(0x303950),edge=lit(0xd39952),wood=lit(0x612738,open?{map:marble()}:undefined)
 for(let s of [-1,1]){
 box(p,stone,s*19,4,0,30,8,6)
 box(p,tile,s*19,8,0,30,.5,6.5)
 for(let i=0;i<17;i++)box(p,stone,s*(5+i*1.87),8.6,2.8,1.2,1,.6)
 for(let x of [4.75,6.7,9.2]){
 box(p,stone,x*s,4.45,3.5,1.6,9,1.72)
 for(let h of [1,2,7.5,8.5,9])box(p,trim,x*s,h,3.5,1.93,.26,2)
 }
 for(let x of [3.63,7.71]){box(p,wood,s*x,6.1,4.2,.51,12.2,.6);for(let y of [1,6.6,8,11])box(p,edge,s*x,y,4.2,.6,.18,.69)}
 }
 let dawn=flat(0xe2f7ff)
 if(!open)box(p,dawn,0,3.47,-3.4,8.1,7,.15)
 for(let s of [-1,1]){
 let door=group(p,s*3.52,0,3.53)
 door.rotation.y=-s*1.21
 box(door,wood,-s*1.68,3.42,0,3.36,6.82,.4)
 for(let y of [.36,3.08,6.43])box(door,trim,-s*1.68,y,.2,3.42,.18,.15)
 for(let j=0;j<7;j++)for(let k=0;k<5;k++)ball(door,edge,-s*(.38+k*.63),.89+j*.81,.25,.11)
 batch(door)
 for(let h of [6.95,7.08,9.32,11.13,14.1])box(p,trim,0,h,4.4,16.2,.09,.24)
 for(let k=0;k<3;k++){
 let x=(4.9+k*1.4)*s
 box(p,trim,x,4.11,4.45,.28,7.8,.23)
 box(p,edge,x,6.39,4.6,.39,.39,.18).rotation.z=.786
 }
 }
 box(p,stone,0,8.26,1,9,2.8,6.2)
 for(let stage=0;stage<3;stage++){
 let h=9+stage*3,w=11.8-stage*2.3
 box(p,wood,0,h+1,1,w*1.42,2.45,6.7)
 for(let i=-6;i<=6;i++){
 box(p,trim,w*i*.12,h+1,4.52,.24,2.4,.4)
 box(p,edge,w*i*.12,h+2,4.92,.49,.32,1.32)
 }
 for(let s of [-1,1]){
 let at=(u,v)=>{let x=u*2-1;return [x*w*(1-.34*v),h+2.2+v**2*1.85+pow(abs(x),5)*(1.79-v),1+s*(5.74*(1-v)+.48*abs(x))]}
 mesh(p,grid(54,12,at),tile)
 line(p,trim,Array.from({length:33},(_,i)=>at(i/32,0)),.17,48)
 for(let i=0;i<=52;i++)line(p,roof,[at(i/52,0),at(i/52,.45),at(i/52,1)],.061,6,4)
 for(let j=0;j<6;j++)ball(p,edge,...at(.012*j,.055),.13,.3,.13)
 }
 }
 // Suspended eave bells and a second, stepped lintel.
 for(let s of [-1,1]){
 for(let layer=0;layer<3;layer++){
 let y=12.66+layer*3,w=11.78-layer*2.3
 line(p,trim,[[s*w,y,7.12],[s*(w+.44),y+.34,7.11],[s*(w+.95),y+1.51,7.13]],.095)
 for(let j=0;j<3;j++){
 let x=s*(w-.15-j*.56),z=7.22,h=y-.35-j*.3
 line(p,edge,[[x,h,z],[x,h-.49,z],[x,h-1.21,z]],.027,4,4)
 let bell=lathe(p,edge,[[-.18,.22],[-.09,.145],[.12,.12],[.18,.06]],12,6);bell.position.set(x,h-1.21,z)
 ball(p,trim,x,h-1.49,z,.055,.17,.055)
 }
 for(let i=0;i<6;i++){
 let x=s*(i+.5)*w*.118
 for(let k=0;k<3;k++)box(p,roof,x,y-2.46+k*.18,4.93+k*.25,.39+k*.23,.11,.55+k*.18)
 }
 }
 for(let i=0;i<5;i++)box(p,trim,s*(3.72-i*.144),6.71+i*.114,4.64,.55+i*.1,.14,.32)
 for(let j=0;j<2;j++){
 let x=s*(5.6+2.85*j),cloth=lit(0x6d1730)
 let flag=mesh(p,grid(9,26,(u,v)=>[x+(u-.5)*.79+.23*v*sin(7*v),8.6-5.3*v+.5*v**11*abs(u-.5),4.66+.087*sin(11*u+v*7)+.26*sin(v*7+x)]),cloth)
 box(p,edge,x,8.59,4.69,1.1,.086,.14)
 for(let k=0;k<4;k++)box(p,trim,x,7.76-.85*k,5,.33,.33,.053).rotation.z=.785
 }
 }
 box(p,trim,0,8.2,4.35,5.5,1.9,.44)
 let sign=canvas(768,256,c=>{c.fillStyle='#1b1721';c.fillRect(0,0,768,256);c.fillStyle='#f7ce88';c.font='bold 180px STKaiti,serif';c.textAlign='center';c.fillText('關 門 鬼',384,192)})
 mesh(p,new T.PlaneGeometry(5.25,1.72),flat(0xffffff,{map:sign}),0,8.2,4.595)
 batch(p)
}
export function world(scene){
 let env=group(scene),gate=group(env,0,0,-65),texture=marble(),rock=lit(0x536981,{map:texture}),bark=lit(0x322534,{map:texture,bumpMap:texture,bumpScale:.09}),brass=lit(0x9c7145),iron=lit(0x21253a),blue=flat(0xffd498),twigs=group(env)
 gateShape(gate)
 const portal=glow(gate,0,3,4,14,0x85dfff,.36)
 const altars=group(env)
 let basalt=lit(0x333948,{map:texture}),silhouette=lit(0x192438),silver=lit(0xb69877)
 // Outlying pagodas mark the gorge beyond the processional road.
 for(let i=0;i<17;i++){
 let x=(i%2?1:-1)*(11.2+sin(i*3.87)*3.6),z=-i*4.1+9,h=5.1+5*sin(i*1.7)
 let b=group(altars,x,h,z)
 lathe(b,basalt,[[-h-1,3.9],[-1.5,2.72],[0,2.2]],8,6)
 let n=3+i%5
 for(let j=0;j<n;j++){
 let w=1.92-.142*j
 lathe(b,basalt,[[j*1.4,w*.7],[j*1.4+.77,w*.69]],8,1)
 lathe(b,silhouette,[[j*1.4+.71,w],[j*1.4+.9,w*.79],[j*1.4+1.52,w*.44]],8,4,([x,y,z],a,v)=>[x,y+.45*(1-v)*cos(4*a),z])
 }
 let cap=lathe(b,silver,[[n*1.4,.14],[n*1.4+1.6,.016]],6,2)
 batch(b)
 }
 
 let blocks=[],gravel=[],peaks=[],grass=[],flowers=[],stems=[],posts=[],mist=[],lamps=[],actors=[]
 let ground=box(env,lit(0x192437,{map:texture}),0,-.132,-21,24,.2,98)
 for(let i=-29;i<83;i++){
 let z=-.76*i,x=-2.75
 while(x<2.3){let w=R(.69,1.62);blocks.push([x+w*.5,-.081,z,w-.023,.16+R(-.006,.004),.742,0,R(-.015,.015),0,C(0x7886ac).multiplyScalar(R(.46,.91))]);x+=w}
 if(i>17&&i<42)for(let j=0;j<3;j++)blocks.push([3.06+j*1.05,-.088,z,1.02,.16,.71,0,R(-.055,.055),0,0x627584])
 for(let s of [-1,1]){
 let bank=(s===1&&i>=18&&i<=41)?5.5:2.57
 for(let k=0;k<6;k++){
 let x=s*(bank+R(.08,4)),r=R(.14,.75)
 gravel.push([x,-.113,z+R(-.49,.49),r,r*R(.21,.64),r*.82,R(0,3),R(0,4),0])
 }
 for(let k=0;k<5;k++){
 let x=s*(bank+R(-.72,1.83)),r=R(.61,1.36),y=z+R(-.4,.4)
 if(rand()<.56&&z>-50&&z<11){flowers.push([x,0,y,r,r,r,0,R(0,6),0]);stems.push([x,.221*r,y,.005*r,.46*r,.005*r])}
 for(let j=0;j<6;j++)grass.push([x+R(-.26,.26),0,y+R(-.22,.22),R(.014,.041),R(.13,.57),1,0,R(0,6),R(-.7,.7)])
 }
 }
 }
 for(let j=0;j<18;j++){
 let z=-9.1-j*.19,x=-1.26+R(-.28,.29),r=R(1,1.43)
 flowers.push([x,0,z,r,r,r,0,R(0,6),0]);stems.push([x,.22*r,z,.005,.46*r,.005])
 }
 for(let i=0;i<120;i++){
 let a=i*2.4,x=sin(a)*R(24,68),r=R(3,12),z=cos(a)*R(38,70)-24
 if(abs(x)<14&&z>-75&&z<22)z=z<0?-78:36;peaks.push([x,-8,z,r,R(13,38),r,0,R(0,6),R(-.19,.19)])
 }
 for(let j=0;j<26;j++){
 let z=R(-62,25)
 for(let s of [-1,1])gravel.push([s*R(11.1,21),-.75,z,R(2,6),R(3,13),R(2,7),0,R(0,6),R(-.25,.25)])
 }
 let stone=lit(0xefffff,{map:texture,bumpMap:texture,bumpScale:.032,shininess:51,specular:0x657891})
 // Slightly broken dressed edges, a seam with water-gloss, and cold spill on wet stone.
 let slab=new T.BoxGeometry(1,1,1,8,2,6),attr=slab.attributes.position
 for(let i=0;i<attr.count;i++){
 let x=attr.getX(i),z=attr.getZ(i),y=attr.getY(i)
 if(abs(x)>.37&&abs(x)<.49)x=Math.sign(x)*.473
 if(abs(z)>.31&&abs(z)<.49)z=Math.sign(z)*.47
 if(abs(x)>.49||abs(z)>.49)y-=.17*clamp(y*2)*(.81+.17*sin(11*x+24*z))
 attr.setXYZ(i,x,y,z)
 }
 slab.computeVertexNormals()
 stone.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 pathPoint;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\npathPoint=(instanceMatrix*vec4(transformed,1.)).xyz;')
 s.fragmentShader='varying vec3 pathPoint;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 pt=pathPoint.xz;
 float lateral=abs(pt.x-.14*sin(pt.y*2.));
 float shadow=smoothstep(.42,2.56,lateral);
 float shade=.46+.14*sin(.71*pt.y+.22*pt.x)+.12*sin(pt.y*1.73-.61*pt.x);
 outgoingLight*=mix(vec3(.36,.46,.56),vec3(.88,1.,1.09),shade)*(1.-shadow*.69);
 float z=mod(pt.y+2.7+step(.0,pt.x)*2.85,5.7)-2.85;
 float splash=exp(-.55*z*z-1.85*pow(abs(lateral-1.95),2.));
 float fleck=texture2D(map,vMapUv).r;
 outgoingLight+=vec3(.038,.143,.194)*splash*fleck;
 outgoingLight+=vec3(.036,.095,.13)*pow(fleck,3.)*exp(-1.35*lateral);
 #include <opaque_fragment>`)
 }
 repeat(env,slab,stone,blocks)
 repeat(env,new T.DodecahedronGeometry(1,1),rock,gravel)
 repeat(env,new T.DodecahedronGeometry(1,1),lit(0x26354c),peaks)
 repeat(env,grid(1,3,(u,v)=>[(u-.5)*(1-v),v,v*v*.13]),lit(0x253e49),grass)
 let fl=group(env);flower(fl);fl.visible=false
 // keep full stamens nearby, silhouette clusters recede into the mist
 let close=group(env);flower(close,true);close.visible=false
 let focus=a=>a[0]<-.68&&a[0]>-2.72&&a[2]<-8.5&&a[2]>-12.8
 for(let [source,list] of [[fl,flowers.filter(q=>!focus(q))],[close,flowers.filter(focus)]])repeat(env,source.children[0].geometry,source.children[0].material,list)
 for(let [x,,z] of flowers.filter(focus))for(let j=0;j<8;j++)grass.push([x+R(-.1,.1),0,z+R(-.12,.12),R(.02,.061),R(.13,.24),1,0,R(0,6),R(-.48,.48)])
 repeat(env,grid(1,6,(u,v)=>[(u-.5)*(1-v),v,v*v*.16]),lit(0x233e40),grass.slice(-180))
 repeat(env,new T.CylinderGeometry(1,1,1,5),lit(0x48503a),stems)
 const leafRand=rng(412)
 const leaves=[0x9f2740,0xd34f47,0x6b203c,0xf48c54].map(c=>lit(c,{emissive:C(c).multiplyScalar(.16)}))
 function branch(p,o,dir,w,l){
 let pts=[o];for(let i=1;i<=4;i++)pts.push(pts[i-1].clone().addScaledVector(dir,.25).add(V(R(-w,w)*.53,R(-w,w)*.55,R(-w,w)*.46)))
 let curve=new T.CatmullRomCurve3(pts)
 let geo=new T.TubeGeometry(curve,l>=3?10:5,w,l>=3?8:5,false)
 let pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){
 let t=geo.attributes.uv.getX(i),q=curve.getPointAt(t),v=V().fromBufferAttribute(pos,i).lerp(q,t*(l?.55:.964));pos.setXYZ(i,...v.toArray())
 }
 geo.computeVertexNormals()
 mesh(p,geo,bark)
 if(!l&&pts[4].y>1.75){
 const A=pts[4]
 for(let j=0;j<28;j++){
 const theta=leafRand()*TAU,rad=leafRand()*.89,base=A.clone().add(V(cos(theta)*rad,leafRand()*.4-rad*.26,sin(theta)*rad)),size=.075+.136*leafRand()
 const leaf=mesh(p,grid(2,3,(u,v)=>[(u-.5)*size*sin(PI*v),size*(.36*sin(PI*v)-v*.63-.36*abs(u-.5)),v*size*1.9]),leaves[Math.floor(leafRand()*3.2)])
 leaf.position.copy(base);leaf.rotation.set(leafRand()*.5,theta,leafRand()*1.5)
 }
 }
 if(l)for(let i=0;i<3;i++){
 let v=dir.clone().multiplyScalar(i?.37:.68).add(V(R(-1,1),R(-.53,.84),R(-1,1)).multiplyScalar(dir.length()*.53))
 branch(p,pts[4-i],v,w*(i?.4:.59),l-1)
 }
 }
 let trees=[]
 for(let i=0;i<3;i++){
 let tr=group(env)
 branch(tr,V(0,-.44,0),V(R(-1,1),4,R(-1,1)),.65,4)
 for(let j=0;j<7;j++)branch(tr,V(0,.31,0),V(cos(j)*1.25,-.84,sin(j)*1.25),.18,1)
 batch(tr);env.remove(tr);trees.push(tr)
 }
 for(let i=-6;i<28;i++){
 let s=i%2?1:-1,z=5-i*2.13,x=s*(R(4.22,8.1)+(s>0&&z<-12&&z>-33?4:0))
 if(z< -36&&abs(x)<9.1)x=s*10.8;let tr=place(env,trees[(30+i)%3].clone(),x,0,z);tr.rotation.y=R(0,6);tr.scale.setScalar(R(.73,1.65))
 if(i%3===0){
 let strips=group(tr),r=rng(i+302),cloth=lit(0x851f32)
 for(let k=0;k<6;k++){
 let a=k*1.89,rad=.585+r()*.18,y=1.9+r()*1.52
 let sx=sin(a),sz=cos(a)
 mesh(strips,grid(2,15,(u,v)=>[sx*(rad+.15*sin(3*v))+v*.19+u*.093,y-v*(1.36+.5*sin(a)),sz*(rad+.155*sin(v*3))+.14*v*cos(v*8)]),cloth)
 }
 batch(strips)
 }
 }
 let tmp=group(env),stone2=lit(0x3c4e66,{map:texture,bumpMap:texture,bumpScale:.071})
 lathe(tmp,blue,[[-.28,.092],[-.23,.141],[0,.172],[.22,.144],[.28,.084]],8,7)
 for(let y of [-.18,-.15,.15,.18])lathe(tmp,brass,[[y-.005,.166],[y+.005,.166]],8,2)
 for(let y of [-.268,.268])lathe(tmp,brass,[[y-.04,.14],[y,.154],[y+.04,.13]],8,2)
 for(let j=0;j<8;j++){let a=j*PI/4
 line(tmp,iron,[[sin(a)*.14,-.26,cos(a)*.14],[sin(a)*.178,0,cos(a)*.178],[sin(a)*.14,.26,cos(a)*.14]],.008,6,4)}
 line(tmp,brass,[[0,-.24,0],[0,-.48,0],[0,-.63,.01]],.013)
 ball(tmp,brass,0,-.51,0,.033);batch(tmp);env.remove(tmp)
 function lamp(x,y,z,scale){
 let o=place(env,tmp.clone(),x,y,z);o.scale.setScalar(scale);glow(o,0,0,0,2.27,0xff8c4a,.5);glow(o,0,0,.142,.94,0xffcf83,.52)
 lamps.push({o,y})
 }
 for(let i=0;i<22;i++){
 let s=i%2?1:-1,z=3-2.85*i,x=s*(i===8?1.96:2.38)
 if(z<-13&&z>-32&&s===1)x=5.31
 posts.push([x,z,.55])
 // Turned basalt lantern towers with a fluted foot and a curved cap.
 const pillarProfile = [[0,.36],[.09,.38],[.14,.31],[.19,.31],[.24,.23],[.37,.19],[.82,.143],[1.16,.162],[1.28,.235],[1.33,.3],[1.39,.29],[1.45,.195],[1.52,.17]]
 lathe(twigs,stone2,pillarProfile,12,32).position.set(x,0,z)
 for(const [y,r] of [[.18,.31],[.29,.22],[1.24,.227],[1.34,.31]]){
  lathe(twigs,brass,[[y-.018,r*.9],[y,r],[y+.018,r*.95]],12,4).position.set(x,0,z)
 }
 lathe(twigs,iron,[[1.44,.17],[1.54,.34],[1.58,.34],[1.59,.24],[1.68,.124],[1.71,.085],[1.82,.015]],12,14).position.set(x,0,z)
 for(let petal=0;petal<6;petal++){
  const angle=petal*PI/3
  const leaf=grid(6,8,(u,v)=>{
   const a=angle+.49*(2*u-1)*Math.pow(sin(v*PI),.57)
   const radius=.156+.213*v+.032*sin(PI*u)*sin(PI*v)
   return [x+cos(a)*radius,1.4+.333*v*v,z+sin(a)*radius]
  })
  mesh(twigs,leaf,brass)
 }
 if(i%3!==2)lamp(x,2.25,z,.81)
 shadow(env,x,.010,z,2.4,2)
 }
 for(let i=0;i<22;i++)lamp(R(-11,11),R(3.7,13),R(-58,4),R(.35,.88))
 for(let j=0;j<6;j++)for(let s of [-1,1])lamp(4.1*s,2,-46-j*2.3,.77)
 lamp(.25,1.41,-7.6,1);lamp(-1.29,1.75,-10.8,.8);lamp(4.46,1.44,-21.5,1)
 const pillar=group(env,2.46,0,-21.6)
 for(let i=0;i<10;i++){
 let x=R(-.31,.31),z=R(-3.42,3.42),h=R(.55,2.84)
 mesh(pillar,new T.DodecahedronGeometry(1,2),rock,x,h*.32,z).scale.set(.69,h*.75,1.16)
 if(i===3||i===5)box(pillar,stone2,x,h*.41,z,.46,h*1.3,.68).rotation.z=R(-.13,.12)
 }
 batch(pillar);batch(twigs)
 for(let i=0;i<39;i++){
 let z=R(-57,2),x=(i%2?1:-1)*R(3.7,13),y=R(.26,2)
 let o=place(env,new T.Sprite(new T.SpriteMaterial({map:radial,color:0xaeddff,transparent:true,opacity:R(.09,.32),depthWrite:false})),x,y,z)
 o.scale.set(R(6.2,17),R(1.6,5),1);mist.push({o,x})
 }
 let veil=place(env,new T.Sprite(new T.SpriteMaterial({map:radial,color:0xabceef,transparent:true,opacity:.47,depthWrite:false})),4,1.6,-21);veil.scale.set(10,6,1)
 for(let i=0;i<10;i++){
 let player=dress(env,[0,2,4,7,9].includes(i)?'E':'C',{height:1.64+.054*(i%4),background:true})
 let g=player.root
 if(player){
 let material=player.sk.material
 material.transparent=true
 material.opacity=i===0?.8:.59;material.side=T.FrontSide;material.color.setRGB(.55,.84,1.21)
 material.emissive.set(0x27374b)
 }
 actors.push({g,player,sh:shadow(env,0,.014,0,1,.6,.6)})
 }
 const autumn=new T.Object3D(),fall=new T.InstancedMesh(grid(2,4,(u,v)=>[(u-.5)*.066*sin(PI*v),.02*sin(PI*v),v*.104]),leaves[1],270),petals=[]
 for(let j=0;j<fall.count;j++)petals.push([R(-5,5),R(0,7),R(-48,4),R(0,TAU)])
 fall.frustumCulled=false;env.add(fall)
 let grains=new T.BufferGeometry,ps=[]
 for(let i=0;i<2200;i++)ps.push(R(-7,7),R(-.1,7),R(-50,5))
 grains.setAttribute('position',new T.Float32BufferAttribute(ps,3))
 let dust=place(env,new T.Points(grains,new T.PointsMaterial({map:radial,color:0xd3f6ff,transparent:true,opacity:.82,depthWrite:false,size:.057,blending:T.AdditiveBlending})))
 let key=place(env,new T.PointLight(0x94e9ff,7,5),.45,1.49,-7.6)
 const vapor=[]
 for(let index=0;index<32;index++){
  const side=index%2?1:-1
  const drift=glow(env,side*R(2.6,5),R(.15,.84),2-index*1.56,1,0x7abdda,.21)
  drift.scale.set(R(7,13),R(1.2,2.5),1)
  vapor.push([drift,drift.position.x])
 }
 const wash=place(env,new T.PointLight(0xff694d,1.3,3.8),-1.98,.84,-1)
 function animate(t,d,stage,reveal,lead,elapsed,play){
 wash.position.z=-d-1.2
 wash.intensity=.98+.14*sin(t*2)
 for(const [index,[drift,x]] of vapor.entries()){
  drift.position.x=x+.86*sin(.27*t+index)
  drift.material.opacity=.145+.055*sin(t*.64+index)
 }
 gate.visible=stage>=6&&d>=29.8;portal.material.opacity=.36+.11*sin(t*1.4)
 dust.position.x=sin(t*.7);dust.position.y=.44*cos(t*.6)
 for(let [i,{o,x}] of mist.entries())o.position.x=x+sin(t*.39+i*17)*2.3
 for(let j=0;j<petals.length;j++){
 const [x,y,z,a]=petals[j],h=7-((y+t*.43)%7)
 autumn.position.set(x+sin(t*.98+a)*.52,h,z+.46*cos(t*.84+a))
 autumn.rotation.set(a+t,.5*a+t*.6,.6*sin(a+2*t));autumn.updateMatrix();fall.setMatrixAt(j,autumn.matrix)
 }
 fall.instanceMatrix.needsUpdate=true
 for(let [i,{o,y}] of lamps.entries()){o.position.y=y+.115*sin(i+t*1.27);o.rotation.z=.067*sin(i+t)}
 let guide=lamps.at(-3).o,f=stage<4?0:smooth((d-6.4)*.6)
 guide.position.x=.54+f*1.26
 guide.position.y+=f*.59
 guide.position.z=-7.65-f*1.75
 key.position.copy(guide.position)
 for(let [i,{g,sh,player}] of actors.entries()){
 let z=i===0?30+lead:22+i*3.36+Math.min(14,t*.42)+.88*lead
 if(i===0&&stage<6)z=30
 let x=i===0?.63:(i%2?-.96:.86)+.42*sin(i*5+t*.22)
 g.visible=sh.visible=play&&z>d-3.5&&z<d+50;g.position.set(x,.044+.035*sin(t*2.5+i),-z);g.rotation.y=PI+.07*sin(t*1.74+i)+(i===0&&stage===6?2.81*smooth(elapsed/1.1)*(1-smooth((elapsed-23.8)/1.14)):0)
 g.rotation.z=.022*sin(t*3+i)
 if(player&&g.visible){
 let pause=i===0&&(stage<6||elapsed<24.9||lead>=15.98)||i!==0&&t>33.34&&(stage<6||elapsed<24.9||lead>=15.98)
 g.position.y=.016+.01*sin(t*1.3+i)
 player.pose(t+i,{talk:i===0&&stage===6&&elapsed<24&&Math.floor(elapsed/3)%2?.55:0,speed:pause?0:i===0?1.56:.83,phase:(i===0?lead:Math.min(14,t*.42)+lead*.88)/1.064%1,down:i===0&&stage===6?.11:.46,look:.38*sin(.88*t+i)})
 }
 sh.position.set(x,.014,-z)
 }
 }
 return {env,gate,posts,animate,actors,fall}
}
