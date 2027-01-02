/**
 * NPCDirector
 * Unified 3-Tier Autonomous NPC Engine orchestrator (Tier 1 Crowd + Tier 2 Job FSM +
 * Tier 3 Story AI + SocialDirector + MultiLevelNavGrid) within <= 1.5 ms/frame on M1.
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { MultiLevelNavGrid } from '../world/nav/MultiLevelNavGrid.js';
import { Tier1CrowdSystem, SpatialHashGrid } from './Tier1CrowdSystem.js';
import { Tier2JobFSM, TIER2_ROLES } from './Tier2JobFSM.js';
import { Tier3StoryAI } from './Tier3StoryAI.js';
import { SocialDirector } from './SocialDirector.js';
import { evaluateScheduleAt } from './ScheduleEvaluator.js';

export { evaluateScheduleAt };

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/npc/NPCDirector',
  phase: 'VS-M2',
  responsibility: 'Coordinate Tier 1 Crowd, Tier 2 Job FSM, Tier 3 Story AI, and off-screen schedule catch-up',
});

const DEFAULT_MIN_SEPARATION = 0.78;
const CLIP_THRESHOLD = 0.55;
const PERF_HISTORY_LEN = 120;

function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function normalizeAgentContract(raw, tierDefault = 1) {
  const root = raw.root || new THREE.Group();
  if (raw.position && !raw.root) {
    root.position.set(
      Number(raw.position.x) || 0,
      Number(raw.position.y) || 0,
      Number(raw.position.z) || 0
    );
  }
  return Object.assign(raw, {
    id: String(raw.id || `npc_${Math.random().toString(36).slice(2, 8)}`),
    tier: raw.tier === 1 || raw.tier === 2 || raw.tier === 3 ? raw.tier : tierDefault,
    role: String(raw.role || (tierDefault === 1 ? 'crowd' : tierDefault === 3 ? 'story' : 'attendant')),
    state: String(raw.state || 'IDLE_ROAM'),
    root,
    animController: raw.animController ?? null,
    facial: raw.facial ?? null,
    ik: raw.ik ?? null,
    springSolver: raw.springSolver ?? null,
    navFloor: Number(raw.navFloor ?? 0) | 0,
    position: root.position,
    velocity: raw.velocity || new THREE.Vector3(0, 0, 0),
    socialCooldown: Number(raw.socialCooldown ?? 0),
  });
}

export class NPCDirector {
  constructor({
    kernel = null,
    navGrid = null,
    socialDirector = null,
    minSeparation = DEFAULT_MIN_SEPARATION,
    cellSize = 1.5,
  } = {}) {
    this.kernel = kernel;
    this.navGrid = navGrid || new MultiLevelNavGrid();
    this.socialDirector = socialDirector || new SocialDirector();
    this.minSeparation = Math.max(0.45, Number(minSeparation) || DEFAULT_MIN_SEPARATION);

    this.tier1 = new Tier1CrowdSystem({
      navGrid: this.navGrid,
      cellSize,
      minSeparation: this.minSeparation,
    });
    this.tier2List = [];
    this.tier3List = [];
    this.agents = [];

    this.spatialHash = new SpatialHashGrid(cellSize, 128);

    // Pre-allocated scratch buffers (zero per-frame heap churn)
    this._neighborBuf = new Int32Array(64);
    this._clampOut = { x: 0, z: 0 };
    this._sampleOut = { y: 0, slope: 0, onStair: false, floorId: 0 };
    this._camPos = new THREE.Vector3();
    this._probePos = new THREE.Vector3();
    this._frustum = new THREE.Frustum();
    this._projScreenMatrix = new THREE.Matrix4();
    this._tier1Opts = { camera: null, skipSeparation: true, skipAnimUpdate: true };
    this._tier2Opts = { worldMinutes: null, regionId: 'RegionNPC25', playerPos: null, skipAnimUpdate: true };
    this._tier3Opts = { playerPos: null, allAgents: this.agents, skipAnimUpdate: true };
    this._animContext = { distanceToCamera: 0, inFrustum: true, slope: 0 };

    // Telemetry ring buffer
    this._perfSamples = new Float64Array(PERF_HISTORY_LEN);
    this._perfCursor = 0;
    this._perfCount = 0;
    this._perfSortScratch = new Float64Array(PERF_HISTORY_LEN);
    this.lastUpdateMs = 0;
    this.clipViolations = 0;
    this.stuckCount = 0;
    this.watchdogRecoveries = 0;
  }

  _registerAgent(agent) {
    const normalized = normalizeAgentContract(agent, agent.tier || 1);
    normalized._prevX = normalized.position.x;
    normalized._prevZ = normalized.position.z;
    normalized._watchdogTimer = 0;
    normalized._watchdogX = normalized.position.x;
    normalized._watchdogZ = normalized.position.z;
    normalized._watchdogFailStreak = 0;
    normalized._sepDirty = false;
    normalized._lastHeightX = Number.NaN;
    normalized._lastHeightZ = Number.NaN;
    normalized._lastHeightFloor = -999;
    this.agents.push(normalized);
    return normalized;
  }

  spawnRoster(rosterConfig = {}) {
    const cfg = rosterConfig || {};

    if (Array.isArray(cfg.corridors)) {
      for (let i = 0; i < cfg.corridors.length; i++) {
        const c = cfg.corridors[i];
        this.tier1.registerCorridor(c.waypoints || c, { id: c.id, loop: c.loop ?? true });
      }
    }

    if (Array.isArray(cfg.microAnchors)) {
      for (let i = 0; i < cfg.microAnchors.length; i++) {
        this.tier1.registerMicroAnchor(cfg.microAnchors[i]);
      }
    }

    if (Array.isArray(cfg.socialSlots)) {
      this.socialDirector.registerSlots(cfg.socialSlots);
    }

    if (Array.isArray(cfg.agents)) {
      for (let i = 0; i < cfg.agents.length; i++) {
        const desc = cfg.agents[i];
        const tier = Number(desc.tier ?? 1);
        if (tier === 1) {
          const a = this.tier1.addAgent(desc);
          this._registerAgent(a);
        } else if (tier === 2) {
          const fsm = new Tier2JobFSM({ ...desc, navGrid: this.navGrid });
          this.tier2List.push(fsm);
          this._registerAgent(fsm.agent);
        } else {
          const ai = new Tier3StoryAI({ ...desc, navGrid: this.navGrid });
          this.tier3List.push(ai);
          this._registerAgent(ai.agent);
        }
      }
      return this.agents;
    }

    // Spawn Tier 1 (default 15)
    const t1List = Array.isArray(cfg.tier1)
      ? cfg.tier1
      : Array.from({ length: Number(cfg.tier1Count ?? 15) }, (_, i) => ({
          id: `t1_crowd_${i + 1}`,
        }));

    for (let i = 0; i < t1List.length; i++) {
      const a = this.tier1.addAgent(t1List[i]);
      this._registerAgent(a);
    }

    // Spawn Tier 2 (default 7 covering all 5 required roles)
    const defaultT2Roles = ['waiter', 'waiter', 'chef', 'builder', 'builder', 'vendor', 'ferryman'];
    const t2List = Array.isArray(cfg.tier2)
      ? cfg.tier2
      : defaultT2Roles.slice(0, Number(cfg.tier2Count ?? 7)).map((role, i) => ({
          id: `t2_${role}_${i + 1}`,
          role,
        }));

    for (let i = 0; i < t2List.length; i++) {
      const desc = t2List[i];
      const fsm = new Tier2JobFSM({
        ...desc,
        role: TIER2_ROLES.includes(desc.role) ? desc.role : 'attendant',
        navGrid: this.navGrid,
      });
      this.tier2List.push(fsm);
      this._registerAgent(fsm.agent);
    }

    // Spawn Tier 3 (default 3)
    const defaultT3 = [
      { id: 't3_ThoiHanh', role: 'story', emotionState: 'calm', trustToPlayer: 60 },
      { id: 't3_HoHa', role: 'story', emotionState: 'wistful', trustToPlayer: 52 },
      { id: 't3_KhuongNghi', role: 'story', emotionState: 'anxious', trustToPlayer: 40 },
    ];
    const t3List = Array.isArray(cfg.tier3)
      ? cfg.tier3
      : defaultT3.slice(0, Number(cfg.tier3Count ?? 3));

    for (let i = 0; i < t3List.length; i++) {
      const ai = new Tier3StoryAI({
        ...t3List[i],
        navGrid: this.navGrid,
      });
      this.tier3List.push(ai);
      this._registerAgent(ai.agent);
    }

    return this.agents;
  }

  catchUpSchedule(regionId = 'reg_11_inn', currentMinutes = 540, options = {}) {
    const res = evaluateScheduleAt(regionId, currentMinutes, this.agents, options);
    for (let i = 0; i < res.npcStates.length; i++) {
      const st = res.npcStates[i];
      const agent = this.agents[i];
      if (!agent) continue;

      let px = st.position.x;
      let pz = st.position.z;
      let py = st.position.y;
      if (this.navGrid) {
        if (!this.navGrid.isWalkable(px, pz, st.floorId)) {
          const nearest = this.navGrid.getNearestWalkable(px, pz, st.floorId);
          if (nearest) {
            px = nearest.x;
            pz = nearest.z;
            py = nearest.y;
          }
        }
        this.navGrid.sampleHeightAndSlope(px, pz, st.floorId, this._sampleOut);
        py = this._sampleOut.y;
      }

      agent.navFloor = st.floorId;
      agent.position.set(px, py, pz);
      agent._prevX = px;
      agent._prevZ = pz;
      agent._watchdogX = px;
      agent._watchdogZ = pz;
      agent._watchdogTimer = 0;
      agent.state = st.activity;

      if (agent.animController?.setCarryState) {
        agent.animController.setCarryState(st.carryState);
      }
      if (agent.animController?.playBase && st.clipName) {
        agent.animController.playBase(st.clipName, { fadeSec: 0.1, loop: true });
      }
    }
    return res;
  }

  _runUnifiedSeparationAndClamp(safeDt, playerPos) {
    const count = this.agents.length;
    if (count === 0) return;

    const minSep = this.minSeparation;
    const minSepSq = minSep * minSep;
    const rvoRadius = 1.35;
    const rvoRadiusSq = rvoRadius * rvoRadius;
    const clipSq = CLIP_THRESHOLD * CLIP_THRESHOLD;

    for (let i = 0; i < count; i++) {
      this.agents[i]._sepDirty = false;
    }

    // Separate from player first so pairwise passes resolve any secondary crowding
    if (playerPos) {
      const py = playerPos.y;
      for (let i = 0; i < count; i++) {
        const a = this.agents[i];
        if (py === undefined || Math.abs(py - a.position.y) < 2.0) {
          let pdx = a.position.x - playerPos.x;
          if (pdx > minSep || pdx < -minSep) continue;
          let pdz = a.position.z - playerPos.z;
          if (pdz > minSep || pdz < -minSep) continue;
          const pDistSq = pdx * pdx + pdz * pdz;
          if (pDistSq < minSepSq) {
            let pDist = Math.sqrt(pDistSq);
            if (pDist < 1e-4) {
              pdx = 1;
              pdz = 0;
              pDist = 1;
            }
            const push = minSep - pDist;
            a.position.x += (pdx / pDist) * push;
            a.position.z += (pdz / pDist) * push;
            a._sepDirty = true;
          }
        }
      }
    }

    // 3 relaxation passes + per-pass wall clamping prevent chain compression & wall-pinning
    // Early-exit when a pass produces zero adjustments to avoid 3x spatialHash rebuilds in steady play
    let lastPassAdjusted = false;
    for (let pass = 0; pass < 3; pass++) {
      this.spatialHash.clear();
      for (let i = 0; i < count; i++) {
        const a = this.agents[i];
        this.spatialHash.insert(i, a.position.x, a.position.z, a.navFloor);
      }

      let anyAdjusted = false;
      for (let i = 0; i < count; i++) {
        const a = this.agents[i];
        const nCount = this.spatialHash.queryRadius(
          a.position.x,
          a.position.z,
          a.navFloor,
          pass === 0 ? rvoRadius : minSep,
          this._neighborBuf
        );

        for (let k = 0; k < nCount; k++) {
          const j = this._neighborBuf[k];
          if (j <= i) continue;
          const b = this.agents[j];

          let dx = a.position.x - b.position.x;
          let dz = a.position.z - b.position.z;
          let dSq = dx * dx + dz * dz;

          // RVO-lite tangential velocity deflection on first pass
          if (pass === 0 && dSq > 1e-5 && dSq < rvoRadiusSq) {
            const relVx = a.velocity.x - b.velocity.x;
            const relVz = a.velocity.z - b.velocity.z;
            const approach = -(dx * relVx + dz * relVz);
            if (approach > 0) {
              const dist = Math.sqrt(dSq);
              const steer = Math.min(0.45, (rvoRadius - dist) * 0.65) * safeDt;
              const invDist = 1 / dist;
              const tx = -dz * invDist * steer;
              const tz = dx * invDist * steer;
              a.position.x += tx;
              a.position.z += tz;
              b.position.x -= tx;
              b.position.z -= tz;
              dx = a.position.x - b.position.x;
              dz = a.position.z - b.position.z;
              dSq = dx * dx + dz * dz;
              a._sepDirty = true;
              b._sepDirty = true;
              anyAdjusted = true;
            }
          }

          if (dSq < minSepSq) {
            let dist = Math.sqrt(dSq);
            if (dist < 1e-4) {
              const angle = ((i * 1.73 + j * 2.39) % (Math.PI * 2));
              dx = Math.cos(angle);
              dz = Math.sin(angle);
              dist = 1;
            }
            const nx = dx / dist;
            const nz = dz / dist;
            const overlap = minSep - dist;
            const aLocked = a.state === 'SOCIAL_INTERACT' || (a._socialLockTimer || 0) > 0;
            const bLocked = b.state === 'SOCIAL_INTERACT' || (b._socialLockTimer || 0) > 0;
            let weightA = 0.5;
            if (aLocked && !bLocked) weightA = 0.15;
            else if (bLocked && !aLocked) weightA = 0.85;
            else if (a.tier > b.tier) weightA = 0.3;
            else if (b.tier > a.tier) weightA = 0.7;

            a.position.x += nx * overlap * weightA;
            a.position.z += nz * overlap * weightA;
            b.position.x -= nx * overlap * (1 - weightA);
            b.position.z -= nz * overlap * (1 - weightA);
            a._sepDirty = true;
            b._sepDirty = true;
            anyAdjusted = true;
          }
        }
      }

      if (this.navGrid) {
        for (let i = 0; i < count; i++) {
          const a = this.agents[i];
          if (!a._sepDirty) continue;
          this.navGrid.clampToWalkable(a.position.x, a.position.z, a.navFloor, a._prevX, a._prevZ, this._clampOut);
          a.position.x = this._clampOut.x;
          a.position.z = this._clampOut.z;
          a._sepDirty = false;
        }
      }

      lastPassAdjusted = anyAdjusted;
      if (!anyAdjusted) {
        break;
      }
    }

    // Sample floor height & slope only when (x, z, floor) changed
    if (this.navGrid) {
      for (let i = 0; i < count; i++) {
        const a = this.agents[i];
        const px = a.position.x;
        const pz = a.position.z;
        const pf = a.navFloor;
        if (px !== a._lastHeightX || pz !== a._lastHeightZ || pf !== a._lastHeightFloor) {
          this.navGrid.sampleHeightAndSlope(px, pz, pf, this._sampleOut);
          a.position.y = this._sampleOut.y;
          a._lastSlope = this._sampleOut.slope;
          a._lastHeightX = px;
          a._lastHeightZ = pz;
          a._lastHeightFloor = pf;
        }
      }
    }

    // Count remaining clipping violations (< 0.55 m) only if the final pass had to adjust positions
    if (lastPassAdjusted) {
      this.spatialHash.clear();
      for (let i = 0; i < count; i++) {
        const a = this.agents[i];
        this.spatialHash.insert(i, a.position.x, a.position.z, a.navFloor);
      }
      for (let i = 0; i < count; i++) {
        const a = this.agents[i];
        const nCount = this.spatialHash.queryRadius(
          a.position.x,
          a.position.z,
          a.navFloor,
          CLIP_THRESHOLD,
          this._neighborBuf
        );
        for (let k = 0; k < nCount; k++) {
          const j = this._neighborBuf[k];
          if (j <= i) continue;
          const b = this.agents[j];
          const dx = a.position.x - b.position.x;
          const dz = a.position.z - b.position.z;
          if (dx * dx + dz * dz < clipSq) {
            this.clipViolations++;
          }
        }
      }
    }
  }

  _runStuckWatchdog(safeDt) {
    const count = this.agents.length;
    for (let i = 0; i < count; i++) {
      const a = this.agents[i];
      const desired = a._desiredSpeed ?? a._fsm?._desiredSpeed ?? a._storyAI?._desiredSpeed ?? 0;

      if (desired > 0.25 && (a._socialLockTimer || 0) <= 0 && (a._fsm?._socialLockTimer || 0) <= 0 && (a._storyAI?._socialLockTimer || 0) <= 0) {
        a._watchdogTimer += safeDt;
        if (a._watchdogTimer >= 2.0) {
          const wdx = a.position.x - a._watchdogX;
          const wdz = a.position.z - a._watchdogZ;
          if (wdx * wdx + wdz * wdz < 0.0025) {
            this.watchdogRecoveries++;
            a._watchdogFailStreak++;
            if (a._watchdogFailStreak >= 2) {
              this.stuckCount++;
            }
            // Tangential recovery step toward nearest walkable cell
            if (this.navGrid) {
              const near = this.navGrid.getNearestWalkable(
                a.position.x + ((i % 2 === 0 ? 1 : -1) * 0.6),
                a.position.z + ((i % 3 === 0 ? 1 : -1) * 0.6),
                a.navFloor
              );
              if (near) {
                a.position.x = near.x;
                a.position.z = near.z;
              }
            }
            if (a._corridor) {
              a._wpIndex = (a._wpIndex + 1) % a._corridor.waypoints.length;
            }
          } else {
            a._watchdogFailStreak = 0;
          }
          a._watchdogTimer = 0;
          a._watchdogX = a.position.x;
          a._watchdogZ = a.position.z;
        }
      } else {
        a._watchdogTimer = 0;
        a._watchdogX = a.position.x;
        a._watchdogZ = a.position.z;
        a._watchdogFailStreak = 0;
      }

      a._prevX = a.position.x;
      a._prevZ = a.position.z;
    }
  }

  _updateAnimations(safeDt, camera, playerPos = null) {
    let hasCamera = false;
    let hasRefPos = false;
    if (camera && camera.matrixWorldInverse && camera.projectionMatrix) {
      camera.getWorldPosition(this._camPos);
      this._projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      this._frustum.setFromProjectionMatrix(this._projScreenMatrix);
      hasCamera = true;
      hasRefPos = true;
    } else if (camera && camera.position) {
      this._camPos.set(camera.position.x || 0, camera.position.y || 0, camera.position.z || 0);
      hasRefPos = true;
    } else if (playerPos) {
      this._camPos.set(playerPos.x || 0, playerPos.y || 0, playerPos.z || 0);
      hasRefPos = true;
    }

    const count = this.agents.length;
    const animCtx = this._animContext;
    for (let i = 0; i < count; i++) {
      const a = this.agents[i];
      if (!a.animController?.update) continue;
      if (a.root) {
        let hidden = false;
        let curr = a.root;
        while (curr) {
          if (curr.visible === false) {
            hidden = true;
            break;
          }
          curr = curr.parent;
        }
        if (hidden) continue;
      }

      let inFrustum = true;
      if (hasCamera) {
        this._probePos.set(a.position.x, a.position.y + 0.9, a.position.z);
        inFrustum = this._frustum.containsPoint(this._probePos);
      }

      let distanceToCamera = 0;
      if (inFrustum && hasRefPos) {
        const dx = a.position.x - this._camPos.x;
        const dy = a.position.y - this._camPos.y;
        const dz = a.position.z - this._camPos.z;
        const distSq = dx * dx + dy * dy + dz * dz;
        distanceToCamera = distSq > 0 ? Math.sqrt(distSq) : 0;
      }

      animCtx.distanceToCamera = distanceToCamera;
      animCtx.inFrustum = inFrustum;
      animCtx.slope = a._lastSlope || 0;
      a.animController.update(safeDt, animCtx);
    }
  }

  update(dt = 1 / 30, { playerPos = null, camera = null, worldMinutes = null, regionId = 'RegionNPC25' } = {}) {
    const t0 = nowMs();
    const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));

    // Bounded async pathfinding (MAX_ASTAR_PER_FRAME = 2)
    if (this.navGrid?.stepQueue) {
      this.navGrid.stepQueue(2);
    }

    // Tier 1 Crowd
    this._tier1Opts.camera = camera;
    this.tier1.update(safeDt, this._tier1Opts);

    // Tier 2 Job FSMs
    const t2Opts = this._tier2Opts;
    t2Opts.worldMinutes = worldMinutes;
    t2Opts.regionId = regionId;
    t2Opts.playerPos = playerPos;
    for (let i = 0; i < this.tier2List.length; i++) {
      this.tier2List[i].update(safeDt, t2Opts);
    }

    // Tier 3 Story AIs
    const t3Opts = this._tier3Opts;
    t3Opts.playerPos = playerPos;
    t3Opts.allAgents = this.agents;
    for (let i = 0; i < this.tier3List.length; i++) {
      this.tier3List[i].update(safeDt, t3Opts);
    }

    // Social interactions & corridor yielding
    this.socialDirector.update(safeDt, this.agents);

    // Unified SpatialHash separation + RVO-lite + wall clamping
    this._runUnifiedSeparationAndClamp(safeDt, playerPos);

    // 2.0 s stuck-watchdog recovery
    this._runStuckWatchdog(safeDt);

    // Unified layered animation + LOD decimation pass
    this._updateAnimations(safeDt, camera, playerPos);

    const elapsedMs = Math.max(0, nowMs() - t0);
    this.lastUpdateMs = elapsedMs;
    this._perfSamples[this._perfCursor] = elapsedMs;
    this._perfCursor = (this._perfCursor + 1) % PERF_HISTORY_LEN;
    if (this._perfCount < PERF_HISTORY_LEN) this._perfCount++;
  }

  getMetrics() {
    let tier1 = 0;
    let tier2 = 0;
    let tier3 = 0;
    for (let i = 0; i < this.agents.length; i++) {
      const t = this.agents[i].tier;
      if (t === 1) tier1++;
      else if (t === 2) tier2++;
      else if (t === 3) tier3++;
    }

    let sum = 0;
    const n = this._perfCount;
    for (let i = 0; i < n; i++) {
      sum += this._perfSamples[i];
      this._perfSortScratch[i] = this._perfSamples[i];
    }
    const avgUpdateMs = n > 0 ? sum / n : 0;

    let p95UpdateMs = 0;
    if (n > 0) {
      const view = this._perfSortScratch.subarray(0, n);
      view.sort();
      const idx = Math.min(n - 1, Math.floor(n * 0.95));
      p95UpdateMs = view[idx];
    }

    return {
      totalNpcs: this.agents.length,
      tierCounts: { tier1, tier2, tier3 },
      lastUpdateMs: Number(this.lastUpdateMs.toFixed(4)),
      avgUpdateMs: Number(avgUpdateMs.toFixed(4)),
      p95UpdateMs: Number(p95UpdateMs.toFixed(4)),
      socialSessionCount: this.socialDirector.sessionCount,
      clipViolations: this.clipViolations,
      stuckCount: this.stuckCount,
    };
  }

  dispose() {
    for (let i = 0; i < this.agents.length; i++) {
      const agent = this.agents[i];
      agent.animController?.dispose?.();
      if (agent.root && agent.root.parent) {
        agent.root.parent.remove(agent.root);
      }
    }
    this.tier1.dispose();
    for (let i = 0; i < this.tier2List.length; i++) {
      this.tier2List[i].dispose();
    }
    for (let i = 0; i < this.tier3List.length; i++) {
      this.tier3List[i].dispose();
    }
    this.tier2List.length = 0;
    this.tier3List.length = 0;
    this.agents.length = 0;
    this.socialDirector?.dispose?.();
    this.navGrid?.clearQueue?.();
    this.spatialHash.clear();
  }
}
