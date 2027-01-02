/**
 * PlayerAgency
 * Implements all 9 Player Response Archetypes (Book 04 Section 4.6) with real consequences
 * in NPC trust/attitude, 3D world state mutations, StoryContinuityLedger, and final case endings,
 * plus Zero-Softlock RECONSIDER recovery when a request was previously REFUSED.
 */

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/investigation/PlayerAgency',
  phase: 'VS-M6',
  responsibility: '9 player response archetypes (including REFUSE & COUNTER_OFFER) with deterministic world & ending consequences',
});

export const AGENCY_ARCHETYPES_9 = Object.freeze({
  ACCEPT: 'ACCEPT',
  REFUSE: 'REFUSE',
  ASK_REASON: 'ASK_REASON',
  DEMAND_CLARIFICATION: 'DEMAND_CLARIFICATION',
  DELAY: 'DELAY',
  COUNTER_OFFER: 'COUNTER_OFFER',
  NEGOTIATE_TERMS: 'NEGOTIATE_TERMS',
  PARTIAL_ACCEPT: 'PARTIAL_ACCEPT',
  RECONSIDER: 'RECONSIDER',
});

const DEFAULT_TRUST_DELTAS = Object.freeze({
  ACCEPT: 10,
  REFUSE: -15,
  ASK_REASON: 4,
  DEMAND_CLARIFICATION: 2,
  DELAY: -2,
  COUNTER_OFFER: 15,
  NEGOTIATE_TERMS: 5,
  PARTIAL_ACCEPT: 6,
  RECONSIDER: 14,
});

export class PlayerAgency {
  constructor({ storyContinuity = null, soulCaseFile = null, eventBus = null } = {}) {
    this.storyContinuity = storyContinuity;
    this.soulCaseFile = soulCaseFile;
    this.eventBus = eventBus;

    this.requests = {};
    this.npcRelationships = {};
    this.worldMutations = new Set();
  }

  getNpcRelationship(npcId, defaultTrust = 54) {
    if (!this.npcRelationships[npcId]) {
      this.npcRelationships[npcId] = {
        npcId,
        trust: defaultTrust,
        refusalCount: 0,
        counterOfferCount: 0,
        lastAgencyType: null,
        attitudeKey: 'sys.attitude.calm_witness',
      };
    }
    return this.npcRelationships[npcId];
  }

  applyAgencyChoice({
    requestId,
    npcId,
    agencyType,
    choiceId = null,
    trustDelta = undefined,
    unlocksClueId = null,
    unlocksFact = null,
    worldMutation = null,
    itemTransfer = null,
  }) {
    if (!Object.values(AGENCY_ARCHETYPES_9).includes(agencyType)) {
      throw new Error(`PlayerAgency: unsupported agencyType "${agencyType}"`);
    }

    const rel = this.getNpcRelationship(npcId);
    const delta = Number.isFinite(trustDelta)
      ? Number(trustDelta)
      : (DEFAULT_TRUST_DELTAS[agencyType] ?? 0);

    rel.trust = Math.max(0, Math.min(100, rel.trust + delta));
    rel.lastAgencyType = agencyType;
    if (agencyType === AGENCY_ARCHETYPES_9.REFUSE) {
      rel.refusalCount += 1;
      rel.attitudeKey = 'sys.attitude.guarded_wistful';
    } else if (agencyType === AGENCY_ARCHETYPES_9.COUNTER_OFFER) {
      rel.counterOfferCount += 1;
      rel.attitudeKey = 'sys.attitude.calm_witness';
    } else if (agencyType === AGENCY_ARCHETYPES_9.RECONSIDER) {
      rel.attitudeKey = 'sys.attitude.calm_witness';
    }

    // Zero-Softlock guarantee: refusing Lieu Nuong's night river request drops her tassel clue on the west veranda
    let effectiveWorldMutation = worldMutation;
    if (
      requestId === 'req_c0_escort_pier' &&
      agencyType === AGENCY_ARCHETYPES_9.REFUSE &&
      !effectiveWorldMutation
    ) {
      effectiveWorldMutation = 'inn_west_veranda_dropped_tassel';
    }
    if (effectiveWorldMutation) {
      this.worldMutations.add(effectiveWorldMutation);
    }

    this.requests[requestId || 'adhoc'] = {
      requestId: requestId || 'adhoc',
      npcId,
      agencyType,
      choiceId: choiceId || agencyType,
      trustAfter: rel.trust,
      worldMutation: effectiveWorldMutation || null,
      updatedAt: Date.now(),
    };

    if (this.soulCaseFile) {
      this.soulCaseFile.adjustPersonTrust(npcId, delta, rel.attitudeKey);
      if (unlocksClueId) {
        this.soulCaseFile.addClue(unlocksClueId, { source: 'agency_choice', agencyType });
      }
    }

    if (this.storyContinuity) {
      this.storyContinuity.recordDecision(npcId, requestId, agencyType, choiceId, {
        trustAfter: rel.trust,
        worldMutation: effectiveWorldMutation || null,
      });
      if (unlocksFact) {
        this.storyContinuity.learnFact(unlocksFact, { witnessNpcIds: [npcId] });
      }
      if (itemTransfer?.itemId && itemTransfer?.toHolderId) {
        this.storyContinuity.transferItem(
          itemTransfer.itemId,
          itemTransfer.fromHolderId || null,
          itemTransfer.toHolderId,
          itemTransfer.toLocationId || null
        );
      }
    }

    const result = {
      requestId: requestId || 'adhoc',
      npcId,
      agencyType,
      choiceId: choiceId || agencyType,
      trustDelta: delta,
      trustAfter: rel.trust,
      refusalCount: rel.refusalCount,
      worldMutation: effectiveWorldMutation || null,
      reconsiderAvailable: agencyType === AGENCY_ARCHETYPES_9.REFUSE,
    };

    this.eventBus?.emit?.('agency:choice-applied', result);
    return result;
  }

  /**
   * Evaluates which of the 4 canonical Case C0 Endings fires based on PlayerAgency history & proof state
   * (Book 04 Section 7.3.I).
   */
  resolveCaseC0Ending({
    resolutionChoice = 'FULL_TRUTH_OBLIVION',
    memoryLevel2Unlocked = true,
    hasWetLetter = true,
    laoTranBroughtToApologize = false,
    brothServedCalm = true,
  } = {}) {
    const rel = this.getNpcRelationship('t3_LieuNuong', 54);

    if (
      resolutionChoice === 'COLD_FORMAL_REPORT' ||
      (rel.refusalCount >= 2 && rel.trust < 20)
    ) {
      this.worldMutations.add('empty_shelf_reflection_note');
      return {
        endingId: 'ENDING_C0_4',
        ruling: 'SILENT_PAVILION_DEPARTURE',
        coinReward: 18,
        meritReward: 0,
        keepsakeId: null,
        worldMutation: 'empty_shelf_reflection_note',
      };
    }

    if (
      resolutionChoice === 'BRING_LAO_TRAN_APOLOGY' ||
      (memoryLevel2Unlocked && laoTranBroughtToApologize)
    ) {
      this.worldMutations.add('lieu_nuong_stays_courtyard_3_days');
      return {
        endingId: 'ENDING_C0_2',
        ruling: 'TEMPORARY_INN_REPRIEVE',
        coinReward: 25,
        meritReward: 15,
        keepsakeId: null,
        worldMutation: 'lieu_nuong_stays_courtyard_3_days',
      };
    }

    if (resolutionChoice === 'HALF_TRUTH_MERCY' && hasWetLetter) {
      this.worldMutations.add('lao_tran_silk_discount_20_remorse');
      return {
        endingId: 'ENDING_C0_3',
        ruling: 'BRIDGE_CROSSING',
        coinReward: 30,
        meritReward: 8,
        keepsakeId: null,
        worldMutation: 'lao_tran_silk_discount_20_remorse',
      };
    }

    // ENDING_C0_1: True Catharsis (Full truth + Memory Level 2 + Trust >= 50 / calm broth)
    this.worldMutations.add('quiet_quarters_hairpin_keepsake');
    if (this.storyContinuity) {
      this.storyContinuity.setItemCustody(
        'keepsake_c0_silver_willow_hairpin',
        'inn_quiet_quarters_shelf',
        'inn_player_room'
      );
    }
    return {
      endingId: 'ENDING_C0_1',
      ruling: 'BRIDGE_CROSSING',
      coinReward: 35,
      meritReward: 12,
      keepsakeId: brothServedCalm !== false ? 'keepsake_c0_silver_willow_hairpin' : null,
      worldMutation: 'quiet_quarters_hairpin_keepsake',
    };
  }

  exportSnapshot() {
    return {
      requests: Object.fromEntries(
        Object.entries(this.requests).map(([k, v]) => [k, { ...v }])
      ),
      npcRelationships: Object.fromEntries(
        Object.entries(this.npcRelationships).map(([k, v]) => [k, { ...v }])
      ),
      worldMutations: [...this.worldMutations],
    };
  }
}
