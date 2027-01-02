/**
 * 05_cooking (TACTILE_COOKING_UI)
 * Tactile 1st-person soup brewing HUD ("Muc Co, Anh Ngoc, Den Hon"):
 * - Edge-framed layout preserving >= 70% central 3D workbench clearance (SoupShader, cauldron, board, mortar)
 * - Readable target recipe, guest order, step guidance, live InnSimulation stock counts
 * - 2-axis Medicinal (Tinh <-> Khoi) x Flavor (Thanh <-> Dam) chart + match readiness
 * - Insufficient finite-ingredient guard & recovery banner (cooking:error + Gardening/Market hint)
 * - Dismissible spoiler-free first-time cooking tip remembered in TSQ-V3/settings & module state
 * - Incremental DOM updates (zero innerHTML rebuilds on state ticks) & safe Cancel / Step Back
 */

export const COOKING_CONTEXT_ID = 'TACTILE_COOKING_UI';
const SETTINGS_STORAGE_KEY = 'TSQ-V3/settings';
let _cookingTipDismissedMem = false;

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/ui/contexts/05_cooking',
  contextId: COOKING_CONTEXT_ID,
  phase: 'VS-M3 / P2-2B',
  responsibility: 'Tactile soup brewing tray, station actions, insufficient-stock guard, and 2-axis chart',
});

const DEFAULT_INGREDIENTS = Object.freeze([
  { id: 'nguyet_lien', nameKey: 'ing_nguyet_lien', fallback: 'Moon Lotus', pantryInfinite: false },
  { id: 'lien_tam', nameKey: 'ing_lien_tam', fallback: 'Lotus Heart', pantryInfinite: true },
  { id: 'vu_diep', nameKey: 'ing_vu_diep', fallback: 'Mist Leaf', pantryInfinite: true },
  { id: 'le_bi_ngan', nameKey: 'ing_le_bi_ngan', fallback: 'Tear Spider-Lily', pantryInfinite: false },
  { id: 'nuoc_lang', nameKey: 'ing_nuoc_lang', fallback: 'Settled Water', pantryInfinite: true },
  { id: 'gung_am', nameKey: 'ing_gung_am', fallback: 'Warm Ginger', pantryInfinite: true },
]);

const STATION_ACTIONS = Object.freeze([
  {
    stationId: 'cutting_board',
    action: 'tap',
    nameKey: 'cook_station_cutting_board',
    fallback: 'Cutting Board (Beat Tap)',
    payload: { stationId: 'cutting_board', action: 'tap', accuracy: 0.94 },
  },
  {
    stationId: 'mortar_pestle',
    action: 'hold',
    nameKey: 'cook_station_mortar',
    fallback: 'Mortar & Pestle (Hold)',
    payload: { stationId: 'mortar_pestle', action: 'hold', durationSec: 1.0 },
  },
  {
    stationId: 'cauldron',
    action: 'stir_calm',
    nameKey: 'cook_action_stir_calm',
    fallback: 'Gentle Stir (Calm)',
    payload: { stationId: 'cauldron', action: 'stir', durationSec: 1.0, heatLevel: 0.25 },
  },
  {
    stationId: 'cauldron',
    action: 'stir_awaken',
    nameKey: 'cook_action_stir_awaken',
    fallback: 'Brisk Fire (Awaken)',
    payload: { stationId: 'cauldron', action: 'stir', durationSec: 1.0, heatLevel: 0.85 },
  },
  {
    stationId: 'ladle',
    action: 'ladle',
    nameKey: 'cook_station_ladle',
    fallback: 'Ladle to Celadon Bowl',
    payload: { stationId: 'ladle', action: 'ladle' },
  },
]);

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function toChartPct(x, y) {
  const left = clamp(50 + x * 40, 8, 92);
  const top = clamp(50 - y * 40, 10, 90);
  return { left: `${left.toFixed(1)}%`, top: `${top.toFixed(1)}%` };
}

function isCookingTipDismissed() {
  if (_cookingTipDismissedMem) return true;
  try {
    const raw = globalThis.localStorage?.getItem?.(SETTINGS_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Boolean(parsed?.dismissedTips?.cooking);
  } catch {
    return false;
  }
}

function persistCookingTipDismissed() {
  _cookingTipDismissedMem = true;
  try {
    const ls = globalThis.localStorage;
    if (!ls || typeof ls.getItem !== 'function' || typeof ls.setItem !== 'function') return;
    const raw = ls.getItem(SETTINGS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const next = (parsed && typeof parsed === 'object') ? parsed : {};
    next.dismissedTips = { ...(next.dismissedTips || {}), cooking: true };
    ls.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function resetCookingTipForTest() {
  _cookingTipDismissedMem = false;
}

export function createCookingContext({ kernel, i18n, uiRouter } = {}) {
  let rootWrap = null;
  let unsubs = [];

  const getI18n = () => i18n || kernel?.i18n || null;
  const t = (key, fb = null, params = null) => getI18n()?.t?.(key, fb ?? key, params) || fb || key;

  return {
    id: COOKING_CONTEXT_ID,
    cameraRig: 'FirstPersonStationRig',
    lockPlayerMovement: true,
    timeScale: 0.0,
    freezeMainWorldPass: false,
    mount(payload = null, router = uiRouter) {
      const mountTarget = router?.rootElement;
      if (!mountTarget) return;

      const wrap = document.createElement('div');
      wrap.className = 'v3-context-layer v3-cooking-layer';
      wrap.dataset.contextId = COOKING_CONTEXT_ID;

      const getSim = () =>
        payload?.innSimulation ||
        kernel?.sharedInnSimulation ||
        kernel?.activeRegion?.innSimulation ||
        null;

      const srcState = payload?.state || payload || kernel?.activeRegion?.cookingController?.getState?.() || null;
      const rawGuestName = srcState?.guestName || '';
      let currentState = {
        flavorX: srcState?.flavorX ?? 0,
        medicinalY: srcState?.medicinalY ?? 0,
        activeStation: srcState?.activeStation || 'cauldron',
        dishId: srcState?.dishId || 'soup_wangchuan_lotus',
        guestNameKey: srcState?.guestNameKey || (!rawGuestName || rawGuestName === 'Liễu Nương' ? 'nar.npc.lieu_nuong.name' : null),
        guestName: rawGuestName || 'Liễu Nương',
        targetCoord: srcState?.targetCoord || { x: -0.35, y: 0.35, radius: 0.28 },
        dishReady: Boolean(srcState?.dishReady),
        ingredients: Array.isArray(srcState?.ingredients) ? srcState.ingredients : [],
        step: srcState?.step || 'prep',
        carryingDish: srcState?.carryingDish || null,
        match: srcState?.match || null,
      };
      let activeErrorIngredientId = null;
      let activeErrorReason = null;

      // 1. Topbar (Dish Target, Step Guidance, Match Status, Safe Step Back)
      const topBar = document.createElement('header');
      topBar.className = 'v3-lacquer-panel v3-cooking-topbar v3-interactive';

      const titleGroup = document.createElement('div');
      titleGroup.className = 'v3-cooking-title-group';

      const dishLabel = document.createElement('span');
      dishLabel.className = 'v3-nameplate v3-cooking-dish-label';

      const promptPill = document.createElement('span');
      promptPill.className = 'v3-celadon-pill v3-cooking-step-pill';

      const matchBadge = document.createElement('span');
      matchBadge.className = 'v3-seal-badge v3-cooking-match-badge';

      titleGroup.appendChild(dishLabel);
      titleGroup.appendChild(promptPill);
      titleGroup.appendChild(matchBadge);

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'v3-close-seal v3-cooking-close';
      closeBtn.dataset.action = 'close_cooking';
      closeBtn.addEventListener('click', () => router?.pop?.());

      topBar.appendChild(titleGroup);
      topBar.appendChild(closeBtn);

      // 2. Dismissible first-time spoiler-free onboarding tip
      const tipBanner = document.createElement('aside');
      tipBanner.className = 'v3-onboarding-tip v3-cooking-tip v3-interactive';
      tipBanner.style.display = isCookingTipDismissed() ? 'none' : 'flex';

      const tipText = document.createElement('span');
      tipText.className = 'v3-cooking-tip-text';
      const tipDismissBtn = document.createElement('button');
      tipDismissBtn.type = 'button';
      tipDismissBtn.className = 'v3-onboarding-tip-dismiss v3-cooking-tip-dismiss';
      tipDismissBtn.dataset.action = 'dismiss_cooking_tip';
      tipDismissBtn.addEventListener('click', () => {
        persistCookingTipDismissed();
        tipBanner.style.display = 'none';
      });
      tipBanner.appendChild(tipText);
      tipBanner.appendChild(tipDismissBtn);

      // 3. Insufficient-ingredient recovery banner (hidden until needed)
      const errorBanner = document.createElement('div');
      errorBanner.className = 'v3-error-banner v3-cooking-error v3-interactive';
      errorBanner.dataset.cookingError = 'true';
      errorBanner.style.display = 'none';

      const errorMsg = document.createElement('span');
      errorMsg.className = 'v3-cooking-error-text';

      const gardenHintBtn = document.createElement('button');
      gardenHintBtn.type = 'button';
      gardenHintBtn.className = 'v3-plaque-btn is-secondary v3-cooking-garden-btn';
      gardenHintBtn.dataset.action = 'cooking_to_garden';
      gardenHintBtn.addEventListener('click', () => {
        const reg = kernel?.activeRegion || null;
        const gc = reg?.gardeningController || null;
        const playerPos = reg?.playerAnchor?.position || null;
        const detectedZone = reg?.portalCuller?.findZoneAt?.(playerPos) || reg?.portalCuller?.getStats?.()?.activeZoneId || null;
        const zoneId = detectedZone || (reg?.regionId === 'reg_11b_herbgarden' ? 'inn_herb_garden' : 'inn_kitchen');
        const camera = kernel?.cameraDirector?.activeCamera || null;
        const focusedTarget = kernel?.interactionController?.getFocusedTarget?.() || null;
        const check = typeof gc?.canOpenFromPlayerContext === 'function'
          ? gc.canOpenFromPlayerContext({
              regionId: reg?.regionId || null,
              zoneId,
              playerPos,
              camera,
              focusedTarget,
            })
          : { allowed: false, reason: 'WRONG_ZONE', plot: null };

        if (check.allowed) {
          router?.replace?.('GARDENING_UI', {
            plot: check.plot || gc?.getPlot?.(gc?.activePlotId || 'plot_01') || null,
          });
          return;
        }

        kernel?.eventBus?.emit?.('gardening:blocked-remote', {
          reason: check.reason || 'WRONG_ZONE',
          zoneId: zoneId || null,
          source: 'cooking_to_garden',
          textKey: 'gp.garden.need_physical_garden',
        });
        router?.pop?.('TACTILE_COOKING_UI');
        const mono = kernel?.narrativeDirector?.innerMonologue;
        if (mono) {
          mono.activeCaption = {
            triggerId: 'garden_need_physical',
            textKey: 'gp.garden.need_physical_garden',
            staticUntilChoice: false,
            expiresAtSec: (mono.nowSec || 0) + 4.5,
          };
        }
        kernel?.eventBus?.emit?.('monologue:spoken', {
          triggerId: 'garden_need_physical',
          textKey: 'gp.garden.need_physical_garden',
        });
      });

      errorBanner.appendChild(errorMsg);
      errorBanner.appendChild(gardenHintBtn);

      const showCookingError = (reason, ingredientId = null) => {
        activeErrorReason = reason;
        activeErrorIngredientId = ingredientId;
        if (reason === 'INSUFFICIENT_INGREDIENT' && ingredientId) {
          const ingDef = ingredients.find((x) => x.id === ingredientId) || DEFAULT_INGREDIENTS.find((x) => x.id === ingredientId);
          const itemLabel = ingDef?.nameKey ? t(ingDef.nameKey, ingDef.fallback || ingredientId) : ingredientId;
          const errLine = t('sys.cook.err_insufficient_ingredient', `Not enough ${itemLabel} in satchel.`, { item: itemLabel });
          const pantryHint = t(
            'sys.cook.hint_pantry_recovery',
            'Free Pantry staples (Lotus Heart, Mist Leaf, Settled Water, Warm Ginger) remain usable, or walk north to the Herb Garden [Q].'
          );
          errorMsg.textContent = `${errLine} ${pantryHint}`;
        } else if (reason === 'EMPTY_CAULDRON') {
          const errLine = t('sys.cook.err_empty_cauldron', 'The cauldron is empty. Add at least one herb or Pantry staple before ladling.');
          const pantryHint = t(
            'sys.cook.hint_pantry_recovery',
            'Free Pantry staples (Lotus Heart, Mist Leaf, Settled Water, Warm Ginger) remain usable, or walk north to the Herb Garden [Q].'
          );
          errorMsg.textContent = `${errLine} ${pantryHint}`;
        } else if (reason === 'INVALID_RECIPE') {
          errorMsg.textContent = t(
            'sys.cook.err_invalid_recipe',
            'These ingredients do not match the guest recipe. Include a matching herb or Pantry staple.'
          );
        } else if (reason === 'ORDER_ALREADY_SERVED') {
          errorMsg.textContent = t('sys.cook.err_already_served', 'This guest table has already been served.');
        } else {
          errorMsg.textContent = String(reason || '');
        }
        gardenHintBtn.textContent = t('sys.cook.btn_to_garden', 'Herb Garden');
        errorBanner.dataset.errorReason = String(reason || '');
        errorBanner.style.display = 'flex';
      };

      // 4. Left docked station action strip
      const stationBar = document.createElement('section');
      stationBar.className = 'v3-lacquer-panel v3-cooking-stations v3-interactive';
      const stationButtons = [];

      for (const st of STATION_ACTIONS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `v3-plaque-btn v3-cooking-station-btn${st.stationId === currentState.activeStation ? ' is-active' : ' is-secondary'}`;
        btn.dataset.station = st.stationId;
        btn.dataset.stationAction = st.action;
        btn.addEventListener('click', () => {
          if (st.stationId === 'ladle' && (!Array.isArray(currentState.ingredients) || currentState.ingredients.length === 0)) {
            showCookingError('EMPTY_CAULDRON');
            kernel?.eventBus?.emit?.('cooking:error', {
              ok: false,
              served: false,
              reason: 'EMPTY_CAULDRON',
              dishId: currentState.dishId,
            });
            return;
          }
          if (activeErrorReason === 'EMPTY_CAULDRON' || activeErrorReason === 'INVALID_RECIPE' || activeErrorReason === 'ORDER_ALREADY_SERVED') {
            activeErrorReason = null;
            errorBanner.style.display = 'none';
          }
          kernel?.eventBus?.emit?.('ui:cooking-station', { ...st.payload });
        });
        stationButtons.push({ btn, def: st });
        stationBar.appendChild(btn);
      }

      // 5. Bottom-left docked ingredient tray with live InnSimulation counts & insufficient guard
      const tray = document.createElement('section');
      tray.className = 'v3-lacquer-panel v3-cooking-tray v3-interactive';

      const trayHeader = document.createElement('div');
      trayHeader.className = 'v3-dialogue-header v3-cooking-tray-header';
      const trayTitle = document.createElement('span');
      trayTitle.className = 'v3-title-serif v3-cooking-tray-title';
      const potCount = document.createElement('span');
      potCount.className = 'v3-celadon-pill v3-cooking-pot-count';
      potCount.textContent = '0';
      trayHeader.appendChild(trayTitle);
      trayHeader.appendChild(potCount);

      const ingRow = document.createElement('div');
      ingRow.className = 'v3-tab-row v3-cooking-ing-row';
      const ingredients = Array.isArray(payload?.ingredients) ? payload.ingredients : DEFAULT_INGREDIENTS;
      const ingredientButtons = [];

      const showInsufficientBanner = (ingredientId) => {
        showCookingError('INSUFFICIENT_INGREDIENT', ingredientId);
      };

      for (const ing of ingredients) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'v3-plaque-btn is-secondary v3-cooking-ing-btn';
        btn.dataset.ingredient = ing.id;

        const nameSpan = document.createElement('span');
        nameSpan.className = 'v3-cooking-ing-name';
        const stockSpan = document.createElement('span');
        stockSpan.className = 'v3-cooking-ing-stock';
        btn.appendChild(nameSpan);
        btn.appendChild(stockSpan);

        btn.addEventListener('click', () => {
          const sim = getSim();
          const isFiniteHerb = ing.pantryInfinite === false;
          if (sim && typeof sim.getItemCount === 'function' && isFiniteHerb) {
            const qty = sim.getItemCount(ing.id);
            if (qty <= 0) {
              showInsufficientBanner(ing.id);
              return;
            }
          }
          errorBanner.style.display = 'none';
          activeErrorIngredientId = null;
          activeErrorReason = null;
          kernel?.eventBus?.emit?.('ui:cooking-ingredient', {
            ingredientId: ing.id,
            ingredient: ing,
          });
        });

        ingredientButtons.push({ btn, nameSpan, stockSpan, def: ing });
        ingRow.appendChild(btn);
      }

      tray.appendChild(trayHeader);
      tray.appendChild(ingRow);

      // 6. Bottom-right 2-axis Medicinal x Flavor chart
      const chart = document.createElement('aside');
      chart.className = 'v3-scroll-panel v3-cooking-chart v3-interactive';

      const chartTitle = document.createElement('h4');
      chartTitle.className = 'v3-title-ink v3-cooking-chart-title';

      const grid = document.createElement('div');
      grid.className = 'v3-flavor-grid v3-cooking-grid';

      const axisTop = document.createElement('span');
      axisTop.className = 'v3-chart-axis v3-axis-top';

      const axisBottom = document.createElement('span');
      axisBottom.className = 'v3-chart-axis v3-axis-bottom';

      const axisLeft = document.createElement('span');
      axisLeft.className = 'v3-chart-axis v3-axis-left';

      const axisRight = document.createElement('span');
      axisRight.className = 'v3-chart-axis v3-axis-right';

      const targetDot = document.createElement('div');
      targetDot.className = 'v3-chart-target';

      const marker = document.createElement('div');
      marker.className = 'v3-seal-badge v3-chart-marker';
      marker.textContent = '●';

      grid.appendChild(axisTop);
      grid.appendChild(axisBottom);
      grid.appendChild(axisLeft);
      grid.appendChild(axisRight);
      grid.appendChild(targetDot);
      grid.appendChild(marker);

      const coordReadout = document.createElement('div');
      coordReadout.className = 'v3-chart-readout';

      chart.appendChild(chartTitle);
      chart.appendChild(grid);
      chart.appendChild(coordReadout);

      const refreshIngredients = () => {
        const sim = getSim();
        let anyZeroFinite = false;
        for (const item of ingredientButtons) {
          const baseLabel = item.def.nameKey ? t(item.def.nameKey, item.def.fallback || item.def.id) : (item.def.label || item.def.id);
          item.nameSpan.textContent = baseLabel;

          let isDisabled = false;
          if (sim && typeof sim.getItemCount === 'function') {
            const qty = sim.getItemCount(item.def.id);
            if (item.def.pantryInfinite) {
              item.stockSpan.textContent = qty > 0 ? `x${qty}` : t('sys.cook.pantry_infinite', 'Pantry');
            } else {
              item.stockSpan.textContent = `x${qty}`;
              if (qty <= 0) {
                isDisabled = true;
                anyZeroFinite = true;
              }
            }
          } else {
            item.stockSpan.textContent = '';
          }

          item.btn.disabled = isDisabled;
          item.btn.setAttribute?.('aria-disabled', isDisabled ? 'true' : 'false');
          item.btn.classList?.toggle?.('is-disabled', isDisabled);
        }

        if (!anyZeroFinite && activeErrorReason === 'INSUFFICIENT_INGREDIENT') {
          activeErrorIngredientId = null;
          activeErrorReason = null;
          errorBanner.style.display = 'none';
        } else if (activeErrorIngredientId && activeErrorReason === 'INSUFFICIENT_INGREDIENT') {
          showInsufficientBanner(activeErrorIngredientId);
        }
      };

      const refreshStaticText = () => {
        closeBtn.textContent = t('cook_leave_kitchen', 'Step Back');
        trayTitle.textContent = t('cook_tray_label', 'Ingredient Tray');
        chartTitle.textContent = t('cook_chart_title', 'Medicinal & Flavor Chart');
        axisTop.textContent = t('cook_axis_khoi', 'Khoi');
        axisBottom.textContent = t('cook_axis_tinh', 'Tinh');
        axisLeft.textContent = t('cook_axis_thanh', 'Thanh');
        axisRight.textContent = t('cook_axis_dam', 'Dam');
        tipText.textContent = t(
          'sys.cook.onboarding_tip',
          'Balance Flavor (Cutting Board - Thanh, Mortar + Dam) and Fire (Gentle - Tinh, Brisk + Khoi) inside the dashed ring, then ladle.'
        );
        tipDismissBtn.textContent = t('sys.ui.dismiss', 'Got It');
        gardenHintBtn.textContent = t('sys.cook.btn_to_garden', 'Herb Garden');
        for (const item of stationButtons) {
          item.btn.textContent = t(item.def.nameKey, item.def.fallback);
        }
      };

      const applyState = (state) => {
        if (!state) return;
        currentState = { ...currentState, ...state };
        if (state.guestName && state.guestName !== 'Liễu Nương' && !state.guestNameKey) {
          currentState.guestNameKey = null;
        } else if (state.guestNameKey) {
          currentState.guestNameKey = state.guestNameKey;
        } else if (!currentState.guestName || currentState.guestName === 'Liễu Nương') {
          currentState.guestNameKey = 'nar.npc.lieu_nuong.name';
        }

        const fx = Number(currentState.flavorX) || 0;
        const my = Number(currentState.medicinalY) || 0;
        const mPos = toChartPct(fx, my);
        marker.style.left = mPos.left;
        marker.style.top = mPos.top;

        const tc = currentState.targetCoord || { x: -0.35, y: 0.35 };
        const tPos = toChartPct(Number(tc.x) || 0, Number(tc.y) || 0);
        targetDot.style.left = tPos.left;
        targetDot.style.top = tPos.top;

        const resolvedGuest = currentState.guestNameKey
          ? t(currentState.guestNameKey, currentState.guestName || 'Liễu Nương')
          : (currentState.guestName || t('nar.npc.lieu_nuong.name', 'Liễu Nương'));
        dishLabel.textContent = `${t('cook_target_dish_label', 'Simmering Broth')}: ${t(currentState.dishId, currentState.dishId)} (${resolvedGuest})`;

        const matched = Boolean(currentState.match?.matched);
        matchBadge.textContent = matched
          ? t('cook_match_ready', 'Target Balance Matched')
          : t('cook_match_adjusting', 'Adjusting Balance');
        matchBadge.classList?.toggle?.('is-matched', matched);

        if (currentState.step === 'ready' || currentState.carryingDish) {
          promptPill.textContent = t('cook_serve_prompt', 'Bowl ready to carry to the Dining Hall');
        } else if (currentState.step === 'served') {
          promptPill.textContent = t('cook_served_toast', 'Broth served to the soul guest');
        } else if (currentState.dishReady) {
          promptPill.textContent = t('ux_broth_ready', 'Broth is ready. Press [E] to ladle into bowl');
        } else if (payload?.prompt) {
          promptPill.textContent = payload.prompt;
        } else if (currentState.step === 'simmer') {
          promptPill.textContent = t('sys.cook.step_simmer', 'Step 2: Stir cauldron into dashed target, then Ladle to bowl');
        } else {
          promptPill.textContent = t('sys.cook.step_prep', t('cook_station_prompt', 'Select a prep station or stir the cauldron'));
        }

        const count = Array.isArray(currentState.ingredients) ? currentState.ingredients.length : 0;
        potCount.textContent = `${count}`;
        coordReadout.textContent = `X:${fx.toFixed(2)} | Y:${my.toFixed(2)}`;

        for (const item of stationButtons) {
          const active = item.def.stationId === currentState.activeStation;
          const isLadle = item.def.stationId === 'ladle';
          const ladleDisabled = isLadle && count === 0;
          const ladleReadyHighlight = isLadle && count > 0 && matched;
          item.btn.classList?.toggle?.('is-active', active);
          item.btn.classList?.toggle?.('is-secondary', !active);
          item.btn.classList?.toggle?.('is-ready-ladle', ladleReadyHighlight);
          item.btn.classList?.toggle?.('is-disabled', ladleDisabled);
          if (isLadle) {
            item.btn.disabled = ladleDisabled;
            item.btn.setAttribute?.('aria-disabled', ladleDisabled ? 'true' : 'false');
          }
        }
      };

      refreshStaticText();
      refreshIngredients();
      applyState(currentState);

      if (kernel?.eventBus && typeof kernel.eventBus.on === 'function') {
        unsubs.push(
          kernel.eventBus.on('cooking:state-changed', (st) => {
            applyState(st);
          }),
          kernel.eventBus.on('cooking:error', (err) => {
            if (!err?.reason) return;
            showCookingError(err.reason, err.ingredientId || null);
            if (err.reason === 'INSUFFICIENT_INGREDIENT') {
              refreshIngredients();
            }
          }),
          kernel.eventBus.on('inn:inventory-changed', () => {
            refreshIngredients();
          }),
          kernel.eventBus.on('i18n:locale-changed', () => {
            refreshStaticText();
            refreshIngredients();
            applyState(currentState);
          })
        );
      }

      const midRow = document.createElement('div');
      midRow.className = 'v3-cooking-mid-row';
      midRow.appendChild(stationBar);
      midRow.appendChild(errorBanner);
      midRow.appendChild(tipBanner);

      const bottomRow = document.createElement('div');
      bottomRow.className = 'v3-cooking-bottom-row';
      bottomRow.appendChild(tray);
      bottomRow.appendChild(chart);

      wrap.appendChild(topBar);
      wrap.appendChild(midRow);
      wrap.appendChild(bottomRow);
      mountTarget.appendChild(wrap);
      rootWrap = wrap;

      // Frame the tactile 3D kitchen workbench automatically when opened without custom cameraOptions
      if (!payload?.cameraOptions) {
        const stations = kernel?.activeRegion?.compound?.cookingStations || kernel?.activeRegion?.cookingController?.cookingStations;
        const defaultCam = stations?.[currentState.activeStation]?.stationCamera || stations?.cauldron?.stationCamera;
        const camDir = kernel?.cameraDirector;
        if (defaultCam?.pos && defaultCam?.lookAt && camDir?.setStationPose) {
          camDir.setStationPose(defaultCam.pos, defaultCam.lookAt, 0.25);
        }
      }
    },
    unmount() {
      for (const unsub of unsubs) {
        if (typeof unsub === 'function') unsub();
      }
      unsubs = [];
      if (rootWrap && rootWrap.parentNode) {
        rootWrap.parentNode.removeChild(rootWrap);
      }
      rootWrap = null;
    },
  };
}
