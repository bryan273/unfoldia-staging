/**
 * SoulCaseFile
 * Full 12-Section Case Dossier & Investigation State Controller (Book 04 Section 4.1).
 * Enforces 4-Group boundary rules:
 * - Group A: SoulCaseFile disabled (0% investigation bloat)
 * - Group B2: Compact note dossier only (0% EvidenceBoard string-linking)
 * - Group C: All 12 sections active + 3D Relics + EvidenceBoard + Timeline + 3-Level Memory
 */

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/investigation/SoulCaseFile',
  phase: 'VS-M6',
  responsibility: 'Manage 12-section Soul Case Files, testimony reliability tags, and cross-region clues',
});

export const SOUL_CASE_SECTIONS_12 = Object.freeze([
  'identity',
  'arrivalContext',
  'relatedPersons',
  'relics3D',
  'testimonies',
  'verifiedEvents',
  'openQuestions',
  'contradictions',
  'playerHypotheses',
  'soulWishAndRequest',
  'investigationStage',
  'finalOutcome',
]);

export const INVESTIGATION_STAGES = Object.freeze({
  INTAKE: 'INTAKE',
  GATHERING: 'GATHERING',
  RECONSTRUCTING: 'RECONSTRUCTING',
  READY_TO_CONFRONT: 'READY_TO_CONFRONT',
  RESOLVED: 'RESOLVED',
});

export const RELIABILITY_TAGS = Object.freeze({
  SUBJECTIVE: 'SUBJECTIVE',
  VERIFIED: 'VERIFIED',
  CONTRADICTED: 'CONTRADICTED',
});

export class SoulCaseFile {
  constructor(caseSpecOrId, options = {}) {
    const isSpec = caseSpecOrId && typeof caseSpecOrId === 'object';
    const spec = isSpec ? caseSpecOrId : {};
    this.caseId = isSpec ? (spec.caseId || 'CASE_UNKNOWN') : String(caseSpecOrId || 'CASE_UNKNOWN');
    this.groupTier = spec.groupTier || options.groupTier || 'C';
    this.titleKey = spec.titleKey || `nar.case.${this.caseId}.title`;
    this.subtitleKey = spec.subtitleKey || '';

    this.enabled = this.groupTier !== 'A';
    this.compactOnly = this.groupTier === 'B1' || this.groupTier === 'B2' || Boolean(spec.compactDossierOnly);
    this.evidenceBoardEnabled = this.groupTier === 'C' && spec.useEvidenceBoard !== false;

    this.clues = [];
    this.discoveredClueSet = new Set();
    this.unlockedMemoryLevels = new Set();

    const init = spec.initialDossier || {};

    // 1. identity
    this.identity = {
      soulNameKey: init.identity?.soulNameKey || 'sys.case.unverified',
      estimatedAge: init.identity?.estimatedAge ?? null,
      hometownKey: init.identity?.hometownKey || 'sys.case.unverified',
      mortalOccupationKey: init.identity?.mortalOccupationKey || 'sys.case.unverified',
      betrothedNameKey: init.identity?.betrothedNameKey || 'sys.case.unverified',
      verified: Boolean(init.identity?.verified),
    };

    // 2. arrivalContext
    this.arrivalContext = {
      arrivalStateKey: init.arrivalContext?.arrivalStateKey || 'sys.case.unverified',
      sevenDayRemaining: init.arrivalContext?.sevenDayRemaining ?? 7,
      assignedChamberZoneId: init.arrivalContext?.assignedChamberZoneId || 'inn_guest_room',
      currentSeatId: init.arrivalContext?.currentSeatId || null,
    };

    // 3. relatedPersons
    this.relatedPersons = Array.isArray(init.relatedPersons)
      ? init.relatedPersons.map((p) => ({
          npcId: p.npcId,
          nameKey: p.nameKey,
          roleKey: p.roleKey,
          portraitArchetype: p.portraitArchetype || 'scholar',
          trust: Number.isFinite(p.trust) ? p.trust : 50,
          attitudeKey: p.attitudeKey || 'sys.attitude.calm_witness',
        }))
      : [];

    // 4. relics3D
    this.relics3D = Array.isArray(spec.relics3D)
      ? spec.relics3D.map((r) => ({
          relicId: r.relicId,
          nameKey: r.nameKey,
          descKey: r.descKey,
          foundRegionId: r.foundRegionId,
          foundLocationKey: r.foundLocationKey,
          discovered: Boolean(r.discovered),
          consentGranted: r.requiresConsent ? Boolean(r.defaultConsentGranted) : true,
          requiresConsent: Boolean(r.requiresConsent),
          discoveredHotspots: [],
          totalHotspots: Array.isArray(r.hotspots) ? r.hotspots.length : 0,
        }))
      : [];

    // 5. testimonies
    this._testimonyDefs = Array.isArray(spec.testimonies) ? spec.testimonies : [];
    this.testimonies = [];

    // 6. verifiedEvents
    this.verifiedEvents = [];

    // 7. openQuestions
    this.openQuestions = Array.isArray(init.openQuestions)
      ? init.openQuestions.map((q) => ({
          questionId: q.questionId,
          textKey: q.textKey,
          resolvedByClueId: q.resolvedByClueId || null,
          resolved: false,
        }))
      : [];

    // 8. contradictions
    this.contradictions = [];

    // 9. playerHypotheses
    this.playerHypotheses = {
      selectedPropositions: {},
      clusterSealed: false,
      failedAttempts: 0,
    };

    // 10. soulWishAndRequest
    this.soulWishAndRequest = {
      surfaceRequestKey: init.soulWishAndRequest?.surfaceRequestKey || 'sys.case.unverified',
      trueAttachmentKey: init.soulWishAndRequest?.trueAttachmentKey || 'sys.case.unverified',
      trueAttachmentRevealedKey: init.soulWishAndRequest?.trueAttachmentRevealedKey || 'sys.case.unverified',
      revealed: Boolean(init.soulWishAndRequest?.revealed),
    };

    // 11. investigationStage
    this.investigationStage = INVESTIGATION_STAGES.INTAKE;

    // 12. finalOutcome
    this.finalOutcome = {
      resolved: false,
      ruling: null,
      endingId: null,
      titleKey: null,
      subtitleKey: null,
      keepsakeId: null,
      agencyHistory: [],
    };
  }

  addClue(clueId, meta = {}) {
    if (!this.enabled || !clueId) return false;
    const isNew = !this.discoveredClueSet.has(clueId);
    this.discoveredClueSet.add(clueId);
    if (isNew) {
      this.clues.push({
        clueId,
        sourceRegionId: meta.regionId || null,
        discoveredAt: Date.now(),
        ...meta,
      });
    }

    // Activate matching testimony if defined
    const tDef = this._testimonyDefs.find((t) => t.testimonyId === clueId);
    if (tDef && !this.testimonies.some((t) => t.testimonyId === clueId)) {
      this.testimonies.push({
        testimonyId: tDef.testimonyId,
        speakerNpcId: tDef.speakerNpcId,
        speakerKey: tDef.speakerKey,
        quoteKey: tDef.quoteKey,
        reliability: tDef.initialReliability || RELIABILITY_TAGS.SUBJECTIVE,
        refutedByClueId: tDef.refutedByClueId || null,
        corroboratedByClueIds: Array.isArray(tDef.corroboratedByClueIds) ? [...tDef.corroboratedByClueIds] : [],
      });
    }

    // Upgrade identity verification when hairpin engraving is discovered
    if (clueId === 'clue_c0_hairpin_engraving') {
      this.identity.betrothedNameKey = 'nar.story.c0.betrothed_chu_hanh';
      this.identity.verified = true;
    }

    // Resolve open questions matching clueId
    for (const q of this.openQuestions) {
      if (q.resolvedByClueId === clueId) {
        q.resolved = true;
      }
    }

    this._recomputeReliabilityAndStage();
    return isNew;
  }

  hasClue(clueId) {
    return this.discoveredClueSet.has(clueId);
  }

  hasRelic(relicId) {
    if (!relicId) return false;
    const list = this.relics3D;
    for (let i = 0; i < list.length; i++) {
      if (list[i].relicId === relicId && list[i].discovered) return true;
    }
    return false;
  }

  getDiscoveredRelicCount() {
    let count = 0;
    const list = this.relics3D;
    for (let i = 0; i < list.length; i++) {
      if (list[i].discovered) count++;
    }
    return count;
  }

  get discoveredRelics() {
    return new Set(this.relics3D.filter((r) => r.discovered).map((r) => r.relicId));
  }

  discoverRelic(relicId) {
    const relic = this.relics3D.find((r) => r.relicId === relicId);
    if (!relic) return false;
    relic.discovered = true;
    this._recomputeReliabilityAndStage();
    return true;
  }

  grantRelicConsent(relicId) {
    const relic = this.relics3D.find((r) => r.relicId === relicId);
    if (!relic) return false;
    relic.consentGranted = true;
    return true;
  }

  recordHotspotDiscovery(relicId, hotspotId, unlocksClueId = null) {
    const relic = this.relics3D.find((r) => r.relicId === relicId);
    if (relic && !relic.discoveredHotspots.includes(hotspotId)) {
      relic.discovered = true;
      relic.discoveredHotspots.push(hotspotId);
    }
    if (unlocksClueId) {
      this.addClue(unlocksClueId, { source: 'relic_hotspot', relicId, hotspotId });
    }
    return true;
  }

  recordContradiction({ contradictionId, pinA, pinB, summaryKey }) {
    if (!contradictionId) return false;
    if (!this.contradictions.some((c) => c.contradictionId === contradictionId)) {
      this.contradictions.push({
        contradictionId,
        pinA,
        pinB,
        summaryKey,
        discoveredAt: Date.now(),
      });
    }
    // Check if any testimony unlocks upon this contradiction (e.g. Lao Tran confession ready)
    this._recomputeReliabilityAndStage();
    return true;
  }

  recordVerifiedEvent(eventId, titleKey, proofClueIds = []) {
    if (!eventId) return false;
    if (!this.verifiedEvents.some((e) => e.eventId === eventId)) {
      this.verifiedEvents.push({
        eventId,
        titleKey,
        proofClueIds: [...proofClueIds],
      });
    }
    return true;
  }

  adjustPersonTrust(npcId, delta, newAttitudeKey = null) {
    const person = this.relatedPersons.find((p) => p.npcId === npcId);
    if (!person) return null;
    person.trust = Math.max(0, Math.min(100, person.trust + (Number(delta) || 0)));
    if (newAttitudeKey) {
      person.attitudeKey = newAttitudeKey;
    }
    return person.trust;
  }

  unlockMemoryLevel(level) {
    const lv = Number(level);
    if (lv >= 1 && lv <= 3) {
      this.unlockedMemoryLevels.add(lv);
    }
    return this.unlockedMemoryLevels.has(lv);
  }

  markClusterSealed(selectedPropositions = {}) {
    this.playerHypotheses.selectedPropositions = { ...selectedPropositions };
    this.playerHypotheses.clusterSealed = true;
    this.soulWishAndRequest.revealed = true;
    this.unlockMemoryLevel(2);
    if (this.investigationStage !== INVESTIGATION_STAGES.RESOLVED) {
      this.investigationStage = INVESTIGATION_STAGES.READY_TO_CONFRONT;
    }
  }

  resolveCase({
    endingId,
    ruling = 'BRIDGE_CROSSING',
    titleKey = null,
    subtitleKey = null,
    keepsakeId = null,
    agencyHistory = [],
  }) {
    this.investigationStage = INVESTIGATION_STAGES.RESOLVED;
    this.unlockMemoryLevel(3);
    this.finalOutcome = {
      resolved: true,
      ruling,
      endingId,
      titleKey,
      subtitleKey,
      keepsakeId,
      agencyHistory: [...agencyHistory],
    };
    return { ...this.finalOutcome };
  }

  _recomputeReliabilityAndStage() {
    for (const t of this.testimonies) {
      if (t.refutedByClueId && this.discoveredClueSet.has(t.refutedByClueId)) {
        t.reliability = RELIABILITY_TAGS.CONTRADICTED;
      } else if (
        t.corroboratedByClueIds.length > 0 &&
        t.corroboratedByClueIds.every((cid) => this.discoveredClueSet.has(cid))
      ) {
        t.reliability = RELIABILITY_TAGS.VERIFIED;
      }
    }

    if (this.investigationStage === INVESTIGATION_STAGES.RESOLVED) return;
    if (this.playerHypotheses.clusterSealed) {
      this.investigationStage = INVESTIGATION_STAGES.READY_TO_CONFRONT;
    } else if (this.contradictions.length > 0 || this.clues.length >= 4) {
      this.investigationStage = INVESTIGATION_STAGES.RECONSTRUCTING;
    } else if (this.clues.length > 0 || this.relics3D.some((r) => r.discovered)) {
      this.investigationStage = INVESTIGATION_STAGES.GATHERING;
    }
  }

  getDossier12Sections() {
    return {
      identity: { ...this.identity },
      arrivalContext: { ...this.arrivalContext },
      relatedPersons: this.relatedPersons.map((p) => ({ ...p })),
      relics3D: this.relics3D.map((r) => ({ ...r, discoveredHotspots: [...r.discoveredHotspots] })),
      testimonies: this.testimonies.map((t) => ({ ...t })),
      verifiedEvents: this.verifiedEvents.map((e) => ({ ...e })),
      openQuestions: this.openQuestions.map((q) => ({ ...q })),
      contradictions: this.contradictions.map((c) => ({ ...c })),
      playerHypotheses: {
        ...this.playerHypotheses,
        selectedPropositions: { ...this.playerHypotheses.selectedPropositions },
      },
      soulWishAndRequest: { ...this.soulWishAndRequest },
      investigationStage: this.investigationStage,
      finalOutcome: {
        ...this.finalOutcome,
        agencyHistory: [...this.finalOutcome.agencyHistory],
      },
    };
  }

  exportSnapshot() {
    return {
      ...this.getDossier12Sections(),
      discoveredClueSet: [...this.discoveredClueSet],
      clues: this.clues.map((c) => ({ ...c })),
      unlockedMemoryLevels: [...this.unlockedMemoryLevels],
    };
  }

  hydrateSnapshot(snap = null) {
    if (!snap || typeof snap !== 'object') return false;

    if (Array.isArray(snap.clues)) {
      this.clues = snap.clues.map((c) => ({ ...c }));
    }
    const clueIds = Array.isArray(snap.discoveredClueSet)
      ? snap.discoveredClueSet
      : this.clues.map((c) => c.clueId).filter(Boolean);
    for (const cid of clueIds) {
      if (cid) this.addClue(cid);
    }

    if (Array.isArray(snap.relics3D)) {
      for (const sr of snap.relics3D) {
        const target = this.relics3D.find((r) => r.relicId === sr?.relicId);
        if (!target) continue;
        target.discovered = Boolean(sr.discovered);
        target.consentGranted = sr.requiresConsent === false ? true : Boolean(sr.consentGranted);
        target.discoveredHotspots = Array.isArray(sr.discoveredHotspots) ? [...sr.discoveredHotspots] : [];
      }
    }

    if (Array.isArray(snap.relatedPersons)) {
      for (const sp of snap.relatedPersons) {
        const target = this.relatedPersons.find((p) => p.npcId === sp?.npcId);
        if (!target) continue;
        if (Number.isFinite(sp.trust)) target.trust = sp.trust;
        if (sp.attitudeKey) target.attitudeKey = sp.attitudeKey;
      }
    }

    if (Array.isArray(snap.contradictions)) {
      for (const c of snap.contradictions) {
        if (c?.contradictionId) this.recordContradiction(c);
      }
    }

    if (Array.isArray(snap.verifiedEvents)) {
      for (const ev of snap.verifiedEvents) {
        if (ev?.eventId) this.recordVerifiedEvent(ev.eventId, ev.titleKey, ev.proofClueIds);
      }
    }

    if (Array.isArray(snap.unlockedMemoryLevels)) {
      for (const lv of snap.unlockedMemoryLevels) {
        this.unlockMemoryLevel(lv);
      }
    }

    if (snap.playerHypotheses && typeof snap.playerHypotheses === 'object') {
      this.playerHypotheses = {
        selectedPropositions: { ...(snap.playerHypotheses.selectedPropositions || {}) },
        clusterSealed: Boolean(snap.playerHypotheses.clusterSealed),
        failedAttempts: Number(snap.playerHypotheses.failedAttempts) || 0,
      };
      if (this.playerHypotheses.clusterSealed) {
        this.soulWishAndRequest.revealed = true;
      }
    }

    if (snap.soulWishAndRequest && typeof snap.soulWishAndRequest === 'object') {
      this.soulWishAndRequest.revealed = Boolean(snap.soulWishAndRequest.revealed);
    }

    if (snap.finalOutcome && typeof snap.finalOutcome === 'object' && snap.finalOutcome.resolved) {
      this.finalOutcome = {
        ...this.finalOutcome,
        ...snap.finalOutcome,
        agencyHistory: Array.isArray(snap.finalOutcome.agencyHistory) ? [...snap.finalOutcome.agencyHistory] : [],
      };
    }

    if (typeof snap.investigationStage === 'string') {
      this.investigationStage = snap.investigationStage;
    }
    this._recomputeReliabilityAndStage();
    return true;
  }
}
