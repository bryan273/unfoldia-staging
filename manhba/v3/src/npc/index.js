/**
 * src/npc/index.js
 * Public exports for the 3-tier NPC engine, schedule evaluator, and social director.
 */

export {
  NPCDirector,
  evaluateScheduleAt,
  MODULE_CONTRACT,
} from './NPCDirector.js';

export {
  Tier1CrowdSystem,
  SpatialHashGrid,
} from './Tier1CrowdSystem.js';

export {
  Tier2JobFSM,
  TIER2_ROLES,
  ROLE_WORKFLOWS,
} from './Tier2JobFSM.js';

export {
  Tier3StoryAI,
  STORY_EMOTIONS,
  EMOTION_EXPRESSION_MAP,
} from './Tier3StoryAI.js';

export {
  SocialDirector,
  SOCIAL_ELIGIBLE_STATES,
  SOCIAL_TYPES,
  MICRO_VIGNETTES,
} from './SocialDirector.js';

export {
  DEFAULT_DAILY_SCHEDULES,
  SCHEDULE_PHASES,
  DEFAULT_ZONE_ANCHORS,
  minutesToPhase,
  minutesToPhaseId,
  wrapMinutes,
} from './ScheduleEvaluator.js';
