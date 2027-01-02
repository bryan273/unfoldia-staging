/**
 * UIRouter
 * Pushdown State Stack managing the 11 independent UI contexts and syncing
 * CameraDirector, InputManager, WorldClock, rootElement dataset, and EventBus.
 */

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/ui/UIRouter',
  phase: 'VS-M2',
  responsibility: 'Pushdown UI context stack with overlay layering and camera/input/clock sync',
});

export class UIRouter {
  constructor({
    rootElement = null,
    cameraDirector = null,
    inputManager = null,
    worldClock = null,
    kernel = null,
  } = {}) {
    this.rootElement = rootElement;
    this.cameraDirector = cameraDirector;
    this.inputManager = inputManager;
    this.worldClock = worldClock;
    this.kernel = kernel;
    this.registry = new Map();
    this.stack = [];
    this._tabTrapHandler = null;
  }

  registerContext(descriptor) {
    if (!descriptor || !descriptor.id) return this;
    this.registry.set(descriptor.id, descriptor);
    return this;
  }

  getContextDescriptor(contextId) {
    return this.registry.get(contextId) || null;
  }

  getCurrentContext() {
    return this.stack.length > 0 ? this.stack[this.stack.length - 1] : null;
  }

  getStackIds() {
    return this.stack.map((entry) => entry.id);
  }

  isInputLocked() {
    const top = this.getCurrentContext();
    return Boolean(top?.descriptor?.lockPlayerMovement);
  }

  async push(contextId, payload = null) {
    const desc = this.registry.get(contextId);
    if (!desc) {
      throw new Error(`UIRouter: unregistered context "${contextId}"`);
    }

    const prev = this.getCurrentContext();
    const prevId = prev ? prev.id : null;
    const isOverlay = Boolean(desc.isOverlay || desc.keepUnderlyingMounted);
    const priorFocusEl = (typeof document !== 'undefined' && document?.activeElement) ? document.activeElement : null;

    if (!isOverlay) {
      this._unmountActiveStack();
    }

    const entry = {
      id: contextId,
      descriptor: desc,
      payload,
      mounted: false,
      isOverlay,
      zIndex: 30 + (this.stack.length + 1) * 10,
      prevCameraRig: null,
      pushedCameraRig: false,
      priorFocusEl,
      containerEl: null,
    };

    this.stack.push(entry);
    this._pushCameraRigIfNeeded(entry, desc, payload);
    this._applyBindings(desc, { contextId, previousContextId: prevId, payload });

    try {
      await this._mountEntry(entry);
    } catch (err) {
      this.stack.pop();
      this._restoreCameraRigIfPushed(entry);
      const fallback = this.getCurrentContext();
      if (fallback) {
        this._applyBindings(fallback.descriptor, { contextId: fallback.id, previousContextId: contextId, payload: fallback.payload });
        if (!fallback.mounted) await this._mountEntry(fallback);
      } else {
        this._resetBindings(contextId);
      }
      this._syncModalTabTrap();
      throw err;
    }
    this._syncModalTabTrap();
    this._focusModalEntry(entry);
    return entry;
  }

  _restoreFocus(el) {
    if (!el || typeof el.focus !== 'function') return;
    if (el.isConnected === false) return;
    try {
      el.focus();
    } catch {
      // Ignore detached or non-focusable nodes in headless/mock DOM
    }
  }

  async pop() {
    if (this.stack.length === 0) return null;
    const popped = this.stack.pop();
    this._unmountEntry(popped);
    this._restoreCameraRigIfPushed(popped);

    const next = this.getCurrentContext();
    if (next) {
      this._applyBindings(next.descriptor, {
        contextId: next.id,
        previousContextId: popped.id,
        payload: next.payload,
      });
      if (!next.mounted) {
        await this._mountEntry(next);
      }
      if (popped.isOverlay || next.id === 'EXPLORATION_HUD') {
        this._restoreFocus(popped.priorFocusEl);
      } else if (next.descriptor?.lockPlayerMovement) {
        this._focusModalEntry(next);
      }
    } else {
      this._resetBindings(popped.id);
      this._restoreFocus(popped.priorFocusEl);
    }

    this._syncModalTabTrap();
    return popped;
  }

  async replace(contextId, payload = null) {
    const desc = this.registry.get(contextId);
    if (!desc) {
      throw new Error(`UIRouter: unregistered context "${contextId}"`);
    }

    let prevId = null;
    let inheritedFocusEl = null;
    if (this.stack.length > 0) {
      const popped = this.stack.pop();
      prevId = popped.id;
      inheritedFocusEl = popped.priorFocusEl || null;
      this._unmountEntry(popped);
      this._restoreCameraRigIfPushed(popped);
    }
    const priorFocusEl = inheritedFocusEl || ((typeof document !== 'undefined' && document?.activeElement) ? document.activeElement : null);

    const isOverlay = Boolean(desc.isOverlay || desc.keepUnderlyingMounted);
    if (!isOverlay) {
      this._unmountActiveStack();
    }

    const entry = {
      id: contextId,
      descriptor: desc,
      payload,
      mounted: false,
      isOverlay,
      zIndex: 30 + (this.stack.length + 1) * 10,
      prevCameraRig: null,
      pushedCameraRig: false,
      priorFocusEl,
      containerEl: null,
    };

    this.stack.push(entry);
    this._pushCameraRigIfNeeded(entry, desc, payload);
    this._applyBindings(desc, { contextId, previousContextId: prevId, payload });

    try {
      await this._mountEntry(entry);
    } catch (err) {
      this.stack.pop();
      this._restoreCameraRigIfPushed(entry);
      const fallback = this.getCurrentContext();
      if (fallback) {
        this._applyBindings(fallback.descriptor, { contextId: fallback.id, previousContextId: contextId, payload: fallback.payload });
        if (!fallback.mounted) await this._mountEntry(fallback);
      } else {
        this._resetBindings(contextId);
      }
      this._syncModalTabTrap();
      throw err;
    }
    this._syncModalTabTrap();
    this._focusModalEntry(entry);
    return entry;
  }

  async handleEscape() {
    const top = this.getCurrentContext();
    if (!top) return false;
    if (this.stack.length <= 1 || top.id === 'EXPLORATION_HUD') {
      return false;
    }
    if (top.descriptor?.escapeClosable === false || top.payload?.skippable === false) {
      return false;
    }
    await this.pop();
    return true;
  }

  clear() {
    let lastId = null;
    let restoreEl = null;
    while (this.stack.length > 0) {
      const top = this.stack.pop();
      lastId = top.id;
      if (top.priorFocusEl) restoreEl = top.priorFocusEl;
      this._unmountEntry(top);
      this._restoreCameraRigIfPushed(top);
    }
    this._syncModalTabTrap();
    this._resetBindings(lastId);
    this._restoreFocus(restoreEl);
  }

  _getModalFocusables(container) {
    if (!container || typeof container.querySelectorAll !== 'function') return [];
    let raw = [];
    try {
      raw = Array.from(container.querySelectorAll('button, input, select, textarea, [tabindex]'));
    } catch {
      return [];
    }
    return raw.filter((el) => {
      if (!el || el.disabled) return false;
      const ti = el.getAttribute?.('tabindex');
      if (ti === '-1') return false;
      if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
        try {
          const st = window.getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden') return false;
        } catch {
          // Ignore non-DOM mock nodes
        }
      }
      return true;
    });
  }

  _focusModalEntry(entry) {
    if (!entry?.descriptor?.lockPlayerMovement || !entry.containerEl) return;
    if (typeof document === 'undefined') return;
    const active = document.activeElement;
    if (active && typeof entry.containerEl.contains === 'function' && entry.containerEl.contains(active)) {
      return;
    }
    const focusables = this._getModalFocusables(entry.containerEl);
    const target = focusables[0] || entry.containerEl;
    if (target && typeof target.focus === 'function') {
      try {
        target.focus();
      } catch {
        // Ignore headless focus restrictions
      }
    }
  }

  _syncModalTabTrap() {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const top = this.getCurrentContext();
    const shouldTrap = Boolean(top && top.mounted && top.descriptor?.lockPlayerMovement);

    if (shouldTrap && !this._tabTrapHandler) {
      this._tabTrapHandler = (e) => {
        if (e.key !== 'Tab' || this.kernel?.settingsOverlay?.isOpen) return;
        const cur = this.getCurrentContext();
        if (!cur || !cur.descriptor?.lockPlayerMovement) return;
        const container = cur.containerEl || this.rootElement;
        const focusables = this._getModalFocusables(container);
        if (focusables.length === 0) {
          e.preventDefault?.();
          return;
        }
        const active = typeof document !== 'undefined' ? document.activeElement : null;
        const idx = focusables.indexOf(active);
        if (idx === -1) {
          e.preventDefault?.();
          const target = focusables[e.shiftKey ? focusables.length - 1 : 0];
          target?.focus?.();
        } else if (e.shiftKey && idx === 0) {
          e.preventDefault?.();
          focusables[focusables.length - 1]?.focus?.();
        } else if (!e.shiftKey && idx === focusables.length - 1) {
          e.preventDefault?.();
          focusables[0]?.focus?.();
        }
      };
      window.addEventListener('keydown', this._tabTrapHandler);
    } else if (!shouldTrap && this._tabTrapHandler) {
      window.removeEventListener('keydown', this._tabTrapHandler);
      this._tabTrapHandler = null;
    }
  }

  _unmountActiveStack() {
    for (let i = this.stack.length - 1; i >= 0; i--) {
      this._unmountEntry(this.stack[i]);
    }
  }

  _unmountEntry(entry) {
    if (!entry || !entry.mounted) return;
    if (typeof entry.descriptor?.unmount === 'function') {
      entry.descriptor.unmount();
    }
    entry.mounted = false;
  }

  async _mountEntry(entry) {
    const desc = entry.descriptor;
    if (typeof desc?.mount !== 'function') {
      entry.mounted = true;
      return;
    }

    const root = this.rootElement;
    const prevChildCount = root && root.children ? root.children.length : 0;

    await desc.mount(entry.payload, this, entry);
    entry.mounted = true;

    if (root && root.children && root.children.length > prevChildCount) {
      entry.containerEl = root.children[root.children.length - 1];
      if (entry.isOverlay) {
        for (let i = prevChildCount; i < root.children.length; i++) {
          const el = root.children[i];
          if (el && el.style) {
            el.style.zIndex = String(entry.zIndex);
          }
        }
      }
    }
  }

  _pushCameraRigIfNeeded(entry, desc, payload) {
    if (!desc.cameraRig || !this.cameraDirector) return;

    entry.prevCameraRig = this.cameraDirector.getState?.()?.rigId || null;
    const cameraOptions = payload?.cameraOptions || {};

    if (typeof this.cameraDirector.pushRig === 'function') {
      this.cameraDirector.pushRig(desc.cameraRig, cameraOptions);
      entry.pushedCameraRig = true;
    } else if (typeof this.cameraDirector.transitionTo === 'function') {
      this.cameraDirector.transitionTo(desc.cameraRig, cameraOptions);
      entry.pushedCameraRig = true;
    }
  }

  _restoreCameraRigIfPushed(popped) {
    if (!popped?.pushedCameraRig || !this.cameraDirector) return;

    if (typeof this.cameraDirector.popRig === 'function') {
      this.cameraDirector.popRig();
    } else if (popped.prevCameraRig && typeof this.cameraDirector.transitionTo === 'function') {
      this.cameraDirector.transitionTo(popped.prevCameraRig, {});
    }

    const currentRig = this.cameraDirector.getState?.()?.rigId || null;
    const next = this.getCurrentContext();
    if (
      popped.prevCameraRig &&
      (!next || !next.descriptor?.cameraRig) &&
      currentRig !== popped.prevCameraRig &&
      typeof this.cameraDirector.transitionTo === 'function'
    ) {
      this.cameraDirector.transitionTo(popped.prevCameraRig, {});
    }
  }

  _applyBindings(desc, { contextId = desc.id, previousContextId = null, payload = null } = {}) {
    if (this.inputManager?.setMovementEnabled) {
      this.inputManager.setMovementEnabled(!desc.lockPlayerMovement);
    }

    const timeScale = typeof desc.timeScale === 'number' ? desc.timeScale : 1.0;
    if (this.worldClock?.setTimeScale) {
      this.worldClock.setTimeScale(timeScale);
    }

    if (this.rootElement?.dataset) {
      this.rootElement.dataset.uiContext = desc.id;
      this.rootElement.dataset.inputLocked = String(Boolean(desc.lockPlayerMovement));
      this.rootElement.dataset.freezeWorld = String(Boolean(desc.freezeMainWorldPass));
    }

    this.kernel?.eventBus?.emit?.('ui:context-changed', {
      contextId,
      previousContextId,
      stack: this.getStackIds(),
      cameraRig: desc.cameraRig || null,
      lockPlayerMovement: Boolean(desc.lockPlayerMovement),
      timeScale,
      freezeMainWorldPass: Boolean(desc.freezeMainWorldPass),
      payload,
    });
  }

  _resetBindings(previousContextId = null) {
    if (this.inputManager?.setMovementEnabled) {
      this.inputManager.setMovementEnabled(true);
    }
    if (this.worldClock?.setTimeScale) {
      this.worldClock.setTimeScale(1.0);
    }
    if (this.rootElement?.dataset) {
      this.rootElement.dataset.uiContext = '';
      this.rootElement.dataset.inputLocked = 'false';
      this.rootElement.dataset.freezeWorld = 'false';
    }
    this.kernel?.eventBus?.emit?.('ui:context-changed', {
      contextId: null,
      previousContextId,
      stack: [],
      cameraRig: null,
      lockPlayerMovement: false,
      timeScale: 1.0,
      freezeMainWorldPass: false,
      payload: null,
    });
  }
}
