/**
 * MultiLevelNavGrid
 * Multi-floor 2D occupancy navigation grid with stair portals, corner-inflated
 * static/dynamic obstacles, A* + line-of-sight string-pulling, and bounded async queue.
 */

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/world/nav/MultiLevelNavGrid',
  phase: 'VS-M2',
  responsibility: 'Multi-floor A* pathfinding, stair height/slope sampling, and obstacle inflation',
});

export const CELL_SIZE_DEFAULT = 0.5;
export const MAX_ASTAR_PER_FRAME = 2;
export const DEFAULT_AGENT_RADIUS = 0.35;

export const CELL_TYPES = Object.freeze({
  BLOCKED: 0,
  WALKABLE: 1,
  STAIR_PORTAL: 2,
  SOCIAL_SLOT: 3,
});

const SQRT2 = Math.SQRT2;
const DIRS_8_X = [1, -1, 0, 0, 1, 1, -1, -1];
const DIRS_8_Z = [0, 0, 1, -1, 1, -1, 1, -1];
const DIRS_8_COST = [1, 1, 1, 1, SQRT2, SQRT2, SQRT2, SQRT2];

function readPos(pos, out) {
  if (!pos) {
    out.x = 0;
    out.y = 0;
    out.z = 0;
    return out;
  }
  if (Array.isArray(pos)) {
    out.x = Number(pos[0]) || 0;
    out.y = Number(pos[1]) || 0;
    out.z = Number(pos[2]) || 0;
    return out;
  }
  out.x = Number(pos.x) || 0;
  out.y = Number(pos.y) || 0;
  out.z = Number(pos.z) || 0;
  return out;
}

function pointToSegmentDistSq2D(px, pz, ax, az, bx, bz, outProj) {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  let t = 0;
  if (lenSq > 1e-8) {
    t = ((px - ax) * abx + (pz - az) * abz) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
  }
  const cx = ax + abx * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dz = pz - cz;
  if (outProj) {
    outProj.t = t;
    outProj.cx = cx;
    outProj.cz = cz;
  }
  return dx * dx + dz * dz;
}

export class MultiLevelNavGrid {
  constructor({
    minX = -32,
    maxX = 32,
    minZ = -32,
    maxZ = 32,
    cellSize = CELL_SIZE_DEFAULT,
    agentRadius = DEFAULT_AGENT_RADIUS,
    floors = [
      { floorId: 0, elevationY: 0.0 },
      { floorId: 1, elevationY: 3.4 },
      { floorId: 2, elevationY: 6.8 },
    ],
    defaultWalkable = true,
  } = {}) {
    this.minX = minX;
    this.maxX = maxX;
    this.minZ = minZ;
    this.maxZ = maxZ;
    this.cellSize = Math.max(0.1, Number(cellSize) || CELL_SIZE_DEFAULT);
    this.invCellSize = 1 / this.cellSize;
    this.agentRadius = Math.max(0.05, Number(agentRadius) || DEFAULT_AGENT_RADIUS);
    this.defaultWalkable = Boolean(defaultWalkable);

    this.cols = Math.max(1, Math.ceil((maxX - minX) * this.invCellSize));
    this.rows = Math.max(1, Math.ceil((maxZ - minZ) * this.invCellSize));
    this.cellsPerFloor = this.cols * this.rows;

    this.floors = new Map();
    this.floorList = [];
    this.stairLinks = [];
    this.staticObstacles = [];

    this._pendingQueue = [];
    this._pendingByAgent = new Map();

    // Reusable A* scratch buffers (allocated lazily to floorCount * cellsPerFloor)
    this._astarCap = 0;
    this._gScore = new Float32Array(0);
    this._fScore = new Float32Array(0);
    this._parentIdx = new Int32Array(0);
    this._closedStamp = new Uint32Array(0);
    this._openStamp = new Uint32Array(0);
    this._heapNodes = new Int32Array(0);
    this._heapF = new Float32Array(0);
    this._searchEpoch = 0;

    // Reusable scratch objects to keep hot-path lookups low-churn
    this._tmpStart = { x: 0, y: 0, z: 0 };
    this._tmpGoal = { x: 0, y: 0, z: 0 };
    this._tmpProj = { t: 0, cx: 0, cz: 0 };
    this._tmpSample = { y: 0, slope: 0, onStair: false, floorId: 0 };
    this._tmpClamp = { x: 0, z: 0 };

    if (Array.isArray(floors)) {
      for (const f of floors) {
        if (typeof f === 'number') {
          this.addFloor(f, f * 3.4);
        } else if (f && typeof f === 'object') {
          this.addFloor(f.floorId ?? 0, f.elevationY ?? 0);
        }
      }
    }
  }

  addFloor(floorId, elevationY = 0) {
    const id = Number(floorId) | 0;
    if (this.floors.has(id)) {
      const existing = this.floors.get(id);
      existing.elevationY = Number(elevationY) || 0;
      return existing;
    }

    const baseGrid = new Uint8Array(this.cellsPerFloor);
    const inflatedGrid = new Uint8Array(this.cellsPerFloor);
    const dynamicGrid = new Uint8Array(this.cellsPerFloor);
    const heightGrid = new Float32Array(this.cellsPerFloor);
    const slopeGrid = new Float32Array(this.cellsPerFloor);

    const fillVal = this.defaultWalkable ? CELL_TYPES.WALKABLE : CELL_TYPES.BLOCKED;
    baseGrid.fill(fillVal);
    inflatedGrid.fill(fillVal);
    heightGrid.fill(Number(elevationY) || 0);

    const layerIndex = this.floorList.length;
    const floor = {
      floorId: id,
      layerIndex,
      elevationY: Number(elevationY) || 0,
      baseGrid,
      inflatedGrid,
      dynamicGrid,
      heightGrid,
      slopeGrid,
      portalCells: new Map(), // cellIdx -> array of stairLink indices
    };

    this.floors.set(id, floor);
    this.floorList.push(floor);
    this._ensureAstarBuffers();
    return floor;
  }

  _ensureAstarBuffers() {
    const needed = Math.max(1, this.floorList.length) * this.cellsPerFloor;
    if (needed <= this._astarCap) return;
    this._astarCap = needed;
    this._gScore = new Float32Array(needed);
    this._fScore = new Float32Array(needed);
    this._parentIdx = new Int32Array(needed);
    this._closedStamp = new Uint32Array(needed);
    this._openStamp = new Uint32Array(needed);
    this._heapNodes = new Int32Array(needed);
    this._heapF = new Float32Array(needed);
  }

  getFloor(floorId) {
    return this.floors.get(Number(floorId) | 0) || null;
  }

  getFloorElevation(floorId) {
    const f = this.getFloor(floorId);
    return f ? f.elevationY : 0;
  }

  getClosestFloorId(y = 0) {
    let bestId = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < this.floorList.length; i++) {
      const f = this.floorList[i];
      const diff = Math.abs(f.elevationY - y);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestId = f.floorId;
      }
    }
    return bestId;
  }

  worldToGrid(x, z) {
    const gx = Math.floor((x - this.minX) * this.invCellSize);
    const gz = Math.floor((z - this.minZ) * this.invCellSize);
    return {
      gx: gx < 0 ? 0 : gx >= this.cols ? this.cols - 1 : gx,
      gz: gz < 0 ? 0 : gz >= this.rows ? this.rows - 1 : gz,
      inBounds: gx >= 0 && gx < this.cols && gz >= 0 && gz < this.rows,
    };
  }

  _worldToGx(x) {
    return Math.floor((x - this.minX) * this.invCellSize);
  }

  _worldToGz(z) {
    return Math.floor((z - this.minZ) * this.invCellSize);
  }

  gridToWorld(gx, gz, floorId = 0) {
    const floor = this.getFloor(floorId);
    const x = this.minX + (gx + 0.5) * this.cellSize;
    const z = this.minZ + (gz + 0.5) * this.cellSize;
    const y = floor ? floor.elevationY : 0;
    return { x, y, z, floorId: floor ? floor.floorId : floorId };
  }

  setRegionWalkable(minX, minZ, maxX, maxZ, floorId = 0, walkable = true) {
    const floor = this.getFloor(floorId) || this.addFloor(floorId, floorId * 3.4);
    const gx0 = Math.max(0, Math.floor((Math.min(minX, maxX) - this.minX) * this.invCellSize));
    const gx1 = Math.min(this.cols - 1, Math.floor((Math.max(minX, maxX) - this.minX) * this.invCellSize));
    const gz0 = Math.max(0, Math.floor((Math.min(minZ, maxZ) - this.minZ) * this.invCellSize));
    const gz1 = Math.min(this.rows - 1, Math.floor((Math.max(minZ, maxZ) - this.minZ) * this.invCellSize));
    const val = walkable ? CELL_TYPES.WALKABLE : CELL_TYPES.BLOCKED;

    for (let gz = gz0; gz <= gz1; gz++) {
      const rowOffset = gz * this.cols;
      for (let gx = gx0; gx <= gx1; gx++) {
        const idx = rowOffset + gx;
        floor.baseGrid[idx] = val;
        floor.inflatedGrid[idx] = val;
      }
    }
  }

  addStaticObstacleAABB(minX, minZ, maxX, maxZ, floorId = 0, { inflate = true, radius = this.agentRadius } = {}) {
    const floor = this.getFloor(floorId) || this.addFloor(floorId, floorId * 3.4);
    const x0 = Math.min(minX, maxX);
    const x1 = Math.max(minX, maxX);
    const z0 = Math.min(minZ, maxZ);
    const z1 = Math.max(minZ, maxZ);
    const r = inflate ? Math.max(0, Number(radius) || 0) : 0;

    this.staticObstacles.push({ minX: x0, minZ: z0, maxX: x1, maxZ: z1, floorId: floor.floorId, radius: r });

    // Base grid blocking
    const bgx0 = Math.max(0, Math.floor((x0 - this.minX) * this.invCellSize));
    const bgx1 = Math.min(this.cols - 1, Math.floor((x1 - this.minX) * this.invCellSize));
    const bgz0 = Math.max(0, Math.floor((z0 - this.minZ) * this.invCellSize));
    const bgz1 = Math.min(this.rows - 1, Math.floor((z1 - this.minZ) * this.invCellSize));

    for (let gz = bgz0; gz <= bgz1; gz++) {
      const rowOffset = gz * this.cols;
      for (let gx = bgx0; gx <= bgx1; gx++) {
        const idx = rowOffset + gx;
        floor.baseGrid[idx] = CELL_TYPES.BLOCKED;
        floor.inflatedGrid[idx] = CELL_TYPES.BLOCKED;
      }
    }

    // Corner-inflated grid blocking using Euclidean distance to AABB
    if (r > 0) {
      const igx0 = Math.max(0, Math.floor((x0 - r - this.minX) * this.invCellSize));
      const igx1 = Math.min(this.cols - 1, Math.floor((x1 + r - this.minX) * this.invCellSize));
      const igz0 = Math.max(0, Math.floor((z0 - r - this.minZ) * this.invCellSize));
      const igz1 = Math.min(this.rows - 1, Math.floor((z1 + r - this.minZ) * this.invCellSize));
      const rSq = r * r;

      for (let gz = igz0; gz <= igz1; gz++) {
        const cz = this.minZ + (gz + 0.5) * this.cellSize;
        const clampedZ = cz < z0 ? z0 : cz > z1 ? z1 : cz;
        const dz = cz - clampedZ;
        const rowOffset = gz * this.cols;

        for (let gx = igx0; gx <= igx1; gx++) {
          const cx = this.minX + (gx + 0.5) * this.cellSize;
          const clampedX = cx < x0 ? x0 : cx > x1 ? x1 : cx;
          const dx = cx - clampedX;
          if (dx * dx + dz * dz <= rSq) {
            const idx = rowOffset + gx;
            if (floor.inflatedGrid[idx] !== CELL_TYPES.STAIR_PORTAL) {
              floor.inflatedGrid[idx] = CELL_TYPES.BLOCKED;
            }
          }
        }
      }
    }
  }

  setDynamicBlock(x, z, radius = this.agentRadius, floorId = 0, blocked = true) {
    const floor = this.getFloor(floorId);
    if (!floor) return;
    const r = Math.max(0.05, Number(radius) || this.agentRadius);
    const gx0 = Math.max(0, Math.floor((x - r - this.minX) * this.invCellSize));
    const gx1 = Math.min(this.cols - 1, Math.floor((x + r - this.minX) * this.invCellSize));
    const gz0 = Math.max(0, Math.floor((z - r - this.minZ) * this.invCellSize));
    const gz1 = Math.min(this.rows - 1, Math.floor((z + r - this.minZ) * this.invCellSize));
    const rSq = r * r;

    for (let gz = gz0; gz <= gz1; gz++) {
      const cz = this.minZ + (gz + 0.5) * this.cellSize;
      const dz = cz - z;
      const rowOffset = gz * this.cols;
      for (let gx = gx0; gx <= gx1; gx++) {
        const cx = this.minX + (gx + 0.5) * this.cellSize;
        const dx = cx - x;
        if (dx * dx + dz * dz <= rSq) {
          const idx = rowOffset + gx;
          if (blocked) {
            floor.dynamicGrid[idx] = 1;
          } else {
            floor.dynamicGrid[idx] = 0;
          }
        }
      }
    }
  }

  markSocialSlot(x, z, floorId = 0) {
    const floor = this.getFloor(floorId);
    if (!floor) return false;
    const gx = this._worldToGx(x);
    const gz = this._worldToGz(z);
    if (gx < 0 || gx >= this.cols || gz < 0 || gz >= this.rows) return false;
    const idx = gz * this.cols + gx;
    if (floor.inflatedGrid[idx] === CELL_TYPES.BLOCKED) return false;
    floor.baseGrid[idx] = CELL_TYPES.SOCIAL_SLOT;
    floor.inflatedGrid[idx] = CELL_TYPES.SOCIAL_SLOT;
    return true;
  }

  addStairLink({
    id = null,
    floorA = 0,
    posA,
    floorB = 1,
    posB,
    midPos = null,
    width = 1.6,
    bidirectional = true,
  } = {}) {
    const fA = this.getFloor(floorA) || this.addFloor(floorA, floorA * 3.4);
    const fB = this.getFloor(floorB) || this.addFloor(floorB, floorB * 3.4);

    const a = readPos(posA, { x: 0, y: fA.elevationY, z: 0 });
    const b = readPos(posB, { x: 0, y: fB.elevationY, z: 0 });
    if (a.y === 0 && fA.elevationY !== 0 && !posA?.y && !Array.isArray(posA)) a.y = fA.elevationY;
    if (b.y === 0 && fB.elevationY !== 0 && !posB?.y && !Array.isArray(posB)) b.y = fB.elevationY;

    const m = midPos
      ? readPos(midPos, { x: 0, y: 0, z: 0 })
      : { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5, z: (a.z + b.z) * 0.5 };

    const horizLen = Math.max(0.05, Math.hypot(b.x - a.x, b.z - a.z));
    const slope = (b.y - a.y) / horizLen;

    const cellA = this.worldToGrid(a.x, a.z);
    const cellB = this.worldToGrid(b.x, b.z);
    const idxA = cellA.gz * this.cols + cellA.gx;
    const idxB = cellB.gz * this.cols + cellB.gx;

    fA.baseGrid[idxA] = CELL_TYPES.STAIR_PORTAL;
    fA.inflatedGrid[idxA] = CELL_TYPES.STAIR_PORTAL;
    fB.baseGrid[idxB] = CELL_TYPES.STAIR_PORTAL;
    fB.inflatedGrid[idxB] = CELL_TYPES.STAIR_PORTAL;

    const linkIdx = this.stairLinks.length;
    const link = {
      id: id || `stair_${linkIdx}`,
      floorA: fA.floorId,
      floorB: fB.floorId,
      cellIdxA: idxA,
      cellIdxB: idxB,
      gxA: cellA.gx,
      gzA: cellA.gz,
      gxB: cellB.gx,
      gzB: cellB.gz,
      posA: a,
      midPos: m,
      posB: b,
      slope,
      width: Math.max(0.6, Number(width) || 1.6),
      horizLen,
      bidirectional: Boolean(bidirectional),
    };

    this.stairLinks.push(link);

    let listA = fA.portalCells.get(idxA);
    if (!listA) {
      listA = [];
      fA.portalCells.set(idxA, listA);
    }
    listA.push(linkIdx);

    if (link.bidirectional) {
      let listB = fB.portalCells.get(idxB);
      if (!listB) {
        listB = [];
        fB.portalCells.set(idxB, listB);
      }
      listB.push(linkIdx);
    }

    return link;
  }

  isCellWalkable(gx, gz, floorId = 0, ignoreInflation = false) {
    if (gx < 0 || gx >= this.cols || gz < 0 || gz >= this.rows) return false;
    const floor = this.getFloor(floorId);
    if (!floor) return false;
    const idx = gz * this.cols + gx;
    if (floor.dynamicGrid[idx] !== 0) return false;
    const grid = ignoreInflation ? floor.baseGrid : floor.inflatedGrid;
    return grid[idx] !== CELL_TYPES.BLOCKED;
  }

  isWalkable(x, z, floorId = 0, { ignoreInflation = false } = {}) {
    const gx = this._worldToGx(x);
    const gz = this._worldToGz(z);
    return this.isCellWalkable(gx, gz, floorId, ignoreInflation);
  }

  getNearestWalkable(x, z, floorId = 0, maxSearchRadiusCells = 20) {
    const floor = this.getFloor(floorId);
    if (!floor) return null;

    const startGx = Math.max(0, Math.min(this.cols - 1, this._worldToGx(x)));
    const startGz = Math.max(0, Math.min(this.rows - 1, this._worldToGz(z)));

    if (this.isCellWalkable(startGx, startGz, floor.floorId)) {
      return this.gridToWorld(startGx, startGz, floor.floorId);
    }

    let bestGx = -1;
    let bestGz = -1;
    let bestDistSq = Infinity;

    for (let r = 1; r <= maxSearchRadiusCells; r++) {
      const gxMin = Math.max(0, startGx - r);
      const gxMax = Math.min(this.cols - 1, startGx + r);
      const gzMin = Math.max(0, startGz - r);
      const gzMax = Math.min(this.rows - 1, startGz + r);

      for (let gz = gzMin; gz <= gzMax; gz++) {
        for (let gx = gxMin; gx <= gxMax; gx++) {
          if (gx !== gxMin && gx !== gxMax && gz !== gzMin && gz !== gzMax) continue;
          if (!this.isCellWalkable(gx, gz, floor.floorId)) continue;
          const dx = gx - startGx;
          const dz = gz - startGz;
          const dSq = dx * dx + dz * dz;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestGx = gx;
            bestGz = gz;
          }
        }
      }
      if (bestGx >= 0) {
        return this.gridToWorld(bestGx, bestGz, floor.floorId);
      }
    }
    return null;
  }

  hasLineOfSight(a, b, floorId = 0, stepSize = this.cellSize * 0.4) {
    const ax = Array.isArray(a) ? a[0] : a.x;
    const az = Array.isArray(a) ? a[2] : a.z;
    const bx = Array.isArray(b) ? b[0] : b.x;
    const bz = Array.isArray(b) ? b[2] : b.z;

    const dx = bx - ax;
    const dz = bz - az;
    const dist = Math.hypot(dx, dz);
    if (dist <= 1e-4) {
      return this.isWalkable(ax, az, floorId);
    }

    const steps = Math.max(2, Math.ceil(dist / Math.max(0.05, stepSize)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const sx = ax + dx * t;
      const sz = az + dz * t;
      if (!this.isWalkable(sx, sz, floorId)) {
        return false;
      }
    }
    return true;
  }

  sampleHeightAndSlope(x, z, floorId = 0, out = null) {
    const res = out || this._tmpSample;
    const floor = this.getFloor(floorId);
    const resolvedFloorId = floor ? floor.floorId : (Number(floorId) | 0);
    const baseY = floor ? floor.elevationY : 0;

    res.y = baseY;
    res.slope = 0;
    res.onStair = false;
    res.floorId = resolvedFloorId;

    // Check stair corridors touching this floor
    for (let i = 0; i < this.stairLinks.length; i++) {
      const link = this.stairLinks[i];
      if (link.floorA !== resolvedFloorId && link.floorB !== resolvedFloorId) continue;

      const halfW = link.width * 0.55;
      const dSq = pointToSegmentDistSq2D(
        x,
        z,
        link.posA.x,
        link.posA.z,
        link.posB.x,
        link.posB.z,
        this._tmpProj
      );
      if (dSq <= halfW * halfW) {
        const t = this._tmpProj.t;
        const y = link.posA.y + (link.posB.y - link.posA.y) * t;
        res.y = y;
        res.slope = link.floorA === resolvedFloorId ? link.slope : -link.slope;
        res.onStair = true;
        return res;
      }
    }

    if (floor) {
      const gx = Math.max(0, Math.min(this.cols - 1, this._worldToGx(x)));
      const gz = Math.max(0, Math.min(this.rows - 1, this._worldToGz(z)));
      const idx = gz * this.cols + gx;
      res.y = floor.heightGrid[idx];
      res.slope = floor.slopeGrid[idx];
    }

    return res;
  }

  clampToWalkable(x, z, floorId = 0, prevX = x, prevZ = z, out = null) {
    const res = out || this._tmpClamp;
    if (this.isWalkable(x, z, floorId)) {
      res.x = x;
      res.z = z;
      return res;
    }
    // Try axis-separated sliding
    if (this.isWalkable(x, prevZ, floorId)) {
      res.x = x;
      res.z = prevZ;
      return res;
    }
    if (this.isWalkable(prevX, z, floorId)) {
      res.x = prevX;
      res.z = z;
      return res;
    }
    if (this.isWalkable(prevX, prevZ, floorId)) {
      res.x = prevX;
      res.z = prevZ;
      return res;
    }
    const nearest = this.getNearestWalkable(x, z, floorId, 8);
    if (nearest) {
      res.x = nearest.x;
      res.z = nearest.z;
    } else {
      res.x = prevX;
      res.z = prevZ;
    }
    return res;
  }

  _heapPush(heapSize, nodeIdx, fVal) {
    const heapNodes = this._heapNodes;
    const heapF = this._heapF;
    let i = heapSize;
    heapNodes[i] = nodeIdx;
    heapF[i] = fVal;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heapF[parent] <= heapF[i]) break;
      const tmpN = heapNodes[parent];
      const tmpF = heapF[parent];
      heapNodes[parent] = heapNodes[i];
      heapF[parent] = heapF[i];
      heapNodes[i] = tmpN;
      heapF[i] = tmpF;
      i = parent;
    }
    return heapSize + 1;
  }

  _heapPop(heapSize) {
    const heapNodes = this._heapNodes;
    const heapF = this._heapF;
    const top = heapNodes[0];
    const newSize = heapSize - 1;
    if (newSize > 0) {
      heapNodes[0] = heapNodes[newSize];
      heapF[0] = heapF[newSize];
      let i = 0;
      while (true) {
        const left = (i << 1) + 1;
        if (left >= newSize) break;
        const right = left + 1;
        let smallest = left;
        if (right < newSize && heapF[right] < heapF[left]) {
          smallest = right;
        }
        if (heapF[i] <= heapF[smallest]) break;
        const tmpN = heapNodes[i];
        const tmpF = heapF[i];
        heapNodes[i] = heapNodes[smallest];
        heapF[i] = heapF[smallest];
        heapNodes[smallest] = tmpN;
        heapF[smallest] = tmpF;
        i = smallest;
      }
    }
    return top;
  }

  findPath(startPos, goalPos, opts = {}) {
    const s = readPos(startPos, this._tmpStart);
    const g = readPos(goalPos, this._tmpGoal);

    const startFloorId = opts.startFloor !== undefined && opts.startFloor !== null
      ? (Number(opts.startFloor) | 0)
      : this.getClosestFloorId(s.y);
    const goalFloorId = opts.goalFloor !== undefined && opts.goalFloor !== null
      ? (Number(opts.goalFloor) | 0)
      : this.getClosestFloorId(g.y);

    const startFloor = this.getFloor(startFloorId);
    const goalFloor = this.getFloor(goalFloorId);
    if (!startFloor || !goalFloor) return [];

    const allowSealed = opts?.allowSealed === true;
    const allowBuilderOnly = opts?.allowBuilderOnly === true;

    // Snap endpoints if needed
    let sx = s.x;
    let sz = s.z;
    if (!this.isWalkable(sx, sz, startFloor.floorId)) {
      const snapped = this.getNearestWalkable(sx, sz, startFloor.floorId);
      if (!snapped) return [];
      sx = snapped.x;
      sz = snapped.z;
    }

    let gxGoalPos = g.x;
    let gzGoalPos = g.z;
    if (!this.isWalkable(gxGoalPos, gzGoalPos, goalFloor.floorId)) {
      const snapped = this.getNearestWalkable(gxGoalPos, gzGoalPos, goalFloor.floorId);
      if (!snapped) return [];
      gxGoalPos = snapped.x;
      gzGoalPos = snapped.z;
    }

    const startCell = this.worldToGrid(sx, sz);
    const goalCell = this.worldToGrid(gxGoalPos, gzGoalPos);

    if (
      startFloor.floorId === goalFloor.floorId &&
      this.hasLineOfSight({ x: sx, z: sz }, { x: gxGoalPos, z: gzGoalPos }, startFloor.floorId)
    ) {
      const hStart = this.sampleHeightAndSlope(sx, sz, startFloor.floorId);
      const yStart = hStart.y;
      const slopeStart = hStart.slope;
      const hGoal = this.sampleHeightAndSlope(gxGoalPos, gzGoalPos, goalFloor.floorId);
      return [
        { x: sx, y: yStart, z: sz, floorId: startFloor.floorId, isStair: false, slope: slopeStart },
        {
          x: gxGoalPos,
          y: hGoal.y,
          z: gzGoalPos,
          floorId: goalFloor.floorId,
          isStair: false,
          slope: hGoal.slope,
        },
      ];
    }

    this._ensureAstarBuffers();
    this._searchEpoch = (this._searchEpoch + 1) >>> 0;
    if (this._searchEpoch === 0) {
      this._closedStamp.fill(0);
      this._openStamp.fill(0);
      this._searchEpoch = 1;
    }
    const epoch = this._searchEpoch;

    const startNode = startFloor.layerIndex * this.cellsPerFloor + startCell.gz * this.cols + startCell.gx;
    const goalNode = goalFloor.layerIndex * this.cellsPerFloor + goalCell.gz * this.cols + goalCell.gx;

    const gScore = this._gScore;
    const fScore = this._fScore;
    const parentIdx = this._parentIdx;
    const closedStamp = this._closedStamp;
    const openStamp = this._openStamp;

    gScore[startNode] = 0;
    const h0 = (Math.abs(goalCell.gx - startCell.gx) + Math.abs(goalCell.gz - startCell.gz)) * 1.0 +
      (startFloor.floorId !== goalFloor.floorId ? 6.0 : 0);
    fScore[startNode] = h0;
    parentIdx[startNode] = -1;
    openStamp[startNode] = epoch;

    let heapSize = 0;
    heapSize = this._heapPush(heapSize, startNode, h0);

    let found = false;
    while (heapSize > 0) {
      const current = this._heapPop(heapSize);
      heapSize--;

      if (current === goalNode) {
        found = true;
        break;
      }
      if (closedStamp[current] === epoch) continue;
      closedStamp[current] = epoch;

      const layerIdx = Math.floor(current / this.cellsPerFloor);
      const localIdx = current - layerIdx * this.cellsPerFloor;
      const gz = Math.floor(localIdx / this.cols);
      const gx = localIdx - gz * this.cols;
      const curFloor = this.floorList[layerIdx];
      const curG = gScore[current];

      // 8-connected neighbors on current floor
      for (let d = 0; d < 8; d++) {
        const nx = gx + DIRS_8_X[d];
        const nz = gz + DIRS_8_Z[d];
        if (!this.isCellWalkable(nx, nz, curFloor.floorId)) continue;
        // Prevent diagonal corner cutting
        if (d >= 4) {
          if (
            !this.isCellWalkable(gx + DIRS_8_X[d], gz, curFloor.floorId) ||
            !this.isCellWalkable(gx, gz + DIRS_8_Z[d], curFloor.floorId)
          ) {
            continue;
          }
        }

        const nNode = layerIdx * this.cellsPerFloor + nz * this.cols + nx;
        if (closedStamp[nNode] === epoch) continue;

        const tentativeG = curG + DIRS_8_COST[d];
        if (openStamp[nNode] !== epoch || tentativeG < gScore[nNode]) {
          parentIdx[nNode] = current;
          gScore[nNode] = tentativeG;
          const dxH = Math.abs(goalCell.gx - nx);
          const dzH = Math.abs(goalCell.gz - nz);
          const octile = (dxH + dzH) + (SQRT2 - 2) * Math.min(dxH, dzH);
          const floorPenalty = curFloor.floorId !== goalFloor.floorId ? 4.0 : 0;
          const f = tentativeG + octile + floorPenalty;
          fScore[nNode] = f;
          openStamp[nNode] = epoch;
          heapSize = this._heapPush(heapSize, nNode, f);
        }
      }

      // Stair portal transitions
      const portalLinks = curFloor.portalCells.get(localIdx);
      if (portalLinks) {
        for (let p = 0; p < portalLinks.length; p++) {
          const link = this.stairLinks[portalLinks[p]];
          if (!link) continue;
          if ((link.sealedLocked || link.requiresSealedUnlock) && !allowSealed) continue;
          if (link.builderOnly && !allowBuilderOnly) continue;
          const goingForward = link.floorA === curFloor.floorId && link.cellIdxA === localIdx;
          const targetFloorId = goingForward ? link.floorB : link.floorA;
          const targetLocalIdx = goingForward ? link.cellIdxB : link.cellIdxA;
          const targetFloor = this.getFloor(targetFloorId);
          if (!targetFloor) continue;

          const nNode = targetFloor.layerIndex * this.cellsPerFloor + targetLocalIdx;
          if (closedStamp[nNode] === epoch) continue;

          const targetGz = Math.floor(targetLocalIdx / this.cols);
          const targetGx = targetLocalIdx - targetGz * this.cols;
          const stepCost = Math.max(1.5, link.horizLen * this.invCellSize * 1.15);
          const tentativeG = curG + stepCost;

          if (openStamp[nNode] !== epoch || tentativeG < gScore[nNode]) {
            parentIdx[nNode] = current;
            gScore[nNode] = tentativeG;
            const dxH = Math.abs(goalCell.gx - targetGx);
            const dzH = Math.abs(goalCell.gz - targetGz);
            const octile = (dxH + dzH) + (SQRT2 - 2) * Math.min(dxH, dzH);
            const floorPenalty = targetFloor.floorId !== goalFloor.floorId ? 4.0 : 0;
            const f = tentativeG + octile + floorPenalty;
            fScore[nNode] = f;
            openStamp[nNode] = epoch;
            heapSize = this._heapPush(heapSize, nNode, f);
          }
        }
      }
    }

    if (!found) return [];

    // Reconstruct raw node chain
    const rawNodes = [];
    let trace = goalNode;
    while (trace !== -1) {
      rawNodes.push(trace);
      trace = parentIdx[trace];
    }
    rawNodes.reverse();

    // Convert to world waypoints with stair ramp expansions
    const rawWaypoints = [];
    for (let i = 0; i < rawNodes.length; i++) {
      const node = rawNodes[i];
      const layerIdx = Math.floor(node / this.cellsPerFloor);
      const localIdx = node - layerIdx * this.cellsPerFloor;
      const gz = Math.floor(localIdx / this.cols);
      const gx = localIdx - gz * this.cols;
      const floor = this.floorList[layerIdx];

      let wx = this.minX + (gx + 0.5) * this.cellSize;
      let wz = this.minZ + (gz + 0.5) * this.cellSize;
      if (i === 0) {
        wx = sx;
        wz = sz;
      } else if (i === rawNodes.length - 1) {
        wx = gxGoalPos;
        wz = gzGoalPos;
      }

      if (i > 0) {
        const prevWp = rawWaypoints[rawWaypoints.length - 1];
        if (prevWp.floorId !== floor.floorId) {
          // Find connecting stair link
          const link = this._findStairLinkBetween(prevWp.floorId, floor.floorId, prevWp, { x: wx, z: wz });
          if (link) {
            const forward = link.floorA === prevWp.floorId;
            const pStart = forward ? link.posA : link.posB;
            const pMid = link.midPos;
            const pEnd = forward ? link.posB : link.posA;
            const dirSlope = forward ? link.slope : -link.slope;
            rawWaypoints[rawWaypoints.length - 1] = {
              x: pStart.x,
              y: pStart.y,
              z: pStart.z,
              floorId: prevWp.floorId,
              isStair: true,
              slope: dirSlope,
            };
            rawWaypoints.push({
              x: pMid.x,
              y: pMid.y,
              z: pMid.z,
              floorId: floor.floorId,
              isStair: true,
              slope: dirSlope,
            });
            rawWaypoints.push({
              x: pEnd.x,
              y: pEnd.y,
              z: pEnd.z,
              floorId: floor.floorId,
              isStair: true,
              slope: dirSlope,
            });
            continue;
          }
        }
      }

      rawWaypoints.push({
        x: wx,
        y: floor.elevationY,
        z: wz,
        floorId: floor.floorId,
        isStair: false,
        slope: 0,
      });
    }

    if (opts.smooth === false || rawWaypoints.length <= 2) {
      return rawWaypoints;
    }

    return this._smoothPath(rawWaypoints);
  }

  _findStairLinkBetween(floorFrom, floorTo, nearA, nearB) {
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < this.stairLinks.length; i++) {
      const link = this.stairLinks[i];
      const matchesForward = link.floorA === floorFrom && link.floorB === floorTo;
      const matchesBackward = link.bidirectional && link.floorB === floorFrom && link.floorA === floorTo;
      if (!matchesForward && !matchesBackward) continue;
      const pA = matchesForward ? link.posA : link.posB;
      const pB = matchesForward ? link.posB : link.posA;
      const d = Math.hypot(pA.x - nearA.x, pA.z - nearA.z) + Math.hypot(pB.x - nearB.x, pB.z - nearB.z);
      if (d < bestDist) {
        bestDist = d;
        best = link;
      }
    }
    return best;
  }

  _smoothPath(waypoints) {
    if (waypoints.length <= 2) return waypoints;
    const smoothed = [waypoints[0]];
    let anchorIdx = 0;

    while (anchorIdx < waypoints.length - 1) {
      const anchor = waypoints[anchorIdx];
      if (anchor.isStair) {
        smoothed.push(waypoints[anchorIdx + 1]);
        anchorIdx++;
        continue;
      }

      let furthest = anchorIdx + 1;
      for (let probe = waypoints.length - 1; probe > anchorIdx + 1; probe--) {
        const candidate = waypoints[probe];
        if (candidate.floorId !== anchor.floorId || candidate.isStair) continue;
        // Ensure every intermediate point is on same floor & non-stair
        let sameFlatSpan = true;
        for (let k = anchorIdx + 1; k <= probe; k++) {
          if (waypoints[k].floorId !== anchor.floorId || waypoints[k].isStair) {
            sameFlatSpan = false;
            break;
          }
        }
        if (!sameFlatSpan) continue;
        if (this.hasLineOfSight(anchor, candidate, anchor.floorId)) {
          furthest = probe;
          break;
        }
      }

      smoothed.push(waypoints[furthest]);
      anchorIdx = furthest;
    }

    return smoothed;
  }

  requestPathAsync(agentId, startPos, goalPos, opts = {}) {
    const key = String(agentId || `anon_${this._pendingQueue.length}`);
    const s = readPos(startPos, { x: 0, y: 0, z: 0 });
    const g = readPos(goalPos, { x: 0, y: 0, z: 0 });

    const existing = this._pendingByAgent.get(key);
    if (existing) {
      existing.startPos = s;
      existing.goalPos = g;
      existing.opts = opts;
      return existing.promise;
    }

    let resolveFn;
    const promise = new Promise((resolve) => {
      resolveFn = resolve;
    });

    const entry = {
      agentId: key,
      startPos: s,
      goalPos: g,
      opts,
      resolve: resolveFn,
      promise,
    };

    this._pendingByAgent.set(key, entry);
    this._pendingQueue.push(entry);
    return promise;
  }

  stepQueue(maxRequests = MAX_ASTAR_PER_FRAME) {
    const limit = Math.max(1, Number(maxRequests) || MAX_ASTAR_PER_FRAME);
    let processed = 0;

    while (processed < limit && this._pendingQueue.length > 0) {
      const entry = this._pendingQueue.shift();
      this._pendingByAgent.delete(entry.agentId);
      const path = this.findPath(entry.startPos, entry.goalPos, entry.opts);
      if (typeof entry.opts?.onComplete === 'function') {
        entry.opts.onComplete(path);
      }
      entry.resolve(path);
      processed++;
    }

    return processed;
  }

  getQueueLength() {
    return this._pendingQueue.length;
  }

  clearQueue() {
    while (this._pendingQueue.length > 0) {
      const entry = this._pendingQueue.shift();
      entry.resolve([]);
    }
    this._pendingByAgent.clear();
  }
}
