/**
 * Tier2JobFSM
 * Functional Underworld Job FSMs for waiter, chef, builder, vendor, ferryman, and attendant.
 * Integrates evaluateScheduleAt(), priority Interrupt queue, TwoBoneIK carryState,
 * and MultiLevelNavGrid multi-floor pathfinding.
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { evaluateScheduleAt, minutesToPhaseId } from './ScheduleEvaluator.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/npc/Tier2JobFSM',
  phase: 'VS-M2',
  responsibility: 'Execute daily schedules and interrupt task queues for functional Underworld NPCs',
});

export const TIER2_ROLES = Object.freeze([
  'waiter',
  'chef',
  'builder',
  'vendor',
  'ferryman',
  'attendant',
]);

export const ROLE_WORKFLOWS = Object.freeze({
  waiter: Object.freeze([
    Object.freeze({ state: 'SWEEP_HALL', clip: 'clean_sweep_broom', stationKey: 'courtyard', duration: 4.5, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'GREET_GUEST', clip: 'bow_greet_polite', stationKey: 'front_hall', duration: 3.0, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'FETCH_TRAY', clip: 'carry_tray_upper', stationKey: 'kitchen', nextStationKey: 'dining_hall', duration: 4.5, carryState: { mode: 'tray', weight: 1.0 }, upperOverride: 'carry_tray_upper' }),
    Object.freeze({ state: 'SERVE_TABLE', clip: 'place_bowl_on_table', stationKey: 'dining_hall', duration: 2.8, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'CLEAN_TABLE', clip: 'clean_wipe_table', stationKey: 'dining_hall', duration: 3.6, carryState: null, upperOverride: null }),
  ]),
  chef: Object.freeze([
    Object.freeze({ state: 'FETCH_INGREDIENTS', clip: 'pickup_table', stationKey: 'pantry', duration: 3.2, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'CHOP_STATION', clip: 'cook_chop_knife', stationKey: 'chop_table', duration: 4.5, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'GRIND_MORTAR', clip: 'cook_grind_mortar', stationKey: 'mortar_table', duration: 4.5, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'STIR_CAULDRON', clip: 'cook_stir_cauldron', stationKey: 'cauldron', duration: 5.5, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'TASTE_LADLE', clip: 'cook_taste_ladle', stationKey: 'cauldron', duration: 3.0, carryState: null, upperOverride: null }),
  ]),
  builder: Object.freeze([
    Object.freeze({ state: 'CARRY_PLANK', clip: 'build_carry_plank', stationKey: 'lumber_pile', nextStationKey: 'scaffold', duration: 4.5, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'CLIMB_SCAFFOLD', clip: 'walk_stairs_up', stationKey: 'scaffold', duration: 3.5, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'HAMMER_NAIL', clip: 'build_hammer_nail', stationKey: 'upper_scaffold', duration: 5.5, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'REST_TEA', clip: 'idle_shift_weight', stationKey: 'tea_bench', duration: 4.0, carryState: null, upperOverride: null }),
  ]),
  vendor: Object.freeze([
    Object.freeze({ state: 'STOCK_SHELF', clip: 'pickup_table', stationKey: 'stall_back', duration: 3.5, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'TEND_STALL', clip: 'vendor_weigh_abacus', stationKey: 'market_stall', duration: 5.5, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'CALL_CUSTOMER', clip: 'wave_call_customer', stationKey: 'market_stall', duration: 3.0, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'HAGGLE_CHAT', clip: 'talk_calm', stationKey: 'market_stall', duration: 4.5, carryState: null, upperOverride: null }),
  ]),
  ferryman: Object.freeze([
    Object.freeze({ state: 'MOOR_BOAT', clip: 'idle_shift_weight', stationKey: 'river_pier', duration: 3.5, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'ROW_TRANSIT', clip: 'ferry_row_oar', stationKey: 'pier_boat', duration: 6.0, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'DOCK_WAIT', clip: 'idle_look_around', stationKey: 'river_pier', duration: 5.5, carryState: null, upperOverride: null }),
  ]),
  attendant: Object.freeze([
    Object.freeze({ state: 'SWEEP_HALL', clip: 'clean_sweep_broom', stationKey: 'front_hall', duration: 4.5, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'GREET_GUEST', clip: 'bow_greet_polite', stationKey: 'front_hall', duration: 3.5, carryState: null, upperOverride: null }),
    Object.freeze({ state: 'IDLE_ROAM', clip: 'idle_look_around', stationKey: 'courtyard', duration: 4.5, carryState: null, upperOverride: null }),
  ]),
});

const DEFAULT_STATIONS_BY_ROLE = Object.freeze({
  waiter: Object.freeze({
    courtyard: Object.freeze({ x: 0, y: 0, z: 2.0, floorId: 0 }),
    front_hall: Object.freeze({ x: 0, y: 0, z: 6.0, floorId: 0 }),
    kitchen: Object.freeze({ x: -6.5, y: 0, z: -4.5, floorId: 0 }),
    dining_hall: Object.freeze({ x: -3.5, y: 0, z: -1.5, floorId: 0 }),
  }),
  chef: Object.freeze({
    pantry: Object.freeze({ x: -7.5, y: 0, z: -6.0, floorId: 0 }),
    chop_table: Object.freeze({ x: -6.2, y: 0, z: -5.8, floorId: 0 }),
    mortar_table: Object.freeze({ x: -5.5, y: 0, z: -4.8, floorId: 0 }),
    cauldron: Object.freeze({ x: -6.8, y: 0, z: -4.2, floorId: 0 }),
  }),
  builder: Object.freeze({
    lumber_pile: Object.freeze({ x: 5.5, y: 0, z: 3.0, floorId: 0 }),
    scaffold: Object.freeze({ x: 6.5, y: 3.4, z: 1.0, floorId: 1 }),
    upper_scaffold: Object.freeze({ x: 5.5, y: 6.8, z: -2.0, floorId: 2 }),
    tea_bench: Object.freeze({ x: 3.5, y: 0, z: 3.5, floorId: 0 }),
  }),
  vendor: Object.freeze({
    stall_back: Object.freeze({ x: 7.2, y: 0, z: 5.8, floorId: 0 }),
    market_stall: Object.freeze({ x: 6.0, y: 0, z: 5.2, floorId: 0 }),
  }),
  ferryman: Object.freeze({
    river_pier: Object.freeze({ x: -8.5, y: 0, z: 8.5, floorId: 0 }),
    pier_boat: Object.freeze({ x: -9.8, y: 0, z: 9.8, floorId: 0 }),
  }),
  attendant: Object.freeze({
    front_hall: Object.freeze({ x: 1.5, y: 0, z: 5.5, floorId: 0 }),
    courtyard: Object.freeze({ x: 1.0, y: 0, z: 1.0, floorId: 0 }),
  }),
});

function normalizeAngleDiff(a, b) {
  let diff = a - b;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export class Tier2JobFSM {
  constructor(roleOrOptions = 'attendant') {
    const opts = typeof roleOrOptions === 'string'
      ? { role: roleOrOptions }
      : (roleOrOptions || {});

    const rawRole = String(opts.role || 'attendant');
    this.role = TIER2_ROLES.includes(rawRole) ? rawRole : 'attendant';
    this.workflow = Array.isArray(opts.workflow) && opts.workflow.length > 0
      ? opts.workflow
      : (ROLE_WORKFLOWS[this.role] || ROLE_WORKFLOWS.attendant);
    this.navGrid = opts.navGrid || null;
    this.stations = {
      ...(DEFAULT_STATIONS_BY_ROLE[this.role] || DEFAULT_STATIONS_BY_ROLE.attendant),
      ...(opts.stations || {}),
    };

    this.stepIndex = Math.max(0, Number(opts.initialStepIndex ?? 0) | 0) % this.workflow.length;
    this.state = this.workflow[this.stepIndex]?.state || 'IDLE';
    this.stepTimer = 0;
    this.walkSpeed = Math.max(1.2, Math.min(2.4, Number(opts.speed ?? 1.75)));

    this.interruptQueue = [];
    this.activeInterrupt = null;
    this._path = [];
    this._pathIdx = 0;
    this._pathPending = false;
    this._moving = false;
    this._lastSchedulePhaseId = null;
    this._lastScheduleResult = null;
    this._socialLockTimer = 0;
    this._yieldTimer = 0;
    this._yieldDirX = 0;
    this._yieldDirZ = 0;
    this._currentClip = '';
    this._currentUpperClip = null;
    this._lastSlope = 0;
    this._desiredSpeed = 0;
    this.mealsServed = 0;
    this.tasksCompleted = 0;

    this._sampleOut = { y: 0, slope: 0, onStair: false, floorId: 0 };
    this._clampOut = { x: 0, z: 0 };
    this._animContext = { slope: 0 };

    // Initialize or attach to agent wrapper contract
    const firstStation = this._getStationPos(this.workflow[this.stepIndex]?.stationKey);
    const root = opts.root || opts.agent?.root || new THREE.Group();
    if (opts.position) {
      root.position.set(
        Number(opts.position.x) || 0,
        Number(opts.position.y) || 0,
        Number(opts.position.z) || 0
      );
    } else if (!opts.agent?.root) {
      root.position.set(firstStation.x, firstStation.y, firstStation.z);
    }
    if (Number.isFinite(opts.facingYaw)) {
      root.rotation.y = Number(opts.facingYaw);
    } else if (Number.isFinite(firstStation?.facingYaw)) {
      root.rotation.y = Number(firstStation.facingYaw);
    }

    const agentObj = opts.agent || {};
    this.agent = Object.assign(agentObj, {
      id: String(opts.id || agentObj.id || `tier2_${this.role}`),
      tier: 2,
      role: this.role,
      state: this.state,
      root,
      animController: opts.animController ?? agentObj.animController ?? null,
      facial: opts.facial ?? agentObj.facial ?? null,
      ik: opts.ik ?? agentObj.ik ?? null,
      springSolver: opts.springSolver ?? agentObj.springSolver ?? null,
      navFloor: Number(opts.navFloor ?? agentObj.navFloor ?? firstStation.floorId ?? 0) | 0,
      position: root.position,
      velocity: agentObj.velocity || new THREE.Vector3(0, 0, 0),
      socialCooldown: Number(opts.socialCooldown ?? agentObj.socialCooldown ?? 5),
      _fsm: this,
    });

    this._enterStep(this.workflow[this.stepIndex]);
  }

  _getStationPos(stationKey) {
    if (stationKey && this.stations[stationKey]) {
      return this.stations[stationKey];
    }
    const keys = Object.keys(this.stations);
    return keys.length > 0 ? this.stations[keys[0]] : { x: 0, y: 0, z: 0, floorId: 0 };
  }

  enqueueInterrupt(task) {
    if (!task || typeof task !== 'object') return;
    this.interruptQueue.push({
      id: task.id || `int_${Date.now()}_${this.interruptQueue.length}`,
      type: task.type || 'INTERRUPT_TASK',
      priority: Number(task.priority ?? 10),
      targetPos: task.targetPos || null,
      floorId: Number(task.floorId ?? 0) | 0,
      clipName: task.clipName || 'clean_wipe_table',
      duration: Math.max(1.0, Number(task.duration ?? 3.5)),
      carryState: task.carryState || null,
      upperOverride: task.upperOverride || null,
    });
    this.interruptQueue.sort((a, b) => b.priority - a.priority);
  }

  applySchedule(regionId, currentMinutes) {
    const phaseId = minutesToPhaseId(currentMinutes);
    if (this._lastSchedulePhaseId === phaseId) {
      return this._lastScheduleResult;
    }

    const evalRes = evaluateScheduleAt(regionId, currentMinutes, [
      { id: this.agent.id, tier: 2, role: this.role },
    ]);
    this._lastSchedulePhaseId = evalRes.phase.id;
    this._lastScheduleResult = evalRes;

    const npcState = evalRes.npcStates[0];
    if (npcState) {
      const matchIdx = this.workflow.findIndex((s) => s.state === npcState.activity);
      if (matchIdx >= 0 && !this.activeInterrupt) {
        this.stepIndex = matchIdx;
        this._enterStep(this.workflow[matchIdx]);
      }
    }
    return evalRes;
  }

  _isLoopClip(clipName) {
    return (
      clipName !== 'place_bowl_on_table' &&
      clipName !== 'bow_greet_polite' &&
      clipName !== 'cook_taste_ladle' &&
      clipName !== 'wave_call_customer'
    );
  }

  _setBaseClip(clipName, loop = true) {
    const ctrl = this.agent.animController;
    if (!ctrl?.playBase) return;
    const liveBaseClip = typeof ctrl.getBaseClipName === 'function'
      ? ctrl.getBaseClipName()
      : ctrl.getState?.()?.baseClip;
    if (this._currentClip === clipName && (!liveBaseClip || liveBaseClip === clipName)) return;
    this._currentClip = clipName;
    ctrl.playBase(clipName, { fadeSec: 0.22, loop });
  }

  _setCarryAndUpper(step) {
    const ctrl = this.agent.animController;
    if (!ctrl) return;

    if (ctrl.setCarryState) {
      ctrl.setCarryState(step.carryState ? { ...step.carryState } : null);
    }

    if (step.upperOverride && ctrl.setUpperBodyOverride) {
      if (this._currentUpperClip !== step.upperOverride) {
        this._currentUpperClip = step.upperOverride;
        ctrl.setUpperBodyOverride(step.upperOverride, { weight: 1.0, fadeSec: 0.18 });
      }
    } else if (this._currentUpperClip && ctrl.clearUpperBodyOverride) {
      this._currentUpperClip = null;
      ctrl.clearUpperBodyOverride(0.18);
    }
  }

  _enterStep(step) {
    if (!step) return;
    this.state = step.state;
    this.agent.state = step.state;
    this.stepTimer = step.duration;
    this._setCarryAndUpper(step);

    const destKey = step.nextStationKey || step.stationKey;
    const dest = this._getStationPos(destKey);
    const dx = dest.x - this.agent.position.x;
    const dz = dest.z - this.agent.position.z;
    const sameFloor = this.agent.navFloor === (dest.floorId ?? 0);

    if (!sameFloor || dx * dx + dz * dz > 0.65 * 0.65) {
      this._moving = true;
      this._requestMoveTo(dest, dest.floorId ?? 0);
      this._setBaseClip(step.upperOverride ? 'walk_normal' : (step.clip === 'build_carry_plank' ? 'build_carry_plank' : 'walk_normal'), true);
    } else {
      this._moving = false;
      this._path.length = 0;
      this._pathIdx = 0;
      this._setBaseClip(step.clip, step.clip !== 'place_bowl_on_table' && step.clip !== 'bow_greet_polite' && step.clip !== 'cook_taste_ladle' && step.clip !== 'wave_call_customer');
    }
  }

  _requestMoveTo(destPos, destFloorId) {
    if (!this.navGrid) {
      this._path = [{ x: destPos.x, y: destPos.y ?? 0, z: destPos.z, floorId: destFloorId, isStair: false, slope: 0 }];
      this._pathIdx = 0;
      return;
    }

    this._pathPending = true;
    this.navGrid.requestPathAsync(
      this.agent.id,
      this.agent.position,
      destPos,
      {
        startFloor: this.agent.navFloor,
        goalFloor: destFloorId,
        onComplete: (path) => {
          this._pathPending = false;
          if (Array.isArray(path) && path.length > 0) {
            this._path = path;
            this._pathIdx = 0;
          } else {
            this._path = [{ x: destPos.x, y: destPos.y ?? 0, z: destPos.z, floorId: destFloorId, isStair: false, slope: 0 }];
            this._pathIdx = 0;
          }
        },
      }
    );
  }

  update(dt, { worldMinutes = null, regionId = 'RegionNPC25', playerPos = null, skipAnimUpdate = false } = {}) {
    const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));
    const agent = this.agent;

    if (agent.socialCooldown > 0) {
      agent.socialCooldown = Math.max(0, agent.socialCooldown - safeDt);
    }

    if (worldMinutes !== null && worldMinutes !== undefined) {
      this.applySchedule(regionId, worldMinutes);
    }

    // SocialDirector lock
    if (this._socialLockTimer > 0) {
      this._socialLockTimer = Math.max(0, this._socialLockTimer - safeDt);
      agent.velocity.set(0, 0, 0);
      this._desiredSpeed = 0;
      if (!skipAnimUpdate && agent.animController?.update) {
        this._animContext.slope = this._lastSlope;
        agent.animController.update(safeDt, this._animContext);
      }
      return;
    }

    if (this._yieldTimer > 0) {
      this._yieldTimer = Math.max(0, this._yieldTimer - safeDt);
    }

    // Check high-priority interrupt queue if not currently running one
    if (!this.activeInterrupt && this.interruptQueue.length > 0) {
      const nextInt = this.interruptQueue.shift();
      this.activeInterrupt = nextInt;
      this.state = nextInt.type;
      agent.state = nextInt.type;
      this.stepTimer = nextInt.duration;
      this._setCarryAndUpper(nextInt);
      if (nextInt.targetPos) {
        this._moving = true;
        this._requestMoveTo(nextInt.targetPos, nextInt.floorId);
        this._setBaseClip('walk_normal', true);
      } else {
        this._moving = false;
        this._setBaseClip(nextInt.clipName, true);
      }
    }

    const activeTask = this.activeInterrupt || this.workflow[this.stepIndex];

    // Look gently toward player if waiter/vendor greets nearby
    if (playerPos && agent.animController?.setLookTarget) {
      const pdx = playerPos.x - agent.position.x;
      const pdz = playerPos.z - agent.position.z;
      if (pdx * pdx + pdz * pdz <= 2.6 * 2.6) {
        agent.animController.setLookTarget(playerPos);
      } else {
        agent.animController.setLookTarget(null);
      }
    }

    // Follow path if moving
    if (this._moving) {
      if (this._path.length > 0 && this._pathIdx < this._path.length) {
        const wp = this._path[this._pathIdx];
        const yOff = this._yieldTimer > 0 ? this._yieldDirX * 0.65 : 0;
        const zOff = this._yieldTimer > 0 ? this._yieldDirZ * 0.65 : 0;
        const dx = wp.x + yOff - agent.position.x;
        const dz = wp.z + zOff - agent.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.35) {
          agent.navFloor = wp.floorId ?? agent.navFloor;
          this._pathIdx++;
          if (this._pathIdx >= this._path.length) {
            this._moving = false;
            agent.velocity.set(0, 0, 0);
            this._desiredSpeed = 0;
            this._setBaseClip(activeTask.clip || activeTask.clipName, true);
          }
        } else {
          const inv = 1 / dist;
          const vx = dx * inv * this.walkSpeed;
          const vz = dz * inv * this.walkSpeed;
          agent.velocity.set(vx, 0, vz);
          this._desiredSpeed = this.walkSpeed;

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
            this._lastSlope = this._sampleOut.slope;
          } else {
            agent.position.set(nextX, wp.y ?? agent.position.y, nextZ);
            this._lastSlope = wp.slope || 0;
          }

          if (Math.abs(this._lastSlope) > 0.12) {
            this._setBaseClip(this._lastSlope > 0 ? 'walk_stairs_up' : 'walk_stairs_down', true);
          } else if (activeTask.clip === 'build_carry_plank') {
            this._setBaseClip('build_carry_plank', true);
          } else {
            this._setBaseClip('walk_normal', true);
          }

          if (vx * vx + vz * vz > 0.01) {
            const targetYaw = Math.atan2(vx, vz);
            const diff = normalizeAngleDiff(targetYaw, agent.root.rotation.y);
            agent.root.rotation.y += diff * Math.min(1, safeDt * 10);
          }
        }
      } else if (!this._pathPending) {
        // Direct arrival fallback
        this._moving = false;
        agent.velocity.set(0, 0, 0);
        this._desiredSpeed = 0;
        this._setBaseClip(activeTask.clip || activeTask.clipName, true);
      }
    } else {
      // Executing stationary job clip at station
      const stClip = activeTask.clip || activeTask.clipName;
      if (stClip) {
        this._setBaseClip(stClip, this._isLoopClip(stClip));
      }
      const stPos = this._getStationPos(activeTask.stationKey);
      if (Number.isFinite(stPos?.facingYaw)) {
        const diff = normalizeAngleDiff(stPos.facingYaw, agent.root.rotation.y);
        agent.root.rotation.y += diff * Math.min(1, safeDt * 8.5);
      }
      agent.velocity.set(0, 0, 0);
      this._desiredSpeed = 0;
      this.stepTimer -= safeDt;

      if (this.stepTimer <= 0) {
        this.tasksCompleted++;
        if (this.role === 'waiter' && this.state === 'SERVE_TABLE') {
          this.mealsServed++;
        }

        if (this.activeInterrupt) {
          this.activeInterrupt = null;
          this._enterStep(this.workflow[this.stepIndex]);
        } else {
          this.stepIndex = (this.stepIndex + 1) % this.workflow.length;
          this._enterStep(this.workflow[this.stepIndex]);
        }
      }
    }

    if (!skipAnimUpdate && agent.animController?.update) {
      agent.animController.update(safeDt, { slope: this._lastSlope });
    }
  }

  dispose() {
    this.interruptQueue.length = 0;
    this._path.length = 0;
    this.agent.animController?.dispose?.();
  }
}
