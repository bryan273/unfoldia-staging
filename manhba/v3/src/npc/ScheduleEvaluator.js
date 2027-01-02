/**
 * ScheduleEvaluator
 * Deterministic pure schedule evaluator across 6 daily phases [0, 1440)
 * supporting off-screen catch-up deltas and per-NPC target resolution.
 */

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/npc/ScheduleEvaluator',
  phase: 'VS-M2',
  responsibility: 'Pure deterministic evaluation of daily NPC schedules and off-screen catch-up deltas',
});

export const MINUTES_PER_DAY = 1440;

export const SCHEDULE_PHASES = Object.freeze([
  Object.freeze({ id: 'DAWN_OPEN', label: '05:00-08:00', startMinute: 300, endMinute: 480, crowdDensity: 0.42 }),
  Object.freeze({ id: 'MORNING_PREP', label: '08:00-11:00', startMinute: 480, endMinute: 660, crowdDensity: 0.60 }),
  Object.freeze({ id: 'MIDDAY_RUSH', label: '11:00-14:00', startMinute: 660, endMinute: 840, crowdDensity: 0.92 }),
  Object.freeze({ id: 'AFTERNOON_CRAFT', label: '14:00-17:00', startMinute: 840, endMinute: 1020, crowdDensity: 0.72 }),
  Object.freeze({ id: 'EVENING_RUSH', label: '17:00-21:00', startMinute: 1020, endMinute: 1260, crowdDensity: 0.96 }),
  Object.freeze({ id: 'NIGHT_WATCH', label: '21:00-05:00', startMinute: 1260, endMinute: 300, crowdDensity: 0.34 }),
]);

export const DEFAULT_ZONE_ANCHORS = Object.freeze({
  front_hall: Object.freeze({ x: 0, y: 0, z: 6.5, floorId: 0 }),
  courtyard: Object.freeze({ x: 0, y: 0, z: 0, floorId: 0 }),
  dining_hall: Object.freeze({ x: -4.5, y: 0, z: -2.0, floorId: 0 }),
  kitchen: Object.freeze({ x: -7.5, y: 0, z: -5.5, floorId: 0 }),
  guest_wing_upper: Object.freeze({ x: 4.5, y: 3.4, z: -3.5, floorId: 1 }),
  upper_balcony: Object.freeze({ x: 0, y: 6.8, z: -4.0, floorId: 2 }),
  scaffold_east: Object.freeze({ x: 7.5, y: 3.4, z: 1.5, floorId: 1 }),
  market_stall: Object.freeze({ x: 6.5, y: 0, z: 5.5, floorId: 0 }),
  river_pier: Object.freeze({ x: -9.5, y: 0, z: 9.5, floorId: 0 }),
  garden_terrace: Object.freeze({ x: 2.0, y: 0, z: -8.0, floorId: 0 }),
  staff_quarters: Object.freeze({ x: -6.0, y: 3.4, z: 4.0, floorId: 1 }),
});

export const DEFAULT_DAILY_SCHEDULES = Object.freeze({
  waiter: Object.freeze({
    DAWN_OPEN: Object.freeze({ activity: 'SWEEP_HALL', targetZone: 'courtyard', targetAnchor: 'courtyard', floorId: 0, clipName: 'clean_sweep_broom', carryState: null }),
    MORNING_PREP: Object.freeze({ activity: 'CLEAN_TABLE', targetZone: 'guest_wing_upper', targetAnchor: 'guest_wing_upper', floorId: 1, clipName: 'clean_wipe_table', carryState: null }),
    MIDDAY_RUSH: Object.freeze({ activity: 'FETCH_TRAY', targetZone: 'dining_hall', targetAnchor: 'dining_hall', floorId: 0, clipName: 'carry_tray_upper', carryState: Object.freeze({ mode: 'tray', weight: 1.0 }) }),
    AFTERNOON_CRAFT: Object.freeze({ activity: 'GREET_GUEST', targetZone: 'front_hall', targetAnchor: 'front_hall', floorId: 0, clipName: 'bow_greet_polite', carryState: null }),
    EVENING_RUSH: Object.freeze({ activity: 'FETCH_TRAY', targetZone: 'dining_hall', targetAnchor: 'dining_hall', floorId: 0, clipName: 'carry_tray_upper', carryState: Object.freeze({ mode: 'tray', weight: 1.0 }) }),
    NIGHT_WATCH: Object.freeze({ activity: 'IDLE_ROAM', targetZone: 'front_hall', targetAnchor: 'front_hall', floorId: 0, clipName: 'idle_look_around', carryState: null }),
  }),
  chef: Object.freeze({
    DAWN_OPEN: Object.freeze({ activity: 'FETCH_INGREDIENTS', targetZone: 'kitchen', targetAnchor: 'kitchen', floorId: 0, clipName: 'pickup_table', carryState: null }),
    MORNING_PREP: Object.freeze({ activity: 'CHOP_STATION', targetZone: 'kitchen', targetAnchor: 'kitchen', floorId: 0, clipName: 'cook_chop_knife', carryState: null }),
    MIDDAY_RUSH: Object.freeze({ activity: 'STIR_CAULDRON', targetZone: 'kitchen', targetAnchor: 'kitchen', floorId: 0, clipName: 'cook_stir_cauldron', carryState: null }),
    AFTERNOON_CRAFT: Object.freeze({ activity: 'GRIND_MORTAR', targetZone: 'kitchen', targetAnchor: 'kitchen', floorId: 0, clipName: 'cook_grind_mortar', carryState: null }),
    EVENING_RUSH: Object.freeze({ activity: 'TASTE_LADLE', targetZone: 'kitchen', targetAnchor: 'kitchen', floorId: 0, clipName: 'cook_taste_ladle', carryState: null }),
    NIGHT_WATCH: Object.freeze({ activity: 'CLEAN_TABLE', targetZone: 'kitchen', targetAnchor: 'kitchen', floorId: 0, clipName: 'clean_wipe_table', carryState: null }),
  }),
  builder: Object.freeze({
    DAWN_OPEN: Object.freeze({ activity: 'CARRY_PLANK', targetZone: 'courtyard', targetAnchor: 'courtyard', floorId: 0, clipName: 'build_carry_plank', carryState: null }),
    MORNING_PREP: Object.freeze({ activity: 'CLIMB_SCAFFOLD', targetZone: 'scaffold_east', targetAnchor: 'scaffold_east', floorId: 1, clipName: 'walk_stairs_up', carryState: null }),
    MIDDAY_RUSH: Object.freeze({ activity: 'HAMMER_NAIL', targetZone: 'scaffold_east', targetAnchor: 'scaffold_east', floorId: 1, clipName: 'build_hammer_nail', carryState: null }),
    AFTERNOON_CRAFT: Object.freeze({ activity: 'HAMMER_NAIL', targetZone: 'upper_balcony', targetAnchor: 'upper_balcony', floorId: 2, clipName: 'build_hammer_nail', carryState: null }),
    EVENING_RUSH: Object.freeze({ activity: 'REST_TEA', targetZone: 'courtyard', targetAnchor: 'courtyard', floorId: 0, clipName: 'idle_shift_weight', carryState: null }),
    NIGHT_WATCH: Object.freeze({ activity: 'REST_TEA', targetZone: 'staff_quarters', targetAnchor: 'staff_quarters', floorId: 1, clipName: 'sit_idle', carryState: null }),
  }),
  vendor: Object.freeze({
    DAWN_OPEN: Object.freeze({ activity: 'STOCK_SHELF', targetZone: 'market_stall', targetAnchor: 'market_stall', floorId: 0, clipName: 'pickup_table', carryState: null }),
    MORNING_PREP: Object.freeze({ activity: 'TEND_STALL', targetZone: 'market_stall', targetAnchor: 'market_stall', floorId: 0, clipName: 'vendor_weigh_abacus', carryState: null }),
    MIDDAY_RUSH: Object.freeze({ activity: 'CALL_CUSTOMER', targetZone: 'market_stall', targetAnchor: 'market_stall', floorId: 0, clipName: 'wave_call_customer', carryState: null }),
    AFTERNOON_CRAFT: Object.freeze({ activity: 'HAGGLE_CHAT', targetZone: 'market_stall', targetAnchor: 'market_stall', floorId: 0, clipName: 'talk_calm', carryState: null }),
    EVENING_RUSH: Object.freeze({ activity: 'TEND_STALL', targetZone: 'market_stall', targetAnchor: 'market_stall', floorId: 0, clipName: 'vendor_weigh_abacus', carryState: null }),
    NIGHT_WATCH: Object.freeze({ activity: 'STOCK_SHELF', targetZone: 'market_stall', targetAnchor: 'market_stall', floorId: 0, clipName: 'idle_look_around', carryState: null }),
  }),
  ferryman: Object.freeze({
    DAWN_OPEN: Object.freeze({ activity: 'MOOR_BOAT', targetZone: 'river_pier', targetAnchor: 'river_pier', floorId: 0, clipName: 'idle_shift_weight', carryState: null }),
    MORNING_PREP: Object.freeze({ activity: 'ROW_TRANSIT', targetZone: 'river_pier', targetAnchor: 'river_pier', floorId: 0, clipName: 'ferry_row_oar', carryState: null }),
    MIDDAY_RUSH: Object.freeze({ activity: 'DOCK_WAIT', targetZone: 'river_pier', targetAnchor: 'river_pier', floorId: 0, clipName: 'idle_look_around', carryState: null }),
    AFTERNOON_CRAFT: Object.freeze({ activity: 'ROW_TRANSIT', targetZone: 'river_pier', targetAnchor: 'river_pier', floorId: 0, clipName: 'ferry_row_oar', carryState: null }),
    EVENING_RUSH: Object.freeze({ activity: 'DOCK_WAIT', targetZone: 'river_pier', targetAnchor: 'river_pier', floorId: 0, clipName: 'idle_look_around', carryState: null }),
    NIGHT_WATCH: Object.freeze({ activity: 'DOCK_WAIT', targetZone: 'river_pier', targetAnchor: 'river_pier', floorId: 0, clipName: 'idle_breathe', carryState: null }),
  }),
  attendant: Object.freeze({
    DAWN_OPEN: Object.freeze({ activity: 'SWEEP_HALL', targetZone: 'front_hall', targetAnchor: 'front_hall', floorId: 0, clipName: 'clean_sweep_broom', carryState: null }),
    MORNING_PREP: Object.freeze({ activity: 'CLEAN_TABLE', targetZone: 'guest_wing_upper', targetAnchor: 'guest_wing_upper', floorId: 1, clipName: 'clean_wipe_table', carryState: null }),
    MIDDAY_RUSH: Object.freeze({ activity: 'GREET_GUEST', targetZone: 'front_hall', targetAnchor: 'front_hall', floorId: 0, clipName: 'bow_greet_polite', carryState: null }),
    AFTERNOON_CRAFT: Object.freeze({ activity: 'TEND_GARDEN', targetZone: 'garden_terrace', targetAnchor: 'garden_terrace', floorId: 0, clipName: 'garden_watering_can', carryState: null }),
    EVENING_RUSH: Object.freeze({ activity: 'GREET_GUEST', targetZone: 'front_hall', targetAnchor: 'front_hall', floorId: 0, clipName: 'bow_greet_polite', carryState: null }),
    NIGHT_WATCH: Object.freeze({ activity: 'IDLE_ROAM', targetZone: 'courtyard', targetAnchor: 'courtyard', floorId: 0, clipName: 'idle_look_around', carryState: null }),
  }),
  crowd: Object.freeze({
    DAWN_OPEN: Object.freeze({ activity: 'IDLE_ROAM', targetZone: 'courtyard', targetAnchor: 'courtyard', floorId: 0, clipName: 'walk_slow', carryState: null }),
    MORNING_PREP: Object.freeze({ activity: 'IDLE_ROAM', targetZone: 'market_stall', targetAnchor: 'market_stall', floorId: 0, clipName: 'walk_normal', carryState: null }),
    MIDDAY_RUSH: Object.freeze({ activity: 'DINING', targetZone: 'dining_hall', targetAnchor: 'dining_hall', floorId: 0, clipName: 'idle_look_around', carryState: null }),
    AFTERNOON_CRAFT: Object.freeze({ activity: 'IDLE_ROAM', targetZone: 'river_pier', targetAnchor: 'river_pier', floorId: 0, clipName: 'walk_normal', carryState: null }),
    EVENING_RUSH: Object.freeze({ activity: 'DINING', targetZone: 'dining_hall', targetAnchor: 'dining_hall', floorId: 0, clipName: 'talk_calm', carryState: null }),
    NIGHT_WATCH: Object.freeze({ activity: 'IDLE_ROAM', targetZone: 'front_hall', targetAnchor: 'front_hall', floorId: 0, clipName: 'walk_slow', carryState: null }),
  }),
  story: Object.freeze({
    DAWN_OPEN: Object.freeze({ activity: 'IDLE_ROAM', targetZone: 'courtyard', targetAnchor: 'courtyard', floorId: 0, clipName: 'idle_breathe', carryState: null }),
    MORNING_PREP: Object.freeze({ activity: 'IDLE_ROAM', targetZone: 'garden_terrace', targetAnchor: 'garden_terrace', floorId: 0, clipName: 'idle_look_around', carryState: null }),
    MIDDAY_RUSH: Object.freeze({ activity: 'DINING', targetZone: 'dining_hall', targetAnchor: 'dining_hall', floorId: 0, clipName: 'sit_idle', carryState: null }),
    AFTERNOON_CRAFT: Object.freeze({ activity: 'IDLE_ROAM', targetZone: 'upper_balcony', targetAnchor: 'upper_balcony', floorId: 2, clipName: 'idle_look_around', carryState: null }),
    EVENING_RUSH: Object.freeze({ activity: 'DINING', targetZone: 'dining_hall', targetAnchor: 'dining_hall', floorId: 0, clipName: 'drink_bowl_ritual', carryState: null }),
    NIGHT_WATCH: Object.freeze({ activity: 'IDLE_ROAM', targetZone: 'guest_wing_upper', targetAnchor: 'guest_wing_upper', floorId: 1, clipName: 'idle_breathe', carryState: null }),
  }),
});

export function wrapMinutes(minutes) {
  const m = Number(minutes);
  if (!Number.isFinite(m)) return 0;
  const wrapped = ((m % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return wrapped === MINUTES_PER_DAY ? 0 : wrapped;
}

function hashStringDeterministic(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export function minutesToPhaseId(minutes) {
  const m = wrapMinutes(minutes);
  for (let i = 0; i < SCHEDULE_PHASES.length; i++) {
    const p = SCHEDULE_PHASES[i];
    if (p.startMinute < p.endMinute) {
      if (m >= p.startMinute && m < p.endMinute) return p.id;
    } else if (m >= p.startMinute || m < p.endMinute) {
      return p.id;
    }
  }
  return 'DAWN_OPEN';
}

export function minutesToPhase(minutes) {
  const m = wrapMinutes(minutes);
  for (let i = 0; i < SCHEDULE_PHASES.length; i++) {
    const p = SCHEDULE_PHASES[i];
    if (p.startMinute < p.endMinute) {
      if (m >= p.startMinute && m < p.endMinute) {
        const span = p.endMinute - p.startMinute;
        return {
          id: p.id,
          label: p.label,
          startMinute: p.startMinute,
          endMinute: p.endMinute,
          crowdDensity: p.crowdDensity,
          progress: (m - p.startMinute) / span,
        };
      }
    } else {
      // Wraps midnight: 21:00 (1260) -> 05:00 (300)
      if (m >= p.startMinute || m < p.endMinute) {
        const span = MINUTES_PER_DAY - p.startMinute + p.endMinute;
        const elapsed = m >= p.startMinute ? m - p.startMinute : MINUTES_PER_DAY - p.startMinute + m;
        return {
          id: p.id,
          label: p.label,
          startMinute: p.startMinute,
          endMinute: p.endMinute,
          crowdDensity: p.crowdDensity,
          progress: elapsed / span,
        };
      }
    }
  }
  return {
    id: 'DAWN_OPEN',
    label: '05:00-08:00',
    startMinute: 300,
    endMinute: 480,
    crowdDensity: 0.42,
    progress: 0,
  };
}

function resolveAnchorPosition(anchorName, anchorsMap, npcId, phaseId) {
  const src = (anchorsMap && anchorsMap[anchorName]) || DEFAULT_ZONE_ANCHORS[anchorName] || DEFAULT_ZONE_ANCHORS.courtyard;
  const h1 = hashStringDeterministic(`${npcId}:${phaseId}:x`) - 0.5;
  const h2 = hashStringDeterministic(`${npcId}:${phaseId}:z`) - 0.5;
  return {
    x: Number((src.x + h1 * 1.4).toFixed(3)),
    y: Number(src.y || 0),
    z: Number((src.z + h2 * 1.4).toFixed(3)),
    floorId: Number(src.floorId ?? 0),
  };
}

function countOverlapMinutes(startA, endA, startB, endB) {
  const s = Math.max(startA, startB);
  const e = Math.min(endA, endB);
  return Math.max(0, e - s);
}

function computeDiningMinutesSinceDawn(wrappedMinutes) {
  const effectiveEnd = wrappedMinutes >= 300 ? wrappedMinutes : wrappedMinutes + MINUTES_PER_DAY;
  let total = 0;
  total += countOverlapMinutes(300, effectiveEnd, 660, 840);   // midday rush
  total += countOverlapMinutes(300, effectiveEnd, 1020, 1260); // evening rush
  total += countOverlapMinutes(300, effectiveEnd, 480, 660) * 0.25;
  total += countOverlapMinutes(300, effectiveEnd, 840, 1020) * 0.35;
  return total;
}

function computeBuilderMinutesSinceDawn(wrappedMinutes) {
  const effectiveEnd = wrappedMinutes >= 300 ? wrappedMinutes : wrappedMinutes + MINUTES_PER_DAY;
  let total = 0;
  total += countOverlapMinutes(300, effectiveEnd, 300, 480) * 0.5;
  total += countOverlapMinutes(300, effectiveEnd, 480, 1020);
  return total;
}

export function evaluateScheduleAt(regionId = 'reg_11_inn', currentMinutes = 540, npcsOrDescriptors = [], options = {}) {
  const m = wrapMinutes(currentMinutes);
  const phase = minutesToPhase(m);
  const anchorsMap = options.anchors || DEFAULT_ZONE_ANCHORS;
  const descriptors = Array.isArray(npcsOrDescriptors) ? npcsOrDescriptors : [];

  let waiterOrChefCount = 0;
  let builderCount = 0;

  const npcStates = descriptors.map((desc, idx) => {
    const npcId = String(desc?.id ?? desc?.npcId ?? `npc_${idx}`);
    const tier = Number(desc?.tier ?? (desc?.role === 'crowd' ? 1 : desc?.role === 'story' ? 3 : 2));
    const role = String(desc?.role || (tier === 1 ? 'crowd' : tier === 3 ? 'story' : 'attendant'));

    if (role === 'waiter' || role === 'chef') waiterOrChefCount++;
    if (role === 'builder') builderCount++;

    const roleTable = desc?.scheduleOverrides || DEFAULT_DAILY_SCHEDULES[role] || DEFAULT_DAILY_SCHEDULES.crowd;
    const block = roleTable[phase.id] || DEFAULT_DAILY_SCHEDULES.crowd[phase.id];

    const pos = resolveAnchorPosition(block.targetAnchor, anchorsMap, npcId, phase.id);
    const floorId = Number(desc?.floorOverride ?? block.floorId ?? pos.floorId ?? 0);

    return {
      npcId,
      tier,
      role,
      activity: block.activity,
      targetZone: block.targetZone,
      targetAnchor: block.targetAnchor,
      position: { x: pos.x, y: pos.y, z: pos.z },
      floorId,
      clipName: block.clipName,
      carryState: block.carryState ? { ...block.carryState } : null,
      scheduleProgress: Number(phase.progress.toFixed(4)),
    };
  });

  // Deterministic catch-up deltas
  const prevMin = options.prevMinutes !== undefined ? wrapMinutes(options.prevMinutes) : 300;
  const diningNow = computeDiningMinutesSinceDawn(m);
  const diningPrev = computeDiningMinutesSinceDawn(prevMin);
  const diningDeltaMin = options.prevMinutes !== undefined
    ? (diningNow >= diningPrev ? diningNow - diningPrev : diningNow + (computeDiningMinutesSinceDawn(299) - diningPrev))
    : diningNow;

  const serviceStaffFactor = Math.max(1, waiterOrChefCount);
  const mealsServedDelta = Math.max(0, Math.round((diningDeltaMin / 14) * (0.6 + serviceStaffFactor * 0.4)));

  const buildNow = computeBuilderMinutesSinceDawn(m);
  const buildPrev = computeBuilderMinutesSinceDawn(prevMin);
  const buildDeltaMin = options.prevMinutes !== undefined
    ? (buildNow >= buildPrev ? buildNow - buildPrev : buildNow + (computeBuilderMinutesSinceDawn(299) - buildPrev))
    : buildNow;

  const builderFactor = Math.max(1, builderCount);
  const renovationProgressDelta = Number(
    Math.min(100, (buildDeltaMin / 630) * 100 * (0.75 + builderFactor * 0.25)).toFixed(2)
  );

  // Crowd density modulation by region + phase
  const regionBias = hashStringDeterministic(String(regionId || 'reg_11_inn')) * 0.08 - 0.04;
  const crowdDensity = Number(Math.max(0.15, Math.min(1.0, phase.crowdDensity + regionBias)).toFixed(3));

  return {
    regionId: String(regionId || 'reg_11_inn'),
    minutes: m,
    phase,
    npcStates,
    mealsServedDelta,
    renovationProgressDelta,
    crowdDensity,
  };
}
