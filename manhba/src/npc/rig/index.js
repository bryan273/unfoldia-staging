/**
 * src/npc/rig/index.js
 * Unified exports for Worker A Rigging & Animation modules.
 */

export {
  BoneTrackMapper,
  STANDARD_V3_BONES,
  CANONICAL_V3_REST_POSE,
  SPINE_FALLBACK_MAP,
  normalizeCharacterRig,
  cloneSkinnedHierarchy,
  buildCanonicalSourceRig,
} from './BoneTrackMapper.js';

export {
  AnimationController,
  UPPER_BODY_BONES,
} from './AnimationController.js';

export {
  TwoBoneIK,
  CARRY_BOWL_RIM,
  computeDishPoint,
} from './TwoBoneIK.js';

export {
  SpringBoneSolver,
  DEFAULT_SPRING_PRESETS,
} from './SpringBoneSolver.js';

export {
  FacialController,
  HERO_BLENDSHAPES_16,
  BEAST_BLENDSHAPES_6,
  EXPRESSION_PRESETS,
} from './FacialController.js';
