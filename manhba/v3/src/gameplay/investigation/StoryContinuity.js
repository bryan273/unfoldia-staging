/**
 * StoryContinuity (StoryContinuityLedger)
 * Enforces Book 04 Section 5.1 Continuity Guardrails:
 * 1. worldFactsKnownByPlayer: blocks asking about unknown facts
 * 2. npcKnowledgeMap[npcId]: blocks telepathic knowledge leaks across isolated NPCs
 * 3. itemCustody[itemId]: enforces single physical holder/location per relic/item
 * 4. decisionLedger[npcId]: tracks agency choices (e.g., REFUSE -> greeting_after_refusal)
 */

import { containsForbiddenFactPhrase } from './QuarantineGuard.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/investigation/StoryContinuity',
  phase: 'VS-M6',
  responsibility: 'Track world facts known by player, NPC knowledge graph, item custody, and agency decisions with 0 contradictions',
});

export class StoryContinuity {
  constructor(initialLedger = null) {
    const raw = initialLedger && typeof initialLedger === 'object' ? initialLedger : {};
    this.ledger = {
      worldFactsKnownByPlayer: Array.isArray(raw.worldFactsKnownByPlayer)
        ? [...new Set(raw.worldFactsKnownByPlayer.filter((f) => !containsForbiddenFactPhrase(String(f))))]
        : [],
      npcKnowledgeMap: {},
      itemCustody: {},
      decisionLedger: {},
      completedEvents: Array.isArray(raw.completedEvents) ? [...new Set(raw.completedEvents)] : [],
      visitCountsByNpc: { ...(raw.visitCountsByNpc || {}) },
    };

    if (raw.npcKnowledgeMap && typeof raw.npcKnowledgeMap === 'object') {
      for (const [npcId, facts] of Object.entries(raw.npcKnowledgeMap)) {
        this.ledger.npcKnowledgeMap[npcId] = Array.isArray(facts) ? [...new Set(facts)] : [];
      }
    }
    if (raw.itemCustody && typeof raw.itemCustody === 'object') {
      for (const [itemId, entry] of Object.entries(raw.itemCustody)) {
        if (entry && typeof entry === 'object') {
          this.ledger.itemCustody[itemId] = { ...entry };
        }
      }
    }
    if (raw.decisionLedger && typeof raw.decisionLedger === 'object') {
      for (const [npcId, list] of Object.entries(raw.decisionLedger)) {
        this.ledger.decisionLedger[npcId] = Array.isArray(list) ? list.map((d) => ({ ...d })) : [];
      }
    }
  }

  // 1. Player Known Facts Guardrail
  learnFact(factId, { witnessNpcIds = [] } = {}) {
    if (!factId || typeof factId !== 'string') return false;
    if (containsForbiddenFactPhrase(factId)) return false;
    if (!this.ledger.worldFactsKnownByPlayer.includes(factId)) {
      this.ledger.worldFactsKnownByPlayer.push(factId);
    }
    for (const npcId of witnessNpcIds) {
      this.recordNpcKnowledge(npcId, factId);
    }
    return true;
  }

  knowsFact(factId) {
    return this.ledger.worldFactsKnownByPlayer.includes(factId);
  }

  canAskAboutFact(factId) {
    if (!factId) return true;
    return this.knowsFact(factId);
  }

  // 2. NPC Knowledge Graph Guardrail (Zero Telepathic Leaks)
  recordNpcKnowledge(npcId, factId) {
    if (!npcId || !factId) return false;
    if (containsForbiddenFactPhrase(String(factId))) return false;
    if (!Array.isArray(this.ledger.npcKnowledgeMap[npcId])) {
      this.ledger.npcKnowledgeMap[npcId] = [];
    }
    if (!this.ledger.npcKnowledgeMap[npcId].includes(factId)) {
      this.ledger.npcKnowledgeMap[npcId].push(factId);
    }
    return true;
  }

  doesNpcKnow(npcId, factId) {
    if (!npcId || !factId) return false;
    const list = this.ledger.npcKnowledgeMap[npcId];
    return Array.isArray(list) && list.includes(factId);
  }

  propagateFact(fromNpcId, toNpcId, factId, { playerShared = false, publicEvent = false } = {}) {
    if (!toNpcId || !factId) return false;
    const sourceKnows = fromNpcId === 'player'
      ? this.knowsFact(factId)
      : this.doesNpcKnow(fromNpcId, factId);
    if (!sourceKnows) return false;
    if (!playerShared && !publicEvent) {
      // Private conversation stays confidential unless explicitly shared or public
      return false;
    }
    return this.recordNpcKnowledge(toNpcId, factId);
  }

  // 3. Item & Relic Custody Guardrail (Single Exclusive Location/Holder)
  setItemCustody(itemId, holderId, locationId = null) {
    if (!itemId || !holderId) return null;
    const record = {
      itemId,
      holderId,
      locationId: locationId || holderId,
      updatedAt: Date.now(),
    };
    this.ledger.itemCustody[itemId] = record;
    return { ...record };
  }

  getItemCustody(itemId) {
    const entry = this.ledger.itemCustody[itemId];
    return entry ? { ...entry } : null;
  }

  isItemInPlayerSatchel(itemId) {
    const entry = this.ledger.itemCustody[itemId];
    return Boolean(entry && entry.holderId === 'player');
  }

  transferItem(itemId, expectedFromHolderId, toHolderId, toLocationId = null) {
    if (!itemId || !toHolderId) {
      return { transferred: false, reason: 'INVALID_ARGS' };
    }
    const current = this.ledger.itemCustody[itemId];
    if (expectedFromHolderId && current && current.holderId !== expectedFromHolderId) {
      return {
        transferred: false,
        reason: 'CUSTODY_MISMATCH',
        actualHolderId: current.holderId,
      };
    }
    const updated = this.setItemCustody(itemId, toHolderId, toLocationId || toHolderId);
    return { transferred: true, reason: 'OK', custody: updated };
  }

  // 4. Decision Ledger & Post-Refusal Greeting Continuity
  recordDecision(npcId, requestId, agencyType, choiceId, consequence = {}) {
    if (!npcId || !agencyType) return null;
    if (!Array.isArray(this.ledger.decisionLedger[npcId])) {
      this.ledger.decisionLedger[npcId] = [];
    }
    const entry = {
      requestId: requestId || 'adhoc',
      agencyType,
      choiceId: choiceId || agencyType,
      consequence: { ...consequence },
      recordedAt: Date.now(),
    };
    this.ledger.decisionLedger[npcId].push(entry);
    return entry;
  }

  getNpcDecisions(npcId) {
    return Array.isArray(this.ledger.decisionLedger[npcId])
      ? [...this.ledger.decisionLedger[npcId]]
      : [];
  }

  recordNpcInteractionVisit(npcId) {
    if (!npcId) return 0;
    const next = (this.ledger.visitCountsByNpc[npcId] || 0) + 1;
    this.ledger.visitCountsByNpc[npcId] = next;
    return next;
  }

  getGreetingBranch(npcId) {
    const history = this.getNpcDecisions(npcId);
    if (history.length > 0) {
      const latest = history[history.length - 1];
      if (latest.agencyType === 'REFUSE') {
        return 'greeting_after_refusal';
      }
      if (latest.agencyType === 'RECONSIDER') {
        return 'greeting_after_reconsider';
      }
      if (latest.agencyType === 'COUNTER_OFFER') {
        return 'greeting_after_counter_offer';
      }
    }
    const visits = this.ledger.visitCountsByNpc[npcId] || 0;
    return visits > 1 ? 'greeting_repeat_visit' : 'greeting_first_visit';
  }

  completeEvent(eventId) {
    if (eventId && !this.ledger.completedEvents.includes(eventId)) {
      this.ledger.completedEvents.push(eventId);
    }
    return true;
  }

  hasCompletedEvent(eventId) {
    return this.ledger.completedEvents.includes(eventId);
  }

  verifyZeroContradictions() {
    const violations = [];
    for (const fact of this.ledger.worldFactsKnownByPlayer) {
      if (containsForbiddenFactPhrase(fact)) {
        violations.push(`FORBIDDEN_FACT_IN_LEDGER:${fact}`);
      }
    }
    for (const [itemId, custody] of Object.entries(this.ledger.itemCustody)) {
      if (!custody || typeof custody.holderId !== 'string' || !custody.holderId) {
        violations.push(`ORPHAN_ITEM_CUSTODY:${itemId}`);
      }
    }
    for (const [npcId, history] of Object.entries(this.ledger.decisionLedger)) {
      if (history.length > 0 && history[history.length - 1].agencyType === 'REFUSE') {
        if (this.getGreetingBranch(npcId) !== 'greeting_after_refusal') {
          violations.push(`REFUSAL_GREETING_MISMATCH:${npcId}`);
        }
      }
    }
    return {
      valid: violations.length === 0,
      violations,
    };
  }

  exportSnapshot() {
    return {
      worldFactsKnownByPlayer: [...this.ledger.worldFactsKnownByPlayer],
      npcKnowledgeMap: Object.fromEntries(
        Object.entries(this.ledger.npcKnowledgeMap).map(([k, v]) => [k, [...v]])
      ),
      itemCustody: Object.fromEntries(
        Object.entries(this.ledger.itemCustody).map(([k, v]) => [k, { ...v }])
      ),
      decisionLedger: Object.fromEntries(
        Object.entries(this.ledger.decisionLedger).map(([k, v]) => [k, v.map((d) => ({ ...d }))])
      ),
      completedEvents: [...this.ledger.completedEvents],
      visitCountsByNpc: { ...this.ledger.visitCountsByNpc },
    };
  }
}

export { StoryContinuity as StoryContinuityLedger };
