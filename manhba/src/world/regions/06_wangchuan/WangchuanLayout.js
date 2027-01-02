/**
 * WangchuanLayout
 * Multi-elevation MultiLevelNavGrid for Map 06 Vong Xuyen Ha (reg_06_wangchuan):
 * - South Bank: Old Stone Pier (Ben Da Cu, Y = 0.25m) + PATH_06 Misty Bamboo-Grove Flagstone Corridor
 *   (Z = +14.0 .. +50.0, ascending smoothly Y = 0.25m -> 2.05m to Sansheng Bamboo Archway)
 * - East Promontory: Weeping Willow Promontory (Mom Da Lieu Ru, X = +18..+33, Z = -22..-10, Y = 0.25m -> 2.55m)
 * - North Bank: Fengdu Stone Landing (Ben Da Phong Do, X = -24..-12, Z = -47.5..-42.0, Y = 0.25m) +
 *   PATH_05 Riverbank Stepped Stone Slope & Wayside Tea Awning (Z = -47.5 .. -86.0, Y = 0.25m -> 3.75m)
 * - Open Wangchuan River basin (Z in [-42.0, +4.5] outside Willow Promontory) is strictly water-blocked
 *   so crossing between South Bank, Willow Promontory, and North Bank requires boarding the Ferryman skiff.
 */

import { MultiLevelNavGrid } from '../../nav/MultiLevelNavGrid.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/regions/06_wangchuan/WangchuanLayout',
  phase: 'VS-M5',
  regionId: 'reg_06_wangchuan',
  responsibility: 'Wangchuan MultiLevelNavGrid, 3 disconnected river shores, PATH_05 & PATH_06 slopes, and NPC routes',
});

export const WANGCHUAN_NAV_BOUNDS = Object.freeze({
  minX: -38,
  maxX: 38,
  minZ: -88,
  maxZ: 52,
  cellSize: 0.5,
});

export const WANGCHUAN_ELEVATIONS = Object.freeze({
  WATER_Y: -0.35,
  PIER_Y: 0.25,
  PATH06_TOP_Y: 2.05,
  WILLOW_TOP_Y: 2.55,
  PATH05_TEA_Y: 2.05,
  PATH05_TOP_Y: 3.75,
});

export const PIER_ANCHORS = Object.freeze({
  old_stone_pier: Object.freeze({
    id: 'old_stone_pier',
    walkPos: Object.freeze({ x: 0.0, y: 0.25, z: 7.2, yaw: 0.0 }),
    boatMoorPos: Object.freeze({ x: 0.0, y: -0.32, z: 2.8, yaw: 0.0 }),
    interactPos: Object.freeze([0.0, 0.25, 5.2]),
  }),
  willow_promontory: Object.freeze({
    id: 'willow_promontory',
    walkPos: Object.freeze({ x: 20.4, y: 0.30, z: -16.0, yaw: 1.57 }),
    boatMoorPos: Object.freeze({ x: 17.2, y: -0.32, z: -16.0, yaw: -1.57 }),
    interactPos: Object.freeze([19.0, 0.28, -16.0]),
  }),
  fengdu_landing: Object.freeze({
    id: 'fengdu_landing',
    walkPos: Object.freeze({ x: -18.0, y: 0.25, z: -45.2, yaw: 3.1416 }),
    boatMoorPos: Object.freeze({ x: -18.0, y: -0.32, z: -40.8, yaw: 3.1416 }),
    interactPos: Object.freeze([-18.0, 0.25, -43.4]),
  }),
});

export function samplePath06Height(z) {
  if (z <= 16.0) return { y: WANGCHUAN_ELEVATIONS.PIER_Y, slope: 0 };
  if (z >= 46.0) return { y: WANGCHUAN_ELEVATIONS.PATH06_TOP_Y, slope: 0 };
  const t = (z - 16.0) / 30.0;
  const rise = WANGCHUAN_ELEVATIONS.PATH06_TOP_Y - WANGCHUAN_ELEVATIONS.PIER_Y;
  return {
    y: WANGCHUAN_ELEVATIONS.PIER_Y + rise * t,
    slope: rise / 30.0,
  };
}

export function samplePath05Height(z) {
  if (z >= -48.0) return { y: WANGCHUAN_ELEVATIONS.PIER_Y, slope: 0 };
  if (z <= -83.0) return { y: WANGCHUAN_ELEVATIONS.PATH05_TOP_Y, slope: 0 };
  const t = (-48.0 - z) / 35.0;
  const rise = WANGCHUAN_ELEVATIONS.PATH05_TOP_Y - WANGCHUAN_ELEVATIONS.PIER_Y;
  return {
    y: WANGCHUAN_ELEVATIONS.PIER_Y + rise * t,
    slope: rise / 35.0,
  };
}

export function sampleWillowPromontoryHeight(x) {
  if (x <= 20.5) return { y: 0.28, slope: 0 };
  if (x >= 27.5) return { y: WANGCHUAN_ELEVATIONS.WILLOW_TOP_Y, slope: 0 };
  const t = (x - 20.5) / 7.0;
  const rise = WANGCHUAN_ELEVATIONS.WILLOW_TOP_Y - 0.28;
  return {
    y: 0.28 + rise * t,
    slope: rise / 7.0,
  };
}

export function createWangchuanNavGrid() {
  const navGrid = new MultiLevelNavGrid({
    minX: WANGCHUAN_NAV_BOUNDS.minX,
    maxX: WANGCHUAN_NAV_BOUNDS.maxX,
    minZ: WANGCHUAN_NAV_BOUNDS.minZ,
    maxZ: WANGCHUAN_NAV_BOUNDS.maxZ,
    cellSize: WANGCHUAN_NAV_BOUNDS.cellSize,
    agentRadius: 0.32,
    floors: [
      { floorId: 0, elevationY: WANGCHUAN_ELEVATIONS.PIER_Y },
    ],
    defaultWalkable: false,
  });

  // 1. South Shore: Old Stone Pier (X in [-5.2, +5.2], Z in [4.6, 15.0]) + Riverbank Promenade (X in [-16, +16], Z in [11.5, 17.5])
  navGrid.setRegionWalkable(-5.2, 4.6, 5.2, 15.0, 0, true);
  navGrid.setRegionWalkable(-16.0, 11.5, 16.0, 17.5, 0, true);

  // 2. PATH_06: Misty Bamboo-Grove Flagstone Corridor (X in [-3.8, +3.8], Z in [16.0, 49.5])
  navGrid.setRegionWalkable(-3.8, 16.0, 3.8, 49.5, 0, true);

  // 3. Weeping Willow Promontory (disconnected mid-east cliff island: X in [18.4, 33.0], Z in [-21.5, -10.5])
  navGrid.setRegionWalkable(18.4, -21.5, 33.0, -10.5, 0, true);
  // Gnarled ancient willow trunk obstacle at crest (29.5, -16.0)
  navGrid.addStaticObstacleAABB(28.3, -17.2, 30.8, -14.8, 0, { inflate: true });

  // 4. North Shore: Fengdu Stone Landing (X in [-24.0, -12.0], Z in [-48.5, -42.6]) + PATH_05 Stepped Stone Slope (X in [-21.8, -14.2], Z in [-86.0, -48.0])
  navGrid.setRegionWalkable(-24.0, -48.5, -12.0, -42.6, 0, true);
  navGrid.setRegionWalkable(-21.8, -86.0, -14.2, -48.0, 0, true);
  // Wayside Tea Awning terrace off PATH_05 (X in [-14.5, -9.8], Z in [-70.5, -63.5])
  navGrid.setRegionWalkable(-14.5, -70.5, -9.8, -63.5, 0, true);
  // Tea table obstacle inside awning leaving seating/counter front walkable
  navGrid.addStaticObstacleAABB(-12.6, -67.8, -11.2, -66.2, 0, { inflate: false });

  // Populate smooth elevation & slope grids for PATH_06, PATH_05, and Willow Promontory
  const floor0 = navGrid.getFloor(0);
  if (floor0) {
    for (let gz = 0; gz < navGrid.rows; gz++) {
      const z = navGrid.minZ + (gz + 0.5) * navGrid.cellSize;
      for (let gx = 0; gx < navGrid.cols; gx++) {
        const x = navGrid.minX + (gx + 0.5) * navGrid.cellSize;
        const idx = gz * navGrid.cols + gx;

        if (z > 16.0 && Math.abs(x) <= 6.0) {
          const s = samplePath06Height(z);
          floor0.heightGrid[idx] = s.y;
          floor0.slopeGrid[idx] = s.slope;
        } else if (z < -48.0 && x >= -25.0 && x <= -8.5) {
          const s = samplePath05Height(z);
          floor0.heightGrid[idx] = s.y;
          floor0.slopeGrid[idx] = s.slope;
        } else if (x >= 18.0 && z >= -22.5 && z <= -9.5) {
          const s = sampleWillowPromontoryHeight(x);
          floor0.heightGrid[idx] = s.y;
          floor0.slopeGrid[idx] = s.slope;
        } else {
          floor0.heightGrid[idx] = WANGCHUAN_ELEVATIONS.PIER_Y;
          floor0.slopeGrid[idx] = 0;
        }
      }
    }
  }

  return navGrid;
}

export function createWangchuanRoutes(navGrid) {
  const corridors = [
    {
      id: 'wangchuan_south_pier_lantern_walk',
      loop: true,
      waypoints: [
        { x: -12.0, y: 0.25, z: 13.8, floorId: 0, anchor: true, pauseMin: 4.5, pauseMax: 7.5 },
        { x: -3.2, y: 0.25, z: 11.2, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 7.0 },
        { x: -2.4, y: 0.25, z: 6.4, floorId: 0, anchor: true, pauseMin: 5.0, pauseMax: 8.0 },
        { x: 2.6, y: 0.25, z: 7.2, floorId: 0, anchor: true, pauseMin: 4.5, pauseMax: 7.5 },
        { x: 11.5, y: 0.25, z: 13.6, floorId: 0, anchor: true, pauseMin: 4.5, pauseMax: 7.5 },
        { x: 0.0, y: 0.25, z: 14.6, floorId: 0, anchor: false },
      ],
    },
    {
      id: 'wangchuan_path06_bamboo_patrol',
      loop: true,
      waypoints: [
        { x: -1.6, y: 0.25, z: 15.5, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 6.5 },
        { x: -1.5, y: 0.95, z: 27.5, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 7.0 },
        { x: 1.5, y: 1.75, z: 41.0, floorId: 0, anchor: true, pauseMin: 4.5, pauseMax: 7.5 },
        { x: 1.4, y: 0.85, z: 25.5, floorId: 0, anchor: false },
      ],
    },
    {
      id: 'wangchuan_path05_fengdu_slope_walk',
      loop: true,
      waypoints: [
        { x: -19.5, y: 0.25, z: -45.5, floorId: 0, anchor: true, pauseMin: 4.5, pauseMax: 7.5 },
        { x: -18.2, y: 1.35, z: -59.0, floorId: 0, anchor: false },
        { x: -13.6, y: 2.05, z: -66.8, floorId: 0, anchor: true, pauseMin: 5.0, pauseMax: 8.5 },
        { x: -17.8, y: 3.35, z: -79.0, floorId: 0, anchor: true, pauseMin: 4.5, pauseMax: 7.5 },
        { x: -16.8, y: 1.65, z: -62.0, floorId: 0, anchor: false },
      ],
    },
    {
      id: 'wangchuan_willow_cliff_vigil',
      loop: true,
      waypoints: [
        { x: 21.0, y: 0.38, z: -15.5, floorId: 0, anchor: true, pauseMin: 5.0, pauseMax: 8.0 },
        { x: 26.8, y: 2.32, z: -13.0, floorId: 0, anchor: true, pauseMin: 5.5, pauseMax: 9.0 },
        { x: 27.2, y: 2.45, z: -18.8, floorId: 0, anchor: true, pauseMin: 5.5, pauseMax: 8.5 },
      ],
    },
  ];

  const microAnchors = [
    { id: 'wc_anchor_old_pier_edge', x: -2.5, y: 0.25, z: 5.8, floorId: 0, lookAt: { x: 0.0, z: -30.0 }, pauseMin: 5.0, pauseMax: 8.5 },
    { id: 'wc_anchor_lantern_release', x: 8.2, y: 0.25, z: 12.4, floorId: 0, lookAt: { x: 8.2, z: 4.0 }, pauseMin: 5.0, pauseMax: 8.5 },
    { id: 'wc_anchor_bamboo_stele', x: 2.0, y: 1.15, z: 31.0, floorId: 0, lookAt: { x: 3.6, z: 31.0 }, pauseMin: 4.5, pauseMax: 7.5 },
    { id: 'wc_anchor_tea_awning', x: -13.4, y: 2.05, z: -65.4, floorId: 0, lookAt: { x: -11.8, z: -67.0 }, pauseMin: 5.5, pauseMax: 9.0 },
    { id: 'wc_anchor_willow_bough', x: 26.6, y: 2.28, z: -18.2, floorId: 0, lookAt: { x: 14.0, z: -65.0 }, pauseMin: 5.5, pauseMax: 9.0 },
  ];

  const socialSlots = [
    { id: 'wc_slot_south_pier', floorId: 0, a: { x: -6.2, y: 0.25, z: 13.4 }, b: { x: -4.8, y: 0.25, z: 13.4 }, label: 'Old Pier Waiting Bank' },
    { id: 'wc_slot_bamboo_arch', floorId: 0, a: { x: -1.6, y: 0.85, z: 26.0 }, b: { x: -0.2, y: 0.85, z: 26.0 }, label: 'Bamboo Path Clearing' },
    { id: 'wc_slot_tea_awning', floorId: 0, a: { x: -13.8, y: 2.05, z: -68.2 }, b: { x: -12.4, y: 2.05, z: -68.2 }, label: 'Wayside Tea Awning' },
  ];

  if (navGrid) {
    for (let i = 0; i < socialSlots.length; i++) {
      navGrid.markSocialSlot(socialSlots[i].a.x, socialSlots[i].a.z, socialSlots[i].floorId);
      navGrid.markSocialSlot(socialSlots[i].b.x, socialSlots[i].b.z, socialSlots[i].floorId);
    }
  }

  return { corridors, microAnchors, socialSlots };
}
