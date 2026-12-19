// Slopes travel in different directions. Analytic drips and boot wakes ride on top.
// Candle positions are reflected across the real water line, with no extra scene render.
export function floodedFloor(k,r,root,base){
  const {T}=k,court=r.id==='court',motion={value:0},stride={value:0},step={value:new T.Vector2(0,0)};
  const surface=k.keep(new T.MeshStandardMaterial({color:court?0x314344:0x233336,
    transparent:true,opacity:court?.31:.59,metalness:.12,roughness:court?.26:.216,depthWrite:false}));
  const points=r.lamps.map(o=>new T.Vector4(o.x,o.y,o.z,o.shade==='blue'?-1:1));
  while(points.length<3)points.push(new T.Vector4(0,0,0,0));
  surface.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{waterTime:motion,bootPosition:step,bootSpeed:stride,
      waves:{value:slopes},waterLamps:{value:points.slice(0,3)}});
    shader.vertexShader='varying vec3 waterPosition;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\n waterPosition=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=`
      varying vec3 waterPosition;
      uniform sampler2D waves;
      uniform vec4 waterLamps[3];
      uniform float waterTime,bootSpeed;
      uniform vec2 bootPosition;
      vec2 dropRings(vec2 p,float t){
        float d=length(p),q=d-t;
        float a=smoothstep(.0,.047,t)*(1.-smoothstep(.18,.76,t));
        return p/max(d,.01)*sin(53.*q)*exp(-126.*q*q)*a;
      }
    `+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      vec2 pointOnFloor=waterPosition.xz;
      vec3 sw=texture2D(waves,pointOnFloor*.169+vec2(-.021,.018)*waterTime).rgb;
      vec2 turn=texture2D(waves,pointOnFloor.yx*.274+vec2(.037,.011)*waterTime).rg;
      vec2 slope=(sw.xy-.5)*.094+(turn.yx-.5)*.063;
      vec2 offset=pointOnFloor-bootPosition;
      slope+=bootSpeed*.049*dropRings(offset,fract(waterTime*1.163)*.84+.097);
      vec2 tile=floor(pointOnFloor/2.43);
      float phase=fract(sin(dot(tile,vec2(11.32,84.17)))*6191.8);
      slope+=.036*dropRings(pointOnFloor-2.43*(tile+.41+.137*vec2(phase,1.-phase)),fract(phase+.32*waterTime)*1.48);
      vec3 physicalNormal=normalize(vec3(slope.x,1.,slope.y));
      normal=normalize(mat3(viewMatrix)*physicalNormal);
      vec3 incidentRay=normalize(waterPosition-cameraPosition);
      vec3 mirrorRay=reflect(incidentRay,physicalNormal);
      float grazing=pow(clamp(1.+dot(physicalNormal,incidentRay),0.,1.),3.);
      diffuseColor.rgb*=.69+.77*sw.b;
      diffuseColor.a=clamp(diffuseColor.a+grazing*.38+.121*(sw.b-.5),.1,.94);
    `).replace('#include <opaque_fragment>',`
      vec3 reflection=vec3(.031,.049,.065)*grazing*(.44+.68*sw.b);
      for(int i=0;i<3;i++){
        vec4 source=waterLamps[i];
        vec3 ray=source.xyz-waterPosition;
        float through=max(0.,dot(normalize(ray),mirrorRay));
        vec3 wick=source.w<0.?vec3(.33,.63,.88):vec3(.91,.52,.21);
        reflection+=wick*abs(source.w)*(.92*pow(through,821.)+.079*pow(through,41.))/(1.+dot(ray,ray)*.164);
      }
      outgoingLight+=reflection;
      #include <opaque_fragment>
    `);
  };
  const slopes=k.load('surfaces/cistern');
  const plane=k.mesh(root,new T.PlaneGeometry(r.w-.013,r.d-.013),surface,r.x,base,r.z,false);
  plane.rotation.x=-Math.PI/2;plane.renderOrder=1;
  return (time,pos,walk)=>{
    if(!root.visible)return;
    motion.value=time;step.value.set(pos.x,pos.z);stride.value=walk;
    plane.position.y=base+.0027*Math.sin(time*2.61);
  };
}
