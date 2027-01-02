/* What If? V3 Mode 1 Time Machine Modernizer Barrel Export
 * Mount entry point for static/wi3/boot.js:
 *   import { initTimeMachineModernizer } from "./time/index.js";
 *   initTimeMachineModernizer(vm);
 */

import {
  V3_W1_DATA_LANGS,
  OWN_DRAFT_STORAGE_KEY,
  OWN_EXAMPLE_CHIPS,
  QUESTION_FIRST_STAKES_REGISTRY,
  resolveW1DataUrls,
  resolveW1DataFetchUrl,
  fetchW1DataWithFallback,
  getQuestionFirstStakes,
  redactOwnSharePreview,
  saveOwnDraft,
  loadOwnDraft,
  clearOwnDraft,
  buildDecisionReceiptModel,
  cloneBranchRunFromReceipt,
  buildCompareDivergenceDigest,
  mountTimeMachineModernizer,
} from "./tm_modern.js";

export function initTimeMachineModernizer(vm, options = {}) {
  return mountTimeMachineModernizer(vm, options);
}

export {
  V3_W1_DATA_LANGS,
  OWN_DRAFT_STORAGE_KEY,
  OWN_EXAMPLE_CHIPS,
  QUESTION_FIRST_STAKES_REGISTRY,
  resolveW1DataUrls,
  resolveW1DataFetchUrl,
  fetchW1DataWithFallback,
  getQuestionFirstStakes,
  redactOwnSharePreview,
  saveOwnDraft,
  loadOwnDraft,
  clearOwnDraft,
  buildDecisionReceiptModel,
  cloneBranchRunFromReceipt,
  buildCompareDivergenceDigest,
  mountTimeMachineModernizer,
};
