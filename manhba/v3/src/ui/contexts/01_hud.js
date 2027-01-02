/**
 * 01_hud (EXPLORATION_HUD)
 * Phase 1B Gold Standard Exploration HUD ("Muc Co, Anh Ngoc, Den Hon"):
 * - Top-Left understated floating serif location nameplate (#v3-hud-bar, [data-hud-region-title="true"],
 *   0 duplicate [J] button, 0 ellipsis truncation across all 4 locales) + concise <= 2-line dynamic objective
 * - Top-Right original custom game SVG medallion strip (>= 44x44px hit targets, ~22px icons:
 *   Thread-Bound Journal [J], Red-Thread Case Scroll [C], Luopan Compass [M], Silk Satchel [B],
 *   Celadon Astrolabe Settings [O], plus contextual Renovate [F] ONLY near reception/renovation zone)
 * - Strict dirty-checked DOM updates (zero unnecessary reflows), hidden-by-default F3 telemetry,
 *   and comfortable bottom-padded InnerMonologue strip.
 */

export const HUD_CONTEXT_ID = 'EXPLORATION_HUD';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/ui/contexts/01_hud',
  contextId: HUD_CONTEXT_ID,
  phase: 'VS-M1 / P0-1B',
  responsibility: 'Understated floating serif location nameplate, custom SVG shortcut strip, contextual renovate cue, and F3 debug gate',
});

export function createHudContext({ kernel, i18n } = {}) {
  let plaqueEl = null;
  let locTitleEl = null;
  let objectiveBodyEl = null;
  let actionsRowEl = null;
  let renoHintBtnEl = null;
  let renoLabelSpan = null;
  let settingsBtnEl = null;
  let quickBtns = [];
  let monoEl = null;
  let debugPanelEl = null;
  let timerId = null;
  let toastTimeoutId = null;
  let unsubs = [];

  // Dirty-check state cache (0 unnecessary DOM mutations)
  let _lastHeader = '';
  let _lastRegionId = '';
  let _lastActiveZoneId = '';
  let _lastHeaderLocale = '';
  let _lastObjKey = '';
  let _lastObjLocale = '';
  let _lastObjective = '';
  let _lastRenoDisplay = '';
  let _lastRenoLabel = '';
  let _lastSettingsLabel = '';
  let _lastMonoDisplay = '';
  let _lastMonoText = '';
  let _lastDebugDisplay = '';
  let _lastDebugText = '';
  let _isExplorationVisible = true;
  let _currentPollIntervalMs = 0;

  const getI18n = () => i18n || kernel?.i18n || null;
  const t = (key, fb = null, params = null) => getI18n()?.t?.(key, fb ?? key, params) || fb || key;

  const setMonoState = (displayVal, textVal = null) => {
    if (!monoEl) return;
    if (textVal !== null && _lastMonoText !== textVal) {
      monoEl.textContent = textVal;
      _lastMonoText = textVal;
    }
    if (_lastMonoDisplay !== displayVal) {
      monoEl.style.display = displayVal;
      _lastMonoDisplay = displayVal;
    }
  };

  const showDiegeticToast = (textKey, params = null, durationMs = 4500) => {
    if (!monoEl || !textKey) return;
    if (toastTimeoutId !== null && typeof window !== 'undefined' && typeof window.clearTimeout === 'function') {
      window.clearTimeout(toastTimeoutId);
      toastTimeoutId = null;
    }
    setMonoState('block', t(textKey, textKey, params));
    if (durationMs > 0 && typeof window !== 'undefined' && typeof window.setTimeout === 'function') {
      toastTimeoutId = window.setTimeout(() => {
        toastTimeoutId = null;
        if (monoEl && !kernel?.narrativeDirector?.innerMonologue?.activeCaption?.textKey) {
          setMonoState('none');
        }
      }, durationMs);
    }
  };

  const setBtnAria = (btn, label, key) => {
    const full = key ? `${label} [${key}]` : label;
    if (typeof btn?.setAttribute === 'function') {
      btn.setAttribute('aria-label', full);
      btn.setAttribute('title', full);
    }
  };

  const syncHeaderIfChanged = () => {
    if (!locTitleEl) return;
    const regionId = kernel?.activeRegion?.regionId || 'reg_11_inn';
    const portalCuller = kernel?.activeRegion?.portalCuller;
    const activeZoneId = portalCuller?.getActiveZoneId
      ? portalCuller.getActiveZoneId()
      : (portalCuller?.getStats?.()?.activeZoneId || '');
    const locale = getI18n()?.locale || '';

    if (regionId === _lastRegionId && activeZoneId === _lastActiveZoneId && locale === _lastHeaderLocale) {
      return;
    }
    _lastRegionId = regionId;
    _lastActiveZoneId = activeZoneId;
    _lastHeaderLocale = locale;

    const mappedKey = regionId === 'RegionA'
      ? 'reg_11_inn'
      : regionId === 'RegionB'
        ? 'reg_06_wangchuan'
        : regionId;
    const regionTitle = t(mappedKey, regionId);

    let subZoneTitle = '';
    if (regionId === 'reg_11_inn') {
      const effectiveZone = activeZoneId && activeZoneId !== 'river_backdrop' ? activeZoneId : 'inn_front_hall';
      const rawZone = t(`zone_${effectiveZone}`, t(effectiveZone, ''));
      subZoneTitle = String(rawZone).replace(/\s*\([^)]*\)\s*/g, '').trim();
    }

    const nextHeader = subZoneTitle ? `${regionTitle} · ${subZoneTitle}` : regionTitle;
    if (_lastHeader !== nextHeader) {
      locTitleEl.textContent = nextHeader;
      _lastHeader = nextHeader;
    }
  };

  const syncObjectiveIfChanged = () => {
    if (!objectiveBodyEl) return;
    const nd = kernel?.narrativeDirector;
    if (!nd) return;
    const dynKey = typeof nd.getHudDynamicObjectiveKey === 'function'
      ? nd.getHudDynamicObjectiveKey()
      : (nd.getActiveQuest?.()?.activeObjective || 'gp.hud.p0.obj_front_hall_welcome');
    const locale = getI18n()?.locale || '';
    if (dynKey === _lastObjKey && locale === _lastObjLocale) {
      return;
    }
    _lastObjKey = dynKey;
    _lastObjLocale = locale;
    const nextObj = t(dynKey);
    if (_lastObjective !== nextObj) {
      objectiveBodyEl.textContent = nextObj;
      _lastObjective = nextObj;
    }
  };

  const refreshHudText = () => {
    if (!plaqueEl) return;
    syncHeaderIfChanged();
    syncObjectiveIfChanged();

    for (let i = 0; i < quickBtns.length; i++) {
      const item = quickBtns[i];
      const lbl = t(item.labelKey, item.fallback);
      if (item.lastLabel !== lbl) {
        item.labelSpan.textContent = lbl;
        setBtnAria(item.btn, lbl, item.key);
        item.lastLabel = lbl;
      }
    }

    if (renoHintBtnEl && renoLabelSpan) {
      const renoLbl = t('sys.hud.reno_short', 'Tu Sửa');
      if (_lastRenoLabel !== renoLbl) {
        renoLabelSpan.textContent = renoLbl;
        setBtnAria(renoHintBtnEl, renoLbl, 'F');
        _lastRenoLabel = renoLbl;
      }
    }

    if (settingsBtnEl) {
      const setLbl = t('sys.hud.settings_short', 'Cài Đặt');
      if (_lastSettingsLabel !== setLbl) {
        if (settingsBtnEl._labelSpan) settingsBtnEl._labelSpan.textContent = setLbl;
        setBtnAria(settingsBtnEl, setLbl, 'O');
        _lastSettingsLabel = setLbl;
      }
    }

    const activeMono = kernel?.narrativeDirector?.innerMonologue?.activeCaption;
    if (monoEl) {
      if (activeMono?.textKey) {
        setMonoState('block', t(activeMono.textKey, null, activeMono.params || null));
      } else {
        setMonoState('none');
      }
    }
  };

  const refreshDynamicState = () => {
    if (!plaqueEl || !kernel || !_isExplorationVisible) return;
    syncHeaderIfChanged();
    syncObjectiveIfChanged();

    if (renoHintBtnEl) {
      const reg = kernel.activeRegion;
      const regionId = reg?.regionId || 'reg_11_inn';
      let showRenoHint = false;
      if (regionId === 'reg_11_inn' && reg) {
        const p = reg.playerAnchor?.position;
        let nearCounter = false;
        if (p) {
          const dx = p.x - 7.25;
          const dz = p.z - 16.5;
          nearCounter = (dx * dx + dz * dz) <= 10.24;
        }
        const isRenoActive = Boolean(reg.renovationController?.active);
        showRenoHint = nearCounter || isRenoActive;
      }
      const nextDisp = showRenoHint ? 'inline-flex' : 'none';
      if (_lastRenoDisplay !== nextDisp) {
        renoHintBtnEl.style.display = nextDisp;
        _lastRenoDisplay = nextDisp;
      }
    }

    if (debugPanelEl) {
      const showDebug = Boolean(kernel.debugTelemetryVisible);
      const nextDbgDisp = showDebug ? 'block' : 'none';
      if (_lastDebugDisplay !== nextDbgDisp) {
        debugPanelEl.style.display = nextDbgDisp;
        _lastDebugDisplay = nextDbgDisp;
      }
      if (showDebug) {
        const stats = kernel.getStats();
        const fpsSnap = kernel.engineLoop?.getFpsSnapshot?.() || {};
        const rigState = kernel.cameraDirector?.getState?.();
        const dprMode = kernel.dprGovernor?.getMode?.() || 'adaptive';
        const nextText =
          `[F3 DEV] Steady: ${fpsSnap.steadyFps ?? fpsSnap.fps ?? 0} FPS | Raw: ${fpsSnap.rawRollingFps ?? fpsSnap.fps ?? 0} FPS | ` +
          `Frame p95: ${fpsSnap.p95FrameMs ?? 0} ms | CPU: ${fpsSnap.avgWorkMs ?? 0} ms | ` +
          `Draws: ${stats.calls} | Tris: ${stats.triangles ?? 0} | Tex: ${stats.textures} | ` +
          `VRAM: ${stats.estimatedVramMB} MB | DPR: ${stats.dpr} (${dprMode}) | ` +
          `Cold/TTI: ${fpsSnap.coldStartMs ?? 0}/${fpsSnap.ttiMs ?? 0} ms (spikes>50ms: ${fpsSnap.longFrameCount ?? 0}) | ` +
          `Rig: ${rigState?.rigId || 'none'}`;
        if (_lastDebugText !== nextText) {
          debugPanelEl.textContent = nextText;
          _lastDebugText = nextText;
        }
      }
    }
  };

  const resetPollTimer = () => {
    if (typeof window === 'undefined' || typeof window.setInterval !== 'function') return;
    const desiredMs = kernel?.debugTelemetryVisible ? 250 : 400;
    if (timerId !== null && _currentPollIntervalMs === desiredMs) return;
    if (timerId !== null && typeof window.clearInterval === 'function') {
      window.clearInterval(timerId);
      timerId = null;
    }
    _currentPollIntervalMs = desiredMs;
    timerId = window.setInterval(refreshDynamicState, desiredMs);
  };

  const makeIconBtn = ({ iconId, key, labelText, className, action, datasetKey = null }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.dataset.action = action;
    if (datasetKey) {
      btn.dataset[datasetKey] = 'true';
    }

    const iconGlyph = document.createElement('span');
    iconGlyph.className = 'v3-hud-icon-glyph';
    iconGlyph.dataset.icon = iconId;
    if (typeof iconGlyph.setAttribute === 'function') {
      iconGlyph.setAttribute('aria-hidden', 'true');
    }

    const keyBadge = document.createElement('span');
    keyBadge.className = 'v3-hud-key-tag';
    keyBadge.textContent = key;

    const labelSpan = document.createElement('span');
    labelSpan.className = 'v3-hud-btn-text';
    labelSpan.textContent = labelText;

    btn.appendChild(iconGlyph);
    btn.appendChild(labelSpan);
    btn.appendChild(keyBadge);
    setBtnAria(btn, labelText, key);

    return { btn, iconGlyph, keyBadge, labelSpan };
  };

  return {
    id: HUD_CONTEXT_ID,
    cameraRig: null,
    lockPlayerMovement: false,
    timeScale: 1.0,
    freezeMainWorldPass: false,
    escapeClosable: false,
    mount(_payload, router) {
      const root = router?.rootElement;
      if (!root) return;

      _lastHeader = '';
      _lastRegionId = '';
      _lastActiveZoneId = '';
      _lastHeaderLocale = '';
      _lastObjKey = '';
      _lastObjLocale = '';
      _lastObjective = '';
      _lastRenoDisplay = '';
      _lastRenoLabel = '';
      _lastSettingsLabel = '';
      _lastMonoDisplay = '';
      _lastMonoText = '';
      _lastDebugDisplay = '';
      _lastDebugText = '';
      _isExplorationVisible = true;
      _currentPollIntervalMs = 0;

      // 1. Top-Left Understated Floating Serif Location Nameplate + Concise Objective
      plaqueEl = document.createElement('div');
      plaqueEl.id = 'v3-hud-bar';
      plaqueEl.className = 'v3-hud-seal v3-hud-plaque';

      const headerRow = document.createElement('div');
      headerRow.className = 'v3-hud-plaque-header';

      const sealMark = document.createElement('span');
      sealMark.className = 'v3-hud-seal-mark';
      if (typeof sealMark.setAttribute === 'function') {
        sealMark.setAttribute('aria-hidden', 'true');
      }
      headerRow.appendChild(sealMark);

      locTitleEl = document.createElement('span');
      locTitleEl.className = 'v3-hud-loc-title';
      locTitleEl.dataset.hudRegionTitle = 'true';
      headerRow.appendChild(locTitleEl);

      plaqueEl.appendChild(headerRow);

      objectiveBodyEl = document.createElement('div');
      objectiveBodyEl.className = 'v3-hud-objective-line';
      objectiveBodyEl.dataset.hudObjective = 'true';
      plaqueEl.appendChild(objectiveBodyEl);

      root.appendChild(plaqueEl);

      // 2. Top-Right Original Custom Game SVG Medallion Strip (>= 44x44px hit targets)
      actionsRowEl = document.createElement('div');
      actionsRowEl.className = 'v3-hud-top-actions v3-interactive';

      const renoBuilt = makeIconBtn({
        iconId: 'renovate',
        key: 'F',
        labelText: 'Tu Sửa',
        className: 'v3-hud-seal-btn v3-hud-reno-btn',
        action: 'hud_open_renovation',
        datasetKey: 'hudRenoHint',
      });
      renoHintBtnEl = renoBuilt.btn;
      renoLabelSpan = renoBuilt.labelSpan;
      renoHintBtnEl.style.display = 'none';
      renoHintBtnEl.addEventListener('click', () => {
        if (kernel?.settingsOverlay?.isOpen) return;
        kernel?.audio?.unlock?.();
        kernel?.eventBus?.emit?.('interaction:trigger', {
          actionId: 'open_renovation',
          targetId: 'inn_welcome_counter',
          triggerType: 'hud',
        });
      });
      actionsRowEl.appendChild(renoHintBtnEl);

      const quickDefs = [
        { iconId: 'journal', key: 'J', contextId: 'QUEST_JOURNAL', labelKey: 'sys.hud.short_journal', fallback: 'Sổ', action: 'hud_open_journal' },
        { iconId: 'case', key: 'C', contextId: 'SOUL_CASE_INVESTIGATION', labelKey: 'sys.hud.short_case', fallback: 'Án', action: 'hud_open_case' },
        { iconId: 'map', key: 'M', contextId: 'WORLD_AND_ESTATE_MAP', labelKey: 'sys.hud.short_map', fallback: 'Đồ', action: 'hud_open_map' },
        { iconId: 'satchel', key: 'B', contextId: 'SATCHEL_INVENTORY', labelKey: 'sys.hud.short_satchel', fallback: 'Tráp', action: 'hud_open_satchel' },
      ];
      quickBtns = [];
      for (const qd of quickDefs) {
        const built = makeIconBtn({
          iconId: qd.iconId,
          key: qd.key,
          labelText: qd.fallback,
          className: 'v3-hud-seal-btn',
          action: qd.action,
        });
        built.btn.addEventListener('click', () => {
          if (kernel?.settingsOverlay?.isOpen) return;
          kernel?.audio?.unlock?.();
          const topId = router?.getCurrentContext?.()?.id;
          if (!topId || topId === HUD_CONTEXT_ID) {
            const payload = qd.contextId === 'SATCHEL_INVENTORY'
              ? {
                  economy: kernel?.activeRegion?.innSimulation?.economy || null,
                  materials: kernel?.activeRegion?.innSimulation?.materials || null,
                  inventory: kernel?.activeRegion?.innSimulation?.inventory || null,
                }
              : null;
            router?.push?.(qd.contextId, payload)?.catch?.(() => {});
          }
        });
        quickBtns.push({
          btn: built.btn,
          labelSpan: built.labelSpan,
          key: qd.key,
          labelKey: qd.labelKey,
          fallback: qd.fallback,
          lastLabel: qd.fallback,
        });
        actionsRowEl.appendChild(built.btn);
      }

      const divider = document.createElement('span');
      divider.className = 'v3-hud-strip-divider';
      if (typeof divider.setAttribute === 'function') {
        divider.setAttribute('aria-hidden', 'true');
      }
      actionsRowEl.appendChild(divider);

      const settingsBuilt = makeIconBtn({
        iconId: 'settings',
        key: 'O',
        labelText: 'Cài Đặt',
        className: 'v3-hud-seal-btn is-settings-seal',
        action: 'open_settings',
        datasetKey: 'hudSettingsBtn',
      });
      settingsBtnEl = settingsBuilt.btn;
      settingsBtnEl._labelSpan = settingsBuilt.labelSpan;
      settingsBtnEl.addEventListener('click', () => {
        kernel?.audio?.unlock?.();
        kernel?.settingsOverlay?.toggle?.({ triggerElement: settingsBtnEl });
      });
      actionsRowEl.appendChild(settingsBtnEl);

      root.appendChild(actionsRowEl);

      // 3. Bottom-left non-blocking InnerMonologue celadon strip
      monoEl = document.createElement('div');
      monoEl.className = 'v3-hud-monologue-strip';
      monoEl.dataset.monologueStrip = 'true';
      monoEl.style.display = 'none';
      root.appendChild(monoEl);

      // 4. Hidden-by-default F3 Debug Telemetry strip
      debugPanelEl = document.createElement('div');
      debugPanelEl.id = 'v3-debug-telemetry';
      debugPanelEl.className = 'v3-debug-telemetry-bar';
      debugPanelEl.dataset.debugTelemetry = 'true';
      debugPanelEl.style.display = kernel?.debugTelemetryVisible ? 'block' : 'none';
      _lastDebugDisplay = debugPanelEl.style.display;
      root.appendChild(debugPanelEl);

      const bus = kernel?.eventBus;
      if (bus && typeof bus.on === 'function') {
        unsubs.push(
          bus.on('i18n:locale-changed', () => {
            refreshHudText();
            refreshDynamicState();
          }),
          bus.on('monologue:spoken', (cap) => {
            if (monoEl && cap?.textKey) {
              showDiegeticToast(cap.textKey, cap.params || null, cap.staticUntilChoice ? 0 : ((cap.durationSec || 4.5) * 1000));
            }
          }),
          bus.on('monologue:cleared', () => {
            if (toastTimeoutId !== null && typeof window !== 'undefined' && typeof window.clearTimeout === 'function') {
              window.clearTimeout(toastTimeoutId);
              toastTimeoutId = null;
            }
            setMonoState('none');
          }),
          bus.on('gardening:blocked-remote', (evt) => {
            showDiegeticToast(evt?.textKey || 'gp.garden.need_physical_garden', null, 4500);
          }),
          bus.on('inn:rest-completed', (evt) => {
            showDiegeticToast(
              evt?.textKey || 'sys.rest.morning_summary',
              evt?.params || { day: evt?.day ?? 2, coin: evt?.settledCoin ?? 0 },
              5200
            );
            refreshHudText();
            refreshDynamicState();
          }),
          bus.on('agency:choice-applied', () => {
            refreshHudText();
            refreshDynamicState();
          }),
          bus.on('narrative:objective-updated', () => {
            refreshHudText();
            refreshDynamicState();
          }),
          bus.on('debug:telemetry-toggled', () => {
            resetPollTimer();
            refreshDynamicState();
          }),
          bus.on('ui:context-changed', (evt) => {
            const isExploration = !evt?.contextId || evt.contextId === HUD_CONTEXT_ID;
            if (_isExplorationVisible !== isExploration) {
              _isExplorationVisible = isExploration;
              const disp = isExploration ? 'flex' : 'none';
              if (actionsRowEl) actionsRowEl.style.display = disp;
              if (plaqueEl) plaqueEl.style.display = disp;
              if (!isExploration) setMonoState('none');
            }
            if (isExploration) {
              refreshDynamicState();
            }
          })
        );
      }

      refreshHudText();
      refreshDynamicState();
      resetPollTimer();
    },
    unmount() {
      for (const u of unsubs) u?.();
      unsubs = [];
      if (timerId !== null && typeof window !== 'undefined') {
        window.clearInterval(timerId);
        timerId = null;
      }
      if (toastTimeoutId !== null && typeof window !== 'undefined' && typeof window.clearTimeout === 'function') {
        window.clearTimeout(toastTimeoutId);
        toastTimeoutId = null;
      }
      if (plaqueEl?.parentNode) plaqueEl.parentNode.removeChild(plaqueEl);
      if (actionsRowEl?.parentNode) actionsRowEl.parentNode.removeChild(actionsRowEl);
      if (monoEl?.parentNode) monoEl.parentNode.removeChild(monoEl);
      if (debugPanelEl?.parentNode) debugPanelEl.parentNode.removeChild(debugPanelEl);
      plaqueEl = null;
      locTitleEl = null;
      objectiveBodyEl = null;
      actionsRowEl = null;
      renoHintBtnEl = null;
      renoLabelSpan = null;
      settingsBtnEl = null;
      quickBtns = [];
      monoEl = null;
      debugPanelEl = null;
    },
  };
}
