/**
 * UI Contexts Barrel Registry (11 Independent Contexts for UIRouter)
 */

import { HUD_CONTEXT_ID, createHudContext } from './01_hud.js';
import { DIALOGUE_CONTEXT_ID, createDialogueContext } from './02_dialogue.js';
import { CINEMATIC_CONTEXT_ID, createCinematicContext } from './03_cinematic.js';
import { SHOP_CONTEXT_ID, createShopContext } from './04_shop.js';
import { COOKING_CONTEXT_ID, createCookingContext } from './05_cooking.js';
import { GARDENING_CONTEXT_ID, createGardeningContext } from './06_gardening.js';
import { SATCHEL_CONTEXT_ID, createSatchelContext } from './07_satchel.js';
import { JOURNAL_CONTEXT_ID, createQuestJournalContext } from './08_questJournal.js';
import { CASE_FILE_CONTEXT_ID, createCaseFileContext } from './09_caseFile.js';
import { RENOVATION_CONTEXT_ID, createRenovationContext } from './10_renovation.js';
import { MAP_CONTEXT_ID, createMapContext } from './11_map.js';

export const UI_CONTEXT_IDS = Object.freeze({
  EXPLORATION_HUD: HUD_CONTEXT_ID,
  CHARACTER_DIALOGUE: DIALOGUE_CONTEXT_ID,
  CINEMATIC_DIALOGUE: CINEMATIC_CONTEXT_ID,
  PHYSICAL_SHOP_UI: SHOP_CONTEXT_ID,
  TACTILE_COOKING_UI: COOKING_CONTEXT_ID,
  GARDENING_UI: GARDENING_CONTEXT_ID,
  SATCHEL_INVENTORY: SATCHEL_CONTEXT_ID,
  QUEST_JOURNAL: JOURNAL_CONTEXT_ID,
  SOUL_CASE_INVESTIGATION: CASE_FILE_CONTEXT_ID,
  RENOVATION_STUDIO: RENOVATION_CONTEXT_ID,
  WORLD_AND_ESTATE_MAP: MAP_CONTEXT_ID,
});

export function createAllUIContexts({ kernel = null, i18n = null, uiRouter = null } = {}) {
  const deps = { kernel, i18n, uiRouter };
  return [
    createHudContext(deps),
    createDialogueContext(deps),
    createCinematicContext(deps),
    createShopContext(deps),
    createCookingContext(deps),
    createGardeningContext(deps),
    createSatchelContext(deps),
    createQuestJournalContext(deps),
    createCaseFileContext(deps),
    createRenovationContext(deps),
    createMapContext(deps),
  ];
}

export function registerAllUIContexts(uiRouter, deps = {}) {
  if (!uiRouter || typeof uiRouter.registerContext !== 'function') {
    throw new Error('registerAllUIContexts: valid UIRouter instance required');
  }
  const contexts = createAllUIContexts({ ...deps, uiRouter });
  for (const ctx of contexts) {
    uiRouter.registerContext(ctx);
  }
  return uiRouter;
}
