/**
 * ConstructionManager
 * Physical 3D construction pipeline using InstancedMesh bamboo scaffolding,
 * Tier2JobFSM builder NPC descending-priority interrupt dispatch
 * (CARRY_PLANK 30 -> CLIMB_SCAFFOLD 20 -> HAMMER_NAIL 10),
 * 3 visual morphology milestones (framing_33pct -> roofing_75pct -> complete),
 * and compound/InnSimulation stage progression.
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { evaluateScheduleAt } from '../npc/ScheduleEvaluator.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/inn/ConstructionManager',
  phase: 'VS-M3',
  responsibility: '3D bamboo scaffolding, builder NPC interrupt dispatch, and compound stage construction progression',
});

export const CONSTRUCTION_PROJECTS = Object.freeze({
  job_restore_stage2: Object.freeze({
    jobId: 'job_restore_stage2',
    zoneId: 'inn_dining_hall',
    titleKey: 'reno_job_restore_stage2',
    targetStage: 2,
    cost: Object.freeze({
      coin: 45,
      materials: Object.freeze({ agedTimber: 8, bluestone: 4, celadonTile: 4, spiritSilk: 0 }),
    }),
    durationMinutes: 360,
    capacityDelta: 0,
    tableDelta: 0,
    reputationDelta: 15,
    unlockedRecipes: Object.freeze(['soup_wangchuan_lotus', 'soup_noctilucent_tea']),
    scaffoldBounds: Object.freeze({ minX: -25.0, maxX: -11.0, minY: 0.35, maxY: 4.20, minZ: -1.0, maxZ: 11.0 }),
  }),
  job_build_west_balcony: Object.freeze({
    jobId: 'job_build_west_balcony',
    zoneId: 'inn_upper_room',
    titleKey: 'reno_job_build_west_balcony',
    targetStage: 3,
    cost: Object.freeze({
      coin: 65,
      materials: Object.freeze({ agedTimber: 8, bluestone: 0, celadonTile: 0, spiritSilk: 4 }),
    }),
    durationMinutes: 480,
    capacityDelta: 1,
    tableDelta: 1,
    reputationDelta: 20,
    unlockedRecipes: Object.freeze(['soup_memory_echo']),
    scaffoldBounds: Object.freeze({ minX: -26.2, maxX: -22.5, minY: 0.10, maxY: 7.80, minZ: -14.5, maxZ: -4.5 }),
  }),
  job_expand_stage3: Object.freeze({
    jobId: 'job_expand_stage3',
    zoneId: 'inn_archive',
    titleKey: 'reno_job_expand_stage3',
    targetStage: 3,
    cost: Object.freeze({
      coin: 90,
      materials: Object.freeze({ agedTimber: 12, bluestone: 6, celadonTile: 4, spiritSilk: 2 }),
    }),
    durationMinutes: 600,
    capacityDelta: 1,
    tableDelta: 1,
    reputationDelta: 25,
    unlockedRecipes: Object.freeze(['soup_memory_echo', 'soup_dream_herb']),
    scaffoldBounds: Object.freeze({ minX: -5.5, maxX: 5.5, minY: 4.80, maxY: 11.0, minZ: -23.0, maxZ: -12.0 }),
  }),
  job_grand_stage4: Object.freeze({
    jobId: 'job_grand_stage4',
    zoneId: 'inn_courtyard',
    titleKey: 'reno_job_grand_stage4',
    targetStage: 4,
    cost: Object.freeze({
      coin: 150,
      materials: Object.freeze({ agedTimber: 16, bluestone: 10, celadonTile: 8, spiritSilk: 6 }),
    }),
    durationMinutes: 720,
    capacityDelta: 2,
    tableDelta: 2,
    reputationDelta: 40,
    unlockedRecipes: Object.freeze(['soup_dream_herb']),
    scaffoldBounds: Object.freeze({ minX: -6.0, maxX: 6.0, minY: 0.0, maxY: 6.0, minZ: -6.0, maxZ: 6.0 }),
  }),
});

export function progressToPhase(progressPct) {
  if (progressPct >= 100) return 'complete';
  if (progressPct >= 34) return 'roofing_75pct';
  return 'framing_33pct';
}

export class ConstructionManager {
  constructor({
    scene = null,
    compound = null,
    innSimulation = null,
    npcDirector = null,
    navGrid = null,
    scope = null,
    eventBus = null,
    builderStations = null,
  } = {}) {
    this.scene = scene;
    this.compound = compound;
    this.innSimulation = innSimulation;
    this.npcDirector = npcDirector;
    this.navGrid = navGrid;
    this.scope = scope;
    this.eventBus = eventBus;
    this.builderStations = builderStations || {
      lumber_pile: { x: -16.5, y: 0.10, z: -21.0, floorId: 0 },
      scaffold: { x: -24.0, y: 0.10, z: -9.5, floorId: 0 },
      upper_scaffold: { x: -25.0, y: 4.50, z: -9.5, floorId: 1 },
      tea_bench: { x: -4.0, y: 0.0, z: 4.0, floorId: 0 },
    };

    this.activeJobs = new Map();
    this.completedJobIds = [];
    this._scaffoldMeshes = new Map();
    this._lastWorldMinutes = null;
    this._dummy = new THREE.Object3D();

    if (this.innSimulation && typeof this.innSimulation.attachConstructionManager === 'function') {
      this.innSimulation.attachConstructionManager(this);
    }
  }

  _emit(eventName, payload) {
    this.eventBus?.emit?.(eventName, payload);
  }

  _buildScaffoldMesh(project) {
    const b = project.scaffoldBounds || { minX: -26, maxX: -22, minY: 0.1, maxY: 7.5, minZ: -14, maxZ: -5 };
    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const spanX = Math.max(1.5, b.maxX - b.minX);
    const spanZ = Math.max(1.5, b.maxZ - b.minZ);
    const height = Math.max(2.5, b.maxY - b.minY);

    const group = new THREE.Group();
    group.name = `BambooScaffoldingMesh_${project.jobId}`;

    // Instanced bamboo poles (vertical uprights + horizontal ledgers + diagonal braces)
    const poleGeo = new THREE.CylinderGeometry(0.055, 0.065, 1.0, 6);
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0xa6894c,
      roughness: 0.72,
      metalness: 0.04,
    });

    const cols = 3;
    const rows = 3;
    const tiers = 2;
    const maxInstances = cols * rows + tiers * 8 + 6;
    const inst = new THREE.InstancedMesh(poleGeo, poleMat, maxInstances);
    inst.name = `BambooPoles_${project.jobId}`;
    inst.castShadow = true;
    inst.receiveShadow = true;

    let idx = 0;
    const dummy = this._dummy;

    // Vertical bamboo poles
    for (let ix = 0; ix < cols; ix++) {
      const px = b.minX + (spanX * ix) / (cols - 1);
      for (let iz = 0; iz < rows; iz++) {
        if (ix === 1 && iz === 1) continue;
        const pz = b.minZ + (spanZ * iz) / (rows - 1);
        dummy.position.set(px, b.minY + height * 0.5, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, height, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(idx++, dummy.matrix);
      }
    }

    // Horizontal bamboo ledgers per tier
    for (let t = 1; t <= tiers; t++) {
      const ty = b.minY + (height * t) / (tiers + 0.3);
      for (const pz of [b.minZ, b.maxZ]) {
        dummy.position.set(cx, ty, pz);
        dummy.rotation.set(0, 0, Math.PI * 0.5);
        dummy.scale.set(0.85, spanX, 0.85);
        dummy.updateMatrix();
        inst.setMatrixAt(idx++, dummy.matrix);
      }
      for (const px of [b.minX, b.maxX]) {
        dummy.position.set(px, ty, cz);
        dummy.rotation.set(Math.PI * 0.5, 0, 0);
        dummy.scale.set(0.85, spanZ, 0.85);
        dummy.updateMatrix();
        inst.setMatrixAt(idx++, dummy.matrix);
      }
    }

    // Diagonal cross-braces
    for (let d = 0; d < 2; d++) {
      const pz = d === 0 ? b.minZ : b.maxZ;
      dummy.position.set(cx, b.minY + height * 0.45, pz);
      dummy.rotation.set(0, 0, 0.52);
      dummy.scale.set(0.75, Math.hypot(spanX, height * 0.7), 0.75);
      dummy.updateMatrix();
      inst.setMatrixAt(idx++, dummy.matrix);
    }

    inst.count = idx;
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);

    // Dust cloth wrap (revealed at roofing_75pct milestone)
    const clothGeo = new THREE.BoxGeometry(spanX * 0.92, height * 0.42, 0.04);
    const clothMat = new THREE.MeshStandardMaterial({
      color: 0xd9cfb8,
      roughness: 0.9,
      transparent: true,
      opacity: 0.72,
    });
    const clothMesh = new THREE.Mesh(clothGeo, clothMat);
    clothMesh.position.set(cx, b.minY + height * 0.65, b.minZ);
    clothMesh.visible = false;
    group.add(clothMesh);

    // Stacked timber pile at base
    const timberGeo = new THREE.BoxGeometry(1.2, 0.36, 0.65);
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x6b4428, roughness: 0.75 });
    const timberPile = new THREE.Mesh(timberGeo, timberMat);
    timberPile.position.set(b.minX + 0.8, b.minY + 0.18, b.maxZ - 0.6);
    group.add(timberPile);

    group.userData = {
      jobId: project.jobId,
      clothMesh,
      instancedPoles: inst,
      timberPile,
    };

    if (this.scene) {
      this.scene.add(group);
    }
    if (this.scope && typeof this.scope.trackObject3D === 'function') {
      this.scope.trackObject3D(group);
    }

    return group;
  }

  _disposeScaffoldMesh(jobId) {
    const group = this._scaffoldMeshes.get(jobId);
    if (!group) return;
    this._scaffoldMeshes.delete(jobId);
    if (group.parent) {
      group.parent.remove(group);
    }
    group.traverse((node) => {
      if (node.geometry) node.geometry.dispose();
      if (Array.isArray(node.material)) {
        for (const m of node.material) m.dispose();
      } else if (node.material) {
        node.material.dispose();
      }
      if (node !== group && typeof node.dispose === 'function') {
        node.dispose();
      }
    });
  }

  _updateScaffoldVisuals(job) {
    const group = this._scaffoldMeshes.get(job.jobId);
    if (!group) return;
    const { clothMesh } = group.userData;
    if (clothMesh) {
      clothMesh.visible = job.phase === 'roofing_75pct';
    }
  }

  _getBuilderFsms() {
    const list = this.npcDirector?.tier2List || [];
    return list.filter((fsm) => fsm && fsm.role === 'builder');
  }

  _dispatchBuilderNpc(job) {
    const builders = this._getBuilderFsms();
    if (builders.length === 0) return 0;

    const stations = this.builderStations || {};
    const lumberPos = stations.lumber_pile || { x: -16.5, y: 0.10, z: -21.0, floorId: 0 };
    const scaffoldPos = stations.scaffold || { x: -24.0, y: 0.10, z: -9.5, floorId: 0 };
    const upperPos = stations.upper_scaffold || { x: -25.0, y: 4.50, z: -9.5, floorId: 1 };

    let dispatched = 0;
    for (const fsm of builders) {
      if (typeof fsm.enqueueInterrupt !== 'function') continue;
      if (fsm.interruptQueue.length > 0) continue;

      // Descending priority ensures CARRY_PLANK (30) -> CLIMB_SCAFFOLD (20) -> HAMMER_NAIL (10)
      fsm.enqueueInterrupt({
        id: `${job.jobId}_plank_${Date.now()}`,
        type: 'CARRY_PLANK',
        priority: 30,
        targetPos: { x: lumberPos.x, y: lumberPos.y, z: lumberPos.z },
        floorId: lumberPos.floorId ?? 0,
        clipName: 'build_carry_plank',
        duration: 4.0,
      });
      fsm.enqueueInterrupt({
        id: `${job.jobId}_climb_${Date.now()}`,
        type: 'CLIMB_SCAFFOLD',
        priority: 20,
        targetPos: { x: scaffoldPos.x, y: scaffoldPos.y, z: scaffoldPos.z },
        floorId: scaffoldPos.floorId ?? 0,
        clipName: 'walk_stairs_up',
        duration: 3.5,
      });
      fsm.enqueueInterrupt({
        id: `${job.jobId}_hammer_${Date.now()}`,
        type: 'HAMMER_NAIL',
        priority: 10,
        targetPos: { x: upperPos.x, y: upperPos.y, z: upperPos.z },
        floorId: upperPos.floorId ?? 1,
        clipName: 'build_hammer_nail',
        duration: 5.5,
      });
      dispatched++;
    }
    return dispatched;
  }

  startProject(jobId, currentMinutes = 480) {
    const project = CONSTRUCTION_PROJECTS[jobId];
    if (!project) {
      return { started: false, reason: 'UNKNOWN_PROJECT', jobId };
    }
    if (this.activeJobs.has(jobId)) {
      return { started: false, reason: 'ALREADY_ACTIVE', job: this.activeJobs.get(jobId) };
    }
    if (this.completedJobIds.includes(jobId)) {
      return { started: false, reason: 'ALREADY_COMPLETED', jobId };
    }

    if (this.innSimulation && !this.innSimulation.spend(project.cost)) {
      return { started: false, reason: 'INSUFFICIENT_RESOURCES', jobId };
    }

    const job = {
      jobId: project.jobId,
      zoneId: project.zoneId,
      targetStage: project.targetStage,
      cost: project.cost,
      startedMinute: currentMinutes,
      durationMinutes: project.durationMinutes,
      elapsedMinutes: 0,
      progressPct: 0,
      phase: 'framing_33pct',
      capacityDelta: project.capacityDelta,
      tableDelta: project.tableDelta,
      reputationDelta: project.reputationDelta || 0,
      unlockedRecipes: [...project.unlockedRecipes],
      assignedArtisans: 1,
    };

    this.activeJobs.set(jobId, job);

    const scaffoldGroup = this._buildScaffoldMesh(project);
    this._scaffoldMeshes.set(jobId, scaffoldGroup);
    this._updateScaffoldVisuals(job);

    const dispatchedCount = this._dispatchBuilderNpc(job);
    job.assignedArtisans = Math.max(1, dispatchedCount);

    this._emit('construction:started', {
      jobId: job.jobId,
      zoneId: job.zoneId,
      targetStage: job.targetStage,
      progressPct: 0,
      phase: job.phase,
      assignedArtisans: job.assignedArtisans,
    });

    this._emit('construction:progress', {
      jobId: job.jobId,
      zoneId: job.zoneId,
      targetStage: job.targetStage,
      progressPct: 0,
      phase: job.phase,
    });

    this.innSimulation?.syncConstructionState?.(this.exportState());
    this.innSimulation?.saveToStore?.('auto');

    return { started: true, job };
  }

  finishProject(jobId) {
    const job = this.activeJobs.get(jobId);
    if (!job) return null;

    job.elapsedMinutes = job.durationMinutes;
    job.progressPct = 100;
    job.phase = 'complete';

    this.activeJobs.delete(jobId);
    if (!this.completedJobIds.includes(jobId)) {
      this.completedJobIds.push(jobId);
    }

    this._disposeScaffoldMesh(jobId);

    if (this.compound && typeof this.compound.setStage === 'function') {
      this.compound.setStage(job.targetStage);
    }
    if (this.innSimulation && typeof this.innSimulation.onConstructionComplete === 'function') {
      this.innSimulation.onConstructionComplete(job);
    }

    const completedPayload = {
      jobId: job.jobId,
      zoneId: job.zoneId,
      targetStage: job.targetStage,
      progressPct: 100,
      phase: 'complete',
      capacityDelta: job.capacityDelta,
      tableDelta: job.tableDelta,
      unlockedRecipes: [...job.unlockedRecipes],
    };

    this._emit('construction:progress', completedPayload);
    this._emit('construction:completed', completedPayload);
    this.innSimulation?.syncConstructionState?.(this.exportState());
    this.innSimulation?.saveToStore?.('auto');
    return completedPayload;
  }

  completeNow(jobId) {
    if (!this.activeJobs.has(jobId)) {
      const started = this.startProject(jobId);
      if (!started.started) return null;
    }
    return this.finishProject(jobId);
  }

  advanceTime(deltaMinutes = 0) {
    const delta = Math.max(0, Number(deltaMinutes) || 0);
    if (delta <= 0 || this.activeJobs.size === 0) return [];

    const finished = [];
    let anyUpdated = false;
    for (const job of [...this.activeJobs.values()]) {
      const prevElapsed = job.elapsedMinutes;
      job.elapsedMinutes = Math.min(job.durationMinutes, job.elapsedMinutes + delta);
      if (job.elapsedMinutes !== prevElapsed) anyUpdated = true;
      const nextPct = Math.min(100, Math.round((job.elapsedMinutes / job.durationMinutes) * 100));
      const nextPhase = progressToPhase(nextPct);
      const changed = nextPct !== job.progressPct || nextPhase !== job.phase;
      job.progressPct = nextPct;
      job.phase = nextPhase;

      if (nextPct >= 100) {
        const res = this.finishProject(job.jobId);
        if (res) finished.push(res);
      } else {
        this._updateScaffoldVisuals(job);
        if (changed) {
          this._emit('construction:progress', {
            jobId: job.jobId,
            zoneId: job.zoneId,
            targetStage: job.targetStage,
            progressPct: job.progressPct,
            phase: job.phase,
          });
        }
      }
    }
    if (anyUpdated && finished.length === 0) {
      this.innSimulation?.syncConstructionState?.(this.exportState());
      this.innSimulation?.saveToStore?.('auto');
    }
    return finished;
  }

  update(dt = 0, worldMinutes = null) {
    if (this.activeJobs.size === 0) {
      if (Number.isFinite(worldMinutes)) {
        this._lastWorldMinutes = worldMinutes;
      }
      return;
    }

    let deltaMin = 0;
    if (Number.isFinite(worldMinutes) && Number.isFinite(this._lastWorldMinutes)) {
      const diff = worldMinutes - this._lastWorldMinutes;
      deltaMin = diff >= 0 ? diff : (1440 - this._lastWorldMinutes + worldMinutes);
      this._lastWorldMinutes = worldMinutes;
    } else {
      if (Number.isFinite(worldMinutes)) {
        this._lastWorldMinutes = worldMinutes;
      }
      deltaMin = Math.max(0, Number(dt) || 0) * 4.0;
    }

    if (deltaMin > 0) {
      this.advanceTime(deltaMin);
    }

    // Keep builder NPCs looping carry -> climb -> hammer while projects remain active
    for (const job of this.activeJobs.values()) {
      const builders = this._getBuilderFsms();
      for (const fsm of builders) {
        if (!fsm.activeInterrupt && fsm.interruptQueue.length === 0) {
          this._dispatchBuilderNpc(job);
        }
      }
    }
  }

  applyCatchUp(elapsedMinutes = 0, options = {}) {
    const mins = Math.max(0, Number(elapsedMinutes) || 0);
    if (mins <= 0) return { completed: [], scheduleProgressDelta: 0 };

    const scheduleEval = evaluateScheduleAt(
      options.regionId || 'reg_11_inn',
      (options.startMinutes ?? 480) + mins,
      [{ id: 'builder_catchup', tier: 2, role: 'builder' }],
      { prevMinutes: options.startMinutes ?? 480 }
    );

    const completed = this.advanceTime(mins);
    return {
      completed,
      scheduleProgressDelta: scheduleEval.renovationProgressDelta,
    };
  }

  exportState() {
    return {
      activeConstructions: [...this.activeJobs.values()].map((j) => ({
        jobId: j.jobId,
        zoneId: j.zoneId,
        targetStage: j.targetStage,
        startedMinute: j.startedMinute,
        durationMinutes: j.durationMinutes,
        elapsedMinutes: j.elapsedMinutes,
        progressPct: j.progressPct,
        phase: j.phase,
        capacityDelta: j.capacityDelta,
        tableDelta: j.tableDelta,
        reputationDelta: j.reputationDelta || 0,
        unlockedRecipes: Array.isArray(j.unlockedRecipes) ? [...j.unlockedRecipes] : [],
        assignedArtisans: j.assignedArtisans || 1,
      })),
      completedConstructionIds: [...this.completedJobIds],
    };
  }

  hydrateState(saved) {
    if (!saved || typeof saved !== 'object') return this;
    const src = saved.innEstate && typeof saved.innEstate === 'object' ? saved.innEstate : saved;
    const rawCompleted = Array.isArray(src.completedConstructionIds)
      ? src.completedConstructionIds
      : (Array.isArray(src.completedJobIds) ? src.completedJobIds : []);
    const rawActive = Array.isArray(src.activeConstructions)
      ? src.activeConstructions
      : (Array.isArray(src.activeJobs) ? src.activeJobs : []);

    for (const jobId of [...this._scaffoldMeshes.keys()]) {
      this._disposeScaffoldMesh(jobId);
    }
    this.activeJobs.clear();
    this.completedJobIds = Array.from(new Set(rawCompleted.filter((id) => typeof id === 'string' && id.length > 0)));

    for (const rawJob of rawActive) {
      if (!rawJob || typeof rawJob !== 'object' || !rawJob.jobId) continue;
      if (this.completedJobIds.includes(rawJob.jobId)) continue;
      const project = CONSTRUCTION_PROJECTS[rawJob.jobId];
      if (!project) continue;

      const durationMinutes = Math.max(1, Number(rawJob.durationMinutes || project.durationMinutes));
      const elapsedMinutes = Math.max(0, Math.min(durationMinutes, Number(rawJob.elapsedMinutes || 0)));
      const progressPct = Math.min(100, Math.round((elapsedMinutes / durationMinutes) * 100));
      const phase = progressToPhase(progressPct);

      const job = {
        jobId: project.jobId,
        zoneId: rawJob.zoneId || project.zoneId,
        targetStage: Number(rawJob.targetStage || project.targetStage),
        cost: project.cost,
        startedMinute: Number(rawJob.startedMinute ?? 480),
        durationMinutes,
        elapsedMinutes,
        progressPct,
        phase,
        capacityDelta: Number(rawJob.capacityDelta ?? project.capacityDelta),
        tableDelta: Number(rawJob.tableDelta ?? project.tableDelta),
        reputationDelta: Number(rawJob.reputationDelta ?? project.reputationDelta ?? 0),
        unlockedRecipes: Array.isArray(rawJob.unlockedRecipes)
          ? [...rawJob.unlockedRecipes]
          : [...project.unlockedRecipes],
        assignedArtisans: Math.max(1, Number(rawJob.assignedArtisans || 1)),
      };

      this.activeJobs.set(job.jobId, job);
      if (this.scene) {
        const scaffoldGroup = this._buildScaffoldMesh(project);
        this._scaffoldMeshes.set(job.jobId, scaffoldGroup);
        this._updateScaffoldVisuals(job);
      }
      this._dispatchBuilderNpc(job);
    }

    if (this.compound && typeof this.compound.setStage === 'function') {
      const stage = this.innSimulation?.compoundStage || 1;
      this.compound.setStage(stage);
    }

    return this;
  }

  getActiveJobs() {
    return [...this.activeJobs.values()].map((j) => ({
      ...j,
      hasScaffoldMesh: this._scaffoldMeshes.has(j.jobId),
    }));
  }

  getState() {
    return {
      activeJobs: this.getActiveJobs(),
      completedJobIds: [...this.completedJobIds],
      scaffoldCount: this._scaffoldMeshes.size,
    };
  }

  dispose() {
    for (const jobId of [...this._scaffoldMeshes.keys()]) {
      this._disposeScaffoldMesh(jobId);
    }
    this.activeJobs.clear();
  }
}
