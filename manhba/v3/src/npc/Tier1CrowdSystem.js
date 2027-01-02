/**
 * Tier1CrowdSystem & SpatialHashGrid
 * Manages 15-35 background crowd NPCs following multi-floor corridor splines
 * with lateral lane offsets, micro-activity anchors (4-10 s pauses as IDLE_ROAM),
 * zero-allocation O(1) spatial hash avoidance, and animation LOD decimation.
 */

import * as THREE from '../../vendor/three/three.module.min.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/npc/Tier1CrowdSystem',
  phase: 'VS-M2',
  responsibility: 'Spline corridor crowd locomotion, micro-activity anchors, and O(1) spatial hash avoidance',
});

const HASH_TABLE_SIZE = 1024;
const HASH_MASK = HASH_TABLE_SIZE - 1;

export class SpatialHashGrid {
  constructor(cellSize = 1.5, initialCapacity = 128) {
    this.cellSize = Math.max(0.25, Number(cellSize) || 1.5);
    this.invCellSize = 1 / this.cellSize;

    this._head = new Int32Array(HASH_TABLE_SIZE);
    this._headEpoch = new Uint32Array(HASH_TABLE_SIZE);
    this._epoch = 1;

    this._capacity = Math.max(32, initialCapacity | 0);
    this._next = new Int32Array(this._capacity);
    this._agentFloor = new Int32Array(this._capacity);
    this._agentX = new Float32Array(this._capacity);
    this._agentZ = new Float32Array(this._capacity);
  }

  _ensureCapacity(index) {
    if (index < this._capacity) return;
    let nextCap = this._capacity;
    while (nextCap <= index) nextCap *= 2;

    const oldNext = this._next;
    const oldFloor = this._agentFloor;
    const oldX = this._agentX;
    const oldZ = this._agentZ;

    this._next = new Int32Array(nextCap);
    this._agentFloor = new Int32Array(nextCap);
    this._agentX = new Float32Array(nextCap);
    this._agentZ = new Float32Array(nextCap);

    this._next.set(oldNext);
    this._agentFloor.set(oldFloor);
    this._agentX.set(oldX);
    this._agentZ.set(oldZ);
    this._capacity = nextCap;
  }

  clear() {
    this._epoch = (this._epoch + 1) >>> 0;
    if (this._epoch === 0) {
      this._headEpoch.fill(0);
      this._epoch = 1;
    }
  }

  _hash(cx, cz, floorId) {
    const h = (Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663) ^ Math.imul(floorId + 17, 83492791)) >>> 0;
    return h & HASH_MASK;
  }

  insert(agentIndex, x, z, floorId = 0) {
    this._ensureCapacity(agentIndex);
    const cx = Math.floor(x * this.invCellSize);
    const cz = Math.floor(z * this.invCellSize);
    const bucket = this._hash(cx, cz, floorId);

    this._agentFloor[agentIndex] = floorId;
    this._agentX[agentIndex] = x;
    this._agentZ[agentIndex] = z;

    if (this._headEpoch[bucket] !== this._epoch) {
      this._headEpoch[bucket] = this._epoch;
      this._next[agentIndex] = -1;
    } else {
      this._next[agentIndex] = this._head[bucket];
    }
    this._head[bucket] = agentIndex;
  }

  queryRadius(x, z, floorId, radius, outIndices, maxResults = outIndices.length) {
    const minCx = Math.floor((x - radius) * this.invCellSize);
    const maxCx = Math.floor((x + radius) * this.invCellSize);
    const minCz = Math.floor((z - radius) * this.invCellSize);
    const maxCz = Math.floor((z + radius) * this.invCellSize);
    const rSq = radius * radius;
    const epoch = this._epoch;
    let count = 0;

    for (let cz = minCz; cz <= maxCz; cz++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const bucket = this._hash(cx, cz, floorId);
        if (this._headEpoch[bucket] !== epoch) continue;
        let cur = this._head[bucket];
        while (cur !== -1) {
          if (this._agentFloor[cur] === floorId) {
            const dx = this._agentX[cur] - x;
            const dz = this._agentZ[cur] - z;
            if (dx * dx + dz * dz <= rSq) {
              outIndices[count++] = cur;
              if (count >= maxResults) return count;
            }
          }
          cur = this._next[cur];
        }
      }
    }
    return count;
  }
}

function seededUnit(seed) {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967295;
}

function normalizeAngleDiff(a, b) {
  let diff = a - b;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export class Tier1CrowdSystem {
  constructor({
    navGrid = null,
    cellSize = 1.5,
    minSeparation = 0.78,
  } = {}) {
    this.navGrid = navGrid;
    this.minSeparation = Math.max(0.4, Number(minSeparation) || 0.78);
    this.spatialHash = new SpatialHashGrid(cellSize, 128);
    this.agents = [];
    this.corridors = [];
    this.microAnchors = [];

    // Scratch structures (zero per-frame heap churn)
    this._neighborBuf = new Int32Array(64);
    this._sampleOut = { y: 0, slope: 0, onStair: false, floorId: 0 };
    this._clampOut = { x: 0, z: 0 };
    this._camPos = new THREE.Vector3();
    this._frustum = new THREE.Frustum();
    this._projScreenMatrix = new THREE.Matrix4();
    this._probePos = new THREE.Vector3();
    this._animContext = { distanceToCamera: 0, inFrustum: true, slope: 0 };
  }

  registerCorridor(waypoints, { id = null, loop = true } = {}) {
    if (!Array.isArray(waypoints) || waypoints.length < 2) return null;
    const normalized = waypoints.map((wp) => ({
      x: Number(wp.x ?? wp[0] ?? 0),
      y: Number(wp.y ?? wp[1] ?? 0),
      z: Number(wp.z ?? wp[2] ?? 0),
      floorId: Number(wp.floorId ?? 0) | 0,
      anchor: Boolean(wp.anchor),
      pauseMin: Number(wp.pauseMin ?? 4.0),
      pauseMax: Number(wp.pauseMax ?? 10.0),
      clipName: wp.clipName || 'idle_look_around',
    }));
    const corridor = {
      id: id || `corridor_${this.corridors.length}`,
      waypoints: normalized,
      loop: Boolean(loop),
    };
    this.corridors.push(corridor);
    return corridor;
  }

  registerMicroAnchor(anchor) {
    if (!anchor) return null;
    const item = {
      id: anchor.id || `micro_${this.microAnchors.length}`,
      x: Number(anchor.x || 0),
      y: Number(anchor.y || 0),
      z: Number(anchor.z || 0),
      floorId: Number(anchor.floorId ?? 0) | 0,
      lookAt: anchor.lookAt ? { x: Number(anchor.lookAt.x || 0), z: Number(anchor.lookAt.z || 0) } : null,
      pauseMin: Math.max(4.0, Number(anchor.pauseMin ?? 4.0)),
      pauseMax: Math.min(10.0, Math.max(4.0, Number(anchor.pauseMax ?? 10.0))),
      clipName: anchor.clipName || 'idle_look_around',
      occupiedBy: null,
    };
    this.microAnchors.push(item);
    return item;
  }

  addAgent(descriptor = {}) {
    const idx = this.agents.length;
    const seed = idx + 1 + (descriptor.id ? descriptor.id.length * 131 : 0);
    const corridor = descriptor.corridor || this.corridors[idx % Math.max(1, this.corridors.length)] || {
      id: 'default_loop',
      loop: true,
      waypoints: [
        { x: -6, y: 0, z: -4, floorId: 0, anchor: true, pauseMin: 4.5, pauseMax: 7.5 },
        { x: 6, y: 0, z: -4, floorId: 0, anchor: false },
        { x: 6, y: 0, z: 4, floorId: 0, anchor: true, pauseMin: 5.0, pauseMax: 9.0 },
        { x: -6, y: 0, z: 4, floorId: 0, anchor: false },
      ],
    };

    const wpCount = corridor.waypoints.length;
    const startWpIdx = Number.isFinite(descriptor.waypointIdx)
      ? descriptor.waypointIdx % wpCount
      : idx % wpCount;
    const startWp = corridor.waypoints[startWpIdx];

    const laneOffset = Number.isFinite(descriptor.laneOffset)
      ? Math.max(-0.65, Math.min(0.65, descriptor.laneOffset))
      : (seededUnit(seed * 7) * 2 - 1) * 0.65;
    const speed = Number.isFinite(descriptor.speed)
      ? Math.max(1.4, Math.min(2.4, descriptor.speed))
      : 1.4 + seededUnit(seed * 13) * 1.0;

    const root = descriptor.root || new THREE.Group();
    const startX = Number(descriptor.position?.x ?? startWp.x);
    const startY = Number(descriptor.position?.y ?? startWp.y);
    const startZ = Number(descriptor.position?.z ?? startWp.z);
    root.position.set(startX, startY, startZ);

    const agent = {
      id: String(descriptor.id || `tier1_crowd_${idx}`),
      tier: 1,
      role: String(descriptor.role || 'crowd'),
      state: 'WALK_CROWD',
      root,
      animController: descriptor.animController || null,
      facial: descriptor.facial || null,
      ik: descriptor.ik || null,
      springSolver: descriptor.springSolver || null,
      navFloor: Number(descriptor.navFloor ?? startWp.floorId ?? 0) | 0,
      position: root.position,
      velocity: new THREE.Vector3(0, 0, 0),
      socialCooldown: Number(descriptor.socialCooldown ?? (seededUnit(seed * 19) * 8)),

      // Internal Tier1 crowd fields
      _corridor: corridor,
      _wpIndex: (startWpIdx + 1) % wpCount,
      _wpDir: 1,
      _laneOffset: laneOffset,
      _speed: speed,
      _pauseTimer: 0,
      _pauseAnchor: null,
      _socialLockTimer: 0,
      _yieldTimer: 0,
      _yieldDirX: 0,
      _yieldDirZ: 0,
      _desiredSpeed: speed,
      _currentClip: '',
      _rngState: (seed * 2654435761) >>> 0,
      _lastSlope: 0,
    };

    if (agent.animController?.playBase) {
      agent.animController.playBase('walk_normal', { fadeSec: 0.15, loop: true });
      agent._currentClip = 'walk_normal';
    }

    this.agents.push(agent);
    return agent;
  }

  _nextRand(agent) {
    let x = agent._rngState || 123456789;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    agent._rngState = x >>> 0;
    return agent._rngState / 4294967295;
  }

  _setClip(agent, clipName, loop = true) {
    const ctrl = agent.animController;
    if (!ctrl?.playBase) return;
    const liveBaseClip = typeof ctrl.getBaseClipName === 'function'
      ? ctrl.getBaseClipName()
      : ctrl.getState?.()?.baseClip;
    if (agent._currentClip === clipName && (!liveBaseClip || liveBaseClip === clipName)) return;
    agent._currentClip = clipName;
    ctrl.playBase(clipName, { fadeSec: 0.22, loop });
  }

  update(dt, { camera = null, skipSeparation = false, skipAnimUpdate = false } = {}) {
    const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));
    const count = this.agents.length;
    if (count === 0) return;

    // 1. Move along corridor splines / micro-anchors
    for (let i = 0; i < count; i++) {
      const agent = this.agents[i];
      if (agent.socialCooldown > 0) {
        agent.socialCooldown = Math.max(0, agent.socialCooldown - safeDt);
      }

      // SocialDirector lock handling
      if (agent._socialLockTimer > 0) {
        agent._socialLockTimer = Math.max(0, agent._socialLockTimer - safeDt);
        agent.velocity.set(0, 0, 0);
        agent._desiredSpeed = 0;
        continue;
      }

      if (agent._yieldTimer > 0) {
        agent._yieldTimer = Math.max(0, agent._yieldTimer - safeDt);
      }

      // Paused at a micro-activity anchor -> expose IDLE_ROAM for SocialDirector
      if (agent._pauseTimer > 0) {
        agent._pauseTimer -= safeDt;
        agent.state = 'IDLE_ROAM';
        agent.velocity.set(0, 0, 0);
        agent._desiredSpeed = 0;
        const pauseClip = agent._pauseAnchor?.clipName || 'idle_look_around';
        this._setClip(agent, pauseClip, true);

        if (agent._pauseAnchor?.lookAt) {
          const lx = agent._pauseAnchor.lookAt.x - agent.position.x;
          const lz = agent._pauseAnchor.lookAt.z - agent.position.z;
          if (lx * lx + lz * lz > 0.01) {
            const targetYaw = Math.atan2(lx, lz);
            const diff = normalizeAngleDiff(targetYaw, agent.root.rotation.y);
            agent.root.rotation.y += diff * Math.min(1, safeDt * 6);
          }
        }

        if (agent._pauseTimer <= 0) {
          if (agent._pauseAnchor && agent._pauseAnchor.occupiedBy === agent.id) {
            agent._pauseAnchor.occupiedBy = null;
          }
          agent._pauseAnchor = null;
          agent.state = 'WALK_CROWD';
        }
        continue;
      }

      const corridor = agent._corridor;
      const wps = corridor.waypoints;
      const targetWp = wps[agent._wpIndex];

      // Compute segment tangent for lateral lane offset
      const prevIdx = (agent._wpIndex - agent._wpDir + wps.length) % wps.length;
      const prevWp = wps[prevIdx];
      let segDx = targetWp.x - prevWp.x;
      let segDz = targetWp.z - prevWp.z;
      const segLen = Math.hypot(segDx, segDz);
      let perpX = 0;
      let perpZ = 0;
      if (segLen > 1e-4) {
        segDx /= segLen;
        segDz /= segLen;
        perpX = -segDz;
        perpZ = segDx;
      }

      const goalX = targetWp.x + perpX * agent._laneOffset + (agent._yieldTimer > 0 ? agent._yieldDirX * 0.75 : 0);
      const goalZ = targetWp.z + perpZ * agent._laneOffset + (agent._yieldTimer > 0 ? agent._yieldDirZ * 0.75 : 0);

      const dx = goalX - agent.position.x;
      const dz = goalZ - agent.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.45) {
        agent.navFloor = targetWp.floorId;

        // Check micro-activity anchor pause (4-10 s)
        let triggeredPause = false;
        if (targetWp.anchor) {
          const minP = Math.max(4.0, targetWp.pauseMin || 4.0);
          const maxP = Math.min(10.0, Math.max(minP, targetWp.pauseMax || 9.0));
          agent._pauseTimer = minP + this._nextRand(agent) * (maxP - minP);
          agent._pauseAnchor = targetWp;
          agent.state = 'IDLE_ROAM';
          triggeredPause = true;
        } else if (this.microAnchors.length > 0) {
          for (let a = 0; a < this.microAnchors.length; a++) {
            const anc = this.microAnchors[a];
            if (anc.floorId !== agent.navFloor || anc.occupiedBy) continue;
            const adx = anc.x - agent.position.x;
            const adz = anc.z - agent.position.z;
            if (adx * adx + adz * adz <= 2.4 * 2.4 && this._nextRand(agent) < 0.45) {
              anc.occupiedBy = agent.id;
              agent._pauseTimer = anc.pauseMin + this._nextRand(agent) * (anc.pauseMax - anc.pauseMin);
              agent._pauseAnchor = anc;
              agent.state = 'IDLE_ROAM';
              triggeredPause = true;
              break;
            }
          }
        }

        // Advance waypoint
        if (corridor.loop) {
          agent._wpIndex = (agent._wpIndex + 1) % wps.length;
        } else {
          const next = agent._wpIndex + agent._wpDir;
          if (next >= wps.length || next < 0) {
            agent._wpDir = -agent._wpDir;
          }
          agent._wpIndex += agent._wpDir;
        }

        if (triggeredPause) {
          agent.velocity.set(0, 0, 0);
          agent._desiredSpeed = 0;
          continue;
        }
      }

      const invDist = dist > 1e-4 ? 1 / dist : 0;
      const vx = dx * invDist * agent._speed;
      const vz = dz * invDist * agent._speed;
      agent.velocity.set(vx, 0, vz);
      agent._desiredSpeed = agent._speed;
      agent.state = 'WALK_CROWD';

      const prevX = agent.position.x;
      const prevZ = agent.position.z;
      let nextX = prevX + vx * safeDt;
      let nextZ = prevZ + vz * safeDt;

      if (this.navGrid) {
        this.navGrid.clampToWalkable(nextX, nextZ, agent.navFloor, prevX, prevZ, this._clampOut);
        nextX = this._clampOut.x;
        nextZ = this._clampOut.z;
        this.navGrid.sampleHeightAndSlope(nextX, nextZ, agent.navFloor, this._sampleOut);
        agent.position.set(nextX, this._sampleOut.y, nextZ);
        agent._lastSlope = this._sampleOut.slope;
      } else {
        agent.position.set(nextX, targetWp.y, nextZ);
        agent._lastSlope = 0;
      }

      if (Math.abs(agent._lastSlope) > 0.12) {
        this._setClip(agent, agent._lastSlope > 0 ? 'walk_stairs_up' : 'walk_stairs_down', true);
      } else {
        this._setClip(agent, agent._speed < 1.65 ? 'walk_slow' : 'walk_normal', true);
      }

      if (vx * vx + vz * vz > 0.02) {
        const targetYaw = Math.atan2(vx, vz);
        const diff = normalizeAngleDiff(targetYaw, agent.root.rotation.y);
        agent.root.rotation.y += diff * Math.min(1, safeDt * 10);
      }
    }

    // 2. Standalone spatial-hash collision avoidance when not run by NPCDirector
    if (!skipSeparation && count > 1) {
      this.spatialHash.clear();
      for (let i = 0; i < count; i++) {
        const a = this.agents[i];
        this.spatialHash.insert(i, a.position.x, a.position.z, a.navFloor);
      }

      const sep = this.minSeparation;
      const sepSq = sep * sep;
      for (let i = 0; i < count; i++) {
        const a = this.agents[i];
        const nCount = this.spatialHash.queryRadius(
          a.position.x,
          a.position.z,
          a.navFloor,
          sep * 1.35,
          this._neighborBuf
        );

        for (let k = 0; k < nCount; k++) {
          const j = this._neighborBuf[k];
          if (j <= i) continue;
          const b = this.agents[j];
          let dx = a.position.x - b.position.x;
          let dz = a.position.z - b.position.z;
          let dSq = dx * dx + dz * dz;
          if (dSq < sepSq) {
            let dist = Math.sqrt(dSq);
            if (dist < 1e-4) {
              dx = 1;
              dz = 0;
              dist = 1;
            }
            const push = (sep - dist) * 0.5;
            const nx = dx / dist;
            const nz = dz / dist;
            const ax = a.position.x + nx * push;
            const az = a.position.z + nz * push;
            const bx = b.position.x - nx * push;
            const bz = b.position.z - nz * push;

            if (this.navGrid) {
              this.navGrid.clampToWalkable(ax, az, a.navFloor, a.position.x, a.position.z, this._clampOut);
              a.position.x = this._clampOut.x;
              a.position.z = this._clampOut.z;
              this.navGrid.clampToWalkable(bx, bz, b.navFloor, b.position.x, b.position.z, this._clampOut);
              b.position.x = this._clampOut.x;
              b.position.z = this._clampOut.z;
            } else {
              a.position.x = ax;
              a.position.z = az;
              b.position.x = bx;
              b.position.z = bz;
            }
          }
        }
      }
    }

    // 3. Animation update with LOD decimation + frustum check
    if (!skipAnimUpdate) {
      let hasCamera = false;
      if (camera && camera.matrixWorldInverse && camera.projectionMatrix) {
        camera.getWorldPosition(this._camPos);
        this._projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        this._frustum.setFromProjectionMatrix(this._projScreenMatrix);
        hasCamera = true;
      }

      for (let i = 0; i < count; i++) {
        const a = this.agents[i];
        if (!a.animController?.update) continue;
        let distanceToCamera = 0;
        let inFrustum = true;
        if (hasCamera) {
          const dx = a.position.x - this._camPos.x;
          const dy = a.position.y - this._camPos.y;
          const dz = a.position.z - this._camPos.z;
          distanceToCamera = Math.sqrt(dx * dx + dy * dy + dz * dz);
          this._probePos.set(a.position.x, a.position.y + 0.9, a.position.z);
          inFrustum = this._frustum.containsPoint(this._probePos);
        }
        const ctx = this._animContext;
        ctx.distanceToCamera = distanceToCamera;
        ctx.inFrustum = inFrustum;
        ctx.slope = a._lastSlope || 0;
        a.animController.update(safeDt, ctx);
      }
    }
  }

  dispose() {
    for (let i = 0; i < this.agents.length; i++) {
      this.agents[i].animController?.dispose?.();
    }
    this.agents.length = 0;
    this.corridors.length = 0;
    this.microAnchors.length = 0;
    this.spatialHash.clear();
  }
}
