/**
 * TimelineReconstruction
 * Implements Book 04 Section 4.3 (Master Spec V.5.3):
 * - All 3 Topologies: SINGLE_LINEAR, MULTI_LIFE_CYCLE, PARALLEL_RASHOMON
 * - All 4 Event States: VERIFIED, REPORTED, HYPOTHESIS, MISSING_GAP
 * - Deterministic 3-step Anti-Blind-Guessing Validator:
 *   Step 1: INSUFFICIENT_EVIDENCE (blocks lucky order guessing when proofs or gaps are missing)
 *   Step 2: CONTRADICTION_DETECTED / REFUTED_OR_INVALID_NODE (flags refuted lies or decoy hypotheses)
 *   Step 3: CONTRADICTION_DETECTED / TEMPORAL_CONTRADICTION (checks monotonic validOrderGroup & Rashomon watch columns)
 */

import { isTestHarnessActive } from '../../core/SaveStoreV3.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/investigation/TimelineReconstruction',
  phase: 'VS-M6',
  responsibility: '3-topology timeline reconstruction with 4 event states and anti-guessing sequence validator',
});

export const TIMELINE_TOPOLOGIES = Object.freeze({
  SINGLE_LINEAR: 'SINGLE_LINEAR',
  MULTI_LIFE_CYCLE: 'MULTI_LIFE_CYCLE',
  PARALLEL_RASHOMON: 'PARALLEL_RASHOMON',
});

export const TIMELINE_EVENT_STATES = Object.freeze({
  VERIFIED: 'VERIFIED',
  REPORTED: 'REPORTED',
  HYPOTHESIS: 'HYPOTHESIS',
  MISSING_GAP: 'MISSING_GAP',
});

export class TimelineReconstruction {
  constructor({ caseId = 'CASE_C0_WILLOW_PIER', timelineSpec = {} } = {}) {
    this.caseId = caseId;
    this.topology = Object.values(TIMELINE_TOPOLOGIES).includes(timelineSpec.topology)
      ? timelineSpec.topology
      : TIMELINE_TOPOLOGIES.SINGLE_LINEAR;

    this.lanes = Array.isArray(timelineSpec.lanes) && timelineSpec.lanes.length > 0
      ? timelineSpec.lanes.map((l) => ({ ...l }))
      : [{ laneId: 'main', labelKey: 'gp.timeline.c0.lane_main' }];

    this.timeColumns = Array.isArray(timelineSpec.timeColumns)
      ? timelineSpec.timeColumns.map((c) => ({ ...c }))
      : [];

    this.roleMappings = Array.isArray(timelineSpec.roleMappings)
      ? timelineSpec.roleMappings.map((m) => ({ ...m }))
      : [];

    this.nodesById = new Map();
    const rawNodes = Array.isArray(timelineSpec.nodes) ? timelineSpec.nodes : [];
    for (const n of rawNodes) {
      this.nodesById.set(n.nodeId, {
        ...n,
        sourceClueIds: Array.isArray(n.sourceClueIds) ? [...n.sourceClueIds] : [],
        orderProofClueIds: Array.isArray(n.orderProofClueIds) ? [...n.orderProofClueIds] : [],
        refutedByClueIds: Array.isArray(n.refutedByClueIds) ? [...n.refutedByClueIds] : [],
      });
    }

    this.placedSlots = {};
    for (const lane of this.lanes) {
      if (this.topology === TIMELINE_TOPOLOGIES.PARALLEL_RASHOMON && this.timeColumns.length > 0) {
        this.placedSlots[lane.laneId] = new Array(this.timeColumns.length).fill(null);
      } else {
        this.placedSlots[lane.laneId] = [];
      }
    }

    // Seed initial track with locked anchors, initial REPORTED claims, and MISSING_GAP placeholders
    for (const node of this.nodesById.values()) {
      if (
        Number.isInteger(node.lockedSlotIndex) ||
        node.status === TIMELINE_EVENT_STATES.MISSING_GAP ||
        (node.status === TIMELINE_EVENT_STATES.REPORTED && !node.isCanonicalInFinalTrack)
      ) {
        const laneArr = this.placedSlots[node.laneId] || (this.placedSlots[node.laneId] = []);
        if (this.topology === TIMELINE_TOPOLOGIES.PARALLEL_RASHOMON && Number.isInteger(node.lockedSlotIndex)) {
          laneArr[node.lockedSlotIndex] = node.nodeId;
        } else {
          laneArr.push(node.nodeId);
        }
      }
    }

    this.isSequenceVerified = false;
  }

  getNode(nodeId) {
    return this.nodesById.get(nodeId) || null;
  }

  getAvailableNodes(discoveredClueIds = []) {
    const clueSet = discoveredClueIds instanceof Set ? discoveredClueIds : new Set(discoveredClueIds);
    const out = [];
    for (const node of this.nodesById.values()) {
      const unlocked = node.sourceClueIds.length === 0
        || node.sourceClueIds.every((cid) => clueSet.has(cid));
      if (!unlocked) continue;
      const isRefuted = node.refutedByClueIds.length > 0
        && node.refutedByClueIds.every((cid) => clueSet.has(cid));
      out.push({
        ...node,
        isRefuted,
      });
    }
    return out;
  }

  setLaneSequence(laneId, nodeIds = []) {
    if (!this.placedSlots[laneId]) {
      this.placedSlots[laneId] = [];
    }
    // Notice: ZERO instant green/red scoring here to prevent N! brute-force dragging!
    this.placedSlots[laneId] = [...nodeIds];
    this.isSequenceVerified = false;
    return [...this.placedSlots[laneId]];
  }

  placeNode(laneId, slotIndex = null, nodeId = null) {
    const lane = this.placedSlots[laneId];
    if (!Array.isArray(lane)) return false;
    const node = this.nodesById.get(nodeId);
    if (!node) return false;

    if (slotIndex === null || slotIndex === undefined) {
      const existingIdx = lane.indexOf(nodeId);
      if (existingIdx >= 0) return true;
      const firstNull = lane.indexOf(null);
      if (firstNull >= 0) {
        lane[firstNull] = nodeId;
      } else {
        lane.push(nodeId);
      }
      this.isSequenceVerified = false;
      return true;
    }

    if (!Number.isInteger(slotIndex) || slotIndex < 0) return false;
    if (Number.isInteger(node.lockedSlotIndex) && node.lockedSlotIndex !== slotIndex) {
      return false;
    }
    const targetExisting = lane[slotIndex] ? this.nodesById.get(lane[slotIndex]) : null;
    if (Number.isInteger(targetExisting?.lockedSlotIndex)) {
      return false;
    }

    const oldIdx = lane.indexOf(nodeId);
    let targetIdx = slotIndex;
    if (oldIdx >= 0) {
      if (oldIdx === targetIdx) return true;
      const oldNode = this.nodesById.get(lane[oldIdx]);
      if (Number.isInteger(oldNode?.lockedSlotIndex)) return false;
      if (this.topology === TIMELINE_TOPOLOGIES.PARALLEL_RASHOMON) {
        lane[oldIdx] = null;
      } else {
        lane.splice(oldIdx, 1);
        if (oldIdx < targetIdx) targetIdx = Math.max(0, targetIdx - 1);
      }
    }

    if (this.topology === TIMELINE_TOPOLOGIES.PARALLEL_RASHOMON) {
      while (lane.length <= targetIdx) lane.push(null);
      lane[targetIdx] = nodeId;
    } else if (targetIdx >= lane.length) {
      lane.push(nodeId);
    } else {
      lane[targetIdx] = nodeId;
    }
    this.isSequenceVerified = false;
    return true;
  }

  placeNodeAtSlot(laneId, slotIndex, nodeId) {
    const lane = this.placedSlots[laneId];
    if (!Array.isArray(lane)) return false;
    if (slotIndex < 0) return false;
    while (lane.length <= slotIndex) lane.push(null);
    lane[slotIndex] = nodeId;
    this.isSequenceVerified = false;
    return true;
  }

  removeNode(laneId, slotIndex) {
    const lane = this.placedSlots[laneId];
    if (!Array.isArray(lane)) return false;
    if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= lane.length) return false;
    const node = lane[slotIndex] ? this.nodesById.get(lane[slotIndex]) : null;
    if (Number.isInteger(node?.lockedSlotIndex)) {
      return false;
    }
    if (this.topology === TIMELINE_TOPOLOGIES.PARALLEL_RASHOMON) {
      lane[slotIndex] = null;
    } else {
      lane.splice(slotIndex, 1);
    }
    this.isSequenceVerified = false;
    return true;
  }

  swapSlots(laneId, indexA, indexB) {
    const lane = this.placedSlots[laneId];
    if (!Array.isArray(lane)) return false;
    if (indexA < 0 || indexB < 0 || indexA >= lane.length || indexB >= lane.length) return false;
    const nodeA = this.nodesById.get(lane[indexA]);
    const nodeB = this.nodesById.get(lane[indexB]);
    if (Number.isInteger(nodeA?.lockedSlotIndex) || Number.isInteger(nodeB?.lockedSlotIndex)) {
      return false;
    }
    const tmp = lane[indexA];
    lane[indexA] = lane[indexB];
    lane[indexB] = tmp;
    this.isSequenceVerified = false;
    return true;
  }

  getGentleHint(laneId = 'main', discoveredClueIds = []) {
    const clueSet = discoveredClueIds instanceof Set ? discoveredClueIds : new Set(discoveredClueIds);
    const placed = this.placedSlots[laneId] || [];

    for (const nodeId of placed) {
      if (!nodeId) continue;
      const node = this.nodesById.get(nodeId);
      if (node?.status === TIMELINE_EVENT_STATES.MISSING_GAP) {
        return {
          code: 'MISSING_GAP',
          hintKey: node.guidingQuestionKey || 'gp.inv.feedback.insufficient_evidence',
          regionHintKey: 'gp.loc.fengdu_ruined_eaves',
        };
      }
    }

    const requiredCanonical = [...this.nodesById.values()].filter(
      (n) => n.laneId === laneId && n.isCanonicalInFinalTrack
    );
    for (const reqNode of requiredCanonical) {
      const proofsReady = reqNode.orderProofClueIds.every((cid) => clueSet.has(cid));
      if (!proofsReady) {
        return {
          code: 'INSUFFICIENT_EVIDENCE',
          hintKey: 'gp.inv.feedback.insufficient_evidence',
          regionHintKey: 'gp.loc.fengdu_ruined_eaves',
        };
      }
      if (!placed.includes(reqNode.nodeId)) {
        return {
          code: 'INCOMPLETE_TRACK',
          hintKey: 'gp.timeline.c0.hint_place_unlocked',
          regionHintKey: null,
        };
      }
    }

    for (const nodeId of placed) {
      if (!nodeId) continue;
      const node = this.nodesById.get(nodeId);
      if (!node || !node.isCanonicalInFinalTrack) {
        return {
          code: 'REFUTED_OR_INVALID_NODE',
          hintKey: 'gp.timeline.c0.hint_check_contradicted',
          regionHintKey: null,
        };
      }
    }

    return {
      code: 'ORDER_MISMATCH',
      hintKey: 'gp.timeline.c0.hint_check_cause_effect',
      regionHintKey: null,
    };
  }

  autoAssembleVerifiedTrack(discoveredClueIds = []) {
    if (!isTestHarnessActive()) {
      return null;
    }
    const clueSet = discoveredClueIds instanceof Set ? discoveredClueIds : new Set(discoveredClueIds);
    for (const lane of this.lanes) {
      const canonical = [...this.nodesById.values()]
        .filter((n) => n.laneId === lane.laneId && n.isCanonicalInFinalTrack)
        .filter((n) => n.orderProofClueIds.every((cid) => clueSet.has(cid)))
        .sort((a, b) => a.validOrderGroup - b.validOrderGroup);

      if (this.topology === TIMELINE_TOPOLOGIES.PARALLEL_RASHOMON && this.timeColumns.length > 0) {
        const row = new Array(this.timeColumns.length).fill(null);
        for (const node of canonical) {
          const colIdx = this.timeColumns.findIndex((c) => c.columnId === node.expectedTimeColumnId);
          if (colIdx !== -1) row[colIdx] = node.nodeId;
        }
        this.placedSlots[lane.laneId] = row;
      } else {
        this.placedSlots[lane.laneId] = canonical.map((n) => n.nodeId);
      }
    }
    this.isSequenceVerified = false;
    return this.placedSlots;
  }

  /**
   * Deterministic 3-step validator (Book 04 Section 4.3.D)
   */
  validateSequence(discoveredClueIds = []) {
    const clueSet = discoveredClueIds instanceof Set ? discoveredClueIds : new Set(discoveredClueIds);

    // Step 1: INSUFFICIENT_EVIDENCE check FIRST (even before checking order!)
    for (const lane of this.lanes) {
      const placed = this.placedSlots[lane.laneId] || [];
      for (const nodeId of placed) {
        if (!nodeId) continue;
        const node = this.nodesById.get(nodeId);
        if (!node) continue;
        if (node.status === TIMELINE_EVENT_STATES.MISSING_GAP) {
          this.isSequenceVerified = false;
          return {
            valid: false,
            code: 'INSUFFICIENT_EVIDENCE',
            subcode: 'MISSING_GAP_REMAINS',
            offendingNodeId: node.nodeId,
            guidingQuestionKey: node.guidingQuestionKey || null,
            messageKey: 'gp.inv.feedback.insufficient_evidence',
          };
        }
        const hasAllProofs = node.orderProofClueIds.every((cid) => clueSet.has(cid));
        if (!hasAllProofs) {
          this.isSequenceVerified = false;
          return {
            valid: false,
            code: 'INSUFFICIENT_EVIDENCE',
            subcode: 'MISSING_ORDER_PROOF_CLUES',
            offendingNodeId: node.nodeId,
            messageKey: 'gp.inv.feedback.insufficient_evidence',
          };
        }
      }

      // Ensure all canonical nodes for this lane have their proof clues & are placed
      const requiredCanonical = [...this.nodesById.values()].filter(
        (n) => n.laneId === lane.laneId && n.isCanonicalInFinalTrack
      );
      for (const reqNode of requiredCanonical) {
        const proofsReady = reqNode.orderProofClueIds.every((cid) => clueSet.has(cid));
        if (!proofsReady || !placed.includes(reqNode.nodeId)) {
          this.isSequenceVerified = false;
          return {
            valid: false,
            code: 'INSUFFICIENT_EVIDENCE',
            subcode: 'INCOMPLETE_CANONICAL_EVENTS',
            offendingNodeId: reqNode.nodeId,
            messageKey: 'gp.inv.feedback.insufficient_evidence',
          };
        }
      }
    }

    // Step 2: REFUTED_OR_INVALID_NODE check (lying REPORTED card or decoy HYPOTHESIS)
    for (const lane of this.lanes) {
      const placed = this.placedSlots[lane.laneId] || [];
      for (const nodeId of placed) {
        if (!nodeId) continue;
        const node = this.nodesById.get(nodeId);
        if (!node || !node.isCanonicalInFinalTrack) {
          this.isSequenceVerified = false;
          return {
            valid: false,
            code: 'CONTRADICTION_DETECTED',
            subcode: 'REFUTED_OR_INVALID_NODE',
            offendingNodeId: nodeId,
            refutedByClueIds: node?.refutedByClueIds || [],
            messageKey: 'gp.inv.feedback.contradiction_detected',
          };
        }
      }
    }

    // Step 3: TEMPORAL_CONTRADICTION check (monotonic validOrderGroup & Rashomon watch columns)
    for (const lane of this.lanes) {
      const placed = this.placedSlots[lane.laneId] || [];
      let prevGroup = -Infinity;
      let prevNodeId = null;

      for (let idx = 0; idx < placed.length; idx++) {
        const nodeId = placed[idx];
        if (nodeId === null) {
          // Null watch slots are explicitly valid in PARALLEL_RASHOMON for missing watch signals
          continue;
        }
        const node = this.nodesById.get(nodeId);
        if (Number.isInteger(node.lockedSlotIndex) && node.lockedSlotIndex !== idx) {
          this.isSequenceVerified = false;
          return {
            valid: false,
            code: 'CONTRADICTION_DETECTED',
            subcode: 'TEMPORAL_CONTRADICTION',
            conflictPair: [nodeId],
            messageKey: 'gp.inv.feedback.contradiction_detected',
          };
        }
        if (
          this.topology === TIMELINE_TOPOLOGIES.PARALLEL_RASHOMON &&
          node.expectedTimeColumnId &&
          this.timeColumns[idx] &&
          this.timeColumns[idx].columnId !== node.expectedTimeColumnId
        ) {
          this.isSequenceVerified = false;
          return {
            valid: false,
            code: 'CONTRADICTION_DETECTED',
            subcode: 'TEMPORAL_CONTRADICTION',
            conflictPair: [nodeId],
            expectedColumnId: node.expectedTimeColumnId,
            actualColumnId: this.timeColumns[idx].columnId,
            messageKey: 'gp.inv.feedback.contradiction_detected',
          };
        }
        if (node.validOrderGroup < prevGroup) {
          this.isSequenceVerified = false;
          return {
            valid: false,
            code: 'CONTRADICTION_DETECTED',
            subcode: 'TEMPORAL_CONTRADICTION',
            conflictPair: [prevNodeId, nodeId],
            messageKey: 'gp.inv.feedback.contradiction_detected',
          };
        }
        prevGroup = node.validOrderGroup;
        prevNodeId = nodeId;
      }
    }

    // For MULTI_LIFE_CYCLE, also verify incarnation ordering across life_1 -> life_2 -> life_3 if present
    if (this.topology === TIMELINE_TOPOLOGIES.MULTI_LIFE_CYCLE && this.roleMappings.length > 0) {
      const missingRole = this.roleMappings.some((m) => !m.incarnation1Role || !m.incarnation2Role);
      if (missingRole) {
        this.isSequenceVerified = false;
        return {
          valid: false,
          code: 'INSUFFICIENT_EVIDENCE',
          subcode: 'INCOMPLETE_INCARNATION_ROLE_MAP',
          messageKey: 'gp.inv.feedback.insufficient_evidence',
        };
      }
    }

    this.isSequenceVerified = true;
    return {
      valid: true,
      code: 'VERIFIED_SEQUENCE',
      messageKey: 'gp.inv.feedback.timeline_verified',
    };
  }

  exportSnapshot() {
    const slots = {};
    for (const [k, arr] of Object.entries(this.placedSlots)) {
      slots[k] = Array.isArray(arr) ? [...arr] : [];
    }
    return {
      placedSlots: slots,
      isSequenceVerified: Boolean(this.isSequenceVerified),
    };
  }

  hydrateSnapshot(snap = null) {
    if (!snap || typeof snap !== 'object') return false;
    if (snap.placedSlots && typeof snap.placedSlots === 'object') {
      for (const [laneId, arr] of Object.entries(snap.placedSlots)) {
        if (Array.isArray(arr)) {
          this.placedSlots[laneId] = arr.filter((nid) => nid === null || this.nodesById.has(nid));
        }
      }
    }
    this.isSequenceVerified = Boolean(snap.isSequenceVerified);
    return true;
  }
}
