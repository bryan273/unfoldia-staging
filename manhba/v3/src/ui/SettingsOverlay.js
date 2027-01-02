/**
 * SettingsOverlay
 * Operational Settings drawer ("La Kinh Cai Dat") mounted inside #ui-root at z-index 95
 * WITHOUT registering a 12th gameplay context on UIRouter (preserves the 11-context contract).
 *
 * Persists to localStorage ('TSQ-V3/settings') and SaveStoreV3 meta.locale, controlling:
 * 1. Live 4-Locale Switch (vi, zh-CN, en, id)
 * 2. Audio (Master Mute toggle, Master Volume slider, Ambient Volume slider, Chime test)
 * 3. Graphics Resolution Mode (Adaptive DPR, Native Retina 2.0, Performance 1.25)
 * 4. Diagnostics (Toggle F3 Debug Telemetry overlay)
 * 5. Explicit Phase 2 disabled indicator for Custom Keybinding Rebind
 */

import { SUPPORTED_LOCALES } from '../core/I18nManager.js';
import { DPR_MODES } from '../core/DynamicDPRGovernor.js';

export const SETTINGS_STORAGE_KEY = 'TSQ-V3/settings';
export const SUBTITLE_SPEEDS = Object.freeze(['instant', 'fast', 'normal', 'slow']);

const LOCALE_DISPLAY_NAMES = Object.freeze({
  vi: 'Tiếng Việt',
  'zh-CN': '简体中文',
  en: 'English',
  id: 'Bahasa Indonesia',
});

export class SettingsOverlay {
  constructor({ rootElement = null, kernel = null, i18n = null, audio = null, uiRouter = null } = {}) {
    this.rootElement = rootElement;
    this.kernel = kernel;
    this.i18n = i18n || kernel?.i18n || null;
    this.audio = audio || kernel?.audio || null;
    this.uiRouter = uiRouter || kernel?.uiRouter || null;

    this.isOpen = false;
    this._backdropEl = null;
    this._priorFocusEl = null;
    this._priorMovementEnabled = true;
    this._unsubs = [];
    this._uiRefs = null;
    this._tabTrapHandler = null;

    this.state = {
      locale: this.i18n?.locale || 'vi',
      muted: Boolean(this.audio?.muted),
      masterVolume: this.audio?.masterVolume ?? 0.75,
      ambientVolume: this.audio?.ambientVolume ?? 0.65,
      dprMode: this.kernel?.dprGovernor?.getMode?.() || DPR_MODES.ADAPTIVE,
      subtitleSpeed: 'instant',
    };

    this._loadPersistedSettings();
    if (this.kernel) {
      this.kernel.subtitleSpeed = this.state.subtitleSpeed;
    }
    this._bindEvents();
  }

  t(key, fallback = '') {
    const mgr = this.i18n || this.kernel?.i18n;
    return mgr?.t?.(key, fallback) || fallback || key;
  }

  getSubtitleSpeed() {
    return SUBTITLE_SPEEDS.includes(this.state.subtitleSpeed) ? this.state.subtitleSpeed : 'instant';
  }

  setSubtitleSpeed(speed) {
    if (!SUBTITLE_SPEEDS.includes(speed)) return false;
    this.state.subtitleSpeed = speed;
    if (this.kernel) {
      this.kernel.subtitleSpeed = speed;
      if (this.kernel.narrativeDirector?.innerMonologue) {
        this.kernel.narrativeDirector.innerMonologue.subtitleSpeed = speed;
      }
    }
    this._persistSettings();
    this._syncDynamicControls();
    this.kernel?.eventBus?.emit?.('ui:subtitle-speed-changed', { subtitleSpeed: speed });
    return true;
  }

  _loadPersistedSettings() {
    try {
      const raw = globalThis.localStorage?.getItem?.(SETTINGS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;

      if (SUPPORTED_LOCALES.includes(parsed.locale)) {
        this.state.locale = parsed.locale;
        this.i18n?.setLocale?.(parsed.locale);
      }
      if (typeof parsed.muted === 'boolean') {
        this.state.muted = parsed.muted;
        this.audio?.setMuted?.(parsed.muted);
      }
      if (Number.isFinite(Number(parsed.masterVolume))) {
        this.state.masterVolume = Math.max(0, Math.min(1, Number(parsed.masterVolume)));
        this.audio?.setMasterVolume?.(this.state.masterVolume);
      }
      if (Number.isFinite(Number(parsed.ambientVolume))) {
        this.state.ambientVolume = Math.max(0, Math.min(1, Number(parsed.ambientVolume)));
        this.audio?.setAmbientVolume?.(this.state.ambientVolume);
      }
      if (
        parsed.dprMode === DPR_MODES.ADAPTIVE ||
        parsed.dprMode === DPR_MODES.FIXED_RETINA ||
        parsed.dprMode === DPR_MODES.PERFORMANCE
      ) {
        this.state.dprMode = parsed.dprMode;
        this.kernel?.dprGovernor?.setMode?.(parsed.dprMode);
      }
      if (SUBTITLE_SPEEDS.includes(parsed.subtitleSpeed)) {
        this.state.subtitleSpeed = parsed.subtitleSpeed;
      }
    } catch {
      // Ignore storage read errors in restricted environments
    }
  }

  _persistSettings() {
    this.state.locale = this.i18n?.locale || this.state.locale;
    this.state.muted = Boolean(this.audio ? this.audio.muted : this.state.muted);
    this.state.masterVolume = this.audio ? this.audio.masterVolume : this.state.masterVolume;
    this.state.ambientVolume = this.audio ? this.audio.ambientVolume : this.state.ambientVolume;
    this.state.dprMode = this.kernel?.dprGovernor?.getMode?.() || this.state.dprMode;
    this.state.subtitleSpeed = this.getSubtitleSpeed();
    if (this.kernel) {
      this.kernel.subtitleSpeed = this.state.subtitleSpeed;
    }

    try {
      globalThis.localStorage?.setItem?.(SETTINGS_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage write errors
    }

    try {
      const store = this.kernel?.saveStore;
      if (store && typeof store.read === 'function' && typeof store.write === 'function') {
        const existing = store.read('auto');
        if (existing && existing.meta) {
          existing.meta.locale = this.state.locale;
          store.write(existing, 'auto');
        }
      }
    } catch {
      // Non-fatal save sync
    }
  }

  _bindEvents() {
    const bus = this.kernel?.eventBus;
    if (!bus || typeof bus.on !== 'function') return;
    this._unsubs.push(
      bus.on('i18n:locale-changed', (evt) => {
        if (evt?.locale) {
          this.state.locale = evt.locale;
          this._persistSettings();
          if (this.isOpen) this._renderContents();
        }
      }),
      bus.on('debug:telemetry-toggled', () => {
        if (this.isOpen) this._syncDynamicControls();
      })
    );
  }

  _syncDynamicControls() {
    const refs = this._uiRefs;
    if (!refs || !this.isOpen) return;

    const isMuted = Boolean(this.audio ? this.audio.muted : this.state.muted);
    if (refs.muteBtn) {
      refs.muteBtn.className = isMuted ? 'v3-settings-btn is-active' : 'v3-settings-btn';
      refs.muteBtn.textContent = isMuted
        ? this.t('sys.settings.audio_muted', 'Âm thanh: Đang tắt')
        : this.t('sys.settings.audio_unmuted', 'Âm thanh: Đang bật');
    }

    const curDprMode = this.kernel?.dprGovernor?.getMode?.() || this.state.dprMode;
    for (const item of refs.dprButtons || []) {
      item.btn.className = curDprMode === item.mode ? 'v3-settings-btn is-active' : 'v3-settings-btn';
    }

    const curSpeed = this.getSubtitleSpeed();
    for (const item of refs.speedButtons || []) {
      item.btn.className = curSpeed === item.speed ? 'v3-settings-btn is-active' : 'v3-settings-btn';
    }

    if (refs.diagBtn) {
      const dbgOn = Boolean(this.kernel?.debugTelemetryVisible);
      refs.diagBtn.className = dbgOn
        ? 'v3-settings-btn v3-settings-full-btn is-active'
        : 'v3-settings-btn v3-settings-full-btn';
      refs.diagBtn.textContent = dbgOn
        ? `${this.t('sys.settings.debug_overlay', 'Thông số Kỹ thuật (F3)')}: ${this.t('sys.settings.state_on', 'Đang hiện')}`
        : `${this.t('sys.settings.debug_overlay', 'Thông số Kỹ thuật (F3)')}: ${this.t('sys.settings.state_off', 'Đang ẩn')}`;
    }
  }

  open({ triggerElement = null } = {}) {
    if (this.isOpen || !this.rootElement || typeof document === 'undefined') return false;
    this.isOpen = true;
    this._priorFocusEl = triggerElement || (typeof document !== 'undefined' ? document.activeElement : null);

    const im = this.kernel?.inputManager;
    this._priorMovementEnabled = im ? Boolean(im.movementEnabled) : true;
    im?.setMovementEnabled?.(false);
    this.kernel?.interactionController?.setBadgeSuppressed?.(true);
    this.audio?.unlock?.();
    this.audio?.playScrollOpen?.();

    const backdrop = document.createElement('div');
    backdrop.className = 'v3-settings-backdrop v3-interactive';
    backdrop.dataset.settingsOverlay = 'true';
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        this.close();
      }
    });

    this._backdropEl = backdrop;
    this.rootElement.appendChild(backdrop);
    this._renderContents();

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function' && !this._tabTrapHandler) {
      this._tabTrapHandler = (e) => {
        if (!this.isOpen || e.key !== 'Tab' || !this._backdropEl) return;
        if (typeof this._backdropEl.querySelectorAll !== 'function') return;
        let nodes = [];
        try {
          nodes = Array.from(this._backdropEl.querySelectorAll('button, input, select, textarea, [tabindex]'));
        } catch {
          return;
        }
        const focusables = nodes.filter((el) => el && !el.disabled && el.getAttribute?.('tabindex') !== '-1');
        if (focusables.length === 0) {
          e.preventDefault?.();
          return;
        }
        const active = typeof document !== 'undefined' ? document.activeElement : null;
        const idx = focusables.indexOf(active);
        if (idx === -1) {
          e.preventDefault?.();
          focusables[e.shiftKey ? focusables.length - 1 : 0]?.focus?.();
        } else if (e.shiftKey && idx === 0) {
          e.preventDefault?.();
          focusables[focusables.length - 1]?.focus?.();
        } else if (!e.shiftKey && idx === focusables.length - 1) {
          e.preventDefault?.();
          focusables[0]?.focus?.();
        }
      };
      window.addEventListener('keydown', this._tabTrapHandler);
    }

    if (typeof this._uiRefs?.closeBtn?.focus === 'function') {
      try {
        this._uiRefs.closeBtn.focus();
      } catch {
        // Ignore headless focus restrictions
      }
    }

    this.kernel?.eventBus?.emit?.('ui:settings-changed', { isOpen: true, state: { ...this.state } });
    return true;
  }

  close() {
    if (!this.isOpen) return false;
    this.isOpen = false;

    if (this._tabTrapHandler && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('keydown', this._tabTrapHandler);
    }
    this._tabTrapHandler = null;

    if (this._backdropEl?.parentNode) {
      this._backdropEl.parentNode.removeChild(this._backdropEl);
    }
    this._backdropEl = null;
    this._uiRefs = null;

    // Restore movement & interaction prompt only if underlying UIRouter context does not lock movement
    const router = this.uiRouter || this.kernel?.uiRouter;
    const topCtx = router?.getCurrentContext?.();
    const underlyingLocks = Boolean(topCtx?.descriptor?.lockPlayerMovement);
    const isExploration = !topCtx || topCtx.id === 'EXPLORATION_HUD';

    if (!underlyingLocks && this._priorMovementEnabled) {
      this.kernel?.inputManager?.setMovementEnabled?.(true);
    }
    this.kernel?.interactionController?.setBadgeSuppressed?.(!isExploration);
    this.audio?.playSealClick?.();

    if (this._priorFocusEl && typeof this._priorFocusEl.focus === 'function') {
      try {
        this._priorFocusEl.focus();
      } catch {
        // Ignore detached focus node
      }
    }
    this._priorFocusEl = null;

    this.kernel?.eventBus?.emit?.('ui:settings-changed', { isOpen: false, state: { ...this.state } });
    return true;
  }

  toggle(opts = {}) {
    return this.isOpen ? this.close() : this.open(opts);
  }

  _renderContents() {
    if (!this._backdropEl || typeof document === 'undefined') return;
    this._backdropEl.innerHTML = '';

    const drawer = document.createElement('section');
    drawer.className = 'v3-settings-drawer v3-interactive';
    if (typeof drawer.setAttribute === 'function') {
      drawer.setAttribute('role', 'dialog');
      drawer.setAttribute('aria-modal', 'true');
    }

    // Header
    const header = document.createElement('div');
    header.className = 'v3-settings-header';

    const title = document.createElement('h2');
    title.className = 'v3-title-serif v3-settings-title';
    title.textContent = this.t('sys.settings.title', 'La Kinh Cài Đặt');

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'v3-settings-close-btn';
    closeBtn.dataset.action = 'close_settings';
    closeBtn.textContent = `[Esc] ${this.t('sys.ui.close', 'Đóng')}`;
    closeBtn.addEventListener('click', () => this.close());

    header.appendChild(title);
    header.appendChild(closeBtn);
    drawer.appendChild(header);

    // 1. Live 4-Locale Switch
    const langGroup = document.createElement('div');
    langGroup.className = 'v3-settings-group';

    const langLabel = document.createElement('div');
    langLabel.className = 'v3-settings-group-label';
    langLabel.textContent = this.t('sys.settings.section_language', 'Ngôn Ngữ Hiển Thị');
    langGroup.appendChild(langLabel);

    const langGrid = document.createElement('div');
    langGrid.className = 'v3-settings-lang-grid';
    const curLocale = this.i18n?.locale || this.state.locale;

    for (const code of SUPPORTED_LOCALES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.action = 'settings_switch_locale';
      btn.dataset.locale = code;
      btn.className = code === curLocale ? 'v3-settings-btn is-active' : 'v3-settings-btn';
      btn.textContent = LOCALE_DISPLAY_NAMES[code] || code;
      btn.addEventListener('click', () => {
        this.audio?.unlock?.();
        this.audio?.playSealClick?.();
        this.i18n?.setLocale?.(code);
        this.state.locale = code;
        this._persistSettings();
      });
      langGrid.appendChild(btn);
    }
    langGroup.appendChild(langGrid);
    drawer.appendChild(langGroup);

    // 2. Audio Controls (Mute, Master Volume, Ambient Volume, Chime Test)
    const audioGroup = document.createElement('div');
    audioGroup.className = 'v3-settings-group';

    const audioLabel = document.createElement('div');
    audioLabel.className = 'v3-settings-group-label';
    audioLabel.textContent = this.t('sys.settings.section_audio', 'Âm Cảnh & Hiệu Ứng');
    audioGroup.appendChild(audioLabel);

    const audioBtnRow = document.createElement('div');
    audioBtnRow.className = 'v3-settings-row-2col';

    const isMuted = Boolean(this.audio ? this.audio.muted : this.state.muted);
    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.dataset.action = 'settings_toggle_mute';
    muteBtn.className = isMuted ? 'v3-settings-btn is-active' : 'v3-settings-btn';
    muteBtn.textContent = isMuted
      ? this.t('sys.settings.audio_muted', 'Âm thanh: Đang tắt')
      : this.t('sys.settings.audio_unmuted', 'Âm thanh: Đang bật');
    muteBtn.addEventListener('click', () => {
      this.audio?.unlock?.();
      const nextMuted = !Boolean(this.audio?.muted);
      this.audio?.setMuted?.(nextMuted);
      this.state.muted = nextMuted;
      this._persistSettings();
      if (!nextMuted) this.audio?.playChime?.(528, 0.16);
      this._syncDynamicControls();
    });

    const chimeBtn = document.createElement('button');
    chimeBtn.type = 'button';
    chimeBtn.dataset.action = 'settings_test_chime';
    chimeBtn.className = 'v3-settings-btn';
    chimeBtn.textContent = this.t('sys.settings.test_chime', 'Thử tiếng chuông');
    chimeBtn.addEventListener('click', () => {
      this.audio?.unlock?.();
      if (this.audio?.muted) {
        this.audio.setMuted(false);
        this.state.muted = false;
        this._persistSettings();
        this._syncDynamicControls();
      }
      this.audio?.playChime?.(587.33, 0.22);
    });

    audioBtnRow.appendChild(muteBtn);
    audioBtnRow.appendChild(chimeBtn);
    audioGroup.appendChild(audioBtnRow);

    const makeSliderRow = (labelKey, fallbackLabel, currentVal, dataAction, onChangeVal) => {
      const row = document.createElement('label');
      row.className = 'v3-settings-slider-row';

      const nameSpan = document.createElement('span');
      nameSpan.className = 'v3-settings-slider-name';
      nameSpan.textContent = this.t(labelKey, fallbackLabel);

      const input = document.createElement('input');
      input.type = 'range';
      input.min = '0';
      input.max = '100';
      input.step = '1';
      input.value = String(Math.round(currentVal * 100));
      input.className = 'v3-settings-range';
      input.dataset.action = dataAction;

      const valSpan = document.createElement('span');
      valSpan.className = 'v3-settings-slider-val';
      valSpan.textContent = `${Math.round(currentVal * 100)}%`;

      input.addEventListener('input', () => {
        this.audio?.unlock?.();
        const pct = Math.max(0, Math.min(100, Number(input.value) || 0));
        valSpan.textContent = `${pct}%`;
        onChangeVal(pct / 100);
        this._persistSettings();
      });

      row.appendChild(nameSpan);
      row.appendChild(input);
      row.appendChild(valSpan);
      return row;
    };

    audioGroup.appendChild(
      makeSliderRow(
        'sys.settings.master_volume',
        'Âm lượng tổng',
        this.audio?.masterVolume ?? this.state.masterVolume,
        'settings_master_volume',
        (v) => {
          this.state.masterVolume = v;
          this.audio?.setMasterVolume?.(v);
        }
      )
    );
    audioGroup.appendChild(
      makeSliderRow(
        'sys.settings.ambient_volume',
        'Âm cảnh quán',
        this.audio?.ambientVolume ?? this.state.ambientVolume,
        'settings_ambient_volume',
        (v) => {
          this.state.ambientVolume = v;
          this.audio?.setAmbientVolume?.(v);
        }
      )
    );
    drawer.appendChild(audioGroup);

    // 3. Graphics DPR Resolution Mode
    const gfxGroup = document.createElement('div');
    gfxGroup.className = 'v3-settings-group';

    const gfxLabel = document.createElement('div');
    gfxLabel.className = 'v3-settings-group-label';
    gfxLabel.textContent = this.t('sys.settings.section_graphics', 'Độ Phân Giải Đồ Họa');
    gfxGroup.appendChild(gfxLabel);

    const dprRow = document.createElement('div');
    dprRow.className = 'v3-settings-dpr-grid';
    const curDprMode = this.kernel?.dprGovernor?.getMode?.() || this.state.dprMode;

    const dprChoices = [
      { mode: DPR_MODES.ADAPTIVE, key: 'sys.settings.dpr_adaptive', fb: 'Tự động 60Hz' },
      { mode: DPR_MODES.FIXED_RETINA, key: 'sys.settings.dpr_retina', fb: 'Retina 2.0x' },
      { mode: DPR_MODES.PERFORMANCE, key: 'sys.settings.dpr_performance', fb: 'Hiệu năng 1.25x' },
    ];
    const dprButtons = [];
    for (const item of dprChoices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.action = 'settings_dpr_mode';
      btn.dataset.dprMode = item.mode;
      btn.className = curDprMode === item.mode ? 'v3-settings-btn is-active' : 'v3-settings-btn';
      btn.textContent = this.t(item.key, item.fb);
      btn.addEventListener('click', () => {
        this.kernel?.dprGovernor?.setMode?.(item.mode);
        this.state.dprMode = item.mode;
        this._persistSettings();
        this.audio?.playSealClick?.();
        this._syncDynamicControls();
      });
      dprButtons.push({ mode: item.mode, btn });
      dprRow.appendChild(btn);
    }
    gfxGroup.appendChild(dprRow);
    drawer.appendChild(gfxGroup);

    // 4. Subtitle / Dialogue Text Speed
    const subGroup = document.createElement('div');
    subGroup.className = 'v3-settings-group';

    const subLabel = document.createElement('div');
    subLabel.className = 'v3-settings-group-label';
    subLabel.textContent = this.t('sys.settings.section_subtitle_speed', 'Tốc Độ Thoại & Phụ Đề');
    subGroup.appendChild(subLabel);

    const subRow = document.createElement('div');
    subRow.className = 'v3-settings-lang-grid';
    const curSpeed = this.getSubtitleSpeed();
    const speedChoices = [
      { speed: 'instant', key: 'sys.settings.speed_instant', fb: 'Hiện Ngay' },
      { speed: 'fast', key: 'sys.settings.speed_fast', fb: 'Nhanh' },
      { speed: 'normal', key: 'sys.settings.speed_normal', fb: 'Vừa' },
      { speed: 'slow', key: 'sys.settings.speed_slow', fb: 'Chậm' },
    ];
    const speedButtons = [];
    for (const item of speedChoices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.action = 'settings_subtitle_speed';
      btn.dataset.subtitleSpeed = item.speed;
      btn.className = curSpeed === item.speed ? 'v3-settings-btn is-active' : 'v3-settings-btn';
      btn.textContent = this.t(item.key, item.fb);
      btn.addEventListener('click', () => {
        this.audio?.playSealClick?.();
        this.setSubtitleSpeed(item.speed);
      });
      speedButtons.push({ speed: item.speed, btn });
      subRow.appendChild(btn);
    }
    subGroup.appendChild(subRow);
    drawer.appendChild(subGroup);

    // 5. Developer / Advanced Diagnostics Toggle (F3 - off by default)
    const diagGroup = document.createElement('div');
    diagGroup.className = 'v3-settings-group is-developer-group';

    const diagLabel = document.createElement('div');
    diagLabel.className = 'v3-settings-group-label';
    diagLabel.textContent = this.t('sys.settings.section_developer', 'Nhà Phát Triển & Chẩn Đoán');
    diagGroup.appendChild(diagLabel);

    const diagBtn = document.createElement('button');
    diagBtn.type = 'button';
    diagBtn.dataset.action = 'settings_toggle_debug';
    const dbgOn = Boolean(this.kernel?.debugTelemetryVisible);
    diagBtn.className = dbgOn ? 'v3-settings-btn v3-settings-full-btn is-active' : 'v3-settings-btn v3-settings-full-btn';
    diagBtn.textContent = dbgOn
      ? `${this.t('sys.settings.debug_overlay', 'Thông số Kỹ thuật (F3)')}: ${this.t('sys.settings.state_on', 'Đang hiện')}`
      : `${this.t('sys.settings.debug_overlay', 'Thông số Kỹ thuật (F3)')}: ${this.t('sys.settings.state_off', 'Đang ẩn')}`;
    diagBtn.addEventListener('click', () => {
      this.kernel?.toggleDebugTelemetry?.();
      this.audio?.playSealClick?.();
    });
    diagGroup.appendChild(diagBtn);
    drawer.appendChild(diagGroup);

    this._uiRefs = {
      closeBtn,
      muteBtn,
      dprButtons,
      speedButtons,
      diagBtn,
    };

    this._backdropEl.appendChild(drawer);
  }

  dispose() {
    this.close();
    for (const u of this._unsubs) u?.();
    this._unsubs = [];
  }
}
