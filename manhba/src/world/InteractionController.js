import * as THREE from '../../vendor/three/three.module.min.js';
import {
  RayMeshCache,
  isEffectivelyVisible,
  syncEntryWorldBox,
} from './OccluderFade.js';

const DEFAULT_RADIUS = 2.75;
const DEFAULT_EVAL_INTERVAL = 0.05; // 20 Hz
const HYSTERESIS_BONUS = 0.075;
const INTERACT_FREEZE_MS = 240;

function readVec3(input, out, fallbackY = 0) {
  if (!input) return out.set(0, fallbackY, 0);
  if (Array.isArray(input)) {
    return out.set(input[0] || 0, input[1] || 0, input[2] || 0);
  }
  return out.set(input.x || 0, input.y || 0, input.z || 0);
}

function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export class InteractionController {
  constructor({
    domElement = null,
    uiRoot = null,
    onAction = null,
    i18n = null,
    eventBus = null,
    radius = DEFAULT_RADIUS,
    evalInterval = DEFAULT_EVAL_INTERVAL,
  } = {}) {
    this.domElement = domElement || (typeof window !== 'undefined' ? window.document?.body : null);
    this.uiRoot = uiRoot || (typeof document !== 'undefined' ? document.getElementById?.('ui-root') : null);
    this.onAction = typeof onAction === 'function' ? onAction : null;
    this.i18n = i18n;
    this.eventBus = eventBus;
    this.radius = radius;
    this.evalInterval = evalInterval;

    this._interactables = [];
    this._evalTimer = evalInterval;
    this._focused = null;
    this._focusedSlot = {
      object: null,
      interactable: null,
      score: 0,
      distance: 0,
      screenX: 0,
      screenY: 0,
      visibleOnScreen: true,
    };
    this._candidates = [];
    this._candidatePool = [];
    this._manualTargetId = null;
    this._manualOriginX = 0;
    this._manualOriginZ = 0;
    this._freezeUntilMs = 0;
    this._badgeDirty = false;

    // Cached viewport dimensions (updated on window resize -> zero 60Hz getBoundingClientRect reflow!)
    this._vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
    this._vh = typeof window !== 'undefined' ? window.innerHeight || 720 : 720;
    this._onResize = () => {
      if (typeof window !== 'undefined') {
        this._vw = window.innerWidth || 1280;
        this._vh = window.innerHeight || 720;
      }
    };
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('resize', this._onResize);
    }

    // Reusable scratch vectors & raycaster (0 per-frame allocations)
    this._playerPos = new THREE.Vector3();
    this._objPos = new THREE.Vector3();
    this._anchorPos = new THREE.Vector3();
    this._anchorOffset = new THREE.Vector3();
    this._camForward = new THREE.Vector3();
    this._dirFromPlayer = new THREE.Vector3();
    this._projPos = new THREE.Vector3();
    this._losOrigin = new THREE.Vector3();
    this._losDir = new THREE.Vector3();
    this._losRaycaster = new THREE.Raycaster();
    this._losHits = [];
    this._losWallCache = new RayMeshCache({
      recursive: false,
      filterFn: (mesh) => (mesh.name || '').endsWith('_wall'),
    });
    this._losBoxHitVec = new THREE.Vector3();

    this._badge = null;
    this._mainRow = null;
    this._primaryBtn = null;
    this._primaryKeyEl = null;
    this._primaryTextEl = null;
    this._secondaryBtn = null;
    this._secondaryKeyEl = null;
    this._secondaryTextEl = null;
    this._cycleBtn = null;
    this._cycleKeyEl = null;
    this._cycleTextEl = null;

    this._lastRenderSig = '';
    this._lastVisible = false;
    this._badgeSuppressed = false;
    this._unsubLocale = null;

    this._createBadge();
    this.attachI18n(i18n, eventBus);
  }

  attachI18n(i18n, eventBus = null) {
    if (i18n) this.i18n = i18n;
    if (eventBus) this.eventBus = eventBus;
    if (this._unsubLocale) {
      this._unsubLocale();
      this._unsubLocale = null;
    }
    if (this.eventBus && typeof this.eventBus.on === 'function') {
      this._unsubLocale = this.eventBus.on('i18n:locale-changed', () => {
        this._lastRenderSig = '';
        this._badgeDirty = true;
        if (this._focused && !this._badgeSuppressed) {
          this._updateBadge();
        }
      });
    }
    return this;
  }

  setBadgeSuppressed(suppressed) {
    const next = Boolean(suppressed);
    if (this._badgeSuppressed === next) return;
    this._badgeSuppressed = next;
    if (next) {
      this._hideBadge();
    } else if (this._focused) {
      this._lastRenderSig = '';
      this._badgeDirty = true;
      this._updateBadge();
    }
  }

  _lockTargetBriefly() {
    this._freezeUntilMs = nowMs() + INTERACT_FREEZE_MS;
  }

  _createBadge() {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;
    const parent =
      this.uiRoot ||
      (typeof document.getElementById === 'function' ? document.getElementById('ui-root') : null) ||
      (this.domElement && this.domElement.parentElement) ||
      document.body;
    if (!parent || typeof parent.appendChild !== 'function') return;

    const badge = document.createElement('div');
    badge.className = 'v3-interact-prompt';
    badge.dataset.v3Prompt = 'true';
    badge.style.display = 'none';

    const mainRow = document.createElement('div');
    mainRow.className = 'v3-interact-main-row';

    const makeKeyBtn = (cls, keyLabel, actionAttr, onClick) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = cls;
      btn.dataset.action = actionAttr;

      const keyEl = document.createElement('span');
      keyEl.className = 'v3-interact-keycap';
      keyEl.textContent = keyLabel;

      const textEl = document.createElement('span');
      textEl.className = 'v3-interact-label';

      btn.appendChild(keyEl);
      btn.appendChild(textEl);
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        this._lockTargetBriefly();
      });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onClick();
      });
      return { btn, keyEl, textEl };
    };

    const pBuilt = makeKeyBtn('v3-interact-btn is-primary', 'E', 'interact_primary', () => {
      this.triggerPrimary();
    });
    const sBuilt = makeKeyBtn('v3-interact-btn is-secondary', 'F', 'interact_secondary', () => {
      this.triggerSecondary();
    });
    sBuilt.btn.style.display = 'none';

    mainRow.appendChild(pBuilt.btn);
    mainRow.appendChild(sBuilt.btn);

    const cBuilt = makeKeyBtn('v3-interact-btn is-cycle', 'Tab', 'interact_cycle_target', () => {
      this.cycleTarget(1);
    });
    cBuilt.btn.style.display = 'none';

    badge.appendChild(cBuilt.btn);
    badge.appendChild(mainRow);
    parent.appendChild(badge);

    this._badge = badge;
    this._mainRow = mainRow;
    this._primaryBtn = pBuilt.btn;
    this._primaryKeyEl = pBuilt.keyEl;
    this._primaryTextEl = pBuilt.textEl;
    this._secondaryBtn = sBuilt.btn;
    this._secondaryKeyEl = sBuilt.keyEl;
    this._secondaryTextEl = sBuilt.textEl;
    this._cycleBtn = cBuilt.btn;
    this._cycleKeyEl = cBuilt.keyEl;
    this._cycleTextEl = cBuilt.textEl;
  }

  setInteractables(list) {
    this._interactables = Array.isArray(list) ? list.filter(Boolean) : [];
    this._evalTimer = this.evalInterval;
    this._manualTargetId = null;
    this._candidates.length = 0;
    if (this._interactables.length === 0) {
      this._focused = null;
      this._hideBadge();
    }
  }

  _hasLineOfSight(targetPos, dist, losOccluders) {
    if (!Array.isArray(losOccluders) || losOccluders.length === 0 || dist <= 0.75) {
      return true;
    }
    const wallEntries = this._losWallCache.sync(losOccluders);
    if (wallEntries.length === 0) {
      return true;
    }

    this._losOrigin.set(this._playerPos.x, this._playerPos.y + 1.12, this._playerPos.z);
    this._losDir.set(targetPos.x, targetPos.y + 0.92, targetPos.z).sub(this._losOrigin);
    const rayLen = this._losDir.length();
    if (rayLen <= 0.45) return true;
    this._losDir.divideScalar(rayLen);

    this._losRaycaster.set(this._losOrigin, this._losDir);
    this._losRaycaster.near = 0.15;
    this._losRaycaster.far = Math.max(0.2, rayLen - 0.35);
    const ray = this._losRaycaster.ray;
    const farSq = this._losRaycaster.far * this._losRaycaster.far;

    for (let i = 0; i < wallEntries.length; i++) {
      const entry = wallEntries[i];
      if (!isEffectivelyVisible(entry.mesh)) continue;
      if (syncEntryWorldBox(entry)) {
        if (!ray.intersectBox(entry.worldBox, this._losBoxHitVec)) continue;
        if (this._losOrigin.distanceToSquared(this._losBoxHitVec) > farSq) continue;
      }
      this._losHits.length = 0;
      this._losRaycaster.intersectObject(entry.mesh, false, this._losHits);
      if (this._losHits.length > 0) {
        return false;
      }
    }
    return true;
  }

  _evaluate(playerAnchorOrPos, camera, losOccluders = null) {
    if (!playerAnchorOrPos || !camera || this._interactables.length === 0) {
      this._focused = null;
      this._candidates.length = 0;
      this._manualTargetId = null;
      return;
    }

    if (nowMs() < this._freezeUntilMs && this._focused) {
      return;
    }

    const posSrc = playerAnchorOrPos.position || playerAnchorOrPos;
    this._playerPos.set(posSrc.x || 0, posSrc.y || 0, posSrc.z || 0);

    // Release manual [Tab] override once the player walks > 0.45m toward a different station/character
    if (
      this._manualTargetId &&
      Math.hypot(this._playerPos.x - this._manualOriginX, this._playerPos.z - this._manualOriginZ) > 0.45
    ) {
      this._manualTargetId = null;
    }

    const hasPlayerYaw = typeof playerAnchorOrPos?.rotation?.y === 'number';
    const playerYaw = hasPlayerYaw ? playerAnchorOrPos.rotation.y : 0;
    const pfX = hasPlayerYaw ? Math.sin(playerYaw) : 0;
    const pfZ = hasPlayerYaw ? Math.cos(playerYaw) : 0;

    camera.getWorldDirection(this._camForward);
    const cfHorizLen = Math.hypot(this._camForward.x, this._camForward.z);
    const cfX = cfHorizLen > 1e-4 ? this._camForward.x / cfHorizLen : 0;
    const cfZ = cfHorizLen > 1e-4 ? this._camForward.z / cfHorizLen : -1;

    const prevFocusedId = this._focused?.interactable?.id || null;
    const prevCandCount = this._candidates.length;
    const scored = this._candidates;
    scored.length = 0;

    for (let i = 0; i < this._interactables.length; i++) {
      const obj = this._interactables[i];
      if (!obj || obj.visible === false) continue;
      const meta = obj.userData && obj.userData.interactable;
      if (!meta) continue;

      obj.getWorldPosition(this._objPos);
      const maxR = typeof meta.radius === 'number' && meta.radius > 0 ? meta.radius : this.radius;
      const d = this._playerPos.distanceTo(this._objPos);
      if (d > maxR) continue;

      if (!this._hasLineOfSight(this._objPos, d, losOccluders)) {
        continue;
      }

      // Direction FROM player TO interactable so objects behind the player's back score lower than faced targets
      const dx = this._objPos.x - this._playerPos.x;
      const dz = this._objPos.z - this._playerPos.z;
      const horizDist = Math.hypot(dx, dz);
      let camAlign = 1.0;
      let playerAlign = 1.0;
      if (horizDist > 0.08) {
        const nx = dx / horizDist;
        const nz = dz / horizDist;
        camAlign = Math.max(0, nx * cfX + nz * cfZ);
        playerAlign = hasPlayerYaw ? Math.max(0, nx * pfX + nz * pfZ) : camAlign;
      } else {
        this._dirFromPlayer.subVectors(this._objPos, camera.position);
        const cd = this._dirFromPlayer.length();
        if (cd > 1e-4) {
          camAlign = Math.max(0, this._camForward.dot(this._dirFromPlayer.divideScalar(cd)));
        }
        playerAlign = camAlign;
      }

      const align = hasPlayerYaw ? (0.58 * camAlign + 0.42 * playerAlign) : camAlign;
      const rawPrio = typeof meta.priority === 'number' ? meta.priority : 0.5;
      const normPrio = Math.min(1.0, Math.max(0, rawPrio > 1.0 ? rawPrio / 6.0 : rawPrio));
      let counterFacingBonus = 0;
      if (meta.id === 'inn_welcome_counter' && this._playerPos.x > 5.5 && (cfX > 0.35 || (hasPlayerYaw && pfX > 0.35))) {
        counterFacingBonus = 0.22;
      }
      const baseScore = 0.44 * (1 - d / maxR) + 0.44 * align + 0.12 * normPrio + counterFacingBonus;
      const autoScore = baseScore + (meta.id && meta.id === prevFocusedId ? HYSTERESIS_BONUS : 0);

      let slot = this._candidatePool[scored.length];
      if (!slot) {
        slot = { object: null, interactable: null, baseScore: 0, score: 0, distance: 0, align: 0 };
        this._candidatePool.push(slot);
      }
      slot.object = obj;
      slot.interactable = meta;
      slot.baseScore = baseScore;
      slot.score = autoScore;
      slot.distance = d;
      slot.align = align;
      scored.push(slot);
    }

    // Sort candidates by baseScore (without hysteresis) so [Tab] cycling never swaps indices mid-cycle!
    if (scored.length > 1) {
      scored.sort((a, b) => {
        if (b.baseScore !== a.baseScore) return b.baseScore - a.baseScore;
        const ia = a.interactable?.id || '';
        const ib = b.interactable?.id || '';
        return ia < ib ? -1 : (ia > ib ? 1 : 0);
      });
    }

    if (scored.length === 0) {
      this._focused = null;
      this._manualTargetId = null;
      return;
    }

    let chosen = scored[0];
    for (let i = 1; i < scored.length; i++) {
      if (scored[i].score > chosen.score) {
        chosen = scored[i];
      }
    }
    if (this._manualTargetId) {
      let manualMatch = null;
      for (let i = 0; i < scored.length; i++) {
        if (scored[i].interactable?.id === this._manualTargetId) {
          manualMatch = scored[i];
          break;
        }
      }
      if (manualMatch) {
        chosen = manualMatch;
      } else {
        this._manualTargetId = null;
      }
    }

    const fSlot = this._focusedSlot;
    fSlot.object = chosen.object;
    fSlot.interactable = chosen.interactable;
    fSlot.score = chosen.score;
    fSlot.distance = chosen.distance;
    fSlot.visibleOnScreen = true;
    this._focused = fSlot;

    if (chosen.interactable?.id !== prevFocusedId || scored.length !== prevCandCount) {
      this._badgeDirty = true;
    }
  }

  cycleTarget(step = 1) {
    if (!this._candidates || this._candidates.length <= 1) {
      return this._focused;
    }
    const curId = this._focused?.interactable?.id || null;
    const curIdx = this._candidates.findIndex((c) => c.interactable?.id === curId);
    const len = this._candidates.length;
    const nextIdx = curIdx >= 0 ? ((curIdx + step) % len + len) % len : 0;
    const chosen = this._candidates[nextIdx];
    this._manualTargetId = chosen.interactable?.id || null;
    this._manualOriginX = this._playerPos.x;
    this._manualOriginZ = this._playerPos.z;

    const fSlot = this._focusedSlot;
    fSlot.object = chosen.object;
    fSlot.interactable = chosen.interactable;
    fSlot.score = chosen.score;
    fSlot.distance = chosen.distance;
    fSlot.visibleOnScreen = true;
    this._focused = fSlot;

    this._lastRenderSig = '';
    this._badgeDirty = true;
    this._updateBadge();
    return this._focused;
  }

  getCandidateCount() {
    return this._candidates.length;
  }

  getNearbyTargets() {
    return this._candidates;
  }

  _projectFocused(camera) {
    if (!this._focused || !camera) {
      this._hideBadge();
      return;
    }

    const { object, interactable } = this._focused;
    object.getWorldPosition(this._anchorPos);
    if (interactable.anchorOffset) {
      readVec3(interactable.anchorOffset, this._anchorOffset, 0);
      this._anchorPos.add(this._anchorOffset);
    } else {
      this._anchorPos.y += 1.0;
    }

    this._projPos.copy(this._anchorPos).project(camera);
    const inFront = this._projPos.z >= -1 && this._projPos.z <= 1;

    const vw = this._vw || 1280;
    const vh = this._vh || 720;
    const sx = (this._projPos.x * 0.5 + 0.5) * vw;
    const sy = (-this._projPos.y * 0.5 + 0.5) * vh;

    this._focused.screenX = sx;
    this._focused.screenY = sy;
    // Allow interacting with nearby in-range targets even when standing right up close at wide angles
    const closeEnoughAlways = (this._focused.distance ?? 99) <= this.radius;
    this._focused.visibleOnScreen =
      closeEnoughAlways ||
      (inFront && sx >= -80 && sx <= vw + 80 && sy >= -80 && sy <= vh + 80);

    this._updateBadge();
  }

  _hideBadge() {
    if (this._badge && (this._lastVisible || this._badge.style.display !== 'none')) {
      this._badge.style.display = 'none';
      this._lastVisible = false;
      this._lastRenderSig = '';
    }
  }

  _resolveMetaLabel(key, fallback) {
    if (key && this.i18n && typeof this.i18n.t === 'function') {
      return this.i18n.t(key, fallback || key);
    }
    return fallback || key || '';
  }

  _extractTargetShortName(fullLabel) {
    const raw = String(fullLabel || '').trim();
    if (raw.includes('·')) {
      return raw.split('·').pop().trim();
    }
    return raw.length > 22 ? `${raw.slice(0, 21)}…` : raw;
  }

  _updateBadge() {
    if (!this._badge) return;
    if (this._badgeSuppressed || !this._focused || !this._focused.visibleOnScreen) {
      this._hideBadge();
      return;
    }

    if (!this._badgeDirty && this._lastVisible) {
      return;
    }
    this._badgeDirty = false;

    const meta = this._focused.interactable;
    const resolvedPrimary = this._resolveMetaLabel(meta.labelKey, meta.label || meta.id || 'Interact');
    const hasSec = Boolean(meta.secondaryAction);
    const resolvedSec = hasSec
      ? this._resolveMetaLabel(
          meta.secondaryLabelKey,
          meta.secondaryLabel || (typeof meta.secondaryAction === 'string' ? meta.secondaryAction : 'Inspect')
        )
      : '';

    let cycleText = '';
    const count = this._candidates.length;
    if (count > 1) {
      const curIdx = Math.max(0, this._candidates.findIndex((c) => c.interactable?.id === meta.id));
      const nextCand = this._candidates[(curIdx + 1) % count];
      const nextFull = this._resolveMetaLabel(
        nextCand.interactable.labelKey,
        nextCand.interactable.label || nextCand.interactable.id || ''
      );
      const nextShort = this._extractTargetShortName(nextFull);
      const switchVerb = this._resolveMetaLabel('sys.prompt.cycle_next', 'Tiếp');
      cycleText = `${switchVerb}: ${nextShort} (${curIdx + 1}/${count})`;
    }

    const renderSig = `${resolvedPrimary}||${resolvedSec}||${cycleText}`;
    if (renderSig !== this._lastRenderSig) {
      this._lastRenderSig = renderSig;
      this._primaryTextEl.textContent = resolvedPrimary;
      if (typeof this._primaryBtn.setAttribute === 'function') {
        this._primaryBtn.setAttribute('aria-label', `[E] ${resolvedPrimary}`);
      }

      if (hasSec) {
        this._secondaryTextEl.textContent = resolvedSec;
        this._secondaryBtn.style.display = 'inline-flex';
        if (typeof this._secondaryBtn.setAttribute === 'function') {
          this._secondaryBtn.setAttribute('aria-label', `[F] ${resolvedSec}`);
        }
      } else {
        this._secondaryBtn.style.display = 'none';
      }

      if (cycleText && this._cycleBtn) {
        this._cycleTextEl.textContent = cycleText;
        this._cycleBtn.style.display = 'inline-flex';
        if (typeof this._cycleBtn.setAttribute === 'function') {
          this._cycleBtn.setAttribute('aria-label', `[Tab] ${cycleText}`);
        }
      } else if (this._cycleBtn) {
        this._cycleBtn.style.display = 'none';
      }
    }

    if (!this._lastVisible) {
      this._badge.style.display = 'flex';
      this._lastVisible = true;
    }
  }

  update(dt, playerPos, camera, losOccluders = null) {
    const safeDt = Math.max(dt || 0, 0);
    this._evalTimer += safeDt;

    if (this._evalTimer >= this.evalInterval) {
      this._evalTimer = 0;
      this._evaluate(playerPos, camera, losOccluders);
    }

    if (this._focused) {
      this._projectFocused(camera);
    } else {
      this._hideBadge();
    }
  }

  _dispatchAction(action, target, triggerType) {
    if (typeof action === 'function') {
      action(target);
      return true;
    }
    if (typeof action === 'string' && action.trim().length > 0) {
      if (this.onAction) {
        this.onAction(action, target, triggerType);
      }
      const eventTarget = this.domElement || (typeof document !== 'undefined' ? document : null);
      if (eventTarget && typeof eventTarget.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        eventTarget.dispatchEvent(new CustomEvent('v3:interaction', {
          detail: {
            action,
            targetId: target.interactable?.id ?? null,
            triggerType,
          },
        }));
      }
      return true;
    }
    return false;
  }

  triggerPrimary() {
    if (!this._focused) return false;
    return this._dispatchAction(this._focused.interactable.primaryAction, this._focused, 'primary');
  }

  triggerSecondary() {
    if (!this._focused) return false;
    return this._dispatchAction(this._focused.interactable.secondaryAction, this._focused, 'secondary');
  }

  getFocusedTarget() {
    return this._focused;
  }

  dispose() {
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('resize', this._onResize);
    }
    if (this._unsubLocale) {
      this._unsubLocale();
      this._unsubLocale = null;
    }
    this._interactables = [];
    this._candidates.length = 0;
    this._candidatePool.length = 0;
    this._losWallCache.clear();
    this._focused = null;
    this._manualTargetId = null;
    if (this._badge && this._badge.parentElement) {
      this._badge.parentElement.removeChild(this._badge);
    }
    this._badge = null;
    this._mainRow = null;
    this._primaryBtn = null;
    this._secondaryBtn = null;
    this._cycleBtn = null;
  }
}
