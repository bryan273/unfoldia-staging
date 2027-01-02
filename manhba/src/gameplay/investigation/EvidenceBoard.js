/**
 * EvidenceBoard
 * Cinnabar-red silk thread (`chỉ chu sa`) graph & drag-and-drop pin linker
 * modeled directly after the right half of 02_RENOVATION_AND_EVIDENCE_UI_SHEET.jpg.
 */

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/investigation/EvidenceBoard',
  phase: 'VS-M6',
  responsibility: 'Red-thread contradiction/corroboration graph, drag-and-drop pin state, and Insight Tokens',
});

function makePairKey(pinA, pinB) {
  return [String(pinA), String(pinB)].sort().join('::');
}

export class EvidenceBoard {
  constructor({ boardSpec = {}, soulCaseFile = null, eventBus = null } = {}) {
    this.pins = Array.isArray(boardSpec.pins) ? boardSpec.pins.map((p) => ({ ...p })) : [];
    this.validLinks = Array.isArray(boardSpec.validLinks) ? boardSpec.validLinks.map((l) => ({ ...l })) : [];
    this.soulCaseFile = soulCaseFile || null;
    this.eventBus = eventBus || null;

    this.lockedThreads = [];
    this.insightTokens = [];
    this._lockedByPair = new Map();

    this.dragState = {
      active: false,
      fromPinId: null,
      pointerX: 0,
      pointerY: 0,
    };
  }

  getPinsWithAvailability() {
    return this.pins.map((pin) => ({
      ...pin,
      unlocked: !this.soulCaseFile || !pin.clueId || this.soulCaseFile.hasClue(pin.clueId),
    }));
  }

  beginThreadDrag(fromPinId, x = 0, y = 0) {
    const pin = this.pins.find((p) => p.pinId === fromPinId);
    if (!pin) return false;
    this.dragState = {
      active: true,
      fromPinId,
      pointerX: Number(x) || pin.x,
      pointerY: Number(y) || pin.y,
    };
    return true;
  }

  updateThreadDrag(x, y) {
    if (!this.dragState.active) return false;
    this.dragState.pointerX = Number(x) || 0;
    this.dragState.pointerY = Number(y) || 0;
    return true;
  }

  cancelThreadDrag() {
    this.dragState = { active: false, fromPinId: null, pointerX: 0, pointerY: 0 };
  }

  completeThreadDrag(targetPinId) {
    const fromPinId = this.dragState.fromPinId;
    this.cancelThreadDrag();
    if (!fromPinId || !targetPinId || fromPinId === targetPinId) {
      return { linked: false, status: 'CANCELLED' };
    }
    return this.connectPins(fromPinId, targetPinId);
  }

  connectPins(pinAId, pinBId) {
    if (!pinAId || !pinBId || pinAId === pinBId) {
      return { linked: false, status: 'INVALID_PAIR' };
    }

    const pinA = this.pins.find((p) => p.pinId === pinAId);
    const pinB = this.pins.find((p) => p.pinId === pinBId);
    if (!pinA || !pinB) {
      return { linked: false, status: 'UNKNOWN_PIN' };
    }

    if (this.soulCaseFile) {
      const hasA = !pinA.clueId || this.soulCaseFile.hasClue(pinA.clueId);
      const hasB = !pinB.clueId || this.soulCaseFile.hasClue(pinB.clueId);
      if (!hasA || !hasB) {
        return {
          linked: false,
          status: 'INSUFFICIENT_EVIDENCE',
          messageKey: 'gp.inv.feedback.insufficient_evidence',
        };
      }
    }

    const pairKey = makePairKey(pinAId, pinBId);
    if (this._lockedByPair.has(pairKey)) {
      const existing = this._lockedByPair.get(pairKey);
      return {
        linked: true,
        alreadyLinked: true,
        status: existing.relation,
        thread: existing,
      };
    }

    const match = this.validLinks.find((l) => makePairKey(l.pinA, l.pinB) === pairKey);
    if (!match) {
      return {
        linked: false,
        status: 'UNRELATED_LINK',
        messageKey: 'gp.inv.feedback.link_unrelated',
      };
    }

    const thread = {
      linkId: match.linkId,
      pinA: pinA.pinId,
      pinB: pinB.pinId,
      x1: pinA.x,
      y1: pinA.y,
      x2: pinB.x,
      y2: pinB.y,
      relation: match.relation,
      contradictionId: match.contradictionId || null,
      insightTokenId: match.insightTokenId || null,
      summaryKey: match.summaryKey,
    };

    this._lockedByPair.set(pairKey, thread);
    this.lockedThreads.push(thread);

    if (match.insightTokenId && !this.insightTokens.includes(match.insightTokenId)) {
      this.insightTokens.push(match.insightTokenId);
    }

    if (match.relation === 'CONTRADICTION' && this.soulCaseFile) {
      this.soulCaseFile.recordContradiction({
        contradictionId: match.contradictionId || match.linkId,
        pinA: pinA.pinId,
        pinB: pinB.pinId,
        summaryKey: match.summaryKey,
      });
    } else if (match.relation === 'CORROBORATION' && this.soulCaseFile) {
      this.soulCaseFile.recordVerifiedEvent(
        match.insightTokenId || match.linkId,
        match.summaryKey,
        [pinA.clueId, pinB.clueId].filter(Boolean)
      );
    }

    this.eventBus?.emit?.('investigation:thread-linked', thread);

    return {
      linked: true,
      alreadyLinked: false,
      status: match.relation,
      messageKey: match.relation === 'CONTRADICTION'
        ? 'gp.inv.feedback.link_valid_contradiction'
        : 'gp.inv.feedback.link_valid_corroboration',
      thread,
    };
  }

  unlinkPins(pinAId, pinBId) {
    if (!pinAId || !pinBId || pinAId === pinBId) {
      return { unlinked: false, status: 'INVALID_PAIR' };
    }
    const pairKey = makePairKey(pinAId, pinBId);
    const existing = this._lockedByPair.get(pairKey);
    if (!existing) {
      return { unlinked: false, status: 'NOT_LINKED' };
    }

    this._lockedByPair.delete(pairKey);
    const idx = this.lockedThreads.indexOf(existing);
    if (idx >= 0) {
      this.lockedThreads.splice(idx, 1);
    }

    // Recompute active insightTokens from remaining locked threads
    this.insightTokens = [];
    for (let i = 0; i < this.lockedThreads.length; i++) {
      const tok = this.lockedThreads[i].insightTokenId;
      if (tok && !this.insightTokens.includes(tok)) {
        this.insightTokens.push(tok);
      }
    }

    // Clean corresponding contradiction / verified event on SoulCaseFile if no longer backed
    if (this.soulCaseFile) {
      if (existing.relation === 'CONTRADICTION' && Array.isArray(this.soulCaseFile.contradictions)) {
        const cId = existing.contradictionId || existing.linkId;
        this.soulCaseFile.contradictions = this.soulCaseFile.contradictions.filter(
          (c) => c.contradictionId !== cId
        );
      } else if (existing.relation === 'CORROBORATION' && Array.isArray(this.soulCaseFile.verifiedEvents)) {
        const evId = existing.insightTokenId || existing.linkId;
        this.soulCaseFile.verifiedEvents = this.soulCaseFile.verifiedEvents.filter(
          (ev) => ev.eventId !== evId
        );
      }
    }

    this.eventBus?.emit?.('investigation:thread-unlinked', {
      ...existing,
      pinA: existing.pinA,
      pinB: existing.pinB,
    });

    return {
      unlinked: true,
      status: 'UNLINKED',
      thread: existing,
    };
  }

  getLinkedEdges() {
    return this.lockedThreads.map((t) => ({ ...t }));
  }

  getLockedLinkIds() {
    return this.lockedThreads.map((t) => t.linkId);
  }

  getProgress() {
    return {
      linkedCount: this.lockedThreads.length,
      totalValidLinks: this.validLinks.length,
      insightTokens: [...this.insightTokens],
    };
  }

  exportSnapshot() {
    return {
      lockedThreads: this.lockedThreads.map((t) => ({ ...t })),
      insightTokens: [...this.insightTokens],
    };
  }

  hydrateSnapshot(snap = null) {
    if (!snap || typeof snap !== 'object') return false;
    this.lockedThreads = [];
    this._lockedByPair.clear();
    this.insightTokens = [];

    const threads = Array.isArray(snap.lockedThreads) ? snap.lockedThreads : [];
    for (const th of threads) {
      if (!th?.pinA || !th?.pinB) continue;
      const pinA = this.pins.find((p) => p.pinId === th.pinA);
      const pinB = this.pins.find((p) => p.pinId === th.pinB);
      if (!pinA || !pinB) continue;
      const pairKey = makePairKey(pinA.pinId, pinB.pinId);
      if (this._lockedByPair.has(pairKey)) continue;
      const match = this.validLinks.find((l) => makePairKey(l.pinA, l.pinB) === pairKey);
      const restored = {
        linkId: th.linkId || match?.linkId,
        pinA: pinA.pinId,
        pinB: pinB.pinId,
        x1: pinA.x,
        y1: pinA.y,
        x2: pinB.x,
        y2: pinB.y,
        relation: th.relation || match?.relation,
        contradictionId: th.contradictionId || match?.contradictionId || null,
        insightTokenId: th.insightTokenId || match?.insightTokenId || null,
        summaryKey: th.summaryKey || match?.summaryKey,
      };
      this._lockedByPair.set(pairKey, restored);
      this.lockedThreads.push(restored);
      if (restored.insightTokenId && !this.insightTokens.includes(restored.insightTokenId)) {
        this.insightTokens.push(restored.insightTokenId);
      }
    }

    if (Array.isArray(snap.insightTokens)) {
      for (const tok of snap.insightTokens) {
        if (tok && !this.insightTokens.includes(tok)) {
          this.insightTokens.push(tok);
        }
      }
    }
    return true;
  }
}
