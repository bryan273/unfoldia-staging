// Water surface uses world metres so the ripples stay fixed to the bank.
export function river(k,{solid,room,rock,light,lamp,block,soot,glow}){
  const {T,scene,keep,mesh,box,cyl,group,cord,wood,iron,dark,slate,brass,writing,red}=k;
  room(-5,5,10.16,13.21,3.04);
  for(const s of [-1,1]){
    if(s<0)solid(s*5.08,14.24,.27,8.38,6.44,rock,undefined,-1);
    else{
      solid(5.08,12.28,.27,4.46,6.44,rock,undefined,-1);
      solid(5.08,16.982,.27,2.895,6.44,rock,undefined,-1);
      box(5.08,3.08,15.026,.27,4.72,1.04,rock);
      box(5.08,-.73,15.026,.27,.84,1.04,rock);
      block(5.08,15.026,.27,1.04);
    }
    solid(3.74*s,13.17,2.59,.34,3.61,rock);
    solid(s*1.97,13.21,.34,.46,3.28,red);
    box(2.24*s,1.04,12.96,.48,2.09,.123,wood);
    for(let i=0;i<6;i++)box(s*2.22,1.83+i*.197,13.28,.73+.24*i,.137,.67,dark);
    for(let i=0;i<3;i++)box(3.76*s,.65,11.37+i*.672,2.28,1.3,.637,wood);
    block(3.76*s,12,2.28,2.12);
    lamp(1.47*s,2.08,12.31,3.04);
  }
  box(0,2.93,13.18,5.03,1.42,.46,dark);
  for(const s of [-1,1]){
    box(s*1.623,1.073,13.23,.53,2.18,.32,wood);
    box(s*1.623,1.284,13.016,.59,.142,.14,iron);
    box(s*1.623,.39,13.016,.59,.142,.14,iron);
    block(s*1.623,13.23,.53,.32);
  }
  box(0,2.283,13.18,4.77,.171,.593,red);
  const sign=writing('玉娘渡',1.52,.371,0,2.59,12.917,undefined,'#d3ae71','#26170e');sign.rotation.y=Math.PI;
  // The right shutter initially leaves a narrow view of the lit bow.
  const sluice=group(-.415,0,13.39,scene);
  for(let i=0;i<11;i++)box(-.895+i*.179,1.085,0,.178,2.24,.131,dark,sluice);
  for(const y of [.24,1.08,1.94])box(0,y,-.084,2.004,.139,.081,wood,sluice);
  for(const x of [-.868,.868]){
    box(x,1.12,-.137,.073,2.21,.032,iron,sluice);
    for(const y of [.24,1.08,1.94])cyl(x,y,-.164,.028,.028,.03,brass,sluice,12).rotation.x=Math.PI/2;
  }
  block(-.415,13.39,1.974,.33,'sluice');
  solid(-1.11,12.91,.48,.481,1.2,wood,'socket');
  box(-1.11,1.04,12.657,.434,.51,.042,brass);
  box(-1.11,1.132,12.625,.292,.042,.051,soot);
  const tag=writing('沈玉娘',.21,.083,-1.11,1.119,12.59,scene,'#852b11','#d6ba87');tag.rotation.y=Math.PI;
  for(let j=0;j<9;j++){
    const z=13.32+.265*j,y=-.056-Math.min(j,2)*.098;
    box(0,y-.075,z,2.23,.15,.26,j<3?rock:wood);
    if(j===4||j===8)for(const s of [-1,1]){
      cyl(s*1.03,-.356,z,.096,.118,1.54,dark);
      for(let n=0;n<6;n++)mesh(new T.TorusGeometry(.103,.019,6,21),wood,s*1.03,.06+.036*n,z).rotation.x=Math.PI/2;
    }
  }
  block(0,15.77,10,.38);
  for(const s of [-1,1])block(s*3.02,14.49,3.79,2.61);
  // Rising sheer, clinker planks, steam-bent ribs and a woven canopy.
  const hull=group(.22,-.54,16.04);
  const sheer=u=>.38*Math.pow(Math.abs(u),3.4);
  const beam=u=>.716*(1-.94*u*u);
  for(let j=0;j<=26;j++){
    const u=j/13-1,x=u*3.77,y=sheer(u),d=beam(u);
    box(x,.109+y,0,.292,.079,d*1.91,dark,hull);
    if(j%2===0)box(x,.148+y,0,.055,.153,d*1.87,wood,hull);
    for(const s of [-1,1]){
      for(let i=0;i<5;i++){
        const o=box(x,y-.037+i*.084,s*d*(.68+i*.085),.342,.107,.073,i===4?red:wood,hull);
        o.rotation.y=s*u*.32;o.rotation.z=Math.sign(u)*Math.abs(u)**2*.29;
      }
    }
  }
  for(let i=0;i<24;i++){
    const a=(i+.5)*Math.PI/24;
    const o=box(1.21,.29+Math.sin(a)*.911,Math.cos(a)*.706,1.87,.131,.05,i%3?wood:dark,hull);
    o.rotation.x=-a;
  }
  for(const x of [.28,.89,1.54,2.11]){
    cord(Array.from({length:12},(_,i)=>[x,.29+.94*Math.sin(i*Math.PI/11),.742*Math.cos(i*Math.PI/11)]),.035,soot,hull);
  }
  cyl(-2.24,.822,0,.033,.047,1.506,wood,hull);
  box(-1.96,1.536,0,.66,.064,.069,dark,hull);
  cyl(-1.73,1.17,0,.148,.111,.379,glow,hull);
  for(const y of [.954,1.393])cyl(-1.73,y,0,.153,.158,.056,iron,hull);
  cyl(-1.73,1.46,0,.008,.008,.136,iron,hull);
  light(-1.51,.671,15.91,7,0xff9636);
  light(.81,2.56,14.62,16,0xb1becb,7);
  cord([[-1.03,.19,15.44],[-1.34,.04,15.47],[-2.04,-.019,15.53]],.023,wood);
  const oar=box(2.47,-.114,15.31,2.85,.071,.091,wood);oar.rotation.z=-.321;
  box(3.64,-.499,15.31,.606,.059,.18,dark).rotation.z=-.321;
  for(let j=-7;j<=7;j++){
    const x=j*.709,z=18.37-.061*x*x;
    const g=group(x,0,z);g.rotation.y=-x*.115;
    box(0,.09,0,.781,2.4,.502,rock,g);
    box(0,3.31,0,.781,4.14,.458,wood,g);
    for(let i=-2;i<=2;i++)box(i*.136,2.52,-.269,.099,2.04,.074,soot,g);
    for(const y of [1.52,3.52,4.12])box(0,y,-.294,.775,.131,.199,dark,g);
    box(0,4.51,-.292,.816,.28,1.66,rock,g).rotation.x=-.22;
    if(j%4===1){
      box(0,2.43,-.245,.62,1.66,.026,glow,g);
      light(x,2.46,z-.84,5,0xe8894a);
    }
  }
  const water=keep(new T.ShaderMaterial({
    uniforms:{clock:{value:0},waves:{value:slate.normalMap}},
    vertexShader:`varying vec3 wp;
      void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`varying vec3 wp;uniform float clock;uniform sampler2D waves;
      void main(){
        vec2 p=wp.xz;
        vec2 q=texture2D(waves,p/.28+clock*vec2(.12,-.19)).rg-.5;
        q+=1.5*(texture2D(waves,p/1.4-clock*vec2(.078,.052)).rg-.5);
        vec2 cell=floor(p*2.);
        float age=fract(clock*1.54+fract(sin(dot(cell,vec2(13.31,77.7)))*43758.54));
        vec2 r=fract(p*2.)-.5;
        float ring=exp(-abs(length(r)-age*.47)*57.)*(1.-age)*.56;
        q+=r*ring+.056*vec2(sin(18.*p.y+2.*clock+sin(14.*p.x)),cos(19.*p.x+clock));
        vec3 v=normalize(cameraPosition-wp),n=normalize(vec3(q.x,1.,q.y));
        float f=.02+.98*pow(1.-max(dot(n,v),0.),5.);
        float bank=smoothstep(13.,14.59,p.y);
        float u=(p.x-.22)/3.77;
        float hull=smoothstep(.01,.21,abs(p.y-16.04)-.716*(1.-.94*u*u));
        vec3 c=mix(vec3(.081,.041,.016),vec3(.011,.006,.005),bank);
        c+=vec3(.128,.157,.185)*(f+ring*.34);
        float l=p.x+1.51+q.x*3.18+.035*sin(p.y*57.+clock);
        c+=vec3(2.6,.77,.129)*exp(-abs(l)*5.3-abs(p.y-15.61)*.89)*(.26+f*2.);
        c+=vec3(.49,.46,.41)*exp(-8.*distance(p,vec2(3.71,15.31)))*smoothstep(.024,.094,q.y);
        gl_FragColor=vec4(c*(.22+.78*hull),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  mesh(new T.PlaneGeometry(16.19,5.89),water,3,-.531,15.91).rotation.x=-Math.PI/2;
  return (s,t)=>{
    const opening=s.gate?Math.min(1,(s.tick-s.gateAt)/36):0;
    sluice.position.x=-.415-2.14*opening;
    tag.visible=s.gate;
    tag.position.y=1.119-.068*opening;
    tag.material.color.setScalar(1-.61*opening);
    water.uniforms.clock.value=t;
    hull.position.y=-.541+.017*Math.sin(t*2);
  };
}
