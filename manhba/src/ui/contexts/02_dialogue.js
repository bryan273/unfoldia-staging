/**
 * 02_dialogue (CHARACTER_DIALOGUE)
 * Phase 1B Gold Standard Lower-Third Game Conversation Dock ("Muc Co, Anh Ngoc, Den Hon"):
 * - Compact lower safe-zone framing (max-height <= 36.5vh desktop) paired with calm world-camera
 *   speaker framing so NPC faces & expressions remain clearly visible in the upper 64% of the screen
 * - Distinct speaker nameplate + role subtitle + optional reliability tag
 * - 100% neutral hairlined choice rows 1..5 (0 thick identical boxes, 0 red/green spoiler classes)
 * - Dynamic post-choice consequence banner ([data-dialogue-phase="feedback"], [data-post-choice-feedback="true"])
 * - Anti-double-advance guard (180ms lock + single-commit latch) & safe Escape close without accidental commit.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { CAMERA_RIGS } from '../../core/CameraDirector.js';

export const DIALOGUE_CONTEXT_ID = 'CHARACTER_DIALOGUE';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/ui/contexts/02_dialogue',
  contextId: DIALOGUE_CONTEXT_ID,
  phase: 'VS-M2 / P0-1B',
  responsibility: 'Lower-third game dialogue dock with calm world-camera speaker framing, neutral hairlined choices, and post-choice feedback',
});

const CHOICE_GUARD_MS = 180;
const SUBTITLE_CPS = Object.freeze({
  instant: 0,
  fast: 96,
  normal: 48,
  slow: 26,
});

function stripDuplicateAgencyPrefix(rawText) {
  if (typeof rawText !== 'string') return '';
  return rawText.replace(/^\[[^\]]+\]\s*/, '').trim();
}

function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export function createDialogueContext({ kernel, i18n, uiRouter } = {}) {
  let rootEl = null;
  let activePayload = null;
  let activeRouter = null;
  let choiceTriggers = [];
  let unsubLocale = null;
  let keyHandler = null;
  let revealTimerId = null;
  let completeRevealFn = null;
  let _choiceReadyAtMs = 0;
  let _choiceCommitted = false;
  let _pushedSpeakerCam = false;

  const _camRaycaster = new THREE.Raycaster();
  const _camOrigin = new THREE.Vector3();
  const _camDir = new THREE.Vector3();
  const _camHits = [];

  const getSubtitleSpeed = () => (
    kernel?.settingsOverlay?.getSubtitleSpeed?.()
    || kernel?.subtitleSpeed
    || 'instant'
  );

  const stopRevealTimer = () => {
    if (revealTimerId !== null && typeof window !== 'undefined' && typeof window.clearInterval === 'function') {
      window.clearInterval(revealTimerId);
    }
    revealTimerId = null;
    completeRevealFn = null;
  };

  const getI18n = () => i18n || kernel?.i18n || null;
  const t = (key, fb = null) => getI18n()?.t?.(key, fb ?? key) || fb || key;

  const resolveText = (keyField, rawField, fallbackKey = null, fallbackText = '') => {
    if (keyField) return t(keyField, rawField || fallbackText);
    if (rawField) return rawField;
    if (fallbackKey) return t(fallbackKey, fallbackText);
    return fallbackText;
  };

  const resolveSpeakerActorRoot = (payload) => {
    const reg = kernel?.activeRegion;
    if (!reg || !payload) return null;
    const sk = String(payload.speakerKey || '');
    if (sk === 'npc_mengpo' && reg.mengPoActor?.root?.visible) {
      return { root: reg.mengPoActor.root, eyeHeight: 1.48, lookY: 1.18, dist: 1.72 };
    }
    if (sk === 'nar.npc.ninh_thien_hanh.name' && reg.ninhScholarActor?.root?.visible) {
      return { root: reg.ninhScholarActor.root, eyeHeight: 1.50, lookY: 1.20, dist: 1.70 };
    }
    if (sk === 'nar.npc.tabby_cat.name' && reg.storyProps?.catActor?.root?.visible) {
      return { root: reg.storyProps.catActor.root, eyeHeight: 0.78, lookY: 0.24, dist: 1.25 };
    }
    if (sk === 'nar.npc.thoi_hanh.name' || sk === 'nar.npc.lieu_nuong.name') {
      const targetId = sk.includes('thoi_hanh') ? 't3_ThoiHanh' : 't3_LieuNuong';
      const ag = reg.npcDirector?.agents?.find?.((a) => a.id === targetId);
      if (ag?.root?.visible) {
        return { root: ag.root, eyeHeight: 1.48, lookY: 1.18, dist: 1.75 };
      }
    }
    return null;
  };

  const engageSpeakerWorldCamera = (payload) => {
    const camDir = kernel?.cameraDirector;
    const reg = kernel?.activeRegion;
    if (!camDir || typeof camDir.pushRig !== 'function' || !reg?.playerAnchor) return;
    if (camDir.currentRigId && camDir.currentRigId !== CAMERA_RIGS.THIRD_PERSON && camDir.currentRigId !== CAMERA_RIGS.FIRST_PERSON) {
      return;
    }

    const found = resolveSpeakerActorRoot(payload);
    if (!found || !found.root?.position) return;

    const sp = found.root.position;
    const pp = reg.playerAnchor.position;
    const dx = pp.x - sp.x;
    const dz = pp.z - sp.z;
    const planarDist = Math.hypot(dx, dz);
    if (planarDist > 7.0) return;

    // Frame speaker's face cleanly in the upper 62% of the screen (above the <= 36.5vh dialogue dock)
    // Raycast against reg.cameraColliders so camera never clips behind walls/portals.
    const faceYaw = found.root.rotation?.y ?? 0;
    const baseAngle = planarDist > 0.25 ? Math.atan2(dx, dz) : faceYaw;
    const colliders = Array.isArray(reg.cameraColliders) ? reg.cameraColliders : [];
    const candidateAngles = [
      baseAngle + 0.14,
      baseAngle - 0.14,
      faceYaw + 0.14,
      faceYaw - 0.14,
      baseAngle,
    ];

    let chosenAngle = candidateAngles[0];
    let chosenDist = found.dist;
    if (colliders.length > 0) {
      _camOrigin.set(sp.x, sp.y + found.eyeHeight * 0.88, sp.z);
      let bestClearDist = 0;
      let foundUnobstructed = false;
      for (let i = 0; i < candidateAngles.length; i++) {
        const ang = candidateAngles[i];
        const sx = Math.sin(ang);
        const sz = Math.cos(ang);
        _camDir.set(sx, (found.eyeHeight * 0.12) / Math.max(0.5, found.dist), sz).normalize();
        _camRaycaster.set(_camOrigin, _camDir);
        _camRaycaster.near = 0.22;
        _camRaycaster.far = found.dist + 0.35;
        _camHits.length = 0;
        _camRaycaster.intersectObjects(colliders, true, _camHits);

        if (_camHits.length === 0) {
          chosenAngle = ang;
          chosenDist = found.dist;
          foundUnobstructed = true;
          break;
        }
        const nearestHit = _camHits[0].distance;
        if (nearestHit > bestClearDist) {
          bestClearDist = nearestHit;
          chosenAngle = ang;
        }
      }
      if (!foundUnobstructed && bestClearDist > 0) {
        chosenDist = Math.max(1.05, Math.min(found.dist, bestClearDist - 0.32));
      }
    }

    const camX = sp.x + Math.sin(chosenAngle) * chosenDist;
    const camZ = sp.z + Math.cos(chosenAngle) * chosenDist;
    const camY = sp.y + found.eyeHeight;
    const lookAt = [sp.x, sp.y + found.lookY, sp.z];

    if (camDir.currentRigId === CAMERA_RIGS.THIRD_PERSON) {
      camDir.pushRig(CAMERA_RIGS.FIRST_PERSON, {
        stationPos: [camX, camY, camZ],
        lookAt,
        fov: 43,
        duration: 0.34,
      });
      _pushedSpeakerCam = true;
    } else if (_pushedSpeakerCam && typeof camDir.setStationPose === 'function') {
      camDir.setStationPose([camX, camY, camZ], lookAt, 0.22);
    }
  };

  const releaseSpeakerWorldCamera = () => {
    if (!_pushedSpeakerCam) return;
    _pushedSpeakerCam = false;
    const camDir = kernel?.cameraDirector;
    const reg = kernel?.activeRegion;
    const topId = activeRouter?.getCurrentContext?.()?.id;
    // If UIRouter is replacing CHARACTER_DIALOGUE with a follow-up reply, keep smooth framing via next mount
    if (topId === DIALOGUE_CONTEXT_ID) return;
    if (camDir && typeof camDir.popRig === 'function' && camDir.currentRigId === CAMERA_RIGS.FIRST_PERSON) {
      camDir.popRig();
    }
    if (reg?.playerAnchor && camDir?.currentRigId === CAMERA_RIGS.THIRD_PERSON) {
      reg.playerAnchor.visible = true;
    }
  };

  const renderPanel = () => {
    const mountTarget = activeRouter?.rootElement;
    if (!mountTarget) return;

    stopRevealTimer();

    if (rootEl && rootEl.parentNode) {
      rootEl.parentNode.removeChild(rootEl);
      rootEl = null;
    }
    if (typeof mountTarget.querySelectorAll === 'function') {
      for (const stale of mountTarget.querySelectorAll('.v3-dialogue-wrap')) {
        stale.parentNode?.removeChild?.(stale);
      }
    }

    _choiceCommitted = false;
    _choiceReadyAtMs = nowMs() + CHOICE_GUARD_MS;

    const payload = activePayload || {};
    const speaker = resolveText(payload.speakerKey, payload.speaker, 'npc_mengpo', 'Mạnh Bà');
    const role = resolveText(payload.roleKey, payload.role, 'nar.npc.mengpo.role', '');
    const rawLines = Array.isArray(payload.lines) && payload.lines.length > 0 ? payload.lines.join(' ') : '';
    const text = resolveText(payload.textKey, payload.text || rawLines, 'nar.voice.mengpo.tea_welcome', '');
    const postFeedback = resolveText(payload.postChoiceFeedbackKey, payload.postChoiceFeedback, null, '');

    const defaultChoices = [
      { id: 'ask_more', agencyType: 'ASK_REASON', labelKey: 'sys.agency.ASK_REASON' },
      { id: 'counter_offer', agencyType: 'COUNTER_OFFER', labelKey: 'sys.agency.COUNTER_OFFER' },
      { id: 'accept', agencyType: 'ACCEPT', labelKey: 'sys.agency.ACCEPT' },
      { id: 'refuse', agencyType: 'REFUSE', labelKey: 'sys.agency.REFUSE', closes: true },
    ];
    const choices = Array.isArray(payload.choices) && payload.choices.length > 0
      ? payload.choices.slice(0, 5)
      : defaultChoices;

    const wrap = document.createElement('section');
    wrap.className = 'v3-dialogue-wrap v3-interactive';
    wrap.dataset.contextId = DIALOGUE_CONTEXT_ID;
    wrap.dataset.dialoguePhase = postFeedback ? 'feedback' : 'choices';
    if (typeof wrap.setAttribute === 'function') {
      wrap.setAttribute('role', 'dialog');
      wrap.setAttribute('aria-modal', 'true');
    }

    const header = document.createElement('div');
    header.className = 'v3-dialogue-header';

    const leftGroup = document.createElement('div');
    leftGroup.className = 'v3-dialogue-title-row';

    const plate = document.createElement('span');
    plate.className = 'v3-dialogue-speaker-plate';
    plate.dataset.dialogueSpeaker = 'true';
    plate.textContent = speaker;
    leftGroup.appendChild(plate);

    if (role && role !== speaker) {
      const roleSub = document.createElement('span');
      roleSub.className = 'v3-dialogue-role-sub';
      roleSub.textContent = `· ${role}`;
      leftGroup.appendChild(roleSub);
    }

    const relText = resolveText(payload.reliabilityBadgeKey, payload.reliabilityBadge, null, '');
    if (relText) {
      const relBadge = document.createElement('span');
      relBadge.className = 'v3-dialogue-reliability-tag';
      relBadge.textContent = relText;
      leftGroup.appendChild(relBadge);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'v3-close-seal';
    closeBtn.dataset.action = 'close_dialogue';
    const closeLabel = `[Esc] ${t('sys.ui.close', 'Đóng')}`;
    closeBtn.textContent = closeLabel;
    if (typeof closeBtn.setAttribute === 'function') {
      closeBtn.setAttribute('aria-label', closeLabel);
    }
    closeBtn.addEventListener('click', () => {
      activeRouter?.pop?.();
    });

    header.appendChild(leftGroup);
    header.appendChild(closeBtn);
    wrap.appendChild(header);

    // Specific post-choice narrative & economy feedback banner (only rendered AFTER player committed a choice)
    if (postFeedback) {
      const fbEl = document.createElement('div');
      fbEl.className = 'v3-dialogue-post-feedback';
      fbEl.dataset.postChoiceFeedback = 'true';
      fbEl.textContent = postFeedback;
      wrap.appendChild(fbEl);
    }

    const reflectText = resolveText(payload.decisionReflectionKey, payload.decisionReflection, null, '');
    if (reflectText) {
      const reflectBox = document.createElement('div');
      reflectBox.className = 'v3-dialogue-decision-reflection';
      reflectBox.dataset.decisionReflection = 'true';
      reflectBox.textContent = reflectText;
      wrap.appendChild(reflectBox);
    }

    const bodyScroll = document.createElement('div');
    bodyScroll.className = 'v3-dialogue-body-scroll';

    const lines = document.createElement('p');
    lines.className = 'v3-dialogue-lines';
    lines.dataset.dialogueBody = 'true';
    const speed = getSubtitleSpeed();
    const cps = SUBTITLE_CPS[speed] || 0;
    if (cps > 0 && text.length > 0 && typeof window !== 'undefined' && typeof window.setInterval === 'function') {
      let revealedChars = 0;
      const charsPerTick = Math.max(1, Math.round((cps * 30) / 1000));
      lines.textContent = '';
      completeRevealFn = () => {
        stopRevealTimer();
        lines.textContent = text;
      };
      revealTimerId = window.setInterval(() => {
        revealedChars = Math.min(text.length, revealedChars + charsPerTick);
        lines.textContent = text.slice(0, revealedChars);
        if (revealedChars >= text.length) {
          stopRevealTimer();
        }
      }, 30);
      bodyScroll.addEventListener('click', () => completeRevealFn?.());
    } else {
      lines.textContent = text;
    }
    bodyScroll.appendChild(lines);

    const ambText = resolveText(payload.ambientBubbleKey, payload.ambientBubble, null, '');
    if (ambText) {
      const amb = document.createElement('div');
      amb.className = 'v3-dialogue-ambient-note';
      amb.textContent = ambText;
      bodyScroll.appendChild(amb);
    }
    wrap.appendChild(bodyScroll);

    const choiceRow = document.createElement('div');
    choiceRow.className = 'v3-dialogue-choices';
    choiceRow.dataset.choiceCount = String(choices.length);
    choiceTriggers = [];

    choices.forEach((ch, idx) => {
      const agencyType = ch.agencyType || null;
      const num = idx + 1;
      const choiceId = ch.id || `choice_${num}`;

      const btn = document.createElement('button');
      btn.type = 'button';
      // Strictly neutral class across all agency types before selection (0 red/green spoiler classes!)
      btn.className = 'v3-dialogue-choice-btn v3-agency-choice-btn';
      btn.dataset.choiceId = choiceId;
      btn.dataset.choiceNumber = String(num);
      if (agencyType) {
        btn.dataset.agencyType = agencyType;
      }

      const numSeal = document.createElement('span');
      numSeal.className = 'v3-choice-num-seal';
      numSeal.textContent = String(num);

      const labelSpan = document.createElement('span');
      labelSpan.className = 'v3-choice-label-text';
      const resolvedLabel = ch.labelKey ? t(ch.labelKey, ch.label || choiceId) : (ch.label || choiceId);
      const cleanLabel = stripDuplicateAgencyPrefix(resolvedLabel);
      labelSpan.textContent = cleanLabel;
      if (typeof btn.setAttribute === 'function') {
        btn.setAttribute('aria-label', `${num}. ${cleanLabel}`);
      }

      btn.appendChild(numSeal);
      btn.appendChild(labelSpan);

      const triggerChoice = ({ bypassTimeGuard = false } = {}) => {
        if (kernel?.settingsOverlay?.isOpen) return false;
        if (completeRevealFn) {
          completeRevealFn();
          return false;
        }
        if (_choiceCommitted) return false;
        if (!bypassTimeGuard && nowMs() < _choiceReadyAtMs) return false;
        _choiceCommitted = true;

        kernel?.audio?.playSealClick?.();
        kernel?.eventBus?.emit?.('ui:dialogue-choice', {
          speaker,
          choiceId,
          choiceNumber: num,
          agencyType,
          payload,
        });
        if (typeof ch.onSelect === 'function') {
          ch.onSelect(ch, activeRouter);
        } else if (typeof payload.onChoice === 'function') {
          payload.onChoice(idx, ch, activeRouter);
        } else if (ch.closes) {
          activeRouter?.pop?.();
        }
        return true;
      };

      btn.addEventListener('click', () => triggerChoice());
      choiceTriggers.push(triggerChoice);
      choiceRow.appendChild(btn);
    });

    wrap.appendChild(choiceRow);
    mountTarget.appendChild(wrap);
    rootEl = wrap;
  };

  return {
    id: DIALOGUE_CONTEXT_ID,
    cameraRig: null,
    lockPlayerMovement: true,
    timeScale: 0.25,
    freezeMainWorldPass: false,
    mount(payload = null, router = uiRouter) {
      activePayload = payload;
      activeRouter = router || uiRouter;

      // If previous mount left FirstPerson dialogue camera active during router.replace, carry ownership forward
      if (kernel?.cameraDirector?.currentRigId === CAMERA_RIGS.FIRST_PERSON && kernel?.cameraDirector?.rigStack?.length > 0) {
        _pushedSpeakerCam = true;
      }
      engageSpeakerWorldCamera(payload);
      renderPanel();

      if (unsubLocale) unsubLocale();
      unsubLocale = kernel?.eventBus?.on?.('i18n:locale-changed', () => {
        if (rootEl) {
          renderPanel();
          _choiceReadyAtMs = 0;
        }
      }) || null;

      if (keyHandler && typeof window !== 'undefined') {
        window.removeEventListener('keydown', keyHandler);
      }
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        keyHandler = (e) => {
          if (e.repeat || kernel?.settingsOverlay?.isOpen) return;
          const topId = activeRouter?.getCurrentContext?.()?.id;
          if (topId !== DIALOGUE_CONTEXT_ID) return;
          let digit = 0;
          if (e.code && e.code.startsWith('Digit')) {
            digit = Number(e.code.slice(5));
          } else if (e.code && e.code.startsWith('Numpad')) {
            digit = Number(e.code.slice(6));
          }
          if (digit >= 1 && digit <= choiceTriggers.length) {
            e.preventDefault();
            e.stopPropagation();
            choiceTriggers[digit - 1]();
          }
        };
        window.addEventListener('keydown', keyHandler);
      }
    },
    unmount() {
      stopRevealTimer();
      if (unsubLocale) {
        unsubLocale();
        unsubLocale = null;
      }
      if (keyHandler && typeof window !== 'undefined') {
        window.removeEventListener('keydown', keyHandler);
      }
      keyHandler = null;
      choiceTriggers = [];
      activePayload = null;
      if (rootEl && rootEl.parentNode) {
        rootEl.parentNode.removeChild(rootEl);
      }
      rootEl = null;
      releaseSpeakerWorldCamera();
    },
  };
}
