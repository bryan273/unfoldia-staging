/**
 * Tactile Gardening Module
 * Barrel exports for GardeningController, GARDEN_TOOLS, and SEED_CATALOG.
 */

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/gardening/index',
  phase: 'VS-M3',
  responsibility: 'Plot-by-plot hoeing, sowing, watering, weeding, and harvesting in reg_11b_herbgarden',
});

export {
  GardeningController,
  GARDEN_TOOLS,
  SEED_CATALOG,
  DRY_SOIL_COLOR,
  WET_SOIL_COLOR,
  DRY_SOIL_ROUGHNESS,
  WET_SOIL_ROUGHNESS,
} from './GardeningController.js';
