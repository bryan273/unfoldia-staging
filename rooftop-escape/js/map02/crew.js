// Presentation only. Allies never add a solid to the house.
export function crew(k,merge){
  const {T,mesh,group,cyl,scene,tint,wood,paper,standard,cord,canvas}=k;
  const slots=new Map(),free=[];
  // Alternate the over/under reeds around the crown and the shoulder mantle.
  const weave=canvas(512,256,c=>{
    c.fillStyle='#604024';c.fillRect(0,0,512,256);
    for(let j=0;j<32;j++)for(let i=0;i<128;i++){
      const upright=(i+j)%2,light=49+9*Math.sin(i*19+j*7)+upright*11;
      c.fillStyle='hsl(35 47% '+light+'%)';
      c.fillRect(i*4+upright,j*8+1-upright,4-upright,7+upright);
    }
  });
  function build(){
    const root=group(0,0,0,scene);
    const cloth=tint(paper,0x435268),black=tint(wood,0x2f2730),trim=tint(paper,0x934433);
    cloth.emissive.set(0x2e3743);black.emissive.set(0x302632);trim.emissive.set(0x582719);
    const straw=standard(0xd3b78b,{map:weave,roughness:1,emissiveMap:weave,emissive:0x6b5a46});
    const reed=tint(straw,0xb49872);
    const light=standard(0xffda86,{emissive:0xff962e,emissiveMap:paper.map});
    const materials=[cloth,reed,black,light,straw,trim];
    // Elliptical cross sections, with uneven folds that widen towards the hem.
    function drape(parent,x,z,rows,mat,depth=1,fold=0,n=32){
      const geo=new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),n);
      const pos=geo.attributes.position;
      for(let i=0;i<pos.count;i++){
        const j=i%rows.length,a=Math.floor(i/rows.length)*2*Math.PI/n;
        const ripple=Math.cos(11*a+j*.19)+.45*Math.sin(7*a);
        const scale=1+fold*ripple*(1-.7*j/rows.length);
        pos.setXYZ(i,pos.getX(i)*scale,pos.getY(i)+(j<2?fold*.22*ripple:0),
          pos.getZ(i)*scale*depth+(rows[j][2]||0));
      }
      geo.computeVertexNormals();
      return mesh(geo,mat,x,0,z,parent);
    }
    drape(root,0,0,[[.67,0],[.67,.246],[.75,.235],[.96,.184],[1.01,.2],[1.06,.195],
      [1.29,.228],[1.37,.208],[1.42,.108],[1.43,0]],cloth,.72,.043);
    drape(root,0,0,[[.944,.207],[.976,.2],[1.008,.211]],black,.75,.024);
    drape(root,0,0,[[.96,.211],[.976,.209]],trim,.76);
    drape(root,0,0,[[1.36,.085],[1.48,.095],[1.5,.112,-.01],[1.61,.121],[1.7,.09],[1.72,0]],black,1.06);
    drape(root,0,0,[[1.115,.239],[1.12,.403],[1.25,.38],[1.36,.291],[1.434,.119]],reed,.64,.055,48);
    drape(root,0,0,[[1.234,.305],[1.24,.409],[1.36,.312],[1.45,.131],[1.451,.089]],straw,.65,.054,48);
    const hat=group(0,1.63,0,root);hat.rotation.x=-.109;
    drape(hat,0,0,[[-.025,0],[-.026,.355],[-.012,.356],[.024,.295],[.086,.185],[.153,.047],[.157,0]],straw,1,.009,64);
    for(const [y,r] of [[-.02,.358],[.035,.279],[.092,.176],[.15,.057]]){
      drape(hat,0,0,[[y-.006,r+.006],[y+.006,r-.009]],black,1,.009,64);
    }
    const legs=[];
    for(const side of [-1,1]){
      const leg=group(.104*side,.79,0,root);legs.push(leg);
      drape(leg,0,0,[[-.719,.054],[-.54,.07],[-.51,.084],[-.48,.078],[-.464,.094],
        [-.363,.087,-.02],[-.304,.098],[-.12,.107],[0,.098]],cloth,.97,.045);
      for(let i=0;i<4;i++)cyl(0,-.68+i*.04,0,.067+i*.002,.064+i*.002,.014,reed,leg,12);
      drape(leg,0,-.038,[[-.79,0],[-.79,.069],[-.75,.074],[-.731,.066],[-.694,.057,.035],[-.69,0]],black,1.81);
      const x=.276*side,bend=side>0?-.168:-.062;
      drape(root,x,0,[[.864,.055,bend],[.89,.093,bend],[1.01,.084,bend*.54],
        [1.052,.1,-.027],[1.09,.086],[1.25,.083],[1.32,.049]],cloth,1,.048);
      cyl(x,.897,bend,.094,.093,.033,black,root);
      drape(root,x,bend,[[.79,0],[.804,.042],[.846,.045],[.891,.039]],black,1.21);
    }
    const lamp=group(.276,.824,-.168,root);
    cord([[-.068,-.124,0],[-.057,-.027,0],[0,0,0],[.057,-.027,0],[.068,-.124,0]],.006,black,lamp,12);
    drape(lamp,0,0,[[-.326,.065],[-.291,.091],[-.219,.102],[-.151,.091],[-.116,.065]],light,1,0,12);
    for(const [y,r,h] of [[-.324,.078,.025],[-.262,.1,.006],[-.181,.1,.006],[-.119,.078,.026]]){
      cyl(0,y,0,r,r,h,black,lamp,12);
    }
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      cord([[-.32,.07],[-.22,.104],[-.12,.07]].map(([y,r])=>[r*Math.sin(a),y,r*Math.cos(a)]),.004,black,lamp,6);
    }
    cyl(0,-.379,0,.009,.023,.102,trim,lamp,10);
    // Batch only rigid parts. Each moving pivot keeps its local coordinates.
    root.updateMatrixWorld(true);
    for(const pivot of [lamp,...legs,root]){
      const inverse=pivot.matrixWorld.clone().invert();
      const parts=[];
      pivot.traverse(o=>{if(o.isMesh&&(pivot!==root||o.parent===hat||o.parent===root))parts.push(o)});
      for(const mat of materials){
        const same=parts.filter(o=>o.material===mat);
        if(same.length<2)continue;
        const geos=same.map(o=>{
          o.removeFromParent();
          return o.geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
        });
        mesh(merge(geos),mat,0,0,0,pivot);
        for(const geo of geos)k.release(geo);
      }
    }
    for(const a of materials)a.transparent=true;
    return {root,legs,lamp,materials};
  }
  function update(s,me,camera,dt){
    for(const [id,o] of slots)if(!s.poses[id]){
      o.root.visible=false;free.push(o);slots.delete(id);
    }
    for(const [id,p] of Object.entries(s.poses)){
      if(id===me)continue;
      if(!slots.has(id)){
        const o=free.pop()||build();slots.set(id,o);o.root.position.set(p.x,0,p.z);
      }
      const {root,materials,legs,lamp}=slots.get(id),v=root.position;
      const delta=Math.hypot(p.x-v.x,p.z-v.z),f=delta>1?1:1-Math.exp(-dt*22);
      v.x+=(p.x-v.x)*f;v.z+=(p.z-v.z)*f;
      root.rotation.y=p.yaw;root.scale.y=s.down[id]?.32:1;
      const alpha=T.MathUtils.smoothstep(Math.hypot(camera.position.x-v.x,camera.position.z-v.z),.19,.75);
      root.visible=alpha>0&&!Object.values(s.coverOwners).includes(id)&&!s.boardedIDs.includes(id)&&p.ready!==false;
      for(const a of materials){a.opacity=alpha;a.depthWrite=alpha===1;}
      const stride=delta>.015?.36*Math.sin(s.tick*.31):0;
      legs[0].rotation.x=stride;legs[1].rotation.x=-stride;
      lamp.rotation.x=.075*Math.sin(s.tick*.102)-stride*.67;
      lamp.rotation.z=.14+.055*Math.sin(s.tick*.124);
      // Match the two steps down to the jetty.
      v.y=Math.abs(v.x)<5?-T.MathUtils.clamp((v.z-13.18)*.36,0,.25):0;
    }
  }
  return {update,slots};
}
