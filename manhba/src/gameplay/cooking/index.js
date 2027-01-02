/**
 * Tactile Cooking Module
 * Barrel exports for CookingController, SoupShader, and station/ingredient registries.
 */

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/cooking/index',
  phase: 'VS-M3',
  responsibility: 'Multi-station broth preparation and 2-axis Medicinal/Flavor chart simulation',
});

export {
  CookingController,
  COOKING_STATIONS,
  COOKING_INGREDIENTS,
} from './CookingController.js';

export {
  SoupShader,
  createSoupMaterial,
  SOUP_VERTEX_SHADER,
  SOUP_FRAGMENT_SHADER,
} from './SoupShader.js';
