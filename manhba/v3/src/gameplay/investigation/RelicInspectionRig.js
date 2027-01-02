/**
 * RelicInspectionRig
 * Interactive 3D relic inspection stage with:
 * - Orbit rotation (Arcball quaternion / Euler control)
 * - Magnification zoom
 * - Adjustable Raking Oil Lamp (azimuth & elevation angles) casting grazing specular relief
 *   to expose hidden micro-engravings, post-relay stamps, and knife-pried cinnabar wax seals
 * - Consent gate (CONSENT_REQUIRED diagnostic when inspecting unpermitted personal keepsakes)
 * - Sculpted ancient-style 3D Three.js geometry for all 3 signature Case C0 relics + Case 16 copper bell
 *   (strictly 0 primitive blockout boxes/spheres/bare cylinders).
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { isTestHarnessActive } from '../../core/SaveStoreV3.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/investigation/RelicInspectionRig',
  phase: 'VS-M6',
  responsibility: '3D sculpted relic stage, raking oil-lamp light incidence math, Hotspot3D discovery, and consent gating',
});

const DEG2RAD = Math.PI / 180;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function createCalligraphyDataTexture({ variant = 'letter' } = {}) {
  const w = 128;
  const h = 128;
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const edgeNoise = Math.sin(x * 0.19) * Math.cos(y * 0.17) * 8;
      let r = clamp(Math.round(224 + edgeNoise), 180, 244);
      let g = clamp(Math.round(206 + edgeNoise), 165, 228);
      let b = clamp(Math.round(172 + edgeNoise), 135, 198);

      if (variant === 'letter') {
        // Rain-soaked damp blotch in corner
        const dxRain = x - 92;
        const dyRain = y - 34;
        if (dxRain * dxRain + dyRain * dyRain < 780) {
          r -= 32;
          g -= 28;
          b -= 22;
        }
        // Vertical classical ink calligraphy columns
        const col = x % 18;
        if (x > 18 && x < 108 && y > 16 && y < 112 && col >= 7 && col <= 10) {
          const glyphBreak = Math.sin(y * 0.62 + x * 0.31);
          if (glyphBreak > -0.25) {
            r = 38;
            g = 34;
            b = 36;
          }
        }
        // Indigo dye thumbprint smudge near seal edge
        const dxIndigo = x - 82;
        const dyIndigo = y - 68;
        if (dxIndigo * dxIndigo * 1.4 + dyIndigo * dyIndigo < 135) {
          r = 34;
          g = 52;
          b = 92;
        }
      } else if (variant === 'oiled_paper') {
        r = clamp(Math.round(228 + edgeNoise), 195, 242);
        g = clamp(Math.round(182 + edgeNoise), 145, 205);
        b = clamp(Math.round(106 + edgeNoise), 82, 132);
        // Diagonal soot burn mark
        if (Math.abs((x - 54) + (y - 62) * 0.8) < 13 && y > 36 && y < 96) {
          r = 46;
          g = 34;
          b = 26;
        }
      }

      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 1. Sculpted Broken Willow-Leaf Silver Hairpin (trâm bạc gãy)
 * Lathe-turned tapered silver pin with jagged fracture facet, openwork cloud & willow-leaf filigree head,
 * crimson silk tassel strands, red-clay mud crust on fractured tip, and dorsal micro-engraving relief.
 */
export function buildBrokenSilverHairpin3D() {
  const group = new THREE.Group();
  group.name = 'Relic_C0_BrokenSilverHairpin';

  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xd9e1e8,
    metalness: 0.88,
    roughness: 0.24,
  });
  const engravingMat = new THREE.MeshStandardMaterial({
    color: 0xf4e8c8,
    emissive: 0xd8a84e,
    emissiveIntensity: 0.08,
    metalness: 0.92,
    roughness: 0.16,
  });
  const silkMat = new THREE.MeshStandardMaterial({
    color: 0xb6322c,
    roughness: 0.68,
    metalness: 0.06,
  });
  const redClayMat = new THREE.MeshStandardMaterial({
    color: 0x8e3b24,
    roughness: 0.92,
    metalness: 0.02,
  });

  // Sculpted Lathe tapered pin shaft ending in an angled fracture bevel
  const shaftProfile = [
    new THREE.Vector2(0.0015, -0.175),
    new THREE.Vector2(0.0052, -0.155),
    new THREE.Vector2(0.0068, -0.08),
    new THREE.Vector2(0.0085, 0.0),
    new THREE.Vector2(0.0115, 0.045),
    new THREE.Vector2(0.0072, 0.058),
  ];
  const shaftGeo = new THREE.LatheGeometry(shaftProfile, 18);
  // Sculpt crystalline fracture slant at bottom tip
  const posAttr = shaftGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const py = posAttr.getY(i);
    const px = posAttr.getX(i);
    if (py < -0.145) {
      posAttr.setY(i, py + px * 1.45);
    }
  }
  shaftGeo.computeVertexNormals();
  const shaftMesh = new THREE.Mesh(shaftGeo, silverMat);
  group.add(shaftMesh);

  // Carved Willow-Leaf Crown Blade (curved tapered ribbon sculpted along spine)
  const willowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.052, 0.0),
    new THREE.Vector3(0.012, 0.086, 0.004),
    new THREE.Vector3(0.005, 0.128, -0.002),
    new THREE.Vector3(-0.014, 0.162, 0.005),
  ]);
  const willowGeo = new THREE.TubeGeometry(willowCurve, 28, 0.013, 12, false);
  // Flatten into graceful carved willow leaf cross-section
  const wPos = willowGeo.attributes.position;
  for (let i = 0; i < wPos.count; i++) {
    const y = wPos.getY(i);
    const t = clamp((y - 0.052) / 0.11, 0, 1);
    const widthScale = Math.sin(Math.PI * clamp(t * 0.92 + 0.06, 0.05, 0.98)) * 1.55;
    wPos.setX(i, wPos.getX(i) * widthScale);
    wPos.setZ(i, wPos.getZ(i) * 0.28);
  }
  willowGeo.computeVertexNormals();
  const willowHead = new THREE.Mesh(willowGeo, silverMat);
  group.add(willowHead);

  // Openwork Cloud Filigree Scrolls flanking the lotus collar
  for (const side of [-1, 1]) {
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.055, 0.0),
      new THREE.Vector3(side * 0.024, 0.072, 0.003),
      new THREE.Vector3(side * 0.032, 0.095, -0.002),
      new THREE.Vector3(side * 0.016, 0.106, 0.0),
      new THREE.Vector3(side * 0.011, 0.092, 0.002),
    ]);
    const scrollMesh = new THREE.Mesh(
      new THREE.TubeGeometry(scrollCurve, 22, 0.0034, 8, false),
      silverMat
    );
    group.add(scrollMesh);
  }

  // Crimson silk tassel loop dangling from filigree eyelet
  for (let s = 0; s < 2; s++) {
    const offset = s === 0 ? -0.004 : 0.004;
    const tasselCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.026, 0.072, 0.0),
      new THREE.Vector3(0.034 + offset, 0.038, 0.006),
      new THREE.Vector3(0.029 + offset, -0.005, 0.009),
    ]);
    const tasselMesh = new THREE.Mesh(
      new THREE.TubeGeometry(tasselCurve, 14, 0.0018, 6, false),
      silkMat
    );
    group.add(tasselMesh);
  }

  // Dorsal micro-engraved calligraphy ridge ("Hành tặng Liễu · Thu Tân Mão") on back of willow leaf
  const engraveGroup = new THREE.Group();
  engraveGroup.name = 'DorsalMicroEngraving';
  for (let g = 0; g < 4; g++) {
    const strokeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.005 + (g % 2) * 0.003, 0.076 + g * 0.012, -0.0065),
      new THREE.Vector3(0.005 - (g % 2) * 0.002, 0.080 + g * 0.012, -0.0072),
    ]);
    const strokeMesh = new THREE.Mesh(
      new THREE.TubeGeometry(strokeCurve, 6, 0.0011, 5, false),
      engravingMat
    );
    engraveGroup.add(strokeMesh);
  }
  group.add(engraveGroup);

  // Red-clay mud deposit sculpted near the fractured lower pin
  const clayCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.005, -0.156, 0.006),
    new THREE.Vector3(0.004, -0.142, 0.008),
    new THREE.Vector3(0.006, -0.128, 0.003),
  ]);
  const clayMesh = new THREE.Mesh(
    new THREE.TubeGeometry(clayCurve, 10, 0.0046, 7, false),
    redClayMat
  );
  clayMesh.name = 'RedClayCrust';
  group.add(clayMesh);

  group.userData.rakingHighlightMaterial = engravingMat;
  return group;
}

/**
 * 2. Sculpted Post-Station Oiled-Paper Lantern (đèn trạm dịch giấy dầu rách)
 */
export function buildTornPostLantern3D() {
  const group = new THREE.Group();
  group.name = 'Relic_C0_TornPostLantern';

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x4b2f1d,
    roughness: 0.78,
    metalness: 0.08,
  });
  const paperTex = createCalligraphyDataTexture({ variant: 'oiled_paper' });
  const paperMat = new THREE.MeshStandardMaterial({
    map: paperTex,
    color: 0xe6c384,
    roughness: 0.62,
    metalness: 0.02,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const stampMat = new THREE.MeshStandardMaterial({
    color: 0xb63228,
    emissive: 0xc93b2b,
    emissiveIntensity: 0.08,
    roughness: 0.45,
  });

  // Top & Bottom sculpted hexagonal mortised timber rims (LatheGeometry with 6 segments = carved hex collar)
  const rimProfile = [
    new THREE.Vector2(0.048, -0.012),
    new THREE.Vector2(0.088, -0.010),
    new THREE.Vector2(0.094, 0.004),
    new THREE.Vector2(0.076, 0.014),
    new THREE.Vector2(0.042, 0.012),
  ];
  const topRim = new THREE.Mesh(new THREE.LatheGeometry(rimProfile, 6), woodMat);
  topRim.position.y = 0.115;
  group.add(topRim);

  const botRim = new THREE.Mesh(new THREE.LatheGeometry(rimProfile, 6), woodMat);
  botRim.position.y = -0.115;
  botRim.rotation.x = Math.PI;
  group.add(botRim);

  // Turned wooden lower handle peg (where post-relay stamp is carved underneath)
  const handleProfile = [
    new THREE.Vector2(0.018, -0.165),
    new THREE.Vector2(0.022, -0.150),
    new THREE.Vector2(0.016, -0.132),
    new THREE.Vector2(0.026, -0.118),
  ];
  const lowerHandle = new THREE.Mesh(new THREE.LatheGeometry(handleProfile, 12), woodMat);
  group.add(lowerHandle);

  // Carved square post-relay cinnabar stamp relief on bottom of handle
  const stampCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.010, -0.166, -0.010),
    new THREE.Vector3(0.010, -0.166, -0.010),
    new THREE.Vector3(0.010, -0.166, 0.010),
    new THREE.Vector3(-0.010, -0.166, 0.010),
  ], true);
  const stampRelief = new THREE.Mesh(
    new THREE.TubeGeometry(stampCurve, 16, 0.0022, 6, true),
    stampMat
  );
  group.add(stampRelief);

  // 6 Bamboo corner ribs (1 rib snapped mid-way from the fall)
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const rx = Math.cos(ang) * 0.084;
    const rz = Math.sin(ang) * 0.084;
    const isBroken = i === 1;
    const ribCurve = new THREE.CatmullRomCurve3(
      isBroken
        ? [
            new THREE.Vector3(rx, -0.112, rz),
            new THREE.Vector3(rx * 1.04, -0.02, rz * 1.04),
            new THREE.Vector3(rx * 1.16, 0.035, rz * 1.12),
          ]
        : [
            new THREE.Vector3(rx, -0.112, rz),
            new THREE.Vector3(rx * 1.03, 0.0, rz * 1.03),
            new THREE.Vector3(rx, 0.112, rz),
          ]
    );
    const ribMesh = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 12, 0.0038, 6, false), woodMat);
    group.add(ribMesh);

    // Oiled paper panels (skip 1 torn gap, curl adjacent torn flap outward)
    if (i !== 1) {
      const nextAng = ((i + 1) / 6) * Math.PI * 2;
      const nx = Math.cos(nextAng) * 0.081;
      const nz = Math.sin(nextAng) * 0.081;
      const panelGeo = new THREE.PlaneGeometry(0.082, 0.21, 4, 6);
      const pAttr = panelGeo.attributes.position;
      if (i === 0 || i === 2) {
        // Sculpt ragged curled tear along broken rib edge
        for (let v = 0; v < pAttr.count; v++) {
          const px = pAttr.getX(v);
          const py = pAttr.getY(v);
          if ((i === 0 && px > 0.01) || (i === 2 && px < -0.01)) {
            pAttr.setZ(v, pAttr.getZ(v) + 0.018 * Math.cos(py * 12));
          }
        }
        panelGeo.computeVertexNormals();
      }
      const panel = new THREE.Mesh(panelGeo, paperMat);
      panel.position.set((rx + nx) * 0.5, 0, (rz + nz) * 0.5);
      panel.lookAt(0, 0, 0);
      panel.rotateY(Math.PI);
      group.add(panel);
    }
  }

  // Arched bamboo bail carrying handle at top
  const bailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.075, 0.12, 0),
    new THREE.Vector3(-0.055, 0.175, 0),
    new THREE.Vector3(0.055, 0.175, 0),
    new THREE.Vector3(0.075, 0.12, 0),
  ]);
  const bailMesh = new THREE.Mesh(new THREE.TubeGeometry(bailCurve, 18, 0.0036, 7, false), woodMat);
  group.add(bailMesh);

  group.userData.rakingHighlightMaterial = stampMat;
  group.userData.ownedTexture = paperTex;
  return group;
}

/**
 * 3. Sculpted Water-Soaked Letter with Knife-Pried Cinnabar Wax Seal (thư ướt niêm sáp vỡ)
 */
export function buildSoakedWaxLetter3D() {
  const group = new THREE.Group();
  group.name = 'Relic_C0_SoakedWaxLetter';

  const letterTex = createCalligraphyDataTexture({ variant: 'letter' });
  const paperMat = new THREE.MeshStandardMaterial({
    map: letterTex,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const waxMat = new THREE.MeshStandardMaterial({
    color: 0xa8261e,
    emissive: 0xc8382a,
    emissiveIntensity: 0.07,
    roughness: 0.36,
    metalness: 0.12,
  });

  // Sculpted tri-folded damp Xuan parchment sheet with organic creases & curled wet corners
  const sheetGeo = new THREE.PlaneGeometry(0.19, 0.25, 18, 24);
  const pos = sheetGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Tri-fold horizontal ridges at y = +/- 0.042 + damp wave ripple
    const fold1 = Math.exp(-Math.pow((y - 0.042) * 32, 2)) * 0.011;
    const fold2 = -Math.exp(-Math.pow((y + 0.042) * 32, 2)) * 0.009;
    const curl = (x * x + y * y) * 0.45 + Math.sin(x * 26 + y * 19) * 0.0028;
    pos.setZ(i, fold1 + fold2 + curl);
  }
  sheetGeo.computeVertexNormals();
  const mainSheet = new THREE.Mesh(sheetGeo, paperMat);
  group.add(mainSheet);

  // Folded overlapping envelope flap on front
  const flapGeo = new THREE.PlaneGeometry(0.175, 0.105, 12, 8);
  const fPos = flapGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const y = fPos.getY(i);
    fPos.setZ(i, 0.012 + Math.cos(x * 14) * 0.004 - y * 0.04);
  }
  flapGeo.computeVertexNormals();
  const flapMesh = new THREE.Mesh(flapGeo, paperMat);
  flapMesh.position.set(0, 0.02, 0.004);
  group.add(flapMesh);

  // Sculpted 2-piece split cinnabar relief wax seal with knife-pry channel down the middle
  const waxRimProfile = [
    new THREE.Vector2(0.002, 0.0),
    new THREE.Vector2(0.021, 0.001),
    new THREE.Vector2(0.024, 0.0055),
    new THREE.Vector2(0.017, 0.0075),
    new THREE.Vector2(0.004, 0.0045),
  ];
  const leftSealGeo = new THREE.LatheGeometry(waxRimProfile, 14, 0, Math.PI * 0.94);
  const leftSeal = new THREE.Mesh(leftSealGeo, waxMat);
  leftSeal.rotation.x = Math.PI * 0.5;
  leftSeal.position.set(0.016, 0.01, 0.018);
  group.add(leftSeal);

  const rightSealGeo = new THREE.LatheGeometry(waxRimProfile, 14, Math.PI * 1.06, Math.PI * 0.92);
  const rightSeal = new THREE.Mesh(rightSealGeo, waxMat);
  rightSeal.rotation.x = Math.PI * 0.5;
  rightSeal.rotation.z = 0.14;
  rightSeal.position.set(0.023, 0.007, 0.0195);
  group.add(rightSeal);

  group.userData.rakingHighlightMaterial = waxMat;
  group.userData.ownedTexture = letterTex;
  return group;
}

/**
 * 4. Sculpted Chipped Copper Cat Bell (chuông đồng mẻ một bên - Ca 16)
 */
export function buildChippedCopperBell3D() {
  const group = new THREE.Group();
  group.name = 'Relic_B2_ChippedCopperBell';

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xb58644,
    metalness: 0.78,
    roughness: 0.36,
  });
  const cordMat = new THREE.MeshStandardMaterial({
    color: 0xc4322b,
    roughness: 0.72,
  });

  const bellProfile = [
    new THREE.Vector2(0.036, -0.042),
    new THREE.Vector2(0.056, -0.015),
    new THREE.Vector2(0.058, 0.018),
    new THREE.Vector2(0.038, 0.048),
    new THREE.Vector2(0.002, 0.056),
  ];
  // Partial lathe arc (315 deg) forms authentic chipped bell slot!
  const bellBody = new THREE.Mesh(
    new THREE.LatheGeometry(bellProfile, 20, 0, Math.PI * 1.76),
    bronzeMat
  );
  group.add(bellBody);

  const loopCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.016, 0.055, 0),
    new THREE.Vector3(-0.018, 0.088, 0.004),
    new THREE.Vector3(0.018, 0.088, -0.004),
    new THREE.Vector3(0.016, 0.055, 0),
  ]);
  const cordLoop = new THREE.Mesh(new THREE.TubeGeometry(loopCurve, 16, 0.0038, 7, false), cordMat);
  group.add(cordLoop);

  group.userData.rakingHighlightMaterial = bronzeMat;
  return group;
}

const RELIC_BUILDERS = {
  relic_c0_hairpin: buildBrokenSilverHairpin3D,
  relic_c0_lantern: buildTornPostLantern3D,
  relic_c0_wet_letter: buildSoakedWaxLetter3D,
  relic_b2_cracked_bell: buildChippedCopperBell3D,
};

export class RelicInspectionRig {
  constructor({ relicDefs = [], soulCaseFile = null, eventBus = null } = {}) {
    this.relicDefs = new Map();
    for (const def of relicDefs) {
      if (def?.relicId) this.relicDefs.set(def.relicId, def);
    }
    this.soulCaseFile = soulCaseFile || null;
    this.eventBus = eventBus || null;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1f1514);

    this.camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.04, 8);
    this.camera.position.set(0, 0.04, 0.46);
    this.camera.lookAt(0, 0.01, 0);

    // Warm scholar-desk fill + raking oil lamp + cool rim accent
    this.ambientLight = new THREE.AmbientLight(0x8a7060, 1.45);
    this.scene.add(this.ambientLight);

    // Adjustable Raking Oil Lamp (grazing directional beam)
    this.rakingLamp = new THREE.DirectionalLight(0xffd792, 3.6);
    this.scene.add(this.rakingLamp);

    this.rimFillLight = new THREE.DirectionalLight(0x9ad4e6, 1.15);
    this.rimFillLight.position.set(-0.7, 0.4, -0.8);
    this.scene.add(this.rimFillLight);

    // Sculpted dark walnut & crimson-velvet display cushion pedestal below relic
    const pedestalProfile = [
      new THREE.Vector2(0.22, -0.22),
      new THREE.Vector2(0.24, -0.20),
      new THREE.Vector2(0.19, -0.182),
      new THREE.Vector2(0.01, -0.178),
    ];
    this.velvetPedestal = new THREE.Mesh(
      new THREE.LatheGeometry(pedestalProfile, 24),
      new THREE.MeshStandardMaterial({ color: 0x4b181d, roughness: 0.85, metalness: 0.08 })
    );
    this.scene.add(this.velvetPedestal);

    this.relicPivot = new THREE.Group();
    this.relicPivot.scale.setScalar(0.86);
    this.scene.add(this.relicPivot);

    this.activeRelicId = null;
    this.activeRelicMesh = null;
    this.zoom = 0.48; // normalized 0.0 .. 1.0 (higher = closer magnification)
    this.lampAzimuthDeg = 32;
    this.lampElevationDeg = 22;

    this._scratchNormal = new THREE.Vector3();
    this._scratchLampDir = new THREE.Vector3();
    this._scratchCamDir = new THREE.Vector3();

    this.setLampAngles(this.lampAzimuthDeg, this.lampElevationDeg);
  }

  registerRelicDefs(defs = []) {
    for (const def of defs) {
      if (def?.relicId) this.relicDefs.set(def.relicId, def);
    }
    return this;
  }

  mountRelic(relicIdOrObj, { consentOverride = undefined, discoveredOverride = undefined } = {}) {
    const isObj = Boolean(relicIdOrObj && typeof relicIdOrObj === 'object');
    const relicId = isObj ? relicIdOrObj.relicId : relicIdOrObj;
    const def = this.relicDefs.get(relicId);
    const caseRelic = this.soulCaseFile?.relics3D?.find((r) => r.relicId === relicId);
    const relicState = isObj ? relicIdOrObj : (caseRelic || def);

    const requiresConsent = Boolean(def?.requiresConsent || relicState?.requiresConsent);
    const consentGranted = consentOverride !== undefined
      ? Boolean(consentOverride)
      : (relicState && 'consentGranted' in relicState
          ? Boolean(relicState.consentGranted)
          : (def?.defaultConsentGranted !== false));

    const discovered = discoveredOverride !== undefined
      ? Boolean(discoveredOverride)
      : (isObj
          ? Boolean(relicIdOrObj.discovered)
          : (caseRelic ? Boolean(caseRelic.discovered) : Boolean(def?.discovered)));

    if (!isTestHarnessActive() && !discovered) {
      this.eventBus?.emit?.('investigation:relic-not-discovered', { relicId });
      return {
        mounted: false,
        status: 'RELIC_NOT_DISCOVERED',
        messageKey: 'gp.inv.feedback.relic_not_discovered',
        relicId,
      };
    }

    if (requiresConsent && !consentGranted) {
      this.eventBus?.emit?.('investigation:consent-required', { relicId });
      return {
        mounted: false,
        status: 'CONSENT_REQUIRED',
        messageKey: 'gp.inv.feedback.consent_required',
        relicId,
      };
    }

    this._disposeActiveRelicMesh();
    const builder = RELIC_BUILDERS[relicId] || buildBrokenSilverHairpin3D;
    this.activeRelicMesh = builder();
    this.activeRelicId = relicId;
    this.relicPivot.quaternion.identity();
    this.relicPivot.add(this.activeRelicMesh);

    this.setZoom(0.50);
    this.setLampAngles(this.lampAzimuthDeg, this.lampElevationDeg);
    return {
      mounted: true,
      status: 'MOUNTED',
      relicId,
    };
  }

  rotateRelic(dxPx = 0, dyPx = 0) {
    const speed = 0.01;
    const qY = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dxPx * speed);
    const qX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), dyPx * speed);
    this.relicPivot.quaternion.premultiply(qY).premultiply(qX).normalize();
    this.relicPivot.updateMatrixWorld(true);
    return this.evaluateHotspots();
  }

  setRelicEuler(rxRad = 0, ryRad = 0, rzRad = 0) {
    this.relicPivot.rotation.set(rxRad, ryRad, rzRad);
    this.relicPivot.updateMatrixWorld(true);
    return this.evaluateHotspots();
  }

  setZoom(normalizedZoom = 0.5) {
    this.zoom = clamp(Number(normalizedZoom) || 0.5, 0.05, 1.0);
    const camDist = THREE.MathUtils.lerp(0.86, 0.45, this.zoom);
    this.camera.position.set(0, 0.02, camDist);
    this.camera.lookAt(0, 0.01, 0);
    return this.evaluateHotspots();
  }

  setLampAngles(azimuthDeg = 35, elevationDeg = 20) {
    this.lampAzimuthDeg = ((Number(azimuthDeg) || 0) % 360 + 360) % 360;
    this.lampElevationDeg = clamp(Number(elevationDeg) || 20, -65, 80);

    const az = this.lampAzimuthDeg * DEG2RAD;
    const el = this.lampElevationDeg * DEG2RAD;
    const cosEl = Math.cos(el);
    const lx = Math.sin(az) * cosEl;
    const ly = Math.sin(el);
    const lz = Math.cos(az) * cosEl;

    this.rakingLamp.position.set(lx * 1.4, ly * 1.4, lz * 1.4);
    this._scratchLampDir.set(lx, ly, lz).normalize();
    return this.evaluateHotspots();
  }

  /**
   * Deterministic helper that rotates the relic so hotspot faces camera AND sets lamp
   * to grazing raking angle so hidden micro-engraving/wax-pry catches oblique light.
   */
  alignRelicAndLampToHotspot(hotspotId) {
    if (!isTestHarnessActive()) {
      return { blocked: true, reason: 'TEST_HARNESS_ONLY' };
    }
    const def = this.relicDefs.get(this.activeRelicId);
    const hs = def?.hotspots?.find((h) => h.hotspotId === hotspotId);
    if (!hs) return null;

    const localN = new THREE.Vector3(
      hs.localNormal?.[0] ?? 0,
      hs.localNormal?.[1] ?? 0,
      hs.localNormal?.[2] ?? 1
    ).normalize();
    const camForwardToViewer = new THREE.Vector3(0, 0, 1);
    this.relicPivot.quaternion.setFromUnitVectors(localN, camForwardToViewer);
    this.relicPivot.updateMatrixWorld(true);

    this.setZoom(Math.max(0.68, (hs.requiredZoomMin || 0.4) + 0.15));
    if (hs.requiresRakingLight) {
      // 72 deg azimuth gives grazing dot(Z, lampDir) = cos(72 deg) * cos(14 deg) ~= 0.30 (ideal raking relief!)
      return this.setLampAngles(72, 14);
    }
    return this.setLampAngles(24, 28);
  }

  evaluateHotspots({ autoCommit = true } = {}) {
    const def = this.relicDefs.get(this.activeRelicId);
    if (!def || !Array.isArray(def.hotspots)) {
      return { activeRelicId: this.activeRelicId, hotspots: [], newlyUnlocked: [] };
    }

    this.relicPivot.updateMatrixWorld(true);
    this._scratchCamDir.copy(this.camera.position).normalize();
    this._scratchLampDir.copy(this.rakingLamp.position).normalize();

    const results = [];
    const newlyUnlocked = [];
    let anyRakingAligned = false;

    for (const hs of def.hotspots) {
      this._scratchNormal
        .set(hs.localNormal?.[0] ?? 0, hs.localNormal?.[1] ?? 0, hs.localNormal?.[2] ?? 1)
        .normalize()
        .applyQuaternion(this.relicPivot.quaternion)
        .normalize();

      const viewDot = this._scratchNormal.dot(this._scratchCamDir);
      const lightDot = this._scratchNormal.dot(this._scratchLampDir);
      const zoomOk = this.zoom >= (hs.requiredZoomMin ?? 0.25);
      const facingCamera = viewDot >= 0.42;

      let rakingOk = true;
      if (hs.requiresRakingLight) {
        const minDot = hs.rakingDotMin ?? 0.06;
        const maxDot = hs.rakingDotMax ?? 0.62;
        rakingOk = lightDot >= minDot && lightDot <= maxDot;
      }

      const aligned = facingCamera && zoomOk && rakingOk;
      if (aligned && hs.requiresRakingLight) {
        anyRakingAligned = true;
      }

      const alreadyFound = Boolean(
        this.soulCaseFile?.relics3D
          ?.find((r) => r.relicId === this.activeRelicId)
          ?.discoveredHotspots?.includes(hs.hotspotId)
      );

      if (aligned && autoCommit && !alreadyFound && this.soulCaseFile) {
        this.soulCaseFile.recordHotspotDiscovery(
          this.activeRelicId,
          hs.hotspotId,
          hs.unlocksClueId || null
        );
        newlyUnlocked.push(hs);
        this.eventBus?.emit?.('investigation:hotspot-discovered', {
          relicId: this.activeRelicId,
          hotspotId: hs.hotspotId,
          unlocksClueId: hs.unlocksClueId || null,
        });
      }

      results.push({
        hotspotId: hs.hotspotId,
        labelKey: hs.labelKey,
        detailKey: hs.detailKey,
        unlocksClueId: hs.unlocksClueId || null,
        requiresRakingLight: Boolean(hs.requiresRakingLight),
        viewDot: Number(viewDot.toFixed(3)),
        lightDot: Number(lightDot.toFixed(3)),
        zoomOk,
        rakingOk,
        aligned,
        discovered: alreadyFound || (aligned && autoCommit),
      });
    }

    const highlightMat = this.activeRelicMesh?.userData?.rakingHighlightMaterial;
    if (highlightMat && 'emissiveIntensity' in highlightMat) {
      highlightMat.emissiveIntensity = anyRakingAligned ? 0.68 : 0.08;
    }

    return {
      activeRelicId: this.activeRelicId,
      zoom: this.zoom,
      lampAzimuthDeg: this.lampAzimuthDeg,
      lampElevationDeg: this.lampElevationDeg,
      anyRakingAligned,
      hotspots: results,
      newlyUnlocked,
    };
  }

  update(dt = 0.016) {
    // Subtle oil-lamp warm flicker & enforce locked inspection camera framing
    const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.004;
    this.rakingLamp.intensity = 3.45 + Math.sin(t * 2.3) * 0.16 + Math.cos(t * 3.7) * 0.09;
    const camDist = THREE.MathUtils.lerp(0.86, 0.45, this.zoom);
    this.camera.position.set(0, 0.02, camDist);
    this.camera.lookAt(0, 0.01, 0);
    return dt;
  }

  _disposeActiveRelicMesh() {
    if (!this.activeRelicMesh) return;
    if (this.activeRelicMesh.userData?.ownedTexture) {
      this.activeRelicMesh.userData.ownedTexture.dispose();
    }
    this.activeRelicMesh.traverse((node) => {
      node.geometry?.dispose?.();
      if (Array.isArray(node.material)) {
        for (const m of node.material) m?.dispose?.();
      } else {
        node.material?.dispose?.();
      }
    });
    this.relicPivot.remove(this.activeRelicMesh);
    this.activeRelicMesh = null;
  }

  dispose() {
    this._disposeActiveRelicMesh();
    this.velvetPedestal?.geometry?.dispose?.();
    this.velvetPedestal?.material?.dispose?.();
  }
}
