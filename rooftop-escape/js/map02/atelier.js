// Shared workshop for static room batches. Positions and UV scale are in metres.

import {clamp} from './plan.js';
const tau=Math.PI*2,cos=Math.cos,sin=Math.sin;
const swatches={
  skin:[null,0xaa6746,.73,0,1],nail:[null,0xb58669,.5,0,1],
  ochre:['ochre',0xc4bca9,1,0,4.61],rafter:['elm',0x65504a,1,0,2.94],
  plaster:['plaster',0xd4c5b5,1,0,3.54],elm:['elm',0xb4ada7,.97,0,2.44],
  black:['elm',0x745749,.88,0,2.42],reed:['elm',0xffe6ba,1,0,1.04],plank:['plank',0xa4b2b5,1,0,2.33],
  ballast:['ballast',0xb6b1a1,.928,0,3.24],rock:['flag',0xa4afb0,.93,0,1.82],flag:['flag',0xd0c9ba,.97,0,2.01],wet:['flag',0x748b91,.46,0,1.15],
  patina:['brass',0x948568,.96,.64,.65],gilt:['brass',0xffcf83,.86,.57,.68],
  crimson:['cinnabar',0xb48879,.9,.06,1.08],indigo:['indigo',0x96a5c7,.93,0,1.35],
  damask:['cinnabar',0xb49786,1,.021,.89],shroud:['indigo',0xacb1c3,1,.013,1.07],
  silk:['cinnabar',0xbb7670,1,.08,1.04],ink:['mulberry',0x423224,1,0,.82],
  joss:['mulberry',0xffe19e,1,0,.59],cord:['mulberry',0x9b7e61,.97,0,.53],
  rice:['mulberry',0xd2ccb1,1,0,.64],shade:['mulberry',0xd9ad73,1,0,.69,0xff8c32,.79],
  flame:[null,0xffeac1,.25,0,1,0xffc571,3.15],wick:[null,0xffeaa3,.3,0,1,0xffae44,4.4],
  redglow:['cinnabar',0xff5d36,.77,0,1,0xe63219,1.01],glass:['mulberry',0x8294a5,.7,0,1.41,0x879aac,.41],
  glaze:[null,0x43605b,.25,.11,1],china:[null,0xbfb898,.32,.06,1],pitch:[null,0x1b1716,.5,.04,1],
  pewter:['flag',0xad9881,.71,.43,.73],ash:['flag',0x524a45,.97,0,.69]
};
export function atelier(T,scene,renderer,quick=false){
  const owned=new Set(),loads=new Map(),surfaces=new Map(),mats=new Map(),prefabs=new Map();
  const pending=new Set(),errors=[],tex=new T.TextureLoader(),glb=import('../vendor/addons/loaders/GLTFLoader.js').then(({GLTFLoader})=>new GLTFLoader());
  let dead=false,serial=109;
  const projections=new Map();
  const zone=name=>{serial=109;for(const char of name)serial=(serial*37+char.charCodeAt(0))%2147483647;};
  const rand=()=> (serial=serial*16807%2147483647)/2147483647;
  function keep(o){if(dead)o.dispose?.();else owned.add(o);return o;}
  function schedule(p){
    pending.add(p);
    p.catch(err=>{if(!dead){errors.push(err);console.error('Shen Ferry',err);}}).finally(()=>pending.delete(p));
    return p;
  }
  async function ready(){
    while(pending.size)await Promise.all([...pending]);
    if(errors.length)throw errors[0];
  }
  function load(name,srgb=false,repeat=true){
    if(loads.has(name))return loads.get(name);
    let map;
    const small=quick&&/^surfaces\/[a-z-]+$/.test(name);
    const asset=small?name.replace('surfaces/','surfaces/first/'):name;
    const path='assets/map02/'+asset+'.webp';
    const pack=typeof window!=='undefined'&&window.ferryOffice;
    if(pack&&(small||asset.startsWith('archive/mini/'))){
      map=keep(new T.Texture());
      schedule(pack.then(async contents=>{
        if(dead)return;
        const image=new T.ImageLoader();
        const encoded=contents?.[asset];
        const pixels=encoded
          ?await image.loadAsync('data:image/webp;base64,'+encoded).catch(()=>image.loadAsync(path))
          :await image.loadAsync(path);
        if(!dead){map.image=pixels;map.needsUpdate=true;}
      }));
    }else{
      schedule(new Promise((res,rej)=>{
        map=keep(tex.load(path,res,undefined,()=>rej(Error(name))));
      }));
    }
    if(small)finer.push({map,name});
    if(srgb)map.colorSpace=T.SRGBColorSpace;
    if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping;
    map.anisotropy=4;loads.set(name,map);return map;
  }
  const finer=[];
  async function refine(){
    quick=false;
    const loader=new T.ImageLoader();
    const priority=n=>n.endsWith('color')?0:n.endsWith('normal')?1:2;
    finer.sort((a,b)=>priority(a.name)-priority(b.name));
    for(const {map,name} of finer){
      if(dead)break;
      const pixels=await loader.loadAsync('assets/map02/'+name+'.webp');
      if(dead)break;
      map.image=pixels;map.needsUpdate=true;
      await new Promise(resolve=>setTimeout(resolve,87));
    }
    finer.length=0;
  }
  function surface(name){
    if(surfaces.has(name))return surfaces.get(name);
    const path='surfaces/'+name+'-';
    const map=load(path+'color',true),normalMap=load(path+'normal'),roughnessMap=load(path+'orm');
    const result={map,normalMap,roughnessMap,aoMap:roughnessMap,aoMapIntensity:.82,normalScale:new T.Vector2(.69,.69)};
    surfaces.set(name,result);return result;
  }
  function mat(name,tinted=true){
    const key=name+(tinted?'+':'');
    if(mats.has(key))return mats.get(key);
    const [src,color,roughness,metalness,size,emissive=0,emissiveIntensity=1]=swatches[name]||swatches.elm;
    const props=src?surface(src):{};
    const m=keep(new T.MeshStandardMaterial({...props,color,metalness,roughness,emissive,emissiveIntensity,
      vertexColors:tinted,side:T.DoubleSide}));
    m.name=name;m.userData.size=size;
    if(emissive&&props.map)m.emissiveMap=props.map;
    if(name==='rafter'){m.roughnessMap=null;m.roughness=.956;}
    if(name==='damask'||name==='shroud'){
      // Preserve the brocade relief, but exclude the wet lacquer specular map.
      m.roughnessMap=null;m.roughness=.795;
    }
    mats.set(key,m);
    return m;
  }
  function basic(name,props){
    if(!mats.has(name)){
      const m=keep(new T.MeshBasicMaterial(props));
      m.name=name;mats.set(name,m);
    }
    return mats.get(name);
  }
  function group(parent=scene,x=0,y=0,z=0,a=0){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);g.rotation.y=a;return g;
  }
  function mesh(parent,geo,material,x=0,y=0,z=0,shadow=true){
    const obj=new T.Mesh(keep(geo),material);
    obj.castShadow=shadow&&!(material.transparent||material.isMeshBasicMaterial||material.emissive?.getHex());
    obj.receiveShadow=!material.isMeshBasicMaterial;
    obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  function prefab(name){
    if(!prefabs.has(name)){
      const promise=glb.then(loader=>loader.loadAsync('assets/map02/props/'+name+'.glb')).then(({scene:g})=>{
        g.traverse(obj=>{
          if(!obj.isMesh)return;
          keep(obj.geometry);
          const id=obj.material.name.split('.')[0];
          obj.material.dispose();
          obj.material=mat(id,!!obj.geometry.getAttribute('color'));obj.castShadow=!['shade','wick'].includes(id);obj.receiveShadow=true;
        });
        return g;
      });
      prefabs.set(name,schedule(promise));
    }
    return prefabs.get(name);
  }
  function model(name,parent,x=0,y=0,z=0,a=0,scale=1,view=false){
    const root=group(parent,x,y,z,a);root.name=name;root.scale.setScalar(scale);
    schedule(prefab(name).then(g=>{
      if(dead)return;
      const clone=g.clone();
      if(view)clone.traverse(o=>{
        if(o.isMesh){o.castShadow=o.receiveShadow=false;
          o.renderOrder=40;
          // The viewmodel owns the nearest slice of depth, preserving self-occlusion at a wall.
          const id='fp:'+o.material.name;
          if(!mats.has(id)){
            const m=keep(o.material.clone());
            m.onBeforeCompile=shader=>{
              shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
                '#include <project_vertex>\n gl_Position.z=gl_Position.z*.024 - gl_Position.w*.967;');
            };
            m.customProgramCacheKey=()=> 'ferry-hand-1';
            m.roughness=Math.max(m.roughness,.81);
            if(['skin','nail','indigo'].includes(m.name)){
              m.color.multiplyScalar(m.name==='skin'?.205:.39);m.roughnessMap=null;m.roughness=.95;
            }else if(m.name==='gilt'||m.name==='patina'){m.color.multiplyScalar(.61);}
            if(m.name==='shade')m.color.multiplyScalar(.37);
            if(m.name==='shade')m.emissiveIntensity=.41;
            mats.set(id,m);
          }
          o.material=mats.get(id);}
      });
      root.add(clone);
    }));
    return root;
  }
  function canvas(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
    const t=keep(new T.CanvasTexture(c));t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
  }
  function label(parent,text,w,h,x,y,z,a=0,color='#d5ac67',back='',flat=false){
    const name='ink:'+text+color+back;
    if(!mats.has(name)){
      const vertical=h>w,W=Math.round(484*Math.min(w/h,1)),H=Math.round(484*Math.min(h/w,1));
      const map=canvas(Math.max(W,112),Math.max(H,112),(c,u,v)=>{
        if(back){c.fillStyle=back;c.fillRect(0,0,u,v);}
        c.textAlign='center';c.textBaseline='middle';
        const letters=Array.from(text),l=letters.length;
        const size=vertical?Math.min(u*.94,v*.93/l):Math.min(v*.94,u*.94/l);
        c.font='600 '+size+'px KaiTi,STKaiti,SimSun,serif';
        for(const [i,ch] of letters.entries()){
          c.save();c.translate(vertical?u*.5:u*(i+.5)/l,vertical?v*(i+.54)/l:v*.54);
          c.rotate(sin(i*3.2+ch.codePointAt(0))*.035);
          c.fillStyle='#190e08';c.fillText(ch,2,2);c.fillStyle=color;c.fillText(ch,0,0);c.restore();
        }
        c.globalCompositeOperation='destination-out';
        for(let j=0;j<920;j++){
          c.fillStyle='rgba(0,0,0,'+rand()*.72+')';
          c.fillRect(rand()*u,rand()*v,rand()*3,rand()*1.74);
        }
      });
      mats.set(name,keep(new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,
        alphaTest:.1,emissiveMap:map,emissive:0x61402a,roughness:.78})));
    }
    const sign=mesh(parent,new T.PlaneGeometry(w,h),mats.get(name),x,y,z,false);
    sign.rotation.set(flat?-Math.PI/2:0,a,0,'YXZ');return sign;
  }
  function contact(parent,x,y,z,w,d,style='shade'){
    const id='contact'+style;
    if(!mats.has(id)){
      const map=style==='shade'?canvas(128,128,c=>{
        const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#040100ea');
        g.addColorStop(.53,'#07030092');g.addColorStop(1,'#02010100');
        c.fillStyle=g;c.fillRect(0,0,128,128);
      }):load('surfaces/'+style,true,false);
      if(style==='pool'){
        mats.set(id,keep(new T.MeshStandardMaterial({map,roughness:.12,metalness:.39,depthWrite:false,transparent:true,opacity:.29})));
      }else basic(id,{map,transparent:true,opacity:style==='shade'?.84:.62,depthWrite:false});
    }
    const plane=mesh(parent,new T.PlaneGeometry(w,d),mats.get(id),x,y+.006,z,false);
    plane.rotation.x=-Math.PI/2;plane.renderOrder=style==='shade'?2:1;return plane;
  }
  // A local frame provides cheap building blocks without allocating a mesh per beam or tile.
  function batch(parent,shade=1){
    const groups=new Map();
    const state={x:0,y:0,z:0,a:0,sa:0,ca:1};
    const rot=new T.Euler(),v=new T.Vector3(),norm=new T.Vector3(),rot3=new T.Matrix3(),mx=new T.Matrix4();
    function frame(x=0,y=0,z=0,a=0){Object.assign(state,{x,y,z,a,sa:sin(a),ca:cos(a)});}
    function bucket(name){
      if(!groups.has(name))groups.set(name,{pos:[],uv:[],n:[],colors:[],idx:[],size:swatches[name]?.[4]||1});
      return groups.get(name);
    }
    function vertex(b,x,y,z,nx,ny,nz,u,t,value){
      const {x:px,y:py,z:pz,ca,sa}=state;
      b.pos.push(px+ca*x+sa*z,py+y,pz+ca*z-sa*x);
      b.n.push(ca*nx+sa*nz,ny,ca*nz-sa*nx);b.uv.push(u,t);
      const intensity=clamp(value*shade,.06,1.5);
      b.colors.push(intensity,intensity,intensity);
    }
    const faces=[[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]];
    function box(name,x,y,z,w,h,d,rx=0,ry=0,rz=0,light=1){
      const b=bucket(name),tilted=rx||ry||rz,offset=rand()*2.77;
      if(tilted)rot3.setFromMatrix4(mx.makeRotationFromEuler(rot.set(rx,ry,rz,'YXZ')));
      for(let j=0;j<6;j++){
        const end=b.pos.length/3,s=j%2?1:-1;
        norm.set(j>=4?s:0,j===2||j===3?s:0,j<=1?s:0);
        if(tilted)norm.applyMatrix3(rot3);
        const a=j<4?w:d,c=j<2||j>3?h:d;
        for(const i of faces[j]){
          v.set((i&1?w:-w)*.5,(i&2?h:-h)*.5,(i&4?d:-d)*.5);
          const u=(j<4?v.x:v.z)/b.size,t=(j===2||j===3?v.z:v.y)/b.size;
          if(tilted)v.applyMatrix3(rot3);
          const edge=light*(i&2?1:.86);
          vertex(b,x+v.x,y+v.y,z+v.z,norm.x,norm.y,norm.z,(a>=c?u:t)+offset,(a>=c?t:u)+offset*.4,edge);
        }
        b.idx.push(end,end+1,end+2,end,end+2,end+3);
      }
    }
    function cloth(name,nu,nv,fn,repeatU=1,repeatV=1,light=1,u0=0,v0=0){
      const b=bucket(name),start=b.pos.length/3;
      for(let i=0;i<=nv;i++)for(let j=0;j<=nu;j++){
        const u=j/nu,t=i/nv,[x,y,z]=fn(u,t);
        vertex(b,x,y,z,0,0,0,u0+u*repeatU,v0+t*repeatV,light);
        if(i&&j){
          const n=start+i*(nu+1)+j;
          b.idx.push(n-nu-2,n-nu-1,n,n-nu-2,n,n-1);
        }
      }
      b.smooth=true;
    }
    function lathe(name,x,y,z,profile,n=14,depth=1){
      cloth(name,n,profile.length-1,(u,t)=>{
        const [h,r]=profile[Math.round(t*(profile.length-1))];
        return [x+cos(-u*tau)*r,y+h,z+sin(-u*tau)*r*depth];
      },1,1);
    }
    const column=(name,x,y,z,r,h,n=10,r2=r)=>lathe(name,x,y,z,[[0,0],[0,r],[h,r2],[h,0]],n);
    function beam(name,a,b,w,h=w){
      const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z;
      box(name,x+.5*dx,y+.5*dy,z+.5*dz,w,h,Math.hypot(dx,dy,dz),
        -Math.atan2(dy,Math.hypot(dx,dz)),Math.atan2(dx,dz));
    }
    function end(){
      for(const [name,b] of groups){
        const geo=new T.BufferGeometry(),put=(key,array,n)=>geo.setAttribute(key,new T.Float32BufferAttribute(array,n));
        put('position',b.pos,3);put('uv',b.uv,2);put('color',b.colors,3);geo.setIndex(b.idx);
        if(b.smooth)geo.computeVertexNormals();else put('normal',b.n,3);
        geo.computeBoundingSphere();
        mesh(parent,geo,mat(name));
      }
      groups.clear();return parent;
    }
    return {frame,box,beam,cloth,lathe,column,end};
  }
  function dispose(){
    dead=true;
    for(const obj of owned)obj.dispose?.();
    owned.clear();pending.clear();mats.clear();loads.clear();prefabs.clear();
    scene.clear();
  }
  return {T,scene,zone,projections,keep,group,mesh,mat,basic,model,load,schedule,ready,refine,canvas,label,contact,batch,rand,dispose,
    get dead(){return dead},get bytesPending(){return pending.size}};
}

