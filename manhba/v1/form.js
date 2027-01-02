import * as T from './three.module.min.js'
export {T}
export const {sin,cos,abs,sqrt,exp,pow,PI}=Math,TAU=2*PI,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>(x=clamp(x),x*x*(3-2*x)),V=(...p)=>new T.Vector3(...p),C=c=>new T.Color(c)
export function rng(seed=784){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
export function place(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
export const group=(p,...v)=>place(p,new T.Group,...v),lit=(color,opt)=>new T.MeshPhongMaterial({color,shininess:16,specular:0x111019,side:T.DoubleSide,...opt}),flat=(color,opt)=>new T.MeshBasicMaterial({color,side:T.DoubleSide,...opt}),mesh=(p,g,m,...v)=>place(p,new T.Mesh(g,m),...v)
let unit=new T.BoxGeometry,orb=new T.SphereGeometry(1,24,16)
export function ball(p,m,x,y,z,a,b=a,c=a){let o=mesh(p,orb,m,x,y,z);o.scale.set(a,b,c);return o}
export function box(p,m,x,y,z,a,b,c){let o=mesh(p,unit,m,x,y,z);o.scale.set(a,b,c);return o}
export function canvas(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t}
export function grid(n,h,fn,rev=false){
 let g=new T.BufferGeometry,idx=[],p=[],uv=[],cols=[]
 for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
 let u=i/n,v=j/h,[x,y,z,c,a=u,b=v]=fn(u,v);p.push(x,y,z);uv.push(a,b);if(c)cols.push(c.r,c.g,c.b)
 if(i<n&&j<h){let k=i+j*(n+1),l=k+n+1;idx.push(...(rev?[k,l,k+1,l,l+1,k+1]:[k,k+1,l,l,k+1,l+1]))}}
 g.setIndex(idx);for(let [key,arr,count] of [['position',p,3],['uv',uv,2],['color',cols,3]])if(arr.length)g.setAttribute(key,new T.Float32BufferAttribute(arr,count))
 g.computeVertexNormals();return g
}
export function rows(arr,t){
 if(!arr.normalized){let n=Math.max(...arr.map(a=>a.length));for(let a of arr)while(a.length<n)a.push(a.length===2?a[1]:0);arr.normalized=true}let i=0;while(i<arr.length-2&&arr[i+1][0]<t)i++
 let a=arr[i],b=arr[i+1],l=arr[i-1]||a,r=arr[i+2]||b,d=b[0]-a[0],f=clamp((t-a[0])/d)
 return a.map((x,k)=>mix(x,b[k],smooth(f))+f*(1-f)*d*((1-f)*(b[k]-l[k])/(b[0]-l[0])-f*(r[k]-x)/(r[0]-a[0])))
}
export function lathe(p,m,arr,n=32,h=24,adjust){
 return mesh(p,grid(n,h,(u,v)=>{
 let [y,w,d=w,z=0,x=0]=rows(arr,mix(arr[0][0],arr.at(-1)[0],v)),a=u*TAU
 let q=[x+sin(a)*w,y,z+cos(a)*d]
 return adjust?adjust(q,a,v,w,d):q
 }),m)
}
export function line(p,m,pts,r=.001,n=12,k=6){
 let curve=new T.CatmullRomCurve3(pts.map(a=>V(...a)));return mesh(p,new T.TubeGeometry(curve,n,r,k,false),m)
}
// Bake only rigid children in their own parent's coordinate space.
export function batch(p){
 let buckets=new Map
 for(let o of [...p.children]){
 if(!o.isMesh||o.isInstancedMesh||o.children.length||o.userData.live)continue
 o.updateMatrix();let g=o.geometry.clone().applyMatrix4(o.matrix),m=o.material
 if(!buckets.has(m))buckets.set(m,[])
 buckets.get(m).push(g);p.remove(o)
 }
 for(let [m,gs] of buckets){
 let out=new T.BufferGeometry,ix=[],k=0
 for(let g of gs){if(g.index){for(let i of g.index.array)ix.push(i+k)}else for(let i=0;i<g.attributes.position.count;i++)ix.push(k+i);k+=g.attributes.position.count}
 out.setIndex(ix)
 for(let a of ['position','normal','uv','color']){
 let n=gs[0].attributes[a]?.itemSize;if(!n)continue
 let dest=new Float32Array(k*n),i=0;for(let g of gs){dest.set(g.attributes[a].array,i);i+=g.attributes[a].array.length}
 out.setAttribute(a,new T.BufferAttribute(dest,n))}
 mesh(p,out,m)
 }
}
