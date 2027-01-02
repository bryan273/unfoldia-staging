/**
 * main.js
 * Single-SPA bootstrap wiring WorldKernel, WorldClock, CameraDirector, InputManager,
 * InteractionController, I18nManager, AudioEngine, UIRouter (11 contexts), and SettingsOverlay.
 */

import { WorldKernel } from './core/WorldKernel.js';
import { CameraDirector, CAMERA_RIGS } from './core/CameraDirector.js';
import { InputManager } from './core/InputManager.js';
import { AudioEngine } from './core/AudioEngine.js';
import { I18nManager } from './core/I18nManager.js';
import { SaveStoreV3, isTestHarnessActive } from './core/SaveStoreV3.js';
import { InteractionController } from './world/InteractionController.js';
import { UIRouter } from './ui/UIRouter.js';
import { registerAllUIContexts, UI_CONTEXT_IDS } from './ui/contexts/index.js';
import { SettingsOverlay } from './ui/SettingsOverlay.js';
import { NarrativeDirector } from './gameplay/investigation/NarrativeDirector.js';

function resolveInitialRegionId(explicitRegionId, regionStreamer) {
  if (typeof explicitRegionId === 'string' && explicitRegionId.length > 0) {
    return explicitRegionId;
  }
  if (typeof window !== 'undefined' && typeof window.location?.search === 'string') {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('region');
    if (requested && regionStreamer?.hasBuilder?.(requested)) {
      return requested;
    }
  }
  return regionStreamer?.hasBuilder?.('reg_11_inn') ? 'reg_11_inn' : 'RegionA';
}

export async function bootV3({
  canvas = typeof document !== 'undefined' ? document.getElementById('world-canvas') : null,
  uiRoot = typeof document !== 'undefined' ? document.getElementById('ui-root') : null,
  initialRegionId = undefined,
} = {}) {
  if (!canvas) {
    throw new Error('bootV3: missing #world-canvas element');
  }

  const audio = new AudioEngine();
  const i18n = new I18nManager({ locale: 'vi' });

  const kernel = new WorldKernel({
    canvas,
    onError: (err) => {
      console.error('[WorldKernel] initialization error:', err);
    },
  });
  kernel.i18n = i18n;
  kernel.audio = audio;
  i18n.attachEventBus(kernel.eventBus);
  audio.attachEventBus(kernel.eventBus);

  const narrativeDirector = new NarrativeDirector({
    kernel,
    i18n,
    saveStore: kernel.saveStore,
  });
  kernel.narrativeDirector = narrativeDirector;

  await Promise.all([
    i18n.loadAll().catch(() => {}),
    narrativeDirector.init().catch(() => {}),
  ]);

  try {
    SaveStoreV3.migrateFromStorage(globalThis.localStorage);
  } catch {
    // Ignore storage access errors in restricted environments
  }

  const width = Math.max(1, window.innerWidth || canvas.clientWidth || 1280);
  const height = Math.max(1, window.innerHeight || canvas.clientHeight || 720);

  const cameraDirector = new CameraDirector({
    aspect: width / height,
    renderer: kernel.getRenderer(),
  });
  kernel.attachCameraDirector(cameraDirector);

  const interactionController = new InteractionController({
    domElement: typeof document !== 'undefined' ? document.body : canvas,
    uiRoot,
    i18n,
    eventBus: kernel.eventBus,
    onAction: (actionId, target, triggerType) => {
      audio.unlock();
      kernel.eventBus.emit('interaction:trigger', {
        actionId,
        targetId: target?.interactable?.id || target?.object?.userData?.interactable?.id || null,
        triggerType,
      });
    },
  });
  kernel.attachInteractionController(interactionController);

  const rigOrder = Object.values(CAMERA_RIGS);
  let uiRouter = null;
  let settingsOverlay = null;

  // Protected modal contexts that must NEVER be hijacked by global B/J/Q/M/C shortcut keys
  const PROTECTED_MODAL_IDS = new Set([
    UI_CONTEXT_IDS.CHARACTER_DIALOGUE,
    UI_CONTEXT_IDS.CINEMATIC_DIALOGUE,
    UI_CONTEXT_IDS.PHYSICAL_SHOP_UI,
    UI_CONTEXT_IDS.TACTILE_COOKING_UI,
    UI_CONTEXT_IDS.RENOVATION_STUDIO,
  ]);

  const safeToggleGlobalModal = (contextId, payload = null) => {
    if (!uiRouter || settingsOverlay?.isOpen) return false;
    const topId = uiRouter.getCurrentContext()?.id || null;
    if (topId === contextId) {
      uiRouter.pop().catch(() => {});
      return true;
    }
    if (!topId || topId === UI_CONTEXT_IDS.EXPLORATION_HUD) {
      uiRouter.push(contextId, payload).catch(() => {});
      return true;
    }
    if (PROTECTED_MODAL_IDS.has(topId)) {
      return false;
    }
    uiRouter.replace(contextId, payload).catch(() => {});
    return true;
  };

  const inputManager = new InputManager({
    domElement: canvas,
    cameraDirector,
    onAction: (actionName, payload = {}) => {
      audio.unlock();
      kernel.eventBus.emit('input:action', { actionName, payload });

      // Top-most Escape priority: 1) Settings overlay -> 2) UIRouter modal -> 3) Open Settings from free-roam HUD
      if (actionName === 'escape') {
        if (settingsOverlay?.isOpen) {
          settingsOverlay.close();
          return;
        }
        Promise.resolve(uiRouter?.handleEscape?.())
          .then((handled) => {
            if (!handled) {
              const currentRig = cameraDirector.getState?.()?.rigId;
              if (currentRig && currentRig !== CAMERA_RIGS.THIRD_PERSON) {
                cameraDirector.transitionTo(CAMERA_RIGS.THIRD_PERSON, {});
              } else {
                settingsOverlay?.open?.();
              }
            }
          })
          .catch(() => {});
        return;
      }

      // Block all gameplay/hotkey actions while Settings overlay is open
      if (settingsOverlay?.isOpen) {
        return;
      }

      const topId = uiRouter?.getCurrentContext?.()?.id || null;
      const isExploration = !topId || topId === UI_CONTEXT_IDS.EXPLORATION_HUD;

      if (actionName === 'primary') {
        if (isExploration) {
          interactionController.triggerPrimary();
        }
      } else if (actionName === 'secondary') {
        if (isExploration) {
          const focused = interactionController.getFocusedTarget?.();
          const handled = interactionController.triggerSecondary();
          if (!handled && !focused?.interactable?.secondaryAction && kernel.activeRegion?.regionId === 'reg_11_inn') {
            const p = kernel.activeRegion.playerAnchor?.position;
            const nearCounter = p && Math.hypot(p.x - 7.25, p.z - 16.5) <= 3.2;
            const activeZone = kernel.activeRegion.portalCuller?.getStats?.()?.activeZoneId;
            const renoCueVisible = nearCounter && (!activeZone || activeZone === 'inn_front_hall');
            if (renoCueVisible) {
              kernel.eventBus.emit('interaction:trigger', {
                actionId: 'open_renovation',
                targetId: 'inn_welcome_counter',
                triggerType: 'secondary',
              });
            }
          }
        }
      } else if (actionName === 'rig_cycle') {
        if (!isExploration || !isTestHarnessActive()) return;
        const idxFromKey = payload?.key ? Number(payload.key) - 1 : null;
        const rawIdx = idxFromKey !== null && Number.isFinite(idxFromKey)
          ? idxFromKey
          : Number(payload?.rigIndex ?? 0);
        const clampedIdx = Math.max(0, Math.min(rigOrder.length - 1, rawIdx));
        const targetRig = rigOrder[clampedIdx];
        if (targetRig) {
          cameraDirector.transitionTo(targetRig, {});
        }
      } else if (actionName === 'map') {
        safeToggleGlobalModal(UI_CONTEXT_IDS.WORLD_AND_ESTATE_MAP);
      } else if (actionName === 'case') {
        safeToggleGlobalModal(UI_CONTEXT_IDS.SOUL_CASE_INVESTIGATION);
      }
    },
  });
  kernel.attachInputManager(inputManager);

  uiRouter = new UIRouter({
    rootElement: uiRoot,
    cameraDirector,
    inputManager,
    worldClock: kernel.worldClock,
    kernel,
  });
  kernel.uiRouter = uiRouter;
  registerAllUIContexts(uiRouter, { kernel, i18n, uiRouter });

  settingsOverlay = new SettingsOverlay({
    rootElement: uiRoot,
    kernel,
    i18n,
    audio,
    uiRouter,
  });
  kernel.settingsOverlay = settingsOverlay;
  if (narrativeDirector.innerMonologue) {
    narrativeDirector.innerMonologue.subtitleSpeed = settingsOverlay.getSubtitleSpeed();
  }

  // Hide center-screen [E]/[F] interaction badge whenever any modal/drawer UI context or Settings is open
  kernel.eventBus.on('ui:context-changed', (evt) => {
    const isExploration = (!evt?.contextId || evt.contextId === UI_CONTEXT_IDS.EXPLORATION_HUD) && !settingsOverlay.isOpen;
    interactionController.setBadgeSuppressed(!isExploration);
  });

  if (typeof window !== 'undefined' && window.__V3_KERNEL__) {
    window.__V3_KERNEL__.i18n = i18n;
    window.__V3_KERNEL__.audio = audio;
    window.__V3_KERNEL__.getActiveRegion = () => kernel.activeRegion;
    window.__V3_KERNEL__.getNpcDirector = () => kernel.activeRegion?.npcDirector || null;
    if (isTestHarnessActive()) {
      window.__V3_KERNEL__.uiRouter = uiRouter;
      window.__V3_KERNEL__.settingsOverlay = settingsOverlay;
      window.__V3_KERNEL__.narrativeDirector = narrativeDirector;
    }
  }

  const isTextInputFocused = () => {
    if (typeof document === 'undefined') return false;
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
  };

  const onExtendedKeyDown = (e) => {
    if (e.repeat) return;

    // F3 always toggles Debug Telemetry panel safely
    if (e.code === 'F3') {
      e.preventDefault();
      kernel.toggleDebugTelemetry();
      return;
    }

    if (isTextInputFocused()) return;

    // KeyO opens/closes Settings when not inside Dialogue or Cinematic
    if (e.code === 'KeyO') {
      e.preventDefault();
      if (settingsOverlay.isOpen) {
        settingsOverlay.close();
        return;
      }
      const topId = uiRouter.getCurrentContext()?.id || null;
      if (!topId || topId === UI_CONTEXT_IDS.EXPLORATION_HUD) {
        settingsOverlay.open();
      }
      return;
    }

    if (settingsOverlay.isOpen) {
      return;
    }

    // Tab cycles nearby contextual interaction targets when in free-roam EXPLORATION_HUD
    if (e.code === 'Tab') {
      const topId = uiRouter.getCurrentContext()?.id || null;
      const isExploration = !topId || topId === UI_CONTEXT_IDS.EXPLORATION_HUD;
      if (isExploration && interactionController.getCandidateCount() > 1) {
        e.preventDefault();
        audio.playSealClick?.();
        interactionController.cycleTarget(e.shiftKey ? -1 : 1);
        return;
      }
    }

    if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') {
      e.preventDefault();
      const actionName = e.shiftKey ? 'redo' : 'undo';
      kernel.eventBus.emit('input:action', { actionName, payload: { source: 'keyboard', key: e.code, shift: Boolean(e.shiftKey) } });
      return;
    }

    switch (e.code) {
      case 'KeyB':
        e.preventDefault();
        kernel.eventBus.emit('input:action', { actionName: 'satchel', payload: { source: 'keyboard', key: e.code } });
        safeToggleGlobalModal(UI_CONTEXT_IDS.SATCHEL_INVENTORY, {
          economy: kernel.activeRegion?.innSimulation?.economy || null,
          materials: kernel.activeRegion?.innSimulation?.materials || null,
          inventory: kernel.activeRegion?.innSimulation?.inventory || null,
        });
        break;
      case 'KeyJ':
        e.preventDefault();
        kernel.eventBus.emit('input:action', { actionName: 'journal', payload: { source: 'keyboard', key: e.code } });
        safeToggleGlobalModal(UI_CONTEXT_IDS.QUEST_JOURNAL);
        break;
      case 'KeyQ': {
        e.preventDefault();
        const region = kernel.activeRegion;
        const activeRegId = region?.regionId || '';
        const currentTopId = uiRouter?.getCurrentContext?.()?.id || null;
        if (currentTopId === UI_CONTEXT_IDS.GARDENING_UI) {
          safeToggleGlobalModal(UI_CONTEXT_IDS.GARDENING_UI);
          break;
        }
        const gc = region?.gardeningController || null;
        const check = gc?.canOpenFromPlayerContext?.({
          regionId: activeRegId,
          zoneId: region?.portalCuller?.findZoneAt?.(region?.playerAnchor?.position)
            || region?.portalCuller?.getStats?.()?.activeZoneId
            || null,
          playerPos: region?.playerAnchor?.position || null,
          camera: kernel.cameraDirector?.activeCamera || region?.camera || null,
          focusedTarget: interactionController?.getFocusedTarget?.()
            || region?.interactionController?.getFocusedTarget?.()
            || null,
        }) || { allowed: false, reason: 'OUTSIDE_GARDEN' };
        if (!check?.allowed) {
          const textKey = 'gp.garden.need_physical_garden';
          kernel.eventBus.emit('gardening:blocked-remote', {
            reason: check?.reason || 'OUTSIDE_GARDEN',
            textKey,
          });
          const mono = narrativeDirector?.innerMonologue;
          if (mono) {
            mono.activeCaption = {
              triggerId: 'garden_need_physical',
              textKey,
              staticUntilChoice: false,
              expiresAtSec: (mono.nowSec || 0) + 4.5,
            };
          }
          kernel.eventBus.emit('monologue:spoken', {
            triggerId: 'garden_need_physical',
            textKey,
            durationSec: 4.5,
          });
          break;
        }
        kernel.eventBus.emit('input:action', { actionName: 'gardening', payload: { source: 'keyboard', key: e.code } });
        if (check.plot?.plotId) {
          gc.setActivePlot?.(check.plot.plotId);
        }
        safeToggleGlobalModal(UI_CONTEXT_IDS.GARDENING_UI, gc ? {
          activeTool: gc.selectedTool,
          plot: check.plot || gc.getPlot?.(gc.activePlotId) || null,
        } : null);
        break;
      }
      case 'Delete':
      case 'Backspace':
        e.preventDefault();
        kernel.eventBus.emit('input:action', { actionName: 'delete', payload: { source: 'keyboard', key: e.code } });
        break;
      default:
        break;
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onExtendedKeyDown);
    const origDispose = kernel.dispose.bind(kernel);
    kernel.dispose = () => {
      window.removeEventListener('keydown', onExtendedKeyDown);
      origDispose();
    };
  }

  const resolvedRegionId = resolveInitialRegionId(initialRegionId, kernel.regionStreamer);
  kernel.eventBus.on('region:entered', (evt) => {
    const rid = evt?.regionId || kernel.activeRegion?.regionId;
    narrativeDirector.onRegionEntered(rid);
    audio.setRegionAmbient(rid);
  });
  await kernel.regionStreamer.switchTo(resolvedRegionId);
  narrativeDirector.onRegionEntered(resolvedRegionId);
  audio.setRegionAmbient(resolvedRegionId);
  cameraDirector.transitionTo(CAMERA_RIGS.THIRD_PERSON, {});
  await uiRouter.push(UI_CONTEXT_IDS.EXPLORATION_HUD);

  kernel.engineLoop.start();

  if (typeof document !== 'undefined') {
    document.body.dataset.v3Ready = resolvedRegionId;
  }

  return {
    kernel,
    cameraDirector,
    inputManager,
    interactionController,
    uiRouter,
    settingsOverlay,
    i18n,
    audio,
  };
}

if (typeof document !== 'undefined') {
  bootV3().catch((err) => {
    console.error('[estateV3] fatal boot error:', err);
  });
}
