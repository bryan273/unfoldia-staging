/* Both compositions share one render loop and release their GPU resources on navigation. */
class RemasterStage {
  constructor(host, doors, enter, mode) {
    this.host = host;
    this.enter = enter;
    this.selected = doors ? 1 : -1;
    this.pan = 0;
    this.doors = doors;
    this.leaves = [];
    this.geos = new Map();
    this.mats = new Map();
    const debug = window.__wiRemaster3DDebug = {frames:0, fallback:false, disposed:false};
    try {
      this.renderer = new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
    } catch { debug.fallback = true; return; }
    const r = this.renderer;
    r.setPixelRatio(Math.min(devicePixelRatio,2));
    r.toneMapping = THREE.ACESFilmicToneMapping;
    if('outputEncoding' in r)r.outputEncoding=THREE.sRGBEncoding;
    r.toneMappingExposure=.86;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    host.prepend(r.domElement);
    this.temporal=!!mode;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xffe8d4,.036);
    this.camera = new THREE.PerspectiveCamera(35,1,.08,80);
    this.scene.add(new THREE.HemisphereLight(0xfff7ed,0xe9b695,1.55));
    const sun = new THREE.DirectionalLight(0xffe2b8,1.7);
    sun.position.set(-4,8,5);
    sun.castShadow = true;
    sun.shadow.camera.left = -8;
    sun.shadow.camera.right = 8;
    sun.shadow.mapSize.set(1024,1024);
    this.scene.add(sun,sun.target);
    const rim=new THREE.DirectionalLight(0xb2ddff,1.35);
    rim.position.set(4,4,-6);this.scene.add(rim);
    for(let i=0;i<13;i++){
      const bank=this.mesh(this.scene,'Sphere',[1,24,12],'#fff0dc',(i%7-3)*3.6,.48+Math.sin(i)*.39,-8-i%4*1.7,{transparent:true,opacity:.55,depthWrite:false});
      bank.scale.set(3.2,.55,1.8);
    }
    this.sun = sun;
    this.ground=this.mesh(this.scene,'Box',[70,.12,70],'#f1dece',0,-.09,0);
    if (mode) this.compose(mode);
    else if (doors) [0,1,2].forEach(i=>this.door(i));
    else this.realms();
    this.dust = new THREE.Group();
    this.scene.add(this.dust);
    for (let i=0;i<68;i++) this.mesh(this.dust,'Octahedron',[.018], '#fff5bc',Math.sin(i*77)*9,(i%17)/3,Math.cos(i*32)*5);
    this.observer = new ResizeObserver(([entry])=>{
      const {width,height} = entry.contentRect;
      if (!width || !height) return;
      this.mobile = width < 620;
      this.camera.aspect = width/height;
      this.camera.updateProjectionMatrix();
      r.setSize(width,height,false);
    });
    this.observer.observe(host);
    this.lost = e=>{e.preventDefault();this.dispose();debug.fallback=true;};
    r.domElement.addEventListener('webglcontextlost',this.lost);
    this.camera.position.set(0,2,9);
    const tick = now=>{
      const dt = Math.min(.06,(now-(this.last || now))/1000);
      this.last = now;
      const ease = 1-Math.exp(-6*dt);
      const active = Math.max(0,this.selected);
      const x = (active-1)*3.25;
      let progress = this.opened ? Math.min(1,(now-this.opened)/1150) : 0;
      const close = progress*progress;
      this.leaves.forEach(({leaf,glow},i)=>{
        const angle = i===active ? (this.opened ? -1.55 : -.22) : 0;
        leaf.rotation.y += (angle-leaf.rotation.y)*ease;
        glow.material.opacity += ((i===active ? .58 : .15)-glow.material.opacity)*ease;
      });
      const z = doors ? Math.max(7,9.8/this.camera.aspect) : Math.max(5.6,6.7/Math.max(.75,this.camera.aspect));
      const depth = doors ? (this.mobile ? 8.15 : Math.max(8.2,11/this.camera.aspect)) : z;
      const center = doors && this.mobile ? x : this.pan*.35;
      this.camera.position.x += ((center+(x-center)*close)-this.camera.position.x)*ease;
      this.camera.position.z = depth*(1-close)+.15*close;
      this.camera.lookAt(this.camera.position.x,doors?1.94:mode&&mode!=='dream'?1.27:1.75,-1);
      this.sun.target.position.x=this.camera.position.x;
      this.dust.rotation.y = now*.000025;
      this.animateWorld?.(now,ease);
      r.render(this.scene,this.camera);
      debug.frames++;
      debug.dpr=r.getPixelRatio();
      if (progress===1) { enter(); return; }
      this.frame=requestAnimationFrame(tick);
    };
    this.frame=requestAnimationFrame(tick);
  }
  mesh(parent,type,args,color,x,y,z,options={}) {
    const g=type+args.join(), m=color+JSON.stringify(options);
    if (!this.geos.has(g)) this.geos.set(g,new THREE[type+'Geometry'](...args));
    if (!this.mats.has(m)){
      const Material=options.transmission?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial;
      const material=new Material({color,...options});
      if(!THREE.ColorManagement?.enabled)material.color.convertSRGBToLinear();
      this.mats.set(m,material);
    }
    const obj=new THREE.Mesh(this.geos.get(g),this.mats.get(m));
    obj.position.set(x,y,z);
    obj.castShadow=!options.transparent;
    obj.receiveShadow=true;
    parent.add(obj);
    return obj;
  }
  door(i) {
    const root=new THREE.Group(), leaf=new THREE.Group();
    this.scene.add(root);
    root.position.x=(i-1)*3.25;
    const frame=['#875536','#ffe4ce','#aecbd9'][i];
    const box=(p,w,h,d,c,x,y,z,opt)=>this.mesh(p,'Box',[w,h,d],c,x,y,z,opt);
    for(const side of [-1,1]) {
      box(root,.24,3.58,.48,frame,side*1.04,1.79,0);
      box(root,.34,.24,.6,frame,side*1.04,.12,0);
    }
    box(root,2.34,.23,.51,frame,0,3.55,0);
    root.add(leaf);
    leaf.position.set(-.91,0,.08);
    const glow=box(root,1.86,3.48,.05,['#ffdc89','#ffccaf','#93eeff'][i],0,1.74,-.18,{transparent:true,opacity:.2,emissive:frame});
    box(leaf,1.82,3.4,.13,['#8e553a','#fff1d9','#a6c7ed'][i],.91,1.7,0,i===2?{transparent:true,opacity:.7,metalness:.48,roughness:.19}:{});
    if(i===0) {
      for(const h of [.83,2.48]) for(const x of [.48,1.34]){
        box(leaf,.68,1.29,.09,'#c19064',x,h,.09);
        box(leaf,.53,1.11,.11,'#916348',x,h,.13);
      }
      for(const y of [.55,2.88]) box(leaf,.12,.28,.11,'#d3a454',.05,y,.12);
    } else if(i===1) {
      this.mesh(root,'Torus',[1.04,.13,12,48,Math.PI],frame,0,3.48,0);
      for(let n=0;n<30;n++){
        const a=n*Math.PI*2/30;
        const petal=this.mesh(leaf,'Sphere',[.13,12,8],'#f5d6b7',.91+.63*Math.cos(a),1.86+1.27*Math.sin(a),.13);
        petal.scale.set(.62,1.55,.52);
        petal.rotation.z=a;
      }
    } else {
      for(let n=0;n<3;n++){
        const seam=box(leaf,.055,3.16-.32*n,.11,'#b4ffff',.39+.46*n,1.78,.13,{emissive:'#65bbbb'});
        seam.rotation.z=-.12;
      }
      box(root,.38,3.94,.45,'#d9d2ec',1.2,1.97,-.08,{metalness:.65,roughness:.3});
    }
    this.mesh(leaf,'Sphere',[.1,16,12],i===2?'#e2fbff':'#d1a24e',1.59,1.55,.19,{metalness:.6,roughness:.28});
    this.leaves.push({leaf,glow});
  }
  realms(){
    for(let i=0;i<19;i++){
      const x=(i%7)*.76+.3,z=-Math.floor(i/7)*2;
      const prism=this.mesh(this.scene,'Cylinder',[.48,.62,2+(i%4),5],['#ffad5c','#ffcf68','#ff946c'][i%3],-x,(i%4)*.43,z);
      prism.rotation.y=i;
      const island=this.mesh(this.scene,'Icosahedron',[.84,0],['#44daaa','#ad9bf7','#71cbfa'][i%3],x,1+Math.sin(i)*.9,z);
      if(i%5===1)this.mesh(this.scene,'Torus',[.64,.075,12,48],'#c3ffdc',x,island.position.y+.7,z,{emissive:'#38cba7'});
      if(i%4===0)this.mesh(this.scene,'Box',[.22,1.45,.06],'#97e9e4',x,island.position.y-.64,z+.51,{emissive:'#397d80',transparent:true,opacity:.8});
      island.scale.set(1.3,.52,1);
      this.mesh(this.scene,'Cone',[.28,.88,5],'#e9c3e5',x,island.position.y+.58,z);
    }
  }
  focus(i){if(!this.opened){this.selected=i;this.pan=i-1;}}
  open(i){if(this.opened)return;this.focus(i);if(!this.renderer || matchMedia('(prefers-reduced-motion: reduce)').matches)this.enter();else this.opened=performance.now();}
  dispose(){
    cancelAnimationFrame(this.frame);
    this.observer?.disconnect();
    if(this.renderer){
      this.renderer.domElement.removeEventListener('webglcontextlost',this.lost);
      this.geos.forEach(g=>g.dispose());
      this.mats.forEach(m=>{m.map?.dispose();m.dispose();});
      this.sun.shadow.map?.dispose();
      this.skyTexture?.dispose();
      this.renderer.dispose();
      this.renderer.forceContextLoss();
      this.renderer.domElement.remove();
      this.renderer=null;
    }
    window.__wiRemaster3DDebug.disposed=true;
  }
}
class ThreeDoorsStage3D extends RemasterStage {constructor(host,enter){super(host,true,enter);}}
class UnifiedWorldHub3D extends RemasterStage {constructor(host){super(host,false);}}
class TemporalWorld01Stage3D extends RemasterStage {
  constructor(host,mode){super(host,false,null,mode);}
  compose(mode){
    const past=mode==='rewind', future=mode==='future';
    const colors=past?['#F3B9A9','#F5D77E','#E9A9B8','#91C7BE','#FFF0D9','#C49A83']:future?
      ['#6F91DB','#A99BE8','#77D5DE','#D8C8F1','#F4D59D','#F4EFFF']:
      ['#F28E78','#477CC6','#A9C96B','#66C6C2','#F5E8CE','#344A55'];
    this.scene.fog.color.set(colors[4]);
    this.ground.material.color.set(future?'#cfc4e2':colors[4]);
    const horizon=document.createElement('canvas');
    horizon.width=2048;horizon.height=768;
    const ctx=horizon.getContext('2d');
    const bands=ctx.createLinearGradient(0,0,0,768);
    const sky=past?['#8ebbd0','#f8cfac','#fff0b7','#debfab','#6d9485']:
      future?['#555b9f','#b4a7dc','#ffd5bb','#c8bbdc','#757da8']:
      ['#79acbe','#c7e1db','#fff0c9','#8dbdaf','#5b998b'];
    sky.forEach((color,i)=>bands.addColorStop([0,.32,.52,.62,1][i],color));
    ctx.fillStyle=bands;ctx.fillRect(0,0,2048,768);
    const ridgeColors=past?['#d3bcaf','#c19790','#9b9691','#818f82']:future?['#b8abbe','#ae99b8','#8987a9','#697b99']:['#b2c2ae','#98b6a5','#85a797','#698f85'];
    for(let layer=0;layer<4;layer++){
      ctx.fillStyle=ridgeColors[layer];ctx.beginPath();ctx.moveTo(0,520);
      for(let x=0;x<=2048;x+=4){
        const angle=x*Math.PI/1024;
        ctx.lineTo(x,319+layer*25+Math.sin(angle*5+layer)*32+Math.cos(angle*11-layer)*16+Math.sin(angle*24)*5);
      }
      ctx.lineTo(2048,520);ctx.fill();
    }
    for(let i=0;i<115;i++){
      const x=(i*239)%2048,y=396+12*Math.sin(i);
      if(past){
        ctx.fillStyle='#98767a';ctx.fillRect(x,y-10,2,10);
        ctx.fillStyle=['#c89396','#ddb0a4','#ac858c'][i%3];ctx.beginPath();ctx.ellipse(x,y-13,5+i%6,5+i%4,0,0,Math.PI*2);ctx.fill();
      }else{
        const height=8+(i*17)%55;
        ctx.fillStyle=i%2?'#84979f':'#9baab0';ctx.fillRect(x,y-height,9+i%7,height);
        ctx.fillStyle='#f3d5a4';for(let j=4;j<height;j+=7)ctx.fillRect(x+2,y-j,5,1);
      }
    }
    ctx.fillStyle=bands;ctx.fillRect(0,410,2048,358);
    for(let i=0;i<400;i++){
      ctx.fillStyle=i%3?'#ffefc744':'#798d9c33';
      ctx.fillRect(i*197%2048,410+i*37%354,4+i%36,1+i%2);
    }
    this.skyTexture=new THREE.CanvasTexture(horizon);
    this.skyTexture.mapping=THREE.EquirectangularReflectionMapping;
    this.skyTexture.encoding=THREE.sRGBEncoding;
    this.scene.background=this.skyTexture;this.scene.environment=this.skyTexture;
    this.ground.visible=false;
    this.amount=.4; this.target=0;
    const pieces=[], trails=[];
    this.sun.intensity=1.3;
    this.scene.children.find(x=>x.isHemisphereLight).intensity=1;
    this.scene.fog.density=.017;
    if('outputEncoding' in this.renderer)this.renderer.outputEncoding=THREE.sRGBEncoding;
    this.renderer.toneMappingExposure=.9;
    const make=(type,args,c,x,y,z,glass=false)=>this.mesh(this.scene,type,args,colors[c],x,y,z,glass?
      {transparent:true,opacity:.88,transmission:.24,roughness:.13,metalness:.28,clearcoat:.9}:{roughness:.32});
    const disc=this.mesh(this.scene,'Sphere',[1.3,40,20],past?'#ffce77':'#ffdfcf',-4.1,4.1,-9,{emissive:'#ffc281',emissiveIntensity:.75});
    disc.scale.z=.15;
    for(let i=0;i<8;i++){
      const x=(i%2?1:-1)*(2+i%3*.85),z=-1-i*.93;
      if(future){
        const orbit=make('Torus',[1.4+i*.1,.035,8,80],i%4,x,2.2,z,true);
        orbit.rotation.x=1.1;orbit.rotation.z=i*.24;
      }else{
        make('Cylinder',[1.8,1.36,.48,14],past?5:3,x,.2,z);
        make('Cylinder',[1.68,1.8,.17,14],past?3:2,x,.53,z);
        if(i%3!==2)make('Torus',[1.14,.13,16,64,Math.PI],past?2:i%3,x,.65,z,past);
      }
    }
    if(!past){
      const pool=make('Cylinder',[future?10:3.8,future?10:3.8,.09,64],3,0,.05,-1,true);
      pool.scale.z=1.45;
    }
    for(let lane=-1;lane<=1;lane++){
      const ribbon=new THREE.Group();
      this.scene.add(ribbon); trails.push(ribbon);
      const points=[];
      for(let i=0;i<=12;i++){
        const t=i/12;
        points.push(new THREE.Vector3(lane*3*Math.sin(t*Math.PI*.5),
          future?.2+Math.sin(t*Math.PI)*1.1:.14+.09*Math.sin(t*Math.PI),.95-t*5));
      }
      const curve=new THREE.CatmullRomCurve3(points);
      const geometry=new THREE.TubeGeometry(curve,32,.055,8,false);
      const color=past?colors[1]:colors[lane+1];
      const material=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.24,roughness:.2});
      if(!THREE.ColorManagement?.enabled)material.color.convertSRGBToLinear();
      const trail=new THREE.Mesh(geometry,material);
      this.geos.set('trail'+lane,geometry);this.mats.set('trail'+lane,material);ribbon.add(trail);
      if(future){
        make('Torus',[1.28,.14,16,64],lane+1,lane*2.8,1.42,-2,true);
        const label=document.createElement('canvas');label.width=192;label.height=96;
        const ctx=label.getContext('2d');ctx.fillStyle='#344A55';ctx.font='bold 54px sans-serif';
        ctx.textAlign='center';ctx.fillText(['1Y','5Y','10Y'][lane+1],96,63);
        const mat=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(label),transparent:true,depthTest:false});
        this.mats.set('milestone'+lane,mat);
        const sprite=new THREE.Sprite(mat);sprite.position.set(lane*2.8,1.35,-1.92);
        sprite.renderOrder=2;sprite.scale.set(1.4,.7,1);this.scene.add(sprite);
      }
      else if(!past){
        for(let j=0;j<5;j++)make('Cylinder',[.21,.23,.12,24],4,lane*j*.48,.17,.8-j*.5,true);
        make('Cylinder',[.95,1.2,.5,8],lane+1,lane*2.7,.25,-2);
        make('Cylinder',[.91,.95,.18,8],3,lane*2.7,.56,-2,true);
      }
    }
    for(let i=0;i<22;i++){
      const x=Math.sin(i*83)*5,z=-3-(i%5);
      if(!past&&!future){
        const height=1+(i%5)*.47;
        make('Cylinder',[.08,.14,height,8],5,x,height/2,z);
        const crown=make('Icosahedron',[.65+i%3*.12,1],i%3===0?0:2,x,height+.25,z);
        crown.scale.set(.8,1.35,.9);
        continue;
      }
      pieces.push(make(past?'Octahedron':future?'Sphere':'Cylinder',past?[.25+i%3*.14]:future?[.25,12,8]:[.45,.6,1+i%4,6],i%4,x,1+i%4*.65,z,i%2===0));
    }
    const figure=new THREE.Group();this.scene.add(figure);figure.visible=mode==='now';
    const body=(shape,args,color,x,y,z,scale)=>{
      const part=this.mesh(figure,shape,args,color,x,y,z);
      if(scale)part.scale.set(...scale);
      return part;
    };
    body('Sphere',[.24,18,14],'#375e79',0,.72,0,[1,1.44,.76]);
    body('Cylinder',[.18,.21,.14,12],'#354658',0,.45,0);
    body('Sphere',[.2,24,16],'#c99575',0,1.18,0,[.9,1.12,.88]);
    body('Sphere',[.204,20,12,0,Math.PI*2,0,1.68],'#453c48',0,1.22,0,[.97,1.06,.94]);
    body('Box',[.12,.35,.04],'#de9565',-.06,.85,.17).rotation.z=-.35;
    for(const side of [-1,1]){
      body('Sphere',[.071,12,10],'#416c83',side*.238,.75,0,[1,2.7,1]).rotation.z=side*.12;
      body('Sphere',[.064,12,8],'#c99575',side*.257,.54,0);
      body('Sphere',[.021,10,6],'#403b49',side*.07,1.19,.165);
      body('Sphere',[.09,12,8],'#493f42',side*.11,.06,.038,[.97,.65,1.6]);
    }
    const legs=[-1,1].map(side=>this.mesh(figure,'Cylinder',[.075,.065,.34,10],colors[1],side*.11,.17,0));
    if(past){
      for(let i=0;i<8;i++){
        const x=(i%2?1:-1)*(4+i%3),z=-2-i*.78;
        make('Cylinder',[.085,.16,1.45,8],5,x,1.25,z);
        for(let j=0;j<4;j++){
          const canopy=make('Icosahedron',[.65,1],j%2?2:0,x+Math.sin(j*3.7)*.42,1.95+j*.13,z+Math.cos(j)*.32);
          canopy.scale.set(1.4,.76,1);
        }
      }
      for(let i=0;i<5;i++){
        const ray=this.mesh(this.scene,'Cone',[.38,8,24,1,true],colors[1],-4+i*.72,2.4,-4,{transparent:true,opacity:.10,depthWrite:false,emissive:colors[4]});
        ray.rotation.z=-.45;
      }
    }
    this.animateWorld=(now,ease)=>{
      legs.forEach((leg,i)=>leg.rotation.x=Math.sin(now*.013+i*Math.PI)*Math.min(.8,Math.abs(this.target-figure.position.x)));
      figure.position.x+=(this.target-figure.position.x)*ease;
      figure.position.z=-Math.abs(figure.position.x)*.6;
      figure.position.y=Math.abs(this.target-figure.position.x)*.08*Math.abs(Math.sin(now*.013));
      this.pan=figure.visible?figure.position.x:0;
      trails.forEach(r=>{r.scale.x=.55+this.amount;r.scale.y=.6+this.amount*1.6;});
      pieces.forEach((p,i)=>{if(past||future){p.rotation.y=now*.0003+i;p.position.y=1+i%4*.65+Math.sin(now*.001+i)*.15;}});
    };
  }
}
class DreamRealmHub3D extends RemasterStage {
  constructor(host){super(host,false,null,'dream');}
  compose(){
    const rings=[],petals=[],colors=['#F28E75','#83B8A5','#F7C96B','#789ACB'];
    for(let i=0;i<4;i++){
      const x=(i-1.5)*2.1,z=-Math.abs(x)*.45;
      const put=(shape,args,color,dx,y,dz)=>this.mesh(this.scene,shape,args,color,x+dx,y,z+dz);
      put('Cone',[1.35,1.5,6],'#DABEA7',0,1,0).rotation.z=Math.PI;
      put('Cylinder',[1.21,.97,.21,8],'#D5BFCE',0,1.49,0);
      put('Cylinder',[1.4,1.18,.26,8],'#83B8A5',0,1.82,0);
      this.mesh(this.scene,'Circle',[.61,48],colors[i],x,2.67,z-.03,{transparent:true,opacity:.58,emissive:colors[i]});
      rings.push(put('Torus',[.65,.08,12,48],colors[i],0,2.67,0));
      put('Cylinder',[.05,.1,1,7],'#A94F70',-.8,2.25,-.45);
      put('Icosahedron',[.57,1],colors[i],-.8,2.95,-.45);
      put('Box',[.22,1.55,.04],'#89EFE2',.53,1.03,.95).material.emissive.set('#369D99');
      for(let j=0;j<6;j++){
        const petal=put('Sphere',[.06,8,6],'#FFD47D',Math.cos(j)*1.2,2+j*.16,Math.sin(j));
        petal.scale.set(1.6,.4,1);petals.push(petal);
      }
      for(const dx of [-.4,.4])put('Cylinder',[.045,.055,.74,6],'#A94F70',dx,2.3,-.92);
      put('Cone',[.78,.54,4],'#453B61',0,2.94,-.92);
    }
    this.animateWorld=(t,ease)=>{
      petals.forEach((petal,i)=>{petal.position.y=2+i%6*.16+.13*Math.sin(t*.0013+i);petal.rotation.z=t*.0007+i;});
      const selected=this.hoverPortal??1;
      this.dust.position.x+=((selected-1.5)*1.1-this.dust.position.x)*ease;
      rings.forEach((r,i)=>{
        r.rotation.y=Math.sin(t*.0007+i)*.64;
        r.position.y=2.67+.08*Math.sin(t*.001+i);
        r.scale.setScalar(i===this.hoverPortal?1.15:1);
      });
    };
  }
}
