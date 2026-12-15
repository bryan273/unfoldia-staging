

export function actors(k){
  const {T,scene,keep}=k,loader=import('../vendor/addons/loaders/GLTFLoader.js').then(({GLTFLoader})=>new GLTFLoader()),models={};
  let disposed=false;
  const ready=Promise.all(Object.entries({bride:'false_bride',porter:'jiangshi_porter',witness:'paper_witness'}).map(async([key,file])=>{
    const {scene:body,animations}=await (await loader).loadAsync('assets/map02/models/'+file+'.glb');
    const mixer=new T.AnimationMixer(body),clips=new Map(animations.map(a=>[a.name,a]));
    const track=obj=>disposed?obj.dispose():keep(obj);
    const resources=new Set();
    body.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=o.receiveShadow=true;o.frustumCulled=false;
      resources.add(o.geometry);resources.add(o.material);
      if(o.skeleton)resources.add(o.skeleton);
      for(const v of Object.values(o.material))if(v?.isTexture)resources.add(v);
    });
    resources.forEach(track);
    if(disposed)return;
    const root=k.group(0,0,0,scene);
    root.visible=false;root.add(body);k.contact(0,.004,0,.99,.73,root);
    models[key]={root,body,mixer,clips};
  }));
  function animate(s){
    for(const [key,m] of Object.entries(models)){
      const a=s[key];
      const {root,mixer,clips}=m;
      root.visible=!a.gone;
      if(!root.visible)continue;
      root.position.set(a.x,0,a.z);root.rotation.y=a.yaw;
      if(m.current!==a.clip){
        mixer.stopAllAction();
        m.current=a.clip;
        m.action=mixer.clipAction(clips.get(a.clip));m.action.reset().play();
      }
      const d=m.action.getClip().duration;
      const age=(s.tick-a.at)/30;
      m.action.time=a.clip==='collapse'?Math.min(d-.001,age):a.clip==='listen'?Math.min(1,Math.max(0,(age-.6))):
        key==='witness'?a.frame/30%d:age%d;
      mixer.update(0);
    }
  }
  return {models,ready,animate,dispose(){disposed=true;for(const m of Object.values(models))m.mixer.stopAllAction();}};
}
