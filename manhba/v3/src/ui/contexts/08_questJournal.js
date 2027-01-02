/**
 * 08_questJournal (QUEST_JOURNAL - Sổ Sai Sự)
 * Thread-bound commission dossier rendering 12-field quests (Book 04 Section 1.3):
 * - Direction A Xuan-paper & ink lacquer aesthetic
 * - Filters: Active | Optional | Completed | Locked | Field Guide
 * - Live status & step progress derived strictly from NarrativeDirector (no fake progress)
 * - Separates Tier-1 atmospheric context (`nar.*`) from Tier-2 exact next-step objective (`gp.*`)
 * - Expandable non-spoiler checklist, [M] View on Map jump, and dismissible/recallable Field Guide tips
 */

export const JOURNAL_CONTEXT_ID = 'QUEST_JOURNAL';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/ui/contexts/08_questJournal',
  contextId: JOURNAL_CONTEXT_ID,
  phase: 'VS-M2 / VS-M6 / P2-2A',
  responsibility: '12-field Commission Journal (So Sai Su) with live status filters, checklist, Map link, and Field Guide',
});

const SETTINGS_STORAGE_KEY = 'TSQ-V3/settings';

const FALLBACK_QUESTS = [
  {
    questId: 'quest_c0_willow_pier',
    questTitle: 'nar.quest.c0.title',
    context: 'nar.quest.c0.context',
    activeObjective: 'gp.quest.c0.objective_active',
    progressFeedback: 'gp.quest.c0.feedback_progress',
    targetRegion: 'reg_06_wangchuan',
    subZone: 'wangchuan_main_pier',
    requiredActions: [
      'respond_lieu_nuong_pier_request',
      'salvage_and_inspect_silver_hairpin_3d',
      'salvage_and_verify_station_lantern_3d',
      'find_and_inspect_pried_wax_letter_3d',
      'link_red_threads_and_verify_timeline',
      'seal_three_proposition_cluster',
      'unlock_memory_level_2_slope_truth',
      'resolve_lieu_nuong_farewell',
    ],
    rewards: { underworldCoin: 35, merit: 12 },
    followUpHook: 'nar.quest.c0.followup',
  },
];

const FIELD_GUIDE_TIPS = Object.freeze([
  {
    tipId: 'journal_navigation',
    titleKey: 'sys.journal.tip_journal_title',
    titleFb: 'Sổ Sai Sự [J]',
    bodyKey: 'sys.journal.tip_journal_body',
    bodyFb: 'Lọc sai sự theo Đang Theo, Tùy Chọn, Hoàn Tất hoặc Chưa Mở, và bấm Xem Trên Bản Đồ [M] để đối chiếu địa giới.',
  },
  {
    tipId: 'case_desk_threads',
    titleKey: 'sys.case.tip_case_title',
    titleFb: 'Án Thư Chỉ Chu Sa & Đèn Dầu Nghiêng',
    bodyKey: 'sys.case.tip_case_body',
    bodyFb: 'Kéo hoặc bấm chọn giữa hai ghim đồng để nối chỉ chu sa, có thể gỡ chỉ để đối chiếu lại. Trong mục Di Vật 3D, xoay đèn dầu góc nghiêng để soi vết khắc ẩn.',
  },
  {
    tipId: 'map_fast_travel',
    titleKey: 'sys.map.tip_map_title',
    titleFb: 'Sa Bàn Địa Phủ & Dịch Chuyển Nhanh',
    bodyKey: 'sys.map.tip_map_body',
    bodyFb: 'Cần tự đi bộ qua đường nối thực tế lần đầu (PATH_06 ra Vong Xuyên, qua đò và PATH_05 lên Phong Đô) để mở khóa Dịch Chuyển Nhanh.',
  },
]);

const ACTION_LABEL_FALLBACKS = Object.freeze({
  brew_ginger_broth_at_cauldron: 'Sắc Canh Khương Hồn Huyết tại Trù Phòng',
  serve_thoi_hanh_west_table: 'Dâng canh tới bàn cửa sổ Tây cho Thôi Hành',
  assign_quiet_chamber_ninh_thien_hanh: 'Xếp Khách Phòng cho thư sinh Ninh Thiên Hành',
  kneel_let_tabby_sniff_sleeve: 'Hạ tay cho Mèo Vằn ngửi ống tay áo tại Tiền Đường',
  request_permission_soul_mirror_bell: 'Xin phép Mạnh Bà dùng Hồn Kính soi chuông đồng mẻ',
  inspect_bakery_low_sill_fengdu: 'Soi vết bột mì và bậu cửa thấp tại Phong Đô',
  speak_with_ba_ho_ha: 'Trò chuyện cùng Bà Hồ Hạ tại sạp bánh Phong Đô',
  choose_tabby_resting_place: 'Chọn nơi đặt chiếc đệm ấm đêm cuối cho Mèo Vằn',
  respond_lieu_nuong_pier_request: 'Trò chuyện với Liễu Nương tại bàn cửa sổ Tây',
  salvage_and_inspect_silver_hairpin_3d: 'Tìm và soi 3D Trâm Bạc Gãy ở Bến Đá Cũ',
  salvage_and_verify_station_lantern_3d: 'Vớt Đèn Trạm Dịch và tra mộc tại Tiệm Đèn Phong Đô',
  find_and_inspect_pried_wax_letter_3d: 'Soi Bức Thư Ướt Niêm Sáp Vỡ dưới mái hiên Phong Đô',
  link_red_threads_and_verify_timeline: 'Nối chỉ chu sa trên Án Thư và đối chiếu Dòng Thời Gian',
  seal_three_proposition_cluster: 'Đóng ấn cụm 3 mệnh đề suy luận',
  unlock_memory_level_2_slope_truth: 'Vén sương đen Ký Ức Cấp 2 sau rặng liễu',
  resolve_lieu_nuong_farewell: 'Trao sự thật và tiễn biệt Liễu Nương',
});

function readSettingsStorage() {
  try {
    const raw = globalThis.localStorage?.getItem?.(SETTINGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeSettingsPatch(patch) {
  try {
    const cur = readSettingsStorage();
    const next = { ...cur, ...patch };
    globalThis.localStorage?.setItem?.(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}

function evaluateQuestRuntime(q, nd) {
  const id = q.questId;
  if (q.locked === true || q.status === 'locked' || q.requiresCanonLock === true) {
    return { status: 'locked', stepDoneMap: {} };
  }

  if (!nd) {
    return {
      status: id === 'quest_c0_willow_pier' ? 'active' : 'optional',
      stepDoneMap: {},
    };
  }

  if (id === 'quest_a_daily_hospitality') {
    const g = nd.groupAState || {};
    const served = (g.thoiHanhServedCount || 0) > 0
      || Boolean(nd.storyContinuity?.worldFactsKnownByPlayer?.has?.('fact_a_served_thoi_hanh_ginger'));
    const ninhDone = Boolean(g.ninhChamberAssigned || g.ninhChoiceId);
    const completed = served && Boolean(g.ninhChamberAssigned);
    const active = !completed && (nd.activeQuestId === id || served || Boolean(g.thoiHanhVisits) || ninhDone);
    return {
      status: completed ? 'completed' : (active ? 'active' : 'optional'),
      stepDoneMap: {
        brew_ginger_broth_at_cauldron: served,
        serve_thoi_hanh_west_table: served,
        assign_quiet_chamber_ninh_thien_hanh: ninhDone,
      },
    };
  }

  if (id === 'quest_b2_case16_tabby_bell') {
    const c16 = nd.case16State || {};
    const completed = Boolean(c16.resolvedEndingId);
    const started = Boolean(
      c16.catSniffedSleeve || c16.bellMirrored || c16.bakerySillInspected || c16.metBaHoHa
    );
    const active = !completed && (nd.activeQuestId === id || started);
    return {
      status: completed ? 'completed' : (active ? 'active' : 'optional'),
      stepDoneMap: {
        kneel_let_tabby_sniff_sleeve: Boolean(c16.catSniffedSleeve),
        request_permission_soul_mirror_bell: Boolean(c16.bellMirrored),
        inspect_bakery_low_sill_fengdu: Boolean(c16.bakerySillInspected),
        speak_with_ba_ho_ha: Boolean(c16.metBaHoHa),
        choose_tabby_resting_place: Boolean(c16.resolvedEndingId),
      },
    };
  }

  if (id === 'quest_c0_willow_pier') {
    const f = nd.caseC0File || null;
    const completed = f?.investigationStage === 'RESOLVED';
    const linksCount = nd.evidenceBoard?.getProgress?.()?.linkedCount || 0;
    const sealed = Boolean(nd.deductionEngine?.isSealed);
    const l2 = Boolean(f?.unlockedMemoryLevels?.has?.(2));
    const stepDoneMap = {
      respond_lieu_nuong_pier_request: Boolean(f?.hasClue?.('clue_c0_claim_abandoned')),
      salvage_and_inspect_silver_hairpin_3d: Boolean(f?.hasClue?.('clue_c0_hairpin_engraving')),
      salvage_and_verify_station_lantern_3d: Boolean(f?.hasClue?.('clue_c0_station_lantern')),
      find_and_inspect_pried_wax_letter_3d: Boolean(f?.hasClue?.('clue_c0_wet_letter')),
      link_red_threads_and_verify_timeline: linksCount >= 3,
      seal_three_proposition_cluster: sealed,
      unlock_memory_level_2_slope_truth: l2,
      resolve_lieu_nuong_farewell: completed,
    };
    return {
      status: completed ? 'completed' : 'active',
      stepDoneMap,
    };
  }

  return {
    status: nd.activeQuestId === id ? 'active' : 'optional',
    stepDoneMap: {},
  };
}

export function createQuestJournalContext({ kernel, i18n, uiRouter } = {}) {
  let dossierEl = null;
  let unsubs = [];
  let localDismissedTips = new Set();

  const getI18n = () => i18n || kernel?.i18n || null;
  const t = (key, fb = null, params = null) => getI18n()?.t?.(key, fb ?? key, params) || fb || key;

  const getDismissedTipSet = () => {
    const settings = readSettingsStorage();
    const persisted = Array.isArray(settings.onboardingDismissed) ? settings.onboardingDismissed : [];
    const combined = new Set([...localDismissedTips, ...persisted]);
    return combined;
  };

  const dismissTip = (tipId) => {
    localDismissedTips.add(tipId);
    const cur = getDismissedTipSet();
    cur.add(tipId);
    writeSettingsPatch({ onboardingDismissed: Array.from(cur) });
  };

  const resetAllTips = () => {
    localDismissedTips.clear();
    writeSettingsPatch({ onboardingDismissed: [] });
  };

  return {
    id: JOURNAL_CONTEXT_ID,
    cameraRig: null,
    lockPlayerMovement: true,
    timeScale: 0.0,
    freezeMainWorldPass: true,
    mount(payload = null, router = uiRouter) {
      const mountTarget = router?.rootElement;
      if (!mountTarget) return;

      for (const u of unsubs) u?.();
      unsubs = [];

      const nd = kernel?.narrativeDirector || null;
      const rawQuests = Array.isArray(nd?.quests) && nd.quests.length > 0 ? nd.quests : FALLBACK_QUESTS;

      let activeFilter = payload?.filter || 'active';
      let selectedQuestId = payload?.questId || nd?.activeQuestId || rawQuests[0]?.questId || 'quest_c0_willow_pier';
      let checklistExpanded = Boolean(payload?.expandChecklist);

      const dossier = document.createElement('section');
      dossier.className = 'v3-scroll-panel v3-journal-dossier v3-interactive';
      dossier.dataset.contextId = JOURNAL_CONTEXT_ID;

      const header = document.createElement('div');
      header.className = 'v3-journal-header';

      const headerLeft = document.createElement('div');
      headerLeft.className = 'v3-journal-header-left';

      const bindingMark = document.createElement('span');
      bindingMark.className = 'v3-journal-binding-mark';
      bindingMark.textContent = '簿';
      if (typeof bindingMark.setAttribute === 'function') {
        bindingMark.setAttribute('aria-hidden', 'true');
      }

      const title = document.createElement('h3');
      title.className = 'v3-title-ink';

      headerLeft.appendChild(bindingMark);
      headerLeft.appendChild(title);

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'v3-close-seal';
      closeBtn.dataset.action = 'close_journal';
      closeBtn.addEventListener('click', () => router?.pop?.());

      header.appendChild(headerLeft);
      header.appendChild(closeBtn);
      dossier.appendChild(header);

      const filterBar = document.createElement('div');
      filterBar.className = 'v3-journal-filter-bar';
      dossier.appendChild(filterBar);

      const questTabRow = document.createElement('div');
      questTabRow.className = 'v3-journal-quest-tabs';
      dossier.appendChild(questTabRow);

      const divider = document.createElement('div');
      divider.className = 'v3-ledger-divider';
      dossier.appendChild(divider);

      const bodyScroll = document.createElement('div');
      bodyScroll.className = 'v3-journal-body-scroll';
      dossier.appendChild(bodyScroll);

      const renderJournal = () => {
        title.textContent = payload?.title || t('sys.journal.title', 'Sổ Sai Sự Tam Sinh Quán');
        closeBtn.textContent = t('sys.ui.close', 'Đóng');

        const evaluated = rawQuests.map((q) => {
          const ev = evaluateQuestRuntime(q, nd);
          return { quest: q, ...ev };
        });

        const counts = {
          active: evaluated.filter((e) => e.status === 'active').length,
          optional: evaluated.filter((e) => e.status === 'optional').length,
          completed: evaluated.filter((e) => e.status === 'completed').length,
          locked: evaluated.filter((e) => e.status === 'locked').length,
        };

        const filterDefs = [
          { id: 'active', key: 'sys.journal.tab_active', fb: 'Đang Theo', count: counts.active },
          { id: 'optional', key: 'sys.journal.tab_optional', fb: 'Tùy Chọn', count: counts.optional },
          { id: 'completed', key: 'sys.journal.tab_completed', fb: 'Hoàn Tất', count: counts.completed },
          { id: 'locked', key: 'sys.journal.tab_locked', fb: 'Chưa Mở', count: counts.locked },
          { id: 'guide', key: 'sys.journal.tab_guide', fb: 'Chỉ Dẫn', count: FIELD_GUIDE_TIPS.length },
        ];

        filterBar.innerHTML = '';
        for (const f of filterDefs) {
          const fBtn = document.createElement('button');
          fBtn.type = 'button';
          fBtn.className = `v3-ink-tab v3-journal-filter-tab${activeFilter === f.id ? ' is-active' : ''}`;
          fBtn.dataset.action = 'filter_journal';
          fBtn.dataset.filter = f.id;
          fBtn.textContent = `${t(f.key, f.fb)} `;
          const pill = document.createElement('span');
          pill.className = 'v3-journal-count-pill';
          pill.textContent = String(f.count);
          fBtn.appendChild(pill);
          fBtn.addEventListener('click', () => {
            activeFilter = f.id;
            if (activeFilter !== 'guide') {
              const matching = evaluated.filter((e) => e.status === activeFilter);
              if (matching.length > 0 && !matching.some((e) => e.quest.questId === selectedQuestId)) {
                selectedQuestId = matching[0].quest.questId;
              }
            }
            renderJournal();
          });
          filterBar.appendChild(fBtn);
        }

        questTabRow.innerHTML = '';
        bodyScroll.innerHTML = '';

        // Contextual first-time onboarding tip banner (dismissible, non-blocking)
        const dismissed = getDismissedTipSet();
        if (activeFilter !== 'guide' && !dismissed.has('journal_navigation')) {
          const tip = FIELD_GUIDE_TIPS[0];
          const tipBanner = document.createElement('div');
          tipBanner.className = 'v3-onboarding-tip';
          tipBanner.dataset.onboardingTip = tip.tipId;

          const tipText = document.createElement('div');
          const strongTitle = document.createElement('strong');
          strongTitle.textContent = `${t('sys.onboarding.tip_title', 'Gợi Ý Thao Tác')} · ${t(tip.titleKey, tip.titleFb)}: `;
          const spanBody = document.createElement('span');
          spanBody.textContent = t(tip.bodyKey, tip.bodyFb);
          tipText.appendChild(strongTitle);
          tipText.appendChild(spanBody);

          const dismissBtn = document.createElement('button');
          dismissBtn.type = 'button';
          dismissBtn.className = 'v3-onboarding-tip-dismiss';
          dismissBtn.dataset.action = 'dismiss_journal_tip';
          dismissBtn.textContent = t('sys.ui.dismiss', 'Đã Hiểu');
          dismissBtn.addEventListener('click', () => {
            dismissTip(tip.tipId);
            renderJournal();
          });

          tipBanner.appendChild(tipText);
          tipBanner.appendChild(dismissBtn);
          bodyScroll.appendChild(tipBanner);
        }

        // Welcome Counter Tally Summary (if opened via Counter interactable)
        if (payload?.lore && Array.isArray(payload?.steps) && activeFilter !== 'guide') {
          const tallyBanner = document.createElement('div');
          tallyBanner.className = 'v3-journal-tally-banner';
          tallyBanner.dataset.welcomeTally = 'true';
          tallyBanner.textContent = payload.lore;
          if (payload.steps.length > 0) {
            const stepUl = document.createElement('ul');
            stepUl.className = 'v3-journal-tally-steps';
            for (const st of payload.steps) {
              const li = document.createElement('li');
              li.textContent = st;
              stepUl.appendChild(li);
            }
            tallyBanner.appendChild(stepUl);
          }
          bodyScroll.appendChild(tallyBanner);
        }

        if (activeFilter === 'guide') {
          questTabRow.style.display = 'none';
          const guidePanel = document.createElement('div');
          guidePanel.className = 'v3-journal-guide-panel';
          guidePanel.dataset.journalGuide = 'true';

          const gHead = document.createElement('div');
          gHead.className = 'v3-journal-guide-header';

          const gIntro = document.createElement('p');
          gIntro.className = 'v3-journal-guide-intro';
          gIntro.textContent = t(
            'sys.journal.guide_intro',
            'Xem lại chỉ dẫn thao tác tại Tam Sinh Quán mà không tiết lộ cốt truyện.'
          );

          const resetBtn = document.createElement('button');
          resetBtn.type = 'button';
          resetBtn.className = 'v3-ink-tab';
          resetBtn.dataset.action = 'reset_onboarding_tips';
          resetBtn.textContent = t('sys.journal.guide_reset_tips', 'Khôi Phục Mẹo Đã Ẩn');
          resetBtn.addEventListener('click', () => {
            resetAllTips();
            renderJournal();
          });

          gHead.appendChild(gIntro);
          gHead.appendChild(resetBtn);
          guidePanel.appendChild(gHead);

          const gList = document.createElement('div');
          gList.className = 'v3-journal-guide-list';
          for (const tip of FIELD_GUIDE_TIPS) {
            const card = document.createElement('div');
            card.className = 'v3-journal-guide-card';
            card.dataset.guideTipId = tip.tipId;

            const cTitle = document.createElement('div');
            cTitle.className = 'v3-journal-guide-card-title';
            cTitle.textContent = t(tip.titleKey, tip.titleFb);

            const cBody = document.createElement('p');
            cBody.className = 'v3-journal-guide-card-body';
            cBody.textContent = t(tip.bodyKey, tip.bodyFb);

            const stateTag = document.createElement('span');
            stateTag.className = 'v3-journal-status-badge';
            stateTag.textContent = dismissed.has(tip.tipId)
              ? t('sys.ui.dismiss', 'Đã Hiểu')
              : t('sys.ui.field_guide', 'Cẩm Nang Quán');

            card.appendChild(cTitle);
            card.appendChild(cBody);
            card.appendChild(stateTag);
            gList.appendChild(card);
          }
          guidePanel.appendChild(gList);
          bodyScroll.appendChild(guidePanel);
          return;
        }

        const filteredEntries = evaluated.filter((e) => e.status === activeFilter);
        questTabRow.style.display = filteredEntries.length > 0 ? 'flex' : 'none';

        if (filteredEntries.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'v3-empty-state';
          empty.dataset.journalEmpty = 'true';
          empty.textContent = t('sys.journal.empty_tab', 'Hiện chưa có sai sự nào trong mục này.');
          bodyScroll.appendChild(empty);
          return;
        }

        if (!filteredEntries.some((e) => e.quest.questId === selectedQuestId)) {
          selectedQuestId = filteredEntries[0].quest.questId;
        }

        for (const entry of filteredEntries) {
          const q = entry.quest;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `v3-ink-tab v3-journal-quest-tab${q.questId === selectedQuestId ? ' is-active' : ''}`;
          btn.dataset.questId = q.questId;
          btn.textContent = t(q.questTitle, q.questId);
          btn.addEventListener('click', () => {
            selectedQuestId = q.questId;
            if (nd) nd.activeQuestId = q.questId;
            renderJournal();
          });
          questTabRow.appendChild(btn);
        }

        const selectedEntry = filteredEntries.find((e) => e.quest.questId === selectedQuestId) || filteredEntries[0];
        const q = selectedEntry.quest;

        const split = document.createElement('div');
        split.className = 'v3-journal-split';

        // Column 1: Tier-1 Atmospheric Lore (`nar.*`)
        const loreCol = document.createElement('div');
        loreCol.className = 'v3-journal-col';

        const loreHead = document.createElement('h4');
        loreHead.className = 'v3-journal-section-label';
        loreHead.textContent = t('sys.journal.tier1_context', 'Ghi Chép Tình Huống (Tầng 1)');

        const statusBadge = document.createElement('span');
        statusBadge.className = `v3-journal-status-badge is-${selectedEntry.status}`;
        statusBadge.dataset.questStatus = selectedEntry.status;
        const statusTextMap = {
          active: t('sys.journal.tab_active', 'Đang Theo'),
          optional: t('sys.journal.tab_optional', 'Tùy Chọn'),
          completed: t('sys.journal.tab_completed', 'Hoàn Tất'),
          locked: t('sys.journal.tab_locked', 'Chưa Mở'),
        };
        statusBadge.textContent = statusTextMap[selectedEntry.status] || selectedEntry.status;

        const qTitle = document.createElement('div');
        qTitle.className = 'v3-journal-quest-name';
        qTitle.textContent = t(q.questTitle, q.questId);

        const loreBody = document.createElement('p');
        loreBody.className = 'v3-journal-prose';
        loreBody.textContent = selectedEntry.status === 'locked'
          ? t('sys.case.locked_clue_hidden', 'Chứng cứ chưa mở khóa')
          : t(q.context);

        loreCol.appendChild(loreHead);
        loreCol.appendChild(statusBadge);
        loreCol.appendChild(qTitle);
        loreCol.appendChild(loreBody);

        if (selectedEntry.status !== 'locked' && q.followUpHook) {
          const followBody = document.createElement('p');
          followBody.className = 'v3-journal-followup';
          followBody.textContent = t(q.followUpHook);
          loreCol.appendChild(followBody);
        }

        // Column 2: Tier-2 Actionable Objective (`gp.*`), Region + Map Button, Checklist, Rewards
        const stepCol = document.createElement('div');
        stepCol.className = 'v3-journal-col';

        const stepHead = document.createElement('h4');
        stepHead.className = 'v3-journal-section-label';
        stepHead.textContent = t('sys.journal.tier2_objective', 'Bước Tiếp Theo Rõ Nghĩa (Tầng 2)');

        const metaRow = document.createElement('div');
        metaRow.className = 'v3-journal-meta-row';

        const locTag = document.createElement('div');
        locTag.className = 'v3-journal-loc-chip';
        const regionLabel = t(q.targetRegion, q.targetRegion || 'reg_11_inn');
        const subZoneLabel = q.subZone ? t(q.subZone, q.subZone) : '';
        locTag.textContent = subZoneLabel ? `${regionLabel} · ${subZoneLabel}` : regionLabel;
        metaRow.appendChild(locTag);

        if (q.targetRegion && selectedEntry.status !== 'locked') {
          const mapBtn = document.createElement('button');
          mapBtn.type = 'button';
          mapBtn.className = 'v3-plaque-btn v3-journal-map-btn';
          mapBtn.dataset.action = 'view_on_map';
          mapBtn.dataset.targetRegion = q.targetRegion;
          mapBtn.textContent = t('sys.journal.btn_view_map', 'Xem Trên Bản Đồ [M]');
          mapBtn.addEventListener('click', () => {
            router?.replace?.('WORLD_AND_ESTATE_MAP', { selectedRealmId: q.targetRegion })?.catch?.(() => {});
          });
          metaRow.appendChild(mapBtn);
        }

        const objBox = document.createElement('div');
        objBox.className = 'v3-journal-active-objective';
        objBox.dataset.tier = 'gp';
        objBox.textContent = selectedEntry.status === 'locked'
          ? t('sys.ui.locked', 'Đang Khóa')
          : t(q.activeObjective);

        stepCol.appendChild(stepHead);
        stepCol.appendChild(metaRow);
        stepCol.appendChild(objBox);

        if (selectedEntry.status !== 'locked' && q.progressFeedback) {
          const progressBox = document.createElement('p');
          progressBox.className = 'v3-journal-progress-hint';
          progressBox.textContent = t(q.progressFeedback);
          stepCol.appendChild(progressBox);
        }

        // Expandable step checklist without spoilers
        const steps = Array.isArray(q.requiredActions) ? q.requiredActions : [];
        if (steps.length > 0 && selectedEntry.status !== 'locked') {
          const clWrap = document.createElement('div');
          clWrap.className = 'v3-journal-checklist-wrap';

          const doneCount = steps.filter((s) => Boolean(selectedEntry.stepDoneMap[s])).length;
          const toggleBtn = document.createElement('button');
          toggleBtn.type = 'button';
          toggleBtn.className = 'v3-journal-checklist-toggle';
          toggleBtn.dataset.action = 'toggle_quest_checklist';
          toggleBtn.textContent = `${t('sys.journal.steps_header', 'Các Bước Tiến Hành')} (${doneCount}/${steps.length}) ${checklistExpanded ? '▾' : '▸'}`;
          toggleBtn.addEventListener('click', () => {
            checklistExpanded = !checklistExpanded;
            renderJournal();
          });
          clWrap.appendChild(toggleBtn);

          if (checklistExpanded) {
            const ul = document.createElement('ul');
            ul.className = 'v3-journal-checklist';
            ul.dataset.questChecklist = 'true';
            for (const stepKey of steps) {
              const li = document.createElement('li');
              const isDone = Boolean(selectedEntry.stepDoneMap[stepKey]);
              if (isDone) li.className = 'is-done';
              const stepText = t(`gp.quest.step.${stepKey}`, ACTION_LABEL_FALLBACKS[stepKey] || stepKey);
              li.textContent = `${isDone ? '●' : '○'} ${stepText}`;
              ul.appendChild(li);
            }
            clWrap.appendChild(ul);
          }
          stepCol.appendChild(clWrap);
        }

        const rewardLine = document.createElement('div');
        rewardLine.className = 'v3-journal-reward-bar';
        const rw = q.rewards || {};
        rewardLine.textContent = `${t('sys.journal.rewards_header', 'Thưởng Hoàn Tất')}: +${rw.underworldCoin ?? 0} ${t('currency_underworld_coin', 'Âm Tiền')} · +${rw.merit ?? 0} ${t('currency_merit', 'Công Đức')}`;
        stepCol.appendChild(rewardLine);

        split.appendChild(loreCol);
        split.appendChild(stepCol);
        bodyScroll.appendChild(split);
      };

      renderJournal();

      const bus = kernel?.eventBus;
      if (bus && typeof bus.on === 'function') {
        unsubs.push(
          bus.on('i18n:locale-changed', renderJournal),
          bus.on('narrative:objective-updated', renderJournal)
        );
      }

      mountTarget.appendChild(dossier);
      dossierEl = dossier;
    },
    unmount() {
      for (const u of unsubs) u?.();
      unsubs = [];
      if (dossierEl && dossierEl.parentNode) {
        dossierEl.parentNode.removeChild(dossierEl);
      }
      dossierEl = null;
    },
  };
}
