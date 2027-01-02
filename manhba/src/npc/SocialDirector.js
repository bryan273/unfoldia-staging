/**
 * SocialDirector
 * Coordinates NPC-NPC SocialSlots, periodic greeting/chatting pairing,
 * corridor/doorway yielding (< 1.1 m clearance), and ambient vignette history.
 */

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/npc/SocialDirector',
  phase: 'VS-M2',
  responsibility: 'Pair nearby NPCs at social slots and handle corridor yielding interactions',
});

export const SOCIAL_ELIGIBLE_STATES = new Set([
  'IDLE_ROAM',
  'DINING',
  'DOCK_WAIT',
  'TEND_STALL',
]);

export const SOCIAL_TYPES = Object.freeze({
  GREETING: 'greeting',
  CHATTING: 'chatting',
  YIELDING: 'yielding',
});

export const MICRO_VIGNETTES = Object.freeze([
  'msg_fengdu_rumor',
  'msg_soup_warmth',
  'msg_ferry_tide',
  'msg_lantern_watch',
  'msg_market_price',
  'msg_courtesy_bow',
]);

function normalizeAngleDiff(a, b) {
  let diff = a - b;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function invalidateClipCache(agent) {
  if (!agent) return;
  if (typeof agent._currentClip === 'string') {
    agent._currentClip = '';
  }
  if (agent._fsm && typeof agent._fsm._currentClip === 'string') {
    agent._fsm._currentClip = '';
  }
  if (agent._storyAI && typeof agent._storyAI._currentClip === 'string') {
    agent._storyAI._currentClip = '';
  }
}

function setSocialLock(agent, duration) {
  if (!agent) return;
  if (typeof agent._socialLockTimer === 'number') {
    agent._socialLockTimer = duration;
  }
  if (agent._fsm && typeof agent._fsm._socialLockTimer === 'number') {
    agent._fsm._socialLockTimer = duration;
  }
  if (agent._storyAI && typeof agent._storyAI._socialLockTimer === 'number') {
    agent._storyAI._socialLockTimer = duration;
  }
  if (duration <= 0) {
    invalidateClipCache(agent);
  }
}

function setYieldOffset(agent, dirX, dirZ, duration) {
  if (!agent) return;
  if (typeof agent._yieldTimer === 'number') {
    agent._yieldTimer = duration;
    agent._yieldDirX = dirX;
    agent._yieldDirZ = dirZ;
  }
  if (agent._fsm && typeof agent._fsm._yieldTimer === 'number') {
    agent._fsm._yieldTimer = duration;
    agent._fsm._yieldDirX = dirX;
    agent._fsm._yieldDirZ = dirZ;
  }
  if (agent._storyAI && typeof agent._storyAI._yieldTimer === 'number') {
    agent._storyAI._yieldTimer = duration;
    agent._storyAI._yieldDirX = dirX;
    agent._storyAI._yieldDirZ = dirZ;
  }
}

export class SocialDirector {
  constructor({
    tickInterval = 2.5,
    cooldownSeconds = 22.0,
    yieldDistance = 1.1,
    yieldCooldownSeconds = 10.0,
    maxActiveSessions = 4,
    maxHistory = 128,
  } = {}) {
    this.tickInterval = Math.max(2.0, Math.min(4.0, Number(tickInterval) || 2.5));
    this.cooldownSeconds = Math.max(20.0, Math.min(45.0, Number(cooldownSeconds) || 22.0));
    this.yieldDistance = Math.max(0.6, Number(yieldDistance) || 1.1);
    this.yieldCooldownSeconds = Math.max(4.0, Number(yieldCooldownSeconds) || 10.0);
    this.maxActiveSessions = Math.max(1, Number(maxActiveSessions) || 4);
    this.maxHistory = Math.max(16, Number(maxHistory) || 128);

    this.slots = [];
    this.activeSessions = [];
    this.history = [];
    this.sessionCount = 0;

    this._elapsed = 0;
    this._tickTimer = this.tickInterval * 0.5;
    this._nextSessionId = 1;
    this._occupiedSlots = new Set();
    this._busyAgentIds = new Set();
    this._yieldCooldownMap = new Map();
    this._eligibleScratch = [];
    this._movingScratch = [];
  }

  registerSlot(slot) {
    if (!slot || !slot.a || !slot.b) return null;
    const item = {
      id: String(slot.id || `slot_${this.slots.length}`),
      floorId: Number(slot.floorId ?? 0) | 0,
      a: { x: Number(slot.a.x || 0), y: Number(slot.a.y || 0), z: Number(slot.a.z || 0) },
      b: { x: Number(slot.b.x || 0), y: Number(slot.b.y || 0), z: Number(slot.b.z || 0) },
      label: slot.label || '',
    };
    this.slots.push(item);
    return item;
  }

  registerSlots(slots) {
    if (!Array.isArray(slots)) return;
    for (let i = 0; i < slots.length; i++) {
      this.registerSlot(slots[i]);
    }
  }

  clearSlots() {
    this.slots.length = 0;
    this._occupiedSlots.clear();
  }

  _recordHistory(session) {
    this.history.push({
      id: session.id,
      type: session.type,
      participants: session.participants,
      slotId: session.slotId,
      vignette: session.vignette,
      timestamp: Number(this._elapsed.toFixed(2)),
    });
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
  }

  _startPairSession(agentA, agentB, slot = null) {
    const id = `soc_${this._nextSessionId++}`;
    const greetDuration = 1.4;
    const chatDuration = 3.8 + ((this.sessionCount % 3) * 0.8);
    const totalDuration = greetDuration + chatDuration;
    const vignette = MICRO_VIGNETTES[this.sessionCount % MICRO_VIGNETTES.length];
    const startWithGreeting = (this.sessionCount % 2) === 0;

    const session = {
      id,
      type: startWithGreeting ? SOCIAL_TYPES.GREETING : SOCIAL_TYPES.CHATTING,
      agentA,
      agentB,
      participants: [agentA.id, agentB.id],
      slotId: slot ? slot.id : null,
      vignette,
      timer: 0,
      greetDuration,
      totalDuration,
      phase: 'GREET',
      turnSpeaker: 0,
      prevStateA: agentA.state,
      prevStateB: agentB.state,
      activeBubble: null,
    };

    if (slot) {
      this._occupiedSlots.add(slot.id);
    }
    this._busyAgentIds.add(agentA.id);
    this._busyAgentIds.add(agentB.id);

    setSocialLock(agentA, totalDuration);
    setSocialLock(agentB, totalDuration);

    agentA.state = 'SOCIAL_INTERACT';
    agentB.state = 'SOCIAL_INTERACT';

    const greetClipA = agentA.role === 'vendor' ? 'wave_call_customer' : 'bow_greet_polite';
    agentA.animController?.playBase?.(greetClipA, { fadeSec: 0.2, loop: false });
    agentB.animController?.playBase?.('bow_greet_polite', { fadeSec: 0.2, loop: false });

    this.activeSessions.push(session);
    this.sessionCount++;
    this._recordHistory(session);
    return session;
  }

  _updateActiveSessions(safeDt) {
    for (let i = this.activeSessions.length - 1; i >= 0; i--) {
      const s = this.activeSessions[i];
      s.timer += safeDt;
      const a = s.agentA;
      const b = s.agentB;

      // Face each other smoothly
      const dx = b.position.x - a.position.x;
      const dz = b.position.z - a.position.z;
      if (dx * dx + dz * dz > 0.01) {
        const yawA = Math.atan2(dx, dz);
        const yawB = Math.atan2(-dx, -dz);
        a.root.rotation.y += normalizeAngleDiff(yawA, a.root.rotation.y) * Math.min(1, safeDt * 8);
        b.root.rotation.y += normalizeAngleDiff(yawB, b.root.rotation.y) * Math.min(1, safeDt * 8);
      }

      if (s.phase === 'GREET' && s.timer >= s.greetDuration) {
        s.phase = 'CHAT';
        s.type = SOCIAL_TYPES.CHATTING;
        s.activeBubble = {
          speakerId: a.id,
          textKey: s.vignette,
          x: a.position.x,
          y: a.position.y + 1.85,
          z: a.position.z,
        };
        a.animController?.playBase?.('talk_calm', { fadeSec: 0.22, loop: true });
        b.animController?.playBase?.('idle_look_around', { fadeSec: 0.22, loop: true });
      } else if (s.phase === 'CHAT' && s.turnSpeaker === 0 && s.timer >= s.greetDuration + (s.totalDuration - s.greetDuration) * 0.5) {
        s.turnSpeaker = 1;
        s.activeBubble = {
          speakerId: b.id,
          textKey: s.vignette,
          x: b.position.x,
          y: b.position.y + 1.85,
          z: b.position.z,
        };
        a.animController?.playBase?.('idle_breathe', { fadeSec: 0.22, loop: true });
        b.animController?.playBase?.('talk_animated', { fadeSec: 0.22, loop: true });
      }

      if (s.timer >= s.totalDuration) {
        setSocialLock(a, 0);
        setSocialLock(b, 0);
        a.socialCooldown = this.cooldownSeconds;
        b.socialCooldown = this.cooldownSeconds;
        a.state = s.prevStateA && s.prevStateA !== 'SOCIAL_INTERACT' ? s.prevStateA : 'IDLE_ROAM';
        b.state = s.prevStateB && s.prevStateB !== 'SOCIAL_INTERACT' ? s.prevStateB : 'IDLE_ROAM';
        if (s.slotId) {
          this._occupiedSlots.delete(s.slotId);
        }
        this._busyAgentIds.delete(a.id);
        this._busyAgentIds.delete(b.id);
        this.activeSessions.splice(i, 1);
      }
    }
  }

  _checkCorridorYielding(safeDt, agents) {
    // Decrement per-agent yield cooldowns
    if (this._yieldCooldownMap.size > 0) {
      for (const [id, rem] of this._yieldCooldownMap) {
        const next = rem - safeDt;
        if (next <= 0) this._yieldCooldownMap.delete(id);
        else this._yieldCooldownMap.set(id, next);
      }
    }

    const moving = this._movingScratch;
    moving.length = 0;
    const n = agents.length;
    for (let i = 0; i < n; i++) {
      const a = agents[i];
      if (!a || this._busyAgentIds.has(a.id)) continue;
      if (this._yieldCooldownMap.has(a.id)) continue;
      const spdSq = a.velocity.x * a.velocity.x + a.velocity.z * a.velocity.z;
      if (spdSq >= 0.04) {
        moving.push(a);
      }
    }

    const mLen = moving.length;
    if (mLen < 2) return;
    const yieldDist = this.yieldDistance;
    const yieldDistSq = yieldDist * yieldDist;

    for (let i = 0; i < mLen; i++) {
      const a = moving[i];
      if (this._yieldCooldownMap.has(a.id)) continue;

      for (let j = i + 1; j < mLen; j++) {
        const b = moving[j];
        if (a.navFloor !== b.navFloor) continue;
        if (this._yieldCooldownMap.has(b.id)) continue;

        const dx = b.position.x - a.position.x;
        if (dx > yieldDist || dx < -yieldDist) continue;
        const dz = b.position.z - a.position.z;
        if (dz > yieldDist || dz < -yieldDist) continue;
        const dSq = dx * dx + dz * dz;
        if (dSq > yieldDistSq || dSq < 1e-6) continue;

        // Check if approaching/opposing
        const rvx = b.velocity.x - a.velocity.x;
        const rvz = b.velocity.z - a.velocity.z;
        const approachDot = dx * rvx + dz * rvz;
        if (approachDot >= 0) continue;

        if (this._yieldCooldownMap.has(a.id) || this._yieldCooldownMap.has(b.id)) continue;

        // Lower tier yields; if equal tier, later index yields
        const yielder = a.tier !== b.tier ? (a.tier < b.tier ? a : b) : b;
        const passer = yielder === a ? b : a;

        const pSpeed = Math.hypot(passer.velocity.x, passer.velocity.z) || 1;
        const perpX = -passer.velocity.z / pSpeed;
        const perpZ = passer.velocity.x / pSpeed;
        // Pick side away from passer centerline
        const relX = yielder.position.x - passer.position.x;
        const relZ = yielder.position.z - passer.position.z;
        const sign = (relX * perpX + relZ * perpZ) >= 0 ? 1 : -1;

        setYieldOffset(yielder, perpX * sign, perpZ * sign, 1.15);
        yielder.animController?.playBase?.('bow_greet_polite', { fadeSec: 0.16, loop: false });
        invalidateClipCache(yielder);

        this._yieldCooldownMap.set(yielder.id, this.yieldCooldownSeconds);
        this._yieldCooldownMap.set(passer.id, this.yieldCooldownSeconds * 0.5);

        this.sessionCount++;
        this._recordHistory({
          id: `yield_${this._nextSessionId++}`,
          type: SOCIAL_TYPES.YIELDING,
          participants: [yielder.id, passer.id],
          slotId: null,
          vignette: 'msg_courtesy_bow',
        });
      }
    }
  }

  _tryPairEligibleNPCs(agents) {
    if (this.activeSessions.length >= this.maxActiveSessions) return;

    this._eligibleScratch.length = 0;
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      if (!a) continue;
      if (this._busyAgentIds.has(a.id)) continue;
      if ((a.socialCooldown || 0) > 0) continue;
      if (!SOCIAL_ELIGIBLE_STATES.has(a.state)) continue;
      this._eligibleScratch.push(a);
    }

    const elig = this._eligibleScratch;
    if (elig.length < 2) return;

    // 1. Try pairing near a registered SocialSlot
    for (let sIdx = 0; sIdx < this.slots.length; sIdx++) {
      if (this.activeSessions.length >= this.maxActiveSessions) return;
      const slot = this.slots[sIdx];
      if (this._occupiedSlots.has(slot.id)) continue;

      let bestA = null;
      let bestB = null;
      let bestDistA = 10.0 * 10.0;
      let bestDistB = 10.0 * 10.0;

      for (let i = 0; i < elig.length; i++) {
        const cand = elig[i];
        if (this._busyAgentIds.has(cand.id) || cand.navFloor !== slot.floorId) continue;
        const dA = (cand.position.x - slot.a.x) ** 2 + (cand.position.z - slot.a.z) ** 2;
        if (dA < bestDistA) {
          bestDistA = dA;
          bestA = cand;
        }
      }
      if (!bestA) continue;

      for (let i = 0; i < elig.length; i++) {
        const cand = elig[i];
        if (cand === bestA || this._busyAgentIds.has(cand.id) || cand.navFloor !== slot.floorId) continue;
        const dB = (cand.position.x - slot.b.x) ** 2 + (cand.position.z - slot.b.z) ** 2;
        if (dB < bestDistB) {
          bestDistB = dB;
          bestB = cand;
        }
      }

      if (bestA && bestB) {
        this._startPairSession(bestA, bestB, slot);
      }
    }

    // 2. Pair nearby eligible NPCs directly even without an unoccupied slot
    for (let i = 0; i < elig.length; i++) {
      if (this.activeSessions.length >= this.maxActiveSessions) return;
      const a = elig[i];
      if (this._busyAgentIds.has(a.id)) continue;

      let nearest = null;
      let nearestSq = 5.5 * 5.5;
      for (let j = i + 1; j < elig.length; j++) {
        const b = elig[j];
        if (this._busyAgentIds.has(b.id) || a.navFloor !== b.navFloor) continue;
        const dSq = (a.position.x - b.position.x) ** 2 + (a.position.z - b.position.z) ** 2;
        if (dSq < nearestSq) {
          nearestSq = dSq;
          nearest = b;
        }
      }

      if (nearest) {
        this._startPairSession(a, nearest, null);
      }
    }
  }

  update(dt, agents = []) {
    const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));
    this._elapsed += safeDt;

    this._updateActiveSessions(safeDt);

    if (Array.isArray(agents) && agents.length > 1) {
      this._checkCorridorYielding(safeDt, agents);

      this._tickTimer -= safeDt;
      if (this._tickTimer <= 0) {
        this._tickTimer = this.tickInterval;
        this._tryPairEligibleNPCs(agents);
      }
    }
  }

  getVisibleBubbles(playerPos = null, maxDist = 9.0) {
    const maxSq = maxDist * maxDist;
    const out = [];
    for (let i = 0; i < this.activeSessions.length; i++) {
      const b = this.activeSessions[i].activeBubble;
      if (!b) continue;
      if (playerPos) {
        const dx = b.x - playerPos.x;
        const dz = b.z - playerPos.z;
        if (dx * dx + dz * dz > maxSq) continue;
      }
      out.push(b);
    }
    return out;
  }

  getMetrics() {
    return {
      sessionCount: this.sessionCount,
      activeCount: this.activeSessions.length,
      historyCount: this.history.length,
      slotCount: this.slots.length,
    };
  }

  dispose() {
    for (let i = 0; i < this.activeSessions.length; i++) {
      const s = this.activeSessions[i];
      setSocialLock(s.agentA, 0);
      setSocialLock(s.agentB, 0);
    }
    this.activeSessions.length = 0;
    this.history.length = 0;
    this.slots.length = 0;
    this._occupiedSlots.clear();
    this._busyAgentIds.clear();
    this._yieldCooldownMap.clear();
    this._eligibleScratch.length = 0;
    this._movingScratch.length = 0;
  }
}
