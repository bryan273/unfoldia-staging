/**
 * 10_renovation (RENOVATION_STUDIO)
 * Flagship 3D isometric spatial studio ("Muc Co, Anh Ngoc, Den Hon"):
 * - >= 80% clear 3D viewport on 1280x720 (slim topbar, right compact estimate card, slim bottom dock)
 * - Single source of truth currency & materials from InnSimulation (zero 120/8 fake fallback!)
 * - Cached OffscreenBaker thumbnails (or clean inline SVG fallback, zero new WebGLRenderer)
 * - Real RenovationController actions: select, place, rotate 15°/1°, remove, material variant,
 *   Undo/Redo (live counts), Save Layout, interior themes, stage upgrades, & Exit Studio cleanup
 * - Dismissible spoiler-free onboarding tip & incremental DOM updates
 */

import { listCatalogByCategory, getCatalogItem } from '../../inn/FurnitureCatalog.js';
import { CONSTRUCTION_PROJECTS } from '../../inn/ConstructionManager.js';

export const RENOVATION_CONTEXT_ID = 'RENOVATION_STUDIO';
const SETTINGS_STORAGE_KEY = 'TSQ-V3/settings';
let _renoTipDismissedMem = false;

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/ui/contexts/10_renovation',
  contextId: RENOVATION_CONTEXT_ID,
  phase: 'VS-M3 / P2-2C',
  responsibility: 'Iso renovation studio HUD, single-source-of-truth balances, thumbnails, and >= 80% clear viewport',
});

const TOOLBAR_ACTIONS = Object.freeze([
  { id: 'rotate', nameKey: 'reno_tool_rotate', fallback: 'Rotate 15°', shift: false },
  { id: 'rotate', nameKey: 'sys.reno.tool_rotate_fine', fallback: 'Rotate 1°', shift: true, btnId: 'rotate_fine' },
  { id: 'material', nameKey: 'reno_tool_material', fallback: 'Material', shift: false },
  { id: 'remove', nameKey: 'sys.reno.tool_remove', fallback: 'Remove', shift: false },
  { id: 'undo', nameKey: 'reno_tool_undo', fallback: 'Undo', shift: false },
  { id: 'redo', nameKey: 'reno_tool_redo', fallback: 'Redo', shift: false },
  { id: 'save', nameKey: 'reno_tool_save', fallback: 'Save Layout', shift: false },
]);

const CATALOG_TABS = Object.freeze([
  { id: 'architecture', catalogCategory: 'architecture', nameKey: 'reno_cat_architecture', fallback: 'Architecture' },
  { id: 'furnishings', catalogCategory: 'furnishings', nameKey: 'reno_cat_furnishings', fallback: 'Furnishings' },
  { id: 'lighting', catalogCategory: 'lanterns', nameKey: 'reno_cat_lighting', fallback: 'Lighting' },
  { id: 'decor', catalogCategory: 'flora', nameKey: 'reno_cat_decor', fallback: 'Decor' },
]);

const INTERIOR_THEMES = Object.freeze([
  { id: 'imperial_classic', nameKey: 'reno_theme_imperial_classic', fallback: 'Imperial Classic', swatch: '#8C231E' },
  { id: 'scholar_elegant', nameKey: 'reno_theme_scholar_elegant', fallback: 'Scholar Elegant', swatch: '#A8845A' },
  { id: 'spirit_mystic', nameKey: 'reno_theme_spirit_mystic', fallback: 'Spirit Mystic', swatch: '#3CA69B' },
  { id: 'warm_garden', nameKey: 'reno_theme_warm_garden', fallback: 'Warm Garden', swatch: '#EFE4D2' },
]);

const STAGE_LEVELS = Object.freeze([1, 2, 3, 4]);

const MATERIAL_LABELS = Object.freeze({
  agedTimber: { key: 'reno_mat_aged_timber', fb: 'Timber' },
  bluestone: { key: 'reno_mat_bluestone', fb: 'Stone' },
  celadonTile: { key: 'reno_mat_celadon_tile', fb: 'Tile' },
  spiritSilk: { key: 'reno_mat_spirit_silk', fb: 'Silk' },
});

function isRenoTipDismissed() {
  if (_renoTipDismissedMem) return true;
  try {
    const raw = globalThis.localStorage?.getItem?.(SETTINGS_STORAGE_KEY);
    if (!raw) return false;
    return Boolean(JSON.parse(raw)?.dismissedTips?.renovation);
  } catch {
    return false;
  }
}

function persistRenoTipDismissed() {
  _renoTipDismissedMem = true;
  try {
    const ls = globalThis.localStorage;
    if (!ls || typeof ls.getItem !== 'function' || typeof ls.setItem !== 'function') return;
    const raw = ls.getItem(SETTINGS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const next = (parsed && typeof parsed === 'object') ? parsed : {};
    next.dismissedTips = { ...(next.dismissedTips || {}), renovation: true };
    ls.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function resetRenoTipForTest() {
  _renoTipDismissedMem = false;
}

function resolveItemsForTab(tabId) {
  const tab = CATALOG_TABS.find((c) => c.id === tabId) || CATALOG_TABS[1];
  const byCatalogCat = listCatalogByCategory(tab.catalogCategory);
  if (tab.id === 'decor') {
    const tableware = listCatalogByCategory('furnishings').filter((i) => i.id === 'bo_tra_ngoc');
    return [...byCatalogCat, ...tableware];
  }
  return byCatalogCat;
}

function createFurnitureThumb(item, renoCtrl, themeId) {
  try {
    const baked = renoCtrl?.bakeCatalogThumbnail?.(item.id, themeId);
    if (baked?.dataUrl) {
      const img = document.createElement('img');
      img.className = 'v3-reno-item-thumb';
      img.src = baked.dataUrl;
      img.alt = '';
      return img;
    }
  } catch {
    // Fall back to lightweight SVG icon
  }

  const makeFallback = () => {
    const glyph = document.createElement('span');
    glyph.className = 'v3-reno-item-glyph';
    glyph.textContent = item.category === 'lanterns' ? '燈' : item.category === 'flora' ? '兰' : '器';
    return glyph;
  };

  if (typeof document === 'undefined' || typeof document.createElementNS !== 'function') {
    return makeFallback();
  }

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  if (!svg || typeof svg.setAttribute !== 'function' || typeof svg.appendChild !== 'function') {
    return makeFallback();
  }
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'v3-reno-item-svg');
  svg.setAttribute('aria-hidden', 'true');

  const add = (tag, attrs) => {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    svg.appendChild(el);
  };

  if (item.category === 'lanterns') {
    add('ellipse', { cx: 12, cy: 12, rx: 5.5, ry: 6.5, fill: 'rgba(217, 155, 78, 0.25)', stroke: '#f3cf8d', 'stroke-width': 1.3 });
    add('path', { d: 'M9 5.5 H15 M9 18.5 H15', stroke: '#d99b4e', 'stroke-width': 1.4, 'stroke-linecap': 'round' });
  } else if (item.category === 'flora') {
    add('path', { d: 'M8 15 H16 L15 20 H9 Z', fill: 'rgba(127, 168, 155, 0.35)', stroke: '#9fc7ba', 'stroke-width': 1.2 });
    add('path', { d: 'M12 15 V6 M12 11 C9 9, 8 7, 10 5 M12 11 C15 9, 16 7, 14 5', fill: 'none', stroke: '#7fa89b', 'stroke-width': 1.4, 'stroke-linecap': 'round' });
  } else if (item.category === 'architecture') {
    add('rect', { x: 4, y: 6, width: 16, height: 13, rx: 1, fill: 'rgba(182, 141, 76, 0.22)', stroke: '#efe0c2', 'stroke-width': 1.3 });
    add('path', { d: 'M9.3 6 V19 M14.7 6 V19', stroke: '#d99b4e', 'stroke-width': 1.1 });
  } else {
    add('rect', { x: 5, y: 7, width: 14, height: 10, rx: 1.2, fill: 'rgba(182, 141, 76, 0.24)', stroke: '#efe0c2', 'stroke-width': 1.3 });
    add('path', { d: 'M7 17 V20 M17 17 V20', stroke: '#d99b4e', 'stroke-width': 1.4, 'stroke-linecap': 'round' });
  }
  return svg;
}

export function createRenovationContext({ kernel, i18n, uiRouter } = {}) {
  let rootWrap = null;
  let unsubs = [];
  let activeRenoCtrl = null;

  const getI18n = () => i18n || kernel?.i18n || null;
  const t = (key, fb = null, params = null) => getI18n()?.t?.(key, fb ?? key, params) || fb || key;

  return {
    id: RENOVATION_CONTEXT_ID,
    cameraRig: 'RenovationFreeIsoRig',
    lockPlayerMovement: true,
    timeScale: 0.0,
    freezeMainWorldPass: false,
    mount(payload = null, router = uiRouter) {
      const mountTarget = router?.rootElement;
      if (!mountTarget) return;

      const getRenoCtrl = () =>
        payload?.renovationController ||
        kernel?.activeRegion?.renovationController ||
        null;

      const getSim = () =>
        payload?.innSimulation ||
        kernel?.sharedInnSimulation ||
        kernel?.activeRegion?.innSimulation ||
        getRenoCtrl()?.innSimulation ||
        null;

      activeRenoCtrl = getRenoCtrl();

      const wrap = document.createElement('div');
      wrap.className = 'v3-context-layer v3-reno-layer';
      wrap.dataset.contextId = RENOVATION_CONTEXT_ID;

      const initialRenoState = activeRenoCtrl?.getState?.() || null;
      let activeZoneId = payload?.zoneId || initialRenoState?.activeZoneId || 'inn_upper_room';
      let activeCategory = String(payload?.category || 'furnishings').toLowerCase();
      if (!CATALOG_TABS.some((c) => c.id === activeCategory)) {
        activeCategory = 'furnishings';
      }
      let activeTheme = payload?.activeTheme || initialRenoState?.activeTheme || 'scholar_elegant';
      let activeStage = Number(getSim()?.compoundStage || initialRenoState?.stageLevel || 1);
      let previewStage = Number(initialRenoState?.previewStage || payload?.stage || activeStage);
      let selectedCatalogId = payload?.catalogId || initialRenoState?.selectedCatalogId || 'tu_go_lon';
      let currentPlacedCount = Number(initialRenoState?.placedCount ?? 0);
      let currentUndoCount = Number(initialRenoState?.undoCount ?? 0);
      let currentRedoCount = Number(initialRenoState?.redoCount ?? 0);

      const ORDERED_PROJECT_IDS = [
        'job_restore_stage2',
        'job_build_west_balcony',
        'job_expand_stage3',
        'job_grand_stage4',
      ];

      const resolveTargetProject = () => {
        const cm = getRenoCtrl()?.constructionManager;
        const completed = new Set(cm?.completedJobIds || getSim()?.completedConstructionIds || []);
        const activeIds = new Set((cm?.getActiveJobs?.() || []).map((j) => j.jobId));

        if (payload?.jobId && CONSTRUCTION_PROJECTS[payload.jobId] && !completed.has(payload.jobId)) {
          return { jobId: payload.jobId, project: CONSTRUCTION_PROJECTS[payload.jobId], isActive: activeIds.has(payload.jobId) };
        }
        if (previewStage > activeStage) {
          for (const jid of ORDERED_PROJECT_IDS) {
            const p = CONSTRUCTION_PROJECTS[jid];
            if (p && p.targetStage === previewStage && !completed.has(jid)) {
              return { jobId: jid, project: p, isActive: activeIds.has(jid) };
            }
          }
        }
        for (const jid of ORDERED_PROJECT_IDS) {
          if (!completed.has(jid)) {
            return { jobId: jid, project: CONSTRUCTION_PROJECTS[jid], isActive: activeIds.has(jid) };
          }
        }
        return null;
      };

      // 1. Slim top bar (Zone nameplate, Mode, Rotate 15/1, Material, Remove, Undo/Redo, Save, Exit)
      const topbar = document.createElement('header');
      topbar.className = 'v3-lacquer-panel v3-reno-topbar v3-interactive';

      const zoneBadge = document.createElement('span');
      zoneBadge.className = 'v3-nameplate v3-reno-zone-badge';

      const modeBadge = document.createElement('span');
      modeBadge.className = 'v3-celadon-pill v3-reno-mode-badge';

      topbar.appendChild(zoneBadge);
      topbar.appendChild(modeBadge);

      const actionButtons = [];
      for (const act of TOOLBAR_ACTIONS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'v3-plaque-btn is-secondary v3-reno-tool-btn';
        btn.dataset.action = act.id;
        if (act.btnId) btn.dataset.toolSub = act.btnId;
        btn.addEventListener('click', () => {
          kernel?.eventBus?.emit?.('ui:renovation-action', {
            actionId: act.id,
            zoneId: activeZoneId,
            shift: Boolean(act.shift),
            stepDeg: act.shift ? 1 : 15,
            payload,
          });
        });
        actionButtons.push({ btn, def: act });
        topbar.appendChild(btn);
      }

      const exitBtn = document.createElement('button');
      exitBtn.type = 'button';
      exitBtn.className = 'v3-close-seal v3-reno-exit';
      exitBtn.dataset.action = 'exit_renovation';
      exitBtn.addEventListener('click', () => router?.pop?.());
      topbar.appendChild(exitBtn);

      // 2. Live blocked-path / validation / save status banner
      const warningBanner = document.createElement('div');
      warningBanner.className = 'v3-reno-warning-banner reno-status-banner';
      warningBanner.style.display = 'none';

      // 2b. Dismissible spoiler-free onboarding tip
      const tipBanner = document.createElement('div');
      tipBanner.className = 'v3-onboarding-tip v3-reno-tip v3-interactive';
      tipBanner.style.display = isRenoTipDismissed() ? 'none' : 'flex';
      const tipText = document.createElement('span');
      tipText.className = 'v3-reno-tip-text';
      const tipDismiss = document.createElement('button');
      tipDismiss.type = 'button';
      tipDismiss.className = 'v3-onboarding-tip-dismiss v3-reno-tip-dismiss';
      tipDismiss.dataset.action = 'dismiss_reno_tip';
      tipDismiss.addEventListener('click', () => {
        persistRenoTipDismissed();
        tipBanner.style.display = 'none';
      });
      tipBanner.appendChild(tipText);
      tipBanner.appendChild(tipDismiss);

      // 3. Compact right estimate & stage/construction card
      const estimateCard = document.createElement('aside');
      estimateCard.className = 'v3-scroll-panel v3-reno-estimate v3-interactive';

      const estTitle = document.createElement('h4');
      estTitle.className = 'v3-title-ink v3-reno-est-title';

      const estStats = document.createElement('div');
      estStats.className = 'v3-reno-estimate-rows';
      estStats.dataset.renoBalance = 'true';

      const itemCostLine = document.createElement('div');
      itemCostLine.className = 'v3-reno-item-cost-line';

      const progressLine = document.createElement('div');
      progressLine.className = 'v3-reno-progress-line';

      const stageRow = document.createElement('div');
      stageRow.className = 'v3-reno-stage-row';
      const stageButtons = [];
      for (const st of STAGE_LEVELS) {
        const stBtn = document.createElement('button');
        stBtn.type = 'button';
        stBtn.className = `v3-ink-tab v3-reno-stage-btn${st === previewStage ? ' is-active' : ''}`;
        stBtn.dataset.action = 'apply_stage';
        stBtn.dataset.stage = String(st);
        stBtn.dataset.previewOnly = 'true';
        stBtn.addEventListener('click', () => {
          previewStage = st;
          for (const entry of stageButtons) {
            entry.btn.classList?.toggle?.('is-active', entry.stage === previewStage);
          }
          refreshProgressLine();
          kernel?.eventBus?.emit?.('ui:renovation-action', {
            actionId: 'apply_stage',
            zoneId: activeZoneId,
            stage: st,
          });
        });
        stageButtons.push({ btn: stBtn, stage: st });
        stageRow.appendChild(stBtn);
      }

      const placeBtn = document.createElement('button');
      placeBtn.type = 'button';
      placeBtn.className = 'v3-plaque-btn v3-reno-place-btn';
      placeBtn.dataset.action = 'place';
      placeBtn.addEventListener('click', () => {
        const item = getCatalogItem(selectedCatalogId);
        const sim = getSim();
        const ownedCount = item ? (sim?.getOwnedFurnitureCount?.(item.id) || 0) : 0;
        if (item && sim && ownedCount <= 0 && !sim.canAfford(item.cost)) {
          warningBanner.style.display = 'inline-flex';
          warningBanner.classList?.toggle?.('is-error', true);
          warningBanner.classList?.toggle?.('is-valid', false);
          warningBanner.textContent = t('sys.reno.err_insufficient_resources', 'Insufficient Coin or materials for this item.');
          return;
        }
        kernel?.eventBus?.emit?.('ui:renovation-action', {
          actionId: 'place',
          zoneId: activeZoneId,
          catalogId: selectedCatalogId,
        });
      });

      const buildBtn = document.createElement('button');
      buildBtn.type = 'button';
      buildBtn.className = 'v3-plaque-btn is-secondary v3-reno-build-btn';
      buildBtn.dataset.action = 'confirm_construction';
      buildBtn.addEventListener('click', () => {
        const target = resolveTargetProject();
        if (!target || target.isActive) {
          refreshProgressLine();
          return;
        }
        const sim = getSim();
        if (sim && !sim.canAfford(target.project.cost)) {
          warningBanner.style.display = 'inline-flex';
          warningBanner.classList?.toggle?.('is-error', true);
          warningBanner.classList?.toggle?.('is-valid', false);
          warningBanner.textContent = t('sys.reno.err_insufficient_resources', 'Insufficient Coin or materials for this item.');
        }
        kernel?.eventBus?.emit?.('ui:renovation-action', {
          actionId: 'confirm_construction',
          zoneId: activeZoneId,
          jobId: target.jobId,
        });
        refreshProgressLine();
      });

      const estActionsRow = document.createElement('div');
      estActionsRow.className = 'v3-reno-est-actions';
      estActionsRow.appendChild(placeBtn);
      estActionsRow.appendChild(buildBtn);

      estimateCard.appendChild(estTitle);
      estimateCard.appendChild(estStats);
      estimateCard.appendChild(itemCostLine);
      estimateCard.appendChild(progressLine);
      estimateCard.appendChild(stageRow);
      estimateCard.appendChild(estActionsRow);

      // 4. Compact bottom catalog + items + style dock
      const dock = document.createElement('footer');
      dock.className = 'v3-vermilion-panel v3-reno-dock v3-interactive';

      const dockTopRow = document.createElement('div');
      dockTopRow.className = 'v3-reno-dock-row';

      const dockItemsRow = document.createElement('div');
      dockItemsRow.className = 'v3-reno-items-row';

      const getBalances = (overrideEco = null, overrideMats = null) => {
        const sim = getSim();
        const coin = overrideEco?.underworldCoin ?? payload?.coin ?? sim?.economy?.underworldCoin ?? 0;
        const agedTimber = overrideMats?.agedTimber ?? payload?.agedTimber ?? sim?.materials?.agedTimber ?? 0;
        const bluestone = overrideMats?.bluestone ?? payload?.bluestone ?? sim?.materials?.bluestone ?? 0;
        const celadonTile = overrideMats?.celadonTile ?? payload?.celadonTile ?? sim?.materials?.celadonTile ?? 0;
        const spiritSilk = overrideMats?.spiritSilk ?? payload?.spiritSilk ?? sim?.materials?.spiritSilk ?? 0;
        return { coin, agedTimber, bluestone, celadonTile, spiritSilk };
      };

      const canAffordItem = (item, bal) => {
        if (!item?.cost) return true;
        if (bal.coin < (item.cost.coin || 0)) return false;
        const mats = item.cost.materials || {};
        for (const [mk, req] of Object.entries(mats)) {
          if ((bal[mk] || 0) < (req || 0)) return false;
        }
        return true;
      };

      const formatMaterialCost = (cost = {}) => {
        const parts = [`${cost.coin ?? 0} ${t('currency_underworld_coin', 'Coin')}`];
        const mats = cost.materials || {};
        for (const [k, v] of Object.entries(mats)) {
          if (!v) continue;
          const m = MATERIAL_LABELS[k];
          parts.push(`${v} ${m ? t(m.key, m.fb) : k}`);
        }
        return parts.join(' · ');
      };

      const refreshSelectedItemSummary = (overrideEco = null, overrideMats = null) => {
        const item = getCatalogItem(selectedCatalogId);
        const bal = getBalances(overrideEco, overrideMats);
        if (!item) {
          itemCostLine.textContent = '';
          return;
        }
        const sim = getSim();
        const ownedCount = sim?.getOwnedFurnitureCount?.(item.id) || 0;
        const w = ((item.bodyBox?.halfW || 0.4) * 2).toFixed(2);
        const d = ((item.bodyBox?.halfD || 0.4) * 2).toFixed(2);
        const affordable = ownedCount > 0 || canAffordItem(item, bal);
        if (ownedCount > 0) {
          itemCostLine.textContent = `${t(item.titleKey, item.id)} (${w}x${d}m) · ${t('sys.reno.owned_stock_free', `Owned: ${ownedCount} (0 Coin)`, { qty: ownedCount })}`;
        } else {
          itemCostLine.textContent = `${t(item.titleKey, item.id)} (${w}x${d}m) · ${formatMaterialCost(item.cost)}`;
        }
        itemCostLine.classList?.toggle?.('is-unaffordable', !affordable);
        placeBtn.classList?.toggle?.('is-disabled', !affordable);
      };

      const refreshBalancesAndTools = (overrideEco = null, overrideMats = null) => {
        const bal = getBalances(overrideEco, overrideMats);
        estStats.textContent =
          `${t('currency_underworld_coin', 'Underworld Coin')}: ${bal.coin} | ` +
          `${t('reno_mat_aged_timber', 'Aged Timber')}: ${bal.agedTimber} | ` +
          `${t('reno_mat_bluestone', 'Bluestone')}: ${bal.bluestone} | ` +
          `${t('reno_placed_count', 'Placed')}: ${currentPlacedCount}`;

        for (const entry of actionButtons) {
          const base = t(entry.def.nameKey, entry.def.fallback);
          if (entry.def.id === 'undo') {
            entry.btn.textContent = `${base} (${currentUndoCount})`;
          } else if (entry.def.id === 'redo') {
            entry.btn.textContent = `${base} (${currentRedoCount})`;
          } else {
            entry.btn.textContent = base;
          }
        }
        refreshSelectedItemSummary(overrideEco, overrideMats);
      };

      const refreshProgressLine = () => {
        const cm = getRenoCtrl()?.constructionManager;
        const activeJobs = cm?.getActiveJobs?.() || [];
        const target = resolveTargetProject();
        if (activeJobs.length > 0) {
          const j = activeJobs[0];
          const pct = Math.round(Number(j.progressPct) || 0);
          progressLine.textContent = `${t('reno_stage_short', 'Stage')} ${activeStage}/4 · ${t('reno_construction_progress', 'Build Progress')}: ${pct}%`;
        } else if (previewStage > activeStage && target) {
          const hrs = Math.max(1, Math.round((target.project.durationMinutes || 360) / 60));
          progressLine.textContent =
            `${t('reno_stage_short', 'Stage')} ${activeStage}/4 (${t('sys.reno.preview_stage_label', `Preview ${previewStage}`, { stage: previewStage })}) · ` +
            `${t(target.project.titleKey, target.jobId)}: ${formatMaterialCost(target.project.cost)} (${hrs}h)`;
        } else {
          progressLine.textContent = `${t('reno_stage_short', 'Stage')} ${activeStage}/4`;
        }
        if (target && !target.isActive) {
          buildBtn.disabled = false;
          buildBtn.classList?.toggle?.('is-disabled', false);
          buildBtn.textContent = `${t('reno_confirm_build', 'CONFIRM BUILD')}: ${t(target.project.titleKey, target.jobId)}`;
        } else {
          buildBtn.disabled = true;
          buildBtn.classList?.toggle?.('is-disabled', true);
          buildBtn.textContent = target?.isActive
            ? t('reno_construction_progress', 'Build in Progress')
            : t('reno_confirm_build', 'CONFIRM BUILD');
        }
      };

      const itemButtons = [];
      const renderCatalogItems = () => {
        dockItemsRow.innerHTML = '';
        itemButtons.length = 0;
        const items = resolveItemsForTab(activeCategory);
        const bal = getBalances();
        const sim = getSim();
        for (const item of items) {
          const ownedCount = sim?.getOwnedFurnitureCount?.(item.id) || 0;
          const affordable = ownedCount > 0 || canAffordItem(item, bal);
          const iBtn = document.createElement('button');
          iBtn.type = 'button';
          iBtn.className = `v3-plaque-btn v3-reno-item-btn${item.id === selectedCatalogId ? ' is-active' : ' is-secondary'}${affordable ? '' : ' is-unaffordable'}`;
          iBtn.dataset.action = 'select_item';
          iBtn.dataset.catalogId = item.id;

          const thumb = createFurnitureThumb(item, activeRenoCtrl, activeTheme);
          const metaSpan = document.createElement('span');
          metaSpan.className = 'v3-reno-item-meta';
          const coinCost = item.cost?.coin ?? 0;
          const w = ((item.bodyBox?.halfW || 0.4) * 2).toFixed(1);
          const d = ((item.bodyBox?.halfD || 0.4) * 2).toFixed(1);
          const stockTag = ownedCount > 0
            ? t('sys.reno.owned_badge', `Owned:${ownedCount}`, { qty: ownedCount })
            : `${coinCost}`;
          const fullText = `${t(item.titleKey, item.id)} (${stockTag} · ${w}x${d}m)`;
          metaSpan.textContent = fullText;
          iBtn.setAttribute?.('title', fullText);

          iBtn.appendChild(thumb);
          iBtn.appendChild(metaSpan);
          iBtn.addEventListener('click', () => {
            selectedCatalogId = item.id;
            for (const entry of itemButtons) {
              const sel = entry.item.id === selectedCatalogId;
              entry.btn.classList?.toggle?.('is-active', sel);
              entry.btn.classList?.toggle?.('is-secondary', !sel);
            }
            refreshSelectedItemSummary();
            kernel?.eventBus?.emit?.('ui:renovation-action', {
              actionId: 'select_item',
              zoneId: activeZoneId,
              catalogId: item.id,
            });
          });
          itemButtons.push({ btn: iBtn, metaSpan, item });
          dockItemsRow.appendChild(iBtn);
        }
      };

      const catButtons = [];
      for (const cat of CATALOG_TABS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `v3-plaque-btn v3-reno-cat-btn${cat.id === activeCategory ? ' is-active' : ''}`;
        btn.dataset.category = cat.id;
        btn.addEventListener('click', () => {
          activeCategory = cat.id;
          for (const entry of catButtons) {
            entry.btn.classList?.toggle?.('is-active', entry.def.id === activeCategory);
          }
          renderCatalogItems();
          kernel?.eventBus?.emit?.('ui:renovation-category', { category: cat.id });
        });
        catButtons.push({ btn, def: cat });
        dockTopRow.appendChild(btn);
      }

      const swatchGroup = document.createElement('div');
      swatchGroup.className = 'v3-reno-swatches';
      const themeButtons = [];
      for (const th of INTERIOR_THEMES) {
        const sBtn = document.createElement('button');
        sBtn.type = 'button';
        sBtn.className = `v3-ink-tab v3-reno-theme-btn${th.id === activeTheme ? ' is-active' : ''}`;
        sBtn.dataset.theme = th.id;
        sBtn.style.borderLeft = `4px solid ${th.swatch}`;
        sBtn.addEventListener('click', () => {
          activeTheme = th.id;
          for (const entry of themeButtons) {
            entry.btn.classList?.toggle?.('is-active', entry.def.id === activeTheme);
          }
          kernel?.eventBus?.emit?.('ui:renovation-action', {
            actionId: 'apply_theme',
            zoneId: activeZoneId,
            themeId: th.id,
          });
        });
        themeButtons.push({ btn: sBtn, def: th });
        swatchGroup.appendChild(sBtn);
      }
      dockTopRow.appendChild(swatchGroup);

      const refreshAllLabels = () => {
        zoneBadge.textContent = t(`zone_${activeZoneId}`, t(activeZoneId, activeZoneId));
        modeBadge.textContent = t('reno_build_mode', 'BUILD MODE');
        exitBtn.textContent = t('reno_exit_studio', 'Exit Studio');
        estTitle.textContent = t('reno_estimate_title', 'BUILD ESTIMATE');
        placeBtn.textContent = t('reno_tool_place', 'Place Item');
        buildBtn.textContent = t('reno_confirm_build', 'CONFIRM BUILD');
        tipText.textContent = t('sys.reno.onboarding_tip', 'Items snap to a 0.25m grid. Rotate 15° [R] or 1° [Shift+R], keeping doorways clear.');
        tipDismiss.textContent = t('sys.ui.dismiss', 'Got It');
        for (const entry of stageButtons) {
          entry.btn.textContent = entry.stage > activeStage
            ? `${t('reno_stage_short', 'Stage')} ${entry.stage} (${t('sys.reno.preview_tag', 'Preview')})`
            : `${t('reno_stage_short', 'Stage')} ${entry.stage}`;
        }
        for (const entry of catButtons) {
          entry.btn.textContent = t(entry.def.nameKey, entry.def.fallback);
        }
        for (const entry of themeButtons) {
          entry.btn.textContent = t(entry.def.nameKey, entry.def.fallback);
        }
        refreshProgressLine();
        refreshBalancesAndTools();
        renderCatalogItems();
      };

      refreshAllLabels();
      dock.appendChild(dockTopRow);
      dock.appendChild(dockItemsRow);

      if (kernel?.eventBus && typeof kernel.eventBus.on === 'function') {
        unsubs.push(
          kernel.eventBus.on('renovation:preview-updated', (ev) => {
            if (!ev) return;
            warningBanner.style.display = 'inline-flex';
            if (ev.valid === false) {
              warningBanner.classList?.toggle?.('is-error', true);
              warningBanner.classList?.toggle?.('is-valid', false);
              warningBanner.textContent = t(ev.messageKey || 'reno_err_path_blocked', 'Pathway is blocked');
            } else {
              warningBanner.classList?.toggle?.('is-error', false);
              warningBanner.classList?.toggle?.('is-valid', true);
              warningBanner.textContent = t(ev.messageKey || 'reno_ok_placeable', 'Valid placement, path clear');
            }
          }),
          kernel.eventBus.on('renovation:state-changed', (ev) => {
            if (!ev) return;
            if (ev.zoneId) {
              activeZoneId = ev.zoneId;
              zoneBadge.textContent = t(`zone_${ev.zoneId}`, t(ev.zoneId, ev.zoneId));
            }
            if (typeof ev.stageLevel === 'number') {
              activeStage = ev.stageLevel;
            }
            if (typeof ev.previewStage === 'number') {
              previewStage = ev.previewStage;
            }
            for (const entry of stageButtons) {
              entry.btn.classList?.toggle?.('is-active', entry.stage === previewStage);
              entry.btn.textContent = entry.stage > activeStage
                ? `${t('reno_stage_short', 'Stage')} ${entry.stage} (${t('sys.reno.preview_tag', 'Preview')})`
                : `${t('reno_stage_short', 'Stage')} ${entry.stage}`;
            }
            refreshProgressLine();
            if (typeof ev.undoCount === 'number') currentUndoCount = ev.undoCount;
            if (typeof ev.redoCount === 'number') currentRedoCount = ev.redoCount;
            if (typeof ev.placedCount === 'number') currentPlacedCount = ev.placedCount;
            refreshBalancesAndTools(ev.economy, ev.materials);
          }),
          kernel.eventBus.on('renovation:saved', () => {
            warningBanner.style.display = 'inline-flex';
            warningBanner.classList?.toggle?.('is-error', false);
            warningBanner.classList?.toggle?.('is-valid', true);
            warningBanner.textContent = t('sys.reno.saved_toast', 'Room layout saved.');
          }),
          kernel.eventBus.on('inn:economy-changed', (ev) => {
            refreshBalancesAndTools(ev?.economy, ev?.materials);
          }),
          kernel.eventBus.on('inn:inventory-changed', () => {
            refreshBalancesAndTools();
            renderCatalogItems();
          }),
          kernel.eventBus.on('construction:started', () => {
            refreshProgressLine();
          }),
          kernel.eventBus.on('construction:progress', (ev) => {
            if (!ev) return;
            const pct = Math.round(Number(ev.progressPct) || 0);
            progressLine.textContent = `${t('reno_construction_progress', 'Build Progress')}: ${pct}% (${ev.phase || ''})`;
          }),
          kernel.eventBus.on('construction:completed', (ev) => {
            if (!ev) return;
            activeStage = ev.targetStage || activeStage;
            previewStage = activeStage;
            for (const entry of stageButtons) {
              entry.btn.classList?.toggle?.('is-active', entry.stage === previewStage);
              entry.btn.textContent = entry.stage > activeStage
                ? `${t('reno_stage_short', 'Stage')} ${entry.stage} (${t('sys.reno.preview_tag', 'Preview')})`
                : `${t('reno_stage_short', 'Stage')} ${entry.stage}`;
            }
            refreshProgressLine();
            progressLine.textContent = `${t('reno_construction_complete', 'Construction Complete')} (${t('reno_stage_short', 'Stage')} ${activeStage})`;
          }),
          kernel.eventBus.on('i18n:locale-changed', () => {
            refreshAllLabels();
          })
        );
      }

      const midRow = document.createElement('div');
      midRow.className = 'v3-reno-mid-row';
      midRow.appendChild(tipBanner);
      midRow.appendChild(warningBanner);
      midRow.appendChild(estimateCard);

      wrap.appendChild(topbar);
      wrap.appendChild(midRow);
      wrap.appendChild(dock);
      mountTarget.appendChild(wrap);
      rootWrap = wrap;
    },
    unmount() {
      for (const unsub of unsubs) {
        if (typeof unsub === 'function') unsub();
      }
      unsubs = [];
      if (activeRenoCtrl?.active) {
        activeRenoCtrl.active = false;
        activeRenoCtrl._clearPreviewVisuals?.();
        activeRenoCtrl._setForcedZones?.([]);
      }
      activeRenoCtrl?._restoreActiveStageVisual?.();
      activeRenoCtrl = null;
      if (rootWrap && rootWrap.parentNode) {
        rootWrap.parentNode.removeChild(rootWrap);
      }
      rootWrap = null;
    },
  };
}
