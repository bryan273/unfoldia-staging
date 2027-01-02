const SPEED_SLOW = 1.65;
const SPEED_NORMAL = 3.30;
const SPEED_SPRINT = 5.40;
const JOYSTICK_RADIUS = 48;

export class InputManager {
  constructor({ domElement = null, cameraDirector = null, onAction = null } = {}) {
    this.domElement = domElement || (typeof window !== 'undefined' ? window.document?.body : null);
    this.cameraDirector = cameraDirector;
    this.onAction = typeof onAction === 'function' ? onAction : null;

    this.movementEnabled = true;
    this.inputMode = 'desktop'; // 'desktop' | 'touch'
    this.joystickVisible = false;

    this._keys = new Set();
    this._joyX = 0;
    this._joyZ = 0;
    this._joyMag = 0;

    this._lookPointerId = null;
    this._lastLookX = 0;
    this._lastLookY = 0;
    this._pointerDragging = false;

    this._joystickPointerId = null;
    this._joyOriginX = 0;
    this._joyOriginY = 0;

    this._touchRoot = null;
    this._joyBase = null;
    this._joyThumb = null;

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onBlur = this._handleBlur.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._onTouchStart = this._handleTouchStart.bind(this);
    this._onWheel = this._handleWheel.bind(this);
    this._onContextMenu = (e) => { e.preventDefault(); };

    this._bindEvents();
    this._createTouchOverlay();
  }

  _bindEvents() {
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('blur', this._onBlur);
      window.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerup', this._onPointerUp);
      window.addEventListener('pointercancel', this._onPointerUp);
    }
    if (this.domElement) {
      this.domElement.addEventListener('pointerdown', this._onPointerDown);
      this.domElement.addEventListener('touchstart', this._onTouchStart, { passive: true });
      this.domElement.addEventListener('wheel', this._onWheel, { passive: false });
      this.domElement.addEventListener('contextmenu', this._onContextMenu);
    }
  }

  _createTouchOverlay() {
    if (typeof document === 'undefined') return;
    const parent = (this.domElement && this.domElement.parentElement) || document.body;
    if (!parent) return;

    const root = document.createElement('div');
    root.className = 'v3-touch-controls';
    root.dataset.v3TouchUi = 'true';
    root.style.cssText = [
      'position:fixed',
      'inset:0',
      'pointer-events:none',
      'z-index:25',
      'display:none',
      'user-select:none',
      '-webkit-user-select:none',
    ].join(';');

    const joyBase = document.createElement('div');
    joyBase.dataset.v3Joystick = 'true';
    joyBase.style.cssText = [
      'position:absolute',
      'left:28px',
      'bottom:28px',
      'width:112px',
      'height:112px',
      'border-radius:50%',
      'background:rgba(18,17,22,0.52)',
      'border:2px solid rgba(217,164,91,0.55)',
      'box-shadow:0 6px 20px rgba(0,0,0,0.45)',
      'pointer-events:auto',
      'touch-action:none',
      'display:flex',
      'align-items:center',
      'justify-content:center',
    ].join(';');

    const joyThumb = document.createElement('div');
    joyThumb.style.cssText = [
      'width:44px',
      'height:44px',
      'border-radius:50%',
      'background:rgba(217,164,91,0.85)',
      'border:1px solid rgba(255,244,224,0.8)',
      'transform:translate(0px, 0px)',
      'pointer-events:none',
    ].join(';');
    joyBase.appendChild(joyThumb);

    const actionWrap = document.createElement('div');
    actionWrap.style.cssText = [
      'position:absolute',
      'right:24px',
      'bottom:32px',
      'display:flex',
      'gap:12px',
      'pointer-events:auto',
    ].join(';');

    const makeBtn = (label, actionName) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.style.cssText = [
        'width:52px',
        'height:52px',
        'border-radius:50%',
        'border:1px solid rgba(217,164,91,0.75)',
        'background:rgba(28,26,36,0.78)',
        'color:#eee7d8',
        'font-size:14px',
        'font-weight:600',
        'cursor:pointer',
      ].join(';');
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this._emitAction(actionName, { source: 'touch' });
      });
      return btn;
    };

    actionWrap.appendChild(makeBtn('E', 'primary'));
    actionWrap.appendChild(makeBtn('F', 'secondary'));

    root.appendChild(joyBase);
    root.appendChild(actionWrap);
    parent.appendChild(root);

    this._touchRoot = root;
    this._joyBase = joyBase;
    this._joyThumb = joyThumb;
  }

  _setInputMode(mode) {
    if (this.inputMode === mode) return;
    this.inputMode = mode;
    this.joystickVisible = mode === 'touch';
    if (this._touchRoot) {
      this._touchRoot.style.display = this.joystickVisible ? 'block' : 'none';
    }
    if (!this.joystickVisible) {
      this._resetJoystick();
    }
  }

  _resetJoystick() {
    this._joystickPointerId = null;
    this._joyX = 0;
    this._joyZ = 0;
    this._joyMag = 0;
    if (this._joyThumb) {
      this._joyThumb.style.transform = 'translate(0px, 0px)';
    }
  }

  _emitAction(actionName, payload = {}) {
    if (this.onAction) {
      this.onAction(actionName, payload);
    }
  }

  _isTextInputFocused() {
    if (typeof document === 'undefined') return false;
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  _handleKeyDown(e) {
    if (this._isTextInputFocused()) return;
    this._setInputMode('desktop');
    this._keys.add(e.code);

    if (e.repeat) return;

    switch (e.code) {
      case 'KeyE':
        this._emitAction('primary', { source: 'keyboard', key: e.code });
        break;
      case 'KeyF':
        this._emitAction('secondary', { source: 'keyboard', key: e.code });
        break;
      case 'KeyR':
        this._emitAction('rotate', { source: 'keyboard', key: e.code, shift: Boolean(e.shiftKey) });
        break;
      case 'KeyM':
        this._emitAction('map', { source: 'keyboard', key: e.code });
        break;
      case 'KeyC':
        this._emitAction('case', { source: 'keyboard', key: e.code });
        break;
      case 'Escape':
        this._emitAction('escape', { source: 'keyboard', key: e.code });
        break;
      case 'Digit1':
      case 'Digit2':
      case 'Digit3':
      case 'Digit4':
      case 'Digit5':
      case 'Digit6': {
        if (!this.movementEnabled) {
          break;
        }
        const keyNum = Number(e.code.slice(-1));
        this._emitAction('rig_cycle', { key: String(keyNum), rigIndex: keyNum - 1 });
        break;
      }
      default:
        break;
    }
  }

  _handleKeyUp(e) {
    this._keys.delete(e.code);
  }

  _handleBlur() {
    this._keys.clear();
    this._lookPointerId = null;
    this._pointerDragging = false;
    this._resetJoystick();
  }

  _handleTouchStart() {
    this._setInputMode('touch');
  }

  _handlePointerDown(e) {
    if (e.pointerType === 'touch') {
      this._setInputMode('touch');
      const rect = this.domElement?.getBoundingClientRect?.() || { left: 0, width: 1280, top: 0, height: 720 };
      const splitX = rect.left + rect.width * 0.40;
      const inJoystickZone = (this._joyBase && (e.target === this._joyBase || this._joyBase.contains(e.target))) || e.clientX < splitX;
      if (inJoystickZone && this._joystickPointerId === null) {
        this._joystickPointerId = e.pointerId;
        if (this._joyBase) {
          const jRect = this._joyBase.getBoundingClientRect();
          this._joyOriginX = jRect.left + jRect.width * 0.5;
          this._joyOriginY = jRect.top + jRect.height * 0.5;
        } else {
          this._joyOriginX = e.clientX;
          this._joyOriginY = e.clientY;
        }
        this._updateJoystickFromPoint(e.clientX, e.clientY);
      } else if (this._lookPointerId === null) {
        this._lookPointerId = e.pointerId;
        this._lastLookX = e.clientX;
        this._lastLookY = e.clientY;
        this._pointerDragging = true;
      }
      return;
    }

    this._setInputMode('desktop');
    if (e.button === 0 || e.button === 1 || e.button === 2) {
      this._lookPointerId = e.pointerId;
      this._lastLookX = e.clientX;
      this._lastLookY = e.clientY;
      this._pointerDragging = true;
    }
  }

  _updateJoystickFromPoint(clientX, clientY) {
    const dx = clientX - this._joyOriginX;
    const dy = clientY - this._joyOriginY;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(JOYSTICK_RADIUS, dist);
    const angle = Math.atan2(dy, dx);
    const thumbX = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const thumbY = dist > 0 ? Math.sin(angle) * clampedDist : 0;

    this._joyX = thumbX / JOYSTICK_RADIUS;
    this._joyZ = -thumbY / JOYSTICK_RADIUS;
    this._joyMag = clampedDist / JOYSTICK_RADIUS;

    if (this._joyThumb) {
      this._joyThumb.style.transform = `translate(${thumbX.toFixed(1)}px, ${thumbY.toFixed(1)}px)`;
    }
  }

  _handlePointerMove(e) {
    if (e.pointerId === this._joystickPointerId) {
      this._updateJoystickFromPoint(e.clientX, e.clientY);
      return;
    }

    if (this._pointerDragging && e.pointerId === this._lookPointerId) {
      const dx = e.clientX - this._lastLookX;
      const dy = e.clientY - this._lastLookY;
      this._lastLookX = e.clientX;
      this._lastLookY = e.clientY;
      if (this.cameraDirector && (dx !== 0 || dy !== 0)) {
        this.cameraDirector.applyLookDelta(dx, dy, 0);
      }
    }
  }

  _handlePointerUp(e) {
    if (e.pointerId === this._joystickPointerId) {
      this._resetJoystick();
    }
    if (e.pointerId === this._lookPointerId) {
      this._lookPointerId = null;
      this._pointerDragging = false;
    }
  }

  _handleWheel(e) {
    if (!this.cameraDirector) return;
    if (e.cancelable) {
      e.preventDefault();
    }
    this.cameraDirector.applyLookDelta(0, 0, e.deltaY);
  }

  setMovementEnabled(enabled) {
    const next = Boolean(enabled);
    this.movementEnabled = next;
    if (!next) {
      this._keys.clear();
      this._resetJoystick();
    }
  }

  getMovementVector(isCarrying = false) {
    if (!this.movementEnabled) {
      return { dirX: 0, dirZ: 0, speed: 0, isMoving: false };
    }

    let ix = 0;
    let iz = 0;
    let usingTouch = false;

    const kRight = this._keys.has('KeyD') || this._keys.has('ArrowRight');
    const kLeft = this._keys.has('KeyA') || this._keys.has('ArrowLeft');
    const kForward = this._keys.has('KeyW') || this._keys.has('ArrowUp');
    const kBack = this._keys.has('KeyS') || this._keys.has('ArrowDown');

    if (kRight) ix += 1;
    if (kLeft) ix -= 1;
    if (kForward) iz += 1;
    if (kBack) iz -= 1;

    if (ix === 0 && iz === 0 && this._joyMag > 0.15) {
      ix = this._joyX;
      iz = this._joyZ;
      usingTouch = true;
    }

    const inputLen = Math.hypot(ix, iz);
    if (inputLen <= 0.001) {
      return { dirX: 0, dirZ: 0, speed: 0, isMoving: false };
    }

    if (inputLen > 1) {
      ix /= inputLen;
      iz /= inputLen;
    }

    const yaw = this.cameraDirector ? this.cameraDirector.yaw : 0;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);

    let dirX = ix * rx + iz * fx;
    let dirZ = ix * rz + iz * fz;
    const outLen = Math.hypot(dirX, dirZ);
    if (outLen > 1) {
      dirX /= outLen;
      dirZ /= outLen;
    }

    let speed = SPEED_NORMAL;
    if (usingTouch) {
      if (this._joyMag <= 0.45) {
        speed = SPEED_SLOW;
      } else if (this._joyMag > 0.88 && !isCarrying) {
        speed = SPEED_SPRINT;
      } else {
        speed = SPEED_NORMAL;
      }
    } else {
      const altDown = this._keys.has('AltLeft') || this._keys.has('AltRight');
      const shiftDown = this._keys.has('ShiftLeft') || this._keys.has('ShiftRight');
      if (altDown) {
        speed = SPEED_SLOW;
      } else if (shiftDown && !isCarrying) {
        speed = SPEED_SPRINT;
      } else {
        speed = SPEED_NORMAL;
      }
    }

    return { dirX, dirZ, speed, isMoving: true };
  }

  update(_dt) {
    // Maintained for fixed-step engine loop parity
  }

  getState() {
    return {
      movementEnabled: this.movementEnabled,
      inputMode: this.inputMode,
      joystickVisible: this.joystickVisible,
      keysDown: Array.from(this._keys),
      pointerDragging: this._pointerDragging,
      movement: this.getMovementVector(false),
    };
  }

  dispose() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('blur', this._onBlur);
      window.removeEventListener('pointermove', this._onPointerMove);
      window.removeEventListener('pointerup', this._onPointerUp);
      window.removeEventListener('pointercancel', this._onPointerUp);
    }
    if (this.domElement) {
      this.domElement.removeEventListener('pointerdown', this._onPointerDown);
      this.domElement.removeEventListener('touchstart', this._onTouchStart);
      this.domElement.removeEventListener('wheel', this._onWheel);
      this.domElement.removeEventListener('contextmenu', this._onContextMenu);
    }
    if (this._touchRoot && this._touchRoot.parentElement) {
      this._touchRoot.parentElement.removeChild(this._touchRoot);
    }
    this._touchRoot = null;
    this._joyBase = null;
    this._joyThumb = null;
    this._keys.clear();
  }
}
