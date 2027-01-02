/**
 * StallBuilder
 * Builds 6 architecturally distinct Fengdu Night Market stalls with shared PBR materials,
 * merged woodwork/masonry/roof chunks, wooden CanvasTexture price boards, hanging lanterns
 * (InstancedMesh), and 3D tiered shelf merchandise rendered via THREE.BatchedMesh (<= 20 draw calls total).
 */

import * as THREE from '../../../vendor/three/three.module.min.js';
import { mergeGeometries } from '../../../vendor/three/BufferGeometryUtils.js';
import { MARKET_STALLS, MARKET_ITEMS, listMarketItemsForStall } from './MarketCatalog.js';

export const MODULE_CONTRACT = Object.freeze({
  id: 'src/gameplay/market/StallBuilder',
  phase: 'VS-M4',
  responsibility: 'Construct 6 distinct physical stalls, BatchedMesh shelf goods, price boards, and NavGrid counter AABBs',
});

function createFallbackTexture(rgba = [92, 30, 25, 255]) {
  const data = new Uint8Array([
    rgba[0], rgba[1], rgba[2], rgba[3],
    rgba[0], rgba[1], rgba[2], rgba[3],
    rgba[0], rgba[1], rgba[2], rgba[3],
    rgba[0], rgba[1], rgba[2], rgba[3],
  ]);
  const tex = new THREE.DataTexture(data, 2, 2, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWoodGrainTexture(baseHex = '#3D2218', grainHex = '#27140D') {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return createFallbackTexture([61, 34, 24, 255]);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) {
    return createFallbackTexture([61, 34, 24, 255]);
  }
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = grainHex;
  ctx.lineWidth = 2;
  for (let y = 4; y < 256; y += 10) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + ((y % 20) - 10) * 0.25, 170, y - ((y % 20) - 10) * 0.25, 256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createPriceBoardTexture(stall, items) {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return createFallbackTexture([70, 32, 24, 255]);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext?.('2d');
  if (!ctx) {
    return createFallbackTexture([70, 32, 24, 255]);
  }

  // Dark lacquered timber plaque background
  const grad = ctx.createLinearGradient(0, 0, 0, 384);
  grad.addColorStop(0, '#2B1815');
  grad.addColorStop(0.5, stall.signHex || '#4A211C');
  grad.addColorStop(1, '#1C100F');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);

  // Subtle horizontal wood grain lines
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.lineWidth = 2;
  for (let y = 12; y < 384; y += 18) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Double antique bronze border
  ctx.strokeStyle = '#D4A442';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 488, 360);
  ctx.strokeStyle = stall.accentHex || '#B68D4C';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, 468, 340);

  // Corner bronze studs
  ctx.fillStyle = '#E6BE68';
  for (const [cx, cy] of [[30, 30], [482, 30], [30, 354], [482, 354]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Header title
  ctx.fillStyle = '#F7E7C4';
  ctx.font = 'bold 30px "Noto Serif SC", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(stall.viName, 256, 68);

  // Divider line
  ctx.strokeStyle = '#D4A442';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(46, 86);
  ctx.lineTo(466, 86);
  ctx.stroke();

  // Item price rows (top 4 items)
  const visibleItems = (items || []).slice(0, 4);
  ctx.font = '24px "Noto Serif SC", Georgia, sans-serif';
  let rowY = 136;
  for (const it of visibleItems) {
    ctx.fillStyle = '#EFE5CF';
    ctx.textAlign = 'left';
    ctx.fillText(it.fallbackName || it.id, 46, rowY);

    ctx.fillStyle = '#F3C75F';
    ctx.textAlign = 'right';
    ctx.fillText(`${it.basePrice} Tiền`, 466, rowY);

    rowY += 56;
  }

  // Bottom seal stamp
  ctx.fillStyle = '#9E2B22';
  ctx.fillRect(186, 326, 140, 28);
  ctx.fillStyle = '#F7E7C4';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('PHONG ĐÔ CHỢ ĐÊM', 256, 346);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function normalizeForMerge(rawGeo) {
  const geo = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
  const keep = new Set(['position', 'normal', 'uv']);
  for (const attr of Object.keys(geo.attributes)) {
    if (!keep.has(attr)) {
      geo.deleteAttribute(attr);
    }
  }
  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }
  if (!geo.attributes.uv) {
    const count = geo.attributes.position.count;
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  return geo;
}

function pushPart(bucket, rawGeo, matrix) {
  const g = normalizeForMerge(rawGeo);
  if (matrix) {
    g.applyMatrix4(matrix);
  }
  bucket.push(g);
  rawGeo.dispose();
}

function mergeBucket(bucket, fallbackSize = 0.01) {
  if (!bucket || bucket.length === 0) {
    return normalizeForMerge(new THREE.BoxGeometry(fallbackSize, fallbackSize, fallbackSize));
  }
  const merged = mergeGeometries(bucket, false);
  for (const g of bucket) {
    g.dispose();
  }
  bucket.length = 0;
  return merged;
}

function buildMerchandisePrototypes() {
  const buildFromParts = (parts) => {
    const normalized = [];
    for (const { geo, pos, rot, scale } of parts) {
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      if (rot) q.setFromEuler(new THREE.Euler(rot[0] || 0, rot[1] || 0, rot[2] || 0));
      m.compose(
        new THREE.Vector3(pos?.[0] || 0, pos?.[1] || 0, pos?.[2] || 0),
        q,
        new THREE.Vector3(scale?.[0] ?? 1, scale?.[1] ?? 1, scale?.[2] ?? 1)
      );
      const ng = normalizeForMerge(geo);
      ng.applyMatrix4(m);
      normalized.push(ng);
      geo.dispose();
    }
    const merged = mergeGeometries(normalized, false);
    for (const g of normalized) g.dispose();
    return merged;
  };

  // Smooth lathed porcelain apothecary jar profile
  const jarPts = [
    new THREE.Vector2(0.001, 0.000),
    new THREE.Vector2(0.054, 0.000),
    new THREE.Vector2(0.062, 0.022),
    new THREE.Vector2(0.094, 0.085),
    new THREE.Vector2(0.090, 0.145),
    new THREE.Vector2(0.056, 0.188),
    new THREE.Vector2(0.044, 0.208),
    new THREE.Vector2(0.056, 0.222),
    new THREE.Vector2(0.046, 0.232),
    new THREE.Vector2(0.001, 0.242),
  ];

  // Smooth lathed flared-lip Longquan celadon vase profile
  const vasePts = [
    new THREE.Vector2(0.001, 0.000),
    new THREE.Vector2(0.048, 0.000),
    new THREE.Vector2(0.056, 0.020),
    new THREE.Vector2(0.044, 0.036),
    new THREE.Vector2(0.096, 0.115),
    new THREE.Vector2(0.086, 0.168),
    new THREE.Vector2(0.036, 0.212),
    new THREE.Vector2(0.034, 0.252),
    new THREE.Vector2(0.066, 0.285),
    new THREE.Vector2(0.052, 0.292),
    new THREE.Vector2(0.026, 0.268),
  ];

  return {
    herb_jar: buildFromParts([
      { geo: new THREE.LatheGeometry(jarPts, 16), pos: [0, 0, 0] },
      { geo: new THREE.TorusGeometry(0.048, 0.008, 6, 14), pos: [0, 0.222, 0], rot: [Math.PI / 2, 0, 0] },
      { geo: new THREE.SphereGeometry(0.018, 10, 8), pos: [0, 0.252, 0] },
      { geo: new THREE.BoxGeometry(0.048, 0.068, 0.012), pos: [0, 0.112, 0.092] },
    ]),
    seed_pouch: buildFromParts([
      { geo: new THREE.SphereGeometry(0.088, 12, 8), pos: [0, 0.072, 0], scale: [1.05, 0.82, 0.92] },
      { geo: new THREE.TorusGeometry(0.048, 0.012, 6, 10), pos: [0, 0.138, 0], rot: [Math.PI / 2, 0, 0] },
      { geo: new THREE.CylinderGeometry(0.038, 0.052, 0.042, 10), pos: [0, 0.152, 0] },
      { geo: new THREE.CylinderGeometry(0.064, 0.032, 0.044, 10), pos: [0, 0.194, 0] },
      { geo: new THREE.BoxGeometry(0.036, 0.056, 0.012), pos: [0.055, 0.09, 0.055], rot: [0, 0.6, 0.15] },
    ]),
    // 3 stacked octagonal bound timber logs with end-grain bevels and rope collars
    timber_bundle: buildFromParts([
      { geo: new THREE.CylinderGeometry(0.048, 0.048, 0.30, 8), pos: [0, 0.048, -0.050], rot: [0, 0.18, Math.PI / 2] },
      { geo: new THREE.CylinderGeometry(0.048, 0.048, 0.30, 8), pos: [0, 0.048, 0.050], rot: [0, 0.18, Math.PI / 2] },
      { geo: new THREE.CylinderGeometry(0.048, 0.048, 0.29, 8), pos: [0, 0.132, 0], rot: [0, 0.18, Math.PI / 2] },
      // End-grain chamfer caps
      { geo: new THREE.CylinderGeometry(0.038, 0.048, 0.014, 8), pos: [-0.152, 0.048, -0.022], rot: [0, 0.18, Math.PI / 2] },
      { geo: new THREE.CylinderGeometry(0.038, 0.048, 0.014, 8), pos: [0.152, 0.048, -0.078], rot: [0, 0.18, -Math.PI / 2] },
      // Twin binding rope collars wrapping around the 3-log bundle
      { geo: new THREE.TorusGeometry(0.092, 0.011, 6, 12), pos: [-0.075, 0.082, 0.014], rot: [0, Math.PI / 2 + 0.18, 0] },
      { geo: new THREE.TorusGeometry(0.092, 0.011, 6, 12), pos: [0.075, 0.082, -0.014], rot: [0, Math.PI / 2 + 0.18, 0] },
    ]),
    // Carved beveled stone stele tablet on a miniature stepped plinth stand
    stone_slab: buildFromParts([
      { geo: new THREE.BoxGeometry(0.22, 0.036, 0.14), pos: [0, 0.018, 0] },
      { geo: new THREE.BoxGeometry(0.18, 0.028, 0.105), pos: [0, 0.050, 0] },
      { geo: new THREE.BoxGeometry(0.145, 0.175, 0.044), pos: [0, 0.150, 0], rot: [-0.08, 0, 0] },
      { geo: new THREE.CylinderGeometry(0.072, 0.072, 0.044, 12), pos: [0, 0.236, -0.007], rot: [Math.PI / 2 - 0.08, 0, 0] },
      { geo: new THREE.BoxGeometry(0.095, 0.125, 0.052), pos: [0, 0.148, 0.004], rot: [-0.08, 0, 0] },
    ]),
    // Stacked curved celadon barrel roof tiles (ngoa am duong) on timber rack
    celadon_tile: buildFromParts([
      { geo: new THREE.BoxGeometry(0.24, 0.024, 0.15), pos: [0, 0.012, 0] },
      { geo: new THREE.CylinderGeometry(0.068, 0.068, 0.20, 10, 1, false, 0, Math.PI), pos: [-0.04, 0.035, 0], rot: [0, 0, Math.PI / 2] },
      { geo: new THREE.CylinderGeometry(0.068, 0.068, 0.20, 10, 1, false, 0, Math.PI), pos: [0.04, 0.035, 0], rot: [0, 0, Math.PI / 2] },
      { geo: new THREE.CylinderGeometry(0.068, 0.068, 0.20, 10, 1, false, 0, Math.PI), pos: [0, 0.095, 0], rot: [0, 0, Math.PI / 2] },
      { geo: new THREE.CylinderGeometry(0.068, 0.068, 0.20, 10, 1, false, 0, Math.PI), pos: [0, 0.152, 0], rot: [0, 0, Math.PI / 2] },
    ]),
    // Upright/angled woven silk scroll roll on carved wooden cradle with flared spool ends
    silk_bolt: buildFromParts([
      { geo: new THREE.BoxGeometry(0.16, 0.026, 0.12), pos: [0, 0.013, 0] },
      { geo: new THREE.BoxGeometry(0.03, 0.065, 0.10), pos: [-0.055, 0.052, 0] },
      { geo: new THREE.BoxGeometry(0.03, 0.065, 0.10), pos: [0.055, 0.052, 0] },
      { geo: new THREE.CylinderGeometry(0.058, 0.058, 0.23, 14), pos: [0, 0.142, 0.01], rot: [0.42, 0.25, 0.18] },
      // Flared wooden spool end caps
      { geo: new THREE.CylinderGeometry(0.078, 0.068, 0.022, 14), pos: [-0.021, 0.244, -0.040], rot: [0.42, 0.25, 0.18] },
      { geo: new THREE.CylinderGeometry(0.068, 0.078, 0.022, 14), pos: [0.021, 0.040, 0.060], rot: [0.42, 0.25, 0.18] },
      // Central cinched jade ribbon band
      { geo: new THREE.TorusGeometry(0.062, 0.010, 6, 14), pos: [0, 0.142, 0.01], rot: [Math.PI / 2 + 0.42, 0.18, 0.25] },
    ]),
    celadon_vase: buildFromParts([
      { geo: new THREE.LatheGeometry(vasePts, 16), pos: [0, 0, 0] },
      { geo: new THREE.TorusGeometry(0.028, 0.008, 6, 10), pos: [-0.066, 0.198, 0] },
      { geo: new THREE.TorusGeometry(0.028, 0.008, 6, 10), pos: [0.066, 0.198, 0] },
    ]),
    lantern_orb: buildFromParts([
      { geo: new THREE.CylinderGeometry(0.048, 0.062, 0.028, 12), pos: [0, 0.018, 0] },
      { geo: new THREE.SphereGeometry(0.096, 12, 10), pos: [0, 0.125, 0], scale: [0.98, 1.15, 0.98] },
      { geo: new THREE.TorusGeometry(0.092, 0.008, 6, 12), pos: [0, 0.125, 0], rot: [Math.PI / 2, 0, 0] },
      { geo: new THREE.TorusGeometry(0.078, 0.007, 6, 12), pos: [0, 0.185, 0], rot: [Math.PI / 2, 0, 0] },
      { geo: new THREE.TorusGeometry(0.078, 0.007, 6, 12), pos: [0, 0.065, 0], rot: [Math.PI / 2, 0, 0] },
      { geo: new THREE.CylinderGeometry(0.062, 0.048, 0.026, 12), pos: [0, 0.232, 0] },
      { geo: new THREE.ConeGeometry(0.072, 0.042, 8), pos: [0, 0.264, 0] },
    ]),
    talisman_plaque: buildFromParts([
      { geo: new THREE.BoxGeometry(0.16, 0.032, 0.11), pos: [0, 0.016, 0] },
      { geo: new THREE.BoxGeometry(0.11, 0.19, 0.026), pos: [-0.02, 0.122, 0], rot: [-0.10, 0.12, 0] },
      { geo: new THREE.CylinderGeometry(0.044, 0.044, 0.028, 12), pos: [-0.02, 0.155, 0.012], rot: [Math.PI / 2, 0, 0] },
      { geo: new THREE.ConeGeometry(0.038, 0.085, 10), pos: [0.065, 0.075, 0.015] },
      { geo: new THREE.CylinderGeometry(0.014, 0.014, 0.042, 8), pos: [0.065, 0.132, 0.015] },
    ]),
    gift_box: buildFromParts([
      { geo: new THREE.CylinderGeometry(0.115, 0.115, 0.076, 8), pos: [0, 0.038, 0] },
      { geo: new THREE.CylinderGeometry(0.122, 0.122, 0.032, 8), pos: [0, 0.092, 0] },
      { geo: new THREE.CylinderGeometry(0.088, 0.095, 0.048, 8), pos: [0, 0.132, 0] },
      { geo: new THREE.TorusGeometry(0.026, 0.008, 6, 10), pos: [-0.02, 0.166, 0], rot: [0.4, 0, 0.4] },
      { geo: new THREE.TorusGeometry(0.026, 0.008, 6, 10), pos: [0.02, 0.166, 0], rot: [0.4, 0, -0.4] },
    ]),
  };
}

function addLocalPart(bucket, rawGeo, stallMatrix, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const localMat = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
  localMat.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
  const worldMat = new THREE.Matrix4().multiplyMatrices(stallMatrix, localMat);
  pushPart(bucket, rawGeo, worldMat);
}

function buildSingleStallGeometry(stall, stallMatrix, buckets, lanternAnchors) {
  const { wood, stone, roof, cloth, bronze } = buckets;

  // 1. Stepped stone plinth base (anti-primitive layered footing)
  addLocalPart(stone, new THREE.BoxGeometry(3.75, 0.12, 2.55), stallMatrix, 0, 0.06, 0.12);
  addLocalPart(stone, new THREE.BoxGeometry(3.55, 0.08, 2.35), stallMatrix, 0, 0.16, 0.12);
  // Corner stone column bases (chu thu)
  for (const [px, pz] of [[-1.58, -0.88], [1.58, -0.88], [-1.58, 1.12], [1.58, 1.12]]) {
    addLocalPart(stone, new THREE.CylinderGeometry(0.12, 0.15, 0.16, 8), stallMatrix, px, 0.24, pz);
  }

  // 2. Main chamfered timber posts & stepped brackets (dau cung) + crossbeams
  for (const [px, pz] of [[-1.58, -0.88], [1.58, -0.88], [-1.58, 1.12], [1.58, 1.12]]) {
    const h = pz > 0 ? 2.48 : 2.66;
    addLocalPart(wood, new THREE.CylinderGeometry(0.085, 0.095, h, 8), stallMatrix, px, 0.24 + h * 0.5, pz);
    // Bracket corbels (dau cung)
    addLocalPart(wood, new THREE.BoxGeometry(0.28, 0.11, 0.28), stallMatrix, px, 0.24 + h - 0.12, pz);
    addLocalPart(wood, new THREE.BoxGeometry(0.42, 0.09, 0.16), stallMatrix, px, 0.24 + h - 0.02, pz);
    // Bronze collar band
    addLocalPart(bronze, new THREE.CylinderGeometry(0.096, 0.096, 0.06, 8), stallMatrix, px, 0.42, pz);
  }

  // Overhead crossbeams (xa go phan tang)
  addLocalPart(wood, new THREE.BoxGeometry(3.48, 0.14, 0.14), stallMatrix, 0, 2.64, 1.12);
  addLocalPart(wood, new THREE.BoxGeometry(3.48, 0.14, 0.14), stallMatrix, 0, 2.82, -0.88);
  addLocalPart(wood, new THREE.BoxGeometry(0.14, 0.14, 2.30), stallMatrix, -1.58, 2.72, 0.12);
  addLocalPart(wood, new THREE.BoxGeometry(0.14, 0.14, 2.30), stallMatrix, 1.58, 2.72, 0.12);
  // Carved front lintel lattice panel
  addLocalPart(bronze, new THREE.BoxGeometry(2.90, 0.05, 0.06), stallMatrix, 0, 2.48, 1.12);
  for (let kx = -1.2; kx <= 1.21; kx += 0.4) {
    addLocalPart(wood, new THREE.BoxGeometry(0.05, 0.16, 0.05), stallMatrix, kx, 2.55, 1.12);
  }

  // 3. Front serving counter (edge at local z = +1.20 -> world |X| = 7.80, top y = 0.95)
  addLocalPart(wood, new THREE.BoxGeometry(2.96, 0.10, 0.62), stallMatrix, 0, 0.25, 0.96);
  addLocalPart(wood, new THREE.BoxGeometry(2.88, 0.62, 0.54), stallMatrix, 0, 0.58, 0.96);
  // Beveled overhanging counter top (local y = 0.75 -> world y = 0.95)
  addLocalPart(wood, new THREE.BoxGeometry(3.08, 0.08, 0.68), stallMatrix, 0, 0.75, 0.98);
  addLocalPart(bronze, new THREE.BoxGeometry(2.98, 0.03, 0.62), stallMatrix, 0, 0.71, 0.98);
  // Recessed decorative front apron panels
  for (const ax of [-0.92, 0.0, 0.92]) {
    addLocalPart(cloth, new THREE.BoxGeometry(0.72, 0.42, 0.04), stallMatrix, ax, 0.56, 1.23);
    addLocalPart(bronze, new THREE.BoxGeometry(0.76, 0.04, 0.05), stallMatrix, ax, 0.77, 1.23);
  }

  // Counter-top stepped merchandise riser tray (display goods visible from front & camera)
  addLocalPart(wood, new THREE.BoxGeometry(1.48, 0.08, 0.34), stallMatrix, 0.62, 0.83, 0.92);
  addLocalPart(wood, new THREE.BoxGeometry(0.72, 0.07, 0.28), stallMatrix, -0.82, 0.825, 0.96);

  // 4. Tiered back & side display shelves + carved dark-timber backdrop blocking bright rear windows
  addLocalPart(wood, new THREE.BoxGeometry(3.10, 2.38, 0.06), stallMatrix, 0, 1.44, -1.04);
  addLocalPart(bronze, new THREE.BoxGeometry(2.96, 0.05, 0.07), stallMatrix, 0, 2.48, -1.03);
  addLocalPart(cloth, new THREE.BoxGeometry(2.86, 0.42, 0.04), stallMatrix, 0, 1.92, -1.01);
  // Hanging bracket arm for compact wooden price board at (-0.80, 1.80, 0.45)
  addLocalPart(wood, new THREE.BoxGeometry(0.08, 0.56, 0.08), stallMatrix, -0.80, 2.34, 0.45);
  addLocalPart(bronze, new THREE.BoxGeometry(0.98, 0.04, 0.04), stallMatrix, -0.80, 2.13, 0.45);

  addLocalPart(wood, new THREE.BoxGeometry(2.84, 0.08, 0.46), stallMatrix, 0, 0.24, -0.78);
  addLocalPart(wood, new THREE.BoxGeometry(2.84, 0.06, 0.40), stallMatrix, 0, 1.02, -0.78);
  addLocalPart(wood, new THREE.BoxGeometry(2.84, 0.06, 0.36), stallMatrix, 0, 1.62, -0.78);
  addLocalPart(wood, new THREE.BoxGeometry(2.84, 0.10, 0.42), stallMatrix, 0, 2.20, -0.78);
  for (const sx of [-1.36, -0.45, 0.45, 1.36]) {
    addLocalPart(wood, new THREE.BoxGeometry(0.08, 1.98, 0.38), stallMatrix, sx, 1.22, -0.78);
  }
  // Side wing display shelf tucked inward at local +X = +1.12 so goods frame cleanly in left viewport
  addLocalPart(wood, new THREE.BoxGeometry(0.38, 0.06, 1.18), stallMatrix, 1.12, 0.92, 0.10);
  addLocalPart(wood, new THREE.BoxGeometry(0.36, 0.06, 1.18), stallMatrix, 1.12, 1.46, 0.10);
  addLocalPart(wood, new THREE.BoxGeometry(0.07, 1.28, 0.07), stallMatrix, 1.12, 0.84, -0.44);
  addLocalPart(wood, new THREE.BoxGeometry(0.07, 1.28, 0.07), stallMatrix, 1.12, 0.84, 0.64);

  // 5. 6 Distinct Canopy / Roof Styles (Anti-Primitive Blockout)
  const style = stall.roofStyle;
  if (style === 'herb_eaves') {
    // Double-tier curved upturned eaves (phi diem)
    addLocalPart(roof, new THREE.BoxGeometry(4.10, 0.10, 2.65), stallMatrix, 0, 2.94, 0.14, 0.08, 0, 0);
    addLocalPart(roof, new THREE.BoxGeometry(3.30, 0.12, 1.85), stallMatrix, 0, 3.30, 0.05, 0.06, 0, 0);
    // Upturned flying eave corners
    for (const [cx, cz, rz] of [[-2.05, 1.35, -0.34], [2.05, 1.35, 0.34], [-2.05, -1.05, -0.34], [2.05, -1.05, 0.34]]) {
      addLocalPart(roof, new THREE.BoxGeometry(0.62, 0.09, 0.56), stallMatrix, cx, 3.02, cz, 0.08, 0, rz);
    }
    addLocalPart(bronze, new THREE.BoxGeometry(3.45, 0.12, 0.14), stallMatrix, 0, 3.44, 0.02);
    addLocalPart(bronze, new THREE.CylinderGeometry(0.06, 0.12, 0.28, 8), stallMatrix, -1.65, 3.55, 0.02);
    addLocalPart(bronze, new THREE.CylinderGeometry(0.06, 0.12, 0.28, 8), stallMatrix, 1.65, 3.55, 0.02);
  } else if (style === 'carpenter_gable') {
    // Steeply pitched carpenter timber-truss gable roof with exposed rafters
    addLocalPart(roof, new THREE.BoxGeometry(4.15, 0.10, 1.55), stallMatrix, 0, 3.16, 0.72, 0.38, 0, 0);
    addLocalPart(roof, new THREE.BoxGeometry(4.15, 0.10, 1.55), stallMatrix, 0, 3.16, -0.52, -0.38, 0, 0);
    addLocalPart(wood, new THREE.BoxGeometry(4.22, 0.14, 0.18), stallMatrix, 0, 3.46, 0.10);
    for (let rx = -1.6; rx <= 1.61; rx += 0.8) {
      addLocalPart(wood, new THREE.BoxGeometry(0.09, 0.52, 0.12), stallMatrix, rx, 3.12, 0.10);
    }
    addLocalPart(bronze, new THREE.BoxGeometry(0.24, 0.22, 0.24), stallMatrix, 0, 3.58, 0.10);
  } else if (style === 'celadon_pagoda') {
    // Tiered pagoda canopy with celadon-rimmed lower skirt & pointed ridge
    addLocalPart(roof, new THREE.BoxGeometry(4.16, 0.11, 2.74), stallMatrix, 0, 2.95, 0.14, 0.05, 0, 0);
    addLocalPart(cloth, new THREE.BoxGeometry(3.92, 0.14, 0.08), stallMatrix, 0, 2.76, 1.38);
    addLocalPart(roof, new THREE.ConeGeometry(1.75, 0.72, 4), stallMatrix, 0, 3.42, 0.10, 0, Math.PI / 4, 0);
    addLocalPart(bronze, new THREE.CylinderGeometry(0.05, 0.11, 0.34, 8), stallMatrix, 0, 3.88, 0.10);
  } else if (style === 'lantern_awning') {
    // Sloped scalloped cinnabar cloth awning over carved timber rafters
    addLocalPart(wood, new THREE.BoxGeometry(3.95, 0.10, 2.45), stallMatrix, 0, 2.92, 0.16, 0.18, 0, 0);
    addLocalPart(cloth, new THREE.BoxGeometry(3.98, 0.09, 2.52), stallMatrix, 0, 2.98, 0.18, 0.18, 0, 0);
    for (let sx = -1.65; sx <= 1.66; sx += 0.55) {
      addLocalPart(cloth, new THREE.CylinderGeometry(0.26, 0.26, 0.06, 8), stallMatrix, sx, 2.66, 1.38, Math.PI / 2, 0, 0);
      addLocalPart(bronze, new THREE.BoxGeometry(0.08, 0.18, 0.08), stallMatrix, sx, 2.78, 1.36);
    }
    addLocalPart(roof, new THREE.BoxGeometry(3.75, 0.12, 1.20), stallMatrix, 0, 3.16, -0.45, -0.15, 0, 0);
  } else if (style === 'talisman_shrine') {
    // Dark obsidian shrine-eave canopy with talisman banner strips & upturned ridge
    addLocalPart(roof, new THREE.BoxGeometry(4.05, 0.12, 2.58), stallMatrix, 0, 2.96, 0.14, 0.12, 0, 0);
    addLocalPart(roof, new THREE.BoxGeometry(2.90, 0.22, 1.30), stallMatrix, 0, 3.24, 0.02);
    addLocalPart(bronze, new THREE.BoxGeometry(3.30, 0.10, 0.16), stallMatrix, 0, 3.40, 0.02);
    // Hanging talisman strips along front beam
    for (const tx of [-1.25, -0.85, 0.85, 1.25]) {
      addLocalPart(cloth, new THREE.BoxGeometry(0.14, 0.42, 0.03), stallMatrix, tx, 2.38, 1.24);
      addLocalPart(bronze, new THREE.BoxGeometry(0.16, 0.05, 0.04), stallMatrix, tx, 2.59, 1.24);
    }
  } else {
    // Festive tea-pavilion curved awning with bamboo ribs
    addLocalPart(cloth, new THREE.BoxGeometry(4.02, 0.09, 2.56), stallMatrix, 0, 2.94, 0.16, 0.14, 0, 0);
    for (let rx = -1.8; rx <= 1.81; rx += 0.6) {
      addLocalPart(wood, new THREE.CylinderGeometry(0.035, 0.035, 2.66, 6), stallMatrix, rx, 2.90, 0.16, Math.PI / 2 + 0.14, 0, 0);
    }
    addLocalPart(roof, new THREE.BoxGeometry(3.85, 0.14, 0.90), stallMatrix, 0, 3.16, -0.45, -0.18, 0, 0);
    addLocalPart(bronze, new THREE.BoxGeometry(3.96, 0.08, 0.08), stallMatrix, 0, 2.74, 1.40);
  }

  // 6. Hanging lantern world anchors (2 per stall, total 12 instances in 1 InstancedMesh)
  for (const lx of [-1.42, 1.42]) {
    const lPos = new THREE.Vector3(lx, 2.28, 1.32).applyMatrix4(stallMatrix);
    lanternAnchors.push(lPos);
    // Suspension cord & brass cap
    addLocalPart(bronze, new THREE.CylinderGeometry(0.015, 0.015, 0.34, 6), stallMatrix, lx, 2.52, 1.32);
    addLocalPart(cloth, new THREE.CylinderGeometry(0.02, 0.05, 0.18, 6), stallMatrix, lx, 1.98, 1.32);
  }
}

export function buildMarketStalls({
  scene = null,
  scope = null,
  navGrid = null,
  stallSlots = MARKET_STALLS,
} = {}) {
  const marketGroup = new THREE.Group();
  marketGroup.name = 'FengduPhysicalMarket';

  const woodTex = createWoodGrainTexture('#4D2B1D', '#2D170F');
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x7d4632,
    map: woodTex,
    roughness: 0.58,
    metalness: 0.06,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x454f59,
    roughness: 0.82,
    metalness: 0.06,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x1c2530,
    roughness: 0.56,
    metalness: 0.14,
  });
  const clothMat = new THREE.MeshStandardMaterial({
    color: 0x8e2720,
    roughness: 0.72,
    metalness: 0.04,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xc29848,
    roughness: 0.34,
    metalness: 0.78,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffb35c,
    emissive: 0xe8732a,
    emissiveIntensity: 1.45,
    roughness: 0.4,
    metalness: 0.05,
  });
  const shelfGoodsMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.36,
    metalness: 0.14,
    emissive: 0x22160c,
    emissiveIntensity: 0.18,
  });

  const buckets = { wood: [], stone: [], roof: [], cloth: [], bronze: [] };
  const lanternAnchors = [];
  const stallMatrices = [];
  const stalls = [];
  const interactables = [];

  for (let i = 0; i < stallSlots.length; i++) {
    const slot = stallSlots[i];
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, slot.yaw, 0));
    m.compose(
      new THREE.Vector3(slot.slotCenter[0], slot.slotCenter[1], slot.slotCenter[2]),
      q,
      new THREE.Vector3(1, 1, 1)
    );
    stallMatrices.push(m);
    buildSingleStallGeometry(slot, m, buckets, lanternAnchors);
  }

  // Merge static stall geometry across all 6 stalls into 5 draw calls
  const woodMesh = new THREE.Mesh(mergeBucket(buckets.wood), woodMat);
  woodMesh.name = 'MarketStalls_TimberMerged';
  woodMesh.castShadow = true;
  woodMesh.receiveShadow = true;

  const stoneMesh = new THREE.Mesh(mergeBucket(buckets.stone), stoneMat);
  stoneMesh.name = 'MarketStalls_StonePlinthsMerged';
  stoneMesh.receiveShadow = true;

  const roofMesh = new THREE.Mesh(mergeBucket(buckets.roof), roofMat);
  roofMesh.name = 'MarketStalls_RoofsMerged';
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;

  const clothMesh = new THREE.Mesh(mergeBucket(buckets.cloth), clothMat);
  clothMesh.name = 'MarketStalls_ClothTrimMerged';

  const bronzeMesh = new THREE.Mesh(mergeBucket(buckets.bronze), bronzeMat);
  bronzeMesh.name = 'MarketStalls_BronzeMerged';

  marketGroup.add(woodMesh, stoneMesh, roofMesh, clothMesh, bronzeMesh);

  // Hanging lanterns InstancedMesh (1 draw call for all 12 lanterns)
  const lanternGeo = new THREE.SphereGeometry(0.16, 10, 8);
  lanternGeo.scale(0.88, 1.18, 0.88);
  const lanternInstanced = new THREE.InstancedMesh(lanternGeo, lanternMat, Math.max(1, lanternAnchors.length));
  lanternInstanced.name = 'MarketStalls_HangingLanterns';
  const tmpM = new THREE.Matrix4();
  for (let i = 0; i < lanternAnchors.length; i++) {
    tmpM.makeTranslation(lanternAnchors[i].x, lanternAnchors[i].y, lanternAnchors[i].z);
    lanternInstanced.setMatrixAt(i, tmpM);
  }
  lanternInstanced.instanceMatrix.needsUpdate = true;
  marketGroup.add(lanternInstanced);

  // Shared THREE.BatchedMesh for 3D shelf merchandise across all 6 stalls (1 draw call!)
  const prototypes = buildMerchandisePrototypes();
  const protoEntries = Object.entries(prototypes);
  let totalVerts = 0;
  let totalIdx = 0;
  for (const [, g] of protoEntries) {
    totalVerts += g.attributes.position.count;
    totalIdx += g.index ? g.index.count : g.attributes.position.count;
  }

  const maxInstances = stallSlots.length * 10;
  const batchedMesh = new THREE.BatchedMesh(
    maxInstances,
    Math.max(4096, totalVerts * 2),
    Math.max(4096, totalIdx * 2),
    shelfGoodsMat
  );
  batchedMesh.name = 'MarketStalls_BatchedMerchandise';
  batchedMesh.castShadow = false;
  batchedMesh.receiveShadow = true;

  const protoIdMap = new Map();
  for (const [kind, g] of protoEntries) {
    const gid = batchedMesh.addGeometry(g);
    protoIdMap.set(kind, gid);
    g.dispose();
  }

  const boardGeo = new THREE.BoxGeometry(0.94, 0.64, 0.045);

  for (let i = 0; i < stallSlots.length; i++) {
    const slot = stallSlots[i];
    const stallMat = stallMatrices[i];
    const items = listMarketItemsForStall(slot.stallId);

    // Register front counter AABB and back shelf AABB in navGrid while keeping vendorPos walkable
    if (navGrid && typeof navGrid.addStaticObstacleAABB === 'function') {
      if (slot.counterAABB) {
        const aabb = slot.counterAABB;
        navGrid.addStaticObstacleAABB(aabb.minX, aabb.minZ, aabb.maxX, aabb.maxZ, 0, {
          inflate: true,
          radius: 0.25,
        });
      }
      if (slot.backShelfAABB) {
        const bAabb = slot.backShelfAABB;
        navGrid.addStaticObstacleAABB(bAabb.minX, bAabb.minZ, bAabb.maxX, bAabb.maxZ, 0, {
          inflate: true,
          radius: 0.20,
        });
      }
    }

    // Wooden price board with crisp CanvasTexture calligraphy & pricing
    // Positioned at local (-0.80, 1.80, 0.45) so 100% fits cleanly inside left [7%..25%] viewport
    const boardTex = createPriceBoardTexture(slot, items);
    const boardMat = new THREE.MeshStandardMaterial({
      map: boardTex,
      roughness: 0.46,
      metalness: 0.10,
      emissive: 0x1f120b,
      emissiveIntensity: 0.25,
    });
    const priceBoard = new THREE.Mesh(boardGeo, boardMat);
    priceBoard.name = `PriceBoard_${slot.stallId}`;

    const boardLocalPos = new THREE.Vector3(-0.80, 1.80, 0.45).applyMatrix4(stallMat);
    priceBoard.position.copy(boardLocalPos);
    priceBoard.rotation.set(0, slot.yaw + 0.24, 0);
    marketGroup.add(priceBoard);

    // Populate 3D merchandise instances into BatchedMesh on counter riser + side rack + back shelves
    const shelfItemSlots = [];
    const displaySpots = [
      // Counter front riser (4 spots directly visible in FirstPersonStationRig)
      { x: -0.28, y: 0.86, z: 0.96, scale: 1.15 },
      { x: 0.16, y: 0.87, z: 0.92, scale: 1.15 },
      { x: 0.52, y: 0.87, z: 0.92, scale: 1.15 },
      { x: 0.86, y: 0.87, z: 0.92, scale: 1.15 },
      // Side wing rack (2 tiers x 2 spots, tucked inside x = 1.12)
      { x: 1.12, y: 0.95, z: 0.40, scale: 1.12 },
      { x: 1.12, y: 0.95, z: -0.14, scale: 1.12 },
      { x: 1.12, y: 1.49, z: 0.40, scale: 1.08 },
      { x: 1.12, y: 1.49, z: -0.14, scale: 1.08 },
      // Back shelf highlights (2 spots behind vendor)
      { x: -0.62, y: 1.05, z: -0.78, scale: 1.15 },
      { x: 0.62, y: 1.65, z: -0.78, scale: 1.15 },
    ];

    for (let sIdx = 0; sIdx < displaySpots.length && items.length > 0; sIdx++) {
      const item = items[sIdx % items.length] || MARKET_ITEMS[slot.itemIds?.[0]];
      const spot = displaySpots[sIdx];
      const gid = protoIdMap.get(item.meshKind) ?? protoIdMap.get('herb_jar');
      const iid = batchedMesh.addInstance(gid);

      const localM = new THREE.Matrix4();
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (sIdx * 0.55) % Math.PI, 0));
      localM.compose(
        new THREE.Vector3(spot.x, spot.y, spot.z),
        q,
        new THREE.Vector3(spot.scale, spot.scale, spot.scale)
      );
      const worldM = new THREE.Matrix4().multiplyMatrices(stallMat, localM);
      batchedMesh.setMatrixAt(iid, worldM);
      batchedMesh.setColorAt(iid, new THREE.Color(item.tintHex || '#D4A442'));

      shelfItemSlots.push({
        instanceId: iid,
        itemId: item.id,
        baseMatrix: worldM.clone(),
        basePos: new THREE.Vector3().setFromMatrixPosition(worldM),
        baseQuat: new THREE.Quaternion().setFromRotationMatrix(worldM),
        baseScale: spot.scale,
        pulseTimer: 0,
      });
    }

    // Interactable anchor at counter front edge (|X| = 7.8, y = 0.95, 1.2m from customerStand)
    const interactable = new THREE.Object3D();
    interactable.name = `Interact_${slot.stallId}`;
    interactable.position.set(slot.interactAnchor[0], slot.interactAnchor[1], slot.interactAnchor[2]);
    interactable.userData.interactable = {
      id: slot.stallId,
      stallId: slot.stallId,
      label: slot.viName,
      labelKey: slot.nameKey,
      primaryAction: 'open_shop_stall',
      priority: 10,
      anchorOffset: [0, 0.85, 0],
    };
    marketGroup.add(interactable);
    interactables.push(interactable);

    stalls.push({
      ...slot,
      stallMatrix: stallMat,
      priceBoard,
      shelfBatchedMesh: batchedMesh,
      shelfItemSlots,
      interactable,
      vendorAgent: null,
    });
  }

  batchedMesh.computeBoundingBox();
  batchedMesh.computeBoundingSphere();
  marketGroup.add(batchedMesh);

  // Single warm front-key PointLight activated on active stall openStall() to illuminate
  // the 3D shopkeeper, wooden price board, and BatchedMesh shelf goods without extra draw calls.
  const shopCounterLight = new THREE.PointLight(0xffd296, 0.0, 8.5, 1.3);
  shopCounterLight.name = 'MarketShopCounterLight';
  shopCounterLight.castShadow = false;
  shopCounterLight.position.set(0, 2.2, 0);
  marketGroup.add(shopCounterLight);

  if (scene) {
    scene.add(marketGroup);
  }
  if (scope && typeof scope.trackObject3D === 'function') {
    scope.trackObject3D(marketGroup);
  }

  // Exact static draw-call footprint for all 6 stalls:
  // 5 merged stall meshes + 1 lantern InstancedMesh + 6 price boards + 1 BatchedMesh = 13 draw calls (<= 20)
  const drawCallEstimate = 5 + 1 + stallSlots.length + 1;

  return {
    marketGroup,
    batchedMesh,
    lanternInstanced,
    shopCounterLight,
    stalls,
    interactables,
    drawCallEstimate,
  };
}
