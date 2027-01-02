import {T,V,C,grid,mesh,group,ball,box,lathe,lit,flat,canvas,batch,rows,clamp,mix,smooth,TAU,PI,exp,abs,pow,sqrt,sin,cos,line,rng} from './form.js'
export function pendant(p,gold,jade){
 let g=group(p)
 mesh(g,new T.TorusGeometry(26,8,12,48),jade)
 mesh(g,new T.TorusGeometry(33,1.2,8,48),gold)
 for(let s of [-1,1]){
 line(g,gold,[[s*6,28,9],[s*6,35,0],[s*4,31,-9],[s*4,14,-3],[s*6,28,9]],1.7)
 ball(g,gold,0,s*32,0,6)
 }
 let cord=lit(0x9e192c)
 ball(g,cord,0,34,0,6,8,7)
 line(g,cord,[[0,-30,0],[0,-45,1],[2,-53,0]],2)
 ball(g,gold,1,-47,1,4)
 lathe(g,cord,[[-87,7,6],[-65,5,4],[-49,2,2]],12,8)
 batch(g);return g
}
export function hand(w,s,skin,nail){
 let palm=group(w)
 palm.name="palm"
 let flesh=lit(0xffffff,{vertexColors:true,shininess:21,specular:0x120909}),pink=C(0xb67176),peach=C(0xd7a699)
 lathe(palm,flesh,[[-103,.1,.1,5],[-93,10.3,30,2],[-82,14,38],[-58,15.8,35],[-35,16,30],[-11,18,25],[5,18,24],[17,14,20],[23,8,13],[25,.1,.2]],56,42,([x,y,z],a,v)=>[x+s*0.36*sin(5*a)*sin(v*PI),y,z,peach.clone().lerp(pink,.16+.23*cos(a)*cos(a))])
 ball(palm,skin,-5*s,-48,19,15,29,18)
 let fingers=[]
 for(let i=0;i<5;i++){
 let thumb=i===4,z=thumb?26:(1.5-i)*18.9
 let g=group(palm,thumb?-s*10:0,thumb?-37:-81+Math.max(0,i-1)*5,z)
 if(!thumb)ball(palm,skin,0,g.position.y+2,z*.92,9.85,13,8.84)
 let len=[75,82,77,62,64][i],r=[9.4,9.66,9.35,8,11.4][i]
 // Continuous skin around the three articulated phalanges. Blend the bend at each joint.
 let n=20,m=32
 let o=mesh(g,grid(n,m,(u,v)=>{
 let a=u*TAU,h=v*1.22-.18,q=clamp(h),radius=r*(1-.32*q+.19*exp(-((h/.21)**2))+.078*exp(-(((h-.43)/.085)**2))+.07*exp(-(((h-.75)/.074)**2)))*sqrt(clamp(1-(Math.max(0,h-.91)/.13)**2))
 let red=.22+.26*q+.1*cos(2*a)+.15*exp(-(((h-.44)/.05)**2))
 return [radius*sin(a),-len*h,.866*radius*cos(a),peach.clone().lerp(pink,red)]
 },true),flesh)
 o.frustumCulled=false
 let orig=o.geometry.attributes.position.array.slice()
 g.name="finger"+i
 let tip=group(g),nailTop=ball(tip,nail,s*r*.61,-len*.133,0,1.13,r*.69,r*.5)
 nailTop.rotation.z=-s*.029
 ball(tip,lit(0xe9c9c2),s*r*.61,-len*.201,0,.91,r*.105,r*.36)
 batch(tip)
 fingers.push({g,o,orig,tip,i,thumb,len})
 }
 batch(palm)
 let previous=-1
 return amount=>{
 if(abs(previous-amount)<.0012)return
 previous=amount
 for(let {g,o,orig,tip,i,thumb,len} of fingers){
 let curl=amount
 amount=thumb?curl:clamp(curl*(.84+i*.09)+.024*i)
 let a0=thumb?.15+.3*amount:.052+.70*amount+i*.021,a1=thumb?-.12+.43*amount:.158+1.08*amount+i*.021,a2=thumb?.14*amount:.1+.56*amount+i*.022
 g.rotation.set(thumb?-.79+.46*amount:(i-1.5)*.084,thumb?s*.7:0,-s*a0)
 let data=o.geometry.attributes.position
 let t1=.442*len,t2=.753*len,b=-s*a1,c=-s*a2
 let pivotX=sin(b)*(t2-t1),pivotY=-t1-cos(b)*(t2-t1)
 tip.position.set(pivotX,pivotY,0);tip.rotation.z=b+c
 for(let j=0;j<data.count;j++){
 let x=orig[j*3],y=orig[j*3+1],z=orig[j*3+2]
 let d=smooth((-y-t1+6)/12),e=smooth((-y-t2+5)/10)
 let ax=x*cos(b)-(y+t1)*sin(b),ay=x*sin(b)+(y+t1)*cos(b)-t1
 let bx=x*cos(b+c)-(y+t2)*sin(b+c)+pivotX,by=x*sin(b+c)+(y+t2)*cos(b+c)+pivotY
 data.setXYZ(j,mix(mix(x,ax,d),bx,e),mix(mix(y,ay,d),by,e),z)
 }
 amount=curl;data.needsUpdate=true;o.geometry.computeVertexNormals()
 }
 }
}
