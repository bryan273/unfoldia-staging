import {lit,group,ball,line,batch,sin,cos,TAU} from './form.js'
// Red plum. A is cloned before the costume is bound. All coordinates for
// ornamentation are millimetres relative to the head joint on this rig.
export function plumCostume(m){
 const hairpin=group(m.head),gold=lit(0xe7ae59,{specular:0xffde94,shininess:41}),heart=lit(0xffda9b)
 const petals=[lit(0xa41934,{specular:0xff7482}),lit(0xef5862),lit(0xf6c3af)]
 const jade=lit(0x4d9a8d,{specular:0xe9fff2,shininess:60})
 function flower(x,y,z,r,turn,kind){
  for(let j=0;j<5;j++){
   const a=TAU*j/5+turn
   let o=ball(hairpin,petals[kind],x+r*.57*cos(a),y+r*.57*sin(a),z,.54*r,.38*r,.24*r)
   o.rotation.z=a;o.rotation.y=.3*sin(a)
   ball(hairpin,heart,x+r*.24*cos(a),y+r*.24*sin(a),z+r*.27,.054*r)
  }
  ball(hairpin,gold,x,y,z+r*.28,.20*r)
 }
 line(hairpin,gold,[[-48,173,-26],[38,184,-27],[95,199,-22],[124,213,-16]],1.75)
 line(hairpin,gold,[[22,167,1],[68,184,17],[98,182,11],[118,181,7]],1.42)
 for(let [x,y,z,angle] of [[46,193,-7,1.57],[91,206,-11,.88],[102,190,-9,.34],[29,175,16,.28]]){
  let o=ball(hairpin,gold,x,y,z,16,4.6,2.95);o.rotation.z=angle
 }
 flower(62,184,14,22,.29,0);flower(88,176,17,14,.85,1);flower(84,200,2,9,.51,2)
 flower(123,213,-14,6,.4,1)
 for(const [x,y,z,length] of [[111,181,8,64],[119,181,7,45]]){
  line(hairpin,gold,[[x,y,z],[x+2,y-length*.6,z-2],[x+3,y-length,z]],.75)
  ball(hairpin,heart,x+1,y-11,z,2.7)
  ball(hairpin,gold,x+3,y-length,z,3.35)
  ball(hairpin,jade,x+3,y-length-8,z,4,8,4)
 }
 batch(hairpin)
 const material=m.sk.material,original=material.onBeforeCompile
 material.customProgramCacheKey=()=>'plum-c5'
 material.onBeforeCompile=s=>{
  original(s)
  s.fragmentShader=s.fragmentShader.replace('diffuseColor.rgb=c;',`
   // Brocade lives in bind coordinates, so the weave bends with the skirt.
   float plum=smoothstep(.012,.048,tex.r)*smoothstep(1.48,2.6,tex.r/(.004+tex.g))*(1.-smoothstep(.28,.45,tex.r))*(1.-smoothstep(1.32,1.38,op.y));
   float along=atan(op.x,op.z+.038);
   float border=op.y-.403+.043*cos(3.*along)+.029*sin(9.*along);
   float stroke=1.-smoothstep(.001,.004,min(abs(border),abs(border-.013)));
   float stem=.5+.5*sin(41.*border+7.*along);
   vec2 cell=vec2(fract(along*2.228+.5)-.5,(border-.066)*6.);
   float blossom=length(cell)-(.132+.039*cos(5.*atan(cell.y,cell.x+.0001)+along));
   float sprig=1.-smoothstep(.005,.025,abs(blossom));
   float hem=(stroke+.73*sprig)*smoothstep(.07,.13,length(op.xz));
   float light=clamp(y*5.+.27,.25,1.);
   vec3 lacquer=tex*vec3(1.57,.79,.83)+vec3(.023,.001,.0008);
   lacquer*=mix(vec3(.61,.58,.83),vec3(1.),smoothstep(.24,.93,op.y));
   lacquer+=.006*vec3(.68,.35,.18)*stem;
   c=mix(c,mix(lacquer,vec3(.79,.433,.14)*light,clamp(hem,0.,1.)),plum);
   // Blend out the dark marks in the rear lining.
   float rear=(1.-smoothstep(-.097,-.046,op.z))*smoothstep(.415,.50,op.y)*(1.-smoothstep(.66,.81,op.y))*smoothstep(.017,.069,abs(op.x));
   float leak=1.-smoothstep(1.56,2.52,tex.r/(.003+tex.b));
   float fold=.94+.15*sin(62.*op.x+op.y*8.)+.1*sin(112.*op.x-3.*op.y);
   float patchwork=1.-smoothstep(.036,.086,min(length(op.xy-vec2(.235,.566)),length(op.xy-vec2(-.128,.514))));
   float repair=rear*max(leak,patchwork);
   c=mix(c,vec3(.103,.006,.014)*fold,repair);
   float veil=smoothstep(.808,1.02,op.y)*(1.-smoothstep(1.44,1.55,op.y))*(1.-smoothstep(-.12,-.054,op.z))*(1.-smoothstep(1.14,1.74,tex.r/(.003+tex.b)));
   c*=mix(vec3(1.),vec3(.62,.53,.59),veil);
   vec3 cr=op-temple;
   float faceMask=(1.-smoothstep(.063,.093,abs(cr.x)))*smoothstep(.04,.078,cr.z)*(1.-smoothstep(.09,.146,cr.y));
   c*=1.+vec3(.15,.112,.102)*faceMask;
   c+=vec3(.046,.011,.012)*exp(-dot((abs(cr.xy-vec2(0.,.011))-vec2(.049,0.))*vec2(55.,85.),(abs(cr.xy-vec2(0.,.011))-vec2(.049,0.))*vec2(55.,85.)))*faceMask;
   diffuseColor.rgb=c;
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight=mix(outgoingLight,vec3(.111,.006,.013)*fold*clamp(length(outgoingLight)*2.2+.55,.56,1.13),repair*.91);
   #include <opaque_fragment>
  `)
 }
}
