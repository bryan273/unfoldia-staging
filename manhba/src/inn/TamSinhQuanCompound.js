/**
 * TamSinhQuanCompound
 * 16-Zone Tứ Hợp Viện x Thủy Tạ Architectural Compound (reg_11_inn + reg_11b_herbgarden)
 * - Exact 0.000000 m^3 AABB separation across all 120 zone pairs
 * - Shared procedural CanvasTexture / DataTexture atlases (<= 8 MB total, 100% disposable)
 * - BufferGeometryUtils.mergeGeometries + InstancedMesh + BatchedMesh (<= 135 Draw Calls)
 * - 2 Tá Cảnh sightlines overlooking West Wangchuan River branch (Y = -0.60 m) & mountains
 * - North terraced Dược Viên (12 interactive soil beds + lakeside spirit herbs + curved red bridge + glasshouse)
 */

import * as THREE from '../../vendor/three/three.module.min.js';
import { mergeGeometries } from '../../vendor/three/BufferGeometryUtils.js';
import { MultiLevelNavGrid } from '../world/nav/MultiLevelNavGrid.js';
import {
  buildAncientCourtyardPeachTrees,
  buildWeepingRiversideWillows,
  buildCurvedChineseRoofGeometry,
  buildVerandaEaveSkirtGeometry,
  createDougongBracketGeometry,
  createPalaceLanternGeometries,
  createLanternSilkTexture,
  buildTactileKitchenWorkbench,
} from './TamSinhQuanVisualKit.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/inn/TamSinhQuanCompound',
  phase: 'VS-M3',
  regionId: 'reg_11_inn',
  responsibility: '16-zone non-intersecting compound architecture, river backdrop, garden, navGrid, and stages 1-4',
});

function makeSpec({
  zoneId,
  index,
  titleKey,
  tier,
  floorLevel,
  minX,
  maxX,
  minY,
  maxY,
  minZ,
  maxZ,
  safeAnchor,
  portalsTo,
  requiredAnchors,
  doorSwingZones,
  wallObstacles = [],
  entryDoorWorld = null,
}) {
  const cx = Number(((minX + maxX) * 0.5).toFixed(3));
  const cz = Number(((minZ + maxZ) * 0.5).toFixed(3));
  const w = Number((maxX - minX).toFixed(3));
  const d = Number((maxZ - minZ).toFixed(3));
  const h = Number((maxY - minY).toFixed(3));
  const cellSize = 0.5;
  const doors = Array.isArray(entryDoorWorld) ? entryDoorWorld : (entryDoorWorld ? [entryDoorWorld] : []);
  const cols = Math.max(1, Math.round(w / cellSize));
  const rows = Math.max(1, Math.round(d / cellSize));
  const entryDoorCells = doors.map((pt) => ({
    gx: Math.max(0, Math.min(cols - 1, Math.floor((pt.x - minX) / cellSize))),
    gz: Math.max(0, Math.min(rows - 1, Math.floor((pt.z - minZ) / cellSize))),
  }));

  return Object.freeze({
    zoneId,
    index,
    titleKey,
    tier,
    floorLevel,
    elevationY: minY,
    bounds: Object.freeze({ minX, maxX, minY, maxY, minZ, maxZ }),
    center: Object.freeze({ x: cx, y: minY, z: cz }),
    size: Object.freeze({ w, d, h }),
    safeAnchor: Object.freeze([...safeAnchor]),
    portalsTo: Object.freeze([...portalsTo]),
    requiredAnchors: Object.freeze(requiredAnchors.map((a) => Object.freeze({ ...a }))),
    doorSwingZones: Object.freeze(doorSwingZones.map((dz) => Object.freeze({ ...dz }))),
    wallObstacles: Object.freeze(wallObstacles.map((wo) => Object.freeze({ ...wo }))),
    entryDoorCells: Object.freeze(entryDoorCells.map((c) => Object.freeze(c))),
  });
}

export const INN_ZONE_SPECS = Object.freeze([
  makeSpec({
    zoneId: 'inn_front_hall',
    index: 1,
    titleKey: 'inn_front_hall',
    tier: 'core',
    floorLevel: 0,
    minX: -12.0,
    maxX: 12.0,
    minY: 0.35,
    maxY: 6.55,
    minZ: 11.0,
    maxZ: 23.0,
    safeAnchor: [0.0, 0.35, 18.5, 3.14],
    portalsTo: ['inn_courtyard', 'inn_dining_hall', 'inn_guest_room'],
    entryDoorWorld: [
      { x: 0.0, z: 22.0 },
      { x: 0.0, z: 11.8 },
    ],
    requiredAnchors: [
      { id: 'welcome_counter', x: 5.8, z: 16.5 },
      { id: 'screen_passage', x: 0.0, z: 12.5 },
      { id: 'east_stair_foot', x: 9.5, z: 13.0 },
    ],
    doorSwingZones: [
      { minX: -1.5, maxX: 1.5, minZ: 21.0, maxZ: 23.0 },
      { minX: -1.5, maxX: 1.5, minZ: 11.0, maxZ: 12.6 },
    ],
    wallObstacles: [
      { minX: 6.90, maxX: 7.96, minZ: 14.5, maxZ: 18.5 },
      { minX: 8.74, maxX: 9.24, minZ: 14.9, maxZ: 18.1 },
    ],
  }),
  makeSpec({
    zoneId: 'inn_guest_room',
    index: 2,
    titleKey: 'inn_guest_room',
    tier: 'core',
    floorLevel: 0,
    minX: 11.0,
    maxX: 23.0,
    minY: 0.50,
    maxY: 4.20,
    minZ: -9.0,
    maxZ: 11.0,
    safeAnchor: [13.2, 0.50, 4.0, 1.57],
    portalsTo: ['inn_courtyard', 'inn_front_hall', 'inn_staff_room'],
    entryDoorWorld: [
      { x: 11.5, z: 4.0 },
      { x: 11.5, z: -4.0 },
    ],
    requiredAnchors: [
      { id: 'guest_bed_single', x: 18.5, z: 4.0 },
      { id: 'guest_bed_twin', x: 18.5, z: -4.0 },
      { id: 'guest_tea_corner', x: 15.0, z: 8.5 },
    ],
    doorSwingZones: [
      { minX: 11.0, maxX: 12.7, minZ: 3.0, maxZ: 5.0 },
      { minX: 11.0, maxX: 12.7, minZ: -5.0, maxZ: -3.0 },
    ],
    wallObstacles: [
      { minX: 12.0, maxX: 22.0, minZ: -0.35, maxZ: 0.35 },
    ],
  }),
  makeSpec({
    zoneId: 'inn_upper_room',
    index: 3,
    titleKey: 'inn_upper_room',
    tier: 'core',
    floorLevel: 1,
    minX: -26.0,
    maxX: -11.0,
    minY: 4.50,
    maxY: 8.30,
    minZ: -18.0,
    maxZ: -1.0,
    safeAnchor: [-14.5, 4.50, -6.5, -1.57],
    portalsTo: ['inn_courtyard', 'inn_dining_hall', 'inn_player_room'],
    entryDoorWorld: [{ x: -11.5, z: -6.5 }],
    requiredAnchors: [
      { id: 'upper_canopy_bed', x: -15.5, z: -13.0 },
      { id: 'upper_river_balcony', x: -24.5, z: -9.5 },
      { id: 'upper_moon_window', x: -24.5, z: -4.5 },
    ],
    doorSwingZones: [
      { minX: -12.6, maxX: -11.0, minZ: -7.5, maxZ: -5.5 },
      { minX: -25.6, maxX: -23.8, minZ: -10.8, maxZ: -8.2 },
    ],
    wallObstacles: [
      { minX: -26.0, maxX: -25.2, minZ: -18.0, maxZ: -14.0 },
    ],
  }),
  makeSpec({
    zoneId: 'inn_dining_hall',
    index: 4,
    titleKey: 'inn_dining_hall',
    tier: 'core',
    floorLevel: 0,
    minX: -25.0,
    maxX: -11.0,
    minY: 0.35,
    maxY: 8.15,
    minZ: -1.0,
    maxZ: 11.0,
    safeAnchor: [-15.5, 0.35, 5.0, -1.57],
    portalsTo: ['inn_courtyard', 'inn_front_hall', 'inn_kitchen'],
    entryDoorWorld: [
      { x: -11.5, z: 5.0 },
      { x: -16.0, z: -0.5 },
    ],
    requiredAnchors: [
      { id: 'table_west_window_01', x: -23.0, z: 5.0 },
      { id: 'dining_center', x: -17.5, z: 5.0 },
      { id: 'serving_pass', x: -16.0, z: -0.2 },
    ],
    doorSwingZones: [
      { minX: -12.5, maxX: -11.0, minZ: 4.0, maxZ: 6.0 },
      { minX: -17.5, maxX: -14.5, minZ: -1.0, maxZ: 0.5 },
    ],
    wallObstacles: [],
  }),
  makeSpec({
    zoneId: 'inn_kitchen',
    index: 5,
    titleKey: 'inn_kitchen',
    tier: 'core',
    floorLevel: 0,
    minX: -25.0,
    maxX: -11.0,
    minY: 0.10,
    maxY: 4.20,
    minZ: -11.0,
    maxZ: -1.0,
    safeAnchor: [-16.5, 0.10, -6.0, 0.0],
    portalsTo: ['inn_dining_hall', 'inn_storage', 'inn_apothecary', 'inn_courtyard'],
    entryDoorWorld: [
      { x: -16.0, z: -1.5 },
      { x: -19.5, z: -10.5 },
    ],
    requiredAnchors: [
      { id: 'cutting_board', x: -21.0, z: -5.5 },
      { id: 'mortar_pestle', x: -18.5, z: -5.5 },
      { id: 'cauldron', x: -15.5, z: -5.5 },
      { id: 'ladle_bowls', x: -14.0, z: -2.2 },
    ],
    doorSwingZones: [
      { minX: -17.2, maxX: -14.8, minZ: -2.4, maxZ: -1.0 },
    ],
    wallObstacles: [
      { minX: -22.0, maxX: -14.5, minZ: -4.8, maxZ: -4.0 },
    ],
  }),
  makeSpec({
    zoneId: 'inn_storage',
    index: 6,
    titleKey: 'inn_storage',
    tier: 'core',
    floorLevel: 0,
    minX: -25.0,
    maxX: -18.0,
    minY: 0.10,
    maxY: 3.90,
    minZ: -18.0,
    maxZ: -11.0,
    safeAnchor: [-21.5, 0.10, -13.5, 3.14],
    portalsTo: ['inn_kitchen', 'inn_apothecary', 'inn_workshop'],
    entryDoorWorld: [{ x: -20.5, z: -11.5 }],
    requiredAnchors: [
      { id: 'water_jars', x: -23.0, z: -15.5 },
      { id: 'timber_racks', x: -19.5, z: -15.5 },
    ],
    doorSwingZones: [{ minX: -21.5, maxX: -19.5, minZ: -12.4, maxZ: -11.0 }],
    wallObstacles: [],
  }),
  makeSpec({
    zoneId: 'inn_apothecary',
    index: 7,
    titleKey: 'inn_apothecary',
    tier: 'core',
    floorLevel: 0,
    minX: -18.0,
    maxX: -11.0,
    minY: 0.20,
    maxY: 4.00,
    minZ: -18.0,
    maxZ: -11.0,
    safeAnchor: [-14.5, 0.20, -14.0, 3.14],
    portalsTo: ['inn_kitchen', 'inn_storage', 'inn_workshop', 'inn_courtyard'],
    entryDoorWorld: [{ x: -11.5, z: -14.5 }],
    requiredAnchors: [
      { id: 'bach_tu_quy', x: -14.5, z: -16.8 },
      { id: 'duoc_nien_table', x: -13.2, z: -14.0 },
    ],
    doorSwingZones: [{ minX: -12.4, maxX: -11.0, minZ: -15.5, maxZ: -13.5 }],
    wallObstacles: [],
  }),
  makeSpec({
    zoneId: 'inn_player_room',
    index: 8,
    titleKey: 'inn_player_room',
    tier: 'core',
    floorLevel: 1,
    minX: 13.0,
    maxX: 22.0,
    minY: 4.50,
    maxY: 8.10,
    minZ: -15.0,
    maxZ: -6.0,
    safeAnchor: [16.0, 4.50, -10.5, -1.57],
    portalsTo: ['inn_courtyard', 'inn_mengpo_room'],
    entryDoorWorld: [{ x: 13.5, z: -10.5 }],
    requiredAnchors: [
      { id: 'player_bed', x: 20.0, z: -10.5 },
      { id: 'player_desk', x: 17.5, z: -13.5 },
      { id: 'da_bao_cac', x: 17.5, z: -7.2 },
    ],
    doorSwingZones: [{ minX: 13.0, maxX: 14.4, minZ: -11.5, maxZ: -9.5 }],
    wallObstacles: [],
  }),
  makeSpec({
    zoneId: 'inn_mengpo_room',
    index: 9,
    titleKey: 'inn_mengpo_room',
    tier: 'core',
    floorLevel: 1,
    minX: 6.0,
    maxX: 15.0,
    minY: 4.80,
    maxY: 8.60,
    minZ: -24.5,
    maxZ: -16.5,
    safeAnchor: [9.5, 4.80, -19.5, 0.0],
    portalsTo: ['inn_player_room', 'inn_archive', 'inn_courtyard'],
    entryDoorWorld: [{ x: 9.5, z: -17.0 }],
    requiredAnchors: [
      { id: 'mengpo_tea_mat', x: 10.5, z: -20.5 },
      { id: 'sealed_cabinet', x: 13.5, z: -22.5 },
    ],
    doorSwingZones: [{ minX: 8.5, maxX: 10.5, minZ: -18.0, maxZ: -16.5 }],
    wallObstacles: [],
  }),
  makeSpec({
    zoneId: 'inn_herb_garden',
    index: 10,
    titleKey: 'inn_herb_garden',
    tier: 'core',
    floorLevel: 0,
    minX: -28.0,
    maxX: 28.0,
    minY: 0.50,
    maxY: 5.00,
    minZ: -70.0,
    maxZ: -26.0,
    safeAnchor: [0.0, 0.50, -30.0, 3.14],
    portalsTo: ['inn_courtyard', 'inn_archive', 'inn_workshop', 'inn_laundry'],
    entryDoorWorld: [{ x: 0.0, z: -26.5 }],
    requiredAnchors: [
      { id: 'red_bridge', x: 0.0, z: -42.0 },
      { id: 'glasshouse', x: 14.0, z: -56.0 },
      { id: 'tool_shed', x: -16.0, z: -34.0 },
    ],
    doorSwingZones: [{ minX: -2.0, maxX: 2.0, minZ: -27.5, maxZ: -26.0 }],
    wallObstacles: [],
  }),
  makeSpec({
    zoneId: 'inn_courtyard',
    index: 11,
    titleKey: 'inn_courtyard',
    tier: 'core',
    floorLevel: 0,
    minX: -11.0,
    maxX: 11.0,
    minY: 0.00,
    maxY: 8.50,
    minZ: -11.0,
    maxZ: 11.0,
    safeAnchor: [0.0, 0.15, 7.5, 3.14],
    portalsTo: [
      'inn_front_hall',
      'inn_guest_room',
      'inn_dining_hall',
      'inn_kitchen',
      'inn_upper_room',
      'inn_player_room',
      'inn_herb_garden',
    ],
    entryDoorWorld: [
      { x: 0.0, z: 10.0 },
      { x: 0.0, z: -10.0 },
    ],
    requiredAnchors: [
      { id: 'bridge_center', x: 0.0, z: 0.0 },
      { id: 'south_walk', x: 0.0, z: 8.0 },
      { id: 'north_walk', x: 0.0, z: -8.0 },
    ],
    doorSwingZones: [{ minX: -1.5, maxX: 1.5, minZ: 9.5, maxZ: 11.0 }],
    wallObstacles: [
      { minX: -5.5, maxX: -1.4, minZ: -4.8, maxZ: 4.8 },
      { minX: 1.4, maxX: 5.5, minZ: -4.8, maxZ: 4.8 },
    ],
  }),
  makeSpec({
    zoneId: 'inn_staff_room',
    index: 12,
    titleKey: 'inn_staff_room',
    tier: 'frame',
    floorLevel: 0,
    minX: 11.0,
    maxX: 23.0,
    minY: 0.25,
    maxY: 3.85,
    minZ: -17.0,
    maxZ: -9.0,
    safeAnchor: [14.5, 0.25, -13.0, 1.57],
    portalsTo: ['inn_guest_room', 'inn_laundry', 'inn_courtyard'],
    entryDoorWorld: [{ x: 11.5, z: -13.0 }],
    requiredAnchors: [{ id: 'duty_board', x: 16.5, z: -13.0 }],
    doorSwingZones: [{ minX: 11.0, maxX: 12.5, minZ: -14.0, maxZ: -12.0 }],
    wallObstacles: [],
  }),
  makeSpec({
    zoneId: 'inn_laundry',
    index: 13,
    titleKey: 'inn_laundry',
    tier: 'frame',
    floorLevel: 0,
    minX: 11.0,
    maxX: 23.0,
    minY: 0.10,
    maxY: 3.60,
    minZ: -25.5,
    maxZ: -17.0,
    safeAnchor: [16.0, 0.10, -20.5, 0.0],
    portalsTo: ['inn_staff_room', 'inn_herb_garden'],
    entryDoorWorld: [{ x: 16.0, z: -17.5 }],
    requiredAnchors: [{ id: 'well_basin', x: 16.5, z: -21.5 }],
    doorSwingZones: [{ minX: 15.0, maxX: 17.0, minZ: -18.5, maxZ: -17.0 }],
    wallObstacles: [],
  }),
  makeSpec({
    zoneId: 'inn_archive',
    index: 14,
    titleKey: 'inn_archive',
    tier: 'frame',
    floorLevel: 1,
    minX: -5.5,
    maxX: 5.5,
    minY: 4.80,
    maxY: 13.60,
    minZ: -23.0,
    maxZ: -12.0,
    safeAnchor: [0.0, 4.80, -15.0, 3.14],
    portalsTo: ['inn_courtyard', 'inn_mengpo_room', 'inn_herb_garden'],
    entryDoorWorld: [{ x: 0.0, z: -12.5 }],
    requiredAnchors: [{ id: 'grand_desk', x: 0.0, z: -17.5 }],
    doorSwingZones: [{ minX: -1.5, maxX: 1.5, minZ: -13.5, maxZ: -12.0 }],
    wallObstacles: [],
  }),
  makeSpec({
    zoneId: 'inn_workshop',
    index: 15,
    titleKey: 'inn_workshop',
    tier: 'frame',
    floorLevel: 0,
    minX: -25.0,
    maxX: -11.0,
    minY: 0.10,
    maxY: 4.00,
    minZ: -25.5,
    maxZ: -18.0,
    safeAnchor: [-16.5, 0.10, -21.0, 0.0],
    portalsTo: ['inn_apothecary', 'inn_storage', 'inn_herb_garden', 'inn_courtyard'],
    entryDoorWorld: [{ x: -11.5, z: -21.0 }],
    requiredAnchors: [{ id: 'lumber_pile', x: -18.0, z: -21.0 }],
    doorSwingZones: [{ minX: -12.5, maxX: -11.0, minZ: -22.0, maxZ: -20.0 }],
    wallObstacles: [],
  }),
  makeSpec({
    zoneId: 'inn_sealed_room',
    index: 16,
    titleKey: 'inn_sealed_room',
    tier: 'frame',
    floorLevel: -1,
    minX: -2.0,
    maxX: 8.0,
    minY: -4.50,
    maxY: -0.50,
    minZ: -23.5,
    maxZ: -13.5,
    safeAnchor: [3.0, -4.50, -16.0, 3.14],
    portalsTo: ['inn_archive'],
    entryDoorWorld: [{ x: 6.5, z: -15.5 }],
    requiredAnchors: [{ id: 'talisman_door', x: 3.0, z: -18.5 }],
    doorSwingZones: [{ minX: 5.5, maxX: 7.5, minZ: -16.5, maxZ: -14.5 }],
    wallObstacles: [],
  }),
]);

export const INN_ZONE_SPEC_MAP = Object.freeze(
  Object.fromEntries(INN_ZONE_SPECS.map((s) => [s.zoneId, s]))
);

export function verifyZeroIntersection(zoneSpecs = INN_ZONE_SPECS) {
  const list = Array.isArray(zoneSpecs) ? zoneSpecs : Object.values(zoneSpecs);
  const intersections = [];
  let pairsChecked = 0;

  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    const ba = a.bounds;
    for (let j = i + 1; j < list.length; j++) {
      pairsChecked++;
      const b = list[j];
      const bb = b.bounds;

      const ox = Math.max(0, Math.min(ba.maxX, bb.maxX) - Math.max(ba.minX, bb.minX));
      const oy = Math.max(0, Math.min(ba.maxY, bb.maxY) - Math.max(ba.minY, bb.minY));
      const oz = Math.max(0, Math.min(ba.maxZ, bb.maxZ) - Math.max(ba.minZ, bb.minZ));
      const volume = ox * oy * oz;

      if (volume > 1e-6) {
        intersections.push({
          a: a.zoneId,
          b: b.zoneId,
          volume: Number(volume.toFixed(6)),
        });
      }
    }
  }

  return {
    valid: intersections.length === 0,
    pairsChecked,
    intersections,
  };
}

const SURFACE_PALETTES = Object.freeze({
  aged_timber: { color: 0x6b4228, roughness: 0.48, metalness: 0.08 },
  crimson_lacquer: { color: 0x7e2625, roughness: 0.36, metalness: 0.12 },
  bluestone: { color: 0x454f59, roughness: 0.68, metalness: 0.06 },
  celadon_tile: { color: 0x3b8c84, roughness: 0.32, metalness: 0.15 },
  warm_plaster: { color: 0xd9cbb4, roughness: 0.82, metalness: 0.02 },
  ebony_wood: { color: 0x261c19, roughness: 0.42, metalness: 0.10 },
  honey_bamboo: { color: 0xa8845a, roughness: 0.56, metalness: 0.05 },
  spirit_silk: { color: 0xefe5d2, roughness: 0.58, metalness: 0.04 },
});

function createDataTexFallback(r, g, b, stripeR, stripeG, stripeB, repeat = 4) {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const edge = x % 16 === 0 || y % 16 === 0;
      const jitter = ((x * 7 + y * 13) % 18) - 9;
      data[idx] = Math.max(0, Math.min(255, (edge ? stripeR : r) + jitter));
      data[idx + 1] = Math.max(0, Math.min(255, (edge ? stripeG : g) + jitter));
      data[idx + 2] = Math.max(0, Math.min(255, (edge ? stripeB : b) + jitter));
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.needsUpdate = true;
  return tex;
}

function createProceduralAtlas(kind) {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      if (kind === 'timber') {
        ctx.fillStyle = '#5c3621';
        ctx.fillRect(0, 0, 512, 512);
        for (let y = 0; y < 512; y += 32) {
          ctx.fillStyle = (y / 32) % 2 === 0 ? '#6b4228' : '#53301c';
          ctx.fillRect(0, y, 512, 29);
          ctx.fillStyle = '#331c10';
          ctx.fillRect(0, y + 29, 512, 3);
        }
        ctx.strokeStyle = 'rgba(220,175,115,0.16)';
        ctx.lineWidth = 2;
        for (let x = 0; x < 512; x += 64) {
          ctx.strokeRect(x + 6, 6, 52, 500);
        }
      } else if (kind === 'stone') {
        ctx.fillStyle = '#3d464f';
        ctx.fillRect(0, 0, 512, 512);
        for (let row = 0; row < 8; row++) {
          const y = row * 64;
          const off = (row % 2) * 32;
          for (let col = -1; col < 9; col++) {
            const x = col * 64 + off;
            ctx.fillStyle = (row + col) % 2 === 0 ? '#4d5863' : '#434d57';
            ctx.fillRect(x + 3, y + 3, 58, 58);
          }
        }
      } else if (kind === 'tile') {
        ctx.fillStyle = '#18202b';
        ctx.fillRect(0, 0, 512, 512);
        for (let x = 0; x < 512; x += 24) {
          // Concave pan tile trough + convex moonlit barrel tile rib
          ctx.fillStyle = '#1f2836';
          ctx.fillRect(x, 0, 14, 512);
          const ribGrad = ctx.createLinearGradient(x + 14, 0, x + 24, 0);
          ribGrad.addColorStop(0, '#2c394b');
          ribGrad.addColorStop(0.5, '#465870');
          ribGrad.addColorStop(1, '#171e28');
          ctx.fillStyle = ribGrad;
          ctx.fillRect(x + 14, 0, 10, 512);
        }
        for (let y = 0; y < 512; y += 36) {
          ctx.fillStyle = 'rgba(11, 15, 22, 0.58)';
          ctx.fillRect(0, y, 512, 3);
          ctx.fillStyle = 'rgba(130, 158, 192, 0.16)';
          ctx.fillRect(0, y + 3, 512, 2);
        }
      } else if (kind === 'plaster') {
        ctx.fillStyle = '#dfd2bc';
        ctx.fillRect(0, 0, 512, 512);
        // Warm aged wainscot base + classical Chinese lattice timber trim
        ctx.fillStyle = '#5c3722';
        ctx.fillRect(0, 412, 512, 100);
        ctx.strokeStyle = '#5a3420';
        ctx.lineWidth = 10;
        ctx.strokeRect(6, 6, 500, 500);
        ctx.lineWidth = 4;
        for (let i = 64; i < 512; i += 64) {
          ctx.beginPath();
          ctx.moveTo(i, 10);
          ctx.lineTo(i, 412);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(126, 38, 37, 0.45)';
        ctx.lineWidth = 3;
        ctx.strokeRect(18, 22, 476, 84);
      } else {
        ctx.fillStyle = '#4f3a29';
        ctx.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 420; i++) {
          const rx = (i * 73) % 500;
          const ry = (i * 137) % 500;
          ctx.fillStyle = i % 3 === 0 ? '#3f6e45' : '#5e4532';
          ctx.fillRect(rx, ry, 10, 8);
        }
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      return tex;
    }
  }

  switch (kind) {
    case 'timber':
      return createDataTexFallback(107, 66, 40, 52, 28, 16, 4);
    case 'stone':
      return createDataTexFallback(72, 82, 92, 52, 60, 68, 6);
    case 'tile':
      return createDataTexFallback(46, 54, 62, 28, 32, 38, 6);
    case 'plaster':
      return createDataTexFallback(223, 212, 191, 107, 66, 40, 2);
    default:
      return createDataTexFallback(84, 64, 46, 62, 102, 68, 4);
  }
}

function bakePart(rawGeo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const geo = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
  if (rawGeo !== geo) rawGeo.dispose();
  if (geo.attributes.tangent) {
    geo.deleteAttribute('tangent');
  }
  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }
  if (!geo.attributes.uv) {
    const count = geo.attributes.position.count;
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (sx !== 1 || sy !== 1 || sz !== 1) geo.scale(sx, sy, sz);
  if (rx !== 0) geo.rotateX(rx);
  if (ry !== 0) geo.rotateY(ry);
  if (rz !== 0) geo.rotateZ(rz);
  if (x !== 0 || y !== 0 || z !== 0) geo.translate(x, y, z);
  return geo;
}

function mergeBakedParts(parts, material, { castShadow = false, receiveShadow = true, name = '' } = {}) {
  if (!parts || parts.length === 0) return null;
  const merged = mergeGeometries(parts, false);
  for (let i = 0; i < parts.length; i++) {
    parts[i].dispose();
  }
  if (!merged) return null;
  const mesh = new THREE.Mesh(merged, material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  if (name) mesh.name = name;
  return mesh;
}

function setBoxNavHeight(navGrid, minX, minZ, maxX, maxZ, floorId, yVal, slopeVal = 0) {
  const floor = navGrid.getFloor(floorId);
  if (!floor) return;
  const gx0 = Math.max(0, Math.floor((minX - navGrid.minX) * navGrid.invCellSize));
  const gx1 = Math.min(navGrid.cols - 1, Math.floor((maxX - navGrid.minX) * navGrid.invCellSize));
  const gz0 = Math.max(0, Math.floor((minZ - navGrid.minZ) * navGrid.invCellSize));
  const gz1 = Math.min(navGrid.rows - 1, Math.floor((maxZ - navGrid.minZ) * navGrid.invCellSize));
  for (let gz = gz0; gz <= gz1; gz++) {
    const rowOffset = gz * navGrid.cols;
    for (let gx = gx0; gx <= gx1; gx++) {
      const idx = rowOffset + gx;
      floor.heightGrid[idx] = yVal;
      floor.slopeGrid[idx] = slopeVal;
    }
  }
}

function sampleGardenTerraceHeight(z) {
  if (z >= -38) return { y: 0.5, slope: 0 };
  if (z >= -44) {
    const t = (-38 - z) / 6;
    return { y: 0.5 + t * 1.0, slope: 1.0 / 6.0 };
  }
  if (z >= -52) return { y: 1.5, slope: 0 };
  if (z >= -58) {
    const t = (-52 - z) / 6;
    return { y: 1.5 + t * 1.2, slope: 1.2 / 6.0 };
  }
  if (z >= -64) return { y: 2.7, slope: 0 };
  const t = Math.min(1, (-64 - z) / 6);
  return { y: 2.7 + t * 0.8, slope: 0.8 / 6.0 };
}

function createRiverWaterMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color(0x040911) },
      uJadeColor: { value: new THREE.Color(0x0c1e2f) },
      uGlowColor: { value: new THREE.Color(0x1f4e60) },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vWave;
      void main() {
        vUv = uv;
        vec3 p = position;
        float w = sin(p.x * 0.5 + uTime * 1.1) * 0.04 + cos(p.y * 0.35 - uTime * 0.9) * 0.04;
        p.z += w;
        vWave = w;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uJadeColor;
      uniform vec3 uGlowColor;
      varying vec2 vUv;
      varying float vWave;
      void main() {
        float flow = sin(vUv.y * 28.0 - uTime * 1.3 + vUv.x * 8.0) * 0.5 + 0.5;
        float shimmer = smoothstep(0.68, 0.98, sin(vUv.x * 36.0 + vUv.y * 20.0 + uTime * 1.6) * 0.5 + 0.5);
        vec3 col = mix(uDeepColor, uJadeColor, 0.42 + flow * 0.36 + vWave * 2.0);
        col += uGlowColor * (shimmer * 0.22);
        gl_FragColor = vec4(col, 0.92);
      }
    `,
    transparent: true,
  });
}

function createLinenWindMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xefe5d2) },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = (1.0 - uv.y) * sin(uTime * 2.4 + p.x * 1.7 + position.y * 2.0) * 0.14;
        p.z += sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float shade = 0.85 + 0.15 * vUv.y;
        gl_FragColor = vec4(uColor * shade, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });
}

export class TamSinhQuanCompound {
  constructor({ scope = null, stage = 1 } = {}) {
    this.scope = scope;
    this.stage = Math.max(1, Math.min(4, Number(stage) || 1));
    this.root = null;
    this.zoneGroups = new Map();
    this.zoneSurfaceMeshes = new Map();
    this.stageGroups = { 1: [], 2: [], 3: [], 4: [] };
    this.cameraColliders = [];
    this.occludableMeshes = [];
    this.interactables = [];
    this.navGrid = null;
    this.roomLayouts = {};
    this.cookingStations = {};
    this.gardenPlots = [];
    this.riverTableTarget = null;
    this.builderStations = {};
    this._animatedMaterials = [];
    this._animatedLanternOrbs = null;
    this._lanternFramesMesh = null;
    this._dougongInstMesh = null;
    this._peachTreeRig = null;
    this._willowRig = null;
    this._kitchenRig = null;
    this._frontHallTeaSteam = null;
    this._frontHallTeaSteamSeeds = [];
    this.frontHallMaterials = null;
    this._riverLanternMesh = null;
    this._riverLanternSeeds = [];
    this._updateDummy = new THREE.Object3D();
    this._elapsed = 0;
    this._ambientVfxTick = 0;
  }

  _registerStageObj(stageNum, obj) {
    if (!obj) return obj;
    const s = Math.max(1, Math.min(4, Number(stageNum) || 1));
    this.stageGroups[s].push(obj);
    obj.visible = s <= this.stage;
    return obj;
  }

  _cloneSurfaceMat(baseMat) {
    return baseMat.clone();
  }

  build(scene) {
    const root = new THREE.Group();
    root.name = 'TamSinhQuanCompoundRoot';
    this.root = root;

    // Dedicated Inn PBR WebP textures (browser) with Node procedural fallback (0 shared UUIDs with other regions)
    const loadInnEnvTex = (url, repeatX, repeatY, fallbackKind) => {
      if (typeof Image !== 'undefined' && typeof window !== 'undefined') {
        const tex = new THREE.TextureLoader().load(url);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        this.scope?.trackTexture?.(tex);
        return tex;
      }
      return createProceduralAtlas(fallbackKind);
    };

    const texTimber = loadInnEnvTex('./assets/textures/env/tex_inn_aged_walnut_wood.webp', 3, 3, 'timber');
    const texLacquerWood = loadInnEnvTex('./assets/textures/env/tex_inn_aged_walnut_wood.webp', 2, 2, 'timber');
    const texStone = loadInnEnvTex('./assets/textures/env/tex_inn_courtyard_flagstone.webp', 4, 4, 'stone');
    const texTile = createProceduralAtlas('tile');
    const texPlaster = loadInnEnvTex('./assets/textures/env/tex_inn_carved_lattice_shoji.webp', 2, 1, 'plaster');
    const texGarden = createProceduralAtlas('garden');

    const matTimber = new THREE.MeshStandardMaterial({ map: texTimber, color: 0xbf9b7a, roughness: 0.52, metalness: 0.06 });
    const matLacquer = new THREE.MeshStandardMaterial({ map: texLacquerWood, color: 0x8e322c, roughness: 0.42, metalness: 0.12 });
    const matStone = new THREE.MeshStandardMaterial({ map: texStone, color: 0xa6b2be, roughness: 0.66, metalness: 0.08 });
    const matTile = new THREE.MeshStandardMaterial({ map: texTile, color: 0x62758e, roughness: 0.44, metalness: 0.18 });
    const matPlaster = new THREE.MeshStandardMaterial({
      map: texPlaster,
      emissiveMap: texPlaster,
      emissive: new THREE.Color(0x3a2410),
      emissiveIntensity: 0.24,
      color: 0xd4c2a6,
      roughness: 0.72,
      metalness: 0.04,
    });
    const matGold = new THREE.MeshStandardMaterial({ color: 0xd9aa48, roughness: 0.30, metalness: 0.72 });
    const matCopper = new THREE.MeshStandardMaterial({ color: 0xd67c46, roughness: 0.30, metalness: 0.80 });
    const matCeladon = new THREE.MeshStandardMaterial({ color: 0x57b5a9, roughness: 0.18, metalness: 0.12 });
    const matGardenEarth = new THREE.MeshStandardMaterial({ map: texGarden, color: 0x876a4d, roughness: 0.86, metalness: 0.04 });
    const matGlass = new THREE.MeshStandardMaterial({ color: 0x9ee8dd, roughness: 0.18, metalness: 0.1, transparent: true, opacity: 0.46 });
    const matWater = createRiverWaterMaterial();
    const matLinen = createLinenWindMaterial();
    this._animatedMaterials.push(matWater, matLinen);

    // Instanced collectors across the whole compound
    const pillarTransforms = [];
    const dougongTransforms = [];
    const pavingTransforms = [];
    const lanternTransforms = [];
    const bambooTransforms = [];
    const riverLanternTransforms = [];
    const batchJarTransforms = [];
    const batchBowlTransforms = [];
    const batchScrollTransforms = [];

    const ROOF_PROFILES_BY_ZONE = Object.freeze({
      inn_front_hall: { ridgeHeight: 2.35, eaveOverhang: 1.28, cornerLift: 0.72, hipRatio: 0.44 },
      inn_guest_room: { ridgeHeight: 1.48, eaveOverhang: 1.05, cornerLift: 0.52, hipRatio: 0.48 },
      inn_upper_room: { ridgeHeight: 2.22, eaveOverhang: 1.26, cornerLift: 0.70, hipRatio: 0.44 },
      inn_dining_hall: { ridgeHeight: 2.28, eaveOverhang: 1.26, cornerLift: 0.72, hipRatio: 0.42 },
      // Waist-eave (yeu diem) roofs for Ground-Floor rooms directly below Floor 2 (< 4.44m, 0 poke-through)
      inn_kitchen: { ridgeHeight: 0.36, eaveOverhang: 1.02, cornerLift: 0.36, hipRatio: 0.55 },
      inn_storage: { ridgeHeight: 0.34, eaveOverhang: 0.96, cornerLift: 0.34, hipRatio: 0.52 },
      inn_apothecary: { ridgeHeight: 0.34, eaveOverhang: 0.96, cornerLift: 0.34, hipRatio: 0.52 },
      inn_staff_room: { ridgeHeight: 0.38, eaveOverhang: 0.98, cornerLift: 0.36, hipRatio: 0.52 },
      // Upper Floor 2 & single-story halls
      inn_player_room: { ridgeHeight: 1.92, eaveOverhang: 1.15, cornerLift: 0.64, hipRatio: 0.38 },
      inn_mengpo_room: { ridgeHeight: 1.88, eaveOverhang: 1.15, cornerLift: 0.62, hipRatio: 0.38 },
      inn_laundry: { ridgeHeight: 1.46, eaveOverhang: 0.98, cornerLift: 0.48, hipRatio: 0.42 },
      inn_archive: { ridgeHeight: 2.15, eaveOverhang: 1.32, cornerLift: 0.74, hipRatio: 0.34 },
      inn_workshop: { ridgeHeight: 1.62, eaveOverhang: 1.05, cornerLift: 0.54, hipRatio: 0.44 },
    });

    // Create 16 zone groups + river_backdrop group
    for (const spec of INN_ZONE_SPECS) {
      const grp = new THREE.Group();
      grp.name = `zone_${spec.zoneId}`;
      grp.userData.zoneId = spec.zoneId;
      grp.userData.bounds = spec.bounds;
      root.add(grp);
      this.zoneGroups.set(spec.zoneId, grp);
      this.roomLayouts[spec.zoneId] = {
        zoneId: spec.zoneId,
        floorLevel: spec.floorLevel,
        elevationY: spec.elevationY,
        bounds: spec.bounds,
        safeAnchor: spec.safeAnchor,
      };
    }

    const riverGroup = new THREE.Group();
    riverGroup.name = 'zone_river_backdrop';
    riverGroup.userData.zoneId = 'river_backdrop';
    riverGroup.userData.bounds = { minX: -55, maxX: -25, minY: -2, maxY: 16, minZ: -45, maxZ: 45 };
    root.add(riverGroup);
    this.zoneGroups.set('river_backdrop', riverGroup);

    const CAST_SHADOW_EXTERIOR_ZONES = new Set([
      'inn_front_hall',
      'inn_upper_room',
      'inn_dining_hall',
      'inn_archive',
    ]);

    const addFloorAndShell = (spec, {
      openSides = {},
      windowWest = false,
      doubleHeight = false,
    } = {}) => {
      const grp = this.zoneGroups.get(spec.zoneId);
      const { minX, maxX, minY, maxY, minZ, maxZ } = spec.bounds;
      const cx = (minX + maxX) * 0.5;
      const cz = (minZ + maxZ) * 0.5;
      const w = maxX - minX;
      const d = maxZ - minZ;
      const h = doubleHeight ? maxY - minY : Math.min(3.8, maxY - minY);

      const floorMat = spec.floorLevel === -1 || spec.zoneId === 'inn_courtyard' ? matStone : matTimber;
      const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), floorMat);
      floorMesh.position.set(cx, minY - 0.12, cz);
      floorMesh.receiveShadow = true;
      floorMesh.name = `${spec.zoneId}_floor`;
      grp.add(floorMesh);

      const wallParts = [];
      const wallT = 0.24;
      if (!openSides.north) {
        wallParts.push(bakePart(new THREE.BoxGeometry(w, h, wallT), cx, minY + h * 0.5, minZ + wallT * 0.5));
      } else if (openSides.north === 'door') {
        const segW = (w - 2.6) * 0.5;
        wallParts.push(bakePart(new THREE.BoxGeometry(segW, h, wallT), minX + segW * 0.5, minY + h * 0.5, minZ + wallT * 0.5));
        wallParts.push(bakePart(new THREE.BoxGeometry(segW, h, wallT), maxX - segW * 0.5, minY + h * 0.5, minZ + wallT * 0.5));
        wallParts.push(bakePart(new THREE.BoxGeometry(2.6, Math.max(0.5, h - 2.5), wallT), cx, minY + 2.5 + (h - 2.5) * 0.5, minZ + wallT * 0.5));
      }
      if (!openSides.south) {
        wallParts.push(bakePart(new THREE.BoxGeometry(w, h, wallT), cx, minY + h * 0.5, maxZ - wallT * 0.5));
      } else if (openSides.south === 'door') {
        const segW = (w - 2.6) * 0.5;
        wallParts.push(bakePart(new THREE.BoxGeometry(segW, h, wallT), minX + segW * 0.5, minY + h * 0.5, maxZ - wallT * 0.5));
        wallParts.push(bakePart(new THREE.BoxGeometry(segW, h, wallT), maxX - segW * 0.5, minY + h * 0.5, maxZ - wallT * 0.5));
        wallParts.push(bakePart(new THREE.BoxGeometry(2.6, Math.max(0.5, h - 2.5), wallT), cx, minY + 2.5 + (h - 2.5) * 0.5, maxZ - wallT * 0.5));
      }
      if (!openSides.west) {
        if (windowWest) {
          // Low sill + upper lintel leaving unobstructed Ta Canh river sightline!
          wallParts.push(bakePart(new THREE.BoxGeometry(wallT, 0.85, d), minX + wallT * 0.5, minY + 0.425, cz));
          wallParts.push(bakePart(new THREE.BoxGeometry(wallT, Math.max(0.6, h - 2.9), d), minX + wallT * 0.5, minY + 2.9 + (h - 2.9) * 0.5, cz));
        } else {
          wallParts.push(bakePart(new THREE.BoxGeometry(wallT, h, d), minX + wallT * 0.5, minY + h * 0.5, cz));
        }
      } else if (openSides.west === 'door') {
        const segD = (d - 2.4) * 0.5;
        wallParts.push(bakePart(new THREE.BoxGeometry(wallT, h, segD), minX + wallT * 0.5, minY + h * 0.5, minZ + segD * 0.5));
        wallParts.push(bakePart(new THREE.BoxGeometry(wallT, h, segD), minX + wallT * 0.5, minY + h * 0.5, maxZ - segD * 0.5));
        wallParts.push(bakePart(new THREE.BoxGeometry(wallT, Math.max(0.5, h - 2.4), 2.4), minX + wallT * 0.5, minY + 2.4 + (h - 2.4) * 0.5, cz));
      }
      if (!openSides.east) {
        wallParts.push(bakePart(new THREE.BoxGeometry(wallT, h, d), maxX - wallT * 0.5, minY + h * 0.5, cz));
      } else if (openSides.east === 'door') {
        const segD = (d - 2.4) * 0.5;
        wallParts.push(bakePart(new THREE.BoxGeometry(wallT, h, segD), maxX - wallT * 0.5, minY + h * 0.5, minZ + segD * 0.5));
        wallParts.push(bakePart(new THREE.BoxGeometry(wallT, h, segD), maxX - wallT * 0.5, minY + h * 0.5, maxZ - segD * 0.5));
        wallParts.push(bakePart(new THREE.BoxGeometry(wallT, Math.max(0.5, h - 2.4), 2.4), maxX - wallT * 0.5, minY + 2.4 + (h - 2.4) * 0.5, cz));
      }

      const wallMat = spec.floorLevel === -1 ? matStone : matPlaster;
      const castShellShadow = CAST_SHADOW_EXTERIOR_ZONES.has(spec.zoneId);
      const wallMesh = mergeBakedParts(wallParts, wallMat, {
        castShadow: castShellShadow,
        receiveShadow: true,
        name: `${spec.zoneId}_wall`,
      });
      if (wallMesh) {
        grp.add(wallMesh);
        this.cameraColliders.push(wallMesh);
      }

      // Classical curved Chinese flying-eave roof (or subterranean stone vault for Floor -1)
      const eaveMat = this._cloneSurfaceMat(spec.floorLevel === -1 ? matStone : matTile);
      eaveMat.userData.zoneOwned = true;
      const roofProfile = ROOF_PROFILES_BY_ZONE[spec.zoneId];
      const roofGeo = spec.floorLevel === -1 || !roofProfile
        ? new THREE.BoxGeometry(w + 0.6, 0.28, d + 0.6)
        : buildCurvedChineseRoofGeometry({
            width: w,
            depth: d,
            ridgeHeight: roofProfile.ridgeHeight,
            eaveOverhang: roofProfile.eaveOverhang,
            cornerLift: roofProfile.cornerLift,
            hipRatio: roofProfile.hipRatio,
          });
      const roofMesh = new THREE.Mesh(roofGeo, eaveMat);
      roofMesh.position.set(cx, spec.floorLevel === -1 ? minY + h + 0.14 : minY + h - 0.04, cz);
      roofMesh.castShadow = false;
      roofMesh.receiveShadow = true;
      roofMesh.userData.fadesOnOcclude = true;
      roofMesh.userData.curvedFlyingEave = Boolean(roofProfile && spec.floorLevel >= 0);
      roofMesh.name = `${spec.zoneId}_ceiling`;
      grp.add(roofMesh);
      this.occludableMeshes.push(roofMesh);

      this.zoneSurfaceMeshes.set(spec.zoneId, {
        floor: floorMesh,
        wall: wallMesh,
        ceiling: roofMesh,
      });

      // Register structural pillars along corners & mid-bays + tiered Dougong corbel brackets under eaves
      const cornerCoords = [
        [minX + 0.32, minZ + 0.32, Math.PI * 0.75],
        [maxX - 0.32, minZ + 0.32, -Math.PI * 0.75],
        [minX + 0.32, maxZ - 0.32, Math.PI * 0.25],
        [maxX - 0.32, maxZ - 0.32, -Math.PI * 0.25],
      ];
      for (const [px, pz, ry] of cornerCoords) {
        pillarTransforms.push({ x: px, y: minY + h * 0.5, z: pz, h });
        if (spec.floorLevel >= 0) {
          dougongTransforms.push({ x: px, y: minY + h - 0.56, z: pz, ry, s: 0.95 });
        }
      }
      if (spec.floorLevel >= 0) {
        for (let bx = minX + 3.8; bx <= maxX - 3.8; bx += 4.2) {
          dougongTransforms.push({ x: bx, y: minY + h - 0.54, z: minZ + 0.22, ry: Math.PI, s: 0.88 });
          dougongTransforms.push({ x: bx, y: minY + h - 0.54, z: maxZ - 0.22, ry: 0, s: 0.88 });
        }
        for (let bz = minZ + 3.8; bz <= maxZ - 3.8; bz += 4.2) {
          dougongTransforms.push({ x: minX + 0.22, y: minY + h - 0.54, z: bz, ry: -Math.PI * 0.5, s: 0.88 });
          dougongTransforms.push({ x: maxX - 0.22, y: minY + h - 0.54, z: bz, ry: Math.PI * 0.5, s: 0.88 });
        }
      }
    };

    // ------------------------------------------------------------------------
    // ZONE 01: inn_front_hall (Tiền Đường - Phase 1 P0 Layered Architecture & Tea/Reception Focal Composition)
    // ------------------------------------------------------------------------
    {
      const spec = INN_ZONE_SPECS[0];
      const grp = this.zoneGroups.get(spec.zoneId);
      addFloorAndShell(spec, {
        floorColor: 0x80563a,
        wallColor: 0xe6dac5,
        openSides: { north: 'door', south: 'door', west: 'door', east: 'door' },
      });

      // Dedicated Front Hall materials (Phase 1B Gold Standard: matte aged cedar, chiselled bluestone, muted Longquan celadon, calm Xuan plaster)
      const matHallTimber = matTimber.clone();
      matHallTimber.color = new THREE.Color(0xa98869);
      matHallTimber.roughness = 0.88;
      matHallTimber.metalness = 0.03;
      this.scope?.trackMaterial?.(matHallTimber);

      const matHallLacquer = matLacquer.clone();
      matHallLacquer.color = new THREE.Color(0x7c2c26);
      matHallLacquer.roughness = 0.48;
      matHallLacquer.metalness = 0.08;
      this.scope?.trackMaterial?.(matHallLacquer);

      const matHallStone = matStone.clone();
      matHallStone.color = new THREE.Color(0x808c99);
      matHallStone.roughness = 0.90;
      matHallStone.metalness = 0.03;
      this.scope?.trackMaterial?.(matHallStone);

      const matHallCeladon = new THREE.MeshStandardMaterial({
        color: 0x769186,
        roughness: 0.36,
        metalness: 0.04,
      });
      this.scope?.trackMaterial?.(matHallCeladon);

      const matHallCeiling = new THREE.MeshStandardMaterial({
        color: 0x5c3c28,
        emissive: new THREE.Color(0x28170c),
        emissiveIntensity: 0.28,
        roughness: 0.86,
        metalness: 0.02,
      });
      this.scope?.trackMaterial?.(matHallCeiling);

      const matScholarCloth = new THREE.MeshStandardMaterial({
        color: 0x232d3a,
        roughness: 0.92,
        metalness: 0.02,
      });
      this.scope?.trackMaterial?.(matScholarCloth);

      // Calm aged Xuan-plaster & subtle misty ink-wash negative space wall surface (breaks 100% lattice wallpaper)
      let calmPlasterTex = null;
      if (typeof document !== 'undefined') {
        const cnv = document.createElement('canvas');
        cnv.width = 512;
        cnv.height = 512;
        const c2d = cnv.getContext('2d');
        if (c2d) {
          const bg = c2d.createLinearGradient(0, 0, 0, 512);
          bg.addColorStop(0, '#afa089');
          bg.addColorStop(0.55, '#c2b39b');
          bg.addColorStop(1, '#9d8e77');
          c2d.fillStyle = bg;
          c2d.fillRect(0, 0, 512, 512);
          // Delicate sumi-ink mountain mist wash in lower-middle third for quiet poetic negative space
          c2d.fillStyle = 'rgba(38, 44, 52, 0.11)';
          c2d.beginPath();
          c2d.moveTo(0, 350);
          c2d.quadraticCurveTo(130, 275, 260, 325);
          c2d.quadraticCurveTo(390, 255, 512, 315);
          c2d.lineTo(512, 430);
          c2d.lineTo(0, 430);
          c2d.closePath();
          c2d.fill();
          // Fine cedar frame border
          c2d.strokeStyle = 'rgba(72, 44, 28, 0.45)';
          c2d.lineWidth = 8;
          c2d.strokeRect(10, 10, 492, 492);
          calmPlasterTex = new THREE.CanvasTexture(cnv);
          calmPlasterTex.colorSpace = THREE.SRGBColorSpace;
          this.scope?.trackTexture?.(calmPlasterTex);
        }
      }
      const matHallCalmPlaster = new THREE.MeshStandardMaterial({
        map: calmPlasterTex,
        color: 0xc8baa2,
        emissive: new THREE.Color(0x22170e),
        emissiveIntensity: 0.14,
        roughness: 0.89,
        metalness: 0.02,
      });
      this.scope?.trackMaterial?.(matHallCalmPlaster);

      if (typeof Image !== 'undefined' && typeof window !== 'undefined') {
        const loader = new THREE.TextureLoader();
        const loadPbrTex = (url, isColor, repX, repY) => {
          const tex = loader.load(url);
          tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(repX, repY);
          this.scope?.trackTexture?.(tex);
          return tex;
        };

        matHallTimber.map = loadPbrTex('./assets/textures/pbr_p0/dark_wood_diff_512.webp', true, 7, 4);
        matHallTimber.normalMap = loadPbrTex('./assets/textures/pbr_p0/dark_wood_nor_gl_512.webp', false, 7, 4);
        matHallTimber.normalScale = new THREE.Vector2(0.62, 0.62);
        matHallTimber.roughnessMap = loadPbrTex('./assets/textures/pbr_p0/dark_wood_rough_512.webp', false, 7, 4);
        matHallTimber.needsUpdate = true;

        matHallStone.map = loadPbrTex('./assets/textures/pbr_p0/stone_tiles_diff_512.webp', true, 3, 5);
        matHallStone.normalMap = loadPbrTex('./assets/textures/pbr_p0/stone_tiles_nor_gl_512.webp', false, 3, 5);
        matHallStone.normalScale = new THREE.Vector2(0.75, 0.75);
        matHallStone.roughnessMap = loadPbrTex('./assets/textures/pbr_p0/stone_tiles_rough_512.webp', false, 3, 5);
        matHallStone.needsUpdate = true;
      }

      this.frontHallMaterials = {
        timber: matHallTimber,
        lacquer: matHallLacquer,
        stone: matHallStone,
        celadon: matHallCeladon,
        calmPlaster: matHallCalmPlaster,
        ceiling: matHallCeiling,
      };
      if (this.zoneSurfaceMeshes.has('inn_front_hall')) {
        const surf = this.zoneSurfaceMeshes.get('inn_front_hall');
        if (surf.floor) surf.floor.material = matHallTimber;
      }

      const timberParts = [];
      const lacquerParts = [];
      const stoneParts = [];
      const brassParts = [];
      const celadonParts = [];
      const xuanParts = [];
      const calmPlasterParts = [];
      const ceilingParts = [];
      const clothParts = [];

      // 1. Layered Perimeter Wainscoting (Dado Y=0.35..1.32m), Calm Xuan Negative-Space Wall Bays, & Architectural Mullions
      for (const wz of [11.26, 22.74]) {
        for (const segX of [-6.65, 6.65]) {
          timberParts.push(bakePart(new THREE.BoxGeometry(10.5, 0.94, 0.12), segX, 0.82, wz));
          lacquerParts.push(bakePart(new THREE.BoxGeometry(10.55, 0.11, 0.16), segX, 0.405, wz));
          lacquerParts.push(bakePart(new THREE.BoxGeometry(10.55, 0.09, 0.16), segX, 1.31, wz));
          timberParts.push(bakePart(new THREE.BoxGeometry(10.55, 0.34, 0.22), segX, 3.88, wz));
        }
        for (const dx of [-1.42, 1.42]) {
          lacquerParts.push(bakePart(new THREE.CylinderGeometry(0.13, 0.15, 3.78, 10), dx, 2.24, wz));
          stoneParts.push(bakePart(new THREE.CylinderGeometry(0.19, 0.22, 0.18, 8), dx, 0.44, wz));
        }
        lacquerParts.push(bakePart(new THREE.BoxGeometry(3.2, 0.22, 0.28), 0, 2.86, wz));
        for (const mx of [-8.8, -5.2, 5.2, 8.8]) {
          timberParts.push(bakePart(new THREE.BoxGeometry(0.18, 3.65, 0.18), mx, 2.18, wz));
        }
      }

      // Break lattice repetition: Calm Xuan-plaster negative-space wall bays behind Manh Ba's Tea Alcove (North-East) & Outer Bays
      const northInnerZ = 11.29;
      const southInnerZ = 22.71;
      // Serene plaster alcove bays on North-East wall (X = 5.2..11.6) so Manh Ba's head is framed by calm parchment, not busy lattice bars!
      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(3.42, 2.38, 0.07), 7.0, 2.52, northInnerZ));
      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(2.85, 2.38, 0.07), 10.28, 2.52, northInnerZ));
      // Outer North-West & South corner bays in calm Xuan plaster (leaving central bays as intentional lattice windows)
      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(2.85, 2.38, 0.07), -10.28, 2.52, northInnerZ));
      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(2.85, 2.38, 0.07), -10.28, 2.52, southInnerZ));
      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(2.85, 2.38, 0.07), 10.28, 2.52, southInnerZ));

      // Framed Vertical Hanging Ink Scroll & Couplet Slips behind Manh Ba's Tea Table (X=6.25, Z=11.34)
      lacquerParts.push(bakePart(new THREE.BoxGeometry(1.18, 0.06, 0.06), 6.25, 3.36, 11.34));
      lacquerParts.push(bakePart(new THREE.CylinderGeometry(0.032, 0.032, 1.24, 8), 6.25, 1.72, 11.34, 0, 0, Math.PI * 0.5));
      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(1.02, 1.56, 0.03), 6.25, 2.54, 11.335));
      // Subtle cinnabar seal stamp on the scroll corner
      lacquerParts.push(bakePart(new THREE.BoxGeometry(0.08, 0.11, 0.036), 6.62, 1.94, 11.34));

      // West & East split wall segments (East wall behind Ta Van gets calm plaster panels instead of lattice wallpaper)
      for (const wx of [-11.74, 11.74]) {
        for (const segZ of [13.4, 20.6]) {
          timberParts.push(bakePart(new THREE.BoxGeometry(0.12, 0.94, 4.6), wx, 0.82, segZ));
          lacquerParts.push(bakePart(new THREE.BoxGeometry(0.16, 0.11, 4.65), wx, 0.405, segZ));
          lacquerParts.push(bakePart(new THREE.BoxGeometry(0.16, 0.09, 4.65), wx, 1.31, segZ));
          timberParts.push(bakePart(new THREE.BoxGeometry(0.22, 0.34, 4.65), wx, 3.88, segZ));
        }
        for (const dz of [15.72, 18.28]) {
          lacquerParts.push(bakePart(new THREE.CylinderGeometry(0.12, 0.14, 3.78, 10), wx, 2.24, dz));
        }
      }
      // East interior wall calm Xuan-plaster panels behind Reception zone
      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(0.07, 2.38, 4.35), 11.70, 2.52, 13.42));
      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(0.07, 2.38, 4.35), 11.70, 2.52, 20.58));
      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(0.07, 2.38, 2.15), -11.70, 2.52, 21.55));

      // 1B. Architectural Exposed Timber Ceiling Coffer, Rafters, Purlins & Ridge (eliminates #000000 ceiling void!)
      // Pitched warm cedar soffit boarding sloping gently up from eaves (Y=4.08) to central E-W ridge (Z=17.0, Y=4.74)
      ceilingParts.push(bakePart(new THREE.BoxGeometry(23.3, 0.08, 5.95), 0, 4.41, 14.12, 0.112, 0, 0));
      ceilingParts.push(bakePart(new THREE.BoxGeometry(23.3, 0.08, 5.95), 0, 4.41, 19.88, -0.112, 0, 0));
      // Central E-W ridge pole (Don Dong) & 4 purlins (Hoanh) catching warm upward lantern bounce
      timberParts.push(bakePart(new THREE.BoxGeometry(23.4, 0.22, 0.24), 0, 4.68, 17.0));
      for (const [pz, py] of [[12.6, 4.18], [14.8, 4.42], [19.2, 4.42], [21.4, 4.18]]) {
        timberParts.push(bakePart(new THREE.BoxGeometry(23.3, 0.14, 0.15), 0, py, pz));
      }
      // 5 Transverse N-S Tie-Beams (Xa Ngang), King-Posts (Tru Dau), & Pitched Principal Rafters (Keo)
      for (const rx of [-8.8, -5.2, 0.0, 5.2, 8.8]) {
        timberParts.push(bakePart(new THREE.BoxGeometry(0.22, 0.24, 11.4), rx, 3.96, 17.0));
        lacquerParts.push(bakePart(new THREE.BoxGeometry(0.20, 0.62, 0.20), rx, 4.34, 17.0));
        timberParts.push(bakePart(new THREE.BoxGeometry(0.14, 0.14, 5.85), rx, 4.34, 14.15, 0.112, 0, 0));
        timberParts.push(bakePart(new THREE.BoxGeometry(0.14, 0.14, 5.85), rx, 4.34, 19.85, -0.112, 0, 0));
      }

      // 2. Architectural Flush Bluestone Threshold Walkway (Y_top = 0.354m vs Y=0.350m wood floor -> 0 floating carpet slabs!)
      stoneParts.push(bakePart(new THREE.BoxGeometry(2.24, 0.012, 11.20), 0, 0.348, 17.0));
      stoneParts.push(bakePart(new THREE.BoxGeometry(3.40, 0.014, 1.05), 0, 0.349, 22.12));
      stoneParts.push(bakePart(new THREE.BoxGeometry(3.10, 0.014, 0.85), 0, 0.349, 11.88));
      // Flush dark walnut timber border kerbs framing the bluestone runner cleanly into the floorboards
      lacquerParts.push(bakePart(new THREE.BoxGeometry(0.09, 0.014, 11.22), -1.16, 0.349, 17.0));
      lacquerParts.push(bakePart(new THREE.BoxGeometry(0.09, 0.014, 11.22), 1.16, 0.349, 17.0));

      // 3. True Openwork Slatted Courtyard Screens at Z=11.45
      for (const sx of [-3.25, 3.25]) {
        lacquerParts.push(bakePart(new THREE.BoxGeometry(2.85, 0.10, 0.14), sx, 0.52, 11.45));
        lacquerParts.push(bakePart(new THREE.BoxGeometry(2.85, 0.12, 0.16), sx, 2.78, 11.45));
        lacquerParts.push(bakePart(new THREE.BoxGeometry(0.12, 2.36, 0.16), sx - 1.38, 1.65, 11.45));
        lacquerParts.push(bakePart(new THREE.BoxGeometry(0.12, 2.36, 0.16), sx + 1.38, 1.65, 11.45));
        stoneParts.push(bakePart(new THREE.BoxGeometry(0.28, 0.16, 0.44), sx - 1.38, 0.43, 11.45));
        stoneParts.push(bakePart(new THREE.BoxGeometry(0.28, 0.16, 0.44), sx + 1.38, 0.43, 11.45));
        timberParts.push(bakePart(new THREE.BoxGeometry(2.64, 0.52, 0.06), sx, 0.82, 11.45));
        calmPlasterParts.push(bakePart(new THREE.BoxGeometry(2.62, 0.24, 0.04), sx, 2.54, 11.45));
        for (let k = -5; k <= 5; k++) {
          timberParts.push(bakePart(new THREE.BoxGeometry(0.045, 1.34, 0.05), sx + k * 0.23, 1.75, 11.45));
        }
      }

      // 4. Sculpted Welcome Counter (X=+7.45, Z=16.5) + Stepped 3-Bay Archive & Apothecary Credenza Behind Ta Van
      timberParts.push(bakePart(new THREE.BoxGeometry(0.96, 0.94, 4.02), 7.45, 0.82, 16.5));
      // Recessed base kick-plinth & stepped overhanging crimson-lacquer counter top
      lacquerParts.push(bakePart(new THREE.BoxGeometry(1.04, 0.08, 4.12), 7.45, 0.39, 16.5));
      timberParts.push(bakePart(new THREE.BoxGeometry(1.16, 0.05, 4.24), 7.42, 1.315, 16.5));
      lacquerParts.push(bakePart(new THREE.BoxGeometry(1.26, 0.08, 4.34), 7.40, 1.38, 16.5));
      // 3 Recessed front coffer panels with antique brass backplates & ring pulls
      for (const pz of [15.1, 16.5, 17.9]) {
        lacquerParts.push(bakePart(new THREE.BoxGeometry(0.036, 0.68, 1.08), 6.95, 0.86, pz));
        timberParts.push(bakePart(new THREE.BoxGeometry(0.022, 0.50, 0.86), 6.92, 0.86, pz));
        brassParts.push(bakePart(new THREE.CylinderGeometry(0.042, 0.042, 0.014, 8), 6.902, 0.88, pz, 0, 0, Math.PI * 0.5));
        brassParts.push(bakePart(new THREE.TorusGeometry(0.026, 0.005, 5, 10), 6.892, 0.84, pz, 0, Math.PI * 0.5, 0));
      }
      for (const cz of [14.42, 18.58]) {
        lacquerParts.push(bakePart(new THREE.CylinderGeometry(0.08, 0.09, 1.04, 8), 6.96, 0.87, cz));
        brassParts.push(bakePart(new THREE.BoxGeometry(0.16, 0.09, 0.16), 6.96, 1.38, cz));
      }

      // Stepped 3-Bay Reception Archive & Tea-Apothecary Credenza (X=8.98, Z=14.9..18.1) - replaces giant plain brown box!
      // Lower drawer base chest across all 3 bays (Y=0.35..1.25m)
      timberParts.push(bakePart(new THREE.BoxGeometry(0.46, 0.88, 3.18), 8.98, 0.79, 16.5));
      lacquerParts.push(bakePart(new THREE.BoxGeometry(0.50, 0.05, 3.26), 8.96, 1.25, 16.5));
      // 6 Apothecary & Soul-Register Drawers (Bach Tu Ngan) facing -X with tiny brass pulls
      for (const dz of [15.22, 15.74, 16.26, 16.78, 17.30, 17.82]) {
        for (const dy of [0.62, 0.98]) {
          lacquerParts.push(bakePart(new THREE.BoxGeometry(0.03, 0.26, 0.44), 8.74, dy, dz));
          brassParts.push(bakePart(new THREE.BoxGeometry(0.018, 0.03, 0.06), 8.72, dy, dz));
        }
      }
      // Open stepped upper shelving frame (Center high bay Y=1.25..2.82m, North/South lower wings Y=1.25..2.28m -> stepped negative-space silhouette!)
      // Thin recessed Xuan-backed rear panel (X=9.17) + dark vertical stiles & horizontal shelf boards
      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(0.04, 1.50, 1.16), 9.15, 2.02, 16.5));
      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(0.04, 0.98, 0.94), 9.15, 1.76, 15.38));
      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(0.04, 0.98, 0.94), 9.15, 1.76, 17.62));
      for (const postZ of [14.92, 15.88, 17.12, 18.08]) {
        const isCenterPost = Math.abs(postZ - 16.5) < 0.7;
        const ph = isCenterPost ? 1.56 : 1.04;
        timberParts.push(bakePart(new THREE.BoxGeometry(0.38, ph, 0.07), 8.98, 1.26 + ph * 0.5, postZ));
      }
      // Horizontal cubby shelves + stepped crimson eaves caps
      timberParts.push(bakePart(new THREE.BoxGeometry(0.38, 0.045, 3.16), 8.98, 1.76, 16.5));
      timberParts.push(bakePart(new THREE.BoxGeometry(0.38, 0.045, 1.26), 8.98, 2.28, 16.5));
      lacquerParts.push(bakePart(new THREE.BoxGeometry(0.46, 0.065, 1.04), 8.96, 2.30, 15.40));
      lacquerParts.push(bakePart(new THREE.BoxGeometry(0.46, 0.065, 1.04), 8.96, 2.30, 17.60));
      lacquerParts.push(bakePart(new THREE.BoxGeometry(0.50, 0.08, 1.42), 8.95, 2.84, 16.5));
      // Vertical wooden ledger dossier slips, celadon tea canisters, & scroll bundles inside the open cubbies
      for (const [bx, by, bz] of [[8.92, 1.48, 15.25], [8.92, 1.48, 15.52], [8.92, 1.48, 17.48], [8.92, 1.48, 17.72], [8.92, 2.00, 16.22], [8.92, 2.00, 16.78]]) {
        lacquerParts.push(bakePart(new THREE.BoxGeometry(0.22, 0.34, 0.08), bx, by, bz));
      }
      for (const [cy, cz] of [[1.92, 15.38], [1.92, 17.62], [2.44, 16.50]]) {
        celadonParts.push(bakePart(new THREE.CylinderGeometry(0.065, 0.058, 0.17, 10), 8.90, cy, cz));
        lacquerParts.push(bakePart(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 10), 8.90, cy + 0.095, cz));
      }
      // Recessed aged Xuan-paper scroll rolls with crimson silk ribbon ties inside the credenza shelves (0 legacy cyan cylinders)
      for (const [sx, sy, sz] of [[8.96, 1.305, 16.30], [8.96, 1.305, 16.70], [8.96, 1.808, 17.56]]) {
        calmPlasterParts.push(bakePart(new THREE.CylinderGeometry(0.024, 0.024, 0.24, 8), sx, sy, sz, Math.PI * 0.5, 0.06, 0));
        lacquerParts.push(bakePart(new THREE.CylinderGeometry(0.0265, 0.0265, 0.024, 8), sx, sy, sz, Math.PI * 0.5, 0.06, 0));
        timberParts.push(bakePart(new THREE.CylinderGeometry(0.011, 0.011, 0.275, 6), sx, sy, sz, Math.PI * 0.5, 0.06, 0));
      }

      // Open Two-Page Thread-Bound Guest Register ("Sinh Tu Bo") on Welcome Counter
      lacquerParts.push(bakePart(new THREE.BoxGeometry(0.38, 0.018, 0.56), 7.22, 1.428, 16.48, 0, 0.06, 0));
      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(0.34, 0.024, 0.25), 7.22, 1.442, 16.34, 0.03, 0.06, 0));
      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(0.34, 0.024, 0.25), 7.22, 1.442, 16.62, -0.03, 0.06, 0));
      // Wooden Abacus ("Ban Tinh") with carved frame, center divider beam & brass bead rods
      lacquerParts.push(bakePart(new THREE.BoxGeometry(0.25, 0.032, 0.44), 7.26, 1.436, 17.26, 0, -0.10, 0));
      for (let r = -3; r <= 3; r++) {
        brassParts.push(bakePart(new THREE.CylinderGeometry(0.009, 0.009, 0.20, 6), 7.26, 1.454, 17.26 + r * 0.052, 0, -0.10, Math.PI * 0.5));
      }
      // Carved Inkstone, Brush Rest & Calligraphy Brush
      stoneParts.push(bakePart(new THREE.BoxGeometry(0.16, 0.026, 0.22), 7.28, 1.433, 15.86));
      timberParts.push(bakePart(new THREE.BoxGeometry(0.05, 0.04, 0.14), 7.38, 1.44, 15.70));
      timberParts.push(bakePart(new THREE.CylinderGeometry(0.008, 0.006, 0.22, 6), 7.36, 1.465, 15.70, 0, 0.18, Math.PI * 0.48));
      // Hooded Counter Brass & Warm Xuan Oil-Lantern
      brassParts.push(bakePart(new THREE.CylinderGeometry(0.085, 0.12, 0.06, 10), 7.16, 1.45, 15.32));
      brassParts.push(bakePart(new THREE.CylinderGeometry(0.028, 0.038, 0.18, 8), 7.16, 1.56, 15.32));
      brassParts.push(bakePart(new THREE.ConeGeometry(0.15, 0.10, 8), 7.16, 1.81, 15.32));
      xuanParts.push(bakePart(new THREE.CylinderGeometry(0.088, 0.078, 0.17, 10), 7.16, 1.70, 15.32));

      // 5. Manh Ba's Front Hall Ming-Style Tea Table (X=+5.35, Z=15.10), 4-Legged Round Stools & Muted Longquan Celadon Teaset
      timberParts.push(bakePart(new THREE.BoxGeometry(1.18, 0.055, 0.84), 5.35, 1.085, 15.10));
      lacquerParts.push(bakePart(new THREE.BoxGeometry(1.24, 0.038, 0.90), 5.35, 1.122, 15.10));
      // Carved waisted table apron rails & lower stretcher frame (sculpted Ming silhouette instead of plain slab)
      lacquerParts.push(bakePart(new THREE.BoxGeometry(1.06, 0.09, 0.04), 5.35, 1.01, 14.73));
      lacquerParts.push(bakePart(new THREE.BoxGeometry(1.06, 0.09, 0.04), 5.35, 1.01, 15.47));
      lacquerParts.push(bakePart(new THREE.BoxGeometry(0.04, 0.09, 0.74), 4.84, 1.01, 15.10));
      lacquerParts.push(bakePart(new THREE.BoxGeometry(0.04, 0.09, 0.74), 5.86, 1.01, 15.10));
      timberParts.push(bakePart(new THREE.BoxGeometry(1.02, 0.035, 0.035), 5.35, 0.52, 14.74));
      timberParts.push(bakePart(new THREE.BoxGeometry(1.02, 0.035, 0.035), 5.35, 0.52, 15.46));
      timberParts.push(bakePart(new THREE.BoxGeometry(0.38, 0.025, 0.68), 5.35, 0.53, 15.10));
      celadonParts.push(bakePart(new THREE.CylinderGeometry(0.072, 0.064, 0.16, 10), 5.35, 0.62, 15.10));
      for (const [lx, lz] of [[4.84, 14.74], [5.86, 14.74], [4.84, 15.46], [5.86, 15.46]]) {
        timberParts.push(bakePart(new THREE.CylinderGeometry(0.044, 0.034, 0.74, 8), lx, 0.72, lz));
      }
      // Two sculpted 4-legged round wooden tea stools with stretcher rings (replaces raw brown cylinder!)
      for (const [stx, stz] of [[4.50, 15.12], [5.26, 15.78]]) {
        lacquerParts.push(bakePart(new THREE.CylinderGeometry(0.21, 0.20, 0.055, 12), stx, 0.77, stz));
        timberParts.push(bakePart(new THREE.TorusGeometry(0.15, 0.016, 5, 12), stx, 0.49, stz, Math.PI * 0.5, 0, 0));
        for (let sl = 0; sl < 4; sl++) {
          const ang = (sl + 0.5) * Math.PI * 0.5;
          timberParts.push(
            bakePart(
              new THREE.CylinderGeometry(0.024, 0.019, 0.40, 6),
              stx + Math.cos(ang) * 0.14,
              0.55,
              stz + Math.sin(ang) * 0.14
            )
          );
        }
      }
      // Recessed dark-lacquer bamboo tea tray + Muted Longquan Celadon Teapot, Lid, Spout, Handle & 3 Cups
      lacquerParts.push(bakePart(new THREE.BoxGeometry(0.58, 0.026, 0.44), 5.32, 1.148, 15.10));
      timberParts.push(bakePart(new THREE.BoxGeometry(0.52, 0.012, 0.38), 5.32, 1.162, 15.10));
      const teapotProfile = [
        new THREE.Vector2(0.01, 0.0),
        new THREE.Vector2(0.082, 0.01),
        new THREE.Vector2(0.118, 0.072),
        new THREE.Vector2(0.098, 0.140),
        new THREE.Vector2(0.052, 0.168),
        new THREE.Vector2(0.064, 0.182),
        new THREE.Vector2(0.01, 0.198),
      ];
      celadonParts.push(bakePart(new THREE.LatheGeometry(teapotProfile, 14), 5.34, 1.165, 15.06));
      celadonParts.push(bakePart(new THREE.CylinderGeometry(0.013, 0.022, 0.105, 7), 5.22, 1.26, 15.06, 0, 0, 0.68));
      celadonParts.push(bakePart(new THREE.TorusGeometry(0.052, 0.011, 5, 10, Math.PI * 1.15), 5.45, 1.26, 15.06, 0, 0, -Math.PI * 0.5));
      for (const [cx, cz] of [[5.14, 15.22], [5.32, 15.25], [5.50, 15.18]]) {
        celadonParts.push(bakePart(new THREE.CylinderGeometry(0.042, 0.026, 0.052, 10), cx, 1.19, cz));
      }
      // Small brass charcoal tea-warmer lamp on table corner
      brassParts.push(bakePart(new THREE.CylinderGeometry(0.072, 0.086, 0.085, 8), 5.68, 1.18, 14.88));
      xuanParts.push(bakePart(new THREE.CylinderGeometry(0.058, 0.058, 0.10, 8), 5.68, 1.255, 14.88));
      brassParts.push(bakePart(new THREE.ConeGeometry(0.082, 0.05, 8), 5.68, 1.325, 14.88));

      // 6. Sculpted Scholar Waiting Bench & Indigo Cloth Book-Pack near Ninh Thien Hanh (X=4.32, Z=18.34)
      // (Replaces 3 plain brown boxes + stark white cylinder with mortised bench + cloth book-bundle & scroll case!)
      timberParts.push(bakePart(new THREE.BoxGeometry(1.38, 0.055, 0.42), 4.32, 0.785, 18.34));
      lacquerParts.push(bakePart(new THREE.BoxGeometry(1.26, 0.065, 0.32), 4.32, 0.73, 18.34));
      for (const bx of [3.78, 4.86]) {
        timberParts.push(bakePart(new THREE.CylinderGeometry(0.032, 0.026, 0.42, 6), bx, 0.56, 18.20, -0.08, 0, 0));
        timberParts.push(bakePart(new THREE.CylinderGeometry(0.032, 0.026, 0.42, 6), bx, 0.56, 18.48, 0.08, 0, 0));
        timberParts.push(bakePart(new THREE.BoxGeometry(0.04, 0.04, 0.30), bx, 0.48, 18.34));
      }
      timberParts.push(bakePart(new THREE.BoxGeometry(1.08, 0.035, 0.04), 4.32, 0.48, 18.34));
      // Low, natural stack of 2 thin thread-stitched classical books (~0.054m total height, dark charcoal-indigo covers + Xuan page edges) + 1 slim scroll
      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(0.272, 0.021, 0.194), 4.16, 0.826, 18.33, 0, 0.11, 0));
      clothParts.push(bakePart(new THREE.BoxGeometry(0.284, 0.004, 0.204), 4.16, 0.8145, 18.33, 0, 0.11, 0));
      clothParts.push(bakePart(new THREE.BoxGeometry(0.284, 0.004, 0.204), 4.16, 0.8385, 18.33, 0, 0.11, 0));
      clothParts.push(bakePart(new THREE.BoxGeometry(0.014, 0.028, 0.205), 4.025, 0.8265, 18.315, 0, 0.11, 0));

      calmPlasterParts.push(bakePart(new THREE.BoxGeometry(0.254, 0.019, 0.180), 4.17, 0.852, 18.335, 0, 0.25, 0));
      clothParts.push(bakePart(new THREE.BoxGeometry(0.266, 0.004, 0.190), 4.17, 0.8415, 18.335, 0, 0.25, 0));
      clothParts.push(bakePart(new THREE.BoxGeometry(0.266, 0.004, 0.190), 4.17, 0.8635, 18.335, 0, 0.25, 0));
      lacquerParts.push(bakePart(new THREE.BoxGeometry(0.055, 0.002, 0.135), 4.20, 0.866, 18.34, 0, 0.25, 0));

      calmPlasterParts.push(bakePart(new THREE.CylinderGeometry(0.020, 0.020, 0.27, 8), 4.46, 0.833, 18.35, 0.08, 0.24, Math.PI * 0.5));
      lacquerParts.push(bakePart(new THREE.CylinderGeometry(0.022, 0.022, 0.024, 8), 4.46, 0.833, 18.35, 0.08, 0.24, Math.PI * 0.5));

      // South Gate Plaque arch beams + East stairs up to Floor 1
      timberParts.push(bakePart(new THREE.BoxGeometry(7.2, 0.65, 0.45), 0, 4.8, 22.8));
      for (let s = 0; s < 12; s++) {
        const t = s / 11;
        timberParts.push(bakePart(new THREE.BoxGeometry(2.0, 0.32, 0.58), 9.5, 0.52 + t * 3.9, 13.0 - t * 5.2));
      }

      const hallTimber = mergeBakedParts(timberParts, matHallTimber, { castShadow: false, receiveShadow: true, name: 'front_hall_timber' });
      const hallLacquer = mergeBakedParts(lacquerParts, matHallLacquer, { castShadow: false, receiveShadow: true, name: 'front_hall_lacquer' });
      const hallStone = mergeBakedParts(stoneParts, matHallStone, { castShadow: false, receiveShadow: true, name: 'front_hall_stone_path' });
      const hallBrass = mergeBakedParts(brassParts, matGold, { castShadow: false, receiveShadow: false, name: 'front_hall_brass_props' });
      const hallCeladon = mergeBakedParts(celadonParts, matHallCeladon, { castShadow: false, receiveShadow: true, name: 'front_hall_celadon_teaset' });
      const hallCalmPlaster = mergeBakedParts(calmPlasterParts, matHallCalmPlaster, { castShadow: false, receiveShadow: true, name: 'front_hall_calm_plaster' });
      const hallCeiling = mergeBakedParts(ceilingParts, matHallCeiling, { castShadow: false, receiveShadow: false, name: 'front_hall_ceiling_soffit' });
      const hallCloth = mergeBakedParts(clothParts, matScholarCloth, { castShadow: false, receiveShadow: true, name: 'front_hall_scholar_bundle' });

      const matWarmLampXuan = new THREE.MeshStandardMaterial({
        color: 0xf4e0ba,
        emissive: new THREE.Color(0xd68e38),
        emissiveIntensity: 0.62,
        roughness: 0.65,
        metalness: 0.02,
      });
      this.scope?.trackMaterial?.(matWarmLampXuan);
      const hallXuan = mergeBakedParts(xuanParts, matWarmLampXuan, { castShadow: false, receiveShadow: false, name: 'front_hall_warm_xuan_props' });

      if (hallTimber) grp.add(hallTimber);
      if (hallLacquer) grp.add(hallLacquer);
      if (hallStone) grp.add(hallStone);
      if (hallBrass) grp.add(hallBrass);
      if (hallCeladon) grp.add(hallCeladon);
      if (hallCalmPlaster) {
        grp.add(hallCalmPlaster);
        this.cameraColliders.push(hallCalmPlaster);
      }
      if (hallCeiling) {
        hallCeiling.userData.fadesOnOcclude = true;
        grp.add(hallCeiling);
        this.occludableMeshes.push(hallCeiling);
      }
      if (hallCloth) grp.add(hallCloth);
      if (hallXuan) grp.add(hallXuan);

      // Gentle rising soft radial-mist tea steam above Manh Ba's celadon teapot (PlaneGeometry + 32x32 radial alpha CanvasTexture, 0 Sphere/Icosahedron/Octahedron facets!)
      let steamMistTex = null;
      if (typeof document !== 'undefined') {
        const scnv = document.createElement('canvas');
        scnv.width = 32;
        scnv.height = 32;
        const sctx = scnv.getContext('2d');
        if (sctx) {
          const grad = sctx.createRadialGradient(16, 16, 1, 16, 16, 15.5);
          grad.addColorStop(0.0, 'rgba(232, 240, 236, 1.0)');
          grad.addColorStop(0.45, 'rgba(224, 235, 230, 0.52)');
          grad.addColorStop(1.0, 'rgba(224, 235, 230, 0.0)');
          sctx.fillStyle = grad;
          sctx.fillRect(0, 0, 32, 32);
          steamMistTex = new THREE.CanvasTexture(scnv);
          this.scope?.trackTexture?.(steamMistTex);
        }
      }
      const steamGeo = new THREE.PlaneGeometry(0.088, 0.118);
      const steamMat = new THREE.MeshBasicMaterial({
        map: steamMistTex,
        color: 0xe6f0ec,
        transparent: true,
        opacity: 0.13,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.scope?.trackGeometry?.(steamGeo);
      this.scope?.trackMaterial?.(steamMat);
      const steamCount = 8;
      const teaSteamInst = new THREE.InstancedMesh(steamGeo, steamMat, steamCount);
      teaSteamInst.name = 'front_hall_tea_steam';
      this._frontHallTeaSteam = teaSteamInst;
      this._frontHallTeaSteamSeeds = [];
      for (let i = 0; i < steamCount; i++) {
        this._frontHallTeaSteamSeeds.push({
          ox: 5.29 + ((i % 3) - 1) * 0.022,
          oy: 1.36,
          oz: 15.06 + ((i % 2) - 0.5) * 0.022,
          phase: (i / steamCount) * 2.4,
          speed: 0.16 + (i % 3) * 0.035,
          baseYaw: (i % 2) * 1.12,
        });
      }
      grp.add(teaSteamInst);

      // Gold Plaque "Tam Sinh Quán" + Tally Board
      const plaqueParts = [
        bakePart(new THREE.BoxGeometry(3.4, 0.9, 0.12), 0, 4.8, 23.1),
        bakePart(new THREE.BoxGeometry(0.45, 0.08, 0.3), 7.3, 1.54, 16.0),
      ];
      const plaqueMesh = mergeBakedParts(plaqueParts, matGold, { name: 'front_hall_plaque' });
      if (plaqueMesh) this._registerStageObj(4, plaqueMesh) && grp.add(plaqueMesh);

      const counterInteract = new THREE.Group();
      counterInteract.position.set(7.25, 1.35, 16.5);
      counterInteract.userData.interactable = {
        id: 'inn_welcome_counter',
        labelKey: 'gp.prompt.p0.counter',
        label: 'Xem sổ quán · Quầy Tiếp Khách',
        secondaryLabelKey: 'gp.prompt.p0.counter_reno',
        secondaryLabel: 'Tu sửa quán',
        primaryAction: 'open_tally',
        secondaryAction: 'open_renovation',
        zoneId: 'inn_front_hall',
        priority: 0.95,
        anchorOffset: new THREE.Vector3(0, 0.9, 0),
      };
      grp.add(counterInteract);
      this.interactables.push(counterInteract);

      lanternTransforms.push({ x: -3.5, y: 3.6, z: 22.8 });
      lanternTransforms.push({ x: 3.5, y: 3.6, z: 22.8 });
      lanternTransforms.push({ x: 6.45, y: 3.38, z: 16.25 });
      lanternTransforms.push({ x: 5.35, y: 3.35, z: 14.95 });
    }

    // ------------------------------------------------------------------------
    // ZONE 02: inn_guest_room (Dãy Khách Phòng Đơn, Song Nhân, Đặc Chế)
    // ------------------------------------------------------------------------
    {
      const spec = INN_ZONE_SPECS[1];
      const grp = this.zoneGroups.get(spec.zoneId);
      addFloorAndShell(spec, {
        floorColor: 0x744d35,
        wallColor: 0xe3d6c1,
        openSides: { west: 'door', north: 'door', south: 'door' },
      });

      const parts = [];
      // Partition wall separating Single (Z > 0) and Twin Soul (Z < 0) with doorway at X=13.5
      parts.push(bakePart(new THREE.BoxGeometry(7.5, 3.3, 0.22), 18.8, 2.15, 0.0));
      // Single chamber bed (X=19.2, Z=4.5) & tea table (X=15.0, Z=8.2)
      parts.push(bakePart(new THREE.BoxGeometry(2.2, 0.55, 1.6), 19.2, 0.78, 4.5));
      parts.push(bakePart(new THREE.BoxGeometry(1.1, 0.45, 1.1), 15.0, 0.73, 8.2));
      // Twin Soul chamber 2 beds (Z=-3.2 and Z=-6.4)
      parts.push(bakePart(new THREE.BoxGeometry(2.1, 0.55, 1.4), 19.2, 0.78, -3.2));
      parts.push(bakePart(new THREE.BoxGeometry(2.1, 0.55, 1.4), 19.2, 0.78, -6.4));

      const guestMesh = mergeBakedParts(parts, matTimber, { castShadow: false, name: 'guest_room_furn' });
      if (guestMesh) grp.add(guestMesh);
      lanternTransforms.push({ x: 14.0, y: 3.1, z: 4.0 }, { x: 14.0, y: 3.1, z: -4.0 });
    }

    // ------------------------------------------------------------------------
    // ZONE 03: inn_upper_room (Thượng Phòng Lầu 2 + Ban công Vong Xuyên - Stage 3)
    // ------------------------------------------------------------------------
    {
      const spec = INN_ZONE_SPECS[2];
      const grp = this.zoneGroups.get(spec.zoneId);
      addFloorAndShell(spec, {
        floorColor: 0x6b4228,
        wallColor: 0xe9dec8,
        openSides: { east: 'door', west: true },
      });

      // Stage 1/2 basic timber deck + Stage 3 Canopy Bed, Moon Window & Cantilevered West Balcony
      const baseParts = [
        bakePart(new THREE.BoxGeometry(0.24, 3.4, 5.2), -25.1, 6.2, -15.2),
        bakePart(new THREE.BoxGeometry(0.24, 3.4, 4.2), -25.1, 6.2, -3.2),
      ];
      const baseUpper = mergeBakedParts(baseParts, matTimber, { castShadow: false, name: 'upper_room_frame' });
      if (baseUpper) grp.add(baseUpper);

      const s3Parts = [
        // 4-poster canopy bed
        bakePart(new THREE.BoxGeometry(2.4, 0.55, 2.0), -16.0, 4.78, -13.0),
        bakePart(new THREE.BoxGeometry(0.12, 2.4, 0.12), -17.1, 5.7, -13.9),
        bakePart(new THREE.BoxGeometry(0.12, 2.4, 0.12), -14.9, 5.7, -13.9),
        bakePart(new THREE.BoxGeometry(0.12, 2.4, 0.12), -17.1, 5.7, -12.1),
        bakePart(new THREE.BoxGeometry(0.12, 2.4, 0.12), -14.9, 5.7, -12.1),
        bakePart(new THREE.BoxGeometry(2.5, 0.12, 2.1), -16.0, 6.95, -13.0),
        // Cantilevered West River Balcony X:[-26..-25], Z:[-13..-6] (Ta Canh Axis #1)
        bakePart(new THREE.BoxGeometry(1.4, 0.18, 7.6), -25.5, 4.45, -9.5),
        bakePart(new THREE.BoxGeometry(0.12, 0.95, 7.6), -26.05, 5.02, -9.5),
        bakePart(new THREE.BoxGeometry(1.2, 0.95, 0.12), -25.5, 5.02, -13.2),
        bakePart(new THREE.BoxGeometry(1.2, 0.95, 0.12), -25.5, 5.02, -5.8),
        // Moon Window circular frame framing Wangchuan River
        bakePart(new THREE.TorusGeometry(1.25, 0.12, 8, 20), -25.0, 6.1, -4.6, 0, Math.PI * 0.5, 0),
      ];
      const upperS3 = mergeBakedParts(s3Parts, matLacquer, { castShadow: true, name: 'upper_room_stage3' });
      if (upperS3) {
        this._registerStageObj(3, upperS3);
        grp.add(upperS3);
      }
      lanternTransforms.push({ x: -25.3, y: 7.0, z: -9.5 }, { x: -16.0, y: 7.3, z: -8.0 });
    }

    // ------------------------------------------------------------------------
    // ZONE 04: inn_dining_hall (Thiện Đường Thông Tầng + Bàn Cửa Sổ Vong Xuyên)
    // ------------------------------------------------------------------------
    {
      const spec = INN_ZONE_SPECS[3];
      const grp = this.zoneGroups.get(spec.zoneId);
      addFloorAndShell(spec, {
        floorColor: 0x6f472e,
        wallColor: 0xdfd1bb,
        openSides: { east: 'door', north: 'door', south: 'door' },
        windowWest: true,
        doubleHeight: true,
      });

      const parts = [];
      // Mezzanine railing at Z=-0.8, Y=4.3
      parts.push(bakePart(new THREE.BoxGeometry(12.6, 0.95, 0.18), -18.0, 4.7, -0.8));
      // Central octagonal lantern pillar
      parts.push(bakePart(new THREE.CylinderGeometry(0.32, 0.38, 7.2, 8), -18.0, 3.95, 5.0));
      // 4 octagonal tables + river-view window table at (-24.2, 0.35, 5.0)
      const tableCoords = [
        [-15.5, 3.0],
        [-15.5, 7.5],
        [-20.5, 2.5],
        [-20.5, 7.8],
        [-24.0, 5.0], // West window Ta Canh table_west_window_01
      ];
      for (const [tx, tz] of tableCoords) {
        parts.push(bakePart(new THREE.CylinderGeometry(0.75, 0.72, 0.12, 8), tx, 1.12, tz));
        parts.push(bakePart(new THREE.CylinderGeometry(0.14, 0.22, 0.75, 8), tx, 0.72, tz));
        parts.push(bakePart(new THREE.BoxGeometry(0.4, 0.42, 0.4), tx + 0.95, 0.56, tz));
        parts.push(bakePart(new THREE.BoxGeometry(0.4, 0.42, 0.4), tx - 0.95, 0.56, tz));
        batchBowlTransforms.push({ x: tx, y: 1.24, z: tz, s: 1.0 });
      }

      const diningMesh = mergeBakedParts(parts, matTimber, { castShadow: false, name: 'dining_hall_furn' });
      if (diningMesh) grp.add(diningMesh);

      // River-view table interactable (Exact contract position (-24.2, 0.35, 5.0))
      const riverTableObj = new THREE.Group();
      riverTableObj.position.set(-24.2, 0.35, 5.0);
      riverTableObj.userData.interactable = {
        id: 'table_west_window_01',
        tableId: 'table_west_window_01',
        labelKey: 'inn_serve_table',
        label: 'Dâng Canh Bàn Cửa Sổ',
        secondaryLabelKey: 'inn_dining_hall',
        secondaryLabel: 'Thiện Đường',
        primaryAction: 'serve_table',
        secondaryAction: 'inspect_table',
        zoneId: 'inn_dining_hall',
        priority: 1.0,
        anchorOffset: new THREE.Vector3(0, 1.25, 0),
      };
      grp.add(riverTableObj);
      this.interactables.push(riverTableObj);
      this.riverTableTarget = {
        tableId: 'table_west_window_01',
        position: { x: -24.2, y: 0.35, z: 5.0 },
        interactable: riverTableObj,
      };

      lanternTransforms.push(
        { x: -18.0, y: 5.8, z: 5.0 },
        { x: -23.5, y: 3.8, z: 5.0 },
        { x: -14.5, y: 3.8, z: 2.5 }
      );
    }

    // ------------------------------------------------------------------------
    // ZONE 05: inn_kitchen (Trù Phòng Tactile Workbench + Sculpted Bronze Cauldron + SoupShader)
    // ------------------------------------------------------------------------
    {
      const spec = INN_ZONE_SPECS[4];
      const grp = this.zoneGroups.get(spec.zoneId);
      addFloorAndShell(spec, {
        floorColor: 0x56463e,
        wallColor: 0xd4c6b2,
        openSides: { south: 'door', north: 'door', east: 'door' },
      });

      const kitchenKit = buildTactileKitchenWorkbench({
        kitchenGroup: grp,
        matTimber,
        matStone,
        matLacquer,
        matCopper,
        matCeladon,
        matGold,
      });
      this._kitchenRig = kitchenKit;
      this.cookingStations = kitchenKit.cookingStations;
      for (const item of kitchenKit.interactables) {
        this.interactables.push(item);
      }

      lanternTransforms.push(
        { x: -18.2, y: 3.32, z: -4.2 },
        { x: -15.2, y: 3.32, z: -4.2 },
        { x: -16.6, y: 3.25, z: -8.6 }
      );
    }

    // ------------------------------------------------------------------------
    // ZONE 06: inn_storage (Khố Phòng)
    // ------------------------------------------------------------------------
    {
      const spec = INN_ZONE_SPECS[5];
      const grp = this.zoneGroups.get(spec.zoneId);
      addFloorAndShell(spec, {
        floorColor: 0x4b423b,
        wallColor: 0xcabca6,
        openSides: { south: 'door', east: 'door' },
      });
      const rackParts = [
        bakePart(new THREE.BoxGeometry(0.8, 2.4, 4.4), -24.2, 1.3, -14.5),
        bakePart(new THREE.BoxGeometry(2.8, 0.28, 1.6), -20.5, 0.24, -16.8),
      ];
      const rackMesh = mergeBakedParts(rackParts, matTimber, { name: 'storage_racks' });
      if (rackMesh) grp.add(rackMesh);
      batchJarTransforms.push(
        { x: -23.0, y: 0.55, z: -16.2, s: 1.0 },
        { x: -21.8, y: 0.55, z: -16.2, s: 1.0 },
        { x: -20.6, y: 0.55, z: -16.2, s: 1.0 }
      );
    }

    // ------------------------------------------------------------------------
    // ZONE 07: inn_apothecary (Dược Phòng: Bách Tử Quỹ + Dược Niễn)
    // ------------------------------------------------------------------------
    {
      const spec = INN_ZONE_SPECS[6];
      const grp = this.zoneGroups.get(spec.zoneId);
      addFloorAndShell(spec, {
        floorColor: 0x61442d,
        wallColor: 0xdfd3be,
        openSides: { east: 'door', west: 'door', north: 'door' },
      });
      const apothParts = [
        // Bách Tử Quỹ cabinet along north wall
        bakePart(new THREE.BoxGeometry(4.8, 2.7, 0.75), -14.5, 1.55, -17.3),
        // Dược Niễn grinding table
        bakePart(new THREE.BoxGeometry(2.0, 0.85, 1.1), -14.5, 0.62, -14.0),
      ];
      const apothMesh = mergeBakedParts(apothParts, matLacquer, { name: 'apothecary_cabinet' });
      if (apothMesh) grp.add(apothMesh);
      batchBowlTransforms.push({ x: -14.5, y: 1.12, z: -14.0, s: 1.1 });
    }

    // ------------------------------------------------------------------------
    // ZONE 08: inn_player_room (Tĩnh Thất Lầu 2)
    // ------------------------------------------------------------------------
    {
      const spec = INN_ZONE_SPECS[7];
      const grp = this.zoneGroups.get(spec.zoneId);
      addFloorAndShell(spec, {
        floorColor: 0x6e472d,
        wallColor: 0xe6dac5,
        openSides: { west: 'door', north: 'door' },
      });
      const pParts = [
        bakePart(new THREE.BoxGeometry(2.2, 0.55, 1.6), 20.0, 4.78, -10.5),
        bakePart(new THREE.BoxGeometry(1.8, 0.78, 0.9), 17.5, 4.89, -13.8),
        bakePart(new THREE.BoxGeometry(2.6, 2.2, 0.45), 17.5, 5.6, -6.6), // Đa Bảo Các keepsake shelf
      ];
      const playerRoomMesh = mergeBakedParts(pParts, matTimber, { name: 'player_room_furn' });
      if (playerRoomMesh) grp.add(playerRoomMesh);
      batchScrollTransforms.push({ x: 17.3, y: 5.36, z: -13.8, s: 1.0 });
    }

    // ------------------------------------------------------------------------
    // ZONE 09: inn_mengpo_room (U Cư Mạnh Bà - No bedroom clutter)
    // ------------------------------------------------------------------------
    {
      const spec = INN_ZONE_SPECS[8];
      const grp = this.zoneGroups.get(spec.zoneId);
      addFloorAndShell(spec, {
        floorColor: 0x4f3524,
        wallColor: 0xd9ceba,
        openSides: { south: 'door', west: 'door' },
      });
      const mParts = [
        // Low tea mat & celadon tea table
        bakePart(new THREE.BoxGeometry(1.8, 0.34, 1.2), 10.5, 4.97, -20.5),
        // Sealed archive cabinets
        bakePart(new THREE.BoxGeometry(3.2, 2.4, 0.65), 13.0, 6.0, -23.6),
      ];
      const mpMesh = mergeBakedParts(mParts, matTimber, { name: 'mengpo_room_furn' });
      if (mpMesh) grp.add(mpMesh);
      batchBowlTransforms.push({ x: 10.5, y: 5.2, z: -20.5, s: 0.9 });
    }

    // ------------------------------------------------------------------------
    // ZONE 10: inn_herb_garden (Dược Viên - Terraced beds, red bridge, lotus pond, glasshouse)
    // ------------------------------------------------------------------------
    {
      const spec = INN_ZONE_SPECS[9];
      const grp = this.zoneGroups.get(spec.zoneId);
      const gardenParts = [];
      // 3 terraced ground tiers
      gardenParts.push(bakePart(new THREE.BoxGeometry(56, 0.5, 13), 0, 0.25, -32.5));
      gardenParts.push(bakePart(new THREE.BoxGeometry(56, 1.5, 15), 0, 0.75, -45.5));
      gardenParts.push(bakePart(new THREE.BoxGeometry(56, 2.7, 18), 0, 1.35, -61.0));
      // Stone ramp central steps connecting terraces
      for (let i = 0; i < 8; i++) {
        const t = i / 7;
        gardenParts.push(bakePart(new THREE.BoxGeometry(5.0, 0.4, 1.2), 0, 0.5 + t * 1.0, -38.5 - t * 5.2));
        gardenParts.push(bakePart(new THREE.BoxGeometry(5.0, 0.4, 1.2), 0, 1.5 + t * 1.2, -52.5 - t * 5.2));
      }
      const terraceMesh = mergeBakedParts(gardenParts, matGardenEarth, { receiveShadow: true, name: 'herb_garden_terraces' });
      if (terraceMesh) grp.add(terraceMesh);

      // Glowing Spirit Lotus Pond (Hồ Linh Liên) at Z=-44
      const pondWater = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), matWater);
      pondWater.rotation.x = -Math.PI * 0.5;
      pondWater.position.set(0, 1.56, -45.0);
      grp.add(pondWater);

      // Curved red wooden bridge over pond
      const bridgeParts = [];
      for (let b = 0; b < 9; b++) {
        const t = (b / 8) - 0.5;
        const bz = -45.0 + t * 8.6;
        const by = 1.65 + Math.cos(t * Math.PI) * 0.65;
        bridgeParts.push(bakePart(new THREE.BoxGeometry(2.6, 0.16, 1.1), 0, by, bz, t * -0.25, 0, 0));
      }
      const redBridge = mergeBakedParts(bridgeParts, matLacquer, { castShadow: true, name: 'garden_red_bridge' });
      if (redBridge) grp.add(redBridge);

      // Tool shed (-16, 0.5, -34)
      const shed = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 3.0), matTimber);
      shed.position.set(-16.0, 1.8, -34.0);
      grp.add(shed);

      // Stage 3 Glasshouse nursery (14, 1.5, -56)
      const ghGroup = new THREE.Group();
      const ghFrame = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.3, 5.2), matTimber);
      ghFrame.position.set(14.0, 1.65, -56.0);
      const ghGlass = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.2, 4.8), matGlass);
      ghGlass.position.set(14.0, 3.3, -56.0);
      ghGroup.add(ghFrame, ghGlass);
      this._registerStageObj(3, ghGroup);
      grp.add(ghGroup);

      // 12 interactive soil beds (plot_01..plot_12)
      const soilGeo = new THREE.BoxGeometry(2.4, 0.22, 1.7);
      const weedGeo = new THREE.ConeGeometry(0.14, 0.36, 5);
      const weedMat = new THREE.MeshStandardMaterial({ color: 0x4b8043, roughness: 0.82 });
      const sproutGeo = mergeGeometries([
        bakePart(new THREE.ConeGeometry(0.22, 0.52, 6), -0.4, 0.24, 0),
        bakePart(new THREE.ConeGeometry(0.20, 0.46, 6), 0.4, 0.22, 0.15),
      ], false);
      const sproutMat = new THREE.MeshStandardMaterial({ color: 0x5ed6a8, emissive: 0x1d6852, emissiveIntensity: 0.45, roughness: 0.38 });

      const bedCoords = [
        [-11.0, 0.5, -31.0], [-7.0, 0.5, -31.0], [7.0, 0.5, -31.0], [11.0, 0.5, -31.0],
        [-13.0, 1.5, -43.0], [-13.0, 1.5, -47.0], [13.0, 1.5, -43.0], [13.0, 1.5, -47.0],
        [-10.0, 2.7, -60.0], [-5.5, 2.7, -60.0], [5.5, 2.7, -60.0], [10.0, 2.7, -60.0],
      ];

      bedCoords.forEach(([bx, by, bz], idx) => {
        const plotId = `plot_${String(idx + 1).padStart(2, '0')}`;
        const plotGroup = new THREE.Group();
        plotGroup.position.set(bx, by, bz);

        const soilMaterial = new THREE.MeshStandardMaterial({
          color: 0x6b4c35,
          roughness: 0.92,
          metalness: 0.04,
        });
        const soilMesh = new THREE.Mesh(soilGeo, soilMaterial);
        soilMesh.position.y = 0.11;
        soilMesh.receiveShadow = true;

        const cropGroup = new THREE.Group();
        cropGroup.position.y = 0.22;
        cropGroup.visible = false;
        const sproutMesh = new THREE.Mesh(sproutGeo, sproutMat);
        cropGroup.add(sproutMesh);

        const weedMesh = new THREE.Mesh(weedGeo, weedMat);
        weedMesh.position.set(0.65, 0.32, 0.25);
        weedMesh.visible = idx % 3 === 0;

        plotGroup.add(soilMesh, cropGroup, weedMesh);
        plotGroup.userData.interactable = {
          id: plotId,
          plotId,
          labelKey: 'garden_bed_label',
          label: 'Luống Thảo Dược',
          secondaryLabelKey: 'garden_apply_tool',
          secondaryLabel: 'Thao Tác Luống Này',
          primaryAction: 'open_gardening',
          secondaryAction: 'garden_quick_tool',
          zoneId: 'inn_herb_garden',
          priority: 0.95,
          anchorOffset: new THREE.Vector3(0, 0.9, 0),
        };
        grp.add(plotGroup);
        this.interactables.push(plotGroup);
        this.gardenPlots.push({
          plotId,
          zoneId: 'inn_herb_garden',
          position: { x: bx, y: by, z: bz },
          soilMesh,
          soilMaterial,
          cropGroup,
          weedMesh,
          isSpiritHerbShore: false,
        });
      });

      // Lakeside glowing spirit herbs (Nguyệt Liên & Lệ Bỉ Ngạn)
      const spiritSpecs = [
        { plotId: 'spirit_nguyet_lien_01', herbId: 'nguyet_lien', x: -7.5, y: 1.56, z: -41.2, color: 0x5ef2d6 },
        { plotId: 'spirit_nguyet_lien_02', herbId: 'nguyet_lien', x: -6.2, y: 1.56, z: -48.6, color: 0x5ef2d6 },
        { plotId: 'spirit_nguyet_lien_03', herbId: 'nguyet_lien', x: 6.4, y: 1.56, z: -41.2, color: 0x5ef2d6 },
        { plotId: 'spirit_nguyet_lien_04', herbId: 'nguyet_lien', x: 7.4, y: 1.56, z: -48.6, color: 0x5ef2d6 },
        { plotId: 'spirit_le_bi_ngan_01', herbId: 'le_bi_ngan', x: -9.0, y: 1.56, z: -45.0, color: 0xe6495c },
        { plotId: 'spirit_le_bi_ngan_02', herbId: 'le_bi_ngan', x: 9.0, y: 1.56, z: -45.0, color: 0xe6495c },
      ];
      const spiritGeo = new THREE.OctahedronGeometry(0.28, 1);
      const spiritLotusMat = new THREE.MeshStandardMaterial({ color: 0x5ef2d6, emissive: 0x5ef2d6, emissiveIntensity: 0.72, roughness: 0.25 });
      const spiritLilyMat = new THREE.MeshStandardMaterial({ color: 0xe6495c, emissive: 0xe6495c, emissiveIntensity: 0.72, roughness: 0.25 });
      const spiritSoilMat = new THREE.MeshStandardMaterial({ color: 0x362417, roughness: 0.42 });
      for (const sp of spiritSpecs) {
        const spGrp = new THREE.Group();
        spGrp.position.set(sp.x, sp.y, sp.z);
        const cropGroup = new THREE.Group();
        const blossom = new THREE.Mesh(
          spiritGeo,
          sp.herbId === 'le_bi_ngan' ? spiritLilyMat : spiritLotusMat
        );
        blossom.position.y = 0.28;
        cropGroup.add(blossom);
        spGrp.add(cropGroup);
        spGrp.userData.interactable = {
          id: sp.plotId,
          plotId: sp.plotId,
          defaultHerbId: sp.herbId,
          labelKey: 'garden_spirit_shore',
          label: 'Linh Thảo Ven Hồ',
          secondaryLabelKey: 'garden_tool_shears',
          secondaryLabel: 'Kéo Thu Hái',
          primaryAction: 'harvest_spirit_herb',
          secondaryAction: 'open_gardening',
          zoneId: 'inn_herb_garden',
          priority: 0.9,
          anchorOffset: new THREE.Vector3(0, 0.75, 0),
        };
        grp.add(spGrp);
        this.interactables.push(spGrp);
        this.gardenPlots.push({
          plotId: sp.plotId,
          zoneId: 'inn_herb_garden',
          position: { x: sp.x, y: sp.y, z: sp.z },
          soilMesh: null,
          soilMaterial: spiritSoilMat,
          cropGroup,
          weedMesh: null,
          isSpiritHerbShore: true,
          defaultHerbId: sp.herbId,
        });
      }
    }

    // ------------------------------------------------------------------------
    // ZONE 11: inn_courtyard (Hậu Viện & Thiên Tỉnh + Hồ Thủy Tạ + Hồi Lang + Cây Đào Cổ Thụ)
    // ------------------------------------------------------------------------
    {
      const spec = INN_ZONE_SPECS[10];
      const grp = this.zoneGroups.get(spec.zoneId);
      // Sculpted Ancient Peach Blossom Tree + Multi-Petal Canopy + Continuous Swirling Falling Petals (0 SphereGeometry!)
      this._peachTreeRig = buildAncientCourtyardPeachTrees({
        courtyardGroup: grp,
        matStone,
      });

      // Courtyard perimeter stone deck + carved pond coping curb + arched bluestone bridge + Taihu tree rocks (1 merged stone draw call!)
      const deckParts = [
        bakePart(new THREE.BoxGeometry(22.0, 0.22, 5.8), 0, -0.11, 8.1),
        bakePart(new THREE.BoxGeometry(22.0, 0.22, 5.8), 0, -0.11, -8.1),
        bakePart(new THREE.BoxGeometry(5.6, 0.22, 10.4), -8.2, -0.11, 0),
        bakePart(new THREE.BoxGeometry(5.6, 0.22, 10.4), 8.2, -0.11, 0),
        bakePart(new THREE.BoxGeometry(11.2, 0.16, 0.24), 0, 0.08, 5.25),
        bakePart(new THREE.BoxGeometry(11.2, 0.16, 0.24), 0, 0.08, -5.25),
        bakePart(new THREE.BoxGeometry(0.24, 0.16, 10.6), -5.45, 0.08, 0),
        bakePart(new THREE.BoxGeometry(0.24, 0.16, 10.6), 5.45, 0.08, 0),
      ];
      if (this._peachTreeRig?.rockGeo) {
        deckParts.push(this._peachTreeRig.rockGeo);
      }
      const bridgeSegs = 14;
      for (let i = 0; i < bridgeSegs; i++) {
        const t0 = (i / bridgeSegs) - 0.5;
        const t1 = ((i + 1) / bridgeSegs) - 0.5;
        const tm = (t0 + t1) * 0.5;
        const bz = tm * 10.6;
        const by = 0.04 + Math.cos(tm * Math.PI) * 0.46;
        const pitch = -Math.sin(tm * Math.PI) * 0.14;
        deckParts.push(bakePart(new THREE.BoxGeometry(2.45, 0.18, 0.86), 0, by, bz, pitch, 0, 0));
        for (const sx of [-1.14, 1.14]) {
          deckParts.push(bakePart(new THREE.BoxGeometry(0.11, 0.10, 0.88), sx, by + 0.54, bz, pitch, 0, 0));
          deckParts.push(bakePart(new THREE.BoxGeometry(0.08, 0.34, 0.72), sx, by + 0.28, bz, pitch, 0, 0));
        }
      }
      for (const nz of [-5.1, -2.5, 0, 2.5, 5.1]) {
        const t = nz / 10.6;
        const ny = 0.04 + Math.cos(t * Math.PI) * 0.46;
        for (const sx of [-1.14, 1.14]) {
          deckParts.push(bakePart(new THREE.BoxGeometry(0.16, 0.72, 0.16), sx, ny + 0.36, nz));
          deckParts.push(bakePart(new THREE.OctahedronGeometry(0.10, 0), sx, ny + 0.78, nz));
        }
      }
      const deckMesh = mergeBakedParts(deckParts, matStone, { receiveShadow: true, name: 'courtyard_stone_deck' });
      if (deckMesh) grp.add(deckMesh);

      const pondMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 10.6, 10, 10), matWater);
      pondMesh.rotation.x = -Math.PI * 0.5;
      pondMesh.position.set(0, -0.35, 0);
      pondMesh.name = 'courtyard_lotus_pond';
      grp.add(pondMesh);

      // 2-tier Hồi Lang Veranda + Thủy Tạ Waterside Pavilion deck (1 merged crimson-lacquer draw call!)
      const hoiLangParts = [
        bakePart(new THREE.BoxGeometry(22.0, 0.18, 2.8), 0, 4.41, 9.6),
        bakePart(new THREE.BoxGeometry(22.0, 0.18, 2.8), 0, 4.41, -9.6),
        bakePart(new THREE.BoxGeometry(2.8, 0.18, 16.4), -9.6, 4.41, 0),
        bakePart(new THREE.BoxGeometry(2.8, 0.18, 16.4), 9.6, 4.41, 0),
        bakePart(new THREE.BoxGeometry(16.6, 0.22, 0.20), 0, 3.68, 8.2),
        bakePart(new THREE.BoxGeometry(16.6, 0.22, 0.20), 0, 3.68, -8.2),
        bakePart(new THREE.BoxGeometry(0.20, 0.22, 16.6), -8.2, 3.68, 0),
        bakePart(new THREE.BoxGeometry(0.20, 0.22, 16.6), 8.2, 3.68, 0),
        bakePart(new THREE.BoxGeometry(16.6, 0.22, 0.20), 0, 7.24, 8.2),
        bakePart(new THREE.BoxGeometry(16.6, 0.22, 0.20), 0, 7.24, -8.2),
        bakePart(new THREE.BoxGeometry(0.20, 0.22, 16.6), -8.2, 7.24, 0),
        bakePart(new THREE.BoxGeometry(0.20, 0.22, 16.6), 8.2, 7.24, 0),
        bakePart(new THREE.BoxGeometry(16.4, 0.10, 0.32), 0, 4.82, 8.25),
        bakePart(new THREE.BoxGeometry(16.4, 0.10, 0.32), 0, 4.82, -8.25),
        bakePart(new THREE.BoxGeometry(0.32, 0.10, 16.4), -8.25, 4.82, 0),
        bakePart(new THREE.BoxGeometry(0.32, 0.10, 16.4), 8.25, 4.82, 0),
        bakePart(new THREE.BoxGeometry(16.4, 0.10, 0.14), 0, 5.34, 8.18),
        bakePart(new THREE.BoxGeometry(16.4, 0.10, 0.14), 0, 5.34, -8.18),
        bakePart(new THREE.BoxGeometry(0.14, 0.10, 16.4), -8.18, 5.34, 0),
        bakePart(new THREE.BoxGeometry(0.14, 0.10, 16.4), 8.18, 5.34, 0),
        // Thủy Tạ Waterside Pavilion timber deck & low rails over Southwest pond edge
        bakePart(new THREE.BoxGeometry(3.2, 0.18, 3.2), -5.35, 0.14, 5.15),
        bakePart(new THREE.BoxGeometry(3.0, 0.42, 0.10), -5.35, 0.44, 3.65),
        bakePart(new THREE.BoxGeometry(0.10, 0.42, 3.0), -3.85, 0.44, 5.15),
      ];
      const verandaBayCoords = [-8.2, -4.1, 0.0, 4.1, 8.2];
      for (const c of verandaBayCoords) {
        hoiLangParts.push(
          bakePart(new THREE.BoxGeometry(0.14, 0.96, 0.14), c, 4.95, 8.18),
          bakePart(new THREE.BoxGeometry(0.14, 0.96, 0.14), c, 4.95, -8.18),
          bakePart(new THREE.BoxGeometry(0.14, 0.96, 0.14), -8.18, 4.95, c),
          bakePart(new THREE.BoxGeometry(0.14, 0.96, 0.14), 8.18, 4.95, c)
        );
      }
      const verandaPillars = [
        [-8.2, 8.2, -Math.PI * 0.75], [-4.1, 8.2, Math.PI], [4.1, 8.2, Math.PI], [8.2, 8.2, Math.PI * 0.75],
        [-8.2, -8.2, -Math.PI * 0.25], [-4.1, -8.2, 0], [4.1, -8.2, 0], [8.2, -8.2, Math.PI * 0.25],
        [-8.2, -4.1, Math.PI * 0.5], [-8.2, 4.1, Math.PI * 0.5],
        [8.2, -4.1, -Math.PI * 0.5], [8.2, 4.1, -Math.PI * 0.5],
      ];
      for (const [vx, vz, vry] of verandaPillars) {
        pillarTransforms.push({ x: vx, y: 2.20, z: vz, h: 4.40 });
        pillarTransforms.push({ x: vx, y: 5.88, z: vz, h: 2.86 });
        dougongTransforms.push({ x: vx, y: 3.72, z: vz, ry: vry, s: 0.92 });
        dougongTransforms.push({ x: vx, y: 7.26, z: vz, ry: vry, s: 0.96 });
      }
      for (const [px, pz] of [[-6.65, 3.85], [-4.05, 3.85], [-6.65, 6.45], [-4.05, 6.45]]) {
        pillarTransforms.push({ x: px, y: 1.72, z: pz, h: 3.15 });
        dougongTransforms.push({ x: px, y: 2.82, z: pz, ry: Math.PI * 0.25, s: 0.78 });
      }
      lanternTransforms.push({ x: -5.35, y: 2.65, z: 3.85 });

      const hoiLangMesh = mergeBakedParts(hoiLangParts, matLacquer, { castShadow: false, receiveShadow: true, name: 'courtyard_hoilang' });
      if (hoiLangMesh) {
        hoiLangMesh.userData.fadesOnOcclude = true;
        grp.add(hoiLangMesh);
        this.occludableMeshes.push(hoiLangMesh);
      }

      // Sweeping Curved Veranda Eave Skirts (Lower Y=4.26 & Upper Y=7.82) + Thủy Tạ Roof
      const skirtParts = [];
      for (const tierY of [4.26, 7.82]) {
        const overhang = tierY > 6 ? 1.65 : 1.38;
        skirtParts.push(bakePart(buildVerandaEaveSkirtGeometry({ length: 17.6, overhang }), 0, tierY, -8.35, 0, 0, 0));
        skirtParts.push(bakePart(buildVerandaEaveSkirtGeometry({ length: 17.6, overhang }), 0, tierY, 8.35, 0, Math.PI, 0));
        skirtParts.push(bakePart(buildVerandaEaveSkirtGeometry({ length: 17.6, overhang }), -8.35, tierY, 0, 0, Math.PI * 0.5, 0));
        skirtParts.push(bakePart(buildVerandaEaveSkirtGeometry({ length: 17.6, overhang }), 8.35, tierY, 0, 0, -Math.PI * 0.5, 0));
      }
      skirtParts.push(
        bakePart(
          buildCurvedChineseRoofGeometry({
            width: 3.1,
            depth: 3.1,
            ridgeHeight: 1.25,
            eaveOverhang: 0.72,
            cornerLift: 0.48,
            hipRatio: 0.22,
          }),
          -5.35,
          3.28,
          5.15
        )
      );
      const verandaEavesMesh = mergeBakedParts(skirtParts, matTile, {
        castShadow: false,
        receiveShadow: true,
        name: 'courtyard_veranda_eaves',
      });
      if (verandaEavesMesh) {
        verandaEavesMesh.userData.fadesOnOcclude = true;
        verandaEavesMesh.userData.curvedFlyingEave = true;
        grp.add(verandaEavesMesh);
        this.occludableMeshes.push(verandaEavesMesh);
      }

      const s4Pavilion = mergeBakedParts([
        bakePart(new THREE.CylinderGeometry(0.62, 0.52, 0.48, 8), -5.35, 0.48, 5.15),
        bakePart(new THREE.OctahedronGeometry(0.24, 0), -5.35, 4.72, 5.15),
      ], matGold, { name: 'courtyard_thuy_ta_stage4' });
      if (s4Pavilion) {
        this._registerStageObj(4, s4Pavilion);
        grp.add(s4Pavilion);
      }

      this.zoneSurfaceMeshes.set('inn_courtyard', { floor: deckMesh, wall: hoiLangMesh, ceiling: verandaEavesMesh });

      for (let px = -9; px <= 9; px += 3) {
        pavingTransforms.push({ x: px, y: 0.01, z: 7.5 });
        pavingTransforms.push({ x: px, y: 0.01, z: -7.5 });
      }
      // Rich warm hanging palace lanterns along both Ground & Upper Courtyard Eaves
      for (const lx of [-6.2, -2.1, 2.1, 6.2]) {
        lanternTransforms.push(
          { x: lx, y: 3.18, z: 7.45 },
          { x: lx, y: 3.18, z: -7.45 },
          { x: lx, y: 6.76, z: 7.35 },
          { x: lx, y: 6.76, z: -7.35 }
        );
      }
      for (const lz of [-4.2, 4.2]) {
        lanternTransforms.push(
          { x: -7.45, y: 3.18, z: lz },
          { x: 7.45, y: 3.18, z: lz },
          { x: -7.35, y: 6.76, z: lz },
          { x: 7.35, y: 6.76, z: lz }
        );
      }
    }

    // ------------------------------------------------------------------------
    // ZONE 12..16: Frame + Door Zones
    // ------------------------------------------------------------------------
    // 12: inn_staff_room
    {
      const spec = INN_ZONE_SPECS[11];
      const grp = this.zoneGroups.get(spec.zoneId);
      addFloorAndShell(spec, { floorColor: 0x674630, wallColor: 0xd9cbb4, openSides: { west: 'door', north: 'door', south: 'door' } });
      const staffMesh = mergeBakedParts([
        bakePart(new THREE.BoxGeometry(1.9, 0.45, 0.9), 19.5, 0.48, -11.0),
        bakePart(new THREE.BoxGeometry(1.9, 0.45, 0.9), 19.5, 0.48, -14.8),
        bakePart(new THREE.BoxGeometry(1.2, 0.65, 0.7), 14.5, 0.58, -13.0),
      ], matTimber, { name: 'staff_room_frame' });
      if (staffMesh) grp.add(staffMesh);
    }

    // 13: inn_laundry (wind-animated linen strips)
    {
      const spec = INN_ZONE_SPECS[12];
      const grp = this.zoneGroups.get(spec.zoneId);
      addFloorAndShell(spec, { floorColor: 0x545d66, wallColor: 0xdfd3be, openSides: { south: 'door', north: 'door', west: 'door' } });
      const poleMesh = mergeBakedParts([
        bakePart(new THREE.CylinderGeometry(0.45, 0.5, 0.85, 10), 16.5, 0.52, -21.5),
        bakePart(new THREE.BoxGeometry(5.2, 0.08, 0.08), 16.5, 2.55, -20.0),
      ], matTimber, { name: 'laundry_poles' });
      if (poleMesh) grp.add(poleMesh);
      const linenGeo = mergeGeometries([
        bakePart(new THREE.PlaneGeometry(1.4, 1.5, 6, 6), 15.5, 1.78, -20.0),
        bakePart(new THREE.PlaneGeometry(1.4, 1.5, 6, 6), 17.6, 1.78, -20.0),
      ], false);
      if (linenGeo) {
        grp.add(new THREE.Mesh(linenGeo, matLinen));
      }
    }

    // 14: inn_archive (Octagonal Tower Y=4.80..13.60)
    {
      const spec = INN_ZONE_SPECS[13];
      const grp = this.zoneGroups.get(spec.zoneId);
      addFloorAndShell(spec, { floorColor: 0x3b2a22, wallColor: 0x2f292b, openSides: { south: 'door', north: 'door' } });
      const spire = mergeBakedParts([
        bakePart(new THREE.CylinderGeometry(4.4, 4.8, 5.2, 8), 0, 10.6, -17.5),
        bakePart(new THREE.ConeGeometry(5.4, 2.4, 8), 0, 14.1, -17.5),
        bakePart(new THREE.CylinderGeometry(1.5, 1.5, 0.85, 8), 0, 5.22, -17.5),
      ], matLacquer, { castShadow: true, name: 'archive_tower_stage3' });
      if (spire) {
        this._registerStageObj(3, spire);
        grp.add(spire);
      }
      // North Archive stairs from courtyard (-10.5) up to Archive (4.80, -13.5)
      const stairParts = [];
      for (let s = 0; s < 11; s++) {
        const t = s / 10;
        stairParts.push(bakePart(new THREE.BoxGeometry(2.2, 0.34, 0.55), 0, 0.35 + t * 4.45, -10.5 - t * 3.0));
      }
      const archStairs = mergeBakedParts(stairParts, matStone, { name: 'archive_stairs' });
      if (archStairs) grp.add(archStairs);
    }

    // 15: inn_workshop (Công Phòng + lumber_pile station)
    {
      const spec = INN_ZONE_SPECS[14];
      const grp = this.zoneGroups.get(spec.zoneId);
      addFloorAndShell(spec, { floorColor: 0x5c412d, wallColor: 0xd6c7b0, openSides: { east: 'door', north: 'door', south: 'door' } });
      const wsMesh = mergeBakedParts([
        bakePart(new THREE.BoxGeometry(2.8, 0.85, 1.2), -20.5, 0.52, -21.5),
        bakePart(new THREE.BoxGeometry(2.4, 0.65, 1.5), -16.5, 0.42, -21.0), // lumber_pile
      ], matTimber, { name: 'workshop_lumber' });
      if (wsMesh) grp.add(wsMesh);
    }

    // 16: inn_sealed_room (Phong Ấn Các Y=-4.50..-0.50)
    {
      const spec = INN_ZONE_SPECS[15];
      const grp = this.zoneGroups.get(spec.zoneId);
      addFloorAndShell(spec, { floorColor: 0x262c34, wallColor: 0x22272f, openSides: { east: 'door' } });
      const sealMesh = mergeBakedParts([
        bakePart(new THREE.CylinderGeometry(1.4, 1.4, 0.3, 16), 3.0, -2.5, -18.5, Math.PI * 0.5, 0, 0),
      ], matGold, { name: 'sealed_talisman_door' });
      if (sealMesh) grp.add(sealMesh);
    }

    // ------------------------------------------------------------------------
    // WEST WANGCHUAN RIVER BRANCH & MOUNTAINS (Tá Cảnh Backdrop)
    // ------------------------------------------------------------------------
    {
      const riverWater = new THREE.Mesh(new THREE.PlaneGeometry(34, 80, 12, 24), matWater);
      riverWater.rotation.x = -Math.PI * 0.5;
      riverWater.position.set(-41.0, -0.60, 0);
      riverGroup.add(riverWater);

      // Sculpted Fluted Guilin Karst Crags across West River Branch (zero smooth cones!)
      const buildFlutedRiverKarstGeo = (baseR, height, seed) => {
        const g = new THREE.CylinderGeometry(baseR * 0.15, baseR, height, 20, 10, false);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const vx = p.getX(i);
          const vy = p.getY(i);
          const vz = p.getZ(i);
          const uY = (vy + height * 0.5) / height;
          const th = Math.atan2(vz, vx);
          const r = Math.hypot(vx, vz);
          if (r > 0.01) {
            const flute = 1.0 + 0.25 * Math.sin(th * 5.0 + seed) + 0.14 * Math.cos(th * 9.0 - seed * 1.6 + uY * 2.5);
            const strata = 1.0 + 0.08 * Math.sin(uY * Math.PI * 10.0);
            const bulge = 1.0 + Math.sin(uY * Math.PI) * 0.24;
            p.setX(i, vx * flute * strata * bulge);
            p.setZ(i, vz * flute * strata * bulge);
          }
          if (uY > 0.80) {
            p.setY(i, vy + Math.sin(th * 3.0 + seed) * height * 0.07 * ((uY - 0.80) / 0.20));
          }
        }
        g.computeVertexNormals();
        return g;
      };
      const mountainParts = [
        bakePart(buildFlutedRiverKarstGeo(8.8, 20.5, 0.7), -51.0, 8.8, -18.5),
        bakePart(buildFlutedRiverKarstGeo(10.8, 25.5, 2.1), -53.5, 11.2, 2.0),
        bakePart(buildFlutedRiverKarstGeo(8.2, 18.5, 3.8), -50.0, 8.0, 21.5),
        bakePart(buildFlutedRiverKarstGeo(7.0, 15.5, 5.1), -48.5, 6.6, -7.5),
      ];
      const mtMat = new THREE.MeshStandardMaterial({ color: 0x1b2935, roughness: 0.92, metalness: 0.04 });
      const mountains = mergeBakedParts(mountainParts, mtMat, { name: 'wangchuan_karst_peaks' });
      if (mountains) riverGroup.add(mountains);

      // Sculpted Weeping Riverside Willows & Bamboo along X=-26..-25.5 (0 sphere blobs!)
      this._willowRig = buildWeepingRiversideWillows({ riverGroup });
      for (let bz = -24; bz <= 24; bz += 4) {
        bambooTransforms.push({ x: 24.2, y: 2.2, z: bz });
      }
      for (let i = 0; i < 18; i++) {
        const lx = -30.0 - (i % 4) * 3.8;
        const lz = -28.0 + i * 3.2;
        riverLanternTransforms.push({ x: lx, y: -0.54, z: lz });
        this._riverLanternSeeds.push({ x: lx, y: -0.54, z: lz, phase: i * 0.7 });
      }
    }

    // ------------------------------------------------------------------------
    // BUILD SHARED INSTANCED MESHES & BATCHED STATIC PROPS
    // ------------------------------------------------------------------------
    const dummy = new THREE.Object3D();

    if (pillarTransforms.length > 0) {
      const pGeo = new THREE.CylinderGeometry(0.16, 0.19, 1.0, 10);
      const inst = new THREE.InstancedMesh(pGeo, matLacquer, pillarTransforms.length);
      inst.name = 'compound_veranda_pillars';
      pillarTransforms.forEach((p, i) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, p.h, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      root.add(inst);
    }

    // Tiered Dougong (Đấu Củng) corbel bracket clusters under flying eaves & atop veranda pillars
    if (dougongTransforms.length > 0) {
      const dgGeo = createDougongBracketGeometry();
      const dgMat = new THREE.MeshStandardMaterial({
        color: 0x873227,
        roughness: 0.40,
        metalness: 0.12,
      });
      const dgInst = new THREE.InstancedMesh(dgGeo, dgMat, dougongTransforms.length);
      dgInst.name = 'compound_dougong_brackets';
      dougongTransforms.forEach((d, i) => {
        dummy.position.set(d.x, d.y, d.z);
        dummy.rotation.set(0, d.ry || 0, 0);
        dummy.scale.setScalar(d.s || 1.0);
        dummy.updateMatrix();
        dgInst.setMatrixAt(i, dummy.matrix);
      });
      dgInst.instanceMatrix.needsUpdate = true;
      this._dougongInstMesh = dgInst;
      root.add(dgInst);
    }

    // Stage 2 Gilded Ridge Ornaments & Extra Courtyard Lantern Accents (preserves Stage 1->2 progression delta)
    {
      const s2Accents = mergeBakedParts([
        bakePart(new THREE.OctahedronGeometry(0.28, 0), 0, 6.75, 17.0),
        bakePart(new THREE.OctahedronGeometry(0.26, 0), -18.0, 10.65, 5.0),
        bakePart(new THREE.BoxGeometry(1.8, 0.24, 0.28), -25.1, 7.95, -9.5),
      ], matGold, { name: 'compound_stage2_ridge_ornaments' });
      if (s2Accents) {
        this._registerStageObj(2, s2Accents);
        root.add(s2Accents);
      }
    }

    if (pavingTransforms.length > 0) {
      const sGeo = new THREE.BoxGeometry(2.2, 0.06, 1.6);
      const inst = new THREE.InstancedMesh(sGeo, matStone, pavingTransforms.length);
      pavingTransforms.forEach((p, i) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      root.add(inst);
    }

    if (lanternTransforms.length > 0) {
      const { frameGeo, coreGeo } = createPalaceLanternGeometries();
      const lanternTex = createLanternSilkTexture();
      const frameMat = new THREE.MeshStandardMaterial({
        color: 0x6b201c,
        roughness: 0.44,
        metalness: 0.22,
      });
      const coreMat = new THREE.MeshStandardMaterial({
        map: lanternTex,
        color: 0xffe4a8,
        emissiveMap: lanternTex,
        emissive: 0xff9838,
        emissiveIntensity: 1.35,
        roughness: 0.24,
      });
      const frameInst = new THREE.InstancedMesh(frameGeo, frameMat, lanternTransforms.length);
      frameInst.name = 'compound_lantern_frames';
      const coreInst = new THREE.InstancedMesh(coreGeo, coreMat, lanternTransforms.length);
      coreInst.name = 'compound_lantern_cores';
      lanternTransforms.forEach((l, i) => {
        dummy.position.set(l.x, l.y, l.z);
        dummy.rotation.set(0, (i % 6) * 0.52, 0);
        dummy.scale.setScalar(l.s || 1.0);
        dummy.updateMatrix();
        frameInst.setMatrixAt(i, dummy.matrix);
        coreInst.setMatrixAt(i, dummy.matrix);
      });
      frameInst.instanceMatrix.needsUpdate = true;
      coreInst.instanceMatrix.needsUpdate = true;
      this._lanternFramesMesh = frameInst;
      this._animatedLanternOrbs = coreInst;
      root.add(frameInst);
      root.add(coreInst);
    }

    if (riverLanternTransforms.length > 0) {
      const rlGeo = new THREE.CylinderGeometry(0.24, 0.16, 0.22, 6);
      const rlMat = new THREE.MeshStandardMaterial({
        color: 0xffe2a0,
        emissive: 0xff9f3b,
        emissiveIntensity: 0.95,
        roughness: 0.24,
      });
      const inst = new THREE.InstancedMesh(rlGeo, rlMat, riverLanternTransforms.length);
      riverLanternTransforms.forEach((l, i) => {
        dummy.position.set(l.x, l.y, l.z);
        dummy.rotation.set(0, i * 0.4, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      this._riverLanternMesh = inst;
      riverGroup.add(inst);
    }

    if (bambooTransforms.length > 0) {
      // Jointed bamboo stalk with raised node rings (anti-primitive sculpted bamboo culm)
      const culmParts = [];
      for (let s = 0; s < 4; s++) {
        const y0 = -2.2 + s * 1.1;
        const rB = 0.095 - s * 0.01;
        const rT = 0.088 - s * 0.01;
        culmParts.push(bakePart(new THREE.CylinderGeometry(rT, rB, 1.1, 7), 0, y0 + 0.55, 0));
        culmParts.push(bakePart(new THREE.TorusGeometry(rT * 1.18, 0.014, 5, 8), 0, y0 + 1.1, 0, Math.PI * 0.5, 0, 0));
      }
      const bmGeo = mergeGeometries(culmParts, false);
      for (const p of culmParts) p.dispose();
      const bmMat = new THREE.MeshStandardMaterial({ color: 0x457d50, roughness: 0.52 });
      const inst = new THREE.InstancedMesh(bmGeo, bmMat, bambooTransforms.length);
      bambooTransforms.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, 0, ((i % 3) - 1) * 0.04);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      root.add(inst);
    }

    // Physical Connecting Corridor PATH_06 (South Bamboo-Grove Flagstone Path: Z = +23.0 .. +43.0 -> Vong Xuyen Ha)
    {
      const p6StoneParts = [];
      const p6TimberParts = [];
      const p6RoofParts = [];
      for (let i = 0; i < 14; i++) {
        const z = 23.8 + i * 1.4;
        const y = 0.34 - (i / 13) * 0.16;
        p6StoneParts.push(bakePart(new THREE.BoxGeometry(5.6, 0.24, 1.25), 0, y - 0.12, z));
        p6StoneParts.push(bakePart(new THREE.BoxGeometry(0.36, 0.34, 1.28), -2.95, y + 0.02, z));
        p6StoneParts.push(bakePart(new THREE.BoxGeometry(0.36, 0.34, 1.28), 2.95, y + 0.02, z));
      }
      // Stone lantern pillars along PATH_06 bamboo corridor
      for (const lz of [26.5, 32.5, 38.5]) {
        const ly = 0.34 - ((lz - 23.8) / 18.2) * 0.16;
        for (const lx of [-3.35, 3.35]) {
          p6StoneParts.push(bakePart(new THREE.CylinderGeometry(0.11, 0.15, 1.35, 6), lx, ly + 0.68, lz));
          p6RoofParts.push(bakePart(new THREE.ConeGeometry(0.42, 0.34, 6), lx, ly + 1.66, lz));
        }
      }
      // Carved curved-eave wooden River-Trail Archway at Z = +41.8
      for (const px of [-2.2, 2.2]) {
        p6StoneParts.push(bakePart(new THREE.CylinderGeometry(0.28, 0.34, 0.42, 8), px, 0.38, 41.8));
        p6TimberParts.push(bakePart(new THREE.CylinderGeometry(0.16, 0.19, 3.85, 8), px, 2.35, 41.8));
      }
      p6TimberParts.push(bakePart(new THREE.BoxGeometry(5.4, 0.22, 0.24), 0, 3.65, 41.8));
      p6TimberParts.push(bakePart(new THREE.BoxGeometry(5.8, 0.20, 0.28), 0, 4.18, 41.8));
      p6RoofParts.push(bakePart(new THREE.ConeGeometry(3.8, 0.92, 4), 0, 4.72, 41.8, 0, Math.PI * 0.25, 0));

      const p6StoneMesh = mergeBakedParts(p6StoneParts, matStone, { receiveShadow: true, name: 'inn_path06_flagstone' });
      const p6TimberMesh = mergeBakedParts(p6TimberParts, matTimber, { castShadow: true, name: 'inn_path06_arch_timber' });
      const p6RoofMesh = mergeBakedParts(p6RoofParts, matTile, { castShadow: true, name: 'inn_path06_arch_roof' });
      if (p6StoneMesh) root.add(p6StoneMesh);
      if (p6TimberMesh) root.add(p6TimberMesh);
      if (p6RoofMesh) root.add(p6RoofMesh);

      // Flanking jointed swaying bamboo grove stalks along PATH_06 (sculpted node collars, M1-friendly triangle count)
      const p6CulmParts = [];
      for (let s = 0; s < 4; s++) {
        const y0 = s * 1.1;
        p6CulmParts.push(bakePart(new THREE.CylinderGeometry(0.072, 0.082, 1.08, 6, 1, true), 0, y0 + 0.54, 0));
        p6CulmParts.push(bakePart(new THREE.CylinderGeometry(0.096, 0.096, 0.045, 6), 0, y0 + 1.08, 0));
      }
      const p6BambooGeo = mergeGeometries(p6CulmParts, false);
      for (const p of p6CulmParts) p.dispose();
      const p6BambooMat = new THREE.MeshStandardMaterial({ color: 0x3b7c68, roughness: 0.48 });
      const p6BambooSpots = [];
      for (let i = 0; i < 36; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const bz = 24.2 + Math.floor(i / 2) * 1.05;
        p6BambooSpots.push({ x: side * (3.7 + (i % 3) * 0.65), y: 0.15, z: bz });
        p6BambooSpots.push({ x: side * (5.6 + (i % 4) * 0.75), y: 0.15, z: bz + 0.35 });
      }
      const p6BambooInst = new THREE.InstancedMesh(p6BambooGeo, p6BambooMat, p6BambooSpots.length);
      p6BambooInst.name = 'inn_path06_bamboo_grove';
      p6BambooSpots.forEach((b, idx) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, idx * 0.8, ((idx % 3) - 1) * 0.045);
        dummy.scale.setScalar(0.92 + (idx % 3) * 0.1);
        dummy.updateMatrix();
        p6BambooInst.setMatrixAt(idx, dummy.matrix);
      });
      p6BambooInst.instanceMatrix.needsUpdate = true;
      root.add(p6BambooInst);

      // Portal interactable at South PATH_06 Archway -> Wangchuan River
      const path06Portal = new THREE.Object3D();
      path06Portal.name = 'inn_portal_path_06_to_wangchuan';
      path06Portal.position.set(0.0, 0.20, 41.2);
      path06Portal.userData.interactable = {
        id: 'portal_path_06_to_wangchuan',
        labelKey: 'path_06_enter_wangchuan',
        label: 'Bước Qua Rừng Trúc Ra Bến Vong Xuyên Hà (PATH_06)',
        primaryAction: 'traverse_corridor_path_06_to_wangchuan',
        priority: 5,
        anchorOffset: [0, 1.4, 0],
      };
      root.add(path06Portal);
      this.interactables.push(path06Portal);
    }

    // BatchedMesh for static small props (jars, celadon bowls, scrolls)
    const totalBatchInstances = batchJarTransforms.length + batchBowlTransforms.length + batchScrollTransforms.length;
    if (totalBatchInstances > 0) {
      const batched = new THREE.BatchedMesh(totalBatchInstances, 2400, 4800, matCeladon);
      const jarGeo = new THREE.CylinderGeometry(0.26, 0.32, 0.68, 10);
      const bowlGeo = new THREE.CylinderGeometry(0.2, 0.1, 0.14, 10);
      const scrollGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.48, 8);
      scrollGeo.rotateZ(Math.PI * 0.5);

      const jarId = batched.addGeometry(jarGeo);
      const bowlId = batched.addGeometry(bowlGeo);
      const scrollId = batched.addGeometry(scrollGeo);
      jarGeo.dispose();
      bowlGeo.dispose();
      scrollGeo.dispose();

      for (const j of batchJarTransforms) {
        const iid = batched.addInstance(jarId);
        dummy.position.set(j.x, j.y, j.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(j.s);
        dummy.updateMatrix();
        batched.setMatrixAt(iid, dummy.matrix);
      }
      for (const b of batchBowlTransforms) {
        const iid = batched.addInstance(bowlId);
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(b.s);
        dummy.updateMatrix();
        batched.setMatrixAt(iid, dummy.matrix);
      }
      for (const s of batchScrollTransforms) {
        const iid = batched.addInstance(scrollId);
        dummy.position.set(s.x, s.y, s.z);
        dummy.rotation.set(0, 0.3, 0);
        dummy.scale.setScalar(s.s);
        dummy.updateMatrix();
        batched.setMatrixAt(iid, dummy.matrix);
      }
      root.add(batched);
    }

    // Builder stations
    this.builderStations = {
      lumber_pile: { x: -16.5, y: 0.10, z: -21.0, floorId: 0 },
      scaffold: { x: -24.0, y: 0.10, z: -9.5, floorId: 0 },
      upper_scaffold: { x: -25.0, y: 4.50, z: -9.5, floorId: 1 },
      tea_bench: { x: -4.0, y: 0.00, z: 4.0, floorId: 0 },
    };

    // ------------------------------------------------------------------------
    // MULTI-LEVEL NAVGRID (Floors -1, 0, 1 + heightGrid + slopeGrid + Stairs)
    // ------------------------------------------------------------------------
    const navGrid = new MultiLevelNavGrid({
      minX: -28,
      maxX: 28,
      minZ: -70,
      maxZ: 44,
      cellSize: 0.5,
      agentRadius: 0.32,
      floors: [
        { floorId: -1, elevationY: -4.50 },
        { floorId: 0, elevationY: 0.00 },
        { floorId: 1, elevationY: 4.50 },
      ],
      defaultWalkable: false,
    });

    // Floor 0 walkable zones
    navGrid.setRegionWalkable(-11.5, 11.2, 11.5, 22.8, 0, true); // Front Hall
    navGrid.setRegionWalkable(-2.6, 22.0, 2.6, 42.5, 0, true); // PATH_06 Bamboo-Grove Flagstone Corridor to Vong Xuyen Ha
    navGrid.setRegionWalkable(-10.5, -10.5, 10.5, 10.5, 0, true); // Courtyard
    navGrid.setRegionWalkable(11.0, -8.5, 22.5, 10.5, 0, true); // Guest Chamber (Khách Phòng)
    navGrid.setRegionWalkable(-24.5, -0.5, -10.5, 10.5, 0, true); // Dining Hall
    navGrid.setRegionWalkable(-24.5, -10.5, -10.5, -0.5, 0, true); // Kitchen
    navGrid.setRegionWalkable(-24.5, -17.5, -18.0, -11.0, 0, true); // Storage
    navGrid.setRegionWalkable(-18.0, -17.5, -10.5, -11.0, 0, true); // Apothecary
    navGrid.setRegionWalkable(11.0, -16.5, 22.5, -9.0, 0, true); // Staff Room
    navGrid.setRegionWalkable(11.0, -25.0, 22.5, -17.0, 0, true); // Laundry
    navGrid.setRegionWalkable(-24.5, -25.0, -10.5, -18.0, 0, true); // Workshop
    navGrid.setRegionWalkable(-10.5, -26.0, 10.5, -10.5, 0, true); // North connector under archive
    navGrid.setRegionWalkable(-27.0, -69.0, 27.0, -26.0, 0, true); // Herb Garden

    // Floor 0 obstacles: Lotus pond leaving central bridge open, kitchen island, welcome counter, Front Hall tea table + Manh Ba + Ninh Thien Hanh
    navGrid.addStaticObstacleAABB(-5.5, -4.8, -1.5, 4.8, 0);
    navGrid.addStaticObstacleAABB(1.5, -4.8, 5.5, 4.8, 0);
    navGrid.addStaticObstacleAABB(-22.0, -4.8, -14.0, -4.0, 0);
    navGrid.addStaticObstacleAABB(6.92, 14.5, 7.90, 18.5, 0); // Welcome Counter slab (leaves X=8.16..8.35 clerk aisle walkable)
    navGrid.addStaticObstacleAABB(8.72, 14.88, 9.24, 18.12, 0); // Stepped 3-bay Archive & Apothecary Credenza behind Ta Van
    navGrid.addStaticObstacleAABB(4.76, 14.48, 6.18, 15.86, 0); // Manh Ba & Celadon Tea Table + Stool collider
    navGrid.addStaticObstacleAABB(4.36, 16.74, 5.04, 17.42, 0); // Ninh Thien Hanh 3D Scholar collider
    navGrid.addStaticObstacleAABB(3.68, 18.12, 4.98, 18.56, 0); // Scholar Waiting Bench collider
    navGrid.addStaticObstacleAABB(-4.68, 11.32, -1.84, 11.58, 0); // West Openwork Courtyard Screen collider (leaves central X=-1.84..+1.84 passage clear)
    navGrid.addStaticObstacleAABB(1.84, 11.32, 4.68, 11.58, 0); // East Openwork Courtyard Screen collider
    navGrid.addStaticObstacleAABB(12.2, -0.3, 22.0, 0.3, 0); // Partition in Guest Chamber leaving west doorway open

    // Floor 0 stepped heightGrid & slopeGrid
    setBoxNavHeight(navGrid, -12.0, 11.0, 12.0, 23.0, 0, 0.35);
    setBoxNavHeight(navGrid, -3.2, 23.0, 3.2, 43.0, 0, 0.22, -0.01);
    setBoxNavHeight(navGrid, -25.0, -1.0, -11.0, 11.0, 0, 0.35);
    setBoxNavHeight(navGrid, 11.0, -9.0, 23.0, 11.0, 0, 0.50);
    setBoxNavHeight(navGrid, -25.0, -11.0, -11.0, -1.0, 0, 0.10);
    setBoxNavHeight(navGrid, -25.0, -18.0, -18.0, -11.0, 0, 0.10);
    setBoxNavHeight(navGrid, -18.0, -18.0, -11.0, -11.0, 0, 0.20);
    setBoxNavHeight(navGrid, 11.0, -17.0, 23.0, -9.0, 0, 0.25);
    setBoxNavHeight(navGrid, 11.0, -25.5, 23.0, -17.0, 0, 0.10);
    setBoxNavHeight(navGrid, -25.0, -25.5, -11.0, -18.0, 0, 0.10);
    setBoxNavHeight(navGrid, -11.0, -26.0, 11.0, -10.5, 0, 0.25);

    // Dược Viên terraced heightGrid & slopeGrid
    const f0 = navGrid.getFloor(0);
    if (f0) {
      const gzStart = Math.max(0, Math.floor((-70.0 - navGrid.minZ) * navGrid.invCellSize));
      const gzEnd = Math.min(navGrid.rows - 1, Math.floor((-26.0 - navGrid.minZ) * navGrid.invCellSize));
      for (let gz = gzStart; gz <= gzEnd; gz++) {
        const wz = navGrid.minZ + (gz + 0.5) * navGrid.cellSize;
        const sample = sampleGardenTerraceHeight(wz);
        const rowOffset = gz * navGrid.cols;
        for (let gx = 0; gx < navGrid.cols; gx++) {
          f0.heightGrid[rowOffset + gx] = sample.y;
          f0.slopeGrid[rowOffset + gx] = sample.slope;
        }
      }
      // Courtyard arched bridge height & pond exclusion
      const gzB0 = Math.max(0, Math.floor((-5.3 - navGrid.minZ) * navGrid.invCellSize));
      const gzB1 = Math.min(navGrid.rows - 1, Math.floor((5.3 - navGrid.minZ) * navGrid.invCellSize));
      const gxB0 = Math.max(0, Math.floor((-1.3 - navGrid.minX) * navGrid.invCellSize));
      const gxB1 = Math.min(navGrid.cols - 1, Math.floor((1.3 - navGrid.minX) * navGrid.invCellSize));
      for (let gz = gzB0; gz <= gzB1; gz++) {
        const wz = navGrid.minZ + (gz + 0.5) * navGrid.cellSize;
        const t = Math.max(-0.5, Math.min(0.5, wz / 10.6));
        const by = 0.05 + Math.cos(t * Math.PI) * 0.45;
        const bSlope = -Math.sin(t * Math.PI) * 0.14;
        const rowOffset = gz * navGrid.cols;
        for (let gx = gxB0; gx <= gxB1; gx++) {
          f0.heightGrid[rowOffset + gx] = by;
          f0.slopeGrid[rowOffset + gx] = bSlope;
        }
      }
    }

    // Floor 1 walkable zones (connected seamlessly across Hồi Lang & North/East corridors)
    navGrid.setRegionWalkable(-25.5, -17.5, -10.5, -1.5, 1, true); // Upper room (bridges X=-11.0 doorway)
    navGrid.setRegionWalkable(12.5, -15.0, 21.5, -6.5, 1, true); // Player room (bridges X=13.0 doorway)
    navGrid.setRegionWalkable(5.0, -24.0, 14.5, -16.0, 1, true); // Meng Po room + North connector to Archive
    navGrid.setRegionWalkable(-5.2, -22.5, 5.5, -12.0, 1, true); // Archive
    // Floor 1 Hồi Lang walkways (South, North, West, East)
    navGrid.setRegionWalkable(-11.0, 7.8, 13.5, 10.8, 1, true);
    navGrid.setRegionWalkable(-11.5, -12.5, 13.5, -8.2, 1, true);
    navGrid.setRegionWalkable(-11.5, -12.5, -8.2, 10.8, 1, true);
    navGrid.setRegionWalkable(8.2, -17.0, 13.5, 10.8, 1, true);
    // Floor 1 North Archive <-> Meng Po bridge (X: 5.0..8.5, Z: -20.5..-12.0)
    navGrid.setRegionWalkable(5.0, -20.5, 8.5, -12.0, 1, true);
    setBoxNavHeight(navGrid, 6.0, -24.5, 15.0, -16.5, 1, 4.80);
    setBoxNavHeight(navGrid, -5.5, -23.0, 5.5, -12.0, 1, 4.80);

    // Floor -1 walkable zone (Sealed room)
    navGrid.setRegionWalkable(-1.5, -23.0, 7.5, -14.0, -1, true);

    // Stair Links
    navGrid.addStairLink({ id: 'stair_east_f0_f1', floorA: 0, posA: { x: 9.5, y: 0.35, z: 13.0 }, floorB: 1, posB: { x: 9.5, y: 4.50, z: 7.5 }, width: 2.2 });
    navGrid.addStairLink({ id: 'stair_west_f0_f1', floorA: 0, posA: { x: -9.5, y: 0.00, z: 9.5 }, floorB: 1, posB: { x: -9.5, y: 4.50, z: 4.5 }, width: 2.2 });
    navGrid.addStairLink({ id: 'stair_archive_f0_f1', floorA: 0, posA: { x: 0.0, y: 0.25, z: -10.5 }, floorB: 1, posB: { x: 0.0, y: 4.80, z: -13.5 }, width: 2.2 });
    const scaffoldLink = navGrid.addStairLink({ id: 'stair_scaffold_f0_f1', floorA: 0, posA: { x: -24.0, y: 0.10, z: -9.5 }, floorB: 1, posB: { x: -25.0, y: 4.50, z: -9.5 }, width: 1.8 });
    scaffoldLink.builderOnly = true;
    scaffoldLink.requiresActiveScaffold = true;
    const sealedLink = navGrid.addStairLink({ id: 'stair_sealed_f0_fm1', floorA: 0, posA: { x: 6.5, y: 0.25, z: -12.5 }, floorB: -1, posB: { x: 6.5, y: -4.50, z: -15.5 }, width: 1.8 });
    sealedLink.sealedLocked = true;
    sealedLink.requiresSealedUnlock = true;

    this.navGrid = navGrid;

    if (scene) {
      scene.add(root);
    }
    if (this.scope) {
      this.scope.trackObject3D(root);
    }

    return {
      root,
      zoneGroups: this.zoneGroups,
      cameraColliders: this.cameraColliders,
      occludableMeshes: this.occludableMeshes,
      interactables: this.interactables,
      navGrid: this.navGrid,
      roomLayouts: this.roomLayouts,
      cookingStations: this.cookingStations,
      gardenPlots: this.gardenPlots,
      riverTableTarget: this.riverTableTarget,
      builderStations: this.builderStations,
      stageGroups: this.stageGroups,
    };
  }

  setStage(stageLevel) {
    const nextStage = Math.max(1, Math.min(4, Number(stageLevel) || 1));
    this.stage = nextStage;
    for (const s of [1, 2, 3, 4]) {
      const list = this.stageGroups[s] || [];
      for (let i = 0; i < list.length; i++) {
        list[i].visible = s <= nextStage;
      }
    }
    return this.stage;
  }

  applyZoneSurfaces(zoneId, surfaces = {}) {
    const entry = this.zoneSurfaceMeshes.get(zoneId);
    if (!entry || !surfaces) return false;

    const applyMat = (mesh, key) => {
      if (!mesh || !mesh.material || !key) return;
      if (!mesh.material.userData?.zoneOwned) {
        mesh.material = mesh.material.clone();
        mesh.material.userData = { ...(mesh.material.userData || {}), zoneOwned: true };
        this.scope?.trackMaterial?.(mesh.material);
      }
      const spec = SURFACE_PALETTES[key];
      if (spec) {
        mesh.material.color.setHex(spec.color);
        mesh.material.roughness = spec.roughness;
        mesh.material.metalness = spec.metalness;
      } else if (typeof key === 'number' || (typeof key === 'string' && key.startsWith('#'))) {
        mesh.material.color.set(key);
      }
    };

    applyMat(entry.floor, surfaces.floor);
    applyMat(entry.wall, surfaces.wall);
    applyMat(entry.ceiling, surfaces.ceiling);
    return true;
  }

  getRoomGridSpec(zoneId) {
    const spec = INN_ZONE_SPEC_MAP[zoneId];
    if (!spec) return null;
    return {
      zoneId: spec.zoneId,
      floorId: spec.floorLevel,
      elevationY: spec.elevationY,
      bounds: { ...spec.bounds },
      gridOrigin: { x: spec.bounds.minX, z: spec.bounds.minZ },
      cellSize: 0.5,
      entryDoorCells: spec.entryDoorCells.map((c) => ({ ...c })),
      requiredAnchors: spec.requiredAnchors.map((a) => ({ ...a })),
      doorSwingZones: spec.doorSwingZones.map((dz) => ({ ...dz })),
      wallObstacles: spec.wallObstacles.map((wo) => ({ ...wo })),
    };
  }

  update(dt) {
    const safeDt = Math.min(0.1, Math.max(0, Number(dt) || 0));
    this._elapsed += safeDt;
    this._ambientVfxTick = (this._ambientVfxTick + 1) | 0;
    const runAmbient = safeDt >= 0.03 || (this._ambientVfxTick & 1) === 1;

    for (let i = 0; i < this._animatedMaterials.length; i++) {
      const m = this._animatedMaterials[i];
      if (m?.uniforms?.uTime) {
        m.uniforms.uTime.value = this._elapsed;
      }
    }

    if (this._animatedLanternOrbs?.material) {
      this._animatedLanternOrbs.material.emissiveIntensity = 1.24 + Math.sin(this._elapsed * 2.4) * 0.16;
    }

    const kitchenVisible = this.zoneGroups.get('inn_kitchen')?.visible !== false;
    const courtyardVisible = this.zoneGroups.get('inn_courtyard')?.visible !== false;
    const riverVisible = this.zoneGroups.get('river_backdrop')?.visible !== false || courtyardVisible;
    const frontHallVisible = this.zoneGroups.get('inn_front_hall')?.visible !== false;

    if (courtyardVisible && runAmbient && this._peachTreeRig?.updatePetals) {
      this._peachTreeRig.updatePetals(this._elapsed);
    }
    if (riverVisible && runAmbient && this._willowRig?.updateWillows) {
      this._willowRig.updateWillows(this._elapsed);
    }
    if (kitchenVisible && this._kitchenRig?.updateKitchenVfx) {
      this._kitchenRig.updateKitchenVfx(this._elapsed);
    }
    if (frontHallVisible && runAmbient && this._frontHallTeaSteam && this._frontHallTeaSteamSeeds.length > 0) {
      const sDummy = this._updateDummy;
      for (let i = 0; i < this._frontHallTeaSteamSeeds.length; i++) {
        const sd = this._frontHallTeaSteamSeeds[i];
        const cycle = (this._elapsed * sd.speed + sd.phase) % 1.0;
        sDummy.position.set(
          sd.ox + Math.sin(this._elapsed * 1.9 + sd.phase) * 0.03 * cycle,
          sd.oy + cycle * 0.38,
          sd.oz + Math.cos(this._elapsed * 1.6 + sd.phase) * 0.03 * cycle
        );
        const sc = 0.72 + Math.sin(cycle * Math.PI) * 0.68;
        sDummy.scale.set(sc, sc * 1.25, sc);
        sDummy.rotation.set(0, (sd.baseYaw || 0) + this._elapsed * 0.26 + sd.phase, 0);
        sDummy.updateMatrix();
        this._frontHallTeaSteam.setMatrixAt(i, sDummy.matrix);
      }
      this._frontHallTeaSteam.instanceMatrix.needsUpdate = true;
    }

    if (riverVisible && runAmbient && this._riverLanternMesh && this._riverLanternSeeds.length > 0) {
      const dummy = this._updateDummy;
      dummy.scale.set(1, 1, 1);
      for (let i = 0; i < this._riverLanternSeeds.length; i++) {
        const seed = this._riverLanternSeeds[i];
        const bob = Math.sin(this._elapsed * 1.4 + seed.phase) * 0.03;
        const driftZ = seed.z + Math.sin(this._elapsed * 0.25 + seed.phase) * 0.8;
        dummy.position.set(seed.x, seed.y + bob, driftZ);
        dummy.rotation.set(0, this._elapsed * 0.2 + seed.phase, 0);
        dummy.updateMatrix();
        this._riverLanternMesh.setMatrixAt(i, dummy.matrix);
      }
      this._riverLanternMesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose() {
    this.zoneGroups.clear();
    this.zoneSurfaceMeshes.clear();
    this.stageGroups = { 1: [], 2: [], 3: [], 4: [] };
    this.cameraColliders.length = 0;
    this.occludableMeshes.length = 0;
    this.interactables.length = 0;
    this.gardenPlots.length = 0;
    this._animatedMaterials.length = 0;
    this._riverLanternSeeds.length = 0;
    this._animatedLanternOrbs = null;
    this._lanternFramesMesh = null;
    this._dougongInstMesh = null;
    this._peachTreeRig = null;
    this._willowRig = null;
    this._kitchenRig = null;
    this._frontHallTeaSteam = null;
    this._frontHallTeaSteamSeeds = [];
    this.frontHallMaterials = null;
    this._riverLanternMesh = null;
    this.navGrid?.clearQueue?.();
    this.navGrid = null;
    this.root = null;
  }
}
