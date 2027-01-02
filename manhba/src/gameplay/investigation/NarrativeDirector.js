/**
 * NarrativeDirector
 * Unified runtime orchestrator connecting:
 * - 3 Playable Vertical Slice Story Prototypes:
 *   1. Group A (`PROTO_A_DAILY_LIFE` - Thoi Hanh, Sam Minh Lien & Ninh Thien Hanh)
 *   2. Group B2 (`CASE_16_TABBY_BELL` - Meo Van & Ba Ho Ha)
 *   3. Group C (`CASE_C0_WILLOW_PIER` - Ho so C0 Lieu Nuong across 3 worlds)
 * - 12-Field Quests (`assets/data/quests/vertical_slice_quests.json`)
 * - 12-Section `SoulCaseFile`, `RelicInspectionRig`, `EvidenceBoard`, `TimelineReconstruction`,
 *   `DeductionEngine`, `MemoryReconstructor`, `PlayerAgency` (9 types), `InnerMonologue` (6 groups, 75s),
 *   `StoryContinuityLedger`, and `QuarantineGuard` (`quarantine_config.json`, `canonLocked === false`).
 */

import {
  createDefaultQuarantineState,
  enforceQuarantineState,
  loadQuarantineConfig,
} from './QuarantineGuard.js';
import { StoryContinuity } from './StoryContinuity.js';
import { SoulCaseFile } from './SoulCaseFile.js';
import { RelicInspectionRig } from './RelicInspectionRig.js';
import { EvidenceBoard } from './EvidenceBoard.js';
import { TimelineReconstruction } from './TimelineReconstruction.js';
import { DeductionEngine } from './DeductionEngine.js';
import { MemoryReconstructor } from './MemoryReconstructor.js';
import { PlayerAgency, AGENCY_ARCHETYPES_9 } from './PlayerAgency.js';
import { InnerMonologue } from './InnerMonologue.js';
import { UI_CONTEXT_IDS } from '../../ui/contexts/index.js';
import { createFreshV3, isTestHarnessActive } from '../../core/SaveStoreV3.js';
import { getCatalogItem } from '../../inn/FurnitureCatalog.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/investigation/NarrativeDirector',
  phase: 'VS-M6',
  responsibility: 'Orchestrate 3 story prototypes (A / B2 / C0), 12-field quests, investigation suite, and live UI routing',
});

export class NarrativeDirector {
  constructor({ kernel = null, i18n = null, saveStore = null } = {}) {
    this.kernel = kernel;
    this.i18n = i18n || kernel?.i18n || null;
    this.saveStore = saveStore || kernel?.saveStore || null;
    this.eventBus = kernel?.eventBus || null;

    this.quarantineState = createDefaultQuarantineState();
    this.storyContinuity = new StoryContinuity();

    this.quests = [];
    this.activeQuestId = 'quest_c0_willow_pier';

    this.storyASpec = null;
    this.storyB2Spec = null;
    this.storyC0Spec = null;

    // Group A runtime state (0% EvidenceBoard)
    this.groupAState = {
      thoiHanhVisits: 0,
      thoiHanhServedCount: 0,
      lastBrothMatched: false,
      ninhChamberAssigned: false,
      ninhChoiceId: null,
      samSocialBubbleFired: false,
    };

    // Pilot P0 Front Hall onboarding state
    this.p0PilotState = {
      mengPoConsultedInHall: false,
      lastMengPoTopic: null,
    };

    // Group B2 Case 16 runtime state (compact note only, 0% EvidenceBoard)
    this.case16Dossier = null;
    this.case16State = {
      catSniffedSleeve: false,
      mirrorConsentGranted: false,
      bellMirrored: false,
      bakerySillInspected: false,
      metBaHoHa: false,
      resolvedEndingId: null,
    };

    // Group C Case C0 full suite
    this.caseC0File = null;
    this.relicRig = null;
    this.evidenceBoard = null;
    this.timeline = null;
    this.deductionEngine = null;
    this.memoryReconstructor = null;
    this.playerAgency = null;
    this.innerMonologue = null;

    this._unsubs = [];
    this._initialized = false;
  }

  t(key, fallback = null, params = null) {
    return this.i18n?.t?.(key, fallback ?? key, params) || fallback || key;
  }

  async init({
    quarantineConfig = null,
    questsPayload = null,
    storyA = null,
    storyB2 = null,
    storyC0 = null,
  } = {}) {
    if (quarantineConfig) {
      this.quarantineState = enforceQuarantineState(quarantineConfig);
    } else {
      this.quarantineState = await loadQuarantineConfig();
    }

    const loadJsonSafe = async (url) => {
      if (typeof fetch !== 'function') return null;
      try {
        const r = await fetch(url, { cache: 'no-store' });
        return r.ok ? await r.json() : null;
      } catch {
        return null;
      }
    };

    const [qData, sA, sB2, sC0] = await Promise.all([
      questsPayload ? Promise.resolve(questsPayload) : loadJsonSafe('./assets/data/quests/vertical_slice_quests.json'),
      storyA ? Promise.resolve(storyA) : loadJsonSafe('./assets/data/stories/story_a_thoi_hanh.json'),
      storyB2 ? Promise.resolve(storyB2) : loadJsonSafe('./assets/data/stories/story_b2_case16_cat.json'),
      storyC0 ? Promise.resolve(storyC0) : loadJsonSafe('./assets/data/stories/story_c0_lieu_nuong.json'),
    ]);

    this.quests = Array.isArray(qData?.quests) ? qData.quests : [];
    this.storyASpec = sA || { storyId: 'PROTO_A_DAILY_LIFE', groupTier: 'A', useEvidenceBoard: false };
    this.storyB2Spec = sB2 || { storyId: 'CASE_16_TABBY_BELL', groupTier: 'B2', useEvidenceBoard: false };
    this.storyC0Spec = sC0 || { caseId: 'CASE_C0_WILLOW_PIER', groupTier: 'C', useEvidenceBoard: true };

    this.case16Dossier = new SoulCaseFile({
      caseId: 'CASE_16_TABBY_BELL',
      groupTier: 'B2',
      titleKey: 'nar.story.b2.title',
      compactDossierOnly: true,
      useEvidenceBoard: false,
      relics3D: [
        {
          relicId: 'relic_b2_cracked_bell',
          nameKey: 'nar.npc.tabby_cat.name',
          descKey: 'nar.quest.b2.context',
          foundRegionId: 'reg_11_inn',
          requiresConsent: true,
          defaultConsentGranted: false,
          hotspots: [],
        },
      ],
    });

    this.caseC0File = new SoulCaseFile(this.storyC0Spec);
    this.relicRig = new RelicInspectionRig({
      relicDefs: [
        ...(this.storyC0Spec.relics3D || []),
        {
          relicId: 'relic_b2_cracked_bell',
          nameKey: 'nar.npc.tabby_cat.name',
          requiresConsent: true,
          defaultConsentGranted: false,
          hotspots: [],
        },
      ],
      soulCaseFile: this.caseC0File,
      eventBus: this.eventBus,
    });
    this.evidenceBoard = new EvidenceBoard({
      boardSpec: this.storyC0Spec.evidenceBoard || {},
      soulCaseFile: this.caseC0File,
      eventBus: this.eventBus,
    });
    this.timeline = new TimelineReconstruction({
      caseId: this.caseC0File.caseId,
      timelineSpec: this.storyC0Spec.timeline || {},
    });
    this.deductionEngine = new DeductionEngine({
      clusterSpec: this.storyC0Spec.deductionCluster || {},
      soulCaseFile: this.caseC0File,
      eventBus: this.eventBus,
    });
    this.memoryReconstructor = new MemoryReconstructor({
      kernel: this.kernel,
      soulCaseFile: this.caseC0File,
      i18n: this.i18n,
      eventBus: this.eventBus,
    });
    this.playerAgency = new PlayerAgency({
      storyContinuity: this.storyContinuity,
      soulCaseFile: this.caseC0File,
      eventBus: this.eventBus,
    });
    this.innerMonologue = new InnerMonologue({
      quarantineState: this.quarantineState,
      storyContinuity: this.storyContinuity,
      eventBus: this.eventBus,
    });

    // Seed initial physical relic locations in StoryContinuityLedger
    this.storyContinuity.setItemCustody('relic_c0_hairpin', 'world_prop', 'reg_06_wangchuan:old_pier_crevice');
    this.storyContinuity.setItemCustody('relic_c0_lantern', 'world_prop', 'reg_06_wangchuan:willow_reeds');
    this.storyContinuity.setItemCustody('relic_c0_wet_letter', 'world_prop', 'reg_04_fengdu:ruined_eaves');
    this.storyContinuity.setItemCustody('relic_b2_cracked_bell', 'npc_tabby_cat', 'reg_11_inn:front_hall');

    this._bindWorldEvents();
    this.hydrateFromSaveStore('auto');
    this._initialized = true;
    return this;
  }

  _bindWorldEvents() {
    if (!this.eventBus || typeof this.eventBus.on !== 'function') return;
    for (const u of this._unsubs) u?.();
    this._unsubs.length = 0;

    // React when dishes are served in Tam Sinh Quan (Group A Thoi Hanh & Group C Lieu Nuong)
    this._unsubs.push(
      this.eventBus.on('inn:dish-served', (payload) => {
        if (!payload) return;
        if (payload.tableId === 'table_west_window_02') {
          this.groupAState.thoiHanhServedCount += 1;
          this.groupAState.lastBrothMatched = Boolean(payload.matched);
          this.groupAState.samSocialBubbleFired = true;
          this.storyContinuity.learnFact('fact_a_served_thoi_hanh_ginger', {
            witnessNpcIds: ['t3_ThoiHanh', 'npc_sam_minh_lien'],
          });
        } else if (payload.tableId === 'table_west_window_01') {
          this.storyContinuity.learnFact('fact_c0_served_lotus_broth', {
            witnessNpcIds: ['t3_LieuNuong'],
          });
        }
        this.syncCookingTargetOrder();
        this._emitObjectiveUpdate();
      })
    );

    // Track inn stage upgrades & rest completions
    this._unsubs.push(
      this.eventBus.on('inn:stage-changed', (payload) => {
        if ((payload?.compoundStage || 1) >= 2) {
          this.storyContinuity.learnFact('fact_inn_upgraded_stage2');
        }
      })
    );
    this._unsubs.push(
      this.eventBus.on('inn:rest-completed', () => {
        this._emitObjectiveUpdate();
      })
    );

    // Persist Case C0 investigation state immediately on board/hotspot/cluster progress
    for (const evName of [
      'investigation:hotspot-discovered',
      'investigation:thread-linked',
      'investigation:thread-unlinked',
      'investigation:cluster-sealed',
    ]) {
      this._unsubs.push(
        this.eventBus.on(evName, () => {
          this.persistToSaveStore('auto');
          this._emitObjectiveUpdate();
        })
      );
    }

    // Route all story world interactions across reg_11_inn, reg_06_wangchuan, reg_04_fengdu
    this._unsubs.push(
      this.eventBus.on('interaction:trigger', (payload) => {
        if (!payload?.actionId) return;
        this.handleStoryAction(payload.actionId, payload.targetId);
      })
    );
  }

  syncCookingTargetOrder(preferredTableId = null) {
    const sim = this.kernel?.sharedInnSimulation || this.kernel?.activeRegion?.innSimulation;
    const cook = this.kernel?.activeRegion?.cookingController;
    if (!sim || !cook || typeof cook.setTargetOrder !== 'function') return null;

    const tables = Array.isArray(sim.tables) ? sim.tables : [];
    let targetTable = null;
    if (preferredTableId) {
      const pref = tables.find((t) => t.tableId === preferredTableId && t.orderSpec && !t.servedDish);
      if (pref) targetTable = pref;
    }
    if (!targetTable) {
      targetTable = tables.find((t) => t.orderSpec && !t.servedDish) || null;
    }
    if (!targetTable || !targetTable.orderSpec) return null;

    const guestNameKey =
      targetTable.occupantNpcId === 't3_ThoiHanh'
        ? 'nar.npc.thoi_hanh.name'
        : (targetTable.occupantNpcId === 't3_LieuNuong' ? 'nar.npc.lieu_nuong.name' : null);

    cook.setTargetOrder({
      dishId: targetTable.orderSpec.dishId,
      guestName: guestNameKey ? this.t(guestNameKey) : undefined,
      guestNameKey,
      targetCoord: targetTable.orderSpec.targetCoord,
    });
    return targetTable;
  }

  onRegionEntered(regionId) {
    if (!this.innerMonologue) return;
    if (regionId === 'reg_11_inn') {
      this.innerMonologue.trigger('mono_loc_inn_arrival');
    } else if (regionId === 'reg_06_wangchuan') {
      this.innerMonologue.trigger('mono_loc_wangchuan_pier');
    } else if (regionId === 'reg_04_fengdu') {
      this.innerMonologue.trigger('mono_loc_fengdu_market');
    }
  }

  update(dt = 0.016) {
    this.innerMonologue?.update(dt);
    this.relicRig?.update(dt);
  }

  openDialogue(payload) {
    const router = this.kernel?.uiRouter;
    if (!router) return payload;
    const topId = router.getCurrentContext?.()?.id || null;
    if (topId === UI_CONTEXT_IDS.CHARACTER_DIALOGUE) {
      router.replace(UI_CONTEXT_IDS.CHARACTER_DIALOGUE, payload).catch(() => {});
    } else if (!topId || topId === UI_CONTEXT_IDS.EXPLORATION_HUD) {
      router.push(UI_CONTEXT_IDS.CHARACTER_DIALOGUE, payload).catch(() => {});
    } else {
      router.replace(UI_CONTEXT_IDS.CHARACTER_DIALOGUE, payload).catch(() => {});
    }
    return payload;
  }

  _emitObjectiveUpdate() {
    this.eventBus?.emit?.('narrative:objective-updated', {
      objectiveKey: this.getHudDynamicObjectiveKey(),
      activeQuestId: this.activeQuestId,
    });
  }

  getPostChoiceFeedbackKey(agencyType) {
    if (!agencyType) return null;
    return `sys.agency.feedback.${agencyType}`;
  }

  _hasAnyTableServed(sim) {
    const tables = sim?.tables;
    if (!Array.isArray(tables)) return false;
    for (let i = 0; i < tables.length; i++) {
      if (tables[i]?.servedDish) return true;
    }
    return false;
  }

  _hasPendingSettlement(sim) {
    const settlements = sim?.pendingSettlements;
    if (!Array.isArray(settlements)) return false;
    for (let i = 0; i < settlements.length; i++) {
      if (!settlements[i]?.settled) return true;
    }
    return false;
  }

  _hasDiscoveredRelic(relicId) {
    const cf = this.caseC0File;
    if (!cf) return false;
    if (typeof cf.hasRelic === 'function') return cf.hasRelic(relicId);
    return Boolean(cf.discoveredRelics?.has?.(relicId));
  }

  _getDiscoveredRelicCount() {
    const cf = this.caseC0File;
    if (!cf) return 0;
    if (typeof cf.getDiscoveredRelicCount === 'function') return cf.getDiscoveredRelicCount();
    return cf.discoveredRelics?.size || 0;
  }

  /**
   * Concise <= 2-line Tier-2 gp.* dynamic HUD objective driven by live gameplay progress.
   * Strictly 1 unambiguous primary objective per beat across all 4 locales.
   * Detailed multi-paragraph case notes remain inside 08_questJournal ([J]).
   */
  getHudDynamicObjectiveKey() {
    const activeReg = this.kernel?.activeRegion?.regionId || 'reg_11_inn';

    if (activeReg === 'reg_06_wangchuan') {
      const hasPin = this._hasDiscoveredRelic('relic_c0_hairpin');
      const hasLantern = this._hasDiscoveredRelic('relic_c0_lantern');
      if (!hasPin || !hasLantern) {
        return 'gp.hud.p0.obj_c0_wangchuan_relics';
      }
      return 'gp.hud.p0.obj_c0_fengdu_letter';
    }

    if (activeReg === 'reg_04_fengdu') {
      if (this.activeQuestId === 'quest_b2_case16_tabby_bell' && !this.case16State.resolvedEndingId) {
        return 'gp.hud.p0.obj_b2_fengdu_bakery';
      }
      const hasLetter = this._hasDiscoveredRelic('relic_c0_wet_letter');
      if (!hasLetter) {
        return 'gp.hud.p0.obj_c0_fengdu_letter';
      }
      if (!this.deductionEngine?.isSealed) {
        return 'gp.hud.p0.obj_c0_seal_deduction';
      }
      return 'gp.hud.p0.obj_c0_confront_lieu';
    }

    // Inside Tam Sinh Quan (reg_11_inn / reg_11b_herbgarden)
    if (this.deductionEngine?.isSealed && this.caseC0File?.investigationStage !== 'RESOLVED') {
      return 'gp.hud.p0.obj_c0_confront_lieu';
    }
    if (this.activeQuestId === 'quest_b2_case16_tabby_bell' && !this.case16State.resolvedEndingId) {
      if (!this.case16State.bellMirrored) {
        return 'gp.hud.p0.obj_b2_mirror_bell';
      }
      return 'gp.hud.p0.obj_b2_fengdu_bakery';
    }
    if (!this.p0PilotState.mengPoConsultedInHall && !this.groupAState.ninhChoiceId) {
      return 'gp.hud.p0.obj_front_hall_welcome';
    }
    if (!this.groupAState.ninhChoiceId) {
      return 'gp.hud.p0.obj_settle_ninh_scholar';
    }

    const sim = this.kernel?.sharedInnSimulation || this.kernel?.activeRegion?.innSimulation;
    const anyTableServed = this._hasAnyTableServed(sim);
    if (
      !anyTableServed &&
      this.groupAState.thoiHanhServedCount === 0 &&
      !this.case16State.catSniffedSleeve &&
      !(this.caseC0File?.clues?.length > 0)
    ) {
      return 'gp.hud.p0.obj_cook_or_garden_guest';
    }

    const hasAnyC0Relic =
      this._hasDiscoveredRelic('relic_c0_hairpin') ||
      this._hasDiscoveredRelic('relic_c0_lantern') ||
      this._hasDiscoveredRelic('relic_c0_wet_letter');

    if (!this.case16State.catSniffedSleeve && !hasAnyC0Relic) {
      return 'gp.hud.p0.obj_check_tabby_or_lieu';
    }
    if (!this.caseC0File?.hasClue?.('clue_c0_claim_abandoned')) {
      return 'gp.hud.p0.obj_talk_lieu_nuong';
    }

    const hasPendingSettlement = this._hasPendingSettlement(sim);
    if ((sim?.currentDay || 1) <= 1 && hasPendingSettlement && this._getDiscoveredRelicCount() === 0) {
      return 'gp.hud.p0.obj_rest_tinh_that';
    }

    const hasAllRelics =
      this._hasDiscoveredRelic('relic_c0_hairpin') &&
      this._hasDiscoveredRelic('relic_c0_lantern') &&
      this._hasDiscoveredRelic('relic_c0_wet_letter');
    if (hasAllRelics && !this.deductionEngine?.isSealed) {
      return 'gp.hud.p0.obj_c0_seal_deduction';
    }
    return 'gp.hud.p0.obj_c0_wangchuan_relics';
  }

  interactMengPoFrontHall() {
    return this.openDialogue({
      speakerKey: 'npc_mengpo',
      speaker: this.t('npc_mengpo'),
      roleKey: 'nar.npc.mengpo.role',
      role: this.t('nar.npc.mengpo.role'),
      textKey: 'nar.voice.mengpo.tea_welcome',
      text: this.t('nar.voice.mengpo.tea_welcome'),
      choices: [
        {
          id: 'mp_ask_shift_guidance',
          agencyType: AGENCY_ARCHETYPES_9.ASK_REASON,
          labelKey: 'gp.p0.mengpo.choice_shift_guidance',
          label: this.t('gp.p0.mengpo.choice_shift_guidance'),
          onSelect: (_ch, r) => {
            this.p0PilotState.mengPoConsultedInHall = true;
            this.p0PilotState.lastMengPoTopic = 'shift_guidance';
            this.persistToSaveStore('auto');
            this._emitObjectiveUpdate();
            this.openDialogue({
              speakerKey: 'npc_mengpo',
              speaker: this.t('npc_mengpo'),
              roleKey: 'nar.npc.mengpo.role',
              role: this.t('nar.npc.mengpo.role'),
              postChoiceFeedbackKey: this.getPostChoiceFeedbackKey(AGENCY_ARCHETYPES_9.ASK_REASON),
              textKey: 'nar.p0.mengpo.reply_shift_guidance',
              text: this.t('nar.p0.mengpo.reply_shift_guidance'),
              choices: [{ id: 'close', labelKey: 'sys.ui.close', label: this.t('sys.ui.close'), closes: true, onSelect: () => r?.pop?.() }],
            });
          },
        },
        {
          id: 'mp_ask_cat_mirror_consent',
          agencyType: AGENCY_ARCHETYPES_9.ACCEPT,
          labelKey: 'gp.p0.mengpo.choice_ask_cat_mirror',
          label: this.t('gp.p0.mengpo.choice_ask_cat_mirror'),
          onSelect: (_ch, r) => {
            this.p0PilotState.mengPoConsultedInHall = true;
            this.p0PilotState.lastMengPoTopic = 'cat_mirror_consent';
            this.case16State.mirrorConsentGranted = true;
            this.case16Dossier?.discoverRelic?.('relic_b2_cracked_bell');
            this.case16Dossier?.grantRelicConsent?.('relic_b2_cracked_bell');
            this.persistToSaveStore('auto');
            this._emitObjectiveUpdate();
            this.openDialogue({
              speakerKey: 'npc_mengpo',
              speaker: this.t('npc_mengpo'),
              roleKey: 'nar.npc.mengpo.role',
              role: this.t('nar.npc.mengpo.role'),
              postChoiceFeedbackKey: this.getPostChoiceFeedbackKey(AGENCY_ARCHETYPES_9.ACCEPT),
              textKey: 'nar.story.b2.mengpo_consent',
              text: this.t('nar.story.b2.mengpo_consent'),
              choices: [{ id: 'close', labelKey: 'sys.ui.close', label: this.t('sys.ui.close'), closes: true, onSelect: () => r?.pop?.() }],
            });
          },
        },
        {
          id: 'mp_share_quiet_tea',
          agencyType: AGENCY_ARCHETYPES_9.PARTIAL_ACCEPT,
          labelKey: 'gp.p0.mengpo.choice_quiet_tea',
          label: this.t('gp.p0.mengpo.choice_quiet_tea'),
          onSelect: (_ch, r) => {
            this.p0PilotState.mengPoConsultedInHall = true;
            this.p0PilotState.lastMengPoTopic = 'quiet_tea';
            this.persistToSaveStore('auto');
            this._emitObjectiveUpdate();
            this.openDialogue({
              speakerKey: 'npc_mengpo',
              speaker: this.t('npc_mengpo'),
              roleKey: 'nar.npc.mengpo.role',
              role: this.t('nar.npc.mengpo.role'),
              postChoiceFeedbackKey: this.getPostChoiceFeedbackKey(AGENCY_ARCHETYPES_9.PARTIAL_ACCEPT),
              textKey: 'nar.p0.mengpo.reply_quiet_tea',
              text: this.t('nar.p0.mengpo.reply_quiet_tea'),
              choices: [{ id: 'close', labelKey: 'sys.ui.close', label: this.t('sys.ui.close'), closes: true, onSelect: () => r?.pop?.() }],
            });
          },
        },
      ],
    });
  }

  // ==========================================================================
  // GROUP A: THOI HANH & NINH THIEN HANH (0% EvidenceBoard)
  // ==========================================================================
  interactThoiHanh() {
    this.activeQuestId = 'quest_a_daily_hospitality';
    const visits = this.storyContinuity.recordNpcInteractionVisit('t3_ThoiHanh');
    this.groupAState.thoiHanhVisits = visits;
    const textKey = visits > 1 || this.groupAState.thoiHanhServedCount > 0
      ? 'nar.story.a.thoi_hanh.visit2'
      : 'nar.story.a.thoi_hanh.visit1';
    this.syncCookingTargetOrder('table_west_window_02');
    this._emitObjectiveUpdate();

    return this.openDialogue({
      speakerKey: 'nar.npc.thoi_hanh.name',
      speaker: this.t('nar.npc.thoi_hanh.name'),
      roleKey: 'nar.npc.thoi_hanh.role',
      role: this.t('nar.npc.thoi_hanh.role'),
      voiceArchetype: 'boatman_warm',
      textKey,
      text: this.t(textKey),
      ambientBubbleKey: 'nar.story.a.thoi_hanh.bubble_mist',
      ambientBubble: this.t('nar.story.a.thoi_hanh.bubble_mist'),
      choices: [
        {
          id: 'thoi_hanh_accept_broth',
          agencyType: AGENCY_ARCHETYPES_9.ACCEPT,
          labelKey: 'sys.agency.ACCEPT',
          label: this.t('sys.agency.ACCEPT'),
          closes: true,
          onSelect: (_ch, r) => {
            this.playerAgency.applyAgencyChoice({
              requestId: 'req_a_thoi_hanh_broth',
              npcId: 't3_ThoiHanh',
              agencyType: AGENCY_ARCHETYPES_9.ACCEPT,
            });
            this.syncCookingTargetOrder('table_west_window_02');
            this.persistToSaveStore('auto');
            this._emitObjectiveUpdate();
            r?.pop?.();
          },
        },
      ],
    });
  }

  _hasWritingDeskInGuestRoom(fallbackFlag = false) {
    const reno = this.kernel?.activeRegion?.renovationController;
    if (reno && typeof reno.getPlacedItems === 'function') {
      const placed = reno.getPlacedItems('inn_guest_room') || [];
      return placed.some((item) => {
        const cat = item?.catalogItem || getCatalogItem(item?.catalogId);
        return Array.isArray(cat?.pairTags) && cat.pairTags.includes('writing_desk');
      });
    }
    return Boolean(fallbackFlag);
  }

  interactNinhThienHanh(opts = {}) {
    this.activeQuestId = 'quest_a_daily_hospitality';

    // Guard against repeat-grant once Ninh already has an assigned chamber
    if (this.groupAState.ninhChamberAssigned) {
      return this.openDialogue({
        speakerKey: 'nar.npc.ninh_thien_hanh.name',
        speaker: this.t('nar.npc.ninh_thien_hanh.name'),
        roleKey: 'nar.npc.ninh_thien_hanh.role',
        role: this.t('nar.npc.ninh_thien_hanh.role'),
        textKey: 'nar.story.a.ninh.already_settled',
        text: this.t('nar.story.a.ninh.already_settled'),
        choices: [{ id: 'close', labelKey: 'sys.ui.close', label: this.t('sys.ui.close'), closes: true }],
      });
    }

    const greetingBranch = this.storyContinuity.getGreetingBranch('npc_ninh_thien_hanh');
    const lineKey = greetingBranch === 'greeting_after_refusal'
      ? 'nar.story.a.ninh.greeting_after_refusal'
      : 'nar.story.a.ninh.request_chamber';

    const guestDef = this.storyASpec?.guests?.find((g) => g.npcId === 'npc_ninh_thien_hanh');
    const rawChoices = guestDef?.agencyChoices || [];
    const hasWritingDeskInChamber = this._hasWritingDeskInGuestRoom(opts?.hasWritingDeskInChamber ?? false);

    const choices = rawChoices.map((c) => ({
      id: c.choiceId,
      agencyType: c.agencyType,
      labelKey: c.labelKey,
      label: this.t(c.labelKey),
      onSelect: (_ch, r) => {
        if (this.groupAState.ninhChamberAssigned) {
          r?.pop?.();
          return;
        }
        this.playerAgency.applyAgencyChoice({
          requestId: 'req_a_scholar_chamber',
          npcId: 'npc_ninh_thien_hanh',
          agencyType: c.agencyType,
          choiceId: c.choiceId,
          trustDelta: c.trustDelta,
        });
        this.groupAState.ninhChoiceId = c.choiceId;
        const assigned = c.agencyType === 'ACCEPT' || c.agencyType === 'COUNTER_OFFER';
        this.groupAState.ninhChamberAssigned = assigned;

        const sim = this.kernel?.sharedInnSimulation || this.kernel?.activeRegion?.innSimulation;
        const upfrontCoin = assigned ? Math.max(0, Number(c.coinReward || 0)) : 0;
        const pendingTipCoin = assigned && hasWritingDeskInChamber ? Math.max(0, Number(c.deskTipCoin || 0)) : 0;

        if (sim) {
          if (upfrontCoin > 0) {
            if (typeof sim.creditCoin === 'function') {
              sim.creditCoin(upfrontCoin, 'ninh_room_rent');
            } else if (sim.economy) {
              sim.economy.underworldCoin += upfrontCoin;
              sim._emit?.('inn:economy-changed', {
                economy: { ...sim.economy },
                materials: { ...(sim.materials || {}) },
                deltaCoin: upfrontCoin,
                reason: 'ninh_room_rent',
              });
            }
          }
          if (pendingTipCoin > 0 && typeof sim.queuePendingSettlement === 'function') {
            sim.queuePendingSettlement({
              id: 'ninh_writing_desk_tip',
              source: 'npc_ninh_thien_hanh',
              coin: pendingTipCoin,
              reason: 'ninh_tea_tip',
              dayDue: (sim.currentDay || 1) + 1,
            });
          }
          if (typeof sim.reputationScore === 'number') {
            sim.reputationScore += Math.max(0, c.satisfactionDelta || 0);
          }
          sim.saveToStore?.('auto');
        }
        this.persistToSaveStore('auto');
        this._emitObjectiveUpdate();

        const fbKey = this.getPostChoiceFeedbackKey(c.agencyType);
        const baseFb = fbKey ? this.t(fbKey) : '';
        let coinDeltaNote = '';
        if (upfrontCoin > 0 && pendingTipCoin > 0) {
          const tipNote = this.t('sys.economy.deferred_morning_tip', '+{coin} sáng mai kết sổ', { coin: pendingTipCoin });
          coinDeltaNote = ` · +${upfrontCoin} (${tipNote})`;
        } else if (upfrontCoin > 0) {
          coinDeltaNote = ` · +${upfrontCoin}`;
        }

        const respKey =
          c.choiceId === 'a_ninh_accept_quiet_chamber' && !hasWritingDeskInChamber
            ? 'nar.story.a.ninh.reply_accept_no_desk'
            : c.responseKey;

        this.openDialogue({
          speakerKey: 'nar.npc.ninh_thien_hanh.name',
          speaker: this.t('nar.npc.ninh_thien_hanh.name'),
          roleKey: 'nar.npc.ninh_thien_hanh.role',
          role: this.t('nar.npc.ninh_thien_hanh.role'),
          postChoiceFeedback: `${baseFb}${coinDeltaNote}`,
          textKey: respKey,
          text: this.t(respKey),
          choices: [{ id: 'close', labelKey: 'sys.ui.close', label: this.t('sys.ui.close'), closes: true, onSelect: () => r?.pop?.() }],
        });
      },
    }));

    return this.openDialogue({
      speakerKey: 'nar.npc.ninh_thien_hanh.name',
      speaker: this.t('nar.npc.ninh_thien_hanh.name'),
      roleKey: 'nar.npc.ninh_thien_hanh.role',
      role: this.t('nar.npc.ninh_thien_hanh.role'),
      textKey: lineKey,
      text: this.t(lineKey),
      choices,
    });
  }

  // ==========================================================================
  // GROUP B2: CASE 16 MEO VAN & BA HO HA (Environmental, 0% EvidenceBoard)
  // ==========================================================================
  kneelForTabbyCat() {
    this.activeQuestId = 'quest_b2_case16_tabby_bell';
    this.case16State.catSniffedSleeve = true;
    this.case16Dossier?.discoverRelic?.('relic_b2_cracked_bell');
    this.storyContinuity.learnFact('fact_b2_cat_smells_flour');
    this.persistToSaveStore('auto');
    this._emitObjectiveUpdate();
    return {
      catSniffedSleeve: true,
      consentGranted: this.case16State.mirrorConsentGranted,
    };
  }

  tryMirrorTabbyBell({ requestPermissionFirst = false } = {}) {
    this.activeQuestId = 'quest_b2_case16_tabby_bell';
    let mutatedCase16 = false;
    if (requestPermissionFirst && isTestHarnessActive()) {
      this.case16State.mirrorConsentGranted = true;
      this.case16Dossier?.discoverRelic?.('relic_b2_cracked_bell');
      this.case16Dossier?.grantRelicConsent?.('relic_b2_cracked_bell');
      mutatedCase16 = true;
    }
    const mountRes = this.relicRig.mountRelic('relic_b2_cracked_bell', {
      consentOverride: this.case16State.mirrorConsentGranted,
      discoveredOverride: true,
    });
    if (!mountRes.mounted) {
      if (mutatedCase16) this.persistToSaveStore('auto');
      return mountRes; // Returns { mounted: false, status: 'CONSENT_REQUIRED' }
    }
    this.case16Dossier?.discoverRelic?.('relic_b2_cracked_bell');
    this.case16State.bellMirrored = true;
    this.storyContinuity.learnFact('fact_b2_twin_bells_bound');
    const frag = this.memoryReconstructor.triggerLevel1Parallax({
      fragmentId: 'mem_b2_twin_bells_red_cord',
      captionKey: 'nar.story.b2.mem1_caption',
      theme: 'flour_twin_bells',
    });
    this.persistToSaveStore('auto');
    this._emitObjectiveUpdate();
    return {
      mounted: true,
      status: 'FRAGMENT_UNLOCKED',
      memoryFragment: frag,
    };
  }

  inspectBakeryLowSill() {
    this.activeQuestId = 'quest_b2_case16_tabby_bell';
    this.case16State.bakerySillInspected = true;
    this.storyContinuity.learnFact('fact_b2_high_door_bolted');
    this.storyContinuity.learnFact('fact_b2_low_sill_pawprints');
    this.innerMonologue?.trigger('mono_env_bakery_sill_b2');
    this.persistToSaveStore('auto');
    return {
      highDoorBolted: true,
      lowSillPawprintsFound: true,
    };
  }

  interactBaHoHa() {
    this.activeQuestId = 'quest_b2_case16_tabby_bell';
    this.case16State.metBaHoHa = true;
    this.storyContinuity.learnFact('fact_b2_filed_bell_rim', { witnessNpcIds: ['npc_ba_ho_ha'] });

    const dec = this.storyB2Spec?.agencyDecision;
    const choices = (dec?.choices || []).map((c) => ({
      id: c.choiceId,
      agencyType: c.agencyType,
      label: this.t(c.labelKey),
      onSelect: (_ch, r) => {
        this.playerAgency.applyAgencyChoice({
          requestId: 'req_b2_cat_last_night',
          npcId: 'npc_ba_ho_ha',
          agencyType: c.agencyType,
          choiceId: c.choiceId,
          trustDelta: c.trustDelta,
          worldMutation: c.worldMutation,
        });
        this.case16State.resolvedEndingId = c.endingId;
        this.persistToSaveStore('auto');
        this.openDialogue({
          speaker: this.t('nar.npc.ba_ho_ha.name'),
          role: this.t('nar.npc.ba_ho_ha.role'),
          text: this.t(c.responseKey),
          choices: [{ id: 'close', label: this.t('sys.ui.close'), closes: true, onSelect: () => r?.pop?.() }],
        });
      },
    }));

    return this.openDialogue({
      speaker: this.t('nar.npc.ba_ho_ha.name'),
      role: this.t('nar.npc.ba_ho_ha.role'),
      text: `${this.t('nar.story.b2.ho_ha.recognize_bell')} ${this.t('nar.story.b2.ho_ha.ask_last_night')}`,
      choices,
    });
  }

  // ==========================================================================
  // GROUP C: CASE C0 LIEU NUONG (Cross-3-Map Full Investigation Suite)
  // ==========================================================================
  interactLieuNuong() {
    this.activeQuestId = 'quest_c0_willow_pier';
    const stage = this.caseC0File.investigationStage;
    const greetingBranch = this.storyContinuity.getGreetingBranch('t3_LieuNuong');
    this.syncCookingTargetOrder('table_west_window_01');

    // Stage 6: Confrontation & Final Resolution after sealing 3-Proposition Cluster
    if (this.deductionEngine.isSealed && stage !== 'RESOLVED') {
      this.innerMonologue?.trigger('mono_decision_c0_truth');
      const laoTranConfessed = this.caseC0File.hasClue('clue_c0_lao_tran_confession');

      const stage6Choices = [
        {
          id: 'c0_resolve_full_truth',
          agencyType: AGENCY_ARCHETYPES_9.ACCEPT,
          label: this.t('gp.story.c0.resolve.full_truth_oblivion'),
          onSelect: () => this.completeCaseC0Resolution('FULL_TRUTH_OBLIVION'),
        },
      ];
      if (laoTranConfessed === true) {
        stage6Choices.push({
          id: 'c0_resolve_bring_lao_tran',
          agencyType: AGENCY_ARCHETYPES_9.COUNTER_OFFER,
          label: this.t('gp.story.c0.resolve.bring_lao_tran_apology'),
          onSelect: () => this.completeCaseC0Resolution('BRING_LAO_TRAN_APOLOGY', { laoTranBroughtToApologize: laoTranConfessed }),
        });
      }
      stage6Choices.push(
        {
          id: 'c0_resolve_half_truth',
          agencyType: AGENCY_ARCHETYPES_9.PARTIAL_ACCEPT,
          label: this.t('gp.story.c0.resolve.half_truth_mercy'),
          onSelect: () => this.completeCaseC0Resolution('HALF_TRUTH_MERCY'),
        },
        {
          id: 'c0_resolve_cold_report',
          agencyType: AGENCY_ARCHETYPES_9.REFUSE,
          label: this.t('gp.story.c0.resolve.cold_formal_report'),
          onSelect: () => this.completeCaseC0Resolution('COLD_FORMAL_REPORT'),
        }
      );

      return this.openDialogue({
        speaker: this.t('nar.npc.lieu_nuong.name'),
        role: this.t('nar.npc.lieu_nuong.role'),
        reliabilityBadge: this.t('sys.reliability.VERIFIED'),
        decisionReflection: this.t('nar.mono.c0.decision_reflection'),
        text: this.t('nar.story.c0.wish.hidden_revealed'),
        choices: stage6Choices,
      });
    }

    // Post-refusal RECONSIDER recovery branch
    if (greetingBranch === 'greeting_after_refusal') {
      return this.openDialogue({
        speaker: this.t('nar.npc.lieu_nuong.name'),
        role: this.t('nar.npc.lieu_nuong.role'),
        reliabilityBadge: this.t('sys.reliability.SUBJECTIVE'),
        text: this.t('nar.story.c0.lieu.greeting_after_refusal'),
        choices: [
          {
            id: 'c0_reconsider_help',
            agencyType: AGENCY_ARCHETYPES_9.RECONSIDER,
            label: this.t('gp.story.c0.choice.reconsider_after_tassel'),
            onSelect: (_ch, r) => {
              this.playerAgency.applyAgencyChoice({
                requestId: 'req_c0_escort_pier',
                npcId: 't3_LieuNuong',
                agencyType: AGENCY_ARCHETYPES_9.RECONSIDER,
                choiceId: 'c0_reconsider_help',
                unlocksClueId: 'clue_c0_claim_abandoned',
                unlocksFact: 'fact_c0_promised_investigate_pier',
              });
              this.persistToSaveStore('auto');
              this._emitObjectiveUpdate();
              r?.pop?.();
            },
          },
        ],
      });
    }

    // Stage 1: Initial Intake Request at West Window Table
    return this.openDialogue({
      speaker: this.t('nar.npc.lieu_nuong.name'),
      role: this.t('nar.npc.lieu_nuong.role'),
      reliabilityBadge: this.t('sys.reliability.SUBJECTIVE'),
      text: this.t('nar.story.c0.lieu.initial_request'),
      choices: [
        {
          id: 'c0_ask_reason',
          agencyType: AGENCY_ARCHETYPES_9.ASK_REASON,
          label: this.t('gp.story.c0.choice.ask_reason_pier'),
          onSelect: () => {
            this.playerAgency.applyAgencyChoice({
              requestId: 'req_c0_escort_pier',
              npcId: 't3_LieuNuong',
              agencyType: AGENCY_ARCHETYPES_9.ASK_REASON,
              choiceId: 'c0_ask_reason',
              unlocksClueId: 'clue_c0_claim_abandoned',
            });
            this.persistToSaveStore('auto');
            this._emitObjectiveUpdate();
            this.openDialogue({
              speaker: this.t('nar.npc.lieu_nuong.name'),
              role: this.t('nar.npc.lieu_nuong.role'),
              reliabilityBadge: this.t('sys.reliability.SUBJECTIVE'),
              text: this.t('nar.story.c0.testimony.lieu_abandoned'),
              choices: [
                {
                  id: 'c0_counter_scout',
                  agencyType: AGENCY_ARCHETYPES_9.COUNTER_OFFER,
                  label: this.t('gp.story.c0.choice.counter_scout_first'),
                  closes: true,
                  onSelect: (_c2, r2) => {
                    this.playerAgency.applyAgencyChoice({
                      requestId: 'req_c0_escort_pier',
                      npcId: 't3_LieuNuong',
                      agencyType: AGENCY_ARCHETYPES_9.COUNTER_OFFER,
                      choiceId: 'c0_counter_scout',
                      unlocksClueId: 'clue_c0_claim_abandoned',
                    });
                    this.persistToSaveStore('auto');
                    this._emitObjectiveUpdate();
                    r2?.pop?.();
                  },
                },
              ],
            });
          },
        },
        {
          id: 'c0_counter_scout',
          agencyType: AGENCY_ARCHETYPES_9.COUNTER_OFFER,
          label: this.t('gp.story.c0.choice.counter_scout_first'),
          onSelect: (_ch, r) => {
            this.playerAgency.applyAgencyChoice({
              requestId: 'req_c0_escort_pier',
              npcId: 't3_LieuNuong',
              agencyType: AGENCY_ARCHETYPES_9.COUNTER_OFFER,
              choiceId: 'c0_counter_scout',
              unlocksClueId: 'clue_c0_claim_abandoned',
            });
            this.persistToSaveStore('auto');
            this._emitObjectiveUpdate();
            this.openDialogue({
              speaker: this.t('nar.npc.lieu_nuong.name'),
              role: this.t('nar.npc.lieu_nuong.role'),
              text: this.t('nar.story.c0.lieu.reply_counter'),
              choices: [{ id: 'close', label: this.t('sys.ui.close'), closes: true, onSelect: () => r?.pop?.() }],
            });
          },
        },
        {
          id: 'c0_accept_escort',
          agencyType: AGENCY_ARCHETYPES_9.ACCEPT,
          label: this.t('gp.story.c0.choice.accept_pier_now'),
          onSelect: (_ch, r) => {
            this.playerAgency.applyAgencyChoice({
              requestId: 'req_c0_escort_pier',
              npcId: 't3_LieuNuong',
              agencyType: AGENCY_ARCHETYPES_9.ACCEPT,
              choiceId: 'c0_accept_escort',
              unlocksClueId: 'clue_c0_claim_abandoned',
            });
            this.persistToSaveStore('auto');
            this._emitObjectiveUpdate();
            this.openDialogue({
              speaker: this.t('nar.npc.lieu_nuong.name'),
              role: this.t('nar.npc.lieu_nuong.role'),
              text: this.t('nar.story.c0.lieu.reply_accept'),
              choices: [{ id: 'close', label: this.t('sys.ui.close'), closes: true, onSelect: () => r?.pop?.() }],
            });
          },
        },
        {
          id: 'c0_refuse_night_pier',
          agencyType: AGENCY_ARCHETYPES_9.REFUSE,
          label: this.t('gp.story.c0.choice.refuse_night_river'),
          onSelect: (_ch, r) => {
            this.playerAgency.applyAgencyChoice({
              requestId: 'req_c0_escort_pier',
              npcId: 't3_LieuNuong',
              agencyType: AGENCY_ARCHETYPES_9.REFUSE,
              choiceId: 'c0_refuse_night_pier',
            });
            this.persistToSaveStore('auto');
            this._emitObjectiveUpdate();
            this.openDialogue({
              speaker: this.t('nar.npc.lieu_nuong.name'),
              role: this.t('nar.npc.lieu_nuong.role'),
              text: this.t('nar.story.c0.lieu.reply_refuse'),
              choices: [{ id: 'close', label: this.t('sys.ui.close'), closes: true, onSelect: () => r?.pop?.() }],
            });
          },
        },
      ],
    });
  }

  salvageRelicInWorld(relicId, regionId = null) {
    this.caseC0File.discoverRelic(relicId);
    this.storyContinuity.transferItem(relicId, null, 'player', 'player_satchel');
    this.eventBus?.emit?.('investigation:relic-salvaged', { relicId, regionId });
    this.persistToSaveStore('auto');
    this._emitObjectiveUpdate();
    return { salvaged: true, relicId };
  }

  recordFerrymanTestimony() {
    this.caseC0File.addClue('clue_c0_ferryman_word', { regionId: 'reg_06_wangchuan' });
    this.storyContinuity.learnFact('fact_c0_ferryman_saw_slope_runner', { witnessNpcIds: ['npc_ferryman'] });
    this.persistToSaveStore('auto');
    this._emitObjectiveUpdate();
    return this.openDialogue({
      speaker: this.t('npc_ferryman'),
      role: this.t('nar.npc.ferryman.role'),
      reliabilityBadge: this.t('sys.reliability.SUBJECTIVE'),
      text: this.t('nar.story.c0.testimony.ferryman_slope_fall'),
      choices: [{ id: 'close', label: this.t('sys.ui.close'), closes: true }],
    });
  }

  verifyLanternAtFengduShop() {
    this.caseC0File.addClue('clue_c0_station_lantern', { regionId: 'reg_04_fengdu' });
    this.storyContinuity.learnFact('fact_c0_lantern_from_east_relay', { witnessNpcIds: ['npc_lantern_keeper'] });
    this.persistToSaveStore('auto');
    this._emitObjectiveUpdate();
    return this.openDialogue({
      speaker: this.t('nar.npc.lantern_keeper.name'),
      role: this.t('nar.npc.lantern_keeper.role'),
      reliabilityBadge: this.t('sys.reliability.VERIFIED'),
      text: this.t('nar.story.c0.testimony.lantern_keeper_verify'),
      choices: [{ id: 'close', label: this.t('sys.ui.close'), closes: true }],
    });
  }

  questionLaoTran() {
    const hasContradiction2 = this.caseC0File.contradictions.some(
      (c) => c.contradictionId === 'contra_c0_lao_tran_hid_letter'
    ) || this.caseC0File.hasClue('clue_c0_wet_letter');

    if (hasContradiction2) {
      this.caseC0File.addClue('clue_c0_lao_tran_confession', { regionId: 'reg_04_fengdu' });
      this.caseC0File.adjustPersonTrust('npc_lao_tran', 16, 'sys.attitude.remorseful');
      this.storyContinuity.learnFact('fact_c0_chuhanh_fell_on_slope', { witnessNpcIds: ['npc_lao_tran'] });
      this.storyContinuity.learnFact('fact_c0_chuhanh_still_alive_mortal', { witnessNpcIds: ['npc_lao_tran'] });
      this.persistToSaveStore('auto');
      this._emitObjectiveUpdate();
      return this.openDialogue({
        speaker: this.t('nar.npc.lao_tran.name'),
        role: this.t('nar.npc.lao_tran.role'),
        reliabilityBadge: this.t('sys.reliability.VERIFIED'),
        text: this.t('nar.story.c0.testimony.lao_tran_confess'),
        choices: [{ id: 'close', label: this.t('sys.ui.close'), closes: true }],
      });
    }

    this.caseC0File.addClue('clue_c0_neighbor_lie', { regionId: 'reg_04_fengdu' });
    this.persistToSaveStore('auto');
    this._emitObjectiveUpdate();
    return this.openDialogue({
      speaker: this.t('nar.npc.lao_tran.name'),
      role: this.t('nar.npc.lao_tran.role'),
      reliabilityBadge: this.t('sys.reliability.SUBJECTIVE'),
      text: this.t('nar.story.c0.testimony.lao_tran_lie'),
      choices: [{ id: 'close', label: this.t('sys.ui.close'), closes: true }],
    });
  }

  async completeCaseC0Resolution(resolutionChoice = 'FULL_TRUTH_OBLIVION', extra = {}) {
    this.innerMonologue?.clearDecisionReflection();
    const sim = this.kernel?.sharedInnSimulation || this.kernel?.activeRegion?.innSimulation;
    const westTable = sim?.getTable?.('table_west_window_01');
    const servedDish = westTable?.servedDish || null;
    const brothServedCalm = Boolean(
      servedDish &&
      (servedDish.matched === true || Number(servedDish.qualityScore || 0) >= 0.70)
    );

    const outcome = this.playerAgency.resolveCaseC0Ending({
      resolutionChoice,
      memoryLevel2Unlocked: this.caseC0File.unlockedMemoryLevels.has(2),
      hasWetLetter: this.caseC0File.hasClue('clue_c0_wet_letter'),
      laoTranBroughtToApologize: Boolean(extra.laoTranBroughtToApologize),
      brothServedCalm,
    });

    // Transfer wet letter custody to Lieu Nuong so it cannot remain duplicated in player's bag
    this.storyContinuity.transferItem('relic_c0_wet_letter', 'player', 't3_LieuNuong', 'departed_soul');

    const endingDef = (this.storyC0Spec?.endings || []).find((e) => e.endingId === outcome.endingId);
    this.caseC0File.resolveCase({
      endingId: outcome.endingId,
      ruling: outcome.ruling,
      titleKey: endingDef?.titleKey || 'nar.story.c0.ending1.title',
      subtitleKey: endingDef?.subtitleKey || 'nar.story.c0.ending1.subtitle',
      keepsakeId: outcome.keepsakeId,
      agencyHistory: this.storyContinuity.getNpcDecisions('t3_LieuNuong'),
    });

    if (sim) {
      if (typeof sim.creditCoin === 'function') {
        sim.creditCoin(outcome.coinReward || 0, 'case_c0_resolution');
      } else if (sim.economy) {
        sim.economy.underworldCoin += outcome.coinReward || 0;
      }
      if (sim.economy) {
        sim.economy.merit += outcome.meritReward || 0;
      }
      sim.saveToStore?.('auto');
    }

    this.innerMonologue?.trigger('mono_reflect_c0_farewell');
    this.persistToSaveStore('auto');
    this._emitObjectiveUpdate();
    await this.memoryReconstructor.triggerLevel3Cinematic(outcome.endingId);
    return outcome;
  }

  _openMeoVanConsentPrompt() {
    return this.openDialogue({
      speakerKey: 'nar.npc.tabby_cat.name',
      speaker: this.t('nar.npc.tabby_cat.name'),
      roleKey: 'zone_inn_front_hall',
      role: this.t('zone_inn_front_hall'),
      textKey: 'nar.story.b2.consent_required_prompt',
      text: this.t('nar.story.b2.consent_required_prompt'),
      choices: [{ id: 'close', labelKey: 'sys.ui.close', label: this.t('sys.ui.close'), closes: true }],
    });
  }

  interactQuyThan(npcId, speakerKey, roleKey, voiceKey, followUpKey) {
    return this.openDialogue({
      speakerKey,
      speaker: this.t(speakerKey),
      roleKey,
      role: this.t(roleKey),
      textKey: voiceKey,
      text: this.t(voiceKey),
      choices: [
        {
          id: `${npcId}_ask_docket`,
          agencyType: AGENCY_ARCHETYPES_9.ASK_REASON,
          labelKey: 'gp.fengdu.quythan.ask_docket',
          label: this.t('gp.fengdu.quythan.ask_docket'),
          onSelect: (_ch, r) => {
            this.storyContinuity?.recordNpcInteractionVisit?.(npcId);
            this.persistToSaveStore('auto');
            this.openDialogue({
              speakerKey,
              speaker: this.t(speakerKey),
              roleKey,
              role: this.t(roleKey),
              postChoiceFeedbackKey: this.getPostChoiceFeedbackKey(AGENCY_ARCHETYPES_9.ASK_REASON),
              textKey: followUpKey,
              text: this.t(followUpKey),
              choices: [{ id: 'close', labelKey: 'sys.ui.close', label: this.t('sys.ui.close'), closes: true, onSelect: () => r?.pop?.() }],
            });
          },
        },
        { id: 'close', labelKey: 'sys.ui.close', label: this.t('sys.ui.close'), closes: true },
      ],
    });
  }

  handleStoryAction(actionId) {
    switch (actionId) {
      case 'story_a_talk_thoi_hanh':
        return this.interactThoiHanh();
      case 'story_a_welcome_ninh_scholar':
        return this.interactNinhThienHanh();
      case 'story_b2_kneel_cat': {
        const res = this.kneelForTabbyCat();
        const consented = Boolean(this.case16State.mirrorConsentGranted);
        const catChoices = consented
          ? [
              {
                id: 'cat_mirror_now',
                agencyType: AGENCY_ARCHETYPES_9.ACCEPT,
                labelKey: 'gp.prompt.p0.cat_mirror',
                label: this.t('gp.prompt.p0.cat_mirror'),
                onSelect: (_ch, r) => {
                  r?.pop?.();
                  const mRes = this.tryMirrorTabbyBell();
                  if (mRes?.status === 'CONSENT_REQUIRED') {
                    this._openMeoVanConsentPrompt();
                  } else if (mRes?.mounted === true) {
                    const router = this.kernel?.uiRouter;
                    if (router?.push) {
                      const topId = router.getCurrentContext?.()?.id || null;
                      const openPayload = {
                        caseId: 'CASE_16_TABBY_BELL',
                        compactOnly: true,
                        tab: 'CASE FILE',
                      };
                      if (topId && topId !== UI_CONTEXT_IDS.EXPLORATION_HUD && router.replace) {
                        router.replace(UI_CONTEXT_IDS.SOUL_CASE_INVESTIGATION, openPayload).catch(() => {});
                      } else {
                        router.push(UI_CONTEXT_IDS.SOUL_CASE_INVESTIGATION, openPayload).catch(() => {});
                      }
                    }
                  }
                },
              },
              { id: 'close', labelKey: 'sys.ui.close', label: this.t('sys.ui.close'), closes: true },
            ]
          : [{ id: 'close', labelKey: 'sys.ui.close', label: this.t('sys.ui.close'), closes: true }];
        this.openDialogue({
          speakerKey: 'nar.npc.tabby_cat.name',
          speaker: this.t('nar.npc.tabby_cat.name'),
          roleKey: 'zone_inn_front_hall',
          role: this.t('zone_inn_front_hall'),
          textKey: consented ? 'nar.p0.cat.sniff_reply_consented' : 'nar.p0.cat.sniff_reply',
          choices: catChoices,
        });
        return res;
      }
      case 'story_b2_mirror_bell': {
        const mirrorRes = this.tryMirrorTabbyBell({ requestPermissionFirst: false });
        if (mirrorRes?.status === 'CONSENT_REQUIRED') {
          this._openMeoVanConsentPrompt();
        } else if (mirrorRes?.mounted === true) {
          const router = this.kernel?.uiRouter;
          if (router?.push) {
            const topId = router.getCurrentContext?.()?.id || null;
            const openPayload = {
              caseId: 'CASE_16_TABBY_BELL',
              compactOnly: true,
              tab: 'CASE FILE',
            };
            if (topId && topId !== UI_CONTEXT_IDS.EXPLORATION_HUD && router.replace) {
              router.replace(UI_CONTEXT_IDS.SOUL_CASE_INVESTIGATION, openPayload).catch(() => {});
            } else {
              router.push(UI_CONTEXT_IDS.SOUL_CASE_INVESTIGATION, openPayload).catch(() => {});
            }
          }
        }
        return mirrorRes;
      }
      case 'story_b2_inspect_bakery_sill':
        return this.inspectBakeryLowSill();
      case 'story_b2_talk_ba_ho_ha':
        return this.interactBaHoHa();
      case 'story_c0_talk_lieu_nuong':
      case 'story_c0_pick_dropped_tassel':
        return this.interactLieuNuong();
      case 'story_c0_salvage_hairpin':
        this.salvageRelicInWorld('relic_c0_hairpin', 'reg_06_wangchuan');
        return this.kernel?.uiRouter?.push?.(UI_CONTEXT_IDS.SOUL_CASE_INVESTIGATION, {
          tab: 'RELICS',
          relicId: 'relic_c0_hairpin',
        });
      case 'story_c0_salvage_lantern':
        this.salvageRelicInWorld('relic_c0_lantern', 'reg_06_wangchuan');
        return this.kernel?.uiRouter?.push?.(UI_CONTEXT_IDS.SOUL_CASE_INVESTIGATION, {
          tab: 'RELICS',
          relicId: 'relic_c0_lantern',
        });
      case 'story_c0_touch_memory_ripple':
        if (this.deductionEngine.isSealed) {
          return this.memoryReconstructor.triggerLevel2FrozenRain();
        }
        return this.memoryReconstructor.triggerLevel1Parallax();
      case 'story_c0_question_ferryman':
        return this.recordFerrymanTestimony();
      case 'story_c0_verify_lantern_shop':
        return this.verifyLanternAtFengduShop();
      case 'story_c0_salvage_wet_letter':
        this.salvageRelicInWorld('relic_c0_wet_letter', 'reg_04_fengdu');
        return this.kernel?.uiRouter?.push?.(UI_CONTEXT_IDS.SOUL_CASE_INVESTIGATION, {
          tab: 'RELICS',
          relicId: 'relic_c0_wet_letter',
        });
      case 'story_c0_question_lao_tran':
        return this.questionLaoTran();
      case 'story_consult_mengpo_hall':
      case 'story_consult_mengpo':
        return this.interactMengPoFrontHall();
      case 'story_fengdu_talk_hei_wuchang':
        return this.interactQuyThan(
          't3_HeiWuchang',
          'char_hei_wuchang_name',
          'nar.npc.hei_wuchang.role',
          'nar.voice.heiwuchang.law',
          'nar.voice.heiwuchang.reply'
        );
      case 'story_fengdu_talk_bai_wuchang':
        return this.interactQuyThan(
          't3_BaiWuchang',
          'char_bai_wuchang_name',
          'nar.npc.bai_wuchang.role',
          'nar.voice.baiwuchang.fan',
          'nar.voice.baiwuchang.reply'
        );
      case 'story_fengdu_talk_niu_tou':
        return this.interactQuyThan(
          't3_NiuTou',
          'char_niu_tou_name',
          'nar.npc.niu_tou.role',
          'nar.voice.niutou.bark',
          'nar.voice.niutou.reply'
        );
      case 'story_fengdu_talk_ma_mian':
        return this.interactQuyThan(
          't3_MaMian',
          'char_ma_mian_name',
          'nar.npc.ma_mian.role',
          'nar.voice.mamian.precise',
          'nar.voice.mamian.reply'
        );
      default:
        return null;
    }
  }

  getActiveQuest() {
    return this.quests.find((q) => q.questId === this.activeQuestId) || this.quests[0] || null;
  }

  hydrateFromSaveStore(slot = 'auto') {
    if (!this.saveStore || typeof this.saveStore.read !== 'function') return false;
    const saved = this.saveStore.read(slot);
    if (!saved) return false;

    const prog = saved.innEstate?.narrativeProgress;
    if (prog && typeof prog === 'object') {
      if (prog.groupAState && typeof prog.groupAState === 'object') {
        this.groupAState = { ...this.groupAState, ...prog.groupAState };
      }
      if (prog.p0PilotState && typeof prog.p0PilotState === 'object') {
        this.p0PilotState = { ...this.p0PilotState, ...prog.p0PilotState };
      }
      if (prog.case16State && typeof prog.case16State === 'object') {
        this.case16State = { ...this.case16State, ...prog.case16State };
        if (
          this.case16State.catSniffedSleeve ||
          this.case16State.mirrorConsentGranted ||
          this.case16State.bellMirrored
        ) {
          this.case16Dossier?.discoverRelic?.('relic_b2_cracked_bell');
        }
        if (this.case16State.mirrorConsentGranted) {
          this.case16Dossier?.grantRelicConsent?.('relic_b2_cracked_bell');
        }
        if (this.case16State.bellMirrored) {
          this.case16Dossier?.unlockMemoryLevel?.(1);
        }
      }
      if (typeof prog.activeQuestId === 'string' && prog.activeQuestId.length > 0) {
        this.activeQuestId = prog.activeQuestId;
      }
    }
    if (this.storyContinuity && saved.storyContinuity && typeof saved.storyContinuity === 'object') {
      const sc = saved.storyContinuity;
      const ledger = this.storyContinuity.ledger;
      if (ledger) {
        if (Array.isArray(sc.worldFactsKnownByPlayer)) {
          for (const f of sc.worldFactsKnownByPlayer) {
            this.storyContinuity.learnFact?.(f);
          }
        }
        if (sc.npcKnowledgeMap && typeof sc.npcKnowledgeMap === 'object') {
          ledger.npcKnowledgeMap = ledger.npcKnowledgeMap || {};
          for (const [npcId, facts] of Object.entries(sc.npcKnowledgeMap)) {
            ledger.npcKnowledgeMap[npcId] = Array.isArray(facts) ? [...new Set(facts)] : [];
          }
        }
        if (sc.itemCustody && typeof sc.itemCustody === 'object') {
          ledger.itemCustody = { ...(ledger.itemCustody || {}), ...sc.itemCustody };
        }
        if (sc.decisionLedger && typeof sc.decisionLedger === 'object') {
          ledger.decisionLedger = { ...(ledger.decisionLedger || {}), ...sc.decisionLedger };
        }
        if (Array.isArray(sc.completedEvents)) {
          ledger.completedEvents = [...new Set([...(ledger.completedEvents || []), ...sc.completedEvents])];
        }
        if (sc.visitCountsByNpc && typeof sc.visitCountsByNpc === 'object') {
          ledger.visitCountsByNpc = { ...(ledger.visitCountsByNpc || {}), ...sc.visitCountsByNpc };
        }
      }
    }
    if (this.playerAgency && saved.playerAgency) {
      if (saved.playerAgency.requests && typeof saved.playerAgency.requests === 'object') {
        this.playerAgency.requests = {
          ...(this.playerAgency.requests || {}),
          ...saved.playerAgency.requests,
        };
      }
      if (saved.playerAgency.npcRelationships && typeof saved.playerAgency.npcRelationships === 'object') {
        this.playerAgency.npcRelationships = {
          ...(this.playerAgency.npcRelationships || {}),
          ...saved.playerAgency.npcRelationships,
        };
      }
      if (Array.isArray(saved.playerAgency.worldMutations)) {
        for (const mut of saved.playerAgency.worldMutations) {
          if (mut) this.playerAgency.worldMutations.add(mut);
        }
      }
    }
    if (this.caseC0File && saved.soulCaseFiles?.[this.caseC0File.caseId]) {
      this.caseC0File.hydrateSnapshot(saved.soulCaseFiles[this.caseC0File.caseId]);
    }
    const c0Tools = prog?.caseC0Tools;
    if (c0Tools && typeof c0Tools === 'object') {
      if (c0Tools.evidenceBoard) this.evidenceBoard?.hydrateSnapshot?.(c0Tools.evidenceBoard);
      if (c0Tools.timeline) this.timeline?.hydrateSnapshot?.(c0Tools.timeline);
      if (c0Tools.deductionEngine) this.deductionEngine?.hydrateSnapshot?.(c0Tools.deductionEngine);
    }
    return true;
  }

  persistToSaveStore(slot = 'auto') {
    if (!this.saveStore || typeof this.saveStore.write !== 'function') return false;
    const existing = this.saveStore.read?.(slot);
    const base = existing || createFreshV3({ saveSlot: slot });

    // Never clobber live InnSimulation economy (e.g. 200 coin) with createFreshV3's default 6 coin!
    const sim = this.kernel?.sharedInnSimulation || this.kernel?.activeRegion?.innSimulation;
    if (!existing && sim && typeof sim.exportSaveSlice === 'function') {
      const slice = sim.exportSaveSlice();
      base.economy = {
        ...base.economy,
        ...slice.economy,
        materials: { ...(base.economy?.materials || {}), ...(slice.economy?.materials || {}) },
      };
      base.innEstate = {
        ...base.innEstate,
        ...slice.innEstate,
      };
      base.meta.day = slice.day || base.meta.day;
      base.sevenDayDocket = {
        ...(base.sevenDayDocket || {}),
        pendingSettlements: slice.pendingSettlements || [],
      };
    }

    base.meta.locale = this.i18n?.locale || base.meta.locale || 'vi';
    if (this.storyContinuity) base.storyContinuity = this.storyContinuity.exportSnapshot();
    if (this.playerAgency) base.playerAgency = this.playerAgency.exportSnapshot();
    if (this.innerMonologue) base.innerMonologueState = this.innerMonologue.exportSaveState();
    base.mainMysteryQuarantine = enforceQuarantineState(this.quarantineState);
    base.innEstate = {
      ...(base.innEstate || {}),
      narrativeProgress: {
        activeQuestId: this.activeQuestId,
        groupAState: { ...this.groupAState },
        p0PilotState: { ...this.p0PilotState },
        case16State: { ...this.case16State },
        caseC0Tools: {
          evidenceBoard: this.evidenceBoard?.exportSnapshot?.() || null,
          timeline: this.timeline?.exportSnapshot?.() || null,
          deductionEngine: this.deductionEngine?.exportSnapshot?.() || null,
        },
      },
    };
    if (this.caseC0File) {
      base.soulCaseFiles[this.caseC0File.caseId] = this.caseC0File.exportSnapshot();
    }
    return this.saveStore.write(base, slot);
  }

  dispose() {
    for (const u of this._unsubs) u?.();
    this._unsubs.length = 0;
    this.memoryReconstructor?.dispose();
    this.relicRig?.dispose();
  }
}
