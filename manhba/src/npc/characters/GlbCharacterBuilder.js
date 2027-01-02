/**
 * GlbCharacterBuilder
 * Procedural anatomical 3D sculpted character & glTF 2.0 (.glb) binary exporter.
 * Produces contoured multi-part skeletal meshes with 3 PBR material slots,
 * embedded PNG textures (<= 8.50 MB VRAM, <= 3 draw calls), continuous muscular
 * and draped garments, curved lamellar armor, SpringBone chains, and 16/6 morph targets.
 */

import zlib from 'node:zlib';
import * as THREE from '../../../vendor/three/three.module.min.js';
import { getCharacterSpec } from './QuyThanSpecs.js';

// ============================================================================
// Pure-Node PNG Encoder (IHDR + IDAT + IEND with CRC32)
// ============================================================================

const CRC_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    tbl[n] = c >>> 0;
  }
  return tbl;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(typeStr, dataBuf) {
  const len = dataBuf.length;
  const out = Buffer.allocUnsafe(12 + len);
  out.writeUInt32BE(len, 0);
  out.write(typeStr, 4, 4, 'ascii');
  dataBuf.copy(out, 8);
  const crc = crc32(out.subarray(4, 8 + len));
  out.writeUInt32BE(crc, 8 + len);
  return out;
}

function encodePngRGBA(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.allocUnsafe((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    const srcStart = y * stride;
    raw.set(rgba.subarray(srcStart, srcStart + stride), rowStart + 1);
  }
  const compressed = zlib.deflateSync(raw, { level: 6 });

  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ============================================================================
// Color & Deterministic Noise Helpers
// ============================================================================

function hexToRgb(hex) {
  const clean = String(hex || '#808080').replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function clampByte(v) {
  return v < 0 ? 0 : (v > 255 ? 255 : Math.round(v));
}

function lerpRgb(a, b, t) {
  const ct = t < 0 ? 0 : (t > 1 ? 1 : t);
  return [
    a[0] + (b[0] - a[0]) * ct,
    a[1] + (b[1] - a[1]) * ct,
    a[2] + (b[2] - a[2]) * ct,
  ];
}

function hash2D(x, y, seed = 17) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function heightToNormalRGBA(heightBuf, size, strength = 2.4) {
  const rgba = new Uint8Array(size * size * 4);
  const sample = (x, y) => {
    const cx = (x + size) % size;
    const cy = (y + size) % size;
    return heightBuf[cy * size + cx];
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = sample(x - 1, y);
      const hR = sample(x + 1, y);
      const hU = sample(x, y - 1);
      const hD = sample(x, y + 1);
      let nx = (hL - hR) * strength;
      let ny = (hU - hD) * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;
      const idx = (y * size + x) * 4;
      rgba[idx] = clampByte((nx * 0.5 + 0.5) * 255);
      rgba[idx + 1] = clampByte((ny * 0.5 + 0.5) * 255);
      rgba[idx + 2] = clampByte((nz * 0.5 + 0.5) * 255);
      rgba[idx + 3] = 255;
    }
  }
  return rgba;
}

const SEAL_GLYPHS = {
  '天': ['1111111', '0001000', '0111110', '0001000', '0010100', '0100010', '1000001'],
  '下': ['1111111', '0001000', '0001100', '0001010', '0001000', '0001000', '0001000'],
  '太': ['0001000', '1111111', '0001000', '0010100', '0100010', '1001001', '0001000'],
  '平': ['1111111', '0101010', '0011100', '1111111', '0001000', '0001000', '0001000'],
  '一': ['0000000', '0000000', '0000000', '1111111', '0000000', '0000000', '0000000'],
  '见': ['0111110', '0100010', '0101010', '0101010', '0101010', '0010100', '0100011'],
  '生': ['0001000', '0101000', '1111110', '0001000', '0111110', '0001000', '1111111'],
  '财': ['0110010', '0110111', '0110010', '0110110', '0101010', '1010010', '0000110'],
};

function drawSealBanner(rgba, size, bx0, by0, bw, bh, bgRgb, borderRgb, textRgb, textStr) {
  for (let y = by0; y < by0 + bh; y++) {
    for (let x = bx0; x < bx0 + bw; x++) {
      const idx = (y * size + x) * 4;
      const isBorder = x < bx0 + 3 || x >= bx0 + bw - 3 || y < by0 + 3 || y >= by0 + bh - 3;
      const col = isBorder ? borderRgb : bgRgb;
      rgba[idx] = col[0];
      rgba[idx + 1] = col[1];
      rgba[idx + 2] = col[2];
      rgba[idx + 3] = 255;
    }
  }
  const chars = Array.from(textStr || '');
  if (chars.length === 0) return;
  const charAreaH = Math.floor((bh - 16) / chars.length);
  const scaleX = Math.max(2, Math.floor((bw - 16) / 7));
  const scaleY = Math.max(2, Math.floor((charAreaH - 4) / 7));
  const scale = Math.min(scaleX, scaleY);
  const ox = bx0 + Math.floor((bw - 7 * scale) / 2);

  for (let c = 0; c < chars.length; c++) {
    const pattern = SEAL_GLYPHS[chars[c]];
    if (!pattern) continue;
    const oy = by0 + 8 + c * charAreaH + Math.floor((charAreaH - 7 * scale) / 2);
    for (let gy = 0; gy < 7; gy++) {
      const row = pattern[gy];
      for (let gx = 0; gx < 7; gx++) {
        if (row[gx] !== '1') continue;
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            const px = ox + gx * scale + sx;
            const py = oy + gy * scale + sy;
            if (px >= 0 && px < size && py >= 0 && py < size) {
              const idx = (py * size + px) * 4;
              rgba[idx] = textRgb[0];
              rgba[idx + 1] = textRgb[1];
              rgba[idx + 2] = textRgb[2];
              rgba[idx + 3] = 255;
            }
          }
        }
      }
    }
  }
}

// ============================================================================
// Procedural PBR Texture Set Builder (Exact 6.33 MB Budget per Character)
// ============================================================================

export function buildCharacterTextures(spec) {
  const p = spec.palette;
  const skinRgb = hexToRgb(p.skin);
  const subRgb = hexToRgb(p.skinSubsurface);
  const hairRgb = hexToRgb(p.hair);
  const g1Rgb = hexToRgb(p.garmentPrimary);
  const g2Rgb = hexToRgb(p.garmentSecondary);
  const g3Rgb = hexToRgb(p.garmentAccent);
  const metalRgb = hexToRgb(p.metal);
  const em1Rgb = hexToRgb(p.emissivePrimary);
  const em2Rgb = hexToRgb(p.emissiveSecondary);

  const s0 = 512;
  const s0Base = new Uint8Array(s0 * s0 * 4);
  const s0Height = new Float32Array(s0 * s0);
  const isBeast = spec.id === 'niu_tou' || spec.id === 'ma_mian';

  for (let y = 0; y < s0; y++) {
    const v = y / s0;
    for (let x = 0; x < s0; x++) {
      const u = x / s0;
      const idx = (y * s0 + x) * 4;
      const nFine = hash2D(x, y, 11);
      const nStrk = hash2D(Math.floor(x / 2), Math.floor(y / 6), 31);
      let rgb = skinRgb;
      let hVal = 0.5 + (nFine - 0.5) * 0.06;

      if (u < 0.5 && v < 0.5) {
        // Q1: Main skin / smooth directional beast fur + subtle facial shading
        if (isBeast) {
          const furWave = 0.5 + 0.5 * Math.sin(x * 0.42 + Math.sin(y * 0.09) * 1.6);
          const furBlend = furWave * 0.22 + (nFine - 0.5) * 0.08 + (v * 0.14);
          if (spec.id === 'niu_tou') {
            rgb = lerpRgb([38, 34, 32], [23, 20, 19], Math.max(0, Math.min(1, furBlend + 0.25)));
          } else {
            rgb = lerpRgb(skinRgb, subRgb, Math.max(0, Math.min(1, furBlend * 0.75)));
          }
          hVal = 0.5 + (furWave - 0.5) * 0.10 + (nFine - 0.5) * 0.04;
        } else {
          rgb = lerpRgb(skinRgb, subRgb, nFine * 0.05);
          hVal = 0.5 + (nFine - 0.5) * 0.04;
        }

        if (!isBeast) {
          // Humanoid anime face UV zone mapped at u in [0.09..0.41], v in [0.05..0.45]
          const fu = (u - 0.25) / 0.16;
          const fv = (v - 0.05) / 0.40;
          const absFu = Math.abs(fu);

          // Recessed orbital shadow under brow + cheekbone & temple contour
          const eyeDist = Math.hypot((absFu - 0.30) * 1.3, (fv - 0.50) * 3.4);
          if (eyeDist < 0.22) {
            const socketShade = Math.max(0, 1 - eyeDist / 0.22);
            rgb = lerpRgb(rgb, subRgb, socketShade * (spec.id === 'hei_wuchang' ? 0.52 : 0.34));
          }
          const cheekDist = Math.hypot((absFu - 0.46) * 1.8, (fv - 0.64) * 2.6);
          if (cheekDist < 0.30 && spec.id === 'meng_po_v3') {
            const blush = Math.max(0, 1 - cheekDist / 0.30);
            rgb = lerpRgb(rgb, [218, 138, 134], blush * 0.24);
          }
          // Sculpted nose bridge highlight & under-tip philtrum shadow
          if (absFu < 0.05 && fv > 0.48 && fv < 0.68) {
            rgb = lerpRgb(rgb, [245, 246, 250], 0.12 * (1 - absFu / 0.05));
          }
          if (absFu < 0.08 && Math.abs(fv - 0.70) < 0.035) {
            rgb = lerpRgb(rgb, subRgb, 0.28 * (1 - absFu / 0.08));
          }
          // Crisp anime upper/lower lip parting & soft lip tint
          if (absFu < 0.15 && Math.abs(fv - 0.79) < 0.024) {
            const lipCol = spec.id === 'hei_wuchang'
              ? [72, 78, 88]
              : (spec.id === 'bai_wuchang' ? [168, 62, 66] : [182, 102, 102]);
            const lipLine = Math.abs(fv - 0.79) < 0.005 ? 0.85 : 0.52;
            rgb = lerpRgb(rgb, lipCol, lipLine * (1 - absFu / 0.15));
          }
        } else if (spec.id === 'ma_mian') {
          const absFu = Math.abs(u - 0.25);
          if (absFu < 0.018 && v > 0.12 && v < 0.42) {
            rgb = lerpRgb(rgb, hexToRgb(p.blazeSilver || '#D4DCE6'), 0.75);
          }
        }
      } else if (u >= 0.5 && v < 0.5) {
        // Q2: Hair / mane
        const strand = 0.5 + 0.5 * Math.sin(x * 0.65 + nStrk * 2.4);
        rgb = lerpRgb(hairRgb, subRgb, strand * 0.18);
        hVal = 0.4 + strand * 0.35;
      } else if (u < 0.5 && v >= 0.5) {
        // Q3: Inner mouth / tongue (left half u<0.26) & Anime Eye Atlas / dark hooves (u>=0.26)
        if (u < 0.26) {
          const tCol = hexToRgb(p.tongueColor || '#7C2629');
          rgb = lerpRgb([46, 14, 18], tCol, (v - 0.5) * 2.0);
          hVal = 0.45 + nFine * 0.05;
        } else if (!isBeast) {
          // Crisp high-contrast anime eye patch (u in [0.26..0.50], v in [0.50..1.00], v=0.50 is TOP)
          const eu = (u - 0.38) / 0.11;
          const ev = (v - 0.75) / 0.22;
          const rEye = Math.hypot(eu * 1.18, ev * 0.96);
          const archLimit = -0.50 + 0.26 * eu * eu;
          if (ev < archLimit) {
            // Curved upper dark lash arch
            rgb = spec.id === 'bai_wuchang' ? [122, 32, 36] : [14, 16, 22];
          } else if (ev > 0.76 - 0.18 * eu * eu) {
            // Subtle lower lash border
            rgb = [48, 52, 62];
          } else if (rEye < 0.66) {
            const rPupil = Math.hypot(eu * 1.18, ev * 0.96);
            const rCatch1 = Math.hypot((eu + 0.24) * 1.4, (ev + 0.24) * 1.4);
            const rCatch2 = Math.hypot((eu - 0.22) * 1.8, (ev - 0.26) * 1.8);
            if (rCatch1 < 0.18 || rCatch2 < 0.10) {
              rgb = [255, 255, 255];
            } else if (rPupil < 0.28) {
              rgb = [10, 12, 18];
            } else if (rEye > 0.54) {
              // Deep dark iris limbal ring
              rgb = lerpRgb(em1Rgb, [12, 14, 22], 0.72);
            } else {
              // Saturated luminous iris ring
              rgb = lerpRgb(em1Rgb, [220, 236, 245], Math.max(0, (ev + 0.1) * 0.35));
            }
          } else if (ev < archLimit + 0.20) {
            rgb = [212, 218, 228]; // soft upper eyelid shadow on sclera
          } else {
            rgb = [242, 244, 248]; // clean crisp sclera
          }
          hVal = 0.55;
        } else {
          rgb = [20, 24, 32];
          hVal = 0.55 + nFine * 0.1;
        }
      } else {
        // Q4: Scarred bull horns / bamboo staff / dark hide accents
        const ring = 0.5 + 0.5 * Math.sin(y * 0.30 + nFine * 1.5);
        if (spec.id === 'niu_tou') {
          const tipFade = Math.max(0, (v - 0.72) / 0.28);
          rgb = lerpRgb([24, 21, 19], [96, 86, 74], ring * 0.42 + tipFade * 0.48);
          hVal = 0.3 + ring * 0.55;
        } else if (spec.id === 'bai_wuchang') {
          const node = Math.abs(((v - 0.5) * 8) % 1 - 0.5) < 0.08 ? 0.3 : 0.7;
          rgb = lerpRgb([196, 190, 174], [232, 228, 218], node);
          hVal = node * 0.6;
        } else {
          rgb = lerpRgb(skinRgb, subRgb, 0.28 + ring * 0.15);
          hVal = 0.5 + (nFine - 0.5) * 0.08;
        }
      }

      s0Base[idx] = clampByte(rgb[0]);
      s0Base[idx + 1] = clampByte(rgb[1]);
      s0Base[idx + 2] = clampByte(rgb[2]);
      s0Base[idx + 3] = 255;
      s0Height[y * s0 + x] = hVal;
    }
  }
  const s0Normal = heightToNormalRGBA(s0Height, s0, isBeast ? 1.5 : 1.3);

  const ormSize = 256;
  const s0Orm = new Uint8Array(ormSize * ormSize * 4);
  for (let y = 0; y < ormSize; y++) {
    const v = y / ormSize;
    for (let x = 0; x < ormSize; x++) {
      const u = x / ormSize;
      const idx = (y * ormSize + x) * 4;
      const ao = u < 0.5 && v >= 0.5 ? 205 : 246;
      const rough = Math.round((p.skinRoughness || 0.56) * 255);
      s0Orm[idx] = ao;
      s0Orm[idx + 1] = rough;
      s0Orm[idx + 2] = 0;
      s0Orm[idx + 3] = 255;
    }
  }

  const s1 = 512;
  const s1Base = new Uint8Array(s1 * s1 * 4);
  const s1Height = new Float32Array(s1 * s1);
  for (let y = 0; y < s1; y++) {
    const v = y / s1;
    for (let x = 0; x < s1; x++) {
      const u = x / s1;
      const idx = (y * s1 + x) * 4;
      const n = hash2D(x, y, 59);
      const weave = (((x ^ y) & 1) === 0 ? 0.015 : -0.015) + (n - 0.5) * 0.025;
      let rgb = g1Rgb;
      let hVal = 0.5 + weave + (n - 0.5) * 0.04;

      if (u < 0.5 && v < 0.5) {
        // Q1: Primary brocade / silk + subtle hem border accent
        const hemGrad = Math.max(0, (v - 0.38) / 0.12);
        rgb = lerpRgb(g1Rgb, g3Rgb, hemGrad * 0.48 + weave * 0.35);
      } else if (u >= 0.5 && v < 0.5) {
        // Q2: Secondary collar / trim / sash
        const stripe = Math.sin(u * Math.PI * 18) > 0.78 ? 0.45 : 0.0;
        rgb = lerpRgb(g2Rgb, g3Rgb, stripe + weave * 0.28);
      } else if (u < 0.5 && v >= 0.5) {
        // Q3: Forged iron lamellar scale plates with bright rivets
        const plateX = (x % 28) / 28;
        const plateY = (y % 20) / 20;
        const seam = plateX < 0.12 || plateY < 0.15;
        const rivet = Math.hypot(plateX - 0.5, plateY - 0.38) < 0.11;
        if (seam) {
          rgb = lerpRgb(metalRgb, [14, 16, 22], 0.65);
          hVal = 0.18;
        } else if (rivet) {
          rgb = lerpRgb(metalRgb, [215, 220, 230], 0.45);
          hVal = 0.90;
        } else {
          rgb = lerpRgb(metalRgb, [120, 128, 142], n * 0.26);
          hVal = 0.58 + n * 0.14;
        }
      } else {
        // Q4: Antique bronze / gold trim / leather / agarwood
        const trimCol = spec.id === 'meng_po_v3'
          ? hexToRgb(p.ladleWood || '#4E3224')
          : hexToRgb(p.bronzeRing || p.garmentAccent || '#B28848');
        const grain = 0.5 + 0.5 * Math.sin(y * 0.32 + n * 2.1);
        rgb = lerpRgb(trimCol, [235, 210, 160], grain * 0.24);
        hVal = 0.48 + grain * 0.28;
      }

      s1Base[idx] = clampByte(rgb[0]);
      s1Base[idx + 1] = clampByte(rgb[1]);
      s1Base[idx + 2] = clampByte(rgb[2]);
      s1Base[idx + 3] = 255;
      s1Height[y * s1 + x] = hVal;
    }
  }
  const s1Normal = heightToNormalRGBA(s1Height, s1, 1.6);

  const s1Orm = new Uint8Array(ormSize * ormSize * 4);
  for (let y = 0; y < ormSize; y++) {
    const v = y / ormSize;
    for (let x = 0; x < ormSize; x++) {
      const u = x / ormSize;
      const idx = (y * ormSize + x) * 4;
      let rough = p.garmentRoughness || 0.56;
      let metalness = 0.04;
      if (u < 0.5 && v >= 0.5) {
        rough = p.metalRoughness || 0.34;
        metalness = p.metalness ?? 0.84;
      } else if (u >= 0.5 && v >= 0.5) {
        rough = spec.id === 'meng_po_v3' ? 0.50 : 0.30;
        metalness = spec.id === 'meng_po_v3' ? 0.08 : 0.78;
      }
      s1Orm[idx] = 242;
      s1Orm[idx + 1] = clampByte(rough * 255);
      s1Orm[idx + 2] = clampByte(metalness * 255);
      s1Orm[idx + 3] = 255;
    }
  }

  const s2 = 256;
  const s2Base = new Uint8Array(s2 * s2 * 4);
  for (let y = 0; y < s2; y++) {
    const v = y / s2;
    for (let x = 0; x < s2; x++) {
      const u = x / s2;
      const idx = (y * s2 + x) * 4;
      const n = hash2D(x, y, 97);
      let rgb = em1Rgb;
      if (u < 0.5 && v < 0.5) {
        const dist = Math.hypot((u - 0.25) * 4, (v - 0.25) * 4);
        rgb = lerpRgb(em1Rgb, [220, 226, 232], Math.max(0, 0.25 - dist * 0.3));
      } else if (u >= 0.5 && v < 0.5) {
        rgb = lerpRgb(em2Rgb, em1Rgb, n * 0.18);
      } else {
        rgb = lerpRgb(g1Rgb, em2Rgb, 0.25);
      }
      s2Base[idx] = clampByte(rgb[0]);
      s2Base[idx + 1] = clampByte(rgb[1]);
      s2Base[idx + 2] = clampByte(rgb[2]);
      s2Base[idx + 3] = 255;
    }
  }

  if (spec.hatText) {
    const bannerBg = spec.id === 'hei_wuchang' ? [18, 22, 28] : [238, 234, 225];
    const borderCol = spec.id === 'hei_wuchang' ? [140, 148, 162] : [176, 38, 34];
    const textCol = hexToRgb(p.sealTextColor || p.emissivePrimary);
    drawSealBanner(s2Base, s2, 16, 132, 224, 116, bannerBg, borderCol, textCol, spec.hatText);
  } else if (spec.id === 'meng_po_v3') {
    const jadeCol = hexToRgb(p.jadeColor || '#5FA89B');
    drawSealBanner(s2Base, s2, 16, 132, 224, 116, jadeCol, [180, 220, 212], [220, 244, 238], '');
  } else {
    const runeBg = hexToRgb(p.metal || '#24282E');
    drawSealBanner(s2Base, s2, 16, 132, 224, 116, runeBg, em1Rgb, em1Rgb, '');
  }

  return {
    slot0: {
      basePng: encodePngRGBA(s0, s0, s0Base),
      normalPng: encodePngRGBA(s0, s0, s0Normal),
      ormPng: encodePngRGBA(ormSize, ormSize, s0Orm),
      dims: { base: [s0, s0], normal: [s0, s0], orm: [ormSize, ormSize] },
    },
    slot1: {
      basePng: encodePngRGBA(s1, s1, s1Base),
      normalPng: encodePngRGBA(s1, s1, s1Normal),
      ormPng: encodePngRGBA(ormSize, ormSize, s1Orm),
      dims: { base: [s1, s1], normal: [s1, s1], orm: [ormSize, ormSize] },
    },
    slot2: {
      basePng: encodePngRGBA(s2, s2, s2Base),
      dims: { base: [s2, s2] },
    },
  };
}

// ============================================================================
// Skeleton Rig Construction (+Y Up, +Z Forward, +X Left, 1 unit = 1 m)
// ============================================================================

function buildCharacterSkeleton(spec) {
  const joints = [];
  const byName = Object.create(null);

  const addBone = (name, parentName, x, y, z) => {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.set(x, y, z);
    const parent = parentName ? byName[parentName] : null;
    if (parent) parent.add(bone);
    joints.push(bone);
    byName[name] = bone;
    return bone;
  };

  const pelY = spec.pelvisHeight;
  const spineH = (spec.bodyHeight - pelY - spec.neckLength - 0.22) / 3.80;
  const shHalf = spec.shoulderWidth * 0.5;
  const clavX = Math.max(0.055, shHalf * 0.34);
  const upperX = shHalf - clavX;
  const armRad = (spec.armPoseAngleDeg * Math.PI) / 180;
  const upperLen = spec.armLength * 0.49;
  const lowerLen = spec.armLength * 0.51;
  const hipHalf = Math.max(0.088, spec.hipWidth * 0.28);
  const thighLen = spec.legLength * 0.46;
  const calfLen = spec.legLength * 0.46;
  const footDrop = Math.max(0.045, pelY - 0.06 - thighLen - calfLen);

  addBone('root', null, 0, 0, 0);
  addBone('pelvis', 'root', 0, pelY, 0);
  addBone('spine_01', 'pelvis', 0, spineH * 0.72, 0);
  addBone('spine_02', 'spine_01', 0, spineH * 1.05, 0);
  addBone('spine_03', 'spine_02', 0, spineH * 1.23, 0);
  addBone('neck_01', 'spine_03', 0, spineH * 0.80, 0);
  addBone('neck_02', 'neck_01', 0, spec.neckLength * 0.45, 0);
  addBone('head', 'neck_02', 0, spec.neckLength * 0.45 + 0.02, 0);

  for (const side of ['l', 'r']) {
    const sx = side === 'l' ? 1 : -1;
    addBone(`clavicle_${side}`, 'spine_03', sx * clavX, spineH * 0.62, 0);
    addBone(`upperarm_${side}`, `clavicle_${side}`, sx * upperX, 0, 0);
    addBone(
      `lowerarm_${side}`,
      `upperarm_${side}`,
      sx * Math.sin(armRad) * upperLen,
      -Math.cos(armRad) * upperLen,
      0
    );
    addBone(
      `hand_${side}`,
      `lowerarm_${side}`,
      sx * Math.sin(armRad * 0.85) * lowerLen,
      -Math.cos(armRad * 0.85) * lowerLen,
      0.015
    );
    addBone(`socket_prop_${side}`, `hand_${side}`, 0, -0.050, 0.020);

    const fs = spec.fingerScale;
    addBone(`thumb_01_${side}`, `hand_${side}`, sx * 0.016 * fs, -0.022 * fs, 0.026 * fs);
    addBone(`thumb_02_${side}`, `thumb_01_${side}`, sx * 0.008 * fs, -0.020 * fs, 0.016 * fs);
    addBone(`index_01_${side}`, `hand_${side}`, sx * 0.014 * fs, -0.064 * fs, 0.014 * fs);
    addBone(`index_02_${side}`, `index_01_${side}`, sx * 0.006 * fs, -0.032 * fs, 0.005 * fs);
    addBone(`fingers_grp_01_${side}`, `hand_${side}`, sx * 0.003 * fs, -0.066 * fs, -0.005 * fs);
    addBone(`fingers_grp_02_${side}`, `fingers_grp_01_${side}`, sx * 0.003 * fs, -0.034 * fs, 0.0);
  }

  for (const side of ['l', 'r']) {
    const sx = side === 'l' ? 1 : -1;
    addBone(`thigh_${side}`, 'pelvis', sx * hipHalf, -0.06, 0);
    addBone(`calf_${side}`, `thigh_${side}`, 0, -thighLen, 0);
    addBone(`foot_${side}`, `calf_${side}`, 0, -calfLen, 0);
    addBone(`ball_${side}`, `foot_${side}`, 0, -footDrop * 0.78, 0.13);
  }

  const extraSet = new Set(spec.extraBones || []);
  if (extraSet.has('jaw')) {
    addBone('jaw', 'head', 0, 0.022, 0.045);
  }
  if (extraSet.has('eye_l')) addBone('eye_l', 'head', 0.034, 0.095, 0.082);
  if (extraSet.has('eye_r')) addBone('eye_r', 'head', -0.034, 0.095, 0.082);

  if (extraSet.has('tongue_01')) {
    addBone('tongue_01', 'head', 0, 0.030, 0.032);
    addBone('tongue_02', 'tongue_01', 0, -0.005, 0.016);
    addBone('tongue_03', 'tongue_02', 0, -0.006, 0.014);
  }

  if (extraSet.has('ear_animal_l_01')) {
    const isBull = spec.id === 'niu_tou';
    const ex = isBull ? 0.135 : 0.062;
    const ey = isBull ? 0.13 : 0.21;
    const ez = isBull ? 0.01 : -0.01;
    addBone('ear_animal_l_01', 'head', ex, ey, ez);
    addBone('ear_animal_l_02', 'ear_animal_l_01', isBull ? 0.08 : 0.015, isBull ? -0.01 : 0.06, 0.01);
    addBone('ear_animal_r_01', 'head', -ex, ey, ez);
    addBone('ear_animal_r_02', 'ear_animal_r_01', isBull ? -0.08 : -0.015, isBull ? -0.01 : 0.06, 0.01);
  }

  if (extraSet.has('hair_front_l_01')) addBone('hair_front_l_01', 'head', 0.072, 0.09, 0.052);
  if (extraSet.has('hair_front_r_01')) addBone('hair_front_r_01', 'head', -0.072, 0.09, 0.052);

  if (extraSet.has('hair_back_01')) {
    addBone('hair_back_01', 'head', 0, 0.06, -0.092);
    if (extraSet.has('hair_back_02')) addBone('hair_back_02', 'hair_back_01', 0, -0.18, -0.02);
    if (extraSet.has('hair_back_03')) addBone('hair_back_03', 'hair_back_02', 0, -0.22, -0.015);
  }

  if (extraSet.has('hair_back_ribbon_l_01')) {
    addBone('hair_back_ribbon_l_01', 'head', 0.06, 0.22, -0.075);
    addBone('hair_back_ribbon_l_02', 'hair_back_ribbon_l_01', 0.02, -0.24, -0.025);
    addBone('hair_back_ribbon_l_03', 'hair_back_ribbon_l_02', 0.01, -0.26, -0.02);
    addBone('hair_back_ribbon_r_01', 'head', -0.06, 0.22, -0.075);
    addBone('hair_back_ribbon_r_02', 'hair_back_ribbon_r_01', -0.02, -0.24, -0.025);
    addBone('hair_back_ribbon_r_03', 'hair_back_ribbon_r_02', -0.01, -0.26, -0.02);
  }

  if (extraSet.has('mane_01')) {
    addBone('mane_01', 'head', 0, 0.14, -0.09);
    addBone('mane_02', 'mane_01', 0, -0.13, -0.05);
    if (extraSet.has('mane_03')) addBone('mane_03', 'mane_02', 0, -0.15, -0.04);
    if (extraSet.has('mane_04')) addBone('mane_04', 'mane_03', 0, -0.15, -0.03);
  }

  for (const side of ['l', 'r']) {
    const sx = side === 'l' ? 1 : -1;
    if (extraSet.has(`sleeve_drape_${side}_01`)) {
      addBone(`sleeve_drape_${side}_01`, `lowerarm_${side}`, sx * 0.04, -0.11, -0.03);
      addBone(`sleeve_drape_${side}_02`, `sleeve_drape_${side}_01`, sx * 0.015, -0.14, -0.02);
    }
  }

  if (extraSet.has('robe_front_01')) {
    addBone('robe_front_01', 'pelvis', 0, -0.06, 0.11);
    if (extraSet.has('robe_front_02')) addBone('robe_front_02', 'robe_front_01', 0, -0.30, 0.02);
  }
  if (extraSet.has('robe_back_01')) {
    addBone('robe_back_01', 'pelvis', 0, -0.06, -0.12);
    if (extraSet.has('robe_back_02')) addBone('robe_back_02', 'robe_back_01', 0, -0.30, -0.03);
    if (extraSet.has('robe_back_03')) addBone('robe_back_03', 'robe_back_02', 0, -0.30, -0.04);
  }
  if (extraSet.has('robe_side_l_01')) {
    addBone('robe_side_l_01', 'pelvis', hipHalf + 0.05, -0.06, 0);
    if (extraSet.has('robe_side_l_02')) addBone('robe_side_l_02', 'robe_side_l_01', 0.03, -0.28, 0);
  }
  if (extraSet.has('robe_side_r_01')) {
    addBone('robe_side_r_01', 'pelvis', -(hipHalf + 0.05), -0.06, 0);
    if (extraSet.has('robe_side_r_02')) addBone('robe_side_r_02', 'robe_side_r_01', -0.03, -0.28, 0);
  }
  if (extraSet.has('robe_side_chain_r_01')) {
    addBone('robe_side_chain_r_01', 'pelvis', -(hipHalf + 0.09), -0.04, 0.04);
    addBone('robe_side_chain_r_02', 'robe_side_chain_r_01', -0.01, -0.24, 0.01);
    addBone('robe_side_chain_r_03', 'robe_side_chain_r_02', -0.01, -0.24, 0.0);
  }

  joints[0].updateMatrixWorld(true);
  const worldPos = Object.create(null);
  const indexOf = Object.create(null);
  for (let i = 0; i < joints.length; i++) {
    indexOf[joints[i].name] = i;
    worldPos[joints[i].name] = joints[i].getWorldPosition(new THREE.Vector3());
  }

  return { joints, byName, indexOf, worldPos };
}

// ============================================================================
// Geometry Sculpting Bucket + Morph Accumulator
// ============================================================================

class SkinnedBucket {
  constructor(morphNames = []) {
    this.positions = [];
    this.normals = [];
    this.uvs = [];
    this.joints = [];
    this.weights = [];
    this.indices = [];
    this.morphCount = morphNames.length;
    this.morphDeltas = morphNames.map(() => []);
  }

  get vertexCount() {
    return this.positions.length / 3;
  }

  addVertex(x, y, z, nx, ny, nz, u, v, j0, w0, j1 = 0, w1 = 0, j2 = 0, w2 = 0, j3 = 0, w3 = 0, morphVecs = null) {
    const idx = this.vertexCount;
    this.positions.push(x, y, z);
    const nLen = Math.hypot(nx, ny, nz) || 1;
    this.normals.push(nx / nLen, ny / nLen, nz / nLen);
    this.uvs.push(u, v);

    const wSum = w0 + w1 + w2 + w3 || 1;
    this.joints.push(j0, j1, j2, j3);
    this.weights.push(w0 / wSum, w1 / wSum, w2 / wSum, w3 / wSum);

    for (let m = 0; m < this.morphCount; m++) {
      const md = morphVecs && morphVecs[m];
      if (md) {
        this.morphDeltas[m].push(md[0], md[1], md[2]);
      } else {
        this.morphDeltas[m].push(0, 0, 0);
      }
    }
    return idx;
  }

  addTri(a, b, c) {
    this.indices.push(a, b, c);
  }

  addQuad(a, b, c, d) {
    this.indices.push(a, b, c, a, c, d);
  }
}

function uvMap(rect, uNorm, vNorm) {
  return [
    rect[0] + (rect[2] - rect[0]) * uNorm,
    rect[1] + (rect[3] - rect[1]) * vNorm,
  ];
}

function subdivideRings(rings, subSteps = 3) {
  if (subSteps <= 1 || rings.length < 2) return rings;
  const out = [];
  const segCount = rings[0].pts.length;
  for (let r = 0; r < rings.length - 1; r++) {
    const rA = rings[r];
    const rB = rings[r + 1];
    out.push(rA);
    for (let s = 1; s < subSteps; s++) {
      const t = s / subSteps;
      const pts = [];
      for (let i = 0; i < segCount; i++) {
        const a = rA.pts[i];
        const b = rB.pts[i];
        const pt = [
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t,
          a[2] + (b[2] - a[2]) * t,
        ];
        if (a[7] !== undefined && b[7] !== undefined) {
          pt[3] = undefined;
          pt[4] = undefined;
          pt[5] = undefined;
          pt[6] = null;
          pt[7] = a[7] + (b[7] - a[7]) * t;
          pt[8] = a[8] + (b[8] - a[8]) * t;
        }
        pts.push(pt);
      }
      const wA = rA.w0 ?? 1;
      const wB = rB.w0 ?? 1;
      out.push({
        j0: t < 0.5 ? rA.j0 : rB.j0,
        j1: t < 0.5 ? rA.j1 : rB.j1,
        w0: wA + (wB - wA) * t,
        w1: (rA.w1 ?? 0) + ((rB.w1 ?? 0) - (rA.w1 ?? 0)) * t,
        pts,
      });
    }
  }
  out.push(rings[rings.length - 1]);
  return out;
}

function addLoftedTube(bucket, rawRings, uvRect, boneIndex, boneIndex2 = 0, closedStart = false, closedEnd = false, subSteps = 4) {
  const rings = subdivideRings(rawRings, subSteps);
  const ringCount = rings.length;
  if (ringCount < 2) return;
  const segCount = rings[0].pts.length;
  const baseV = bucket.vertexCount;

  for (let r = 0; r < ringCount; r++) {
    const ring = rings[r];
    const vFrac = r / (ringCount - 1);
    const w0 = ring.w0 ?? 1;
    const w1 = ring.w1 ?? 0;
    const j0 = ring.j0 ?? boneIndex;
    const j1 = ring.j1 ?? boneIndex2;

    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let s = 0; s < segCount; s++) {
      cx += ring.pts[s][0];
      cy += ring.pts[s][1];
      cz += ring.pts[s][2];
    }
    cx /= segCount;
    cy /= segCount;
    cz /= segCount;

    for (let s = 0; s <= segCount; s++) {
      const p = ring.pts[s % segCount];
      const uFrac = s / segCount;
      const [u, v] = (p[7] !== undefined && p[8] !== undefined)
        ? [p[7], p[8]]
        : uvMap(uvRect, uFrac, vFrac);
      const nx = p[3] ?? (p[0] - cx);
      const ny = p[4] ?? (p[1] - cy);
      const nz = p[5] ?? (p[2] - cz);
      const mv = p[6] || null;
      bucket.addVertex(p[0], p[1], p[2], nx, ny, nz, u, v, j0, w0, j1, w1, 0, 0, 0, 0, mv);
    }
  }

  const stride = segCount + 1;
  for (let r = 0; r < ringCount - 1; r++) {
    for (let s = 0; s < segCount; s++) {
      const a = baseV + r * stride + s;
      const b = baseV + r * stride + s + 1;
      const c = baseV + (r + 1) * stride + s + 1;
      const d = baseV + (r + 1) * stride + s;
      bucket.addQuad(a, d, c, b);
    }
  }

  if (closedStart) {
    const r0 = rings[0];
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let s = 0; s < segCount; s++) {
      cx += r0.pts[s][0];
      cy += r0.pts[s][1];
      cz += r0.pts[s][2];
    }
    cx /= segCount;
    cy /= segCount;
    cz /= segCount;
    const [u, v] = uvMap(uvRect, 0.5, 0);
    const cIdx = bucket.addVertex(cx, cy, cz, 0, -1, 0, u, v, r0.j0 ?? boneIndex, r0.w0 ?? 1, r0.j1 ?? boneIndex2, r0.w1 ?? 0);
    for (let s = 0; s < segCount; s++) {
      bucket.addTri(cIdx, baseV + s, baseV + s + 1);
    }
  }

  if (closedEnd) {
    const rLast = rings[ringCount - 1];
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let s = 0; s < segCount; s++) {
      cx += rLast.pts[s][0];
      cy += rLast.pts[s][1];
      cz += rLast.pts[s][2];
    }
    cx /= segCount;
    cy /= segCount;
    cz /= segCount;
    const [u, v] = uvMap(uvRect, 0.5, 1);
    const cIdx = bucket.addVertex(cx, cy, cz, 0, 1, 0, u, v, rLast.j0 ?? boneIndex, rLast.w0 ?? 1, rLast.j1 ?? boneIndex2, rLast.w1 ?? 0);
    const lastOffset = baseV + (ringCount - 1) * stride;
    for (let s = 0; s < segCount; s++) {
      bucket.addTri(cIdx, lastOffset + s + 1, lastOffset + s);
    }
  }
}

function makeEllipseRing(cx, cy, cz, rx, rz, segs, tiltX = 0, pinchBack = 0, pinchFront = 0, pleatAmp = 0, pleatFreq = 8) {
  const pts = [];
  for (let i = 0; i < segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);
    const pleat = pleatAmp !== 0 ? 1 + pleatAmp * Math.sin(ang * pleatFreq) : 1;
    let localZ = cosA * rz * pleat;
    if (cosA > 0 && pinchFront !== 0) localZ *= (1 - pinchFront * cosA);
    if (cosA < 0 && pinchBack !== 0) localZ *= (1 + pinchBack * cosA);
    const x = cx + sinA * rx * pleat;
    const y = cy + cosA * tiltX;
    const z = cz + localZ;
    pts.push([x, y, z, sinA / Math.max(0.01, rx), 0, cosA / Math.max(0.01, rz)]);
  }
  return pts;
}

function addTorusRing(bucket, cx, cy, cz, majorR, minorR, segsMajor, segsMinor, j0, uvRect, rotX = 0, rotY = 0, rotZ = 0, j1 = 0, w1 = 0) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, rotZ, 'YXZ'));
  const pVec = new THREE.Vector3();
  const nVec = new THREE.Vector3();
  const baseV = bucket.vertexCount;
  const w0 = 1 - w1;

  for (let i = 0; i <= segsMajor; i++) {
    const uFrac = i / segsMajor;
    const theta = uFrac * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    for (let j = 0; j <= segsMinor; j++) {
      const vFrac = j / segsMinor;
      const phi = vFrac * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const lx = (majorR + minorR * cosP) * cosT;
      const ly = minorR * sinP;
      const lz = (majorR + minorR * cosP) * sinT;
      const lnx = cosP * cosT;
      const lny = sinP;
      const lnz = cosP * sinT;

      pVec.set(lx, ly, lz).applyQuaternion(q);
      nVec.set(lnx, lny, lnz).applyQuaternion(q);
      const [u, v] = uvMap(uvRect, uFrac, vFrac);
      bucket.addVertex(cx + pVec.x, cy + pVec.y, cz + pVec.z, nVec.x, nVec.y, nVec.z, u, v, j0, w0, j1, w1);
    }
  }

  const stride = segsMinor + 1;
  for (let i = 0; i < segsMajor; i++) {
    for (let j = 0; j < segsMinor; j++) {
      const a = baseV + i * stride + j;
      const b = baseV + (i + 1) * stride + j;
      const c = baseV + (i + 1) * stride + j + 1;
      const d = baseV + i * stride + j + 1;
      bucket.addQuad(a, b, c, d);
    }
  }
}

function addCurvedArmorPlate(bucket, cx, cy, cz, rx, ry, rz, arcStart, arcEnd, thick, j0, uvRect, tiltZ = 0, tiltX = 0, j1 = 0, w1 = 0) {
  const segU = 8;
  const segV = 4;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, 0, tiltZ, 'YXZ'));
  const pVec = new THREE.Vector3();
  const nVec = new THREE.Vector3();
  const w0 = 1 - w1;
  const layers = [1.0, 1.0 - thick];
  const baseIndices = [];

  for (let layer = 0; layer < 2; layer++) {
    const rScale = layers[layer];
    const startV = bucket.vertexCount;
    baseIndices.push(startV);
    for (let iv = 0; iv <= segV; iv++) {
      const vf = iv / segV;
      const phi = (vf - 0.15) * 1.15;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      for (let iu = 0; iu <= segU; iu++) {
        const uf = iu / segU;
        const ang = arcStart + (arcEnd - arcStart) * uf;
        const lx = Math.sin(ang) * rx * cosP * rScale;
        const ly = -sinP * ry;
        const lz = Math.cos(ang) * rz * cosP * rScale;
        pVec.set(lx, ly, lz).applyQuaternion(q);
        nVec.set(Math.sin(ang), -sinP * 0.5, Math.cos(ang)).applyQuaternion(q).multiplyScalar(layer === 0 ? 1 : -1);
        const [u, v] = uvMap(uvRect, uf, vf);
        bucket.addVertex(cx + pVec.x, cy + pVec.y, cz + pVec.z, nVec.x, nVec.y, nVec.z, u, v, j0, w0, j1, w1);
      }
    }
    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = startV + iv * stride + iu;
        const b = startV + iv * stride + iu + 1;
        const c = startV + (iv + 1) * stride + iu + 1;
        const d = startV + (iv + 1) * stride + iu;
        if (layer === 0) bucket.addQuad(a, d, c, b);
        else bucket.addQuad(a, b, c, d);
      }
    }
  }
}

function addBoxPart(bucket, cx, cy, cz, sx, sy, sz, j0, uvRect, rotY = 0, rotX = 0, j1 = 0, w1 = 0, rotZ = 0) {
  const hx = sx * 0.5;
  const hy = sy * 0.5;
  const hz = sz * 0.5;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, rotZ, 'YXZ'));
  const vPos = new THREE.Vector3();
  const vNrm = new THREE.Vector3();
  const faces = [
    { n: [0, 0, 1], c: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
    { n: [0, 0, -1], c: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
    { n: [1, 0, 0], c: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
    { n: [-1, 0, 0], c: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] },
    { n: [0, 1, 0], c: [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]] },
    { n: [0, -1, 0], c: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]] },
  ];
  const w0 = 1 - w1;
  for (const face of faces) {
    vNrm.set(face.n[0], face.n[1], face.n[2]).applyQuaternion(q);
    const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const idxs = [];
    for (let i = 0; i < 4; i++) {
      const pt = face.c[i];
      vPos.set(pt[0], pt[1], pt[2]).applyQuaternion(q);
      const [u, v] = uvMap(uvRect, uvs[i][0], uvs[i][1]);
      idxs.push(bucket.addVertex(cx + vPos.x, cy + vPos.y, cz + vPos.z, vNrm.x, vNrm.y, vNrm.z, u, v, j0, w0, j1, w1));
    }
    bucket.addQuad(idxs[0], idxs[1], idxs[2], idxs[3]);
  }
}

function addSpherePart(bucket, cx, cy, cz, rx, ry, rz, segsU, segsV, j0, uvRect, j1 = 0, w1 = 0, morphFn = null) {
  const baseV = bucket.vertexCount;
  const w0 = 1 - w1;
  for (let iv = 0; iv <= segsV; iv++) {
    const vf = iv / segsV;
    const phi = vf * Math.PI;
    const sinP = Math.sin(phi);
    const cosP = Math.cos(phi);
    for (let iu = 0; iu <= segsU; iu++) {
      const uf = iu / segsU;
      const theta = uf * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const nx = sinP * sinT;
      const ny = cosP;
      const nz = sinP * cosT;
      const px = cx + nx * rx;
      const py = cy + ny * ry;
      const pz = cz + nz * rz;
      const [u, v] = uvMap(uvRect, uf, vf);
      const mv = morphFn ? morphFn(nx, ny, nz, px, py, pz) : null;
      bucket.addVertex(px, py, pz, nx / rx, ny / ry, nz / rz, u, v, j0, w0, j1, w1, 0, 0, 0, 0, mv);
    }
  }
  const stride = segsU + 1;
  for (let iv = 0; iv < segsV; iv++) {
    for (let iu = 0; iu < segsU; iu++) {
      const a = baseV + iv * stride + iu;
      const b = baseV + iv * stride + iu + 1;
      const c = baseV + (iv + 1) * stride + iu + 1;
      const d = baseV + (iv + 1) * stride + iu;
      bucket.addQuad(a, b, c, d);
    }
  }
}

// ============================================================================
// Quad-Cage + Catmull-Clark Subdivision Surface Sculptor
// ============================================================================

function createClosedGridCage(rings) {
  // rings: array of { j0, j1, w0, w1, pts: [{ x, y, z, u, v }] } (R >= 2 rings, C >= 4 cols each)
  const R = rings.length;
  const C = rings[0].pts.length;
  const verts = [];
  const faces = [];

  for (let r = 0; r < R; r++) {
    const rg = rings[r];
    const j0 = rg.j0 ?? 0;
    const j1 = rg.j1 ?? 0;
    const w0 = rg.w0 ?? 1;
    const w1 = rg.w1 ?? 0;
    for (let c = 0; c < C; c++) {
      const p = rg.pts[c];
      verts.push({
        x: p.x, y: p.y, z: p.z,
        u: p.u, v: p.v,
        j0: p.j0 ?? j0, w0: p.w0 ?? w0,
        j1: p.j1 ?? j1, w1: p.w1 ?? w1,
      });
    }
  }

  // Side quads with CCW outward winding
  const sideFaceGrid = [];
  for (let r = 0; r < R - 1; r++) {
    const row = [];
    for (let c = 0; c < C; c++) {
      const cNext = (c + 1) % C;
      const a = r * C + c;
      const b = r * C + cNext;
      const d = (r + 1) * C + c;
      const cIdx = (r + 1) * C + cNext;
      row.push(faces.length);
      faces.push([a, b, cIdx, d]);
    }
    sideFaceGrid.push(row);
  }

  // Bottom pole cap (closed manifold, -Y normal)
  let bx = 0, by = 0, bz = 0, bu = 0, bv = 0;
  for (let c = 0; c < C; c++) {
    bx += verts[c].x; by += verts[c].y; bz += verts[c].z;
    bu += verts[c].u; bv += verts[c].v;
  }
  const botIdx = verts.length;
  verts.push({
    x: bx / C, y: by / C, z: bz / C,
    u: bu / C, v: bv / C,
    j0: verts[0].j0, w0: verts[0].w0, j1: verts[0].j1, w1: verts[0].w1,
  });
  for (let c = 0; c < C; c++) {
    const cNext = (c + 1) % C;
    faces.push([botIdx, cNext, c]);
  }

  // Top pole cap (closed manifold, +Y normal)
  const topBase = (R - 1) * C;
  let tx = 0, ty = 0, tz = 0, tu = 0, tv = 0;
  for (let c = 0; c < C; c++) {
    tx += verts[topBase + c].x; ty += verts[topBase + c].y; tz += verts[topBase + c].z;
    tu += verts[topBase + c].u; tv += verts[topBase + c].v;
  }
  const topIdx = verts.length;
  verts.push({
    x: tx / C, y: ty / C, z: tz / C,
    u: tu / C, v: tv / C,
    j0: verts[topBase].j0, w0: verts[topBase].w0, j1: verts[topBase].j1, w1: verts[topBase].w1,
  });
  for (let c = 0; c < C; c++) {
    const cNext = (c + 1) % C;
    faces.push([topIdx, topBase + c, topBase + cNext]);
  }

  return { verts, faces, sideFaceGrid, R, C, botIdx, topIdx };
}

function extrudeQuadPatch(cage, faceIndices, transformFn) {
  const { verts, faces } = cage;
  const edgeUseCount = new Map();
  const faceEdges = new Map();

  for (const fi of faceIndices) {
    const f = faces[fi];
    const edges = [];
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      edgeUseCount.set(key, (edgeUseCount.get(key) || 0) + 1);
      edges.push({ a, b, key });
    }
    faceEdges.set(fi, edges);
  }

  const vertMap = new Map();
  for (const fi of faceIndices) {
    const f = faces[fi];
    for (let i = 0; i < f.length; i++) {
      const vi = f[i];
      if (!vertMap.has(vi)) {
        const nv = transformFn({ ...verts[vi] }, vi);
        const newIdx = verts.length;
        verts.push(nv);
        vertMap.set(vi, newIdx);
      }
    }
  }

  const wallFaceIndices = [];
  for (const fi of faceIndices) {
    const f = faces[fi];
    const edges = faceEdges.get(fi);
    for (const { a, b, key } of edges) {
      if (edgeUseCount.get(key) === 1) {
        wallFaceIndices.push(faces.length);
        faces.push([a, b, vertMap.get(b), vertMap.get(a)]);
      }
    }
    faces[fi] = f.map((vi) => vertMap.get(vi));
  }

  return { extrudedFaceIndices: [...faceIndices], wallFaceIndices, vertMap };
}

function catmullClarkStep(verts, faces) {
  const facePts = new Array(faces.length);
  const edgeMap = new Map();
  const vertFaces = Array.from({ length: verts.length }, () => []);
  const vertEdges = Array.from({ length: verts.length }, () => new Set());

  for (let fi = 0; fi < faces.length; fi++) {
    const f = faces[fi];
    const k = f.length;
    let sx = 0, sy = 0, sz = 0, su = 0, sv = 0;
    const dom = verts[f[0]];
    for (let i = 0; i < k; i++) {
      const vi = f[i];
      const pt = verts[vi];
      sx += pt.x; sy += pt.y; sz += pt.z;
      su += pt.u; sv += pt.v;
      vertFaces[vi].push(fi);

      const a = vi;
      const b = f[(i + 1) % k];
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      let edge = edgeMap.get(key);
      if (!edge) {
        edge = { a: Math.min(a, b), b: Math.max(a, b), adjFaces: [], edgePtIdx: -1 };
        edgeMap.set(key, edge);
      }
      edge.adjFaces.push(fi);
      vertEdges[a].add(edge);
      vertEdges[b].add(edge);
    }
    facePts[fi] = {
      x: sx / k, y: sy / k, z: sz / k,
      u: su / k, v: sv / k,
      j0: dom.j0, w0: dom.w0, j1: dom.j1, w1: dom.w1,
    };
  }

  const newVerts = new Array(verts.length + faces.length + edgeMap.size);
  const faceBase = verts.length;
  for (let fi = 0; fi < faces.length; fi++) {
    newVerts[faceBase + fi] = facePts[fi];
  }

  let eIdx = faceBase + faces.length;
  for (const edge of edgeMap.values()) {
    const va = verts[edge.a];
    const vb = verts[edge.b];
    if (edge.adjFaces.length === 2) {
      const fp0 = facePts[edge.adjFaces[0]];
      const fp1 = facePts[edge.adjFaces[1]];
      newVerts[eIdx] = {
        x: (va.x + vb.x + fp0.x + fp1.x) * 0.25,
        y: (va.y + vb.y + fp0.y + fp1.y) * 0.25,
        z: (va.z + vb.z + fp0.z + fp1.z) * 0.25,
        u: (va.u + vb.u) * 0.5,
        v: (va.v + vb.v) * 0.5,
        j0: va.j0, w0: va.w0, j1: va.j1, w1: va.w1,
      };
    } else {
      newVerts[eIdx] = {
        x: (va.x + vb.x) * 0.5,
        y: (va.y + vb.y) * 0.5,
        z: (va.z + vb.z) * 0.5,
        u: (va.u + vb.u) * 0.5,
        v: (va.v + vb.v) * 0.5,
        j0: va.j0, w0: va.w0, j1: va.j1, w1: va.w1,
      };
    }
    edge.edgePtIdx = eIdx++;
  }

  for (let vi = 0; vi < verts.length; vi++) {
    const orig = verts[vi];
    const vf = vertFaces[vi];
    const ve = Array.from(vertEdges[vi]);
    if (vf.length === 0) {
      newVerts[vi] = { ...orig };
      continue;
    }
    if (vf.length === ve.length && vf.length >= 3) {
      const n = vf.length;
      let fx = 0, fy = 0, fz = 0;
      for (const fi of vf) {
        const fp = facePts[fi];
        fx += fp.x; fy += fp.y; fz += fp.z;
      }
      fx /= n; fy /= n; fz /= n;

      let rx = 0, ry = 0, rz = 0;
      for (const edge of ve) {
        const va = verts[edge.a];
        const vb = verts[edge.b];
        rx += (va.x + vb.x) * 0.5;
        ry += (va.y + vb.y) * 0.5;
        rz += (va.z + vb.z) * 0.5;
      }
      rx /= n; ry /= n; rz /= n;

      newVerts[vi] = {
        x: (fx + 2 * rx + (n - 3) * orig.x) / n,
        y: (fy + 2 * ry + (n - 3) * orig.y) / n,
        z: (fz + 2 * rz + (n - 3) * orig.z) / n,
        u: orig.u, v: orig.v,
        j0: orig.j0, w0: orig.w0, j1: orig.j1, w1: orig.w1,
      };
    } else {
      newVerts[vi] = { ...orig };
    }
  }

  const newFaces = [];
  for (let fi = 0; fi < faces.length; fi++) {
    const f = faces[fi];
    const k = f.length;
    const fIdx = faceBase + fi;
    for (let i = 0; i < k; i++) {
      const vCurr = f[i];
      const vNext = f[(i + 1) % k];
      const vPrev = f[(i + k - 1) % k];
      const eNextKey = vCurr < vNext ? `${vCurr}_${vNext}` : `${vNext}_${vCurr}`;
      const ePrevKey = vCurr < vPrev ? `${vCurr}_${vPrev}` : `${vPrev}_${vCurr}`;
      newFaces.push([
        vCurr,
        edgeMap.get(eNextKey).edgePtIdx,
        fIdx,
        edgeMap.get(ePrevKey).edgePtIdx,
      ]);
    }
  }
  return { verts: newVerts, faces: newFaces };
}

function subdivideQuadCage(cage, iterations = 2) {
  let curr = { verts: cage.verts, faces: cage.faces };
  for (let i = 0; i < iterations; i++) {
    curr = catmullClarkStep(curr.verts, curr.faces);
  }
  return curr;
}

function emitCageToBucket(subCage, bucket, center = null, morphFn = null) {
  const { verts, faces } = subCage;
  const nxArr = new Float32Array(verts.length);
  const nyArr = new Float32Array(verts.length);
  const nzArr = new Float32Array(verts.length);

  for (const f of faces) {
    const v0 = verts[f[0]];
    const v1 = verts[f[1]];
    const v2 = verts[f[2]];
    const ax = v1.x - v0.x, ay = v1.y - v0.y, az = v1.z - v0.z;
    const bx = v2.x - v0.x, by = v2.y - v0.y, bz = v2.z - v0.z;
    const fnx = ay * bz - az * by;
    const fny = az * bx - ax * bz;
    const fnz = ax * by - ay * bx;
    for (const vi of f) {
      nxArr[vi] += fnx;
      nyArr[vi] += fny;
      nzArr[vi] += fnz;
    }
  }

  const outIdx = new Int32Array(verts.length).fill(-1);
  for (const f of faces) {
    for (const vi of f) {
      if (outIdx[vi] === -1) {
        const pt = verts[vi];
        const nx = nxArr[vi], ny = nyArr[vi], nz = nzArr[vi];
        const nLen = Math.hypot(nx, ny, nz) || 1;
        let dx = nx / nLen, dy = ny / nLen, dz = nz / nLen;
        if (center) {
          const cx = pt.x - center[0], cy = pt.y - center[1], cz = pt.z - center[2];
          const cLen = Math.hypot(cx, cy, cz) || 1;
          dx = cx / cLen; dy = cy / cLen; dz = cz / cLen;
        }
        const mv = morphFn ? morphFn(dx, dy, dz, pt.x, pt.y, pt.z) : null;
        outIdx[vi] = bucket.addVertex(
          pt.x, pt.y, pt.z,
          nx / nLen, ny / nLen, nz / nLen,
          pt.u, pt.v,
          pt.j0, pt.w0, pt.j1, pt.w1,
          0, 0, 0, 0,
          mv
        );
      }
    }
    if (f.length === 4) {
      bucket.addQuad(outIdx[f[0]], outIdx[f[1]], outIdx[f[2]], outIdx[f[3]]);
    } else if (f.length === 3) {
      bucket.addTri(outIdx[f[0]], outIdx[f[1]], outIdx[f[2]]);
    }
  }
}

// ============================================================================
// UV Region Constants
// ============================================================================

const UV_Q1 = [0.03, 0.03, 0.47, 0.47];
const UV_Q2 = [0.53, 0.03, 0.97, 0.47];
const UV_Q3 = [0.03, 0.53, 0.24, 0.97];
const UV_ANIME_EYE = [0.28, 0.54, 0.48, 0.96];
const UV_DARK_HIDE = UV_ANIME_EYE;
const UV_Q4 = [0.53, 0.53, 0.97, 0.97];
const UV_BANNER = [0.08, 0.54, 0.92, 0.95];

// ============================================================================
// Morph Target Builders (16 Hero & 6 Beast)
// ============================================================================

function computeHeroMorphVecs(nx, ny, nz) {
  const morphs = new Array(16).fill(null);
  const isLeft = nx > 0.08;
  const isRight = nx < -0.08;
  const nearEyeZ = nz > 0.55;
  const inEyeY = ny > 0.02 && ny < 0.28;
  const isUpperLid = nearEyeZ && ny >= 0.14 && ny < 0.28 && Math.abs(nx) > 0.16 && Math.abs(nx) < 0.65;
  const isLowerLid = nearEyeZ && ny > 0.02 && ny < 0.14 && Math.abs(nx) > 0.16 && Math.abs(nx) < 0.65;
  const isBrow = nearEyeZ && ny >= 0.26 && ny <= 0.48 && Math.abs(nx) < 0.72;
  const isUpperLip = nz > 0.62 && ny >= -0.34 && ny <= -0.18 && Math.abs(nx) < 0.45;
  const isLowerLip = nz > 0.60 && ny >= -0.56 && ny < -0.34 && Math.abs(nx) < 0.45;
  const isCorner = nz > 0.52 && ny >= -0.44 && ny <= -0.25 && Math.abs(nx) >= 0.22 && Math.abs(nx) < 0.55;
  const isJaw = nz > 0.35 && ny < -0.45;

  if (isLeft && isUpperLid) morphs[0] = [0, -0.015, 0.005];
  if (isLeft && isLowerLid) morphs[0] = [0, 0.008, 0.003];
  if (isRight && isUpperLid) morphs[1] = [0, -0.015, 0.005];
  if (isRight && isLowerLid) morphs[1] = [0, 0.008, 0.003];

  if (isUpperLid) morphs[2] = [0, 0.010, 0.002];
  if (isBrow) morphs[2] = [0, 0.008, 0];
  if (isLowerLid) morphs[3] = [0, 0.008, 0.003];
  if (isUpperLid) morphs[3] = [0, -0.006, 0.002];

  if (isBrow) {
    const innerBias = Math.max(0, 1 - Math.abs(nx) * 1.6);
    const outerBias = Math.max(0, (Math.abs(nx) - 0.2) * 1.5);
    morphs[4] = [nx > 0 ? -0.005 : 0.005, -0.012 * (0.4 + innerBias), 0.003];
    morphs[5] = [0, 0.011 * innerBias, 0];
    morphs[6] = [0, 0.012 * outerBias, 0];
    morphs[7] = [0, isLeft ? 0.011 : -0.006, 0];
  }

  if (isUpperLip) {
    morphs[8] = [0, 0.005, 0.002];
    morphs[9] = [0, 0.004, 0];
    morphs[10] = [nx * -0.012, 0.004, 0.014];
  }
  if (isLowerLip || isJaw) {
    const jScale = isJaw ? 0.8 : 1.0;
    morphs[8] = [0, -0.024 * jScale, -0.005];
    morphs[9] = [0, -0.009 * jScale, 0];
    morphs[10] = [nx * -0.012, -0.014 * jScale, 0.012];
  }
  if (isCorner) {
    morphs[9] = [nx > 0 ? 0.012 : -0.012, 0.002, -0.004];
    morphs[10] = [nx > 0 ? -0.010 : 0.010, 0, 0.010];
  }

  if (isCorner) {
    morphs[11] = [nx > 0 ? 0.006 : -0.006, 0.009, -0.005];
    morphs[12] = isLeft ? [0.010, 0.014, -0.006] : [-0.003, -0.004, 0];
    morphs[13] = [0, -0.010, 0.002];
    morphs[14] = [0, -0.008, 0.004];
  }
  if (isLowerLip || isJaw) {
    morphs[14] = morphs[14] || [0, -0.004, 0.005];
    morphs[15] = [0, -0.018, -0.003];
  }
  if (isUpperLip) {
    morphs[15] = [0, 0.006, 0.002];
  }
  if (inEyeY && nearEyeZ && !isUpperLid && !isLowerLid) {
    morphs[11] = [0, 0.003, 0];
  }

  return morphs;
}

function computeBeastMorphVecs(nx, ny, nz) {
  const morphs = new Array(6).fill(null);
  const isLeft = nx > 0.08;
  const isRight = nx < -0.08;
  const isUpperMuzzle = nz > 0.55 && ny > -0.25 && ny < 0.12;
  const isNostril = nz > 0.65 && ny >= -0.20 && ny <= 0.10 && Math.abs(nx) > 0.22;
  const isUpperEye = nz > 0.30 && ny >= 0.18 && ny <= 0.44 && Math.abs(nx) > 0.28;
  const isLowerEye = nz > 0.30 && ny >= 0.04 && ny < 0.18 && Math.abs(nx) > 0.28;
  const isLowerJaw = nz > 0.30 && ny < -0.26;

  if (isUpperMuzzle) morphs[0] = [0, 0.018, 0.008];
  if (isNostril) morphs[1] = [nx > 0 ? 0.016 : -0.016, 0.008, 0.005];
  if (isUpperEye) morphs[2] = [0, -0.010, 0.004];
  if (isLowerEye) morphs[2] = [0, 0.009, 0.003];
  if (isLeft && isUpperEye) morphs[3] = [0, -0.018, 0.005];
  if (isLeft && isLowerEye) morphs[3] = [0, 0.012, 0.004];
  if (isRight && isUpperEye) morphs[4] = [0, -0.018, 0.005];
  if (isRight && isLowerEye) morphs[4] = [0, 0.012, 0.004];
  if (isLowerJaw) morphs[5] = [0, -0.042, -0.010];
  if (isUpperMuzzle) morphs[5] = [morphs[5] ? morphs[5][0] : 0, 0.010, 0.004];

  return morphs;
}

// ============================================================================
// Character Anatomy & Costume Builders
// ============================================================================

function buildTorsoAndLimbs(spec, rig, skinBucket, garmentBucket) {
  const { indexOf, worldPos } = rig;
  const pel = worldPos.pelvis;
  const s1 = worldPos.spine_01;
  const s2 = worldPos.spine_02;
  const s3 = worldPos.spine_03;
  const n1 = worldPos.neck_01;
  const hd = worldPos.head;

  // 1) Continuous Torso + Neck (Clothed characters ONLY emit exposed neck in skinBucket -> ZERO robe poke-through!)
  const torsoSegs = spec.meshDensity.torsoSegs;
  const shHalf = spec.shoulderWidth * 0.5;
  const isBull = spec.id === 'niu_tou';
  const isHorse = spec.id === 'ma_mian';
  const isClothed = !isBull && !isHorse;
  const neckBaseR = isBull ? 0.175 : (isHorse ? 0.125 : spec.jawWidth * 0.80);
  const neckTopR = isBull ? 0.145 : (isHorse ? 0.100 : spec.jawWidth * 0.65);

  if (isClothed) {
    // Exposed neck only (tucked cleanly inside standing hanfu collar)
    const neckRings = [
      { j0: indexOf.neck_01, j1: indexOf.spine_03, w0: 0.75, w1: 0.25, pts: makeEllipseRing(0, n1.y - 0.015, 0.01, neckBaseR, neckBaseR * 0.94, torsoSegs) },
      { j0: indexOf.neck_01, j1: indexOf.neck_02, w0: 0.60, w1: 0.40, pts: makeEllipseRing(0, n1.y + 0.03, 0.01, neckTopR * 1.04, neckTopR * 0.98, torsoSegs) },
      { j0: indexOf.neck_02, j1: indexOf.head, w0: 0.60, w1: 0.40, pts: makeEllipseRing(0, hd.y + 0.01, 0.01, neckTopR, neckTopR * 0.96, torsoSegs) },
    ];
    addLoftedTube(skinBucket, neckRings, UV_Q1, indexOf.neck_01, indexOf.neck_02, true, false, 2);
  } else {
    const torsoRings = [
      { j0: indexOf.pelvis, j1: indexOf.spine_01, w0: 0.9, w1: 0.1, pts: makeEllipseRing(0, pel.y - 0.05, 0, spec.hipWidth * 0.46, spec.chestDepth * 0.46, torsoSegs) },
      { j0: indexOf.spine_01, j1: indexOf.pelvis, w0: 0.78, w1: 0.22, pts: makeEllipseRing(0, s1.y, 0.01, spec.waistWidth * 0.48, spec.chestDepth * 0.45, torsoSegs) },
      { j0: indexOf.spine_02, j1: indexOf.spine_01, w0: 0.80, w1: 0.20, pts: makeEllipseRing(0, s2.y, 0.015, spec.chestWidth * 0.49, spec.chestDepth * 0.50, torsoSegs) },
      { j0: indexOf.spine_03, j1: indexOf.spine_02, w0: 0.85, w1: 0.15, pts: makeEllipseRing(0, s3.y + 0.02, 0.01, shHalf * 0.82, spec.chestDepth * 0.45, torsoSegs) },
      { j0: indexOf.spine_03, j1: indexOf.neck_01, w0: 0.65, w1: 0.35, pts: makeEllipseRing(0, n1.y - 0.02, 0.008, neckBaseR * 1.15, spec.chestDepth * 0.34, torsoSegs) },
      { j0: indexOf.neck_01, j1: indexOf.spine_03, w0: 0.75, w1: 0.25, pts: makeEllipseRing(0, n1.y + 0.02, isHorse ? 0.02 : 0.01, neckBaseR, neckBaseR * 0.94, torsoSegs) },
      { j0: indexOf.neck_02, j1: indexOf.head, w0: 0.65, w1: 0.35, pts: makeEllipseRing(0, hd.y + 0.01, isHorse ? 0.035 : 0.01, neckTopR, neckTopR * 0.96, torsoSegs) },
    ];
    addLoftedTube(skinBucket, torsoRings, UV_Q1, indexOf.spine_01, indexOf.spine_02, true, false, 3);
  }

  // 2) Beefy Muscular Arms (NiuTou/MaMian) or Exposed Wrists + Sculpted 5-Fingered Hands (Clothed)
  const limbSegs = spec.meshDensity.limbSegs;
  const armR = isBull ? 0.138 : (isHorse ? 0.092 : 0.044);
  for (const side of ['l', 'r']) {
    const jCl = indexOf[`clavicle_${side}`];
    const jUp = indexOf[`upperarm_${side}`];
    const jLo = indexOf[`lowerarm_${side}`];
    const jHa = indexOf[`hand_${side}`];
    const pUp = worldPos[`upperarm_${side}`];
    const pLo = worldPos[`lowerarm_${side}`];
    const pHa = worldPos[`hand_${side}`];

    const sx = side === 'l' ? 1 : -1;
    if (!isClothed) {
      const armRings = isBull ? [
        { j0: indexOf.spine_03, j1: jCl, w0: 0.65, w1: 0.35, pts: makeEllipseRing(pUp.x - sx * 0.18, pUp.y + 0.02, 0.005, armR * 1.24, armR * 1.20, limbSegs) },
        { j0: jCl, j1: jUp, w0: 0.40, w1: 0.60, pts: makeEllipseRing(pUp.x - sx * 0.02, pUp.y + 0.01, 0.005, armR * 1.42, armR * 1.36, limbSegs) },
        { j0: jUp, j1: jLo, w0: 0.85, w1: 0.15, pts: makeEllipseRing((pUp.x + pLo.x) * 0.5, (pUp.y + pLo.y) * 0.5, 0.012, armR * 1.24, armR * 1.20, limbSegs) },
        { j0: jLo, j1: jUp, w0: 0.72, w1: 0.28, pts: makeEllipseRing(pLo.x, pLo.y, pLo.z, armR * 0.80, armR * 0.78, limbSegs) },
        { j0: jLo, j1: jHa, w0: 0.80, w1: 0.20, pts: makeEllipseRing(pLo.x * 0.55 + pHa.x * 0.45, pLo.y * 0.55 + pHa.y * 0.45, pHa.z * 0.45, armR * 1.04, armR * 0.98, limbSegs) },
        { j0: jHa, j1: jLo, w0: 0.92, w1: 0.08, pts: makeEllipseRing(pHa.x, pHa.y, pHa.z, armR * 0.54, armR * 0.46, limbSegs) },
      ] : [
        { j0: indexOf.spine_03, j1: jCl, w0: 0.65, w1: 0.35, pts: makeEllipseRing(pUp.x - sx * 0.18, pUp.y, 0.005, armR * 1.15, armR * 1.12, limbSegs) },
        { j0: jCl, j1: jUp, w0: 0.40, w1: 0.60, pts: makeEllipseRing(pUp.x - sx * 0.02, pUp.y + 0.01, 0.005, armR * 1.30, armR * 1.26, limbSegs) },
        { j0: jUp, j1: jLo, w0: 0.85, w1: 0.15, pts: makeEllipseRing((pUp.x + pLo.x) * 0.5, (pUp.y + pLo.y) * 0.5, 0.008, armR * 1.14, armR * 1.10, limbSegs) },
        { j0: jLo, j1: jUp, w0: 0.72, w1: 0.28, pts: makeEllipseRing(pLo.x, pLo.y, pLo.z, armR * 0.82, armR * 0.80, limbSegs) },
        { j0: jLo, j1: jHa, w0: 0.80, w1: 0.20, pts: makeEllipseRing((pLo.x + pHa.x) * 0.5, (pLo.y + pHa.y) * 0.5, pHa.z * 0.5, armR * 0.92, armR * 0.86, limbSegs) },
        { j0: jHa, j1: jLo, w0: 0.92, w1: 0.08, pts: makeEllipseRing(pHa.x, pHa.y, pHa.z, armR * 0.52, armR * 0.44, limbSegs) },
      ];
      addLoftedTube(skinBucket, armRings, UV_Q1, jUp, jLo, false, true, 3);
    } else {
      // Clothed character: exposed wrist & hand emerging cleanly along arm axis out of open sleeve cuff
      addLoftedTube(skinBucket, [
        { j0: jLo, j1: jHa, w0: 0.5, w1: 0.5, pts: makeEllipseRing(pHa.x, pHa.y + 0.048, pHa.z, 0.025, 0.023, 10) },
        { j0: jHa, j1: jLo, w0: 0.9, w1: 0.1, pts: makeEllipseRing(pHa.x, pHa.y, pHa.z + 0.006, 0.024, 0.021, 10) },
      ], UV_Q1, jHa, jLo, true, true, 2);
    }

    // Sculpted 5-Fingered Hand aligned along wrist/forearm axis
    const fs = spec.fingerScale;
    const isRightGrip = side === 'r' && (spec.id === 'niu_tou' || spec.id === 'ma_mian' || spec.id === 'bai_wuchang' || spec.id === 'meng_po_v3');
    const isLeftGrip = side === 'l' && (spec.id === 'hei_wuchang' || spec.id === 'meng_po_v3');
    const curlZ = (isRightGrip || isLeftGrip) ? 0.022 : 0.010;
    const handZOff = isClothed ? 0.006 : 0.004;
    const bowlWallCurlX = (spec.id === 'meng_po_v3' && side === 'l') ? sx * 0.010 : 0;

    addLoftedTube(skinBucket, [
      { j0: jHa, pts: makeEllipseRing(pHa.x, pHa.y - 0.004, pHa.z + handZOff, 0.025 * fs, 0.015 * fs, 10) },
      { j0: jHa, pts: makeEllipseRing(pHa.x, pHa.y - 0.050 * fs, pHa.z + handZOff + 0.012, 0.029 * fs, 0.013 * fs, 10) },
    ], UV_Q1, jHa, 0, true, true, 2);

    const th1 = worldPos[`thumb_01_${side}`];
    const th2 = worldPos[`thumb_02_${side}`];
    const ix1 = worldPos[`index_01_${side}`];
    const ix2 = worldPos[`index_02_${side}`];
    const fg1 = worldPos[`fingers_grp_01_${side}`];
    const fg2 = worldPos[`fingers_grp_02_${side}`];
    const fThick = spec.id === 'niu_tou' ? 0.014 : 0.0076;
    const tipUv = spec.id === 'hei_wuchang' ? UV_Q4 : (spec.id === 'niu_tou' ? UV_DARK_HIDE : UV_Q1);

    addLoftedTube(skinBucket, [
      { j0: indexOf[`thumb_01_${side}`], j1: jHa, w0: 0.8, w1: 0.2, pts: makeEllipseRing(th1.x, th1.y, th1.z + handZOff, fThick * 1.1, fThick * 1.1, 8) },
      { j0: indexOf[`thumb_02_${side}`], j1: indexOf[`thumb_01_${side}`], w0: 0.85, w1: 0.15, pts: makeEllipseRing(th2.x + (bowlWallCurlX || -sx * 0.01), th2.y - 0.014 * fs, th2.z + handZOff + curlZ, fThick * 0.72, fThick * 0.72, 8) },
    ], tipUv, indexOf[`thumb_01_${side}`], indexOf[`thumb_02_${side}`], true, true, 2);

    addLoftedTube(skinBucket, [
      { j0: indexOf[`index_01_${side}`], j1: jHa, w0: 0.8, w1: 0.2, pts: makeEllipseRing(ix1.x, ix1.y, ix1.z + handZOff, fThick, fThick, 8) },
      { j0: indexOf[`index_02_${side}`], j1: indexOf[`index_01_${side}`], w0: 0.85, w1: 0.15, pts: makeEllipseRing(ix2.x + bowlWallCurlX, ix2.y - 0.022 * fs, ix2.z + handZOff + curlZ, fThick * 0.62, fThick * 0.62, 8) },
    ], tipUv, indexOf[`index_01_${side}`], indexOf[`index_02_${side}`], true, true, 2);

    for (let fIdx = 0; fIdx < 3; fIdx++) {
      const fOff = (fIdx - 1) * -0.012 * sx * fs;
      const fLen = (1 - fIdx * 0.12) * 0.024 * fs;
      addLoftedTube(skinBucket, [
        { j0: indexOf[`fingers_grp_01_${side}`], j1: jHa, w0: 0.8, w1: 0.2, pts: makeEllipseRing(fg1.x + fOff, fg1.y, fg1.z + handZOff, fThick * 0.92, fThick * 0.88, 6) },
        { j0: indexOf[`fingers_grp_02_${side}`], j1: indexOf[`fingers_grp_01_${side}`], w0: 0.85, w1: 0.15, pts: makeEllipseRing(fg2.x + fOff + bowlWallCurlX, fg2.y - fLen, fg2.z + handZOff + curlZ, fThick * 0.58, fThick * 0.56, 6) },
      ], tipUv, indexOf[`fingers_grp_01_${side}`], indexOf[`fingers_grp_02_${side}`], true, true, 2);
    }
  }

  // 3) Thick Muscular Beast Legs (NiuTou/MaMian) & Armored Greaves / Hooves (exact Y = 0.000)
  const legR = isBull ? 0.148 : (isHorse ? 0.105 : 0.068);
  for (const side of ['l', 'r']) {
    const sx = side === 'l' ? 1 : -1;
    const jTh = indexOf[`thigh_${side}`];
    const jCa = indexOf[`calf_${side}`];
    const jFo = indexOf[`foot_${side}`];
    const jBa = indexOf[`ball_${side}`];
    const pTh = worldPos[`thigh_${side}`];
    const pCa = worldPos[`calf_${side}`];
    const pFo = worldPos[`foot_${side}`];
    const pBa = worldPos[`ball_${side}`];

    if (!isClothed) {
      const legBucket = isBull ? skinBucket : garmentBucket;
      const legUv = UV_Q1;
      const stanceX = isBull ? sx * 0.045 : sx * 0.02;

      addLoftedTube(legBucket, isBull ? [
        { j0: jTh, j1: indexOf.pelvis, w0: 0.85, w1: 0.15, pts: makeEllipseRing(pTh.x + stanceX * 0.4, pTh.y, pTh.z, legR * 1.38, legR * 1.32, limbSegs) },
        { j0: jTh, j1: jCa, w0: 0.85, w1: 0.15, pts: makeEllipseRing(pTh.x + stanceX * 0.7, (pTh.y + pCa.y) * 0.5 + 0.02, 0.022, legR * 1.32, legR * 1.30, limbSegs) },
        { j0: jCa, j1: jTh, w0: 0.72, w1: 0.28, pts: makeEllipseRing(pCa.x + stanceX, pCa.y + 0.02, 0.005, legR * 0.80, legR * 0.84, limbSegs) },
        { j0: jCa, j1: jFo, w0: 0.82, w1: 0.18, pts: makeEllipseRing(pCa.x + stanceX, pCa.y * 0.62 + pFo.y * 0.38, -0.022, legR * 1.08, legR * 1.12, limbSegs) },
        { j0: jFo, j1: jCa, w0: 0.85, w1: 0.15, pts: makeEllipseRing(pFo.x + stanceX, pFo.y + 0.02, 0, legR * 0.60, legR * 0.64, limbSegs) },
      ] : [
        { j0: jTh, j1: indexOf.pelvis, w0: 0.85, w1: 0.15, pts: makeEllipseRing(pTh.x + stanceX * 0.4, pTh.y, pTh.z, legR * 1.28, legR * 1.24, limbSegs) },
        { j0: jTh, j1: jCa, w0: 0.85, w1: 0.15, pts: makeEllipseRing(pTh.x + stanceX * 0.7, (pTh.y + pCa.y) * 0.5, 0.015, legR * 1.22, legR * 1.22, limbSegs) },
        { j0: jCa, j1: jTh, w0: 0.72, w1: 0.28, pts: makeEllipseRing(pCa.x + stanceX, pCa.y + 0.02, 0.005, legR * 0.84, legR * 0.88, limbSegs) },
        { j0: jCa, j1: jFo, w0: 0.82, w1: 0.18, pts: makeEllipseRing(pCa.x + stanceX, pCa.y * 0.60 + pFo.y * 0.40, -0.015, legR * 1.00, legR * 1.04, limbSegs) },
        { j0: jFo, j1: jCa, w0: 0.85, w1: 0.15, pts: makeEllipseRing(pFo.x + stanceX, pFo.y + 0.02, 0, legR * 0.64, legR * 0.68, limbSegs) },
      ], legUv, jTh, jCa, true, false, 2);

      // Cavalry armor thigh cuisses (Ma Mian) + bronze-rimmed knee poleyns & shin greaves (Niu Tou & Ma Mian)
      if (isHorse) {
        addCurvedArmorPlate(garmentBucket, pTh.x + stanceX * 0.65, (pTh.y + pCa.y) * 0.52, 0.015, legR * 1.32, (pTh.y - pCa.y) * 0.44, legR * 1.32, -1.28, 1.28, 0.10, jTh, UV_Q3, 0, 0, jCa, 0.20);
        addCurvedArmorPlate(garmentBucket, pTh.x + stanceX * 0.65, pCa.y + 0.12, 0.016, legR * 1.20, 0.045, legR * 1.22, -1.25, 1.25, 0.09, jTh, UV_Q4, 0, 0, jCa, 0.25);
      }
      addCurvedArmorPlate(garmentBucket, pCa.x + stanceX, pCa.y + 0.02, 0.018, legR * 1.06, 0.12, legR * 1.10, -0.95, 0.95, 0.10, jCa, UV_Q4);
      addCurvedArmorPlate(garmentBucket, pCa.x + stanceX, (pCa.y + pFo.y) * 0.5, 0.016, legR * 1.08, (pCa.y - pFo.y) * 0.48, legR * 1.12, -1.18, 1.18, 0.10, jCa, UV_Q3, 0, 0, jFo, 0.25);
      addCurvedArmorPlate(garmentBucket, pCa.x + stanceX, pCa.y - 0.08, 0.018, legR * 1.10, 0.040, legR * 1.14, -1.15, 1.15, 0.09, jCa, UV_Q4, 0, 0, jFo, 0.20);
    }

    const soleH = Math.max(0.032, pFo.y);
    const bootUv = isBull || isHorse ? UV_Q3 : UV_Q1;
    const bootX = pFo.x + (isBull ? sx * 0.045 : (isHorse ? sx * 0.02 : 0));
    const bootW = isBull ? 0.155 : 0.092;
    const bootLen = isBull ? 0.28 : 0.22;
    addBoxPart(garmentBucket, bootX, soleH * 0.5, 0.055, bootW, soleH, bootLen, jFo, bootUv, 0, 0, jBa, 0.35);
    if (isBull) {
      addBoxPart(skinBucket, bootX - 0.034, 0.026, pBa.z + 0.04, 0.058, 0.052, 0.095, jBa, UV_DARK_HIDE);
      addBoxPart(skinBucket, bootX + 0.034, 0.026, pBa.z + 0.04, 0.058, 0.052, 0.095, jBa, UV_DARK_HIDE);
    } else {
      addBoxPart(garmentBucket, bootX, 0.034, pBa.z + 0.045, bootW * 0.78, 0.042, 0.082, jBa, bootUv, 0, -0.18);
    }
  }
}

function makeContouredFaceRing(cy, cz, rx, rzBack, rzFront, segs, jawSharp = 0, nosePeak = 0, eyeHollow = 0, faceV = 0.25) {
  const pts = [];
  for (let i = 0; i < segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);
    let z = cosA >= 0 ? cosA * rzFront : cosA * rzBack;
    let x = sinA * rx;

    if (cosA > 0) {
      // Sculpted jawline taper, nose bridge ridge, and recessed orbital eye sockets
      if (jawSharp > 0) x *= (1 - jawSharp * Math.pow(cosA, 2));
      if (nosePeak > 0 && Math.abs(sinA) < 0.26) {
        const ridge = Math.cos((Math.abs(sinA) / 0.26) * Math.PI * 0.5);
        z += nosePeak * ridge;
      }
      if (eyeHollow > 0 && Math.abs(sinA) > 0.22 && Math.abs(sinA) < 0.62) {
        const sock = Math.sin(((Math.abs(sinA) - 0.22) / 0.40) * Math.PI);
        z -= eyeHollow * sock;
      }
    }

    const mv = computeHeroMorphVecs(sinA, (0.5 - (faceV - 0.05) / 0.40) * 1.4, cosA);
    // Project front face vertices onto facial UV map in Q1; back of head onto hair Q2
    const u = cosA > -0.15 ? (0.25 + sinA * 0.16) : (0.75 + sinA * 0.18);
    const v = cosA > -0.15 ? faceV : 0.22;
    pts.push([x, cy, cz + z, sinA / Math.max(0.01, rx), 0, cosA / Math.max(0.01, rzFront), mv, u, v]);
  }
  return pts;
}

function buildHumanHeadAndHat(spec, rig, skinBucket, garmentBucket, fxBucket) {
  const { indexOf, worldPos } = rig;
  const hd = worldPos.head;
  const jHead = indexOf.head;
  const [hsx, hsy, hsz] = spec.headScale;
  const rx = 0.096 * hsx;
  const ry = 0.120 * hsy;
  const rz = 0.104 * hsz;
  const hy = hd.y + ry * 0.54;
  const segs = spec.meshDensity.headSegs;
  const jawTaper = spec.id === 'hei_wuchang' ? 0.20 : 0.36;

  // 1) Catmull-Clark Subdivided Cranio-Facial Quad-Cage with Deep Orbital Sockets,
  // Overhanging Brow Ridge, 3D Protruding Nose Bridge/Tip, Lips & Tapered Anime Chin
  const C = 12;
  const bandDefs = [
    { y: hy - ry * 0.96, cz: 0.016, rxS: 0.28, rzB: 0.28, rzF: 0.62, jT: jawTaper, nose: 0.0, lip: 0.0, brow: 0.0, cheek: 0.0, fv: 0.44 },
    { y: hy - ry * 0.72, cz: 0.017, rxS: 0.60, rzB: 0.58, rzF: 0.86, jT: jawTaper * 0.85, nose: 0.008, lip: 0.008, brow: 0.0, cheek: 0.0, fv: 0.40 },
    { y: hy - ry * 0.48, cz: 0.016, rxS: 0.78, rzB: 0.76, rzF: 0.94, jT: jawTaper * 0.45, nose: 0.012, lip: 0.018, brow: 0.0, cheek: 0.008, fv: 0.36 },
    { y: hy - ry * 0.22, cz: 0.015, rxS: 0.95, rzB: 0.88, rzF: 0.96, jT: 0.08, nose: 0.044, lip: 0.006, brow: 0.0, cheek: 0.016, fv: 0.31 },
    { y: hy - ry * 0.02, cz: 0.015, rxS: 1.03, rzB: 0.94, rzF: 0.95, jT: 0.04, nose: 0.036, lip: 0.0, brow: 0.0, cheek: 0.018, fv: 0.26 },
    { y: hy + ry * 0.20, cz: 0.014, rxS: 1.02, rzB: 0.98, rzF: 0.96, jT: 0.02, nose: 0.024, lip: 0.0, brow: 0.014, cheek: 0.0, fv: 0.21 },
    { y: hy + ry * 0.36, cz: 0.012, rxS: 1.02, rzB: 0.99, rzF: 0.98, jT: 0.0, nose: 0.010, lip: 0.0, brow: 0.020, cheek: 0.0, fv: 0.17 },
    { y: hy + ry * 0.68, cz: 0.006, rxS: 0.92, rzB: 0.92, rzF: 0.90, jT: 0.0, nose: 0.0, lip: 0.0, brow: 0.0, cheek: 0.0, fv: 0.10 },
  ];

  const cageRings = bandDefs.map((bd) => {
    const pts = [];
    for (let c = 0; c < C; c++) {
      const ang = (c / C) * Math.PI * 2;
      const sinA = Math.sin(ang);
      const cosA = Math.cos(ang);
      let x = sinA * rx * bd.rxS;
      let z = cosA >= 0 ? cosA * rz * bd.rzF : cosA * rz * bd.rzB;
      if (cosA > 0) {
        if (bd.jT > 0) x *= (1 - bd.jT * Math.pow(cosA, 2));
        if (bd.nose > 0 && Math.abs(sinA) < 0.22) {
          z += bd.nose * Math.cos((Math.abs(sinA) / 0.22) * Math.PI * 0.5);
        }
        if (bd.lip > 0 && Math.abs(sinA) < 0.30) {
          z += bd.lip * Math.cos((Math.abs(sinA) / 0.30) * Math.PI * 0.5);
        }
        if (bd.brow > 0 && Math.abs(sinA) > 0.15 && Math.abs(sinA) < 0.85) {
          z += bd.brow * Math.sin(((Math.abs(sinA) - 0.15) / 0.70) * Math.PI);
        }
        if (bd.cheek > 0 && Math.abs(sinA) > 0.40 && Math.abs(sinA) < 0.88) {
          z += bd.cheek * Math.sin(((Math.abs(sinA) - 0.40) / 0.48) * Math.PI);
        }
      }
      const u = cosA > -0.15 ? (0.25 + sinA * 0.16) : (0.75 + sinA * 0.16);
      const v = cosA > -0.15 ? bd.fv : 0.22;
      pts.push({ x, y: bd.y, z: bd.cz + z, u, v });
    }
    return { j0: jHead, pts };
  });

  const headCage = createClosedGridCage(cageRings);
  // Extrude deep concave orbital eye sockets inward beneath brow ridge (r=4, c=1 left & c=10 right)
  const leftOrbit = headCage.sideFaceGrid[4][1];
  const rightOrbit = headCage.sideFaceGrid[4][10];
  extrudeQuadPatch(headCage, [leftOrbit], (v) => ({ ...v, z: v.z - 0.020, x: v.x * 0.94 }));
  extrudeQuadPatch(headCage, [rightOrbit], (v) => ({ ...v, z: v.z - 0.020, x: v.x * 0.94 }));

  const subHead = subdivideQuadCage(headCage, 2);
  emitCageToBucket(subHead, skinBucket, [0, hy, 0.015], (dx, dy, dz) => computeHeroMorphVecs(dx, dy, dz));

  // Recessed oral cavity
  addBoxPart(skinBucket, 0, hy - ry * 0.46, 0.014 + rz * 0.46, 0.038, 0.020, 0.034, jHead, UV_Q3);

  // Sculpted ears
  for (const sx of [1, -1]) {
    addLoftedTube(skinBucket, [
      { j0: jHead, pts: makeEllipseRing(sx * (rx * 1.01), hy - 0.018, -0.002, 0.008, 0.014, 8) },
      { j0: jHead, pts: makeEllipseRing(sx * (rx * 1.06), hy + 0.018, -0.005, 0.007, 0.016, 8) },
    ], UV_Q1, jHead, 0, true, true, 2);
  }

  // Larger Sculpted Almond Eyeballs nested deeply INSIDE the recessed orbital sockets
  const jEyeL = indexOf.eye_l ?? jHead;
  const jEyeR = indexOf.eye_r ?? jHead;
  const eyeY = hy + ry * 0.09;
  const eyeZ = 0.015 + rz * 0.77;
  const eyeX = rx * 0.37;

  for (const [sx, jEye] of [[1, jEyeL], [-1, jEyeR]]) {
    const halfW = 0.0175;
    const halfH = 0.0105;
    const cols = 6;
    const rows = 4;
    const yaw = sx * -0.22;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const gridIdx = [];
    for (let ir = 0; ir <= rows; ir++) {
      const vFrac = ir / rows;
      const ny = 1 - vFrac * 2;
      const row = [];
      for (let ic = 0; ic <= cols; ic++) {
        const uFrac = ic / cols;
        const nx = uFrac * 2 - 1;
        const lx = nx * halfW;
        const ly = ny * halfH;
        const lz = Math.cos(nx * 1.05) * Math.cos(ny * 0.95) * 0.0075;
        const wx = sx * eyeX + lx * cosY + lz * sinY;
        const wy = eyeY + ly;
        const wz = eyeZ - lx * sinY + lz * cosY;
        const nmx = nx * 0.35 * cosY + sinY;
        const nmz = -nx * 0.35 * sinY + cosY;
        const [u, v] = uvMap(UV_ANIME_EYE, uFrac, vFrac);
        row.push(skinBucket.addVertex(wx, wy, wz, nmx, ny * 0.25, nmz, u, v, jEye, 1, 0, 0));
      }
      gridIdx.push(row);
    }
    for (let ir = 0; ir < rows; ir++) {
      for (let ic = 0; ic < cols; ic++) {
        skinBucket.addQuad(gridIdx[ir][ic], gridIdx[ir + 1][ic], gridIdx[ir + 1][ic + 1], gridIdx[ir][ic + 1]);
      }
    }

    // Curved tapered dark upper lash arch hugging upper eyelid rim
    addLoftedTube(skinBucket, [
      { j0: jHead, pts: makeEllipseRing(sx * (eyeX - 0.017), eyeY + 0.002, eyeZ + 0.005, 0.0025, 0.003, 6) },
      { j0: jHead, pts: makeEllipseRing(sx * eyeX, eyeY + 0.011, eyeZ + 0.009, 0.0042, 0.0042, 6) },
      { j0: jHead, pts: makeEllipseRing(sx * (eyeX + 0.018), eyeY + 0.005, eyeZ + 0.003, 0.0025, 0.003, 6) },
    ], UV_Q2, jHead, 0, true, true, 2);

    // Curved tapered brow ridge above socket
    const browSlope = spec.id === 'hei_wuchang' ? -0.004 : 0.003;
    addLoftedTube(skinBucket, [
      { j0: jHead, pts: makeEllipseRing(sx * (eyeX - 0.014), eyeY + 0.023 + browSlope, eyeZ + 0.009, 0.003, 0.003, 6) },
      { j0: jHead, pts: makeEllipseRing(sx * eyeX, eyeY + 0.028, eyeZ + 0.011, 0.0035, 0.0035, 6) },
      { j0: jHead, pts: makeEllipseRing(sx * (eyeX + 0.017), eyeY + 0.025 - browSlope, eyeZ + 0.006, 0.002, 0.0025, 6) },
    ], UV_Q2, jHead, 0, true, true, 2);
  }

  // Bai Wuchang retracted articulated spirit tongue (tongue_01..03, z <= 0.066 inside oral cavity)
  if (spec.id === 'bai_wuchang') {
    const t1 = worldPos.tongue_01;
    const t2 = worldPos.tongue_02;
    const t3 = worldPos.tongue_03;
    addLoftedTube(skinBucket, [
      { j0: indexOf.tongue_01, j1: jHead, w0: 0.8, w1: 0.2, pts: makeEllipseRing(t1.x, t1.y, t1.z, 0.012, 0.008, 8) },
      { j0: indexOf.tongue_02, j1: indexOf.tongue_01, w0: 0.85, w1: 0.15, pts: makeEllipseRing(t2.x, t2.y, t2.z, 0.010, 0.006, 8) },
      { j0: indexOf.tongue_03, j1: indexOf.tongue_02, w0: 0.9, w1: 0.1, pts: makeEllipseRing(t3.x, t3.y, t3.z, 0.006, 0.004, 8) },
    ], UV_Q3, indexOf.tongue_01, indexOf.tongue_02, true, true, 2);
  }

  // Sculpted Hair Crown + Curved Forehead Bangs/Fringe + Temple Framing Locks
  addLoftedTube(skinBucket, [
    { j0: jHead, pts: makeEllipseRing(0, hy + ry * 0.28, -0.012, rx * 1.07, rz * 1.07, segs) },
    { j0: jHead, pts: makeEllipseRing(0, hy + ry * 0.68, -0.008, rx * 1.09, rz * 1.09, segs) },
    { j0: jHead, pts: makeEllipseRing(0, hy + ry * 1.03, -0.004, rx * 0.56, rz * 0.58, segs) },
  ], UV_Q2, jHead, 0, false, true, 2);

  // Curved multi-strand forehead bangs sweeping across brow/temples (eliminates bald capsule forehead)
  const bangCount = spec.id === 'meng_po_v3' ? 4 : 5;
  for (let b = 0; b < bangCount; b++) {
    const frac = (b / (bangCount - 1)) - 0.5;
    const bx = frac * rx * 1.45;
    const bz = 0.014 + rz * (0.94 - Math.abs(frac) * 0.35);
    const tipY = hy + ry * (0.30 + Math.abs(frac) * 0.12);
    addLoftedTube(skinBucket, [
      { j0: jHead, pts: makeEllipseRing(bx * 0.65, hy + ry * 0.88, bz * 0.82, 0.018, 0.014, 8) },
      { j0: jHead, pts: makeEllipseRing(bx * 0.92, hy + ry * 0.56, bz + 0.006, 0.015, 0.011, 8) },
      { j0: jHead, pts: makeEllipseRing(bx * 1.04, tipY, bz + 0.004, 0.004, 0.005, 8) },
    ], UV_Q2, jHead, 0, true, true, 2);
  }

  // Tapered curved temple/cheek locks
  if (indexOf.hair_front_l_01 !== undefined) {
    for (const side of ['l', 'r']) {
      const sx = side === 'l' ? 1 : -1;
      const fPos = worldPos[`hair_front_${side}_01`];
      const jF = indexOf[`hair_front_${side}_01`];
      addLoftedTube(skinBucket, [
        { j0: jHead, j1: jF, w0: 0.7, w1: 0.3, pts: makeEllipseRing(sx * rx * 0.94, hy + ry * 0.58, 0.032, 0.018, 0.024, 8) },
        { j0: jF, j1: jHead, w0: 0.75, w1: 0.25, pts: makeEllipseRing(fPos.x + sx * 0.014, fPos.y - 0.04, fPos.z + 0.008, 0.014, 0.018, 8) },
        { j0: jF, j1: jHead, w0: 0.9, w1: 0.1, pts: makeEllipseRing(fPos.x + sx * 0.016, fPos.y - 0.20, fPos.z + 0.014, 0.005, 0.007, 8) },
      ], UV_Q2, jF, jHead, true, true, 3);
    }
  }

  if (indexOf.hair_back_01 !== undefined) {
    const hb1 = worldPos.hair_back_01;
    const hb2 = worldPos.hair_back_02;
    const hb3 = worldPos.hair_back_03;
    const j1 = indexOf.hair_back_01;
    const j2 = indexOf.hair_back_02 ?? j1;
    const j3 = indexOf.hair_back_03 ?? j2;

    if (spec.id === 'meng_po_v3') {
      const chY = hy + ry * 0.98;
      addSpherePart(skinBucket, 0, chY, -0.04, 0.066, 0.060, 0.062, 18, 12, jHead, UV_Q2);
      addLoftedTube(fxBucket, [
        { j0: jHead, pts: makeEllipseRing(-0.11, chY + 0.01, -0.04, 0.005, 0.005, 8) },
        { j0: jHead, pts: makeEllipseRing(0.11, chY + 0.01, -0.04, 0.005, 0.005, 8) },
      ], UV_Q1, jHead, 0, true, true, 2);
      addSpherePart(fxBucket, 0.115, chY + 0.01, -0.04, 0.014, 0.012, 0.012, 10, 8, jHead, UV_Q1);
      addLoftedTube(skinBucket, [
        { j0: jHead, j1, w0: 0.7, w1: 0.3, pts: makeEllipseRing(0, hb1.y, hb1.z, 0.092, 0.032, 14) },
        { j0: j1, j1: j2, w0: 0.7, w1: 0.3, pts: makeEllipseRing(0, hb2 ? hb2.y : hb1.y - 0.16, hb1.z - 0.02, 0.075, 0.024, 14) },
      ], UV_Q2, j1, j2, true, true, 2);
    } else {
      const wScale = spec.id === 'bai_wuchang' ? 1.15 : 1.0;
      addLoftedTube(skinBucket, [
        { j0: jHead, j1, w0: 0.6, w1: 0.4, pts: makeEllipseRing(0, hb1.y + 0.03, hb1.z, 0.098 * wScale, 0.038, 14) },
        { j0: j1, j1: j2, w0: 0.65, w1: 0.35, pts: makeEllipseRing(0, hb2.y, hb2.z - 0.02, 0.108 * wScale, 0.034, 14) },
        { j0: j2, j1: j3, w0: 0.6, w1: 0.4, pts: makeEllipseRing(0, hb3.y, hb3.z - 0.025, 0.088 * wScale, 0.024, 14) },
        { j0: j3, j1: j2, w0: 0.85, w1: 0.15, pts: makeEllipseRing(0, hb3.y - 0.18, hb3.z - 0.03, 0.036 * wScale, 0.012, 14) },
      ], UV_Q2, j1, j2, true, true, 3);
    }
  }

  // Official Hats (seated cleanly onto upper brow)
  const hatBaseY = hy + ry * 0.56;
  if (spec.hatType === 'black_mitre') {
    const hH = spec.hatHeight;
    addLoftedTube(garmentBucket, [
      { j0: jHead, pts: makeEllipseRing(0, hatBaseY, 0, 0.096, 0.102, 20) },
      { j0: jHead, pts: makeEllipseRing(0, hatBaseY + hH * 0.45, 0, 0.092, 0.096, 20) },
      { j0: jHead, pts: makeEllipseRing(0, hatBaseY + hH, 0, 0.108, 0.108, 20) },
    ], UV_Q1, jHead, 0, true, true, 3);
    addBoxPart(garmentBucket, 0, hatBaseY + hH + 0.010, 0, 0.22, 0.018, 0.20, jHead, UV_Q3);
    addTorusRing(garmentBucket, 0, hatBaseY + 0.02, 0, 0.100, 0.008, 20, 6, jHead, UV_Q4);
    addBoxPart(fxBucket, 0, hatBaseY + hH * 0.52, 0.103, 0.102, hH * 0.72, 0.010, jHead, UV_BANNER);
  } else if (spec.hatType === 'white_conical') {
    const hH = spec.hatHeight + 0.035;
    addLoftedTube(garmentBucket, [
      { j0: jHead, pts: makeEllipseRing(0, hatBaseY, 0, 0.088, 0.096, 22) },
      { j0: jHead, pts: makeEllipseRing(0, hatBaseY + hH * 0.45, 0, 0.078, 0.084, 22) },
      { j0: jHead, pts: makeEllipseRing(0, hatBaseY + hH, 0, 0.056, 0.058, 22) },
    ], UV_Q1, jHead, 0, true, true, 3);
    addBoxPart(fxBucket, 0, hatBaseY + hH * 0.50, 0.081, 0.082, hH * 0.74, 0.010, jHead, UV_BANNER);

    for (const side of ['l', 'r']) {
      const r1 = worldPos[`hair_back_ribbon_${side}_01`];
      const r2 = worldPos[`hair_back_ribbon_${side}_02`];
      const r3 = worldPos[`hair_back_ribbon_${side}_03`];
      const jr1 = indexOf[`hair_back_ribbon_${side}_01`];
      const jr2 = indexOf[`hair_back_ribbon_${side}_02`];
      const jr3 = indexOf[`hair_back_ribbon_${side}_03`];
      addLoftedTube(garmentBucket, [
        { j0: jHead, j1: jr1, w0: 0.6, w1: 0.4, pts: makeEllipseRing(r1.x, r1.y, r1.z, 0.020, 0.005, 8) },
        { j0: jr1, j1: jr2, w0: 0.7, w1: 0.3, pts: makeEllipseRing(r2.x, r2.y, r2.z, 0.024, 0.005, 8) },
        { j0: jr2, j1: jr3, w0: 0.7, w1: 0.3, pts: makeEllipseRing(r3.x, r3.y, r3.z, 0.022, 0.005, 8) },
        { j0: jr3, j1: j2OrSame(jr2), w0: 0.85, w1: 0.15, pts: makeEllipseRing(r3.x, r3.y - 0.18, r3.z - 0.02, 0.014, 0.004, 8) },
      ], UV_Q1, jr1, jr2, true, true, 3);
    }
  }
}

function j2OrSame(j) {
  return j;
}

function makeBeastSkullRing(cy, cz, rx, rzBack, rzFront, segs, browRidge = 0, eyeSocket = 0, snoutPinch = 0) {
  const pts = [];
  for (let i = 0; i < segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);
    let x = sinA * rx;
    let z = cosA >= 0 ? cosA * rzFront : cosA * rzBack;
    if (cosA > 0) {
      if (snoutPinch > 0) x *= (1 - snoutPinch * cosA);
      if (browRidge > 0 && Math.abs(sinA) < 0.75) z += browRidge * Math.cos(sinA * 1.6);
      if (eyeSocket > 0 && Math.abs(sinA) > 0.32 && Math.abs(sinA) < 0.78) {
        z -= eyeSocket * Math.sin(((Math.abs(sinA) - 0.32) / 0.46) * Math.PI);
      }
    }
    const mv = computeBeastMorphVecs(sinA, 0.15, cosA);
    pts.push([x, cy, cz + z, sinA / Math.max(0.01, rx), 0, cosA / Math.max(0.01, rzFront), mv]);
  }
  return pts;
}

function buildBullHeadAndHorns(spec, rig, skinBucket, garmentBucket, fxBucket) {
  const { indexOf, worldPos } = rig;
  const hd = worldPos.head;
  const n1 = worldPos.neck_01;
  const jHead = indexOf.head;
  const jJaw = indexOf.jaw;
  const [hsx, hsy, hsz] = spec.headScale;
  const scX = hsx / 1.35;
  const scY = hsy / 1.28;
  const scZ = hsz / 1.48;
  const hy = hd.y + 0.10 * scY;

  // Thick corded muscular bull neck & trapezius cords flaring seamlessly into chest collar
  addLoftedTube(skinBucket, [
    { j0: indexOf.spine_03, j1: indexOf.neck_01, w0: 0.7, w1: 0.3, pts: makeEllipseRing(0, n1.y - 0.04, 0.0, 0.27, 0.21, 16) },
    { j0: indexOf.neck_01, j1: indexOf.neck_02, w0: 0.65, w1: 0.35, pts: makeEllipseRing(0, n1.y + 0.05, 0.02, 0.21, 0.18, 16) },
    { j0: jHead, j1: indexOf.neck_02, w0: 0.75, w1: 0.25, pts: makeEllipseRing(0, hy - 0.06, 0.03, 0.185, 0.165, 16) },
  ], UV_Q1, indexOf.neck_01, jHead, true, false, 2);
  for (const sx of [1, -1]) {
    addLoftedTube(skinBucket, [
      { j0: indexOf.neck_02, j1: indexOf.neck_01, w0: 0.6, w1: 0.4, pts: makeEllipseRing(sx * 0.13, n1.y + 0.06, -0.02, 0.065, 0.060, 8) },
      { j0: sx > 0 ? indexOf.clavicle_l : indexOf.clavicle_r, j1: indexOf.spine_03, w0: 0.5, w1: 0.5, pts: makeEllipseRing(sx * 0.32, n1.y - 0.06, 0.0, 0.095, 0.085, 8) },
    ], UV_Q1, indexOf.spine_03, indexOf.neck_01, true, true, 1);
  }

  // 1) Catmull-Clark Subdivided Bovine Skull + Continuous 3-Step Extruded Muzzle & Deep Orbital Sockets
  const C = 10;
  const bullBands = [
    { y: hy - 0.08 * scY, cz: 0.03 * scZ, rx: 0.155 * scX, rzB: 0.14 * scZ, rzF: 0.17 * scZ, brow: 0.0 },
    { y: hy - 0.02 * scY, cz: 0.04 * scZ, rx: 0.185 * scX, rzB: 0.15 * scZ, rzF: 0.18 * scZ, brow: 0.0 },
    { y: hy + 0.04 * scY, cz: 0.04 * scZ, rx: 0.195 * scX, rzB: 0.16 * scZ, rzF: 0.18 * scZ, brow: 0.01 },
    { y: hy + 0.10 * scY, cz: 0.03 * scZ, rx: 0.192 * scX, rzB: 0.16 * scZ, rzF: 0.21 * scZ, brow: 0.045 },
    { y: hy + 0.16 * scY, cz: 0.02 * scZ, rx: 0.165 * scX, rzB: 0.14 * scZ, rzF: 0.16 * scZ, brow: 0.015 },
    { y: hy + 0.20 * scY, cz: 0.01 * scZ, rx: 0.115 * scX, rzB: 0.11 * scZ, rzF: 0.11 * scZ, brow: 0.0 },
  ];
  const bullRings = bullBands.map((bd) => {
    const pts = [];
    for (let c = 0; c < C; c++) {
      const ang = (c / C) * Math.PI * 2;
      const sinA = Math.sin(ang);
      const cosA = Math.cos(ang);
      const x = sinA * bd.rx;
      let z = cosA >= 0 ? cosA * bd.rzF : cosA * bd.rzB;
      if (cosA > 0 && bd.brow > 0 && Math.abs(sinA) < 0.85) {
        z += bd.brow * Math.cos(sinA * 1.4);
      }
      const [u, v] = uvMap(UV_Q1, 0.5 + sinA * 0.42, 0.5);
      pts.push({ x, y: bd.y, z: bd.cz + z, u, v });
    }
    return { j0: jHead, pts };
  });

  const bullCage = createClosedGridCage(bullRings);
  // Extrude continuous bovine muzzle from front-center face patch (bands r=1..2, cols c=9 & c=0)
  const muzzleFaces = [bullCage.sideFaceGrid[1][9], bullCage.sideFaceGrid[1][0]];
  extrudeQuadPatch(bullCage, muzzleFaces, (v) => ({
    ...v,
    z: v.z + 0.105 * scZ,
    y: v.y - 0.018 * scY,
    x: v.x * 0.94,
  }));
  extrudeQuadPatch(bullCage, muzzleFaces, (v) => ({
    ...v,
    z: v.z + 0.095 * scZ,
    y: v.y - 0.025 * scY,
    x: v.x * 0.98,
  }));
  extrudeQuadPatch(bullCage, muzzleFaces, (v) => ({
    ...v,
    z: v.z + 0.060 * scZ,
    y: v.y - 0.014 * scY,
    x: v.x * 1.12,
  }));

  // Extrude deep concave bovine orbital eye sockets inward beneath overhanging brow bosses
  extrudeQuadPatch(bullCage, [bullCage.sideFaceGrid[2][1]], (v) => ({
    ...v,
    z: v.z - 0.032 * scZ,
    x: v.x - 0.015 * scX,
  }));
  extrudeQuadPatch(bullCage, [bullCage.sideFaceGrid[2][8]], (v) => ({
    ...v,
    z: v.z - 0.032 * scZ,
    x: v.x + 0.015 * scX,
  }));

  const subBull = subdivideQuadCage(bullCage, 2);
  emitCageToBucket(subBull, skinBucket, [0, hy, 0.06 * scZ], (dx, dy, dz) => computeBeastMorphVecs(dx, dy, dz));

  // Sculpted Flared Nostril Rims + Recessed Dark Nostril Hollows + Dark Lips
  for (const sx of [1, -1]) {
    addTorusRing(skinBucket, sx * 0.072 * scX, hy - 0.044 * scY, 0.365 * scZ, 0.024, 0.008, 10, 6, jHead, UV_Q1, 0.2, sx * 0.4, 0);
    addSpherePart(skinBucket, sx * 0.072 * scX, hy - 0.046 * scY, 0.367 * scZ, 0.017, 0.015, 0.018, 8, 6, jHead, UV_DARK_HIDE);
  }
  addLoftedTube(skinBucket, [
    { j0: jHead, pts: makeEllipseRing(0, hy - 0.082 * scY, 0.33 * scZ, 0.112 * scX, 0.022, 12) },
    { j0: jHead, pts: makeEllipseRing(0, hy - 0.086 * scY, 0.368 * scZ, 0.104 * scX, 0.020, 12) },
  ], UV_DARK_HIDE, jHead, 0, true, true, 1);

  // Articulated Bovine Lower Jaw tucked cleanly under muzzle
  addLoftedTube(skinBucket, [
    { j0: jJaw, j1: jHead, w0: 0.78, w1: 0.22, pts: makeEllipseRing(0, hy - 0.098 * scY, 0.10 * scZ, 0.110 * scX, 0.048 * scY, 12) },
    { j0: jJaw, j1: jHead, w0: 0.92, w1: 0.08, pts: makeEllipseRing(0, hy - 0.122 * scY, 0.33 * scZ, 0.084 * scX, 0.036 * scY, 12) },
  ], UV_Q1, jJaw, jHead, true, true, 2);

  // Deep-Set Luminous Amber Eyes (#FF7A2F) recessed cleanly inside the sculpted orbital sockets
  for (const sx of [1, -1]) {
    addBoxPart(skinBucket, sx * 0.118 * scX, hy + 0.082 * scY, 0.195 * scZ, 0.056, 0.018, 0.030, jHead, UV_DARK_HIDE, sx * 0.34, 0.14, 0, 0, sx * -0.18);
    addSpherePart(fxBucket, sx * 0.118 * scX, hy + 0.054 * scY, 0.194 * scZ, 0.024, 0.016, 0.018, 10, 8, jHead, UV_Q1);
  }

  // Heavy Antique Bronze Torus Nose Ring piercing the nasal septum cleanly at muzzle tip
  addTorusRing(garmentBucket, 0, hy - 0.082 * scY, 0.378 * scZ, 0.048, 0.012, 16, 8, jHead, UV_Q4, Math.PI * 0.38, 0, 0);

  // Horizontal Tapered Bovine Ears
  for (const side of ['l', 'r']) {
    const sx = side === 'l' ? 1 : -1;
    const e1 = worldPos[`ear_animal_${side}_01`];
    const e2 = worldPos[`ear_animal_${side}_02`];
    const je1 = indexOf[`ear_animal_${side}_01`];
    const je2 = indexOf[`ear_animal_${side}_02`];
    addLoftedTube(skinBucket, [
      { j0: jHead, j1: je1, w0: 0.6, w1: 0.4, pts: makeEllipseRing(e1.x, e1.y - 0.03, e1.z, 0.022, 0.036, 10) },
      { j0: je1, j1: je2, w0: 0.7, w1: 0.3, pts: makeEllipseRing(e2.x, e2.y - 0.03, e2.z, 0.018, 0.042, 10) },
      { j0: je2, j1: je1, w0: 0.9, w1: 0.1, pts: makeEllipseRing(e2.x + sx * 0.09, e2.y - 0.04, e2.z + 0.01, 0.006, 0.016, 10) },
    ], UV_Q1, je1, je2, true, true, 1);
  }

  // Massive Forward-Curving Battle-Scarred Bull Horns (rising to Y ~ 2.62m) + Bronze Root Collars
  const hornSegs = spec.meshDensity.hornSegs;
  for (const sx of [1, -1]) {
    const hornRings = [];
    const steps = 11;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const hx = sx * (0.115 + Math.sin(t * Math.PI * 0.75) * 0.28);
      const hyH = hy + 0.12 + Math.pow(t, 1.35) * 0.31;
      const hz = 0.03 + Math.sin(t * Math.PI * 0.9) * 0.22;
      const rad = 0.058 * (1 - t * 0.88);
      hornRings.push({ j0: jHead, pts: makeEllipseRing(hx, hyH, hz, rad, rad, hornSegs) });
    }
    addLoftedTube(skinBucket, hornRings, UV_Q4, jHead, 0, true, true, 1);
    addTorusRing(garmentBucket, sx * 0.145, hy + 0.132, 0.052, 0.058, 0.014, 14, 8, jHead, UV_Q4, 0.25, 0, -sx * 0.65);
  }

  // Coarse bull dorsal mane strictly along back of neck (-Z)
  const m1 = worldPos.mane_01;
  const m2 = worldPos.mane_02;
  addLoftedTube(skinBucket, [
    { j0: jHead, j1: indexOf.mane_01, w0: 0.6, w1: 0.4, pts: makeEllipseRing(0, m1.y, -0.10, 0.085, 0.055, 10) },
    { j0: indexOf.mane_01, j1: indexOf.mane_02, w0: 0.7, w1: 0.3, pts: makeEllipseRing(0, m2.y - 0.04, -0.14, 0.105, 0.065, 10) },
  ], UV_Q2, indexOf.mane_01, indexOf.mane_02, true, true, 1);
}

function buildHorseHeadAndMane(spec, rig, skinBucket, fxBucket) {
  const { indexOf, worldPos } = rig;
  const hd = worldPos.head;
  const n1 = worldPos.neck_01;
  const jHead = indexOf.head;
  const jJaw = indexOf.jaw;
  const hy = hd.y + 0.08;

  // Thick arched muscular equine neck flowing smoothly into skull
  addLoftedTube(skinBucket, [
    { j0: indexOf.spine_03, j1: indexOf.neck_01, w0: 0.7, w1: 0.3, pts: makeEllipseRing(0, n1.y - 0.03, 0.0, 0.125, 0.135, 16) },
    { j0: indexOf.neck_01, j1: indexOf.neck_02, w0: 0.65, w1: 0.35, pts: makeEllipseRing(0, n1.y + 0.06, 0.025, 0.105, 0.125, 16) },
    { j0: jHead, j1: indexOf.neck_02, w0: 0.75, w1: 0.25, pts: makeEllipseRing(0, hy + 0.02, 0.02, 0.095, 0.120, 16) },
  ], UV_Q1, indexOf.neck_01, jHead, true, false, 2);

  // 1) Catmull-Clark Subdivided Warhorse Skull + Continuous Pitched Concave Muzzle Extrusion + Lateral Eye Sockets
  const C = 10;
  const horseBands = [
    { y: hy - 0.04, cz: 0.01, rx: 0.102, rzB: 0.120, rzF: 0.115 },
    { y: hy + 0.02, cz: 0.02, rx: 0.118, rzB: 0.130, rzF: 0.132 },
    { y: hy + 0.08, cz: 0.02, rx: 0.124, rzB: 0.135, rzF: 0.140 },
    { y: hy + 0.14, cz: 0.01, rx: 0.110, rzB: 0.125, rzF: 0.135 },
    { y: hy + 0.19, cz: 0.00, rx: 0.088, rzB: 0.105, rzF: 0.110 },
    { y: hy + 0.22, cz: -0.01, rx: 0.056, rzB: 0.072, rzF: 0.075 },
  ];
  const horseRings = horseBands.map((bd) => {
    const pts = [];
    for (let c = 0; c < C; c++) {
      const ang = (c / C) * Math.PI * 2;
      const sinA = Math.sin(ang);
      const cosA = Math.cos(ang);
      const x = sinA * bd.rx;
      const z = cosA >= 0 ? cosA * bd.rzF : cosA * bd.rzB;
      const [u, v] = uvMap(UV_Q1, 0.5 + sinA * 0.42, 0.5);
      pts.push({ x, y: bd.y, z: bd.cz + z, u, v });
    }
    return { j0: jHead, pts };
  });

  const horseCage = createClosedGridCage(horseRings);
  // Extrude continuous downward-pitched concave warhorse muzzle (bands r=1..2, cols c=9 & c=0)
  const snoutFaces = [horseCage.sideFaceGrid[1][9], horseCage.sideFaceGrid[1][0]];
  extrudeQuadPatch(horseCage, snoutFaces, (v) => ({
    ...v,
    z: v.z + 0.115,
    y: v.y - 0.055,
    x: v.x * 0.86,
  }));
  extrudeQuadPatch(horseCage, snoutFaces, (v) => ({
    ...v,
    z: v.z + 0.105,
    y: v.y - 0.068,
    x: v.x * 0.82,
  }));
  extrudeQuadPatch(horseCage, snoutFaces, (v) => ({
    ...v,
    z: v.z + 0.078,
    y: v.y - 0.036,
    x: v.x * 1.18,
  }));

  // Extrude deep lateral orbital eye sockets inward beneath brow/cheek crests
  extrudeQuadPatch(horseCage, [horseCage.sideFaceGrid[2][1]], (v) => ({
    ...v,
    z: v.z - 0.014,
    x: v.x - 0.022,
  }));
  extrudeQuadPatch(horseCage, [horseCage.sideFaceGrid[2][8]], (v) => ({
    ...v,
    z: v.z - 0.014,
    x: v.x + 0.022,
  }));

  const subHorse = subdivideQuadCage(horseCage, 2);
  emitCageToBucket(subHorse, skinBucket, [0, hy + 0.04, 0.08], (dx, dy, dz) => computeBeastMorphVecs(dx, dy, dz));

  // Smooth continuous silver blaze stripe embedded cleanly along upper nasal bridge
  addLoftedTube(fxBucket, [
    { j0: jHead, pts: makeEllipseRing(0, hy + 0.128, 0.118, 0.009, 0.004, 8) },
    { j0: jHead, pts: makeEllipseRing(0, hy + 0.030, 0.248, 0.007, 0.004, 8) },
    { j0: jHead, pts: makeEllipseRing(0, hy - 0.055, 0.365, 0.005, 0.003, 8) },
  ], UV_Q2, jHead, 0, true, true, 2);

  // Sculpted Flared Equine Nostrils (#141820) + Separated Articulated Lower Jawbone (jaw)
  for (const sx of [1, -1]) {
    addTorusRing(skinBucket, sx * 0.038, hy - 0.088, 0.378, 0.016, 0.006, 10, 6, jHead, UV_Q1, 0.3, sx * 0.5, 0);
    addSpherePart(skinBucket, sx * 0.038, hy - 0.088, 0.380, 0.010, 0.013, 0.014, 8, 6, jHead, UV_DARK_HIDE);
  }
  addLoftedTube(skinBucket, [
    { j0: jJaw, j1: jHead, w0: 0.78, w1: 0.22, pts: makeEllipseRing(0, hy - 0.058, 0.09, 0.070, 0.046, 12) },
    { j0: jJaw, j1: jHead, w0: 0.85, w1: 0.15, pts: makeEllipseRing(0, hy - 0.132, 0.22, 0.052, 0.034, 12) },
    { j0: jJaw, j1: jHead, w0: 0.92, w1: 0.08, pts: makeEllipseRing(0, hy - 0.190, 0.35, 0.036, 0.026, 12) },
  ], UV_Q1, jJaw, jHead, true, true, 2);

  // Hooded Dark-Lidded Lateral Ice-Blue Almond Eyes (#7CC8F0) seated inside recessed orbital sockets
  for (const sx of [1, -1]) {
    addBoxPart(skinBucket, sx * 0.096, hy + 0.076, 0.108, 0.018, 0.009, 0.034, jHead, UV_DARK_HIDE, sx * 0.42, 0.32);
    addBoxPart(skinBucket, sx * 0.095, hy + 0.050, 0.108, 0.015, 0.007, 0.030, jHead, UV_DARK_HIDE, sx * 0.42, 0.32);
    addSpherePart(fxBucket, sx * 0.092, hy + 0.062, 0.108, 0.009, 0.009, 0.018, 10, 8, jHead, UV_Q1);
  }

  // Tall Alert Curved Equine Ears
  for (const side of ['l', 'r']) {
    const e1 = worldPos[`ear_animal_${side}_01`];
    const e2 = worldPos[`ear_animal_${side}_02`];
    const je1 = indexOf[`ear_animal_${side}_01`];
    const je2 = indexOf[`ear_animal_${side}_02`];
    addLoftedTube(skinBucket, [
      { j0: jHead, j1: je1, w0: 0.6, w1: 0.4, pts: makeEllipseRing(e1.x, e1.y - 0.02, e1.z, 0.024, 0.028, 10) },
      { j0: je1, j1: je2, w0: 0.75, w1: 0.25, pts: makeEllipseRing(e2.x, e2.y - 0.01, e2.z + 0.005, 0.018, 0.022, 10) },
      { j0: je2, j1: je1, w0: 0.9, w1: 0.1, pts: makeEllipseRing(e2.x, e2.y + 0.095, e2.z + 0.022, 0.005, 0.007, 10) },
    ], UV_Q1, je1, je2, true, true, 2);
  }

  // High-Crested Multi-Layered Mane cascading down BOTH sides of the neck
  const m1 = worldPos.mane_01;
  const m2 = worldPos.mane_02;
  const m3 = worldPos.mane_03;
  const m4 = worldPos.mane_04;
  for (const [xOff, zFwd, yCrest] of [
    [0, -0.02, 0.09],
    [-0.044, 0.00, 0.06], [0.044, 0.00, 0.06],
    [-0.088, 0.02, 0.03], [0.088, 0.02, 0.03],
    [-0.118, 0.04, 0.00], [0.118, 0.04, 0.00],
  ]) {
    const rScale = xOff === 0 ? 1.0 : 0.74;
    addLoftedTube(skinBucket, [
      { j0: jHead, j1: indexOf.mane_01, w0: 0.6, w1: 0.4, pts: makeEllipseRing(xOff, m1.y + yCrest, m1.z + zFwd, 0.036 * rScale, 0.068, 12) },
      { j0: indexOf.mane_01, j1: indexOf.mane_02, w0: 0.7, w1: 0.3, pts: makeEllipseRing(xOff * 1.25, m2.y + yCrest * 0.4, m2.z + zFwd - 0.01, 0.044 * rScale, 0.076, 12) },
      { j0: indexOf.mane_02, j1: indexOf.mane_03, w0: 0.7, w1: 0.3, pts: makeEllipseRing(xOff * 1.4, m3.y, m3.z + zFwd - 0.015, 0.040 * rScale, 0.066, 12) },
      { j0: indexOf.mane_03, j1: indexOf.mane_04, w0: 0.7, w1: 0.3, pts: makeEllipseRing(xOff * 1.5, m4.y, m4.z + zFwd - 0.01, 0.032 * rScale, 0.048, 12) },
      { j0: indexOf.mane_04, j1: indexOf.mane_03, w0: 0.9, w1: 0.1, pts: makeEllipseRing(xOff * 1.6, m4.y - 0.14, m4.z + zFwd - 0.02, 0.014 * rScale, 0.020, 12) },
    ], UV_Q2, indexOf.mane_01, indexOf.mane_02, true, true, 3);
  }
}

function buildGarmentsArmorAndProps(spec, rig, garmentBucket, fxBucket) {
  const { indexOf, worldPos } = rig;
  const pel = worldPos.pelvis;
  const s1 = worldPos.spine_01;
  const s2 = worldPos.spine_02;
  const s3 = worldPos.spine_03;
  const n1 = worldPos.neck_01;
  const shHalf = spec.shoulderWidth * 0.5;

  if (spec.id === 'hei_wuchang' || spec.id === 'bai_wuchang' || spec.id === 'meng_po_v3') {
    const robeSegs = spec.meshDensity.robeSegs;
    const isHei = spec.id === 'hei_wuchang';
    const isBai = spec.id === 'bai_wuchang';

    // Layered Cross-Collar Upper Hanfu Tunic + Raised Standing Cross-Collar (Ling)
    addLoftedTube(garmentBucket, [
      { j0: indexOf.pelvis, j1: indexOf.spine_01, w0: 0.85, w1: 0.15, pts: makeEllipseRing(0, pel.y - 0.02, 0, spec.hipWidth * 0.49, spec.chestDepth * 0.50, robeSegs) },
      { j0: indexOf.spine_01, j1: indexOf.spine_02, w0: 0.8, w1: 0.2, pts: makeEllipseRing(0, s1.y, 0.01, spec.waistWidth * 0.49, spec.chestDepth * 0.49, robeSegs) },
      { j0: indexOf.spine_02, j1: indexOf.spine_03, w0: 0.8, w1: 0.2, pts: makeEllipseRing(0, s2.y, 0.015, spec.chestWidth * 0.50, spec.chestDepth * 0.53, robeSegs) },
      { j0: indexOf.spine_03, j1: indexOf.spine_02, w0: 0.85, w1: 0.15, pts: makeEllipseRing(0, s3.y + 0.02, 0.01, shHalf * 0.72, spec.chestDepth * 0.45, robeSegs) },
      { j0: indexOf.spine_03, j1: indexOf.neck_01, w0: 0.65, w1: 0.35, pts: makeEllipseRing(0, n1.y - 0.01, 0.01, shHalf * 0.44, spec.chestDepth * 0.33, robeSegs) },
      { j0: indexOf.neck_01, j1: indexOf.spine_03, w0: 0.75, w1: 0.25, pts: makeEllipseRing(0, n1.y + 0.048, 0.01, spec.jawWidth * 0.92, spec.jawWidth * 0.86, robeSegs) },
    ], UV_Q1, indexOf.spine_01, indexOf.spine_02, true, false, 3);

    // Sculpted Cross-Collar (Jiao Ling) Lapel Trim rising into standing collar
    addLoftedTube(garmentBucket, [
      { j0: indexOf.neck_01, pts: makeEllipseRing(0.048, n1.y + 0.042, 0.048, 0.018, 0.012, 8) },
      { j0: indexOf.spine_02, pts: makeEllipseRing(-0.04, s2.y - 0.02, spec.chestDepth * 0.51, 0.020, 0.012, 8) },
    ], UV_Q2, indexOf.spine_03, indexOf.spine_02, true, true, 2);
    addLoftedTube(garmentBucket, [
      { j0: indexOf.neck_01, pts: makeEllipseRing(-0.048, n1.y + 0.042, 0.048, 0.018, 0.012, 8) },
      { j0: indexOf.spine_02, pts: makeEllipseRing(0.02, s2.y + 0.04, spec.chestDepth * 0.51, 0.018, 0.012, 8) },
    ], UV_Q2, indexOf.spine_03, indexOf.spine_02, true, true, 2);

    // Waist Sash Belt + Obsidian Talisman / White Jade Buckle
    const beltUv = isHei ? UV_Q3 : UV_Q2;
    addLoftedTube(garmentBucket, [
      { j0: indexOf.spine_01, pts: makeEllipseRing(0, s1.y - 0.035, 0.01, spec.waistWidth * 0.53, spec.chestDepth * 0.52, 20) },
      { j0: indexOf.spine_01, pts: makeEllipseRing(0, s1.y + 0.040, 0.01, spec.waistWidth * 0.53, spec.chestDepth * 0.52, 20) },
    ], beltUv, indexOf.spine_01, 0, true, true, 2);
    addBoxPart(fxBucket, 0, s1.y, spec.chestDepth * 0.53, 0.050, 0.062, 0.014, indexOf.spine_01, UV_Q1);

    // Tailored Sloped Hanfu Sleeves with cloth creases ending OPEN at wrist + draped bell sleeve below
    for (const side of ['l', 'r']) {
      const sx = side === 'l' ? 1 : -1;
      const pUp = worldPos[`upperarm_${side}`];
      const pLo = worldPos[`lowerarm_${side}`];
      const pHa = worldPos[`hand_${side}`];
      const jCl = indexOf[`clavicle_${side}`];
      const jUp = indexOf[`upperarm_${side}`];
      const jLo = indexOf[`lowerarm_${side}`];
      const jHa = indexOf[`hand_${side}`];
      const jDr1 = indexOf[`sleeve_drape_${side}_01`];
      const jDr2 = indexOf[`sleeve_drape_${side}_02`];

      // Natural sloped shoulder seam + folded cloth creases tapering cleanly to open wrist cuff
      addLoftedTube(garmentBucket, [
        { j0: indexOf.spine_03, j1: jCl, w0: 0.72, w1: 0.28, pts: makeEllipseRing(sx * shHalf * 0.42, n1.y - 0.015, 0.008, 0.044, 0.060, 16) },
        { j0: jCl, j1: indexOf.spine_03, w0: 0.65, w1: 0.35, pts: makeEllipseRing(sx * shHalf * 0.72, pUp.y + 0.010, 0.005, 0.052, 0.068, 16, 0, 0, 0, 0.02, 7) },
        { j0: jUp, j1: jCl, w0: 0.80, w1: 0.20, pts: makeEllipseRing(pUp.x, pUp.y - 0.025, 0.0, 0.058, 0.074, 16, 0, 0, 0, 0.04, 7) },
        { j0: jLo, j1: jUp, w0: 0.75, w1: 0.25, pts: makeEllipseRing(pLo.x, pLo.y, pLo.z, 0.056, 0.068, 16, 0, 0, 0, 0.05, 7) },
        { j0: jHa, j1: jLo, w0: 0.85, w1: 0.15, pts: makeEllipseRing(pHa.x, pHa.y + 0.020, pHa.z, 0.044, 0.046, 16, 0, 0, 0, 0.04, 7) },
      ], UV_Q1, jLo, jHa, false, false, 3);

      // Creased Wide Hanfu bell drape hanging strictly underneath forearm (-Y drape behind/inward from wrist)
      const sleeveDrop = isHei ? 0.24 : (isBai ? 0.28 : 0.26);
      addLoftedTube(garmentBucket, [
        { j0: jUp, j1: jLo, w0: 0.45, w1: 0.55, pts: makeEllipseRing(pLo.x - sx * 0.025, pLo.y - 0.02, -0.025, 0.040, 0.065, 14, 0, 0, 0, 0.05, 8) },
        { j0: jLo, j1: jDr1, w0: 0.55, w1: 0.45, pts: makeEllipseRing((pLo.x + pHa.x) * 0.5 - sx * 0.045, (pLo.y + pHa.y) * 0.5 - 0.08, -0.045, 0.048, 0.092, 14, 0, 0, 0, 0.08, 8) },
        { j0: jDr1, j1: jDr2, w0: 0.70, w1: 0.30, pts: makeEllipseRing(pHa.x - sx * 0.068, pHa.y - sleeveDrop * 0.55, -0.060, 0.044, 0.100, 14, 0, 0, 0, 0.08, 8) },
        { j0: jDr2, j1: jDr1, w0: 0.85, w1: 0.15, pts: makeEllipseRing(pHa.x - sx * 0.075, pHa.y - sleeveDrop, -0.070, 0.034, 0.082, 14, 0, 0, 0, 0.08, 8) },
      ], UV_Q1, jDr1, jDr2, true, true, 3);

      // Contrasting layered open inner cuff rim framing the protruding wrist
      addLoftedTube(garmentBucket, [
        { j0: jLo, j1: jHa, w0: 0.5, w1: 0.5, pts: makeEllipseRing(pHa.x, pHa.y + 0.036, pHa.z, 0.039, 0.041, 12) },
        { j0: jHa, j1: jLo, w0: 0.85, w1: 0.15, pts: makeEllipseRing(pHa.x, pHa.y + 0.010, pHa.z + 0.002, 0.041, 0.043, 12) },
      ], UV_Q2, jHa, jLo, false, false, 2);
    }

    // Unified Continuous Pleated Wrap Skirt (crisp vertical pleats pleatAmp=0.018, wide hem flare=1.65)
    const skirtBottom = 0.085;
    const midY = (pel.y + skirtBottom) * 0.5;
    const wR = spec.hipWidth * 0.54;
    const dR = spec.chestDepth * 0.55;
    const flare = isBai ? 1.64 : (isHei ? 1.54 : 1.70);

    addLoftedTube(garmentBucket, [
      { j0: indexOf.spine_01, j1: indexOf.pelvis, w0: 0.65, w1: 0.35, pts: makeEllipseRing(0, s1.y - 0.02, 0.01, spec.waistWidth * 0.50, spec.chestDepth * 0.49, robeSegs, 0, 0, 0, 0.008, 12) },
      { j0: indexOf.pelvis, j1: indexOf.robe_front_01, w0: 0.65, w1: 0.35, pts: makeEllipseRing(0, pel.y - 0.05, 0.005, wR * 1.08, dR * 1.08, robeSegs, 0, 0, 0, 0.014, 12) },
      { j0: indexOf.robe_front_01, j1: indexOf.robe_back_01, w0: 0.5, w1: 0.5, pts: makeEllipseRing(0, midY, 0.0, wR * 1.32, dR * 1.32, robeSegs, 0, 0, 0, 0.018, 12) },
      { j0: indexOf.robe_front_02, j1: indexOf.robe_back_02, w0: 0.5, w1: 0.5, pts: makeEllipseRing(0, skirtBottom, 0.0, wR * flare, dR * flare, robeSegs, 0, 0, 0, 0.018, 12) },
    ], UV_Q1, indexOf.robe_front_01, indexOf.robe_back_01, false, true, 4);

    // Character Signature Props (gripped cleanly inside hands)
    if (isHei) {
      // Draped cross-body Iron Soul Chain across chest/hip
      for (let dc = 0; dc < 9; dc++) {
        const tf = dc / 8;
        const cx = 0.14 - tf * 0.32;
        const cy = s3.y + 0.04 - tf * (s3.y - pel.y + 0.10);
        const cz = spec.chestDepth * 0.50 + Math.sin(tf * Math.PI) * 0.04;
        addTorusRing(garmentBucket, cx, cy, cz, 0.022, 0.006, 12, 6, indexOf.spine_02, UV_Q3, 0.4, tf * 0.8, dc % 2 === 0 ? 0.5 : -0.5);
      }
      // Interlocking Torus Iron Chains coiled tightly around right forearm
      const pLoR = worldPos.lowerarm_r;
      const pHaR = worldPos.hand_r;
      const jLoR = indexOf.lowerarm_r;
      for (let c = 0; c < 5; c++) {
        const t = c / 4;
        const cx = pLoR.x + (pHaR.x - pLoR.x) * t;
        const cy = pLoR.y + (pHaR.y - pLoR.y) * t;
        addTorusRing(garmentBucket, cx, cy, 0.01, 0.062, 0.012, 16, 6, jLoR, UV_Q3, 0.25, 0, 0.42);
      }
      // Hanging linked iron chain (robe_side_chain_r_01..03)
      const links = spec.meshDensity.chainLinks;
      const c1 = worldPos.robe_side_chain_r_01;
      const c3 = worldPos.robe_side_chain_r_03;
      for (let k = 0; k < links; k++) {
        const tf = k / (links - 1);
        const ly = c1.y + (c3.y - 0.14 - c1.y) * tf;
        const jC = tf < 0.35 ? indexOf.robe_side_chain_r_01 : (tf < 0.7 ? indexOf.robe_side_chain_r_02 : indexOf.robe_side_chain_r_03);
        addTorusRing(garmentBucket, c1.x - 0.01, ly, c1.z, 0.022, 0.006, 12, 6, jC, UV_Q3, Math.PI / 2, k % 2 === 0 ? 0 : Math.PI / 2, 0);
      }
      // Left-hand Iron Soul Tablet (勾魂牌) held inside left palm
      const pHaL = worldPos.hand_l;
      const jHaL = indexOf.hand_l;
      addBoxPart(garmentBucket, pHaL.x, pHaL.y - 0.055, pHaL.z + 0.036, 0.074, 0.155, 0.016, jHaL, UV_Q3, 0.15, 0.12);
      addBoxPart(fxBucket, pHaL.x, pHaL.y - 0.055, pHaL.z + 0.045, 0.044, 0.105, 0.006, jHaL, UV_Q2, 0.15, 0.12);
    } else if (isBai) {
      // Folding paper fan (招魂扇) gripped inside right palm
      const pHaR = worldPos.hand_r;
      const jHaR = indexOf.hand_r;
      const ribCount = spec.meshDensity.fanRibs;
      for (let r = 0; r < ribCount; r++) {
        const frac = (r / (ribCount - 1)) - 0.5;
        const ang = frac * 1.45;
        addBoxPart(
          garmentBucket,
          pHaR.x - Math.sin(ang) * 0.09,
          pHaR.y - 0.045 + Math.cos(ang) * 0.075,
          pHaR.z + 0.034,
          0.010,
          0.18,
          0.006,
          jHaR,
          UV_Q4,
          0.12,
          ang
        );
      }
      addBoxPart(fxBucket, pHaR.x, pHaR.y + 0.045, pHaR.z + 0.039, 0.20, 0.075, 0.008, jHaR, UV_BANNER);

      // Back-slung White Bamboo Mourning Staff (哭丧棒) with knotted bamboo joints & streamers
      addLoftedTube(garmentBucket, [
        { j0: indexOf.spine_03, pts: makeEllipseRing(-0.22, 0.35, -0.18, 0.014, 0.014, 10) },
        { j0: indexOf.spine_03, pts: makeEllipseRing(0.24, 2.08, -0.18, 0.014, 0.014, 10) },
      ], UV_Q1, indexOf.spine_03, 0, true, true, 3);
      addBoxPart(garmentBucket, 0.26, 1.88, -0.20, 0.030, 0.26, 0.006, indexOf.spine_03, UV_Q2, 0.12, 0.18);
      addBoxPart(fxBucket, 0.24, 1.98, -0.19, 0.020, 0.13, 0.008, indexOf.spine_03, UV_Q2, -0.12, 0.10);
    } else if (spec.id === 'meng_po_v3') {
      // Longquan Celadon Soup Bowl gripped cleanly from its side rim by left thumb & curled fingers
      const pHaL = worldPos.hand_l;
      const jHaL = indexOf.hand_l;
      addLoftedTube(fxBucket, [
        { j0: jHaL, pts: makeEllipseRing(pHaL.x + 0.078, pHaL.y - 0.090, pHaL.z + 0.045, 0.024, 0.024, 16) },
        { j0: jHaL, pts: makeEllipseRing(pHaL.x + 0.078, pHaL.y - 0.056, pHaL.z + 0.045, 0.054, 0.054, 16) },
        { j0: jHaL, pts: makeEllipseRing(pHaL.x + 0.078, pHaL.y - 0.022, pHaL.z + 0.045, 0.064, 0.064, 16) },
      ], UV_Q1, jHaL, 0, true, true, 2);

      // Carved Agarwood Ladle handle seated squarely inside closed right fingers (hand_r)
      const pHaR = worldPos.hand_r;
      const jHaR = indexOf.hand_r;
      addLoftedTube(garmentBucket, [
        { j0: jHaR, pts: makeEllipseRing(pHaR.x - 0.006, pHaR.y - 0.088, pHaR.z - 0.022, 0.009, 0.009, 8) },
        { j0: jHaR, pts: makeEllipseRing(pHaR.x, pHaR.y - 0.030, pHaR.z + 0.012, 0.009, 0.009, 8) },
        { j0: jHaR, pts: makeEllipseRing(pHaR.x + 0.012, pHaR.y + 0.080, pHaR.z + 0.120, 0.008, 0.008, 8) },
      ], UV_Q4, jHaR, 0, true, true, 2);
      addSpherePart(garmentBucket, pHaR.x + 0.014, pHaR.y + 0.086, pHaR.z + 0.140, 0.032, 0.020, 0.032, 10, 8, jHaR, UV_Q4);
    }
  } else if (spec.id === 'niu_tou') {
    // Base Chest Cuirass Backing + Beveled Bronze-Rimmed Iron Pectoral & Abdominal Armor Plates
    addLoftedTube(garmentBucket, [
      { j0: indexOf.pelvis, j1: indexOf.spine_01, w0: 0.8, w1: 0.2, pts: makeEllipseRing(0, pel.y - 0.02, 0, spec.hipWidth * 0.48, spec.chestDepth * 0.48, 20) },
      { j0: indexOf.spine_01, j1: indexOf.spine_02, w0: 0.8, w1: 0.2, pts: makeEllipseRing(0, s1.y, 0.01, spec.waistWidth * 0.49, spec.chestDepth * 0.48, 20) },
      { j0: indexOf.spine_02, j1: indexOf.spine_03, w0: 0.8, w1: 0.2, pts: makeEllipseRing(0, s2.y, 0.015, spec.chestWidth * 0.49, spec.chestDepth * 0.52, 20) },
      { j0: indexOf.spine_03, j1: indexOf.spine_02, w0: 0.85, w1: 0.15, pts: makeEllipseRing(0, s3.y + 0.03, 0.01, spec.chestWidth * 0.51, spec.chestDepth * 0.47, 20) },
      { j0: indexOf.neck_01, j1: indexOf.spine_03, w0: 0.65, w1: 0.35, pts: makeEllipseRing(0, n1.y - 0.01, 0.01, 0.25, 0.21, 20) },
    ], UV_Q3, indexOf.spine_02, indexOf.spine_03, true, false, 3);

    for (const sx of [1, -1]) {
      addCurvedArmorPlate(garmentBucket, sx * 0.11, s2.y + 0.14, 0.02, 0.28, 0.18, spec.chestDepth * 0.56, sx > 0 ? -0.15 : -1.05, sx > 0 ? 1.05 : 0.15, 0.10, indexOf.spine_03, UV_Q3, 0, 0, indexOf.spine_02, 0.3);
      addCurvedArmorPlate(garmentBucket, sx * 0.11, s2.y + 0.06, 0.022, 0.285, 0.028, spec.chestDepth * 0.565, sx > 0 ? -0.15 : -1.05, sx > 0 ? 1.05 : 0.15, 0.09, indexOf.spine_03, UV_Q4, 0, 0, indexOf.spine_02, 0.3);
    }
    for (let lame = 0; lame < 4; lame++) {
      const ly = s1.y + 0.05 + lame * 0.075;
      const lw = spec.waistWidth * (0.50 + lame * 0.03);
      addCurvedArmorPlate(garmentBucket, 0, ly, 0.01, lw, 0.075, spec.chestDepth * 0.54, -1.15, 1.15, 0.08, indexOf.spine_01, UV_Q3, 0, 0, indexOf.spine_02, 0.4);
      addCurvedArmorPlate(garmentBucket, 0, ly - 0.028, 0.012, lw * 1.01, 0.020, spec.chestDepth * 0.545, -1.16, 1.16, 0.07, indexOf.spine_01, UV_Q4, 0, 0, indexOf.spine_02, 0.4);
    }

    // Bronze beast-buckle belt + curved lamellar thigh tassets
    addLoftedTube(garmentBucket, [
      { j0: indexOf.spine_01, pts: makeEllipseRing(0, s1.y - 0.04, 0, spec.waistWidth * 0.54, spec.chestDepth * 0.52, 20) },
      { j0: indexOf.spine_01, pts: makeEllipseRing(0, s1.y + 0.045, 0, spec.waistWidth * 0.54, spec.chestDepth * 0.52, 20) },
    ], UV_Q4, indexOf.spine_01, 0, true, true, 2);
    addTorusRing(garmentBucket, 0, s1.y, spec.chestDepth * 0.53, 0.052, 0.015, 16, 8, indexOf.spine_01, UV_Q4, Math.PI / 2, 0, 0);

    addCurvedArmorPlate(garmentBucket, 0, pel.y - 0.04, 0.02, spec.hipWidth * 0.52, 0.30, spec.chestDepth * 0.54, -0.75, 0.75, 0.08, indexOf.robe_front_01, UV_Q3);
    addCurvedArmorPlate(garmentBucket, 0, pel.y - 0.04, -0.02, spec.hipWidth * 0.52, 0.30, spec.chestDepth * 0.54, Math.PI - 0.75, Math.PI + 0.75, 0.08, indexOf.robe_back_01, UV_Q3);
    addCurvedArmorPlate(garmentBucket, 0.03, pel.y - 0.04, 0, spec.hipWidth * 0.54, 0.28, spec.chestDepth * 0.52, 0.75, Math.PI - 0.75, 0.08, indexOf.robe_side_l_01, UV_Q3);
    addCurvedArmorPlate(garmentBucket, -0.03, pel.y - 0.04, 0, spec.hipWidth * 0.54, 0.28, spec.chestDepth * 0.52, -Math.PI + 0.75, -0.75, 0.08, indexOf.robe_side_r_01, UV_Q3);

    // Massive 3-Tier Spiked/Rimmed Curved Iron-Bronze Shoulder Pauldrons + Seamless Chest-Strap Bridges
    for (const side of ['l', 'r']) {
      const sx = side === 'l' ? 1 : -1;
      const pUp = worldPos[`upperarm_${side}`];
      const jCl = indexOf[`clavicle_${side}`];
      const jUp = indexOf[`upperarm_${side}`];
      // Shoulder strap / gorget bridge plate connecting chest cuirass seamlessly into pauldron
      addCurvedArmorPlate(
        garmentBucket,
        sx * (spec.chestWidth * 0.34),
        s3.y + 0.055,
        0.010,
        0.16,
        0.068,
        spec.chestDepth * 0.44,
        side === 'l' ? -0.35 : -Math.PI + 0.35,
        side === 'l' ? Math.PI - 0.35 : 0.35,
        0.10,
        jCl,
        UV_Q4,
        sx * -0.18,
        0,
        indexOf.spine_03,
        0.45
      );
      const arcStart = side === 'l' ? -0.10 : -Math.PI + 0.10;
      const arcEnd = side === 'l' ? Math.PI - 0.10 : 0.10;
      for (let tier = 0; tier < 3; tier++) {
        addCurvedArmorPlate(
          garmentBucket,
          sx * (spec.chestWidth * 0.45),
          pUp.y + 0.04 - tier * 0.065,
          0.005,
          0.205 + tier * 0.012,
          0.115,
          0.205 + tier * 0.012,
          arcStart,
          arcEnd,
          0.14,
          jUp,
          tier === 0 ? UV_Q4 : UV_Q3,
          sx * -0.20,
          0,
          jCl,
          0.35
        );
      }
      // Bronze pauldron spike boss
      addBoxPart(garmentBucket, sx * (spec.chestWidth * 0.55), pUp.y + 0.08, 0.0, 0.045, 0.075, 0.045, jUp, UV_Q4, 0, 0, jCl, 0.3, sx * -0.45);
    }

    // Forearm iron link chains coiled tightly around thick muscular forearms
    for (const side of ['l', 'r']) {
      const pLo = worldPos[`lowerarm_${side}`];
      const pHa = worldPos[`hand_${side}`];
      const jLo = indexOf[`lowerarm_${side}`];
      for (let c = 0; c < 4; c++) {
        const t = c / 3;
        const cx = pLo.x + (pHa.x - pLo.x) * t;
        const cy = pLo.y + (pHa.y - pLo.y) * t;
        addTorusRing(garmentBucket, cx, cy, 0.005, 0.118, 0.016, 12, 5, jLo, UV_Q3, 0.25, 0, 0.45);
      }
    }

    // 2.45m 3-Pronged Underworld Trident gripped directly inside right palm (pHaR)
    const pHaR = worldPos.hand_r;
    const jHaR = indexOf.hand_r;
    const tx = pHaR.x;
    const tz = pHaR.z + 0.015;
    addLoftedTube(garmentBucket, [
      { j0: jHaR, pts: makeEllipseRing(tx, 0.08, tz, 0.020, 0.020, 12) },
      { j0: jHaR, pts: makeEllipseRing(tx, 2.08, tz, 0.020, 0.020, 12) },
    ], UV_Q4, jHaR, 0, true, true, 3);
    addTorusRing(garmentBucket, tx, 2.08, tz, 0.042, 0.014, 14, 6, jHaR, UV_Q4);
    addBoxPart(garmentBucket, tx, 2.11, tz, 0.22, 0.036, 0.034, jHaR, UV_Q4);
    // Central spear tine
    addLoftedTube(garmentBucket, [
      { j0: jHaR, pts: makeEllipseRing(tx, 2.11, tz, 0.022, 0.014, 8) },
      { j0: jHaR, pts: makeEllipseRing(tx, 2.42, tz, 0.018, 0.010, 8) },
      { j0: jHaR, pts: makeEllipseRing(tx, 2.58, tz, 0.004, 0.004, 8) },
    ], UV_Q3, jHaR, 0, true, true, 2);
    // Curved outer crescent tines
    for (const sx of [1, -1]) {
      addLoftedTube(garmentBucket, [
        { j0: jHaR, pts: makeEllipseRing(tx + sx * 0.095, 2.11, tz, 0.016, 0.012, 8) },
        { j0: jHaR, pts: makeEllipseRing(tx + sx * 0.135, 2.26, tz, 0.014, 0.010, 8) },
        { j0: jHaR, pts: makeEllipseRing(tx + sx * 0.105, 2.44, tz, 0.004, 0.004, 8) },
      ], UV_Q3, jHaR, 0, true, true, 2);
    }
    addBoxPart(fxBucket, tx, 2.28, tz + 0.012, 0.016, 0.22, 0.008, jHaR, UV_Q2);
  } else if (spec.id === 'ma_mian') {
    // Sleek Cavalry General Lamellar Cuirass (flush to chest & closing shoulder gap!)
    addLoftedTube(garmentBucket, [
      { j0: indexOf.pelvis, j1: indexOf.spine_01, w0: 0.8, w1: 0.2, pts: makeEllipseRing(0, pel.y - 0.02, 0, spec.hipWidth * 0.49, spec.chestDepth * 0.49, 18) },
      { j0: indexOf.spine_01, j1: indexOf.spine_02, w0: 0.8, w1: 0.2, pts: makeEllipseRing(0, s1.y, 0.01, spec.waistWidth * 0.49, spec.chestDepth * 0.48, 18) },
      { j0: indexOf.spine_02, j1: indexOf.spine_03, w0: 0.8, w1: 0.2, pts: makeEllipseRing(0, s2.y, 0.015, spec.chestWidth * 0.50, spec.chestDepth * 0.52, 18) },
      { j0: indexOf.spine_03, j1: indexOf.spine_02, w0: 0.85, w1: 0.15, pts: makeEllipseRing(0, s3.y + 0.03, 0.01, spec.chestWidth * 0.51, spec.chestDepth * 0.46, 18) },
      { j0: indexOf.neck_01, j1: indexOf.spine_03, w0: 0.65, w1: 0.35, pts: makeEllipseRing(0, n1.y - 0.01, 0.01, 0.145, 0.145, 18) },
    ], UV_Q3, indexOf.spine_02, indexOf.spine_03, true, false, 3);

    // Antique Bronze Chest Mirror Plaque (护心镜)
    addTorusRing(garmentBucket, 0, s2.y + 0.05, spec.chestDepth * 0.53, 0.062, 0.012, 18, 6, indexOf.spine_03, UV_Q4, Math.PI / 2, 0, 0);
    addSpherePart(garmentBucket, 0, s2.y + 0.05, spec.chestDepth * 0.52, 0.058, 0.058, 0.014, 14, 8, indexOf.spine_03, UV_Q4);

    // Asymmetrical Layered Bronze Pauldrons + Seamless Chest-Strap Bridges + Forearm Vambraces
    const pUpL = worldPos.upperarm_l;
    const pUpR = worldPos.upperarm_r;
    for (const side of ['l', 'r']) {
      const sx = side === 'l' ? 1 : -1;
      addCurvedArmorPlate(
        garmentBucket,
        sx * (spec.chestWidth * 0.33),
        s3.y + 0.055,
        0.010,
        0.115,
        0.052,
        spec.chestDepth * 0.42,
        side === 'l' ? -0.30 : -Math.PI + 0.30,
        side === 'l' ? Math.PI - 0.30 : 0.30,
        0.08,
        indexOf[`clavicle_${side}`],
        UV_Q4,
        sx * -0.18,
        0,
        indexOf.spine_03,
        0.45
      );
    }
    addCurvedArmorPlate(garmentBucket, spec.chestWidth * 0.46, pUpL.y + 0.03, 0.005, 0.145, 0.095, 0.145, 0.05, Math.PI - 0.05, 0.12, indexOf.upperarm_l, UV_Q4, -0.20, 0, indexOf.clavicle_l, 0.35);
    addCurvedArmorPlate(garmentBucket, spec.chestWidth * 0.46, pUpL.y - 0.03, 0.005, 0.138, 0.082, 0.138, 0.05, Math.PI - 0.05, 0.12, indexOf.upperarm_l, UV_Q3, -0.20, 0, indexOf.clavicle_l, 0.35);
    addCurvedArmorPlate(garmentBucket, -spec.chestWidth * 0.46, pUpR.y + 0.025, 0.005, 0.125, 0.082, 0.128, -Math.PI + 0.05, -0.05, 0.12, indexOf.upperarm_r, UV_Q3, 0.20, 0, indexOf.clavicle_r, 0.35);

    for (const side of ['l', 'r']) {
      const pLo = worldPos[`lowerarm_${side}`];
      const pHa = worldPos[`hand_${side}`];
      const jLo = indexOf[`lowerarm_${side}`];
      const jHa = indexOf[`hand_${side}`];
      addCurvedArmorPlate(garmentBucket, (pLo.x + pHa.x) * 0.5, (pLo.y + pHa.y) * 0.5, 0.01, 0.092, 0.14, 0.094, -1.2, 1.2, 0.09, jLo, UV_Q4, 0, 0, jHa, 0.3);
    }

    // Tattered Split Deep-Indigo Martial Cloak (draped from shoulders)
    const rb1 = worldPos.robe_back_01;
    const rb2 = worldPos.robe_back_02;
    const rb3 = worldPos.robe_back_03;
    addLoftedTube(garmentBucket, [
      { j0: indexOf.spine_03, j1: indexOf.robe_back_01, w0: 0.7, w1: 0.3, pts: makeEllipseRing(0, s3.y + 0.03, -0.10, shHalf * 0.90, 0.026, 16) },
      { j0: indexOf.robe_back_01, j1: indexOf.robe_back_02, w0: 0.7, w1: 0.3, pts: makeEllipseRing(0, rb1.y, rb1.z - 0.04, 0.30, 0.024, 16, 0, 0, 0, 0.06, 6) },
      { j0: indexOf.robe_back_02, j1: indexOf.robe_back_03, w0: 0.7, w1: 0.3, pts: makeEllipseRing(0, rb2.y, rb2.z - 0.06, 0.36, 0.022, 16, 0, 0, 0, 0.09, 6) },
      { j0: indexOf.robe_back_03, j1: indexOf.robe_back_02, w0: 0.85, w1: 0.15, pts: makeEllipseRing(0, rb3.y - 0.15, rb3.z - 0.08, 0.32, 0.016, 16, 0, 0, 0, 0.12, 6) },
    ], UV_Q1, indexOf.robe_back_01, indexOf.robe_back_02, true, true, 3);

    // Curved lamellar thigh tassets
    addCurvedArmorPlate(garmentBucket, 0.02, pel.y - 0.04, 0, spec.hipWidth * 0.52, 0.28, spec.chestDepth * 0.50, 0.65, Math.PI - 0.65, 0.08, indexOf.robe_side_l_01, UV_Q3);
    addCurvedArmorPlate(garmentBucket, -0.02, pel.y - 0.04, 0, spec.hipWidth * 0.52, 0.28, spec.chestDepth * 0.50, -Math.PI + 0.65, -0.65, 0.08, indexOf.robe_side_r_01, UV_Q3);

    // 2.50 m Hooked Underworld Lance (钩镰长枪) gripped cleanly inside right palm (pHaR)
    const pHaR = worldPos.hand_r;
    const jHaR = indexOf.hand_r;
    // Anchor shaft midpoint directly through pHaR (t = 0.42)
    const dirX = 0.34;
    const dirY = 2.18;
    const dirZ = -0.62;
    const ptAt = (t) => [
      pHaR.x + (t - 0.42) * dirX,
      pHaR.y + (t - 0.42) * dirY,
      pHaR.z + 0.025 + (t - 0.42) * dirZ,
    ];
    const spearPts = (t, rad) => {
      const [px, py, pz] = ptAt(t);
      return makeEllipseRing(px, py, pz, rad, rad, 10);
    };
    addLoftedTube(garmentBucket, [
      { j0: jHaR, pts: spearPts(0.0, 0.015) },
      { j0: jHaR, pts: spearPts(0.84, 0.015) },
    ], UV_Q4, jHaR, 0, true, true, 3);
    addLoftedTube(garmentBucket, [
      { j0: jHaR, pts: spearPts(0.84, 0.026) },
      { j0: jHaR, pts: spearPts(0.93, 0.018) },
      { j0: jHaR, pts: spearPts(1.00, 0.004) },
    ], UV_Q3, jHaR, 0, true, true, 2);
    const [hx, hyH, hz] = ptAt(0.88);
    addBoxPart(garmentBucket, hx - 0.045, hyH, hz, 0.11, 0.024, 0.012, jHaR, UV_Q4, 0, -0.35);
    addBoxPart(fxBucket, hx + 0.015, hyH + 0.08, hz - 0.035, 0.010, 0.20, 0.006, jHaR, UV_Q1, 0, -0.32);
  }
}

// ============================================================================
// glTF 2.0 Binary (.glb) Serializer
// ============================================================================

function padTo4(byteLen) {
  return (byteLen + 3) & ~3;
}

export function buildCharacterGlb(charId) {
  const spec = getCharacterSpec(charId);
  if (!spec) {
    throw new Error(`Unknown V3 character id: ${charId}`);
  }

  const rig = buildCharacterSkeleton(spec);
  const skinBucket = new SkinnedBucket(spec.morphNames);
  const garmentBucket = new SkinnedBucket([]);
  const fxBucket = new SkinnedBucket([]);

  buildTorsoAndLimbs(spec, rig, skinBucket, garmentBucket);
  if (spec.headType === 'bull_skull') {
    buildBullHeadAndHorns(spec, rig, skinBucket, garmentBucket, fxBucket);
  } else if (spec.headType === 'horse_skull') {
    buildHorseHeadAndMane(spec, rig, skinBucket, fxBucket);
  } else {
    buildHumanHeadAndHat(spec, rig, skinBucket, garmentBucket, fxBucket);
  }
  buildGarmentsArmorAndProps(spec, rig, garmentBucket, fxBucket);

  const textures = buildCharacterTextures(spec);

  const binChunks = [];
  const bufferViews = [];
  const accessors = [];
  let binOffset = 0;

  const pushBin = (rawBuf, target = undefined) => {
    const paddedLen = padTo4(rawBuf.length);
    const chunk = Buffer.alloc(paddedLen, 0);
    rawBuf.copy(chunk);
    const bvIdx = bufferViews.length;
    const bv = { buffer: 0, byteOffset: binOffset, byteLength: rawBuf.length };
    if (target !== undefined) bv.target = target;
    bufferViews.push(bv);
    binChunks.push(chunk);
    binOffset += paddedLen;
    return bvIdx;
  };

  const pushAccessor = (typedArray, type, componentType, target = undefined, computeMinMax = false) => {
    const rawBuf = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
    const bvIdx = pushBin(rawBuf, target);
    const accIdx = accessors.length;
    const itemSize = type === 'SCALAR' ? 1 : (type === 'VEC2' ? 2 : (type === 'VEC3' ? 3 : (type === 'VEC4' ? 4 : 16)));
    const acc = {
      bufferView: bvIdx,
      componentType,
      count: typedArray.length / itemSize,
      type,
    };
    if (computeMinMax && itemSize === 3) {
      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < typedArray.length; i += 3) {
        for (let k = 0; k < 3; k++) {
          const val = typedArray[i + k];
          if (val < min[k]) min[k] = val;
          if (val > max[k]) max[k] = val;
        }
      }
      acc.min = min;
      acc.max = max;
    }
    accessors.push(acc);
    return accIdx;
  };

  const ibmArray = new Float32Array(rig.joints.length * 16);
  const tmpInv = new THREE.Matrix4();
  for (let i = 0; i < rig.joints.length; i++) {
    tmpInv.copy(rig.joints[i].matrixWorld).invert();
    tmpInv.toArray(ibmArray, i * 16);
  }
  const ibmAcc = pushAccessor(ibmArray, 'MAT4', 5126);

  const buckets = [skinBucket, garmentBucket, fxBucket];
  const primitives = [];

  for (let bIdx = 0; bIdx < buckets.length; bIdx++) {
    const b = buckets[bIdx];
    const posAcc = pushAccessor(new Float32Array(b.positions), 'VEC3', 5126, 34962, true);
    const nrmAcc = pushAccessor(new Float32Array(b.normals), 'VEC3', 5126, 34962);
    const uvAcc = pushAccessor(new Float32Array(b.uvs), 'VEC2', 5126, 34962);
    const jntAcc = pushAccessor(new Uint16Array(b.joints), 'VEC4', 5123, 34962);
    const wgtAcc = pushAccessor(new Float32Array(b.weights), 'VEC4', 5126, 34962);
    const idxAcc = pushAccessor(new Uint32Array(b.indices), 'SCALAR', 5125, 34963);

    const prim = {
      attributes: {
        POSITION: posAcc,
        NORMAL: nrmAcc,
        TEXCOORD_0: uvAcc,
        JOINTS_0: jntAcc,
        WEIGHTS_0: wgtAcc,
      },
      indices: idxAcc,
      material: bIdx,
    };

    if (b.morphCount > 0) {
      prim.targets = [];
      for (let m = 0; m < b.morphCount; m++) {
        const mAcc = pushAccessor(new Float32Array(b.morphDeltas[m]), 'VEC3', 5126, 34962, true);
        prim.targets.push({ POSITION: mAcc });
      }
    }

    primitives.push(prim);
  }

  const images = [];
  const gltfTextures = [];
  const addImageTex = (pngBuf) => {
    const bvIdx = pushBin(pngBuf);
    const imgIdx = images.length;
    images.push({ bufferView: bvIdx, mimeType: 'image/png' });
    const texIdx = gltfTextures.length;
    gltfTextures.push({ sampler: 0, source: imgIdx });
    return texIdx;
  };

  const s0BaseTex = addImageTex(textures.slot0.basePng);
  const s0NormTex = addImageTex(textures.slot0.normalPng);
  const s0OrmTex = addImageTex(textures.slot0.ormPng);
  const s1BaseTex = addImageTex(textures.slot1.basePng);
  const s1NormTex = addImageTex(textures.slot1.normalPng);
  const s1OrmTex = addImageTex(textures.slot1.ormPng);
  const s2BaseTex = addImageTex(textures.slot2.basePng);

  const materials = [
    {
      name: spec.materialSlots[0],
      pbrMetallicRoughness: {
        baseColorTexture: { index: s0BaseTex },
        metallicRoughnessTexture: { index: s0OrmTex },
        metallicFactor: 1.0,
        roughnessFactor: 1.0,
      },
      normalTexture: { index: s0NormTex, scale: 1.0 },
      occlusionTexture: { index: s0OrmTex, strength: 0.7 },
      doubleSided: true,
    },
    {
      name: spec.materialSlots[1],
      pbrMetallicRoughness: {
        baseColorTexture: { index: s1BaseTex },
        metallicRoughnessTexture: { index: s1OrmTex },
        metallicFactor: 1.0,
        roughnessFactor: 1.0,
      },
      normalTexture: { index: s1NormTex, scale: 1.0 },
      occlusionTexture: { index: s1OrmTex, strength: 0.7 },
      doubleSided: true,
    },
    {
      name: spec.materialSlots[2],
      pbrMetallicRoughness: {
        baseColorTexture: { index: s2BaseTex },
        metallicFactor: spec.id === 'meng_po_v3' ? 0.15 : 0.2,
        roughnessFactor: spec.id === 'meng_po_v3' ? 0.22 : 0.35,
      },
      emissiveTexture: { index: s2BaseTex },
      emissiveFactor: spec.id === 'meng_po_v3' ? [0.10, 0.18, 0.16] : [0.55, 0.55, 0.55],
      doubleSided: true,
    },
  ];

  const nodes = [];
  for (let i = 0; i < rig.joints.length; i++) {
    const bone = rig.joints[i];
    const node = {
      name: bone.name,
      translation: [
        Number(bone.position.x.toFixed(6)),
        Number(bone.position.y.toFixed(6)),
        Number(bone.position.z.toFixed(6)),
      ],
    };
    const childIndices = [];
    for (const child of bone.children) {
      if (rig.indexOf[child.name] !== undefined) {
        childIndices.push(rig.indexOf[child.name]);
      }
    }
    if (childIndices.length > 0) node.children = childIndices;
    nodes.push(node);
  }

  const meshNodeIdx = nodes.length;
  nodes.push({
    name: `${spec.id}_Mesh`,
    mesh: 0,
    skin: 0,
  });

  const gltfJson = {
    asset: {
      version: '2.0',
      generator: 'estateV3-GlbCharacterBuilder',
    },
    scene: 0,
    scenes: [{ name: `${spec.id}_Scene`, nodes: [0, meshNodeIdx] }],
    nodes,
    skins: [
      {
        name: `${spec.id}_Armature`,
        inverseBindMatrices: ibmAcc,
        skeleton: 0,
        joints: rig.joints.map((_, idx) => idx),
      },
    ],
    meshes: [
      {
        name: `${spec.id}_Geometry`,
        primitives,
        extras: {
          targetNames: [...spec.morphNames],
        },
      },
    ],
    materials,
    textures: gltfTextures,
    images,
    samplers: [
      {
        magFilter: 9729,
        minFilter: 9987,
        wrapS: 10497,
        wrapT: 10497,
      },
    ],
    buffers: [{ byteLength: binOffset }],
    bufferViews,
    accessors,
  };

  const jsonStr = JSON.stringify(gltfJson);
  const rawJsonBuf = Buffer.from(jsonStr, 'utf8');
  const paddedJsonLen = padTo4(rawJsonBuf.length);
  const jsonChunkBuf = Buffer.alloc(paddedJsonLen, 0x20);
  rawJsonBuf.copy(jsonChunkBuf);

  const binBuf = Buffer.concat(binChunks);
  const totalLen = 12 + 8 + paddedJsonLen + 8 + binBuf.length;

  const glb = Buffer.allocUnsafe(totalLen);
  glb.writeUInt32LE(0x46546c67, 0);
  glb.writeUInt32LE(2, 4);
  glb.writeUInt32LE(totalLen, 8);

  glb.writeUInt32LE(paddedJsonLen, 12);
  glb.writeUInt32LE(0x4e4f534a, 16);
  jsonChunkBuf.copy(glb, 20);

  const binHeaderPos = 20 + paddedJsonLen;
  glb.writeUInt32LE(binBuf.length, binHeaderPos);
  glb.writeUInt32LE(0x004e4942, binHeaderPos + 4);
  binBuf.copy(glb, binHeaderPos + 8);

  const allDims = [
    textures.slot0.dims.base,
    textures.slot0.dims.normal,
    textures.slot0.dims.orm,
    textures.slot1.dims.base,
    textures.slot1.dims.normal,
    textures.slot1.dims.orm,
    textures.slot2.dims.base,
  ];
  const textureBytes = allDims.reduce((sum, [w, h]) => sum + w * h * 4 * 1.333, 0);
  const estimatedVramMB = Number((textureBytes / (1024 * 1024)).toFixed(2));

  const vertexCount = buckets.reduce((s, b) => s + b.vertexCount, 0);
  const triangleCount = buckets.reduce((s, b) => s + b.indices.length / 3, 0);

  return {
    glbBuffer: glb,
    metrics: {
      id: spec.id,
      file: spec.file,
      outBytes: glb.length,
      estimatedVramMB,
      textureCount: allDims.length,
      drawCalls: primitives.length,
      vertexCount,
      triangleCount,
      nodes: nodes.length,
      joints: rig.joints.length,
      morphCount: spec.morphNames.length,
      preserveScale: true,
      mode: 'png-embedded',
    },
  };
}
