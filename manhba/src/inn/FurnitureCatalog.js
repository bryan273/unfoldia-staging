/**
 * FurnitureCatalog
 * 4 PBR interior themes, 4 inn stages, structural surface material variants,
 * and catalog items with bodyBox, accessBox, topSurfaceY, surfaceSocket,
 * wallMount, cost, and capacity stats for Tam Sinh Quan renovation.
 */

import * as THREE from '../../vendor/three/three.module.min.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/inn/FurnitureCatalog',
  phase: 'VS-M3',
  responsibility: '4 PBR interior themes, 4 inn stages, surface materials, and furniture geometry/metadata catalog',
});

export const INTERIOR_THEMES = Object.freeze({
  imperial_classic: Object.freeze({
    id: 'imperial_classic',
    titleKey: 'reno_theme_imperial_classic',
    primaryHex: '#8C231E',
    accentHex: '#D4A442',
    woodHex: '#5A2A1E',
    fabricHex: '#9E2B25',
    stoneHex: '#4B4E54',
    emissiveHex: '#FFAF4A',
    woodRoughness: 0.36,
    fabricRoughness: 0.56,
    metalness: 0.12,
    accentMetalness: 0.85,
  }),
  scholar_elegant: Object.freeze({
    id: 'scholar_elegant',
    titleKey: 'reno_theme_scholar_elegant',
    primaryHex: '#A8845A',
    accentHex: '#60706E',
    woodHex: '#8C6A44',
    fabricHex: '#EFE8D8',
    stoneHex: '#5E6D6A',
    emissiveHex: '#F3DC9C',
    woodRoughness: 0.52,
    fabricRoughness: 0.72,
    metalness: 0.04,
    accentMetalness: 0.35,
  }),
  spirit_mystic: Object.freeze({
    id: 'spirit_mystic',
    titleKey: 'reno_theme_spirit_mystic',
    primaryHex: '#1E222B',
    accentHex: '#3CA69B',
    woodHex: '#222631',
    fabricHex: '#564E6E',
    stoneHex: '#2E3A42',
    emissiveHex: '#45D9C4',
    woodRoughness: 0.42,
    fabricRoughness: 0.48,
    metalness: 0.18,
    accentMetalness: 0.65,
  }),
  warm_garden: Object.freeze({
    id: 'warm_garden',
    titleKey: 'reno_theme_warm_garden',
    primaryHex: '#9A6A46',
    accentHex: '#EFE4D2',
    woodHex: '#946542',
    fabricHex: '#DEB0B4',
    stoneHex: '#7A756A',
    emissiveHex: '#FFE2A8',
    woodRoughness: 0.50,
    fabricRoughness: 0.62,
    metalness: 0.05,
    accentMetalness: 0.28,
  }),
});

export const INN_STAGES = Object.freeze({
  1: Object.freeze({
    stage: 1,
    titleKey: 'reno_stage_1',
    guestCapacity: 2,
    diningTableCount: 2,
    unlockedZones: Object.freeze([
      'inn_front_hall',
      'inn_guest_room',
      'inn_kitchen',
      'inn_player_room',
      'inn_courtyard',
      'inn_herb_garden',
    ]),
    unlockedRecipes: Object.freeze(['soup_oblivion', 'soup_spirit_ginger']),
    beautyBonus: 0,
  }),
  2: Object.freeze({
    stage: 2,
    titleKey: 'reno_stage_2',
    guestCapacity: 5,
    diningTableCount: 4,
    unlockedZones: Object.freeze([
      'inn_front_hall',
      'inn_guest_room',
      'inn_dining_hall',
      'inn_kitchen',
      'inn_storage',
      'inn_apothecary',
      'inn_player_room',
      'inn_courtyard',
      'inn_herb_garden',
      'inn_staff_room',
      'inn_laundry',
    ]),
    unlockedRecipes: Object.freeze(['soup_oblivion', 'soup_spirit_ginger', 'soup_wangchuan_lotus', 'soup_noctilucent_tea']),
    beautyBonus: 25,
  }),
  3: Object.freeze({
    stage: 3,
    titleKey: 'reno_stage_3',
    guestCapacity: 8,
    diningTableCount: 6,
    unlockedZones: Object.freeze([
      'inn_front_hall',
      'inn_guest_room',
      'inn_upper_room',
      'inn_dining_hall',
      'inn_kitchen',
      'inn_storage',
      'inn_apothecary',
      'inn_player_room',
      'inn_mengpo_room',
      'inn_courtyard',
      'inn_herb_garden',
      'inn_staff_room',
      'inn_laundry',
      'inn_archive',
      'inn_workshop',
    ]),
    unlockedRecipes: Object.freeze([
      'soup_oblivion',
      'soup_spirit_ginger',
      'soup_wangchuan_lotus',
      'soup_noctilucent_tea',
      'soup_memory_echo',
      'soup_dream_herb',
    ]),
    beautyBonus: 60,
  }),
  4: Object.freeze({
    stage: 4,
    titleKey: 'reno_stage_4',
    guestCapacity: 12,
    diningTableCount: 8,
    unlockedZones: Object.freeze([
      'inn_front_hall',
      'inn_guest_room',
      'inn_upper_room',
      'inn_dining_hall',
      'inn_kitchen',
      'inn_storage',
      'inn_apothecary',
      'inn_player_room',
      'inn_mengpo_room',
      'inn_courtyard',
      'inn_herb_garden',
      'inn_staff_room',
      'inn_laundry',
      'inn_archive',
      'inn_workshop',
      'inn_sealed_room',
    ]),
    unlockedRecipes: Object.freeze([
      'soup_oblivion',
      'soup_spirit_ginger',
      'soup_wangchuan_lotus',
      'soup_noctilucent_tea',
      'soup_memory_echo',
      'soup_dream_herb',
    ]),
    beautyBonus: 120,
  }),
});

export const SURFACE_VARIANTS = Object.freeze({
  floor: Object.freeze({
    floor_aged_cypress_01: Object.freeze({
      id: 'floor_aged_cypress_01',
      slot: 'floor',
      titleKey: 'reno_mat_aged_cypress',
      colorHex: '#6B462B',
      roughness: 0.62,
      metalness: 0.04,
      cost: { coin: 4, materials: { agedTimber: 2 } },
    }),
    floor_aged_cypress_02: Object.freeze({
      id: 'floor_aged_cypress_02',
      slot: 'floor',
      titleKey: 'reno_mat_polished_cypress',
      colorHex: '#8C623E',
      roughness: 0.42,
      metalness: 0.05,
      cost: { coin: 8, materials: { agedTimber: 3 } },
    }),
    floor_bluestone_slate_01: Object.freeze({
      id: 'floor_bluestone_slate_01',
      slot: 'floor',
      titleKey: 'reno_mat_bluestone_slate',
      colorHex: '#465256',
      roughness: 0.54,
      metalness: 0.08,
      cost: { coin: 10, materials: { bluestone: 3 } },
    }),
    floor_ebony_jade_01: Object.freeze({
      id: 'floor_ebony_jade_01',
      slot: 'floor',
      titleKey: 'reno_mat_ebony_jade',
      colorHex: '#232B32',
      roughness: 0.34,
      metalness: 0.14,
      cost: { coin: 14, materials: { bluestone: 2, celadonTile: 2 } },
    }),
  }),
  wall: Object.freeze({
    wall_xuan_paper_lattice_01: Object.freeze({
      id: 'wall_xuan_paper_lattice_01',
      slot: 'wall',
      titleKey: 'reno_mat_xuan_lattice',
      colorHex: '#DCD2BE',
      roughness: 0.78,
      metalness: 0.02,
      cost: { coin: 6, materials: { agedTimber: 2 } },
    }),
    wall_vermilion_lacquer_01: Object.freeze({
      id: 'wall_vermilion_lacquer_01',
      slot: 'wall',
      titleKey: 'reno_mat_vermilion_lacquer',
      colorHex: '#7A241E',
      roughness: 0.36,
      metalness: 0.10,
      cost: { coin: 12, materials: { agedTimber: 2, spiritSilk: 1 } },
    }),
    wall_jade_plaster_01: Object.freeze({
      id: 'wall_jade_plaster_01',
      slot: 'wall',
      titleKey: 'reno_mat_jade_plaster',
      colorHex: '#314D4A',
      roughness: 0.64,
      metalness: 0.06,
      cost: { coin: 10, materials: { bluestone: 2 } },
    }),
  }),
  ceiling: Object.freeze({
    ceil_exposed_rafter_dark: Object.freeze({
      id: 'ceil_exposed_rafter_dark',
      slot: 'ceiling',
      titleKey: 'reno_mat_dark_rafters',
      colorHex: '#342319',
      roughness: 0.66,
      metalness: 0.04,
      cost: { coin: 6, materials: { agedTimber: 2 } },
    }),
    ceil_gilded_coffer_01: Object.freeze({
      id: 'ceil_gilded_coffer_01',
      slot: 'ceiling',
      titleKey: 'reno_mat_gilded_coffer',
      colorHex: '#63291F',
      roughness: 0.40,
      metalness: 0.25,
      cost: { coin: 16, materials: { agedTimber: 3, celadonTile: 1 } },
    }),
  }),
  door: Object.freeze({
    door_carved_plum_double: Object.freeze({
      id: 'door_carved_plum_double',
      slot: 'door',
      titleKey: 'reno_mat_carved_plum_door',
      colorHex: '#5E3823',
      roughness: 0.46,
      metalness: 0.08,
      cost: { coin: 10, materials: { agedTimber: 2 } },
    }),
    door_celadon_screen_01: Object.freeze({
      id: 'door_celadon_screen_01',
      slot: 'door',
      titleKey: 'reno_mat_celadon_door',
      colorHex: '#38635B',
      roughness: 0.40,
      metalness: 0.14,
      cost: { coin: 14, materials: { agedTimber: 2, spiritSilk: 1 } },
    }),
  }),
  window: Object.freeze({
    win_moon_round_wangchuan: Object.freeze({
      id: 'win_moon_round_wangchuan',
      slot: 'window',
      titleKey: 'reno_mat_moon_window',
      colorHex: '#4E3422',
      roughness: 0.48,
      metalness: 0.08,
      cost: { coin: 12, materials: { agedTimber: 2 } },
    }),
    win_lattice_cloud_01: Object.freeze({
      id: 'win_lattice_cloud_01',
      slot: 'window',
      titleKey: 'reno_mat_cloud_lattice_win',
      colorHex: '#846542',
      roughness: 0.52,
      metalness: 0.05,
      cost: { coin: 8, materials: { agedTimber: 1 } },
    }),
  }),
});

export const MATERIAL_VARIANTS = Object.freeze({
  var_rosewood_red: Object.freeze({ id: 'var_rosewood_red', titleKey: 'reno_var_rosewood', woodHex: '#6E2A20', accentHex: '#D4A442', fabricHex: '#A63329' }),
  var_light_bamboo: Object.freeze({ id: 'var_light_bamboo', titleKey: 'reno_var_bamboo', woodHex: '#A8845A', accentHex: '#60706E', fabricHex: '#EFE8D8' }),
  var_ebony_jade: Object.freeze({ id: 'var_ebony_jade', titleKey: 'reno_var_ebony_jade', woodHex: '#20242D', accentHex: '#3CA69B', fabricHex: '#4E5B70' }),
  var_celadon_silk: Object.freeze({ id: 'var_celadon_silk', titleKey: 'reno_var_celadon_silk', woodHex: '#7A5438', accentHex: '#4DA69B', fabricHex: '#B6DFD2' }),
});

export const FURNITURE_CATALOG = Object.freeze({
  tu_go_lon: Object.freeze({
    id: 'tu_go_lon',
    category: 'furnishings',
    titleKey: 'furn_tu_go_lon',
    bodyBox: Object.freeze({ halfW: 0.75, halfD: 0.42, height: 2.05 }),
    accessBox: Object.freeze({ offsetX: 0, offsetZ: 0.72, halfW: 0.65, halfD: 0.30 }),
    topSurfaceY: 2.05,
    surfaceSocket: false,
    wallMount: false,
    flushWall: true,
    pairTags: Object.freeze(['storage']),
    pairsWith: Object.freeze([]),
    cost: Object.freeze({ coin: 18, materials: { agedTimber: 4 } }),
    capacityDelta: 0,
    beautyDelta: 10,
    variants: Object.freeze(['var_rosewood_red', 'var_light_bamboo', 'var_ebony_jade']),
  }),
  giuong_co_phong: Object.freeze({
    id: 'giuong_co_phong',
    category: 'furnishings',
    titleKey: 'furn_giuong_co_phong',
    bodyBox: Object.freeze({ halfW: 0.95, halfD: 0.62, height: 1.05 }),
    accessBox: Object.freeze({ offsetX: 0, offsetZ: 0.88, halfW: 0.75, halfD: 0.28 }),
    topSurfaceY: 0.46,
    surfaceSocket: false,
    wallMount: false,
    flushWall: true,
    pairTags: Object.freeze(['bed']),
    pairsWith: Object.freeze(['nightstand']),
    cost: Object.freeze({ coin: 20, materials: { agedTimber: 4, spiritSilk: 1 } }),
    capacityDelta: 1,
    beautyDelta: 12,
    variants: Object.freeze(['var_rosewood_red', 'var_light_bamboo', 'var_celadon_silk']),
  }),
  bed_canopy_four_poster: Object.freeze({
    id: 'bed_canopy_four_poster',
    category: 'furnishings',
    titleKey: 'furn_bed_canopy',
    bodyBox: Object.freeze({ halfW: 1.02, halfD: 0.85, height: 2.15 }),
    accessBox: Object.freeze({ offsetX: 0, offsetZ: 1.12, halfW: 0.82, halfD: 0.30 }),
    topSurfaceY: 0.50,
    surfaceSocket: false,
    wallMount: false,
    flushWall: true,
    pairTags: Object.freeze(['bed']),
    pairsWith: Object.freeze(['nightstand']),
    cost: Object.freeze({ coin: 65, materials: { agedTimber: 8, spiritSilk: 4 } }),
    capacityDelta: 1,
    beautyDelta: 24,
    variants: Object.freeze(['var_celadon_silk', 'var_rosewood_red', 'var_ebony_jade']),
  }),
  ban_bat_tien: Object.freeze({
    id: 'ban_bat_tien',
    category: 'furnishings',
    titleKey: 'furn_ban_bat_tien',
    bodyBox: Object.freeze({ halfW: 0.68, halfD: 0.68, height: 0.78 }),
    accessBox: Object.freeze({ offsetX: 0, offsetZ: 0, halfW: 0.95, halfD: 0.95 }),
    topSurfaceY: 0.78,
    surfaceSocket: false,
    wallMount: false,
    flushWall: false,
    pairTags: Object.freeze(['dining_table', 'writing_desk']),
    pairsWith: Object.freeze(['dining_chair']),
    cost: Object.freeze({ coin: 24, materials: { agedTimber: 5 } }),
    capacityDelta: 0,
    beautyDelta: 14,
    variants: Object.freeze(['var_rosewood_red', 'var_light_bamboo', 'var_ebony_jade']),
  }),
  ghe_thien_duong: Object.freeze({
    id: 'ghe_thien_duong',
    category: 'furnishings',
    titleKey: 'furn_ghe_thien_duong',
    bodyBox: Object.freeze({ halfW: 0.28, halfD: 0.28, height: 0.96 }),
    accessBox: Object.freeze({ offsetX: 0, offsetZ: 0.42, halfW: 0.26, halfD: 0.20 }),
    topSurfaceY: 0.46,
    surfaceSocket: false,
    wallMount: false,
    flushWall: false,
    pairTags: Object.freeze(['dining_chair']),
    pairsWith: Object.freeze(['dining_table', 'tea_table']),
    cost: Object.freeze({ coin: 6, materials: { agedTimber: 1 } }),
    capacityDelta: 0,
    beautyDelta: 4,
    variants: Object.freeze(['var_rosewood_red', 'var_light_bamboo', 'var_ebony_jade']),
  }),
  ban_tra_ngoc: Object.freeze({
    id: 'ban_tra_ngoc',
    category: 'furnishings',
    titleKey: 'furn_ban_tra_ngoc',
    bodyBox: Object.freeze({ halfW: 0.55, halfD: 0.36, height: 0.48 }),
    accessBox: Object.freeze({ offsetX: 0, offsetZ: 0.58, halfW: 0.48, halfD: 0.24 }),
    topSurfaceY: 0.48,
    surfaceSocket: false,
    wallMount: false,
    flushWall: false,
    pairTags: Object.freeze(['tea_table', 'writing_desk']),
    pairsWith: Object.freeze(['dining_chair']),
    cost: Object.freeze({ coin: 16, materials: { agedTimber: 2, bluestone: 1 } }),
    capacityDelta: 0,
    beautyDelta: 11,
    variants: Object.freeze(['var_ebony_jade', 'var_light_bamboo', 'var_celadon_silk']),
  }),
  bo_tra_ngoc: Object.freeze({
    id: 'bo_tra_ngoc',
    category: 'furnishings',
    titleKey: 'furn_bo_tra_ngoc',
    bodyBox: Object.freeze({ halfW: 0.22, halfD: 0.16, height: 0.20 }),
    accessBox: null,
    topSurfaceY: 0.20,
    surfaceSocket: true,
    wallMount: false,
    flushWall: false,
    pairTags: Object.freeze(['tableware']),
    pairsWith: Object.freeze(['dining_table', 'tea_table']),
    cost: Object.freeze({ coin: 8, materials: { celadonTile: 1 } }),
    capacityDelta: 0,
    beautyDelta: 6,
    variants: Object.freeze(['var_celadon_silk', 'var_ebony_jade']),
  }),
  binh_phong_tre: Object.freeze({
    id: 'binh_phong_tre',
    category: 'architecture',
    titleKey: 'furn_binh_phong_tre',
    bodyBox: Object.freeze({ halfW: 0.85, halfD: 0.16, height: 1.88 }),
    accessBox: null,
    topSurfaceY: 1.88,
    surfaceSocket: false,
    wallMount: false,
    flushWall: false,
    pairTags: Object.freeze(['partition']),
    pairsWith: Object.freeze([]),
    cost: Object.freeze({ coin: 18, materials: { agedTimber: 3, spiritSilk: 2 } }),
    capacityDelta: 0,
    beautyDelta: 16,
    variants: Object.freeze(['var_light_bamboo', 'var_rosewood_red', 'var_ebony_jade']),
  }),
  den_long_treo: Object.freeze({
    id: 'den_long_treo',
    category: 'lanterns',
    titleKey: 'furn_den_long_treo',
    bodyBox: Object.freeze({ halfW: 0.22, halfD: 0.22, height: 0.56 }),
    accessBox: null,
    topSurfaceY: 0.56,
    surfaceSocket: false,
    wallMount: true,
    flushWall: true,
    pairTags: Object.freeze(['lighting']),
    pairsWith: Object.freeze([]),
    cost: Object.freeze({ coin: 12, materials: { agedTimber: 1, spiritSilk: 1 } }),
    capacityDelta: 0,
    beautyDelta: 9,
    variants: Object.freeze(['var_rosewood_red', 'var_celadon_silk', 'var_light_bamboo']),
  }),
  cay_canh_linh_lan: Object.freeze({
    id: 'cay_canh_linh_lan',
    category: 'flora',
    titleKey: 'furn_cay_canh_linh_lan',
    bodyBox: Object.freeze({ halfW: 0.30, halfD: 0.30, height: 0.92 }),
    accessBox: null,
    topSurfaceY: 0.92,
    surfaceSocket: false,
    wallMount: false,
    flushWall: false,
    pairTags: Object.freeze(['flora']),
    pairsWith: Object.freeze([]),
    cost: Object.freeze({ coin: 14, materials: { celadonTile: 1 } }),
    capacityDelta: 0,
    beautyDelta: 12,
    variants: Object.freeze(['var_celadon_silk', 'var_light_bamboo']),
  }),
  ke_da_bao: Object.freeze({
    id: 'ke_da_bao',
    category: 'architecture',
    titleKey: 'furn_ke_da_bao',
    bodyBox: Object.freeze({ halfW: 0.78, halfD: 0.26, height: 1.95 }),
    accessBox: Object.freeze({ offsetX: 0, offsetZ: 0.52, halfW: 0.65, halfD: 0.25 }),
    topSurfaceY: 1.95,
    surfaceSocket: false,
    wallMount: false,
    flushWall: true,
    pairTags: Object.freeze(['curio_shelf']),
    pairsWith: Object.freeze([]),
    cost: Object.freeze({ coin: 26, materials: { agedTimber: 5 } }),
    capacityDelta: 0,
    beautyDelta: 18,
    variants: Object.freeze(['var_rosewood_red', 'var_ebony_jade', 'var_light_bamboo']),
  }),
});

export function getCatalogItem(catalogId) {
  return FURNITURE_CATALOG[catalogId] || null;
}

export function listCatalogByCategory(category = null) {
  const all = Object.values(FURNITURE_CATALOG);
  if (!category || category === 'all') return all;
  return all.filter((item) => item.category === category);
}

export function resolveThemeColors(themeId = 'scholar_elegant', variantId = null) {
  const theme = INTERIOR_THEMES[themeId] || INTERIOR_THEMES.scholar_elegant;
  const variant = variantId ? MATERIAL_VARIANTS[variantId] : null;
  return {
    woodHex: variant?.woodHex || theme.woodHex,
    accentHex: variant?.accentHex || theme.accentHex,
    fabricHex: variant?.fabricHex || theme.fabricHex,
    stoneHex: theme.stoneHex,
    emissiveHex: theme.emissiveHex,
    woodRoughness: theme.woodRoughness,
    fabricRoughness: theme.fabricRoughness,
    metalness: theme.metalness,
    accentMetalness: theme.accentMetalness,
  };
}

export function buildFurnitureMesh(catalogId, {
  variantId = null,
  themeId = 'scholar_elegant',
  scope = null,
  hologramColor = null,
} = {}) {
  const item = getCatalogItem(catalogId);
  const group = new THREE.Group();
  if (!item) return group;

  const colors = resolveThemeColors(themeId, variantId || item.variants?.[0]);
  const isHolo = Boolean(hologramColor);

  const makeMat = (hex, { roughness = 0.5, metalness = 0.08, emissive = null, emissiveIntensity = 0.25 } = {}) => {
    if (isHolo) {
      return new THREE.MeshStandardMaterial({
        color: new THREE.Color(hologramColor),
        emissive: new THREE.Color(hologramColor),
        emissiveIntensity: 0.85,
        roughness: 0.3,
        metalness: 0.1,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      });
    }
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(hex),
      roughness,
      metalness,
    });
    if (emissive) {
      mat.emissive = new THREE.Color(emissive);
      mat.emissiveIntensity = emissiveIntensity;
    }
    return mat;
  };

  const woodMat = makeMat(colors.woodHex, { roughness: colors.woodRoughness, metalness: colors.metalness });
  const accentMat = makeMat(colors.accentHex, { roughness: 0.28, metalness: colors.accentMetalness });
  const fabricMat = makeMat(colors.fabricHex, { roughness: colors.fabricRoughness, metalness: 0.02 });
  const floraMat = makeMat('#428B5B', { roughness: 0.65, metalness: 0.02 });
  const glowMat = makeMat(colors.emissiveHex, {
    roughness: 0.35,
    emissive: colors.emissiveHex,
    emissiveIntensity: 0.65,
  });

  const addBox = (w, h, d, x, y, z, mat) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = !isHolo;
    mesh.receiveShadow = !isHolo;
    group.add(mesh);
    return mesh;
  };

  const { halfW, halfD, height } = item.bodyBox;
  const fullW = halfW * 2;
  const fullD = halfD * 2;

  if (catalogId === 'tu_go_lon' || catalogId === 'ke_da_bao') {
    addBox(fullW, height - 0.14, fullD, 0, (height - 0.14) * 0.5 + 0.14, 0, woodMat);
    addBox(fullW + 0.08, 0.08, fullD + 0.06, 0, height - 0.04, 0, woodMat);
    addBox(0.10, 0.14, 0.10, -halfW + 0.08, 0.07, halfD - 0.08, woodMat);
    addBox(0.10, 0.14, 0.10, halfW - 0.08, 0.07, halfD - 0.08, woodMat);
    addBox(0.10, 0.14, 0.10, -halfW + 0.08, 0.07, -halfD + 0.08, woodMat);
    addBox(0.10, 0.14, 0.10, halfW - 0.08, 0.07, -halfD + 0.08, woodMat);
    // Brass circular escutcheon
    addBox(0.18, 0.18, 0.03, 0, height * 0.52, halfD + 0.01, accentMat);
  } else if (catalogId === 'bed_canopy_four_poster' || catalogId === 'giuong_co_phong') {
    const baseH = 0.36;
    addBox(fullW, baseH, fullD, 0, baseH * 0.5 + 0.10, 0, woodMat);
    addBox(fullW - 0.12, 0.10, fullD - 0.12, 0, baseH + 0.14, 0, fabricMat);
    // Headboard
    addBox(fullW, 0.65, 0.08, 0, baseH + 0.40, -halfD + 0.04, woodMat);
    if (catalogId === 'bed_canopy_four_poster') {
      const postPositions = [
        [-halfW + 0.06, -halfD + 0.06],
        [halfW - 0.06, -halfD + 0.06],
        [-halfW + 0.06, halfD - 0.06],
        [halfW - 0.06, halfD - 0.06],
      ];
      for (const [px, pz] of postPositions) {
        addBox(0.08, height, 0.08, px, height * 0.5, pz, woodMat);
      }
      addBox(fullW, 0.08, fullD, 0, height - 0.04, 0, woodMat);
      addBox(fullW - 0.10, 0.06, fullD - 0.10, 0, height - 0.12, 0, fabricMat);
      addBox(0.16, height * 0.65, fullD - 0.18, -halfW + 0.10, height * 0.58, 0, fabricMat);
      addBox(0.16, height * 0.65, fullD - 0.18, halfW - 0.10, height * 0.58, 0, fabricMat);
    }
  } else if (catalogId === 'ban_bat_tien' || catalogId === 'ban_tra_ngoc') {
    const legH = height - 0.08;
    addBox(fullW, 0.08, fullD, 0, height - 0.04, 0, woodMat);
    addBox(fullW - 0.14, 0.08, fullD - 0.14, 0, height - 0.12, 0, accentMat);
    const lx = halfW - 0.10;
    const lz = halfD - 0.10;
    addBox(0.08, legH, 0.08, -lx, legH * 0.5, -lz, woodMat);
    addBox(0.08, legH, 0.08, lx, legH * 0.5, -lz, woodMat);
    addBox(0.08, legH, 0.08, -lx, legH * 0.5, lz, woodMat);
    addBox(0.08, legH, 0.08, lx, legH * 0.5, lz, woodMat);
  } else if (catalogId === 'ghe_thien_duong') {
    addBox(fullW, 0.06, fullD, 0, 0.43, 0, woodMat);
    addBox(fullW - 0.06, 0.03, fullD - 0.06, 0, 0.47, 0, fabricMat);
    addBox(fullW, 0.48, 0.06, 0, 0.72, -halfD + 0.03, woodMat);
    const lx = halfW - 0.05;
    const lz = halfD - 0.05;
    addBox(0.05, 0.42, 0.05, -lx, 0.21, -lz, woodMat);
    addBox(0.05, 0.42, 0.05, lx, 0.21, -lz, woodMat);
    addBox(0.05, 0.42, 0.05, -lx, 0.21, lz, woodMat);
    addBox(0.05, 0.42, 0.05, lx, 0.21, lz, woodMat);
  } else if (catalogId === 'bo_tra_ngoc') {
    addBox(fullW, 0.03, fullD, 0, 0.015, 0, woodMat);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.13, 12), accentMat);
    pot.position.set(-0.04, 0.095, 0);
    group.add(pot);
    const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.02, 0.05, 10), fabricMat);
    cup1.position.set(0.09, 0.055, 0.05);
    const cup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.02, 0.05, 10), fabricMat);
    cup2.position.set(0.09, 0.055, -0.05);
    group.add(cup1, cup2);
  } else if (catalogId === 'binh_phong_tre') {
    const panelW = fullW / 3;
    for (let i = -1; i <= 1; i++) {
      const px = i * (panelW - 0.02);
      const pz = i === 0 ? -0.04 : 0.04;
      addBox(panelW - 0.03, height, 0.05, px, height * 0.5, pz, woodMat);
      addBox(panelW - 0.11, height - 0.24, 0.06, px, height * 0.5 + 0.04, pz, fabricMat);
    }
  } else if (catalogId === 'den_long_treo') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.34, 10), glowMat);
    body.position.set(0, 0.28, 0);
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.06, 10), woodMat);
    capTop.position.set(0, 0.48, 0);
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.14, 8), accentMat);
    tassel.position.set(0, 0.07, 0);
    group.add(body, capTop, tassel);
  } else if (catalogId === 'cay_canh_linh_lan') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.14, 0.28, 12), accentMat);
    pot.position.set(0, 0.14, 0);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.36, 8), woodMat);
    trunk.position.set(0, 0.42, 0);
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), floraMat);
    canopy.position.set(0, 0.68, 0);
    group.add(pot, trunk, canopy);
  } else {
    addBox(fullW, height, fullD, 0, height * 0.5, 0, woodMat);
  }

  group.userData.catalogId = catalogId;
  group.userData.variantId = variantId || item.variants?.[0] || null;
  group.userData.themeId = themeId;
  group.userData.isHologram = isHolo;

  if (scope && typeof scope.trackObject3D === 'function') {
    scope.trackObject3D(group);
  }
  return group;
}
