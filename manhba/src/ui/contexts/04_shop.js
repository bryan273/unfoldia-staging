/**
 * 04_shop (PHYSICAL_SHOP_UI)
 * Half-frame right vermilion ledger & wooden shelf (width <= 48vw desktop, leaving >= 50%
 * left 3D shopkeeper & stall clear; responsive sheet on 844x390 mobile landscape).
 * - 100% localized across vi, zh-CN, en, id (zero hardcoded VN strings)
 * - Single source of truth from MarketController + InnSimulation
 * - Inline SVG item medallions, [1..maxAvailable] stepper clamping, localized disabled reasons
 * - Anti-double-click transaction guard, dismissible onboarding tip, full unmount cleanup
 */

import {
  BARGAIN_TACTICS,
  MARKET_STALLS,
  listMarketItemsForStall,
  getMarketItemById,
  getSellPrice,
} from '../../gameplay/market/MarketCatalog.js';

export const SHOP_CONTEXT_ID = 'PHYSICAL_SHOP_UI';
const SETTINGS_STORAGE_KEY = 'TSQ-V3/settings';
let _shopTipDismissedMem = false;

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/ui/contexts/04_shop',
  contextId: SHOP_CONTEXT_ID,
  phase: 'VS-M4 / P2-2C',
  responsibility: 'Half-frame Buy/Sell/Bargain shop UI with 4-lang parity, SVG medallions, and anti-double-charge guard',
});

const DEFAULT_FALLBACK_STALL = MARKET_STALLS[0];

const CATEGORY_KEY_MAP = Object.freeze({
  herb: { key: 'sys.shop.cat_herb', fb: 'Herbs' },
  seed: { key: 'sys.shop.cat_seed', fb: 'Seeds' },
  material: { key: 'sys.shop.cat_material', fb: 'Materials' },
  furniture: { key: 'sys.shop.cat_furniture', fb: 'Furnishings' },
  sundry: { key: 'sys.shop.cat_sundry', fb: 'Sundries' },
  artifact: { key: 'sys.shop.cat_artifact', fb: 'Artifacts' },
  gift: { key: 'sys.shop.cat_gift', fb: 'Gifts' },
  item: { key: 'sys.shop.cat_item', fb: 'Satchel' },
});

const FALLBACK_GLYPHS = Object.freeze({
  herb_jar: '藥',
  seed_pouch: '種',
  timber_bundle: '木',
  stone_slab: '石',
  celadon_tile: '瓦',
  silk_bolt: '絲',
  celadon_vase: '瓷',
  lantern_orb: '燈',
  talisman_plaque: '符',
  gift_box: '禮',
});

function isShopTipDismissed() {
  if (_shopTipDismissedMem) return true;
  try {
    const raw = globalThis.localStorage?.getItem?.(SETTINGS_STORAGE_KEY);
    if (!raw) return false;
    return Boolean(JSON.parse(raw)?.dismissedTips?.shop);
  } catch {
    return false;
  }
}

function persistShopTipDismissed() {
  _shopTipDismissedMem = true;
  try {
    const ls = globalThis.localStorage;
    if (!ls || typeof ls.getItem !== 'function' || typeof ls.setItem !== 'function') return;
    const raw = ls.getItem(SETTINGS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const next = (parsed && typeof parsed === 'object') ? parsed : {};
    next.dismissedTips = { ...(next.dismissedTips || {}), shop: true };
    ls.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function resetShopTipForTest() {
  _shopTipDismissedMem = false;
}

function createShopItemIcon(meshKind, tintHex = '#b68d4c') {
  const makeFallback = () => {
    const span = document.createElement('span');
    span.className = 'v3-shop-card-glyph';
    span.textContent = FALLBACK_GLYPHS[meshKind] || '寶';
    return span;
  };
  if (typeof document === 'undefined' || typeof document.createElementNS !== 'function') {
    return makeFallback();
  }

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  if (!svg || typeof svg.setAttribute !== 'function' || typeof svg.appendChild !== 'function') {
    return makeFallback();
  }
  svg.setAttribute('viewBox', '0 0 28 28');
  svg.setAttribute('class', 'v3-shop-card-svg');
  svg.setAttribute('aria-hidden', 'true');

  const add = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      n.setAttribute(k, String(v));
    }
    svg.appendChild(n);
    return n;
  };

  if (meshKind === 'timber_bundle' || meshKind === 'stone_slab' || meshKind === 'celadon_tile' || meshKind === 'silk_bolt') {
    add('rect', { x: 5, y: 8, width: 18, height: 12, rx: 1.5, fill: `${tintHex}44`, stroke: '#efe0c2', 'stroke-width': 1.3 });
    add('path', { d: 'M5 14 H23', stroke: tintHex, 'stroke-width': 1.4 });
  } else if (meshKind === 'herb_jar' || meshKind === 'celadon_vase') {
    add('path', { d: 'M10 7 H18 L19.5 11.5 C20.5 15 19 21 14 21 C9 21 7.5 15 8.5 11.5 Z', fill: `${tintHex}55`, stroke: '#efe0c2', 'stroke-width': 1.3 });
    add('path', { d: 'M11 6 H17', stroke: '#d99b4e', 'stroke-width': 1.6, 'stroke-linecap': 'round' });
  } else if (meshKind === 'seed_pouch' || meshKind === 'gift_box') {
    add('rect', { x: 7, y: 9, width: 14, height: 13, rx: 2, fill: `${tintHex}55`, stroke: '#efe0c2', 'stroke-width': 1.3 });
    add('path', { d: 'M14 9 V22 M7 14 H21', stroke: '#d99b4e', 'stroke-width': 1.2 });
  } else if (meshKind === 'lantern_orb') {
    add('ellipse', { cx: 14, cy: 14.5, rx: 6.5, ry: 7.5, fill: `${tintHex}55`, stroke: '#f3cf8d', 'stroke-width': 1.3 });
    add('path', { d: 'M11 6.5 H17 M11 22.5 H17', stroke: '#d99b4e', 'stroke-width': 1.5, 'stroke-linecap': 'round' });
  } else {
    add('polygon', { points: '14,5 22,14 14,23 6,14', fill: `${tintHex}44`, stroke: '#efe0c2', 'stroke-width': 1.3 });
    add('circle', { cx: 14, cy: 14, r: 2.2, fill: '#f3cf8d' });
  }

  return svg;
}

export function createShopContext({ kernel, i18n, uiRouter } = {}) {
  let drawerEl = null;
  let unsubs = [];
  let activeMarketCtrl = null;
  let activeStallId = DEFAULT_FALLBACK_STALL.stallId;

  const getI18n = () => i18n || kernel?.i18n || null;
  const t = (key, fb = null, params = null) => getI18n()?.t?.(key, fb ?? key, params) || fb || key;

  return {
    id: SHOP_CONTEXT_ID,
    cameraRig: 'FirstPersonStationRig',
    lockPlayerMovement: true,
    timeScale: 1.0,
    freezeMainWorldPass: false,
    mount(payload = null, router = uiRouter) {
      const mountTarget = router?.rootElement;
      if (!mountTarget) return;

      const marketCtrl = payload?.marketController
        || kernel?.activeRegion?.marketController
        || null;
      const getSim = () => payload?.innSimulation
        || marketCtrl?.innSimulation
        || kernel?.sharedInnSimulation
        || kernel?.activeRegion?.innSimulation
        || null;

      activeMarketCtrl = marketCtrl;
      activeStallId = payload?.stallId
        || payload?.stall?.stallId
        || DEFAULT_FALLBACK_STALL.stallId;

      if (marketCtrl && typeof marketCtrl.openStall === 'function') {
        marketCtrl.openStall(activeStallId);
      }

      const stallDef = payload?.stall
        || marketCtrl?.getStallState?.(activeStallId)?.stall
        || MARKET_STALLS.find((s) => s.stallId === activeStallId)
        || DEFAULT_FALLBACK_STALL;

      let activeMode = 'buy'; // 'buy' | 'sell' | 'bargain'
      let bargainOpen = false;
      let qty = 1;
      let selectedItemId = null;
      let statusBannerText = '';
      let statusBannerKind = ''; // 'ok' | 'err' | ''
      let isSubmitting = false;
      let lastTradeAtMs = 0;

      const getSnapshot = () => {
        if (marketCtrl && typeof marketCtrl.getStallState === 'function') {
          return marketCtrl.getStallState(activeStallId);
        }
        const innSim = getSim();
        const rawItems = Array.isArray(payload?.items) && payload.items.length > 0
          ? payload.items
          : listMarketItemsForStall(activeStallId);
        const items = rawItems.map((it) => {
          const base = Number(it.basePrice ?? it.price ?? 12);
          return {
            ...it,
            basePrice: base,
            effectivePrice: Number(it.effectivePrice ?? base),
            stock: Number(it.stock ?? it.initialStock ?? 6),
            sellPrice: getSellPrice(it.id),
            fallbackName: it.fallbackName || it.name || it.id,
            fallbackDesc: it.fallbackDesc || '',
          };
        });
        return {
          stall: stallDef,
          items,
          relationship: stallDef.initialRelationship ?? 45,
          bargainState: {
            activeDiscountPct: 0,
            lockedItemId: null,
            patience: stallDef.maxPatience ?? 3,
            maxPatience: stallDef.maxPatience ?? 3,
            lastDialogue: payload?.greeting || stallDef.greeting || '',
            lastDialogueKey: stallDef.greetingKey || '',
            mood: 'calm',
            moodKey: 'shop_mood_calm',
            lockedOut: false,
          },
          economy: innSim?.economy ? { ...innSim.economy } : { underworldCoin: Number(payload?.coin ?? 0) },
          materials: innSim?.materials ? { ...innSim.materials } : { agedTimber: Number(payload?.agedTimber ?? 0) },
          sellable: [],
        };
      };

      const drawer = document.createElement('aside');
      drawer.className = 'v3-vermilion-panel v3-shop-drawer v3-interactive';
      drawer.dataset.contextId = SHOP_CONTEXT_ID;
      drawer.dataset.stallId = activeStallId;

      // 1. Header & Currency Strip
      const header = document.createElement('header');
      header.className = 'v3-shop-header';

      const titleCol = document.createElement('div');
      titleCol.className = 'v3-shop-title-col';

      const title = document.createElement('h3');
      title.className = 'v3-title-serif v3-shop-title';

      const vendorRow = document.createElement('div');
      vendorRow.className = 'v3-shop-vendor-row';

      const vendorBadge = document.createElement('span');
      vendorBadge.className = 'v3-nameplate v3-shop-vendor-badge';

      const moodBadge = document.createElement('span');
      moodBadge.className = 'v3-seal-badge v3-shop-mood-badge';

      vendorRow.appendChild(vendorBadge);
      vendorRow.appendChild(moodBadge);
      titleCol.appendChild(title);
      titleCol.appendChild(vendorRow);

      const headerRight = document.createElement('div');
      headerRight.className = 'v3-shop-header-right';

      const coinPill = document.createElement('span');
      coinPill.className = 'v3-currency-pill v3-shop-currency-pill';
      coinPill.dataset.currency = 'underworldCoin';

      const timberPill = document.createElement('span');
      timberPill.className = 'v3-currency-pill v3-shop-currency-pill';
      timberPill.dataset.currency = 'agedTimber';

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'v3-close-seal v3-shop-close';
      closeBtn.dataset.action = 'leave_counter';
      closeBtn.addEventListener('click', () => {
        router?.pop?.();
      });

      headerRight.appendChild(coinPill);
      headerRight.appendChild(timberPill);
      headerRight.appendChild(closeBtn);
      header.appendChild(titleCol);
      header.appendChild(headerRight);

      // 1b. Dismissible spoiler-free onboarding tip
      const tipBanner = document.createElement('div');
      tipBanner.className = 'v3-onboarding-tip v3-shop-tip';
      tipBanner.style.display = isShopTipDismissed() ? 'none' : 'flex';
      const tipText = document.createElement('span');
      tipText.className = 'v3-shop-tip-text';
      const tipDismiss = document.createElement('button');
      tipDismiss.type = 'button';
      tipDismiss.className = 'v3-onboarding-tip-dismiss v3-shop-tip-dismiss';
      tipDismiss.dataset.action = 'dismiss_shop_tip';
      tipDismiss.addEventListener('click', () => {
        persistShopTipDismissed();
        tipBanner.style.display = 'none';
      });
      tipBanner.appendChild(tipText);
      tipBanner.appendChild(tipDismiss);

      // 2. Mode Tabs: Buy | Sell | Bargain
      const tabsRow = document.createElement('nav');
      tabsRow.className = 'v3-shop-tabs';

      const modeDefs = [
        { id: 'buy', key: 'shop_tab_buy', fb: 'Buy' },
        { id: 'sell', key: 'shop_tab_sell', fb: 'Sell' },
        { id: 'bargain', key: 'shop_tab_bargain', fb: 'Bargain' },
      ];
      const modeButtons = [];
      for (const m of modeDefs) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `v3-plaque-btn v3-shop-tab-btn${m.id === activeMode ? ' is-active' : ' is-secondary'}`;
        btn.dataset.mode = m.id;
        btn.addEventListener('click', () => {
          activeMode = m.id;
          bargainOpen = m.id === 'bargain';
          qty = 1;
          selectedItemId = null;
          render();
        });
        modeButtons.push({ btn, def: m });
        tabsRow.appendChild(btn);
      }

      // 3. Shopkeeper Dialogue Strip
      const dialogueBox = document.createElement('div');
      dialogueBox.className = 'v3-shop-dialogue';
      const dialogueText = document.createElement('p');
      dialogueText.className = 'v3-shop-dialogue-text';
      dialogueBox.appendChild(dialogueText);

      // 4. 2x3 Illustrated Shelf Grid
      const shelfWrap = document.createElement('div');
      shelfWrap.className = 'v3-shop-shelf-list v3-shop-shelf-grid';

      // 5. Item Detail, Stepper, Bargain Panel & Action Bar
      const detailPanel = document.createElement('section');
      detailPanel.className = 'v3-shop-detail-panel v3-shop-footer';

      const detailHeader = document.createElement('div');
      detailHeader.className = 'v3-shop-detail-header';
      const detailTitle = document.createElement('strong');
      detailTitle.className = 'v3-shop-detail-title';
      const detailPrice = document.createElement('span');
      detailPrice.className = 'v3-shop-detail-price';
      detailHeader.appendChild(detailTitle);
      detailHeader.appendChild(detailPrice);

      const detailDesc = document.createElement('p');
      detailDesc.className = 'v3-shop-detail-desc';

      const controlsRow = document.createElement('div');
      controlsRow.className = 'v3-shop-controls-row';

      const stepper = document.createElement('div');
      stepper.className = 'v3-shop-stepper';

      const minusBtn = document.createElement('button');
      minusBtn.type = 'button';
      minusBtn.className = 'v3-plaque-btn is-secondary v3-shop-step-btn';
      minusBtn.dataset.action = 'qty_minus';
      minusBtn.textContent = '-';
      minusBtn.addEventListener('click', () => {
        qty = Math.max(1, qty - 1);
        render();
      });

      const qtyVal = document.createElement('span');
      qtyVal.className = 'v3-shop-qty-val';

      let currentMaxAvail = 1;
      const plusBtn = document.createElement('button');
      plusBtn.type = 'button';
      plusBtn.className = 'v3-plaque-btn is-secondary v3-shop-step-btn';
      plusBtn.dataset.action = 'qty_plus';
      plusBtn.textContent = '+';
      plusBtn.addEventListener('click', () => {
        qty = Math.min(currentMaxAvail, qty + 1);
        render();
      });

      stepper.appendChild(minusBtn);
      stepper.appendChild(qtyVal);
      stepper.appendChild(plusBtn);

      const primaryBtn = document.createElement('button');
      primaryBtn.type = 'button';
      primaryBtn.className = 'v3-plaque-btn v3-shop-primary-btn';
      primaryBtn.dataset.action = 'confirm_trade';

      const haggleToggleBtn = document.createElement('button');
      haggleToggleBtn.type = 'button';
      haggleToggleBtn.className = 'v3-plaque-btn is-secondary v3-shop-haggle-toggle';
      haggleToggleBtn.dataset.action = 'toggle_bargain';
      haggleToggleBtn.addEventListener('click', () => {
        bargainOpen = !bargainOpen;
        render();
      });

      controlsRow.appendChild(stepper);
      controlsRow.appendChild(primaryBtn);
      controlsRow.appendChild(haggleToggleBtn);

      // Bargain Tactics Tray
      const bargainTray = document.createElement('div');
      bargainTray.className = 'v3-shop-bargain-tray';
      const bargainHeader = document.createElement('div');
      bargainHeader.className = 'v3-shop-bargain-meta';
      const patienceLabel = document.createElement('span');
      patienceLabel.className = 'v3-shop-patience';
      const discountLabel = document.createElement('span');
      discountLabel.className = 'v3-shop-discount-tag';
      bargainHeader.appendChild(patienceLabel);
      bargainHeader.appendChild(discountLabel);

      const tacticsRow = document.createElement('div');
      tacticsRow.className = 'v3-shop-tactics-row';
      const tacticButtons = [];
      for (const tactic of BARGAIN_TACTICS) {
        const tBtn = document.createElement('button');
        tBtn.type = 'button';
        tBtn.className = 'v3-plaque-btn is-secondary v3-shop-tactic-btn';
        tBtn.dataset.action = 'bargain_tactic';
        tBtn.dataset.tacticId = tactic.id;
        tBtn.addEventListener('click', () => {
          if (!selectedItemId || isSubmitting) return;
          isSubmitting = true;
          try {
            if (marketCtrl && typeof marketCtrl.submitBargain === 'function') {
              const res = marketCtrl.submitBargain(activeStallId, selectedItemId, tactic.id);
              statusBannerKind = res?.ok ? 'ok' : 'err';
              statusBannerText = res?.ok
                ? t('sys.shop.bargain_ok_toast', `Bargain succeeded (-${res.discountPct}% price)!`, { pct: res.discountPct })
                : (res?.reason === 'PATIENCE_EXHAUSTED'
                  ? t('shop_err_patience_exhausted', 'The vendor will not bargain further this visit.')
                  : t('sys.shop.bargain_fail_toast', 'Vendor declined this offer.'));
            } else {
              kernel?.eventBus?.emit?.('ui:shop-transaction', {
                mode: 'bargain',
                stallId: activeStallId,
                itemId: selectedItemId,
                tacticId: tactic.id,
                offeredDiscountPct: tactic.discountPct,
              });
            }
            render();
          } finally {
            isSubmitting = false;
          }
        });
        tacticButtons.push({ btn: tBtn, def: tactic });
        tacticsRow.appendChild(tBtn);
      }

      bargainTray.appendChild(bargainHeader);
      bargainTray.appendChild(tacticsRow);

      const reasonBanner = document.createElement('div');
      reasonBanner.className = 'v3-error-banner v3-shop-reason-banner';
      reasonBanner.dataset.shopReason = 'true';
      reasonBanner.style.display = 'none';

      const statusBanner = document.createElement('div');
      statusBanner.className = 'v3-shop-status-banner';

      detailPanel.appendChild(detailHeader);
      detailPanel.appendChild(detailDesc);
      detailPanel.appendChild(controlsRow);
      detailPanel.appendChild(bargainTray);
      detailPanel.appendChild(reasonBanner);
      detailPanel.appendChild(statusBanner);

      const runPrimaryTrade = (selectedEntry) => {
        if (!selectedEntry || isSubmitting) return;
        const now = Date.now();
        if (now - lastTradeAtMs < 140) return;
        lastTradeAtMs = now;
        isSubmitting = true;

        try {
          const itemId = selectedEntry.id;
          const itemLabel = t(selectedEntry.nameKey, selectedEntry.fallbackName || itemId);
          if (activeMode === 'sell') {
            if (marketCtrl && typeof marketCtrl.sellItem === 'function') {
              const res = marketCtrl.sellItem(activeStallId, itemId, qty);
              statusBannerKind = res?.ok ? 'ok' : 'err';
              statusBannerText = res?.ok
                ? t('sys.shop.sell_ok_toast', `Sold ${qty}x ${itemLabel} (+${res.totalPrice} Coin).`, {
                    qty,
                    item: itemLabel,
                    coin: res.totalPrice,
                  })
                : t('sys.shop.err_nothing_to_sell', 'Not enough quantity to sell.');
            } else {
              kernel?.eventBus?.emit?.('ui:shop-transaction', {
                mode: 'sell',
                stallId: activeStallId,
                itemId,
                qty,
              });
            }
          } else {
            if (marketCtrl && typeof marketCtrl.buyItem === 'function') {
              const res = marketCtrl.buyItem(activeStallId, itemId, qty);
              if (res?.ok) {
                statusBannerKind = 'ok';
                statusBannerText = t('sys.shop.buy_ok_toast', `Bought ${qty}x ${itemLabel} for ${res.totalPrice} Coin.`, {
                  qty,
                  item: itemLabel,
                  coin: res.totalPrice,
                });
              } else {
                statusBannerKind = 'err';
                statusBannerText = res?.reason === 'INSUFFICIENT_COIN'
                  ? t('sys.shop.err_need_coin', `Insufficient Coin (need ${res.totalPrice}).`, { coin: res.totalPrice })
                  : (res?.reason === 'OUT_OF_STOCK'
                    ? t('shop_err_out_of_stock', 'This item is temporarily out of stock.')
                    : t('sys.shop.err_trade_failed', 'Transaction could not be completed.'));
              }
            } else {
              kernel?.eventBus?.emit?.('ui:shop-transaction', {
                mode: 'buy',
                stallId: activeStallId,
                itemId,
                item: selectedEntry,
                qty,
              });
            }
          }
          render();
        } finally {
          isSubmitting = false;
        }
      };

      let currentSelectedEntry = null;
      primaryBtn.addEventListener('click', () => {
        runPrimaryTrade(currentSelectedEntry);
      });

      const render = () => {
        const snap = getSnapshot();
        const bs = snap.bargainState || {};
        const coin = snap.economy?.underworldCoin ?? 0;
        const timber = snap.materials?.agedTimber ?? 0;

        title.textContent = payload?.vendorName && !payload?.stall
          ? payload.vendorName
          : t(stallDef.nameKey, stallDef.viName || 'Fengdu Night Market');
        vendorBadge.textContent = stallDef.vendorNameKey
          ? t(stallDef.vendorNameKey, stallDef.vendorName || payload?.vendorName || '')
          : (stallDef.vendorName || payload?.vendorName || '');
        closeBtn.textContent = t('shop_leave_counter', 'Leave Counter');
        tipText.textContent = t('sys.shop.onboarding_tip', 'Select a shelf item, adjust +/- quantity, or negotiate price before buying.');
        tipDismiss.textContent = t('sys.ui.dismiss', 'Got It');
        haggleToggleBtn.textContent = t('shop_haggle_btn', 'Negotiate Price');

        for (const m of modeButtons) {
          m.btn.textContent = t(m.def.key, m.def.fb);
          const isCur = m.def.id === activeMode;
          m.btn.classList?.toggle?.('is-active', isCur);
          m.btn.classList?.toggle?.('is-secondary', !isCur);
        }

        for (const tb of tacticButtons) {
          tb.btn.textContent = t(tb.def.nameKey, tb.def.fallback);
          const lockedOut = Boolean(bs.lockedOut || (bs.patience ?? 0) <= 0);
          tb.btn.disabled = lockedOut;
          tb.btn.classList?.toggle?.('is-disabled', lockedOut);
        }

        coinPill.textContent = `${t('currency_underworld_coin', 'Coin')}: ${coin}`;
        timberPill.textContent = `${t('reno_mat_aged_timber', 'Aged Timber')}: ${timber}`;

        const moodKey = bs.moodKey || `shop_mood_${bs.mood || 'calm'}`;
        moodBadge.textContent = t(moodKey, bs.mood || 'Calm');
        const dialogueLine = bs.lastDialogueKey
          ? t(bs.lastDialogueKey, bs.lastDialogue || '')
          : (bs.lastDialogue || t(stallDef.greetingKey, stallDef.greeting || ''));
        dialogueText.textContent = `"${dialogueLine}"`;

        const listEntries = activeMode === 'sell' ? (snap.sellable || []) : (snap.items || []);
        if (!selectedItemId || !listEntries.some((e) => e.id === selectedItemId)) {
          selectedItemId = listEntries[0]?.id || null;
        }
        currentSelectedEntry = listEntries.find((e) => e.id === selectedItemId) || null;

        // Rebuild shelf grid
        shelfWrap.innerHTML = '';
        if (listEntries.length === 0) {
          const emptyMsg = document.createElement('div');
          emptyMsg.className = 'v3-empty-state v3-shop-empty';
          emptyMsg.dataset.shopEmpty = activeMode;
          emptyMsg.textContent = activeMode === 'sell'
            ? t('sys.shop.empty_sell', 'No items in satchel available to sell.')
            : t('sys.shop.empty_shelf', 'Stall shelf is currently empty.');
          shelfWrap.appendChild(emptyMsg);
        } else {
          const coinShort = t('sys.shop.coin_short', 'Coin');
          for (const entry of listEntries) {
            const isSel = entry.id === selectedItemId;
            const outOfStock = activeMode === 'sell' ? (entry.count || 0) <= 0 : (entry.stock || 0) <= 0;
            const card = document.createElement('div');
            card.className = `v3-shop-item-row v3-shop-card${isSel ? ' is-selected' : ''}${outOfStock ? ' is-out-of-stock' : ''}`;
            card.dataset.itemId = entry.id;

            const iconSeal = document.createElement('div');
            iconSeal.className = 'v3-shop-card-icon';
            const tint = entry.tintHex || '#b68d4c';
            iconSeal.style.background = `radial-gradient(circle at 50% 44%, ${tint}55 0%, rgba(26, 15, 14, 0.92) 72%)`;

            const medallion = document.createElement('div');
            medallion.className = 'v3-shop-card-medallion';
            medallion.style.borderColor = tint;
            medallion.appendChild(createShopItemIcon(entry.meshKind, tint));

            const catMeta = CATEGORY_KEY_MAP[entry.category || entry.kind] || CATEGORY_KEY_MAP.item;
            const catText = document.createElement('span');
            catText.className = 'v3-shop-card-cat';
            catText.textContent = t(catMeta.key, catMeta.fb);

            iconSeal.appendChild(medallion);
            iconSeal.appendChild(catText);
            if ((entry.yieldQty || 1) > 1 && activeMode !== 'sell') {
              const yieldBadge = document.createElement('span');
              yieldBadge.className = 'v3-shop-card-yield';
              yieldBadge.textContent = `x${entry.yieldQty}`;
              iconSeal.appendChild(yieldBadge);
            }

            const nameEl = document.createElement('div');
            nameEl.className = 'v3-shop-card-name';
            nameEl.textContent = t(entry.nameKey, entry.fallbackName || entry.name || entry.id);

            const metaRow = document.createElement('div');
            metaRow.className = 'v3-shop-card-meta';

            const priceEl = document.createElement('span');
            priceEl.className = 'v3-shop-card-price';
            if (activeMode === 'sell') {
              priceEl.textContent = `+${entry.sellPrice} ${coinShort}`;
            } else if (entry.effectivePrice < entry.basePrice) {
              priceEl.textContent = `${entry.effectivePrice} ${coinShort} (-${bs.activeDiscountPct}%)`;
            } else {
              priceEl.textContent = `${entry.effectivePrice} ${coinShort}`;
            }

            const stockEl = document.createElement('span');
            stockEl.className = 'v3-shop-card-stock';
            stockEl.textContent = activeMode === 'sell'
              ? t('sys.shop.stock_have', `Have: ${entry.count}`, { qty: entry.count })
              : t('sys.shop.stock_left', `Left: ${entry.stock}`, { qty: entry.stock });

            metaRow.appendChild(priceEl);
            metaRow.appendChild(stockEl);

            const selectBtn = document.createElement('button');
            selectBtn.type = 'button';
            selectBtn.className = `v3-plaque-btn v3-shop-card-select${isSel ? ' is-active' : ' is-secondary'}`;
            selectBtn.dataset.action = 'select_item';
            selectBtn.dataset.itemId = entry.id;
            selectBtn.textContent = isSel
              ? t('sys.shop.btn_selected', 'Selected')
              : t('sys.shop.btn_inspect', 'Select');
            selectBtn.addEventListener('click', () => {
              selectedItemId = entry.id;
              qty = 1;
              render();
            });

            card.appendChild(iconSeal);
            card.appendChild(nameEl);
            card.appendChild(metaRow);
            card.appendChild(selectBtn);
            shelfWrap.appendChild(card);
          }
        }

        // Update item detail & action bar with strict [1..maxAvailable] clamping & disabled reasons
        let disabledReason = '';
        if (currentSelectedEntry) {
          const rawAvail = activeMode === 'sell'
            ? (currentSelectedEntry.count || 0)
            : (currentSelectedEntry.stock || 0);
          currentMaxAvail = Math.max(1, rawAvail);
          qty = Math.max(1, Math.min(currentMaxAvail, qty));

          const unitPrice = activeMode === 'sell'
            ? currentSelectedEntry.sellPrice
            : (currentSelectedEntry.effectivePrice ?? currentSelectedEntry.basePrice);
          const total = unitPrice * qty;

          detailTitle.textContent = t(
            currentSelectedEntry.nameKey,
            currentSelectedEntry.fallbackName || currentSelectedEntry.id
          );
          detailPrice.textContent = activeMode === 'sell'
            ? t('sys.shop.sell_total', `Sell Value: +${total} Coin`, { total })
            : t('sys.shop.buy_total', `Total: ${total} Coin`, { total });

          const marketMeta = getMarketItemById(currentSelectedEntry.id);
          detailDesc.textContent = t(
            currentSelectedEntry.descKey || marketMeta?.descKey,
            currentSelectedEntry.fallbackDesc || marketMeta?.fallbackDesc || ''
          );
          qtyVal.textContent = String(qty);

          primaryBtn.textContent = activeMode === 'sell'
            ? t('shop_sell_now', 'Sell Now')
            : t('shop_buy_now', 'Buy Now');

          if (rawAvail <= 0) {
            disabledReason = activeMode === 'sell'
              ? t('sys.shop.err_nothing_to_sell', 'Not enough quantity to sell.')
              : t('shop_err_out_of_stock', 'This item is temporarily out of stock.');
          } else if (activeMode !== 'sell' && getSim() && total > coin) {
            disabledReason = t('sys.shop.err_need_coin', `Insufficient Coin (need ${total}).`, { coin: total });
          }

          const isDisabled = Boolean(disabledReason);
          primaryBtn.disabled = isDisabled;
          primaryBtn.classList?.toggle?.('is-disabled', isDisabled);
          minusBtn.disabled = qty <= 1;
          minusBtn.classList?.toggle?.('is-disabled', qty <= 1);
          plusBtn.disabled = qty >= currentMaxAvail;
          plusBtn.classList?.toggle?.('is-disabled', qty >= currentMaxAvail);
        } else {
          currentMaxAvail = 1;
          detailTitle.textContent = t('sys.shop.none_selected', 'No item selected');
          detailPrice.textContent = t('sys.shop.buy_total', 'Total: 0 Coin', { total: 0 });
          detailDesc.textContent = t('sys.shop.select_prompt', 'Select an item on the shelf to view details.');
          qtyVal.textContent = '1';
          primaryBtn.textContent = activeMode === 'sell'
            ? t('shop_sell_now', 'Sell Now')
            : t('shop_buy_now', 'Buy Now');
          primaryBtn.disabled = true;
          primaryBtn.classList?.toggle?.('is-disabled', true);
          minusBtn.disabled = true;
          plusBtn.disabled = true;
        }

        const showBargain = (bargainOpen || activeMode === 'bargain') && activeMode !== 'sell';
        bargainTray.style.display = showBargain ? 'flex' : 'none';
        haggleToggleBtn.style.display = activeMode === 'sell' ? 'none' : 'inline-flex';
        haggleToggleBtn.classList?.toggle?.('is-active', showBargain);

        patienceLabel.textContent = t('sys.shop.patience_label', `Patience: ${bs.patience ?? 0}/${bs.maxPatience ?? 3}`, {
          cur: bs.patience ?? 0,
          max: bs.maxPatience ?? 3,
        });
        discountLabel.textContent = bs.activeDiscountPct > 0
          ? t('sys.shop.discount_active', `Discount: -${bs.activeDiscountPct}%`, { pct: bs.activeDiscountPct })
          : t('sys.shop.discount_none', 'No discount active');

        if (disabledReason) {
          reasonBanner.style.display = 'flex';
          reasonBanner.textContent = disabledReason;
        } else if (showBargain && (bs.lockedOut || (bs.patience ?? 0) <= 0)) {
          reasonBanner.style.display = 'flex';
          reasonBanner.textContent = t('shop_err_patience_exhausted', 'The vendor will not bargain further this visit.');
        } else {
          reasonBanner.style.display = 'none';
        }

        if (statusBannerText) {
          statusBanner.style.display = 'block';
          statusBanner.textContent = statusBannerText;
          statusBanner.classList?.toggle?.('is-ok', statusBannerKind === 'ok');
          statusBanner.classList?.toggle?.('is-err', statusBannerKind === 'err');
        } else {
          statusBanner.style.display = 'none';
        }
      };

      drawer.appendChild(header);
      drawer.appendChild(tipBanner);
      drawer.appendChild(tabsRow);
      drawer.appendChild(dialogueBox);
      drawer.appendChild(shelfWrap);
      drawer.appendChild(detailPanel);

      const bus = kernel?.eventBus;
      if (bus && typeof bus.on === 'function') {
        unsubs.push(
          bus.on('market:transaction-complete', () => render()),
          bus.on('market:bargain-updated', () => render()),
          bus.on('inn:economy-changed', () => render()),
          bus.on('inn:inventory-changed', () => render()),
          bus.on('i18n:locale-changed', () => render())
        );
      }

      render();
      mountTarget.appendChild(drawer);
      drawerEl = drawer;
    },
    unmount() {
      for (const unsub of unsubs) {
        if (typeof unsub === 'function') unsub();
      }
      unsubs.length = 0;
      if (activeMarketCtrl && typeof activeMarketCtrl.closeStall === 'function') {
        activeMarketCtrl.closeStall(activeStallId);
      }
      activeMarketCtrl = null;
      if (drawerEl && drawerEl.parentNode) {
        drawerEl.parentNode.removeChild(drawerEl);
      }
      drawerEl = null;
    },
  };
}
