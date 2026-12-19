// World-space contact contracts. Keep references outside userData so Three can clone assets.
export const SupportType = Object.freeze(Object.fromEntries(
  'ground surface socket hanging wall structural animated buoyant effect'.split(' ').map(k => [k.toUpperCase(), k])
));
export const EPSILON = .002;

function translateWorld(object, delta, T) {
  const position = object.getWorldPosition(new T.Vector3()).add(delta);
  if (object.parent) object.parent.worldToLocal(position);
  object.position.copy(position);
  object.updateWorldMatrix(true, true);
}

export function groundObject(object, supportY, THREE) {
  object.updateWorldMatrix(true, true);
  const bottom = () => new THREE.Box3().setFromObject(object, true).min.y;
  const delta = supportY - bottom();
  if (!Number.isFinite(delta)) throw Error('INVALID_GROUND_BOUND');
  translateWorld(object, new THREE.Vector3(0, delta, 0), THREE);
  if (Math.abs(bottom() - supportY) > EPSILON) throw Error('GROUND_CONTACT_FAILED');
  return object;
}

function point(T, p) { return new T.Vector3(p.x, p.y, p.z); }
function contactHeight(sample) {
  if (typeof sample === 'number') return sample;
  return sample?.valid === false || sample?.walkable === false ? NaN : sample?.y;
}

// Foot coordinates are local to the final, scaled and rotated asset.
export function groundMultiPoint(object, supportPoints, sampleFn, THREE) {
  const offsets = supportPoints.map(p => {
    const v = object.localToWorld(point(THREE, p));
    return contactHeight(sampleFn(v.x, v.z)) - v.y;
  });
  const lo = Math.min(...offsets), hi = Math.max(...offsets);
  if (!Number.isFinite(lo + hi) || hi - lo > 2 * EPSILON) throw Error('UNEVEN_OR_INVALID_SUPPORT');
  translateWorld(object, new THREE.Vector3(0, (hi + lo) / 2, 0), THREE);
  return object;
}

// Factory constructor returns the actual Object3D so it can be passed straight to Group.add.
export class PlacementAnchor {
  constructor(THREE, support, registry) {
    const anchor = new THREE.Group(), slot = new THREE.Group();
    anchor.name = 'PlacementAnchor';
    slot.name = 'VisualSlot';
    anchor.visualSlot = slot;
    anchor.support = support;
    anchor.userData.noMerge = true;
    anchor.add(slot);
    anchor.replaceVisual = (model, transform) => {
      const previous = slot.children.slice();
      slot.clear().add(model);
      try {
        transform?.(model);
        const origin = anchor.getWorldPosition(new THREE.Vector3());
        const y = support.sample ? contactHeight(support.sample(origin.x, origin.z)) : support.y;
        if (support.points) groundMultiPoint(model, support.points, support.sample, THREE);
        else if (support.solve) support.solve(model, anchor);
        else groundObject(model, y, THREE);
        if (registry ? registry.errorsFor(slot).length : support.validate?.(model, anchor) === false)
          throw Error('INVALID_REPLACEMENT');
      } catch (err) {
        slot.clear();
        for (const child of previous) slot.add(child);
        throw err;
      }
      return model;
    };
    registry?.register(slot, { ...support, subtree: true, visual: true,
      validate: model => support.validate?.(model,anchor) });
    return anchor;
  }
}

export class SupportRegistry {
  constructor(THREE, root = null) {
    this.T = THREE;
    this.root = root;
    this.records = new Map();
  }

  // A subtree is one authored asset. Independent fixtures require their own records.
  register(object, contract) {
    if (!object?.isObject3D || !Object.values(SupportType).includes(contract.type))
      throw TypeError('INVALID_SUPPORT_CONTRACT');
    object.userData.noMerge = true;
    this.records.set(object, contract);
    return object;
  }

  errorsFor(object) {
    const T = this.T, c = this.records.get(object), errors = [];
    const check = gap => {
      if (!Number.isFinite(gap) || Math.abs(gap) > EPSILON) errors.push(gap);
    };
    object.updateWorldMatrix(true, true);
    if (c.measure) {
      for (const gap of [].concat(c.measure(object))) check(gap);
    } else if (c.points) {
      if (!c.points.length || (c.visual && !object.children.length)) return [NaN];
      for (const p of c.points) {
        const v = (c.visual ? object.children[0] : object).localToWorld(point(T, p));
        check(v.y - contactHeight(c.sample(v.x, v.z)));
      }
    } else if (c.sample || c.y != null) {
      const v = object.getWorldPosition(new T.Vector3());
      const y = c.sample ? contactHeight(c.sample(v.x, v.z)) : c.y;
      check(new T.Box3().setFromObject(object, true).min.y - y);
    } else if (!c.joints?.length && c.type !== 'effect') check(NaN);
    for (const j of c.joints || []) {
      const a = object.localToWorld(j.local.clone());
      const b = j.parent.localToWorld(j.at.clone());
      check(a.distanceTo(b));
      if (j.normal && j.normal.clone().transformDirection(object.matrixWorld)
        .dot(j.otherNormal.clone().transformDirection(j.parent.matrixWorld)) > -.999) check(NaN);
    }
    if (c.validate?.(c.visual ? object.children[0] : object) === false) check(NaN);
    return errors;
  }

  validateAll(root = this.root) {
    const seen = new Set(), unregistered = [], unsupported = [], contacts = [], diamonds = [];
    const roles = {};
    const scan = (o, owned = false) => {
      seen.add(o);
      const c = this.records.get(o);
      if (o.isMesh) {
        if (!owned && !c) unregistered.push(o.name || o.uuid);
        if (o.userData.arcadeDiamond || /diamond/i.test(o.name) || o.geometry.type === 'OctahedronGeometry')
          diamonds.push(o.name || o.uuid);
      }
      for (const child of o.children) scan(child, owned || c?.subtree);
    };
    if (root) scan(root);
    else for (const o of this.records.keys()) if (!seen.has(o)) scan(o);
    const supported = new Map();
    const resolves = o => {
      if (supported.has(o)) return supported.get(o);
      supported.set(o, false); // A cycle cannot carry a load.
      const c = this.records.get(o);
      if (!c || !seen.has(o)) return false;
      const joints = c.joints || [];
      const ok = (joints.length || !['structural','hanging','socket','wall'].includes(c.type))
        && joints.every(j => this.records.get(j.parent)?.type !== 'effect' && resolves(j.parent));
      supported.set(o, !!ok);
      return ok;
    };
    for (const [o,c] of this.records) {
      const role = c.role || c.type, name = o.name || o.uuid;
      roles[role] = (roles[role] || 0) + 1;
      if (!resolves(o)) unsupported.push(name);
      for (const gap of this.errorsFor(o)) contacts.push({ name, role, gap });
    }
    return { title: 'VILLAGE SUPPORT VALIDATION', objects: this.records.size, roles,
      unregisteredMeshes: unregistered.length, unsupportedStructures: unsupported.length,
      contactErrors: contacts.length, arcadeDiamonds: diamonds.length,
      ok: !(unregistered.length + unsupported.length + contacts.length + diamonds.length),
      details: { unregistered, unsupported, contacts, diamonds } };
  }
}

// Store both halves of each connection in local space. Subsequent motion is measurable.
export function bearing(parent, child, position, THREE) {
  const local = child.worldToLocal(position.clone()), at = parent.worldToLocal(position.clone());
  const normal = new THREE.Vector3(0,-1,0), otherNormal = normal.clone().negate();
  return { parent, local, at, normal, otherNormal };
}

export function buildSupportedStructure(spec, terrain, THREE, mats = {}, registry = terrain.registry) {
  const T = THREE, { x, z, width = 6, depth = 4, columnHeight = 3.2, bays = 1 } = spec;
  if (!(width>0 && depth>0 && columnHeight>0 && Number.isInteger(bays) && bays>0))
    throw Error('INVALID_STRUCTURE');
  const group = new T.Group();
  group.name = spec.name || 'Pavilion';
  const stone = mats.stone || new T.MeshStandardMaterial({color:0x827970});
  const wood = mats.timber || new T.MeshStandardMaterial({color:0x733421});
  const tile = mats.tile || new T.MeshStandardMaterial({color:0x38434a});
  const sockets = [], hooks = [], rafters = [], columns = [];
  const vec = (a,b,c) => new T.Vector3(a,b,c);
  const top = obj => new T.Box3().setFromObject(obj, true).max.y;
  function part(role, mat, cx, y, cz, w, h, d, supports, slope = 0) {
    const geo = new T.BoxGeometry(w,h,d);
    if (slope) geo.applyMatrix4(new T.Matrix4().makeShear(slope,0,0,0,0,0));
    const o = new T.Mesh(geo,mat);
    o.name = group.name + '/' + role;
    o.position.set(cx,y+h/2,cz);
    group.add(o);
    const joints = supports.map(([parent,p]) => {
      const j=bearing(parent,o,p,T);
      // Sheared rafters and tiles keep their thickness along world Y.
      const parentSlope=parent.userData.pitch||0;
      for (const [mesh,v,pitch,sign] of [[parent,j.at,parentSlope,1],[o,j.local,slope,-1]]) {
        const {width,height,depth}=mesh.geometry.parameters;
        if (Math.abs(v.x)>width/2+EPSILON || Math.abs(v.z)>depth/2+EPSILON ||
            Math.abs(v.y-pitch*v.x-sign*height/2)>EPSILON) throw Error('INVALID_BEARING_SOCKET');
      }
      return j;
    });
    o.userData.pitch=slope;
    registry.register(o, joints.length ? {type:'structural', role, joints} : {
      type:'ground', role, points:[-.25,.25].flatMap(i => [-.25,.25].map(j => vec(i,-h/2,j))),
      sample:terrain.sample
    });
    return o;
  }
  const stack = (role,mat,parent,w,h,d) => {
    const {x,z} = parent.position, y = top(parent);
    return part(role,mat,x,y,z,w,h,d,[[parent,vec(x,y,z)]]);
  };
  for (let i=0;i<=bays;i++) {
    const cz = z + depth * (i/bays - .5);
    const pair = [-1,1].map(sign => {
      const cx = x + sign*width/2, res = terrain.sample(cx,cz);
      if (!res.walkable) throw Error('INVALID_FOUNDATION');
      const slab = spec.support || terrain.surfaces.find(s=>s.id===res.surfaceId)?.mesh;
      if (slab) {
        const box = new T.Box3().setFromObject(slab,true);
        if (Math.abs(box.max.y-res.y)>EPSILON || cx-.28<box.min.x || cx+.28>box.max.x ||
            cz-.28<box.min.z || cz+.28>box.max.z) throw Error('INVALID_BEARING_FOOTPRINT');
      }
      const foot = part('foundation',stone,cx,res.y,cz,.56,.12,.56,
        slab ? [[slab,vec(cx,res.y,cz)]] : []);
      const base = stack('base',stone,foot,.42,.35,.42);
      const col = stack('column',wood,base,.26,columnHeight,.26);
      columns.push(col);
      return col;
    });
    const by = top(pair[0]);
    if (Math.abs(by-top(pair[1])) > EPSILON) throw Error('UNLEVEL_BEAM');
    const beam = part('beam',wood,x,by,cz,width+.64,.3,.28,
      pair.map(o => [o,vec(o.position.x,top(o),cz)]));
    const hook = new T.Object3D();
    hook.name = 'SuspensionHook';
    hook.position.set(width*.32,-.15,0);
    beam.add(hook);
    hooks.push(hook);
    for (const col of pair) {
      const cx = col.position.x, y = top(beam);
      const bracket = part('bracket',wood,cx,y,cz,.58,.4,.46,[[beam,vec(cx,y,cz)]]);
      sockets.push({ parent:bracket, position:vec(cx,top(bracket),cz) });
    }
  }
  const bearingY = sockets[0].position.y;
  if (sockets.some(s => Math.abs(s.position.y-bearingY)>EPSILON)) throw Error('UNLEVEL_ROOF');
  const rise = spec.rise ?? width*.21, span = width/2+.58;
  for (const {parent,position:p} of sockets) {
    const side = Math.sign(p.x-x);
    const rafter = part('rafter',wood,x+side*span/2,bearingY+rise*(1-span/width),p.z,
      span,.16,.2,[[parent,p]],-side*rise*2/width);
    rafters.push(rafter);
  }
  const ridgeY = top(rafters[0]);
  const covers = [-1,1].map(side => {
    const row = rafters.filter(o => (o.position.x-x)*side>0);
    return part('roof',tile,x+side*span/2,ridgeY-rise*span/width,z,span,.12,depth+1,
      row.map(o => [o,vec(o.position.x,o.position.y+.08,o.position.z)]),-side*rise*2/width);
  });
  const capY = top(covers[0]);
  part('ridge',tile,x,capY,z,.24,.18,depth+1,covers.map(o => [o,vec(x,capY,z)]));
  Object.assign(group,{ bearingSockets:sockets, hooks, columns, registry });
  return group;
}

export function attachHangingLantern(beamSocket, dropLen, lanternObj, THREE, registry) {
  const T = THREE, beam = beamSocket.parent;
  const top = lanternObj.getObjectByName('SuspensionTop');
  if (!top || !registry.records.has(beam) || !(dropLen > 0)) throw Error('INVALID_SUSPENSION');
  const pivot = new T.Group();
  beamSocket.add(pivot);
  const cord = new T.Mesh(new T.CylinderGeometry(.012,.012,dropLen,8),
    new T.MeshStandardMaterial({color:0x402618}));
  cord.name = 'Lantern cord';
  cord.position.y = -dropLen/2;
  pivot.add(cord,lanternObj);
  const world = o => o.getWorldPosition(new T.Vector3());
  const bottom = () => cord.localToWorld(new T.Vector3(0,-dropLen/2,0));
  translateWorld(lanternObj,bottom().sub(world(top)),T);
  registry.register(cord,{type:'hanging',role:'cord',joints:[bearing(beam,cord,world(beamSocket),T)],
    measure:()=>cord.localToWorld(new T.Vector3(0,dropLen/2,0)).distanceTo(world(beamSocket))});
  registry.register(lanternObj,{type:'hanging',role:'lantern',subtree:true,
    joints:[bearing(cord,lanternObj,bottom(),T)],measure:()=>bottom().distanceTo(world(top))});
  return pivot;
}
