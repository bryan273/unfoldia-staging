/**
 * 07_satchel (SATCHEL_INVENTORY)
 * In-world silk-and-paper satchel ledger ("Muc Co, Anh Ngoc, Den Hon"):
 * - 4 functional category tabs (Relics, Herbs, Materials, Keepsakes) + All filter
 * - Single source of truth from InnSimulation + StoryContinuity + NarrativeDirector
 * - Custom inline SVG item icons, localized name/type/qty/badges/detail panel
 * - Explicit empty slot & empty category states; only real actions (Inspect 3D for discovered relics)
 * - Reactive updates on inn:inventory-changed, inn:economy-changed, i18n:locale-changed
 */

export const SATCHEL_CONTEXT_ID = 'SATCHEL_INVENTORY';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/ui/contexts/07_satchel',
  contextId: SATCHEL_CONTEXT_ID,
  phase: 'VS-M2 / VS-M6 / P2-2B',
  responsibility: 'Live 4-category ancient satchel synced with StoryContinuity & InnSimulation + 3D Relic inspect trigger',
});

const CATEGORY_DEFS = Object.freeze([
  { id: 'Relics', labelKey: 'sys.satchel.cat_relics', fallback: 'Relics' },
  { id: 'Herbs', labelKey: 'sys.satchel.cat_herbs', fallback: 'Herbs' },
  { id: 'Materials', labelKey: 'sys.satchel.cat_materials', fallback: 'Materials' },
  { id: 'Keepsakes', labelKey: 'sys.satchel.cat_keepsakes', fallback: 'Keepsakes' },
  { id: 'All', labelKey: 'sys.satchel.cat_all', fallback: 'All' },
]);

const HERB_AND_SEED_DEFS = Object.freeze({
  nguyet_lien: { nameKey: 'ing_nguyet_lien', fallbackName: 'Moon Lotus', descKey: 'market_desc_nguyet_lien', fallbackDesc: 'Wangchuan moon-kissed lotus petals.', type: 'herb', icon: 'herb' },
  lien_tam: { nameKey: 'ing_lien_tam', fallbackName: 'Lotus Heart', descKey: 'market_desc_lien_tam', fallbackDesc: 'Cooling lotus core balancing broth heat.', type: 'herb', icon: 'herb' },
  vu_diep: { nameKey: 'ing_vu_diep', fallbackName: 'Mist Leaf', descKey: 'market_desc_vu_diep', fallbackDesc: 'Night-dew leaves enhancing gentle clarity.', type: 'herb', icon: 'herb' },
  le_bi_ngan: { nameKey: 'ing_le_bi_ngan', fallbackName: 'Tear Spider-Lily', descKey: 'market_desc_le_bi_ngan', fallbackDesc: 'Crimson bloom awakening deep memory.', type: 'herb', icon: 'herb_red' },
  nuoc_lang: { nameKey: 'ing_nuoc_lang', fallbackName: 'Settled River Water', descKey: 'market_desc_nuoc_lang', fallbackDesc: 'Pure spring-settled Wangchuan base water.', type: 'herb', icon: 'water' },
  gung_am: { nameKey: 'ing_gung_am', fallbackName: 'Warm Ginger', descKey: 'market_desc_gung_am', fallbackDesc: 'Warming root dispelling riverside chill.', type: 'herb', icon: 'herb_warm' },
  seed_nguyet_lien: { nameKey: 'sys.satchel.seed_nguyet_lien', fallbackName: 'Moon Lotus Seeds', descKey: 'market_desc_seed_nguyet_lien', fallbackDesc: 'Plant in tilled Herb Garden beds.', type: 'seed', icon: 'seed' },
  seed_le_bi_ngan: { nameKey: 'sys.satchel.seed_le_bi_ngan', fallbackName: 'Tear Spider-Lily Seeds', descKey: 'market_desc_seed_le_bi_ngan', fallbackDesc: 'Rare seeds yielding Tear Spider-Lily.', type: 'seed', icon: 'seed' },
  seed_lien_tam: { nameKey: 'sys.satchel.seed_lien_tam', fallbackName: 'Lotus Heart Seeds', descKey: 'market_desc_seed_nguyet_lien', fallbackDesc: 'Plant in tilled Herb Garden beds.', type: 'seed', icon: 'seed' },
});

const MATERIAL_DEFS = Object.freeze({
  agedTimber: { nameKey: 'reno_mat_aged_timber', fallbackName: 'Aged Timber', descKey: 'market_desc_am_moc', fallbackDesc: 'Seasoned underworld timber for inn restoration.', icon: 'timber' },
  bluestone: { nameKey: 'reno_mat_bluestone', fallbackName: 'Bluestone', descKey: 'market_desc_thanh_thach', fallbackDesc: 'Cut courtyard and corridor stone slabs.', icon: 'stone' },
  celadonTile: { nameKey: 'reno_mat_celadon_tile', fallbackName: 'Celadon Tile', descKey: 'market_desc_ngoa_thanh_tu', fallbackDesc: 'Glazed jade roof tiles for upper pavilions.', icon: 'tile' },
  spiritSilk: { nameKey: 'reno_mat_spirit_silk', fallbackName: 'Spirit Silk', descKey: 'market_desc_linh_to', fallbackDesc: 'Woven spirit silk for screens and canopies.', icon: 'silk' },
});

const EXTRA_KEEPSAKE_DEFS = Object.freeze({
  huong_tram_am: { nameKey: 'market_item_huong_tram', fallbackName: 'Calming Incense', descKey: 'market_desc_huong_tram', fallbackDesc: 'Soothing incense for guest chambers.', type: 'consumable', icon: 'incense' },
  phap_khi_bua_ho_than: { nameKey: 'market_item_bua_ho_than', fallbackName: 'Soul-Steadying Talisman', descKey: 'market_desc_bua_ho_than', fallbackDesc: 'Cinnabar-inscribed charm.', type: 'keepsake', icon: 'artifact' },
  phap_khi_chuong_chieu_hon: { nameKey: 'market_item_chuong_chieu_hon', fallbackName: 'Bronze Spirit Bell', descKey: 'market_desc_chuong_chieu_hon', fallbackDesc: 'Clear-toned bronze bell.', type: 'keepsake', icon: 'bell' },
  phap_khi_muc_chu_sa: { nameKey: 'market_item_muc_chu_sa', fallbackName: 'Cinnabar Inkstone', descKey: 'market_desc_muc_chu_sa', fallbackDesc: 'Mineral red ink for ledger seals.', type: 'keepsake', icon: 'artifact' },
  qua_duong_pho_tra_sen: { nameKey: 'market_item_tra_sen', fallbackName: 'Night-Market Lotus Tea', descKey: 'market_desc_tra_sen', fallbackDesc: 'Fragrant tea gift box.', type: 'consumable', icon: 'gift' },
  qua_duong_pho_banh_que_hoa: { nameKey: 'market_item_banh_que_hoa', fallbackName: 'Osmanthus Honey Cake', descKey: 'market_desc_banh_que_hoa', fallbackDesc: 'Sweet pastry evoking mortal streets.', type: 'consumable', icon: 'gift' },
  qua_duong_pho_tui_thom: { nameKey: 'market_item_tui_thom', fallbackName: 'Embroidered Scent Sachet', descKey: 'market_desc_tui_thom', fallbackDesc: 'Silk pouch with dried blossoms.', type: 'keepsake', icon: 'gift' },
});

const ICON_GLYPHS = Object.freeze({
  relic_c0_hairpin: '簪',
  relic_c0_lantern: '燈',
  relic_c0_wet_letter: '書',
  relic_b2_cracked_bell: '铃',
  herb: '草',
  herb_red: '花',
  herb_warm: '姜',
  water: '水',
  seed: '種',
  timber: '木',
  stone: '石',
  tile: '瓦',
  silk: '絲',
  coin: '钱',
  merit: '德',
  spirit_stone: '灵',
  mirror: '镜',
  lantern: '灯',
  gift: '禮',
  artifact: '符',
  incense: '香',
  bell: '铃',
});

function createSvgIconElement(iconKind) {
  const makeFallback = () => {
    const fallback = document.createElement('span');
    fallback.className = 'v3-satchel-svg-fallback';
    fallback.textContent = ICON_GLYPHS[iconKind] || '物';
    return fallback;
  };
  if (typeof document === 'undefined' || typeof document.createElementNS !== 'function') {
    return makeFallback();
  }

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  if (!svg || typeof svg.setAttribute !== 'function' || typeof svg.appendChild !== 'function') {
    return makeFallback();
  }
  svg.setAttribute('viewBox', '0 0 32 32');
  svg.setAttribute('class', 'v3-satchel-item-svg');
  svg.setAttribute('aria-hidden', 'true');

  const add = (tag, attrs) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    svg.appendChild(node);
    return node;
  };

  add('circle', { cx: 16, cy: 16, r: 13.5, fill: 'rgba(18, 25, 34, 0.86)', stroke: '#b68d4c', 'stroke-width': 1.2 });

  if (iconKind === 'relic_c0_hairpin') {
    add('path', { d: 'M9 23 L22 9', stroke: '#efe0c2', 'stroke-width': 2, 'stroke-linecap': 'round' });
    add('path', { d: 'M18 11 C21 8, 25 9, 23 13 C21 15, 18 14, 18 11 Z', fill: '#7fa89b', stroke: '#efe0c2', 'stroke-width': 1 });
  } else if (iconKind === 'relic_c0_lantern' || iconKind === 'lantern') {
    add('rect', { x: 11, y: 9, width: 10, height: 13, rx: 2, fill: 'rgba(217, 155, 78, 0.25)', stroke: '#d99b4e', 'stroke-width': 1.4 });
    add('path', { d: 'M13 7 H19 M16 7 V9 M13 22 H19 M16 22 V25', stroke: '#efe0c2', 'stroke-width': 1.3, 'stroke-linecap': 'round' });
  } else if (iconKind === 'relic_c0_wet_letter') {
    add('rect', { x: 8, y: 10, width: 16, height: 12, rx: 1, fill: 'rgba(239, 229, 207, 0.16)', stroke: '#efe5cf', 'stroke-width': 1.3 });
    add('path', { d: 'M8 11 L16 17 L24 11', fill: 'none', stroke: '#b68d4c', 'stroke-width': 1.2 });
    add('circle', { cx: 16, cy: 17, r: 2.2, fill: '#9e2b22' });
  } else if (iconKind === 'relic_b2_cracked_bell' || iconKind === 'bell') {
    add('path', { d: 'M11 20 C11 13, 13 9, 16 9 C19 9, 21 13, 21 20 Z', fill: 'rgba(217, 155, 78, 0.3)', stroke: '#d99b4e', 'stroke-width': 1.4 });
    add('path', { d: 'M9 20 H23', stroke: '#efe0c2', 'stroke-width': 1.4, 'stroke-linecap': 'round' });
    add('circle', { cx: 16, cy: 22.5, r: 1.5, fill: '#efe0c2' });
  } else if (iconKind === 'herb' || iconKind === 'herb_red' || iconKind === 'herb_warm') {
    const petalCol = iconKind === 'herb_red' ? '#c94638' : iconKind === 'herb_warm' ? '#d99b4e' : '#7fa89b';
    add('path', { d: 'M16 24 V12', stroke: '#9fc7ba', 'stroke-width': 1.4, 'stroke-linecap': 'round' });
    add('path', { d: 'M16 16 C11 14, 9 10, 13 8 C15 10, 16 13, 16 16 Z', fill: petalCol });
    add('path', { d: 'M16 16 C21 14, 23 10, 19 8 C17 10, 16 13, 16 16 Z', fill: petalCol });
  } else if (iconKind === 'seed') {
    add('ellipse', { cx: 13, cy: 16, rx: 3, ry: 4.5, fill: '#b68d4c', stroke: '#efe0c2', 'stroke-width': 1 });
    add('ellipse', { cx: 19, cy: 17, rx: 2.8, ry: 4.2, fill: '#7fa89b', stroke: '#efe0c2', 'stroke-width': 1 });
  } else if (iconKind === 'water') {
    add('path', { d: 'M16 8 C16 8, 22 15, 22 19 A6 6 0 0 1 10 19 C10 15, 16 8, 16 8 Z', fill: 'rgba(127, 168, 155, 0.35)', stroke: '#9fc7ba', 'stroke-width': 1.4 });
  } else if (iconKind === 'timber' || iconKind === 'stone' || iconKind === 'tile' || iconKind === 'silk') {
    const strokeCol = iconKind === 'tile' ? '#9fc7ba' : iconKind === 'silk' ? '#dfcfb0' : '#d99b4e';
    add('rect', { x: 9, y: 11, width: 14, height: 10, rx: 1.2, fill: 'rgba(182, 141, 76, 0.22)', stroke: strokeCol, 'stroke-width': 1.4 });
    add('path', { d: 'M9 16 H23', stroke: strokeCol, 'stroke-width': 1.1 });
  } else if (iconKind === 'coin' || iconKind === 'merit' || iconKind === 'spirit_stone') {
    const fillCol = iconKind === 'merit' ? '#7fa89b' : iconKind === 'spirit_stone' ? '#9fc7ba' : '#d99b4e';
    add('circle', { cx: 16, cy: 16, r: 7.5, fill: 'rgba(217, 155, 78, 0.2)', stroke: fillCol, 'stroke-width': 1.5 });
    add('rect', { x: 13.5, y: 13.5, width: 5, height: 5, fill: 'none', stroke: fillCol, 'stroke-width': 1.2 });
  } else {
    add('polygon', { points: '16,8 23,16 16,24 9,16', fill: 'rgba(158, 43, 34, 0.35)', stroke: '#efe0c2', 'stroke-width': 1.3 });
  }

  return svg;
}

export function createSatchelContext({ kernel, i18n, uiRouter } = {}) {
  let modalEl = null;
  let unsubs = [];

  const getI18n = () => i18n || kernel?.i18n || null;
  const t = (key, fb = null, params = null) => getI18n()?.t?.(key, fb ?? key, params) || fb || key;

  const buildLiveData = (payload) => {
    const nd = kernel?.narrativeDirector || null;
    const sim = payload?.innSimulation || kernel?.sharedInnSimulation || kernel?.activeRegion?.innSimulation || null;

    const eco = payload?.economy || sim?.economy || null;
    const mats = payload?.materials || sim?.materials || null;
    const inv = payload?.inventory || sim?.inventory || null;

    // 1. Relics from NarrativeDirector (Case C0 + Case B2) & StoryContinuity
    const relicItems = [];
    const rawRelics = Array.isArray(payload?.relics)
      ? payload.relics
      : [
          ...(Array.isArray(nd?.caseC0File?.relics3D) ? nd.caseC0File.relics3D : []),
          ...(Array.isArray(nd?.case16Dossier?.relics3D) ? nd.case16Dossier.relics3D : []),
        ];

    const seenRelicIds = new Set();
    for (const r of rawRelics) {
      if (!r?.relicId || seenRelicIds.has(r.relicId)) continue;
      seenRelicIds.add(r.relicId);
      const custody = nd?.storyContinuity?.getItemCustody?.(r.relicId);
      const isB2Bell = r.relicId === 'relic_b2_cracked_bell';
      const handedAway = custody && custody.holderId !== 'player' && custody.holderId !== 'world_prop' && !(isB2Bell && custody.holderId === 'npc_tabby_cat');
      if (handedAway) continue;

      const isDiscovered = Boolean(
        r.discovered ||
        custody?.holderId === 'player' ||
        (isB2Bell && nd?.case16State?.bellMirrored)
      );
      if (!isDiscovered) continue;

      const descKey = r.descKey || (r.relicId === 'relic_c0_hairpin'
        ? 'nar.relic.c0_hairpin.desc'
        : r.relicId === 'relic_c0_lantern'
          ? 'nar.relic.c0_lantern.desc'
          : r.relicId === 'relic_c0_wet_letter'
            ? 'nar.relic.c0_wet_letter.desc'
            : 'nar.quest.b2.context');

      relicItems.push({
        id: r.relicId,
        category: 'Relics',
        name: t(r.nameKey, r.relicId),
        qty: 1,
        typeLabel: t('sys.satchel.type_relic', 'Relic'),
        badgeLabel: t('sys.satchel.badge_quest_locked', 'Quest Item'),
        badgeTone: 'quest',
        desc: t(descKey, ''),
        icon: r.relicId,
        canInspect3D: true,
      });
    }

    // 2. Herbs & Seeds from InnSimulation.inventory
    const herbItems = [];
    if (inv && typeof inv === 'object') {
      for (const [itemId, rawQty] of Object.entries(inv)) {
        const qty = Math.max(0, Number(rawQty) || 0);
        if (qty <= 0) continue;
        const def = HERB_AND_SEED_DEFS[itemId];
        if (!def && !itemId.startsWith('seed_')) continue;
        const isSeed = def?.type === 'seed' || itemId.startsWith('seed_');
        herbItems.push({
          id: itemId,
          category: 'Herbs',
          name: def ? t(def.nameKey, def.fallbackName) : itemId,
          qty,
          typeLabel: isSeed ? t('sys.satchel.type_seed', 'Seed') : t('sys.satchel.type_herb', 'Spirit Herb'),
          badgeLabel: t('sys.satchel.badge_consumable', 'Consumable'),
          badgeTone: 'consumable',
          desc: def ? t(def.descKey, def.fallbackDesc) : '',
          icon: def?.icon || (isSeed ? 'seed' : 'herb'),
          canInspect3D: false,
        });
      }
    }

    // 3. Materials from InnSimulation.materials
    const materialItems = [];
    if (mats && typeof mats === 'object') {
      for (const [matId, def] of Object.entries(MATERIAL_DEFS)) {
        const qty = Math.max(0, Number(mats[matId]) || 0);
        if (qty <= 0) continue;
        materialItems.push({
          id: matId,
          category: 'Materials',
          name: t(def.nameKey, def.fallbackName),
          qty,
          typeLabel: t('sys.satchel.type_material', 'Material'),
          badgeLabel: t('sys.satchel.badge_material', 'Building Material'),
          badgeTone: 'material',
          desc: t(def.descKey, def.fallbackDesc),
          icon: def.icon,
          canInspect3D: false,
        });
      }
    }

    // 4. Keepsakes & Currencies (strictly real held items/balances)
    const keepsakeItems = [];
    if (eco && typeof eco === 'object') {
      const currencyDefs = [
        { id: 'underworldCoin', nameKey: 'currency_underworld_coin', fb: 'Underworld Coin', descKey: 'sys.satchel.desc_currency_coin', descFb: 'Underworld currency.', icon: 'coin' },
        { id: 'merit', nameKey: 'currency_merit', fb: 'Merit', descKey: 'sys.satchel.desc_currency_merit', descFb: 'Earned merit.', icon: 'merit' },
        { id: 'spiritStone', nameKey: 'currency_spirit_stone', fb: 'Spirit Stone', descKey: 'sys.satchel.desc_currency_stone', descFb: 'Spirit crystal.', icon: 'spirit_stone' },
      ];
      for (const c of currencyDefs) {
        const val = Math.max(0, Number(eco[c.id]) || 0);
        if (val <= 0) continue;
        keepsakeItems.push({
          id: c.id,
          category: 'Keepsakes',
          name: t(c.nameKey, c.fb),
          qty: val,
          typeLabel: t('sys.satchel.type_currency', 'Currency'),
          badgeLabel: t('sys.satchel.badge_consumable', 'Consumable'),
          badgeTone: 'currency',
          desc: t(c.descKey, c.descFb),
          icon: c.icon,
          canInspect3D: false,
        });
      }
    }

    const hasMirror = Boolean(
      (inv && Number(inv.soul_mirror) > 0) ||
      nd?.case16State?.mirrorConsentGranted ||
      nd?.storyContinuity?.isItemInPlayerSatchel?.('soul_mirror')
    );
    if (hasMirror) {
      keepsakeItems.push({
        id: 'soul_mirror',
        category: 'Keepsakes',
        name: t('relic_soul_mirror', 'Soul Mirror'),
        qty: 1,
        typeLabel: t('sys.satchel.type_keepsake', 'Keepsake'),
        badgeLabel: t('sys.satchel.badge_quest_locked', 'Quest Item'),
        badgeTone: 'quest',
        desc: t('sys.satchel.desc_soul_mirror', 'Ancient bronze mirror revealing lingering echoes.'),
        icon: 'mirror',
        canInspect3D: false,
      });
    }

    const hasLantern = Boolean(
      (inv && Number(inv.soul_lantern) > 0) ||
      nd?.storyContinuity?.isItemInPlayerSatchel?.('soul_lantern') ||
      nd?.storyContinuity?.knowsFact?.('fact_c0_counter_scout')
    );
    if (hasLantern) {
      keepsakeItems.push({
        id: 'soul_lantern',
        category: 'Keepsakes',
        name: t('relic_soul_lantern', 'Soul-Guiding Lantern'),
        qty: 1,
        typeLabel: t('sys.satchel.type_keepsake', 'Keepsake'),
        badgeLabel: t('sys.satchel.badge_quest_locked', 'Quest Item'),
        badgeTone: 'quest',
        desc: t('sys.satchel.desc_soul_lantern', 'Oil lantern guiding the assistant along Wangchuan shore.'),
        icon: 'lantern',
        canInspect3D: false,
      });
    }

    if (nd?.caseC0File?.finalOutcome?.keepsakeId) {
      const ksId = nd.caseC0File.finalOutcome.keepsakeId;
      keepsakeItems.push({
        id: ksId,
        category: 'Keepsakes',
        name: t('nar.relic.c0_hairpin.name', ksId),
        qty: 1,
        typeLabel: t('sys.satchel.type_keepsake', 'Keepsake'),
        badgeLabel: t('sys.satchel.badge_quest_locked', 'Quest Item'),
        badgeTone: 'quest',
        desc: t('nar.relic.c0_hairpin.desc', ''),
        icon: 'relic_c0_hairpin',
        canInspect3D: false,
      });
    }

    if (inv && typeof inv === 'object') {
      for (const [itemId, rawQty] of Object.entries(inv)) {
        const qty = Math.max(0, Number(rawQty) || 0);
        if (qty <= 0) continue;
        if (HERB_AND_SEED_DEFS[itemId] || itemId.startsWith('seed_') || itemId === 'soul_mirror' || itemId === 'soul_lantern') {
          continue;
        }
        const extra = EXTRA_KEEPSAKE_DEFS[itemId];
        keepsakeItems.push({
          id: itemId,
          category: 'Keepsakes',
          name: extra ? t(extra.nameKey, extra.fallbackName) : itemId,
          qty,
          typeLabel: t('sys.satchel.type_keepsake', 'Keepsake'),
          badgeLabel: extra?.type === 'consumable'
            ? t('sys.satchel.badge_consumable', 'Consumable')
            : t('sys.satchel.badge_quest_locked', 'Quest Item'),
          badgeTone: extra?.type === 'consumable' ? 'consumable' : 'quest',
          desc: extra ? t(extra.descKey, extra.fallbackDesc) : '',
          icon: extra?.icon || 'gift',
          canInspect3D: false,
        });
      }
    }

    const byCategory = {
      Relics: relicItems,
      Herbs: herbItems,
      Materials: materialItems,
      Keepsakes: keepsakeItems,
      All: [...relicItems, ...herbItems, ...materialItems, ...keepsakeItems],
    };

    return {
      eco: eco || { underworldCoin: 0, merit: 0, spiritStone: 0 },
      byCategory,
    };
  };

  return {
    id: SATCHEL_CONTEXT_ID,
    cameraRig: null,
    lockPlayerMovement: true,
    timeScale: 0.0,
    freezeMainWorldPass: true,
    mount(payload = null, router = uiRouter) {
      const mountTarget = router?.rootElement;
      if (!mountTarget) return;

      let activeTab = CATEGORY_DEFS.some((c) => c.id === payload?.tab) ? payload.tab : 'Relics';
      let selectedItemId = payload?.selectedItemId || null;

      const modal = document.createElement('section');
      modal.className = 'v3-scroll-panel v3-satchel-modal v3-interactive';
      modal.dataset.contextId = SATCHEL_CONTEXT_ID;

      const header = document.createElement('div');
      header.className = 'v3-satchel-header';

      const titleGroup = document.createElement('div');
      titleGroup.className = 'v3-satchel-title-group';
      const title = document.createElement('h3');
      title.className = 'v3-title-ink v3-satchel-title';
      titleGroup.appendChild(title);

      const currencyBar = document.createElement('div');
      currencyBar.className = 'v3-satchel-currencies';
      const coinPill = document.createElement('span');
      coinPill.className = 'v3-currency-pill v3-satchel-currency-pill';
      const meritPill = document.createElement('span');
      meritPill.className = 'v3-currency-pill v3-satchel-currency-pill';
      const stonePill = document.createElement('span');
      stonePill.className = 'v3-currency-pill v3-satchel-currency-pill';
      currencyBar.appendChild(coinPill);
      currencyBar.appendChild(meritPill);
      currencyBar.appendChild(stonePill);

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'v3-close-seal v3-satchel-close';
      closeBtn.dataset.action = 'close_satchel';
      closeBtn.addEventListener('click', () => router?.pop?.());

      header.appendChild(titleGroup);
      header.appendChild(currencyBar);
      header.appendChild(closeBtn);

      const tabRow = document.createElement('div');
      tabRow.className = 'v3-tab-row v3-satchel-tabs';

      const body = document.createElement('div');
      body.className = 'v3-satchel-body';

      const grid = document.createElement('div');
      grid.className = 'v3-satchel-grid';

      const detailPanel = document.createElement('aside');
      detailPanel.className = 'v3-satchel-detail';

      body.appendChild(grid);
      body.appendChild(detailPanel);

      const tabButtons = [];

      const renderDetail = (item) => {
        detailPanel.innerHTML = '';
        if (!item) {
          const emptyPrompt = document.createElement('div');
          emptyPrompt.className = 'v3-empty-state v3-satchel-detail-empty';
          emptyPrompt.textContent = t('sys.satchel.detail_select_prompt', 'Select an item to inspect its notes.');
          detailPanel.appendChild(emptyPrompt);
          return;
        }

        const top = document.createElement('div');
        top.className = 'v3-satchel-detail-top';
        top.appendChild(createSvgIconElement(item.icon));

        const titleWrap = document.createElement('div');
        titleWrap.className = 'v3-satchel-detail-titles';

        const nameEl = document.createElement('h4');
        nameEl.className = 'v3-title-ink v3-satchel-detail-name';
        nameEl.textContent = item.name;

        const metaEl = document.createElement('div');
        metaEl.className = 'v3-satchel-detail-meta';
        metaEl.textContent = `${item.typeLabel} · ${t('sys.satchel.qty_label', `Qty: ${item.qty}`, { qty: item.qty })}`;

        titleWrap.appendChild(nameEl);
        titleWrap.appendChild(metaEl);
        top.appendChild(titleWrap);

        const badge = document.createElement('span');
        badge.className = `v3-seal-badge v3-satchel-state-badge is-${item.badgeTone || 'consumable'}`;
        badge.textContent = item.badgeLabel;

        const desc = document.createElement('p');
        desc.className = 'v3-satchel-detail-desc';
        desc.textContent = item.desc || item.typeLabel;

        detailPanel.appendChild(top);
        detailPanel.appendChild(badge);
        detailPanel.appendChild(desc);

        if (item.canInspect3D) {
          const inspectBtn = document.createElement('button');
          inspectBtn.type = 'button';
          inspectBtn.className = 'v3-plaque-btn v3-satchel-inspect-btn';
          inspectBtn.dataset.action = 'inspect_relic_3d';
          inspectBtn.dataset.relicId = item.id;
          inspectBtn.textContent = t('sys.satchel.btn_inspect_3d', 'Inspect 3D Relic');
          inspectBtn.addEventListener('click', () => {
            kernel?.eventBus?.emit?.('ui:relic-inspect', { relicId: item.id, itemName: item.name });
            router?.replace?.('SOUL_CASE_INVESTIGATION', {
              tab: 'RELICS',
              relicId: item.id,
              relicName: item.name,
            });
          });
          detailPanel.appendChild(inspectBtn);
        }
      };

      const renderAll = () => {
        title.textContent = t('sys.satchel.title', 'Assistant Satchel');
        closeBtn.textContent = t('sys.ui.close', 'Close');

        const { eco, byCategory } = buildLiveData(payload);
        coinPill.textContent = `${t('currency_underworld_coin', 'Underworld Coin')}: ${eco.underworldCoin ?? 0}`;
        meritPill.textContent = `${t('currency_merit', 'Merit')}: ${eco.merit ?? 0}`;
        stonePill.textContent = `${t('currency_spirit_stone', 'Spirit Stone')}: ${eco.spiritStone ?? 0}`;

        for (const entry of tabButtons) {
          const count = (byCategory[entry.cat.id] || []).length;
          entry.btn.textContent = `${t(entry.cat.labelKey, entry.cat.fallback)} (${count})`;
          const isAct = entry.cat.id === activeTab;
          entry.btn.className = `v3-ink-tab v3-satchel-tab${isAct ? ' is-active' : ''}`;
          entry.btn.setAttribute?.('aria-selected', isAct ? 'true' : 'false');
        }

        grid.innerHTML = '';
        const items = byCategory[activeTab] || [];

        if (items.length === 0) {
          const emptyBox = document.createElement('div');
          emptyBox.className = 'v3-empty-state v3-satchel-empty-cat';
          emptyBox.dataset.emptyCategory = activeTab;
          emptyBox.textContent = t('sys.satchel.empty_category', 'This satchel pocket is currently empty.');
          grid.appendChild(emptyBox);
          renderDetail(null);
          return;
        }

        let selectedItem = items.find((it) => it.id === selectedItemId) || items[0];
        selectedItemId = selectedItem?.id || null;

        for (const item of items) {
          const slot = document.createElement('button');
          slot.type = 'button';
          const isSelected = selectedItem && selectedItem.id === item.id;
          slot.className = `v3-item-slot v3-satchel-slot${isSelected ? ' is-selected' : ''}`;
          slot.dataset.itemId = item.id;
          slot.setAttribute?.('aria-selected', isSelected ? 'true' : 'false');

          const topRow = document.createElement('div');
          topRow.className = 'v3-satchel-slot-top';
          topRow.appendChild(createSvgIconElement(item.icon));

          const qtyBadge = document.createElement('span');
          qtyBadge.className = 'v3-satchel-qty-badge';
          qtyBadge.textContent = `x${item.qty}`;
          topRow.appendChild(qtyBadge);

          const label = document.createElement('div');
          label.className = 'v3-satchel-item-name';
          label.textContent = item.name;

          const subRow = document.createElement('div');
          subRow.className = 'v3-satchel-item-sub';
          const typeTag = document.createElement('span');
          typeTag.className = 'v3-satchel-item-type';
          typeTag.textContent = item.typeLabel;
          const stateTag = document.createElement('span');
          stateTag.className = `v3-satchel-badge-mini is-${item.badgeTone || 'consumable'}`;
          stateTag.textContent = item.badgeLabel;
          subRow.appendChild(typeTag);
          subRow.appendChild(stateTag);

          slot.appendChild(topRow);
          slot.appendChild(label);
          slot.appendChild(subRow);

          slot.addEventListener('click', () => {
            selectedItemId = item.id;
            renderAll();
          });

          grid.appendChild(slot);
        }

        // Render explicit empty slots to fill out the ledger grid cleanly
        const targetSlots = Math.max(8, Math.ceil(items.length / 4) * 4);
        for (let i = items.length; i < targetSlots; i++) {
          const emptySlot = document.createElement('div');
          emptySlot.className = 'v3-satchel-slot is-empty';
          emptySlot.dataset.emptySlot = 'true';
          const emptyLbl = document.createElement('span');
          emptyLbl.className = 'v3-satchel-empty-slot-label';
          emptyLbl.textContent = t('sys.satchel.empty_slot_label', 'Empty Slot');
          emptySlot.appendChild(emptyLbl);
          grid.appendChild(emptySlot);
        }

        renderDetail(selectedItem);
      };

      for (const cat of CATEGORY_DEFS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `v3-ink-tab v3-satchel-tab${cat.id === activeTab ? ' is-active' : ''}`;
        btn.dataset.tabId = cat.id;
        btn.addEventListener('click', () => {
          activeTab = cat.id;
          selectedItemId = null;
          renderAll();
        });
        tabButtons.push({ cat, btn });
        tabRow.appendChild(btn);
      }

      renderAll();

      if (kernel?.eventBus && typeof kernel.eventBus.on === 'function') {
        unsubs.push(
          kernel.eventBus.on('inn:inventory-changed', () => renderAll()),
          kernel.eventBus.on('inn:economy-changed', () => renderAll()),
          kernel.eventBus.on('i18n:locale-changed', () => renderAll())
        );
      }

      modal.appendChild(header);
      modal.appendChild(tabRow);
      modal.appendChild(body);
      mountTarget.appendChild(modal);
      modalEl = modal;
    },
    unmount() {
      for (const unsub of unsubs) {
        if (typeof unsub === 'function') unsub();
      }
      unsubs = [];
      if (modalEl && modalEl.parentNode) {
        modalEl.parentNode.removeChild(modalEl);
      }
      modalEl = null;
    },
  };
}
