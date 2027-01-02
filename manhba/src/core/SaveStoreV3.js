/**
 * SaveStoreV3
 * Manages V3 persistence under 'TSQ-V3/save/' and non-destructive V1 -> V3 migration
 * covering all 31 legacy estate.js zoneIds, zoneId === undefined fallback, and all road6 scenes.
 */

import {
  ARCHIVE_KEEPER_FRAUD_FACT,
  QUARANTINE_CASE_IDS,
  containsForbiddenFactPhrase,
  createDefaultQuarantineState,
  enforceQuarantineState,
  sanitizeQuarantineCaseFacts,
} from '../gameplay/investigation/QuarantineGuard.js';

export const V3_SAVE_PREFIX = 'TSQ-V3/save/';
export const V1_AUTO_KEY = 'TSQ-24-12/d2/auto';
export const V1_ROAD6_KEY = 'TSQ-24-12/road6/auto';
export const V1_BACKUP_KEY = 'TSQ-24-12/d2/v1_readonly_backup';
export const V1_ROAD6_BACKUP_KEY = 'TSQ-24-12/road6/v1_readonly_backup';

export const CANONICAL_REGION_IDS = Object.freeze([
  'reg_01_mortal',
  'reg_02_huangquan',
  'reg_03_guimen',
  'reg_04_fengdu',
  'reg_05_judgment',
  'reg_06_wangchuan',
  'reg_07_sansheng_stone',
  'reg_08_naihe',
  'reg_09_wangxiang',
  'reg_10_pavilion',
  'reg_11_inn',
  'reg_11b_herbgarden',
  'reg_12_archive',
]);

export const REGION_SAFE_ANCHORS = Object.freeze({
  inn_front_hall: Object.freeze({
    regionId: 'reg_11_inn',
    zoneId: 'inn_front_hall',
    anchor: Object.freeze({ x: 0.0, y: 0.35, z: 18.5, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -10, maxX: 10, minZ: 12, maxZ: 24 }),
  }),
  inn_courtyard: Object.freeze({
    regionId: 'reg_11_inn',
    zoneId: 'inn_courtyard',
    anchor: Object.freeze({ x: 0.0, y: 0.15, z: 7.5, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -12, maxX: 12, minZ: 2, maxZ: 12 }),
  }),
  inn_dining_hall: Object.freeze({
    regionId: 'reg_11_inn',
    zoneId: 'inn_dining_hall',
    anchor: Object.freeze({ x: -15.5, y: 0.35, z: 5.0, yaw: -1.57 }),
    bounds: Object.freeze({ minX: -22, maxX: -10, minZ: -1, maxZ: 10 }),
  }),
  inn_kitchen: Object.freeze({
    regionId: 'reg_11_inn',
    zoneId: 'inn_kitchen',
    anchor: Object.freeze({ x: -16.5, y: 0.10, z: -6.0, yaw: 0.0 }),
    bounds: Object.freeze({ minX: -22, maxX: -11, minZ: -10, maxZ: -2 }),
  }),
  inn_storage: Object.freeze({
    regionId: 'reg_11_inn',
    zoneId: 'inn_storage',
    anchor: Object.freeze({ x: -21.5, y: 0.10, z: -13.5, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -25, maxX: -17, minZ: -17, maxZ: -10 }),
  }),
  inn_apothecary: Object.freeze({
    regionId: 'reg_11_inn',
    zoneId: 'inn_apothecary',
    anchor: Object.freeze({ x: -14.5, y: 0.20, z: -14.0, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -18, maxX: -10, minZ: -18, maxZ: -10 }),
  }),
  inn_guest_room: Object.freeze({
    regionId: 'reg_11_inn',
    zoneId: 'inn_guest_room',
    anchor: Object.freeze({ x: 13.2, y: 0.50, z: 4.0, yaw: 1.57 }),
    bounds: Object.freeze({ minX: 10, maxX: 20, minZ: -2, maxZ: 10 }),
  }),
  inn_player_room: Object.freeze({
    regionId: 'reg_11_inn',
    zoneId: 'inn_player_room',
    anchor: Object.freeze({ x: 16.0, y: 4.50, z: -10.5, yaw: -1.57 }),
    bounds: Object.freeze({ minX: 11, maxX: 21, minZ: -15, maxZ: -5 }),
  }),
  inn_mengpo_room: Object.freeze({
    regionId: 'reg_11_inn',
    zoneId: 'inn_mengpo_room',
    anchor: Object.freeze({ x: 9.5, y: 4.80, z: -19.5, yaw: 0.0 }),
    bounds: Object.freeze({ minX: 5, maxX: 15, minZ: -24, maxZ: -15 }),
  }),
  archive_main_hall: Object.freeze({
    regionId: 'reg_12_archive',
    zoneId: 'archive_main_hall',
    anchor: Object.freeze({ x: 0.0, y: 4.80, z: -15.0, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -8, maxX: 8, minZ: -22, maxZ: -10 }),
  }),
  archive_sealed_anteroom: Object.freeze({
    regionId: 'reg_12_archive',
    zoneId: 'archive_sealed_anteroom',
    anchor: Object.freeze({ x: 2.0, y: 4.80, z: -16.5, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -8, maxX: 8, minZ: -22, maxZ: -10 }),
  }),
  inn_herb_garden: Object.freeze({
    regionId: 'reg_11b_herbgarden',
    zoneId: 'inn_herb_garden',
    anchor: Object.freeze({ x: 0.0, y: 0.50, z: -30.0, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -14, maxX: 14, minZ: -42, maxZ: -24 }),
  }),
  inn_workshop: Object.freeze({
    regionId: 'reg_11_inn',
    zoneId: 'inn_workshop',
    anchor: Object.freeze({ x: -16.5, y: 0.10, z: -21.0, yaw: 0.0 }),
    bounds: Object.freeze({ minX: -22, maxX: -11, minZ: -25, maxZ: -17 }),
  }),
  fengdu_market_street: Object.freeze({
    regionId: 'reg_04_fengdu',
    zoneId: 'fengdu_market_street',
    anchor: Object.freeze({ x: 0.0, y: 0.20, z: 12.0, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -18, maxX: 18, minZ: -15, maxZ: 20 }),
  }),
  wangchuan_main_pier: Object.freeze({
    regionId: 'reg_06_wangchuan',
    zoneId: 'wangchuan_main_pier',
    anchor: Object.freeze({ x: 0.0, y: 0.25, z: 8.0, yaw: 0.0 }),
    bounds: Object.freeze({ minX: -14, maxX: 14, minZ: 4, maxZ: 18 }),
  }),
  guimen_checkpoint: Object.freeze({
    regionId: 'reg_03_guimen',
    zoneId: 'guimen_checkpoint',
    anchor: Object.freeze({ x: 0.0, y: 0.20, z: 14.0, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -14, maxX: 14, minZ: 4, maxZ: 20 }),
  }),
  stone_sanctuary_ring: Object.freeze({
    regionId: 'reg_07_sansheng_stone',
    zoneId: 'stone_sanctuary_ring',
    anchor: Object.freeze({ x: 0.0, y: 0.20, z: 9.0, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -10, maxX: 10, minZ: 2, maxZ: 16 }),
  }),
  naihe_south_approach: Object.freeze({
    regionId: 'reg_08_naihe',
    zoneId: 'naihe_south_approach',
    anchor: Object.freeze({ x: 0.0, y: 0.30, z: 15.0, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -6, maxX: 6, minZ: 4, maxZ: 24 }),
  }),
  wangxiang_balcony: Object.freeze({
    regionId: 'reg_09_wangxiang',
    zoneId: 'wangxiang_balcony',
    anchor: Object.freeze({ x: 0.0, y: 0.40, z: 4.0, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -8, maxX: 8, minZ: -4, maxZ: 10 }),
  }),
  mengpo_main_pavilion: Object.freeze({
    regionId: 'reg_10_pavilion',
    zoneId: 'mengpo_main_pavilion',
    anchor: Object.freeze({ x: 0.0, y: 0.30, z: 6.0, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -10, maxX: 10, minZ: -4, maxZ: 12 }),
  }),
  mortal_rain_street: Object.freeze({
    regionId: 'reg_01_mortal',
    zoneId: 'mortal_rain_street',
    anchor: Object.freeze({ x: 0.0, y: 0.20, z: 12.0, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -6, maxX: 6, minZ: -10, maxZ: 20 }),
  }),
  huangquan_path: Object.freeze({
    regionId: 'reg_02_huangquan',
    zoneId: 'huangquan_path',
    anchor: Object.freeze({ x: 0.0, y: 0.20, z: 12.0, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -6, maxX: 6, minZ: -10, maxZ: 20 }),
  }),
  judgment_outer_court: Object.freeze({
    regionId: 'reg_05_judgment',
    zoneId: 'judgment_outer_court',
    anchor: Object.freeze({ x: 0.0, y: 0.20, z: 12.0, yaw: 3.14 }),
    bounds: Object.freeze({ minX: -12, maxX: 12, minZ: -8, maxZ: 18 }),
  }),
});

// Complete mapping for all 31 legacy estate.js zoneId values
export const LEGACY_ZONE_TO_V3 = Object.freeze({
  hall: 'inn_front_hall',
  front: 'inn_courtyard',
  dining: 'inn_dining_hall',
  parlour: 'inn_dining_hall',
  kitchen: 'inn_kitchen',
  pantry: 'inn_storage',
  lab: 'inn_apothecary',
  stair: 'inn_guest_room',
  lobby: 'inn_guest_room',
  plum: 'inn_guest_room',
  pine: 'inn_guest_room',
  rise: 'inn_player_room',
  loft: 'inn_player_room',
  office: 'inn_player_room',
  mentor: 'inn_mengpo_room',
  library: 'archive_main_hall',
  sealed: 'archive_sealed_anteroom',
  garden: 'inn_herb_garden',
  forest: 'inn_herb_garden',
  wood: 'inn_workshop',
  jade: 'inn_workshop',
  market: 'fengdu_market_street',
  herbs: 'fengdu_market_street',
  quay: 'wangchuan_main_pier',
  brook: 'wangchuan_main_pier',
  gate: 'guimen_checkpoint',
  stone: 'stone_sanctuary_ring',
  span: 'naihe_south_approach',
  bridge: 'naihe_south_approach',
  terrace: 'wangxiang_balcony',
  pavilion: 'mengpo_main_pavilion',
});

// Complete mapping for all road6 scenes (MAP00, H01..H09, A01..A21)
export const ROAD6_SCENE_TO_V3 = Object.freeze({
  MAP00: 'mortal_rain_street',
  H01: 'huangquan_path',
  H02: 'guimen_checkpoint',
  H03: 'fengdu_market_street',
  H04: 'judgment_outer_court',
  H05: 'wangchuan_main_pier',
  H06: 'stone_sanctuary_ring',
  H07: 'naihe_south_approach',
  H08: 'wangxiang_balcony',
  H09: 'mengpo_main_pavilion',
  A01: 'inn_front_hall',
  A02: 'inn_front_hall',
  A03: 'inn_front_hall',
  A04: 'inn_front_hall',
  A05: 'inn_front_hall',
  A06: 'inn_front_hall',
  A07: 'inn_front_hall',
  A08: 'inn_front_hall',
  A09: 'inn_front_hall',
  A10: 'inn_herb_garden',
  A11: 'inn_apothecary',
  A12: 'fengdu_market_street',
  A13: 'inn_apothecary',
  A14: 'inn_workshop',
  A15: 'inn_kitchen',
  A16: 'inn_front_hall',
  A17: 'inn_front_hall',
  A18: 'inn_front_hall',
  A19: 'inn_workshop',
  A20: 'inn_front_hall',
  A21: 'inn_front_hall',
});

const GROUP_C_CASES = new Set([0, 1, 4, 5, 7, 8, 11, 21, 22, 24, 25]);
const GROUP_B2_CASES = new Set([2, 3, 6, 10, 12, 13, 14, 16, 17, 23, 27]);

export const FUTURE_LOCKED_REALMS = new Set([
  'reg_01_mortal',
  'reg_02_huangquan',
  'reg_03_guimen',
  'reg_05_judgment',
  'reg_07_sansheng_stone',
  'reg_08_naihe',
  'reg_09_wangxiang',
  'reg_10_pavilion',
  'reg_12_archive',
]);

export function createDefaultWorldDiscoveryState() {
  return {
    visitedRegions: ['reg_11_inn', 'reg_11b_herbgarden'],
    unlockedFastTravel: ['reg_11_inn', 'reg_11b_herbgarden'],
    discoveredCorridors: [],
    ferriedRoutes: [],
  };
}

export function ensureWorldDiscoveryState(state) {
  const raw = state?.worldDiscovery && typeof state.worldDiscovery === 'object'
    ? state.worldDiscovery
    : null;
  const visited = new Set(Array.isArray(raw?.visitedRegions) ? raw.visitedRegions : ['reg_11_inn', 'reg_11b_herbgarden']);
  visited.add('reg_11_inn');
  visited.add('reg_11b_herbgarden');

  const unlocked = new Set(Array.isArray(raw?.unlockedFastTravel) ? raw.unlockedFastTravel : ['reg_11_inn', 'reg_11b_herbgarden']);
  unlocked.add('reg_11_inn');
  unlocked.add('reg_11b_herbgarden');
  for (const fogId of FUTURE_LOCKED_REALMS) {
    unlocked.delete(fogId);
  }

  const corridors = Array.from(new Set(Array.isArray(raw?.discoveredCorridors) ? raw.discoveredCorridors : []));
  const ferries = Array.from(new Set(Array.isArray(raw?.ferriedRoutes) ? raw.ferriedRoutes : []));

  const normalized = {
    visitedRegions: Array.from(visited),
    unlockedFastTravel: Array.from(unlocked),
    discoveredCorridors: corridors,
    ferriedRoutes: ferries,
  };
  if (state && typeof state === 'object') {
    state.worldDiscovery = normalized;
  }
  return normalized;
}

export function evaluateFastTravelEligibility(state, regionId) {
  if (!regionId || FUTURE_LOCKED_REALMS.has(regionId)) {
    return {
      allowed: false,
      reason: 'FOG_OF_WAR_LOCKED',
      requiredCorridor: null,
    };
  }
  const disc = ensureWorldDiscoveryState(state);
  if (regionId === 'reg_11_inn' || regionId === 'reg_11b_herbgarden') {
    return { allowed: true, reason: 'UNLOCKED', requiredCorridor: null };
  }
  if (regionId === 'reg_06_wangchuan') {
    const hasPath06 = disc.discoveredCorridors.includes('PATH_06') && disc.unlockedFastTravel.includes('reg_06_wangchuan');
    return {
      allowed: hasPath06,
      reason: hasPath06 ? 'UNLOCKED' : 'REQUIRES_PHYSICAL_WALK_PATH_06',
      requiredCorridor: 'PATH_06',
    };
  }
  if (regionId === 'reg_04_fengdu') {
    const hasPath05 = disc.discoveredCorridors.includes('PATH_05') && disc.unlockedFastTravel.includes('reg_04_fengdu');
    return {
      allowed: hasPath05,
      reason: hasPath05 ? 'UNLOCKED' : 'REQUIRES_PHYSICAL_WALK_AND_FERRY_PATH_05',
      requiredCorridor: 'PATH_05',
    };
  }
  const generic = disc.unlockedFastTravel.includes(regionId);
  return {
    allowed: generic,
    reason: generic ? 'UNLOCKED' : 'UNDISCOVERED_REALM',
    requiredCorridor: null,
  };
}

function resolveCaseTier(caseId) {
  const n = Number(caseId);
  if (GROUP_C_CASES.has(n)) return 'C';
  if (GROUP_B2_CASES.has(n)) return 'B2';
  return 'B1';
}

function deepClone(value) {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => deepClone(item));
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    out[k] = deepClone(v);
  }
  return out;
}

export function resolveLegacyZoneFallback(rawV1) {
  if (!rawV1 || typeof rawV1 !== 'object') return 'hall';
  if (typeof rawV1.zoneId === 'string' && Object.hasOwn(LEGACY_ZONE_TO_V3, rawV1.zoneId)) {
    return rawV1.zoneId;
  }

  // Exact estateD10/estate.js assignZone precedence
  if (rawV1.docket?.walking) {
    return rawV1.docket.task === 'depart' ? 'bridge' : 'gate';
  }
  if (rawV1.naming) {
    return 'hall';
  }
  const lesson = rawV1.lesson ?? 0;
  if (lesson < 2) {
    return 'quay';
  }
  if (lesson === 2) {
    return 'hall';
  }

  const p = rawV1.pos || { x: 0, z: 0 };
  const x = Number.isFinite(p.x) ? p.x : 0;
  const z = Number.isFinite(p.z) ? p.z : 0;

  if (z >= 5 && x < -2) return 'bridge';
  if (z >= 5 && x > 2) return 'gate';
  if (z >= 5) return 'quay';
  if (x < -6 && z < -3.4) {
    return z < -8 && rawV1.rooms?.[1]?.open ? 'pine' : 'plum';
  }
  if (x < -6) return 'garden';
  if (x > 6) return 'market';
  if (z < -6) return 'office';
  if (z < -3 && x < -2) return 'kitchen';
  if (Math.abs(z) < 1.51 || (z < -3 && Math.abs(x) < 2)) return 'dining';
  return 'hall';
}

export function isSafeAnchorWalkable(regionId, zoneId, pos) {
  if (!pos || ![pos.x, pos.y, pos.z].every(Number.isFinite)) return false;
  const entry = REGION_SAFE_ANCHORS[zoneId];
  if (!entry) return false;
  if (regionId && entry.regionId !== regionId) return false;
  const { minX, maxX, minZ, maxZ } = entry.bounds;
  return pos.x >= minX && pos.x <= maxX && pos.z >= minZ && pos.z <= maxZ;
}

export function isTestHarnessActive() {
  // Node unit tests (including mock-DOM suites that assign globalThis.window without location)
  if (typeof process !== 'undefined' && Boolean(process.versions?.node)) return true;
  if (typeof window === 'undefined') return true;
  const host = String(window.location?.hostname || '');
  const isLocalDev = host === '127.0.0.1' || host === 'localhost';
  return Boolean(isLocalDev && window.__V3_TEST_HARNESS__ === true);
}

export const FRESH_PROFILE_DEFAULTS = Object.freeze({
  economy: Object.freeze({
    underworldCoin: 200,
    merit: 12,
    spiritStone: 4,
    materials: Object.freeze({
      agedTimber: 24,
      bluestone: 16,
      celadonTile: 12,
      spiritSilk: 10,
    }),
  }),
  innEstate: Object.freeze({
    compoundStage: 1,
    reputationScore: 0,
    guestCapacity: 2,
    diningTableCount: 2,
    unlockedRecipes: Object.freeze(['soup_oblivion', 'soup_spirit_ginger']),
    inventory: Object.freeze({
      nguyet_lien: 3,
      lien_tam: 3,
      vu_diep: 2,
      le_bi_ngan: 2,
      nuoc_lang: 4,
      gung_am: 3,
      seed_nguyet_lien: 4,
      seed_le_bi_ngan: 3,
      seed_lien_tam: 3,
    }),
    tables: Object.freeze([
      Object.freeze({
        tableId: 'table_west_window_01',
        zoneId: 'inn_dining_hall',
        position: Object.freeze({ x: -24.2, y: 0.35, z: 5.0 }),
        isRiverView: true,
        occupantNpcId: 't3_LieuNuong',
        orderSpec: Object.freeze({
          dishId: 'soup_wangchuan_lotus',
          targetCoord: Object.freeze({ x: -0.35, y: 0.40, radius: 0.38 }),
        }),
        servedDish: null,
      }),
      Object.freeze({
        tableId: 'table_west_window_02',
        zoneId: 'inn_dining_hall',
        position: Object.freeze({ x: -24.2, y: 0.35, z: 8.5 }),
        isRiverView: true,
        occupantNpcId: 't3_ThoiHanh',
        orderSpec: Object.freeze({
          dishId: 'soup_spirit_ginger',
          targetCoord: Object.freeze({ x: 0.30, y: -0.20, radius: 0.40 }),
        }),
        servedDish: null,
      }),
      Object.freeze({
        tableId: 'table_dining_center_01',
        zoneId: 'inn_dining_hall',
        position: Object.freeze({ x: -18.0, y: 0.35, z: 2.5 }),
        isRiverView: false,
        occupantNpcId: null,
        orderSpec: null,
        servedDish: null,
      }),
      Object.freeze({
        tableId: 'table_dining_center_02',
        zoneId: 'inn_dining_hall',
        position: Object.freeze({ x: -18.0, y: 0.35, z: 7.5 }),
        isRiverView: false,
        occupantNpcId: null,
        orderSpec: null,
        servedDish: null,
      }),
    ]),
    propertyStore: Object.freeze([]),
    propertyItems: Object.freeze([]),
    gardenPlots: Object.freeze([]),
    activeConstructions: Object.freeze([]),
    completedConstructionIds: Object.freeze([]),
    zones: Object.freeze({}),
    gifts: Object.freeze({}),
    hiredStaff: Object.freeze([]),
  }),
  sevenDayDocket: Object.freeze({
    guests: Object.freeze({}),
    archive: Object.freeze({}),
    pendingSettlements: Object.freeze([]),
  }),
});

export function createFreshV3(options = {}) {
  const locale = options.locale || 'vi';
  const saveSlot = options.saveSlot || 'auto';
  const savedAt = options.savedAt || new Date().toISOString();
  const spawn = REGION_SAFE_ANCHORS.inn_front_hall;

  return {
    schemaVersion: 3,
    migratedFrom: null,
    meta: {
      saveSlot,
      savedAt,
      locale,
      day: 1,
      minutes: 420,
      activeRegionId: spawn.regionId,
      activeZoneId: spawn.zoneId,
      playerPos: { ...spawn.anchor },
      road6Merged: false,
    },
    economy: deepClone(FRESH_PROFILE_DEFAULTS.economy),
    innEstate: deepClone(FRESH_PROFILE_DEFAULTS.innEstate),
    sevenDayDocket: deepClone(FRESH_PROFILE_DEFAULTS.sevenDayDocket),
    soulCaseFiles: {},
    playerAgency: {
      requests: {},
      npcRelationships: {},
    },
    innerMonologueState: {
      seenOnceTriggers: [],
      firedStateChangeKeys: [],
      pendingMilestoneQueue: [],
      regionVisitCounts: {},
      zoneLastSpokenAtSec: {},
      lastTriggeredAtSec: 0,
    },
    storyContinuity: {
      worldFactsKnownByPlayer: [],
      npcKnowledgeMap: {},
      itemCustody: {},
      completedEvents: [],
    },
    worldDiscovery: createDefaultWorldDiscoveryState(),
    mainMysteryQuarantine: createDefaultQuarantineState(),
  };
}

export function createOfflineTestSaveV3(options = {}) {
  const state = createFreshV3(options);
  state.economy.underworldCoin = 36;
  return state;
}

export function backfillV3State(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || parsed.schemaVersion !== 3) {
    return null;
  }

  const spawn = REGION_SAFE_ANCHORS.inn_front_hall;
  if (!parsed.meta || typeof parsed.meta !== 'object') parsed.meta = {};
  if (typeof parsed.meta.locale !== 'string') parsed.meta.locale = 'vi';
  if (!Number.isFinite(parsed.meta.day)) parsed.meta.day = 1;
  if (!Number.isFinite(parsed.meta.minutes)) parsed.meta.minutes = 420;
  if (!parsed.meta.activeRegionId) parsed.meta.activeRegionId = spawn.regionId;
  if (!parsed.meta.activeZoneId) parsed.meta.activeZoneId = spawn.zoneId;
  if (!parsed.meta.playerPos || typeof parsed.meta.playerPos !== 'object') {
    parsed.meta.playerPos = { ...spawn.anchor };
  }

  if (!parsed.economy || typeof parsed.economy !== 'object') parsed.economy = {};
  if (!Number.isFinite(parsed.economy.underworldCoin)) {
    parsed.economy.underworldCoin = FRESH_PROFILE_DEFAULTS.economy.underworldCoin;
  }
  if (!Number.isFinite(parsed.economy.merit)) parsed.economy.merit = 0;
  if (!Number.isFinite(parsed.economy.spiritStone)) parsed.economy.spiritStone = 0;
  if (!parsed.economy.materials || typeof parsed.economy.materials !== 'object') {
    parsed.economy.materials = {
      agedTimber: 0,
      bluestone: 0,
      celadonTile: 0,
      spiritSilk: 0,
    };
  } else {
    for (const k of ['agedTimber', 'bluestone', 'celadonTile', 'spiritSilk']) {
      if (!Number.isFinite(parsed.economy.materials[k])) {
        parsed.economy.materials[k] = 0;
      }
    }
  }

  if (!parsed.innEstate || typeof parsed.innEstate !== 'object') parsed.innEstate = {};
  const est = parsed.innEstate;
  if (!Number.isFinite(est.compoundStage)) est.compoundStage = FRESH_PROFILE_DEFAULTS.innEstate.compoundStage;
  if (!Number.isFinite(est.reputationScore)) est.reputationScore = 0;
  if (!Number.isFinite(est.guestCapacity)) est.guestCapacity = FRESH_PROFILE_DEFAULTS.innEstate.guestCapacity;
  if (!Number.isFinite(est.diningTableCount)) est.diningTableCount = FRESH_PROFILE_DEFAULTS.innEstate.diningTableCount;
  if (!Array.isArray(est.unlockedRecipes)) {
    est.unlockedRecipes = deepClone(FRESH_PROFILE_DEFAULTS.innEstate.unlockedRecipes);
  }
  if (!est.inventory || typeof est.inventory !== 'object' || Array.isArray(est.inventory)) {
    est.inventory = deepClone(FRESH_PROFILE_DEFAULTS.innEstate.inventory);
  }
  if (!Array.isArray(est.tables)) {
    est.tables = deepClone(FRESH_PROFILE_DEFAULTS.innEstate.tables);
  }
  if (!Array.isArray(est.propertyStore)) est.propertyStore = [];
  if (!Array.isArray(est.propertyItems)) est.propertyItems = [];
  if (!Array.isArray(est.gardenPlots)) est.gardenPlots = [];
  if (!Array.isArray(est.activeConstructions)) est.activeConstructions = [];
  if (!Array.isArray(est.completedConstructionIds)) est.completedConstructionIds = [];
  if (!est.zones || typeof est.zones !== 'object' || Array.isArray(est.zones)) est.zones = {};
  if (!est.gifts || typeof est.gifts !== 'object' || Array.isArray(est.gifts)) est.gifts = {};
  if (!Array.isArray(est.hiredStaff)) est.hiredStaff = [];

  if (!parsed.sevenDayDocket || typeof parsed.sevenDayDocket !== 'object') {
    parsed.sevenDayDocket = {};
  }
  if (!parsed.sevenDayDocket.guests || typeof parsed.sevenDayDocket.guests !== 'object') {
    parsed.sevenDayDocket.guests = {};
  }
  if (!parsed.sevenDayDocket.archive || typeof parsed.sevenDayDocket.archive !== 'object') {
    parsed.sevenDayDocket.archive = {};
  }
  if (!Array.isArray(parsed.sevenDayDocket.pendingSettlements)) {
    parsed.sevenDayDocket.pendingSettlements = [];
  }

  if (!parsed.soulCaseFiles || typeof parsed.soulCaseFiles !== 'object') parsed.soulCaseFiles = {};
  if (!parsed.playerAgency || typeof parsed.playerAgency !== 'object') {
    parsed.playerAgency = { requests: {}, npcRelationships: {} };
  }
  if (!parsed.innerMonologueState || typeof parsed.innerMonologueState !== 'object') {
    parsed.innerMonologueState = {
      seenOnceTriggers: [],
      firedStateChangeKeys: [],
      pendingMilestoneQueue: [],
      regionVisitCounts: {},
      zoneLastSpokenAtSec: {},
      lastTriggeredAtSec: 0,
    };
  }
  if (!parsed.storyContinuity || typeof parsed.storyContinuity !== 'object') {
    parsed.storyContinuity = {
      worldFactsKnownByPlayer: [],
      npcKnowledgeMap: {},
      itemCustody: {},
      completedEvents: [],
    };
  }

  parsed.mainMysteryQuarantine = enforceQuarantineState(parsed.mainMysteryQuarantine);
  ensureWorldDiscoveryState(parsed);
  return parsed;
}

export function migrateV1toV3(rawV1, rawRoad6 = null, options = {}) {
  if (!rawV1 && !rawRoad6) {
    return createFreshV3(options);
  }

  const locale = options.locale || 'vi';
  const saveSlot = options.saveSlot || 'auto';
  const savedAt = options.savedAt || new Date().toISOString();

  // Resolve target region/zone/SafeAnchor
  let targetZoneKey = 'inn_front_hall';
  if (rawV1) {
    const legacyZone = resolveLegacyZoneFallback(rawV1);
    targetZoneKey = LEGACY_ZONE_TO_V3[legacyZone] || 'inn_front_hall';
  } else if (rawRoad6) {
    const sceneId = rawRoad6.trip?.scene || rawRoad6.scene || 'MAP00';
    targetZoneKey = ROAD6_SCENE_TO_V3[sceneId] || 'mortal_rain_street';
  }

  const anchorInfo = REGION_SAFE_ANCHORS[targetZoneKey] || REGION_SAFE_ANCHORS.inn_front_hall;

  if (!rawV1 && rawRoad6) {
    // road6-only save
    const trip = rawRoad6.trip || {};
    const quarantine = enforceQuarantineState(null);
    return {
      schemaVersion: 3,
      migratedFrom: 1,
      meta: {
        saveSlot,
        savedAt,
        locale,
        day: 1,
        minutes: 420,
        activeRegionId: anchorInfo.regionId,
        activeZoneId: anchorInfo.zoneId,
        playerPos: { ...anchorInfo.anchor },
        road6Merged: true,
        sourceRoad6Scene: rawRoad6.trip?.scene || rawRoad6.scene || 'MAP00',
        avatar: Number.isInteger(rawRoad6.avatar) ? rawRoad6.avatar : 0,
      },
      economy: {
        underworldCoin: Number.isFinite(trip.coins) ? trip.coins : 0,
        merit: Number.isFinite(trip.merit) ? trip.merit : 0,
        spiritStone: Number.isFinite(trip.stone) ? trip.stone : 0,
        materials: {
          agedTimber: 0,
          bluestone: 0,
          celadonTile: 0,
          spiritSilk: 0,
        },
      },
      innEstate: {
        compoundStage: 1,
        reputationScore: 0,
        guestCapacity: FRESH_PROFILE_DEFAULTS.innEstate.guestCapacity,
        diningTableCount: FRESH_PROFILE_DEFAULTS.innEstate.diningTableCount,
        unlockedRecipes: deepClone(FRESH_PROFILE_DEFAULTS.innEstate.unlockedRecipes),
        inventory: deepClone(FRESH_PROFILE_DEFAULTS.innEstate.inventory),
        tables: deepClone(FRESH_PROFILE_DEFAULTS.innEstate.tables),
        zones: {},
        activeConstructions: [],
        completedConstructionIds: [],
        gardenPlots: [null, null],
        propertyItems: [],
        propertyStore: [],
        gifts: {},
        hiredStaff: [],
      },
      sevenDayDocket: {
        guests: {},
        archive: {},
        pendingSettlements: [],
      },
      soulCaseFiles: {},
      playerAgency: {
        requests: {},
        npcRelationships: {},
      },
      innerMonologueState: {
        seenOnceTriggers: [],
        firedStateChangeKeys: [],
        pendingMilestoneQueue: [],
        regionVisitCounts: {
          [anchorInfo.regionId]: 1,
        },
        zoneLastSpokenAtSec: {},
        lastTriggeredAtSec: 0,
      },
      storyContinuity: {
        worldFactsKnownByPlayer: [],
        npcKnowledgeMap: {},
        itemCustody: {},
        completedEvents: [],
      },
      worldDiscovery: createDefaultWorldDiscoveryState(),
      mainMysteryQuarantine: quarantine,
    };
  }

  // rawV1 is authoritative when present
  const v1 = rawV1;
  const prop = v1.property && typeof v1.property === 'object' ? v1.property : {};

  // Economy (never double-count rawRoad6 currency when rawV1 is present)
  const economy = {
    underworldCoin: Number.isFinite(v1.coin) ? v1.coin : 0,
    merit: Number.isFinite(v1.lotus) ? v1.lotus : 0,
    spiritStone: Number.isFinite(v1.stone) ? v1.stone : 0,
    materials: {
      agedTimber: Number.isFinite(prop.boards) ? prop.boards : 0,
      bluestone: 0,
      celadonTile: 0,
      spiritSilk: Number.isFinite(prop.silk) ? prop.silk : 0,
    },
  };

  // Inn Estate
  const zonesState = {};
  if (Array.isArray(v1.rooms)) {
    for (const room of v1.rooms) {
      if (room && room.zone) {
        const mappedZone = LEGACY_ZONE_TO_V3[room.zone] || room.zone;
        zonesState[mappedZone] = {
          legacyZone: room.zone,
          open: Boolean(room.open),
          tenant: room.tenant ?? null,
        };
      }
    }
  }

  const gardenPlots = Array.isArray(v1.beds)
    ? v1.beds.slice(0, 2).map((bed) => (bed ? deepClone(bed) : null))
    : [null, null];
  while (gardenPlots.length < 2) gardenPlots.push(null);

  const gifts = {};
  if (v1.gifts && typeof v1.gifts === 'object') {
    for (const [k, val] of Object.entries(v1.gifts)) {
      gifts[k] = deepClone(val);
    }
  }

  const hiredStaff = [];
  if (v1.helper) {
    hiredStaff.push('Mẫn Tín');
  }

  const stageFromRooms = v1.rooms?.[1]?.open ? 2 : 1;
  const innEstate = {
    compoundStage: v1.extraTable && stageFromRooms >= 2 ? 2 : stageFromRooms,
    reputationScore: Number.isFinite(v1.served) ? v1.served : 0,
    guestCapacity: FRESH_PROFILE_DEFAULTS.innEstate.guestCapacity,
    diningTableCount: FRESH_PROFILE_DEFAULTS.innEstate.diningTableCount,
    unlockedRecipes: deepClone(FRESH_PROFILE_DEFAULTS.innEstate.unlockedRecipes),
    inventory: deepClone(FRESH_PROFILE_DEFAULTS.innEstate.inventory),
    tables: deepClone(FRESH_PROFILE_DEFAULTS.innEstate.tables),
    zones: zonesState,
    activeConstructions: Array.isArray(prop.orders) ? deepClone(prop.orders) : [],
    completedConstructionIds: [],
    gardenPlots,
    propertyItems: Array.isArray(prop.items) ? deepClone(prop.items) : [],
    propertyStore: Array.isArray(prop.store) ? deepClone(prop.store) : [],
    gifts,
    hiredStaff,
  };

  // Seven-day docket
  const docket = v1.docket && typeof v1.docket === 'object' ? v1.docket : {};
  const sevenDayDocket = {
    guests: docket.guests && typeof docket.guests === 'object' ? deepClone(docket.guests) : {},
    archive: docket.archive && typeof docket.archive === 'object' ? deepClone(docket.archive) : {},
    pendingSettlements: [],
  };

  // Soul Case Files (story[1..31]) with Article II.2.3 sanitization
  const soulCaseFiles = {};
  const worldFactsKnownByPlayer = [];
  if (v1.story && typeof v1.story === 'object') {
    for (const [rawId, entry] of Object.entries(v1.story)) {
      if (!entry || typeof entry !== 'object') continue;
      const caseId = Number(rawId);
      const isQuarantined = QUARANTINE_CASE_IDS.includes(caseId);
      const rawFacts = Array.isArray(entry.facts) ? entry.facts : [];
      const sanitizedFacts = sanitizeQuarantineCaseFacts(caseId, rawFacts);
      const rawSeen = Array.isArray(entry.seen) ? entry.seen : [];
      const sanitizedSeen = rawSeen.filter((s) => !containsForbiddenFactPhrase(String(s)));

      const cleanedEntry = {
        caseId: Number.isFinite(caseId) ? caseId : rawId,
        tier: resolveCaseTier(caseId),
        status: entry.end ? 'RESOLVED' : 'ACTIVE',
        branch: entry.branch ?? null,
        closedDay: entry.closedDay ?? null,
        clues: sanitizedSeen,
        facts: sanitizedFacts,
        resolutionSummary:
          typeof entry.end === 'string' && !containsForbiddenFactPhrase(entry.end)
            ? entry.end
            : (entry.end ? ARCHIVE_KEEPER_FRAUD_FACT : null),
        quarantineArc: isQuarantined ? 'world_story_archive_fraud' : null,
      };
      // Note: crossChecked is deliberately omitted/stripped per Article II.2.3
      soulCaseFiles[String(rawId)] = cleanedEntry;

      for (const fact of sanitizedFacts) {
        if (typeof fact === 'string' && !worldFactsKnownByPlayer.includes(fact)) {
          worldFactsKnownByPlayer.push(fact);
        }
      }
    }
  }

  // Player agency & NPC relationships
  const npcRelationships = {};
  if (v1.familiar && typeof v1.familiar === 'object') {
    for (const [npcKey, rel] of Object.entries(v1.familiar)) {
      npcRelationships[npcKey] = deepClone(rel);
    }
  }

  // Inner Monologue regionVisitCounts from seen zones
  const regionVisitCounts = {};
  if (v1.seen && typeof v1.seen === 'object') {
    for (const [legacyZone, visited] of Object.entries(v1.seen)) {
      if (!visited) continue;
      const mappedZoneKey = LEGACY_ZONE_TO_V3[legacyZone];
      const regId = mappedZoneKey
        ? REGION_SAFE_ANCHORS[mappedZoneKey]?.regionId
        : null;
      if (regId) {
        regionVisitCounts[regId] = (regionVisitCounts[regId] || 0) + 1;
      }
    }
  }
  if (!regionVisitCounts[anchorInfo.regionId]) {
    regionVisitCounts[anchorInfo.regionId] = 1;
  }

  const quarantine = enforceQuarantineState(null);

  return {
    schemaVersion: 3,
    migratedFrom: 1,
    meta: {
      saveSlot,
      savedAt,
      locale,
      day: Number.isFinite(v1.day) && v1.day >= 1 ? v1.day : 1,
      minutes: Number.isFinite(v1.minutes) ? v1.minutes : 420,
      activeRegionId: anchorInfo.regionId,
      activeZoneId: anchorInfo.zoneId,
      playerPos: { ...anchorInfo.anchor },
      road6Merged: Boolean(rawRoad6),
      assistantName: typeof v1.name === 'string' ? v1.name : '',
      avatar: Number.isInteger(v1.avatar) ? v1.avatar : 0,
      recipesLearned: Array.isArray(v1.recipesLearned) ? [...v1.recipesLearned] : [],
    },
    economy,
    innEstate,
    sevenDayDocket,
    soulCaseFiles,
    playerAgency: {
      requests: {},
      npcRelationships,
    },
    innerMonologueState: {
      seenOnceTriggers: [],
      firedStateChangeKeys: [],
      pendingMilestoneQueue: [],
      regionVisitCounts,
      zoneLastSpokenAtSec: {},
      lastTriggeredAtSec: 0,
    },
    storyContinuity: {
      worldFactsKnownByPlayer,
      npcKnowledgeMap: {},
      itemCustody: {},
      completedEvents: [],
    },
    worldDiscovery: {
      visitedRegions: Array.from(new Set(['reg_11_inn', 'reg_11b_herbgarden', ...Object.keys(regionVisitCounts)])),
      unlockedFastTravel: [
        'reg_11_inn',
        'reg_11b_herbgarden',
        ...(regionVisitCounts.reg_06_wangchuan ? ['reg_06_wangchuan'] : []),
        ...(regionVisitCounts.reg_04_fengdu ? ['reg_04_fengdu'] : []),
      ],
      discoveredCorridors: [
        ...(regionVisitCounts.reg_06_wangchuan ? ['PATH_06'] : []),
        ...(regionVisitCounts.reg_04_fengdu ? ['PATH_05'] : []),
      ],
      ferriedRoutes: regionVisitCounts.reg_04_fengdu ? ['old_pier_to_fengdu'] : [],
    },
    mainMysteryQuarantine: quarantine,
  };
}

export class SaveStoreV3 {
  constructor(storage = null) {
    this.storage = storage || (typeof globalThis !== 'undefined' ? globalThis.localStorage || null : null);
  }

  read(slot = 'auto') {
    if (!this.storage) return null;
    try {
      const raw = this.storage.getItem(V3_SAVE_PREFIX + slot);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return backfillV3State(parsed);
    } catch {
      return null;
    }
  }

  getDiscoveryState(slot = 'auto') {
    const state = this.read(slot) || createFreshV3({ saveSlot: slot });
    return ensureWorldDiscoveryState(state);
  }

  isFastTravelUnlocked(regionId, slot = 'auto') {
    const state = this.read(slot) || createFreshV3({ saveSlot: slot });
    return evaluateFastTravelEligibility(state, regionId).allowed;
  }

  checkFastTravel(regionId, slot = 'auto') {
    const state = this.read(slot) || createFreshV3({ saveSlot: slot });
    return evaluateFastTravelEligibility(state, regionId);
  }

  recordCorridorTraversal(corridorId, targetRegionId = null, { viaFerry = false, ferryRouteId = null, slot = 'auto' } = {}) {
    const state = this.read(slot) || createFreshV3({ saveSlot: slot });
    const disc = ensureWorldDiscoveryState(state);
    if (corridorId && !disc.discoveredCorridors.includes(corridorId)) {
      disc.discoveredCorridors.push(corridorId);
    }
    if (viaFerry && ferryRouteId && !disc.ferriedRoutes.includes(ferryRouteId)) {
      disc.ferriedRoutes.push(ferryRouteId);
    }
    if (targetRegionId) {
      if (!disc.visitedRegions.includes(targetRegionId)) {
        disc.visitedRegions.push(targetRegionId);
      }
      if (!FUTURE_LOCKED_REALMS.has(targetRegionId) && !disc.unlockedFastTravel.includes(targetRegionId)) {
        disc.unlockedFastTravel.push(targetRegionId);
      }
      state.meta.activeRegionId = targetRegionId;
    }
    this.write(state, slot);
    return disc;
  }

  recordFerryRide(routeId, { slot = 'auto' } = {}) {
    const state = this.read(slot) || createFreshV3({ saveSlot: slot });
    const disc = ensureWorldDiscoveryState(state);
    if (routeId && !disc.ferriedRoutes.includes(routeId)) {
      disc.ferriedRoutes.push(routeId);
    }
    if (!disc.visitedRegions.includes('reg_06_wangchuan')) {
      disc.visitedRegions.push('reg_06_wangchuan');
    }
    this.write(state, slot);
    return disc;
  }

  write(state, slot = 'auto') {
    if (!this.storage || !state || state.schemaVersion !== 3) return false;
    try {
      const safeState = {
        ...state,
        mainMysteryQuarantine: enforceQuarantineState(state.mainMysteryQuarantine),
        meta: {
          ...(state.meta || {}),
          saveSlot: slot,
          savedAt: new Date().toISOString(),
        },
      };
      this.storage.setItem(V3_SAVE_PREFIX + slot, JSON.stringify(safeState));
      return true;
    } catch {
      return false;
    }
  }

  static migrateFromStorage(storage = globalThis.localStorage, options = {}) {
    if (!storage) return null;

    const slot = options.saveSlot || 'auto';
    const existingV3 = (() => {
      try {
        const raw = storage.getItem(V3_SAVE_PREFIX + slot);
        return raw ? backfillV3State(JSON.parse(raw)) : null;
      } catch {
        return null;
      }
    })();

    if (existingV3 && existingV3.schemaVersion === 3 && !options.force) {
      return existingV3;
    }

    let rawV1Str = null;
    let rawRoad6Str = null;
    try {
      rawV1Str = storage.getItem(V1_AUTO_KEY);
      rawRoad6Str = storage.getItem(V1_ROAD6_KEY);
    } catch {
      return null;
    }

    if (!rawV1Str && !rawRoad6Str) {
      return null;
    }

    let rawV1 = null;
    let rawRoad6 = null;
    try {
      if (rawV1Str) {
        const p = JSON.parse(rawV1Str);
        rawV1 = p && typeof p === 'object' && !Array.isArray(p) ? p : null;
      }
    } catch {
      rawV1 = null;
    }
    try {
      if (rawRoad6Str) {
        const p = JSON.parse(rawRoad6Str);
        rawRoad6 = p && typeof p === 'object' && !Array.isArray(p) ? p : null;
      }
    } catch {
      rawRoad6 = null;
    }

    if (!rawV1 && !rawRoad6) return null;

    // Write read-only backups once if absent; never modify or delete original V1 keys
    if (rawV1 && rawV1Str && !storage.getItem(V1_BACKUP_KEY)) {
      storage.setItem(V1_BACKUP_KEY, rawV1Str);
    }
    if (rawRoad6 && rawRoad6Str && !storage.getItem(V1_ROAD6_BACKUP_KEY)) {
      storage.setItem(V1_ROAD6_BACKUP_KEY, rawRoad6Str);
    }

    const migrated = migrateV1toV3(rawV1, rawRoad6, options);
    const store = new SaveStoreV3(storage);
    store.write(migrated, slot);
    return migrated;
  }
}
