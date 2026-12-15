// Metre-scaled joinery and shared surfaces. Each run owns its GPU resources.
export function workshop(T,scene,merge) {
  const resources=new Set(), keep=o=>(resources.add(o),o);
  function release(resource){resource.dispose();resources.delete(resource);}
  const loader=new T.TextureLoader(), loads=[];
  function texture(name,color=false){
    let t;
    loads.push(new Promise((resolve,reject)=>{
      t=keep(loader.load('assets/map02/'+name+'.webp',resolve,undefined,reject));
    }));
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;
    if(color)t.colorSpace=T.SRGBColorSpace;
    return t;
  }
  const standard=(color,props={})=>keep(new T.MeshStandardMaterial({color,...props}));
  const basic=(color,props={})=>keep(new T.MeshBasicMaterial({color,...props}));
  function surface(name,size,strength){
    const orm=texture(name+'-orm');
    const map=texture(name+'-color',true);
    const m=standard(name==='elm'?0xabbccb:0xffffff,{map,emissiveMap:map,
      emissive:name==='elm'?0x283947:0x14191e,normalMap:texture(name+'-normal'),
      normalScale:new T.Vector2(strength,strength),roughnessMap:orm,aoMap:orm});
    m.userData.size=size;return m;
  }
  function tint(base,color,roughness=1){
    const m=keep(base.clone());m.color.set(color);m.emissive.multiply(m.color);m.roughness=roughness;return m;
  }
  const wood=surface('elm',1.65,.54), lime=surface('lime',2.75,.72), paper=surface('paper',.55,.38),
    slate=surface('slate',1.9,.66), dark=tint(wood,0x828f9a), red=tint(wood,0xd45139),
    iron=tint(slate,0x756456), brass=tint(slate,0xffcd76,.67);
  iron.metalness=.58;brass.metalness=.54;
  const fixed=new T.Group();scene.add(fixed);
  function group(x,y,z,parent=fixed){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  }
  function mesh(geometry,m,x,y,z,parent=fixed){
    const obj=new T.Mesh(keep(geometry),m);parent.add(obj);obj.position.set(x,y,z);
    obj.receiveShadow=true;obj.castShadow=!m.transparent&&!m.isMeshBasicMaterial;return obj;
  }
  // Bevel the edges without rounding the faces. Project grain along the long axis.
  let serial=0;
  function box(x,y,z,w,h,d,m=wood,parent=fixed,r=.004){
    r=Math.min(w*.22,h*.22,d*.22,r);
    const n=r?3:1,geo=new T.BoxGeometry(w,h,d,n,n,n),{position:p,normal,uv}=geo.attributes;
    const v=new T.Vector3(),k=new T.Vector3(),size=m.userData.size||1;
    const offset=(++serial*.618034)%1;
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i);
      const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i));
      const width=nx?d:w,height=ny?d:h;
      const a=uv.getX(i),b=uv.getY(i);
      if(r){
        for(const [axis,len] of [['x',w],['y',h],['z',d]]){
          const sign=Math.sign(v[axis]);
          k[axis]=sign*(len/2-r);
          if(Math.abs(v[axis])<len*.4)v[axis]=k[axis];
        }
        v.sub(k).normalize();normal.setXYZ(i,v.x,v.y,v.z);
        v.multiplyScalar(r).add(k);p.setXYZ(i,v.x,v.y,v.z);
      }
      const u=Math.abs(nx?v.z:v.x)*Math.sign(a-.5)/size+width/(2*size);
      const t=Math.abs(ny?v.z:v.y)*Math.sign(b-.5)/size+height/(2*size);
      // Keep seepage and fractures continuous across adjoining wall sections.
      if(m.map===lime.map)uv.setXY(i,(nx?z+v.z:x+v.x)/size,t);
      else if(height>width)uv.setXY(i,t+offset,u+.37*offset);
      else uv.setXY(i,u+offset,t+.37*offset);
    }
    return mesh(geo,m,x,y,z,parent);
  }
  function cyl(x,y,z,rt,rb,h,m,parent,seg=24){
    return mesh(new T.CylinderGeometry(rt,rb,h,seg),m,x,y,z,parent);
  }
  function cord(points,r,m,parent,segments=20){
    const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
    return mesh(new T.TubeGeometry(curve,segments,r,7),m,0,0,0,parent);
  }
  function canvas(w,h,paint){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h);
    const map=keep(new T.CanvasTexture(c));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
  }
  const shade=basic(0x000000,{map:canvas(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#000e');g.addColorStop(.42,'#0009');g.addColorStop(1,'#0000');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  }),transparent:true,depthWrite:false});
  function contact(x,y,z,w,d,parent){
    const o=mesh(new T.PlaneGeometry(w,d),shade,x,y+.001,z,parent);o.rotation.x=-Math.PI/2;return o;
  }
  function writing(text,w,h,x,y,z,parent,color='#251910',bg=null){
    const map=canvas(256,Math.round(256*h/w),(c,W,H)=>{
      if(bg){c.fillStyle=bg;c.fillRect(0,0,W,H);}
      const vertical=h>w;
      c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
      c.font='bold '+Math.min(vertical?W*.82:W/text.length*.93,vertical?H/text.length*.92:H*.9)+'px KaiTi,serif';
      if(vertical)Array.from(text).forEach((ch,i)=>c.fillText(ch,W/2,H*(i+.5)/text.length));
      else c.fillText(text,W/2,H*.52);
    });
    return mesh(new T.PlaneGeometry(w,h),standard(0xffffff,{map,transparent:!bg,alphaTest:.12}),x,y,z,parent);
  }
  const audit=new URLSearchParams(location.search).has('qa')?[]:null;
  function batch(){
    fixed.updateMatrixWorld(true);
    const groups=new Map();
    fixed.traverse(o=>{
      if(!o.isMesh)return;
      // The offline camera animates the five coins independently.
      if(location.search.includes('render233=1')&&o.parent.name.startsWith('fare'))return;
      if(audit)audit.push(new T.Box3().setFromObject(o,true));
      if(!groups.has(o.material))groups.set(o.material,[]);
      groups.get(o.material).push(o.geometry.applyMatrix4(o.matrixWorld));
    });
    if(location.search.includes('render233=1')){
      for(let i=0;i<5;i++)scene.attach(fixed.getObjectByName('fare'+i));
    }
    scene.remove(fixed);
    for(const [m,list] of groups){
      mesh(merge(list),m,0,0,0,scene);
      for(const geo of list)release(geo);
    }
  }
  function dispose(){
    scene.traverse(o=>o.shadow?.dispose());
    for(const r of resources)r.dispose();
    resources.clear();scene.clear();
  }
  return {T,scene,keep,release,audit,ready:Promise.all(loads),standard,basic,tint,wood,lime,paper,slate,dark,red,iron,brass,
    group,mesh,box,cyl,cord,canvas,contact,writing,batch,dispose};
}
