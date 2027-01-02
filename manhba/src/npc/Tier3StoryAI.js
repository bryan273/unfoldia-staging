/**
 * Tier3StoryAI
 * Story & Mythological NPC AI with emotionState, trustToPlayer, knownFacts,
 * preferredSpots contention patience, player proximity reaction (<= 2.8 m),
 * and async multi-level pathfinding.
 */

import * as THREE from '../../vendor/three/three.module.min.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/npc/Tier3StoryAI',
  phase: 'VS-M2',
  responsibility: 'Story NPC state vector, preferred spots, player reaction, and async navigation',
});

export const STORY_EMOTIONS = Object.freeze([
  'calm',
  'wistful',
  'anxious',
  'angry',
  'relieved',
]);

export const EMOTION_EXPRESSION_MAP = Object.freeze({
  calm: 'gentle',
  wistful: 'sad',
  anxious: 'anxious',
  angry: 'angry',
  relieved: 'relieved',
});

function normalizeAngleDiff(a, b) {
  let diff = a - b;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export class Tier3StoryAI {
  constructor(options = {}) {
    const opts = options || {};
    this.navGrid = opts.navGrid || null;
    this.walkSpeed = Math.max(1.1, Math.min(2.2, Number(opts.speed ?? 1.55)));

    this.emotionState = STORY_EMOTIONS.includes(opts.emotionState) ? opts.emotionState : 'calm';
    this.trustToPlayer = Math.max(0, Math.min(100, Number(opts.trustToPlayer ?? 50)));
    this.knownFacts = new Set(Array.isArray(opts.knownFacts) ? opts.knownFacts : []);

    const defaultSpot = {
      id: 'window_table',
      position: { x: -4.5, y: 0, z: -2.0 },
      floorId: 0,
      waitSpot: { x: -2.5, y: 0, z: -1.5, floorId: 0 },
      state: 'DINING',
      clipName: 'idle_look_around',
    };

    const rawSpots = Array.isArray(opts.preferredSpots) && opts.preferredSpots.length > 0
      ? opts.preferredSpots
      : [defaultSpot];

    this.preferredSpots = rawSpots.map((s, idx) => ({
      id: String(s.id || `spot_${idx}`),
      position: {
        x: Number(s.position?.x ?? s.x ?? 0),
        y: Number(s.position?.y ?? s.y ?? 0),
        z: Number(s.position?.z ?? s.z ?? 0),
      },
      floorId: Number(s.floorId ?? 0) | 0,
      waitSpot: s.waitSpot
        ? {
            x: Number(s.waitSpot.x ?? 0),
            y: Number(s.waitSpot.y ?? 0),
            z: Number(s.waitSpot.z ?? 0),
            floorId: Number(s.waitSpot.floorId ?? s.floorId ?? 0) | 0,
          }
        : null,
      state: String(s.state || 'IDLE_ROAM'),
      clipName: String(s.clipName || 'idle_look_around'),
    }));

    this.activeSpotIndex = 0;
    this.waitingForSpot = false;
    this._spotDwellTimer = 8.0 + (opts.initialDwellOffset || 0);
    this._path = [];
    this._pathIdx = 0;
    this._pathPending = false;
    this._moving = false;
    this._socialLockTimer = 0;
    this._yieldTimer = 0;
    this._yieldDirX = 0;
    this._yieldDirZ = 0;
    this._desiredSpeed = 0;
    this._currentClip = '';
    this._lastSlope = 0;

    // Player reaction state
    this._playerReactedCooldown = 0;
    this._playerReactionLock = 0;
    this._isLookingAtPlayer = false;
    this._lastExpression = '';

    this._sampleOut = { y: 0, slope: 0, onStair: false, floorId: 0 };
    this._clampOut = { x: 0, z: 0 };
    this._animContext = { slope: 0 };

    const firstSpot = this.preferredSpots[0];
    const root = opts.root || opts.agent?.root || new THREE.Group();
    if (opts.position) {
      root.position.set(
        Number(opts.position.x) || 0,
        Number(opts.position.y) || 0,
        Number(opts.position.z) || 0
      );
    } else if (!opts.agent?.root) {
      root.position.set(firstSpot.position.x, firstSpot.position.y, firstSpot.position.z);
    }

    const agentObj = opts.agent || {};
    this.agent = Object.assign(agentObj, {
      id: String(opts.id || agentObj.id || 'tier3_story'),
      tier: 3,
      role: String(opts.role || agentObj.role || 'story'),
      state: firstSpot.state,
      root,
      animController: opts.animController ?? agentObj.animController ?? null,
      facial: opts.facial ?? agentObj.facial ?? null,
      ik: opts.ik ?? agentObj.ik ?? null,
      springSolver: opts.springSolver ?? agentObj.springSolver ?? null,
      navFloor: Number(opts.navFloor ?? agentObj.navFloor ?? firstSpot.floorId ?? 0) | 0,
      position: root.position,
      velocity: agentObj.velocity || new THREE.Vector3(0, 0, 0),
      socialCooldown: Number(opts.socialCooldown ?? agentObj.socialCooldown ?? 6),
      _storyAI: this,
    });

    this.setEmotionState(this.emotionState);
    this._setBaseClip(firstSpot.clipName, true);
  }

  setEmotionState(emotion, intensity = 1.0) {
    if (STORY_EMOTIONS.includes(emotion)) {
      this.emotionState = emotion;
    }
    const expr = EMOTION_EXPRESSION_MAP[this.emotionState] || 'gentle';
    if (this._lastExpression !== expr && this.agent.facial?.setExpression) {
      this._lastExpression = expr;
      this.agent.facial.setExpression(expr, intensity);
    }
  }

  addKnownFact(factId) {
    if (factId) this.knownFacts.add(String(factId));
  }

  hasKnownFact(factId) {
    return this.knownFacts.has(String(factId));
  }

  adjustTrust(delta) {
    this.trustToPlayer = Math.max(0, Math.min(100, this.trustToPlayer + (Number(delta) || 0)));
    return this.trustToPlayer;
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

  _isSpotOccupied(spot, allAgents) {
    if (!Array.isArray(allAgents) || allAgents.length === 0) return false;
    for (let i = 0; i < allAgents.length; i++) {
      const other = allAgents[i];
      if (!other || other.id === this.agent.id || other.navFloor !== spot.floorId) continue;
      const dx = other.position.x - spot.position.x;
      const dz = other.position.z - spot.position.z;
      if (dx * dx + dz * dz < 0.72 * 0.72) {
        return true;
      }
    }
    return false;
  }

  _requestMoveTo(destPos, destFloorId) {
    if (!this.navGrid) {
      this._path = [{ x: destPos.x, y: destPos.y ?? 0, z: destPos.z, floorId: destFloorId, isStair: false, slope: 0 }];
      this._pathIdx = 0;
      this._moving = true;
      return;
    }

    this._pathPending = true;
    this._moving = true;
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

  _handlePlayerProximity(safeDt, playerPos) {
    const agent = this.agent;
    if (!playerPos) {
      if (this._isLookingAtPlayer) {
        this._isLookingAtPlayer = false;
        agent.animController?.setLookTarget?.(null);
      }
      return false;
    }

    const dx = playerPos.x - agent.position.x;
    const dy = (playerPos.y ?? agent.position.y) - agent.position.y;
    const dz = playerPos.z - agent.position.z;
    const distSq = dx * dx + dz * dz;
    const sameFloorish = Math.abs(dy) < 2.0;

    if (sameFloorish && distSq <= 2.8 * 2.8) {
      this._isLookingAtPlayer = true;
      agent.animController?.setLookTarget?.(playerPos);

      // Update facial expression according to emotionState
      const expr = EMOTION_EXPRESSION_MAP[this.emotionState] || 'gentle';
      agent.facial?.setExpression?.(expr, 1.0);

      // Trigger bow/reaction clip when player enters proximity
      if (this._playerReactedCooldown <= 0) {
        this._playerReactedCooldown = 14.0;
        this._playerReactionLock = 1.4;
        const reactClip = (this.emotionState === 'anxious' || this.trustToPlayer < 25)
          ? 'react_surprised_stepback'
          : 'bow_greet_polite';
        this._setBaseClip(reactClip, false);
        agent.state = 'PLAYER_REACT';
      }

      // Face player smoothly during reaction
      if (distSq > 0.04) {
        const targetYaw = Math.atan2(dx, dz);
        const diff = normalizeAngleDiff(targetYaw, agent.root.rotation.y);
        agent.root.rotation.y += diff * Math.min(1, safeDt * 7);
      }

      // Yield path cleanly if player gets very close (< 1.35 m)
      if (distSq < 1.35 * 1.35) {
        const dist = Math.max(0.05, Math.sqrt(distSq));
        // Step laterally perpendicular to player vector
        const perpX = -dz / dist;
        const perpZ = dx / dist;
        const step = 0.85 * safeDt;
        const nextX = agent.position.x + perpX * step;
        const nextZ = agent.position.z + perpZ * step;
        if (this.navGrid) {
          this.navGrid.clampToWalkable(nextX, nextZ, agent.navFloor, agent.position.x, agent.position.z, this._clampOut);
          agent.position.x = this._clampOut.x;
          agent.position.z = this._clampOut.z;
        } else {
          agent.position.x = nextX;
          agent.position.z = nextZ;
        }
      }

      return this._playerReactionLock > 0;
    } else if (this._isLookingAtPlayer && distSq > 3.2 * 3.2) {
      this._isLookingAtPlayer = false;
      agent.animController?.setLookTarget?.(null);
    }

    return false;
  }

  update(dt, { playerPos = null, allAgents = null, skipAnimUpdate = false } = {}) {
    const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));
    const agent = this.agent;

    if (agent.socialCooldown > 0) {
      agent.socialCooldown = Math.max(0, agent.socialCooldown - safeDt);
    }
    if (this._playerReactedCooldown > 0) {
      this._playerReactedCooldown = Math.max(0, this._playerReactedCooldown - safeDt);
    }
    if (this._playerReactionLock > 0) {
      this._playerReactionLock = Math.max(0, this._playerReactionLock - safeDt);
    }
    if (this._yieldTimer > 0) {
      this._yieldTimer = Math.max(0, this._yieldTimer - safeDt);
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

    const reactingToPlayer = this._handlePlayerProximity(safeDt, playerPos);
    if (reactingToPlayer) {
      agent.velocity.set(0, 0, 0);
      this._desiredSpeed = 0;
      if (!skipAnimUpdate && agent.animController?.update) {
        this._animContext.slope = this._lastSlope;
        agent.animController.update(safeDt, this._animContext);
      }
      return;
    }

    const spot = this.preferredSpots[this.activeSpotIndex] || this.preferredSpots[0];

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
            agent.state = this.waitingForSpot ? 'IDLE_ROAM' : spot.state;
            this._setBaseClip(this.waitingForSpot ? 'idle_look_around' : spot.clipName, true);
          }
        } else {
          const inv = 1 / dist;
          const vx = dx * inv * this.walkSpeed;
          const vz = dz * inv * this.walkSpeed;
          agent.velocity.set(vx, 0, vz);
          this._desiredSpeed = this.walkSpeed;
          agent.state = 'WALK_STORY';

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
          } else {
            this._setBaseClip('walk_slow', true);
          }

          if (vx * vx + vz * vz > 0.01) {
            const targetYaw = Math.atan2(vx, vz);
            const diff = normalizeAngleDiff(targetYaw, agent.root.rotation.y);
            agent.root.rotation.y += diff * Math.min(1, safeDt * 9);
          }
        }
      } else if (!this._pathPending) {
        this._moving = false;
        agent.velocity.set(0, 0, 0);
        this._desiredSpeed = 0;
      }
    } else {
      agent.velocity.set(0, 0, 0);
      this._desiredSpeed = 0;

      // If waiting for preferred spot, check if it cleared
      if (this.waitingForSpot) {
        if (!this._isSpotOccupied(spot, allAgents)) {
          this.waitingForSpot = false;
          this._requestMoveTo(spot.position, spot.floorId);
        } else {
          agent.state = 'IDLE_ROAM';
          this._setBaseClip('idle_look_around', true);
        }
      } else {
        agent.state = spot.state;
        this._setBaseClip(spot.clipName, true);
        this._spotDwellTimer -= safeDt;

        if (this._spotDwellTimer <= 0 && this.preferredSpots.length > 1) {
          this._spotDwellTimer = 10.0 + (this.trustToPlayer % 7);
          const nextIdx = (this.activeSpotIndex + 1) % this.preferredSpots.length;
          const nextSpot = this.preferredSpots[nextIdx];
          this.activeSpotIndex = nextIdx;

          if (this._isSpotOccupied(nextSpot, allAgents) && nextSpot.waitSpot) {
            this.waitingForSpot = true;
            this._requestMoveTo(nextSpot.waitSpot, nextSpot.waitSpot.floorId);
          } else {
            this.waitingForSpot = false;
            this._requestMoveTo(nextSpot.position, nextSpot.floorId);
          }
        }
      }
    }

    if (!skipAnimUpdate && agent.animController?.update) {
      agent.animController.update(safeDt, { slope: this._lastSlope });
    }
  }

  dispose() {
    this._path.length = 0;
    this.knownFacts.clear();
    this.agent.animController?.dispose?.();
  }
}
