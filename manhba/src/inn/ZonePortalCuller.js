/**
 * ZonePortalCuller
 * Portal / PVS visibility culler for the 16-zone Tam Sinh Quan compound.
 * Keeps active zone, adjacent portals, courtyard, and Ta Canh river backdrop visible,
 * while culling interior zones occluded behind multiple wall layers.
 * Supports forcedZoneIds so Floor 2 renovation targets and river backdrops stay visible
 * regardless of player location.
 */

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/inn/ZonePortalCuller',
  phase: 'VS-M3',
  responsibility: 'Zone-based PVS and portal visibility culling with renovation override support',
});

const DEFAULT_PVS_MAP = Object.freeze({
  inn_front_hall: ['inn_front_hall', 'inn_courtyard', 'inn_dining_hall', 'inn_guest_room', 'river_backdrop'],
  inn_guest_room: ['inn_guest_room', 'inn_courtyard', 'inn_front_hall', 'inn_staff_room'],
  inn_upper_room: ['inn_upper_room', 'inn_courtyard', 'inn_dining_hall', 'inn_player_room', 'river_backdrop'],
  inn_dining_hall: ['inn_dining_hall', 'inn_courtyard', 'inn_front_hall', 'inn_kitchen', 'inn_upper_room', 'river_backdrop'],
  inn_kitchen: ['inn_kitchen', 'inn_dining_hall', 'inn_storage', 'inn_apothecary', 'inn_courtyard'],
  inn_storage: ['inn_storage', 'inn_kitchen', 'inn_apothecary', 'inn_workshop'],
  inn_apothecary: ['inn_apothecary', 'inn_kitchen', 'inn_storage', 'inn_workshop', 'inn_courtyard'],
  inn_player_room: ['inn_player_room', 'inn_courtyard', 'inn_mengpo_room', 'inn_upper_room', 'inn_archive'],
  inn_mengpo_room: ['inn_mengpo_room', 'inn_player_room', 'inn_archive', 'inn_courtyard'],
  inn_herb_garden: ['inn_herb_garden', 'inn_courtyard', 'inn_archive', 'inn_workshop', 'inn_laundry', 'river_backdrop'],
  inn_courtyard: [
    'inn_courtyard',
    'inn_front_hall',
    'inn_guest_room',
    'inn_upper_room',
    'inn_dining_hall',
    'inn_kitchen',
    'inn_player_room',
    'inn_mengpo_room',
    'inn_herb_garden',
    'inn_staff_room',
    'inn_archive',
    'inn_workshop',
    'river_backdrop',
  ],
  inn_staff_room: ['inn_staff_room', 'inn_guest_room', 'inn_laundry', 'inn_courtyard'],
  inn_laundry: ['inn_laundry', 'inn_staff_room', 'inn_herb_garden', 'inn_archive'],
  inn_archive: ['inn_archive', 'inn_courtyard', 'inn_mengpo_room', 'inn_player_room', 'inn_herb_garden'],
  inn_workshop: ['inn_workshop', 'inn_apothecary', 'inn_storage', 'inn_herb_garden', 'inn_courtyard'],
  inn_sealed_room: ['inn_sealed_room', 'inn_archive'],
});

const EMPTY_OPTIONS = Object.freeze({});

export class ZonePortalCuller {
  constructor({ zoneGroups = null, pvsMap = null, camera = null } = {}) {
    this.camera = camera;
    this.zones = new Map();
    this._zoneEntries = [];
    this.pvsMap = new Map();
    this._pvsLists = new Map();

    for (const [k, list] of Object.entries(DEFAULT_PVS_MAP)) {
      this.setPvs(k, list);
    }

    if (pvsMap) {
      const entries = pvsMap instanceof Map ? pvsMap.entries() : Object.entries(pvsMap);
      for (const [k, list] of entries) {
        this.setPvs(k, list);
      }
    }

    if (zoneGroups) {
      const entries = zoneGroups instanceof Map ? zoneGroups.entries() : Object.entries(zoneGroups);
      for (const [zoneId, entry] of entries) {
        if (entry && entry.group) {
          this.registerZone(zoneId, entry.group, entry.bounds || null);
        } else {
          this.registerZone(zoneId, entry, entry?.userData?.bounds || null);
        }
      }
    }

    this._activeZoneId = 'inn_courtyard';
    this._visibleSet = new Set();
    this._visibleZones = [];
    this._culledZones = [];
  }

  registerZone(zoneId, group, bounds = null) {
    if (!zoneId || !group) return;
    const resolvedBounds = bounds || group.userData?.bounds || null;
    const existing = this.zones.get(zoneId);
    if (existing) {
      existing.group = group;
      existing.bounds = resolvedBounds;
      return;
    }
    const entry = {
      zoneId,
      group,
      bounds: resolvedBounds,
    };
    this.zones.set(zoneId, entry);
    this._zoneEntries.push(entry);
  }

  setPvs(zoneId, visibleZoneIds) {
    if (!zoneId) return;
    const arr = Array.isArray(visibleZoneIds) ? visibleZoneIds.slice() : [];
    this.pvsMap.set(zoneId, new Set(arr));
    this._pvsLists.set(zoneId, arr);
  }

  getActiveZoneId() {
    return this._activeZoneId;
  }

  findZoneAt(pos) {
    if (!pos) return this._activeZoneId;
    const x = Number(pos.x) || 0;
    const y = Number(pos.y) || 0;
    const z = Number(pos.z) || 0;

    let bestZone = null;
    let bestScore = Infinity;
    const entries = this._zoneEntries;
    const len = entries.length;

    for (let i = 0; i < len; i++) {
      const entry = entries[i];
      const b = entry.bounds;
      if (!b) continue;
      if (
        x >= b.minX - 0.15 &&
        x <= b.maxX + 0.15 &&
        z >= b.minZ - 0.15 &&
        z <= b.maxZ + 0.15 &&
        y >= b.minY - 0.6 &&
        y <= b.maxY + 0.6
      ) {
        const cx = (b.minX + b.maxX) * 0.5;
        const cz = (b.minZ + b.maxZ) * 0.5;
        const distSq = (x - cx) * (x - cx) + (z - cz) * (z - cz) + Math.abs(y - b.minY) * 4;
        if (distSq < bestScore) {
          bestScore = distSq;
          bestZone = entry.zoneId;
        }
      }
    }

    if (bestZone) {
      return bestZone;
    }

    for (let i = 0; i < len; i++) {
      const entry = entries[i];
      const b = entry.bounds;
      if (!b) continue;
      const cx = (b.minX + b.maxX) * 0.5;
      const cz = (b.minZ + b.maxZ) * 0.5;
      const dy = Math.abs(y - b.minY);
      const distSq = (x - cx) * (x - cx) + (z - cz) * (z - cz) + dy * dy * 4;
      if (distSq < bestScore) {
        bestScore = distSq;
        bestZone = entry.zoneId;
      }
    }

    return bestZone || this._activeZoneId;
  }

  isZoneVisible(zoneId) {
    return this._visibleSet.has(zoneId);
  }

  resolveZoneAt(pos) {
    const found = this.findZoneAt(pos);
    if (found) {
      this._activeZoneId = found;
    }
    return this._activeZoneId;
  }

  update(playerPos, camera = null, options = EMPTY_OPTIONS) {
    if (camera) {
      this.camera = camera;
    }

    const isBoolOpt = typeof options === 'boolean';
    const opts = isBoolOpt ? EMPTY_OPTIONS : (options || EMPTY_OPTIONS);
    const forceAllVisible = isBoolOpt ? options : Boolean(opts.forceAllVisible);
    const forcedZoneIds = !isBoolOpt && Array.isArray(opts.forcedZoneIds) ? opts.forcedZoneIds : null;
    const includeStats = !isBoolOpt && opts.includeStats === false ? false : true;

    const activeZoneId = this.resolveZoneAt(playerPos);
    const pvsList = this._pvsLists.get(activeZoneId);

    const visibleSet = this._visibleSet;
    visibleSet.clear();
    if (pvsList) {
      for (let i = 0; i < pvsList.length; i++) {
        visibleSet.add(pvsList[i]);
      }
    } else {
      visibleSet.add(activeZoneId);
      visibleSet.add('inn_courtyard');
      visibleSet.add('river_backdrop');
    }

    visibleSet.add(activeZoneId);
    let hasForced = false;
    if (forcedZoneIds) {
      for (let i = 0; i < forcedZoneIds.length; i++) {
        if (forcedZoneIds[i]) {
          visibleSet.add(forcedZoneIds[i]);
          hasForced = true;
        }
      }
    }
    // Keep Ta Canh river backdrop visible whenever any forced zone or Ta Canh zone is visible
    if (hasForced || visibleSet.has('inn_dining_hall') || visibleSet.has('inn_upper_room')) {
      visibleSet.add('river_backdrop');
    }

    const entries = this._zoneEntries;
    const len = entries.length;
    for (let i = 0; i < len; i++) {
      const entry = entries[i];
      const shouldShow = forceAllVisible || visibleSet.has(entry.zoneId);
      if (entry.group && entry.group.visible !== shouldShow) {
        entry.group.visible = shouldShow;
      }
    }

    return includeStats ? this.getStats() : activeZoneId;
  }

  getStats() {
    this._visibleZones.length = 0;
    this._culledZones.length = 0;
    const entries = this._zoneEntries;
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const isVis = entry.group ? Boolean(entry.group.visible) : this._visibleSet.has(entry.zoneId);
      if (isVis) {
        this._visibleZones.push(entry.zoneId);
      } else {
        this._culledZones.push(entry.zoneId);
      }
    }
    return {
      activeZoneId: this._activeZoneId,
      visibleZones: [...this._visibleZones],
      culledZones: [...this._culledZones],
    };
  }

  dispose() {
    this.zones.clear();
    this._zoneEntries.length = 0;
    this.pvsMap.clear();
    this._pvsLists.clear();
    this._visibleSet.clear();
    this._visibleZones.length = 0;
    this._culledZones.length = 0;
    this.camera = null;
  }
}
