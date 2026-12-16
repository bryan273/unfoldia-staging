// Three incense threads follow the family tablets. Phase is fixed to the shared watch clock.
export function votives(k,group,height){
  const {T}=k;
  const drift={value:0},age={value:0};
  const root=k.group(group,0,height,.041);
  const canopy=k.batch(root);
  const {column,box,cloth,beam}=canopy;
  for(const side of [-1,1]){
    column('black',side*1.38,0,-.373,.047,1.78,10);
    for(const level of [.081,.31,1.465,1.652])column('patina',side*1.38,level,-.373,.065,.036,11);
    beam('elm',[side*1.38,1.151,-.373],[side*.932,1.694,-.373],.061);
    for(let i=0;i<5;i++){
      const x=side*(.578+i*.157),length=.492+.429*Math.abs(Math.cos(i*6.84+side));
      const tilt=.076*Math.sin(8*i+side);
      cloth(i===3?'silk':'joss',6,15,(u,v)=>[
        x+.113*(u-.5)+v*tilt,1.684-v*length+.013*v*Math.sin(u*7+i),
        -.337+.019*Math.sin(5*v+i)+v*.03*Math.cos(14*u+v*2)
      ],.17,1.16,i===3?.886:.624);
      const block=k.label(root,['引魂','归舟','渡水','沈氏','安息'][i],.068,.196,x+.19*tilt,1.502,-.289,0,i===3?'#e9bf70':'#412015');
      block.rotation.z=tilt/length;
      column('gilt',x,1.62,-.374,.008,.113,6);
    }
  }
  box('elm',0,1.683,-.375,3.097,.078,.067);
  box('black',0,1.667,-.303,.979,.292,.061);
  for(const side of [-1,1])box('gilt',0,1.667+side*.128,-.267,.925,.009,.013);
  k.label(root,'落叶归根',.763,.172,0,1.66,-.266,0,'#f3c58c');
  canopy.end();
  const threads=k.group(root);
  for(const n of [-1,0,1]){
    const mat=k.keep(new T.ShaderMaterial({
      uniforms:{time:drift,age,seed:{value:n}},side:T.DoubleSide,transparent:true,depthWrite:false,
      vertexShader:`
        uniform float time,seed;
        varying vec2 st;
        void main(){
          st=uv;
          float y=uv.y;
          float u=uv.x-.5;
          float phase=y*12.-time*1.67+seed*3.;
          vec3 p=vec3(u*(.04+.32*y),1.172*y,0.);
          p.x+=.107*y*sin(phase*.587)+.046*y*sin(phase*1.152)-.172*y*y;
          p.z+=y*y*.661+.061*y*cos(phase);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform float time,age,seed;
        varying vec2 st;
        void main(){
          float t=st.y;
          float x=st.x-.5+.074*cos(28.*t-time*3.+seed);
          float v=exp(-x*x*22.)+.3*exp(-x*x*68.);
          float scroll=.74+.17*sin(27.*t-time*3.77+seed)+.072*cos(61.*t-time*6.);
          float end=1.-smoothstep(.26,1.,t);
          float start=smoothstep(t,t+.23,age);
          gl_FragColor=vec4(vec3(.764,.777,.796),v*scroll*end*start*.354);
          #include <colorspace_fragment>
        }`
    }));
    const x=1.17*n*.052*1.61,y=1.17*(.771+.066*Math.sin(n*4)+.075*n);
    k.mesh(threads,new T.PlaneGeometry(1,1,3,42),mat,x,y,.018,false);
    k.mesh(threads,new T.SphereGeometry(.012,9,6),k.basic('ash-end',{color:0xff9143}),x,y,.018,false);
  }
  const shades=k.group(root);
  for(const n of [-1,1]){
    const head=k.model('mould',shades,n*.393,1.173,-.215,.349*n,.738);
    head.rotation.x=.426;
    const support=k.batch(shades);
    support.column('silk',n*.393,1.394,-.232,.006,.276,6);support.end();
  }
  return (s,time)=>{
    const elapsed=((s.tick||0)-(s.latches?.stele??0))/30;
    drift.value=time;age.value=elapsed*.641;
    shades.visible=!s.flags.stele;threads.visible=!!s.flags.stele;
  };
}
