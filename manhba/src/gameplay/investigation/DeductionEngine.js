/**
 * DeductionEngine
 * Cluster-locked 3-proposition deduction validator (Book 04 Section 4.2.2).
 * Prevents per-slot brute-force guessing: evaluates all 3 propositions simultaneously
 * only when minimumRequiredClues + minimumRequiredLinks have been physically verified.
 */

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/investigation/DeductionEngine',
  phase: 'VS-M6',
  responsibility: 'Lock and validate 3-proposition deduction clusters against verified clues and red-thread links',
});

export class DeductionEngine {
  constructor({ clusterSpec = {}, soulCaseFile = null, eventBus = null } = {}) {
    this.clusterId = clusterSpec.clusterId || 'cluster_default';
    this.minimumRequiredClues = Array.isArray(clusterSpec.minimumRequiredClues)
      ? [...clusterSpec.minimumRequiredClues]
      : [];
    this.minimumRequiredLinks = Array.isArray(clusterSpec.minimumRequiredLinks)
      ? [...clusterSpec.minimumRequiredLinks]
      : [];
    this.propositions = Array.isArray(clusterSpec.propositions)
      ? clusterSpec.propositions.map((p) => ({
          slotId: p.slotId,
          promptKey: p.promptKey,
          correctOptionId: p.correctOptionId,
          options: Array.isArray(p.options) ? p.options.map((o) => ({ ...o })) : [],
        }))
      : [];
    this.mengPoHintKey = clusterSpec.mengPoHintKey || 'nar.story.c0.mengpo_gentle_hint';

    this.soulCaseFile = soulCaseFile || null;
    this.eventBus = eventBus || null;

    this.selections = {};
    this.isSealed = false;
    this.failedAttempts = 0;
  }

  setProposition(slotId, optionId) {
    if (this.isSealed) return false;
    const slot = this.propositions.find((p) => p.slotId === slotId);
    if (!slot) return false;
    if (!slot.options.some((o) => o.optionId === optionId)) return false;
    // Deliberately returns NO correctness hint on single-slot selection!
    this.selections[slotId] = optionId;
    return true;
  }

  areAllSlotsFilled() {
    return this.propositions.length > 0 && this.propositions.every((p) => Boolean(this.selections[p.slotId]));
  }

  sealCluster({ discoveredClues = [], lockedLinkIds = [] } = {}) {
    if (this.isSealed) {
      return {
        sealed: true,
        code: 'ALREADY_SEALED',
        messageKey: 'gp.inv.feedback.cluster_sealed',
      };
    }

    if (!this.areAllSlotsFilled()) {
      return {
        sealed: false,
        code: 'INCOMPLETE_CLUSTER',
        messageKey: 'gp.inv.feedback.insufficient_evidence',
      };
    }

    const clueSet = discoveredClues instanceof Set ? discoveredClues : new Set(discoveredClues);
    const linkSet = lockedLinkIds instanceof Set ? lockedLinkIds : new Set(lockedLinkIds);

    // 1. Evidence Gate FIRST: even if all 3 slots were guessed right, reject without physical clues + red-thread links!
    const missingClues = this.minimumRequiredClues.filter((cid) => !clueSet.has(cid));
    const missingLinks = this.minimumRequiredLinks.filter((lid) => !linkSet.has(lid));
    if (missingClues.length > 0 || missingLinks.length > 0) {
      return {
        sealed: false,
        code: 'INSUFFICIENT_EVIDENCE',
        missingClues,
        missingLinks,
        messageKey: 'gp.inv.feedback.insufficient_evidence',
      };
    }

    // 2. Simultaneous 3-Proposition Logic Check (never exposes which individual slot failed!)
    const allCorrect = this.propositions.every(
      (p) => this.selections[p.slotId] === p.correctOptionId
    );
    if (!allCorrect) {
      this.failedAttempts += 1;
      if (this.soulCaseFile) {
        this.soulCaseFile.playerHypotheses.failedAttempts = this.failedAttempts;
      }
      return {
        sealed: false,
        code: 'CONTRADICTION_DETECTED',
        failedAttempts: this.failedAttempts,
        mengPoHintUnlocked: this.failedAttempts >= 3,
        mengPoHintKey: this.failedAttempts >= 3 ? this.mengPoHintKey : null,
        messageKey: 'gp.inv.feedback.contradiction_detected',
      };
    }

    this.isSealed = true;
    this.soulCaseFile?.markClusterSealed?.(this.selections);
    this.eventBus?.emit?.('investigation:cluster-sealed', {
      clusterId: this.clusterId,
      selections: { ...this.selections },
    });

    return {
      sealed: true,
      code: 'CLUSTER_SEALED',
      selections: { ...this.selections },
      messageKey: 'gp.inv.feedback.cluster_sealed',
    };
  }

  exportSnapshot() {
    return {
      selections: { ...this.selections },
      isSealed: Boolean(this.isSealed),
      failedAttempts: Number(this.failedAttempts) || 0,
    };
  }

  hydrateSnapshot(snap = null) {
    if (!snap || typeof snap !== 'object') return false;
    this.selections = snap.selections && typeof snap.selections === 'object' ? { ...snap.selections } : {};
    this.isSealed = Boolean(snap.isSealed);
    this.failedAttempts = Number(snap.failedAttempts) || 0;
    if (this.soulCaseFile) {
      this.soulCaseFile.playerHypotheses.selectedPropositions = { ...this.selections };
      this.soulCaseFile.playerHypotheses.failedAttempts = this.failedAttempts;
      if (this.isSealed) {
        this.soulCaseFile.playerHypotheses.clusterSealed = true;
      }
    }
    return true;
  }
}
