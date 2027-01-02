/**
 * 09_caseFile (SOUL_CASE_INVESTIGATION)
 * Scholar Investigation Desk ("Muc Co, Anh Ngoc, Den Hon"):
 * - Supports Group B2 compact dossier mode (CASE_16_TABBY_BELL, zero Case C0 Evidence Board exposure)
 * - Full Group C Case C0 desk: 4 Dossier Tabs (CASE FILE | WITNESSES | RELICS | TIMELINE)
 * - Interactive Evidence Board: custom SVG/artwork card seals, Clue Detail Inspector (type/source/time/detail,
 *   non-spoiler locked seal state), pointer drag + click-to-link + keyboard Tab/Enter/Space linking,
 *   AND reversible thread retraction via EvidenceBoard.unlinkPins(pinA, pinB)
 * - Incremental DOM updates on Relic raking-lamp sliders, Evidence drag, and Memory L2 mist-peel
 * - Full 4-language i18n parity + safe mock-DOM compatibility + unmount() override/listener cleanup.
 */

export const CASE_FILE_CONTEXT_ID = 'SOUL_CASE_INVESTIGATION';

import { isTestHarnessActive } from '../../core/SaveStoreV3.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/ui/contexts/09_caseFile',
  contextId: CASE_FILE_CONTEXT_ID,
  phase: 'VS-M2 / VS-M6 / P2-2A',
  responsibility: '12-section Soul Case File desk, Group B2 compact mode, 3D Relic raking-lamp rig, link+retract Evidence Board, Timeline & 3-Level Memory UI',
});

const SETTINGS_STORAGE_KEY = 'TSQ-V3/settings';
const CANONICAL_TABS = ['CASE FILE', 'WITNESSES', 'RELICS', 'TIMELINE'];

const TAB_ALIASES = Object.freeze({
  'CASE FILE': 'CASE FILE',
  'Evidence Board': 'CASE FILE',
  WITNESSES: 'WITNESSES',
  'Testimony & Trust': 'WITNESSES',
  RELICS: 'RELICS',
  'Relic 3D': 'RELICS',
  TIMELINE: 'TIMELINE',
  'Timeline & Hypothesis': 'TIMELINE',
});

const PORTRAIT_GLYPHS = Object.freeze({
  ferryman_hat: '渡',
  lantern_artisan: '燈',
  hooded_elder: '陳',
  willow_maiden: '柳',
});

const PIN_METADATA = Object.freeze({
  pin_claim_abandoned: {
    sourceKey: 'nar.npc.lieu_nuong.name',
    timeKey: 'gp.timeline.c0.time_storm_night_ty',
    detailKey: 'nar.story.c0.testimony.lieu_abandoned',
    artUrl: './assets/textures/art/mem_c0_l1_rainy_pier.webp',
    glyph: '書',
  },
  pin_wet_letter: {
    sourceKey: 'gp.loc.fengdu_ruined_eaves',
    timeKey: 'gp.timeline.c0.time_before_midautumn',
    detailKey: 'nar.relic.c0_wet_letter.hs_wax_detail',
    glyph: '函',
  },
  pin_relic_center: {
    sourceKey: 'gp.loc.wangchuan_old_pier_crevice',
    timeKey: 'gp.timeline.c0.time_autumn_tan_mao',
    detailKey: 'nar.relic.c0_hairpin.hs_engraving_detail',
    glyph: '簪',
  },
  pin_ferryman: {
    sourceKey: 'npc_ferryman',
    timeKey: 'gp.timeline.c0.time_storm_night_hoi',
    detailKey: 'nar.story.c0.testimony.ferryman_slope_fall',
    glyph: '渡',
  },
  pin_lantern_keeper: {
    sourceKey: 'nar.npc.lantern_keeper.name',
    timeKey: 'gp.timeline.c0.time_storm_night',
    detailKey: 'nar.story.c0.testimony.lantern_keeper_verify',
    glyph: '燈',
  },
  pin_lao_tran: {
    sourceKey: 'nar.npc.lao_tran.name',
    timeKey: 'gp.timeline.c0.time_rumor',
    detailKey: 'nar.story.c0.testimony.lao_tran_lie',
    glyph: '陳',
  },
  pin_slip_dusk_pier: {
    sourceKey: 'nar.relic.c0_wet_letter.name',
    timeKey: 'gp.timeline.c0.time_before_midautumn',
    detailKey: 'nar.relic.c0_wet_letter.hs_vow_detail',
    glyph: '约',
  },
  pin_slip_storm_fall: {
    sourceKey: 'gp.loc.wangchuan_old_pier_crevice',
    timeKey: 'gp.timeline.c0.time_storm_night_hoi',
    detailKey: 'nar.relic.c0_hairpin.hs_clay_detail',
    glyph: '泥',
  },
});

function createSvgElement(tag) {
  if (typeof document !== 'undefined' && typeof document.createElementNS === 'function') {
    return document.createElementNS('http://www.w3.org/2000/svg', tag);
  }
  return document.createElement(tag);
}

function setAttr(el, k, v) {
  if (!el) return;
  if (typeof el.setAttribute === 'function') {
    el.setAttribute(k, String(v));
  } else {
    el[k] = String(v);
  }
}

function readOnboardingDismissed(tipId) {
  try {
    const raw = globalThis.localStorage?.getItem?.(SETTINGS_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.onboardingDismissed) && parsed.onboardingDismissed.includes(tipId);
  } catch {
    return false;
  }
}

function persistOnboardingDismissed(tipId) {
  try {
    const raw = globalThis.localStorage?.getItem?.(SETTINGS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const cur = Array.isArray(parsed?.onboardingDismissed) ? parsed.onboardingDismissed : [];
    if (!cur.includes(tipId)) cur.push(tipId);
    globalThis.localStorage?.setItem?.(SETTINGS_STORAGE_KEY, JSON.stringify({ ...parsed, onboardingDismissed: cur }));
  } catch {
    // Ignore storage unavailability in headless mock DOM
  }
}

function buildCustomCardSvg(cardType) {
  const svg = createSvgElement('svg');
  setAttr(svg, 'class', 'v3-evcard-svg-art');
  setAttr(svg, 'viewBox', '0 0 80 36');
  if (cardType === 'relic_box') {
    const path = createSvgElement('path');
    setAttr(path, 'd', 'M16 24 L54 10 C60 8 64 13 58 17 L20 27 Z');
    setAttr(path, 'fill', 'none');
    setAttr(path, 'stroke', '#9fc7ba');
    setAttr(path, 'stroke-width', '2');
    svg.appendChild(path);
    const seal = createSvgElement('circle');
    setAttr(seal, 'cx', '58');
    setAttr(seal, 'cy', '13');
    setAttr(seal, 'r', '4');
    setAttr(seal, 'fill', '#d99b4e');
    svg.appendChild(seal);
  } else if (cardType === 'witness') {
    const circle = createSvgElement('circle');
    setAttr(circle, 'cx', '40');
    setAttr(circle, 'cy', '14');
    setAttr(circle, 'r', '7');
    setAttr(circle, 'fill', 'none');
    setAttr(circle, 'stroke', '#efe5cf');
    setAttr(circle, 'stroke-width', '1.6');
    svg.appendChild(circle);
    const shoulders = createSvgElement('path');
    setAttr(shoulders, 'd', 'M24 31 C26 23 54 23 56 31');
    setAttr(shoulders, 'fill', 'none');
    setAttr(shoulders, 'stroke', '#d99b4e');
    setAttr(shoulders, 'stroke-width', '1.6');
    svg.appendChild(shoulders);
  } else {
    const line1 = createSvgElement('path');
    setAttr(line1, 'd', 'M12 11 H68 M12 18 H58 M12 25 H46');
    setAttr(line1, 'stroke', '#5b4c3f');
    setAttr(line1, 'stroke-width', '1.6');
    setAttr(line1, 'stroke-linecap', 'round');
    svg.appendChild(line1);
    const stamp = createSvgElement('rect');
    setAttr(stamp, 'x', '56');
    setAttr(stamp, 'y', '20');
    setAttr(stamp, 'width', '10');
    setAttr(stamp, 'height', '10');
    setAttr(stamp, 'fill', 'none');
    setAttr(stamp, 'stroke', '#9e2b22');
    setAttr(stamp, 'stroke-width', '1.4');
    svg.appendChild(stamp);
  }
  return svg;
}

export function createCaseFileContext({ kernel, i18n, uiRouter } = {}) {
  let deskWrapEl = null;
  let activeRouter = null;
  let pushedRelicCam = false;
  let prevCameraGetter = null;
  let cleanupFns = [];
  let localeUnsub = null;
  let localTipDismissed = false;

  const getI18n = () => i18n || kernel?.i18n || null;
  const t = (key, fb = null, params = null) => getI18n()?.t?.(key, fb ?? key, params) || fb || key;

  const clearCleanup = () => {
    for (const fn of cleanupFns) fn?.();
    cleanupFns = [];
  };

  const deactivate3DOverride = (router) => {
    const nd = kernel?.narrativeDirector;
    if (nd?.memoryReconstructor?.activeLevel === 2) {
      nd.memoryReconstructor.closeActiveMemory();
    }
    if (kernel?.setOverrideScene) {
      kernel.setOverrideScene(null, null);
    }
    const camDir = router?.cameraDirector || kernel?.cameraDirector;
    if (prevCameraGetter && camDir) {
      camDir.activeCamera = prevCameraGetter;
      prevCameraGetter = null;
    }
    if (pushedRelicCam && camDir) {
      camDir.popRig?.();
      pushedRelicCam = false;
    }
  };

  return {
    id: CASE_FILE_CONTEXT_ID,
    cameraRig: null,
    lockPlayerMovement: true,
    timeScale: 0.0,
    freezeMainWorldPass: true,
    mount(payload = null, router = uiRouter) {
      activeRouter = router || uiRouter;
      const mountTarget = activeRouter?.rootElement;
      if (!mountTarget) return;

      clearCleanup();
      if (localeUnsub) {
        localeUnsub();
        localeUnsub = null;
      }

      const nd = kernel?.narrativeDirector || null;
      const isCompactB2 = Boolean(
        payload?.compactOnly
        || payload?.caseId === 'CASE_16_TABBY_BELL'
        || (payload?.caseFile && payload.caseFile.compactOnly)
      );

      const caseFile = isCompactB2
        ? (payload?.caseFile || nd?.case16Dossier || null)
        : (payload?.caseFile || nd?.caseC0File || null);
      const board = isCompactB2 ? null : (nd?.evidenceBoard || null);
      const relicRig = nd?.relicRig || null;
      const timeline = isCompactB2 ? null : (nd?.timeline || null);
      const deduction = isCompactB2 ? null : (nd?.deductionEngine || null);
      const memoryRec = nd?.memoryReconstructor || null;

      let activeTab = isCompactB2
        ? (TAB_ALIASES[payload?.tab] === 'RELICS' ? 'RELICS' : 'CASE FILE')
        : (TAB_ALIASES[payload?.tab] || 'CASE FILE');
      let activeRelicId = payload?.relicId || (isCompactB2 ? 'relic_b2_cracked_bell' : 'relic_c0_hairpin');
      let show12SectionsDrawer = !isCompactB2 && Boolean(payload?.show12Sections);
      let showSurmiseModal = !isCompactB2 && Boolean(payload?.openSurmise);
      let selectedPinForClickLink = null;
      let inspectedPinId = payload?.pinId || null;
      let feedbackBanner = payload?.initialFeedback || '';
      let feedbackTone = 'neutral';

      const wrap = document.createElement('section');
      wrap.className = 'v3-casedesk-screen v3-interactive';
      wrap.dataset.contextId = CASE_FILE_CONTEXT_ID;
      wrap.dataset.caseMode = isCompactB2 ? 'compact_b2' : 'full_c0';
      if (typeof wrap.setAttribute === 'function') {
        wrap.setAttribute('role', 'dialog');
        wrap.setAttribute('aria-modal', 'true');
      }

      const desk = document.createElement('div');
      desk.className = 'v3-casedesk-wood-board';

      const candleDecoration = document.createElement('div');
      candleDecoration.className = 'v3-casedesk-candle';
      const candleFlame = document.createElement('span');
      candleFlame.className = 'v3-casedesk-candle-flame';
      candleDecoration.appendChild(candleFlame);
      desk.appendChild(candleDecoration);

      const ledgerCorner = document.createElement('div');
      ledgerCorner.className = 'v3-casedesk-bound-ledger';
      ledgerCorner.textContent = '三生卷宗';
      desk.appendChild(ledgerCorner);

      const topTabBar = document.createElement('div');
      topTabBar.className = 'v3-casedesk-tabs-bar';

      const tabLabelMap = {
        'CASE FILE': () => t('sys.case.tab_case_file', 'CASE FILE'),
        WITNESSES: () => t('sys.case.tab_witnesses', 'WITNESSES'),
        RELICS: () => t('sys.case.tab_relics', 'RELICS'),
        TIMELINE: () => t('sys.case.tab_timeline', 'TIMELINE'),
      };

      const visibleTabs = isCompactB2 ? ['CASE FILE', 'RELICS'] : CANONICAL_TABS;
      const tabBtns = [];
      for (const tabId of visibleTabs) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `v3-casedesk-tab${tabId === activeTab ? ' is-active' : ''}`;
        b.dataset.action = 'switch_case_tab';
        b.dataset.tab = tabId;
        b.textContent = tabLabelMap[tabId]();
        b.addEventListener('click', () => {
          showSurmiseModal = false;
          activeTab = tabId;
          renderDesk();
        });
        tabBtns.push(b);
        topTabBar.appendChild(b);
      }

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'v3-close-seal v3-casedesk-close';
      closeBtn.dataset.action = 'close_case_file';
      closeBtn.textContent = t('sys.ui.close', 'Đóng');
      closeBtn.addEventListener('click', () => router?.pop?.());
      topTabBar.appendChild(closeBtn);
      desk.appendChild(topTabBar);

      const plaqueWrap = document.createElement('div');
      plaqueWrap.className = 'v3-casedesk-plaque-wrap';
      const plaqueTitle = document.createElement('div');
      plaqueTitle.className = 'v3-casedesk-plaque-title';
      const plaqueSub = document.createElement('div');
      plaqueSub.className = 'v3-casedesk-plaque-sub';
      plaqueWrap.appendChild(plaqueTitle);
      plaqueWrap.appendChild(plaqueSub);
      desk.appendChild(plaqueWrap);

      // Spoiler-free contextual onboarding banner
      const tipWrap = document.createElement('div');
      tipWrap.className = 'v3-casedesk-onboarding';
      desk.appendChild(tipWrap);

      const bannerEl = document.createElement('div');
      bannerEl.className = 'v3-casedesk-feedback';
      bannerEl.dataset.caseFeedback = 'true';
      desk.appendChild(bannerEl);

      const stageBody = document.createElement('div');
      stageBody.className = 'v3-casedesk-stage';
      desk.appendChild(stageBody);

      const bottomBar = document.createElement('div');
      bottomBar.className = 'v3-casedesk-bottom-bar';

      const leftTools = document.createElement('div');
      leftTools.className = 'v3-casedesk-bottom-left';

      let dossier12Btn = null;
      let mem1Btn = null;
      let mem2Btn = null;
      let surmiseBtn = null;

      if (!isCompactB2) {
        dossier12Btn = document.createElement('button');
        dossier12Btn.type = 'button';
        dossier12Btn.className = 'v3-plaque-btn';
        dossier12Btn.dataset.action = 'toggle_12_sections';
        dossier12Btn.addEventListener('click', () => {
          show12SectionsDrawer = !show12SectionsDrawer;
          renderDesk();
        });
        leftTools.appendChild(dossier12Btn);

        mem1Btn = document.createElement('button');
        mem1Btn.type = 'button';
        mem1Btn.className = 'v3-plaque-btn';
        mem1Btn.dataset.action = 'trigger_memory_l1';
        mem1Btn.addEventListener('click', () => {
          memoryRec?.triggerLevel1Parallax?.();
          renderDesk();
        });
        leftTools.appendChild(mem1Btn);

        mem2Btn = document.createElement('button');
        mem2Btn.type = 'button';
        mem2Btn.className = 'v3-plaque-btn';
        mem2Btn.dataset.action = 'trigger_memory_l2';
        mem2Btn.addEventListener('click', () => {
          deactivate3DOverride(router);
          memoryRec?.triggerLevel2FrozenRain?.();
          if (!isTestHarnessActive() && !caseFile?.playerHypotheses?.clusterSealed) {
            setFeedback(
              t('gp.inv.feedback.seal_cluster_first', 'Hãy nối chỉ chu sa và đóng ấn cụm 3 mệnh đề suy luận trước khi vén sương Ký Ức Cấp 2.'),
              'warn'
            );
          }
          renderDesk();
        });
        leftTools.appendChild(mem2Btn);
      }

      const rightActions = document.createElement('div');
      rightActions.className = 'v3-casedesk-bottom-right';

      if (!isCompactB2) {
        surmiseBtn = document.createElement('button');
        surmiseBtn.type = 'button';
        surmiseBtn.className = 'v3-casedesk-jade-btn';
        surmiseBtn.dataset.action = 'open_surmise';
        surmiseBtn.addEventListener('click', () => {
          activeTab = 'TIMELINE';
          showSurmiseModal = true;
          renderDesk();
        });
        rightActions.appendChild(surmiseBtn);
      }

      const viewRelicBtn = document.createElement('button');
      viewRelicBtn.type = 'button';
      viewRelicBtn.className = 'v3-casedesk-jade-btn';
      viewRelicBtn.dataset.action = 'open_view_relic';
      viewRelicBtn.addEventListener('click', () => {
        showSurmiseModal = false;
        activeTab = 'RELICS';
        renderDesk();
      });
      rightActions.appendChild(viewRelicBtn);

      bottomBar.appendChild(leftTools);
      bottomBar.appendChild(rightActions);
      desk.appendChild(bottomBar);

      const setFeedback = (msg, tone = 'neutral') => {
        feedbackBanner = msg || '';
        feedbackTone = tone;
        bannerEl.textContent = feedbackBanner;
        bannerEl.className = `v3-casedesk-feedback is-${feedbackTone}${feedbackBanner ? ' is-visible' : ''}`;
      };

      const renderOnboardingTip = () => {
        tipWrap.innerHTML = '';
        if (isCompactB2 || localTipDismissed || readOnboardingDismissed('case_desk_threads')) {
          return;
        }
        const tip = document.createElement('div');
        tip.className = 'v3-onboarding-tip';
        tip.dataset.onboardingTip = 'case_desk_threads';

        const textWrap = document.createElement('div');
        const st = document.createElement('strong');
        st.textContent = `${t('sys.onboarding.tip_title', 'Gợi Ý Thao Tác')} · ${t('sys.case.tip_case_title', 'Án Thư Chỉ Chu Sa & Đèn Dầu Nghiêng')}: `;
        const body = document.createElement('span');
        body.textContent = t(
          'sys.case.tip_case_body',
          'Kéo hoặc bấm chọn giữa hai ghim đồng để nối chỉ chu sa, có thể gỡ chỉ để đối chiếu lại. Trong mục Di Vật 3D, xoay đèn dầu góc nghiêng để soi vết khắc ẩn.'
        );
        textWrap.appendChild(st);
        textWrap.appendChild(body);

        const dBtn = document.createElement('button');
        dBtn.type = 'button';
        dBtn.className = 'v3-onboarding-tip-dismiss';
        dBtn.dataset.action = 'dismiss_case_tip';
        dBtn.textContent = t('sys.ui.dismiss', 'Đã Hiểu');
        dBtn.addEventListener('click', () => {
          localTipDismissed = true;
          persistOnboardingDismissed('case_desk_threads');
          renderOnboardingTip();
        });

        tip.appendChild(textWrap);
        tip.appendChild(dBtn);
        tipWrap.appendChild(tip);
      };

      const renderCompactB2Stage = () => {
        const box = document.createElement('div');
        box.className = 'v3-casedesk-compact-b2';
        box.dataset.compactDossierB2 = 'true';

        const head = document.createElement('h4');
        head.className = 'v3-title-ink';
        head.textContent = t('sys.case.compact_b2_title', 'Ghi Chép Ngắn (Nhóm B2)');

        const desc = document.createElement('p');
        desc.className = 'v3-journal-prose';
        desc.textContent = t(
          'sys.case.compact_b2_note',
          'Chỉ lưu quan sát hiện trường và Hồn Kính (không mở Bảng Chỉ Chu Sa của Nhóm C).'
        );

        const contextP = document.createElement('p');
        contextP.className = 'v3-journal-prose';
        contextP.textContent = t('nar.quest.b2.context', 'Một chú mèo mướp đeo chiếc chuông đồng mẻ bên bậc gỗ Tiền Đường.');

        const list = document.createElement('ul');
        list.className = 'v3-casedesk-compact-step-list';
        const c16 = nd?.case16State || {};
        const stepDefs = [
          { key: 'gp.story.b2.step1_kneel_cat', done: Boolean(c16.catSniffedSleeve) },
          { key: 'gp.story.b2.step2_mirror_bell', done: Boolean(c16.bellMirrored) },
          { key: 'gp.story.b2.step3_inspect_low_sill', done: Boolean(c16.bakerySillInspected) },
          { key: 'gp.story.b2.step4_talk_ba_ho_ha', done: Boolean(c16.metBaHoHa) },
          { key: 'gp.story.b2.step5_choose_cushion', done: Boolean(c16.resolvedEndingId) },
        ];
        for (const st of stepDefs) {
          const li = document.createElement('li');
          li.textContent = `${st.done ? '●' : '○'} ${t(st.key, st.key)}`;
          list.appendChild(li);
        }

        box.appendChild(head);
        box.appendChild(desc);
        box.appendChild(contextP);
        box.appendChild(list);
        stageBody.appendChild(box);
      };

      const renderEvidenceBoardStage = () => {
        const layout = document.createElement('div');
        layout.className = 'v3-casedesk-board-layout';

        const boardContainer = document.createElement('div');
        boardContainer.className = 'v3-evboard-canvas';
        boardContainer.dataset.evidenceBoard = 'true';

        const pins = board?.getPinsWithAvailability?.() || [
          { pinId: 'pin_claim_abandoned', cardType: 'parchment', titleKey: 'gp.board.pin.claim_abandoned', x: 18, y: 28, unlocked: true },
          { pinId: 'pin_wet_letter', cardType: 'parchment', titleKey: 'gp.board.pin.wet_letter', x: 19, y: 66, unlocked: true },
          { pinId: 'pin_relic_center', cardType: 'relic_box', titleKey: 'gp.board.pin.silver_hairpin_clay', x: 51, y: 50, unlocked: true },
          { pinId: 'pin_ferryman', cardType: 'witness', titleKey: 'gp.board.pin.ferryman_witness', x: 52, y: 20, unlocked: true },
          { pinId: 'pin_lantern_keeper', cardType: 'witness', titleKey: 'gp.board.pin.station_lantern', x: 82, y: 27, unlocked: true },
          { pinId: 'pin_lao_tran', cardType: 'witness', titleKey: 'gp.board.pin.lao_tran_claim', x: 83, y: 58, unlocked: true },
          { pinId: 'pin_slip_dusk_pier', cardType: 'timeline_slip', titleKey: 'gp.board.pin.midautumn_vow', x: 50, y: 84, unlocked: true },
          { pinId: 'pin_slip_storm_fall', cardType: 'timeline_slip', titleKey: 'gp.board.pin.slope_landslide', x: 79, y: 82, unlocked: true },
        ];

        const svg = createSvgElement('svg');
        setAttr(svg, 'class', 'v3-evboard-svg');
        setAttr(svg, 'viewBox', '0 0 100 100');
        setAttr(svg, 'preserveAspectRatio', 'none');

        const drawThreads = (dragPreview = null) => {
          svg.innerHTML = '';
          const locked = board?.lockedThreads || [];
          for (const th of locked) {
            const glowLine = createSvgElement('line');
            setAttr(glowLine, 'x1', th.x1);
            setAttr(glowLine, 'y1', th.y1);
            setAttr(glowLine, 'x2', th.x2);
            setAttr(glowLine, 'y2', th.y2);
            setAttr(glowLine, 'class', 'v3-red-thread-glow');
            svg.appendChild(glowLine);

            const coreLine = createSvgElement('line');
            setAttr(coreLine, 'x1', th.x1);
            setAttr(coreLine, 'y1', th.y1);
            setAttr(coreLine, 'x2', th.x2);
            setAttr(coreLine, 'y2', th.y2);
            setAttr(
              coreLine,
              'class',
              th.relation === 'CONTRADICTION' ? 'v3-red-thread-core is-contradiction' : 'v3-red-thread-core'
            );
            svg.appendChild(coreLine);
          }

          if (dragPreview) {
            const preview = createSvgElement('line');
            setAttr(preview, 'x1', dragPreview.x1);
            setAttr(preview, 'y1', dragPreview.y1);
            setAttr(preview, 'x2', dragPreview.x2);
            setAttr(preview, 'y2', dragPreview.y2);
            setAttr(preview, 'class', 'v3-red-thread-drag');
            svg.appendChild(preview);
          }
        };

        drawThreads();
        boardContainer.appendChild(svg);

        const handlePinConnection = (pinAId, pinBId) => {
          if (!board) return;
          const res = board.connectPins(pinAId, pinBId);
          if (res.linked) {
            nd?.persistToSaveStore?.('auto');
            const summary = res.thread?.summaryKey ? t(res.thread.summaryKey) : t(res.messageKey);
            setFeedback(summary, res.status === 'CONTRADICTION' ? 'contradiction' : 'verified');
          } else {
            const msgKey = res.messageKey || 'gp.inv.feedback.link_unrelated';
            const fallbackMsg = res.status === 'INSUFFICIENT_EVIDENCE'
              ? 'Chưa đủ bằng chứng thực tế để khẳng định giả thuyết này.'
              : 'Hai thẻ này chưa có mối liên hệ nhân quả hay mâu thuẫn trực tiếp trên án thư.';
            setFeedback(
              t(msgKey, fallbackMsg, {
                hintLocation: t('gp.loc.fengdu_ruined_eaves', 'Mái hiên phế tích ngõ dưới Phong Đô Thành'),
              }),
              'warn'
            );
          }
          renderDesk();
        };

        const handleRetractThread = (pinAId, pinBId) => {
          if (!board || typeof board.unlinkPins !== 'function') return;
          const res = board.unlinkPins(pinAId, pinBId);
          if (res.unlinked) {
            nd?.persistToSaveStore?.('auto');
            setFeedback(
              t('sys.case.thread_unlinked', 'Đã gỡ một sợi chỉ chu sa để đối chiếu lại.'),
              'neutral'
            );
            renderDesk();
          }
        };

        let dragFromPin = null;
        const onPointerMove = (ev) => {
          if (!dragFromPin || typeof boardContainer.getBoundingClientRect !== 'function') return;
          const rect = boardContainer.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          const px = ((ev.clientX - rect.left) / rect.width) * 100;
          const py = ((ev.clientY - rect.top) / rect.height) * 100;
          board?.updateThreadDrag?.(px, py);
          drawThreads({ x1: dragFromPin.x, y1: dragFromPin.y, x2: px, y2: py });
        };

        const onPointerUp = (ev) => {
          if (!dragFromPin) return;
          const startPin = dragFromPin;
          dragFromPin = null;
          let targetPinId = null;
          if (typeof document !== 'undefined' && typeof document.elementFromPoint === 'function') {
            const hitEl = document.elementFromPoint(ev.clientX, ev.clientY);
            const pinHolder = hitEl?.closest?.('[data-pin-id]');
            targetPinId = pinHolder?.dataset?.pinId || null;
          }
          if (targetPinId && targetPinId !== startPin.pinId) {
            board?.completeThreadDrag?.(targetPinId);
            handlePinConnection(startPin.pinId, targetPinId);
          } else {
            board?.cancelThreadDrag?.();
            drawThreads(null);
          }
        };

        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
          window.addEventListener('pointermove', onPointerMove);
          window.addEventListener('pointerup', onPointerUp);
          cleanupFns.push(() => {
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
          });
        }

        const triggerPinClickOrKey = (pin) => {
          inspectedPinId = pin.pinId;
          if (!selectedPinForClickLink) {
            selectedPinForClickLink = pin.pinId;
            renderDesk();
          } else if (selectedPinForClickLink === pin.pinId) {
            selectedPinForClickLink = null;
            renderDesk();
          } else {
            const first = selectedPinForClickLink;
            selectedPinForClickLink = null;
            handlePinConnection(first, pin.pinId);
          }
        };

        for (const pin of pins) {
          const isUnlocked = pin.unlocked !== false;
          const card = document.createElement('div');
          card.className = `v3-evcard is-${pin.cardType}${isUnlocked ? ' is-unlocked' : ' is-locked'}${selectedPinForClickLink === pin.pinId ? ' is-pin-selected' : ''}${inspectedPinId === pin.pinId ? ' is-inspected' : ''}`;
          card.dataset.pinId = pin.pinId;
          card.style.left = `${pin.x}%`;
          card.style.top = `${pin.y}%`;
          card.addEventListener('click', () => {
            triggerPinClickOrKey(pin);
          });

          const brassPin = document.createElement('button');
          brassPin.type = 'button';
          brassPin.className = 'v3-brass-pin';
          brassPin.dataset.action = 'pin_node';
          brassPin.dataset.pinId = pin.pinId;
          const safeTitle = isUnlocked ? t(pin.titleKey, pin.pinId) : t('sys.case.locked_clue_hidden', 'Chứng cứ chưa mở khóa');
          brassPin.title = safeTitle;
          setAttr(brassPin, 'aria-label', safeTitle);

          const pinCore = document.createElement('span');
          pinCore.className = 'v3-evboard-pin-core';
          setAttr(pinCore, 'aria-hidden', 'true');
          brassPin.appendChild(pinCore);

          brassPin.addEventListener('pointerdown', (ev) => {
            ev.stopPropagation?.();
            dragFromPin = pin;
            board?.beginThreadDrag?.(pin.pinId, pin.x, pin.y);
          });

          brassPin.addEventListener('click', (ev) => {
            ev.stopPropagation?.();
            triggerPinClickOrKey(pin);
          });

          brassPin.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault?.();
              ev.stopPropagation?.();
              triggerPinClickOrKey(pin);
            }
          });

          card.appendChild(brassPin);

          if (pin.cardType === 'relic_box') {
            const velvet = document.createElement('div');
            velvet.className = 'v3-evcard-velvet-inner';
            const hairpinArt = document.createElement('div');
            hairpinArt.className = 'v3-evcard-hairpin-emblem';
            hairpinArt.textContent = isUnlocked ? '簪' : '封';
            velvet.appendChild(hairpinArt);
            card.appendChild(velvet);
          } else if (pin.cardType === 'witness') {
            const portrait = document.createElement('div');
            portrait.className = 'v3-evcard-portrait';
            portrait.textContent = !isUnlocked
              ? '封'
              : (pin.pinId.includes('ferryman') ? '渡' : (pin.pinId.includes('lantern') ? '燈' : '陳'));
            card.appendChild(portrait);
          } else if (pin.cardType === 'parchment') {
            const sketch = document.createElement('div');
            sketch.className = 'v3-evcard-ink-sketch';
            sketch.appendChild(buildCustomCardSvg(pin.cardType));
            card.appendChild(sketch);
          } else {
            card.appendChild(buildCustomCardSvg(pin.cardType));
          }

          const labelEl = document.createElement('div');
          labelEl.className = 'v3-evcard-label';
          labelEl.textContent = safeTitle;
          card.appendChild(labelEl);

          if (pin.cardType === 'parchment') {
            const stamp = document.createElement('span');
            stamp.className = 'v3-evcard-red-seal';
            stamp.textContent = isUnlocked ? '證' : '封';
            card.appendChild(stamp);
          }

          boardContainer.appendChild(card);
        }

        // Clue Detail Inspector & Retractable Threads Panel
        const inspector = document.createElement('aside');
        inspector.className = 'v3-casedesk-inspector';
        inspector.dataset.caseInspector = 'true';

        const inspHead = document.createElement('div');
        inspHead.className = 'v3-casedesk-inspector-head';
        inspHead.textContent = t('sys.case.inspector_title', 'Chi Tiết Manh Mối');
        inspector.appendChild(inspHead);

        const activePin = pins.find((p) => p.pinId === (inspectedPinId || selectedPinForClickLink)) || null;
        if (!activePin) {
          const hintP = document.createElement('p');
          hintP.className = 'v3-casedesk-inspector-detail';
          hintP.textContent = t(
            'sys.case.inspector_select_hint',
            'Chọn một thẻ chứng cứ để xem nguồn, thời điểm, chi tiết hoặc nối hai ghim đồng bằng chỉ chu sa.'
          );
          inspector.appendChild(hintP);
        } else {
          const unlocked = activePin.unlocked !== false;
          const pMeta = PIN_METADATA[activePin.pinId] || {};

          const artBox = document.createElement('div');
          artBox.className = 'v3-casedesk-inspector-art';
          if (unlocked && pMeta.artUrl) {
            artBox.style.backgroundImage = `url("${pMeta.artUrl}")`;
          } else {
            artBox.appendChild(buildCustomCardSvg(activePin.cardType));
          }
          inspector.appendChild(artBox);

          const typeKeyMap = {
            parchment: ['sys.case.card_type_parchment', 'Văn Thư'],
            relic_box: ['sys.case.card_type_relic_box', 'Di Vật'],
            witness: ['sys.case.card_type_witness', 'Lời Khai'],
            timeline_slip: ['sys.case.card_type_timeline_slip', 'Mốc Thời Gian'],
          };
          const [tKey, tFb] = typeKeyMap[activePin.cardType] || ['sys.case.card_type_parchment', 'Văn Thư'];

          const metaDiv = document.createElement('div');
          metaDiv.className = 'v3-casedesk-inspector-meta';

          const titleStrong = document.createElement('strong');
          titleStrong.textContent = unlocked
            ? t(activePin.titleKey, activePin.pinId)
            : t('sys.case.locked_clue_hidden', 'Chứng cứ chưa mở khóa');
          metaDiv.appendChild(titleStrong);

          const typeLine = document.createElement('div');
          typeLine.textContent = `${t('sys.case.inspector_type', 'Loại')}: ${t(tKey, tFb)}`;
          metaDiv.appendChild(typeLine);

          if (unlocked) {
            if (pMeta.sourceKey) {
              const srcLine = document.createElement('div');
              srcLine.textContent = `${t('sys.case.inspector_source', 'Nguồn')}: ${t(pMeta.sourceKey, pMeta.sourceKey)}`;
              metaDiv.appendChild(srcLine);
            }
            if (pMeta.timeKey) {
              const tmLine = document.createElement('div');
              tmLine.textContent = `${t('sys.case.inspector_time', 'Thời điểm')}: ${t(pMeta.timeKey, pMeta.timeKey)}`;
              metaDiv.appendChild(tmLine);
            }
          }
          inspector.appendChild(metaDiv);

          const detailP = document.createElement('p');
          detailP.className = 'v3-casedesk-inspector-detail';
          detailP.textContent = unlocked
            ? t(pMeta.detailKey || activePin.titleKey, '')
            : t('sys.case.inspector_locked_note', 'Chứng cứ này chưa được thu thập ngoài hiện trường.');
          inspector.appendChild(detailP);

          const pinActionBtn = document.createElement('button');
          pinActionBtn.type = 'button';
          pinActionBtn.className = 'v3-plaque-btn';
          pinActionBtn.dataset.action = 'inspector_toggle_pin_link';
          pinActionBtn.textContent = selectedPinForClickLink === activePin.pinId
            ? t('sys.case.btn_cancel_link', 'Bỏ Chọn Ghim')
            : t('sys.case.btn_link_selected', 'Chọn Ghim Để Nối Chỉ');
          pinActionBtn.addEventListener('click', () => {
            triggerPinClickOrKey(activePin);
          });
          inspector.appendChild(pinActionBtn);
        }

        // Woven threads list with reversible Retract button
        const lockedThreads = board?.lockedThreads || [];
        if (lockedThreads.length > 0) {
          const threadsWrap = document.createElement('div');
          threadsWrap.className = 'v3-casedesk-thread-list';
          threadsWrap.dataset.caseThreads = 'true';

          for (const th of lockedThreads) {
            const row = document.createElement('div');
            row.className = 'v3-casedesk-thread-row';
            row.dataset.threadLinkId = th.linkId || `${th.pinA}_${th.pinB}`;

            const txt = document.createElement('div');
            txt.textContent = th.summaryKey ? t(th.summaryKey) : `${th.pinA} <-> ${th.pinB}`;

            const retractBtn = document.createElement('button');
            retractBtn.type = 'button';
            retractBtn.className = 'v3-plaque-btn v3-casedesk-retract-btn';
            retractBtn.dataset.action = 'retract_thread';
            retractBtn.dataset.pinA = th.pinA;
            retractBtn.dataset.pinB = th.pinB;
            retractBtn.textContent = t('sys.case.btn_retract_link', 'Gỡ Chỉ Chu Sa');
            retractBtn.addEventListener('click', () => handleRetractThread(th.pinA, th.pinB));

            row.appendChild(txt);
            row.appendChild(retractBtn);
            threadsWrap.appendChild(row);
          }
          inspector.appendChild(threadsWrap);
        }

        layout.appendChild(boardContainer);
        layout.appendChild(inspector);
        stageBody.appendChild(layout);

        // Optional 12-Section Dossier Drawer overlay
        if (show12SectionsDrawer && caseFile) {
          const d12 = caseFile.getDossier12Sections();
          const drawer = document.createElement('aside');
          drawer.className = 'v3-dossier-12-drawer';
          drawer.dataset.dossier12 = 'true';

          const rows = [
            ['sys.case.sec01_identity', `${t(d12.identity.soulNameKey)} · ${t(d12.identity.betrothedNameKey)}`],
            ['sys.case.sec02_arrival', `${t(d12.arrivalContext.arrivalStateKey)} (${d12.arrivalContext.sevenDayRemaining}d)`],
            ['sys.case.sec03_persons', d12.relatedPersons.map((p) => `${t(p.nameKey)} (${p.trust})`).join(' | ')],
            ['sys.case.sec04_relics', `${d12.relics3D.filter((r) => r.discovered).length}/${d12.relics3D.length}`],
            ['sys.case.sec05_testimonies', `${d12.testimonies.length}`],
            ['sys.case.sec06_verified_events', `${d12.verifiedEvents.length}`],
            ['sys.case.sec07_open_questions', `${d12.openQuestions.filter((q) => !q.resolved).length}`],
            ['sys.case.sec08_contradictions', `${d12.contradictions.length}`],
            [
              'sys.case.sec09_hypotheses',
              d12.playerHypotheses.clusterSealed
                ? t('sys.case.cluster_sealed_badge', 'ĐÃ ĐÓNG ẤN CHU SA')
                : t('sys.ui.unlocked', 'Đang Mở'),
            ],
            ['sys.case.sec10_wish', t(d12.soulWishAndRequest.revealed ? d12.soulWishAndRequest.trueAttachmentRevealedKey : d12.soulWishAndRequest.surfaceRequestKey)],
            ['sys.case.sec11_stage', d12.investigationStage],
            ['sys.case.sec12_outcome', d12.finalOutcome.endingId || t('sys.case.unverified', 'Chưa xác minh')],
          ];

          for (const [secKey, valText] of rows) {
            const secEl = document.createElement('div');
            secEl.className = 'v3-dossier-12-item';
            secEl.dataset.dossierSection = secKey;
            secEl.textContent = `${t(secKey)}: ${valText}`;
            drawer.appendChild(secEl);
          }
          stageBody.appendChild(drawer);
        }
      };

      const renderWitnessesStage = () => {
        const grid = document.createElement('div');
        grid.className = 'v3-witness-stage-grid';

        const persons = caseFile?.relatedPersons || [];
        const trustLabel = t('sys.case.trust_label', 'Độ tin cậy');
        for (const p of persons) {
          const card = document.createElement('div');
          card.className = 'v3-witness-detail-card';

          const avatar = document.createElement('div');
          avatar.className = 'v3-witness-avatar';
          avatar.textContent = PORTRAIT_GLYPHS[p.portraitArchetype] || '魂';

          const title = document.createElement('div');
          title.className = 'v3-witness-name';
          title.textContent = `${t(p.nameKey)} · ${t(p.roleKey)}`;

          const trustLine = document.createElement('div');
          trustLine.className = 'v3-witness-trust';
          trustLine.textContent = `${trustLabel}: ${p.trust}/100 · ${t(p.attitudeKey)}`;

          card.appendChild(avatar);
          card.appendChild(title);
          card.appendChild(trustLine);

          const matchingTestimonies = (caseFile?.testimonies || []).filter((tm) => tm.speakerNpcId === p.npcId);
          for (const tm of matchingTestimonies) {
            const quoteBox = document.createElement('div');
            quoteBox.className = `v3-testimony-box is-${tm.reliability}`;
            quoteBox.dataset.reliability = tm.reliability;
            const badge = t(`sys.reliability.${tm.reliability}`, `[${tm.reliability}]`);
            quoteBox.textContent = `${badge} "${t(tm.quoteKey)}"`;
            card.appendChild(quoteBox);
          }

          grid.appendChild(card);
        }
        stageBody.appendChild(grid);
      };

      const renderRelics3DStage = () => {
        const harness = isTestHarnessActive();
        const relicsList = (caseFile?.relics3D && caseFile.relics3D.length > 0)
          ? caseFile.relics3D
          : [
              { relicId: 'relic_c0_hairpin', nameKey: 'nar.relic.c0_hairpin.name', descKey: 'nar.relic.c0_hairpin.desc', discovered: harness },
              { relicId: 'relic_c0_lantern', nameKey: 'nar.relic.c0_lantern.name', descKey: 'nar.relic.c0_lantern.desc', discovered: harness },
              { relicId: 'relic_c0_wet_letter', nameKey: 'nar.relic.c0_wet_letter.name', descKey: 'nar.relic.c0_wet_letter.desc', discovered: harness },
            ];

        if (!harness) {
          const curRelic = relicsList.find((r) => r.relicId === activeRelicId);
          if (!curRelic || curRelic.discovered !== true) {
            const firstDiscovered = relicsList.find((r) => r.discovered === true);
            if (firstDiscovered) {
              activeRelicId = firstDiscovered.relicId;
            }
          }
        }

        const activeDef = relicsList.find((r) => r.relicId === activeRelicId) || relicsList[0];
        const canMountActive = harness || Boolean(activeDef?.discovered);

        const camDir = router?.cameraDirector || kernel?.cameraDirector;
        let mountBlockedStatus = null;
        if (!canMountActive) {
          mountBlockedStatus = 'RELIC_NOT_DISCOVERED';
          deactivate3DOverride(router);
          setFeedback(
            t('gp.inv.feedback.relic_not_discovered', 'Di vật này chưa được tìm thấy ngoài hiện trường.'),
            'warn'
          );
        } else {
          if (camDir && !pushedRelicCam) {
            camDir.pushRig?.('RelicInspectionRig', { resetOrientation: true });
            pushedRelicCam = true;
          }
          if (relicRig && kernel?.setOverrideScene) {
            const mountRes = relicRig.mountRelic(activeRelicId);
            if (!mountRes.mounted) {
              mountBlockedStatus = mountRes.status;
              deactivate3DOverride(router);
              const fallbackMsg = mountRes.status === 'RELIC_NOT_DISCOVERED'
                ? 'Di vật này chưa được tìm thấy ngoài hiện trường.'
                : 'Vị khách còn dè dặt.';
              setFeedback(t(mountRes.messageKey, fallbackMsg), 'warn');
            } else {
              if (camDir && !prevCameraGetter) {
                prevCameraGetter = camDir.activeCamera;
                camDir.activeCamera = relicRig.camera;
                const w = (typeof window !== 'undefined' && window.innerWidth) || 1280;
                const h = (typeof window !== 'undefined' && window.innerHeight) || 720;
                relicRig.camera.aspect = Math.max(0.5, w / h);
                relicRig.camera.updateProjectionMatrix();
              }
              kernel.setOverrideScene(relicRig.scene, relicRig);
            }
          }
        }

        const rigLayout = document.createElement('div');
        rigLayout.className = 'v3-relic-rig-overlay';

        const selectorCol = document.createElement('div');
        selectorCol.className = 'v3-relic-selector-col';

        for (const r of relicsList) {
          const isDiscovered = harness || Boolean(r.discovered);
          const rBtn = document.createElement('button');
          rBtn.type = 'button';
          rBtn.className = `v3-plaque-btn${r.relicId === activeRelicId ? ' is-active' : ''}${!isDiscovered ? ' is-locked' : ''}`;
          rBtn.dataset.action = 'select_relic';
          rBtn.dataset.relicId = r.relicId;
          rBtn.dataset.discovered = String(isDiscovered);
          if (!isDiscovered) {
            rBtn.disabled = true;
            rBtn.textContent = `${t('sys.case.locked_clue_hidden', 'Chứng cứ chưa mở khóa')} · ${t(r.nameKey, r.relicId)}`;
          } else {
            rBtn.textContent = t(r.nameKey, r.relicId);
            rBtn.addEventListener('click', () => {
              activeRelicId = r.relicId;
              renderDesk();
            });
          }
          selectorCol.appendChild(rBtn);
        }
        rigLayout.appendChild(selectorCol);

        const viewportZone = document.createElement('div');
        viewportZone.className = 'v3-relic-3d-dragzone';
        viewportZone.dataset.relicViewport = 'true';

        if (mountBlockedStatus) {
          const lockNotice = document.createElement('div');
          lockNotice.className = 'v3-casedesk-compact-b2';
          lockNotice.dataset.relicLocked = mountBlockedStatus;
          lockNotice.textContent = mountBlockedStatus === 'RELIC_NOT_DISCOVERED'
            ? t('gp.inv.feedback.relic_not_discovered', 'Di vật này chưa được tìm thấy ngoài hiện trường.')
            : t('gp.inv.feedback.consent_required', 'Cần xin phép trước khi soi di vật riêng tư này.');
          viewportZone.appendChild(lockNotice);
          rigLayout.appendChild(viewportZone);
          stageBody.appendChild(rigLayout);
          return;
        }

        let draggingRelic = false;
        let lastX = 0;
        let lastY = 0;
        viewportZone.addEventListener('pointerdown', (ev) => {
          draggingRelic = true;
          lastX = ev.clientX || 0;
          lastY = ev.clientY || 0;
        });
        viewportZone.addEventListener('pointermove', (ev) => {
          if (!draggingRelic || !relicRig) return;
          const dx = (ev.clientX || 0) - lastX;
          const dy = (ev.clientY || 0) - lastY;
          lastX = ev.clientX || 0;
          lastY = ev.clientY || 0;
          const snap = relicRig.rotateRelic(dx, dy);
          updateHotspotReadout(snap);
        });
        viewportZone.addEventListener('pointerup', () => {
          draggingRelic = false;
        });
        rigLayout.appendChild(viewportZone);

        const controlCol = document.createElement('div');
        controlCol.className = 'v3-relic-controls-col';

        const descP = document.createElement('p');
        descP.className = 'v3-relic-desc';
        descP.textContent = t(activeDef?.descKey || 'nar.relic.c0_hairpin.desc');
        controlCol.appendChild(descP);

        const makeSlider = (labelKey, min, max, initial, dataAttr, onInput) => {
          const row = document.createElement('div');
          row.className = 'v3-relic-slider-row';
          const lbl = document.createElement('label');
          lbl.textContent = `${t(labelKey)}: ${initial}`;
          const input = document.createElement('input');
          input.type = 'range';
          input.min = String(min);
          input.max = String(max);
          input.value = String(initial);
          input.dataset.slider = dataAttr;
          input.addEventListener('input', () => {
            const val = Number(input.value);
            lbl.textContent = `${t(labelKey)}: ${val}`;
            onInput(val);
          });
          row.appendChild(lbl);
          row.appendChild(input);
          return row;
        };

        const hotspotListEl = document.createElement('div');
        hotspotListEl.className = 'v3-relic-hotspots-list';
        const hotspotNodesMap = new Map();
        let lastRakingFeedback = false;

        // Incremental hotspot updater: avoids full DOM rebuilds on slider/drag input!
        const updateHotspotReadout = (snap) => {
          if (!snap) return;
          if (snap.anyRakingAligned && !lastRakingFeedback) {
            setFeedback(t('sys.relic.raking_aligned', 'Ánh đèn nghiêng đã hắt nổi vết khắc ẩn!'), 'verified');
          }
          lastRakingFeedback = Boolean(snap.anyRakingAligned);
          if (snap.newlyUnlocked?.length > 0) {
            nd?.persistToSaveStore?.('auto');
          }

          for (const hs of snap.hotspots || []) {
            let entry = hotspotNodesMap.get(hs.hotspotId);
            if (!entry) {
              const item = document.createElement('div');
              item.dataset.hotspotId = hs.hotspotId;

              const head = document.createElement('div');
              head.className = 'v3-relic-hotspot-title';
              item.appendChild(head);

              const detail = document.createElement('p');
              detail.className = 'v3-relic-hotspot-detail';
              detail.style.display = 'none';
              item.appendChild(detail);

              hotspotListEl.appendChild(item);
              entry = { item, head, detail, discovered: null };
              hotspotNodesMap.set(hs.hotspotId, entry);
            }

            const isDisc = Boolean(hs.discovered);
            if (entry.discovered !== isDisc) {
              entry.discovered = isDisc;
              entry.item.className = `v3-relic-hotspot-card${isDisc ? ' is-discovered' : ''}`;
              entry.item.dataset.discovered = String(isDisc);
              entry.head.textContent = `${isDisc ? '● ' : '○ '}${t(hs.labelKey)}`;
              if (isDisc) {
                entry.detail.textContent = t(hs.detailKey);
                entry.detail.style.display = 'block';
              } else {
                entry.detail.style.display = 'none';
              }
            }
          }
        };

        controlCol.appendChild(
          makeSlider('sys.relic.lamp_azimuth', 0, 359, Math.round(relicRig?.lampAzimuthDeg ?? 32), 'lamp_azimuth', (az) => {
            const snap = relicRig?.setLampAngles?.(az, relicRig.lampElevationDeg);
            updateHotspotReadout(snap);
          })
        );
        controlCol.appendChild(
          makeSlider('sys.relic.lamp_elevation', -45, 75, Math.round(relicRig?.lampElevationDeg ?? 22), 'lamp_elevation', (el) => {
            const snap = relicRig?.setLampAngles?.(relicRig.lampAzimuthDeg, el);
            updateHotspotReadout(snap);
          })
        );
        controlCol.appendChild(
          makeSlider('sys.relic.zoom_label', 10, 100, Math.round((relicRig?.zoom ?? 0.5) * 100), 'relic_zoom', (zPct) => {
            const snap = relicRig?.setZoom?.(zPct / 100);
            updateHotspotReadout(snap);
          })
        );
        controlCol.appendChild(hotspotListEl);
        rigLayout.appendChild(controlCol);

        updateHotspotReadout(relicRig?.evaluateHotspots?.({ autoCommit: false }));
        stageBody.appendChild(rigLayout);
      };

      const renderTimelineAndDeductionStage = () => {
        const container = document.createElement('div');
        container.className = 'v3-timeline-surmise-stage';

        const tlBox = document.createElement('div');
        tlBox.className = 'v3-timeline-panel';

        const tlHeader = document.createElement('div');
        tlHeader.className = 'v3-timeline-header';
        const tlTitle = document.createElement('h4');
        tlTitle.className = 'v3-title-ink';
        tlTitle.textContent = t('gp.timeline.c0.lane_main', 'Dòng Thời Gian Tái Dựng');

        const tlBtnGroup = document.createElement('div');
        tlBtnGroup.style.display = 'flex';
        tlBtnGroup.style.gap = '6px';

        const verifyBtn = document.createElement('button');
        verifyBtn.type = 'button';
        verifyBtn.className = 'v3-plaque-btn';
        verifyBtn.dataset.action = 'verify_timeline';
        verifyBtn.textContent = t('sys.case.btn_verify_timeline', 'Đối Chiếu Trình Tự');
        verifyBtn.addEventListener('click', () => {
          const clueSet = caseFile?.discoveredClueSet || [];
          const res = timeline?.validateSequence?.(clueSet);
          if (res?.valid) {
            nd?.persistToSaveStore?.('auto');
            setFeedback(t(res.messageKey), 'verified');
          } else {
            const gentle = timeline?.getGentleHint?.('main', clueSet);
            const regionHint = gentle?.regionHintKey ? t(gentle.regionHintKey) : t('gp.loc.fengdu_ruined_eaves');
            const hintMsg = res?.guidingQuestionKey
              ? t(res.guidingQuestionKey)
              : (gentle?.hintKey
                  ? t(gentle.hintKey, null, { hintLocation: regionHint })
                  : t(res?.messageKey || 'gp.inv.feedback.insufficient_evidence', null, { hintLocation: regionHint }));
            setFeedback(hintMsg, res?.code === 'CONTRADICTION_DETECTED' ? 'contradiction' : 'warn');
          }
          renderDesk();
        });

        tlBtnGroup.appendChild(verifyBtn);
        tlHeader.appendChild(tlTitle);
        tlHeader.appendChild(tlBtnGroup);
        tlBox.appendChild(tlHeader);

        const trackRow = document.createElement('div');
        trackRow.className = 'v3-timeline-track-row';
        const placedIds = timeline?.placedSlots?.main || [];

        for (let idx = 0; idx < placedIds.length; idx++) {
          const nid = placedIds[idx];
          const node = nid ? timeline?.getNode?.(nid) : null;
          if (!node) continue;
          const isLockedAnchor = Number.isInteger(node.lockedSlotIndex);

          const card = document.createElement('div');
          card.className = `v3-tl-node is-${node.status}`;
          card.dataset.nodeId = node.nodeId;
          card.dataset.slotIndex = String(idx);
          card.dataset.status = node.status;

          const badge = document.createElement('div');
          badge.className = 'v3-tl-status-badge';
          badge.textContent = t(`sys.timeline.status.${node.status}`, `[${node.status}]`);

          const timeLbl = document.createElement('div');
          timeLbl.className = 'v3-tl-time-label';
          timeLbl.textContent = node.timeLabelKey ? t(node.timeLabelKey) : '';

          const titleLbl = document.createElement('div');
          titleLbl.className = 'v3-tl-node-title';
          titleLbl.textContent = t(node.titleKey);

          card.appendChild(badge);
          card.appendChild(timeLbl);
          card.appendChild(titleLbl);

          if (!isLockedAnchor) {
            const ctrlRow = document.createElement('div');
            ctrlRow.style.display = 'flex';
            ctrlRow.style.gap = '4px';
            ctrlRow.style.marginTop = '6px';
            ctrlRow.style.flexWrap = 'wrap';

            const leftNode = idx > 0 ? timeline?.getNode?.(placedIds[idx - 1]) : null;
            const leftLocked = idx === 0 || Number.isInteger(leftNode?.lockedSlotIndex);
            const leftBtn = document.createElement('button');
            leftBtn.type = 'button';
            leftBtn.className = 'v3-plaque-btn';
            leftBtn.dataset.action = 'move_timeline_left';
            leftBtn.dataset.slotIndex = String(idx);
            leftBtn.textContent = '←';
            leftBtn.disabled = leftLocked;
            leftBtn.addEventListener('click', (ev) => {
              ev.stopPropagation?.();
              if (timeline?.swapSlots?.('main', idx, idx - 1)) {
                nd?.persistToSaveStore?.('auto');
                renderDesk();
              }
            });

            const rightNode = idx < placedIds.length - 1 ? timeline?.getNode?.(placedIds[idx + 1]) : null;
            const rightLocked = idx >= placedIds.length - 1 || Number.isInteger(rightNode?.lockedSlotIndex);
            const rightBtn = document.createElement('button');
            rightBtn.type = 'button';
            rightBtn.className = 'v3-plaque-btn';
            rightBtn.dataset.action = 'move_timeline_right';
            rightBtn.dataset.slotIndex = String(idx);
            rightBtn.textContent = '→';
            rightBtn.disabled = rightLocked;
            rightBtn.addEventListener('click', (ev) => {
              ev.stopPropagation?.();
              if (timeline?.swapSlots?.('main', idx, idx + 1)) {
                nd?.persistToSaveStore?.('auto');
                renderDesk();
              }
            });

            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.className = 'v3-plaque-btn';
            removeBtn.dataset.action = 'remove_timeline_node';
            removeBtn.dataset.slotIndex = String(idx);
            removeBtn.textContent = '✕';
            removeBtn.addEventListener('click', (ev) => {
              ev.stopPropagation?.();
              if (timeline?.removeNode?.('main', idx)) {
                nd?.persistToSaveStore?.('auto');
                renderDesk();
              }
            });

            ctrlRow.appendChild(leftBtn);
            ctrlRow.appendChild(rightBtn);
            ctrlRow.appendChild(removeBtn);
            card.appendChild(ctrlRow);
          }

          if (node.status === 'MISSING_GAP' && node.guidingQuestionKey) {
            card.addEventListener('click', () => {
              setFeedback(t(node.guidingQuestionKey), 'warn');
            });
          }

          trackRow.appendChild(card);
        }
        tlBox.appendChild(trackRow);

        const unlockedCards = timeline?.getAvailableNodes?.(caseFile?.discoveredClueSet || []) || [];
        const unplacedCards = unlockedCards.filter((n) => !placedIds.includes(n.nodeId));
        if (unplacedCards.length > 0) {
          const trayWrap = document.createElement('div');
          trayWrap.className = 'v3-timeline-tray';
          trayWrap.dataset.timelineTray = 'true';
          trayWrap.style.display = 'flex';
          trayWrap.style.flexWrap = 'wrap';
          trayWrap.style.gap = '6px';
          trayWrap.style.marginTop = '8px';

          for (const uNode of unplacedCards) {
            const placeBtn = document.createElement('button');
            placeBtn.type = 'button';
            placeBtn.className = 'v3-plaque-btn';
            placeBtn.dataset.action = 'place_timeline_node';
            placeBtn.dataset.nodeId = uNode.nodeId;
            placeBtn.textContent = `+ ${t(uNode.titleKey, uNode.nodeId)}`;
            placeBtn.addEventListener('click', () => {
              const gapIdx = placedIds.findIndex((pid) => {
                if (pid === null) return true;
                const pNode = timeline?.getNode?.(pid);
                return pNode?.status === 'MISSING_GAP';
              });
              const targetIdx = gapIdx >= 0 ? gapIdx : null;
              if (timeline?.placeNode?.('main', targetIdx, uNode.nodeId)) {
                nd?.persistToSaveStore?.('auto');
                renderDesk();
              }
            });
            trayWrap.appendChild(placeBtn);
          }
          tlBox.appendChild(trayWrap);
        }

        container.appendChild(tlBox);

        const dedBox = document.createElement('div');
        dedBox.className = `v3-deduction-cluster-panel${showSurmiseModal ? ' is-highlighted' : ''}`;
        dedBox.dataset.deductionCluster = 'true';

        const dedHead = document.createElement('h4');
        dedHead.className = 'v3-title-ink';
        dedHead.textContent = t('sys.case.sec09_hypotheses', 'Khóa Cụm 3 Mệnh Đề Suy Luận');
        dedBox.appendChild(dedHead);

        const props = deduction?.propositions || [];
        for (const p of props) {
          const slotWrap = document.createElement('div');
          slotWrap.className = 'v3-deduction-slot';
          const prompt = document.createElement('div');
          prompt.className = 'v3-deduction-prompt';
          prompt.textContent = t(p.promptKey);
          slotWrap.appendChild(prompt);

          const optRow = document.createElement('div');
          optRow.className = 'v3-deduction-options';
          for (const opt of p.options) {
            const isSel = deduction?.selections?.[p.slotId] === opt.optionId;
            const oBtn = document.createElement('button');
            oBtn.type = 'button';
            oBtn.className = `v3-plaque-btn v3-deduction-opt${isSel ? ' is-selected' : ''}`;
            oBtn.dataset.action = 'select_proposition';
            oBtn.dataset.slotId = p.slotId;
            oBtn.dataset.optionId = opt.optionId;
            oBtn.textContent = t(opt.labelKey);
            oBtn.addEventListener('click', () => {
              deduction?.setProposition?.(p.slotId, opt.optionId);
              renderDesk();
            });
            optRow.appendChild(oBtn);
          }
          slotWrap.appendChild(optRow);
          dedBox.appendChild(slotWrap);
        }

        const sealBtn = document.createElement('button');
        sealBtn.type = 'button';
        sealBtn.className = 'v3-casedesk-seal-btn';
        sealBtn.dataset.action = 'seal_deduction_cluster';
        sealBtn.textContent = deduction?.isSealed
          ? t('sys.case.cluster_sealed_badge', 'ĐÃ ĐÓNG ẤN CHU SA XÁC NHẬN CỤM')
          : t('sys.case.btn_seal_cluster', 'Đóng Ấn Xác Nhận Cụm');
        sealBtn.addEventListener('click', () => {
          const res = deduction?.sealCluster?.({
            discoveredClues: caseFile?.discoveredClueSet || [],
            lockedLinkIds: board?.getLockedLinkIds?.() || [],
          });
          if (res?.sealed) {
            nd?.persistToSaveStore?.('auto');
            setFeedback(t(res.messageKey), 'verified');
          } else {
            nd?.persistToSaveStore?.('auto');
            const msg = res?.mengPoHintUnlocked && res?.mengPoHintKey
              ? `${t(res.messageKey)} · ${t(res.mengPoHintKey)}`
              : t(res?.messageKey || 'gp.inv.feedback.insufficient_evidence', null, {
                  hintLocation: t('gp.loc.fengdu_ruined_eaves'),
                });
            setFeedback(msg, res?.code === 'CONTRADICTION_DETECTED' ? 'contradiction' : 'warn');
          }
          renderDesk();
        });
        dedBox.appendChild(sealBtn);

        container.appendChild(dedBox);
        stageBody.appendChild(container);
      };

      const renderMemoryOverlayIfActive = () => {
        if (!memoryRec?.activeLevel) return false;

        const fragId = memoryRec.level1State?.fragmentId || '';
        const isCase16Fragment = typeof fragId === 'string' && fragId.startsWith('mem_b2_');
        if (!isCompactB2 && memoryRec.activeLevel === 1 && isCase16Fragment) {
          memoryRec.closeActiveMemory();
          return false;
        }
        if (isCompactB2) {
          if (memoryRec.activeLevel !== 1 || fragId !== 'mem_b2_twin_bells_red_cord') {
            return false;
          }
        }

        if (memoryRec.activeLevel === 1 && memoryRec.level1State) {
          const artUrl = memoryRec.level1State.artUrl || './assets/textures/art/mem_c0_l1_rainy_pier.webp';
          const l1 = document.createElement('div');
          l1.className = 'v3-memory-l1-parallax';
          l1.dataset.memoryLevel = '1';

          const layerBg = document.createElement('div');
          layerBg.className = 'v3-mem1-layer is-bg';
          layerBg.style.backgroundImage = `url("${artUrl}")`;

          const layerMid = document.createElement('div');
          layerMid.className = 'v3-mem1-layer is-mid';
          layerMid.style.backgroundImage = `url("${artUrl}")`;

          const layerFg = document.createElement('div');
          layerFg.className = 'v3-mem1-layer is-fg';

          l1.addEventListener('pointermove', (ev) => {
            const ox = ((ev.clientX || 640) / 1280 - 0.5) * 30;
            const oy = ((ev.clientY || 360) / 720 - 0.5) * 18;
            layerBg.style.transform = `scale(1.06) translate(${(-ox * 0.22).toFixed(1)}px, ${(-oy * 0.22).toFixed(1)}px)`;
            layerMid.style.transform = `scale(1.08) translate(${(ox * 0.48).toFixed(1)}px, ${(oy * 0.38).toFixed(1)}px)`;
            layerFg.style.transform = `translate(${(ox * 1.15).toFixed(1)}px, ${(oy * 0.92).toFixed(1)}px)`;
          });

          const footer = document.createElement('div');
          footer.className = 'v3-mem1-footer-overlay';

          const cap = document.createElement('p');
          cap.className = 'v3-mem-caption';
          cap.textContent = t(memoryRec.level1State.captionKey);

          const exitBtn = document.createElement('button');
          exitBtn.type = 'button';
          exitBtn.className = 'v3-close-seal';
          exitBtn.dataset.action = 'close_memory_overlay';
          exitBtn.textContent = t('sys.ui.close', 'Đóng');
          exitBtn.addEventListener('click', () => {
            memoryRec.closeActiveMemory();
            renderDesk();
          });

          footer.appendChild(cap);
          footer.appendChild(exitBtn);

          l1.appendChild(layerBg);
          l1.appendChild(layerMid);
          l1.appendChild(layerFg);
          l1.appendChild(footer);
          stageBody.appendChild(l1);
          return true;
        }

        if (memoryRec.activeLevel === 2 && memoryRec.activeDiorama) {
          const l2 = document.createElement('div');
          l2.className = 'v3-memory-l2-hud';
          l2.dataset.memoryLevel = '2';
          let truthShown = Boolean(memoryRec.activeDiorama.chuHanhGroup?.visible);
          l2.dataset.truthRevealed = String(truthShown);

          const cap = document.createElement('div');
          cap.className = 'v3-mem2-caption-box';
          cap.textContent = t(
            truthShown ? 'nar.memory.c0.l2_truth_caption' : 'nar.memory.c0.l2_subjective_caption'
          );
          l2.appendChild(cap);

          const btnRow = document.createElement('div');
          btnRow.className = 'v3-mem2-controls';

          if (!truthShown) {
            const peelBtn = document.createElement('button');
            peelBtn.type = 'button';
            peelBtn.className = 'v3-casedesk-seal-btn';
            peelBtn.dataset.action = 'peel_memory_mist';
            peelBtn.textContent = t('sys.memory.peel_mist_btn', 'Vén màn sương đen sau rặng liễu');
            peelBtn.addEventListener('click', () => {
              if (!isTestHarnessActive() && !caseFile?.playerHypotheses?.clusterSealed) {
                const blocked = memoryRec.peelMistInLevel2({ revealAll: false });
                setFeedback(
                  t(blocked?.hintKey || 'gp.inv.feedback.seal_cluster_first', 'Hãy nối chỉ chu sa và đóng ấn cụm 3 mệnh đề suy luận trước khi vén sương Ký Ức Cấp 2.'),
                  'warn'
                );
                return;
              }
              const res = memoryRec.peelMistInLevel2({ revealAll: true });
              // Incremental update without tearing down the active diorama!
              truthShown = Boolean(res?.truthRevealed || memoryRec.activeDiorama?.chuHanhGroup?.visible);
              l2.dataset.truthRevealed = String(truthShown);
              cap.textContent = t(
                truthShown ? 'nar.memory.c0.l2_truth_caption' : 'nar.memory.c0.l2_subjective_caption'
              );
              if (truthShown) {
                peelBtn.style.display = 'none';
              }
            });
            btnRow.appendChild(peelBtn);
          }

          const backBtn = document.createElement('button');
          backBtn.type = 'button';
          backBtn.className = 'v3-close-seal';
          backBtn.dataset.action = 'close_memory_overlay';
          backBtn.textContent = t('sys.ui.close', 'Đóng');
          backBtn.addEventListener('click', () => {
            memoryRec.closeActiveMemory();
            renderDesk();
          });
          btnRow.appendChild(backBtn);
          l2.appendChild(btnRow);

          stageBody.appendChild(l2);
          return true;
        }

        return false;
      };

      const renderDesk = () => {
        clearCleanup();
        stageBody.innerHTML = '';

        const is3DPassThrough =
          activeTab === 'RELICS' || (!isCompactB2 && memoryRec?.activeLevel === 2);
        desk.className = is3DPassThrough
          ? 'v3-casedesk-wood-board is-3d-passthrough'
          : 'v3-casedesk-wood-board';

        if (activeTab !== 'RELICS' && memoryRec?.activeLevel !== 2) {
          deactivate3DOverride(router);
        }

        closeBtn.textContent = t('sys.ui.close', 'Đóng');
        for (const b of tabBtns) {
          const tid = b.dataset.tab;
          b.textContent = tabLabelMap[tid]();
          b.className = `v3-casedesk-tab${tid === activeTab ? ' is-active' : ''}`;
        }

        if (dossier12Btn) dossier12Btn.textContent = t('sys.case.btn_12_sections', '12 Mục Hồ Sơ');
        if (mem1Btn) mem1Btn.textContent = t('sys.case.btn_memory_l1', 'Mảnh Ký Ức Cấp 1');
        if (mem2Btn) mem2Btn.textContent = t('sys.case.btn_memory_l2', 'Hiện Trường Mưa Cấp 2');
        if (surmiseBtn) surmiseBtn.textContent = t('sys.case.btn_surmise', 'SUY LUẬN');
        viewRelicBtn.textContent = t('sys.case.btn_view_relic', 'SOI DI VẬT');

        if (isCompactB2) {
          plaqueTitle.textContent = payload?.caseTitle || t('nar.story.b2.title', 'Ca 16 · Chiếc Chuông Của Chú Mèo');
          plaqueSub.textContent = t('sys.case.compact_b2_title', 'Ghi Chép Ngắn (Nhóm B2)');
        } else {
          plaqueTitle.textContent = payload?.caseTitle || t('nar.story.c0.title', 'Hồ Sơ C0: Người Con Gái Bên Bến Sông');
          const prog = board?.getProgress?.() || { linkedCount: 0, totalValidLinks: 5 };
          plaqueSub.textContent = t('sys.case.links_counter', `CHỈ CHU SA ĐÃ NỐI: ${prog.linkedCount} / ${prog.totalValidLinks || 5}`, {
            count: prog.linkedCount,
            total: prog.totalValidLinks || 5,
          });
        }

        renderOnboardingTip();

        bannerEl.textContent = feedbackBanner;
        bannerEl.className = `v3-casedesk-feedback is-${feedbackTone}${feedbackBanner ? ' is-visible' : ''}`;

        if (renderMemoryOverlayIfActive()) {
          return;
        }

        if (activeTab === 'CASE FILE') {
          if (isCompactB2) {
            renderCompactB2Stage();
          } else {
            renderEvidenceBoardStage();
          }
        } else if (activeTab === 'WITNESSES') {
          renderWitnessesStage();
        } else if (activeTab === 'RELICS') {
          renderRelics3DStage();
        } else {
          renderTimelineAndDeductionStage();
        }
      };

      renderDesk();

      if (kernel?.eventBus?.on) {
        localeUnsub = kernel.eventBus.on('i18n:locale-changed', renderDesk);
      }

      wrap.appendChild(desk);
      mountTarget.appendChild(wrap);
      deskWrapEl = wrap;
    },
    unmount() {
      clearCleanup();
      if (typeof localeUnsub === 'function') {
        localeUnsub();
        localeUnsub = null;
      }
      kernel?.narrativeDirector?.memoryReconstructor?.closeActiveMemory?.();
      deactivate3DOverride(activeRouter || uiRouter);
      activeRouter = null;
      if (deskWrapEl && deskWrapEl.parentNode) {
        deskWrapEl.parentNode.removeChild(deskWrapEl);
      }
      deskWrapEl = null;
    },
  };
}
