/**
 * RegionStreamer
 * Serialized region switcher enforcing RegionResourceScope.dispose() on region exit.
 */

import { RegionResourceScope } from '../core/RegionResourceScope.js';
import { buildRegionA } from './regions/RegionA.js';
import { buildRegionB } from './regions/RegionB.js';
import { buildRegionNPC25 } from './regions/RegionNPC25.js';
import { buildInnRegion } from './regions/11_inn.js';
import { buildFengduRegion } from './regions/04_fengdu.js';
import { buildWangchuanRegion } from './regions/06_wangchuan.js';

export class RegionStreamer {
  constructor({ kernel, assetRegistry } = {}) {
    this.kernel = kernel;
    this.assetRegistry = assetRegistry;
    this._builders = new Map([
      ['RegionA', buildRegionA],
      ['RegionB', buildRegionB],
      ['RegionNPC25', buildRegionNPC25],
      ['reg_04_fengdu', buildFengduRegion],
      ['reg_06_wangchuan', buildWangchuanRegion],
      ['reg_11_inn', buildInnRegion],
      [
        'reg_11b_herbgarden',
        (ctx) =>
          buildInnRegion({
            ...ctx,
            initialZoneId: 'inn_herb_garden',
            spawnPose: ctx.spawnPose || { x: 0, y: 0.5, z: -30, yaw: 3.14 },
          }),
      ],
    ]);
    this._switchQueue = Promise.resolve();
  }

  registerBuilder(regionId, builderFn) {
    if (typeof builderFn === 'function') {
      this._builders.set(regionId, builderFn);
    }
  }

  hasBuilder(regionId) {
    return this._builders.has(regionId);
  }

  switchTo(regionId, spawnPose = null) {
    const task = this._switchQueue.then(() => this._performSwitch(regionId, spawnPose));
    // Keep queue alive even if a single switch rejects
    this._switchQueue = task.catch(() => {});
    return task;
  }

  async _performSwitch(regionId, spawnPose) {
    const builder = this._builders.get(regionId);
    if (!builder) {
      throw new Error(`RegionStreamer: unknown regionId "${regionId}"`);
    }

    const prevRegion = this.kernel?.activeRegion || null;
    if (prevRegion) {
      this.kernel?.cameraDirector?.setRiverFerryMode?.(false);
      prevRegion.scope?.dispose?.(prevRegion.scene);
      prevRegion.dispose?.();
      this.kernel.activeRegion = null;
    }

    const scope = new RegionResourceScope(regionId, this.assetRegistry);
    const region = await builder({
      kernel: this.kernel,
      scope,
      assetRegistry: this.assetRegistry,
      spawnPose,
    });

    region.regionId = region.regionId || regionId;
    region.scope = region.scope || scope;

    if (region.scene) {
      scope.trackObject3D(region.scene);
    }

    if (this.kernel) {
      this.kernel.activeRegion = region;
      this.kernel.interactionController?.setInteractables?.(region.interactables || []);
      this.kernel.eventBus?.emit?.('region:changed', {
        regionId: region.regionId,
        playerAnchor: region.playerAnchor || null,
        cameraColliders: region.cameraColliders || region.colliders || [],
        interactables: region.interactables || [],
      });
    }

    return region;
  }
}
