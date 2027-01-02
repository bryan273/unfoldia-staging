/**
 * FengduCityLayout
 * Multi-elevation MultiLevelNavGrid (floor 0 Night Market Avenue / Canal Dock / Arched Bridge,
 * floor 1 Spirit Aura Altar Plaza, floor 2 Upper Administrative Forecourt),
 * stair links, obstacle AABBs, corridors, microAnchors, and socialSlots.
 */

import { MultiLevelNavGrid } from '../../nav/MultiLevelNavGrid.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/regions/04_fengdu/FengduCityLayout',
  phase: 'VS-M4',
  regionId: 'reg_04_fengdu',
  responsibility: 'Multi-level navigation grid, parabolic bridge sampling, stair links, and crowd routes',
});

export const FENGDU_NAV_BOUNDS = Object.freeze({
  minX: -52,
  maxX: 52,
  minZ: -48,
  maxZ: 54,
  cellSize: 0.5,
});

export const FENGDU_ELEVATIONS = Object.freeze({
  AVENUE_Y: 0.20,
  DOCK_Y: -0.35,
  BRIDGE_CREST_Y: 1.65,
  WATER_Y: -0.75,
  PLAZA_Y: 1.80,
  ADMIN_Y: 3.60,
});

export const BRIDGE_BOUNDS = Object.freeze({
  minX: -3.5,
  maxX: 3.5,
  minZ: 16.5,
  maxZ: 27.5,
  centerZ: 22.0,
  halfSpanZ: 5.5,
});

export function bridgeHeightAtZ(z) {
  const u = (z - BRIDGE_BOUNDS.centerZ) / BRIDGE_BOUNDS.halfSpanZ;
  if (Math.abs(u) >= 1) return FENGDU_ELEVATIONS.AVENUE_Y;
  const rise = FENGDU_ELEVATIONS.BRIDGE_CREST_Y - FENGDU_ELEVATIONS.AVENUE_Y;
  return FENGDU_ELEVATIONS.AVENUE_Y + rise * (1 - u * u);
}

export function bridgeSlopeAtZ(z) {
  const u = (z - BRIDGE_BOUNDS.centerZ) / BRIDGE_BOUNDS.halfSpanZ;
  if (Math.abs(u) >= 1) return 0;
  const rise = FENGDU_ELEVATIONS.BRIDGE_CREST_Y - FENGDU_ELEVATIONS.AVENUE_Y;
  return (-2 * rise * (z - BRIDGE_BOUNDS.centerZ)) / (BRIDGE_BOUNDS.halfSpanZ * BRIDGE_BOUNDS.halfSpanZ);
}

export function dockHeightAtX(x) {
  if (x >= -13.0) return FENGDU_ELEVATIONS.AVENUE_Y;
  if (x <= -15.5) return FENGDU_ELEVATIONS.DOCK_Y;
  const t = (-13.0 - x) / 2.5;
  return FENGDU_ELEVATIONS.AVENUE_Y + (FENGDU_ELEVATIONS.DOCK_Y - FENGDU_ELEVATIONS.AVENUE_Y) * t;
}

export function dockSlopeAtX(x) {
  if (x < -13.0 && x > -15.5) {
    return (FENGDU_ELEVATIONS.AVENUE_Y - FENGDU_ELEVATIONS.DOCK_Y) / 2.5;
  }
  return 0;
}

function applyBridgeAndDockHeightSampling(navGrid) {
  const floor0 = navGrid.getFloor(0);
  if (!floor0) return;

  for (let gz = 0; gz < navGrid.rows; gz++) {
    const z = navGrid.minZ + (gz + 0.5) * navGrid.cellSize;
    const onBridgeZ = z >= BRIDGE_BOUNDS.minZ && z <= BRIDGE_BOUNDS.maxZ;
    const onDockZ = z >= 13.5 && z <= 17.0;
    const onPath05SlopeZ = z > 42.0 && z <= 52.0;

    for (let gx = 0; gx < navGrid.cols; gx++) {
      const x = navGrid.minX + (gx + 0.5) * navGrid.cellSize;
      const idx = gz * navGrid.cols + gx;

      if (onBridgeZ && Math.abs(x) <= BRIDGE_BOUNDS.maxX + 0.25) {
        floor0.heightGrid[idx] = bridgeHeightAtZ(z);
        floor0.slopeGrid[idx] = bridgeSlopeAtZ(z);
      } else if (onDockZ && x >= -28.0 && x <= -13.0) {
        floor0.heightGrid[idx] = dockHeightAtX(x);
        floor0.slopeGrid[idx] = dockSlopeAtX(x);
      } else if (onPath05SlopeZ && Math.abs(x) <= 5.0) {
        const t = Math.min(1, Math.max(0, (z - 42.0) / 9.0));
        floor0.heightGrid[idx] = FENGDU_ELEVATIONS.AVENUE_Y - t * 0.85;
        floor0.slopeGrid[idx] = -0.85 / 9.0;
      }
    }
  }
}

export function createFengduNavGrid() {
  const navGrid = new MultiLevelNavGrid({
    minX: FENGDU_NAV_BOUNDS.minX,
    maxX: FENGDU_NAV_BOUNDS.maxX,
    minZ: FENGDU_NAV_BOUNDS.minZ,
    maxZ: FENGDU_NAV_BOUNDS.maxZ,
    cellSize: FENGDU_NAV_BOUNDS.cellSize,
    agentRadius: 0.35,
    floors: [
      { floorId: 0, elevationY: FENGDU_ELEVATIONS.AVENUE_Y },
      { floorId: 1, elevationY: FENGDU_ELEVATIONS.PLAZA_Y },
      { floorId: 2, elevationY: FENGDU_ELEVATIONS.ADMIN_Y },
    ],
    defaultWalkable: false,
  });

  // Floor 0 walkable zones:
  // 1) Night Market Avenue & flanking market apron (keeping X in [-7.2, +7.2], Z in [-13.0, +16.5] clear)
  navGrid.setRegionWalkable(-10.8, -14.0, 10.8, 17.0, 0, true);
  // 2) Canal Dock (Ben Kenh) west of avenue along north canal bank
  navGrid.setRegionWalkable(-28.0, 13.5, -10.8, 17.0, 0, true);
  // 3) East canal promenade
  navGrid.setRegionWalkable(10.8, 12.5, 28.0, 17.0, 0, true);
  // 4) Arched Stone Bridge span across canal (|X| <= 3.5, Z in [16.5, 27.5])
  navGrid.setRegionWalkable(-3.5, 16.5, 3.5, 27.5, 0, true);
  // 5) Southern Approach & Market Gate plaza + PATH_05 Riverbank Stepped Stone Slope Corridor (Z in [41.5, 51.5])
  navGrid.setRegionWalkable(-26.0, 27.0, 26.0, 42.0, 0, true);
  navGrid.setRegionWalkable(-3.6, 41.5, 3.6, 51.5, 0, true);
  // Stair apron (Floor 0 -> Floor 1 up past t > 0.62 at z < -14.98)
  navGrid.setRegionWalkable(-4.8, -15.6, 4.8, -13.5, 0, true);

  // Split canal water obstacle AABBs on floorId 0 strictly to |X| > 3.5 so the bridge stays walkable
  navGrid.addStaticObstacleAABB(-52.0, 17.0, -3.55, 27.0, 0, { inflate: false });
  navGrid.addStaticObstacleAABB(3.55, 17.0, 52.0, 27.0, 0, { inflate: false });

  // Flanking Night Market Avenue building blocks (strictly outside X in [-11.5, +11.5])
  navGrid.addStaticObstacleAABB(-52.0, -14.0, -11.5, 13.5, 0, { inflate: true });
  navGrid.addStaticObstacleAABB(11.5, -14.0, 52.0, 12.5, 0, { inflate: true });
  // Southern flanking buildings
  navGrid.addStaticObstacleAABB(-52.0, 27.5, -26.0, 48.0, 0, { inflate: true });
  navGrid.addStaticObstacleAABB(26.0, 27.5, 52.0, 48.0, 0, { inflate: true });
  // Pai Lou archway side pillars at Z = 33.5 (wide clear central gate X in [-4.5, +4.5])
  navGrid.addStaticObstacleAABB(-7.0, 32.8, -4.6, 34.2, 0, { inflate: true });
  navGrid.addStaticObstacleAABB(4.6, 32.8, 7.0, 34.2, 0, { inflate: true });

  // Floor 1: Spirit Aura Altar Plaza (Z in [-34, -14], X in [-16, +16]) + stair aprons (1 -> 0 down, 1 -> 2 up)
  navGrid.setRegionWalkable(-16.0, -34.0, 16.0, -14.0, 1, true);
  navGrid.setRegionWalkable(-4.8, -14.5, 4.8, -13.2, 1, true);
  navGrid.setRegionWalkable(-5.8, -34.6, 5.8, -33.5, 1, true);
  // Central Spirit Aura Altar / Fountain monument obstacle (octagonal core at 0, -23.5)
  navGrid.addStaticObstacleAABB(-3.4, -26.9, 3.4, -20.1, 1, { inflate: true });
  // Twin plaza guardian stone lantern pedestals
  navGrid.addStaticObstacleAABB(-9.2, -20.8, -7.8, -19.4, 1, { inflate: true });
  navGrid.addStaticObstacleAABB(7.8, -20.8, 9.2, -19.4, 1, { inflate: true });

  // Floor 2: Upper Administrative District Forecourt (Z in [-46, -34], X in [-24, +24]) + stair apron (2 -> 1 down)
  navGrid.setRegionWalkable(-24.0, -43.0, 24.0, -33.5, 2, true);
  navGrid.setRegionWalkable(-5.8, -34.0, 5.8, -32.4, 2, true);
  // Palace plinth & bronze braziers
  navGrid.addStaticObstacleAABB(-24.0, -48.0, 24.0, -42.5, 2, { inflate: true });
  navGrid.addStaticObstacleAABB(-7.8, -38.8, -6.2, -37.2, 2, { inflate: true });
  navGrid.addStaticObstacleAABB(6.2, -38.8, 7.8, -37.2, 2, { inflate: true });

  // Apply parabolic bridge heightGrid & slopeGrid + dock ramp on floor 0
  applyBridgeAndDockHeightSampling(navGrid);

  // Stair portals between Floor 0 (Night Market Avenue) <-> Floor 1 (Altar Plaza)
  for (const sx of [-3.2, 0.0, 3.2]) {
    navGrid.addStairLink({
      id: `fengdu_stair_0_1_${sx}`,
      floorA: 0,
      posA: { x: sx, y: FENGDU_ELEVATIONS.AVENUE_Y, z: -12.5 },
      floorB: 1,
      posB: { x: sx, y: FENGDU_ELEVATIONS.PLAZA_Y, z: -16.5 },
      width: 3.4,
      bidirectional: true,
    });
  }

  // Grand staircase between Floor 1 (Altar Plaza) <-> Floor 2 (Admin Forecourt)
  for (const sx of [-4.0, 0.0, 4.0]) {
    navGrid.addStairLink({
      id: `fengdu_stair_1_2_${sx}`,
      floorA: 1,
      posA: { x: sx, y: FENGDU_ELEVATIONS.PLAZA_Y, z: -31.5 },
      floorB: 2,
      posB: { x: sx, y: FENGDU_ELEVATIONS.ADMIN_Y, z: -35.5 },
      width: 4.0,
      bidirectional: true,
    });
  }

  return navGrid;
}

export function createFengduRoutes(navGrid) {
  const corridors = [
    {
      id: 'fengdu_avenue_west_loop',
      loop: true,
      waypoints: [
        { x: -3.4, y: 0.20, z: 14.5, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 6.5 },
        { x: -3.6, y: 0.20, z: 8.0, floorId: 0, anchor: true, pauseMin: 4.5, pauseMax: 7.5, clipName: 'idle_look_around' },
        { x: -3.6, y: 0.20, z: 0.0, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 7.0 },
        { x: -3.6, y: 0.20, z: -8.0, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 7.0 },
        { x: -1.8, y: 0.20, z: -11.2, floorId: 0, anchor: false },
        { x: -1.6, y: 0.20, z: 13.5, floorId: 0, anchor: false },
      ],
    },
    {
      id: 'fengdu_avenue_east_loop',
      loop: true,
      waypoints: [
        { x: 3.4, y: 0.20, z: -10.5, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 6.5 },
        { x: 3.6, y: 0.20, z: -8.0, floorId: 0, anchor: true, pauseMin: 4.5, pauseMax: 7.5 },
        { x: 3.6, y: 0.20, z: 0.0, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 7.0 },
        { x: 3.6, y: 0.20, z: 8.0, floorId: 0, anchor: true, pauseMin: 4.5, pauseMax: 7.5 },
        { x: 1.8, y: 0.20, z: 14.2, floorId: 0, anchor: false },
        { x: 1.8, y: 0.20, z: -10.8, floorId: 0, anchor: false },
      ],
    },
    {
      id: 'fengdu_bridge_south_loop',
      loop: true,
      waypoints: [
        { x: -1.6, y: 0.20, z: 15.2, floorId: 0, anchor: false },
        { x: -1.4, y: 1.65, z: 22.0, floorId: 0, anchor: true, pauseMin: 4.5, pauseMax: 7.5 },
        { x: -1.5, y: 0.20, z: 29.5, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 6.5 },
        { x: 1.5, y: 0.20, z: 36.5, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 6.5 },
        { x: 1.5, y: 0.20, z: 29.5, floorId: 0, anchor: false },
        { x: 1.4, y: 1.65, z: 22.0, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 6.5 },
        { x: 1.6, y: 0.20, z: 15.2, floorId: 0, anchor: false },
      ],
    },
    {
      id: 'fengdu_dock_promenade',
      loop: true,
      waypoints: [
        { x: -8.5, y: 0.20, z: 15.0, floorId: 0, anchor: true, pauseMin: 4.0, pauseMax: 6.5 },
        { x: -17.5, y: -0.35, z: 15.2, floorId: 0, anchor: true, pauseMin: 4.5, pauseMax: 8.0 },
        { x: -24.5, y: -0.35, z: 15.2, floorId: 0, anchor: true, pauseMin: 4.5, pauseMax: 8.0 },
        { x: -12.0, y: 0.20, z: 15.2, floorId: 0, anchor: false },
      ],
    },
    {
      id: 'fengdu_altar_plaza_ring',
      loop: true,
      waypoints: [
        { x: -7.5, y: 1.80, z: -18.5, floorId: 1, anchor: true, pauseMin: 4.0, pauseMax: 7.5 },
        { x: -7.5, y: 1.80, z: -28.5, floorId: 1, anchor: true, pauseMin: 4.0, pauseMax: 7.5 },
        { x: 7.5, y: 1.80, z: -28.5, floorId: 1, anchor: true, pauseMin: 4.0, pauseMax: 7.5 },
        { x: 7.5, y: 1.80, z: -18.5, floorId: 1, anchor: true, pauseMin: 4.0, pauseMax: 7.5 },
      ],
    },
    {
      id: 'fengdu_admin_forecourt_walk',
      loop: true,
      waypoints: [
        { x: -12.0, y: 3.60, z: -37.5, floorId: 2, anchor: true, pauseMin: 4.5, pauseMax: 7.5 },
        { x: 0.0, y: 3.60, z: -39.5, floorId: 2, anchor: true, pauseMin: 4.0, pauseMax: 7.0 },
        { x: 12.0, y: 3.60, z: -37.5, floorId: 2, anchor: true, pauseMin: 4.5, pauseMax: 7.5 },
      ],
    },
  ];

  const microAnchors = [
    { id: 'fd_anchor_stall_1', x: -3.7, y: 0.20, z: 8.0, floorId: 0, lookAt: { x: -9.0, z: 8.0 }, pauseMin: 4.5, pauseMax: 7.5 },
    { id: 'fd_anchor_stall_2', x: 3.7, y: 0.20, z: 8.0, floorId: 0, lookAt: { x: 9.0, z: 8.0 }, pauseMin: 4.5, pauseMax: 7.5 },
    { id: 'fd_anchor_stall_3', x: -3.7, y: 0.20, z: 0.0, floorId: 0, lookAt: { x: -9.0, z: 0.0 }, pauseMin: 4.5, pauseMax: 7.5 },
    { id: 'fd_anchor_stall_4', x: 3.7, y: 0.20, z: 0.0, floorId: 0, lookAt: { x: 9.0, z: 0.0 }, pauseMin: 4.5, pauseMax: 7.5 },
    { id: 'fd_anchor_bridge_crest', x: -2.0, y: 1.65, z: 22.0, floorId: 0, lookAt: { x: -18.0, z: 22.0 }, pauseMin: 5.0, pauseMax: 8.0 },
    { id: 'fd_anchor_dock_skiff', x: -21.0, y: -0.35, z: 15.8, floorId: 0, lookAt: { x: -21.0, z: 22.0 }, pauseMin: 5.0, pauseMax: 8.5 },
    { id: 'fd_anchor_fountain_n', x: 0.0, y: 1.80, z: -18.2, floorId: 1, lookAt: { x: 0.0, z: -23.5 }, pauseMin: 4.5, pauseMax: 7.5 },
    { id: 'fd_anchor_palace_gate', x: 0.0, y: 3.60, z: -39.5, floorId: 2, lookAt: { x: 0.0, z: -45.0 }, pauseMin: 4.5, pauseMax: 7.5 },
  ];

  const socialSlots = [
    { id: 'fd_slot_avenue_n', floorId: 0, a: { x: -2.8, y: 0.20, z: 4.0 }, b: { x: -1.4, y: 0.20, z: 4.0 }, label: 'Avenue North' },
    { id: 'fd_slot_avenue_s', floorId: 0, a: { x: 1.4, y: 0.20, z: -4.0 }, b: { x: 2.8, y: 0.20, z: -4.0 }, label: 'Avenue South' },
    { id: 'fd_slot_bridge_s', floorId: 0, a: { x: -3.2, y: 0.20, z: 29.0 }, b: { x: -1.8, y: 0.20, z: 29.0 }, label: 'Bridge South' },
    { id: 'fd_slot_dock', floorId: 0, a: { x: -19.0, y: -0.35, z: 15.0 }, b: { x: -17.6, y: -0.35, z: 15.0 }, label: 'Canal Dock' },
    { id: 'fd_slot_plaza_e', floorId: 1, a: { x: 5.5, y: 1.80, z: -23.5 }, b: { x: 6.9, y: 1.80, z: -23.5 }, label: 'Altar Plaza East' },
    { id: 'fd_slot_admin', floorId: 2, a: { x: -3.5, y: 3.60, z: -38.0 }, b: { x: -2.1, y: 3.60, z: -38.0 }, label: 'Admin Forecourt' },
  ];

  if (navGrid) {
    for (let i = 0; i < socialSlots.length; i++) {
      navGrid.markSocialSlot(socialSlots[i].a.x, socialSlots[i].a.z, socialSlots[i].floorId);
      navGrid.markSocialSlot(socialSlots[i].b.x, socialSlots[i].b.z, socialSlots[i].floorId);
    }
  }

  return { corridors, microAnchors, socialSlots };
}
