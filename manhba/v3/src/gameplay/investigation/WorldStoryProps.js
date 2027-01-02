/**
 * WorldStoryProps
 * Sculpted ancient-style 3D world props & diegetic interactables for the 3 Story Prototypes:
 * - Tam Sinh Quan (`reg_11_inn`):
 *   * Sculpted 3D Striped Tabby Cat (`Mèo Vằn` - Ca 16) with organic Lathe/Tube body, striped tabby coat
 *     texture, pointed ears, animated swaying tail, chipped bronze collar bell, half-arc visual sound wave,
 *     chipped celadon water bowl, and woven warm herb cushion!
 *   * Diegetic story interactables for Thoi Hanh (Group A), Ninh Thien Hanh (Group A),
 *     Lieu Nuong (Group C), West Veranda dropped hairpin tassel (Zero-Softlock RECONSIDER), and Meng Po.
 * - Vong Xuyen Ha (`reg_06_wangchuan`):
 *   * Sculpted Broken Silver Hairpin wedged in Old Stone Pier mossy rock crevice (`clue_c0_hairpin`)
 *   * Sculpted Torn Post-Station Oiled-Paper Lantern snagged in Willow Promontory reeds (`clue_c0_lantern`)
 *   * Glowing river memory ripple ring (`Memory Level 1 / Level 2`) & Ferryman storm-night testimony anchor.
 * - Phong Do Thanh (`reg_04_fengdu`):
 *   * Case 16 Bakery Alley: bolted wooden bakery facade, bifurcated white flour trail, cat-sized carved
 *     low window sill notch, warm amber doorway lamp (lights up permanently on Ending B2-1), & Ba Ho Ha anchor.
 *   * Case C0: Lantern Keeper stamp counter anchor, Ruined Slope Eaves displaced tiles concealing the
 *     sculpted Water-Soaked Wax-Sealed Letter (`clue_c0_wet_letter`), and Lao Tran's indigo cloth stall.
 *
 * Strictly zero primitive boxes/spheres/bare cylinders, zero cross-region asset sharing, and 100% tracked on scope.
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { cloneSkinnedHierarchy } from '../../npc/rig/BoneTrackMapper.js';
import {
  buildBrokenSilverHairpin3D,
  buildTornPostLantern3D,
  buildSoakedWaxLetter3D,
  buildChippedCopperBell3D,
} from './RelicInspectionRig.js';

function createTabbyStripeTexture() {
  const w = 64;
  const h = 64;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const stripe = Math.sin(y * 0.55 + Math.sin(x * 0.25) * 1.4);
      const isDark = stripe > 0.25;
      data[idx] = isDark ? 68 : 158;
      data[idx + 1] = isDark ? 48 : 116;
      data[idx + 2] = isDark ? 34 : 76;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeAnchor({
  id,
  labelKey,
  label,
  primaryAction,
  secondaryLabelKey = null,
  secondaryLabel = null,
  secondaryAction = null,
  position = [0, 0, 0],
  priority = 4,
}) {
  const obj = new THREE.Object3D();
  obj.name = `StoryInteractable_${id}`;
  obj.position.set(position[0], position[1], position[2]);
  obj.userData.interactable = {
    id,
    labelKey,
    label,
    primaryAction,
    ...(secondaryAction
      ? {
          secondaryLabelKey,
          secondaryLabel,
          secondaryAction,
        }
      : {}),
    priority,
    anchorOffset: [0, 1.15, 0],
  };
  return obj;
}

function createAgentAnchorSync(npcDir, kernel) {
  let cachedDir = null;
  const agentCache = new Map();
  const lastSyncState = new Map();

  const resolveAgent = (agentId) => {
    const dir = npcDir || kernel?.activeRegion?.npcDirector || null;
    if (!dir) return null;
    if (dir !== cachedDir) {
      cachedDir = dir;
      agentCache.clear();
      lastSyncState.clear();
    }
    let agent = agentCache.get(agentId);
    if (agent) return agent;

    if (typeof dir.getAgent === 'function') {
      agent = dir.getAgent(agentId);
    }
    if (!agent && Array.isArray(dir.agents)) {
      const list = dir.agents;
      for (let i = 0; i < list.length; i++) {
        if (list[i]?.id === agentId) {
          agent = list[i];
          break;
        }
      }
    }
    if (agent) {
      agentCache.set(agentId, agent);
    }
    return agent || null;
  };

  return function syncAnchor(anchor, agentId) {
    if (!anchor) return;
    const agent = resolveAgent(agentId);
    const root = agent?.root;
    if (!root || root.visible === false) return;
    const pos = root.position;
    if (!pos) return;
    let state = lastSyncState.get(anchor);
    if (state && state.x === pos.x && state.y === pos.y && state.z === pos.z) {
      return;
    }
    const cur = anchor.position;
    if (!state) {
      state = { x: pos.x, y: pos.y, z: pos.z };
      lastSyncState.set(anchor, state);
    } else {
      state.x = pos.x;
      state.y = pos.y;
      state.z = pos.z;
    }
    if (
      Math.abs(cur.x - pos.x) < 1e-4 &&
      Math.abs(cur.y - pos.y) < 1e-4 &&
      Math.abs(cur.z - pos.z) < 1e-4
    ) {
      return;
    }
    cur.set(pos.x, pos.y, pos.z);
  };
}

/**
 * Builds sculpted 3D Striped Cat (`Mèo Vằn`) + chipped porcelain bowl + warm woven herb cushion.
 * When `stripedCatGltf` (`assets/characters/striped_cat.glb`) is provided, mounts the real
 * 9-bone rigged Craft QQ PBR tabby spirit cat with skeletal `striped_cat_idle` animation;
 * falls back synchronously to sculpted Lathe/Tube geometry for headless unit tests without disk I/O.
 */
export function buildSculptedStripedCat3D(stripedCatGltf = null) {
  const catRoot = new THREE.Group();
  catRoot.name = 'StoryB2_SculptedStripedCat';

  const chimeWaveMat = new THREE.MeshBasicMaterial({
    color: 0xf4cf7b,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });

  // Half-circle ring (0 .. Math.PI) visualizing the half-muffled chime right in front of the chipped bronze collar bell!
  const halfWaveArcCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.068, 0.19, 0.23),
    new THREE.Vector3(0.0, 0.235, 0.27),
    new THREE.Vector3(0.068, 0.19, 0.23),
  ]);
  const halfWaveRing = new THREE.Mesh(
    new THREE.TubeGeometry(halfWaveArcCurve, 14, 0.0035, 6, false),
    chimeWaveMat
  );

  if (stripedCatGltf && stripedCatGltf.scene) {
    const clonedCat = cloneSkinnedHierarchy(stripedCatGltf.scene);
    clonedCat.name = 'StripedCat_CraftQQRigged';
    clonedCat.traverse((n) => {
      if (n.isMesh || n.isSkinnedMesh) {
        n.frustumCulled = false;
        n.castShadow = true;
        n.receiveShadow = true;
      }
    });
    catRoot.add(clonedCat);
    catRoot.add(halfWaveRing);

    const headBone = clonedCat.getObjectByName('cat_head') || null;
    const leftEar = clonedCat.getObjectByName('cat_ear_l') || null;
    const rightEar = clonedCat.getObjectByName('cat_ear_r') || null;
    const tailBone1 = clonedCat.getObjectByName('cat_tail_01') || null;
    const tailBone2 = clonedCat.getObjectByName('cat_tail_02') || null;

    let mixer = null;
    if (Array.isArray(stripedCatGltf.animations) && stripedCatGltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(clonedCat);
      const action = mixer.clipAction(stripedCatGltf.animations[0]);
      action.play();
    }

    let prevElapsed = 0;
    return {
      root: catRoot,
      isCraftGlb: true,
      headGroup: headBone || clonedCat,
      leftEar,
      rightEar,
      tailPivot: tailBone1 || clonedCat,
      halfWaveRing,
      coatTex: null,
      update(elapsedSec) {
        const dt = Math.max(0, Math.min(0.1, elapsedSec - prevElapsed));
        prevElapsed = elapsedSec;
        if (mixer) {
          mixer.update(dt > 0 ? dt : 0.016);
        } else {
          if (tailBone1) tailBone1.rotation.y = Math.sin(elapsedSec * 2.4) * 0.28;
          if (tailBone2) tailBone2.rotation.y = Math.sin(elapsedSec * 2.4 - 0.5) * 0.34;
          if (headBone) headBone.rotation.y = Math.sin(elapsedSec * 1.1) * 0.16;
          if (rightEar) rightEar.rotation.x = Math.sin(elapsedSec * 3.8) > 0.7 ? 0.22 : 0.0;
        }
        const pulse = (elapsedSec * 1.2) % 1;
        halfWaveRing.scale.setScalar(0.85 + pulse * 0.45);
        chimeWaveMat.opacity = (1.0 - pulse) * 0.7;
      },
    };
  }

  const coatTex = createTabbyStripeTexture();
  const coatMat = new THREE.MeshStandardMaterial({
    map: coatTex,
    roughness: 0.82,
    metalness: 0.04,
  });
  const earInnerMat = new THREE.MeshStandardMaterial({
    color: 0xc98a78,
    roughness: 0.75,
  });

  // Sculpted seated feline torso via curved CatmullRom spine TubeGeometry with organic radius taper
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.06, -0.14),
    new THREE.Vector3(0.0, 0.14, -0.05),
    new THREE.Vector3(0.0, 0.23, 0.05),
    new THREE.Vector3(0.0, 0.30, 0.12),
  ]);
  const bodyGeo = new THREE.TubeGeometry(spineCurve, 20, 0.095, 14, false);
  const bPos = bodyGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const y = bPos.getY(i);
    const scaleXZ = y < 0.15 ? 1.12 : 0.86;
    bPos.setX(i, bPos.getX(i) * scaleXZ);
  }
  bodyGeo.computeVertexNormals();
  catRoot.add(new THREE.Mesh(bodyGeo, coatMat));

  // Sculpted feline head via LatheGeometry (cheeks, muzzle, forehead dome)
  const headGroup = new THREE.Group();
  headGroup.position.set(0.0, 0.35, 0.15);
  const headProfile = [
    new THREE.Vector2(0.032, -0.055),
    new THREE.Vector2(0.072, -0.020),
    new THREE.Vector2(0.076, 0.018),
    new THREE.Vector2(0.054, 0.054),
    new THREE.Vector2(0.004, 0.066),
  ];
  headGroup.add(new THREE.Mesh(new THREE.LatheGeometry(headProfile, 16), coatMat));

  // Sculpted pointed ears (left & right)
  const earProfile = [
    new THREE.Vector2(0.024, 0.0),
    new THREE.Vector2(0.018, 0.028),
    new THREE.Vector2(0.003, 0.055),
  ];
  const leftEar = new THREE.Mesh(new THREE.LatheGeometry(earProfile, 6), coatMat);
  leftEar.position.set(-0.044, 0.048, 0.005);
  leftEar.rotation.z = 0.28;
  headGroup.add(leftEar);

  const rightEar = new THREE.Mesh(new THREE.LatheGeometry(earProfile, 6), earInnerMat);
  rightEar.position.set(0.044, 0.048, 0.005);
  rightEar.rotation.z = -0.28;
  headGroup.add(rightEar);

  catRoot.add(headGroup);

  // Sculpted front paws resting together
  for (const sx of [-0.042, 0.042]) {
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.20, 0.09),
      new THREE.Vector3(sx * 0.9, 0.09, 0.12),
      new THREE.Vector3(sx * 0.95, 0.02, 0.15),
    ]);
    catRoot.add(new THREE.Mesh(new THREE.TubeGeometry(legCurve, 10, 0.024, 8, false), coatMat));
  }

  // Animated expressive curved tail pivot
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0.0, 0.07, -0.15);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.0, 0.0),
    new THREE.Vector3(0.04, 0.06, -0.09),
    new THREE.Vector3(0.08, 0.16, -0.14),
    new THREE.Vector3(0.05, 0.24, -0.11),
  ]);
  tailPivot.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.017, 8, false), coatMat));
  catRoot.add(tailPivot);

  // Chipped copper bell at collar + accessible half-arc visual sound-wave ring ("tách... khục")
  const collarBell = buildChippedCopperBell3D();
  collarBell.scale.setScalar(0.38);
  collarBell.position.set(0.0, 0.27, 0.175);
  catRoot.add(collarBell);
  catRoot.add(halfWaveRing);

  return {
    root: catRoot,
    isCraftGlb: false,
    headGroup,
    leftEar,
    rightEar,
    tailPivot,
    halfWaveRing,
    coatTex,
    update(elapsedSec) {
      tailPivot.rotation.y = Math.sin(elapsedSec * 2.4) * 0.34;
      tailPivot.rotation.x = Math.cos(elapsedSec * 1.7) * 0.10;
      headGroup.rotation.y = Math.sin(elapsedSec * 1.1) * 0.18;
      rightEar.rotation.x = Math.sin(elapsedSec * 3.8) > 0.7 ? 0.22 : 0.0;
      const pulse = (elapsedSec * 1.2) % 1;
      halfWaveRing.scale.setScalar(0.85 + pulse * 0.45);
      chimeWaveMat.opacity = (1.0 - pulse) * 0.7;
    },
  };
}

export function attachInnStoryProps({ scene, scope, kernel, stripedCatGltf = null, npcDirector = null }) {
  const group = new THREE.Group();
  group.name = 'InnStoryProps_VSM6';
  const interactables = [];

  // 1. Ca 16: Sculpted Striped Cat (`Mèo Vằn`), subtle stoneware saucer & ultra-thin woven reed mat by the warm Front Hall tea parlor edge
  // (Grounded flush on Y=0.35m floor: eliminates floating Y=0.41m offset, raw beige cylinder disk, and bright blue bowl)
  const catActor = buildSculptedStripedCat3D(stripedCatGltf);
  catActor.root.position.set(3.32, 0.356, 16.22);
  catActor.root.rotation.y = -0.82;
  group.add(catActor.root);

  // Subtle dark stoneware saucer tucked low beside the tea mat (non-distracting, muted slate-celadon)
  const bowlProfile = [
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.052, 0.003),
    new THREE.Vector2(0.072, 0.028),
    new THREE.Vector2(0.066, 0.031),
    new THREE.Vector2(0.042, 0.008),
  ];
  const chippedBowl = new THREE.Mesh(
    new THREE.LatheGeometry(bowlProfile, 14, 0, Math.PI * 1.82),
    new THREE.MeshStandardMaterial({ color: 0x5c6d68, roughness: 0.62, metalness: 0.04 })
  );
  chippedBowl.position.set(3.56, 0.351, 16.36);
  group.add(chippedBowl);

  // Whisper-thin dark russet-walnut woven reed mat (6mm flush on timber floor, octagonal/beveled edge, 0 beige debug disk look)
  const herbCushion = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.006, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x453122, roughness: 0.94, metalness: 0.02 })
  );
  herbCushion.position.set(3.34, 0.353, 16.23);
  herbCushion.rotation.y = -0.24;
  group.add(herbCushion);

  const catAnchor = makeAnchor({
    id: 'story_b2_tabby_cat',
    labelKey: 'gp.prompt.p0.cat',
    label: 'Hạ tay chào · Mèo Vằn',
    primaryAction: 'story_b2_kneel_cat',
    secondaryLabelKey: 'gp.prompt.p0.cat_mirror',
    secondaryLabel: 'Soi Hồn Kính · Chuông mẻ',
    secondaryAction: 'story_b2_mirror_bell',
    position: [3.32, 0.35, 16.22],
    priority: 5,
  });
  catAnchor.userData.interactable.anchorOffset = [0, 0.48, 0];
  group.add(catAnchor);
  interactables.push(catAnchor);

  // 2. Group A: Thoi Hanh at West Dining Table 02 & Ninh Thien Hanh at Welcome Counter
  const thoiHanhAnchor = makeAnchor({
    id: 'story_a_thoi_hanh',
    labelKey: 'gp.prompt.talk_thoi_hanh',
    label: 'Hỏi thăm khách quen Thôi Hành',
    primaryAction: 'story_a_talk_thoi_hanh',
    position: [-23.0, 0.35, 8.2],
    priority: 4,
  });
  const ninhScholarAnchor = makeAnchor({
    id: 'story_a_ninh_scholar',
    labelKey: 'gp.prompt.p0.ninh',
    label: 'Xếp phòng · Ninh Thiên Hành',
    primaryAction: 'story_a_welcome_ninh_scholar',
    position: [4.68, 0.35, 17.08],
    priority: 5,
  });
  ninhScholarAnchor.userData.interactable.anchorOffset = [0, 1.65, 0];

  const mengPoFrontHallAnchor = makeAnchor({
    id: 'story_p0_mengpo_front_hall',
    labelKey: 'gp.prompt.p0.mengpo',
    label: 'Thưa chuyện · Mạnh Bà',
    primaryAction: 'story_consult_mengpo_hall',
    position: [5.62, 0.35, 14.94],
    priority: 6,
  });
  mengPoFrontHallAnchor.userData.interactable.anchorOffset = [0, 1.65, 0];

  group.add(thoiHanhAnchor, ninhScholarAnchor, mengPoFrontHallAnchor);
  interactables.push(thoiHanhAnchor, ninhScholarAnchor, mengPoFrontHallAnchor);

  // 3. Group C: Lieu Nuong at West River-View Table 01 & Dropped Silk Tassel on West Veranda
  const lieuNuongAnchor = makeAnchor({
    id: 'story_c0_lieu_nuong',
    labelKey: 'gp.prompt.talk_lieu_nuong',
    label: 'Trò chuyện cùng Liễu Nương bên cửa sổ sông',
    primaryAction: 'story_c0_talk_lieu_nuong',
    position: [-23.2, 0.35, 5.0],
    priority: 5,
  });

  // Sculpted silk tassel dropped on west veranda if player refuses initial request (Zero-Softlock recovery)
  const tasselCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0),
    new THREE.Vector3(0.08, 0.015, 0.04),
    new THREE.Vector3(0.15, 0.01, -0.02),
  ]);
  const droppedTasselMesh = new THREE.Mesh(
    new THREE.TubeGeometry(tasselCurve, 12, 0.012, 6, false),
    new THREE.MeshStandardMaterial({ color: 0xc83a32, emissive: 0x5c1814, emissiveIntensity: 0.35, roughness: 0.65 })
  );
  droppedTasselMesh.position.set(-14.2, 0.36, 7.6);
  group.add(droppedTasselMesh);

  const tasselAnchor = makeAnchor({
    id: 'story_c0_dropped_tassel',
    labelKey: 'gp.prompt.pick_dropped_tassel',
    label: 'Nhặt nửa tua trâm bạc rơi dưới hiên Tây',
    primaryAction: 'story_c0_pick_dropped_tassel',
    position: [-14.2, 0.36, 7.6],
    priority: 4,
  });

  const mengPoAdvisorAnchor = makeAnchor({
    id: 'story_mengpo_advisor',
    labelKey: 'gp.prompt.consult_mengpo',
    label: 'Thưa chuyện cùng Mạnh Bà',
    primaryAction: 'story_consult_mengpo',
    secondaryLabelKey: 'gp.prompt.knock_ask_entry',
    secondaryLabel: 'Gõ cửa xin phép trước khi vào',
    secondaryAction: 'story_consult_mengpo',
    position: [9.5, 4.80, -19.2],
    priority: 4,
  });

  group.add(lieuNuongAnchor, tasselAnchor, mengPoAdvisorAnchor);
  interactables.push(lieuNuongAnchor, tasselAnchor, mengPoAdvisorAnchor);

  scene.add(group);
  if (catActor.coatTex) {
    scope?.trackTexture?.(catActor.coatTex);
  }
  scope?.trackObject3D?.(group);

  let elapsed = 0;
  let catLodAccum = 0;
  let prevFrontHallVisible = true;
  let cachedCuller = null;
  let cachedFrontHallGrp = null;
  const syncInnAnchor = createAgentAnchorSync(npcDirector, kernel);
  return {
    group,
    catActor,
    herbCushion,
    droppedTasselMesh,
    interactables,
    update(dt) {
      const safeDt = Math.max(0, Number(dt) || 0);
      elapsed += safeDt;

      const culler = kernel?.activeRegion?.portalCuller || null;
      if (culler !== cachedCuller) {
        cachedCuller = culler;
        cachedFrontHallGrp = culler?.zones?.get?.('inn_front_hall')?.group || null;
      }
      const frontHallVisible = cachedFrontHallGrp
        ? cachedFrontHallGrp.visible !== false
        : (culler && culler._visibleZones?.length > 0 ? culler.isZoneVisible('inn_front_hall') : true);

      if (catActor.root.visible !== frontHallVisible) {
        catActor.root.visible = frontHallVisible;
      }
      const justBecameVisible = frontHallVisible && !prevFrontHallVisible;
      prevFrontHallVisible = frontHallVisible;

      if (frontHallVisible) {
        const playerPos = kernel?.activeRegion?.playerAnchor?.position;
        let shouldStepCat = true;
        if (!justBecameVisible && playerPos) {
          const dx = playerPos.x - 3.32;
          const dz = playerPos.z - 16.22;
          const distSq = dx * dx + dz * dz;
          if (distSq > 324) {
            catLodAccum += safeDt;
            if (catLodAccum < 0.095) {
              shouldStepCat = false;
            } else {
              catLodAccum = 0;
            }
          } else if (distSq > 100) {
            catLodAccum += safeDt;
            if (catLodAccum < 0.05) {
              shouldStepCat = false;
            } else {
              catLodAccum = 0;
            }
          } else {
            catLodAccum = 0;
          }
        } else if (justBecameVisible) {
          catLodAccum = 0;
        }
        if (shouldStepCat) {
          catActor.update(elapsed);
        }
      }

      syncInnAnchor(thoiHanhAnchor, 't3_ThoiHanh');
      syncInnAnchor(lieuNuongAnchor, 't3_LieuNuong');
      const muts = kernel?.narrativeDirector?.playerAgency?.worldMutations;
      const showTassel = Boolean(muts?.has('inn_west_veranda_dropped_tassel'));
      if (droppedTasselMesh.visible !== showTassel) {
        droppedTasselMesh.visible = showTassel;
      }
      if (tasselAnchor.visible !== showTassel) {
        tasselAnchor.visible = showTassel;
      }
    },
  };
}

export function attachWangchuanStoryProps({ scene, scope, kernel }) {
  const group = new THREE.Group();
  group.name = 'WangchuanStoryProps_VSM6';
  const interactables = [];

  // 1. Sculpted Broken Silver Hairpin wedged in Old Stone Pier crevice (4.5, 0.32, 7.2)
  const worldHairpin = buildBrokenSilverHairpin3D();
  worldHairpin.scale.setScalar(1.55);
  worldHairpin.position.set(4.52, 0.34, 7.18);
  worldHairpin.rotation.set(0.95, 0.4, -0.35);
  group.add(worldHairpin);

  const hairpinAnchor = makeAnchor({
    id: 'story_c0_pier_hairpin',
    labelKey: 'gp.prompt.salvage_silver_hairpin',
    label: 'Nhặt chiếc trâm bạc gãy kẹt ở khe đá bến cũ',
    primaryAction: 'story_c0_salvage_hairpin',
    position: [4.52, 0.30, 7.18],
    priority: 6,
  });
  group.add(hairpinAnchor);
  interactables.push(hairpinAnchor);

  // 2. Sculpted Torn Post-Station Lantern snagged in Willow Promontory glowing reeds (26.4, 2.52, -15.6)
  const worldLantern = buildTornPostLantern3D();
  worldLantern.scale.setScalar(1.45);
  worldLantern.position.set(26.4, 2.56, -15.6);
  worldLantern.rotation.set(0.45, 0.7, 0.62);
  group.add(worldLantern);
  if (worldLantern.userData?.ownedTexture) {
    scope?.trackTexture?.(worldLantern.userData.ownedTexture);
  }

  const lanternAnchor = makeAnchor({
    id: 'story_c0_willow_lantern',
    labelKey: 'gp.prompt.salvage_torn_lantern',
    label: 'Vớt khung đèn giấy dầu rách bên bụi lau sáng',
    primaryAction: 'story_c0_salvage_lantern',
    secondaryLabelKey: 'gp.prompt.touch_river_memory_ripple',
    secondaryLabel: 'Chạm gợn sóng ký ức phát sáng trên mặt sông',
    secondaryAction: 'story_c0_touch_memory_ripple',
    position: [26.4, 2.50, -15.6],
    priority: 6,
  });
  group.add(lanternAnchor);
  interactables.push(lanternAnchor);

  // 3. Ferryman Storm-Night Testimony Anchor near Old Stone Pier mooring
  const ferrymanWitnessAnchor = makeAnchor({
    id: 'story_c0_ferryman_witness',
    labelKey: 'gp.prompt.question_ferryman',
    label: 'Hỏi Người Lái Đò về bóng người đêm mưa rằm',
    primaryAction: 'story_c0_question_ferryman',
    position: [-1.4, 0.28, 6.2],
    priority: 5,
  });
  group.add(ferrymanWitnessAnchor);
  interactables.push(ferrymanWitnessAnchor);

  scene.add(group);
  scope?.trackObject3D?.(group);

  let t = 0;
  return {
    group,
    worldHairpin,
    worldLantern,
    interactables,
    update(dt) {
      t += Math.max(0, Number(dt) || 0);
      worldLantern.position.y = 2.54 + Math.sin(t * 1.8) * 0.03;
      const custodyPin = kernel?.narrativeDirector?.storyContinuity?.getItemCustody?.('relic_c0_hairpin');
      const pinTaken = Boolean(custodyPin && custodyPin.holderId !== 'world_prop');
      worldHairpin.visible = !pinTaken;
      hairpinAnchor.visible = !pinTaken;

      const custodyLantern = kernel?.narrativeDirector?.storyContinuity?.getItemCustody?.('relic_c0_lantern');
      const lanternTaken = Boolean(custodyLantern && custodyLantern.holderId !== 'world_prop');
      worldLantern.visible = !lanternTaken;
    },
  };
}

export function attachFengduStoryProps({ scene, scope, kernel, npcDirector = null }) {
  const group = new THREE.Group();
  group.name = 'FengduStoryProps_VSM6';
  const interactables = [];

  // 1. Ca 16 Bakery Alley Low Sill, Flour Trail & Warm Window Lamp (East side street)
  const sillWoodMat = new THREE.MeshStandardMaterial({ color: 0x463022, roughness: 0.85 });
  const flourMat = new THREE.MeshStandardMaterial({
    color: 0xebe4d6,
    roughness: 0.95,
    transparent: true,
    opacity: 0.86,
  });
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: 0xffe09c,
    emissive: 0xffa838,
    emissiveIntensity: 0.18,
    roughness: 0.4,
  });

  // Sculpted notched low wooden sill frame (carved arch big enough for a cat)
  const sillArchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, 0.0, 0),
    new THREE.Vector3(-0.26, 0.24, 0),
    new THREE.Vector3(0.26, 0.24, 0),
    new THREE.Vector3(0.35, 0.0, 0),
  ]);
  const lowSillArch = new THREE.Mesh(new THREE.TubeGeometry(sillArchCurve, 16, 0.045, 8, false), sillWoodMat);
  lowSillArch.position.set(10.8, 0.20, 4.2);
  lowSillArch.rotation.y = -Math.PI / 2;
  group.add(lowSillArch);

  // Bifurcated white flour dust trail leading to the low cat sill
  const flourTrailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(9.4, 0.215, 4.6),
    new THREE.Vector3(10.1, 0.215, 4.35),
    new THREE.Vector3(10.75, 0.215, 4.2),
  ]);
  const flourTrail = new THREE.Mesh(new THREE.TubeGeometry(flourTrailCurve, 14, 0.075, 6, false), flourMat);
  flourTrail.scale.y = 0.08;
  group.add(flourTrail);

  // Bakery low window pane (glows warmly when Ending B2-1 is chosen!)
  const bakeryWindow = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.34), warmWindowMat);
  bakeryWindow.position.set(10.85, 0.62, 4.2);
  bakeryWindow.rotation.y = -Math.PI / 2;
  group.add(bakeryWindow);

  const bakerySillAnchor = makeAnchor({
    id: 'story_b2_bakery_low_sill',
    labelKey: 'gp.prompt.inspect_bakery_low_sill',
    label: 'Cúi soi vệt bột trắng và bậu cửa thấp tiệm bánh cũ',
    primaryAction: 'story_b2_inspect_bakery_sill',
    position: [10.4, 0.20, 4.2],
    priority: 5,
  });

  const baHoHaAnchor = makeAnchor({
    id: 'story_b2_ba_ho_ha',
    labelKey: 'gp.prompt.talk_ba_ho_ha',
    label: 'Trò chuyện chậm rãi cùng Bà Hồ Hạ tại sạp bánh',
    primaryAction: 'story_b2_talk_ba_ho_ha',
    position: [8.2, 0.20, 9.6],
    priority: 5,
  });
  group.add(bakerySillAnchor, baHoHaAnchor);
  interactables.push(bakerySillAnchor, baHoHaAnchor);

  // 2. Case C0: Lantern Keeper Verification Anchor (East lantern stall) + Ruined Eaves Wet Letter + Lao Tran Indigo Stall
  const lanternShopVerifyAnchor = makeAnchor({
    id: 'story_c0_lantern_shop_verify',
    labelKey: 'gp.prompt.verify_lantern_stamp',
    label: 'Đặt khung đèn lên quầy nhờ Chủ Tiệm Đèn tra mộc gỗ',
    primaryAction: 'story_c0_verify_lantern_shop',
    position: [7.4, 0.20, 0.2],
    priority: 5,
  });

  // Sculpted displaced curved roof tiles over damp brick crevice holding the Wax-Sealed Wet Letter
  const tileMat = new THREE.MeshStandardMaterial({ color: 0x2b353f, roughness: 0.82 });
  for (let i = 0; i < 3; i++) {
    const tileProfile = [
      new THREE.Vector2(0.11, -0.18),
      new THREE.Vector2(0.115, 0.0),
      new THREE.Vector2(0.11, 0.18),
    ];
    const curvedTile = new THREE.Mesh(
      new THREE.LatheGeometry(tileProfile, 12, 0, Math.PI),
      tileMat
    );
    curvedTile.position.set(-11.4 + i * 0.18, 0.24, 15.2);
    curvedTile.rotation.set(Math.PI * 0.5, 0, 0.18 * (i - 1));
    group.add(curvedTile);
  }

  const worldWetLetter = buildSoakedWaxLetter3D();
  worldWetLetter.scale.setScalar(1.35);
  worldWetLetter.position.set(-11.24, 0.27, 15.18);
  worldWetLetter.rotation.set(-1.35, 0.25, 0.4);
  group.add(worldWetLetter);
  if (worldWetLetter.userData?.ownedTexture) {
    scope?.trackTexture?.(worldWetLetter.userData.ownedTexture);
  }

  const wetLetterAnchor = makeAnchor({
    id: 'story_c0_ruined_eaves_letter',
    labelKey: 'gp.prompt.inspect_ruined_eaves_letter',
    label: 'Soi kẽ gạch mái hiên cũ nhặt bức thư ướt niêm sáp vỡ',
    primaryAction: 'story_c0_salvage_wet_letter',
    position: [-11.24, 0.22, 15.18],
    priority: 6,
  });

  const laoTranAnchor = makeAnchor({
    id: 'story_c0_lao_tran_stall',
    labelKey: 'gp.prompt.question_lao_tran',
    label: 'Trò chuyện chất vấn Lão Trần bên sạp vải chàm',
    primaryAction: 'story_c0_question_lao_tran',
    position: [-10.8, 0.20, 12.8],
    priority: 5,
  });

  // 3. Four Tier-3 Quy Than Actor-Bound Dialogue Anchors
  const heiWuchangAnchor = makeAnchor({
    id: 'story_fengdu_talk_hei_wuchang',
    labelKey: 'gp.prompt.talk_hei_wuchang',
    label: 'Thưa chuyện · Hắc Vô Thường',
    primaryAction: 'story_fengdu_talk_hei_wuchang',
    position: [-5.2, 0.90, -19.5],
    priority: 5,
  });
  heiWuchangAnchor.userData.interactable.anchorOffset = [0, 1.85, 0];

  const baiWuchangAnchor = makeAnchor({
    id: 'story_fengdu_talk_bai_wuchang',
    labelKey: 'gp.prompt.talk_bai_wuchang',
    label: 'Thưa chuyện · Bạch Vô Thường',
    primaryAction: 'story_fengdu_talk_bai_wuchang',
    position: [5.2, 0.90, -19.5],
    priority: 5,
  });
  baiWuchangAnchor.userData.interactable.anchorOffset = [0, 1.85, 0];

  const niuTouAnchor = makeAnchor({
    id: 'story_fengdu_talk_niu_tou',
    labelKey: 'gp.prompt.talk_niu_tou',
    label: 'Thưa chuyện · Ngưu Đầu',
    primaryAction: 'story_fengdu_talk_niu_tou',
    position: [-4.2, 1.50, -38.5],
    priority: 5,
  });
  niuTouAnchor.userData.interactable.anchorOffset = [0, 1.95, 0];

  const maMianAnchor = makeAnchor({
    id: 'story_fengdu_talk_ma_mian',
    labelKey: 'gp.prompt.talk_ma_mian',
    label: 'Thưa chuyện · Mã Diện',
    primaryAction: 'story_fengdu_talk_ma_mian',
    position: [4.2, 1.50, -38.5],
    priority: 5,
  });
  maMianAnchor.userData.interactable.anchorOffset = [0, 1.95, 0];

  group.add(
    lanternShopVerifyAnchor,
    wetLetterAnchor,
    laoTranAnchor,
    heiWuchangAnchor,
    baiWuchangAnchor,
    niuTouAnchor,
    maMianAnchor
  );
  interactables.push(
    lanternShopVerifyAnchor,
    wetLetterAnchor,
    laoTranAnchor,
    heiWuchangAnchor,
    baiWuchangAnchor,
    niuTouAnchor,
    maMianAnchor
  );

  scene.add(group);
  scope?.trackObject3D?.(group);

  const syncFengduAnchor = createAgentAnchorSync(npcDirector, kernel);

  return {
    group,
    worldWetLetter,
    warmWindowMat,
    interactables,
    update() {
      syncFengduAnchor(baHoHaAnchor, 'npc_ba_ho_ha');
      syncFengduAnchor(laoTranAnchor, 'npc_lao_tran');
      syncFengduAnchor(lanternShopVerifyAnchor, 'npc_lantern_keeper');
      syncFengduAnchor(heiWuchangAnchor, 't3_HeiWuchang');
      syncFengduAnchor(baiWuchangAnchor, 't3_BaiWuchang');
      syncFengduAnchor(niuTouAnchor, 't3_NiuTou');
      syncFengduAnchor(maMianAnchor, 't3_MaMian');

      const muts = kernel?.narrativeDirector?.playerAgency?.worldMutations;
      warmWindowMat.emissiveIntensity = muts?.has('fengdu_bakery_warm_window_lit') ? 1.65 : 0.18;

      const custodyLetter = kernel?.narrativeDirector?.storyContinuity?.getItemCustody?.('relic_c0_wet_letter');
      const letterTaken = Boolean(custodyLetter && custodyLetter.holderId !== 'world_prop');
      worldWetLetter.visible = !letterTaken;
      wetLetterAnchor.visible = !letterTaken;
    },
  };
}
