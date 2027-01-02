/**
 * PlacementValidator
 * 2-layer furniture placement validator running in < 1.2 ms per call:
 * - Layer 1: 2D SAT OBB vs room bounds, wallObstacles, and placed bodyBox OBBs
 *            (accessBox checked against non-paired items only; surfaceSocket & wallMount handled).
 * - Layer 2: 0.50 m BFS NavMesh walkability check from entryDoorCells to 100% of requiredAnchors
 *            plus doorSwingZones obstruction check using reusable Uint8Array/Int32Array buffers.
 */

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/inn/PlacementValidator',
  phase: 'VS-M3',
  responsibility: '2-layer OBB + 0.50m BFS placement validation within < 1.2 ms',
});

export const HOLOGRAM_COLORS = Object.freeze({
  VALID: '#38D49C',
  INVALID: '#D9383A',
});

function nowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function itemsArePaired(itemA, itemB) {
  if (!itemA || !itemB) return false;
  const tagsA = itemA.pairTags || [];
  const tagsB = itemB.pairTags || [];
  const withA = itemA.pairsWith || [];
  const withB = itemB.pairsWith || [];

  for (let i = 0; i < withA.length; i++) {
    if (tagsB.includes(withA[i])) return true;
  }
  for (let i = 0; i < withB.length; i++) {
    if (tagsA.includes(withB[i])) return true;
  }
  return false;
}

export class PlacementValidator {
  constructor({ cellSize = 0.5, agentRadius = 0.28 } = {}) {
    this.cellSize = Math.max(0.25, Number(cellSize) || 0.5);
    this.invCellSize = 1 / this.cellSize;
    this.agentRadius = Math.max(0.1, Number(agentRadius) || 0.28);

    // Pre-allocated reusable buffers (sized initially for 4096 cells = 32m x 32m @ 0.5m)
    this._capacity = 4096;
    this._blocked = new Uint8Array(this._capacity);
    this._visited = new Uint8Array(this._capacity);
    this._queue = new Int32Array(this._capacity);
    this._parent = new Int32Array(this._capacity);

    // Pre-warm Layer 1 (SAT + OBB obstacles) and Layer 2 (grid raster + BFS)
    // so the very first caller validate() does not pay cold-JIT/IC compilation cost.
    this._warmup();
  }

  _warmup() {
    const warmSpec = {
      bounds: { minX: -6, maxX: 6, minZ: -6, maxZ: 6 },
      wallObstacles: [{ minX: -6, maxX: -5.5, minZ: -6, maxZ: 6 }],
      doorSwingZones: [{ minX: -5.4, maxX: -4.8, minZ: -5.4, maxZ: -4.8 }],
      entryDoorCells: [{ x: -4.0, z: -4.0 }],
      requiredAnchors: [{ id: 'w', x: 3.5, z: 3.5 }],
    };
    const warmItem = {
      id: 'warm_c',
      bodyBox: { halfW: 0.6, halfD: 0.45, height: 1.0 },
    };
    const warmPlaced = [{
      uid: 'warm_p',
      catalogItem: { id: 'warm_p', bodyBox: { halfW: 0.4, halfD: 0.4, height: 0.8 } },
      pos: [1.5, 0, -1.5],
      rotY: 0.5,
    }];
    for (let i = 0; i < 30; i++) {
      this.validate({
        item: warmItem,
        pos: { x: -1.5, y: 0, z: 1.5 },
        rotY: i % 2 === 0 ? 0 : 0.6,
        roomSpec: warmSpec,
        placedItems: warmPlaced,
      });
    }
  }

  _ensureBuffers(needed) {
    if (needed <= this._capacity) return;
    let cap = this._capacity;
    while (cap < needed) cap *= 2;
    this._capacity = cap;
    this._blocked = new Uint8Array(cap);
    this._visited = new Uint8Array(cap);
    this._queue = new Int32Array(cap);
    this._parent = new Int32Array(cap);
  }

  /**
   * 2D Separating Axis Theorem test between two oriented bounding boxes (or AABBs).
   * Returns true if overlapping.
   */
  _satScalar(ax, az, ahw, ahd, acos, asin, bx, bz, bhw, bhd, bcos, bsin, eps = 1e-4) {
    const dx = bx - ax;
    const dz = bz - az;

    // Local axes of A in XZ plane: axX = acos, axZ = -asin, azX = asin, azZ = acos
    // Local axes of B in XZ plane: bxX = bcos, bxZ = -bsin, bzX = bsin, bzZ = bcos
    const d00 = acos * bcos + asin * bsin;
    const d01 = acos * bsin - asin * bcos;
    const d10 = asin * bcos - acos * bsin;
    const d11 = asin * bsin + acos * bcos;

    const abs00 = d00 < 0 ? -d00 : d00;
    const abs01 = d01 < 0 ? -d01 : d01;
    const abs10 = d10 < 0 ? -d10 : d10;
    const abs11 = d11 < 0 ? -d11 : d11;

    // Test 1: A's X axis
    const p1 = dx * acos - dz * asin;
    if ((p1 < 0 ? -p1 : p1) >= ahw + abs00 * bhw + abs01 * bhd - eps) return false;

    // Test 2: A's Z axis
    const p2 = dx * asin + dz * acos;
    if ((p2 < 0 ? -p2 : p2) >= ahd + abs10 * bhw + abs11 * bhd - eps) return false;

    // Test 3: B's X axis
    const p3 = dx * bcos - dz * bsin;
    if ((p3 < 0 ? -p3 : p3) >= abs00 * ahw + abs10 * ahd + bhw - eps) return false;

    // Test 4: B's Z axis
    const p4 = dx * bsin + dz * bcos;
    if ((p4 < 0 ? -p4 : p4) >= abs01 * ahw + abs11 * ahd + bhd - eps) return false;

    return true;
  }

  _satWithBox(ax, az, ahw, ahd, acos, asin, rawB, eps = 1e-4) {
    if (!rawB) return false;
    if (rawB.minX !== undefined && rawB.maxX !== undefined && rawB.minZ !== undefined && rawB.maxZ !== undefined) {
      const bx = (rawB.minX + rawB.maxX) * 0.5;
      const bz = (rawB.minZ + rawB.maxZ) * 0.5;
      const bhw = Math.max(0.01, (rawB.maxX - rawB.minX) * 0.5);
      const bhd = Math.max(0.01, (rawB.maxZ - rawB.minZ) * 0.5);
      return this._satScalar(ax, az, ahw, ahd, acos, asin, bx, bz, bhw, bhd, 1, 0, eps);
    }
    const bx = Number(rawB.cx ?? rawB.x ?? 0);
    const bz = Number(rawB.cz ?? rawB.z ?? 0);
    const bhw = Math.max(0.01, Number(rawB.halfW ?? 0.25));
    const bhd = Math.max(0.01, Number(rawB.halfD ?? 0.25));
    const brot = Number(rawB.rotY ?? 0);
    const bcos = brot === 0 ? 1 : Math.cos(brot);
    const bsin = brot === 0 ? 0 : Math.sin(brot);
    return this._satScalar(ax, az, ahw, ahd, acos, asin, bx, bz, bhw, bhd, bcos, bsin, eps);
  }

  checkSatObb2D(rawA, rawB, eps = 1e-4) {
    if (!rawA || !rawB) return false;
    let ax, az, ahw, ahd, acos, asin;
    if (rawA.minX !== undefined && rawA.maxX !== undefined && rawA.minZ !== undefined && rawA.maxZ !== undefined) {
      ax = (rawA.minX + rawA.maxX) * 0.5;
      az = (rawA.minZ + rawA.maxZ) * 0.5;
      ahw = Math.max(0.01, (rawA.maxX - rawA.minX) * 0.5);
      ahd = Math.max(0.01, (rawA.maxZ - rawA.minZ) * 0.5);
      acos = 1;
      asin = 0;
    } else {
      ax = Number(rawA.cx ?? rawA.x ?? 0);
      az = Number(rawA.cz ?? rawA.z ?? 0);
      ahw = Math.max(0.01, Number(rawA.halfW ?? 0.25));
      ahd = Math.max(0.01, Number(rawA.halfD ?? 0.25));
      const arot = Number(rawA.rotY ?? 0);
      acos = arot === 0 ? 1 : Math.cos(arot);
      asin = arot === 0 ? 0 : Math.sin(arot);
    }
    return this._satWithBox(ax, az, ahw, ahd, acos, asin, rawB, eps);
  }

  _isObbInsideBoundsScalar(cx, cz, halfW, halfD, cos, sin, bounds, inset = 0) {
    const absCos = cos < 0 ? -cos : cos;
    const absSin = sin < 0 ? -sin : sin;
    const projX = absCos * halfW + absSin * halfD;
    const projZ = absSin * halfW + absCos * halfD;

    return (
      cx - projX >= bounds.minX + inset - 1e-4 &&
      cx + projX <= bounds.maxX - inset + 1e-4 &&
      cz - projZ >= bounds.minZ + inset - 1e-4 &&
      cz + projZ <= bounds.maxZ - inset + 1e-4
    );
  }

  _markObbOnGridScalar(cx, cz, halfW, halfD, cos, sin, inflateRadius, minX, minZ, cols, rows, grid) {
    const hw = halfW + inflateRadius;
    const hd = halfD + inflateRadius;
    const absCos = cos < 0 ? -cos : cos;
    const absSin = sin < 0 ? -sin : sin;
    const aabbHalfX = absCos * hw + absSin * hd;
    const aabbHalfZ = absSin * hw + absCos * hd;

    const gx0 = Math.max(0, Math.floor((cx - aabbHalfX - minX) * this.invCellSize));
    const gx1 = Math.min(cols - 1, Math.floor((cx + aabbHalfX - minX) * this.invCellSize));
    const gz0 = Math.max(0, Math.floor((cz - aabbHalfZ - minZ) * this.invCellSize));
    const gz1 = Math.min(rows - 1, Math.floor((cz + aabbHalfZ - minZ) * this.invCellSize));

    for (let gz = gz0; gz <= gz1; gz++) {
      const wz = minZ + (gz + 0.5) * this.cellSize;
      const dz = wz - cz;
      const rowOffset = gz * cols;
      for (let gx = gx0; gx <= gx1; gx++) {
        const wx = minX + (gx + 0.5) * this.cellSize;
        const dx = wx - cx;
        // Transform cell center into OBB local space
        const localX = dx * cos - dz * sin;
        const localZ = dx * sin + dz * cos;
        const alx = localX < 0 ? -localX : localX;
        const alz = localZ < 0 ? -localZ : localZ;
        if (alx <= hw + 1e-4 && alz <= hd + 1e-4) {
          grid[rowOffset + gx] = 1;
        }
      }
    }
  }

  _isNearWallScalar(cx, cz, halfW, halfD, cos, sin, bounds, threshold = 0.25) {
    const absCos = cos < 0 ? -cos : cos;
    const absSin = sin < 0 ? -sin : sin;
    const projX = absCos * halfW + absSin * halfD;
    const projZ = absSin * halfW + absCos * halfD;
    return (
      Math.abs((cx - projX) - bounds.minX) <= threshold ||
      Math.abs(bounds.maxX - (cx + projX)) <= threshold ||
      Math.abs((cz - projZ) - bounds.minZ) <= threshold ||
      Math.abs(bounds.maxZ - (cz + projZ)) <= threshold
    );
  }

  validate({ item, pos, rotY = 0, roomSpec, placedItems = [] } = {}) {
    const t0 = nowMs();
    if (!item || !pos || !roomSpec || !roomSpec.bounds) {
      return {
        valid: false,
        reasonCode: 'OUT_OF_BOUNDS',
        messageKey: 'reno_err_obstacle',
        hologramColor: HOLOGRAM_COLORS.INVALID,
        durationMs: Number((nowMs() - t0).toFixed(4)),
      };
    }

    const px = Array.isArray(pos) ? Number(pos[0] || 0) : Number(pos.x || 0);
    const pz = Array.isArray(pos) ? Number(pos[2] || 0) : Number(pos.z || 0);
    const bounds = roomSpec.bounds;
    const bodyBox = item.bodyBox || { halfW: 0.35, halfD: 0.35, height: 1.0 };
    const candHalfW = bodyBox.halfW;
    const candHalfD = bodyBox.halfD;
    const candCos = rotY === 0 ? 1 : Math.cos(rotY);
    const candSin = rotY === 0 ? 0 : Math.sin(rotY);

    // =========================================================================
    // Layer 1: Room Bounds + Wall Obstacles + Placed Items SAT OBB
    // =========================================================================
    const wallInset = item.flushWall || item.wallMount ? 0.0 : (roomSpec.wallInset ?? 0.02);
    if (!this._isObbInsideBoundsScalar(px, pz, candHalfW, candHalfD, candCos, candSin, bounds, wallInset)) {
      return {
        valid: false,
        reasonCode: 'OUT_OF_BOUNDS',
        messageKey: 'reno_err_obstacle',
        hologramColor: HOLOGRAM_COLORS.INVALID,
        durationMs: Number((nowMs() - t0).toFixed(4)),
      };
    }

    if (item.wallMount && !this._isNearWallScalar(px, pz, candHalfW, candHalfD, candCos, candSin, bounds, 0.45)) {
      return {
        valid: false,
        reasonCode: 'COLLIDES_OBSTACLE',
        messageKey: 'reno_err_obstacle',
        hologramColor: HOLOGRAM_COLORS.INVALID,
        durationMs: Number((nowMs() - t0).toFixed(4)),
      };
    }

    const wallObstacles = roomSpec.wallObstacles || [];
    for (let i = 0; i < wallObstacles.length; i++) {
      if (this._satWithBox(px, pz, candHalfW, candHalfD, candCos, candSin, wallObstacles[i])) {
        return {
          valid: false,
          reasonCode: 'COLLIDES_OBSTACLE',
          messageKey: 'reno_err_obstacle',
          hologramColor: HOLOGRAM_COLORS.INVALID,
          durationMs: Number((nowMs() - t0).toFixed(4)),
        };
      }
    }

    let surfaceParent = null;
    for (let i = 0; i < placedItems.length; i++) {
      const other = placedItems[i];
      if (!other) continue;
      const otherCat = other.catalogItem || other;
      const otherBox = other.bodyBox || otherCat.bodyBox;
      if (!otherBox) continue;

      const otherPos = other.pos || other.position || [0, 0, 0];
      const ox = Array.isArray(otherPos) ? Number(otherPos[0] || 0) : Number(otherPos.x || 0);
      const oz = Array.isArray(otherPos) ? Number(otherPos[2] || 0) : Number(otherPos.z || 0);
      const orot = other.rotY || 0;
      const ocos = orot === 0 ? 1 : Math.cos(orot);
      const osin = orot === 0 ? 0 : Math.sin(orot);

      // Surface socket item rests atop a parent surface (e.g. tea set on table)
      if (item.surfaceSocket) {
        if (!otherCat.surfaceSocket && !otherCat.wallMount && otherCat.topSurfaceY > 0.25 && otherCat.topSurfaceY < 1.35) {
          if (this._satScalar(px, pz, candHalfW, candHalfD, candCos, candSin, ox, oz, otherBox.halfW, otherBox.halfD, ocos, osin)) {
            surfaceParent = other;
          }
        } else if (otherCat.surfaceSocket && this._satScalar(px, pz, candHalfW, candHalfD, candCos, candSin, ox, oz, otherBox.halfW, otherBox.halfD, ocos, osin)) {
          return {
            valid: false,
            reasonCode: 'COLLIDES_OBSTACLE',
            messageKey: 'reno_err_obstacle',
            hologramColor: HOLOGRAM_COLORS.INVALID,
            durationMs: Number((nowMs() - t0).toFixed(4)),
          };
        }
        continue;
      }

      if (otherCat.surfaceSocket) {
        continue;
      }

      // Wall-mounted items only collide with other wall-mounted items
      if (item.wallMount && !otherCat.wallMount) {
        continue;
      }
      if (!item.wallMount && otherCat.wallMount) {
        continue;
      }

      if (this._satScalar(px, pz, candHalfW, candHalfD, candCos, candSin, ox, oz, otherBox.halfW, otherBox.halfD, ocos, osin)) {
        return {
          valid: false,
          reasonCode: 'COLLIDES_OBSTACLE',
          messageKey: 'reno_err_obstacle',
          hologramColor: HOLOGRAM_COLORS.INVALID,
          durationMs: Number((nowMs() - t0).toFixed(4)),
        };
      }
    }

    if (item.surfaceSocket && !surfaceParent) {
      return {
        valid: false,
        reasonCode: 'COLLIDES_OBSTACLE',
        messageKey: 'reno_err_obstacle',
        hologramColor: HOLOGRAM_COLORS.INVALID,
        durationMs: Number((nowMs() - t0).toFixed(4)),
      };
    }

    // AccessBox clearance against non-paired items only
    if (item.accessBox && !item.surfaceSocket && !item.wallMount) {
      const aox = item.accessBox.offsetX || 0;
      const aoz = item.accessBox.offsetZ || 0;
      const acx = px + aox * candCos + aoz * candSin;
      const acz = pz - aox * candSin + aoz * candCos;
      const ahw = item.accessBox.halfW;
      const ahd = item.accessBox.halfD;

      for (let i = 0; i < wallObstacles.length; i++) {
        if (this._satWithBox(acx, acz, ahw, ahd, candCos, candSin, wallObstacles[i])) {
          return {
            valid: false,
            reasonCode: 'COLLIDES_OBSTACLE',
            messageKey: 'reno_err_obstacle',
            hologramColor: HOLOGRAM_COLORS.INVALID,
            durationMs: Number((nowMs() - t0).toFixed(4)),
          };
        }
      }
      for (let i = 0; i < placedItems.length; i++) {
        const other = placedItems[i];
        if (!other) continue;
        const otherCat = other.catalogItem || other;
        if (otherCat.surfaceSocket || otherCat.wallMount) continue;
        if (itemsArePaired(item, otherCat)) continue;

        const otherBox = other.bodyBox || otherCat.bodyBox;
        if (!otherBox) continue;
        const otherPos = other.pos || other.position || [0, 0, 0];
        const ox = Array.isArray(otherPos) ? Number(otherPos[0] || 0) : Number(otherPos.x || 0);
        const oz = Array.isArray(otherPos) ? Number(otherPos[2] || 0) : Number(otherPos.z || 0);
        const orot = other.rotY || 0;
        const ocos = orot === 0 ? 1 : Math.cos(orot);
        const osin = orot === 0 ? 0 : Math.sin(orot);

        if (this._satScalar(acx, acz, ahw, ahd, candCos, candSin, ox, oz, otherBox.halfW, otherBox.halfD, ocos, osin)) {
          return {
            valid: false,
            reasonCode: 'COLLIDES_OBSTACLE',
            messageKey: 'reno_err_obstacle',
            hologramColor: HOLOGRAM_COLORS.INVALID,
            durationMs: Number((nowMs() - t0).toFixed(4)),
          };
        }
      }
    }

    // =========================================================================
    // Layer 2: 0.50 m BFS NavMesh Walkability + DoorSwingZone Check
    // =========================================================================
    const doorSwingZones = roomSpec.doorSwingZones || [];
    const entryCellsRaw = roomSpec.entryDoorCells || [];
    const requiredAnchors = roomSpec.requiredAnchors || [];

    const firstEntryX = entryCellsRaw.length > 0
      ? (Number.isFinite(entryCellsRaw[0].x)
          ? entryCellsRaw[0].x
          : bounds.minX + (entryCellsRaw[0].gx + 0.5) * this.cellSize)
      : bounds.minX + 0.5;
    const firstEntryZ = entryCellsRaw.length > 0
      ? (Number.isFinite(entryCellsRaw[0].z)
          ? entryCellsRaw[0].z
          : bounds.minZ + (entryCellsRaw[0].gz + 0.5) * this.cellSize)
      : (bounds.minZ + bounds.maxZ) * 0.5;

    if (!item.surfaceSocket && !item.wallMount) {
      for (let i = 0; i < doorSwingZones.length; i++) {
        const dz = doorSwingZones[i];
        if (this._satWithBox(px, pz, candHalfW, candHalfD, candCos, candSin, dz)) {
          const swingCenterX = Number.isFinite(dz.cx) ? dz.cx : (dz.minX + dz.maxX) * 0.5;
          const swingCenterZ = Number.isFinite(dz.cz) ? dz.cz : (dz.minZ + dz.maxZ) * 0.5;
          return {
            valid: false,
            reasonCode: 'PATH_BLOCKED',
            messageKey: 'reno_err_path_blocked',
            hologramColor: HOLOGRAM_COLORS.INVALID,
            blockedAnchorId: requiredAnchors[0]?.id || 'doorway',
            blockedPathSegment: {
              from: { x: firstEntryX, z: firstEntryZ },
              to: { x: swingCenterX, z: swingCenterZ },
            },
            durationMs: Number((nowMs() - t0).toFixed(4)),
          };
        }
      }
    }

    if (requiredAnchors.length > 0 && entryCellsRaw.length > 0 && !item.surfaceSocket && !item.wallMount) {
      const minX = bounds.minX;
      const minZ = bounds.minZ;
      const cols = Math.max(1, Math.ceil((bounds.maxX - bounds.minX) * this.invCellSize));
      const rows = Math.max(1, Math.ceil((bounds.maxZ - bounds.minZ) * this.invCellSize));
      const totalCells = cols * rows;

      this._ensureBuffers(totalCells);
      const blocked = this._blocked;
      const visited = this._visited;
      const queue = this._queue;
      blocked.fill(0, 0, totalCells);
      visited.fill(0, 0, totalCells);

      for (let i = 0; i < wallObstacles.length; i++) {
        const wo = wallObstacles[i];
        if (!wo) continue;
        if (wo.minX !== undefined && wo.maxX !== undefined && wo.minZ !== undefined && wo.maxZ !== undefined) {
          this._markObbOnGridScalar(
            (wo.minX + wo.maxX) * 0.5,
            (wo.minZ + wo.maxZ) * 0.5,
            Math.max(0.01, (wo.maxX - wo.minX) * 0.5),
            Math.max(0.01, (wo.maxZ - wo.minZ) * 0.5),
            1, 0, 0.05, minX, minZ, cols, rows, blocked
          );
        } else {
          const wrot = wo.rotY || 0;
          this._markObbOnGridScalar(
            Number(wo.cx ?? wo.x ?? 0),
            Number(wo.cz ?? wo.z ?? 0),
            Math.max(0.01, Number(wo.halfW ?? 0.25)),
            Math.max(0.01, Number(wo.halfD ?? 0.25)),
            wrot === 0 ? 1 : Math.cos(wrot),
            wrot === 0 ? 0 : Math.sin(wrot),
            0.05, minX, minZ, cols, rows, blocked
          );
        }
      }

      for (let i = 0; i < placedItems.length; i++) {
        const other = placedItems[i];
        if (!other) continue;
        const otherCat = other.catalogItem || other;
        if (otherCat.surfaceSocket || otherCat.wallMount) continue;
        const otherBox = other.bodyBox || otherCat.bodyBox;
        if (!otherBox) continue;
        const otherPos = other.pos || other.position || [0, 0, 0];
        const ox = Array.isArray(otherPos) ? Number(otherPos[0] || 0) : Number(otherPos.x || 0);
        const oz = Array.isArray(otherPos) ? Number(otherPos[2] || 0) : Number(otherPos.z || 0);
        const orot = other.rotY || 0;
        this._markObbOnGridScalar(
          ox, oz, otherBox.halfW, otherBox.halfD,
          orot === 0 ? 1 : Math.cos(orot),
          orot === 0 ? 0 : Math.sin(orot),
          this.agentRadius,
          minX, minZ, cols, rows, blocked
        );
      }

      // Mark candidate item inflated by agentRadius
      this._markObbOnGridScalar(
        px, pz, candHalfW, candHalfD, candCos, candSin,
        this.agentRadius, minX, minZ, cols, rows, blocked
      );

      let qHead = 0;
      let qTail = 0;

      for (let i = 0; i < entryCellsRaw.length; i++) {
        const ec = entryCellsRaw[i];
        const gx = Number.isFinite(ec.gx)
          ? Math.max(0, Math.min(cols - 1, ec.gx | 0))
          : Math.max(0, Math.min(cols - 1, Math.floor((ec.x - minX) * this.invCellSize)));
        const gz = Number.isFinite(ec.gz)
          ? Math.max(0, Math.min(rows - 1, ec.gz | 0))
          : Math.max(0, Math.min(rows - 1, Math.floor((ec.z - minZ) * this.invCellSize)));
        const idx = gz * cols + gx;
        if (blocked[idx] === 0 && visited[idx] === 0) {
          visited[idx] = 1;
          queue[qTail++] = idx;
        }
      }

      // 4-connected BFS (prevents diagonal squeezing through 0.50 m corner gaps)
      while (qHead < qTail) {
        const cur = queue[qHead++];
        const cgx = cur % cols;
        const cgz = (cur - cgx) / cols;

        if (cgx + 1 < cols) {
          const n = cur + 1;
          if (blocked[n] === 0 && visited[n] === 0) {
            visited[n] = 1;
            queue[qTail++] = n;
          }
        }
        if (cgx - 1 >= 0) {
          const n = cur - 1;
          if (blocked[n] === 0 && visited[n] === 0) {
            visited[n] = 1;
            queue[qTail++] = n;
          }
        }
        if (cgz + 1 < rows) {
          const n = cur + cols;
          if (blocked[n] === 0 && visited[n] === 0) {
            visited[n] = 1;
            queue[qTail++] = n;
          }
        }
        if (cgz - 1 >= 0) {
          const n = cur - cols;
          if (blocked[n] === 0 && visited[n] === 0) {
            visited[n] = 1;
            queue[qTail++] = n;
          }
        }
      }

      // Verify 100% of requiredAnchors are reachable
      for (let i = 0; i < requiredAnchors.length; i++) {
        const anchor = requiredAnchors[i];
        const agx = Math.max(0, Math.min(cols - 1, Math.floor((anchor.x - minX) * this.invCellSize)));
        const agz = Math.max(0, Math.min(rows - 1, Math.floor((anchor.z - minZ) * this.invCellSize)));
        const aIdx = agz * cols + agx;
        if (visited[aIdx] !== 1) {
          return {
            valid: false,
            reasonCode: 'PATH_BLOCKED',
            messageKey: 'reno_err_path_blocked',
            hologramColor: HOLOGRAM_COLORS.INVALID,
            blockedAnchorId: anchor.id || `anchor_${i}`,
            blockedPathSegment: {
              from: { x: firstEntryX, z: firstEntryZ },
              to: { x: anchor.x, z: anchor.z },
            },
            durationMs: Number((nowMs() - t0).toFixed(4)),
          };
        }
      }
    }

    return {
      valid: true,
      reasonCode: 'OK',
      messageKey: 'reno_ok_placeable',
      hologramColor: HOLOGRAM_COLORS.VALID,
      parentSocketUid: surfaceParent?.uid || null,
      durationMs: Number((nowMs() - t0).toFixed(4)),
    };
  }
}
