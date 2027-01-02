import {dress} from './rig.js'
import {T,V,C,grid,mesh,group,ball,box,lathe,lit,flat,canvas,batch,rows,clamp,mix,smooth,TAU,PI,exp,abs,pow,sqrt,sin,cos,line,rng,place} from './form.js'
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
 let o=mesh(p,new T.PlaneGeometry(w,d),flat(0x040510,{transparent:true,map:radial,opacity,depthWrite:false}),x,y,z);o.rotation.x=-PI2;return o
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
 float horizonHaze=smoothstep(.24,.0,h)*(.42+.28*sin(atan(n.z,n.x)*4.+clock*.18+f*3.));
 color=mix(color,vec3(.095,.165,.245),horizonHaze*.52);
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
