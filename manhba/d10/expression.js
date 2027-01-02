import {T} from './form.js'
// Orthographic landmarks in quarter millimetres, measured on B in bind space.
// For the alternate, map its own rest-space eye and mouth centres to
// the common expression coordinates. Never move or rescale the base head.
export function articulate(g,mode=false,scale=1){
 const isD=mode==='D',plum=mode===true||mode==='plum',k=isD?(scale||1):1
 const fields=Object.entries(g.attributes),P=[],I=g.index.array
 function add(a){
  let [x,y,z]=a.origin
  if(isD){
   P.push({...a,x:420+(x/k+.003)*4000,y:6580-(y/k)*4000,z:(z/k)*4000})
  }else{
   P.push({...a,x:plum?418+x*4320:400+x*4000,y:plum?(1.63-y)*4320:6520-y*4000,z:z*4000})
  }
  return P.length-1
 }
 for(let i=0;i<g.attributes.position.count;i++){
  const a={}
  for(let [k2,b] of fields)a[k2]=Array.from({length:b.itemSize},(_,j)=>b.getComponent(i,j))
  add(a)
 }
 function interp(i,j,t){
  let a=P[i],b=P[j],r={}
  for(let [k2] of fields)r[k2]=a[k2].map((v,n)=>v+(b[k2][n]-v)*t)
  const w=new Map()
  for(let u of [a,b])u.skinIndex.forEach((id,n)=>w.set(id,(w.get(id)||0)+u.skinWeight[n]*(u===a?1-t:t)))
  const pairs=[...w].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=pairs.reduce((s,f)=>s+f[1],0)
  r.skinIndex=[0,0,0,0];r.skinWeight=[0,0,0,0]
  pairs.forEach(([id,v],n)=>{r.skinIndex[n]=id;r.skinWeight[n]=v/sum})
  return add(r)
 }
 let tris=[]
 for(let i=0;i<I.length;i+=3)tris.push([I[i],I[i+1],I[i+2]])
 // Shared edge refinement keeps the boundary watertight.
 for(let n=0;n<6;n++){
  const memo=new Map(),next=[]
  function split(i,j,k2){
   let a=P[i],b=P[j],x=(a.x+b.x)/2,y=(a.y+b.y)/2
   if((a.z+b.z)<490||x<65||x>755||y<130||y>845)return -1
   let step=y>276&&y<478&&Math.abs(x-418)>55||y>563&&y<704&&Math.abs(x-424)<125?4:16
   if(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<step)return -1
   let key=Math.min(i,j)*1000000+Math.max(i,j)
   if(!memo.has(key))memo.set(key,interp(i,j,.5))
   return memo.get(key)
  }
  for(let t of tris){
   let m=t.map((i,k2)=>split(i,t[(k2+1)%3])),n=m.filter(i=>i>=0).length
   if(!n){next.push(t);continue}
   let k2=n===2?(m.indexOf(-1)+1)%3:m.findIndex(i=>i>=0)
   let [a,b,c]=[t[k2],t[(k2+1)%3],t[(k2+2)%3]],[d,e,f]=[m[k2],m[(k2+1)%3],m[(k2+2)%3]]
   if(n===1)next.push([a,d,c],[d,b,c])
   if(n===2)next.push([a,d,c],[d,b,e],[d,e,c])
   if(n===3)next.push([a,d,f],[d,b,e],[f,e,c],[d,e,f])
  }
  tris=next;if(!memo.size)break
 }
 const mx=isD?420:424
 const seam=p=>isD?p.y-639+5*((p.x-420)/64)**2:p.y-641+9*((p.x-424)/84)**2
 const idx=[]
 for(let t of tris){
  let a=P[t[0]],s=t.map(i=>seam(P[i]))
  if(a.z<(isD?320:plum?292:360)||Math.abs(a.x-mx)>(isD?78:100)||Math.min(...s)>=0||Math.max(...s)<=0){idx.push(...t);continue}
  let cut=[],top=[],bot=[]
  for(let n=0;n<3;n++){
   let j=(n+1)%3
   ;(s[n]<=0?top:bot).push(t[n])
   if((s[n]<=0)!=(s[j]<=0)){
    let u=interp(t[n],t[j],s[n]/(s[n]-s[j])),v=add(P[u])
    P[u].lip=-1;P[v].lip=1;top.push(u);bot.push(v)
    let l=add(P[u]),r=add(P[v]);P[l].wall=1;P[r].wall=2
    cut.push([l,r])
   }
  }
  for(let f of [top,bot])for(let i=2;i<f.length;i++)idx.push(f[0],f[i-1],f[i])
  let [[l,r],[u,v]]=cut
  if(P[l].x>P[u].x){[l,u]=[u,l];[r,v]=[v,r]}
  idx.push(l,r,u,u,r,v)
 }
 const fade=t=>{t=Math.min(1,Math.max(0,t));return 1-t*t*(3-2*t)}
 // Smooth depth around the philtrum only, leaving the facial outline and UVs intact.
 const patch=isD||plum?[]:P.filter(p=>p.z>350&&Math.abs(p.x-421)<158&&p.y>360&&p.y<730)
 let action=[],soft=[]

 for(let p of P){
  let {x,y,z}=p,b=0,j=0,h=0
  if(z>260){
   let left=x<420
   if(isD){
    let u=(x-(left?296:538))/66,dy=y-380-(left?3:-3)*u
    let arc=Math.sqrt(Math.max(.01,1-u*u)),top=-28*arc-4,bot=24*arc+2,target=14*arc
    let d=Math.max(top,Math.min(bot,dy))
    b=(target-d)*fade(Math.abs(dy-d)/(dy<0?52:42))*fade((Math.abs(u)-.84)/.29)*fade((300-z)/55)
    const a=seam(p),f=Math.max(0,1-((x-420)/64)**2)
    j=((p.lip||Math.sign(a))>0?28:-9)*f*fade(Math.abs(a)/(a>0?88:38))
    j+=7*fade(Math.abs(x-420)/160)*fade((695-y)/55)*fade((y-730)/45)
    h=fade(Math.abs(x-(left?296:538))/104)*fade((y-315)/38)*fade((295-y)/60)
   }else{
    let u=(x-(left?257:581))/77,dy=y-(left?381:377)-(left?9:-10)*u
    let arc=Math.sqrt(Math.max(.01,1-u*u)),top=-32*arc-5,bot=30*arc+3,target=16*arc
    let d=Math.max(top,Math.min(bot,dy))
    b=(target-d)*fade(Math.abs(dy-d)/(dy<0?62:49))*fade((Math.abs(u)-.84)/.29)*fade((320-z)/60)
    const a=seam(p),f=Math.max(0,1-((x-424)/78)**2)
    j=((p.lip||Math.sign(a))>0?29:-10)*f*fade(Math.abs(a)/(a>0?104:41))
    j+=9*fade(Math.abs(x-424)/200)*fade((705-y)/65)*fade((y-742)/50)
    h=fade(Math.abs(x-(left?265:565))/126)*fade((y-300)/46)*fade((281-y)/74)
   }
  }
  let dz=0
  if(!isD&&!plum&&z>385&&Math.abs(x-421)<99&&y>430&&y<670){
   let sum=0,w=0
   for(let q of patch){
    let r=((q.x-x)**2+(q.y-y)**2)/3025
    if(r>=1)continue
    let k2=(1-r)**3
    sum+=k2*(q.z-z);w+=k2
   }
   dz=(.48+.52*fade(Math.abs(y-599)/55))*Math.max(-16,Math.min(10,sum/Math.max(w,1)))*fade((Math.abs(x-421)-35)/64)*fade((Math.abs(y-550)-60)/60)*fade((415-z)/30)
  }
  soft.push(isD||plum?0:dz)
  action.push(plum?b/1.08:b,plum?j/1.08:j,h,p.wall||0)
 }
 for(let [k2,a] of fields){
  let arr=new Float32Array(P.length*a.itemSize)
  P.forEach((p,i)=>arr.set(p[k2],i*a.itemSize))
  g.setAttribute(k2,new T.BufferAttribute(arr,a.itemSize))
 }
 g.setAttribute('depthPolish',new T.Float32BufferAttribute(soft,1))
 g.setAttribute('expression',new T.Float32BufferAttribute(action,4));g.setIndex(idx)
}
