// Patches of wet limewash, storm light through the wood lattice, and traces left by a single shoe.
import {grade} from './plan.js';
import {blocked} from './navigation.js';

const {sin,cos,PI:pi}=Math;
const cooling=new Set(['loft','dyes','baggage','drying','workshop','porch']);
const turns={n:0,s:pi,l:pi/2,r:-pi/2};
export function bayLight(k,r,root,x,z,side,w,wet,ordinal){
  const {T}=k,angle=turns[side],sx=sin(angle),sz=cos(angle);
  const patch=k.group(root,x,r.h,z,angle);
  const depth=Math.min((side==='r'||side==='l'?r.w:r.d)-.53,4.65);
  if(!wet&&depth>1.11){
    const alpha=cooling.has(r.id)?.126:.074;
    const mat=k.basic('lattice'+alpha,{transparent:true,opacity:alpha,map:k.load('surfaces/tracery',true,false),
      blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
    const light=k.mesh(patch,new T.PlaneGeometry(w*1.15,depth),mat,0,.013,.188+depth*.5,false);
    light.rotation.x=-pi/2;light.renderOrder=2;
    if(!k.projections.has(mat))k.projections.set(mat,alpha);
    const window={x:x+sx*.93,y:r.h+2.06,z:z+sz*.93};
    const centre=o=>Math.hypot(o.x-r.x,o.z-r.z);
    if(!root.userData.window||centre(window)<centre(root.userData.window))root.userData.window=window;
  }
  if(ordinal%2===0||wet){
    const mat=k.basic('leak',{map:k.load('surfaces/runoff',true,false),opacity:.55,transparent:true,depthWrite:false});
    const stain=k.mesh(patch,new T.PlaneGeometry(w,.77),mat,0,.664,.114,false);
    stain.renderOrder=1;
  }
}
const trails={
 office:[[-10.11,12.83,-10.19,11.8],[-13.76,9.7,-15.84,9.23]],
 loft:[[-21.35,8.94,-23.65,8.49]],
 baggage:[[-13.21,5.9,-12.94,2.45],[-13.35,1.7,-15.96,1.73]],
 workshop:[[-16.46,1.71,-18.11,1.66],[-23.24,1.21,-23.17,-4.8]],
 drying:[[-23.2,-5.18,-23.24,-8.67],[-19.29,-9.21,-16.16,-9.15]],
 dyes:[[-15.97,-9.14,-12.11,-9.04]],
 kitchen:[[5.22,-4.55,9.97,-4.39]],
 porch:[[-6.63,-4.61,-6.52,-7.88]],
 hall:[[-6.31,-8.23,-5.98,-11.68],[-5.89,-11.64,-1.7,-12]],
 suite:[[17.7,-13.21,17.02,-8.38]],shrine:[[25.89,-11.31,24.39,-8.37]],
 alley:[[16.88,1.26,16.22,5.91]],sluice:[[9.1,7.86,6.96,5.14]],
 waiting:[[-6.9,16.27,-6.76,20.97],[-7.41,21.3,-12.71,21.26]],
 bindery:[[-26.26,-.19,-29.49,-.17],[-27.16,-7.34,-30.45,-8.51]],
 annex:[[-6.04,-18.15,-6.69,-23.09],[-6.52,-24.33,.286,-25.14]],
 rigging:[[8.983,11.28,8.752,16.08],[13.17,16.81,19.15,16.24]],
 quay:[[.46,8.45,.88,13.37]]
};
export function traces(k,r,root,moving){
  if(!trails[r.id])return;
  const {T}=k;
  const mat=k.basic('shoe',{map:k.load('surfaces/footfall',true,false),transparent:true,opacity:.78,depthWrite:false});
  const group=k.group(root);
  for(const [x,z,tx,tz] of trails[r.id]){
    const angle=Math.atan2(tx-x,tz-z),d=Math.hypot(tx-x,tz-z);
    for(let i=0;i<d/.517;i++){
      const f=i*.517,s=i%2?1:-1,u=s*(.088+.014*sin(i*144));
      const px=x+f*sin(angle)+u*cos(angle),pz=z+f*cos(angle)-u*sin(angle);
      if(blocked(px,pz,{},.11))continue;
      const geo=new T.PlaneGeometry(.285,.346);
      const foot=k.mesh(group,geo,mat,px,grade(px,pz)+.012,pz,false);
      foot.rotation.set(-pi/2,angle+pi+.113*s,0,'YXZ');
      foot.scale.x=s;foot.renderOrder=4;
    }
  }
  if(r.id==='office')moving.omens.push({o:group,show:s=>!!s.flags.tag});
}
export function squall(time){
  const period=26.736,cycle=Math.floor(time/period);
  const t=time%period-7.69-3.84*sin(cycle*13.401);
  if(t<0||t>1.34)return 0;
  const burst=(a,w)=>Math.exp(-(((t-a)/w)**2));
  return .45*burst(.099,.072)+burst(.44,.138)+.23*burst(.81,.341);
}
