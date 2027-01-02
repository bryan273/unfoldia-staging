/**
 * 11_map (WORLD_AND_ESTATE_MAP)
 * Dual-mode Underworld Cartography ("Muc Co, Anh Ngoc, Den Hon"):
 * 1. 12 Realms 2.5D/3D Sandtable (WorldMapSandtable on WorldMap25DRig) with Current,
 *    Visited/Unlocked, Corridor-Locked, and Fog-of-War legend + strict fast-travel gating
 * 2. 16-Zone Tam Sinh Quan Architectural Floor Plan (INN_ZONE_SPECS) with floor filters
 * - 100% localized via i18n.t() + safe fallbacks for i18n === undefined / payload === null
 * - Dirty-checked beacon projection loop (zero redundant DOM style mutations)
 * - >= 44x44px controls (yaw, zoom, travel, zone boxes) + 844x390 responsive layout
 */

import { SANDTABLE_REALM_SPECS, FUTURE_FOG_REALM_IDS } from '../../world/WorldGraph.js';
import { INN_ZONE_SPECS } from '../../inn/TamSinhQuanCompound.js';
import {
  createFreshV3,
  ensureWorldDiscoveryState,
  evaluateFastTravelEligibility,
} from '../../core/SaveStoreV3.js';
import { WorldMapSandtable } from '../../world/WorldMapSandtable.js';

export const MAP_CONTEXT_ID = 'WORLD_AND_ESTATE_MAP';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/ui/contexts/11_map',
  contextId: MAP_CONTEXT_ID,
  phase: 'VS-M5 / P2-2A',
  responsibility: '12 Realms 2.5D/3D sandtable with Fog of War & strict fast-travel gating + 16-zone Tam Sinh Quan floor plan',
});

const SETTINGS_STORAGE_KEY = 'TSQ-V3/settings';

const FLOOR_FILTERS = Object.freeze([
  { id: 'all', key: 'sys.map.filter_all', fb: 'Đủ 16 Khu' },
  { id: 'ground', key: 'sys.map.filter_ground', fb: 'Tầng Trệt' },
  { id: 'upper', key: 'sys.map.filter_upper', fb: 'Lầu Trên' },
  { id: 'special', key: 'sys.map.filter_special', fb: 'Dược Viên & Mật Thất' },
]);

function readMapTipDismissed() {
  try {
    const raw = globalThis.localStorage?.getItem?.(SETTINGS_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.onboardingDismissed) && parsed.onboardingDismissed.includes('map_fast_travel');
  } catch {
    return false;
  }
}

function persistMapTipDismissed() {
  try {
    const raw = globalThis.localStorage?.getItem?.(SETTINGS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const cur = Array.isArray(parsed?.onboardingDismissed) ? parsed.onboardingDismissed : [];
    if (!cur.includes('map_fast_travel')) cur.push('map_fast_travel');
    globalThis.localStorage?.setItem?.(SETTINGS_STORAGE_KEY, JSON.stringify({ ...parsed, onboardingDismissed: cur }));
  } catch {
    // Ignore storage unavailability in headless mock DOM
  }
}

export function createMapContext({ kernel, i18n, uiRouter } = {}) {
  let rootWrapEl = null;
  let sandtable = null;
  let rafLabelId = 0;
  let canvasCleanupFns = [];
  let localeUnsub = null;
  let localTipDismissed = false;

  const getI18n = () => i18n || kernel?.i18n || null;
  const t = (key, fb = null, params = null) => getI18n()?.t?.(key, fb ?? key, params) || fb || key;

  const stopLabelSync = () => {
    if (rafLabelId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafLabelId);
    }
    rafLabelId = 0;
    for (let i = 0; i < canvasCleanupFns.length; i++) {
      canvasCleanupFns[i]();
    }
    canvasCleanupFns.length = 0;
  };

  const disposeSandtable = () => {
    if (kernel?.setOverrideScene) {
      kernel.setOverrideScene(null, null);
    }
    if (sandtable) {
      sandtable.dispose();
      sandtable = null;
    }
  };

  return {
    id: MAP_CONTEXT_ID,
    cameraRig: 'WorldMap25DRig',
    lockPlayerMovement: true,
    timeScale: 0.0,
    freezeMainWorldPass: false,
    mount(payload = null, router = uiRouter) {
      const mountTarget = router?.rootElement;
      if (!mountTarget) return;

      stopLabelSync();
      disposeSandtable();
      if (localeUnsub) {
        localeUnsub();
        localeUnsub = null;
      }

      let mode = payload?.mode === 'estate' ? 'estate' : 'realms';
      let floorFilter = 'all';
      const activeRegionId = kernel?.activeRegion?.regionId || 'reg_11_inn';
      let selectedRealmId = payload?.selectedRealmId
        || (SANDTABLE_REALM_SPECS.some((s) => s.id === activeRegionId) ? activeRegionId : 'reg_11_inn');
      let selectedZoneId = payload?.selectedZoneId || 'inn_front_hall';
      let lockAlertMessage = '';
      let lockAlertError = false;
      let isTraveling = false;
      let camDistance = 19.4;

      const readSaveState = () => {
        const saved = kernel?.saveStore?.read?.('auto');
        if (saved) return saved;
        return createFreshV3({ saveSlot: 'auto' });
      };

      kernel?.cameraDirector?.transitionTo?.('WorldMap25DRig', {
        fov: 36,
        target: [2.2, 0.55, -0.15],
        distance: camDistance,
        pitch: 40 * (Math.PI / 180),
        yaw: 0,
        bounds: { minX: -7.5, maxX: 8.5, minZ: -5.5, maxZ: 5.5 },
      });

      const activate3DSandtable = () => {
        if (!sandtable) {
          sandtable = new WorldMapSandtable({
            saveStore: kernel?.saveStore || null,
            activeRegionId,
            selectedRealmId,
          });
        }
        sandtable.refreshDiscoveryState(readSaveState());
        kernel?.setOverrideScene?.(sandtable.scene, sandtable);
      };

      if (mode === 'realms') {
        activate3DSandtable();
      }

      const wrap = document.createElement('div');
      wrap.className = 'v3-map-screen-wrap';
      wrap.dataset.contextId = MAP_CONTEXT_ID;

      const stageLeft = document.createElement('div');
      stageLeft.className = 'v3-map-stage-left v3-interactive';

      const panel = document.createElement('aside');
      panel.className = 'v3-lacquer-panel v3-map-overlay v3-interactive';
      panel.dataset.contextId = MAP_CONTEXT_ID;

      const header = document.createElement('div');
      header.className = 'v3-dialogue-header';

      const title = document.createElement('h3');
      title.className = 'v3-title-serif';

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'v3-close-seal';
      closeBtn.dataset.action = 'close_map';
      closeBtn.addEventListener('click', () => router?.pop?.());

      header.appendChild(title);
      header.appendChild(closeBtn);

      const toggleRow = document.createElement('div');
      toggleRow.className = 'v3-tab-row';

      const realmsBtn = document.createElement('button');
      realmsBtn.type = 'button';
      realmsBtn.className = 'v3-plaque-btn is-active';
      realmsBtn.dataset.action = 'mode_realms';

      const estateBtn = document.createElement('button');
      estateBtn.type = 'button';
      estateBtn.className = 'v3-plaque-btn is-secondary';
      estateBtn.dataset.action = 'mode_estate';

      toggleRow.appendChild(realmsBtn);
      toggleRow.appendChild(estateBtn);

      const legendEl = document.createElement('div');
      legendEl.className = 'v3-map-legend';
      legendEl.dataset.mapLegend = 'true';

      const tipWrap = document.createElement('div');
      tipWrap.className = 'v3-map-onboarding';

      const summaryBar = document.createElement('div');
      summaryBar.className = 'v3-map-summary-bar';

      const detailCard = document.createElement('div');
      detailCard.className = 'v3-map-detail-card';

      const alertBanner = document.createElement('div');
      alertBanner.className = 'v3-map-lock-banner';

      const markerList = document.createElement('div');
      markerList.className = 'v3-map-marker-list';

      const beaconTagMap = new Map();
      const beaconCoordCache = new Map();
      const beaconSizeCache = new Map();
      let needsLayoutMeasure = true;
      let cachedClearRight = 884;

      const applyZoom = (delta) => {
        camDistance = Math.max(12.0, Math.min(26.0, camDistance + delta));
        const curTarget = kernel?.cameraDirector?._mapState?.target || [2.2, 0.55, -0.15];
        kernel?.cameraDirector?.focusWorldMapTarget?.(curTarget, camDistance);
      };

      const attemptFastTravel = async (targetRegionId) => {
        if (isTraveling) return false;
        const state = readSaveState();
        const check = evaluateFastTravelEligibility(state, targetRegionId);
        const spec = SANDTABLE_REALM_SPECS.find((s) => s.id === targetRegionId);

        if (!check.allowed) {
          lockAlertError = true;
          if (check.reason === 'REQUIRES_PHYSICAL_WALK_PATH_06') {
            lockAlertMessage = t('map_lock_need_path_06', 'Cần trực tiếp đi bộ qua Đường Rừng Trúc (PATH_06) lần đầu.');
          } else if (check.reason === 'REQUIRES_PHYSICAL_WALK_AND_FERRY_PATH_05') {
            lockAlertMessage = t('map_lock_need_path_05', 'Cần đi đò qua Vong Xuyên Hà và đi bộ mở Dốc Bậc Đá (PATH_05).');
          } else {
            lockAlertMessage = t(spec?.lockHintKey || 'map_lock_fog_realm', 'Sương mù phong ấn.');
          }
          kernel?.eventBus?.emit?.('map:fast-travel-blocked', {
            regionId: targetRegionId,
            reason: check.reason,
            requiredCorridor: check.requiredCorridor,
            message: lockAlertMessage,
          });
          renderAll();
          return false;
        }

        if (!kernel?.regionStreamer?.hasBuilder?.(targetRegionId)) {
          lockAlertError = true;
          lockAlertMessage = t('map_lock_fog_realm', 'Địa giới này chưa mở lối.');
          renderAll();
          return false;
        }

        isTraveling = true;
        lockAlertError = false;
        lockAlertMessage = '';
        kernel?.eventBus?.emit?.('map:fast-travel-executed', {
          fromRegionId: activeRegionId,
          toRegionId: targetRegionId,
        });

        try {
          await router?.pop?.();
          if (targetRegionId !== kernel?.activeRegion?.regionId) {
            await kernel.regionStreamer.switchTo(targetRegionId);
          }
        } finally {
          isTraveling = false;
        }
        return true;
      };

      const renderStageLeft = (state, disc) => {
        stageLeft.innerHTML = '';
        beaconTagMap.clear();
        beaconCoordCache.clear();
        beaconSizeCache.clear();
        needsLayoutMeasure = true;

        if (mode === 'realms') {
          stageLeft.className = 'v3-map-stage-left v3-map-stage-sandtable';

          const camControls = document.createElement('div');
          camControls.className = 'v3-map-cam-controls v3-interactive';

          const rotLeftBtn = document.createElement('button');
          rotLeftBtn.type = 'button';
          rotLeftBtn.className = 'v3-plaque-btn is-secondary';
          rotLeftBtn.dataset.action = 'yaw_left';
          rotLeftBtn.textContent = t('sys.map.btn_yaw_left', 'Xoay -9°');
          rotLeftBtn.addEventListener('click', () => {
            kernel?.cameraDirector?.rotateWorldMapYaw?.(-9 * (Math.PI / 180));
          });

          const rotResetBtn = document.createElement('button');
          rotResetBtn.type = 'button';
          rotResetBtn.className = 'v3-plaque-btn is-secondary';
          rotResetBtn.dataset.action = 'yaw_reset';
          rotResetBtn.textContent = t('sys.map.btn_yaw_reset', 'Chính Diện');
          rotResetBtn.addEventListener('click', () => {
            camDistance = 19.4;
            kernel?.cameraDirector?.transitionTo?.('WorldMap25DRig', {
              fov: 36,
              target: [2.2, 0.55, -0.15],
              distance: camDistance,
              pitch: 40 * (Math.PI / 180),
              yaw: 0,
            });
          });

          const rotRightBtn = document.createElement('button');
          rotRightBtn.type = 'button';
          rotRightBtn.className = 'v3-plaque-btn is-secondary';
          rotRightBtn.dataset.action = 'yaw_right';
          rotRightBtn.textContent = t('sys.map.btn_yaw_right', 'Xoay +9°');
          rotRightBtn.addEventListener('click', () => {
            kernel?.cameraDirector?.rotateWorldMapYaw?.(9 * (Math.PI / 180));
          });

          const zoomInBtn = document.createElement('button');
          zoomInBtn.type = 'button';
          zoomInBtn.className = 'v3-plaque-btn is-secondary';
          zoomInBtn.dataset.action = 'zoom_in';
          zoomInBtn.textContent = t('sys.map.btn_zoom_in', 'Phóng +');
          zoomInBtn.addEventListener('click', () => applyZoom(-2.4));

          const zoomOutBtn = document.createElement('button');
          zoomOutBtn.type = 'button';
          zoomOutBtn.className = 'v3-plaque-btn is-secondary';
          zoomOutBtn.dataset.action = 'zoom_out';
          zoomOutBtn.textContent = t('sys.map.btn_zoom_out', 'Thu -');
          zoomOutBtn.addEventListener('click', () => applyZoom(2.4));

          camControls.appendChild(rotLeftBtn);
          camControls.appendChild(rotResetBtn);
          camControls.appendChild(rotRightBtn);
          camControls.appendChild(zoomInBtn);
          camControls.appendChild(zoomOutBtn);
          stageLeft.appendChild(camControls);

          const beaconLayer = document.createElement('div');
          beaconLayer.className = 'v3-map-beacon-layer';
          beaconLayer.dataset.mapBeaconLayer = 'true';

          for (const spec of SANDTABLE_REALM_SPECS) {
            const check = evaluateFastTravelEligibility(state, spec.id);
            const tag = document.createElement('button');
            tag.type = 'button';
            const cls = [
              'v3-sandtable-beacon-tag',
              'v3-interactive',
              spec.id === selectedRealmId ? 'is-selected' : '',
              spec.id === activeRegionId ? 'is-current' : '',
              check.allowed ? 'is-unlocked' : (spec.fogLocked ? 'is-fog' : 'is-sealed'),
            ].filter(Boolean).join(' ');
            tag.className = cls;
            tag.dataset.realmBeacon = spec.id;
            tag.textContent = `${String(spec.order).padStart(2, '0')}. ${t(spec.titleKey, spec.hanzi)}`;
            tag.addEventListener('click', () => {
              selectedRealmId = spec.id;
              lockAlertMessage = '';
              sandtable?.setSelectedRealm?.(spec.id);
              kernel?.cameraDirector?.focusWorldMapTarget?.([spec.pos[0] + 1.2, spec.pos[1], spec.pos[2]]);
              renderAll();
            });
            beaconLayer.appendChild(tag);
            beaconTagMap.set(spec.id, tag);
          }
          stageLeft.appendChild(beaconLayer);
          return;
        }

        stageLeft.className = 'v3-map-stage-left v3-map-stage-blueprint v3-interactive';

        const board = document.createElement('div');
        board.className = 'v3-estate-blueprint-board';
        board.dataset.mode = 'estate_floorplan';

        const bpHeader = document.createElement('div');
        bpHeader.className = 'v3-blueprint-header';

        const bpTitle = document.createElement('div');
        bpTitle.className = 'v3-blueprint-title';
        const stageNum = kernel?.activeRegion?.innSimulation?.compoundStage
          || state?.innEstate?.compoundStage
          || 1;
        bpTitle.textContent = t(
          'sys.map.blueprint_title',
          `Sơ Đồ Tam Sinh Quán · Giai Đoạn ${stageNum} (16 Phân Khu)`,
          { stage: stageNum }
        );

        const filterRow = document.createElement('div');
        filterRow.className = 'v3-tab-row';
        for (const f of FLOOR_FILTERS) {
          const fBtn = document.createElement('button');
          fBtn.type = 'button';
          fBtn.className = floorFilter === f.id ? 'v3-plaque-btn is-active' : 'v3-plaque-btn is-secondary';
          fBtn.dataset.floorFilter = f.id;
          fBtn.textContent = t(f.key, f.fb);
          fBtn.addEventListener('click', () => {
            floorFilter = f.id;
            renderAll();
          });
          filterRow.appendChild(fBtn);
        }

        bpHeader.appendChild(bpTitle);
        bpHeader.appendChild(filterRow);
        board.appendChild(bpHeader);

        const canvasArea = document.createElement('div');
        canvasArea.className = 'v3-blueprint-canvas';

        const riverStrip = document.createElement('div');
        riverStrip.className = 'v3-blueprint-river-strip';
        riverStrip.textContent = t('sys.map.river_west', 'Nhánh Sông Vong Xuyên');
        canvasArea.appendChild(riverStrip);

        const path06Strip = document.createElement('div');
        path06Strip.className = 'v3-blueprint-path06-strip';
        const p6Open = disc.discoveredCorridors.includes('PATH_06');
        path06Strip.textContent = p6Open
          ? t('sys.map.path06_open', 'Cổng Nam -> Đường Rừng Trúc (PATH_06: Đã Mở)')
          : t('sys.map.path06_closed', 'Cổng Nam -> Đường Rừng Trúc (PATH_06: Đi bộ ra Vong Xuyên)');
        canvasArea.appendChild(path06Strip);

        const mapX = (wx) => ((wx + 32) / 60) * 100;
        const mapZ = (wz) => ((wz + 72) / 102) * 100;

        for (const zSpec of INN_ZONE_SPECS) {
          const isGardenOrVault = zSpec.zoneId === 'inn_herb_garden' || zSpec.floorLevel === -1;
          const visibleByFilter = floorFilter === 'all'
            || (floorFilter === 'ground' && zSpec.floorLevel === 0 && zSpec.zoneId !== 'inn_herb_garden')
            || (floorFilter === 'upper' && zSpec.floorLevel >= 1)
            || (floorFilter === 'special' && isGardenOrVault);
          if (!visibleByFilter) continue;

          const b = zSpec.bounds;
          const boxBtn = document.createElement('button');
          boxBtn.type = 'button';
          boxBtn.className = [
            'v3-blueprint-zone-box',
            zSpec.floorLevel >= 1 ? 'is-upper' : (zSpec.floorLevel < 0 ? 'is-underground' : 'is-ground'),
            zSpec.zoneId === selectedZoneId ? 'is-selected' : '',
          ].filter(Boolean).join(' ');
          boxBtn.dataset.zoneBox = zSpec.zoneId;
          boxBtn.style.left = `${mapX(b.minX).toFixed(2)}%`;
          boxBtn.style.top = `${mapZ(b.minZ).toFixed(2)}%`;
          boxBtn.style.width = `${Math.max(8, mapX(b.maxX) - mapX(b.minX)).toFixed(2)}%`;
          boxBtn.style.height = `${Math.max(6, mapZ(b.maxZ) - mapZ(b.minZ)).toFixed(2)}%`;

          const shortTitle = t(`zone_${zSpec.zoneId}`, t(zSpec.titleKey, zSpec.zoneId));
          boxBtn.textContent = `${String(zSpec.index).padStart(2, '0')}. ${shortTitle}`;
          boxBtn.addEventListener('click', () => {
            selectedZoneId = zSpec.zoneId;
            renderAll();
          });
          canvasArea.appendChild(boxBtn);
        }

        const playerPos = kernel?.activeRegion?.regionId?.startsWith('reg_11')
          ? kernel?.activeRegion?.playerAnchor?.position
          : null;
        const playerDot = document.createElement('div');
        playerDot.className = 'v3-blueprint-player-dot';
        if (playerPos) {
          playerDot.style.left = `${Math.max(6, Math.min(94, mapX(playerPos.x))).toFixed(2)}%`;
          playerDot.style.top = `${Math.max(6, Math.min(94, mapZ(playerPos.z))).toFixed(2)}%`;
          playerDot.textContent = `● ${t('sys.map.player_marker', 'Trợ Lý')}`;
        } else {
          playerDot.style.left = '52%';
          playerDot.style.top = '90%';
          playerDot.textContent = `● ${t('sys.map.player_marker_away', `Trợ Lý (${t(activeRegionId, activeRegionId)})`, { region: t(activeRegionId, activeRegionId) })}`;
        }
        canvasArea.appendChild(playerDot);

        board.appendChild(canvasArea);
        stageLeft.appendChild(board);
      };

      const renderLegend = () => {
        legendEl.innerHTML = '';
        if (mode !== 'realms') {
          legendEl.style.display = 'none';
          return;
        }
        legendEl.style.display = 'grid';
        const items = [
          { cls: 'is-current', key: 'sys.map.legend_current', fb: 'Vị Trí Hiện Tại' },
          { cls: 'is-unlocked', key: 'sys.map.legend_unlocked', fb: 'Đã Mở Đường' },
          { cls: 'is-corridor-locked', key: 'sys.map.legend_corridor_locked', fb: 'Chưa Đi Qua Đường Nối' },
          { cls: 'is-fog', key: 'sys.map.legend_fog', fb: 'Sương Mù Phong Ấn' },
        ];
        for (const it of items) {
          const item = document.createElement('span');
          item.className = 'v3-map-legend-item';
          const sw = document.createElement('span');
          sw.className = `v3-map-legend-swatch ${it.cls}`;
          const lbl = document.createElement('span');
          lbl.textContent = t(it.key, it.fb);
          item.appendChild(sw);
          item.appendChild(lbl);
          legendEl.appendChild(item);
        }
      };

      const renderOnboardingTip = () => {
        tipWrap.innerHTML = '';
        if (mode !== 'realms' || localTipDismissed || readMapTipDismissed()) {
          return;
        }
        const tip = document.createElement('div');
        tip.className = 'v3-onboarding-tip';
        tip.dataset.onboardingTip = 'map_fast_travel';

        const txt = document.createElement('div');
        const st = document.createElement('strong');
        st.textContent = `${t('sys.onboarding.tip_title', 'Gợi Ý Thao Tác')}: `;
        const bd = document.createElement('span');
        bd.textContent = t(
          'sys.map.tip_map_body',
          'Cần tự đi bộ qua đường nối thực tế lần đầu (PATH_06 ra Vong Xuyên, qua đò và PATH_05 lên Phong Đô) để mở khóa Dịch Chuyển Nhanh.'
        );
        txt.appendChild(st);
        txt.appendChild(bd);

        const dBtn = document.createElement('button');
        dBtn.type = 'button';
        dBtn.className = 'v3-onboarding-tip-dismiss';
        dBtn.dataset.action = 'dismiss_map_tip';
        dBtn.textContent = t('sys.ui.dismiss', 'Đã Hiểu');
        dBtn.addEventListener('click', () => {
          localTipDismissed = true;
          persistMapTipDismissed();
          renderOnboardingTip();
        });

        tip.appendChild(txt);
        tip.appendChild(dBtn);
        tipWrap.appendChild(tip);
      };

      const renderRightDrawer = (state, disc) => {
        title.textContent = t('map_sandtable_title', 'Sa Bàn Địa Phủ & Sơ Đồ Quán');
        closeBtn.textContent = `${t('sys.ui.close', 'Đóng')} [M]`;
        realmsBtn.textContent = t('map_tab_12_realms', 'Sa Bàn 12 Thế Giới 2.5D');
        estateBtn.textContent = t('map_tab_16_zones', 'Sơ Đồ 16 Khu Tam Sinh Quán');

        realmsBtn.classList.toggle('is-active', mode === 'realms');
        realmsBtn.classList.toggle('is-secondary', mode !== 'realms');
        estateBtn.classList.toggle('is-active', mode === 'estate');
        estateBtn.classList.toggle('is-secondary', mode !== 'estate');

        renderLegend();
        renderOnboardingTip();

        const unlockedRealmCount = SANDTABLE_REALM_SPECS.filter(
          (s) => evaluateFastTravelEligibility(state, s.id).allowed
        ).length;
        const corridorListStr = disc.discoveredCorridors.length > 0
          ? disc.discoveredCorridors.join(', ')
          : t('sys.map.no_corridors', 'Chưa mở đường ngoại cảnh');
        summaryBar.textContent = t(
          'sys.map.summary_line',
          `Địa giới mở: ${unlockedRealmCount}/12 · Sương phong ấn: ${FUTURE_FOG_REALM_IDS.length} · Lộ đồ: ${corridorListStr}`,
          {
            unlocked: unlockedRealmCount,
            fog: FUTURE_FOG_REALM_IDS.length,
            paths: corridorListStr,
          }
        );

        detailCard.innerHTML = '';
        markerList.innerHTML = '';

        if (lockAlertMessage) {
          alertBanner.className = lockAlertError
            ? 'v3-map-lock-banner is-locked'
            : 'v3-map-lock-banner is-open';
          alertBanner.textContent = lockAlertMessage;
        } else {
          alertBanner.className = 'v3-map-lock-banner is-hidden';
          alertBanner.textContent = '';
        }

        if (mode === 'realms') {
          const selSpec = SANDTABLE_REALM_SPECS.find((s) => s.id === selectedRealmId) || SANDTABLE_REALM_SPECS[10];
          const selCheck = evaluateFastTravelEligibility(state, selSpec.id);
          const isHere = selSpec.id === activeRegionId;

          const cardHead = document.createElement('div');
          cardHead.className = 'v3-map-card-head';

          const cardTitle = document.createElement('strong');
          cardTitle.className = 'v3-map-card-title';
          cardTitle.textContent = `${String(selSpec.order).padStart(2, '0')}. ${t(selSpec.titleKey, selSpec.hanzi)} (${selSpec.hanzi})`;

          const cardPill = document.createElement('span');
          cardPill.className = selCheck.allowed ? 'v3-seal-badge' : 'v3-celadon-pill';
          cardPill.textContent = isHere
            ? t('sys.map.legend_current', 'Vị Trí Hiện Tại')
            : (selCheck.allowed
              ? t('sys.map.legend_unlocked', 'Đã Mở Đường')
              : (selSpec.fogLocked
                ? t('sys.map.legend_fog', 'Sương Mù Phong Ấn')
                : t('sys.map.legend_corridor_locked', 'Chưa Đi Qua Đường Nối')));

          cardHead.appendChild(cardTitle);
          cardHead.appendChild(cardPill);

          const cardDesc = document.createElement('p');
          cardDesc.className = 'v3-map-card-desc';
          cardDesc.textContent = t(selSpec.descKey, '');

          const cardRoute = document.createElement('div');
          cardRoute.className = 'v3-map-card-route';
          cardRoute.textContent = selCheck.allowed
            ? t('map_unlocked_ready', 'Lộ Đồ Đã Thông')
            : t(selSpec.lockHintKey, 'Phong ấn');

          const travelBtn = document.createElement('button');
          travelBtn.type = 'button';
          travelBtn.dataset.action = 'fast_travel';
          travelBtn.dataset.targetRegion = selSpec.id;
          travelBtn.dataset.unlocked = String(Boolean(selCheck.allowed));
          travelBtn.className = selCheck.allowed ? 'v3-plaque-btn is-active' : 'v3-plaque-btn is-secondary is-locked-btn';
          travelBtn.textContent = isHere
            ? t('sys.map.btn_here', 'Đang Ở Địa Giới Này')
            : (selCheck.allowed
              ? `${t('map_btn_fast_travel', 'Dịch Chuyển Nhanh')} -> ${t(selSpec.titleKey)}`
              : `${t('sys.ui.locked', 'Đang Khóa')}: ${t('map_btn_fast_travel', 'Dịch Chuyển Nhanh')}`);
          travelBtn.addEventListener('click', () => {
            if (isHere) {
              router?.pop?.();
              return;
            }
            attemptFastTravel(selSpec.id);
          });

          detailCard.appendChild(cardHead);
          detailCard.appendChild(cardDesc);
          detailCard.appendChild(cardRoute);
          detailCard.appendChild(travelBtn);

          for (const item of SANDTABLE_REALM_SPECS) {
            const check = evaluateFastTravelEligibility(state, item.id);
            const row = document.createElement('div');
            row.className = [
              'v3-map-marker-row',
              item.id === selectedRealmId ? 'is-selected' : '',
              item.fogLocked ? 'is-fog-row' : '',
            ].filter(Boolean).join(' ');
            row.dataset.realmId = item.id;
            row.dataset.unlocked = String(Boolean(check.allowed));
            row.dataset.fog = String(Boolean(item.fogLocked));

            const selectBtn = document.createElement('button');
            selectBtn.type = 'button';
            selectBtn.className = 'v3-map-row-select';
            selectBtn.dataset.action = 'select_realm';
            selectBtn.dataset.realmId = item.id;
            selectBtn.textContent = `${String(item.order).padStart(2, '0')}. ${t(item.titleKey, item.hanzi)}`;
            selectBtn.addEventListener('click', () => {
              selectedRealmId = item.id;
              lockAlertMessage = '';
              sandtable?.setSelectedRealm?.(item.id);
              kernel?.cameraDirector?.focusWorldMapTarget?.([item.pos[0] + 1.2, item.pos[1], item.pos[2]]);
              renderAll();
            });

            const badge = document.createElement('span');
            badge.className = check.allowed ? 'v3-seal-badge' : 'v3-celadon-pill';
            badge.textContent = item.id === activeRegionId
              ? t('sys.map.status_here', 'Hiện Tại')
              : (check.allowed
                ? t('sys.ui.unlocked', 'Đã Mở')
                : (item.fogLocked
                  ? t('sys.map.legend_fog', 'Sương Mù Phong Ấn')
                  : t('sys.ui.locked', 'Đang Khóa')));

            row.appendChild(selectBtn);
            row.appendChild(badge);
            markerList.appendChild(row);
          }
        } else {
          const zSpec = INN_ZONE_SPECS.find((z) => z.zoneId === selectedZoneId) || INN_ZONE_SPECS[0];
          const cardHead = document.createElement('div');
          cardHead.className = 'v3-map-card-head';

          const cardTitle = document.createElement('strong');
          cardTitle.className = 'v3-map-card-title';
          cardTitle.textContent = `${String(zSpec.index).padStart(2, '0')}. ${t(`zone_${zSpec.zoneId}`, t(zSpec.titleKey, zSpec.zoneId))}`;

          const floorLabel = zSpec.floorLevel < 0
            ? t('sys.map.floor_vault', 'Tầng Ngầm (-4.5m)')
            : (zSpec.floorLevel === 0
              ? t('sys.map.floor_ground', `Tầng Trệt (+${zSpec.elevationY.toFixed(2)}m)`, { elev: zSpec.elevationY.toFixed(2) })
              : t('sys.map.floor_upper', `Lầu Trên (+${zSpec.elevationY.toFixed(2)}m)`, { elev: zSpec.elevationY.toFixed(2) }));
          const cardPill = document.createElement('span');
          cardPill.className = 'v3-seal-badge';
          cardPill.textContent = floorLabel;

          cardHead.appendChild(cardTitle);
          cardHead.appendChild(cardPill);

          const cardDesc = document.createElement('p');
          cardDesc.className = 'v3-map-card-desc';
          cardDesc.textContent = t(
            'sys.map.zone_dims',
            `Kích thước: ${zSpec.size.w}m x ${zSpec.size.d}m x ${zSpec.size.h}m · Cửa thông: ${zSpec.portalsTo.length}`,
            { w: zSpec.size.w, d: zSpec.size.d, h: zSpec.size.h, count: zSpec.portalsTo.length }
          );

          detailCard.appendChild(cardHead);
          detailCard.appendChild(cardDesc);

          for (const z of INN_ZONE_SPECS) {
            const row = document.createElement('div');
            row.className = z.zoneId === selectedZoneId ? 'v3-map-marker-row is-selected' : 'v3-map-marker-row';
            row.dataset.zoneId = z.zoneId;

            const selectBtn = document.createElement('button');
            selectBtn.type = 'button';
            selectBtn.className = 'v3-map-row-select';
            selectBtn.dataset.action = 'select_zone';
            selectBtn.dataset.zoneId = z.zoneId;
            selectBtn.textContent = `${String(z.index).padStart(2, '0')}. ${t(`zone_${z.zoneId}`, t(z.titleKey, z.zoneId))}`;
            selectBtn.addEventListener('click', () => {
              selectedZoneId = z.zoneId;
              renderAll();
            });

            const badge = document.createElement('span');
            badge.className = z.tier === 'core' ? 'v3-seal-badge' : 'v3-celadon-pill';
            badge.textContent = z.floorLevel < 0
              ? t('sys.map.floor_vault', 'Tầng Ngầm')
              : (z.floorLevel === 0 ? t('sys.map.filter_ground', 'Tầng Trệt') : t('sys.map.filter_upper', 'Lầu Trên'));

            row.appendChild(selectBtn);
            row.appendChild(badge);
            markerList.appendChild(row);
          }
        }
      };

      const renderAll = () => {
        const state = readSaveState();
        const disc = ensureWorldDiscoveryState(state);
        sandtable?.refreshDiscoveryState?.(state);
        renderStageLeft(state, disc);
        renderRightDrawer(state, disc);
      };

      realmsBtn.addEventListener('click', () => {
        mode = 'realms';
        lockAlertMessage = '';
        activate3DSandtable();
        kernel?.eventBus?.emit?.('ui:map-mode', { mode });
        renderAll();
      });

      estateBtn.addEventListener('click', () => {
        mode = 'estate';
        lockAlertMessage = '';
        kernel?.eventBus?.emit?.('ui:map-mode', { mode });
        renderAll();
      });

      renderAll();

      if (kernel?.eventBus?.on) {
        localeUnsub = kernel.eventBus.on('i18n:locale-changed', renderAll);
      }

      panel.appendChild(header);
      panel.appendChild(toggleRow);
      panel.appendChild(summaryBar);
      panel.appendChild(detailCard);
      panel.appendChild(alertBanner);
      panel.appendChild(legendEl);
      panel.appendChild(tipWrap);
      panel.appendChild(markerList);

      wrap.appendChild(stageLeft);
      wrap.appendChild(panel);
      mountTarget.appendChild(wrap);
      rootWrapEl = wrap;

      // Dirty-checked live beacon projection loop (only mutates style when projected coords/visibility change)
      const clampVal = (v, lo, hi) => (hi < lo ? lo : Math.max(lo, Math.min(hi, v)));

      const syncBeaconPositions = () => {
        if (!rootWrapEl) return;
        if (mode === 'realms' && sandtable && kernel?.cameraDirector?.activeCamera) {
          const vw = (typeof window !== 'undefined' && window.innerWidth) || 1280;
          const vh = (typeof window !== 'undefined' && window.innerHeight) || 720;
          const isCompact = vw <= 920 || vh <= 460;
          if (isCompact) {
            for (const [id, tag] of beaconTagMap.entries()) {
              const prev = beaconCoordCache.get(id);
              if (!prev || prev.display !== 'compact') {
                tag.style.display = 'inline-flex';
                tag.style.left = '';
                tag.style.top = '';
                beaconCoordCache.set(id, { display: 'compact', left: '', top: '' });
              }
            }
          } else {
            if (needsLayoutMeasure) {
              const drawerW = Number(panel?.offsetWidth) > 0 ? Number(panel.offsetWidth) : Math.min(372, vw - 28);
              cachedClearRight = Math.max(280, vw - drawerW - 24);
              for (const [id, tag] of beaconTagMap.entries()) {
                const estW = Math.round(Math.max(112, Math.min(248, (tag.textContent?.length || 14) * 8.2 + 24)));
                const w = Number(tag.offsetWidth) > 0 ? Number(tag.offsetWidth) : estW;
                const h = Number(tag.offsetHeight) > 0 ? Number(tag.offsetHeight) : 44;
                beaconSizeCache.set(id, { w, h });
              }
              needsLayoutMeasure = false;
            }

            const projected = sandtable.projectBeaconsToScreen(kernel.cameraDirector.activeCamera, vw, vh);
            const nodes = [];
            for (let i = 0; i < projected.length; i++) {
              const p = projected[i];
              const tag = beaconTagMap.get(p.id);
              if (!tag) continue;
              if (!p.visible) {
                const prev = beaconCoordCache.get(p.id);
                if (!prev || prev.display !== 'none') {
                  tag.style.display = 'none';
                  beaconCoordCache.set(p.id, { display: 'none', left: '', top: '' });
                }
                continue;
              }
              const sz = beaconSizeCache.get(p.id) || { w: 150, h: 44 };
              const minCx = Math.ceil(sz.w * 0.5) + 12;
              const maxCx = Math.max(minCx, Math.floor(cachedClearRight - sz.w * 0.5));
              const minBy = sz.h + 14;
              const maxBy = Math.max(minBy, vh - 76);
              nodes.push({
                id: p.id,
                tag,
                w: sz.w,
                h: sz.h,
                minCx,
                maxCx,
                minBy,
                maxBy,
                cx: clampVal(p.x, minCx, maxCx),
                by: clampVal(p.y, minBy, maxBy),
              });
            }

            // Lightweight pairwise collision-relaxation across <= 12 beacons (0 overlap & 0 offscreen)
            const padX = 12;
            const padY = 8;
            nodes.sort((a, b) => (a.by - b.by) || (a.cx - b.cx) || a.id.localeCompare(b.id));
            for (let iter = 0; iter < 10; iter++) {
              let moved = false;
              for (let i = 0; i < nodes.length; i++) {
                const a = nodes[i];
                for (let j = i + 1; j < nodes.length; j++) {
                  const b = nodes[j];
                  const acy = a.by - a.h * 0.5;
                  const bcy = b.by - b.h * 0.5;
                  const dx = b.cx - a.cx;
                  const dy = bcy - acy;
                  const reqX = (a.w + b.w) * 0.5 + padX;
                  const reqY = (a.h + b.h) * 0.5 + padY;
                  const overlapX = reqX - Math.abs(dx);
                  const overlapY = reqY - Math.abs(dy);
                  if (overlapX > 0 && overlapY > 0) {
                    moved = true;
                    const preferY = overlapY <= overlapX * 0.9;
                    if (preferY) {
                      const dirY = dy >= 0 ? 1 : -1;
                      const shift = overlapY * 0.5 + 0.5;
                      const prevABy = a.by;
                      const prevBBy = b.by;
                      a.by = clampVal(a.by - dirY * shift, a.minBy, a.maxBy);
                      b.by = clampVal(b.by + dirY * shift, b.minBy, b.maxBy);
                      // If pinned vertically at edges, separate horizontally
                      if (Math.abs((b.by - b.h * 0.5) - (a.by - a.h * 0.5)) < reqY - 0.5 && (a.by === prevABy || b.by === prevBBy)) {
                        const dirX = dx >= 0 ? 1 : -1;
                        const shiftX = overlapX * 0.5 + 0.5;
                        a.cx = clampVal(a.cx - dirX * shiftX, a.minCx, a.maxCx);
                        b.cx = clampVal(b.cx + dirX * shiftX, b.minCx, b.maxCx);
                      }
                    } else {
                      const dirX = dx >= 0 ? 1 : -1;
                      const shift = overlapX * 0.5 + 0.5;
                      const prevACx = a.cx;
                      const prevBCx = b.cx;
                      a.cx = clampVal(a.cx - dirX * shift, a.minCx, a.maxCx);
                      b.cx = clampVal(b.cx + dirX * shift, b.minCx, b.maxCx);
                      if (Math.abs(b.cx - a.cx) < reqX - 0.5 && (a.cx === prevACx || b.cx === prevBCx)) {
                        const dirY = dy >= 0 ? 1 : -1;
                        const shiftY = overlapY * 0.5 + 0.5;
                        a.by = clampVal(a.by - dirY * shiftY, a.minBy, a.maxBy);
                        b.by = clampVal(b.by + dirY * shiftY, b.minBy, b.maxBy);
                      }
                    }
                  }
                }
              }
              if (!moved) break;
            }

            for (let i = 0; i < nodes.length; i++) {
              const n = nodes[i];
              const nextDisplay = 'inline-flex';
              const nextLeft = `${Math.round(n.cx)}px`;
              const nextTop = `${Math.round(n.by)}px`;
              const prev = beaconCoordCache.get(n.id);
              if (!prev || prev.display !== nextDisplay) {
                n.tag.style.display = nextDisplay;
              }
              if (!prev || prev.left !== nextLeft || prev.top !== nextTop) {
                n.tag.style.left = nextLeft;
                n.tag.style.top = nextTop;
              }
              beaconCoordCache.set(n.id, { display: nextDisplay, left: nextLeft, top: nextTop });
            }
          }
        }
        if (typeof requestAnimationFrame === 'function') {
          rafLabelId = requestAnimationFrame(syncBeaconPositions);
        }
      };

      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        const onResize = () => {
          needsLayoutMeasure = true;
          beaconCoordCache.clear();
        };
        window.addEventListener('resize', onResize);
        canvasCleanupFns.push(() => {
          window.removeEventListener('resize', onResize);
        });
      }

      if (typeof window !== 'undefined' && typeof requestAnimationFrame === 'function') {
        rafLabelId = requestAnimationFrame(syncBeaconPositions);

        const canvas = kernel?.canvas || (typeof document.getElementById === 'function' ? document.getElementById('world-canvas') : null);
        if (canvas && typeof canvas.addEventListener === 'function') {
          let downX = 0;
          let downY = 0;
          const onPointerDown = (ev) => {
            downX = ev.clientX;
            downY = ev.clientY;
          };
          const onPointerUp = (ev) => {
            if (mode !== 'realms' || !sandtable || !kernel?.cameraDirector?.activeCamera) return;
            if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 7) return;
            const vw = window.innerWidth || 1280;
            const vh = window.innerHeight || 720;
            const ndcX = (ev.clientX / vw) * 2 - 1;
            const ndcY = -(ev.clientY / vh) * 2 + 1;
            const hitRealm = sandtable.pickRealmAtNdc(ndcX, ndcY, kernel.cameraDirector.activeCamera);
            if (hitRealm) {
              selectedRealmId = hitRealm;
              lockAlertMessage = '';
              const spec = sandtable.setSelectedRealm(hitRealm);
              if (spec) {
                kernel.cameraDirector.focusWorldMapTarget?.([spec.pos[0] + 1.2, spec.pos[1], spec.pos[2]]);
              }
              renderAll();
            }
          };
          canvas.addEventListener('pointerdown', onPointerDown);
          canvas.addEventListener('pointerup', onPointerUp);
          canvasCleanupFns.push(() => {
            canvas.removeEventListener('pointerdown', onPointerDown);
            canvas.removeEventListener('pointerup', onPointerUp);
          });
        }
      }
    },
    unmount() {
      stopLabelSync();
      if (typeof localeUnsub === 'function') {
        localeUnsub();
        localeUnsub = null;
      }
      disposeSandtable();
      if (rootWrapEl && rootWrapEl.parentNode) {
        rootWrapEl.parentNode.removeChild(rootWrapEl);
      }
      rootWrapEl = null;
    },
  };
}
