/**
 * InnerMonologue
 * Implements Book 04 Section 4.5 (Master Spec VII.7.1 - 7.4):
 * - All 6 Reaction Categories:
 *   1. IMMEDIATE_REACTION
 *   2. INNER_MONOLOGUE
 *   3. EMOTIONAL_REFLECTION
 *   4. ENVIRONMENTAL_OBSERVATION
 *   5. CHARACTER_RELATIONSHIP_REFLECTION
 *   6. DECISION_REFLECTION
 * - All 4 Trigger Situation Groups:
 *   FIRST_MEET_CHARACTER, FIRST_ARRIVAL_LOCATION, UNEXPECTED_ANOMALY, EMOTIONAL_MOMENT
 * - State machine: first_visit -> repeat_visit (>= 40% NON_VERBAL_ONLY) -> state_changed
 * - Strict 75-second cooldown (globalAutoTextCooldownSec = 75.0, sameZoneCooldownSec = 300.0,
 *   <= 3 auto lines per 5 min) + Commit-On-Actual-Playback + Article II.2.3 QuarantineGuard filter.
 */

import {
  createDefaultQuarantineState,
  isTriggerAllowedByQuarantine,
} from './QuarantineGuard.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/investigation/InnerMonologue',
  phase: 'VS-M6',
  responsibility: '6-category inner monologue FSM with 75s anti-spam cooldown, non-verbal priority, and quarantine guard',
});

export const MONOLOGUE_CATEGORIES_6 = Object.freeze({
  IMMEDIATE_REACTION: 'IMMEDIATE_REACTION',
  INNER_MONOLOGUE: 'INNER_MONOLOGUE',
  EMOTIONAL_REFLECTION: 'EMOTIONAL_REFLECTION',
  ENVIRONMENTAL_OBSERVATION: 'ENVIRONMENTAL_OBSERVATION',
  CHARACTER_RELATIONSHIP_REFLECTION: 'CHARACTER_RELATIONSHIP_REFLECTION',
  DECISION_REFLECTION: 'DECISION_REFLECTION',
});

export const SITUATION_GROUPS_4 = Object.freeze({
  FIRST_MEET_CHARACTER: 'FIRST_MEET_CHARACTER',
  FIRST_ARRIVAL_LOCATION: 'FIRST_ARRIVAL_LOCATION',
  UNEXPECTED_ANOMALY: 'UNEXPECTED_ANOMALY',
  EMOTIONAL_MOMENT: 'EMOTIONAL_MOMENT',
});

export const GLOBAL_AUTO_COOLDOWN_SEC = 75.0;
export const SAME_ZONE_COOLDOWN_SEC = 300.0;
export const MILESTONE_PAD_SEC = 8.0;
export const MAX_AUTO_LINES_PER_300S = 3;

export const DEFAULT_MONOLOGUE_TRIGGERS = Object.freeze([
  {
    triggerId: 'mono_meet_heiwuchang',
    situationGroup: SITUATION_GROUPS_4.FIRST_MEET_CHARACTER,
    category: MONOLOGUE_CATEGORIES_6.IMMEDIATE_REACTION,
    regionId: 'reg_04_fengdu',
    priorityTier: 'PRIORITY_MILESTONE',
    requiresCanonLock: false,
    nonVerbalCue: { lookAtTarget: [0, 1.85, -18], facialMorph: 'eye_wide', walkSpeedScale: 0.7 },
    variants: {
      first_visit: { textKey: 'nar.mono.heiwuchang.first', durationSec: 2.8 },
      repeat_visit: { mode: 'NON_VERBAL_ONLY' },
      state_changed: [],
    },
  },
  {
    triggerId: 'mono_loc_inn_arrival',
    situationGroup: SITUATION_GROUPS_4.FIRST_ARRIVAL_LOCATION,
    category: MONOLOGUE_CATEGORIES_6.INNER_MONOLOGUE,
    regionId: 'reg_11_inn',
    priorityTier: 'PRIORITY_MILESTONE',
    requiresCanonLock: false,
    nonVerbalCue: { lookAtTarget: [0, 3.2, 0], cameraSoftHoldSec: 1.0 },
    variants: {
      first_visit: { textKey: 'nar.mono.inn.first', durationSec: 4.6 },
      repeat_visit: { mode: 'NON_VERBAL_ONLY' },
      state_changed: [
        { whenFactKnown: 'fact_inn_upgraded_stage2', textKey: 'nar.mono.inn.state_upgraded', durationSec: 4.2 },
      ],
    },
  },
  {
    triggerId: 'mono_loc_wangchuan_pier',
    situationGroup: SITUATION_GROUPS_4.FIRST_ARRIVAL_LOCATION,
    category: MONOLOGUE_CATEGORIES_6.INNER_MONOLOGUE,
    regionId: 'reg_06_wangchuan',
    priorityTier: 'PRIORITY_MILESTONE',
    requiresCanonLock: false,
    nonVerbalCue: { lookAtTarget: [-12, -0.4, 4], facialMorph: 'eye_wide', cameraSoftHoldSec: 1.2 },
    variants: {
      first_visit: { textKey: 'nar.mono.wangchuan.first', durationSec: 4.5 },
      repeat_visit: { mode: 'NON_VERBAL_ONLY', optionalTextKey: 'nar.mono.wangchuan.repeat_calm' },
      state_changed: [
        { whenFactKnown: 'fact_c0_chuhanh_fell_on_slope', textKey: 'nar.mono.wangchuan.after_c0_truth', durationSec: 4.8 },
      ],
    },
  },
  {
    triggerId: 'mono_loc_fengdu_market',
    situationGroup: SITUATION_GROUPS_4.FIRST_ARRIVAL_LOCATION,
    category: MONOLOGUE_CATEGORIES_6.INNER_MONOLOGUE,
    regionId: 'reg_04_fengdu',
    priorityTier: 'PRIORITY_MILESTONE',
    requiresCanonLock: false,
    nonVerbalCue: { lookAtTarget: [0, 4.5, 4], cameraSoftHoldSec: 1.0 },
    variants: {
      first_visit: { textKey: 'nar.mono.fengdu.first', durationSec: 4.2 },
      repeat_visit: { mode: 'NON_VERBAL_ONLY' },
      state_changed: [],
    },
  },
  {
    triggerId: 'mono_env_bakery_sill_b2',
    situationGroup: SITUATION_GROUPS_4.UNEXPECTED_ANOMALY,
    category: MONOLOGUE_CATEGORIES_6.ENVIRONMENTAL_OBSERVATION,
    regionId: 'reg_04_fengdu',
    zoneId: 'fengdu_bakery_alley',
    priorityTier: 'AMBIENT_WALK',
    requiresCanonLock: false,
    nonVerbalCue: { lookAtTarget: [6.4, 0.35, 3.2] },
    variants: {
      first_visit: { textKey: 'nar.mono.b2.bakery_sill', durationSec: 4.0 },
      repeat_visit: { mode: 'NON_VERBAL_ONLY' },
      state_changed: [],
    },
  },
  {
    triggerId: 'mono_env_twin_lotus_eddy',
    situationGroup: SITUATION_GROUPS_4.UNEXPECTED_ANOMALY,
    category: MONOLOGUE_CATEGORIES_6.ENVIRONMENTAL_OBSERVATION,
    regionId: 'reg_06_wangchuan',
    zoneId: 'wangchuan_willow_promontory',
    priorityTier: 'AMBIENT_WALK',
    requiresCanonLock: false,
    nonVerbalCue: { lookAtTarget: [25.0, -0.2, -16.0], cameraSoftHoldSec: 2.0 },
    variants: {
      first_visit: { mode: 'NON_VERBAL_ONLY' },
      repeat_visit: { mode: 'NON_VERBAL_ONLY' },
      state_changed: [],
    },
  },
  {
    triggerId: 'mono_rel_mamian_measure',
    situationGroup: SITUATION_GROUPS_4.FIRST_MEET_CHARACTER,
    category: MONOLOGUE_CATEGORIES_6.CHARACTER_RELATIONSHIP_REFLECTION,
    regionId: 'reg_04_fengdu',
    zoneId: 'fengdu_altar_plaza',
    priorityTier: 'AMBIENT_WALK',
    requiresCanonLock: false,
    nonVerbalCue: { lookAtTarget: [2.5, 1.9, -22.0] },
    variants: {
      first_visit: { textKey: 'nar.mono.rel.mamian_balance', durationSec: 4.4 },
      repeat_visit: { mode: 'NON_VERBAL_ONLY' },
      state_changed: [],
    },
  },
  {
    triggerId: 'mono_reflect_c0_farewell',
    situationGroup: SITUATION_GROUPS_4.EMOTIONAL_MOMENT,
    category: MONOLOGUE_CATEGORIES_6.EMOTIONAL_REFLECTION,
    regionId: 'reg_11_inn',
    priorityTier: 'PRIORITY_MILESTONE',
    requiresCanonLock: false,
    nonVerbalCue: { lookAtTarget: [-26.0, 1.2, 5.0], cameraSoftHoldSec: 1.5 },
    variants: {
      first_visit: { textKey: 'nar.mono.c0.after_farewell', durationSec: 5.5 },
      repeat_visit: { mode: 'NON_VERBAL_ONLY' },
      state_changed: [],
    },
  },
  {
    triggerId: 'mono_decision_c0_truth',
    situationGroup: SITUATION_GROUPS_4.EMOTIONAL_MOMENT,
    category: MONOLOGUE_CATEGORIES_6.DECISION_REFLECTION,
    regionId: 'reg_11_inn',
    priorityTier: 'IMMEDIATE_CONTEXT',
    requiresCanonLock: false,
    nonVerbalCue: null,
    variants: {
      first_visit: { textKey: 'nar.mono.c0.decision_reflection', staticUntilChoice: true },
      repeat_visit: { textKey: 'nar.mono.c0.decision_reflection', staticUntilChoice: true },
      state_changed: [],
    },
  },
]);

export class InnerMonologue {
  constructor({
    triggers = DEFAULT_MONOLOGUE_TRIGGERS,
    quarantineState = null,
    storyContinuity = null,
    initialSaveState = null,
    eventBus = null,
  } = {}) {
    this.quarantineState = quarantineState || createDefaultQuarantineState();
    this.storyContinuity = storyContinuity;
    this.eventBus = eventBus;

    this.triggers = new Map();
    for (const def of triggers) {
      this.registerTrigger(def);
    }

    const s = initialSaveState && typeof initialSaveState === 'object' ? initialSaveState : {};
    this.seenOnceTriggers = new Set(Array.isArray(s.seenOnceTriggers) ? s.seenOnceTriggers : []);
    this.firedStateChangeKeys = new Set(Array.isArray(s.firedStateChangeKeys) ? s.firedStateChangeKeys : []);
    this.pendingMilestoneQueue = Array.isArray(s.pendingMilestoneQueue) ? [...s.pendingMilestoneQueue] : [];
    this.regionVisitCounts = { ...(s.regionVisitCounts || {}) };
    this.zoneLastSpokenAtSec = { ...(s.zoneLastSpokenAtSec || {}) };
    this.lastAmbientTextAtSec = Number.isFinite(s.lastTriggeredAtSec) ? s.lastTriggeredAtSec : -999;
    this.lastAnySpeechAtSec = -999;
    this.autoSpeechTimestamps = [];

    this.nowSec = 0;
    this.activeCaption = null;
    this.personalReflections = [];
    this.subtitleSpeed = 'instant';
  }

  registerTrigger(def) {
    if (!def || !def.triggerId) return false;
    if (!isTriggerAllowedByQuarantine(def, this.quarantineState)) {
      return false;
    }
    this.triggers.set(def.triggerId, def);
    return true;
  }

  trigger(triggerId, { nowSec = undefined, knownFacts = null } = {}) {
    if (typeof nowSec === 'number') {
      this.nowSec = nowSec;
    }
    const def = this.triggers.get(triggerId);
    if (!def) {
      return { fired: false, reason: 'BLOCKED_OR_UNKNOWN_TRIGGER' };
    }
    if (!isTriggerAllowedByQuarantine(def, this.quarantineState)) {
      return { fired: false, reason: 'QUARANTINE_BLOCKED' };
    }

    const factChecker = (factId) => {
      if (Array.isArray(knownFacts)) return knownFacts.includes(factId);
      return Boolean(this.storyContinuity?.knowsFact?.(factId));
    };

    // Determine FSM branch: first_visit -> state_changed -> repeat_visit
    let branch = 'first_visit';
    let selectedVariant = def.variants?.first_visit || null;
    let stateChangeKey = null;

    if (this.seenOnceTriggers.has(triggerId)) {
      const stateChanges = Array.isArray(def.variants?.state_changed) ? def.variants.state_changed : [];
      const matchingChange = stateChanges.find((sc) => {
        const key = `${triggerId}::${sc.whenFactKnown}`;
        return factChecker(sc.whenFactKnown) && !this.firedStateChangeKeys.has(key);
      });
      if (matchingChange) {
        branch = 'state_changed';
        selectedVariant = matchingChange;
        stateChangeKey = `${triggerId}::${matchingChange.whenFactKnown}`;
      } else {
        branch = 'repeat_visit';
        selectedVariant = def.variants?.repeat_visit || { mode: 'NON_VERBAL_ONLY' };
      }
    }

    // Non-verbal anchor priority (Action & silence before text)
    if (!selectedVariant || selectedVariant.mode === 'NON_VERBAL_ONLY') {
      if (branch === 'first_visit') {
        this.seenOnceTriggers.add(triggerId);
      }
      const nvPayload = {
        fired: true,
        mode: 'NON_VERBAL_ONLY',
        branch,
        triggerId,
        category: def.category,
        nonVerbalCue: def.nonVerbalCue || null,
        textKey: null,
      };
      this.eventBus?.emit?.('monologue:non-verbal', nvPayload);
      return nvPayload;
    }

    const tier = def.priorityTier || 'AMBIENT_WALK';
    const zoneKey = def.zoneId || def.regionId || 'global';

    // Cooldown Governor
    if (tier === 'AMBIENT_WALK') {
      const sinceAmbient = this.nowSec - this.lastAmbientTextAtSec;
      const sinceSameZone = this.nowSec - (this.zoneLastSpokenAtSec[zoneKey] ?? -999);
      this.autoSpeechTimestamps = this.autoSpeechTimestamps.filter((t) => this.nowSec - t < 300);

      if (
        sinceAmbient < GLOBAL_AUTO_COOLDOWN_SEC ||
        sinceSameZone < SAME_ZONE_COOLDOWN_SEC ||
        this.autoSpeechTimestamps.length >= MAX_AUTO_LINES_PER_300S
      ) {
        // Notice Commit-On-Actual-Playback: do NOT mark seenOnceTriggers when gated by cooldown!
        return {
          fired: false,
          mode: 'COOLDOWN_SUPPRESSED_TO_NON_VERBAL',
          reason: 'COOLDOWN_75S_ACTIVE',
          remainingCooldownSec: Number(Math.max(0, GLOBAL_AUTO_COOLDOWN_SEC - sinceAmbient).toFixed(1)),
          nonVerbalCue: def.nonVerbalCue || null,
        };
      }
    } else if (tier === 'PRIORITY_MILESTONE') {
      const sinceAny = this.nowSec - this.lastAnySpeechAtSec;
      if (sinceAny < MILESTONE_PAD_SEC) {
        if (!this.pendingMilestoneQueue.includes(triggerId) && this.pendingMilestoneQueue.length < 2) {
          this.pendingMilestoneQueue.push(triggerId);
        }
        return {
          fired: false,
          queued: true,
          reason: 'QUEUED_8S_ANTI_OVERLAP',
          triggerId,
        };
      }
    }

    // Commit-On-Actual-Playback!
    if (branch === 'first_visit') {
      this.seenOnceTriggers.add(triggerId);
    } else if (branch === 'state_changed' && stateChangeKey) {
      this.firedStateChangeKeys.add(stateChangeKey);
    }

    this.lastAnySpeechAtSec = this.nowSec;
    if (tier === 'AMBIENT_WALK') {
      this.lastAmbientTextAtSec = this.nowSec;
      this.zoneLastSpokenAtSec[zoneKey] = this.nowSec;
      this.autoSpeechTimestamps.push(this.nowSec);
    }

    if (def.category === MONOLOGUE_CATEGORIES_6.EMOTIONAL_REFLECTION && selectedVariant.textKey) {
      this.personalReflections.push({
        triggerId,
        textKey: selectedVariant.textKey,
        recordedAtSec: this.nowSec,
      });
    }

    const speed = this.subtitleSpeed || 'instant';
    const dwellMult = speed === 'slow' ? 1.55 : speed === 'normal' ? 1.25 : 1.0;

    this.activeCaption = {
      triggerId,
      category: def.category,
      situationGroup: def.situationGroup,
      branch,
      textKey: selectedVariant.textKey,
      staticUntilChoice: Boolean(selectedVariant.staticUntilChoice),
      expiresAtSec: selectedVariant.staticUntilChoice
        ? Infinity
        : this.nowSec + (selectedVariant.durationSec || 4.5) * dwellMult,
      nonVerbalCue: def.nonVerbalCue || null,
    };

    this.eventBus?.emit?.('monologue:spoken', { ...this.activeCaption });

    return {
      fired: true,
      mode: 'SPOKEN_CAPTION',
      ...this.activeCaption,
    };
  }

  update(dt = 0.016) {
    this.nowSec += Math.max(0, Number(dt) || 0);

    if (
      this.activeCaption &&
      !this.activeCaption.staticUntilChoice &&
      this.nowSec >= this.activeCaption.expiresAtSec
    ) {
      this.activeCaption = null;
      this.eventBus?.emit?.('monologue:cleared', {});
    }

    if (
      !this.activeCaption &&
      this.pendingMilestoneQueue.length > 0 &&
      this.nowSec - this.lastAnySpeechAtSec >= MILESTONE_PAD_SEC
    ) {
      const nextId = this.pendingMilestoneQueue.shift();
      this.trigger(nextId);
    }
  }

  clearDecisionReflection() {
    if (this.activeCaption?.staticUntilChoice) {
      this.activeCaption = null;
      this.eventBus?.emit?.('monologue:cleared', {});
    }
  }

  exportSaveState() {
    return {
      seenOnceTriggers: [...this.seenOnceTriggers],
      firedStateChangeKeys: [...this.firedStateChangeKeys],
      pendingMilestoneQueue: [...this.pendingMilestoneQueue],
      regionVisitCounts: { ...this.regionVisitCounts },
      zoneLastSpokenAtSec: { ...this.zoneLastSpokenAtSec },
      lastTriggeredAtSec: Math.max(0, Number(this.lastAmbientTextAtSec.toFixed(1))),
    };
  }
}
