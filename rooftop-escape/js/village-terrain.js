import { SupportRegistry, bearing, buildSupportedStructure } from './village-grounding.js';

export const riverHalfWidth = 5, bankTransition = 2.5, waterY = -.8, riverbedY = -2.6;
export const riverCenterZ = x => 20 + 3*Math.sin(Math.PI*x/32);
export const riverDistance = (x,z) => Math.abs(z-riverCenterZ(x));
const unit = t => Math.min(1,Math.max(0,t));
export const cryptRampY = z => -3.2*unit((-28-z)/16);
export const bridges = [
  {id:'west-ford', x:-32, width:2.4, material:'stone'},
  {id:'covered-bridge', x:0, width:4.2, material:'timber'},
  {id:'east-bridge', x:32, width:3.2, material:'timber'}
];
export const districts = [
  {id:'market', x:0,z:0,width:26,depth:22,y:0},
  {id:'inn', x:-39,z:-20,width:24,depth:24,y:.45},
  {id:'workshop', x:39,z:-18,width:22,depth:24,y:.45},
  {id:'hall', x:0,z:-38,width:30,depth:24,y:.45},
  {id:'crypt', x:11,z:-49,width:12,depth:10,y:-3.2},
  {id:'opera', x:-28,z:40,width:28,depth:20,y:.9},
  {id:'pier', x:48,z:22,width:20,depth:16,y:0}
];
const inside = (s,x,z) => x>=s.x0 && x<=s.x1 && z>=s.z0 && z<=s.z1;
const up = Object.freeze({x:0,y:1,z:0});
const cosLimit = Math.cos(Math.PI/6);
const size = 261; // half-metre grid, including both apron edges

function height(x,z) {
  // Excavate the pier footprint so the bank cannot protrude through the steps.
  if (x>=44 && x<=52 && z>=20 && z<=25) return z===25?-.1375:riverbedY;
  if (z<=-44 && z>=-54 && x>=5 && x<=17) return -3.2;
  if (z<=-28 && z>=-44 && x>=9 && x<=13) return cryptRampY(z);
  // Four metres of trail along a curved crest with gradual shoulders.
  if (x < -16 && z < -32) {
    const d = Math.abs(Math.hypot(x+16,z+14.5)-39.8);
    return 3.6*unit((-32-z)/16)*unit((-16-x)/14)*unit((15-d)/13);
  }
  const dist = riverDistance(x,z);
  if (dist>=riverHalfWidth+bankTransition) return 0;
  // Level the approaches at the deck ends, opera forecourt and ferry shrines.
  if (bridges.some(b => Math.abs(x-b.x)<=b.width/2+1 && Math.abs(z-20)>=8)) return 0;
  if (z>=30 || (x>=38 && x<=58 && (z<=13.5 || z>=25))) return 0;
  return riverbedY*unit((riverHalfWidth+bankTransition-dist)/bankTransition);
}

function terraces() {
  const list = [];
  for (const d of districts.filter(d=>d.y>0)) {
    for (let n=0;n<Math.round(d.y/.15);n++) {
      const inset = n*.5;
      const s = { id:d.id+'-'+(n+1),kind:d.id==='opera'?'stage':'courtyard',material:'stone',
        x0:d.x-d.width/2+inset,x1:d.x+d.width/2-inset,
        z0:d.z-d.depth/2+inset,z1:d.z+d.depth/2-inset, bottom: n*.15,y:(n+1)*.15 };
      // Leave an open trench and entry through the east side of the hall.
      if (d.id==='hall') {
        list.push({...s,x1:4.5-inset},{...s,id:s.id+'-east',x0:4.5-inset,x1:8.5-inset,z0:-43.5+inset});
      } else list.push(s);
    }
  }
  for (const b of bridges) list.push({...b,kind:'bridge',x0:b.x-b.width/2,x1:b.x+b.width/2,
    z0:12,z1:28,bottom:-.24,y:.1});
  for (let n=3;n>=0;n--) list.push({id:'pier-'+n,kind:'pier',material:'stone',
    x0:44,x1:52,z0:n===3?20:24.5-n*.5,z1:25-n*.5,y:-.1375*(n+1),bottom:-2.8});
  return list;
}

// Segment vs expanded barrier rectangle. Test the entire sweep, including thin barriers.
export function intersectsRect(a,b,s,r=0) {
  let lo = 0, hi = 1;
  for (const axis of ['x','z']) {
    const delta = b[axis]-a[axis], min = s[axis+'0']-r-a[axis], max = s[axis+'1']+r-a[axis];
    if (!delta) { if (min>0 || max<0) return false; continue; }
    lo = Math.max(lo,(delta>0?min:max)/delta);
    hi = Math.min(hi,(delta>0?max:min)/delta);
  }
  return lo<=hi;
}

export function createVillageTerrain(THREE) {
  const registry = new SupportRegistry(THREE);
  const heights = Float32Array.from({length:size*size},(_,i)=>height(i%size/2-65,Math.floor(i/size)/2-65));
  const surfaces = terraces(), barriers = new Map();
  const byRow = Array.from({length:131},(_,i)=>surfaces.filter(s=>s.z1>=i-65 && s.z0<i-64));
  const invalid = {valid:false, y:NaN, normal:up, surfaceId:null,kind:'outside',material:null,walkable:false};
  // The mesh diagonal connects (1,0) to (0,1). Reuse its Float32 vertex heights.
  function field(x,z) {
    if (!(Math.abs(x)<=65 && Math.abs(z)<=65)) return invalid;
    const u = (x+65)*2,v = (z+65)*2,i = Math.min(259,Math.floor(u)),j = Math.min(259,Math.floor(v));
    const k = i+size*j, a = u-i, b = v-j, flip = a+b>1;
    const h = heights[flip?k+size+1:k];
    const dx = flip?h-heights[k+size]:heights[k+1]-h;
    const dz = flip?h-heights[k+1]:heights[k+size]-h;
    const y = h+dx*(flip?a-1:a)+dz*(flip?b-1:b);
    const inv = 1/Math.sqrt(1+4*(dx*dx+dz*dz));
    const normal = inv===1?up:{x:-2*dx*inv,y:inv,z:-2*dz*inv};
    const crypt = x>=5 && x<=17 && z>=-54 && z<=-44;
    const ramp = x>=9 && x<=13 && z>=-44 && z<=-28;
    const wet = z>9 && y<=waterY;
    const kind = wet?'riverbed':crypt?'crypt':ramp?'crypt-ramp':y>0?'ridge':
      Math.abs(x)<=13 && Math.abs(z)<=11?'market':'ground';
    const valid=x>=-64 && x<64 && z>=-64 && z<64;
    return {valid,y,normal,surfaceId:kind,kind,
      material:crypt||ramp||kind==='market'?'stone':'earth',walkable:valid && !wet && inv>=cosLimit};
  }

  function sample(x,z,opts={}) {
    const base = field(x,z);
    if (!base.valid || opts.fieldOnly) return base;
    const row = byRow[Math.floor(z)+65];
    for (let i=row.length-1;i>=0;i--) {
      const s = row[i];
      if (inside(s,x,z)) return {valid:true,y:s.y,normal:up,surfaceId:s.id,kind:s.kind,
        material:s.material,walkable:s.walkable!==false};
    }
    return base;
  }
  function setBarrier(id,rect) {
    if (rect) barriers.set(id,rect);
    else barriers.delete(id);
    api.onChange?.();
  }
  // Certify flat tiles once. Only edges near a bank, slope or raised surface
  // need the full footprint sweep when constructing a 65,536-cell route field.
  const irregular = new Uint8Array(130*130);
  for (let j=0;j<130;j++) for (let i=0;i<130;i++) {
    const k = 2*(i+j*size), x=i-65,z=j-65;
    for (let a=0;a<3;a++) for (let b=0;b<3;b++)
      if (heights[k+a+b*size]!==0) irregular[i+j*130]=1;
    if (surfaces.some(s=>x<=s.x1 && x+1>=s.x0 && z<=s.z1 && z+1>=s.z0)) irregular[i+j*130]=1;
  }
  function flatSweep(p,q,r) {
    const x0=Math.min(p.x,q.x)-r,z0=Math.min(p.z,q.z)-r;
    const x1=Math.max(p.x,q.x)+r,z1=Math.max(p.z,q.z)+r;
    if (x0< -64 || z0< -64 || x1>=64 || z1>=64) return false;
    for (let z=Math.floor(z0);z<=z1;z++) for (let x=Math.floor(x0);x<=x1;x++)
      if (irregular[x+65+130*(z+65)]) return false;
    return true;
  }
  const ring=Array.from({length:8},(_,j)=>[Math.cos(j*Math.PI/4),Math.sin(j*Math.PI/4)]);
  function barriersClear(from,to,radius,actorClass) {
    for (const b of barriers.values()) {
      if (!b.open && !b.allows?.(actorClass) && intersectsRect(from,to,b,radius)) return false;
    }
    return true;
  }
  function canTraverse(from,to,radius=0,actorClass='walker',options) {
    return surfaceClear(from,to,radius) && barriersClear(from,to,radius,actorClass)
      && (!api.sweep || api.sweep(from,to,radius,actorClass,options));
  }
  function surfaceClear(from,to,radius) {
    const dx = to.x-from.x, dz = to.z-from.z;
    if (!Number.isFinite(dx+dz+radius) || radius<0 || Math.max(Math.abs(dx),Math.abs(dz))>128) return false;
    if (flatSweep(from,to,radius)) return true;
    const n = Math.ceil(Math.hypot(dx,dz)/.1);
    let last;
    for (let i=0;i<=n;i++) {
      const t = i/(n||1), x = from.x+t*dx,z = from.z+t*dz;
      const s = sample(x,z);
      if (!s.valid || !s.walkable || (last && (s.y-last.y>.180001 || last.y-s.y>.220001))) return false;
      if (radius) {
        for (let j=0;j<8;j++) {
          const edge = sample(x+radius*ring[j][0],z+radius*ring[j][1]);
          if (!edge.valid || !edge.walkable || Math.abs(edge.y-s.y)>.22+radius*.58) return false;
        }
      }
      last = s;
    }
    return true;
  }
  const api = { sample,field,resolveGround:(x,z,yRef)=>sample(x,z,{yRef}),canTraverse,
    surfaces,barriers,setBarrier,barriersClear,surfaceClear,registry,bridges,districts,riverCenterZ,riverDistance,cryptRampY,
    riverHalfWidth,bankTransition,waterY,riverbedY,mooring:{x:48,z:20,y:-.55},
    buildTerrainMesh:(T=THREE,materials={})=>api.mesh??=buildTerrainMesh(T,materials,api,heights) };
  return api;
}

export function buildTerrainMesh(THREE, materials={}, terrain, heights) {
  if (!terrain) return createVillageTerrain(THREE).buildTerrainMesh(THREE,materials);
  const T = THREE, group = new T.Group(), {registry,field} = terrain;
  group.name = 'Xiangxi';
  group.registry = registry;
  group.terrain = terrain;
  registry.root ??= group;
  const material = (key,color) => materials[key] || new T.MeshStandardMaterial({color});
  const mats = {earth:material('earth',0x615c48), stone:material('stone',0x807c70),
    timber:material('timber',0x70432c), water:material('water',0x244848),tile:material('tile',0x303941)};
  const vec = (x,y,z) => new T.Vector3(x,y,z);
  const vertices = [], ground = [], paving = [], water = [], channel = [];
  for (let k=0;k<heights.length;k++) {
    const i = k%size, j = Math.floor(k/size), x = i/2-65, z = j/2-65;
    vertices.push(x,heights[k],z);
    if (j===0) {
      const center = riverCenterZ(x);
      water.push(x,waterY,center-7.5,x,waterY,center+7.5);
      const a = i*2;
      if (i<size-1) channel.push(a,a+1,a+2,a+2,a+1,a+3);
    }
    if (i===size-1 || j===size-1) continue;
    const paved = (x>=9 && x<13 && z>=-44 && z< -28) || (x>=5 && x<17 && z>=-54 && z< -44)
      || (x>=-13 && x<13 && z>=-11 && z<11);
    (paved?paving:ground).push(k,k+size,k+1,k+1,k+size,k+size+1);
  }
  function sheet(name,positions,indices,mat) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    const uv = [];
    for (let i=0;i<positions.length;i+=3) uv.push(positions[i]/2,positions[i+2]/2);
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo,mat);
    mesh.name = name;
    group.add(mesh);
    const vertex = new T.Vector3();
    registry.register(mesh,{type:name==='water'?'buoyant':'ground',role:name,measure:()=>{
      let worst=0;
      const pos=geo.getAttribute('position');
      for (let i=0;i<pos.count;i++) {
        vertex.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
        worst=Math.max(worst,Math.abs(vertex.x-positions[i*3]),Math.abs(vertex.y-positions[i*3+1]),
          Math.abs(vertex.z-positions[i*3+2]));
      }
      return worst;
    }});
    return mesh;
  }
  const land = sheet('terrain',vertices,ground.concat(paving),[mats.earth,mats.stone]);
  land.geometry.addGroup(0,ground.length,0);
  land.geometry.addGroup(ground.length,paving.length,1);
  // The ramp is a subset of the indexed stone sheet, never a second floor.
  land.userData.walkableSurfaces=['ground','market','ridge','crypt-ramp','crypt'];
  sheet('water',water,channel,mats.water);
  function block(name,mat,x,z,w,d,bottom,y) {
    const m = new T.Mesh(new T.BoxGeometry(w,y-bottom,d),mat);
    m.name = name;
    m.position.set(x,(bottom+y)/2,z);
    group.add(m);
    return m;
  }
  const decks = new Map();
  for (const s of terrain.surfaces) {
    const x = (s.x0+s.x1)/2, z = (s.z0+s.z1)/2, w = s.x1-s.x0, d = s.z1-s.z0;
    const mesh = block(s.id,mats[s.material],x,z,w,d,s.bottom,s.y);
    s.mesh = mesh;
    const joints = [];
    function embedded(o,role,depth) {
      registry.register(o,{type:'ground',role,measure:()=>{
        const box = new T.Box3().setFromObject(o,true);
        const gaps = [];
        for (const a of [box.min.x,box.max.x]) for (const b of [box.min.z,box.max.z])
          gaps.push(Math.max(0,box.min.y+depth-field(a,b).y));
        return gaps;
      }});
    }
    if (s.kind==='bridge') {
      for (const side of [-1,1]) {
        for (const [role,offset,depth] of [['abutment',7.5,1.4],['pier',2.6,.8]]) {
          const cz = z+side*offset;
          const o = block(s.id+'/'+role,mats.stone,x,cz,w-.18,depth,-2.85,s.bottom);
          embedded(o,role,.12);
          joints.push(bearing(o,mesh,vec(x,s.bottom,cz),T));
        }
      }
      decks.set(s.id,mesh);
    } else if (s.kind==='pier') {
      embedded(mesh,'mooring',.1);
      continue;
    } else if (s.bottom>0) {
      const lower = decks.get(s.id.replace(/^([^-]+)-\d+/,'$1-'+(Math.round(s.bottom/.15))));
      joints.push(bearing(lower,mesh,vec(x,s.bottom,z),T));
    }
    decks.set(s.id,mesh);
    registry.register(mesh,joints.length ? {type:'structural',role:s.kind,joints} :
      {type:'ground',role:s.kind,sample:field});
  }
  const cover = buildSupportedStructure({name:'Wind and Rain',x:0,z:20,width:3.5,depth:14,
    bays:4,columnHeight:2.45,support:decks.get('covered-bridge')},terrain,T,mats,registry);
  group.add(cover);
  group.cover = cover;
  return group;
}
