/**
 * 03_cinematic (CINEMATIC_DIALOGUE)
 * Letterboxed Memory Level 3 & story resolution sequences:
 * - Safe-margin 7% top/bottom letterbox framing
 * - Oriental Dark Fantasy 16:9 artwork stage with Ken Burns motion & spirit motes
 * - Legible serif subtitles + celadon italic monologue with subtle ink backdrop contrast
 * - Live kernel.subtitleSpeed ('instant' | 'fast' | 'normal' | 'slow') progressive cadence
 * - Clean Hold/Pause (worldClock.setTimeScale) & [Space] / click Skip policy
 *   strictly honoring payload?.skippable !== false + !kernel?.settingsOverlay?.isOpen
 * - Full listener, timer, camera, and timeScale cleanup on unmount()
 */

export const CINEMATIC_CONTEXT_ID = 'CINEMATIC_DIALOGUE';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/ui/contexts/03_cinematic',
  contextId: CINEMATIC_CONTEXT_ID,
  phase: 'VS-M2 / VS-M6 / P2-2A',
  responsibility: 'Letterboxed Memory Level 3 & ending sequences with subtitleSpeed, pause/hold, skippable Space policy, and full cleanup',
});

const SUBTITLE_CPS = Object.freeze({
  instant: 0,
  fast: 96,
  normal: 48,
  slow: 26,
});

export function createCinematicContext({ kernel, i18n, uiRouter } = {}) {
  let wrapEl = null;
  let unsubs = [];
  let keyHandler = null;
  let revealTimerId = null;
  let activeRouter = null;

  const getI18n = () => i18n || kernel?.i18n || null;
  const t = (key, fb = null) => getI18n()?.t?.(key, fb ?? key) || fb || key;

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
  };

  return {
    id: CINEMATIC_CONTEXT_ID,
    cameraRig: 'CinematicTimelineRig',
    lockPlayerMovement: true,
    timeScale: 1.0,
    freezeMainWorldPass: false,
    mount(payload = null, router = uiRouter) {
      const mountTarget = router?.rootElement;
      if (!mountTarget) return;

      stopRevealTimer();
      for (const u of unsubs) u?.();
      unsubs = [];
      if (keyHandler && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('keydown', keyHandler);
      }
      keyHandler = null;
      activeRouter = router || uiRouter;

      let paused = false;
      let skipped = false;
      const isSkippable = payload?.skippable !== false;
      let fullSpeechText = '';
      let revealedChars = 0;

      const wrap = document.createElement('section');
      wrap.className = 'v3-cinematic-wrap';
      wrap.dataset.contextId = CINEMATIC_CONTEXT_ID;
      wrap.dataset.skippable = String(isSkippable);
      if (typeof wrap.setAttribute === 'function') {
        wrap.setAttribute('role', 'dialog');
        wrap.setAttribute('aria-modal', 'true');
      }
      if (payload?.endingId) {
        wrap.dataset.endingId = payload.endingId;
      }

      const artUrl = payload?.artUrl || (
        String(payload?.endingId || '').startsWith('ENDING_C0_')
          ? './assets/textures/art/mem_c0_l3_wangchuan_parting.webp'
          : null
      );
      if (artUrl) {
        wrap.classList?.add?.('has-art-stage');
        const artStage = document.createElement('div');
        artStage.className = 'v3-cinematic-art-stage';
        artStage.dataset.cinematicArt = 'true';

        const artImg = document.createElement('div');
        artImg.className = 'v3-cinematic-art-layer';
        artImg.style.backgroundImage = `url("${artUrl}")`;
        artStage.appendChild(artImg);

        const artMotes = document.createElement('div');
        artMotes.className = 'v3-cinematic-art-motes';
        artStage.appendChild(artMotes);

        wrap.appendChild(artStage);
      }

      const topBar = document.createElement('div');
      topBar.className = 'v3-letterbox-bar v3-letterbox-top';
      let titleTag = null;
      if (payload?.titleKey || payload?.title) {
        titleTag = document.createElement('div');
        titleTag.className = 'v3-cinematic-title-seal';
        topBar.appendChild(titleTag);
      }

      const bottomBar = document.createElement('div');
      bottomBar.className = 'v3-letterbox-bar v3-letterbox-bottom v3-interactive';

      const subs = document.createElement('div');
      subs.className = 'v3-cinematic-subtitles';

      const speech = document.createElement('p');
      speech.className = 'v3-cinematic-speech';
      speech.dataset.cinematicSpeech = 'true';

      const mono = document.createElement('p');
      mono.className = 'v3-cinematic-monologue';
      mono.dataset.cinematicMonologue = 'true';

      subs.appendChild(speech);
      subs.appendChild(mono);

      const startSubtitleReveal = () => {
        stopRevealTimer();
        const speed = getSubtitleSpeed();
        wrap.dataset.subtitleSpeed = speed;
        const cps = SUBTITLE_CPS[speed] || 0;
        if (cps > 0 && fullSpeechText.length > 0 && typeof window !== 'undefined' && typeof window.setInterval === 'function') {
          revealedChars = 0;
          const charsPerTick = Math.max(1, Math.round((cps * 30) / 1000));
          speech.textContent = '';
          revealTimerId = window.setInterval(() => {
            if (paused) return;
            revealedChars = Math.min(fullSpeechText.length, revealedChars + charsPerTick);
            speech.textContent = fullSpeechText.slice(0, revealedChars);
            if (revealedChars >= fullSpeechText.length) {
              stopRevealTimer();
            }
          }, 30);
        } else {
          revealedChars = fullSpeechText.length;
          speech.textContent = fullSpeechText;
        }
      };

      subs.addEventListener('click', () => {
        if (revealTimerId !== null) {
          stopRevealTimer();
          revealedChars = fullSpeechText.length;
          speech.textContent = fullSpeechText;
        }
      });

      const holdBtn = document.createElement('button');
      holdBtn.type = 'button';
      holdBtn.className = 'v3-plaque-btn';
      holdBtn.dataset.action = 'toggle_cinematic_hold';
      holdBtn.addEventListener('click', () => {
        paused = !paused;
        holdBtn.textContent = paused
          ? t('sys.ui.resume_scene', 'Tiếp tục cảnh')
          : t('sys.ui.hold_pause', 'Tạm dừng đọc thoại');
        activeRouter?.worldClock?.setTimeScale?.(paused ? 0.0 : 1.0);
        kernel?.eventBus?.emit?.('ui:cinematic-hold', { paused });
      });
      bottomBar.appendChild(holdBtn);

      const performSkip = () => {
        if (!isSkippable || skipped) return false;
        skipped = true;
        stopRevealTimer();
        kernel?.cameraDirector?.skip?.();
        kernel?.eventBus?.emit?.('ui:cinematic-skip', { payload });
        activeRouter?.pop?.();
        return true;
      };

      const skipBtn = document.createElement('button');
      skipBtn.type = 'button';
      skipBtn.className = isSkippable ? 'v3-close-seal' : 'v3-close-seal is-disabled';
      skipBtn.dataset.action = 'skip_cinematic';
      skipBtn.disabled = !isSkippable;
      if (typeof skipBtn.setAttribute === 'function') {
        skipBtn.setAttribute('aria-disabled', String(!isSkippable));
      }
      skipBtn.addEventListener('click', () => {
        performSkip();
      });
      bottomBar.appendChild(skipBtn);

      const syncLocalizedText = () => {
        if (titleTag) {
          titleTag.textContent = payload?.titleKey ? t(payload.titleKey, payload.title) : payload?.title;
        }
        holdBtn.textContent = paused
          ? t('sys.ui.resume_scene', 'Tiếp tục cảnh')
          : t('sys.ui.hold_pause', 'Tạm dừng đọc thoại');
        skipBtn.textContent = isSkippable
          ? t('sys.ui.skip_scene', '[Space] Bỏ qua cảnh')
          : t('sys.cinematic.unskippable', 'Đoạn hồi ức quan trọng');

        fullSpeechText = payload?.speechKey
          ? t(payload.speechKey, payload.speech)
          : (payload?.speech || t('nar.story.c0.ending1.subtitle', ''));
        mono.textContent = payload?.monologueKey
          ? t(payload.monologueKey, payload.innerMonologue)
          : (payload?.innerMonologue || t('nar.mono.c0.after_farewell', ''));

        startSubtitleReveal();
      };
      syncLocalizedText();

      if (kernel?.eventBus?.on) {
        unsubs.push(
          kernel.eventBus.on('i18n:locale-changed', syncLocalizedText),
          kernel.eventBus.on('ui:subtitle-speed-changed', () => {
            if (wrapEl) startSubtitleReveal();
          })
        );
      }

      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        keyHandler = (e) => {
          if (e.repeat || kernel?.settingsOverlay?.isOpen) return;
          if (e.code !== 'Space' && e.key !== ' ') return;
          const topId = activeRouter?.getCurrentContext?.()?.id;
          if (topId && topId !== CINEMATIC_CONTEXT_ID) return;
          e.preventDefault?.();
          e.stopPropagation?.();
          performSkip();
        };
        window.addEventListener('keydown', keyHandler);
      }

      wrap.appendChild(topBar);
      wrap.appendChild(subs);
      wrap.appendChild(bottomBar);
      mountTarget.appendChild(wrap);
      wrapEl = wrap;
    },
    unmount() {
      stopRevealTimer();
      for (const u of unsubs) u?.();
      unsubs = [];
      if (keyHandler && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('keydown', keyHandler);
      }
      keyHandler = null;
      if (activeRouter?.worldClock?.setTimeScale) {
        activeRouter.worldClock.setTimeScale(1.0);
      }
      activeRouter = null;
      if (wrapEl && wrapEl.parentNode) {
        wrapEl.parentNode.removeChild(wrapEl);
      }
      wrapEl = null;
    },
  };
}
