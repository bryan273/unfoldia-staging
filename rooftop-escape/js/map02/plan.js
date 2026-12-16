// Shen Ferry. North points towards decreasing z. Bounds describe finished floors in metres.
// The stair landings are separate cells so AI and footsteps use the same gradient as players.
const spec=[
 ['office',1,-16,-4,6,16,0,3.7,'elm','沈记渡口'],
 ['stairs',1,-21,-16,7.7,10.3,0,3.15,'elm','更梯'],
 ['loft',1,-29,-21,5,14,2.4,3.05,'elm','更房'],
 ['baggage',1,-16,-9,-4,6,0,3.24,'elm','蓑衣廊'],
 ['workshop',2,-26,-16,-5,5,0,4.48,'elm','扎纸作坊'],
 ['drying',2,-26,-16,-13,-5,0,4.2,'elm','晾纸楼'],
 ['dyes',2,-16,-9,-13,-4,0,3.25,'slate','香料房'],
 ['porch',3,-9,-4,-8,6,0,3.54,'elm','回廊'],
 ['hall',3,-9,5,-18,-8,0,5.64,'slate','沈氏宗祠'],
 ['court',3,-4,5,-8,6,0,6.5,'slate','天井'],
 ['kitchen',3,5,13,-8,1,0,3.95,'slate','灶间'],
 ['inner',4,5,13,-18,-8,0,3.84,'elm','合卺堂'],
 ['suite',4,13,23,-18,-8,0,4.16,'elm','喜房'],
 ['dowry',4,13,23,-8,1,0,3.36,'elm','妆奁'],
 ['shrine',4,23,31,-18,-8,0,4.78,'slate','纸轿堂'],
 ['descent',4,23,25.8,-8,-2.5,0,3.42,'slate','水梯'],
 ['cistern',4,23,33,-2.5,6,-2.4,3.55,'water','沉井'],
 ['alley',5,13,23,1,11,0,6.4,'slate','后巷'],
 ['sluice',5,5,13,1,11,0,4.6,'slate','闸房'],
 ['quay',5,-4,5,6,16,0,4.15,'elm','水门'],
 ['jetty',5,-4,5,16,30,0,5.4,'dock','渡埠'],
 ['waiting',1,-16,-4,16,24,0,3.56,'elm','候船室'],
 ['bindery',2,-36,-26,-13,5,0,4.09,'elm','扎骨间'],
 ['annex',3,-9,5,-28,-18,0,4.64,'slate','香堂'],
 ['pit',4,33,42,-2.5,6,-2.4,3.51,'water','水牢'],
 ['rigging',5,5,23,11,18.8,0,3.95,'elm','缆绳间']
];
export const rooms=spec.map(([id,ch,l,r,n,s,h,high,surface,sign])=>({id,ch,l,r,n,s,h,high,surface,sign,x:(l+r)/2,z:(n+s)/2,w:r-l,d:s-n,links:[]}));
export const byRoom=Object.fromEntries(rooms.map(r=>[r.id,r]));
export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const cell=(x,z)=>rooms.find(r=>x>=r.l&&x<=r.r&&z>=r.n&&z<=r.s);
export function grade(x,z){
  const r=cell(x,z);
  if(r?.id==='stairs')return clamp((-16-x)/5,0,1)*2.4;
  if(r?.id==='descent')return clamp((z+8)/5.5,0,1)*-2.4;
  if(r?.id==='court')return -.22*clamp(Math.min(x+4,5-x,z+8,6-z)/1.1,0,1);
  if(r?.id==='jetty')return -.3*clamp((z-16)/3,0,1);
  return r?.h||0;
}
// Door ids match the action that removes the bolt. Empty ids are open passages.
// The hall, court and sightline down the landing are deliberately offset.
const connections=[
 ['office','stairs',9,2.08],['stairs','loft',9,2.08],
 ['office','baggage',-13.2,1.9,'knock'],['baggage','workshop',1.8,2.02,'cloak'],
 ['workshop','drying',-23.2,2.1],['drying','dyes',-9.1,2.15],
 ['dyes','baggage',-11.3,1.85,'boltWest'],['dyes','porch',-6.15,1.9,'eyes'],
 ['porch','hall',-6.25,1.85,'offering'],['porch','court',1.95,3.6],
 ['porch','court',-4.8,2.1],['hall','court',1.2,2.4,'boltHall'],
 ['court','kitchen',-3.35,2.08],['inner','kitchen',10.4,1.84,'boltEast'],
 ['hall','inner',-13.7,2.1,'rubbing'],['inner','suite',-11,1.94],
 ['suite','dowry',16.2,1.92],['suite','shrine',-14.3,2.27,'veil'],
 ['shrine','descent',24.4,2.06],['descent','cistern',24.4,2.06],
 ['dowry','alley',20.3,2.25,'ribbon'],['alley','sluice',7.6,2.1,'beam'],
 ['sluice','kitchen',7.32,1.96,'boltSouth'],['sluice','quay',8.17,2.12,'wheel'],
 ['quay','court',1.8,2.15,'boltQuay'],['quay','office',12.1,2.12,'boltOffice'],
 ['quay','jetty',-.22,2.83,'river'],
 ['office','waiting',-6.91,1.82,'tag'],
 ['workshop','bindery',-.19,1.92,'invoice'],['bindery','drying',-7.48,2,'boltReed'],
 ['hall','annex',-6.04,1.89,'wages'],['annex','hall',2.06,1.85,'boltIncense'],
 ['cistern','pit',1.85,1.97,'belongings'],
 ['sluice','rigging',9.01,1.91,'chain'],['rigging','alley',18.37,1.93,'boltYard']
];
export const portals=connections.map(([from,to,u,width,lock],index)=>{
  const a=byRoom[from],b=byRoom[to],east=a.r===b.l||a.l===b.r;
  const x=east?Math.max(a.l,b.l):u,z=east?u:Math.max(a.n,b.n);
  const dir=east?Math.sign(b.x-a.x):Math.sign(b.z-a.z);
  const p={from,to,east,x,z,u,width,lock,index,dx:east?dir:0,dz:east?0:dir};
  for(const [room,other,d] of [[a,b,1],[b,a,-1]]){
    room.links.push({p,to:other.id,d,side:east?(dir*d>0?'r':'l'):(dir*d>0?'s':'n')});
  }
  return p;
});
export const bolts=Object.fromEntries(portals.filter(p=>p.lock).map(p=>[p.lock,p]));
export function open(p,s){return !p.lock||!!s.flags[p.lock];}
export const spawn=[
  [-10.4,14.1,0],[-17.4,1.8,Math.PI/2],[-7.55,-6.15,Math.PI], [6.5,-13.7,-Math.PI/2],[20.3,2.38,Math.PI]
];
export function neighbors(id,depth=1){
  const visited=new Set([id]);
  for(let j=0;j<depth;j++)for(const name of [...visited]){
    for(const {to} of byRoom[name].links)visited.add(to);
  }
  return visited;
}
