// Lane G Barrel: Play With Friends Dilemma & Fate Receipt, Guest Recipient Compare, Cross-Mode Recommendations.

import { trackWi3Event } from "../shell/telemetry.js";

export {
  CARD_WIDTH,
  CARD_HEIGHT,
  SAFE_MARGIN,
  INNER_WIDTH,
  ART_WIDTH,
  ART_HEIGHT,
  SUNROOM_PALETTE,
  SIGNATURE_OMBRES,
  ensureReceiptCss,
  parseArtSource,
  renderShareCardCanvas,
  openPlayWithFriendsModal,
} from "./dilemma_card.js";

export {
  FRIEND_CHALLENGE_STORAGE_KEY,
  encodeChallengeToken,
  decodeChallengeToken,
  buildChallengeUrl,
  captureIncomingFriendChallenge,
  getActiveFriendChallenge,
  clearFriendChallenge,
  renderFriendChallengeBanner,
  resolveFriendComparison,
} from "./recipient_flow.js";

export {
  DEFAULT_COMIC_READY_W2_IDS,
  getCrossModeRecommendations,
  renderCrossModeShelf,
} from "./cross_mode.js";

export function recordReceiptView({ mode = "w2", storyId, caseId, lang = "en", source = "receipt" } = {}) {
  return trackWi3Event("receipt_view", {
    mode,
    storyId,
    caseId,
    lang,
    source,
  });
}
